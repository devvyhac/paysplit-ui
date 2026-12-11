import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isCancel } from 'axios';
import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Upload } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { customerError } from '../api/customer';
import { transactionsApi } from '../api/destinations';
import { PageHeader } from '../components/layout/PageHeader';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { useAppState } from '../context/AppStateContext';
import { exportTransactionsCsv } from '../lib/csvExport';
import { formatDateTimeBadge, formatKobo } from '../lib/money';
const PAGE_SIZE = 8;
export const TransactionsPage = () => {
    const { state } = useAppState();
    const [searchParams, setSearchParams] = useSearchParams();
    const [filter, setFilter] = useState('ALL');
    const [search, setSearch] = useState(searchParams.get('q') ?? '');
    const [page, setPage] = useState(1);
    const [selectedTx, setSelectedTx] = useState(null);
    // A notification links here with ?tx=<id>. It is fetched, since it may be newer than the list.
    const linkedId = searchParams.get('tx');
    const [linked, setLinked] = useState(null);
    useEffect(() => {
        if (!linkedId)
            return;
        let active = true;
        setSelectedTx(null);
        setLinked({ id: linkedId });
        transactionsApi.get(linkedId).then((tx) => active && setLinked({ id: linkedId, tx }), (error) => active &&
            !isCancel(error) &&
            setLinked({ id: linkedId, error: customerError(error, 'Could not open that transaction.') }));
        return () => {
            active = false;
        };
    }, [linkedId]);
    const current = linked && linked.id === linkedId ? linked : null;
    const closeReceipt = () => {
        setSelectedTx(null);
        if (!linkedId)
            return;
        const next = new URLSearchParams(searchParams);
        next.delete('tx');
        setSearchParams(next, { replace: true });
    };
    const filtered = useMemo(() => {
        return state.transactions
            .filter((tx) => {
            if (filter === 'WALLET')
                return tx.kind === 'WALLET_SPLIT' || tx.kind === 'WALLET_TO_SALARY';
            if (filter === 'BENEFICIARY')
                return tx.kind === 'BENEFICIARY_PAYOUT';
            return true;
        })
            .filter((tx) => {
            if (!search.trim())
                return true;
            const q = search.toLowerCase();
            return (tx.reference.toLowerCase().includes(q) ||
                tx.destinationLabel.toLowerCase().includes(q) ||
                tx.category.toLowerCase().includes(q));
        });
    }, [state.transactions, filter, search]);
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
    return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Transactions", breadcrumbs: [{ label: 'Dashboard', to: '/dashboard' }, { label: 'Transactions' }], actions: _jsxs("button", { type: "button", onClick: () => exportTransactionsCsv(filtered), className: "inline-flex items-center gap-2 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]", children: [_jsx(Upload, { className: "h-3.5 w-3.5" }), "Export Statement CSV"] }) }), linkedId && !current?.tx && (_jsxs("div", { role: current?.error ? 'alert' : 'status', className: `mb-4 flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs ${current?.error ? 'bg-rose-50 text-rose-700' : 'bg-[#F4F9FF] text-slate-600'}`, children: [_jsx("span", { children: current?.error ?? 'Opening transaction...' }), current?.error && (_jsx("button", { type: "button", onClick: closeReceipt, className: "font-semibold underline", children: "Dismiss" }))] })), _jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card", children: [_jsxs("div", { className: "mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsx("h2", { className: "text-sm font-semibold text-slate-900", children: "Transaction & Splits History" }), _jsxs("div", { className: "flex flex-wrap items-center gap-2.5", children: [_jsxs("div", { className: "relative", children: [_jsx(Search, { className: "absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" }), _jsx("input", { type: "text", value: search, onChange: (e) => {
                                                    setSearch(e.target.value);
                                                    setPage(1);
                                                }, placeholder: "Search", className: "w-44 rounded-xl border border-[#E4E4E4] py-1.5 pl-8 pr-3 text-xs focus:border-[#24A0ED] focus:outline-none" })] }), _jsx("div", { className: "inline-flex rounded-xl border border-[#E4E4E4] bg-slate-50 p-0.5 text-xs", children: [
                                            { id: 'ALL', label: 'All' },
                                            { id: 'WALLET', label: 'Wallet' },
                                            { id: 'BENEFICIARY', label: 'Beneficiary' },
                                        ].map((tab) => (_jsx("button", { type: "button", onClick: () => {
                                                setFilter(tab.id);
                                                setPage(1);
                                            }, className: `rounded-lg px-3 py-1 font-medium transition ${filter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`, children: tab.label }, tab.id))) })] })] }), rows.length === 0 ? (_jsxs("div", { className: "rounded-xl border border-dashed border-slate-200 py-14 text-center", children: [_jsx("p", { className: "text-sm font-semibold text-slate-800", children: "No matching transactions" }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Try clearing your filters to see more transactions." })] })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left text-xs", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-100 text-[11px] font-medium text-slate-400", children: [_jsx("th", { className: "py-2.5 pr-3", children: "Reference" }), _jsx("th", { className: "py-2.5 px-3", children: "Destination" }), _jsx("th", { className: "py-2.5 px-3", children: "Category" }), _jsx("th", { className: "py-2.5 px-3", children: "Date" }), _jsx("th", { className: "py-2.5 px-3", children: "Status" }), _jsx("th", { className: "py-2.5 pl-3 text-right", children: "Amount" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: rows.map((tx) => (_jsxs("tr", { onClick: () => setSelectedTx(tx), className: "cursor-pointer transition hover:bg-slate-50/80", children: [_jsx("td", { className: "py-3.5 pr-3 font-mono text-[11px] text-slate-600", children: tx.reference }), _jsx("td", { className: "py-3.5 px-3 font-medium text-slate-900", children: tx.destinationLabel }), _jsx("td", { className: "py-3.5 px-3", children: _jsx("span", { className: "rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600", children: tx.category }) }), _jsx("td", { className: "py-3.5 px-3 text-slate-500", children: formatDateTimeBadge(tx.dateIso) }), _jsx("td", { className: "py-3.5 px-3", children: _jsx("span", { className: `rounded-full px-2 py-0.5 text-[11px] font-medium ${tx.status === 'Success'
                                                        ? 'bg-emerald-50 text-emerald-700'
                                                        : tx.status === 'Skipped'
                                                            ? 'bg-amber-50 text-amber-700'
                                                            : 'bg-rose-50 text-rose-700'}`, children: tx.status }) }), _jsx("td", { className: `py-3.5 pl-3 text-right font-semibold ${tx.signedDisplayKobo > 0
                                                    ? 'text-emerald-600'
                                                    : tx.kind === 'BENEFICIARY_PAYOUT'
                                                        ? 'text-rose-600'
                                                        : 'text-[#24A0ED]'}`, children: formatKobo(tx.signedDisplayKobo, { showPlus: true }) })] }, tx.id))) })] }) })), _jsxs("div", { className: "mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500", children: [_jsxs("span", { children: ["Showing ", rows.length, " of ", filtered.length, " activity entries"] }), _jsxs("div", { className: "flex items-center gap-1.5", children: [_jsx("button", { type: "button", disabled: safePage <= 1, onClick: () => setPage((p) => Math.max(1, p - 1)), className: "flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E4E4] disabled:opacity-40", children: _jsx(ChevronLeft, { className: "h-3.5 w-3.5" }) }), Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (_jsx("button", { type: "button", onClick: () => setPage(p), className: `flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium ${p === safePage ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`, children: p }, p))), _jsx("button", { type: "button", disabled: safePage >= totalPages, onClick: () => setPage((p) => Math.min(totalPages, p + 1)), className: "flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E4E4] disabled:opacity-40", children: _jsx(ChevronRight, { className: "h-3.5 w-3.5" }) })] })] })] }), _jsx(ReceiptModal, { open: !!(selectedTx ?? current?.tx), onClose: closeReceipt, transaction: selectedTx ?? current?.tx ?? null })] }));
};
