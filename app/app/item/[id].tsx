'use client';

import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Image, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { useItem } from '@/hooks/useItems';
import { useRequests } from '@/hooks/useRequests';
import { cloudItemsRepo } from '@/lib/cloudRepo';
import { Card, CardSection } from '@/components/Card';
import { Button } from '@/components/Button';
import { StatusBadge, ShareTypeBadge, TrustScoreBadge } from '@/components/Badge';
import { Colors } from '@/constants/Colors';
import { formatRelativeTime } from '@/lib/utils';

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams();
  const itemId = parseInt(id as string, 10);
  const { user } = useAuth();
  const { item, loading } = useItem(itemId);
  const { sentRequests, createRequest } = useRequests();
  const [requesting, setRequesting] = useState(false);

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
                <TrustScoreBadge score={item.owner?.trust_score || 100} />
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
              <Button
                variant="danger"
                fullWidth
                size="md"
                onPress={handleDeleteOwnItem}
                leftIcon={<Ionicons name="trash-outline" size={18} color="#ffffff" />}
              >
                İlanı Yayından Kaldır
              </Button>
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
  imageContainer: { width: '100%', height: 260, position: 'relative' },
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
    justifyContent: 'space-between',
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
  },
  ownerAvatarImg: { width: '100%', height: '100%' },
  ownerAvatarPlaceholder: {
    fontSize: 19,
    fontWeight: '700',
    color: '#ffffff',
    fontFamily: 'SourceSans3_700Bold',
  },
  ownerInfo: { flex: 1, gap: 2 },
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
  loadingImage: { height: 260, backgroundColor: '#e2e8f0' },
});
