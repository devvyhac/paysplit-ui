import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { statusLabel } from '../../lib/adminLabels';
/** Parts shared by the admin list screens. */
export const control = 'ml-2 rounded-lg border border-[#E4E4E4] bg-white px-3 py-2 text-xs text-slate-800';
export const button = 'rounded-xl border border-[#E4E4E4] bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';
export function Filter(props) {
    return (_jsxs("label", { className: "text-xs font-medium text-slate-600", children: [props.label, _jsxs("select", { className: control, value: props.value, onChange: (event) => props.onChange(event.target.value), children: [_jsx("option", { value: "", children: "All" }), props.options.map((option) => (_jsx("option", { value: option, children: statusLabel(option) }, option)))] })] }));
}
/** A table card with its loading, empty, error and "Load more" states. */
export function ListCard(props) {
    const { items, loading, error, hasMore, loadMore, retry } = props.list;
    return (_jsxs("div", { className: "rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card", children: [!!items?.length && (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full min-w-[860px] text-left text-xs text-slate-700", children: [_jsx("thead", { className: "text-slate-500", children: _jsx("tr", { children: props.headings.map((heading) => (_jsx("th", { scope: "col", className: "pb-2 pr-4 font-medium", children: heading }, heading))) }) }), _jsx("tbody", { children: items.map(props.row) })] }) })), items?.length === 0 && !loading && _jsx("p", { className: "text-sm text-slate-500", children: props.emptyText }), loading && _jsx("p", { role: "status", className: "py-2 text-sm text-slate-500", children: props.loadingText }), error && (_jsxs("div", { role: "alert", className: "mt-3 flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700", children: [_jsx("span", { children: error }), _jsx("button", { type: "button", onClick: retry, className: "font-semibold underline", children: "Retry" })] })), hasMore && !error && (_jsx("button", { type: "button", className: `mt-3 ${button}`, disabled: loading, onClick: loadMore, children: "Load more" }))] }));
}
