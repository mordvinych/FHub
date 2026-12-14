import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  changePasswordApi,
  configureAuthTokenHandlers,
  getMeApi,
  loginApi,
  loginTwoFactorApi,
  logoutAllApi,
  logoutApi,
  refreshTokensApi,
  registerApi,
  setSyncedAccessToken,
} from '../api/auth';
import type { AuthTokensResponse, User, UserProfile } from '../types/auth';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  twoFactorEnabled: boolean;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthTokensResponse>;
  verifyTwoFactor: (twoFactorToken: string, code: string) => Promise<AuthTokensResponse>;
  register: (email: string, password: string, fullName?: string) => Promise<AuthTokensResponse>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
    code?: string,
  ) => Promise<AuthTokensResponse>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const LEGACY_STORAGE_KEY = 'fhub-auth';
const AUTH_SYNC_CHANNEL = 'fhub-auth-sync';
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AuthSyncEvent =
  | { type: 'tokens'; accessToken: string; user: User | null }
  | { type: 'logout' };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const accessTokenRef = useRef<string | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const postSync = useCallback((event: AuthSyncEvent) => {
    try {
      channelRef.current?.postMessage(event);
    } catch {
      // Ignore BroadcastChannel errors
    }
  }, []);

  const applyTokens = useCallback(
    (res: AuthTokensResponse, broadcast = true) => {
      if (res.access_token) {
        accessTokenRef.current = res.access_token;
        setSyncedAccessToken(res.access_token);
        setAccessToken(res.access_token);
        if (broadcast) {
          postSync({
            type: 'tokens',
            accessToken: res.access_token,
            user: res.user ?? null,
          });
        }
      }
      if (res.user) {
        setUser(res.user);
      }
    },
    [postSync],
  );

  const clearSession = useCallback(
    (broadcast = false) => {
      accessTokenRef.current = null;
      setSyncedAccessToken(null);
      setAccessToken(null);
      setUser(null);
      setProfile(null);
      setTwoFactorEnabled(false);
      if (broadcast) {
        postSync({ type: 'logout' });
      }
    },
    [postSync],
  );

  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    configureAuthTokenHandlers(
      (res) => applyTokens(res, true),
      () => clearSession(true),
    );

    if (typeof BroadcastChannel === 'undefined') return undefined;

    const channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
    channelRef.current = channel;
    channel.onmessage = (msg: MessageEvent<AuthSyncEvent>) => {
      if (!msg.data) return;
      if (msg.data.type === 'tokens') {
        accessTokenRef.current = msg.data.accessToken;
        setSyncedAccessToken(msg.data.accessToken);
        setAccessToken(msg.data.accessToken);
        if (msg.data.user) {
          setUser(msg.data.user);
        }
      } else if (msg.data.type === 'logout') {
        clearSession(false);
      }
    };

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [applyTokens, clearSession]);

  const refreshUser = useCallback(async () => {
    try {
      let token = accessTokenRef.current;
      if (!token) {
        const refreshed = await refreshTokensApi();
        if (!refreshed.access_token) {
          clearSession(false);
          return;
        }
        applyTokens(refreshed, true);
        token = refreshed.access_token;
      }

      const me = await getMeApi(token);
      setUser(me.user);
      setProfile(me.profile);
      setTwoFactorEnabled(me.two_factor_enabled);
    } catch {
      clearSession(false);
    } finally {
      setLoading(false);
    }
  }, [applyTokens, clearSession]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<AuthTokensResponse> => {
    const res = await loginApi({ email, password });
    if (!res.requires_2fa) {
      applyTokens(res, true);
      await refreshUser();
    }
    return res;
  };

  const verifyTwoFactor = async (
    twoFactorToken: string,
    code: string,
  ): Promise<AuthTokensResponse> => {
    const res = await loginTwoFactorApi({ two_factor_token: twoFactorToken, code });
    applyTokens(res, true);
    await refreshUser();
    return res;
  };

  const register = async (
    email: string,
    password: string,
    fullName?: string,
  ): Promise<AuthTokensResponse> => {
    const res = await registerApi({ email, password, full_name: fullName });
    applyTokens(res, true);
    await refreshUser();
    return res;
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string,
    code?: string,
  ): Promise<AuthTokensResponse> => {
    const token = accessTokenRef.current;
    if (!token) {
      throw new Error('Требуется авторизация');
    }
    const res = await changePasswordApi(token, {
      current_password: currentPassword,
      new_password: newPassword,
      code,
    });
    applyTokens(res, true);
    return res;
  };

  const logout = async (): Promise<void> => {
    await logoutApi().catch(() => undefined);
    clearSession(true);
  };

  const logoutAll = async (): Promise<void> => {
    const token = accessTokenRef.current;
    if (token) {
      await logoutAllApi(token).catch(() => undefined);
    }
    clearSession(true);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        twoFactorEnabled,
        accessToken,
        loading,
        login,
        verifyTwoFactor,
        register,
        changePassword,
        logout,
        logoutAll,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
