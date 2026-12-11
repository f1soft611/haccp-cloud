package egovframework.let.archive.domain.model;

import lombok.Getter;
import lombok.Setter;

/** 폴더 생성(parentFolderId, folderName), 이름 변경(folderName) 요청 */
@Getter
@Setter
public class ArchiveFolderRequestVO {
    private Long parentFolderId;
    private String folderName;
}