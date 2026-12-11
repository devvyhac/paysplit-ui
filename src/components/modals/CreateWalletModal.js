import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { koboToNairaString, nairaToKobo } from '../../lib/money';
import { ModalShell } from './ModalShell';
const CATEGORIES = ['Emergency', 'Vacation', 'Investment', 'Rent & Housing', 'Education', 'Savings', 'Bills'];
export const CreateWalletModal = ({ open, onClose, editingWallet }) => {
    const { createWallet, updateWallet } = useAppState();
    const [name, setName] = useState('');
    const [category, setCategory] = useState('Emergency');
    const [targetInput, setTargetInput] = useState('1500000');
    const [noTarget, setNoTarget] = useState(false);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (editingWallet) {
            setName(editingWallet.name);
            setCategory(editingWallet.category);
            setNoTarget(editingWallet.targetKobo === null);
            setTargetInput(editingWallet.targetKobo ? koboToNairaString(editingWallet.targetKobo).replace(/,/g, '') : '');
        }
        else {
            setName('');
            setCategory('Emergency');
            setTargetInput('1500000');
            setNoTarget(false);
        }
        setError(null);
        setBusy(false);
    }, [editingWallet, open]);
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim() || busy)
            return;
        const targetKobo = noTarget ? null : Math.max(0, nairaToKobo(targetInput)) || null;
        setBusy(true);
        setError(null);
        const result = editingWallet
            ? await updateWallet(editingWallet.id, { name, category, targetKobo })
            : await createWallet({ name, category, targetKobo });
        setBusy(false);
        if (!result.ok) {
            setError(result.error ?? 'Could not save the wallet.');
            return;
        }
        onClose();
    };
    return (_jsx(ModalShell, { open: open, onClose: onClose, title: editingWallet ? 'Edit Wallet' : 'Create New Wallet', subtitle: "Organize automated salary allocations into dedicated savings buckets", children: _jsxs("form", { onSubmit: handleSubmit, className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Wallet Name *" }), _jsx("input", { type: "text", required: true, value: name, onChange: (e) => setName(e.target.value), placeholder: "e.g. Children school fees", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none" })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Select Category" }), _jsx("select", { value: category, onChange: (e) => setCategory(e.target.value), className: "w-full rounded-xl border border-[#E4E4E4] bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none", children: CATEGORIES.map((c) => (_jsx("option", { value: c, children: c }, c))) })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Budget Target Amount (\u20A6)" }), _jsx("input", { type: "text", disabled: noTarget, value: noTarget ? '' : targetInput, onChange: (e) => setTargetInput(e.target.value), placeholder: "e.g. 1500000", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-[#24A0ED] focus:outline-none" }), _jsxs("label", { className: "mt-2 flex items-center gap-2 text-xs text-slate-600 cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: noTarget, onChange: (e) => setNoTarget(e.target.checked), className: "rounded border-slate-300 text-[#24A0ED]" }), "No Targeted Amount"] })] })] }), error && (_jsx("div", { className: "rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700", children: error })), _jsxs("div", { className: "flex items-center gap-3 pt-2", children: [_jsx("button", { type: "button", onClick: onClose, className: "flex-1 rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50", children: "Cancel" }), _jsx("button", { type: "submit", disabled: busy, className: "flex-1 rounded-xl bg-[#24A0ED] py-2.5 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-60", children: busy ? 'Saving…' : editingWallet ? 'Save Wallet' : 'Create Wallet' })] })] }) }));
};
