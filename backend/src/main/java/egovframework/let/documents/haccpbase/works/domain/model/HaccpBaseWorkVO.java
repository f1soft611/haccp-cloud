package egovframework.let.documents.haccpbase.works.domain.model;

import java.io.Serializable;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;

import egovframework.com.jackson.RawStringPreserveSerializer;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

/**
 * HACCP 양식 업무 응답을 위한 VO 클래스
 * @author SHMT-MES
 * @since 2026.07.07
 * @version 1.0
 */
@Schema(description = "HACCP 양식 업무 모델")
@Getter
@Setter
public class HaccpBaseWorkVO implements Serializable {

    private static final long serialVersionUID = 1L;

    @Schema(description = "업무 ID")
    private Long draftingWorkCategoryId;

    @Schema(description = "테넌트 코드")
    private String tenantCode;

    @Schema(description = "분류 ID")
    private Long categoryGroupId;

    @Schema(description = "분류 코드")
    private String categoryCode;

    @Schema(description = "분류명")
    private String categoryName;

    @Schema(description = "분류 정렬순서")
    private Integer categorySortOrder;

    @Schema(description = "구분코드")
    private String divisionCode;

    @Schema(description = "구분명")
    private String divisionName;

    @Schema(description = "등록주기")
    private String cycle;

    // 등록주기 공통코드 이름(WF_FORM_CYCLE)
    @Schema(description = "등록주기명")
    private String cycleName;

    @Schema(description = "업무 기준일(yyyy-MM-dd). 없으면 기존 달력 기준")
    private String workStartDate;

    @Schema(description = "주기 반복 기준(DATE/WEEKDAY)")
    private String cycleAnchorType;

    @Schema(description = "주차 기준 주차(1~4, 9=마지막 주)")
    private Integer cycleAnchorWeek;

    @Schema(description = "주차 기준 요일(1=월~7=일)")
    private Integer cycleAnchorWeekday;

    @Schema(description = "사용 여부")
    private boolean active;

    @Schema(description = "만료일 관리 양식 여부")
    private boolean expirationApply;

    @Schema(description = "만료일 안내 기준(공통코드 EXPIRY_STATUS: NONE/DAY/MONTH/YEAR)")
    private String expirationNoticeStatus;

    @Schema(description = "만료일 안내 계산숫자")
    private Integer expirationNoticeCount;

    @Schema(description = "결재 적용 여부")
    private boolean approvalApply;

    @Schema(description = "주기 내 중복 등록 허용 여부")
    private boolean duplicateApply;

    @Schema(description = "등록자")
    private String createdBy;

    @Schema(description = "등록일시")
    private String createdAt;

    @Schema(description = "담당자")
    private String owner;

    @Schema(description = "업무 담당자 요약")
    private String assigneeSummary;

    @Schema(description = "업무 담당자 사번 CSV")
    private String assigneeIdsCsv;

    @Schema(description = "검토자 로그인 ID")
    private Long reviewerId;

    @Schema(description = "검토자명")
    private String reviewerName;

    @Schema(description = "승인자 로그인 ID")
    private Long approverId;

    @Schema(description = "승인자명")
    private String approverName;

    @Schema(description = "담당자 세팅 여부")
    private boolean assigneeMapped;

    @Schema(description = "업무 템플릿 JSON 문자열")
    @JsonSerialize(using = RawStringPreserveSerializer.class)
    private String templateJson;

    @Schema(description = "업무 템플릿 HTML 문자열")
    @JsonSerialize(using = RawStringPreserveSerializer.class)
    private String templateHtml;

    @Schema(description = "문서 템플릿 저장 여부")
    private boolean hasDocument;

    @Schema(description = "할일 상태 코드(DRAFT/IN_PROGRESS/ACTIVE)")
    private String todoStatus;

    @Schema(description = "결재 진행 상태 코드")
    private String approvalStatusType;

    @Schema(description = "결재 진행 상태명")
    private String approvalStatusTypeName;

    @Schema(description = "최종 상태 반영 일시")
    private String latestStatusAt;
}
