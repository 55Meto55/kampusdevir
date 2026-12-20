'use client';

import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Card } from './Card';
import { StatusBadge, ShareTypeBadge, CompositeTrustBadge } from './Badge';
import type { Item } from '@/types';

interface ItemCardProps {
  item: Item & {
    owner: {
      edu_email?: string | null;
      display_name: string;
      trust_score: number;
      completed_deliveries?: number;
      open_reports_count?: number;
      avatar_uri?: string | null;
      department?: string | null;
      class_year?: string | null;
    };
  };
  onPress: () => void;
  onRequestPress?: () => void;
  showRequestButton?: boolean;
  requestDisabled?: boolean;
}

export const ItemCard = ({
  item,
  onPress,
  onRequestPress,
  showRequestButton = false,
  requestDisabled = false,
}: ItemCardProps) => {
  const imageUri = item.image_uri || undefined;
  const ownerInitial = (item.owner?.display_name || 'Ö')[0].toUpperCase();

  return (
    <Card onPress={onPress} style={styles.card} padding={0}>
      <View style={styles.imageContainer}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
        ) : (
          <LinearGradient
            colors={item.share_type === 'free' ? ['#0d47a1', '#1976d2'] : ['#0f766e', '#14b8a6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fallbackBanner}
          >
            <View style={styles.fallbackIconCircle}>
              <Ionicons
                name={item.share_type === 'free' ? 'gift-outline' : 'swap-horizontal-outline'}
                size={32}
                color="#ffffff"
              />
            </View>
            <Text style={styles.fallbackText}>Kampüs Paylaşımı</Text>
          </LinearGradient>
        )}
        <View style={styles.imageBadges}>
          <ShareTypeBadge type={item.share_type} />
          <StatusBadge status={item.status} />
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>

        <Text style={styles.description} numberOfLines={2}>
          {item.description}
        </Text>

        <View style={styles.metaPillsRow}>
          <View style={styles.pickupPill}>
            <Ionicons name="location" size={14} color="#0d47a1" />
            <Text style={styles.pickupText} numberOfLines={1}>
              {item.pickup_point}
            </Text>
          </View>
          {item.category ? (
            <View style={styles.categoryPill}>
              <Ionicons name="pricetag-outline" size={13} color="#0f766e" />
              <Text style={styles.categoryText} numberOfLines={1}>
                {item.category}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.divider} />

        <View style={styles.ownerRow}>
          <View style={styles.ownerLeft}>
            {item.owner?.avatar_uri ? (
              <Image
                source={{ uri: item.owner.avatar_uri }}
                style={styles.ownerAvatar}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.ownerAvatarPlaceholder}>
                <Text style={styles.ownerAvatarInitial}>{ownerInitial}</Text>
              </View>
            )}
            <View style={styles.ownerTextCol}>
              <Text style={styles.ownerName} numberOfLines={1}>
                {item.owner?.display_name || 'Öğrenci'}
              </Text>
              {item.owner?.department ? (
                <Text style={styles.ownerSub} numberOfLines={1}>
                  {item.owner.department}
                  {item.owner.class_year ? ` • ${item.owner.class_year}` : ''}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        <CompositeTrustBadge
          eduEmail={item.owner?.edu_email}
          trustScore={item.owner?.trust_score ?? 100}
          completedDeliveries={item.owner?.completed_deliveries ?? 0}
          openReportsCount={item.owner?.open_reports_count ?? 0}
          compact
        />

        {showRequestButton && item.status === 'available' && (
          <TouchableOpacity
            onPress={onRequestPress}
            disabled={requestDisabled}
            style={[styles.requestButton, requestDisabled && styles.requestButtonDisabled]}
            activeOpacity={0.88}
          >
            <Ionicons
              name={requestDisabled ? 'checkmark-circle' : 'hand-right-outline'}
              size={18}
              color={requestDisabled ? '#1e3a8a' : '#ffffff'}
            />
            <Text
              style={[
                styles.requestButtonText,
                requestDisabled && styles.requestButtonTextDisabled,
              ]}
            >
              {requestDisabled ? 'Talep Gönderildi' : 'Hemen Talep Et'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#edf2f7',
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: 4 / 3,
    maxHeight: 240,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  fallbackBanner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fallbackIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  imageBadges: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  content: { padding: 16, gap: 10 },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 23,
    fontFamily: 'SourceSans3_700Bold',
  },
  description: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    fontFamily: 'SourceSans3_400Regular',
  },
  metaPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pickupPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  pickupText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0d47a1',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: '#f0fdfa',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f766e',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 2,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ownerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  ownerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#dbeafe',
    overflow: 'hidden',
    flexShrink: 0,
  },
  ownerAvatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  ownerAvatarInitial: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0d47a1',
  },
  ownerTextCol: { flex: 1, minWidth: 0 },
  ownerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    fontFamily: 'SourceSans3_600SemiBold',
  },
  ownerSub: {
    fontSize: 11,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  trustScore: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2e7d32',
    fontFamily: 'SourceSans3_700Bold',
  },
  requestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0d47a1',
    borderRadius: 13,
    paddingVertical: 12,
    marginTop: 4,
  },
  requestButtonDisabled: {
    backgroundColor: '#dbeafe',
  },
  requestButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
    fontFamily: 'SourceSans3_700Bold',
  },
  requestButtonTextDisabled: {
    color: '#1e3a8a',
  },
});
