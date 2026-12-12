import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatKobo } from '../../lib/money';
import { LedgerTransaction } from '../../types/paysplit';

interface CashFlowChartProps {
  transactions: LedgerTransaction[];
  headlineBalanceKobo: number | null;
}

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP = { scale: 0.97, opacity: 0.76 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

/** The last `count` calendar months, with the successful amounts from the backend's history. */
function monthlyTotals(transactions: LedgerTransaction[], count: number) {
  const today = new Date();
  return Array.from({ length: count }, (_, index) => {
    const month = new Date(today.getFullYear(), today.getMonth() - (count - 1 - index), 1);
    const sum = (kind: LedgerTransaction['kind']) =>
      transactions
        .filter((t) => {
          const date = new Date(t.dateIso);
          return (
            t.kind === kind &&
            t.status === 'Success' &&
            date.getFullYear() === month.getFullYear() &&
            date.getMonth() === month.getMonth()
          );
        })
        .reduce((total, t) => total + t.amountKobo, 0);
    return {
      label: month.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      walletKobo: sum('WALLET_SPLIT'),
      beneficiaryKobo: sum('BENEFICIARY_PAYOUT'),
    };
  });
}

export const CashFlowChart: React.FC<CashFlowChartProps> = ({
  transactions,
  headlineBalanceKobo,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [range, setRange] = useState<'6M' | '12M'>('6M');

  const bars = useMemo(() => monthlyTotals(transactions, range === '6M' ? 6 : 12), [transactions, range]);
  const activeIdx = hoveredIdx !== null && hoveredIdx < bars.length ? hoveredIdx : bars.length - 1;
  const maxWallet = Math.max(1, ...bars.map((b) => b.walletKobo));
  const maxBen = Math.max(1, ...bars.map((b) => b.beneficiaryKobo));
  const activeBar = bars[activeIdx];

  return (
    <div className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900 sm:font-medium sm:text-slate-700">
            Salary Allocation &amp; Split Cash Flow
          </p>
          <div className="mt-1 flex items-baseline gap-2 sm:mt-1.5 sm:gap-2.5">
            <span className="text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
              {headlineBalanceKobo === null ? '—' : formatKobo(headlineBalanceKobo)}
            </span>
            <span className="text-[11px] text-slate-400 sm:text-xs">salary account balance</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#24A0ED]" />
              Wallets
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-900" />
              Beneficiaries
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Cash flow timeframe"
            className="inline-grid grid-cols-2 rounded-xl border border-[#E4E4E4] bg-slate-50 p-0.5 text-[11px] font-medium sm:text-xs"
          >
            {(
              [
                { id: '6M', shortLabel: '6M', fullLabel: '6 Months' },
                { id: '12M', shortLabel: '12M', fullLabel: '12 Months' },
              ] as const
            ).map((opt) => {
              const selected = range === opt.id;
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  whileTap={IOS_TAP}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  onClick={() => {
                    setRange(opt.id);
                    setHoveredIdx(null);
                  }}
                  className={`relative rounded-lg px-2.5 py-1 transition-colors ${
                    selected ? 'font-semibold text-slate-900' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="cashflow-range-pill"
                      transition={IOS_SPRING}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10 sm:hidden">{opt.shortLabel}</span>
                  <span className="relative z-10 hidden sm:inline">{opt.fullLabel}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Diverging / Stacked Visual matching dashboard.png */}
      <div className="relative mt-5 sm:mt-6">
        <div className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={range}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: IOS_EASE }}
              className={`grid h-48 auto-cols-fr grid-flow-col items-center gap-1.5 border-b border-slate-100 pb-3 sm:h-60 sm:gap-3 sm:pb-4 ${
                range === '12M' ? 'min-w-[500px] sm:min-w-0' : 'w-full'
              }`}
            >
              {bars.map((bar, idx) => {
                const topPct = Math.round((bar.walletKobo / maxWallet) * 85);
                const botPct = Math.round((bar.beneficiaryKobo / maxBen) * 70);
                const isHovered = activeIdx === idx;

                return (
                  <motion.button
                    key={bar.label}
                    type="button"
                    whileTap={IOS_TAP}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                    className="group relative flex h-full flex-col items-center justify-center focus:outline-none"
                  >
                    {/* Upper (Wallet inflows) */}
                    <div className="flex h-1/2 w-full items-end justify-center pb-1">
                      <motion.div
                        initial={{ scaleY: 0.15, opacity: 0.35 }}
                        animate={{ scaleY: 1, opacity: 1 }}
                        transition={{ ...IOS_SPRING, delay: Math.min(idx * 0.02, 0.18) }}
                        className={`w-full max-w-[38px] origin-bottom rounded-t-lg border-t-2 transition-colors sm:max-w-[44px] ${
                          isHovered
                            ? 'border-[#24A0ED] bg-gradient-to-b from-[#24A0ED] to-[#5BB9F4]'
                            : 'border-[#24A0ED] bg-gradient-to-b from-[#DDF1FE] to-white'
                        }`}
                        style={{ height: `${topPct}%` }}
                      />
                    </div>

                    {/* Zero Axis Line */}
                    <div className="w-full border-t border-dashed border-slate-300" />

                    {/* Lower (Beneficiary payouts) */}
                    <div className="flex h-1/2 w-full items-start justify-center pt-1">
                      <motion.div
                        initial={{ scaleY: 0.15, opacity: 0.35 }}
                        animate={{ scaleY: 1, opacity: 1 }}
                        transition={{ ...IOS_SPRING, delay: Math.min(idx * 0.02, 0.18) }}
                        className={`w-full max-w-[38px] origin-top rounded-b-lg border-b-2 transition-colors sm:max-w-[44px] ${
                          isHovered
                            ? 'border-slate-900 bg-slate-900'
                            : 'border-slate-800 bg-gradient-to-t from-slate-200/80 to-white'
                        }`}
                        style={{ height: `${botPct}%` }}
                      />
                    </div>

                    <span
                      className={`mt-1.5 whitespace-nowrap text-[10px] transition-colors sm:mt-2 sm:text-[11px] ${
                        isHovered ? 'font-semibold text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      {bar.label}
                    </span>
                  </motion.button>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Tooltip summary */}
        <AnimatePresence initial={false}>
          {transactions.length > 0 && activeBar && (
            <motion.div
              key="cashflow-snapshot"
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
              className="overflow-hidden"
            >
              <div className="mt-3 flex flex-col gap-1.5 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] px-3.5 py-2.5 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2 sm:py-2">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={activeBar.label}
                    initial={{ opacity: 0, y: 2 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -2 }}
                    transition={{ duration: 0.15, ease: IOS_EASE }}
                    className="font-semibold text-slate-700 sm:font-medium"
                  >
                    {activeBar.label} Snapshot
                  </motion.span>
                </AnimatePresence>
                <div className="grid grid-cols-2 gap-2 tabular-nums sm:flex sm:items-center sm:gap-4">
                  <span className="truncate font-semibold text-[#24A0ED]">
                    +{formatKobo(activeBar.walletKobo)} <span className="font-normal text-slate-500">Wallets</span>
                  </span>
                  <span className="truncate text-right font-semibold text-slate-900 sm:text-left">
                    -{formatKobo(activeBar.beneficiaryKobo)}{' '}
                    <span className="font-normal text-slate-500">Beneficiaries</span>
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
