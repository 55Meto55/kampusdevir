import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '@/lib/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('kampusdevir-default', {
        name: 'KampüsDevir Bildirimleri',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0d47a1',
      });
    }

    if (!Device.isDevice) {
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;

    const tokenRes = await Notifications.getExpoPushTokenAsync(
      projectId && projectId !== 'kampusdevir' ? { projectId } : undefined
    );
    return tokenRes?.data || null;
  } catch {
    return null;
  }
}

export async function sendPushNotificationToUser(
  targetUserId: number,
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<void> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    await fetch(`${SUPABASE_URL}/functions/v1/kd-push-notify`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetUserId,
        title,
        body,
        data: data || {},
      }),
    });
  } catch {
    // Push failure should never break primary user action
  }
}

export function subscribeToNotificationNavigation(
  onNavigate: (path: string) => void
): () => void {
  const resolveTarget = (data: Record<string, unknown> | undefined): string | null => {
    if (!data) return null;
    const type = String(data.type || '');
    const requestId = data.requestId;
    if (
      requestId &&
      (type === 'new_message' || type === 'request_accepted' || type === 'pickup_arrival')
    ) {
      return `/sohbet/${requestId}`;
    }
    if (
      type === 'new_request' ||
      type === 'request_rejected' ||
      type === 'request_cancelled' ||
      type === 'delivery_confirmed' ||
      type === 'delivery_completed'
    ) {
      return '/(tabs)/hareketler';
    }
    return null;
  };

  const sub = Notifications.addNotificationResponseReceivedListener(response => {
    const data = response.notification.request.content.data as Record<string, unknown> | undefined;
    const target = resolveTarget(data);
    if (target) onNavigate(target);
  });

  return () => sub.remove();
}
