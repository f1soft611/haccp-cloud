import { describe, expect, it } from 'vitest';
import type { WorkOrderFormValue } from '../../../pages/documents/work-order/types';
import {
    calcExpiryDate,
    toWorkOrderFieldValues,
    validateWorkOrderForm,
} from '../../../pages/documents/work-order/workOrderRows';

const validValue = (): WorkOrderFormValue => ({
    materialId: 'm-1',
    itemName: '배추김치',
    productionDate: '2026-10-01',
    packingDate: '2026-10-02',
    expiryDate: '2026-10-31',
    quantity: 100,
    unit: 'kg',
    spec: '10kg/박스',
    remark: '',
    expiryedStatus: 'NONE',
    expiryedCount: null,
});

describe('validateWorkOrderForm', () => {
    it('필수값이 비면 필드별 오류를 돌려준다', () => {
        expect(
            validateWorkOrderForm({
                ...validValue(),
                materialId: '',
                productionDate: '',
                expiryDate: '',
                quantity: null,
            }),
        ).toEqual({
            materialId: '품목을 선택하세요.',
            productionDate: '생산계획일을 입력하세요.',
            expiryDate: '소비기한을 입력하세요.',
            quantity: '생산량은 0보다 커야 합니다.',
        });
    });

    it('생산량이 0 이하이면 오류', () => {
        expect(validateWorkOrderForm({ ...validValue(), quantity: 0 })).toEqual({
            quantity: '생산량은 0보다 커야 합니다.',
        });
    });

    it('소비기한이 생산계획일보다 빠르면 오류', () => {
        expect(validateWorkOrderForm({ ...validValue(), expiryDate: '2026-09-30' })).toEqual({
            expiryDate: '소비기한은 생산계획일 이후여야 합니다.',
        });
    });

    it('비고가 255자를 넘으면 오류', () => {
        expect(validateWorkOrderForm({ ...validValue(), remark: 'a'.repeat(256) })).toEqual({
            remark: '비고는 255자 이하로 입력하세요.',
        });
    });

    it('유효하면 빈 객체', () => {
        expect(validateWorkOrderForm(validValue())).toEqual({});
    });
});

describe('calcExpiryDate', () => {
    it('DAY 30 이면 30일 뒤', () => {
        expect(calcExpiryDate('2026-10-23', 'DAY', 30)).toBe('2026-11-22');
    });

    it('MONTH 12 이면 12개월 뒤', () => {
        expect(calcExpiryDate('2026-10-23', 'MONTH', 12)).toBe('2027-10-23');
    });

    it('MONTH 1 인데 다음 달에 같은 날이 없으면 그 달 말일', () => {
        expect(calcExpiryDate('2026-01-31', 'MONTH', 1)).toBe('2026-02-28');
    });

    it('YEAR 1 이면 윤년 2/29 는 다음 해 2/28', () => {
        expect(calcExpiryDate('2028-02-29', 'YEAR', 1)).toBe('2029-02-28');
    });

    it('기준이 NONE 이면 생산계획일 + 1년', () => {
        expect(calcExpiryDate('2026-10-15', 'NONE', null)).toBe('2027-10-15');
    });

    it('기준이 있어도 숫자가 없으면 생산계획일 + 1년', () => {
        expect(calcExpiryDate('2026-10-15', 'MONTH', null)).toBe('2027-10-15');
    });

    it('생산계획일이 비면 빈 문자열', () => {
        expect(calcExpiryDate('', 'MONTH', 6)).toBe('');
    });

    it('1일 빼기: YEAR 1 이면 1년 뒤 전날', () => {
        expect(calcExpiryDate('2026-12-11', 'YEAR', 1, true)).toBe('2027-12-10');
    });

    it('1일 빼기: MONTH 3 이면 3개월 뒤 전날', () => {
        expect(calcExpiryDate('2026-12-11', 'MONTH', 3, true)).toBe('2027-03-10');
    });

    it('1일 빼기: DAY 30 이면 30일 뒤 전날', () => {
        expect(calcExpiryDate('2026-12-11', 'DAY', 30, true)).toBe('2027-01-09');
    });

    it('1일 빼기: 기준이 없으면 1년 뒤 전날', () => {
        expect(calcExpiryDate('2026-12-11', 'NONE', null, true)).toBe('2027-12-10');
    });

    it('1일 빼기: 말일 보정 뒤에 하루를 뺀다', () => {
        expect(calcExpiryDate('2026-01-31', 'MONTH', 1, true)).toBe('2026-02-27');
    });

    it('1일 빼기: 달이 바뀌는 날은 전달 말일', () => {
        expect(calcExpiryDate('2026-03-01', 'YEAR', 1, true)).toBe('2027-02-28');
    });

    it('1일 빼기가 꺼져 있으면 기간을 그대로 더한다', () => {
        expect(calcExpiryDate('2026-12-11', 'YEAR', 1, false)).toBe('2027-12-11');
    });

    it('1일 빼기여도 생산계획일이 비면 빈 문자열', () => {
        expect(calcExpiryDate('', 'YEAR', 1, true)).toBe('');
    });
});

describe('toWorkOrderFieldValues', () => {
    it('작업지시 행을 토큰 값 문자열로 바꾸고 단위는 넘겨받은 코드명을 쓴다', () => {
        expect(
            toWorkOrderFieldValues(
                {
                    ...validValue(),
                    id: 'wo-1',
                    workdtNo: '202612040001',
                    quantity: 500,
                    remark: '오전',
                },
                '킬로그램',
            ),
        ).toEqual({
            workdtNo: '202612040001',
            itemName: '배추김치',
            productionDate: '2026-10-01',
            packingDate: '2026-10-02',
            expiryDate: '2026-10-31',
            quantity: '500',
            unit: '킬로그램',
            spec: '10kg/박스',
            remark: '오전',
        });
    });

    it('생산량이 없으면 빈 문자열', () => {
        expect(
            toWorkOrderFieldValues({ ...validValue(), id: 'wo-1', workdtNo: 'N', quantity: null }, '').quantity,
        ).toBe('');
    });
});