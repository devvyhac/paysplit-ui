import apiClient from './client';

/** `/admin` inspection reads. Amounts are integer kobo; every read is written to the audit log. */

export const KYC_STATUSES = [
  'not_started',
  'in_progress',
  'pending_review',
  'action_required',
  'approved',
  'rejected',
  'reverification_required',
] as const;

export const USER_STATUSES = ['active', 'suspended', 'disabled'] as const;

export interface AdminOverview {
  customers: number;
  /** Absent names mean zero, here and in the other `*_by_status` maps. */
  customers_by_kyc_status: Record<string, number>;
  salary_payments: {
    funding_provenance: 'simulated' | 'provider_verified' | 'unknown';
    status: 'credited' | 'unmatched';
    count: number;
    amount_kobo: number;
  }[];
  split_executions_by_status: Record<string, number>;
  transfers_by_status: Record<string, number>;
}

export interface AdminUser {
  id: string;
  email_masked: string;
  first_name: string;
  last_name: string;
  role: string;
  status: string;
  email_verified: boolean;
  country: string | null;
  phone_masked: string | null;
  kyc_status: string;
  kyc_tier: string;
  id_type: string | null;
  identifier_masked: string | null;
  salary_account: {
    status: string;
    bank_name: string | null;
    account_number_masked: string | null;
  } | null;
  created_at: string;
}

export const PAYMENT_STATUSES = ['credited', 'unmatched'] as const;
export const FUNDING_PROVENANCES = ['simulated', 'provider_verified', 'unknown'] as const;

export interface AdminSalaryPayment {
  id: string;
  /** Null, as is `email_masked`, for unmatched payments. */
  user_id: string | null;
  email_masked: string | null;
  amount_kobo: number;
  currency: string;
  status: string;
  funding_provenance: string;
  provider: string;
  provider_reference: string;
  account_number_masked: string;
  split_execution_id: string | null;
  split_status: string | null;
  paid_at: string;
  created_at: string;
}

export interface AuditEntry {
  id: string;
  created_at: string;
  /** Null for system entries such as reconciliation. */
  actor_user_id: string | null;
  actor_role: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  ip_address_masked: string | null;
  request_id: string | null;
  metadata: Record<string, unknown>;
}

export interface Page<T> {
  items: T[];
  next_cursor: string | null;
}

export const adminApi = {
  overview: (signal: AbortSignal) => apiClient.get<AdminOverview>('/admin/overview', { signal }),
  users: (params: { kyc_status?: string; status?: string; cursor?: string }, signal: AbortSignal) =>
    apiClient.get<Page<AdminUser>>('/admin/users', { params, signal }),
  salaryPayments: (
    params: { user_id?: string; status?: string; funding_provenance?: string; cursor?: string },
    signal: AbortSignal
  ) => apiClient.get<Page<AdminSalaryPayment>>('/admin/salary-payments', { params, signal }),
  auditLogs: (
    params: { action?: string; actor_user_id?: string; target_type?: string; target_id?: string; cursor?: string },
    signal: AbortSignal
  ) => apiClient.get<Page<AuditEntry>>('/admin/audit-logs', { params, signal }),
};
