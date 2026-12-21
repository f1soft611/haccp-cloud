import 'react-big-calendar/lib/css/react-big-calendar.css';
import dayjs from 'dayjs';
import 'dayjs/locale/ko';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, useTheme } from '@mui/material';
import { Calendar, dayjsLocalizer, type DateHeaderProps, type HeaderProps, type ToolbarProps, type View } from 'react-big-calendar';
import type { WorkdayItem } from '../../../../services/basicinfo/workday/workdayService';
import { dayColor, isOffDay } from '../../../basicinfo/workday/workdayRules';
import { resolveDraftRoute, resolveExpirationDraftRoute } from '../../../../shared/utils/workDraftRoute';
import { getWorkCycleSx } from '../../../dashboard/tenant/utils';
import type { WorkCalendarEvent, WorkCalendarViewMode } from '../hooks/useWorkCalendarData';
import { WorkCalendarEventContent } from './WorkCalendarEvent';
import { WorkCalendarToolbar, type WorkCalendarLegendFilter } from './WorkCalendarToolbar';

dayjs.locale('ko');
const localizer = dayjsLocalizer(dayjs);

type WorkCalendarViewProps = {
    events: WorkCalendarEvent[];
    viewDate: Date;
    onNavigate: (date: Date) => void;
    view: WorkCalendarViewMode;
    onView: (view: WorkCalendarViewMode) => void;
    height?: number;
    legendFilter?: WorkCalendarLegendFilter;
    workdays?: Map<string, WorkdayItem>;   // 근무일 관리 휴일 표시용. 없으면 표시 안 함
};

// 기존 -> WorkCalendarPage 안에 Calendar 설정이 직접 들어 있음
// 변경 -> 대시보드에서도 재사용할 수 있도록 Calendar 본체만 컴포넌트로 분리
export function WorkCalendarView(props: WorkCalendarViewProps) {
    const { events, viewDate, onNavigate, view, onView, height = 720, legendFilter, workdays } = props;
    const theme = useTheme();
    const navigate = useNavigate();
    // ponytail: legendFilter 가 바뀌면 툴바가 다시 마운트됨 (상태 없는 컴포넌트라 문제없음, 배지 키보드 포커스만 풀림)
    const components = useMemo(() => {
        // 날짜 라벨 (휴일명 + 일요일/휴일 빨강, 토요일 파랑). 월 칸 헤더와 주 날짜 헤더가 같이 씀
        const renderDateLabel = (date: Date, label: string) => {
            const workdayDate = dayjs(date).format('YYYY-MM-DD');
            const item = workdays?.get(workdayDate);
            // 데이터 없는 칸(생성 안 된 연도)은 요일만 보고 색을 정함 (근무일 관리 화면과 같은 규칙)
            const color = dayColor(workdayDate, item?.dayType ?? 'WORK');
            return (
                <span>
                    {item?.dayName ? (
                        <span style={{ fontSize: 11, color: theme.palette.text.secondary, marginRight: 4 }}>
                            {item.dayName}
                        </span>
                    ) : null}
                    <span
                        style={{
                            color:
                                color === 'red'
                                    ? theme.palette.error.main
                                    : color === 'blue'
                                        ? theme.palette.primary.main
                                        : undefined,
                        }}
                    >
                        {label}
                    </span>
                </span>
            );
        };
        return {
            toolbar: (toolbarProps: ToolbarProps<WorkCalendarEvent>) => (
                <WorkCalendarToolbar {...toolbarProps} legendFilter={legendFilter} />
            ),
            event: WorkCalendarEventContent,
            month: { dateHeader: ({ date, label }: DateHeaderProps) => renderDateLabel(date, label) },
            week: { header: ({ date, label }: HeaderProps) => renderDateLabel(date, label) },
        };
    }, [legendFilter, workdays, theme]);

    return (
        // 캘린더 기본 스타일 덮어쓰기
        // 주 보기: 이벤트가 전부 종일이라 시간 격자는 숨기고 종일 영역이 높이를 채움
        // ponytail: rbc 내부 클래스명에 의존. 라이브러리 메이저 업 때 주 보기 모양 확인 필요
        <Box
            sx={{
                '& .rbc-time-content, & .rbc-time-header-gutter': { display: 'none' },
                '& .rbc-time-header': { flex: 1 },
                '& .rbc-time-header-content': { flex: 1, borderLeft: 'none' },
                '& .rbc-allday-cell': { flex: 1, height: 'auto', maxHeight: 'none' },
                // 월 보기 "+N건 더보기": 라이브러리 기본(볼드, 85%) 대신 보통 굵기, 작은 글자
                '& .rbc-show-more': { fontWeight: 400, fontSize: '75%' },
            }}
        >
            <Calendar<WorkCalendarEvent>
                localizer={localizer}
                date={viewDate}
                onNavigate={onNavigate}
                view={view}
                onView={(next: View) => onView(next as WorkCalendarViewMode)}
                views={['month', 'week']}
                events={events}
                popup
                startAccessor="start"
                endAccessor="end"
                dayPropGetter={(date) => {
                    const item = workdays?.get(dayjs(date).format('YYYY-MM-DD'));
                    return item && isOffDay(item.dayType)
                        ? { style: { backgroundColor: theme.palette.action.hover } }
                        : {};
                }}
                eventPropGetter={(event) => {
                    const sx = getWorkCycleSx(event.resource.cycle);
                    return {
                        style: {
                            backgroundColor: sx.bgcolor,
                            color: sx.color,
                            border: sx.border,
                            opacity: event.isFuture ? 0.45 : 1,
                            cursor: event.isFuture ? 'default' : 'pointer',
                        },
                    };
                }}
                style={{ height }}
                components={components}
                messages={{
                    noEventsInRange: '등록된 업무가 없습니다.',
                    showMore: (count) => `+${count}건 더보기`,
                }}
                onSelectEvent={(event) => {
                    if (event.expiration) {
                        navigate(resolveExpirationDraftRoute(event.expiration));
                        return;
                    }
                    if (event.isFuture) {
                        return;
                    }
                    const path = resolveDraftRoute(event.resource, event.cycleDate);
                    if (!path) {
                        return;
                    }
                    navigate(path);
                }}
            />
        </Box>
    );
}
