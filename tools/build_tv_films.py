#!/usr/bin/env python3
"""Make the short films of birds being painted for the TV page (tv/films/).

Each film reveals one of the Heard a Bird paintings in assets/field-guide/paintings/ in the order a
painter might work: pencil, the colour behind, a loose wash, the feathers, then the name. A small TV
stick can play a film smoothly where it would struggle to paint in the browser.

A film fills the whole screen. Its paper carries on past the edges of the painting, wide enough for a
browser window that is short because of its address bar, and leaves room on the left for a note.

By day the paper is plain. At dawn, at dusk and after dark the bird is painted straight on to the sky that
the TV page shows behind the branch (tv/img/sky-*.webp, so run build_tv_images.py first if a sky changes).

    python3 tools/build_tv_films.py                  # every film
    python3 tools/build_tv_films.py robin wren-dusk  # just these

Needs numpy, opencv-python-headless and ffmpeg. The goldfinch is Kat's own film of the painting, from
heard-a-birdy/assets/video/, laid on the same wide paper and played a little faster.
"""
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tv" / "films"
FPS, SECONDS, SIZE = 25, 14.6, (1536, 720)
PAGE, LEFT = (1440, 675), 395  # the whole sheet, and where the 900 by 675 painting starts on it
PAPER = np.array([243, 237, 230], np.float32)
PENCIL = np.array([92, 88, 86], np.float32)
CHALK = np.array([226, 220, 200], np.float32)  # for drawing on a night sky

# Where the cut-out bird in heard-a-birdy/assets/kat/ sits on the full painting (scale, x, y), which
# way its head points, and the box around its handwritten name (x0, y0, x1, y1).
BIRDS = {
    "robin": ((1.266, 68, 79), "right", (375, 526, 520, 600)),
    "wren": ((1.098, 183, 56), "left", (360, 533, 512, 600)),
    "blue-tit": ((1.394, 93, 103), "right", (405, 494, 620, 562)),
    "blackbird": ((1.486, 91, 65), "left", (240, 538, 465, 600)),
    "jay": ((1.502, 141, 31), "left", (388, 564, 492, 636)),
    "chaffinch": ((1.418, 72, 54), "right", (358, 564, 562, 630)),
    "song-thrush": ((1.410, 147, 65), "left", (335, 574, 575, 642)),
    "bullfinch": ((1.530, 128, 98), "left", (335, 562, 545, 634)),
    "tawny-owl": ((1.242, 129, 45), "right", (335, 572, 570, 648)),
    "great-tit": ((1.374, 196, 66), "left", (348, 570, 552, 638)),
    "long-tailed-tit": ((1.518, 31, 99), "right", (332, 548, 615, 618)),
}


# The birds that are about when the light is low. tv/tv.js has the same list.
LOW_LIGHT = {"dawn": ["song-thrush", "wren", "great-tit", "chaffinch"], "dusk": ["blackbird", "wren", "tawny-owl"], "night": ["tawny-owl"]}


def smooth(x, low, high):
    x = np.clip((x - low) / (high - low), 0, 1)
    return x * x * (3 - 2 * x)


def along_the_feathers(grey):
    """The direction the brush should travel at each point: along the marks, not across them."""
    grey = cv2.GaussianBlur(grey, (0, 0), 2)
    gx, gy = cv2.Sobel(grey, cv2.CV_32F, 1, 0), cv2.Sobel(grey, cv2.CV_32F, 0, 1)
    xx, yy, xy = (cv2.GaussianBlur(a, (0, 0), 9) for a in (gx * gx, gy * gy, gx * gy))
    return 0.5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2


def brush(mask, start, end, *, order, count, width, length, angle, stroke=0.45, seed=1):
    """When the brush first touches each pixel of the mask, in seconds."""
    rng = np.random.default_rng(seed)
    h, w = mask.shape
    ys, xs = np.nonzero(mask > 0.3)
    pick = rng.integers(0, len(xs), count)
    px, py = xs[pick].astype(float), ys[pick].astype(float)
    along = xs * order[0] + ys * order[1]
    rank = (px * order[0] + py * order[1] - along.min()) / max(1, np.ptp(along))
    rank = np.clip(rank + rng.normal(0, 0.09, count), 0, 1)
    begin = start + rank * (end - start - stroke)
    when = np.full((h, w), end, np.float32)
    steps = 8
    for i in np.argsort(-begin):  # latest first, so that earlier strokes end up on top
        x, y, way = px[i], py[i], None
        size = max(1, int(width * rng.uniform(0.6, 1.3)))
        points = []
        for _ in range(steps + 1):
            points.append((int(x), int(y)))
            a = angle if np.isscalar(angle) else angle[min(h - 1, max(0, int(y))), min(w - 1, max(0, int(x)))]
            dx, dy = np.cos(a), np.sin(a)
            if way is None:
                way = 1 if dx * order[0] + dy * order[1] >= 0 else -1
                last = (dx * way, dy * way)
            if dx * last[0] + dy * last[1] < 0:
                dx, dy = -dx, -dy
            last = (dx, dy)
            x, y = x + dx * length / steps, y + dy * length / steps
        for s in range(steps - 1, -1, -1):
            cv2.line(when, points[s], points[s + 1], float(begin[i] + stroke * s / steps), size)
    # Bristles: the paint doesn't arrive in a clean edge.
    grain = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 1.3)
    return cv2.GaussianBlur(when, (0, 0), 1.2) + grain / grain.std() * 0.05


def sheet(picture, bare, size, seed=1, patch=72):
    """More of the same paper: scraps from the bare parts of a painting, overlapped until they fill the size."""
    rng = np.random.default_rng(seed)
    w, h = size
    for patch in (patch, 48, 36, 24):  # smaller scraps, if the painting leaves little paper bare
        whole = cv2.erode(bare.astype(np.uint8), np.ones((patch, patch), np.uint8), anchor=(0, 0), borderType=cv2.BORDER_CONSTANT, borderValue=0)
        ys, xs = np.nonzero(whole)
        if len(xs) > 200:
            break
    bare = bare.astype(np.float32)  # the paper's own shade, taken from bare paper only, so no colour leaks in
    shade = cv2.GaussianBlur(picture * bare[..., None], (0, 0), 20) / (cv2.GaussianBlur(bare, (0, 0), 20)[..., None] + 1e-3)
    texture = picture - shade
    window = np.outer(*[np.sin(np.pi * (np.arange(patch) + 0.5) / patch)] * 2)[..., None].astype(np.float32)
    total, weight = np.zeros((h + 2 * patch, w + 2 * patch, 3), np.float32), np.zeros((h + 2 * patch, w + 2 * patch, 1), np.float32)
    for y in range(0, h + patch, patch // 3):
        for x in range(0, w + patch, patch // 3):
            i = rng.integers(len(xs))
            total[y:y + patch, x:x + patch] += texture[ys[i]:ys[i] + patch, xs[i]:xs[i] + patch] * window
            weight[y:y + patch, x:x + patch] += window ** 2
    return (PAPER + total / np.sqrt(weight + 1e-3))[patch:patch + h, patch:patch + w]


def inside(h, w, soft=46):
    """1 in the middle of a painting, falling to 0 at its edges."""
    y, x = np.minimum(np.arange(h), np.arange(h)[::-1]), np.minimum(np.arange(w), np.arange(w)[::-1])
    return smooth(np.minimum(y[:, None], x[None]).astype(np.float32), 0, soft)


def sky_page(light):
    """The page's sky at the size of the sheet. A 16 by 9 screen shows the middle of it, so the two line up."""
    sky = cv2.cvtColor(cv2.imread(str(ROOT / f"tv/img/sky-{light}.webp")), cv2.COLOR_BGR2RGB)
    w, h = PAGE
    half = h * 8 / 9
    sky = cv2.resize(sky, (round(half * 2), h), interpolation=cv2.INTER_AREA)
    away = np.arange(w, dtype=np.float32) + 0.5 - w / 2  # the last of it is drawn out sideways to reach the edge of the sheet
    away = np.sign(away) * np.interp(np.abs(away), [0, half * 0.6, w / 2], [0, half * 0.6, half - 1])
    x, y = np.meshgrid((away + half - 0.5).astype(np.float32), np.arange(h, dtype=np.float32))
    return cv2.remap(sky, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)


def lay(under, over, amount):
    amount = amount[..., None]
    return under * (1 - amount) + over * amount


def encoder(name):
    OUT.mkdir(parents=True, exist_ok=True)
    return subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{SIZE[0]}x{SIZE[1]}", "-r", str(FPS), "-i", "-",
         "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-threads", "1", "-preset", "slow", "-tune", "animation", "-crf", "27",
         "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", str(OUT / f"{name}.mp4")],
        stdin=subprocess.PIPE)


def goldfinch():
    source = cv2.VideoCapture(str(ROOT / "heard-a-birdy/assets/video/wall-portrait.mp4"))
    rate, page, near = source.get(cv2.CAP_PROP_FPS) * 1.5, None, inside(675, 900)[..., None]
    near[560:, 780:] = 0  # the film's own "Singing now" label, which belongs to the wall display
    near = cv2.GaussianBlur(near, (0, 0), 9)[..., None]
    out, shown, ok = encoder("goldfinch"), -1, True
    for n in range(int(FPS * SECONDS)):
        while ok and shown < n / FPS * rate:
            ok, next_frame = source.read()
            shown += 1
            if ok:
                frame = cv2.cvtColor(cv2.resize(next_frame, (900, 675), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB).astype(np.float32)
        if page is None:
            tint = PAPER / np.median(frame.reshape(-1, 3), 0)
            page = sheet(frame * tint, np.ones((675, 900)), PAGE)
        whole = page.copy()
        whole[:, LEFT:LEFT + 900] = whole[:, LEFT:LEFT + 900] * (1 - near) + frame * tint * near
        out.stdin.write(cv2.resize(np.clip(whole, 0, 255).astype(np.uint8), SIZE, interpolation=cv2.INTER_CUBIC).tobytes())
    return finish("goldfinch", out)


def finish(name, out):
    out.stdin.close()
    if out.wait():
        raise SystemExit(f"ffmpeg failed for {name}")
    return name, (OUT / f"{name}.mp4").stat().st_size // 1024


def film(title):
    if title == "goldfinch":
        return goldfinch()
    name, light = next(((title[:-len(light) - 1], light) for light in LOW_LIGHT if title.endswith(f"-{light}")), (title, "day"))
    (scale, x, y), head, box = BIRDS[name]
    picture = cv2.cvtColor(cv2.imread(str(ROOT / f"assets/field-guide/paintings/{name}.webp")), cv2.COLOR_BGR2RGB).astype(np.float32)
    h, w = picture.shape[:2]
    edge = np.concatenate([picture[:14].reshape(-1, 3), picture[-14:].reshape(-1, 3), picture[:, :10].reshape(-1, 3)])
    picture = np.clip(picture * (PAPER / np.median(edge, 0)), 0, 255)

    cut = cv2.imread(str(ROOT / f"heard-a-birdy/assets/kat/{name}.webp"), cv2.IMREAD_UNCHANGED)[..., 3]
    cut = cv2.resize(cut, None, fx=scale, fy=scale)
    bird = np.zeros((h, w), np.uint8)
    ch, cw = min(cut.shape[0], h - y), min(cut.shape[1], w - x)
    bird[y:y + ch, x:x + cw] = cut[:ch, :cw]
    body = cv2.GaussianBlur(cv2.erode(bird, np.ones((3, 3), np.uint8)), (0, 0), 0.7).astype(np.float32) / 255
    bird = cv2.GaussianBlur(cv2.dilate(bird, np.ones((7, 7), np.uint8)), (0, 0), 1.5).astype(np.float32) / 255

    grey = cv2.cvtColor(picture.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    words = np.zeros((h, w), np.float32)
    words[box[1]:box[3], box[0]:box[2]] = 1
    painted = smooth(np.abs(cv2.GaussianBlur(picture, (0, 0), 1) - PAPER).max(2), 7, 26)
    outside = painted * (1 - bird) * (1 - words)
    dark = smooth(-cv2.GaussianBlur(grey, (0, 0), 0.8), -150, -105)
    twig, colour = outside * dark, outside * (1 - dark)

    # Pencil: single thin lines on the dark side of each edge (a difference of Gaussians), then a little shading.
    fine = cv2.GaussianBlur(grey, (0, 0), 0.9) - 0.985 * cv2.GaussianBlur(grey, (0, 0), 2.1)
    rim = smooth(cv2.morphologyEx(bird, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)), 0.18, 0.5)
    lines = np.maximum(smooth(-fine, 0.5, 9), rim * 0.55) * smooth(bird, 0.3, 0.6)
    # A loose wash: the bird's colours, blurred within its outline and let down with water.
    soft = cv2.GaussianBlur(picture * bird[..., None], (0, 0), 11) / (cv2.GaussianBlur(bird, (0, 0), 11)[..., None] + 1e-3)
    soft = soft * 0.82 + PAPER * 0.18

    order = (-1, 0.55) if head == "right" else (1, 0.55)
    feathers = along_the_feathers(grey)
    seed = sum(map(ord, name))
    t_pencil = brush(bird, 0.3, 3.2, order=order, count=260, width=26, length=150, angle=feathers, stroke=0.7, seed=seed)
    t_colour = brush(np.maximum(colour, 0), 2.6, 5.4, order=(0.15, 1), count=70, width=46, length=330, angle=-0.12, stroke=0.8, seed=seed + 1)
    t_wash = brush(bird, 4.6, 8.2, order=order, count=170, width=34, length=130, angle=feathers, stroke=0.6, seed=seed + 2)
    t_feather = brush(bird, 7.2, 12.2, order=order, count=1500, width=9, length=60, angle=feathers, stroke=0.35, seed=seed + 3)
    t_twig = brush(np.maximum(twig, 0.31 * (outside > 0.3)), 5.0, 6.8, order=(1, 0.1), count=160, width=16, length=90, angle=0.1, seed=seed + 4)
    across = np.clip((np.arange(w) - box[0]) / (box[2] - box[0]), 0, 1)[None] * np.ones((h, 1))
    t_words = (12.2 + across * 1.4).astype(np.float32)

    # The painting's paper runs on into the rest of the sheet, so no edge shows.
    covered = np.maximum(painted, bird)
    page = sheet(picture, (covered < 0.02) & (words == 0), PAGE, seed)
    under = page[:, LEFT:LEFT + w].copy()
    keep = np.maximum(inside(h, w), covered)[..., None]
    picture = picture * keep + under * (1 - keep)
    hidden = cv2.GaussianBlur(cv2.dilate(covered, np.ones((13, 13), np.uint8)), (0, 0), 3)[..., None]
    blank = picture * (1 - hidden) + under * hidden
    pencil = PENCIL
    if light != "day":
        page = sky_page(light)
        sky = page[:, LEFT:LEFT + w].copy()
    if light in ("dawn", "dusk"):  # watercolour lets the sky through; the bird is thicker paint, so it keeps more of its colour
        through = (1 - 0.6 * bird)[..., None]
        wet = sky / PAPER * through + 1 - through
        picture, soft, blank = picture * wet, soft * wet, blank / PAPER * sky
    if light == "night":  # moonlit paint, with chalk for whatever was drawn in ink
        pencil, blank = CHALK, sky
        moon = smooth(cv2.GaussianBlur(sky.min(2), (0, 0), 1), 140, 180)  # it shines in front of the colour, and behind the bird
        around = painted * (1 - body) * (1 - words) * (1 - moon)
        ink = np.maximum(around * dark, smooth(-grey, -205, -110) * words)
        moonlit = lay(sky, picture * np.array([0.56, 0.62, 0.72], np.float32), around * (1 - dark) * 0.9)
        moonlit = lay(moonlit, CHALK, ink * 0.92)
        picture = lay(moonlit, picture * np.array([0.9, 0.92, 0.97], np.float32), body)
        soft = soft * np.array([0.66, 0.7, 0.8], np.float32)
        colour, lines = colour * (1 - bird), lines * smooth(body, 0.2, 0.6)
    out = encoder(title)

    for n in range(int(FPS * SECONDS)):
        t = n / FPS
        frame = blank
        if t > 2.5:
            frame = lay(frame, picture, colour * np.clip((t - t_colour) / 0.22, 0, 1))
        if t > 4.5:
            frame = lay(frame, soft, bird * 0.88 * np.clip((t - t_wash) / 0.5, 0, 1))
        frame = lay(frame, pencil, lines * (0.8 - 0.45 * smooth(t, 5, 8)) * np.clip((t - t_pencil) / 0.12, 0, 1))
        if t > 4.9:
            frame = lay(frame, picture, twig * np.clip((t - t_twig) / 0.1, 0, 1))
        if t > 7:
            frame = lay(frame, picture, bird * np.clip((t - t_feather) / 0.16, 0, 1))
        if t > 12:
            frame = lay(frame, picture, words * np.clip((t - t_words) / 0.08, 0, 1))
        if t > 12.6:  # settle on the painting exactly as it is
            a = float(np.clip((t - 12.6) / 1.2, 0, 1))
            frame = frame * (1 - a) + picture * a
        page[:, LEFT:LEFT + w] = frame
        out.stdin.write(cv2.resize(np.clip(page, 0, 255).astype(np.uint8), SIZE, interpolation=cv2.INTER_CUBIC).tobytes())
    return finish(title, out)


if __name__ == "__main__":
    names = sys.argv[1:] or [*BIRDS, "goldfinch", *(f"{bird}-{light}" for light, birds in LOW_LIGHT.items() for bird in birds)]
    cv2.setNumThreads(1)
    with ProcessPoolExecutor(4) as pool:
        for name, size in pool.map(film, names):
            print(f"tv/films/{name}.mp4  {size} KB")
