# Mimari diyagram — KampüsDevir

```
┌──────────────────────────────────────────────┐
│  UI — Expo Router (Stack + Tabs)             │
│  Açılış · Auth(.edu.tr) · Keşfet · Detay     │
│  Paylaş · Profil · (Talep / Teslim onay)     │
│  theme · ui primitives · ItemCard            │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│  Hooks / Session                             │
│  bootstrap · demo OTP · university_domain    │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│  Repository                                  │
│  items · requests · trustScore güncellemesi  │
│  seed · filtre · rezervasyon · tamamla       │
└────────────┬───────────────────┬─────────────┘
             │                   │
     ┌───────▼────────┐   ┌──────▼───────────────┐
     │  expo-sqlite   │   │ Auth stub (opsiyonel)│
     │  users         │   │ Supabase/Firebase    │
     │  items         │   │ config yok → lokal   │
     │  requests      │   │ demo OTP             │
     │  meta/session  │   └──────────────────────┘
     └────────────────┘
```

## Durum (items)

```
available ──kabul──► reserved ──çift onay──► completed
    ▲                   │
    └──── iptal ────────┘
```

## Neden sqlite?

Öğrenci kılavuzunda “Room” geçse de Expo ekosisteminde Room yoktur; `expo-sqlite` yerel kalıcılık ve drafts/cache için aynı rolü görür. Uzak backend bağlanınca repository katmanı genişler; yapılandırma yokken uygulama **tamamen lokal demoda** çalışır.

Seçim gerekçesi: Hafta 2 raporundaki karşılaştırma tablosu.
