import { Redirect, router } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, PrimaryButton, Surface } from '../src/components/ui';
import { useAppBootstrap } from '../src/hooks/useAppBootstrap';
import { colors, radii, spacing, touch } from '../src/theme';

const FEATURES = [
  { title: '.edu.tr doğrulama', body: 'Yalnız kampüs e-postası' },
  { title: 'Ücretsiz veya takas', body: 'Ev adresi yok; kampüs noktası' },
  { title: 'Güven puanı', body: 'Teslim +5 · sebepsiz iptal −10' },
] as const;

export default function SplashGate() {
  const { ready, session, user, needsAuth, needsProfile, error } = useAppBootstrap();
  const insets = useSafeAreaInsets();

  if (error) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <AppText variant="title">Başlatma hatası</AppText>
        <AppText variant="caption" style={{ marginTop: 8, textAlign: 'center' }}>
          {error}
        </AppText>
      </View>
    );
  }

  if (!ready || !session) {
    return (
      <View style={styles.center}>
        <View style={styles.mark} accessibilityLabel="KampüsDevir">
          <AppText style={styles.k}>KD</AppText>
        </View>
        <AppText variant="display">KampüsDevir</AppText>
        <ActivityIndicator color={colors.ink} style={{ marginTop: 20 }} />
      </View>
    );
  }

  if (!needsAuth && needsProfile) {
    return <Redirect href="/onboarding" />;
  }

  const loggedIn = !needsAuth && !!user;

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <View style={styles.hero}>
        <View
          style={styles.mark}
          accessibilityRole="image"
          accessibilityLabel="KampüsDevir logo"
        >
          <AppText style={styles.k}>KD</AppText>
        </View>
        <AppText variant="display" style={{ marginTop: spacing.md }}>
          KampüsDevir
        </AppText>
        <AppText variant="caption" style={styles.tagline}>
          Kampüste ücretsiz paylaşım ve takas,{'\n'}güven puanıyla.
        </AppText>
        {user ? (
          <AppText variant="caption" style={{ marginTop: spacing.sm, color: colors.free }}>
            {user.universityDomain}
          </AppText>
        ) : null}
      </View>

      <View style={styles.features}>
        {FEATURES.map((f) => (
          <Surface key={f.title} style={styles.featureCard}>
            <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
              {f.title}
            </AppText>
            <AppText variant="caption" style={{ marginTop: 2, color: colors.mutedSoft }}>
              {f.body}
            </AppText>
          </Surface>
        ))}
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          label={loggedIn ? 'Keşfetmeye başla' : '.edu.tr ile devam et'}
          accessibilityHint={
            loggedIn ? 'Kampüs keşfet ekranına gider' : 'Doğrulama ekranına gider'
          }
          onPress={() => router.replace(loggedIn ? '/(tabs)' : '/auth')}
        />
        <AppText variant="caption" style={styles.hint}>
          {loggedIn
            ? 'Teslim noktaları kampüs içinde'
            : 'Kurumsal .edu.tr e-postanıza 6 haneli doğrulama kodu gönderilir'}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
    paddingHorizontal: spacing.lg,
    justifyContent: 'space-between',
  },
  center: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  hero: { alignItems: 'center' },
  mark: {
    width: 80,
    height: 80,
    borderWidth: 3,
    borderColor: colors.ink,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  k: {
    fontFamily: 'SourceSans3_700Bold',
    fontSize: 28,
    color: colors.ink,
    lineHeight: 32,
  },
  tagline: {
    marginTop: spacing.sm,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    color: colors.mutedSoft,
  },
  features: { gap: spacing.sm },
  featureCard: {
    minHeight: touch.min,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radii.sm,
    ...{ shadowOpacity: 0, elevation: 0 },
  },
  footer: { gap: spacing.sm },
  hint: { textAlign: 'center', color: colors.mutedSoft, fontSize: 11 },
});
