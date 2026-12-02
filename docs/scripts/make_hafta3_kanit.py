# -*- coding: utf-8 -*-
"""Hafta 3 kanıt PNG + board + demo HTML (wireframe tabanlı)."""
from pathlib import Path
import shutil

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
SRC = DOCS / "kagit-screens"
OUT = DOCS / "kanit"
OUT.mkdir(parents=True, exist_ok=True)

BG = (232, 241, 236)
INK = (26, 46, 38)
MUTED = (92, 109, 100)
WHITE = (255, 255, 255)
FREE = (47, 111, 94)


def font(name, size):
    try:
        return ImageFont.truetype(str(Path(r"C:\Windows\Fonts") / name), size)
    except OSError:
        return ImageFont.load_default()


MAP = [
    ("01-acilis.png", "hafta3-01-acilis.png", "Açılış"),
    ("02-auth.png", "hafta3-02-auth.png", ".edu.tr giriş"),
    ("03-kesfet.png", "hafta3-03-kesfet.png", "Keşfet"),
    ("04-detay.png", "hafta3-04-detay.png", "Detay / talep"),
    ("06-hareketler.png", "hafta3-05-hareketler.png", "Hareketler"),
    ("07-profil.png", "hafta3-06-profil.png", "Profil / güven"),
]


def main():
    for src_name, dst_name, _ in MAP:
        src = SRC / src_name
        if not src.exists():
            raise SystemExit(f"missing {src}")
        shutil.copy2(src, OUT / dst_name)
        print("OK", dst_name)

    # board 3x2
    thumbs = []
    for _, dst_name, label in MAP:
        im = Image.open(OUT / dst_name).convert("RGB")
        im = im.resize((240, 480))
        thumbs.append((im, label))

    board = Image.new("RGB", (1600, 1100), BG)
    d = ImageDraw.Draw(board)
    f_title = font("arialbd.ttf", 28)
    f_sub = font("arial.ttf", 16)
    f_lab = font("arialbd.ttf", 14)
    d.text((40, 28), "KampüsDevir — Hafta 3 kanıt panosu", fill=INK, font=f_title)
    d.text(
        (40, 68),
        "Mertcan Pala · 231903029 · .edu.tr auth · talep/rezervasyon · teslim · güven puanı",
        fill=MUTED,
        font=f_sub,
    )
    for i, (im, label) in enumerate(thumbs):
        x = 40 + (i % 3) * 500
        y = 120 + (i // 3) * 460
        board.paste(im, (x, y))
        d.text((x, y + 490), f"{i+1}. {label}", fill=INK, font=f_lab)

    board_path = OUT / "hafta3-kanit-board.png"
    board.save(board_path)
    print("OK", board_path.name)

    # play hazir placeholder
    play = Image.new("RGB", (1200, 700), BG)
    pd = ImageDraw.Draw(play)
    pd.text((40, 40), "KampüsDevir — Play / EAS hazırlık", fill=INK, font=f_title)
    pd.text((40, 100), "Paket: com.mertcanpala.kampusdevir", fill=MUTED, font=f_sub)
    pd.text((40, 140), "eas.json preview → AAB", fill=MUTED, font=f_sub)
    pd.text((40, 180), "Demo: ornek@alparslan.edu.tr / OTP 123456", fill=FREE, font=f_sub)
    pd.text((40, 240), "Sonraki: eas login → eas build -p android --profile preview", fill=INK, font=f_sub)
    pd.text((40, 300), "İç test SS hedefi: hafta3-play-ic-test.png", fill=MUTED, font=f_sub)
    play.save(OUT / "hafta3-play-hazir.png")
    print("OK hafta3-play-hazir.png")

    html = OUT / "hafta3-demo.html"
    html.write_text(
        """<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <title>KampüsDevir — Hafta 3 kanıt demo</title>
  <style>
    body { font-family: Segoe UI, sans-serif; background:#E8F1EC; color:#1A2E26; margin:24px; }
    h1 { margin:0 0 8px; }
    .meta { color:#5C6D64; margin-bottom:20px; }
    .grid { display:flex; flex-wrap:wrap; gap:16px; }
    figure { margin:0; background:#fff; border:1px solid #C5D4CC; border-radius:12px; padding:10px; width:220px; }
    img { width:200px; height:auto; display:block; border-radius:8px; }
    figcaption { margin-top:8px; font-size:13px; font-weight:600; }
    code { background:#F3F7F4; padding:2px 6px; border-radius:4px; }
  </style>
</head>
<body>
  <h1>KampüsDevir — Hafta 3 kanıt</h1>
  <p class="meta">Mertcan Pala · 231903029 · Demo OTP <code>123456</code></p>
  <div class="grid">
    <figure><img src="hafta3-01-acilis.png" alt="Açılış" /><figcaption>1 Açılış</figcaption></figure>
    <figure><img src="hafta3-02-auth.png" alt="Auth" /><figcaption>2 .edu.tr giriş</figcaption></figure>
    <figure><img src="hafta3-03-kesfet.png" alt="Keşfet" /><figcaption>3 Keşfet</figcaption></figure>
    <figure><img src="hafta3-04-detay.png" alt="Detay" /><figcaption>4 Detay / talep</figcaption></figure>
    <figure><img src="hafta3-05-hareketler.png" alt="Hareketler" /><figcaption>5 Hareketler</figcaption></figure>
    <figure><img src="hafta3-06-profil.png" alt="Profil" /><figcaption>6 Profil / güven</figcaption></figure>
  </div>
  <p class="meta" style="margin-top:24px">Pano: <a href="hafta3-kanit-board.png">hafta3-kanit-board.png</a> · Play notu: <a href="hafta3-play-hazir.png">hafta3-play-hazir.png</a></p>
</body>
</html>
""",
        encoding="utf-8",
    )
    print("OK", html.name)


if __name__ == "__main__":
    main()
