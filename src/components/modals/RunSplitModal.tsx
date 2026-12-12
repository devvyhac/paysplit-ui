import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Play, ShieldAlert } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import type { LiveSplitPreview } from '../../context/AppStateContext';
import { formatDateShort, formatKobo } from '../../lib/money';
import { ModalShell, type ModalSuccessState } from './ModalShell';

const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

const formatMobileKobo = (kobo: number) => formatKobo(kobo).replace(/\.00$/, '');

interface RunSplitModalProps {
  open: boolean;
  onClose: () => void;
  onExecuted?: (summary: string) => void;
}

export const RunSplitModal: React.FC<RunSplitModalProps> = ({
  open,
  onClose,
  onExecuted,
}) => {
  const { state, previewLiveSplit, runLiveSplit } = useAppState();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<LiveSplitPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [successState, setSuccessState] = useState<ModalSuccessState | null>(null);
  const runningRef = useRef(false);
  // One key per opened dialog, so a double click or retry never runs the split twice.
  const idempotencyKey = useRef('');

  const latestLoad = useRef(0);

  const handleClose = useCallback(() => {
    setSuccessState(null);
    onClose();
  }, [onClose]);

  // Each preview gets its own key: a key only ever stands for the one plan shown with it.
  const loadPreview = async () => {
    const load = ++latestLoad.current;
    idempotencyKey.current = crypto.randomUUID();
    setPreview(null);
    setLoading(true);
    const res = await previewLiveSplit();
    if (load !== latestLoad.current) return;
    setLoading(false);
    if (res.ok && res.data) setPreview(res.data);
    else setError(res.error ?? 'Could not preview the split.');
  };

  useEffect(() => {
    if (!open) {
      setSuccessState(null);
      return;
    }
    setError(null);
    setSuccessState(null);
    void loadPreview();
    return () => {
      // The component stays mounted while closed: never reopen on an old plan or message.
      latestLoad.current += 1;
      setPreview(null);
      setError(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const isVerified = state.user.kycStatus === 'VERIFIED';

  const totalAllocated = preview ? preview.plan.items.reduce((sum, i) => sum + i.allocated_kobo, 0) : 0;

  const isBalance = preview?.plan.source === 'balance';
  // Salary payments still unsplit after the one on screen; each gets its own run.
  const waiting = preview?.plan.waiting_payment_count ?? 0;
  const waitingText = `${waiting} more salary payment${waiting === 1 ? '' : 's'}`;
  const payouts = preview
    ? preview.plan.items.filter((i) => i.destination_type === 'beneficiary' && i.allocated_kobo > 0)
    : [];
  const payoutTotal = payouts.reduce((sum, i) => sum + i.allocated_kobo, 0);
  // A salary run that can pay no rule is still recorded, so it can be confirmed.
  const paysNothing = !!preview && !isBalance && preview.blockers.length === 0 && totalAllocated === 0;
  const confirmLabel = !isBalance
    ? paysNothing
      ? 'Record Split (Nothing Paid)'
      : 'Confirm & Execute Split'
    : payoutTotal > 0
      ? `Split Leftover & Pay ${formatKobo(payoutTotal)}`
      : 'Split Leftover Balance';
  const mobileConfirmLabel = !isBalance
    ? paysNothing
      ? 'Record Split'
      : 'Execute Split'
    : payoutTotal > 0
      ? `Pay ${formatMobileKobo(payoutTotal)}`
      : 'Split Balance';

  const skipReason = (reason: string | null, requested: number, available: number) =>
    reason === 'destination_unavailable'
      ? 'Destination was archived or removed'
      : reason === 'zero_amount'
        ? 'Rule amount is zero'
        : reason === 'per_transfer_limit'
          ? `${formatKobo(requested)} is over your per-transfer limit`
          : reason === 'daily_limit'
            ? `${formatKobo(requested)} would pass your daily limit`
            : reason === 'monthly_limit'
              ? `${formatKobo(requested)} would pass your monthly limit`
              : `Needs ${formatKobo(requested)}, only ${formatKobo(available)} left`;

  const ruleName = (id: string) => state.rules.find((r) => r.id === id)?.name ?? 'Split rule';

  const handleLiveRun = async () => {
    if (!preview || runningRef.current) return;
    runningRef.current = true;
    setError(null);
    setRunning(true);
    const res = await runLiveSplit(preview.plan, idempotencyKey.current);
    runningRef.current = false;
    setRunning(false);
    if (!res.ok || !res.data) {
      // Each of these means another run or an older payment got in first.
      if (!['PREVIEW_STALE', 'OLDER_PAYMENT_FIRST', 'ALREADY_EXECUTED'].includes(res.code ?? '')) {
        setError(res.error ?? 'The split could not be run.');
        return;
      }
      // The plan on screen is no longer what would happen, so show the new one to confirm.
      setError('Your balance, salary or rules changed, so nothing was run. Check the refreshed plan and confirm again.');
      void loadPreview();
      return;
    }
    const allocated = res.data.items.filter((i) => i.allocated_kobo > 0);
    const total = allocated.reduce((sum, i) => sum + i.allocated_kobo, 0);
    const outcome =
      allocated.length === 0
        ? 'No rule could be paid. The money is still in your salary account.'
        : `${res.data.source === 'balance' ? 'Split the leftover balance' : 'Executed split run'}: allocated ${formatKobo(total)} across ${allocated.length} rules.`;
    const summary = waiting > 0 ? `${outcome} ${waitingText} still to split.` : outcome;
    onExecuted?.(summary);
    setSuccessState({
      title:
        allocated.length === 0
          ? 'Split Recorded'
          : res.data.source === 'balance'
            ? 'Balance Split Complete'
            : 'Split Executed',
      message: summary,
      secondaryLabel: 'Close',
      onSecondary: handleClose,
      primaryLabel: 'Go Home',
      onPrimary: () => {
        handleClose();
        navigate('/dashboard');
      },
    });
  };

  const viewKey = !isVerified ? 'kyc' : loading ? 'loading' : 'preview';

  return (
    <ModalShell
      open={open}
      onClose={handleClose}
      title={isBalance ? 'Split Leftover Balance' : 'Run Salary Split Now'}
      subtitle={
        isBalance
          ? 'There is no new salary to split. This uses what is left in your salary account.'
          : 'Your rules apply to one salary payment at a time, in priority order'
      }
      maxWidthClass="max-w-xl"
      successState={successState}
    >
      <AnimatePresence mode="wait" initial={false}>
        {viewKey === 'kyc' ? (
          <motion.div
            key="kyc-gate"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="space-y-4"
          >
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="min-w-0">
                <p className="font-semibold text-amber-950">KYC Verification Required</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-800">
                  Your split rules are saved, but automated and manual disbursements remain locked until you complete Nigeria BVN or NIN verification.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 sm:pt-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={handleClose}
                className="rounded-xl border border-[#E4E4E4] bg-white py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:py-2.5"
              >
                Close
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.78 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => {
                  handleClose();
                  navigate('/kyc');
                }}
                className="rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] sm:py-2.5"
              >
                <span className="sm:hidden">Complete KYC</span>
                <span className="hidden sm:inline">Complete KYC Onboarding</span>
              </motion.button>
            </div>
          </motion.div>
        ) : viewKey === 'loading' ? (
          <motion.div
            key="loading-preview"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="space-y-4"
          >
            <div className="animate-pulse rounded-2xl border border-[#E5EEF7] bg-[#F8FBFF] p-3.5">
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1.5">
                  <div className="h-2.5 w-14 rounded bg-slate-200" />
                  <div className="h-4 w-20 rounded bg-slate-200" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-2.5 w-14 rounded bg-slate-200" />
                  <div className="h-4 w-20 rounded bg-sky-200/80" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-2.5 w-14 rounded bg-slate-200" />
                  <div className="h-4 w-20 rounded bg-emerald-200/80" />
                </div>
              </div>
            </div>

            <div className="animate-pulse space-y-2">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div className="h-4 w-4 shrink-0 rounded-full bg-slate-200" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-36 rounded bg-slate-200" />
                      <div className="h-2.5 w-48 max-w-full rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="h-3.5 w-16 shrink-0 rounded bg-slate-200" />
                </div>
              ))}
            </div>

            <p className="text-center text-xs text-slate-500">Preparing your split preview…</p>

            <div className="grid grid-cols-2 gap-3 pt-1 sm:pt-0.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={handleClose}
                className="rounded-xl border border-[#E4E4E4] bg-white py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:py-2.5"
              >
                Cancel
              </motion.button>
              <button
                type="button"
                disabled
                className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-[#24A0ED] px-2 py-3 text-sm font-semibold text-white opacity-50 sm:gap-2 sm:px-3 sm:py-2.5"
              >
                <Play className="h-3.5 w-3.5 shrink-0 fill-current sm:h-4 sm:w-4" />
                <span className="truncate sm:hidden">Execute Split</span>
                <span className="hidden truncate sm:inline">Confirm &amp; Execute Split</span>
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="preview-plan"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="space-y-3.5 sm:space-y-4"
          >
            {preview && (
              <>
                <AnimatePresence initial={false}>
                  {isBalance && (
                    <motion.div
                      key="balance-warning"
                      role="note"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: IOS_EASE }}
                      className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 sm:gap-3"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <div className="min-w-0 leading-relaxed">
                        <p className="font-semibold">
                          You are splitting the leftover balance of {formatKobo(preview.plan.base_amount_kobo)}, not a new
                          salary.
                        </p>
                        <p className="mt-1">Your active rules apply again, and percentages are a share of this balance.</p>
                        {payoutTotal > 0 && (
                          <p className="mt-1 font-semibold">
                            Beneficiaries will be paid {formatKobo(payoutTotal)} to their bank accounts:{' '}
                            {payouts
                              .map((i) => `${i.destination_name ?? 'Beneficiary'} ${formatKobo(i.allocated_kobo)}`)
                              .join(', ')}
                            . A sent payout cannot be undone here.
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence initial={false}>
                  {waiting > 0 && (
                    <motion.p
                      key="waiting-note"
                      role="note"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: IOS_EASE }}
                      className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs leading-relaxed text-sky-900"
                    >
                      This splits your oldest unsplit salary only. {waitingText} will still be waiting; each is split on
                      its own, automatically within a few minutes.
                    </motion.p>
                  )}
                </AnimatePresence>

                {/* Mobile (< 640px): Compact single-row 3-column summary card */}
                <div className="rounded-2xl border border-[#E5EEF7] bg-[#F8FBFF] p-3.5 sm:hidden">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[10.5px] font-medium text-slate-500">
                        {isBalance ? 'Leftover' : 'Salary'}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] font-bold tabular-nums text-slate-900">
                        {formatMobileKobo(preview.plan.base_amount_kobo)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[10.5px] font-medium text-slate-500">Will Allocate</p>
                      <p className="mt-0.5 truncate text-[13px] font-bold tabular-nums text-[#24A0ED]">
                        {formatMobileKobo(totalAllocated)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[10.5px] font-medium text-slate-500">
                        {isBalance ? 'Stays' : 'Remaining'}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] font-bold tabular-nums text-emerald-600">
                        {formatMobileKobo(preview.plan.remaining_kobo)}
                      </p>
                    </div>
                  </div>
                  {!isBalance && (preview.plan.salary_paid_at || preview.plan.salary_balance_kobo != null) && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-t border-[#E5EEF7] pt-2 text-[11px] text-slate-500">
                      {preview.plan.salary_paid_at && (
                        <span>Paid {formatDateShort(preview.plan.salary_paid_at)}</span>
                      )}
                      {preview.plan.salary_balance_kobo != null && (
                        <span className="tabular-nums">
                          Account balance {formatKobo(preview.plan.salary_balance_kobo)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Tablet & Desktop (640px+): Preserved 3-card metric grid */}
                <div className="hidden sm:grid sm:grid-cols-3 sm:gap-2.5">
                  <div className="rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-3">
                    <p className="text-[11px] text-slate-500">
                      {isBalance ? 'Leftover Balance' : 'Salary Payment'}
                    </p>
                    <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
                      {formatKobo(preview.plan.base_amount_kobo)}
                    </p>
                    {!isBalance && preview.plan.salary_paid_at && (
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        Paid {formatDateShort(preview.plan.salary_paid_at)}
                      </p>
                    )}
                    {!isBalance && preview.plan.salary_balance_kobo != null && (
                      <p className="mt-0.5 text-[10px] tabular-nums text-slate-500">
                        Account balance {formatKobo(preview.plan.salary_balance_kobo)}
                      </p>
                    )}
                  </div>
                  <div className="rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-3">
                    <p className="text-[11px] text-slate-500">Will Allocate</p>
                    <p className="mt-1 text-base font-bold tabular-nums text-[#24A0ED]">
                      {formatKobo(totalAllocated)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-3">
                    <p className="text-[11px] text-slate-500">
                      {isBalance ? 'Stays in Salary Account' : 'Left From This Salary'}
                    </p>
                    <p className="mt-1 text-base font-bold tabular-nums text-emerald-600">
                      {formatKobo(preview.plan.remaining_kobo)}
                    </p>
                  </div>
                </div>

                {/* Execution Plan Items */}
                <div className="max-h-56 space-y-2 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:max-h-64 sm:pr-1 sm:[scrollbar-width:auto]">
                  {preview.plan.items.map((item) => {
                    const skipped = item.allocated_kobo === 0;
                    const isWallet = item.destination_type === 'wallet';
                    const title = item.rule_name || ruleName(item.rule_id);
                    const dest = item.destination_name ?? 'Unavailable destination';
                    return (
                      <div
                        key={item.rule_id}
                        className={`flex items-start justify-between gap-2.5 rounded-xl border px-3 py-2.5 sm:items-center sm:gap-3 sm:px-3.5 ${
                          skipped ? 'border-amber-200 bg-amber-50/70' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
                          {skipped ? (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0" />
                          ) : (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500 sm:mt-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-900">
                              #{item.ordinal} {title}
                              {skipped ? ' (Skipped)' : ''}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {isWallet ? 'Wallet' : 'Bank payout'} · {dest}
                              {item.destination_detail ? ` (${item.destination_detail})` : ''}
                            </p>
                            <p
                              className={`mt-0.5 text-[11px] leading-snug tabular-nums ${
                                skipped ? 'text-amber-800' : 'text-slate-500'
                              }`}
                            >
                              {skipped
                                ? skipReason(item.reason, item.requested_kobo, item.available_before_kobo)
                                : isWallet && item.destination_balance_kobo != null
                                  ? `Balance ${formatKobo(item.destination_balance_kobo)} → ${formatKobo(
                                      item.destination_balance_after_kobo ?? item.destination_balance_kobo
                                    )}`
                                  : 'Sent to the beneficiary bank account'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-xs font-bold tabular-nums ${
                            skipped ? 'text-amber-700' : 'text-slate-900'
                          }`}
                        >
                          {formatKobo(item.allocated_kobo)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <AnimatePresence initial={false}>
                  {paysNothing && (
                    <motion.p
                      key="pays-nothing"
                      role="note"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: IOS_EASE }}
                      className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
                    >
                      No rule can be paid. Confirming records this salary as split with every rule skipped; the money
                      stays in your salary account.
                    </motion.p>
                  )}
                </AnimatePresence>

                <AnimatePresence initial={false}>
                  {preview.blockers.length > 0 && (
                    <motion.div
                      key="blockers"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: IOS_EASE }}
                      className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
                    >
                      {preview.blockers.map((b) => (
                        <p key={b}>{b}</p>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}

            <AnimatePresence initial={false}>
              {error && (
                <motion.div
                  key="error-banner"
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-2 gap-3 pt-2 sm:pt-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={handleClose}
                className="rounded-xl border border-[#E4E4E4] bg-white py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:py-2.5"
              >
                Cancel
              </motion.button>
              <motion.button
                type="button"
                disabled={!preview || preview.blockers.length > 0 || running}
                whileTap={!preview || preview.blockers.length > 0 || running ? undefined : { scale: 0.97, opacity: 0.78 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => void handleLiveRun()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#24A0ED] px-2 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3 sm:py-2.5"
              >
                <Play className="h-3.5 w-3.5 shrink-0 fill-current sm:h-4 sm:w-4" />
                {running ? (
                  <span className="truncate">Running…</span>
                ) : (
                  <>
                    <span className="truncate sm:hidden">{mobileConfirmLabel}</span>
                    <span className="hidden truncate sm:inline">{confirmLabel}</span>
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </ModalShell>
  );
};
