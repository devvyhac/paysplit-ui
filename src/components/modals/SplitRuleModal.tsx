import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Minus, Plus, Users, Wallet } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { formatKobo, koboToNairaString, nairaToKobo } from '../../lib/money';
import { DestinationType, RuleType, SplitRule } from '../../types/paysplit';
import { ModalShell, ModalSuccessState } from './ModalShell';

interface SplitRuleModalProps {
  open: boolean;
  onClose: () => void;
  editingRule?: SplitRule | null;
  presetWalletId?: string;
  presetBeneficiaryId?: string;
}

const IOS_SPRING = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };
const IOS_TAP_TRANSITION = { type: 'spring' as const, stiffness: 500, damping: 35 };
const IOS_EASE = [0.22, 1, 0.36, 1] as const;

export const SplitRuleModal: React.FC<SplitRuleModalProps> = ({
  open,
  onClose,
  editingRule,
  presetWalletId,
  presetBeneficiaryId,
}) => {
  const navigate = useNavigate();
  const { state, saveRule } = useAppState();
  const [name, setName] = useState('');
  const [priority, setPriority] = useState(1);
  const [destinationType, setDestinationType] = useState<DestinationType>('WALLET');
  const [targetWalletId, setTargetWalletId] = useState('');
  const [beneficiaryId, setBeneficiaryId] = useState('');
  const [ruleType, setRuleType] = useState<RuleType>('FIXED_KOBO');
  const [valueInput, setValueInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [destMenuOpen, setDestMenuOpen] = useState(false);
  const [createdInfo, setCreatedInfo] = useState<{
    name: string;
    allocationLabel: string;
    destinationLabel: string;
    priority: number;
  } | null>(null);

  const destDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editingRule) {
      setName(editingRule.name);
      setPriority(editingRule.priority);
      setDestinationType(editingRule.destinationType);
      setTargetWalletId(editingRule.targetWalletId ?? state.wallets[0]?.id ?? '');
      setBeneficiaryId(editingRule.beneficiaryId ?? state.beneficiaries[0]?.id ?? '');
      setRuleType(editingRule.ruleType);
      setValueInput(
        editingRule.ruleType === 'FIXED_KOBO'
          ? koboToNairaString(editingRule.value).replace(/,/g, '')
          : String(editingRule.value)
      );
    } else {
      const nextPriority =
        state.rules.length > 0 ? Math.min(10, Math.max(...state.rules.map((r) => r.priority)) + 1) : 1;
      setName('');
      setPriority(nextPriority);
      if (presetBeneficiaryId) {
        setDestinationType('BENEFICIARY');
        setBeneficiaryId(presetBeneficiaryId);
        setTargetWalletId(state.wallets[0]?.id ?? '');
      } else {
        setDestinationType('WALLET');
        setTargetWalletId(presetWalletId ?? state.wallets[0]?.id ?? '');
        setBeneficiaryId(state.beneficiaries[0]?.id ?? '');
      }
      setRuleType('FIXED_KOBO');
      setValueInput('30000');
    }
    setError(null);
    setWarning(null);
    setBusy(false);
    setDestMenuOpen(false);
    setCreatedInfo(null);
  }, [editingRule, open, presetWalletId, presetBeneficiaryId, state.wallets, state.beneficiaries, state.rules.length]);

  useEffect(() => {
    if (!destMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (destDropdownRef.current && !destDropdownRef.current.contains(e.target as Node)) {
        setDestMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setDestMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [destMenuOpen]);

  const selectedWallet = useMemo(
    () => state.wallets.find((w) => w.id === targetWalletId) ?? null,
    [state.wallets, targetWalletId]
  );

  const selectedBeneficiary = useMemo(
    () => state.beneficiaries.find((b) => b.id === beneficiaryId) ?? null,
    [state.beneficiaries, beneficiaryId]
  );

  const valuePreview = useMemo(() => {
    const trimmed = valueInput.trim();
    if (ruleType === 'FIXED_KOBO') {
      const kobo = nairaToKobo(trimmed);
      if (kobo > 0) return { text: formatKobo(kobo), tone: 'sky' as const };
      return { text: 'Fixed NGN', tone: 'muted' as const };
    }
    const pct = Math.trunc(Number(trimmed));
    if (trimmed && Number.isFinite(pct) && pct >= 1 && pct <= 100) {
      return { text: `${pct}% of salary`, tone: 'sky' as const };
    }
    if (trimmed && Number.isFinite(pct) && pct > 100) {
      return { text: 'Max 100%', tone: 'rose' as const };
    }
    return { text: '1–100%', tone: 'muted' as const };
  }, [ruleType, valueInput]);

  const stepPriority = (delta: number) => {
    setPriority((prev) => Math.min(10, Math.max(1, prev + delta)));
  };

  const handlePriorityChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) {
      setPriority(1);
      return;
    }
    setPriority(Math.min(10, Math.max(1, Number(digits))));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setDestMenuOpen(false);
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Rule name is required.');
      return;
    }
    if (destinationType === 'WALLET' && !targetWalletId) {
      setError('Please select or create a wallet first.');
      return;
    }
    if (destinationType === 'BENEFICIARY' && !beneficiaryId) {
      setError('Please select or add a beneficiary first.');
      return;
    }

    let finalValue = 0;
    if (ruleType === 'FIXED_KOBO') {
      finalValue = nairaToKobo(valueInput);
      if (finalValue <= 0) {
        setError('Fixed amount must be greater than ₦0.');
        return;
      }
    } else {
      const pct = Math.trunc(Number(valueInput));
      if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
        setError('Percentage must be a whole number between 1 and 100.');
        return;
      }
      finalValue = pct;
    }

    const clampedPriority = Math.min(10, Math.max(1, priority));
    setBusy(true);
    const result = await saveRule({
      id: editingRule?.id,
      name: trimmedName,
      priority: clampedPriority,
      ruleType,
      value: finalValue,
      destinationType,
      targetWalletId: destinationType === 'WALLET' ? targetWalletId : undefined,
      beneficiaryId: destinationType === 'BENEFICIARY' ? beneficiaryId : undefined,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not save the rule.');
      return;
    }
    if (result.warning) {
      setWarning(result.warning);
      return;
    }
    if (editingRule) {
      onClose();
    } else {
      const allocationLabel =
        ruleType === 'FIXED_KOBO' ? formatKobo(finalValue) : `${finalValue}% of salary`;
      const destinationLabel =
        destinationType === 'WALLET'
          ? (selectedWallet?.name ?? 'selected wallet')
          : (selectedBeneficiary?.name ?? 'selected beneficiary');
      setCreatedInfo({
        name: trimmedName,
        allocationLabel,
        destinationLabel,
        priority: clampedPriority,
      });
    }
  };

  const successState: ModalSuccessState | null = createdInfo
    ? {
        title: 'Split Rule Added',
        message: `${createdInfo.name} (${createdInfo.allocationLabel} → ${createdInfo.destinationLabel}) is active at priority #${createdInfo.priority}.`,
        secondaryLabel: 'Close',
        onSecondary: onClose,
        primaryLabel: 'Go Home',
        onPrimary: () => {
          onClose();
          navigate('/dashboard');
        },
      }
    : null;

  const hasDestOptions =
    destinationType === 'WALLET' ? state.wallets.length > 0 : state.beneficiaries.length > 0;

  const destTriggerLabel =
    destinationType === 'WALLET'
      ? selectedWallet
        ? `${selectedWallet.name} (${formatKobo(selectedWallet.balanceKobo)})`
        : 'No wallets available — create a wallet first'
      : selectedBeneficiary
        ? `${selectedBeneficiary.name} (${selectedBeneficiary.bankName})`
        : 'No beneficiaries available — add one first';

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingRule ? 'Edit Split Rule' : 'Create Split Rule'}
      subtitle="Priority 1 executes first. Percentages are computed from original salary inflow."
      maxWidthClass="max-w-lg"
      successState={successState}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Rule Name + Priority Stepper */}
        <div className="grid grid-cols-12 gap-2.5 sm:grid-cols-3 sm:gap-3">
          <div className="col-span-8 sm:col-span-2">
            <label
              htmlFor="split-rule-name"
              className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs"
            >
              Rule Name *
            </label>
            <input
              id="split-rule-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Rent Reserve or Mom Allowance"
              className="w-full rounded-xl border border-[#EAEAEA] bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none sm:px-3 sm:py-2.5"
            />
          </div>

          <div className="col-span-4 sm:col-span-1">
            <label
              htmlFor="split-rule-priority"
              className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs"
            >
              Priority
            </label>
            <div className="flex items-center overflow-hidden rounded-xl border border-[#EAEAEA] bg-white transition-colors focus-within:border-[#24A0ED]">
              <motion.button
                type="button"
                aria-label="Decrease priority"
                whileTap={{ scale: 0.97, opacity: 0.72 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                disabled={priority <= 1}
                onClick={() => stepPriority(-1)}
                className="flex h-[46px] w-8 shrink-0 items-center justify-center text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 sm:h-[42px]"
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={2.4} />
              </motion.button>
              <input
                id="split-rule-priority"
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
                className="w-full min-w-0 bg-transparent py-2.5 text-center text-sm font-semibold tabular-nums text-slate-900 focus:outline-none"
              />
              <motion.button
                type="button"
                aria-label="Increase priority"
                whileTap={{ scale: 0.97, opacity: 0.72 }}
                transition={IOS_TAP_TRANSITION}
                style={{ willChange: 'transform, opacity' }}
                disabled={priority >= 10}
                onClick={() => stepPriority(1)}
                className="flex h-[46px] w-8 shrink-0 items-center justify-center text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 sm:h-[42px]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
              </motion.button>
            </div>
          </div>
        </div>

        {/* Destination Type Cards */}
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs">
            Destination Type *
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.78 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => {
                setDestinationType('WALLET');
                setDestMenuOpen(false);
                if (error) setError(null);
              }}
              className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors ${
                destinationType === 'WALLET'
                  ? 'border-slate-900 bg-[#F8FBFF]'
                  : 'border-[#E4E4E4] bg-white hover:bg-slate-50'
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  destinationType === 'WALLET'
                    ? 'bg-[#E6F4FD] text-[#24A0ED]'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Wallet className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold leading-snug text-slate-900">Move to Wallet</div>
                <div className="mt-0.5 text-[11px] leading-tight text-slate-500">
                  <span className="sm:hidden">Internal savings</span>
                  <span className="hidden sm:inline">Internal savings bucket</span>
                </div>
              </div>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97, opacity: 0.78 }}
              transition={IOS_TAP_TRANSITION}
              style={{ willChange: 'transform, opacity' }}
              onClick={() => {
                setDestinationType('BENEFICIARY');
                setDestMenuOpen(false);
                if (error) setError(null);
              }}
              className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors ${
                destinationType === 'BENEFICIARY'
                  ? 'border-slate-900 bg-[#F8FBFF]'
                  : 'border-[#E4E4E4] bg-white hover:bg-slate-50'
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  destinationType === 'BENEFICIARY'
                    ? 'bg-[#E6F4FD] text-[#24A0ED]'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold leading-snug text-slate-900">
                  Send to Beneficiary
                </div>
                <div className="mt-0.5 text-[11px] leading-tight text-slate-500">
                  <span className="sm:hidden">External payout</span>
                  <span className="hidden sm:inline">External bank payout</span>
                </div>
              </div>
            </motion.button>
          </div>
        </div>

        {/* Custom Animated Destination Selector */}
        <div ref={destDropdownRef} className="relative">
          <label className="mb-1.5 block text-[13px] font-medium text-slate-700 sm:text-xs">
            {destinationType === 'WALLET' ? 'Select Wallet *' : 'Select Beneficiary *'}
          </label>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97, opacity: 0.78 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            disabled={!hasDestOptions}
            aria-haspopup="listbox"
            aria-expanded={destMenuOpen}
            onClick={() => setDestMenuOpen((v) => !v)}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-3 text-sm transition-colors focus:border-[#24A0ED] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 sm:px-3 sm:py-2.5 ${
              destMenuOpen
                ? 'border-[#24A0ED] ring-2 ring-[#24A0ED]/15 text-slate-900'
                : 'border-[#EAEAEA] text-slate-900'
            }`}
          >
            <span className="truncate text-left">{destTriggerLabel}</span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                destMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </motion.button>

          <AnimatePresence>
            {destMenuOpen && hasDestOptions && (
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
                  {destinationType === 'WALLET'
                    ? state.wallets.map((w) => {
                        const active = w.id === targetWalletId;
                        return (
                          <motion.button
                            key={w.id}
                            type="button"
                            role="option"
                            aria-selected={active}
                            whileTap={{ scale: 0.97, opacity: 0.76 }}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            onClick={() => {
                              setTargetWalletId(w.id);
                              setDestMenuOpen(false);
                              if (error) setError(null);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                              active
                                ? 'bg-[#F4F9FF] font-semibold text-slate-900'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate">{w.name}</div>
                              <div className="text-[11px] font-normal tabular-nums text-slate-500">
                                Current bal: {formatKobo(w.balanceKobo)}
                              </div>
                            </div>
                            {active && <Check className="h-4 w-4 shrink-0 text-[#24A0ED]" strokeWidth={2.4} />}
                          </motion.button>
                        );
                      })
                    : state.beneficiaries.map((b) => {
                        const active = b.id === beneficiaryId;
                        return (
                          <motion.button
                            key={b.id}
                            type="button"
                            role="option"
                            aria-selected={active}
                            whileTap={{ scale: 0.97, opacity: 0.76 }}
                            transition={IOS_TAP_TRANSITION}
                            style={{ willChange: 'transform, opacity' }}
                            onClick={() => {
                              setBeneficiaryId(b.id);
                              setDestMenuOpen(false);
                              if (error) setError(null);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                              active
                                ? 'bg-[#F4F9FF] font-semibold text-slate-900'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate">{b.name}</div>
                              <div className="text-[11px] font-normal text-slate-500">{b.bankName}</div>
                            </div>
                            {active && <Check className="h-4 w-4 shrink-0 text-[#24A0ED]" strokeWidth={2.4} />}
                          </motion.button>
                        );
                      })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Allocation Method & Value */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="split-rule-value"
              className="block text-[13px] font-medium text-slate-700 sm:text-xs"
            >
              Allocation Method &amp; Value *
            </label>
            <AnimatePresence initial={false} mode="wait">
              <motion.span
                key={`${ruleType}-${valuePreview.tone}-${valuePreview.text}`}
                initial={{ opacity: 0, y: -2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -2 }}
                transition={{ duration: 0.16, ease: IOS_EASE }}
                className={`text-[11px] tabular-nums ${
                  valuePreview.tone === 'sky'
                    ? 'font-semibold text-[#24A0ED]'
                    : valuePreview.tone === 'rose'
                      ? 'font-semibold text-rose-600'
                      : 'font-medium text-slate-400'
                }`}
              >
                {valuePreview.text}
              </motion.span>
            </AnimatePresence>
          </div>

          <div className="mb-2.5 grid w-full grid-cols-2 rounded-xl border border-[#E4E4E4] bg-slate-50 p-1 sm:mb-2 sm:inline-grid sm:w-auto">
            {(
              [
                { id: 'FIXED_KOBO' as const, label: 'Fixed Amount (₦)' },
                { id: 'PERCENT_OF_SALARY' as const, label: 'Percentage (%)' },
              ] as const
            ).map((opt) => {
              const active = ruleType === opt.id;
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  whileTap={{ scale: 0.97, opacity: 0.78 }}
                  transition={IOS_TAP_TRANSITION}
                  style={{ willChange: 'transform, opacity' }}
                  onClick={() => {
                    setRuleType(opt.id);
                    if (error) setError(null);
                  }}
                  className={`relative rounded-lg px-3 py-2 text-xs transition-colors sm:py-1.5 ${
                    active ? 'font-semibold text-slate-900' : 'font-medium text-slate-500'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="split-rule-type-pill"
                      transition={IOS_SPRING}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </motion.button>
              );
            })}
          </div>

          <div className="relative">
            {ruleType === 'FIXED_KOBO' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-400"
              >
                ₦
              </span>
            )}
            <input
              id="split-rule-value"
              type="text"
              inputMode={ruleType === 'FIXED_KOBO' ? 'decimal' : 'numeric'}
              required
              value={valueInput}
              onChange={(e) => {
                setValueInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder={ruleType === 'FIXED_KOBO' ? 'e.g. 50000' : 'e.g. 20'}
              className={`w-full rounded-xl border border-[#EAEAEA] bg-white py-3 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#24A0ED] focus:outline-none sm:py-2.5 ${
                ruleType === 'FIXED_KOBO' ? 'pl-8 pr-3.5 sm:pr-3' : 'pl-3.5 pr-9 sm:pl-3'
              }`}
            />
            {ruleType === 'PERCENT_OF_SALARY' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm font-semibold text-slate-400"
              >
                %
              </span>
            )}
          </div>
        </div>

        {/* Inline Error Banner */}
        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key="split-rule-error"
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

        {/* Inline Warning Banner */}
        <AnimatePresence initial={false}>
          {warning && (
            <motion.div
              key="split-rule-warning"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: IOS_EASE }}
              className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-800"
            >
              {warning}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Equal-Width Footer Actions */}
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
            type={warning ? 'button' : 'submit'}
            whileTap={{ scale: 0.97, opacity: 0.78 }}
            transition={IOS_TAP_TRANSITION}
            style={{ willChange: 'transform, opacity' }}
            onClick={warning ? onClose : undefined}
            disabled={busy}
            className="rounded-xl bg-[#24A0ED] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B8CD4] disabled:opacity-60 sm:py-2.5"
          >
            {warning ? 'Done' : busy ? 'Saving…' : editingRule ? 'Save Rule' : 'Add Split Rule'}
          </motion.button>
        </div>
      </form>
    </ModalShell>
  );
};
