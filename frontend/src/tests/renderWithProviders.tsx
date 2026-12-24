import { render } from '@testing-library/react';
import { AppProviders } from '@/app/AppProviders';
import type { AuthUser } from '@/features/auth/AuthContext';
import type { ReactNode } from 'react';

const TEST_USER: AuthUser = {
  id: 1,
  full_name: 'Test Lead',
  email: 'lead@promptsafe.test',
  role: 'Developer',
  created_at: '2026-12-24T00:00:00Z',
};

export const renderWithProviders = (ui: ReactNode, options?: { authenticated?: boolean }) => {
  const authed = options?.authenticated ?? true;
  return render(<AppProviders initialUser={authed ? TEST_USER : null}>{ui}</AppProviders>);
};
