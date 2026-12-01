import type { HaccpBaseWorkItem } from '../../../../services/documents/haccpBaseWorkService';
import type { UserItem } from '../../../../services/organization/usersService';

export type SignerRole = 'drafter' | 'reviewer' | 'approver';

export type SignerLineItem = {
    role: SignerRole;
    roleLabel: string;
    name: string;
    statusLabel: string;
    // 도장/서명을 찍을 단계가 아니면 null
    imageSrc: string | null;
    fallbackImageSrc: string;
};

const FALLBACK_STAMP_BY_ROLE: Record<SignerRole, string> = {
    drafter: '/project.png',
    reviewer: '/approve.png',
    approver: '/approve.png',
};

const RETURN_STAMP_IMAGE = '/return.png';

type SignerProfile = Pick<UserItem, 'signatureImage' | 'stampImage'>;

function normalizeStatus(value: string | undefined): string {
    return String(value ?? '').trim().toLowerCase();
}

function getStatusLabel(value: string): string {
    if (value === 'approved') return '승인';
    if (value === 'confirmed') return '확인';
    if (value === 'returned') return '반려';
    return '대기';
}

// 결재선 화면(사이드바)과 출력물 결재란이 함께 쓰는 기안/검토/승인 항목 계산
export function buildSignerLine(params: {
    work?: HaccpBaseWorkItem;
    drafterName: string;
    drafterProfile?: SignerProfile;
    reviewerProfile?: SignerProfile;
    approverProfile?: SignerProfile;
}): SignerLineItem[] {
    const { work, drafterName, drafterProfile, reviewerProfile, approverProfile } = params;
    const approvalStatus = normalizeStatus(work?.approvalStatusType);
    const hasSubmitted = approvalStatus.length > 0 && approvalStatus !== 'pre_apply';

    const rows: Array<{
        role: SignerRole;
        roleLabel: string;
        name: string;
        appStatus?: string;
        profile?: SignerProfile;
    }> = [
        { role: 'drafter', roleLabel: '기안', name: drafterName || '-', appStatus: work?.drafterAppStatus, profile: drafterProfile },
        { role: 'reviewer', roleLabel: '검토', name: work?.reviewerName || '-', appStatus: work?.reviewerAppStatus, profile: reviewerProfile },
        { role: 'approver', roleLabel: '승인', name: work?.approverName || '-', appStatus: work?.approverAppStatus, profile: approverProfile },
    ];

    return rows.map(({ role, roleLabel, name, appStatus, profile }) => {
        const status = normalizeStatus(appStatus);
        const showImage =
            role === 'drafter'
                ? hasSubmitted
                : status === 'approved' || status === 'returned' || status === 'confirmed';
        const fallbackImageSrc = FALLBACK_STAMP_BY_ROLE[role];
        const imageSrc = !showImage
            ? null
            : status === 'returned'
              ? RETURN_STAMP_IMAGE
              : profile?.signatureImage?.trim() || profile?.stampImage?.trim() || fallbackImageSrc;

        return {
            role,
            roleLabel,
            name,
            statusLabel: role === 'drafter' && status === 'approved' ? '작성' : getStatusLabel(status),
            imageSrc,
            fallbackImageSrc,
        };
    });
}