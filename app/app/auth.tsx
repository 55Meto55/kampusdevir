import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText, Field, PrimaryButton, SecondaryButton, Surface } from '../src/components/ui';
import {
  extractUniversityDomain,
  isEduTrEmail,
  isSixDigitOtp,
  normalizeEmail,
} from '../src/lib/eduAuth';
import { requestRealEduOtp, verifyRealEduOtp } from '../src/lib/otpService';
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
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [expirySeconds, setExpirySeconds] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (expirySeconds <= 0 && cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [expirySeconds, cooldownSeconds]);

  const normalized = normalizeEmail(email);
  const hasAt = normalized.includes('@');
  const validDomain = isEduTrEmail(normalized);
  const domainName = extractUniversityDomain(normalized);

  function formatCountdown(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function onSendCode() {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!validDomain) {
      setErrorMessage('Kısıt: Yalnızca .edu.tr uzantılı üniversite e-posta adresleri kabul edilir.');
      return;
    }

    setBusy(true);
    try {
      const res = await requestRealEduOtp(normalized);
      if (!res.success) {
        setErrorMessage(res.error || 'Doğrulama kodu gönderilemedi.');
        if (res.cooldownSeconds) {
          setCooldownSeconds(res.cooldownSeconds);
        }
        return;
      }

      await updateSession({ pendingEmail: normalized, userId: null });
      setOtp('');
      setStep('otp');
      setExpirySeconds(res.expiresInSeconds ?? 300);
      setCooldownSeconds(res.cooldownSeconds ?? 45);
      setStatusMessage(`${normalized} adresine 6 haneli tek kullanımlık kod gönderildi.`);
    } finally {
      setBusy(false);
    }
  }

  async function onVerify() {
    setErrorMessage(null);
    const cleanOtp = otp.replace(/\D/g, '').trim();

    if (!isSixDigitOtp(cleanOtp)) {
      setErrorMessage('Lütfen e-postanıza gelen 6 haneli sayısal doğrulama kodunu girin.');
      return;
    }

    setBusy(true);
    try {
      const verification = await verifyRealEduOtp(normalized, cleanOtp);
      if (!verification.success) {
        setErrorMessage(verification.error || 'Doğrulama kodu hatalı veya süresi dolmuş.');
        return;
      }

      const domain = verification.universityDomain || extractUniversityDomain(normalized);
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
      <AppText variant="title" style={{ marginBottom: spacing.xs }}>
        .edu.tr Kampüs Doğrulama
      </AppText>
      <AppText variant="caption" style={styles.lead}>
        Kapalı devre kampüs güvenliği için kurumsal .edu.tr e-postanıza gönderilen gerçek 6 haneli
        OTP kodunu doğrulayın. Ev adresi istenmez.
      </AppText>

      <Surface style={styles.card}>
        {step === 'email' ? (
          <>
            <Field
              label="Üniversite e-postası (.edu.tr)"
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                if (errorMessage) setErrorMessage(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="ogrenci@universite.edu.tr"
              returnKeyType="done"
              onSubmitEditing={onSendCode}
            />

            {hasAt ? (
              <View
                style={[
                  styles.domainBadge,
                  validDomain ? styles.domainValid : styles.domainInvalid,
                ]}
              >
                <AppText
                  variant="caption"
                  style={{
                    color: validDomain ? colors.free : colors.danger,
                    fontFamily: 'SourceSans3_600SemiBold',
                  }}
                >
                  {validDomain
                    ? `✓ Doğrulanabilir kampüs alan adı: ${domainName}`
                    : '✕ Yalnızca .edu.tr uzantılı üniversite e-postası kabul edilir'}
                </AppText>
              </View>
            ) : null}

            {errorMessage ? (
              <View style={styles.errorBox}>
                <AppText variant="caption" style={styles.errorText}>
                  {errorMessage}
                </AppText>
              </View>
            ) : null}

            <PrimaryButton
              label={busy ? 'OTP Gönderiliyor…' : 'Doğrulama Kodu Gönder (OTP)'}
              onPress={onSendCode}
              disabled={busy}
            />
          </>
        ) : (
          <>
            {statusMessage ? (
              <View style={styles.infoBox}>
                <AppText variant="caption" style={styles.infoText}>
                  {statusMessage}
                </AppText>
              </View>
            ) : null}

            <Field
              label="E-postaya gelen 6 haneli OTP kodu"
              value={otp}
              onChangeText={(val) => {
                setOtp(val.replace(/\D/g, '').slice(0, 6));
                if (errorMessage) setErrorMessage(null);
              }}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="6 haneli kod"
              returnKeyType="done"
              onSubmitEditing={onVerify}
            />

            <AppText variant="caption" style={styles.timerText}>
              {expirySeconds > 0
                ? `Kod geçerlilik süresi: ${formatCountdown(expirySeconds)}`
                : 'Kodun 5 dakikalık süresi doldu. Yeni kod gönderin.'}
            </AppText>

            {errorMessage ? (
              <View style={styles.errorBox}>
                <AppText variant="caption" style={styles.errorText}>
                  {errorMessage}
                </AppText>
              </View>
            ) : null}

            <PrimaryButton
              label={busy ? 'Doğrulanıyor…' : 'Kodu Doğrula ve Giriş Yap'}
              onPress={onVerify}
              disabled={busy}
              tone="free"
            />

            <View style={{ height: spacing.sm }} />

            <SecondaryButton
              label={
                cooldownSeconds > 0
                  ? `Kodu Tekrar Gönder (${cooldownSeconds} sn)`
                  : 'Kodu Tekrar Gönder'
              }
              onPress={onSendCode}
              disabled={busy || cooldownSeconds > 0}
            />

            <View style={{ height: spacing.xs }} />

            <SecondaryButton
              label="E-postayı Değiştir"
              onPress={() => {
                setStep('email');
                setOtp('');
                setErrorMessage(null);
                setStatusMessage(null);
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
  domainBadge: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
  },
  domainValid: {
    backgroundColor: colors.freeBg,
  },
  domainInvalid: {
    backgroundColor: colors.dangerBg,
  },
  infoBox: {
    backgroundColor: colors.freeBg,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
  },
  infoText: {
    color: colors.free,
    fontFamily: 'SourceSans3_600SemiBold',
  },
  timerText: {
    marginBottom: spacing.sm,
    color: colors.muted,
    fontFamily: 'SourceSans3_600SemiBold',
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
  },
  errorText: {
    color: colors.danger,
    fontFamily: 'SourceSans3_600SemiBold',
  },
});
