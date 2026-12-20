import { ArcadeAudio } from "../audio/sfx.js";
import { BoothLeaderboard } from "../storage/leaderboard.js";

// Deterministic PRNG (Mulberry32) so seeded booth runs & replays are 100% reproducible
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tuned via 3,000-run automated AI playtest simulation (tools/playtest_sim.py)
const CFG = {
  roundSec: 60.0,
  overtimeStart: 50.0,
  baseSpawn: 0.88,
  minSpawn: 0.36,
  baseRadius: 44,
  minRadius: 24,
  baseLife: 1.45,
  minLife: 0.62,
  startAlt: 55,
  maxAlt: 100,
  hitAltGain: 3.8,
  missAltLoss: 16.0,
  expireAltLoss: 14.5,
};

export class ClutchGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audio = new ArcadeAudio();
    this.state = "ATTRACT"; // ATTRACT | PLAYING | OVER
    this.seed = 202609;
    this.rng = mulberry32(this.seed);
    this.clouds = [];
    this.targets = [];
    this.sparks = [];
    this.popups = [];
    this.resetMetrics();
    this.initClouds();
    this.lastTs = 0;
    this.bindEvents();
    this.renderLeaderboard();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  resetMetrics() {
    this.elapsed = 0;
    this.spawnTimer = 0.25;
    this.altitude = CFG.startAlt;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hits = 0;
    this.misses = 0;
    this.lastWholeSec = 60;
    this.targets = [];
    this.sparks = [];
    this.popups = [];
    this.shake = 0;
    this.jetY = 300;
    this.cleared = false;
  }

  initClouds() {
    this.clouds = [];
    for (let i = 0; i < 12; i++) {
      this.clouds.push({
        x: Math.random() * this.canvas.width,
        y: 60 + Math.random() * (this.canvas.height - 140),
        w: 110 + Math.random() * 140,
        h: 36 + Math.random() * 28,
        speed: 18 + Math.random() * 34,
        alpha: 0.14 + Math.random() * 0.22,
      });
    }
  }

  startRun(customSeed = null) {
    this.seed = customSeed ?? (Date.now() & 0xfffffff);
    this.rng = mulberry32(this.seed);
    this.resetMetrics();
    this.state = "PLAYING";
    this.audio.ensure();
    document.getElementById("overlay-start")?.classList.add("hidden");
    document.getElementById("overlay-over")?.classList.add("hidden");
    this.syncHud();
  }

  bindEvents() {
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.state !== "PLAYING") return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = this.canvas.width / rect.width;
      const sy = this.canvas.height / rect.height;
      const x = (e.clientX - rect.left) * sx;
      const y = (e.clientY - rect.top) * sy;
      this.handleShot(x, y);
    });

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && this.state !== "PLAYING") {
        if (document.activeElement?.tagName === "INPUT") return;
        e.preventDefault();
        this.startRun();
      }
    });

    document.getElementById("btn-play")?.addEventListener("click", () => this.startRun());
    document.getElementById("btn-retry")?.addEventListener("click", () => this.startRun());
    document.getElementById("btn-mute")?.addEventListener("click", (e) => {
      const m = this.audio.toggleMute();
      e.target.textContent = m ? "SFX: OFF" : "SFX: ON";
    });
    document.getElementById("save-score-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = (document.getElementById("player-tag").value || "C9F").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "C9F";
      const acc = Math.round((this.hits / Math.max(1, this.hits + this.misses)) * 100);
      const grade = BoothLeaderboard.computeGrade(this.score, acc, this.cleared);
      const { rank } = BoothLeaderboard.saveEntry({ tag: raw, score: this.score, acc, combo: this.maxCombo, grade, mode: "BOOTH" });
      this.renderLeaderboard();
      const msg = document.getElementById("save-msg");
      if (msg) msg.textContent = rank ? `Saved! You are #${rank} on the Booth Leaderboard!` : "Saved to Booth Log!";
      document.getElementById("btn-save-score").disabled = true;
    });
  }

  handleShot(x, y) {
    // Check topmost target first (generous +6px esports feel forgiveness)
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      const dx = x - t.x;
      const dy = y - t.y;
      if (dx * dx + dy * dy <= (t.r + 6) * (t.r + 6)) {
        const overtime = this.elapsed >= CFG.overtimeStart;
        this.hits += 1;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        const mult = Math.min(8, 1 + Math.floor(this.combo / 4));
        const speedFrac = Math.max(0, 1 - t.age / t.life);
        const pts = Math.round((100 + speedFrac * 120) * mult * (overtime ? 2 : 1));
        this.score += pts;
        this.altitude = Math.min(CFG.maxAlt, this.altitude + CFG.hitAltGain);
        this.audio.playHit(this.combo, overtime);
        this.spawnSparks(t.x, t.y, overtime ? "#f43f5e" : "#38bdf8", 14);
        this.popups.push({ x: t.x, y: t.y - 12, text: `+${pts}${mult > 1 ? ` x${mult}` : ""}`, color: overtime ? "#fde047" : "#ffffff", age: 0 });
        this.targets.splice(i, 1);
        this.syncHud();
        return;
      }
    }
    // Missed click
    this.misses += 1;
    this.combo = 0;
    this.altitude = Math.max(0, this.altitude - CFG.missAltLoss);
    this.shake = 7;
    this.audio.playMiss();
    this.spawnSparks(x, y, "#f43f5e", 6);
    this.popups.push({ x, y: y - 10, text: "MISS", color: "#fb7185", age: 0 });
    this.syncHud();
    if (this.altitude <= 0) this.finishRun(false);
  }

  spawnTarget() {
    const progress = Math.min(1, this.elapsed / CFG.roundSec);
    const overtime = this.elapsed >= CFG.overtimeStart;
    const r = Math.max(CFG.minRadius, CFG.baseRadius - (CFG.baseRadius - CFG.minRadius) * progress);
    const life = (CFG.baseLife - (CFG.baseLife - CFG.minLife) * progress) * (overtime ? 0.85 : 1.0);
    const pad = r + 36;
    const x = pad + this.rng() * (this.canvas.width - pad * 2);
    const y = pad + 56 + this.rng() * (this.canvas.height - pad * 2 - 70);
    const speed = progress > 0.45 ? (35 + progress * 85) : 0;
    const ang = this.rng() * Math.PI * 2;
    this.targets.push({
      x, y, r, life, age: 0,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed * 0.6,
      overtime,
    });
  }

  spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 210;
      this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, age: 0, life: 0.35 + Math.random() * 0.2 });
    }
  }

  finishRun(cleared) {
    this.state = "OVER";
    this.cleared = cleared;
    this.audio.playFinish(cleared);
    const acc = Math.round((this.hits / Math.max(1, this.hits + this.misses)) * 100);
    const grade = BoothLeaderboard.computeGrade(this.score, acc, cleared);

    document.getElementById("over-title").textContent = cleared ? "1v5 CLUTCH COMPLETE!" : "ALTITUDE LOST — TRY AGAIN!";
    document.getElementById("card-grade").textContent = grade;
    document.getElementById("card-score").textContent = this.score.toLocaleString();
    document.getElementById("card-acc").textContent = `${acc}%`;
    document.getElementById("card-combo").textContent = `${this.maxCombo}x`;
    document.getElementById("card-time").textContent = `${Math.min(60, this.elapsed).toFixed(1)}s`;
    document.getElementById("card-seed").textContent = `SEED #${this.seed}`;
    document.getElementById("save-msg").textContent = "";
    document.getElementById("btn-save-score").disabled = false;
    document.getElementById("overlay-over").classList.remove("hidden");
  }

  syncHud() {
    const rem = Math.max(0, CFG.roundSec - this.elapsed);
    const mult = Math.min(8, 1 + Math.floor(this.combo / 4));
    document.getElementById("hud-score").textContent = this.score.toLocaleString();
    document.getElementById("hud-time").textContent = `${rem.toFixed(1)}s`;
    document.getElementById("hud-combo").textContent = `${this.combo} (x${mult})`;
    document.getElementById("hud-alt-fill").style.width = `${Math.max(0, Math.min(100, this.altitude))}%`;
    const badge = document.getElementById("hud-phase");
    if (badge) {
      const ot = this.elapsed >= CFG.overtimeStart && this.state === "PLAYING";
      badge.textContent = ot ? "OVERTIME CLUTCH 2X" : "SKY ARENA";
      badge.classList.toggle("overtime", ot);
    }
  }

  renderLeaderboard() {
    const el = document.getElementById("leaderboard-list");
    if (!el) return;
    const rows = BoothLeaderboard.load();
    el.innerHTML = rows.map((r, i) => `
      <div class="lb-row ${i === 0 ? 'top1' : ''}">
        <span class="lb-rank">#${i + 1}</span>
        <span class="lb-tag">${r.tag}</span>
        <span class="lb-grade">${r.grade}</span>
        <span class="lb-score">${r.score.toLocaleString()}</span>
        <span class="lb-acc">${r.acc}%</span>
      </div>
    `).join("");
  }

  update(dt) {
    // Clouds drift in all states (Attract Mode!)
    for (const c of this.clouds) {
      c.x -= c.speed * dt;
      if (c.x + c.w < -20) {
        c.x = this.canvas.width + 40;
        c.y = 60 + Math.random() * (this.canvas.height - 140);
      }
    }
    this.shake = Math.max(0, this.shake - dt * 28);

    // Sparks & popups
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
      if (p.age >= p.life) this.sparks.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.age += dt;
      p.y -= 42 * dt;
      if (p.age >= 0.7) this.popups.splice(i, 1);
    }

    if (this.state !== "PLAYING") return;

    this.elapsed += dt;
    const rem = Math.max(0, CFG.roundSec - this.elapsed);
    const whole = Math.ceil(rem);
    if (this.elapsed >= CFG.overtimeStart && whole < this.lastWholeSec && whole > 0) {
      this.audio.playClutchTick();
    }
    this.lastWholeSec = whole;

    if (this.elapsed >= CFG.roundSec) {
      this.finishRun(true);
      return;
    }

    // Spawn cadence
    const progress = this.elapsed / CFG.roundSec;
    const overtime = this.elapsed >= CFG.overtimeStart;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTarget();
      let nextDt = CFG.baseSpawn - (CFG.baseSpawn - CFG.minSpawn) * Math.pow(progress, 1.15);
      if (overtime) nextDt *= 0.82;
      this.spawnTimer = nextDt;
    }

    // Update targets
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      t.age += dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      if (t.x < t.r + 20 || t.x > this.canvas.width - t.r - 20) t.vx *= -1;
      if (t.y < t.r + 60 || t.y > this.canvas.height - t.r - 30) t.vy *= -1;
      if (t.age >= t.life) {
        this.targets.splice(i, 1);
        this.misses += 1;
        this.combo = 0;
        this.altitude = Math.max(0, this.altitude - CFG.expireAltLoss);
        this.shake = 5;
        this.audio.playMiss();
        if (this.altitude <= 0) {
          this.finishRun(false);
          return;
        }
      }
    }

    const targetJetY = this.canvas.height - 90 - (this.altitude / 100) * (this.canvas.height - 200);
    this.jetY += (targetJetY - this.jetY) * Math.min(1, dt * 8);
    this.syncHud();
  }

  draw() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const ot = this.state === "PLAYING" && this.elapsed >= CFG.overtimeStart;

    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // Cloud9 Sky Blue gradient -> Overtime Neon Pulse
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (ot) {
      grad.addColorStop(0, "#0b1a36");
      grad.addColorStop(0.55, "#005a8d");
      grad.addColorStop(1, "#3b0a2a");
    } else {
      grad.addColorStop(0, "#031d38");
      grad.addColorStop(0.5, "#0072b5");
      grad.addColorStop(1, "#009ee0");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle esports tactical grid
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Drifting clouds
    for (const c of this.clouds) {
      ctx.fillStyle = `rgba(255, 255, 255, ${c.alpha})`;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, c.h / 2);
      ctx.fill();
    }

    // Left altitude jet marker
    ctx.save();
    ctx.translate(44, this.jetY);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(18, 0); ctx.lineTo(-12, -10); ctx.lineTo(-6, 0); ctx.lineTo(-12, 10); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ot ? "#fde047" : "#38bdf8";
    ctx.fillRect(-20, -3, 12, 6);
    ctx.restore();

    // Active targets with shrinking lifetime ring
    for (const t of this.targets) {
      const remFrac = Math.max(0, 1 - t.age / t.life);
      // Outer shrinking countdown ring
      ctx.strokeStyle = t.overtime ? "#fde047" : "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r + remFrac * 18, 0, Math.PI * 2);
      ctx.stroke();

      // Target core
      ctx.fillStyle = t.overtime ? "rgba(244, 63, 94, 0.9)" : "rgba(15, 23, 42, 0.88)";
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = t.overtime ? "#fde047" : "#38bdf8";
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Inner crosshair bullseye
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neon hit sparks
    for (const p of this.sparks) {
      const a = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score popups
    ctx.font = "800 22px 'Inter', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    for (const p of this.popups) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / 0.7);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  loop(ts) {
    const dt = this.lastTs ? Math.min(0.05, (ts - this.lastTs) / 1000) : 0.016;
    this.lastTs = ts;
    this.update(dt);
    this.draw();
    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("arena");
  if (canvas) window.clutchGame = new ClutchGame(canvas);
});
