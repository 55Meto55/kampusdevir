# Mimari Diyagram — KampüsDevir (Son Hali · v1.1.1)

```
┌───────────────────────────────────────────────────────────────────────────────┐
│  SUNUM KATMANI — Expo SDK 53 · React Native 0.79.6 · Expo Router 5 (5 Sekme)  │
│  • Sekmeler: Keşfet (Kategori & Filtrele/Sırala) · Paylaş · Mesajlar          │
│              Hareketler (Çift Onay) · Profil (Bileşik Güven Rozeti & KVKK)    │
│  • Ekranlar: 2 Aşamalı .edu.tr OTP Giriş · İlan Detay/Düzenle · Sohbet        │
│              Görselden Benzer İlan Ara (gorsel-ara) · Bildirimler · SSS       │
│  • Gelir & Marka: Google AdMob (Adaptive Banner + app-ads.txt) · Pala Stüdyo  │
└───────────────────────────────────────┬───────────────────────────────────────┘
                                        │
┌───────────────────────────────────────▼───────────────────────────────────────┐
│  DURUM, SERVİS & BİLDİRİM KATMANI (Hooks · Context · Realtime)                │
│  • AuthProvider (SecureStore cihaz sinyali + OTP oturum yönetimi)             │
│  • useItems · useRequests · useDrafts (isFlushingRef + publishingIdsRef kilit)│
│  • Supabase Realtime (kd_messages & kd_requests -> Anlık Android Bildirimi)   │
└───────────────────┬───────────────────────────────────────────┬───────────────┘
                    │                                           │
┌───────────────────▼───────────────────────┐   ┌───────────────▼───────────────┐
│  BULUT KATMANI (Supabase)                 │   │  ÇEVRİMDIŞI KATMAN (SQLite)   │
│  • Edge Functions (Deno):                 │   │  • expo-sqlite (drafts tablo) │
│    - kd-email-otp (SMTP + Env/Vault+HMAC) │   │  • Kararlı client_draft_id    │
│    - kd-image-match (RGB+4x4+aHash imza)  │   │  • Ağ yokken yerel kayıt      │
│    - kd-push-notify (Expo Push yüksek ön.)│   │  • Ağ gelince 23505 korumalı  │
│  • PostgreSQL (RLS + Atomik RPC):         │   │    idempotent (at-most-once)  │
│    - kd_users, kd_items (client_draft_id) │   │    otomatik bulut aktarımı    │
│    - kd_requests, kd_messages, kd_reports │   └───────────────────────────────┘
│    - kd_trust_events, kd_security_signals │
│    - RPC: kd_accept_request,              │
│      kd_confirm_delivery (FOR UPDATE +    │
│      30g çift + 3/gün + Sybil risk>=60),  │
│      kd_cancel_request, kd_delete_my_acc. │
│  • Storage:                               │
│    - kampusdevir-media (ilan/avatar)      │
│    - kampusdevir-visual-private           │
│      (public=false, auth.uid() RLS + sil) │
└───────────────────────────────────────────┘
```

## İlan, Talep ve Güven Puanı Durum Makinesi

```
available ──(sahip onaylar: kd_accept_request)──► reserved ──(çift onay: kd_confirm_delivery)──► completed
    ▲                                                 │                                              │
    └────(iptal: kd_cancel_request, -10 puan)─────────┘            ┌─────────────────────────────────┘
                                                                   ▼
                                          Sybil Risk (<60) + 30 Gün Çift Kuralı + Günlük <=3 Tavan
                                          Uygun ise: her iki tarafa +5 güven puanı (kd_trust_events)
```

## Mimari Seçim ve Güvenlik Gerekçeleri

1. **Gerçek `.edu.tr` Kısıtı & SMTP Şifre Koruması:** İstemci tarafında sahte doğrulama yerine `kd-email-otp` Edge Function üzerinde HMAC-SHA256 hash'li tek kullanımlık kod üretilir; SMTP kimlik bilgileri kaynak kodda tutulmaz (`Deno.env` / `service_role` kilitli Supabase Vault).
2. **Çok Katmanlı Güven Puanı Anti-Gaming & Sybil Koruması:** `kd_confirm_delivery` RPC'si `FOR UPDATE` satır kilidi, 30 günlük çift bekleme süresi, 24 saatte en fazla 3 ödül tavanı ve tuzlu SHA-256 IP + cihaz sinyali + davranışsal hızdan oluşan bileşik Sybil risk skoru (`>= 60` engel) ile puan manipülasyonunu sunucuda engeller.
3. **Özel Görsel Arama (`visual-search`) Veri Gizliliği:** Arama fotoğrafları `public = false` olan `kampusdevir-visual-private` bucket'ına kullanıcı klasörü (`auth.uid()`) RLS politikasıyla yüklenir; `kd-image-match` imzayı çıkardıktan hemen sonra geçici fotoğrafı depodan siler.
4. **Idempotent Çevrimdışı Dayanıklılık:** İnternet kesikken yazılan ilanlar `expo-sqlite` üzerinde `client_draft_id` ile saklanır; `uq_kd_items_owner_client_draft` benzersiz indeksi sayesinde ağ dalgalansa bile çift ilan oluşmaz.
