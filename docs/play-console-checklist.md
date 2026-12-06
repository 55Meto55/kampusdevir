# Google Play Console Kurulum ve Yayın Kontrol Listesi

**Öğrenci:** Mertcan Pala (`231903029`)  
**Paket Adı:** `com.mertcanpala.kampusdevir`  
**Güncel Sürüm:** `v1.0.4` (`versionCode 6`, `targetSdkVersion 36`)

---

## 1. Gizlilik Politikası
- **Canlı URL:** `https://github.com/55Meto55/kampusdevir/blob/master/docs/gizlilik-politikasi.md`
- Ev adresi veya hassas GPS konumu toplanmadığı, yalnızca `.edu.tr` e-posta doğrulaması ve kampüs içi teslim noktalarının kullanıldığı açıkça belirtilmiştir.

## 2. Uygulama Erişimi (App Access)
- Uygulama `.edu.tr` uzantılı üniversite e-postasına gönderilen **6 haneli tek kullanımlık doğrulama kodu (SMTP OTP)** ile çalışır.
- İnceleme notlarında kurumsal `.edu.tr` doğrulama akışı açıklanmıştır.

## 3. Reklam ve İçerik Derecelendirmesi
- **Reklam:** Hayır, uygulamada reklam bulunmamaktadır.
- **Hedef Kitle:** 18+ üniversite öğrencileri (IARC: PEGI 3).

## 4. Veri Güvenliği (Data Safety)
- **Toplanan Veriler:** Kurumsal `.edu.tr` e-posta adresi, ad soyad, isteğe bağlı bölüm/sınıf ve ilan fotoğrafları.
- **Şifreleme:** Tüm veriler HTTPS/TLS üzerinden şifreli iletilir; OTP kodları HMAC-SHA256 ile özetlenir; tablolar Supabase RLS ile korunur.
- **Üçüncü Taraflarla Paylaşım:** Yoktur.

## 5. İmzalı Sürüm Üretimi
- Upload keystore (`kampusdevir-upload.keystore`) Git deposu dışında güvenli olarak saklanır.
- AAB (`app-release.aab`) ve demo APK (`app-arm64-v8a-release.apk`) `targetSdkVersion 36` ile imzalanarak üretilmiştir.
