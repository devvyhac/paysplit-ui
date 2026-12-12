import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MoreVertical, Pause, Pencil, Play, Plus, Search, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { RunSplitModal } from '../components/modals/RunSplitModal';
import { SplitRuleModal } from '../components/modals/SplitRuleModal';
import { useAppState } from '../context/AppStateContext';
import { summarizeSplit } from '../lib/lastSplit';
import { formatDateTimeBadge, formatKobo } from '../lib/money';
import { SplitRule } from '../types/paysplit';

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };

const SEGMENT_COLORS = [
  'bg-[#24A0ED]',
  'bg-[#38BDF8]',
  'bg-slate-900',
  'bg-[#0C4A6E]',
  'bg-[#1E3A8A]',
  'bg-indigo-500',
];

const DOT_COLORS = [
  'bg-[#24A0ED]',
  'bg-[#38BDF8]',
  'bg-slate-900',
  'bg-[#0C4A6E]',
  'bg-[#1E3A8A]',
  'bg-indigo-500',
];

const formatKoboCompact = (kobo: number): string => {
  const full = formatKobo(kobo);
  return full.endsWith('.00') ? full.slice(0, -3) : full;
};

export const SplitRulesPage: React.FC = () => {
  const { state, toggleRuleStatus, deleteRule } = useAppState();
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');
  const [search, setSearch] = useState('');
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<SplitRule | null>(null);
  const [runSplitOpen, setRunSplitOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest(`[data-rule-menu-root="${openMenuId}"]`)) return;
      setOpenMenuId(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  const run = async (action: Promise<{ ok: boolean; error?: string }>) => {
    setActionError(null);
    const res = await action;
    if (!res.ok) setActionError(res.error ?? 'Something went wrong.');
  };

  const { lastSplit } = state;
  const split = summarizeSplit(lastSplit);
  const allocPct = split.baseKobo > 0 ? Math.round((split.allocatedKobo * 100) / split.baseKobo) : 0;
  const segments = (lastSplit?.items ?? []).filter(
    (item) => item.allocated_kobo > 0 && (item.status === 'success' || item.status === 'pending')
  );

  const getDestinationLabel = (rule: SplitRule): string => {
    if (rule.destinationType === 'WALLET') {
      const w = state.wallets.find((item) => item.id === rule.targetWalletId);
      return w ? `${w.name} (wallet)` : 'Wallet';
    }
    const b = state.beneficiaries.find((item) => item.id === rule.beneficiaryId);
    return b ? `${b.name} (${b.bankName})` : 'Beneficiary';
  };

  const filteredRules = useMemo(() => {
    return [...state.rules]
      .sort((a, b) => a.priority - b.priority)
      .filter((r) => (statusFilter === 'ALL' ? true : r.status === statusFilter))
      .filter((r) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return r.name.toLowerCase().includes(q) || getDestinationLabel(r).toLowerCase().includes(q);
      });
  }, [state.rules, statusFilter, search, state.wallets, state.beneficiaries]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: IOS_EASE }}
      className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6"
    >
      <PageHeader
        title="Split Rules"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Split Rules' }]}
        actions={
          <>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.76 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => setRunSplitOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-2.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600 sm:px-4 sm:py-2.5"
            >
              <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
              <span className="sm:hidden">Run Split</span>
              <span className="hidden sm:inline">Run Split Now</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.76 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => {
                setEditingRule(null);
                setRuleModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#24A0ED] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#1B8CD4] sm:px-4 sm:py-2.5"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">New Rule</span>
              <span className="hidden sm:inline">Add New Rule</span>
            </motion.button>
          </>
        }
      />

      <AnimatePresence initial={false}>
        {actionError && (
          <motion.div
            key="action-error"
            role="alert"
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            transition={{ duration: 0.2, ease: IOS_EASE }}
            className="overflow-hidden"
          >
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
              <span>{actionError}</span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => setActionError(null)}
                className="shrink-0 underline"
              >
                Dismiss
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {toast && (
          <motion.div
            key="split-toast"
            role="status"
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            transition={{ duration: 0.2, ease: IOS_EASE }}
            className="overflow-hidden"
          >
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
              <span>{toast}</span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => setToast(null)}
                className="shrink-0 text-emerald-700 underline"
              >
                Dismiss
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Monthly Salary Baseline + Segmented Allocation Bar */}
      {/* Mobile: Edge-to-edge flush alignment matching the borderless table below */}
      <div className="ice-card -mx-3.5 mb-4 rounded-none border-x-0 px-3.5 py-3.5 sm:mx-0 sm:mb-6 sm:rounded-3xl sm:border sm:p-6">
        {/* Mobile compact 3-column single-row figures */}
        <div className="grid grid-cols-3 gap-2 sm:hidden">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-slate-500">Last Split</p>
            <p className="mt-0.5 truncate text-[13px] font-bold tracking-tight text-slate-900 tabular-nums">
              {formatKoboCompact(split.baseKobo)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-slate-500">Allocated</p>
            <p className="mt-0.5 truncate text-[13px] font-bold text-slate-900 tabular-nums">
              {formatKoboCompact(split.allocatedKobo)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-slate-500">Unallocated</p>
            <p className="mt-0.5 truncate text-[13px] font-bold text-emerald-600 tabular-nums">
              {formatKoboCompact(split.remainingKobo)}
            </p>
          </div>
        </div>

        {/* Tablet & Desktop figures */}
        <div className="hidden sm:flex sm:items-start sm:justify-between sm:gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">{split.baseLabel} In Last Split</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatKobo(split.baseKobo)}
            </p>
          </div>

          <div className="flex items-center gap-8">
            <div>
              <p className="text-xs text-slate-500">Allocated</p>
              <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                {formatKobo(split.allocatedKobo)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Left Unallocated</p>
              <p className="mt-1 text-lg font-bold text-emerald-600 tabular-nums">
                {formatKobo(split.remainingKobo)}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3.5 sm:mt-6">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] sm:mb-2 sm:text-xs">
            <span className="truncate text-slate-600">
              <span className="sm:hidden">Allocation: </span>
              <span className="hidden sm:inline">Allocation Progress: </span>
              <strong className="text-slate-900 tabular-nums">
                {allocPct}% of {split.baseLabel}
              </strong>
            </span>
            <span className="shrink-0 text-slate-500 tabular-nums">
              <span className="sm:hidden">{formatKoboCompact(split.remainingKobo)} left</span>
              <span className="hidden sm:inline">{formatKobo(split.remainingKobo)} unallocated</span>
            </span>
          </div>

          {/* Segmented Bar */}
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200/70 sm:h-5">
            {segments.map((item, idx) => {
              const widthPct =
                split.baseKobo > 0 ? Math.max(2, (item.allocated_kobo * 100) / split.baseKobo) : 0;
              return (
                <motion.div
                  key={item.rule_id}
                  initial={{ width: 0 }}
                  animate={{ width: `${widthPct}%` }}
                  transition={IOS_SPRING}
                  title={`${item.rule_name ?? 'Rule'}: ${formatKobo(item.allocated_kobo)}`}
                  className={`striped-progress h-full ${
                    SEGMENT_COLORS[idx % SEGMENT_COLORS.length]
                  }`}
                />
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-700 sm:mt-3 sm:gap-x-5 sm:gap-y-2 sm:text-xs">
            {segments.map((item, idx) => (
              <span key={item.rule_id} className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 shrink-0 rounded-full ${DOT_COLORS[idx % DOT_COLORS.length]}`} />
                <span className="max-w-[140px] truncate sm:max-w-none">{item.rule_name ?? 'Rule'}</span>
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />
              Spend Balance
            </span>
          </div>
        </div>
      </div>

      {/* All Salary Rules: Borderless edge-to-edge on Mobile, Card on Tablet/Desktop */}
      <div
        ref={menuContainerRef}
        className="pt-1 sm:rounded-3xl sm:border sm:border-[#E4E4E4] sm:bg-white sm:p-5 sm:shadow-card"
      >
        <div className="mb-3 flex flex-col gap-2.5 sm:mb-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-slate-900">All Salary Rules</h2>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">
            <div className="relative w-full sm:w-44">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search rules or destinations..."
                className="w-full rounded-xl border border-[#E4E4E4] bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#24A0ED] focus:outline-none sm:py-1.5"
              />
            </div>

            <div className="grid w-full grid-cols-3 rounded-xl border border-[#E4E4E4] bg-slate-50 p-0.5 text-xs sm:inline-flex sm:w-auto">
              {(['ALL', 'ACTIVE', 'PAUSED'] as const).map((st) => {
                const active = statusFilter === st;
                return (
                  <motion.button
                    key={st}
                    type="button"
                    whileTap={{ scale: 0.97, opacity: 0.78 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={() => setStatusFilter(st)}
                    className={`relative rounded-lg px-3 py-1.5 text-center font-medium capitalize sm:py-1 ${
                      active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="split-rules-status-pill"
                        transition={IOS_SPRING}
                        className="absolute inset-0 rounded-lg bg-white shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{st.toLowerCase()}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Empty State */}
        <AnimatePresence initial={false}>
          {filteredRules.length === 0 && (
            <motion.div
              key="rules-empty"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: IOS_EASE }}
              className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-12 text-center"
            >
              <p className="text-sm font-semibold text-slate-800">No split rules found</p>
              <p className="mt-1 text-xs text-slate-500">
                Add a priority split rule to automate allocations to your wallets and beneficiaries.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Edge-to-Edge Table (< 640px) — Approved Mobile Table Pattern */}
        {filteredRules.length > 0 && (
          <div className="sm:hidden">
            <div className="grid grid-cols-[28px_minmax(0,1fr)_80px_38px_32px] items-center border-b border-slate-100 py-2 text-[11px] font-medium text-slate-400">
              <div className="pr-1 text-left">#</div>
              <div className="px-1 text-left">Rule</div>
              <div className="px-1 text-left">Method</div>
              <div className="px-1 text-left">Stat</div>
              <div className="pl-1 text-right">
                <span className="sr-only">Action</span>
              </div>
            </div>

            <div>
              <AnimatePresence initial={false}>
                {filteredRules.map((rule) => {
                  const lastItem = lastSplit?.items.find((item) => item.rule_id === rule.id);
                  const isActive = rule.status === 'ACTIVE';
                  const isMenuOpen = openMenuId === rule.id;
                  const lastSplitMobile = !lastItem
                    ? '—'
                    : lastItem.status === 'success'
                      ? formatKoboCompact(lastItem.allocated_kobo)
                      : `${formatKoboCompact(lastItem.requested_kobo)} · ${lastItem.status}`;

                  return (
                    <motion.div
                      key={rule.id}
                      layout
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, x: -32, height: 0 }}
                      transition={{ duration: 0.24, ease: IOS_EASE }}
                      className={`relative ${isMenuOpen ? 'z-30 overflow-visible' : 'z-10 overflow-hidden'}`}
                    >
                      <div className="grid grid-cols-[28px_minmax(0,1fr)_80px_38px_32px] items-center border-b border-slate-100 py-2.5 text-xs transition-colors hover:bg-slate-50/70">
                        <div className="pr-1 font-semibold text-slate-500 tabular-nums">
                          #{rule.priority}
                        </div>

                        <div className="min-w-0 overflow-hidden px-1">
                          <p className="truncate text-[13px] font-semibold leading-snug text-slate-900">
                            {rule.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {getDestinationLabel(rule)}
                          </p>
                        </div>

                        <div className="min-w-0 overflow-hidden px-1 text-left tabular-nums">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {rule.ruleType === 'PERCENT_OF_SALARY'
                              ? `${rule.value}%`
                              : formatKoboCompact(rule.value)}
                          </p>
                          <p className="mt-0.5 truncate text-[10px] capitalize text-slate-400">
                            {lastSplitMobile}
                          </p>
                        </div>

                        <div className="px-1 text-left">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.92, opacity: 0.74 }}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            title={isActive ? 'Active — tap to pause' : 'Paused — tap to resume'}
                            aria-label={isActive ? `Pause ${rule.name}` : `Resume ${rule.name}`}
                            onClick={() => void run(toggleRuleStatus(rule.id))}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-200 ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              {isActive ? (
                                <motion.span
                                  key="active-icon"
                                  initial={{ opacity: 0, scale: 0.72 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.72 }}
                                  transition={IOS_SPRING}
                                  className="inline-flex"
                                >
                                  <Play className="h-3.5 w-3.5 fill-current" />
                                </motion.span>
                              ) : (
                                <motion.span
                                  key="paused-icon"
                                  initial={{ opacity: 0, scale: 0.72 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.72 }}
                                  transition={IOS_SPRING}
                                  className="inline-flex"
                                >
                                  <Pause className="h-3.5 w-3.5" />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </motion.button>
                        </div>

                        <div
                          data-rule-menu-root={rule.id}
                          className="relative pl-1 text-right"
                        >
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95, opacity: 0.74 }}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            aria-label={`Actions for ${rule.name}`}
                            aria-expanded={isMenuOpen}
                            onClick={() => setOpenMenuId((cur) => (cur === rule.id ? null : rule.id))}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </motion.button>

                          <AnimatePresence>
                            {isMenuOpen && (
                              <motion.div
                                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                                transition={{ duration: 0.18, ease: IOS_EASE }}
                                style={{ transformOrigin: 'top right', willChange: 'transform, opacity' }}
                                className="absolute right-0 top-9 z-40 w-40 rounded-xl border border-[#E4E4E4] bg-white p-1.5 text-left shadow-lg"
                              >
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.97, opacity: 0.76 }}
                                  transition={IOS_TAP_TRANSITION}
                                  style={{ willChange: 'transform, opacity' }}
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    void run(toggleRuleStatus(rule.id));
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  {isActive ? (
                                    <>
                                      <Pause className="h-3.5 w-3.5 text-slate-500" />
                                      Pause rule
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-3.5 w-3.5 text-emerald-600" />
                                      Resume rule
                                    </>
                                  )}
                                </motion.button>

                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.97, opacity: 0.76 }}
                                  transition={IOS_TAP_TRANSITION}
                                  style={{ willChange: 'transform, opacity' }}
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setEditingRule(rule);
                                    setRuleModalOpen(true);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  <Pencil className="h-3.5 w-3.5 text-slate-500" />
                                  Edit rule
                                </motion.button>

                                <div className="my-1 border-t border-slate-100" />

                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.97, opacity: 0.76 }}
                                  transition={IOS_TAP_TRANSITION}
                                  style={{ willChange: 'transform, opacity' }}
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    void run(deleteRule(rule.id));
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete rule
                                </motion.button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Tablet (7 cols, Date Created hidden) & Desktop (8 cols) Grid Table with graceful per-row slide-out */}
        {filteredRules.length > 0 && (
          <div className="hidden sm:block">
            <div className="grid grid-cols-[54px_minmax(0,1.4fr)_minmax(0,1.3fr)_82px_104px_74px_96px] items-center border-b border-slate-100 py-2.5 text-[11px] font-medium text-slate-400 lg:grid-cols-[62px_minmax(0,1.3fr)_minmax(0,1.2fr)_88px_138px_112px_78px_104px]">
              <div className="pr-2">Priority</div>
              <div className="px-2">Rule Name</div>
              <div className="px-2">Destination</div>
              <div className="px-2">Method</div>
              <div className="hidden px-2 lg:block">Date Created</div>
              <div className="px-2">Last Split</div>
              <div className="px-2">Status</div>
              <div className="pl-2 text-right">Action</div>
            </div>

            <div>
              <AnimatePresence initial={false}>
                {filteredRules.map((rule) => {
                  const lastItem = lastSplit?.items.find((item) => item.rule_id === rule.id);
                  const isActive = rule.status === 'ACTIVE';

                  return (
                    <motion.div
                      key={rule.id}
                      layout
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, x: -32, height: 0 }}
                      transition={{ duration: 0.24, ease: IOS_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-[54px_minmax(0,1.4fr)_minmax(0,1.3fr)_82px_104px_74px_96px] items-center border-b border-slate-100 py-3.5 text-xs transition-colors hover:bg-slate-50/80 lg:grid-cols-[62px_minmax(0,1.3fr)_minmax(0,1.2fr)_88px_138px_112px_78px_104px]">
                        <div className="pr-2 font-semibold text-slate-500 tabular-nums">
                          #{rule.priority}
                        </div>
                        <div className="truncate px-2 font-medium text-slate-900">{rule.name}</div>
                        <div className="truncate px-2 text-slate-700">{getDestinationLabel(rule)}</div>
                        <div className="truncate px-2 font-medium text-slate-800 tabular-nums">
                          {rule.ruleType === 'PERCENT_OF_SALARY'
                            ? `${rule.value}%`
                            : formatKobo(rule.value)}
                        </div>
                        <div className="hidden truncate px-2 text-slate-500 lg:block">
                          {formatDateTimeBadge(rule.createdAt)}
                        </div>
                        <div className="truncate px-2 text-slate-700 tabular-nums">
                          {!lastItem ? (
                            '—'
                          ) : lastItem.status === 'success' ? (
                            formatKobo(lastItem.allocated_kobo)
                          ) : (
                            <span className="capitalize">
                              {formatKobo(lastItem.requested_kobo)} · {lastItem.status}
                            </span>
                          )}
                        </div>
                        <div className="px-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors duration-200 ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isActive ? 'Active' : 'Paused'}
                          </span>
                        </div>
                        <div className="flex items-center justify-end gap-1 pl-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94, opacity: 0.74 }}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            title={isActive ? 'Pause rule' : 'Resume rule'}
                            onClick={() => void run(toggleRuleStatus(rule.id))}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              {isActive ? (
                                <motion.span
                                  key="desktop-pause"
                                  initial={{ opacity: 0, scale: 0.75 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.75 }}
                                  transition={IOS_SPRING}
                                  className="inline-flex"
                                >
                                  <Pause className="h-3.5 w-3.5" />
                                </motion.span>
                              ) : (
                                <motion.span
                                  key="desktop-play"
                                  initial={{ opacity: 0, scale: 0.75 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.75 }}
                                  transition={IOS_SPRING}
                                  className="inline-flex"
                                >
                                  <Play className="h-3.5 w-3.5" />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </motion.button>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94, opacity: 0.74 }}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            title="Edit rule"
                            onClick={() => {
                              setEditingRule(rule);
                              setRuleModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </motion.button>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94, opacity: 0.74 }}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            title="Delete rule"
                            onClick={() => void run(deleteRule(rule.id))}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>

      <SplitRuleModal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        editingRule={editingRule}
      />
      <RunSplitModal
        open={runSplitOpen}
        onClose={() => setRunSplitOpen(false)}
        onExecuted={showToast}
      />
    </motion.main>
  );
};
