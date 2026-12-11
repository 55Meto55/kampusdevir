'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import {
  cloudMessagesRepo,
  cloudRequestsRepo,
  type RequestWithRelations,
} from '@/lib/cloudRepo';
import { Colors } from '@/constants/Colors';
import { formatRelativeTime } from '@/lib/utils';
import type { ChatMessage } from '@/types';

const QUICK_CHIPS = [
  'Bugün 12:30 uygun mu?',
  'Ders çıkışında buluşalım mı?',
  '10 dakika sonra oradayım',
  'Kütüphane girişindeyim',
];

export default function RequestChatScreen() {
  const { requestId } = useLocalSearchParams();
  const reqId = parseInt(requestId as string, 10);
  const { user } = useAuth();

  const [request, setRequest] = useState<RequestWithRelations | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const loadData = useCallback(async () => {
    if (!Number.isFinite(reqId)) return;
    try {
      const [reqData, msgData] = await Promise.all([
        cloudRequestsRepo.findById(reqId),
        cloudMessagesRepo.listByRequest(reqId),
      ]);
      setRequest(reqData);
      setMessages(msgData);
    } catch (e: any) {
      console.error('Chat load error:', e);
    } finally {
      setLoading(false);
    }
  }, [reqId]);

  useEffect(() => {
    void loadData();

    // Realtime subscription + 5s fallback polling
    const channel = supabase
      .channel(`kd_messages_${reqId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'kd_messages',
          filter: `request_id=eq.${reqId}`,
        },
        () => {
          void cloudMessagesRepo.listByRequest(reqId).then(setMessages).catch(() => {});
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      void cloudMessagesRepo.listByRequest(reqId).then(setMessages).catch(() => {});
    }, 5000);

    return () => {
      clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, [reqId, loadData]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [messages.length]);

  const isOwner = request?.item?.owner_id === user?.id;
  const otherUser = isOwner ? request?.requester : request?.item?.owner;
  const canSend =
    !!request && (request.status === 'pending' || request.status === 'accepted');

  const handleSend = async (customText?: string) => {
    const payload = (customText ?? text).trim();
    if (!payload || !user || !request || sending) return;
    if (!canSend) {
      Alert.alert('Bilgi', 'Tamamlanmış veya iptal edilmiş taleplerde yeni mesaj gönderilemez.');
      return;
    }

    setSending(true);
    try {
      const sent = await cloudMessagesRepo.send(
        reqId,
        user.id,
        payload,
        otherUser?.id,
        request.item.title
      );
      setMessages(prev => (prev.some(m => m.id === sent.id) ? prev : [...prev, sent]));
      if (!customText) setText('');
    } catch (e: any) {
      Alert.alert('Gönderilemedi', e?.message || 'Mesaj gönderilirken bir hata oluştu.');
    } finally {
      setSending(false);
    }
  };

  const handlePickupArrival = async () => {
    if (!user || !request || sending || !canSend) return;
    setSending(true);
    try {
      const sent = await cloudMessagesRepo.sendPickupArrival(
        reqId,
        user.id,
        user.display_name || 'Öğrenci',
        request.item.pickup_point,
        request.item.title,
        otherUser?.id
      );
      setMessages(prev => (prev.some(m => m.id === sent.id) ? prev : [...prev, sent]));
      Alert.alert(
        'Teslim Noktası Bildirildi 📍',
        `${otherUser?.display_name || 'Karşı taraf'} için "${request.item.pickup_point}" konumunda beklediğinize dair anlık bildirim gönderildi.`
      );
    } catch (e: any) {
      Alert.alert('Hata', e?.message || 'Teslim noktası bildirimi gönderilemedi.');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerName} numberOfLines={1}>
            {otherUser?.display_name || 'Kampüs Sohbeti'}
          </Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {request
              ? `${request.item.title} • ${request.item.pickup_point}`
              : 'Buluşma Koordinasyonu'}
          </Text>
        </View>
        <View style={styles.shieldIcon}>
          <Ionicons name="shield-checkmark" size={18} color="#2e7d32" />
        </View>
      </View>

      {/* Safety Hint & Pickup Arrival Action */}
      <View style={styles.safetyStrip}>
        <Ionicons name="information-circle-outline" size={16} color={Colors.primary} />
        <Text style={styles.safetyText}>
          Telefon numarası paylaşmadan kampüs içi teslim saatini belirleyin.
        </Text>
        {canSend && (
          <TouchableOpacity
            onPress={() => void handlePickupArrival()}
            disabled={sending}
            style={styles.arrivalBtn}
            activeOpacity={0.85}
          >
            <Ionicons name="location" size={14} color="#ffffff" />
            <Text style={styles.arrivalBtnText}>Noktadayım</Text>
          </TouchableOpacity>
        )}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
      >
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="chatbubbles-outline" size={34} color={Colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>Sohbeti Başlatın</Text>
                <Text style={styles.emptyDesc}>
                  Teslim noktası ({request?.item.pickup_point || 'Kampüs'}) için uygun bir saat
                  önermek üzere aşağıdaki hızlı mesajları kullanabilirsiniz.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const mine = item.sender_id === user?.id;
              return (
                <View style={[styles.bubbleRow, mine ? styles.bubbleRowMine : styles.bubbleRowOther]}>
                  <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
                    {!mine && (
                      <Text style={styles.senderLabel}>
                        {item.sender?.display_name || otherUser?.display_name || 'Öğrenci'}
                      </Text>
                    )}
                    <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>
                      {item.body}
                    </Text>
                    <Text style={[styles.timeLabel, mine && styles.timeLabelMine]}>
                      {formatRelativeTime(item.created_at)}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* Quick Meeting Suggestions */}
        {canSend && (
          <View style={styles.quickWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickScroll}
            >
              {QUICK_CHIPS.map(chip => (
                <TouchableOpacity
                  key={chip}
                  style={styles.quickChip}
                  onPress={() => void handleSend(chip)}
                  disabled={sending}
                >
                  <Text style={styles.quickChipText}>{chip}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Input Bar */}
        {canSend ? (
          <View style={styles.inputBar}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Buluşma saati veya not yazın..."
              placeholderTextColor="#94a3b8"
              style={styles.input}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              onPress={() => void handleSend()}
              disabled={!text.trim() || sending}
              style={[
                styles.sendBtn,
                (!text.trim() || sending) && styles.sendBtnDisabled,
              ]}
              activeOpacity={0.85}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Ionicons name="send" size={18} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.closedBar}>
            <Ionicons name="lock-closed-outline" size={16} color="#64748b" />
            <Text style={styles.closedText}>
              Bu talep sonuçlandığı için sohbet salt okunur durumdadır.
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7fb' },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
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
  headerCenter: { flex: 1 },
  headerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  headerSub: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  shieldIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#e8f5e9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safetyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#dbeafe',
  },
  safetyText: {
    flex: 1,
    fontSize: 12,
    color: '#1e3a8a',
    fontFamily: 'SourceSans3_400Regular',
  },
  arrivalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0f766e',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  arrivalBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'SourceSans3_700Bold',
  },
  listContent: {
    padding: 16,
    gap: 10,
    flexGrow: 1,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#e0edff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  emptyDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 19,
    fontFamily: 'SourceSans3_400Regular',
  },
  bubbleRow: {
    flexDirection: 'row',
    width: '100%',
  },
  bubbleRowMine: { justifyContent: 'flex-end' },
  bubbleRowOther: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    gap: 4,
  },
  bubbleMine: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderBottomLeftRadius: 4,
  },
  senderLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    fontFamily: 'SourceSans3_600SemiBold',
  },
  bubbleText: {
    fontSize: 14,
    color: '#0f172a',
    lineHeight: 20,
    fontFamily: 'SourceSans3_400Regular',
  },
  bubbleTextMine: { color: '#ffffff' },
  timeLabel: {
    fontSize: 10,
    color: '#94a3b8',
    alignSelf: 'flex-end',
  },
  timeLabelMine: { color: 'rgba(255,255,255,0.78)' },
  quickWrap: {
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingVertical: 8,
  },
  quickScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  quickChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e293b',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'SourceSans3_400Regular',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#94a3b8' },
  closedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    backgroundColor: '#f1f5f9',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  closedText: {
    fontSize: 13,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
});
