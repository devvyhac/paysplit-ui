import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { adminApi } from '../api/admin';
import { button, control, ListCard } from '../components/admin/AdminList';
import { PageHeader } from '../components/layout/PageHeader';
import { formatDateTimeBadge } from '../lib/money';
import { useCursorList } from '../lib/useCursorList';
const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const id = 'break-all font-mono text-[11px] text-slate-400';
/** The API matches each filter exactly. */
const FILTERS = [
    { name: 'action', label: 'Action' },
    { name: 'actor_user_id', label: 'Actor user ID', pattern: `\\s*(${UUID})?\\s*` },
    { name: 'target_type', label: 'Target type' },
    { name: 'target_id', label: 'Target ID' },
];
function EntryRow({ entry }) {
    return (_jsxs("tr", { className: "border-t border-slate-100 align-top", children: [_jsx("td", { className: "whitespace-nowrap py-3 pr-4", children: formatDateTimeBadge(entry.created_at) }), _jsxs("td", { className: "py-3 pr-4", children: [_jsx("p", { className: "font-semibold text-slate-900", children: entry.action }), entry.request_id && _jsxs("p", { className: id, children: ["Request ", entry.request_id] })] }), _jsxs("td", { className: "py-3 pr-4", children: [_jsx("p", { children: entry.actor_role ?? '—' }), entry.actor_user_id && _jsx("p", { className: id, children: entry.actor_user_id }), entry.ip_address_masked && _jsx("p", { className: "text-slate-500", children: entry.ip_address_masked })] }), _jsxs("td", { className: "py-3 pr-4", children: [_jsx("p", { children: entry.target_type ?? '—' }), entry.target_id && _jsx("p", { className: id, children: entry.target_id })] }), _jsx("td", { className: "w-[34%] max-w-0 py-3", children: Object.keys(entry.metadata).length ? (_jsx("pre", { className: "max-h-40 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] text-slate-600", children: JSON.stringify(entry.metadata, null, 2) })) : (_jsx("span", { className: "text-slate-500", children: "\u2014" })) })] }));
}
function EntryList({ filters }) {
    const list = useCursorList((cursor, signal) => adminApi.auditLogs({ ...filters, cursor }, signal), 'Could not load the audit log.');
    return (_jsx(ListCard, { list: list, headings: ['When', 'Action', 'Actor', 'Target', 'Details'], row: (entry) => _jsx(EntryRow, { entry: entry }, entry.id), emptyText: "No audit entries match.", loadingText: "Loading audit log\u2026" }));
}
export function AdminAuditLogPage() {
    // A new object on every Apply, so applying the same filters again reloads the log.
    const [applied, setApplied] = useState({ version: 0, filters: {} });
    const submit = (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const filters = {};
        for (const { name } of FILTERS) {
            const value = String(data.get(name) ?? '').trim();
            if (value)
                filters[name] = value;
        }
        setApplied((previous) => ({ version: previous.version + 1, filters }));
    };
    return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Audit log", breadcrumbs: [{ label: 'Admin', to: '/admin' }, { label: 'Audit log' }] }), _jsxs("form", { onSubmit: submit, className: "mb-4 flex flex-wrap items-center gap-2.5", children: [FILTERS.map((filter) => (_jsxs("label", { className: "text-xs font-medium text-slate-600", children: [filter.label, _jsx("input", { name: filter.name, className: control, pattern: 'pattern' in filter ? filter.pattern : undefined, title: 'pattern' in filter ? 'A full user ID' : 'Exact match' })] }, filter.name))), _jsx("button", { type: "submit", className: button, children: "Apply" })] }), _jsx(EntryList, { filters: applied.filters }, applied.version)] }));
}
