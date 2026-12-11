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
];
export const USER_STATUSES = ['active', 'suspended', 'disabled'];
export const PAYMENT_STATUSES = ['credited', 'unmatched'];
export const FUNDING_PROVENANCES = ['simulated', 'provider_verified', 'unknown'];
export const adminApi = {
    overview: (signal) => apiClient.get('/admin/overview', { signal }),
    users: (params, signal) => apiClient.get('/admin/users', { params, signal }),
    salaryPayments: (params, signal) => apiClient.get('/admin/salary-payments', { params, signal }),
    auditLogs: (params, signal) => apiClient.get('/admin/audit-logs', { params, signal }),
};
