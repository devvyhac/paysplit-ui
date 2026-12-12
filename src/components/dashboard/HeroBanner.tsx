import React from 'react';
import { motion } from 'framer-motion';
import { Play, Plus, Upload } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';

interface HeroBannerProps {
  onExportCsv: () => void;
  onCreateWallet: () => void;
  onAddBeneficiary: () => void;
  onRunSplit: () => void;
}

const IOS_TAP = { scale: 0.97, opacity: 0.78 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

export const HeroBanner: React.FC<HeroBannerProps> = ({
  onExportCsv,
  onCreateWallet,
  onAddBeneficiary,
  onRunSplit,
}) => {
  const { state } = useAppState();
  // The button stays usable when this is false: the dialog previews again and explains why.
  const nothingToRun = state.dashboard?.run_now.available === false;
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <section className="hero-gradient relative overflow-hidden text-white">
      <div className="mx-auto max-w-[1320px] px-3.5 pb-5 pt-4 sm:px-6 sm:pb-8 sm:pt-6">
        {/* Bottom greeting + action buttons */}
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div>
            <h1 className="text-[20px] font-semibold leading-tight tracking-tight sm:text-[28px]">
              {greeting}, {state.user.firstName}!
            </h1>
            <p className="mt-1 text-[11px] text-slate-300 sm:text-xs">{todayFormatted}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            <motion.button
              type="button"
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={onExportCsv}
              className="order-4 inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-3 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/10 sm:order-none sm:px-4"
            >
              Export
              <Upload className="h-3.5 w-3.5 shrink-0" />
            </motion.button>
            <motion.button
              type="button"
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={onCreateWallet}
              className="order-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#24A0ED] px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1B8CD4] sm:order-none sm:px-4"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              Create Wallet
            </motion.button>
            <motion.button
              type="button"
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={onAddBeneficiary}
              className="order-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-white/20 sm:order-none sm:px-4"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              Add Beneficiary
            </motion.button>
            <motion.button
              type="button"
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={onRunSplit}
              title={nothingToRun ? 'Nothing can be split right now' : undefined}
              className={`order-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors sm:order-none sm:px-4 ${
                nothingToRun ? 'border border-white/20 bg-white/10 hover:bg-white/20' : 'bg-emerald-500 hover:bg-emerald-600'
              }`}
            >
              <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
              Run Split Now
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
};
