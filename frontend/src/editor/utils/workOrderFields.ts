// 용도: 업무 템플릿에 넣는 작업지시 필드 토큰의 키, 라벨, 채울 값 형태 정의
export const WORK_ORDER_FIELD_LABELS = {
    workdtNo: '작업지시번호',
    itemName: '품명',
    productionDate: '생산계획일',
    packingDate: '포장일',
    expiryDate: '소비기한',
    quantity: '생산량',
    unit: '단위',
    spec: '규격',
    remark: '비고',
} as const;

export type WorkOrderFieldKey = keyof typeof WORK_ORDER_FIELD_LABELS;

// 토큰에 채울 작업지시 한 건의 값 (표시용 문자열)
export type WorkOrderFieldValues = Record<WorkOrderFieldKey, string>;

export const WORK_ORDER_FIELD_KEYS = Object.keys(WORK_ORDER_FIELD_LABELS) as WorkOrderFieldKey[];

// 용도: 노드 attrs, HTML 속성에서 읽은 값이 작업지시 필드 키인지 확인
export function isWorkOrderFieldKey(value: unknown): value is WorkOrderFieldKey {
    return typeof value === 'string' && Object.hasOwn(WORK_ORDER_FIELD_LABELS, value);
}

// 용도: 작업지시 페이지가 라우터 state 로 넘긴 작업지시 값 목록을 읽는다 (없으면 빈 배열)
export function readWorkOrderRows(state: unknown): WorkOrderFieldValues[] {
    const rows = (state as { workOrderRows?: unknown } | null)?.workOrderRows;
    return Array.isArray(rows) ? (rows as WorkOrderFieldValues[]) : [];
}