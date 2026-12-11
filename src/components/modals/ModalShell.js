import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from 'react';
import { X } from 'lucide-react';
/**
 * Shared modal container styled after dashboard-4..6.svg:
 * centered white rounded card with subtle ice-blue top header gradient and hairline border.
 */
export const ModalShell = ({ open, onClose, title, subtitle, maxWidthClass = 'max-w-lg', children, }) => {
    useEffect(() => {
        if (!open)
            return;
        const onKey = (e) => {
            if (e.key === 'Escape')
                onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);
    if (!open)
        return null;
    return (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]", onClick: onClose, children: _jsxs("div", { className: `relative w-full ${maxWidthClass} overflow-hidden rounded-3xl border border-[#E4E4E4] bg-white shadow-modal`, onClick: (e) => e.stopPropagation(), children: [_jsxs("div", { className: "relative border-b border-slate-100 px-6 pb-4 pt-6 text-center", style: {
                        background: 'linear-gradient(180deg, #EFF7FF 0%, #FFFFFF 100%)',
                    }, children: [_jsx("button", { type: "button", onClick: onClose, "aria-label": "Close modal", className: "absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800", children: _jsx(X, { className: "h-4 w-4" }) }), _jsx("h2", { className: "text-lg font-semibold text-slate-900", children: title }), subtitle && _jsx("p", { className: "mt-1 text-xs text-slate-500", children: subtitle })] }), _jsx("div", { className: "max-h-[78vh] overflow-y-auto px-6 py-5", children: children })] }) }));
};
