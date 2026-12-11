package egovframework.let.archive.domain.model;

import java.util.List;

import egovframework.let.documents.haccpwork.domain.model.HaccpAttachmentUploadRequestVO;
import lombok.Getter;
import lombok.Setter;

/**
 * 업로드 presign, 완료 요청. 파일 항목은 결재 첨부 VO 를 그대로 쓴다
 * (fileName, contentType, fileSize, 완료 시 objectKey).
 */
@Getter
@Setter
public class ArchiveUploadRequestVO {
    private Long folderId;
    private List<HaccpAttachmentUploadRequestVO> items;
}