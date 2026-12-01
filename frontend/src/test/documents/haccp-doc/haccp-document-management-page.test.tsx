import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers/AppProviders.tsx';
import { HaccpDocumentManagementPage } from '../../../pages/documents/haccp-doc/HaccpDocumentManagementPage.tsx';
import { listHaccpBaseCategories } from '../../../services/documents/haccpBaseCategoryService.ts';
import {
  getHaccpWorkDraftTemplate,
  listHaccpBaseWorks,
} from '../../../services/documents/haccpBaseWorkService.ts';
import { listHaccpDocuments } from '../../../services/documents/haccpDocumentService.ts';
import { useAuthStore } from '../../../shared/store/authStore.ts';
import { TODO_STATUS_OPTIONS } from '../../../pages/dashboard/tenant/todoFilter.ts';


vi.mock('../../../services/documents/haccpDocumentService', () => ({
  listHaccpDocuments: vi.fn(),
}));

vi.mock('../../../services/documents/haccpBaseCategoryService', () => ({
  listHaccpBaseCategories: vi.fn(),
}));

vi.mock('../../../services/documents/haccpBaseWorkService', () => ({
  listHaccpBaseWorks: vi.fn(),
  getHaccpWorkDraftTemplate: vi.fn(),
}));

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('HaccpDocumentManagementPage', () => {
  beforeEach(() => {
    vi.mocked(getHaccpWorkDraftTemplate).mockClear();
    vi.mocked(listHaccpDocuments).mockReset();
    vi.mocked(listHaccpDocuments).mockResolvedValue({
      items: [
        {
          id: '1',
          approvalId: 'APPR-202607-001',
          workId: '101',
          workType: 'HACCP (HA)',
          workDivision: 'CCP-1B 검증기록',
          draftNumber: 'HA-202607-001',
          title: '원재료 입고 점검일지',
          writer: '고대성',
          status: '결재진행중',
          draftedAt: '2026-07-19',
          updatedAt: '2026-07-20 09:12',
        },
        {
          id: '2',
          approvalId: 'APPR-202607-002',
          workId: '102',
          workType: 'HACCP (선별)',
          workDivision: '선별공정 CCP 점검표',
          draftNumber: 'SE-202607-014',
          title: '선별공정 CCP 점검표',
          writer: '금도연',
          status: '승인',
          draftedAt: '2026-07-16',
          updatedAt: '2026-07-16 15:40',
        },
      ],
      totalCount: 12,
    });

    vi.mocked(listHaccpBaseCategories).mockResolvedValue([
      {
        id: '10',
        tenantCode: 'TENANT-A',
        categoryCode: 'HA',
        categoryName: 'HACCP (HA)',
        sortOrder: 1,
        active: true,
      },
      {
        id: '11',
        tenantCode: 'TENANT-A',
        categoryCode: 'SE',
        categoryName: 'HACCP (선별)',
        sortOrder: 2,
        active: true,
      },
    ]);

    vi.mocked(listHaccpBaseWorks).mockResolvedValue([
      {
        id: 'w-1',
        tenantCode: 'TENANT-A',
        categoryGroupId: '10',
        categoryCode: 'HA',
        categoryName: 'HACCP (HA)',
        categorySortOrder: 1,
        divisionCode: '001',
        divisionName: 'CCP-1B 검증기록',
        cycle: 'DAY', cycleName: '일',
        active: true,
        expirationApply: false,
        approvalApply: true,
        duplicateApply: false,
        assigneeMapped: true,
        assigneeIds: [],
        referenceIds: [],
        hasDocument: true,
      },
      {
        id: 'w-2',
        tenantCode: 'TENANT-A',
        categoryGroupId: '11',
        categoryCode: 'SE',
        categoryName: 'HACCP (선별)',
        categorySortOrder: 2,
        divisionCode: '002',
        divisionName: '선별공정 CCP 점검표',
        cycle: 'WEEK', cycleName: '주',
        active: true,
        expirationApply: false,
        approvalApply: true,
        duplicateApply: false,
        assigneeMapped: true,
        assigneeIds: [],
        referenceIds: [],
        hasDocument: true,
      },
    ]);

    vi.mocked(getHaccpWorkDraftTemplate).mockResolvedValue({
      approvalId: '',
      approvalStatusType: '',
    } as Awaited<ReturnType<typeof getHaccpWorkDraftTemplate>>);

    useAuthStore.setState({
      isAuthenticated: true,
      tenantCode: 'TENANT-A',
      userId: 'platform_admin',
      displayName: '플랫폼관리자',
      role: 'PLATFORM_ADMIN',
      onboardingRequired: false,
      onboardingStatus: 'COMPLETED',
    });
  });

  it('예전 URL 의 workType=전체, status=전체 는 조건 없음으로 본다', async () => {
    window.history.pushState(
      {},
      '',
      `/docs/haccp-doc?workType=${encodeURIComponent('전체')}&status=${encodeURIComponent('전체')}`,
    );
    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(await screen.findByRole('combobox', { name: /업무분류/ })).toHaveTextContent('전체');
    expect(screen.getByRole('combobox', { name: /결재상태/ })).toHaveTextContent('전체');
    expect(screen.queryByText(/^업무분류: /)).not.toBeInTheDocument();
    expect(screen.queryByText(/^상태: /)).not.toBeInTheDocument();
  });

  it('applies query parameters to initial filters', async () => {
    window.history.pushState(
      {},
      '',
      '/docs/haccp-doc?workType=HACCP%20(HA)&workDivisionId=w-1&workDivision=CCP-1B%20%EA%B2%80%EC%A6%9D%EA%B8%B0%EB%A1%9D&title=%EC%A0%90%EA%B2%80&writer=%EA%B3%A0%EB%8C%80%EC%84%B1&status=%EA%B2%B0%EC%9E%AC%EC%A7%84%ED%96%89%EC%A4%91&startDate=2026-07-01&endDate=2026-07-20',
    );

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'HACCP 문서관리' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '상세조건' }));
    await waitFor(() => {
      expect(
        screen.getByRole('combobox', { name: '업무구분' }),
      ).toHaveTextContent('CCP-1B 검증기록');
    });
    expect(screen.queryByLabelText('기안번호')).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText('제목, 기안번호 검색')).toHaveValue('점검');
    expect(screen.getByLabelText('작성자')).toHaveValue('고대성');
    expect(screen.getByLabelText('기안일 시작')).toHaveValue('2026-07-01');
    expect(screen.getByLabelText('기안일 종료')).toHaveValue('2026-07-20');

    await waitFor(() => {
      expect(
        screen.getByRole('combobox', { name: '업무분류' }),
      ).toHaveTextContent('HACCP (HA)');
    });

    await waitFor(() => {
      expect(listHaccpDocuments).toHaveBeenCalledWith({
        tenantCode: 'TENANT-A',
        pageIndex: 1,
        pageSize: 10,
        workType: 'HACCP (HA)',
        workDivisionId: 'w-1',
        workDivision: undefined,
        title: '점검',
        writer: '고대성',
        participantType: undefined,
        status: '결재진행중',
        startDate: '2026-07-01',
        endDate: '2026-07-20',
      });
    });
  });

  it('uses current month range when query dates are not provided', async () => {
    const now = new Date();
    const expectedStartDate = formatDate(
      new Date(now.getFullYear(), now.getMonth(), 1),
    );
    const expectedEndDate = formatDate(now);
    window.history.pushState({}, '', '/docs/haccp-doc');

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'HACCP 문서관리' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('기안일 시작')).toHaveValue(expectedStartDate);
    expect(screen.getByLabelText('기안일 종료')).toHaveValue(expectedEndDate);

    await waitFor(() => {
      expect(listHaccpDocuments).toHaveBeenCalled();
    });
  });

  it('keeps empty draft dates from the query and searches without a date range', async () => {
    window.history.pushState(
      {},
      '',
      `/docs/haccp-doc?status=${encodeURIComponent('반려')}&startDate=&endDate=`,
    );

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(screen.getByLabelText('기안일 시작')).toHaveValue('');
    expect(screen.getByLabelText('기안일 종료')).toHaveValue('');
    await waitFor(() => {
      expect(listHaccpDocuments).toHaveBeenCalledWith(
        expect.objectContaining({
          status: '반려',
          startDate: undefined,
          endDate: undefined,
        }),
      );
    });
    expect(screen.getByText('기안일: 전체')).toBeInTheDocument();

    // 조회 후에도 날짜 키가 URL 에 남아 새로고침해도 이번 달 범위로 바뀌지 않음
    fireEvent.click(screen.getByRole('button', { name: '조회' }));
    const params = new URLSearchParams(window.location.search);
    expect(params.has('startDate')).toBe(true);
    expect(params.get('startDate')).toBe('');
    expect(params.has('endDate')).toBe(true);
    expect(params.get('endDate')).toBe('');
  });

  it('opens detail conditions with the assignee selected when the query has a participant type', async () => {
    window.history.pushState(
      {},
      '',
      `/docs/haccp-doc?status=${encodeURIComponent('반려')}&participantType=${encodeURIComponent('담당자')}&startDate=&endDate=`,
    );

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(screen.getByRole('button', { name: '상세조건 닫기' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /참여유형/ })).toHaveTextContent('담당자');
    await waitFor(() => {
      expect(listHaccpDocuments).toHaveBeenCalledWith(
        expect.objectContaining({ status: '반려', participantType: '담당자' }),
      );
    });
  });

  it('참여유형을 아무것도 안 고르면 칸 안에 "참여유형 (전체)" 를 보여준다', async () => {
    window.history.pushState({}, '', '/docs/haccp-doc');
    render(
        <AppProviders>
          <HaccpDocumentManagementPage />
        </AppProviders>,
    );
    // 상세검색 열기: 271행 기존 테스트와 같은 코드

    expect(screen.getByText('참여유형 (전체)')).not.toHaveClass('MuiInputLabel-shrink');
    expect(screen.getByRole('combobox', { name: /참여유형/ })).toHaveTextContent('전체');
  });

  it('keeps detail conditions closed when the query has no participant type', () => {
    window.history.pushState({}, '', `/docs/haccp-doc?status=${encodeURIComponent('반려')}`);

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(screen.getByRole('button', { name: '상세조건' })).toBeInTheDocument();
  });

  it('shows all documents for admin roles', async () => {
    window.history.pushState({}, '', '/docs/haccp-doc');

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(await screen.findByText('원재료 입고 점검일지')).toBeInTheDocument();
    expect(screen.getByText('선별공정 CCP 점검표')).toBeInTheDocument();
  });

  it('does not send writer filter for non-admin users', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      tenantCode: 'TENANT-A',
      userId: 'worker01',
      displayName: '고대성',
      role: 'TENANT_USER',
      onboardingRequired: false,
      onboardingStatus: 'COMPLETED',
    });
    window.history.pushState({}, '', '/docs/haccp-doc');

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(screen.getByLabelText('작성자')).toBeDisabled();

    await waitFor(() => {
      expect(listHaccpDocuments).toHaveBeenCalledWith(
        expect.objectContaining({
          pageIndex: 1,
          pageSize: 10,
          workDivision: undefined,
          writer: undefined,
        }),
      );
    });
  });

  it('renders common pagination and requests next page', async () => {
    window.history.pushState({}, '', '/docs/haccp-doc');

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(await screen.findByText('총 12건')).toBeInTheDocument();

    const nextPageButton = screen.getByRole('button', { name: 'Go to page 2' });
    fireEvent.click(nextPageButton);

    await waitFor(() => {
      expect(listHaccpDocuments).toHaveBeenLastCalledWith(
        expect.objectContaining({
          pageIndex: 2,
          pageSize: 10,
        }),
      );
    });
  });

  it('keeps search query in returnTo when opening detail', async () => {
    window.history.pushState({}, '', '/docs/haccp-doc');

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(await screen.findByText('원재료 입고 점검일지')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('제목, 기안번호 검색'), {
      target: { value: '점검' },
    });
    fireEvent.click(screen.getByRole('button', { name: '조회' }));

    await waitFor(() => {
      const params = new URLSearchParams(window.location.search);
      expect(params.get('title')).toBe('점검');
      expect(params.get('startDate')).toBeTruthy();
      expect(params.get('endDate')).toBeTruthy();
    });

    await waitFor(() => {
      expect(screen.getByText('원재료 입고 점검일지')).toBeInTheDocument();
    });

    const expectedReturnTo = `/docs/haccp-doc${window.location.search}`;
    const detailButtons = document.querySelectorAll(
      'button[aria-label="상세 보기"]',
    );
    expect(detailButtons.length).toBeGreaterThan(0);
    fireEvent.click(detailButtons[0]);

    await waitFor(() => {
      expect(window.location.pathname).toBe('/approvals/draft/APPR-202607-001');
    });

    const detailParams = new URLSearchParams(window.location.search);
    expect(detailParams.get('idType')).toBe('approval');
    expect(detailParams.get('returnTo')).toBe(expectedReturnTo);
  });

  it('opens new work draft with returnTo when clicking write button', async () => {
    window.history.pushState({}, '', '/docs/haccp-doc?title=%EC%A0%90%EA%B2%80');

    render(
      <AppProviders>
        <HaccpDocumentManagementPage />
      </AppProviders>,
    );

    expect(await screen.findByText('원재료 입고 점검일지')).toBeInTheDocument();

    const expectedReturnTo = `/docs/haccp-doc${window.location.search}`;
    const writeButtons = document.querySelectorAll(
      'button[aria-label="작성하러 가기"]',
    );
    expect(writeButtons.length).toBe(2);
    fireEvent.click(writeButtons[0]);

    await waitFor(() => {
      expect(window.location.pathname).toBe('/approvals/draft/101');
    });

    const params = new URLSearchParams(window.location.search);
    expect(params.get('idType')).toBe('work');
    expect(params.get('returnTo')).toBe(expectedReturnTo);
  });

  it('uses the same status options as tenant dashboard filter', async () => {
    window.history.pushState({}, '', '/docs/haccp-doc');

    render(
        <AppProviders>
          <HaccpDocumentManagementPage />
        </AppProviders>,
    );

    fireEvent.mouseDown(screen.getByRole('combobox', { name: '상태' }));

    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      '전체',
      ...TODO_STATUS_OPTIONS,
    ]);
  });

  it('opens unwritten list without draft date range', async () => {
    window.history.pushState(
        {},
        '',
        `/docs/haccp-doc?workType=${encodeURIComponent('HACCP (HA)')}&workDivisionId=w-1&status=${encodeURIComponent('미작성')}`,
    );

    render(
        <AppProviders>
          <HaccpDocumentManagementPage />
        </AppProviders>,
    );

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: '상태' })).toHaveTextContent('미작성');
    });
    await waitFor(() => {
      expect(listHaccpDocuments).toHaveBeenCalledWith(
          expect.objectContaining({
            workDivisionId: 'w-1',
            status: '미작성',
            startDate: undefined,
            endDate: undefined,
          }),
      );
    });
    expect(screen.queryByText(/^기안일:/)).not.toBeInTheDocument();
  });

  it('moves to the cycle draft page from an unwritten row', async () => {
    vi.mocked(listHaccpDocuments).mockResolvedValue({
      items: [
        {
          id: 'w-1-2026-10-05',
          approvalId: '',
          workId: 'w-1',
          workType: 'HACCP (HA)',
          workDivision: 'CCP-1B 검증기록',
          draftNumber: '',
          title: 'CCP-1B 검증기록 - 2026-10-05',
          writer: '',
          status: '미작성',
          draftedAt: '',
          updatedAt: '',
          cycleDate: '2026-10-05',
        },
      ],
      totalCount: 1,
    });
    window.history.pushState({}, '', `/docs/haccp-doc?status=${encodeURIComponent('미작성')}`);

    render(
        <AppProviders>
          <HaccpDocumentManagementPage />
        </AppProviders>,
    );

    fireEvent.click(await screen.findByRole('button', { name: '작성하러 가기' }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/approvals/draft/w-1');
    });
    const params = new URLSearchParams(window.location.search);
    expect(params.get('idType')).toBe('work');
    expect(params.get('cycleDate')).toBe('2026-10-05');
    expect(params.get('returnTo')).toContain('/docs/haccp-doc');
    expect(getHaccpWorkDraftTemplate).not.toHaveBeenCalled();
  });
});
