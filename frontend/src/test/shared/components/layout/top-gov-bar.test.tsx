import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TopGovBar } from '../../../../shared/components/layout/TopGovBar.tsx';
import { useAuthStore } from '../../../../shared/store/authStore.ts';
import { getStoredThemeMode } from '../../../../shared/theme/themePreference.ts';

describe('TopGovBar', () => {
  it('stores dark theme preference for current user', async () => {
    window.localStorage.clear();

    act(() => {
      useAuthStore.setState({
        isAuthenticated: true,
        tenantCode: 'TENANT-A',
        userId: 'tenant_admin',
        role: 'TENANT_ADMIN',
        onboardingRequired: false,
        onboardingStatus: 'COMPLETED',
      });
    });

    render(
      <MemoryRouter>
        <TopGovBar />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '테마' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: '다크 테마' }));

    expect(getStoredThemeMode('tenant_admin')).toBe('dark');
  });

  it('opens the account menu for authenticated users and shows account actions', async () => {
    act(() => {
      useAuthStore.setState({
        isAuthenticated: true,
        tenantCode: 'TENANT-A',
        userId: 'tenant_admin',
        displayName: '김기형',
        role: 'TENANT_ADMIN',
        onboardingRequired: false,
        onboardingStatus: 'COMPLETED',
      });
    });

    render(
      <MemoryRouter initialEntries={['/documents']}>
        <Routes>
          <Route
            path="/documents"
            element={
              <>
                <TopGovBar />
                <div>documents-page</div>
              </>
            }
          />
          <Route path="/account/my-page" element={<div>my-page</div>} />
          <Route path="/login" element={<div>login-page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    const accountButton = screen.getByRole('button', { name: /사용자 메뉴/ });
    fireEvent.click(accountButton);

    expect(
      await screen.findByRole('menuitem', { name: '내 정보 관리' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: '보안 설정' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: '로그아웃' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('menuitem', { name: '내 정보 관리' }));

    expect(await screen.findByText('my-page')).toBeInTheDocument();
  });

  it('opens the user manual in a new tab', () => {
    act(() => {
      useAuthStore.setState({
        isAuthenticated: true,
        tenantCode: 'TENANT-A',
        userId: 'tenant_user',
        role: 'TENANT_USER',
        onboardingRequired: false,
        onboardingStatus: 'COMPLETED',
      });
    });

    render(
        <MemoryRouter>
          <TopGovBar />
        </MemoryRouter>,
    );

    const manualLink = screen.getByRole('link', { name: '매뉴얼' });
    expect(manualLink).toHaveAttribute('href', '/manual/index.html');
    expect(manualLink).toHaveAttribute('target', '_blank');
    expect(manualLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders the platform logo linking to home', () => {
    act(() => {
      useAuthStore.setState({
        isAuthenticated: true,
        tenantCode: 'TENANT-A',
        userId: 'tenant_user',
        role: 'TENANT_USER',
        onboardingRequired: false,
        onboardingStatus: 'COMPLETED',
      });
    });

    render(
        <MemoryRouter>
          <TopGovBar />
        </MemoryRouter>,
    );

    const logo = screen.getByRole('img', { name: 'FoodLink' });
    expect(logo).toHaveAttribute('src', '/f1foodlink_wh.png');
    expect(logo.closest('a')).toHaveAttribute('href', '/');
  });

  it('labels the nav button by the desktop menu state', () => {
    act(() => {
      useAuthStore.setState({
        isAuthenticated: true,
        tenantCode: 'TENANT-A',
        userId: 'tenant_user',
        role: 'TENANT_USER',
        onboardingRequired: false,
        onboardingStatus: 'COMPLETED',
      });
    });

    const onToggleNav = vi.fn();
    const { rerender } = render(
      <MemoryRouter>
        <TopGovBar onToggleNav={onToggleNav} navOpen />
      </MemoryRouter>,
    );

    const hideButton = screen.getByRole('button', { name: '메뉴 숨기기' });
    expect(hideButton).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(hideButton);
    expect(onToggleNav).toHaveBeenCalledTimes(1);

    rerender(
      <MemoryRouter>
        <TopGovBar onToggleNav={onToggleNav} navOpen={false} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: '메뉴 보이기' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    rerender(
      <MemoryRouter>
        <TopGovBar onToggleNav={onToggleNav} />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('button', { name: '메뉴 열기' }),
    ).not.toHaveAttribute('aria-expanded');
  });
});
