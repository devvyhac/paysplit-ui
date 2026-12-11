import { isAxiosError } from 'axios';
import apiClient from './client';
import type {
  Beneficiary,
  LedgerTransaction,
  RuleStatus,
  RuleType,
  SplitRule,
  TransactionKind,
  TransactionStatus,
  Wallet,
  WalletColor,
} from '../types/paysplit';

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

export interface ApiFailure {
  status?: number;
  code?: string;
  message: string;
  retryable: boolean;
}

export function apiFailure(error: unknown, fallback: string): ApiFailure {
  if (isAxiosError<{ error?: { code?: string; message?: string; retryable?: boolean } }>(error)) {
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
// Wire types
// ---------------------------------------------------------------------------

interface ExistingRule {
  id: string;
  status: string;
}

interface WalletDto {
  id: string;
  name: string;
  category: string;
  description: string | null;
  target_amount_kobo: number | null;
  balance_kobo: number;
  total_allocated_kobo: number;
  total_moved_back_kobo: number;
  currency: string;
  existing_rule: ExistingRule | null;
  created_at: string;
}

interface BeneficiaryDto {
  id: string;
  name: string;
  category: string;
  bank_code: string;
  bank_name: string;
  account_number_masked: string;
  account_last4: string;
  account_name: string;
  existing_rule: ExistingRule | null;
  created_at: string;
  total_sent_kobo: number;
}

interface RuleDto {
  id: string;
  name: string;
  destination_type: 'wallet' | 'beneficiary';
  wallet_id: string | null;
  beneficiary_id: string | null;
  method: 'fixed' | 'percentage';
  value: number;
  priority: number;
  status: 'draft' | 'active' | 'paused' | 'deleted';
  created_at: string;
  updated_at: string;
}

interface TransactionDto {
  id: string;
  type: 'salary_received' | 'wallet_allocation' | 'beneficiary_transfer' | 'wallet_to_salary';
  reference: string;
  description: string;
  destination: string;
  status: string;
  amount_kobo: number;
  occurred_at: string;
  wallet_id: string | null;
  beneficiary_id: string | null;
}

interface Page<T> {
  items: T[];
  next_cursor: string | null;
}

export interface Bank {
  name: string;
  code: string;
  slug: string;
}

export interface ResolvedAccount {
  account_number: string;
  account_name: string;
  bank_code: string;
}

// ---------------------------------------------------------------------------
// Category and colour mapping (UI labels <-> backend enums)
// ---------------------------------------------------------------------------

const WALLET_CATEGORY_TO_API: Record<string, string> = {
  Emergency: 'emergency',
  Vacation: 'travel',
  Investment: 'investment',
  'Rent & Housing': 'rent',
  Education: 'education',
  Savings: 'savings',
  Bills: 'bills',
};
const WALLET_CATEGORY_FROM_API: Record<string, string> = {
  emergency: 'Emergency',
  travel: 'Vacation',
  investment: 'Investment',
  rent: 'Rent & Housing',
  education: 'Education',
  savings: 'Savings',
  bills: 'Bills',
  other: 'Other',
};

export const walletCategoryToApi = (label: string) => WALLET_CATEGORY_TO_API[label] ?? 'other';
export const walletCategoryFromApi = (value: string) => WALLET_CATEGORY_FROM_API[value] ?? 'Other';

export const BENEFICIARY_CATEGORIES = [
  { value: 'family', label: 'Family Support' },
  { value: 'personal', label: 'Personal' },
  { value: 'rent', label: 'Rent & Housing' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'education', label: 'Education' },
  { value: 'bills', label: 'Bills' },
  { value: 'other', label: 'Other' },
] as const;

export const beneficiaryCategoryToApi = (label: string) =>
  BENEFICIARY_CATEGORIES.find((c) => c.label === label)?.value ?? 'other';
export const beneficiaryCategoryFromApi = (value: string) =>
  BENEFICIARY_CATEGORIES.find((c) => c.value === value)?.label ?? 'Other';

const COLORS: WalletColor[] = ['green', 'red', 'purple', 'blue', 'amber'];

/** Decoration only: derived from the id, so it is the same everywhere without being stored. */
function walletColor(id: string): WalletColor {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------

export function mapWallet(dto: WalletDto): Wallet {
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

export function mapBeneficiary(dto: BeneficiaryDto): Beneficiary {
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

export function mapRule(dto: RuleDto): SplitRule {
  const ruleType: RuleType = dto.method === 'fixed' ? 'FIXED_KOBO' : 'PERCENT_OF_SALARY';
  const status: RuleStatus = dto.status === 'active' ? 'ACTIVE' : 'PAUSED';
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

const KIND: Record<TransactionDto['type'], TransactionKind> = {
  salary_received: 'SALARY_INFLOW',
  wallet_allocation: 'WALLET_SPLIT',
  beneficiary_transfer: 'BENEFICIARY_PAYOUT',
  wallet_to_salary: 'WALLET_TO_SALARY',
};

function txStatus(status: string): TransactionStatus {
  if (status === 'success') return 'Success';
  if (status === 'failed' || status === 'reversed') return 'Failed';
  return 'Pending';
}

export function mapTransaction(dto: TransactionDto): LedgerTransaction {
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

async function allPages<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 20; i += 1) {
    const page: Page<T> = await apiClient.get<Page<T>>(path, {
      params: { limit: 100, ...(cursor ? { cursor } : {}) },
    });
    items.push(...page.items);
    cursor = page.next_cursor;
    if (!cursor) break;
  }
  return items;
}

export interface WalletInput {
  name: string;
  category: string;
  targetKobo: number | null;
}

export const walletsApi = {
  list: async () => (await allPages<WalletDto>('/wallets')).map(mapWallet),
  create: async (input: WalletInput) =>
    mapWallet(
      await apiClient.post<WalletDto>('/wallets', {
        name: input.name.trim(),
        category: walletCategoryToApi(input.category),
        target_amount_kobo: input.targetKobo,
      })
    ),
  update: async (id: string, input: Partial<WalletInput>) =>
    mapWallet(
      await apiClient.patch<WalletDto>(`/wallets/${id}`, {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.category !== undefined ? { category: walletCategoryToApi(input.category) } : {}),
        ...(input.targetKobo !== undefined ? { target_amount_kobo: input.targetKobo } : {}),
      })
    ),
  archive: (id: string) => apiClient.delete<WalletDto>(`/wallets/${id}`),
  moveToSalary: (id: string, amountKobo: number, idempotencyKey: string) =>
    apiClient.post<{ ledger_transaction_id: string }>(
      `/wallets/${id}/move-to-salary`,
      { amount_kobo: amountKobo },
      { headers: { 'Idempotency-Key': idempotencyKey } }
    ),
};

export interface BeneficiaryInput {
  name: string;
  category: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
}

export const banksApi = {
  list: async () => (await apiClient.get<{ banks: Bank[] }>('/banks')).banks,
};

export const beneficiariesApi = {
  resolve: (bankCode: string, accountNumber: string) =>
    apiClient.post<ResolvedAccount>('/beneficiaries/resolve', {
      bank_code: bankCode,
      account_number: accountNumber,
    }),
  list: async () => (await allPages<BeneficiaryDto>('/beneficiaries')).map(mapBeneficiary),
  create: async (input: BeneficiaryInput) =>
    mapBeneficiary(
      await apiClient.post<BeneficiaryDto>('/beneficiaries', {
        name: input.name.trim(),
        category: beneficiaryCategoryToApi(input.category),
        bank_code: input.bankCode,
        bank_name: input.bankName,
        account_number: input.accountNumber,
      })
    ),
  update: async (id: string, input: Partial<BeneficiaryInput>) =>
    mapBeneficiary(
      await apiClient.patch<BeneficiaryDto>(`/beneficiaries/${id}`, {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.category !== undefined ? { category: beneficiaryCategoryToApi(input.category) } : {}),
        ...(input.bankCode !== undefined ? { bank_code: input.bankCode } : {}),
        ...(input.bankName !== undefined ? { bank_name: input.bankName } : {}),
        ...(input.accountNumber !== undefined ? { account_number: input.accountNumber } : {}),
      })
    ),
  remove: (id: string) => apiClient.delete<BeneficiaryDto>(`/beneficiaries/${id}`),
};

export interface RuleInput {
  name: string;
  priority: number;
  ruleType: RuleType;
  value: number;
  destinationType: 'WALLET' | 'BENEFICIARY';
  targetWalletId?: string;
  beneficiaryId?: string;
}

function ruleBody(input: RuleInput) {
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
  list: async () =>
    (await apiClient.get<RuleDto[]>('/rules')).filter((r) => r.status !== 'deleted').map(mapRule),
  create: async (input: RuleInput) => mapRule(await apiClient.post<RuleDto>('/rules', ruleBody(input))),
  update: async (id: string, input: RuleInput) =>
    mapRule(await apiClient.patch<RuleDto>(`/rules/${id}`, ruleBody(input))),
  transition: async (id: string, action: 'activate' | 'pause' | 'resume') =>
    mapRule(await apiClient.post<RuleDto>(`/rules/${id}/${action}`)),
  remove: (id: string) => apiClient.delete<RuleDto>(`/rules/${id}`),
};

export const transactionsApi = {
  get: async (id: string) =>
    mapTransaction(await apiClient.get<TransactionDto>(`/transactions/${encodeURIComponent(id)}`)),
  list: async () => {
    // Every page, so that screens adding up history see all of it.
    const items: TransactionDto[] = [];
    for (let offset = 0; ; offset += 100) {
      const page = await apiClient.get<{ items: TransactionDto[] }>('/transactions', {
        params: { limit: 100, offset },
      });
      items.push(...page.items);
      if (page.items.length < 100) return items.map(mapTransaction);
    }
  },
};

// ---------------------------------------------------------------------------
// Splits
// ---------------------------------------------------------------------------

export interface SplitItemDto {
  ordinal: number;
  rule_id: string;
  rule_name?: string | null;
  method?: string | null;
  rule_value?: number | null;
  destination_name?: string | null;
  /** Wallet category, or "Bank ••••1234" for a beneficiary. */
  destination_detail?: string | null;
  /** Live wallet balance (null for beneficiaries). */
  destination_balance_kobo?: number | null;
  destination_balance_after_kobo?: number | null;
  destination_type: string;
  destination_id: string;
  requested_kobo: number;
  available_before_kobo: number;
  allocated_kobo: number;
  status: string;
  reason: string | null;
  /** A failed payout that "retry failed" would send again. */
  retryable: boolean;
}

export interface SplitPlanDto {
  /** 'balance': the leftover salary-account balance, with no salary payment behind it. */
  source: 'salary' | 'balance';
  salary_payment_id: string | null;
  /** Salary previews only: when it was paid, and how many more wait after it. */
  salary_paid_at?: string | null;
  waiting_payment_count?: number | null;
  /** Set on a balance preview; run-now must send it back. */
  plan_token?: string | null;
  currency: string;
  base_amount_kobo: number;
  available_amount_kobo: number;
  remaining_kobo: number;
  salary_balance_kobo?: number | null;
  items: SplitItemDto[];
  blockers?: string[] | null;
  execution?: { id: string; trigger: string; status: string } | null;
}

export const splitsApi = {
  /** Recent runs with a bank payout still pending, failed or reversed, with their items. */
  runsNeedingAttention: async (): Promise<SplitPlanDto[]> => {
    const recent = await apiClient.get<{ items: { id: string; status: string }[] }>('/splits', {
      params: { limit: 10 },
    });
    const details = await Promise.all(
      recent.items
        .filter((run) => run.status !== 'successful')
        .map((run) => apiClient.get<SplitPlanDto>(`/splits/${run.id}`))
    );
    return details.filter((run) =>
      run.items.some(
        (i) => i.destination_type === 'beneficiary' && ['pending', 'failed', 'reversed'].includes(i.status)
      )
    );
  },
  /** The newest split run with its stored per-rule amounts, or null before the first run. */
  latestRun: async (): Promise<SplitPlanDto | null> => {
    const { items } = await apiClient.get<{ items: { id: string }[] }>('/splits', { params: { limit: 1 } });
    return items.length ? apiClient.get<SplitPlanDto>(`/splits/${items[0].id}`) : null;
  },
  retryFailed: (executionId: string) => apiClient.post<SplitPlanDto>(`/splits/${executionId}/retry-failed`),
  /** The server picks: the oldest unsplit salary, or the leftover balance when there is none. */
  preview: () => apiClient.post<SplitPlanDto>('/splits/preview', {}),
  runNow: (plan: SplitPlanDto, idempotencyKey: string) =>
    apiClient.post<SplitPlanDto>(
      '/splits/run-now',
      plan.source === 'balance'
        ? { plan_token: plan.plan_token, confirm: true }
        : { salary_payment_id: plan.salary_payment_id, confirm: true },
      { headers: { 'Idempotency-Key': idempotencyKey } }
    ),
};

export const BLOCKER_MESSAGES: Record<string, string> = {
  KYC_REQUIRED: 'Complete identity verification to run splits.',
  ACCOUNT_INACTIVE: 'Your salary account is not active yet.',
  NO_ALLOCATIONS: 'No active split rule can allocate funds from this salary.',
  FUNDING_MODE_MISMATCH: 'This payment cannot be split in the current funding mode.',
  PAYOUT_PROVIDER_UNAVAILABLE: 'Bank payouts are unavailable right now.',
};
