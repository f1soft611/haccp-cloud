import { apiClient } from '../api/apiClient';

// 입력 오류(INPUT_CHECK_ERROR)는 HTTP 200 + resultCode 900 으로 내려오므로 직접 확인한다
type ResultEnvelope<T> = {
    resultCode?: number | string;
    resultMessage?: string;
    result?: T & { message?: string };
};

function unwrapResult<T>(data: ResultEnvelope<T> | undefined): T | undefined {
    if (data?.resultCode !== undefined && Number(data.resultCode) !== 200) {
        throw new Error(data.result?.message || data.resultMessage || '요청을 처리하지 못했습니다.');
    }
    return data?.result;
}

export type MetalDetector = {
    id: string;
    name: string;
};

// 금속검출기 장비가 한 번 통과할 때마다 쌓이는 기록 한 줄. 결과값은 검출 'O', 불검출 'X'
export type MetalDetectionRecord = {
    id: string;
    approvalStatus: string; // 미작성 | 결재진행중 | 승인 | 반려
    itemName: string;
    passTime: string; // HH:mm:ss
    feResult: string;
    susResult: string;
    productResult: string;
    feProductResult: string;
    susProductResult: string;
    firstPassTime: string;
    lastPassTime: string;
    detected: string; // 유 | 무 | ''
    remark: string;
    deviation: string;
    correctiveAction: string;
    checker: string;
};

// 하단 폼에서 사람이 입력하는 값
export type MetalDetectionDetailValue = Pick<MetalDetectionRecord, 'deviation' | 'correctiveAction' | 'checker'>;

function tenantHeaders(tenantCode?: string) {
    return tenantCode ? { 'x-tenant-code': tenantCode } : undefined;
}

// 용도: 조회조건 금속검출기 선택 목록
export async function listMetalDetectors(tenantCode?: string): Promise<MetalDetector[]> {
    const { data } = await apiClient.get<ResultEnvelope<{ items?: MetalDetector[] }>>(
        '/v1/metal-detection/detectors',
        { headers: tenantHeaders(tenantCode) },
    );
    return unwrapResult(data)?.items ?? [];
}

// 용도: 검출기, 일자별 통과 기록 조회 (keyword 는 품목명 부분일치)
export async function listMetalDetectionRecords(params: {
    tenantCode?: string;
    detectorId: string;
    date: string;
    keyword?: string;
}): Promise<MetalDetectionRecord[]> {
    const { data } = await apiClient.get<ResultEnvelope<{ items?: MetalDetectionRecord[] }>>(
        '/v1/metal-detection/records',
        {
            headers: tenantHeaders(params.tenantCode),
            params: { detectorId: params.detectorId, date: params.date, keyword: params.keyword || undefined },
        },
    );
    return unwrapResult(data)?.items ?? [];
}

// 용도: 선택 기록의 이탈사항, 개선조치사항, 담당자 확인 저장
export async function updateMetalDetectionRecord(
    payload: MetalDetectionDetailValue & { tenantCode?: string; id: string },
): Promise<void> {
    const { tenantCode, id, ...body } = payload;
    const { data } = await apiClient.put<ResultEnvelope<object>>(
        `/v1/metal-detection/records/${encodeURIComponent(id)}`,
        body,
        { headers: tenantHeaders(tenantCode) },
    );
    unwrapResult(data);
}

// 용도: 검출기, 일자의 미작성 기록을 결재신청 (전자결재 기안 연동은 백엔드 작업 때)
export async function requestMetalDetectionApproval(payload: {
    tenantCode?: string;
    detectorId: string;
    date: string;
}): Promise<void> {
    const { tenantCode, ...body } = payload;
    const { data } = await apiClient.post<ResultEnvelope<object>>(
        '/v1/metal-detection/approvals',
        body,
        { headers: tenantHeaders(tenantCode) },
    );
    unwrapResult(data);
}
