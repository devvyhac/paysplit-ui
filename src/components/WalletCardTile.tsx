import React from 'react';
import { motion } from 'framer-motion';
import { Activity, Briefcase, Plane, Shield, Sparkles } from 'lucide-react';
import { formatDateShort, formatKobo } from '../lib/money';
import { Wallet, WalletColor } from '../types/paysplit';

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP = { scale: 0.97, opacity: 0.74 };
const IOS_TAP_ROW = { scale: 0.985, opacity: 0.82 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

export const WALLET_STYLE_MAP: Record<
  WalletColor,
  { bg: string; iconBg: string; border: string }
> = {
  green: {
    bg: 'bg-gradient-to-br from-[#EAFDF0] via-[#F4FEF7] to-white',
    iconBg: 'bg-emerald-500',
    border: 'border-emerald-100',
  },
  red: {
    bg: 'bg-gradient-to-br from-[#FFF0EE] via-[#FFF8F7] to-white',
    iconBg: 'bg-rose-500',
    border: 'border-rose-100',
  },
  purple: {
    bg: 'bg-gradient-to-br from-[#F4EEFF] via-[#FAF7FF] to-white',
    iconBg: 'bg-violet-500',
    border: 'border-violet-100',
  },
  blue: {
    bg: 'bg-gradient-to-br from-[#EAF6FF] via-[#F4FAFF] to-white',
    iconBg: 'bg-[#24A0ED]',
    border: 'border-sky-100',
  },
  amber: {
    bg: 'bg-gradient-to-br from-[#FFF7E6] via-[#FFFCF4] to-white',
    iconBg: 'bg-amber-500',
    border: 'border-amber-100',
  },
};

export function getWalletCategoryIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes('vacat') || lower.includes('trip')) return Plane;
  if (lower.includes('emerg')) return Activity;
  if (lower.includes('invest') || lower.includes('wealth')) return Briefcase;
  if (lower.includes('rent') || lower.includes('hous')) return Shield;
  return Sparkles;
}

interface WalletCompactRowProps {
  wallet: Wallet;
  onClick: () => void;
}

export const WalletCompactRow: React.FC<WalletCompactRowProps> = ({ wallet, onClick }) => {
  const styles = WALLET_STYLE_MAP[wallet.color] ?? WALLET_STYLE_MAP.blue;
  const Icon = getWalletCategoryIcon(wallet.category);

  return (
    <motion.button
      type="button"
      whileTap={IOS_TAP_ROW}
      transition={IOS_TAP_TRANSITION}
      style={{ willChange: 'transform, opacity' }}
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-3 text-left transition hover:shadow-sm sm:p-3.5 ${styles.bg} ${styles.border}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${styles.iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{wallet.name}</p>
          <p className="truncate text-xs text-slate-500">{wallet.category}</p>
        </div>
      </div>
      <span className="shrink-0 text-sm font-bold text-slate-900 tabular-nums">{formatKobo(wallet.balanceKobo)}</span>
    </motion.button>
  );
};

interface WalletGoalCardProps {
  wallet: Wallet;
  onView: () => void;
}

export const WalletGoalCard: React.FC<WalletGoalCardProps> = ({ wallet, onView }) => {
  const styles = WALLET_STYLE_MAP[wallet.color] ?? WALLET_STYLE_MAP.blue;
  const Icon = getWalletCategoryIcon(wallet.category);

  const pct =
    wallet.targetKobo && wallet.targetKobo > 0
      ? Math.min(100, Math.round((wallet.balanceKobo * 100) / wallet.targetKobo))
      : null; // No target, no progress to report.

  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border p-4 transition hover:shadow-sm sm:p-5 ${styles.bg} ${styles.border}`}
    >
      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white sm:h-11 sm:w-11 ${styles.iconBg}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{wallet.name}</p>
            <p className="truncate text-xs text-slate-500">{wallet.category}</p>
          </div>
        </div>
        <span className="shrink-0 text-[15px] font-bold text-slate-900 tabular-nums sm:text-lg">
          {formatKobo(wallet.balanceKobo)}
        </span>
      </div>

      <div className="mt-4 sm:mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-500 tabular-nums">
            Target: {wallet.targetKobo ? formatKobo(wallet.targetKobo) : 'No limit'}
          </span>
          {pct !== null && <span className="font-semibold text-slate-900 tabular-nums">{pct}%</span>}
        </div>
        {pct !== null && (
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={IOS_SPRING}
              className="striped-progress h-full rounded-full bg-slate-900"
            />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs sm:mt-5">
        <span className="text-slate-400">Created: {formatDateShort(wallet.createdAt)}</span>
        <motion.button
          type="button"
          whileTap={IOS_TAP}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          onClick={onView}
          className="font-semibold text-slate-900 hover:text-[#24A0ED]"
        >
          View wallet →
        </motion.button>
      </div>
    </div>
  );
};
