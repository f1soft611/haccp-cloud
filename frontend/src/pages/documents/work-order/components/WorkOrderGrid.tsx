import { Trash } from 'lucide-react';
import { EditPencilIcon } from '../../../../shared/components/data/EditPencilIcon';
import { Checkbox, Stack, TableBody, TableCell, TableHead, TableRow, Tooltip } from '@mui/material';
import { AdminGrid } from '../../../../shared/components/data/AdminGrid';
import type { WorkOrderRow } from '../types';
import { COMMON_CODE_GROUP } from '../../../../shared/constants/commonCodeGroups';
import {
    getCommonCodeName,
    useCommonCodeOptions,
} from '../../../../shared/hooks/useCommonCodeOptions';
import {GridIconButton} from "../../../../shared/components/data/GridIconButton.tsx";

export function WorkOrderGrid(props: {
    rows: WorkOrderRow[];
    selectedIds: string[];
    onToggle: (id: string) => void;
    onToggleAll: (checked: boolean) => void;
    onEdit: (row: WorkOrderRow) => void;
    onDelete: (row: WorkOrderRow) => void;
}) {
    const { rows, selectedIds, onToggle, onToggleAll, onEdit, onDelete } = props;
    const unitOptions = useCommonCodeOptions(COMMON_CODE_GROUP.ITEM_UNIT);
    const allSelected = rows.length > 0 && rows.every((row) => selectedIds.includes(row.id));
    const someSelected = !allSelected && rows.some((row) => selectedIds.includes(row.id));

    return (
        <AdminGrid ariaLabel="작업지시 목록">
            <TableHead>
                <TableRow>
                    <TableCell padding="checkbox" align="center">
                        <Checkbox
                            size="small"
                            checked={allSelected}
                            indeterminate={someSelected}
                            disabled={rows.length === 0}
                            onChange={(event) => onToggleAll(event.target.checked)}
                            slotProps={{ input: { 'aria-label': '전체 선택' } }}
                        />
                    </TableCell>
                    <TableCell align="center" width={140}>작업지시번호</TableCell>
                    <TableCell align="center">품명</TableCell>
                    <TableCell align="center" width={120}>생산계획일</TableCell>
                    <TableCell align="center" width={120}>포장일</TableCell>
                    <TableCell align="center" width={120}>소비기한</TableCell>
                    <TableCell align="center" width={100}>생산량</TableCell>
                    <TableCell align="center" width={80}>단위</TableCell>
                    <TableCell align="center" width={120}>규격</TableCell>
                    <TableCell align="center">비고</TableCell>
                    <TableCell align="center" width={120}>작업</TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {rows.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={11} align="center">
                            조회된 작업지시가 없습니다.
                        </TableCell>
                    </TableRow>
                ) : null}

                {rows.map((row) => (
                    <TableRow key={row.id} hover>
                        <TableCell padding="checkbox" align="center">
                            <Checkbox
                                size="small"
                                checked={selectedIds.includes(row.id)}
                                onChange={() => onToggle(row.id)}
                                slotProps={{ input: { 'aria-label': `${row.workdtNo} 선택` } }}
                            />
                        </TableCell>
                        <TableCell align="center">{row.workdtNo}</TableCell>
                        <TableCell align="center">{row.itemName}</TableCell>
                        <TableCell align="center">{row.productionDate}</TableCell>
                        <TableCell align="center">{row.packingDate || '-'}</TableCell>
                        <TableCell align="center">{row.expiryDate}</TableCell>
                        <TableCell align="center">{row.quantity?.toLocaleString() ?? '-'}</TableCell>
                        <TableCell align="center">{getCommonCodeName(unitOptions, row.unit) || '-'}</TableCell>
                        <TableCell align="center">{row.spec || '-'}</TableCell>
                        <TableCell align="center">{row.remark || '-'}</TableCell>
                        <TableCell align="center">
                            <Stack direction="row" spacing={0.5} justifyContent="center">
                                <Tooltip title="작업지시 수정">
                                    <span>
                                        <GridIconButton
                                            aria-label="작업지시 수정"
                                            onClick={() => onEdit(row)}
                                        >
                                            <EditPencilIcon />
                                        </GridIconButton>
                                    </span>
                                </Tooltip>
                                <Tooltip title="작업지시 삭제">
                                    <span>
                                        <GridIconButton
                                            aria-label="작업지시 삭제"
                                            tone="danger"
                                            onClick={() => onDelete(row)}
                                        >
                                            {/* 기존 -> MUI 아이콘 / 변경 -> lucide 아이콘 */}
                                            <Trash />
                                        </GridIconButton>
                                    </span>
                                </Tooltip>
                            </Stack>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </AdminGrid>
    );
}