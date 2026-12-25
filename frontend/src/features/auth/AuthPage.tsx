import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useToast } from '@/shared/hooks/useToast';
import { PromptSafeLogoMark } from '@/app/layout/AppLayout';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export function AuthPage({ mode }: AuthPageProps) {
  const {
    login,
    register,
    verifyOtp,
    resendOtp,
    requestPasswordReset,
    resetPassword,
    isAuthenticated,
  } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpStep, setOtpStep] = useState<{ email: string; purpose: 'login' | 'signup' } | null>(null);
  const [resetStage, setResetStage] = useState<'none' | 'request' | 'verify'>('none');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
      if (result.otpRequired && result.email && (result.purpose === 'login' || result.purpose === 'signup')) {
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

  const onRequestReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const msg = await requestPasswordReset(email);
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setCooldown(30);
      setResetStage('verify');
      show(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const onConfirmReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email, otpCode, newPassword);
      show('Password updated! Signed in successfully.');
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const onResend = async () => {
    if (cooldown > 0) return;
    const targetEmail = otpStep ? otpStep.email : email.trim().toLowerCase();
    const purpose = otpStep ? otpStep.purpose : 'reset';
    setError(null);
    try {
      const msg = await resendOtp(targetEmail, purpose);
      setCooldown(30);
      show(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend OTP.');
    }
  };

  const heading = otpStep
    ? 'Verify your email'
    : resetStage === 'request'
      ? 'Reset your password'
      : resetStage === 'verify'
        ? 'Enter OTP & new password'
        : isSignup
          ? 'Create your account'
          : 'Sign in to PromptSafe';

  const noticeBanner = error ? (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 px-4 py-3 rounded-2xl bg-[#111318] border border-[#232730] text-white text-xs leading-relaxed shadow-sm"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="w-5 h-5 rounded-full bg-white/15 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
          !
        </span>
        <span className="text-white/90 break-words">{error}</span>
      </div>
      <button
        type="button"
        onClick={() => setError(null)}
        aria-label="Dismiss message"
        className="text-white/55 hover:text-white text-sm leading-none shrink-0 px-0.5"
      >
        &times;
      </button>
    </div>
  ) : null;

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-14 sm:py-16">
      <div className="w-full max-w-md rounded-3xl bg-white border border-midnightBorder shadow-xl p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center w-14 h-12 rounded-2xl bg-midnightPanel border border-midnightBorder mx-auto px-2">
            <PromptSafeLogoMark className="h-7 w-auto text-[#111318]" />
          </div>
          <h1 className="text-2xl font-medium tracking-[-0.025em] text-[#111318]">{heading}</h1>
          <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">
            {otpStep ? (
              <>
                Enter the 6-digit OTP sent to{' '}
                <strong className="text-[#111318]">{otpStep.email}</strong>.
              </>
            ) : resetStage === 'request' ? (
              'Enter your registered email address and we will send a 6-digit OTP to reset your password.'
            ) : resetStage === 'verify' ? (
              <>
                Enter the 6-digit OTP sent to{' '}
                <strong className="text-[#111318]">{email.trim().toLowerCase()}</strong> and set a
                new password.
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

            {noticeBanner}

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
        ) : resetStage === 'request' ? (
          <form onSubmit={onRequestReset} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reset-email" className="block text-xs font-medium text-iceText">
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-4 py-2.5 rounded-xl bg-midnightPanel border border-midnightBorder text-sm text-[#111318] placeholder:text-iceMuted focus:outline-none focus:ring-2 focus:ring-[#111318]/15 focus:border-[#111318]"
              />
            </div>

            {noticeBanner}

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-solid py-3 text-sm font-medium disabled:opacity-60"
            >
              {submitting ? 'Sending OTP...' : 'Send Reset OTP'}
            </button>

            <div className="text-center text-xs text-iceMuted pt-1 border-t border-midnightBorder">
              <button
                type="button"
                onClick={() => {
                  setResetStage('none');
                  setError(null);
                }}
                className="font-semibold text-[#111318] hover:underline"
              >
                &larr; Back to sign in
              </button>
            </div>
          </form>
        ) : resetStage === 'verify' ? (
          <form onSubmit={onConfirmReset} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reset-otp" className="block text-xs font-medium text-iceText">
                6-digit verification code
              </label>
              <input
                id="reset-otp"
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

            <div className="space-y-1.5">
              <label htmlFor="reset-new-pw" className="block text-xs font-medium text-iceText">
                New password
              </label>
              <input
                id="reset-new-pw"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-4 py-2.5 rounded-xl bg-midnightPanel border border-midnightBorder text-sm text-[#111318] placeholder:text-iceMuted focus:outline-none focus:ring-2 focus:ring-[#111318]/15 focus:border-[#111318]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reset-confirm-pw" className="block text-xs font-medium text-iceText">
                Confirm new password
              </label>
              <input
                id="reset-confirm-pw"
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="w-full px-4 py-2.5 rounded-xl bg-midnightPanel border border-midnightBorder text-sm text-[#111318] placeholder:text-iceMuted focus:outline-none focus:ring-2 focus:ring-[#111318]/15 focus:border-[#111318]"
              />
            </div>

            {noticeBanner}

            <button
              type="submit"
              disabled={submitting || otpCode.length !== 6}
              className="w-full btn-solid py-3 text-sm font-medium disabled:opacity-60"
            >
              {submitting ? 'Updating password...' : 'Reset Password & Sign In'}
            </button>

            <div className="flex items-center justify-between text-xs text-iceMuted pt-1">
              <button
                type="button"
                onClick={() => {
                  setResetStage('request');
                  setError(null);
                }}
                className="hover:text-[#111318] font-medium"
              >
                &larr; Change email
              </button>
              <button
                type="button"
                onClick={() => void onResend()}
                disabled={cooldown > 0}
                className="font-semibold text-[#111318] hover:underline disabled:text-iceMuted disabled:cursor-not-allowed"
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
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="auth-password" className="block text-xs font-medium text-iceText">
                    Password
                  </label>
                  {!isSignup && (
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setResetStage('request');
                      }}
                      className="text-xs font-medium text-[#4A505C] hover:text-[#111318] transition-colors"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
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

              {noticeBanner}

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
