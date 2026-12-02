# -*- coding: utf-8 -*-
"""KampüsDevir — düşük sadakat wireframe ekranları (PDF için)."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

DOCS = Path(__file__).resolve().parents[1]
OUT = DOCS / "kagit-screens"
OUT.mkdir(parents=True, exist_ok=True)

BG = (232, 241, 236)
INK = (26, 46, 38)
MUTED = (92, 109, 100)
SOFT = (243, 247, 244)
LINE = (201, 212, 204)
FREE = (47, 111, 94)
SWAP = (184, 107, 43)
WHITE = (255, 255, 255)
FREE_BG = (220, 235, 228)
SWAP_BG = (246, 232, 218)

W, H = 390, 780


def font(name, size):
    try:
        return ImageFont.truetype(str(Path(r"C:\Windows\Fonts") / name), size)
    except OSError:
        return ImageFont.load_default()


def rounded(d, xy, r, fill=None, outline=None, width=1):
    d.rounded_rectangle(xy, radius=r, fill=fill, outline=outline, width=width)


def phone_base(title):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    f_h = font("arialbd.ttf", 20)
    f_b = font("arialbd.ttf", 14)
    f_s = font("arial.ttf", 12)
    f_xs = font("arial.ttf", 11)
    rounded(d, [8, 8, W - 8, H - 8], 28, fill=WHITE, outline=INK, width=3)
    rounded(d, [W * 0.32, 18, W * 0.68, 30], 6, fill=INK)
    d.text((24, 36), "9:41", fill=MUTED, font=f_xs)
    d.text((24, 56), title, fill=INK, font=f_h)
    d.line([24, 86, W - 24, 86], fill=LINE, width=1)
    return img, d, (f_h, f_b, f_s, f_xs)


def chip(d, x, y, label, fonts, on=False):
    f_s = fonts[2]
    tw = d.textlength(label, font=f_s) + 18
    rounded(
        d,
        [x, y, x + tw, y + 26],
        8,
        fill=INK if on else WHITE,
        outline=INK if on else LINE,
        width=1,
    )
    d.text((x + 9, y + 6), label, fill=WHITE if on else INK, font=f_s)
    return tw + 6


def card(d, x, y, w, title, meta, fonts, kind="free"):
    f_b, f_s, f_xs = fonts[1], fonts[2], fonts[3]
    h = 72
    bar = FREE if kind == "free" else SWAP
    badge_bg = FREE_BG if kind == "free" else SWAP_BG
    badge = "ÜCRETSİZ" if kind == "free" else "TAKAS"
    rounded(d, [x, y, x + w, y + h], 12, fill=WHITE, outline=LINE, width=1)
    d.rectangle([x, y, x + 5, y + h], fill=bar)
    bw = d.textlength(badge, font=f_xs) + 10
    rounded(d, [x + 14, y + 10, x + 14 + bw, y + 26], 4, fill=badge_bg)
    d.text((x + 19, y + 11), badge, fill=bar, font=f_xs)
    d.text((x + 14, y + 32), title, fill=INK, font=f_b)
    d.text((x + 14, y + 52), meta, fill=MUTED, font=f_xs)
    return h + 10


def tab_bar(d, labels, active, fonts):
    f_s = fonts[2]
    y = H - 70
    rounded(d, [16, y, W - 16, H - 20], 14, fill=WHITE, outline=LINE, width=1)
    n = len(labels)
    tw = (W - 48) / n
    for i, t in enumerate(labels):
        tx = 24 + i * tw
        col = INK if i == active else MUTED
        if i == active:
            d.rectangle([tx + tw * 0.2, y + 8, tx + tw * 0.8, y + 10], fill=INK)
        mid = tx + (tw - d.textlength(t, font=f_s)) / 2
        d.text((mid, y + 18), t, fill=col, font=f_s)


def save(name, img):
    path = OUT / name
    img.save(path, "PNG")
    print("OK", path)


def make_all():
    fonts = None

    # 01 açılış
    img, d, fonts = phone_base("KampüsDevir")
    f_h, f_b, f_s, f_xs = fonts
    d.text((24, 110), "Kampüste ücretsiz\npaylaşım ve takas", fill=INK, font=f_h)
    d.text((24, 170), ".edu.tr doğrulamalı kapalı ağ", fill=MUTED, font=f_s)
    for i, t in enumerate([".edu.tr doğrulama", "Ücretsiz veya takas", "Güven puanı"]):
        y = 210 + i * 48
        rounded(d, [24, y, W - 24, y + 40], 10, fill=SOFT, outline=LINE, width=1)
        d.text((36, y + 12), t, fill=INK, font=f_b)
    rounded(d, [24, H - 140, W - 24, H - 92], 12, fill=INK)
    tw = d.textlength("Keşfetmeye başla", font=f_b)
    d.text(((W - tw) / 2, H - 126), "Keşfetmeye başla", fill=WHITE, font=f_b)
    save("01-acilis.png", img)

    # 02 auth
    img, d, fonts = phone_base(".edu.tr Giriş")
    f_h, f_b, f_s, f_xs = fonts
    d.text((24, 110), "Kampüs doğrulama", fill=INK, font=f_b)
    d.text((24, 136), "Yalnız .edu.tr e-posta", fill=MUTED, font=f_s)
    rounded(d, [24, 170, W - 24, 210], 10, fill=SOFT, outline=LINE, width=1)
    d.text((36, 182), "ornek@alparslan.edu.tr", fill=MUTED, font=f_s)
    rounded(d, [24, 228, W - 24, 268], 10, fill=SOFT, outline=LINE, width=1)
    d.text((36, 240), "OTP: 123456", fill=MUTED, font=f_s)
    rounded(d, [24, 290, W - 24, 338], 12, fill=FREE)
    tw = d.textlength("Doğrula", font=f_b)
    d.text(((W - tw) / 2, 304), "Doğrula", fill=WHITE, font=f_b)
    save("02-auth.png", img)

    # 03 keşfet
    img, d, fonts = phone_base("Keşfet")
    f_h, f_b, f_s, f_xs = fonts
    rounded(d, [24, 100, 180, 126], 8, fill=FREE_BG)
    d.text((34, 106), "alparslan.edu.tr", fill=FREE, font=f_xs)
    rounded(d, [24, 138, W - 24, 174], 10, fill=SOFT, outline=LINE, width=1)
    d.text((36, 148), "Başlık, ders kodu ara…", fill=MUTED, font=f_s)
    x = 24
    for i, lab in enumerate(["Tümü", "Ücretsiz", "Takas", "Kitap"]):
        x += chip(d, x, 188, lab, fonts, on=(i == 0))
    y = 230
    y += card(d, 24, y, W - 48, "Diferansiyel notları", "Kütüphane · güven 105", fonts, "free")
    y += card(d, 24, y, W - 48, "USB-C hub", "Fakülte · güven 100", fonts, "swap")
    y += card(d, 24, y, W - 48, "Masa lambası", "Yemekhane · Müsait", fonts, "free")
    tab_bar(d, ["Keşfet", "Paylaş", "Hareket", "Profil"], 0, fonts)
    save("03-kesfet.png", img)

    # 04 detay
    img, d, fonts = phone_base("Paylaşım")
    f_h, f_b, f_s, f_xs = fonts
    rounded(d, [24, 100, 110, 126], 6, fill=FREE_BG)
    d.text((34, 106), "ÜCRETSİZ", fill=FREE, font=f_xs)
    d.text((24, 140), "USB-C adaptör", fill=INK, font=f_h)
    d.text((24, 172), "Elektronik · Az kullanılmış", fill=MUTED, font=f_s)
    d.text((24, 200), "Teslim: Merkez Kütüphane önü", fill=INK, font=f_s)
    d.text((24, 228), "Zeynep Kaya · güven 105", fill=MUTED, font=f_s)
    rounded(d, [24, 270, W - 24, 330], 10, fill=SOFT, outline=LINE, width=1)
    d.text((36, 282), "Talep notu / takas teklifi…", fill=MUTED, font=f_s)
    rounded(d, [24, 350, W - 24, 398], 12, fill=INK)
    tw = d.textlength("Talep Gönder", font=f_b)
    d.text(((W - tw) / 2, 364), "Talep Gönder", fill=WHITE, font=f_b)
    save("04-detay.png", img)

    # 05 paylaş
    img, d, fonts = phone_base("Paylaş")
    f_h, f_b, f_s, f_xs = fonts
    for i, (lab, val) in enumerate(
        [
            ("Başlık", "Örn. USB-C adaptör"),
            ("Durum notu", "İyi, az kullanılmış…"),
            ("Teslim noktası", "Kütüphane önü"),
        ]
    ):
        y = 110 + i * 70
        d.text((24, y), lab, fill=MUTED, font=f_xs)
        rounded(d, [24, y + 18, W - 24, y + 54], 10, fill=SOFT, outline=LINE, width=1)
        d.text((36, y + 28), val, fill=MUTED, font=f_s)
    y = 330
    for i, (lab, on) in enumerate([("Ücretsiz", True), ("Takas", False)]):
        x = 24 + i * 170
        rounded(d, [x, y, x + 150, y + 40], 10, fill=INK if on else WHITE, outline=LINE, width=1)
        col = WHITE if on else INK
        tw = d.textlength(lab, font=f_b)
        d.text((x + (150 - tw) / 2, y + 12), lab, fill=col, font=f_b)
    rounded(d, [24, 400, W - 24, 448], 12, fill=FREE)
    tw = d.textlength("Yayınla", font=f_b)
    d.text(((W - tw) / 2, 414), "Yayınla", fill=WHITE, font=f_b)
    tab_bar(d, ["Keşfet", "Paylaş", "Hareket", "Profil"], 1, fonts)
    save("05-paylas.png", img)

    # 06 hareketler
    img, d, fonts = phone_base("Hareketler")
    f_h, f_b, f_s, f_xs = fonts
    for i, (lab, on) in enumerate([("Gelen", True), ("Giden", False)]):
        x = 24 + i * 170
        rounded(d, [x, 100, x + 150, 136], 10, fill=INK if on else WHITE, outline=LINE, width=1)
        col = WHITE if on else INK
        tw = d.textlength(lab, font=f_b)
        d.text((x + (150 - tw) / 2, 110), lab, fill=col, font=f_b)
    y = 160
    for title, st, actions in [
        ("USB-C hub · Emre", "Beklemede", "Onayla / Reddet"),
        ("Masa lambası · Elif", "Onaylandı", "Teslim edildi"),
    ]:
        rounded(d, [24, y, W - 24, y + 88], 12, fill=WHITE, outline=LINE, width=1)
        d.text((36, y + 12), title, fill=INK, font=f_b)
        d.text((36, y + 36), st, fill=MUTED, font=f_s)
        d.text((36, y + 58), actions, fill=FREE, font=f_xs)
        y += 100
    tab_bar(d, ["Keşfet", "Paylaş", "Hareket", "Profil"], 2, fonts)
    save("06-hareketler.png", img)

    # 07 profil
    img, d, fonts = phone_base("Profil")
    f_h, f_b, f_s, f_xs = fonts
    rounded(d, [24, 110, W - 24, 220], 14, fill=SOFT, outline=LINE, width=1)
    d.text((40, 128), "Mertcan Pala", fill=INK, font=f_h)
    d.text((40, 158), "ornek@alparslan.edu.tr", fill=MUTED, font=f_s)
    d.text((40, 184), "Güven 100  ·  Teslim 0", fill=FREE, font=f_b)
    d.text((24, 246), "Paylaşımlarım", fill=INK, font=f_b)
    y = 276
    y += card(d, 24, y, W - 48, "Ders kitabı", "Müsait · Kütüphane", fonts, "free")
    tab_bar(d, ["Keşfet", "Paylaş", "Hareket", "Profil"], 3, fonts)
    save("07-profil.png", img)

    # board
    board = Image.new("RGB", (1600, 980), BG)
    bd = ImageDraw.Draw(board)
    f_title = font("arialbd.ttf", 28)
    bd.text((40, 28), "KampüsDevir — Hafta 1–2 wireframe panosu", fill=INK, font=f_title)
    files = [
        "01-acilis.png",
        "02-auth.png",
        "03-kesfet.png",
        "04-detay.png",
        "05-paylas.png",
        "06-hareketler.png",
    ]
    for i, fname in enumerate(files):
        im = Image.open(OUT / fname).resize((240, 480))
        x = 40 + (i % 6) * 255
        y = 90
        board.paste(im, (x, y))
    board.save(DOCS / "kagit-tasarim.png")
    board.convert("RGB").save(DOCS / "kagit-tasarim.jpg", quality=90)
    print("OK board", DOCS / "kagit-tasarim.png")


if __name__ == "__main__":
    make_all()
