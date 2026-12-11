import type { WorkOrderFieldValues } from '../../../editor/utils/workOrderFields';
import type { WorkOrderFormValue, WorkOrderRow } from './types';

export type WorkOrderFormErrors = Partial<Record<keyof WorkOrderFormValue, string>>;

const MAX_REMARK_LENGTH = 255;

// 기존 -> itemName 필수, 메시지 '생산일자'
// 변경 -> 품목 선택(materialId) 필수, 메시지 '생산계획일', 비고 길이 검사 추가 (서버 검증 메시지와 동일)
export function validateWorkOrderForm(value: WorkOrderFormValue): WorkOrderFormErrors {
    const errors: WorkOrderFormErrors = {};
    if (!value.materialId) errors.materialId = '품목을 선택하세요.';
    if (!value.productionDate) errors.productionDate = '생산계획일을 입력하세요.';
    if (!value.expiryDate) {
        errors.expiryDate = '소비기한을 입력하세요.';
    } else if (value.productionDate && value.expiryDate < value.productionDate) {
        errors.expiryDate = '소비기한은 생산계획일 이후여야 합니다.';
    }
    if (value.quantity === null || value.quantity <= 0) {
        errors.quantity = '생산량은 0보다 커야 합니다.';
    }
    if (value.remark.trim().length > MAX_REMARK_LENGTH) {
        errors.remark = '비고는 255자 이하로 입력하세요.';
    }
    return errors;
}

// 품목 소비기한 기준(DAY/MONTH/YEAR + 숫자)으로 계산, 기준이나 숫자가 없으면 + 1년
// 작업지시 소비기한 자동 계산. minusOneDay 는 업체 공통코드 EXPIRY_CALC_RULE/MINUS_ONE_DAY 사용 여부
//       (켜면 2026-12-11 + 1년 = 2027-12-10 처럼 계산 결과에서 하루를 뺀다)
export function calcExpiryDate(
    prodPlanDate: string,
    expiryedStatus: string,
    expiryedCount: number | null,
    minusOneDay = false,
): string {
    if (!prodPlanDate) return '';
    const [year, month, day] = prodPlanDate.split('-').map(Number);
    const count = expiryedCount !== null && expiryedCount > 0 ? expiryedCount : null;
    let next: Date;
    if (expiryedStatus === 'DAY' && count) {
        next = new Date(Date.UTC(year, month - 1, day + count));
    } else {
        const addMonths =
            count && expiryedStatus === 'MONTH' ? count : count && expiryedStatus === 'YEAR' ? count * 12 : 12;
        const targetMonth = month - 1 + addMonths;
        next = new Date(Date.UTC(year, targetMonth, day));
        // 1/31 + 1개월, 2/29 + 1년 처럼 없는 날이라 다음 달로 넘어가면 전달 말일로 맞춘다
        if (next.getUTCMonth() !== targetMonth % 12) next.setUTCDate(0);
    }
    if (minusOneDay) next.setUTCDate(next.getUTCDate() - 1);
    return next.toISOString().slice(0, 10);
}

// 용도: 업무 작성 화면으로 넘길 작업지시 값. 템플릿 토큰에 그대로 채우므로 표시용 문자열로 바꾼다 (단위는 코드명)
export function toWorkOrderFieldValues(row: WorkOrderRow, unitName: string): WorkOrderFieldValues {
    return {
        workdtNo: row.workdtNo,
        itemName: row.itemName,
        productionDate: row.productionDate,
        packingDate: row.packingDate,
        expiryDate: row.expiryDate,
        quantity: row.quantity === null ? '' : row.quantity.toLocaleString(),
        unit: unitName,
        spec: row.spec,
        remark: row.remark,
    };
}