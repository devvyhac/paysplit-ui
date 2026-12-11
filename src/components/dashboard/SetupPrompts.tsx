import React from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';

interface SetupPromptsProps {
  onOpenAccountDetails: () => void;
}

const LINKS: Record<string, { to: string; label: string }> = {
  complete_profile: { to: '/profile', label: 'Complete profile' },
  create_split_rule: { to: '/split-rules', label: 'Add a rule' },
  set_expected_salary_day: { to: '/profile', label: 'Set salary day' },
  review_paused_rules: { to: '/split-rules', label: 'Review rules' },
  rules_over_allocated: { to: '/split-rules', label: 'Fix rules' },
};

const ACTION_CLASS = 'font-semibold text-[#24A0ED] hover:underline';

export const SetupPrompts: React.FC<SetupPromptsProps> = ({ onOpenAccountDetails }) => {
  const { state } = useAppState();
  // Identity verification has its own banner.
  const prompts = (state.dashboard?.prompts ?? []).filter((p) => p.code !== 'verify_identity');
  if (prompts.length === 0) return null;

  return (
    <ul aria-label="Setup still to do" className="space-y-2 rounded-2xl border border-[#CBE6FC] bg-[#F4F9FF] px-5 py-4">
      {prompts.map((prompt) => (
        <li key={prompt.code} className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <span>{prompt.message}</span>
          {LINKS[prompt.code] ? (
            <Link to={LINKS[prompt.code].to} className={ACTION_CLASS}>
              {LINKS[prompt.code].label}
            </Link>
          ) : (
            <button type="button" onClick={onOpenAccountDetails} className={ACTION_CLASS}>
              View salary account
            </button>
          )}
        </li>
      ))}
    </ul>
  );
};
