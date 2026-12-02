import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Field, PrimaryButton } from '../src/components/ui';
import { PICKUP_POINTS } from '../src/data/pickupPoints';
import { getSession } from '../src/lib/session';
import { completeOnboarding, getUserById } from '../src/repository/usersRepo';
import { colors, radii, spacing, touch } from '../src/theme';

export default function OnboardingScreen() {
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [classYear, setClassYear] = useState('');
  const [pickup, setPickup] = useState<string>(PICKUP_POINTS[0]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getSession();
      if (!s.userId) {
        router.replace('/auth');
        return;
      }
      const u = await getUserById(s.userId);
      if (u) {
        setFullName(u.fullName || '');
        setDepartment(u.department || '');
        setClassYear(u.classYear || '');
        if (u.defaultPickupPoint) setPickup(u.defaultPickupPoint);
      }
    })();
  }, []);

  async function onSave() {
    if (!fullName.trim() || !department.trim() || !classYear.trim()) {
      Alert.alert('Eksik bilgi', 'Ad, bölüm ve sınıf zorunlu.');
      return;
    }
    setBusy(true);
    try {
      const s = await getSession();
      if (!s.userId) {
        router.replace('/auth');
        return;
      }
      await completeOnboarding(s.userId, {
        fullName,
        department,
        classYear,
        defaultPickupPoint: pickup,
      });
      router.replace('/');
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
      <AppText variant="caption" style={styles.lead}>
        Profilin kampüs arkadaşlarına görünür. Ev adresi yok — yalnızca teslim noktası.
      </AppText>

      <Field
        label="Ad soyad"
        value={fullName}
        onChangeText={setFullName}
        placeholder="Örn. Ayşe Yılmaz"
        autoCapitalize="words"
      />
      <Field
        label="Bölüm"
        value={department}
        onChangeText={setDepartment}
        placeholder="Örn. Bilgisayar Mühendisliği"
      />
      <Field
        label="Sınıf"
        value={classYear}
        onChangeText={setClassYear}
        placeholder="Örn. 2"
        keyboardType="number-pad"
      />

      <AppText variant="label" style={styles.label}>
        Varsayılan teslim noktası
      </AppText>
      <View style={styles.points}>
        {PICKUP_POINTS.map((p) => {
          const active = pickup === p;
          return (
            <Pressable
              key={p}
              onPress={() => setPickup(p)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.point, active && styles.pointOn]}
            >
              <AppText
                variant="bodyStrong"
                style={{ color: active ? colors.white : colors.ink, fontSize: 14 }}
              >
                {p}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: spacing.lg }}>
        <PrimaryButton
          label={busy ? 'Kaydediliyor…' : 'Devam et'}
          onPress={onSave}
          disabled={busy}
          tone="free"
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: spacing.lg,
    paddingBottom: 48,
    backgroundColor: colors.canvas,
  },
  lead: {
    marginBottom: spacing.lg,
    lineHeight: 20,
    color: colors.mutedSoft,
  },
  label: { marginBottom: 8, marginTop: 8, color: colors.muted },
  points: { gap: 8 },
  point: {
    minHeight: touch.min,
    borderRadius: radii.md,
    borderWidth: 1.5,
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
