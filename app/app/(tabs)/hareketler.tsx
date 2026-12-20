'use client';

import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  TouchableOpacity,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useRequests } from '@/hooks/useRequests';
import { Card, CardSection } from '@/components/Card';
import { Button } from '@/components/Button';
import { StatusBadge } from '@/components/Badge';
import { formatRelativeTime } from '@/lib/utils';
import { Colors } from '@/constants/Colors';
import type { Request, Item, User } from '@/types';

type RequestWithRelations = Request & {
  item: Item & { owner: User };
  requester: User;
};

export default function ActionsScreen() {
  const {
    sentRequests,
    receivedRequests,
    loading,
    error,
    refetch,
    acceptRequest,
    confirmDelivery,
    cancelRequest,
  } = useRequests();
  const [segment, setSegment] = useState<'gönderdiklerim' | 'gelenler'>('gönderdiklerim');
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const requests = segment === 'gönderdiklerim' ? sentRequests : receivedRequests;
  const isOwner = segment === 'gelenler';

  function handleAction(request: RequestWithRelations, action: 'accept' | 'confirm' | 'cancel') {
    const itemTitle = request.item?.title || 'bu ilan';
    const runAction = async (fn: () => Promise<void>) => {
      try {
        await fn();
      } catch (e: any) {
        Alert.alert('Hata', e?.message || 'İşlem gerçekleştirilemedi');
      }
    };

    switch (action) {
      case 'accept':
        Alert.alert(
          'Talebi Onayla',
          `"${itemTitle}" için gelen talebi onaylamak istiyor musunuz? İlan rezerve durumuna geçecek.`,
          [
            { text: 'Vazgeç', style: 'cancel' },
            { text: 'Onayla', onPress: () => void runAction(() => acceptRequest(request.id)) },
          ]
        );
        break;
      case 'confirm':
        Alert.alert(
          'Teslim Onayı',
          'Eşya kampüs teslim noktasında elden teslim edildi mi? Her iki taraf onayladığında güven puanınız artar.',
          [
            { text: 'Henüz Değil', style: 'cancel' },
            {
              text: 'Evet, Teslim Edildi',
              onPress: () => void runAction(() => confirmDelivery(request.id)),
            },
          ]
        );
        break;
      case 'cancel':
        Alert.alert(
          'Talebi İptal Et',
          `Bu ${isOwner ? 'gelen talebi' : 'gönderdiğiniz talebi'} iptal etmek istediğinizden emin misiniz?`,
          [
            { text: 'Vazgeç', style: 'cancel' },
            {
              text: 'Evet, İptal Et',
              style: 'destructive',
              onPress: () => void runAction(() => cancelRequest(request.id, isOwner)),
            },
          ]
        );
        break;
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Hareketlerim</Text>
        <Text style={styles.subtitle}>Gönderdiğiniz talepleri ve ilanlarınıza gelen istekleri yönetin</Text>
      </View>

      <View style={styles.segmentWrap}>
        <TouchableOpacity
          onPress={() => setSegment('gönderdiklerim')}
          style={[styles.segmentBtn, segment === 'gönderdiklerim' && styles.segmentBtnActive]}
          activeOpacity={0.85}
        >
          <Ionicons
            name="paper-plane-outline"
            size={16}
            color={segment === 'gönderdiklerim' ? '#ffffff' : '#475569'}
          />
          <Text
            style={[styles.segmentLabel, segment === 'gönderdiklerim' && styles.segmentLabelActive]}
          >
            Gönderdiklerim ({sentRequests.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSegment('gelenler')}
          style={[styles.segmentBtn, segment === 'gelenler' && styles.segmentBtnActive]}
          activeOpacity={0.85}
        >
          <Ionicons
            name="mail-unread-outline"
            size={16}
            color={segment === 'gelenler' ? '#ffffff' : '#475569'}
          />
          <Text style={[styles.segmentLabel, segment === 'gelenler' && styles.segmentLabelActive]}>
            Gelen İstekler ({receivedRequests.length})
          </Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Ionicons name="cloud-offline-outline" size={18} color="#b91c1c" />
          <Text style={styles.errorBannerText}>{error}</Text>
          <TouchableOpacity onPress={onRefresh} style={styles.retryBtn}>
            <Text style={styles.retryBtnText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <FlatList
        data={requests}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <RequestCard
            request={item as RequestWithRelations}
            isOwner={isOwner}
            onAction={handleAction}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <Ionicons
                  name={segment === 'gönderdiklerim' ? 'paper-plane-outline' : 'file-tray-full-outline'}
                  size={38}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {segment === 'gönderdiklerim'
                  ? 'Henüz bir ilana talep göndermediniz'
                  : 'İlanlarınıza gelen bekleyen istek yok'}
              </Text>
              <Text style={styles.emptyText}>
                {segment === 'gönderdiklerim'
                  ? 'Keşfet vitrinindeki ücretsiz veya takaslık eşyalara tek dokunuşla talep gönderebilirsiniz.'
                  : 'Paylaştığınız ilanlara kampüs arkadaşları talep gönderdiğinde burada listelenir.'}
              </Text>
              {segment === 'gönderdiklerim' && (
                <Button
                  variant="primary"
                  size="md"
                  onPress={() => router.push('/(tabs)')}
                  style={{ marginTop: 8 }}
                >
                  İlanları Keşfet
                </Button>
              )}
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

interface RequestCardProps {
  request: RequestWithRelations;
  isOwner: boolean;
  onAction: (request: RequestWithRelations, action: 'accept' | 'confirm' | 'cancel') => void;
}

const RequestCard = ({ request, isOwner, onAction }: RequestCardProps) => {
  const { item, requester, status } = request;
  const otherUser = isOwner ? requester : item.owner;
  const canAccept = status === 'pending' && isOwner;
  const canConfirm =
    status === 'accepted' && !request.owner_confirmed && !request.requester_confirmed;
  const canConfirmRequester =
    status === 'accepted' &&
    request.owner_confirmed &&
    !request.requester_confirmed &&
    !isOwner;
  const canConfirmOwner =
    status === 'accepted' &&
    request.requester_confirmed &&
    !request.owner_confirmed &&
    isOwner;
  const canCancel = ['pending', 'accepted'].includes(status);

  const getItemStatus = (): 'available' | 'reserved' | 'completed' => {
    if (item.status === 'available') return 'available';
    if (item.status === 'reserved') return 'reserved';
    return 'completed';
  };

  return (
    <Card style={styles.card} onPress={() => router.push(`/item/${item.id}`)}>
      <CardSection>
        <View style={styles.cardHeader}>
          {item.image_uri ? (
            <Image source={{ uri: item.image_uri }} style={styles.itemThumb} resizeMode="cover" />
          ) : (
            <View style={styles.itemThumbPlaceholder}>
              <Ionicons name="cube-outline" size={24} color={Colors.primary} />
            </View>
          )}
          <View style={styles.itemDetails}>
            <Text style={styles.itemTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.itemMeta}>
              <StatusBadge status={getItemStatus()} />
              <View style={styles.pickupInline}>
                <Ionicons name="location-outline" size={13} color="#64748b" />
                <Text style={styles.pickupText} numberOfLines={1}>
                  {item.pickup_point}
                </Text>
              </View>
            </View>
            <Text style={styles.timeText}>{formatRelativeTime(request.created_at)}</Text>
          </View>
        </View>
      </CardSection>

      <CardSection divider>
        <View style={styles.otherUser}>
          <Ionicons name="person-circle-outline" size={20} color={Colors.primary} />
          <Text style={styles.otherUserLabel}>{isOwner ? 'Talep Eden:' : 'İlan Sahibi:'}</Text>
          <Text style={styles.otherUserName} numberOfLines={1}>
            {otherUser?.display_name || 'Öğrenci'}
          </Text>
          <View style={styles.trustTag}>
            <Ionicons name="shield-checkmark" size={12} color="#2e7d32" />
            <Text style={styles.trustText}>{otherUser?.trust_score ?? 100}</Text>
          </View>
        </View>
      </CardSection>

      <CardSection divider>
        <View style={styles.actions}>
          {(status === 'pending' || status === 'accepted') && (
            <Button
              variant="secondary"
              size="sm"
              onPress={() => router.push(`/sohbet/${request.id}`)}
              leftIcon={<Ionicons name="chatbubble-ellipses-outline" size={15} color={Colors.primary} />}
            >
              Sohbet / Buluşma
            </Button>
          )}
          {canAccept && (
            <Button variant="primary" size="sm" onPress={() => onAction(request, 'accept')}>
              Talebi Onayla
            </Button>
          )}
          {(canConfirm || canConfirmRequester || canConfirmOwner) && (
            <Button variant="primary" size="sm" onPress={() => onAction(request, 'confirm')}>
              Teslimi Onayla
            </Button>
          )}
          {canCancel && (
            <Button variant="outline" size="sm" onPress={() => onAction(request, 'cancel')}>
              İptal Et
            </Button>
          )}
          {status === 'completed' && (
            <View style={styles.completedChip}>
              <Ionicons name="checkmark-circle" size={16} color="#2e7d32" />
              <Text style={styles.completedText}>Teslim Tamamlandı</Text>
            </View>
          )}
          {status === 'cancelled' && (
            <View style={styles.cancelledChip}>
              <Ionicons name="close-circle" size={16} color="#64748b" />
              <Text style={styles.cancelledText}>İptal Edildi</Text>
            </View>
          )}
        </View>
      </CardSection>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7fb' },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 4,
    backgroundColor: '#e2e8f0',
    borderRadius: 14,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  segmentBtnActive: {
    backgroundColor: Colors.primary,
    elevation: 2,
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  segmentLabelActive: {
    color: '#ffffff',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#991b1b',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  retryBtn: {
    backgroundColor: '#b91c1c',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 36,
    gap: 12,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 60,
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
    color: '#1e293b',
    fontFamily: 'SourceSans3_700Bold',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
    textAlign: 'center',
    lineHeight: 20,
  },
  card: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  cardHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  itemThumb: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: '#e2e8f0',
    flexShrink: 0,
  },
  itemThumbPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: '#e0edff',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  itemDetails: { flex: 1, minWidth: 0, gap: 6 },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  itemMeta: { flexDirection: 'row', alignItems: 'center', rowGap: 6, columnGap: 8, flexWrap: 'wrap' },
  pickupInline: { flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 1 },
  pickupText: { fontSize: 12, color: '#64748b', fontFamily: 'SourceSans3_400Regular', flexShrink: 1 },
  timeText: { fontSize: 11, color: '#94a3b8', fontFamily: 'SourceSans3_400Regular' },
  otherUser: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'nowrap' },
  otherUserLabel: { fontSize: 13, color: '#64748b', fontFamily: 'SourceSans3_400Regular', flexShrink: 0 },
  otherUserName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    fontFamily: 'SourceSans3_600SemiBold',
    flex: 1,
    minWidth: 0,
  },
  trustTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    flexShrink: 0,
  },
  trustText: { fontSize: 12, fontWeight: '700', color: '#2e7d32' },
  actions: { flexDirection: 'row', alignItems: 'center', rowGap: 8, columnGap: 8, flexWrap: 'wrap' },
  completedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  completedText: { fontSize: 13, fontWeight: '700', color: '#2e7d32' },
  cancelledChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  cancelledText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
});
