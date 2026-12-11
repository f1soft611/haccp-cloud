package egovframework.let.archive.domain.model;

import java.util.List;

import lombok.Getter;
import lombok.Setter;

/** 파일, 폴더 이동 요청 (targetFolderId null = 최상위) */
@Getter
@Setter
public class ArchiveMoveRequestVO {
    private List<Long> fileIds;
    private List<Long> folderIds;
    private Long targetFolderId;
}