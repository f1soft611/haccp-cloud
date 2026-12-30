import { Alert, Stack } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useState } from 'react';
import { extractApiErrorMessage } from '../../../services/api/errorMessage';
import {
    listMetalDetectionRecords,
    listMetalDetectors,
    requestMetalDetectionApproval,
    updateMetalDetectionRecord,
    type MetalDetectionDetailValue,
    type MetalDetectionRecord,
} from '../../../services/documents/metalDetectionService';
import { ConfirmDialog } from '../../../shared/components/feedback/ConfirmDialog';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { APP_LABELS } from '../../../shared/constants/labels';
import { useFeedback } from '../../../shared/hooks/useFeedback';
import { useAuthStore } from '../../../shared/store/authStore';
import { MetalDetectionDetailForm } from './components/MetalDetectionDetailForm';
import { MetalDetectionGrid } from './components/MetalDetectionGrid';
import { MetalDetectionSearchPanel } from './components/MetalDetectionSearchPanel';
import {
    createEmptyMetalDetectionSearch,
    EMPTY_METAL_DETECTION_DETAIL,
    type MetalDetectionSearchValue,
} from './types';

export function MetalDetectionPage() {
    const queryClient = useQueryClient();
    const tenantCode = useAuthStore((state) => state.tenantCode);
    const { showSuccess, showError } = useFeedback();

    const [searchValue, setSearchValue] = useState<MetalDetectionSearchValue>(createEmptyMetalDetectionSearch);
    const [appliedSearch, setAppliedSearch] = useState<MetalDetectionSearchValue>(createEmptyMetalDetectionSearch);
    const [searchSeq, setSearchSeq] = useState(0);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [detail, setDetail] = useState<MetalDetectionDetailValue>(EMPTY_METAL_DETECTION_DETAIL);
    const [approvalConfirmOpen, setApprovalConfirmOpen] = useState(false);

    const detectorsQuery = useQuery({
        queryKey: ['metal-detectors', tenantCode || 'self'],
        queryFn: () => listMetalDetectors(tenantCode || undefined),
        retry: false,
    });
    const detectors = detectorsQuery.data ?? [];
    const firstDetectorId = detectors[0]?.id ?? '';
    // 검출기를 고르지 않았으면 첫 번째 검출기로 본다 (진입 시 자동 조회)
    const searchForm = { ...searchValue, detectorId: searchValue.detectorId || firstDetectorId };
    const appliedDetectorId = appliedSearch.detectorId || firstDetectorId;

    const recordsKeyBase = ['metal-detection-records', tenantCode || 'self'];
    const recordsQuery = useQuery({
        queryKey: [...recordsKeyBase, appliedDetectorId, appliedSearch.date, appliedSearch.keyword, searchSeq],
        queryFn: () =>
            listMetalDetectionRecords({
                tenantCode: tenantCode || undefined,
                detectorId: appliedDetectorId,
                date: appliedSearch.date,
                keyword: appliedSearch.keyword.trim() || undefined,
            }),
        enabled: Boolean(appliedDetectorId && appliedSearch.date),
        retry: false,
    });
    const rows = recordsQuery.data ?? [];
    const selectedRow = rows.find((row) => row.id === selectedId) ?? null;

    const refreshList = () => void queryClient.invalidateQueries({ queryKey: recordsKeyBase });
    const handleError = (error: unknown) =>
        showError(extractApiErrorMessage(error, '금속검출 기록을 처리하지 못했습니다.'));

    const saveMutation = useMutation({
        mutationFn: updateMetalDetectionRecord,
        onSuccess: () => {
            refreshList();
            showSuccess('저장되었습니다.');
        },
        onError: handleError,
    });

    const approvalMutation = useMutation({
        mutationFn: requestMetalDetectionApproval,
        onSuccess: () => {
            setApprovalConfirmOpen(false);
            refreshList();
            showSuccess('결재신청되었습니다.');
        },
        onError: handleError,
    });

    const clearSelection = () => {
        setSelectedId(null);
        setDetail(EMPTY_METAL_DETECTION_DETAIL);
    };

    // 용도: 검색값을 조회조건으로 반영, 같은 조건이어도 searchSeq 로 다시 가져온다
    const applySearch = (next: MetalDetectionSearchValue) => {
        clearSelection();
        setAppliedSearch(next);
        setSearchSeq((n) => n + 1);
    };

    const handleReset = () => {
        const empty = createEmptyMetalDetectionSearch();
        setSearchValue(empty);
        applySearch(empty);
    };

    // 용도: 조회일을 하루씩 옮기고 바로 조회
    const handleMoveDate = (days: number) => {
        const base = searchForm.date ? dayjs(searchForm.date) : dayjs();
        const next = { ...searchForm, date: base.add(days, 'day').format('YYYY-MM-DD') };
        setSearchValue(next);
        applySearch(next);
    };

    const handleSelect = (row: MetalDetectionRecord) => {
        setSelectedId(row.id);
        setDetail({ deviation: row.deviation, correctiveAction: row.correctiveAction, checker: row.checker });
    };

    const handleSave = () => {
        if (!selectedRow) return;
        saveMutation.mutate({ tenantCode: tenantCode || undefined, id: selectedRow.id, ...detail });
    };

    const handleConfirmApproval = () =>
        approvalMutation.mutate({
            tenantCode: tenantCode || undefined,
            detectorId: appliedDetectorId,
            date: appliedSearch.date,
        });

    return (
        <Stack spacing={2} data-testid="metal-detection-page">
            <PageHeader
                groupLabel={APP_LABELS.menu.documentGroup}
                title="금속검출 모니터링"
                description="금속검출기 통과 기록을 일자별로 조회하고 이탈사항, 개선조치를 기록합니다."
            />

            {recordsQuery.isError || detectorsQuery.isError ? (
                <Alert severity="warning">금속검출 기록을 불러오지 못했습니다.</Alert>
            ) : null}

            <MetalDetectionSearchPanel
                value={searchForm}
                detectorOptions={detectors.map((detector) => ({ value: detector.id, label: detector.name }))}
                onChange={setSearchValue}
                onReset={handleReset}
                onSearch={() => applySearch(searchForm)}
                onMoveDate={handleMoveDate}
                canSave={selectedRow !== null && !saveMutation.isPending}
                canRequestApproval={rows.some((row) => row.approvalStatus === '미작성') && !approvalMutation.isPending}
                onSave={handleSave}
                onRequestApproval={() => setApprovalConfirmOpen(true)}
            />

            <MetalDetectionGrid rows={rows} selectedId={selectedId} onSelect={handleSelect} />

            <MetalDetectionDetailForm
                itemName={selectedRow?.itemName ?? ''}
                value={detail}
                onChange={setDetail}
                disabled={selectedRow === null}
            />

            <ConfirmDialog
                open={approvalConfirmOpen}
                title="결재신청"
                description={`${appliedSearch.date} 미작성 기록을 결재신청하시겠습니까?`}
                confirmText="결재신청"
                loading={approvalMutation.isPending}
                onConfirm={handleConfirmApproval}
                onClose={() => {
                    if (approvalMutation.isPending) return;
                    setApprovalConfirmOpen(false);
                }}
            />
        </Stack>
    );
}
