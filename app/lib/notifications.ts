import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '@/lib/supabase';

const CHANNEL_ID = 'kampusdevir-default';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function ensureNotificationPermissionAndChannel(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'KampüsDevir Mesaj & Talep Bildirimleri',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0d47a1',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  } catch {
    return false;
  }
}

export async function showLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const granted = await ensureNotificationPermissionAndChannel();
    if (!granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: data || {},
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
      trigger: null,
    });
  } catch {
    // Local notification failure should never crash the app
  }
}

export function startRealtimeMessageNotifications(currentUserId: number): () => void {
  if (Platform.OS === 'web' || !currentUserId) return () => {};

  const notifiedMessageIds = new Set<number>();
  void ensureNotificationPermissionAndChannel();

  const channel = supabase
    .channel(`kd_user_alerts_${currentUserId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'kd_messages',
      },
      async payload => {
        try {
          const row = payload.new as {
            id?: number;
            request_id?: number;
            sender_id?: number;
            body?: string;
          };
          if (!row?.id || !row?.request_id || !row?.body) return;
          if (Number(row.sender_id) === currentUserId) return;
          if (notifiedMessageIds.has(row.id)) return;
          notifiedMessageIds.add(row.id);

          const { data: req } = await supabase
            .from('kd_requests')
            .select(
              'id, requester_id, item:kd_items!inner(title, owner_id), requester:kd_users!requester_id(display_name)'
            )
            .eq('id', row.request_id)
            .maybeSingle();

          const item: any = Array.isArray((req as any)?.item)
            ? (req as any).item[0]
            : (req as any)?.item;
          if (!req || !item) return;

          const isParticipant =
            Number(req.requester_id) === currentUserId || Number(item.owner_id) === currentUserId;
          if (!isParticipant) return;

          const { data: sender } = await supabase
            .from('kd_users')
            .select('display_name')
            .eq('id', row.sender_id)
            .maybeSingle();

          const senderName = sender?.display_name || 'Öğrenci';
          await showLocalNotification(
            `💬 ${item.title || 'Yeni Mesaj'}`,
            `${senderName}: ${row.body}`,
            { type: 'new_message', requestId: row.request_id }
          );
        } catch {
          // Ignore transient lookup errors
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'kd_requests',
      },
      async payload => {
        try {
          const row = payload.new as { id?: number; item_id?: number; requester_id?: number };
          if (!row?.id || !row?.item_id || Number(row.requester_id) === currentUserId) return;

          const { data: item } = await supabase
            .from('kd_items')
            .select('title, owner_id')
            .eq('id', row.item_id)
            .maybeSingle();

          if (!item || Number(item.owner_id) !== currentUserId) return;

          await showLocalNotification(
            '📩 Yeni İlan Talebi!',
            `"${item.title}" ilanınız için yeni bir öğrenci talebi geldi.`,
            { type: 'new_request', requestId: row.id, itemId: row.item_id }
          );
        } catch {
          // Ignore transient lookup errors
        }
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  try {
    const granted = await ensureNotificationPermissionAndChannel();
    if (!granted || !Device.isDevice) {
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

  // Handle cold-start notification tap
  void Notifications.getLastNotificationResponseAsync()
    .then(response => {
      const data = response?.notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      const target = resolveTarget(data);
      if (target) onNavigate(target);
    })
    .catch(() => {});

  const sub = Notifications.addNotificationResponseReceivedListener(response => {
    const data = response.notification.request.content.data as Record<string, unknown> | undefined;
    const target = resolveTarget(data);
    if (target) onNavigate(target);
  });

  return () => sub.remove();
}
