import dayjs from 'dayjs';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Chip, IconButton, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import type { ToolbarProps } from 'react-big-calendar';
import { useWorkCycleOptions } from '../../../../shared/hooks/useWorkCycleOptions';
import type { WorkCalendarEvent } from '../hooks/useWorkCalendarData';
import { getWorkCycleSx, SELECTED_LEGEND_SX } from '../../../dashboard/tenant/utils';
import { WorkCalendarStatusLegend } from './WorkCalendarEvent';

const LEGEND_CYCLE_CODES = ['DAY', 'WEEK', 'MONTH', 'QUARTER', 'HALF', 'YEAR', 'ANYTIME'];

// 범례 클릭으로 검색필터를 세팅하는 화면(대시보드)에서만 넘김
export type WorkCalendarLegendFilter = {
    cycle: string;
    status: string;
    onSelect: (key: 'cycle' | 'status', value: string) => void;
};

// 툴바 제목: 월 보기 "2026년 12월", 주 보기 "2026년 12월 20일 ~ 26일" (달이 바뀌면 "~ 1월 2일")
function toolbarTitle(date: Date, view: string) {
    if (view !== 'week') {
        return `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
    }
    const start = dayjs(date).startOf('week');
    const end = dayjs(date).endOf('week');
    const endMonth = end.month() !== start.month() ? `${end.month() + 1}월 ` : '';
    return `${start.year()}년 ${start.month() + 1}월 ${start.date()}일 ~ ${endMonth}${end.date()}일`;
}

export function WorkCalendarToolbar({
                                        date,
                                        onNavigate,
                                        view,
                                        onView,
                                        legendFilter,
                                    }: ToolbarProps<WorkCalendarEvent> & { legendFilter?: WorkCalendarLegendFilter }) {


    const cycleOptions = useWorkCycleOptions();

    return (
        <Stack spacing={0.75} sx={{ mb: 1.5 }}>
            <Stack
                direction="row"
                alignItems="center"
                justifyContent="center"
                spacing={1}
                sx={{ position: 'relative' }}
            >
                {/* 왼쪽 위: 월/주 보기 전환 ("오늘" 버튼과 대칭) */}
                <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={view}
                    onChange={(_, next) => next && onView(next)}
                    // 패딩을 "오늘" 버튼(outlined small: 3px 9px)과 같게 해서 높이를 맞춤
                    sx={{ position: 'absolute', left: 0, top: 0, '& .MuiToggleButton-root': { py: '3px', px: '9px' } }}
                >
                    <ToggleButton value="month">월</ToggleButton>
                    <ToggleButton value="week">주</ToggleButton>
                </ToggleButtonGroup>
                <IconButton
                    aria-label={view === 'week' ? '이전 주' : '이전 달'}
                    size="small"
                    onClick={() => onNavigate('PREV')}
                >
                    {/* 기존 -> MUI 아이콘 / 변경 -> lucide 아이콘 */}
                    <ChevronLeft />
                </IconButton>
                <Typography variant="h6" fontWeight={800}>
                    {toolbarTitle(date, view)}
                </Typography>
                <IconButton
                    aria-label={view === 'week' ? '다음 주' : '다음 달'}
                    size="small"
                    onClick={() => onNavigate('NEXT')}
                >
                    {/* 기존 -> MUI 아이콘 / 변경 -> lucide 아이콘 */}
                    <ChevronRight />
                </IconButton>
                {/* 기존 -> 이전/다음 달 이동 버튼만 존재 */}
                {/* 변경 -> 오른쪽 상단에 오늘 날짜로 바로 이동하는 버튼 추가 */}
                <Button
                    size="small"
                    variant="outlined"
                    sx={{ position: 'absolute', right: 0, top: 0 }}
                    onClick={() => onNavigate('TODAY')}
                >
                    오늘
                </Button>
            </Stack>
            <Stack direction="row" justifyContent="center" alignItems="center" spacing={1} data-legend>
                {LEGEND_CYCLE_CODES.map((code) => {
                    const cycleSx = getWorkCycleSx(code);
                    return (
                        <Chip
                            key={code}
                            size="small"
                            label={cycleOptions.find((option) => option.code === code)?.name ?? code}
                            onClick={legendFilter ? () => legendFilter.onSelect('cycle', code) : undefined}
                            sx={{
                                ...cycleSx,
                                '&:hover': { bgcolor: cycleSx.bgcolor },
                                ...(legendFilter?.cycle === code ? SELECTED_LEGEND_SX : {}),
                            }}
                        />
                    );
                })}
                <WorkCalendarStatusLegend
                    selected={legendFilter?.status}
                    onSelect={legendFilter ? (status) => legendFilter.onSelect('status', status) : undefined}
                />
            </Stack>
        </Stack>
    );
}