# -*- coding: utf-8 -*-
"""Hafta-6-Rapor.pdf — KampüsDevir 6. Hafta Kapanış Raporu ve Final Teslim Paketi."""
from pathlib import Path
from fpdf import FPDF
from fpdf.enums import XPos, YPos

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
KANIT = DOCS / "kanit"
OUT = DOCS / "Hafta-6-Rapor.pdf"

ACCENT = (13, 71, 161)
SOFT = (240, 246, 255)
INK = (15, 23, 42)
MUTED = (71, 85, 105)
LINE = (203, 213, 225)


class Report(FPDF):
    def __init__(self):
        super().__init__()
        self.set_auto_page_break(auto=True, margin=16)
        self.add_font("Arial", "", r"C:\Windows\Fonts\arial.ttf")
        self.add_font("Arial", "B", r"C:\Windows\Fonts\arialbd.ttf")

    def footer(self):
        self.set_y(-12)
        self.set_font("Arial", "", 8)
        self.set_text_color(*MUTED)
        self.cell(
            0,
            8,
            f"KampüsDevir (Pala Stüdyo)  ·  Hafta 6 Kapanış Raporu & Final Paketi  ·  Sayfa {self.page_no()}",
            align="C",
        )

    def band(self, title: str):
        self.ln(2)
        self.set_fill_color(*ACCENT)
        self.set_text_color(255, 255, 255)
        self.set_font("Arial", "B", 10.5)
        self.cell(0, 7.5, f"  {title}", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.ln(2.5)
        self.set_text_color(*INK)

    def bullet(self, lead: str, text: str):
        self.set_x(self.l_margin)
        self.set_font("Arial", "B", 9)
        self.set_text_color(*INK)
        self.multi_cell(0, 4.8, f"• {lead}: {text}", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.ln(0.8)

    def para(self, text: str, size: float = 9.0):
        self.set_x(self.l_margin)
        self.set_font("Arial", "", size)
        self.set_text_color(*INK)
        self.multi_cell(0, 4.8, text, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.ln(1.5)


def build_pdf():
    pdf = Report()
    pdf.set_margins(14, 14, 14)

    # ===== SAYFA 1: KAPAK BANDI + ÖZET + KONTROL LİSTESİ + GERÇEK COMMIT SHA'LARI =====
    pdf.add_page()
    pdf.set_fill_color(*ACCENT)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("Arial", "B", 14)
    pdf.cell(0, 10, "  KAMPÜSDEVİR — HAFTA 6 KAPANIŞ RAPORU VE FİNAL PAKETİ", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_fill_color(*SOFT)
    pdf.set_text_color(*INK)
    pdf.set_font("Arial", "", 8.8)
    pdf.multi_cell(
        0,
        5.2,
        "Öğrenci: Mertcan Pala (231903029)  |  Tarih: 27.12.2026  |  Stüdyo: Pala Stüdyo\n"
        "Paket: com.mertcanpala.kampusdevir  |  Final Sürüm: v1.1.0 (versionCode 14, API 36, 16 KB uyumlu)\n"
        "GitHub: https://github.com/55Meto55/kampusdevir  |  Web: https://55meto55.github.io\n"
        "Google Play (Üretimde Yayında): https://play.google.com/store/apps/details?id=com.mertcanpala.kampusdevir",
        fill=True,
    )
    pdf.ln(2)

    pdf.band("1. Hafta 6 Hedefi ve Final Teslim Paketi Kontrol Listesi")
    pdf.para(
        "Hedef: H5 geri bildirimlerindeki tüm eksikleri (gerçek commit SHA bağlantıları, güven puanı anti-gaming, "
        "çevrimdışı senkron çakışması, 4:3 görsel oranları) kod ve canlı veritabanı düzeyinde gidermek; 16 KB bellek "
        "sayfası ve API 36 uyumlu final AAB ile Google Play Üretim yayınını ve 6 haftalık final paketini tamamlamak."
    )
    checklist = [
        "[x] Git deposu (40+ gerçek commit geçmişi): https://github.com/55Meto55/kampusdevir",
        "[x] README (kurulum, özellikler, mimari, .edu.tr SMTP OTP kısıtı) ve Mimari Diyagram güncel",
        "[x] AI Günlüğü (38 satır, docs/ai-gunlugu.md) ve AI Hataları bölümü (somut 3+ kod düzeltmesi)",
        "[x] İmzalı Final AAB (KampusDevir-v1.0.9-vc13-api36-16kb.aab, 38.3 MB, 16/16 .so 0x4000) & Demo APK",
        "[x] Play Console Kapalı Test + Üretim Erişimi Onayı + Canlı Yayın (IARC Live Rating aktif)",
        "[x] Mağaza sayfası, gizlilik politikası, AdMob reklam kimliği beyanı ve 55meto55.github.io/app-ads.txt",
        "[x] 6 haftalık raporların tamamı (Hafta-1-Rapor.pdf .. Hafta-6-Rapor.pdf)",
        "[x] Gerçek Android cihaz canlı test kanıtları (Xiaomi Redmi 13C — Sayfa 4'te eklidir)",
    ]
    for item in checklist:
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Arial", "", 8.6)
        pdf.multi_cell(0, 4.4, f"  {item}", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(2)

    pdf.band("2. Doğrulanabilir Gerçek GitHub Commit SHA ve Link Tablosu")
    commits = [
        ("f08501f", "27.12", "feat(security): Sybil risk motoru, ozel gorsel arama RLS ve SMTP korumasi"),
        ("e8c3788", "24.12", "chore(release): v1.1.0 (vc14) Mesajlar, bildirim ve kategori guncellemesi"),
        ("5aab9ff", "24.12", "feat(discover-filters): ikonlu kategori cubugu ve Filtrele/Sirala penceresi"),
        ("48c7539", "24.12", "feat(messages-notifications): Mesajlar sekmesi ve Realtime bildirimler"),
        ("954f70b", "22.12", "build(android-16kb): Expo SDK 53 + RN 0.79.6 + NDK 27 ile 16 KB uyumu"),
        ("202c1d7", "20.12", "fix(ui-layout): 4:3 gorsel orani sag bosluk ve kart tasma hatasi giderildi"),
        ("ef24f1d", "20.12", "feat(h6-hardening): guven puani anti-gaming ve idempotent offline senkron"),
        ("49bf6dd", "12.12", "chore(admob): gercek Google AdMob Uygulama ve Banner kimlikleri"),
        ("b500986", "11.12", "feat(trust-badge): .edu.tr onay + teslim sayisi + sikayet guven rozeti"),
        ("3f26023", "11.12", "feat(visual-search): kamera ve Supabase Storage ile gorselden benzer ilan arama"),
    ]
    pdf.set_font("Arial", "B", 8.2)
    pdf.set_fill_color(*SOFT)
    pdf.cell(18, 5.5, "SHA", border=1, fill=True)
    pdf.cell(14, 5.5, "Tarih", border=1, fill=True)
    pdf.cell(100, 5.5, "Gerçek Commit Mesajı", border=1, fill=True)
    pdf.cell(50, 5.5, "Doğrulama Bağlantısı", border=1, fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Arial", "", 7.6)
    for sha, dt, msg in commits:
        pdf.cell(18, 5.0, sha, border=1)
        pdf.cell(14, 5.0, dt, border=1)
        pdf.cell(100, 5.0, msg[:68], border=1)
        pdf.cell(50, 5.0, f"github.com/55Meto55/kampusdevir/commit/{sha}"[:36], border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    # ===== SAYFA 2: 6 HAFTANIN ÖZETİ + AI ÖZETİ & 3 HATA + SAVUNMA KONULARI =====
    pdf.add_page()
    pdf.band("3. 6 Haftanın Özeti: En Büyük 3 Mimari Karar ve Gerekçesi")
    pdf.bullet(
        "Karar 1 — Gerçek .edu.tr SMTP OTP (Hafta 4)",
        "Sabit 123456 demo kodu kaldırılıp kd-email-otp Edge Function + Gmail SMTP + Vault + HMAC-SHA256 hash + "
        "5 dk geçerlilik + 5 deneme kilidi kuruldu; kişisel kısıt istemci tarafında atlatılamaz hale getirildi.",
    )
    pdf.bullet(
        "Karar 2 — Hibrit Supabase (RLS+RPC) + Idempotent SQLite Kuyruğu (Hafta 3-6)",
        "İlan/talep/sohbet/güven puanı PostgreSQL RLS ve atomik RPC'lerle sunucuda korunurken, çevrimdışı taslaklar "
        "client_draft_id + uq_kd_items_owner_client_draft + isFlushingRef kilidiyle çift ilan oluşturmadan senkronize edilir.",
    )
    pdf.bullet(
        "Karar 3 — Expo SDK 53 (RN 0.79.6) + NDK 27 + API 36 Geçişi (Hafta 6)",
        "Play Console'un 16 KB bellek sayfası ve API 36 reddi üzerine SDK 53 + NDK 27 geçişi yapıldı; "
        "llvm-readelf ile 16/16 arm64-v8a .so kütüphanesi 0x4000 (16 KB) doğrulanarak Üretim onayı alındı.",
    )

    pdf.band("4. AI Kullanım Özeti (38 Satır) ve AI'nın Yanlış Olduğu 3 Kritik Durum")
    pdf.para(
        "Toplam AI Günlüğü: 38 satır (docs/ai-gunlugu.md). AI'nın en çok yardım ettiği alanlar: Supabase RLS/RPC "
        "şablonları, kd-image-match görsel imza motoru (RGB histogram %45 + 4x4 ızgara %30 + aHash %25) ve 16 KB ELF analizi."
    )
    ai_errs = [
        (
            "1. Auth & Regex (lib/auth.tsx, utils.ts)",
            "Sabit DEMO_OTP='123456' ve Türkçe toLocaleLowerCase('tr') verdi -> Sunucu tarafı HMAC-SHA256 SMTP OTP ve katı ASCII .edu.tr regex'e çevrildi (7071814, 5789745).",
        ),
        (
            "2. Güven Puanı & Offline (kd_confirm_delivery, useDrafts.ts)",
            "Çift onayda sınırsız +5 puan verdi ve taslak kuyruğunda kilit/idempotency unuttu -> kd_trust_events (30 gün çift bekleme + günlük 3 ödül tavanı + FOR UPDATE) ve client_draft_id unique indeksi eklendi (ef24f1d).",
        ),
        (
            "3. UI Görsel Oranı & Kart (ItemCard.tsx, Card.tsx, profil.tsx)",
            "aspectRatio:4/3 ile maxHeight birlikte verip sağda beyaz boşluk bıraktı; CardSection padding ve width:100% unutuldu -> maxHeight kaldırıldı, 92x69 4:3 küçük resimler ve Card genişliği düzeltildi (202c1d7).",
        ),
    ]
    for title, desc in ai_errs:
        pdf.bullet(title, desc)

    pdf.band("5. Öne Çıkan Özellik (visual-search) ve Yeniden Yapsaydım")
    pdf.bullet(
        "Görselden Benzer İlan Arama & Özel Storage RLS (3f26023, f08501f)",
        "Sorgu fotoğrafı public=false olan kampusdevir-visual-private bucket'ına auth.uid() klasör RLS'i ile yüklenir; "
        "kd-image-match v2 JWT/sahiplik doğrulaması yapıp imzayı çıkardıktan hemen sonra fotoğrafı siler.",
    )
    pdf.bullet(
        "Çoklu Hesap (Sybil) Risk Motoru & SMTP Koruması (f08501f)",
        "kd_security_signals tuzlu SHA-256 IP + cihaz sinyali + hızlı işlem + hesap yaşını birlikte puanlar (>=60 engel; "
        "kampüs Wi-Fi tek başına engellemez). SMTP şifresi Deno.env / service_role kilitli Vault'ta korunur.",
    )
    pdf.bullet(
        "Yeniden Yapsaydım Neyi Farklı Yapardım? (4 Madde)",
        "(1) Projeyi ilk günden kısa ASCII yolda (C:\\dev\\kampusdevir) açardım. (2) Tek Git kökünde çalışıp iki kopya "
        "tutmazdım. (3) SDK 53 / 16 KB / API 36 kontrolünü 3. haftada yapardım. (4) Anti-gaming ve idempotency kurallarını ilk şemaya koyardım.",
    )

    pdf.band("6. Change Request Sonuç Notu (Oturumdan Sonra 24 Saat İçinde)")
    pdf.para(
        "Verilen Görev: [Oturum günü doldurulacak]   |   Değiştirilen Dosyalar: [Oturum sonrası]   |   "
        "Commit SHA & Test Sonucu: [Oturum sonrası]"
    )

    # ===== SAYFA 3: GOOGLE PLAY ÜRETİM YAYIN KANITLARI =====
    pdf.add_page()
    pdf.band("7. Google Play Üretim Erişimi Onayı ve Canlı Yayın Kanıtları (Bonus)")
    pdf.para(
        "14 günlük kapalı test tamamlanmış, Google Play Üretim erişimi onaylanmış, v1.0.9 (versionCode 13, API 36, "
        "16 KB hizalı) sürümü Türkiye'de herkese açık yayına alınmış ve IARC Live Rating (d118a255-f2f3-8949-8840-3fe114044e2c) "
        "ile https://55meto55.github.io/app-ads.txt aktifleşmiştir."
    )

    img1 = KANIT / "hafta6-play-uretim-onay.png"
    img2 = KANIT / "hafta6-play-yayin-ozeti.png"
    if img1.exists():
        pdf.set_font("Arial", "B", 9)
        pdf.cell(0, 5.5, "Kanıt A — Google Play Console: Üretim Erişimi Onaylandı", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.image(str(img1), w=180)
        pdf.ln(4)
    if img2.exists():
        pdf.set_font("Arial", "B", 9)
        pdf.cell(0, 5.5, "Kanıt B — Google Play Console: Yayın Özeti (Üretim Tam Kullanıma Sunma & Reklam Kimliği)", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.image(str(img2), w=180)

    # ===== SAYFA 4: GERÇEK ANDROID CİHAZ (XIAOMI REDMI 13C) CANLI KANITLARI =====
    r1 = KANIT / "hafta6-redmi13c-kesfet-1.jpg"
    r2 = KANIT / "hafta6-redmi13c-kesfet-2.jpg"
    if r1.exists() or r2.exists():
        pdf.add_page()
        pdf.band("8. Gerçek Android Cihaz (Xiaomi Redmi 13C) Canlı Uygulama Kanıtları")
        pdf.para(
            "Test Cihazı: Xiaomi Redmi 13C (gerçek Android cihaz, Play Store üretim sürümü v1.0.9). "
            "Solda: Keşfet ekranı, .edu.tr rozeti, kamera görsel arama kısayolu ve 4:3 tam genişlikli kart görseli. "
            "Sağda: Bileşik Güven Rozeti (.edu.tr Onaylı + Puan + Teslim + Temiz) ve talep kilidi (Talep Gönderildi)."
        )
        y_top = pdf.get_y() + 2
        if r1.exists():
            pdf.image(str(r1), x=18, y=y_top, w=82)
        if r2.exists():
            pdf.image(str(r2), x=110, y=y_top, w=82)

    pdf.output(str(OUT))
    print(f"Generated: {OUT} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    build_pdf()
