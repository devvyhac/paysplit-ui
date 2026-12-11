import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { adminApi, KYC_STATUSES } from '../api/admin';
import { customerError } from '../api/customer';
import { PageHeader } from '../components/layout/PageHeader';
import { statusLabel } from '../lib/adminLabels';
import { formatKobo } from '../lib/money';
const card = 'rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card';
const button = 'rounded-xl border border-[#E4E4E4] bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const PROVENANCE = [
    { key: 'provider_verified', title: 'Provider verified', note: 'Salary money confirmed by the payment provider.' },
    { key: 'simulated', title: 'Simulated', note: 'Test pay-ins. Not real money.' },
    { key: 'unknown', title: 'Unknown source', note: 'Funding source not recorded.' },
];
function Counts({ title, counts }) {
    return (_jsxs("section", { className: card, children: [_jsx("h2", { className: "text-sm font-semibold text-slate-900", children: title }), counts.length ? (_jsx("dl", { className: "mt-3 space-y-2 text-sm", children: counts.map(([name, count]) => (_jsxs("div", { className: "flex justify-between gap-3", children: [_jsx("dt", { className: "text-slate-600", children: statusLabel(name) }), _jsx("dd", { className: "font-semibold text-slate-900", children: count.toLocaleString('en-NG') })] }, name))) })) : (_jsx("p", { className: "mt-3 text-sm text-slate-500", children: "None yet." }))] }));
}
function Figures({ data }) {
    // Unknown-source money is shown only when there is some.
    const groups = PROVENANCE.filter((group) => group.key !== 'unknown' || data.salary_payments.some((row) => row.funding_provenance === group.key));
    return (_jsxs("div", { className: "space-y-5", children: [_jsxs("section", { className: card, children: [_jsx("h2", { className: "text-xs font-medium text-slate-600", children: "Customers" }), _jsx("p", { className: "mt-2 text-2xl font-bold text-slate-900", children: data.customers.toLocaleString('en-NG') })] }), _jsx("div", { className: "grid gap-5 md:grid-cols-2", children: groups.map((group) => {
                    const rows = data.salary_payments.filter((row) => row.funding_provenance === group.key);
                    return (_jsxs("section", { "aria-label": `Salary payments: ${group.title}`, className: card, children: [_jsxs("h2", { className: "text-sm font-semibold text-slate-900", children: ["Salary payments: ", group.title] }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: group.note }), rows.length ? (_jsx("dl", { className: "mt-3 space-y-2 text-sm", children: rows.map((row) => (_jsxs("div", { className: "flex flex-wrap justify-between gap-x-3", children: [_jsxs("dt", { className: "text-slate-600", children: [statusLabel(row.status), " (", row.count.toLocaleString('en-NG'), ")"] }), _jsx("dd", { className: "font-semibold text-slate-900", children: formatKobo(row.amount_kobo) })] }, row.status))) })) : (_jsx("p", { className: "mt-3 text-sm text-slate-500", children: "No salary payments yet." }))] }, group.key));
                }) }), _jsxs("div", { className: "grid items-start gap-5 md:grid-cols-3", children: [_jsx(Counts, { title: "Customers by KYC state", counts: data.customers ? KYC_STATUSES.map((name) => [name, data.customers_by_kyc_status[name] ?? 0]) : [] }), _jsx(Counts, { title: "Split runs by status", counts: Object.entries(data.split_executions_by_status) }), _jsx(Counts, { title: "Payouts by status", counts: Object.entries(data.transfers_by_status) })] })] }));
}
/** Loaded once and on request only: each read is written to the audit log. */
export function AdminOverviewPage() {
    const [attempt, setAttempt] = useState(0);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError(null);
        adminApi.overview(controller.signal).then((overview) => {
            if (controller.signal.aborted)
                return;
            setData(overview);
            setLoading(false);
        }, (failure) => {
            if (controller.signal.aborted)
                return;
            setError(customerError(failure, 'Could not load the overview.'));
            setLoading(false);
        });
        return () => controller.abort();
    }, [attempt]);
    return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Admin overview", breadcrumbs: [{ label: 'Admin' }, { label: 'Overview' }], actions: _jsx("button", { type: "button", className: button, disabled: loading, onClick: () => setAttempt((n) => n + 1), children: "Refresh" }) }), error && (_jsx("p", { role: "alert", className: "mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700", children: error })), loading && _jsx("p", { role: "status", className: "mb-4 text-sm text-slate-500", children: "Loading overview\u2026" }), data && _jsx(Figures, { data: data })] }));
}
