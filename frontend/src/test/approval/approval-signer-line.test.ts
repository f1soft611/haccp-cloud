// 결재선(기안/검토/승인) 이름, 상태 라벨, 도장 이미지 계산을 검증한다
import { describe, expect, it } from 'vitest';
import { buildSignerLine } from '../../pages/documents/approvals/utils/approvalSignerLine';
import type { HaccpBaseWorkItem } from '../../services/documents/haccpBaseWorkService';

const work = (patch: Partial<HaccpBaseWorkItem>) => patch as HaccpBaseWorkItem;

describe('buildSignerLine', () => {
    it('기안, 검토, 승인 순서로 이름을 채우고 없는 결재자는 - 로 둔다', () => {
        const line = buildSignerLine({
            work: work({ approverName: '박승인' }),
            drafterName: '김기안',
        });
        expect(line.map((item) => [item.roleLabel, item.name])).toEqual([
            ['기안', '김기안'],
            ['검토', '-'],
            ['승인', '박승인'],
        ]);
    });

    it('기안자는 승인 상태면 작성, 나머지는 승인/확인/반려/대기 라벨', () => {
        const line = buildSignerLine({
            work: work({
                drafterAppStatus: 'APPROVED',
                reviewerAppStatus: 'returned',
                approverAppStatus: '',
            }),
            drafterName: '김기안',
        });
        expect(line.map((item) => item.statusLabel)).toEqual(['작성', '반려', '대기']);
    });

    it('신청 전에는 도장이 없고, 신청 후 기안자는 서명 이미지를 쓴다', () => {
        const before = buildSignerLine({
            work: work({ approvalStatusType: 'pre_apply' }),
            drafterName: '김기안',
            drafterProfile: { signatureImage: '/sign.png' } as never,
        });
        expect(before[0].imageSrc).toBeNull();

        const after = buildSignerLine({
            work: work({ approvalStatusType: 'in_progress' }),
            drafterName: '김기안',
            drafterProfile: { signatureImage: '/sign.png' } as never,
        });
        expect(after[0].imageSrc).toBe('/sign.png');
    });

    it('반려한 결재자는 반려 도장, 이미지가 없는 승인자는 기본 도장', () => {
        const line = buildSignerLine({
            work: work({
                approvalStatusType: 'rejected',
                reviewerAppStatus: 'returned',
                approverAppStatus: 'approved',
            }),
            drafterName: '김기안',
        });
        expect(line[1].imageSrc).toBe('/return.png');
        expect(line[2].imageSrc).toBe('/approve.png');
        expect(line[2].fallbackImageSrc).toBe('/approve.png');
    });
});