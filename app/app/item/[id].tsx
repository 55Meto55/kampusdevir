import { type Href, router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { AppText, Field, PrimaryButton, SecondaryButton, Surface } from '../../src/components/ui';
import {
  CATEGORY_META,
  REQUEST_STATUS_META,
  SHARE_TYPE_META,
  STATUS_META,
} from '../../src/data/categories';
import { getSession } from '../../src/lib/session';
import { getItemById } from '../../src/repository/itemsRepo';
import { createRequest, listIncoming } from '../../src/repository/requestsRepo';
import { colors, radii, spacing } from '../../src/theme';
import type { ItemWithOwner, RequestView } from '../../src/types';

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<ItemWithOwner | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingIncoming, setPendingIncoming] = useState<RequestView[]>([]);

  const load = useCallback(async () => {
    const s = await getSession();
    setUserId(s.userId);
    if (!id) {
      setLoading(false);
      return;
    }
    const row = await getItemById(id);
    setItem(row);
    if (s.userId && row && s.userId === row.ownerId) {
      const incoming = await listIncoming(s.userId);
      setPendingIncoming(
        incoming.filter((r) => r.itemId === row.id && r.status === 'pending'),
      );
    } else {
      setPendingIncoming([]);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  async function onRequest() {
    if (!item || !userId) return;
    if (item.shareType === 'swap' && !message.trim()) {
      Alert.alert('Takas teklifi', 'Takas için kısa bir teklif notu yaz.');
      return;
    }
    setBusy(true);
    try {
      await createRequest({
        itemId: item.id,
        requesterId: userId,
        message,
      });
      Alert.alert('Talep gönderildi', 'Sahip Hareketler sekmesinden görecek.');
      setMessage('');
    } catch (e) {
      Alert.alert('Talep gönderilemedi', e instanceof Error ? e.message : 'Hata');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (!item) {
    return (
      <View style={styles.center}>
        <AppText variant="caption">Paylaşım bulunamadı veya kaldırılmış.</AppText>
      </View>
    );
  }

  const isFree = item.shareType === 'free';
  const shareColor = isFree ? colors.free : colors.swap;
  const shareBg = isFree ? colors.freeBg : colors.swapBg;
  const isOwner = userId === item.ownerId;
  const canRequest = !isOwner && item.status === 'available';

  return (
    <>
      <Stack.Screen options={{ title: SHARE_TYPE_META[item.shareType].label }} />
      <ScrollView
        contentContainerStyle={styles.wrap}
        style={{ backgroundColor: colors.canvas }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.badge, { backgroundColor: shareBg }]}>
          <AppText variant="label" style={{ color: shareColor }}>
            {SHARE_TYPE_META[item.shareType].label}
          </AppText>
        </View>

        <AppText style={styles.emoji}>{CATEGORY_META[item.category].emoji}</AppText>
        <AppText variant="display" style={{ fontSize: 24, lineHeight: 30, marginBottom: 8 }}>
          {item.title}
        </AppText>
        <AppText variant="caption" style={{ marginBottom: spacing.md }}>
          {STATUS_META[item.status].label} · {item.ownerName} · güven {item.ownerTrust}
        </AppText>

        {!!item.courseTag && (
          <AppText variant="bodyStrong" style={{ marginBottom: 6 }}>
            Ders: {item.courseTag}
          </AppText>
        )}
        {!!item.conditionNote && (
          <AppText variant="body" style={{ marginBottom: spacing.sm, fontSize: 16, lineHeight: 24 }}>
            {item.conditionNote}
          </AppText>
        )}
        {!!item.swapNote && (
          <Surface style={styles.tip}>
            <AppText variant="label" style={{ marginBottom: 4 }}>
              Takas notu
            </AppText>
            <AppText variant="caption">{item.swapNote}</AppText>
          </Surface>
        )}

        <Surface style={styles.tip}>
          <AppText variant="label" style={{ marginBottom: 4 }}>
            Teslim noktası
          </AppText>
          <AppText variant="bodyStrong">{item.pickupPoint}</AppText>
          <AppText variant="caption" style={{ marginTop: 4, color: colors.mutedSoft }}>
            Ev adresi paylaşılmaz. Kampüs içinde buluşun.
          </AppText>
        </Surface>

        {canRequest ? (
          <View style={{ marginTop: spacing.md }}>
            <Field
              label={item.shareType === 'swap' ? 'Teklif notu' : 'Mesaj (opsiyonel)'}
              value={message}
              onChangeText={setMessage}
              placeholder={
                item.shareType === 'swap'
                  ? 'Ne teklif ediyorsun?'
                  : 'Ne zaman / nasıl almak istediğini yaz'
              }
              multiline
              style={{ minHeight: 80, textAlignVertical: 'top' }}
            />
            <PrimaryButton
              label={busy ? 'Gönderiliyor…' : 'Talep Gönder'}
              onPress={onRequest}
              disabled={busy}
              tone={isFree ? 'free' : 'swap'}
            />
          </View>
        ) : null}

        {isOwner ? (
          <Surface style={styles.ownerBox}>
            <AppText variant="bodyStrong" style={{ marginBottom: 6 }}>
              Senin paylaşımın
            </AppText>
            {pendingIncoming.length > 0 ? (
              <>
                <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
                  {pendingIncoming.length} bekleyen talep:{' '}
                  {pendingIncoming
                    .slice(0, 3)
                    .map((r) => r.counterpartName)
                    .join(', ')}
                  {pendingIncoming.length > 3 ? '…' : ''}
                </AppText>
                {pendingIncoming.slice(0, 2).map((r) => (
                  <AppText key={r.id} variant="caption" style={{ marginBottom: 4 }}>
                    · {r.counterpartName} — {REQUEST_STATUS_META[r.status].label}
                    {r.message ? ` (“${r.message}”)` : ''}
                  </AppText>
                ))}
              </>
            ) : (
              <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
                Şu an bekleyen talep yok. Gelenleri Hareketler’den yönetebilirsin.
              </AppText>
            )}
            <SecondaryButton
              label="Hareketler’e git"
              onPress={() => router.push('/(tabs)/hareketler' as Href)}
            />
          </Surface>
        ) : null}

        {!isOwner && item.status !== 'available' ? (
          <AppText variant="caption" style={styles.note}>
            Bu paylaşım şu an talep kabul etmiyor ({STATUS_META[item.status].label}).
          </AppText>
        ) : null}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  wrap: { padding: spacing.lg, backgroundColor: colors.canvas, paddingBottom: 48 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.sm,
    marginBottom: 12,
  },
  emoji: { fontSize: 36, marginBottom: 8 },
  tip: { marginBottom: spacing.md, ...{ shadowOpacity: 0, elevation: 0 } },
  ownerBox: { marginTop: spacing.md, ...{ shadowOpacity: 0, elevation: 0 } },
  note: { marginTop: spacing.md, lineHeight: 18 },
});
