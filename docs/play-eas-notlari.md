# Play Console + EAS / imza (Hafta 3)

**Öğrenci:** Mertcan Pala · **No:** 231903029 · **Uygulama:** KampüsDevir  
**Paket:** `com.mertcanpala.kampusdevir`

## Keystore (plan)

| Ayar | Değer |
| --- | --- |
| Araç | `keytool` (Android Studio JBR) veya EAS managed |
| Dosya | `secrets/kampusdevir-upload.keystore` (**Git’e koyma**) |
| Alias | `kampusdevir` |
| Tip | PKCS12 |
| SHA1 / SHA256 | Keystore üretildikten sonra buraya yazılacak |
| Yedek | `secrets/` + şifreli USB/cloud |
| Sorun / çözüm | Yerel Windows AAB kırılgan olabilir → **EAS cloud AAB** tercih |

### Keystore üretme (isteğe bağlı, yerel)

```bash
keytool -genkeypair -v -storetype PKCS12 ^
  -keystore secrets/kampusdevir-upload.keystore ^
  -alias kampusdevir -keyalg RSA -keysize 2048 -validity 10000
```

Fingerprint:

```bash
keytool -list -v -keystore secrets/kampusdevir-upload.keystore -alias kampusdevir
```

## AAB (önerilen yol)

```bash
npm i -g eas-cli
eas login
cd app
eas build -p android --profile preview
# AAB hazır olunca Play Console → Testing → Internal testing → yükle
```

`app/eas.json` → `preview.android.buildType = app-bundle`.

## Play Console iç test

1. [play.google.com/console](https://play.google.com/console) → Create app  
2. Internal testing → Create new release → AAB  
3. Play App Signing kabul  
4. Testers → kendini ekle → SS hedefi: `docs/kanit/hafta3-play-ic-test.png`

## Durum

- [x] EAS profil (`app/eas.json`)  
- [x] Paket adı notu (`com.mertcanpala.kampusdevir`)  
- [ ] Keystore + fingerprint (EAS managed veya yerel)  
- [ ] Cloud AAB (`eas login` gerekir)  
- [ ] İç test SS  
