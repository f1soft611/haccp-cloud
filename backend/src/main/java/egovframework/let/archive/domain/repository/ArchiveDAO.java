package egovframework.let.archive.domain.repository;

import java.util.List;
import java.util.Map;

import org.egovframe.rte.psl.dataaccess.EgovAbstractMapper;
import org.springframework.stereotype.Repository;

/**
 * 자료실 폴더, 파일 데이터 접근 클래스
 */
@Repository("archiveDAO")
public class ArchiveDAO extends EgovAbstractMapper {

    /** 업체 코드로 tenant_id 조회 */
    public Long selectTenantIdByCode(String tenantCode) throws Exception {
        return selectOne("ArchiveDAO.selectTenantIdByCode", tenantCode);
    }

    /** params: tenantId, loginCode → tb_login_account.login_id */
    public Long selectLoginId(Map<String, Object> params) throws Exception {
        return selectOne("ArchiveDAO.selectLoginId", params);
    }

    /** params: tenantId → 삭제 안 된 폴더 전체 (트리 조립용) */
    public List<Map<String, Object>> selectFolders(Map<String, Object> params) throws Exception {
        return selectList("ArchiveDAO.selectFolders", params);
    }

    /** params: tenantId, folderId(null = 최상위) → 폴더 안 파일 */
    public List<Map<String, Object>> selectFiles(Map<String, Object> params) throws Exception {
        return selectList("ArchiveDAO.selectFiles", params);
    }

    /** params: tenantId, fileId → 파일 한 건 (삭제된 것 제외) */
    public Map<String, Object> selectFile(Map<String, Object> params) throws Exception {
        return selectOne("ArchiveDAO.selectFile", params);
    }

    /** params: tenantId, folderIds → 이 업체의 삭제 안 된 폴더 수 */
    public int countActiveFolders(Map<String, Object> params) throws Exception {
        return selectOne("ArchiveDAO.countActiveFolders", params);
    }

    /** params: tenantId, fileIds → 이 업체의 삭제 안 된 파일 수 */
    public int countActiveFiles(Map<String, Object> params) throws Exception {
        return selectOne("ArchiveDAO.countActiveFiles", params);
    }

    /** params: tenantId, folderId → 하위 폴더 수 + 파일 수 */
    public int countFolderChildren(Map<String, Object> params) throws Exception {
        return selectOne("ArchiveDAO.countFolderChildren", params);
    }

    /** params: tenantId, targetFolderId, folderIds → 대상 폴더와 그 조상 중 옮기려는 폴더 수 (0 이어야 이동 가능) */
    public int countMovingFoldersInAncestors(Map<String, Object> params) throws Exception {
        return selectOne("ArchiveDAO.countMovingFoldersInAncestors", params);
    }

    /** params: tenantId, parentFolderId, folderName, loginId → folderId 채움 */
    public void insertFolder(Map<String, Object> params) throws Exception {
        insert("ArchiveDAO.insertFolder", params);
    }

    /** params: tenantId, folderId, folderName, loginId */
    public int updateFolderName(Map<String, Object> params) throws Exception {
        return update("ArchiveDAO.updateFolderName", params);
    }

    /** params: tenantId, folderId, loginId */
    public int softDeleteFolder(Map<String, Object> params) throws Exception {
        return update("ArchiveDAO.softDeleteFolder", params);
    }

    /** params: tenantId, folderIds, targetFolderId, loginId */
    public int moveFolders(Map<String, Object> params) throws Exception {
        return update("ArchiveDAO.moveFolders", params);
    }

    /** params: tenantId, folderId, objectKey, originalFileName, fileExt, contentType, fileSize, bucketName, loginId */
    public void insertFile(Map<String, Object> params) throws Exception {
        insert("ArchiveDAO.insertFile", params);
    }

    /** params: tenantId, fileId, loginId */
    public int softDeleteFile(Map<String, Object> params) throws Exception {
        return update("ArchiveDAO.softDeleteFile", params);
    }

    /** params: tenantId, fileIds, targetFolderId, loginId */
    public int moveFiles(Map<String, Object> params) throws Exception {
        return update("ArchiveDAO.moveFiles", params);
    }
}