# KampüsDevir — tasarım sistemi

Kaynaklar: haftalık HCI kararları · WCAG 2.2 AA · Material 3 (48dp) · ISO 9241-110 · wireframe [`prototype.html`](prototype.html).

## Renk teorisi

Kampüs yeşili zemin (güven / paylaşım) + amber aksan (takas). Free ve swap renkleri **asla yer değiştirmez**.

| Rol | Token | Hex | Anlam |
| --- | --- | --- | --- |
| Canvas | `canvas` | `#E8F1EC` | Açık kampüs zemini |
| Soft | `soft` | `#F3F7F4` | Yüzey / input arka plan |
| Ink | `ink` | `#1A2E26` | Metin + birincil CTA |
| Reserved / muted | `reserved` | `#5C6D64` | Rezerve rozet / ikincil metin |
| Ücretsiz | `free` | `#2F6F5E` | Free mod şeridi / çip |
| Takas | `swap` | `#B86B2B` | Swap mod şeridi / çip |
| Danger | `danger` | `#A33B2B` | İptal / hata |

Önerilen çizgi: `#C5D4CC` · gövde muted soft üzerinde ≥4.5:1 (AA).

## Tipografi

**Source Sans 3** (`@expo-google-fonts/source-sans-3`): Regular 400 · SemiBold 600 · Bold 700.

Ölçek (yaklaşık Material): display 28 · title 22 · headline 17 · body 15 · label 12 · caption 13.

## Dokunma & hareket

- Minimum dokunma: **48dp**
- Geçişler: fade (açılış/tabs) · `slide_from_right` (detay) · `slide_from_bottom` (auth / onay)
- Süre: 200 / 300 / 450 ms
- Tab aktif: üst çizgi (ink)

## Bileşen notları

- **Açılış / marka yüzeyi:** kartsız; marka + bir cümle + CTA.
- **Keşfet liste kartları:** sol **mod/durum şeridi** (free/swap/reserved) — etkileşim kartı olarak OK.
- Filtre çipleri ≥48dp yükseklik; seçili durumda `ink` dolgu.
- Rozetler köşeli etiket (yuvarlak hap zorunlu değil).

## Erişilebilirlik (WCAG 2.2 AA)

- Metin kontrastı AA; ink / muted soft üzerinde kontrol
- Buton, çip, form satırı ≥48dp
- `accessibilityLabel` / `accessibilityRole` / `accessibilityState` kritik kontrollerde
- Durum yalnız renkle değil; metin rozeti ile

## ISO 9241-110 eşleme

- Uygunluk / tutarlılık: sabit free/swap renkleri, 3 sekme
- Hata toleransı: nokta zorunlu, domain kontrolü, iptal onayı
- Kullanıcı kontrolü: talep red/iptal, güven puanı görünürlüğü
- Gizlilik: ev adresi yok; kampüs noktası
