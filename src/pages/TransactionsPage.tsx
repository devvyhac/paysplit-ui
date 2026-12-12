import { isCancel } from 'axios';
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Search, Upload } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { customerError } from '../api/customer';
import { transactionsApi } from '../api/destinations';
import { PageHeader } from '../components/layout/PageHeader';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { useAppState } from '../context/AppStateContext';
import { exportTransactionsCsv } from '../lib/csvExport';
import { formatDateShort, formatDateTimeBadge, formatKobo } from '../lib/money';
import { LedgerTransaction } from '../types/paysplit';

const PAGE_SIZE = 8;

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP = { scale: 0.97, opacity: 0.76 };
const IOS_TAP_ROW = { scale: 0.985, opacity: 0.82 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

const TransactionFlowIcon: React.FC<{ isOutflow: boolean }> = ({ isOutflow }) => {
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

export const TransactionsPage: React.FC = () => {
  const { state } = useAppState();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<'ALL' | 'WALLET' | 'BENEFICIARY'>('ALL');
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [page, setPage] = useState(1);
  const [selectedTx, setSelectedTx] = useState<LedgerTransaction | null>(null);

  // A notification links here with ?tx=<id>. It is fetched, since it may be newer than the list.
  const linkedId = searchParams.get('tx');
  const [linked, setLinked] = useState<{ id: string; tx?: LedgerTransaction; error?: string } | null>(null);
  useEffect(() => {
    if (!linkedId) return;
    let active = true;
    setSelectedTx(null);
    setLinked({ id: linkedId });
    transactionsApi.get(linkedId).then(
      (tx) => active && setLinked({ id: linkedId, tx }),
      (error) =>
        active &&
        !isCancel(error) &&
        setLinked({ id: linkedId, error: customerError(error, 'Could not open that transaction.') })
    );
    return () => {
      active = false;
    };
  }, [linkedId]);
  const current = linked && linked.id === linkedId ? linked : null;

  const closeReceipt = () => {
    setSelectedTx(null);
    if (!linkedId) return;
    const next = new URLSearchParams(searchParams);
    next.delete('tx');
    setSearchParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    return state.transactions
      .filter((tx) => {
        if (filter === 'WALLET') return tx.kind === 'WALLET_SPLIT' || tx.kind === 'WALLET_TO_SALARY';
        if (filter === 'BENEFICIARY') return tx.kind === 'BENEFICIARY_PAYOUT';
        return true;
      })
      .filter((tx) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          tx.reference.toLowerCase().includes(q) ||
          tx.destinationLabel.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q)
        );
      });
  }, [state.transactions, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const mobileGroups = useMemo(() => {
    const groups: { month: string; items: LedgerTransaction[] }[] = [];
    const byMonth = new Map<string, LedgerTransaction[]>();
    for (const tx of rows) {
      const month = formatMonthHeading(tx.dateIso);
      let list = byMonth.get(month);
      if (!list) {
        list = [];
        byMonth.set(month, list);
        groups.push({ month, items: list });
      }
      list.push(tx);
    }
    return groups;
  }, [rows]);

  return (
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: IOS_EASE }}
      className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6"
    >
      <PageHeader
        title="Transactions"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Transactions' }]}
        actions={
          <motion.button
            type="button"
            whileTap={IOS_TAP}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={() => exportTransactionsCsv(filtered)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#24A0ED] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1B8CD4] sm:gap-2 sm:px-4 sm:py-2.5"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" />
            <span className="sm:hidden">Export CSV</span>
            <span className="hidden sm:inline">Export Statement CSV</span>
          </motion.button>
        }
      />

      <AnimatePresence initial={false}>
        {linkedId && !current?.tx && (
          <motion.div
            key={`linked-${linkedId}-${current?.error ? 'err' : 'load'}`}
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="overflow-hidden"
          >
            <div
              role={current?.error ? 'alert' : 'status'}
              className={`mb-4 flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-xs sm:px-4 ${
                current?.error ? 'border border-rose-200 bg-rose-50 text-rose-700' : 'bg-[#F4F9FF] text-slate-600'
              }`}
            >
              <span>{current?.error ?? 'Opening transaction...'}</span>
              {current?.error && (
                <motion.button
                  type="button"
                  whileTap={IOS_TAP}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  onClick={closeReceipt}
                  className="shrink-0 font-semibold underline"
                >
                  Dismiss
                </motion.button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5">
        <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <h2 className="text-sm font-semibold text-slate-900">Transaction &amp; Splits History</h2>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search"
                className="w-full rounded-xl border border-[#E4E4E4] bg-white py-2 pl-8 pr-3 text-xs focus:border-[#24A0ED] focus:outline-none sm:w-44 sm:py-1.5"
              />
            </div>

            <div className="grid w-full grid-cols-3 rounded-xl border border-[#E4E4E4] bg-slate-50 p-0.5 text-xs sm:inline-grid sm:w-auto">
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'WALLET', label: 'Wallet' },
                  { id: 'BENEFICIARY', label: 'Beneficiary' },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    whileTap={IOS_TAP}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={() => {
                      setFilter(tab.id);
                      setPage(1);
                    }}
                    className={`relative rounded-lg px-2.5 py-1.5 text-center transition-colors sm:px-3 sm:py-1 ${
                      active ? 'font-semibold text-slate-900' : 'font-medium text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="transactions-filter-pill"
                        transition={IOS_SPRING}
                        className="absolute inset-0 rounded-lg bg-white shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {rows.length === 0 ? (
            <motion.div
              key="tx-empty"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              className="rounded-xl border border-dashed border-slate-200 px-4 py-12 text-center sm:py-14"
            >
              <p className="text-sm font-semibold text-slate-800">No matching transactions</p>
              <p className="mt-1 text-xs text-slate-500">Try clearing your filters to see more transactions.</p>
            </motion.div>
          ) : (
            <motion.div
              key={`tx-list-${filter}-p${safePage}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
            >
              {/* Mobile Month-Grouped Transaction List (< 640px) */}
              <div className="space-y-4 sm:hidden">
                {mobileGroups.map((group) => (
                  <div key={group.month}>
                    <div className="mb-2.5 flex items-center gap-3">
                      <span className="shrink-0 text-[13px] font-medium text-slate-900">{group.month}</span>
                      <div className="h-px flex-1 bg-slate-200/80" />
                    </div>
                    <div className="space-y-3">
                      {group.items.map((tx) => {
                        const isOutflow =
                          tx.kind === 'BENEFICIARY_PAYOUT' || tx.status === 'Failed' || tx.status === 'Skipped';
                        const amountColor = tx.status === 'Failed' ? 'text-rose-600' : 'text-slate-900';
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
                              <TransactionFlowIcon isOutflow={isOutflow} />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13.5px] font-medium leading-snug text-slate-900">
                                  {tx.destinationLabel}
                                </p>
                                <p className="mt-0.5 truncate text-[12px] text-slate-400 tabular-nums">
                                  {formatDateShort(tx.dateIso)} · {tx.category}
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
                    </div>
                  </div>
                ))}
              </div>

              {/* Tablet (5-col with tucked Reference) & Desktop (full 6-col) Table */}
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
                    {rows.map((tx) => (
                      <tr
                        key={tx.id}
                        onClick={() => setSelectedTx(tx)}
                        className="cursor-pointer transition hover:bg-slate-50/80"
                      >
                        <td className="hidden py-3.5 pr-3 font-mono text-[11px] text-slate-600 lg:table-cell">
                          {tx.reference}
                        </td>
                        <td className="py-3.5 pr-3 font-medium text-slate-900 lg:px-3">
                          <div>{tx.destinationLabel}</div>
                          <div className="font-mono text-[10px] font-normal text-slate-400 lg:hidden">
                            {tx.reference}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                            {tx.category}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-slate-500 tabular-nums">
                          {formatDateTimeBadge(tx.dateIso)}
                        </td>
                        <td className="px-3 py-3.5">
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
                          className={`whitespace-nowrap py-3.5 pl-3 text-right font-semibold tabular-nums ${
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

        <div className="mt-4 flex flex-col items-center justify-between gap-2.5 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:flex-row sm:gap-3">
          <span>
            Showing {rows.length} of {filtered.length} activity entries
          </span>
          <div className="flex items-center gap-1.5">
            <motion.button
              type="button"
              whileTap={safePage <= 1 ? undefined : IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E4E4] disabled:opacity-40 sm:h-7 sm:w-7"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </motion.button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <motion.button
                key={p}
                type="button"
                whileTap={IOS_TAP}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => setPage(p)}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors sm:h-7 sm:w-7 ${
                  p === safePage ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {p}
              </motion.button>
            ))}
            <motion.button
              type="button"
              whileTap={safePage >= totalPages ? undefined : IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E4E4] disabled:opacity-40 sm:h-7 sm:w-7"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </div>
      </div>

      <ReceiptModal
        open={!!(selectedTx ?? current?.tx)}
        onClose={closeReceipt}
        transaction={selectedTx ?? current?.tx ?? null}
      />
    </motion.main>
  );
};
