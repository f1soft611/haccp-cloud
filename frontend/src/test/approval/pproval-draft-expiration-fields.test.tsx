import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../app/providers/AppProviders.tsx';
import {
    ApprovalDraftExpirationFields,
    ApprovalDraftVcKindField,
} from '../../pages/documents/approvals/components/ApprovalDraftExpirationFields';import {
    EMPTY_APPROVAL_SUB,
    getApprovalSubFieldConfig,
} from '../../pages/documents/approvals/utils/approvalSubFields';
import type { EquipmentItem } from '../../services/basicinfo/equipmentService';
import type { ApprovalSubValues } from '../../services/documents/haccpBaseWorkService';

const { listEquipmentPagedMock } = vi.hoisted(() => ({
    listEquipmentPagedMock: vi.fn(),
}));

vi.mock('../../services/basicinfo/equipmentService', () => ({
    listEquipmentPaged: listEquipmentPagedMock,
}));

vi.mock('../../services/basicinfo/commonCodeService', () => ({
    getCommonCodes: async () => ({
        groups: [],
        details: [
            { groupCode: 'VC_KIND', code: 'INTERNAL', codeName: '자체', parentCodeName: '', useAt: true, sortOrder: 10, codeDesc: '' },
            { groupCode: 'VC_KIND', code: 'ACCREDITED', codeName: '공인기관', parentCodeName: '', useAt: true, sortOrder: 20, codeDesc: '' },
        ],
    }),
}));

function equipment(
    id: string,
    equipNm: string,
    {
        vcKind = 'INTERNAL',
        equipSpec = '',
        vcCycle = null,
    }: { vcKind?: string; equipSpec?: string; vcCycle?: number | null } = {},
): EquipmentItem {
    return {
        id,
        equipSysCd: id,
        equipCd: `EQ-${id}`,
        equipNm,
        equipKind: '',
        purDate: '',
        purCust: '',
        makCust: '',
        equipSpec,
        location: '',
        vcKind,
        vcCycle,
        bigo: '',
        active: true,
    };
}

function renderCalibFields(
    onChange: (next: ApprovalSubValues) => void,
    value: ApprovalSubValues = EMPTY_APPROVAL_SUB,
) {
    render(
        <AppProviders>
            <ApprovalDraftExpirationFields
                tenantCode="TENANT-A"
                config={getApprovalSubFieldConfig('HCP-CALIB', true)!}
                // 기존 -> value={EMPTY_APPROVAL_SUB}
                // 변경 -> 인자로 받은 입력값
                value={value}
                onChange={onChange}
                users={[]}
            />
        </AppProviders>,
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    listEquipmentPagedMock.mockResolvedValue({
        items: [equipment('1', '온도계'), equipment('2', '저울'), equipment('3', '표준온도계')],
        totalCount: 3,
    });
});

describe('ApprovalDraftExpirationFields 설비 선택', () => {
    it('타이핑한 글자가 이름에 포함된 설비만 목록에 보인다', async () => {
        renderCalibFields(() => undefined);

        fireEvent.change(screen.getByRole('combobox', { name: /설비/ }), {
            target: { value: '온도' },
        });

        expect(await screen.findByRole('option', { name: '온도계' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: '표준온도계' })).toBeInTheDocument();
        expect(screen.queryByRole('option', { name: '저울' })).toBeNull();
    });

    it('목록에서 입력한 글자와 매칭된 부분을 따로 감싸 하이라이트한다', async () => {
        renderCalibFields(() => undefined);

        fireEvent.change(screen.getByRole('combobox', { name: /설비/ }), {
            target: { value: '온도' },
        });

        const option = await screen.findByRole('option', { name: '표준온도계' });
        expect(within(option).getByText('온도')).toHaveStyle({ fontWeight: '700' });
    });

    it('목록에서 설비를 고르면 equipmentId 에 해당 id 를 담아 onChange 를 호출한다', async () => {
        const onChange = vi.fn();
        renderCalibFields(onChange);

        fireEvent.change(screen.getByRole('combobox', { name: /설비/ }), {
            target: { value: '저울' },
        });
        fireEvent.click(await screen.findByRole('option', { name: '저울' }));

        await waitFor(() =>
            expect(onChange).toHaveBeenCalledWith({
                ...EMPTY_APPROVAL_SUB,
                equipmentId: '2',
                vcKind: 'INTERNAL',
            }),
        );
    });

    it('검교정 구분이 비어 있는 설비는 목록에 보이지 않는다', async () => {
        listEquipmentPagedMock.mockResolvedValue({
            items: [equipment('1', '온도계'), equipment('2', '저울', { vcKind: '' })],
            totalCount: 2,
        });
        renderCalibFields(() => undefined);

        fireEvent.mouseDown(screen.getByRole('combobox', { name: /설비/ }));

        expect(await screen.findByRole('option', { name: '온도계' })).toBeInTheDocument();
        expect(screen.queryByRole('option', { name: '저울' })).toBeNull();
    });

    it('규격이 있으면 설비명(규격), 없으면 설비명으로 보인다', async () => {
        listEquipmentPagedMock.mockResolvedValue({
            items: [equipment('1', '온도계', { equipSpec: '0~100℃' }), equipment('2', '저울')],
            totalCount: 2,
        });
        renderCalibFields(() => undefined);

        fireEvent.mouseDown(screen.getByRole('combobox', { name: /설비/ }));

        expect(await screen.findByRole('option', { name: '온도계(0~100℃)' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: '저울' })).toBeInTheDocument();
    });
});

describe('검교정구분', () => {
    it('설비를 바꾸면 검교정구분이 새 설비 값으로 바뀐다', async () => {
        listEquipmentPagedMock.mockResolvedValue({
            items: [equipment('1', '온도계'), equipment('2', '저울', { vcKind: 'ACCREDITED' })],
            totalCount: 2,
        });
        const onChange = vi.fn();
        renderCalibFields(onChange, { ...EMPTY_APPROVAL_SUB, equipmentId: '1', vcKind: 'INTERNAL' });

        fireEvent.change(screen.getByRole('combobox', { name: /설비/ }), {
            target: { value: '저울' },
        });
        fireEvent.click(await screen.findByRole('option', { name: '저울' }));

        await waitFor(() =>
            expect(onChange).toHaveBeenCalledWith(
                expect.objectContaining({ equipmentId: '2', vcKind: 'ACCREDITED' }),
            ),
        );
    });

    it('검교정구분을 직접 고르면 onChange 로 코드가 전달된다', async () => {
        const onChange = vi.fn();
        render(
            <AppProviders>
                <ApprovalDraftVcKindField value="INTERNAL" onChange={onChange} />
            </AppProviders>,
        );

        fireEvent.mouseDown(screen.getByRole('combobox', { name: /검교정구분/ }));
        const listbox = await screen.findByRole('listbox');
        fireEvent.click(await within(listbox).findByRole('option', { name: '공인기관' }));

        expect(onChange).toHaveBeenCalledWith('ACCREDITED');
    });

    it('읽기 전용이면 검교정구분을 바꿀 수 없다', () => {
        render(
            <AppProviders>
                <ApprovalDraftVcKindField value="INTERNAL" onChange={() => undefined} isReadOnly />
            </AppProviders>,
        );

        expect(screen.getByRole('combobox', { name: /검교정구분/ })).toHaveAttribute('aria-disabled', 'true');
    });
});
