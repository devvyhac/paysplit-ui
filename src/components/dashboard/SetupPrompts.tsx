import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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

const ACTION_CLASS = 'self-start font-semibold text-[#24A0ED] hover:underline sm:self-auto shrink-0';
const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP = { scale: 0.97, opacity: 0.74 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

export const SetupPrompts: React.FC<SetupPromptsProps> = ({ onOpenAccountDetails }) => {
  const { state } = useAppState();
  // Identity verification has its own banner.
  const prompts = (state.dashboard?.prompts ?? []).filter((p) => p.code !== 'verify_identity');

  return (
    <AnimatePresence initial={false}>
      {prompts.length > 0 && (
        <motion.ul
          key="setup-prompts"
          aria-label="Setup still to do"
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0, y: -4 }}
          transition={{ duration: 0.24, ease: IOS_EASE }}
          className="divide-y divide-[#CBE6FC]/60 overflow-hidden rounded-2xl border border-[#CBE6FC] bg-[#F4F9FF] px-3.5 py-2 sm:divide-y-0 sm:space-y-2 sm:px-5 sm:py-4"
        >
          {prompts.map((prompt) => (
            <li
              key={prompt.code}
              className="flex flex-col gap-1 py-2 text-xs text-slate-700 first:pt-1.5 last:pb-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2 sm:py-0"
            >
              <span>{prompt.message}</span>
              {LINKS[prompt.code] ? (
                <motion.span whileTap={IOS_TAP} transition={IOS_TAP_TRANSITION} style={{ willChange: 'transform, opacity' }}>
                  <Link to={LINKS[prompt.code].to} className={ACTION_CLASS}>
                    {LINKS[prompt.code].label}
                  </Link>
                </motion.span>
              ) : (
                <motion.button
                  type="button"
                  whileTap={IOS_TAP}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  onClick={onOpenAccountDetails}
                  className={ACTION_CLASS}
                >
                  View salary account
                </motion.button>
              )}
            </li>
          ))}
        </motion.ul>
      )}
    </AnimatePresence>
  );
};
