import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CashFlowChart } from '../components/dashboard/CashFlowChart';
import { PartitionRing } from '../components/dashboard/PartitionRing';
import { PageHeader } from '../components/layout/PageHeader';
import { useAppState } from '../context/AppStateContext';
import { exportTransactionsCsv } from '../lib/csvExport';
import { formatKobo } from '../lib/money';

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP = { scale: 0.97, opacity: 0.76 };
const IOS_CARD_TAP = { scale: 0.985, opacity: 0.82 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

export const AnalyticsPage: React.FC = () => {
  const { state } = useAppState();

  const inflowTxs = state.transactions.filter((t) => t.kind === 'SALARY_INFLOW' && t.status === 'Success');
  const totalInflowKobo = inflowTxs.reduce((acc, t) => acc + t.amountKobo, 0);

  const distributedTxs = state.transactions.filter(
    (t) => (t.kind === 'WALLET_SPLIT' || t.kind === 'BENEFICIARY_PAYOUT') && t.status === 'Success'
  );
  const totalDistributedKobo = distributedTxs.reduce((acc, t) => acc + t.amountKobo, 0);
  const walletsWithTargets = state.wallets.filter((w) => w.targetKobo && w.targetKobo > 0);
  const metTargets = walletsWithTargets.filter((w) => w.balanceKobo >= (w.targetKobo ?? 0)).length;
  const targetAttainmentPct =
    walletsWithTargets.length > 0 ? Math.round((metTargets * 100) / walletsWithTargets.length) : 0;
  const distributionRatio =
    totalInflowKobo > 0 ? Math.min(100, Math.round((totalDistributedKobo * 100) / totalInflowKobo)) : 0;

  return (
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: IOS_EASE }}
      className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6"
    >
      <PageHeader
        title="Analytics"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Analytics' }]}
        actions={
          <motion.button
            type="button"
            whileTap={IOS_TAP}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={() => exportTransactionsCsv(state.transactions, 'paysplit-analytics-statement.csv')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E4] bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-4 sm:py-2.5"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" />
            <span>Export</span>
          </motion.button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:mb-6 sm:grid-cols-3 sm:gap-4">
        <motion.div
          whileTap={IOS_CARD_TAP}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="flex"
        >
          <Link
            to="/transactions"
            className="ice-card flex w-full flex-col justify-between rounded-2xl p-3.5 sm:p-5"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-600 sm:text-xs">
              <span className="truncate">Total Confirmed Inflow</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 sm:h-4 sm:w-4" />
            </div>
            <p className="mt-2 truncate text-[15px] font-bold text-slate-900 tabular-nums sm:mt-3 sm:text-2xl">
              {formatKobo(totalInflowKobo)}
            </p>
            <div className="mt-2 flex flex-col gap-0.5 text-[11px] sm:mt-3 sm:flex-row sm:items-center sm:justify-between sm:text-xs">
              <span className="truncate text-slate-500">From {inflowTxs.length} incoming payments</span>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileTap={IOS_CARD_TAP}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="flex"
        >
          <Link
            to="/transactions"
            className="ice-card flex w-full flex-col justify-between rounded-2xl p-3.5 sm:p-5"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-600 sm:text-xs">
              <span className="truncate">Total Funds Distributed</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 sm:h-4 sm:w-4" />
            </div>
            <p className="mt-2 truncate text-[15px] font-bold text-slate-900 tabular-nums sm:mt-3 sm:text-2xl">
              {formatKobo(totalDistributedKobo)}
            </p>
            <div className="mt-2 flex flex-col gap-0.5 text-[11px] sm:mt-3 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:text-xs">
              <span className="truncate text-slate-500">Automated across all rules</span>
              <span className="shrink-0 font-medium text-emerald-600">{distributionRatio}% ratio</span>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileTap={IOS_CARD_TAP}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="col-span-2 flex sm:col-span-1"
        >
          <Link
            to="/destinations"
            className="ice-card flex w-full flex-col justify-between rounded-2xl p-3.5 sm:p-5"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-600 sm:text-xs">
              <span className="truncate">Target Attainment</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 sm:h-4 sm:w-4" />
            </div>

            {/* Mobile compact single-row figure + attainment summary */}
            <div className="mt-1.5 flex items-center justify-between gap-3 sm:hidden">
              <p className="text-[20px] font-bold text-slate-900 tabular-nums">{targetAttainmentPct}%</p>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-slate-500">{walletsWithTargets.length} targeted wallets</span>
                <span className="font-medium text-emerald-600">
                  {metTargets} of {walletsWithTargets.length} Met
                </span>
              </div>
            </div>

            {/* Tablet & Desktop stacked figure + metadata footer */}
            <p className="mt-3 hidden text-2xl font-bold text-slate-900 tabular-nums sm:block">
              {targetAttainmentPct}%
            </p>
            <div className="mt-3 hidden items-center justify-between gap-2 text-xs sm:flex">
              <span className="truncate text-slate-500">{walletsWithTargets.length} targeted wallets</span>
              <span className="shrink-0 font-medium text-emerald-600">
                {metTargets} of {walletsWithTargets.length} Met
              </span>
            </div>
          </Link>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CashFlowChart
            transactions={state.transactions}
            headlineBalanceKobo={state.salaryBalanceKobo}
          />
        </div>
        <div className="lg:col-span-4">
          <PartitionRing />
        </div>
      </div>
    </motion.main>
  );
};
