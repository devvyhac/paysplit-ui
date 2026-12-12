import { AnimatePresence, motion } from 'framer-motion';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Lock,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Mail,
  User,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { isAxiosError } from 'axios';
import { fetchUserProfile } from '../api/customer';
import apiClient from '../api/client';
import type { RegisterRequest } from '../api/client';

type AuthMode = 'login' | 'signup' | 'check-email' | 'verify-email' | 'forgot-password' | 'reset-password';

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

const INPUT_CLASS =
  'w-full rounded-xl border border-[#E4E4E4] bg-white pl-10 pr-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#24A0ED] focus:outline-none transition-colors sm:pl-9 sm:pr-3 sm:py-2.5';

const INPUT_PWD_CLASS =
  'w-full rounded-xl border border-[#E4E4E4] bg-white pl-10 pr-11 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#24A0ED] focus:outline-none transition-colors sm:pl-9 sm:pr-10 sm:py-2.5';

const LABEL_CLASS = 'mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs';

const ICON_LEFT_CLASS =
  'pointer-events-none absolute inset-y-0 left-3.5 my-auto h-4 w-4 text-slate-400 sm:left-3';

const EYE_BUTTON_CLASS =
  'absolute inset-y-0 right-1.5 my-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-700 disabled:opacity-50';

const FEATURE_ITEMS = [
  'Priority-ordered fixed & percentage split rules',
  'Dedicated Salary Account',
  'BVN & NIN verified automated disbursements',
];

function getErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError<{ error?: { message?: string } }>(error)) {
    return error.response?.data?.error?.message || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

const PasswordVisibilityIcon: React.FC<{ visible: boolean }> = ({ visible }) => (
  <svg
    aria-hidden="true"
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
    <circle cx="12" cy="12" r="3" />
    {visible && <path d="M3 3l18 18" />}
  </svg>
);

const PasswordPolicyChecklist: React.FC<{ password: string; open: boolean }> = ({ password, open }) => {
  const rules = [
    { id: 'len', label: '8+ characters', met: password.length >= 8 },
    { id: 'upper', label: 'Uppercase letter', met: /[A-Z]/.test(password) },
    { id: 'lower', label: 'Lowercase letter', met: /[a-z]/.test(password) },
    { id: 'num', label: 'Number', met: /\d/.test(password) },
  ];

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="password-policy"
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0, y: -4 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          className="overflow-hidden"
        >
          <div className="mt-2.5 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] px-3 py-2.5">
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {rules.map((rule) => (
                <div
                  key={rule.id}
                  className={`flex items-center gap-1.5 text-[11px] font-medium transition-colors duration-200 ${
                    rule.met ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={rule.met ? 'met' : 'unmet'}
                      initial={{ opacity: 0.45, scale: 0.72 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.45, scale: 0.72 }}
                      transition={IOS_SPRING}
                      className="inline-flex shrink-0 items-center justify-center"
                    >
                      {rule.met ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-slate-300" />
                      )}
                    </motion.span>
                  </AnimatePresence>
                  <span className="truncate">{rule.label}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const AuthPage: React.FC = () => {
  const { setAuth } = useAppState();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const resendInFlight = useRef(false);
  const attemptedVerification = useRef<string | null>(null);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [newPasswordFocused, setNewPasswordFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadAuthenticatedUser = useCallback(async () => {
    setAuth(await fetchUserProfile());
  }, [setAuth]);

  const handleVerifyEmail = useCallback(async (token: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await apiClient.verifyEmail(token);
      if (result.session) {
        await loadAuthenticatedUser();
        navigate('/dashboard', { replace: true, state: { emailVerified: true } });
        return;
      }
      setSuccess('Email verified successfully! You can now sign in.');
      navigate('/auth', { replace: true });
      setMode('login');
    } catch (err) {
      setMode('check-email');
      navigate('/auth', { replace: true });
      setError(getErrorMessage(err, 'Verification failed. The token may be invalid or expired.'));
    } finally {
      setIsLoading(false);
    }
  }, [loadAuthenticatedUser, navigate]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const type = params.get('type');

    if (location.pathname === '/verify-email' || type === 'verify') {
      if (!token) {
        setMode('check-email');
        setError('The verification link is missing its token.');
      } else if (attemptedVerification.current !== token) {
        attemptedVerification.current = token;
        setMode('verify-email');
        void handleVerifyEmail(token);
      }
    } else if (location.pathname === '/reset-password' || type === 'reset') {
      setMode('reset-password');
      setResetToken(token ?? '');
      if (!token) setError('The password reset link is missing its token.');
    } else if (params.get('session') === 'expired') {
      setError('Your session has expired. Please sign in again.');
    }
  }, [location.pathname, location.search, handleVerifyEmail]);

  const clearMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setIsLoading(true);

    try {
      if (mode === 'login') {
        await handleLogin();
      } else if (mode === 'signup') {
        await handleRegister();
      } else if (mode === 'forgot-password') {
        await handleForgotPassword();
      } else if (mode === 'reset-password') {
        await handleResetPassword();
      }
    } catch (err: unknown) {
      if (mode === 'login' && isAxiosError<{ error?: { code?: string } }>(err)
        && err.response?.data?.error?.code === 'EMAIL_NOT_VERIFIED') {
        setEmail(email.trim());
        setPassword('');
        setMode('check-email');
      }
      setError(getErrorMessage(err, 'An unexpected error occurred'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async () => {
    await apiClient.login(email, password);
    await loadAuthenticatedUser();
  };

  const handleRegister = async () => {
    if (password !== signupConfirm) {
      throw new Error('Passwords do not match.');
    }
    const payload: RegisterRequest = {
      first_name: firstName.trim() || 'Ada',
      last_name: lastName.trim() || 'Okafor',
      email: email.trim(),
      password,
      confirm_password: signupConfirm,
    };
    await apiClient.register(payload);
    setMode('check-email');
    setEmail(payload.email);
    setPassword('');
    setSignupConfirm('');
    setPasswordFocused(false);
  };

  const handleVerifyOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    clearMessages();
    setIsLoading(true);
    try {
      const result = await apiClient.verifyEmailOtp(email.trim(), otpCode.trim());
      setOtpCode('');
      if (result.session) {
        await loadAuthenticatedUser();
        navigate('/dashboard', { replace: true, state: { emailVerified: true } });
        return;
      }
      setSuccess('Email verified successfully! You can now sign in.');
      setMode('login');
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Verification failed. The code may be invalid or expired.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async (event: React.FormEvent) => {
    event.preventDefault();
    if (resendInFlight.current) return;
    resendInFlight.current = true;
    clearMessages();
    setIsLoading(true);
    try {
      await apiClient.resendVerification(email.trim());
      setSuccess('If an account needs verification at that address, we’ll send a verification email.');
    } catch (err: unknown) {
      if (isAxiosError(err) && err.response?.status === 429) {
        const seconds = Number(err.response.headers['retry-after']);
        setError(seconds > 0
          ? `Too many requests. Try again in ${seconds} seconds.`
          : 'Too many requests. Wait a moment and try again.');
      } else {
        setError(getErrorMessage(err, 'Failed to resend verification email.'));
      }
    } finally {
      resendInFlight.current = false;
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    await apiClient.forgotPassword(email);
    setSuccess('Password reset email sent! Please check your inbox.');
    setMode('login');
  };

  const handleResetPassword = async () => {
    if (!resetToken) {
      setError('The password reset link is missing its token.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    await apiClient.resetPassword(resetToken, newPassword);
    setSuccess('Password reset successful! You can now sign in with your new password.');
    setMode('login');
    navigate('/auth', { replace: true });
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setNewPasswordFocused(false);
  };

  const renderLoginForm = () => (
    <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
      <div>
        <label htmlFor="auth-login-email" className={LABEL_CLASS}>Email Address *</label>
        <div className="relative">
          <Mail className={ICON_LEFT_CLASS} />
          <input
            id="auth-login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); clearMessages(); }}
            placeholder="you@company.com"
            className={INPUT_CLASS}
            disabled={isLoading}
          />
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="auth-login-password" className="text-[13px] font-medium text-slate-700 sm:text-xs">
            Password *
          </label>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97, opacity: 0.74 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={() => { setMode('forgot-password'); clearMessages(); }}
            className="text-xs font-medium text-[#24A0ED] hover:underline"
            disabled={isLoading}
          >
            Forgot password?
          </motion.button>
        </div>
        <div className="relative">
          <Lock className={ICON_LEFT_CLASS} />
          <input
            id="auth-login-password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); clearMessages(); }}
            placeholder="Enter password"
            className={INPUT_PWD_CLASS}
            disabled={isLoading}
          />
          <motion.button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            whileTap={{ scale: 0.97, opacity: 0.72 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={() => setShowPassword((prev) => !prev)}
            className={EYE_BUTTON_CLASS}
            disabled={isLoading}
          >
            <PasswordVisibilityIcon visible={showPassword} />
          </motion.button>
        </div>
      </div>

      <motion.button
        type="submit"
        disabled={isLoading}
        whileTap={{ scale: 0.97, opacity: 0.78 }}
        transition={IOS_TAP_TRANSITION}
        style={{ willChange: 'transform, opacity' }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Sign In to Dashboard <ArrowRight className="h-4 w-4" /></>}
      </motion.button>
    </form>
  );

  const renderSignupForm = () => {
    const showPolicy = passwordFocused || password.length > 0;
    const showMatchStatus = password.length > 0 && signupConfirm.length > 0;
    const passwordsMatch = password === signupConfirm;

    return (
      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <div>
            <label htmlFor="auth-signup-first" className={LABEL_CLASS}>First Name *</label>
            <div className="relative">
              <User className={ICON_LEFT_CLASS} />
              <input
                id="auth-signup-first"
                type="text"
                required
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => { setFirstName(e.target.value); clearMessages(); }}
                placeholder="Ada"
                className={INPUT_CLASS}
                disabled={isLoading}
              />
            </div>
          </div>
          <div>
            <label htmlFor="auth-signup-last" className={LABEL_CLASS}>Last Name *</label>
            <div className="relative">
              <User className={ICON_LEFT_CLASS} />
              <input
                id="auth-signup-last"
                type="text"
                required
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => { setLastName(e.target.value); clearMessages(); }}
                placeholder="Okafor"
                className={INPUT_CLASS}
                disabled={isLoading}
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="auth-signup-email" className={LABEL_CLASS}>Email Address *</label>
          <div className="relative">
            <Mail className={ICON_LEFT_CLASS} />
            <input
              id="auth-signup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearMessages(); }}
              placeholder="you@company.com"
              className={INPUT_CLASS}
              disabled={isLoading}
            />
          </div>
        </div>

        <div>
          <label htmlFor="auth-signup-password" className={LABEL_CLASS}>Password *</label>
          <div className="relative">
            <Lock className={ICON_LEFT_CLASS} />
            <input
              id="auth-signup-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={password}
              onFocus={() => setPasswordFocused(true)}
              onChange={(e) => { setPassword(e.target.value); clearMessages(); }}
              placeholder="Min 8 chars, upper, lower, number"
              className={INPUT_PWD_CLASS}
              disabled={isLoading}
            />
            <motion.button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              whileTap={{ scale: 0.97, opacity: 0.72 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => setShowPassword((prev) => !prev)}
              className={EYE_BUTTON_CLASS}
              disabled={isLoading}
            >
              <PasswordVisibilityIcon visible={showPassword} />
            </motion.button>
          </div>
          <PasswordPolicyChecklist password={password} open={showPolicy} />
        </div>

        <div>
          <label htmlFor="auth-signup-confirm" className={LABEL_CLASS}>Confirm Password *</label>
          <div className="relative">
            <Lock className={ICON_LEFT_CLASS} />
            <input
              id="auth-signup-confirm"
              type={showPassword ? 'text' : 'password'}
              required
              value={signupConfirm}
              onChange={(e) => { setSignupConfirm(e.target.value); clearMessages(); }}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              className={INPUT_CLASS}
              disabled={isLoading}
            />
          </div>
          <AnimatePresence initial={false}>
            {showMatchStatus && (
              <motion.p
                key={passwordsMatch ? 'match' : 'mismatch'}
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.18, ease: IOS_EASE }}
                className={`mt-1.5 text-[11px] font-medium ${passwordsMatch ? 'text-emerald-600' : 'text-rose-600'}`}
              >
                {passwordsMatch ? 'Passwords match' : 'Passwords do not match.'}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="submit"
          disabled={isLoading}
          whileTap={{ scale: 0.97, opacity: 0.78 }}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Create Account <ArrowRight className="h-4 w-4" /></>}
        </motion.button>

        <div className="pt-0.5 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97, opacity: 0.74 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={() => { setMode('login'); clearMessages(); }}
            className="font-medium text-[#24A0ED] hover:underline"
          >
            Sign In
          </motion.button>
        </div>
      </form>
    );
  };

  const renderVerifyEmailForm = () => (
    <div className="mt-6 flex flex-col items-center rounded-2xl border border-[#E5EEF7] bg-[#F8FBFF] px-4 py-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F4FD] text-[#24A0ED]">
        {isLoading ? (
          <Loader2 className="h-6 w-6 animate-spin text-[#24A0ED]" />
        ) : (
          <Mail className="h-6 w-6 text-[#24A0ED]" />
        )}
      </div>
      <p className="mt-4 text-sm font-semibold text-slate-900">
        {isLoading ? 'Verifying your email…' : 'Email verification'}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Hang tight while we confirm your verification link.
      </p>
      <motion.button
        type="button"
        whileTap={{ scale: 0.97, opacity: 0.74 }}
        transition={IOS_TAP_TRANSITION}
        style={{ willChange: 'transform, opacity' }}
        onClick={() => { clearMessages(); setMode('login'); navigate('/auth', { replace: true }); }}
        className="mt-5 text-xs font-medium text-[#24A0ED] hover:underline disabled:opacity-50"
        disabled={isLoading}
      >
        Back to Sign In
      </motion.button>
    </div>
  );

  const renderForgotPasswordForm = () => (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4 sm:mt-6">
      <div>
        <label htmlFor="auth-forgot-email" className={LABEL_CLASS}>Email Address *</label>
        <div className="relative">
          <Mail className={ICON_LEFT_CLASS} />
          <input
            id="auth-forgot-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); clearMessages(); }}
            placeholder="you@company.com"
            className={INPUT_CLASS}
            disabled={isLoading}
          />
        </div>
      </div>

      <motion.button
        type="submit"
        disabled={isLoading}
        whileTap={{ scale: 0.97, opacity: 0.78 }}
        transition={IOS_TAP_TRANSITION}
        style={{ willChange: 'transform, opacity' }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Send Reset Link <ArrowRight className="h-4 w-4" /></>}
      </motion.button>

      <div className="text-center">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97, opacity: 0.74 }}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          onClick={() => { clearMessages(); setMode('login'); }}
          className="text-xs font-medium text-slate-500 hover:text-slate-800"
          disabled={isLoading}
        >
          ← Back to Sign In
        </motion.button>
      </div>
    </form>
  );

  const renderResetPasswordForm = () => {
    const showPolicy = newPasswordFocused || newPassword.length > 0;
    const showMatchStatus = newPassword.length > 0 && confirmPassword.length > 0;
    const passwordsMatch = newPassword === confirmPassword;

    return (
      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
        <div>
          <label htmlFor="auth-reset-new" className={LABEL_CLASS}>New Password *</label>
          <div className="relative">
            <Lock className={ICON_LEFT_CLASS} />
            <input
              id="auth-reset-new"
              type={showNewPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={newPassword}
              onFocus={() => setNewPasswordFocused(true)}
              onChange={(e) => { setNewPassword(e.target.value); clearMessages(); }}
              placeholder="Enter new password (min 8 chars)"
              className={INPUT_PWD_CLASS}
              disabled={isLoading}
            />
            <motion.button
              type="button"
              aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              whileTap={{ scale: 0.97, opacity: 0.72 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => setShowNewPassword((prev) => !prev)}
              className={EYE_BUTTON_CLASS}
              disabled={isLoading}
            >
              <PasswordVisibilityIcon visible={showNewPassword} />
            </motion.button>
          </div>
          <PasswordPolicyChecklist password={newPassword} open={showPolicy} />
        </div>

        <div>
          <label htmlFor="auth-reset-confirm" className={LABEL_CLASS}>Confirm New Password *</label>
          <div className="relative">
            <Lock className={ICON_LEFT_CLASS} />
            <input
              id="auth-reset-confirm"
              type={showNewPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); clearMessages(); }}
              placeholder="Confirm new password"
              className={INPUT_CLASS}
              disabled={isLoading}
            />
          </div>
          <AnimatePresence initial={false}>
            {showMatchStatus && (
              <motion.p
                key={passwordsMatch ? 'match' : 'mismatch'}
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.18, ease: IOS_EASE }}
                className={`mt-1.5 text-[11px] font-medium ${passwordsMatch ? 'text-emerald-600' : 'text-rose-600'}`}
              >
                {passwordsMatch ? 'Passwords match' : 'Passwords do not match.'}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="submit"
          disabled={isLoading}
          whileTap={{ scale: 0.97, opacity: 0.78 }}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Reset Password <ArrowRight className="h-4 w-4" /></>}
        </motion.button>
      </form>
    );
  };

  const renderCheckEmailForm = () => (
    <div className="mt-5 space-y-4 sm:mt-6">
      <form onSubmit={handleVerifyOtp} className="space-y-3.5">
        <div>
          <label htmlFor="auth-otp-email" className={LABEL_CLASS}>Email Address</label>
          <div className="relative">
            <Mail className={ICON_LEFT_CLASS} />
            <input
              id="auth-otp-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => { setEmail(event.target.value); clearMessages(); }}
              disabled={isLoading}
              required
              placeholder="you@company.com"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="auth-otp-code" className="text-[13px] font-medium text-slate-700 sm:text-xs">
              6-Digit Verification Code
            </label>
            <span className="text-[11px] font-medium tabular-nums text-slate-400">
              {otpCode.length}/6
            </span>
          </div>
          <input
            id="auth-otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            value={otpCode}
            onChange={(event) => { setOtpCode(event.target.value.replace(/\D/g, '').slice(0, 6)); clearMessages(); }}
            disabled={isLoading}
            required
            placeholder="123456"
            className="w-full rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-3 text-center font-mono text-lg font-semibold tracking-[0.45em] text-slate-900 placeholder:text-slate-300 focus:border-[#24A0ED] focus:outline-none tabular-nums transition-colors"
          />
        </div>

        <motion.button
          type="submit"
          disabled={isLoading || otpCode.length !== 6}
          whileTap={{ scale: 0.97, opacity: 0.78 }}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Verifying…
            </>
          ) : (
            <>
              Verify with Code <ArrowRight className="h-4 w-4" />
            </>
          )}
        </motion.button>
      </form>

      <form
        onSubmit={handleResendVerification}
        className="rounded-2xl border border-[#E5EEF7] bg-[#F8FBFF] p-3.5 space-y-2.5"
      >
        <p className="text-xs leading-relaxed text-slate-600">
          Didn&apos;t receive the link or code? We can send a fresh one to{' '}
          <span className="font-semibold text-slate-800 break-all">{email.trim() || 'your email'}</span>.
        </p>
        <motion.button
          type="submit"
          disabled={isLoading || !email.trim()}
          whileTap={{ scale: 0.97, opacity: 0.74 }}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBE6FC] bg-white py-2.5 text-xs font-semibold text-[#24A0ED] transition-colors hover:bg-[#F4F9FF] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? 'Sending…' : 'Resend Verification Link & Code'}
        </motion.button>
      </form>

      <div className="text-center">
        <motion.button
          type="button"
          disabled={isLoading}
          whileTap={{ scale: 0.97, opacity: 0.74 }}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          onClick={() => {
            clearMessages();
            setMode('login');
            navigate('/auth', { replace: true });
          }}
          className="text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          ← Back to Sign In
        </motion.button>
      </div>
    </div>
  );

  const heading =
    mode === 'login' ? 'Welcome back to Paysplit'
      : mode === 'signup' ? 'Create your Paysplit account'
        : mode === 'check-email' ? 'Check your email'
          : mode === 'verify-email' ? 'Verifying Email'
            : mode === 'forgot-password' ? 'Reset Your Password'
              : 'Set New Password';

  const subheading =
    mode === 'login' ? 'Sign in to manage wallets, split rules, and salary inflows.'
      : mode === 'signup' ? 'New accounts start unverified so you can test the full KYC onboarding flow.'
        : mode === 'check-email' ? 'Verify your email with the link or 6-digit code we sent you.'
          : mode === 'verify-email' ? "We're verifying your email address. This will only take a moment."
            : mode === 'forgot-password' ? 'Enter your email to receive a password reset link.'
              : 'Your new password must be at least 8 characters with upper, lower, and number.';

  const showModePill = mode === 'login' || mode === 'signup';

  return (
    <div className="min-h-screen bg-[#FBFDFF] px-3.5 py-5 flex flex-col items-center justify-center sm:px-6 sm:py-8 lg:py-10">
      <div className="grid w-full max-w-full overflow-hidden rounded-3xl border border-[#E4E4E4] bg-white shadow-card sm:max-w-[600px] lg:max-w-4xl lg:grid-cols-12">
        {/* Left / Top Ice-Blue Brand & Value Prop Panel */}
        <div className="ice-card flex flex-col justify-between px-4 py-4 border-b border-[#E4E4E4] sm:px-6 sm:py-5 lg:col-span-5 lg:p-8 lg:border-b-0 lg:border-r">
          <div>
            <div className="flex items-center gap-2 sm:gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#24A0ED] text-white shadow-sm sm:h-9 sm:w-9 sm:rounded-xl">
                <img
                  src="/logo.png"
                  alt=""
                  aria-hidden="true"
                  className="h-5 w-5 object-contain sm:h-[22px] sm:w-[22px]"
                />
              </div>
              <span className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">Paysplit</span>
            </div>

            <h1 className="mt-2.5 text-sm font-semibold tracking-tight text-slate-900 sm:mt-4 sm:text-xl sm:font-bold lg:mt-8 lg:text-2xl">
              Automate every naira on payday.
            </h1>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:mt-1 lg:mt-2.5">
              <span className="sm:hidden">
                Route salary into priority wallets &amp; verified Nigerian bank beneficiaries.
              </span>
              <span className="hidden sm:inline">
                Route your salary into priority savings wallets and Nigerian bank beneficiaries with integer-kobo precision.
              </span>
            </p>

            {/* Feature list: hidden on Mobile (< 640px) so form stays above the fold, 3-col on Tablet, vertical stack on Desktop */}
            <div className="mt-4 hidden sm:grid sm:grid-cols-3 sm:gap-2.5 lg:mt-6 lg:block lg:space-y-3">
              {FEATURE_ITEMS.map((item) => (
                <div key={item} className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-700 lg:gap-2 lg:text-xs">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#24A0ED] lg:h-4 lg:w-4" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Full Double-Entry Ledger Card (Desktop 1024px+ preserved verbatim) */}
          <div className="mt-8 hidden rounded-2xl border border-[#CBE6FC] bg-white p-4 lg:block">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-[#24A0ED]" />
              Double-Entry Ledger Protection
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Every split executes atomically in kobo with full receipt &amp; CSV audit trails.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-4 sm:p-7 lg:col-span-7 lg:p-8">
          {/* Gliding Mode Switcher */}
          <div className="mb-5 grid w-full grid-cols-2 rounded-xl border border-[#E4E4E4] bg-slate-50 p-1 sm:mb-6 sm:inline-grid sm:w-auto">
            {([
              { id: 'login' as const, label: 'Sign In' },
              { id: 'signup' as const, label: 'Create Account' },
            ]).map((tab) => {
              const active = mode === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  whileTap={{ scale: 0.97, opacity: 0.76 }}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  onClick={() => {
                    if (tab.id === 'signup') {
                      setMode('signup');
                      setEmail('');
                      setPassword('');
                      setPasswordFocused(false);
                    } else {
                      setMode('login');
                    }
                    clearMessages();
                  }}
                  className={`relative rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:py-1.5 ${
                    active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                  }`}
                  disabled={isLoading}
                >
                  {showModePill && active && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={IOS_SPRING}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
            >
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                {heading}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {subheading}
              </p>

              <AnimatePresence initial={false}>
                {error && (
                  <motion.div
                    key="auth-error"
                    role="alert"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: IOS_EASE }}
                    className="mt-3.5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 sm:mt-4"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <p className="text-xs leading-relaxed text-rose-700">{error}</p>
                  </motion.div>
                )}

                {success && (
                  <motion.div
                    key="auth-success"
                    role="status"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: IOS_EASE }}
                    className="mt-3.5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 sm:mt-4"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <p className="text-xs leading-relaxed text-emerald-800">{success}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {mode === 'login' && renderLoginForm()}
              {mode === 'signup' && renderSignupForm()}
              {mode === 'verify-email' && renderVerifyEmailForm()}
              {mode === 'forgot-password' && renderForgotPasswordForm()}
              {mode === 'reset-password' && renderResetPasswordForm()}
              {mode === 'check-email' && renderCheckEmailForm()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Compact Mobile Trust Footer (< 640px) */}
      <div className="mt-4 flex items-center justify-center gap-1.5 px-2 text-center text-[11px] text-slate-500 sm:hidden">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#24A0ED]" />
        <span>Atomic kobo ledger · BVN &amp; NIN verified disbursements</span>
      </div>
    </div>
  );
};
