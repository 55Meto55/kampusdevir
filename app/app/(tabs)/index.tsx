'use client';

import { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useItems } from '@/hooks/useItems';
import { useRequests } from '@/hooks/useRequests';
import { useAuth } from '@/lib/auth';
import { FilterChips } from '@/components/FilterChips';
import { ItemCard } from '@/components/ItemCard';
import { AdBanner } from '@/components/AdBanner';
import { type ShareType, type PickupPoint } from '@/constants';
import { Colors } from '@/constants/Colors';

export default function DiscoverScreen() {
  const { user } = useAuth();
  const { items, loading, error, refetch } = useItems();
  const { sentRequests, receivedRequests, createRequest, refetch: refetchRequests } = useRequests();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedShareType, setSelectedShareType] = useState<ShareType | 'all'>('all');
  const [selectedPickupPoint, setSelectedPickupPoint] = useState<PickupPoint | 'all'>('all');

  useFocusEffect(
    useCallback(() => {
      void refetch();
      void refetchRequests();
    }, [refetch, refetchRequests])
  );

  const badgeCount = useMemo(() => {
    const incomingPending = receivedRequests.filter(r => r.status === 'pending').length;
    const activeSent = sentRequests.filter(r => r.status === 'accepted').length;
    return incomingPending + activeSent;
  }, [receivedRequests, sentRequests]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter(item => {
      const typeMatch = selectedShareType === 'all' || item.share_type === selectedShareType;
      const pointMatch = selectedPickupPoint === 'all' || item.pickup_point === selectedPickupPoint;
      const queryMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.pickup_point.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q);
      return typeMatch && pointMatch && queryMatch;
    });
  }, [items, selectedShareType, selectedPickupPoint, searchQuery]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchRequests()]);
    setRefreshing(false);
  }, [refetch, refetchRequests]);

  const handleRequest = async (itemId: number) => {
    try {
      await createRequest(itemId);
      await Promise.all([refetch(), refetchRequests()]);
      Alert.alert('Talep Gönderildi', 'İlan sahibi onayladığında eşya sizin için rezerve edilecek.');
    } catch (e: any) {
      Alert.alert('Bilgi', e.message || 'Talep gönderilemedi');
    }
  };

  const hasRequested = (itemId: number) => {
    return sentRequests.some(req => req.item_id === itemId && req.status !== 'cancelled');
  };

  if (loading && items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <LoadingView />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.campusBadge}>
            <Ionicons name="school" size={13} color={Colors.primary} />
            <Text style={styles.campusBadgeText}>
              {user?.university_domain || 'Kampüs Vitrini'}
            </Text>
          </View>
          <Text style={styles.greeting}>
            Merhaba, {user?.display_name?.split(' ')[0] || 'Öğrenci'} 👋
          </Text>
          <Text style={styles.subtitle}>Kampüste paylaşılan güncel öğrenci ilanları</Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/bildirimler')}
          style={styles.bellButton}
          activeOpacity={0.8}
          accessibilityLabel="Bildirimler"
        >
          <Ionicons name="notifications-outline" size={24} color="#0f172a" />
          <View style={styles.bellDot}>
            {badgeCount > 0 ? (
              <Text style={styles.bellDotText}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
            ) : null}
          </View>
        </TouchableOpacity>
      </View>

      {/* Search Box + Visual Camera Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={19} color="#64748b" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Kitap, ders notu, hesap makinesi ara..."
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          onPress={() => router.push('/gorsel-ara')}
          style={styles.visualSearchBtn}
          activeOpacity={0.85}
          accessibilityLabel="Görselden Benzer İlan Ara"
        >
          <Ionicons name="camera-outline" size={21} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Filters */}
      <View style={styles.filtersWrap}>
        <FilterChips
          selectedShareType={selectedShareType}
          onShareTypeChange={setSelectedShareType}
          selectedPickupPoint={selectedPickupPoint}
          onPickupPointChange={setSelectedPickupPoint}
        />
      </View>

      {/* Error / Offline Banner */}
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
        data={filteredItems}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <ItemCard
            item={item as any}
            onPress={() => router.push(`/item/${item.id}`)}
            showRequestButton={item.owner_id !== user?.id}
            onRequestPress={() => handleRequest(item.id)}
            requestDisabled={hasRequested(item.id)}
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
              <View style={styles.emptyIconWrap}>
                <Ionicons
                  name={
                    selectedShareType !== 'all' || selectedPickupPoint !== 'all' || searchQuery
                      ? 'search-outline'
                      : 'cube-outline'
                  }
                  size={40}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {selectedShareType !== 'all' || selectedPickupPoint !== 'all' || searchQuery
                  ? 'Aramanıza uyan ilan bulunamadı'
                  : 'Henüz aktif ilan bulunmuyor'}
              </Text>
              <Text style={styles.emptyText}>
                {selectedShareType !== 'all' || selectedPickupPoint !== 'all' || searchQuery
                  ? 'Filtreleri temizleyerek tüm kampüs ilanlarını görebilirsiniz.'
                  : 'Kampüste ilk paylaşımı başlatmak için Paylaş sekmesini kullanın.'}
              </Text>
              {(selectedShareType !== 'all' || selectedPickupPoint !== 'all' || searchQuery) && (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedShareType('all');
                    setSelectedPickupPoint('all');
                    setSearchQuery('');
                  }}
                  style={styles.resetFilterBtn}
                >
                  <Text style={styles.resetFilterText}>Filtreleri Temizle</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null
        }
      />

      <AdBanner />
    </SafeAreaView>
  );
}

const LoadingView = () => (
  <View style={styles.loadingContainer}>
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonImage} />
      <View style={styles.skeletonContent}>
        <View style={styles.skeletonLine} />
        <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
      </View>
    </View>
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonImage} />
      <View style={styles.skeletonContent}>
        <View style={styles.skeletonLine} />
        <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7fb' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
  headerLeft: { flex: 1, gap: 2 },
  campusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#e0edff',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: 4,
  },
  campusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    fontFamily: 'SourceSans3_600SemiBold',
  },
  greeting: {
    fontSize: 23,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  bellButton: {
    position: 'relative',
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    minWidth: 10,
    height: 10,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  bellDotText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '800',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#dde5f0',
    paddingHorizontal: 14,
    height: 46,
    gap: 8,
  },
  visualSearchBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'SourceSans3_400Regular',
    paddingVertical: 8,
  },
  filtersWrap: {
    paddingBottom: 8,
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
    paddingBottom: 32,
    gap: 14,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 56,
    gap: 10,
  },
  emptyIconWrap: {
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
  resetFilterBtn: {
    marginTop: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  resetFilterText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  loadingContainer: { padding: 16, gap: 14 },
  skeletonCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#edf2f7',
  },
  skeletonImage: { width: '100%', aspectRatio: 4 / 3, maxHeight: 220, backgroundColor: '#e2e8f0' },
  skeletonContent: { padding: 16, gap: 10 },
  skeletonLine: { height: 16, backgroundColor: '#e2e8f0', borderRadius: 8, width: '100%' },
  skeletonLineShort: { width: '60%' },
});
