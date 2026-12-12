import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Loader2, RotateCw } from 'lucide-react';
import { adminSimulatedPayIns } from '../api/adminSimulatedPayIns';
import type { SimulatedCustomer, SimulatedCustomerDetail, SimulatedPayIn } from '../api/adminSimulatedPayIns';
import { customerError } from '../api/customer';
import { PageHeader } from '../components/layout/PageHeader';
import { useAppState } from '../context/AppStateContext';
import { formatKobo } from '../lib/money';

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring', stiffness: 500, damping: 35 } as const;

const NUMBER_INPUT_NO_SPINNERS =
  '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none';

const AMOUNT_PRESETS = [
  { label: '₦50,000', kobo: '5000000' },
  { label: '₦250,000', kobo: '25000000' },
  { label: '₦850,000', kobo: '85000000' },
] as const;

const DELAY_PRESETS = [
  { label: 'Now', val: '0' },
  { label: '15s', val: '15' },
  { label: '60s', val: '60' },
] as const;

type SemanticTone = 'emerald' | 'amber' | 'rose' | 'slate';

function pillClasses(tone: SemanticTone): string {
  if (tone === 'emerald') return 'bg-emerald-50 text-emerald-700';
  if (tone === 'amber') return 'bg-amber-50 text-amber-700';
  if (tone === 'rose') return 'bg-rose-50 text-rose-700';
  return 'bg-slate-100 text-slate-600';
}

function formatResultDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  const timePart = d
    .toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
    .replace(' ', '');
  return `${datePart} · ${timePart}`;
}

function splitStatusInfo(
  status: SimulatedPayIn['split_status']
): { label: string; text: string; tone: SemanticTone } | null {
  switch (status) {
    case 'queued':
      return { label: 'Queued', text: 'Split job queued.', tone: 'amber' };
    case 'processing':
    case 'pending':
      return { label: 'Processing', text: 'Split processing is underway.', tone: 'amber' };
    case 'successful':
      return { label: 'Completed', text: 'Split completed successfully.', tone: 'emerald' };
    case 'partially_completed':
      return { label: 'Partial', text: 'Split partially completed.', tone: 'amber' };
    case 'failed':
      return { label: 'Failed', text: 'Split execution failed.', tone: 'rose' };
    case 'not_executed':
      return {
        label: 'Not executed',
        text: 'No split execution was committed; check eligibility and active rules.',
        tone: 'slate',
      };
    default:
      return null;
  }
}

function formatRuleFixedKobo(value: string): string {
  try {
    const kobo = BigInt(value);
    const whole = kobo / 100n;
    const frac = kobo % 100n;
    if (frac === 0n) return `₦${whole.toLocaleString('en-NG')}`;
    return `₦${whole.toLocaleString('en-NG')}.${frac.toString().padStart(2, '0')}`;
  } catch {
    return `${value} kobo`;
  }
}

export function AdminSimulatedPayInsPage() {
  const { state } = useAppState();
  const [customers, setCustomers] = useState<SimulatedCustomer[] | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [customerId, setCustomerId] = useState('');
  const [detailsReloadTick, setDetailsReloadTick] = useState(0);
  const [details, setDetails] = useState<SimulatedCustomerDetail | null>(null);
  const [amount, setAmount] = useState('');
  const [delay, setDelay] = useState('0');
  const [reference, setReference] = useState('');
  const [result, setResult] = useState<SimulatedPayIn | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'submit' | 'status' | 'replay' | null>(null);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState<'customerId' | 'reference' | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const customerLabelId = useId();
  const customerListboxId = useId();

  const busy = busyAction !== null;

  useEffect(() => {
    const request = new AbortController();
    setPageError(null);
    void adminSimulatedPayIns
      .customers(request.signal)
      .then((list) => {
        if (!request.signal.aborted) setCustomers(list);
      })
      .catch((error) => {
        if (!request.signal.aborted) {
          setPageError(customerError(error, 'Could not load eligible customers.'));
        }
      });
    return () => request.abort();
  }, [reloadTick]);

  useEffect(() => {
    if (!customerId) return;
    const request = new AbortController();
    setDetailsError(null);
    void adminSimulatedPayIns
      .customer(customerId, request.signal)
      .then((data) => {
        if (!request.signal.aborted) setDetails(data);
      })
      .catch((error) => {
        if (!request.signal.aborted) {
          setDetailsError(customerError(error, 'Could not load the selected customer.'));
        }
      });
    return () => request.abort();
  }, [customerId, detailsReloadTick]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [dropdownOpen]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const selectedCustomer = useMemo(
    () => customers?.find((c) => c.id === customerId) ?? null,
    [customers, customerId]
  );

  const filteredCustomers = useMemo(() => {
    if (!customers) return [];
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      `${c.first_name} ${c.last_name} ${c.email_masked} ${c.account_number_masked} ${c.id}`
        .toLowerCase()
        .includes(q)
    );
  }, [customers, customerSearch]);

  const parsedAmountKobo = Number(amount);
  const amountNairaPreview =
    amount.trim() && Number.isSafeInteger(parsedAmountKobo) && parsedAmountKobo > 0
      ? formatKobo(parsedAmountKobo)
      : '';

  function copyValue(key: 'customerId' | 'reference', value: string) {
    void navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  }

  async function run(kind: 'submit' | 'status' | 'replay', action: () => Promise<SimulatedPayIn>) {
    setBusyAction(kind);
    setOperationError(null);
    try {
      const response = await action();
      setResult(response);
      setReference(response.reference);
    } catch (error) {
      setOperationError(customerError(error, 'Could not complete the test pay-in request.'));
    } finally {
      setBusyAction(null);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = { customer_id: customerId, amount_kobo: Number(amount), delay_seconds: Number(delay) };
    if (
      !Number.isSafeInteger(input.amount_kobo) ||
      input.amount_kobo < 1 ||
      !Number.isInteger(input.delay_seconds) ||
      input.delay_seconds < 0 ||
      input.delay_seconds > 3600
    ) {
      setOperationError('Enter a positive whole number of kobo and a delay from 0 to 3600 seconds.');
      return;
    }
    const storageKey = 'paysplit:simulated-pay-in:' + JSON.stringify([state.user.id, input]);
    void run('submit', async () => {
      const key = sessionStorage.getItem(storageKey) ?? crypto.randomUUID();
      sessionStorage.setItem(storageKey, key);
      const response = await adminSimulatedPayIns.submit(input, key);
      if (sessionStorage.getItem(storageKey) === key) sessionStorage.removeItem(storageKey);
      return response;
    });
  }

  function checkStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reference.trim()) void run('status', () => adminSimulatedPayIns.status(reference.trim()));
  }

  const pageViewKey = pageError ? 'error' : customers === null ? 'loading' : 'ready';
  const detailsLoading = Boolean(customerId) && details?.id !== customerId && !detailsError;
  const resultTone: SemanticTone = result
    ? result.status === 'credited'
      ? 'emerald'
      : result.status === 'scheduled'
        ? 'amber'
        : 'rose'
    : 'slate';
  const resultTitle = result
    ? result.status === 'credited'
      ? 'Test credit posted'
      : result.status === 'scheduled'
        ? 'Test credit scheduled'
        : 'Test credit failed'
    : '';
  const splitInfo = result ? splitStatusInfo(result.split_status) : null;

  return (
    <main className="mx-auto max-w-[1320px] px-3.5 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Test salary pay-ins"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Test pay-ins' }]}
      />

      <p className="mb-3.5 text-xs text-slate-500 sm:mb-5 sm:text-[13px]">
        Send a test credit to a customer’s salary account. No real money is received.
      </p>

      <AnimatePresence mode="wait" initial={false}>
        {pageViewKey === 'error' && (
          <motion.div
            key="page-error"
            role="alert"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-[13px] text-rose-700 sm:text-sm"
          >
            <span>{pageError}</span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.74 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => {
                setCustomers(null);
                setReloadTick((t) => t + 1);
              }}
              className="shrink-0 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
            >
              Retry
            </motion.button>
          </motion.div>
        )}

        {pageViewKey === 'loading' && (
          <motion.div
            key="page-loading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:gap-5 lg:gap-6"
          >
            <p role="status" className="sr-only">
              Loading eligible customers…
            </p>
            <div className="animate-pulse space-y-4 rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5">
              <div className="h-5 w-40 rounded-md bg-slate-200/80" />
              <div className="space-y-2">
                <div className="h-3 w-20 rounded bg-slate-100" />
                <div className="h-11 w-full rounded-xl bg-slate-100" />
              </div>
              <div className="h-28 w-full rounded-xl bg-[#F4F9FF]" />
              <div className="space-y-2">
                <div className="h-3 w-32 rounded bg-slate-100" />
                <div className="h-11 w-full rounded-xl bg-slate-100" />
              </div>
              <div className="h-11 w-full rounded-xl bg-slate-200/70" />
            </div>
            <div className="animate-pulse space-y-4 rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5">
              <div className="h-5 w-32 rounded-md bg-slate-200/80" />
              <div className="flex gap-2">
                <div className="h-11 flex-1 rounded-xl bg-slate-100" />
                <div className="h-11 w-24 rounded-xl bg-slate-200/70" />
              </div>
              <div className="h-44 w-full rounded-xl bg-slate-50" />
            </div>
          </motion.div>
        )}

        {pageViewKey === 'ready' && customers && (
          <motion.div
            key="page-ready"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: IOS_EASE }}
            className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:gap-5 lg:gap-6"
          >
            {/* Left Card: Submit a test credit */}
            <form
              onSubmit={submit}
              className="space-y-4 rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-slate-900">Submit a test credit</h2>
                <span className="text-[11px] font-medium text-slate-400">Idempotent</span>
              </div>

              {/* Searchable Customer Selector */}
              <div className="space-y-1.5">
                <span id={customerLabelId} className="block text-xs font-medium text-slate-600">
                  Customer
                </span>
                <div ref={dropdownRef} className="relative">
                  <motion.button
                    type="button"
                    aria-labelledby={customerLabelId}
                    aria-haspopup="listbox"
                    aria-expanded={dropdownOpen}
                    aria-controls={customerListboxId}
                    disabled={busy || customers.length === 0}
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-[13px] font-medium text-slate-900 transition-colors hover:border-slate-300 disabled:opacity-50 sm:px-3 sm:py-2.5 sm:text-xs ${
                      selectedCustomer
                        ? 'border-[#24A0ED]/60 bg-[#F4F9FF]/40'
                        : 'border-[#E4E4E4] bg-white'
                    }`}
                  >
                    <span className="truncate">
                      {customers.length === 0
                        ? 'No eligible test accounts'
                        : selectedCustomer
                          ? `${selectedCustomer.first_name} ${selectedCustomer.last_name} · ••••${selectedCustomer.account_number_masked.slice(-4)}`
                          : 'Select a customer'}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        dropdownOpen ? 'rotate-180 text-[#24A0ED]' : 'text-slate-400'
                      }`}
                    />
                  </motion.button>

                  <AnimatePresence>
                    {dropdownOpen && (
                      <motion.div
                        id={customerListboxId}
                        role="listbox"
                        aria-labelledby={customerLabelId}
                        initial={{ opacity: 0, y: -6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.97 }}
                        transition={{ duration: 0.18, ease: IOS_EASE }}
                        style={{ willChange: 'transform, opacity' }}
                        className="absolute left-0 right-0 top-full z-30 mt-1.5 origin-top rounded-xl border border-[#E4E4E4] bg-white p-1.5 shadow-lg"
                      >
                        <div className="mb-1.5 px-1">
                          <input
                            type="text"
                            value={customerSearch}
                            onChange={(e) => setCustomerSearch(e.target.value)}
                            placeholder="Search name, email, or account…"
                            className="w-full rounded-lg border border-[#E4E4E4] bg-[#FBFDFF] px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#24A0ED] focus:outline-none"
                          />
                        </div>
                        <div className="max-h-52 space-y-0.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                          {filteredCustomers.length === 0 ? (
                            <p className="px-3 py-4 text-center text-xs text-slate-400">
                              No matching test accounts.
                            </p>
                          ) : (
                            filteredCustomers.map((customer) => {
                              const isSelected = customer.id === customerId;
                              return (
                                <motion.button
                                  key={customer.id}
                                  type="button"
                                  role="option"
                                  aria-selected={isSelected}
                                  whileTap={{ scale: 0.97, opacity: 0.76 }}
                                  transition={IOS_TAP_TRANSITION}
                                  style={{ willChange: 'transform, opacity' }}
                                  onClick={() => {
                                    if (customer.id !== customerId) {
                                      setDetails(null);
                                      setDetailsError(null);
                                      setCustomerId(customer.id);
                                    }
                                    setDropdownOpen(false);
                                    setCustomerSearch('');
                                  }}
                                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                                    isSelected
                                      ? 'bg-[#F4F9FF] text-[#24A0ED]'
                                      : 'text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  <div className="min-w-0 flex-1">
                                    <p
                                      className={`truncate text-xs ${
                                        isSelected ? 'font-semibold text-[#24A0ED]' : 'font-medium text-slate-900'
                                      }`}
                                    >
                                      {customer.first_name} {customer.last_name}{' '}
                                      <span className="font-normal text-slate-400">
                                        · {customer.account_number_masked.slice(-4)}
                                      </span>
                                    </p>
                                    <p className="truncate text-[11px] text-slate-500">
                                      {customer.email_masked} · ID {customer.id.slice(0, 8)}
                                    </p>
                                  </div>
                                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#24A0ED]" />}
                                </motion.button>
                              );
                            })
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {customers.length === 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-800">
                    No eligible test accounts.
                  </div>
                )}
              </div>

              {/* Isolated Customer Details Slot */}
              <AnimatePresence mode="wait" initial={false}>
                {detailsError && (
                  <motion.div
                    key="details-error"
                    role="alert"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: IOS_EASE }}
                    className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
                  >
                    <span>{detailsError}</span>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97, opacity: 0.74 }}
                      transition={IOS_TAP_TRANSITION}
                      style={{ willChange: 'transform, opacity' }}
                      onClick={() => setDetailsReloadTick((t) => t + 1)}
                      className="shrink-0 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Retry
                    </motion.button>
                  </motion.div>
                )}

                {detailsLoading && (
                  <motion.div
                    key="details-loading"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: IOS_EASE }}
                    className="animate-pulse space-y-3 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] p-3.5"
                  >
                    <div className="space-y-1.5">
                      <div className="h-3 w-20 rounded bg-slate-200/80" />
                      <div className="h-4 w-48 rounded bg-slate-200/70" />
                      <div className="h-3 w-36 rounded bg-slate-100" />
                    </div>
                    <div className="h-12 w-full rounded-lg bg-white/80" />
                  </motion.div>
                )}

                {details && details.id === customerId && (
                  <motion.div
                    key={details.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: IOS_EASE }}
                    className="space-y-3 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] p-3.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Test account
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-slate-900">
                        {details.bank_name ?? 'Test Bank'} ·{' '}
                        <span className="tabular-nums">{details.account_number_masked}</span>
                      </p>
                      {details.account_name && (
                        <p className="truncate text-[11px] text-slate-600">{details.account_name}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#E5EEF7] pt-2.5">
                      <div className="min-w-0">
                        <p className="text-[10px] text-slate-400">Customer ID</p>
                        <p className="truncate font-mono text-[11px] text-slate-600">{details.id}</p>
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97, opacity: 0.74 }}
                        transition={IOS_TAP_TRANSITION}
                        style={{ willChange: 'transform, opacity' }}
                        onClick={() => copyValue('customerId', details.id)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg border bg-white px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          copiedKey === 'customerId'
                            ? 'border-emerald-200 text-emerald-600'
                            : 'border-[#E5EEF7] text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {copiedKey === 'customerId' ? 'Copied' : 'Copy'}
                      </motion.button>
                    </div>

                    <div className="space-y-1.5 border-t border-[#E5EEF7] pt-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Active split rules
                        </p>
                        <span className="tabular-nums text-[11px] font-medium text-slate-500">
                          {details.rules.length} active
                        </span>
                      </div>
                      {details.rules.length > 0 ? (
                        <ul className="divide-y divide-[#E5EEF7]/80 rounded-lg border border-[#E5EEF7] bg-white px-2.5">
                          {details.rules.map((rule) => (
                            <li key={rule.id} className="flex items-center justify-between gap-2 py-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="inline-flex h-4 min-w-[18px] items-center justify-center rounded bg-[#F4F9FF] px-1 tabular-nums text-[10px] font-semibold text-[#24A0ED]">
                                    #{rule.priority}
                                  </span>
                                  <span className="truncate font-medium text-slate-800">{rule.name}</span>
                                </div>
                                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                  {rule.destination_name} ({rule.destination_type})
                                </p>
                              </div>
                              <span className="shrink-0 font-semibold tabular-nums text-slate-800">
                                {rule.method === 'fixed'
                                  ? formatRuleFixedKobo(rule.value)
                                  : `${Number(rule.value) / 100}%`}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="rounded-lg border border-dashed border-[#D7E2EE] bg-white/70 px-3 py-2 text-[11px] text-slate-500">
                          No active split rules.
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Amount (NGN kobo) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="sim-amount-input" className="text-xs font-medium text-slate-600">
                    Amount (NGN kobo)
                  </label>
                  <span className="tabular-nums text-xs font-semibold text-[#24A0ED]">
                    {amountNairaPreview ? `= ${amountNairaPreview}` : ''}
                  </span>
                </div>
                <input
                  id="sim-amount-input"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={amount}
                  required
                  disabled={busy}
                  placeholder="e.g. 85000000"
                  onChange={(event) => setAmount(event.target.value)}
                  className={`w-full rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-3 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#24A0ED] focus:outline-none disabled:opacity-50 sm:px-3 sm:py-2.5 ${NUMBER_INPUT_NO_SPINNERS}`}
                />
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  {AMOUNT_PRESETS.map((preset) => {
                    const active = amount === preset.kobo;
                    return (
                      <motion.button
                        key={preset.kobo}
                        type="button"
                        disabled={busy}
                        whileTap={{ scale: 0.97, opacity: 0.74 }}
                        transition={IOS_TAP_TRANSITION}
                        style={{ willChange: 'transform, opacity' }}
                        onClick={() => {
                          setAmount(preset.kobo);
                          setOperationError(null);
                        }}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold tabular-nums transition-colors disabled:opacity-50 ${
                          active
                            ? 'border-[#24A0ED] bg-[#F4F9FF] text-[#24A0ED]'
                            : 'border-[#E4E4E4] bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {preset.label}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Delay (seconds) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="sim-delay-input" className="text-xs font-medium text-slate-600">
                    Delay (seconds)
                  </label>
                  <span className="text-[11px] text-slate-400">0 – 3600s</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="sim-delay-input"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="3600"
                    step="1"
                    value={delay}
                    required
                    disabled={busy}
                    onChange={(event) => setDelay(event.target.value)}
                    className={`min-w-0 flex-1 rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-3 text-sm tabular-nums text-slate-900 focus:border-[#24A0ED] focus:outline-none disabled:opacity-50 sm:px-3 sm:py-2.5 ${NUMBER_INPUT_NO_SPINNERS}`}
                  />
                  <div className="flex shrink-0 items-center gap-1">
                    {DELAY_PRESETS.map((preset) => {
                      const active = delay === preset.val;
                      return (
                        <motion.button
                          key={preset.val}
                          type="button"
                          disabled={busy}
                          whileTap={{ scale: 0.97, opacity: 0.74 }}
                          transition={IOS_TAP_TRANSITION}
                          style={{ willChange: 'transform, opacity' }}
                          onClick={() => setDelay(preset.val)}
                          className={`rounded-lg border px-2.5 py-2.5 text-[11px] font-semibold tabular-nums transition-colors disabled:opacity-50 sm:py-2 ${
                            active
                              ? 'border-[#24A0ED] bg-[#F4F9FF] text-[#24A0ED]'
                              : 'border-[#E4E4E4] bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {preset.label}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={busy || details?.id !== customerId}
                whileTap={{ scale: 0.97, opacity: 0.78 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1B8CD4] disabled:opacity-50 sm:py-2.5 sm:text-xs"
              >
                {busyAction === 'submit' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Submitting…</span>
                  </>
                ) : (
                  <span>Submit test pay-in</span>
                )}
              </motion.button>
            </form>

            {/* Right Card: Pay-in status */}
            <section className="space-y-4 rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5">
              <h2 className="text-[15px] font-semibold text-slate-900">Pay-in status</h2>

              <form className="space-y-1.5" onSubmit={checkStatus}>
                <label htmlFor="sim-reference-input" className="block text-xs font-medium text-slate-600">
                  Reference
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="sim-reference-input"
                    value={reference}
                    disabled={busy}
                    required
                    placeholder="SIM_PAYIN_…"
                    onChange={(event) => setReference(event.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-[#E4E4E4] bg-white px-3 py-2.5 font-mono text-[12px] text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:border-[#24A0ED] focus:outline-none disabled:opacity-50 sm:py-2 sm:text-xs"
                  />
                  <motion.button
                    type="submit"
                    disabled={busy || !reference.trim()}
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E4E4E4] bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:py-2"
                  >
                    {busyAction === 'status' && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#24A0ED]" />}
                    <span>Check status</span>
                  </motion.button>
                </div>
              </form>

              {/* Isolated Pay-in Result Slot */}
              <AnimatePresence mode="wait" initial={false}>
                {result ? (
                  <motion.div
                    key={`${result.reference}-${result.status}-${result.split_status ?? 'none'}-${result.duplicate ? 'dup' : 'orig'}`}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: IOS_EASE }}
                    className="space-y-3 rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] p-3.5 text-xs"
                  >
                    <div role="status" className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-slate-900">{resultTitle}</p>
                          <p className="mt-2 text-[20px] font-bold leading-tight tabular-nums text-slate-900">
                            {formatKobo(result.amount_kobo)}
                          </p>
                          <p className="mt-1 tabular-nums text-[11px] text-slate-500">
                            {result.amount_kobo.toLocaleString()} kobo · Account {result.account_number_masked}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${pillClasses(resultTone)}`}
                          >
                            {result.status.charAt(0).toUpperCase() + result.status.slice(1)}
                          </span>
                          {result.duplicate && (
                            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              Duplicate
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="divide-y divide-[#E5EEF7] rounded-lg border border-[#E5EEF7] bg-white px-3">
                        <div className="flex items-center justify-between gap-2 py-2">
                          <span className="shrink-0 text-[11px] text-slate-400">Reference</span>
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate font-mono text-[11px] text-slate-700">
                              {result.reference}
                            </span>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.97, opacity: 0.74 }}
                              transition={IOS_TAP_TRANSITION}
                              style={{ willChange: 'transform, opacity' }}
                              onClick={() => copyValue('reference', result.reference)}
                              className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                                copiedKey === 'reference'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                                  : 'border-[#E5EEF7] bg-[#F8FBFF] text-[#24A0ED]'
                              }`}
                            >
                              {copiedKey === 'reference' ? 'Copied' : 'Copy'}
                            </motion.button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 py-2">
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {result.credited_at ? 'Credited' : 'Scheduled'}
                          </span>
                          <span className="tabular-nums text-[11px] font-medium text-slate-700">
                            {formatResultDateTime(result.credited_at ?? result.scheduled_at)}
                          </span>
                        </div>

                        {splitInfo && (
                          <div className="space-y-1 py-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] text-slate-400">Split execution</span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${pillClasses(splitInfo.tone)}`}
                              >
                                {splitInfo.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600">{splitInfo.text}</p>
                          </div>
                        )}

                        {result.duplicate && (
                          <div className="py-2 text-[11px] font-medium text-slate-600">
                            Duplicate acknowledged.
                          </div>
                        )}

                        {result.failure_code && (
                          <div className="py-2 text-[11px] font-medium text-rose-700">
                            {result.failure_code === 'SIMULATOR_CUSTOMER_INELIGIBLE'
                              ? 'The customer is no longer eligible.'
                              : 'Delivery failed after retrying.'}
                          </div>
                        )}
                      </div>
                    </div>

                    {result.status === 'credited' && (
                      <motion.button
                        type="button"
                        disabled={busy}
                        whileTap={{ scale: 0.97, opacity: 0.76 }}
                        transition={IOS_TAP_TRANSITION}
                        style={{ willChange: 'transform, opacity' }}
                        onClick={() =>
                          void run('replay', () => adminSimulatedPayIns.replay(result.reference))
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#24A0ED] bg-white py-2.5 text-xs font-semibold text-[#24A0ED] transition-colors hover:bg-[#F4F9FF] disabled:opacity-50 sm:py-2"
                      >
                        <RotateCw
                          className={`h-3.5 w-3.5 ${busyAction === 'replay' ? 'animate-spin' : ''}`}
                        />
                        <span>{busyAction === 'replay' ? 'Replaying…' : 'Replay event'}</span>
                      </motion.button>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="result-empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease: IOS_EASE }}
                    className="rounded-xl border border-dashed border-[#D7E2EE] bg-[#F8FBFF]/60 px-4 py-8 text-center"
                  >
                    <p className="text-xs font-medium text-slate-600">No pay-in inspected yet</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Submit a test credit or check an existing reference above.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>

            {/* Isolated Operation Error Banner */}
            <AnimatePresence initial={false}>
              {operationError && (
                <motion.div
                  key="operation-error"
                  role="alert"
                  initial={{ opacity: 0, height: 0, y: -4 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                  className="overflow-hidden md:col-span-2"
                >
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700 sm:px-4">
                    <span>{operationError}</span>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97, opacity: 0.74 }}
                      transition={IOS_TAP_TRANSITION}
                      style={{ willChange: 'transform, opacity' }}
                      onClick={() => setOperationError(null)}
                      className="shrink-0 font-semibold text-rose-700 hover:underline"
                    >
                      Dismiss
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
