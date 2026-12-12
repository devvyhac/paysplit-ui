import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { formatKobo, koboToNairaString, nairaToKobo } from '../../lib/money';
import { Wallet } from '../../types/paysplit';
import { ModalShell, ModalSuccessState } from './ModalShell';

interface CreateWalletModalProps {
  open: boolean;
  onClose: () => void;
  editingWallet?: Wallet | null;
}

const CATEGORIES = ['Emergency', 'Vacation', 'Investment', 'Rent & Housing', 'Education', 'Savings', 'Bills'];

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

export const CreateWalletModal: React.FC<CreateWalletModalProps> = ({ open, onClose, editingWallet }) => {
  const navigate = useNavigate();
  const { createWallet, updateWallet } = useAppState();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Emergency');
  const [targetInput, setTargetInput] = useState('1500000');
  const [noTarget, setNoTarget] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [createdInfo, setCreatedInfo] = useState<{ name: string; category: string } | null>(null);

  const catDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editingWallet) {
      setName(editingWallet.name);
      setCategory(editingWallet.category);
      setNoTarget(editingWallet.targetKobo === null);
      setTargetInput(editingWallet.targetKobo ? koboToNairaString(editingWallet.targetKobo).replace(/,/g, '') : '');
    } else {
      setName('');
      setCategory('Emergency');
      setTargetInput('1500000');
      setNoTarget(false);
    }
    setError(null);
    setBusy(false);
    setCatMenuOpen(false);
    setCreatedInfo(null);
  }, [editingWallet, open]);

  useEffect(() => {
    if (!catMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target as Node)) {
        setCatMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setCatMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [catMenuOpen]);

  const targetPreview = useMemo(() => {
    if (noTarget) return 'Open-ended goal';
    const kobo = nairaToKobo(targetInput);
    return kobo > 0 ? formatKobo(kobo) : '';
  }, [noTarget, targetInput]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setCatMenuOpen(false);
    const trimmedName = name.trim();
    const targetKobo = noTarget ? null : Math.max(0, nairaToKobo(targetInput)) || null;
    setBusy(true);
    setError(null);
    const result = editingWallet
      ? await updateWallet(editingWallet.id, { name: trimmedName, category, targetKobo })
      : await createWallet({ name: trimmedName, category, targetKobo });
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not save the wallet.');
      return;
    }
    if (editingWallet) {
      onClose();
    } else {
      setCreatedInfo({ name: trimmedName, category });
    }
  };

  const successState: ModalSuccessState | null = createdInfo
    ? {
        title: 'Wallet Created',
        message: `${createdInfo.name} (${createdInfo.category}) is ready for automated salary allocations.`,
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
      title={editingWallet ? 'Edit Wallet' : 'Create New Wallet'}
      subtitle="Organize automated salary allocations into dedicated savings buckets"
      maxWidthClass="max-w-lg"
      successState={successState}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {/* Wallet Name */}
          <div>
            <label
              htmlFor="wallet-name"
              className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs"
            >
              Wallet Name *
            </label>
            <input
              id="wallet-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Children school fees"
              className="w-full rounded-xl border border-[#EAEAEA] bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none sm:px-3 sm:py-2.5"
            />
          </div>

          {/* Select Category (Custom Animated Dropdown) */}
          <div ref={catDropdownRef} className="relative">
            <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs">
              Select Category
            </label>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.78 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              aria-haspopup="listbox"
              aria-expanded={catMenuOpen}
              onClick={() => setCatMenuOpen((v) => !v)}
              className={`flex w-full items-center justify-between rounded-xl border bg-white px-3.5 py-3 text-sm text-slate-900 transition-colors focus:border-[#24A0ED] focus:outline-none sm:px-3 sm:py-2.5 ${
                catMenuOpen ? 'border-[#24A0ED] ring-2 ring-[#24A0ED]/15' : 'border-[#EAEAEA]'
              }`}
            >
              <span className="truncate">{category}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                  catMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </motion.button>

            <AnimatePresence>
              {catMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                  style={{ willChange: 'transform, opacity' }}
                  role="listbox"
                  className="absolute left-0 right-0 top-full z-30 mt-1.5 origin-top overflow-hidden rounded-2xl border border-[#E4E4E4] bg-white p-1.5 shadow-lg"
                >
                  <div className="max-h-44 space-y-0.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {CATEGORIES.map((c) => {
                      const active = c === category;
                      return (
                        <motion.button
                          key={c}
                          type="button"
                          role="option"
                          aria-selected={active}
                          whileTap={{ scale: 0.97, opacity: 0.76 }}
                          transition={IOS_TAP_TRANSITION}
                          style={{ willChange: 'transform, opacity' }}
                          onClick={() => {
                            setCategory(c);
                            setCatMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                            active
                              ? 'bg-[#F4F9FF] font-semibold text-slate-900'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{c}</span>
                          {active && <Check className="h-4 w-4 shrink-0 text-[#24A0ED]" strokeWidth={2.4} />}
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Budget Target Amount */}
          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="wallet-target"
                className="block text-[13px] font-medium text-slate-700 sm:text-xs"
              >
                Budget Target Amount (₦)
              </label>
              <AnimatePresence initial={false} mode="wait">
                {targetPreview && (
                  <motion.span
                    key={noTarget ? 'open-ended' : 'formatted'}
                    initial={{ opacity: 0, y: -2 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -2 }}
                    transition={{ duration: 0.16, ease: IOS_EASE }}
                    className={`text-[11px] font-medium tabular-nums ${
                      noTarget ? 'text-slate-400' : 'text-[#24A0ED]'
                    }`}
                  >
                    {targetPreview}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <div className="relative">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-medium transition-colors ${
                  noTarget ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                ₦
              </span>
              <input
                id="wallet-target"
                type="text"
                inputMode="decimal"
                disabled={noTarget}
                value={noTarget ? '' : targetInput}
                onChange={(e) => {
                  setTargetInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. 1,500,000"
                className={`w-full rounded-xl border border-[#EAEAEA] py-3 pl-8 pr-3.5 text-sm tabular-nums transition-colors focus:border-[#24A0ED] focus:outline-none sm:py-2.5 sm:pr-3 ${
                  noTarget
                    ? 'bg-slate-50 text-slate-400 placeholder:text-slate-300'
                    : 'bg-white text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>

            {/* Custom White-Background Checkbox */}
            <motion.button
              type="button"
              role="checkbox"
              aria-checked={noTarget}
              whileTap={{ scale: 0.97, opacity: 0.76 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => {
                setNoTarget((v) => !v);
                setCatMenuOpen(false);
              }}
              className="mt-2.5 inline-flex cursor-pointer items-center gap-2.5 text-[13px] text-slate-600 sm:text-xs"
            >
              <span
                className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-150 ${
                  noTarget
                    ? 'border-[#24A0ED] bg-[#24A0ED] text-white'
                    : 'border-[#CBD5E1] bg-white'
                }`}
              >
                <AnimatePresence initial={false}>
                  {noTarget && (
                    <motion.span
                      key="checked"
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={IOS_SPRING}
                      className="inline-flex"
                      style={{ willChange: 'transform, opacity' }}
                    >
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
              <span>No Targeted Amount</span>
            </motion.button>
          </div>
        </div>

        {/* Inline Error Banner */}
        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key="wallet-form-error"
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
            whileTap={{ scale: 0.97, opacity: 0.78 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            disabled={busy}
            className="rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:opacity-60 sm:py-2.5"
          >
            {busy ? 'Saving…' : editingWallet ? 'Save Wallet' : 'Create Wallet'}
          </motion.button>
        </div>
      </form>
    </ModalShell>
  );
};
