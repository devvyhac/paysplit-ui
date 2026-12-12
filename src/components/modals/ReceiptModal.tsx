import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, CheckCircle2, Clock, Copy, Printer, XCircle } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { formatDateTimeBadge, formatKobo } from '../../lib/money';
import { LedgerTransaction, TransactionStatus } from '../../types/paysplit';
import { ModalShell } from './ModalShell';

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  transaction: LedgerTransaction | null;
}

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

function getStatusVisual(status: TransactionStatus) {
  switch (status) {
    case 'Success':
      return {
        pillClass: 'bg-emerald-50 text-emerald-700',
        icon: <CheckCircle2 className="h-6 w-6 text-emerald-500" />,
      };
    case 'Failed':
      return {
        pillClass: 'bg-rose-50 text-rose-700',
        icon: <XCircle className="h-6 w-6 text-rose-500" />,
      };
    case 'Pending':
      return {
        pillClass: 'bg-amber-50 text-amber-700',
        icon: <Clock className="h-6 w-6 text-amber-500" />,
      };
    case 'Skipped':
    default:
      return {
        pillClass: 'bg-amber-50 text-amber-700',
        icon: <AlertCircle className="h-6 w-6 text-amber-500" />,
      };
  }
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ open, onClose, transaction }) => {
  // Retain the last non-null transaction while closing so ModalShell's exit animation completes smoothly.
  const [displayedTx, setDisplayedTx] = useState<LedgerTransaction | null>(transaction);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (transaction) {
      setDisplayedTx(transaction);
      setCopied(false);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    }
  }, [transaction]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const activeTx = transaction ?? displayedTx;
  const isOpen = open && Boolean(activeTx);

  const copyRef = async () => {
    if (!activeTx) return;
    try {
      await navigator.clipboard.writeText(activeTx.reference);
    } catch {
      // ignore clipboard restrictions
    }
    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2200);
  };

  const statusVisual = activeTx ? getStatusVisual(activeTx.status) : null;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      title="Transaction Receipt"
      subtitle="Double-entry ledger confirmation record"
      maxWidthClass="max-w-md"
    >
      {activeTx && statusVisual && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E5EEF7] bg-[#F8FBFF] p-4 text-center sm:p-5">
            <motion.div
              key={activeTx.id}
              initial={{ opacity: 0, scale: 0.78 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={IOS_SPRING}
              style={{ willChange: 'transform, opacity' }}
              className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm"
            >
              {statusVisual.icon}
            </motion.div>
            <p className="break-words text-xs font-medium text-slate-500">
              {activeTx.destinationLabel}
            </p>
            <p
              className={`mt-1 text-[26px] font-bold tracking-tight tabular-nums sm:text-2xl ${
                activeTx.signedDisplayKobo > 0 ? 'text-emerald-600' : 'text-slate-900'
              }`}
            >
              {formatKobo(activeTx.signedDisplayKobo, { showPlus: true })}
            </p>
            <span
              className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusVisual.pillClass}`}
            >
              {activeTx.status}
            </span>
          </div>

          <div className="divide-y divide-slate-100 rounded-2xl border border-[#E4E4E4] bg-white px-3.5 text-[13px] sm:px-4 sm:text-xs">
            <div className="flex items-center justify-between gap-3 py-3">
              <span className="shrink-0 text-slate-500">Reference</span>
              <motion.button
                type="button"
                onClick={copyRef}
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                aria-label={`Copy reference ${activeTx.reference}`}
                className={`-mr-1.5 inline-flex min-w-0 max-w-[68%] items-center gap-1.5 rounded-lg px-1.5 py-0.5 font-mono text-xs font-medium transition-colors ${
                  copied
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-900 hover:bg-slate-50 hover:text-[#24A0ED]'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {copied ? (
                    <motion.span
                      key="copied"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16, ease: IOS_EASE }}
                      className="inline-flex items-center gap-1"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>Copied</span>
                    </motion.span>
                  ) : (
                    <motion.span
                      key="ref"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16, ease: IOS_EASE }}
                      className="inline-flex min-w-0 items-center gap-1.5"
                    >
                      <span className="truncate">{activeTx.reference}</span>
                      <Copy className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <span className="shrink-0 text-slate-500">Category</span>
              <span className="min-w-0 truncate text-right font-medium text-slate-900">
                {activeTx.category}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <span className="shrink-0 text-slate-500">Entry Type</span>
              <span className="min-w-0 truncate text-right font-medium text-slate-900">
                {activeTx.kind.replace(/_/g, ' ')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <span className="shrink-0 text-slate-500">Date & Time</span>
              <span className="min-w-0 text-right font-medium tabular-nums text-slate-900">
                {formatDateTimeBadge(activeTx.dateIso)}
              </span>
            </div>
            {activeTx.note && (
              <div className="py-3">
                <span className="block text-slate-500">Ledger Memo</span>
                <span className="mt-1 block break-words font-medium leading-relaxed text-slate-800">
                  {activeTx.note}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 sm:pt-0.5">
            <motion.button
              type="button"
              onClick={() => window.print()}
              whileTap={{ scale: 0.97, opacity: 0.74 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E4E4E4] bg-white py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:py-2.5"
            >
              <Printer className="h-4 w-4 shrink-0" />
              Print Receipt
            </motion.button>
            <motion.button
              type="button"
              onClick={onClose}
              whileTap={{ scale: 0.97, opacity: 0.78 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              className="rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] sm:py-2.5"
            >
              Done
            </motion.button>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
