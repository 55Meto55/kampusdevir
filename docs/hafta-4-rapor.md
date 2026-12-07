# Haftalık Rapor – Hafta 4 (Gerçek .edu.tr E-Posta OTP Kısıtı & AI Kod Sorgulama)

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Mertcan Pala | Numara | 231903029 |
| Proje | KampüsDevir | Tarih | 06.12.2026 |
| Ders | Mobil Uygulama Geliştirme | Paket | `com.mertcanpala.kampusdevir` |

## 1. Bu Hafta Hedefim Neydi?

Eğitmen tarafından atanan **Kişisel Kısıt** doğrultusunda uygulamadaki sahte `123456` demo OTP yapısını tamamen kaldırarak **gerçek `.edu.tr` e-posta doğrulama (SMTP üzerinden 6 haneli OTP gönder + sunucuda doğrula + katı `.edu.tr` domain kontrolü)** mekanizmasını canlıya almak; ayrıca AI tarafından üretilmiş ilk kimlik doğrulama kodundaki 3 kritik güvenlik/doğrulama hatasını tespit edip düzeltmek.

---

## 2. Kişisel Kısıtın Gerçekleştirilmesi: Gerçek `.edu.tr` OTP Mimarisi

Uygulamanın *"yalnızca `.edu.tr` doğrulamalı kapalı kampüs ağı"* iddiasını gerçeğe dönüştürmek için uçtan uca sunucu destekli OTP doğrulama hattı kurulmuştur:

```
Mobil İstemci (app/app/auth.tsx)
   │  1. POST /functions/v1/kd-email-otp { action: "send", email }
   ▼
Supabase Edge Function (supabase/functions/kd-email-otp/index.ts)
   ├─ Katı Regex Kontrolü: /^[a-z0-9._%+-]+@([a-z0-9-]+\.)+edu\.tr$/i (gmail vb. -> 400 Red)
   ├─ Hız Sınırı (Cooldown): 45 saniye içinde mükerrer gönderim engeli (429)
   ├─ Kriptografik Üretim: crypto.getRandomValues() ile 6 haneli tek kullanımlık kod
   ├─ Güvenli Saklama: HMAC-SHA256 hash + 5 dk son kullanma süresi -> kd_email_otps tablosu (RLS kapalı, yalnız service_role)
   └─ Gerçek Teslimat: Supabase Vault kasasındaki SMTP kimlik bilgileriyle kurumsal .edu.tr kutusuna anında gönderim
   │
   │  2. POST /functions/v1/kd-email-otp { action: "verify", email, otp }
   ▼
Doğrulama & Oturum
   └─ Maksimum 5 deneme kontrolü + süre kontrolü + HMAC eşleşmesi -> consumed_at işaretleme ve gerçek JWT oturumu
```

---

## 3. AI Kodunu Sorgulama: Bulunan 3 Sorun ve Önce/Sonra Düzeltmeleri

| # | Sorun Yeri | AI Çıktısındaki Sorun (Önce) | Neden Sorun? | Benim Düzeltmem (Sonra) |
| --- | --- | --- | --- | --- |
| **1** | `app/src/lib/eduAuth.ts` (`verifyDemoOtp`) | `export const DEMO_OTP = '123456';` ile istemci tarafında sabit metin karşılaştırması yapılıyordu. | Herhangi biri gerçek `.edu.tr` posta kutusuna sahip olmadan başkasının okul e-postasını yazıp `123456` girerek sahte hesap açabilirdi; kapalı ağ iddiasını boşa çıkarıyordu. | `DEMO_OTP` tamamen silindi (`7071814`). Kod üretimi ve doğrulaması sunucu tarafına (`kd-email-otp` Edge Function, HMAC-SHA256, 5 dk süre, tek kullanımlık tüketim) taşındı (`5789745`). |
| **2** | `app/src/lib/eduAuth.ts` (`isEduTrEmail`) | `/^[^\s@]+@[^\s@]+\.edu\.tr$/i` gevşek deseni kullanılmıştı ve `toLocaleLowerCase('tr')` büyük `I` harfini `ı` yaparak ASCII e-posta adresini bozabiliyordu. | `kullanici@.edu.tr` veya noktalama hatalı alan adlarını geçirebiliyor; Türkçe yerel küçültme (`İ/I`) e-posta eşleşmesini kırıyordu. | `/^[a-z0-9._%+-]+@([a-z0-9-]+\.)+edu\.tr$/i` katı deseni hem istemciye, hem Edge Function'a hem de PostgreSQL `CHECK` kısıtına eklendi; `toLocaleLowerCase('en-US')` ile standartlaştırıldı (`7071814`). |
| **3** | `app/app/auth.tsx` (`onSendCode` / `onVerify`) | Ağ kesintisinde veya art arda tıklamada bekleme süresi (rate-limit), kod geçerlilik sayacı ve hata kutusu yoktu. | İnternet yokken kullanıcı neden kod gelmediğini anlayamıyor, art arda basarak SMTP kotasını tüketebiliyordu. | `otpService.ts` içinde `try/catch` ile çevrimdışı Türkçe hata mesajı, `auth.tsx` içinde 05:00 geri sayım sayacı, 45 sn tekrar gönderme kilidi ve canlı domain doğrulama rozeti eklendi (`73fa492`). |

---

## 4. Artımlı ve Doğrulanabilir Git Commit Kanıtları

| Commit SHA | Tarih | Açıklama | GitHub Bağlantısı |
| --- | --- | --- | --- |
| `7071814` | 06.12.2026 | Katı `.edu.tr` alan adı doğrulaması ve sabit `DEMO_OTP` sabiti kaldırımı | [commit/7071814](https://github.com/55Meto55/kampusdevir/commit/7071814) |
| `5789745` | 06.12.2026 | Gerçek `.edu.tr` SMTP OTP Edge Function (`kd-email-otp`) ve istemci servisi | [commit/5789745](https://github.com/55Meto55/kampusdevir/commit/5789745) |
| `73fa492` | 06.12.2026 | İki aşamalı gerçek `.edu.tr` OTP doğrulama ekranı ve geri sayım sayacı | [commit/73fa492](https://github.com/55Meto55/kampusdevir/commit/73fa492) |
| `1f0c6c7` | 06.12.2026 | Profil/teslim noktası düzenleme kısayolu ve güvenlik kuralları rehberi | [commit/1f0c6c7](https://github.com/55Meto55/kampusdevir/commit/1f0c6c7) |
| `f6c2b25` | 06.12.2026 | Expo SDK 52, Supabase PostgreSQL/Storage istemcisi ve hibrit bulut/yerel veri katmanı | [commit/f6c2b25](https://github.com/55Meto55/kampusdevir/commit/f6c2b25) |
| `36f2667` | 06.12.2026 | Özgün KampüsDevir arayüz bileşen kütüphanesi (`Button`, `Card`, `Input`, `FilterChips`, `ItemCard`) | [commit/36f2667](https://github.com/55Meto55/kampusdevir/commit/36f2667) |
| `d1dddd3` | 06.12.2026 | Gerçek OTP giriş, Keşfet arama/filtre, Paylaş kamera/taslak ve Hareketler ekranları | [commit/d1dddd3](https://github.com/55Meto55/kampusdevir/commit/d1dddd3) |
| `a48bfbc` | 06.12.2026 | Detaylı profil düzenleme, canlı bildirimler (`bildirimler.tsx`) ve SSS yardım (`yardim.tsx`) ekranları | [commit/a48bfbc](https://github.com/55Meto55/kampusdevir/commit/a48bfbc) |
| `74df5dc` | 06.12.2026 | İlan detay ekranı (`item/[id].tsx`), paylaşan profil rozeti ve talep aksiyonu | [commit/74df5dc](https://github.com/55Meto55/kampusdevir/commit/74df5dc) |
| `eb569f4` | 06.12.2026 | README, mimari diyagram, gizlilik politikası ve Play listesinin güncel mimariye uyarlanması | [commit/eb569f4](https://github.com/55Meto55/kampusdevir/commit/eb569f4) |

---

## 5. Hata Yönetimi ve Offline Davranış

- **Ağ Kesintisinde Giriş:** `requestRealEduOtp` ve `verifyRealEduOtp` çağrıları `try/catch` ile sarmalanmıştır; internet kapalıyken uygulama çökmez, kırmızı bilgilendirme kutusunda *"İnternet bağlantısı kurulamadı. OTP göndermek için bağlantınızı kontrol edin."* mesajı gösterilir.
- **Ağ Kesintisinde İlan Paylaşımı:** `paylas.tsx` internet yokken ilanı `expo-sqlite` içinde `pending_publish = 1` taslağı olarak kaydeder; bağlantı geldiğinde `flushPendingDrafts` ile yayınlar.
- **Hatalı Domain / Kod Girişi:** `gmail.com` gibi uzantılar hem yazarken canlı rozetle hem de sunucu tarafında `400 Kısıt İhlali` ile reddedilir; 5 kez yanlış OTP girilirse kod otomatik iptal edilir.
