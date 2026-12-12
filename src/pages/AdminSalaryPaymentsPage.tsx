import { useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, ChevronDown, X } from 'lucide-react';
import { adminApi, FUNDING_PROVENANCES, PAYMENT_STATUSES } from '../api/admin';
import type { AdminSalaryPayment } from '../api/admin';
import { Filter, ListCard } from '../components/admin/AdminList';
import { PageHeader } from '../components/layout/PageHeader';
import { statusLabel } from '../lib/adminLabels';
import { formatDateTimeBadge, formatKobo } from '../lib/money';
import { useCursorList } from '../lib/useCursorList';

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const UUID_PATTERN = `\\s*(${UUID})?\\s*`;

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring', stiffness: 500, damping: 35 } as const;

function paymentBadgeClasses(status: string): string {
  return status === 'credited' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700';
}

function splitStatusTextClasses(splitStatus: string | null): string {
  if (!splitStatus) return 'text-slate-400';
  if (splitStatus === 'completed') return 'font-medium text-emerald-700';
  if (splitStatus === 'failed') return 'font-medium text-rose-600';
  return 'font-medium text-amber-700';
}

function formatCompactDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const timePart = d
    .toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
    .replace(' ', '');
  return `${datePart} · ${timePart}`;
}

function MobilePaymentRow({ payment }: { payment: AdminSalaryPayment }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white">
      <motion.button
        type="button"
        aria-expanded={expanded}
        whileTap={{ scale: 0.985, opacity: 0.82 }}
        transition={IOS_TAP_TRANSITION}
        style={{ willChange: 'transform, opacity' }}
        onClick={() => setExpanded((prev) => !prev)}
        className={`w-full px-3.5 py-3 text-left transition-colors ${
          expanded ? 'bg-[#FBFDFF]' : 'hover:bg-slate-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold tabular-nums text-slate-900">
              {formatKobo(payment.amount_kobo)}{' '}
              <span className="text-xs font-semibold text-slate-500">{payment.currency}</span>
            </p>
            <p
              className={`mt-0.5 truncate text-xs ${
                payment.email_masked ? 'text-slate-500' : 'font-medium text-amber-700'
              }`}
            >
              {payment.email_masked ?? 'No matched user'}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${paymentBadgeClasses(payment.status)}`}
          >
            {statusLabel(payment.status)}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex min-w-0 items-center gap-1.5 truncate">
            <span className="truncate font-medium text-slate-700">
              {statusLabel(payment.funding_provenance)}
            </span>
            <span className="text-slate-300">·</span>
            <span className={`truncate ${splitStatusTextClasses(payment.split_status)}`}>
              {payment.split_status ? statusLabel(payment.split_status) : 'Not split'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="tabular-nums text-slate-400">
              {formatCompactDateTime(payment.paid_at)}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                expanded ? 'rotate-180 text-[#24A0ED]' : 'text-slate-400'
              }`}
            />
          </div>
        </div>
      </motion.button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="overflow-hidden"
          >
            <div className="px-3.5 pb-3.5">
              <div className="rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] p-3 text-xs">
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Provider &amp; Account</p>
                    <p className="mt-0.5 font-medium text-slate-800">{payment.provider}</p>
                    <p className="text-[11px] tabular-nums text-slate-500">
                      {payment.account_number_masked}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Split execution</p>
                    <p
                      className={`mt-0.5 font-medium ${
                        payment.split_status === 'completed'
                          ? 'text-emerald-700'
                          : payment.split_status
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {payment.split_status ? statusLabel(payment.split_status) : 'Not split'}
                    </p>
                    {payment.split_execution_id && (
                      <p className="truncate font-mono text-[10.5px] text-slate-400">
                        {payment.split_execution_id}
                      </p>
                    )}
                  </div>
                  <div className="col-span-2 min-w-0">
                    <p className="text-[11px] text-slate-400">Provider reference</p>
                    <p className="mt-0.5 break-all font-mono text-[11px] text-slate-700">
                      {payment.provider_reference}
                    </p>
                  </div>
                  <div className="col-span-2 min-w-0 space-y-1 border-t border-[#E5EEF7] pt-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="shrink-0 text-[11px] text-slate-400">Paid at</span>
                      <span className="text-[11px] font-medium tabular-nums text-slate-700">
                        {formatDateTimeBadge(payment.paid_at)}
                      </span>
                    </div>
                    <div>
                      <p className="text-[10.5px] text-slate-400">Payment ID</p>
                      <p className="break-all font-mono text-[10.5px] text-slate-500">{payment.id}</p>
                    </div>
                    {payment.user_id && (
                      <div>
                        <p className="text-[10.5px] text-slate-400">User ID</p>
                        <p className="break-all font-mono text-[10.5px] text-slate-500">
                          {payment.user_id}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PaymentRow({ payment }: { payment: AdminSalaryPayment }) {
  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="py-3 pr-4">
        <p className="whitespace-nowrap tabular-nums text-slate-800">
          {formatDateTimeBadge(payment.paid_at)}
        </p>
        <p className="mt-1 break-all font-mono text-[11px] text-slate-400">{payment.id}</p>
      </td>
      <td className="py-3 pr-4">
        <p className={payment.email_masked ? 'text-slate-800' : 'font-medium text-amber-700'}>
          {payment.email_masked ?? 'No matched user'}
        </p>
        {payment.user_id && (
          <p className="mt-1 break-all font-mono text-[11px] text-slate-400">{payment.user_id}</p>
        )}
        <p className="mt-1.5 text-[11px] text-slate-600 lg:hidden">
          {payment.provider} <span className="tabular-nums">{payment.account_number_masked}</span>
        </p>
        <p className="break-all font-mono text-[10.5px] text-slate-400 lg:hidden">
          {payment.provider_reference}
        </p>
      </td>
      <td className="whitespace-nowrap py-3 pr-4">
        <p className="font-semibold tabular-nums text-slate-900">
          {formatKobo(payment.amount_kobo)} {payment.currency}
        </p>
        <p className={`mt-1 text-[11px] lg:hidden ${splitStatusTextClasses(payment.split_status)}`}>
          {payment.split_status ? statusLabel(payment.split_status) : 'Not split'}
        </p>
      </td>
      <td className="py-3 lg:pr-4">
        <p
          className={`font-semibold ${
            payment.status === 'credited' ? 'text-emerald-700' : 'text-amber-700'
          }`}
        >
          {statusLabel(payment.status)}
        </p>
        <p className="text-slate-500">{statusLabel(payment.funding_provenance)}</p>
      </td>
      <td className="hidden py-3 pr-4 lg:table-cell">
        <p>
          {payment.provider} <span className="tabular-nums">{payment.account_number_masked}</span>
        </p>
        <p className="mt-1 break-all font-mono text-[11px] text-slate-400">
          {payment.provider_reference}
        </p>
      </td>
      <td className="hidden py-3 lg:table-cell">
        <p className={splitStatusTextClasses(payment.split_status)}>
          {payment.split_status ? statusLabel(payment.split_status) : 'Not split'}
        </p>
        {payment.split_execution_id && (
          <p className="mt-1 break-all font-mono text-[11px] text-slate-400">
            {payment.split_execution_id}
          </p>
        )}
      </td>
    </tr>
  );
}

function PaymentList({
  userId,
  status,
  provenance,
  hasFilters,
  onResetFilters,
}: {
  userId: string;
  status: string;
  provenance: string;
  hasFilters: boolean;
  onResetFilters: () => void;
}) {
  const list = useCursorList(
    (cursor, signal) =>
      adminApi.salaryPayments(
        {
          user_id: userId || undefined,
          status: status || undefined,
          funding_provenance: provenance || undefined,
          cursor,
        },
        signal
      ),
    'Could not load salary payments.'
  );

  return (
    <ListCard
      list={list}
      tableMinWidthClass=""
      headings={[
        'Paid',
        'User',
        'Amount',
        'Status / source',
        { label: 'Provider', className: 'hidden lg:table-cell' },
        { label: 'Split', className: 'hidden lg:table-cell' },
      ]}
      row={(payment) => <PaymentRow key={payment.id} payment={payment} />}
      mobileItem={(payment) => <MobilePaymentRow key={payment.id} payment={payment} />}
      emptyText="No salary payments match."
      emptyHint={
        hasFilters
          ? 'Try adjusting or clearing your active filters.'
          : 'Incoming salary credits will appear here.'
      }
      emptyIcon={<Banknote className="h-5 w-5" />}
      emptyAction={
        hasFilters ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97, opacity: 0.76 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#24A0ED] bg-white px-4 py-2 text-xs font-semibold text-[#24A0ED] transition-colors hover:bg-[#F4F9FF]"
          >
            Reset filters
          </motion.button>
        ) : undefined
      }
      loadingText="Loading salary payments…"
    />
  );
}

export function AdminSalaryPaymentsPage() {
  const [status, setStatus] = useState('');
  const [provenance, setProvenance] = useState('');
  const [userId, setUserId] = useState('');
  const [userIdDraft, setUserIdDraft] = useState('');

  const hasFilters = Boolean(status || provenance || userId);

  const submitUserId = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUserId(userIdDraft.trim());
  };

  const resetFilters = () => {
    setStatus('');
    setProvenance('');
    setUserId('');
    setUserIdDraft('');
  };

  return (
    <main className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Salary payments"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Salary payments' }]}
        actions={
          <>
            <div className="hidden flex-wrap items-center justify-end gap-2.5 lg:flex">
              <Filter
                label="Status"
                value={status}
                options={PAYMENT_STATUSES}
                onChange={setStatus}
                layout="inline"
              />
              <Filter
                label="Funding source"
                value={provenance}
                options={FUNDING_PROVENANCES}
                onChange={setProvenance}
                layout="inline"
              />
              <form onSubmit={submitUserId} className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <span className="whitespace-nowrap">User ID</span>
                  <input
                    name="userId"
                    value={userIdDraft}
                    onChange={(event) => setUserIdDraft(event.target.value)}
                    placeholder="UUID…"
                    pattern={UUID_PATTERN}
                    title="A full user ID"
                    className={`w-48 rounded-xl border px-3 py-2 font-mono text-xs text-slate-800 placeholder:font-sans placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none ${
                      userId ? 'border-[#24A0ED]/60 bg-[#F4F9FF]/60' : 'border-[#E4E4E4] bg-white'
                    }`}
                  />
                </label>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97, opacity: 0.76 }}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  className="rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Apply
                </motion.button>
              </form>
              <AnimatePresence initial={false}>
                {hasFilters && (
                  <motion.button
                    key="desktop-reset-filters"
                    type="button"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.18, ease: IOS_EASE }}
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={resetFilters}
                    className="rounded-xl border border-[#E4E4E4] bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
                  >
                    Reset
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            <AnimatePresence initial={false}>
              {hasFilters && (
                <motion.button
                  key="mobile-reset-filters"
                  type="button"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.18, ease: IOS_EASE }}
                  whileTap={{ scale: 0.97, opacity: 0.76 }}
                  style={{ willChange: 'transform, opacity' }}
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#24A0ED]/30 bg-[#F4F9FF] px-3 py-1.5 text-xs font-semibold text-[#24A0ED] lg:hidden"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </motion.button>
              )}
            </AnimatePresence>
          </>
        }
      />

      <div className="mb-3.5 space-y-2.5 sm:mb-4 sm:flex sm:flex-wrap sm:items-end sm:gap-3 sm:space-y-0 lg:hidden">
        <div className="grid grid-cols-2 gap-2.5 sm:contents">
          <Filter
            label="Status"
            value={status}
            options={PAYMENT_STATUSES}
            onChange={setStatus}
            layout="stacked"
            className="sm:w-40"
          />
          <Filter
            label="Funding source"
            value={provenance}
            options={FUNDING_PROVENANCES}
            onChange={setProvenance}
            layout="stacked"
            alignMenu="right"
            className="sm:w-48"
          />
        </div>
        <form onSubmit={submitUserId} className="flex flex-col gap-1 sm:min-w-[240px] sm:flex-1">
          <label htmlFor="admin-payments-userid" className="text-[11px] font-medium text-slate-500">
            User ID
          </label>
          <div className="flex items-center gap-2">
            <input
              id="admin-payments-userid"
              name="userId"
              value={userIdDraft}
              onChange={(event) => setUserIdDraft(event.target.value)}
              placeholder="Filter by full user UUID…"
              pattern={UUID_PATTERN}
              title="A full user ID"
              className={`min-w-0 flex-1 rounded-xl border px-3 py-2.5 font-mono text-[12px] text-slate-800 placeholder:font-sans placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none sm:py-2 sm:text-xs ${
                userId ? 'border-[#24A0ED]/60 bg-[#F4F9FF]/60' : 'border-[#E4E4E4] bg-white'
              }`}
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.97, opacity: 0.76 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              className="shrink-0 rounded-xl border border-[#E4E4E4] bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:py-2"
            >
              Apply
            </motion.button>
          </div>
        </form>
      </div>

      <PaymentList
        key={`${userId}|${status}|${provenance}`}
        userId={userId}
        status={status}
        provenance={provenance}
        hasFilters={hasFilters}
        onResetFilters={resetFilters}
      />
    </main>
  );
}
