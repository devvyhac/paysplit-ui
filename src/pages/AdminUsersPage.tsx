import { useState } from 'react';
import { adminApi, KYC_STATUSES, USER_STATUSES } from '../api/admin';
import type { AdminUser } from '../api/admin';
import { Filter, ListCard } from '../components/admin/AdminList';
import { PageHeader } from '../components/layout/PageHeader';
import { statusLabel } from '../lib/adminLabels';
import { formatDateShort } from '../lib/money';
import { useCursorList } from '../lib/useCursorList';

function UserRow({ user }: { user: AdminUser }) {
  const account = user.salary_account;
  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="py-3 pr-4">
        <p className="font-semibold text-slate-900">{user.first_name} {user.last_name}</p>
        <p className="text-slate-600">{user.email_masked}</p>
        <p className="text-slate-500">{user.email_verified ? 'Email verified' : 'Email not verified'}</p>
        <p className="mt-1 font-mono text-[11px] text-slate-400">{user.id}</p>
      </td>
      <td className="py-3 pr-4">
        <p>{statusLabel(user.role)}</p>
        <p className="text-slate-500">{statusLabel(user.status)}</p>
      </td>
      <td className="py-3 pr-4">
        <p className={`font-semibold ${user.kyc_status === 'approved' ? 'text-emerald-700' : 'text-amber-700'}`}>
          {statusLabel(user.kyc_status)}
        </p>
        <p className="text-slate-500">Tier: {statusLabel(user.kyc_tier)}</p>
        {user.id_type && (
          <p className="text-slate-500">{user.id_type.toUpperCase()} {user.identifier_masked}</p>
        )}
      </td>
      <td className="py-3 pr-4">
        {account ? (
          <>
            <p>{statusLabel(account.status)}</p>
            <p className="text-slate-500">{account.bank_name} {account.account_number_masked}</p>
          </>
        ) : (
          <p className="text-slate-500">None</p>
        )}
      </td>
      <td className="py-3 pr-4">
        <p>{user.phone_masked ?? '—'}</p>
        <p className="text-slate-500">{user.country}</p>
      </td>
      <td className="whitespace-nowrap py-3">{formatDateShort(user.created_at)}</td>
    </tr>
  );
}

function UserList({ kycStatus, status }: { kycStatus: string; status: string }) {
  const list = useCursorList(
    (cursor, signal) =>
      adminApi.users({ kyc_status: kycStatus || undefined, status: status || undefined, cursor }, signal),
    'Could not load users.'
  );

  return (
    <ListCard
      list={list}
      headings={['User', 'Role / status', 'KYC', 'Salary account', 'Phone', 'Joined']}
      row={(user) => <UserRow key={user.id} user={user} />}
      emptyText="No users match."
      loadingText="Loading users…"
    />
  );
}

export function AdminUsersPage() {
  const [kycStatus, setKycStatus] = useState('');
  const [status, setStatus] = useState('');
  return (
    <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
      <PageHeader
        title="Users"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Users' }]}
        actions={
          <>
            <Filter label="KYC state" value={kycStatus} options={KYC_STATUSES} onChange={setKycStatus} />
            <Filter label="Account status" value={status} options={USER_STATUSES} onChange={setStatus} />
          </>
        }
      />
      <UserList key={`${kycStatus}|${status}`} kycStatus={kycStatus} status={status} />
    </main>
  );
}
