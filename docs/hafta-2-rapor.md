# Haftalık Rapor – Hafta 2

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Mertcan Pala | Numara | 231903029 |
| Proje | KampüsDevir | Tarih | 02.03.2026 |
| Ders | Mobil Uygulama Geliştirme | Paket | `com.mertcanpala.kampusdevir` |

## 1. Hedef

Kodlamaya geçmeden / çekirdek öncesi ekran akışını, rakip farkını, mimari seçimini sabitlemek; açılış + keşfet + paylaşım + profil iskeletinin HCI kararlarını göstermek.

## 2. Ekran akışı (≥6)

| # | Ekran | Rota (hedef) | Ne işe yarar |
| --- | --- | --- | --- |
| 1 | Açılış | `app/index` | Marka, değer özeti, CTA |
| 2 | `.edu.tr` giriş | `auth` | E-posta + demo OTP |
| 3 | Keşfet | `(tabs)/index` | Liste, filtre çipleri, durum rozetleri |
| 4 | İlan detay | `item/[id]` | Mod, nokta, talep CTA |
| 5 | Paylaşım ekle | `(tabs)/paylas` | Form; teslim noktası zorunlu |
| 6 | Profil | `(tabs)/profil` | Güven puanı, ilanlarım özeti |

**Akış:** Açılış → `.edu.tr` OTP → Keşfet ⇄ Paylaş ⇄ Profil → Detay → (Hafta 3) Talep.

Yedek wireframe: [`design/prototype.html`](../design/prototype.html) · tasarım tokenları: [`design/DESIGN-SYSTEM.md`](../design/DESIGN-SYSTEM.md).

## 3. Rakipler ve fark

| Uygulama / kanal | Ne yapıyor | Zayıf yön |
| --- | --- | --- |
| Sahibinden / Letgo | İkinci el satış | Kampüs kapalı ağ yok; adres/kargo odaklı |
| WhatsApp öğrenci grupları | Hızlı duyuru | Mesaj kaybolur; durum yok; spam |
| Üniversite Facebook grupları | Duyuru duvarı | Moderasyon zayıf; teslim belirsiz |

**Fark:** KampüsDevir **`.edu.tr` doğrulamalı** kapalı ağ + **kampüs teslim noktası** zorunlu + **güven puanı**; ev adresi yok; Ücretsiz / Takas (para yok).

## 4. Mimari seçimi

| Seçenek | Artı | Eksi |
| --- | --- | --- |
| Expo SDK 52 + Supabase + yerel SQLite taslak | Çok kullanıcılı gerçek bulut + çevrimdışı taslak | Kurulumda Supabase RLS ve Edge Function gerekir |
| Native Room + kendi API | Tam kontrol | Backend süresi |
| Yalnız AsyncStorage | Basit | İlişkisel şema zayıf |

**Seçim:** **Expo SDK 52** · TypeScript · **Expo Router** (Stack + 4 Sekme) · **Supabase PostgreSQL (RLS) + Storage** + çevrimdışı ilan taslakları için **expo-sqlite** · gerçek `.edu.tr` e-posta OTP (`kd-email-otp`).

```
UI (Router) → hooks / session → repository → expo-sqlite
                                      └─ auth stub (OTP demo)
```

Ayrıntı: [`docs/mimari-diyagram.md`](mimari-diyagram.md).

## 5. HCI kararları (bu hafta)

- Filtre çipleri: Tümü · Ücretsiz · Takas · kategori
- Durum rozetleri: Müsait · Rezerve · Tamamlandı (renkler sabit)
- Teslim noktası **zorunlu** (kütüphane / yemekhane / fakülte)
- **Ev adresi alanı yok**
- Dokunma ≥48dp; Source Sans 3; WCAG AA

Ayrıntı: [`docs/hci-shneiderman.md`](hci-shneiderman.md).

## 6. Doğrulanabilir Git Commit Kanıtları (Gerçek Depo SHA'ları)

| Commit SHA | Açıklama | Doğrulama Bağlantısı |
| --- | --- | --- |
| `28dab09` | Depo başlangıcı | [github.com/55Meto55/kampusdevir/commit/28dab09](https://github.com/55Meto55/kampusdevir/commit/28dab09) |
| `a585838` | Mimari seçim, HCI Shneiderman eşlemesi, tasarım sistemi ve wireframe seti | [github.com/55Meto55/kampusdevir/commit/a585838](https://github.com/55Meto55/kampusdevir/commit/a585838) |
| `35b8780` | Depo URL ve kurulum adımlarının güncellenmesi | [github.com/55Meto55/kampusdevir/commit/35b8780](https://github.com/55Meto55/kampusdevir/commit/35b8780) |
| `d545bc3` | Figma prototip ekran geçişleri bağlantısı | [github.com/55Meto55/kampusdevir/commit/d545bc3](https://github.com/55Meto55/kampusdevir/commit/d545bc3) |

## 7. Kanıt checklist

- [x] ≥6 ekran akışı listesi
- [x] Rakip tablosu + tek cümlelik fark
- [x] Mimari: Expo SDK 52 + Supabase PostgreSQL + çevrimdışı expo-sqlite taslak
- [x] HCI: filtre, rozet, teslim noktası, adres yok
- [x] Prototip HTML / design system
- [x] AI günlüğü satırları

## 7. Gelecek hafta

Talep → rezervasyon → iki taraflı teslim onayı → güven puanı (+5 / −10); durum makinesi `available → reserved → completed`.
