import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, AlertCircle, Loader2, Mail, User, Eye, EyeOff } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { isAxiosError } from 'axios';
import { fetchUserProfile } from '../api/customer';
import apiClient from '../api/client';
function getErrorMessage(error, fallback) {
    if (isAxiosError(error)) {
        return error.response?.data?.error?.message || error.message || fallback;
    }
    return error instanceof Error ? error.message : fallback;
}
export const AuthPage = () => {
    const { setAuth } = useAppState();
    const navigate = useNavigate();
    const location = useLocation();
    const [mode, setMode] = useState('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const resendInFlight = useRef(false);
    const attemptedVerification = useRef(null);
    const [resetToken, setResetToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [signupConfirm, setSignupConfirm] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const loadAuthenticatedUser = useCallback(async () => {
        setAuth(await fetchUserProfile());
    }, [setAuth]);
    const handleVerifyEmail = useCallback(async (token) => {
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
        }
        catch (error) {
            setMode('check-email');
            navigate('/auth', { replace: true });
            setError(getErrorMessage(error, 'Verification failed. The token may be invalid or expired.'));
        }
        finally {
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
            }
            else if (attemptedVerification.current !== token) {
                attemptedVerification.current = token;
                setMode('verify-email');
                void handleVerifyEmail(token);
            }
        }
        else if (location.pathname === '/reset-password' || type === 'reset') {
            setMode('reset-password');
            setResetToken(token ?? '');
            if (!token)
                setError('The password reset link is missing its token.');
        }
        else if (params.get('session') === 'expired') {
            setError('Your session has expired. Please sign in again.');
        }
    }, [location.pathname, location.search, handleVerifyEmail]);
    const clearMessages = () => {
        setError(null);
        setSuccess(null);
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        clearMessages();
        setIsLoading(true);
        try {
            if (mode === 'login') {
                await handleLogin();
            }
            else if (mode === 'signup') {
                await handleRegister();
            }
            else if (mode === 'forgot-password') {
                await handleForgotPassword();
            }
            else if (mode === 'reset-password') {
                await handleResetPassword();
            }
        }
        catch (err) {
            if (mode === 'login' && isAxiosError(err)
                && err.response?.data?.error?.code === 'EMAIL_NOT_VERIFIED') {
                setEmail(email.trim());
                setPassword('');
                setMode('check-email');
            }
            setError(getErrorMessage(err, 'An unexpected error occurred'));
        }
        finally {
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
        const payload = {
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
    };
    const handleVerifyOtp = async (event) => {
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
        }
        catch (err) {
            setError(getErrorMessage(err, 'Verification failed. The code may be invalid or expired.'));
        }
        finally {
            setIsLoading(false);
        }
    };
    const handleResendVerification = async (event) => {
        event.preventDefault();
        if (resendInFlight.current)
            return;
        resendInFlight.current = true;
        clearMessages();
        setIsLoading(true);
        try {
            await apiClient.resendVerification(email.trim());
            setSuccess('If an account needs verification at that address, we’ll send a verification email.');
        }
        catch (err) {
            if (isAxiosError(err) && err.response?.status === 429) {
                const seconds = Number(err.response.headers['retry-after']);
                setError(seconds > 0
                    ? `Too many requests. Try again in ${seconds} seconds.`
                    : 'Too many requests. Wait a moment and try again.');
            }
            else {
                setError(getErrorMessage(err, 'Failed to resend verification email.'));
            }
        }
        finally {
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
    };
    const renderLoginForm = () => (_jsxs("form", { onSubmit: handleSubmit, className: "mt-6 space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Email Address *" }), _jsxs("div", { className: "relative", children: [_jsx(Mail, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: "email", required: true, value: email, onChange: (e) => { setEmail(e.target.value); clearMessages(); }, placeholder: "you@company.com", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Password *" }), _jsxs("div", { className: "relative", children: [_jsx(Lock, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: showPassword ? 'text' : 'password', required: true, value: password, onChange: (e) => { setPassword(e.target.value); clearMessages(); }, placeholder: "Enter password", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 pr-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading }), _jsx("button", { type: "button", onClick: () => setShowPassword(!showPassword), className: "absolute right-3 top-3.5 text-slate-400 hover:text-slate-600", disabled: isLoading, children: showPassword ? _jsx(EyeOff, { className: "h-4 w-4" }) : _jsx(Eye, { className: "h-4 w-4" }) })] })] }), _jsx("button", { type: "submit", disabled: isLoading, className: "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-50 disabled:cursor-not-allowed", children: isLoading ? _jsx(Loader2, { className: "h-4 w-4 animate-spin" }) : _jsxs(_Fragment, { children: ["Sign In to Dashboard ", _jsx(ArrowRight, { className: "h-4 w-4" })] }) })] }));
    const renderSignupForm = () => (_jsxs("form", { onSubmit: handleSubmit, className: "mt-6 space-y-4", children: [_jsxs("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "First Name *" }), _jsxs("div", { className: "relative", children: [_jsx(User, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: "text", required: true, value: firstName, onChange: (e) => { setFirstName(e.target.value); clearMessages(); }, placeholder: "Ada", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Last Name *" }), _jsxs("div", { className: "relative", children: [_jsx(User, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: "text", required: true, value: lastName, onChange: (e) => { setLastName(e.target.value); clearMessages(); }, placeholder: "Okafor", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading })] })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Email Address *" }), _jsxs("div", { className: "relative", children: [_jsx(Mail, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: "email", required: true, value: email, onChange: (e) => { setEmail(e.target.value); clearMessages(); }, placeholder: "you@company.com", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Password *" }), _jsxs("div", { className: "relative", children: [_jsx(Lock, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: showPassword ? 'text' : 'password', required: true, value: password, onChange: (e) => { setPassword(e.target.value); clearMessages(); }, placeholder: "Enter password (min 8 chars, upper, lower, number)", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 pr-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading }), _jsx("button", { type: "button", onClick: () => setShowPassword(!showPassword), className: "absolute right-3 top-3.5 text-slate-400 hover:text-slate-600", disabled: isLoading, children: showPassword ? _jsx(EyeOff, { className: "h-4 w-4" }) : _jsx(Eye, { className: "h-4 w-4" }) })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Confirm Password *" }), _jsxs("div", { className: "relative", children: [_jsx(Lock, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: showPassword ? 'text' : 'password', required: true, value: signupConfirm, onChange: (e) => { setSignupConfirm(e.target.value); clearMessages(); }, placeholder: "Re-enter your password", autoComplete: "new-password", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading })] }), signupConfirm && password !== signupConfirm && (_jsx("p", { className: "mt-1 text-xs text-red-600", children: "Passwords do not match." }))] }), _jsx("button", { type: "submit", disabled: isLoading, className: "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-50 disabled:cursor-not-allowed", children: isLoading ? _jsx(Loader2, { className: "h-4 w-4 animate-spin" }) : _jsxs(_Fragment, { children: ["Create Account ", _jsx(ArrowRight, { className: "h-4 w-4" })] }) })] }));
    const renderVerifyEmailForm = () => (_jsxs("div", { className: "mt-6 space-y-4 text-center", children: [_jsxs("div", { className: "flex items-center justify-center gap-2 text-slate-600", children: [_jsx(Mail, { className: "h-8 w-8 text-[#24A0ED]" }), _jsx("span", { className: "text-sm", children: isLoading ? 'Verifying your email…' : 'Email verification' })] }), isLoading && _jsx(Loader2, { className: "h-8 w-8 animate-spin mx-auto text-[#24A0ED]" }), _jsx("button", { onClick: () => { clearMessages(); setMode('login'); navigate('/auth', { replace: true }); }, className: "text-xs text-slate-500 hover:text-slate-700", disabled: isLoading, children: "Back to Sign In" })] }));
    const renderForgotPasswordForm = () => (_jsxs("form", { onSubmit: handleSubmit, className: "mt-6 space-y-4", children: [_jsx("p", { className: "text-xs text-slate-500 text-center", children: "Enter your email and we'll send you a link to reset your password." }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Email Address *" }), _jsxs("div", { className: "relative", children: [_jsx(Mail, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: "email", required: true, value: email, onChange: (e) => { setEmail(e.target.value); clearMessages(); }, placeholder: "you@company.com", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading })] })] }), _jsx("button", { type: "submit", disabled: isLoading, className: "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-50 disabled:cursor-not-allowed", children: isLoading ? _jsx(Loader2, { className: "h-4 w-4 animate-spin" }) : _jsxs(_Fragment, { children: ["Send Reset Link ", _jsx(ArrowRight, { className: "h-4 w-4" })] }) })] }));
    const renderResetPasswordForm = () => (_jsxs("form", { onSubmit: handleSubmit, className: "mt-6 space-y-4", children: [_jsx("p", { className: "text-xs text-slate-500 text-center", children: "Enter your new password below." }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "New Password *" }), _jsxs("div", { className: "relative", children: [_jsx(Lock, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: showNewPassword ? 'text' : 'password', required: true, value: newPassword, onChange: (e) => { setNewPassword(e.target.value); clearMessages(); }, placeholder: "Enter new password (min 8 chars)", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 pr-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading }), _jsx("button", { type: "button", onClick: () => setShowNewPassword(!showNewPassword), className: "absolute right-3 top-3.5 text-slate-400 hover:text-slate-600", disabled: isLoading, children: showNewPassword ? _jsx(EyeOff, { className: "h-4 w-4" }) : _jsx(Eye, { className: "h-4 w-4" }) })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Confirm New Password *" }), _jsxs("div", { className: "relative", children: [_jsx(Lock, { className: "absolute left-3 top-3.5 h-4 w-4 text-slate-400" }), _jsx("input", { type: showNewPassword ? 'text' : 'password', required: true, value: confirmPassword, onChange: (e) => { setConfirmPassword(e.target.value); clearMessages(); }, placeholder: "Confirm new password", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 pl-9 pr-9 text-sm focus:border-[#24A0ED] focus:outline-none", disabled: isLoading })] })] }), _jsx("button", { type: "submit", disabled: isLoading, className: "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-50 disabled:cursor-not-allowed", children: isLoading ? _jsx(Loader2, { className: "h-4 w-4 animate-spin" }) : _jsxs(_Fragment, { children: ["Reset Password ", _jsx(ArrowRight, { className: "h-4 w-4" })] }) })] }));
    return (_jsx("div", { className: "min-h-screen bg-[#FBFDFF] px-4 py-10 flex items-center justify-center", children: _jsxs("div", { className: "grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E4E4E4] bg-white shadow-card lg:grid-cols-12", children: [_jsxs("div", { className: "ice-card flex flex-col justify-between p-8 lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#E4E4E4]", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-2.5", children: [_jsx("div", { className: "flex h-9 w-9 items-center justify-center rounded-xl bg-[#24A0ED] text-white shadow-sm", children: _jsxs("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", children: [_jsx("circle", { cx: "12", cy: "12", r: "8.5", stroke: "currentColor", strokeWidth: "2.2" }), _jsx("path", { d: "M7 17L17 7", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round" })] }) }), _jsx("span", { className: "text-lg font-semibold text-slate-900", children: "Paysplit" })] }), _jsx("h1", { className: "mt-8 text-2xl font-bold tracking-tight text-slate-900", children: "Automate every naira on payday." }), _jsx("p", { className: "mt-2.5 text-xs leading-relaxed text-slate-600", children: "Route your salary into priority savings wallets and Nigerian bank beneficiaries with integer-kobo precision." }), _jsx("div", { className: "mt-6 space-y-3", children: [
                                        'Priority-ordered fixed & percentage split rules',
                                        'Dedicated Salary Account',
                                        'BVN & NIN verified automated disbursements',
                                    ].map((item) => (_jsxs("div", { className: "flex items-start gap-2 text-xs text-slate-700", children: [_jsx(CheckCircle2, { className: "mt-0.5 h-4 w-4 shrink-0 text-[#24A0ED]" }), _jsx("span", { children: item })] }, item))) })] }), _jsxs("div", { className: "mt-8 rounded-2xl border border-[#CBE6FC] bg-white p-4", children: [_jsxs("div", { className: "flex items-center gap-2 text-xs font-semibold text-slate-900", children: [_jsx(ShieldCheck, { className: "h-4 w-4 text-[#24A0ED]" }), "Double-Entry Ledger Protection"] }), _jsx("p", { className: "mt-1 text-[11px] text-slate-500", children: "Every split executes atomically in kobo with full receipt & CSV audit trails." })] })] }), _jsxs("div", { className: "p-8 lg:col-span-7", children: [_jsxs("div", { className: "mb-6 inline-flex rounded-xl border border-[#E4E4E4] bg-slate-50 p-1", children: [_jsx("button", { type: "button", onClick: () => { setMode('login'); clearMessages(); }, className: `rounded-lg px-4 py-1.5 text-xs font-semibold transition ${mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`, disabled: isLoading, children: "Sign In" }), _jsx("button", { type: "button", onClick: () => { setMode('signup'); setEmail(''); setPassword(''); clearMessages(); }, className: `rounded-lg px-4 py-1.5 text-xs font-semibold transition ${mode === 'signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`, disabled: isLoading, children: "Create Account" })] }), _jsx("h2", { className: "text-xl font-semibold text-slate-900", children: mode === 'login' ? 'Welcome back to Paysplit' :
                                mode === 'signup' ? 'Create your Paysplit account' :
                                    mode === 'check-email' ? 'Check your email' :
                                        mode === 'verify-email' ? 'Verifying Email' :
                                            mode === 'forgot-password' ? 'Reset Your Password' :
                                                'Set New Password' }), _jsxs("p", { className: "mt-1 text-xs text-slate-500", children: [mode === 'login' && 'Sign in to manage wallets, split rules, and salary inflows.', mode === 'signup' && 'New accounts start unverified so you can test the full KYC onboarding flow.', mode === 'verify-email' && 'We\'re verifying your email address. This will only take a moment.', mode === 'forgot-password' && 'Enter your email to receive a password reset link.', mode === 'reset-password' && 'Your new password must be at least 8 characters with upper, lower, and number.'] }), error && (_jsxs("div", { className: "mt-4 rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2", children: [_jsx(AlertCircle, { className: "h-4 w-4 mt-0.5 shrink-0 text-red-600" }), _jsx("p", { className: "text-xs text-red-700", children: error })] })), success && (_jsxs("div", { className: "mt-4 rounded-xl border border-green-200 bg-green-50 p-3 flex items-start gap-2", children: [_jsx(CheckCircle2, { className: "h-4 w-4 mt-0.5 shrink-0 text-green-600" }), _jsx("p", { className: "text-xs text-green-700", children: success })] })), mode === 'login' && renderLoginForm(), mode === 'signup' && renderSignupForm(), mode === 'verify-email' && renderVerifyEmailForm(), mode === 'forgot-password' && renderForgotPasswordForm(), mode === 'reset-password' && renderResetPasswordForm(), (mode === 'login' || mode === 'signup') && (_jsxs("div", { className: "mt-4 text-center text-xs text-slate-500", children: [mode === 'login' && (_jsx("button", { type: "button", onClick: () => { setMode('forgot-password'); clearMessages(); }, className: "text-[#24A0ED] hover:underline", children: "Forgot password?" })), mode === 'signup' && (_jsxs(_Fragment, { children: ["Already have an account?", ' ', _jsx("button", { type: "button", onClick: () => { setMode('login'); clearMessages(); }, className: "text-[#24A0ED] hover:underline", children: "Sign In" })] }))] })), mode === 'check-email' && (_jsxs("div", { className: "mt-6 space-y-6", children: [_jsxs("form", { onSubmit: handleVerifyOtp, className: "space-y-3", children: [_jsx("p", { className: "text-xs text-slate-500", children: "We emailed you a verification link and a 6-digit code. Click the link, or enter the code here." }), _jsxs("label", { className: "block text-sm font-medium text-slate-700", children: ["Email address", _jsx("input", { type: "email", autoComplete: "email", value: email, onChange: (event) => { setEmail(event.target.value); clearMessages(); }, disabled: isLoading, required: true, className: "mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2" })] }), _jsxs("label", { className: "block text-sm font-medium text-slate-700", children: ["6-digit code", _jsx("input", { type: "text", inputMode: "numeric", autoComplete: "one-time-code", pattern: "\\d{6}", maxLength: 6, value: otpCode, onChange: (event) => { setOtpCode(event.target.value.replace(/\D/g, '')); clearMessages(); }, disabled: isLoading, required: true, placeholder: "123456", className: "mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-center font-mono text-lg tracking-[0.5em]" })] }), _jsx("button", { type: "submit", disabled: isLoading || otpCode.length !== 6, className: "w-full rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white disabled:opacity-50", children: isLoading ? 'Verifying…' : 'Verify with code' })] }), _jsxs("form", { onSubmit: handleResendVerification, className: "space-y-4", children: [_jsxs("label", { className: "block text-sm font-medium text-slate-700", children: ["Email address", _jsx("input", { type: "email", autoComplete: "email", value: email, onChange: (event) => { setEmail(event.target.value); clearMessages(); }, disabled: isLoading, required: true, className: "mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2" })] }), _jsx("button", { type: "submit", disabled: isLoading, className: "w-full rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white disabled:opacity-50", children: isLoading ? 'Sending…' : 'Resend link and code' }), _jsx("button", { type: "button", disabled: isLoading, onClick: () => {
                                                clearMessages();
                                                setMode('login');
                                                navigate('/auth', { replace: true });
                                            }, className: "text-xs text-slate-500 hover:text-slate-700", children: "Back to Sign In" })] })] }))] })] }) }));
};
