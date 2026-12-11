import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
const LINKS = {
    complete_profile: { to: '/profile', label: 'Complete profile' },
    create_split_rule: { to: '/split-rules', label: 'Add a rule' },
    set_expected_salary_day: { to: '/profile', label: 'Set salary day' },
    review_paused_rules: { to: '/split-rules', label: 'Review rules' },
    rules_over_allocated: { to: '/split-rules', label: 'Fix rules' },
};
const ACTION_CLASS = 'font-semibold text-[#24A0ED] hover:underline';
export const SetupPrompts = ({ onOpenAccountDetails }) => {
    const { state } = useAppState();
    // Identity verification has its own banner.
    const prompts = (state.dashboard?.prompts ?? []).filter((p) => p.code !== 'verify_identity');
    if (prompts.length === 0)
        return null;
    return (_jsx("ul", { "aria-label": "Setup still to do", className: "space-y-2 rounded-2xl border border-[#CBE6FC] bg-[#F4F9FF] px-5 py-4", children: prompts.map((prompt) => (_jsxs("li", { className: "flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700", children: [_jsx("span", { children: prompt.message }), LINKS[prompt.code] ? (_jsx(Link, { to: LINKS[prompt.code].to, className: ACTION_CLASS, children: LINKS[prompt.code].label })) : (_jsx("button", { type: "button", onClick: onOpenAccountDetails, className: ACTION_CLASS, children: "View salary account" }))] }, prompt.code))) }));
};
