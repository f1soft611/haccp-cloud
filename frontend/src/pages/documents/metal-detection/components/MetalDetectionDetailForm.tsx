import { Paper, Stack } from '@mui/material';
import { AppTextField } from '../../../../shared/components/forms/AppTextField';
import type { MetalDetectionDetailValue } from '../../../../services/documents/metalDetectionService';

// 선택한 금속검출 기록의 이탈사항, 개선조치사항, 담당자 확인 입력. 선택 행이 없으면 비활성
export function MetalDetectionDetailForm(props: {
    itemName: string;
    value: MetalDetectionDetailValue;
    onChange: (next: MetalDetectionDetailValue) => void;
    disabled: boolean;
}) {
    const { itemName, value, onChange, disabled } = props;

    return (
        <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack spacing={1.5}>
                <AppTextField
                    size="small"
                    label="검출제품명"
                    value={itemName}
                    fullWidth
                    slotProps={{ htmlInput: { readOnly: true } }}
                />
                <AppTextField
                    label="이탈사항"
                    value={value.deviation}
                    onChange={(deviation) => onChange({ ...value, deviation })}
                    disabled={disabled}
                    multiline
                    minRows={3}
                    fullWidth
                />
                <AppTextField
                    label="개선조치사항"
                    value={value.correctiveAction}
                    onChange={(correctiveAction) => onChange({ ...value, correctiveAction })}
                    disabled={disabled}
                    multiline
                    minRows={3}
                    fullWidth
                />
                <AppTextField
                    size="small"
                    label="담당자 확인"
                    value={value.checker}
                    onChange={(checker) => onChange({ ...value, checker })}
                    disabled={disabled}
                    fullWidth
                />
            </Stack>
        </Paper>
    );
}
