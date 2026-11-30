import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers/AppProviders';
import { HaccpBaseManagementPage } from '../../../pages/documents/haccp-base/HaccpBaseManagementPage';

const {
  listHaccpBaseCategoriesMock,
  listHaccpBaseWorksMock,
  listUsersMock,
  createHaccpBaseWorkMock,
  updateHaccpBaseWorkMock,
} = vi.hoisted(() => ({
    listHaccpBaseCategoriesMock: vi.fn(async () => [
      {
        id: '10',
        tenantCode: 'PLATFORM',
        categoryCode: '001',
        categoryName: 'HACCP문서(HA)',
        sortOrder: 1,
        active: true,
        createdBy: '관리자',
        createdAt: '2026-07-07 10:00',
      },
      {
        id: '11',
        tenantCode: 'PLATFORM',
        categoryCode: 'HCP-CALIB',
        categoryName: '검교정 일정관리',
        sortOrder: 2,
        active: true,
        createdBy: '관리자',
        createdAt: '2026-07-07 10:00',
      },
    ]),
    // 서버 조회를 흉내 내 사용여부 조건만 반영한다(분류, 키워드는 무시해 화면 필터 부재를 확인)
    listHaccpBaseWorksMock: vi.fn(async (params?: { active?: 'Y' | 'N'; categoryId?: string; keyword?: string }) => [
      {
        id: '1',
        tenantCode: 'PLATFORM',
        categoryGroupId: '11',
        categoryCode: 'HCP-CALIB',
        categoryName: '검교정 일정관리',
        divisionCode: '001',
        divisionName: '기안서',
        cycle: 'ANYTIME', cycleName: '수시',
        active: true,
        expirationApply: true,
        expirationNoticeStatus: 'DAY',
        expirationNoticeCount: 30,
        createdBy: '고대성',
        createdAt: '2026-07-07 10:00',
        owner: '검토:금도연 / 승인:고대성',
        reviewerId: '101',
        reviewerName: '금도연',
        approverId: '102',
        approverName: '고대성',
        assigneeMapped: true,
      },
      {
        id: '2',
        tenantCode: 'PLATFORM',
        categoryGroupId: '10',
        categoryCode: '001',
        categoryName: 'HACCP문서(HA)',
        divisionCode: '002',
        divisionName: '폐기 양식',
        cycle: 'DAY', cycleName: '일',
        active: false,
        createdBy: '고대성',
        createdAt: '2026-07-07 10:00',
        owner: '검토:금도연 / 승인:고대성',
        reviewerId: '101',
        reviewerName: '금도연',
        approverId: '102',
        approverName: '고대성',
        assigneeMapped: true,
      },
    ].filter((work) => !params?.active || work.active === (params.active === 'Y'))),
    listUsersMock: vi.fn(async () => [
      {
        id: '101',
        tenantCode: 'PLATFORM',
        name: '금도연',
        email: 'reviewer@f1soft.co.kr',
        department: '품질팀',
        roleCode: 'TENANT_USER',
        roleCodes: ['TENANT_USER'],
        role: 'TENANT_USER',
        active: true,
      },
      {
        id: '102',
        tenantCode: 'PLATFORM',
        name: '고대성',
        email: 'approver@f1soft.co.kr',
        department: '품질팀',
        roleCode: 'TENANT_USER',
        roleCodes: ['TENANT_USER'],
        role: 'TENANT_USER',
        active: true,
      },
    ]),
    createHaccpBaseWorkMock: vi.fn<(payload: unknown) => Promise<object>>(async () => ({})),
    updateHaccpBaseWorkMock: vi.fn<(payload: unknown) => Promise<object>>(async () => ({})),
  }));

// HCP- 분류를 고른 업무 추가 다이얼로그 열기 (작성주기 수시, 만료일 관리 해당이 자동 고정)
async function openExpirationCreateDialog() {
  render(
      <AppProviders>
        <HaccpBaseManagementPage />
      </AppProviders>,
  );
  await screen.findByText('기안서');
  fireEvent.click(screen.getByRole('button', { name: '+ 업무 추가' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: '분류' }));
  fireEvent.click(await screen.findByRole('option', { name: '검교정 일정관리' }));
}

const navigateMock = vi.fn();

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

vi.mock('../../../services/documents/haccpBaseCategoryService', () => ({
  listHaccpBaseCategories: listHaccpBaseCategoriesMock,
}));

vi.mock('../../../services/documents/haccpBaseWorkService', () => ({
  listHaccpBaseWorks: listHaccpBaseWorksMock,
  createHaccpBaseWork: createHaccpBaseWorkMock,
  updateHaccpBaseWork: updateHaccpBaseWorkMock,
}));

vi.mock('../../../services/organization/usersService', () => ({
  listUsers: listUsersMock,
}));

describe('HaccpBaseManagementPage', () => {
  it('renders columns and opens create modal', async () => {
    render(
      <AppProviders>
        <HaccpBaseManagementPage />
      </AppProviders>,
    );

    expect(await screen.findByText('No')).toBeInTheDocument();
    expect(await screen.findByText('업무명')).toBeInTheDocument();
    expect(await screen.findByText('업무분류')).toBeInTheDocument();
    expect(await screen.findByText('작성주기')).toBeInTheDocument();
    expect(screen.queryByText('등록자')).not.toBeInTheDocument();
    expect(screen.queryByText('등록일')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '업무분류 설정' }));
    expect(navigateMock).toHaveBeenCalledWith('/docs/haccp-base/categories');

    fireEvent.click(screen.getByRole('button', { name: '+ 업무 추가' }));

    expect(
      screen.getByRole('dialog', { name: /업무 추가/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: /업무코드/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /업무명/ })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: '분류' })).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: '작성주기' }),
    ).toBeInTheDocument();
  });

  it('opens editor page when document status icon is clicked', async () => {
    render(
      <AppProviders>
        <HaccpBaseManagementPage />
      </AppProviders>,
    );

    fireEvent.click(
      await screen.findByRole('button', { name: '문서 생성 페이지 이동' }),
    );
    expect(navigateMock).toHaveBeenCalledWith('/docs/haccp-base/editor/1');
  });

  it('opens edit dialog from grid action', async () => {
    render(
      <AppProviders>
        <HaccpBaseManagementPage />
      </AppProviders>,
    );

    await screen.findByRole('button', { name: '업무 수정' });
    fireEvent.click(screen.getByRole('button', { name: '업무 수정' }));
    expect(
      screen.getByRole('dialog', { name: /업무 수정/ }),
    ).toBeInTheDocument();
  });

  it('lists cycle options from common codes and submits the selected code', async () => {
    render(
        <AppProviders>
          <HaccpBaseManagementPage />
        </AppProviders>,
    );

    await screen.findByText('기안서');
    fireEvent.click(screen.getByRole('button', { name: '+ 업무 추가' }));

    fireEvent.mouseDown(screen.getByRole('combobox', { name: '작성주기' }));
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      '일', '주', '월', '분기', '반기', '연간', '수시',
    ]);
    fireEvent.click(screen.getByRole('option', { name: '분기' }));

    fireEvent.change(screen.getByRole('textbox', { name: /업무명/ }), {
      target: { value: '분기 점검' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /검토자/ }), {
      target: { value: '금도연' },
    });
    fireEvent.click(await screen.findByRole('option', { name: '금도연' }));
    fireEvent.change(screen.getByRole('combobox', { name: /승인자/ }), {
      target: { value: '고대성' },
    });
    fireEvent.click(await screen.findByRole('option', { name: '고대성' }));

    fireEvent.click(screen.getByRole('button', { name: '등록' }));

    // mutationFn 두 번째 인자(React Query context) 유무와 무관하게 첫 인자만 검사
    await vi.waitFor(() => expect(createHaccpBaseWorkMock).toHaveBeenCalled());
    expect(createHaccpBaseWorkMock.mock.calls[0][0]).toMatchObject({ cycle: 'QUARTER' });
  });

  it('fixes cycle to 수시 and expiration form to 해당 for HCP- category', async () => {
    render(
        <AppProviders>
          <HaccpBaseManagementPage />
        </AppProviders>,
    );

    await screen.findByText('기안서');
    fireEvent.click(screen.getByRole('button', { name: '+ 업무 추가' }));

    // 일반 분류: 만료일 관리 숨김, 작성주기 자유 선택, 고정 안내 없음
    expect(
        screen.queryByRole('combobox', { name: '만료일 관리 양식' }),
    ).not.toBeInTheDocument();
    expect(
        screen.getByRole('combobox', { name: '결재 적용 여부' }),
    ).toHaveTextContent(/^적용$/);
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '작성주기' }));
    fireEvent.click(await screen.findByRole('option', { name: '주' }));
    expect(screen.queryByText('해당 분류는 작성주기가 수시로 고정됩니다.')).not.toBeInTheDocument();

    // 수시여도 HCP- 분류가 아니면 숨김
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '작성주기' }));
    fireEvent.click(await screen.findByRole('option', { name: '수시' }));
    expect(
        screen.queryByRole('combobox', { name: '만료일 관리 양식' }),
    ).not.toBeInTheDocument();

    // 주로 되돌린 뒤 HCP- 분류 -> 작성주기 수시로 덮어쓰기, 만료일 관리 해당, 둘 다 잠금 + 안내
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '작성주기' }));
    fireEvent.click(await screen.findByRole('option', { name: '주' }));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '분류' }));
    fireEvent.click(await screen.findByRole('option', { name: '검교정 일정관리' }));

    const cycle = screen.getByRole('combobox', { name: '작성주기' });
    expect(cycle).toHaveTextContent('수시');
    expect(cycle).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('해당 분류는 작성주기가 수시로 고정됩니다.')).toBeInTheDocument();

    const expiration = screen.getByRole('combobox', { name: '만료일 관리 양식' });
    expect(expiration).toHaveTextContent(/^해당$/);
    expect(expiration).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('해당 분류는 만료일 관리 양식이 해당으로 고정됩니다.')).toBeInTheDocument();

    // 일반 분류로 바꾸면 잠금 해제, 만료일 관리 숨김
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '분류' }));
    fireEvent.click(await screen.findByRole('option', { name: 'HACCP문서(HA)' }));
    // MUI 는 비활성이 아니어도 aria-disabled="false" 를 붙이므로 'true' 가 아닌지만 본다
    expect(screen.getByRole('combobox', { name: '작성주기' })).not.toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByText('해당 분류는 작성주기가 수시로 고정됩니다.')).not.toBeInTheDocument();
    expect(
        screen.queryByRole('combobox', { name: '만료일 관리 양식' }),
    ).not.toBeInTheDocument();
  });

  it('clears and disables reviewer/approver when approval is not applied', async () => {
    createHaccpBaseWorkMock.mockClear();
    render(
        <AppProviders>
          <HaccpBaseManagementPage />
        </AppProviders>,
    );

    await screen.findByText('기안서');
    fireEvent.click(screen.getByRole('button', { name: '+ 업무 추가' }));

    fireEvent.change(screen.getByRole('textbox', { name: /업무명/ }), {
      target: { value: '미적용 점검' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /검토자/ }), {
      target: { value: '금도연' },
    });
    fireEvent.click(await screen.findByRole('option', { name: '금도연' }));

    // 결재 적용 상태에서는 승인자가 없으면 등록 불가
    expect(screen.getByRole('button', { name: '등록' })).toBeDisabled();

    fireEvent.mouseDown(screen.getByRole('combobox', { name: '결재 적용 여부' }));
    fireEvent.click(await screen.findByRole('option', { name: '미적용' }));

    expect(screen.getByRole('combobox', { name: /검토자/ })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: /검토자/ })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: /승인자/ })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: '등록' }));

    await vi.waitFor(() => expect(createHaccpBaseWorkMock).toHaveBeenCalled());
    expect(createHaccpBaseWorkMock.mock.calls[0][0]).toMatchObject({
      approvalApply: false,
      reviewerId: '',
      approverId: '',
    });
  });

  it('keeps the grid table wide enough to scroll horizontally', async () => {
    render(
        <AppProviders>
          <HaccpBaseManagementPage />
        </AppProviders>,
    );

    await screen.findByText('기안서');
    expect(
        screen.getByRole('table', { name: 'HACCP 양식 목록' }),
    ).toHaveStyle({ minWidth: '1142px' });
  });

  it('filters works by use status with 사용 as the default', async () => {
    render(
        <AppProviders>
          <HaccpBaseManagementPage />
        </AppProviders>,
    );

    // 기본값: 사용 -> 미사용 업무 숨김
    await screen.findByText('기안서');
    expect(screen.getByRole('combobox', { name: '사용유무' })).toHaveTextContent(/^사용$/);
    expect(screen.queryByText('폐기 양식')).not.toBeInTheDocument();

    // 전체 -> 선택만 바꾸면 반영 안 됨, 조회 후 모두 노출
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '사용유무' }));
    fireEvent.click(await screen.findByRole('option', { name: '전체' }));
    expect(screen.queryByText('폐기 양식')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '조회' }));
    expect(await screen.findByText('폐기 양식')).toBeInTheDocument();
    expect(screen.getByText('기안서')).toBeInTheDocument();

    // 미사용 -> 미사용 업무만 노출
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '사용유무' }));
    fireEvent.click(await screen.findByRole('option', { name: '미사용' }));
    fireEvent.click(screen.getByRole('button', { name: '조회' }));
    expect(await screen.findByText('폐기 양식')).toBeInTheDocument();
    expect(screen.queryByText('기안서')).not.toBeInTheDocument();
  });

  it('selects multiple assignees with the user select dialog', async () => {
    render(
        <AppProviders>
          <HaccpBaseManagementPage />
        </AppProviders>,
    );

    await screen.findByText('기안서');
    fireEvent.click(screen.getByRole('button', { name: '+ 업무 추가' }));

    fireEvent.click(screen.getByRole('textbox', { name: '담당자' }));
    const picker = await screen.findByRole('dialog', { name: '담당자 선택' });
    fireEvent.click(within(picker).getByText('금도연'));
    fireEvent.click(within(picker).getByText('고대성'));
    fireEvent.click(within(picker).getByRole('button', { name: '확인 (2명)' }));

    expect(screen.getByRole('textbox', { name: '담당자' })).toHaveValue('금도연, 고대성');
  });

  it('shows expiration notice fields right after choosing HCP- category', async () => {
    await openExpirationCreateDialog();

    // 해당으로 고정 -> 안내 기준 없음, 계산숫자 비활성
    expect(screen.getByRole('combobox', { name: '만료일 안내 기준' })).toHaveTextContent('없음');
    expect(screen.getByLabelText(/만료일 안내 계산숫자/)).toBeDisabled();
  });

  it('requires a positive integer notice count and submits notice values', async () => {
    createHaccpBaseWorkMock.mockClear();
    await openExpirationCreateDialog();

    fireEvent.change(screen.getByRole('textbox', { name: /업무명/ }), {
      target: { value: '검교정 점검' },
    });
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '결재 적용 여부' }));
    fireEvent.click(await screen.findByRole('option', { name: '미적용' }));

    fireEvent.mouseDown(await screen.findByRole('combobox', { name: '만료일 안내 기준' }));
    fireEvent.click(await screen.findByRole('option', { name: '일' }));

    const count = screen.getByLabelText(/만료일 안내 계산숫자/);
    expect(count).toBeEnabled();
    // 비어 있으면 등록 불가
    expect(screen.getByRole('button', { name: '등록' })).toBeDisabled();

    fireEvent.change(count, { target: { value: '0' } });
    expect(screen.getByText('1 이상의 정수를 입력하세요.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '등록' })).toBeDisabled();

    fireEvent.change(count, { target: { value: '30' } });
    expect(screen.getByRole('button', { name: '등록' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: '등록' }));

    await vi.waitFor(() => expect(createHaccpBaseWorkMock).toHaveBeenCalled());
    expect(createHaccpBaseWorkMock.mock.calls[0][0]).toMatchObject({
      expirationApply: true,
      expirationNoticeStatus: 'DAY',
      expirationNoticeCount: 30,
    });
  });

  it('resets notice values when switching to a non HCP- category and back', async () => {
    await openExpirationCreateDialog();
    fireEvent.mouseDown(await screen.findByRole('combobox', { name: '만료일 안내 기준' }));
    fireEvent.click(await screen.findByRole('option', { name: '개월' }));
    fireEvent.change(screen.getByLabelText(/만료일 안내 계산숫자/), { target: { value: '2' } });

    // 일반 분류 -> 만료일 관리 숨김
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '분류' }));
    fireEvent.click(await screen.findByRole('option', { name: 'HACCP문서(HA)' }));
    expect(screen.queryByRole('combobox', { name: '만료일 안내 기준' })).not.toBeInTheDocument();

    // 다시 HCP- -> 해당으로 고정, 안내 값은 없음에서 시작
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '분류' }));
    fireEvent.click(await screen.findByRole('option', { name: '검교정 일정관리' }));
    expect(screen.getByRole('combobox', { name: '만료일 관리 양식' })).toHaveTextContent(/^해당$/);
    expect(screen.getByRole('combobox', { name: '만료일 안내 기준' })).toHaveTextContent('없음');
    expect(screen.getByLabelText(/만료일 안내 계산숫자/)).toHaveValue(null);
  });

  it('shows expiration notice in the grid and fills it in the edit dialog', async () => {
    render(
        <AppProviders>
          <HaccpBaseManagementPage />
        </AppProviders>,
    );

    await screen.findByText('기안서');
    expect(screen.getByText('만료일 안내')).toBeInTheDocument();
    expect(await screen.findByText('30일 전')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '업무 수정' }));
    expect(screen.getByRole('combobox', { name: '만료일 안내 기준' })).toHaveTextContent('일');
    expect(screen.getByLabelText(/만료일 안내 계산숫자/)).toHaveValue(30);
  });

  it('sends applied search conditions to the server and shows the response as-is', async () => {
    render(
      <AppProviders>
        <HaccpBaseManagementPage />
      </AppProviders>,
    );

    await screen.findByText('기안서');
    expect(listHaccpBaseWorksMock.mock.calls.at(-1)?.[0]).toMatchObject({ active: 'Y' });

    fireEvent.mouseDown(screen.getByRole('combobox', { name: '업무분류' }));
    fireEvent.click(await screen.findByRole('option', { name: '검교정 일정관리' }));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: '사용유무' }));
    fireEvent.click(await screen.findByRole('option', { name: '전체' }));
    fireEvent.change(screen.getByLabelText('구분명, 담당자 검색'), {
      target: { value: '  없는키워드 ' },
    });
    fireEvent.click(screen.getByRole('button', { name: '조회' }));

    await waitFor(() => {
      const params = listHaccpBaseWorksMock.mock.calls.at(-1)?.[0];
      expect(params?.categoryId).toBe('11');
      expect(params?.keyword).toBe('없는키워드');
      expect(params?.active).toBeUndefined();
    });
    // 서버가 돌려준 두 행이 화면 필터 없이 그대로 보인다
    expect(await screen.findByText('폐기 양식')).toBeInTheDocument();
    expect(screen.getByText('기안서')).toBeInTheDocument();
  });

  it('refetches from the server when 조회 is clicked with the same conditions', async () => {
    render(
      <AppProviders>
        <HaccpBaseManagementPage />
      </AppProviders>,
    );

    await screen.findByText('기안서');
    const before = listHaccpBaseWorksMock.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '조회' }));
    await waitFor(() =>
      expect(listHaccpBaseWorksMock.mock.calls.length).toBeGreaterThan(before),
    );
  });

  it('opens a legacy HCP- work with fixed 수시 and 해당 and saves them', async () => {
    updateHaccpBaseWorkMock.mockClear();
    const original = listHaccpBaseWorksMock.getMockImplementation()!;
    const [hcpWork] = await original();
    // 예전에 주 주기, 만료일 관리 미해당으로 저장된 HCP- 업무
    listHaccpBaseWorksMock.mockImplementation(async () => [
      {
        ...hcpWork,
        cycle: 'WEEK',
        cycleName: '주',
        expirationApply: false,
        expirationNoticeStatus: 'NONE',
        expirationNoticeCount: 0,
      },
    ]);

    try {
      render(
          <AppProviders>
            <HaccpBaseManagementPage />
          </AppProviders>,
      );
      await screen.findByText('기안서');
      fireEvent.click(screen.getByRole('button', { name: '업무 수정' }));

      const cycle = screen.getByRole('combobox', { name: '작성주기' });
      expect(cycle).toHaveTextContent('수시');
      expect(cycle).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByRole('combobox', { name: '만료일 관리 양식' })).toHaveTextContent(/^해당$/);

      fireEvent.click(screen.getByRole('button', { name: '저장' }));
      await vi.waitFor(() => expect(updateHaccpBaseWorkMock).toHaveBeenCalled());
      expect(updateHaccpBaseWorkMock.mock.calls[0][0]).toMatchObject({
        cycle: 'ANYTIME',
        expirationApply: true,
        duplicateApply: true,
      });
    } finally {
      listHaccpBaseWorksMock.mockImplementation(original);
    }
  });
});
