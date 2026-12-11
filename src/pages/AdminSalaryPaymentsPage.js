import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { adminApi, FUNDING_PROVENANCES, PAYMENT_STATUSES } from '../api/admin';
import { button, control, Filter, ListCard } from '../components/admin/AdminList';
import { PageHeader } from '../components/layout/PageHeader';
import { statusLabel } from '../lib/adminLabels';
import { formatDateTimeBadge, formatKobo } from '../lib/money';
import { useCursorList } from '../lib/useCursorList';
const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const id = 'mt-1 font-mono text-[11px] text-slate-400';
function PaymentRow({ payment }) {
    return (_jsxs("tr", { className: "border-t border-slate-100 align-top", children: [_jsxs("td", { className: "whitespace-nowrap py-3 pr-4", children: [_jsx("p", { children: formatDateTimeBadge(payment.paid_at) }), _jsx("p", { className: id, children: payment.id })] }), _jsxs("td", { className: "py-3 pr-4", children: [_jsx("p", { children: payment.email_masked ?? 'No matched user' }), payment.user_id && _jsx("p", { className: id, children: payment.user_id })] }), _jsxs("td", { className: "whitespace-nowrap py-3 pr-4 font-semibold text-slate-900", children: [formatKobo(payment.amount_kobo), " ", payment.currency] }), _jsxs("td", { className: "py-3 pr-4", children: [_jsx("p", { className: `font-semibold ${payment.status === 'credited' ? 'text-emerald-700' : 'text-amber-700'}`, children: statusLabel(payment.status) }), _jsx("p", { className: "text-slate-500", children: statusLabel(payment.funding_provenance) })] }), _jsxs("td", { className: "py-3 pr-4", children: [_jsxs("p", { children: [payment.provider, " ", payment.account_number_masked] }), _jsx("p", { className: "mt-1 break-all font-mono text-[11px] text-slate-400", children: payment.provider_reference })] }), _jsxs("td", { className: "py-3", children: [_jsx("p", { children: payment.split_status ? statusLabel(payment.split_status) : 'Not split' }), payment.split_execution_id && _jsx("p", { className: id, children: payment.split_execution_id })] })] }));
}
function PaymentList(filters) {
    const list = useCursorList((cursor, signal) => adminApi.salaryPayments({
        user_id: filters.userId || undefined,
        status: filters.status || undefined,
        funding_provenance: filters.provenance || undefined,
        cursor,
    }, signal), 'Could not load salary payments.');
    return (_jsx(ListCard, { list: list, headings: ['Paid', 'User', 'Amount', 'Status / source', 'Provider', 'Split'], row: (payment) => _jsx(PaymentRow, { payment: payment }, payment.id), emptyText: "No salary payments match.", loadingText: "Loading salary payments\u2026" }));
}
export function AdminSalaryPaymentsPage() {
    const [status, setStatus] = useState('');
    const [provenance, setProvenance] = useState('');
    const [userId, setUserId] = useState('');
    const submit = (event) => {
        event.preventDefault();
        setUserId(String(new FormData(event.currentTarget).get('userId') ?? '').trim());
    };
    return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Salary payments", breadcrumbs: [{ label: 'Admin', to: '/admin' }, { label: 'Salary payments' }], actions: _jsxs(_Fragment, { children: [_jsx(Filter, { label: "Status", value: status, options: PAYMENT_STATUSES, onChange: setStatus }), _jsx(Filter, { label: "Funding source", value: provenance, options: FUNDING_PROVENANCES, onChange: setProvenance }), _jsxs("form", { onSubmit: submit, className: "flex items-center gap-2", children: [_jsxs("label", { className: "text-xs font-medium text-slate-600", children: ["User ID", _jsx("input", { name: "userId", className: `${control} w-60`, pattern: `\\s*(${UUID})?\\s*`, title: "A full user ID" })] }), _jsx("button", { type: "submit", className: button, children: "Apply" })] })] }) }), _jsx(PaymentList, { userId: userId, status: status, provenance: provenance }, `${userId}|${status}|${provenance}`)] }));
}
