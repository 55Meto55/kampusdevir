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
          <LinearGradient
            colors={['transparent', 'rgba(253,224,71,0.85)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.studioWingLine}
          />
          <Text style={styles.studioDiamond}>◆</Text>
          <LinearGradient
            colors={['#fde047', '#f59e0b', '#fef08a', '#d97706']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.studioGoldRim}
          >
            <LinearGradient
              colors={['#061533', '#0d2e6e', '#061533']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.studioInnerCrest}
            >
              <Ionicons name="sparkles" size={15} color="#fde047" />
              <Text style={styles.studioTag}>PALA STÜDYO</Text>
              <Ionicons name="sparkles" size={15} color="#fde047" />
            </LinearGradient>
          </LinearGradient>
          <Text style={styles.studioDiamond}>◆</Text>
          <LinearGradient
            colors={['rgba(253,224,71,0.85)', 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.studioWingLine}
          />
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
    marginTop: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  studioWingLine: {
    width: 36,
    height: 1.5,
  },
  studioDiamond: {
    fontSize: 9,
    color: '#fde047',
  },
  studioGoldRim: {
    padding: 1.8,
    borderRadius: 999,
    shadowColor: '#fbbf24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 7,
  },
  studioInnerCrest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
  },
  studioTag: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 3.4,
    color: '#fef9c3',
    fontFamily: 'SourceSans3_800ExtraBold',
    textShadowColor: 'rgba(251, 191, 36, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
});