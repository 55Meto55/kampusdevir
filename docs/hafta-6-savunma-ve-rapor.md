# KampüsDevir — Hafta 6 (H6) Rapor ve Savunma Hazırlık Notları

> **Depo:** https://github.com/55Meto55/kampusdevir  
> **Uygulama Paketi:** `com.mertcanpala.kampusdevir`

---

## 1. Doğrulanabilir Gerçek GitHub Commit SHA ve Bağlantıları

Aşağıdaki tablo doğrudan `55Meto55/kampusdevir` (`master`) deposundaki gerçek commit hash'lerinden alınmıştır:

| Commit SHA | Tarih | Gerçek Commit Mesajı | Doğrudan GitHub Bağlantısı |
|---|---|---|---|
| `ef24f1d` | 20.12.2026 | `feat(h6-hardening): guven puani anti-gaming ve idempotent offline taslak senkronizasyonu (v1.0.9)` | https://github.com/55Meto55/kampusdevir/commit/ef24f1d |
| `49bf6dd` | 12.12.2026 | `chore(admob): gercek Google AdMob Uygulama ve Banner kimlikleri tanimlandi (v1.0.8)` | https://github.com/55Meto55/kampusdevir/commit/49bf6dd |
| `2b20912` | 12.12.2026 | `feat(ads-branding): Pala Studiyo markasi ve Google AdMob banner reklam entegrasyonu (v1.0.7)` | https://github.com/55Meto55/kampusdevir/commit/2b20912 |
| `b500986` | 11.12.2026 | `feat(trust-badge): .edu.tr onay + teslim sayisi + sikayet durumu bilesik guven rozeti (v1.0.6)` | https://github.com/55Meto55/kampusdevir/commit/b500986 |
| `3f26023` | 11.12.2026 | `feat(visual-search): kamera ve Supabase Storage ile gorselden benzer ilan arama` | https://github.com/55Meto55/kampusdevir/commit/3f26023 |
| `779c909` | 11.12.2026 | `feat(push-chat): talep kabul/red, teslim onayi ve teslim noktasi push bildirimleri` | https://github.com/55Meto55/kampusdevir/commit/779c909 |
| `b759526` | 10.12.2026 | `feat(ux-kvkk): kategoriler, ilan duzenleme, sikayet ve KVKK hesap silme (v1.0.5)` | https://github.com/55Meto55/kampusdevir/commit/b759526 |
| `8ae578b` | 10.12.2026 | `feat(chat-push): talep bazli bulusma sohbeti ve Expo Push bildirim entegrasyonu` | https://github.com/55Meto55/kampusdevir/commit/8ae578b |
| `c10add4` | 10.12.2026 | `feat(backend): push notification edge function ve v1.0.5 veritabani gocu` | https://github.com/55Meto55/kampusdevir/commit/c10add4 |
| `0b1c92b` | 09.12.2026 | `feat(error-handling): Kesfet ve Hareketler ekranlarina ag hatasi uyarisi ve Tekrar Dene kurtarma akisi ekle` | https://github.com/55Meto55/kampusdevir/commit/0b1c92b |
| `74df5dc` | 06.12.2026 | `feat(item-detail): ilan detay, paylasan profil rozeti ve talep aksiyon ekrani` | https://github.com/55Meto55/kampusdevir/commit/74df5dc |

---

## 2. Gerçek Android Cihaz Modeli Kanıtı (Eklenecek SS)

- **Yapılacak:** Test yapılan gerçek Android cihazda **Ayarlar → Telefon Hakkında (About Phone)** ekranının (cihaz modeli, Android sürümü ve tarih/saat görünür şekilde) ekran görüntüsünü alıp `docs/kanit/h6-gercek-cihaz-modeli.png` olarak kaydedin ve H6 raporuna ekleyin.
- Ek olarak uygulama içi çalışan ekran görüntüsünü (ör. `gorsel-ara.tsx` veya `Keşfet`) aynı cihazda çekip yan yana koyun.

---

## 3. Sunumda Öne Çıkarılacak Özellik: Görselden Benzer İlan Arama (`visual-search`)

- **Commit:** [`3f26023`](https://github.com/55Meto55/kampusdevir/commit/3f26023)
- **İstemci:** `app/gorsel-ara.tsx` + `lib/cloudRepo.ts` (`cloudVisualSearchRepo.findSimilarByImage`)
- **Sunucu (Edge Function):** `supabase/functions/kd-image-match/index.ts`
- **Nasıl Çalışır (Savunma Özeti):**
  1. Öğrenci aradığı kitabın/ekipmanın fotoğrafını kamerayla çeker veya galeriden seçer.
  2. Fotoğraf Supabase Storage (`visual-search`) üzerine yüklenir ve JWT doğrulamalı `kd-image-match` Edge Function'ına gönderilir.
  3. Sunucu, üç bileşenli algısal görsel imza (`ImageSignature`) çıkarır:
     - **%45 RGB Renk Histogramı** (24 bin, L2 normalize, kosinüs benzerliği)
     - **%30 4×4 Uzamsal Parlaklık Izgarası** (kosinüs benzerliği)
     - **%25 64-bit Ortalama Algısal Hash (`aHash`)** (Hamming eşleşme oranı)
  4. İlanların hesaplanan imzaları `kd_items.image_signature` (JSONB) sütununda önbelleklenir; sonraki aramalarda görsel tekrar indirilmeden milisaniyeler içinde benzerlik yüzdesi (`%`) ve eşleşme nedeni döndürülür.

---

## 4. Teknik Savunma 1: Offline Senkron Çakışması (Offline Sync Conflict)

**Soru:** *“İnternet kesikken kaydedilen taslaklar bağlantı geldiğinde senkronize olurken ağ dalgalanırsa, uygulama kapanırsa veya aynı taslak iki kez tetiklenirse çift (duplicate) ilan oluşmasını nasıl engelliyorsunuz?”*

**Uygulanan Mimari Çözüm (Kod + Veritabanı):**
1. **İstemci Eşzamanlılık Kilidi (`hooks/useDrafts.ts`):**
   - `isFlushingRef` (genel kuyruk kilidi) ve `publishingIdsRef` (taslak bazlı `Set<number>` kilidi) sayesinde NetInfo bağlantısı art arda tetiklense bile aynı taslak paralel olarak iki kez gönderilmez.
2. **Kararlı Idempotency Anahtarı (`lib/db.ts` + `types/index.ts`):**
   - Her yerel SQLite taslağına oluşturulduğu anda benzersiz bir `client_draft_id` atanır (`draft_<userId>_<timestamp>_<rand>`). Eski cihaz veritabanları için `PRAGMA table_info(drafts)` ile güvenli şema göçü uygulanır.
3. **Veritabanı Tekillik Kısıtı (`supabase/migrations/20261219_antigaming_offline_idempotency.sql`):**
   - `kd_items` tablosunda `uq_kd_items_owner_client_draft` (`UNIQUE (owner_id, client_draft_id) WHERE client_draft_id IS NOT NULL`) kısmi benzersiz indeksi tanımlıdır.
4. **Hata Sonrası Güvenli Toparlanma (`lib/cloudRepo.ts`):**
   - Buluta `INSERT` başarılı olup yerel `draftsRepo.delete()` çalışmadan uygulama kapansa bile, bir sonraki açılışta aynı `client_draft_id` ile gelen istek Postgres'te `23505` döner; istemci bunu hata olarak değil **idempotent başarı** olarak yorumlar, mevcut `item_id`'yi döndürür ve yerel taslağı temizler. Böylece **en fazla bir kez (at-most-once)** yayınlama garantilenir.

---

## 5. Teknik Savunma 2: Güven Puanı Anti-Gaming (Tek Kişiyle Puan Şişirme)

**Soru:** *“İki arkadaş (A ve B) birbirine sürekli sahte ilan açıp teslim onaylayarak güven puanını (+5) sınırsız şişirebilir mi?”*

**Uygulanan Mimari Çözüm (Canlı Supabase RPC + Denetim Tablosu):**
1. **Sunucu Tarafı Atomik RPC & Satır Kilidi (`public.kd_confirm_delivery`):**
   - Tüm puan hesaplaması istemcide değil, `SECURITY DEFINER` Postgres RPC içinde `SELECT ... FOR UPDATE OF r` satır kilidiyle yapılır; eşzamanlı çift tıklama ile iki kez puan yazılması engellenir.
   - `owner_id = requester_id` kontrolü ile kendi ilanını onaylama (self-dealing) reddedilir.
2. **Çift Bazlı Bekleme Süresi — Pair Cooldown (30 Gün):**
   - `pair_key = LEAST(owner_id, requester_id) || ':' || GREATEST(owner_id, requester_id)` ile A→B ve B→A işlemleri **tek çift** olarak normalize edilir.
   - `kd_trust_events` tablosunda aynı `pair_key` son **30 gün** içinde `delivery_completed` (+5) ödülü aldıysa teslimat yine tamamlanır, fakat **ek `+5` puan verilmez** ve denetim amaçlı `delivery_pair_cap` (`delta = 0`) kaydı düşülür.
3. **Günlük Puan Tavanı — Velocity Cap (24 Saatte En Fazla 3 Ödül / +15 Puan):**
   - Bir kullanıcı farklı hesaplarla bile günde en fazla **3 teslimattan** `+5` puan kazanabilir; 4. ve sonraki teslimatlar `delivery_daily_cap` (`delta = 0`) olarak kaydedilir.
4. **Denetim İzi & RLS (`public.kd_trust_events`):**
   - Tüm puan hareketleri ve tavan engelleri `kd_trust_events` tablosunda saklanır; RLS ile yalnızca ilgili kullanıcı kendi kayıtlarını okuyabilir (`SELECT`), istemci doğrudan `INSERT/UPDATE/DELETE` yapamaz.
5. **Mevcut İlan Spam Koruması:**
   - `trg_kd_guard_item_spam` tetikleyicisi bir öğrencinin aynı anda en fazla **15 aktif ilan** açmasına izin verir.
