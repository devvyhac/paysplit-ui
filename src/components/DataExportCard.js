import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isAxiosError, isCancel } from 'axios';
import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { customerApi, customerError } from '../api/customer';
import { downloadFile } from '../lib/downloadFile';
function exportError(error) {
    if (isAxiosError(error) && error.response?.status === 429) {
        const seconds = Number(error.response.data?.error?.details?.retry_after_seconds ?? error.response.headers['retry-after']);
        const when = seconds > 0 ? `in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}` : 'in a minute';
        return `Too many export requests. Try again ${when}.`;
    }
    return customerError(error, 'Could not export your data. Please try again.');
}
export const DataExportCard = () => {
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);
    const handleExport = async () => {
        setExporting(true);
        setError('');
        setDone(false);
        try {
            const data = await customerApi.exportData();
            // The API's Content-Disposition is not exposed through CORS, so the name is set here.
            downloadFile(JSON.stringify(data, null, 2), 'application/json', `paysplit-export-${data.generated_at.slice(0, 10)}.json`);
            setDone(true);
        }
        catch (failure) {
            if (!isCancel(failure))
                setError(exportError(failure));
        }
        finally {
            setExporting(false);
        }
    };
    return (_jsxs("div", { className: "rounded-3xl border border-[#E4E4E4] bg-white p-6 shadow-card", children: [_jsx("h3", { className: "text-sm font-semibold text-slate-900", children: "Your data" }), _jsxs("div", { className: "mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E4E4] p-4", children: [_jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("p", { className: "text-xs font-semibold text-slate-900", children: "Download a copy" }), _jsx("p", { className: "mt-0.5 text-xs text-slate-500", children: "Profile, accounts, destinations, rules and transactions as a JSON file. Account numbers are masked." })] }), _jsxs("button", { type: "button", onClick: handleExport, disabled: exporting, className: "flex items-center gap-1.5 rounded-xl border border-[#24A0ED] px-4 py-2 text-xs font-semibold text-[#24A0ED] hover:bg-[#F4F9FF] disabled:opacity-50", children: [exporting
                                ? _jsx(Loader2, { className: "h-3.5 w-3.5 animate-spin", "aria-hidden": "true" })
                                : _jsx(Download, { className: "h-3.5 w-3.5", "aria-hidden": "true" }), exporting ? 'Preparing…' : 'Export my data'] })] }), error && _jsx("p", { role: "alert", className: "mt-2.5 text-xs text-red-600", children: error }), done && _jsx("p", { role: "status", className: "mt-2.5 text-xs font-medium text-emerald-600", children: "Export downloaded." })] }));
};
