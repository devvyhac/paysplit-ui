import { useEffect, useState } from 'react';
import { adminApi, KYC_STATUSES } from '../api/admin';
import type { AdminOverview } from '../api/admin';
import { customerError } from '../api/customer';
import { PageHeader } from '../components/layout/PageHeader';
import { statusLabel } from '../lib/adminLabels';
import { formatKobo } from '../lib/money';

const card = 'rounded-2xl border border-[#E4E4E4] bg-white p-5 shadow-card';
const button =
  'rounded-xl border border-[#E4E4E4] bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';

const PROVENANCE = [
  { key: 'provider_verified', title: 'Provider verified', note: 'Salary money confirmed by the payment provider.' },
  { key: 'simulated', title: 'Simulated', note: 'Test pay-ins. Not real money.' },
  { key: 'unknown', title: 'Unknown source', note: 'Funding source not recorded.' },
] as const;

function Counts({ title, counts }: { title: string; counts: [string, number][] }) {
  return (
    <section className={card}>
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {counts.length ? (
        <dl className="mt-3 space-y-2 text-sm">
          {counts.map(([name, count]) => (
            <div key={name} className="flex justify-between gap-3">
              <dt className="text-slate-600">{statusLabel(name)}</dt>
              <dd className="font-semibold text-slate-900">{count.toLocaleString('en-NG')}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-sm text-slate-500">None yet.</p>
      )}
    </section>
  );
}

function Figures({ data }: { data: AdminOverview }) {
  // Unknown-source money is shown only when there is some.
  const groups = PROVENANCE.filter(
    (group) => group.key !== 'unknown' || data.salary_payments.some((row) => row.funding_provenance === group.key)
  );
  return (
    <div className="space-y-5">
      <section className={card}>
        <h2 className="text-xs font-medium text-slate-600">Customers</h2>
        <p className="mt-2 text-2xl font-bold text-slate-900">{data.customers.toLocaleString('en-NG')}</p>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        {groups.map((group) => {
          const rows = data.salary_payments.filter((row) => row.funding_provenance === group.key);
          return (
            <section key={group.key} aria-label={`Salary payments: ${group.title}`} className={card}>
              <h2 className="text-sm font-semibold text-slate-900">Salary payments: {group.title}</h2>
              <p className="mt-1 text-xs text-slate-500">{group.note}</p>
              {rows.length ? (
                <dl className="mt-3 space-y-2 text-sm">
                  {rows.map((row) => (
                    <div key={row.status} className="flex flex-wrap justify-between gap-x-3">
                      <dt className="text-slate-600">
                        {statusLabel(row.status)} ({row.count.toLocaleString('en-NG')})
                      </dt>
                      <dd className="font-semibold text-slate-900">{formatKobo(row.amount_kobo)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-3 text-sm text-slate-500">No salary payments yet.</p>
              )}
            </section>
          );
        })}
      </div>

      <div className="grid items-start gap-5 md:grid-cols-3">
        <Counts
          title="Customers by KYC state"
          counts={data.customers ? KYC_STATUSES.map((name) => [name, data.customers_by_kyc_status[name] ?? 0]) : []}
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

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
      <PageHeader
        title="Admin overview"
        breadcrumbs={[{ label: 'Admin' }, { label: 'Overview' }]}
        actions={
          <button type="button" className={button} disabled={loading} onClick={() => setAttempt((n) => n + 1)}>
            Refresh
          </button>
        }
      />
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      )}
      {loading && <p role="status" className="mb-4 text-sm text-slate-500">Loading overview…</p>}
      {data && <Figures data={data} />}
    </main>
  );
}
