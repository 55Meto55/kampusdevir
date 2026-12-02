# -*- coding: utf-8 -*-
"""Hafta-3-Rapor.pdf — KampüsDevir (talep, rezervasyon, teslim, güven)."""
from pathlib import Path

from fpdf import FPDF
from fpdf.enums import TableCellFillMode, XPos, YPos
from fpdf.fonts import FontFace
from PIL import Image as PILImage

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
KAGIT = DOCS / "kagit-screens"
OUT = DOCS / "Hafta-3-Rapor.pdf"

ACCENT = (26, 46, 38)
SOFT = (243, 247, 244)
MUTED = (92, 109, 100)
INK = (26, 46, 38)
LINE = (201, 212, 204)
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
            f"KampüsDevir  ·  Haftalık Rapor  ·  Hafta 3  ·  {self.page_no()}/{PAGES}",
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
        self.cell(width, 12, "  Haftalık Rapor  |  Hafta 3", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_fill_color(*SOFT)
        self.set_text_color(*ACCENT)
        self.set_font("Arial", "", 9)
        self.set_x(left)
        self.cell(
            width,
            6,
            "  KampüsDevir  —  talep, rezervasyon, iki taraflı teslim, güven puanı",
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

    def state_box(self):
        left, width = self.l_margin, self.content_w
        y0 = self.get_y()
        self.set_fill_color(*SOFT)
        self.set_draw_color(*LINE)
        self.rect(left, y0, width, 28, style="FD")
        self.set_xy(left + 6, y0 + 8)
        self.set_font("Arial", "B", 10)
        self.set_text_color(*ACCENT)
        self.cell(
            width - 12,
            12,
            "available  →  reserved  →  completed     |     iptal → available     |     start trust = 100",
            align="C",
        )
        self.set_y(y0 + 34)
        self.set_text_color(*INK)


def build():
    pdf = Report()
    pdf.set_margins(16, 14, 16)

    pdf.add_page()
    pdf.header_block()

    pdf.heading("1. Bu hafta hedefim")
    pdf.para(
        "Çekirdek özellik 2: ilana talep, rezervasyon, iki taraflı teslim onayı ve "
        "güven puanı güncellemesi çalışsın; durum makinesi tutarlı olsun."
    )

    pdf.heading("2. Durum makinesi")
    pdf.state_box()
    pdf.styled_table(
        [
            ("Geçiş", "Kim", "Etki"),
            ("available → reserved", "Sahip talebi kabul", "İlan Rezerve; diğer pending kapanır"),
            ("reserved → completed", "İki taraf onay", "Güven her iki tarafa +5"),
            ("reserved → available", "Sebepsiz iptal", "İptal eden −10; ilan müsait"),
            ("completed", "—", "Keşfet birincil akışından çıkar"),
        ],
        (48, 42, 70),
        line_height=5.2,
    )
    pdf.soft_note(
        "Güven kuralları: başlangıç 100 · teslim tamamla +5 (her iki taraf) · "
        "onaylanmış rezervasyonu sebepsiz iptal −10."
    )

    pdf.heading("3. Kanıt ekranları (akış)")
    pdf.phone_row(
        [
            ("04-detay.png", "Talep CTA"),
            ("06-hareketler.png", "Gelen/Giden"),
            ("07-profil.png", "Güven özeti"),
        ],
        height_mm=100,
    )
    pdf.caption("Şekil 1. Detay (talep) · Hareketler (onay/teslim) · Profil (güven puanı)")

    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 3  —  kod kanıtı + engeller")

    pdf.heading("4. Ne tamamlandı? (kod yolları)")
    pdf.styled_table(
        [
            ("Madde", "Kanıt (ekran / kod)"),
            ("Talep oluşturma", "item/[id] · createRequest · requests insert"),
            ("Rezervasyon", "acceptRequest · items.status = reserved"),
            ("İki taraflı teslim", "confirmDelivery · owner+requester flags"),
            ("Güven puanı", "adjustTrust +5/−10 · profil rozeti"),
            ("Durum rozetleri", "Keşfet ItemCard · DESIGN-SYSTEM"),
            ("AI günlüğü ≥6", "docs/ai-gunlugu.md"),
        ],
        (48, 112),
        line_height=5.0,
    )

    pdf.heading("5. Engel / çözüm")
    pdf.styled_table(
        [
            ("Engel", "Çözüm"),
            ("“Room zorunlu” kılavuz dili", "Expo’da expo-sqlite = Room karşılığı"),
            ("Gerçek .edu.tr SMTP", "Demo OTP stub; domain regex yeter"),
            ("Çift onay yarışı", "İki bayrak 1 olunca tek adımda completed"),
            ("Sebepsiz iptal tanımı", "accepted iken iptal = −10; available’a dönüş"),
            ("Ev adresi talepleri (AI)", "Formda alan yok; yalnız kampüs noktaları"),
        ],
        (70, 90),
        line_height=5.0,
    )

    pdf.heading("6. Mimari (özet)")
    pdf.para(
        "UI (Expo Router) → hooks → repository (items / requests / trust) → "
        "expo-sqlite (+ demo OTP stub). Ayrıntı: docs/mimari-diyagram.md · "
        "docs/ajan-tartisma-hafta3.md"
    )

    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 3  —  checklist + gelecek")

    pdf.heading("7. Zorunlu kanıt checklist")
    pdf.styled_table(
        [
            ("Kanıt", "Durum"),
            ("Durum makinesi belgelendi", "Tamam"),
            ("Güven kuralları (+5 / −10 / 100)", "Tamam"),
            ("Talep / rezervasyon / teslim kodu", "Tamam (app/)"),
            ("Hareketler ekranı (gelen/giden)", "Tamam"),
            ("Profil güven puanı", "Tamam"),
            ("Engel/çözüm tablosu", "Tamam"),
            ("AI günlüğü + ajan tartışması H3", "Tamam"),
            ("Cihaz ekran görüntüsü seti", "Wireframe hazır; canlı SS opsiyonel"),
        ],
        (120, 40),
        line_height=4.8,
    )

    pdf.heading("8. Wireframe panosu (Hareketler odağında)")
    pdf.phone_row(
        [
            ("03-kesfet.png", "Keşfet"),
            ("06-hareketler.png", "Hareketler"),
            ("05-paylas.png", "Paylaş"),
        ],
        height_mm=100,
    )
    pdf.caption("Şekil 2. Keşfet · Hareketler · Paylaş")

    pdf.heading("9. Gelecek hafta")
    pdf.para(
        "1) Çekirdek 2 smoke test + canlı ekran SS  "
        "2) AI kod sorgulama  "
        "3) Test planı / ASO hazırlığı (Hafta 5 öncesi)."
    )

    pdf.output(OUT)
    print("OK", OUT, OUT.stat().st_size, "pages", pdf.page_no())


if __name__ == "__main__":
    build()
