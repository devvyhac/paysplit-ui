import { isAxiosError } from 'axios';
import apiClient from './client';
export function apiFailure(error, fallback) {
    if (isAxiosError(error)) {
        const body = error.response?.data?.error;
        return {
            status: error.response?.status,
            code: body?.code,
            message: body?.message || fallback,
            retryable: body?.retryable === true,
        };
    }
    return { message: fallback, retryable: false };
}
// ---------------------------------------------------------------------------
// Category and colour mapping (UI labels <-> backend enums)
// ---------------------------------------------------------------------------
const WALLET_CATEGORY_TO_API = {
    Emergency: 'emergency',
    Vacation: 'travel',
    Investment: 'investment',
    'Rent & Housing': 'rent',
    Education: 'education',
    Savings: 'savings',
    Bills: 'bills',
};
const WALLET_CATEGORY_FROM_API = {
    emergency: 'Emergency',
    travel: 'Vacation',
    investment: 'Investment',
    rent: 'Rent & Housing',
    education: 'Education',
    savings: 'Savings',
    bills: 'Bills',
    other: 'Other',
};
export const walletCategoryToApi = (label) => WALLET_CATEGORY_TO_API[label] ?? 'other';
export const walletCategoryFromApi = (value) => WALLET_CATEGORY_FROM_API[value] ?? 'Other';
export const BENEFICIARY_CATEGORIES = [
    { value: 'family', label: 'Family Support' },
    { value: 'personal', label: 'Personal' },
    { value: 'rent', label: 'Rent & Housing' },
    { value: 'utilities', label: 'Utilities' },
    { value: 'education', label: 'Education' },
    { value: 'bills', label: 'Bills' },
    { value: 'other', label: 'Other' },
];
export const beneficiaryCategoryToApi = (label) => BENEFICIARY_CATEGORIES.find((c) => c.label === label)?.value ?? 'other';
export const beneficiaryCategoryFromApi = (value) => BENEFICIARY_CATEGORIES.find((c) => c.value === value)?.label ?? 'Other';
const COLORS = ['green', 'red', 'purple', 'blue', 'amber'];
/** Decoration only: derived from the id, so it is the same everywhere without being stored. */
function walletColor(id) {
    let hash = 0;
    for (const ch of id)
        hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return COLORS[hash % COLORS.length];
}
// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------
export function mapWallet(dto) {
    return {
        id: dto.id,
        name: dto.name,
        category: walletCategoryFromApi(dto.category),
        balanceKobo: dto.balance_kobo,
        targetKobo: dto.target_amount_kobo,
        totalAllocatedKobo: dto.total_allocated_kobo,
        totalMovedBackKobo: dto.total_moved_back_kobo,
        color: walletColor(dto.id),
        createdAt: dto.created_at,
    };
}
export function mapBeneficiary(dto) {
    return {
        id: dto.id,
        name: dto.name,
        bankName: dto.bank_name,
        bankCode: dto.bank_code,
        accountName: dto.account_name,
        accountNumber: dto.account_number_masked,
        category: beneficiaryCategoryFromApi(dto.category),
        totalSentKobo: dto.total_sent_kobo,
        createdAt: dto.created_at,
    };
}
export function mapRule(dto) {
    const ruleType = dto.method === 'fixed' ? 'FIXED_KOBO' : 'PERCENT_OF_SALARY';
    const status = dto.status === 'active' ? 'ACTIVE' : 'PAUSED';
    return {
        id: dto.id,
        name: dto.name,
        priority: dto.priority,
        ruleType,
        // Percentages travel as basis points; the UI works in whole percent.
        value: ruleType === 'FIXED_KOBO' ? dto.value : dto.value / 100,
        destinationType: dto.destination_type === 'wallet' ? 'WALLET' : 'BENEFICIARY',
        targetWalletId: dto.wallet_id ?? undefined,
        beneficiaryId: dto.beneficiary_id ?? undefined,
        status,
        backendStatus: dto.status,
        createdAt: dto.created_at,
        updatedAt: dto.updated_at,
    };
}
const KIND = {
    salary_received: 'SALARY_INFLOW',
    wallet_allocation: 'WALLET_SPLIT',
    beneficiary_transfer: 'BENEFICIARY_PAYOUT',
    wallet_to_salary: 'WALLET_TO_SALARY',
};
function txStatus(status) {
    if (status === 'success')
        return 'Success';
    if (status === 'failed' || status === 'reversed')
        return 'Failed';
    return 'Pending';
}
export function mapTransaction(dto) {
    const kind = KIND[dto.type];
    const inflow = kind === 'SALARY_INFLOW' || kind === 'WALLET_TO_SALARY';
    return {
        id: dto.id,
        reference: dto.reference,
        destinationLabel: dto.description || dto.destination,
        category: kind === 'SALARY_INFLOW' ? 'Salary' : kind === 'WALLET_SPLIT' ? 'Wallet' : 'Transfer',
        kind,
        walletId: dto.wallet_id ?? undefined,
        beneficiaryId: dto.beneficiary_id ?? undefined,
        dateIso: dto.occurred_at,
        status: txStatus(dto.status),
        amountKobo: dto.amount_kobo,
        signedDisplayKobo: inflow ? dto.amount_kobo : -dto.amount_kobo,
    };
}
// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------
async function allPages(path) {
    const items = [];
    let cursor = null;
    for (let i = 0; i < 20; i += 1) {
        const page = await apiClient.get(path, {
            params: { limit: 100, ...(cursor ? { cursor } : {}) },
        });
        items.push(...page.items);
        cursor = page.next_cursor;
        if (!cursor)
            break;
    }
    return items;
}
export const walletsApi = {
    list: async () => (await allPages('/wallets')).map(mapWallet),
    create: async (input) => mapWallet(await apiClient.post('/wallets', {
        name: input.name.trim(),
        category: walletCategoryToApi(input.category),
        target_amount_kobo: input.targetKobo,
    })),
    update: async (id, input) => mapWallet(await apiClient.patch(`/wallets/${id}`, {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.category !== undefined ? { category: walletCategoryToApi(input.category) } : {}),
        ...(input.targetKobo !== undefined ? { target_amount_kobo: input.targetKobo } : {}),
    })),
    archive: (id) => apiClient.delete(`/wallets/${id}`),
    moveToSalary: (id, amountKobo, idempotencyKey) => apiClient.post(`/wallets/${id}/move-to-salary`, { amount_kobo: amountKobo }, { headers: { 'Idempotency-Key': idempotencyKey } }),
};
export const banksApi = {
    list: async () => (await apiClient.get('/banks')).banks,
};
export const beneficiariesApi = {
    resolve: (bankCode, accountNumber) => apiClient.post('/beneficiaries/resolve', {
        bank_code: bankCode,
        account_number: accountNumber,
    }),
    list: async () => (await allPages('/beneficiaries')).map(mapBeneficiary),
    create: async (input) => mapBeneficiary(await apiClient.post('/beneficiaries', {
        name: input.name.trim(),
        category: beneficiaryCategoryToApi(input.category),
        bank_code: input.bankCode,
        bank_name: input.bankName,
        account_number: input.accountNumber,
    })),
    update: async (id, input) => mapBeneficiary(await apiClient.patch(`/beneficiaries/${id}`, {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.category !== undefined ? { category: beneficiaryCategoryToApi(input.category) } : {}),
        ...(input.bankCode !== undefined ? { bank_code: input.bankCode } : {}),
        ...(input.bankName !== undefined ? { bank_name: input.bankName } : {}),
        ...(input.accountNumber !== undefined ? { account_number: input.accountNumber } : {}),
    })),
    remove: (id) => apiClient.delete(`/beneficiaries/${id}`),
};
function ruleBody(input) {
    const wallet = input.destinationType === 'WALLET';
    return {
        name: input.name.trim(),
        destination_type: wallet ? 'wallet' : 'beneficiary',
        wallet_id: wallet ? input.targetWalletId : null,
        beneficiary_id: wallet ? null : input.beneficiaryId,
        method: input.ruleType === 'FIXED_KOBO' ? 'fixed' : 'percentage',
        value: input.ruleType === 'FIXED_KOBO' ? input.value : Math.round(input.value * 100),
        priority: input.priority,
    };
}
export const rulesApi = {
    list: async () => (await apiClient.get('/rules')).filter((r) => r.status !== 'deleted').map(mapRule),
    create: async (input) => mapRule(await apiClient.post('/rules', ruleBody(input))),
    update: async (id, input) => mapRule(await apiClient.patch(`/rules/${id}`, ruleBody(input))),
    transition: async (id, action) => mapRule(await apiClient.post(`/rules/${id}/${action}`)),
    remove: (id) => apiClient.delete(`/rules/${id}`),
};
export const transactionsApi = {
    get: async (id) => mapTransaction(await apiClient.get(`/transactions/${encodeURIComponent(id)}`)),
    list: async () => {
        // Every page, so that screens adding up history see all of it.
        const items = [];
        for (let offset = 0;; offset += 100) {
            const page = await apiClient.get('/transactions', {
                params: { limit: 100, offset },
            });
            items.push(...page.items);
            if (page.items.length < 100)
                return items.map(mapTransaction);
        }
    },
};
export const splitsApi = {
    /** Recent runs with a bank payout still pending, failed or reversed, with their items. */
    runsNeedingAttention: async () => {
        const recent = await apiClient.get('/splits', {
            params: { limit: 10 },
        });
        const details = await Promise.all(recent.items
            .filter((run) => run.status !== 'successful')
            .map((run) => apiClient.get(`/splits/${run.id}`)));
        return details.filter((run) => run.items.some((i) => i.destination_type === 'beneficiary' && ['pending', 'failed', 'reversed'].includes(i.status)));
    },
    /** The newest split run with its stored per-rule amounts, or null before the first run. */
    latestRun: async () => {
        const { items } = await apiClient.get('/splits', { params: { limit: 1 } });
        return items.length ? apiClient.get(`/splits/${items[0].id}`) : null;
    },
    retryFailed: (executionId) => apiClient.post(`/splits/${executionId}/retry-failed`),
    /** The server picks: the oldest unsplit salary, or the leftover balance when there is none. */
    preview: () => apiClient.post('/splits/preview', {}),
    runNow: (plan, idempotencyKey) => apiClient.post('/splits/run-now', plan.source === 'balance'
        ? { plan_token: plan.plan_token, confirm: true }
        : { salary_payment_id: plan.salary_payment_id, confirm: true }, { headers: { 'Idempotency-Key': idempotencyKey } }),
};
export const BLOCKER_MESSAGES = {
    KYC_REQUIRED: 'Complete identity verification to run splits.',
    ACCOUNT_INACTIVE: 'Your salary account is not active yet.',
    NO_ALLOCATIONS: 'No active split rule can allocate funds from this salary.',
    FUNDING_MODE_MISMATCH: 'This payment cannot be split in the current funding mode.',
    PAYOUT_PROVIDER_UNAVAILABLE: 'Bank payouts are unavailable right now.',
};
