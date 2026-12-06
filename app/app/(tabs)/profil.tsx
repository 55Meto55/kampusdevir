import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View, Alert } from 'react-native';
import { ItemCard } from '../../src/components/ItemCard';
import { AppText, PrimaryButton, SecondaryButton, Surface } from '../../src/components/ui';
import { clearSession, getSession } from '../../src/lib/session';
import { trustLabel } from '../../src/lib/trust';
import {
  flushPendingDrafts,
  getItemById,
  listByOwner,
  listPendingDrafts,
} from '../../src/repository/itemsRepo';
import { getUserById } from '../../src/repository/usersRepo';
import { colors, radii, spacing } from '../../src/theme';
import type { Item, ItemWithOwner, User } from '../../src/types';
import * as Network from 'expo-network';

export default function ProfilScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [items, setItems] = useState<ItemWithOwner[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  const load = useCallback(async () => {
    const s = await getSession();
    if (!s.userId) return;
    const u = await getUserById(s.userId);
    setUser(u);
    if (!u) return;
    try {
      const net = await Network.getNetworkStateAsync();
      if (net.isConnected && net.isInternetReachable !== false) {
        await flushPendingDrafts({
          id: u.id,
          universityDomain: u.universityDomain,
        });
      }
    } catch {
      /* ignore */
    }
    setPendingCount((await listPendingDrafts()).length);
    const mine = await listByOwner(u.id);
    const withOwner: ItemWithOwner[] = await Promise.all(
      mine.map(async (item: Item) => {
        const full = await getItemById(item.id);
        return (
          full ?? {
            ...item,
            ownerName: u.fullName,
            ownerTrust: u.trustScore,
          }
        );
      }),
    );
    setItems(withOwner);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onLogout() {
    await clearSession();
    router.replace('/auth');
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <AppText variant="caption">Oturum bulunamadı.</AppText>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Surface style={styles.hero}>
        <AppText variant="title">{user.fullName || 'Öğrenci'}</AppText>
        <AppText variant="caption" style={{ marginTop: 4 }}>
          {user.department || 'Bölüm yok'} · {user.classYear ? `${user.classYear}. sınıf` : 'Sınıf yok'}
        </AppText>
        <AppText variant="caption" style={{ color: colors.mutedSoft }}>
          {user.eduEmail}
        </AppText>
        <AppText variant="caption" style={{ marginTop: 4 }}>
          Varsayılan nokta: {user.defaultPickupPoint || '—'}
        </AppText>
        {pendingCount > 0 ? (
          <AppText variant="caption" style={{ marginTop: 6, color: colors.swap }}>
            Bekleyen offline taslak: {pendingCount} (ağ gelince yayınlanır)
          </AppText>
        ) : null}

        <View style={styles.stats}>
          <View style={styles.stat}>
            <AppText variant="headline">{user.trustScore}</AppText>
            <AppText variant="caption">{trustLabel(user.trustScore)}</AppText>
          </View>
          <View style={styles.stat}>
            <AppText variant="headline">{user.completedCount}</AppText>
            <AppText variant="caption">Tamamlanan</AppText>
          </View>
          <View style={styles.stat}>
            <AppText variant="headline">{items.length}</AppText>
            <AppText variant="caption">Paylaşım</AppText>
          </View>
        </View>
      </Surface>

      <AppText variant="label" style={styles.section}>
        Paylaşımlarım
      </AppText>

      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: 40 }}
        ListEmptyComponent={
          <AppText variant="caption" style={styles.empty}>
            Henüz paylaşımın yok.
          </AppText>
        }
        ListFooterComponent={
          <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
            <SecondaryButton
              label="Profil ve Teslim Noktasını Düzenle"
              onPress={() => router.push('/onboarding')}
            />
            <SecondaryButton
              label="Yardım & Kampüs Güvenlik Kuralları"
              onPress={() =>
                Alert.alert(
                  'KampüsDevir Güvenlik Kuralları',
                  '• Yalnızca doğrulanmış .edu.tr e-postalı öğrenciler erişebilir.\n• Ev/yurt adresi paylaşılmaz; teslimatlar kütüphane, yemekhane veya fakülte girişinde yapılır.\n• Her iki taraf teslimi onayladığında güven puanı (+5) artar.',
                )
              }
            />
            <PrimaryButton label="Çıkış yap" tone="danger" onPress={onLogout} />
          </View>
        }
        renderItem={({ item }) => (
          <ItemCard
            item={item}
            onPress={() => router.push(`/item/${item.id}` as Href)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.canvas },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  hero: {
    margin: spacing.md,
    borderRadius: radii.lg,
  },
  stats: {
    flexDirection: 'row',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.soft,
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  section: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    color: colors.muted,
  },
  empty: { textAlign: 'center', marginTop: 24 },
});
