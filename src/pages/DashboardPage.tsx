import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Search } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CashFlowChart } from '../components/dashboard/CashFlowChart';
import { HeroBanner } from '../components/dashboard/HeroBanner';
import { KpiRow } from '../components/dashboard/KpiRow';
import { OnboardingBanner } from '../components/dashboard/OnboardingBanner';
import { PartitionRing } from '../components/dashboard/PartitionRing';
import { PayoutStatusBanner } from '../components/dashboard/PayoutStatusBanner';
import { SetupPrompts } from '../components/dashboard/SetupPrompts';
import { AddBeneficiaryModal } from '../components/modals/AddBeneficiaryModal';
import { CreateWalletModal } from '../components/modals/CreateWalletModal';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { RunSplitModal } from '../components/modals/RunSplitModal';
import { WalletCompactRow } from '../components/WalletCardTile';
import { useAppState } from '../context/AppStateContext';
import { exportTransactionsCsv } from '../lib/csvExport';
import { formatDateShort, formatKobo } from '../lib/money';
import { LedgerTransaction } from '../types/paysplit';

interface DashboardPageProps {
  onOpenAccountDetails: () => void;
}

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP = { scale: 0.97, opacity: 0.76 };
const IOS_TAP_ROW = { scale: 0.985, opacity: 0.8 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

const ActivityDirectionIcon: React.FC<{ isOutflow: boolean }> = ({ isOutflow }) => {
  if (isOutflow) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCF5F4] text-[#BD5B48]">
        <svg
          className="h-[22px] w-[22px]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M11.5 5A7.5 7.5 0 1 0 19 12.5" />
          <path d="M15.5 8.5L20 4" />
          <path d="M16.2 4H20V7.8" />
          <path d="M11.5 8.5V16.5" />
          <path d="M13.5 10.4C13.5 9.5 12.6 9 11.5 9C10.3 9 9.5 9.6 9.5 10.5C9.5 11.4 10.3 11.8 11.5 12.1C12.7 12.4 13.6 12.9 13.6 13.9C13.6 14.9 12.7 15.6 11.5 15.6C10.3 15.6 9.4 15 9.4 14.1" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3FAF4] text-[#168A1E]">
      <svg
        className="h-[22px] w-[22px]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M11.5 5A7.5 7.5 0 1 0 19 12.5" />
        <path d="M20 4L15.5 8.5" />
        <path d="M15.5 4.7V8.5H19.3" />
        <path d="M11.5 8.5V16.5" />
        <path d="M13.5 10.4C13.5 9.5 12.6 9 11.5 9C10.3 9 9.5 9.6 9.5 10.5C9.5 11.4 10.3 11.8 11.5 12.1C12.7 12.4 13.6 12.9 13.6 13.9C13.6 14.9 12.7 15.6 11.5 15.6C10.3 15.6 9.4 15 9.4 14.1" />
      </svg>
    </div>
  );
};

function groupActivitiesByMonth(items: LedgerTransaction[]) {
  const groups: { month: string; items: LedgerTransaction[] }[] = [];
  const byMonth = new Map<string, { month: string; items: LedgerTransaction[] }>();

  for (const tx of items) {
    const parsed = new Date(tx.dateIso);
    const month = Number.isNaN(parsed.getTime())
      ? 'Recent'
      : parsed.toLocaleDateString('en-US', { month: 'long' });
    let entry = byMonth.get(month);
    if (!entry) {
      entry = { month, items: [] };
      byMonth.set(month, entry);
      groups.push(entry);
    }
    entry.items.push(tx);
  }
  return groups;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onOpenAccountDetails }) => {
  const { state, dashboardError, reloadDashboard } = useAppState();
  const navigate = useNavigate();
  const { state: navigationState } = useLocation();

  const [activityFilter, setActivityFilter] = useState<'ALL' | 'WALLET' | 'BENEFICIARY'>('ALL');
  const [activitySearch, setActivitySearch] = useState('');
  const [createWalletOpen, setCreateWalletOpen] = useState(false);
  const [addBeneficiaryOpen, setAddBeneficiaryOpen] = useState(false);
  const [runSplitOpen, setRunSplitOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<LedgerTransaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const filteredActivities = useMemo(() => {
    return state.transactions
      .filter((tx) => {
        if (activityFilter === 'WALLET') return tx.kind === 'WALLET_SPLIT' || tx.kind === 'WALLET_TO_SALARY';
        if (activityFilter === 'BENEFICIARY') return tx.kind === 'BENEFICIARY_PAYOUT';
        return true;
      })
      .filter((tx) => {
        if (!activitySearch.trim()) return true;
        const q = activitySearch.toLowerCase();
        return (
          tx.destinationLabel.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          tx.reference.toLowerCase().includes(q)
        );
      });
  }, [state.transactions, activityFilter, activitySearch]);

  const recentActivities = useMemo(() => filteredActivities.slice(0, 5), [filteredActivities]);
  const mobileActivityGroups = useMemo(() => groupActivitiesByMonth(recentActivities), [recentActivities]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  return (
    <div>
      <HeroBanner
        onExportCsv={() => exportTransactionsCsv(state.transactions)}
        onCreateWallet={() => setCreateWalletOpen(true)}
        onAddBeneficiary={() => setAddBeneficiaryOpen(true)}
        onRunSplit={() => setRunSplitOpen(true)}
      />

      <main className="mx-auto max-w-[1320px] space-y-4 px-3.5 py-4 sm:space-y-5 sm:px-6 sm:py-6">
        <AnimatePresence initial={false}>
          {navigationState?.emailVerified && (
            <motion.div
              key="email-verified-banner"
              role="status"
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-900 sm:px-4 sm:text-sm">
                <span>Your email has been verified.</span>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard', { replace: true })}
                  className="shrink-0 font-medium text-emerald-700 underline"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {toast && (
            <motion.div
              key="dashboard-toast"
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-900 sm:px-4">
                <span>{toast}</span>
                <button type="button" onClick={() => setToast(null)} className="shrink-0 text-emerald-700 underline">
                  Dismiss
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Complete Onboarding Banner when Unverified (matching dashboard-2.png) */}
        <AnimatePresence initial={false}>
          {state.user.kycStatus !== 'VERIFIED' && (
            <motion.div
              key="onboarding-banner"
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ duration: 0.24, ease: IOS_EASE }}
              className="overflow-hidden"
            >
              <OnboardingBanner />
            </motion.div>
          )}
        </AnimatePresence>

        <SetupPrompts onOpenAccountDetails={onOpenAccountDetails} />

        <PayoutStatusBanner />

        <AnimatePresence initial={false}>
          {dashboardError && (
            <motion.div
              key="dashboard-error"
              role="alert"
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700 sm:px-4">
                <span>
                  {dashboardError}
                  {state.dashboard && ' The figures shown are from the last successful load.'}
                </span>
                <button type="button" onClick={() => void reloadDashboard()} className="shrink-0 font-semibold underline">
                  Try again
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <KpiRow onOpenAccountDetails={onOpenAccountDetails} />

        {/* Cash Flow Chart + Salary Partition Ring */}
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <CashFlowChart
              transactions={state.transactions}
              headlineBalanceKobo={state.dashboard?.remaining_salary_kobo ?? null}
            />
          </div>
          <div className="lg:col-span-4">
            <PartitionRing />
          </div>
        </div>

        {/* Bottom Row: Recent Activity & Splits + Wallets */}
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
          {/* Recent Activity & Splits */}
          <div className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5 lg:col-span-8">
            <div className="mb-3.5 flex flex-col gap-2.5 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <h2 className="text-sm font-semibold text-slate-900">Recent Activity &amp; Splits</h2>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={activitySearch}
                    onChange={(e) => setActivitySearch(e.target.value)}
                    placeholder="Search"
                    className="w-full rounded-xl border border-[#E4E4E4] bg-white py-2 pl-8 pr-2.5 text-xs focus:border-[#24A0ED] focus:outline-none sm:w-36 sm:py-1.5"
                  />
                </div>

                <div className="grid w-full grid-cols-3 rounded-xl border border-[#E4E4E4] bg-slate-50 p-0.5 text-xs sm:inline-flex sm:w-auto">
                  {(
                    [
                      { id: 'ALL', mobileLabel: 'All', desktopLabel: 'All Transactions' },
                      { id: 'WALLET', mobileLabel: 'Wallets', desktopLabel: 'Wallets' },
                      { id: 'BENEFICIARY', mobileLabel: 'Beneficiaries', desktopLabel: 'Beneficiaries' },
                    ] as const
                  ).map((tab) => {
                    const active = activityFilter === tab.id;
                    return (
                      <motion.button
                        key={tab.id}
                        type="button"
                        whileTap={IOS_TAP}
                        transition={IOS_TAP_TRANSITION}
                        style={{ willChange: 'transform, opacity' }}
                        onClick={() => setActivityFilter(tab.id)}
                        className={`relative rounded-lg px-2 py-1.5 text-center font-medium transition-colors sm:px-2.5 sm:py-1 ${
                          active ? 'font-semibold text-slate-900' : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="dashboard-activity-filter"
                            transition={IOS_SPRING}
                            className="absolute inset-0 rounded-lg bg-white shadow-sm"
                          />
                        )}
                        <span className="relative z-10 sm:hidden">{tab.mobileLabel}</span>
                        <span className="relative z-10 hidden sm:inline">{tab.desktopLabel}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {filteredActivities.length === 0 ? (
                <motion.div
                  key="activity-empty"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                  className="rounded-xl border border-dashed border-slate-200 py-10 text-center sm:py-12"
                >
                  <p className="text-sm font-semibold text-slate-800">No activity yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Salary transfers and split activity will appear here.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key={`activity-list-${activityFilter}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                >
                  {/* Mobile Month-Grouped Activity List (< 640px) */}
                  <div className="space-y-4 sm:hidden">
                    {mobileActivityGroups.map((group) => (
                      <div key={group.month}>
                        <div className="mb-2.5 flex items-center gap-3">
                          <span className="shrink-0 text-[13px] font-medium text-slate-900">{group.month}</span>
                          <div className="h-px flex-1 bg-slate-200/80" />
                        </div>
                        <div className="space-y-3">
                          {group.items.map((tx) => {
                            const isOutflow = tx.kind === 'BENEFICIARY_PAYOUT' || tx.status === 'Failed' || tx.status === 'Skipped';
                            const amountClass =
                              tx.signedDisplayKobo > 0
                                ? 'text-emerald-600'
                                : tx.kind === 'BENEFICIARY_PAYOUT'
                                ? 'text-[#C84B31]'
                                : 'text-slate-900';

                            return (
                              <motion.button
                                key={tx.id}
                                type="button"
                                whileTap={IOS_TAP_ROW}
                                transition={IOS_TAP_TRANSITION}
                                style={{ willChange: 'transform, opacity' }}
                                onClick={() => setSelectedTx(tx)}
                                className="flex w-full items-center justify-between gap-3 rounded-xl py-0.5 text-left"
                              >
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                  <ActivityDirectionIcon isOutflow={isOutflow} />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[13.5px] font-medium leading-snug text-slate-900">
                                      {tx.destinationLabel}
                                    </p>
                                    <p className="mt-0.5 text-[12px] text-slate-400 tabular-nums">
                                      {formatDateShort(tx.dateIso)}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex shrink-0 flex-col items-end gap-1">
                                  <span className={`text-[13.5px] font-semibold leading-snug tabular-nums ${amountClass}`}>
                                    {formatKobo(tx.signedDisplayKobo, { showPlus: true })}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                      tx.status === 'Success'
                                        ? 'bg-[#ECF8F0] text-[#22964A]'
                                        : tx.status === 'Skipped' || tx.status === 'Pending'
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-rose-50 text-rose-700'
                                    }`}
                                  >
                                    {tx.status}
                                  </span>
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Tablet & Desktop 5-Column Table (640px+, preserved) */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                          <th className="py-2.5 pr-3">Destination / Rule</th>
                          <th className="px-3 py-2.5">Category</th>
                          <th className="px-3 py-2.5">Date</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="py-2.5 pl-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {recentActivities.map((tx) => (
                          <tr
                            key={tx.id}
                            onClick={() => setSelectedTx(tx)}
                            className="cursor-pointer transition hover:bg-slate-50/80"
                          >
                            <td className="py-3 pr-3 font-medium text-slate-900">{tx.destinationLabel}</td>
                            <td className="px-3 py-3">
                              <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                                {tx.category}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-slate-500 tabular-nums">{formatDateShort(tx.dateIso)}</td>
                            <td className="px-3 py-3">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                  tx.status === 'Success'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : tx.status === 'Skipped' || tx.status === 'Pending'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {tx.status}
                              </span>
                            </td>
                            <td
                              className={`py-3 pl-3 text-right font-semibold tabular-nums ${
                                tx.signedDisplayKobo > 0
                                  ? 'text-emerald-600'
                                  : tx.kind === 'BENEFICIARY_PAYOUT'
                                  ? 'text-rose-600'
                                  : 'text-[#24A0ED]'
                              }`}
                            >
                              {formatKobo(tx.signedDisplayKobo, { showPlus: true })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>
                Showing {Math.min(5, filteredActivities.length)} of {filteredActivities.length}
                <span className="hidden sm:inline"> activity entries</span>
              </span>
              <motion.span whileTap={IOS_TAP} transition={IOS_TAP_TRANSITION} style={{ willChange: 'transform, opacity' }}>
                <Link to="/transactions" className="inline-flex items-center gap-0.5 font-semibold text-[#24A0ED] hover:underline sm:font-medium">
                  View Full Ledger <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </motion.span>
            </div>
          </div>

          {/* Wallets Right Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5 lg:col-span-4">
            <div>
              <div className="mb-3.5 flex items-center justify-between sm:mb-4">
                <h2 className="text-sm font-semibold text-slate-900">Wallets</h2>
                <motion.span whileTap={IOS_TAP} transition={IOS_TAP_TRANSITION} style={{ willChange: 'transform, opacity' }}>
                  <Link
                    to="/destinations"
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-[#24A0ED] hover:underline lg:text-slate-400 lg:hover:text-[#24A0ED] lg:hover:no-underline"
                  >
                    <span className="lg:hidden">View all</span>
                    <ChevronRight className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                  </Link>
                </motion.span>
              </div>

              {state.wallets.length === 0 ? (
                <div className="py-8 text-center sm:py-10">
                  <p className="text-sm font-semibold text-slate-800">No wallet yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    You have no wallet to display yet. Create a wallet
                  </p>
                  <motion.button
                    type="button"
                    whileTap={IOS_TAP}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={() => setCreateWalletOpen(true)}
                    className="mt-4 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B8CD4] sm:py-2"
                  >
                    Create Wallet
                  </motion.button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-1 lg:gap-2.5">
                  {state.wallets.slice(0, 4).map((wal) => (
                    <WalletCompactRow
                      key={wal.id}
                      wallet={wal}
                      onClick={() => navigate(`/destinations/wallet/${wal.id}`)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <CreateWalletModal open={createWalletOpen} onClose={() => setCreateWalletOpen(false)} />
      <AddBeneficiaryModal open={addBeneficiaryOpen} onClose={() => setAddBeneficiaryOpen(false)} />
      <RunSplitModal
        open={runSplitOpen}
        onClose={() => setRunSplitOpen(false)}
        onExecuted={showToast}
      />
      <ReceiptModal open={!!selectedTx} onClose={() => setSelectedTx(null)} transaction={selectedTx} />
    </div>
  );
};
