# Hafta 3 — Ajan tartışma özeti (talep / güven / teslim)

Hedef: talep, rezervasyon, iki taraflı teslim onayı, güven puanı; durum makinesi tutarlılığı.

| Ajan | İtiraz | Uzlaşı |
| --- | --- | --- |
| Ürün | Erken sohbet / puan mağazası | Talep → kabul → çift onay; puan yalnız +5/−10 |
| HCI | “Satın al” dili | CTA: **Talep et** · **Teslimi onayla** · **İptal**; Ücretsiz/Takas rozetleri sabit |
| Mimari / veri | Çok tablo / event log | `requests` + `items.status`; onay bayrakları iki alan |
| Auth | Gerçek mail OTP | Demo OTP stub korunur; güven puanı sqlite’ta |
| Güvenlik | Adres / telefon istemi | Alan yok; yalnız kampüs `pickupPoint` |
| QA | Çift tıklama / yarış | completed tek transaction; reserved iken ikinci talep kapalı |

## Çekirdek akış (Hafta 3)

```
Keşfet → Detay → Talep et
    → Sahip: Kabul (reserved) | Red
    → reserved: her iki taraf “Teslimi onayla”
    → ikisi de 1 → completed (+5 / +5)
    → iptal → available (−10 iptal eden)
```

## Entegrasyon checklist

1. available ilanda talep oluşturulur  
2. Kabul → status reserved; keşfet rozeti güncellenir  
3. reserved iken yeni talep kabul edilmez  
4. ownerConfirmed + requesterConfirmed → completed  
5. Güven: tamamla +5, sebepsiz iptal −10, start 100  
6. Profil trustScore görünür  
7. Ev adresi / telefon alanı yok  
8. Demo `.edu.tr` oturumu olmadan talep yok  

## Doğrulama paneli (hedef)

| Ajan | Beklenen bulgu | Düzeltme yönü |
| --- | --- | --- |
| QA | İptalde puan düşmez | İptal handler’da trustScore−− |
| QA | Tek onay completed yapar | Her iki bayrak kontrolü |
| Mimari | Status string dağınık | Enum benzeri sabitler `types.ts` |
| HCI | “Sat” / “Fiyat” kopyası | Metinler Ücretsiz/Takas |

Ayrıntı rapor: [`hafta-3-rapor.md`](hafta-3-rapor.md).
