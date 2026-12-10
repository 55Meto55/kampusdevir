'use client';

import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, CardSection } from '@/components/Card';
import { Colors } from '@/constants/Colors';

export default function KvkkScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>KVKK & Topluluk Kuralları</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Card style={styles.card}>
          <CardSection>
            <View style={styles.titleRow}>
              <Ionicons name="shield-checkmark" size={22} color={Colors.primary} />
              <Text style={styles.cardTitle}>KVKK Aydınlatma Metni (6698 Sayılı Kanun)</Text>
            </View>
            <Text style={styles.body}>
              KampüsDevir, yalnızca .edu.tr uzantılı üniversite e-posta adresiyle doğrulanan
              öğrencilerin ders kitabı, not ve ekipmanlarını güvenle paylaşması için tasarlanmıştır.
            </Text>
            <Text style={styles.subHeading}>İşlenen Kişisel Veriler</Text>
            <Text style={styles.body}>
              • Kurumsal e-posta adresiniz (.edu.tr) ve üniversite alan adınız (kimlik doğrulama
              için){'\n'}
              • Görünen adınız, isteğe bağlı bölüm/sınıf bilgisi, profil fotoğrafı ve ilan
              görselleri{'\n'}
              • Talep hareketleri, buluşma sohbet mesajları ve bildirim token’ı (Expo Push)
            </Text>
            <Text style={styles.subHeading}>Veri Güvenliği ve Saklama</Text>
            <Text style={styles.body}>
              Tüm veriler şifreli bağlantı (HTTPS/TLS) üzerinden Supabase sunucularında Row-Level
              Security (RLS) politikalarıyla korunur. Verileriniz üçüncü taraf reklam ağlarına
              satılmaz veya aktarılmaz.
            </Text>
            <Text style={styles.subHeading}>Haklarınız ve Hesap Silme</Text>
            <Text style={styles.body}>
              6698 sayılı KVKK’nın 11. maddesi uyarınca verilerinize erişme, düzeltme ve silme
              hakkına sahipsiniz. Profil → Ayarlar bölümündeki “Hesabımı Kalıcı Olarak Sil”
              seçeneği ile tüm profil, ilan, talep ve mesaj kayıtlarınızı anında silebilirsiniz.
            </Text>
          </CardSection>
        </Card>

        <Card style={styles.card}>
          <CardSection>
            <View style={styles.titleRow}>
              <Ionicons name="people" size={22} color="#0f766e" />
              <Text style={styles.cardTitle}>Kampüs Topluluk Kuralları</Text>
            </View>
            <Text style={styles.body}>
              1. Yalnızca Ücretsiz Hibe veya Takas: KampüsDevir ticari satış platformu değildir;
              ücret talep eden ilanlar kaldırılır.{'\n\n'}
              2. Kampüs İçi Güvenli Teslim: Tüm teslimatları gündüz saatlerinde Kütüphane,
              Yemekhane veya Fakülte kantini gibi ortak alanlarda gerçekleştirin.{'\n\n'}
              3. Spam ve İlan Sınırı: Her öğrenci aynı anda en fazla 15 aktif ilan
              yayınlayabilir.{'\n\n'}
              4. Saygılı İletişim & Bildirim: Uygunsuz içerik veya yanıltıcı ilanları detay
              sayfasındaki “İlanı Bildir” düğmesi ile raporlayabilirsiniz.
            </Text>
          </CardSection>
        </Card>

        <TouchableOpacity
          style={styles.linkBtn}
          onPress={() =>
            void Linking.openURL(
              'https://github.com/55Meto55/kampusdevir/blob/master/docs/gizlilik-politikasi.md'
            )
          }
        >
          <Ionicons name="open-outline" size={18} color={Colors.primary} />
          <Text style={styles.linkBtnText}>Tam Gizlilik Politikasını Web’de Görüntüle</Text>
        </TouchableOpacity>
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
    paddingVertical: 10,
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
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  scrollContent: { padding: 16, paddingBottom: 40, gap: 14 },
  card: {
    padding: 0,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e6edf5',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    fontFamily: 'SourceSans3_700Bold',
  },
  subHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 12,
    marginBottom: 4,
    fontFamily: 'SourceSans3_600SemiBold',
  },
  body: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 21,
    fontFamily: 'SourceSans3_400Regular',
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: '#eff6ff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  linkBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
    fontFamily: 'SourceSans3_600SemiBold',
  },
});
