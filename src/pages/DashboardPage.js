import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CashFlowChart } from '../components/dashboard/CashFlowChart';
import { HeroBanner } from '../components/dashboard/HeroBanner';
import { KpiRow } from '../components/dashboard/KpiRow';
import { OnboardingBanner } from '../components/dashboard/OnboardingBanner';
import { PartitionRing } from '../components/dashboard/PartitionRing';
import { PayoutStatusBanner } from '../components/dashboard/PayoutStatusBanner';
import { SetupPrompts } from '../components/dashboard/SetupPrompts';
import { AddBeneficiaryModal } from '../components/modals/AddBeneficiaryModal';
import { CreateWalletModal } from '../components/modals/CreateWalletModal';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { RunSplitModal } from '../components/modals/RunSplitModal';
import { WalletCompactRow } from '../components/WalletCardTile';
import { useAppState } from '../context/AppStateContext';
import { exportTransactionsCsv } from '../lib/csvExport';
import { formatDateShort, formatKobo } from '../lib/money';
export const DashboardPage = ({ onOpenAccountDetails }) => {
    const { state, dashboardError, reloadDashboard } = useAppState();
    const navigate = useNavigate();
    const { state: navigationState } = useLocation();
    const [activityFilter, setActivityFilter] = useState('ALL');
    const [activitySearch, setActivitySearch] = useState('');
    const [createWalletOpen, setCreateWalletOpen] = useState(false);
    const [addBeneficiaryOpen, setAddBeneficiaryOpen] = useState(false);
    const [runSplitOpen, setRunSplitOpen] = useState(false);
    const [selectedTx, setSelectedTx] = useState(null);
    const [toast, setToast] = useState(null);
    const filteredActivities = useMemo(() => {
        return state.transactions
            .filter((tx) => {
            if (activityFilter === 'WALLET')
                return tx.kind === 'WALLET_SPLIT' || tx.kind === 'WALLET_TO_SALARY';
            if (activityFilter === 'BENEFICIARY')
                return tx.kind === 'BENEFICIARY_PAYOUT';
            return true;
        })
            .filter((tx) => {
            if (!activitySearch.trim())
                return true;
            const q = activitySearch.toLowerCase();
            return (tx.destinationLabel.toLowerCase().includes(q) ||
                tx.category.toLowerCase().includes(q) ||
                tx.reference.toLowerCase().includes(q));
        });
    }, [state.transactions, activityFilter, activitySearch]);
    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(null), 4500);
    };
    return (_jsxs("div", { children: [_jsx(HeroBanner, { onExportCsv: () => exportTransactionsCsv(state.transactions), onCreateWallet: () => setCreateWalletOpen(true), onAddBeneficiary: () => setAddBeneficiaryOpen(true), onRunSplit: () => setRunSplitOpen(true) }), _jsxs("main", { className: "mx-auto max-w-[1320px] space-y-5 px-4 py-6 sm:px-6", children: [navigationState?.emailVerified && (_jsxs("div", { role: "status", className: "flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900", children: [_jsx("span", { children: "Your email has been verified." }), _jsx("button", { type: "button", onClick: () => navigate('/dashboard', { replace: true }), className: "text-emerald-700 underline", children: "Dismiss" })] })), toast && (_jsxs("div", { className: "flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900", children: [_jsx("span", { children: toast }), _jsx("button", { type: "button", onClick: () => setToast(null), className: "text-emerald-700 underline", children: "Dismiss" })] })), state.user.kycStatus !== 'VERIFIED' && _jsx(OnboardingBanner, {}), _jsx(SetupPrompts, { onOpenAccountDetails: onOpenAccountDetails }), _jsx(PayoutStatusBanner, {}), dashboardError && (_jsxs("div", { role: "alert", className: "flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700", children: [_jsxs("span", { children: [dashboardError, state.dashboard && ' The figures shown are from the last successful load.'] }), _jsx("button", { type: "button", onClick: () => void reloadDashboard(), className: "font-semibold underline", children: "Try again" })] })), _jsx(KpiRow, { onOpenAccountDetails: onOpenAccountDetails }), _jsxs("div", { className: "grid grid-cols-1 gap-5 lg:grid-cols-12", children: [_jsx("div", { className: "lg:col-span-8", children: _jsx(CashFlowChart, { transactions: state.transactions, headlineBalanceKobo: state.dashboard?.remaining_salary_kobo ?? null }) }), _jsx("div", { className: "lg:col-span-4", children: _jsx(PartitionRing, {}) })] }), _jsxs("div", { className: "grid grid-cols-1 gap-5 lg:grid-cols-12", children: [_jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card lg:col-span-8", children: [_jsxs("div", { className: "mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsx("h2", { className: "text-sm font-semibold text-slate-900", children: "Recent Activity & Splits" }), _jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" }), _jsx("input", { type: "text", value: activitySearch, onChange: (e) => setActivitySearch(e.target.value), placeholder: "Search", className: "w-36 rounded-xl border border-[#E4E4E4] py-1.5 pl-8 pr-2.5 text-xs focus:border-[#24A0ED] focus:outline-none" })] }), _jsx("div", { className: "inline-flex rounded-xl border border-[#E4E4E4] bg-slate-50 p-0.5 text-xs", children: [
                                                            { id: 'ALL', label: 'All Transactions' },
                                                            { id: 'WALLET', label: 'Wallets' },
                                                            { id: 'BENEFICIARY', label: 'Beneficiaries' },
                                                        ].map((tab) => (_jsx("button", { type: "button", onClick: () => setActivityFilter(tab.id), className: `rounded-lg px-2.5 py-1 font-medium transition ${activityFilter === tab.id
                                                                ? 'bg-white text-slate-900 shadow-sm'
                                                                : 'text-slate-500 hover:text-slate-800'}`, children: tab.label }, tab.id))) })] })] }), filteredActivities.length === 0 ? (_jsxs("div", { className: "rounded-xl border border-dashed border-slate-200 py-12 text-center", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: "No activity yet" }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Salary transfers and split activity will appear here." })] })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-xs", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-100 text-[11px] font-medium text-slate-400", children: [_jsx("th", { className: "py-2.5 pr-3", children: "Destination / Rule" }), _jsx("th", { className: "py-2.5 px-3", children: "Category" }), _jsx("th", { className: "py-2.5 px-3", children: "Date" }), _jsx("th", { className: "py-2.5 px-3", children: "Status" }), _jsx("th", { className: "py-2.5 pl-3 text-right", children: "Amount" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: filteredActivities.slice(0, 5).map((tx) => (_jsxs("tr", { onClick: () => setSelectedTx(tx), className: "cursor-pointer transition hover:bg-slate-50/80", children: [_jsx("td", { className: "py-3 pr-3 font-medium text-slate-900", children: tx.destinationLabel }), _jsx("td", { className: "py-3 px-3", children: _jsx("span", { className: "rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600", children: tx.category }) }), _jsx("td", { className: "py-3 px-3 text-slate-500", children: formatDateShort(tx.dateIso) }), _jsx("td", { className: "py-3 px-3", children: _jsx("span", { className: `rounded-full px-2 py-0.5 text-[11px] font-medium ${tx.status === 'Success'
                                                                        ? 'bg-emerald-50 text-emerald-700'
                                                                        : tx.status === 'Skipped'
                                                                            ? 'bg-amber-50 text-amber-700'
                                                                            : 'bg-rose-50 text-rose-700'}`, children: tx.status }) }), _jsx("td", { className: `py-3 pl-3 text-right font-semibold ${tx.signedDisplayKobo > 0
                                                                    ? 'text-emerald-600'
                                                                    : tx.kind === 'BENEFICIARY_PAYOUT'
                                                                        ? 'text-rose-600'
                                                                        : 'text-[#24A0ED]'}`, children: formatKobo(tx.signedDisplayKobo, { showPlus: true }) })] }, tx.id))) })] }) })), _jsxs("div", { className: "mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500", children: [_jsxs("span", { children: ["Showing ", Math.min(5, filteredActivities.length), " of ", filteredActivities.length, " activity entries"] }), _jsxs(Link, { to: "/transactions", className: "inline-flex items-center gap-0.5 font-medium text-[#24A0ED] hover:underline", children: ["View Full Ledger ", _jsx(ChevronRight, { className: "h-3.5 w-3.5" })] })] })] }), _jsx("div", { className: "flex flex-col justify-between rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card lg:col-span-4", children: _jsxs("div", { children: [_jsxs("div", { className: "mb-4 flex items-center justify-between", children: [_jsx("h2", { className: "text-sm font-semibold text-slate-900", children: "Wallets" }), _jsx(Link, { to: "/destinations", className: "text-slate-400 hover:text-[#24A0ED]", children: _jsx(ChevronRight, { className: "h-4 w-4" }) })] }), state.wallets.length === 0 ? (_jsxs("div", { className: "py-10 text-center", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: "No wallet yet" }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: "You have no wallet to display yet. Create a wallet" }), _jsx("button", { type: "button", onClick: () => setCreateWalletOpen(true), className: "mt-4 rounded-xl bg-[#24A0ED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B8CD4]", children: "Create Wallet" })] })) : (_jsx("div", { className: "space-y-2.5", children: state.wallets.slice(0, 4).map((wal) => (_jsx(WalletCompactRow, { wallet: wal, onClick: () => navigate(`/destinations/wallet/${wal.id}`) }, wal.id))) }))] }) })] })] }), _jsx(CreateWalletModal, { open: createWalletOpen, onClose: () => setCreateWalletOpen(false) }), _jsx(AddBeneficiaryModal, { open: addBeneficiaryOpen, onClose: () => setAddBeneficiaryOpen(false) }), _jsx(RunSplitModal, { open: runSplitOpen, onClose: () => setRunSplitOpen(false), onExecuted: showToast }), _jsx(ReceiptModal, { open: !!selectedTx, onClose: () => setSelectedTx(null), transaction: selectedTx })] }));
};
