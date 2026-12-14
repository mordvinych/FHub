import type {
  AuthMeResponse,
  AuthTokensResponse,
  CabinetOverview,
  CalculatorSnapshotItem,
  FinancialGoalItem,
  SavedDepositItem,
  StrategyResultItem,
  TwoFactorConfirmResponse,
  TwoFactorSetupResponse,
} from '../types/auth';

const API_BASE = '/api';

let onTokenRefreshedHandler: ((res: AuthTokensResponse) => void) | null = null;
let onAuthExpiredHandler: (() => void) | null = null;
let latestSyncedAccessToken: string | null = null;
let inflightRefresh: Promise<AuthTokensResponse | null> | null = null;

export function setSyncedAccessToken(token: string | null): void {
  latestSyncedAccessToken = token;
}

export function configureAuthTokenHandlers(
  onRefreshed: (res: AuthTokensResponse) => void,
  onExpired: () => void,
): void {
  onTokenRefreshedHandler = onRefreshed;
  onAuthExpiredHandler = onExpired;
}

async function runLockedRefresh(expiredToken: string | null): Promise<AuthTokensResponse | null> {
  const execute = async (): Promise<AuthTokensResponse | null> => {
    // Another tab may have already rotated the cookie while we waited for the lock
    if (latestSyncedAccessToken && expiredToken && latestSyncedAccessToken !== expiredToken) {
      return {
        requires_2fa: false,
        access_token: latestSyncedAccessToken,
        token_type: 'bearer',
      };
    }

    try {
      const res = await refreshTokensApi();
      if (res.access_token) {
        latestSyncedAccessToken = res.access_token;
        if (onTokenRefreshedHandler) {
          onTokenRefreshedHandler(res);
        }
      }
      return res;
    } catch {
      latestSyncedAccessToken = null;
      if (onAuthExpiredHandler) {
        onAuthExpiredHandler();
      }
      return null;
    }
  };

  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request('fhub-auth-refresh', execute);
  }
  return execute();
}

async function refreshAccessTokenSingleFlight(
  expiredToken: string | null = null,
): Promise<AuthTokensResponse | null> {
  if (!inflightRefresh) {
    inflightRefresh = runLockedRefresh(expiredToken).finally(() => {
      inflightRefresh = null;
    });
  }
  return inflightRefresh;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string | null; _retried?: boolean } = {},
): Promise<T> {
  const { token, headers, _retried = false, ...rest } = options;
  const reqHeaders = new Headers(headers);
  if (!reqHeaders.has('Content-Type') && rest.body) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    reqHeaders.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: reqHeaders,
    credentials: 'include',
  });

  if (
    response.status === 401 &&
    token &&
    !_retried &&
    !path.startsWith('/auth/refresh') &&
    !path.startsWith('/auth/login')
  ) {
    const refreshed = await refreshAccessTokenSingleFlight(token);
    if (refreshed?.access_token) {
      return apiRequest<T>(path, {
        ...options,
        token: refreshed.access_token,
        _retried: true,
      });
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? String((payload as { detail: unknown }).detail)
        : `Ошибка запроса (${response.status})`;
    throw new Error(detail);
  }

  return payload as T;
}

export function registerApi(data: {
  email: string;
  password: string;
  full_name?: string;
}): Promise<AuthTokensResponse> {
  return apiRequest<AuthTokensResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function loginApi(data: {
  email: string;
  password: string;
}): Promise<AuthTokensResponse> {
  return apiRequest<AuthTokensResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function loginTwoFactorApi(data: {
  two_factor_token: string;
  code: string;
}): Promise<AuthTokensResponse> {
  return apiRequest<AuthTokensResponse>('/auth/login/2fa', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function refreshTokensApi(): Promise<AuthTokensResponse> {
  return apiRequest<AuthTokensResponse>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function logoutApi(): Promise<void> {
  return apiRequest<void>('/auth/logout', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function logoutAllApi(token: string): Promise<void> {
  return apiRequest<void>('/auth/logout-all', {
    method: 'POST',
    token,
  });
}

export function changePasswordApi(
  token: string,
  data: { current_password: string; new_password: string; code?: string },
): Promise<AuthTokensResponse> {
  return apiRequest<AuthTokensResponse>('/auth/password/change', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function resetPasswordWithTwoFactorApi(data: {
  email: string;
  code: string;
  new_password: string;
}): Promise<{ status: string }> {
  return apiRequest<{ status: string }>('/auth/password/reset-2fa', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function getMeApi(token: string): Promise<AuthMeResponse> {
  return apiRequest<AuthMeResponse>('/auth/me', { token });
}

export function setupTwoFactorApi(token: string): Promise<TwoFactorSetupResponse> {
  return apiRequest<TwoFactorSetupResponse>('/auth/2fa/setup', {
    method: 'POST',
    token,
  });
}

export function confirmTwoFactorApi(
  token: string,
  code: string,
): Promise<TwoFactorConfirmResponse> {
  return apiRequest<TwoFactorConfirmResponse>('/auth/2fa/confirm', {
    method: 'POST',
    token,
    body: JSON.stringify({ code }),
  });
}

export function disableTwoFactorApi(
  token: string,
  data: { password: string; code: string },
): Promise<{ enabled: boolean }> {
  return apiRequest<{ enabled: boolean }>('/auth/2fa/disable', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function getCabinetOverviewApi(token: string): Promise<CabinetOverview> {
  return apiRequest<CabinetOverview>('/cabinet/overview', { token });
}

export function updateProfileApi(
  token: string,
  data: {
    full_name?: string | null;
    preferred_theme?: 'light' | 'dark';
    risk_profile?: string | null;
    monthly_income_rub?: number | null;
    monthly_expenses_rub?: number | null;
  },
): Promise<CabinetOverview> {
  return apiRequest<CabinetOverview>('/cabinet/profile', {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  });
}

export function saveDepositApi(
  token: string,
  depositId: number,
  note?: string,
): Promise<SavedDepositItem> {
  return apiRequest<SavedDepositItem>(`/cabinet/deposits/${depositId}`, {
    method: 'POST',
    token,
    body: JSON.stringify({ note: note ?? null }),
  });
}

export function removeSavedDepositApi(token: string, depositId: number): Promise<void> {
  return apiRequest<void>(`/cabinet/deposits/${depositId}`, {
    method: 'DELETE',
    token,
  });
}

export function saveStrategyApi(
  token: string,
  data: Omit<StrategyResultItem, 'id' | 'created_at'>,
): Promise<StrategyResultItem> {
  return apiRequest<StrategyResultItem>('/cabinet/strategies', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function deleteStrategyApi(token: string, strategyId: string): Promise<void> {
  return apiRequest<void>(`/cabinet/strategies/${strategyId}`, {
    method: 'DELETE',
    token,
  });
}

export function saveCalculationApi(
  token: string,
  data: Omit<CalculatorSnapshotItem, 'id' | 'created_at'>,
): Promise<CalculatorSnapshotItem> {
  return apiRequest<CalculatorSnapshotItem>('/cabinet/calculations', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function deleteCalculationApi(token: string, snapshotId: string): Promise<void> {
  return apiRequest<void>(`/cabinet/calculations/${snapshotId}`, {
    method: 'DELETE',
    token,
  });
}

export function createGoalApi(
  token: string,
  data: {
    title: string;
    target_amount_rub: number;
    current_amount_rub?: number;
    target_date?: string | null;
  },
): Promise<FinancialGoalItem> {
  return apiRequest<FinancialGoalItem>('/cabinet/goals', {
    method: 'POST',
    token,
    body: JSON.stringify(data),
  });
}

export function updateGoalApi(
  token: string,
  goalId: string,
  data: {
    title?: string;
    target_amount_rub?: number;
    current_amount_rub?: number;
    target_date?: string | null;
  },
): Promise<FinancialGoalItem> {
  return apiRequest<FinancialGoalItem>(`/cabinet/goals/${goalId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(data),
  });
}

export function deleteGoalApi(token: string, goalId: string): Promise<void> {
  return apiRequest<void>(`/cabinet/goals/${goalId}`, {
    method: 'DELETE',
    token,
  });
}

export function revokeSessionApi(token: string, sessionId: string): Promise<void> {
  return apiRequest<void>(`/cabinet/sessions/${sessionId}`, {
    method: 'DELETE',
    token,
  });
}
