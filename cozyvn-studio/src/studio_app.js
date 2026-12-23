/**
 * CozyVN Studio — Main No-Code Visual Editor Application
 */
import { STARTER_ASSETS, UI_THEMES, createStarterTemplates, validateProject } from "./schema_and_templates.js";
import { CozyVNRuntime, RUNTIME_CSS } from "./runtime_player.js";
import { exportHtml5PwaZip, exportCapacitorMobileZip, exportRenpyZip, generateRenpyScript } from "./exporters.js";

// Inject runtime player CSS into document head
const rtStyle = document.createElement("style");
rtStyle.textContent = RUNTIME_CSS;
document.head.appendChild(rtStyle);

const LS_KEY = "cozyvn_studio_active_project_v1";
const templates = createStarterTemplates();

let project = loadInitialProject();
let activeTab = "scenes"; // "scenes" | "flow" | "stats" | "endings" | "assets"
let selectedNodeId = project.entryNode || project.nodes?.[0]?.id || "";
let viewportMode = project.defaultViewport || "mobile";

function hydrateStarterRefs(proj) {
  proj._starterBgs = STARTER_ASSETS.backgrounds;
  proj._starterChars = STARTER_ASSETS.characters;
  proj._starterProps = STARTER_ASSETS.props;
  proj.customBackgrounds = proj.customBackgrounds || [];
  proj.customCharacters = proj.customCharacters || [];
  proj.customProps = proj.customProps || [];
  return proj;
}

function loadInitialProject() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return hydrateStarterRefs(JSON.parse(raw));
  } catch {}
  return hydrateStarterRefs(JSON.parse(JSON.stringify(templates.cozy_cafe_romance)));
}

function persistProject(keepPreviewNode = true) {
  try {
    const slim = JSON.parse(JSON.stringify(project));
    delete slim._starterBgs;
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

function updateValidationBadge() {
  const res = validateProject(project);
  const pill = document.getElementById("valid-pill");
  if (res.issues.length === 0) {
    pill.className = "valid-pill ok";
    pill.textContent = `✓ Valid (${project.nodes.length} scenes)`;
    pill.title = "All branches and endings are reachable and valid!";
  } else {
    pill.className = "valid-pill warn";
    pill.textContent = `⚠ ${res.issues.length} Check${res.issues.length > 1 ? "s" : ""}`;
    pill.title = res.issues.map((i) => `[${i.level.toUpperCase()}] ${i.msg}`).join("\n");
  }
}

function allBackgrounds() {
  return [...(project.customBackgrounds || []), ...STARTER_ASSETS.backgrounds];
}
function allCharacters() {
  return [...(project.customCharacters || []), ...STARTER_ASSETS.characters];
}
function allProps() {
  return [...STARTER_ASSETS.props, ...(project.customProps || [])];
}

function renderAll() {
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
        <button class="btn btn-primary" id="add-dlg">+ Dialogue</button>
        <button class="btn btn-primary" id="add-choice">+ Choice</button>
        <button class="btn" id="add-sched">+ 7-Day Hub</button>
        <button class="btn" id="add-endchk">+ Ending Check</button>
      </div>
    `;
    const list = (project.nodes || [])
      .map(
        (n, idx) => `
      <div class="scene-item ${n.id === selectedNodeId ? "active" : ""}" data-select-node="${n.id}">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="scene-badge b-${n.type}">${n.type.replace("_", " ")}</span>
          ${project.entryNode === n.id ? `<span style="font-size:10px;font-weight:800;color:#15803d;">★ START</span>` : ""}
        </div>
        <strong style="font-size:12.5px;">${esc(n.title || `Scene ${idx + 1}`)}</strong>
        <span style="font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${esc(n.text || (n.type === "ending_check" ? "Evaluates priority endings" : ""))}
        </span>
      </div>
    `
      )
      .join("");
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
    box.innerHTML = `<div style="font-size:12px;color:var(--muted);margin-bottom:6px;">Click any node on the visual story map in the center panel to inspect or test it!</div>`;
  } else if (activeTab === "stats") {
    box.innerHTML = `
      <button class="btn btn-primary" id="btn-add-aff">+ Add Affection ♥</button>
      <button class="btn" id="btn-add-stat">+ Add Stat Bar ✨</button>
      <button class="btn" id="btn-add-flag">+ Add Clue / Flag 🚩</button>
      <div style="font-size:11.5px;color:var(--muted);margin-top:8px;">Variables (${project.variables.length}):</div>
      ${project.variables.map((v) => `<div class="scene-item"><strong>${esc(v.label)}</strong><span style="font-size:11px;color:var(--muted)">${v.type} · initial: ${v.initial}</span></div>`).join("")}
    `;
    box.querySelector("#btn-add-aff").onclick = () => addVariable("affection");
    box.querySelector("#btn-add-stat").onclick = () => addVariable("stat");
    box.querySelector("#btn-add-flag").onclick = () => addVariable("flag");
  } else if (activeTab === "endings") {
    box.innerHTML = `
      <button class="btn btn-primary" id="btn-add-ending">+ Add New Ending 🏆</button>
      <div style="font-size:11.5px;color:var(--muted);margin-top:6px;">Evaluated top-to-bottom (put specific True Endings at the top, and 0-condition Fallback Ending at the bottom!):</div>
      ${project.endings.map((e, i) => `<div class="scene-item"><strong>#${i + 1} ${esc(e.title)}</strong><span style="font-size:11px;color:var(--muted)">${(e.conditions || []).length} condition(s)</span></div>`).join("")}
    `;
    box.querySelector("#btn-add-ending").onclick = () => {
      project.endings.splice(Math.max(0, project.endings.length - 1), 0, {
        id: "end_" + Date.now().toString(36),
        title: "NEW ENDING — Secret Route",
        badge: "✨ Special Ending",
        bg: "bg_starlight",
        charId: "mochi",
        pose: "wink_letter",
        speaker: "Mochi",
        text: "You discovered a brand-new secret ending!",
        conditions: [{ varId: project.variables[0]?.id || "", op: "gte", value: 50 }],
      });
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  } else if (activeTab === "assets") {
    box.innerHTML = `
      <div style="font-size:12px;color:var(--muted);">Upload custom PNG/JPG/WebP art in the center panel, or mix with the built-in Cozy Cat starter assets!</div>
      <a href="https://itch.io/s/246117/cozy-cat-vn-rpg-complete-game-dev-bundle-30-off" target="_blank" rel="noopener" class="btn btn-primary" style="text-decoration:none;text-align:center;margin-top:8px;">🍡 Get Full 16-Pose Cozy Cat &amp; UI Bundle (-30%) ↗</a>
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
    title: `${project.nodes.length + 1}. New ${type.replace("_", " ")}`,
    bg: "bg_cafe",
    charId: "mochi",
    pose: "neutral",
    charPos: "center",
    propId: "none",
    speaker: type === "ending_check" ? "" : "Mochi",
    text: type === "ending_check" ? "" : "Write your cozy dialogue line here!",
  };
  if (type === "dialogue") base.next = lastNode?.id || id;
  if (type === "choice") {
    base.choices = [
      { id: "c1", text: "Warm friendly reply (♥ +15)", effects: project.variables[0] ? [{ varId: project.variables[0].id, op: "add", value: 15 }] : [], next: lastNode?.id || id },
      { id: "c2", text: "Shy quiet reply", effects: [], next: lastNode?.id || id },
    ];
  }
  if (type === "schedule_day") {
    project.calendar.enabled = true;
    base.afterMaxDaysNext = lastNode?.id || id;
    base.actions = [
      {
        id: "act1",
        text: "☕ Morning Café Shift (♥ +10)",
        effects: project.variables[0] ? [{ varId: project.variables[0].id, op: "add", value: 10 }] : [],
        eventText: "You worked together happily at the café!",
        eventBg: "bg_cafe",
        eventPose: "happy_wave",
      },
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
      ? { id, label: "New Clue Flag", type: "flag", initial: false, showInHud: true }
      : { id, label: type === "affection" ? "New Character ♥" : "New Stat ✨", type, initial: 10, min: 0, max: 100, showInHud: true, color: type === "affection" ? "#ec4899" : "#f59e0b" }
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
        <strong style="font-size:12.5px;color:#b45309;">🔎 Story Validator Notices (${valRes.issues.length}):</strong>
        <ul style="margin:6px 0 0 18px;font-size:12px;color:#92400e;">
          ${valRes.issues.map((i) => `<li>${esc(i.msg)}</li>`).join("")}
        </ul>
      </div>`
    : "";

  const metaCard = `
    <div class="card">
      <h2>
        <span>📘 Game Title &amp; Metadata</span>
        <span style="font-size:11.5px;color:var(--muted);font-weight:600;">Auto-saved in browser</span>
      </h2>
      <div class="form-grid">
        <div class="field"><label>Game Title</label><input id="inp-proj-title" value="${esc(project.title)}" /></div>
        <div class="field"><label>Creator / Studio Name</label><input id="inp-proj-author" value="${esc(project.author || "")}" /></div>
      </div>
    </div>
  `;

  if (activeTab === "scenes") {
    const node = project.nodes.find((n) => n.id === selectedNodeId) || project.nodes[0];
    if (!node) {
      col.innerHTML = metaCard + `<div class="card">Add a scene on the left to begin!</div>`;
      bindMetaInputs();
      return;
    }
    selectedNodeId = node.id;

    const sceneOpts = project.nodes.map((n) => `<option value="${n.id}">${esc(n.title)}</option>`).join("");
    const bgOpts = allBackgrounds().map((b) => `<option value="${b.id}" ${node.bg === b.id ? "selected" : ""}>${esc(b.name)}</option>`).join("");
    const charList = allCharacters();
    const charOpts = `<option value="none" ${node.charId === "none" ? "selected" : ""}>(No Character)</option>` +
      charList.map((c) => `<option value="${c.id}" ${node.charId === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("");
    const activeChar = charList.find((c) => c.id === node.charId) || charList[0];
    const poseOpts = Object.entries(activeChar?.poses || {}).map(([k, v]) => `<option value="${k}" ${node.pose === k ? "selected" : ""}>${esc(v.label)}</option>`).join("");
    const propOpts = allProps().map((p) => `<option value="${p.id}" ${node.propId === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("");

    let typeSpecificHtml = "";
    if (node.type === "dialogue") {
      typeSpecificHtml = `
        <div class="field">
          <label>Next Scene After Clicking Dialogue</label>
          <select id="nd-next">${project.nodes.map((n) => `<option value="${n.id}" ${node.next === n.id ? "selected" : ""}>${esc(n.title)}</option>`).join("")}</select>
        </div>
      `;
    } else if (node.type === "choice") {
      typeSpecificHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0;">
          <strong style="font-size:13px;">🔀 Player Choice Buttons &amp; Affection/Stat Effects</strong>
          <button class="btn btn-primary" id="btn-add-opt">+ Add Option</button>
        </div>
        ${(node.choices || []).map((ch, idx) => renderChoiceEditor(ch, idx)).join("")}
      `;
    } else if (node.type === "schedule_day") {
      typeSpecificHtml = `
        <div class="field">
          <label>When Calendar Exceeds Max Day (${project.calendar?.maxDays || 7}), Jump To:</label>
          <select id="nd-after-max">${project.nodes.map((n) => `<option value="${n.id}" ${node.afterMaxDaysNext === n.id ? "selected" : ""}>${esc(n.title)}</option>`).join("")}</select>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0;">
          <strong style="font-size:13px;">📅 Daily Schedule Training / Date Cards</strong>
          <button class="btn btn-primary" id="btn-add-sched-act">+ Add Daily Action</button>
        </div>
        ${(node.actions || []).map((act, idx) => renderScheduleActionEditor(act, idx)).join("")}
      `;
    } else if (node.type === "ending_check") {
      typeSpecificHtml = `
        <p style="font-size:13px;color:var(--muted);">
          When players reach this node, CozyVN Studio automatically checks your priority rules in the <strong>🏆 Endings</strong> tab from top to bottom and triggers the first matching ending!
        </p>
      `;
    }

    col.innerHTML = valBanner + metaCard + `
      <div class="card">
        <h2>
          <span>🎬 Editing Scene: ${esc(node.title)}</span>
          <div style="display:flex;gap:6px;">
            <button class="btn" id="btn-set-entry" ${project.entryNode === node.id ? "disabled" : ""}>★ Set as Start Scene</button>
            ${project.nodes.length > 1 ? `<button class="btn btn-danger" id="btn-del-node">🗑 Delete</button>` : ""}
          </div>
        </h2>

        <div class="form-grid">
          <div class="field"><label>Scene Label (for Editor)</label><input id="nd-title" value="${esc(node.title)}" /></div>
          <div class="field">
            <label>Scene Type</label>
            <select id="nd-type">
              <option value="dialogue" ${node.type === "dialogue" ? "selected" : ""}>Dialogue Line</option>
              <option value="choice" ${node.type === "choice" ? "selected" : ""}>Branching Choice</option>
              <option value="schedule_day" ${node.type === "schedule_day" ? "selected" : ""}>7-Day Schedule Hub</option>
              <option value="ending_check" ${node.type === "ending_check" ? "selected" : ""}>Evaluate Multi-Ending</option>
            </select>
          </div>
        </div>

        ${node.type !== "ending_check" ? `
          <div class="form-grid">
            <div class="field"><label>Background Art</label><select id="nd-bg">${bgOpts}</select></div>
            <div class="field"><label>Table / Counter Prop</label><select id="nd-prop">${propOpts}</select></div>
            <div class="field"><label>Character On Stage</label><select id="nd-char">${charOpts}</select></div>
            <div class="field"><label>Character Expression</label><select id="nd-pose">${poseOpts}</select></div>
          </div>
          <div class="field"><label>Speaker Name (leave empty for narration)</label><input id="nd-speaker" value="${esc(node.speaker || "")}" /></div>
          <div class="field"><label>Dialogue / Prompt Text</label><textarea id="nd-text">${esc(node.text || "")}</textarea></div>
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
        <label>Stat / Affection / Flag Effect</label>
        <select ${prefixAttr}-var>
          <option value="">(No Variable Change)</option>
          ${vars.map((v) => `<option value="${v.id}" ${ef.varId === v.id ? "selected" : ""}>${esc(v.label)} (${v.type})</option>`).join("")}
        </select>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label>Change Value (e.g. +15, -10, or true)</label>
        <input ${prefixAttr}-val value="${ef.varId ? esc(ef.value) : ""}" placeholder="+15 or true" />
      </div>
    </div>
  `;
}

function renderChoiceEditor(ch, idx) {
  return `
    <div class="subcard">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="font-size:12px;">Choice #${idx + 1}</strong>
        <button class="btn btn-danger" style="padding:3px 8px;" data-del-opt="${idx}">✕</button>
      </div>
      <div class="form-grid">
        <div class="field" style="margin-bottom:4px;"><label>Button Text</label><input data-opt-text="${idx}" value="${esc(ch.text)}" /></div>
        <div class="field" style="margin-bottom:4px;">
          <label>Jump To Scene</label>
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
        <strong style="font-size:12px;">Daily Action #${idx + 1}</strong>
        <button class="btn btn-danger" style="padding:3px 8px;" data-del-act="${idx}">✕</button>
      </div>
      <div class="form-grid">
        <div class="field" style="margin-bottom:4px;"><label>Action Button Label</label><input data-act-text="${idx}" value="${esc(act.text)}" /></div>
        <div class="field" style="margin-bottom:4px;">
          <label>Event Expression</label>
          <select data-act-pose="${idx}">
            ${Object.entries(STARTER_ASSETS.characters[0].poses).map(([k, v]) => `<option value="${k}" ${act.eventPose === k ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="field" style="margin-bottom:4px;"><label>Result Outcome Narration</label><input data-act-evtext="${idx}" value="${esc(act.eventText || "")}" /></div>
      ${renderEffectControls(act.effects, `data-act-ef-${idx}`)}
    </div>
  `;
}

function bindMetaInputs() {
  const t = document.getElementById("inp-proj-title");
  const a = document.getElementById("inp-proj-author");
  if (t) t.oninput = () => { project.title = t.value; persistProject(true); };
  if (a) a.oninput = () => { project.author = a.value; persistProject(true); };
}

function parseSingleEffect(varId, rawVal) {
  if (!varId) return [];
  const def = project.variables.find((v) => v.id === varId);
  if (!def) return [];
  if (def.type === "flag") {
    return [{ varId, op: "set", value: String(rawVal).trim().toLowerCase() !== "false" }];
  }
  const num = Number(rawVal) || 0;
  return [{ varId, op: "add", value: num }];
}

function bindSceneEditorEvents(node) {
  const byId = (id) => document.getElementById(id);
  if (byId("nd-title")) byId("nd-title").oninput = (e) => { node.title = e.target.value; renderLeftPanel(); persistProject(true); };
  if (byId("nd-type")) byId("nd-type").onchange = (e) => {
    node.type = e.target.value;
    if (node.type === "choice" && !node.choices) node.choices = [{ id: "c1", text: "Continue", effects: [], next: node.id }];
    if (node.type === "schedule_day" && !node.actions) {
      project.calendar.enabled = true;
      node.afterMaxDaysNext = project.nodes[project.nodes.length - 1]?.id || node.id;
      node.actions = [{ id: "a1", text: "Train Today", effects: [], eventText: "Great effort!", eventBg: node.bg, eventPose: "happy_wave" }];
    }
    persistProject(true);
    renderLeftPanel();
    renderCenterInspector();
  };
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
    node.choices.push({ id: "c_" + Date.now().toString(36), text: "New choice option", effects: [], next: project.nodes[project.nodes.length - 1]?.id || node.id });
    persistProject(true);
    renderCenterInspector();
  };
  document.querySelectorAll("[data-del-opt]").forEach((b) => {
    b.onclick = () => {
      node.choices.splice(Number(b.getAttribute("data-del-opt")), 1);
      persistProject(true);
      renderCenterInspector();
    };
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
    node.actions.push({ id: "a_" + Date.now().toString(36), text: "🌟 New Daily Activity", effects: [], eventText: "You had a productive day!", eventBg: node.bg, eventPose: "happy_wave" });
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
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    posMap.set(n.id, { x: 40 + col * 310, y: 36 + row * 110, node: n });
  });
  const height = Math.max(280, Math.ceil(nodes.length / 2) * 115 + 70);
  const edges = [];
  for (const n of nodes) {
    const from = posMap.get(n.id);
    if (n.type === "dialogue" && n.next && posMap.has(n.next)) edges.push({ from, to: posMap.get(n.next), label: "" });
    if (n.type === "choice") {
      for (const ch of n.choices || []) {
        if (ch.next && posMap.has(ch.next)) edges.push({ from, to: posMap.get(ch.next), label: ch.text.slice(0, 16) });
      }
    }
    if (n.type === "schedule_day" && n.afterMaxDaysNext && posMap.has(n.afterMaxDaysNext)) {
      edges.push({ from, to: posMap.get(n.afterMaxDaysNext), label: `Day > ${project.calendar?.maxDays || 7}` });
    }
  }

  return `
    <div class="card">
      <h2>🗺️ Visual Story &amp; Route Flowchart (Click any node to jump &amp; test)</h2>
      <div style="overflow:auto;background:#fdfaf6;border:1.5px solid var(--border);border-radius:12px;padding:8px;">
        <svg width="660" height="${height}" viewBox="0 0 660 ${height}" style="display:block;max-width:100%;">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#b08974" />
            </marker>
          </defs>
          ${edges.map((e) => {
            const x1 = e.from.x + 125, y1 = e.from.y + 56;
            const x2 = e.to.x + 125, y2 = e.to.y;
            return `<path d="M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}" stroke="#c29d88" stroke-width="2" fill="none" marker-end="url(#arrow)" />`;
          }).join("")}
          ${[...posMap.values()].map(({ x, y, node }) => `
            <g data-jump-node="${node.id}" style="cursor:pointer;">
              <rect x="${x}" y="${y}" width="250" height="58" rx="12" fill="${node.id === selectedNodeId ? "#fdebf0" : "#ffffff"}" stroke="${node.id === project.entryNode ? "#16a34a" : "#c95d75"}" stroke-width="2" />
              <text x="${x + 12}" y="${y + 22}" font-size="12" font-weight="800" fill="#3b281e">${esc(node.title.slice(0, 30))}</text>
              <text x="${x + 12}" y="${y + 42}" font-size="10.5" fill="#846858">[${node.type}] ${node.id === project.entryNode ? "★ START" : "Click to edit & test"}</text>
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
      <h2>📅 Calendar &amp; Daily Stat-Raising System (Ren'ai Simulation Tsukuru Mode)</h2>
      <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;margin-bottom:10px;cursor:pointer;">
        <input type="checkbox" id="cal-enabled" ${cal.enabled ? "checked" : ""} />
        Show Calendar Counter Pill in Top HUD (e.g. Day 1 / 7)
      </label>
      <div class="form-grid">
        <div class="field"><label>Calendar Prefix</label><input id="cal-prefix" value="${esc(cal.labelPrefix || "Day")}" /></div>
        <div class="field"><label>Total Days Before Final Ending Check</label><input type="number" id="cal-max" min="1" max="365" value="${Number(cal.maxDays || 7)}" /></div>
      </div>
    </div>

    <div class="card">
      <h2>💖 Affection Meters, Character Stats &amp; Clue Flags</h2>
      ${(project.variables || []).map((v, idx) => `
        <div class="subcard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong>${esc(v.label)} <span style="font-size:11px;color:var(--muted);">(${v.type})</span></strong>
            <button class="btn btn-danger" style="padding:3px 8px;" data-del-var="${idx}">🗑</button>
          </div>
          <div class="form-grid">
            <div class="field" style="margin-bottom:4px;"><label>Display Label</label><input data-var-label="${idx}" value="${esc(v.label)}" /></div>
            <div class="field" style="margin-bottom:4px;">
              <label>Starting Value</label>
              ${v.type === "flag"
                ? `<select data-var-init="${idx}"><option value="false" ${!v.initial ? "selected" : ""}>false</option><option value="true" ${v.initial ? "selected" : ""}>true</option></select>`
                : `<input type="number" data-var-init="${idx}" value="${Number(v.initial ?? 0)}" />`}
            </div>
          </div>
          <label style="font-size:12px;font-weight:700;cursor:pointer;">
            <input type="checkbox" data-var-hud="${idx}" ${v.showInHud ? "checked" : ""} /> Display live meter in game HUD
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
  const poseOptsFor = (sel) => Object.entries(STARTER_ASSETS.characters[0].poses).map(([k, v]) => `<option value="${k}" ${sel === k ? "selected" : ""}>${esc(v.label)}</option>`).join("");

  return `
    <div class="card">
      <h2>🏆 Multi-Ending Priority Manager (No-Code Condition Builder)</h2>
      ${(project.endings || []).map((end, idx) => `
        <div class="subcard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong>Priority #${idx + 1}: ${esc(end.title)}</strong>
            <div style="display:flex;gap:5px;">
              ${idx > 0 ? `<button class="btn" style="padding:3px 8px;" data-move-end="${idx}:-1">↑ Up</button>` : ""}
              ${idx < project.endings.length - 1 ? `<button class="btn" style="padding:3px 8px;" data-move-end="${idx}:1">↓ Down</button>` : ""}
              ${project.endings.length > 1 ? `<button class="btn btn-danger" style="padding:3px 8px;" data-del-end="${idx}">🗑</button>` : ""}
            </div>
          </div>
          <div class="form-grid">
            <div class="field"><label>Ending Title</label><input data-end-title="${idx}" value="${esc(end.title)}" /></div>
            <div class="field"><label>Achievement Badge Text</label><input data-end-badge="${idx}" value="${esc(end.badge || "")}" /></div>
            <div class="field"><label>Ending Background</label><select data-end-bg="${idx}">${bgOptsFor(end.bg)}</select></div>
            <div class="field"><label>Mochi Expression</label><select data-end-pose="${idx}">${poseOptsFor(end.pose)}</select></div>
          </div>
          <div class="field"><label>Ending Epilogue Text</label><textarea data-end-text="${idx}">${esc(end.text)}</textarea></div>

          <div style="background:#fff;border:1px solid var(--border);border-radius:9px;padding:9px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:11.5px;">Unlock Conditions (${(end.conditions || []).length === 0 ? "0 conditions = Fallback Default Ending" : "ALL must match"}):</strong>
              <button class="btn" style="padding:3px 8px;" data-add-cond="${idx}">+ Add Condition</button>
            </div>
            ${(end.conditions || []).map((c, cIdx) => `
              <div style="display:grid;grid-template-columns:1.3fr 0.8fr 0.9fr auto;gap:6px;margin-bottom:5px;align-items:center;">
                <select data-cond-var="${idx}:${cIdx}">
                  ${project.variables.map((v) => `<option value="${v.id}" ${c.varId === v.id ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
                </select>
                <select data-cond-op="${idx}:${cIdx}">
                  <option value="gte" ${c.op === "gte" ? "selected" : ""}>&gt;= (At least)</option>
                  <option value="lte" ${c.op === "lte" ? "selected" : ""}>&lt;= (At most)</option>
                  <option value="eq" ${c.op === "eq" ? "selected" : ""}>== (Equals)</option>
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
        } else {
          cond[key] = el.value;
        }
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

function renderAssetsManager() {
  return `
    <div class="card">
      <h2>🎨 Starter &amp; Custom Visual Assets (Zero Blank-Screen Panic!)</h2>
      <p style="font-size:12.5px;color:var(--muted);margin-bottom:12px;">
        Upload your own custom Background (16:9 or 9:16) or transparent Character Sprite PNGs — they are bundled automatically when you export to HTML5, Mobile App, or Ren'Py!
      </p>
      <div class="form-grid">
        <label class="subcard" style="cursor:pointer;text-align:center;">
          <strong>🖼 + Upload Custom Background</strong>
          <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">PNG / JPG / WebP</div>
          <input type="file" id="up-bg" accept="image/*" style="display:none" />
        </label>
        <label class="subcard" style="cursor:pointer;text-align:center;">
          <strong>🐱 + Upload Custom Character Pose</strong>
          <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">Transparent PNG / WebP</div>
          <input type="file" id="up-char" accept="image/*" style="display:none" />
        </label>
      </div>

      <h3 style="font-size:13px;margin:10px 0 8px;">Built-in Watercolor Backgrounds (${allBackgrounds().length})</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;">
        ${allBackgrounds().map((b) => `
          <div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;background:#fff;">
            <img src="${b.path}" alt="${esc(b.name)}" style="width:100%;height:84px;object-fit:cover;display:block;" />
            <div style="padding:6px 8px;font-size:11.5px;font-weight:700;">${esc(b.name)}</div>
          </div>
        `).join("")}
      </div>

      <h3 style="font-size:13px;margin:16px 0 8px;">Built-in Mochi Cozy Cat Expressions (9 Starter Poses + 4 Props)</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:8px;">
        ${Object.entries(STARTER_ASSETS.characters[0].poses).map(([k, p]) => `
          <div style="border:1px solid var(--border);border-radius:10px;padding:6px;text-align:center;background:#fff8f4;">
            <img src="${p.path}" alt="${esc(p.label)}" style="width:76px;height:76px;object-fit:contain;" />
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
  const upBg = document.getElementById("up-bg");
  if (upBg) upBg.onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const dataUrl = await readAsDataUrl(f);
    project.customBackgrounds.push({
      id: "cbg_" + Date.now().toString(36),
      name: f.name.replace(/\.[^.]+$/, ""),
      path: dataUrl,
    });
    persistProject(true);
    renderCenterInspector();
  };
  const upChar = document.getElementById("up-char");
  if (upChar) upChar.onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const dataUrl = await readAsDataUrl(f);
    const label = f.name.replace(/\.[^.]+$/, "");
    let customCh = project.customCharacters[0];
    if (!customCh) {
      customCh = { id: "custom_hero", name: "Custom Character", poses: {} };
      project.customCharacters.push(customCh);
    }
    customCh.poses["pose_" + Date.now().toString(36)] = { label, path: dataUrl };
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
  box.innerHTML = rows || `<div style="opacity:.7">No variables defined.</div>`;

  box.querySelectorAll("[data-dbg-day]").forEach((b) => {
    b.onclick = () => {
      runtime.state.day = Math.max(1, runtime.state.day + Number(b.getAttribute("data-dbg-day")));
      runtime.render();
      renderDebugger();
    };
  });
  box.querySelectorAll("[data-dbg-flag]").forEach((b) => {
    b.onclick = () => {
      const id = b.getAttribute("data-dbg-flag");
      runtime.state.vars[id] = !runtime.state.vars[id];
      runtime.render();
      renderDebugger();
    };
  });
  box.querySelectorAll("[data-dbg-add]").forEach((b) => {
    b.onclick = () => {
      const [id, delta] = b.getAttribute("data-dbg-add").split(":");
      runtime.state.vars[id] = Number(runtime.state.vars[id] || 0) + Number(delta);
      runtime.render();
      renderDebugger();
    };
  });
}

// Topbar & Export Wiring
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
  persistProject(true);
};

document.getElementById("template-sel").onchange = (e) => {
  const key = e.target.value;
  if (!templates[key]) return;
  project = hydrateStarterRefs(JSON.parse(JSON.stringify(templates[key])));
  selectedNodeId = project.entryNode;
  persistProject(false);
  renderAll();
};

document.getElementById("btn-play-start").onclick = () => runtime.resetToTitle();
document.getElementById("btn-play-scene").onclick = () => runtime.startFromNode(selectedNodeId);

document.getElementById("btn-save-json").onclick = () => {
  const slim = JSON.parse(JSON.stringify(project));
  delete slim._starterBgs;
  delete slim._starterChars;
  delete slim._starterProps;
  const blob = new Blob([JSON.stringify(slim, null, 2)], { type: "application/json" });
  triggerDownload(blob, `${(project.title || "cozyvn").toLowerCase().replace(/[^a-z0-9]+/g, "_")}.cozyvn.json`);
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
      alert("Invalid .cozyvn.json project file: " + err.message);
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
    ? `<div style="padding:10px;border-radius:10px;background:#fffbeb;border:1px solid #f59e0b;font-size:12px;color:#92400e;">
        ⚠ ${v.issues.length} notice(s): ${esc(v.issues[0].msg)}
      </div>`
    : `<div style="padding:9px 12px;border-radius:10px;background:#ecfdf5;border:1px solid #10b981;font-size:12px;color:#065f46;font-weight:700;">
        ✓ Story graph verified: ${project.nodes.length} scenes &amp; ${project.endings.length} endings ready for PC, Mobile &amp; Ren'Py export!
      </div>`;
  document.getElementById("chk-pro-mode").checked = Boolean(project.proUnlocked);
  document.getElementById("rpy-preview").textContent = generateRenpyScript(project);
  expModal.classList.add("open");
};
document.getElementById("btn-close-export").onclick = () => expModal.classList.remove("open");
document.getElementById("valid-pill").onclick = () => {
  activeTab = "flow";
  renderLeftPanel();
  renderCenterInspector();
};

document.getElementById("chk-pro-mode").onchange = (e) => {
  project.proUnlocked = e.target.checked;
  persistProject(true);
};

document.getElementById("btn-exp-html5").onclick = async (e) => {
  const btn = e.currentTarget;
  btn.textContent = "Packaging ZIP...";
  try {
    const rtSrc = await fetchRuntimeSource();
    const out = await exportHtml5PwaZip(project, rtSrc, fetchLocalAssetBytes);
    triggerDownload(out.blob, out.filename);
  } finally {
    btn.textContent = "⬇ Download HTML5 + PWA (.zip)";
  }
};

document.getElementById("btn-exp-mobile").onclick = async (e) => {
  const btn = e.currentTarget;
  btn.textContent = "Packaging App ZIP...";
  try {
    const rtSrc = await fetchRuntimeSource();
    const out = await exportCapacitorMobileZip(project, rtSrc, fetchLocalAssetBytes);
    triggerDownload(out.blob, out.filename);
  } finally {
    btn.textContent = "⬇ Download Mobile App Project (.zip)";
  }
};

document.getElementById("btn-exp-renpy").onclick = async (e) => {
  const btn = e.currentTarget;
  btn.textContent = "Generating .rpy ZIP...";
  try {
    const out = await exportRenpyZip(project, fetchLocalAssetBytes);
    triggerDownload(out.blob, out.filename);
  } finally {
    btn.textContent = "⬇ Download Ren'Py Project (.zip)";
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
