import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, ChevronDown, Loader2, ShieldCheck } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFailure, banksApi, BENEFICIARY_CATEGORIES, beneficiariesApi } from '../../api/destinations';
import type { Bank } from '../../api/destinations';
import { useAppState } from '../../context/AppStateContext';
import { Beneficiary } from '../../types/paysplit';
import { ModalShell, ModalSuccessState } from './ModalShell';

interface AddBeneficiaryModalProps {
  open: boolean;
  onClose: () => void;
  editingBeneficiary?: Beneficiary | null;
}

const CATEGORIES = BENEFICIARY_CATEGORIES.map((c) => c.label);

const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

export const AddBeneficiaryModal: React.FC<AddBeneficiaryModalProps> = ({
  open,
  onClose,
  editingBeneficiary,
}) => {
  const navigate = useNavigate();
  const { createBeneficiary, updateBeneficiary } = useAppState();

  const [banks, setBanks] = useState<Bank[]>([]);
  const [banksError, setBanksError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [resolvedName, setResolvedName] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdInfo, setCreatedInfo] = useState<{ name: string; bankName: string } | null>(null);

  const [bankMenuOpen, setBankMenuOpen] = useState(false);
  const [bankQuery, setBankQuery] = useState('');
  const [catMenuOpen, setCatMenuOpen] = useState(false);

  const bankDropdownRef = useRef<HTMLDivElement>(null);
  const bankSearchRef = useRef<HTMLInputElement>(null);
  const catDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setBanksError(null);
    banksApi
      .list()
      .then((list) => {
        if (!active) return;
        setBanks(list);
        setBankCode((current) =>
          editingBeneficiary?.bankCode ?? (list.some((b) => b.code === current) ? current : (list[0]?.code ?? ''))
        );
      })
      .catch((err) => active && setBanksError(apiFailure(err, 'Could not load banks.').message));
    return () => {
      active = false;
    };
  }, [open, editingBeneficiary]);

  useEffect(() => {
    if (editingBeneficiary) {
      setName(editingBeneficiary.name);
      setBankCode(editingBeneficiary.bankCode ?? '');
      // A saved account number is masked server-side, so editing starts blank.
      setAccountNumber('');
      setCategory(editingBeneficiary.category);
    } else {
      setName('');
      setBankCode(banks[0]?.code ?? '');
      setAccountNumber('');
      setCategory(CATEGORIES[0]);
    }
    setResolvedName(null);
    setError(null);
    setBusy(false);
    setCreatedInfo(null);
    setBankMenuOpen(false);
    setBankQuery('');
    setCatMenuOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingBeneficiary, open]);

  useEffect(() => {
    if (!bankMenuOpen && !catMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (bankMenuOpen && bankDropdownRef.current && !bankDropdownRef.current.contains(target)) {
        setBankMenuOpen(false);
      }
      if (catMenuOpen && catDropdownRef.current && !catDropdownRef.current.contains(target)) {
        setCatMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setBankMenuOpen(false);
        setCatMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [bankMenuOpen, catMenuOpen]);

  useEffect(() => {
    if (!bankMenuOpen) return;
    const timer = window.setTimeout(() => bankSearchRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [bankMenuOpen]);

  const bankChanged = !!editingBeneficiary && bankCode !== editingBeneficiary.bankCode;
  const accountTouched = accountNumber.length > 0;
  // The account holder is verified whenever bank details are new or changed.
  const needsResolve = !editingBeneficiary || accountTouched || bankChanged;
  const selectedBank = banks.find((b) => b.code === bankCode);

  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    if (!q) return banks;
    return banks.filter(
      (b) => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
    );
  }, [banks, bankQuery]);

  const handleResolve = async () => {
    setError(null);
    setResolvedName(null);
    if (!/^\d{10}$/.test(accountNumber)) {
      setError('Nigerian NUBAN account number must be 10 digits.');
      return;
    }
    setResolving(true);
    try {
      const resolved = await beneficiariesApi.resolve(bankCode, accountNumber);
      setResolvedName(resolved.account_name);
      setName((current) => current.trim() || resolved.account_name);
    } catch (err) {
      const f = apiFailure(err, 'Could not verify this account.');
      setError(
        f.code === 'INVALID_BANK_ACCOUNT'
          ? 'We could not find that account. Check the bank and account number.'
          : f.retryable
            ? `${f.message} Please try again.`
            : f.message
      );
    } finally {
      setResolving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const cleanedAcct = accountNumber.replace(/\D/g, '');
    if (!name.trim()) return;
    if (needsResolve) {
      if (cleanedAcct.length !== 10) {
        setError(
          editingBeneficiary && bankChanged
            ? 'Enter the full account number again when changing the bank.'
            : 'Nigerian NUBAN account number must be 10 digits.'
        );
        return;
      }
      if (!resolvedName) {
        setError('Verify the account before saving.');
        return;
      }
    }

    const bankName = selectedBank?.name ?? bankCode;
    setBusy(true);
    let result;
    if (editingBeneficiary) {
      result = await updateBeneficiary(editingBeneficiary.id, {
        name: name.trim(),
        category,
        ...(needsResolve
          ? { bankName, bankCode, accountNumber: cleanedAcct }
          : {}),
      });
    } else {
      result = await createBeneficiary({
        name: name.trim(),
        bankName,
        bankCode,
        accountNumber: cleanedAcct,
        category,
      });
    }
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not save the beneficiary.');
      return;
    }
    if (editingBeneficiary) {
      onClose();
    } else {
      setCreatedInfo({ name: name.trim(), bankName });
    }
  };

  const successState: ModalSuccessState | null = createdInfo
    ? {
        title: 'Beneficiary Added',
        message: `${createdInfo.name} (${createdInfo.bankName}) is ready for automated salary payouts.`,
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
      title={editingBeneficiary ? 'Edit Beneficiary' : 'Add Beneficiary'}
      subtitle="Add an external Nigerian bank recipient for automated payouts"
      successState={successState}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Recipient / Entity Name */}
        <div>
          <label
            htmlFor="beneficiary-name"
            className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs"
          >
            Recipient / Entity Name *
          </label>
          <input
            id="beneficiary-name"
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Account holder name"
            className="w-full rounded-xl border border-[#EAEAEA] bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none sm:px-3 sm:py-2.5"
          />
        </div>

        {/* Bank Name + 10-digit NUBAN */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {/* Custom Searchable Bank Dropdown */}
          <div ref={bankDropdownRef} className="relative">
            <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs">
              Bank Name *
            </label>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.78 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              aria-haspopup="listbox"
              aria-expanded={bankMenuOpen}
              disabled={banks.length === 0}
              onClick={() => {
                setCatMenuOpen(false);
                setBankMenuOpen((v) => !v);
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[#EAEAEA] bg-white px-3.5 py-3 text-sm text-slate-900 transition-colors focus:border-[#24A0ED] focus:outline-none disabled:opacity-60 sm:px-3 sm:py-2.5"
            >
              <span className="truncate pr-2 text-left">
                {selectedBank?.name ?? (banks.length === 0 ? 'Loading banks…' : 'Select bank')}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                  bankMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </motion.button>

            <AnimatePresence>
              {bankMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.2, ease: IOS_EASE }}
                  style={{ willChange: 'transform, opacity' }}
                  role="listbox"
                  className="absolute left-0 right-0 top-full z-30 mt-1.5 origin-top overflow-hidden rounded-2xl border border-[#E4E4E4] bg-white p-1.5 shadow-lg"
                >
                  <div className="px-1 pb-1.5">
                    <input
                      ref={bankSearchRef}
                      type="text"
                      value={bankQuery}
                      onChange={(e) => setBankQuery(e.target.value)}
                      placeholder="Search Nigerian banks…"
                      className="w-full rounded-xl border border-[#EAEAEA] bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#24A0ED] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="max-h-44 space-y-0.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {filteredBanks.length === 0 ? (
                      <div className="px-3 py-4 text-center text-xs text-slate-400">
                        No banks matching &ldquo;{bankQuery}&rdquo;
                      </div>
                    ) : (
                      filteredBanks.map((b) => {
                        const active = b.code === bankCode;
                        return (
                          <motion.button
                            key={b.code}
                            type="button"
                            role="option"
                            aria-selected={active}
                            whileTap={{ scale: 0.97, opacity: 0.76 }}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            onClick={() => {
                              setBankCode(b.code);
                              setResolvedName(null);
                              setError(null);
                              setBankMenuOpen(false);
                              setBankQuery('');
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                              active
                                ? 'bg-[#F4F9FF] font-semibold text-slate-900'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span className="truncate pr-2">{b.name}</span>
                            {active && <Check className="h-4 w-4 shrink-0 text-[#24A0ED]" strokeWidth={2.4} />}
                          </motion.button>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 10-digit NUBAN Input */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="beneficiary-account-number"
                className="block truncate text-[13px] font-medium text-slate-700 sm:text-xs"
              >
                Account Number (NUBAN) *
              </label>
              <span
                className={`text-[11px] font-medium tabular-nums ${
                  accountNumber.length === 10 ? 'text-emerald-600' : 'text-slate-400'
                }`}
              >
                {accountNumber.length}/10
              </span>
            </div>
            <input
              id="beneficiary-account-number"
              type="text"
              inputMode="numeric"
              required={!editingBeneficiary}
              maxLength={10}
              value={accountNumber}
              onChange={(e) => {
                setAccountNumber(e.target.value.replace(/\D/g, ''));
                setResolvedName(null);
                if (error) setError(null);
              }}
              placeholder={
                editingBeneficiary ? `${editingBeneficiary.accountNumber} (unchanged)` : '0123456789'
              }
              className="w-full rounded-xl border border-[#EAEAEA] bg-white px-3.5 py-3 text-sm tracking-wide text-slate-900 tabular-nums placeholder:tracking-normal placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none sm:px-3 sm:py-2.5"
            />
          </div>
        </div>

        {/* Banks Fetch Error */}
        <AnimatePresence initial={false}>
          {banksError && (
            <motion.div
              key="banks-error"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700"
            >
              {banksError}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Account Verification Row / Edit Unchanged Helper */}
        <AnimatePresence mode="wait" initial={false}>
          {needsResolve ? (
            <motion.div
              key="verify-row"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.97, opacity: 0.74 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                onClick={() => void handleResolve()}
                disabled={resolving || accountNumber.length !== 10 || !bankCode}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#24A0ED] bg-white py-2.5 text-[13px] font-semibold text-[#24A0ED] transition-colors hover:bg-[#F4F9FF] disabled:opacity-50 sm:w-auto sm:shrink-0 sm:px-3.5 sm:py-2 sm:text-xs"
              >
                {resolving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Verifying…</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Verify account</span>
                  </>
                )}
              </motion.button>

              <AnimatePresence initial={false}>
                {resolvedName && (
                  <motion.div
                    key="resolved-pill"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: IOS_EASE }}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-medium text-emerald-800"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="truncate">
                      Account holder: <strong className="font-semibold">{resolvedName}</strong>
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            editingBeneficiary && (
              <motion.p
                key="edit-keep-hint"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: IOS_EASE }}
                className="rounded-xl border border-[#E5EEF7] bg-[#F8FBFF] px-3 py-2 text-xs text-slate-600"
              >
                Leave Account Number blank to keep the verified bank account (
                <span className="font-medium text-slate-800 tabular-nums">
                  {editingBeneficiary.accountNumber}
                </span>
                ).
              </motion.p>
            )
          )}
        </AnimatePresence>

        {/* Category Custom Dropdown (opens upward so it never clips) */}
        <div ref={catDropdownRef} className="relative">
          <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs">
            Category
          </label>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97, opacity: 0.78 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            aria-haspopup="listbox"
            aria-expanded={catMenuOpen}
            onClick={() => {
              setBankMenuOpen(false);
              setCatMenuOpen((v) => !v);
            }}
            className="flex w-full items-center justify-between rounded-xl border border-[#EAEAEA] bg-white px-3.5 py-3 text-sm text-slate-900 transition-colors focus:border-[#24A0ED] focus:outline-none sm:px-3 sm:py-2.5"
          >
            <span>{category}</span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                catMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </motion.button>

          <AnimatePresence>
            {catMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.2, ease: IOS_EASE }}
                style={{ willChange: 'transform, opacity' }}
                role="listbox"
                className="absolute bottom-full left-0 right-0 z-30 mb-1.5 origin-bottom overflow-hidden rounded-2xl border border-[#E4E4E4] bg-white p-1.5 shadow-lg"
              >
                <div className="max-h-48 space-y-0.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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

        {/* Form Error Banner */}
        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key="form-error"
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
            {busy ? 'Saving…' : editingBeneficiary ? 'Save Changes' : 'Add Beneficiary'}
          </motion.button>
        </div>
      </form>
    </ModalShell>
  );
};
