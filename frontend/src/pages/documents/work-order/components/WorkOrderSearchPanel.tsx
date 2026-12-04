import { FilePen, Plus } from 'lucide-react';
import { Button, Stack } from '@mui/material';
import { AppDateField } from '../../../../shared/components/forms/AppDateField';
import { AppTextField } from '../../../../shared/components/forms/AppTextField';
import { SearchFilterBar } from '../../../../shared/components/forms/SearchFilterBar';
import type { WorkOrderSearchValue } from '../types';

export function WorkOrderSearchPanel(props: {
    value: WorkOrderSearchValue;
    onChange: (next: WorkOrderSearchValue) => void;
    onReset: () => void;
    onSearch: () => void;
    onCreate: () => void;
    selectedCount: number;
    onWriteWork: () => void;
}) {
    const { value, onChange, onReset, onSearch, onCreate, selectedCount, onWriteWork } = props;

    return (
        <SearchFilterBar
            onSearch={onSearch}
            onReset={onReset}
            actions={
                <Stack direction="row" spacing={1}>
                    {/* 선택한 작업지시로 업무 작성 */}
                    <Button
                        variant="outlined"
                        startIcon={<FilePen />}
                        disabled={selectedCount === 0}
                        onClick={onWriteWork}
                    >
                        {selectedCount > 0 ? `업무 작성 (${selectedCount})` : '업무 작성'}
                    </Button>
                    {/* 기존 -> MUI 아이콘 / 변경 -> lucide 아이콘 */}
                    <Button variant="contained" startIcon={<Plus />} onClick={onCreate}>
                        신규
                    </Button>
                </Stack>
            }
        >
            <AppDateField
                size="small"
                label="생산계획일 시작"
                value={value.startDate}
                onChange={(startDate) => onChange({ ...value, startDate })}
            />
            <AppDateField
                size="small"
                label="생산계획일 종료"
                value={value.endDate}
                onChange={(endDate) => onChange({ ...value, endDate })}
            />
            <AppTextField
                size="small"
                placeholder="작업지시번호, 품명 검색"
                value={value.itemName}
                onChange={(itemName) => onChange({ ...value, itemName })}
            />
        </SearchFilterBar>
    );
}