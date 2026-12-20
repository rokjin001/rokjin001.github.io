import { TacticalAudio } from "../audio/sfx.js?v=3";
import { BoothLeaderboard } from "../storage/leaderboard.js?v=3";

const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d");

const VIEW_W = 960;
const VIEW_H = 560;
const SECTORS = [
  { id: 0, code: "SEC-A", name: "SECTOR A · SKY HANGAR", short: "A", accent: "#38bdf8", asset: "./assets/sector_a.jpg?v=3" },
  { id: 1, code: "SEC-MID", name: "SECTOR MID · SPIRE PLAZA", short: "MID", accent: "#00e5ff", asset: "./assets/sector_mid.jpg?v=3" },
  { id: 2, code: "SEC-B", name: "SECTOR B · ORBITAL RELAY", short: "B", accent: "#f59e0b", asset: "./assets/sector_b.jpg?v=3" },
];
const WORLD_W = VIEW_W * SECTORS.length; // 2880px panoramic 3-sector arena

// Bottom-right Interactive Tactical Radar Minimap bounds (canvas coordinates)
const MINIMAP = { x: 674, y: 422, w: 270, h: 124, headerH: 18 };

// Preload all 14 bespoke visual assets
function loadImg(src) {
  const im = new Image();
  im.src = src;
  return im;
}

const ASSETS = {
  sectors: SECTORS.map(s => loadImg(s.asset)),
  minimap: loadImg("./assets/tactical_minimap.jpg?v=3"),
  striker: loadImg("./assets/target_striker.png?v=3"),
  flick: loadImg("./assets/target_flick.png?v=3"),
  flanker: loadImg("./assets/target_flanker.png?v=3"),
  friendly: loadImg("./assets/target_friendly.png?v=3"),
};

const audio = new TacticalAudio();

// DOM Elements
const ui = {
  score: document.getElementById("hud-score"),
  combo: document.getElementById("hud-combo"),
  time: document.getElementById("hud-time"),
  phase: document.getElementById("hud-phase"),
  ms: document.getElementById("hud-ms"),
  acc: document.getElementById("hud-acc"),
  map: document.getElementById("hud-map"),
  mapBox: document.getElementById("hud-map-box"),
  flanks: document.getElementById("hud-flanks"),
  intTxt: document.getElementById("hud-integrity-txt"),
  intFill: document.getElementById("hud-integrity-fill"),
  stageWrap: document.getElementById("stage-wrap"),
  startOverlay: document.getElementById("overlay-start"),
  overOverlay: document.getElementById("overlay-over"),
  overTitle: document.getElementById("over-title"),
  cardTierImg: document.getElementById("card-tier-img"),
  cardTierName: document.getElementById("card-tier-name"),
  cardScore: document.getElementById("card-score"),
  cardMs: document.getElementById("card-ms"),
  cardAcc: document.getElementById("card-acc"),
  cardMap: document.getElementById("card-map"),
  cardHs: document.getElementById("card-hs"),
  cardApm: document.getElementById("card-apm"),
  saveForm: document.getElementById("save-score-form"),
  btnSave: document.getElementById("btn-save-score"),
  tagInput: document.getElementById("player-tag"),
  saveMsg: document.getElementById("save-msg"),
  lbList: document.getElementById("leaderboard-list"),
  btnMute: document.getElementById("btn-mute"),
  btnPlay: document.getElementById("btn-play"),
  btnRetry: document.getElementById("btn-retry"),
  pills: [
    document.getElementById("pill-sec-0"),
    document.getElementById("pill-sec-1"),
    document.getElementById("pill-sec-2"),
  ],
};

// Ambient sky dust motes across the 2880px panoramic world
const SKY_MOTES = Array.from({ length: 42 }, (_, i) => ({
  wx: (i * 73) % WORLD_W,
  y: 50 + ((i * 97) % (VIEW_H - 90)),
  r: 1.2 + (i % 3) * 0.8,
  vx: 14 + (i % 4) * 7,
  alpha: 0.18 + (i % 5) * 0.07,
}));

const state = {
  running: false,
  runStartPerfMs: 0,
  overAtPerfMs: 0,
  elapsed: 0,
  duration: 60.0,
  score: 0,
  combo: 0,
  maxCombo: 0,
  integrity: 100,

  // Telemetry metrics
  shotsFired: 0,
  shotsHit: 0,
  headshots: 0,
  totalActions: 0,
  flickSamplesMs: [],
  flanksSpawned: 0,
  flanksCleared: 0,

  // Camera & Whip-Pan state
  activeSector: 1,
  camX: VIEW_W, // starts centered on Sector Mid (960)
  camFromX: VIEW_W,
  camToX: VIEW_W,
  camAnimT: 1,
  camAnimDur: 0.14, // 140ms whip-pan snap
  whipDir: 0,
  whipStreaks: [],

  // Spawners
  nextMainSpawn: 0.45,
  nextFlankSpawn: 10.4, // Phase 2 (10-20s) introduces first guided minimap flank drill!
  lastTickSec: 60,
  guidedFlankShown: false,

  // Entities
  targets: [],
  particles: [],
  popups: [],
  hitmarkers: [],
  screenFlash: null,
  shake: 0,
  shakeOffsetX: 0,
  shakeOffsetY: 0,

  // Cursor tracking for holographic reticle
  mouseX: VIEW_W / 2,
  mouseY: VIEW_H / 2,
  recoil: 0,

  lastResult: null,
};

function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

function getPhaseInfo(elapsed) {
  if (elapsed < 10) return { id: 1, label: "PHASE 1 · FLICK CALIBRATION", overdrive: false };
  if (elapsed < 20) return { id: 2, label: "PHASE 2 · MINIMAP SNAP DRILL", overdrive: false };
  if (elapsed < 48) return { id: 3, label: "PHASE 3 · DUAL-FOCUS LIVE", overdrive: false };
  return { id: 4, label: "FINAL 12s · CLUTCH OVERDRIVE 2×", overdrive: true };
}

function snapToSector(targetSector, source = "minimap") {
  if (!state.running) return;
  if (targetSector < 0 || targetSector > 2) return;
  state.totalActions++;
  if (targetSector === state.activeSector) return;

  const prevSector = state.activeSector;
  state.activeSector = targetSector;
  state.camFromX = state.camX;
  state.camToX = targetSector * VIEW_W;
  state.camAnimT = 0;
  state.whipDir = targetSector > prevSector ? 1 : -1;
  audio.playWhipPan();

  // Generate horizontal whip-pan motion-blur streaks (Pillar 2)
  state.whipStreaks = Array.from({ length: 18 }, () => ({
    y: 45 + Math.random() * (VIEW_H - 90),
    w: 130 + Math.random() * 240,
    x: Math.random() * VIEW_W,
    alpha: 0.32 + Math.random() * 0.4,
    color: Math.random() > 0.35 ? "#38bdf8" : "#f8fafc",
  }));

  // Check if an active flanker is waiting in this newly snapped sector!
  const nowPerf = performance.now();
  for (const t of state.targets) {
    if (t.type === "flanker" && t.sector === targetSector && !t.revealed) {
      t.revealed = true;
      t.visiblePerfMs = nowPerf;
      // Guarantee fair >=1.35s shot window right after camera snap ("Radar Lock Stagger")
      t.rem = Math.max(t.rem, 1.35);
      const snapMs = Math.round(nowPerf - t.spawnPerfMs);
      const snapBonus = snapMs < 950 ? 160 : 110;
      state.score += snapBonus;
      addPopup(t.localX, t.y - t.r - 16, `RADAR SNAP ${snapMs}ms! +${snapBonus}`, "#38bdf8");
    }
  }
  syncSectorPills();
}

function syncSectorPills() {
  const flankSectors = new Set(state.targets.filter(t => t.type === "flanker").map(t => t.sector));
  ui.pills.forEach((btn, idx) => {
    btn.classList.toggle("active", idx === state.activeSector);
    btn.classList.toggle("flank-alert", idx !== state.activeSector && flankSectors.has(idx));
  });
}

function pickSafePosition(sector, r) {
  // Avoid top HUD banner (y < 86), bottom-right Tactical Minimap box, and side flank-warning chevron bands
  for (let attempt = 0; attempt < 24; attempt++) {
    const localX = 92 + Math.random() * (VIEW_W - 184);
    const y = 96 + Math.random() * (VIEW_H - 188);
    if (localX + r > MINIMAP.x - 28 && y + r > MINIMAP.y - 32) continue;
    if ((localX - r < 145 || localX + r > VIEW_W - 145) && y + r > 230 && y - r < 302) continue;
    const tooClose = state.targets.some(
      o => o.sector === sector && Math.hypot(o.localX - localX, o.y - y) < o.r + r + 26
    );
    if (!tooClose) return { localX, y };
  }
  return { localX: 200 + Math.random() * 400, y: 130 + Math.random() * 230 };
}

function spawnMainTarget() {
  const progress = state.elapsed / state.duration;
  const phase = getPhaseInfo(state.elapsed);
  const sector = state.activeSector;

  // Determine target archetype based on phase
  const roll = Math.random();
  let type = "striker";
  if (phase.id >= 3 && roll < 0.14) {
    type = "friendly"; // Trigger discipline green beacon
  } else if (roll < (phase.overdrive ? 0.52 : 0.34)) {
    type = "flick"; // High-speed gold micro-flick orb
  }

  const baseR = type === "flick" ? 36 : type === "friendly" ? 40 : 44;
  const shrink = progress * 7;
  const r = Math.max(27, Math.round(baseR - shrink));
  const life =
    type === "friendly"
      ? 1.85
      : Math.max(0.88, (type === "flick" ? 1.38 : 1.65) - progress * 0.42);

  const pos = pickSafePosition(sector, r);
  const nowPerf = performance.now();
  state.targets.push({
    id: Math.random().toString(36).slice(2),
    type,
    sector,
    localX: pos.localX,
    y: pos.y,
    r,
    life,
    rem: life,
    spawnPerfMs: nowPerf,
    visiblePerfMs: nowPerf,
    revealed: true,
    pulse: Math.random() * Math.PI * 2,
  });
}

function spawnFlankerAmbush() {
  // Pick one of the 2 OFF-CAMERA sectors so player must check & click the Tactical Minimap!
  const candidates = [0, 1, 2].filter(
    s => s !== state.activeSector && !state.targets.some(t => t.type === "flanker" && t.sector === s)
  );
  if (!candidates.length) return;
  const sector = candidates[Math.floor(Math.random() * candidates.length)];
  const phase = getPhaseInfo(state.elapsed);
  const r = phase.overdrive ? 42 : 46;
  const life = phase.id === 2 ? 4.4 : phase.overdrive ? 3.0 : 3.5;
  const pos = pickSafePosition(sector, r);
  const nowPerf = performance.now();

  state.flanksSpawned++;
  state.targets.push({
    id: Math.random().toString(36).slice(2),
    type: "flanker",
    sector,
    localX: pos.localX,
    y: pos.y,
    r,
    life,
    rem: life,
    spawnPerfMs: nowPerf,
    visiblePerfMs: null, // set when camera snaps to this sector
    revealed: false,
    pulse: 0,
  });
  audio.playRadarPing();
  syncSectorPills();
}

function addPopup(localX, y, text, color = "#f8fafc", big = false) {
  state.popups.push({
    wx: state.activeSector * VIEW_W + localX,
    y,
    text,
    color,
    big,
    life: 0.72,
    rem: 0.72,
  });
}

function spawnShatter(wx, y, color, count = 13) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const spd = 110 + Math.random() * 230;
    state.particles.push({
      wx,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      len: 7 + Math.random() * 10,
      ang,
      color,
      rem: 0.32 + Math.random() * 0.16,
      life: 0.48,
    });
  }
}

function handleCanvasPointer(clientX, clientY) {
  if (!state.running) return;
  const rect = canvas.getBoundingClientRect();
  const mx = ((clientX - rect.left) / rect.width) * VIEW_W;
  const my = ((clientY - rect.top) / rect.height) * VIEW_H;
  state.mouseX = mx;
  state.mouseY = my;

  // 1. Check Interactive Bottom-Right Tactical Minimap click FIRST (100% Mouse-Only Camera Snap!)
  if (
    mx >= MINIMAP.x - 6 &&
    mx <= MINIMAP.x + MINIMAP.w + 6 &&
    my >= MINIMAP.y - MINIMAP.headerH - 4 &&
    my <= MINIMAP.y + MINIMAP.h + 6
  ) {
    const relX = Math.max(0, Math.min(MINIMAP.w - 1, mx - MINIMAP.x));
    const clickedSector = Math.min(2, Math.floor((relX / MINIMAP.w) * 3));
    snapToSector(clickedSector, "minimap");
    return;
  }

  // 2. Also allow clicking Left/Right Peripheral Flank Warning Edge Chevrons (exact drawn bounds 14..134, 242..290)
  const leftFlanks = state.targets.filter(t => t.type === "flanker" && t.sector < state.activeSector);
  if (leftFlanks.length && mx >= 14 && mx <= 134 && my >= 242 && my <= 290) {
    snapToSector(leftFlanks[0].sector, "edge");
    return;
  }
  const rightFlanks = state.targets.filter(t => t.type === "flanker" && t.sector > state.activeSector);
  if (rightFlanks.length && mx >= VIEW_W - 134 && mx <= VIEW_W - 14 && my >= 242 && my <= 290) {
    snapToSector(rightFlanks[0].sector, "edge");
    return;
  }

  // 3. Tactical Shot Fired in World Coordinates (accounting for active world shake offset!)
  state.shotsFired++;
  state.totalActions++;
  state.recoil = 1.0;
  const worldClickX = state.camX + (mx - state.shakeOffsetX);
  const worldClickY = my - state.shakeOffsetY;
  const nowPerf = performance.now();
  const phase = getPhaseInfo(state.elapsed);

  // Check front-to-back targets
  let hitIdx = -1;
  let hitDist = Infinity;
  for (let i = state.targets.length - 1; i >= 0; i--) {
    const t = state.targets[i];
    const twx = t.sector * VIEW_W + t.localX;
    const d = Math.hypot(worldClickX - twx, worldClickY - t.y);
    if (d <= t.r * 1.08) {
      hitIdx = i;
      hitDist = d;
      break;
    }
  }

  if (hitIdx >= 0) {
    const t = state.targets.splice(hitIdx, 1)[0];
    const twx = t.sector * VIEW_W + t.localX;

    if (t.type === "friendly") {
      // Trigger discipline violation!
      state.combo = 0;
      state.score = Math.max(0, state.score - 250);
      state.integrity = Math.max(0, state.integrity - 10);
      state.shake = 7;
      state.screenFlash = { color: "rgba(255, 46, 85, 0.22)", rem: 0.12 };
      audio.playPenalty();
      spawnShatter(twx, t.y, "#10b981", 10);
      addPopup(t.localX, t.y - 10, "ALLY HIT! -250", "#ff2e55", true);
      syncSectorPills();
      return;
    }

    // Valid hostile hit!
    state.shotsHit++;
    state.combo++;
    state.maxCombo = Math.max(state.maxCombo, state.combo);

    const headshot = hitDist <= t.r * 0.45;
    if (headshot) state.headshots++;

    const refPerf = t.visiblePerfMs || t.spawnPerfMs;
    const flickMs = Math.max(95, Math.round(nowPerf - refPerf));
    state.flickSamplesMs.push(flickMs);
    const fastFlick = flickMs <= 260;

    const basePts = t.type === "flanker" ? 380 : t.type === "flick" ? 240 : 135;
    const hsMult = headshot ? 1.5 : 1.0;
    const comboMult = Math.min(4, 1 + Math.floor(state.combo / 5) * 0.5);
    const odMult = phase.overdrive ? 2 : 1;
    const fastBonus = fastFlick ? 75 : 0;
    const gained = Math.round((basePts * hsMult + fastBonus) * comboMult * odMult);

    state.score += gained;
    state.integrity = Math.min(100, state.integrity + (t.type === "flanker" ? 6.5 : 2.8));

    // Pillar 1: Hit-flash + X Hitmarker + Directional Shatter Shards
    state.hitmarkers.push({
      x: mx,
      y: my,
      headshot,
      rem: 0.18,
      life: 0.18,
    });
    state.screenFlash = {
      color: headshot ? "rgba(250, 204, 21, 0.14)" : "rgba(56, 189, 248, 0.10)",
      rem: 0.045,
    };

    if (t.type === "flanker") {
      state.flanksCleared++;
      audio.playFlankClear();
      spawnShatter(twx, t.y, "#ff2e55", 16);
      addPopup(
        t.localX,
        t.y - 14,
        `${headshot ? "HEADSHOT " : ""}FLANK CLEAR! (${flickMs}ms) +${gained}`,
        "#fde047",
        true
      );
    } else {
      audio.playShotHit({ headshot, fastFlick, combo: state.combo, overdrive: phase.overdrive });
      const shardCol = headshot ? "#fde047" : t.type === "flick" ? "#f59e0b" : "#38bdf8";
      spawnShatter(twx, t.y, shardCol, headshot ? 16 : 12);
      const tag = headshot ? `HEADSHOT ${flickMs}ms!` : fastFlick ? `FAST ${flickMs}ms!` : `${flickMs}ms`;
      addPopup(t.localX, t.y - 12, `${tag} +${gained}`, headshot ? "#fde047" : "#7dd3fc", headshot);
    }
    syncSectorPills();
  } else {
    // Missed shot in empty arena space
    state.combo = 0;
    state.integrity = Math.max(0, state.integrity - 4.5);
    state.hitmarkers.push({ x: mx, y: my, miss: true, rem: 0.14, life: 0.14 });
    audio.playPenalty();
  }
}

function startRun() {
  audio.ensure();
  state.running = true;
  state.runStartPerfMs = performance.now();
  state.elapsed = 0;
  state.score = 0;
  state.combo = 0;
  state.maxCombo = 0;
  state.integrity = 100;
  state.shotsFired = 0;
  state.shotsHit = 0;
  state.headshots = 0;
  state.totalActions = 0;
  state.flickSamplesMs = [];
  state.flanksSpawned = 0;
  state.flanksCleared = 0;

  state.activeSector = 1;
  state.camX = VIEW_W;
  state.camFromX = VIEW_W;
  state.camToX = VIEW_W;
  state.camAnimT = 1;
  state.whipStreaks = [];

  state.nextMainSpawn = 0.35;
  state.nextFlankSpawn = 10.3;
  state.lastTickSec = 60;
  state.targets = [];
  state.particles = [];
  state.popups = [];
  state.hitmarkers = [];
  state.screenFlash = null;
  state.shake = 0;

  ui.startOverlay.classList.add("hidden");
  ui.overOverlay.classList.add("hidden");
  ui.saveMsg.textContent = "";
  ui.btnSave?.removeAttribute("disabled");
  syncSectorPills();
  updateHud();
}

function finishRun(cleared = true) {
  state.running = false;
  state.overAtPerfMs = performance.now();
  ui.stageWrap.classList.remove("overdrive-frame");

  const rawMedMs = median(state.flickSamplesMs);
  const accPct = state.shotsFired ? Math.round((state.shotsHit / state.shotsFired) * 100) : 0;
  const hsPct = state.shotsHit ? Math.round((state.headshots / state.shotsHit) * 100) : 0;
  // Don't penalize Map Awareness for a flanker still alive when the 60s buzzer sounds
  const liveFlanksAtBuzzer = cleared ? state.targets.filter(t => t.type === "flanker").length : 0;
  const resolvedFlanks = Math.max(state.flanksCleared, state.flanksSpawned - liveFlanksAtBuzzer);
  const mapPct = resolvedFlanks ? Math.round((state.flanksCleared / resolvedFlanks) * 100) : 100;
  const playedMin = Math.max(0.15, state.elapsed / 60);
  const apm = Math.round(state.totalActions / playedMin);

  const tier = BoothLeaderboard.evaluateTier({
    score: state.score,
    mapPct,
    medianMs: rawMedMs,
    cleared,
  });

  state.lastResult = {
    score: state.score,
    medianMs: rawMedMs,
    acc: accPct,
    mapPct,
    hsPct,
    apm,
    tier,
    cleared,
  };

  ui.overTitle.textContent = cleared ? "60s WARMUP COMPLETE!" : "SECTOR INTEGRITY DEPLETED";
  ui.cardTierImg.src = `${tier.asset}?v=3`;
  ui.cardTierName.textContent = tier.name;
  ui.cardTierName.style.color = tier.color;
  ui.cardScore.textContent = state.score.toLocaleString();
  ui.cardMs.textContent = rawMedMs != null ? `${rawMedMs} ms` : "-- ms";
  ui.cardAcc.textContent = `${accPct}%`;
  ui.cardMap.textContent = `${mapPct}% (${state.flanksCleared}/${resolvedFlanks})`;
  ui.cardHs.textContent = `${hsPct}%`;
  ui.cardApm.textContent = `${apm} APM`;

  ui.overOverlay.classList.remove("hidden");
  audio.playTierReveal(tier.id === "radiant" || tier.id === "apex" || tier.id === "diamond");
}

function updateHud() {
  const remTime = Math.max(0, state.duration - state.elapsed);
  const phase = getPhaseInfo(state.elapsed);
  const medMs = median(state.flickSamplesMs);
  const accPct = state.shotsFired ? Math.round((state.shotsHit / state.shotsFired) * 100) : 100;
  const hsPct = state.shotsHit ? Math.round((state.headshots / state.shotsHit) * 100) : 0;
  const mapPct = state.flanksSpawned ? Math.round((state.flanksCleared / state.flanksSpawned) * 100) : 100;
  const mult = Math.min(4, 1 + Math.floor(state.combo / 5) * 0.5) * (phase.overdrive ? 2 : 1);

  ui.score.textContent = state.score.toLocaleString();
  ui.combo.textContent = `COMBO ${state.combo} (${mult.toFixed(1).replace(".0", "")}×)`;
  ui.time.textContent = `${remTime.toFixed(1)}s`;
  ui.phase.textContent = phase.label;
  ui.phase.classList.toggle("overdrive", phase.overdrive);
  ui.stageWrap.classList.toggle("overdrive-frame", state.running && phase.overdrive);

  ui.ms.textContent = medMs ? `${medMs} ms` : "-- ms";
  ui.acc.textContent = `ACC ${accPct}% · HS ${hsPct}%`;
  ui.map.textContent = `${mapPct}%`;

  const activeFlanks = state.targets.filter(t => t.type === "flanker" && t.sector !== state.activeSector);
  ui.mapBox.classList.toggle("alert", activeFlanks.length > 0);
  ui.flanks.textContent = activeFlanks.length
    ? `⚠ FLANK IN ${SECTORS[activeFlanks[0].sector].code}!`
    : `FLANKS ${state.flanksCleared}/${state.flanksSpawned}`;
  ui.flanks.style.color = activeFlanks.length ? "#ff2e55" : "#7dd3fc";

  const intRound = Math.max(0, Math.round(state.integrity));
  ui.intTxt.textContent = `${intRound}%`;
  ui.intFill.style.width = `${intRound}%`;
}

function update(dt) {
  // Ambient sky motes always drift smoothly
  for (const m of SKY_MOTES) {
    m.wx = (m.wx + m.vx * dt) % WORLD_W;
  }
  state.recoil = Math.max(0, state.recoil - dt * 6.5);

  // Smooth 140ms cubic-out camera whip-pan
  if (state.camAnimT < 1) {
    state.camAnimT = Math.min(1, state.camAnimT + dt / state.camAnimDur);
    const ease = 1 - Math.pow(1 - state.camAnimT, 3);
    state.camX = state.camFromX + (state.camToX - state.camFromX) * ease;
  } else {
    state.camX = state.camToX;
  }

  if (!state.running) return;

  // Monotonic wall-clock round timer (matches reaction ms clock 1:1 even under frame drops)
  state.elapsed = (performance.now() - state.runStartPerfMs) / 1000;
  if (state.elapsed >= state.duration) {
    state.elapsed = state.duration;
    updateHud();
    finishRun(true);
    return;
  }

  const phase = getPhaseInfo(state.elapsed);
  const progress = state.elapsed / state.duration;

  // Final 12s clutch heartbeat tick
  const remCeil = Math.ceil(state.duration - state.elapsed);
  if (phase.overdrive && remCeil < state.lastTickSec) {
    state.lastTickSec = remCeil;
    audio.playClutchTick();
  }

  // Main-sector target cadence (pauses briefly during Phase 2's first guided minimap snap so player focuses cleanly!)
  if (state.elapsed >= state.nextMainSpawn) {
    const unrevealedFlankInPhase2 =
      phase.id === 2 && state.targets.some(t => t.type === "flanker" && !t.revealed);
    if (!unrevealedFlankInPhase2) {
      spawnMainTarget();
    }
    const baseGap = phase.id === 1 ? 0.86 : phase.id === 2 ? 0.96 : phase.overdrive ? 0.56 : 0.76 - progress * 0.16;
    state.nextMainSpawn = state.elapsed + Math.max(0.46, baseGap);
  }

  // Off-screen Minimap Flanker cadence (Phase 2: guided drill; Phase 3 & 4: live dual-focus pressure!)
  if (state.elapsed >= state.nextFlankSpawn) {
    spawnFlankerAmbush();
    const flankGap = phase.id === 2 ? 4.6 : phase.overdrive ? 2.85 : 4.2 - progress * 0.9;
    state.nextFlankSpawn = state.elapsed + flankGap;
  }

  // Update active targets
  for (let i = state.targets.length - 1; i >= 0; i--) {
    const t = state.targets[i];
    t.rem -= dt;
    t.pulse += dt * 7;
    if (t.rem <= 0) {
      state.targets.splice(i, 1);
      if (t.type === "friendly") {
        // Trigger discipline reward!
        state.score += 100;
        if (t.sector === state.activeSector) {
          addPopup(t.localX, t.y - 8, "HOLD FIRE +100", "#34d399");
        }
      } else if (t.type === "flanker") {
        // Off-screen sector breached!
        state.combo = 0;
        state.integrity = Math.max(0, state.integrity - 13);
        state.shake = 9;
        state.screenFlash = { color: "rgba(255, 46, 85, 0.26)", rem: 0.14 };
        audio.playPenalty();
        addPopup(VIEW_W / 2, 130, `${SECTORS[t.sector].code} BREACHED! -13%`, "#ff2e55", true);
        syncSectorPills();
      } else if (t.sector === state.activeSector) {
        // Only penalize unhit ordinary targets in the sector currently on camera (never punish radar rotations!)
        state.combo = 0;
        state.integrity = Math.max(0, state.integrity - 7.5);
      }
    }
  }

  if (state.integrity <= 0) {
    updateHud();
    finishRun(false);
    return;
  }

  // Update particles, popups & hitmarkers
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.wx += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.rem -= dt;
    if (p.rem <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.y -= 34 * dt;
    pop.rem -= dt;
    if (pop.rem <= 0) state.popups.splice(i, 1);
  }
  for (let i = state.hitmarkers.length - 1; i >= 0; i--) {
    state.hitmarkers[i].rem -= dt;
    if (state.hitmarkers[i].rem <= 0) state.hitmarkers.splice(i, 1);
  }
  if (state.screenFlash) {
    state.screenFlash.rem -= dt;
    if (state.screenFlash.rem <= 0) state.screenFlash = null;
  }
  state.shake = Math.max(0, state.shake - dt * 32);

  updateHud();
}

function drawPanoramicWorld() {
  // Render visible slices of the 3 bespoke 16:9 sector arenas across 2880x560 world space
  for (let s = 0; s < 3; s++) {
    const sx = s * VIEW_W - state.camX;
    if (sx + VIEW_W < -20 || sx > VIEW_W + 20) continue;
    const img = ASSETS.sectors[s];
    if (img.complete && img.naturalWidth) {
      ctx.drawImage(img, sx, 0, VIEW_W, VIEW_H);
    } else {
      ctx.fillStyle = "#07192e";
      ctx.fillRect(sx, 0, VIEW_W, VIEW_H);
    }
    // Subtle tactical dark vignette for high target contrast
    const grad = ctx.createRadialGradient(
      sx + VIEW_W / 2,
      VIEW_H / 2,
      VIEW_H * 0.22,
      sx + VIEW_W / 2,
      VIEW_H / 2,
      VIEW_W * 0.65
    );
    grad.addColorStop(0, "rgba(3, 13, 26, 0.06)");
    grad.addColorStop(1, "rgba(2, 10, 22, 0.48)");
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, VIEW_W, VIEW_H);

    // Subtle sector boundary holographic divider pillar
    if (s > 0) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
      ctx.fillRect(sx - 2, 0, 4, VIEW_H);
    }
  }

  // Ambient sky dust motes
  for (const m of SKY_MOTES) {
    const mx = m.wx - state.camX;
    if (mx < -10 || mx > VIEW_W + 10) continue;
    ctx.fillStyle = `rgba(186, 230, 253, ${m.alpha})`;
    ctx.beginPath();
    ctx.arc(mx, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTargets() {
  for (const t of state.targets) {
    const screenX = t.sector * VIEW_W + t.localX - state.camX;
    if (screenX < -100 || screenX > VIEW_W + 100) continue;

    const lifeRatio = Math.max(0, t.rem / t.life);
    const ringCol =
      t.type === "flanker"
        ? "#ff2e55"
        : t.type === "friendly"
        ? "#10b981"
        : t.type === "flick"
        ? "#facc15"
        : "#38bdf8";

    // Outer shrinking timing arc
    ctx.save();
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = t.type === "flanker" ? 3.5 : 2.6;
    ctx.shadowColor = ringCol;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(screenX, t.y, t.r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lifeRatio);
    ctx.stroke();
    ctx.restore();

    // Sprite render
    const sprite = ASSETS[t.type];
    const drawSize = t.r * 2.28;
    if (sprite && sprite.complete && sprite.naturalWidth) {
      ctx.drawImage(sprite, screenX - drawSize / 2, t.y - drawSize / 2, drawSize, drawSize);
    } else {
      ctx.fillStyle = ringCol;
      ctx.beginPath();
      ctx.arc(screenX, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle headshot optic ring hint on hostile targets (or HOLD FIRE tag on friendly)
    if (t.type === "friendly") {
      ctx.font = "900 10px Inter, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("ALLY · HOLD FIRE", screenX, t.y + t.r + 18);
    } else if (t.type === "flanker") {
      const pulseR = t.r + 12 + Math.sin(t.pulse) * 5;
      ctx.strokeStyle = "rgba(255, 46, 85, 0.65)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(screenX, t.y, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "900 11px Inter, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fecdd3";
      ctx.fillText("FLANKER!", screenX, t.y - t.r - 12);
    }
  }
}

function drawVfxAndHudOverlay() {
  // Directional shatter shards (Pillar 1)
  for (const p of state.particles) {
    const sx = p.wx - state.camX;
    if (sx < -40 || sx > VIEW_W + 40) continue;
    const a = Math.max(0, p.rem / p.life);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.8;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(sx, p.y);
    ctx.lineTo(sx - Math.cos(p.ang) * p.len, p.y - Math.sin(p.ang) * p.len);
    ctx.stroke();
    ctx.restore();
  }

  // Horizontal Whip-Pan Motion-Blur Streaks during 140ms camera snap (Pillar 2)
  if (state.camAnimT < 1) {
    const blurAlpha = 1 - state.camAnimT;
    ctx.save();
    for (const s of state.whipStreaks) {
      ctx.globalAlpha = s.alpha * blurAlpha;
      ctx.fillStyle = s.color;
      const drift = -state.whipDir * (1 - blurAlpha) * 260;
      ctx.fillRect(((s.x + drift + VIEW_W) % VIEW_W) - s.w / 2, s.y, s.w, 2.4);
    }
    ctx.restore();
  }

  // Floating reaction ms & score popups
  for (const pop of state.popups) {
    const sx = pop.wx - state.camX;
    const a = Math.max(0, pop.rem / pop.life);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = pop.big ? "900 14px Inter, Segoe UI, sans-serif" : "800 12px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#020b16";
    ctx.fillText(pop.text, sx + 1, pop.y + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, sx, pop.y);
    ctx.restore();
  }

  // Crisp Tactical X Hitmarkers (Pillar 1)
  for (const hm of state.hitmarkers) {
    const a = Math.max(0, hm.rem / hm.life);
    const sz = hm.headshot ? 11 : 8;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = hm.miss ? "#ff2e55" : hm.headshot ? "#facc15" : "#38bdf8";
    ctx.lineWidth = hm.headshot ? 2.6 : 2.0;
    ctx.beginPath();
    ctx.moveTo(hm.x - sz, hm.y - sz);
    ctx.lineTo(hm.x - 3, hm.y - 3);
    ctx.moveTo(hm.x + sz, hm.y - sz);
    ctx.lineTo(hm.x + 3, hm.y - 3);
    ctx.moveTo(hm.x - sz, hm.y + sz);
    ctx.lineTo(hm.x - 3, hm.y + 3);
    ctx.moveTo(hm.x + sz, hm.y + sz);
    ctx.lineTo(hm.x + 3, hm.y + 3);
    ctx.stroke();
    ctx.restore();
  }

  // Top-left Holographic Active Sector Callout (dynamic width so text never clips)
  const sec = SECTORS[state.activeSector];
  const camLabel = `● CAM LIVE // ${sec.name}`;
  ctx.save();
  ctx.font = "900 12px Inter, Segoe UI, sans-serif";
  const badgeW = Math.ceil(ctx.measureText(camLabel).width) + 26;
  ctx.fillStyle = "rgba(4, 17, 32, 0.82)";
  ctx.strokeStyle = sec.accent;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(16, 14, badgeW, 34, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = sec.accent;
  ctx.textAlign = "left";
  ctx.fillText(camLabel, 28, 35);
  ctx.restore();

  // Peripheral Screen-Edge Directional Flank Alerts (also clickable!)
  const offFlanks = state.targets.filter(t => t.type === "flanker" && t.sector !== state.activeSector);
  for (const fl of offFlanks) {
    const isLeft = fl.sector < state.activeSector;
    const pulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.015);
    const bx = isLeft ? 14 : VIEW_W - 134;
    const by = 242;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = "rgba(127, 17, 42, 0.88)";
    ctx.strokeStyle = "#ff2e55";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 120, 48, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "900 11px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isLeft ? `◀ FLANK ${SECTORS[fl.sector].short}` : `FLANK ${SECTORS[fl.sector].short} ▶`, bx + 60, by + 21);
    ctx.fillStyle = "#fde047";
    ctx.font = "800 9.5px Inter, Segoe UI, sans-serif";
    ctx.fillText("CLICK RADAR!", bx + 60, by + 37);
    ctx.restore();
  }

  // Screen flash on headshot / breach
  if (state.screenFlash) {
    ctx.fillStyle = state.screenFlash.color;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawTacticalMinimap() {
  const { x, y, w, h, headerH } = MINIMAP;
  const zoneW = w / 3;

  ctx.save();
  // Outer holographic radar bezel
  ctx.fillStyle = "rgba(3, 12, 24, 0.92)";
  ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(0, 158, 224, 0.45)";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.roundRect(x - 3, y - headerH - 3, w + 6, h + headerH + 6, 10);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Radar Header Bar
  ctx.fillStyle = "rgba(12, 36, 62, 0.95)";
  ctx.fillRect(x, y - headerH, w, headerH);
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "900 9.5px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("TACTICAL RADAR · CLICK SECTOR TO SNAP", x + 8, y - 5);

  // Bespoke Top-Down Tactical Minimap Blueprint
  if (ASSETS.minimap.complete && ASSETS.minimap.naturalWidth) {
    ctx.drawImage(ASSETS.minimap, x, y, w, h);
  } else {
    ctx.fillStyle = "#061527";
    ctx.fillRect(x, y, w, h);
  }

  // Fog-of-War shading over off-camera sectors + Sector callout labels
  for (let s = 0; s < 3; s++) {
    const zx = x + s * zoneW;
    if (s !== state.activeSector) {
      ctx.fillStyle = "rgba(2, 9, 19, 0.56)";
      ctx.fillRect(zx, y, zoneW, h);
    }
    if (s > 0) {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(zx, y);
      ctx.lineTo(zx, y + h);
      ctx.stroke();
    }
    ctx.fillStyle = s === state.activeSector ? "#ffffff" : "rgba(148, 163, 184, 0.85)";
    ctx.font = "900 10px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(SECTORS[s].code, zx + zoneW / 2, y + 13);
  }

  // Draw blips on the radar:
  // - Visible targets in active sector show as clean cyan/gold/green blips
  // - Flanker Ambush Units in ANY sector pulse with multi-ring crimson esports radar waves!
  const nowMs = performance.now();
  let hasOffscreenFlank = null;
  for (const t of state.targets) {
    const bx = x + t.sector * zoneW + (t.localX / VIEW_W) * zoneW;
    const by = y + 16 + (t.y / VIEW_H) * (h - 22);

    if (t.type === "flanker") {
      if (t.sector !== state.activeSector) hasOffscreenFlank = { bx, by, sector: t.sector };
      // Multi-ring expanding radar waves (Pillar 2)
      for (let ring = 0; ring < 2; ring++) {
        const phase = ((nowMs * 0.0022 + ring * 0.5) % 1);
        const rr = 6 + phase * 24;
        ctx.strokeStyle = `rgba(255, 46, 85, ${(1 - phase) * 0.95})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(bx, by, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Solid crimson radar core + ! marker
      ctx.fillStyle = "#ff2e55";
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "900 9px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", bx, by + 3);
    } else if (t.sector === state.activeSector) {
      ctx.fillStyle = t.type === "friendly" ? "#10b981" : t.type === "flick" ? "#facc15" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Live White Camera Viewport Rectangle gliding synchronously with camX!
  const vpX = x + (state.camX / WORLD_W) * w;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.2;
  ctx.strokeRect(vpX + 1, y + 1, zoneW - 2, h - 2);

  // Zero-Text Visual Onboarding Pointer during Phase 2 (or whenever an offscreen flank pulses in first 25s)
  if (hasOffscreenFlank && state.elapsed < 26) {
    const bounce = Math.sin(nowMs * 0.012) * 4;
    const tipX = Math.max(x + 82, Math.min(x + w - 82, hasOffscreenFlank.bx));
    const tipY = y - headerH - 12 + bounce;
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.roundRect(tipX - 78, tipY - 22, 156, 20, 6);
    ctx.fill();
    ctx.fillStyle = "#021120";
    ctx.font = "900 10.5px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`▼ CLICK ${SECTORS[hasOffscreenFlank.sector].code} ON RADAR!`, tipX, tipY - 8);
  }

  ctx.restore();
}

function drawCustomReticle() {
  if (!state.running) return;
  const { mouseX: x, mouseY: y, recoil } = state;
  // Switch to tactical pointer ring when hovering over Minimap
  const overMap = x >= MINIMAP.x - 4 && y >= MINIMAP.y - MINIMAP.headerH - 4;
  ctx.save();
  const gap = (overMap ? 6 : 4) + recoil * 6;
  const len = overMap ? 5 : 7;
  ctx.strokeStyle = overMap ? "#facc15" : "#00f0ff";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x - gap - len, y);
  ctx.lineTo(x - gap, y);
  ctx.moveTo(x + gap, y);
  ctx.lineTo(x + gap + len, y);
  ctx.moveTo(x, y - gap - len);
  ctx.lineTo(x, y - gap);
  ctx.moveTo(x, y + gap);
  ctx.lineTo(x, y + gap + len);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x, y, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function render() {
  if (state.shake > 0.2) {
    state.shakeOffsetX = (Math.random() - 0.5) * state.shake;
    state.shakeOffsetY = (Math.random() - 0.5) * state.shake;
  } else {
    state.shakeOffsetX = 0;
    state.shakeOffsetY = 0;
  }
  ctx.save();
  ctx.translate(state.shakeOffsetX, state.shakeOffsetY);
  drawPanoramicWorld();
  drawTargets();
  drawVfxAndHudOverlay();
  ctx.restore();

  // Keep HUD Tactical Minimap & Crosshair 1:1 aligned with unshaken pointer coordinates!
  drawTacticalMinimap();
  drawCustomReticle();
}

function renderLeaderboard() {
  const rows = BoothLeaderboard.load();
  ui.lbList.innerHTML = rows
    .map((r, idx) => {
      const tier = BoothLeaderboard.getTierById(r.tierId);
      return `<div class="lb-row ${idx === 0 ? "top1" : ""}">
        <span class="lb-rank">#${idx + 1}</span>
        <img class="lb-crest" src="${tier.asset}?v=3" alt="${tier.short}" title="${tier.name}">
        <span class="lb-tag">${r.tag}</span>
        <span class="lb-score">${Number(r.score).toLocaleString()}</span>
        <span class="lb-ms">${r.medianMs || "--"}ms</span>
        <span class="lb-map">${r.mapPct ?? 100}%</span>
      </div>`;
    })
    .join("");
}

// Event Listeners
canvas.addEventListener("pointerdown", e => {
  e.preventDefault();
  handleCanvasPointer(e.clientX, e.clientY);
});

canvas.addEventListener("pointermove", e => {
  const rect = canvas.getBoundingClientRect();
  state.mouseX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
  state.mouseY = ((e.clientY - rect.top) / rect.height) * VIEW_H;
});

ui.pills.forEach(btn => {
  btn.addEventListener("click", () => {
    const sec = Number(btn.dataset.sector);
    snapToSector(sec, "pill");
  });
});

ui.btnPlay.addEventListener("click", startRun);
ui.btnRetry.addEventListener("click", startRun);
ui.btnMute.addEventListener("click", () => {
  const muted = audio.toggleMute();
  ui.btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
});

window.addEventListener("keydown", e => {
  if (e.code === "Space" && !state.running && document.activeElement !== ui.tagInput) {
    if (state.overAtPerfMs && performance.now() - state.overAtPerfMs < 650) return;
    e.preventDefault();
    startRun();
    return;
  }
  if (!state.running) return;
  // Optional pro PC hotkeys (1/2/3 or A/S/D) — 100% mouse minimap click remains primary!
  if (e.key === "1" || e.key === "a" || e.key === "A") snapToSector(0, "hotkey");
  if (e.key === "2" || e.key === "s" || e.key === "S") snapToSector(1, "hotkey");
  if (e.key === "3" || e.key === "d" || e.key === "D") snapToSector(2, "hotkey");
});

ui.saveForm.addEventListener("submit", e => {
  e.preventDefault();
  if (!state.lastResult) return;
  const tag = (ui.tagInput.value || "SKY").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "SKY";
  const res = BoothLeaderboard.saveEntry({
    tag,
    score: state.lastResult.score,
    medianMs: state.lastResult.medianMs,
    mapPct: state.lastResult.mapPct,
    acc: state.lastResult.acc,
    tierId: state.lastResult.tier.id,
  });
  renderLeaderboard();
  ui.btnSave?.setAttribute("disabled", "true");
  ui.saveMsg.textContent = res.rank ? `Saved! Booth Rank #${res.rank}` : "Benchmark saved!";
});

// Main 60Hz Loop
let prevTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - prevTs) / 1000);
  prevTs = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

renderLeaderboard();
requestAnimationFrame(loop);
