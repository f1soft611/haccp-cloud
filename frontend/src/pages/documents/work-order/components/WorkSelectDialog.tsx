import { Box, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { listHaccpBaseWorks } from '../../../../services/documents/haccpBaseWorkService';
import { AppTextField } from '../../../../shared/components/forms/AppTextField';
import { CancelButton } from '../../../../shared/components/forms/CancelButton';
import { FormDialog } from '../../../../shared/components/forms/FormDialog';
import { useAuthStore } from '../../../../shared/store/authStore';

// 용도: 선택한 작업지시로 작성할 업무를 이미 생성된 사용 중 업무 중에서 고른다
// ponytail: 업무 수가 적어 전체 조회 후 화면에서 업무명 필터, 많아지면 서버 keyword 검색으로 변경
export function WorkSelectDialog(props: {
    open: boolean;
    onClose: () => void;
    onSelect: (workId: string) => void;
}) {
    const { open, onClose, onSelect } = props;
    const tenantCode = useAuthStore((state) => state.tenantCode || '');
    const [keyword, setKeyword] = useState('');

    const worksQuery = useQuery({
        queryKey: ['work-order-work-select', tenantCode],
        queryFn: () => listHaccpBaseWorks({ tenantCode, active: 'Y' }),
        enabled: open && Boolean(tenantCode),
        retry: false,
    });

    const normalized = keyword.trim().toLowerCase();
    const works = (worksQuery.data ?? []).filter(
        (work) =>
            !normalized ||
            `${work.categoryName} ${work.divisionName}`.toLowerCase().includes(normalized),
    );

    return (
        <FormDialog
            open={open}
            title="업무 선택"
            maxWidth="sm"
            onClose={onClose}
            actions={<CancelButton onClick={onClose} />}
        >
            <Box sx={{ mb: 2 }}>
                <AppTextField
                    size="small"
                    fullWidth
                    placeholder="업무명 검색"
                    slotProps={{ htmlInput: { 'aria-label': '업무명 검색' } }}
                    value={keyword}
                    onChange={setKeyword}
                />
            </Box>
            <Table size="small" aria-label="업무 목록">
                <TableHead>
                    <TableRow>
                        <TableCell width={160}>분류</TableCell>
                        <TableCell>업무명</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {works.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={2} align="center">
                                {worksQuery.isFetching ? '조회 중입니다.' : '선택할 업무가 없습니다.'}
                            </TableCell>
                        </TableRow>
                    ) : (
                        works.map((work) => (
                            <TableRow
                                key={work.id}
                                hover
                                onClick={() => onSelect(work.id)}
                                sx={{ cursor: 'pointer' }}
                            >
                                <TableCell>{work.categoryName}</TableCell>
                                <TableCell>{work.divisionName}</TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
        </FormDialog>
    );
}