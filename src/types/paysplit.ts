export type RuleType = 'FIXED_KOBO' | 'PERCENT_OF_SALARY';
export type RuleStatus = 'ACTIVE' | 'PAUSED';
export type DestinationType = 'WALLET' | 'BENEFICIARY';
export type KycStatus = 'UNVERIFIED' | 'VERIFIED';
export type NigerianIdType = 'BVN' | 'NIN';

export type WalletColor = 'green' | 'red' | 'purple' | 'blue' | 'amber';

export interface UserProfile {
  role?: string;
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  memberSince: string;
  kycStatus: KycStatus;
  kycIdType?: NigerianIdType;
  kycLast4?: string;
  kycTier: string;
  expectedPaydayDay: number | null;
  nextSalaryDate: string | null;
}

export interface Wallet {
  id: string;
  name: string;
  category: string;
  balanceKobo: number;
  targetKobo: number | null;
  totalAllocatedKobo: number;
  totalMovedBackKobo: number;
  color: WalletColor;
  createdAt: string;
}

export interface Beneficiary {
  id: string;
  name: string;
  bankName: string;
  bankCode?: string;
  accountName?: string;
  /** Masked (******1234) for live sessions; the full number never leaves the server. */
  accountNumber: string;
  category: string;
  totalSentKobo: number;
  createdAt: string;
}

export interface SplitRule {
  id: string;
  name: string;
  priority: number;
  ruleType: RuleType;
  value: number; // kobo if FIXED_KOBO, integer percent (1..100) if PERCENT_OF_SALARY
  destinationType: DestinationType;
  targetWalletId?: string;
  beneficiaryId?: string;
  status: RuleStatus;
  /** Server lifecycle state; a draft rule needs activating rather than resuming. */
  backendStatus?: 'draft' | 'active' | 'paused' | 'deleted';
  createdAt: string;
  updatedAt: string;
}

export type TransactionKind = 'SALARY_INFLOW' | 'WALLET_SPLIT' | 'BENEFICIARY_PAYOUT' | 'WALLET_TO_SALARY';
export type TransactionStatus = 'Success' | 'Pending' | 'Failed' | 'Skipped';

export interface LedgerTransaction {
  id: string;
  reference: string;
  destinationLabel: string;
  category: string;
  kind: TransactionKind;
  walletId?: string;
  beneficiaryId?: string;
  ruleId?: string;
  dateIso: string;
  status: TransactionStatus;
  amountKobo: number; // positive = inflow to salary/wallet, negative = outflow from salary
  signedDisplayKobo: number; // signed kobo relative to the salary account / main ledger view
  note?: string;
}
