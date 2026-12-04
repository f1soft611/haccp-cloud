import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { JSONContent } from '@tiptap/core';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import type { HaccpBaseWorkItem } from '../../../../services/documents/haccpBaseWorkService';
import { getHaccpWorkDraftTemplate } from '../../../../services/documents/haccpBaseWorkService';
import type { UserItem } from '../../../../services/organization/usersService';
import { listUsers } from '../../../../services/organization/usersService';
import { useAuthStore } from '../../../../shared/store/authStore';
import {
  resolveDocumentFieldValues,
  type DocumentFieldValues,
} from '../../../../editor/utils/documentFieldValues';
import { readWorkOrderRows } from '../../../../editor/utils/workOrderFields';
import {
  applyWorkOrdersToContent,
  applyWorkOrdersToHtml,
} from '../../../../editor/utils/workOrderDraft';
import {
  parseTemplateJson,
  resolveApprovalTitle,
  toApprovalAutoTitle,
} from '../utils/approvalDraftUtils';
import { isDocumentOwner } from '../../../../shared/utils/ownershipUtils';
import { toCycleReportDate, toWorkCycleAnchor } from '../../../../shared/utils/workCycleDates';
import type { ApprovalSubValues } from '../../../../services/documents/haccpBaseWorkService';
import {
  EMPTY_APPROVAL_SUB,
  getApprovalSubFieldConfig,
  toInitialApprovalSub,
} from '../utils/approvalSubFields';

type UseApprovalDraftWriteDataResult = {
  baseId?: string;
  idType: 'work' | 'approval';
  tenantCode: string;
  userId: string;
  displayName: string;
  drafterDisplayName: string;
  title: string;
  setTitle: (next: string) => void;
  referenceIds: string[];
  setReferenceIds: (next: string[]) => void;
  reportDate: string;
  changeReportDate: (next: string) => void;
  sub: ApprovalSubValues;
  setSub: (next: ApprovalSubValues) => void;
  users: UserItem[];
  workDetailQuery: {
    isError: boolean;
    isFetched: boolean;
  };
  work?: HaccpBaseWorkItem;
  documentFieldValues: DocumentFieldValues;
  resolvedEditorContent: JSONContent;
  resolvedEditorHtml: string;
  handleChangeEditor: (nextContent: JSONContent, nextHtml: string) => void;
  missingWorkOrderRow: boolean; // 작업지시를 넘겨받았는데 템플릿에 작업지시 반복 행이 없음
  referenceOptions: UserItem[];
  selectedReferences: UserItem[];
  drafterProfile?: UserItem;
  reviewerProfile?: UserItem;
  approverProfile?: UserItem;
  isOwner: boolean;
  isReadOnly: boolean;
  canTempSave: boolean;
  canSubmit: boolean;
  canSubmitCancel: boolean;
  canApprove: boolean;
  canConfirm: boolean;
  canReject: boolean;
  isFinalOwnerConfirm: boolean;
  approvalEventType?: 'review_approve' | 'final_approve';
  referenceEventType?: 'reference_confirm';
  rejectEventType?: 'review_return' | 'final_return';
  submitLabel: string;
};

export function useApprovalDraftWriteData(): UseApprovalDraftWriteDataResult {
  const { baseId } = useParams();
  const [searchParams] = useSearchParams();
  const idType =
    searchParams.get('idType') === 'approval' ? 'approval' : 'work';
  const cycleDate = (searchParams.get('cycleDate') || '').trim();
  const fresh = searchParams.get('fresh') === 'true';
  const location = useLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const tenantCode = useAuthStore((state) => state.tenantCode || '');
  const userId = useAuthStore((state) => state.userId || 'tenant_admin');
  const displayName = useAuthStore((state) => state.displayName || '관리자');
  const departmentName = useAuthStore((state) => state.departmentName || '');

  const [title, setTitle] = useState('');
  const [referenceIds, setReferenceIds] = useState<string[]>([]);
  const [editorContent, setEditorContent] = useState<JSONContent | null>(null);
  const [editorHtml, setEditorHtml] = useState('');
  const [hasUserEdited, setHasUserEdited] = useState(false);
  const [reportDate, setReportDate] = useState('');
  const [sub, setSub] = useState<ApprovalSubValues>(EMPTY_APPROVAL_SUB);
  // 직전 자동 제목. 현재 제목과 같으면 사용자가 고치지 않은 것으로 본다
  const lastAutoTitleRef = useRef('');

  const workDetailQuery = useQuery({
    // 변경 -> fresh(새 문서 모드)도 키에 포함
    queryKey: ['haccp-work-draft-template', tenantCode, baseId, idType, cycleDate, fresh],
    queryFn: () =>
        getHaccpWorkDraftTemplate({
          tenantCode,
          id: baseId ?? '',
          idType,
          cycleDate: cycleDate || undefined,
          fresh,
        }),
    enabled: Boolean(isAuthenticated && tenantCode && baseId),
    retry: 1,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const usersQuery = useQuery({
    queryKey: ['users', tenantCode, 'approval-write'],
    queryFn: () => listUsers(tenantCode),
    enabled: Boolean(isAuthenticated && tenantCode),
    retry: 1,
  });

  const work = workDetailQuery.data;

  useEffect(() => {
    setReportDate(work?.cycleDate ?? '');
  }, [work?.cycleDate]);

  // 기존 -> 주기 시작일로 맞춤 / 변경 -> 업무 기준일 업무는 주기 마감일로 (기준일 없으면 주기 시작일)
  // 첫 주기 이전 날짜는 그대로 두고 저장 시 서버가 400 으로 알린다
  const changeReportDate = (next: string) => {
    setReportDate(toCycleReportDate(work?.cycle ?? '', next, work ? toWorkCycleAnchor(work) : undefined) || next);
  };

  useEffect(() => {
    setSub(toInitialApprovalSub(work?.sub, searchParams));
  }, [work?.sub, searchParams]);

  useEffect(() => {
    setTitle('');
    setReferenceIds([]);
    setEditorContent(null);
    setEditorHtml('');
    setHasUserEdited(false);
  }, [baseId, idType]);

  useEffect(() => {
    if (!workDetailQuery.isFetched) {
      return;
    }

    // 기존 -> 서버 제목이 없으면 오늘날짜_업무명 으로 자동 세팅, 이후 날짜 변경은 따라가지 않음
    // 변경 -> 서버 제목이 없으면 업무기준일_업무명 으로 자동 세팅, 자동 제목 상태면 기준일 변경을 따라감
    // 만료일 관리 업무는 화면의 업무 기준일 칸처럼 검사일을 쓴다
    const titleDate = getApprovalSubFieldConfig(work?.categoryCode, work?.expirationApply)
      ? sub.inspectedDate
      : reportDate;
    const autoTitle = toApprovalAutoTitle(titleDate, (work?.divisionName || '').trim());
    const previousAutoTitle = lastAutoTitleRef.current;
    if (autoTitle) {
      lastAutoTitleRef.current = autoTitle;
    }

    const initialTitle = (work?.title || '').trim() || autoTitle;
    setTitle((current) =>
      resolveApprovalTitle({ current, initialTitle, autoTitle, previousAutoTitle }),
    );
  }, [
    work?.title,
    work?.divisionName,
    work?.categoryCode,
    reportDate,
    sub.inspectedDate,
    workDetailQuery.isFetched,
  ]);

  useEffect(() => {
    if (!workDetailQuery.isFetched) {
      return;
    }

    const fetchedReferenceIds = work?.referenceIds ?? [];
    if (!fetchedReferenceIds.length) {
      return;
    }

    setReferenceIds((prev) => (prev.length > 0 ? prev : fetchedReferenceIds));
  }, [work?.referenceIds, workDetailQuery.isFetched]);

  const currentUserProfile = useMemo(() => {
    const fromUsers = (usersQuery.data ?? []).find((user) => {
      return user.id === userId || user.name === displayName;
    });

    return {
      userId: (fromUsers?.id || '').trim() || userId,
      displayName: fromUsers?.name || displayName,
      department: fromUsers?.department || departmentName || '',
    };
  }, [departmentName, displayName, userId, usersQuery.data]);

  // 작업지시 목록에서 넘어온 작업지시 값 (일반 경로로 들어오면 빈 배열)
  const workOrderRows = useMemo(() => readWorkOrderRows(location.state), [location.state]);

  // 기존 -> 템플릿 JSON 그대로 / 변경 -> 업무(work)로 열 때 작업지시 토큰 반복 행 치환 (결재 문서는 이미 치환된 내용)
  const workOrderApplied = useMemo(() => {
    const parsed = parseTemplateJson(work?.templateJson);
    return idType === 'work'
      ? applyWorkOrdersToContent(parsed, workOrderRows)
      : { content: parsed, foundRow: false };
  }, [idType, work?.templateJson, workOrderRows]);
  const templateContent = workOrderApplied.content;

  const templateHtml = useMemo(() => {
    const html = work?.templateHtml ?? '';
    return idType === 'work' ? applyWorkOrdersToHtml(html, workOrderRows) : html;
  }, [idType, work?.templateHtml, workOrderRows]);

  const missingWorkOrderRow =
    workOrderRows.length > 0 && Boolean(work) && !workOrderApplied.foundRow;

  const resolvedEditorContent =
    hasUserEdited && editorContent ? editorContent : templateContent;
  const resolvedEditorHtml = hasUserEdited ? editorHtml : templateHtml;

  const referenceOptions = useMemo(() => {
    const reviewerId = work?.reviewerId || '';
    const approverId = work?.approverId || '';

    return (usersQuery.data ?? []).filter((user) => {
      if (!user.id) {
        return false;
      }
      if (user.id === reviewerId || user.id === approverId) {
        return false;
      }
      return true;
    });
  }, [usersQuery.data, work?.approverId, work?.reviewerId]);

  const selectedReferences = useMemo(() => {
    return referenceOptions.filter((user) => referenceIds.includes(user.id));
  }, [referenceIds, referenceOptions]);

  const reviewerProfile = !work?.reviewerId
    ? undefined
    : (usersQuery.data ?? []).find((user) => user.id === work.reviewerId);

  const approverProfile = !work?.approverId
    ? undefined
    : (usersQuery.data ?? []).find((user) => user.id === work.approverId);

  const drafterProfile = useMemo(() => {
    if (work?.createdBy) {
      return (usersQuery.data ?? []).find((user) => user.id === work.createdBy);
    }

    return (usersQuery.data ?? []).find((user) => {
      return user.id === userId || user.name === displayName;
    });
  }, [displayName, userId, usersQuery.data, work?.createdBy]);

  const drafterDisplayName = useMemo(() => {
    if (work?.createdBy) {
      return (
        (drafterProfile?.name || '').trim() ||
        (work.createdBy || '').trim() ||
        '-'
      );
    }
    return (drafterProfile?.name || '').trim() || displayName || userId;
  }, [displayName, drafterProfile?.name, userId, work?.createdBy]);

  const documentFieldProfile = useMemo(() => {
    if (work?.createdBy) {
      return {
        userId: work.createdBy,
        displayName: (drafterProfile?.name || '').trim() || work.createdBy,
        department: (drafterProfile?.department || '').trim(),
      };
    }
    return currentUserProfile;
  }, [
    currentUserProfile,
    drafterProfile?.department,
    drafterProfile?.name,
    work?.createdBy,
  ]);

  const documentFieldValues = useMemo(() => {
    const parsedSavedDate = (work?.createdAt || '').trim();
    const parsedNow = parsedSavedDate
      ? new Date(parsedSavedDate.replace(' ', 'T'))
      : new Date();

    return resolveDocumentFieldValues({
      now: Number.isNaN(parsedNow.getTime()) ? new Date() : parsedNow,
      user: documentFieldProfile,
    });
  }, [documentFieldProfile, work?.createdAt]);

  const handleChangeEditor = (nextContent: JSONContent, nextHtml: string) => {
    void nextHtml;
    if (!workDetailQuery.isFetched) {
      return;
    }

    setHasUserEdited(true);
    setEditorContent(nextContent);
    setEditorHtml(nextHtml);
  };

  const isOwner = useMemo(() => {
    if (typeof work?.isOwner === 'boolean') {
      return work.isOwner;
    }

    // 미작성 상태 (기안서 없음): 백엔드가 담당자 확인했으니 편집 가능
    if (!work?.approvalId) {
      return true;
    }
    // 작성됨 상태 (기안서 있음): 기안 작성자만 편집 가능
    return isDocumentOwner(work.createdBy, currentUserProfile.userId);
  }, [currentUserProfile.userId, work?.approvalId, work?.createdBy]);
  const isReadOnly = useMemo(() => {
    if (typeof work?.readOnly === 'boolean') {
      return work.readOnly;
    }
    return !isOwner;
  }, [isOwner, work?.readOnly]);

  const canTempSave = useMemo(() => {
    if (typeof work?.canTempSave === 'boolean') {
      return work.canTempSave;
    }
    return isOwner;
  }, [isOwner, work?.canTempSave]);

  const canSubmit = useMemo(() => {
    if (typeof work?.canSubmit === 'boolean') {
      return work.canSubmit;
    }
    return isOwner;
  }, [isOwner, work?.canSubmit]);

  const canSubmitCancel = useMemo(() => {
    if (typeof work?.canSubmitCancel === 'boolean') {
      return work.canSubmitCancel;
    }
    return isOwner;
  }, [isOwner, work?.canSubmitCancel]);

  const canApprove = useMemo(() => {
    if (typeof work?.canApprove === 'boolean') {
      return work.canApprove;
    }
    return false;
  }, [work?.canApprove]);

  const canConfirm = useMemo(() => {
    if (typeof work?.canConfirm === 'boolean') {
      return work.canConfirm;
    }
    return false;
  }, [work?.canConfirm]);

  const normalizedApprovalStatus = useMemo(() => {
    return String(work?.approvalStatusType ?? '')
      .trim()
      .toLowerCase();
  }, [work?.approvalStatusType]);

  const approvalEventType = useMemo<
    'review_approve' | 'final_approve' | undefined
  >(() => {
    if (!canApprove) {
      return undefined;
    }

    const reviewerStatus = String(work?.reviewerAppStatus ?? '')
      .trim()
      .toLowerCase();
    if (reviewerStatus === 'approved') {
      return 'final_approve';
    }
    return 'review_approve';
  }, [canApprove, work?.reviewerAppStatus]);

  const canReject = useMemo(() => {
    return canApprove;
  }, [approvalEventType, canApprove]);

  const referenceEventType = useMemo<'reference_confirm' | undefined>(() => {
    if (!canConfirm) {
      return undefined;
    }
    return 'reference_confirm';
  }, [canConfirm]);

  const isFinalOwnerConfirm = useMemo(() => {
    return Boolean(canConfirm && work?.lastOwnerStatus);
  }, [canConfirm, work?.lastOwnerStatus]);

  const submitLabel = useMemo(() => {
    if (normalizedApprovalStatus === 'rejected' && work?.lastOwnerStatus) {
      return '재결재 신청';
    }
    return '결재 신청';
  }, [normalizedApprovalStatus, work?.lastOwnerStatus]);

  const rejectEventType = useMemo<
    'review_return' | 'final_return' | undefined
  >(() => {
    if (!canReject) {
      return undefined;
    }

    return approvalEventType === 'final_approve'
      ? 'final_return'
      : 'review_return';
  }, [approvalEventType, canReject]);

  return {
    baseId,
    idType,
    tenantCode,
    userId,
    displayName,
    drafterDisplayName,
    title,
    setTitle,
    referenceIds,
    setReferenceIds,
    reportDate,
    changeReportDate,
    sub,
    setSub,
    users: usersQuery.data ?? [],
    workDetailQuery: {
      isError: workDetailQuery.isError,
      isFetched: workDetailQuery.isFetched,
    },
    work,
    documentFieldValues,
    resolvedEditorContent,
    resolvedEditorHtml,
    handleChangeEditor,
    missingWorkOrderRow,
    referenceOptions,
    selectedReferences,
    drafterProfile,
    reviewerProfile,
    approverProfile,
    isOwner,
    isReadOnly,
    canTempSave,
    canSubmit,
    canSubmitCancel,
    canApprove,
    canConfirm,
    canReject,
    isFinalOwnerConfirm,
    approvalEventType,
    referenceEventType,
    rejectEventType,
    submitLabel,
  };
}
