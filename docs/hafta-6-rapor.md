# Haftalık Rapor – Hafta 6 (Kapanış Raporu ve Final Teslim Paketi)

| Alan | Değer | Alan | Değer |
| --- | --- | --- | --- |
| **Öğrenci** | Mertcan Pala | **No** | 231903029 |
| **Proje** | KampüsDevir — Pala Stüdyo (`com.mertcanpala.kampusdevir`) | **Tarih** | 24.12.2026 |
| **Final Sürümü** | `v1.1.0` (`versionCode 14`, `targetSdkVersion 36`, 16 KB uyumlu) | **GitHub** | https://github.com/55Meto55/kampusdevir |
| **Google Play (Üretim)** | https://play.google.com/store/apps/details?id=com.mertcanpala.kampusdevir | **Web / `app-ads.txt`** | https://55meto55.github.io |

---

## 1. Bu hafta hedefim neydi?
Kod donması öncesinde H5 geri bildirimlerindeki tüm teknik açıkları (güven puanı anti-gaming, çevrimdışı taslak senkron çakışması, 4:3 görsel oranı / kart taşma hataları ve gerçek commit SHA kanıtları) kapatmak; Google Play **16 KB bellek sayfası** ve **API 36 (`targetSdkVersion 36`)** gereksinimlerini karşılayan final imzalı `.aab` sürümünü üretip **Google Play Üretim (Production)** kanalında canlı yayına almak ve 6 haftalık final savunma paketini tamamlamak.

---

## 2. Ne tamamladım? (Kanıtlar ve Birebir Gerçek GitHub Commit SHA Bağlantıları)
- **Google Play Üretim Erişimi Onaylandı & Canlı Yayında (Bonus Tamamlandı):** 14 günlük kapalı test sonrası üretim erişimi onaylandı (*"Tebrikler! Uygulamanıza Google Play üretim erişimi verildi"*), `v1.0.9 (versionCode 13, API 36, 16 KB)` sürümü Google Play Türkiye'de herkese açık olarak yayına alındı ve IARC Live Rating (`d118a255-f2f3-8949-8840-3fe114044e2c`) aktifleşti.
- **Güven Puanı Anti-Gaming (`ef24f1d`):** Canlı Supabase `kd_confirm_delivery` RPC'si `FOR UPDATE OF r` satır kilidi, öz-işlem engeli (`owner_id = requester_id`), `kd_trust_events` denetim tablosu (RLS), aynı çift (A ↔ B) için **30 gün bekleme süresi** ve kullanıcı başına **24 saatte en fazla 3 ödüllü teslim (+15 puan)** tavanıyla güçlendirildi.
- **Çevrimdışı Senkron Çakışma Koruması (`ef24f1d`):** `kd_items.client_draft_id` + `uq_kd_items_owner_client_draft` kısmi benzersiz indeksi, `useDrafts.ts` içinde `isFlushingRef` / `publishingIdsRef` kilitleri ve `cloudRepo.ts` içinde `23505` idempotent toparlama eklendi.
- **Öne Çıkan Özellik — Görselden Benzer İlan Arama (`3f26023`):** `app/gorsel-ara.tsx` + `kd-image-match` Edge Function (RGB histogram %45 + 4×4 uzamsal parlaklık %30 + 64-bit aHash %25 + `kd_items.image_signature` önbelleği) canlıda çalışmaktadır.
- **4:3 Görsel Oranları, Kart Taşması & Giriş Tasarımı (`c0f7de7`, `202c1d7`):** Keşfet, Hareketler ve Profil ekranlarındaki `800×600` (`4:3`) görsel kırpılma/sağ boşluk hataları ile `Card`/`CardSection` taşma hatası giderildi; giriş ekranına süslü **PALA STÜDYO** imza rozeti eklendi.
- **16 KB Bellek Sayfası & API 36 Geçişi (`954f70b`):** Expo SDK 53 (`react-native 0.79.6`) + NDK `27.1.12297006` + `targetSdkVersion 36` ile `KampusDevir-v1.0.9-vc13-api36-16kb.aab` üretildi; `llvm-readelf` ile **16/16** `arm64-v8a/*.so` kütüphanesi `0x4000` (16 KB) olarak doğrulandı.
- **İleri Seviye Güvenlik Sertleştirmesi — Sybil Risk Motoru, Özel Görsel Arama RLS & SMTP Koruması (`f08501f`):**
  1. *Çoklu Hesap (Sybil) Koruması:* `kd_security_signals` tablosunda ham IP saklamadan tuzlu SHA-256 IP hash + `SecureStore` cihaz sinyali tutulur; `kd_confirm_delivery` içinde kampüs ortak Wi-Fi yanlış pozitifini önleyen çok sinyalli risk skoru (aynı cihaz `+70`, son 2 saatte aynı IP `+35`, `<5 dk` hızlı sahte işlem `+30`, `<24 saat` yeni hesap `+25`; eşik `>= 60` → `delivery_sybil_risk_cap`) çalıştırılır.
  2. *Görsel Arama Fotoğraf Gizliliği:* `kampusdevir-visual-private` (`public = false`) özel Storage bucket ve `(storage.foldername(name))[1] = auth.uid()::text` RLS politikaları eklendi; `kd-image-match` v2 JWT ve klasör sahipliğini doğrulayıp görsel imzayı çıkardıktan hemen sonra geçici fotoğrafı depodan siler.
  3. *SMTP Uygulama Şifresi Koruması:* Kaynak kodda ve GitHub'da sıfır açık şifre; `kd-email-otp` v2 önce sunucu ortam değişkenlerini (`SMTP_USER`/`SMTP_PASS`), yoksa yalnızca `service_role` yetkili (`REVOKE ALL FROM PUBLIC, anon, authenticated`) Supabase Vault'u okur ve hata yanıtlarında iç sunucu detayını gizler.
- **Mesajlar Sekmesi, Anlık Bildirimler & Kategori/Filtreleme (`48c7539`, `5aab9ff`, `e8c3788`):** Tüm ilan sohbetlerini tek yerde toplayan `Mesajlar` sekmesi, `supabase_realtime` tabanlı anlık Android bildirimleri ve ikonlu kategori + Filtrele/Sırala penceresi Google Play Üretim (`v1.1.0`, `versionCode 14`) kanalında yayınlandı.

### Doğrulanabilir Gerçek GitHub Commit Tablosu (`55Meto55/kampusdevir`)

| Commit SHA | Tarih | Gerçek Commit Mesajı | Doğrudan GitHub Bağlantısı |
| --- | --- | --- | --- |
| `f08501f` | 27.12.2026 | `feat(security): coklu hesap Sybil risk motoru, ozel gorsel arama Storage RLS ve SMTP env/Vault korumasi` | https://github.com/55Meto55/kampusdevir/commit/f08501f |
| `e8c3788` | 24.12.2026 | `chore(release): v1.1.0 (versionCode 14) Mesajlar sekmesi, anlik bildirimler ve kategori/filtreleme guncellemesi` | https://github.com/55Meto55/kampusdevir/commit/e8c3788 |
| `5aab9ff` | 24.12.2026 | `feat(discover-filters): ikonlu kategori cubugu ve gelismis Filtrele/Sirala penceresi` | https://github.com/55Meto55/kampusdevir/commit/5aab9ff |
| `48c7539` | 24.12.2026 | `feat(messages-notifications): Mesajlar sekmesi ve Supabase Realtime anlik Android bildirimleri` | https://github.com/55Meto55/kampusdevir/commit/48c7539 |
| `954f70b` | 22.12.2026 | `build(android-16kb): Expo SDK 53 + RN 0.79.6 + NDK 27 ile 16 KB bellek sayfasi uyumu (vc12)` | https://github.com/55Meto55/kampusdevir/commit/954f70b |
| `2e6ce97` | 22.12.2026 | `chore(release): v1.0.9 (versionCode 11) Google Play Uretim surumu` | https://github.com/55Meto55/kampusdevir/commit/2e6ce97 |
| `202c1d7` | 20.12.2026 | `fix(ui-layout): 4:3 gorsel orani sag bosluk, yatay kucuk resim kesilmesi ve kart tasma hatasi giderildi` | https://github.com/55Meto55/kampusdevir/commit/202c1d7 |
| `c0f7de7` | 20.12.2026 | `style(ui): 4:3 gorsel oranlari, satir hizalama/tasma duzeltmeleri ve suslu Pala Studiyo imza rozeti` | https://github.com/55Meto55/kampusdevir/commit/c0f7de7 |
| `e4e328b` | 20.12.2026 | `docs(hafta-6): gercek commit SHA tablosu, visual-search, offline senkron ve anti-gaming savunma notlari` | https://github.com/55Meto55/kampusdevir/commit/e4e328b |
| `ef24f1d` | 20.12.2026 | `feat(h6-hardening): guven puani anti-gaming ve idempotent offline taslak senkronizasyonu (v1.0.9)` | https://github.com/55Meto55/kampusdevir/commit/ef24f1d |
| `49bf6dd` | 12.12.2026 | `chore(admob): gercek Google AdMob Uygulama ve Banner kimlikleri tanimlandi (v1.0.8)` | https://github.com/55Meto55/kampusdevir/commit/49bf6dd |
| `2b20912` | 12.12.2026 | `feat(ads-branding): Pala Studiyo markasi ve Google AdMob banner reklam entegrasyonu (v1.0.7)` | https://github.com/55Meto55/kampusdevir/commit/2b20912 |
| `b500986` | 11.12.2026 | `feat(trust-badge): .edu.tr onay + teslim sayisi + sikayet durumu bilesik guven rozeti (v1.0.6)` | https://github.com/55Meto55/kampusdevir/commit/b500986 |
| `3f26023` | 11.12.2026 | `feat(visual-search): kamera ve Supabase Storage ile gorselden benzer ilan arama` | https://github.com/55Meto55/kampusdevir/commit/3f26023 |
| `779c909` | 11.12.2026 | `feat(push-chat): talep kabul/red, teslim onayi ve teslim noktasi push bildirimleri` | https://github.com/55Meto55/kampusdevir/commit/779c909 |
| `b759526` | 10.12.2026 | `feat(ux-kvkk): kategoriler, ilan duzenleme, sikayet ve KVKK hesap silme (v1.0.5)` | https://github.com/55Meto55/kampusdevir/commit/b759526 |

---

## 3. Final Teslim Paketi Kontrol Listesi (Kılavuz Sayfa 1 & 7)
- [x] **Git deposu (commit geçmişiyle):** 40+ doğrulanabilir commit (`28dab09` → `954f70b`), https://github.com/55Meto55/kampusdevir
- [x] **README:** Kurulum, özellikler, mimari ve kişisel kısıt (`.edu.tr` SMTP OTP) açıklaması güncel (`README.md`)
- [x] **Mimari diyagram:** Son haline güncel (`docs/mimari-diyagram.md`)
- [x] **AI günlüğü ve "AI hataları" bölümü:** Toplam **38 satır** (`docs/ai-gunlugu.md`), 7+ somut AI hatası ve kod düzeltmesi
- [x] **İmzalı APK (demo) ve AAB (mağaza):** `KampusDevir-v1.0.9-vc13-api36-16kb.aab` (38.3 MB, `versionCode 13`, API 36, 16/16 `.so` 16 KB hizalı) + imzalı demo APK
- [x] **Play Console iç test, kapalı test ve ÜRETİM (bonus) ekran görüntüleri:** `docs/kanit/hafta4-play-kapali-test.png`, `docs/kanit/hafta6-play-uretim-onay.png`, `docs/kanit/hafta6-play-yayin-ozeti.png`
- [x] **Mağaza sayfası ve pazarlama paketi:** Canlı Play Store sayfası, `play-store-gorseller/`, gizlilik politikası (`docs/gizlilik-politikasi.md`), AdMob + `https://55meto55.github.io/app-ads.txt`
- [x] **6 haftalık raporların tamamı:** `docs/Hafta-1-Rapor.pdf` … `docs/Hafta-6-Rapor.pdf`
- [x] **Gerçek Android cihaz (Xiaomi Redmi 13C) canlı ekran kanıtları:** `docs/kanit/hafta6-redmi13c-kesfet-1.jpg`, `docs/kanit/hafta6-redmi13c-kesfet-2.jpg` *(Ek: Ayarlar → Telefon Hakkında model ekranı SS'i final günü/öncesi eklenebilir)*

---

## 4. 6 Haftanın 1 Sayfalık Özeti: En Büyük 3 Karar ve Gerekçeleri

1. **İstemci Demo OTP'den Gerçek Sunucu Tarafı `.edu.tr` SMTP OTP'ye Geçiş (Hafta 4):**
   - *Karar:* Sabit `123456` demo kodu kaldırılıp `kd-email-otp` Edge Function + Gmail SMTP + Supabase Vault + HMAC-SHA256 hash + 5 dk süre + 5 deneme kilidi kuruldu.
   - *Neden:* Kapalı kampüs güvenliği (kişisel kısıt) ancak gerçekten `.edu.tr` posta kutusuna sahip öğrencilerin doğrulanmasıyla anlamlıdır; istemci tarafı doğrulama kolayca atlatılabilirdi.
2. **Hibrit Veri Mimarisi: Supabase PostgreSQL (RLS + RPC) + Yerel `expo-sqlite` Idempotent Taslak Kuyruğu (Hafta 3–6):**
   - *Karar:* Canlı ilan/talep/sohbet/güven puanı işlemleri PostgreSQL RLS ve `SECURITY DEFINER` RPC'lerle sunucuda atomik yönetildi; çevrimdışı taslaklar yerel SQLite'ta `client_draft_id` ile tutulup bağlantı gelince idempotent senkronize edildi.
   - *Neden:* Hem kampüs içi çok kullanıcılı gerçek zamanlı paylaşım + anti-gaming güvenliği sağlandı, hem de internet kesintisinde taslak kaybı veya çift ilan (duplicate) riski sıfırlandı.
3. **Google Play Üretim İçin Expo SDK 53 (`RN 0.79.6`) + NDK 27 + API 36 Geçişi (Hafta 6):**
   - *Karar:* Play Console'un 16 KB bellek sayfası ve API 36 reddi üzerine Expo SDK 52'den SDK 53'e yükseltme yapılıp `android/build.gradle` içinde kısa ASCII CMake staging yolu (`C:\Users\Lenovo\.cxx53`) tanımlandı.
   - *Neden:* React Native 0.76 hazır `.so` dosyaları 4 KB (`0x1000`) hizalıydı; SDK 53 + NDK 27 ile tüm 16 native kütüphane `0x4000` (16 KB) uyumlu hale gelerek Üretim onayını aldı.

---

## 5. AI Kullanım Özeti ve "AI Hataları" (Kılavuz Sayfa 7 & 8)
- **Toplam AI Günlüğü Satırı:** **38 satır** (`docs/ai-gunlugu.md` — Hafta 1'den Hafta 6'ya tek büyüyen tablo, bu hafta +5 yeni satır).
- **AI'nın En Çok Yardım Ettiği Yer:** Supabase PostgreSQL RLS politikaları / migration iskeletleri, `kd-image-match` görsel imza algoritması (RGB histogram + 4×4 ızgara + aHash) ve Expo SDK 53 / 16 KB ELF hizalama hata analizi.
- **AI'nın Yanlış Olduğu 3 Kritik Durum ve Düzeltmelerim:**

| # | Aşama & Dosya | AI'nın Yanlış / Zayıf Çıktısı | Neden Sorundu? | Benim Düzeltmem |
| --- | --- | --- | --- | --- |
| **1** | **Auth / Güvenlik** (`app/lib/auth.tsx`, `utils.ts`) | Sabit `DEMO_OTP = '123456'` ve `toLocaleLowerCase('tr')` + gevşek regex verdi. | Başkasının `.edu.tr` adresiyle girişe açıktı; büyük `I` → `ı` dönüşümü e-postayı bozuyordu. | Sunucu tarafı `kd-email-otp` + HMAC-SHA256 + katı ASCII `.edu.tr` regex + DB `CHECK` kısıtı kuruldu (`7071814`, `5789745`). |
| **2** | **Güven Puanı & Offline** (`useDrafts.ts`, `kd_confirm_delivery`) | Çift onayda koşulsuz `+5` puan verdi; offline taslak kuyruğunda kilit ve idempotency anahtarı bırakmadı. | İki arkadaş birbirine sınırsız puan şişirebilir, ağ dalgalanınca aynı ilan 2 kez oluşabilirdi. | `kd_trust_events` + 30 gün çift bekleme + günlük 3 ödül tavanı + `FOR UPDATE` ve `client_draft_id` unique indeksi + `isFlushingRef` kilidi eklendi (`ef24f1d`). |
| **3** | **UI Görsel Oranı & Kart** (`ItemCard.tsx`, `Card.tsx`, `profil.tsx`) | `aspectRatio: 4/3` ile birlikte `maxHeight` verdi; `CardSection`'a padding ve `TouchableOpacity`'ye `width: '100%'` koymadı. | Kart sağında beyaz boşluk kaldı, `800×600` küçük resimler kırpıldı, Profil kartları sağdan ekrana taştı. | `maxHeight` kaldırıldı, küçük resimler tam `4:3` (`92×69`) yapıldı, `Card`/`CardSection` genişlik ve iç boşlukları düzeltildi (`202c1d7`). |

---

## 6. Engel ve Çözümüm
- **Engel 1 (16 KB Bellek Sayfası & API 36 Reddi):** Play Console `versionCode 11` paketini 4 KB hizalı `.so` nedeniyle, `versionCode 12` paketini `targetSdkVersion 35` nedeniyle reddetti. **Çözüm:** Expo SDK 53 (`RN 0.79.6`) + NDK 27 + `targetSdkVersion 36` ile `versionCode 13` üretildi ve `llvm-readelf` ile 16/16 `.so` `0x4000` doğrulandı.
- **Engel 2 (Windows Türkçe Yol & CMake 250 Karakter Sınırı):** `react-native-reanimated` C++ derlemesi `OKUL PROJELERİ\İNANÇ MOBİL` yolunda başarısız oldu. **Çözüm:** `android/build.gradle` içinde `com.android.library` alt projelerine kısa ASCII `buildStagingDirectory` (`C:\Users\Lenovo\.cxx53`) ve `-DCMAKE_OBJECT_PATH_MAX=220` eklendi.
- **Engel 3 (AdMob `app-ads.txt` Doğrulaması):** Play Console web sitesi kökünde `app-ads.txt` yoktu. **Çözüm:** `55Meto55.github.io` GitHub Pages kökünde `app-ads.txt` yayınlandı ve Play Console geliştirici web sitesine bağlandı.

---

## 7. "Yeniden yapsaydım neyi farklı yapardım?"
1. Proje klasörünü ilk günden Türkçe karakter ve boşluk içermeyen kısa bir yolda (`C:\dev\kampusdevir`) açardım; Windows CMake/Ninja derlemelerinde ciddi zaman kazandırırdı.
2. Git deposunu tek kök yapıda tutup yerel geliştirme klasörüyle ayrı kopyalar oluşturmazdım; böylece her raporun commit SHA tablosu en baştan tek kaynaktan akardı.
3. Expo SDK 53 (NDK 27 / 16 KB uyumu) ve `targetSdkVersion 36` kontrolünü 3. haftadaki ilk iç test paketinde doğrulayarak son haftadaki sürüm yükseltme maliyetini önlerdim.
4. Güven puanı anti-gaming kurallarını (`kd_trust_events`) ve çevrimdışı idempotency anahtarını (`client_draft_id`) en baştaki ilk veritabanı şemasına dahil ederdim.

---

## 8. Mağaza / Pazarlama Adımı ve Yayın Kanıtı
- **Google Play Üretim (Production):** Uygulama **yayında** (`https://play.google.com/store/apps/details?id=com.mertcanpala.kampusdevir`), IARC Live Rating (`d118a255-f2f3-8949-8840-3fe114044e2c`) aktif.
- **Gelir Modeli & Doğrulama:** Google AdMob banner kimliği aktif, Play Console Reklam Kimliği (`AD_ID`) beyanı onaylı ve `https://55meto55.github.io/app-ads.txt` yayında (`HTTP 200`).
- **Kanıt Görselleri:** `docs/kanit/hafta6-play-uretim-onay.png`, `docs/kanit/hafta6-play-yayin-ozeti.png`.

---

## 9. Change Request Sonuç Notu *(Final Oturumundan Sonra 24 Saat İçinde Doldurulacak)*
- **Verilen Change Request Görevi:** *(Oturum günü eğitmen tarafından verilecek)*
- **İncelenen / Değiştirilen Dosyalar:** *(Oturum sonrası eklenecek)*
- **Nasıl Yapıldı & Test Sonucu:** *(Oturum sonrası eklenecek)*
- **Change Request Commit SHA:** *(Oturum sonrası eklenecek)*
