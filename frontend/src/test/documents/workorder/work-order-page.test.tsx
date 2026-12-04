import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers/AppProviders.tsx';
import { WorkOrderPage } from '../../../pages/documents/work-order/WorkOrderPage.tsx';
import { useAuthStore } from '../../../shared/store/authStore.ts';

const {
    listWorkOrdersPagedMock,
    createWorkOrderMock,
    updateWorkOrderMock,
    deleteWorkOrderMock,
    listMaterialsPagedMock,
    listHaccpBaseWorksMock,
} = vi.hoisted(() => ({
    listWorkOrdersPagedMock: vi.fn(async () => ({
        items: [
            {
                id: 'wo-1',
                workdtNo: '202610150001',
                materialId: 'm-1',
                itemName: '배추김치',
                productionDate: '2026-10-15',
                packingDate: '',
                expiryDate: '2027-10-15',
                quantity: 500,
                unit: 'kg',
                spec: '10kg/박스',
                remark: '',
                expiryedStatus: 'YEAR',
                expiryedCount: 2,
            },
        ],
        totalCount: 1,
    })),
    // mock.calls[0][0] 접근 시 타입 오류가 없도록 인자 타입을 명시
    createWorkOrderMock: vi.fn<(payload: unknown) => Promise<object>>(async () => ({})),
    updateWorkOrderMock: vi.fn<(payload: unknown) => Promise<object>>(async () => ({})),
    deleteWorkOrderMock: vi.fn<(payload: unknown) => Promise<void>>(async () => undefined),
    listMaterialsPagedMock: vi.fn(async () => ({
        items: [
            {
                id: 'm-2',
                materialCode: '000002',
                materialName: '깍두기',
                itemType: 'PRODUCT',
                materialSpec: '5kg/박스',
                materialWeight: null,
                unit: 'kg',
                materialKind: '',
                storeMethod: '',
                expiryedStatus: 'MONTH',
                expiryedCount: 6,
                kfdaReportNo: '',
                etc: '',
            },
        ],
        totalCount: 1,
    })),
    listHaccpBaseWorksMock: vi.fn(async () => [
        { id: 'work-10', categoryName: '생산', divisionName: '생산일지' },
        { id: 'work-20', categoryName: '위생', divisionName: '위생점검표' },
    ]),
}));

vi.mock('../../../services/documents/workOrderService', () => ({
    listWorkOrdersPaged: listWorkOrdersPagedMock,
    createWorkOrder: createWorkOrderMock,
    updateWorkOrder: updateWorkOrderMock,
    deleteWorkOrder: deleteWorkOrderMock,
}));

vi.mock('../../../services/basicinfo/materialsService', () => ({
    listMaterialsPaged: listMaterialsPagedMock,
}));

// 품목계정 필터에 공통코드 이름(제품/반제품)을 표시하기 위해 공통코드 조회를 모킹
vi.mock('../../../services/basicinfo/commonCodeService', () => ({
    getCommonCodes: async () => ({
        groups: [],
        details: [
            { groupCode: 'ITEM_TYPE', code: 'PRODUCT', codeName: '제품', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '' },
            { groupCode: 'ITEM_TYPE', code: 'SEMI', codeName: '반제품', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '' },
            { groupCode: 'ITEM_TYPE', code: 'RAW', codeName: '원재료', parentCodeName: '', useAt: true, sortOrder: 40, codeDesc: '' },
            { groupCode: 'EXPIRY_STATUS', code: 'MONTH', codeName: '개월', parentCodeName: '', useAt: true, sortOrder: 30, codeDesc: '' },
        ],
    }),
}));

vi.mock('../../../services/documents/haccpBaseWorkService', () => ({
    listHaccpBaseWorks: listHaccpBaseWorksMock,
}));

function renderPage() {
    render(
        <AppProviders>
            <WorkOrderPage />
        </AppProviders>,
    );
}

describe('WorkOrderPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useAuthStore.setState({
            isAuthenticated: true,
            tenantCode: 'TENANT-A',
            userId: 'tenant_admin',
            displayName: '테넌트관리자',
            role: 'TENANT_ADMIN',
            onboardingRequired: false,
            onboardingStatus: 'COMPLETED',
        });
    });

    it('조회 결과를 작업지시번호와 함께 보여준다', async () => {
        renderPage();
        expect(await screen.findByText('202610150001')).toBeInTheDocument();
        const table = screen.getByRole('table', { name: '작업지시 목록' });
        expect(within(table).getByText('배추김치')).toBeInTheDocument();
        expect(screen.getByText('총 1건')).toBeInTheDocument();
    });

    it('신규 다이얼로그를 비운 채 저장하면 필드 오류를 보여준다', async () => {
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: '신규' }));
        const dialog = screen.getByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: '저장' }));
        expect(within(dialog).getByText('품목을 선택하세요.')).toBeInTheDocument();
        expect(within(dialog).getByText('생산량은 0보다 커야 합니다.')).toBeInTheDocument();
        expect(createWorkOrderMock).not.toHaveBeenCalled();
    });

    it('품목 선택 시 단위/규격을 채우고, 품목 소비기한 기준으로 소비기한을 설정해 등록한다', async () => {
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: '신규' }));
        const dialog = screen.getByRole('dialog');

        fireEvent.click(within(dialog).getByRole('textbox', { name: /^품목/ }));
        const selectDialog = await screen.findByRole('dialog', { name: /품목 선택/ });
        await vi.waitFor(() =>
            expect(listMaterialsPagedMock).toHaveBeenLastCalledWith(
                expect.objectContaining({ itemTypes: ['PRODUCT', 'SEMI'], pageIndex: 1 }),
            ),
        );
        fireEvent.click(await within(selectDialog).findByRole('row', { name: /깍두기/ }));
        await vi.waitFor(() =>
            expect(screen.queryByRole('dialog', { name: /품목 선택/ })).not.toBeInTheDocument(),
        );
        expect(within(dialog).getByRole('textbox', { name: /^품목/ })).toHaveValue('깍두기');
        expect(within(dialog).getByLabelText('단위')).toHaveValue('kg');
        expect(within(dialog).getByLabelText('규격')).toHaveValue('5kg/박스');

        fireEvent.change(within(dialog).getByLabelText(/^생산계획일/), { target: { value: '2026-10-15' } });
        expect(within(dialog).getByLabelText(/^소비기한/)).toHaveValue('2027-04-15');
        expect(within(dialog).getByText('품목 소비기한(6개월) 기준으로 자동 설정됩니다.')).toBeInTheDocument();

        fireEvent.change(within(dialog).getByLabelText(/^생산량/), { target: { value: '100' } });
        fireEvent.click(within(dialog).getByRole('button', { name: '저장' }));

        await vi.waitFor(() => expect(createWorkOrderMock).toHaveBeenCalled());
        expect(createWorkOrderMock.mock.calls[0][0]).toMatchObject({
            tenantCode: 'TENANT-A',
            materialId: 'm-2',
            productionDate: '2026-10-15',
            expiryDate: '2027-04-15',
            quantity: 100,
        });
        expect(await screen.findByText('등록되었습니다.')).toBeInTheDocument();
    });

    it('생산계획일을 먼저 넣고 품목을 고르면 품목 기준으로 소비기한을 다시 계산한다', async () => {
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: '신규' }));
        const dialog = screen.getByRole('dialog');

        fireEvent.change(within(dialog).getByLabelText(/^생산계획일/), { target: { value: '2026-10-15' } });
        expect(within(dialog).getByLabelText(/^소비기한/)).toHaveValue('2027-10-15');

        fireEvent.click(within(dialog).getByRole('textbox', { name: /^품목/ }));
        const selectDialog = await screen.findByRole('dialog', { name: /품목 선택/ });
        fireEvent.click(await within(selectDialog).findByRole('row', { name: /깍두기/ }));
        await vi.waitFor(() =>
            expect(screen.queryByRole('dialog', { name: /품목 선택/ })).not.toBeInTheDocument(),
        );

        expect(within(dialog).getByLabelText(/^소비기한/)).toHaveValue('2027-04-15');
    });

    it('품목 선택 Dialog 에서 품목계정과 검색어로 조회한다', async () => {
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: '신규' }));
        const dialog = screen.getByRole('dialog');
        fireEvent.click(within(dialog).getByRole('textbox', { name: /^품목/ }));
        const selectDialog = await screen.findByRole('dialog', { name: /품목 선택/ });

        // 품목계정 옵션은 전체/제품/반제품만 (원재료 없음)
        fireEvent.mouseDown(within(selectDialog).getByRole('combobox', { name: '품목계정' }));
        const listbox = await screen.findByRole('listbox');
        expect(within(listbox).getAllByRole('option').map((option) => option.textContent)).toEqual([
            '전체',
            '제품',
            '반제품',
        ]);
        fireEvent.click(within(listbox).getByRole('option', { name: '반제품' }));

        fireEvent.change(within(selectDialog).getByRole('textbox', { name: '검색어' }), {
            target: { value: '깍' },
        });
        fireEvent.click(within(selectDialog).getByRole('button', { name: '검색' }));

        await vi.waitFor(() =>
            expect(listMaterialsPagedMock).toHaveBeenLastCalledWith(
                expect.objectContaining({ itemTypes: ['SEMI'], keyword: '깍', pageIndex: 1 }),
            ),
        );
    });

    it('품목 선택 Dialog 에서 검색하면 조회 중에는 기존 목록 대신 스피너를 보여준다', async () => {
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: '신규' }));
        const dialog = screen.getByRole('dialog');
        fireEvent.click(within(dialog).getByRole('textbox', { name: /^품목/ }));
        const selectDialog = await screen.findByRole('dialog', { name: /품목 선택/ });
        expect(await within(selectDialog).findByRole('row', { name: /깍두기/ })).toBeInTheDocument();

        // 다음 조회 응답을 붙잡아 두고 조회 중 화면을 확인
        let resolveSearch: (value: Awaited<ReturnType<typeof listMaterialsPagedMock>>) => void = () => {};
        listMaterialsPagedMock.mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    resolveSearch = resolve;
                }),
        );

        fireEvent.change(within(selectDialog).getByRole('textbox', { name: '검색어' }), {
            target: { value: '없는품목' },
        });
        fireEvent.click(within(selectDialog).getByRole('button', { name: '검색' }));

        expect(await within(selectDialog).findByRole('progressbar', { name: '조회 중' })).toBeInTheDocument();
        expect(within(selectDialog).queryByRole('row', { name: /깍두기/ })).not.toBeInTheDocument();

        resolveSearch({ items: [], totalCount: 0 });

        expect(await within(selectDialog).findByText('검색된 품목이 없습니다.')).toBeInTheDocument();
        expect(within(selectDialog).queryByRole('progressbar')).not.toBeInTheDocument();
    });

    it('수정 다이얼로그는 작업지시번호와 기존 값을 보여주고 수정 API를 호출한다', async () => {
        renderPage();
        fireEvent.click((await screen.findAllByRole('button', { name: '작업지시 수정' }))[0]);
        const dialog = screen.getByRole('dialog');
        expect(within(dialog).getByLabelText('작업지시번호')).toHaveValue('202610150001');
        expect(within(dialog).getByRole('textbox', { name: /^품목/ })).toHaveValue('배추김치');

        expect(within(dialog).getByLabelText(/^소비기한/)).toHaveValue('2027-10-15');
        fireEvent.change(within(dialog).getByLabelText(/^생산계획일/), { target: { value: '2026-11-01' } });
        expect(within(dialog).getByLabelText(/^소비기한/)).toHaveValue('2028-11-01');

        fireEvent.change(within(dialog).getByLabelText(/^생산량/), { target: { value: '300' } });
        fireEvent.click(within(dialog).getByRole('button', { name: '저장' }));

        await vi.waitFor(() => expect(updateWorkOrderMock).toHaveBeenCalled());
        expect(updateWorkOrderMock.mock.calls[0][0]).toMatchObject({ id: 'wo-1', materialId: 'm-1', quantity: 300, expiryDate: '2028-11-01' });
        expect(await screen.findByText('수정되었습니다.')).toBeInTheDocument();
    });

    it('삭제 아이콘으로 확인 후 삭제 API를 호출한다', async () => {
        renderPage();
        fireEvent.click((await screen.findAllByRole('button', { name: '작업지시 삭제' }))[0]);
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '삭제' }));
        await vi.waitFor(() => expect(deleteWorkOrderMock).toHaveBeenCalled());
        expect(deleteWorkOrderMock.mock.calls[0][0]).toMatchObject({ id: 'wo-1', tenantCode: 'TENANT-A' });
        expect(await screen.findByText('삭제되었습니다.')).toBeInTheDocument();
    });

    it('품명으로 조회하면 검색어를 서버에 전달한다', async () => {
        renderPage();
        await screen.findByText('202610150001');
        fireEvent.change(screen.getByRole('textbox', { name: '품명' }), { target: { value: '깍두기' } });
        fireEvent.click(screen.getByRole('button', { name: '조회' }));
        await vi.waitFor(() =>
            expect(listWorkOrdersPagedMock).toHaveBeenLastCalledWith(
                expect.objectContaining({ keyword: '깍두기', pageIndex: 1 }),
            ),
        );
    });

    it('검색 조건이 같아도 조회 버튼을 누를 때마다 서버에서 다시 가져온다', async () => {
        renderPage();
        await screen.findByText('202610150001');
        const before = listWorkOrdersPagedMock.mock.calls.length;

        fireEvent.click(screen.getByRole('button', { name: '조회' }));
        await vi.waitFor(() => expect(listWorkOrdersPagedMock).toHaveBeenCalledTimes(before + 1));

        fireEvent.click(screen.getByRole('button', { name: '조회' }));
        await vi.waitFor(() => expect(listWorkOrdersPagedMock).toHaveBeenCalledTimes(before + 2));
    });

    it('검색 조건을 바꿔 조회하면 서버 요청은 한 번만 나간다', async () => {
        renderPage();
        await screen.findByText('202610150001');
        const before = listWorkOrdersPagedMock.mock.calls.length;

        fireEvent.change(screen.getByRole('textbox', { name: '품명' }), { target: { value: '배추' } });
        fireEvent.click(screen.getByRole('button', { name: '조회' }));
        await vi.waitFor(() => expect(listWorkOrdersPagedMock).toHaveBeenCalledTimes(before + 1));
        // 중복 요청이 뒤늦게 나가지 않는지 한 틱 더 기다린 뒤 확인
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(listWorkOrdersPagedMock).toHaveBeenCalledTimes(before + 1);
    });

    it('작업지시를 선택하고 업무를 고르면 선택한 작업지시와 함께 업무 작성 화면으로 이동한다', async () => {
        renderPage();
        const writeButton = await screen.findByRole('button', { name: /업무 작성/ });
        expect(writeButton).toBeDisabled();

        fireEvent.click(await screen.findByRole('checkbox', { name: '202610150001 선택' }));
        expect(writeButton).toBeEnabled();

        fireEvent.click(writeButton);
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByLabelText('업무명 검색'), { target: { value: '생산' } });
        expect(within(dialog).queryByText('위생점검표')).not.toBeInTheDocument();
        fireEvent.click(await within(dialog).findByText('생산일지'));

        expect(listHaccpBaseWorksMock).toHaveBeenCalledWith({ tenantCode: 'TENANT-A', active: 'Y' });
        expect(window.location.pathname).toBe('/approvals/draft/work-10');
        expect(window.location.search).toContain('idType=work');
        expect(window.location.search).toContain('fresh=true');
        expect(window.history.state.usr.workOrderRows).toEqual([
            expect.objectContaining({ workdtNo: '202610150001', itemName: '배추김치', quantity: '500' }),
        ]);
    });

    it('헤더 체크박스로 현재 페이지 전체를 선택한다', async () => {
        renderPage();
        fireEvent.click(await screen.findByRole('checkbox', { name: '전체 선택' }));
        expect(screen.getByRole('checkbox', { name: '202610150001 선택' })).toBeChecked();
        expect(screen.getByRole('button', { name: /업무 작성 \(1\)/ })).toBeEnabled();
    });
});