#!/usr/bin/env python3
"""Make small WebP copies of the gallery photos and Explore card images.

The gallery grid and the Explore feature cards show these thumbnails; the
gallery viewer and feature pages still open the original files. Run after
adding or replacing gallery photos or feature thumbs:

    python3 tools/build_thumbnails.py

Thumbnails go to assets/thumbs/, mirroring the original path with ".webp"
appended (assets/features/x/page-001.png -> assets/thumbs/features/x/page-001.png.webp).
Existing thumbnails newer than their source are kept. Requires Pillow.
"""
import re
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'thumbs'
LONG_EDGE = 800
QUALITY = 70


def sources():
    gallery = re.findall(r'src: "([^"]+)"', (ROOT / 'data/gallery-manifest.js').read_text())
    features = re.findall(r'"thumb":\s*"([^"]+)"', (ROOT / 'data/features-data.js').read_text())
    return sorted({p for p in gallery + features if p.startswith('assets/') and not p.startswith('assets/thumbs/')})


def thumb_path(src):
    return OUT / (src[len('assets/'):] + '.webp')


def main():
    made = kept = 0
    for src in sources():
        source = ROOT / src
        target = thumb_path(src)
        if target.exists() and target.stat().st_mtime >= source.stat().st_mtime:
            kept += 1
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(source) as image:
            image = ImageOps.exif_transpose(image)
            has_alpha = 'A' in image.getbands() and image.getchannel('A').getextrema()[0] < 255
            image = image.convert('RGBA' if has_alpha else 'RGB')
            image.thumbnail((LONG_EDGE, LONG_EDGE), Image.LANCZOS)
            image.save(target, 'WEBP', quality=QUALITY, method=4)
        made += 1
    print(f'Made {made} thumbnails, kept {kept} up to date.')


if __name__ == '__main__':
    main()
