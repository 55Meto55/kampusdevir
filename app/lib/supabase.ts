import { AppState, Platform, type AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Device from 'expo-device';
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://cxmlocdvnqgskdprmcgs.supabase.co';
export const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN4bWxvY2R2bnFnc2tkcHJtY2dzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI5OTE5NzYsImV4cCI6MjA4ODU2Nzk3Nn0.cWPu76Geg3nxfF2CpVNVDQRbys-LPWTLSAF_wUEs3cA';

export const MEDIA_BUCKET = 'kampusdevir-media';
export const PRIVATE_VISUAL_BUCKET = 'kampusdevir-visual-private';
const DEVICE_SIGNAL_KEY = 'kd_install_device_signal_v1';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage as any,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

AppState.addEventListener('change', (state: AppStateStatus) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});

/**
 * Uploads a local file:// or content:// image URI to Supabase Storage and returns its public URL.
 * Remote HTTP/HTTPS URLs are returned unchanged.
 */
export async function uploadMediaIfLocal(
  uri: string | undefined,
  folder: 'items' | 'avatars' | 'visual-search' = 'items'
): Promise<string | undefined> {
  if (!uri) return undefined;
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    return uri;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Fotoğraf yüklemek için oturum açmanız gerekiyor');
  }

  const response = await fetch(uri);
  const arrayBuffer = await response.arrayBuffer();

  const rawExt = uri.split('.').pop()?.split('?')[0]?.toLowerCase();
  const ext = rawExt && ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt) ? rawExt : 'jpg';
  const contentType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  const filePath = `${user.id}/${folder}-${Date.now()}.${ext}`;

  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(filePath, arrayBuffer, {
      contentType,
      upsert: true,
    });

  if (error) {
    throw new Error(`Fotoğraf yüklenemedi: ${error.message}`);
  }

  const { data: publicUrlData } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(data.path);
  return publicUrlData.publicUrl;
}

/**
 * Uploads a visual-search query image strictly to the PRIVATE ('kampusdevir-visual-private')
 * Storage bucket under the authenticated user's own folder (`<auth.uid()>/...`).
 * Never generates or exposes a public URL; returns only the private object path.
 */
export async function uploadPrivateVisualSearchImage(uri: string): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Görsel arama için oturum açmanız gerekiyor');
  }

  const response = await fetch(uri);
  const arrayBuffer = await response.arrayBuffer();

  const rawExt = uri.split('.').pop()?.split('?')[0]?.toLowerCase();
  const ext = rawExt && ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt) ? rawExt : 'jpg';
  const contentType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  const filePath = `${user.id}/visual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { data, error } = await supabase.storage
    .from(PRIVATE_VISUAL_BUCKET)
    .upload(filePath, arrayBuffer, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Görsel özel depoya yüklenemedi: ${error.message}`);
  }

  return data.path;
}

/**
 * Generates and persists a pseudonymous per-installation device signal in SecureStore
 * (no raw IMEI/MAC collected) for multi-account Sybil anti-gaming risk scoring.
 */
export async function getOrCreateDeviceHash(): Promise<string> {
  try {
    let token: string | null = null;
    if (Platform.OS !== 'web') {
      token = await SecureStore.getItemAsync(DEVICE_SIGNAL_KEY);
    } else {
      token = await AsyncStorage.getItem(DEVICE_SIGNAL_KEY);
    }

    if (!token) {
      const modelTag = (Device.modelName || Platform.OS || 'dev')
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 16);
      const randA = Math.random().toString(36).slice(2, 12);
      const randB = Math.random().toString(36).slice(2, 12);
      token = `kds_${modelTag}_${Date.now().toString(36)}_${randA}${randB}`;
      if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(DEVICE_SIGNAL_KEY, token);
      } else {
        await AsyncStorage.setItem(DEVICE_SIGNAL_KEY, token);
      }
    }
    return token;
  } catch {
    return `kds_fallback_${Platform.OS}`;
  }
}
