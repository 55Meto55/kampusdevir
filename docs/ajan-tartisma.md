# Ajan tartışma özeti — Hafta 1–2

Tasarım sürecinde roller ayrıldı; çelişen öneriler ana ajan tarafından süzüldü. Odak: problem, `.edu.tr`, HCI, mimari, auth, güvenlik, QA.

| # | Rol | Karar |
| --- | --- | --- |
| 1 | Ürün | Kapalı kampüs paylaşım/takas; Sahibinden klonu değil; para yok (Ücretsiz / Takas) |
| 2 | Persona | Zeynep (kitap) · Can (mezun eşya) · Elif (lab kablo takas) |
| 3 | HCI | Filtre çipleri; durum rozetleri; teslim noktası zorunlu; ev adresi yok |
| 4 | HCI / bellek | 3 sekme: **Keşfet · Paylaş · Profil**; açılış + auth Stack üstünde |
| 5 | Mimari | Expo Router + **expo-sqlite** (Room karşılığı); Firebase/Supabase opsiyonel stub |
| 6 | Auth | `.edu.tr` regex + **demo OTP**; config yoksa tamamen lokal oturum |
| 7 | Güvenlik | Kampüs izolasyonu `university_domain`; adres yok; OTP kodu UI’da sabit demo |
| 8 | Veri | `users` / `items` / `requests`; status: available → reserved → completed |
| 9 | Görsel | Kampüs yeşili + amber (takas); Source Sans 3; WCAG AA; 48dp |
| 10 | Rakip | Sahibinden/Letgo, WhatsApp, Facebook grupları — fark: .edu.tr + nokta + güven |
| 11 | QA | Domain dışı e-posta reddi; nokta seçilmeden yayın yok; seed demo ilanları |
| 12 | Wireframe | 6 küçük mock → `design/prototype.html` |

## Çözülen çelişkiler

| Çelişki | Uzlaşı |
| --- | --- |
| Açık pazar vs kapalı ağ | Yalnız `.edu.tr` |
| Mesaj odası vs durum makinesi | Hafta 1–2’de durum + talep; sohbet çekirdek değil |
| 4–5 sekme vs 3 | **3 sekme** |
| Gerçek SMS OTP vs demo | Demo OTP (ders sürtünmesi) |
| GPS yarıçapı vs nokta listesi | Liste: kütüphane / yemekhane / fakülte |

Ayrıntılı kurallar: [`hci-shneiderman.md`](hci-shneiderman.md) · mimari: [`mimari-diyagram.md`](mimari-diyagram.md).
