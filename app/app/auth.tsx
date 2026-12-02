import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText, Field, PrimaryButton, Surface } from '../src/components/ui';
import {
  DEMO_OTP,
  extractUniversityDomain,
  isEduTrEmail,
  normalizeEmail,
  verifyDemoOtp,
} from '../src/lib/eduAuth';
import { updateSession } from '../src/lib/session';
import { findOrCreateByEmail, needsOnboarding } from '../src/repository/usersRepo';
import { seedIfEmpty } from '../src/repository/itemsRepo';
import { colors, radii, spacing } from '../src/theme';

type Step = 'email' | 'otp';

export default function AuthScreen() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  async function onSendCode() {
    const normalized = normalizeEmail(email);
    if (!isEduTrEmail(normalized)) {
      Alert.alert(
        'Geçersiz e-posta',
        'Yalnızca .edu.tr uzantılı üniversite e-postası kabul edilir.',
      );
      return;
    }
    setBusy(true);
    try {
      await updateSession({ pendingEmail: normalized, userId: null });
      setStep('otp');
      setHint(`Demo kod: ${DEMO_OTP}`);
    } finally {
      setBusy(false);
    }
  }

  async function onVerify() {
    if (!verifyDemoOtp(otp)) {
      Alert.alert('Kod hatalı', `Demo doğrulama kodu ${DEMO_OTP} olmalı.`);
      return;
    }
    setBusy(true);
    try {
      const normalized = normalizeEmail(email);
      const domain = extractUniversityDomain(normalized);
      const user = await findOrCreateByEmail({
        email: normalized,
        universityDomain: domain,
      });
      await seedIfEmpty(domain);
      await updateSession({ userId: user.id, pendingEmail: null });

      if (needsOnboarding(user)) {
        router.replace('/onboarding');
      } else {
        router.replace('/');
      }
    } catch (e) {
      Alert.alert('Hata', e instanceof Error ? e.message : 'Giriş başarısız');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <AppText variant="title" style={{ marginBottom: spacing.sm }}>
        Kampüs doğrulama
      </AppText>
      <AppText variant="caption" style={styles.lead}>
        Paylaşım ve talep için .edu.tr e-posta ile giriş yap. Ev adresi istenmez.
      </AppText>

      <Surface style={styles.card}>
        {step === 'email' ? (
          <>
            <Field
              label="Üniversite e-postası"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="ornek@alparslan.edu.tr"
              returnKeyType="done"
              onSubmitEditing={onSendCode}
            />
            <PrimaryButton
              label={busy ? 'Gönderiliyor…' : 'Doğrulama kodu gönder'}
              onPress={onSendCode}
              disabled={busy}
            />
          </>
        ) : (
          <>
            <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
              {email} adresine kod gönderildi (demo).
            </AppText>
            <Field
              label="6 haneli kod"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="123456"
              returnKeyType="done"
              onSubmitEditing={onVerify}
            />
            {hint ? (
              <AppText variant="caption" style={styles.demoHint}>
                {hint}
              </AppText>
            ) : null}
            <PrimaryButton
              label={busy ? 'Doğrulanıyor…' : 'Doğrula'}
              onPress={onVerify}
              disabled={busy}
              tone="free"
            />
            <View style={{ height: spacing.sm }} />
            <PrimaryButton
              label="E-postayı değiştir"
              onPress={() => {
                setStep('email');
                setOtp('');
                setHint(null);
              }}
              disabled={busy}
            />
          </>
        )}
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.canvas,
    padding: spacing.lg,
  },
  lead: {
    marginBottom: spacing.lg,
    lineHeight: 20,
    color: colors.mutedSoft,
  },
  card: {
    borderRadius: radii.lg,
  },
  demoHint: {
    marginBottom: spacing.sm,
    color: colors.free,
    fontFamily: 'SourceSans3_600SemiBold',
  },
});
