#!/usr/bin/env python3
"""Clean bird recordings: keep the best few seconds, take out the background noise, soften the harsh edges and
add a quiet woodland echo.

Usage: python3 tools/clean_birdsong.py /path/to/originals [id ...]

Reads <id>.wav, .ogg or .mp3 from the folder and writes assets/field-guide/sounds/<id>.mp3. Give it the original
recordings, not the finished clips: BIRDS holds the seconds to keep from each original. Needs ffmpeg, numpy and scipy.
"""
import re, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.ndimage import uniform_filter
from scipy.signal import butter, fftconvolve, istft, sosfiltfilt, stft

RATE = 44100
SOUNDS = Path(__file__).resolve().parent.parent / "assets/field-guide/sounds"
SONG, CALL = -23, -27  # loudness in LUFS. Rasping calls sit lower than songs, because they sound louder than they measure.

# id: seconds to keep, the lowest and highest pitch to keep in Hz, loudness, and how far to turn down the harsh top (dB)
BIRDS = {
    "barn-owl": ([(0, 1.5)], 900, 7000, CALL - 3, -9),
    "black-headed-gull": ([(0.4, 1.9), (2.2, 3.2), (4.1, 5.0)], 700, 6500, CALL, -8),
    "blackbird": ([(0.8, 3.0), (8.7, 10.3)], 1200, 7000, SONG, -4),
    "blackcap": ([(1.9, 8.6)], 1300, 9000, SONG, -4),
    "blue-tit": ([(0.3, 2.8)], 2200, 9500, SONG, -4),
    "bullfinch": ([(0.5, 3.8), (4.6, 8.6)], 1400, 2700, SONG, -4),
    "buzzard": ([(3.1, 8.4)], 900, 4200, SONG, -4),
    "carrion-crow": ([(0, 0.95)], 600, 4500, CALL, -8),
    "chaffinch": ([(0, 2.1), (7.1, 9.3)], 1800, 8500, SONG, -4),
    "coal-tit": ([(0.15, 2.5), (5.3, 7.7)], 2600, 9000, SONG, -4),
    "collared-dove": ([(0.7, 7.6)], 380, 900, SONG, -4),
    "common-gull": ([(0.1, 0.6), (2.8, 3.3), (6.4, 7.0), (8.3, 9.7)], 800, 7500, CALL, -7),
    "dunnock": ([(2.6, 5.5), (8.4, 11.2)], 2200, 9000, SONG, -4),
    "feral-pigeon": ([(0, 6.6)], 180, 1100, SONG, -4),
    "fieldfare": ([(0.5, 2.7), (6.3, 8.2)], 1000, 7500, CALL, -6),
    "goldcrest": ([(0.2, 3.8), (6.6, 10.1)], 3500, 11000, SONG, -4),
    "goldfinch": ([(10.8, 14.1), (24.8, 28.4)], 1800, 10000, SONG, -4),
    "great-spotted-woodpecker": ([(1.1, 2.2), (6.2, 7.3)], 350, 4500, CALL, -6),
    "great-tit": ([(0.7, 4.0), (6.7, 9.8)], 1800, 9500, SONG, -4),
    "green-woodpecker": ([(1.9, 6.1)], 900, 6500, SONG, -6),
    "greenfinch": ([(0.3, 2.4), (5.1, 6.8), (8.6, 11)], 1900, 8000, SONG, -4),
    "herring-gull": ([(0.1, 5.6)], 600, 6000, CALL, -9),
    "house-sparrow": ([(57.9, 63.2)], 1800, 8500, SONG, -4),
    "jackdaw": ([(3.3, 5.8), (5.9, 8.4)], 700, 6000, CALL, -7),
    "jay": ([(2.6, 4.4), (5.3, 6.9)], 1000, 6000, CALL - 3, -9),
    "little-owl": ([(0, 5.4)], 500, 5000, SONG, -5),
    "long-eared-owl": ([(0, 8.5)], 300, 620, SONG, -4),
    "long-tailed-tit": ([(3.6, 5.7), (9.5, 11.7)], 2600, 10000, SONG, -4),
    "magpie": ([(1.4, 4.1)], 900, 6000, CALL - 3, -9),
    "mallard": ([(0, 2.7)], 350, 4000, CALL, -8),
    "nuthatch": ([(0, 2.4), (7, 9.6)], 1700, 6000, SONG, -4),
    "pheasant": ([(0.7, 3.4)], 500, 5000, CALL, -8),
    "pied-wagtail": ([(1.2, 6.8)], 2400, 9000, SONG, -4),
    "redwing": ([(1, 7)], 1700, 8000, SONG, -4),
    "robin": ([(0.9, 2.7)], 2000, 9500, SONG, -4),
    "rook": ([(0.8, 5.2)], 600, 4500, CALL, -8),
    "short-eared-owl": ([(0.3, 0.95), (3.7, 4.3), (8.8, 9.4)], 1000, 4500, CALL, -6),
    "siskin": ([(2.5, 9)], 2300, 9000, SONG, -4),
    "song-thrush": ([(1.2, 2.7), (5.5, 7.4)], 1300, 8000, SONG, -4),
    "sparrowhawk": ([(1.4, 4.6)], 1300, 6500, CALL, -6),
    "starling": ([(0.1, 3.6)], 1300, 7000, SONG, -4),
    "tawny-owl": ([(16.2, 18.2), (21.2, 23.9)], 480, 1500, SONG, -4),
    "treecreeper": ([(0.7, 7)], 5000, 10000, SONG, -4),
    "woodpigeon": ([(6.3, 11.9)], 320, 850, SONG, -4),
    "wren": ([(2.1, 7.5)], 2300, 9500, SONG, -4),
}


def cut(x, hz, kind, order=4):
    return sosfiltfilt(butter(order, hz, kind, fs=RATE, output="sos"), x, axis=-1)


def read(path):
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").astype(float)


def quieten(x):
    """Turn down whatever is there all the time, such as wind, traffic and tape hiss, separately at every pitch."""
    size = 2048
    _, _, z = stft(x, RATE, nperseg=size, noverlap=size * 3 // 4)
    power = uniform_filter(np.abs(z) ** 2, (3, 5))
    noise = uniform_filter(np.percentile(power, 20, axis=1, keepdims=True) * 1.35, (9, 1))
    above = np.maximum(power / (noise + 1e-14) - 2.2, 0)
    keep = np.maximum(uniform_filter(above / (above + 1.5), (3, 5)), 10 ** (-30 / 20))
    return istft(z * keep, RATE, nperseg=size, noverlap=size * 3 // 4)[1][: len(x)]


def phrase(x, start, end, fade=0.12):
    y = x[int(start * RATE) : int(end * RATE)].copy()
    n = min(int(fade * RATE), len(y) // 3)
    rise = 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / n)
    y[:n] *= rise
    y[-n:] *= rise[::-1]
    return 2 * np.tanh(y / (np.percentile(np.abs(y), 99.7) + 1e-9) / 2)  # rounds off clicks


def soften(x, top):
    x = x - cut(x, 5500, "hp", 1) * (1 - 10 ** (top / 20))
    level = np.sqrt(np.maximum(uniform_filter(x**2, int(0.03 * RATE)), 0)) + 1e-9
    ceiling = np.percentile(level, 90) * 0.6
    return x * uniform_filter(np.where(level > ceiling, (ceiling / level) ** 0.4, 1), int(0.02 * RATE))


def echo(seconds=1.7, seed=3, top=4200):
    """The sound of a clearing among trees: soft, and darker as it dies away."""
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    e = np.random.default_rng(seed).standard_normal((2, n)) * np.exp(-t * 6.9 / seconds) * np.clip(t / 0.03, 0, 1)
    early = sosfiltfilt(butter(2, [250, top], "bp", fs=RATE, output="sos"), e, axis=-1)
    late, mix = cut(early, 1800, "lp", 2), np.clip(t / seconds * 1.6, 0, 1)
    e = early * (1 - mix) + late * mix * 1.4
    return e / np.sqrt((e**2).sum(1, keepdims=True))


def in_the_woods(y, wet=0.32, tail=1.6):
    n = len(y) + int(tail * RATE)
    dry = np.pad(y, (0, n - len(y)))
    room = np.stack([np.pad(fftconvolve(y, side)[:n], (0, max(0, n - len(y) - len(side) + 1))) for side in echo()])
    out = dry * 0.92 + room * np.sqrt((y**2).sum() / ((room**2).sum() + 1e-12)) * wet
    fade = int(0.5 * RATE)
    out[:, -fade:] *= np.linspace(1, 0, fade) ** 2
    return out


def save(sound, path, loudness, rate="96k"):
    with tempfile.NamedTemporaryFile(suffix=".wav") as file:
        wavfile.write(file.name, RATE, (sound.T / np.abs(sound).max() * 16000).astype("int16"))
        report = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", file.name, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
        report = report[report.rindex("Summary") :]
        measured, peak = (float(re.search(rf"{name}:\s*(-?[\d.]+)", report)[1]) for name in ("I", "Peak"))
        gain = min(loudness - measured, -4 - peak)
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", file.name, "-af", f"volume={gain}dB", "-b:a", rate, "-map_metadata", "-1", path], check=True)


def clean(job):
    bird, path = job
    parts, low, high, loudness, top = BIRDS[bird]
    band = lambda x: cut(cut(x, low, "hp"), high, "lp")
    x = band(quieten(band(read(path))))
    pause = np.zeros(int(0.7 * RATE))
    joined = [piece for part in parts for piece in (pause, phrase(x, *part))][1:]
    save(in_the_woods(soften(np.concatenate(joined), top)), SOUNDS / f"{bird}.mp3", loudness)
    return bird


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    folder, wanted = Path(sys.argv[1]), sys.argv[2:] or BIRDS
    jobs = [(bird, path) for bird in wanted for path in [next((folder / f"{bird}{kind}" for kind in (".wav", ".ogg", ".mp3") if (folder / f"{bird}{kind}").exists()), None)] if path]
    with ProcessPoolExecutor() as pool:
        for bird in pool.map(clean, jobs):
            print(bird)
