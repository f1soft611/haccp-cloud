import { Alert, Stack } from '@mui/material';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { extractApiErrorMessage } from '../../../services/api/errorMessage';
import { useFeedback } from '../../../shared/hooks/useFeedback';
import { useAuthStore } from '../../../shared/store/authStore';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { APP_LABELS } from '../../../shared/constants/labels';
import { anchorMonthOf } from '../../../shared/utils/workCycleDates';
import {
  listHaccpBaseCategories,
  type HaccpBaseCategoryItem,
} from '../../../services/documents/haccpBaseCategoryService';
import {
  createHaccpBaseWork,
  listHaccpBaseWorks,
  getTenantServiceStartDate,
  updateHaccpBaseWork,
  type HaccpBaseWorkItem,
} from '../../../services/documents/haccpBaseWorkService';
import { listUsers } from '../../../services/organization/usersService';
import { applyHcpFixedValues, HaccpBaseCreateDialog } from './components/HaccpBaseCreateDialog';
import { HaccpBaseGrid } from './components/HaccpBaseGrid';
import { useWorkCycleOptions } from '../../../shared/hooks/useWorkCycleOptions'
import {
  HaccpBaseSearchBar,
  type HaccpBaseSearchValue,
} from './components/HaccpBaseSearchBar';
import type {
  HaccpBaseCreateForm,
  HaccpBaseRow,
  HaccpCategoryOption,
} from './types';

const DEFAULT_SEARCH_VALUE: HaccpBaseSearchValue = {
  categoryId: '',
  keyword: '',
  useAt: 'Y',
};

const DEFAULT_CREATE_FORM: HaccpBaseCreateForm = {
  divisionCode: '',
  divisionName: '',
  categoryId: '',
  cycle: '일',
  reviewerId: '',
  approverId: '',
  assigneeIds: [],
  expirationApply: 'N',
  expirationNoticeStatus: 'NONE',
  expirationNoticeCount: '',
  cycleAnchorType: 'DATE',
  workStartDate: '',
  workStartMonth: '',
  cycleAnchorWeek: '',
  cycleAnchorWeekday: '',
  approvalApply: 'Y',
  duplicateApply: 'N',
  useAt: 'Y',
};

function toCategoryOption(item: HaccpBaseCategoryItem): HaccpCategoryOption {
  return {
    id: item.id,
    code: item.categoryCode,
    name: item.categoryName,
  };
}

function toRow(item: HaccpBaseWorkItem, index: number): HaccpBaseRow {
  return {
    id: item.id,
    no: index + 1,
    divisionCode: item.divisionCode,
    divisionName: item.divisionName,
    categoryId: item.categoryGroupId,
    categoryName: item.categoryName,
    cycle: item.cycle,
    cycleName: item.cycleName,
    createdBy: item.createdBy || '-',
    createdAt: item.createdAt || '-',
    owner: item.owner || '-',
    assigneeSummary: item.assigneeSummary || '-',
    assigneeIds: item.assigneeIds ?? [],
    reviewerId: item.reviewerId || '',
    reviewerName: item.reviewerName || '-',
    approverId: item.approverId || '',
    approverName: item.approverName || '-',
    assigneeMapped: item.assigneeMapped,
    hasDocument: item.hasDocument,
    expirationApply: item.expirationApply ? 'Y' : 'N',
    expirationNoticeStatus: item.expirationNoticeStatus ?? 'NONE',
    expirationNoticeCount: item.expirationNoticeCount ?? null,
    workStartDate: item.workStartDate ?? '',
    cycleAnchorType: item.cycleAnchorType ?? '',
    cycleAnchorWeek: item.cycleAnchorWeek ?? null,
    cycleAnchorWeekday: item.cycleAnchorWeekday ?? null,
    approvalApply: item.approvalApply ? 'Y' : 'N',
    duplicateApply: item.duplicateApply ? 'Y' : 'N',
    useAt: item.active ? 'Y' : 'N',
  };
}

// 폼의 업무 시작일 입력을 저장 요청 값으로 (주차 기준이면 서버가 시작일 계산)
function toCycleAnchorPayload(form: HaccpBaseCreateForm) {
  const byWeekday = form.cycleAnchorType === 'WEEKDAY';
  return {
    cycleAnchorType: form.cycleAnchorType,
    workStartDate: byWeekday ? '' : form.workStartDate,
    workStartMonth: byWeekday ? form.workStartMonth : '',
    cycleAnchorWeek: byWeekday && form.cycleAnchorWeek ? Number(form.cycleAnchorWeek) : null,
    cycleAnchorWeekday: byWeekday && form.cycleAnchorWeekday ? Number(form.cycleAnchorWeekday) : null,
  };
}

// 저장된 업무 시작일을 수정 폼 값으로. 주차 기준은 시작일이 전 달일 수 있어 목요일 기준 달로 연월을 만든다
function toCycleAnchorForm(row: HaccpBaseRow) {
  const byWeekday = row.cycleAnchorType === 'WEEKDAY' && Boolean(row.workStartDate);
  return {
    cycleAnchorType: byWeekday ? 'WEEKDAY' : 'DATE',
    workStartDate: byWeekday ? '' : row.workStartDate,
    workStartMonth: byWeekday ? anchorMonthOf(row.workStartDate).slice(0, 7) : '',
    cycleAnchorWeek: byWeekday && row.cycleAnchorWeek != null ? String(row.cycleAnchorWeek) : '',
    cycleAnchorWeekday: byWeekday && row.cycleAnchorWeekday != null ? String(row.cycleAnchorWeekday) : '',
  } as const;
}

export function HaccpBaseManagementPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const tenantCode = useAuthStore((state) => state.tenantCode || 'PLATFORM');
  const { showError, showSuccess } = useFeedback();
  const cycleOptions = useWorkCycleOptions();

  const [searchValue, setSearchValue] =
    useState<HaccpBaseSearchValue>(DEFAULT_SEARCH_VALUE);
  const [appliedFilters, setAppliedFilters] =
    useState<HaccpBaseSearchValue>(DEFAULT_SEARCH_VALUE);
  const [searchSeq, setSearchSeq] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editTargetId, setEditTargetId] = useState<string | null>(null);
  const [createForm, setCreateForm] =
    useState<HaccpBaseCreateForm>(DEFAULT_CREATE_FORM);
  const [editForm, setEditForm] =
    useState<HaccpBaseCreateForm>(DEFAULT_CREATE_FORM);

  const categoriesQuery = useQuery({
    queryKey: ['haccp-base-categories', tenantCode],
    queryFn: () => listHaccpBaseCategories({ tenantCode }),
    retry: false,
  });

  const worksQuery = useQuery({
    queryKey: ['haccp-base-works', tenantCode, appliedFilters, searchSeq],
    queryFn: () =>
      listHaccpBaseWorks({
        tenantCode,
        active: appliedFilters.useAt || undefined,
        categoryId: appliedFilters.categoryId || undefined,
        keyword: appliedFilters.keyword || undefined,
      }),
    retry: false,
  });

  const usersQuery = useQuery({
    queryKey: ['users', tenantCode, 'haccp-base-management'],
    queryFn: () => listUsers(tenantCode),
    retry: false,
  });

  // 업무 추가 시 업무 시작일 기본값
  const serviceStartDateQuery = useQuery({
    queryKey: ['tenant-service-start-date', tenantCode],
    queryFn: () => getTenantServiceStartDate({ tenantCode }),
    retry: false,
  });

  const createMutation = useMutation({
    mutationFn: createHaccpBaseWork,
    onSuccess: () => {
      setCreateForm(DEFAULT_CREATE_FORM);
      setCreateOpen(false);
      showSuccess('업무가 등록되었습니다.');
      void queryClient.invalidateQueries({
        queryKey: ['haccp-base-works', tenantCode],
      });
    },
    onError: (error) => {
      showError(extractApiErrorMessage(error, '업무 등록에 실패했습니다.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateHaccpBaseWork,
    onSuccess: () => {
      setEditOpen(false);
      setEditTargetId(null);
      setEditForm(DEFAULT_CREATE_FORM);
      showSuccess('업무가 수정되었습니다.');
      void queryClient.invalidateQueries({
        queryKey: ['haccp-base-works', tenantCode],
      });
    },
    onError: (error) => {
      showError(extractApiErrorMessage(error, '업무 수정에 실패했습니다.'));
    },
  });

  const categoryOptions = useMemo(
    () =>
      (categoriesQuery.data ?? [])
        .filter((item) => item.active)
        .map(toCategoryOption),
    [categoriesQuery.data],
  );

  const filteredRows = useMemo(
    () => (worksQuery.data ?? []).map(toRow),
    [worksQuery.data],
  );

  const activeUsers = useMemo(
    () => (usersQuery.data ?? []).filter((user) => user.active),
    [usersQuery.data],
  );

  const handleCreate = () => {
    // 기존 -> 검토자/승인자 항상 필수 / 변경 -> 결재 적용일 때만 필수
    if (
        !createForm.cycle ||
        !createForm.categoryId ||
        !createForm.divisionName.trim() ||
        (createForm.approvalApply === 'Y' &&
            (!createForm.reviewerId || !createForm.approverId))
    ) {
      return;
    }

    createMutation.mutate({
      tenantCode,
      categoryGroupId: createForm.categoryId,
      divisionCode: createForm.divisionCode.trim(),
      divisionName: createForm.divisionName.trim(),
      cycle: createForm.cycle,
      active: createForm.useAt === 'Y',
      expirationApply: createForm.expirationApply === 'Y',
      expirationNoticeStatus: createForm.expirationNoticeStatus,
      expirationNoticeCount: createForm.expirationNoticeCount ? Number(createForm.expirationNoticeCount) : null,
      ...toCycleAnchorPayload(createForm),
      approvalApply: createForm.approvalApply === 'Y',
      duplicateApply: createForm.duplicateApply === 'Y',
      reviewerId: createForm.reviewerId,
      approverId: createForm.approverId,
      assigneeIds: createForm.assigneeIds,
    });
  };

  // 분류 id 로 분류코드 찾기 (HCP- 고정값 판단용)
  const findCategoryCode = (categoryId: string) =>
    categoryOptions.find((category) => category.id === categoryId)?.code ?? '';

  const handleOpenEdit = (row: HaccpBaseRow) => {
    setEditTargetId(row.id);
    // 예전에 수시가 아니거나 미해당으로 저장된 HCP- 업무도 고정값으로 맞춰 연다
    setEditForm(applyHcpFixedValues({
      categoryId: row.categoryId,
      divisionCode: row.divisionCode,
      divisionName: row.divisionName,
      cycle: row.cycle,
      reviewerId: row.approvalApply === 'Y' ? row.reviewerId : '',
      approverId: row.approvalApply === 'Y' ? row.approverId : '',
      assigneeIds: row.assigneeIds,
      expirationApply: row.expirationApply,
      expirationNoticeStatus: row.expirationNoticeStatus,
      expirationNoticeCount: row.expirationNoticeCount == null ? '' : String(row.expirationNoticeCount),
      ...toCycleAnchorForm(row),
      approvalApply: row.approvalApply,
      duplicateApply: row.duplicateApply,
      useAt: row.useAt,
    }, findCategoryCode(row.categoryId)));
    setEditOpen(true);
  };

  const handleEdit = () => {
    // 기존 -> 검토자/승인자 항상 필수 / 변경 -> 결재 적용일 때만 필수
    if (
        !editTargetId ||
        !editForm.cycle ||
        !editForm.categoryId ||
        !editForm.divisionName.trim() ||
        (editForm.approvalApply === 'Y' &&
            (!editForm.reviewerId || !editForm.approverId))
    ) {
      return;
    }

    updateMutation.mutate({
      tenantCode,
      id: editTargetId,
      categoryGroupId: editForm.categoryId,
      divisionCode: editForm.divisionCode.trim(),
      divisionName: editForm.divisionName.trim(),
      cycle: editForm.cycle,
      active: editForm.useAt === 'Y',
      expirationApply: editForm.expirationApply === 'Y',
      expirationNoticeStatus: editForm.expirationNoticeStatus,
      expirationNoticeCount: editForm.expirationNoticeCount ? Number(editForm.expirationNoticeCount) : null,
      ...toCycleAnchorPayload(editForm),
      approvalApply: editForm.approvalApply === 'Y',
      duplicateApply: editForm.duplicateApply === 'Y',
      reviewerId: editForm.reviewerId,
      approverId: editForm.approverId,
      assigneeIds: editForm.assigneeIds,
    });
  };

  return (
    <Stack spacing={2} data-testid="haccp-base-management-page">
      <PageHeader
        groupLabel={APP_LABELS.menu.documentGroup}
        title="HACCP 양식관리"
        description="양식 기준정보를 조회하고 담당자/문서 편집 화면으로 이동해 상세 작업을 진행합니다."
      />

      {categoriesQuery.isError ? (
        <Alert severity="error">
          {extractApiErrorMessage(
            categoriesQuery.error,
            '분류 목록을 불러오지 못했습니다.',
          )}
        </Alert>
      ) : null}

      {worksQuery.isError ? (
        <Alert severity="error">
          {extractApiErrorMessage(
            worksQuery.error,
            '업무 목록을 불러오지 못했습니다.',
          )}
        </Alert>
      ) : null}

      {usersQuery.isError ? (
        <Alert severity="error">
          {extractApiErrorMessage(
            usersQuery.error,
            '사용자 목록을 불러오지 못했습니다.',
          )}
        </Alert>
      ) : null}

      <HaccpBaseSearchBar
        value={searchValue}
        categoryOptions={categoryOptions}
        onChange={setSearchValue}
        onSearch={() => {
          setAppliedFilters({
            ...searchValue,
            keyword: searchValue.keyword.trim(),
          });
          setSearchSeq((n) => n + 1);
        }}
        onCreate={() => {
          const categoryId = categoryOptions[0]?.id ?? '';
          setCreateForm(applyHcpFixedValues({
            ...DEFAULT_CREATE_FORM,
            cycle: cycleOptions[0]?.code ?? '',
            categoryId,
            reviewerId: '',
            approverId: '',
            workStartDate: serviceStartDateQuery.data ?? '',
          }, findCategoryCode(categoryId)));
          setCreateOpen(true);
        }}
        onCategorySettings={() => navigate('/docs/haccp-base/categories')}
      />

      <HaccpBaseGrid
        rows={filteredRows}
        loading={worksQuery.isLoading}
        onEdit={handleOpenEdit}
        onOpenEditorPage={(rowId) =>
          navigate(`/docs/haccp-base/editor/${rowId}`)
        }
      />

      <HaccpBaseCreateDialog
        open={createOpen}
        mode="create"
        categoryOptions={categoryOptions}
        userOptions={activeUsers}
        value={createForm}
        onChange={setCreateForm}
        onSubmit={handleCreate}
        onClose={() => setCreateOpen(false)}
        cycleOptions={cycleOptions}
      />

      <HaccpBaseCreateDialog
        open={editOpen}
        mode="edit"
        categoryOptions={categoryOptions}
        userOptions={activeUsers}
        value={editForm}
        onChange={setEditForm}
        onSubmit={handleEdit}
        onClose={() => {
          setEditOpen(false);
          setEditTargetId(null);
        }}
        cycleOptions={cycleOptions}
      />
    </Stack>
  );
}
