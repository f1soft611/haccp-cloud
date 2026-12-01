import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../../app/providers/AppProviders.tsx';
import { TenantTodoSection } from '../../../../pages/dashboard/tenant/sections/TenantTodoSection.tsx';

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

const { getHaccpWorkDraftTemplateMock } = vi.hoisted(() => ({
  getHaccpWorkDraftTemplateMock: vi.fn(),
}));

vi.mock('../../../../services/documents/haccpBaseWorkService', async () => {
  const actual = await vi.importActual<
      typeof import('../../../../services/documents/haccpBaseWorkService')
  >('../../../../services/documents/haccpBaseWorkService');
  return {
    ...actual,
    getHaccpWorkDraftTemplate: getHaccpWorkDraftTemplateMock,
  };
});

describe('TenantTodoSection', () => {

  beforeEach(() => {
    getHaccpWorkDraftTemplateMock.mockReset();
    getHaccpWorkDraftTemplateMock.mockResolvedValue({});
  });

  it('renders one grid row per todo item with the category repeated', () => {
    const baseItem = {
      routeIdType: 'work' as const,
      dDay: '',
      unwrittenCount: 0,
      inProgressCycleCount: 0,
      approvedCycleCount: 0,
      rejectedCycleCount: 0,
      category: 'HACCP (HA)',
      status: 'DRAFT' as const,
      updatedBy: '관리자',
      updatedAt: '2026-07-20 09:00',
      writtenInCycle: false,
      tenantCode: 'PLATFORM',
      categoryGroupId: '10',
      categoryCode: 'HA',
      categoryName: 'HACCP (HA)',
      categorySortOrder: 1,
      cycle: 'MONTH', cycleName: '월',
      active: true,
      expirationApply: false,
      approvalApply: true,
      duplicateApply: false,
      assigneeIds: [],
      referenceIds: [],
      assigneeMapped: true,
      hasDocument: true,
    };

    render(
      <AppProviders>
        <TenantTodoSection
          isLoading={false}
          isError={false}
          sections={[
            {
              key: 'ha',
              label: 'HACCP (HA)',
              sortOrder: 1,
              items: [
                { ...baseItem, id: '1', routeId: '1', title: '점검 A', divisionCode: '001', divisionName: '점검 A' },
                { ...baseItem, id: '2', routeId: '2', title: '점검 B', divisionCode: '002', divisionName: '점검 B' },
              ],
            },
          ]}
        />
      </AppProviders>,
    );

    expect(screen.getByText('점검 A')).toBeInTheDocument();
    expect(screen.getByText('점검 B')).toBeInTheDocument();
    expect(screen.getAllByText('HACCP (HA)')).toHaveLength(2);
    expect(screen.getAllByText('검토 : - | 승인 : -')).toHaveLength(2);
    expect(screen.getAllByText('최신 : 2026-07-20 / -')).toHaveLength(2);
    expect(screen.getAllByText('월')).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: '미작성 0건' })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: '오늘 작성' })).toHaveLength(2);
    expect(screen.getAllByText('미작성')).toHaveLength(2);
  });

  it('navigates to haccp document page with work type and current month range', () => {
    navigateMock.mockReset();

    render(
      <AppProviders>
        <TenantTodoSection
          isLoading={false}
          isError={false}
          sections={[
            {
              key: 'ha',
              label: 'HACCP (HA)',
              sortOrder: 1,
              items: [
                {
                  id: '1',
                  routeIdType: 'work',
                  dDay: '',
                  unwrittenCount: 0,
                  inProgressCycleCount: 0,
                  approvedCycleCount: 0,
                  rejectedCycleCount: 0,
                  routeId: '1',
                  title: '점검 문서',
                  category: 'HACCP (HA)',
                  status: 'IN_PROGRESS',
                  updatedBy: '관리자',
                  updatedAt: '2026-07-20 09:00',
                  writtenInCycle: false,
                  tenantCode: 'PLATFORM',
                  categoryGroupId: '10',
                  categoryCode: 'HA',
                  categoryName: 'HACCP (HA)',
                  categorySortOrder: 1,
                  divisionCode: '001',
                  divisionName: '점검 문서',
                  cycle: 'MONTH', cycleName: '월',
                  active: true,
                  expirationApply: false,
                  approvalApply: true,
                  duplicateApply: false,
                  assigneeIds: [],
                  referenceIds: [],
                  assigneeMapped: true,
                  hasDocument: true,
                },
              ],
            },
          ]}
        />
      </AppProviders>,
    );

    // 기존 -> '이동' 버튼 + 당월 기간 쿼리 / 변경 -> 카드의 '미작성 N건' 버튼, workType/workDivisionId 쿼리
    fireEvent.click(screen.getByRole('button', { name: '미작성 0건' }));

    expect(navigateMock).toHaveBeenCalledTimes(1);
    const destination = String(navigateMock.mock.calls[0]?.[0] || '');
    expect(destination.startsWith('/docs/haccp-doc?')).toBe(true);

    const queryString = destination.split('?')[1] || '';
    const params = new URLSearchParams(queryString);

    expect(params.get('workType')).toBe('HACCP (HA)');
    expect(params.get('workDivisionId')).toBe('1');
    expect(params.get('status')).toBe('미작성');
  });

  it('opens work draft route when not written in current cycle even if approval id exists', async () => {
    navigateMock.mockReset();

    render(
      <AppProviders>
        <TenantTodoSection
          isLoading={false}
          isError={false}
          sections={[
            {
              key: 'ha',
              label: 'HACCP (HA)',
              sortOrder: 1,
              items: [
                {
                  id: '101',
                  approvalId: '9001',
                  routeIdType: 'approval',
                  dDay: '',
                  unwrittenCount: 0,
                  inProgressCycleCount: 0,
                  approvedCycleCount: 0,
                  rejectedCycleCount: 0,
                  routeId: '9001',
                  title: '점검 문서',
                  category: 'HACCP (HA)',
                  status: 'DRAFT',
                  updatedBy: '관리자',
                  updatedAt: '2026-07-20 09:00',
                  writtenInCycle: false,
                  tenantCode: 'PLATFORM',
                  categoryGroupId: '10',
                  categoryCode: 'HA',
                  categoryName: 'HACCP (HA)',
                  categorySortOrder: 1,
                  divisionCode: '001',
                  divisionName: '점검 문서',
                  cycle: 'MONTH', cycleName: '월',
                  active: true,
                  expirationApply: false,
                  approvalApply: true,
                  duplicateApply: false,
                  assigneeIds: [],
                  referenceIds: [],
                  assigneeMapped: true,
                  hasDocument: true,
                },
              ],
            },
          ]}
        />
      </AppProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: '오늘 작성' }));

    // 기존 -> 클릭 즉시 이동 / 변경 -> 임시저장 조회 후 이동
    await waitFor(() => expect(navigateMock).toHaveBeenCalledTimes(1));
    expect(String(navigateMock.mock.calls[0]?.[0] || '')).toBe(
        '/approvals/draft/101?idType=work',
    );
  });

  // 기존 -> 이번 주기 작성 문서가 있으면 그 결재 문서로 이동
  // 변경 -> 같은 주기 여러 건 허용이라 임시저장이 없으면 새 문서 작성 화면
  it('opens work draft route even when written in current cycle', async () => {
    navigateMock.mockReset();

    render(
      <AppProviders>
        <TenantTodoSection
          isLoading={false}
          isError={false}
          sections={[
            {
              key: 'ha',
              label: 'HACCP (HA)',
              sortOrder: 1,
              items: [
                {
                  id: '101',
                  approvalId: '9001',
                  routeIdType: 'work',
                  dDay: '',
                  unwrittenCount: 0,
                  inProgressCycleCount: 0,
                  approvedCycleCount: 0,
                  rejectedCycleCount: 0,
                  routeId: '101',
                  title: '점검 문서',
                  category: 'HACCP (HA)',
                  status: 'IN_PROGRESS',
                  updatedBy: '관리자',
                  updatedAt: '2026-07-20 09:00',
                  writtenInCycle: true,
                  tenantCode: 'PLATFORM',
                  categoryGroupId: '10',
                  categoryCode: 'HA',
                  categoryName: 'HACCP (HA)',
                  categorySortOrder: 1,
                  divisionCode: '001',
                  divisionName: '점검 문서',
                  cycle: 'MONTH', cycleName: '월',
                  active: true,
                  expirationApply: false,
                  approvalApply: true,
                  duplicateApply: false,
                  assigneeIds: [],
                  referenceIds: [],
                  assigneeMapped: true,
                  hasDocument: true,
                },
              ],
            },
          ]}
        />
      </AppProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: '오늘 작성' }));

    await waitFor(() => expect(navigateMock).toHaveBeenCalledTimes(1));
    expect(String(navigateMock.mock.calls[0]?.[0] || '')).toBe(
        '/approvals/draft/101?idType=work',
    );
  });

  const writtenItem = {
    id: '101',
    approvalId: '9001',
    routeIdType: 'approval' as const,
    dDay: '',
    unwrittenCount: 0,
    inProgressCycleCount: 0,
    approvedCycleCount: 0,
    rejectedCycleCount: 0,
    routeId: '9001',
    title: '점검 문서',
    category: 'HACCP (HA)',
    status: 'IN_PROGRESS' as const,
    updatedBy: '관리자',
    updatedAt: '2026-07-20 09:00',
    writtenInCycle: true,
    tenantCode: 'PLATFORM',
    categoryGroupId: '10',
    categoryCode: 'HA',
    categoryName: 'HACCP (HA)',
    categorySortOrder: 1,
    divisionCode: '001',
    divisionName: '점검 문서',
    cycle: 'MONTH',
    cycleName: '월',
    active: true,
    expirationApply: false,
    approvalApply: true,
    duplicateApply: false,
    assigneeIds: [],
    referenceIds: [],
    assigneeMapped: true,
    hasDocument: true,
  };

  it('asks to load the temp-saved document and opens a fresh one on decline', async () => {
    navigateMock.mockReset();
    getHaccpWorkDraftTemplateMock.mockResolvedValue({
      approvalId: '9001',
      approvalStatusType: 'pre_apply',
    });

    render(
        <AppProviders>
          <TenantTodoSection
              isLoading={false}
              isError={false}
              sections={[{ key: 'ha', label: 'HACCP (HA)', sortOrder: 1, items: [writtenItem] }]}
          />
        </AppProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: '오늘 작성' }));
    expect(
        await screen.findByText('임시저장된 문서를 불러오시겠습니까?'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '아니오' }));

    expect(navigateMock).toHaveBeenCalledWith(
        '/approvals/draft/101?idType=work&fresh=true',
    );
  });

  it('renders the approval card for the approval variant', () => {
    navigateMock.mockReset();

    render(
        <AppProviders>
          <TenantTodoSection
              isLoading={false}
              isError={false}
              variant="approval"
              sections={[{ key: 'ha', label: 'HACCP (HA)', sortOrder: 1, items: [writtenItem] }]}
          />
        </AppProviders>,
    );

    expect(screen.queryByRole('button', { name: '미작성 0건' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '결재 문서 열기' }));

    expect(getHaccpWorkDraftTemplateMock).not.toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalledWith(
        '/approvals/draft/9001?idType=approval',
    );
  });

  it('does not use the error color for the unwritten button', () => {
    render(
        <AppProviders>
          <TenantTodoSection
              isLoading={false}
              isError={false}
              sections={[{ key: 'ha', label: 'HACCP (HA)', sortOrder: 1, items: [{ ...writtenItem, unwrittenCount: 3 }] }]}
          />
        </AppProviders>,
    );

    expect(screen.getByRole('button', { name: '미작성 3건' })).not.toHaveClass('MuiButton-colorError');
  });

  it.each([
    ['draft', false, '등록된 업무가 없습니다.'],
    ['draft', true, '할일 목록을 불러오지 못했습니다.'],
    ['approval', false, '결재할 문서가 없습니다.'],
    ['approval', true, '결재할 문서를 불러오지 못했습니다.'],
  ] as const)('shows the %s message when isError is %s', (variant, isError, message) => {
    render(
        <AppProviders>
          <TenantTodoSection isLoading={false} isError={isError} variant={variant} sections={[]} />
        </AppProviders>,
    );

    expect(screen.getByText(message)).toBeInTheDocument();
  });
});
