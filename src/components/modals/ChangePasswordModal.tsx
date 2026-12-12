import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Circle } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../api/client';
import { customerError } from '../../api/customer';
import { ModalShell } from './ModalShell';

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

const INPUT_CLASS =
  'w-full rounded-xl border border-[#EAEAEA] bg-white pl-3.5 pr-11 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#24A0ED] focus:outline-none transition-colors sm:pl-3 sm:pr-10 sm:py-2.5';

const EYE_BUTTON_CLASS =
  'absolute inset-y-0 right-1.5 my-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-700';

// Mirrors the backend password policy so most mistakes are caught before sending.
function passwordProblem(current: string, next: string, confirm: string): string {
  if (next.length < 8 || !/[A-Z]/.test(next) || !/[a-z]/.test(next) || !/\d/.test(next)) {
    return 'Use at least 8 characters with an uppercase letter, a lowercase letter and a number.';
  }
  if (next !== confirm) return 'New passwords do not match.';
  if (next === current) return 'New password must differ from the current password.';
  return '';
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

export const ChangePasswordModal: React.FC<{ open?: boolean; onClose: () => void }> = ({
  open = true,
  onClose,
}) => {
  const navigate = useNavigate();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [nextFocused, setNextFocused] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  // Reset form cleanly when reopening so the exit animation never flashes cleared fields.
  useEffect(() => {
    if (!open) return;
    setCurrent('');
    setNext('');
    setConfirm('');
    setShowCurrent(false);
    setShowNext(false);
    setShowConfirm(false);
    setNextFocused(false);
    setError('');
    setSaving(false);
    setDone(false);
  }, [open]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const problem = passwordProblem(current, next, confirm);
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      await apiClient.changePassword(current, next, confirm);
      setDone(true);
    } catch (failure) {
      setError(customerError(failure, 'Could not change your password.'));
    } finally {
      setSaving(false);
    }
  };

  const policyRules = [
    { id: 'len', label: '8+ characters', met: next.length >= 8 },
    { id: 'upper', label: 'Uppercase letter', met: /[A-Z]/.test(next) },
    { id: 'lower', label: 'Lowercase letter', met: /[a-z]/.test(next) },
    { id: 'num', label: 'Number', met: /\d/.test(next) },
  ];

  const showPolicy = nextFocused || next.length > 0 || Boolean(error);
  const showMatchStatus = next.length > 0 && confirm.length > 0;
  const passwordsMatch = next === confirm;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Change Password"
      subtitle="Update your PaySplit sign-in credentials"
      maxWidthClass="max-w-md"
      successState={
        done
          ? {
              title: 'Password Updated',
              message: 'Password changed. Your other sessions can no longer be renewed.',
              secondaryLabel: 'Close',
              onSecondary: onClose,
              primaryLabel: 'Go Home',
              onPrimary: () => {
                onClose();
                navigate('/dashboard');
              },
            }
          : null
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {/* Current Password */}
        <div>
          <label
            htmlFor="change-pwd-current"
            className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs"
          >
            Current Password
          </label>
          <div className="relative">
            <input
              id="change-pwd-current"
              type={showCurrent ? 'text' : 'password'}
              required
              maxLength={128}
              autoComplete="current-password"
              placeholder="Enter current password"
              value={current}
              onChange={(e) => {
                setCurrent(e.target.value);
                if (error) setError('');
              }}
              className={INPUT_CLASS}
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.74 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => setShowCurrent((prev) => !prev)}
              aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              aria-pressed={showCurrent}
              className={EYE_BUTTON_CLASS}
            >
              <PasswordVisibilityIcon visible={showCurrent} />
            </motion.button>
          </div>
        </div>

        {/* New Password + Animated Live Policy Checklist */}
        <div>
          <label
            htmlFor="change-pwd-next"
            className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs"
          >
            New Password
          </label>
          <div className="relative">
            <input
              id="change-pwd-next"
              type={showNext ? 'text' : 'password'}
              required
              maxLength={128}
              autoComplete="new-password"
              placeholder="Create a strong password"
              value={next}
              onFocus={() => setNextFocused(true)}
              onBlur={() => setNextFocused(false)}
              onChange={(e) => {
                setNext(e.target.value);
                if (error) setError('');
              }}
              className={INPUT_CLASS}
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.74 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => setShowNext((prev) => !prev)}
              aria-label={showNext ? 'Hide new password' : 'Show new password'}
              aria-pressed={showNext}
              className={EYE_BUTTON_CLASS}
            >
              <PasswordVisibilityIcon visible={showNext} />
            </motion.button>
          </div>

          <AnimatePresence initial={false}>
            {showPolicy && (
              <motion.div
                key="password-policy"
                initial={{ opacity: 0, height: 0, y: -4 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -4 }}
                transition={{ duration: 0.22, ease: IOS_EASE }}
                style={{ willChange: 'transform, opacity' }}
                className="overflow-hidden"
                aria-live="polite"
              >
                <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] px-3 py-2.5">
                  {policyRules.map((rule) => (
                    <div
                      key={rule.id}
                      className={`flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                        rule.met ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {rule.met ? (
                          <motion.span
                            key="met"
                            initial={{ opacity: 0, scale: 0.72 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.72 }}
                            transition={IOS_SPRING}
                            style={{ willChange: 'transform, opacity' }}
                            className="inline-flex shrink-0 text-emerald-600"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.5} />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="unmet"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={{ duration: 0.16, ease: IOS_EASE }}
                            style={{ willChange: 'transform, opacity' }}
                            className="inline-flex shrink-0 text-slate-300"
                          >
                            <Circle className="h-3.5 w-3.5" strokeWidth={2.2} />
                          </motion.span>
                        )}
                      </AnimatePresence>
                      <span>{rule.label}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Confirm New Password */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="change-pwd-confirm"
              className="block text-[13px] font-medium text-slate-700 sm:text-xs"
            >
              Confirm New Password
            </label>
            <AnimatePresence initial={false}>
              {showMatchStatus && (
                <motion.span
                  key={passwordsMatch ? 'matched' : 'mismatch'}
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.18, ease: IOS_EASE }}
                  style={{ willChange: 'transform, opacity' }}
                  className={`text-[11px] font-medium ${
                    passwordsMatch ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {passwordsMatch ? 'Passwords match' : 'Does not match'}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div className="relative">
            <input
              id="change-pwd-confirm"
              type={showConfirm ? 'text' : 'password'}
              required
              maxLength={128}
              autoComplete="new-password"
              placeholder="Re-enter new password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                if (error) setError('');
              }}
              className={INPUT_CLASS}
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.74 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              aria-pressed={showConfirm}
              className={EYE_BUTTON_CLASS}
            >
              <PasswordVisibilityIcon visible={showConfirm} />
            </motion.button>
          </div>
        </div>

        {/* Inline Error Banner */}
        <AnimatePresence initial={false}>
          {error && (
            <motion.p
              key="pwd-error"
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              style={{ willChange: 'transform, opacity' }}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Equal-Width Footer Actions */}
        <div className="grid grid-cols-2 gap-3 pt-2 sm:pt-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97, opacity: 0.74 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={onClose}
            className="rounded-xl border border-[#E4E4E4] bg-white py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:py-2.5"
          >
            Cancel
          </motion.button>
          <motion.button
            type="submit"
            disabled={saving}
            whileTap={{ scale: 0.97, opacity: 0.78 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            className="rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:opacity-60 sm:py-2.5"
          >
            {saving ? 'Updating…' : 'Update Password'}
          </motion.button>
        </div>
      </form>
    </ModalShell>
  );
};
