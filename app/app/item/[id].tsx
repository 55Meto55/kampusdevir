'use client';

import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { useItem } from '@/hooks/useItems';
import { useRequests } from '@/hooks/useRequests';
import { cloudItemsRepo, cloudReportsRepo } from '@/lib/cloudRepo';
import { Card, CardSection } from '@/components/Card';
import { Button } from '@/components/Button';
import { StatusBadge, ShareTypeBadge, CompositeTrustBadge } from '@/components/Badge';
import { AdBanner } from '@/components/AdBanner';
import { REPORT_REASONS } from '@/constants';
import { Colors } from '@/constants/Colors';
import { formatRelativeTime } from '@/lib/utils';

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams();
  const itemId = parseInt(id as string, 10);
  const { user } = useAuth();
  const { item, loading, refetch } = useItem(itemId);
  const { sentRequests, createRequest } = useRequests();
  const [requesting, setRequesting] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reporting, setReporting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch])
  );

  const alreadyRequested = sentRequests.some(
    req => req.item_id === itemId && req.status !== 'cancelled'
  );

  const handleRequest = async () => {
    if (!user) {
      Alert.alert('Hata', 'Giriş yapmalısınız');
      return;
    }
    if (item?.owner_id === user.id) {
      Alert.alert('Bilgi', 'Kendi ilanınıza talep gönderemezsiniz');
      return;
    }
    if (item?.status !== 'available') {
      Alert.alert('Bilgi', 'Bu ilan şu anda rezerve edilmiş veya tamamlanmış');
      return;
    }

    setRequesting(true);
    try {
      await createRequest(itemId);
      Alert.alert('Talep Gönderildi', 'İlan sahibi onayladığında eşya sizin için ayrılacak.', [
        { text: 'Tamam', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Bilgi', e.message || 'Talep gönderilemedi');
    } finally {
      setRequesting(false);
    }
  };

  const handleDeleteOwnItem = () => {
    if (!item) return;
    Alert.alert('İlanı Kaldır', 'Bu ilanı yayından kaldırmak istediğinizden emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'İlanı Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await cloudItemsRepo.delete(item.id);
            Alert.alert('Silindi', 'İlanınız yayından kaldırıldı.', [
              { text: 'Tamam', onPress: () => router.back() },
            ]);
          } catch (e: any) {
            Alert.alert('Hata', e?.message || 'İlan silinemedi');
          }
        },
      },
    ]);
  };

  const handleReportReason = async (reason: string) => {
    if (!user || !item) return;
    setReporting(true);
    try {
      await cloudReportsRepo.reportItem(item.id, user.id, reason);
      setReportModalVisible(false);
      Alert.alert(
        'Bildirim Alındı',
        'İlan moderasyon incelemesine iletildi. Kampüs güvenliğine katkınız için teşekkürler.'
      );
    } catch (e: any) {
      setReportModalVisible(false);
      Alert.alert('Bilgi', e?.message || 'Bildirim gönderilemedi.');
    } finally {
      setReporting(false);
    }
  };

  if (loading || !item) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#0f172a" />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>İlan Detayı</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingImage} />
      </SafeAreaView>
    );
  }

  const isOwner = item.owner_id === user?.id;
  const canRequest = !isOwner && item.status === 'available';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Navigation Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          İlan Detayı
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Cover Image or Gradient */}
        <View style={styles.imageContainer}>
          {item.image_uri ? (
            <Image source={{ uri: item.image_uri }} style={styles.image} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={item.share_type === 'free' ? ['#0d47a1', '#1976d2'] : ['#0f766e', '#14b8a6']}
              style={styles.fallbackHero}
            >
              <Ionicons
                name={item.share_type === 'free' ? 'gift-outline' : 'swap-horizontal-outline'}
                size={56}
                color="#ffffff"
              />
            </LinearGradient>
          )}
          <View style={styles.imageBadges}>
            <ShareTypeBadge type={item.share_type} />
            <StatusBadge status={item.status} />
          </View>
        </View>

        <View style={styles.content}>
          {item.category ? (
            <View style={styles.categoryTag}>
              <Ionicons name="pricetag-outline" size={13} color="#0f766e" />
              <Text style={styles.categoryTagText}>{item.category}</Text>
            </View>
          ) : null}
          <Text style={styles.title}>{item.title}</Text>

          {/* Description */}
          <Card style={styles.card}>
            <CardSection>
              <Text style={styles.sectionLabel}>İlan Açıklaması</Text>
              <Text style={styles.description}>{item.description}</Text>
            </CardSection>
          </Card>

          {/* Pickup & Timing */}
          <Card style={styles.card}>
            <CardSection divider>
              <View style={styles.detailItem}>
                <View style={styles.detailIconBox}>
                  <Ionicons name="location" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailLabel}>Kampüs Teslim Noktası</Text>
                  <Text style={styles.detailValue}>{item.pickup_point}</Text>
                </View>
              </View>
            </CardSection>
            <CardSection>
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <View style={styles.detailIconBox}>
                    <Ionicons name="time-outline" size={20} color={Colors.primary} />
                  </View>
                  <View>
                    <Text style={styles.detailLabel}>Yayınlanma</Text>
                    <Text style={styles.detailValue}>{formatRelativeTime(item.created_at)}</Text>
                  </View>
                </View>
              </View>
            </CardSection>
          </Card>

          {/* Owner Info */}
          <Card style={styles.card}>
            <CardSection>
              <Text style={styles.sectionLabel}>Paylaşan Öğrenci</Text>
              <View style={styles.ownerRow}>
                <View style={styles.ownerAvatar}>
                  {item.owner?.avatar_uri ? (
                    <Image source={{ uri: item.owner.avatar_uri }} style={styles.ownerAvatarImg} />
                  ) : (
                    <Text style={styles.ownerAvatarPlaceholder}>
                      {item.owner?.display_name?.charAt(0).toUpperCase() || 'Ö'}
                    </Text>
                  )}
                </View>
                <View style={styles.ownerInfo}>
                  <Text style={styles.ownerName}>{item.owner?.display_name || 'Öğrenci'}</Text>
                  <Text style={styles.ownerMeta}>
                    {item.owner?.department
                      ? `${item.owner.department}${item.owner.class_year ? ` • ${item.owner.class_year}` : ''}`
                      : item.owner?.university_domain || '.edu.tr doğrulamalı'}
                  </Text>
                </View>
              </View>
              <View style={{ marginTop: 10 }}>
                <CompositeTrustBadge
                  eduEmail={item.owner?.edu_email}
                  trustScore={item.owner?.trust_score ?? 100}
                  completedDeliveries={item.owner?.completed_deliveries ?? 0}
                  openReportsCount={item.owner?.open_reports_count ?? 0}
                />
              </View>
              {item.owner?.bio ? <Text style={styles.ownerBio}>“{item.owner.bio}”</Text> : null}
            </CardSection>
          </Card>

          {/* Action Buttons */}
          <View style={styles.actions}>
            {canRequest && (
              <Button
                variant={alreadyRequested ? 'secondary' : 'primary'}
                fullWidth
                size="lg"
                disabled={alreadyRequested}
                loading={requesting}
                onPress={handleRequest}
                leftIcon={
                  <Ionicons
                    name={alreadyRequested ? 'checkmark-circle' : 'hand-right-outline'}
                    size={20}
                    color={alreadyRequested ? Colors.primary : '#ffffff'}
                  />
                }
              >
                {alreadyRequested
                  ? 'Talep Gönderildi'
                  : requesting
                    ? 'Gönderiliyor...'
                    : 'Bu İlanı Talep Et'}
              </Button>
            )}
            {isOwner && item.status === 'available' && (
              <>
                <Button
                  variant="secondary"
                  fullWidth
                  size="md"
                  onPress={() => router.push(`/item/${item.id}/edit`)}
                  leftIcon={<Ionicons name="create-outline" size={18} color={Colors.primary} />}
                >
                  İlanı Düzenle
                </Button>
                <Button
                  variant="danger"
                  fullWidth
                  size="md"
                  onPress={handleDeleteOwnItem}
                  leftIcon={<Ionicons name="trash-outline" size={18} color="#ffffff" />}
                >
                  İlanı Yayından Kaldır
                </Button>
              </>
            )}
            {!isOwner && (
              <TouchableOpacity
                onPress={() => setReportModalVisible(true)}
                style={styles.reportBtn}
                activeOpacity={0.8}
              >
                <Ionicons name="flag-outline" size={16} color="#b91c1c" />
                <Text style={styles.reportBtnText}>Uygunsuz İlanı Bildir</Text>
              </TouchableOpacity>
            )}
            {isOwner && item.status === 'reserved' && (
              <Button
                variant="outline"
                fullWidth
                size="lg"
                onPress={() => router.push('/(tabs)/hareketler')}
              >
                Rezerve Edildi — Hareketlere Git
              </Button>
            )}
          </View>
        </View>
      </ScrollView>

      <AdBanner />

      <Modal
        visible={reportModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setReportModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>İlanı Bildir</Text>
            <Text style={styles.modalSub}>
              Lütfen bu ilanı neden bildirmek istediğinizi seçin:
            </Text>
            <View style={styles.modalReasons}>
              {REPORT_REASONS.map(reason => (
                <TouchableOpacity
                  key={reason}
                  disabled={reporting}
                  onPress={() => void handleReportReason(reason)}
                  style={styles.reasonItem}
                >
                  <Text style={styles.reasonText}>{reason}</Text>
                  <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
                </TouchableOpacity>
              ))}
            </View>
            <Button
              variant="outline"
              size="md"
              fullWidth
              disabled={reporting}
              onPress={() => setReportModalVisible(false)}
            >
              Vazgeç
            </Button>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7fb' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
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
  topBarTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  scrollContent: { paddingBottom: 48, gap: 16 },
  imageContainer: {
    width: '100%',
    aspectRatio: 4 / 3,
    maxHeight: 320,
    position: 'relative',
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  fallbackHero: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageBadges: {
    position: 'absolute',
    bottom: 14,
    left: 16,
    right: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  content: { paddingHorizontal: 16, gap: 14 },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 29,
    fontFamily: 'SourceSans3_700Bold',
  },
  card: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    fontFamily: 'SourceSans3_600SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    color: '#1e293b',
    lineHeight: 23,
    fontFamily: 'SourceSans3_400Regular',
  },
  detailRow: { flexDirection: 'row', gap: 16 },
  detailItem: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  detailIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLabel: { fontSize: 12, color: '#64748b', fontFamily: 'SourceSans3_400Regular' },
  detailValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  ownerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ownerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  ownerAvatarImg: { width: '100%', height: '100%' },
  ownerAvatarPlaceholder: {
    fontSize: 19,
    fontWeight: '700',
    color: '#ffffff',
    fontFamily: 'SourceSans3_700Bold',
  },
  ownerInfo: { flex: 1, minWidth: 0, gap: 2 },
  ownerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  ownerMeta: { fontSize: 13, color: '#64748b', fontFamily: 'SourceSans3_400Regular' },
  ownerBio: {
    marginTop: 10,
    fontSize: 13,
    fontStyle: 'italic',
    color: '#475569',
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 10,
  },
  actions: { gap: 12, paddingTop: 4 },
  loadingImage: { width: '100%', aspectRatio: 4 / 3, maxHeight: 300, backgroundColor: '#e2e8f0' },
  categoryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#f0fdfa',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  categoryTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f766e',
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  reportBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#b91c1c',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  modalSub: {
    fontSize: 13,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  modalReasons: { gap: 8 },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  reasonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
});
