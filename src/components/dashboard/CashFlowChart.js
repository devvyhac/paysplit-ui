import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { formatKobo } from '../../lib/money';
/** The last `count` calendar months, with the successful amounts from the backend's history. */
function monthlyTotals(transactions, count) {
    const today = new Date();
    return Array.from({ length: count }, (_, index) => {
        const month = new Date(today.getFullYear(), today.getMonth() - (count - 1 - index), 1);
        const sum = (kind) => transactions
            .filter((t) => {
            const date = new Date(t.dateIso);
            return (t.kind === kind &&
                t.status === 'Success' &&
                date.getFullYear() === month.getFullYear() &&
                date.getMonth() === month.getMonth());
        })
            .reduce((total, t) => total + t.amountKobo, 0);
        return {
            label: month.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
            walletKobo: sum('WALLET_SPLIT'),
            beneficiaryKobo: sum('BENEFICIARY_PAYOUT'),
        };
    });
}
export const CashFlowChart = ({ transactions, headlineBalanceKobo, }) => {
    const [hoveredIdx, setHoveredIdx] = useState(null);
    const [range, setRange] = useState('6M');
    const bars = useMemo(() => monthlyTotals(transactions, range === '6M' ? 6 : 12), [transactions, range]);
    const activeIdx = hoveredIdx !== null && hoveredIdx < bars.length ? hoveredIdx : bars.length - 1;
    const maxWallet = Math.max(1, ...bars.map((b) => b.walletKobo));
    const maxBen = Math.max(1, ...bars.map((b) => b.beneficiaryKobo));
    const activeBar = bars[activeIdx];
    return (_jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card", children: [_jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-sm font-medium text-slate-700", children: "Salary Allocation & Split Cash Flow" }), _jsxs("div", { className: "mt-1.5 flex items-baseline gap-2.5", children: [_jsx("span", { className: "text-2xl font-bold text-slate-900", children: headlineBalanceKobo === null ? '—' : formatKobo(headlineBalanceKobo) }), _jsx("span", { className: "text-xs text-slate-400", children: "salary account balance" })] })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-4", children: [_jsxs("div", { className: "flex items-center gap-3 text-xs text-slate-600", children: [_jsxs("span", { className: "inline-flex items-center gap-1.5", children: [_jsx("span", { className: "h-2 w-2 rounded-full bg-[#24A0ED]" }), "Wallets"] }), _jsxs("span", { className: "inline-flex items-center gap-1.5", children: [_jsx("span", { className: "h-2 w-2 rounded-full bg-slate-900" }), "Beneficiaries"] })] }), _jsxs("select", { value: range, onChange: (e) => setRange(e.target.value), className: "rounded-xl border border-[#E4E4E4] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none", children: [_jsx("option", { value: "6M", children: "Last 6 Months" }), _jsx("option", { value: "12M", children: "Last 12 Months" })] })] })] }), _jsxs("div", { className: "relative mt-6", children: [_jsx("div", { className: "grid h-60 auto-cols-fr grid-flow-col items-center gap-3 border-b border-slate-100 pb-4", children: bars.map((bar, idx) => {
                            const topPct = Math.round((bar.walletKobo / maxWallet) * 85);
                            const botPct = Math.round((bar.beneficiaryKobo / maxBen) * 70);
                            const isHovered = activeIdx === idx;
                            return (_jsxs("button", { type: "button", onMouseEnter: () => setHoveredIdx(idx), onClick: () => setHoveredIdx(idx), className: "group relative flex h-full flex-col items-center justify-center focus:outline-none", children: [_jsx("div", { className: "flex h-1/2 w-full items-end justify-center pb-1", children: _jsx("div", { className: `w-full max-w-[44px] rounded-t-lg border-t-2 transition-all ${isHovered
                                                ? 'border-[#24A0ED] bg-gradient-to-b from-[#24A0ED] to-[#5BB9F4]'
                                                : 'border-[#24A0ED] bg-gradient-to-b from-[#DDF1FE] to-white'}`, style: { height: `${topPct}%` } }) }), _jsx("div", { className: "w-full border-t border-dashed border-slate-300" }), _jsx("div", { className: "flex h-1/2 w-full items-start justify-center pt-1", children: _jsx("div", { className: `w-full max-w-[44px] rounded-b-lg border-b-2 transition-all ${isHovered
                                                ? 'border-slate-900 bg-slate-900'
                                                : 'border-slate-800 bg-gradient-to-t from-slate-200/80 to-white'}`, style: { height: `${botPct}%` } }) }), _jsx("span", { className: `mt-2 text-[11px] ${isHovered ? 'font-semibold text-slate-900' : 'text-slate-500'}`, children: bar.label })] }, bar.label));
                        }) }), transactions.length > 0 && activeBar && (_jsxs("div", { className: "mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E4E4] bg-[#F8FBFF] px-3.5 py-2 text-xs", children: [_jsxs("span", { className: "font-medium text-slate-700", children: [activeBar.label, " Snapshot"] }), _jsxs("div", { className: "flex items-center gap-4", children: [_jsxs("span", { className: "font-semibold text-[#24A0ED]", children: ["+", formatKobo(activeBar.walletKobo), " ", _jsx("span", { className: "font-normal text-slate-500", children: "Wallets" })] }), _jsxs("span", { className: "font-semibold text-slate-900", children: ["-", formatKobo(activeBar.beneficiaryKobo), " ", _jsx("span", { className: "font-normal text-slate-500", children: "Beneficiaries" })] })] })] }))] })] }));
};
