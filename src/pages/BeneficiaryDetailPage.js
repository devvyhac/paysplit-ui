import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { ArrowLeft, Pencil, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { AddBeneficiaryModal } from '../components/modals/AddBeneficiaryModal';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { SplitRuleModal } from '../components/modals/SplitRuleModal';
import { useAppState } from '../context/AppStateContext';
import { formatDateTimeBadge, formatKobo, maskAccountNumber } from '../lib/money';
export const BeneficiaryDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { state } = useAppState();
    const beneficiary = state.beneficiaries.find((b) => b.id === id);
    const linkedRule = state.rules.find((r) => r.beneficiaryId === id);
    const [editOpen, setEditOpen] = useState(false);
    const [ruleOpen, setRuleOpen] = useState(false);
    const [selectedTx, setSelectedTx] = useState(null);
    const txs = useMemo(() => state.transactions.filter((t) => t.beneficiaryId === id), [state.transactions, id]);
    if (!beneficiary) {
        return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-10 sm:px-6 text-center", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: "Beneficiary not found" }), _jsx("button", { type: "button", onClick: () => navigate('/destinations?tab=beneficiary'), className: "mt-3 rounded-xl bg-[#24A0ED] px-4 py-2 text-xs font-semibold text-white", children: "Back to Beneficiaries" })] }));
    }
    return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Destinations", breadcrumbs: [
                    { label: 'Dashboard', to: '/dashboard' },
                    { label: 'Beneficiaries', to: '/destinations?tab=beneficiary' },
                    { label: beneficiary.name },
                ] }), _jsxs("div", { className: "space-y-5 rounded-3xl border border-[#E4E4E4] bg-white p-5 shadow-card", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3", children: [_jsxs("button", { type: "button", onClick: () => navigate('/destinations?tab=beneficiary'), className: "inline-flex items-center gap-2 text-lg font-semibold text-slate-900 hover:text-[#24A0ED]", children: [_jsx(ArrowLeft, { className: "h-4 w-4" }), beneficiary.name] }), _jsxs("button", { type: "button", onClick: () => setEditOpen(true), className: "inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50", children: [_jsx(Pencil, { className: "h-3.5 w-3.5" }), "Edit Beneficiary"] })] }), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-3", children: [_jsxs("div", { className: "ice-card rounded-2xl p-5", children: [_jsx("p", { className: "text-xs text-slate-600", children: "Bank & Account" }), _jsx("p", { className: "mt-2 text-lg font-bold text-slate-900", children: beneficiary.bankName }), _jsx("p", { className: "mt-1 font-mono text-xs text-slate-500", children: maskAccountNumber(beneficiary.accountNumber) })] }), _jsxs("div", { className: "ice-card rounded-2xl p-5", children: [_jsx("p", { className: "text-xs text-slate-600", children: "Total Disbursed" }), _jsx("p", { className: "mt-2 text-2xl font-bold text-slate-900", children: formatKobo(beneficiary.totalSentKobo) }), _jsxs("p", { className: "mt-1 text-xs text-slate-500", children: ["Category: ", beneficiary.category] })] }), _jsxs("div", { className: "ice-card rounded-2xl p-5", children: [_jsx("p", { className: "text-xs text-slate-600", children: "Linked Split Rule" }), _jsx("p", { className: "mt-2 text-base font-bold text-slate-900", children: linkedRule
                                            ? linkedRule.ruleType === 'PERCENT_OF_SALARY'
                                                ? `${linkedRule.value}% (${linkedRule.name})`
                                                : `${formatKobo(linkedRule.value)} (${linkedRule.name})`
                                            : 'No rule attached' }), _jsxs("button", { type: "button", onClick: () => setRuleOpen(true), className: "mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#24A0ED] hover:underline", children: [_jsx(RefreshCw, { className: "h-3 w-3" }), linkedRule ? 'Reconfigure Rule' : 'Attach Rule'] })] })] }), _jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-4", children: [_jsx("h3", { className: "mb-3 text-sm font-semibold text-slate-900", children: "Payout History" }), txs.length === 0 ? (_jsx("p", { className: "py-10 text-center text-xs text-slate-500", children: "No payouts sent to this beneficiary yet." })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-xs", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-100 text-[11px] font-medium text-slate-400", children: [_jsx("th", { className: "py-2.5 pr-3", children: "Reference" }), _jsx("th", { className: "py-2.5 px-3", children: "Date" }), _jsx("th", { className: "py-2.5 px-3", children: "Status" }), _jsx("th", { className: "py-2.5 pl-3 text-right", children: "Amount" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: txs.map((tx) => (_jsxs("tr", { onClick: () => setSelectedTx(tx), className: "cursor-pointer hover:bg-slate-50", children: [_jsx("td", { className: "py-3 pr-3 font-mono text-[11px] text-slate-600", children: tx.reference }), _jsx("td", { className: "py-3 px-3 text-slate-500", children: formatDateTimeBadge(tx.dateIso) }), _jsx("td", { className: "py-3 px-3", children: _jsx("span", { className: "rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700", children: tx.status }) }), _jsx("td", { className: "py-3 pl-3 text-right font-semibold text-rose-600", children: formatKobo(tx.signedDisplayKobo, { showPlus: true }) })] }, tx.id))) })] }) }))] })] }), _jsx(AddBeneficiaryModal, { open: editOpen, onClose: () => setEditOpen(false), editingBeneficiary: beneficiary }), _jsx(SplitRuleModal, { open: ruleOpen, onClose: () => setRuleOpen(false), editingRule: linkedRule ?? null, presetBeneficiaryId: beneficiary.id }), _jsx(ReceiptModal, { open: !!selectedTx, onClose: () => setSelectedTx(null), transaction: selectedTx })] }));
};
