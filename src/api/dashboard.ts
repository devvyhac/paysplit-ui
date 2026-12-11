import apiClient from './client';

/** `GET /dashboard`. Amounts are integer kobo; the money totals cover the account's whole life. */
export interface DashboardSummary {
  currency: string;
  salary_received_kobo: number;
  allocated_kobo: number;
  wallet_allocated_kobo: number;
  beneficiary_paid_kobo: number;
  pending_payouts_kobo: number;
  wallet_returned_kobo: number;
  remaining_salary_kobo: number;
  total_wallet_balance_kobo: number;
  wallets: { id: string; name: string; category: string; balance_kobo: number }[];
  expected_salary_day: number | null;
  next_expected_salary_date: string | null;
  /** The latest expected salary date, when no salary has arrived for it. */
  salary_awaited_since: string | null;
  /** What a Run Now preview would offer when the dashboard was read. */
  run_now: {
    available: boolean;
    source: 'salary' | 'balance' | null;
    amount_kobo: number;
    blockers: string[];
  };
  /** Setup the user still has to do. */
  prompts: { code: string; message: string }[];
}

export const dashboardApi = {
  get: () => apiClient.get<DashboardSummary>('/dashboard'),
};
