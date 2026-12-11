import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Users, Wallet } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { formatKobo, koboToNairaString, nairaToKobo } from '../../lib/money';
import { ModalShell } from './ModalShell';
export const SplitRuleModal = ({ open, onClose, editingRule, presetWalletId, presetBeneficiaryId, }) => {
    const { state, saveRule } = useAppState();
    const [name, setName] = useState('');
    const [priority, setPriority] = useState(1);
    const [destinationType, setDestinationType] = useState('WALLET');
    const [targetWalletId, setTargetWalletId] = useState('');
    const [beneficiaryId, setBeneficiaryId] = useState('');
    const [ruleType, setRuleType] = useState('FIXED_KOBO');
    const [valueInput, setValueInput] = useState('');
    const [error, setError] = useState(null);
    const [warning, setWarning] = useState(null);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (editingRule) {
            setName(editingRule.name);
            setPriority(editingRule.priority);
            setDestinationType(editingRule.destinationType);
            setTargetWalletId(editingRule.targetWalletId ?? state.wallets[0]?.id ?? '');
            setBeneficiaryId(editingRule.beneficiaryId ?? state.beneficiaries[0]?.id ?? '');
            setRuleType(editingRule.ruleType);
            setValueInput(editingRule.ruleType === 'FIXED_KOBO'
                ? koboToNairaString(editingRule.value).replace(/,/g, '')
                : String(editingRule.value));
        }
        else {
            const nextPriority = state.rules.length > 0 ? Math.min(10, Math.max(...state.rules.map((r) => r.priority)) + 1) : 1;
            setName('');
            setPriority(nextPriority);
            if (presetBeneficiaryId) {
                setDestinationType('BENEFICIARY');
                setBeneficiaryId(presetBeneficiaryId);
                setTargetWalletId(state.wallets[0]?.id ?? '');
            }
            else {
                setDestinationType('WALLET');
                setTargetWalletId(presetWalletId ?? state.wallets[0]?.id ?? '');
                setBeneficiaryId(state.beneficiaries[0]?.id ?? '');
            }
            setRuleType('FIXED_KOBO');
            setValueInput('30000');
        }
        setError(null);
        setWarning(null);
        setBusy(false);
    }, [editingRule, open, presetWalletId, presetBeneficiaryId, state.wallets, state.beneficiaries, state.rules.length]);
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (busy)
            return;
        setError(null);
        if (!name.trim()) {
            setError('Rule name is required.');
            return;
        }
        if (destinationType === 'WALLET' && !targetWalletId) {
            setError('Please select or create a wallet first.');
            return;
        }
        if (destinationType === 'BENEFICIARY' && !beneficiaryId) {
            setError('Please select or add a beneficiary first.');
            return;
        }
        let finalValue = 0;
        if (ruleType === 'FIXED_KOBO') {
            finalValue = nairaToKobo(valueInput);
            if (finalValue <= 0) {
                setError('Fixed amount must be greater than ₦0.');
                return;
            }
        }
        else {
            const pct = Math.trunc(Number(valueInput));
            if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
                setError('Percentage must be a whole number between 1 and 100.');
                return;
            }
            finalValue = pct;
        }
        setBusy(true);
        const result = await saveRule({
            id: editingRule?.id,
            name,
            priority: Math.min(10, Math.max(1, priority)),
            ruleType,
            value: finalValue,
            destinationType,
            targetWalletId: destinationType === 'WALLET' ? targetWalletId : undefined,
            beneficiaryId: destinationType === 'BENEFICIARY' ? beneficiaryId : undefined,
        });
        setBusy(false);
        if (!result.ok) {
            setError(result.error ?? 'Could not save the rule.');
            return;
        }
        if (result.warning) {
            setWarning(result.warning);
            return;
        }
        onClose();
    };
    return (_jsx(ModalShell, { open: open, onClose: onClose, title: editingRule ? 'Edit Split Rule' : 'Create Split Rule', subtitle: "Priority 1 executes first. Percentages are computed from original salary inflow.", children: _jsxs("form", { onSubmit: handleSubmit, className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-3", children: [_jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Rule Name *" }), _jsx("input", { type: "text", required: true, value: name, onChange: (e) => setName(e.target.value), placeholder: "e.g. Rent Reserve or Mom Allowance", className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none" })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Priority" }), _jsx("input", { type: "number", min: 1, max: 10, value: priority, onChange: (e) => setPriority(Number(e.target.value) || 1), className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Destination Type *" }), _jsxs("div", { className: "grid grid-cols-1 gap-2.5 sm:grid-cols-2", children: [_jsxs("button", { type: "button", onClick: () => setDestinationType('WALLET'), className: `flex items-start gap-2.5 rounded-2xl border p-3 text-left transition ${destinationType === 'WALLET'
                                        ? 'border-slate-900 bg-[#F8FBFF]'
                                        : 'border-[#E4E4E4] bg-white hover:bg-slate-50'}`, children: [_jsx("div", { className: "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700", children: _jsx(Wallet, { className: "h-4 w-4" }) }), _jsxs("div", { children: [_jsx("div", { className: "text-xs font-semibold text-slate-900", children: "Move to Wallet" }), _jsx("div", { className: "text-[11px] text-slate-500", children: "Internal savings bucket" })] })] }), _jsxs("button", { type: "button", onClick: () => setDestinationType('BENEFICIARY'), className: `flex items-start gap-2.5 rounded-2xl border p-3 text-left transition ${destinationType === 'BENEFICIARY'
                                        ? 'border-slate-900 bg-[#F8FBFF]'
                                        : 'border-[#E4E4E4] bg-white hover:bg-slate-50'}`, children: [_jsx("div", { className: "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700", children: _jsx(Users, { className: "h-4 w-4" }) }), _jsxs("div", { children: [_jsx("div", { className: "text-xs font-semibold text-slate-900", children: "Send to Beneficiary" }), _jsx("div", { className: "text-[11px] text-slate-500", children: "External bank payout" })] })] })] })] }), destinationType === 'WALLET' ? (_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Select Wallet *" }), _jsx("select", { value: targetWalletId, onChange: (e) => setTargetWalletId(e.target.value), className: "w-full rounded-xl border border-[#E4E4E4] bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none", children: state.wallets.length === 0 ? (_jsx("option", { value: "", children: "No wallets available \u2014 create a wallet first" })) : (state.wallets.map((w) => (_jsxs("option", { value: w.id, children: [w.name, " (current bal: ", formatKobo(w.balanceKobo), ")"] }, w.id)))) })] })) : (_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Select Beneficiary *" }), _jsx("select", { value: beneficiaryId, onChange: (e) => setBeneficiaryId(e.target.value), className: "w-full rounded-xl border border-[#E4E4E4] bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none", children: state.beneficiaries.length === 0 ? (_jsx("option", { value: "", children: "No beneficiaries available \u2014 add one first" })) : (state.beneficiaries.map((b) => (_jsxs("option", { value: b.id, children: [b.name, " (", b.bankName, ")"] }, b.id)))) })] })), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-xs font-medium text-slate-700", children: "Allocation Method & Value *" }), _jsxs("div", { className: "mb-2 inline-flex rounded-xl border border-[#E4E4E4] bg-slate-50 p-1", children: [_jsx("button", { type: "button", onClick: () => setRuleType('FIXED_KOBO'), className: `rounded-lg px-3 py-1.5 text-xs font-medium transition ${ruleType === 'FIXED_KOBO' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`, children: "Fixed Amount (\u20A6)" }), _jsx("button", { type: "button", onClick: () => setRuleType('PERCENT_OF_SALARY'), className: `rounded-lg px-3 py-1.5 text-xs font-medium transition ${ruleType === 'PERCENT_OF_SALARY' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`, children: "Percentage (%)" })] }), _jsx("input", { type: "text", required: true, value: valueInput, onChange: (e) => setValueInput(e.target.value), placeholder: ruleType === 'FIXED_KOBO' ? 'e.g. 50000' : 'e.g. 20', className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none" })] }), error && (_jsx("div", { className: "rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700", children: error })), warning && (_jsx("div", { className: "rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800", children: warning })), _jsxs("div", { className: "flex items-center gap-3 pt-1", children: [_jsx("button", { type: "button", onClick: onClose, className: "flex-1 rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50", children: "Cancel" }), _jsx("button", { type: warning ? 'button' : 'submit', onClick: warning ? onClose : undefined, disabled: busy, className: "flex-1 rounded-xl bg-[#24A0ED] py-2.5 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-60", children: warning ? 'Done' : busy ? 'Saving…' : editingRule ? 'Save Rule' : 'Add Split Rule' })] })] }) }));
};
