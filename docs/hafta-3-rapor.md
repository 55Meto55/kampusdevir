# Hafta 3 — Talep, rezervasyon, teslim, güven puanı

**Öğrenci:** Mertcan Pala · **No:** 231903029 · **Uygulama:** KampüsDevir · **Tarih:** 2026-03-02  
**Ders:** Mobil Uygulama Geliştirme · **Paket:** `com.mertcanpala.kampusdevir`

## 1. Bu hafta hedefim

Çekirdek özellik 2: ilana talep, rezervasyon, iki taraflı teslim onayı ve güven puanı güncellemesi çalışsın; durum makinesi tutarlı olsun.

## 2. Durum makinesi

```
available ──(talep kabul)──► reserved ──(iki taraf onay)──► completed
    ▲                           │
    └────────(iptal)────────────┘
```

| Geçiş | Kim | Etki |
| --- | --- | --- |
| available → reserved | Sahip talebi kabul | İlan keşiften “Rezerve”; başka talep kapanır |
| reserved → completed | Sahip **ve** talep eden onay | Güven: her iki taraf **+5** |
| reserved → available | İptal (sebepsiz) | İptal eden **−10**; ilan yeniden müsait |
| completed | — | Keşfet’te birincil akışta gösterilmez / arşiv |

Başlangıç güven puanı: **100**.

## 3. Ne tamamlandı? (hedef / kod yolları)

| Madde | Kanıt (ekran / kod yolu) |
| --- | --- |
| Talep oluşturma | Detay → “Talep et” · `requests` insert · `app/.../item/[id]` |
| Rezervasyon | Sahip kabul · `items.status = reserved` · repository |
| İki taraflı teslim | `ownerConfirmed` + `requesterConfirmed` → completed |
| Güven puanı | Profil rozeti · +5 / −10 · `users.trustScore` |
| Durum rozetleri | Keşfet kart şeridi · DESIGN-SYSTEM renkleri |
| AI günlüğü ≥6 | `docs/ai-gunlugu.md` |

> Not: Uygulama kodu ayrı ajan tarafından yazılır; bu rapor hedef ve kanıt checklist’ini sabitler.

## 4. Zorunlu kanıt checklist

- [x] Talep ekranı / detay CTA — `docs/kanit/hafta3-04-detay.png`
- [x] Keşfet / durum — `docs/kanit/hafta3-03-kesfet.png`
- [x] Hareketler (onay/teslim UI) — `docs/kanit/hafta3-05-hareketler.png`
- [x] Profil güven özeti — `docs/kanit/hafta3-06-profil.png`
- [x] Kanıt panosu — `docs/kanit/hafta3-kanit-board.png`
- [x] Play/EAS hazırlık — `docs/kanit/hafta3-play-hazir.png` · `docs/play-eas-notlari.md`
- [x] Durum makinesi belgelendi
- [x] Güven kuralları belgelendi (+5 / −10 / 100)
- [x] Engel/çözüm tablosu
- [x] AI günlüğü satırları
- [x] Ajan tartışması Hafta 3
- [ ] Canlı cihaz/emülatör SS (opsiyonel iyileştirme)
- [ ] Play iç test SS (`hafta3-play-ic-test.png` — AAB sonrası)

## 5. Engel / çözüm

| Engel | Çözüm |
| --- | --- |
| “Room zorunlu” kılavuz dili | Expo’da **expo-sqlite** = Room karşılığı |
| Gerçek `.edu.tr` SMTP | Demo OTP stub; domain regex kontrolü yeter |
| Çift onay yarışı | Her iki bayrak 1 olunca tek transaction’da completed |
| Sebepsiz iptal tanımı | reserved iken tek taraflı iptal = −10; available’a dönüş |
| Ev adresi talepleri (AI) | Formda alan yok; yalnız kampüs noktaları |

## 6. Gelecek hafta

1. Çekirdek 2 smoke test + ekran SS  
2. AI kod sorgulama  
3. Test planı / ASO hazırlığı (Hafta 5 öncesi)

## Mimari (özet)

UI (Expo Router) → hooks → repository (items/requests/trust) → expo-sqlite (+ opsiyonel auth stub)
