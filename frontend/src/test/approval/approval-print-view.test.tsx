// 출력뷰가 표제부, 결재란, 본문, 첨부 목록, 출력 정보를 그리는지 확인한다
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApprovalPrintView } from '../../pages/documents/approvals/components/ApprovalPrintView';
import type { SignerLineItem } from '../../pages/documents/approvals/utils/approvalSignerLine';

const signers: SignerLineItem[] = [
    { role: 'drafter', roleLabel: '기안', name: '김기안', statusLabel: '작성', imageSrc: '/sign.png', fallbackImageSrc: '/project.png' },
    { role: 'reviewer', roleLabel: '검토', name: '-', statusLabel: '대기', imageSrc: null, fallbackImageSrc: '/approve.png' },
    { role: 'approver', roleLabel: '승인', name: '박승인', statusLabel: '승인', imageSrc: '/approve.png', fallbackImageSrc: '/approve.png' },
];

const baseProps = {
    title: '2026-11-30_품질 점검',
    statusLabel: '결재진행중',
    fields: [
        { label: '업무분류', value: '위생관리' },
        { label: '기안번호', value: 'EA-2026-0001' },
    ],
    signers,
    body: <p>본문 점검 내용</p>,
    attachmentNames: ['점검사진.jpg', '성적서.pdf'],
    printedAt: '2026-11-30 14:05',
    printedBy: '최출력',
};

describe('ApprovalPrintView', () => {
    it('제목, 상태, 표제부 항목, 본문을 그린다', () => {
        render(<ApprovalPrintView {...baseProps} />);
        expect(screen.getByText('2026-11-30_품질 점검')).toBeInTheDocument();
        expect(screen.getByText('결재진행중')).toBeInTheDocument();
        expect(screen.getByText('위생관리')).toBeInTheDocument();
        expect(screen.getByText('EA-2026-0001')).toBeInTheDocument();
        expect(screen.getByText('본문 점검 내용')).toBeInTheDocument();
    });

    it('결재란에 역할, 이름, 상태, 도장을 그리고 도장 없는 칸은 비운다', () => {
        render(<ApprovalPrintView {...baseProps} />);
        expect(screen.getByText('김기안')).toBeInTheDocument();
        expect(screen.getByText('박승인')).toBeInTheDocument();
        expect(screen.getByText('대기')).toBeInTheDocument();
        expect(screen.getByAltText('기안 도장')).toHaveAttribute('src', '/sign.png');
        expect(screen.queryByAltText('검토 도장')).toBeNull();
    });

    it('결재 미적용 문서는 결재란이 없다', () => {
        render(<ApprovalPrintView {...baseProps} signers={undefined} />);
        expect(screen.queryByText('김기안')).toBeNull();
    });

    it('첨부가 있으면 파일명 목록, 없으면 첨부 섹션이 없다', () => {
        const { unmount } = render(<ApprovalPrintView {...baseProps} />);
        expect(screen.getByText('점검사진.jpg')).toBeInTheDocument();
        expect(screen.getByText('성적서.pdf')).toBeInTheDocument();
        unmount();

        render(<ApprovalPrintView {...baseProps} attachmentNames={[]} />);
        expect(screen.queryByText('첨부파일')).toBeNull();
    });

    it('출력 일시와 출력자를 찍는다', () => {
        render(<ApprovalPrintView {...baseProps} />);
        expect(screen.getByText(/2026-11-30 14:05/)).toBeInTheDocument();
        expect(screen.getByText(/최출력/)).toBeInTheDocument();
    });
});