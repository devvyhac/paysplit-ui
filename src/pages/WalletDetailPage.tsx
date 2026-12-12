import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowLeftRight, Pencil, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { CreateWalletModal } from '../components/modals/CreateWalletModal';
import { MoveFundsModal } from '../components/modals/MoveFundsModal';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { SplitRuleModal } from '../components/modals/SplitRuleModal';
import { useAppState } from '../context/AppStateContext';
import { formatDateShort, formatDateTimeBadge, formatKobo } from '../lib/money';
import { LedgerTransaction } from '../types/paysplit';

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP = { scale: 0.97, opacity: 0.76 };
const IOS_TAP_ROW = { scale: 0.985, opacity: 0.82 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

const WalletFlowIcon: React.FC<{ isOutflow: boolean }> = ({ isOutflow }) => {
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

function formatMonthHeading(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function getMobileStatusPillClass(status: LedgerTransaction['status']): string {
  if (status === 'Success') return 'bg-[#ECF8F0] text-[#22964A]';
  if (status === 'Failed') return 'bg-rose-50 text-rose-700';
  return 'bg-amber-50 text-amber-700';
}

function getTableStatusPillClass(status: LedgerTransaction['status']): string {
  if (status === 'Success') return 'bg-emerald-50 text-emerald-700';
  if (status === 'Failed') return 'bg-rose-50 text-rose-700';
  return 'bg-amber-50 text-amber-700';
}

export const WalletDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state, archiveWallet } = useAppState();
  const [archiveError, setArchiveError] = useState<string | null>(null);

  const wallet = state.wallets.find((w) => w.id === id);
  const linkedRule = state.rules.find((r) => r.targetWalletId === id);

  const [editOpen, setEditOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'ALLOCATED' | 'MOVED'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedTx, setSelectedTx] = useState<LedgerTransaction | null>(null);

  const walletTxs = useMemo(() => {
    return state.transactions
      .filter((t) => t.walletId === id)
      .filter((t) => {
        if (filter === 'ALLOCATED') return t.kind === 'WALLET_SPLIT';
        if (filter === 'MOVED') return t.kind === 'WALLET_TO_SALARY';
        return true;
      })
      .filter((t) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return t.reference.toLowerCase().includes(q) || t.destinationLabel.toLowerCase().includes(q);
      });
  }, [state.transactions, id, filter, search]);

  const mobileTxGroups = useMemo(() => {
    const groups: { month: string; items: LedgerTransaction[] }[] = [];
    const byMonth = new Map<string, { month: string; items: LedgerTransaction[] }>();
    for (const tx of walletTxs) {
      const month = formatMonthHeading(tx.dateIso);
      let entry = byMonth.get(month);
      if (!entry) {
        entry = { month, items: [] };
        byMonth.set(month, entry);
        groups.push(entry);
      }
      entry.items.push(tx);
    }
    return groups;
  }, [walletTxs]);

  if (!wallet) {
    return (
      <main className="mx-auto max-w-[1320px] px-3.5 py-10 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          className="mx-auto max-w-md rounded-2xl border border-[#E4E4E4] bg-white p-8 text-center shadow-card sm:rounded-3xl"
        >
          <p className="text-sm font-semibold text-slate-800">Wallet not found</p>
          <motion.button
            type="button"
            onClick={() => navigate('/destinations')}
            whileTap={IOS_TAP}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            className="mt-4 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]"
          >
            Back to Destinations
          </motion.button>
        </motion.div>
      </main>
    );
  }

  const pct =
    wallet.targetKobo && wallet.targetKobo > 0
      ? Math.min(100, Math.round((wallet.balanceKobo * 100) / wallet.targetKobo))
      : null; // No target, no progress to report.

  return (
    <main className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Destinations"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Destinations', to: '/destinations' },
          { label: wallet.name },
        ]}
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: IOS_EASE }}
        className="space-y-4 sm:space-y-5 sm:rounded-3xl sm:border sm:border-[#E4E4E4] sm:bg-white sm:p-5 sm:shadow-card"
      >
        {/* Top bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <motion.button
            type="button"
            onClick={() => navigate('/destinations')}
            whileTap={IOS_TAP}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            className="inline-flex min-w-0 items-center gap-2 self-start text-base font-semibold text-slate-900 hover:text-[#24A0ED] sm:text-lg"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">{wallet.name}</span>
          </motion.button>

          <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:items-center sm:gap-2.5">
            <motion.button
              type="button"
              onClick={() => setEditOpen(true)}
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E4E4E4] bg-white px-2.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3.5 sm:py-2"
            >
              <Pencil className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Edit</span>
              <span className="hidden sm:inline">Edit Wallet</span>
            </motion.button>
            <motion.button
              type="button"
              onClick={async () => {
                if (!window.confirm(`Remove ${wallet.name}? Only empty wallets can be removed.`)) return;
                setArchiveError(null);
                const res = await archiveWallet(wallet.id);
                if (res.ok) navigate('/destinations');
                else setArchiveError(res.error ?? 'Could not remove the wallet.');
              }}
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-2.5 py-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50 sm:px-3.5 sm:py-2"
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" />
              <span>Remove</span>
            </motion.button>
            <motion.button
              type="button"
              onClick={() => setMoveOpen(true)}
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#24A0ED] px-2.5 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4] sm:px-4 sm:py-2"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
              <span>Move</span>
            </motion.button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {archiveError && (
            <motion.div
              key="archive-error"
              role="alert"
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              className="overflow-hidden"
            >
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {archiveError}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4 KPI cards */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          <div className="ice-card col-span-2 rounded-2xl p-4 sm:col-span-1 sm:p-5">
            <p className="text-xs font-medium text-slate-600">Available Balance</p>
            <p className="mt-1.5 text-[24px] font-bold tracking-tight text-slate-900 tabular-nums sm:mt-3 sm:text-2xl">
              {formatKobo(wallet.balanceKobo)}
            </p>
            <p className="mt-1 text-xs text-slate-500 sm:mt-2">Available in wallet</p>
          </div>

          <div className="ice-card min-w-0 rounded-2xl p-3.5 sm:p-5">
            <p className="truncate text-[11px] font-medium text-slate-600 sm:text-xs">Total Allocated</p>
            <p className="mt-1.5 truncate text-[15px] font-bold text-slate-900 tabular-nums sm:mt-3 sm:text-2xl">
              {formatKobo(wallet.totalAllocatedKobo)}
            </p>
            <p className="mt-1 truncate text-[11px] text-slate-500 sm:mt-2 sm:text-xs">Cumulative salary split</p>
          </div>

          <div className="ice-card min-w-0 rounded-2xl p-3.5 sm:p-5">
            <p className="truncate text-[11px] font-medium text-slate-600 sm:text-xs">Total Moved back</p>
            <p className="mt-1.5 truncate text-[15px] font-bold text-slate-900 tabular-nums sm:mt-3 sm:text-2xl">
              {formatKobo(wallet.totalMovedBackKobo)}
            </p>
            <p className="mt-1 truncate text-[11px] text-slate-500 sm:mt-2 sm:text-xs">Transferred to main salary</p>
          </div>

          <div className="ice-card col-span-2 rounded-2xl p-4 sm:col-span-1 sm:p-5">
            <p className="text-xs font-medium text-slate-600">Goal Progress Target</p>
            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs sm:mt-4">
              <span className="truncate text-slate-500 tabular-nums">
                Target: <span className="font-medium text-slate-700">{wallet.targetKobo ? formatKobo(wallet.targetKobo) : 'None'}</span>
              </span>
              {pct !== null && <span className="shrink-0 font-semibold text-slate-900 tabular-nums">{pct}%</span>}
            </div>
            {pct !== null ? (
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={IOS_SPRING}
                  className="striped-progress h-full rounded-full bg-slate-900"
                />
              </div>
            ) : (
              <p className="mt-1.5 text-[11px] text-slate-400">No savings target set for this wallet.</p>
            )}
          </div>
        </div>

        {/* Linked Rule */}
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Linked Rule</h3>
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:shadow-none">
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Allocation Method/Value</p>
              <p className="mt-1 truncate text-[15px] font-bold text-slate-900 sm:text-base">
                {linkedRule
                  ? linkedRule.ruleType === 'PERCENT_OF_SALARY'
                    ? `${linkedRule.value}% (${linkedRule.name})`
                    : `${formatKobo(linkedRule.value)} (${linkedRule.name})`
                  : 'No split rule linked yet'}
              </p>
              {linkedRule && (
                <p className="mt-1 text-[11px] text-slate-400 tabular-nums sm:hidden">
                  Last Modified: {formatDateShort(linkedRule.updatedAt)}
                </p>
              )}
            </div>
            <div className="flex w-full items-center gap-3 sm:w-auto sm:shrink-0">
              {linkedRule && (
                <span className="hidden whitespace-nowrap text-xs text-slate-400 tabular-nums sm:inline">
                  Last Modified: {formatDateShort(linkedRule.updatedAt)}
                </span>
              )}
              <motion.button
                type="button"
                onClick={() => setRuleModalOpen(true)}
                whileTap={IOS_TAP}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#24A0ED] bg-[#F4F9FF] px-3.5 py-2.5 text-xs font-semibold text-[#24A0ED] hover:bg-[#E7F3FF] sm:w-auto sm:py-2"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span>{linkedRule ? 'Reconfigure Rule' : 'Attach Split Rule'}</span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* Wallet Transaction History */}
        <div className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:shadow-none">
          <div className="mb-3.5 flex flex-col gap-2.5 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <h3 className="text-sm font-semibold text-slate-900">Wallet Transaction History</h3>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  className="w-full rounded-xl border border-[#E4E4E4] bg-white py-2 pl-8 pr-3 text-xs focus:border-[#24A0ED] focus:outline-none sm:w-44 sm:py-1.5"
                />
              </div>
              <div className="grid w-full grid-cols-3 rounded-xl border border-[#E4E4E4] bg-slate-50 p-0.5 text-xs sm:inline-grid sm:w-auto">
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'ALLOCATED', label: 'Allocated' },
                    { id: 'MOVED', label: 'Moved' },
                  ] as const
                ).map((f) => {
                  const active = filter === f.id;
                  return (
                    <motion.button
                      key={f.id}
                      type="button"
                      onClick={() => setFilter(f.id)}
                      whileTap={IOS_TAP}
                      transition={IOS_TAP_TRANSITION}
                      style={{ willChange: 'transform, opacity' }}
                      className={`relative rounded-lg px-2.5 py-1.5 text-center transition-colors sm:py-1 ${
                        active ? 'font-semibold text-slate-900' : 'font-medium text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="wallet-detail-tx-filter"
                          transition={IOS_SPRING}
                          className="absolute inset-0 rounded-lg bg-white shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{f.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {walletTxs.length === 0 ? (
              <motion.p
                key={`empty-${filter}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: IOS_EASE }}
                className="py-10 text-center text-xs text-slate-500"
              >
                No transactions for this wallet yet.
              </motion.p>
            ) : (
              <motion.div
                key={`list-${filter}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: IOS_EASE }}
              >
                {/* Mobile: Approved Month-Grouped Transaction List */}
                <div className="space-y-4 sm:hidden">
                  {mobileTxGroups.map((group) => (
                    <div key={group.month}>
                      <div className="mb-2.5 flex items-center gap-3">
                        <span className="shrink-0 text-[13px] font-medium text-slate-900">{group.month}</span>
                        <div className="h-px flex-1 bg-slate-200/80" />
                      </div>
                      <div className="space-y-3">
                        {group.items.map((tx) => {
                          const isOutflow = tx.kind === 'WALLET_TO_SALARY';
                          return (
                            <motion.button
                              key={tx.id}
                              type="button"
                              onClick={() => setSelectedTx(tx)}
                              whileTap={IOS_TAP_ROW}
                              transition={IOS_TAP_TRANSITION}
                              style={{ willChange: 'transform, opacity' }}
                              className="flex w-full items-center justify-between gap-3 rounded-xl py-0.5 text-left"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <WalletFlowIcon isOutflow={isOutflow} />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-[13.5px] font-medium leading-snug text-slate-900">
                                    {tx.destinationLabel}
                                  </p>
                                  <p className="mt-0.5 text-[12px] text-slate-400 tabular-nums">
                                    {formatDateTimeBadge(tx.dateIso)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1">
                                <span
                                  className={`text-[13.5px] font-semibold leading-snug tabular-nums ${
                                    tx.status === 'Failed' ? 'text-rose-600' : 'text-slate-900'
                                  }`}
                                >
                                  {formatKobo(tx.signedDisplayKobo, { showPlus: true })}
                                </span>
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${getMobileStatusPillClass(
                                    tx.status
                                  )}`}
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

                {/* Tablet (5-col) & Desktop (6-col) Table */}
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                        <th className="hidden py-2.5 pr-3 lg:table-cell">Reference</th>
                        <th className="py-2.5 pr-3 lg:px-3">Destination</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pl-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {walletTxs.map((tx) => (
                        <tr
                          key={tx.id}
                          onClick={() => setSelectedTx(tx)}
                          className="cursor-pointer transition-colors hover:bg-slate-50"
                        >
                          <td className="hidden py-3 pr-3 font-mono text-[11px] text-slate-600 lg:table-cell">
                            {tx.reference}
                          </td>
                          <td className="py-3 pr-3 font-medium text-slate-900 lg:px-3">
                            <div>{tx.destinationLabel}</div>
                            <div className="font-mono text-[10px] text-slate-400 lg:hidden">{tx.reference}</div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                              {tx.category}
                            </span>
                          </td>
                          <td className="whitespace-nowrap py-3 px-3 text-slate-500 tabular-nums">
                            {formatDateTimeBadge(tx.dateIso)}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${getTableStatusPillClass(
                                tx.status
                              )}`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td
                            className={`whitespace-nowrap py-3 pl-3 text-right font-semibold tabular-nums ${
                              tx.kind === 'WALLET_TO_SALARY' ? 'text-emerald-600' : 'text-[#24A0ED]'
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
        </div>
      </motion.div>

      <CreateWalletModal open={editOpen} onClose={() => setEditOpen(false)} editingWallet={wallet} />
      <MoveFundsModal open={moveOpen} onClose={() => setMoveOpen(false)} wallet={wallet} />
      <SplitRuleModal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        editingRule={linkedRule ?? null}
        presetWalletId={wallet.id}
      />
      <ReceiptModal open={!!selectedTx} onClose={() => setSelectedTx(null)} transaction={selectedTx} />
    </main>
  );
};
