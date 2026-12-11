import { isAxiosError } from 'axios';
import apiClient from './client';
export const salaryAccountApi = {
    balance: (signal) => apiClient.get('/salary-account/balance', { signal }),
    get: (signal) => apiClient.get('/salary-account', { signal }),
    provision: (signal) => apiClient.post('/salary-account', undefined, { signal }),
};
export function salaryAccountError(error) {
    if (isAxiosError(error)) {
        return { status: error.response?.status, code: error.response?.data?.error?.code };
    }
    return {};
}
