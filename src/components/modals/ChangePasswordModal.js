import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import apiClient from '../../api/client';
import { customerError } from '../../api/customer';
import { ModalShell } from './ModalShell';
const INPUT_CLASS = 'w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm';
const BUTTON_CLASS = 'rounded-xl bg-[#24A0ED] py-2.5 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-60';
// Mirrors the backend password policy so most mistakes are caught before sending.
function passwordProblem(current, next, confirm) {
    if (next.length < 8 || !/[A-Z]/.test(next) || !/[a-z]/.test(next) || !/\d/.test(next)) {
        return 'Use at least 8 characters with an uppercase letter, a lowercase letter and a number.';
    }
    if (next !== confirm)
        return 'New passwords do not match.';
    if (next === current)
        return 'New password must differ from the current password.';
    return '';
}
export const ChangePasswordModal = ({ onClose }) => {
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [done, setDone] = useState(false);
    const submit = async (event) => {
        event.preventDefault();
        if (saving)
            return;
        const problem = passwordProblem(current, next, confirm);
        setError(problem);
        if (problem)
            return;
        setSaving(true);
        try {
            await apiClient.changePassword(current, next, confirm);
            setDone(true);
        }
        catch (failure) {
            setError(customerError(failure, 'Could not change your password.'));
        }
        finally {
            setSaving(false);
        }
    };
    const fields = [
        { label: 'Current Password', value: current, set: setCurrent, autoComplete: 'current-password' },
        { label: 'New Password', value: next, set: setNext, autoComplete: 'new-password' },
        { label: 'Confirm New Password', value: confirm, set: setConfirm, autoComplete: 'new-password' },
    ];
    return (_jsx(ModalShell, { open: true, onClose: onClose, title: "Change Password", subtitle: "Update your PaySplit sign-in credentials", maxWidthClass: "max-w-md", children: done ? (_jsxs("div", { className: "py-4 text-center", children: [_jsx("p", { className: "text-sm font-semibold text-emerald-700", role: "status", children: "Password changed. Your other sessions can no longer be renewed." }), _jsx("button", { type: "button", onClick: onClose, className: `mt-4 px-5 ${BUTTON_CLASS}`, children: "Done" })] })) : (_jsxs("form", { onSubmit: submit, className: "space-y-3.5", children: [fields.map((field) => (_jsxs("label", { className: "block text-xs font-medium text-slate-700", children: [_jsx("span", { className: "mb-1 block", children: field.label }), _jsx("input", { type: "password", required: true, maxLength: 128, autoComplete: field.autoComplete, value: field.value, onChange: (e) => field.set(e.target.value), className: INPUT_CLASS })] }, field.label))), error && _jsx("p", { className: "text-xs text-red-600", role: "alert", children: error }), _jsx("button", { type: "submit", disabled: saving, className: `w-full ${BUTTON_CLASS}`, children: saving ? 'Updating…' : 'Update Password' })] })) }));
};
