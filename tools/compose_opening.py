#!/usr/bin/env python3
"""Compose the music that plays as the present is unwrapped: a slow waltz for a soft harp, in D major.

Usage: python3 tools/compose_opening.py

Writes heard-a-birdy/assets/opening.mp3. The birds aren't in it: gift-wrap.js brings them in over the top,
in the gaps between the notes. Needs ffmpeg, numpy and scipy.
"""
import numpy as np
from scipy.signal import fftconvolve

from clean_birdsong import RATE, SOUNDS, cut, echo, save

BEAT = 60 / 72  # seconds, three to a bar
STEPS = {"C": 0, "D": 2, "E": 4, "F#": 6, "G": 7, "A": 9, "B": 11}
# For each bar: the broken chord in quavers, the held chord, and the tune as (beat, note, strength).
BARS = [
    ("D3 A3 D4 F#4 A4 F#4", "D3 A3 F#4", []),
    ("D3 A3 D4 F#4 A4 D5", "D3 A3 F#4", [(2, "A4", 0.7)]),
    ("G2 D3 B3 D4 G4 D4", "G3 B3 D4", [(0, "B4", 0.9), (2, "D5", 0.7)]),
    ("D3 A3 D4 F#4 A4 F#4", "D3 A3 F#4", [(0, "A4", 0.9)]),
    ("B2 F#3 B3 D4 F#4 D4", "B2 F#3 D4", [(0, "D5", 0.8), (1, "E5", 0.7), (2, "F#5", 0.9)]),
    ("G2 D3 G3 B3 D4 B3", "G2 D3 B3", [(0, "E5", 0.8), (2, "D5", 0.7)]),
    ("E3 B3 D4 G4 B4 G4", "E3 B3 G4", [(0, "B4", 0.9), (1.5, "D5", 0.7), (2, "E5", 0.7)]),
    ("A2 E3 A3 D4 E4 A4", "A2 E3 D4", [(0, "A4", 0.9)]),
    ("G2 D3 B3 D4 G4 B4", "G2 D3 B3", [(0, "B4", 0.7), (1, "A4", 0.6), (2, "F#4", 0.6)]),
    ("D3 A3 D4 F#4 A4 D5", "D3 A3 F#4", [(0, "D5", 0.8)]),
]
random = np.random.default_rng(5)
length = int(33 * RATE)
near, far = np.zeros((2, length)), np.zeros((2, length))  # what is heard directly, and what goes to the echo


def pitch(note):
    return 440 * 2 ** ((STEPS[note[:-1]] + 12 * (int(note[-1]) + 1) - 69) / 12)


def add(sound, at, to_echo):
    start = int(at * RATE)
    end = min(length, start + sound.shape[1])
    near[:, start:end] += sound[:, : end - start]
    far[:, start:end] += sound[:, : end - start] * to_echo


def pluck(note, at, strength, side=0.0, ring=1.0):
    hz = pitch(note)
    lasts = min(5.5, 3.2 * (330 / hz) ** 0.35 * ring + 1)
    t = np.arange(int(lasts * RATE)) / RATE
    y = np.zeros_like(t)
    for k in range(1, 9):
        overtone = hz * k * np.sqrt(1 + 0.00012 * k * k)
        if overtone < 5000:
            y += np.sin(2 * np.pi * overtone * t + random.random() * 0.6) * k**-2.1 * np.exp(-t * (1.15 + 0.75 * (k - 1)) * (hz / 330) ** 0.4 / ring)
    y *= (1 - np.exp(-t / 0.006)) * np.clip((lasts - t) / 0.4, 0, 1) * strength
    angle = (side + 1) * np.pi / 4
    add(np.stack([y * np.cos(angle), y * np.sin(angle)]), at + 0.03 + random.normal(0, 0.008), 0.55)


def hold(notes, at, lasts, strength):
    t = np.arange(int((lasts + 2.4) * RATE)) / RATE
    swell = np.clip(t / 1.8, 0, 1) ** 1.5 * np.clip((lasts + 2.4 - t) / 2.4, 0, 1) ** 1.5 * strength
    for j, note in enumerate(notes):
        sides = []
        for c, detune in enumerate((-0.0011, 0.0011)):
            wave = 2 * np.pi * pitch(note) * (1 + detune * (1 + j * 0.2)) * t
            sides.append((np.sin(wave) + 0.22 * np.sin(2 * wave + 1) + 0.06 * np.sin(3 * wave)) * swell * (1 + 0.12 * np.sin(2 * np.pi * 0.23 * t + j + c)))
        add(np.stack(sides), at, 0.6)


now = 0
for number, (broken, held, tune) in enumerate(BARS):
    beat = BEAT * (1 + 0.05 * max(0, number - 7))  # slows towards the end
    strength = min(1, 0.6 + 0.12 * number) * (1 if number < 8 else 0.85)
    for k, note in enumerate(broken.split()):
        pluck(note, now + k * beat / 2, (0.34 if k == 0 else 0.2 + 0.03 * random.random()) * strength, -0.35 + 0.14 * k, 1.2 if k == 0 else 0.9)
    hold(held.split(), now, beat * 3, 0.03 * strength)
    for when, note, weight in tune:
        pluck(note, now + when * beat + 0.012, 0.42 * weight * strength, 0.12, 1.35)
    now += beat * 3
for k, note in enumerate("D3 A3 D4 F#4 A4 D5 F#5".split()):
    pluck(note, now + k * 0.13, 0.24, -0.3 + 0.1 * k, 1.6)

room = np.stack([fftconvolve(far[c], side)[:length] for c, side in enumerate(echo(3.4, 9, 3400))])
sound = near + room * np.sqrt((near**2).sum() / (room**2).sum()) * 0.5
sound = cut(cut(sound, 4200, "lp", 1), 60, "hp", 2)[:, : int((now + 5.2) * RATE)]
fade = int(3.2 * RATE)
sound[:, -fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
save(sound, SOUNDS.parents[2] / "heard-a-birdy/assets/opening.mp3", -25, "112k")
print(f"{sound.shape[1] / RATE:.1f} seconds, last chord at {now:.1f}")
