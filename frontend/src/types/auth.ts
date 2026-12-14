import type { Deposit } from './finance';

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  last_login_at: string | null;
}

export interface UserProfile {
  preferred_theme: 'light' | 'dark';
  risk_profile: string | null;
  monthly_income_rub: number | null;
  monthly_expenses_rub: number | null;
  updated_at: string;
}

export interface AuthTokensResponse {
  requires_2fa: boolean;
  two_factor_token?: string | null;
  access_token?: string | null;
  refresh_token?: string | null;
  token_type: string;
  user?: User | null;
}

export interface AuthMeResponse {
  user: User;
  profile: UserProfile;
  two_factor_enabled: boolean;
}

export interface TwoFactorSetupResponse {
  secret: string;
  otpauth_uri: string;
}

export interface TwoFactorConfirmResponse {
  enabled: boolean;
  backup_codes: string[];
}

export interface SavedDepositItem {
  id: string;
  deposit_id: number;
  note: string | null;
  created_at: string;
  deposit: Deposit;
}

export interface StrategyResultItem {
  id: string;
  goal: string;
  amount_rub: number;
  horizon_months: number;
  liquidity: string;
  risk_attitude: string;
  profile_name: string;
  allocation_json: {
    label: string;
    percent: number;
    color?: string;
    hint?: string;
  }[];
  created_at: string;
}

export interface CalculatorSnapshotItem {
  id: string;
  title: string;
  initial_amount_rub: number;
  monthly_contribution_rub: number;
  annual_rate_percent: number;
  term_months: number;
  capitalization_mode: 'monthly' | 'quarterly' | 'end';
  final_total_rub: number;
  created_at: string;
}

export interface FinancialGoalItem {
  id: string;
  title: string;
  target_amount_rub: number;
  current_amount_rub: number;
  target_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface SessionItem {
  id: string;
  user_agent: string | null;
  ip_address: string | null;
  expires_at: string;
  created_at: string;
}

export interface CabinetOverview {
  user: User;
  profile: UserProfile;
  two_factor_enabled: boolean;
  saved_deposits: SavedDepositItem[];
  strategy_results: StrategyResultItem[];
  calculator_snapshots: CalculatorSnapshotItem[];
  financial_goals: FinancialGoalItem[];
  sessions: SessionItem[];
}
