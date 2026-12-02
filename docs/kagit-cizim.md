# Kağıt tasarım — KampüsDevir (Hafta 1)

**Öğrenci:** Mertcan Pala · **231903029**

- Pano: `docs/kagit-tasarim.jpg` / `docs/kagit-tasarim.png`
- Ekranlar: `docs/kagit-screens/`  
  (Açılış · Auth · Keşfet · Detay · Paylaş · Hareketler · Profil)
- Rapor: `docs/Hafta-1-Rapor.pdf` — Şekil 1–2
- HTML yedek: `design/prototype.html`
- Figma export yedek: `design/figma-screens/` · `design/ekran-akisi.png`

## İçerik

Problem (dönemsel israf + dağınık grup mesajı + adres kaygısı), çözüm (`.edu.tr` + kampüs nokta + ücretsiz/takas + güven), 3 persona (Zeynep / Can / Elif), temel akış:

```
Açılış → .edu.tr OTP → profil → Keşfet → Detay → Talep
                ↘ Paylaş (kamera / offline taslak) ↗
Hareketler (onay / teslim) → Profil (güven)
```

Üretim: `python docs/scripts/make_wireframes.py`
