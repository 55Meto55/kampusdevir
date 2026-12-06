# Haftalık Rapor – Hafta 1

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Mertcan Pala | Numara | 231903029 |
| Proje | KampüsDevir | Tarih | 02.03.2026 |
| Ders | Mobil Uygulama Geliştirme | Paket | `com.mertcanpala.kampusdevir` |

## 1. Hedef

Problem tanımını, `.edu.tr` kapalı kampüs ağı kısıtını, veri modelini (users / items / requests), wireframe ve auth akışını sabitlemek — kodlamaya geçmeden önce “ne çözüyoruz?” sorusunu netleştirmek.

## 2. Problem ve hedef kullanıcı

Dönem sonu / taşınma / ders değişiminde ihtiyaç fazlası eşya ve kitaplar **çöpe gider veya WhatsApp/Facebook gruplarında kaybolur**. Açık pazar yerlerinde güven zayıf; ev adresi paylaşmak riskli; “kimde var, nerede teslim?” dağınık mesajlarda netleşmez.

**KampüsDevir** yalnız `.edu.tr` doğrulamalı öğrencilere açık bir **paylaşım ve takas** ağıdır. Teslim **kampüs ortak noktalarında** (kütüphane, yemekhane, fakülte girişi); ücretsiz veya takas; güven puanı ile itibar.

**Hedef kullanıcı:** aynı üniversite alan adındaki öğrenciler (kitap, laboratuvar malzemesi, yurt/taşınma eşyası).

## 3. Üç persona

| Persona | Rol | Uygulamayı nasıl kullanır |
| --- | --- | --- |
| Zeynep, 2. sınıf | Kitap arayan | Keşfet’te “Ücretsiz” + kitap filtresi; kütüphanede teslim talep eder |
| Can, mezun adayı | Eşya bırakan | Yurt eşyasını “Takas / Ücretsiz” ilan eder; yemekhane noktası seçer |
| Elif, laboratuvar | Kablo takas | HDMI kabloyu takas ilanı olarak koyar; rezervasyon + iki taraflı onay |

## 4. AI gerçek dışı varsayımlar

| AI varsayımı | Neden gerçek dışı | Düzeltme |
| --- | --- | --- |
| Herkese açık şehir pazarı (Sahibinden klonu) | Kampüs güveni ve spam | Yalnız `.edu.tr` + `university_domain` izolasyonu |
| Ev / yurt odası adresi zorunlu | Güvenlik ve rahatsızlık | Ev adresi yok; kampüs ortak nokta zorunlu |
| Anında para / kargo entegrasyonu | 6 hafta MVP dışı | Ücretsiz veya Takas; ödeme yok |
| Sürekli GPS takip | Pil + gizlilik | Nokta seçimi listeden; hassas konum yok |
| Güven skoru sosyal liderlik tablosu | Yardımı oyuna çevirir | Basit puan: başlangıç 100; +5 / −10 |

## 5. Fikir tablosu

| AI önerisi | Bizim değişiklik | Neden |
| --- | --- | --- |
| Genel ikinci el + beğeni + hikâye | Yalnız ihtiyaç fazlası ilan + talep | Problem israf / dağınık iletişim |
| Adres + kargo | Kampüs teslim noktaları | Kapalı ağ + yüz yüze güven |
| Zorunlu mesajlaşma odası | Talep → rezervasyon → teslim onayı | Durum makinesi yeterli |
| Firebase Auth e-posta şifre | Demo OTP (`.edu.tr` kontrolü lokal) | Sürtünmesiz ders prototipi |
| Puan / rozet mağazası | Güven puanı sayacı | İtibar; gamification yok |

## 6. Veri modeli özeti

### `users`

| Alan | Tip | Not |
| --- | --- | --- |
| `id` | TEXT PK | |
| `email` | TEXT | `*@*.edu.tr` |
| `displayName` | TEXT | |
| `university_domain` | TEXT | Kampüs izolasyonu |
| `trustScore` | INTEGER | Başlangıç **100** |
| `createdAt` | INTEGER | Epoch ms |

### `items`

| Alan | Tip | Not |
| --- | --- | --- |
| `id` | TEXT PK | |
| `ownerId` | TEXT | → users |
| `title` / `description` | TEXT | |
| `category` | TEXT | kitap, elektronik, mobilya… |
| `mode` | TEXT | `free` \| `swap` |
| `status` | TEXT | `available` \| `reserved` \| `completed` |
| `pickupPoint` | TEXT | kütüphane / yemekhane / fakülte |
| `createdAt` | INTEGER | |

### `requests`

| Alan | Tip | Not |
| --- | --- | --- |
| `id` | TEXT PK | |
| `itemId` | TEXT | → items |
| `requesterId` | TEXT | → users |
| `status` | TEXT | pending / accepted / cancelled / done |
| `ownerConfirmed` | INTEGER | 0/1 teslim |
| `requesterConfirmed` | INTEGER | 0/1 teslim |
| `createdAt` | INTEGER | |

**Auth akışı (Hafta 1):** Açılış → `.edu.tr` e-posta → demo OTP → oturum (`expo-sqlite` / meta) → Keşfet.

## 7. Kağıt / wireframe

Kağıt notları ve 6 ekran küçük mock’lar: [`design/prototype.html`](../design/prototype.html).  
Ekranlar: Açılış · `.edu.tr` giriş · Keşfet · İlan detay · Paylaşım ekle · Profil.

## 8. Doğrulanabilir Git Depo ve Commit Kanıtları

- **GitHub Deposu:** https://github.com/55Meto55/kampusdevir
- [`28dab09`](https://github.com/55Meto55/kampusdevir/commit/28dab09) — İlk depo kurulumu (`Initial commit`)
- [`a585838`](https://github.com/55Meto55/kampusdevir/commit/a585838) — Haftalık raporlar, problem/persona tanımı, kağıt çizim ve gizlilik paketi

## 9. Kanıt checklist

- [x] Problem cümlesi + hedef kullanıcı
- [x] 3 persona
- [x] AI gerçek dışı varsayımlar tablosu
- [x] Fikir tablosu (AI vs bizim)
- [x] Veri modeli: users / items / requests
- [x] Auth akışı (.edu.tr + demo OTP)
- [x] Wireframe → `design/prototype.html`
- [x] AI günlüğü satırları (`docs/ai-gunlugu.md`)

## 9. Gelecek hafta

≥6 ekran akışı, rakip tablosu, mimari (Expo Router + expo-sqlite), açılış + keşfet + paylaşım + profil — Hafta 2.
