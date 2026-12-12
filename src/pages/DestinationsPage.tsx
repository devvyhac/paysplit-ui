import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, MoreVertical, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { AddBeneficiaryModal } from '../components/modals/AddBeneficiaryModal';
import { CreateWalletModal } from '../components/modals/CreateWalletModal';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { WalletGoalCard } from '../components/WalletCardTile';
import { useAppState } from '../context/AppStateContext';
import { formatDateShort, formatDateTimeBadge, formatKobo, maskAccountNumber } from '../lib/money';
import { Beneficiary, LedgerTransaction } from '../types/paysplit';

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

export const DestinationsPage: React.FC = () => {
  const { state, deleteBeneficiary } = useAppState();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') === 'beneficiary' ? 'beneficiary' : 'wallets';
  const [tab, setTab] = useState<'wallets' | 'beneficiary'>(initialTab);
  const [walletFlowFilter, setWalletFlowFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');
  const [search, setSearch] = useState('');

  const [createWalletOpen, setCreateWalletOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [addBenOpen, setAddBenOpen] = useState(false);
  const [editingBen, setEditingBen] = useState<Beneficiary | null>(null);
  const [selectedTx, setSelectedTx] = useState<LedgerTransaction | null>(null);
  const [openBenMenuId, setOpenBenMenuId] = useState<string | null>(null);
  const benListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openBenMenuId) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (benListRef.current && !benListRef.current.contains(e.target as Node)) {
        setOpenBenMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenBenMenuId(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openBenMenuId]);

  const switchTab = (next: 'wallets' | 'beneficiary') => {
    setTab(next);
    setOpenBenMenuId(null);
    setSearchParams(next === 'beneficiary' ? { tab: 'beneficiary' } : {});
  };

  const walletTransactions = useMemo(() => {
    return state.transactions
      .filter((t) => t.kind === 'WALLET_SPLIT' || t.kind === 'WALLET_TO_SALARY')
      .filter((t) => {
        if (walletFlowFilter === 'IN') return t.kind === 'WALLET_SPLIT';
        if (walletFlowFilter === 'OUT') return t.kind === 'WALLET_TO_SALARY';
        return true;
      })
      .filter((t) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return t.destinationLabel.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q);
      });
  }, [state.transactions, walletFlowFilter, search]);

  const mobileWalletGroups = useMemo(() => {
    const groups: { month: string; items: LedgerTransaction[] }[] = [];
    const byMonth = new Map<string, { month: string; items: LedgerTransaction[] }>();
    for (const tx of walletTransactions) {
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
  }, [walletTransactions]);

  const filteredBeneficiaries = useMemo(() => {
    return state.beneficiaries.filter((b) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        b.name.toLowerCase().includes(q) ||
        b.bankName.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }, [state.beneficiaries, search]);

  const handleDeleteBeneficiary = async (b: Beneficiary) => {
    setOpenBenMenuId(null);
    setActionError(null);
    const res = await deleteBeneficiary(b.id);
    if (!res.ok) setActionError(res.error ?? 'Could not remove the beneficiary.');
  };

  return (
    <main className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Destinations"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Destinations' }]}
      />

      <AnimatePresence initial={false}>
        {actionError && (
          <motion.div
            key="destinations-error"
            role="alert"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="overflow-hidden"
          >
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-800 sm:px-4">
              <span>{actionError}</span>
              <motion.button
                type="button"
                whileTap={IOS_TAP}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => setActionError(null)}
                className="shrink-0 underline"
              >
                Dismiss
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4 sm:space-y-0 sm:rounded-3xl sm:border sm:border-[#E4E4E4] sm:bg-white sm:p-5 sm:shadow-card">
        {/* Top Tab Strip + Primary CTA */}
        <div className="flex flex-col gap-2.5 sm:mb-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
          <div className="grid w-full grid-cols-2 rounded-xl border border-[#E4E4E4] bg-slate-50 p-1 text-xs sm:inline-grid sm:w-auto">
            {(
              [
                { id: 'wallets', label: 'Wallets' },
                { id: 'beneficiary', label: 'Beneficiary' },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <motion.button
                  key={t.id}
                  type="button"
                  whileTap={IOS_TAP}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  onClick={() => switchTab(t.id)}
                  className={`relative rounded-lg px-4 py-1.5 text-center transition-colors ${
                    active ? 'font-semibold text-slate-900' : 'font-medium text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="destinations-tab-pill"
                      transition={IOS_SPRING}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </motion.button>
              );
            })}
          </div>

          {tab === 'wallets' ? (
            <motion.button
              type="button"
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => setCreateWalletOpen(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4] sm:w-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Wallet
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => {
                setEditingBen(null);
                setAddBenOpen(true);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4] sm:w-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              Add beneficiary
            </motion.button>
          )}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {tab === 'wallets' ? (
            <motion.div
              key="tab-wallets"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
              className="space-y-4 sm:space-y-6"
            >
              {state.wallets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-12 text-center sm:py-14">
                  <p className="text-sm font-semibold text-slate-800">No wallets created yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Create your first savings wallet to start routing salary splits.
                  </p>
                  <motion.button
                    type="button"
                    whileTap={IOS_TAP}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={() => setCreateWalletOpen(true)}
                    className="mt-4 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white sm:py-2"
                  >
                    Create Wallet
                  </motion.button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                  {state.wallets.map((w) => (
                    <WalletGoalCard
                      key={w.id}
                      wallet={w}
                      onView={() => navigate(`/destinations/wallet/${w.id}`)}
                    />
                  ))}
                </div>
              )}

              {/* All Wallet Activity */}
              <div className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:shadow-none">
                <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <h3 className="text-sm font-semibold text-slate-900">All Wallet Activity</h3>
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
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
                          { id: 'IN', label: 'Money in' },
                          { id: 'OUT', label: 'Money out' },
                        ] as const
                      ).map((f) => {
                        const active = walletFlowFilter === f.id;
                        return (
                          <motion.button
                            key={f.id}
                            type="button"
                            whileTap={IOS_TAP}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            onClick={() => setWalletFlowFilter(f.id)}
                            className={`relative rounded-lg px-2.5 py-1.5 text-center transition-colors sm:py-1 ${
                              active ? 'font-semibold text-slate-900' : 'font-medium text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="wallet-activity-filter"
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
                  {walletTransactions.length === 0 ? (
                    <motion.p
                      key="wallet-tx-empty"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: IOS_EASE }}
                      className="py-10 text-center text-xs text-slate-500"
                    >
                      No wallet activity recorded yet.
                    </motion.p>
                  ) : (
                    <motion.div
                      key={`wallet-tx-${walletFlowFilter}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: IOS_EASE }}
                    >
                      {/* Mobile Month-Grouped Wallet Activity List (< 640px) */}
                      <div className="space-y-4 sm:hidden">
                        <AnimatePresence initial={false}>
                          {mobileWalletGroups.map((group) => (
                            <motion.div
                              key={group.month}
                              layout
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.22, ease: IOS_EASE }}
                            >
                              <div className="mb-2.5 flex items-center gap-3">
                                <span className="shrink-0 text-[13px] font-medium text-slate-900">{group.month}</span>
                                <div className="h-px flex-1 bg-slate-200/80" />
                              </div>
                              <div className="space-y-3">
                                <AnimatePresence initial={false}>
                                  {group.items.map((tx) => {
                                    const isOutflow = tx.kind === 'WALLET_TO_SALARY';
                                    const amountColor =
                                      tx.status === 'Failed' ? 'text-rose-600' : 'text-slate-900';

                                    return (
                                      <motion.button
                                        key={tx.id}
                                        layout
                                        type="button"
                                        initial={{ opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -4 }}
                                        whileTap={IOS_TAP_ROW}
                                        transition={IOS_TAP_TRANSITION}
                                        style={{ willChange: 'transform, opacity' }}
                                        onClick={() => setSelectedTx(tx)}
                                        className="flex w-full items-center justify-between gap-3 rounded-xl py-0.5 text-left"
                                      >
                                        <div className="flex min-w-0 flex-1 items-center gap-3">
                                          <WalletFlowIcon isOutflow={isOutflow} />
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
                                          <span
                                            className={`text-[13.5px] font-semibold leading-snug tabular-nums ${amountColor}`}
                                          >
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
                                </AnimatePresence>
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>

                      {/* Tablet & Desktop Table (640px+, preserving full 6-col layout on 1024px+) */}
                      <div className="hidden overflow-x-auto sm:block">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                              <th className="hidden py-2.5 pr-3 lg:table-cell">Reference</th>
                              <th className="py-2.5 pr-3 lg:px-3">Destination</th>
                              <th className="px-3 py-2.5">Category</th>
                              <th className="px-3 py-2.5">Date</th>
                              <th className="px-3 py-2.5">Status</th>
                              <th className="py-2.5 pl-3 text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {walletTransactions.map((tx) => (
                              <tr
                                key={tx.id}
                                onClick={() => setSelectedTx(tx)}
                                className="cursor-pointer transition hover:bg-slate-50"
                              >
                                <td className="hidden py-3 pr-3 font-mono text-[11px] text-slate-600 lg:table-cell">
                                  {tx.reference}
                                </td>
                                <td className="py-3 pr-3 font-medium text-slate-900 lg:px-3">
                                  <div>{tx.destinationLabel}</div>
                                  <div className="font-mono text-[10px] font-normal text-slate-400 lg:hidden">
                                    {tx.reference}
                                  </div>
                                </td>
                                <td className="px-3 py-3">
                                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                                    {tx.category}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-3 text-slate-500 tabular-nums">
                                  {formatDateTimeBadge(tx.dateIso)}
                                </td>
                                <td className="px-3 py-3">
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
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
          ) : (
            /* Beneficiary Tab matching Destinations-2.svg */
            <motion.div
              key="tab-beneficiary"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
              className="pt-0.5 sm:rounded-2xl sm:border sm:border-[#E4E4E4] sm:bg-white sm:p-4"
            >
              <div className="mb-3 flex flex-col gap-2.5 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <h3 className="text-sm font-semibold text-slate-900">All Beneficiary</h3>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search"
                    className="w-full rounded-xl border border-[#E4E4E4] bg-white py-2 pl-8 pr-3 text-xs focus:border-[#24A0ED] focus:outline-none sm:w-48 sm:py-1.5"
                  />
                </div>
              </div>

              <div ref={benListRef}>
                {/* Mobile: Edge-to-edge Approved Mobile Table Pattern with smooth iOS row transitions (< 640px) */}
                <div className="pt-1 sm:hidden">
                  <AnimatePresence initial={false}>
                    {filteredBeneficiaries.length > 0 && (
                      <motion.div
                        key="ben-mobile-header"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: IOS_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="grid grid-cols-12 items-center border-b border-slate-100 py-2 text-[11px] font-medium text-slate-400">
                          <div className="col-span-7 pr-2">Recipient</div>
                          <div className="col-span-4 px-1">Category</div>
                          <div className="col-span-1 text-right">
                            <span className="sr-only">Actions</span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence initial={false}>
                    {filteredBeneficiaries.map((b) => {
                      const menuOpen = openBenMenuId === b.id;
                      return (
                        <motion.div
                          key={b.id}
                          layout
                          initial={{ opacity: 0, height: 0, y: -4 }}
                          animate={{ opacity: 1, height: 'auto', y: 0 }}
                          exit={{ opacity: 0, height: 0, y: -4 }}
                          transition={{ duration: 0.24, ease: IOS_EASE }}
                          className={menuOpen ? 'relative z-20 overflow-visible' : 'overflow-hidden'}
                        >
                          <div
                            onClick={() => navigate(`/destinations/beneficiary/${b.id}`)}
                            className="grid cursor-pointer grid-cols-12 items-center border-b border-slate-100 py-2.5 text-xs transition-colors hover:bg-slate-50/70"
                          >
                            <div className="col-span-7 min-w-0 overflow-hidden pr-2">
                              <p className="truncate text-[13px] font-semibold leading-snug text-slate-900">
                                {b.name}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-slate-500 tabular-nums">
                                {b.bankName} · {maskAccountNumber(b.accountNumber)}
                              </p>
                            </div>
                            <div className="col-span-4 min-w-0 overflow-hidden px-1">
                              <span className="inline-block max-w-full truncate rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 align-middle text-[11px] text-slate-600">
                                {b.category}
                              </span>
                            </div>
                            <div
                              className="relative col-span-1 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <motion.button
                                type="button"
                                whileTap={IOS_TAP}
                                transition={IOS_TAP_TRANSITION}
                                style={{ willChange: 'transform, opacity' }}
                                aria-label={`Actions for ${b.name}`}
                                aria-expanded={menuOpen}
                                onClick={() => setOpenBenMenuId(menuOpen ? null : b.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </motion.button>

                              <AnimatePresence>
                                {menuOpen && (
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.96, y: -6 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.96, y: -6 }}
                                    transition={{ duration: 0.18, ease: IOS_EASE }}
                                    className="absolute right-0 top-9 z-40 w-40 origin-top-right rounded-xl border border-[#E4E4E4] bg-white p-1.5 text-left shadow-modal"
                                  >
                                    <motion.button
                                      type="button"
                                      whileTap={IOS_TAP}
                                      transition={IOS_TAP_TRANSITION}
                                      style={{ willChange: 'transform, opacity' }}
                                      onClick={() => {
                                        setOpenBenMenuId(null);
                                        navigate(`/destinations/beneficiary/${b.id}`);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                      <Eye className="h-3.5 w-3.5 text-slate-500" />
                                      View details
                                    </motion.button>
                                    <motion.button
                                      type="button"
                                      whileTap={IOS_TAP}
                                      transition={IOS_TAP_TRANSITION}
                                      style={{ willChange: 'transform, opacity' }}
                                      onClick={() => {
                                        setOpenBenMenuId(null);
                                        setEditingBen(b);
                                        setAddBenOpen(true);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                      <Pencil className="h-3.5 w-3.5 text-slate-500" />
                                      Edit
                                    </motion.button>
                                    <div className="my-1 border-t border-slate-100" />
                                    <motion.button
                                      type="button"
                                      whileTap={IOS_TAP}
                                      transition={IOS_TAP_TRANSITION}
                                      style={{ willChange: 'transform, opacity' }}
                                      onClick={() => void handleDeleteBeneficiary(b)}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Delete
                                    </motion.button>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                {/* Tablet & Desktop 5-Column Beneficiary Table (640px+, smooth animated row filtering) */}
                <div className="hidden sm:block">
                  <AnimatePresence initial={false}>
                    {filteredBeneficiaries.length > 0 && (
                      <motion.div
                        key="ben-desktop-header"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: IOS_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="grid grid-cols-12 items-center border-b border-slate-100 py-2.5 text-[11px] font-medium text-slate-400">
                          <div className="col-span-3 pr-3 lg:col-span-4">Recipient / Entity</div>
                          <div className="col-span-3 px-2 lg:col-span-2">Bank Name</div>
                          <div className="col-span-2 px-2">Account Number</div>
                          <div className="col-span-2 px-2">Category</div>
                          <div className="col-span-2 pl-2 text-right">Action</div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence initial={false}>
                    {filteredBeneficiaries.map((b) => (
                      <motion.div
                        key={b.id}
                        layout
                        initial={{ opacity: 0, height: 0, y: -4 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -4 }}
                        transition={{ duration: 0.24, ease: IOS_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="grid grid-cols-12 items-center border-b border-slate-100 py-3.5 text-xs transition-colors hover:bg-slate-50">
                          <div className="col-span-3 truncate pr-3 font-medium text-slate-900 lg:col-span-4">
                            {b.name}
                          </div>
                          <div className="col-span-3 truncate px-2 text-slate-700 lg:col-span-2">
                            {b.bankName}
                          </div>
                          <div className="col-span-2 px-2 font-mono text-slate-600 tabular-nums">
                            {maskAccountNumber(b.accountNumber)}
                          </div>
                          <div className="col-span-2 px-2">
                            <span className="inline-block max-w-full truncate rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                              {b.category}
                            </span>
                          </div>
                          <div className="col-span-2 flex items-center justify-end gap-1.5 pl-2">
                            <motion.button
                              type="button"
                              whileTap={IOS_TAP}
                              transition={IOS_TAP_TRANSITION}
                              style={{ willChange: 'transform, opacity' }}
                              title="View beneficiary"
                              onClick={() => navigate(`/destinations/beneficiary/${b.id}`)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Eye className="h-4 w-4" />
                            </motion.button>
                            <motion.button
                              type="button"
                              whileTap={IOS_TAP}
                              transition={IOS_TAP_TRANSITION}
                              style={{ willChange: 'transform, opacity' }}
                              title="Edit beneficiary"
                              onClick={() => {
                                setEditingBen(b);
                                setAddBenOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </motion.button>
                            <motion.button
                              type="button"
                              whileTap={IOS_TAP}
                              transition={IOS_TAP_TRANSITION}
                              style={{ willChange: 'transform, opacity' }}
                              title="Delete beneficiary"
                              onClick={() => void handleDeleteBeneficiary(b)}
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </motion.button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {/* Smooth Empty State */}
                <AnimatePresence initial={false}>
                  {filteredBeneficiaries.length === 0 && (
                    <motion.div
                      key="ben-empty"
                      initial={{ opacity: 0, height: 0, y: 4 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -4 }}
                      transition={{ duration: 0.24, ease: IOS_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="py-12 text-center">
                        <p className="text-sm font-semibold text-slate-800">
                          {state.beneficiaries.length === 0 ? 'No beneficiaries yet' : 'No matching beneficiaries'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {state.beneficiaries.length === 0
                            ? 'Add a Nigerian bank account recipient to send automated salary payouts.'
                            : 'Try searching by recipient name, bank, or category.'}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <CreateWalletModal open={createWalletOpen} onClose={() => setCreateWalletOpen(false)} />
      <AddBeneficiaryModal
        open={addBenOpen}
        onClose={() => setAddBenOpen(false)}
        editingBeneficiary={editingBen}
      />
      <ReceiptModal open={!!selectedTx} onClose={() => setSelectedTx(null)} transaction={selectedTx} />
    </main>
  );
};
