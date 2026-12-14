"""Render the images the PPTX needs into an output folder.

    python3 make_assets.py <slides/assets folder> <output folder>

Needs Pillow and qrcode (pip install "qrcode[pil]" Pillow).
Pixel sprites use the same art and palette as dist/js/components/pixel-art.js.
"""
import sys
from pathlib import Path

import qrcode
from PIL import Image, ImageDraw

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
SITE_URL = "https://ymhs0208.github.io/Front-end-Web-Development-Course/"

PAL = {"k": "#1b1d3a", "w": "#ffffff", "y": "#ffd23f", "o": "#ff8a1f", "r": "#e8463a", "g": "#3fbf6b",
       "t": "#23865a", "b": "#3d5ad8", "l": "#9fd3ff", "n": "#9a6a43"}
SPRITES = {
    "coin": ["...kkkkkk...", "..kyyyyyyk..", ".kyywwyyyyk.", "kyywyyyyyyok", "kyyyykkyyyok", "kyyykyyyyyok", "kyyyykkyyyok", "kyyyyyykyyok", "kyyyykkyyyok", ".kyyyyyyyok.", "..kooooook..", "...kkkkkk..."],
    "lock": ["...kkkkkk...", "..kk....kk..", "..k......k..", "..k......k..", "kkkkkkkkkkkk", "kyyyyyyyyyyk", "kyyyykkyyyyk", "kyyyykkyyyyk", "kyyyyykyyyyk", "kyyyyyyyyyyk", "kooooooooook", "kkkkkkkkkkkk"],
    "check": ["kkkkkkkkkkkk", "kggggggggggk", "kggggggggwgk", "kgggggggwwgk", "kgwgggggwggk", "kgwwgggwwggk", "kggwwgwwgggk", "kgggwwwggggk", "kggggwgggggk", "kggggggggggk", "kttttttttttk", "kkkkkkkkkkkk"],
    "cross": ["kkkkkkkkkkkk", "krrrrrrrrrrk", "krwwrrrrwwrk", "krrwwrrwwrrk", "krrrwwwwrrrk", "krrrrwwrrrrk", "krrrwwwwrrrk", "krrwwrrwwrrk", "krwwrrrrwwrk", "krrrrrrrrrrk", "kkkkkkkkkkkk", "kkkkkkkkkkkk"],
    "phone": ["..kkkkkkkk..", "..kwwwwwwk..", "..kbbbbbbk..", "..kbllllbk..", "..kblbblbk..", "..kbllllbk..", "..kbbbbbbk..", "..kbggggbk..", "..kbggggbk..", "..kbbbbbbk..", "..kwwkkwwk..", "..kkkkkkkk.."],
    "line": [".kkkkkkkkkk.", "kggggggggggk", "kgwwwwwwwwgk", "kggggggggggk", "kgwwwwwwgggk", "kggggggggggk", "kggggggggggk", ".kkkggkkkkk.", "...kgk......", "...kk.......", "............", "............"],
    "shop": ["....kkkk....", "...k....k...", "...k....k...", "kkkkkkkkkkkk", "kooooooooook", "koowoooowook", "kooooooooook", "kooooooooook", "kooyyyyyyook", "kooooooooook", "krrrrrrrrrrk", "kkkkkkkkkkkk"],
    "grid": ["kkkkk..kkkkk", "kyyyk..koook", "kyyyk..koook", "kyyyk..koook", "kkkkk..kkkkk", "............", "............", "kkkkk..kkkkk", "kgggk..kbbbk", "kgggk..kbbbk", "kgggk..kbbbk", "kkkkk..kkkkk"],
    "magnifier": ["..kkkk......", ".kllllk.....", "klwwlllk....", "klwllllk....", "kllllllk....", "kllllllk....", ".kllllkyk...", "..kkkkkyyk..", "......kyyyk.", ".......kyyok", "........kok.", ".........k.."],
    "heart": ["..kk....kk..", ".krrk..krrk.", "krrrrkkrrrrk", "krwrrrrrrrrk", "krrrrrrrrrrk", ".krrrrrrrrk.", "..krrrrrrk..", "...krrrrk...", "....krrk....", ".....kk.....", "............", "............"],
    "book": ["............", "kkkkk..kkkkk", "kwwwwkkwwwwk", "kwkkwkkwkkwk", "kwwwwkkwwwwk", "kwkkwkkwkkwk", "kwwwwkkwwwwk", "kwwwwkkwwwwk", "kkkkkkkkkkkk", ".kbbbbbbbbk.", "..kkkkkkkk..", "............"],
    "speaker": ["......kk.....", ".....kyk..k..", "....kyyk...k.", "kkkkyyyk.k..k", "kyyyyyyk..k.k", "kyyyyyyk..k.k", "kyyyyyyk..k.k", "kkkkyyyk.k..k", "....kyyk...k.", ".....kyk..k..", "......kk.....", "............."],
    "arrow": [".......kk.....", ".......kyk....", "kkkkkkkkyyk...", "kyyyyyyyyyyk..", "kyyyyyyyyyyyk.", "kyyyyyyyyyyk..", "kkkkkkkkyyk...", ".......kyk....", ".......kk....."],
    "cloud": ["....wwww........", "..wwwwwwww..ww..", ".wwwwwwwwwwwwww.", "wwwwwwwwwwwwwwww"],
}

for name, rows in SPRITES.items():
    px = 24
    im = Image.new("RGBA", (len(rows[0]) * px, len(rows) * px), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != ".":
                d.rectangle([x * px, y * px, x * px + px - 1, y * px + px - 1], fill=PAL[c])
    im.save(OUT / f"{name}.png")

# Blue pixel-sky background with a 48px grid (white at ~7% over the sky colour).
bg = Image.new("RGB", (1920, 1080), "#3f57d9")
d = ImageDraw.Draw(bg)
for x in range(0, 1920, 48):
    d.rectangle([x, 0, x + 2, 1079], fill=(85, 105, 222))
for y in range(0, 1080, 48):
    d.rectangle([0, y, 1919, y + 2], fill=(85, 105, 222))
bg.save(OUT / "bg-grid.png")

# Street + mascots from the HTML deck's assets (webp → png for PowerPoint).
for f in ["home-mascot-cat", "home-mascot-shiba", "home-mascot-bear", "taichung-street"]:
    Image.open(SRC / f"{f}.webp").save(OUT / f"{f}.png")

# Website QR code (ink on white).
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0, box_size=20)
qr.add_data(SITE_URL)
qr.make(fit=True)
qr.make_image(fill_color="#1b1d3a", back_color="white").save(OUT / "qr.png")
print("assets ready in", OUT)
