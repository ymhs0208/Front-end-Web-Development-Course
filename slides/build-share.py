"""Build the shareable single-file deck from index.html.

    python3 slides/build-share.py

- Removes the inline-editing feature (everything between EDITOR:START / EDITOR:END markers).
- Embeds every image from assets/ as a data URI, so the output is ONE file that can be sent
  by LINE / email or uploaded anywhere. Each image is stored once and reused by script.
- Output: slides/金庫防爆特攻隊-分享版.html
"""
import base64
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / "index.html"
OUT = HERE / "金庫防爆特攻隊-分享版.html"

html = SRC.read_text(encoding="utf-8")

# 1. Strip the editor (CSS, HTML and JS blocks).
html = re.sub(r"/\* EDITOR:START \*/.*?/\* EDITOR:END \*/\n?", "", html, flags=re.S)
html = re.sub(r"<!-- EDITOR:START -->.*?<!-- EDITOR:END -->\n?", "", html, flags=re.S)
html = html.replace(" data-edit", "")

# 2. Swap <img src="assets/x.webp"> for data-img="x.webp", filled from one map of data URIs.
names = sorted(set(re.findall(r'src="assets/([^"]+)"', html)))
html = re.sub(r'src="assets/([^"]+)"', r'data-img="\1"', html)
mime = {"webp": "image/webp", "png": "image/png", "jpg": "image/jpeg"}
images = {
    n: f"data:{mime[n.rsplit('.', 1)[1]]};base64," + base64.b64encode((HERE / "assets" / n).read_bytes()).decode()
    for n in names
}
loader = (
    "<script>\n/* Embedded images (each stored once) */\n{\nconst IMAGES = "
    + "{"
    + ",".join(f'"{n}":"{uri}"' for n, uri in images.items())
    + "};\ndocument.querySelectorAll('img[data-img]').forEach(img => { img.src = IMAGES[img.dataset.img]; });\n}\n</script>\n"
)
html = html.replace("<script>\n/* ===", loader + "<script>\n/* ===", 1)

# 3. Search description for the hosted copy.
meta = (
    '<meta name="claude:search" content="A ten-slide presentation about an anti-scam practice website '
    'for older people, in a bold brutalist pixel style on a blue grid sky. Viewers click the arrow '
    'buttons or use the arrow keys to move through slides about scam types, practice money, spaced '
    'review, senior-friendly reading and the SDGs it supports.">'
)
html = re.sub(r"(<title>.*?</title>)", r"\1\n" + meta, html, count=1)

OUT.write_text(html, encoding="utf-8")
print(f"{OUT.name}: {OUT.stat().st_size / 1024:.0f} KB, {len(images)} images embedded")
