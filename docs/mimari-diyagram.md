# Mimari Diyagram — KampüsDevir (Hibrit Bulut + Çevrimdışı Taslak)

```
┌───────────────────────────────────────────────────────────────────┐
│  SUNUM KATMANI — Expo SDK 52 + Expo Router (Stack + 4 Sekme)      │
│  Açılış · 2 Aşamalı .edu.tr OTP Giriş · Keşfet · İlan Detay      │
│  Yeni İlan Paylaş · Hareketler · Detaylı Profil · Bildirim · SSS  │
└───────────────────────────────┬───────────────────────────────────┘
                                │
┌───────────────────────────────▼───────────────────────────────────┐
│  DURUM & KANCA KATMANI (Hooks & AuthContext)                      │
│  AuthProvider · useItems · useRequests · useDrafts (NetInfo)      │
└───────────────┬───────────────────────────────┬───────────────────┘
                │                               │
┌───────────────▼───────────────┐   ┌───────────▼───────────────────┐
│  BULUT KATMANI (Supabase)     │   │  ÇEVRİMDIŞI KATMAN            │
│  • Edge Function: kd-email-otp│   │  • expo-sqlite (drafts tablo) │
│    (Gmail SMTP + Vault + HMAC)│   │  • Ağ yokken yerel taslak     │
│  • PostgreSQL (RLS Korumalı): │   │  • Ağ gelince buluta aktarım  │
│    kd_users, kd_items,        │   └───────────────────────────────┘
│    kd_requests, kd_email_otps │
│  • RPC: kd_accept_request,    │
│    kd_confirm_delivery        │
│  • Storage: kampusdevir-media │
└───────────────────────────────┘
```

## İlan ve Talep Durum Makinesi

```
available ──(sahip onaylar: kd_accept_request)──► reserved ──(çift onay: kd_confirm_delivery)──► completed
    ▲                                                 │
    └──────────(iptal: kd_cancel_request)─────────────┘
```

## Mimari Seçim Gerekçesi

1. **Gerçek Çok Kullanıcılı Kampüs Vitrini:** Öğrencilerin paylaştığı ilanların ve fotoğrafların diğer öğrenciler tarafından anlık görülebilmesi için **Supabase PostgreSQL + Storage** tercih edilmiştir.
2. **Gerçek `.edu.tr` Kısıtı:** İstemci tarafında sahte doğrulama yerine sunucu tarafında çalışan **`kd-email-otp` Edge Function + SMTP** ile yalnızca gerçek `.edu.tr` posta kutusu sahiplerine oturum açılır.
3. **Çevrimdışı Dayanıklılık:** Kampüs bodrum katları veya yurtlarda internet kesildiğinde kullanıcının yazdığı ilanın kaybolmaması için `expo-sqlite` üzerinde yerel taslak kuyruğu tutulur.
