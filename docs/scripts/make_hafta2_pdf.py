# -*- coding: utf-8 -*-
"""Hafta-2-Rapor.pdf — KampüsDevir (ekran akışı, rakip, mimari, HCI)."""
from pathlib import Path

from fpdf import FPDF
from fpdf.enums import TableCellFillMode, XPos, YPos
from fpdf.fonts import FontFace
from PIL import Image as PILImage

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
KAGIT = DOCS / "kagit-screens"
OUT = DOCS / "Hafta-2-Rapor.pdf"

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
            f"KampüsDevir  ·  Haftalık Rapor  ·  Hafta 2  ·  {self.page_no()}/{PAGES}",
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
        self.cell(width, 12, "  Haftalık Rapor  |  Hafta 2", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_fill_color(*SOFT)
        self.set_text_color(*ACCENT)
        self.set_font("Arial", "", 9)
        self.set_x(left)
        self.cell(
            width,
            6,
            "  KampüsDevir  —  ekran akışı, rakip, mimari, HCI, açılış",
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

    def arch_row(self):
        left, width = self.l_margin, self.content_w
        parts = ["UI (Router)", "Hooks", "Repository", "expo-sqlite", "OTP stub"]
        gap = 3
        n = len(parts)
        bw = (width - gap * (n - 1)) / n
        h = 11
        y = self.get_y()
        for i, label in enumerate(parts):
            x = left + i * (bw + gap)
            shade = 26 + i * 16
            self.set_fill_color(shade, min(46 + i * 12, 120), min(38 + i * 10, 110))
            self.set_xy(x, y)
            self.set_font("Arial", "B", 8.5)
            self.set_text_color(255, 255, 255)
            self.cell(bw, h, label, align="C", fill=True)
            if i < n - 1:
                self.set_draw_color(*ACCENT)
                self.line(x + bw, y + h / 2, x + bw + gap, y + h / 2)
        self.set_y(y + h + 4)
        self.set_text_color(*INK)

    def phone_row(self, thumbs, height_mm=100):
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
        "Ekran akışını, rakip farkını ve mimari seçimini sabitlemek; açılış + keşfet + "
        "paylaşım + profil HCI kararlarını wireframe ve uygulama iskeleti ile göstermek."
    )

    pdf.heading("2. Ekran akışı (≥6)")
    pdf.para(
        "Akış: Açılış → .edu.tr OTP → Keşfet / Paylaş / Hareketler / Profil → Detay → (Hafta 3) Talep. "
        "Alt gezinme dört sekme."
    )
    pdf.phone_row(
        [
            ("01-acilis.png", "1 · Açılış"),
            ("02-auth.png", "2 · Auth"),
            ("03-kesfet.png", "3 · Keşfet"),
        ],
        height_mm=105,
    )
    pdf.caption("Şekil 1a. Açılış · .edu.tr giriş · Keşfet")

    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 2  —  ekranlar (devam) + rakipler")

    pdf.heading("2. Ekran akışı — devam")
    pdf.phone_row(
        [
            ("04-detay.png", "4 · Detay"),
            ("05-paylas.png", "5 · Paylaş"),
            ("07-profil.png", "6 · Profil"),
        ],
        height_mm=105,
    )
    pdf.caption(
        "Şekil 1b. Detay · Paylaş · Profil. Yedek: design/prototype.html · docs/kagit-tasarim.png"
    )

    pdf.heading("3. Rakipler ve fark")
    pdf.styled_table(
        [
            ("Uygulama / kanal", "Ne yapıyor", "Zayıf yön"),
            ("Sahibinden / Letgo", "İkinci el satış", "Kampüs kapalı ağ yok; adres/kargo"),
            ("WhatsApp öğrenci grupları", "Hızlı duyuru", "Mesaj kaybolur; durum yok"),
            ("Üniversite Facebook grupları", "Duyuru duvarı", "Teslim belirsiz; moderasyon zayıf"),
        ],
        (48, 52, 60),
        line_height=5.4,
    )
    pdf.soft_note(
        "Fark: KampüsDevir .edu.tr doğrulamalı kapalı ağ + kampüs teslim noktası zorunlu + "
        "güven puanı; ev adresi yok; Ücretsiz / Takas (para yok)."
    )

    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 2  —  mimari, HCI, kanıtlar")

    pdf.heading("4. Mimari seçimi")
    pdf.para(
        "Seçim: Expo SDK 58 · TypeScript · Expo Router (Stack + Tabs) · expo-sqlite "
        "(Room karşılığı) · demo OTP. Config yoksa tamamen lokal demo."
    )
    pdf.arch_row()
    pdf.styled_table(
        [
            ("Seçenek", "Artı", "Eksi"),
            ("Expo + sqlite", "Tek dil, hızlı MVP", "Çok cihaz senkron yok (demo)"),
            ("Native Room + API", "Tam kontrol", "Backend süresi"),
            ("Yalnız AsyncStorage", "Basit", "İlişkisel şema zayıf"),
        ],
        (42, 58, 60),
        line_height=5.2,
    )

    pdf.heading("5. HCI kararları")
    pdf.para(
        "Filtre çipleri (Tümü / Ücretsiz / Takas / kategori); durum rozetleri "
        "(Müsait / Rezerve / Teslim Edildi); teslim noktası zorunlu; ev adresi alanı yok; "
        "dokunma ≥48dp; Source Sans 3; WCAG AA. Ayrıntı: docs/hci-shneiderman.md"
    )

    pdf.heading("6. Kanıt checklist")
    pdf.styled_table(
        [
            ("Kanıt", "Durum"),
            ("≥6 ekran akışı + wireframe görselleri", "Tamam"),
            ("Rakip tablosu + tek cümlelik fark", "Tamam"),
            ("Mimari: Expo Router + expo-sqlite + demo OTP", "Tamam"),
            ("HCI: filtre, rozet, teslim noktası, adres yok", "Tamam"),
            ("design/prototype.html + DESIGN-SYSTEM", "Tamam"),
            ("AI günlüğü satırları", "Tamam"),
        ],
        (130, 30),
        line_height=4.6,
    )

    pdf.heading("7. Gelecek hafta")
    pdf.para(
        "Talep → rezervasyon → iki taraflı teslim onayı → güven puanı (+5 / −10); "
        "durum makinesi available → reserved → completed."
    )

    pdf.output(OUT)
    print("OK", OUT, OUT.stat().st_size, "pages", pdf.page_no())


if __name__ == "__main__":
    build()
