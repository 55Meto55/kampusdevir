'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { useRequests } from '@/hooks/useRequests';
import { Card, CardSection } from '@/components/Card';
import { Colors } from '@/constants/Colors';
import { formatRelativeTime } from '@/lib/utils';

const PREFS_STORAGE_KEY = 'kd_notification_prefs_v1';
const READ_STORAGE_KEY = 'kd_notifications_read_ids_v1';

interface NotificationPrefs {
  incomingRequests: boolean;
  deliveryUpdates: boolean;
  campusAnnouncements: boolean;
}

interface NotificationItem {
  id: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  body: string;
  time: string;
  onPress?: () => void;
}

export default function NotificationsScreen() {
  const { user } = useAuth();
  const { sentRequests, receivedRequests, refetch } = useRequests();
  const [refreshing, setRefreshing] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    incomingRequests: true,
    deliveryUpdates: true,
    campusAnnouncements: true,
  });

  useEffect(() => {
    (async () => {
      try {
        const [rawPrefs, rawRead] = await Promise.all([
          AsyncStorage.getItem(PREFS_STORAGE_KEY),
          AsyncStorage.getItem(READ_STORAGE_KEY),
        ]);
        if (rawPrefs) setPrefs(JSON.parse(rawPrefs));
        if (rawRead) setReadIds(JSON.parse(rawRead));
      } catch {
        // ignore storage errors
      }
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const togglePref = async (key: keyof NotificationPrefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      await AsyncStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const notifications = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = [];

    for (const req of receivedRequests) {
      const itemTitle = req.item?.title || 'İlanınız';
      const requesterName = req.requester?.display_name || 'Bir öğrenci';
      if (req.status === 'pending') {
        list.push({
          id: `rec-pending-${req.id}`,
          icon: 'hand-right',
          iconBg: '#dbeafe',
          iconColor: Colors.primary,
          title: 'Yeni Talep Geldi!',
          body: `${requesterName}, "${itemTitle}" ilanınız için talep gönderdi. Onaylamak için dokunun.`,
          time: formatRelativeTime(req.updated_at || req.created_at),
          onPress: () => router.push('/(tabs)/hareketler'),
        });
      } else if (req.status === 'accepted') {
        list.push({
          id: `rec-accepted-${req.id}`,
          icon: 'location',
          iconBg: '#fef3c7',
          iconColor: '#d97706',
          title: 'Teslimat Bekleniyor',
          body: `"${itemTitle}" için ${requesterName} ile ${req.item?.pickup_point || 'kampüs noktasında'} buluşup teslimi onaylayın.`,
          time: formatRelativeTime(req.updated_at || req.created_at),
          onPress: () => router.push('/(tabs)/hareketler'),
        });
      } else if (req.status === 'completed') {
        list.push({
          id: `rec-done-${req.id}`,
          icon: 'trophy',
          iconBg: '#dcfce7',
          iconColor: '#15803d',
          title: 'Paylaşım Tamamlandı (+Güven Puanı)',
          body: `"${itemTitle}" teslimatı tamamlandı. Kampüs dayanışmasına katkınız için teşekkürler!`,
          time: formatRelativeTime(req.updated_at || req.created_at),
          onPress: () => router.push('/(tabs)/profil'),
        });
      }
    }

    for (const req of sentRequests) {
      const itemTitle = req.item?.title || 'İlan';
      if (req.status === 'accepted') {
        list.push({
          id: `sent-accepted-${req.id}`,
          icon: 'checkmark-circle',
          iconBg: '#dcfce7',
          iconColor: '#15803d',
          title: 'Talebiniz Onaylandı!',
          body: `"${itemTitle}" sizin için rezerve edildi. Teslim noktası: ${req.item?.pickup_point || 'Kampüs'}.`,
          time: formatRelativeTime(req.updated_at || req.created_at),
          onPress: () => router.push('/(tabs)/hareketler'),
        });
      } else if (req.status === 'pending') {
        list.push({
          id: `sent-pending-${req.id}`,
          icon: 'time',
          iconBg: '#e0edff',
          iconColor: Colors.primary,
          title: 'Talep İletildi',
          body: `"${itemTitle}" için talebiniz ilan sahibine iletildi, onay bekleniyor.`,
          time: formatRelativeTime(req.created_at),
          onPress: () => router.push('/(tabs)/hareketler'),
        });
      }
    }

    // System & Campus Welcome Notifications (always visible so screen is rich and informative)
    if (prefs.campusAnnouncements) {
      list.push(
        {
          id: 'sys-campus-listings',
          icon: 'sparkles',
          iconBg: '#ede9fe',
          iconColor: '#6d28d9',
          title: 'Kampüs Vitrininde Yeni İlanlar Var',
          body: 'Kalkülüs kitabı, bilimsel hesap makinesi, çizim seti ve ders notları vitrine eklendi. Hemen inceleyin!',
          time: 'Bugün',
          onPress: () => router.push('/(tabs)'),
        },
        {
          id: 'sys-profile-tip',
          icon: 'person-add',
          iconBg: '#e0f2fe',
          iconColor: '#0369a1',
          title: 'Profilinizi Detaylandırın',
          body: 'Bölüm, sınıf ve varsayılan kampüs teslim noktanızı ekleyerek ilanlarınızda daha hızlı eşleşin.',
          time: 'Kampüs İpucu',
          onPress: () => router.push('/(tabs)/profil'),
        },
        {
          id: 'sys-welcome-verified',
          icon: 'shield-checkmark',
          iconBg: '#dcfce7',
          iconColor: '#15803d',
          title: 'KampüsDevir’e Hoş Geldiniz!',
          body: `${user?.edu_email || '.edu.tr'} öğrenci hesabınız doğrulandı. Başlangıç güven puanınız: ${user?.trust_score ?? 100}.`,
          time: 'Doğrulandı',
        }
      );
    }

    return list;
  }, [receivedRequests, sentRequests, prefs.campusAnnouncements, user]);

  const markSingleRead = async (id: string) => {
    if (readIds.includes(id)) return;
    const updated = [...readIds, id];
    setReadIds(updated);
    try {
      await AsyncStorage.setItem(READ_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    const all = notifications.map(n => n.id);
    setReadIds(all);
    try {
      await AsyncStorage.setItem(READ_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // ignore
    }
  };

  const unreadCount = notifications.filter(n => !readIds.includes(n.id)).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.topBarTitle}>Bildirimler</Text>
          <Text style={styles.topBarSub}>
            {unreadCount > 0 ? `${unreadCount} okunmamış bildirim` : 'Tüm bildirimler okundu'}
          </Text>
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={markAllRead} style={styles.markReadBtn}>
            <Ionicons name="checkmark-done" size={16} color={Colors.primary} />
            <Text style={styles.markReadText}>Tümünü Oku</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
        }
      >
        {/* Notification Feed */}
        <Text style={styles.sectionHeader}>Son Hareketler & Duyurular</Text>
        <View style={styles.feedList}>
          {notifications.map(item => {
            const isUnread = !readIds.includes(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.85}
                onPress={() => {
                  void markSingleRead(item.id);
                  item.onPress?.();
                }}
                style={[styles.notifCard, isUnread && styles.notifCardUnread]}
              >
                <View style={[styles.notifIconWrap, { backgroundColor: item.iconBg }]}>
                  <Ionicons name={item.icon as any} size={21} color={item.iconColor} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.notifTitleRow}>
                    <Text style={styles.notifTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {isUnread && <View style={styles.unreadDot} />}
                  </View>
                  <Text style={styles.notifBody}>{item.body}</Text>
                  <Text style={styles.notifTime}>{item.time}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Notification Preferences */}
        <Text style={[styles.sectionHeader, { marginTop: 8 }]}>Bildirim Tercihleri</Text>
        <Card style={styles.prefsCard}>
          <CardSection divider>
            <View style={styles.prefRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.prefTitle}>Gelen Talep Bildirimleri</Text>
                <Text style={styles.prefSub}>İlanlarınıza yeni istek geldiğinde haber ver</Text>
              </View>
              <Switch
                value={prefs.incomingRequests}
                onValueChange={v => void togglePref('incomingRequests', v)}
                trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
                thumbColor={prefs.incomingRequests ? Colors.primary : '#f8fafc'}
              />
            </View>
          </CardSection>

          <CardSection divider>
            <View style={styles.prefRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.prefTitle}>Rezervasyon & Teslimat Durumu</Text>
                <Text style={styles.prefSub}>Talep onayı ve teslimat hatırlatmaları</Text>
              </View>
              <Switch
                value={prefs.deliveryUpdates}
                onValueChange={v => void togglePref('deliveryUpdates', v)}
                trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
                thumbColor={prefs.deliveryUpdates ? Colors.primary : '#f8fafc'}
              />
            </View>
          </CardSection>

          <CardSection>
            <View style={styles.prefRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.prefTitle}>Kampüs İpuçları & Yeni İlanlar</Text>
                <Text style={styles.prefSub}>Öne çıkan kampüs paylaşımları ve duyurular</Text>
              </View>
              <Switch
                value={prefs.campusAnnouncements}
                onValueChange={v => void togglePref('campusAnnouncements', v)}
                trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
                thumbColor={prefs.campusAnnouncements ? Colors.primary : '#f8fafc'}
              />
            </View>
          </CardSection>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7fb' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  topBarSub: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  markReadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  markReadText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 12,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 4,
  },
  feedList: { gap: 10 },
  notifCard: {
    flexDirection: 'row',
    gap: 13,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  notifCardUnread: {
    borderColor: '#93c5fd',
    backgroundColor: '#f8fbff',
  },
  notifIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notifTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    flex: 1,
    fontFamily: 'SourceSans3_600SemiBold',
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  notifBody: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
    fontFamily: 'SourceSans3_400Regular',
  },
  notifTime: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
    marginTop: 2,
  },
  prefsCard: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  prefTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  prefSub: {
    fontSize: 12,
    color: '#64748b',
  },
});
