'use client';

import { View, Text, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

export default function Index() {
  const { isAuthenticated, isLoading } = useAuth();
  useLocalSearchParams();

  if (!isLoading) {
    if (isAuthenticated) {
      router.replace('/(tabs)');
    } else {
      router.replace('/auth');
    }
    return null;
  }

  return (
    <LinearGradient colors={['#0d47a1', '#1565c0', '#1e88e5']} style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Ionicons name="school" size={80} color="#fff" />
        </View>
        <Text style={styles.title}>KampüsDevir</Text>
        <Text style={styles.subtitle}>Kampüs içi güvenli paylaşım & takas ağı</Text>
        <View style={styles.features}>
          <FeatureItem icon="shield-checkmark" text=".edu.tr doğrulamalı güvenli ağ" />
          <FeatureItem icon="location" text="Kampüs teslim noktaları" />
          <FeatureItem icon="swap-horizontal" text="Ücretsiz veya Takas" />
          <FeatureItem icon="star" text="Güven puanı sistemi" />
        </View>
        <View style={styles.studioSignatureWrap}>
          <View style={styles.studioLine} />
          <LinearGradient
            colors={['rgba(255,255,255,0.22)', 'rgba(251,191,36,0.20)', 'rgba(255,255,255,0.14)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.studioBadge}
          >
            <View style={styles.studioBadgeTopRow}>
              <Ionicons name="sparkles" size={14} color="#fde047" />
              <Text style={styles.studioTag}>PALA STÜDYO</Text>
              <Ionicons name="sparkles" size={14} color="#fde047" />
            </View>
            <Text style={styles.studioSub}>Özgün Mobil Uygulama Tasarımı</Text>
          </LinearGradient>
          <View style={styles.studioLine} />
        </View>
      </View>
    </LinearGradient>
  );
}

const FeatureItem = ({ icon, text }: { icon: string; text: string }) => (
  <View style={styles.featureItem}>
    <Ionicons name={icon as any} size={20} color="#fff" style={styles.featureIcon} />
    <Text style={styles.featureText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 32, justifyContent: 'center', alignItems: 'center' },
  logoContainer: { marginBottom: 24 },
  title: { fontSize: 36, fontWeight: '800', color: '#fff', fontFamily: 'SourceSans3_800ExtraBold', letterSpacing: -0.5, marginBottom: 8 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.9)', fontFamily: 'SourceSans3_400Regular', textAlign: 'center', marginBottom: 40 },
  features: { width: '100%', gap: 16 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  featureIcon: { width: 28 },
  featureText: { fontSize: 15, color: '#fff', fontFamily: 'SourceSans3_500Medium' },
  studioSignatureWrap: {
    marginTop: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  studioLine: {
    width: 34,
    height: 1,
    backgroundColor: 'rgba(253, 224, 71, 0.5)',
  },
  studioBadge: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1.2,
    borderColor: 'rgba(253, 224, 71, 0.55)',
    alignItems: 'center',
    gap: 2,
  },
  studioBadgeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  studioTag: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2.2,
    color: '#ffffff',
    fontFamily: 'SourceSans3_800ExtraBold',
  },
  studioSub: {
    fontSize: 10,
    letterSpacing: 0.6,
    color: '#fef08a',
    fontFamily: 'SourceSans3_600SemiBold',
  },
});