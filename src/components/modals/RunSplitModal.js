import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { formatDateShort, formatKobo } from '../../lib/money';
import { ModalShell } from './ModalShell';
export const RunSplitModal = ({ open, onClose, onExecuted, }) => {
    const { state, previewLiveSplit, runLiveSplit } = useAppState();
    const navigate = useNavigate();
    const [error, setError] = useState(null);
    const [preview, setPreview] = useState(null);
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
        if (load !== latestLoad.current)
            return;
        setLoading(false);
        if (res.ok && res.data)
            setPreview(res.data);
        else
            setError(res.error ?? 'Could not preview the split.');
    };
    useEffect(() => {
        if (!open)
            return;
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
    const skipReason = (reason, requested, available) => reason === 'destination_unavailable'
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
    const ruleName = (id) => state.rules.find((r) => r.id === id)?.name ?? 'Split rule';
    const handleLiveRun = async () => {
        if (!preview || runningRef.current)
            return;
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
        const outcome = allocated.length === 0
            ? 'No rule could be paid. The money is still in your salary account.'
            : `${res.data.source === 'balance' ? 'Split the leftover balance' : 'Executed split run'}: allocated ${formatKobo(total)} across ${allocated.length} rules.`;
        onExecuted?.(waiting > 0 ? `${outcome} ${waitingText} still to split.` : outcome);
        onClose();
    };
    return (_jsx(ModalShell, { open: open, onClose: onClose, title: isBalance ? 'Split Leftover Balance' : 'Run Salary Split Now', subtitle: isBalance
            ? 'There is no new salary to split. This uses what is left in your salary account.'
            : 'Your rules apply to one salary payment at a time, in priority order', maxWidthClass: "max-w-xl", children: !isVerified ? (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900", children: [_jsx(ShieldAlert, { className: "mt-0.5 h-5 w-5 shrink-0 text-amber-600" }), _jsxs("div", { children: [_jsx("p", { className: "font-semibold", children: "KYC Verification Required" }), _jsx("p", { className: "mt-1 text-xs text-amber-800", children: "Your split rules are saved, but automated and manual disbursements remain locked until you complete Nigeria BVN or NIN verification." })] })] }), _jsxs("div", { className: "flex gap-3", children: [_jsx("button", { type: "button", onClick: onClose, className: "flex-1 rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-sm font-medium text-slate-700", children: "Close" }), _jsx("button", { type: "button", onClick: () => {
                                onClose();
                                navigate('/kyc');
                            }, className: "flex-1 rounded-xl bg-[#24A0ED] py-2.5 text-sm font-semibold text-white hover:bg-[#1B8CD4]", children: "Complete KYC Onboarding" })] })] })) : (_jsxs("div", { className: "space-y-4", children: [loading && _jsx("p", { className: "py-6 text-center text-xs text-slate-500", children: "Preparing your split preview\u2026" }), preview && (_jsxs(_Fragment, { children: [isBalance && (_jsxs("div", { role: "note", className: "flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900", children: [_jsx(AlertTriangle, { className: "mt-0.5 h-4 w-4 shrink-0 text-amber-600" }), _jsxs("div", { children: [_jsxs("p", { className: "font-semibold", children: ["You are splitting the leftover balance of ", formatKobo(preview.plan.base_amount_kobo), ", not a new salary."] }), _jsx("p", { className: "mt-1", children: "Your active rules apply again, and percentages are a share of this balance." }), payoutTotal > 0 && (_jsxs("p", { className: "mt-1 font-semibold", children: ["Beneficiaries will be paid ", formatKobo(payoutTotal), " to their bank accounts:", ' ', payouts
                                                    .map((i) => `${i.destination_name ?? 'Beneficiary'} ${formatKobo(i.allocated_kobo)}`)
                                                    .join(', '), ". A sent payout cannot be undone here."] }))] })] })), waiting > 0 && (_jsxs("p", { role: "note", className: "rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900", children: ["This splits your oldest unsplit salary only. ", waitingText, " will still be waiting; each is split on its own, automatically within a few minutes."] })), _jsxs("div", { className: "grid grid-cols-3 gap-2.5", children: [_jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-3", children: [_jsx("p", { className: "text-[11px] text-slate-500", children: isBalance ? 'Leftover Balance' : 'Salary Payment' }), _jsx("p", { className: "mt-1 text-base font-bold text-slate-900", children: formatKobo(preview.plan.base_amount_kobo) }), !isBalance && preview.plan.salary_paid_at && (_jsxs("p", { className: "mt-0.5 text-[10px] text-slate-500", children: ["Paid ", formatDateShort(preview.plan.salary_paid_at)] })), !isBalance && preview.plan.salary_balance_kobo != null && (_jsxs("p", { className: "mt-0.5 text-[10px] text-slate-500", children: ["Account balance ", formatKobo(preview.plan.salary_balance_kobo)] }))] }), _jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-3", children: [_jsx("p", { className: "text-[11px] text-slate-500", children: "Will Allocate" }), _jsx("p", { className: "mt-1 text-base font-bold text-[#24A0ED]", children: formatKobo(totalAllocated) })] }), _jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-[#F8FBFF] p-3", children: [_jsx("p", { className: "text-[11px] text-slate-500", children: isBalance ? 'Stays in Salary Account' : 'Left From This Salary' }), _jsx("p", { className: "mt-1 text-base font-bold text-emerald-600", children: formatKobo(preview.plan.remaining_kobo) })] })] }), _jsx("div", { className: "max-h-64 space-y-2 overflow-y-auto pr-1", children: preview.plan.items.map((item) => {
                                const skipped = item.allocated_kobo === 0;
                                const isWallet = item.destination_type === 'wallet';
                                const title = item.rule_name || ruleName(item.rule_id);
                                const dest = item.destination_name ?? 'Unavailable destination';
                                return (_jsxs("div", { className: `flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${skipped ? 'border-amber-200 bg-amber-50/70' : 'border-slate-200 bg-white'}`, children: [_jsxs("div", { className: "flex min-w-0 items-center gap-2.5", children: [skipped ? (_jsx(AlertTriangle, { className: "h-4 w-4 shrink-0 text-amber-600" })) : (_jsx(CheckCircle2, { className: "h-4 w-4 shrink-0 text-emerald-500" })), _jsxs("div", { className: "min-w-0", children: [_jsxs("p", { className: "truncate text-xs font-semibold text-slate-900", children: ["#", item.ordinal, " ", title, skipped ? ' (Skipped)' : ''] }), _jsxs("p", { className: "truncate text-[11px] text-slate-500", children: [isWallet ? 'Wallet' : 'Bank payout', " \u00B7 ", dest, item.destination_detail ? ` (${item.destination_detail})` : ''] }), _jsx("p", { className: "text-[11px] text-slate-500", children: skipped
                                                                ? skipReason(item.reason, item.requested_kobo, item.available_before_kobo)
                                                                : isWallet && item.destination_balance_kobo != null
                                                                    ? `Balance ${formatKobo(item.destination_balance_kobo)} → ${formatKobo(item.destination_balance_after_kobo ?? item.destination_balance_kobo)}`
                                                                    : 'Sent to the beneficiary bank account' })] })] }), _jsx("span", { className: "shrink-0 text-xs font-bold text-slate-900", children: formatKobo(item.allocated_kobo) })] }, item.rule_id));
                            }) }), paysNothing && (_jsx("p", { role: "note", className: "rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800", children: "No rule can be paid. Confirming records this salary as split with every rule skipped; the money stays in your salary account." })), preview.blockers.length > 0 && (_jsx("div", { className: "rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800", children: preview.blockers.map((b) => (_jsx("p", { children: b }, b))) }))] })), error && (_jsx("div", { className: "rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700", children: error })), _jsxs("div", { className: "flex items-center gap-3 pt-1", children: [_jsx("button", { type: "button", onClick: onClose, className: "flex-1 rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50", children: "Cancel" }), _jsxs("button", { type: "button", disabled: !preview || preview.blockers.length > 0 || running, onClick: () => void handleLiveRun(), className: "inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-2.5 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:cursor-not-allowed disabled:opacity-50", children: [_jsx(Play, { className: "h-4 w-4 fill-current" }), running ? 'Running…' : confirmLabel] })] })] })) }));
};
