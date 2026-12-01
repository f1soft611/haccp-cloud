import { apiClient } from '../api/apiClient';

// HCP 업무 기안 sub 값. 화면 상태는 문자열, 날짜는 yyyy-MM-dd
export type ApprovalSubValues = {
  equipmentId: string;
  materialType: string;
  certificationUserId: string;
  // 검교정구분 공통코드 VC_KIND item_code (HCP-CALIB 만)
  vcKind: string;
  inspectedDate: string;
  expirationDate: string;
};

export type HaccpBaseWorkItem = {
  id: string;
  approvalId?: string;
  draftNumber?: string;
  title?: string;
  tenantCode: string;
  categoryGroupId: string;
  categoryCode: string;
  categoryName: string;
  categorySortOrder: number;
  divisionCode: string;
  divisionName: string;
  cycle: string;
  cycleName: string;
  cycleDate?: string;
  workStartDate?: string;
  cycleAnchorType?: string;
  cycleAnchorWeek?: number | null;
  cycleAnchorWeekday?: number | null;
  active: boolean;
  expirationApply: boolean;
  expirationNoticeStatus?: string;
  expirationNoticeCount?: number | null;
  approvalApply: boolean;
  duplicateApply: boolean;
  createdBy?: string;
  createdAt?: string;
  owner?: string;
  assigneeSummary?: string;
  assigneeIds: string[];
  referenceIds: string[];
  reviewerId?: string;
  reviewerName?: string;
  approverId?: string;
  approverName?: string;
  assigneeMapped: boolean;
  templateJson?: string;
  templateHtml?: string;
  hasDocument: boolean;
  todoStatus?: 'DRAFT' | 'IN_PROGRESS' | 'ACTIVE';
  approvalStatusType?: string;
  approvalStatusTypeName?: string;
  latestStatusAt?: string;
  drafterAppStatus?: string;
  reviewerAppStatus?: string;
  approverAppStatus?: string;
  isOwner?: boolean;
  isActorTurn?: boolean;
  readOnly?: boolean;
  canTempSave?: boolean;
  canSubmit?: boolean;
  cycleLocked?: boolean;
  lockedApprovalId?: string;
  canSubmitCancel?: boolean;
  canApprove?: boolean;
  canConfirm?: boolean;
  lastOwnerStatus?: boolean;
  writtenInCycle?: boolean;
  pendingApprovalAlert?: boolean;
  pendingArrivalAt?: string;
  lastReportDate?: string;
  lastWriterName?: string;
  lastReportApprovalId?: string;
  cycleEndDate?: string;
  approvalRequestLabel?: string;
  submittedAt?: string;
  unwrittenCount?: number;
  inProgressCycleCount?: number;
  approvedCycleCount?: number;
  rejectedCycleCount?: number;
  sub?: ApprovalSubValues;
};

export type HaccpApprovalCommentItem = {
  id: string;
  parentCommentId?: string;
  createdBy?: string;
  createdByLoginCode?: string;
  author: string;
  authorProfileImage?: string;
  text: string;
  createdAt: string;
  likeCount: number;
  likedByMe: boolean;
  answerTypeName: string;
  isSystem: boolean;
  isDeleted: boolean;
};

type RawHaccpBaseWorkItem = {
  draftingWorkCategoryId?: number | string | null;
  id?: number | string | null;
  approvalId?: number | string | null;
  electronicApprovalId?: number | string | null;
  electronic_approval_id?: number | string | null;
  eaExeId?: string | null;
  ea_exe_id?: string | null;
  title?: string | null;
  eaTitle?: string | null;
  ea_title?: string | null;
  tenantCode?: string | null;
  categoryGroupId?: number | string | null;
  draftingWorkCategoryGroupId?: number | string | null;
  categoryCode?: string | null;
  cataCode?: string | null;
  categoryName?: string | null;
  categoryNm?: string | null;
  categorySortOrder?: number | string | null;
  category_sort_order?: number | string | null;
  divisionCode?: string | null;
  cataTypeCode?: string | null;
  divisionName?: string | null;
  codeName?: string | null;
  cycle?: string | null;
  regTerm?: string | null;
  cycleName?: string | null;
  cycleDate?: string | null;
  cycle_date?: string | null;
  workStartDate?: string | null;
  cycleAnchorType?: string | null;
  cycleAnchorWeek?: number | string | null;
  cycleAnchorWeekday?: number | string | null;
  active?: boolean | string | null;
  useAt?: string | null;
  expirationApply?: boolean | string | null;
  expirationNoticeStatus?: string | null;
  expirationNoticeCount?: number | string | null;
  approvalApply?: boolean | string | null;
  duplicateApply?: boolean | string | null;
  createdBy?: string | number | null;
  createdAt?: string | null;
  owner?: string | null;
  assigneeSummary?: string | null;
  assigneeIdsCsv?: string | null;
  referenceIdsCsv?: string | null;
  reference_ids_csv?: string | null;
  reviewerId?: number | string | null;
  reviewerName?: string | null;
  approverId?: number | string | null;
  approverName?: string | null;
  assigneeMapped?: boolean | string | null;
  templateJson?: unknown;
  templateHtml?: string | null;
  template_json?: unknown;
  template_html?: string | null;
  hasDocument?: boolean | string | null;
  has_document?: boolean | string | null;
  todoStatus?: string | null;
  todo_status?: string | null;
  approvalStatusType?: string | null;
  approval_status_type?: string | null;
  approvalStatusTypeName?: string | null;
  approval_status_type_name?: string | null;
  latestStatusAt?: string | null;
  latest_status_at?: string | null;
  drafterAppStatus?: string | null;
  drafter_app_status?: string | null;
  reviewerAppStatus?: string | null;
  reviewer_app_status?: string | null;
  approverAppStatus?: string | null;
  approver_app_status?: string | null;
  isOwner?: boolean | string | null;
  is_owner?: boolean | string | null;
  isActorTurn?: boolean | string | null;
  is_actor_turn?: boolean | string | null;
  readOnly?: boolean | string | null;
  read_only?: boolean | string | null;
  canTempSave?: boolean | string | null;
  can_temp_save?: boolean | string | null;
  canSubmit?: boolean | string | null;
  can_submit?: boolean | string | null;
  cycleLocked?: boolean | string | null;
  cycle_locked?: boolean | string | null;
  lockedApprovalId?: number | string | null;
  locked_approval_id?: number | string | null;
  canSubmitCancel?: boolean | string | null;
  can_submit_cancel?: boolean | string | null;
  canApprove?: boolean | string | null;
  can_approve?: boolean | string | null;
  canConfirm?: boolean | string | null;
  can_confirm?: boolean | string | null;
  lastOwnerStatus?: boolean | string | null;
  last_owner_status?: boolean | string | null;
  writtenInCycle?: boolean | string | null;
  written_in_cycle?: boolean | string | null;
  pendingApprovalAlert?: boolean | string | null;
  pending_approval_alert?: boolean | string | null;
  pendingArrivalAt?: string | null;
  pending_arrival_at?: string | null;
  lastReportDate?: string | null;
  last_report_date?: string | null;
  lastWriterName?: string | null;
  last_writer_name?: string | null;
  lastReportApprovalId?: string | number | null;
  last_report_approval_id?: string | number | null;
  cycleEndDate?: string | null;
  cycle_end_date?: string | null;
  approvalRequestLabel?: string | null;
  approval_request_label?: string | null;
  submittedAt?: string | null;
  submitted_at?: string | null;
  unwrittenCount?: number | string | null;
  unwritten_count?: number | string | null;
  inProgressCycleCount?: number | string | null;
  in_progress_cycle_count?: number | string | null;
  approvedCycleCount?: number | string | null;
  approved_cycle_count?: number | string | null;
  rejectedCycleCount?: number | string | null;
  rejected_cycle_count?: number | string | null;
  sub?: {
    equipmentId?: number | string | null;
    materialType?: string | null;
    certificationUserId?: number | string | null;
    vcKind?: string | null;
    inspectedDate?: string | null;
    expirationDate?: string | null;
  } | null;
};

type ResultEnvelope<T> = {
  resultCode?: number | string;
  resultMessage?: string;
  result?: {
    resultList?: T[];
    item?: T;
    message?: string;
  };
};

// 저장 응답 확인. 백엔드가 입력 오류를 HTTP 200 + resultCode 900 으로 주는 경우를 실패로 바꾼다
function assertSuccess(data: unknown): void {
  if (!data || Array.isArray(data) || typeof data !== 'object') {
    return;
  }
  const envelope = data as ResultEnvelope<unknown>;
  const resultCode = Number(envelope.resultCode);
  if (envelope.resultCode !== undefined && Number.isFinite(resultCode) && resultCode !== 200) {
    const message =
      envelope.result?.message || envelope.resultMessage || '요청 처리 중 오류가 발생했습니다.';
    throw { response: { data: { message } }, message };
  }
}

type RawHaccpApprovalCommentItem = {
  commentId?: number | string | null;
  commentid?: number | string | null;
  parentCommentId?: number | string | null;
  parentcommentid?: number | string | null;
  parent_history_id?: number | string | null;
  actorName?: string | null;
  actorname?: string | null;
  actorProfileImage?: string | null;
  actorprofileimage?: string | null;
  actor_profile_image?: string | null;
  text?: string | null;
  createdAt?: string | null;
  createdat?: string | null;
  created_at?: string | null;
  answerAt?: string | null;
  answerat?: string | null;
  answer_at?: string | null;
  answerTypeName?: string | null;
  answertypename?: string | null;
  likeCount?: number | string | null;
  likecount?: number | string | null;
  likedByMe?: boolean | string | null;
  likedbyme?: boolean | string | null;
  createdBy?: number | string | null;
  createdby?: number | string | null;
  createdByLoginCode?: string | null;
  createdbylogincode?: string | null;
  isDeleted?: boolean | string | null;
  isdeleted?: boolean | string | null;
};

function normalizeText(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (value == null) {
    return '';
  }
  return String(value).trim();
}

function normalizeBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  const normalized = normalizeText(value).toUpperCase();
  return normalized === 'Y' || normalized === 'TRUE' || normalized === '1';
}

// 비어 있으면 null, 아니면 숫자
function normalizeNullableNumber(value: unknown): number | null {
  return value == null || value === '' ? null : Number(value);
}

function normalizeStringArrayFromCsv(value: unknown): string[] {
  const csv = normalizeText(value);
  if (!csv) {
    return [];
  }

  return csv
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function normalizeTemplateJson(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (value == null) {
    return '';
  }

  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return '';
    }
  }

  return String(value).trim();
}

function normalizeTodoStatus(
  value: unknown,
): 'DRAFT' | 'IN_PROGRESS' | 'ACTIVE' {
  const normalized = normalizeText(value).toUpperCase();
  if (normalized === 'ACTIVE') {
    return 'ACTIVE';
  }
  if (normalized === 'IN_PROGRESS') {
    return 'IN_PROGRESS';
  }
  return 'DRAFT';
}

function normalizeApprovalCommentItem(
  raw: RawHaccpApprovalCommentItem,
): HaccpApprovalCommentItem {
  const answerTypeName = normalizeText(
    raw.answerTypeName ?? raw.answertypename,
  );
  const createdAt = normalizeText(
    raw.createdAt ??
      raw.createdat ??
      raw.created_at ??
      raw.answerAt ??
      raw.answerat ??
      raw.answer_at,
  );
  return {
    id: normalizeText(raw.commentId ?? raw.commentid),
    parentCommentId: normalizeText(
      raw.parentCommentId ?? raw.parentcommentid ?? raw.parent_history_id,
    ),
    createdBy: normalizeText(raw.createdBy ?? raw.createdby),
    createdByLoginCode:
      normalizeText(raw.createdByLoginCode ?? raw.createdbylogincode) ||
      undefined,
    author: normalizeText(raw.actorName ?? raw.actorname) || '시스템',
    authorProfileImage:
      normalizeText(
        raw.actorProfileImage ??
          raw.actorprofileimage ??
          raw.actor_profile_image,
      ) || undefined,
    text: normalizeText(raw.text),
    createdAt,
    likeCount: Number(raw.likeCount ?? raw.likecount ?? 0) || 0,
    likedByMe: normalizeBoolean(raw.likedByMe ?? raw.likedbyme),
    answerTypeName,
    isSystem: answerTypeName.toUpperCase() === 'SYSTEM',
    isDeleted: normalizeBoolean(raw.isDeleted ?? raw.isdeleted),
  };
}

function normalizeApprovalSub(
    raw: NonNullable<RawHaccpBaseWorkItem['sub']>,
): ApprovalSubValues {
  return {
    equipmentId: normalizeText(raw.equipmentId),
    materialType: normalizeText(raw.materialType),
    certificationUserId: normalizeText(raw.certificationUserId),
    vcKind: normalizeText(raw.vcKind),
    inspectedDate: normalizeText(raw.inspectedDate),
    expirationDate: normalizeText(raw.expirationDate),
  };
}

// 전송용: id 는 숫자, 빈 값은 undefined
export function toApprovalSubRequest(sub?: ApprovalSubValues) {
  if (!sub) {
    return undefined;
  }
  return {
    equipmentId: sub.equipmentId ? Number(sub.equipmentId) : undefined,
    materialType: sub.materialType || undefined,
    certificationUserId: sub.certificationUserId
        ? Number(sub.certificationUserId)
        : undefined,
    vcKind: sub.vcKind || undefined,
    inspectedDate: sub.inspectedDate || undefined,
    expirationDate: sub.expirationDate || undefined,
  };
}

function normalizeItem(raw: RawHaccpBaseWorkItem): HaccpBaseWorkItem {
  return {
    id: normalizeText(raw.id ?? raw.draftingWorkCategoryId),
    approvalId: normalizeText(
      raw.approvalId ?? raw.electronicApprovalId ?? raw.electronic_approval_id,
    ),
    draftNumber: normalizeText(raw.eaExeId ?? raw.ea_exe_id),
    title: normalizeText(raw.title ?? raw.eaTitle ?? raw.ea_title),
    tenantCode: normalizeText(raw.tenantCode),
    categoryGroupId: normalizeText(
      raw.categoryGroupId ?? raw.draftingWorkCategoryGroupId,
    ),
    categoryCode: normalizeText(raw.categoryCode ?? raw.cataCode),
    categoryName: normalizeText(raw.categoryName ?? raw.categoryNm),
    categorySortOrder: Number(
      raw.categorySortOrder ?? raw.category_sort_order ?? 0,
    ),
    divisionCode: normalizeText(raw.divisionCode ?? raw.cataTypeCode),
    divisionName: normalizeText(raw.divisionName ?? raw.codeName),
    cycle: normalizeText(raw.cycle ?? raw.regTerm),
    cycleName: normalizeText(raw.cycleName) || normalizeText(raw.cycle ?? raw.regTerm),
    cycleDate: normalizeText(raw.cycleDate ?? raw.cycle_date),
    workStartDate: normalizeText(raw.workStartDate),
    cycleAnchorType: normalizeText(raw.cycleAnchorType),
    cycleAnchorWeek: normalizeNullableNumber(raw.cycleAnchorWeek),
    cycleAnchorWeekday: normalizeNullableNumber(raw.cycleAnchorWeekday),
    active: normalizeBoolean(raw.active ?? raw.useAt),
    expirationApply: normalizeBoolean(raw.expirationApply),
    expirationNoticeStatus: normalizeText(raw.expirationNoticeStatus) || 'NONE',
    expirationNoticeCount:
        raw.expirationNoticeCount == null || raw.expirationNoticeCount === ''
            ? null
            : Number(raw.expirationNoticeCount),
    // 값이 없으면 결재 적용(true)
    approvalApply:
        normalizeText(raw.approvalApply) === ''
            ? true
            : normalizeBoolean(raw.approvalApply),
    // 값이 없으면 불허(false)
    duplicateApply: normalizeBoolean(raw.duplicateApply),
    createdBy: normalizeText(raw.createdBy),
    createdAt: normalizeText(raw.createdAt),
    owner: normalizeText(raw.owner),
    assigneeSummary: normalizeText(raw.assigneeSummary),
    assigneeIds: normalizeStringArrayFromCsv(raw.assigneeIdsCsv),
    referenceIds: normalizeStringArrayFromCsv(
      raw.referenceIdsCsv ?? raw.reference_ids_csv,
    ),
    reviewerId: normalizeText(raw.reviewerId),
    reviewerName: normalizeText(raw.reviewerName),
    approverId: normalizeText(raw.approverId),
    approverName: normalizeText(raw.approverName),
    assigneeMapped: normalizeBoolean(raw.assigneeMapped),
    templateJson: normalizeTemplateJson(raw.templateJson ?? raw.template_json),
    templateHtml: normalizeText(raw.templateHtml ?? raw.template_html),
    hasDocument: normalizeBoolean(raw.hasDocument ?? raw.has_document),
    todoStatus: normalizeTodoStatus(raw.todoStatus ?? raw.todo_status),
    approvalStatusType: normalizeText(
      raw.approvalStatusType ?? raw.approval_status_type,
    ),
    approvalStatusTypeName: normalizeText(
      raw.approvalStatusTypeName ?? raw.approval_status_type_name,
    ),
    latestStatusAt: normalizeText(raw.latestStatusAt ?? raw.latest_status_at),
    drafterAppStatus: normalizeText(
      raw.drafterAppStatus ?? raw.drafter_app_status,
    ),
    reviewerAppStatus: normalizeText(
      raw.reviewerAppStatus ?? raw.reviewer_app_status,
    ),
    approverAppStatus: normalizeText(
      raw.approverAppStatus ?? raw.approver_app_status,
    ),
    isOwner: normalizeBoolean(raw.isOwner ?? raw.is_owner),
    isActorTurn: normalizeBoolean(raw.isActorTurn ?? raw.is_actor_turn),
    readOnly: normalizeBoolean(raw.readOnly ?? raw.read_only),
    canTempSave: normalizeBoolean(raw.canTempSave ?? raw.can_temp_save),
    canSubmit: normalizeBoolean(raw.canSubmit ?? raw.can_submit),
    cycleLocked: normalizeBoolean(raw.cycleLocked ?? raw.cycle_locked),
    lockedApprovalId: normalizeText(raw.lockedApprovalId ?? raw.locked_approval_id),
    canSubmitCancel: normalizeBoolean(
      raw.canSubmitCancel ?? raw.can_submit_cancel,
    ),
    canApprove: normalizeBoolean(raw.canApprove ?? raw.can_approve),
    canConfirm: normalizeBoolean(raw.canConfirm ?? raw.can_confirm),
    lastOwnerStatus: normalizeBoolean(
      raw.lastOwnerStatus ?? raw.last_owner_status,
    ),
    writtenInCycle: normalizeBoolean(
      raw.writtenInCycle ?? raw.written_in_cycle,
    ),
    pendingApprovalAlert: normalizeBoolean(
      raw.pendingApprovalAlert ?? raw.pending_approval_alert,
    ),
    pendingArrivalAt: normalizeText(
      raw.pendingArrivalAt ?? raw.pending_arrival_at,
    ),
    lastReportDate: normalizeText(raw.lastReportDate ?? raw.last_report_date),
    lastWriterName: normalizeText(raw.lastWriterName ?? raw.last_writer_name),
    lastReportApprovalId: normalizeText(raw.lastReportApprovalId ?? raw.last_report_approval_id),
    cycleEndDate: normalizeText(raw.cycleEndDate ?? raw.cycle_end_date),
    approvalRequestLabel: normalizeText(raw.approvalRequestLabel ?? raw.approval_request_label),
    submittedAt: normalizeText(raw.submittedAt ?? raw.submitted_at),
    unwrittenCount: Number(raw.unwrittenCount ?? raw.unwritten_count ?? 0) || 0,
    inProgressCycleCount: Number(raw.inProgressCycleCount ?? raw.in_progress_cycle_count ?? 0) || 0,
    approvedCycleCount: Number(raw.approvedCycleCount ?? raw.approved_cycle_count ?? 0) || 0,
    rejectedCycleCount: Number(raw.rejectedCycleCount ?? raw.rejected_cycle_count ?? 0) || 0,
    sub: raw.sub ? normalizeApprovalSub(raw.sub) : undefined,
  };
}

export async function listHaccpBaseWorks(params: {
  tenantCode: string;
  active?: 'Y' | 'N';
  categoryId?: string;
  keyword?: string;
}): Promise<HaccpBaseWorkItem[]> {
  const { data } = await apiClient.get<
    RawHaccpBaseWorkItem[] | ResultEnvelope<RawHaccpBaseWorkItem>
  >('/v1/haccp-base/works', {
    headers: { 'x-tenant-code': params.tenantCode },
    params: {
      active: params.active || undefined,
      categoryId: params.categoryId || undefined,
      keyword: params.keyword || undefined,
    },
  });

  const items = Array.isArray(data) ? data : (data?.result?.resultList ?? []);
  return items.map(normalizeItem);
}

// 업무 추가 시 업무 시작일 기본값으로 쓸 테넌트 서비스 시작일(YYYY-MM-DD, 없으면 '')
export async function getTenantServiceStartDate(params: {
  tenantCode: string;
}): Promise<string> {
  const { data } = await apiClient.get<{ result?: { serviceStartDate?: string | null } }>(
    '/v1/haccp-base/works/service-start-date',
    { headers: { 'x-tenant-code': params.tenantCode } },
  );
  return data?.result?.serviceStartDate ?? '';
}

export async function listHaccpWorkTodos(params: {
  tenantCode: string;
}): Promise<HaccpBaseWorkItem[]> {
  const { data } = await apiClient.get<
    RawHaccpBaseWorkItem[] | ResultEnvelope<RawHaccpBaseWorkItem>
  >('/v1/dashboard/todos', {
    headers: { 'x-tenant-code': params.tenantCode },
  });

  const items = Array.isArray(data) ? data : (data?.result?.resultList ?? []);
  return items.map(normalizeItem);
}

// 캘린더용: 업무별·주기 기준일별 결재문서 상태 (날짜는 YYYY-MM-DD로 주고받는다)
export type HaccpWorkCycleInstance = {
  workId: string;
  cycleDate: string;
  approvalId: string;
  statusType: string;
  registeredDate: string;
  title: string;
  targetName: string; // 만료일관리 문서의 대상: 설비명 또는 사원명, 품목유형 코드 (일반 업무와 대상 없는 문서는 '')
  materialType: string;
};

type RawHaccpWorkCycleInstance = {
  workId?: string | number | null;
  cycleDate?: string | null;
  approvalId?: string | number | null;
  statusType?: string | null;
  registeredDate?: string | null;
  title?: string | null;
  targetName?: string | null;
  materialType?: string | null;
};

export type HaccpWorkExpiration = {
  workId: string;
  approvalId: string;
  // yyyy-MM-dd
  expirationDate: string;
  equipmentId: string;
  materialType: string;
  certificationUserId: string;
  // 설비명 또는 사원명 (품목유형 업무는 '')
  targetName: string;
};

type RawHaccpWorkExpiration = {
  workId?: string | number | null;
  approvalId?: string | number | null;
  expirationDate?: string | null;
  equipmentId?: string | number | null;
  materialType?: string | null;
  certificationUserId?: string | number | null;
  targetName?: string | null;
};

function toIdText(value: string | number | null | undefined): string {
  return value == null ? '' : String(value);
}

function toDashedDate(compact: string | null | undefined): string {
  return /^\d{8}$/.test(compact ?? '')
      ? `${compact!.slice(0, 4)}-${compact!.slice(4, 6)}-${compact!.slice(6, 8)}`
      : '';
}

export type HaccpWorkCycleResult = {
  instances: HaccpWorkCycleInstance[];
  displayStartDate: string;
  expirations: HaccpWorkExpiration[];
};

export async function listHaccpWorkTodoCycles(params: {
  tenantCode: string;
  fromDate: string;
  toDate: string;
}): Promise<HaccpWorkCycleResult> {
  const toCompact = (date: string) => date.replace(/-/g, '');
  const { data } = await apiClient.get<
      | RawHaccpWorkCycleInstance[]
      | (ResultEnvelope<RawHaccpWorkCycleInstance> & {
    result?: { displayStartDate?: string | null; expirations?: RawHaccpWorkExpiration[] | null };
  })
  >('/v1/dashboard/todo-cycles', {
    headers: { 'x-tenant-code': params.tenantCode },
    params: {
      fromDate: toCompact(params.fromDate),
      toDate: toCompact(params.toDate),
    },
  });

  const items = Array.isArray(data) ? data : (data?.result?.resultList ?? []);
  return {
    instances: items
    .filter((item) => /^\d{8}$/.test(item.cycleDate ?? ''))
    .map((item) => ({
      workId: String(item.workId ?? ''),
      cycleDate: toDashedDate(item.cycleDate),
      approvalId: String(item.approvalId ?? ''),
      statusType: item.statusType ?? '',
      registeredDate: toDashedDate(item.registeredDate),
      title: (item.title ?? '').trim(),
      targetName: (item.targetName ?? '').trim(),
      materialType: (item.materialType ?? '').trim(),
    })),
    displayStartDate: Array.isArray(data) ? '' : toDashedDate(data?.result?.displayStartDate),
    expirations: (Array.isArray(data) ? [] : (data?.result?.expirations ?? []))
    .filter((item) => /^\d{8}$/.test(item.expirationDate ?? ''))
    .map((item) => ({
      workId: toIdText(item.workId),
      approvalId: toIdText(item.approvalId),
      expirationDate: toDashedDate(item.expirationDate),
      equipmentId: toIdText(item.equipmentId),
      materialType: (item.materialType ?? '').trim(),
      certificationUserId: toIdText(item.certificationUserId),
      targetName: (item.targetName ?? '').trim(),
    })),
  };
}

export async function listHaccpWorkApprovalAlerts(params: {
  tenantCode: string;
}): Promise<HaccpBaseWorkItem[]> {
  const { data } = await apiClient.get<
    RawHaccpBaseWorkItem[] | ResultEnvelope<RawHaccpBaseWorkItem>
  >('/v1/dashboard/approval-alerts', {
    headers: { 'x-tenant-code': params.tenantCode },
  });

  const items = Array.isArray(data) ? data : (data?.result?.resultList ?? []);
  return items.map(normalizeItem);
}

export async function getHaccpWorkDraftTemplate(params: {
  tenantCode: string;
  id: string;
  idType?: 'work' | 'approval';
  cycleDate?: string;
  fresh?: boolean;
}): Promise<HaccpBaseWorkItem> {
  const { data } = await apiClient.get<
      RawHaccpBaseWorkItem | ResultEnvelope<RawHaccpBaseWorkItem>
  >(`/v1/haccp-work/drafts/${params.id}/template`, {
    headers: { 'x-tenant-code': params.tenantCode },
    params: {
      idType: params.idType || 'work',
      ...(params.cycleDate ? { cycleDate: params.cycleDate } : {}),
      ...(params.fresh ? { fresh: true } : {}),
    },
  });

  const envelope = data as ResultEnvelope<RawHaccpBaseWorkItem>;
  const item = Array.isArray(data)
    ? data[0]
    : (envelope?.result?.item ??
      envelope?.result?.resultList?.[0] ??
      (data as RawHaccpBaseWorkItem));

  return normalizeItem(item ?? {});
}

export async function getHaccpBaseWorkById(params: {
  tenantCode: string;
  id: string;
}): Promise<HaccpBaseWorkItem> {
  const { data } = await apiClient.get<
    RawHaccpBaseWorkItem | ResultEnvelope<RawHaccpBaseWorkItem>
  >(`/v1/haccp-base/works/${params.id}`, {
    headers: { 'x-tenant-code': params.tenantCode },
  });

  const envelope = data as ResultEnvelope<RawHaccpBaseWorkItem>;
  const item = Array.isArray(data)
    ? data[0]
    : (envelope?.result?.item ??
      envelope?.result?.resultList?.[0] ??
      (data as RawHaccpBaseWorkItem));

  return normalizeItem(item ?? {});
}

export async function createHaccpBaseWork(payload: {
  tenantCode: string;
  categoryGroupId: string;
  divisionCode: string;
  divisionName: string;
  cycle: string;
  active: boolean;
  expirationApply: boolean;
  expirationNoticeStatus: string;
  expirationNoticeCount: number | null;
  cycleAnchorType: string;
  workStartDate: string;
  workStartMonth: string;
  cycleAnchorWeek: number | null;
  cycleAnchorWeekday: number | null;
  approvalApply: boolean;
  duplicateApply: boolean;
  reviewerId?: string;
  approverId?: string;
  assigneeIds?: string[];
}): Promise<HaccpBaseWorkItem> {
  const { data } = await apiClient.post<
    RawHaccpBaseWorkItem | ResultEnvelope<RawHaccpBaseWorkItem>
  >(
    '/v1/haccp-base/works',
    {
      categoryGroupId: Number(payload.categoryGroupId),
      divisionCode: payload.divisionCode,
      divisionName: payload.divisionName,
      cycle: payload.cycle,
      active: payload.active,
      expirationApply: payload.expirationApply,
      expirationNoticeStatus: payload.expirationNoticeStatus,
      expirationNoticeCount: payload.expirationNoticeCount,
      cycleAnchorType: payload.cycleAnchorType,
      workStartDate: payload.workStartDate,
      workStartMonth: payload.workStartMonth,
      cycleAnchorWeek: payload.cycleAnchorWeek,
      cycleAnchorWeekday: payload.cycleAnchorWeekday,
      approvalApply: payload.approvalApply,
      duplicateApply: payload.duplicateApply,
      reviewerId: payload.reviewerId ? Number(payload.reviewerId) : null,
      approverId: payload.approverId ? Number(payload.approverId) : null,
      assigneeIds: payload.assigneeIds ?? [],
    },
    { headers: { 'x-tenant-code': payload.tenantCode } },
  );
  assertSuccess(data);

  const item = Array.isArray(data)
    ? data[0]
    : ((data as ResultEnvelope<RawHaccpBaseWorkItem>)?.result?.item ??
      (data as RawHaccpBaseWorkItem));

  return normalizeItem(item ?? {});
}

export async function updateHaccpBaseWork(payload: {
  tenantCode: string;
  id: string;
  categoryGroupId: string;
  divisionCode: string;
  divisionName: string;
  cycle: string;
  active: boolean;
  expirationApply: boolean;
  expirationNoticeStatus: string;
  expirationNoticeCount: number | null;
  cycleAnchorType: string;
  workStartDate: string;
  workStartMonth: string;
  cycleAnchorWeek: number | null;
  cycleAnchorWeekday: number | null;
  approvalApply: boolean;
  duplicateApply: boolean;
  reviewerId?: string;
  approverId?: string;
  assigneeIds?: string[];
}): Promise<HaccpBaseWorkItem> {
  const { data } = await apiClient.put<
    RawHaccpBaseWorkItem | ResultEnvelope<RawHaccpBaseWorkItem>
  >(
    `/v1/haccp-base/works/${payload.id}`,
    {
      categoryGroupId: Number(payload.categoryGroupId),
      divisionCode: payload.divisionCode,
      divisionName: payload.divisionName,
      cycle: payload.cycle,
      active: payload.active,
      expirationApply: payload.expirationApply,
      expirationNoticeStatus: payload.expirationNoticeStatus,
      expirationNoticeCount: payload.expirationNoticeCount,
      cycleAnchorType: payload.cycleAnchorType,
      workStartDate: payload.workStartDate,
      workStartMonth: payload.workStartMonth,
      cycleAnchorWeek: payload.cycleAnchorWeek,
      cycleAnchorWeekday: payload.cycleAnchorWeekday,
      approvalApply: payload.approvalApply,
      duplicateApply: payload.duplicateApply,
      reviewerId: payload.reviewerId ? Number(payload.reviewerId) : null,
      approverId: payload.approverId ? Number(payload.approverId) : null,
      assigneeIds: payload.assigneeIds ?? [],
    },
    { headers: { 'x-tenant-code': payload.tenantCode } },
  );
  assertSuccess(data);

  const item = Array.isArray(data)
    ? data[0]
    : ((data as ResultEnvelope<RawHaccpBaseWorkItem>)?.result?.item ??
      (data as RawHaccpBaseWorkItem));

  return normalizeItem(item ?? {});
}

export async function saveHaccpBaseWorkTemplate(payload: {
  tenantCode: string;
  id: string;
  templateJson: string;
  templateHtml: string;
}): Promise<HaccpBaseWorkItem> {
  const { data } = await apiClient.put<
    RawHaccpBaseWorkItem | ResultEnvelope<RawHaccpBaseWorkItem>
  >(
    `/v1/haccp-base/works/${payload.id}/template`,
    {
      templateJson: payload.templateJson,
      templateHtml: payload.templateHtml,
    },
    {
      headers: { 'x-tenant-code': payload.tenantCode },
    },
  );
  assertSuccess(data);

  const envelope = data as ResultEnvelope<RawHaccpBaseWorkItem>;
  const item = Array.isArray(data)
    ? data[0]
    : (envelope?.result?.item ??
      envelope?.result?.resultList?.[0] ??
      (data as RawHaccpBaseWorkItem));

  return normalizeItem(item ?? {});
}

export async function deleteHaccpWorkDraft(payload: {
  tenantCode: string;
  approvalId: string;
}): Promise<void> {
  const { data } = await apiClient.delete(`/v1/haccp-work/drafts/${payload.approvalId}`, {
    headers: { 'x-tenant-code': payload.tenantCode },
  });
  assertSuccess(data);
}

export async function saveHaccpWorkTempDraft(payload: {
  tenantCode: string;
  id: string;
  title?: string;
  templateJson: string;
  templateHtml: string;
  referenceIds?: string[];
  cycleDate?: string;
  reportDate?: string;
  approvalId?: string;
  sub?: ApprovalSubValues;
}): Promise<HaccpBaseWorkItem> {
  const { data } = await apiClient.post<
    RawHaccpBaseWorkItem | ResultEnvelope<RawHaccpBaseWorkItem>
  >(
    `/v1/haccp-work/drafts/${payload.id}/temp-save`,
    {
      title: payload.title,
      templateJson: payload.templateJson,
      templateHtml: payload.templateHtml,
      referenceIds: payload.referenceIds ?? [],
      cycleDate: payload.cycleDate || undefined,
      reportDate: payload.reportDate || undefined,
      approvalId: payload.approvalId || undefined,
      sub: toApprovalSubRequest(payload.sub),
    },
    {
      headers: { 'x-tenant-code': payload.tenantCode },
    },
  );
  assertSuccess(data);

  const envelope = data as ResultEnvelope<RawHaccpBaseWorkItem>;
  const item = Array.isArray(data)
    ? data[0]
    : (envelope?.result?.item ??
      envelope?.result?.resultList?.[0] ??
      (data as RawHaccpBaseWorkItem));

  return normalizeItem(item ?? {});
}

export async function submitHaccpWorkDraft(payload: {
  tenantCode: string;
  id: string;
  title: string;
  templateJson: string;
  templateHtml: string;
  submitComment?: string;
  referenceIds?: string[];
  cycleDate?: string;
  reportDate?: string;
  approvalId?: string;
  sub?: ApprovalSubValues;
}): Promise<{ message: string; approvalId?: string }> {
  const { data } = await apiClient.post<
    | { message?: string; item?: { approvalId?: string | number } }
    | ResultEnvelope<{
        message?: string;
        item?: { approvalId?: string | number };
      }>
  >(
    `/v1/haccp-work/drafts/${payload.id}/submit`,
    {
      title: payload.title,
      templateJson: payload.templateJson,
      templateHtml: payload.templateHtml,
      submitComment: payload.submitComment,
      referenceIds: payload.referenceIds ?? [],
      cycleDate: payload.cycleDate || undefined,
      reportDate: payload.reportDate || undefined,
      approvalId: payload.approvalId || undefined,
      sub: toApprovalSubRequest(payload.sub),
    },
    {
      headers: { 'x-tenant-code': payload.tenantCode },
    },
  );
  assertSuccess(data);

  const envelope = data as ResultEnvelope<{
    message?: string;
    item?: { approvalId?: string | number };
  }>;
  const directMessage = (
    data as { message?: string; item?: { approvalId?: string | number } }
  )?.message;
  const nestedMessage = envelope?.result?.message;
  const envelopeResult = (envelope?.result ?? {}) as {
    item?: { approvalId?: string | number };
    approvalId?: string | number;
  };
  const approvalIdRaw =
    envelopeResult.item?.approvalId ??
    envelopeResult.approvalId ??
    (data as { message?: string; item?: { approvalId?: string | number } })
      ?.item?.approvalId;

  return {
    message:
      normalizeText(directMessage ?? nestedMessage) ||
      '결재신청이 완료되었습니다.',
    approvalId: normalizeText(approvalIdRaw),
  };
}

export async function updateHaccpWorkApprovalStatus(payload: {
  tenantCode: string;
  approvalId: string;
  eventType:
    | 'review_approve'
    | 'review_return'
    | 'final_approve'
    | 'final_return'
    | 'reference_confirm'
    | 'submit_cancel';
  comment?: string;
}): Promise<HaccpBaseWorkItem> {
  const { data } = await apiClient.post<
    RawHaccpBaseWorkItem | ResultEnvelope<RawHaccpBaseWorkItem>
  >(
    `/v1/haccp-work/approvals/${payload.approvalId}/status`,
    {
      eventType: payload.eventType,
      comment: payload.comment,
    },
    {
      headers: { 'x-tenant-code': payload.tenantCode },
    },
  );
  assertSuccess(data);

  const envelope = data as ResultEnvelope<RawHaccpBaseWorkItem>;
  const item = Array.isArray(data)
    ? data[0]
    : (envelope?.result?.item ??
      envelope?.result?.resultList?.[0] ??
      (data as RawHaccpBaseWorkItem));

  return normalizeItem(item ?? {});
}

export async function listHaccpWorkApprovalComments(payload: {
  tenantCode: string;
  approvalId: string;
}): Promise<HaccpApprovalCommentItem[]> {
  const { data } = await apiClient.get<
    RawHaccpApprovalCommentItem[] | ResultEnvelope<RawHaccpApprovalCommentItem>
  >(`/v1/haccp-work/approvals/${payload.approvalId}/comments`, {
    headers: { 'x-tenant-code': payload.tenantCode },
  });

  const envelope = data as ResultEnvelope<RawHaccpApprovalCommentItem>;
  const list = Array.isArray(data)
    ? data
    : (envelope?.result?.resultList ?? []);

  return list.map((item) => normalizeApprovalCommentItem(item ?? {}));
}

export async function createHaccpWorkApprovalComment(payload: {
  tenantCode: string;
  approvalId: string;
  comment: string;
  parentCommentId?: string;
}): Promise<void> {
  const trimmedParentCommentId = normalizeText(payload.parentCommentId);
  const { data } = await apiClient.post(
    `/v1/haccp-work/approvals/${payload.approvalId}/comments`,
    {
      comment: payload.comment,
      parentCommentId: trimmedParentCommentId || undefined,
    },
    {
      headers: { 'x-tenant-code': payload.tenantCode },
    },
  );
  assertSuccess(data);
}

export async function updateHaccpWorkApprovalComment(payload: {
  tenantCode: string;
  approvalId: string;
  commentId: string;
  comment: string;
}): Promise<void> {
  const { data } = await apiClient.patch(
    `/v1/haccp-work/approvals/${payload.approvalId}/comments/${payload.commentId}`,
    { comment: payload.comment },
    {
      headers: { 'x-tenant-code': payload.tenantCode },
    },
  );
  assertSuccess(data);
}

export async function deleteHaccpWorkApprovalComment(payload: {
  tenantCode: string;
  approvalId: string;
  commentId: string;
}): Promise<void> {
  const { data } = await apiClient.delete(
    `/v1/haccp-work/approvals/${payload.approvalId}/comments/${payload.commentId}`,
    {
      headers: { 'x-tenant-code': payload.tenantCode },
    },
  );
  assertSuccess(data);
}

export async function toggleHaccpWorkApprovalCommentLike(payload: {
  tenantCode: string;
  approvalId: string;
  commentId: string;
}): Promise<void> {
  const { data } = await apiClient.post(
    `/v1/haccp-work/approvals/${payload.approvalId}/comments/${payload.commentId}/likes`,
    {},
    {
      headers: { 'x-tenant-code': payload.tenantCode },
    },
  );
  assertSuccess(data);
}
