# KampüsDevir — HCI sentezi (Shneiderman 8 altın kural)

Hafta 1–2 ajan uzlaşısı: tutarlılık, kısayol, geri bildirim, kapanış, hata önleme, geri alma, kontrol, bellek yükü. Amaç: WhatsApp/Facebook kaosunu UI’ya taşırmamak; kampüs teslimini ve güveni görünür kılmak.

## 1. Tutarlılık
- **Ücretsiz** = kampüs yeşili (`#2F6F5E`); **Takas** = amber (`#B86B2B`). Renkler yer değiştirmez.
- Durum kelimeleri sabit: **Müsait · Rezerve · Tamamlandı**.
- Birincil CTA yeri sabit: detayda **Talep et**; reserved’da **Teslimi onayla**.
- Yasak: ekrana göre “sat / gönder / paylaş / duyur” fiil karmaşası.

## 2. Evrensel kullanım
- İlk sürüm kısayolları: arama + Ücretsiz/Takas + kategori çipleri.
- “Son ilanı tekrarla” yok (yanlışlıkla spam).
- Tek üniversite alanı (`university_domain`); çoklu kampüs V2.

## 3. Bilgilendirici geri bildirim
- Yayın: “İlanın kampüste görünür.” · “Teslim noktası: Kütüphane.”
- Talep: “Talebin iletildi.” · Sahibe: “Yeni talep var.”
- Rezerve: “İlan rezerve — başka talep kapalı.”
- Teslim: “Onayın alındı (1/2).” · “Devir tamam — güven +5.”
- İptal: “İlan yeniden müsait.” · “Sebepsiz iptal: güven −10.”
- Boş keşfet: “Henüz ilan yok.” · CTA: “İlk paylaşımı ekle”
- Domain hatası: “Yalnız .edu.tr e-posta kabul edilir.”

## 4. Diyalog kapanışı
- Paylaş → nokta seç → yayın → **Müsait**.
- Talep → kabul → **Rezerve**.
- İki taraf onay → **Tamamlandı** (+5).
- İptal → onay diyaloğu → **Müsait** (−10 iptal eden).

## 5. Hata önleme
- Teslim noktası seçilmeden yayınlanmaz.
- Ev adresi / telefon alanı formda yok.
- `.edu.tr` değilse OTP adımına geçilmez.
- reserved iken ikinci kabul yok.
- Bildir / iptal birincil CTA’yı ezmez (ikincil / onaylı).

## 6. Geri alma
- Yayın sonrası kısa “Geri al” (taslak / soft) — v1 hedefi.
- Talep: sahip red ederse requester’a net durum.
- İptal onay metni puan etkisini söyler (−10).

## 7. Kullanıcı kontrolü
- Hassas konum yok; nokta listeden seçilir.
- Profilde görünen ad + güven puanı; e-posta kartta zorunlu değil.
- Bildirim kapsamı (hedef): kendi ilanına talep / kendi talebinin durumu.
- Fotoğraf (varsa) isteğe bağlı; zorunlu değil.

## 8. Bellek yükünü azalt
- Alt gezinme **3 sekme**: Keşfet · Paylaş · Profil.
- Kartta: mod şeridi, başlık, nokta, durum — fazla meta yok.
- Ana sayfada yok: liderlik tablosu, hikâye, reklam, istatistik şeridi.

## Güven
- Adres yok; buluşma kampüs ortak noktasında.
- Güven puanı profilde sayı; start 100.
- Engelle / Bildir ikincil menüde.

## Görsel yön
- Canvas `#E8F1EC` · soft `#F3F7F4` · ink `#1A2E26`.
- Free `#2F6F5E` · swap `#B86B2B` · reserved `#5C6D64` · danger `#A33B2B`.
- Font: **Source Sans 3** (gövde/başlık ölçeği).
- Liste kartları: sol durum/mod şeridi OK; landing hero kartsız kalır.
