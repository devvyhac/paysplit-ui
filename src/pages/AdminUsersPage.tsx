import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Copy, Users, X } from 'lucide-react';
import { adminApi, KYC_STATUSES, USER_STATUSES } from '../api/admin';
import type { AdminUser } from '../api/admin';
import { Filter, ListCard } from '../components/admin/AdminList';
import { PageHeader } from '../components/layout/PageHeader';
import { statusLabel } from '../lib/adminLabels';
import { formatDateShort } from '../lib/money';
import { useCursorList } from '../lib/useCursorList';

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring', stiffness: 500, damping: 35 } as const;

function kycBadgeClasses(kycStatus: string): string {
  if (kycStatus === 'approved') return 'bg-emerald-50 text-emerald-700';
  if (kycStatus === 'rejected') return 'bg-rose-50 text-rose-700';
  if (kycStatus === 'not_started') return 'bg-slate-100 text-slate-600';
  return 'bg-amber-50 text-amber-700';
}

function kycTextClasses(kycStatus: string): string {
  if (kycStatus === 'approved') return 'text-emerald-700';
  if (kycStatus === 'rejected') return 'text-rose-700';
  if (kycStatus === 'not_started') return 'text-slate-600';
  return 'text-amber-700';
}

function MobileUserRow({ user }: { user: AdminUser }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const account = user.salary_account;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(user.id);
    } catch {
      // Clipboard API may be unavailable in insecure contexts; still show feedback gracefully.
    }
    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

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
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[14px] font-semibold text-slate-900">
                {user.first_name} {user.last_name}
              </p>
              {user.email_verified ? (
                <span
                  title="Email verified"
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              ) : (
                <span
                  title="Email not verified"
                  className="h-2 w-2 shrink-0 rounded-full bg-amber-400"
                />
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">{user.email_masked}</p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${kycBadgeClasses(user.kyc_status)}`}
          >
            {statusLabel(user.kyc_status)}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex min-w-0 items-center gap-1.5 truncate">
            <span className="font-medium text-slate-700">{statusLabel(user.role)}</span>
            <span className="text-slate-300">·</span>
            <span className={user.status === 'active' ? 'text-slate-600' : 'font-medium text-rose-600'}>
              {statusLabel(user.status)}
            </span>
            <span className="text-slate-300">·</span>
            <span className="truncate">
              {account
                ? `${account.bank_name ?? ''} ${account.account_number_masked ?? ''}`.trim()
                : 'No salary acct'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="tabular-nums text-slate-400">{formatDateShort(user.created_at)}</span>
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
              <div className="space-y-2.5 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] p-3 text-xs">
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">KYC Tier &amp; ID</p>
                    <p className="mt-0.5 font-medium text-slate-800">Tier: {statusLabel(user.kyc_tier)}</p>
                    <p className="text-[11px] tabular-nums text-slate-500">
                      {user.id_type ? `${user.id_type.toUpperCase()} ${user.identifier_masked ?? ''}`.trim() : 'No ID submitted'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Salary account</p>
                    {account ? (
                      <>
                        <p className="mt-0.5 font-medium text-slate-800">{statusLabel(account.status)}</p>
                        <p className="truncate text-[11px] tabular-nums text-slate-500">
                          {account.bank_name} {account.account_number_masked}
                        </p>
                      </>
                    ) : (
                      <p className="mt-0.5 text-slate-500">None</p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Phone &amp; Country</p>
                    <p className="mt-0.5 font-medium tabular-nums text-slate-800">
                      {user.phone_masked ?? '—'}
                    </p>
                    <p className="text-[11px] text-slate-500">{user.country ?? '—'}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Email verification</p>
                    <p
                      className={`mt-0.5 font-medium ${
                        user.email_verified ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {user.email_verified ? 'Email verified' : 'Email not verified'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#E5EEF7] pt-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">User ID</p>
                    <p className="truncate font-mono text-[11px] text-slate-600">{user.id}</p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={handleCopyId}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      copied
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-[#E4E4E4] bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {copied ? (
                        <motion.span
                          key="copied"
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={{ duration: 0.14, ease: IOS_EASE }}
                          className="inline-flex items-center gap-1"
                        >
                          <Check className="h-3 w-3 stroke-[2.5]" />
                          <span>Copied</span>
                        </motion.span>
                      ) : (
                        <motion.span
                          key="copy"
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={{ duration: 0.14, ease: IOS_EASE }}
                          className="inline-flex items-center gap-1"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UserRow({ user }: { user: AdminUser }) {
  const account = user.salary_account;
  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="py-3 pr-4">
        <p className="font-semibold text-slate-900">
          {user.first_name} {user.last_name}
        </p>
        <p className="text-slate-600">{user.email_masked}</p>
        <p className="text-slate-500">{user.email_verified ? 'Email verified' : 'Email not verified'}</p>
        <p className="mt-0.5 tabular-nums text-slate-500 lg:hidden">
          {user.phone_masked ?? '—'} · {user.country ?? '—'}
        </p>
        <p className="mt-1 break-all font-mono text-[11px] text-slate-400">{user.id}</p>
      </td>
      <td className="whitespace-nowrap py-3 pr-4">
        <p className="font-medium text-slate-800">{statusLabel(user.role)}</p>
        <p className={user.status === 'active' ? 'text-slate-500' : 'font-medium text-rose-600'}>
          {statusLabel(user.status)}
        </p>
        <p className="mt-1 text-[11px] tabular-nums text-slate-400 lg:hidden">
          {formatDateShort(user.created_at)}
        </p>
      </td>
      <td className="py-3 pr-4">
        <p className={`font-semibold ${kycTextClasses(user.kyc_status)}`}>
          {statusLabel(user.kyc_status)}
        </p>
        <p className="text-slate-500">Tier: {statusLabel(user.kyc_tier)}</p>
        {user.id_type && (
          <p className="tabular-nums text-slate-500">
            {user.id_type.toUpperCase()} {user.identifier_masked}
          </p>
        )}
      </td>
      <td className="py-3 lg:pr-4">
        {account ? (
          <>
            <p>{statusLabel(account.status)}</p>
            <p className="tabular-nums text-slate-500">
              {account.bank_name} {account.account_number_masked}
            </p>
          </>
        ) : (
          <p className="text-slate-500">None</p>
        )}
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-4 lg:table-cell">
        <p className="tabular-nums">{user.phone_masked ?? '—'}</p>
        <p className="text-slate-500">{user.country ?? '—'}</p>
      </td>
      <td className="hidden whitespace-nowrap py-3 tabular-nums lg:table-cell">
        {formatDateShort(user.created_at)}
      </td>
    </tr>
  );
}

function UserList({
  kycStatus,
  status,
  hasFilters,
  onResetFilters,
}: {
  kycStatus: string;
  status: string;
  hasFilters: boolean;
  onResetFilters: () => void;
}) {
  const list = useCursorList(
    (cursor, signal) =>
      adminApi.users({ kyc_status: kycStatus || undefined, status: status || undefined, cursor }, signal),
    'Could not load users.'
  );

  return (
    <ListCard
      list={list}
      tableMinWidthClass=""
      headings={[
        'User',
        'Role / status',
        'KYC',
        'Salary account',
        { label: 'Phone', className: 'hidden lg:table-cell' },
        { label: 'Joined', className: 'hidden lg:table-cell' },
      ]}
      row={(user) => <UserRow key={user.id} user={user} />}
      mobileItem={(user) => <MobileUserRow key={user.id} user={user} />}
      emptyText="No users match."
      emptyHint={
        hasFilters
          ? 'Try adjusting or clearing your active filters.'
          : 'Registered accounts will appear here.'
      }
      emptyIcon={<Users className="h-5 w-5" />}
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
      loadingText="Loading users…"
    />
  );
}

export function AdminUsersPage() {
  const [kycStatus, setKycStatus] = useState('');
  const [status, setStatus] = useState('');
  const hasFilters = Boolean(kycStatus || status);

  const resetFilters = () => {
    setKycStatus('');
    setStatus('');
  };

  return (
    <main className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Users"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Users' }]}
        actions={
          <>
            <div className="hidden items-center gap-3 lg:flex">
              <Filter
                label="KYC state"
                value={kycStatus}
                options={KYC_STATUSES}
                onChange={setKycStatus}
                layout="inline"
              />
              <Filter
                label="Account status"
                value={status}
                options={USER_STATUSES}
                onChange={setStatus}
                layout="inline"
              />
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

      <div className="mb-3.5 grid grid-cols-2 gap-2.5 sm:mb-4 sm:flex sm:flex-wrap sm:items-end sm:gap-3 lg:hidden">
        <Filter
          label="KYC state"
          value={kycStatus}
          options={KYC_STATUSES}
          onChange={setKycStatus}
          layout="stacked"
          className="sm:w-48"
        />
        <Filter
          label="Account status"
          value={status}
          options={USER_STATUSES}
          onChange={setStatus}
          layout="stacked"
          alignMenu="right"
          className="sm:w-44"
        />
      </div>

      <UserList
        key={`${kycStatus}|${status}`}
        kycStatus={kycStatus}
        status={status}
        hasFilters={hasFilters}
        onResetFilters={resetFilters}
      />
    </main>
  );
}
