import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { AddBeneficiaryModal } from '../components/modals/AddBeneficiaryModal';
import { CreateWalletModal } from '../components/modals/CreateWalletModal';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { WalletGoalCard } from '../components/WalletCardTile';
import { useAppState } from '../context/AppStateContext';
import { formatDateTimeBadge, formatKobo, maskAccountNumber } from '../lib/money';
export const DestinationsPage = () => {
    const { state, deleteBeneficiary } = useAppState();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const initialTab = searchParams.get('tab') === 'beneficiary' ? 'beneficiary' : 'wallets';
    const [tab, setTab] = useState(initialTab);
    const [walletFlowFilter, setWalletFlowFilter] = useState('ALL');
    const [search, setSearch] = useState('');
    const [createWalletOpen, setCreateWalletOpen] = useState(false);
    const [actionError, setActionError] = useState(null);
    const [addBenOpen, setAddBenOpen] = useState(false);
    const [editingBen, setEditingBen] = useState(null);
    const [selectedTx, setSelectedTx] = useState(null);
    const switchTab = (next) => {
        setTab(next);
        setSearchParams(next === 'beneficiary' ? { tab: 'beneficiary' } : {});
    };
    const walletTransactions = useMemo(() => {
        return state.transactions
            .filter((t) => t.kind === 'WALLET_SPLIT' || t.kind === 'WALLET_TO_SALARY')
            .filter((t) => {
            if (walletFlowFilter === 'IN')
                return t.kind === 'WALLET_SPLIT';
            if (walletFlowFilter === 'OUT')
                return t.kind === 'WALLET_TO_SALARY';
            return true;
        })
            .filter((t) => {
            if (!search.trim())
                return true;
            const q = search.toLowerCase();
            return t.destinationLabel.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q);
        });
    }, [state.transactions, walletFlowFilter, search]);
    const filteredBeneficiaries = useMemo(() => {
        return state.beneficiaries
            .filter((b) => {
            if (!search.trim())
                return true;
            const q = search.toLowerCase();
            return (b.name.toLowerCase().includes(q) ||
                b.bankName.toLowerCase().includes(q) ||
                b.category.toLowerCase().includes(q));
        });
    }, [state.beneficiaries, search]);
    return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Destinations", breadcrumbs: [{ label: 'Dashboard', to: '/dashboard' }, { label: 'Destinations' }] }), actionError && (_jsxs("div", { className: "mb-4 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800", children: [_jsx("span", { children: actionError }), _jsx("button", { type: "button", onClick: () => setActionError(null), className: "underline", children: "Dismiss" })] })), _jsxs("div", { className: "rounded-3xl border border-[#E4E4E4] bg-white p-5 shadow-card", children: [_jsxs("div", { className: "mb-5 flex flex-wrap items-center justify-between gap-3", children: [_jsxs("div", { className: "inline-flex rounded-xl border border-[#E4E4E4] bg-slate-50 p-1 text-xs", children: [_jsx("button", { type: "button", onClick: () => switchTab('wallets'), className: `rounded-lg px-4 py-1.5 font-semibold transition ${tab === 'wallets' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`, children: "Wallets" }), _jsx("button", { type: "button", onClick: () => switchTab('beneficiary'), className: `rounded-lg px-4 py-1.5 font-semibold transition ${tab === 'beneficiary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`, children: "Beneficiary" })] }), tab === 'wallets' ? (_jsxs("button", { type: "button", onClick: () => setCreateWalletOpen(true), className: "inline-flex items-center gap-1.5 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]", children: [_jsx(Plus, { className: "h-3.5 w-3.5" }), "Create Wallet"] })) : (_jsxs("button", { type: "button", onClick: () => {
                                    setEditingBen(null);
                                    setAddBenOpen(true);
                                }, className: "inline-flex items-center gap-1.5 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]", children: [_jsx(Plus, { className: "h-3.5 w-3.5" }), "Add beneficiary"] }))] }), tab === 'wallets' ? (_jsxs("div", { className: "space-y-6", children: [state.wallets.length === 0 ? (_jsxs("div", { className: "rounded-2xl border border-dashed border-slate-200 py-14 text-center", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: "No wallets created yet" }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Create your first savings wallet to start routing salary splits." }), _jsx("button", { type: "button", onClick: () => setCreateWalletOpen(true), className: "mt-4 rounded-xl bg-[#24A0ED] px-4 py-2 text-xs font-semibold text-white", children: "Create Wallet" })] })) : (_jsx("div", { className: "grid grid-cols-1 gap-4 md:grid-cols-3", children: state.wallets.map((w) => (_jsx(WalletGoalCard, { wallet: w, onView: () => navigate(`/destinations/wallet/${w.id}`) }, w.id))) })), _jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-4", children: [_jsxs("div", { className: "mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsx("h3", { className: "text-sm font-semibold text-slate-900", children: "All Wallet Activity" }), _jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" }), _jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "Search", className: "w-40 rounded-xl border border-[#E4E4E4] py-1.5 pl-8 pr-3 text-xs focus:border-[#24A0ED] focus:outline-none" })] }), _jsx("div", { className: "inline-flex rounded-xl border border-[#E4E4E4] bg-slate-50 p-0.5 text-xs", children: [
                                                            { id: 'ALL', label: 'All' },
                                                            { id: 'IN', label: 'Money in' },
                                                            { id: 'OUT', label: 'Money out' },
                                                        ].map((f) => (_jsx("button", { type: "button", onClick: () => setWalletFlowFilter(f.id), className: `rounded-lg px-2.5 py-1 font-medium ${walletFlowFilter === f.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`, children: f.label }, f.id))) })] })] }), walletTransactions.length === 0 ? (_jsx("p", { className: "py-10 text-center text-xs text-slate-500", children: "No wallet activity recorded yet." })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-xs", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-100 text-[11px] font-medium text-slate-400", children: [_jsx("th", { className: "py-2.5 pr-3", children: "Reference" }), _jsx("th", { className: "py-2.5 px-3", children: "Destination" }), _jsx("th", { className: "py-2.5 px-3", children: "Category" }), _jsx("th", { className: "py-2.5 px-3", children: "Date" }), _jsx("th", { className: "py-2.5 px-3", children: "Status" }), _jsx("th", { className: "py-2.5 pl-3 text-right", children: "Amount" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: walletTransactions.map((tx) => (_jsxs("tr", { onClick: () => setSelectedTx(tx), className: "cursor-pointer hover:bg-slate-50", children: [_jsx("td", { className: "py-3 pr-3 font-mono text-[11px] text-slate-600", children: tx.reference }), _jsx("td", { className: "py-3 px-3 font-medium text-slate-900", children: tx.destinationLabel }), _jsx("td", { className: "py-3 px-3", children: _jsx("span", { className: "rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600", children: tx.category }) }), _jsx("td", { className: "py-3 px-3 text-slate-500", children: formatDateTimeBadge(tx.dateIso) }), _jsx("td", { className: "py-3 px-3", children: _jsx("span", { className: "rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700", children: tx.status }) }), _jsx("td", { className: `py-3 pl-3 text-right font-semibold ${tx.kind === 'WALLET_TO_SALARY' ? 'text-emerald-600' : 'text-[#24A0ED]'}`, children: formatKobo(tx.signedDisplayKobo, { showPlus: true }) })] }, tx.id))) })] }) }))] })] })) : (
                    /* Beneficiary Tab matching Destinations-2.svg */
                    _jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-4", children: [_jsxs("div", { className: "mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsx("h3", { className: "text-sm font-semibold text-slate-900", children: "All Beneficiary" }), _jsx("div", { className: "flex flex-wrap items-center gap-2", children: _jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" }), _jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "Search", className: "w-40 rounded-xl border border-[#E4E4E4] py-1.5 pl-8 pr-3 text-xs focus:border-[#24A0ED] focus:outline-none" })] }) })] }), filteredBeneficiaries.length === 0 ? (_jsxs("div", { className: "py-12 text-center", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: "No beneficiaries yet" }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Add a Nigerian bank account recipient to send automated salary payouts." })] })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-xs", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-100 text-[11px] font-medium text-slate-400", children: [_jsx("th", { className: "py-2.5 pr-3", children: "Recipient / Entity" }), _jsx("th", { className: "py-2.5 px-3", children: "Bank Name" }), _jsx("th", { className: "py-2.5 px-3", children: "Account Number" }), _jsx("th", { className: "py-2.5 px-3", children: "Category" }), _jsx("th", { className: "py-2.5 pl-3 text-right", children: "Action" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: filteredBeneficiaries.map((b) => (_jsxs("tr", { className: "hover:bg-slate-50", children: [_jsx("td", { className: "py-3.5 pr-3 font-medium text-slate-900", children: b.name }), _jsx("td", { className: "py-3.5 px-3 text-slate-700", children: b.bankName }), _jsx("td", { className: "py-3.5 px-3 font-mono text-slate-600", children: maskAccountNumber(b.accountNumber) }), _jsx("td", { className: "py-3.5 px-3", children: _jsx("span", { className: "rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600", children: b.category }) }), _jsx("td", { className: "py-3.5 pl-3", children: _jsxs("div", { className: "flex items-center justify-end gap-2", children: [_jsx("button", { type: "button", title: "View beneficiary", onClick: () => navigate(`/destinations/beneficiary/${b.id}`), className: "rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900", children: _jsx(Eye, { className: "h-4 w-4" }) }), _jsx("button", { type: "button", title: "Edit beneficiary", onClick: () => {
                                                                        setEditingBen(b);
                                                                        setAddBenOpen(true);
                                                                    }, className: "rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900", children: _jsx(Pencil, { className: "h-4 w-4" }) }), _jsx("button", { type: "button", title: "Delete beneficiary", onClick: async () => {
                                                                        setActionError(null);
                                                                        const res = await deleteBeneficiary(b.id);
                                                                        if (!res.ok)
                                                                            setActionError(res.error ?? 'Could not remove the beneficiary.');
                                                                    }, className: "rounded-lg p-1 text-rose-500 hover:bg-rose-50", children: _jsx(Trash2, { className: "h-4 w-4" }) })] }) })] }, b.id))) })] }) }))] }))] }), _jsx(CreateWalletModal, { open: createWalletOpen, onClose: () => setCreateWalletOpen(false) }), _jsx(AddBeneficiaryModal, { open: addBenOpen, onClose: () => setAddBenOpen(false), editingBeneficiary: editingBen }), _jsx(ReceiptModal, { open: !!selectedTx, onClose: () => setSelectedTx(null), transaction: selectedTx })] }));
};
