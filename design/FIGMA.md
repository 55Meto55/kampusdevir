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

Paylaşım (hocaya): Share → **Anyone with the link can view** → sağ üst **Present**.

## 6 MVP ekran

| # | Frame | İçerik |
| --- | --- | --- |
| 01 | Giriş | `.edu.tr` + OTP + Doğrula |
| 02 | Keşfet | Arama, filtre, kartlar, tab bar |
| 03 | Detay | Takas + Talep Gönder |
| 04 | Paylaş | Form + Yayınla |
| 05 | Hareketler | Gelen/Giden + onay/teslim |
| 06 | Profil | Güven + çıkış |

## Prototip bağlantıları (Play) — 30 sn

Figma MCP Starter kotası agent’ın `reactions` yazmasını engelliyor. Hazır **Development plugin** ile tek tıkta bağlanır:

### Otomatik (önerilen)

1. Figma’da dosyayı **giriş yapmış** hesabınla aç (edit yetkisi).  
2. Menü: **Plugins → Development → Import plugin from manifest…**  
3. Şu dosyayı seç:  
   `design/figma-prototype-plugin/manifest.json`  
4. **Run** → toast: `KampüsDevir prototype: … bağlantı OK`  
5. Sağ üst **Present** ile akışı gez.

Plugin şunları bağlar:

| Kaynak | Hedef | Geçiş |
| --- | --- | --- |
| Flow start | `01 · Giriş` → *KampüsDevir MVP* | — |
| `CTA/Doğrula` | `02 · Keşfet` | Dissolve |
| `CARD/USB-C hub` | `03 · Detay` | Slide left |
| `CTA/Talep Gönder` | `05 · Hareketler` | Dissolve |
| `CTA/Yayınla` | `02 · Keşfet` | Dissolve |
| `CTA/Çıkış` | `01 · Giriş` | Dissolve |
| Tüm `TAB/Keşfet|Paylaş|Hareketler|Profil` | ilgili frame | Dissolve |

```
Giriş --Doğrula--> Keşfet --kart--> Detay --Talep--> Hareketler
                     ^                 |
                     +---- Yayınla ----+
                     +-- tabs ↔ Paylaş / Hareketler / Profil
Profil --Çıkış--> Giriş
```

### Kota yenilenince

Agent `use_figma` ile aynı bağlantıları uzaktan da yazabilir; plugin yine yedek kalır.

## Yedekler

- `design/prototype.html`
- `design/figma-screens/`
- `docs/kagit-screens/`
- `docs/kanit/hafta3-*.png`
