'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { initDatabase } from '@/lib/db';
import {
  supabase,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  getOrCreateDeviceHash,
} from '@/lib/supabase';
import { cloudUsersRepo } from '@/lib/cloudRepo';
import {
  registerForPushNotificationsAsync,
  startRealtimeMessageNotifications,
} from '@/lib/notifications';
import type { User, AuthState } from '@/types';
import { EDU_TR_REGEX, OTP_LENGTH } from '@/constants';

export interface SendOtpResult {
  success: boolean;
  error?: string;
  universityDomain?: string;
  expiresInSeconds?: number;
  cooldownSeconds?: number;
}

interface AuthContextType extends AuthState {
  sendOTP: (email: string, displayName?: string) => Promise<SendOtpResult>;
  login: (email: string, otp: string) => Promise<{ success: boolean; error?: string }>;
  register: (
    email: string,
    displayName: string,
    otp: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateProfile: (
    data: Partial<
      Pick<
        User,
        'display_name' | 'avatar_uri' | 'department' | 'class_year' | 'preferred_pickup' | 'bio'
      >
    >
  ) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'İnternet bağlantısı sağlanamadı. Lütfen bağlantınızı kontrol edin.';
  }
  return message;
}

function parseUrlParams(url: string): Record<string, string> {
  const result: Record<string, string> = {};
  const queryPart = url.split('?')[1]?.split('#')[0];
  const hashPart = url.split('#')[1];
  for (const part of [queryPart, hashPart]) {
    if (!part) continue;
    for (const pair of part.split('&')) {
      const [rawKey, ...rest] = pair.split('=');
      if (!rawKey) continue;
      result[decodeURIComponent(rawKey)] = decodeURIComponent(rest.join('=') || '');
    }
  }
  return result;
}

async function requestEmailOtpEdge(
  normalizedEmail: string,
  displayName?: string
): Promise<SendOtpResult> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/kd-email-otp`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action: 'send',
      email: normalizedEmail,
      displayName: displayName?.trim() || undefined,
    }),
  });

  const payload = await res.json();
  if (!res.ok || payload?.error) {
    return {
      success: false,
      error: payload?.error || 'Doğrulama kodu gönderilemedi.',
      cooldownSeconds: payload?.retryAfterSeconds,
    };
  }

  return {
    success: true,
    universityDomain: payload.universityDomain,
    expiresInSeconds: payload.expiresInSeconds ?? 300,
    cooldownSeconds: payload.cooldownSeconds ?? 45,
  };
}

async function verifyEmailOtpEdge(
  normalizedEmail: string,
  otpCode: string,
  displayName?: string
): Promise<{ profile?: User; error?: string }> {
  const deviceHash = await getOrCreateDeviceHash();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/kd-email-otp`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action: 'verify',
      email: normalizedEmail,
      otp: otpCode,
      displayName: displayName?.trim() || undefined,
      deviceHash,
    }),
  });

  const payload = await res.json();
  if (!res.ok || payload?.error || !payload?.session?.access_token) {
    return { error: payload?.error || 'Doğrulama başarısız oldu.' };
  }

  const { error: sessErr } = await supabase.auth.setSession({
    access_token: payload.session.access_token,
    refresh_token: payload.session.refresh_token,
  });
  if (sessErr) {
    return { error: sessErr.message };
  }

  return { profile: payload.profile as User };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  const syncProfileFromSession = useCallback(
    async (authUid: string, email: string, displayName?: string, navigateToTabs = false) => {
      try {
        const profile = await cloudUsersRepo.ensureProfile(authUid, email, displayName);
        setState({ user: profile, isAuthenticated: true, isLoading: false });
        void cloudUsersRepo.recordDeviceSignal('session_open');
        void registerForPushNotificationsAsync().then(token => {
          if (token && token !== profile.expo_push_token) {
            void cloudUsersRepo.savePushToken(profile.id, token);
          }
        });
        if (navigateToTabs) {
          router.replace('/(tabs)');
        }
      } catch (e) {
        console.error('Profile sync failed:', e);
        setState({ user: null, isAuthenticated: false, isLoading: false });
      }
    },
    []
  );

  const handleDeepLink = useCallback(async (url: string | null) => {
    if (!url) return;
    const params = parseUrlParams(url);
    try {
      if (params.access_token && params.refresh_token) {
        await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
      } else if (params.token_hash && params.type) {
        await supabase.auth.verifyOtp({
          token_hash: params.token_hash,
          type: params.type as any,
        });
      }
    } catch (e) {
      console.error('Deep link auth failed:', e);
    }
  }, []);

  useEffect(() => {
    initDatabase();

    let mounted = true;

    (async () => {
      try {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) {
          await handleDeepLink(initialUrl);
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        if (session?.user?.email) {
          await syncProfileFromSession(
            session.user.id,
            session.user.email,
            session.user.user_metadata?.display_name
          );
        } else {
          setState({ user: null, isAuthenticated: false, isLoading: false });
        }
      } catch (e) {
        console.error('Session check failed:', e);
        if (mounted) {
          setState({ user: null, isAuthenticated: false, isLoading: false });
        }
      }
    })();

    const urlSub = Linking.addEventListener('url', ({ url }) => {
      void handleDeepLink(url);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !session?.user?.email) {
        setState({ user: null, isAuthenticated: false, isLoading: false });
        return;
      }
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void syncProfileFromSession(
          session.user.id,
          session.user.email,
          session.user.user_metadata?.display_name,
          false
        );
      }
    });

    return () => {
      mounted = false;
      urlSub.remove();
      subscription.unsubscribe();
    };
  }, [handleDeepLink, syncProfileFromSession]);

  // Listen for live incoming messages & requests and display real Android notifications
  useEffect(() => {
    if (!state.user?.id) return;
    return startRealtimeMessageNotifications(state.user.id);
  }, [state.user?.id]);

  const sendOTP = useCallback(async (email: string, displayName?: string): Promise<SendOtpResult> => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!EDU_TR_REGEX.test(normalizedEmail)) {
      return {
        success: false,
        error: 'Yalnızca geçerli bir .edu.tr uzantılı üniversite e-posta adresi kabul edilir.',
      };
    }

    try {
      return await requestEmailOtpEdge(normalizedEmail, displayName);
    } catch (e: any) {
      return {
        success: false,
        error: translateAuthError(e?.message || 'Doğrulama kodu gönderilemedi.'),
      };
    }
  }, []);

  const login = useCallback(async (email: string, otp: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const token = otp.trim();
    if (!EDU_TR_REGEX.test(normalizedEmail)) {
      return {
        success: false,
        error: 'Yalnızca geçerli bir .edu.tr uzantılı üniversite e-posta adresi kabul edilir.',
      };
    }
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(token)) {
      return {
        success: false,
        error: 'Lütfen e-postanıza gelen 6 haneli sayısal doğrulama kodunu girin.',
      };
    }

    try {
      const { profile, error } = await verifyEmailOtpEdge(normalizedEmail, token);
      if (error || !profile) {
        return { success: false, error: translateAuthError(error || 'Giriş yapılamadı.') };
      }
      setState({ user: profile, isAuthenticated: true, isLoading: false });
      router.replace('/(tabs)');
      return { success: true };
    } catch (e: any) {
      return { success: false, error: translateAuthError(e?.message || 'Bağlantı hatası.') };
    }
  }, []);

  const register = useCallback(async (email: string, displayName: string, otp: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = displayName.trim();
    const token = otp.trim();

    if (!EDU_TR_REGEX.test(normalizedEmail)) {
      return {
        success: false,
        error: 'Yalnızca geçerli bir .edu.tr uzantılı üniversite e-posta adresi kabul edilir.',
      };
    }
    if (trimmedName.length < 2) {
      return { success: false, error: 'Ad Soyad en az 2 karakter olmalıdır.' };
    }
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(token)) {
      return {
        success: false,
        error: 'Lütfen e-postanıza gelen 6 haneli sayısal doğrulama kodunu girin.',
      };
    }

    try {
      const { profile, error } = await verifyEmailOtpEdge(normalizedEmail, token, trimmedName);
      if (error || !profile) {
        return { success: false, error: translateAuthError(error || 'Kayıt tamamlanamadı.') };
      }
      setState({ user: profile, isAuthenticated: true, isLoading: false });
      router.replace('/(tabs)');
      return { success: true };
    } catch (e: any) {
      return { success: false, error: translateAuthError(e?.message || 'Bağlantı hatası.') };
    }
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setState({ user: null, isAuthenticated: false, isLoading: false });
    router.replace('/auth');
  }, []);

  const deleteAccount = useCallback(async () => {
    await cloudUsersRepo.deleteMyAccount();
    await supabase.auth.signOut();
    setState({ user: null, isAuthenticated: false, isLoading: false });
    router.replace('/auth');
  }, []);

  const updateProfile = useCallback(
    async (
      data: Partial<
        Pick<
          User,
          'display_name' | 'avatar_uri' | 'department' | 'class_year' | 'preferred_pickup' | 'bio'
        >
      >
    ) => {
      if (!state.user) return;
      const updated = await cloudUsersRepo.updateProfile(state.user.id, data);
      setState(prev => ({ ...prev, user: updated }));
    },
    [state.user]
  );

  const refreshUser = useCallback(async () => {
    if (!state.user) return;
    const latest = await cloudUsersRepo.findById(state.user.id);
    if (latest) {
      setState(prev => ({ ...prev, user: latest }));
    }
  }, [state.user]);

  return (
    <AuthContext.Provider
      value={{
        ...state,
        sendOTP,
        login,
        register,
        logout,
        deleteAccount,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
