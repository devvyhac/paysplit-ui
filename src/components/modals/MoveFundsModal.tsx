import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { formatKobo, nairaToKobo } from '../../lib/money';
import { Wallet } from '../../types/paysplit';
import { ModalShell, ModalSuccessState } from './ModalShell';

interface MoveFundsModalProps {
  open: boolean;
  onClose: () => void;
  wallet: Wallet | null;
}

const PRESETS = [
  { id: '25', label: '25%', pct: 0.25 },
  { id: '50', label: '50%', pct: 0.5 },
  { id: '75', label: '75%', pct: 0.75 },
  { id: '100', label: 'Max', pct: 1 },
] as const;

const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

export const MoveFundsModal: React.FC<MoveFundsModalProps> = ({ open, onClose, wallet }) => {
  const navigate = useNavigate();
  const { moveWalletToSalary } = useAppState();
  const [amountInput, setAmountInput] = useState('');
  const [activePresetId, setActivePresetId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [movedInfo, setMovedInfo] = useState<{ amountKobo: number; walletName: string } | null>(null);

  useEffect(() => {
    if (open) {
      setAmountInput('');
      setActivePresetId('');
      setError(null);
      setBusy(false);
      setMovedInfo(null);
    }
  }, [open, wallet?.id]);

  const balanceKobo = wallet?.balanceKobo ?? 0;
  const isEmpty = balanceKobo <= 0;
  const parsedKobo = useMemo(() => nairaToKobo(amountInput), [amountInput]);
  const exceedsBalance = parsedKobo > balanceKobo && balanceKobo > 0;
  const isValidAmount = parsedKobo > 0 && parsedKobo <= balanceKobo;

  if (!wallet) return null;

  const handleSelectPreset = (id: string, pct: number) => {
    if (isEmpty || busy) return;
    const targetKobo = Math.floor(balanceKobo * pct);
    const nairaVal = targetKobo / 100;
    const formatted = Number.isInteger(nairaVal) ? String(nairaVal) : nairaVal.toFixed(2);
    setAmountInput(formatted);
    setActivePresetId(id);
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || isEmpty) return;
    setError(null);
    const kobo = nairaToKobo(amountInput);
    if (kobo <= 0) {
      setError('Enter a valid amount greater than ₦0.');
      return;
    }
    if (kobo > balanceKobo) {
      setError(`Insufficient wallet balance. Available: ${formatKobo(balanceKobo)}.`);
      return;
    }
    setBusy(true);
    const res = await moveWalletToSalary(wallet.id, kobo);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not move funds');
      return;
    }
    setMovedInfo({ amountKobo: kobo, walletName: wallet.name });
    setAmountInput('');
    setActivePresetId('');
  };

  const successState: ModalSuccessState | null = movedInfo
    ? {
        title: 'Funds Moved',
        message: `${formatKobo(movedInfo.amountKobo)} has been moved from ${movedInfo.walletName} back to your Salary Account.`,
        secondaryLabel: 'Close',
        onSecondary: onClose,
        primaryLabel: 'Go Home',
        onPrimary: () => {
          onClose();
          navigate('/dashboard');
        },
      }
    : null;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={`Move Funds from ${wallet.name}`}
      subtitle={`Available in wallet: ${formatKobo(balanceKobo)}`}
      maxWidthClass="max-w-lg"
      successState={successState}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Transfer Route & Available Balance Card */}
        <div className="rounded-2xl border border-[#E5EEF7] bg-[#F8FBFF] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-slate-500">From Wallet</p>
              <p className="mt-0.5 truncate text-xs font-semibold text-slate-900">{wallet.name}</p>
            </div>
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D6ECFC] bg-white text-[#24A0ED]"
            >
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0 flex-1 text-right">
              <p className="text-[11px] font-medium text-slate-500">To Account</p>
              <p className="mt-0.5 truncate text-xs font-semibold text-slate-900">Salary Account</p>
            </div>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-[#E5EEF7] pt-2.5">
            <span className="text-xs text-slate-500">Available balance</span>
            <span className="text-base font-bold text-slate-900 tabular-nums sm:text-lg">
              {formatKobo(balanceKobo)}
            </span>
          </div>

          <AnimatePresence initial={false}>
            {isValidAmount && (
              <motion.div
                key="remaining-balance"
                initial={{ opacity: 0, height: 0, y: -4 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -4 }}
                transition={{ duration: 0.2, ease: IOS_EASE }}
                className="overflow-hidden"
              >
                <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-slate-500">Remaining in wallet</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatKobo(balanceKobo - parsedKobo)}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Empty Wallet Notice */}
        <AnimatePresence initial={false}>
          {isEmpty && (
            <motion.div
              key="empty-wallet-notice"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 text-xs font-medium text-amber-800"
            >
              This wallet currently has ₦0.00 available to move back to your Salary Account.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Amount Input + Quick Percentage Chips */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="move-funds-amount"
              className="block text-[13px] font-medium text-slate-700 sm:text-xs"
            >
              Amount to Move (₦) *
            </label>
            <AnimatePresence initial={false} mode="wait">
              {exceedsBalance ? (
                <motion.span
                  key="exceeds"
                  initial={{ opacity: 0, y: -2 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -2 }}
                  transition={{ duration: 0.16, ease: IOS_EASE }}
                  className="text-[11px] font-medium text-rose-600 tabular-nums"
                >
                  Exceeds balance
                </motion.span>
              ) : isValidAmount ? (
                <motion.span
                  key="valid-preview"
                  initial={{ opacity: 0, y: -2 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -2 }}
                  transition={{ duration: 0.16, ease: IOS_EASE }}
                  className="text-[11px] font-medium text-[#24A0ED] tabular-nums"
                >
                  {formatKobo(parsedKobo)}
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>

          <div className="relative">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-medium transition-colors ${
                isEmpty ? 'text-slate-300' : 'text-slate-400'
              }`}
            >
              ₦
            </span>
            <input
              id="move-funds-amount"
              type="text"
              inputMode="decimal"
              required
              disabled={isEmpty}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setActivePresetId('');
                if (error) setError(null);
              }}
              placeholder="e.g. 50,000"
              className={`w-full rounded-xl border py-3 pl-8 pr-3.5 text-sm tabular-nums transition-colors focus:outline-none sm:py-2.5 sm:pr-3 ${
                exceedsBalance
                  ? 'border-rose-300 focus:border-rose-500'
                  : 'border-[#EAEAEA] focus:border-[#24A0ED]'
              } ${
                isEmpty
                  ? 'bg-slate-50 text-slate-400 placeholder:text-slate-300'
                  : 'bg-white text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </div>

          {/* Quick Preset Chips (25%, 50%, 75%, Max) */}
          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {PRESETS.map((preset) => {
              const active = activePresetId === preset.id && !isEmpty;
              return (
                <motion.button
                  key={preset.id}
                  type="button"
                  disabled={isEmpty || busy}
                  whileTap={isEmpty ? undefined : { scale: 0.97, opacity: 0.76 }}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  onClick={() => handleSelectPreset(preset.id, preset.pct)}
                  className={`rounded-xl border py-2 text-xs tabular-nums transition-colors sm:py-1.5 ${
                    isEmpty
                      ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-300'
                      : active
                        ? 'border-[#24A0ED] bg-[#F4F9FF] font-semibold text-[#24A0ED]'
                        : 'border-[#E4E4E4] bg-white font-medium text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Inline Error Banner */}
        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key="move-funds-error"
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Actions */}
        <div className="grid grid-cols-2 gap-3 pt-2 sm:pt-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97, opacity: 0.74 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={onClose}
            className="rounded-xl border border-[#E4E4E4] bg-white py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:py-2.5"
          >
            Cancel
          </motion.button>
          <motion.button
            type="submit"
            disabled={busy || isEmpty}
            whileTap={busy || isEmpty ? undefined : { scale: 0.97, opacity: 0.78 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            className="rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:opacity-60 sm:py-2.5"
          >
            {busy ? (
              'Moving…'
            ) : (
              <>
                <span className="sm:hidden">Move to Salary</span>
                <span className="hidden sm:inline">Move to Salary Account</span>
              </>
            )}
          </motion.button>
        </div>
      </form>
    </ModalShell>
  );
};
