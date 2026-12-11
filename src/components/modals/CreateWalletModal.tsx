import React, { useEffect, useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { koboToNairaString, nairaToKobo } from '../../lib/money';
import { Wallet } from '../../types/paysplit';
import { ModalShell } from './ModalShell';

interface CreateWalletModalProps {
  open: boolean;
  onClose: () => void;
  editingWallet?: Wallet | null;
}

const CATEGORIES = ['Emergency', 'Vacation', 'Investment', 'Rent & Housing', 'Education', 'Savings', 'Bills'];

export const CreateWalletModal: React.FC<CreateWalletModalProps> = ({ open, onClose, editingWallet }) => {
  const { createWallet, updateWallet } = useAppState();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Emergency');
  const [targetInput, setTargetInput] = useState('1500000');
  const [noTarget, setNoTarget] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
  }, [editingWallet, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    const targetKobo = noTarget ? null : Math.max(0, nairaToKobo(targetInput)) || null;
    setBusy(true);
    setError(null);
    const result = editingWallet
      ? await updateWallet(editingWallet.id, { name, category, targetKobo })
      : await createWallet({ name, category, targetKobo });
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not save the wallet.');
      return;
    }
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingWallet ? 'Edit Wallet' : 'Create New Wallet'}
      subtitle="Organize automated salary allocations into dedicated savings buckets"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Wallet Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Children school fees"
              className="w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#24A0ED] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Select Category</label>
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

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Budget Target Amount (₦)</label>
            <input
              type="text"
              disabled={noTarget}
              value={noTarget ? '' : targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              placeholder="e.g. 1500000"
              className="w-full rounded-xl border border-[#E4E4E4] px-3 py-2.5 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-[#24A0ED] focus:outline-none"
            />
            <label className="mt-2 flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={noTarget}
                onChange={(e) => setNoTarget(e.target.checked)}
                className="rounded border-slate-300 text-[#24A0ED]"
              />
              No Targeted Amount
            </label>
          </div>

        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>
        )}

        <div className="flex items-center gap-3 pt-2">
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
            {busy ? 'Saving…' : editingWallet ? 'Save Wallet' : 'Create Wallet'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
