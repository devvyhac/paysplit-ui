import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import type { LiveSplitPreview } from '../../context/AppStateContext';
import { formatDateShort, formatKobo } from '../../lib/money';
import { ModalShell } from './ModalShell';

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
  const runningRef = useRef(false);
  // One key per opened dialog, so a double click or retry never runs the split twice.
  const idempotencyKey = useRef('');

  const latestLoad = useRef(0);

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
    if (!open) return;
    setError(null);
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
    onExecuted?.(waiting > 0 ? `${outcome} ${waitingText} still to split.` : outcome);
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={isBalance ? 'Split Leftover Balance' : 'Run Salary Split Now'}
      subtitle={
        isBalance
          ? 'There is no new salary to split. This uses what is left in your salary account.'
          : 'Your rules apply to one salary payment at a time, in priority order'
      }
      maxWidthClass="max-w-xl"
    >
      {!isVerified ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">KYC Verification Required</p>
              <p className="mt-1 text-xs text-amber-800">
                Your split rules are saved, but automated and manual disbursements remain locked until you complete Nigeria BVN or NIN verification.
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-sm font-medium text-slate-700"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/kyc');
              }}
              className="flex-1 rounded-xl bg-[#24A0ED] py-2.5 text-sm font-semibold text-white hover:bg-[#1B8CD4]"
            >
              Complete KYC Onboarding
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {loading && <p className="py-6 text-center text-xs text-slate-500">Preparing your split preview…</p>}

          {preview && (
            <>
              {isBalance && (
                <div
                  role="note"
                  className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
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
                </div>
              )}
              {waiting > 0 && (
                <p role="note" className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                  This splits your oldest unsplit salary only. {waitingText} will still be waiting; each is split on
                  its own, automatically within a few minutes.
                </p>
              )}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-3">
                  <p className="text-[11px] text-slate-500">
                    {isBalance ? 'Leftover Balance' : 'Salary Payment'}
                  </p>
                  <p className="mt-1 text-base font-bold text-slate-900">{formatKobo(preview.plan.base_amount_kobo)}</p>
                  {!isBalance && preview.plan.salary_paid_at && (
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Paid {formatDateShort(preview.plan.salary_paid_at)}
                    </p>
                  )}
                  {!isBalance && preview.plan.salary_balance_kobo != null && (
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Account balance {formatKobo(preview.plan.salary_balance_kobo)}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-3">
                  <p className="text-[11px] text-slate-500">Will Allocate</p>
                  <p className="mt-1 text-base font-bold text-[#24A0ED]">{formatKobo(totalAllocated)}</p>
                </div>
                <div className="rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-3">
                  <p className="text-[11px] text-slate-500">
                    {isBalance ? 'Stays in Salary Account' : 'Left From This Salary'}
                  </p>
                  <p className="mt-1 text-base font-bold text-emerald-600">{formatKobo(preview.plan.remaining_kobo)}</p>
                </div>
              </div>

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {preview.plan.items.map((item) => {
                  const skipped = item.allocated_kobo === 0;
                  const isWallet = item.destination_type === 'wallet';
                  const title = item.rule_name || ruleName(item.rule_id);
                  const dest = item.destination_name ?? 'Unavailable destination';
                  return (
                    <div
                      key={item.rule_id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                        skipped ? 'border-amber-200 bg-amber-50/70' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {skipped ? (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            #{item.ordinal} {title}
                            {skipped ? ' (Skipped)' : ''}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {isWallet ? 'Wallet' : 'Bank payout'} · {dest}
                            {item.destination_detail ? ` (${item.destination_detail})` : ''}
                          </p>
                          <p className="text-[11px] text-slate-500">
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
                      <span className="shrink-0 text-xs font-bold text-slate-900">{formatKobo(item.allocated_kobo)}</span>
                    </div>
                  );
                })}
              </div>

              {paysNothing && (
                <p role="note" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  No rule can be paid. Confirming records this salary as split with every rule skipped; the money
                  stays in your salary account.
                </p>
              )}

              {preview.blockers.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {preview.blockers.map((b) => (
                    <p key={b}>{b}</p>
                  ))}
                </div>
              )}
            </>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!preview || preview.blockers.length > 0 || running}
              onClick={() => void handleLiveRun()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-2.5 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="h-4 w-4 fill-current" />
              {running ? 'Running…' : confirmLabel}
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
