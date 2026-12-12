import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { salaryAccountApi, salaryAccountError } from '../api/salaryAccount';
import type { SalaryAccount } from '../api/salaryAccount';

const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

type AccountView =
  | { kind: 'loading' | 'missing' | 'pending' | 'needs-review' | 'stalled' | 'failed' | 'load-error' | 'setup-error' | 'kyc' | 'email' }
  | { kind: 'active'; number: string; name: string; bank: string; simulated: boolean };

function accountView(account: SalaryAccount): AccountView {
  if (account.status === 'active' && account.account_number?.trim() &&
      account.account_name?.trim() && account.bank_name?.trim()) {
    return { kind: 'active', number: account.account_number, name: account.account_name, bank: account.bank_name, simulated: account.provider === 'simulator' };
  }
  if (account.status === 'pending' && account.retry_allowed) return { kind: 'stalled' };
  if (account.status === 'pending' && account.last_error) return { kind: 'needs-review' };
  if (account.status === 'pending' || account.status === 'failed') return { kind: account.status };
  return { kind: 'load-error' };
}

function errorView(error: unknown, provision: boolean): AccountView {
  const { status, code } = salaryAccountError(error);
  if (!provision && status === 404 && code === 'COLLECTION_ACCOUNT_NOT_FOUND') return { kind: 'missing' };
  if (provision && status === 409 && code === 'PROVISIONING_OUTCOME_UNKNOWN') return { kind: 'needs-review' };
  if (provision && status === 409 && code === 'PROVISIONING_IN_PROGRESS') return { kind: 'pending' };
  if (provision && status === 403 && code === 'KYC_REQUIRED') return { kind: 'kyc' };
  if (provision && status === 403 && code === 'EMAIL_NOT_VERIFIED') return { kind: 'email' };
  if (provision && status === 502) return { kind: 'failed' };
  return { kind: provision ? 'setup-error' : 'load-error' };
}

const accountMessages = {
  loading: 'Loading your salary account…',
  missing: 'Set up a salary account to get your dedicated account details.',
  pending: 'Your salary account setup is in progress.',
  'needs-review': 'We could not confirm your salary account yet. Refresh in about 10 minutes, and contact support if this message stays.',
  stalled: 'Your salary account setup did not finish. It is safe to try again.',
  failed: 'Salary account setup failed. Please try again.',
  'load-error': 'Could not load your salary account. Please reload to try again.',
  'setup-error': 'Could not complete salary account setup. Please try again.',
  kyc: 'Complete identity verification before setting up your salary account.',
  email: 'Verify your email using the link in your inbox before setting up your salary account.',
};

interface SalaryAccountDetailsProps {
  onNavigate?: () => void;
  inline?: boolean;
}

export const SalaryAccountDetails: React.FC<SalaryAccountDetailsProps> = ({ onNavigate, inline = false }) => {
  const [view, setView] = useState<AccountView>({ kind: 'loading' });
  const [busy, setBusy] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const request = useRef<AbortController | null>(null);
  const copyResetTimer = useRef<number | null>(null);

  const fetchAccount = useCallback(async (provision: boolean) => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const account = await (provision ? salaryAccountApi.provision : salaryAccountApi.get)(controller.signal);
      if (!controller.signal.aborted) setView(accountView(account));
    } catch (error) {
      if (!controller.signal.aborted) setView(errorView(error, provision));
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchAccount(false);
    return () => {
      request.current?.abort();
      request.current = null;
      if (copyResetTimer.current !== null) {
        window.clearTimeout(copyResetTimer.current);
      }
    };
  }, [fetchAccount]);

  const copyNumber = async (number: string) => {
    try {
      await navigator.clipboard.writeText(number);
      setCopyStatus('copied');
      if (copyResetTimer.current !== null) {
        window.clearTimeout(copyResetTimer.current);
      }
      copyResetTimer.current = window.setTimeout(() => {
        setCopyStatus('idle');
        copyResetTimer.current = null;
      }, 2400);
    } catch {
      setCopyStatus('failed');
    }
  };

  const canProvision = view.kind === 'missing' || view.kind === 'stalled' || view.kind === 'failed' || view.kind === 'setup-error';
  const canRefresh = view.kind === 'pending' || view.kind === 'needs-review' || view.kind === 'load-error' || view.kind === 'email';

  return (
    <AnimatePresence mode="wait" initial={false}>
      {view.kind === 'active' ? (
        <motion.div
          key="active"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          className={inline ? 'relative' : 'rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-4 sm:p-5'}
        >
          {view.simulated ? (
            <p
              className={
                inline
                  ? 'mb-3 text-sm font-semibold text-amber-800'
                  : 'mb-3.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs font-semibold text-amber-800'
              }
            >
              Simulated account · Test credits only
            </p>
          ) : (
            !inline && (
              <p className="mb-4 text-[13px] leading-relaxed text-slate-600 sm:text-sm sm:text-slate-700">
                Share these bank details with your employer for salary transfers.
              </p>
            )
          )}
          <div className={inline ? undefined : 'flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4'}>
            <dl className={inline ? 'space-y-3' : 'min-w-0 space-y-2.5 sm:space-y-2'}>
              <div className={inline ? 'pr-8' : undefined}>
                <dt className="text-xs text-slate-500">Account Number{inline && ':'}</dt>
                <dd
                  className={
                    inline
                      ? 'mt-1 break-all text-[clamp(1.5rem,3vw,2.5rem)] font-semibold leading-tight text-slate-950 tabular-nums'
                      : 'mt-0.5 break-all text-[22px] font-bold tracking-wide text-slate-900 tabular-nums sm:text-2xl'
                  }
                >
                  {view.number}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Account Name{inline && ':'}</dt>
                <dd className="mt-0.5 break-words text-sm font-medium text-slate-900">{view.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Bank Name{inline && ':'}</dt>
                <dd className="mt-0.5 break-words text-sm font-medium text-slate-900">{view.bank}</dd>
              </div>
            </dl>
            <motion.button
              type="button"
              aria-label={inline ? 'Copy account number' : undefined}
              title={inline ? 'Copy account number' : undefined}
              whileTap={{ scale: 0.97, opacity: 0.74 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => void copyNumber(view.number)}
              className={
                inline
                  ? 'absolute right-0 top-0 rounded-md p-1 text-slate-950 transition-colors hover:bg-slate-100'
                  : `inline-flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[13px] font-medium transition-colors sm:w-auto sm:shrink-0 sm:px-3 sm:py-2 sm:text-xs ${
                      copyStatus === 'copied'
                        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-700'
                        : 'border-[#E4E4E4] bg-white text-slate-700 hover:bg-slate-50'
                    }`
              }
            >
              <AnimatePresence mode="wait" initial={false}>
                {copyStatus === 'copied' ? (
                  <motion.span
                    key="copied"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.16, ease: IOS_EASE }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Check className={inline ? 'h-5 w-5 text-emerald-600' : 'h-4 w-4 text-emerald-600'} />
                    {inline ? <span role="status" className="sr-only">Copied</span> : <span>Copied</span>}
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.16, ease: IOS_EASE }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Copy className={inline ? 'h-5 w-5' : 'h-3.5 w-3.5'} />
                    {!inline && <span>Copy account number</span>}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
          {copyStatus === 'failed' && <p role="status" className="mt-2 text-xs text-slate-700">Could not copy the account number.</p>}
        </motion.div>
      ) : view.kind === 'loading' ? (
        <motion.div
          key="loading"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: IOS_EASE }}
          aria-busy="true"
          className={inline ? 'space-y-3' : 'rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-4 space-y-4 sm:p-5'}
        >
          <p role="status" className="text-xs font-medium text-slate-500">
            {accountMessages.loading}
          </p>
          <div className="space-y-3 animate-pulse">
            <div className="space-y-1.5">
              <div className="h-3 w-24 rounded bg-slate-200/80" />
              <div className="h-7 w-44 rounded-lg bg-slate-200/90" />
            </div>
            <div className="space-y-1.5">
              <div className="h-3 w-20 rounded bg-slate-200/80" />
              <div className="h-4 w-52 rounded bg-slate-200/80" />
            </div>
            <div className="space-y-1.5">
              <div className="h-3 w-16 rounded bg-slate-200/80" />
              <div className="h-4 w-32 rounded bg-slate-200/80" />
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key={view.kind}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          className="space-y-4"
          aria-busy={busy}
        >
          <div
            className={
              inline
                ? 'space-y-2.5'
                : 'rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-4 space-y-2.5 sm:p-5'
            }
          >
            <p role="status" className="text-[13.5px] font-medium leading-relaxed text-slate-900 sm:text-sm">
              {accountMessages[view.kind]}
            </p>
            {canProvision && (
              <p className="text-[13px] leading-relaxed text-slate-600 sm:text-sm">
                Continuing shares your name, email address and phone number with Paystack, our payment partner, to open your salary account.
              </p>
            )}
          </div>
          {(canProvision || canRefresh) && (
            <motion.button
              type="button"
              disabled={busy}
              whileTap={busy ? undefined : { scale: 0.97, opacity: 0.78 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => void fetchAccount(canProvision)}
              className="w-full rounded-xl bg-[#24A0ED] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:opacity-50 sm:w-auto sm:px-5 sm:py-2.5"
            >
              {busy
                ? canProvision ? 'Setting up…' : 'Refreshing…'
                : canProvision
                  ? view.kind === 'missing' ? 'Set Up Salary Account' : 'Retry Setup'
                  : view.kind === 'load-error' ? 'Reload Account' : 'Refresh Status'}
            </motion.button>
          )}
          {view.kind === 'kyc' && (
            <motion.div
              whileTap={{ scale: 0.97, opacity: 0.78 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              className="w-full sm:inline-block sm:w-auto"
            >
              <Link
                to="/kyc"
                onClick={onNavigate}
                className="inline-flex w-full items-center justify-center rounded-xl bg-[#24A0ED] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] sm:w-auto sm:px-5 sm:py-2.5"
              >
                Complete KYC Verification
              </Link>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
