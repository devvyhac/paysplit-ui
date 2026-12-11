import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Activity, Briefcase, Plane, Shield, Sparkles } from 'lucide-react';
import { formatDateShort, formatKobo } from '../lib/money';
export const WALLET_STYLE_MAP = {
    green: {
        bg: 'bg-gradient-to-br from-[#EAFDF0] via-[#F4FEF7] to-white',
        iconBg: 'bg-emerald-500',
        border: 'border-emerald-100',
    },
    red: {
        bg: 'bg-gradient-to-br from-[#FFF0EE] via-[#FFF8F7] to-white',
        iconBg: 'bg-rose-500',
        border: 'border-rose-100',
    },
    purple: {
        bg: 'bg-gradient-to-br from-[#F4EEFF] via-[#FAF7FF] to-white',
        iconBg: 'bg-violet-500',
        border: 'border-violet-100',
    },
    blue: {
        bg: 'bg-gradient-to-br from-[#EAF6FF] via-[#F4FAFF] to-white',
        iconBg: 'bg-[#24A0ED]',
        border: 'border-sky-100',
    },
    amber: {
        bg: 'bg-gradient-to-br from-[#FFF7E6] via-[#FFFCF4] to-white',
        iconBg: 'bg-amber-500',
        border: 'border-amber-100',
    },
};
export function getWalletCategoryIcon(category) {
    const lower = category.toLowerCase();
    if (lower.includes('vacat') || lower.includes('trip'))
        return Plane;
    if (lower.includes('emerg'))
        return Activity;
    if (lower.includes('invest') || lower.includes('wealth'))
        return Briefcase;
    if (lower.includes('rent') || lower.includes('hous'))
        return Shield;
    return Sparkles;
}
export const WalletCompactRow = ({ wallet, onClick }) => {
    const styles = WALLET_STYLE_MAP[wallet.color] ?? WALLET_STYLE_MAP.blue;
    const Icon = getWalletCategoryIcon(wallet.category);
    return (_jsxs("button", { type: "button", onClick: onClick, className: `flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition hover:shadow-sm ${styles.bg} ${styles.border}`, children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: `flex h-10 w-10 items-center justify-center rounded-xl text-white ${styles.iconBg}`, children: _jsx(Icon, { className: "h-5 w-5" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold text-slate-900", children: wallet.name }), _jsx("p", { className: "text-xs text-slate-500", children: wallet.category })] })] }), _jsx("span", { className: "text-sm font-bold text-slate-900", children: formatKobo(wallet.balanceKobo) })] }));
};
export const WalletGoalCard = ({ wallet, onView }) => {
    const styles = WALLET_STYLE_MAP[wallet.color] ?? WALLET_STYLE_MAP.blue;
    const Icon = getWalletCategoryIcon(wallet.category);
    const pct = wallet.targetKobo && wallet.targetKobo > 0
        ? Math.min(100, Math.round((wallet.balanceKobo * 100) / wallet.targetKobo))
        : null; // No target, no progress to report.
    return (_jsxs("div", { className: `flex flex-col justify-between rounded-2xl border p-5 transition hover:shadow-sm ${styles.bg} ${styles.border}`, children: [_jsxs("div", { className: "flex items-start justify-between gap-3", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: `flex h-11 w-11 items-center justify-center rounded-xl text-white ${styles.iconBg}`, children: _jsx(Icon, { className: "h-5 w-5" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold text-slate-900", children: wallet.name }), _jsx("p", { className: "text-xs text-slate-500", children: wallet.category })] })] }), _jsx("span", { className: "text-lg font-bold text-slate-900", children: formatKobo(wallet.balanceKobo) })] }), _jsxs("div", { className: "mt-5", children: [_jsxs("div", { className: "mb-1.5 flex items-center justify-between text-xs", children: [_jsxs("span", { className: "text-slate-500", children: ["Target: ", wallet.targetKobo ? formatKobo(wallet.targetKobo) : 'No limit'] }), pct !== null && _jsxs("span", { className: "font-semibold text-slate-900", children: [pct, "%"] })] }), pct !== null && (_jsx("div", { className: "relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70", children: _jsx("div", { className: "striped-progress h-full rounded-full bg-slate-900 transition-all", style: { width: `${pct}%` } }) }))] }), _jsxs("div", { className: "mt-5 flex items-center justify-between text-xs", children: [_jsxs("span", { className: "text-slate-400", children: ["Created: ", formatDateShort(wallet.createdAt)] }), _jsx("button", { type: "button", onClick: onView, className: "font-semibold text-slate-900 hover:text-[#24A0ED]", children: "View wallet \u2192" })] })] }));
};
