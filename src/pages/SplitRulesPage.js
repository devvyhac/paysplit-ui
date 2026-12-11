import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { Pause, Pencil, Play, Plus, Search, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { RunSplitModal } from '../components/modals/RunSplitModal';
import { SplitRuleModal } from '../components/modals/SplitRuleModal';
import { useAppState } from '../context/AppStateContext';
import { summarizeSplit } from '../lib/lastSplit';
import { formatDateTimeBadge, formatKobo } from '../lib/money';
const SEGMENT_COLORS = [
    'bg-[#24A0ED]',
    'bg-[#38BDF8]',
    'bg-slate-900',
    'bg-[#0C4A6E]',
    'bg-[#1E3A8A]',
    'bg-indigo-500',
];
const DOT_COLORS = [
    'bg-[#24A0ED]',
    'bg-[#38BDF8]',
    'bg-slate-900',
    'bg-[#0C4A6E]',
    'bg-[#1E3A8A]',
    'bg-indigo-500',
];
export const SplitRulesPage = () => {
    const { state, toggleRuleStatus, deleteRule } = useAppState();
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [search, setSearch] = useState('');
    const [ruleModalOpen, setRuleModalOpen] = useState(false);
    const [editingRule, setEditingRule] = useState(null);
    const [runSplitOpen, setRunSplitOpen] = useState(false);
    const [toast, setToast] = useState(null);
    const [actionError, setActionError] = useState(null);
    const run = async (action) => {
        setActionError(null);
        const res = await action;
        if (!res.ok)
            setActionError(res.error ?? 'Something went wrong.');
    };
    const { lastSplit } = state;
    const split = summarizeSplit(lastSplit);
    const allocPct = split.baseKobo > 0 ? Math.round((split.allocatedKobo * 100) / split.baseKobo) : 0;
    const segments = (lastSplit?.items ?? []).filter((item) => item.allocated_kobo > 0 && (item.status === 'success' || item.status === 'pending'));
    const getDestinationLabel = (rule) => {
        if (rule.destinationType === 'WALLET') {
            const w = state.wallets.find((item) => item.id === rule.targetWalletId);
            return w ? `${w.name} (wallet)` : 'Wallet';
        }
        const b = state.beneficiaries.find((item) => item.id === rule.beneficiaryId);
        return b ? `${b.name} (${b.bankName})` : 'Beneficiary';
    };
    const filteredRules = useMemo(() => {
        return [...state.rules]
            .sort((a, b) => a.priority - b.priority)
            .filter((r) => (statusFilter === 'ALL' ? true : r.status === statusFilter))
            .filter((r) => {
            if (!search.trim())
                return true;
            const q = search.toLowerCase();
            return r.name.toLowerCase().includes(q) || getDestinationLabel(r).toLowerCase().includes(q);
        });
    }, [state.rules, statusFilter, search, state.wallets, state.beneficiaries]);
    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(null), 4500);
    };
    return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Split Rules", breadcrumbs: [{ label: 'Dashboard', to: '/dashboard' }, { label: 'Split Rules' }], actions: _jsxs(_Fragment, { children: [_jsxs("button", { type: "button", onClick: () => setRunSplitOpen(true), className: "inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-600", children: [_jsx(Play, { className: "h-3.5 w-3.5 fill-current" }), "Run Split Now"] }), _jsxs("button", { type: "button", onClick: () => {
                                setEditingRule(null);
                                setRuleModalOpen(true);
                            }, className: "inline-flex items-center gap-1.5 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]", children: [_jsx(Plus, { className: "h-3.5 w-3.5" }), "Add New Rule"] })] }) }), actionError && (_jsxs("div", { className: "mb-4 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800", children: [_jsx("span", { children: actionError }), _jsx("button", { type: "button", onClick: () => setActionError(null), className: "underline", children: "Dismiss" })] })), toast && (_jsxs("div", { className: "mb-4 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900", children: [_jsx("span", { children: toast }), _jsx("button", { type: "button", onClick: () => setToast(null), className: "text-emerald-700 underline", children: "Dismiss" })] })), _jsxs("div", { className: "ice-card mb-6 rounded-3xl p-6", children: [_jsxs("div", { className: "flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between", children: [_jsxs("div", { children: [_jsxs("p", { className: "text-xs font-medium text-slate-500", children: [split.baseLabel, " In Last Split"] }), _jsx("p", { className: "mt-1 text-3xl font-bold tracking-tight text-slate-900", children: formatKobo(split.baseKobo) })] }), _jsxs("div", { className: "flex items-center gap-8", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-slate-500", children: "Allocated" }), _jsx("p", { className: "mt-1 text-lg font-bold text-slate-900", children: formatKobo(split.allocatedKobo) })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-slate-500", children: "Left Unallocated" }), _jsx("p", { className: "mt-1 text-lg font-bold text-emerald-600", children: formatKobo(split.remainingKobo) })] })] })] }), _jsxs("div", { className: "mt-6", children: [_jsxs("div", { className: "mb-2 flex items-center justify-between text-xs", children: [_jsxs("span", { className: "text-slate-600", children: ["Allocation Progress: ", _jsxs("strong", { className: "text-slate-900", children: [allocPct, "% of ", split.baseLabel] })] }), _jsxs("span", { className: "text-slate-500", children: [formatKobo(split.remainingKobo), " unallocated"] })] }), _jsx("div", { className: "flex h-5 w-full overflow-hidden rounded-full bg-slate-200/70", children: segments.map((item, idx) => {
                                    const widthPct = split.baseKobo > 0 ? Math.max(2, (item.allocated_kobo * 100) / split.baseKobo) : 0;
                                    return (_jsx("div", { title: `${item.rule_name ?? 'Rule'}: ${formatKobo(item.allocated_kobo)}`, className: `striped-progress h-full transition-all ${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]}`, style: { width: `${widthPct}%` } }, item.rule_id));
                                }) }), _jsxs("div", { className: "mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700", children: [segments.map((item, idx) => (_jsxs("span", { className: "inline-flex items-center gap-1.5", children: [_jsx("span", { className: `h-2 w-2 rounded-full ${DOT_COLORS[idx % DOT_COLORS.length]}` }), item.rule_name ?? 'Rule'] }, item.rule_id))), _jsxs("span", { className: "inline-flex items-center gap-1.5 text-slate-500", children: [_jsx("span", { className: "h-2 w-2 rounded-full bg-slate-300" }), "Spend Balance"] })] })] })] }), _jsxs("div", { className: "rounded-3xl border border-[#E4E4E4] bg-white p-5 shadow-card", children: [_jsxs("div", { className: "mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsx("h2", { className: "text-sm font-semibold text-slate-900", children: "All Salary Rules" }), _jsxs("div", { className: "flex flex-wrap items-center gap-2.5", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" }), _jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "Search", className: "w-44 rounded-xl border border-[#E4E4E4] py-1.5 pl-8 pr-3 text-xs focus:border-[#24A0ED] focus:outline-none" })] }), _jsx("div", { className: "inline-flex rounded-xl border border-[#E4E4E4] bg-slate-50 p-0.5 text-xs", children: ['ALL', 'ACTIVE', 'PAUSED'].map((st) => (_jsx("button", { type: "button", onClick: () => setStatusFilter(st), className: `rounded-lg px-3 py-1 font-medium capitalize ${statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`, children: st.toLowerCase() }, st))) })] })] }), filteredRules.length === 0 ? (_jsxs("div", { className: "rounded-2xl border border-dashed border-slate-200 py-12 text-center", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: "No split rules found" }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Add a priority split rule to automate allocations to your wallets and beneficiaries." })] })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-xs", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-100 text-[11px] font-medium text-slate-400", children: [_jsx("th", { className: "py-2.5 pr-3", children: "Priority" }), _jsx("th", { className: "py-2.5 px-3", children: "Rule Name" }), _jsx("th", { className: "py-2.5 px-3", children: "Destination" }), _jsx("th", { className: "py-2.5 px-3", children: "Method" }), _jsx("th", { className: "py-2.5 px-3", children: "Date Created" }), _jsx("th", { className: "py-2.5 px-3", children: "Last Split" }), _jsx("th", { className: "py-2.5 px-3", children: "Status" }), _jsx("th", { className: "py-2.5 pl-3 text-right", children: "Action" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: filteredRules.map((rule) => {
                                        const lastItem = lastSplit?.items.find((item) => item.rule_id === rule.id);
                                        return (_jsxs("tr", { className: "hover:bg-slate-50/80", children: [_jsxs("td", { className: "py-3.5 pr-3 font-semibold text-slate-500", children: ["#", rule.priority] }), _jsx("td", { className: "py-3.5 px-3 font-medium text-slate-900", children: rule.name }), _jsx("td", { className: "py-3.5 px-3 text-slate-700", children: getDestinationLabel(rule) }), _jsx("td", { className: "py-3.5 px-3 font-medium text-slate-800", children: rule.ruleType === 'PERCENT_OF_SALARY'
                                                        ? `${rule.value}%`
                                                        : formatKobo(rule.value) }), _jsx("td", { className: "py-3.5 px-3 text-slate-500", children: formatDateTimeBadge(rule.createdAt) }), _jsx("td", { className: "py-3.5 px-3 text-slate-700", children: !lastItem ? ('—') : lastItem.status === 'success' ? (formatKobo(lastItem.allocated_kobo)) : (_jsxs("span", { className: "capitalize", children: [formatKobo(lastItem.requested_kobo), " \u00B7 ", lastItem.status] })) }), _jsx("td", { className: "py-3.5 px-3", children: _jsx("span", { className: `rounded-full px-2 py-0.5 text-[11px] font-medium ${rule.status === 'ACTIVE'
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-slate-100 text-slate-600'}`, children: rule.status === 'ACTIVE' ? 'Active' : 'Paused' }) }), _jsx("td", { className: "py-3.5 pl-3", children: _jsxs("div", { className: "flex items-center justify-end gap-1.5", children: [_jsx("button", { type: "button", title: rule.status === 'ACTIVE' ? 'Pause rule' : 'Resume rule', onClick: () => void run(toggleRuleStatus(rule.id)), className: "rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900", children: rule.status === 'ACTIVE' ? (_jsx(Pause, { className: "h-3.5 w-3.5" })) : (_jsx(Play, { className: "h-3.5 w-3.5" })) }), _jsx("button", { type: "button", title: "Edit rule", onClick: () => {
                                                                    setEditingRule(rule);
                                                                    setRuleModalOpen(true);
                                                                }, className: "rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900", children: _jsx(Pencil, { className: "h-3.5 w-3.5" }) }), _jsx("button", { type: "button", title: "Delete rule", onClick: () => void run(deleteRule(rule.id)), className: "rounded-lg p-1.5 text-rose-500 hover:bg-rose-50", children: _jsx(Trash2, { className: "h-3.5 w-3.5" }) })] }) })] }, rule.id));
                                    }) })] }) }))] }), _jsx(SplitRuleModal, { open: ruleModalOpen, onClose: () => setRuleModalOpen(false), editingRule: editingRule }), _jsx(RunSplitModal, { open: runSplitOpen, onClose: () => setRunSplitOpen(false), onExecuted: showToast })] }));
};
