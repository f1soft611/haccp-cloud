package egovframework.let.documents.editorimage.domain.model;

import lombok.Getter;
import lombok.Setter;

/**
 * 에디터 이미지 presign-upload 요청 본문
 */
@Getter
@Setter
public class EditorImageUploadRequestVO {

    private String contentType;

    private Long size;
}
