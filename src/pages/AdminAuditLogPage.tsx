import { useState } from 'react';
import type { FormEvent } from 'react';
import { adminApi } from '../api/admin';
import type { AuditEntry } from '../api/admin';
import { button, control, ListCard } from '../components/admin/AdminList';
import { PageHeader } from '../components/layout/PageHeader';
import { formatDateTimeBadge } from '../lib/money';
import { useCursorList } from '../lib/useCursorList';

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const id = 'break-all font-mono text-[11px] text-slate-400';

/** The API matches each filter exactly. */
const FILTERS = [
  { name: 'action', label: 'Action' },
  { name: 'actor_user_id', label: 'Actor user ID', pattern: `\\s*(${UUID})?\\s*` },
  { name: 'target_type', label: 'Target type' },
  { name: 'target_id', label: 'Target ID' },
] as const;

type Filters = Partial<Record<(typeof FILTERS)[number]['name'], string>>;

function EntryRow({ entry }: { entry: AuditEntry }) {
  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="whitespace-nowrap py-3 pr-4">{formatDateTimeBadge(entry.created_at)}</td>
      <td className="py-3 pr-4">
        <p className="font-semibold text-slate-900">{entry.action}</p>
        {entry.request_id && <p className={id}>Request {entry.request_id}</p>}
      </td>
      <td className="py-3 pr-4">
        <p>{entry.actor_role ?? '—'}</p>
        {entry.actor_user_id && <p className={id}>{entry.actor_user_id}</p>}
        {entry.ip_address_masked && <p className="text-slate-500">{entry.ip_address_masked}</p>}
      </td>
      <td className="py-3 pr-4">
        <p>{entry.target_type ?? '—'}</p>
        {entry.target_id && <p className={id}>{entry.target_id}</p>}
      </td>
      <td className="w-[34%] max-w-0 py-3">
        {Object.keys(entry.metadata).length ? (
          <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] text-slate-600">
            {JSON.stringify(entry.metadata, null, 2)}
          </pre>
        ) : (
          <span className="text-slate-500">—</span>
        )}
      </td>
    </tr>
  );
}

function EntryList({ filters }: { filters: Filters }) {
  const list = useCursorList(
    (cursor, signal) => adminApi.auditLogs({ ...filters, cursor }, signal),
    'Could not load the audit log.'
  );

  return (
    <ListCard
      list={list}
      headings={['When', 'Action', 'Actor', 'Target', 'Details']}
      row={(entry) => <EntryRow key={entry.id} entry={entry} />}
      emptyText="No audit entries match."
      loadingText="Loading audit log…"
    />
  );
}

export function AdminAuditLogPage() {
  // A new object on every Apply, so applying the same filters again reloads the log.
  const [applied, setApplied] = useState<{ version: number; filters: Filters }>({ version: 0, filters: {} });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const filters: Filters = {};
    for (const { name } of FILTERS) {
      const value = String(data.get(name) ?? '').trim();
      if (value) filters[name] = value;
    }
    setApplied((previous) => ({ version: previous.version + 1, filters }));
  };
  return (
    <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
      <PageHeader title="Audit log" breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Audit log' }]} />
      <form onSubmit={submit} className="mb-4 flex flex-wrap items-center gap-2.5">
        {FILTERS.map((filter) => (
          <label key={filter.name} className="text-xs font-medium text-slate-600">
            {filter.label}
            <input
              name={filter.name}
              className={control}
              pattern={'pattern' in filter ? filter.pattern : undefined}
              title={'pattern' in filter ? 'A full user ID' : 'Exact match'}
            />
          </label>
        ))}
        <button type="submit" className={button}>Apply</button>
      </form>
      <EntryList key={applied.version} filters={applied.filters} />
    </main>
  );
}
