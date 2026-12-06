# KampüsDevir Gizlilik Politikası

**Son Güncelleme:** 6 Aralık 2026  
**Uygulama:** KampüsDevir (`com.mertcanpala.kampusdevir`)  
**Veri Sorumlusu / Geliştirici:** Mertcan Pala (`231903029@alparslan.edu.tr`)

## 1. Genel Bakış
KampüsDevir, üniversite öğrencileri arasında ders materyalleri ve ekipmanların kampüs içi ortak noktalarda ücretsiz paylaşılmasını veya takas edilmesini sağlayan kapalı devre bir öğrenci platformudur. Uygulamada ev adresi, kredi kartı veya hassas konum (GPS) verisi toplanmaz.

## 2. Toplanan Veriler ve İşlenme Amaçları
- **Kurumsal E-Posta Adresi (`*.edu.tr`):** Kullanıcının üniversite öğrencisi olduğunu doğrulamak ve tek kullanımlık 6 haneli giriş doğrulama kodunu (OTP) göndermek amacıyla işlenir.
- **Profil Bilgileri:** Görünen ad soyad, fakülte/bölüm, sınıf düzeyi, varsayılan kampüs teslim noktası, kısa paylaşım notu ve isteğe bağlı profil fotoğrafı.
- **İlan ve Talep Kayıtları:** Paylaşılan eşyanın başlığı, açıklaması, paylaşım türü (ücretsiz/takas), seçilen kampüs teslim noktası, isteğe bağlı ürün fotoğrafı ve çift taraflı teslimat onay durumu.
- **Çevrimdışı Taslaklar:** İnternet bağlantısı olmadığında hazırlanan ilan taslakları cihaz üzerinde yerel olarak (`expo-sqlite`) saklanır.

## 3. Veri Güvenliği ve Saklama
- Kimlik doğrulama kodları (OTP) düz metin olarak saklanmaz; sunucu tarafında **HMAC-SHA256** özeti alınarak 5 dakikalık geçerlilik süresiyle tutulur ve doğrulandığı anda tek kullanımlık olarak geçersiz kılınır.
- Kullanıcı ve ilan verileri **Supabase PostgreSQL** bulut veritabanında **Row-Level Security (RLS)** erişim denetimi altında barındırılır; anonim dış erişime kapalıdır.
- E-posta gönderim kimlik bilgileri istemci kodunda yer almaz; sunucu tarafı şifreli kasada (Supabase Vault) korunur.

## 4. Veri Paylaşımı
Kullanıcı verileri üçüncü taraf reklam ağlarıyla veya veri aracılarıyla kesinlikle paylaşılmaz ve satılmaz.

## 5. İzinler
- **Kamera ve Fotoğraf Galerisi (`CAMERA`):** Yalnızca kullanıcı kendi isteğiyle ilana veya profiline fotoğraf eklemek istediğinde kullanılır.

## 6. Kullanıcı Hakları ve Hesap Silme
Kullanıcılar yayınladıkları ilanları uygulama içinden diledikleri an silebilir ve `231903029@alparslan.edu.tr` adresine e-posta göndererek hesaplarının ve ilişkili tüm verilerinin kalıcı olarak silinmesini talep edebilirler.
