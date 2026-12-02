# KampüsDevir — Figma

## Dosya

**[KampüsDevir — MVP 6 Ekran](https://www.figma.com/design/ptniqHQMDrtcz0LjDuH5Pg)**

| | |
| --- | --- |
| fileKey | `ptniqHQMDrtcz0LjDuH5Pg` |
| Öğrenci | Mertcan Pala · **231903029** |
| Sayfa | `KampüsDevir — MVP` |
| Tipografi | Source Sans 3 |
| Tokenlar | `design/DESIGN-SYSTEM.md` |

Paylaşım (hocaya): Share → **Anyone with the link can view** → sağ üst **Present / Prototype**.

## 6 MVP ekran

| # | Frame | İçerik |
| --- | --- | --- |
| 01 | Giriş | `.edu.tr` + OTP + Doğrula |
| 02 | Keşfet | Arama, filtre, kartlar, tab bar |
| 03 | Detay | Takas + Talep Gönder |
| 04 | Paylaş | Form + Yayınla |
| 05 | Hareketler | Gelen/Giden + onay/teslim |
| 06 | Profil | Güven + çıkış |

## Prototip bağlantıları (Play)

Agent MCP Starter kotası dolduğu için reactions dosyada otomatik bağlanamadı. Figma’da **Prototype** sekmesinde şunları bir kez bağla (sürükle-bırak):

| Kaynak | Hedef | Geçiş |
| --- | --- | --- |
| `01 · Giriş` | Flow starting point: *KampüsDevir MVP* | — |
| `CTA/Doğrula` | `02 · Keşfet` | Dissolve |
| `CARD/USB-C hub` | `03 · Detay` | Slide left |
| `CTA/Talep Gönder` | `05 · Hareketler` | Dissolve |
| `CTA/Yayınla` | `02 · Keşfet` | Dissolve |
| `CTA/Çıkış` | `01 · Giriş` | Dissolve |
| Her `TAB/Keşfet` | `02 · Keşfet` | Dissolve |
| Her `TAB/Paylaş` | `04 · Paylaş` | Dissolve |
| Her `TAB/Hareketler` | `05 · Hareketler` | Dissolve |
| Her `TAB/Profil` | `06 · Profil` | Dissolve |

```
Giriş --Doğrula--> Keşfet --kart--> Detay --Talep--> Hareketler
                     ^                 |
                     +---- Yayınla ----+
                     +-- tabs ↔ Paylaş / Hareketler / Profil
Profil --Çıkış--> Giriş
```

Kotası yenilenince agent ile tekrar bağlanabilir.

## Yedekler

- `design/prototype.html`
- `docs/kagit-screens/`
- `docs/kanit/hafta3-*.png`
