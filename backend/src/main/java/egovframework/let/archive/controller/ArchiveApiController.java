package egovframework.let.archive.controller;

import java.util.HashMap;
import java.util.Map;

import javax.annotation.Resource;

import org.springframework.http.HttpStatus;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import egovframework.com.cmm.LoginVO;
import egovframework.com.cmm.ResponseCode;
import egovframework.com.cmm.service.ResultVO;
import egovframework.com.cmm.util.EgovUserDetailsHelper;
import egovframework.com.cmm.util.ResultVoHelper;
import egovframework.let.archive.domain.model.ArchiveActor;
import egovframework.let.archive.domain.model.ArchiveFolderRequestVO;
import egovframework.let.archive.domain.model.ArchiveMoveRequestVO;
import egovframework.let.archive.domain.model.ArchiveUploadRequestVO;
import egovframework.let.archive.service.ArchiveService;

/**
 * 자료실(탐색기형) API
 */
@RestController
@RequestMapping("/api/v1/archive")
public class ArchiveApiController {

    @Resource(name = "archiveService")
    private ArchiveService archiveService;

    @Resource(name = "resultVoHelper")
    private ResultVoHelper resultVoHelper;

    @GetMapping("/folders")
    public ResultVO listFolders(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader)
            throws Exception {
        return ok("items", archiveService.listFolders(actor(tenantHeader)));
    }

    @PostMapping("/folders")
    public ResultVO createFolder(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            @RequestBody ArchiveFolderRequestVO payload) throws Exception {
        Long folderId = archiveService.createFolder(actor(tenantHeader), payload.getParentFolderId(), payload.getFolderName());
        return ok("folderId", folderId);
    }

    @PutMapping("/folders/{folderId}")
    public ResultVO renameFolder(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            @PathVariable Long folderId, @RequestBody ArchiveFolderRequestVO payload) throws Exception {
        archiveService.renameFolder(actor(tenantHeader), folderId, payload.getFolderName());
        return ok("message", "변경되었습니다.");
    }

    @DeleteMapping("/folders/{folderId}")
    public ResultVO deleteFolder(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            @PathVariable Long folderId) throws Exception {
        archiveService.deleteFolder(actor(tenantHeader), folderId);
        return ok("message", "삭제되었습니다.");
    }

    @GetMapping("/files")
    public ResultVO listFiles(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            @RequestParam(required = false) Long folderId) throws Exception {
        return ok("items", archiveService.listFiles(actor(tenantHeader), folderId));
    }

    @PostMapping("/files/presign-upload")
    public ResultVO presignUpload(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            @RequestBody ArchiveUploadRequestVO payload) throws Exception {
        return ok("items", archiveService.presignUpload(actor(tenantHeader), payload.getFolderId(), payload.getItems()));
    }

    @PostMapping("/files/complete")
    public ResultVO completeUpload(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            @RequestBody ArchiveUploadRequestVO payload) throws Exception {
        archiveService.completeUpload(actor(tenantHeader), payload.getFolderId(), payload.getItems());
        return ok("message", "업로드되었습니다.");
    }

    @GetMapping("/files/{fileId}/download")
    public ResultVO download(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            @PathVariable Long fileId) throws Exception {
        return ok("downloadUrl", archiveService.presignDownload(actor(tenantHeader), fileId));
    }

    @DeleteMapping("/files/{fileId}")
    public ResultVO deleteFile(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            @PathVariable Long fileId) throws Exception {
        archiveService.deleteFile(actor(tenantHeader), fileId);
        return ok("message", "삭제되었습니다.");
    }

    @PostMapping("/move")
    public ResultVO move(@RequestHeader(value = "x-tenant-code", required = false) String tenantHeader,
            @RequestBody ArchiveMoveRequestVO payload) throws Exception {
        archiveService.move(actor(tenantHeader), payload);
        return ok("message", "이동되었습니다.");
    }

    // ── 헬퍼 ─────────────────────────────────────────

    private ResultVO ok(String key, Object value) {
        Map<String, Object> result = new HashMap<String, Object>();
        result.put(key, value);
        return resultVoHelper.buildFromMap(result, ResponseCode.SUCCESS);
    }

    /** 로그인 정보로 요청자 조립 (업체 코드는 헤더 우선, 없으면 로그인 업체) */
    private ArchiveActor actor(String tenantHeader) throws Exception {
        Object principal = EgovUserDetailsHelper.getAuthenticatedUser();
        if (!(principal instanceof LoginVO)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        LoginVO login = (LoginVO) principal;
        String tenantCode = StringUtils.hasText(tenantHeader) ? tenantHeader : login.getTenantCode();
        String normalized = tenantCode == null ? "" : tenantCode.trim().toUpperCase();
        return archiveService.resolveActor(normalized, login.getId(), login.getRoleCode());
    }
}