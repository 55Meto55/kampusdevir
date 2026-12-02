# -*- coding: utf-8 -*-
"""Açılış SS + figma-screens + ekran-akisi panosu."""
from pathlib import Path
import shutil

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
SRC = DOCS / "kagit-screens"
DESIGN = ROOT / "design"
FIGMA = DESIGN / "figma-screens"
FIGMA.mkdir(parents=True, exist_ok=True)

BG = (232, 241, 236)
INK = (26, 46, 38)
MUTED = (92, 109, 100)


def font(name, size):
    try:
        return ImageFont.truetype(str(Path(r"C:\Windows\Fonts") / name), size)
    except OSError:
        return ImageFont.load_default()


MAP = [
    ("01-acilis.png", "01-acilis.png"),
    ("02-auth.png", "02-auth.png"),
    ("03-kesfet.png", "03-kesfet.png"),
    ("04-detay.png", "04-detay.png"),
    ("05-paylas.png", "05-paylas.png"),
    ("06-hareketler.png", "06-hareketler.png"),
    ("07-profil.png", "07-profil.png"),
]


def main():
    # açılış kanıtı
    acilis = SRC / "01-acilis.png"
    if not acilis.exists():
        raise SystemExit("missing wireframe 01-acilis.png — run make_wireframes.py first")
    shutil.copy2(acilis, DOCS / "acilis-ekrani.png")
    print("OK docs/acilis-ekrani.png")

    for src_name, dst_name in MAP:
        src = SRC / src_name
        if src.exists():
            shutil.copy2(src, FIGMA / dst_name)
            print("OK figma-screens/", dst_name)

    # 6'lı akış panosu
    files = [
        "01-acilis.png",
        "02-auth.png",
        "03-kesfet.png",
        "04-detay.png",
        "05-paylas.png",
        "06-hareketler.png",
    ]
    labels = ["Açılış", "Giriş", "Keşfet", "Detay", "Paylaş", "Hareketler"]
    board = Image.new("RGB", (1680, 720), BG)
    d = ImageDraw.Draw(board)
    f_title = font("arialbd.ttf", 26)
    f_lab = font("arialbd.ttf", 14)
    d.text((36, 24), "KampüsDevir — ekran akışı (Figma yedek)", fill=INK, font=f_title)
    d.text((36, 58), "Mertcan Pala · 231903029", fill=MUTED, font=f_lab)
    for i, (fname, label) in enumerate(zip(files, labels)):
        im = Image.open(FIGMA / fname).convert("RGB").resize((240, 520))
        x = 36 + i * 270
        y = 100
        board.paste(im, (x, y))
        d.text((x, y + 530), f"{i+1}. {label}", fill=INK, font=f_lab)
    out = DESIGN / "ekran-akisi.png"
    board.save(out)
    print("OK", out)


if __name__ == "__main__":
    main()
