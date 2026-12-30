import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers/AppProviders.tsx';
import { MetalDetectionPage } from '../../../pages/documents/metal-detection/MetalDetectionPage.tsx';
import { useAuthStore } from '../../../shared/store/authStore.ts';

function renderPage() {
    render(
        <AppProviders>
            <MetalDetectionPage />
        </AppProviders>,
    );
}

describe('MetalDetectionPage', () => {
    beforeEach(() => {
        useAuthStore.setState({
            isAuthenticated: true,
            tenantCode: 'TENANT-A',
            userId: 'tenant_admin',
            displayName: '테넌트관리자',
            role: 'TENANT_ADMIN',
            onboardingRequired: false,
            onboardingStatus: 'COMPLETED',
        });
    });

    it('3단 헤더와 첫 번째 검출기의 오늘 기록을 보여준다', async () => {
        renderPage();
        const table = await screen.findByRole('table', { name: '금속검출 기록 목록' });
        expect(within(table).getByText('구분 (검출:O, 불검출:X)')).toBeInTheDocument();
        expect(within(table).getByText('금속검출기 감도 모니터링')).toBeInTheDocument();
        expect(within(table).getByText('금속검출 공정')).toBeInTheDocument();
        expect(await within(table).findByText('14:58:57')).toBeInTheDocument();
        expect(within(table).getByText('총 2건')).toBeInTheDocument();
    });

    it('행을 클릭하면 하단 폼 검출제품명에 품목명이 들어간다', async () => {
        renderPage();
        fireEvent.click(await screen.findByText('14:58:57'));
        expect(screen.getByLabelText('검출제품명')).toHaveValue('참간장소스(인쇄)-메이플푸드');
    });
});
