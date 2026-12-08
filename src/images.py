"""Turns the V9 pictures into responsive WebP files in docs/assets/img/v9 and records them in src/images.json.

    python3 src/images.py <folder-with-strips>

The folder holds each picture as horizontal strips named <name>-00.png, <name>-01.png, ... (exported from the
Figma file "OneIWS Website V9"); a single <name>-00.png is a whole picture. Needs Pillow."""
import glob, json, os, re, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "docs", "assets", "img", "v9")
WIDTHS = {"earth": [960, 1920], "founder": [240], "about": [600, 1200], "smb-team": [800, 1600], "corridor": [800, 1599], "cta-team": [800, 1599],
          "manifesto": [800, 1599], "stage-1": [600, 1200], "stage-2": [600, 1200], "stage-3": [600, 1200], "stage-4": [600, 1200]}
CARD = [450, 900]  # card-*
QUALITY = {"earth": 72}

src = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
names = sorted({re.sub(r"-\d\d\.png$", "", os.path.basename(f)) for f in glob.glob(os.path.join(src, "*-[0-9][0-9].png"))})
manifest = {}
for n in names:
    parts = sorted(glob.glob(os.path.join(src, n + "-[0-9][0-9].png")))
    ims = [Image.open(p).convert("RGB") for p in parts]
    W = ims[0].width
    full = Image.new("RGB", (W, sum(i.height for i in ims)))
    y = 0
    for i in ims:
        full.paste(i, (0, y)); y += i.height
    widths = [w for w in (WIDTHS.get(n) or (CARD if n.startswith("card-") else [800, W])) if w <= W]
    for w in widths:
        im = full if w == W else full.resize((w, round(full.height * w / W)), Image.LANCZOS)
        im.save(os.path.join(OUT, f"{n}-{w}.webp"), "WEBP", quality=QUALITY.get(n, 78), method=6)
    manifest[n] = {"w": W, "h": full.height, "widths": widths}
    print(n, full.size, widths, sum(os.path.getsize(os.path.join(OUT, f"{n}-{w}.webp")) for w in widths) // 1024, "KB")
json.dump(manifest, open(os.path.join(HERE, "images.json"), "w"), indent=1)
