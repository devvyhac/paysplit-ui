import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { formatKobo, nairaToKobo } from '../../lib/money';
import { ModalShell } from './ModalShell';
export const MoveFundsModal = ({ open, onClose, wallet }) => {
    const { moveWalletToSalary } = useAppState();
    const [amountInput, setAmountInput] = useState('');
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    if (!wallet)
        return null;
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (busy)
            return;
        setError(null);
        const kobo = nairaToKobo(amountInput);
        setBusy(true);
        const res = await moveWalletToSalary(wallet.id, kobo);
        setBusy(false);
        if (!res.ok) {
            setError(res.error ?? 'Could not move funds');
            return;
        }
        setAmountInput('');
        onClose();
    };
    return (_jsx(ModalShell, { open: open, onClose: onClose, title: `Move Funds from ${wallet.name}`, subtitle: `Available in wallet: ${formatKobo(wallet.balanceKobo)}`, children: _jsxs("form", { onSubmit: handleSubmit, className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Amount to Move Back to Salary Account (\u20A6) *" }), _jsx("input", { type: "text", required: true, value: amountInput, onChange: (e) => setAmountInput(e.target.value), placeholder: "e.g. 50000", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none" }), _jsxs("button", { type: "button", onClick: () => setAmountInput(String(Math.floor(wallet.balanceKobo / 100))), className: "mt-1.5 text-xs font-medium text-[#24A0ED] hover:underline", children: ["Use max (", formatKobo(wallet.balanceKobo), ")"] })] }), error && (_jsx("div", { className: "rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700", children: error })), _jsxs("div", { className: "flex items-center gap-3 pt-1", children: [_jsx("button", { type: "button", onClick: onClose, className: "flex-1 rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50", children: "Cancel" }), _jsx("button", { type: "submit", disabled: busy, className: "flex-1 rounded-xl bg-[#24A0ED] py-2.5 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-60", children: busy ? 'Moving…' : 'Move to Salary Account' })] })] }) }));
};
