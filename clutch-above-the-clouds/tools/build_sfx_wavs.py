"""
Studio-Grade 44.1kHz Stereo Split-Layer FPS Hit & Firearm SFX Synthesizer for SKYLINE TACTICAL.
Implements Fox (Audio/UX) + Wolf (DSP Architecture) specs:
  1. sfx_dry_shot.wav    - Suppressed sci-fi carbine dry shot (4ms bolt click + 900->400Hz suppressed pfft + 120Hz stock thump; ZERO annoying buzzer!)
  2. sfx_body_thump.wav  - Unpitched heavy body impact (165->52Hz mono chest punch + 1.2kHz armor thwack, stays deep at any combo!)
  3. sfx_hit_tick.wav    - Pitched Aim-Lab/VALORANT hitmarker tick (3.2kHz + 4.8kHz tau=6ms snap + 1-sample transient, climbs pentatonic combo!)
  4. sfx_hs_punch.wav    - Unpitched heavy headshot punch (205->48Hz punch + 45Hz sub + >3kHz 8ms helmet crack)
  5. sfx_hs_dink.wav     - Iconic titanium helmet 'DINK!' (1800/1806Hz 6Hz stereo shimmer + 4180Hz + 7650Hz + 11900Hz inharmonic plate partials)
  6. sfx_flank_kill.wav  - Heavy Flanker intercept shatter (95->38Hz sub boom + 16 stereo-panned granular crystal shards + 1.5->2.25kHz 5th confirm)
  7. sfx_ally_hit.wav    - Muffled shield deflection + radio comms tritone (520->370Hz triangle + 110->70Hz thud)
"""
from pathlib import Path
import wave
import numpy as np

SR = 44100


def bandpass_fft(x: np.ndarray, lo_hz: float, hi_hz: float) -> np.ndarray:
    n = len(x)
    freqs = np.fft.rfftfreq(n, d=1.0 / SR)
    spec = np.fft.rfft(x)
    mask = np.zeros_like(freqs)
    bw_lo = max(20.0, lo_hz * 0.2)
    bw_hi = max(50.0, hi_hz * 0.2)
    mask[(freqs >= lo_hz) & (freqs <= hi_hz)] = 1.0
    lo_r = (freqs >= lo_hz - bw_lo) & (freqs < lo_hz)
    mask[lo_r] = 0.5 * (1 - np.cos(np.pi * (freqs[lo_r] - (lo_hz - bw_lo)) / bw_lo))
    hi_r = (freqs > hi_hz) & (freqs <= hi_hz + bw_hi)
    mask[hi_r] = 0.5 * (1 + np.cos(np.pi * (freqs[hi_r] - hi_hz) / bw_hi))
    return np.fft.irfft(spec * mask, n=n)


def exp_sweep_sine(t: np.ndarray, f0: float, f1: float, sweep_dur: float) -> np.ndarray:
    u = np.minimum(1.0, t / max(sweep_dur, 1e-5))
    f_t = f0 * ((f1 / f0) ** u)
    phase = 2.0 * np.pi * np.cumsum(f_t) / SR
    return np.sin(phase)


def save_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray, peak_db: float = -1.5):
    # Preserve razor-sharp transient attack (no dulling fade-in; clean 5ms fade-out)
    fo = min(int(0.005 * SR), len(left) // 4)
    if fo > 0:
        tail = np.linspace(1.0, 0.0, fo)
        left = left.copy()
        right = right.copy()
        left[-fo:] *= tail
        right[-fo:] *= tail
    left[0] = 0.0
    right[0] = 0.0

    peak = max(float(np.max(np.abs(left))), float(np.max(np.abs(right))), 1e-8)
    scale = (10.0 ** (peak_db / 20.0)) / peak
    stereo = np.stack([left * scale, right * scale], axis=1)
    pcm = np.clip(np.round(stereo * 32767.0), -32767, 32767).astype(np.int16)

    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"WROTE {path.name:20s} | {len(left)/SR*1000:5.0f} ms | {path.stat().st_size:6d} B")


def build_dry_shot(rng: np.random.Generator):
    dur = 0.095
    t = np.arange(int(SR * dur)) / SR
    # 4ms mechanical trigger/bolt click (>2.5kHz)
    click = bandpass_fft(rng.standard_normal(len(t)), 2500.0, 9500.0) * np.exp(-t / 0.0035) * 0.65
    # Suppressed gas "pfft" (400-1100Hz tight burst)
    pfft_l = bandpass_fft(rng.standard_normal(len(t)), 380.0, 1250.0) * np.exp(-t / 0.022) * 0.85
    pfft_r = bandpass_fft(rng.standard_normal(len(t)), 380.0, 1250.0) * np.exp(-t / 0.022) * 0.85
    # 125Hz mono stock thump (30ms)
    stock = exp_sweep_sine(t, 145.0, 72.0, 0.032) * np.exp(-t / 0.018) * 0.62
    # Subtle sci-fi magnetic rail tail (1100->700Hz)
    rail = exp_sweep_sine(t, 1150.0, 680.0, 0.05) * np.exp(-t / 0.018) * 0.22
    l = np.tanh((stock + click + pfft_l + rail) * 1.3)
    r = np.tanh((stock + click * 0.94 + pfft_r + rail) * 1.3)
    return l, r


def build_body_thump(rng: np.random.Generator):
    dur = 0.135
    t = np.arange(int(SR * dur)) / SR
    # Heavy mono chest punch: 170Hz -> 52Hz over 60ms, tau=36ms
    punch = np.tanh(exp_sweep_sine(t, 175.0, 52.0, 0.060) * 1.85) * np.exp(-t / 0.036) * 0.95
    # Tight muzzle/armor impact body (800-2200Hz, tau=18ms)
    imp_l = bandpass_fft(rng.standard_normal(len(t)), 750.0, 2400.0) * np.exp(-t / 0.018) * 0.72
    imp_r = bandpass_fft(rng.standard_normal(len(t)), 750.0, 2400.0) * np.exp(-t / 0.018) * 0.72
    return np.tanh((punch + imp_l) * 1.35), np.tanh((punch + imp_r) * 1.35)


def build_hit_tick(rng: np.random.Generator):
    dur = 0.055
    t = np.arange(int(SR * dur)) / SR
    # Ultra-crisp Aim-Lab / VALORANT hitmarker tick (3.2kHz + 4.8kHz, tau=6.5ms, L/R +-8 cents width)
    f1_l, f1_r = 3200.0 * (2 ** (-8 / 1200)), 3200.0 * (2 ** (8 / 1200))
    f2_l, f2_r = 4800.0 * (2 ** (-8 / 1200)), 4800.0 * (2 ** (8 / 1200))
    env = np.exp(-t / 0.0065)
    tone_l = np.tanh((np.sin(2 * np.pi * f1_l * t) + 0.52 * np.sin(2 * np.pi * f2_l * t)) * 1.55) * env
    tone_r = np.tanh((np.sin(2 * np.pi * f1_r * t) + 0.52 * np.sin(2 * np.pi * f2_r * t)) * 1.55) * env
    # Sharp >2.2kHz micro-snap impulse
    snap = bandpass_fft(rng.standard_normal(len(t)), 2200.0, 9000.0) * np.exp(-t / 0.0032) * 0.95
    # Secondary 8ms double-tick echo for meaty tactile CoD/Apex confirmation
    t2 = np.maximum(0.0, t - 0.008)
    snap2 = bandpass_fft(rng.standard_normal(len(t)), 2600.0, 8500.0) * np.exp(-t2 / 0.0035) * (t >= 0.008) * 0.52
    return np.tanh((tone_l + snap + snap2) * 1.3), np.tanh((tone_r + snap + snap2) * 1.3)


def build_hs_punch(rng: np.random.Generator):
    dur = 0.16
    t = np.arange(int(SR * dur)) / SR
    # Deep 205->48Hz punch + 45Hz sub weight + 8ms >3kHz helmet armor crack
    punch = np.tanh(exp_sweep_sine(t, 205.0, 48.0, 0.068) * 2.0) * np.exp(-t / 0.048) * 0.92
    sub = np.sin(2 * np.pi * 46.0 * t) * np.exp(-t / 0.065) * 0.45
    crack_l = bandpass_fft(rng.standard_normal(len(t)), 2800.0, 11000.0) * np.exp(-t / 0.0085) * 1.05
    crack_r = bandpass_fft(rng.standard_normal(len(t)), 2800.0, 11000.0) * np.exp(-t / 0.0085) * 1.05
    return np.tanh((punch + sub + crack_l) * 1.35), np.tanh((punch + sub + crack_r) * 1.35)


def build_hs_dink(rng: np.random.Generator):
    dur = 0.30
    t = np.arange(int(SR * dur)) / SR
    # Titanium helmet plate inharmonic partials (1.8kHz with 6Hz stereo shimmer, 4.18kHz, 7.65kHz, 11.9kHz)
    bend = 1.0 + 0.018 * np.exp(-t / 0.006)
    attack = 1.0 - np.exp(-t / 0.0005)
    p1_l = np.sin(2 * np.pi * 1800.0 * bend * t) * np.exp(-t / 0.145) * 1.00
    p1_r = np.sin(2 * np.pi * 1806.0 * bend * t + 0.35) * np.exp(-t / 0.145) * 1.00
    p2_l = np.sin(2 * np.pi * 4180.0 * bend * t) * np.exp(-t / 0.092) * 0.58
    p2_r = np.sin(2 * np.pi * 4192.0 * bend * t + 0.7) * np.exp(-t / 0.092) * 0.58
    p3 = np.sin(2 * np.pi * 7650.0 * t) * np.exp(-t / 0.052) * 0.32
    p4 = np.sin(2 * np.pi * 11900.0 * t) * np.exp(-t / 0.026) * 0.14

    # Subtle high-passed plate early reflections (14ms & 29ms) for crisp stadium sheen
    l_dry = (p1_l + p2_l + p3 + p4) * attack
    r_dry = (p1_r + p2_r + p3 + p4) * attack
    s1, s2 = int(0.014 * SR), int(0.029 * SR)
    l_wet = l_dry + 0.14 * np.pad(r_dry[:-s1], (s1, 0)) + 0.08 * np.pad(l_dry[:-s2], (s2, 0))
    r_wet = r_dry + 0.14 * np.pad(l_dry[:-s1], (s1, 0)) + 0.08 * np.pad(r_dry[:-s2], (s2, 0))
    return np.tanh(l_wet * 1.2), np.tanh(r_wet * 1.2)


def build_flank_kill(rng: np.random.Generator):
    dur = 0.42
    t = np.arange(int(SR * dur)) / SR
    # 1. Mono sub-boom (115 -> 38Hz, tau=130ms)
    boom = np.tanh(exp_sweep_sine(t, 115.0, 38.0, 0.18) * 2.1) * np.exp(-t / 0.125) * 0.90
    # 2. Plasma intercept zap (1350 -> 190Hz)
    zap = np.tanh(exp_sweep_sine(t, 1350.0, 190.0, 0.11) * 1.6) * np.exp(-t / 0.065) * 0.45
    # 3. 16 stereo-panned granular crystal/armor shatter shards (3kHz - 8.8kHz)
    shards_l = np.zeros_like(t)
    shards_r = np.zeros_like(t)
    for i in range(16):
        onset = float(rng.uniform(0.002, 0.16) ** 1.25)
        freq = float(rng.uniform(2900.0, 8800.0))
        tau = float(rng.uniform(0.016, 0.038))
        pan = float(rng.uniform(-0.9, 0.9))
        ts = np.maximum(0.0, t - onset)
        g = (t >= onset).astype(np.float64) * np.exp(-ts / tau) * 0.16
        sig = np.sin(2 * np.pi * freq * ts) * g
        shards_l += sig * np.sqrt(0.5 * (1.0 - pan))
        shards_r += sig * np.sqrt(0.5 * (1.0 + pan))
    burst = bandpass_fft(rng.standard_normal(len(t)), 2800.0, 7500.0) * np.exp(-t / 0.065) * 0.55
    # 4. Perfect-fifth tactical confirm chime (1500Hz @ 5ms -> 2250Hz @ 72ms)
    tc1 = np.maximum(0.0, t - 0.005)
    c1 = np.sin(2 * np.pi * 1500.0 * tc1) * np.exp(-tc1 / 0.045) * (t >= 0.005) * 0.36
    tc2 = np.maximum(0.0, t - 0.072)
    c2 = np.sin(2 * np.pi * 2250.0 * tc2) * np.exp(-tc2 / 0.065) * (t >= 0.072) * 0.42

    l = np.tanh((boom + zap + burst + shards_l + c1 + c2) * 1.28)
    r = np.tanh((boom + zap + burst * 0.95 + shards_r + c1 + c2) * 1.28)
    return l, r


def build_ally_hit():
    dur = 0.25
    t = np.arange(int(SR * dur)) / SR
    # Muffled shield thud (115 -> 68Hz) + soft filtered triangle comms tritone (520Hz -> 370Hz)
    thud = exp_sweep_sine(t, 118.0, 68.0, 0.085) * np.exp(-t / 0.06) * 0.65
    n1 = (2 / np.pi) * np.arcsin(np.sin(2 * np.pi * 520.0 * t)) * (t < 0.095) * np.exp(-t / 0.075) * 0.45
    t2 = np.maximum(0.0, t - 0.098)
    n2_l = (2 / np.pi) * np.arcsin(np.sin(2 * np.pi * 368.0 * t2)) * (t >= 0.098) * np.exp(-t2 / 0.095) * 0.48
    n2_r = (2 / np.pi) * np.arcsin(np.sin(2 * np.pi * 372.0 * t2)) * (t >= 0.098) * np.exp(-t2 / 0.095) * 0.48
    l = bandpass_fft(thud + n1 + n2_l, 85.0, 2600.0)
    r = bandpass_fft(thud + n1 + n2_r, 85.0, 2600.0)
    return l, r


def main():
    out_dir = Path(__file__).resolve().parent.parent / "assets"
    out_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(20261220)

    save_stereo_wav(out_dir / "sfx_dry_shot.wav", *build_dry_shot(rng), peak_db=-6.5)
    save_stereo_wav(out_dir / "sfx_body_thump.wav", *build_body_thump(rng), peak_db=-2.2)
    save_stereo_wav(out_dir / "sfx_hit_tick.wav", *build_hit_tick(rng), peak_db=-2.0)
    save_stereo_wav(out_dir / "sfx_hs_punch.wav", *build_hs_punch(rng), peak_db=-1.2)
    save_stereo_wav(out_dir / "sfx_hs_dink.wav", *build_hs_dink(rng), peak_db=-0.8)
    save_stereo_wav(out_dir / "sfx_flank_kill.wav", *build_flank_kill(rng), peak_db=-0.8)
    save_stereo_wav(out_dir / "sfx_ally_hit.wav", *build_ally_hit(), peak_db=-4.5)


if __name__ == "__main__":
    main()
