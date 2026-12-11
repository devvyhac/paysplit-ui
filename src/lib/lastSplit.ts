import type { SplitPlanDto } from '../api/destinations';

/** Totals of the amounts stored on one split run. Failed, reversed and skipped lines moved nothing. */
export function summarizeSplit(run: SplitPlanDto | null) {
  const sum = (type: string) =>
    (run?.items ?? [])
      .filter((i) => i.destination_type === type && (i.status === 'success' || i.status === 'pending'))
      .reduce((total, i) => total + i.allocated_kobo, 0);
  const walletKobo = sum('wallet');
  const beneficiaryKobo = sum('beneficiary');
  return {
    /** What percentages of the run are a share of. */
    baseLabel: run?.source === 'balance' ? 'Balance' : 'Salary',
    baseKobo: run?.base_amount_kobo ?? 0,
    walletKobo,
    beneficiaryKobo,
    allocatedKobo: walletKobo + beneficiaryKobo,
    remainingKobo: run?.remaining_kobo ?? 0,
  };
}
