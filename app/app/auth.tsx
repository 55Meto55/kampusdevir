'use client';

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { validateEduTrEmail, extractUniversityDomain } from '@/lib/utils';
import { OTP_LENGTH } from '@/constants';

export default function AuthScreen() {
  const { sendOTP, login, register } = useAuth();
  const params = useLocalSearchParams();
  const mode = (params.mode as string) === 'register' ? 'register' : 'login';

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [expirySeconds, setExpirySeconds] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (expirySeconds <= 0 && resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setExpirySeconds(prev => (prev > 0 ? prev - 1 : 0));
      setResendCooldown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [expirySeconds, resendCooldown]);

  const trimmedEmail = email.trim().toLowerCase();
  const hasAtSymbol = trimmedEmail.includes('@');
  const isValidEdu = validateEduTrEmail(trimmedEmail);
  const domainPart = extractUniversityDomain(trimmedEmail);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleRequestOtp = async () => {
    setError('');
    setInfoMessage('');

    if (!isValidEdu) {
      setError('Yalnızca geçerli bir .edu.tr uzantılı üniversite e-posta adresi kabul edilir.');
      return;
    }
    if (mode === 'register' && displayName.trim().length < 2) {
      setError('Kayıt için Ad Soyad en az 2 karakter olmalıdır.');
      return;
    }

    setLoading(true);
    const result = await sendOTP(
      trimmedEmail,
      mode === 'register' ? displayName.trim() : undefined
    );
    setLoading(false);

    if (!result.success) {
      setError(result.error || 'Doğrulama kodu gönderilemedi.');
      if (result.cooldownSeconds) {
        setResendCooldown(result.cooldownSeconds);
      }
      return;
    }

    setOtp('');
    setStep('otp');
    setExpirySeconds(result.expiresInSeconds ?? 300);
    setResendCooldown(result.cooldownSeconds ?? 45);
    setInfoMessage(`${trimmedEmail} adresine 6 haneli tek kullanımlık doğrulama kodu gönderildi.`);
  };

  const handleVerifyOtp = async () => {
    setError('');
    const cleanOtp = otp.replace(/\D/g, '').trim();
    if (cleanOtp.length !== OTP_LENGTH) {
      setError('Lütfen e-postanıza gelen 6 haneli doğrulama kodunu eksiksiz girin.');
      return;
    }

    setLoading(true);
    const result =
      mode === 'register'
        ? await register(trimmedEmail, displayName.trim(), cleanOtp)
        : await login(trimmedEmail, cleanOtp);
    setLoading(false);

    if (!result.success) {
      setError(result.error || 'Doğrulama başarısız oldu.');
    }
  };

  const handleSwitchMode = () => {
    setError('');
    setInfoMessage('');
    setStep('email');
    setOtp('');
    router.replace(`/auth?mode=${mode === 'login' ? 'register' : 'login'}`);
  };

  return (
    <LinearGradient colors={['#0d47a1', '#1565c0', '#1e88e5']} style={styles.container}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View style={styles.header}>
              {step === 'otp' ? (
                <TouchableOpacity
                  onPress={() => {
                    setStep('email');
                    setError('');
                    setOtp('');
                  }}
                  style={styles.backIconBtn}
                >
                  <Ionicons name="arrow-back" size={22} color="#ffffff" />
                </TouchableOpacity>
              ) : (
                <View style={{ width: 40 }} />
              )}
              <Text style={styles.headerTitle}>
                {mode === 'login' ? 'Öğrenci Girişi' : 'Yeni Öğrenci Kaydı'}
              </Text>
              <View style={{ width: 40 }} />
            </View>

            {/* Logo Area */}
            <View style={styles.logoArea}>
              <View style={styles.logoCircle}>
                <Ionicons name="school" size={44} color="#ffffff" />
              </View>
              <Text style={styles.appName}>KampüsDevir</Text>
              <Text style={styles.appTagline}>
                .edu.tr Doğrulamalı Güvenli Kampüs Paylaşım Ağı
              </Text>
            </View>

            {/* Step Indicator */}
            <View style={styles.stepBar}>
              <View style={[styles.stepPill, step === 'email' && styles.stepPillActive]}>
                <Text style={styles.stepPillText}>1. Kurumsal E-posta</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
              <View style={[styles.stepPill, step === 'otp' && styles.stepPillActive]}>
                <Text style={styles.stepPillText}>2. OTP Kod Doğrulama</Text>
              </View>
            </View>

            {/* Form Card */}
            <View style={styles.formCard}>
              {step === 'email' ? (
                <>
                  <Input
                    label="Üniversite E-postası (.edu.tr) *"
                    placeholder="ogrenci@universite.edu.tr"
                    value={email}
                    onChangeText={text => {
                      setEmail(text);
                      if (error) setError('');
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    leftIcon="mail-outline"
                  />

                  {/* Live Domain Validation Badge */}
                  {hasAtSymbol && (
                    <View
                      style={[
                        styles.domainBadge,
                        isValidEdu ? styles.domainBadgeValid : styles.domainBadgeInvalid,
                      ]}
                    >
                      <Ionicons
                        name={isValidEdu ? 'checkmark-circle' : 'close-circle'}
                        size={17}
                        color={isValidEdu ? '#15803d' : '#b91c1c'}
                      />
                      <Text
                        style={[
                          styles.domainBadgeText,
                          isValidEdu ? styles.domainTextValid : styles.domainTextInvalid,
                        ]}
                      >
                        {isValidEdu
                          ? `Doğrulanabilir Üniversite Alan Adı: ${domainPart}`
                          : 'Kısıt: Yalnızca .edu.tr uzantılı üniversite adresleri kabul edilir'}
                      </Text>
                    </View>
                  )}

                  {mode === 'register' && (
                    <Input
                      label="Adınız Soyadınız *"
                      placeholder="Örn: Mertcan Pala"
                      value={displayName}
                      onChangeText={text => {
                        setDisplayName(text);
                        if (error) setError('');
                      }}
                      autoCapitalize="words"
                      leftIcon="person-outline"
                    />
                  )}

                  {error ? (
                    <View style={styles.errorBox}>
                      <Ionicons name="alert-circle" size={18} color="#b91c1c" />
                      <Text style={styles.errorBoxText}>{error}</Text>
                    </View>
                  ) : null}

                  <Button
                    variant="primary"
                    fullWidth
                    size="lg"
                    loading={loading}
                    onPress={handleRequestOtp}
                    leftIcon={<Ionicons name="send" size={17} color="#ffffff" />}
                  >
                    Doğrulama Kodu Gönder (OTP)
                  </Button>
                </>
              ) : (
                <>
                  <View style={styles.sentBanner}>
                    <Ionicons name="mail-unread-outline" size={22} color="#0d47a1" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.sentBannerTitle}>E-postanızı Kontrol Edin</Text>
                      <Text style={styles.sentBannerSub}>
                        {infoMessage || `${trimmedEmail} adresine 6 haneli kod gönderildi.`}
                      </Text>
                    </View>
                  </View>

                  <Input
                    label="6 Haneli Doğrulama Kodu (OTP) *"
                    placeholder="E-postanıza gelen 6 haneli kod"
                    value={otp}
                    onChangeText={text => {
                      setOtp(text.replace(/\D/g, '').slice(0, 6));
                      if (error) setError('');
                    }}
                    keyboardType="number-pad"
                    maxLength={6}
                    leftIcon="shield-checkmark-outline"
                    helperText={
                      expirySeconds > 0
                        ? `Kod geçerlilik süresi: ${formatTimer(expirySeconds)}`
                        : 'Kodun süresi doldu, lütfen yeni kod gönderin.'
                    }
                  />

                  {error ? (
                    <View style={styles.errorBox}>
                      <Ionicons name="alert-circle" size={18} color="#b91c1c" />
                      <Text style={styles.errorBoxText}>{error}</Text>
                    </View>
                  ) : null}

                  <Button
                    variant="primary"
                    fullWidth
                    size="lg"
                    loading={loading}
                    onPress={handleVerifyOtp}
                    leftIcon={<Ionicons name="checkmark-done" size={19} color="#ffffff" />}
                  >
                    {mode === 'login' ? 'Kodu Doğrula ve Giriş Yap' : 'Doğrula ve Kaydı Tamamla'}
                  </Button>

                  <View style={styles.otpFooterRow}>
                    <TouchableOpacity
                      disabled={resendCooldown > 0 || loading}
                      onPress={handleRequestOtp}
                    >
                      <Text
                        style={[
                          styles.resendLink,
                          (resendCooldown > 0 || loading) && styles.resendLinkDisabled,
                        ]}
                      >
                        {resendCooldown > 0
                          ? `Tekrar Gönder (${resendCooldown} sn)`
                          : 'Kodu Tekrar Gönder'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        setStep('email');
                        setOtp('');
                        setError('');
                      }}
                    >
                      <Text style={styles.changeEmailLink}>E-postayı Değiştir</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}

              <View style={styles.divider} />

              <View style={styles.switchMode}>
                <Text style={styles.switchText}>
                  {mode === 'login' ? 'Henüz hesabınız yok mu?' : 'Zaten hesabınız var mı?'}
                </Text>
                <TouchableOpacity onPress={handleSwitchMode}>
                  <Text style={styles.switchLink}>
                    {mode === 'login' ? 'Yeni Kayıt Oluştur' : 'Giriş Yap'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.footerNote}>
              KampüsDevir kapalı devre güvenlik politikası gereği yalnızca .edu.tr uzantılı kurumsal
              üniversite e-posta adreslerine gönderilen gerçek 6 haneli OTP kodu ile giriş yapılır.
            </Text>

            {/* Luxury Gold-Rimmed Pala Stüdyo Emblem */}
            <View style={styles.studioSignatureWrap}>
              <LinearGradient
                colors={['transparent', 'rgba(253,224,71,0.85)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.studioWingLine}
              />
              <Text style={styles.studioDiamond}>◆</Text>
              <LinearGradient
                colors={['#fde047', '#f59e0b', '#fef08a', '#d97706']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.studioGoldRim}
              >
                <LinearGradient
                  colors={['#061533', '#0d2e6e', '#061533']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.studioInnerCrest}
                >
                  <Ionicons name="sparkles" size={15} color="#fde047" />
                  <Text style={styles.studioBadgeTitle}>PALA STÜDYO</Text>
                  <Ionicons name="sparkles" size={15} color="#fde047" />
                </LinearGradient>
              </LinearGradient>
              <Text style={styles.studioDiamond}>◆</Text>
              <LinearGradient
                colors={['rgba(253,224,71,0.85)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.studioWingLine}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 18,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#ffffff',
    fontFamily: 'SourceSans3_700Bold',
  },
  logoArea: { alignItems: 'center', marginBottom: 18, gap: 6 },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    fontFamily: 'SourceSans3_800ExtraBold',
  },
  appTagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.88)',
    fontFamily: 'SourceSans3_400Regular',
    textAlign: 'center',
  },
  stepBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  stepPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  stepPillActive: {
    backgroundColor: 'rgba(255,255,255,0.32)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    padding: 22,
    gap: 14,
    elevation: 8,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
  },
  domainBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  domainBadgeValid: {
    backgroundColor: '#dcfce7',
    borderWidth: 1,
    borderColor: '#86efac',
  },
  domainBadgeInvalid: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fca5a5',
  },
  domainBadgeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  domainTextValid: { color: '#166534' },
  domainTextInvalid: { color: '#991b1b' },
  sentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    padding: 13,
    borderRadius: 14,
  },
  sentBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0d47a1',
  },
  sentBannerSub: {
    fontSize: 12,
    color: '#334155',
    marginTop: 2,
    lineHeight: 17,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    padding: 11,
    borderRadius: 12,
  },
  errorBoxText: {
    flex: 1,
    fontSize: 13,
    color: '#b91c1c',
    fontWeight: '600',
  },
  otpFooterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  resendLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0d47a1',
  },
  resendLinkDisabled: {
    color: '#94a3b8',
  },
  changeEmailLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 2,
  },
  switchMode: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  switchText: {
    fontSize: 13,
    color: '#64748b',
    fontFamily: 'SourceSans3_400Regular',
  },
  switchLink: {
    fontSize: 14,
    color: '#0d47a1',
    fontWeight: '700',
    fontFamily: 'SourceSans3_700Bold',
  },
  footerNote: {
    marginTop: 18,
    textAlign: 'center',
    fontSize: 12,
    color: 'rgba(255,255,255,0.82)',
    fontFamily: 'SourceSans3_400Regular',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  studioSignatureWrap: {
    marginTop: 20,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  studioWingLine: {
    flex: 1,
    maxWidth: 42,
    height: 1.5,
  },
  studioDiamond: {
    fontSize: 9,
    color: '#fde047',
  },
  studioGoldRim: {
    padding: 1.8,
    borderRadius: 999,
    shadowColor: '#fbbf24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 7,
  },
  studioInnerCrest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
  },
  studioBadgeTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 3.4,
    color: '#fef9c3',
    fontFamily: 'SourceSans3_800ExtraBold',
    textShadowColor: 'rgba(251, 191, 36, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
});
