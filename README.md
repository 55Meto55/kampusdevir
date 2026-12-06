# KampüsDevir

> **Üniversite öğrencileri için `.edu.tr` e-posta doğrulamalı, kampüs içi güvenli eşya paylaşım ve takas uygulaması.**

| Bilgi | Değer |
|---|---|
| **Öğrenci** | Mertcan Pala (`231903029`) |
| **Ders** | Mobil Uygulama Geliştirme — Final Projesi (6 Hafta) |
| **Uygulama Paketi** | `com.mertcanpala.kampusdevir` (`versionCode 6`, `v1.0.4`, `targetSdkVersion 36`) |
| **GitHub Deposu** | https://github.com/55Meto55/kampusdevir |
| **İstemci Yığını** | Expo SDK 52 · React Native 0.76.9 · TypeScript · Expo Router (Stack + 4 Sekme) |
| **Bulut & Gerçek OTP** | Supabase PostgreSQL (RLS + RPC) · Supabase Storage · Edge Function (`kd-email-otp` Gmail SMTP + Vault) |
| **Çevrimdışı Katman** | `expo-sqlite` (`drafts` tablosu ile çevrimdışı ilan taslağı + ağ geldiğinde otomatik bulut yayını) |

---

## 1. Problem Tanımı ve Kişisel Kısıt

Dönem sonlarında ve mezuniyet dönemlerinde ders kitapları, spiralli ders notları, bilimsel hesap makineleri, çizim setleri ve laboratuvar önlükleri atıl kalırken; alt dönem öğrencileri yüksek ders materyali giderleriyle karşılaşmaktadır. Genel ikinci el uygulamalarında öğrenci kimliği doğrulaması yoktur ve ev adresi paylaşımı güvenlik riski doğurur.

**KampüsDevir**, yalnızca kurumsal **`.edu.tr`** öğrenci e-postasına gönderilen **gerçek 6 haneli tek kullanımlık doğrulama kodu (SMTP OTP)** ile giriş yapılabilen kapalı devre bir kampüs dayanışma ağıdır:

1. **Kişisel Kısıt — Gerçek `.edu.tr` E-Posta Doğrulama (`kd-email-otp`):**
   - Katı alan adı kontrolü (`/^[a-z0-9._%+-]+@([a-z0-9-]+\.)+edu\.tr$/i`) ile `.edu.tr` dışı tüm uzantılar (`gmail.com` vb.) istemci ve sunucuda reddedilir.
   - `supabase/functions/kd-email-otp` Edge Function kriptografik 6 haneli kod üretir, **HMAC-SHA256** özetiyle `kd_email_otps` tablosuna **5 dakika geçerlilik süresi**, **45 sn tekrar gönderme kilidi** ve **maksimum 5 deneme hakkı** ile yazar; gerçek SMTP üzerinden kurumsal öğrenci e-postasına anında iletir.
2. **Kampüs Ortak Teslim Noktaları:** Ev/yurt adresi alanı yoktur; teslimatlar *Kütüphane Önü*, *Fakülte Girişi*, *Yemekhane Girişi*, *Derslikler Koridoru*, *Otobüs Durağı* veya *Spor Salonu* noktalarında yapılır.
3. **Ücretsiz Hibe veya Eşya Takası:** Ticari satış ve ödeme bulunmaz.
4. **Çift Taraflı Teslim Onayı & Güven Puanı:** Başlangıç puanı `100`’dür. Hem ilan sahibi hem talep eden öğrenci teslimatı onayladığında (`kd_confirm_delivery` RPC) işlem tamamlanır ve güven puanı güncellenir.
5. **Kamera + Çevrimdışı Taslak:** `expo-image-picker` ile çekilen fotoğraflar Supabase Storage (`kampusdevir-media`) üzerine yüklenir; internet kesikken yazılan ilanlar yerel `expo-sqlite` taslaklarında saklanır.

---

## 2. Proje Klasör Yapısı

```
kampusdevir/
├── app/                              # Expo SDK 52 mobil uygulama kökü
│   ├── app/                          # Expo Router ekranları
│   │   ├── _layout.tsx               # Ana Stack yönlendiricisi
│   │   ├── index.tsx                 # Açılış ve oturum kontrolü
│   │   ├── auth.tsx                  # 2 aşamalı gerçek .edu.tr OTP doğrulama ekranı
│   │   ├── bildirimler.tsx           # Canlı talep/teslimat bildirim merkezi
│   │   ├── yardim.tsx                # Kullanım rehberi ve SSS akordiyonu
│   │   ├── item/[id].tsx             # İlan detay ve talep gönderme ekranı
│   │   └── (tabs)/                   # Alt gezinme çubuğu (4 sekme)
│   │       ├── index.tsx             # Keşfet vitrini (arama + tür/nokta filtreleri)
│   │       ├── paylas.tsx            # Yeni ilan paylaşma (kamera/galeri + offline taslak)
│   │       ├── hareketler.tsx        # Gelen/gönderilen talepler & çift taraflı teslim onayı
│   │       └── profil.tsx            # Detaylı öğrenci profili, taslaklar ve ayarlar
│   ├── components/                   # Özgün UI bileşen kütüphanesi (Button, Card, Input, Badge, FilterChips, ItemCard)
│   ├── hooks/                        # useItems, useRequests, useDrafts
│   ├── lib/                          # supabase.ts, cloudRepo.ts, auth.tsx, db.ts (offline sqlite)
│   ├── constants/                    # Renk paleti (#0d47a1) ve sabitler
│   └── types/                        # TypeScript veri modelleri
├── supabase/functions/kd-email-otp/  # Gerçek SMTP .edu.tr OTP Edge Function
├── design/                           # Tasarım sistemi ve prototipler
└── docs/                             # Haftalık raporlar (MD + PDF), AI günlüğü, gizlilik politikası
```

---

## 3. Hızlı Başlangıç ve Komutlar

```bash
git clone https://github.com/55Meto55/kampusdevir.git
cd kampusdevir/app
npm install
npm run typecheck
npm start
```

---

## 4. Haftalık Raporlar ve Doğrulanabilir Kanıtlar

- [Hafta 1 Raporu](docs/hafta-1-rapor.md) · [Hafta-1-Rapor.pdf](docs/Hafta-1-Rapor.pdf)
- [Hafta 2 Raporu](docs/hafta-2-rapor.md) · [Hafta-2-Rapor.pdf](docs/Hafta-2-Rapor.pdf)
- [Hafta 3 Raporu](docs/hafta-3-rapor.md) · [Hafta-3-Rapor.pdf](docs/Hafta-3-Rapor.pdf)
- [Hafta 4 Raporu — Gerçek `.edu.tr` OTP Kısıtı & AI Kod Sorgulama](docs/hafta-4-rapor.md) · [Hafta-4-Rapor.pdf](docs/Hafta-4-Rapor.pdf)
- [AI Kullanım Günlüğü](docs/ai-gunlugu.md)
- [Mimari Diyagram](docs/mimari-diyagram.md)
- [Gizlilik Politikası (Play Store URL)](docs/gizlilik-politikasi.md)
