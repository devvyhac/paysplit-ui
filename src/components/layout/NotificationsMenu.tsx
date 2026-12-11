import { isCancel } from 'axios';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { customerError } from '../../api/customer';
import { AppNotification, NotificationType, notificationsApi } from '../../api/notifications';
import { formatDateTimeBadge, formatKobo } from '../../lib/money';

// No push channel, so the badge is refreshed on an interval and on window focus.
const POLL_MS = 30_000;

const CONTENT: Record<
  NotificationType,
  { title: string; text: (amount: string) => string; icon: React.ElementType; tone: string }
> = {
  salary_received: {
    title: 'Salary received',
    text: (amount) => `${amount} arrived in your salary account.`,
    icon: ArrowDownLeft,
    tone: 'bg-emerald-50 text-emerald-600',
  },
  payout_succeeded: {
    title: 'Payout sent',
    text: (amount) => `${amount} was paid to your beneficiary.`,
    icon: ArrowUpRight,
    tone: 'bg-[#F4F9FF] text-[#24A0ED]',
  },
  payout_failed: {
    title: 'Payout failed',
    text: (amount) => `Your ${amount} payout could not be completed.`,
    icon: AlertCircle,
    tone: 'bg-rose-50 text-rose-600',
  },
  payout_reversed: {
    title: 'Payout reversed',
    text: (amount) => `Your ${amount} payout was reversed.`,
    icon: RotateCcw,
    tone: 'bg-amber-50 text-amber-600',
  },
  split_partial: {
    title: 'Some rules were skipped',
    text: (amount) => `Rules worth ${amount} were not paid in your latest split.`,
    icon: AlertCircle,
    tone: 'bg-amber-50 text-amber-600',
  },
  split_skipped: {
    title: 'Split paid no rule',
    text: (amount) => `No rule could be paid. ${amount} stays in your salary account.`,
    icon: AlertCircle,
    tone: 'bg-amber-50 text-amber-600',
  },
  split_completed: {
    title: 'Split completed',
    text: (amount) => `All your split rules were paid, ${amount} in total.`,
    icon: CheckCircle2,
    tone: 'bg-emerald-50 text-emerald-600',
  },
  kyc_approved: {
    title: 'Identity verified',
    text: () => 'Your identity check was approved.',
    icon: CheckCircle2,
    tone: 'bg-emerald-50 text-emerald-600',
  },
  kyc_rejected: {
    title: 'Identity check failed',
    text: () => 'Your identity check was not approved. Open it to see what to do next.',
    icon: AlertCircle,
    tone: 'bg-rose-50 text-rose-600',
  },
  kyc_reverification_required: {
    title: 'Verify your identity again',
    text: () => 'Your identity check needs to be repeated.',
    icon: RotateCcw,
    tone: 'bg-amber-50 text-amber-600',
  },
};

interface Feed {
  items: AppNotification[];
  total: number;
  unread: number;
}

export const NotificationsMenu: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Only the newest list request may update the feed.
  const requestRef = useRef(0);

  const load = useCallback(async (offset = 0) => {
    const request = ++requestRef.current;
    setLoading(true);
    try {
      const page = await notificationsApi.list(offset);
      if (request !== requestRef.current) return;
      setFeed((prev) => {
        // Newer notifications shift the offsets, so a later page can repeat rows.
        const kept = offset && prev ? prev.items : [];
        const seen = new Set(kept.map((item) => item.id));
        return {
          items: [...kept, ...page.items.filter((item) => !seen.has(item.id))],
          total: page.total,
          unread: page.unread_count,
        };
      });
      setError(null);
    } catch (cause) {
      if (request === requestRef.current && !isCancel(cause)) {
        setError(customerError(cause, 'Could not load your notifications.'));
      }
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // An open list is left alone so loaded pages do not disappear while being read.
    if (open) return;
    const refresh = () => void load();
    const timer = window.setInterval(refresh, POLL_MS);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [open, load]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      onOpen();
      void load();
    }
    setOpen(!open);
  };

  const select = async (item: AppNotification) => {
    setOpen(false);
    // Only verification results have no transaction.
    navigate(
      item.transaction_id ? `/transactions?tx=${encodeURIComponent(item.transaction_id)}` : '/kyc'
    );
    if (item.read_at) return;
    try {
      const updated = await notificationsApi.markRead(item.id);
      // A list requested before the update would bring the unread state back.
      requestRef.current += 1;
      setLoading(false);
      setFeed(
        (prev) =>
          prev && {
            ...prev,
            unread: Math.max(0, prev.unread - 1),
            items: prev.items.map((row) => (row.id === updated.id ? updated : row)),
          }
      );
    } catch {
      // It stays unread, which is what the server still holds.
    }
  };

  const unread = feed?.unread ?? 0;
  const hasMore = !!feed && feed.items.length < feed.total;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={toggle}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E4] bg-white text-slate-600 hover:bg-slate-50"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span
            data-testid="unread-badge"
            className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white"
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-16 z-40 overflow-hidden rounded-2xl border border-[#E4E4E4] bg-white shadow-modal sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            {unread > 0 && <span className="text-xs text-slate-500">{unread} unread</span>}
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-2">
            {error && (
              <div role="alert" className="m-1 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}{' '}
                <button
                  type="button"
                  onClick={() => void load()}
                  className="font-semibold underline"
                >
                  Try again
                </button>
              </div>
            )}

            {feed?.items.length === 0 && !error && (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-semibold text-slate-800">No notifications yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Salary, split and verification updates will appear here.
                </p>
              </div>
            )}

            {feed?.items.map((item) => {
              const content = CONTENT[item.type];
              const Icon = content?.icon ?? Bell;
              const amount = item.amount_kobo === null ? '' : formatKobo(item.amount_kobo);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void select(item)}
                  data-unread={!item.read_at}
                  className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 ${
                    item.read_at ? '' : 'bg-[#F4F9FF]'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      content?.tone ?? 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-slate-900">
                      {content?.title ?? 'Account update'}
                    </span>
                    <span className="block text-xs text-slate-600">
                      {content?.text(amount) ?? amount}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-400">
                      {formatDateTimeBadge(item.created_at)}
                    </span>
                  </span>
                  {!item.read_at && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#24A0ED]">
                      <span className="sr-only">Unread</span>
                    </span>
                  )}
                </button>
              );
            })}

            {loading && (
              <p role="status" className="flex items-center justify-center gap-2 py-3 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#24A0ED]" />
                Loading notifications
              </p>
            )}

            {hasMore && !loading && (
              <button
                type="button"
                onClick={() => void load(feed.items.length)}
                className="w-full rounded-xl py-2.5 text-xs font-semibold text-[#24A0ED] hover:bg-[#F4F9FF]"
              >
                Load more
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
