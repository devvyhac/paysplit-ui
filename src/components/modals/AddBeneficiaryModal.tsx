import React, { useEffect, useState } from 'react';
import { apiFailure, banksApi, BENEFICIARY_CATEGORIES, beneficiariesApi } from '../../api/destinations';
import type { Bank } from '../../api/destinations';
import { useAppState } from '../../context/AppStateContext';
import { Beneficiary } from '../../types/paysplit';
import { ModalShell } from './ModalShell';

interface AddBeneficiaryModalProps {
  open: boolean;
  onClose: () => void;
  editingBeneficiary?: Beneficiary | null;
}

const CATEGORIES = BENEFICIARY_CATEGORIES.map((c) => c.label);

export const AddBeneficiaryModal: React.FC<AddBeneficiaryModalProps> = ({
  open,
  onClose,
  editingBeneficiary,
}) => {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingBeneficiary, open]);

  const bankChanged = !!editingBeneficiary && bankCode !== editingBeneficiary.bankCode;
  const accountTouched = accountNumber.length > 0;
  // The account holder is verified whenever bank details are new or changed.
  const needsResolve = (!editingBeneficiary || accountTouched || bankChanged);
  const selectedBank = banks.find((b) => b.code === bankCode);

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
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingBeneficiary ? 'Edit Beneficiary' : 'Add Beneficiary'}
      subtitle="Add an external Nigerian bank recipient for automated payouts"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Recipient / Entity Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Account holder name"
            className="w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Bank Name *</label>
            <select
              value={bankCode}
              onChange={(e) => {
                setBankCode(e.target.value);
                setResolvedName(null);
              }}
              className="w-full rounded-xl border border-[#E4E4E4] bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none"
            >
              {banks.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Account Number (10-digit NUBAN) *</label>
            <input
              type="text"
              required={!editingBeneficiary}
              maxLength={10}
              value={accountNumber}
              onChange={(e) => {
                setAccountNumber(e.target.value.replace(/\D/g, ''));
                setResolvedName(null);
              }}
              placeholder={editingBeneficiary ? `${editingBeneficiary.accountNumber} (unchanged)` : '0123456789'}
              className="w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none"
            />
          </div>
        </div>

        {banksError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{banksError}</div>
        )}

        {needsResolve && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleResolve()}
              disabled={resolving || accountNumber.length !== 10 || !bankCode}
              className="rounded-xl border border-[#24A0ED] px-3 py-2 text-xs font-semibold text-[#24A0ED] hover:bg-[#F4F9FF] disabled:opacity-50"
            >
              {resolving ? 'Verifying…' : 'Verify account'}
            </button>
            {resolvedName && (
              <span className="text-xs font-medium text-emerald-700">Account holder: {resolvedName}</span>
            )}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-[#E4E4E4] bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-[#E4E4E4] bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="flex-1 rounded-xl bg-[#24A0ED] py-2.5 text-sm font-semibold text-white hover:bg-[#1B8CD4] disabled:opacity-60"
          >
            {busy ? 'Saving…' : editingBeneficiary ? 'Save Changes' : 'Add Beneficiary'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
