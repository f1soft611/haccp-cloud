import { Search } from 'lucide-react';
import { Button, Grid, InputAdornment } from '@mui/material';
import { AppDateField } from '../../../../shared/components/forms/AppDateField';
import { AppTextField } from '../../../../shared/components/forms/AppTextField';
import { useEffect, useState } from 'react';
import type { MaterialItem } from '../../../../services/basicinfo/materialsService';
import { FormDialog } from '../../../../shared/components/forms/FormDialog';
import type { WorkOrderFormValue } from '../types';
import {
    calcExpiryDate,
    validateWorkOrderForm,
    type WorkOrderFormErrors,
} from '../workOrderRows';
import { COMMON_CODE_GROUP } from '../../../../shared/constants/commonCodeGroups';
import {
    getCommonCodeName,
    useCommonCodeOptions,
} from '../../../../shared/hooks/useCommonCodeOptions';
import { MaterialSelectDialog } from './MaterialSelectDialog';
import {CancelButton} from "../../../../shared/components/forms/CancelButton.tsx";

// 기존 -> itemName 만 직접 입력 / 변경 -> materialId 추가(품목 선택)
const EMPTY_VALUE: WorkOrderFormValue = {
    materialId: '',
    itemName: '',
    productionDate: '',
    packingDate: '',
    expiryDate: '',
    quantity: null,
    unit: '',
    spec: '',
    remark: '',
    expiryedStatus: 'NONE',
    expiryedCount: null,
};

// 기존 -> props 에 saving, workdtNo 없음
// 변경 -> 저장 중 버튼 비활성화, 수정 시 작업지시번호 표시
export function WorkOrderFormDialog(props: {
    open: boolean;
    mode: 'create' | 'edit';
    saving?: boolean;
    workdtNo?: string;
    initialValue?: WorkOrderFormValue;
    onClose: () => void;
    onSubmit: (value: WorkOrderFormValue) => void;
}) {
    const { open, mode, saving = false, workdtNo, initialValue, onClose, onSubmit } = props;
    const [value, setValue] = useState<WorkOrderFormValue>(EMPTY_VALUE);
    const [errors, setErrors] = useState<WorkOrderFormErrors>({});
    const [materialDialogOpen, setMaterialDialogOpen] = useState(false);
    const unitOptions = useCommonCodeOptions(COMMON_CODE_GROUP.ITEM_UNIT);
    const expiryStatusOptions = useCommonCodeOptions(COMMON_CODE_GROUP.EXPIRY_STATUS);

    // 업체 공통코드 EXPIRY_CALC_RULE/MINUS_ONE_DAY 가 사용 중이면 소비기한 자동 계산 시 하루를 뺀다
    const minusOneDay = useCommonCodeOptions(COMMON_CODE_GROUP.EXPIRY_CALC_RULE).some(
        (option) => option.code === 'MINUS_ONE_DAY',
    );

    useEffect(() => {
        if (!open) return;
        setValue(initialValue ?? EMPTY_VALUE);
        setErrors({});
        setMaterialDialogOpen(false);
    }, [open, initialValue]);

    const setField = <K extends keyof WorkOrderFormValue>(field: K, next: WorkOrderFormValue[K]) =>
        setValue((prev) => ({ ...prev, [field]: next }));

    const handleSelectMaterial = (material: MaterialItem) => {
        setValue((prev) => ({
            ...prev,
            materialId: material.id,
            itemName: material.materialName,
            unit: material.unit,
            spec: material.materialSpec,
            expiryedStatus: material.expiryedStatus,
            expiryedCount: material.expiryedCount,
            expiryDate: prev.productionDate
                ? calcExpiryDate(prev.productionDate, material.expiryedStatus, material.expiryedCount, minusOneDay)
                : prev.expiryDate,
        }));
        setMaterialDialogOpen(false);
    };

    // 선택한 품목의 소비기한 기준으로 다시 채움. 이후 직접 수정 가능
    const handleChangeProductionDate = (productionDate: string) =>
        setValue((prev) => ({
            ...prev,
            productionDate,
            expiryDate: calcExpiryDate(productionDate, prev.expiryedStatus, prev.expiryedCount, minusOneDay),
        }));

    const expiryHelperText = (!value.materialId
        ? '품목의 소비기한 기준으로 자동 설정됩니다.'
        : value.expiryedStatus !== 'NONE' && value.expiryedCount
            ? `품목 소비기한(${value.expiryedCount}${getCommonCodeName(expiryStatusOptions, value.expiryedStatus)}) 기준으로 자동 설정됩니다.`
            : '품목에 소비기한 기준이 없어 생산계획일 기준 1년으로 설정됩니다.')
        + (minusOneDay ? ' (1일 차감)' : '');

    const handleSubmit = () => {
        const nextErrors = validateWorkOrderForm(value);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;
        onSubmit({ ...value, remark: value.remark.trim() });
    };

    return (
        <>
            <FormDialog
                open={open}
                title={mode === 'create' ? '작업지시 등록' : '작업지시 수정'}
                onClose={onClose}
                actions={
                    <>
                        <Button variant="contained" onClick={handleSubmit} disabled={saving}>
                            저장
                        </Button>
                        <CancelButton onClick={onClose} disabled={saving} />
                    </>
                }
            >
                <Grid container spacing={2}>
                    {workdtNo ? (
                        <Grid size={12}>
                            <AppTextField size="small" label="작업지시번호" value={workdtNo} disabled />
                        </Grid>
                    ) : null}
                    {/* 기존 -> 품명 TextField 직접 입력 / 변경 -> 품목 Autocomplete 선택 */}
                    <Grid size={12}>
                        <AppTextField
                            required
                            size="small"
                            label="품목"
                            placeholder="클릭하여 품목을 선택하세요"
                            value={value.itemName}
                            onClick={() => setMaterialDialogOpen(true)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') setMaterialDialogOpen(true);
                            }}
                            error={Boolean(errors.materialId)}
                            helperText={errors.materialId}
                            slotProps={{
                                input: {
                                    readOnly: true,
                                    sx: { cursor: 'pointer' },
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            {/* 기존 -> MUI 아이콘 / 변경 -> lucide 아이콘 */}
                                            <Search />
                                        </InputAdornment>
                                    ),
                                },
                            }}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        {/* 기존 -> 생산일자 / 변경 -> 생산계획일, 변경 시 소비기한 자동 계산 */}
                        <AppDateField
                            required
                            size="small"
                            label="생산계획일"
                            value={value.productionDate}
                            onChange={handleChangeProductionDate}
                            error={Boolean(errors.productionDate)}
                            helperText={errors.productionDate}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        {/* 포장일: 선택 입력, 소비기한 계산과 무관 */}
                        <AppDateField
                            size="small"
                            label="포장일"
                            value={value.packingDate}
                            onChange={(nextValue) => setField('packingDate', nextValue)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppDateField
                            required
                            size="small"
                            label="소비기한"
                            value={value.expiryDate}
                            onChange={(nextValue) => setField('expiryDate', nextValue)}
                            error={Boolean(errors.expiryDate)}
                            helperText={errors.expiryDate ?? expiryHelperText}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppTextField
                            required
                            size="small"
                            type="number"
                            label="생산량"
                            value={value.quantity ?? ''}
                            onChange={(nextValue) =>
                                setField('quantity', nextValue === '' ? null : Number(nextValue))
                            }
                            error={Boolean(errors.quantity)}
                            helperText={errors.quantity}
                        />
                    </Grid>
                    {/* 기존 -> 단위·규격 직접 입력 / 변경 -> 품목 정보에서 가져와 읽기 전용 */}
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppTextField size="small" label="단위" value={getCommonCodeName(unitOptions, value.unit)} disabled />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppTextField size="small" label="규격" value={value.spec} disabled />
                    </Grid>
                    <Grid size={12}>
                        <AppTextField
                            size="small"
                            label="비고"
                            multiline
                            minRows={2}
                            value={value.remark}
                            onChange={(nextValue) => setField('remark', nextValue)}
                            error={Boolean(errors.remark)}
                            helperText={errors.remark}
                        />
                    </Grid>
                </Grid>
            </FormDialog>

            <MaterialSelectDialog
                open={materialDialogOpen}
                selectedId={value.materialId}
                onClose={() => setMaterialDialogOpen(false)}
                onSelect={handleSelectMaterial}
            />
        </>

    );
}