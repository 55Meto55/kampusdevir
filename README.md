# KampüsDevir

**Üniversite içi ihtiyaç fazlasını .edu.tr doğrulamalı kapalı kampüs ağında paylaşım ve takasa taşıyan Android odaklı mobil uygulama.**

Dönem sonu / taşınma / ders değişiminde kitap ve eşya WhatsApp veya Facebook gruplarında kaybolur; açık pazarlarda güven ve adres riski yüksektir. KampüsDevir ilanı **durumlu kart** olarak tutar, teslimi **kampüs ortak noktalarına** (kütüphane, yemekhane, fakülte) bağlar, **Ücretsiz veya Takas** sunar ve **güven puanı** ile itibarı görünür kılar. Ev adresi yoktur.

| Alan | Değer |
| --- | --- |
| Öğrenci | Mertcan Pala · **231903029** |
| Ders | Mobil Uygulama Geliştirme — Final (6 hafta) |
| Uygulama adı | KampüsDevir |
| Depo | https://github.com/55Meto55/kampusdevir |
| Figma | [MVP 6 ekran](https://www.figma.com/design/ptniqHQMDrtcz0LjDuH5Pg) |
| Paket | `com.mertcanpala.kampusdevir` |
| Platform | Android (öncelik) · Expo SDK 58 · Expo Go / emülatör |
| Dil | TypeScript · React Native · React 19 |
| Navigasyon | Expo Router (Stack + Tabs) |
| Yerel veri | `expo-sqlite` (Room karşılığı) |
| Auth | Gerçek `.edu.tr` SMTP OTP (`kd-email-otp` Edge Function + HMAC-SHA256) |
| Sürüm | `1.0.0` (ders prototipi) |
| Öğrenci no | **231903029** |
| Durum | MVP + Hafta 1–3 PDF/kanıt + EAS yolu · Figma frame’ler hazır |

---

## İçindekiler

1. [Özet](#özet)
2. [Problem ve değer önerisi](#problem-ve-değer-önerisi)
3. [Özellikler](#özellikler)
4. [Ekranlar ve kullanıcı akışı](#ekranlar-ve-kullanıcı-akışı)
5. [Teknoloji yığını](#teknoloji-yığını)
6. [Tasarım sistemi](#tasarım-sistemi)
7. [Hızlı başlangıç](#hızlı-başlangıç)
8. [Komutlar](#komutlar)
9. [Proje yapısı](#proje-yapısı)
10. [Mimari](#mimari)
11. [Veri modeli](#veri-modeli)
12. [Oturum ve .edu.tr](#oturum-ve-edutr)
13. [Talep, teslim ve güven](#talep-teslim-ve-güven)
14. [Test ve kalite](#test-ve-kalite)
15. [Dokümantasyon haritası](#dokümantasyon-haritası)
16. [Haftalık yol haritası](#haftalık-yol-haritası)
17. [Bilinen sınırlar](#bilinen-sınırlar)
18. [Gizlilik ve güvenlik](#gizlilik-ve-güvenlik)
19. [Akademik not / katkı](#akademik-not--katkı)
20. [Lisans](#lisans)

---

## Özet

KampüsDevir, **kampüs ölçeğinde ihtiyaç fazlası köprüsü**dür. Genel ikinci el pazarı veya açık sosyal ağ değildir; odak:

- `.edu.tr` ile **kapalı üniversite ağı**
- İlanı **Ücretsiz / Takas** + durum rozeti ile görünür kılmak  
- Teslimi **kampüs ortak noktasına** sabitlemek (ev adresi yok)  
- Talep → rezervasyon → **iki taraflı teslim onayı** → güven puanı  

Uygulama Expo ile yazılır; yerel kalıcılık `expo-sqlite`, navigasyon Expo Router, tipografi Source Sans 3, renkler kampüs yeşili + amber (WCAG AA hedefi).

---

## Problem ve değer önerisi

### Bugün ne oluyor?

| | WhatsApp / Facebook grup | Sahibinden / Letgo | KampüsDevir |
| --- | --- | --- | --- |
| Kimlik | Herkes | Herkes | `.edu.tr` |
| Durum | Yok | Satış odaklı | Müsait / Rezerve / Tamamlandı |
| Teslim | Dağınık mesaj | Adres / kargo | Kampüs noktası |
| Model | Duyuru | Para | Ücretsiz / Takas |
| İtibar | Yok / yorum | Satıcı puanı | Güven puanı (+5 / −10) |

### Tek cümlelik fark

Sahibinden klonu değil; **üniversite e-postası doğrulamalı, kampüste teslimli, ücretsiz veya takas** paylaşım ağı — güven puanı ile.

### Persona (özet)

Zeynep kitap arar → keşfet + kütüphane teslimi. Can mezun olurken eşya bırakır → yemekhane noktası. Elif lab kablosu takas eder → rezervasyon + çift onay.

Ayrıntı: [docs/hafta-1-rapor.md](docs/hafta-1-rapor.md).

---

## Özellikler

### Çekirdek

| Özellik | Açıklama |
| --- | --- |
| `.edu.tr` giriş | Katı domain kontrolü + gerçek 6 haneli e-posta OTP |
| Keşfet | Liste, filtre çipleri, durum rozetleri |
| Paylaşım | Ücretsiz / Takas; teslim noktası zorunlu |
| Talep / rezervasyon | available → reserved |
| İki taraflı teslim | Her iki onay → completed |
| Güven puanı | Start 100; tamamla +5; sebepsiz iptal −10 |
| Seed | İlk açılışta örnek ilanlar (demo) |

### Güven ve HCI

- Ev adresi **yok**  
- Free / swap renkleri **sabit**  
- Mikro metinler Türkçe, suçlamayan  
- Shneiderman / ISO 9241-110 eşlemesi  

Belgeler: [docs/hci-shneiderman.md](docs/hci-shneiderman.md) · [design/DESIGN-SYSTEM.md](design/DESIGN-SYSTEM.md) · [Figma MVP](https://www.figma.com/design/ptniqHQMDrtcz0LjDuH5Pg)

### Altyapı

- Expo Router sekmeleri (Keşfet · Paylaş · Profil)  
- `expo-sqlite`: `users`, `items`, `requests`, `meta`  
- Auth stub (config yoksa lokal demo)  
- Source Sans 3 + token tabanlı UI  

---

## Ekranlar ve kullanıcı akışı

| # | Ekran | Rota (hedef) | Ne işe yarar |
| --- | --- | --- | --- |
| 1 | Açılış | `app/index.tsx` | Marka, CTA |
| 2 | `.edu.tr` giriş | `auth` | Kurumsal e-posta + gerçek 6 haneli OTP |
| 3 | Keşfet | `(tabs)/index` | Liste, filtre, rozet |
| 4 | İlan detay | `item/[id]` | Talep CTA, nokta |
| 5 | Paylaş | `(tabs)/paylas` | Form, nokta zorunlu |
| 6 | Profil | `(tabs)/profil` | Güven puanı, özet |

Figma (6 ekran): [KampüsDevir — MVP](https://www.figma.com/design/ptniqHQMDrtcz0LjDuH5Pg) · notlar: [design/FIGMA.md](design/FIGMA.md)  
Wireframe yedek: [design/prototype.html](design/prototype.html)

### Akış diyagramı

```
Açılış
    │
    ▼
.edu.tr + demo OTP
    │
    ▼
┌──────── Tabs ────────┐
│ Keşfet ⇄ Paylaş ⇄ Profil │
└──────────┬───────────┘
           │ kart
           ▼
      İlan detay → Talep
           │
           ▼
   reserved → çift onay → completed
```

### Demo teslim noktaları

| id | Ad |
| --- | --- |
| `kutuphane` | Kütüphane |
| `yemekhane` | Yemekhane |
| `fakulte` | Fakülte girişi |

---

## Teknoloji yığını

| Katman | Seçim | Gerekçe |
| --- | --- | --- |
| Runtime | Expo SDK **58** | Ders Android odaklı; hızlı iterasyon |
| UI | React Native + TypeScript | Tip güvenliği |
| Routing | `expo-router` | Dosya tabanlı Stack/Tabs |
| Yerel DB | `expo-sqlite` | Room benzeri kalıcılık |
| Font | `@expo-google-fonts/source-sans-3` | Tasarım sistemi |
| Oturum | sqlite `meta` / AsyncStorage | Demo session |
| Uzak (opsiyonel) | Supabase/Firebase stub | Config yoksa kapalı |

Bağımlılık listesi: [`app/package.json`](app/package.json).

---

## Tasarım sistemi

Kaynaklar: **WCAG 2.2 AA** · **Material 3** (48dp) · **ISO 9241-110**.

### Renk teorisi

Kampüs yeşili (paylaşım / güven) + amber (takas).

| Rol | Token | Hex |
| --- | --- | --- |
| Canvas | `canvas` | `#E8F1EC` |
| Soft | `soft` | `#F3F7F4` |
| Ink / CTA | `ink` | `#1A2E26` |
| Ücretsiz | `free` | `#2F6F5E` |
| Takas | `swap` | `#B86B2B` |
| Rezerve / muted | `reserved` | `#5C6D64` |
| Danger | `danger` | `#A33B2B` |

Belge: [`design/DESIGN-SYSTEM.md`](design/DESIGN-SYSTEM.md)

### Tipografi ve hareket

- **Source Sans 3** 400 / 600 / 700  
- Ölçek: display 28 · title 22 · headline 17 · body 15 · label 12 · caption 13  
- Dokunma hedefi ≥ **48dp**  
- Geçişler: fade (splash/tabs) · `slide_from_right` (detay)  

### Liste kartları

Keşfet kartlarında sol **mod/durum şeridi** (free / swap / reserved) kullanılır. Açılış yüzeyi kartsız kalır.

---

## Hızlı başlangıç

### Gereksinimler

- **Node.js 20+** (önerilen LTS)  
- npm 10+  
- Git  
- **Expo Go** veya Android Studio emülatör  

### Kurulum

```bash
git clone https://github.com/55Meto55/kampusdevir.git
cd kampusdevir/app
npm install
npm start
```

1. QR kodu Expo Go ile okutun **veya** terminalde `a` ile Android’e bağlayın.  
2. Gerçek `.edu.tr` üniversite e-postanızı girin ve gelen kutunuza düşen 6 haneli tek kullanımlık OTP kodu ile doğrulayın.  
3. Örnek ilanlar sqlite’a seed edilir; Keşfet’te görünür.

### Monorepo notu

Çalıştırılacak kök **`app/`** dizinidir. Depo kökünde belgeler, `design/` ve `docs/` vardır.

---

## Komutlar

`app/` içinde:

| Komut | Açıklama |
| --- | --- |
| `npm start` | Expo geliştirme sunucusu (Metro) |
| `npm run android` | Android önizleme |
| `npm run ios` | iOS (macOS + Xcode) |
| `npm run web` | Web önizleme |
| `npm run typecheck` | `tsc --noEmit` |

---

## Proje yapısı

```
Mertcan-pala-mobil/
├── README.md                 ← bu dosya
├── AGENTS.md
├── app/                      ← Expo uygulaması (çalıştırılacak kök)
│   ├── app/                  ← Expo Router (dosya = rota)
│   ├── src/                  ← components, hooks, lib, repository, theme, types
│   ├── assets/
│   ├── app.json
│   └── package.json
├── design/
│   ├── DESIGN-SYSTEM.md
│   └── prototype.html
├── docs/
│   ├── hafta-1|2|3-rapor.md
│   ├── ai-gunlugu.md
│   ├── hci-shneiderman.md
│   ├── ajan-tartisma*.md
│   ├── mimari-diyagram.md
│   └── kanit/
└── secrets/                  ← keystore (Git’e girmez)
```

---

## Mimari

```
┌──────────────────────────────────────────────┐
│  UI — Expo Router (Stack + Tabs)             │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│  Hooks — bootstrap · session · demo OTP      │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│  Repository — items · requests · trust       │
└────────────┬───────────────────┬─────────────┘
             │                   │
     ┌───────▼────────┐   ┌──────▼───────────────┐
     │  expo-sqlite   │   │ Auth stub (opsiyonel)│
     │  users/items/  │   │ config = null → lokal│
     │  requests/meta │   └──────────────────────┘
     └────────────────┘
```

**Neden sqlite?** Kılavuzdaki Room rolü Expo’da `expo-sqlite` ile karşılanır. Ayrıntı: [docs/mimari-diyagram.md](docs/mimari-diyagram.md).

---

## Veri modeli

### `users`

| Alan | Tip | Not |
| --- | --- | --- |
| `id` | TEXT PK | |
| `email` | TEXT | `*@*.edu.tr` |
| `displayName` | TEXT | |
| `university_domain` | TEXT | Kampüs izolasyonu |
| `trustScore` | INTEGER | Başlangıç 100 |
| `createdAt` | INTEGER | |

### `items`

| Alan | Tip | Not |
| --- | --- | --- |
| `id` | TEXT PK | |
| `ownerId` | TEXT | |
| `title` / `description` | TEXT | |
| `category` | TEXT | |
| `mode` | TEXT | `free` \| `swap` |
| `status` | TEXT | `available` \| `reserved` \| `completed` |
| `pickupPoint` | TEXT | kütüphane / yemekhane / fakülte |
| `createdAt` | INTEGER | |

### `requests`

| Alan | Tip | Not |
| --- | --- | --- |
| `id` | TEXT PK | |
| `itemId` / `requesterId` | TEXT | |
| `status` | TEXT | pending / accepted / cancelled / done |
| `ownerConfirmed` | INTEGER | 0/1 |
| `requesterConfirmed` | INTEGER | 0/1 |
| `createdAt` | INTEGER | |

---

## Oturum ve .edu.tr

1. Bootstrap sqlite açar; oturum yoksa auth’a yönlendirir.  
2. E-posta `.edu.tr` değilse reddedilir.  
3. Demo OTP doğrulanınca `university_domain` + `trustScore=100` yazılır.  
4. Config’li uzak auth yoksa tamamen lokal demo.

---

## Talep, teslim ve güven

```
available ──kabul──► reserved ──çift onay──► completed (+5 / +5)
    ▲                   │
    └──── iptal (−10) ──┘
```

Ayrıntı: [docs/hafta-3-rapor.md](docs/hafta-3-rapor.md) · [docs/ajan-tartisma-hafta3.md](docs/ajan-tartisma-hafta3.md).

---

## Test ve kalite

| Kontrol | Nasıl |
| --- | --- |
| Tip güvenliği | `cd app && npm run typecheck` |
| Manuel smoke | Açılış → OTP → keşfet → paylaş → talep → onay |
| Domain | `gmail.com` reddi |
| Nokta | Teslim seçmeden yayın engeli |
| Güven | Tamamla +5, iptal −10 |
| Erişilebilirlik | 48dp, label/role, rozet metni |

---

## Dokümantasyon haritası

| Belge | İçerik |
| --- | --- |
| [docs/hafta-1-rapor.md](docs/hafta-1-rapor.md) | Problem, persona, şema, wireframe, auth |
| [docs/hafta-2-rapor.md](docs/hafta-2-rapor.md) | Ekran akışı, rakip, mimari, HCI |
| [docs/hafta-3-rapor.md](docs/hafta-3-rapor.md) | Talep, teslim, güven, engel/çözüm |
| [docs/ai-gunlugu.md](docs/ai-gunlugu.md) | AI günlük tablosu (eski satırlar silinmez) |
| [docs/hci-shneiderman.md](docs/hci-shneiderman.md) | Shneiderman 8 kural eşlemesi |
| [docs/ajan-tartisma.md](docs/ajan-tartisma.md) · [hafta3](docs/ajan-tartisma-hafta3.md) | Ajan uzlaşı |
| [docs/mimari-diyagram.md](docs/mimari-diyagram.md) | ASCII mimari |
| [design/DESIGN-SYSTEM.md](design/DESIGN-SYSTEM.md) | Renk, tipografi, a11y |
| [docs/Hafta-1-Rapor.pdf](docs/Hafta-1-Rapor.pdf) · [H2](docs/Hafta-2-Rapor.pdf) · [H3](docs/Hafta-3-Rapor.pdf) | Haftalık PDF raporlar |
| [docs/kanit/](docs/kanit/) | Hafta 3 kanıt PNG / board / demo |
| [docs/play-eas-notlari.md](docs/play-eas-notlari.md) · [play-console-checklist.md](docs/play-console-checklist.md) | EAS AAB + Play iç test |
| [docs/gizlilik-politikasi.md](docs/gizlilik-politikasi.md) | Gizlilik politikası |
| [docs/kagit-cizim.md](docs/kagit-cizim.md) · [acilis-ekrani.png](docs/acilis-ekrani.png) | Kağıt / açılış kanıtı |
| [design/FIGMA.md](design/FIGMA.md) · [Figma dosyası](https://www.figma.com/design/ptniqHQMDrtcz0LjDuH5Pg) | 6 MVP ekran + prototip adımları |
| [design/prototype.html](design/prototype.html) · [figma-screens/](design/figma-screens/) · [ekran-akisi.png](design/ekran-akisi.png) | Wireframe / Figma yedek |
| [docs/Final_Projesi_Ogrenci_Kilavuzu.pdf](docs/Final_Projesi_Ogrenci_Kilavuzu.pdf) | Ders öğrenci kılavuzu |

---

## Haftalık yol haritası

| Hafta | Hedef | Durum |
| --- | --- | --- |
| 1 | Problem, persona, şema, wireframe, .edu.tr | Tamam (MD+PDF) |
| 2 | HCI, mimari, keşfet/paylaş/profil | Tamam (MD+PDF+kod) |
| 3 | Talep, rezervasyon, çift onay, güven + kısıt | Tamam (kod+kanıt+EAS yolu) |
| 4 | Gerçek `.edu.tr` SMTP OTP kısıtı + AI kod sorgulama | Tamam (`docs/hafta-4-rapor.md`) |
| 5 | Test planı, mağaza sayfası, ASO | Planlı |
| 6 | Kod donması, final paket, savunma | Planlı |

---

## Bilinen sınırlar

- OTP gönderimi için aktif internet bağlantısı gerekir (Gmail SMTP + Supabase Edge Function `kd-email-otp`); ilan taslakları çevrimdışı kaydedilebilir.  
- Uzak backend bağlı değil; lokal sqlite (+ offline draft).  
- Mesajlaşma çekirdek özellik değil (durum makinesi yeterli).  
- Figma frame’ler hazır; Play reactions MCP kota nedeniyle elle bağlanır (`design/FIGMA.md`).  
- Play AAB için `eas login` gerekir.  
- iOS yapılandırılabilir; ders odağı Android.

---

## Gizlilik ve güvenlik

- Ev adresi ve zorunlu telefon **yok**.  
- Yalnız `.edu.tr` domain.  
- Kampüs izolasyonu `university_domain`.  
- Commit’e `.env`, keystore, API anahtarı **konmaz**.

---

## Akademik not / katkı

Bu depo **Mobil Uygulama Geliştirme** ders projesidir.

- AI kullanımı serbesttir; her kullanım [AI günlüğüne](docs/ai-gunlugu.md) yazılır (eski satırlar silinmez).  
- Anlamadığınız kod teslim edilmez.  
- Haftalık anlamlı commit beklenir.  
- Cursor / ajan `Co-authored-by` imzası commit mesajına eklenmez.

---

## Lisans

Ders projesi — eğitim amaçlı. Ticari lisans tanımlanmamıştır.

---

**KampüsDevir** · İhtiyaç fazlası kampüste kalsın.  
Mertcan Pala · 231903029 · 2026
