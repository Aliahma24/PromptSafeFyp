import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { env } from '@/core/config/env';

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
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

  // Validate stored token against live backend once on mount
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
    async (fullName: string, email: string, password: string) => {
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
        return;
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
      persist(data.user as AuthUser, data.token as string);
    },
    [persist],
  );

  const login = useCallback(
    async (email: string, password: string) => {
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
        return;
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
