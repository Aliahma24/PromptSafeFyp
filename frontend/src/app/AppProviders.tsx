import { useState, useCallback, type ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppSessionProvider } from './session/AppSessionProvider';
import { AuthProvider, type AuthUser } from '@/features/auth/AuthContext';
import { ToastContext, type Toast } from '@/shared/hooks/useToast';

export function AppProviders({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser?: AuthUser | null;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const remove = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const show = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, message, actionLabel, onAction }]);
      setTimeout(() => {
        setToasts((t) => t.map((item) => (item.id === id ? { ...item, exiting: true } : item)));
        setTimeout(() => remove(id), 250);
      }, 3750);
    },
    [remove],
  );
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider initialUser={initialUser}>
        <AppSessionProvider>
          <ToastContext.Provider value={{ toasts, show, remove }}>{children}</ToastContext.Provider>
        </AppSessionProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
