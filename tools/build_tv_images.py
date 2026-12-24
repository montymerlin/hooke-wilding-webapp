#!/usr/bin/env python3
"""Make the pictures that only the TV page uses (tv/img/).

    python3 tools/build_tv_images.py

Run it again when the farm map changes or when a species in the field guide gets a new lead photo.
Needs Pillow, numpy, opencv-python-headless and node, which reads the field guide's own data files.
"""
import json
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

from build_tv_films import sheet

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


def noise(size, scale, seed, stretch=1.0):
    """Soft random hills between about -1 and 1. A stretch above 1 draws them out sideways, like a wide brush."""
    rng, (w, h) = np.random.default_rng(seed), size
    total = np.zeros((h, w), np.float32)
    for octave in range(4):
        step = scale / 2**octave
        grid = rng.normal(0, 1, (int(h / step) + 4, int(w / (step * stretch)) + 4)).astype(np.float32)
        total += cv2.resize(grid, (w + int(2 * step), h + int(2 * step)), interpolation=cv2.INTER_CUBIC)[:h, :w] * 0.5**octave
    return total / total.std() / 2


def wash(size, colour, centre, reach, strength, seed, stretch=1.0, edge=0.0):
    """One pool of watercolour: how much of each colour of light it lets through. Pigment gathers at a drying edge."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x += noise(size, 420, seed, stretch) * 170 + noise(size, 90, seed + 1, stretch) * 26
    y += noise(size, 420, seed + 2, stretch) * 120 + noise(size, 90, seed + 3, stretch) * 20
    far = np.sqrt(((x - centre[0]) / reach[0]) ** 2 + ((y - centre[1]) / reach[1]) ** 2)
    pool = np.clip(1.15 - far, 0, 1)
    pool = pool * pool * (3 - 2 * pool)
    pool *= 0.86 + 0.3 * noise(size, 240, seed + 4, stretch)
    if edge:
        pool += edge * np.exp(-(((far - 0.72) / 0.022) ** 2)) * np.clip(noise(size, 500, seed + 5) + 0.25, 0, 1)
    grain = 1 + 0.10 * noise(size, 5, seed + 6)  # pigment settling in the tooth of the paper
    amount = np.clip(pool * strength * grain, 0, 1)[..., None]
    return 1 - amount * (1 - np.array(colour, np.float32) / 255)


def paper_and_skies():
    """A plain sheet of the paper the birds are painted on, and four skies washed on to it."""
    size = (1920, 1080)
    painting = cv2.cvtColor(cv2.imread(str(ROOT / "assets/field-guide/paintings/jay.webp")), cv2.COLOR_BGR2RGB)
    painting = cv2.resize(painting, None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC).astype(np.float32)
    plain = np.abs(cv2.GaussianBlur(painting, (0, 0), 2) - np.median(painting[:20], (0, 1))).max(2) < 9
    paper = sheet(painting, plain, size, seed=3, patch=96)
    tooth = paper - paper.mean((0, 1), dtype=np.float64)

    def save(name, picture, quality):
        Image.fromarray(np.clip(picture, 0, 255).astype(np.uint8)).save(OUT / f"{name}.webp", quality=quality, method=6)

    save("paper", np.array([246, 241, 232]) + tooth * 0.8, 86)
    skies = {
        "dawn": ((247, 239, 228), [((244, 168, 120), (1330, 560), (980, 330), 0.62, 11, 2.2, 0.22), ((226, 170, 196), (420, 200), (900, 330), 0.5, 21, 2.0, 0.2), ((250, 214, 130), (1500, 640), (520, 190), 0.5, 31, 2.0, 0.0)]),
        "day": ((246, 241, 230), [((140, 190, 208), (330, 130), (980, 360), 0.62, 41, 1.7, 0.24), ((160, 200, 210), (1330, 60), (640, 210), 0.4, 51, 1.8, 0.16), ((250, 212, 128), (1500, 330), (620, 330), 0.55, 61, 1.3, 0.16)]),
        "dusk": ((243, 229, 214), [((232, 122, 78), (560, 610), (1080, 300), 0.66, 71, 2.6, 0.2), ((126, 104, 156), (1500, 90), (1180, 390), 0.64, 81, 2.0, 0.2), ((240, 170, 120), (1150, 470), (900, 190), 0.36, 91, 2.6, 0.0)]),
        "night": ((92, 113, 134), [((38, 54, 74), (900, 60), (2100, 900), 0.78, 101, 1.6, 0.0), ((44, 62, 84), (260, 760), (1200, 560), 0.6, 111, 1.8, 0.08), ((40, 52, 70), (1500, 980), (1300, 420), 0.7, 121, 1.8, 0.06)]),
    }
    for name, (sheet_colour, washes) in skies.items():
        sky = np.array(sheet_colour, np.float32) + tooth * 0.9
        for wet in washes:
            colour, centre, reach, strength, seed, stretch, edge = wet
            sky *= wash(size, colour, centre, reach, strength, seed, stretch, edge)
        if name == "night":  # a full moon left as bare paper, with its light bleeding into the damp sky
            y, x = np.mgrid[0:1080, 0:1920].astype(np.float32)
            far = np.hypot(x - 1530 + noise(size, 60, 131) * 2.5, y - 215 + noise(size, 60, 132) * 2.5)
            glow = (0.34 * np.exp(-far / 120) + 0.10 * np.exp(-far / 330))[..., None]
            sky = sky * (1 - glow) + np.array([236, 228, 200]) * glow
            disc = np.clip((62 - far) / 3, 0, 1)[..., None]
            sky = sky * (1 - disc) + (np.array([244, 238, 214]) + tooth * 0.8 - np.clip(noise(size, 46, 133), 0, 1)[..., None] * np.array([26, 24, 20])) * disc
        save(f"sky-{name}", sky, 86)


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
    paper_and_skies()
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
