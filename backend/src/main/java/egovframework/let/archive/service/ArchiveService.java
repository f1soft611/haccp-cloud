package egovframework.let.archive.service;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

import org.egovframe.rte.fdl.cmmn.EgovAbstractServiceImpl;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import egovframework.let.archive.domain.model.ArchiveActor;
import egovframework.let.archive.domain.model.ArchiveMoveRequestVO;
import egovframework.let.archive.domain.model.ArchiveRules;
import egovframework.let.archive.domain.repository.ArchiveDAO;
import egovframework.let.documents.haccpwork.domain.model.HaccpAttachmentPolicy;
import egovframework.let.documents.haccpwork.domain.model.HaccpAttachmentUploadRequestVO;
import egovframework.let.storage.StorageClient;
import egovframework.let.storage.StorageProperties;
import lombok.RequiredArgsConstructor;

/**
 * 자료실(탐색기형) 업무 로직
 */
@Service("archiveService")
@RequiredArgsConstructor
public class ArchiveService extends EgovAbstractServiceImpl {

    private static final Duration UPLOAD_EXPIRY = Duration.ofMinutes(10);
    private static final Duration DOWNLOAD_EXPIRY = Duration.ofSeconds(60);
    private static final String DEFAULT_BUCKET = "haccp-attachments";
    private static final String DUPLICATE_FOLDER_MESSAGE = "같은 위치에 같은 이름의 폴더가 있습니다.";

    // 결재 첨부와 같은 기준 (파일당 20MB, 한 번에 20개, 합계 100MB)
    private static final HaccpAttachmentPolicy UPLOAD_POLICY = new HaccpAttachmentPolicy(
            20L * 1024L * 1024L,
            20,
            100L * 1024L * 1024L,
            Arrays.asList("pdf", "png", "jpg", "jpeg", "gif", "doc", "docx", "xls", "xlsx", "hwp", "ppt", "pptx")
    );

    private final ArchiveDAO archiveDAO;
    private final StorageClient storageClient;
    private final StorageProperties storageProperties;

    /** 컨트롤러용: 업체 코드, 로그인코드, 역할로 요청자 조립. 업체 소속 로그인이 아니면 403 */
    public ArchiveActor resolveActor(String tenantCode, String loginCode, String roleCode) throws Exception {
        Long tenantId = StringUtils.hasText(tenantCode) ? archiveDAO.selectTenantIdByCode(tenantCode) : null;
        if (tenantId == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "업체를 찾을 수 없습니다.");
        }
        Map<String, Object> params = new HashMap<String, Object>();
        params.put("tenantId", tenantId);
        params.put("loginCode", loginCode);
        Long loginId = StringUtils.hasText(loginCode) ? archiveDAO.selectLoginId(params) : null;
        if (loginId == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "업체 사용자만 자료실을 쓸 수 있습니다.");
        }
        return new ArchiveActor(tenantId, tenantCode, loginId, ArchiveRules.isAdmin(roleCode));
    }

    /** 폴더 전체 조회 (트리용) */
    public List<Map<String, Object>> listFolders(ArchiveActor actor) throws Exception {
        return archiveDAO.selectFolders(base(actor));
    }

    /** 폴더 안 파일 조회, 행마다 삭제 가능 여부(canDelete) 를 붙인다 */
    public List<Map<String, Object>> listFiles(ArchiveActor actor, Long folderId) throws Exception {
        Map<String, Object> params = base(actor);
        params.put("folderId", folderId);
        List<Map<String, Object>> files = archiveDAO.selectFiles(params);
        for (Map<String, Object> file : files) {
            file.put("canDelete", ArchiveRules.canDeleteFile(actor.isAdmin(), actor.getLoginId(), toLong(file.get("createdBy"))));
        }
        return files;
    }

    /** 폴더 생성 (parentFolderId null = 최상위) */
    @Transactional(rollbackFor = Exception.class)
    public Long createFolder(ArchiveActor actor, Long parentFolderId, String folderName) throws Exception {
        String name = ArchiveRules.normalizeFolderName(folderName);
        ensureFolderExists(actor, parentFolderId);
        Map<String, Object> params = base(actor);
        params.put("parentFolderId", parentFolderId);
        params.put("folderName", name);
        try {
            archiveDAO.insertFolder(params);
        } catch (DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, DUPLICATE_FOLDER_MESSAGE);
        }
        return toLong(params.get("folderId"));
    }

    /** 폴더 이름 변경 */
    @Transactional(rollbackFor = Exception.class)
    public void renameFolder(ArchiveActor actor, Long folderId, String folderName) throws Exception {
        String name = ArchiveRules.normalizeFolderName(folderName);
        Map<String, Object> params = base(actor);
        params.put("folderId", folderId);
        params.put("folderName", name);
        int updated;
        try {
            updated = archiveDAO.updateFolderName(params);
        } catch (DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, DUPLICATE_FOLDER_MESSAGE);
        }
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "폴더를 찾을 수 없습니다.");
        }
    }

    /** 폴더 삭제: 관리자만, 빈 폴더만 */
    @Transactional(rollbackFor = Exception.class)
    public void deleteFolder(ArchiveActor actor, Long folderId) throws Exception {
        if (!actor.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "폴더 삭제는 관리자만 할 수 있습니다.");
        }
        Map<String, Object> params = base(actor);
        params.put("folderId", folderId);
        if (archiveDAO.countFolderChildren(params) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "폴더 안에 폴더나 파일이 남아 있어 삭제할 수 없습니다.");
        }
        if (archiveDAO.softDeleteFolder(params) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "폴더를 찾을 수 없습니다.");
        }
    }

    /** 업로드 URL 발급 (DB 기록은 완료 시점에 함) */
    public List<Map<String, Object>> presignUpload(ArchiveActor actor, Long folderId,
            List<HaccpAttachmentUploadRequestVO> items) throws Exception {
        UPLOAD_POLICY.validateBatch(items);
        ensureFolderExists(actor, folderId);
        String bucket = bucket();
        List<Map<String, Object>> result = new ArrayList<Map<String, Object>>();
        for (HaccpAttachmentUploadRequestVO item : items) {
            String objectKey = ArchiveRules.buildObjectKey(actor.getTenantCode());
            StorageClient.PresignedUploadResult presigned = storageClient.presignUpload(
                    new StorageClient.PresignedUploadRequest(bucket, objectKey, item.getContentType(), UPLOAD_EXPIRY));
            Map<String, Object> row = new HashMap<String, Object>();
            row.put("objectKey", objectKey);
            row.put("uploadUrl", presigned.getUrl());
            row.put("requiredHeaders", Collections.singletonMap("Content-Type", item.getContentType()));
            result.add(row);
        }
        return result;
    }

    /** 업로드 완료: 키 소유, 실제 객체 크기 확인 후 파일 행 등록 */
    @Transactional(rollbackFor = Exception.class)
    public void completeUpload(ArchiveActor actor, Long folderId, List<HaccpAttachmentUploadRequestVO> items)
            throws Exception {
        UPLOAD_POLICY.validateBatch(items);
        ensureFolderExists(actor, folderId);
        String bucket = bucket();
        for (HaccpAttachmentUploadRequestVO item : items) {
            String objectKey = item.getObjectKey();
            if (!ArchiveRules.ownsObjectKey(actor.getTenantCode(), objectKey)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "업로드 키가 올바르지 않습니다.");
            }
            StorageClient.ObjectStat stat = storageClient.statObject(bucket, objectKey);
            if (item.getFileSize() == null || stat.getSize() != item.getFileSize().longValue()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "업로드된 파일 크기가 요청과 다릅니다.");
            }
            String fileName = item.getEffectiveFileName().trim();
            Map<String, Object> params = base(actor);
            params.put("folderId", folderId);
            params.put("objectKey", objectKey);
            params.put("originalFileName", fileName);
            params.put("fileExt", ArchiveRules.extractExtension(fileName));
            params.put("contentType", item.getContentType());
            params.put("fileSize", item.getFileSize());
            params.put("bucketName", bucket);
            archiveDAO.insertFile(params);
        }
    }

    /** 다운로드 URL 발급 (원본 파일명으로 내려받게 함) */
    public String presignDownload(ArchiveActor actor, Long fileId) throws Exception {
        Map<String, Object> file = selectFile(actor, fileId);
        return storageClient.presignDownload(new StorageClient.PresignedDownloadRequest(
                String.valueOf(file.get("bucketName")),
                String.valueOf(file.get("objectKey")),
                DOWNLOAD_EXPIRY,
                String.valueOf(file.get("fileName")))).getUrl();
    }

    /** 파일 삭제: 관리자 또는 본인 파일, 논리 삭제만 (MinIO 객체는 복구용으로 남김) */
    @Transactional(rollbackFor = Exception.class)
    public void deleteFile(ArchiveActor actor, Long fileId) throws Exception {
        Map<String, Object> file = selectFile(actor, fileId);
        if (!ArchiveRules.canDeleteFile(actor.isAdmin(), actor.getLoginId(), toLong(file.get("createdBy")))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "본인이 올린 파일만 삭제할 수 있습니다.");
        }
        Map<String, Object> params = base(actor);
        params.put("fileId", fileId);
        archiveDAO.softDeleteFile(params);
    }

    /** 파일, 폴더 이동. 하나라도 실패하면 전체 취소 */
    @Transactional(rollbackFor = Exception.class)
    public void move(ArchiveActor actor, ArchiveMoveRequestVO request) throws Exception {
        List<Long> fileIds = distinct(request.getFileIds());
        List<Long> folderIds = distinct(request.getFolderIds());
        if (fileIds.isEmpty() && folderIds.isEmpty()) {
            throw new IllegalArgumentException("이동할 항목을 선택해 주세요.");
        }
        Long target = request.getTargetFolderId();
        ensureFolderExists(actor, target);

        Map<String, Object> params = base(actor);
        params.put("targetFolderId", target);

        if (!folderIds.isEmpty()) {
            params.put("folderIds", folderIds);
            if (archiveDAO.countActiveFolders(params) != folderIds.size()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "이동할 폴더를 찾을 수 없습니다.");
            }
            if (target != null && archiveDAO.countMovingFoldersInAncestors(params) > 0) {
                throw new IllegalArgumentException("폴더를 자기 자신이나 하위 폴더로 옮길 수 없습니다.");
            }
            try {
                archiveDAO.moveFolders(params);
            } catch (DuplicateKeyException ex) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, DUPLICATE_FOLDER_MESSAGE);
            }
        }
        if (!fileIds.isEmpty()) {
            params.put("fileIds", fileIds);
            if (archiveDAO.countActiveFiles(params) != fileIds.size()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "이동할 파일을 찾을 수 없습니다.");
            }
            archiveDAO.moveFiles(params);
        }
    }

    // ── 헬퍼 ─────────────────────────────────────────

    private Map<String, Object> base(ArchiveActor actor) {
        Map<String, Object> params = new HashMap<String, Object>();
        params.put("tenantId", actor.getTenantId());
        params.put("loginId", actor.getLoginId());
        return params;
    }

    /** folderId 가 null(최상위) 이 아니면 이 업체의 살아 있는 폴더인지 확인 */
    private void ensureFolderExists(ArchiveActor actor, Long folderId) throws Exception {
        if (folderId == null) {
            return;
        }
        Map<String, Object> params = base(actor);
        params.put("folderIds", Collections.singletonList(folderId));
        if (archiveDAO.countActiveFolders(params) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "폴더를 찾을 수 없습니다.");
        }
    }

    private Map<String, Object> selectFile(ArchiveActor actor, Long fileId) throws Exception {
        Map<String, Object> params = base(actor);
        params.put("fileId", fileId);
        Map<String, Object> file = archiveDAO.selectFile(params);
        if (file == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "파일을 찾을 수 없습니다.");
        }
        return file;
    }

    private String bucket() {
        String configured = storageProperties == null ? null : storageProperties.getBucket();
        return StringUtils.hasText(configured) ? configured.trim() : DEFAULT_BUCKET;
    }

    private static List<Long> distinct(List<Long> ids) {
        return ids == null ? new ArrayList<Long>() : new ArrayList<Long>(new LinkedHashSet<Long>(ids));
    }

    private static Long toLong(Object value) {
        return value instanceof Number ? ((Number) value).longValue() : null;
    }
}