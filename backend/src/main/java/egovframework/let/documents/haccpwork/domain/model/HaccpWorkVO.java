package egovframework.let.documents.haccpwork.domain.model;

import java.io.Serializable;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;

import egovframework.com.jackson.RawStringPreserveSerializer;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

/**
 * HACCP 업무/기안 템플릿 응답을 위한 VO 클래스
 * @author SHMT-MES
 * @since 2026.07.16
 * @version 1.0
 */
@Schema(description = "HACCP 업무/기안 템플릿 모델")
@Getter
@Setter
public class HaccpWorkVO implements Serializable {

    private static final long serialVersionUID = 1L;

    @Schema(description = "업무 ID")
    private Long draftingWorkCategoryId;

    @Schema(description = "결재 메인 ID")
    private Long electronicApprovalId;

    @Schema(description = "기안번호(ea_exe_id)")
    private String eaExeId;

    @Schema(description = "기안 제목")
    private String title;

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

    @Schema(description = "주기 기준일(yyyy-MM-dd)")
    private String cycleDate;

    @Schema(description = "만료일 관리 미작성 행의 대상 설비 ID (그 외 행은 null)")
    private Long equipmentId;

    @Schema(description = "만료일 관리 미작성 행의 대상 품목유형 공통코드 MATERIAL_TYPE item_code (그 외 행은 null)")
    private String materialType;

    @Schema(description = "만료일 관리 미작성 행의 대상 증명서 사원 ID (그 외 행은 null)")
    private Long certificationUserId;

    @Schema(description = "사용 여부")
    private boolean active;

    @Schema(description = "결재 적용 여부 (null 이면 결재 적용)")
    private Boolean approvalApply;

    @Schema(description = "주기 내 중복 등록 허용 여부 (null 이면 불허)")
    private Boolean duplicateApply;

    @Schema(description = "만료일 관리 양식 해당 여부")
    private Boolean expirationApply;

    @Schema(description = "HCP 업무 sub 값. 저장된 sub 가 없으면 null")
    private HaccpWorkApprovalSubVO sub;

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

    @Schema(description = "참조자 로그인 ID CSV")
    private String referenceIdsCsv;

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

    @Schema(description = "업무 상태 코드(DRAFT/IN_PROGRESS/ACTIVE)")
    private String todoStatus;

    @Schema(description = "결재 진행 상태 코드")
    private String approvalStatusType;

    @Schema(description = "결재 진행 상태명")
    private String approvalStatusTypeName;

    @Schema(description = "최종 상태 반영 일시")
    private String latestStatusAt;

    @Schema(description = "기안 app_status")
    private String drafterAppStatus;

    @Schema(description = "검토 app_status")
    private String reviewerAppStatus;

    @Schema(description = "승인 app_status")
    private String approverAppStatus;

    @Schema(description = "현재 사용자가 기안자인지 여부")
    @JsonProperty("isOwner")
    private boolean ownerPermission;

    @Schema(description = "현재 사용자가 결재 처리 순서인지 여부")
    private boolean actorTurn;

    @Schema(description = "읽기전용 여부")
    private boolean readOnly;

    @Schema(description = "임시저장 가능 여부")
    private boolean canTempSave;

    @Schema(description = "결재신청 가능 여부")
    private boolean canSubmit;

    @Schema(description = "주기 잠금 여부 (같은 주기에 결재진행중/승인 문서 존재)")
    private boolean cycleLocked;

    @Schema(description = "주기 잠금 문서 ID (같은 주기의 결재진행중/승인 문서, 없으면 null)")
    private Long lockedApprovalId;

    @Schema(description = "결재취소 가능 여부")
    private boolean canSubmitCancel;

    @Schema(description = "결재 처리 가능 여부")
    private boolean canApprove;

    @Schema(description = "확인 가능 여부")
    private boolean canConfirm;

    @Schema(description = "최종 기안자 확인 여부")
    private boolean lastOwnerStatus;
}
