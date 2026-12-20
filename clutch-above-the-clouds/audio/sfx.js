// Split-Layer Studio 44.1kHz Stereo FPS Audio Engine (Fox + Wolf Spec)
// Separates unpitched sub-bass punch/firearm body from pentatonic-pitched hitmarker ticks & metallic helmet DINKs!

const PENTATONIC_CENTS = [0, 200, 400, 700, 900, 1200, 1400, 1600];

const WAV_MANIFEST = {
  dryShot: "../assets/sfx_dry_shot.wav?v=5",
  bodyThump: "../assets/sfx_body_thump.wav?v=5",
  hitTick: "../assets/sfx_hit_tick.wav?v=5",
  hsPunch: "../assets/sfx_hs_punch.wav?v=5",
  hsDink: "../assets/sfx_hs_dink.wav?v=5",
  flankKill: "../assets/sfx_flank_kill.wav?v=5",
  allyHit: "../assets/sfx_ally_hit.wav?v=5",
};

export class TacticalAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.comp = null;
    this.muted = false;
    this.noiseBuf = null;
    this.buffers = {};
    this.rawArrayBuffers = {};
    this.loadingStarted = false;
    this.voices = [];
    this.hsStreak = 0;
    this.lastComboAt = 0;
    this.allyTimestamps = [];

    // Start pre-fetching raw WAV bytes immediately so decoding is instantaneous on first click
    this.prefetchRaw();
  }

  prefetchRaw() {
    if (this.loadingStarted) return;
    this.loadingStarted = true;
    for (const [key, rel] of Object.entries(WAV_MANIFEST)) {
      const url = new URL(rel, import.meta.url).href;
      fetch(url)
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
        .then(ab => {
          this.rawArrayBuffers[key] = ab;
          if (this.ctx && !this.buffers[key]) {
            this.decodeOne(key, ab);
          }
        })
        .catch(() => {});
    }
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

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC({ latencyHint: "interactive" });
      } catch {
        this.ctx = new AC();
      }

      // Master Bus: Voices -> Headroom -> DynamicsCompressor (-12dB, 4:1, 1ms attack) -> MasterGain -> Destination
      this.comp = this.ctx.createDynamicsCompressor();
      this.comp.threshold.setValueAtTime(-12, this.ctx.currentTime);
      this.comp.knee.setValueAtTime(6, this.ctx.currentTime);
      this.comp.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.comp.attack.setValueAtTime(0.001, this.ctx.currentTime);
      this.comp.release.setValueAtTime(0.08, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.92, this.ctx.currentTime);
      this.comp.connect(this.masterGain).connect(this.ctx.destination);

      // Precompute fallback noise buffer at native sample rate
      const len = Math.floor(this.ctx.sampleRate * 0.22);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      this.noiseBuf = buf;

      // Decode any already-fetched WAVs immediately
      for (const [key, ab] of Object.entries(this.rawArrayBuffers)) {
        this.decodeOne(key, ab);
      }
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.muted ? null : this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.92, this.ctx.currentTime);
    }
    return this.muted;
  }

  playBuffer(key, { gain = 1.0, detuneCents = 0, delaySec = 0, jitterCents = 22 } = {}) {
    const ctx = this.ensure();
    if (!ctx || !this.buffers[key]) return false;

    // Cap simultaneous active voices at 12 (drop oldest cleanly)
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
    const randGain = gain * (0.95 + Math.random() * 0.1);
    g.gain.setValueAtTime(randGain, now);

    src.connect(g).connect(this.comp);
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
    if (nowMs - this.lastComboAt > 1800) {
      // Soft audio pitch reset if player paused >1.8s between targets
      this.hsStreak = 0;
    }
    this.lastComboAt = nowMs;

    const stepIdx = Math.min(Math.max(combo - 1, 0), PENTATONIC_CENTS.length - 1);
    const tickCents = PENTATONIC_CENTS[stepIdx] + (overdrive ? 100 : 0);
    const tickBoost = 1.0 + stepIdx * 0.035;

    if (headshot) {
      this.hsStreak++;
      // 1. Unpitched heavy 205->48Hz headshot sub-punch + helmet crack
      const hasPunch = this.playBuffer("hsPunch", { gain: 1.0, jitterCents: 16 });
      // 2. Crisp hitmarker tick (+3ms)
      this.playBuffer("hitTick", { gain: 0.78 * tickBoost, detuneCents: tickCents, delaySec: 0.003, jitterCents: 14 });
      // 3. Iconic Titanium Helmet 'DINK!' (+5ms, climbs +100 cents per consecutive headshot!)
      const dinkCents = Math.min((this.hsStreak - 1) * 100, 500);
      const hasDink = this.playBuffer("hsDink", {
        gain: 1.08,
        detuneCents: dinkCents,
        delaySec: 0.005,
        jitterCents: 12,
      });
      // Sparkle octave layer on 3+ consecutive headshots!
      if (this.hsStreak >= 3) {
        this.playBuffer("hsDink", {
          gain: 0.28,
          detuneCents: 1200,
          delaySec: 0.008,
          jitterCents: 10,
        });
      }
      if (!hasPunch || !hasDink) this.fallbackHit(ctx, true, tickCents);
    } else {
      this.hsStreak = 0;
      // 1. Suppressed tactical firearm snap + Unpitched heavy 175->52Hz body chest thump
      this.playBuffer("dryShot", { gain: 0.52, jitterCents: 28 });
      const hasThump = this.playBuffer("bodyThump", { gain: 0.96, jitterCents: 18 });
      // 2. Crisp pentatonic Aim-Lab / VALORANT hitmarker tick (+4ms so punch & tick both cut cleanly!)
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
    // Sub-punch kick fallback
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(headshot ? 200 : 165, now);
    sub.frequency.exponentialRampToValueAtTime(52, now + 0.065);
    sg.gain.setValueAtTime(0.38, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    sub.connect(sg).connect(this.comp);
    sub.start(now);
    sub.stop(now + 0.095);

    // Metallic dink / tick fallback
    const hi = ctx.createOscillator();
    const hg = ctx.createGain();
    hi.type = "sine";
    hi.frequency.setValueAtTime((headshot ? 1820 : 2800) * Math.pow(2, cents / 1200), now + 0.004);
    hg.gain.setValueAtTime(headshot ? 0.25 : 0.16, now + 0.004);
    hg.gain.exponentialRampToValueAtTime(0.001, now + (headshot ? 0.16 : 0.035));
    hi.connect(hg).connect(this.comp);
    hi.start(now + 0.004);
    hi.stop(now + (headshot ? 0.17 : 0.04));
  }

  playFlankClear() {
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
        osc.connect(g).connect(this.comp);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    }
  }

  playDryMiss() {
    // Suppressed sci-fi carbine dry shot ("click-pfft" + stock thump) — NEVER an annoying buzzer!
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
      src.connect(bp).connect(g).connect(this.comp);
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
    osc.connect(g).connect(this.comp);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playRadarPing() {
    const ctx = this.ensure();
    if (!ctx) return;
    [1046.5, 1567.98].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g).connect(this.comp);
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
    src.connect(filter).connect(g).connect(this.comp);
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
    osc.connect(g).connect(this.comp);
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
      osc.connect(g).connect(this.comp);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }
}
