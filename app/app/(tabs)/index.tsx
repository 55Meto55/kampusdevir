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
  Modal,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useItems } from '@/hooks/useItems';
import { useRequests } from '@/hooks/useRequests';
import { useAuth } from '@/lib/auth';
import { FilterChips, CATEGORY_ICONS } from '@/components/FilterChips';
import { ItemCard } from '@/components/ItemCard';
import { AdBanner } from '@/components/AdBanner';
import {
  ITEM_CATEGORIES,
  PICKUP_POINTS,
  SHARE_TYPES,
  type ShareType,
  type PickupPoint,
  type ItemCategory,
} from '@/constants';
import { Colors } from '@/constants/Colors';

type SortOption = 'newest' | 'oldest' | 'trust_desc';

export default function DiscoverScreen() {
  const { user } = useAuth();
  const { items, loading, error, refetch } = useItems();
  const { sentRequests, receivedRequests, createRequest, refetch: refetchRequests } = useRequests();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | 'all'>('all');
  const [selectedShareType, setSelectedShareType] = useState<ShareType | 'all'>('all');
  const [selectedPickupPoint, setSelectedPickupPoint] = useState<PickupPoint | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [onlyWithPhoto, setOnlyWithPhoto] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedCategory !== 'all') count += 1;
    if (selectedShareType !== 'all') count += 1;
    if (selectedPickupPoint !== 'all') count += 1;
    if (onlyWithPhoto) count += 1;
    if (sortBy !== 'newest') count += 1;
    return count;
  }, [selectedCategory, selectedShareType, selectedPickupPoint, onlyWithPhoto, sortBy]);

  const resetAllFilters = useCallback(() => {
    setSelectedCategory('all');
    setSelectedShareType('all');
    setSelectedPickupPoint('all');
    setOnlyWithPhoto(false);
    setSortBy('newest');
    setSearchQuery('');
  }, []);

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
    const list = items.filter(item => {
      const catMatch =
        selectedCategory === 'all' || (item.category || 'Diğer') === selectedCategory;
      const typeMatch = selectedShareType === 'all' || item.share_type === selectedShareType;
      const pointMatch = selectedPickupPoint === 'all' || item.pickup_point === selectedPickupPoint;
      const photoMatch = !onlyWithPhoto || Boolean(item.image_uri);
      const queryMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.pickup_point.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q);
      return catMatch && typeMatch && pointMatch && photoMatch && queryMatch;
    });

    if (sortBy === 'oldest') {
      return [...list].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    }
    if (sortBy === 'trust_desc') {
      return [...list].sort(
        (a, b) => (b.owner?.trust_score ?? 100) - (a.owner?.trust_score ?? 100)
      );
    }
    return list;
  }, [
    items,
    selectedCategory,
    selectedShareType,
    selectedPickupPoint,
    onlyWithPhoto,
    sortBy,
    searchQuery,
  ]);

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
          onPress={() => setFilterModalVisible(true)}
          style={[styles.filterIconBtn, activeFilterCount > 0 && styles.filterIconBtnActive]}
          activeOpacity={0.85}
          accessibilityLabel="Filtrele ve Sırala"
        >
          <Ionicons
            name="options-outline"
            size={21}
            color={activeFilterCount > 0 ? '#ffffff' : '#0d47a1'}
          />
          {activeFilterCount > 0 && (
            <View style={styles.filterCountBadge}>
              <Text style={styles.filterCountText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push('/gorsel-ara')}
          style={styles.visualSearchBtn}
          activeOpacity={0.85}
          accessibilityLabel="Görselden Benzer İlan Ara"
        >
          <Ionicons name="camera-outline" size={21} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Category & Share Type Filters */}
      <View style={styles.filtersWrap}>
        <FilterChips
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          selectedShareType={selectedShareType}
          onShareTypeChange={setSelectedShareType}
          selectedPickupPoint={selectedPickupPoint}
          onPickupPointChange={setSelectedPickupPoint}
          showPickupPoints={false}
        />
      </View>

      {/* Active Filter Summary Bar */}
      {(activeFilterCount > 0 || searchQuery.trim().length > 0) && (
        <View style={styles.activeFilterBar}>
          <Text style={styles.resultCountText}>{filteredItems.length} ilan bulundu</Text>
          <TouchableOpacity onPress={resetAllFilters} style={styles.clearInlineBtn}>
            <Ionicons name="refresh-outline" size={14} color={Colors.primary} />
            <Text style={styles.clearInlineText}>Filtreleri Sıfırla</Text>
          </TouchableOpacity>
        </View>
      )}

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
                  name={activeFilterCount > 0 || searchQuery ? 'search-outline' : 'cube-outline'}
                  size={40}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {activeFilterCount > 0 || searchQuery
                  ? 'Aramanıza uyan ilan bulunamadı'
                  : 'Henüz aktif ilan bulunmuyor'}
              </Text>
              <Text style={styles.emptyText}>
                {activeFilterCount > 0 || searchQuery
                  ? 'Filtreleri temizleyerek tüm kampüs ilanlarını görebilirsiniz.'
                  : 'Kampüste ilk paylaşımı başlatmak için Paylaş sekmesini kullanın.'}
              </Text>
              {(activeFilterCount > 0 || searchQuery) && (
                <TouchableOpacity onPress={resetAllFilters} style={styles.resetFilterBtn}>
                  <Text style={styles.resetFilterText}>Filtreleri Temizle</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null
        }
      />

      <AdBanner />

      {/* Advanced Filter & Sort Bottom Sheet Modal */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtrele ve Sırala</Text>
              <TouchableOpacity
                onPress={() => setFilterModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={22} color="#0f172a" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalBody}>
              {/* Sort */}
              <Text style={styles.modalSectionTitle}>Sıralama</Text>
              <View style={styles.modalChipsWrap}>
                {(
                  [
                    { key: 'newest', label: 'En Yeni', icon: 'time-outline' },
                    { key: 'trust_desc', label: 'Yüksek Güven Puanı', icon: 'shield-checkmark-outline' },
                    { key: 'oldest', label: 'En Eski', icon: 'hourglass-outline' },
                  ] as const
                ).map(opt => {
                  const active = sortBy === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setSortBy(opt.key)}
                      style={[styles.modalChip, active && styles.modalChipActive]}
                    >
                      <Ionicons
                        name={opt.icon}
                        size={14}
                        color={active ? '#ffffff' : '#475569'}
                      />
                      <Text style={[styles.modalChipText, active && styles.modalChipTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Categories */}
              <Text style={styles.modalSectionTitle}>Kategori</Text>
              <View style={styles.modalChipsWrap}>
                <TouchableOpacity
                  onPress={() => setSelectedCategory('all')}
                  style={[styles.modalChip, selectedCategory === 'all' && styles.modalChipTealActive]}
                >
                  <Text
                    style={[
                      styles.modalChipText,
                      selectedCategory === 'all' && styles.modalChipTextActive,
                    ]}
                  >
                    Tümü
                  </Text>
                </TouchableOpacity>
                {ITEM_CATEGORIES.map(cat => {
                  const active = selectedCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setSelectedCategory(cat)}
                      style={[styles.modalChip, active && styles.modalChipTealActive]}
                    >
                      <Ionicons
                        name={CATEGORY_ICONS[cat] as any}
                        size={14}
                        color={active ? '#ffffff' : '#0f766e'}
                      />
                      <Text style={[styles.modalChipText, active && styles.modalChipTextActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Share Type */}
              <Text style={styles.modalSectionTitle}>Paylaşım Türü</Text>
              <View style={styles.modalChipsWrap}>
                <TouchableOpacity
                  onPress={() => setSelectedShareType('all')}
                  style={[styles.modalChip, selectedShareType === 'all' && styles.modalChipActive]}
                >
                  <Text
                    style={[
                      styles.modalChipText,
                      selectedShareType === 'all' && styles.modalChipTextActive,
                    ]}
                  >
                    Tümü
                  </Text>
                </TouchableOpacity>
                {SHARE_TYPES.map(type => {
                  const active = selectedShareType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setSelectedShareType(type)}
                      style={[styles.modalChip, active && styles.modalChipActive]}
                    >
                      <Text style={[styles.modalChipText, active && styles.modalChipTextActive]}>
                        {type === 'free' ? 'Ücretsiz Hibe' : 'Takaslık'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Pickup Points */}
              <Text style={styles.modalSectionTitle}>Kampüs Teslim Noktası</Text>
              <View style={styles.modalChipsWrap}>
                <TouchableOpacity
                  onPress={() => setSelectedPickupPoint('all')}
                  style={[styles.modalChip, selectedPickupPoint === 'all' && styles.modalChipActive]}
                >
                  <Text
                    style={[
                      styles.modalChipText,
                      selectedPickupPoint === 'all' && styles.modalChipTextActive,
                    ]}
                  >
                    Tüm Noktalar
                  </Text>
                </TouchableOpacity>
                {PICKUP_POINTS.map(point => {
                  const active = selectedPickupPoint === point;
                  return (
                    <TouchableOpacity
                      key={point}
                      onPress={() => setSelectedPickupPoint(point)}
                      style={[styles.modalChip, active && styles.modalChipActive]}
                    >
                      <Text style={[styles.modalChipText, active && styles.modalChipTextActive]}>
                        {point}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Only With Photo */}
              <TouchableOpacity
                onPress={() => setOnlyWithPhoto(prev => !prev)}
                style={[styles.photoToggleRow, onlyWithPhoto && styles.photoToggleRowActive]}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={onlyWithPhoto ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={onlyWithPhoto ? Colors.primary : '#64748b'}
                />
                <Text style={styles.photoToggleText}>Sadece fotoğraflı ilanları göster</Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity onPress={resetAllFilters} style={styles.modalClearBtn}>
                <Text style={styles.modalClearText}>Temizle</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setFilterModalVisible(false)}
                style={styles.modalApplyBtn}
              >
                <Text style={styles.modalApplyText}>
                  Sonuçları Göster ({filteredItems.length})
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  skeletonImage: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#e2e8f0' },
  skeletonContent: { padding: 16, gap: 10 },
  skeletonLine: { height: 16, backgroundColor: '#e2e8f0', borderRadius: 8, width: '100%' },
  skeletonLineShort: { width: '60%' },
  filterIconBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dce4ef',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterIconBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  filterCountText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  activeFilterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  resultCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  clearInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clearInlineText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '84%',
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  modalSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginTop: 4,
    fontFamily: 'SourceSans3_700Bold',
  },
  modalChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  modalChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modalChipTealActive: {
    backgroundColor: '#0f766e',
    borderColor: '#0f766e',
  },
  modalChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  modalChipTextActive: {
    color: '#ffffff',
  },
  photoToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  photoToggleRowActive: {
    borderColor: Colors.primary,
    backgroundColor: '#eff6ff',
  },
  photoToggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  modalClearBtn: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalClearText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  modalApplyBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalApplyText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
