import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataExportCard } from '../components/DataExportCard';
import { PageHeader } from '../components/layout/PageHeader';
import { ChangePasswordModal } from '../components/modals/ChangePasswordModal';
import { SalaryAccountDetails } from '../components/SalaryAccountDetails';
import { WalletCompactRow } from '../components/WalletCardTile';
import { useAppState } from '../context/AppStateContext';
import { customerApi, customerError } from '../api/customer';
export const ProfileSettingsPage = () => {
    const { state, updateProfile } = useAppState();
    const navigate = useNavigate();
    const [firstName, setFirstName] = useState(state.user.firstName);
    const [lastName, setLastName] = useState(state.user.lastName);
    const [email, setEmail] = useState(state.user.email);
    const [phone, setPhone] = useState(state.user.phone);
    const [payday, setPayday] = useState(state.user.expectedPaydayDay);
    const [country, setCountry] = useState('NG');
    const [customer, setCustomer] = useState(null);
    const [saving, setSaving] = useState(false);
    const [profileError, setProfileError] = useState('');
    const [loadAttempt, setLoadAttempt] = useState(0);
    useEffect(() => {
        let cancelled = false;
        setProfileError('');
        customerApi.get().then((data) => {
            if (!cancelled)
                setCustomer(data);
        }).catch((error) => {
            if (!cancelled)
                setProfileError(customerError(error, 'Could not load your profile.'));
        });
        return () => { cancelled = true; };
    }, [loadAttempt]);
    useEffect(() => {
        if (!customer)
            return;
        setFirstName(customer.first_name);
        setLastName(customer.last_name);
        setEmail(customer.email);
        setPhone(customer.profile?.phone ?? '');
        setCountry(customer.profile?.country ?? 'NG');
        setPayday(customer.profile?.expected_salary_day ?? null);
    }, [customer]);
    const [savedBanner, setSavedBanner] = useState(false);
    const [passwordModalOpen, setPasswordModalOpen] = useState(false);
    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setProfileError('');
        setSavedBanner(false);
        if (saving || !customer)
            return;
        setSaving(true);
        let profileSaved = false;
        try {
            const profile = await customerApi.saveProfile({
                country: country.trim(), phone: phone.trim(), expected_salary_day: payday,
            });
            profileSaved = true;
            setPhone(profile.phone);
            setCountry(profile.country);
            setPayday(profile.expected_salary_day);
            updateProfile({
                phone: profile.phone,
                expectedPaydayDay: profile.expected_salary_day,
                nextSalaryDate: profile.next_expected_salary_date,
            });
            const updated = firstName.trim() === customer.first_name && lastName.trim() === customer.last_name
                ? customer
                : await customerApi.saveNames(firstName.trim(), lastName.trim());
            setCustomer({ ...updated, profile });
            updateProfile({ firstName: updated.first_name, lastName: updated.last_name });
            setSavedBanner(true);
        }
        catch (error) {
            const message = customerError(error, 'Could not save your profile.');
            setProfileError(profileSaved ? `Contact details saved. Name update failed. ${message}` : message);
        }
        finally {
            setSaving(false);
        }
    };
    const initials = `${state.user.firstName?.[0] ?? 'P'}${state.user.lastName?.[0] ?? 'C'}`.toUpperCase();
    return (_jsxs("main", { className: "mx-auto max-w-[1320px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Profile & Setting", breadcrumbs: [{ label: 'Dashboard', to: '/dashboard' }, { label: 'Profile & Setting' }] }), _jsxs("div", { className: "grid grid-cols-1 gap-5 lg:grid-cols-12", children: [_jsxs("div", { className: "space-y-5 lg:col-span-4", children: [_jsxs("div", { className: "ice-card rounded-3xl p-5", children: [_jsxs("div", { className: "flex items-center gap-3.5", children: [_jsx("div", { className: "flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-lg font-bold text-white", children: initials }), _jsxs("div", { children: [_jsxs("h2", { className: "text-lg font-bold text-slate-900", children: [state.user.firstName, " ", state.user.lastName] }), _jsx("p", { className: "text-xs text-slate-500", children: state.user.kycTier ? `KYC tier: ${state.user.kycTier}` : '' })] })] }), _jsx("div", { className: "mt-5 space-y-2.5 text-xs", children: _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-slate-500", children: "Member since:" }), _jsx("span", { className: "font-medium text-slate-900", children: state.user.memberSince })] }) }), state.user.kycStatus !== 'VERIFIED' && (_jsx("button", { type: "button", onClick: () => navigate('/kyc'), className: "mt-5 w-full rounded-xl bg-[#24A0ED] py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]", children: "Complete KYC Verification" }))] }), _jsxs("section", { "aria-labelledby": "account-details-heading", className: "rounded-3xl border border-[#E4E4E4] bg-[#F7F7F7] p-2 shadow-card", children: [_jsx("h2", { id: "account-details-heading", className: "px-5 pb-3 pt-2.5 text-base font-medium text-slate-900", children: "Account Details" }), _jsx("div", { className: "rounded-[20px] border border-[#E4E4E4] bg-white p-3.5", children: _jsx(SalaryAccountDetails, { inline: true }, state.user.id) }), _jsx("h3", { className: "mb-3 mt-5 px-5 text-base font-medium text-slate-900", children: "Wallets" }), _jsx("div", { className: "space-y-2", children: state.wallets.length === 0 ? (_jsx("p", { className: "text-xs text-slate-500", children: "No wallets created yet." })) : (state.wallets.map((w) => (_jsx(WalletCompactRow, { wallet: w, onClick: () => navigate(`/destinations/wallet/${w.id}`) }, w.id)))) })] })] }), _jsxs("div", { className: "space-y-5 lg:col-span-8", children: [_jsxs("form", { onSubmit: handleSaveProfile, className: "rounded-3xl border border-[#E4E4E4] bg-white p-6 shadow-card space-y-6", children: [profileError && _jsx("p", { role: "alert", className: "text-sm text-red-700", children: profileError }), !customer && (profileError
                                        ? _jsx("button", { type: "button", onClick: () => setLoadAttempt((value) => value + 1), children: "Retry loading profile" })
                                        : _jsx("p", { role: "status", children: "Loading profile\u2026" })), _jsxs("fieldset", { disabled: saving || !customer, className: "space-y-6", children: [_jsxs("div", { children: [_jsx("h3", { className: "text-sm font-semibold text-slate-900", children: "Personal details" }), _jsxs("div", { className: "mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-xs text-slate-600", children: "First name" }), _jsx("input", { type: "text", "aria-label": "First name", value: firstName, required: true, onChange: (e) => setFirstName(e.target.value), className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none" })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-xs text-slate-600", children: "Last name" }), _jsx("input", { type: "text", "aria-label": "Last name", value: lastName, required: true, onChange: (e) => setLastName(e.target.value), className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none" })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-xs text-slate-600", children: "Email address" }), _jsx("input", { type: "email", "aria-label": "Email address", value: email, readOnly: true, className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none" })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-xs text-slate-600", children: "Phone Number" }), _jsx("input", { type: "tel", "aria-label": "Phone number", value: phone, required: true, onChange: (e) => setPhone(e.target.value), className: "w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none" })] }), _jsxs("label", { className: "block text-xs text-slate-600", children: ["Country code", _jsx("input", { required: true, minLength: 2, maxLength: 2, value: country, onChange: (event) => setCountry(event.target.value), className: "mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" })] })] })] }), _jsxs("div", { className: "border-t border-slate-100 pt-5", children: [_jsx("h3", { className: "text-sm font-semibold text-slate-900", children: "Salary Schedule" }), _jsx("div", { className: "mt-3.5 space-y-3.5", children: _jsx("div", { className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2", children: _jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-xs text-slate-600", children: "Expected Payday Day of Month" }), _jsxs("select", { "aria-label": "Expected payday", value: payday ?? '', onChange: (e) => setPayday(e.target.value ? Number(e.target.value) : null), className: "w-full rounded-xl border border-[#E4E4E4] bg-white px-3 py-2.5 text-sm focus:border-[#24A0ED] focus:outline-none", children: [_jsx("option", { value: "", children: "Select day" }), Array.from({ length: 31 }, (_, index) => index + 1).map((d) => (_jsx("option", { value: d, children: d }, d)))] })] }) }) })] }), _jsxs("div", { className: "flex items-center justify-between pt-1", children: [savedBanner ? (_jsx("span", { role: "status", className: "text-xs font-medium text-emerald-600", children: "Profile saved." })) : (_jsx("span", {})), _jsx("button", { type: "submit", className: "rounded-xl bg-[#24A0ED] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]", children: saving ? 'Saving…' : 'Save Changes' })] })] })] }), _jsxs("div", { className: "rounded-3xl border border-[#E4E4E4] bg-white p-6 shadow-card", children: [_jsx("h3", { className: "text-sm font-semibold text-slate-900", children: "Security" }), _jsxs("div", { className: "mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E4E4] p-4", children: [_jsx("div", { children: _jsx("p", { className: "text-xs font-semibold text-slate-900", children: "Password" }) }), _jsx("button", { type: "button", onClick: () => setPasswordModalOpen(true), className: "rounded-xl border border-[#24A0ED] px-4 py-2 text-xs font-semibold text-[#24A0ED] hover:bg-[#F4F9FF] disabled:opacity-50", children: "Change password" })] })] }), _jsx(DataExportCard, {})] })] }), passwordModalOpen && _jsx(ChangePasswordModal, { onClose: () => setPasswordModalOpen(false) })] }));
};
