import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ArrowRight, IdCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
export const OnboardingBanner = () => {
    const navigate = useNavigate();
    return (_jsxs("div", { className: "flex flex-col gap-3 rounded-2xl border border-[#CBE6FC] bg-[#F4F9FF] px-5 py-4 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { className: "flex items-center gap-3.5", children: [_jsx("div", { className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#24A0ED] shadow-sm border border-[#E1EFFC]", children: _jsx(IdCard, { className: "h-5 w-5" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold text-slate-900", children: "Complete Onboarding" }), _jsx("p", { className: "text-xs text-slate-600", children: "Verify your account with BVN or NIN to unlock automated splitting and dedicated payouts." })] })] }), _jsxs("button", { type: "button", onClick: () => navigate('/kyc'), className: "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]", children: ["Complete Onboarding", _jsx(ArrowRight, { className: "h-3.5 w-3.5" })] })] }));
};
