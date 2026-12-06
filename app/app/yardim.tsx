'use client';

import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, CardSection } from '@/components/Card';
import { Button } from '@/components/Button';
import { Colors } from '@/constants/Colors';

const STEPS = [
  {
    icon: 'add-circle-outline',
    title: '1. İlan Oluştur veya Keşfet',
    desc: 'Kullanmadığın ders kitabı, not veya ekipmanı Paylaş sekmesinden ekle ya da vitrindeki ilanlara göz at.',
  },
  {
    icon: 'hand-right-outline',
    title: '2. Tek Dokunuşla Talep Gönder',
    desc: 'İhtiyacın olan eşyaya talep gönder. İlan sahibi onayladığında ilan senin için Rezerve edilir.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: '3. Kampüste Teslim & Güven Puanı',
    desc: 'Seçilen kampüs teslim noktasında buluşup her iki taraf teslimatı onayladığında güven puanınız artar.',
  },
];

const FAQS = [
  {
    q: 'KampüsDevir’e kimler kayıt olabilir?',
    a: 'Yalnızca üniversitelerin verdiği geçerli .edu.tr uzantılı öğrenci veya akademisyen e-posta adresine sahip kullanıcılar giriş yapabilir.',
  },
  {
    q: 'Ücretli satış yapılabilir mi?',
    a: 'Hayır. KampüsDevir tamamen öğrenci dayanışması odaklıdır; yalnızca ücretsiz hibe veya öğrenciler arası eşya takası desteklenir.',
  },
  {
    q: 'Güven Puanı nedir ve nasıl yükselir?',
    a: 'Her yeni üye 100 güven puanı ile başlar. Başarıyla tamamlanan her karşılıklı teslimat onayında hem ilan sahibinin hem de teslim alan öğrencinin güven puanı yükselir.',
  },
  {
    q: 'Eşyaları nerede teslim almalıyım?',
    a: 'Güvenliğiniz için teslimatları yalnızca Kütüphane Önü, Fakülte Girişi, Yemekhane Girişi gibi kalabalık kampüs içi ortak noktalarda ve gündüz saatlerinde gerçekleştirin.',
  },
  {
    q: 'İnternetim yokken ilan hazırlayabilir miyim?',
    a: 'Evet! Paylaş ekranında yazdığınız ilanlar otomatik olarak yerel taslaklara kaydedilir. İnternet bağlantınız geldiğinde Profil sekmesinden tek dokunuşla yayınlayabilirsiniz.',
  },
  {
    q: 'Gönderdiğim bir talebi nasıl iptal ederim?',
    a: 'Alt menüdeki Hareketler sekmesine giderek bekleyen veya onaylanmış taleplerinizi istediğiniz an "İptal Et" butonuyla sonlandırabilirsiniz.',
  },
];

export default function HelpSupportScreen() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const handleContactMail = async () => {
    const mailUrl =
      'mailto:231903029@alparslan.edu.tr?subject=KampusDevir%20Destek%20Talebi';
    try {
      const supported = await Linking.canOpenURL(mailUrl);
      if (supported) {
        await Linking.openURL(mailUrl);
      } else {
        Alert.alert('Destek E-postası', 'Bize 231903029@alparslan.edu.tr adresinden ulaşabilirsiniz.');
      }
    } catch {
      Alert.alert('Destek E-postası', 'Bize 231903029@alparslan.edu.tr adresinden ulaşabilirsiniz.');
    }
  };

  const handleOpenPrivacy = () => {
    void Linking.openURL(
      'https://github.com/55Meto55/kampusdevir/blob/master/docs/gizlilik-politikasi.md'
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Yardım & Destek</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero Banner */}
        <LinearGradient
          colors={['#0d47a1', '#1565c0', '#1e88e5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroIconWrap}>
            <Ionicons name="help-buoy" size={28} color="#ffffff" />
          </View>
          <Text style={styles.heroTitle}>Size Nasıl Yardımcı Olabiliriz?</Text>
          <Text style={styles.heroSub}>
            KampüsDevir kullanım rehberi, güvenli teslimat kuralları ve sıkça sorulan sorular
          </Text>
        </LinearGradient>

        {/* How it works */}
        <Text style={styles.sectionTitle}>KampüsDevir Nasıl Çalışır?</Text>
        <View style={styles.stepsList}>
          {STEPS.map(step => (
            <Card key={step.title} style={styles.stepCard}>
              <CardSection>
                <View style={styles.stepRow}>
                  <View style={styles.stepIconBox}>
                    <Ionicons name={step.icon as any} size={22} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepDesc}>{step.desc}</Text>
                  </View>
                </View>
              </CardSection>
            </Card>
          ))}
        </View>

        {/* FAQ Accordion */}
        <Text style={styles.sectionTitle}>Sıkça Sorulan Sorular (SSS)</Text>
        <Card style={styles.faqCard}>
          {FAQS.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <View
                key={item.q}
                style={[styles.faqItem, index < FAQS.length - 1 && styles.faqDivider]}
              >
                <TouchableOpacity
                  onPress={() => setOpenIndex(isOpen ? null : index)}
                  style={styles.faqHeader}
                  activeOpacity={0.8}
                >
                  <Text style={styles.faqQuestion}>{item.q}</Text>
                  <Ionicons
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={Colors.primary}
                  />
                </TouchableOpacity>
                {isOpen && <Text style={styles.faqAnswer}>{item.a}</Text>}
              </View>
            );
          })}
        </Card>

        {/* Campus Safety Rules */}
        <Card style={styles.safetyCard}>
          <CardSection>
            <View style={styles.safetyHeader}>
              <Ionicons name="shield-checkmark" size={22} color="#15803d" />
              <Text style={styles.safetyTitle}>Kampüs Güvenlik İlkeleri</Text>
            </View>
            <Text style={styles.safetyItem}>
              • Buluşmaları yalnızca kampüs içerisindeki ortak ve açık alanlarda yapın.
            </Text>
            <Text style={styles.safetyItem}>
              • Kişisel banka veya kart bilgilerinizi hiçbir kullanıcıyla paylaşmayın.
            </Text>
            <Text style={styles.safetyItem}>
              • Eşyayı kontrol ettikten sonra uygulama üzerinden "Teslimi Onayla" butonuna basın.
            </Text>
          </CardSection>
        </Card>

        {/* Support Contact Actions */}
        <View style={styles.contactActions}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onPress={handleContactMail}
            leftIcon={<Ionicons name="mail-outline" size={19} color="#ffffff" />}
          >
            Destek Ekibine E-posta Gönder
          </Button>
          <Button
            variant="outline"
            size="md"
            fullWidth
            onPress={handleOpenPrivacy}
            leftIcon={<Ionicons name="document-lock-outline" size={18} color={Colors.primary} />}
          >
            Gizlilik Politikası ve Koşullar
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7fb' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 44,
    gap: 14,
  },
  heroCard: {
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  heroIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
    fontFamily: 'SourceSans3_700Bold',
  },
  heroSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    lineHeight: 19,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    paddingHorizontal: 4,
    marginTop: 4,
    fontFamily: 'SourceSans3_700Bold',
  },
  stepsList: { gap: 10 },
  stepCard: {
    padding: 0,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  stepDesc: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
  },
  faqCard: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
    overflow: 'hidden',
  },
  faqItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  faqDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 20,
  },
  faqAnswer: {
    marginTop: 10,
    fontSize: 13,
    color: '#475569',
    lineHeight: 20,
  },
  safetyCard: {
    padding: 0,
    borderRadius: 18,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  safetyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  safetyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#14532d',
  },
  safetyItem: {
    fontSize: 13,
    color: '#166534',
    lineHeight: 20,
    marginTop: 3,
  },
  contactActions: {
    gap: 10,
    marginTop: 4,
  },
});
