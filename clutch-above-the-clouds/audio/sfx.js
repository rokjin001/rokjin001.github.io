// Dual-Bus Studio Esports Audio Engine (Fox + Wolf Spec)
// - Bus 1 (SFX): 7 split-layer 44.1kHz stereo FPS WAVs (unpitched sub-punch + pentatonic hitmarker ticks + titanium helmet DINKs)
// - Bus 2 (BGM): Real studio 143 BPM Liquid Drum & Bass CC0 track with 2.2/4.5kHz SFX-carve EQ,
//                VALORANT/Apex-style 650Hz lobby low-pass -> 20kHz arena filter reveal, Final-12s Overdrive lift, and Radar Ping sidechain ducking!

const PENTATONIC_CENTS = [0, 200, 400, 700, 900, 1200, 1400, 1600];

const WAV_MANIFEST = {
  dryShot: "../assets/sfx_dry_shot.wav?v=6",
  bodyThump: "../assets/sfx_body_thump.wav?v=6",
  hitTick: "../assets/sfx_hit_tick.wav?v=6",
  hsPunch: "../assets/sfx_hs_punch.wav?v=6",
  hsDink: "../assets/sfx_hs_dink.wav?v=6",
  flankKill: "../assets/sfx_flank_kill.wav?v=6",
  allyHit: "../assets/sfx_ally_hit.wav?v=6",
};

const BGM_URL = new URL("../assets/bgm_skyline_dnb.mp3?v=6", import.meta.url).href;
const LS_SFX = "stdf60.sfx_muted";
const LS_BGM = "stdf60.bgm_muted";

export class TacticalAudio {
  constructor() {
    this.ctx = null;
    this.comp = null;
    this.sfxMuteGain = null;
    this.bgmMuteGain = null;
    this.bgmStateGain = null;
    this.bgmDuckGain = null;
    this.bgmLPF = null;
    this.bgmAirShelf = null;

    this.muted = this.readStorageBool(LS_SFX, false);
    this.bgmMuted = this.readStorageBool(LS_BGM, false);

    this.noiseBuf = null;
    this.buffers = {};
    this.rawArrayBuffers = {};

    this.bgmRaw = null;
    this.bgmBuffer = null;
    this.bgmSource = null;
    this.bgmStarted = false;
    this.bgmDesiredPhase = "lobby"; // "lobby" | "active" | "overdrive"

    this.loadingStarted = false;
    this.voices = [];
    this.hsStreak = 0;
    this.lastComboAt = 0;
    this.allyTimestamps = [];

    this.prefetchRaw();
  }

  readStorageBool(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      if (v === "1") return true;
      if (v === "0") return false;
    } catch {}
    return fallback;
  }

  writeStorageBool(key, val) {
    try {
      localStorage.setItem(key, val ? "1" : "0");
    } catch {}
  }

  prefetchRaw() {
    if (this.loadingStarted) return;
    this.loadingStarted = true;

    // 1. Prefetch 7 short SFX WAVs
    for (const [key, rel] of Object.entries(WAV_MANIFEST)) {
      const url = new URL(rel, import.meta.url).href;
      fetch(url)
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
        .then(ab => {
          this.rawArrayBuffers[key] = ab;
          if (this.ctx && !this.buffers[key]) this.decodeOne(key, ab);
        })
        .catch(() => {});
    }

    // 2. Prefetch studio CC0 143 BPM Liquid Drum & Bass BGM
    fetch(BGM_URL)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then(ab => {
        this.bgmRaw = ab;
        if (this.ctx && !this.bgmBuffer) this.decodeBgm(ab);
      })
      .catch(() => {});
  }

  decodeOne(key, ab) {
    if (!this.ctx || this.buffers[key]) return;
    this.ctx
      .decodeAudioData(ab.slice(0))
      .then(decoded => {
        this.buffers[key] = decoded;
      })
      .catch(() => {});
  }

  decodeBgm(ab) {
    if (!this.ctx || this.bgmBuffer) return;
    this.ctx
      .decodeAudioData(ab.slice(0))
      .then(decoded => {
        this.bgmBuffer = decoded;
        this.tryStartBgmLoop();
      })
      .catch(() => {});
  }

  initContext() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC({ latencyHint: "interactive" });
    } catch {
      this.ctx = new AC();
    }

    const now = this.ctx.currentTime;

    // Shared Master Compressor (-10 dB, 3.5:1, 1ms attack) -> destination
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.setValueAtTime(-10, now);
    this.comp.knee.setValueAtTime(6, now);
    this.comp.ratio.setValueAtTime(3.5, now);
    this.comp.attack.setValueAtTime(0.001, now);
    this.comp.release.setValueAtTime(0.08, now);
    this.comp.connect(this.ctx.destination);

    // Bus 1: Independent SFX Bus
    this.sfxMuteGain = this.ctx.createGain();
    this.sfxMuteGain.gain.setValueAtTime(this.muted ? 0 : 0.94, now);
    this.sfxMuteGain.connect(this.comp);

    // Bus 2: Independent BGM Bus with SFX-Carve EQ + State LPF + Sidechain Ducking
    const carvePing = this.ctx.createBiquadFilter();
    carvePing.type = "peaking";
    carvePing.frequency.setValueAtTime(2200, now);
    carvePing.Q.setValueAtTime(1.0, now);
    carvePing.gain.setValueAtTime(-5.0, now);

    const carveDink = this.ctx.createBiquadFilter();
    carveDink.type = "peaking";
    carveDink.frequency.setValueAtTime(4500, now);
    carveDink.Q.setValueAtTime(1.4, now);
    carveDink.gain.setValueAtTime(-4.0, now);

    this.bgmAirShelf = this.ctx.createBiquadFilter();
    this.bgmAirShelf.type = "highshelf";
    this.bgmAirShelf.frequency.setValueAtTime(6000, now);
    this.bgmAirShelf.gain.setValueAtTime(0, now);

    this.bgmLPF = this.ctx.createBiquadFilter();
    this.bgmLPF.type = "lowpass";
    this.bgmLPF.frequency.setValueAtTime(680, now);
    this.bgmLPF.Q.setValueAtTime(0.7, now);

    this.bgmDuckGain = this.ctx.createGain();
    this.bgmDuckGain.gain.setValueAtTime(1.0, now);

    this.bgmStateGain = this.ctx.createGain();
    this.bgmStateGain.gain.setValueAtTime(0.16, now);

    this.bgmMuteGain = this.ctx.createGain();
    this.bgmMuteGain.gain.setValueAtTime(this.bgmMuted ? 0 : 1.0, now);

    this.bgmEntryNode = carvePing;
    carvePing
      .connect(carveDink)
      .connect(this.bgmAirShelf)
      .connect(this.bgmLPF)
      .connect(this.bgmDuckGain)
      .connect(this.bgmStateGain)
      .connect(this.bgmMuteGain)
      .connect(this.comp);

    // Precompute fallback noise buffer
    const len = Math.floor(this.ctx.sampleRate * 0.22);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    this.noiseBuf = buf;

    for (const [key, ab] of Object.entries(this.rawArrayBuffers)) {
      this.decodeOne(key, ab);
    }
    if (this.bgmRaw) {
      this.decodeBgm(this.bgmRaw);
    }

    return this.ctx;
  }

  ensure() {
    const ctx = this.initContext();
    if (!ctx) return null;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    this.tryStartBgmLoop();
    return this.muted ? null : ctx;
  }

  unlockAndStartBgm() {
    const ctx = this.initContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    this.tryStartBgmLoop();
  }

  tryStartBgmLoop() {
    if (this.bgmStarted || !this.ctx || !this.bgmBuffer || !this.bgmEntryNode) return;
    // Only start once AudioContext is unlocked/running or resuming on user gesture
    if (this.ctx.state === "closed") return;
    this.bgmStarted = true;
    const src = this.ctx.createBufferSource();
    src.buffer = this.bgmBuffer;
    src.loop = true;
    src.connect(this.bgmEntryNode);
    src.start(0);
    this.bgmSource = src;
    this.applyBgmPhase(this.bgmDesiredPhase);
  }

  setBgmPhase(phase) {
    this.bgmDesiredPhase = phase;
    this.unlockAndStartBgm();
    this.applyBgmPhase(phase);
  }

  applyBgmPhase(phase) {
    if (!this.ctx || !this.bgmLPF || !this.bgmStateGain || !this.bgmAirShelf) return;
    const now = this.ctx.currentTime;

    this.bgmLPF.frequency.cancelScheduledValues(now);
    this.bgmStateGain.gain.cancelScheduledValues(now);
    this.bgmAirShelf.gain.cancelScheduledValues(now);

    const curFreq = Math.max(200, this.bgmLPF.frequency.value || 680);
    this.bgmLPF.frequency.setValueAtTime(curFreq, now);
    this.bgmStateGain.gain.setValueAtTime(this.bgmStateGain.gain.value, now);
    this.bgmAirShelf.gain.setValueAtTime(this.bgmAirShelf.gain.value, now);

    if (phase === "active") {
      // Arena doors open: muffled 680Hz expands to crisp 20kHz over 0.55s!
      this.bgmLPF.frequency.exponentialRampToValueAtTime(20000, now + 0.55);
      this.bgmStateGain.gain.linearRampToValueAtTime(0.24, now + 0.45);
      this.bgmAirShelf.gain.linearRampToValueAtTime(0.0, now + 0.35);
    } else if (phase === "overdrive") {
      // Final 12s Clutch Overdrive: subtle +2.2dB energy lift & +3.5dB 6kHz hi-hat air!
      this.bgmLPF.frequency.exponentialRampToValueAtTime(20000, now + 0.25);
      this.bgmStateGain.gain.linearRampToValueAtTime(0.31, now + 1.1);
      this.bgmAirShelf.gain.linearRampToValueAtTime(3.5, now + 1.1);
    } else {
      // "lobby" / Post-Match Telemetry Card: cool VALORANT/Apex muffled lounge beat (680Hz)
      this.bgmLPF.frequency.exponentialRampToValueAtTime(680, now + 0.38);
      this.bgmStateGain.gain.linearRampToValueAtTime(0.16, now + 0.38);
      this.bgmAirShelf.gain.linearRampToValueAtTime(0.0, now + 0.3);
    }
  }

  duckBgm(targetGain = 0.42, holdSec = 0.22, releaseTau = 0.12) {
    if (!this.ctx || !this.bgmDuckGain) return;
    const now = this.ctx.currentTime;
    this.bgmDuckGain.gain.cancelScheduledValues(now);
    this.bgmDuckGain.gain.setValueAtTime(this.bgmDuckGain.gain.value, now);
    this.bgmDuckGain.gain.linearRampToValueAtTime(targetGain, now + 0.015);
    this.bgmDuckGain.gain.setTargetAtTime(1.0, now + 0.015 + holdSec, releaseTau);
  }

  toggleMute() {
    this.muted = !this.muted;
    this.writeStorageBool(LS_SFX, this.muted);
    this.initContext();
    if (this.sfxMuteGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.sfxMuteGain.gain.cancelScheduledValues(now);
      this.sfxMuteGain.gain.setValueAtTime(this.sfxMuteGain.gain.value, now);
      this.sfxMuteGain.gain.linearRampToValueAtTime(this.muted ? 0 : 0.94, now + 0.06);
    }
    return this.muted;
  }

  toggleBgm() {
    this.bgmMuted = !this.bgmMuted;
    this.writeStorageBool(LS_BGM, this.bgmMuted);
    this.unlockAndStartBgm();
    if (this.bgmMuteGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmMuteGain.gain.cancelScheduledValues(now);
      this.bgmMuteGain.gain.setValueAtTime(this.bgmMuteGain.gain.value, now);
      this.bgmMuteGain.gain.linearRampToValueAtTime(this.bgmMuted ? 0 : 1.0, now + 0.09);
    }
    return this.bgmMuted;
  }

  playBuffer(key, { gain = 1.0, detuneCents = 0, delaySec = 0, jitterCents = 22 } = {}) {
    const ctx = this.ensure();
    if (!ctx || !this.buffers[key]) return false;

    if (this.voices.length >= 12) {
      const oldest = this.voices.shift();
      try {
        oldest.src.stop();
        oldest.src.disconnect();
        oldest.g.disconnect();
      } catch {}
    }

    const now = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers[key];
    const randCents = (Math.random() * 2 - 1) * jitterCents;
    src.detune.setValueAtTime(detuneCents + randCents, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain * (0.95 + Math.random() * 0.1), now);

    src.connect(g).connect(this.sfxMuteGain);
    const voice = { src, g };
    this.voices.push(voice);
    src.onended = () => {
      const idx = this.voices.indexOf(voice);
      if (idx >= 0) this.voices.splice(idx, 1);
      try {
        src.disconnect();
        g.disconnect();
      } catch {}
    };
    src.start(now);
    return true;
  }

  playShotHit({ headshot = false, fastFlick = false, combo = 1, overdrive = false } = {}) {
    const ctx = this.ensure();
    if (!ctx) return;

    const nowMs = performance.now();
    if (nowMs - this.lastComboAt > 1800) this.hsStreak = 0;
    this.lastComboAt = nowMs;

    const stepIdx = Math.min(Math.max(combo - 1, 0), PENTATONIC_CENTS.length - 1);
    const tickCents = PENTATONIC_CENTS[stepIdx] + (overdrive ? 100 : 0);
    const tickBoost = 1.0 + stepIdx * 0.035;

    if (headshot) {
      this.hsStreak++;
      this.duckBgm(0.65, 0.12, 0.09);
      const hasPunch = this.playBuffer("hsPunch", { gain: 1.0, jitterCents: 16 });
      this.playBuffer("hitTick", { gain: 0.78 * tickBoost, detuneCents: tickCents, delaySec: 0.003, jitterCents: 14 });
      const dinkCents = Math.min((this.hsStreak - 1) * 100, 500);
      const hasDink = this.playBuffer("hsDink", {
        gain: 1.08,
        detuneCents: dinkCents,
        delaySec: 0.005,
        jitterCents: 12,
      });
      if (this.hsStreak >= 3) {
        this.playBuffer("hsDink", { gain: 0.28, detuneCents: 1200, delaySec: 0.008, jitterCents: 10 });
      }
      if (!hasPunch || !hasDink) this.fallbackHit(ctx, true, tickCents);
    } else {
      this.hsStreak = 0;
      this.playBuffer("dryShot", { gain: 0.52, jitterCents: 28 });
      const hasThump = this.playBuffer("bodyThump", { gain: 0.96, jitterCents: 18 });
      const hasTick = this.playBuffer("hitTick", {
        gain: (fastFlick ? 1.05 : 0.92) * tickBoost,
        detuneCents: tickCents + (fastFlick ? 200 : 0),
        delaySec: 0.004,
        jitterCents: 15,
      });
      if (!hasThump || !hasTick) this.fallbackHit(ctx, false, tickCents);
    }
  }

  fallbackHit(ctx, headshot, cents) {
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(headshot ? 200 : 165, now);
    sub.frequency.exponentialRampToValueAtTime(52, now + 0.065);
    sg.gain.setValueAtTime(0.38, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    sub.connect(sg).connect(this.sfxMuteGain);
    sub.start(now);
    sub.stop(now + 0.095);

    const hi = ctx.createOscillator();
    const hg = ctx.createGain();
    hi.type = "sine";
    hi.frequency.setValueAtTime((headshot ? 1820 : 2800) * Math.pow(2, cents / 1200), now + 0.004);
    hg.gain.setValueAtTime(headshot ? 0.25 : 0.16, now + 0.004);
    hg.gain.exponentialRampToValueAtTime(0.001, now + (headshot ? 0.16 : 0.035));
    hi.connect(hg).connect(this.sfxMuteGain);
    hi.start(now + 0.004);
    hi.stop(now + (headshot ? 0.17 : 0.04));
  }

  playFlankClear() {
    this.duckBgm(0.5, 0.18, 0.12);
    const ctx = this.ensure();
    if (!ctx) return;
    this.playBuffer("hsPunch", { gain: 0.72, jitterCents: 15 });
    const ok = this.playBuffer("flankKill", { gain: 1.05, delaySec: 0.003, jitterCents: 16 });
    if (!ok) {
      [783.99, 1174.66, 1567.98].forEach((freq, i) => {
        const t = ctx.currentTime + i * 0.045;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(g).connect(this.sfxMuteGain);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    }
  }

  playDryMiss() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.hsStreak = 0;
    const ok = this.playBuffer("dryShot", { gain: 0.74, jitterCents: 55 });
    if (!ok && this.noiseBuf) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(750, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      src.connect(bp).connect(g).connect(this.sfxMuteGain);
      src.start(now);
      src.stop(now + 0.065);
    }
  }

  playAllyPenalty() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.hsStreak = 0;
    const nowMs = performance.now();
    this.allyTimestamps = this.allyTimestamps.filter(t => nowMs - t < 2000);
    if (this.allyTimestamps.length && nowMs - this.allyTimestamps[this.allyTimestamps.length - 1] < 220) return;
    this.allyTimestamps.push(nowMs);
    const spamAtten = this.allyTimestamps.length >= 3 ? 0.68 : 0.92;
    const ok = this.playBuffer("allyHit", { gain: spamAtten, jitterCents: 12 });
    if (!ok) this.playBreach();
  }

  playBreach() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.hsStreak = 0;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.18);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g).connect(this.sfxMuteGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playRadarPing() {
    // Duck BGM immediately so the player ALWAYS hears the off-screen radar alert clearly!
    this.duckBgm(0.42, 0.22, 0.12);
    const ctx = this.ensure();
    if (!ctx) return;
    [1046.5, 1567.98].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g).connect(this.sfxMuteGain);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  playWhipPan() {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuf) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.065);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.135);
    filter.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(filter).connect(g).connect(this.sfxMuteGain);
    src.start(now);
    src.stop(now + 0.145);
  }

  playClutchTick() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1046.5, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g).connect(this.sfxMuteGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playTierReveal(highTier = true) {
    const ctx = this.ensure();
    if (!ctx) return;
    const notes = highTier ? [523.25, 659.25, 783.99, 1046.5, 1318.51] : [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, idx) => {
      const t = ctx.currentTime + idx * 0.075;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g).connect(this.sfxMuteGain);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }
}
