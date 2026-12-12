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
        <Text style={styles.studioTag}>Pala Stüdyo</Text>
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
  studioTag: {
    marginTop: 36,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.8)',
    fontFamily: 'SourceSans3_700Bold',
  },
});