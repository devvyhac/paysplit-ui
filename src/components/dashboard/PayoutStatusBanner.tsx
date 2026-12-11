import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react';
import { apiFailure, splitsApi, SplitPlanDto } from '../../api/destinations';
import { useAppState } from '../../context/AppStateContext';
import { formatKobo } from '../../lib/money';

const POLL_MS = 10_000;

/** Bank payouts from recent split runs that are still in flight or failed, with a retry. */
export const PayoutStatusBanner: React.FC = () => {
  const { state, refreshLive } = useAppState();
  const [runs, setRuns] = useState<SplitPlanDto[]>([]);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hadPending = useRef(false);

  const load = useCallback(async () => {
    if (!state.isAuthenticated) {
      setRuns([]);
      return;
    }
    try {
      setRuns(await splitsApi.runsNeedingAttention());
    } catch {
      // Keep what is on screen; the next poll or balance change tries again.
    }
  }, [state.isAuthenticated]);

  useEffect(() => {
    void load();
  }, [load, state.salaryBalanceKobo]);

  const pending = runs.some((run) => run.items.some((i) => i.status === 'pending'));

  useEffect(() => {
    // Payouts settle in the background, so refresh balances once the last one resolves.
    if (hadPending.current && !pending) void refreshLive();
    hadPending.current = pending;
    if (!pending) return;
    const timer = window.setInterval(() => void load(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [pending, load, refreshLive]);

  const retry = async (executionId: string) => {
    setError(null);
    setRetrying(executionId);
    try {
      await splitsApi.retryFailed(executionId);
      await refreshLive();
    } catch (err) {
      setError(apiFailure(err, 'The payouts could not be retried.').message);
    }
    await load();
    setRetrying(null);
  };

  if (!state.isAuthenticated || runs.length === 0) return null;

  return (
    <div className="space-y-3">
      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}
      {runs.map((run) => {
        const id = run.execution!.id;
        const payouts = run.items.filter((i) => i.destination_type === 'beneficiary');
        const failed = payouts.filter((i) => i.status === 'failed' || i.status === 'reversed');
        const retryable = failed.filter((i) => i.retryable);
        const dropped = failed.filter((i) => !i.retryable);
        const pendingPayouts = payouts.filter((i) => i.status === 'pending');
        const held = pendingPayouts.filter((i) => i.reason === 'awaiting_provider_approval');
        const waiting = pendingPayouts.filter((i) => i.reason !== 'awaiting_provider_approval');
        const list = (items: typeof payouts) =>
          items
            .map((i) => `${i.destination_name ?? i.rule_name ?? 'Beneficiary'} ${formatKobo(i.allocated_kobo)}`)
            .join(', ');
        return (
          <div
            key={id}
            role="status"
            className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              {failed.length > 0 ? (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-600" />
              )}
              <div>
                {failed.length > 0 && (
                  <p>
                    <strong>Payout failed:</strong> {list(failed)}. The money is back in your salary account.
                  </p>
                )}
                {dropped.length > 0 && <p>Rule deleted, so not sent again: {list(dropped)}.</p>}
                {waiting.length > 0 && <p>Payout in progress: {list(waiting)}.</p>}
                {held.length > 0 && (
                  <p>
                    Waiting for approval at the payment provider: {list(held)}. Not sent yet; the money stays
                    reserved.
                  </p>
                )}
              </div>
            </div>
            {retryable.length > 0 && (
              <button
                type="button"
                disabled={retrying !== null}
                onClick={() => void retry(id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#24A0ED] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {retrying === id ? 'Retrying…' : 'Retry failed payouts'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
