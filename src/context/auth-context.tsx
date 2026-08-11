import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import { api } from '@/lib/api/client';
import { storage, StorageKeys } from '@/lib/storage';
import * as authApi from '@/lib/api/auth';
import * as onboardingApi from '@/lib/api/onboarding';
import type { AuthUser, OnboardingProgress, TechnicianSummary } from '@/lib/api/types';

interface AuthState {
  initializing: boolean;
  user: AuthUser | null;
  technician: TechnicianSummary | null;
  onboarding: OnboardingProgress | null;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  /** True once auth + onboarding + activation are all complete. */
  isReady: boolean;
  sendOtp: (phone: string) => Promise<{ devOtp?: string }>;
  verifyOtp: (phone: string, otp: string) => Promise<AuthUser>;
  refreshOnboarding: () => Promise<OnboardingProgress | null>;
  setOnboarding: (progress: OnboardingProgress | null) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>({
    initializing: true,
    user: null,
    technician: null,
    onboarding: null,
  });
  const signingOut = useRef(false);

  const persistUser = useCallback(async (user: AuthUser | null) => {
    if (user) await storage.set(StorageKeys.user, JSON.stringify(user));
    else await storage.remove(StorageKeys.user);
  }, []);

  const clearSession = useCallback(async () => {
    await api.clearTokens();
    await persistUser(null);
    setState({ initializing: false, user: null, technician: null, onboarding: null });
  }, [persistUser]);

  const signOut = useCallback(async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    const tokens = api.getTokens();
    try {
      if (tokens?.refreshToken) await authApi.logout(tokens.refreshToken);
    } catch {
      // Best effort — clear locally regardless of network result.
    } finally {
      await clearSession();
      signingOut.current = false;
    }
  }, [clearSession]);

  // Register the forced-logout handler so a failed token refresh signs out.
  useEffect(() => {
    api.setSessionExpiredHandler(() => {
      void clearSession();
    });
    return () => api.setSessionExpiredHandler(null);
  }, [clearSession]);

  const refreshOnboarding = useCallback(async () => {
    try {
      const progress = await onboardingApi.getProgress();
      setState((prev) => ({ ...prev, onboarding: progress }));
      return progress;
    } catch {
      return null;
    }
  }, []);

  // Bootstrap: hydrate tokens + cached user, then refresh onboarding state.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const tokens = await api.hydrate();
      const cachedRaw = await storage.get(StorageKeys.user);
      const cachedUser = cachedRaw ? (JSON.parse(cachedRaw) as AuthUser) : null;

      if (!tokens) {
        if (!cancelled) setState({ initializing: false, user: null, technician: null, onboarding: null });
        return;
      }

      let onboarding: OnboardingProgress | null = null;
      try {
        onboarding = await onboardingApi.getProgress();
      } catch {
        onboarding = null;
      }

      if (!cancelled) {
        setState({
          initializing: false,
          user: cachedUser,
          technician: cachedUser?.technician ?? null,
          onboarding,
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const sendOtp = useCallback(async (phone: string) => {
    const res = await authApi.sendOtp(phone);
    return { devOtp: res.devOtp };
  }, []);

  const verifyOtp = useCallback(
    async (phone: string, otp: string) => {
      const res = await authApi.verifyOtp(phone, otp);
      await api.setTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
      await persistUser(res.user);

      let onboarding: OnboardingProgress | null = null;
      try {
        onboarding = await onboardingApi.getProgress();
      } catch {
        onboarding = null;
      }

      setState({
        initializing: false,
        user: res.user,
        technician: res.user.technician ?? null,
        onboarding,
      });
      return res.user;
    },
    [persistUser],
  );

  const setOnboarding = useCallback((progress: OnboardingProgress | null) => {
    setState((prev) => ({ ...prev, onboarding: progress }));
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const isAuthenticated = !!state.user && !!api.getTokens();
    const isReady =
      isAuthenticated &&
      !!state.onboarding?.completed &&
      state.onboarding?.verificationStatus === 'VERIFIED';
    return {
      ...state,
      isAuthenticated,
      isReady,
      sendOtp,
      verifyOtp,
      refreshOnboarding,
      setOnboarding,
      signOut,
    };
  }, [state, sendOtp, verifyOtp, refreshOnboarding, setOnboarding, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
