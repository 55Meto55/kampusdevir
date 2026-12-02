# KampüsDevir — Agent kuralları

Bu depo **Mobil Uygulama Geliştirme** ders projesi iskeletidir. Referans kalıp: `mobil-uygulama-final` (KomşuKapısı).

## Yapı

```
/
├── README.md
├── app/                 ← Expo uygulaması (çalıştırılacak kök)
│   ├── app/             ← Expo Router rotaları
│   └── src/             ← components, hooks, lib, repository, theme, types
├── design/              ← tasarım sistemi + prototip
├── docs/                ← hafta-1|2|3 raporları, ajan tartışması, AI günlüğü
└── secrets/             ← Git dışı
```

## Expo

- SDK major: `app/package.json` içindeki `expo` sürümü.
- Rotalar: `app/app/` — `_layout.tsx` navigator, dosya = ekran.
- Non-route kod: `app/src/`.
- Bağımlılık: `npx expo install <paket>` (SDK uyumlu sürüm).
- Çalıştır: `cd app && npm start`
- Bitirmeden: `npm run typecheck`

## Ürün

- Ad: **KampüsDevir** — üniversite içi ihtiyaç fazlası paylaşım/takas
- Auth: `.edu.tr` e-posta doğrulama (demo OTP lokal)
- Kampüs izolasyonu: `university_domain`
- Durum makinesi: available → reserved → completed
- Güven puanı: başlangıç 100; tamamla +5; sebepsiz iptal −10

## Haftalık fazlar

| Hafta | Odak |
| --- | --- |
| 1 | Problem, persona, şema, wireframe, .edu.tr giriş |
| 2 | Keşfet, paylaşım ekle/filtre, profil |
| 3 | Talep, rezervasyon, iki taraflı teslim, güven puanı |

## Kurallar

- Türkçe UI metinleri; suçlamayan mikro kopya.
- Ev adresi yok; kampüs teslim noktaları.
- Commit’e Cursor imzası / Co-authored-by ekleme.
- AI kullanımı `docs/ai-gunlugu.md` satırına yazılır.
