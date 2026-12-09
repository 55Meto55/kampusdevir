# Haftalık Rapor – Hafta 4

| Alan | Değer | Alan | Değer |
| --- | --- | --- | --- |
| **Öğrenci** | Mertcan Pala | **No** | 231903029 |
| **Proje** | KampüsDevir (`com.mertcanpala.kampusdevir`) | **Tarih** | 09.12.2026 |
| **Güncel Sürüm** | `v1.0.4` (`versionCode 6`, `targetSdkVersion 36`) | **GitHub** | https://github.com/55Meto55/kampusdevir |

---

## 1. Bu hafta hedefim neydi?
Eğitmen tarafından atanan kişisel kısıt olan **gerçek `.edu.tr` e-posta doğrulama (SMTP OTP gönder + sunucuda doğrula + katı domain kontrolü)** özelliğini ve Çekirdek Özellik 2 akışlarını (detaylı profil, canlı bildirimler, yardım/SSS) tamamlamak; AI tarafından üretilen kodda en az 3 somut hatayı satır/fonksiyon düzeyinde tespit edip düzeltmek ve ağ kesintisi/hata yönetimi davranışını sağlamlaştırmak.

## 2. Ne tamamladım? (Kanıtlar ve Gerçek GitHub Commit Bağlantıları)
- **Gerçek `.edu.tr` SMTP OTP Kısıtı:** Sabit `123456` demo kodu tamamen kaldırıldı; `kd-email-otp` Supabase Edge Function + Gmail SMTP + Supabase Vault + HMAC-SHA256 hash + 5 dk geçerlilik + 45 sn cooldown + max 5 deneme koruması devreye alındı.
- **Çekirdek Özellik 2 & Ekran İyileştirmeleri:** İki aşamalı OTP giriş ekranı (`app/auth.tsx`), Keşfet arama/filtreleme, Paylaş ekranı SafeArea + buton düzeltmesi, Detaylı Profil (`department`, `class_year`, `preferred_pickup`, `bio`), Canlı Bildirimler (`app/bildirimler.tsx`) ve Yardım/SSS (`app/yardim.tsx`) eklendi.
- **Hata Yönetimi & Offline Davranış:** `useItems.ts`, `useRequests.ts`, `index.tsx` ve `hareketler.tsx` ekranlarına ağ kesintisinde çökmeden Türkçe uyarı gösteren şerit ve **"Tekrar Dene"** kurtarma akışı eklendi; çevrimdışı ilan taslakları `expo-sqlite` üzerinde korunuyor.
- **Görsel Kanıt Panosu:** `docs/kanit/hafta4-kanit-panosu.png`

| Commit SHA | Tarih | Açıklama | GitHub Bağlantısı |
| --- | --- | --- | --- |
| `7071814` | 06.12.2026 | Katı `.edu.tr` alan adı doğrulaması ve sabit `DEMO_OTP` kaldırımı | [commit/7071814](https://github.com/55Meto55/kampusdevir/commit/7071814) |
| `5789745` | 06.12.2026 | Gerçek `.edu.tr` SMTP OTP Edge Function (`kd-email-otp`) ve istemci servisi | [commit/5789745](https://github.com/55Meto55/kampusdevir/commit/5789745) |
| `73fa492` | 06.12.2026 | İki aşamalı gerçek `.edu.tr` OTP doğrulama ekranı ve 05:00 geri sayım | [commit/73fa492](https://github.com/55Meto55/kampusdevir/commit/73fa492) |
| `f6c2b25` | 06.12.2026 | Expo SDK 52, Supabase PostgreSQL/Storage istemcisi ve hibrit veri katmanı | [commit/f6c2b25](https://github.com/55Meto55/kampusdevir/commit/f6c2b25) |
| `d1dddd3` | 06.12.2026 | Keşfet arama/filtre, Paylaş kamera/taslak ve Hareketler çift taraflı teslim ekranları | [commit/d1dddd3](https://github.com/55Meto55/kampusdevir/commit/d1dddd3) |
| `a48bfbc` | 06.12.2026 | Detaylı profil düzenleme, canlı bildirimler ve SSS yardım ekranları | [commit/a48bfbc](https://github.com/55Meto55/kampusdevir/commit/a48bfbc) |
| `0b1c92b` | 09.12.2026 | Keşfet ve Hareketler ekranlarına ağ hatası uyarı şeridi ve Tekrar Dene kurtarma akışı | [commit/0b1c92b](https://github.com/55Meto55/kampusdevir/commit/0b1c92b) |

## 3. Bu haftanın zorunlu kanıtları (Rapor 4 Kontrol Listesi)
- [x] Çekirdek özellik 2 ve gerçek `.edu.tr` OTP kısıtı demosu (`docs/kanit/hafta4-kanit-panosu.png`)
- [x] "AI hataları" tablosu: 4 somut sorun (dosya/fonksiyon/neden/önce-sonra kod düzeltmesi)
- [x] Hata yönetimi ve offline davranış ekran görüntüleri ve kurtarma akışı (`0b1c92b`)
- [x] Güncel imzalı sürüm üretildi: `v1.0.4` (`versionCode 6`, `targetSdkVersion 36`, SHA-256 imzalı AAB)
- [x] Hafta içi commit bağlantıları (en az 3 → 7+ doğrulanabilir GitHub commit'i)
- [x] AI günlüğü: bu hafta 7 yeni satır eklendi (`docs/ai-gunlugu.md`)

## 4. AI'dan ne istedim, ne aldım, ben ne yaptım?
Bu hafta AI günlüğüne **7 yeni satır** eklendi (toplam 29 satır). AI’dan SMTP OTP iskeleti, domain regex’i ve liste ekranları alındı; ancak sabit demo kodu bırakması, zayıf regex kullanması, Android SafeArea/buton taşması üretmesi ve ağ hatalarını sessizce yutması nedeniyle tüm kritik noktalar elle düzeltildi ve test edildi.

## 5. AI'ın yanlış ya da zayıf çıktısı ve düzeltmem ("AI Hataları" Tablosu)

| # | Dosya & Fonksiyon | Bulunan Sorun (Önce) | Neden Sorun? | Düzeltme (Sonra) |
| --- | --- | --- | --- | --- |
| **1** | `app/lib/auth.tsx` → `login()` / `register()` | `if (token !== DEMO_OTP)` (`'123456'`) ile sabit metin karşılaştırması yapılıyordu. | Gerçek `.edu.tr` posta kutusuna sahip olmayan herkes başkasının okul adresiyle giriş yapabiliyordu. | Sabit kod silindi (`7071814`). `kd-email-otp` Edge Function ile kriptografik 6 haneli OTP + HMAC-SHA256 + 5 dk süre + tek kullanımlık tüketim eklendi (`5789745`). |
| **2** | `app/lib/utils.ts` → `validateEduTrEmail()` | `/^[^\s@]+@[^\s@]+\.edu\.tr$/` deseni ve `toLocaleLowerCase('tr')` kullanılmıştı. | `a@.edu.tr` gibi geçersiz alan adlarını kabul edebiliyor, büyük `I` harfini Türkçe `ı` yaparak ASCII e-postayı bozuyordu. | `/^[a-z0-9._%+-]+@([a-z0-9-]+\.)+edu\.tr$/i` katı regex’i + ASCII normalize + PostgreSQL `CHECK` kısıtı eklendi (`7071814`). |
| **3** | `app/app/(tabs)/paylas.tsx` → `ShareScreen` | `flexDirection: 'row'` içinde `<Button fullWidth>` (`width: '100%'`) kullanılmış ve Android'de etkisiz RN `SafeAreaView` bırakılmıştı. | Android 15/16 edge-to-edge'de üst başlık durum çubuğuna çarpıyor, alt butonlar sıkışıp boş görünüyordu. | `react-native-safe-area-context` (`SafeAreaProvider` + `SafeAreaView edges={['top']}`) ve tam genişlikli dikey buton yerleşimi uygulandı (`d1dddd3`). |
| **4** | `app/hooks/useItems.ts` & `useRequests.ts` → `loadItems()` / `loadRequests()` | `catch (e)` bloğu hatayı yalnızca `console.error(e)` ile yutuyor, `index.tsx` ve `hareketler.tsx` kullanıcıya uyarı göstermiyordu. | Ağ kesildiğinde kullanıcı boş ekran görüp uygulamanın donduğunu sanıyordu. | Ağ hataları Türkçe anlamlı mesaja çevrildi; Keşfet ve Hareketler ekranlarına kırmızı çevrimdışı uyarı şeridi ve **"Tekrar Dene"** butonu eklendi (`0b1c92b`). |

## 6. Engel ve çözümüm / çözemediğim nokta
- **Engel 1 (Supabase ücretsiz e-posta limiti):** Varsayılan Supabase mail sunucusu saatte 2-3 mail sınırına takıldığı için `.edu.tr` kodları ulaşmıyordu. **Çözüm:** Gmail Uygulama Şifresi Supabase Vault kasasına şifreli kaydedilip `kd-email-otp` Edge Function üzerinden `nodemailer` (SSL 465) ile anında gerçek gönderim sağlandı.
- **Engel 2 (Türkçe klasör yolu & CMake 250 karakter limiti):** `react-native-reanimated` release derlemesi uzun Türkçe yolda başarısız oldu. **Çözüm:** `subst K:` sanal sürücüsü ile temiz release derlemesi (`v1.0.4`, `versionCode 6`) alındı.

## 7. Gelecek hafta planım (Hafta 5)
1. En az 8 senaryoluk test planını gerçek Android cihazda çalıştırıp hata listesini ve düzeltmelerini belgelemek.
2. Play Console mağaza sayfası (ASO 10 anahtar kelime, 4 haftalık tanıtım planı, veri güvenliği formu) ve kapalı testçi geri bildirimlerini tamamlamak.
3. En az 3 testçiden alınan geri bildirimi uygulamaya yansıtıp yeni sürümü paylaşmak.

## 8. Hocadan beklentim / karar vermem gereken nokta
Gerçek `.edu.tr` SMTP OTP doğrulama kısıtı ve düzeltilen Git commit geçmişinin incelenmesi; Play Console inceleme ekibinin `.edu.tr` uzantılı test hesabı erişimi için ek bir yönerge gerekip gerekmediğinin netleştirilmesi.

## 9. Mağaza / pazarlama adımı
Google Play Console **Kapalı Test – Alpha** kanalında uygulama etkin olarak yayınlanmıştır (`v1.0.1` — *Belirli test kullanıcıları tarafından kullanılabilir*, kanıt: `docs/kanit/hafta4-play-kapali-test.png`). Ayrıca sürüm kodu artırılarak **`v1.0.4` (`versionCode 6`, `targetSdkVersion 36`)** imzalı `app-release.aab` (39.36 MB) ve demo `app-arm64-v8a-release.apk` (31.14 MB) üretildi; gizlilik politikası URL’si (`docs/gizlilik-politikasi.md`) güncel Supabase RLS ve gerçek SMTP OTP yapısına göre güncellendi.
