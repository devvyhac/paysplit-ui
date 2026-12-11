import apiClient from './client';

export type NotificationType = 'salary_received' | 'payout_succeeded' | 'payout_failed' | 'payout_reversed' | 'split_partial' | 'split_skipped' | 'split_completed' | 'kyc_approved' | 'kyc_rejected' | 'kyc_reverification_required';

export interface AppNotification {
  id: string;
  type: NotificationType;
  // Null for identity verification results, which are not about money.
  amount_kobo: number | null;
  currency: string | null;
  transaction_id: string | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationPage {
  total: number;
  unread_count: number;
  limit: number;
  offset: number;
  items: AppNotification[];
}

export const NOTIFICATION_PAGE_SIZE = 20;

export const notificationsApi = {
  list: (offset = 0) =>
    apiClient.get<NotificationPage>('/notifications', {
      params: { limit: NOTIFICATION_PAGE_SIZE, offset },
    }),
  markRead: (id: string) => apiClient.post<AppNotification>(`/notifications/${id}/read`),
};
