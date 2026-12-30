import dayjs from 'dayjs';
import type { MetalDetectionDetailValue } from '../../../services/documents/metalDetectionService';

export type MetalDetectionSearchValue = {
    keyword: string;
    detectorId: string; // '' 이면 첫 번째 검출기
    date: string; // YYYY-MM-DD
};

// 용도: 진입, 초기화 시 검색값 (오늘 날짜, 첫 번째 검출기)
export function createEmptyMetalDetectionSearch(): MetalDetectionSearchValue {
    return { keyword: '', detectorId: '', date: dayjs().format('YYYY-MM-DD') };
}

export const EMPTY_METAL_DETECTION_DETAIL: MetalDetectionDetailValue = {
    deviation: '',
    correctiveAction: '',
    checker: '',
};
