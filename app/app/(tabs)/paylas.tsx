import * as ImagePicker from 'expo-image-picker';
import * as Network from 'expo-network';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { AppText, Field, PrimaryButton, SecondaryButton } from '../../src/components/ui';
import { CATEGORY_META } from '../../src/data/categories';
import { PICKUP_POINTS } from '../../src/data/pickupPoints';
import { persistPhoto } from '../../src/lib/photos';
import { getSession } from '../../src/lib/session';
import { createItem, saveDraft } from '../../src/repository/itemsRepo';
import { getUserById } from '../../src/repository/usersRepo';
import { colors, radii, spacing, touch } from '../../src/theme';
import type { ItemCategory, ShareType } from '../../src/types';

const CATEGORIES = Object.keys(CATEGORY_META) as ItemCategory[];

export default function PaylasScreen() {
  const [shareType, setShareType] = useState<ShareType>('free');
  const [category, setCategory] = useState<ItemCategory>('book_notes');
  const [title, setTitle] = useState('');
  const [courseTag, setCourseTag] = useState('');
  const [conditionNote, setConditionNote] = useState('');
  const [swapNote, setSwapNote] = useState('');
  const [pickup, setPickup] = useState<string>(PICKUP_POINTS[0]);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getSession();
      if (!s.userId) return;
      const u = await getUserById(s.userId);
      if (u?.defaultPickupPoint) setPickup(u.defaultPickupPoint);
      try {
        const state = await Network.getNetworkStateAsync();
        setOffline(!(state.isConnected && state.isInternetReachable !== false));
      } catch {
        setOffline(false);
      }
    })();
  }, []);

  async function pickFromGallery() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('İzin', 'Galeri izni gerekli.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.7,
      mediaTypes: ['images'],
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(await persistPhoto(result.assets[0].uri));
    }
  }

  async function pickFromCamera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('İzin', 'Kamera izni gerekli.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(await persistPhoto(result.assets[0].uri));
    }
  }

  function resetForm() {
    setTitle('');
    setCourseTag('');
    setConditionNote('');
    setSwapNote('');
    setPhotoUri(null);
    setShareType('free');
  }

  async function onPublish() {
    if (!title.trim()) {
      Alert.alert('Eksik', 'Başlık zorunlu.');
      return;
    }
    if (shareType === 'swap' && !swapNote.trim()) {
      Alert.alert('Takas notu', 'Ne karşılığında istediğini yaz.');
      return;
    }
    setBusy(true);
    try {
      const s = await getSession();
      if (!s.userId) {
        router.replace('/auth');
        return;
      }
      const user = await getUserById(s.userId);
      if (!user) {
        router.replace('/auth');
        return;
      }

      let isOffline = offline;
      try {
        const state = await Network.getNetworkStateAsync();
        isOffline = !(state.isConnected && state.isInternetReachable !== false);
        setOffline(isOffline);
      } catch {
        /* demo: ağ API yoksa online say */
      }

      if (isOffline) {
        await saveDraft({
          shareType,
          category,
          title,
          courseTag: courseTag || null,
          conditionNote: conditionNote || null,
          swapNote: swapNote || null,
          pickupPoint: pickup,
          photoLocalUri: photoUri,
          pendingPublish: 1,
        });
        resetForm();
        Alert.alert(
          'Taslak kaydedildi',
          'Çevrimdışısın. Bağlantı gelince Keşfet veya Profil açıldığında yayınlanır.',
        );
        return;
      }

      const item = await createItem({
        ownerId: user.id,
        universityDomain: user.universityDomain,
        title,
        category,
        courseTag: courseTag || null,
        shareType,
        swapNote: swapNote || null,
        conditionNote: conditionNote || null,
        pickupPoint: pickup,
        imageUrl: photoUri,
      });
      resetForm();
      Alert.alert('Paylaşıldı', 'İlanın Keşfet’e düştü.', [
        { text: 'Detaya git', onPress: () => router.push(`/item/${item.id}`) },
        { text: 'Tamam' },
      ]);
    } catch (e) {
      Alert.alert('Hata', e instanceof Error ? e.message : 'Kaydedilemedi');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.wrap}
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: colors.canvas }}
    >
      <AppText variant="caption" style={styles.hintTop}>
        Ev adresi yok. Teslim yalnızca kampüs noktasında. Kişisel kısıt: kamera + offline taslak.
      </AppText>

      {offline ? (
        <View style={styles.offlineBanner} accessibilityRole="alert">
          <AppText variant="bodyStrong" style={{ color: colors.swap, fontSize: 13 }}>
            Çevrimdışı — Yayınla taslak olarak kaydedilir
          </AppText>
        </View>
      ) : null}

      <AppText variant="label" style={styles.label}>
        Paylaşım türü
      </AppText>
      <View style={styles.row}>
        {(['free', 'swap'] as ShareType[]).map((t) => {
          const active = shareType === t;
          const c = t === 'free' ? colors.free : colors.swap;
          return (
            <Pressable
              key={t}
              onPress={() => setShareType(t)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.typeBtn, active && { backgroundColor: c, borderColor: c }]}
            >
              <AppText
                variant="bodyStrong"
                style={{ color: active ? colors.white : colors.ink }}
              >
                {t === 'free' ? 'Ücretsiz' : 'Takas'}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <AppText variant="label" style={styles.label}>
        Kategori
      </AppText>
      <View style={styles.wrapChips}>
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              style={[styles.catChip, active && styles.catChipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <AppText
                variant="bodyStrong"
                style={{
                  fontSize: 13,
                  color: active ? colors.white : colors.ink,
                }}
              >
                {CATEGORY_META[cat].emoji} {CATEGORY_META[cat].label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <Field
        label="Başlık"
        value={title}
        onChangeText={setTitle}
        placeholder="Örn. Diferansiyel denklem notları"
      />
      <Field
        label="Ders kodu (opsiyonel)"
        value={courseTag}
        onChangeText={setCourseTag}
        placeholder="Örn. MAT 201"
        autoCapitalize="characters"
      />
      <Field
        label="Durum / not"
        value={conditionNote}
        onChangeText={setConditionNote}
        placeholder="Kısa açıklama"
        multiline
        style={{ minHeight: 80, textAlignVertical: 'top' }}
      />
      {shareType === 'swap' ? (
        <Field
          label="Takas notu"
          value={swapNote}
          onChangeText={setSwapNote}
          placeholder="Ne karşılığında?"
          multiline
          style={{ minHeight: 70, textAlignVertical: 'top' }}
        />
      ) : null}

      <AppText variant="label" style={styles.label}>
        Fotoğraf (opsiyonel)
      </AppText>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <SecondaryButton label="Kamera" onPress={pickFromCamera} />
        </View>
        <View style={{ flex: 1 }}>
          <SecondaryButton label="Galeri" onPress={pickFromGallery} />
        </View>
      </View>
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={styles.preview} accessibilityLabel="Seçilen fotoğraf" />
      ) : null}

      <AppText variant="label" style={styles.label}>
        Teslim noktası
      </AppText>
      <View style={styles.points}>
        {PICKUP_POINTS.map((p) => {
          const active = pickup === p;
          return (
            <Pressable
              key={p}
              onPress={() => setPickup(p)}
              style={[styles.point, active && styles.pointOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <AppText
                variant="bodyStrong"
                style={{ fontSize: 13, color: active ? colors.white : colors.ink }}
              >
                {p}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: spacing.lg }}>
        <PrimaryButton
          label={busy ? 'Kaydediliyor…' : offline ? 'Taslak olarak kaydet' : 'Paylaş'}
          onPress={onPublish}
          disabled={busy}
          tone={shareType === 'free' ? 'free' : 'swap'}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, backgroundColor: colors.canvas, paddingBottom: 48 },
  hintTop: { color: colors.mutedSoft, marginBottom: spacing.sm },
  offlineBanner: {
    backgroundColor: colors.swapBg,
    borderRadius: radii.md,
    padding: 12,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.swap,
  },
  label: { marginBottom: 6, marginTop: 10, color: colors.muted },
  row: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  typeBtn: {
    flex: 1,
    minHeight: touch.min,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrapChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  catChip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    justifyContent: 'center',
  },
  catChipOn: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  preview: {
    width: '100%',
    height: 160,
    borderRadius: radii.md,
    marginTop: 8,
    backgroundColor: colors.soft,
  },
  points: { gap: 8 },
  point: {
    minHeight: touch.min,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  pointOn: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
});
