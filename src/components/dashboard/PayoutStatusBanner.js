import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react';
import { apiFailure, splitsApi } from '../../api/destinations';
import { useAppState } from '../../context/AppStateContext';
import { formatKobo } from '../../lib/money';
const POLL_MS = 10000;
/** Bank payouts from recent split runs that are still in flight or failed, with a retry. */
export const PayoutStatusBanner = () => {
    const { state, refreshLive } = useAppState();
    const [runs, setRuns] = useState([]);
    const [retrying, setRetrying] = useState(null);
    const [error, setError] = useState(null);
    const hadPending = useRef(false);
    const load = useCallback(async () => {
        if (!state.isAuthenticated) {
            setRuns([]);
            return;
        }
        try {
            setRuns(await splitsApi.runsNeedingAttention());
        }
        catch {
            // Keep what is on screen; the next poll or balance change tries again.
        }
    }, [state.isAuthenticated]);
    useEffect(() => {
        void load();
    }, [load, state.salaryBalanceKobo]);
    const pending = runs.some((run) => run.items.some((i) => i.status === 'pending'));
    useEffect(() => {
        // Payouts settle in the background, so refresh balances once the last one resolves.
        if (hadPending.current && !pending)
            void refreshLive();
        hadPending.current = pending;
        if (!pending)
            return;
        const timer = window.setInterval(() => void load(), POLL_MS);
        return () => window.clearInterval(timer);
    }, [pending, load, refreshLive]);
    const retry = async (executionId) => {
        setError(null);
        setRetrying(executionId);
        try {
            await splitsApi.retryFailed(executionId);
            await refreshLive();
        }
        catch (err) {
            setError(apiFailure(err, 'The payouts could not be retried.').message);
        }
        await load();
        setRetrying(null);
    };
    if (!state.isAuthenticated || runs.length === 0)
        return null;
    return (_jsxs("div", { className: "space-y-3", children: [error && (_jsx("div", { role: "alert", className: "rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700", children: error })), runs.map((run) => {
                const id = run.execution.id;
                const payouts = run.items.filter((i) => i.destination_type === 'beneficiary');
                const failed = payouts.filter((i) => i.status === 'failed' || i.status === 'reversed');
                const retryable = failed.filter((i) => i.retryable);
                const dropped = failed.filter((i) => !i.retryable);
                const pendingPayouts = payouts.filter((i) => i.status === 'pending');
                const held = pendingPayouts.filter((i) => i.reason === 'awaiting_provider_approval');
                const waiting = pendingPayouts.filter((i) => i.reason !== 'awaiting_provider_approval');
                const list = (items) => items
                    .map((i) => `${i.destination_name ?? i.rule_name ?? 'Beneficiary'} ${formatKobo(i.allocated_kobo)}`)
                    .join(', ');
                return (_jsxs("div", { role: "status", className: "flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { className: "flex items-start gap-2.5", children: [failed.length > 0 ? (_jsx(AlertTriangle, { className: "h-4 w-4 shrink-0 text-amber-600" })) : (_jsx(Loader2, { className: "h-4 w-4 shrink-0 animate-spin text-amber-600" })), _jsxs("div", { children: [failed.length > 0 && (_jsxs("p", { children: [_jsx("strong", { children: "Payout failed:" }), " ", list(failed), ". The money is back in your salary account."] })), dropped.length > 0 && _jsxs("p", { children: ["Rule deleted, so not sent again: ", list(dropped), "."] }), waiting.length > 0 && _jsxs("p", { children: ["Payout in progress: ", list(waiting), "."] }), held.length > 0 && (_jsxs("p", { children: ["Waiting for approval at the payment provider: ", list(held), ". Not sent yet; the money stays reserved."] }))] })] }), retryable.length > 0 && (_jsxs("button", { type: "button", disabled: retrying !== null, onClick: () => void retry(id), className: "inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#24A0ED] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-50", children: [_jsx(RotateCcw, { className: "h-3.5 w-3.5" }), retrying === id ? 'Retrying…' : 'Retry failed payouts'] }))] }, id));
            })] }));
};
