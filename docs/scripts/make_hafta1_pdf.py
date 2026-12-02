# -*- coding: utf-8 -*-
"""Hafta-1-Rapor.pdf — KampüsDevir (fpdf2, KomşuKapısı kalıbı)."""
from pathlib import Path

from fpdf import FPDF
from fpdf.enums import TableCellFillMode, XPos, YPos
from fpdf.fonts import FontFace
from PIL import Image as PILImage

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
KAGIT = DOCS / "kagit-screens"
OUT = DOCS / "Hafta-1-Rapor.pdf"

ACCENT = (26, 46, 38)
SOFT = (243, 247, 244)
MUTED = (92, 109, 100)
INK = (26, 46, 38)
LINE = (201, 212, 204)
LINK = (20, 70, 130)
HEADINGS = FontFace(emphasis="BOLD", color=(255, 255, 255), fill_color=ACCENT)
PAGES = 3
STUDENT = "Mertcan Pala"
NUMBER = "231903029"
DATE = "02.03.2026"


class Report(FPDF):
    def __init__(self):
        super().__init__()
        self.set_auto_page_break(auto=False)
        self.add_font("Arial", "", r"C:\Windows\Fonts\arial.ttf")
        self.add_font("Arial", "B", r"C:\Windows\Fonts\arialbd.ttf")

    def footer(self):
        self.set_y(-12)
        self.set_font("Arial", "", 8)
        self.set_text_color(*MUTED)
        self.cell(
            0,
            8,
            f"KampüsDevir  ·  Haftalık Rapor  ·  Hafta 1  ·  {self.page_no()}/{PAGES}",
            align="C",
        )

    @property
    def content_w(self):
        return self.w - self.l_margin - self.r_margin

    def page_band(self, title):
        left, width = self.l_margin, self.content_w
        self.set_fill_color(*ACCENT)
        self.set_text_color(255, 255, 255)
        self.set_x(left)
        self.set_font("Arial", "B", 11)
        self.cell(width, 8, f"  {title}", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.ln(4)
        self.set_text_color(*INK)

    def header_block(self):
        left, width = self.l_margin, self.content_w
        self.set_fill_color(*ACCENT)
        self.set_text_color(255, 255, 255)
        self.set_font("Arial", "B", 16)
        self.set_x(left)
        self.cell(width, 12, "  Haftalık Rapor  |  Hafta 1", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_fill_color(*SOFT)
        self.set_text_color(*ACCENT)
        self.set_font("Arial", "", 9)
        self.set_x(left)
        self.cell(
            width,
            6,
            "  KampüsDevir  —  problem, persona, veri modeli, .edu.tr auth",
            fill=True,
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.ln(5)
        rows = [
            ("Öğrenci", STUDENT, "Numara", NUMBER),
            ("Proje", "KampüsDevir", "Tarih", DATE),
        ]
        lw, vw = 28, 62
        for a, b, c, d in rows:
            self.set_x(left)
            self.set_font("Arial", "B", 10)
            self.set_text_color(*MUTED)
            self.cell(lw, 8, a)
            self.set_font("Arial", "", 11)
            self.set_text_color(*INK)
            self.cell(vw, 8, b)
            self.set_font("Arial", "B", 10)
            self.set_text_color(*MUTED)
            self.cell(lw, 8, c)
            self.set_font("Arial", "", 11)
            self.set_text_color(*INK)
            self.cell(vw, 8, d, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_x(left)
        self.set_font("Arial", "B", 10)
        self.set_text_color(*MUTED)
        self.cell(lw, 8, "Paket")
        self.set_font("Arial", "", 10)
        self.set_text_color(*INK)
        self.cell(width - lw, 8, "com.mertcanpala.kampusdevir", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_draw_color(*LINE)
        self.line(left, self.get_y() + 1.5, left + width, self.get_y() + 1.5)
        self.ln(6)
        self.set_text_color(*INK)

    def heading(self, text):
        self.ln(2.5)
        self.set_x(self.l_margin)
        self.set_font("Arial", "B", 12)
        self.set_text_color(*ACCENT)
        self.multi_cell(self.content_w, 6.5, text)

    def para(self, text):
        self.set_x(self.l_margin)
        self.set_font("Arial", "", 10.5)
        self.set_text_color(*INK)
        self.multi_cell(self.content_w, 5.5, text)
        self.ln(1.2)

    def caption(self, text):
        self.set_x(self.l_margin)
        self.set_font("Arial", "", 8.5)
        self.set_text_color(*MUTED)
        self.multi_cell(self.content_w, 4.5, text)
        self.set_text_color(*INK)
        self.ln(1.5)

    def soft_note(self, text):
        left, width = self.l_margin, self.content_w
        self.set_font("Arial", "", 9.5)
        lines = self.multi_cell(width - 8, 5, text, dry_run=True, output="LINES")
        h = len(lines) * 5 + 8
        y0 = self.get_y()
        self.set_fill_color(*SOFT)
        self.rect(left, y0, width, h, style="F")
        self.set_xy(left + 4, y0 + 4)
        self.set_text_color(*INK)
        self.multi_cell(width - 8, 5, text)
        self.set_y(y0 + h + 3)

    def styled_table(self, rows, col_widths, line_height=5.2):
        self.set_font("Arial", "", 9)
        self.set_draw_color(*LINE)
        with self.table(
            col_widths=col_widths,
            line_height=line_height,
            text_align="LEFT",
            headings_style=HEADINGS,
            cell_fill_color=SOFT,
            cell_fill_mode=TableCellFillMode.ROWS,
            borders_layout="SINGLE_TOP_LINE",
            first_row_as_headings=True,
            width=self.content_w,
        ) as table:
            for row_data in rows:
                row = table.row()
                for cell in row_data:
                    row.cell(cell)
        self.ln(3)

    def persona_cards(self):
        left, width = self.l_margin, self.content_w
        gap = 5
        cw = (width - gap * 2) / 3
        cards = [
            (
                "Zeynep, 2. sınıf",
                "Kitap arayan",
                "Keşfet’te Ücretsiz + kitap filtresi kullanır; teslimi kütüphane önünde talep eder.",
            ),
            (
                "Can, mezun adayı",
                "Eşya bırakan",
                "Yurt eşyasını Ücretsiz/Takas ilan eder; yemekhane girişini teslim noktası seçer.",
            ),
            (
                "Elif, laboratuvar",
                "Kablo takas",
                "HDMI kabloyu takas ilanı koyar; rezervasyon ve iki taraflı teslim onayını izler.",
            ),
        ]
        y0 = self.get_y()
        h = 48
        for i, (name, role, body) in enumerate(cards):
            x = left + i * (cw + gap)
            self.set_fill_color(*SOFT)
            self.set_draw_color(*LINE)
            self.rect(x, y0, cw, h, style="FD")
            self.set_xy(x + 4, y0 + 4)
            self.set_font("Arial", "B", 10)
            self.set_text_color(*ACCENT)
            self.cell(cw - 8, 5, name)
            self.set_xy(x + 4, y0 + 11)
            self.set_font("Arial", "B", 8.5)
            self.set_text_color(*MUTED)
            self.cell(cw - 8, 4, role)
            self.set_xy(x + 4, y0 + 18)
            self.set_font("Arial", "", 8)
            self.set_text_color(*INK)
            self.multi_cell(cw - 8, 3.8, body)
        self.set_y(y0 + h + 4)

    def phone_row(self, thumbs, height_mm=95):
        left, width = self.l_margin, self.content_w
        gap = 8
        n = len(thumbs)
        aspect = 390 / 780
        for fname, _ in thumbs:
            p = KAGIT / fname
            if p.exists():
                iw, ih = PILImage.open(p).size
                aspect = iw / ih
                break
        th = height_mm
        tw = th * aspect
        total = n * tw + (n - 1) * gap
        if total > width:
            scale = width / total
            tw *= scale
            th *= scale
            total = width
        start_x = left + (width - total) / 2
        y0 = self.get_y()
        for i, (fname, label) in enumerate(thumbs):
            path = KAGIT / fname
            x = start_x + i * (tw + gap)
            if path.exists():
                self.image(str(path), x=x, y=y0, w=tw, h=th)
            self.set_xy(x, y0 + th + 2)
            self.set_font("Arial", "B", 9)
            self.set_text_color(*MUTED)
            self.cell(tw, 5, label, align="C")
        self.set_y(y0 + th + 10)
        self.set_text_color(*INK)


def build():
    pdf = Report()
    pdf.set_margins(16, 14, 16)

    pdf.add_page()
    pdf.header_block()

    pdf.heading("1. Hedef")
    pdf.para(
        "Problem tanımını, .edu.tr kapalı kampüs ağı kısıtını, veri modelini "
        "(users / items / requests), wireframe ve auth akışını sabitlemek — "
        "kodlamaya geçmeden önce “ne çözüyoruz?” sorusunu netleştirmek."
    )

    pdf.heading("2. Problem ve hedef kullanıcı")
    pdf.para(
        "Dönem sonu / taşınma / ders değişiminde ihtiyaç fazlası eşya ve kitaplar "
        "çöpe gider veya WhatsApp/Facebook gruplarında kaybolur. Açık pazarlarda güven "
        "zayıf; ev adresi paylaşmak riskli; “kimde var, nerede teslim?” dağınık mesajlarda netleşmez."
    )
    pdf.soft_note(
        "KampüsDevir yalnız .edu.tr doğrulamalı öğrencilere açık bir paylaşım ve takas ağıdır. "
        "Teslim kampüs ortak noktalarında (kütüphane, yemekhane, fakülte); ücretsiz veya takas; güven puanı ile itibar."
    )

    pdf.heading("3. Üç persona")
    pdf.persona_cards()

    pdf.heading("4. AI gerçek dışı varsayımlar")
    pdf.styled_table(
        [
            ("AI varsayımı", "Neden gerçek dışı", "Düzeltme"),
            (
                "Herkese açık şehir pazarı",
                "Kampüs güveni ve spam",
                "Yalnız .edu.tr + university_domain",
            ),
            (
                "Ev / yurt odası adresi zorunlu",
                "Güvenlik ve rahatsızlık",
                "Ev adresi yok; kampüs ortak nokta",
            ),
            (
                "Anında para / kargo",
                "6 hafta MVP dışı",
                "Ücretsiz veya Takas; ödeme yok",
            ),
            (
                "Sürekli GPS takip",
                "Pil + gizlilik",
                "Nokta seçimi listeden",
            ),
        ],
        (52, 48, 60),
        line_height=5.2,
    )

    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 1  —  fikir, şema, wireframe")

    pdf.heading("5. Fikir tablosu")
    pdf.styled_table(
        [
            ("AI önerisi", "Bizim değişiklik", "Neden"),
            ("İkinci el + beğeni + hikâye", "İhtiyaç fazlası ilan + talep", "Problem israf / dağınık iletişim"),
            ("Adres + kargo", "Kampüs teslim noktaları", "Kapalı ağ + yüz yüze güven"),
            ("Zorunlu mesaj odası", "Talep → rezervasyon → teslim", "Durum makinesi yeterli"),
            ("E-posta + şifre auth", "Demo OTP (.edu.tr kontrolü)", "Sürtünmesiz ders prototipi"),
            ("Rozet mağazası", "Güven puanı sayacı", "İtibar; gamification yok"),
        ],
        (52, 58, 50),
        line_height=5.0,
    )

    pdf.heading("6. Veri modeli özeti")
    pdf.styled_table(
        [
            ("Tablo", "Alanlar (özet)", "Not"),
            ("users", "edu_email, university_domain, trust_score", "Başlangıç güven 100"),
            ("items", "title, share_type, status, pickup_point", "free|swap · available|reserved|completed"),
            ("requests", "item_id, requester_id, dual confirm", "pending → accepted → completed"),
        ],
        (32, 78, 50),
        line_height=5.2,
    )
    pdf.soft_note(
        "Auth akışı: Açılış → .edu.tr e-posta → demo OTP (123456) → profil kurulum → Keşfet. "
        "Kalıcılık: expo-sqlite + session meta."
    )

    pdf.heading("7. Kağıt / wireframe (3 ana ekran)")
    pdf.phone_row(
        [
            ("01-acilis.png", "Açılış"),
            ("02-auth.png", ".edu.tr Giriş"),
            ("03-kesfet.png", "Keşfet"),
        ],
        height_mm=100,
    )
    pdf.caption("Şekil 1. Hafta 1 wireframe — Açılış · .edu.tr giriş · Keşfet")

    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 1  —  kanıtlar, AI, gelecek")

    pdf.heading("8. Wireframe devam + pano")
    pdf.phone_row(
        [
            ("04-detay.png", "Detay"),
            ("05-paylas.png", "Paylaş"),
            ("07-profil.png", "Profil"),
        ],
        height_mm=100,
    )
    pdf.caption("Şekil 2. Detay · Paylaş · Profil. Pano: docs/kagit-tasarim.png")

    pdf.heading("9. AI günlüğü (Hafta 1)")
    pdf.styled_table(
        [
            ("Aşama", "AI çıktısı", "Benim yaptığım"),
            ("Fikir", "Şehir pazarı + para", ".edu.tr + ücretsiz/takas"),
            ("Teslim", "Ev adresi / kargo", "Kampüs ortak noktalar"),
            ("Auth", "Şifreli e-posta", "Demo OTP + domain kontrolü"),
        ],
        (32, 70, 70),
        line_height=4.8,
    )
    pdf.para("Tam tablo: docs/ai-gunlugu.md (eski satırlar silinmez).")

    pdf.heading("10. Kanıtlar")
    pdf.styled_table(
        [
            ("Kanıt", "Durum"),
            ("Problem cümlesi + hedef kullanıcı", "Tamam"),
            ("3 persona + AI varsayım düzeltmeleri", "Tamam"),
            ("Fikir tablosu", "Tamam"),
            ("Veri modeli users / items / requests", "Tamam"),
            ("Auth akışı (.edu.tr + demo OTP)", "Tamam"),
            ("Wireframe (kagit-screens + prototype.html)", "Tamam"),
            ("AI günlüğü ≥ 3 satır", "Tamam"),
        ],
        (120, 40),
        line_height=4.6,
    )

    pdf.heading("11. Gelecek hafta")
    pdf.para(
        "≥6 ekran akışı, rakip tablosu, mimari (Expo Router + expo-sqlite), "
        "açılış + keşfet + paylaşım + profil — Hafta 2 raporunda tamamlandı."
    )

    pdf.output(OUT)
    print("OK", OUT, OUT.stat().st_size, "pages", pdf.page_no())


if __name__ == "__main__":
    build()
