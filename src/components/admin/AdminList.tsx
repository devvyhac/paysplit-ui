import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { statusLabel } from '../../lib/adminLabels';
import type { useCursorList } from '../../lib/useCursorList';

/** Parts shared by the admin list screens. */

const IOS_EASE = [0.22, 1, 0.36, 1] as const;
const IOS_TAP_TRANSITION = { type: 'spring', stiffness: 500, damping: 35 } as const;

export const control = 'ml-2 rounded-lg border border-[#E4E4E4] bg-white px-3 py-2 text-xs text-slate-800';
export const button =
  'rounded-xl border border-[#E4E4E4] bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';

export interface ListHeading {
  label: string;
  className?: string;
}

export function Filter(props: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  layout?: 'inline' | 'stacked';
  alignMenu?: 'left' | 'right';
  className?: string;
}) {
  const { label, value, options, onChange, layout = 'inline', alignMenu = 'left', className = '' } = props;
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const listboxId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  const isStacked = layout === 'stacked';
  const display = value ? statusLabel(value) : 'All';
  const hasValue = Boolean(value);

  return (
    <div
      ref={rootRef}
      className={`relative ${
        isStacked ? 'flex min-w-0 flex-col gap-1' : 'inline-flex items-center gap-2'
      } ${className}`}
    >
      <span
        id={labelId}
        className={
          isStacked
            ? 'text-[11px] font-medium text-slate-500'
            : 'whitespace-nowrap text-xs font-medium text-slate-600'
        }
      >
        {label}
      </span>
      <div className={`relative ${isStacked ? 'w-full' : 'w-40'}`}>
        <motion.button
          type="button"
          aria-labelledby={labelId}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          whileTap={{ scale: 0.97, opacity: 0.76 }}
          transition={IOS_TAP_TRANSITION}
          style={{ willChange: 'transform, opacity' }}
          onClick={() => setOpen((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border font-medium transition-colors hover:border-slate-300 ${
            hasValue
              ? 'border-[#24A0ED]/60 bg-[#F4F9FF]/60 text-slate-900'
              : 'border-[#E4E4E4] bg-white text-slate-800'
          } ${isStacked ? 'px-3 py-2.5 text-[13px] sm:py-2 sm:text-xs' : 'px-3 py-2 text-xs'}`}
        >
          <span className="truncate">{display}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
              open ? 'rotate-180 text-[#24A0ED]' : 'text-slate-400'
            }`}
          />
        </motion.button>

        <AnimatePresence>
          {open && (
            <motion.div
              id={listboxId}
              role="listbox"
              aria-labelledby={labelId}
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.18, ease: IOS_EASE }}
              style={{ willChange: 'transform, opacity' }}
              className={`absolute top-full z-30 mt-1.5 max-h-56 w-full min-w-[180px] origin-top overflow-y-auto rounded-xl border border-[#E4E4E4] bg-white p-1 shadow-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                alignMenu === 'right' ? 'right-0' : 'left-0'
              }`}
            >
              <motion.button
                type="button"
                role="option"
                aria-selected={!value}
                whileTap={{ scale: 0.97, opacity: 0.76 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                  !value ? 'bg-[#F4F9FF] font-semibold text-[#24A0ED]' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">All</span>
                {!value && <Check className="h-3.5 w-3.5 shrink-0 text-[#24A0ED]" />}
              </motion.button>

              {options.map((option) => {
                const selected = value === option;
                return (
                  <motion.button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    whileTap={{ scale: 0.97, opacity: 0.76 }}
                    transition={IOS_TAP_TRANSITION}
                    style={{ willChange: 'transform, opacity' }}
                    onClick={() => {
                      onChange(option);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      selected
                        ? 'bg-[#F4F9FF] font-semibold text-[#24A0ED]'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{statusLabel(option)}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#24A0ED]" />}
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** A responsive table/list card with loading, empty, error and "Load more" states. */
export function ListCard<T>(props: {
  list: ReturnType<typeof useCursorList<T>>;
  headings: (string | ListHeading)[];
  row: (item: T) => ReactNode;
  mobileItem?: (item: T) => ReactNode;
  emptyText: string;
  emptyHint?: string;
  emptyAction?: ReactNode;
  emptyIcon?: ReactNode;
  loadingText: string;
  tableMinWidthClass?: string;
}) {
  const { items, loading, error, hasMore, loadMore, retry } = props.list;
  const hasItems = Boolean(items?.length);
  const isInitialLoading = loading && !hasItems;
  const isEmpty = items?.length === 0 && !loading && !error;
  const minWidthClass = props.tableMinWidthClass ?? 'min-w-[860px]';

  const normalizedHeadings: ListHeading[] = props.headings.map((h) =>
    typeof h === 'string' ? { label: h } : h
  );

  const errorBanner = (
    <AnimatePresence initial={false}>
      {error && (
        <motion.div
          key="admin-list-error"
          role="alert"
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0, y: -4 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          className="overflow-hidden"
        >
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-700 sm:px-4 sm:text-sm">
            <span>{error}</span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.74 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={retry}
              className="shrink-0 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
            >
              Retry
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const loadMoreButton = hasMore && !error && (
    <motion.button
      type="button"
      disabled={loading}
      whileTap={{ scale: 0.97, opacity: 0.76 }}
      transition={IOS_TAP_TRANSITION}
      style={{ willChange: 'transform, opacity' }}
      onClick={loadMore}
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#E4E4E4] bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-card transition-colors hover:bg-slate-50 disabled:opacity-60 sm:inline-flex sm:w-auto sm:py-2 sm:font-medium sm:shadow-none"
    >
      {loading ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#24A0ED]" />
          <span>Loading…</span>
        </>
      ) : (
        'Load more'
      )}
    </motion.button>
  );

  const stateKey = isInitialLoading
    ? 'loading'
    : isEmpty
      ? 'empty'
      : hasItems
        ? 'populated'
        : 'error-only';

  return (
    <AnimatePresence mode="wait" initial={false}>
      {stateKey === 'loading' && (
        <motion.div
          key="loading"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5"
        >
          <p role="status" className="sr-only">
            {props.loadingText}
          </p>
          <div className="animate-pulse space-y-3.5">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 last:border-b-0 last:pb-0"
              >
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-36 rounded-md bg-slate-200/80" />
                  <div className="h-3 w-48 max-w-full rounded-md bg-slate-100" />
                  <div className="h-3 w-28 rounded-md bg-slate-100" />
                </div>
                <div className="h-5 w-20 shrink-0 rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {stateKey === 'empty' && (
        <motion.div
          key="empty"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          className="rounded-2xl border border-[#E4E4E4] bg-white px-4 py-10 text-center shadow-card sm:px-6"
        >
          {props.emptyIcon && (
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4F9FF] text-[#24A0ED]">
              {props.emptyIcon}
            </div>
          )}
          <p className="text-sm font-medium text-slate-800">{props.emptyText}</p>
          {props.emptyHint && <p className="mt-1 text-xs text-slate-500">{props.emptyHint}</p>}
          {props.emptyAction && <div className="mt-4">{props.emptyAction}</div>}
        </motion.div>
      )}

      {stateKey === 'error-only' && (
        <motion.div
          key="error-only"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          className="rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5"
        >
          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-700 sm:px-4 sm:text-sm"
            >
              <span>{error}</span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={retry}
                className="shrink-0 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
              >
                Retry
              </motion.button>
            </div>
          )}
        </motion.div>
      )}

      {stateKey === 'populated' && items && (
        <motion.div
          key="populated"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
        >
          {props.mobileItem && (
            <div className="sm:hidden">
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-[#E4E4E4] bg-white shadow-card">
                {items.map(props.mobileItem)}
              </div>
              {errorBanner}
              {loadMoreButton}
            </div>
          )}

          <div
            className={`${
              props.mobileItem ? 'hidden sm:block' : 'block'
            } rounded-2xl border border-[#E4E4E4] bg-white p-4 shadow-card sm:p-5`}
          >
            <div className="overflow-x-auto">
              <table className={`w-full ${minWidthClass} text-left text-xs text-slate-700`}>
                <thead className="text-slate-500">
                  <tr>
                    {normalizedHeadings.map((heading) => (
                      <th
                        key={heading.label}
                        scope="col"
                        className={`pb-2.5 pr-4 font-medium last:pr-0 ${heading.className ?? ''}`}
                      >
                        {heading.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>{items.map(props.row)}</tbody>
              </table>
            </div>
            {errorBanner}
            {loadMoreButton}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
