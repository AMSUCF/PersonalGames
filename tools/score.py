"""Personal Games • original eight-minute instrumental score.

Run with python3 tools/score.py. Requires NumPy, SciPy and ffmpeg with AAC.
Only the rendered film/score.m4a is used during playback. No samples or MIDI
files are needed. Times are seconds on the film clock, pitches MIDI numbers.
"""
from pathlib import Path
import subprocess

import numpy as np
from scipy.signal import butter, oaconvolve, sosfilt

# An integer multiple of 1024 samples keeps the AAC track on the film clock.
RATE = 32000
DURATION = 480
rng = np.random.default_rng(197706)
mix = np.zeros((DURATION * RATE, 2), np.float32)


def place(t, wave, pan=0):
    i = round(t * RATE)
    signal = wave[:len(mix) - i]
    block = mix[i:i + len(signal)]
    block[:, 0] += signal * np.sqrt(1 - pan)
    block[:, 1] += signal * np.sqrt(1 + pan)


def clock(duration):
    return np.arange(round(duration * RATE), dtype=np.float32) / RATE


def filtered(wave, hz, mode="lowpass"):
    return sosfilt(butter(2, hz, fs=RATE, btype=mode, output="sos"), wave).astype(np.float32)


def note(t, key, length, vel, voice="felt", pan=0):
    # Use double precision for phase, especially for sustained upper voices.
    x = clock(length)
    p = 2 * np.pi * 440 * 2 ** ((key - 69) / 12) * x.astype(float)
    attack, release, decay = .012, .28, 1.5
    sine = np.sin
    if voice == "sky":
        attack, release, decay = min(.88, length / 3), min(1.8, length / 2), .07
        p += .12 * sine(2 * np.pi * .48 * x)
        y = (.55 * sine(p) + .28 * sine(p * .997) + .24 * sine(1.004 * p)
             + .18 * sine(2 * p) + .09 * sine(3.006 * p))
    elif voice == "bass":
        attack, release, decay = .055, .5, .25
        y = .86 * sine(p) + .29 * sine(2 * p) + .1 * sine(3 * p)
    elif voice == "reed":
        attack, release, decay = .075, .18, .38
        p += .115 * sine(x * 30) * np.minimum(x, 1)
        y = .74 * sine(p) + .15 * sine(3 * p) + .06 * sine(5 * p) + .22 * sine(1.003 * p)
    elif voice in ("pixel", "blip"):
        attack, release, decay = .005, .045, 1.1 if voice == "pixel" else 6
        y = .8 * sine(p) + .26 * sine(p * 3) + .14 * sine(p * 5) + .08 * sine(p * 7)
    elif voice == "glass":
        attack, release, decay = .009, .4, 1.45
        y = sine(p) + (.4 * sine(2.007 * p) + .18 * sine(3.99 * p)) * np.exp(-4 * x)
    elif voice == "pluck":
        attack, release, decay = .004, .08, 4
        y = .9 * sine(p + 1.3 * np.exp(-12 * x) * sine(2 * p)) + .23 * sine(2 * p)
    elif voice == "pulse":
        attack, release, decay = .017, .09, 2.7
        y = np.tanh(1.5 * sine(p) + .45 * sine(2 * p) + .52 * sine(p * .994))
    else:
        y = (.8 * sine(p) + .24 * sine(1.0015 * p)
             + (.33 * sine(2 * p) + .13 * sine(3.002 * p)) * np.exp(-3 * x))
    env = np.exp(-decay * x) * np.minimum(1, x / attack) * np.clip((length - x) / release, 0, 1)
    place(t, y * env * vel, pan)


def air(t, length, vel, cutoff=1650, pan=0):
    x = clock(length)
    noise = filtered(rng.normal(size=len(x)), cutoff)
    place(t, noise * np.sin(np.pi * x / length) ** 2 * vel, pan)


def beat(t, voice, vel=1):
    if voice == "kick":
        x = clock(.6)
        phase = 2 * np.pi * (56 * x - 2.6 * np.exp(-x * 41))
        y = .37 * np.sin(phase) * np.exp(-11 * x)
    else:
        hat = voice == "hat"
        x = clock(.13 if hat else .33)
        noise = filtered(rng.normal(size=len(x)), 6000 if hat else 1100, "highpass")
        y = (.05 if hat else .105) * noise * np.exp((-55 if hat else -26) * x)
        if not hat:
            y += .17 * np.sin(2 * np.pi * 197 * x) * np.exp(-33 * x)
    place(t, y * np.minimum(1, x / .003) * vel, .32 if voice == "hat" else 0)


# Open voicings keep common tones between cuts. Each has a bass and four treble notes.
chords = {
    "D": [38, 54, 57, 62, 64], "G": [43, 55, 59, 62, 64],
    "B": [35, 54, 57, 59, 62], "E": [40, 52, 55, 59, 66],
    "F": [42, 54, 57, 61, 64], "A": [45, 52, 57, 61, 64],
    "S": [45, 52, 57, 62, 64], "C": [36, 52, 55, 59, 62],
}


def bed(t, chord, bar, vel=1):
    root, *top = chords[chord]
    note(t, root, bar * 1.07, .225 * vel, "bass")
    for key, pan in zip(top, [-.21, .33, .58, -.54]):
        note(t, key, bar + .8, .114 * vel, "sky", pan)


def phrase(t, beats, voice="felt", vel=.21, unit=1, pan=0, length=2):
    for at, key in beats:
        note(t + at * unit, key, length, vel, voice, pan)


def groove(t, bar, vel=1):
    for i in (0, 3, 4):
        beat(t + bar * i / 8, "kick", vel * (.62 if i == 3 else 1))
    for i in (2, 6):
        beat(t + bar * i / 8, "snare", vel * .74)
    for i in range(8):
        beat(t + bar * i / 8, "hat", vel * (.8 if i % 2 else .38))


def ripple(t, chord, pattern, spacing, vel, voice="pluck", length=1, pan=.35):
    for i, n in enumerate(pattern):
        key = chords[chord][1 + n % 4] + 12 * (n // 4)
        note(t + spacing * i, key, length, vel * (.86 if i % 2 else 1),
             voice, pan * np.sin(i * 1.36))


def theme(t, soft=1):
    phrase(t, [(1, 57), (2.5, 62), (3, 64), (4.5, 66), (7, 59),
               (8, 62), (10, 64), (11, 66), (12, 69),
               (15, 67), (16, 64), (18, 62)], "felt", .29 * soft)
    phrase(t, [(3, 76), (4.5, 78), (10, 76), (11, 78), (12, 81), (18, 74)],
           "glass", .068 * soft, pan=-.32)


# Cold open. The five-note figure returns in several interfaces.
for i, chord in enumerate("DFGESD"):
    bed(i * 4, chord, 4, .9)
theme(0)
air(0, 5, .047)
air(20, 5, .057)

# Logo. Four steps, then shifted repetitions blooming into a canon.
for i, chord in enumerate("DDBBGGESGD"):
    t = 24 + i * 3
    bed(t, chord, 3, .54)
    pattern = [0, 1, 3, 4] if i < 4 else [0, 1, 3, 4, 6, 5, 3, 2]
    ripple(t, chord, pattern, 3 / len(pattern), .17, "blip", .63)
    if i >= 5:
        ripple(t + .1875, chord, [6, 5, 4, 3], .75, .089, "glass", 1, -.55)
phrase(35.25, [(0, 62), (.75, 64), (1.5, 66), (3.75, 59)], "reed", .132)

# HyperCard. A stack of closely spaced plucks. Cards click open.
for i, chord in enumerate("GAFBGEASGD"):
    t = 54 + i * 3
    bed(t, chord, 3, .41)
    for at in (0, 1.875):
        ripple(t + at, chord, [0, 1, 2, 3], .042, .121, "felt", 1.33, -.27)
        beat(t + at, "snare", .37)
    note(t + .72, chords[chord][0] + 12, .92, .213, "pluck")
    if i % 2:
        ripple(t + .38, chord, [5, 4, 2, 3], .73, .103, "glass", 1.4)
air(80.5, 5, .129, 3200)

# Flash. Elastic repetitions, truncated by the loss of the player.
for i, chord in enumerate("BGAFFBGAD"):
    t = 84 + i * 3
    bed(t, chord, 3, .72)
    groove(t, 3, .87)
    for off in (0, 1.125, 1.5, 2.625):
        note(t + off, chords[chord][0] + 12, .36, .19, "pulse")
    ripple(t + .375, chord, [3, 2, 4, 1], .75, .155, "pulse", .32)
    if i in (2, 4, 6, 7):
        ripple(t, chord, [5, 7, 6, 4, 5, 3, 4, 2], .375, .095, "pixel", .21)
# Slow the tape to a halt over a second and a half.
tape = mix[round(109.5 * RATE):111 * RATE]
x = clock(1.5)
indices = (x - x ** 2 / 3) * RATE
for channel in range(2):
    tape[:, channel] = np.interp(indices, np.arange(len(x)), tape[:, channel]) * (1 - x / 1.5)
mix[111 * RATE:113 * RATE] = 0
phrase(113, [(0, 69), (1.5, 62), (3, 57)], "glass", .095)
air(117, 7, .099, 940)

# Adventure Game Studio. A lilting walk, a reed answering the plucked strings.
for i, chord in enumerate("BGDEBGSD"):
    t = 122 + i * 4
    bed(t, chord, 4, .68)
    ripple(t, chord, [0, 1, 2, 1, 3, 2], 2 / 3, .192, "pluck", 1.28)
    for off in (0, 2):
        beat(t + off, "kick", .44)
        beat(t + off + 4 / 3, "hat", .56)
phrase(123, [(0, 66), (1, 62), (3, 59), (6, 62), (7, 64), (8, 66), (11, 67), (13, 71),
             (16, 69), (18, 66), (19, 67), (21, 62), (23, 64), (26, 69), (27, 62)],
       "reed", .14, length=1.64)
air(150, 6, .076)

# Inform 7. Felt piano, with a hesitant electronic reply.
for i, chord in enumerate("DGFECGSA"):
    t = 154 + i * 4
    bed(t, chord, 4, .55)
    ripple(t, chord, [0, 1, 2, 3], .12, .16, "felt", 2.2)
    note(t + 2.43, chords[chord][2] + 12, 1.84, .136, "felt")
    if 3 <= i < 7:
        ripple(t + 1.2, chord, [5, 3, 4], .19, .101, "blip", .37, -.48)

# Twine. Two linked branches, playing four against three.
for i, chord in enumerate("BGDFEGSA"):
    t = 186 + i * 4
    bed(t, chord, 4, .77)
    ripple(t, chord, [1, 2, 3, 4], 1, .185, "felt", 1.5, -.52)
    if i >= 1:
        ripple(t + .333, chord, [6, 5, 3, 2, 3, 4], 2 / 3, .109, "glass", 1.26, .59)
    if i >= 4:
        ripple(t, chord, [0, 1, 2, 1, 3, 1, 4, 2], .5, .132)
air(214, 5, .105)

# Bitsy. Tiny square waves and a melody in three voices.
for i, chord in enumerate("DGABDEGFSD"):
    t = 218 + i * 3
    bed(t, chord, 3, .43)
    for off in (0, 1.5):
        note(t + off, chords[chord][0] + 12, .53, .158, "pixel")
        beat(t + off, "kick", .58)
        beat(t + off + .75, "snare", .41)
    ripple(t + .375, chord, [1, 2, 3, 2], .75, .12, "blip", .35)
for t in (218, 230):
    phrase(t, [(0, 69), (2, 74), (3, 76), (4, 78), (6, 71),
               (8, 69), (10, 64), (11, 69), (13, 66), (14, 62)],
           "pixel", .118, .75, length=.53)
bed(248, "D", 4, .6)
ripple(248, "D", [0, 1, 2, 3, 4, 5, 6], .31, .128, "glass")

# Seven voices vanish one at a time.
for i, chord in enumerate("DGEB"):
    bed(252 + i * 4, chord, 4, .66 - i * .097)
for i, voice in enumerate(("blip", "felt", "pulse", "reed", "felt", "glass", "pixel")):
    phrase(252 + 2 * i, [(0, 62), (.44, 64)], voice, .151, length=1.07)
air(265, 6, .085, 1100)

# Agentic coding. A ticking loop picks up layers and breaks into swells.
for i, chord in enumerate("BEBGBGFS"):
    t = 270 + i * 3
    bed(t, chord, 3, .52 + i * .045)
    ripple(t, chord, [0, 1, 2, 1, 0, 1, 3, 2], .375, .105 + i * .008, "pulse", .29)
    if i >= 2:
        groove(t, 3, (i - 1) * .128)
    if i >= 4:
        ripple(t, chord, [5, 4, 3, 4], .75, .096, "glass")
air(289, 7, .145, 2040)
for i, chord in enumerate("BGCESA"):
    t = 294 + i * 3
    bed(t, chord, 3, 1.02)
    for off in (0, 1.5):
        beat(t + off, "kick", 1.04)
        note(t + off, chords[chord][0] + 12, 1.07, .24, "pulse")
        ripple(t + off, chord, [1, 2, 3], .5, .12)
    note(t, chords[chord][2] + 12, 3.2, .123, "reed")
    air(t, 3.4, .136, 850, .34 * (-1) ** i)

# Distant coding. From a single note to an expanding harmonic field.
for i, chord in enumerate("BBGGECFSD"):
    t = 312 + i * 4
    bed(t, chord, 4, .44 + .064 * i)
    for j in range(8):
        note(t + .5 * j, 66 if i < 4 else chords[chord][2] + 12,
             .32, .117 - .005 * i, "blip", .44 * np.sin(j * np.pi / 4))
    if i > 1:
        ripple(t + .25, chord, [0, 1, 2, 3], 1, .157, "felt", 1.8)
    if i > 4:
        note(t + 1.75, 72 if i < 7 else 74, 1.28, .131, "glass")
air(346, 5, .126, 1300)

# Identical defaults. Break out of the loop.
for i, chord in enumerate("DDDGEBSA"):
    t = 350 + i * 3
    bed(t, chord, 3, .6)
    ripple(t, chord, [0, 1, 3, 1], .75, .185, "pulse" if i < 3 else "felt", .71)
    if i > 2:
        ripple(t + .31, chord, [6, 5, 4, 3], .58, .097, "glass")

# Birthday miniature, sea, bookshop.
for i, chord in enumerate("DGAS"):
    t = 373 + i * 3.4
    bed(t, chord, 3.4, .54)
    ripple(t, chord, [0, 1, 2, 4, 3, 2], 3.4 / 6, .164)
    ripple(t + .59, chord, [4, 5, 6], .38, .084, "glass")
for i, chord in enumerate("BGCS"):
    t = 386.6 + i * 3.4
    bed(t, chord, 3.4, .89)
    air(t, 3.5, .119, 990)
    ripple(t, chord, [1, 2, 3, 5], .85, .135, "reed", 1)
for i, chord in enumerate("DFGS"):
    t = 400.2 + i * 3.45
    bed(t, chord, 3.45, .7)
    for at in (0, 2.18):
        ripple(t + at, chord, [0, 2, 3], .034, .156, "felt", 1.48)
    note(t + 1.5, chords[chord][2] + 12, 1.77, .151, "glass")

# The stopped player, then open files.
mix[414 * RATE - 480:414 * RATE] *= np.linspace(1, 0, 480)[:, None]
mix[414 * RATE:round(418.5 * RATE)] = mix[round(106.5 * RATE):111 * RATE]
mix[414 * RATE:414 * RATE + 160] *= np.linspace(0, 1, 160)[:, None]
for i, chord in enumerate("EGS"):
    bed(422 + i * 4, chord, 4, .57 + .11 * i)
    ripple(423 + i * 4, chord, [0, 2, 3, 5], .44, .138, "felt", 1.85)

# Four verbs in paired bars, then the original theme turns inward.
for i, chord in enumerate("BGEA"):
    t = 434 + i * 6
    bed(t, chord, 6, .81 + i * .049)
    beat(t, "kick", .95)
    ripple(t, chord, [0, 1, 3, 4], .75, .17, "reed", 1.16)
    ripple(t + 3, chord, [5, 4, 3, 2, 3, 4, 5, 6], .375, .125, "glass")
    groove(t + 3, 3, .55)
air(453, 7, .115, 1820)
for i, chord in enumerate("DFGES"):
    bed(458 + i * 4, chord, 4, .81 - i * .056)
bed(476, "D", 4, .7)
theme(458, .8)

# Diffuse stereo room. Both channels receive the same mono source via
# independent decaying, low-pass noise impulses. Keep bass out of the return.
dry = filtered(mix.mean(axis=1), 265, "highpass")
for ch in range(2):
    ir = filtered(rng.normal(size=RATE * 3), 3800) * np.exp(-clock(3) * 2.56)
    ir[:round(.027 * RATE)] = 0
    ir *= .146 / np.linalg.norm(ir)
    mix[:, ch] += oaconvolve(dry, ir)[:len(dry)]

mix[-RATE * 3:] *= np.cos(clock(3) * np.pi / 6)[:, None] ** 2
mix *= .05 / np.sqrt(np.mean(mix ** 2))
assert np.max(np.abs(mix)) < .94
target = Path(__file__).resolve().parents[1] / "film" / "score.m4a"
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar",
                str(RATE), "-ac", "2", "-i", "-", "-map_metadata", "-1",
                "-c:a", "aac", "-b:a", "80k", "-movflags", "+faststart", str(target)],
               input=mix.astype("<f4", copy=False).tobytes(), check=True)
