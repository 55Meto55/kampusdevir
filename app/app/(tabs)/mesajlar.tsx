'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { cloudMessagesRepo, type ConversationSummary } from '@/lib/cloudRepo';
import { AdBanner } from '@/components/AdBanner';
import { Colors } from '@/constants/Colors';
import { formatRelativeTime } from '@/lib/utils';

const STATUS_META: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  pending: { label: 'Bekliyor', bg: '#fff8e1', color: '#b45309' },
  accepted: { label: 'Rezerve', bg: '#e8f5e9', color: '#15803d' },
  completed: { label: 'Tamamlandı', bg: '#eff6ff', color: '#0d47a1' },
  cancelled: { label: 'İptal', bg: '#f1f5f9', color: '#64748b' },
};

export default function MessagesTabScreen() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const loadConversations = useCallback(
    async (silent = false) => {
      if (!user) {
        setConversations([]);
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
      try {
        setError(null);
        const list = await cloudMessagesRepo.listConversations(user.id);
        setConversations(list);
      } catch (e: any) {
        setError(e?.message || 'Mesajlar yüklenemedi. Lütfen tekrar deneyin.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      void loadConversations(conversations.length > 0);
    }, [loadConversations, conversations.length])
  );

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`kd_inbox_${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'kd_messages' },
        () => {
          void loadConversations(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'kd_requests' },
        () => {
          void loadConversations(true);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, loadConversations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(c => {
      const name = (c.otherUser?.display_name || '').toLowerCase();
      const title = (c.item?.title || '').toLowerCase();
      const body = (c.lastMessage?.body || '').toLowerCase();
      return name.includes(q) || title.includes(q) || body.includes(q);
    });
  }, [conversations, query]);

  const onRefresh = () => {
    setRefreshing(true);
    void loadConversations(true);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <LinearGradient
        colors={['#0d47a1', '#1565c0']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.headerTitle}>Mesajlar</Text>
            <Text style={styles.headerSub}>
              Tüm ilan sohbetlerin ve buluşma mesajların tek yerde
            </Text>
          </View>
          <View style={styles.countPill}>
            <Ionicons name="chatbubbles" size={14} color="#ffffff" />
            <Text style={styles.countText}>{conversations.length}</Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color="#64748b" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Öğrenci, ilan veya mesaj ara..."
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      {error ? (
        <View style={styles.errorBanner}>
          <Ionicons name="cloud-offline-outline" size={18} color="#b91c1c" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => void loadConversations()} style={styles.retryBtn}>
            <Text style={styles.retryText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Sohbetler yükleniyor...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => String(item.requestId)}
          contentContainerStyle={[
            styles.listContent,
            filtered.length === 0 && styles.listContentEmpty,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
            />
          }
          renderItem={({ item: conv }) => {
            const meta = STATUS_META[conv.requestStatus] || STATUS_META.pending;
            const isFromMe = conv.lastMessage && conv.lastMessage.sender_id === user?.id;
            const preview = conv.lastMessage
              ? `${isFromMe ? 'Sen: ' : ''}${conv.lastMessage.body}`
              : 'Henüz mesaj yok — buluşma planlamak için dokun';

            return (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.push(`/sohbet/${conv.requestId}`)}
                style={styles.convCard}
              >
                {conv.item?.image_uri ? (
                  <Image
                    source={{ uri: conv.item.image_uri }}
                    style={styles.thumb}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.thumbFallback}>
                    <Ionicons name="chatbubble-ellipses-outline" size={24} color={Colors.primary} />
                  </View>
                )}

                <View style={styles.convInfo}>
                  <View style={styles.convTopRow}>
                    <Text style={styles.otherName} numberOfLines={1}>
                      {conv.otherUser?.display_name || 'Öğrenci'}
                    </Text>
                    <Text style={styles.timeText}>
                      {formatRelativeTime(conv.lastActivityAt)}
                    </Text>
                  </View>

                  <View style={styles.itemRow}>
                    <Text style={styles.itemTitle} numberOfLines={1}>
                      {conv.item?.title || 'Kampüs İlanı'}
                    </Text>
                    <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
                      <Text style={[styles.statusText, { color: meta.color }]}>
                        {meta.label}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.previewText,
                      !conv.lastMessage && styles.previewTextMuted,
                    ]}
                    numberOfLines={1}
                  >
                    {preview}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="chatbubbles-outline" size={34} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>
                {query.trim() ? 'Eşleşen sohbet bulunamadı' : 'Henüz sohbetin yok'}
              </Text>
              <Text style={styles.emptySub}>
                {query.trim()
                  ? 'Farklı bir öğrenci veya ilan adı deneyebilirsin.'
                  : 'Keşfet vitrininden bir ilana talep gönderdiğinde veya ilanına talep geldiğinde sohbetin burada otomatik görünür.'}
              </Text>
              {!query.trim() && (
                <TouchableOpacity
                  onPress={() => router.replace('/(tabs)')}
                  style={styles.exploreBtn}
                  activeOpacity={0.85}
                >
                  <Ionicons name="compass-outline" size={18} color="#ffffff" />
                  <Text style={styles.exploreBtnText}>Keşfet’e Git</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}

      <AdBanner />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7fb' },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 12,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    fontFamily: 'SourceSans3_800ExtraBold',
  },
  headerSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 2,
    fontFamily: 'SourceSans3_400Regular',
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  countText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'SourceSans3_400Regular',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: { flex: 1, fontSize: 12, color: '#991b1b' },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#b91c1c',
  },
  retryText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { fontSize: 14, color: '#64748b' },
  listContent: { padding: 14, gap: 10, paddingBottom: 24 },
  listContentEmpty: { flexGrow: 1, justifyContent: 'center' },
  convCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e6edf5',
    padding: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  thumb: {
    width: 80,
    height: 60,
    borderRadius: 11,
    backgroundColor: '#e2e8f0',
    flexShrink: 0,
  },
  thumbFallback: {
    width: 80,
    height: 60,
    borderRadius: 11,
    backgroundColor: '#e0edff',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  convInfo: { flex: 1, minWidth: 0, gap: 4 },
  convTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  otherName: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  timeText: {
    fontSize: 11,
    color: '#94a3b8',
    flexShrink: 0,
    fontFamily: 'SourceSans3_400Regular',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    fontWeight: '600',
    color: '#0d47a1',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  statusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    flexShrink: 0,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  previewText: {
    fontSize: 13,
    color: '#334155',
    fontFamily: 'SourceSans3_400Regular',
  },
  previewTextMuted: {
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#e0edff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
    fontFamily: 'SourceSans3_700Bold',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    fontFamily: 'SourceSans3_400Regular',
  },
  exploreBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  exploreBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
