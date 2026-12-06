# KampüsDevir — Geliştirme ve Mimari Kuralları

Bu depo **Mobil Uygulama Geliştirme** dersi kapsamında geliştirilen **KampüsDevir** (`com.mertcanpala.kampusdevir`) projesini içerir.

## Klasör Yapısı

```
/
├── README.md
├── app/                          ← Expo SDK 52 mobil uygulama kökü
│   ├── app/                      ← Expo Router ekran rotaları
│   ├── components/               ← Yeniden kullanılabilir UI bileşenleri
│   ├── hooks/                    ← Bulut ve çevrimdışı veri kancaları
│   ├── lib/                      ← Supabase, CloudRepo, Auth ve Offline SQLite
│   ├── constants/                ← Renkler ve kampüs teslim noktaları
│   └── types/                    ← TypeScript arayüzleri
├── supabase/functions/           ← kd-email-otp Edge Function (gerçek SMTP OTP)
├── design/                       ← Tasarım sistemi ve prototipler
└── docs/                         ← Haftalık raporlar, AI günlüğü ve gizlilik politikası
```

## Temel İlkeler

- **Kimlik Doğrulama Kısıtı:** Yalnızca `.edu.tr` uzantılı üniversite e-postalarına gönderilen gerçek 6 haneli SMTP OTP (`kd-email-otp`) ile giriş yapılır; sabit/sahte demo kod kullanılmaz.
- **Veri Katmanı:** Canlı veriler Supabase PostgreSQL (RLS korumalı `kd_users`, `kd_items`, `kd_requests`, `kd_email_otps`) üzerinde, çevrimdışı taslaklar ise cihazda `expo-sqlite` üzerinde tutulur.
- **Güvenli Teslim:** Ev/yurt adresi alanı yoktur; yalnızca kampüs içi ortak teslim noktaları seçilebilir.
- **Sürüm Geçmişi:** Her özellik küçük, atomik commit'ler halinde gönderilir; AI kullanımı `docs/ai-gunlugu.md` tablosuna eklenir (eski satırlar silinmez).
