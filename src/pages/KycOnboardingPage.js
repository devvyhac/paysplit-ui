import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { IdCard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { useAppState } from '../context/AppStateContext';
import { customerApi, customerError, kycProfilePatch } from '../api/customer';
const fieldClass = 'block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm';
const actionClass = 'rounded-xl bg-[#24A0ED] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50';
function readSelfie(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}
export const KycOnboardingPage = () => {
    const { updateProfile } = useAppState();
    const [status, setStatus] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [idType, setIdType] = useState('bvn');
    const [identifier, setIdentifier] = useState('');
    const [code, setCode] = useState('');
    const applyStatus = (result) => {
        setStatus(result);
        setIdentifier('');
        setCode('');
    };
    useEffect(() => {
        let cancelled = false;
        customerApi.getKyc().then((result) => {
            if (!cancelled) {
                setStatus(result);
                if (result.id_type === 'nin' || result.id_type === 'bvn')
                    setIdType(result.id_type);
            }
        }).catch((reason) => {
            if (!cancelled)
                setError(customerError(reason, 'Could not load your verification status.'));
        }).finally(() => {
            if (!cancelled)
                setLoading(false);
        });
        return () => { cancelled = true; };
    }, []);
    useEffect(() => {
        if (!status)
            return;
        updateProfile(kycProfilePatch(status));
    }, [status, updateProfile]);
    const request = async (operation) => {
        if (loading)
            return;
        setLoading(true);
        setError('');
        try {
            applyStatus(await operation());
        }
        catch (reason) {
            setError(customerError(reason, 'Could not complete this verification step. Try again.'));
        }
        finally {
            setLoading(false);
        }
    };
    const action = status?.next_action;
    const starting = action === 'start_kyc' || action === 'restart_kyc';
    const needsSelfie = action === 'submit_liveness' || starting;
    const submit = (event) => {
        event.preventDefault();
        if (action === 'submit_code')
            void request(() => customerApi.submitCode(code.trim()));
        if (needsSelfie) {
            const selfie = new FormData(event.currentTarget).get('selfie');
            if (!(selfie instanceof File) || !selfie.size)
                return;
            if (selfie.size > 2000000) {
                setError('Choose a selfie of at most 2 MB.');
                return;
            }
            void request(async () => {
                const image = await readSelfie(selfie);
                return starting
                    ? customerApi.startKyc(idType, identifier.trim(), image)
                    : customerApi.submitLiveness(image);
            });
        }
    };
    return (_jsxs("main", { className: "mx-auto max-w-[1160px] px-4 py-6 sm:px-6", children: [_jsx(PageHeader, { title: "Complete KYC", breadcrumbs: [{ label: 'Dashboard', to: '/dashboard' }, { label: 'Onboarding' }] }), _jsxs("section", { className: "mx-auto max-w-2xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-card", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx(IdCard, { className: "h-7 w-7 text-[#24A0ED]" }), _jsx("h2", { className: "text-xl font-semibold", children: "Identity verification" })] }), status && _jsxs("p", { role: "status", className: "text-sm font-medium capitalize", children: [status.overall_status.replace(/_/g, ' '), status.identifier_masked && ` · ${status.id_type?.toUpperCase()} ${status.identifier_masked}`] }), status?.failure_reason && _jsx("p", { className: "text-sm text-red-700", children: status.failure_reason }), error && _jsx("p", { role: "alert", className: "text-sm text-red-700", children: error }), loading && _jsx("p", { role: "status", className: "text-sm", children: "Loading verification\u2026" }), starting && _jsx(Link, { to: "/profile", className: "text-sm text-sky-700 underline", children: "Edit country and phone in your profile" }), (starting || action === 'submit_code' || action === 'submit_liveness') && (_jsx("form", { onSubmit: submit, children: _jsxs("fieldset", { disabled: loading, className: "space-y-4", children: [starting && _jsxs(_Fragment, { children: [_jsxs("label", { className: "block text-sm", children: ["ID type", _jsxs("select", { className: fieldClass, value: idType, onChange: (event) => setIdType(event.target.value === 'nin' ? 'nin' : 'bvn'), children: [_jsx("option", { value: "bvn", children: "BVN" }), _jsx("option", { value: "nin", children: "NIN" })] })] }), _jsxs("label", { className: "block text-sm", children: [idType.toUpperCase(), " number", _jsx("input", { className: fieldClass, value: identifier, onChange: (event) => setIdentifier(event.target.value), required: true, inputMode: "numeric", pattern: "[0-9]{11}", maxLength: 11, autoComplete: "off" })] })] }), action === 'submit_code' && _jsxs("label", { className: "block text-sm", children: ["Verification code", _jsx("input", { className: fieldClass, value: code, onChange: (event) => setCode(event.target.value), required: true, minLength: 4, maxLength: 12, autoComplete: "one-time-code" })] }), needsSelfie && _jsxs("label", { className: "block text-sm", children: ["Selfie", _jsx("input", { className: fieldClass, type: "file", name: "selfie", accept: "image/jpeg,image/png", capture: "user", required: true }, status?.verification_id ?? '')] }), _jsx("p", { className: "text-sm text-slate-700", children: "Once your identity is verified, we share your name, email address and phone number with Paystack, our payment partner, to open your salary account." }), _jsx("button", { className: actionClass, type: "submit", children: starting ? 'Start verification' : action === 'submit_code' ? 'Submit code' : 'Submit selfie' })] }) })), action === 'await_verification' && _jsx("p", { className: "text-sm", children: "Your verification is being reviewed." }), action === 'complete' && _jsx(Link, { className: "text-sm text-sky-700 underline", to: "/dashboard", children: "Back to dashboard" }), status && !starting && !['submit_code', 'submit_liveness', 'await_verification', 'complete'].includes(status.next_action)
                        && _jsx("p", { role: "alert", className: "text-sm", children: "The next verification step is unavailable. Refresh your status." }), action !== 'complete' && _jsx("button", { type: "button", disabled: loading, className: "text-sm text-sky-700 underline disabled:opacity-50", onClick: () => void request(customerApi.getKyc), children: "Refresh verification status" })] })] }));
};
