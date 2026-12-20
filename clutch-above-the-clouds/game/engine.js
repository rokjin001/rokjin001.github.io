import { ArcadeAudio } from "../audio/sfx.js";
import { BoothLeaderboard } from "../storage/leaderboard.js";

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CFG = {
  roundSec: 60.0,
  overtimeStart: 48.0,
  baseSpawn: 0.85,
  minSpawn: 0.36,
  baseRadius: 48,
  minRadius: 30,
  baseLife: 1.50,
  minLife: 0.72,
  startAlt: 58,
  maxAlt: 100,
  hitAltGain: 4.0,
  missAltLoss: 14.0,
  expireAltLoss: 12.5,
  empAltLoss: 18.0,
};

const DRONE_TYPES = {
  scout: { sprite: "scout", basePts: 120, color: "#38bdf8", ring: "#7dd3fc", altGain: 4.0, hazard: false, scale: 1.0 },
  gold:  { sprite: "gold",  basePts: 320, color: "#facc15", ring: "#fde047", altGain: 12.0, hazard: false, scale: 0.92 },
  boss:  { sprite: "boss",  basePts: 420, color: "#f43f5e", ring: "#fda4af", altGain: 7.5, hazard: false, scale: 1.15 },
  emp:   { sprite: "emp",   basePts: -300, color: "#c084fc", ring: "#e879f9", altGain: -18.0, hazard: true, scale: 0.95 },
};

function loadImg(src) {
  const im = new Image();
  im.src = src;
  return im;
}

export class ClutchGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audio = new ArcadeAudio();
    this.state = "ATTRACT";
    this.seed = 202609;
    this.rng = mulberry32(this.seed);
    this.imgs = {
      bg: loadImg("./assets/bg_sky_arena.jpg"),
      jet: loadImg("./assets/jet.png"),
      scout: loadImg("./assets/drone_scout.png"),
      gold: loadImg("./assets/drone_gold.png"),
      boss: loadImg("./assets/drone_boss.png"),
      emp: loadImg("./assets/drone_emp.png"),
    };
    this.speedLines = Array.from({ length: 22 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      len: 45 + Math.random() * 110,
      sp: 320 + Math.random() * 480,
      a: 0.08 + Math.random() * 0.16,
    }));
    this.cursor = { x: canvas.width / 2, y: canvas.height / 2, inside: false };
    this.resetMetrics();
    this.lastTs = 0;
    this.bindEvents();
    this.renderLeaderboard();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  resetMetrics() {
    this.elapsed = 0;
    this.spawnTimer = 0.2;
    this.altitude = CFG.startAlt;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hits = 0;
    this.misses = 0;
    this.lastWholeSec = 60;
    this.targets = [];
    this.sparks = [];
    this.rings = [];
    this.lasers = [];
    this.popups = [];
    this.trails = [];
    this.callout = { text: "", color: "#38bdf8", age: 9 };
    this.shake = 0;
    this.flash = 0;
    this.jetY = this.canvas.height * 0.45;
    this.jetVy = 0;
    this.cleared = false;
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

  canvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (e.clientY - rect.top) * (this.canvas.height / rect.height),
    };
  }

  bindEvents() {
    this.canvas.addEventListener("pointermove", (e) => {
      const p = this.canvasCoords(e);
      this.cursor.x = p.x;
      this.cursor.y = p.y;
      this.cursor.inside = true;
    });
    this.canvas.addEventListener("pointerleave", () => { this.cursor.inside = false; });
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.state !== "PLAYING") return;
      const p = this.canvasCoords(e);
      this.cursor.x = p.x;
      this.cursor.y = p.y;
      this.handleShot(p.x, p.y);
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
      if (msg) msg.textContent = rank ? `Saved! Ranked #${rank} on the Booth Leaderboard!` : "Saved to Booth Log!";
      document.getElementById("btn-save-score").disabled = true;
    });
  }

  triggerCallout(text, color) {
    this.callout = { text, color, age: 0 };
  }

  handleShot(x, y) {
    const noseX = 162;
    const noseY = this.jetY + 2;

    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      const dx = x - t.x;
      const dy = y - t.y;
      if (dx * dx + dy * dy <= (t.r + 10) * (t.r + 10)) {
        const spec = DRONE_TYPES[t.kind];
        this.lasers.push({ x0: noseX, y0: noseY, x1: t.x, y1: t.y, color: spec.color, age: 0, life: 0.14 });
        this.targets.splice(i, 1);

        if (spec.hazard) {
          // Clicked Purple EMP Mine!
          this.misses += 1;
          this.combo = 0;
          this.score = Math.max(0, this.score + spec.basePts);
          this.altitude = Math.max(0, this.altitude + spec.altGain);
          this.shake = 12;
          this.flash = 0.25;
          this.audio.playMiss();
          this.spawnSparks(t.x, t.y, "#e879f9", 20);
          this.rings.push({ x: t.x, y: t.y, r: t.r * 0.5, maxR: t.r * 2.5, color: "#e879f9", age: 0, life: 0.35 });
          this.popups.push({ x: t.x, y: t.y - 16, text: "EMP HIT! -300", color: "#f0abfc", age: 0 });
          this.triggerCallout("EMP JAMMED!", "#e879f9");
          this.syncHud();
          if (this.altitude <= 0) this.finishRun(false);
          return;
        }

        const overtime = this.elapsed >= CFG.overtimeStart;
        this.hits += 1;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        const mult = Math.min(8, 1 + Math.floor(this.combo / 4));
        const speedFrac = Math.max(0, 1 - t.age / t.life);
        const pts = Math.round((spec.basePts + speedFrac * 140) * mult * (overtime ? 2 : 1));
        this.score += pts;
        this.altitude = Math.min(CFG.maxAlt, this.altitude + spec.altGain);
        this.audio.playHit(this.combo, overtime);
        this.spawnSparks(t.x, t.y, spec.color, t.kind === "gold" ? 24 : 16);
        this.rings.push({ x: t.x, y: t.y, r: t.r * 0.4, maxR: t.r * 2.4, color: spec.ring, age: 0, life: 0.32 });
        this.popups.push({
          x: t.x, y: t.y - 14,
          text: `+${pts}${t.kind === "gold" ? " GOLD!" : mult > 1 ? ` x${mult}` : ""}`,
          color: t.kind === "gold" ? "#fde047" : overtime ? "#fda4af" : "#ffffff",
          age: 0,
        });

        if (this.combo === 5) this.triggerCallout("ACE STREAK! (x2)", "#38bdf8");
        else if (this.combo === 10) this.triggerCallout("UNSTOPPABLE! (x3)", "#fde047");
        else if (this.combo === 16) this.triggerCallout("SKY DOMINATOR! (x5)", "#4ade80");
        else if (this.combo === 24) this.triggerCallout("CLUTCH GOD!! (x7)", "#f43f5e");
        else if (t.kind === "gold") this.triggerCallout("GOLD BLITZ +ALT!", "#fde047");

        this.syncHud();
        return;
      }
    }

    // Missed open sky
    this.lasers.push({ x0: noseX, y0: noseY, x1: x, y1: y, color: "#fb7185", age: 0, life: 0.10 });
    this.misses += 1;
    this.combo = 0;
    this.altitude = Math.max(0, this.altitude - CFG.missAltLoss);
    this.shake = 7;
    this.audio.playMiss();
    this.spawnSparks(x, y, "#fb7185", 7);
    this.popups.push({ x, y: y - 10, text: "MISS", color: "#fb7185", age: 0 });
    this.syncHud();
    if (this.altitude <= 0) this.finishRun(false);
  }

  spawnTarget() {
    const progress = Math.min(1, this.elapsed / CFG.roundSec);
    const overtime = this.elapsed >= CFG.overtimeStart;
    const roll = this.rng();
    let kind = "scout";
    if (overtime && roll < 0.36) kind = "boss";
    else if (roll > 0.84) kind = "gold";
    else if (progress > 0.22 && roll > 0.70 && roll <= 0.84) kind = "emp";

    const spec = DRONE_TYPES[kind];
    const r = Math.max(CFG.minRadius, (CFG.baseRadius - (CFG.baseRadius - CFG.minRadius) * progress) * spec.scale);
    const life = (CFG.baseLife - (CFG.baseLife - CFG.minLife) * progress) * (kind === "gold" ? 0.82 : overtime ? 0.88 : 1.0);
    // Keep right of the player jet zone (x >= 240)
    const x = 250 + this.rng() * (this.canvas.width - 330);
    const y = 90 + this.rng() * (this.canvas.height - 170);
    const speed = kind === "gold" ? 135 : progress > 0.35 ? (40 + progress * 95) : 18;
    const ang = this.rng() * Math.PI * 2;
    this.targets.push({
      kind, x, y, r, life, age: 0,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed * 0.65,
      bobPhase: this.rng() * Math.PI * 2,
    });
  }

  spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 90 + Math.random() * 260;
      this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: 2.5 + Math.random() * 3.5, color, age: 0, life: 0.35 + Math.random() * 0.22 });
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
    // High-speed anime wind lines
    const speedBoost = this.state === "PLAYING" && this.elapsed >= CFG.overtimeStart ? 1.8 : 1.0;
    for (const s of this.speedLines) {
      s.x -= s.sp * speedBoost * dt;
      if (s.x + s.len < 0) {
        s.x = this.canvas.width + Math.random() * 80;
        s.y = Math.random() * this.canvas.height;
      }
    }

    // Jet plasma thruster particles
    this.trails.push({
      x: 42, y: this.jetY + 3 + (Math.random() - 0.5) * 8,
      vx: -260 - Math.random() * 140, vy: (Math.random() - 0.5) * 24,
      r: 5 + Math.random() * 5, age: 0, life: 0.28,
      color: this.elapsed >= CFG.overtimeStart ? "#fde047" : "#38bdf8",
    });
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const p = this.trails[i];
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.age >= p.life) this.trails.splice(i, 1);
    }

    this.shake = Math.max(0, this.shake - dt * 32);
    this.flash = Math.max(0, this.flash - dt * 1.4);
    this.callout.age += dt;

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.92; p.vy *= 0.92;
      if (p.age >= p.life) this.sparks.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.life) this.rings.splice(i, 1);
    }
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.age += dt;
      if (l.age >= l.life) this.lasers.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.age += dt; p.y -= 48 * dt;
      if (p.age >= 0.72) this.popups.splice(i, 1);
    }

    if (this.state !== "PLAYING") {
      // Gentle attract-mode jet hover
      this.jetY = this.canvas.height * 0.45 + Math.sin(performance.now() * 0.0025) * 18;
      return;
    }

    this.elapsed += dt;
    const rem = Math.max(0, CFG.roundSec - this.elapsed);
    const whole = Math.ceil(rem);
    if (this.elapsed >= CFG.overtimeStart && whole < this.lastWholeSec && whole > 0) {
      this.audio.playClutchTick();
      if (whole === 12) this.triggerCallout("OVERTIME CLUTCH! 2X SCORE", "#fde047");
    }
    this.lastWholeSec = whole;

    if (this.elapsed >= CFG.roundSec) {
      this.finishRun(true);
      return;
    }

    const progress = this.elapsed / CFG.roundSec;
    const overtime = this.elapsed >= CFG.overtimeStart;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTarget();
      let nextDt = CFG.baseSpawn - (CFG.baseSpawn - CFG.minSpawn) * Math.pow(progress, 1.15);
      if (overtime) nextDt *= 0.82;
      this.spawnTimer = nextDt;
    }

    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      t.age += dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      if (t.x < 230 || t.x > this.canvas.width - t.r - 20) t.vx *= -1;
      if (t.y < t.r + 65 || t.y > this.canvas.height - t.r - 30) t.vy *= -1;
      if (t.age >= t.life) {
        const isHazard = DRONE_TYPES[t.kind].hazard;
        this.targets.splice(i, 1);
        if (!isHazard) {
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
    }

    const targetJetY = this.canvas.height - 95 - (this.altitude / 100) * (this.canvas.height - 190);
    const prevY = this.jetY;
    this.jetY += (targetJetY - this.jetY) * Math.min(1, dt * 8);
    this.jetVy = (this.jetY - prevY) / Math.max(dt, 0.001);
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

    // 1. AAA Anime Sky Stadium Background with subtle parallax sway
    if (this.imgs.bg.complete && this.imgs.bg.naturalWidth) {
      const swayX = Math.sin(performance.now() * 0.0005) * 14;
      const swayY = (this.jetY / H - 0.5) * -14;
      ctx.drawImage(this.imgs.bg, -24 + swayX, -18 + swayY, W + 48, H + 36);
      // Slight contrast vignette so foreground targets pop crisply
      const vig = ctx.createRadialGradient(W * 0.55, H * 0.5, 140, W * 0.5, H * 0.5, W * 0.72);
      vig.addColorStop(0, "rgba(3, 21, 39, 0.10)");
      vig.addColorStop(1, ot ? "rgba(76, 5, 25, 0.55)" : "rgba(3, 21, 39, 0.42)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = "#031d38";
      ctx.fillRect(0, 0, W, H);
    }

    // 2. High-speed anime wind lines
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    for (const s of this.speedLines) {
      ctx.globalAlpha = s.a;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + s.len, s.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 3. Jet plasma thruster trail
    for (const p of this.trails) {
      const a = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * 0.75;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Bespoke Anime Interceptor Jet sprite
    ctx.save();
    ctx.translate(106, this.jetY);
    const tilt = Math.max(-0.22, Math.min(0.22, this.jetVy * 0.0008));
    ctx.rotate(tilt);
    if (this.imgs.jet.complete && this.imgs.jet.naturalWidth) {
      const jw = 136;
      const jh = jw * (this.imgs.jet.naturalHeight / this.imgs.jet.naturalWidth);
      ctx.drawImage(this.imgs.jet, -jw / 2, -jh / 2, jw, jh);
    }
    ctx.restore();

    // 5. Laser beam tracers
    for (const l of this.lasers) {
      const a = Math.max(0, 1 - l.age / l.life);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 6 * a;
      ctx.shadowColor = l.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(l.x0, l.y0);
      ctx.lineTo(l.x1, l.y1);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2 * a;
      ctx.stroke();
      ctx.restore();
    }

    // 6. Bespoke Tactical Drones with shrinking lock-on reticle
    const now = performance.now() * 0.005;
    for (const t of this.targets) {
      const spec = DRONE_TYPES[t.kind];
      const remFrac = Math.max(0, 1 - t.age / t.life);
      const bobY = Math.sin(now + t.bobPhase) * 4;
      const drawY = t.y + bobY;

      // Shrinking tactical lock-on ring
      ctx.save();
      ctx.strokeStyle = spec.ring;
      ctx.lineWidth = spec.hazard ? 3 : 2.5;
      if (spec.hazard) ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(t.x, drawY, t.r + remFrac * 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const sp = this.imgs[spec.sprite];
      if (sp && sp.complete && sp.naturalWidth) {
        const w = t.r * 2.35;
        const h = w * (sp.naturalHeight / sp.naturalWidth);
        ctx.drawImage(sp, t.x - w / 2, drawY - h / 2, w, h);
      }

      if (spec.hazard) {
        ctx.font = "900 12px 'Inter', 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#f0abfc";
        ctx.fillText("DON'T SHOOT", t.x, drawY + t.r + 16);
      }
    }

    // 7. Expanding neon shockwaves
    for (const r of this.rings) {
      const p = r.age / r.life;
      const rad = r.r + (r.maxR - r.r) * p;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * (1 - p);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Neon sparks
    for (const p of this.sparks) {
      const a = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 9. Floating score popups
    ctx.font = "900 22px 'Inter', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    for (const p of this.popups) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / 0.72);
      ctx.fillStyle = "#031527";
      ctx.fillText(p.text, p.x + 2, p.y + 2);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    // 10. Esports Kill Callout Banner
    if (this.callout.age < 1.3 && this.callout.text) {
      const a = this.callout.age < 0.9 ? 1 : Math.max(0, 1 - (this.callout.age - 0.9) / 0.4);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = "900 32px 'Inter', 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(3, 21, 39, 0.75)";
      ctx.fillText(this.callout.text, W / 2 + 2, 56);
      ctx.fillStyle = this.callout.color;
      ctx.fillText(this.callout.text, W / 2, 54);
      ctx.restore();
    }

    // 11. EMP hit screen flash
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(232, 121, 249, ${this.flash})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 12. Crisp tactical crosshair reticle
    if (this.state === "PLAYING" && this.cursor.inside) {
      const { x, y } = this.cursor;
      ctx.save();
      ctx.strokeStyle = ot ? "#fde047" : "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.moveTo(x - 24, y); ctx.lineTo(x - 10, y);
      ctx.moveTo(x + 10, y); ctx.lineTo(x + 24, y);
      ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 10);
      ctx.moveTo(x, y + 10); ctx.lineTo(x, y + 24);
      ctx.stroke();
      ctx.restore();
    }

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
