# KampüsDevir

> **Üniversite öğrencileri için `.edu.tr` e-posta doğrulamalı, kampüs içi güvenli eşya paylaşım ve takas uygulaması.**  
> **Google Play (Üretimde Yayında):** https://play.google.com/store/apps/details?id=com.mertcanpala.kampusdevir  
> **Geliştirici Web Sitesi (`app-ads.txt`):** https://55meto55.github.io

| Bilgi | Değer |
|---|---|
| **Geliştirici** | Mertcan Pala (`231903029`) — **Pala Stüdyo** |
| **Ders** | Mobil Uygulama Geliştirme — 6 Haftalık Final Projesi |
| **Uygulama Paketi** | `com.mertcanpala.kampusdevir` (`v1.0.9`, `versionCode 13`, `targetSdkVersion 36`, 16 KB uyumlu) |
| **İstemci Teknolojisi** | Expo SDK 53 · React Native 0.79.6 · React 19 · TypeScript · Expo Router 5 |
| **Bulut & Kimlik Doğrulama** | Supabase PostgreSQL (RLS) · Supabase Storage · Edge Functions (`kd-email-otp`, `kd-image-match`, `kd-push-notify`) |
| **Çevrimdışı Katman** | `expo-sqlite` (çevrimdışı ilan taslağı + `client_draft_id` idempotent otomatik senkron) |
| **Gelir Modeli** | Google AdMob (`ANCHORED_ADAPTIVE_BANNER`) + IAB `app-ads.txt` |

---

## 1. Çözülen Problem ve Kişisel Kısıt

Dönem sonlarında ve mezuniyet süreçlerinde ders kitapları, spiralli ders notları, bilimsel hesap makineleri, çizim ekipmanları ve laboratuvar önlükleri atıl kalırken; alt dönem öğrencileri yüksek materyal maliyetleriyle karşılaşmaktadır. Açık ikinci el platformlarında kampüs doğrulaması yoktur ve ev adresi paylaşımı güvenlik riski doğurur.

**KampüsDevir**, yalnızca kurumsal **`.edu.tr`** öğrenci e-postasına gönderilen **gerçek 6 haneli tek kullanımlık doğrulama kodu (SMTP OTP)** ile giriş yapılabilen kapalı devre bir kampüs dayanışma ağı sunar:
- **Kişisel Kısıt — Gerçek `.edu.tr` E-Posta OTP:** Katı alan adı kontrolü (`*.edu.tr`), `kd-email-otp` Supabase Edge Function üzerinden Gmail SMTP gönderimi, HMAC-SHA256 hash saklama, 5 dk geçerlilik, 45 sn tekrar gönderme kilidi ve 5 hatalı deneme sınırı.
- **Görselden Benzer İlan Arama (`visual-search`):** Kamera/galeriden seçilen ürün fotoğrafı `kd-image-match` Edge Function ile RGB renk histogramı (%45) + 4×4 uzamsal parlaklık (%30) + 64-bit algısal aHash (%25) üzerinden `kd_items.image_signature` önbelleğiyle karşılaştırılır.
- **Güvenli Kampüs Teslim Noktaları:** Ev/yurt adresi alanı yoktur; teslimatlar *Kütüphane Önü*, *Fakülte Girişi*, *Yemekhane Girişi*, *Derslikler Koridoru* gibi ortak noktalarda yapılır.
- **Çift Taraflı Teslim Onayı & Anti-Gaming Güven Puanı:** Her öğrenci `100` güven puanıyla başlar. `kd_confirm_delivery` RPC'si `FOR UPDATE` satır kilidi, `kd_trust_events` denetim tablosu, aynı kullanıcı çifti (A ↔ B) için **30 gün bekleme süresi** ve kullanıcı başına **24 saatte en fazla 3 ödüllü teslim (+15 puan)** tavanıyla puan şişirmeyi engeller.
- **Çevrimdışı Taslak & Idempotent Senkron:** İnternet kesikken hazırlanan ilanlar yerel SQLite `drafts` tablosuna kararlı `client_draft_id` ile kaydedilir; bağlantı geldiğinde `isFlushingRef`/`publishingIdsRef` kilidi ve `uq_kd_items_owner_client_draft` kısıtıyla çift ilan oluşmadan buluta aktarılır.

---

## 2. Mimari Yapı

```
Mobil İstemci (Expo SDK 53 · React Native 0.79.6 · Expo Router 5)
 ├── app/auth.tsx             ──► Supabase Edge Function (kd-email-otp + Gmail SMTP + Vault)
 ├── app/(tabs)/index.tsx     ──► Keşfet Vitrini (Arama + Kategori/Tür/Teslim Noktası + 4:3 Kartlar)
 ├── app/gorsel-ara.tsx       ──► Görselden Benzer İlan Arama (kd-image-match + image_signature cache)
 ├── app/(tabs)/paylas.tsx    ──► Kamera/Galeri (Supabase Storage) + Idempotent Offline Taslak (expo-sqlite)
 ├── app/(tabs)/hareketler.tsx──► Gelen/Gönderilen Talepler, Sohbet & Anti-Gaming Teslim Onayı (RPC)
 ├── app/sohbet/[requestId].tsx─► Talep Bazlı Buluşma Sohbeti (kd_messages RLS + Expo Push)
 ├── app/(tabs)/profil.tsx    ──► Detaylı Profil, Bileşik Güven Rozeti, İlanlarım, KVKK Hesap Silme
 ├── app/bildirimler.tsx      ──► Canlı Talep/Teslimat Bildirimleri ve Tercihler
 └── app/yardim.tsx           ──► Kullanım Rehberi ve SSS Akordiyonu
```

---

## 3. Kurulum ve Çalıştırma

```bash
cd app
npm install --legacy-peer-deps
npm run typecheck
npm start
```

- **Android Emülatör / Cihaz:** `npm run android`
- **İmzalı Üretim AAB (`targetSdkVersion 36`, `NDK 27`, 16 KB hizalı):** `android/gradlew bundleRelease`

---

## 4. Dokümantasyon ve 6 Haftalık Raporlar

- [Hafta 1 Raporu](docs/hafta-1-rapor.md) · [PDF](docs/Hafta-1-Rapor.pdf)
- [Hafta 2 Raporu](docs/hafta-2-rapor.md) · [PDF](docs/Hafta-2-Rapor.pdf)
- [Hafta 3 Raporu](docs/hafta-3-rapor.md) · [PDF](docs/Hafta-3-Rapor.pdf)
- [Hafta 4 Raporu](docs/hafta-4-rapor.md) · [PDF](docs/Hafta-4-Rapor.pdf)
- [Hafta 6 Kapanış Raporu (Final Paketi & Savunma)](docs/hafta-6-rapor.md) · [PDF](docs/Hafta-6-Rapor.pdf)
- [AI Kullanım Günlüğü (38 Satır)](docs/ai-gunlugu.md)
- [Mimari Diyagram](docs/mimari-diyagram.md)
- [Shneiderman HCI Analizi](docs/hci-shneiderman.md)
- [Gizlilik Politikası](docs/gizlilik-politikasi.md)
