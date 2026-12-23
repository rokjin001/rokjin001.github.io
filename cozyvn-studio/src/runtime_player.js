/**
 * CozyVN Studio v2.0 — Commercial Visual Novel & Dating-Sim Runtime Engine
 * - 3-Slot Stage (Left / Center / Right) + 5 Speaker Focus Animations (Zoom+Dim, Soft Fade-Out, Talk Bounce, Dim Only, Static)
 * - Multi-Line Scene Script Playback + Real Box-Measured Long-Dialogue Auto-Pagination ('//' manual split + automatic word/clause wrap)
 * - Inventory Bag & Gift Drawer (Consumables boost stats; Gifts boost character Affection with floating heart toast & SFX!)
 * - Custom Title Screen (4 Menu Layouts + Live Sakura/Starlight/Snow/Bokeh Particle FX + Settings + EXTRA Omake Room)
 * - Full-Screen Glassmorphic EXTRA / Omake Gallery (Character-Tabbed 16:9 CG Album + BGM Music Room Jukebox + Endings & Bonus Scene)
 * - Dual-Channel Audio Engine (BGM loop + SFX one-shot with player volume preferences)
 */

const RT_LABELS = {
  ko: {
    start: "▶ 새 게임", load: "📂 이어하기", extra: "🌟 EXTRA (특전)", settings: "⚙️ 환경설정",
    bag: "🎒 가방", tap: "▼ 다음", page: "▸ 다음 페이지", again: "↺ 타이틀로",
    all: "전체", common: "공통", cgTab: "🖼️ CG 앨범", bgmTab: "🎵 BGM 뮤직룸", endTab: "🏆 엔딩 · 특전",
    gift: "🎁 선물하기", use: "✨ 사용하기", keyTag: "🔑 핵심 단서", emptyBag: "가방이 비어 있습니다.",
    bonusBtn: "🌟 특전 오마케 보너스 에피소드 재생!", bonusLocked: "🔒 엔딩을 1개 이상 달성하면 특전 스토리가 해금됩니다",
    setSpeed: "텍스트 출력 속도", setAuto: "자동 진행(Auto) 대기", setBgm: "BGM 음량", setSfx: "효과음(SE) 음량",
  },
  ja: {
    start: "▶ はじめから", load: "📂 つづきから", extra: "🌟 EXTRA (おまけ)", settings: "⚙️ 環境設定",
    bag: "🎒 持ち物", tap: "▼ 次へ", page: "▸ 次ページ", again: "↺ タイトルへ",
    all: "すべて", common: "共通", cgTab: "🖼️ CGアルバム", bgmTab: "🎵 音楽室", endTab: "🏆 ED・特典",
    gift: "🎁 プレゼント", use: "✨ 使う", keyTag: "🔑 重要アイテム", emptyBag: "持ち物はありません。",
    bonusBtn: "🌟 クリア特典おまけエピソードを再生！", bonusLocked: "🔒 いずれかのED達成で特典エピソード解放",
    setSpeed: "文字表示速度", setAuto: "オート待ち時間", setBgm: "BGM音量", setSfx: "効果音(SE)音量",
  },
  es: {
    start: "▶ Nuevo Juego", load: "📂 Continuar", extra: "🌟 EXTRA", settings: "⚙️ Ajustes",
    bag: "🎒 Bolsa", tap: "▼ Sig.", page: "▸ Pág.", again: "↺ Título",
    all: "Todos", common: "Común", cgTab: "🖼️ Álbum CG", bgmTab: "🎵 Música", endTab: "🏆 Finales",
    gift: "🎁 Regalar", use: "✨ Usar", keyTag: "🔑 Clave", emptyBag: "Bolsa vacía.",
    bonusBtn: "🌟 ¡Jugar Episodio Extra!", bonusLocked: "🔒 Desbloquea 1 final para ver el episodio extra",
    setSpeed: "Velocidad Texto", setAuto: "Espera Auto", setBgm: "Volumen BGM", setSfx: "Volumen SFX",
  },
  en: {
    start: "▶ New Game", load: "📂 Continue", extra: "🌟 EXTRA", settings: "⚙️ Settings",
    bag: "🎒 Bag", tap: "▼ Next", page: "▸ Next Page", again: "↺ Title Screen",
    all: "All", common: "Common", cgTab: "🖼️ CG Album", bgmTab: "🎵 Music Room", endTab: "🏆 Endings & Bonus",
    gift: "🎁 Give Gift", use: "✨ Use", keyTag: "🔑 Key Item", emptyBag: "Your bag is empty.",
    bonusBtn: "🌟 Play Unlocked Bonus Omake Episode!", bonusLocked: "🔒 Reach at least 1 ending to unlock Bonus Omake Episode",
    setSpeed: "Text Reveal Speed", setAuto: "Auto-Advance Delay", setBgm: "BGM Volume", setSfx: "SFX Volume",
  },
};

function hexToRgba(hex, alphaPct = 94) {
  const h = String(hex || "#ffffff").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "f");
  const r = parseInt(full.slice(0, 2), 16) || 255;
  const g = parseInt(full.slice(2, 4), 16) || 255;
  const b = parseInt(full.slice(4, 6), 16) || 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(100, Number(alphaPct))) / 100})`;
}

function fontStack(kind) {
  if (kind === "serif") return `"Georgia", "Batang", "Yu Mincho", "Hiragino Mincho ProN", serif`;
  if (kind === "rounded") return `"Trebuchet MS", "Malgun Gothic", "Hiragino Maru Gothic ProN", "Segoe UI", sans-serif`;
  return `-apple-system, BlinkMacSystemFont, "Segoe UI", "Malgun Gothic", "Hiragino Sans", sans-serif`;
}

export function flattenScenes(project) {
  if (Array.isArray(project.chapters) && project.chapters.length) {
    const out = [];
    for (const ch of project.chapters) for (const sc of ch.scenes || []) out.push(sc);
    return out;
  }
  return project.nodes || [];
}

/**
 * Splits long multi-sentence dialogue into clean pages that NEVER overflow Mobile 9:16 or Desktop 16:9 boxes.
 * Respects explicit '//' page-break markers first, then wraps cleanly on sentence/clause/word boundaries.
 */
export function paginateDialogueText(rawText, isMobile = true, fontSize = 15) {
  const text = String(rawText ?? "").trim();
  if (!text) return [""];
  // Capacity calibrated to rendered box dimensions so 3 lines sit comfortably with zero vertical overflow
  const scale = 15 / Math.max(12, Number(fontSize) || 15);
  const maxChars = Math.floor((isMobile ? 96 : 165) * scale);

  const manualSegments = text.split(/\s*\/\/\s*/).filter(Boolean);
  const pages = [];

  for (const seg of manualSegments) {
    if (seg.length <= maxChars) {
      pages.push(seg);
      continue;
    }
    // Split long segment at natural sentence/clause/space boundaries
    let rest = seg;
    while (rest.length > maxChars) {
      let cut = -1;
      const windowStr = rest.slice(0, maxChars);
      // Prefer sentence punctuation (. ! ? 。 ！ ？ …) in the latter half of the page
      for (let i = windowStr.length - 1; i >= Math.floor(maxChars * 0.48); i--) {
        if (/[.!?。！？…]/.test(windowStr[i])) {
          cut = i + 1;
          break;
        }
      }
      if (cut === -1) {
        // Fallback to comma or whitespace
        for (let i = windowStr.length - 1; i >= Math.floor(maxChars * 0.5); i--) {
          if (/[,，、\s]/.test(windowStr[i])) {
            cut = i + 1;
            break;
          }
        }
      }
      if (cut <= 0) cut = maxChars;
      pages.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) pages.push(rest);
  }
  return pages.length ? pages : [""];
}

export function evaluateCondition(cond, stateVars) {
  const cur = stateVars[cond.varId];
  const target = cond.value;
  switch (cond.op) {
    case "gte": return Number(cur) >= Number(target);
    case "lte": return Number(cur) <= Number(target);
    case "gt":  return Number(cur) > Number(target);
    case "lt":  return Number(cur) < Number(target);
    case "ne":  return cur !== target;
    case "eq":
    default:
      if (typeof cur === "boolean") return cur === (target === true || target === "true");
      return String(cur) === String(target);
  }
}

export function applyEffects(effects, stateVars, varDefs) {
  const defMap = new Map((varDefs || []).map((v) => [v.id, v]));
  for (const ef of effects || []) {
    const def = defMap.get(ef.varId);
    if (!def) continue;
    if (def.type === "flag") {
      stateVars[ef.varId] = ef.value === true || ef.value === "true";
    } else {
      const cur = Number(stateVars[ef.varId] ?? def.initial ?? 0);
      const val = Number(ef.value ?? 0);
      let next = ef.op === "set" ? val : ef.op === "sub" ? cur - val : cur + val;
      if (def.min !== undefined) next = Math.max(Number(def.min), next);
      if (def.max !== undefined) next = Math.min(Number(def.max), next);
      stateVars[ef.varId] = next;
    }
  }
}

export function resolveEnding(project, stateVars, bagState = {}) {
  const endings = project.endings || [];
  const capped = project.proUnlocked ? endings : endings.slice(0, 4);
  for (const end of capped) {
    if (end.requireItemId && (Number(bagState[end.requireItemId]) || 0) < 1) continue;
    const conds = end.conditions || [];
    if (conds.every((c) => evaluateCondition(c, stateVars))) return end;
  }
  return capped[capped.length - 1] || null;
}

export class CozyVNRuntime {
  constructor(containerEl, project, { themes, assetResolver, onStateChange, showWatermark = true, mutedInEditor = false } = {}) {
    this.root = containerEl;
    this.project = project;
    this.themes = themes;
    this.resolveAsset = assetResolver || ((p) => p);
    this.onStateChange = onStateChange || (() => {});
    this.showWatermark = showWatermark && !project.proUnlocked;

    this.prefs = this.loadPrefs();
    if (mutedInEditor) this.prefs.bgmVol = 0.25;

    this.bgmAudio = null;
    this.currentBgmUrl = "";
    this.jukeboxAudio = null;
    this.jukeboxTrackId = "";

    this.autoTimer = null;
    this.autoMode = false;
    this.skipMode = false;

    this.modalMode = null; // null | "save" | "load" | "backlog" | "bag" | "settings" | "omake"
    this.omakeTab = "cgs"; // "cgs" | "bgm" | "endings"
    this.omakeCharFilter = "all";
    this.zoomedCgUrl = "";
    this.toastMsg = "";
    this.tempEvent = null;

    this.resetToTitle();
  }

  get saveKeyPrefix() { return `cozyvn_save_${this.project.id || "game"}_`; }
  get galleryKey() { return `cozyvn_endings_${this.project.id || "game"}`; }
  get cgKey() { return `cozyvn_cgs_${this.project.id || "game"}`; }
  get readKey() { return `cozyvn_read_${this.project.id || "game"}`; }
  get prefsKey() { return `cozyvn_prefs_v2`; }

  loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(this.prefsKey) || "{}");
      return {
        textSpeed: p.textSpeed ?? 70,
        autoDelay: p.autoDelay ?? 1900,
        bgmVol: p.bgmVol ?? 0.45,
        sfxVol: p.sfxVol ?? 0.65,
      };
    } catch {
      return { textSpeed: 70, autoDelay: 1900, bgmVol: 0.45, sfxVol: 0.65 };
    }
  }

  savePrefs() {
    try { localStorage.setItem(this.prefsKey, JSON.stringify(this.prefs)); } catch {}
    if (this.bgmAudio) this.bgmAudio.volume = Number(this.prefs.bgmVol);
    if (this.jukeboxAudio) this.jukeboxAudio.volume = Number(this.prefs.bgmVol);
  }

  playBgmById(bgmId) {
    if (!bgmId || bgmId === "none") return;
    const allBgm = [...(this.project.customBgm || []), ...(this.project._starterBgm || [])];
    const track = allBgm.find((b) => b.id === bgmId);
    if (!track || !track.path) return;
    const url = this.resolveAsset(track.path);
    if (this.currentBgmUrl === url && this.bgmAudio) return;
    this.stopBgm();
    try {
      this.bgmAudio = new Audio(url);
      this.bgmAudio.loop = true;
      this.bgmAudio.volume = Number(this.prefs.bgmVol ?? 0.45);
      this.currentBgmUrl = url;
      this.bgmAudio.play().catch(() => {});
    } catch {}
  }

  stopBgm() {
    if (this.bgmAudio) {
      try { this.bgmAudio.pause(); } catch {}
      this.bgmAudio = null;
      this.currentBgmUrl = "";
    }
  }

  stopJukebox() {
    if (this.jukeboxAudio) {
      try { this.jukeboxAudio.pause(); } catch {}
      this.jukeboxAudio = null;
      this.jukeboxTrackId = "";
    }
  }

  playSfxById(sfxId) {
    if (!sfxId || sfxId === "none" || Number(this.prefs.sfxVol) <= 0) return;
    const allSfx = [...(this.project.customSfx || []), ...(this.project._starterSfx || [])];
    const s = allSfx.find((x) => x.id === sfxId);
    if (!s || !s.path) return;
    try {
      const a = new Audio(this.resolveAsset(s.path));
      a.volume = Number(this.prefs.sfxVol ?? 0.65);
      a.play().catch(() => {});
    } catch {}
  }

  updateProject(project, keepCurrentState = false) {
    const prevScene = this.state?.sceneId;
    this.project = project;
    this.showWatermark = !project.proUnlocked;
    if (keepCurrentState && prevScene && flattenScenes(project).some((s) => s.id === prevScene)) {
      this.render();
    } else {
      this.resetToTitle();
    }
  }

  initFreshVars() {
    const vars = {};
    for (const v of this.project.variables || []) {
      vars[v.id] = v.type === "flag" ? Boolean(v.initial) : Number(v.initial ?? 0);
    }
    return vars;
  }

  initFreshBag() {
    const bag = {};
    for (const it of this.project.items || []) {
      if (Number(it.initialCount) > 0) bag[it.id] = Number(it.initialCount);
    }
    return bag;
  }

  resetToTitle() {
    this.stopAuto();
    this.stopBgm();
    this.stopJukebox();
    this.modalMode = null;
    this.zoomedCgUrl = "";
    this.tempEvent = null;
    this.state = {
      screen: "title",
      sceneId: this.project.entryNode,
      lineIdx: 0,
      pageIdx: 0,
      atOutcome: false,
      stage: { left: null, center: null, right: null },
      day: Number(this.project.calendar?.startDay || 1),
      vars: this.initFreshVars(),
      bag: this.initFreshBag(),
      backlog: [],
      ending: null,
    };
    this.notify();
    this.render();
  }

  startFromNode(sceneId, lineIdx = 0) {
    this.stopAuto();
    this.stopJukebox();
    this.modalMode = null;
    this.zoomedCgUrl = "";
    this.tempEvent = null;
    this.state = {
      screen: "play",
      sceneId: sceneId || this.project.entryNode,
      lineIdx,
      pageIdx: 0,
      atOutcome: false,
      stage: { left: null, center: null, right: null },
      day: Number(this.project.calendar?.startDay || 1),
      vars: this.initFreshVars(),
      bag: this.initFreshBag(),
      backlog: [],
      ending: null,
    };
    this.enterScene(this.state.sceneId, lineIdx);
  }

  openOmakeDirectly(tab = "cgs") {
    this.stopAuto();
    this.modalMode = "omake";
    this.omakeTab = tab;
    this.render();
  }

  stopAuto() {
    this.autoMode = false;
    this.skipMode = false;
    if (this.autoTimer) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
  }

  notify() { this.onStateChange(this.state); }
  getScene(id) { return flattenScenes(this.project).find((s) => s.id === id) || null; }

  getUnlockedSet(key) {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
  }
  markUnlocked(key, id) {
    if (!id) return;
    try {
      const s = new Set(this.getUnlockedSet(key));
      s.add(id);
      localStorage.setItem(key, JSON.stringify([...s]));
    } catch {}
  }

  allCgsList() { return [...(this.project.customCgs || []), ...(this.project._starterCgs || [])]; }
  allCharsList() { return [...(this.project.customCharacters || []), ...(this.project._starterChars || [])]; }
  allBgmList() { return [...(this.project.customBgm || []), ...(this.project._starterBgm || [])]; }

  enterScene(sceneId, startLineIdx = 0) {
    const sc = this.getScene(sceneId);
    if (!sc) {
      this.triggerEndingCheck();
      return;
    }
    this.state.sceneId = sc.id;
    this.state.lineIdx = startLineIdx;
    this.state.pageIdx = 0;
    this.state.atOutcome = false;

    if (sc.outcomeType === "ending_check" && (!sc.lines || sc.lines.length === 0)) {
      this.triggerEndingCheck();
      return;
    }

    if (sc.outcomeType === "schedule_day") {
      const maxD = Number(this.project.calendar?.maxDays || 7);
      if (this.state.day > maxD) {
        this.enterScene(sc.afterMaxDaysNext, 0);
        return;
      }
    }

    // Inherit or replace 3-slot stage from scene header
    if (sc.stage) {
      this.state.stage = JSON.parse(JSON.stringify(sc.stage));
    }
    // Apply pose changes up through startLineIdx
    for (let i = 0; i <= startLineIdx && i < (sc.lines || []).length; i++) {
      this.applyLineEffectsAndStage(sc.lines[i], i === startLineIdx);
    }

    if (sc.bgmId) this.playBgmById(sc.bgmId);
    if (sc.cgId) this.markUnlocked(this.cgKey, sc.cgId);

    if (!sc.lines || sc.lines.length === 0) {
      this.state.atOutcome = true;
    } else {
      this.recordBacklogForCurrentLine();
    }

    this.notify();
    this.render();
    this.scheduleAutoIfActive();
  }

  applyLineEffectsAndStage(line, playSound = true) {
    if (!line) return;
    if (line.speakerId && line.poseChange) {
      for (const slot of ["left", "center", "right"]) {
        if (this.state.stage[slot]?.charId === line.speakerId) {
          this.state.stage[slot].pose = line.poseChange;
        }
      }
    }
    if (playSound && line.sfxId && line.sfxId !== "none") {
      this.playSfxById(line.sfxId);
    }
  }

  recordBacklogForCurrentLine() {
    const sc = this.getScene(this.state.sceneId);
    const line = sc?.lines?.[this.state.lineIdx];
    if (!line || !line.text) return;
    const key = `${sc.id}_${this.state.lineIdx}_${this.state.day}`;
    const last = this.state.backlog[this.state.backlog.length - 1];
    if (!last || last.key !== key) {
      this.state.backlog.push({
        key,
        speaker: line.speaker || "",
        text: line.text.replace(/\s*\/\/\s*/g, " "),
      });
    }
    this.markUnlocked(this.readKey, `${sc.id}_${this.state.lineIdx}`);
  }

  currentLinePages() {
    const isMobile = (this.project.defaultViewport || "mobile") === "mobile";
    const fontSize = this.project.uiCustom?.fontSize || 15;
    if (this.tempEvent) return paginateDialogueText(this.tempEvent.text, isMobile, fontSize);
    const sc = this.getScene(this.state.sceneId);
    const line = sc?.lines?.[this.state.lineIdx];
    return paginateDialogueText(line?.text || "", isMobile, fontSize);
  }

  advanceDialogue() {
    this.playSfxById("sfx_tap");
    const pages = this.currentLinePages();
    if (this.state.pageIdx + 1 < pages.length) {
      this.state.pageIdx += 1;
      this.render();
      this.scheduleAutoIfActive();
      return;
    }

    if (this.tempEvent) {
      const nextScene = this.tempEvent.returnSceneId;
      this.tempEvent = null;
      this.enterScene(nextScene, 0);
      return;
    }

    const sc = this.getScene(this.state.sceneId);
    if (!sc) return;

    const lines = sc.lines || [];
    if (this.state.lineIdx + 1 < lines.length) {
      this.state.lineIdx += 1;
      this.state.pageIdx = 0;
      this.applyLineEffectsAndStage(lines[this.state.lineIdx], true);
      this.recordBacklogForCurrentLine();
      this.notify();
      this.render();
      this.scheduleAutoIfActive();
      return;
    }

    // Reached end of scene lines -> process scene outcome!
    if (sc.outcomeType === "next") {
      if (sc.next) this.enterScene(sc.next, 0);
      else this.triggerEndingCheck();
    } else if (sc.outcomeType === "ending_check") {
      this.triggerEndingCheck();
    } else {
      // "choice" or "schedule_day" — show buttons overlay!
      this.state.atOutcome = true;
      this.render();
    }
  }

  pickChoice(choiceIdx) {
    this.stopAuto();
    const sc = this.getScene(this.state.sceneId);
    const ch = (sc?.choices || [])[choiceIdx];
    if (!ch) return;
    if (ch.requireItemId && (Number(this.state.bag[ch.requireItemId]) || 0) < 1) return;

    this.playSfxById("sfx_tap");
    applyEffects(ch.effects, this.state.vars, this.project.variables);
    if (ch.grantItemId) {
      this.state.bag[ch.grantItemId] = (Number(this.state.bag[ch.grantItemId]) || 0) + 1;
      const itemDef = (this.project.items || []).find((i) => i.id === ch.grantItemId);
      this.playSfxById("sfx_gift");
      this.showToast(`🎒 +1 ${itemDef?.name || ch.grantItemId}`);
    }
    this.state.backlog.push({ key: "c_" + Date.now(), speaker: "▶", text: ch.text });
    this.enterScene(ch.next, 0);
  }

  pickScheduleAction(actIdx) {
    this.stopAuto();
    const sc = this.getScene(this.state.sceneId);
    const act = (sc?.actions || [])[actIdx];
    if (!act) return;
    this.playSfxById("sfx_heart");
    applyEffects(act.effects, this.state.vars, this.project.variables);
    const completedDay = this.state.day;
    this.state.day += 1;
    this.tempEvent = {
      bg: act.eventBg || sc.bg,
      charId: "mochi",
      pose: act.eventPose || "happy_wave",
      speaker: `${this.project.calendar?.labelPrefix || "Day"} ${completedDay}`,
      text: act.eventText || "Schedule complete!",
      returnSceneId: sc.id,
    };
    this.state.pageIdx = 0;
    this.notify();
    this.render();
  }

  useOrGiftBagItem(itemId, targetCharId = "") {
    const count = Number(this.state.bag[itemId]) || 0;
    if (count <= 0) return;
    const item = (this.project.items || []).find((i) => i.id === itemId);
    if (!item || item.kind === "key") return;

    if (item.kind === "gift") {
      const charDef = this.allCharsList().find((c) => c.id === (targetCharId || item.favCharId)) || this.allCharsList()[0];
      const affVar = charDef?.affectionVar || (this.project.variables || []).find((v) => v.type === "affection")?.id;
      const bonus = Number(item.giftBonus || 20) * (item.favCharId && charDef?.id === item.favCharId ? 1 : 0.6);
      if (affVar) {
        applyEffects([{ varId: affVar, op: "add", value: Math.round(bonus) }], this.state.vars, this.project.variables);
      }
      this.state.bag[itemId] = count - 1;
      if (this.state.bag[itemId] <= 0) delete this.state.bag[itemId];
      this.playSfxById("sfx_gift");
      this.showToast(`💖 ${charDef?.name || ""} ♥ +${Math.round(bonus)} (${item.name})`);
    } else if (item.kind === "consumable") {
      if (item.useVarId) {
        applyEffects([{ varId: item.useVarId, op: "add", value: Number(item.useBonus || 15) }], this.state.vars, this.project.variables);
      }
      this.state.bag[itemId] = count - 1;
      if (this.state.bag[itemId] <= 0) delete this.state.bag[itemId];
      this.playSfxById("sfx_gift");
      this.showToast(`✨ +${item.useBonus || 15} (${item.name})`);
    }
    this.modalMode = null;
    this.notify();
    this.render();
  }

  showToast(msg) {
    this.toastMsg = msg;
    setTimeout(() => {
      if (this.toastMsg === msg) {
        this.toastMsg = "";
        this.render();
      }
    }, 2400);
  }

  triggerEndingCheck() {
    this.stopAuto();
    const end = resolveEnding(this.project, this.state.vars, this.state.bag);
    this.state.screen = "ending";
    this.state.ending = end;
    if (end?.id) this.markUnlocked(this.galleryKey, end.id);
    if (end?.cgId) this.markUnlocked(this.cgKey, end.cgId);
    this.playSfxById("sfx_heart");
    this.notify();
    this.render();
  }

  scheduleAutoIfActive() {
    if (this.autoTimer) clearTimeout(this.autoTimer);
    if (this.state.screen !== "play" || this.state.atOutcome) {
      this.stopAuto();
      return;
    }
    const sc = this.getScene(this.state.sceneId);
    const isRead = sc && this.getUnlockedSet(this.readKey).includes(`${sc.id}_${this.state.lineIdx}`);
    if (this.skipMode && isRead) {
      this.autoTimer = setTimeout(() => this.advanceDialogue(), 130);
    } else if (this.autoMode) {
      this.autoTimer = setTimeout(() => this.advanceDialogue(), Number(this.prefs.autoDelay || 1900));
    }
  }

  saveSlot(slot) {
    localStorage.setItem(
      this.saveKeyPrefix + slot,
      JSON.stringify({ savedAt: new Date().toLocaleString(), state: JSON.parse(JSON.stringify(this.state)), tempEvent: this.tempEvent })
    );
    this.render();
  }

  loadSlot(slot) {
    const raw = localStorage.getItem(this.saveKeyPrefix + slot);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      this.stopAuto();
      this.state = parsed.state;
      this.state.bag = this.state.bag || {};
      this.tempEvent = parsed.tempEvent || null;
      this.modalMode = null;
      this.notify();
      this.render();
    } catch {}
  }

  lookupBgPath(bgId) {
    const allBgs = [...(this.project.customBackgrounds || []), ...(this.project._starterBgs || [])];
    const found = allBgs.find((b) => b.id === bgId);
    return found ? this.resolveAsset(found.path) : "";
  }
  lookupCgPath(cgId) {
    if (!cgId) return "";
    const found = this.allCgsList().find((c) => c.id === cgId);
    return found ? this.resolveAsset(found.path) : "";
  }
  lookupCharPath(charId, poseId) {
    const ch = this.allCharsList().find((c) => c.id === charId);
    if (!ch) return "";
    const p = ch.poses?.[poseId] || Object.values(ch.poses || {})[0];
    return p ? this.resolveAsset(p.path) : "";
  }
  lookupPropPath(propId) {
    if (!propId || propId === "none") return "";
    const allProps = [...(this.project.customProps || []), ...(this.project._starterProps || [])];
    const pr = allProps.find((p) => p.id === propId);
    return pr && pr.path ? this.resolveAsset(pr.path) : "";
  }

  effectiveUiStyle() {
    const base = this.themes[this.project.theme] || Object.values(this.themes)[0];
    const ui = { ...base, ...(this.project.uiCustom || {}) };
    const boxBg = hexToRgba(ui.boxHex || base.boxHex || "#fff5f9", ui.boxAlpha ?? 94);
    const frameSkin = ui.customFrameImage
      ? `background-image:url('${this.resolveAsset(ui.customFrameImage)}');background-size:100% 100%;`
      : "";
    const boxStyle =
      `background-color:${boxBg};border:${Number(ui.borderWidth ?? 3)}px solid ${ui.boxBorder};` +
      `border-radius:${Number(ui.borderRadius ?? 18)}px;color:${ui.textColor};` +
      `font-family:${fontStack(ui.fontFamily)};${frameSkin}`;
    return { ui, boxStyle, fontCss: `font-family:${fontStack(ui.fontFamily)};` };
  }

  renderParticlesHtml(fx) {
    if (!fx || fx === "none") return "";
    const glyph = fx === "sakura" ? "🌸" : fx === "stars" ? "✦" : fx === "snow" ? "❄" : "●";
    const items = Array.from({ length: 12 }, (_, i) => {
      const left = (i * 8.3 + 4) % 96;
      const delay = (i * 0.7) % 5.5;
      const dur = 5.5 + (i % 4) * 1.4;
      const sz = fx === "bokeh" ? 18 + (i % 3) * 10 : 11 + (i % 3) * 4;
      const col = fx === "stars" ? "color:#fde68a;" : fx === "bokeh" ? "color:rgba(255,235,200,0.28);" : "color:#fbcfe8;";
      return `<span class="cvn-ptc" style="left:${left}%;animation-delay:-${delay}s;animation-duration:${dur}s;font-size:${sz}px;${col}">${glyph}</span>`;
    }).join("");
    return `<div class="cvn-particles">${items}</div>`;
  }

  renderStageSpritesHtml(activeSpeakerId, hideForCg = false) {
    if (hideForCg) return "";
    if (this.tempEvent) {
      const u = this.lookupCharPath(this.tempEvent.charId || "mochi", this.tempEvent.pose || "happy_wave");
      return u ? `<img class="cvn-char slot-center focus-active" src="${u}" alt="Character" />` : "";
    }
    const mode = this.project.speakerFocusMode || "zoom_dim";
    const stg = this.state.stage || {};
    const occupied = ["left", "center", "right"].filter((sl) => stg[sl]?.charId);
    const speakerOnStage = activeSpeakerId && occupied.some((sl) => stg[sl]?.charId === activeSpeakerId);

    return occupied
      .map((slot) => {
        const { charId, pose } = stg[slot];
        const url = this.lookupCharPath(charId, pose);
        if (!url) return "";
        let focusCls = "focus-neutral";
        if (speakerOnStage && mode !== "none") {
          if (charId === activeSpeakerId) {
            focusCls = mode === "bounce_dim" ? "focus-bounce" : mode === "zoom_dim" ? "focus-zoom" : "focus-active";
          } else {
            focusCls = mode === "fade_others" ? "focus-fadeout" : "focus-dim";
          }
        }
        return `<img class="cvn-char slot-${slot} ${focusCls}" src="${url}" alt="${escapeHtml(charId)}" />`;
      })
      .join("");
  }

  render() {
    const { ui, boxStyle, fontCss } = this.effectiveUiStyle();
    const lbl = RT_LABELS[this.project.lang] || RT_LABELS.en;
    const s = this.state;
    const tCfg = this.project.titleConfig || {};

    let bgUrl = "";
    let cgUrl = "";
    let propUrl = "";
    let activeSpeakerId = "";

    if (s.screen === "title") {
      bgUrl = tCfg.customBgImage ? this.resolveAsset(tCfg.customBgImage) : this.lookupBgPath(tCfg.bgId || "bg_cafe");
    } else if (s.screen === "ending" && s.ending) {
      cgUrl = this.lookupCgPath(s.ending.cgId);
      bgUrl = cgUrl || this.lookupBgPath(s.ending.bg || "bg_starlight");
    } else if (this.tempEvent) {
      bgUrl = this.lookupBgPath(this.tempEvent.bg);
    } else {
      const sc = this.getScene(s.sceneId);
      const curLine = sc?.lines?.[s.lineIdx];
      activeSpeakerId = curLine?.speakerId || "";
      cgUrl = this.lookupCgPath(sc?.cgId);
      bgUrl = cgUrl || this.lookupBgPath(sc?.bg || "bg_cafe");
      if (!cgUrl) propUrl = this.lookupPropPath(sc?.propId);
    }

    const hudVars = (this.project.variables || []).filter((v) => v.showInHud);
    const cal = this.project.calendar;
    const unlockedEnds = this.getUnlockedSet(this.galleryKey);
    const allCgs = this.allCgsList();
    const unlockedCgs = this.getUnlockedSet(this.cgKey).filter((id) => allCgs.some((c) => c.id === id));
    const bagTotal = Object.values(s.bag || {}).reduce((acc, n) => acc + (Number(n) || 0), 0);

    let inner = "";
    if (s.screen === "title") {
      const layout = tCfg.layout || "center_card";
      const logoImg = ui.customLogoImage
        ? `<img src="${this.resolveAsset(ui.customLogoImage)}" alt="Logo" style="max-width:230px;max-height:84px;object-fit:contain;margin:0 auto 8px;display:block;" />`
        : `<h1 class="cvn-game-title">${escapeHtml(this.project.title || "Untitled Cozy VN")}</h1>`;

      inner = `
        ${this.renderParticlesHtml(tCfg.particleFx ?? "sakura")}
        <div class="cvn-title-overlay layout-${layout}" style="${fontCss}">
          <div class="cvn-title-card" style="${boxStyle}">
            <div class="cvn-subtitle" style="color:${ui.accent}">${escapeHtml(this.project.subtitle || "Visual Novel & Dating Sim")}</div>
            ${logoImg}
            <div class="cvn-author">by ${escapeHtml(this.project.author || "Creator")}</div>
            <div class="cvn-title-btns ${layout === "bottom_bar" ? "horiz" : ""}">
              <button class="cvn-primary-btn" style="background:${ui.accent}" data-act="start">${lbl.start}</button>
              ${tCfg.showContinue !== false ? `<button class="cvn-sec-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor}" data-act="open-load">${lbl.load}</button>` : ""}
              ${tCfg.showExtra !== false ? `<button class="cvn-sec-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor}" data-act="open-omake">${lbl.extra} (${unlockedCgs.length + unlockedEnds.length})</button>` : ""}
              ${tCfg.showSettings !== false ? `<button class="cvn-sec-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor}" data-act="open-settings">${lbl.settings}</button>` : ""}
            </div>
            ${this.showWatermark ? `<div class="cvn-wm">Made with CozyVN Studio</div>` : ""}
          </div>
        </div>
      `;
    } else if (s.screen === "ending") {
      const end = s.ending || { title: "The End", badge: "✨ Fin", text: "Thank you for playing!" };
      const endCharUrl = !cgUrl && end.charId ? this.lookupCharPath(end.charId, end.pose || "wink_letter") : "";
      inner = `
        ${endCharUrl ? `<img class="cvn-char slot-center focus-active" src="${endCharUrl}" alt="Character" />` : ""}
        <div class="cvn-dialogue-wrap" style="${fontCss}">
          <div class="cvn-ending-banner" style="background:${ui.accent}">🏆 ${escapeHtml(end.badge || "Ending Unlocked")} ${cgUrl ? "· 🖼️ CG" : ""}</div>
          <div class="cvn-box" style="${boxStyle}">
            <div class="cvn-ending-title">${escapeHtml(end.title)}</div>
            <p class="cvn-text" style="font-size:${Number(ui.fontSize || 15)}px">${escapeHtml(end.text)}</p>
            <div class="cvn-end-actions">
              <button class="cvn-primary-btn" style="background:${ui.accent}" data-act="title">${lbl.again}</button>
              <button class="cvn-sec-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor}" data-act="open-omake">${lbl.extra}</button>
            </div>
          </div>
        </div>
      `;
    } else {
      // Active Play Screen
      const sc = this.getScene(s.sceneId);
      const curLine = sc?.lines?.[s.lineIdx];
      const speaker = this.tempEvent ? this.tempEvent.speaker : curLine?.speaker || "";
      const pages = this.currentLinePages();
      const pageText = pages[Math.min(s.pageIdx, pages.length - 1)] || "";
      const hasMorePages = s.pageIdx + 1 < pages.length;

      const showChoices = !this.tempEvent && s.atOutcome && sc?.outcomeType === "choice";
      const showSched = !this.tempEvent && s.atOutcome && sc?.outcomeType === "schedule_day";

      let choicesHtml = "";
      if (showChoices) {
        choicesHtml = `<div class="cvn-choices" style="${fontCss}">` + (sc.choices || []).map((c, idx) => {
          const lockedByItem = c.requireItemId && (Number(s.bag[c.requireItemId]) || 0) < 1;
          return `
            <button class="cvn-choice-btn" ${lockedByItem ? "disabled" : ""} style="opacity:${lockedByItem ? 0.52 : 1};background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor};border-radius:${Math.min(16, Number(ui.borderRadius ?? 12))}px" data-choice="${idx}">
              ${lockedByItem ? "🔒 " : ""}${escapeHtml(c.text)}
            </button>
          `;
        }).join("") + `</div>`;
      } else if (showSched) {
        choicesHtml = `<div class="cvn-choices" style="${fontCss}">` + (sc.actions || []).map((a, idx) => `
          <button class="cvn-choice-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor};border-radius:${Math.min(16, Number(ui.borderRadius ?? 12))}px" data-sched="${idx}">
            ${escapeHtml(a.text)}
          </button>
        `).join("") + `</div>`;
      }

      inner = `
        ${this.renderStageSpritesHtml(activeSpeakerId, Boolean(cgUrl))}
        ${propUrl ? `<img class="cvn-prop" src="${propUrl}" alt="Prop" />` : ""}

        <div class="cvn-top-stack" style="${fontCss}">
          <div class="cvn-hud" style="background:${ui.hudBg};color:${ui.hudText}">
            ${cal?.enabled ? `<span class="cvn-cal-pill" style="background:${ui.accent}">📅 ${escapeHtml(cal.labelPrefix || "Day")} ${Math.min(s.day, cal.maxDays)} / ${cal.maxDays}</span>` : ""}
            ${cgUrl ? `<span class="cvn-cal-pill" style="background:#8b5cf6">🖼️ EVENT CG</span>` : ""}
            ${hudVars.map((v) => {
              const val = s.vars[v.id];
              if (v.type === "flag") return `<span class="cvn-stat-chip">${escapeHtml(v.label)}: ${val ? "✓" : "—"}</span>`;
              const pct = Math.max(0, Math.min(100, Math.round(((Number(val) - (v.min || 0)) / Math.max(1, (v.max || 100) - (v.min || 0))) * 100)));
              return `
                <div class="cvn-meter">
                  <span>${escapeHtml(v.label)} <b>${val}</b></span>
                  <div class="cvn-bar"><div style="width:${pct}%;background:${v.color || ui.accent}"></div></div>
                </div>
              `;
            }).join("")}
          </div>

          <div class="cvn-qol-bar">
            ${(this.project.items || []).length ? `<button data-act="open-bag">${lbl.bag} (${bagTotal})</button>` : ""}
            <button data-act="open-save">💾 Save</button>
            <button data-act="open-backlog">📜 Log</button>
            <button data-act="open-omake">🌟 EXTRA</button>
            <button data-act="toggle-auto" class="${this.autoMode ? "on" : ""}">▶ Auto</button>
            <button data-act="toggle-skip" class="${this.skipMode ? "on" : ""}">⏩ Skip</button>
            <button data-act="open-settings">⚙️</button>
            <button data-act="title">🏠</button>
          </div>
        </div>

        ${this.toastMsg ? `<div class="cvn-toast">${escapeHtml(this.toastMsg)}</div>` : ""}

        ${choicesHtml}

        <div class="cvn-dialogue-wrap" style="${fontCss}" data-act="${!showChoices && !showSched ? "advance" : ""}">
          <div class="cvn-box ${!showChoices && !showSched ? "clickable" : ""}" style="${boxStyle}">
            ${speaker ? `<div class="cvn-speaker" style="background:${ui.nameBg};color:${ui.nameText};border-color:${ui.boxBorder}">${escapeHtml(speaker)}</div>` : ""}
            <p class="cvn-text" style="font-size:${Number(ui.fontSize || 15)}px">${escapeHtml(pageText)}</p>
            ${!showChoices && !showSched ? `
              <div class="cvn-next-arrow" style="color:${ui.accent}">
                ${pages.length > 1 ? `<span class="cvn-page-badge">${s.pageIdx + 1}/${pages.length}</span> ` : ""}
                ${hasMorePages ? lbl.page : lbl.tap}
              </div>
            ` : ""}
          </div>
        </div>
      `;
    }

    const modalHtml = this.renderModalHtml(lbl, ui, allCgs, unlockedCgs, unlockedEnds);

    this.root.innerHTML = `
      <div class="cvn-stage" style="background-image:url('${bgUrl}')">
        <div class="cvn-bg-scrim" style="${cgUrl ? "background:linear-gradient(180deg,rgba(0,0,0,0.02) 0%,rgba(0,0,0,0.22) 100%)" : ""}"></div>
        ${inner}
        ${modalHtml}
      </div>
    `;

    this.bindEvents();
  }

  renderModalHtml(lbl, ui, allCgs, unlockedCgs, unlockedEnds) {
    if (this.zoomedCgUrl) {
      return `
        <div class="cvn-omake-full" data-act="close-zoom-cg" style="cursor:zoom-out;align-items:center;justify-content:center;background:rgba(8,11,20,0.94);">
          <img src="${this.zoomedCgUrl}" alt="Event CG Fullscreen" style="max-width:96%;max-height:92%;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,0.75);border:2px solid rgba(255,255,255,0.25);" />
        </div>
      `;
    }

    // FULL-SCREEN COMMERCIAL OTOME 'EXTRA / OMAKE' ROOM (Character-Tabbed CG Album + Music Room + Endings & Bonus!)
    if (this.modalMode === "omake") {
      const chars = this.allCharsList();
      const unSet = new Set(unlockedCgs);
      const pct = allCgs.length ? Math.round((unlockedCgs.length / allCgs.length) * 100) : 100;

      let bodyHtml = "";
      if (this.omakeTab === "cgs") {
        const filtered = allCgs.filter((c) => {
          if (this.omakeCharFilter === "all") return true;
          if (this.omakeCharFilter === "common") return !c.characterId;
          return c.characterId === this.omakeCharFilter;
        });

        const charTabs = [
          `<button class="omk-chip ${this.omakeCharFilter === "all" ? "active" : ""}" data-cg-filter="all">${lbl.all} (${allCgs.length})</button>`,
          ...chars.map((ch) => {
            const cnt = allCgs.filter((c) => c.characterId === ch.id).length;
            const dispName = this.project.lang === "ko" && ch.koName ? ch.koName : this.project.lang === "ja" && ch.jaName ? ch.jaName : ch.name;
            return `<button class="omk-chip ${this.omakeCharFilter === ch.id ? "active" : ""}" data-cg-filter="${ch.id}">♥ ${escapeHtml(dispName)} (${cnt})</button>`;
          }),
          `<button class="omk-chip ${this.omakeCharFilter === "common" ? "active" : ""}" data-cg-filter="common">${lbl.common}</button>`,
        ].join("");

        const cards = filtered.map((cg) => {
          const ok = unSet.has(cg.id);
          const url = this.resolveAsset(cg.path);
          return `
            <div class="omk-cg-card ${ok ? "unlocked" : "locked"}" ${ok ? `data-zoom-cg="${url}"` : ""}>
              <div class="omk-cg-thumb">
                ${ok
                  ? `<img src="${url}" alt="${escapeHtml(cg.name)}" />`
                  : `<div class="omk-cg-lock"><span>🔒</span><small>LOCKED MEMORY</small></div>`}
              </div>
              <div class="omk-cg-caption">${ok ? escapeHtml(cg.name) : "??? · Secret Memory"}</div>
            </div>
          `;
        }).join("") || `<div style="opacity:.75;padding:18px;">No CGs in this category yet.</div>`;

        bodyHtml = `
          <div class="omk-subbar">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">${charTabs}</div>
            <span class="omk-progress">${unlockedCgs.length}/${allCgs.length} (${pct}%)</span>
          </div>
          <div class="omk-cg-grid">${cards}</div>
        `;
      } else if (this.omakeTab === "bgm") {
        const tracks = this.allBgmList();
        bodyHtml = `<div class="omk-bgm-list">` + tracks.map((tr) => {
          const playing = this.jukeboxTrackId === tr.id;
          return `
            <div class="omk-bgm-row ${playing ? "playing" : ""}">
              <div style="display:flex;align-items:center;gap:10px;">
                <div class="omk-disc ${playing ? "spin" : ""}">💿</div>
                <div>
                  <strong style="font-size:13px;display:block;">${escapeHtml(tr.name)}</strong>
                  <span style="font-size:11px;opacity:.72;">${escapeHtml(tr.artist || "Original Soundtrack")}</span>
                </div>
              </div>
              <button class="omk-play-btn" data-jukebox="${tr.id}">${playing ? "⏹ Stop" : "▶ Play"}</button>
            </div>
          `;
        }).join("") + `</div>`;
      } else {
        const unEnd = new Set(unlockedEnds);
        const bonusSceneId = this.project.titleConfig?.omakeBonusSceneId;
        const canPlayBonus = bonusSceneId && unEnd.size > 0;
        bodyHtml = `
          ${bonusSceneId ? `
            <div style="margin-bottom:10px;">
              ${canPlayBonus
                ? `<button class="cvn-primary-btn" style="width:100%;background:linear-gradient(135deg,#f59e0b,#ec4899)" data-play-bonus="${bonusSceneId}">${lbl.bonusBtn}</button>`
                : `<div class="omk-bonus-lock">${lbl.bonusLocked}</div>`}
            </div>
          ` : ""}
          <div class="omk-bgm-list">
            ${(this.project.endings || []).map((e, i) => {
              const ok = unEnd.has(e.id);
              return `
                <div class="omk-bgm-row">
                  <div>
                    <strong style="font-size:12.5px;">#${i + 1} ${ok ? escapeHtml(e.title) : "??? (Locked Ending)"}</strong>
                    <div style="font-size:11px;opacity:.75;">${ok ? escapeHtml(e.badge || "Cleared") : "Explore choices & gifts to discover"}</div>
                  </div>
                  <span style="font-size:18px;">${ok ? "🏆" : "🔒"}</span>
                </div>
              `;
            }).join("")}
          </div>
        `;
      }

      return `
        <div class="cvn-omake-full">
          <div class="omk-header">
            <div style="display:flex;gap:6px;">
              <button class="omk-tab ${this.omakeTab === "cgs" ? "active" : ""}" data-omk-tab="cgs">${lbl.cgTab}</button>
              <button class="omk-tab ${this.omakeTab === "bgm" ? "active" : ""}" data-omk-tab="bgm">${lbl.bgmTab}</button>
              <button class="omk-tab ${this.omakeTab === "endings" ? "active" : ""}" data-omk-tab="endings">${lbl.endTab}</button>
            </div>
            <button class="omk-close" data-act="close-modal">✕</button>
          </div>
          <div class="omk-body">${bodyHtml}</div>
        </div>
      `;
    }

    // INVENTORY BAG & GIFT DRAWER
    if (this.modalMode === "bag") {
      const stageChars = ["left", "center", "right"]
        .map((sl) => this.state.stage?.[sl]?.charId)
        .filter(Boolean)
        .map((cid) => this.allCharsList().find((c) => c.id === cid))
        .filter(Boolean);

      const ownedItems = (this.project.items || []).filter((it) => (Number(this.state.bag?.[it.id]) || 0) > 0);
      const cards = ownedItems.map((it) => {
        const qty = Number(this.state.bag[it.id]);
        const iconUrl = it.icon ? this.resolveAsset(it.icon) : "";
        let actions = "";
        if (it.kind === "gift") {
          const targets = stageChars.length ? stageChars : this.allCharsList().slice(0, 2);
          actions = targets.map((ch) => {
            const nm = this.project.lang === "ko" && ch.koName ? ch.koName : this.project.lang === "ja" && ch.jaName ? ch.jaName : ch.name;
            return `<button class="cvn-mini-btn" style="background:#db2777" data-gift="${it.id}:${ch.id}">${lbl.gift} → ${escapeHtml(nm)}</button>`;
          }).join(" ");
        } else if (it.kind === "consumable") {
          actions = `<button class="cvn-mini-btn" style="background:#2563eb" data-use-item="${it.id}">${lbl.use}</button>`;
        } else {
          actions = `<span style="font-size:11px;font-weight:800;color:#b45309">${lbl.keyTag}</span>`;
        }
        return `
          <div class="cvn-bag-card">
            ${iconUrl ? `<img src="${iconUrl}" alt="${escapeHtml(it.name)}" class="cvn-bag-ico" />` : `<div class="cvn-bag-ico">🎁</div>`}
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;">
                <strong style="font-size:13px;">${escapeHtml(it.name)}</strong>
                <span class="cvn-qty-pill">×${qty}</span>
              </div>
              <div style="font-size:11px;color:#64748b;margin:2px 0 6px;">${escapeHtml(it.desc || "")}</div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">${actions}</div>
            </div>
          </div>
        `;
      }).join("") || `<div style="padding:18px;text-align:center;color:#64748b;font-size:13px;">${lbl.emptyBag}</div>`;

      return `
        <div class="cvn-modal-bg">
          <div class="cvn-modal">
            <div class="cvn-modal-head"><strong>${lbl.bag}</strong><button data-act="close-modal">✕</button></div>
            ${cards}
          </div>
        </div>
      `;
    }

    // SETTINGS MODAL
    if (this.modalMode === "settings") {
      return `
        <div class="cvn-modal-bg">
          <div class="cvn-modal">
            <div class="cvn-modal-head"><strong>${lbl.settings}</strong><button data-act="close-modal">✕</button></div>
            <label style="font-size:12px;font-weight:700;">${lbl.setBgm}: ${Math.round(this.prefs.bgmVol * 100)}%
              <input type="range" min="0" max="100" value="${Math.round(this.prefs.bgmVol * 100)}" data-pref="bgmVol" style="width:100%" />
            </label>
            <label style="font-size:12px;font-weight:700;">${lbl.setSfx}: ${Math.round(this.prefs.sfxVol * 100)}%
              <input type="range" min="0" max="100" value="${Math.round(this.prefs.sfxVol * 100)}" data-pref="sfxVol" style="width:100%" />
            </label>
            <label style="font-size:12px;font-weight:700;">${lbl.setAuto}: ${(this.prefs.autoDelay / 1000).toFixed(1)}s
              <input type="range" min="800" max="4000" step="200" value="${this.prefs.autoDelay}" data-pref="autoDelay" style="width:100%" />
            </label>
          </div>
        </div>
      `;
    }

    if (this.modalMode === "save" || this.modalMode === "load") {
      const slots = [1, 2, 3].map((n) => {
        let info = "Empty Slot";
        try {
          const raw = localStorage.getItem(this.saveKeyPrefix + n);
          if (raw) {
            const p = JSON.parse(raw);
            info = `${p.savedAt}`;
          }
        } catch {}
        return `
          <div class="cvn-slot-row">
            <div><strong>Slot ${n}</strong><div style="font-size:11px;opacity:.78">${escapeHtml(info)}</div></div>
            <div style="display:flex;gap:6px">
              ${this.state.screen === "play" ? `<button class="cvn-mini-btn" data-save="${n}">Save</button>` : ""}
              <button class="cvn-mini-btn" data-load="${n}">Load</button>
            </div>
          </div>
        `;
      }).join("");
      return `
        <div class="cvn-modal-bg">
          <div class="cvn-modal">
            <div class="cvn-modal-head"><strong>💾 Save / Load</strong><button data-act="close-modal">✕</button></div>
            ${slots}
          </div>
        </div>
      `;
    }

    if (this.modalMode === "backlog") {
      const lines = (this.state.backlog || []).slice(-35).map((b) =>
        `<div class="cvn-log-item"><b>${escapeHtml(b.speaker || "•")}:</b> ${escapeHtml(b.text)}</div>`
      ).join("") || `<div style="opacity:.7">No history yet.</div>`;
      return `
        <div class="cvn-modal-bg">
          <div class="cvn-modal">
            <div class="cvn-modal-head"><strong>📜 Backlog</strong><button data-act="close-modal">✕</button></div>
            <div class="cvn-log-list">${lines}</div>
          </div>
        </div>
      `;
    }
    return "";
  }

  bindEvents() {
    this.root.querySelectorAll("[data-act]").forEach((el) => {
      el.addEventListener("click", (e) => {
        const act = el.getAttribute("data-act");
        if (!act) return;
        e.stopPropagation();
        if (act === "start") this.startFromNode(this.project.entryNode, 0);
        else if (act === "advance") this.advanceDialogue();
        else if (act === "title") this.resetToTitle();
        else if (act === "open-save") { this.stopAuto(); this.modalMode = "save"; this.render(); }
        else if (act === "open-load") { this.stopAuto(); this.modalMode = "load"; this.render(); }
        else if (act === "open-backlog") { this.stopAuto(); this.modalMode = "backlog"; this.render(); }
        else if (act === "open-bag") { this.stopAuto(); this.modalMode = "bag"; this.render(); }
        else if (act === "open-settings") { this.stopAuto(); this.modalMode = "settings"; this.render(); }
        else if (act === "open-omake") { this.stopAuto(); this.modalMode = "omake"; this.render(); }
        else if (act === "close-modal") { this.stopJukebox(); this.modalMode = null; this.render(); }
        else if (act === "close-zoom-cg") { this.zoomedCgUrl = ""; this.render(); }
        else if (act === "toggle-auto") { this.autoMode = !this.autoMode; this.skipMode = false; this.render(); this.scheduleAutoIfActive(); }
        else if (act === "toggle-skip") { this.skipMode = !this.skipMode; this.autoMode = false; this.render(); this.scheduleAutoIfActive(); }
      });
    });

    this.root.querySelectorAll("[data-omk-tab]").forEach((b) => {
      b.addEventListener("click", () => { this.omakeTab = b.getAttribute("data-omk-tab"); this.render(); });
    });
    this.root.querySelectorAll("[data-cg-filter]").forEach((b) => {
      b.addEventListener("click", () => { this.omakeCharFilter = b.getAttribute("data-cg-filter"); this.render(); });
    });
    this.root.querySelectorAll("[data-zoom-cg]").forEach((el) => {
      el.addEventListener("click", () => { this.zoomedCgUrl = el.getAttribute("data-zoom-cg"); this.render(); });
    });
    this.root.querySelectorAll("[data-jukebox]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-jukebox");
        if (this.jukeboxTrackId === id) {
          this.stopJukebox();
        } else {
          this.stopBgm();
          this.stopJukebox();
          const tr = this.allBgmList().find((t) => t.id === id);
          if (tr?.path) {
            this.jukeboxTrackId = id;
            this.jukeboxAudio = new Audio(this.resolveAsset(tr.path));
            this.jukeboxAudio.loop = true;
            this.jukeboxAudio.volume = Number(this.prefs.bgmVol ?? 0.45);
            this.jukeboxAudio.play().catch(() => {});
          }
        }
        this.render();
      });
    });
    this.root.querySelectorAll("[data-play-bonus]").forEach((b) => {
      b.addEventListener("click", () => {
        const sid = b.getAttribute("data-play-bonus");
        this.modalMode = null;
        this.startFromNode(sid, 0);
      });
    });
    this.root.querySelectorAll("[data-gift]").forEach((b) => {
      b.addEventListener("click", () => {
        const [itemId, charId] = b.getAttribute("data-gift").split(":");
        this.useOrGiftBagItem(itemId, charId);
      });
    });
    this.root.querySelectorAll("[data-use-item]").forEach((b) => {
      b.addEventListener("click", () => this.useOrGiftBagItem(b.getAttribute("data-use-item")));
    });
    this.root.querySelectorAll("[data-pref]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const k = inp.getAttribute("data-pref");
        this.prefs[k] = k === "autoDelay" ? Number(inp.value) : Number(inp.value) / 100;
        this.savePrefs();
      });
      inp.addEventListener("change", () => this.render());
    });
    this.root.querySelectorAll("[data-choice]").forEach((btn) => {
      btn.addEventListener("click", (e) => { e.stopPropagation(); this.pickChoice(Number(btn.getAttribute("data-choice"))); });
    });
    this.root.querySelectorAll("[data-sched]").forEach((btn) => {
      btn.addEventListener("click", (e) => { e.stopPropagation(); this.pickScheduleAction(Number(btn.getAttribute("data-sched"))); });
    });
    this.root.querySelectorAll("[data-save]").forEach((btn) => {
      btn.addEventListener("click", () => this.saveSlot(btn.getAttribute("data-save")));
    });
    this.root.querySelectorAll("[data-load]").forEach((btn) => {
      btn.addEventListener("click", () => this.loadSlot(btn.getAttribute("data-load")));
    });
  }
}

export const RUNTIME_CSS = `
.cvn-stage {
  position: relative; width: 100%; height: 100%; background-size: cover; background-position: center;
  overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end;
  user-select: none; -webkit-tap-highlight-color: transparent;
}
.cvn-bg-scrim {
  position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.03) 50%, rgba(0,0,0,0.28) 100%);
  pointer-events: none;
}
/* 3-Slot Multi-Character Stage & 5 Speaker Focus Animations */
.cvn-char {
  position: absolute; bottom: 18%; max-height: 67%; max-width: 48%; object-fit: contain;
  pointer-events: none; transform-origin: bottom center;
  transition: transform .26s cubic-bezier(.2,.9,.3,1), filter .26s ease, opacity .28s ease;
}
.cvn-char.slot-left   { left: 3%; transform: translateX(0); }
.cvn-char.slot-center { left: 50%; max-width: 72%; transform: translateX(-50%); }
.cvn-char.slot-right  { right: 3%; transform: translateX(0); }

.cvn-char.slot-left.focus-zoom   { transform: scale(1.07); filter: brightness(1.03) drop-shadow(0 10px 22px rgba(0,0,0,0.3)); z-index: 4; }
.cvn-char.slot-center.focus-zoom { transform: translateX(-50%) scale(1.07); filter: brightness(1.03) drop-shadow(0 10px 22px rgba(0,0,0,0.3)); z-index: 4; }
.cvn-char.slot-right.focus-zoom  { transform: scale(1.07); filter: brightness(1.03) drop-shadow(0 10px 22px rgba(0,0,0,0.3)); z-index: 4; }

.cvn-char.focus-dim     { filter: brightness(0.58) saturate(0.88); z-index: 2; }
.cvn-char.focus-fadeout { opacity: 0.24; filter: brightness(0.75) blur(0.6px); z-index: 2; }
.cvn-char.focus-active, .cvn-char.focus-neutral { filter: brightness(1) drop-shadow(0 8px 18px rgba(0,0,0,0.22)); z-index: 3; }

@keyframes cvnTalkBounce {
  0%, 100% { translate: 0 0; }
  45% { translate: 0 -10px; }
}
.cvn-char.focus-bounce { animation: cvnTalkBounce .42s ease; filter: brightness(1.03) drop-shadow(0 10px 22px rgba(0,0,0,0.28)); z-index: 4; }

.cvn-prop {
  position: absolute; left: 50%; transform: translateX(-50%); bottom: 29%; max-height: 22%; max-width: 26%;
  object-fit: contain; pointer-events: none; z-index: 3; filter: drop-shadow(0 6px 14px rgba(0,0,0,0.2));
}
.cvn-top-stack {
  position: absolute; top: max(8px, env(safe-area-inset-top)); left: 10px; right: 10px;
  z-index: 6; display: flex; flex-direction: column; gap: 5px; pointer-events: none;
}
.cvn-hud {
  pointer-events: auto; border-radius: 12px; padding: 6px 10px; display: flex; flex-wrap: wrap;
  align-items: center; gap: 6px 11px; font-size: 11px; backdrop-filter: blur(8px);
}
.cvn-cal-pill { color: #fff; font-weight: 800; padding: 2px 8px; border-radius: 999px; font-size: 10.5px; }
.cvn-meter { display: flex; align-items: center; gap: 5px; }
.cvn-bar { width: 48px; height: 6.5px; background: rgba(255,255,255,0.26); border-radius: 99px; overflow: hidden; }
.cvn-bar > div { height: 100%; border-radius: 99px; transition: width .25s ease; }
.cvn-stat-chip { background: rgba(255,255,255,0.16); padding: 2px 7px; border-radius: 999px; font-weight: 700; }
.cvn-qol-bar { pointer-events: auto; align-self: flex-end; display: flex; gap: 3px; flex-wrap: wrap; }
.cvn-qol-bar button {
  background: rgba(15,23,42,0.78); color: #fff; border: 1px solid rgba(255,255,255,0.25);
  border-radius: 7px; padding: 4px 7px; font-size: 10.5px; font-weight: 700; cursor: pointer;
}
.cvn-qol-bar button.on { background: #e11d48; border-color: #fda4af; }
.cvn-toast {
  position: absolute; top: 88px; left: 50%; transform: translateX(-50%); z-index: 15;
  background: rgba(15,23,42,0.92); color: #fde68a; border: 1.5px solid #f59e0b;
  padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 800;
  box-shadow: 0 8px 22px rgba(0,0,0,0.35);
}
.cvn-choices {
  position: relative; z-index: 7; display: flex; flex-direction: column; gap: 7px;
  padding: 0 14px; margin-bottom: 8px; max-width: 560px; width: 100%; align-self: center;
}
.cvn-choice-btn {
  min-height: 44px; padding: 9px 13px; border: 2px solid;
  font-size: 13px; font-weight: 700; cursor: pointer; text-align: left;
  box-shadow: 0 6px 16px rgba(0,0,0,0.16);
}
.cvn-dialogue-wrap {
  position: relative; z-index: 7; padding: 0 12px max(12px, env(safe-area-inset-bottom));
  width: 100%; max-width: 780px; align-self: center;
}
.cvn-box { position: relative; padding: 15px 15px 12px; box-shadow: 0 10px 26px rgba(0,0,0,0.24); }
.cvn-box.clickable { cursor: pointer; }
.cvn-speaker {
  position: absolute; top: -14px; left: 16px; padding: 2px 13px; border-radius: 999px;
  border: 2.5px solid; font-weight: 800; font-size: 12px;
}
.cvn-text { font-weight: 600; line-height: 1.48; min-height: 46px; margin-top: 2px; word-break: keep-all; overflow-wrap: break-word; }
.cvn-next-arrow { text-align: right; font-size: 11px; font-weight: 800; margin-top: 4px; opacity: .9; }
.cvn-page-badge {
  background: rgba(0,0,0,0.12); padding: 1px 6px; border-radius: 99px; font-size: 10px;
}

/* Title Screen Layouts & Particles */
.cvn-particles { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 5; }
@keyframes cvnFall {
  0%   { transform: translateY(-24px) translateX(0) rotate(0deg); opacity: 0; }
  15%  { opacity: 0.9; }
  85%  { opacity: 0.85; }
  100% { transform: translateY(660px) translateX(28px) rotate(240deg); opacity: 0; }
}
.cvn-ptc { position: absolute; top: -10px; animation: cvnFall linear infinite; }
.cvn-title-overlay {
  position: absolute; inset: 0; z-index: 8; display: flex; padding: 16px;
  align-items: center; justify-content: center;
}
.cvn-title-overlay.layout-left_col   { justify-content: flex-start; }
.cvn-title-overlay.layout-right_col  { justify-content: flex-end; }
.cvn-title-overlay.layout-bottom_bar { align-items: flex-end; }
.cvn-title-card {
  width: 100%; max-width: 340px; padding: 20px 18px;
  text-align: center; box-shadow: 0 16px 40px rgba(0,0,0,0.32); backdrop-filter: blur(9px);
}
.layout-bottom_bar .cvn-title-card { max-width: 96%; padding: 14px 16px; }
.cvn-subtitle { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; }
.cvn-game-title { font-size: 20px; font-weight: 900; margin: 5px 0 3px; line-height: 1.25; }
.cvn-author { font-size: 11.5px; opacity: .78; margin-bottom: 12px; }
.cvn-title-btns { display: flex; flex-direction: column; gap: 7px; }
.cvn-title-btns.horiz { flex-direction: row; flex-wrap: wrap; justify-content: center; }
.cvn-primary-btn {
  min-height: 42px; border: none; border-radius: 11px; color: #fff; font-weight: 800;
  font-size: 13.5px; cursor: pointer; padding: 9px 15px;
}
.cvn-sec-btn {
  min-height: 36px; border: 2px solid; border-radius: 10px; font-weight: 700;
  font-size: 12.5px; cursor: pointer; padding: 6px 12px;
}
.cvn-wm { margin-top: 9px; font-size: 10px; opacity: .68; font-weight: 700; }
.cvn-ending-banner {
  display: inline-block; color: #fff; font-weight: 800; font-size: 11.5px;
  padding: 4px 12px; border-radius: 999px; margin-bottom: 7px;
}
.cvn-ending-title { font-size: 15.5px; font-weight: 900; margin-bottom: 5px; }
.cvn-end-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }

/* Full-Screen Otome EXTRA / Omake Album & Music Room */
.cvn-omake-full {
  position: absolute; inset: 0; z-index: 25;
  background: linear-gradient(155deg, rgba(24,18,34,0.96) 0%, rgba(44,24,46,0.96) 100%);
  color: #fdf4ff; display: flex; flex-direction: column; backdrop-filter: blur(12px);
}
.omk-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 12px; border-bottom: 1px solid rgba(255,255,255,0.14);
}
.omk-tab {
  background: rgba(255,255,255,0.08); color: #e9d5ff; border: 1px solid rgba(255,255,255,0.15);
  padding: 5px 9px; border-radius: 999px; font-size: 11px; font-weight: 800; cursor: pointer;
  white-space: nowrap; word-break: keep-all;
}
.omk-tab.active { background: linear-gradient(135deg, #ec4899, #8b5cf6); color: #fff; border-color: transparent; }
.omk-close {
  background: rgba(255,255,255,0.12); color: #fff; border: none; width: 28px; height: 28px;
  border-radius: 99px; font-weight: 900; cursor: pointer;
}
.omk-body { flex: 1; overflow-y: auto; padding: 11px 12px; }
.omk-subbar {
  display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap;
}
.omk-chip {
  background: rgba(255,255,255,0.08); color: #f5d0fe; border: 1px solid rgba(255,255,255,0.16);
  padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; cursor: pointer;
}
.omk-chip.active { background: #fdf2f8; color: #831843; border-color: #f9a8d4; }
.omk-progress { font-size: 11px; font-weight: 800; color: #fbcfe8; }
.omk-cg-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.omk-cg-card {
  background: rgba(255,255,255,0.07); border: 1.5px solid rgba(255,255,255,0.16);
  border-radius: 12px; overflow: hidden; transition: transform .15s, border-color .15s;
}
.omk-cg-card.unlocked { cursor: pointer; border-color: rgba(244,114,182,0.55); }
.omk-cg-card.unlocked:hover { transform: translateY(-2px); border-color: #f472b6; }
.omk-cg-thumb { aspect-ratio: 16 / 9; width: 100%; background: #0f172a; overflow: hidden; }
.omk-cg-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.omk-cg-lock {
  width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: repeating-linear-gradient(45deg, #1e1b2e, #1e1b2e 8px, #27223a 8px, #27223a 16px);
  color: #a78bfa; gap: 3px;
}
.omk-cg-lock small { font-size: 9px; letter-spacing: .08em; opacity: .75; }
.omk-cg-caption { padding: 6px 8px; font-size: 11px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.omk-bgm-list { display: flex; flex-direction: column; gap: 8px; }
.omk-bgm-row {
  display: flex; justify-content: space-between; align-items: center; gap: 8px;
  background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14);
  padding: 10px 12px; border-radius: 12px;
}
.omk-bgm-row.playing { border-color: #f472b6; background: rgba(236,72,153,0.18); }
@keyframes omkSpin { to { transform: rotate(360deg); } }
.omk-disc { font-size: 22px; }
.omk-disc.spin { animation: omkSpin 3s linear infinite; }
.omk-play-btn {
  background: #ec4899; color: #fff; border: none; border-radius: 8px;
  padding: 6px 11px; font-size: 11.5px; font-weight: 800; cursor: pointer; white-space: nowrap;
}
.omk-bonus-lock {
  padding: 10px; border-radius: 10px; background: rgba(255,255,255,0.06);
  border: 1px dashed rgba(255,255,255,0.25); font-size: 11.5px; text-align: center; color: #e9d5ff;
}

/* Bag & Standard Modals */
.cvn-modal-bg {
  position: absolute; inset: 0; z-index: 22; background: rgba(15,23,42,0.76);
  display: flex; align-items: center; justify-content: center; padding: 14px;
}
.cvn-modal {
  background: #ffffff; color: #1e293b; width: 100%; max-width: 380px; max-height: 84%;
  overflow: auto; border-radius: 16px; padding: 15px; display: flex; flex-direction: column; gap: 10px;
}
.cvn-modal-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; }
.cvn-modal-head button { background: none; border: none; font-size: 16px; cursor: pointer; font-weight: 800; }
.cvn-bag-card {
  display: flex; gap: 10px; align-items: center; padding: 10px;
  border: 1.5px solid #f1e4e8; border-radius: 12px; background: #fffafa;
}
.cvn-bag-ico { width: 46px; height: 46px; object-fit: contain; flex-shrink: 0; border-radius: 10px; background: #fff; padding: 3px; border: 1px solid #fce7f3; }
.cvn-qty-pill { background: #fce7f3; color: #9d174d; font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 99px; }
.cvn-slot-row {
  display: flex; justify-content: space-between; align-items: center; padding: 9px 10px;
  border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc;
}
.cvn-mini-btn {
  background: #334155; color: #fff; border: none; border-radius: 7px; padding: 5px 9px; font-size: 11px; font-weight: 700; cursor: pointer;
}
.cvn-log-list { display: flex; flex-direction: column; gap: 7px; font-size: 12px; max-height: 260px; overflow: auto; }
.cvn-log-item { padding: 7px 9px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; }
`;

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
