import { Button, IconButton, Stack } from '@mui/material';
import { ChevronLeft, ChevronRight, Save, Send } from 'lucide-react';
import { AppDateField } from '../../../../shared/components/forms/AppDateField';
import { AppSelect, type AppSelectOption } from '../../../../shared/components/forms/AppSelect';
import { AppTextField } from '../../../../shared/components/forms/AppTextField';
import { SearchFilterBar } from '../../../../shared/components/forms/SearchFilterBar';
import type { MetalDetectionSearchValue } from '../types';

// 금속검출 조회조건. 조회일 좌우 버튼은 하루씩 옮기고 바로 조회한다
export function MetalDetectionSearchPanel(props: {
    value: MetalDetectionSearchValue;
    detectorOptions: AppSelectOption[];
    onChange: (next: MetalDetectionSearchValue) => void;
    onReset: () => void;
    onSearch: () => void;
    onMoveDate: (days: number) => void;
    canSave: boolean;
    canRequestApproval: boolean;
    onSave: () => void;
    onRequestApproval: () => void;
}) {
    const {
        value, detectorOptions, onChange, onReset, onSearch, onMoveDate,
        canSave, canRequestApproval, onSave, onRequestApproval,
    } = props;

    return (
        <SearchFilterBar
            onSearch={onSearch}
            onReset={onReset}
            actions={
                <Stack direction="row" spacing={1}>
                    <Button variant="outlined" startIcon={<Save />} disabled={!canSave} onClick={onSave}>
                        저장
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={<Send />}
                        disabled={!canRequestApproval}
                        onClick={onRequestApproval}
                    >
                        결재신청
                    </Button>
                </Stack>
            }
        >
            <AppTextField
                size="small"
                placeholder="품목명 검색"
                value={value.keyword}
                onChange={(keyword) => onChange({ ...value, keyword })}
            />
            <AppSelect
                size="small"
                label="금속검출기"
                value={value.detectorId}
                options={detectorOptions}
                onChange={(detectorId) => onChange({ ...value, detectorId })}
                sx={{ minWidth: 200 }}
            />
            <Stack direction="row" alignItems="center">
                <IconButton aria-label="이전일" onClick={() => onMoveDate(-1)}>
                    <ChevronLeft size={18} />
                </IconButton>
                <AppDateField
                    size="small"
                    label="조회일"
                    value={value.date}
                    onChange={(date) => onChange({ ...value, date })}
                />
                <IconButton aria-label="다음일" onClick={() => onMoveDate(1)}>
                    <ChevronRight size={18} />
                </IconButton>
            </Stack>
        </SearchFilterBar>
    );
}
