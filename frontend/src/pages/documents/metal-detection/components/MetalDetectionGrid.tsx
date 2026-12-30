import { TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { AdminGrid } from '../../../../shared/components/data/AdminGrid';
import { ApprovalStatusChip } from '../../../../shared/components/data/ApprovalStatusChip';
import type { MetalDetectionRecord } from '../../../../services/documents/metalDetectionService';

const COLUMN_COUNT = 13;
const RESULT_KEYS = ['feResult', 'susResult', 'productResult', 'feProductResult', 'susProductResult'] as const;
const DETAIL_HEADERS = ['통과시간', 'FE', 'SUS', '제품', 'FE + 제품', 'SUS + 제품', '최초통과', '최종통과', '검출유무'];

// 금속검출 기록 목록. 행 클릭으로 하단 폼 대상 기록을 고른다
export function MetalDetectionGrid(props: {
    rows: MetalDetectionRecord[];
    selectedId: string | null;
    onSelect: (row: MetalDetectionRecord) => void;
}) {
    const { rows, selectedId, onSelect } = props;
    const detectedCount = rows.filter((row) => row.detected === '유').length;

    return (
        <AdminGrid ariaLabel="금속검출 기록 목록" minWidth={1200}>
            {/* ponytail: AdminGrid stickyHeader 는 셀마다 top 0 으로 붙어 3단 헤더가 겹치므로 thead 째로 고정 */}
            <TableHead sx={{ position: 'sticky', top: 0, zIndex: 2, '& th': { position: 'static' } }}>
                <TableRow>
                    <TableCell align="center" rowSpan={3} width={60}>No</TableCell>
                    <TableCell align="center" rowSpan={3} width={110}>결재상태</TableCell>
                    <TableCell align="center" rowSpan={3}>품목명</TableCell>
                    <TableCell align="center" colSpan={9}>구분 (검출:O, 불검출:X)</TableCell>
                    <TableCell align="center" rowSpan={3} width={160}>비고</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell align="center" colSpan={6}>금속검출기 감도 모니터링</TableCell>
                    <TableCell align="center" colSpan={3}>금속검출 공정</TableCell>
                </TableRow>
                <TableRow>
                    {DETAIL_HEADERS.map((label) => (
                        <TableCell key={label} align="center">{label}</TableCell>
                    ))}
                </TableRow>
            </TableHead>
            <TableBody>
                {rows.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={COLUMN_COUNT} align="center">
                            조회된 기록이 없습니다.
                        </TableCell>
                    </TableRow>
                ) : null}

                {rows.map((row, index) => (
                    <TableRow
                        key={row.id}
                        hover
                        selected={row.id === selectedId}
                        onClick={() => onSelect(row)}
                        sx={{ cursor: 'pointer' }}
                    >
                        <TableCell align="center">{index + 1}</TableCell>
                        <TableCell align="center">
                            <ApprovalStatusChip label={row.approvalStatus} />
                        </TableCell>
                        <TableCell>{row.itemName}</TableCell>
                        <TableCell align="center">{row.passTime}</TableCell>
                        {RESULT_KEYS.map((key) => (
                            <TableCell key={key} align="center">{row[key]}</TableCell>
                        ))}
                        <TableCell align="center">{row.firstPassTime}</TableCell>
                        <TableCell align="center">{row.lastPassTime}</TableCell>
                        <TableCell align="center">{row.detected}</TableCell>
                        <TableCell>{row.remark}</TableCell>
                    </TableRow>
                ))}

                {rows.length > 0 ? (
                    <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ fontWeight: 600 }}>합계</TableCell>
                        <TableCell colSpan={8} align="center">총 {rows.length}건</TableCell>
                        <TableCell align="center">유 {detectedCount}건</TableCell>
                        <TableCell />
                    </TableRow>
                ) : null}
            </TableBody>
        </AdminGrid>
    );
}
