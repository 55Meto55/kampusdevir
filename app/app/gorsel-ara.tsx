'use client';

import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/lib/auth';
import { cloudVisualSearchRepo } from '@/lib/cloudRepo';
import { Card, CardSection } from '@/components/Card';
import { ShareTypeBadge, CompositeTrustBadge } from '@/components/Badge';
import { Colors } from '@/constants/Colors';
import type { VisualMatchResult } from '@/types';

export default function VisualSearchScreen() {
  const { user } = useAuth();
  const [queryImage, setQueryImage] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [totalScanned, setTotalScanned] = useState<number>(0);
  const [matches, setMatches] = useState<VisualMatchResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const runVisualSearch = async (uri: string) => {
    setQueryImage(uri);
    setScanning(true);
    setError(null);
    setMatches([]);

    try {
      const res = await cloudVisualSearchRepo.findSimilarByImage(uri, user?.id);
      setTotalScanned(res.totalScanned);
      setMatches(res.matches);
    } catch (e: any) {
      setError(e?.message || 'Görsel benzerlik araması tamamlanamadı.');
    } finally {
      setScanning(false);
    }
  };

  const handleTakePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Kamera İzni', 'Görsel arama için kamera izni vermeniz gerekiyor.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.72,
    });
    if (!result.canceled && result.assets[0]) {
      void runVisualSearch(result.assets[0].uri);
    }
  };

  const handlePickGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.72,
    });
    if (!result.canceled && result.assets[0]) {
      void runVisualSearch(result.assets[0].uri);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Görselden Benzer İlan Ara</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={['#0d47a1', '#1565c0', '#0284c7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View style={styles.heroIconWrap}>
            <Ionicons name="scan-outline" size={26} color="#ffffff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Kamerayla Eşya Eşleştir</Text>
            <Text style={styles.heroSub}>
              Aradığınız kitap, hesap makinesi veya ekipmanın fotoğrafını çekin; Supabase Storage
              görsel benzerlik motoru kampüsteki en yakın ilanları bulsun.
            </Text>
          </View>
        </LinearGradient>

        {/* Action Buttons */}
        <View style={styles.captureRow}>
          <TouchableOpacity
            onPress={handleTakePhoto}
            disabled={scanning}
            style={styles.captureTile}
            activeOpacity={0.85}
          >
            <View style={styles.captureIcon}>
              <Ionicons name="camera" size={24} color={Colors.primary} />
            </View>
            <Text style={styles.captureTitle}>Fotoğraf Çek</Text>
            <Text style={styles.captureSub}>Anlık kamera taraması</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handlePickGallery}
            disabled={scanning}
            style={styles.captureTile}
            activeOpacity={0.85}
          >
            <View style={styles.captureIcon}>
              <Ionicons name="images" size={24} color={Colors.primary} />
            </View>
            <Text style={styles.captureTitle}>Galeriden Seç</Text>
            <Text style={styles.captureSub}>Kayıtlı görselle ara</Text>
          </TouchableOpacity>
        </View>

        {/* Query Preview */}
        {queryImage && (
          <Card style={styles.previewCard}>
            <CardSection>
              <Text style={styles.sectionLabel}>Aranan Ürün Fotoğrafı</Text>
              <View style={styles.previewWrap}>
                <Image source={{ uri: queryImage }} style={styles.previewImage} resizeMode="cover" />
                {scanning && (
                  <View style={styles.scanOverlay}>
                    <ActivityIndicator size="large" color="#ffffff" />
                    <Text style={styles.scanText}>
                      Kampüs ilanlarıyla görsel benzerlik hesaplanıyor...
                    </Text>
                  </View>
                )}
              </View>
            </CardSection>
          </Card>
        )}

        {/* Error */}
        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={20} color="#b91c1c" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Results */}
        {!scanning && queryImage && !error && (
          <View style={styles.resultsSection}>
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsTitle}>Benzer Kampüs İlanları</Text>
              <Text style={styles.resultsMeta}>{totalScanned} ilan tarandı</Text>
            </View>

            {matches.length === 0 ? (
              <Card style={styles.emptyCard}>
                <CardSection>
                  <Text style={styles.emptyText}>
                    Şu anda görsel içeren aktif kampüs ilanı bulunamadı.
                  </Text>
                </CardSection>
              </Card>
            ) : (
              matches.map(({ item, similarity, reason }) => (
                <Card
                  key={item.id}
                  style={styles.matchCard}
                  padding={0}
                  onPress={() => router.push(`/item/${item.id}`)}
                >
                  <View style={styles.matchRow}>
                    {item.image_uri ? (
                      <Image
                        source={{ uri: item.image_uri }}
                        style={styles.matchThumb}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.matchThumbFallback}>
                        <Ionicons name="cube-outline" size={26} color={Colors.primary} />
                      </View>
                    )}

                    <View style={styles.matchInfo}>
                      <View style={styles.matchTopRow}>
                        <View
                          style={[
                            styles.simBadge,
                            similarity >= 75
                              ? styles.simBadgeHigh
                              : similarity >= 50
                                ? styles.simBadgeMid
                                : styles.simBadgeLow,
                          ]}
                        >
                          <Ionicons name="sparkles" size={12} color="#ffffff" />
                          <Text style={styles.simText}>%{similarity} Eşleşme</Text>
                        </View>
                        <ShareTypeBadge type={item.share_type} />
                      </View>

                      <Text style={styles.matchTitle} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <Text style={styles.matchReason} numberOfLines={1}>
                        {reason} • {item.pickup_point}
                      </Text>

                      <CompositeTrustBadge
                        eduEmail={item.owner?.edu_email}
                        trustScore={item.owner?.trust_score ?? 100}
                        completedDeliveries={item.owner?.completed_deliveries ?? 0}
                        openReportsCount={item.owner?.open_reports_count ?? 0}
                        compact
                      />
                    </View>
                  </View>
                </Card>
              ))
            )}
          </View>
        )}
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
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  scrollContent: { padding: 16, paddingBottom: 40, gap: 14 },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 20,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    fontFamily: 'SourceSans3_700Bold',
  },
  heroSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 3,
    lineHeight: 17,
    fontFamily: 'SourceSans3_400Regular',
  },
  captureRow: { flexDirection: 'row', gap: 12 },
  captureTile: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#93c5fd',
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  captureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e0edff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0d47a1',
    fontFamily: 'SourceSans3_700Bold',
  },
  captureSub: {
    fontSize: 11,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  previewCard: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 10,
    fontFamily: 'SourceSans3_600SemiBold',
  },
  previewWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 4 / 3,
    maxHeight: 240,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
  },
  previewImage: { width: '100%', height: '100%' },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13, 71, 161, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  scanText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 12,
    padding: 12,
  },
  errorText: { flex: 1, fontSize: 13, color: '#991b1b' },
  resultsSection: { gap: 10 },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  resultsMeta: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  emptyCard: { borderRadius: 16 },
  emptyText: { fontSize: 14, color: '#64748b', textAlign: 'center' },
  matchCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    gap: 12,
  },
  matchThumb: {
    width: 88,
    height: 88,
    borderRadius: 12,
    backgroundColor: '#e2e8f0',
    flexShrink: 0,
  },
  matchThumbFallback: {
    width: 88,
    height: 88,
    borderRadius: 12,
    backgroundColor: '#e0edff',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  matchInfo: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  matchTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  simBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  simBadgeHigh: { backgroundColor: '#15803d' },
  simBadgeMid: { backgroundColor: '#0284c7' },
  simBadgeLow: { backgroundColor: '#64748b' },
  simText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  matchTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  matchReason: {
    fontSize: 12,
    color: '#475569',
    fontFamily: 'SourceSans3_400Regular',
  },
});
