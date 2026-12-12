import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, Users } from 'lucide-react';
import { adminApi, KYC_STATUSES } from '../api/admin';
import type { AdminOverview } from '../api/admin';
import { customerError } from '../api/customer';
import { PageHeader } from '../components/layout/PageHeader';
import { statusLabel } from '../lib/adminLabels';
import { formatKobo } from '../lib/money';

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

const card = 'rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5';
const button =
  'inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E4] bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:px-4';

const PROVENANCE = [
  {
    key: 'provider_verified',
    title: 'Provider verified',
    note: 'Salary money confirmed by the payment provider.',
  },
  {
    key: 'simulated',
    title: 'Simulated',
    note: 'Test pay-ins. Not real money.',
  },
  {
    key: 'unknown',
    title: 'Unknown source',
    note: 'Funding source not recorded.',
  },
] as const;

function Counts({
  title,
  counts,
  twoColumnOnTablet = false,
}: {
  title: string;
  counts: [string, number][];
  twoColumnOnTablet?: boolean;
}) {
  return (
    <section className={`${card} ${twoColumnOnTablet ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {counts.length ? (
        <dl
          className={
            twoColumnOnTablet
              ? 'mt-3 divide-y divide-slate-100 text-[13px] sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-2 sm:divide-y-0 sm:text-sm lg:block lg:divide-y lg:divide-slate-100'
              : 'mt-3 divide-y divide-slate-100 text-[13px] sm:text-sm'
          }
        >
          {counts.map(([name, count]) => (
            <div
              key={name}
              className={
                twoColumnOnTablet
                  ? 'flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0 sm:border-b sm:border-slate-100 sm:py-0 sm:pb-1.5 lg:border-b-0 lg:py-2 lg:first:pt-0 lg:last:pb-0'
                  : 'flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0'
              }
            >
              <dt className="min-w-0 truncate text-slate-600">{statusLabel(name)}</dt>
              <dd
                className={`shrink-0 tabular-nums ${
                  count === 0 ? 'font-medium text-slate-400' : 'font-semibold text-slate-900'
                }`}
              >
                {count.toLocaleString('en-NG')}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-[13px] text-slate-500 sm:text-sm">None yet.</p>
      )}
    </section>
  );
}

function OverviewSkeleton() {
  return (
    <div role="status" className="space-y-3.5 sm:space-y-4 lg:space-y-5">
      <span className="sr-only">Loading overview…</span>
      <div className={`${card} animate-pulse`}>
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2.5">
            <div className="h-3 w-20 rounded bg-slate-200" />
            <div className="h-7 w-28 rounded bg-slate-200" />
          </div>
          <div className="h-10 w-10 rounded-xl bg-slate-100" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2 lg:gap-5">
        {[0, 1].map((idx) => (
          <div key={idx} className={`${card} animate-pulse space-y-3`}>
            <div className="h-4 w-44 rounded bg-slate-200" />
            <div className="h-3 w-56 max-w-full rounded bg-slate-100" />
            <div className="space-y-2.5 pt-1">
              <div className="flex justify-between gap-3">
                <div className="h-3.5 w-24 rounded bg-slate-100" />
                <div className="h-3.5 w-28 rounded bg-slate-200" />
              </div>
              <div className="flex justify-between gap-3">
                <div className="h-3.5 w-28 rounded bg-slate-100" />
                <div className="h-3.5 w-24 rounded bg-slate-200" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className={`${card} animate-pulse space-y-3 ${idx === 0 ? 'sm:col-span-2 lg:col-span-1' : ''}`}
          >
            <div className="h-4 w-36 rounded bg-slate-200" />
            <div className="space-y-2.5">
              <div className="flex justify-between gap-3">
                <div className="h-3 w-24 rounded bg-slate-100" />
                <div className="h-3 w-10 rounded bg-slate-200" />
              </div>
              <div className="flex justify-between gap-3">
                <div className="h-3 w-28 rounded bg-slate-100" />
                <div className="h-3 w-8 rounded bg-slate-200" />
              </div>
              <div className="flex justify-between gap-3">
                <div className="h-3 w-20 rounded bg-slate-100" />
                <div className="h-3 w-12 rounded bg-slate-200" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Figures({ data, refreshing }: { data: AdminOverview; refreshing: boolean }) {
  // Unknown-source money is shown only when there is some.
  const groups = PROVENANCE.filter(
    (group) => group.key !== 'unknown' || data.salary_payments.some((row) => row.funding_provenance === group.key)
  );

  return (
    <div
      className={`space-y-3.5 transition-opacity duration-200 sm:space-y-4 lg:space-y-5 ${
        refreshing ? 'opacity-65' : 'opacity-100'
      }`}
    >
      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xs font-medium text-slate-600">Customers</h2>
            <p className="mt-1.5 text-[26px] font-bold leading-none tracking-tight text-slate-900 tabular-nums sm:mt-2 sm:text-2xl">
              {data.customers.toLocaleString('en-NG')}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F9FF] text-[#24A0ED]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2 lg:gap-5">
        {groups.map((group) => {
          const rows = data.salary_payments.filter((row) => row.funding_provenance === group.key);
          return (
            <section key={group.key} aria-label={`Salary payments: ${group.title}`} className={card}>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Salary payments: {group.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{group.note}</p>
              </div>
              {rows.length ? (
                <dl className="mt-3 divide-y divide-slate-100 text-[13px] sm:text-sm">
                  {rows.map((row) => (
                    <div key={row.status} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                      <dt className="min-w-0 truncate text-slate-600">
                        {statusLabel(row.status)}{' '}
                        <span className="text-slate-400">({row.count.toLocaleString('en-NG')})</span>
                      </dt>
                      <dd className="shrink-0 font-semibold text-slate-900 tabular-nums">
                        {formatKobo(row.amount_kobo)}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-3 text-[13px] text-slate-500 sm:text-sm">No salary payments yet.</p>
              )}
            </section>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5">
        <Counts
          title="Customers by KYC state"
          counts={data.customers ? KYC_STATUSES.map((name) => [name, data.customers_by_kyc_status[name] ?? 0]) : []}
          twoColumnOnTablet
        />
        <Counts title="Split runs by status" counts={Object.entries(data.split_executions_by_status)} />
        <Counts title="Payouts by status" counts={Object.entries(data.transfers_by_status)} />
      </div>
    </div>
  );
}

/** Loaded once and on request only: each read is written to the audit log. */
export function AdminOverviewPage() {
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    adminApi.overview(controller.signal).then(
      (overview) => {
        if (controller.signal.aborted) return;
        setData(overview);
        setLoading(false);
      },
      (failure) => {
        if (controller.signal.aborted) return;
        setError(customerError(failure, 'Could not load the overview.'));
        setLoading(false);
      }
    );
    return () => controller.abort();
  }, [attempt]);

  const triggerRefresh = () => setAttempt((n) => n + 1);

  return (
    <main className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Admin overview"
        breadcrumbs={[{ label: 'Admin' }, { label: 'Overview' }]}
        actions={
          <motion.button
            type="button"
            className={button}
            disabled={loading}
            onClick={triggerRefresh}
            whileTap={{ scale: 0.97, opacity: 0.74 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin text-[#24A0ED]' : 'text-slate-500'}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </motion.button>
        }
      />

      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            key="overview-error"
            role="alert"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="overflow-hidden"
          >
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-700 sm:px-4 sm:text-sm">
              <span className="min-w-0">{error}</span>
              <motion.button
                type="button"
                onClick={triggerRefresh}
                disabled={loading}
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                className="shrink-0 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              >
                Try again
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {loading && !data ? (
          <motion.div
            key="overview-loading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            style={{ willChange: 'transform, opacity' }}
          >
            <OverviewSkeleton />
          </motion.div>
        ) : data ? (
          <motion.div
            key="overview-figures"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            style={{ willChange: 'transform, opacity' }}
          >
            <Figures data={data} refreshing={loading} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
