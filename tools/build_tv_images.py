#!/usr/bin/env python3
"""Make the pictures that only the TV page uses (tv/img/).

    python3 tools/build_tv_images.py

Run it again when the farm map changes or when a species in the field guide gets a new lead photo.
Needs Pillow, numpy and node, which reads the field guide's own data files.
"""
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tv" / "img"
PHOTOS = ROOT / "assets" / "field-guide" / "photos"
BIRDS = ROOT / "heard-a-birdy" / "assets"
PAPER = (244, 239, 228)

# The first photograph of every species that lives at Hooke, chosen the way field-guide.js chooses it.
LEAD_PHOTOS = """
global.window = {};
for (const name of ["core", "birds", "mammals", "amphibians-reptiles", "butterflies-moths", "insects", "plants", "fungi", "photos"])
  require(process.cwd() + "/data/field-guide/" + name + ".js");
const leads = {};
for (const item of window.__FIELD_GUIDE__.species) {
  if (item.range === "further" || item.range === "lost") continue;
  const own = item.photos || [], extra = window.__FIELD_GUIDE_PHOTOS__[item.id] || [];
  const lead = (item.leadWithExtraPhotos ? [...extra, ...own] : [...own, ...extra])[0];
  if (lead) leads[item.id] = lead.src;
}
console.log(JSON.stringify(leads));
"""


def fit(source, name, size, centre=(0.5, 0.5), quality=80):
    image = source if isinstance(source, Image.Image) else ImageOps.exif_transpose(Image.open(source))
    path = OUT / f"{name}.webp"
    path.parent.mkdir(parents=True, exist_ok=True)
    ImageOps.fit(image.convert("RGB"), size, Image.LANCZOS, centering=centre).save(path, quality=quality, method=6)


def farm_map():
    """The painted map, without the dark edges that its scan left at the top and bottom."""
    painting = np.asarray(Image.open(ROOT / "assets" / "hooke-farm-watercolour.png").convert("RGB")).copy()
    height = len(painting)
    dark = painting.mean(axis=(1, 2)) < 150
    top = next(y for y in range(height) if not dark[y : y + 6].any()) + 3
    bottom = next(y for y in range(height, 0, -1) if not dark[y - 6 : y].any()) - 3
    if top > 3:
        painting[:top] = painting[top : 2 * top][::-1]
    if bottom < height - 3:
        painting[bottom:] = painting[2 * bottom - height : bottom][::-1]
    Image.fromarray(painting).resize((2560, round(2560 * height / painting.shape[1])), Image.LANCZOS).save(OUT / "map.webp", quality=80, method=6)
    print("map edges painted over:", top, height - bottom)


def night_badger():
    """A stand-in for what an infrared camera might see. The photograph is darkened and tinted."""
    size = (1600, 900)
    grey = ImageOps.fit(Image.open(PHOTOS / "badger-2.webp").convert("L"), size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(1))
    y, x = np.mgrid[0 : size[1], 0 : size[0]]
    lamp = np.clip(1.25 - ((x - 850) / 958) ** 2 - ((y - 392) / 633) ** 2, 0.08, 1)
    noise = np.random.default_rng(4).normal(8, 6, lamp.shape)
    light = np.clip((np.asarray(grey) / 255) ** 1.25 * lamp * 235 + noise, 0, 255)
    Image.fromarray(np.stack([light * 0.86, light * 0.95, light * 0.90], -1).astype(np.uint8)).save(OUT / "badger-night.webp", quality=76, method=6)


def menu_tiles():
    size = (640, 372)
    painting = Image.new("RGB", (800, 465), PAPER)
    branch = Image.open(BIRDS / "hawthorn-perch.webp").convert("RGBA").resize((1500, 500))
    robin = Image.open(BIRDS / "kat" / "robin.webp").convert("RGBA").resize((330, 245))
    painting.paste(branch, (-450, -13), branch)
    painting.paste(robin, (180, 52), robin)
    fit(painting, "tile-painting", size)
    fit(ROOT / "assets" / "arrival" / "farm-watercolour.webp", "tile-farm", size, (0.5, 0.45))
    fit(PHOTOS / "long-tailed-tit-1.webp", "tile-guide", size)
    fit(PHOTOS / "roe-deer-2.webp", "tile-cams", size)

    stops, colours = zip((0, (43, 58, 72)), (110, (43, 58, 72)), (185, (233, 180, 145)), (270, (251, 243, 218)), (440, (251, 243, 218)), (530, (229, 146, 107)), (600, (43, 58, 72)), (640, (43, 58, 72)))
    sky = np.stack([np.interp(np.arange(size[0]), stops, [c[i] for c in colours]) for i in range(3)], -1).astype(np.uint8)
    day = Image.fromarray(np.repeat(sky[None], size[1], 0))
    draw = ImageDraw.Draw(day)
    rows = [("#b98a55", (40, 95, 600)), ("#e4552a", (150, 172, 194, 240, 330, 520, 548)), ("#33363f", (166, 188, 214, 390, 500, 536)), ("#96481f", (200, 226, 262, 350, 450)), ("#2673ad", (232, 258, 300, 410)), ("#c78a0c", (285, 340, 372, 430))]
    for i, (colour, marks) in enumerate(rows):
        for x in marks:
            draw.rounded_rectangle((x - 6, 36 + i * 52, x + 6, 70 + i * 52), 6, fill=colour, outline="#fffdf2", width=2)
    day.save(OUT / "tile-day.webp", quality=86, method=6)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    farm_map()
    night_badger()
    menu_tiles()
    fit(ROOT / "assets/features/old-mill-pond/20231202-_DSF1014.jpg", "view-water", (1600, 900), quality=78)
    fit(ROOT / "assets/features/wildflower-meadow/BD612141-B0A2-45EB-AEC9-7DAA87629720.jpg", "view-meadow", (1600, 900), quality=74)
    leads = json.loads(subprocess.run(["node", "-e", LEAD_PHOTOS], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    for species, source in leads.items():
        fit(ROOT / source, f"species/{species}", (288, 180), quality=72)
    print(len(leads), "species;", round(sum(f.stat().st_size for f in OUT.rglob("*.webp")) / 1e6, 1), "MB in all")


if __name__ == "__main__":
    main()
