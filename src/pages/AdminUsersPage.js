import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { adminApi, KYC_STATUSES, USER_STATUSES } from '../api/admin';
import { Filter, ListCard } from '../components/admin/AdminList';
import { PageHeader } from '../components/layout/PageHeader';
import { statusLabel } from '../lib/adminLabels';
import { formatDateShort } from '../lib/money';
import { useCursorList } from '../lib/useCursorList';
function UserRow({ user }) {
    const account = user.salary_account;
    return (_jsxs("tr", { className: "border-t border-slate-100 align-top", children: [_jsxs("td", { className: "py-3 pr-4", children: [_jsxs("p", { className: "font-semibold text-slate-900", children: [user.first_name, " ", user.last_name] }), _jsx("p", { className: "text-slate-600", children: user.email_masked }), _jsx("p", { className: "text-slate-500", children: user.email_verified ? 'Email verified' : 'Email not verified' }), _jsx("p", { className: "mt-1 font-mono text-[11px] text-slate-400", children: user.id })] }), _jsxs("td", { className: "py-3 pr-4", children: [_jsx("p", { children: statusLabel(user.role) }), _jsx("p", { className: "text-slate-500", children: statusLabel(user.status) })] }), _jsxs("td", { className: "py-3 pr-4", children: [_jsx("p", { className: `font-semibold ${user.kyc_status === 'approved' ? 'text-emerald-700' : 'text-amber-700'}`, children: statusLabel(user.kyc_status) }), _jsxs("p", { className: "text-slate-500", children: ["Tier: ", statusLabel(user.kyc_tier)] }), user.id_type && (_jsxs("p", { className: "text-slate-500", children: [user.id_type.toUpperCase(), " ", user.identifier_masked] }))] }), _jsx("td", { className: "py-3 pr-4", children: account ? (_jsxs(_Fragment, { children: [_jsx("p", { children: statusLabel(account.status) }), _jsxs("p", { className: "text-slate-500", children: [account.bank_name, " ", account.account_number_masked] })] })) : (_jsx("p", { className: "text-slate-500", children: "None" })) }), _jsxs("td", { className: "py-3 pr-4", children: [_jsx("p", { children: user.phone_masked ?? '—' }), _jsx("p", { className: "text-slate-500", children: user.country })] }), _jsx("td", { className: "whitespace-nowrap py-3", children: formatDateShort(user.created_at) })] }));
}
function UserList({ kycStatus, status }) {
    const list = useCursorList((cursor, signal) => adminApi.users({ kyc_status: kycStatus || undefined, status: status || undefined, cursor }, signal), 'Could not load users.');
    return (_jsx(ListCard, { list: list, headings: ['User', 'Role / status', 'KYC', 'Salary account', 'Phone', 'Joined'], row: (user) => _jsx(UserRow, { user: user }, user.id), emptyText: "No users match.", loadingText: "Loading users\u2026" }));
}
export function AdminUsersPage() {
    const [kycStatus, setKycStatus] = useState('');
    const [status, setStatus] = useState('');
    return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Users", breadcrumbs: [{ label: 'Admin', to: '/admin' }, { label: 'Users' }], actions: _jsxs(_Fragment, { children: [_jsx(Filter, { label: "KYC state", value: kycStatus, options: KYC_STATUSES, onChange: setKycStatus }), _jsx(Filter, { label: "Account status", value: status, options: USER_STATUSES, onChange: setStatus })] }) }), _jsx(UserList, { kycStatus: kycStatus, status: status }, `${kycStatus}|${status}`)] }));
}
