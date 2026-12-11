import { isAxiosError } from 'axios';
import apiClient from './client';
export const customerApi = {
    get: () => apiClient.get('/me'),
    exportData: () => apiClient.get('/me/export'),
    saveNames: (first_name, last_name) => apiClient.patch('/me', { first_name, last_name }),
    saveProfile: (profile) => apiClient.put('/me/profile', profile),
    getKyc: () => apiClient.get('/kyc/status'),
    startKyc: (id_type, identifier, selfie_image) => apiClient.post('/kyc/start', { id_type, identifier, selfie_image }),
    submitCode: (code) => apiClient.post('/kyc/submit-code', { code }),
    submitLiveness: (selfie_image) => apiClient.post('/kyc/liveness', { selfie_image }),
};
export function customerError(error, fallback) {
    return isAxiosError(error)
        ? error.response?.data?.error?.message || fallback
        : fallback;
}
export function kycProfilePatch(status) {
    const approved = status.overall_status === 'approved';
    return {
        kycStatus: approved ? 'VERIFIED' : 'UNVERIFIED',
        kycTier: status.tier,
        kycIdType: status.id_type === 'bvn' ? 'BVN' : status.id_type === 'nin' ? 'NIN' : undefined,
        kycLast4: status.identifier_last4 ?? undefined,
    };
}
/** The signed-in user exactly as the backend describes them. */
export async function fetchUserProfile() {
    const [me, kyc] = await Promise.all([customerApi.get(), customerApi.getKyc().catch(() => null)]);
    return {
        id: me.id,
        role: me.role,
        firstName: me.first_name,
        lastName: me.last_name,
        email: me.email,
        phone: me.profile?.phone ?? '',
        memberSince: new Date(me.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        kycStatus: 'UNVERIFIED',
        kycTier: '',
        expectedPaydayDay: me.profile?.expected_salary_day ?? null,
        nextSalaryDate: me.profile?.next_expected_salary_date ?? null,
        ...(kyc ? kycProfilePatch(kyc) : {}),
    };
}
