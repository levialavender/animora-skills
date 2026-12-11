"""Reusable procedural BGM & SFX audio synthesis engine for Animora 2D anime reels.

Produces warm acoustic felt-piano + filtered stereo ambient strings BGM with automatic
VO ducking, plus cinematic low-mid whip-pan swooshes and soft non-startling UI/story SFX.
Zero external audio dependencies beyond NumPy + standard library + FFmpeg.
"""
from __future__ import annotations

import subprocess
import wave
from pathlib import Path
import numpy as np

SR = 44100


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def write_wav_stereo(path: Path, left: np.ndarray, right: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    peak = max(float(np.max(np.abs(left))), float(np.max(np.abs(right))), 1e-6)
    if peak > 0.95:
        scale = 0.95 / peak
        left = left * scale
        right = right * scale
    interleaved = np.empty(len(left) * 2, dtype=np.int16)
    interleaved[0::2] = np.clip(left * 32767.0, -32768, 32767).astype(np.int16)
    interleaved[1::2] = np.clip(right * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(interleaved.tobytes())


def add_stereo(
    buf_l: np.ndarray,
    buf_r: np.ndarray,
    sig_l: np.ndarray,
    sig_r: np.ndarray,
    start_s: float,
) -> None:
    i0 = int(round(start_s * SR))
    if i0 >= len(buf_l) or i0 + len(sig_l) <= 0:
        return
    src_start = max(0, -i0)
    dst_start = max(0, i0)
    length = min(len(sig_l) - src_start, len(buf_l) - dst_start)
    if length <= 0:
        return
    buf_l[dst_start:dst_start + length] += sig_l[src_start:src_start + length]
    buf_r[dst_start:dst_start + length] += sig_r[src_start:src_start + length]


def pink_noise(n: int, rng: np.random.Generator) -> np.ndarray:
    """Warm 1/f pink noise via FFT spectral shaping (rich low-mids, zero harsh hiss)."""
    white = rng.normal(0.0, 1.0, n)
    spec = np.fft.rfft(white)
    freqs = np.fft.rfftfreq(n, d=1.0 / SR)
    shaping = 1.0 / np.maximum(freqs, 25.0) ** 0.68
    shaping *= 1.0 / (1.0 + (freqs / 1600.0) ** 4)
    shaping[0] = 0.0
    out = np.fft.irfft(spec * shaping, n=n)
    return out / (np.max(np.abs(out)) + 1e-8)


def lowpass_smooth(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(len(x), d=1.0 / SR)
    h = 1.0 / np.sqrt(1.0 + (freqs / max(cutoff_hz, 20.0)) ** 6)
    return np.fft.irfft(spec * h, n=len(x))


def bandpass_smooth(x: np.ndarray, low_hz: float, high_hz: float) -> np.ndarray:
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(len(x), d=1.0 / SR)
    hp = 1.0 / np.sqrt(1.0 + (max(low_hz, 15.0) / np.maximum(freqs, 1.0)) ** 6)
    lp = 1.0 / np.sqrt(1.0 + (freqs / max(high_hz, 40.0)) ** 6)
    out = np.fft.irfft(spec * hp * lp, n=len(x))
    return out / (np.max(np.abs(out)) + 1e-8)


def felt_piano_note(midi: float, dur: float, vel: float = 0.7, rng: np.random.Generator | None = None) -> np.ndarray:
    """Warm felt-piano synthesis with decaying upper harmonics & soft felt hammer thump."""
    rng = rng or np.random.default_rng(42)
    n = int((dur + 1.2) * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f0 = midi_to_hz(midi)
    sig = np.zeros(n, dtype=np.float64)
    harmonics = [
        (1.0, 1.00, 1.35),
        (1.0005, 0.35, 1.45),
        (2.0004, 0.42, 2.30),
        (3.0012, 0.16, 3.80),
        (4.0025, 0.06, 5.50),
        (5.0040, 0.02, 7.20),
    ]
    for mult, amp, decay_rate in harmonics:
        if f0 * mult < SR * 0.42:
            env = np.exp(-t * decay_rate * (0.75 + 0.008 * max(0.0, midi - 48)))
            sig += amp * env * np.sin(2.0 * np.pi * f0 * mult * t + rng.uniform(0, 0.2))

    hammer = rng.normal(0, 1, min(int(0.03 * SR), n))
    hammer = np.convolve(hammer, np.ones(28) / 28.0, mode="same")
    sig[:len(hammer)] += hammer * np.exp(-np.arange(len(hammer)) / (0.005 * SR)) * 0.08 * vel

    att = int(0.014 * SR)
    if 0 < att < n:
        sig[:att] *= np.linspace(0.0, 1.0, att) ** 1.4
    rel_start = int(dur * SR)
    if rel_start < n:
        sig[rel_start:] *= np.exp(-np.linspace(0.0, 5.5, n - rel_start))
    return (sig * 0.22 * vel).astype(np.float64)


def warm_pad_chord(midis: list[float], dur: float, vel: float = 0.28) -> tuple[np.ndarray, np.ndarray]:
    """Lush stereo filtered warm ambient strings pad."""
    n = int((dur + 1.5) * SR)
    t = np.arange(n, dtype=np.float64) / SR
    l_ch = np.zeros(n, dtype=np.float64)
    r_ch = np.zeros(n, dtype=np.float64)
    for m in midis:
        f = midi_to_hz(m)
        for det, pan in [(-0.003, 0.25), (0.0, 0.5), (0.003, 0.75)]:
            vib = 1.0 + 0.0018 * np.sin(2 * np.pi * 4.2 * t + m)
            ph = 2 * np.pi * f * (1 + det) * np.cumsum(vib) / SR
            wave_val = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
            l_ch += wave_val * (1.0 - pan)
            r_ch += wave_val * pan
    att = min(int(1.2 * SR), n // 2)
    rel = min(int(1.6 * SR), n // 2)
    env = np.ones(n, dtype=np.float64)
    env[:att] = 0.5 - 0.5 * np.cos(np.pi * np.linspace(0, 1, att))
    env[n - rel:] = 0.5 + 0.5 * np.cos(np.pi * np.linspace(0, 1, rel))
    scale = (0.055 * vel) / max(1, len(midis))
    return l_ch * env * scale, r_ch * env * scale


def apply_stereo_reverb(left: np.ndarray, right: np.ndarray, wet: float = 0.28) -> tuple[np.ndarray, np.ndarray]:
    taps_l = [(0.029, 0.32), (0.061, 0.24), (0.107, 0.19), (0.173, 0.14), (0.251, 0.10), (0.377, 0.07), (0.521, 0.045)]
    taps_r = [(0.037, 0.32), (0.073, 0.24), (0.127, 0.19), (0.197, 0.14), (0.283, 0.10), (0.419, 0.07), (0.563, 0.045)]
    kernel = np.array([0.15, 0.22, 0.26, 0.22, 0.15])
    soft_l = np.convolve(left, kernel, mode="same")
    soft_r = np.convolve(right, kernel, mode="same")
    rev_l = np.zeros_like(left)
    rev_r = np.zeros_like(right)
    for d_s, g in taps_l:
        d = int(d_s * SR)
        if d < len(left):
            rev_l[d:] += soft_l[:-d] * g + soft_r[:-d] * (g * 0.35)
    for d_s, g in taps_r:
        d = int(d_s * SR)
        if d < len(right):
            rev_r[d:] += soft_r[:-d] * g + soft_l[:-d] * (g * 0.35)
    return left + rev_l * wet, right + rev_r * wet


def compute_vo_ducking_curve(vo_path: Path, total_samples: int) -> np.ndarray:
    """Smooth auto-ducking envelope (-5.5 dB during speech, swells back gently in pauses)."""
    pcm = subprocess.check_output([
        "ffmpeg", "-i", str(vo_path),
        "-f", "f32le", "-ac", "1", "-ar", str(SR),
        "-loglevel", "error", "pipe:1",
    ])
    vo = np.frombuffer(pcm, dtype=np.float32).astype(np.float64)
    if len(vo) < total_samples:
        vo = np.pad(vo, (0, total_samples - len(vo)))
    else:
        vo = vo[:total_samples]
    win = int(0.25 * SR)
    sq = vo * vo
    csum = np.cumsum(np.insert(sq, 0, 0.0))
    rms = np.sqrt(np.maximum(0.0, (csum[win:] - csum[:-win]) / win))
    rms = np.pad(rms, (win // 2, total_samples - len(rms) - win // 2), mode="edge")
    speech = np.clip((rms - 0.015) / 0.045, 0.0, 1.0)
    return 0.92 - 0.44 * speech


# === VERIFIED STUDIO-SAFE SFX PRIMITIVES ===
def sfx_whoosh(dur: float = 0.28, vol: float = 0.21, rng: np.random.Generator | None = None) -> tuple[np.ndarray, np.ndarray]:
    """Deep, warm cinematic whip-pan swoosh (70-780Hz pink air + sub-air body, 850Hz lowpass, ZERO whistle)."""
    rng = rng or np.random.default_rng(101)
    n = int(dur * SR)
    t = np.linspace(0.0, 1.0, n)
    low_air = bandpass_smooth(pink_noise(n, rng), 70.0, 360.0)
    mid_air = bandpass_smooth(pink_noise(n, rng), 220.0, 780.0)
    sub_freq = 55.0 + 42.0 * np.sin(np.pi * t) ** 1.5
    sub_body = np.sin(2.0 * np.pi * np.cumsum(sub_freq) / SR) * (np.sin(np.pi * t) ** 2.2)

    env_low = (t ** 1.4) * ((1.0 - t) ** 2.0)
    env_low /= np.max(env_low) + 1e-8
    env_mid = (t ** 2.2) * ((1.0 - t) ** 2.8)
    env_mid /= np.max(env_mid) + 1e-8

    sig = lowpass_smooth(low_air * env_low * 0.68 + mid_air * env_mid * 0.30 + sub_body * 0.36, 850.0)
    sig = sig / (np.max(np.abs(sig)) + 1e-8) * vol
    pan = 0.28 + 0.44 * (0.5 - 0.5 * np.cos(np.pi * t))
    return sig * (1.0 - pan), sig * pan


def sfx_tv_glitch(dur: float = 0.34, vol: float = 0.14, rng: np.random.Generator | None = None) -> tuple[np.ndarray, np.ndarray]:
    """Gentle, non-startling CRT power-off & muted static click (18ms soft ramp-in, <=1400Hz)."""
    rng = rng or np.random.default_rng(102)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    soft_static = bandpass_smooth(pink_noise(n, rng), 140.0, 1250.0)
    flutter = 0.55 + 0.45 * np.sin(2.0 * np.pi * 19.0 * t)
    hum_f = 360.0 * np.exp(-t * 6.5) + 75.0
    hum = np.sin(2.0 * np.pi * np.cumsum(hum_f) / SR) * np.exp(-t * 7.5) * 0.55
    tuk = np.sin(2.0 * np.pi * 150.0 * t) * np.exp(-t * 45.0) * 0.45

    sig = soft_static * flutter * np.exp(-t * 9.0) * 0.48 + hum + tuk
    ramp = min(int(0.018 * SR), n // 3)
    sig[:ramp] *= np.linspace(0.0, 1.0, ramp) ** 1.5
    sig = lowpass_smooth(sig, 1400.0)
    sig = sig / (np.max(np.abs(sig)) + 1e-8) * vol
    return sig, sig * 0.96


def sfx_pop(pitch: float = 520.0, vol: float = 0.26) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.11
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = pitch * np.exp(t * 7.0) * (1.0 - 0.5 * (t / dur))
    sig = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 36.0) * vol
    return sig, sig


def sfx_chime(midi: float = 84.0, dur: float = 1.2, vol: float = 0.22) -> tuple[np.ndarray, np.ndarray]:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi_to_hz(midi)
    sig = (
        np.sin(2 * np.pi * f * t) * np.exp(-t * 3.5)
        + 0.4 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 5.2)
        + 0.18 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 7.5)
    ) * vol
    att = int(0.006 * SR)
    sig[:att] *= np.linspace(0, 1, att)
    return sig, sig


def sfx_footstep(vol: float = 0.14, rng: np.random.Generator | None = None) -> tuple[np.ndarray, np.ndarray]:
    rng = rng or np.random.default_rng(103)
    dur = 0.08
    n = int(dur * SR)
    t = np.arange(n) / SR
    thud = np.convolve(rng.normal(0, 1, n), np.ones(35) / 35.0, mode="same")
    body = np.sin(2 * np.pi * 115 * np.exp(-t * 12) * t)
    sig = (thud * 0.6 + body * 0.4) * np.exp(-t * 42.0) * vol
    return sig, sig


def sfx_freeze(vol: float = 0.24, rng: np.random.Generator | None = None) -> tuple[np.ndarray, np.ndarray]:
    rng = rng or np.random.default_rng(104)
    dur = 0.65
    n = int(dur * SR)
    t = np.arange(n) / SR
    click = rng.normal(0, 1, int(0.03 * SR)) * np.exp(-np.arange(int(0.03 * SR)) / (0.006 * SR))
    ring = (
        np.sin(2 * np.pi * midi_to_hz(86) * t) * 0.5
        + np.sin(2 * np.pi * midi_to_hz(93) * t) * 0.35
    ) * np.exp(-t * 5.0)
    sig = ring * vol
    sig[:len(click)] += click * vol * 0.5
    return sig, sig * 0.96


def sfx_shimmer(dur: float = 0.9, base_midi: float = 77.0, vol: float = 0.18) -> tuple[np.ndarray, np.ndarray]:
    n = int(dur * SR)
    t = np.arange(n) / SR
    l_ch = np.zeros(n)
    r_ch = np.zeros(n)
    for idx, semi in enumerate([0, 4, 7, 12, 16, 19]):
        f = midi_to_hz(base_midi + semi)
        onset = idx * 0.055
        env = np.where(t >= onset, np.exp(-(t - onset) * 4.2) * np.minimum(1.0, (t - onset) / 0.03), 0.0)
        tone = np.sin(2 * np.pi * f * t) * env
        pan = 0.25 + 0.5 * (idx / 5.0)
        l_ch += tone * (1 - pan)
        r_ch += tone * pan
    return l_ch * vol, r_ch * vol


def sfx_heartbeat(vol: float = 0.24) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.55
    n = int(dur * SR)
    t = np.arange(n) / SR

    def beat(t0: float, f_start: float, gain: float):
        dt = np.maximum(0.0, t - t0)
        mask = (t >= t0).astype(np.float64)
        freq = f_start * np.exp(-dt * 6.0)
        return mask * np.sin(2 * np.pi * np.cumsum(freq * mask) / SR) * np.exp(-dt * 16.0) * gain

    sig = (beat(0.0, 72.0, 1.0) + beat(0.18, 62.0, 0.72)) * vol
    return sig, sig


def sfx_line_draw(dur: float = 0.85, vol: float = 0.14, rng: np.random.Generator | None = None) -> tuple[np.ndarray, np.ndarray]:
    """Delicate soft brush sweep + muted 3-note glass pluck (no slide-whistle)."""
    rng = rng or np.random.default_rng(105)
    n = int(dur * SR)
    t = np.linspace(0.0, 1.0, n)
    brush = bandpass_smooth(pink_noise(n, rng), 380.0, 1450.0)
    env = np.sin(np.pi * t) ** 1.6
    t_s = np.arange(n, dtype=np.float64) / SR
    notes = np.zeros(n)
    for idx, m in enumerate([69, 72, 76]):
        onset = idx * 0.22
        env_n = np.where(t_s >= onset, np.exp(-(t_s - onset) * 8.0) * np.minimum(1.0, (t_s - onset) / 0.015), 0.0)
        notes += np.sin(2.0 * np.pi * midi_to_hz(m) * t_s) * env_n * 0.25
    sig = (brush * env * 0.45 + notes) * vol
    pan = np.linspace(0.7, 0.3, n)
    return sig * (1.0 - pan), sig * pan


def sfx_soft_impact(vol: float = 0.28) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.85
    n = int(dur * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(88 * np.exp(-t * 3.5)) / SR) * np.exp(-t * 4.0)
    bell = np.sin(2 * np.pi * midi_to_hz(77) * t) * np.exp(-t * 3.2) * 0.32
    sig = (sub * 0.8 + bell) * vol
    att = int(0.01 * SR)
    sig[:att] *= np.linspace(0, 1, att)
    return sig, sig
