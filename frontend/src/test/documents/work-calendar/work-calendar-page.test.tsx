import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers/AppProviders';
import { WorkCalendarPage } from '../../../pages/documents/work-calendar/WorkCalendarPage';
import {listHaccpWorkTodoCycles, listHaccpWorkTodos} from '../../../services/documents/haccpBaseWorkService';
import { useAuthStore } from '../../../shared/store/authStore';
import { getCommonCodes } from '../../../services/basicinfo/commonCodeService';

vi.mock('../../../services/basicinfo/commonCodeService', () => ({
    getCommonCodes: vi.fn(),
}));

const { navigateMock } = vi.hoisted(() => ({
    navigateMock: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
    const actual =
        await vi.importActual<typeof import('react-router-dom')>(
            'react-router-dom',
        );
    return {
        ...actual,
        useNavigate: () => navigateMock,
    };
});

vi.mock('../../../services/documents/haccpBaseWorkService', () => ({
    listHaccpWorkTodos: vi.fn(),
    listHaccpWorkTodoCycles: vi.fn(),
}));

// 주 보기 제목 기대값: 2026년 12월 20일 ~ 26일 / 2026년 12월 27일 ~ 1월 2일
function weekLabel(base: Date) {
    const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - base.getDay());
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    const endMonth = end.getMonth() !== start.getMonth() ? `${end.getMonth() + 1}월 ` : '';
    return `${start.getFullYear()}년 ${start.getMonth() + 1}월 ${start.getDate()}일 ~ ${endMonth}${end.getDate()}일`;
}

describe('WorkCalendarPage', () => {
    beforeEach(() => {
        navigateMock.mockReset();
        useAuthStore.setState({ tenantCode: 'TENANT-A' });
        vi.mocked(listHaccpWorkTodos).mockReset();
        vi.mocked(listHaccpWorkTodos).mockResolvedValue([
            {
                id: 'wc-1',
                tenantCode: 'TENANT-A',
                categoryGroupId: '10',
                categoryCode: 'HA',
                categoryName: 'HACCP (HA)',
                categorySortOrder: 1,
                divisionCode: '001',
                divisionName: '월간 점검 업무',
                cycle: 'MONTH', cycleName: '월',
                title: '월간 점검 업무',
                active: true,
                expirationApply: false,
                approvalApply: true,
                duplicateApply: false,
                assigneeIds: [],
                referenceIds: [],
                assigneeMapped: true,
                hasDocument: true,
                writtenInCycle: false,
            },
        ]);
        vi.mocked(listHaccpWorkTodoCycles).mockReset();
        vi.mocked(getCommonCodes).mockResolvedValue({
            groups: [],
            details: [
                { groupCode: 'WF_FORM_CYCLE', code: 'DAY', codeName: '일간', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '' },
                { groupCode: 'WF_FORM_CYCLE', code: 'WEEK', codeName: '주간', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '' },
                { groupCode: 'WF_FORM_CYCLE', code: 'MONTH', codeName: '월간', parentCodeName: '', useAt: true, sortOrder: 30, codeDesc: '' },
                { groupCode: 'WF_FORM_CYCLE', code: 'YEAR', codeName: '연간', parentCodeName: '', useAt: true, sortOrder: 60, codeDesc: '' },
                { groupCode: 'WF_FORM_CYCLE', code: 'ANYTIME', codeName: '수시', parentCodeName: '', useAt: true, sortOrder: 70, codeDesc: '' },
            ],
        });
    });

    it('shows the current month label and the monthly-cycle todo', async () => {
        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        const now = new Date();
        expect(
            await screen.findByText(
                `${now.getFullYear()}년 ${now.getMonth() + 1}월`,
            ),
        ).toBeInTheDocument();
        expect(await screen.findByText('월간 점검 업무')).toBeInTheDocument();
    });

    it('navigates to the work draft route when a todo is clicked', async () => {
        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        fireEvent.click(await screen.findByText('월간 점검 업무'));

        await waitFor(() => expect(navigateMock).toHaveBeenCalledTimes(1));

        // 기존 -> '/approvals/draft/wc-1?idType=work'
        // 변경 -> 이번 달 월주기 기준일(1일)을 cycleDate로 붙임
        const now = new Date();
        const firstDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
        expect(navigateMock).toHaveBeenCalledWith(
            `/approvals/draft/wc-1?idType=work&cycleDate=${firstDay}`,
        );
    });

    it('opens a new draft with the target preselected when an expiration is clicked', async () => {
        const now = new Date();
        const day15 = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-15`;
        vi.mocked(listHaccpWorkTodoCycles).mockResolvedValue({
            instances: [],
            displayStartDate: '',
            expirations: [
                {
                    workId: 'wc-1',
                    approvalId: '900',
                    expirationDate: day15,
                    equipmentId: '12',
                    materialType: '',
                    certificationUserId: '',
                    targetName: '설비A',
                },
            ],
        });

        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        fireEvent.click(await screen.findByText('만료 | 월간 점검 업무 - 설비A'));

        await waitFor(() =>
            expect(navigateMock).toHaveBeenCalledWith(
                '/approvals/draft/wc-1?idType=work&fresh=true&equipmentId=12',
            ),
        );
    });

    it('shows a written anytime document on its date and opens it when clicked', async () => {
        const now = new Date();
        const day10 = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-10`;
        vi.mocked(listHaccpWorkTodos).mockResolvedValue([
            {
                id: 'wc-2',
                tenantCode: 'TENANT-A',
                categoryGroupId: '10',
                categoryCode: 'HA',
                categoryName: 'HACCP (HA)',
                categorySortOrder: 1,
                divisionCode: '002',
                divisionName: '수시 점검 업무',
                cycle: 'ANYTIME', cycleName: '수시',
                title: '수시 점검 업무',
                active: true,
                expirationApply: false,
                approvalApply: true,
                duplicateApply: false,
                assigneeIds: [],
                referenceIds: [],
                assigneeMapped: true,
                hasDocument: true,
                writtenInCycle: false,
            },
        ]);
        vi.mocked(listHaccpWorkTodoCycles).mockResolvedValue({
            instances: [
                { workId: 'wc-2', cycleDate: day10, approvalId: '950', statusType: 'approved', registeredDate: day10, title: '' , targetName: '', materialType: ''},
            ],
            displayStartDate: '',
            expirations: [],
        });

        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        const eventText = await screen.findByText('수시 점검 업무');
        expect((eventText.closest('.rbc-event') as HTMLElement).style.color).toBe('rgb(59, 59, 59)');

        fireEvent.click(eventText);

        await waitFor(() =>
            expect(navigateMock).toHaveBeenCalledWith('/approvals/draft/950?idType=approval'),
        );
    });

    it('advances to next month label when clicking the next-month button', async () => {
        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        const now = new Date();
        await screen.findByText(`${now.getFullYear()}년 ${now.getMonth() + 1}월`);

        fireEvent.click(screen.getByLabelText('다음 달'));

        const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        expect(
            await screen.findByText(
                `${next.getFullYear()}년 ${next.getMonth() + 1}월`,
            ),
        ).toBeInTheDocument();
    });

    it('switches to the week view and shows the week range title', async () => {
        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        const now = new Date();
        await screen.findByText(`${now.getFullYear()}년 ${now.getMonth() + 1}월`);

        fireEvent.click(screen.getByRole('button', { name: '주' }));

        expect(await screen.findByText(weekLabel(now))).toBeInTheDocument();
        expect(screen.getByLabelText('다음 주')).toBeInTheDocument();
    });

    it('moves 7 days forward when clicking the next-week button', async () => {
        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        const now = new Date();
        fireEvent.click(await screen.findByRole('button', { name: '주' }));
        await screen.findByText(weekLabel(now));

        fireEvent.click(screen.getByLabelText('다음 주'));

        const nextWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
        expect(await screen.findByText(weekLabel(nextWeek))).toBeInTheDocument();
    });

    it('colors the event pill by the todo cycle', async () => {
        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        const eventText = await screen.findByText('월간 점검 업무');
        const eventEl = eventText.closest('.rbc-event') as HTMLElement | null;

        expect(eventEl).not.toBeNull();
        expect(eventEl?.style.color).toBe('rgb(110, 49, 255)');
        expect(eventEl?.style.backgroundColor).toBe('rgb(255, 255, 255)');
        expect(eventEl?.style.border).toBe('1px solid rgb(109, 48, 255)');
    });

    it('renders a legend with common-code cycle names and status badges', async () => {
        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        await waitFor(() => {
            const chipLabels = Array.from(
                document.querySelectorAll('.MuiChip-label'),
            ).map((el) => el.textContent);
            expect(chipLabels).toEqual(['일간', '주간', '월간', '연간', '수시']);
        });
        const legendBadges = Array.from(
            document.querySelectorAll('[data-legend] [data-status-badge]'),
        ).map((el) => el.textContent);
        // 기존 -> ['임시저장', '결재진행중', '반려', '승인'] / 변경 -> 임시저장은 미작성으로 보므로 배지 없음
        expect(legendBadges).toEqual(['결재진행중', '반려', '승인']);
    });

    it('falls back to cycle codes when common codes fail to load', async () => {
        vi.mocked(getCommonCodes).mockRejectedValue(new Error('fail'));
        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        await screen.findByText('월간 점검 업무');
        const chipLabels = Array.from(
            document.querySelectorAll('.MuiChip-label'),
        ).map((el) => el.textContent);
        expect(chipLabels).toEqual(['DAY', 'WEEK', 'MONTH', 'YEAR', 'ANYTIME']);
    });

    it('shows status badges for temp-saved, in-progress and rejected and approved', async () => {
        const now = new Date();
        const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const base = {
            tenantCode: 'TENANT-A', categoryGroupId: '10', categoryCode: 'HA',
            categoryName: 'HACCP (HA)', categorySortOrder: 1, divisionCode: '001',
            divisionName: '점검', cycle: 'MONTH', cycleName: '월', active: true,
            expirationApply: false, approvalApply: true, duplicateApply: false,
            assigneeIds: [], referenceIds: [], assigneeMapped: true, hasDocument: true,
            writtenInCycle: false,
        };
        vi.mocked(listHaccpWorkTodos).mockResolvedValue([
            { ...base, id: 'a', title: '임시저장 업무' },
            { ...base, id: 'b', title: '결재진행중 업무' },
            { ...base, id: 'c', title: '반려 업무' },
            { ...base, id: 'd', title: '승인 업무' },
        ]);
        vi.mocked(listHaccpWorkTodoCycles).mockResolvedValue({
            displayStartDate: '',
            instances: [
                { workId: 'a', cycleDate: `${ym}-01`, approvalId: '1', statusType: 'pre_apply', registeredDate: `${ym}-01`, title: '임시저장 업무' , targetName: '', materialType: ''},
                { workId: 'b', cycleDate: `${ym}-01`, approvalId: '2', statusType: 'in_progress', registeredDate: `${ym}-01`, title: '결재진행중 업무' , targetName: '', materialType: ''},
                { workId: 'c', cycleDate: `${ym}-01`, approvalId: '3', statusType: 'rejected', registeredDate: `${ym}-01`, title: '반려 업무' , targetName: '', materialType: ''},
                { workId: 'd', cycleDate: `${ym}-01`, approvalId: '4', statusType: 'approved', registeredDate: `${ym}-01`, title: '승인 업무' , targetName: '', materialType: ''},
            ],
            expirations: [],
        });

        render(
            <AppProviders>
                <WorkCalendarPage />
            </AppProviders>,
        );

        const badgeOf = (title: string) =>
            screen.getByText(title)
            .closest('.rbc-event')
            ?.querySelector('[data-status-badge]')?.textContent ?? null;

        // 기존 -> '임시저장' / '결재중' / '반려'
        // 변경 -> 이벤트 배지는 한 글자
        // 기존 -> await waitFor(() => expect(badgeOf('임시저장 업무')).toBe('임'))
        // 변경 -> 임시저장은 미작성으로 보므로 배지 없음
        await waitFor(() => expect(badgeOf('결재진행중 업무')).toBe('중'));
        expect(badgeOf('임시저장 업무')).toBeNull();
        expect(badgeOf('반려 업무')).toBe('반');
        expect(badgeOf('승인 업무')).toBe('승');
    });
});