# KampüsDevir — Gizlilik Politikası

**Son güncelleme:** 2 Aralık 2026  
**Uygulama:** KampüsDevir (`com.mertcanpala.kampusdevir`)  
**Geliştirici:** Mertcan Pala · 231903029  
**İletişim:** Ders / GitHub deposu üzerinden

## 1. Özet

KampüsDevir, üniversite içi ihtiyaç fazlası paylaşım ve takas için ders / prototip uygulamasıdır. Ev adresi toplanmaz; teslim kampüs ortak noktalarında seçilir.

## 2. Toplanan veriler

| Veri | Amaç | Nerede |
| --- | --- | --- |
| `.edu.tr` e-posta (demo) | Kampüs doğrulama | Cihazda (yerel sqlite) |
| Ad / bölüm / sınıf | Profil | Cihazda |
| Varsayılan teslim noktası | Buluşma kolaylığı | Cihazda |
| Paylaşım başlığı, kategori, durum notu | Keşfet / talep | Cihazda |
| Talep mesajı / takas teklifi | Rezervasyon akışı | Cihazda |
| Güven puanı / tamamlanan sayı | İtibar | Cihazda |

Hassas konum varsayılan olarak **kapalıdır**; nokta kullanıcı tarafından seçilir.

## 3. Paylaşım

Veriler üçüncü taraflara satılmaz. Reklam SDK’sı kullanılmaz. Uzak backend yapılandırılmamışsa uygulama tamamen cihazda (demo) çalışır.

## 4. İzinler

- MVP’de kamera zorunlu değildir.
- İleride foto eklenirse yalnızca paylaşım görseli için istenir.

## 5. Saklama

Veriler cihazdaki `expo-sqlite` veritabanında tutulur. Uygulama silinince yerel veri kalkar.

## 6. Haklar

Ders prototipidir. Hesap silme: uygulamayı kaldırın veya “Çıkış” ile oturumu temizleyin.

## 7. İletişim

Öğrenci: Mertcan Pala · 231903029 · Mobil Uygulama Geliştirme dersi.
