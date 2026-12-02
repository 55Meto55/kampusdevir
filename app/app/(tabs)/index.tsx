import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { ItemCard } from '../../src/components/ItemCard';
import { AppText, FilterChip } from '../../src/components/ui';
import { FILTER_CHIPS, type FilterKey } from '../../src/data/categories';
import { getSession } from '../../src/lib/session';
import {
  filterItems,
  flushPendingDrafts,
  listDiscover,
  seedIfEmpty,
} from '../../src/repository/itemsRepo';
import { getUserById } from '../../src/repository/usersRepo';
import * as Network from 'expo-network';
import { colors, radii, spacing, touch } from '../../src/theme';
import type { ItemWithOwner } from '../../src/types';

export default function KesfetScreen() {
  const [items, setItems] = useState<ItemWithOwner[]>([]);
  const [domain, setDomain] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    const s = await getSession();
    if (!s.userId) return;
    const user = await getUserById(s.userId);
    if (!user) return;
    try {
      const net = await Network.getNetworkStateAsync();
      if (net.isConnected && net.isInternetReachable !== false) {
        await flushPendingDrafts({
          id: user.id,
          universityDomain: user.universityDomain,
        });
      }
    } catch {
      /* ignore */
    }
    await seedIfEmpty(user.universityDomain);
    setDomain(user.universityDomain);
    setItems(await listDiscover(user.universityDomain));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const visible = useMemo(
    () => filterItems(items, { filter, query }),
    [items, filter, query],
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <View style={styles.chip} accessibilityRole="text">
          <AppText
            variant="caption"
            style={{ color: colors.free, fontFamily: 'SourceSans3_600SemiBold' }}
          >
            {domain || 'Kampüs'} · .edu.tr
          </AppText>
        </View>
      </View>

      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Başlık, ders kodu veya nokta ara"
        placeholderTextColor={colors.mutedSoft}
        clearButtonMode="while-editing"
        accessibilityLabel="Paylaşım ara"
        returnKeyType="search"
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        accessibilityRole="tablist"
      >
        {FILTER_CHIPS.map((chip) => (
          <FilterChip
            key={chip.key}
            label={chip.label}
            selected={filter === chip.key}
            onPress={() => setFilter(chip.key)}
          />
        ))}
      </ScrollView>

      <FlatList
        data={visible}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.ink}
            colors={[colors.ink]}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        ListEmptyComponent={
          <AppText variant="caption" style={styles.empty}>
            {items.length === 0
              ? 'Kampüste henüz paylaşım yok. İlkini sen ekle.'
              : 'Filtreye uyan paylaşım yok. Başka bir filtre dene.'}
          </AppText>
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
  headerRow: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    backgroundColor: colors.freeBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.md,
  },
  search: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    minHeight: touch.min,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontFamily: 'SourceSans3_400Regular',
    fontSize: 15,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: 4,
  },
  empty: { textAlign: 'center', marginTop: 40, lineHeight: 22 },
});
