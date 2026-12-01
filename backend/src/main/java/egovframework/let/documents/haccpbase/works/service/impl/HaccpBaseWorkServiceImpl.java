package egovframework.let.documents.haccpbase.works.service.impl;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.*;

import javax.annotation.Resource;

import egovframework.let.documents.haccpwork.service.impl.HaccpWorkCycleDates;
import org.egovframe.rte.fdl.cmmn.EgovAbstractServiceImpl;
import org.egovframe.rte.fdl.idgnr.EgovIdGnrService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import egovframework.let.documents.haccpbase.works.domain.model.HaccpBaseWorkSaveRequestVO;
import egovframework.let.documents.haccpbase.works.domain.model.HaccpBaseWorkSearchConditionVO;
import egovframework.let.documents.haccpbase.works.domain.model.HaccpBaseWorkTemplateSaveRequestVO;
import egovframework.let.documents.haccpbase.works.domain.model.HaccpBaseWorkVO;
import egovframework.let.documents.haccpbase.works.domain.repository.HaccpBaseWorkDAO;
import egovframework.let.documents.haccpbase.works.service.HaccpBaseWorkService;
import org.springframework.beans.factory.annotation.Autowired;

/**
 * HACCP 양식 업무 관리를 위한 서비스 구현 클래스
 * @author SHMT-MES
 * @since 2026.07.07
 * @version 1.0
 */
@Service("haccpBaseWorkService")
public class HaccpBaseWorkServiceImpl extends EgovAbstractServiceImpl implements HaccpBaseWorkService {

    private static final String EXPIRATION_NOTICE_NONE = "NONE";
    private static final Set<String> EXPIRATION_NOTICE_STATUSES = new HashSet<String>(Arrays.asList(EXPIRATION_NOTICE_NONE, "DAY", "MONTH", "YEAR"));
    private final HaccpBaseWorkDAO haccpBaseWorkDAO;
    private static final Set<String> WEEKDAY_ANCHOR_CYCLES = new HashSet<String>(Arrays.asList("MONTH", "QUARTER", "HALF", "YEAR"));
    private static final Set<Integer> ANCHOR_WEEKS = new HashSet<Integer>(Arrays.asList(1, 2, 3, 4, HaccpWorkCycleDates.LAST_WEEK));

    @Resource(name = "haccpBaseWorkCodeIdGnrService")
    private EgovIdGnrService haccpBaseWorkCodeIdGnrService;

    @Autowired
    public HaccpBaseWorkServiceImpl(HaccpBaseWorkDAO haccpBaseWorkDAO, EgovIdGnrService haccpBaseWorkCodeIdGnrService) {
        this.haccpBaseWorkDAO = haccpBaseWorkDAO;
        this.haccpBaseWorkCodeIdGnrService = haccpBaseWorkCodeIdGnrService;
    }

    @Override
    public List<HaccpBaseWorkVO> listWorks(String tenantCode, String active, Long categoryId, String keyword) throws Exception {
        String normalizedTenantCode = normalizeTenantCode(tenantCode);
        Long tenantId = resolveTenantId(normalizedTenantCode);

        HaccpBaseWorkSearchConditionVO condition = new HaccpBaseWorkSearchConditionVO();
        condition.setTenantId(tenantId);
        condition.setTenantCode(normalizedTenantCode);
        condition.setActive(normalizeActive(active));
        condition.setCategoryId(categoryId);
        condition.setKeyword(normalizeKeyword(keyword));
        return haccpBaseWorkDAO.selectWorkList(condition);
    }

    // 업무 추가 시 업무 시작일 기본값으로 쓸 테넌트 서비스 시작일(YYYY-MM-DD, 없으면 null)
    @Override
    public String getServiceStartDate(String tenantCode) throws Exception {
        return haccpBaseWorkDAO.selectServiceStartDateByCode(normalizeTenantCode(tenantCode));
    }

    @Override
    public HaccpBaseWorkVO getWorkById(Long id, String tenantCode) throws Exception {
        String normalizedTenantCode = normalizeTenantCode(tenantCode);
        Long tenantId = resolveTenantId(normalizedTenantCode);

        Map<String, Object> params = new HashMap<String, Object>();
        params.put("id", id);
        params.put("tenantId", tenantId);
        params.put("tenantCode", normalizedTenantCode);

        HaccpBaseWorkVO item = haccpBaseWorkDAO.selectWorkById(params);
        if (item == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "업무를 찾을 수 없습니다.");
        }

        return item;
    }

    @Override
    @Transactional
    public HaccpBaseWorkVO createWork(HaccpBaseWorkSaveRequestVO payload, String actorLoginCode) throws Exception {
        String tenantCode = normalizeTenantCode(payload.getTenantCode());
        Long tenantId = resolveTenantId(tenantCode);
        String divisionCode = StringUtils.hasText(payload.getDivisionCode()) ? payload.getDivisionCode().trim() : "";
        if (!StringUtils.hasText(divisionCode)) {
            divisionCode = generateWorkCode();
        }
        payload.setDivisionCode(divisionCode);
        validatePayload(payload);

        Long actorLoginId = resolveActorLoginId(tenantId, actorLoginCode);
        validateWorkCodeDuplication(tenantId, payload.getCategoryGroupId(), divisionCode, null);
        validateWorkCycleCode(tenantId, payload.getCycle());    // 공통코드 WF_FORM_CYCLE 코드인지 확인

        Map<String, Object> params = new HashMap<String, Object>();
        params.put("tenantId", tenantId);
        params.put("categoryGroupId", payload.getCategoryGroupId());
        params.put("divisionCode", divisionCode);
        params.put("divisionName", payload.getDivisionName().trim());
        params.put("cycle", normalizeCycle(payload.getCycle()));
        params.put("useAt", Boolean.FALSE.equals(payload.getActive()) ? "N" : "Y");
        // 등록주기와 상관없이 요청 값 저장, 값이 없으면 N (HCP- 분류 판단은 화면에서 처리)
        boolean expirationApply = Boolean.TRUE.equals(payload.getExpirationApply());
        params.put("expirationApply", expirationApply ? "Y" : "N");
        putExpirationNotice(params, payload, expirationApply);
        putCycleAnchor(params, payload);
        boolean approvalApply = !Boolean.FALSE.equals(payload.getApprovalApply());
        params.put("approvalApply", approvalApply ? "Y" : "N");
        // 주기 내 중복 등록 허용 여부, 값이 없으면 N
        params.put("duplicateApply", Boolean.TRUE.equals(payload.getDuplicateApply()) ? "Y" : "N");
        params.put("reviewerId", approvalApply ? payload.getReviewerId() : null);
        params.put("approverId", approvalApply ? payload.getApproverId() : null);
        params.put("createdBy", actorLoginId);
        params.put("updatedBy", actorLoginId);

        Long newId = haccpBaseWorkDAO.insertWork(params);
        saveWorkAuthorityMappings(
            tenantId,
            newId,
            payload.getDivisionCode().trim(),
            payload.getAssigneeIds(),
            actorLoginId
        );

        Map<String, Object> lookupParams = new HashMap<String, Object>();
        lookupParams.put("id", newId);
        lookupParams.put("tenantId", tenantId);
        lookupParams.put("tenantCode", tenantCode);
        return haccpBaseWorkDAO.selectWorkById(lookupParams);
    }

    @Override
    @Transactional
    public HaccpBaseWorkVO updateWork(Long id, HaccpBaseWorkSaveRequestVO payload, String actorLoginCode) throws Exception {
        String tenantCode = normalizeTenantCode(payload.getTenantCode());
        Long tenantId = resolveTenantId(tenantCode);
        String divisionCode = StringUtils.hasText(payload.getDivisionCode()) ? payload.getDivisionCode().trim() : "";
        if (!StringUtils.hasText(divisionCode)) {
            divisionCode = generateWorkCode();
        }
        payload.setDivisionCode(divisionCode);
        validatePayload(payload);

        Long actorLoginId = resolveActorLoginId(tenantId, actorLoginCode);
        validateWorkCodeDuplication(tenantId, payload.getCategoryGroupId(), divisionCode, id);
        validateWorkCycleCode(tenantId, payload.getCycle());    // 공통코드 WF_FORM_CYCLE 코드인지 확인

        Map<String, Object> params = new HashMap<String, Object>();
        params.put("id", id);
        params.put("tenantId", tenantId);
        params.put("categoryGroupId", payload.getCategoryGroupId());
        params.put("divisionCode", divisionCode);
        params.put("divisionName", payload.getDivisionName().trim());
        params.put("cycle", normalizeCycle(payload.getCycle()));
        params.put("useAt", Boolean.FALSE.equals(payload.getActive()) ? "N" : "Y");
        // 등록주기와 상관없이 요청 값 저장, 값이 없으면 N (HCP- 분류 판단은 화면에서 처리)
         boolean expirationApply = Boolean.TRUE.equals(payload.getExpirationApply());
        params.put("expirationApply", expirationApply ? "Y" : "N");
        putExpirationNotice(params, payload, expirationApply);
        putCycleAnchor(params, payload);
        boolean approvalApply = !Boolean.FALSE.equals(payload.getApprovalApply());
        params.put("approvalApply", approvalApply ? "Y" : "N");
        // 주기 내 중복 등록 허용 여부, 값이 없으면 N
        params.put("duplicateApply", Boolean.TRUE.equals(payload.getDuplicateApply()) ? "Y" : "N");
        params.put("reviewerId", approvalApply ? payload.getReviewerId() : null);
        params.put("approverId", approvalApply ? payload.getApproverId() : null);
        params.put("updatedBy", actorLoginId);
        ensureCycleAnchorUnchangedWhenWritten(tenantId, tenantCode, id, params);
        haccpBaseWorkDAO.updateWork(params);

        saveWorkAuthorityMappings(
            tenantId,
            id,
            payload.getDivisionCode().trim(),
            payload.getAssigneeIds(),
            actorLoginId
        );

        Map<String, Object> lookupParams = new HashMap<String, Object>();
        lookupParams.put("id", id);
        lookupParams.put("tenantId", tenantId);
        lookupParams.put("tenantCode", tenantCode);
        HaccpBaseWorkVO item = haccpBaseWorkDAO.selectWorkById(lookupParams);
        if (item == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "업무를 찾을 수 없습니다.");
        }
        return item;
    }

    @Override
    @Transactional
    public HaccpBaseWorkVO saveWorkTemplate(
            Long id,
            String tenantCode,
            HaccpBaseWorkTemplateSaveRequestVO payload,
            String actorLoginCode
    ) throws Exception {
        String normalizedTenantCode = normalizeTenantCode(tenantCode);
        Long tenantId = resolveTenantId(normalizedTenantCode);
        Long actorLoginId = resolveActorLoginId(tenantId, actorLoginCode);

        Map<String, Object> params = new HashMap<String, Object>();
        params.put("id", id);
        params.put("tenantId", tenantId);
        params.put("templateJson", StringUtils.hasText(payload.getTemplateJson()) ? payload.getTemplateJson() : null);
        params.put("templateHtml", StringUtils.hasText(payload.getTemplateHtml()) ? payload.getTemplateHtml() : null);
        params.put("updatedBy", actorLoginId);

        int updatedCount = haccpBaseWorkDAO.updateWorkTemplate(params);
        if (updatedCount == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "업무를 찾을 수 없습니다.");
        }

        Map<String, Object> lookupParams = new HashMap<String, Object>();
        lookupParams.put("id", id);
        lookupParams.put("tenantId", tenantId);
        lookupParams.put("tenantCode", normalizedTenantCode);
        HaccpBaseWorkVO item = haccpBaseWorkDAO.selectWorkById(lookupParams);
        if (item == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "업무를 찾을 수 없습니다.");
        }

        return item;
    }

    // 만료일 안내 기준/계산숫자 정리와 검증 (품목 소비기한 기준/계산숫자와 같은 규칙)
    // 만료일 관리 양식이 아니면 NONE/null, 기준이 NONE 이면 계산숫자 null, 그 외에는 1 이상 필수
    private void putExpirationNotice(Map<String, Object> params, HaccpBaseWorkSaveRequestVO payload, boolean expirationApply) {
        String status = expirationApply && StringUtils.hasText(payload.getExpirationNoticeStatus())
                ? payload.getExpirationNoticeStatus().trim()
                : EXPIRATION_NOTICE_NONE;
        if (!EXPIRATION_NOTICE_STATUSES.contains(status)) {
            throw new IllegalArgumentException("만료일 안내 기준이 올바르지 않습니다.");
        }
        Integer count = null;
        if (!EXPIRATION_NOTICE_NONE.equals(status)) {
            count = payload.getExpirationNoticeCount();
            if (count == null || count < 1) {
                throw new IllegalArgumentException("만료일 안내 계산숫자는 1 이상이어야 합니다.");
            }
        }
        params.put("expirationNoticeStatus", status);
        params.put("expirationNoticeCount", count);
    }

    // 업무 시작일, 반복 기준 정리와 검증. 시작일이 비면 4개 모두 null (기존 달력 기준)
    // 주차 기준은 월 이상 주기만, 시작일은 시작 연월 + 주차 + 요일로 서버가 계산한다
    private void putCycleAnchor(Map<String, Object> params, HaccpBaseWorkSaveRequestVO payload) {
        String type = StringUtils.hasText(payload.getCycleAnchorType()) ? payload.getCycleAnchorType().trim() : "DATE";
        LocalDate startDate;
        Integer week = null;
        Integer weekday = null;
        if ("WEEKDAY".equals(type)) {
            if (!WEEKDAY_ANCHOR_CYCLES.contains(HaccpWorkCycleDates.code(payload.getCycle()))) {
                throw new IllegalArgumentException("주차 기준은 월, 분기, 반기, 연간 주기에서만 쓸 수 있습니다.");
            }
            week = payload.getCycleAnchorWeek();
            weekday = payload.getCycleAnchorWeekday();
            if (week == null || !ANCHOR_WEEKS.contains(week)) {
                throw new IllegalArgumentException("시작 주차가 올바르지 않습니다.");
            }
            if (weekday == null || weekday < 1 || weekday > 7) {
                throw new IllegalArgumentException("시작 요일이 올바르지 않습니다.");
            }
            startDate = HaccpWorkCycleDates.monthWeekDate(parseStartMonth(payload.getWorkStartMonth()), week, weekday);
        } else if ("DATE".equals(type)) {
            startDate = parseStartDate(payload.getWorkStartDate());
        } else {
            throw new IllegalArgumentException("업무 기준일 설정이 올바르지 않습니다.");
        }
        params.put("workStartDate", startDate == null ? null : startDate.toString());
        params.put("cycleAnchorType", startDate == null ? null : type);
        params.put("cycleAnchorWeek", week);
        params.put("cycleAnchorWeekday", weekday);
    }

    // 일자 기준 업무 시작일(yyyy-MM-dd). 비면 null
    private LocalDate parseStartDate(String value) {
        if (!StringUtils.hasText(value)) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim());
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("업무 기준일 형식이 올바르지 않습니다.");
        }
    }

    // 주차 기준 시작 연월(yyyy-MM). 필수
    private YearMonth parseStartMonth(String value) {
        if (!StringUtils.hasText(value)) {
            throw new IllegalArgumentException("시작 연월은 필수입니다.");
        }
        try {
            return YearMonth.parse(value.trim());
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("시작 연월 형식이 올바르지 않습니다.");
        }
    }

    // 작성 문서가 있는 업무는 업무 기준일, 반복 기준을 바꿀 수 없다 (기존 문서의 주기 소속이 바뀌기 때문)
    private void ensureCycleAnchorUnchangedWhenWritten(Long tenantId, String tenantCode, Long id, Map<String, Object> params) throws Exception {
        if (haccpBaseWorkDAO.countWorkDocuments(tenantId, id) == 0) {
            return;
        }
        Map<String, Object> lookupParams = new HashMap<String, Object>();
        lookupParams.put("id", id);
        lookupParams.put("tenantId", tenantId);
        lookupParams.put("tenantCode", tenantCode);
        HaccpBaseWorkVO current = haccpBaseWorkDAO.selectWorkById(lookupParams);
        if (current == null) {
            return;
        }
        boolean changed = !Objects.equals(current.getWorkStartDate(), params.get("workStartDate"))
                || !Objects.equals(current.getCycleAnchorType(), params.get("cycleAnchorType"))
                || !Objects.equals(current.getCycleAnchorWeek(), params.get("cycleAnchorWeek"))
                || !Objects.equals(current.getCycleAnchorWeekday(), params.get("cycleAnchorWeekday"));
        if (changed) {
            throw new IllegalArgumentException("작성된 문서가 있어 업무 기준일을 바꿀 수 없습니다.");
        }
    }

    private void validatePayload(HaccpBaseWorkSaveRequestVO payload) {
        if (payload.getCategoryGroupId() == null) {
            throw new IllegalArgumentException("분류는 필수입니다.");
        }
        String divisionCode = payload.getDivisionCode() == null ? "" : payload.getDivisionCode().trim();
        if (divisionCode.length() > 3) {
            throw new IllegalArgumentException("구분코드는 최대 3자리까지 입력할 수 있습니다.");
        }
        if (!StringUtils.hasText(payload.getDivisionName())) {
            throw new IllegalArgumentException("구분명은 필수입니다.");
        }
        if (payload.getDivisionName().trim().length() > 50) {
            throw new IllegalArgumentException("구분명은 최대 50자리까지 입력할 수 있습니다.");
        }
        if (!StringUtils.hasText(payload.getCycle())) {
            throw new IllegalArgumentException("등록주기는 필수입니다.");
        }
        if (payload.getReviewerId() != null && payload.getReviewerId().longValue() <= 0L) {
            throw new IllegalArgumentException("검토자 정보가 올바르지 않습니다.");
        }
        if (payload.getApproverId() != null && payload.getApproverId().longValue() <= 0L) {
            throw new IllegalArgumentException("승인자 정보가 올바르지 않습니다.");
        }

        if (payload.getAssigneeIds() != null) {
            for (String assigneeId : payload.getAssigneeIds()) {
                String normalizedAssigneeId = normalizeAssigneeId(assigneeId);
                if (!StringUtils.hasText(normalizedAssigneeId)) {
                    throw new IllegalArgumentException("담당자 정보가 올바르지 않습니다.");
                }
                if (normalizedAssigneeId.length() > 10) {
                    throw new IllegalArgumentException("담당자 번호는 최대 10자리까지 입력할 수 있습니다.");
                }
            }
        }
    }

    private String generateWorkCode() throws Exception {
        if (haccpBaseWorkCodeIdGnrService == null) {
            throw new IllegalStateException("업무 코드 생성기가 초기화되지 않았습니다.");
        }
        return haccpBaseWorkCodeIdGnrService.getNextStringId();
    }

    private void validateWorkCodeDuplication(Long tenantId, Long categoryGroupId, String divisionCode, Long excludeId) throws Exception {
        Long existingId = haccpBaseWorkDAO.selectWorkIdByCode(tenantId, categoryGroupId, divisionCode);
        if (existingId != null && (excludeId == null || !Objects.equals(excludeId, existingId))) {
            throw new IllegalArgumentException("이미 사용 중인 구분코드입니다.");
        }
    }

    private void validateWorkCycleCode(Long tenantId, String cycle) throws Exception {
        if (haccpBaseWorkDAO.countWorkCycleCode(tenantId, normalizeCycle(cycle)) == 0) {
            throw new IllegalArgumentException("등록주기가 올바르지 않습니다.");
        }
    }

    private void saveWorkAuthorityMappings(
            Long tenantId,
            Long workId,
            String cataTypeCode,
            List<String> assigneeIds,
            Long actorLoginId
    ) throws Exception {
        Map<String, Object> deleteParams = new HashMap<String, Object>();
        deleteParams.put("tenantId", tenantId);
        deleteParams.put("workId", workId);
        haccpBaseWorkDAO.deleteWorkAuthorityMappings(deleteParams);

        if (assigneeIds == null || assigneeIds.isEmpty()) {
            return;
        }

        Set<String> uniqueAssigneeIds = new LinkedHashSet<String>();
        for (String assigneeId : assigneeIds) {
            String normalizedAssigneeId = normalizeAssigneeId(assigneeId);
            if (StringUtils.hasText(normalizedAssigneeId)) {
                uniqueAssigneeIds.add(normalizedAssigneeId);
            }
        }

        for (String assigneeId : uniqueAssigneeIds) {
            Map<String, Object> insertParams = new HashMap<String, Object>();
            insertParams.put("tenantId", tenantId);
            insertParams.put("workId", workId);
            insertParams.put("cataTypeCode", cataTypeCode);
            insertParams.put("employeeNo", assigneeId);
            insertParams.put("createdBy", actorLoginId);
            insertParams.put("updatedBy", actorLoginId);
            haccpBaseWorkDAO.insertWorkAuthorityMapping(insertParams);
        }
    }

    private Long resolveTenantId(String tenantCode) throws Exception {
        Long tenantId = haccpBaseWorkDAO.selectTenantIdByCode(tenantCode);
        if (tenantId == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "테넌트를 찾을 수 없습니다: " + tenantCode);
        }
        return tenantId;
    }

    private Long resolveActorLoginId(Long tenantId, String actorLoginCode) throws Exception {
        if (!StringUtils.hasText(actorLoginCode)) {
            return null;
        }

        Map<String, Object> params = new HashMap<String, Object>();
        params.put("tenantId", tenantId);
        params.put("loginCode", actorLoginCode.trim());
        return haccpBaseWorkDAO.selectLoginIdByTenantAndLoginCode(params);
    }

    private String normalizeTenantCode(String tenantCode) {
        return StringUtils.hasText(tenantCode) ? tenantCode.trim().toUpperCase() : "";
    }

    private String normalizeActive(String active) {
        if (!StringUtils.hasText(active)) {
            return null;
        }
        String normalized = active.trim().toUpperCase();
        return ("Y".equals(normalized) || "N".equals(normalized)) ? normalized : null;
    }

    // 검색 키워드 앞뒤 공백을 지우고 빈 값이면 조건을 걸지 않도록 null 로 만든다
    private String normalizeKeyword(String keyword) {
        return StringUtils.hasText(keyword) ? keyword.trim() : null;
    }

    private String normalizeCycle(String cycle) {
        return StringUtils.hasText(cycle) ? cycle.trim() : "";
    }

    private String normalizeAssigneeId(String assigneeId) {
        return StringUtils.hasText(assigneeId) ? assigneeId.trim() : "";
    }
}
