/**
 * CozyVN Studio v1.1 — Main No-Code Visual Editor Application
 * Features:
 *   - 4-Language UI & Localized Starter Templates (🇰🇷 한국어 · 🇯🇵 日本語 · 🇺🇸 English · 🇪🇸 Español)
 *   - Event CG Cutscenes + Auto-Unlocked Title Screen 'CG Gallery'
 *   - Full Custom UI Skin Designer (Colors, Opacity, Corner Radius, Typography, Custom Dialogue Frame PNG & Title Logo PNG)
 */
import { STARTER_ASSETS, UI_THEMES, createStarterTemplates, defaultUiCustomFromTheme, validateProject } from "./schema_and_templates.js";
import { CozyVNRuntime, RUNTIME_CSS } from "./runtime_player.js";
import { exportHtml5PwaZip, exportCapacitorMobileZip, exportRenpyZip, generateRenpyScript } from "./exporters.js";
import { detectInitialLang, t } from "./i18n.js";

const rtStyle = document.createElement("style");
rtStyle.textContent = RUNTIME_CSS;
document.head.appendChild(rtStyle);

const LS_KEY = "cozyvn_studio_active_project_v1_1";
let uiLang = detectInitialLang();
const tr = (k, vars) => t(uiLang, k, vars);

let project = loadInitialProject();
let activeTab = "scenes"; // "scenes" | "flow" | "stats" | "endings" | "ui" | "assets"
let selectedNodeId = project.entryNode || project.nodes?.[0]?.id || "";
let viewportMode = project.defaultViewport || "mobile";

function hydrateStarterRefs(proj) {
  proj._starterBgs = STARTER_ASSETS.backgrounds;
  proj._starterCgs = STARTER_ASSETS.cgs;
  proj._starterChars = STARTER_ASSETS.characters;
  proj._starterProps = STARTER_ASSETS.props;
  proj.customBackgrounds = proj.customBackgrounds || [];
  proj.customCgs = proj.customCgs || [];
  proj.customCharacters = proj.customCharacters || [];
  proj.customProps = proj.customProps || [];
  proj.lang = proj.lang || uiLang;
  if (!proj.uiCustom) proj.uiCustom = defaultUiCustomFromTheme(proj.theme || "sakura_otome");
  return proj;
}

function loadInitialProject() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return hydrateStarterRefs(JSON.parse(raw));
  } catch {}
  const tpls = createStarterTemplates(uiLang);
  return hydrateStarterRefs(JSON.parse(JSON.stringify(tpls.cozy_cafe_romance)));
}

function persistProject(keepPreviewNode = true) {
  try {
    const slim = JSON.parse(JSON.stringify(project));
    delete slim._starterBgs;
    delete slim._starterCgs;
    delete slim._starterChars;
    delete slim._starterProps;
    localStorage.setItem(LS_KEY, JSON.stringify(slim));
  } catch {}
  updateValidationBadge();
  runtime.updateProject(project, keepPreviewNode);
  renderDebugger();
}

const deviceFrame = document.getElementById("device-frame");
const runtime = new CozyVNRuntime(deviceFrame, project, {
  themes: UI_THEMES,
  onStateChange: (st) => renderDebugger(st),
});

function setViewport(mode) {
  viewportMode = mode;
  project.defaultViewport = mode;
  document.getElementById("vp-mobile").classList.toggle("active", mode === "mobile");
  document.getElementById("vp-desktop").classList.toggle("active", mode === "desktop");
  deviceFrame.className = `device-frame ${mode}`;
  document.getElementById("workspace").classList.toggle("desktop-preview", mode === "desktop");
  persistProject(true);
}

function syncStaticChromeLabels() {
  document.getElementById("lang-sel").value = uiLang;
  document.getElementById("lbl-brand-sub").textContent = tr("brandSub");
  document.getElementById("opt-tpl1").textContent = tr("tpl1");
  document.getElementById("opt-tpl2").textContent = tr("tpl2");
  document.getElementById("opt-tpl3").textContent = tr("tpl3");
  document.getElementById("vp-mobile").textContent = tr("vpMobile");
  document.getElementById("vp-desktop").textContent = tr("vpDesktop");
  document.getElementById("opt-th-sakura").textContent = tr("themeSakura");
  document.getElementById("opt-th-cozy").textContent = tr("themeCozy");
  document.getElementById("opt-th-mid").textContent = tr("themeMidnight");
  document.getElementById("btn-save-json").textContent = tr("saveJson");
  document.getElementById("lbl-load-json").textContent = tr("loadJson");
  document.getElementById("btn-open-export").textContent = tr("exportBtn");

  document.getElementById("tab-btn-scenes").textContent = tr("tabScenes");
  document.getElementById("tab-btn-flow").textContent = tr("tabFlow");
  document.getElementById("tab-btn-stats").textContent = tr("tabStats");
  document.getElementById("tab-btn-endings").textContent = tr("tabEndings");
  document.getElementById("tab-btn-ui").textContent = tr("tabUi");
  document.getElementById("tab-btn-assets").textContent = tr("tabAssets");

  document.getElementById("lbl-live-stage").textContent = tr("liveStage");
  document.getElementById("btn-play-start").textContent = tr("fromTitle");
  document.getElementById("btn-play-scene").textContent = tr("testScene");
  document.getElementById("lbl-debugger-title").textContent = tr("debuggerTitle");

  document.getElementById("lbl-exp-title").textContent = tr("expModalTitle");
  document.getElementById("lbl-exp-sub").textContent = tr("expModalSub");
  document.getElementById("lbl-exp-html-t").textContent = tr("expHtmlTitle");
  document.getElementById("lbl-exp-html-d").textContent = tr("expHtmlDesc");
  document.getElementById("lbl-exp-mob-t").textContent = tr("expMobTitle");
  document.getElementById("lbl-exp-mob-d").textContent = tr("expMobDesc");
  document.getElementById("lbl-exp-rpy-t").textContent = tr("expRenpyTitle");
  document.getElementById("lbl-exp-rpy-d").textContent = tr("expRenpyDesc");
}

function updateValidationBadge() {
  const res = validateProject(project);
  const pill = document.getElementById("valid-pill");
  if (res.issues.length === 0) {
    pill.className = "valid-pill ok";
    pill.textContent = tr("validOk", { n: project.nodes.length });
  } else {
    pill.className = "valid-pill warn";
    pill.textContent = tr("validWarn", { n: res.issues.length });
    pill.title = res.issues.map((i) => `[${i.level.toUpperCase()}] ${i.msg}`).join("\n");
  }
}

function allBackgrounds() { return [...(project.customBackgrounds || []), ...STARTER_ASSETS.backgrounds]; }
function allCgs() { return [...(project.customCgs || []), ...STARTER_ASSETS.cgs]; }
function allCharacters() { return [...(project.customCharacters || []), ...STARTER_ASSETS.characters]; }
function allProps() { return [...STARTER_ASSETS.props, ...(project.customProps || [])]; }

function renderAll() {
  syncStaticChromeLabels();
  document.getElementById("theme-sel").value = project.theme || "sakura_otome";
  setViewport(project.defaultViewport || "mobile");
  renderLeftPanel();
  renderCenterInspector();
  updateValidationBadge();
  renderDebugger();
}

function renderLeftPanel() {
  const box = document.getElementById("left-body");
  document.querySelectorAll("#left-tabs button").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === activeTab);
  });

  if (activeTab === "scenes") {
    const addBar = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
        <button class="btn btn-primary" id="add-dlg">${esc(tr("addDlg"))}</button>
        <button class="btn btn-primary" id="add-choice">${esc(tr("addChoice"))}</button>
        <button class="btn" id="add-sched">${esc(tr("addSched"))}</button>
        <button class="btn" id="add-endchk">${esc(tr("addEndChk"))}</button>
      </div>
    `;
    const list = (project.nodes || []).map((n, idx) => `
      <div class="scene-item ${n.id === selectedNodeId ? "active" : ""}" data-select-node="${n.id}">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="scene-badge b-${n.type}">${n.type.replace("_", " ")}${n.cgId ? " · 🖼️ CG" : ""}</span>
          ${project.entryNode === n.id ? `<span style="font-size:10px;font-weight:800;color:#15803d;">★ START</span>` : ""}
        </div>
        <strong style="font-size:12.5px;">${esc(n.title || `Scene ${idx + 1}`)}</strong>
        <span style="font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${esc(n.text || "")}
        </span>
      </div>
    `).join("");
    box.innerHTML = addBar + list;

    box.querySelector("#add-dlg").onclick = () => addScene("dialogue");
    box.querySelector("#add-choice").onclick = () => addScene("choice");
    box.querySelector("#add-sched").onclick = () => addScene("schedule_day");
    box.querySelector("#add-endchk").onclick = () => addScene("ending_check");
    box.querySelectorAll("[data-select-node]").forEach((el) => {
      el.onclick = () => {
        selectedNodeId = el.getAttribute("data-select-node");
        renderLeftPanel();
        renderCenterInspector();
      };
    });
  } else if (activeTab === "flow") {
    box.innerHTML = `<div style="font-size:12px;color:var(--muted);">${esc(tr("flowHeader"))}</div>`;
  } else if (activeTab === "stats") {
    box.innerHTML = `
      <button class="btn btn-primary" id="btn-add-aff">${esc(tr("addAffBtn"))}</button>
      <button class="btn" id="btn-add-stat">${esc(tr("addStatBtn"))}</button>
      <button class="btn" id="btn-add-flag">${esc(tr("addFlagBtn"))}</button>
      <div style="margin-top:8px;display:flex;flex-direction:column;gap:6px;">
        ${project.variables.map((v) => `<div class="scene-item"><strong>${esc(v.label)}</strong><span style="font-size:11px;color:var(--muted)">${v.type} · ${v.initial}</span></div>`).join("")}
      </div>
    `;
    box.querySelector("#btn-add-aff").onclick = () => addVariable("affection");
    box.querySelector("#btn-add-stat").onclick = () => addVariable("stat");
    box.querySelector("#btn-add-flag").onclick = () => addVariable("flag");
  } else if (activeTab === "endings") {
    box.innerHTML = `
      <button class="btn btn-primary" id="btn-add-ending">${esc(tr("addEndingBtn"))}</button>
      <div style="margin-top:6px;display:flex;flex-direction:column;gap:6px;">
        ${project.endings.map((e, i) => `<div class="scene-item"><strong>#${i + 1} ${esc(e.title)}</strong><span style="font-size:11px;color:var(--muted)">${(e.conditions || []).length} cond · ${e.cgId ? "🖼️ CG" : "BG"}</span></div>`).join("")}
      </div>
    `;
    box.querySelector("#btn-add-ending").onclick = () => {
      project.endings.splice(Math.max(0, project.endings.length - 1), 0, {
        id: "end_" + Date.now().toString(36),
        title: "NEW ENDING",
        badge: "✨ Special",
        bg: "bg_starlight",
        cgId: "",
        charId: "mochi",
        pose: "wink_letter",
        speaker: "Mochi",
        text: "Secret ending unlocked!",
        conditions: project.variables[0] ? [{ varId: project.variables[0].id, op: "gte", value: 50 }] : [],
      });
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  } else if (activeTab === "ui") {
    box.innerHTML = `
      <div style="font-size:12px;color:var(--muted);line-height:1.5;">${esc(tr("uiDesc"))}</div>
      <button class="btn" id="btn-reset-ui" style="margin-top:8px;">${esc(tr("uiResetBtn"))}</button>
    `;
    box.querySelector("#btn-reset-ui").onclick = () => {
      project.uiCustom = defaultUiCustomFromTheme(project.theme || "sakura_otome");
      persistProject(true);
      renderCenterInspector();
    };
  } else if (activeTab === "assets") {
    box.innerHTML = `
      <div style="font-size:12px;color:var(--muted);">${esc(tr("assetsDesc"))}</div>
      <a href="https://itch.io/s/246117/cozy-cat-vn-rpg-complete-game-dev-bundle-30-off" target="_blank" rel="noopener" class="btn btn-primary" style="text-decoration:none;text-align:center;margin-top:8px;">🍡 Cozy Cat 16-Pose &amp; UI Bundle (-30%) ↗</a>
      <a href="https://siamnya001gmailcom.itch.io/cozy-rpg-vn-icons-pack" target="_blank" rel="noopener" class="btn" style="text-decoration:none;text-align:center;">🍓 Free 64 Watercolor Icons (CC0) ↗</a>
    `;
  }
}

function addScene(type) {
  const id = "s_" + Date.now().toString(36);
  const lastNode = project.nodes[project.nodes.length - 1];
  const base = {
    id,
    type,
    title: `${project.nodes.length + 1}. ${type}`,
    bg: "bg_cafe",
    cgId: "",
    charId: "mochi",
    pose: "neutral",
    charPos: "center",
    propId: "none",
    speaker: type === "ending_check" ? "" : "Mochi",
    text: type === "ending_check" ? "" : "...",
  };
  if (type === "dialogue") base.next = lastNode?.id || id;
  if (type === "choice") {
    base.choices = [
      { id: "c1", text: "Choice A (♥ +15)", effects: project.variables[0] ? [{ varId: project.variables[0].id, op: "add", value: 15 }] : [], next: lastNode?.id || id },
      { id: "c2", text: "Choice B", effects: [], next: lastNode?.id || id },
    ];
  }
  if (type === "schedule_day") {
    project.calendar.enabled = true;
    base.afterMaxDaysNext = lastNode?.id || id;
    base.actions = [
      { id: "act1", text: "☕ Café Shift (♥ +10)", effects: project.variables[0] ? [{ varId: project.variables[0].id, op: "add", value: 10 }] : [], eventText: "Great shift!", eventBg: "bg_cafe", eventPose: "happy_wave" },
    ];
  }
  project.nodes.push(base);
  selectedNodeId = id;
  persistProject(true);
  renderLeftPanel();
  renderCenterInspector();
}

function addVariable(type) {
  const id = `${type}_${Date.now().toString(36)}`;
  project.variables.push(
    type === "flag"
      ? { id, label: "New Flag 🚩", type: "flag", initial: false, showInHud: true }
      : { id, label: type === "affection" ? "New ♥" : "New Stat ✨", type, initial: 10, min: 0, max: 100, showInHud: true, color: type === "affection" ? "#ec4899" : "#f59e0b" }
  );
  persistProject(true);
  renderLeftPanel();
  renderCenterInspector();
}

function renderCenterInspector() {
  const col = document.getElementById("center-col");
  const valRes = validateProject(project);
  const valBanner = valRes.issues.length
    ? `<div class="card" style="border-color:#f59e0b;background:#fffbeb;">
        <strong style="font-size:12.5px;color:#b45309;">⚠ (${valRes.issues.length}):</strong>
        <ul style="margin:6px 0 0 18px;font-size:12px;color:#92400e;">
          ${valRes.issues.map((i) => `<li>${esc(i.msg)}</li>`).join("")}
        </ul>
      </div>`
    : "";

  const metaCard = `
    <div class="card">
      <h2>
        <span>${esc(tr("metaHeader"))}</span>
        <span style="font-size:11.5px;color:var(--muted);font-weight:600;">${esc(tr("autoSaved"))}</span>
      </h2>
      <div class="form-grid">
        <div class="field"><label>${esc(tr("gameTitle"))}</label><input id="inp-proj-title" value="${esc(project.title)}" /></div>
        <div class="field"><label>${esc(tr("authorName"))}</label><input id="inp-proj-author" value="${esc(project.author || "")}" /></div>
      </div>
    </div>
  `;

  if (activeTab === "scenes") {
    const node = project.nodes.find((n) => n.id === selectedNodeId) || project.nodes[0];
    if (!node) { col.innerHTML = metaCard; bindMetaInputs(); return; }
    selectedNodeId = node.id;

    const bgOpts = allBackgrounds().map((b) => `<option value="${b.id}" ${node.bg === b.id ? "selected" : ""}>${esc(b.name)}</option>`).join("");
    const cgOpts = `<option value="" ${!node.cgId ? "selected" : ""}>${esc(tr("noCg"))}</option>` +
      allCgs().map((c) => `<option value="${c.id}" ${node.cgId === c.id ? "selected" : ""}>🖼️ ${esc(c.name)}</option>`).join("");
    const charList = allCharacters();
    const charOpts = `<option value="none" ${node.charId === "none" ? "selected" : ""}>(None)</option>` +
      charList.map((c) => `<option value="${c.id}" ${node.charId === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("");
    const activeChar = charList.find((c) => c.id === node.charId) || charList[0];
    const poseOpts = Object.entries(activeChar?.poses || {}).map(([k, v]) => `<option value="${k}" ${node.pose === k ? "selected" : ""}>${esc(v.label)}</option>`).join("");
    const propOpts = allProps().map((p) => `<option value="${p.id}" ${node.propId === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("");

    let typeSpecificHtml = "";
    if (node.type === "dialogue") {
      typeSpecificHtml = `
        <div class="field">
          <label>${esc(tr("nextScene"))}</label>
          <select id="nd-next">${project.nodes.map((n) => `<option value="${n.id}" ${node.next === n.id ? "selected" : ""}>${esc(n.title)}</option>`).join("")}</select>
        </div>
      `;
    } else if (node.type === "choice") {
      typeSpecificHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0;">
          <strong style="font-size:13px;">${esc(tr("choicesHeader"))}</strong>
          <button class="btn btn-primary" id="btn-add-opt">${esc(tr("addOption"))}</button>
        </div>
        ${(node.choices || []).map((ch, idx) => renderChoiceEditor(ch, idx)).join("")}
      `;
    } else if (node.type === "schedule_day") {
      typeSpecificHtml = `
        <div class="field">
          <label>${esc(tr("schedJumpLabel", { max: project.calendar?.maxDays || 7 }))}</label>
          <select id="nd-after-max">${project.nodes.map((n) => `<option value="${n.id}" ${node.afterMaxDaysNext === n.id ? "selected" : ""}>${esc(n.title)}</option>`).join("")}</select>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0;">
          <strong style="font-size:13px;">${esc(tr("schedHeader"))}</strong>
          <button class="btn btn-primary" id="btn-add-sched-act">${esc(tr("addDailyAct"))}</button>
        </div>
        ${(node.actions || []).map((act, idx) => renderScheduleActionEditor(act, idx)).join("")}
      `;
    }

    col.innerHTML = valBanner + metaCard + `
      <div class="card">
        <h2>
          <span>${esc(tr("editingScene"))} ${esc(node.title)}</span>
          <div style="display:flex;gap:6px;">
            <button class="btn" id="btn-set-entry" ${project.entryNode === node.id ? "disabled" : ""}>${esc(tr("setStart"))}</button>
            ${project.nodes.length > 1 ? `<button class="btn btn-danger" id="btn-del-node">${esc(tr("deleteBtn"))}</button>` : ""}
          </div>
        </h2>

        <div class="form-grid">
          <div class="field"><label>${esc(tr("sceneLabel"))}</label><input id="nd-title" value="${esc(node.title)}" /></div>
          <div class="field">
            <label>${esc(tr("sceneType"))}</label>
            <select id="nd-type">
              <option value="dialogue" ${node.type === "dialogue" ? "selected" : ""}>${esc(tr("typeDlg"))}</option>
              <option value="choice" ${node.type === "choice" ? "selected" : ""}>${esc(tr("typeChoice"))}</option>
              <option value="schedule_day" ${node.type === "schedule_day" ? "selected" : ""}>${esc(tr("typeSched"))}</option>
              <option value="ending_check" ${node.type === "ending_check" ? "selected" : ""}>${esc(tr("typeEndChk"))}</option>
            </select>
          </div>
        </div>

        ${node.type !== "ending_check" ? `
          <div class="field" style="background:#fdf4ff;padding:8px 10px;border-radius:10px;border:1.5px solid #e9d5ff;">
            <label style="color:#6b21a8;">${esc(tr("eventCg"))}</label>
            <select id="nd-cg">${cgOpts}</select>
          </div>
          <div class="form-grid">
            <div class="field"><label>${esc(tr("bgArt"))}</label><select id="nd-bg">${bgOpts}</select></div>
            <div class="field"><label>${esc(tr("tableProp"))}</label><select id="nd-prop">${propOpts}</select></div>
            <div class="field"><label>${esc(tr("charStage"))}</label><select id="nd-char">${charOpts}</select></div>
            <div class="field"><label>${esc(tr("charPose"))}</label><select id="nd-pose">${poseOpts}</select></div>
          </div>
          <div class="field"><label>${esc(tr("speakerName"))}</label><input id="nd-speaker" value="${esc(node.speaker || "")}" /></div>
          <div class="field"><label>${esc(tr("dlgText"))}</label><textarea id="nd-text">${esc(node.text || "")}</textarea></div>
        ` : ""}

        ${typeSpecificHtml}
      </div>
    `;

    bindMetaInputs();
    bindSceneEditorEvents(node);
  } else if (activeTab === "flow") {
    col.innerHTML = valBanner + renderSvgFlowchartCard();
    col.querySelectorAll("[data-jump-node]").forEach((el) => {
      el.onclick = () => {
        selectedNodeId = el.getAttribute("data-jump-node");
        activeTab = "scenes";
        renderLeftPanel();
        renderCenterInspector();
        runtime.startFromNode(selectedNodeId);
      };
    });
  } else if (activeTab === "stats") {
    col.innerHTML = valBanner + renderStatsAndCalendarEditor();
    bindStatsEvents();
  } else if (activeTab === "endings") {
    col.innerHTML = valBanner + renderEndingsEditor();
    bindEndingsEvents();
  } else if (activeTab === "ui") {
    col.innerHTML = renderUiDesigner();
    bindUiDesignerEvents();
  } else if (activeTab === "assets") {
    col.innerHTML = renderAssetsManager();
    bindAssetsEvents();
  }
}

function renderEffectControls(effects, prefixAttr) {
  const vars = project.variables || [];
  if (!vars.length) return "";
  const ef = (effects && effects[0]) || { varId: "", op: "add", value: 10 };
  return `
    <div class="form-grid" style="margin-top:6px;">
      <div class="field" style="margin-bottom:0;">
        <label>${esc(tr("effectVar"))}</label>
        <select ${prefixAttr}-var>
          <option value="">${esc(tr("noEffect"))}</option>
          ${vars.map((v) => `<option value="${v.id}" ${ef.varId === v.id ? "selected" : ""}>${esc(v.label)} (${v.type})</option>`).join("")}
        </select>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label>${esc(tr("effectVal"))}</label>
        <input ${prefixAttr}-val value="${ef.varId ? esc(ef.value) : ""}" placeholder="+15 / true" />
      </div>
    </div>
  `;
}

function renderChoiceEditor(ch, idx) {
  return `
    <div class="subcard">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="font-size:12px;">#${idx + 1}</strong>
        <button class="btn btn-danger" style="padding:3px 8px;" data-del-opt="${idx}">✕</button>
      </div>
      <div class="form-grid">
        <div class="field" style="margin-bottom:4px;"><label>${esc(tr("btnText"))}</label><input data-opt-text="${idx}" value="${esc(ch.text)}" /></div>
        <div class="field" style="margin-bottom:4px;">
          <label>${esc(tr("jumpTo"))}</label>
          <select data-opt-next="${idx}">
            ${project.nodes.map((n) => `<option value="${n.id}" ${ch.next === n.id ? "selected" : ""}>${esc(n.title)}</option>`).join("")}
          </select>
        </div>
      </div>
      ${renderEffectControls(ch.effects, `data-opt-ef-${idx}`)}
    </div>
  `;
}

function renderScheduleActionEditor(act, idx) {
  return `
    <div class="subcard">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="font-size:12px;">#${idx + 1}</strong>
        <button class="btn btn-danger" style="padding:3px 8px;" data-del-act="${idx}">✕</button>
      </div>
      <div class="form-grid">
        <div class="field" style="margin-bottom:4px;"><label>${esc(tr("actLabel"))}</label><input data-act-text="${idx}" value="${esc(act.text)}" /></div>
        <div class="field" style="margin-bottom:4px;">
          <label>${esc(tr("actPose"))}</label>
          <select data-act-pose="${idx}">
            ${Object.entries(STARTER_ASSETS.characters[0].poses).map(([k, v]) => `<option value="${k}" ${act.eventPose === k ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="field" style="margin-bottom:4px;"><label>${esc(tr("actResultText"))}</label><input data-act-evtext="${idx}" value="${esc(act.eventText || "")}" /></div>
      ${renderEffectControls(act.effects, `data-act-ef-${idx}`)}
    </div>
  `;
}

function bindMetaInputs() {
  const ti = document.getElementById("inp-proj-title");
  const au = document.getElementById("inp-proj-author");
  if (ti) ti.oninput = () => { project.title = ti.value; persistProject(true); };
  if (au) au.oninput = () => { project.author = au.value; persistProject(true); };
}

function parseSingleEffect(varId, rawVal) {
  if (!varId) return [];
  const def = project.variables.find((v) => v.id === varId);
  if (!def) return [];
  if (def.type === "flag") return [{ varId, op: "set", value: String(rawVal).trim().toLowerCase() !== "false" }];
  return [{ varId, op: "add", value: Number(rawVal) || 0 }];
}

function bindSceneEditorEvents(node) {
  const byId = (id) => document.getElementById(id);
  if (byId("nd-title")) byId("nd-title").oninput = (e) => { node.title = e.target.value; renderLeftPanel(); persistProject(true); };
  if (byId("nd-type")) byId("nd-type").onchange = (e) => {
    node.type = e.target.value;
    if (node.type === "choice" && !node.choices) node.choices = [{ id: "c1", text: "Option 1", effects: [], next: node.id }];
    if (node.type === "schedule_day" && !node.actions) {
      project.calendar.enabled = true;
      node.afterMaxDaysNext = project.nodes[project.nodes.length - 1]?.id || node.id;
      node.actions = [{ id: "a1", text: "Train Today", effects: [], eventText: "Great!", eventBg: node.bg, eventPose: "happy_wave" }];
    }
    persistProject(true);
    renderLeftPanel();
    renderCenterInspector();
  };
  if (byId("nd-cg")) byId("nd-cg").onchange = (e) => { node.cgId = e.target.value; renderLeftPanel(); persistProject(true); };
  if (byId("nd-bg")) byId("nd-bg").onchange = (e) => { node.bg = e.target.value; persistProject(true); };
  if (byId("nd-prop")) byId("nd-prop").onchange = (e) => { node.propId = e.target.value; persistProject(true); };
  if (byId("nd-char")) byId("nd-char").onchange = (e) => { node.charId = e.target.value; persistProject(true); renderCenterInspector(); };
  if (byId("nd-pose")) byId("nd-pose").onchange = (e) => { node.pose = e.target.value; persistProject(true); };
  if (byId("nd-speaker")) byId("nd-speaker").oninput = (e) => { node.speaker = e.target.value; persistProject(true); };
  if (byId("nd-text")) byId("nd-text").oninput = (e) => { node.text = e.target.value; renderLeftPanel(); persistProject(true); };
  if (byId("nd-next")) byId("nd-next").onchange = (e) => { node.next = e.target.value; persistProject(true); };
  if (byId("nd-after-max")) byId("nd-after-max").onchange = (e) => { node.afterMaxDaysNext = e.target.value; persistProject(true); };

  if (byId("btn-set-entry")) byId("btn-set-entry").onclick = () => {
    project.entryNode = node.id;
    persistProject(false);
    renderLeftPanel();
    renderCenterInspector();
  };
  if (byId("btn-del-node")) byId("btn-del-node").onclick = () => {
    project.nodes = project.nodes.filter((n) => n.id !== node.id);
    if (project.entryNode === node.id) project.entryNode = project.nodes[0]?.id || "";
    selectedNodeId = project.nodes[0]?.id || "";
    persistProject(false);
    renderLeftPanel();
    renderCenterInspector();
  };

  if (byId("btn-add-opt")) byId("btn-add-opt").onclick = () => {
    node.choices = node.choices || [];
    node.choices.push({ id: "c_" + Date.now().toString(36), text: "New choice", effects: [], next: project.nodes[project.nodes.length - 1]?.id || node.id });
    persistProject(true);
    renderCenterInspector();
  };
  document.querySelectorAll("[data-del-opt]").forEach((b) => {
    b.onclick = () => { node.choices.splice(Number(b.getAttribute("data-del-opt")), 1); persistProject(true); renderCenterInspector(); };
  });
  document.querySelectorAll("[data-opt-text]").forEach((inp) => {
    inp.oninput = () => { node.choices[Number(inp.getAttribute("data-opt-text"))].text = inp.value; persistProject(true); };
  });
  document.querySelectorAll("[data-opt-next]").forEach((sel) => {
    sel.onchange = () => { node.choices[Number(sel.getAttribute("data-opt-next"))].next = sel.value; persistProject(true); };
  });
  (node.choices || []).forEach((ch, idx) => {
    const vSel = document.querySelector(`[data-opt-ef-${idx}-var]`);
    const vVal = document.querySelector(`[data-opt-ef-${idx}-val]`);
    if (vSel && vVal) {
      const sync = () => { ch.effects = parseSingleEffect(vSel.value, vVal.value || 10); persistProject(true); };
      vSel.onchange = sync;
      vVal.oninput = sync;
    }
  });

  if (byId("btn-add-sched-act")) byId("btn-add-sched-act").onclick = () => {
    node.actions = node.actions || [];
    node.actions.push({ id: "a_" + Date.now().toString(36), text: "🌟 Activity", effects: [], eventText: "Great!", eventBg: node.bg, eventPose: "happy_wave" });
    persistProject(true);
    renderCenterInspector();
  };
  document.querySelectorAll("[data-del-act]").forEach((b) => {
    b.onclick = () => { node.actions.splice(Number(b.getAttribute("data-del-act")), 1); persistProject(true); renderCenterInspector(); };
  });
  document.querySelectorAll("[data-act-text]").forEach((inp) => {
    inp.oninput = () => { node.actions[Number(inp.getAttribute("data-act-text"))].text = inp.value; persistProject(true); };
  });
  document.querySelectorAll("[data-act-evtext]").forEach((inp) => {
    inp.oninput = () => { node.actions[Number(inp.getAttribute("data-act-evtext"))].eventText = inp.value; persistProject(true); };
  });
  document.querySelectorAll("[data-act-pose]").forEach((sel) => {
    sel.onchange = () => { node.actions[Number(sel.getAttribute("data-act-pose"))].eventPose = sel.value; persistProject(true); };
  });
  (node.actions || []).forEach((act, idx) => {
    const vSel = document.querySelector(`[data-act-ef-${idx}-var]`);
    const vVal = document.querySelector(`[data-act-ef-${idx}-val]`);
    if (vSel && vVal) {
      const sync = () => { act.effects = parseSingleEffect(vSel.value, vVal.value || 10); persistProject(true); };
      vSel.onchange = sync;
      vVal.oninput = sync;
    }
  });
}

function renderSvgFlowchartCard() {
  const nodes = project.nodes || [];
  const posMap = new Map();
  nodes.forEach((n, idx) => {
    posMap.set(n.id, { x: 40 + (idx % 2) * 310, y: 36 + Math.floor(idx / 2) * 110, node: n });
  });
  const height = Math.max(280, Math.ceil(nodes.length / 2) * 115 + 70);
  const edges = [];
  for (const n of nodes) {
    const from = posMap.get(n.id);
    if (n.type === "dialogue" && n.next && posMap.has(n.next)) edges.push({ from, to: posMap.get(n.next) });
    if (n.type === "choice") {
      for (const ch of n.choices || []) if (ch.next && posMap.has(ch.next)) edges.push({ from, to: posMap.get(ch.next) });
    }
    if (n.type === "schedule_day" && n.afterMaxDaysNext && posMap.has(n.afterMaxDaysNext)) {
      edges.push({ from, to: posMap.get(n.afterMaxDaysNext) });
    }
  }
  return `
    <div class="card">
      <h2>${esc(tr("flowHeader"))}</h2>
      <div style="overflow:auto;background:#fdfaf6;border:1.5px solid var(--border);border-radius:12px;padding:8px;">
        <svg width="660" height="${height}" viewBox="0 0 660 ${height}" style="display:block;max-width:100%;">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#b08974" />
            </marker>
          </defs>
          ${edges.map((e) => {
            const x1 = e.from.x + 125, y1 = e.from.y + 56, x2 = e.to.x + 125, y2 = e.to.y;
            return `<path d="M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}" stroke="#c29d88" stroke-width="2" fill="none" marker-end="url(#arrow)" />`;
          }).join("")}
          ${[...posMap.values()].map(({ x, y, node }) => `
            <g data-jump-node="${node.id}" style="cursor:pointer;">
              <rect x="${x}" y="${y}" width="250" height="58" rx="12" fill="${node.id === selectedNodeId ? "#fdebf0" : "#ffffff"}" stroke="${node.id === project.entryNode ? "#16a34a" : "#c95d75"}" stroke-width="2" />
              <text x="${x + 12}" y="${y + 22}" font-size="12" font-weight="800" fill="#3b281e">${esc(node.title.slice(0, 28))}</text>
              <text x="${x + 12}" y="${y + 42}" font-size="10.5" fill="#846858">[${node.type}] ${node.cgId ? "🖼️ CG" : ""} ${node.id === project.entryNode ? "★ START" : ""}</text>
            </g>
          `).join("")}
        </svg>
      </div>
    </div>
  `;
}

function renderStatsAndCalendarEditor() {
  const cal = project.calendar || { enabled: false, startDay: 1, maxDays: 7, labelPrefix: "Day" };
  return `
    <div class="card">
      <h2>${esc(tr("calHeader"))}</h2>
      <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;margin-bottom:10px;cursor:pointer;">
        <input type="checkbox" id="cal-enabled" ${cal.enabled ? "checked" : ""} /> ${esc(tr("calShowHud"))}
      </label>
      <div class="form-grid">
        <div class="field"><label>${esc(tr("calPrefix"))}</label><input id="cal-prefix" value="${esc(cal.labelPrefix || "Day")}" /></div>
        <div class="field"><label>${esc(tr("calMaxDays"))}</label><input type="number" id="cal-max" min="1" max="365" value="${Number(cal.maxDays || 7)}" /></div>
      </div>
    </div>

    <div class="card">
      <h2>${esc(tr("varsHeader"))}</h2>
      ${(project.variables || []).map((v, idx) => `
        <div class="subcard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong>${esc(v.label)} <span style="font-size:11px;color:var(--muted);">(${v.type})</span></strong>
            <button class="btn btn-danger" style="padding:3px 8px;" data-del-var="${idx}">🗑</button>
          </div>
          <div class="form-grid">
            <div class="field" style="margin-bottom:4px;"><label>${esc(tr("dispLabel"))}</label><input data-var-label="${idx}" value="${esc(v.label)}" /></div>
            <div class="field" style="margin-bottom:4px;">
              <label>${esc(tr("startVal"))}</label>
              ${v.type === "flag"
                ? `<select data-var-init="${idx}"><option value="false" ${!v.initial ? "selected" : ""}>false</option><option value="true" ${v.initial ? "selected" : ""}>true</option></select>`
                : `<input type="number" data-var-init="${idx}" value="${Number(v.initial ?? 0)}" />`}
            </div>
          </div>
          <label style="font-size:12px;font-weight:700;cursor:pointer;">
            <input type="checkbox" data-var-hud="${idx}" ${v.showInHud ? "checked" : ""} /> ${esc(tr("showInHud"))}
          </label>
        </div>
      `).join("")}
    </div>
  `;
}

function bindStatsEvents() {
  const ce = document.getElementById("cal-enabled");
  const cp = document.getElementById("cal-prefix");
  const cm = document.getElementById("cal-max");
  if (ce) ce.onchange = () => { project.calendar.enabled = ce.checked; persistProject(true); };
  if (cp) cp.oninput = () => { project.calendar.labelPrefix = cp.value; persistProject(true); };
  if (cm) cm.oninput = () => { project.calendar.maxDays = Math.max(1, Number(cm.value) || 7); persistProject(true); };

  document.querySelectorAll("[data-del-var]").forEach((b) => {
    b.onclick = () => { project.variables.splice(Number(b.getAttribute("data-del-var")), 1); persistProject(true); renderLeftPanel(); renderCenterInspector(); };
  });
  document.querySelectorAll("[data-var-label]").forEach((inp) => {
    inp.oninput = () => { project.variables[Number(inp.getAttribute("data-var-label"))].label = inp.value; persistProject(true); renderLeftPanel(); };
  });
  document.querySelectorAll("[data-var-init]").forEach((inp) => {
    inp.onchange = () => {
      const v = project.variables[Number(inp.getAttribute("data-var-init"))];
      v.initial = v.type === "flag" ? inp.value === "true" : Number(inp.value) || 0;
      persistProject(false);
    };
  });
  document.querySelectorAll("[data-var-hud]").forEach((chk) => {
    chk.onchange = () => { project.variables[Number(chk.getAttribute("data-var-hud"))].showInHud = chk.checked; persistProject(true); };
  });
}

function renderEndingsEditor() {
  const bgOptsFor = (sel) => allBackgrounds().map((b) => `<option value="${b.id}" ${sel === b.id ? "selected" : ""}>${esc(b.name)}</option>`).join("");
  const cgOptsFor = (sel) => `<option value="" ${!sel ? "selected" : ""}>${esc(tr("noCg"))}</option>` +
    allCgs().map((c) => `<option value="${c.id}" ${sel === c.id ? "selected" : ""}>🖼️ ${esc(c.name)}</option>`).join("");
  const poseOptsFor = (sel) => Object.entries(STARTER_ASSETS.characters[0].poses).map(([k, v]) => `<option value="${k}" ${sel === k ? "selected" : ""}>${esc(v.label)}</option>`).join("");

  return `
    <div class="card">
      <h2>${esc(tr("endingsHeader"))}</h2>
      ${(project.endings || []).map((end, idx) => `
        <div class="subcard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong>#${idx + 1}: ${esc(end.title)}</strong>
            <div style="display:flex;gap:5px;">
              ${idx > 0 ? `<button class="btn" style="padding:3px 8px;" data-move-end="${idx}:-1">↑</button>` : ""}
              ${idx < project.endings.length - 1 ? `<button class="btn" style="padding:3px 8px;" data-move-end="${idx}:1">↓</button>` : ""}
              ${project.endings.length > 1 ? `<button class="btn btn-danger" style="padding:3px 8px;" data-del-end="${idx}">🗑</button>` : ""}
            </div>
          </div>
          <div class="form-grid">
            <div class="field"><label>${esc(tr("endTitle"))}</label><input data-end-title="${idx}" value="${esc(end.title)}" /></div>
            <div class="field"><label>${esc(tr("endBadge"))}</label><input data-end-badge="${idx}" value="${esc(end.badge || "")}" /></div>
            <div class="field"><label>${esc(tr("endCg"))}</label><select data-end-cg="${idx}">${cgOptsFor(end.cgId)}</select></div>
            <div class="field"><label>${esc(tr("endBg"))}</label><select data-end-bg="${idx}">${bgOptsFor(end.bg)}</select></div>
            <div class="field"><label>${esc(tr("endPose"))}</label><select data-end-pose="${idx}">${poseOptsFor(end.pose)}</select></div>
          </div>
          <div class="field"><label>${esc(tr("endText"))}</label><textarea data-end-text="${idx}">${esc(end.text)}</textarea></div>

          <div style="background:#fff;border:1px solid var(--border);border-radius:9px;padding:9px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:11.5px;">${esc(tr("unlockConds"))}</strong>
              <button class="btn" style="padding:3px 8px;" data-add-cond="${idx}">${esc(tr("addCondBtn"))}</button>
            </div>
            ${(end.conditions || []).map((c, cIdx) => `
              <div style="display:grid;grid-template-columns:1.3fr 0.8fr 0.9fr auto;gap:6px;margin-bottom:5px;align-items:center;">
                <select data-cond-var="${idx}:${cIdx}">
                  ${project.variables.map((v) => `<option value="${v.id}" ${c.varId === v.id ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
                </select>
                <select data-cond-op="${idx}:${cIdx}">
                  <option value="gte" ${c.op === "gte" ? "selected" : ""}>&gt;=</option>
                  <option value="lte" ${c.op === "lte" ? "selected" : ""}>&lt;=</option>
                  <option value="eq" ${c.op === "eq" ? "selected" : ""}>==</option>
                </select>
                <input data-cond-val="${idx}:${cIdx}" value="${esc(c.value)}" />
                <button class="btn btn-danger" style="padding:4px 8px;" data-del-cond="${idx}:${cIdx}">✕</button>
              </div>
            `).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function bindEndingsEvents() {
  document.querySelectorAll("[data-move-end]").forEach((b) => {
    b.onclick = () => {
      const [i, dir] = b.getAttribute("data-move-end").split(":").map(Number);
      const tmp = project.endings[i];
      project.endings[i] = project.endings[i + dir];
      project.endings[i + dir] = tmp;
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  });
  document.querySelectorAll("[data-del-end]").forEach((b) => {
    b.onclick = () => { project.endings.splice(Number(b.getAttribute("data-del-end")), 1); persistProject(true); renderLeftPanel(); renderCenterInspector(); };
  });
  document.querySelectorAll("[data-end-title]").forEach((inp) => {
    inp.oninput = () => { project.endings[Number(inp.getAttribute("data-end-title"))].title = inp.value; persistProject(true); renderLeftPanel(); };
  });
  document.querySelectorAll("[data-end-badge]").forEach((inp) => {
    inp.oninput = () => { project.endings[Number(inp.getAttribute("data-end-badge"))].badge = inp.value; persistProject(true); };
  });
  document.querySelectorAll("[data-end-cg]").forEach((sel) => {
    sel.onchange = () => { project.endings[Number(sel.getAttribute("data-end-cg"))].cgId = sel.value; persistProject(true); renderLeftPanel(); };
  });
  document.querySelectorAll("[data-end-bg]").forEach((sel) => {
    sel.onchange = () => { project.endings[Number(sel.getAttribute("data-end-bg"))].bg = sel.value; persistProject(true); };
  });
  document.querySelectorAll("[data-end-pose]").forEach((sel) => {
    sel.onchange = () => { project.endings[Number(sel.getAttribute("data-end-pose"))].pose = sel.value; persistProject(true); };
  });
  document.querySelectorAll("[data-end-text]").forEach((ta) => {
    ta.oninput = () => { project.endings[Number(ta.getAttribute("data-end-text"))].text = ta.value; persistProject(true); };
  });
  document.querySelectorAll("[data-add-cond]").forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.getAttribute("data-add-cond"));
      const v0 = project.variables[0];
      if (!v0) return;
      project.endings[idx].conditions = project.endings[idx].conditions || [];
      project.endings[idx].conditions.push({ varId: v0.id, op: v0.type === "flag" ? "eq" : "gte", value: v0.type === "flag" ? true : 50 });
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  });
  document.querySelectorAll("[data-del-cond]").forEach((b) => {
    b.onclick = () => {
      const [ei, ci] = b.getAttribute("data-del-cond").split(":").map(Number);
      project.endings[ei].conditions.splice(ci, 1);
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  });
  const syncCond = (attr, key) => {
    document.querySelectorAll(`[${attr}]`).forEach((el) => {
      const handler = () => {
        const [ei, ci] = el.getAttribute(attr).split(":").map(Number);
        const cond = project.endings[ei].conditions[ci];
        if (key === "value") {
          const def = project.variables.find((v) => v.id === cond.varId);
          cond.value = def?.type === "flag" ? el.value === "true" : Number(el.value) || 0;
        } else cond[key] = el.value;
        persistProject(true);
      };
      el.onchange = handler;
      el.oninput = handler;
    });
  };
  syncCond("data-cond-var", "varId");
  syncCond("data-cond-op", "op");
  syncCond("data-cond-val", "value");
}

function renderUiDesigner() {
  const ui = project.uiCustom || defaultUiCustomFromTheme(project.theme);
  return `
    <div class="card">
      <h2>${esc(tr("uiHeader"))}</h2>
      <p style="font-size:12.5px;color:var(--muted);margin-bottom:14px;">${esc(tr("uiDesc"))}</p>

      <div class="form-grid">
        <div class="field"><label>${esc(tr("uiBoxColor"))}</label><input type="color" id="ui-box-hex" value="${esc(ui.boxHex || "#fff5f9")}" style="height:38px;padding:2px;" /></div>
        <div class="field"><label>${esc(tr("uiBoxAlpha"))}: <span id="v-alpha">${ui.boxAlpha ?? 95}%</span></label><input type="range" id="ui-box-alpha" min="35" max="100" value="${ui.boxAlpha ?? 95}" /></div>

        <div class="field"><label>${esc(tr("uiBorderColor"))}</label><input type="color" id="ui-border-col" value="${esc(ui.boxBorder || "#d47494")}" style="height:38px;padding:2px;" /></div>
        <div class="field"><label>${esc(tr("uiBorderWidth"))}: <span id="v-bw">${ui.borderWidth ?? 3}px</span></label><input type="range" id="ui-border-w" min="0" max="8" value="${ui.borderWidth ?? 3}" /></div>

        <div class="field"><label>${esc(tr("uiRadius"))}: <span id="v-rad">${ui.borderRadius ?? 18}px</span></label><input type="range" id="ui-radius" min="0" max="30" value="${ui.borderRadius ?? 18}" /></div>
        <div class="field"><label>${esc(tr("uiFontSize"))}: <span id="v-fs">${ui.fontSize ?? 15}px</span></label><input type="range" id="ui-fontsize" min="12" max="22" value="${ui.fontSize ?? 15}" /></div>

        <div class="field"><label>${esc(tr("uiTextColor"))}</label><input type="color" id="ui-text-col" value="${esc(ui.textColor || "#4a2233")}" style="height:38px;padding:2px;" /></div>
        <div class="field">
          <label>${esc(tr("uiFontFamily"))}</label>
          <select id="ui-font">
            <option value="rounded" ${ui.fontFamily === "rounded" ? "selected" : ""}>Rounded Cozy (둥근 코지체 / 丸ゴシック)</option>
            <option value="sans" ${ui.fontFamily === "sans" ? "selected" : ""}>Clean Sans (깔끔 고딕 / ゴシック)</option>
            <option value="serif" ${ui.fontFamily === "serif" ? "selected" : ""}>Storybook Serif (감성 명조체 / 明朝体)</option>
          </select>
        </div>

        <div class="field"><label>${esc(tr("uiNameBg"))}</label><input type="color" id="ui-name-bg" value="${esc(ui.nameBg || "#f497b6")}" style="height:38px;padding:2px;" /></div>
        <div class="field"><label>${esc(tr("uiNameText"))}</label><input type="color" id="ui-name-txt" value="${esc(ui.nameText || "#ffffff")}" style="height:38px;padding:2px;" /></div>

        <div class="field"><label>${esc(tr("uiAccent"))}</label><input type="color" id="ui-accent" value="${esc(ui.accent || "#db4c7e")}" style="height:38px;padding:2px;" /></div>
      </div>

      <div class="form-grid" style="margin-top:10px;">
        <label class="subcard" style="cursor:pointer;text-align:center;">
          <strong>${esc(tr("uiCustomFrame"))}</strong>
          <div style="font-size:11px;color:var(--muted);margin-top:4px;">${ui.customFrameImage ? "✓ Custom Frame Active" : "PNG / WebP"}</div>
          <input type="file" id="up-ui-frame" accept="image/*" style="display:none" />
        </label>
        <label class="subcard" style="cursor:pointer;text-align:center;">
          <strong>${esc(tr("uiCustomLogo"))}</strong>
          <div style="font-size:11px;color:var(--muted);margin-top:4px;">${ui.customLogoImage ? "✓ Custom Logo Active" : "Transparent PNG"}</div>
          <input type="file" id="up-ui-logo" accept="image/*" style="display:none" />
        </label>
      </div>
    </div>
  `;
}

function bindUiDesignerEvents() {
  if (!project.uiCustom) project.uiCustom = defaultUiCustomFromTheme(project.theme);
  const u = project.uiCustom;
  const bind = (id, key, isNum = false, labelSpan = "") => {
    const el = document.getElementById(id);
    if (!el) return;
    el.oninput = () => {
      u[key] = isNum ? Number(el.value) : el.value;
      if (labelSpan) document.getElementById(labelSpan).textContent = u[key] + (key === "boxAlpha" ? "%" : "px");
      persistProject(true);
    };
  };
  bind("ui-box-hex", "boxHex");
  bind("ui-box-alpha", "boxAlpha", true, "v-alpha");
  bind("ui-border-col", "boxBorder");
  bind("ui-border-w", "borderWidth", true, "v-bw");
  bind("ui-radius", "borderRadius", true, "v-rad");
  bind("ui-fontsize", "fontSize", true, "v-fs");
  bind("ui-text-col", "textColor");
  bind("ui-font", "fontFamily");
  bind("ui-name-bg", "nameBg");
  bind("ui-name-txt", "nameText");
  bind("ui-accent", "accent");

  const readDataUrl = (f) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
  const uf = document.getElementById("up-ui-frame");
  if (uf) uf.onchange = async (e) => {
    if (!e.target.files?.[0]) return;
    u.customFrameImage = await readDataUrl(e.target.files[0]);
    persistProject(true);
    renderCenterInspector();
  };
  const ul = document.getElementById("up-ui-logo");
  if (ul) ul.onchange = async (e) => {
    if (!e.target.files?.[0]) return;
    u.customLogoImage = await readDataUrl(e.target.files[0]);
    runtime.resetToTitle();
    persistProject(true);
    renderCenterInspector();
  };
}

function renderAssetsManager() {
  return `
    <div class="card">
      <h2>${esc(tr("assetsHeader"))}</h2>
      <p style="font-size:12.5px;color:var(--muted);margin-bottom:12px;">${esc(tr("assetsDesc"))}</p>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
        <label class="subcard" style="cursor:pointer;text-align:center;border-color:#d8b4fe;background:#faf5ff;">
          <strong style="color:#6b21a8;">${esc(tr("upCgBtn"))}</strong>
          <div style="font-size:11px;color:var(--muted);margin-top:4px;">PNG / JPG / WebP</div>
          <input type="file" id="up-cg" accept="image/*" style="display:none" />
        </label>
        <label class="subcard" style="cursor:pointer;text-align:center;">
          <strong>${esc(tr("upBgBtn"))}</strong>
          <div style="font-size:11px;color:var(--muted);margin-top:4px;">PNG / JPG / WebP</div>
          <input type="file" id="up-bg" accept="image/*" style="display:none" />
        </label>
        <label class="subcard" style="cursor:pointer;text-align:center;">
          <strong>${esc(tr("upCharBtn"))}</strong>
          <div style="font-size:11px;color:var(--muted);margin-top:4px;">Transparent PNG</div>
          <input type="file" id="up-char" accept="image/*" style="display:none" />
        </label>
      </div>

      <h3 style="font-size:13px;margin:12px 0 8px;color:#6b21a8;">🖼️ ${esc(tr("cgSectionTitle"))} (${allCgs().length})</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:10px;">
        ${allCgs().map((c) => `
          <div style="border:1.5px solid #d8b4fe;border-radius:10px;overflow:hidden;background:#fff;">
            <img src="${c.path}" alt="${esc(c.name)}" style="width:100%;height:96px;object-fit:cover;display:block;" />
            <div style="padding:6px 8px;font-size:11.5px;font-weight:700;">${esc(c.name)}</div>
          </div>
        `).join("")}
      </div>

      <h3 style="font-size:13px;margin:16px 0 8px;">🏞️ ${esc(tr("bgSectionTitle"))} (${allBackgrounds().length})</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;">
        ${allBackgrounds().map((b) => `
          <div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;background:#fff;">
            <img src="${b.path}" alt="${esc(b.name)}" style="width:100%;height:84px;object-fit:cover;display:block;" />
            <div style="padding:6px 8px;font-size:11.5px;font-weight:700;">${esc(b.name)}</div>
          </div>
        `).join("")}
      </div>

      <h3 style="font-size:13px;margin:16px 0 8px;">🐱 ${esc(tr("charSectionTitle"))}</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:8px;">
        ${Object.entries(STARTER_ASSETS.characters[0].poses).map(([k, p]) => `
          <div style="border:1px solid var(--border);border-radius:10px;padding:6px;text-align:center;background:#fff8f4;">
            <img src="${p.path}" alt="${esc(p.label)}" style="width:74px;height:74px;object-fit:contain;" />
            <div style="font-size:11px;font-weight:700;">${esc(p.label)}</div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function bindAssetsEvents() {
  const readAsDataUrl = (file) => new Promise((res) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.readAsDataURL(file);
  });
  const upCg = document.getElementById("up-cg");
  if (upCg) upCg.onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    project.customCgs.push({
      id: "ccg_" + Date.now().toString(36),
      name: f.name.replace(/\.[^.]+$/, ""),
      path: await readAsDataUrl(f),
    });
    persistProject(true);
    renderCenterInspector();
  };
  const upBg = document.getElementById("up-bg");
  if (upBg) upBg.onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    project.customBackgrounds.push({
      id: "cbg_" + Date.now().toString(36),
      name: f.name.replace(/\.[^.]+$/, ""),
      path: await readAsDataUrl(f),
    });
    persistProject(true);
    renderCenterInspector();
  };
  const upChar = document.getElementById("up-char");
  if (upChar) upChar.onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    let customCh = project.customCharacters[0];
    if (!customCh) {
      customCh = { id: "custom_hero", name: "Custom Character", poses: {} };
      project.customCharacters.push(customCh);
    }
    customCh.poses["pose_" + Date.now().toString(36)] = {
      label: f.name.replace(/\.[^.]+$/, ""),
      path: await readAsDataUrl(f),
    };
    persistProject(true);
    renderCenterInspector();
  };
}

function renderDebugger(stateArg) {
  const box = document.getElementById("debug-vars");
  const st = stateArg || (typeof runtime !== "undefined" ? runtime.state : null);
  if (!st || !box) return;
  document.getElementById("dbg-node-label").textContent = `${st.screen.toUpperCase()} · ${st.nodeId || ""}`;

  let rows = "";
  if (project.calendar?.enabled) {
    rows += `
      <div class="debug-row">
        <span>📅 ${esc(project.calendar.labelPrefix || "Day")}: <b>${st.day}</b> / ${project.calendar.maxDays}</span>
        <div style="display:flex;gap:4px;">
          <button class="dbg-btn" data-dbg-day="-1">-1</button>
          <button class="dbg-btn" data-dbg-day="1">+1</button>
        </div>
      </div>
    `;
  }
  for (const v of project.variables || []) {
    const val = st.vars[v.id];
    rows += `
      <div class="debug-row">
        <span>${esc(v.label)}: <b>${String(val)}</b></span>
        <div style="display:flex;gap:4px;">
          ${v.type === "flag"
            ? `<button class="dbg-btn" data-dbg-flag="${v.id}">Toggle</button>`
            : `<button class="dbg-btn" data-dbg-add="${v.id}:-10">-10</button><button class="dbg-btn" data-dbg-add="${v.id}:10">+10</button>`}
        </div>
      </div>
    `;
  }
  box.innerHTML = rows;

  box.querySelectorAll("[data-dbg-day]").forEach((b) => {
    b.onclick = () => { runtime.state.day = Math.max(1, runtime.state.day + Number(b.getAttribute("data-dbg-day"))); runtime.render(); renderDebugger(); };
  });
  box.querySelectorAll("[data-dbg-flag]").forEach((b) => {
    b.onclick = () => { const id = b.getAttribute("data-dbg-flag"); runtime.state.vars[id] = !runtime.state.vars[id]; runtime.render(); renderDebugger(); };
  });
  box.querySelectorAll("[data-dbg-add]").forEach((b) => {
    b.onclick = () => { const [id, d] = b.getAttribute("data-dbg-add").split(":"); runtime.state.vars[id] = Number(runtime.state.vars[id] || 0) + Number(d); runtime.render(); renderDebugger(); };
  });
}

// Topbar & Language Wiring
document.getElementById("lang-sel").onchange = (e) => {
  uiLang = e.target.value;
  try { localStorage.setItem("cozyvn_ui_lang", uiLang); } catch {}
  // If current project is one of the 3 starter templates, offer seamless localized template reload
  const curTplId = project.id;
  const localizedTpls = createStarterTemplates(uiLang);
  if (localizedTpls[curTplId]) {
    const keepCustomUi = project.uiCustom;
    project = hydrateStarterRefs(JSON.parse(JSON.stringify(localizedTpls[curTplId])));
    project.uiCustom = keepCustomUi;
    selectedNodeId = project.entryNode;
  } else {
    project.lang = uiLang;
  }
  persistProject(false);
  renderAll();
};

document.querySelectorAll("#left-tabs button").forEach((btn) => {
  btn.onclick = () => {
    activeTab = btn.dataset.tab;
    renderLeftPanel();
    renderCenterInspector();
  };
});

document.getElementById("vp-mobile").onclick = () => setViewport("mobile");
document.getElementById("vp-desktop").onclick = () => setViewport("desktop");

document.getElementById("theme-sel").onchange = (e) => {
  project.theme = e.target.value;
  project.uiCustom = {
    ...defaultUiCustomFromTheme(e.target.value),
    customFrameImage: project.uiCustom?.customFrameImage || "",
    customLogoImage: project.uiCustom?.customLogoImage || "",
  };
  persistProject(true);
  if (activeTab === "ui") renderCenterInspector();
};

document.getElementById("template-sel").onchange = (e) => {
  const key = e.target.value;
  const tpls = createStarterTemplates(uiLang);
  if (!tpls[key]) return;
  project = hydrateStarterRefs(JSON.parse(JSON.stringify(tpls[key])));
  selectedNodeId = project.entryNode;
  persistProject(false);
  renderAll();
};

document.getElementById("btn-play-start").onclick = () => runtime.resetToTitle();
document.getElementById("btn-play-scene").onclick = () => runtime.startFromNode(selectedNodeId);

document.getElementById("btn-save-json").onclick = () => {
  const slim = JSON.parse(JSON.stringify(project));
  delete slim._starterBgs;
  delete slim._starterCgs;
  delete slim._starterChars;
  delete slim._starterProps;
  const blob = new Blob([JSON.stringify(slim, null, 2)], { type: "application/json" });
  triggerDownload(blob, `${(project.title || "cozyvn").toLowerCase().replace(/[^a-z0-9가-힣ぁ-んァ-ヶ一-龯]+/g, "_")}.cozyvn.json`);
};

document.getElementById("input-load-json").onchange = (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      project = hydrateStarterRefs(JSON.parse(r.result));
      selectedNodeId = project.entryNode || project.nodes?.[0]?.id || "";
      persistProject(false);
      renderAll();
    } catch (err) {
      alert("Invalid .cozyvn.json file: " + err.message);
    }
  };
  r.readAsText(f);
};

async function fetchLocalAssetBytes(relPath) {
  try {
    const res = await fetch(`./${relPath}`);
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    return null;
  }
}

async function fetchRuntimeSource() {
  const res = await fetch("./src/runtime_player.js");
  return await res.text();
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const expModal = document.getElementById("export-modal");
document.getElementById("btn-open-export").onclick = () => {
  const v = validateProject(project);
  document.getElementById("export-validation-banner").innerHTML = v.issues.length
    ? `<div style="padding:10px;border-radius:10px;background:#fffbeb;border:1px solid #f59e0b;font-size:12px;color:#92400e;">⚠ ${esc(v.issues[0].msg)}</div>`
    : `<div style="padding:9px 12px;border-radius:10px;background:#ecfdf5;border:1px solid #10b981;font-size:12px;color:#065f46;font-weight:700;">✓ ${project.nodes.length} scenes · ${project.endings.length} endings · ${allCgs().length} Event CGs ready!</div>`;
  document.getElementById("chk-pro-mode").checked = Boolean(project.proUnlocked);
  document.getElementById("rpy-preview").textContent = generateRenpyScript(project);
  expModal.classList.add("open");
};
document.getElementById("btn-close-export").onclick = () => expModal.classList.remove("open");
document.getElementById("valid-pill").onclick = () => { activeTab = "flow"; renderLeftPanel(); renderCenterInspector(); };
document.getElementById("chk-pro-mode").onchange = (e) => { project.proUnlocked = e.target.checked; persistProject(true); };

document.getElementById("btn-exp-html5").onclick = async (e) => {
  const btn = e.currentTarget;
  btn.textContent = "Packaging...";
  try {
    const out = await exportHtml5PwaZip(project, await fetchRuntimeSource(), fetchLocalAssetBytes);
    triggerDownload(out.blob, out.filename);
  } finally {
    btn.textContent = "⬇ HTML5 + PWA (.zip)";
  }
};

document.getElementById("btn-exp-mobile").onclick = async (e) => {
  const btn = e.currentTarget;
  btn.textContent = "Packaging...";
  try {
    const out = await exportCapacitorMobileZip(project, await fetchRuntimeSource(), fetchLocalAssetBytes);
    triggerDownload(out.blob, out.filename);
  } finally {
    btn.textContent = "⬇ Mobile App (.zip)";
  }
};

document.getElementById("btn-exp-renpy").onclick = async (e) => {
  const btn = e.currentTarget;
  btn.textContent = "Packaging...";
  try {
    const out = await exportRenpyZip(project, fetchLocalAssetBytes);
    triggerDownload(out.blob, out.filename);
  } finally {
    btn.textContent = "⬇ Ren'Py (.zip)";
  }
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

renderAll();
