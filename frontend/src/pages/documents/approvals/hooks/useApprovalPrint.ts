import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { listHaccpAttachments } from '../../../../services/documents/haccpAttachmentService';

type PrintJob = { attachmentNames: string[]; printedAt: string };

// 결재문서 출력. 클릭 시점의 첨부 목록과 출력 일시를 출력뷰에 반영한 뒤 브라우저 인쇄를 연다
export function useApprovalPrint(params: { tenantCode: string; approvalId: string }) {
  const { tenantCode, approvalId } = params;
  const [job, setJob] = useState<PrintJob | null>(null);
  const [preparing, setPreparing] = useState(false);

  useEffect(() => {
    if (job) {
      window.print();
    }
  }, [job]);

  const print = async () => {
    setPreparing(true);
    let attachmentNames: string[] = [];
    try {
      const { items } = await listHaccpAttachments({ tenantCode, approvalId });
      attachmentNames = items
        .map((item) => (item.fileName ?? item.originalFileName ?? '').trim())
        .filter(Boolean);
    } catch {
      // ponytail: 첨부 목록을 못 읽으면 첨부 없이 출력. 첨부 누락이 문제되면 오류 안내 후 중단으로 변경
      attachmentNames = [];
    }
    setPreparing(false);
    setJob({ attachmentNames, printedAt: dayjs().format('YYYY-MM-DD HH:mm') });
  };

  return {
    print,
    preparing,
    attachmentNames: job?.attachmentNames ?? [],
    printedAt: job?.printedAt ?? '',
  };
}