import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useToast } from '@/shared/hooks/useToast';
import { PromptSafeLogoMark } from '@/app/layout/AppLayout';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export function AuthPage({ mode }: AuthPageProps) {
  const { login, register, isAuthenticated } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rawNext = params.get('next') || '/';
  const nextPath = rawNext.startsWith('/') ? rawNext : '/';

  if (isAuthenticated) {
    return <Navigate to={nextPath} replace />;
  }

  const isSignup = mode === 'signup';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isSignup) {
        await register(fullName, email, password);
        show('Account created! Welcome to PromptSafe.');
      } else {
        await login(email, password);
        show('Signed in successfully.');
      }
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white border border-midnightBorder shadow-xl p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-midnightPanel border border-midnightBorder mx-auto">
            <PromptSafeLogoMark className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-medium tracking-[-0.025em] text-[#111318]">
            {isSignup ? 'Create your account' : 'Sign in to PromptSafe'}
          </h1>
          <p className="text-xs sm:text-sm text-iceMuted">
            {isSignup
              ? 'Access the Command Simulator, Remote MCP setup, Approvals, Rollbacks, and Audit Log.'
              : 'Continue to your PromptSafe safety dashboard and MCP workspace.'}
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {isSignup && (
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="block text-xs font-medium text-iceText">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ali Ahmad"
                className="w-full px-4 py-2.5 rounded-xl bg-midnightPanel border border-midnightBorder text-sm text-[#111318] placeholder:text-iceMuted focus:outline-none focus:ring-2 focus:ring-[#111318]/15 focus:border-[#111318]"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-medium text-iceText">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-2.5 rounded-xl bg-midnightPanel border border-midnightBorder text-sm text-[#111318] placeholder:text-iceMuted focus:outline-none focus:ring-2 focus:ring-[#111318]/15 focus:border-[#111318]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-medium text-iceText">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={isSignup ? 6 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? 'Minimum 6 characters' : 'Enter your password'}
              className="w-full px-4 py-2.5 rounded-xl bg-midnightPanel border border-midnightBorder text-sm text-[#111318] placeholder:text-iceMuted focus:outline-none focus:ring-2 focus:ring-[#111318]/15 focus:border-[#111318]"
            />
          </div>

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full btn-solid py-3 text-sm font-medium disabled:opacity-60"
          >
            {submitting
              ? isSignup
                ? 'Creating account...'
                : 'Signing in...'
              : isSignup
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        <div className="text-center text-xs text-iceMuted pt-1 border-t border-midnightBorder">
          {isSignup ? (
            <>
              Already have an account?{' '}
              <Link
                to={`/login${nextPath !== '/' ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
                className="font-semibold text-[#111318] hover:text-iceCyan"
              >
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to PromptSafe?{' '}
              <Link
                to={`/signup${nextPath !== '/' ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
                className="font-semibold text-[#111318] hover:text-iceCyan"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
