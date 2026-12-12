import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { summarizeSplit } from '../../lib/lastSplit';
import { formatKobo } from '../../lib/money';

interface KpiRowProps {
  onOpenAccountDetails: () => void;
}

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP = { scale: 0.97, opacity: 0.78 };
const IOS_TAP_CARD = { scale: 0.985, opacity: 0.85 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

export const KpiRow: React.FC<KpiRowProps> = ({ onOpenAccountDetails }) => {
  const { state, dashboardError } = useAppState();
  const { dashboard } = state;
  const [hideBalance, setHideBalance] = useState(false);

  const activeRulesCount = state.rules.filter((r) => r.status === 'ACTIVE').length;
  const split = summarizeSplit(state.lastSplit);
  const allocationPercent = split.baseKobo > 0 ? Math.round((split.allocatedKobo * 100) / split.baseKobo) : 0;

  // Never show zero for a figure the API has not given us.
  const missing = dashboardError ? 'Unavailable' : 'Loading…';
  const money = (kobo: number | undefined) => (kobo === undefined ? missing : formatKobo(kobo));

  const nextPaydayLabel = !dashboard
    ? missing
    : dashboard.next_expected_salary_date
    ? new Date(`${dashboard.next_expected_salary_date}T00:00:00`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '-';

  const awaitedLabel = dashboard?.salary_awaited_since
    ? new Date(`${dashboard.salary_awaited_since}T00:00:00`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : null;

  const fundStatusReady = (dashboard?.remaining_salary_kobo ?? 0) > 0;
  const walletCount = dashboard?.wallets.length ?? 0;

  const balanceDisplay = dashboard && hideBalance ? '₦••••••' : money(dashboard?.remaining_salary_kobo);

  return (
    <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
      {/* Salary Account Balance (Left primary metric) */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:flex-row sm:items-center sm:p-5 lg:col-span-4 lg:flex-col lg:items-stretch">
        <div>
          <p className="text-xs font-medium text-slate-500 sm:text-slate-600">Salary Account Balance</p>
          <div className="mt-1.5 flex items-center gap-2.5 sm:mt-2.5 sm:gap-3">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={hideBalance ? 'hidden' : 'visible'}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.16, ease: IOS_EASE }}
                className="text-[26px] font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl"
              >
                {balanceDisplay}
              </motion.span>
            </AnimatePresence>
            <motion.button
              type="button"
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => setHideBalance((v) => !v)}
              aria-label="Toggle balance visibility"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100"
            >
              {hideBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </motion.button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 sm:mt-0 lg:mt-4">
          <motion.button
            type="button"
            whileTap={IOS_TAP}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={onOpenAccountDetails}
            className="font-semibold text-[#24A0ED] hover:underline sm:font-medium"
          >
            Salary Account Setup
          </motion.button>
        </div>
      </div>

      {/* Three Ice-Blue KPI Cards: 2+1 on Mobile, 3-Col on Tablet/Desktop */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:col-span-8">
        <motion.div whileTap={IOS_TAP_CARD} transition={IOS_TAP_TRANSITION} style={{ willChange: 'transform, opacity' }} className="h-full">
          <Link to="/split-rules" className="ice-card group flex h-full flex-col justify-between rounded-2xl p-3.5 transition hover:border-[#24A0ED]/40 sm:p-5">
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-600 sm:text-xs">
              <span className="truncate">Last Split Allocated</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#24A0ED] sm:h-4 sm:w-4" />
            </div>
            <p className="mt-2 truncate text-[17px] font-bold text-slate-900 tabular-nums sm:mt-3 sm:text-2xl">
              {formatKobo(split.allocatedKobo)}
            </p>
            <div className="mt-2 flex flex-col gap-0.5 text-[11px] sm:mt-3 sm:flex-row sm:items-center sm:justify-between sm:text-xs">
              <span className="truncate text-slate-500">
                {activeRulesCount > 0 ? `${activeRulesCount} active rules` : 'No set rule'}
              </span>
              <span className="truncate font-medium text-emerald-600">
                {allocationPercent > 0 ? `${allocationPercent}% of ${split.baseLabel}` : '-'}
              </span>
            </div>
          </Link>
        </motion.div>

        <motion.div whileTap={IOS_TAP_CARD} transition={IOS_TAP_TRANSITION} style={{ willChange: 'transform, opacity' }} className="h-full">
          <Link to="/destinations" className="ice-card group flex h-full flex-col justify-between rounded-2xl p-3.5 transition hover:border-[#24A0ED]/40 sm:p-5">
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-600 sm:text-xs">
              <span className="truncate">Total in Wallets</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#24A0ED] sm:h-4 sm:w-4" />
            </div>
            <p className="mt-2 truncate text-[17px] font-bold text-slate-900 tabular-nums sm:mt-3 sm:text-2xl">
              {money(dashboard?.total_wallet_balance_kobo)}
            </p>
            <div className="mt-2 flex flex-col gap-0.5 text-[11px] sm:mt-3 sm:flex-row sm:items-center sm:justify-between sm:text-xs">
              <span className="text-slate-500">Active wallets</span>
              <span className="truncate font-medium text-slate-800">
                {!dashboard ? '-' : walletCount > 0 ? `${walletCount} Target wallets` : 'No wallet created'}
              </span>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileTap={IOS_TAP_CARD}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="col-span-2 h-full sm:col-span-1"
        >
          <Link to="/split-rules" className="ice-card group flex h-full flex-col justify-between rounded-2xl p-3.5 transition hover:border-[#24A0ED]/40 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 sm:text-xs">
              <span>Next Expected Salary</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#24A0ED] sm:h-4 sm:w-4" />
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 sm:mt-3 sm:block">
              <p className="text-[17px] font-bold text-slate-900 tabular-nums sm:text-2xl">{nextPaydayLabel}</p>
              <div className="flex items-center gap-1.5 text-[11px] sm:hidden">
                <span className="text-slate-500">Status:</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    !dashboard
                      ? 'bg-slate-100 text-slate-500'
                      : fundStatusReady
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-600'
                  }`}
                >
                  {!dashboard ? '-' : fundStatusReady ? 'Ready' : 'Unavailable'}
                </span>
              </div>
            </div>
            {awaitedLabel && (
              <p role="status" className="mt-1 text-xs font-medium text-amber-700">
                Salary expected {awaitedLabel} is still awaited
              </p>
            )}
            <div className="mt-3 hidden items-center justify-between text-xs sm:flex">
              <span className="text-slate-500">Fund Status:</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  !dashboard
                    ? 'bg-slate-100 text-slate-500'
                    : fundStatusReady
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-600'
                }`}
              >
                {!dashboard ? '-' : fundStatusReady ? 'Ready' : 'Unavailable'}
              </span>
            </div>
          </Link>
        </motion.div>
      </div>

      {/* Mobile Compact Single-Row All-Time Summary Card (< 640px) */}
      <div className="rounded-2xl border border-[#E4E4E4] bg-white p-3.5 shadow-card sm:hidden">
        <div className="grid grid-cols-3 gap-2 divide-x divide-slate-100">
          <div className="min-w-0 pr-1">
            <p className="truncate text-[10px] font-medium text-slate-500">Salary (All Time)</p>
            <p className="mt-1 truncate text-[13px] font-bold text-slate-900 tabular-nums">
              {money(dashboard?.salary_received_kobo)}
            </p>
          </div>
          <div className="min-w-0 pl-2 pr-1">
            <p className="truncate text-[10px] font-medium text-slate-500">Allocated</p>
            <p className="mt-1 truncate text-[13px] font-bold text-slate-900 tabular-nums">
              {money(dashboard?.allocated_kobo)}
            </p>
          </div>
          <div className="min-w-0 pl-2">
            <p className="truncate text-[10px] font-medium text-slate-500">Pending</p>
            <p
              className={`mt-1 truncate text-[13px] font-bold tabular-nums ${
                (dashboard?.pending_payouts_kobo ?? 0) > 0 ? 'text-amber-600' : 'text-slate-900'
              }`}
            >
              {money(dashboard?.pending_payouts_kobo)}
            </p>
          </div>
        </div>
        {dashboard && (
          <div className="mt-2.5 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
            <p className="truncate">
              {formatKobo(dashboard.wallet_allocated_kobo)} to wallets · {formatKobo(dashboard.beneficiary_paid_kobo)}{' '}
              paid to beneficiaries
            </p>
            {!!dashboard.wallet_returned_kobo && (
              <p className="mt-0.5 truncate">
                {formatKobo(dashboard.wallet_returned_kobo)} later moved back from wallets
              </p>
            )}
          </div>
        )}
      </div>

      {/* Tablet & Desktop 3-Card All-Time Row (640px+, preserved verbatim) */}
      <div className="hidden sm:grid sm:grid-cols-3 sm:gap-4 lg:col-span-12">
        <div className="rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card">
          <p className="text-xs font-medium text-slate-600">Salary Received (all time)</p>
          <p className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">{money(dashboard?.salary_received_kobo)}</p>
          <p className="mt-3 text-xs text-slate-500">
            {!dashboard ? '-' : dashboard.salary_received_kobo > 0 ? 'Confirmed salary payments' : 'No salary received yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card">
          <p className="text-xs font-medium text-slate-600">Allocated (all time)</p>
          <p className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">{money(dashboard?.allocated_kobo)}</p>
          <p className="mt-3 text-xs text-slate-500">
            {dashboard
              ? `${formatKobo(dashboard.wallet_allocated_kobo)} to wallets · ${formatKobo(dashboard.beneficiary_paid_kobo)} paid to beneficiaries`
              : '-'}
          </p>
          {!!dashboard?.wallet_returned_kobo && (
            <p className="mt-1 text-xs text-slate-500">
              {formatKobo(dashboard.wallet_returned_kobo)} later moved back from wallets
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card">
          <p className="text-xs font-medium text-slate-600">Pending Payouts</p>
          <p className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">{money(dashboard?.pending_payouts_kobo)}</p>
          <p className="mt-3 text-xs text-slate-500">
            {!dashboard
              ? '-'
              : dashboard.pending_payouts_kobo > 0
              ? 'In progress, not counted as allocated yet'
              : 'No payouts in progress'}
          </p>
        </div>
      </div>
    </div>
  );
};
