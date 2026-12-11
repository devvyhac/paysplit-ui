import apiClient from './client';
export const NOTIFICATION_PAGE_SIZE = 20;
export const notificationsApi = {
    list: (offset = 0) => apiClient.get('/notifications', {
        params: { limit: NOTIFICATION_PAGE_SIZE, offset },
    }),
    markRead: (id) => apiClient.post(`/notifications/${id}/read`),
};
