import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { AppText, PrimaryButton, SecondaryButton, Surface } from '../../src/components/ui';
import { REQUEST_STATUS_META, SHARE_TYPE_META } from '../../src/data/categories';
import { getSession } from '../../src/lib/session';
import {
  acceptRequest,
  cancelRequest,
  confirmDelivery,
  listIncoming,
  listOutgoing,
  rejectRequest,
} from '../../src/repository/requestsRepo';
import { colors, radii, spacing, touch } from '../../src/theme';
import type { RequestView } from '../../src/types';

type Tab = 'incoming' | 'outgoing';

export default function HareketlerScreen() {
  const [tab, setTab] = useState<Tab>('incoming');
  const [incoming, setIncoming] = useState<RequestView[]>([]);
  const [outgoing, setOutgoing] = useState<RequestView[]>([]);
  const [userId, setUserId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const s = await getSession();
    if (!s.userId) return;
    setUserId(s.userId);
    setIncoming(await listIncoming(s.userId));
    setOutgoing(await listOutgoing(s.userId));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const data = tab === 'incoming' ? incoming : outgoing;

  async function run(action: () => Promise<void>) {
    try {
      await action();
      await load();
    } catch (e) {
      Alert.alert('İşlem başarısız', e instanceof Error ? e.message : 'Hata');
    }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.segment}>
        <Pressable
          style={[styles.segBtn, tab === 'incoming' && styles.segOn]}
          onPress={() => setTab('incoming')}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'incoming' }}
        >
          <AppText
            variant="bodyStrong"
            style={{ color: tab === 'incoming' ? colors.white : colors.ink, fontSize: 14 }}
          >
            Gelen ({incoming.length})
          </AppText>
        </Pressable>
        <Pressable
          style={[styles.segBtn, tab === 'outgoing' && styles.segOn]}
          onPress={() => setTab('outgoing')}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'outgoing' }}
        >
          <AppText
            variant="bodyStrong"
            style={{ color: tab === 'outgoing' ? colors.white : colors.ink, fontSize: 14 }}
          >
            Giden ({outgoing.length})
          </AppText>
        </Pressable>
      </View>

      <FlatList
        data={data}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}
        ListEmptyComponent={
          <AppText variant="caption" style={styles.empty}>
            {tab === 'incoming'
              ? 'Henüz gelen talep yok.'
              : 'Henüz gönderdiğin talep yok.'}
          </AppText>
        }
        renderItem={({ item }) => (
          <Surface style={styles.card}>
            <AppText variant="headline">{item.itemTitle}</AppText>
            <AppText variant="caption" style={{ marginTop: 4 }}>
              {tab === 'incoming' ? 'Talep eden' : 'Sahip'}: {item.counterpartName}
            </AppText>
            <AppText variant="caption" style={{ color: colors.mutedSoft }}>
              {SHARE_TYPE_META[item.shareType].label} · {item.pickupPoint} ·{' '}
              {REQUEST_STATUS_META[item.status].label}
            </AppText>
            {!!item.message && (
              <AppText variant="caption" style={{ marginTop: 6 }}>
                “{item.message}”
              </AppText>
            )}

            <View style={styles.actions}>
              {tab === 'incoming' && item.status === 'pending' && userId ? (
                <>
                  <View style={{ flex: 1 }}>
                    <PrimaryButton
                      label="Onayla"
                      tone="free"
                      onPress={() => run(() => acceptRequest(item.id, userId))}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SecondaryButton
                      label="Reddet"
                      onPress={() => run(() => rejectRequest(item.id, userId))}
                    />
                  </View>
                </>
              ) : null}

              {tab === 'incoming' && item.status === 'accepted' && userId ? (
                <>
                  {!item.ownerConfirmed ? (
                    <View style={{ flex: 1 }}>
                      <PrimaryButton
                        label="Teslim edildi"
                        tone="free"
                        onPress={() =>
                          run(() => confirmDelivery(item.id, 'owner', userId))
                        }
                      />
                    </View>
                  ) : (
                    <AppText variant="caption" style={{ color: colors.free }}>
                      Senin onayın alındı — karşı taraf bekleniyor.
                    </AppText>
                  )}
                  <View style={{ flex: 1 }}>
                    <SecondaryButton
                      label="İptal (−10)"
                      onPress={() =>
                        run(() => cancelRequest(item.id, userId, { penalize: true }))
                      }
                    />
                  </View>
                </>
              ) : null}

              {tab === 'outgoing' && item.status === 'pending' && userId ? (
                <View style={{ flex: 1 }}>
                  <SecondaryButton
                    label="İptal"
                    onPress={() =>
                      run(() => cancelRequest(item.id, userId, { penalize: false }))
                    }
                  />
                </View>
              ) : null}

              {tab === 'outgoing' && item.status === 'accepted' && userId ? (
                <>
                  {!item.requesterConfirmed ? (
                    <View style={{ flex: 1 }}>
                      <PrimaryButton
                        label="Teslim alındı"
                        tone="free"
                        onPress={() =>
                          run(() => confirmDelivery(item.id, 'requester', userId))
                        }
                      />
                    </View>
                  ) : (
                    <AppText variant="caption" style={{ color: colors.free }}>
                      Senin onayın alındı — sahip bekleniyor.
                    </AppText>
                  )}
                  <View style={{ flex: 1 }}>
                    <SecondaryButton
                      label="İptal (−10)"
                      onPress={() =>
                        run(() => cancelRequest(item.id, userId, { penalize: true }))
                      }
                    />
                  </View>
                </>
              ) : null}
            </View>
          </Surface>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.canvas },
  segment: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    gap: 8,
  },
  segBtn: {
    flex: 1,
    minHeight: touch.min,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segOn: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  empty: { textAlign: 'center', marginTop: 40 },
  card: { marginBottom: spacing.sm },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.sm,
    alignItems: 'center',
  },
});
