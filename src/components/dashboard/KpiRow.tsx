import React, { useState } from 'react';
import { ChevronRight, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { summarizeSplit } from '../../lib/lastSplit';
import { formatKobo } from '../../lib/money';

interface KpiRowProps {
  onOpenAccountDetails: () => void;
}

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

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Salary Account Balance (Left primary metric) */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card lg:col-span-4">
        <div>
          <p className="text-xs font-medium text-slate-600">Salary Account Balance</p>
          <div className="mt-2.5 flex items-center gap-3">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {dashboard && hideBalance ? '₦••••••' : money(dashboard?.remaining_salary_kobo)}
            </span>
            <button
              type="button"
              onClick={() => setHideBalance((v) => !v)}
              aria-label="Toggle balance visibility"
              className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
            >
              {hideBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={onOpenAccountDetails}
            className="font-medium text-[#24A0ED] hover:underline"
          >
            Salary Account Setup
          </button>
        </div>
      </div>

      {/* Three Ice-Blue KPI Cards matching dashboard.png */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
        <Link to="/split-rules" className="ice-card group flex flex-col justify-between rounded-2xl p-5 transition hover:border-[#24A0ED]/40">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Last Split Allocated</span>
            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#24A0ED]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatKobo(split.allocatedKobo)}
          </p>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {activeRulesCount > 0 ? `${activeRulesCount} active rules` : 'No set rule'}
            </span>
            <span className="font-medium text-emerald-600">
              {allocationPercent > 0 ? `${allocationPercent}% of ${split.baseLabel}` : '-'}
            </span>
          </div>
        </Link>

        <Link to="/destinations" className="ice-card group flex flex-col justify-between rounded-2xl p-5 transition hover:border-[#24A0ED]/40">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Total in Wallets</span>
            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#24A0ED]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{money(dashboard?.total_wallet_balance_kobo)}</p>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-slate-500">Active wallets</span>
            <span className="font-medium text-slate-800">
              {!dashboard ? '-' : walletCount > 0 ? `${walletCount} Target wallets` : 'No wallet created'}
            </span>
          </div>
        </Link>

        <Link to="/split-rules" className="ice-card group flex flex-col justify-between rounded-2xl p-5 transition hover:border-[#24A0ED]/40">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Next Expected Salary</span>
            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#24A0ED]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{nextPaydayLabel}</p>
          {awaitedLabel && (
            <p role="status" className="mt-1 text-xs font-medium text-amber-700">
              Salary expected {awaitedLabel} is still awaited
            </p>
          )}
          <div className="mt-3 flex items-center justify-between text-xs">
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
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-12">
        <div className="rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card">
          <p className="text-xs font-medium text-slate-600">Salary Received (all time)</p>
          <p className="mt-3 text-2xl font-bold text-slate-900">{money(dashboard?.salary_received_kobo)}</p>
          <p className="mt-3 text-xs text-slate-500">
            {!dashboard ? '-' : dashboard.salary_received_kobo > 0 ? 'Confirmed salary payments' : 'No salary received yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card">
          <p className="text-xs font-medium text-slate-600">Allocated (all time)</p>
          <p className="mt-3 text-2xl font-bold text-slate-900">{money(dashboard?.allocated_kobo)}</p>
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
          <p className="mt-3 text-2xl font-bold text-slate-900">{money(dashboard?.pending_payouts_kobo)}</p>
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
