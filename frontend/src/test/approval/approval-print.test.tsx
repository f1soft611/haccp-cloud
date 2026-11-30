// 출력 시 첨부 목록을 새로 읽고 출력 일시를 남긴 뒤 브라우저 인쇄를 여는지 확인한다
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApprovalPrint } from '../../pages/documents/approvals/hooks/useApprovalPrint';
import { listHaccpAttachments } from '../../services/documents/haccpAttachmentService';

vi.mock('../../services/documents/haccpAttachmentService', () => ({
    listHaccpAttachments: vi.fn(),
}));

describe('useApprovalPrint', () => {
    const printSpy = vi.fn();

    beforeEach(() => {
        printSpy.mockReset();
        vi.spyOn(window, 'print').mockImplementation(printSpy);
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.mocked(listHaccpAttachments).mockReset();
    });

    it('첨부 파일명을 채우고 인쇄를 연다', async () => {
        vi.mocked(listHaccpAttachments).mockResolvedValue({
            items: [{ fileName: '점검사진.jpg' }, { originalFileName: '성적서.pdf' }, {}],
        });
        const { result } = renderHook(() => useApprovalPrint({ tenantCode: 'T1', approvalId: '10' }));

        await act(() => result.current.print());

        expect(listHaccpAttachments).toHaveBeenCalledWith({ tenantCode: 'T1', approvalId: '10' });
        expect(result.current.attachmentNames).toEqual(['점검사진.jpg', '성적서.pdf']);
        expect(result.current.printedAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
        expect(printSpy).toHaveBeenCalledTimes(1);
    });

    it('첨부 조회가 실패해도 첨부 없이 인쇄한다', async () => {
        vi.mocked(listHaccpAttachments).mockRejectedValue(new Error('network'));
        const { result } = renderHook(() => useApprovalPrint({ tenantCode: 'T1', approvalId: '10' }));

        await act(() => result.current.print());

        expect(result.current.attachmentNames).toEqual([]);
        expect(printSpy).toHaveBeenCalledTimes(1);
    });

    it('두 번 누르면 두 번 인쇄한다', async () => {
        vi.mocked(listHaccpAttachments).mockResolvedValue({ items: [] });
        const { result } = renderHook(() => useApprovalPrint({ tenantCode: 'T1', approvalId: '10' }));

        await act(() => result.current.print());
        await act(() => result.current.print());

        expect(printSpy).toHaveBeenCalledTimes(2);
    });
});