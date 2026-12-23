/**
 * CozyVN Studio v1.1 — Universal Responsive VN & Dating-Sim Runtime Player
 * Supports:
 *   - PC (16:9) & Smartphone Portrait (9:16)
 *   - Event CG Full-Screen Cutscenes + Unlockable Title 'CG Gallery' Album & Lightbox!
 *   - Full Custom UI Skin Engine (colors, opacity, radius, border, font family/size, custom frame PNG & title logo PNG!)
 *   - 4-Language Player Controls (KO / JA / EN / ES)
 */

const RT_LABELS = {
  ko: { start: "▶ 게임 시작", load: "📂 불러오기", endings: "🏆 엔딩 도감", cgs: "🖼️ CG 갤러리", again: "↺ 다른 루트 플레이", tap: "▼ 탭 / 클릭" },
  ja: { start: "▶ はじめから", load: "📂 つづきから", endings: "🏆 EDリスト", cgs: "🖼️ CGギャラリー", again: "↺ 別ルートを遊ぶ", tap: "▼ タップ / クリック" },
  es: { start: "▶ Iniciar", load: "📂 Cargar", endings: "🏆 Finales", cgs: "🖼️ Galería CG", again: "↺ Otra Ruta", tap: "▼ Tocar / Clic" },
  en: { start: "▶ Start Story", load: "📂 Load Save", endings: "🏆 Endings", cgs: "🖼️ CG Gallery", again: "↺ Play Another Route", tap: "▼ Tap / Click" },
};

function hexToRgba(hex, alphaPct = 95) {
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

export function resolveEnding(project, stateVars) {
  const endings = project.endings || [];
  const capped = project.proUnlocked ? endings : endings.slice(0, 3);
  for (const end of capped) {
    const conds = end.conditions || [];
    if (conds.every((c) => evaluateCondition(c, stateVars))) {
      return end;
    }
  }
  return capped[capped.length - 1] || null;
}

export class CozyVNRuntime {
  constructor(containerEl, project, { themes, assetResolver, onStateChange, showWatermark = true } = {}) {
    this.root = containerEl;
    this.project = project;
    this.themes = themes;
    this.resolveAsset = assetResolver || ((p) => p);
    this.onStateChange = onStateChange || (() => {});
    this.showWatermark = showWatermark && !project.proUnlocked;

    this.autoTimer = null;
    this.autoMode = false;
    this.skipMode = false;
    this.modalMode = null; // null | "save" | "load" | "backlog" | "gallery" | "cgs"
    this.zoomedCgUrl = "";
    this.tempEvent = null;

    this.resetToTitle();
  }

  get saveKeyPrefix() { return `cozyvn_save_${this.project.id || "game"}_`; }
  get galleryKey() { return `cozyvn_endings_${this.project.id || "game"}`; }
  get cgKey() { return `cozyvn_cgs_${this.project.id || "game"}`; }
  get readKey() { return `cozyvn_read_${this.project.id || "game"}`; }

  updateProject(project, keepCurrentNode = false) {
    const prevNode = this.state?.nodeId;
    this.project = project;
    this.showWatermark = !project.proUnlocked;
    if (keepCurrentNode && prevNode && (project.nodes || []).some((n) => n.id === prevNode)) {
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

  resetToTitle() {
    this.stopAuto();
    this.modalMode = null;
    this.zoomedCgUrl = "";
    this.tempEvent = null;
    this.state = {
      screen: "title",
      nodeId: this.project.entryNode,
      day: Number(this.project.calendar?.startDay || 1),
      vars: this.initFreshVars(),
      backlog: [],
      ending: null,
    };
    this.notify();
    this.render();
  }

  startFromNode(nodeId) {
    this.stopAuto();
    this.modalMode = null;
    this.zoomedCgUrl = "";
    this.tempEvent = null;
    this.state = {
      screen: "play",
      nodeId: nodeId || this.project.entryNode,
      day: Number(this.project.calendar?.startDay || 1),
      vars: this.initFreshVars(),
      backlog: [],
      ending: null,
    };
    this.stepIntoCurrentNode();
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
  getNode(id) { return (this.project.nodes || []).find((n) => n.id === id) || null; }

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

  allCgsList() {
    return [...(this.project.customCgs || []), ...(this.project._starterCgs || [])];
  }

  stepIntoCurrentNode() {
    const node = this.getNode(this.state.nodeId);
    if (!node || node.type === "ending_check") {
      this.triggerEndingCheck();
      return;
    }
    if (node.type === "schedule_day") {
      const maxD = Number(this.project.calendar?.maxDays || 7);
      if (this.state.day > maxD) {
        this.state.nodeId = node.afterMaxDaysNext;
        this.stepIntoCurrentNode();
        return;
      }
    }
    if (node.cgId) this.markUnlocked(this.cgKey, node.cgId);
    if (node.text) {
      const last = this.state.backlog[this.state.backlog.length - 1];
      if (!last || last.nodeId !== node.id || last.day !== this.state.day) {
        this.state.backlog.push({ nodeId: node.id, day: this.state.day, speaker: node.speaker || "", text: node.text });
      }
      this.markUnlocked(this.readKey, node.id);
    }
    this.notify();
    this.render();
    this.scheduleAutoIfActive();
  }

  triggerEndingCheck() {
    this.stopAuto();
    const end = resolveEnding(this.project, this.state.vars);
    this.state.screen = "ending";
    this.state.ending = end;
    if (end?.id) this.markUnlocked(this.galleryKey, end.id);
    if (end?.cgId) this.markUnlocked(this.cgKey, end.cgId);
    this.notify();
    this.render();
  }

  advanceDialogue() {
    if (this.tempEvent) {
      const nextTarget = this.tempEvent.returnNodeId;
      this.tempEvent = null;
      this.state.nodeId = nextTarget;
      this.stepIntoCurrentNode();
      return;
    }
    const node = this.getNode(this.state.nodeId);
    if (!node || node.type !== "dialogue") return;
    if (!node.next) {
      this.triggerEndingCheck();
      return;
    }
    this.state.nodeId = node.next;
    this.stepIntoCurrentNode();
  }

  pickChoice(choiceIdx) {
    this.stopAuto();
    const node = this.getNode(this.state.nodeId);
    const ch = (node?.choices || [])[choiceIdx];
    if (!ch) return;
    applyEffects(ch.effects, this.state.vars, this.project.variables);
    this.state.backlog.push({ nodeId: node.id + "_c", day: this.state.day, speaker: "▶", text: ch.text });
    this.state.nodeId = ch.next;
    this.stepIntoCurrentNode();
  }

  pickScheduleAction(actIdx) {
    this.stopAuto();
    const node = this.getNode(this.state.nodeId);
    const act = (node?.actions || [])[actIdx];
    if (!act) return;
    applyEffects(act.effects, this.state.vars, this.project.variables);
    const completedDay = this.state.day;
    this.state.day += 1;
    this.state.backlog.push({
      nodeId: `${node.id}_d${completedDay}`,
      day: completedDay,
      speaker: `📅 Day ${completedDay}`,
      text: `${act.text} — ${act.eventText || ""}`,
    });
    this.tempEvent = {
      bg: act.eventBg || node.bg,
      charId: node.charId || "mochi",
      pose: act.eventPose || "happy_wave",
      speaker: `${this.project.calendar?.labelPrefix || "Day"} ${completedDay}`,
      text: act.eventText || "Schedule complete!",
      returnNodeId: node.id,
    };
    this.notify();
    this.render();
  }

  scheduleAutoIfActive() {
    if (this.autoTimer) clearTimeout(this.autoTimer);
    const node = this.getNode(this.state.nodeId);
    const canAdvance = this.state.screen === "play" && (this.tempEvent || node?.type === "dialogue");
    if (!canAdvance) {
      this.stopAuto();
      return;
    }
    const isRead = node && this.getUnlockedSet(this.readKey).includes(node.id);
    if (this.skipMode && isRead) {
      this.autoTimer = setTimeout(() => this.advanceDialogue(), 140);
    } else if (this.autoMode) {
      this.autoTimer = setTimeout(() => this.advanceDialogue(), 1900);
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
    const allChars = [...(this.project.customCharacters || []), ...(this.project._starterChars || [])];
    const ch = allChars.find((c) => c.id === charId) || allChars[0];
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
    const boxBg = hexToRgba(ui.boxHex || base.boxHex || "#fff5f9", ui.boxAlpha ?? 95);
    const frameSkin = ui.customFrameImage
      ? `background-image:url('${this.resolveAsset(ui.customFrameImage)}');background-size:100% 100%;`
      : "";
    const boxStyle =
      `background-color:${boxBg};border:${Number(ui.borderWidth ?? 3)}px solid ${ui.boxBorder};` +
      `border-radius:${Number(ui.borderRadius ?? 18)}px;color:${ui.textColor};` +
      `font-family:${fontStack(ui.fontFamily)};${frameSkin}`;
    return { ui, boxStyle, fontCss: `font-family:${fontStack(ui.fontFamily)};` };
  }

  render() {
    const { ui, boxStyle, fontCss } = this.effectiveUiStyle();
    const lbl = RT_LABELS[this.project.lang] || RT_LABELS.en;
    const s = this.state;

    let bgUrl = "";
    let cgUrl = "";
    let charUrl = "";
    let propUrl = "";

    if (s.screen === "title") {
      const first = this.getNode(this.project.entryNode) || this.project.nodes?.[0];
      bgUrl = this.lookupBgPath(first?.bg || "bg_cafe");
      charUrl = this.lookupCharPath("mochi", "happy_wave");
    } else if (s.screen === "ending" && s.ending) {
      cgUrl = this.lookupCgPath(s.ending.cgId);
      bgUrl = cgUrl || this.lookupBgPath(s.ending.bg || "bg_starlight");
      if (!cgUrl) charUrl = this.lookupCharPath(s.ending.charId || "mochi", s.ending.pose || "wink_letter");
    } else if (this.tempEvent) {
      bgUrl = this.lookupBgPath(this.tempEvent.bg);
      charUrl = this.lookupCharPath(this.tempEvent.charId, this.tempEvent.pose);
    } else {
      const node = this.getNode(s.nodeId);
      cgUrl = this.lookupCgPath(node?.cgId);
      bgUrl = cgUrl || this.lookupBgPath(node?.bg || "bg_cafe");
      if (!cgUrl) {
        if (node?.charId && node.charId !== "none") {
          charUrl = this.lookupCharPath(node.charId, node.pose || "neutral");
        }
        propUrl = this.lookupPropPath(node?.propId);
      }
    }

    const hudVars = (this.project.variables || []).filter((v) => v.showInHud);
    const cal = this.project.calendar;
    const unlockedEnds = this.getUnlockedSet(this.galleryKey);
    const allCgs = this.allCgsList();
    const unlockedCgs = this.getUnlockedSet(this.cgKey).filter((id) => allCgs.some((c) => c.id === id));

    let inner = "";
    if (s.screen === "title") {
      const logoImg = ui.customLogoImage
        ? `<img src="${this.resolveAsset(ui.customLogoImage)}" alt="Logo" style="max-width:220px;max-height:82px;object-fit:contain;margin:0 auto 8px;display:block;" />`
        : `<h1 class="cvn-game-title">${escapeHtml(this.project.title || "Untitled Cozy VN")}</h1>`;
      inner = `
        <div class="cvn-title-overlay" style="${fontCss}">
          <div class="cvn-title-card" style="${boxStyle}">
            <div class="cvn-subtitle" style="color:${ui.accent}">${escapeHtml(this.project.subtitle || "Visual Novel & Dating Sim")}</div>
            ${logoImg}
            <div class="cvn-author">by ${escapeHtml(this.project.author || "Creator")}</div>
            <div class="cvn-title-btns">
              <button class="cvn-primary-btn" style="background:${ui.accent}" data-act="start">${lbl.start}</button>
              <button class="cvn-sec-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor}" data-act="open-load">${lbl.load}</button>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                <button class="cvn-sec-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor};font-size:12px;" data-act="open-cgs">${lbl.cgs} (${unlockedCgs.length}/${allCgs.length})</button>
                <button class="cvn-sec-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor};font-size:12px;" data-act="open-gallery">${lbl.endings} (${unlockedEnds.length}/${(this.project.endings || []).length})</button>
              </div>
            </div>
            ${this.showWatermark ? `<div class="cvn-wm">Made with CozyVN Studio</div>` : ""}
          </div>
        </div>
      `;
    } else if (s.screen === "ending") {
      const end = s.ending || { title: "The End", badge: "✨ Fin", text: "Thank you for playing!" };
      inner = `
        <div class="cvn-dialogue-wrap" style="${fontCss}">
          <div class="cvn-ending-banner" style="background:${ui.accent}">🏆 ${escapeHtml(end.badge || "Ending Unlocked")} ${cgUrl ? "· 🖼️ CG" : ""}</div>
          <div class="cvn-box" style="${boxStyle}">
            <div class="cvn-ending-title">${escapeHtml(end.title)}</div>
            <p class="cvn-text" style="font-size:${Number(ui.fontSize || 15)}px">${escapeHtml(end.text)}</p>
            <div class="cvn-end-actions">
              <button class="cvn-primary-btn" style="background:${ui.accent}" data-act="title">${lbl.again}</button>
              <button class="cvn-sec-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor}" data-act="open-cgs">${lbl.cgs} (${unlockedCgs.length}/${allCgs.length})</button>
            </div>
          </div>
        </div>
      `;
    } else {
      const node = this.getNode(s.nodeId);
      const speaker = this.tempEvent ? this.tempEvent.speaker : node?.speaker || "";
      const text = this.tempEvent ? this.tempEvent.text : node?.text || "";
      const isChoice = !this.tempEvent && node?.type === "choice";
      const isSched = !this.tempEvent && node?.type === "schedule_day";

      let choicesHtml = "";
      if (isChoice) {
        choicesHtml = `<div class="cvn-choices" style="${fontCss}">` + (node.choices || []).map((c, idx) => `
          <button class="cvn-choice-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor};border-radius:${Math.min(16, Number(ui.borderRadius ?? 12))}px" data-choice="${idx}">
            ${escapeHtml(c.text)}
          </button>
        `).join("") + `</div>`;
      } else if (isSched) {
        choicesHtml = `<div class="cvn-choices" style="${fontCss}">` + (node.actions || []).map((a, idx) => `
          <button class="cvn-choice-btn" style="background:${ui.choiceBg};border-color:${ui.choiceBorder};color:${ui.textColor};border-radius:${Math.min(16, Number(ui.borderRadius ?? 12))}px" data-sched="${idx}">
            ${escapeHtml(a.text)}
          </button>
        `).join("") + `</div>`;
      }

      inner = `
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
            <button data-act="open-save">💾 Save</button>
            <button data-act="open-backlog">📜 Log</button>
            <button data-act="open-cgs">🖼️ CG</button>
            <button data-act="toggle-auto" class="${this.autoMode ? "on" : ""}">▶ Auto</button>
            <button data-act="toggle-skip" class="${this.skipMode ? "on" : ""}">⏩ Skip</button>
            <button data-act="title">🏠</button>
          </div>
        </div>

        ${choicesHtml}

        <div class="cvn-dialogue-wrap" style="${fontCss}" data-act="${!isChoice && !isSched ? "advance" : ""}">
          <div class="cvn-box ${!isChoice && !isSched ? "clickable" : ""}" style="${boxStyle}">
            ${speaker ? `<div class="cvn-speaker" style="background:${ui.nameBg};color:${ui.nameText};border-color:${ui.boxBorder}">${escapeHtml(speaker)}</div>` : ""}
            <p class="cvn-text" style="font-size:${Number(ui.fontSize || 15)}px">${escapeHtml(text)}</p>
            ${!isChoice && !isSched ? `<div class="cvn-next-arrow" style="color:${ui.accent}">${lbl.tap}</div>` : ""}
          </div>
        </div>
      `;
    }

    let modalHtml = "";
    if (this.zoomedCgUrl) {
      modalHtml = `
        <div class="cvn-modal-bg" data-act="close-zoom-cg" style="cursor:zoom-out;padding:10px;">
          <img src="${this.zoomedCgUrl}" alt="Event CG Fullscreen" style="max-width:100%;max-height:94%;border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,0.6);" />
        </div>
      `;
    } else if (this.modalMode === "cgs") {
      const un = new Set(unlockedCgs);
      const grid = allCgs.map((cg, idx) => {
        const ok = un.has(cg.id);
        const url = this.resolveAsset(cg.path);
        return `
          <div style="border:1.5px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#f8fafc;cursor:${ok ? "pointer" : "default"}" ${ok ? `data-zoom-cg="${url}"` : ""}>
            ${ok
              ? `<img src="${url}" alt="${escapeHtml(cg.name)}" style="width:100%;height:88px;object-fit:cover;display:block;" />`
              : `<div style="height:88px;display:flex;align-items:center;justify-content:center;background:#1e293b;color:#94a3b8;font-size:20px;">🔒</div>`}
            <div style="padding:6px 8px;font-size:11px;font-weight:700;">#${idx + 1} ${ok ? escapeHtml(cg.name) : "??? (Locked CG)"}</div>
          </div>
        `;
      }).join("") || `<div style="opacity:.7">No Event CGs added yet.</div>`;
      modalHtml = `
        <div class="cvn-modal-bg">
          <div class="cvn-modal">
            <div class="cvn-modal-head"><strong>🖼️ ${lbl.cgs} (${un.size}/${allCgs.length})</strong><button data-act="close-modal">✕</button></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">${grid}</div>
          </div>
        </div>
      `;
    } else if (this.modalMode === "save" || this.modalMode === "load") {
      const slots = [1, 2, 3].map((n) => {
        let info = "Empty Slot";
        try {
          const raw = localStorage.getItem(this.saveKeyPrefix + n);
          if (raw) {
            const p = JSON.parse(raw);
            info = `${p.savedAt} · Day ${p.state.day}`;
          }
        } catch {}
        return `
          <div class="cvn-slot-row">
            <div><strong>Slot ${n}</strong><div style="font-size:11px;opacity:.78">${escapeHtml(info)}</div></div>
            <div style="display:flex;gap:6px">
              ${s.screen === "play" ? `<button class="cvn-mini-btn" data-save="${n}">Save</button>` : ""}
              <button class="cvn-mini-btn" data-load="${n}">Load</button>
            </div>
          </div>
        `;
      }).join("");
      modalHtml = `
        <div class="cvn-modal-bg">
          <div class="cvn-modal">
            <div class="cvn-modal-head"><strong>💾 Save / Load</strong><button data-act="close-modal">✕</button></div>
            ${slots}
          </div>
        </div>
      `;
    } else if (this.modalMode === "backlog") {
      const lines = (s.backlog || []).slice(-30).map((b) =>
        `<div class="cvn-log-item"><b>${escapeHtml(b.speaker || "•")}:</b> ${escapeHtml(b.text)}</div>`
      ).join("") || `<div style="opacity:.7">No dialogue history yet.</div>`;
      modalHtml = `
        <div class="cvn-modal-bg">
          <div class="cvn-modal">
            <div class="cvn-modal-head"><strong>📜 Dialogue Backlog</strong><button data-act="close-modal">✕</button></div>
            <div class="cvn-log-list">${lines}</div>
          </div>
        </div>
      `;
    } else if (this.modalMode === "gallery") {
      const un = new Set(unlockedEnds);
      const cards = (this.project.endings || []).map((e, i) => {
        const ok = un.has(e.id);
        return `
          <div class="cvn-slot-row">
            <div>
              <strong>#${i + 1} ${ok ? escapeHtml(e.title) : "??? (Locked Ending)"}</strong>
              <div style="font-size:11px;opacity:.8">${ok ? escapeHtml(e.badge || "Unlocked!") : "Play another route to unlock!"}</div>
            </div>
            <span>${ok ? "🏆" : "🔒"}</span>
          </div>
        `;
      }).join("");
      modalHtml = `
        <div class="cvn-modal-bg">
          <div class="cvn-modal">
            <div class="cvn-modal-head"><strong>${lbl.endings} (${un.size}/${(this.project.endings || []).length})</strong><button data-act="close-modal">✕</button></div>
            ${cards}
          </div>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="cvn-stage" style="background-image:url('${bgUrl}')">
        <div class="cvn-bg-scrim" style="${cgUrl ? "background:linear-gradient(180deg,rgba(0,0,0,0.02) 0%,rgba(0,0,0,0.22) 100%)" : ""}"></div>
        ${charUrl ? `<img class="cvn-char" src="${charUrl}" alt="Character" />` : ""}
        ${propUrl ? `<img class="cvn-prop" src="${propUrl}" alt="Prop" />` : ""}
        ${inner}
        ${modalHtml}
      </div>
    `;

    this.bindEvents();
  }

  bindEvents() {
    this.root.querySelectorAll("[data-act]").forEach((el) => {
      el.addEventListener("click", (e) => {
        const act = el.getAttribute("data-act");
        if (!act) return;
        e.stopPropagation();
        if (act === "start") this.startFromNode(this.project.entryNode);
        else if (act === "advance") this.advanceDialogue();
        else if (act === "title") this.resetToTitle();
        else if (act === "open-save") { this.stopAuto(); this.modalMode = "save"; this.render(); }
        else if (act === "open-load") { this.stopAuto(); this.modalMode = "load"; this.render(); }
        else if (act === "open-backlog") { this.stopAuto(); this.modalMode = "backlog"; this.render(); }
        else if (act === "open-gallery") { this.stopAuto(); this.modalMode = "gallery"; this.render(); }
        else if (act === "open-cgs") { this.stopAuto(); this.modalMode = "cgs"; this.render(); }
        else if (act === "close-modal") { this.modalMode = null; this.render(); }
        else if (act === "close-zoom-cg") { this.zoomedCgUrl = ""; this.render(); }
        else if (act === "toggle-auto") { this.autoMode = !this.autoMode; this.skipMode = false; this.render(); this.scheduleAutoIfActive(); }
        else if (act === "toggle-skip") { this.skipMode = !this.skipMode; this.autoMode = false; this.render(); this.scheduleAutoIfActive(); }
      });
    });
    this.root.querySelectorAll("[data-zoom-cg]").forEach((el) => {
      el.addEventListener("click", () => {
        this.zoomedCgUrl = el.getAttribute("data-zoom-cg");
        this.render();
      });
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
  background: linear-gradient(180deg, rgba(0,0,0,0.14) 0%, rgba(0,0,0,0.04) 50%, rgba(0,0,0,0.28) 100%);
  pointer-events: none;
}
.cvn-char {
  position: absolute; left: 50%; bottom: 18%; transform: translateX(-50%);
  max-height: 70%; max-width: 86%; object-fit: contain; pointer-events: none;
  filter: drop-shadow(0 8px 18px rgba(0,0,0,0.22));
}
.cvn-prop {
  position: absolute; right: 5%; bottom: 30%; max-height: 26%; max-width: 28%;
  object-fit: contain; pointer-events: none; filter: drop-shadow(0 6px 14px rgba(0,0,0,0.2));
}
.cvn-top-stack {
  position: absolute; top: max(8px, env(safe-area-inset-top)); left: 10px; right: 10px;
  z-index: 6; display: flex; flex-direction: column; gap: 5px; pointer-events: none;
}
.cvn-hud {
  pointer-events: auto; border-radius: 12px; padding: 7px 11px; display: flex; flex-wrap: wrap;
  align-items: center; gap: 6px 12px; font-size: 11.5px; backdrop-filter: blur(8px);
}
.cvn-cal-pill { color: #fff; font-weight: 800; padding: 2px 9px; border-radius: 999px; font-size: 11px; }
.cvn-meter { display: flex; align-items: center; gap: 6px; }
.cvn-bar { width: 54px; height: 7px; background: rgba(255,255,255,0.26); border-radius: 99px; overflow: hidden; }
.cvn-bar > div { height: 100%; border-radius: 99px; transition: width .25s ease; }
.cvn-stat-chip { background: rgba(255,255,255,0.16); padding: 2px 8px; border-radius: 999px; font-weight: 700; }
.cvn-qol-bar { pointer-events: auto; align-self: flex-end; display: flex; gap: 4px; flex-wrap: wrap; }
.cvn-qol-bar button {
  background: rgba(15,23,42,0.75); color: #fff; border: 1px solid rgba(255,255,255,0.25);
  border-radius: 7px; padding: 4px 7px; font-size: 10.5px; font-weight: 700; cursor: pointer;
}
.cvn-qol-bar button.on { background: #e11d48; border-color: #fda4af; }
.cvn-choices {
  position: relative; z-index: 7; display: flex; flex-direction: column; gap: 8px;
  padding: 0 14px; margin-bottom: 10px; max-width: 560px; width: 100%; align-self: center;
}
.cvn-choice-btn {
  min-height: 44px; padding: 10px 14px; border: 2px solid;
  font-size: 13.5px; font-weight: 700; cursor: pointer; text-align: left;
  box-shadow: 0 6px 16px rgba(0,0,0,0.16); transition: transform .1s;
}
.cvn-choice-btn:active { transform: scale(0.985); }
.cvn-dialogue-wrap {
  position: relative; z-index: 7; padding: 0 12px max(12px, env(safe-area-inset-bottom));
  width: 100%; max-width: 780px; align-self: center;
}
.cvn-box {
  position: relative; padding: 16px 16px 14px; box-shadow: 0 10px 26px rgba(0,0,0,0.22);
}
.cvn-box.clickable { cursor: pointer; }
.cvn-speaker {
  position: absolute; top: -15px; left: 16px; padding: 2px 13px; border-radius: 999px;
  border: 2.5px solid; font-weight: 800; font-size: 12.5px;
}
.cvn-text { font-weight: 600; line-height: 1.48; min-height: 42px; margin-top: 2px; }
.cvn-next-arrow { text-align: right; font-size: 11px; font-weight: 800; margin-top: 4px; opacity: .88; }
.cvn-title-overlay {
  position: absolute; inset: 0; z-index: 8; display: flex; align-items: center; justify-content: center; padding: 18px;
}
.cvn-title-card {
  width: 100%; max-width: 390px; padding: 22px 20px;
  text-align: center; box-shadow: 0 16px 40px rgba(0,0,0,0.28); backdrop-filter: blur(8px);
}
.cvn-subtitle { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; }
.cvn-game-title { font-size: 21px; font-weight: 900; margin: 6px 0 4px; line-height: 1.25; }
.cvn-author { font-size: 12px; opacity: .78; margin-bottom: 14px; }
.cvn-title-btns { display: flex; flex-direction: column; gap: 8px; }
.cvn-primary-btn {
  min-height: 44px; border: none; border-radius: 11px; color: #fff; font-weight: 800;
  font-size: 14px; cursor: pointer; padding: 10px 16px;
}
.cvn-sec-btn {
  min-height: 38px; border: 2px solid; border-radius: 11px; font-weight: 700;
  font-size: 13px; cursor: pointer; padding: 7px 12px;
}
.cvn-wm { margin-top: 10px; font-size: 10.5px; opacity: .68; font-weight: 700; }
.cvn-ending-banner {
  display: inline-block; color: #fff; font-weight: 800; font-size: 12px;
  padding: 4px 12px; border-radius: 999px; margin-bottom: 8px;
}
.cvn-ending-title { font-size: 16.5px; font-weight: 900; margin-bottom: 6px; }
.cvn-end-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.cvn-modal-bg {
  position: absolute; inset: 0; z-index: 20; background: rgba(15,23,42,0.76);
  display: flex; align-items: center; justify-content: center; padding: 14px;
}
.cvn-modal {
  background: #ffffff; color: #1e293b; width: 100%; max-width: 390px; max-height: 84%;
  overflow: auto; border-radius: 16px; padding: 15px; display: flex; flex-direction: column; gap: 10px;
}
.cvn-modal-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; }
.cvn-modal-head button { background: none; border: none; font-size: 16px; cursor: pointer; font-weight: 800; }
.cvn-slot-row {
  display: flex; justify-content: space-between; align-items: center; padding: 9px 10px;
  border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc;
}
.cvn-mini-btn {
  background: #334155; color: #fff; border: none; border-radius: 7px; padding: 6px 10px; font-size: 12px; font-weight: 700; cursor: pointer;
}
.cvn-log-list { display: flex; flex-direction: column; gap: 8px; font-size: 12.5px; max-height: 260px; overflow: auto; }
.cvn-log-item { padding: 7px 9px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; }
`;

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
