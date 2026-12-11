import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { ChevronRight, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { summarizeSplit } from '../../lib/lastSplit';
import { formatKobo } from '../../lib/money';
export const KpiRow = ({ onOpenAccountDetails }) => {
    const { state, dashboardError } = useAppState();
    const { dashboard } = state;
    const [hideBalance, setHideBalance] = useState(false);
    const activeRulesCount = state.rules.filter((r) => r.status === 'ACTIVE').length;
    const split = summarizeSplit(state.lastSplit);
    const allocationPercent = split.baseKobo > 0 ? Math.round((split.allocatedKobo * 100) / split.baseKobo) : 0;
    // Never show zero for a figure the API has not given us.
    const missing = dashboardError ? 'Unavailable' : 'Loading…';
    const money = (kobo) => (kobo === undefined ? missing : formatKobo(kobo));
    const nextPaydayLabel = !dashboard
        ? missing
        : dashboard.next_expected_salary_date
            ? new Date(`${dashboard.next_expected_salary_date}T00:00:00`).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
            })
            : '-';
    const awaitedLabel = dashboard?.salary_awaited_since
        ? new Date(`${dashboard.salary_awaited_since}T00:00:00`).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
        })
        : null;
    const fundStatusReady = (dashboard?.remaining_salary_kobo ?? 0) > 0;
    const walletCount = dashboard?.wallets.length ?? 0;
    return (_jsxs("div", { className: "grid grid-cols-1 gap-4 lg:grid-cols-12", children: [_jsxs("div", { className: "flex flex-col justify-between rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card lg:col-span-4", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-medium text-slate-600", children: "Salary Account Balance" }), _jsxs("div", { className: "mt-2.5 flex items-center gap-3", children: [_jsx("span", { className: "text-3xl font-bold tracking-tight text-slate-900", children: dashboard && hideBalance ? '₦••••••' : money(dashboard?.remaining_salary_kobo) }), _jsx("button", { type: "button", onClick: () => setHideBalance((v) => !v), "aria-label": "Toggle balance visibility", className: "rounded-full p-1 text-slate-500 hover:bg-slate-100", children: hideBalance ? _jsx(EyeOff, { className: "h-4 w-4" }) : _jsx(Eye, { className: "h-4 w-4" }) })] })] }), _jsx("div", { className: "mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500", children: _jsx("button", { type: "button", onClick: onOpenAccountDetails, className: "font-medium text-[#24A0ED] hover:underline", children: "Salary Account Setup" }) })] }), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8", children: [_jsxs(Link, { to: "/split-rules", className: "ice-card group flex flex-col justify-between rounded-2xl p-5 transition hover:border-[#24A0ED]/40", children: [_jsxs("div", { className: "flex items-center justify-between text-xs font-medium text-slate-600", children: [_jsx("span", { children: "Last Split Allocated" }), _jsx(ChevronRight, { className: "h-4 w-4 text-slate-400 group-hover:text-[#24A0ED]" })] }), _jsx("p", { className: "mt-3 text-2xl font-bold text-slate-900", children: formatKobo(split.allocatedKobo) }), _jsxs("div", { className: "mt-3 flex items-center justify-between text-xs", children: [_jsx("span", { className: "text-slate-500", children: activeRulesCount > 0 ? `${activeRulesCount} active rules` : 'No set rule' }), _jsx("span", { className: "font-medium text-emerald-600", children: allocationPercent > 0 ? `${allocationPercent}% of ${split.baseLabel}` : '-' })] })] }), _jsxs(Link, { to: "/destinations", className: "ice-card group flex flex-col justify-between rounded-2xl p-5 transition hover:border-[#24A0ED]/40", children: [_jsxs("div", { className: "flex items-center justify-between text-xs font-medium text-slate-600", children: [_jsx("span", { children: "Total in Wallets" }), _jsx(ChevronRight, { className: "h-4 w-4 text-slate-400 group-hover:text-[#24A0ED]" })] }), _jsx("p", { className: "mt-3 text-2xl font-bold text-slate-900", children: money(dashboard?.total_wallet_balance_kobo) }), _jsxs("div", { className: "mt-3 flex items-center justify-between text-xs", children: [_jsx("span", { className: "text-slate-500", children: "Active wallets" }), _jsx("span", { className: "font-medium text-slate-800", children: !dashboard ? '-' : walletCount > 0 ? `${walletCount} Target wallets` : 'No wallet created' })] })] }), _jsxs(Link, { to: "/split-rules", className: "ice-card group flex flex-col justify-between rounded-2xl p-5 transition hover:border-[#24A0ED]/40", children: [_jsxs("div", { className: "flex items-center justify-between text-xs font-medium text-slate-600", children: [_jsx("span", { children: "Next Expected Salary" }), _jsx(ChevronRight, { className: "h-4 w-4 text-slate-400 group-hover:text-[#24A0ED]" })] }), _jsx("p", { className: "mt-3 text-2xl font-bold text-slate-900", children: nextPaydayLabel }), awaitedLabel && (_jsxs("p", { role: "status", className: "mt-1 text-xs font-medium text-amber-700", children: ["Salary expected ", awaitedLabel, " is still awaited"] })), _jsxs("div", { className: "mt-3 flex items-center justify-between text-xs", children: [_jsx("span", { className: "text-slate-500", children: "Fund Status:" }), _jsx("span", { className: `rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${!dashboard
                                            ? 'bg-slate-100 text-slate-500'
                                            : fundStatusReady
                                                ? 'bg-emerald-50 text-emerald-700'
                                                : 'bg-rose-50 text-rose-600'}`, children: !dashboard ? '-' : fundStatusReady ? 'Ready' : 'Unavailable' })] })] })] }), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-12", children: [_jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card", children: [_jsx("p", { className: "text-xs font-medium text-slate-600", children: "Salary Received (all time)" }), _jsx("p", { className: "mt-3 text-2xl font-bold text-slate-900", children: money(dashboard?.salary_received_kobo) }), _jsx("p", { className: "mt-3 text-xs text-slate-500", children: !dashboard ? '-' : dashboard.salary_received_kobo > 0 ? 'Confirmed salary payments' : 'No salary received yet' })] }), _jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card", children: [_jsx("p", { className: "text-xs font-medium text-slate-600", children: "Allocated (all time)" }), _jsx("p", { className: "mt-3 text-2xl font-bold text-slate-900", children: money(dashboard?.allocated_kobo) }), _jsx("p", { className: "mt-3 text-xs text-slate-500", children: dashboard
                                    ? `${formatKobo(dashboard.wallet_allocated_kobo)} to wallets · ${formatKobo(dashboard.beneficiary_paid_kobo)} paid to beneficiaries`
                                    : '-' }), !!dashboard?.wallet_returned_kobo && (_jsxs("p", { className: "mt-1 text-xs text-slate-500", children: [formatKobo(dashboard.wallet_returned_kobo), " later moved back from wallets"] }))] }), _jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card", children: [_jsx("p", { className: "text-xs font-medium text-slate-600", children: "Pending Payouts" }), _jsx("p", { className: "mt-3 text-2xl font-bold text-slate-900", children: money(dashboard?.pending_payouts_kobo) }), _jsx("p", { className: "mt-3 text-xs text-slate-500", children: !dashboard
                                    ? '-'
                                    : dashboard.pending_payouts_kobo > 0
                                        ? 'In progress, not counted as allocated yet'
                                        : 'No payouts in progress' })] })] })] }));
};
