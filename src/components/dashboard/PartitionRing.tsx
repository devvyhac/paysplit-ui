import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { summarizeSplit } from '../../lib/lastSplit';
import { formatKobo } from '../../lib/money';

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP = { scale: 0.97, opacity: 0.78 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

export const PartitionRing: React.FC = () => {
  const { state } = useAppState();
  const split = summarizeSplit(state.lastSplit);

  const walletPct = split.baseKobo > 0 ? Math.round((split.walletKobo * 100) / split.baseKobo) : 0;
  const benPct = split.baseKobo > 0 ? Math.round((split.beneficiaryKobo * 100) / split.baseKobo) : 0;
  const remainingPct = split.baseKobo > 0 ? Math.max(0, 100 - walletPct - benPct) : 0;

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const walletArc = (walletPct / 100) * circumference;
  const benArc = (benPct / 100) * circumference;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900 sm:font-medium sm:text-slate-800">Last Split</p>
        <motion.span whileTap={IOS_TAP} transition={IOS_TAP_TRANSITION} style={{ willChange: 'transform, opacity' }}>
          <Link to="/split-rules" className="inline-flex items-center gap-0.5 text-xs font-medium text-[#24A0ED] hover:underline">
            See rules <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </motion.span>
      </div>

      <div className="mt-3.5 flex flex-col gap-3.5 sm:mt-4 sm:flex-row sm:items-center sm:gap-6 lg:mt-0 lg:flex-col lg:items-stretch lg:gap-0">
        <div className="flex items-center justify-center rounded-2xl border border-slate-100 bg-[#FBFDFF] py-4 sm:shrink-0 sm:px-8 lg:my-5 lg:px-0 lg:py-5">
          <div className="relative flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40 lg:h-44 lg:w-44">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="12"
              />
              {benArc > 0 && (
                <motion.circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="#111827"
                  strokeWidth="12"
                  initial={{ strokeDasharray: `0 ${circumference}` }}
                  animate={{ strokeDasharray: `${benArc} ${circumference}` }}
                  transition={IOS_SPRING}
                  strokeLinecap="round"
                />
              )}
              {walletArc > 0 && (
                <motion.circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="#24A0ED"
                  strokeWidth="12"
                  initial={{ strokeDasharray: `0 ${circumference}` }}
                  animate={{ strokeDasharray: `${walletArc} ${circumference}`, strokeDashoffset: -benArc }}
                  transition={IOS_SPRING}
                  strokeLinecap="round"
                />
              )}
            </svg>
            <div className="absolute text-center">
              <p className="text-[11px] text-slate-500">Salary Remaining</p>
              <p className="mt-0.5 text-base font-bold text-slate-900 tabular-nums lg:text-lg">
                {formatKobo(split.remainingKobo)}
              </p>
              <p className="text-[11px] font-medium text-emerald-600">
                {split.baseKobo > 0 ? `${remainingPct}% Left` : '-% Left'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-0.5 sm:flex-1 sm:grid-cols-1 sm:gap-4 lg:grid-cols-2 lg:gap-3 lg:pt-1">
          <motion.div whileTap={IOS_TAP} transition={IOS_TAP_TRANSITION} style={{ willChange: 'transform, opacity' }}>
            <Link to="/destinations" className="flex items-center justify-between border-l-[3px] border-[#24A0ED] pl-2.5 transition-opacity hover:opacity-80">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 tabular-nums">{formatKobo(split.walletKobo)}</p>
                <p className="text-[11px] text-slate-500">Wallets</p>
              </div>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </Link>
          </motion.div>

          <motion.div whileTap={IOS_TAP} transition={IOS_TAP_TRANSITION} style={{ willChange: 'transform, opacity' }}>
            <Link to="/destinations?tab=beneficiary" className="flex items-center justify-between border-l-[3px] border-slate-900 pl-2.5 transition-opacity hover:opacity-80">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 tabular-nums">{formatKobo(split.beneficiaryKobo)}</p>
                <p className="text-[11px] text-slate-500">Beneficiaries</p>
              </div>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </Link>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
