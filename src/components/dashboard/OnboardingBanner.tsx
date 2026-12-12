import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, IdCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const IOS_TAP = { scale: 0.97, opacity: 0.78 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

export const OnboardingBanner: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#CBE6FC] bg-[#F4F9FF] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
      <div className="flex items-start gap-3 sm:items-center sm:gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E1EFFC] bg-white text-[#24A0ED] shadow-sm">
          <IdCard className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">Complete Onboarding</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:mt-0">
            Verify your account with BVN or NIN to unlock automated splitting and dedicated payouts.
          </p>
        </div>
      </div>

      <motion.button
        type="button"
        whileTap={IOS_TAP}
        transition={IOS_TAP_TRANSITION}
        style={{ willChange: 'transform, opacity' }}
        onClick={() => navigate('/kyc')}
        className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B8CD4] sm:w-auto"
      >
        Complete Onboarding
        <ArrowRight className="h-3.5 w-3.5" />
      </motion.button>
    </div>
  );
};
