"""
Turn the raccoon's rendered layers into web assets.

    python build-mascot-assets.py LAYERS_DIR

For each layer PNG (720 x 720, the full 120-unit rig square), crop to the
pixels it actually uses, save it as WebP with alpha, and record where the crop
sits in rig units. The app draws each crop at that box, so everything lines
up exactly as rendered, at a fraction of the download size.
"""

import json
import sys
from pathlib import Path

from PIL import Image

LAYERS = ["tail", "body", "armL", "armR", "head", "eyes", "pupils"]
SRC = Path(sys.argv[1])
WEB = Path(__file__).resolve().parent.parent
OUT_IMG = WEB / "public" / "mascot"
OUT_JSON = WEB / "src" / "components" / "ui" / "mascot-layers.json"
PAD = 6  # px of margin so soft fur tips are never clipped

OUT_IMG.mkdir(parents=True, exist_ok=True)
manifest = {}
total = 0
for name in LAYERS:
    im = Image.open(SRC / f"raccoon-{name}.png").convert("RGBA")
    size = im.width
    # Ignore near-invisible fringe so stray single fur pixels don't bloat the crop.
    alpha = im.getchannel("A").point(lambda a: 255 if a > 6 else 0)
    l, t, r, b = alpha.getbbox()
    l, t = max(0, l - PAD), max(0, t - PAD)
    r, b = min(size, r + PAD), min(size, b + PAD)
    crop = im.crop((l, t, r, b))
    path = OUT_IMG / f"{name}.webp"
    crop.save(path, "WEBP", quality=82, method=6, alpha_quality=90)
    total += path.stat().st_size
    unit = 120 / size
    manifest[name] = {
        "href": f"mascot/{name}.webp",
        "x": round(l * unit, 3),
        "y": round(t * unit, 3),
        "w": round((r - l) * unit, 3),
        "h": round((b - t) * unit, 3),
    }
    print(f"{name:7} crop {r - l:4}x{b - t:<4} -> {path.stat().st_size:7} bytes")

OUT_JSON.write_text(json.dumps(manifest, indent=2) + "\n")
print(f"total {total} bytes; manifest -> {OUT_JSON}")
