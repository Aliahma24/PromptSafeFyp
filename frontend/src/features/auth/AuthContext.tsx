import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { env } from '@/core/config/env';

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
}

export type OtpPurpose = 'login' | 'signup' | 'reset';

export interface AuthActionResult {
  otpRequired: boolean;
  email?: string;
  purpose?: OtpPurpose;
  message?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthActionResult>;
  register: (fullName: string, email: string, password: string) => Promise<AuthActionResult>;
  verifyOtp: (email: string, purpose: 'login' | 'signup', code: string) => Promise<void>;
  resendOtp: (email: string, purpose: OtpPurpose) => Promise<string>;
  requestPasswordReset: (email: string) => Promise<string>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<void>;
  logout: () => void;
}

const TOKEN_KEY = 'promptsafe_auth_token';
const USER_KEY = 'promptsafe_auth_user';
const MOCK_USERS_KEY = 'promptsafe_mock_users';

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser?: AuthUser | null;
}) {
  const [user, setUser] = useState<AuthUser | null>(() =>
    initialUser !== undefined ? initialUser : readStoredUser(),
  );
  const [token, setToken] = useState<string | null>(() =>
    initialUser !== undefined ? (initialUser ? 'test-token' : null) : localStorage.getItem(TOKEN_KEY),
  );
  const [loading, setLoading] = useState(false);

  const persist = useCallback((nextUser: AuthUser, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }, []);

  useEffect(() => {
    if (initialUser !== undefined || env.useMocks || !token) return;
    let active = true;
    setLoading(true);
    const base = env.apiBaseUrl.replace(/\/+$/, '');
    void fetch(`${base}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          logout();
          return;
        }
        const verified = (await res.json()) as AuthUser;
        setUser(verified);
        localStorage.setItem(USER_KEY, JSON.stringify(verified));
      })
      .catch(() => {
        /* keep cached session if offline temporarily */
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialUser, token, logout]);

  const register = useCallback(
    async (fullName: string, email: string, password: string): Promise<AuthActionResult> => {
      const cleanName = fullName.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (cleanName.length < 2) {
        throw new Error('Please enter your full name.');
      }
      if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
        throw new Error('Please enter a valid email address.');
      }
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      if (env.useMocks) {
        const list = JSON.parse(localStorage.getItem(MOCK_USERS_KEY) || '[]') as Array<
          AuthUser & { password: string }
        >;
        if (list.some((u) => u.email === cleanEmail)) {
          throw new Error('An account with this email already exists.');
        }
        const created: AuthUser & { password: string } = {
          id: Date.now(),
          full_name: cleanName,
          email: cleanEmail,
          role: 'Developer',
          created_at: new Date().toISOString(),
          password,
        };
        localStorage.setItem(MOCK_USERS_KEY, JSON.stringify([...list, created]));
        const { password: _pw, ...safeUser } = created;
        persist(safeUser, `mock-${created.id}`);
        return { otpRequired: false };
      }

      const base = env.apiBaseUrl.replace(/\/+$/, '');
      const res = await fetch(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: cleanName, email: cleanEmail, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || 'Could not create account.');
      }
      if (data.otp_required) {
        return {
          otpRequired: true,
          email: data.email || cleanEmail,
          purpose: 'signup',
          message: data.message,
        };
      }
      persist(data.user as AuthUser, data.token as string);
      return { otpRequired: false };
    },
    [persist],
  );

  const login = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        throw new Error('Please enter both email and password.');
      }

      if (env.useMocks) {
        const list = JSON.parse(localStorage.getItem(MOCK_USERS_KEY) || '[]') as Array<
          AuthUser & { password: string }
        >;
        const match = list.find((u) => u.email === cleanEmail && u.password === password);
        if (!match) {
          throw new Error('Invalid email or password.');
        }
        const { password: _pw, ...safeUser } = match;
        persist(safeUser, `mock-${match.id}`);
        return { otpRequired: false };
      }

      const base = env.apiBaseUrl.replace(/\/+$/, '');
      const res = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || 'Invalid email or password.');
      }
      if (data.otp_required) {
        return {
          otpRequired: true,
          email: data.email || cleanEmail,
          purpose: 'login',
          message: data.message,
        };
      }
      persist(data.user as AuthUser, data.token as string);
      return { otpRequired: false };
    },
    [persist],
  );

  const verifyOtp = useCallback(
    async (email: string, purpose: 'login' | 'signup', code: string) => {
      const cleanCode = code.trim();
      if (!/^\d{6}$/.test(cleanCode)) {
        throw new Error('Please enter the 6-digit OTP code.');
      }
      const base = env.apiBaseUrl.replace(/\/+$/, '');
      const res = await fetch(`${base}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), purpose, code: cleanCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || 'Invalid or expired OTP code.');
      }
      persist(data.user as AuthUser, data.token as string);
    },
    [persist],
  );

  const resendOtp = useCallback(async (email: string, purpose: OtpPurpose) => {
    const base = env.apiBaseUrl.replace(/\/+$/, '');
    const res = await fetch(`${base}/api/auth/resend-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), purpose }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.detail || 'Could not resend OTP code.');
    }
    return (data.message as string) || 'A new OTP code has been sent.';
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      throw new Error('Please enter a valid email address.');
    }
    if (env.useMocks) {
      return `Mock reset OTP sent to ${cleanEmail}.`;
    }
    const base = env.apiBaseUrl.replace(/\/+$/, '');
    const res = await fetch(`${base}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail = typeof data?.detail === 'string' ? data.detail : '';
      if (res.status === 404 && (!detail || detail === 'Not Found')) {
        throw new Error('Password reset service is updating. Please try again in a moment.');
      }
      throw new Error(detail || 'Could not send password reset OTP.');
    }
    return (data.message as string) || `Password reset OTP sent to ${cleanEmail}.`;
  }, []);

  const resetPassword = useCallback(
    async (email: string, code: string, newPassword: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanCode = code.trim();
      if (!/^\d{6}$/.test(cleanCode)) {
        throw new Error('Please enter the 6-digit OTP code.');
      }
      if (newPassword.length < 6) {
        throw new Error('New password must be at least 6 characters.');
      }
      if (env.useMocks) {
        const list = JSON.parse(localStorage.getItem(MOCK_USERS_KEY) || '[]') as Array<
          AuthUser & { password: string }
        >;
        const idx = list.findIndex((u) => u.email === cleanEmail);
        if (idx === -1) {
          throw new Error('No account found with this email address.');
        }
        list[idx] = { ...list[idx], password: newPassword };
        localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(list));
        const { password: _pw, ...safeUser } = list[idx];
        persist(safeUser, `mock-${list[idx].id}`);
        return;
      }
      const base = env.apiBaseUrl.replace(/\/+$/, '');
      const res = await fetch(`${base}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, code: cleanCode, new_password: newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || 'Could not reset password.');
      }
      persist(data.user as AuthUser, data.token as string);
    },
    [persist],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        verifyOtp,
        resendOtp,
        requestPasswordReset,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('AuthProvider missing');
  return ctx;
}
