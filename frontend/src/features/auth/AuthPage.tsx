import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useToast } from '@/shared/hooks/useToast';
import { PromptSafeLogoMark } from '@/app/layout/AppLayout';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export function AuthPage({ mode }: AuthPageProps) {
  const { login, register, verifyOtp, resendOtp, isAuthenticated } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpStep, setOtpStep] = useState<{ email: string; purpose: 'login' | 'signup' } | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rawNext = params.get('next') || '/';
  const nextPath = rawNext.startsWith('/') ? rawNext : '/';

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  if (isAuthenticated) {
    return <Navigate to={nextPath} replace />;
  }

  const isSignup = mode === 'signup';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = isSignup
        ? await register(fullName, email, password)
        : await login(email, password);
      if (result.otpRequired && result.email && result.purpose) {
        setOtpStep({ email: result.email, purpose: result.purpose });
        setOtpCode('');
        setCooldown(30);
        show(result.message || `OTP sent to ${result.email}.`);
        return;
      }
      show(isSignup ? 'Account created! Welcome to PromptSafe.' : 'Signed in successfully.');
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const onVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!otpStep) return;
    setError(null);
    setSubmitting(true);
    try {
      await verifyOtp(otpStep.email, otpStep.purpose, otpCode);
      show(
        otpStep.purpose === 'signup'
          ? 'Email verified! Welcome to PromptSafe.'
          : 'Verified! Signed in successfully.',
      );
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const onResend = async () => {
    if (!otpStep || cooldown > 0) return;
    setError(null);
    try {
      const msg = await resendOtp(otpStep.email, otpStep.purpose);
      setCooldown(30);
      show(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend OTP.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-14 sm:py-16">
      <div className="w-full max-w-md rounded-3xl bg-white border border-midnightBorder shadow-xl p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center w-14 h-12 rounded-2xl bg-midnightPanel border border-midnightBorder mx-auto px-2">
            <PromptSafeLogoMark className="h-7 w-auto text-[#111318]" />
          </div>
          <h1 className="text-2xl font-medium tracking-[-0.025em] text-[#111318]">
            {otpStep
              ? 'Verify your email'
              : isSignup
                ? 'Create your account'
                : 'Sign in to PromptSafe'}
          </h1>
          <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">
            {otpStep ? (
              <>
                Enter the 6-digit OTP sent to{' '}
                <strong className="text-[#111318]">{otpStep.email}</strong>.
              </>
            ) : isSignup ? (
              'Access the Command Simulator, Remote MCP setup, Approvals, Rollbacks, and Audit Log.'
            ) : (
              'Continue to your PromptSafe safety dashboard and MCP workspace.'
            )}
          </p>
        </div>

        {otpStep ? (
          <form onSubmit={onVerifyOtp} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="auth-otp" className="block text-xs font-medium text-iceText">
                6-digit verification code
              </label>
              <input
                id="auth-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full px-4 py-3 rounded-xl bg-midnightPanel border border-midnightBorder text-center font-mono text-2xl tracking-[0.45em] text-[#111318] placeholder:text-iceMuted/50 focus:outline-none focus:ring-2 focus:ring-[#111318]/15 focus:border-[#111318]"
              />
            </div>

            {error && (
              <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || otpCode.length !== 6}
              className="w-full btn-solid py-3 text-sm font-medium disabled:opacity-60"
            >
              {submitting ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <div className="flex items-center justify-between text-xs text-iceMuted pt-1">
              <button
                type="button"
                onClick={() => {
                  setOtpStep(null);
                  setError(null);
                }}
                className="hover:text-[#111318] font-medium"
              >
                &larr; Back
              </button>
              <button
                type="button"
                onClick={() => void onResend()}
                disabled={cooldown > 0}
                className="font-semibold text-[#111318] hover:text-iceCyan disabled:text-iceMuted disabled:cursor-not-allowed"
              >
                {cooldown > 0 ? `Resend OTP (${cooldown}s)` : 'Resend OTP'}
              </button>
            </div>
          </form>
        ) : (
          <>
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
                    placeholder="Enter your full name"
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
                  placeholder="Enter your email address"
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
                    ? 'Sending code...'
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
          </>
        )}
      </div>
    </div>
  );
}
