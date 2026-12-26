# AI günlüğü

Eski satırlar silinmez. Hedef: haftalık ≥6 satır; her satırda AI çıktısı → benim düzeltmem.

| Hafta | Aşama | AI'a verilen görev (özet) | AI çıktısı | Benim yaptığım | Neden? |
| --- | --- | --- | --- | --- | --- |
| 1 | Problem | Kampüs içi ihtiyaç fazlası için ürün tanımla | Açık şehir pazarı + kargo önerdi | `.edu.tr` kapalı ağ + kampüs teslim noktası | Güven ve ders kapsamı |
| 1 | Persona | 3 persona yaz | Sürekli GPS ve ev adresi varsaydı | Nokta listesi; adres yok; Zeynep/Can/Elif | Gizlilik |
| 1 | Şema | Veri modeli öner | Beğeni, hikâye, mesaj koleksiyonları | users / items / requests sade şema | MVP 6 hafta |
| 1 | Auth | E-posta + şifre Firebase | Tam SMTP akışı | Demo OTP `123456` + domain regex | Sürtünmesiz prototip |
| 1 | Kağıt | Gerçekçi UI çiz | Yüksek sadakat mock | Düşük sadakat wireframe + PDF | Hafta 1 kanıtı |
| 1 | Fikir | Sosyal skor / rozet | Liderlik tablosu | Güven sayacı (+5/−10), mağaza yok | Yardımı oyuna çevirmemek |
| 2 | Rakip | Sahibinden/Letgo analizi | “Klon yap” | Fark: .edu.tr + nokta + güven puanı | Tek cümlelik fark |
| 2 | Mimari | Firebase vs REST vs Room | Hepsini birden kur | Expo Router + expo-sqlite + demo OTP stub | Sürtünmesiz prototip |
| 2 | Wireframe | 10+ ekran / sohbet odası | Karmaşık navigasyon | 6 ekran + 4 sekme | Shneiderman bellek yükü |
| 2 | HCI | Genel mobil klişeler | Mor gradient / hap rozet | Kampüs yeşili + amber; 48dp | DESIGN-SYSTEM |
| 2 | Tipografi | Inter varsayılan | Inter önerdi | Source Sans 3 (ürün fontu) | Marka tutarlılığı |
| 2 | Mikro metin | Hata İngilizce | Teknik jargon | Türkçe, suçlamayan metin | Geri bildirim kuralı |
| 3 | Durum | Rezervasyon modeli | Çok adımlı escrow | available→reserved→completed; iptal→available | Anlaşılır durum makinesi |
| 3 | Güven | Sosyal skor / liderlik | Rozet mağazası | +5 tamamla, −10 sebepsiz iptal, start 100 | İtibar, oyun değil |
| 3 | Teslim | Tek taraf “teslim et” | Sahip tek onay | İki taraflı onay bayrakları | Anlaşmazlık azaltma |
| 3 | Room | Native Room şablonu | Android Room zorunlu | **expo-sqlite** drafts + items | Expo SDK 58 gerçeği |
| 3 | MVP kod | Taslağı çalışan Expo’ya çevir | 6 ekran + şema | typecheck geçti; rota adları düzeltildi | Sunum prototipi |
| 3 | Rota | Eksik tabs/onboarding | profil-kurulum + ekle | onboarding/paylas/hareketler/profil/item | Dosya = rota |
| 3 | Kısıt | Kamera + offline | Ağır sync / WorkManager | `pendingPublish` + `flushPendingDrafts` + image-picker | Kişisel kısıt prototipi |
| 3 | Play/EAS | Yerel signed APK | Manuel gradle | `eas.json` preview AAB + play notları | İç test yolu |
| 3 | Kanıt | Cihaz SS zorunlu | Emulator yok | Wireframe → `docs/kanit/` + board | Rapor görsel kanıtı |
| 3 | Figma | 6 ekran + Play | MCP Starter kota | Frame’ler hazır; reactions manuel `FIGMA.md` | Kota sınırı |
| 4 | Kısıt (OTP) | Gerçek `.edu.tr` e-posta doğrulama | İstemcide kod üretme önerdi | Sunucu tarafı Edge Function (`kd-email-otp`) + Gmail SMTP + Vault kuruldu | İstemcide üretilen OTP kolayca atlatılabilir |
| 4 | Güvenlik | OTP saklama tablosu | Kodu düz metin sakladı | HMAC-SHA256 hash + 5 dk süre + 5 deneme sınırı + RLS kapatma uygulandı | Veritabanı sızıntısında kodların okunmaması |
| 4 | Domain Regex | `.edu.tr` e-posta kontrolü | Gevşek regex ve Türkçe `toLocaleLowerCase('tr')` verdi | `/^[a-z0-9._%+-]+@([a-z0-9-]+\.)+edu\.tr$/i` ve ASCII normalize ile düzeltildi | Büyük `I` → `ı` dönüşümü ve `a@.edu.tr` açığını kapatmak |
| 4 | Auth UI | Tek ekranlı sabit `123456` | Demo ipucu metni bıraktı | `DEMO_OTP` kaldırıldı; 2 aşamalı ekran + 05:00 sayaç + 45 sn tekrar gönderme kilidi eklendi | Gerçek kullanıcı akışı ve spam koruması |
| 4 | Hata Yönetimi | Ağ kesintisinde OTP isteği | Yakalanmayan `fetch` hatası | `otpService.ts` içine `try/catch` ve Türkçe çevrimdışı uyarı kutusu eklendi | İnternet yokken uygulamanın çökmemesi |
| 4 | Offline & Hata | Keşfet ve Hareketler listesi | `useItems`/`useRequests` hataları sadece `console.error` ile yutuyordu | `error` state, çevrimdışı Türkçe uyarı şeridi ve **"Tekrar Dene"** butonu eklendi (`0b1c92b`) | Ağ kesilince boş beyaz ekran yerine kurtarma akışı sunmak |
| 4 | Rapor / Git | Haftalık commit kanıtları | Şablonda geçersiz örnek SHA bıraktı | Tüm raporlar gerçek GitHub depo SHA bağlantıları (`7071814`, `5789745`, `73fa492`, `0b1c92b`) ile sabitlendi | Doğrulanabilir gerçek sürüm geçmişi |
| 5 | Görsel Arama | Kamerayla benzer ilan bulma (`kd-image-match`) | Ağır harici Vision API önerdi | Supabase Edge Function içinde RGB histogram (%45) + 4×4 parlaklık (%30) + 64-bit aHash (%25) + `image_signature` önbelleği kuruldu (`3f26023`) | Harici ücretli API bağımlılığı olmadan hızlı ve önbellekli görsel eşleştirme |
| 5 | Güven Rozeti | Profil/kart güven göstergesi | Yalnızca tek sayı gösterdi | `.edu.tr` onay + güven puanı + tamamlanan teslim + açık şikayet sayısını birleştiren `CompositeTrustBadge` ve DB trigger'ları eklendi (`b500986`) | Kullanıcı güvenini çok boyutlu ve doğrulanabilir göstermek |
| 5 | Sohbet & Push | Talep bazlı iletişim ve bildirim | Herkese açık mesaj tablosu önerdi | Yalnızca talep taraflarına izin veren `kd_messages` RLS + Expo Push (`kd-push-notify`) + buluşma noktası bildirimi eklendi (`8ae578b`, `779c909`) | Gizlilik (BOLA/IDOR önleme) ve gerçek zamanlı buluşma akışı |
| 5 | KVKK & Reklam | Hesap silme ve AdMob entegrasyonu | Test kimliğiyle bıraktı ve eksik silme yazdı | `kd_delete_my_account` RPC ile tüm kullanıcı verisi + `auth.users` silme (`b759526`); gerçek Google AdMob banner kimlikleri tanımlandı (`49bf6dd`) | KVKK uyumu ve sürdürülebilir ücretsiz gelir modeli |
| 6 | Anti-Gaming | Tek kişiyle güven puanı şişirme koruması | Sadece istemcide uyarı koymayı önerdi | Sunucu tarafı `kd_confirm_delivery` RPC içine `FOR UPDATE` satır kilidi + `kd_trust_events` tablosu + aynı çift 30 gün bekleme + günlük 3 ödül tavanı yazıldı (`ef24f1d`) | İstemci atlatılamaz, gerçek veritabanı düzeyinde puan manipülasyonu koruması |
| 6 | Offline Senkron | Çevrimdışı taslak çakışma koruması | Basit `for` döngüsüyle paralel çağrıya açıktı | `kd_items.client_draft_id` kısmi `UNIQUE` indeksi + `isFlushingRef`/`publishingIdsRef` kilitleri + `23505` idempotent kurtarma eklendi (`ef24f1d`) | Ağ dalgalanması veya çökme sonrası çift (duplicate) ilan oluşumunu önlemek |
| 6 | UI / Görsel Oranı | Kart ve küçük resim bozulmaları | `aspectRatio: 4/3` ile `maxHeight` birlikte verdi, `CardSection` padding'ini unuttu | `maxHeight` kaldırıldı, küçük resimler tam `4:3` (`92×69`) yapıldı, `Card` `width: '100%'` + `CardSection` iç boşluğu eklendi (`202c1d7`) | Sağdaki beyaz boşluğu, kırpılan görselleri ve sağdan taşan profil kartlarını düzeltmek |
| 6 | Play 16 KB & API 36 | Üretim AAB 16 KB + targetSdk 36 hatası | Eski Expo SDK 52 + NDK 26'da flag denedi (hazır `.so`'lar 4 KB kaldı) | Expo SDK 53 (`react-native 0.79.6`) + NDK `27.1.12297006` + `targetSdkVersion 36` geçişi yapıldı; `llvm-readelf` ile 16/16 `.so` `0x4000` doğrulandı (`954f70b`) | Google Play Üretim 16 KB bellek sayfası ve API 36 zorunluluğunu karşılamak |
| 6 | AdMob `app-ads.txt` | AdMob mağaza doğrulama hatası | Kök dizin yerine repo alt klasörü önerdi | `55Meto55.github.io` GitHub Pages köküne `app-ads.txt` yayınlandı ve Play Console geliştirici web sitesi `https://55meto55.github.io` olarak güncellendi | AdMob IAB `app-ads.txt` doğrulamasını geçmek |
| 6 | Sybil Risk Motoru | Çoklu hesapla güven puanı şişirme | Sadece IP eşleşmesiyle kesin engel önerdi | Kampüs ortak Wi-Fi (eduroam) yanlış pozitifini önlemek için `kd_security_signals` (tuzlu SHA-256 IP + SecureStore cihaz sinyali + hızlı işlem + hesap yaşı) bileşik risk skoru (`>= 60` engel) yazıldı (`f08501f`) | Ortak ağdaki gerçek öğrencileri mağdur etmeden çoklu hesap puan aktarımını önlemek |
| 6 | Özel Görsel Arama | Arama fotoğraflarının herkese açık kalması | Public bucket URL üzerinden tarama yapıyordu | `kampusdevir-visual-private` (`public=false`) Storage bucket + klasör bazlı (`auth.uid()`) RLS + `kd-image-match` JWT sahiplik kontrolü ve imza sonrası anında dosya silme eklendi (`f08501f`) | Görsel arama fotoğraflarının üçüncü kişilerce görüntülenmesini ve SSRF riskini engellemek |
| 6 | SMTP Şifre Güvenliği | SMTP kimlik bilgilerinin yönetimi | Hata mesajında ham SMTP hatası döndürebiliyordu | `Deno.env` (`SMTP_USER`/`SMTP_PASS`) öncelikli okuma + `service_role` kilitli Vault yedeği + steril hata yanıtı uygulandı (`f08501f`) | Açık kaynakta sıfır şifre ve sıfır kesintili şifre rotasyonu sağlamak |
