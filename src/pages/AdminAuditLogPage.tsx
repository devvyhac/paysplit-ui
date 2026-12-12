import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, ScrollText, SlidersHorizontal, X } from 'lucide-react';
import { adminApi } from '../api/admin';
import type { AuditEntry } from '../api/admin';
import { ListCard } from '../components/admin/AdminList';
import { PageHeader } from '../components/layout/PageHeader';
import { formatDateTimeBadge } from '../lib/money';
import { useCursorList } from '../lib/useCursorList';

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const UUID_PATTERN = `\\s*(${UUID})?\\s*`;
const monoIdClass = 'break-all font-mono text-[11px] text-slate-400';

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring', stiffness: 500, damping: 35 } as const;

/** The API matches each filter exactly. */
const FILTERS = [
  { name: 'action', label: 'Action', placeholder: 'e.g. admin.users.list', mono: false },
  { name: 'target_type', label: 'Target type', placeholder: 'e.g. salary_payment', mono: false },
  {
    name: 'actor_user_id',
    label: 'Actor user ID',
    placeholder: 'Full actor UUID…',
    pattern: UUID_PATTERN,
    mono: true,
  },
  { name: 'target_id', label: 'Target ID', placeholder: 'Exact target ID…', mono: true },
] as const;

type FilterName = (typeof FILTERS)[number]['name'];
type Filters = Partial<Record<FilterName, string>>;
type DraftFilters = Record<FilterName, string>;

const EMPTY_DRAFT: DraftFilters = {
  action: '',
  target_type: '',
  actor_user_id: '',
  target_id: '',
};

function roleBadgeClasses(role: string | null): string {
  if (role === 'admin') return 'bg-[#F4F9FF] text-[#24A0ED]';
  if (role === 'system') return 'bg-amber-50 text-amber-700';
  return 'bg-slate-100 text-slate-600';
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

function CopyChip({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors silently
    }
  };

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97, opacity: 0.74 }}
      transition={IOS_TAP_TRANSITION}
      style={{ willChange: 'transform, opacity' }}
      onClick={handleCopy}
      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-semibold transition-colors ${
        copied
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-[#E4E4E4] bg-white text-slate-600 hover:bg-slate-50'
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
            <Check className="h-3 w-3" />
            Copied
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.14, ease: IOS_EASE }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

function MobileAuditRow({ entry }: { entry: AuditEntry }) {
  const [expanded, setExpanded] = useState(false);
  const hasMetadata = Object.keys(entry.metadata).length > 0;
  const formattedJson = hasMetadata ? JSON.stringify(entry.metadata, null, 2) : '';
  const roleLabel = entry.actor_role ?? 'system';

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
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-slate-900">{entry.action}</p>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {entry.target_type ? (
                <span className="font-medium text-slate-700">{entry.target_type}</span>
              ) : (
                <span>No target</span>
              )}
              {entry.target_id && (
                <>
                  <span className="text-slate-300"> · </span>
                  <span className="font-mono text-[10.5px] text-slate-400">{entry.target_id}</span>
                </>
              )}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize ${roleBadgeClasses(
              entry.actor_role
            )}`}
          >
            {roleLabel}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="truncate font-mono text-[10.5px]">{entry.request_id ?? '—'}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="tabular-nums">{formatCompactDateTime(entry.created_at)}</span>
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
                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Actor</p>
                    <p className="mt-0.5 font-medium capitalize text-slate-800">
                      {entry.actor_role ?? '—'}
                    </p>
                    {entry.ip_address_masked && (
                      <p className="text-[11px] tabular-nums text-slate-500">
                        {entry.ip_address_masked}
                      </p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-400">Target</p>
                    <p className="mt-0.5 truncate font-medium text-slate-800">
                      {entry.target_type ?? '—'}
                    </p>
                    {entry.target_id && (
                      <p className="truncate font-mono text-[10.5px] text-slate-500">
                        {entry.target_id}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-[#E5EEF7] pt-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="shrink-0 text-[11px] text-slate-400">Timestamp</span>
                    <span className="text-[11px] font-medium tabular-nums text-slate-700">
                      {formatDateTimeBadge(entry.created_at)}
                    </span>
                  </div>
                  {entry.actor_user_id && (
                    <div>
                      <p className="text-[10.5px] text-slate-400">Actor user ID</p>
                      <p className="break-all font-mono text-[10.5px] text-slate-600">
                        {entry.actor_user_id}
                      </p>
                    </div>
                  )}
                  {entry.request_id && (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10.5px] text-slate-400">Request ID</p>
                        <p className="truncate font-mono text-[10.5px] text-slate-600">
                          {entry.request_id}
                        </p>
                      </div>
                      <CopyChip value={entry.request_id} label="Copy" />
                    </div>
                  )}
                </div>

                {hasMetadata ? (
                  <div className="border-t border-[#E5EEF7] pt-2">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium text-slate-500">Details</p>
                      <CopyChip value={formattedJson} label="Copy JSON" />
                    </div>
                    <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-[#E5EEF7] bg-white p-2.5 font-mono text-[11px] leading-relaxed text-slate-700 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {formattedJson}
                    </pre>
                  </div>
                ) : (
                  <div className="border-t border-[#E5EEF7] pt-2 text-[11px] text-slate-400">
                    No additional metadata recorded.
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EntryRow({ entry }: { entry: AuditEntry }) {
  const hasMetadata = Object.keys(entry.metadata).length > 0;

  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="whitespace-nowrap py-3 pr-4 tabular-nums text-slate-800">
        <span className="hidden lg:inline">{formatDateTimeBadge(entry.created_at)}</span>
        <span className="lg:hidden">{formatCompactDateTime(entry.created_at)}</span>
      </td>
      <td className="py-3 pr-4">
        <p className="break-words font-semibold text-slate-900">{entry.action}</p>
        {entry.request_id && <p className={`mt-0.5 ${monoIdClass}`}>Request {entry.request_id}</p>}
        <p className="mt-1.5 text-[11px] text-slate-600 lg:hidden">
          <span className="text-slate-400">Target:</span> {entry.target_type ?? '—'}
        </p>
        {entry.target_id && (
          <p className="break-all font-mono text-[10.5px] text-slate-400 lg:hidden">
            {entry.target_id}
          </p>
        )}
      </td>
      <td className="py-3 pr-4">
        <p className="font-medium capitalize text-slate-800">{entry.actor_role ?? '—'}</p>
        {entry.actor_user_id && <p className={`mt-0.5 ${monoIdClass}`}>{entry.actor_user_id}</p>}
        {entry.ip_address_masked && (
          <p className="mt-0.5 tabular-nums text-slate-500">{entry.ip_address_masked}</p>
        )}
      </td>
      <td className="hidden py-3 pr-4 lg:table-cell">
        <p>{entry.target_type ?? '—'}</p>
        {entry.target_id && <p className={`mt-0.5 ${monoIdClass}`}>{entry.target_id}</p>}
      </td>
      <td className="w-[32%] max-w-0 py-3 lg:w-[34%]">
        {hasMetadata ? (
          <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-[#E5EEF7] bg-[#F8FBFF] p-2 font-mono text-[11px] text-slate-600 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {JSON.stringify(entry.metadata, null, 2)}
          </pre>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>
    </tr>
  );
}

function EntryList({
  filters,
  hasFilters,
  onResetFilters,
}: {
  filters: Filters;
  hasFilters: boolean;
  onResetFilters: () => void;
}) {
  const list = useCursorList(
    (cursor, signal) => adminApi.auditLogs({ ...filters, cursor }, signal),
    'Could not load the audit log.'
  );

  return (
    <ListCard
      list={list}
      tableMinWidthClass=""
      headings={[
        'When',
        { label: 'Action', className: 'hidden lg:table-cell' },
        { label: 'Action / Target', className: 'lg:hidden' },
        'Actor',
        { label: 'Target', className: 'hidden lg:table-cell' },
        'Details',
      ]}
      row={(entry) => <EntryRow key={entry.id} entry={entry} />}
      mobileItem={(entry) => <MobileAuditRow key={entry.id} entry={entry} />}
      emptyText="No audit entries match."
      emptyHint={
        hasFilters
          ? 'Try adjusting or clearing your exact-match filters.'
          : 'Admin reads and system events will appear here.'
      }
      emptyIcon={<ScrollText className="h-5 w-5" />}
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
      loadingText="Loading audit log…"
    />
  );
}

export function AdminAuditLogPage() {
  // A new object on every Apply, so applying the same filters again reloads the log.
  const [applied, setApplied] = useState<{ version: number; filters: Filters }>({
    version: 0,
    filters: {},
  });
  const [draft, setDraft] = useState<DraftFilters>(EMPTY_DRAFT);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterEntries = FILTERS.filter((f) => Boolean(applied.filters[f.name]));
  const activeCount = activeFilterEntries.length;
  const hasFilters = activeCount > 0;

  const updateDraft = (name: FilterName, value: string) => {
    setDraft((prev) => ({ ...prev, [name]: value }));
  };

  const applyFromDraft = (closeMobileDrawer: boolean) => {
    const nextFilters: Filters = {};
    const trimmedDraft: DraftFilters = { ...EMPTY_DRAFT };
    for (const { name } of FILTERS) {
      const value = draft[name].trim();
      trimmedDraft[name] = value;
      if (value) nextFilters[name] = value;
    }
    setDraft(trimmedDraft);
    setApplied((previous) => ({ version: previous.version + 1, filters: nextFilters }));
    if (closeMobileDrawer) setMobileFiltersOpen(false);
  };

  const handleMobileSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    applyFromDraft(true);
  };

  const handleDesktopSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    applyFromDraft(false);
  };

  const resetFilters = () => {
    setDraft(EMPTY_DRAFT);
    setApplied((previous) => ({ version: previous.version + 1, filters: {} }));
    setMobileFiltersOpen(false);
  };

  const removeSingleFilter = (name: FilterName) => {
    const nextDraft = { ...draft, [name]: '' };
    const nextFilters: Filters = { ...applied.filters };
    delete nextFilters[name];
    setDraft(nextDraft);
    setApplied((previous) => ({ version: previous.version + 1, filters: nextFilters }));
  };

  return (
    <main className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Audit log"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Audit log' }]}
        actions={
          <>
            {/* Mobile Filter & Reset Controls (< 640px) */}
            <div className="flex items-center gap-1.5 sm:hidden">
              <AnimatePresence initial={false}>
                {hasFilters && (
                  <motion.button
                    key="mobile-reset-audit"
                    type="button"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.18, ease: IOS_EASE }}
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#24A0ED]/30 bg-[#F4F9FF] px-2.5 py-1.5 text-xs font-semibold text-[#24A0ED]"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </motion.button>
                )}
              </AnimatePresence>

              <motion.button
                type="button"
                aria-expanded={mobileFiltersOpen}
                whileTap={{ scale: 0.97, opacity: 0.76 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mobileFiltersOpen || hasFilters
                    ? 'border-[#24A0ED]/50 bg-[#F4F9FF] text-[#24A0ED]'
                    : 'border-[#E4E4E4] bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filters</span>
                {hasFilters && (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#24A0ED] px-1 text-[10px] font-bold text-white">
                    {activeCount}
                  </span>
                )}
              </motion.button>
            </div>

            {/* Tablet & Desktop Reset Pill (640px+) */}
            <AnimatePresence initial={false}>
              {hasFilters && (
                <motion.button
                  key="tablet-desktop-reset-audit"
                  type="button"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.18, ease: IOS_EASE }}
                  whileTap={{ scale: 0.97, opacity: 0.76 }}
                  style={{ willChange: 'transform, opacity' }}
                  onClick={resetFilters}
                  className="hidden items-center gap-1 rounded-xl border border-[#24A0ED]/30 bg-[#F4F9FF] px-3 py-1.5 text-xs font-semibold text-[#24A0ED] sm:inline-flex"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Reset ({activeCount})</span>
                </motion.button>
              )}
            </AnimatePresence>
          </>
        }
      />

      {/* Mobile Collapsible Filter Drawer (< 640px) */}
      <div className="sm:hidden">
        <AnimatePresence initial={false}>
          {mobileFiltersOpen && (
            <motion.div
              key="mobile-filter-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
              className="overflow-hidden"
            >
              <form
                onSubmit={handleMobileSubmit}
                className="mb-3.5 space-y-2.5 rounded-2xl border border-[#E4E4E4] bg-white p-3.5 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">Exact-match filters</span>
                  <span className="text-[11px] text-slate-400">Matches API exactly</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {FILTERS.slice(0, 2).map((filter) => (
                    <label key={filter.name} className="flex min-w-0 flex-col gap-1">
                      <span className="text-[11px] font-medium text-slate-500">{filter.label}</span>
                      <input
                        name={filter.name}
                        value={draft[filter.name]}
                        onChange={(event) => updateDraft(filter.name, event.target.value)}
                        placeholder={filter.placeholder}
                        title="Exact match"
                        className={`w-full rounded-xl border px-3 py-2.5 text-[12px] text-slate-800 placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none ${
                          applied.filters[filter.name]
                            ? 'border-[#24A0ED]/60 bg-[#F4F9FF]/60'
                            : 'border-[#E4E4E4] bg-white'
                        }`}
                      />
                    </label>
                  ))}
                </div>

                {FILTERS.slice(2).map((filter) => (
                  <label key={filter.name} className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-slate-500">{filter.label}</span>
                    <input
                      name={filter.name}
                      value={draft[filter.name]}
                      onChange={(event) => updateDraft(filter.name, event.target.value)}
                      placeholder={filter.placeholder}
                      pattern={'pattern' in filter ? filter.pattern : undefined}
                      title={'pattern' in filter ? 'A full user ID' : 'Exact match'}
                      className={`w-full rounded-xl border px-3 py-2.5 font-mono text-[12px] text-slate-800 placeholder:font-sans placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none ${
                        applied.filters[filter.name]
                          ? 'border-[#24A0ED]/60 bg-[#F4F9FF]/60'
                          : 'border-[#E4E4E4] bg-white'
                      }`}
                    />
                  </label>
                ))}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={resetFilters}
                    className="rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Clear
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    className="rounded-xl bg-[#24A0ED] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B8CD4]"
                  >
                    Apply filters
                  </motion.button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Mobile Filter Chips */}
        <AnimatePresence initial={false}>
          {hasFilters && (
            <motion.div
              key="mobile-active-chips"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              className="overflow-hidden"
            >
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                {activeFilterEntries.map((filter) => (
                  <motion.button
                    key={filter.name}
                    type="button"
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={() => removeSingleFilter(filter.name)}
                    className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#24A0ED]/30 bg-[#F4F9FF] px-2.5 py-1 text-[11px] font-medium text-[#24A0ED]"
                  >
                    <span className="text-slate-500">{filter.label}:</span>
                    <span
                      className={`max-w-[140px] truncate ${
                        filter.mono ? 'font-mono' : 'font-semibold'
                      }`}
                    >
                      {applied.filters[filter.name]}
                    </span>
                    <X className="h-3 w-3 shrink-0" />
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tablet Filter Card (640px–1023px) */}
      <form
        onSubmit={handleDesktopSubmit}
        className="mb-4 hidden rounded-2xl border border-[#E4E4E4] bg-white p-3.5 shadow-card sm:block lg:hidden"
      >
        <div className="grid grid-cols-2 gap-2.5">
          {FILTERS.map((filter) => (
            <label key={filter.name} className="flex min-w-0 flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">{filter.label}</span>
              <input
                name={filter.name}
                value={draft[filter.name]}
                onChange={(event) => updateDraft(filter.name, event.target.value)}
                placeholder={filter.placeholder}
                pattern={'pattern' in filter ? filter.pattern : undefined}
                title={'pattern' in filter ? 'A full user ID' : 'Exact match'}
                className={`w-full rounded-xl border px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none ${
                  filter.mono ? 'font-mono placeholder:font-sans' : ''
                } ${
                  applied.filters[filter.name]
                    ? 'border-[#24A0ED]/60 bg-[#F4F9FF]/60'
                    : 'border-[#E4E4E4] bg-white'
                }`}
              />
            </label>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <span className="text-[11px] text-slate-400">Exact match on each field</span>
          <div className="flex items-center gap-2">
            {hasFilters && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.76 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={resetFilters}
                className="rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
              >
                Clear
              </motion.button>
            )}
            <motion.button
              type="submit"
              whileTap={{ scale: 0.97, opacity: 0.76 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              className="rounded-xl bg-[#24A0ED] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B8CD4]"
            >
              Apply
            </motion.button>
          </div>
        </div>
      </form>

      {/* Desktop Inline Filter Row (1024px+) */}
      <form
        onSubmit={handleDesktopSubmit}
        className="mb-4 hidden flex-wrap items-center gap-2.5 lg:flex"
      >
        {FILTERS.map((filter) => (
          <label key={filter.name} className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
            <span className="whitespace-nowrap">{filter.label}</span>
            <input
              name={filter.name}
              value={draft[filter.name]}
              onChange={(event) => updateDraft(filter.name, event.target.value)}
              placeholder={filter.placeholder}
              pattern={'pattern' in filter ? filter.pattern : undefined}
              title={'pattern' in filter ? 'A full user ID' : 'Exact match'}
              className={`w-44 rounded-xl border px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none ${
                filter.mono ? 'font-mono placeholder:font-sans' : ''
              } ${
                applied.filters[filter.name]
                  ? 'border-[#24A0ED]/60 bg-[#F4F9FF]/60'
                  : 'border-[#E4E4E4] bg-white'
              }`}
            />
          </label>
        ))}
        <motion.button
          type="submit"
          whileTap={{ scale: 0.97, opacity: 0.76 }}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          className="rounded-xl border border-[#E4E4E4] bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Apply
        </motion.button>
      </form>

      <EntryList
        key={applied.version}
        filters={applied.filters}
        hasFilters={hasFilters}
        onResetFilters={resetFilters}
      />
    </main>
  );
}
