# Secrets

Bu klasör **Git’e girmez** (keystore, şifre, API anahtarı).

## KampüsDevir

| Dosya (örnek) | Açıklama |
| --- | --- |
| `kampusdevir-upload.keystore` | Play / EAS upload keystore |
| `credentials.local.txt` | Alias / şifre notu (yalnızca lokal) |

Fingerprint ve AAB adımları: `docs/play-eas-notlari.md`.

```bash
# örnek üretim
keytool -genkeypair -v -storetype PKCS12 ^
  -keystore secrets/kampusdevir-upload.keystore ^
  -alias kampusdevir -keyalg RSA -keysize 2048 -validity 10000
```
