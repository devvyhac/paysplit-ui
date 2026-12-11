import apiClient from './client';
const path = '/admin/simulated-pay-ins';
export const adminSimulatedPayIns = {
    customers: (signal) => apiClient.get(path + '/customers', { signal }),
    customer: (id, signal) => apiClient.get(path + '/customers/' + encodeURIComponent(id), { signal }),
    submit: (input, key) => apiClient.post(path, input, { headers: { 'Idempotency-Key': key } }),
    status: (reference) => apiClient.get(path + '/' + encodeURIComponent(reference)),
    replay: (reference) => apiClient.post(path + '/' + encodeURIComponent(reference) + '/replay'),
};
