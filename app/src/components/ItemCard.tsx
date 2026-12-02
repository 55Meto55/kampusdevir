import { Pressable, StyleSheet, View } from 'react-native';
import { CATEGORY_META, SHARE_TYPE_META, STATUS_META } from '../data/categories';
import { colors, elevation, radii, spacing } from '../theme';
import type { ItemWithOwner } from '../types';
import { AppText } from './ui';

function timeAgo(ts: number) {
  const m = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (m < 60) return `${m} dk`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} sa`;
  return `${Math.round(h / 24)} g`;
}

export function ItemCard({
  item,
  onPress,
}: {
  item: ItemWithOwner;
  onPress?: () => void;
}) {
  const isFree = item.shareType === 'free';
  const shareColor = isFree ? colors.free : colors.swap;
  const shareBg = isFree ? colors.freeBg : colors.swapBg;
  const status = STATUS_META[item.status];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'none'}
      accessibilityLabel={`${SHARE_TYPE_META[item.shareType].label}: ${item.title}`}
      style={({ pressed }) => [styles.card, pressed && onPress && styles.pressed]}
    >
      <View style={[styles.bar, { backgroundColor: shareColor }]} importantForAccessibility="no" />
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={[styles.badge, { backgroundColor: shareBg }]}>
            <AppText
              variant="label"
              style={{
                color: shareColor,
                fontSize: 11,
                letterSpacing: 0.6,
              }}
            >
              {SHARE_TYPE_META[item.shareType].label}
            </AppText>
          </View>
          <View style={styles.statusBadge}>
            <AppText variant="caption" style={{ color: colors.mutedSoft, fontSize: 12 }}>
              {status.label}
            </AppText>
          </View>
        </View>

        <View style={styles.titleRow}>
          <AppText style={styles.emoji}>{CATEGORY_META[item.category].emoji}</AppText>
          <AppText variant="headline" style={{ flex: 1 }}>
            {item.title}
          </AppText>
        </View>

        {!!item.conditionNote && (
          <AppText variant="caption" numberOfLines={2} style={{ marginBottom: 6 }}>
            {item.conditionNote}
          </AppText>
        )}

        <AppText variant="caption" style={{ color: colors.mutedSoft }}>
          {item.pickupPoint} · {item.ownerName} · güven {item.ownerTrust} · {timeAgo(item.createdAt)}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    marginBottom: spacing.sm,
    ...elevation.card,
  },
  pressed: { opacity: 0.92 },
  bar: { width: 4 },
  body: { flex: 1, padding: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  emoji: {
    fontSize: 20,
    lineHeight: 24,
  },
});
