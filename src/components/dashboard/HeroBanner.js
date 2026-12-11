import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { Play, Plus, Upload } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
export const HeroBanner = ({ onExportCsv, onCreateWallet, onAddBeneficiary, onRunSplit, }) => {
    const { state } = useAppState();
    // The button stays usable when this is false: the dialog previews again and explains why.
    const nothingToRun = state.dashboard?.run_now.available === false;
    const todayFormatted = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
    return (_jsx("section", { className: "hero-gradient relative overflow-hidden text-white", children: _jsx("div", { className: "mx-auto max-w-[1320px] px-4 pb-8 pt-6 sm:px-6", children: _jsxs("div", { className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", children: [_jsxs("div", { children: [_jsxs("h1", { className: "text-2xl font-semibold tracking-tight sm:text-[28px]", children: [greeting, ", ", state.user.firstName, "!"] }), _jsx("p", { className: "mt-1 text-xs text-slate-300", children: todayFormatted })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-2.5", children: [_jsxs("button", { type: "button", onClick: onExportCsv, className: "inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-medium text-white hover:bg-white/10", children: ["Export", _jsx(Upload, { className: "h-3.5 w-3.5" })] }), _jsxs("button", { type: "button", onClick: onCreateWallet, className: "inline-flex items-center gap-1.5 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#1B8CD4]", children: [_jsx(Plus, { className: "h-3.5 w-3.5" }), "Create Wallet"] }), _jsxs("button", { type: "button", onClick: onAddBeneficiary, className: "inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-white/20", children: [_jsx(Plus, { className: "h-3.5 w-3.5" }), "Add Beneficiary"] }), _jsxs("button", { type: "button", onClick: onRunSplit, title: nothingToRun ? 'Nothing can be split right now' : undefined, className: `inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm ${nothingToRun ? 'border border-white/20 bg-white/10 hover:bg-white/20' : 'bg-emerald-500 hover:bg-emerald-600'}`, children: [_jsx(Play, { className: "h-3.5 w-3.5 fill-current" }), "Run Split Now"] })] })] }) }) }));
};
