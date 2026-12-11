import { useState } from 'react';
import type { FormEvent } from 'react';
import { adminApi, FUNDING_PROVENANCES, PAYMENT_STATUSES } from '../api/admin';
import type { AdminSalaryPayment } from '../api/admin';
import { button, control, Filter, ListCard } from '../components/admin/AdminList';
import { PageHeader } from '../components/layout/PageHeader';
import { statusLabel } from '../lib/adminLabels';
import { formatDateTimeBadge, formatKobo } from '../lib/money';
import { useCursorList } from '../lib/useCursorList';

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const id = 'mt-1 font-mono text-[11px] text-slate-400';

function PaymentRow({ payment }: { payment: AdminSalaryPayment }) {
  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="whitespace-nowrap py-3 pr-4">
        <p>{formatDateTimeBadge(payment.paid_at)}</p>
        <p className={id}>{payment.id}</p>
      </td>
      <td className="py-3 pr-4">
        <p>{payment.email_masked ?? 'No matched user'}</p>
        {payment.user_id && <p className={id}>{payment.user_id}</p>}
      </td>
      <td className="whitespace-nowrap py-3 pr-4 font-semibold text-slate-900">
        {formatKobo(payment.amount_kobo)} {payment.currency}
      </td>
      <td className="py-3 pr-4">
        <p className={`font-semibold ${payment.status === 'credited' ? 'text-emerald-700' : 'text-amber-700'}`}>
          {statusLabel(payment.status)}
        </p>
        <p className="text-slate-500">{statusLabel(payment.funding_provenance)}</p>
      </td>
      <td className="py-3 pr-4">
        <p>{payment.provider} {payment.account_number_masked}</p>
        <p className="mt-1 break-all font-mono text-[11px] text-slate-400">{payment.provider_reference}</p>
      </td>
      <td className="py-3">
        <p>{payment.split_status ? statusLabel(payment.split_status) : 'Not split'}</p>
        {payment.split_execution_id && <p className={id}>{payment.split_execution_id}</p>}
      </td>
    </tr>
  );
}

function PaymentList(filters: { userId: string; status: string; provenance: string }) {
  const list = useCursorList(
    (cursor, signal) =>
      adminApi.salaryPayments(
        {
          user_id: filters.userId || undefined,
          status: filters.status || undefined,
          funding_provenance: filters.provenance || undefined,
          cursor,
        },
        signal
      ),
    'Could not load salary payments.'
  );

  return (
    <ListCard
      list={list}
      headings={['Paid', 'User', 'Amount', 'Status / source', 'Provider', 'Split']}
      row={(payment) => <PaymentRow key={payment.id} payment={payment} />}
      emptyText="No salary payments match."
      loadingText="Loading salary payments…"
    />
  );
}

export function AdminSalaryPaymentsPage() {
  const [status, setStatus] = useState('');
  const [provenance, setProvenance] = useState('');
  const [userId, setUserId] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUserId(String(new FormData(event.currentTarget).get('userId') ?? '').trim());
  };
  return (
    <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
      <PageHeader
        title="Salary payments"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Salary payments' }]}
        actions={
          <>
            <Filter label="Status" value={status} options={PAYMENT_STATUSES} onChange={setStatus} />
            <Filter label="Funding source" value={provenance} options={FUNDING_PROVENANCES} onChange={setProvenance} />
            <form onSubmit={submit} className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">
                User ID
                <input name="userId" className={`${control} w-60`} pattern={`\\s*(${UUID})?\\s*`} title="A full user ID" />
              </label>
              <button type="submit" className={button}>Apply</button>
            </form>
          </>
        }
      />
      <PaymentList key={`${userId}|${status}|${provenance}`} userId={userId} status={status} provenance={provenance} />
    </main>
  );
}
