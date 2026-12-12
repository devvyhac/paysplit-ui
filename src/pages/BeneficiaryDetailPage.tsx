import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Pencil, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { AddBeneficiaryModal } from '../components/modals/AddBeneficiaryModal';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { SplitRuleModal } from '../components/modals/SplitRuleModal';
import { useAppState } from '../context/AppStateContext';
import { formatDateTimeBadge, formatKobo, maskAccountNumber } from '../lib/money';
import { LedgerTransaction } from '../types/paysplit';

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP = { scale: 0.97, opacity: 0.76 };
const IOS_TAP_ROW = { scale: 0.985, opacity: 0.82 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

const PayoutFlowIcon: React.FC = () => (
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

export const BeneficiaryDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state } = useAppState();

  const beneficiary = state.beneficiaries.find((b) => b.id === id);
  const linkedRule = state.rules.find((r) => r.beneficiaryId === id);

  const [editOpen, setEditOpen] = useState(false);
  const [ruleOpen, setRuleOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<LedgerTransaction | null>(null);

  const txs = useMemo(
    () => state.transactions.filter((t) => t.beneficiaryId === id),
    [state.transactions, id]
  );

  const mobileTxGroups = useMemo(() => {
    const groups: { month: string; items: LedgerTransaction[] }[] = [];
    const byMonth = new Map<string, { month: string; items: LedgerTransaction[] }>();
    for (const tx of txs) {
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
  }, [txs]);

  if (!beneficiary) {
    return (
      <main className="mx-auto max-w-[1320px] px-3.5 py-10 text-center sm:px-6">
        <p className="text-sm font-semibold text-slate-800">Beneficiary not found</p>
        <motion.button
          type="button"
          whileTap={IOS_TAP}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          onClick={() => navigate('/destinations?tab=beneficiary')}
          className="mt-3 rounded-xl bg-[#24A0ED] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B8CD4]"
        >
          Back to Beneficiaries
        </motion.button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Destinations"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Beneficiaries', to: '/destinations?tab=beneficiary' },
          { label: beneficiary.name },
        ]}
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: IOS_EASE }}
        className="space-y-4 sm:space-y-5 sm:rounded-3xl sm:border sm:border-[#E4E4E4] sm:bg-white sm:p-5 sm:shadow-card"
      >
        <div className="flex items-center justify-between gap-2.5">
          <motion.button
            type="button"
            whileTap={IOS_TAP}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={() => navigate('/destinations?tab=beneficiary')}
            className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-slate-900 hover:text-[#24A0ED] sm:text-lg"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">{beneficiary.name}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={IOS_TAP}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={() => setEditOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E4E4E4] bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3.5"
          >
            <Pencil className="h-3.5 w-3.5 shrink-0" />
            <span className="sm:hidden">Edit</span>
            <span className="hidden sm:inline">Edit Beneficiary</span>
          </motion.button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4">
          <div className="ice-card order-2 flex items-center justify-between gap-3 rounded-2xl p-4 sm:order-1 sm:block sm:p-5">
            <div className="min-w-0">
              <p className="text-xs text-slate-600">Bank &amp; Account</p>
              <p className="mt-1 truncate text-[15px] font-bold text-slate-900 sm:mt-2 sm:text-lg">
                {beneficiary.bankName}
              </p>
            </div>
            <p className="shrink-0 rounded-lg border border-[#D8E7F5] bg-white/80 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 tabular-nums sm:mt-1 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:font-normal sm:text-slate-500">
              {maskAccountNumber(beneficiary.accountNumber)}
            </p>
          </div>

          <div className="ice-card order-1 rounded-2xl p-4 sm:order-2 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-slate-600">Total Disbursed</p>
              <span className="inline-flex shrink-0 items-center rounded-lg border border-[#D8E7F5] bg-white/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:hidden">
                {beneficiary.category}
              </span>
            </div>
            <p className="mt-1.5 text-[24px] font-bold tracking-tight text-slate-900 tabular-nums sm:mt-2 sm:text-2xl">
              {formatKobo(beneficiary.totalSentKobo)}
            </p>
            <p className="mt-1 hidden text-xs text-slate-500 sm:block">
              Category: {beneficiary.category}
            </p>
          </div>

          <div className="ice-card order-3 rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-slate-600">Linked Split Rule</p>
            <p className="mt-1 truncate text-[15px] font-bold text-slate-900 sm:mt-2 sm:text-base">
              {linkedRule
                ? linkedRule.ruleType === 'PERCENT_OF_SALARY'
                  ? `${linkedRule.value}% (${linkedRule.name})`
                  : `${formatKobo(linkedRule.value)} (${linkedRule.name})`
                : 'No rule attached'}
            </p>
            <motion.button
              type="button"
              whileTap={IOS_TAP}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => setRuleOpen(true)}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#24A0ED] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#24A0ED] hover:bg-[#F4F9FF] sm:mt-2 sm:w-auto sm:justify-start sm:gap-1 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:hover:bg-transparent sm:hover:underline"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0 sm:h-3 sm:w-3" />
              {linkedRule ? 'Reconfigure Rule' : 'Attach Rule'}
            </motion.button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:shadow-none">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">Payout History</h3>
            {txs.length > 0 && (
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                {txs.length} {txs.length === 1 ? 'payout' : 'payouts'}
              </span>
            )}
          </div>

          {txs.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              No payouts sent to this beneficiary yet.
            </p>
          ) : (
            <>
              {/* Mobile (< 640px): Month-grouped payout list */}
              <div className="space-y-4 sm:hidden">
                {mobileTxGroups.map((group) => (
                  <div key={group.month}>
                    <div className="mb-2.5 flex items-center gap-3">
                      <span className="shrink-0 text-[13px] font-medium text-slate-900">
                        {group.month}
                      </span>
                      <div className="h-px flex-1 bg-slate-200/80" />
                    </div>
                    <div className="space-y-3">
                      {group.items.map((tx) => (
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
                            <PayoutFlowIcon />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-mono text-[13px] font-medium leading-snug text-slate-900">
                                {tx.reference}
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
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Tablet & Desktop (640px+): 4-column table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                      <th className="py-2.5 pr-3">Reference</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {txs.map((tx) => (
                      <tr
                        key={tx.id}
                        onClick={() => setSelectedTx(tx)}
                        className="cursor-pointer transition hover:bg-slate-50"
                      >
                        <td className="py-3 pr-3 font-mono text-[11px] text-slate-600">
                          {tx.reference}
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
                        <td className="whitespace-nowrap py-3 pl-3 text-right font-semibold text-rose-600 tabular-nums">
                          {formatKobo(tx.signedDisplayKobo, { showPlus: true })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </motion.div>

      <AddBeneficiaryModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingBeneficiary={beneficiary}
      />
      <SplitRuleModal
        open={ruleOpen}
        onClose={() => setRuleOpen(false)}
        editingRule={linkedRule ?? null}
        presetBeneficiaryId={beneficiary.id}
      />
      <ReceiptModal open={!!selectedTx} onClose={() => setSelectedTx(null)} transaction={selectedTx} />
    </main>
  );
};
