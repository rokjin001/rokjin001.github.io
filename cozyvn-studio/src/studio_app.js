/**
 * CozyVN Studio v2.0 — Commercial No-Code Visual Novel, Dating Sim & Stat-Raising Editor
 * Key v2.0 Capabilities:
 *   1. Hierarchical Chapter / Event Folders -> Scene -> Multi-Line Playscript + Live Instant Search
 *   2. Insert Right Below Current Scene/Line + Inline ↑/↓ Reorder + Drag & Drop + Duplicate + 30-Step Undo (Ctrl+Z)
 *   3. 3-Slot Multi-Character Stage (Left / Center / Right) + 2nd Starter Character Ink + 5 Speaker Focus Modes
 *   4. Multi-Line Playscript Editor (Enter auto-adds next line & alternates active stage speakers + Bulk Paste + Auto-Pagination Badge)
 *   5. Inventory Bag & Gift Editor (Gifts boost character affection, Consumables boost stats, Key Items unlock choices/endings)
 *   6. Title Screen & EXTRA / Omake Designer (4 menu layouts, Sakura/Starlight/Snow/Bokeh particles, Settings, Unlockable Bonus Episode)
 *   7. Full-Screen Glassmorphic Character-Tabbed CG Album + BGM Music Room + Custom CG/BGM/SFX/Character Uploaders
 */
import {
  STARTER_ASSETS,
  UI_THEMES,
  createStarterTemplates,
  defaultUiCustomFromTheme,
  defaultTitleConfig,
  getAllScenes,
  migrateProjectToV2,
  validateProject,
} from "./schema_and_templates.js";
import { CozyVNRuntime, RUNTIME_CSS, paginateDialogueText } from "./runtime_player.js";
import { exportHtml5PwaZip, exportCapacitorMobileZip, exportRenpyZip, generateRenpyScript } from "./exporters.js";
import { detectInitialLang, t } from "./i18n.js";

const rtStyle = document.createElement("style");
rtStyle.textContent = RUNTIME_CSS;
document.head.appendChild(rtStyle);

const LS_KEY = "cozyvn_studio_active_project_v2_0";
const LEGACY_LS_KEY = "cozyvn_studio_active_project_v1_1";

let uiLang = detectInitialLang();
const tr = (k, vars) => t(uiLang, k, vars);

const undoStack = [];
const MAX_UNDO = 30;

let project = loadInitialProject();
let activeTab = "scenes"; // "scenes" | "flow" | "stats" | "endings" | "ui" | "assets"
let selectedSceneId = project.entryNode || getAllScenes(project)[0]?.id || "";
let searchQuery = "";
let dragSceneId = "";
let viewportMode = project.defaultViewport || "mobile";

function hydrateStarterRefs(rawProj) {
  const proj = migrateProjectToV2(rawProj);
  proj._starterBgs = STARTER_ASSETS.backgrounds;
  proj._starterCgs = STARTER_ASSETS.cgs;
  proj._starterChars = STARTER_ASSETS.characters;
  proj._starterProps = STARTER_ASSETS.props;
  proj._starterBgm = STARTER_ASSETS.bgm;
  proj._starterSfx = STARTER_ASSETS.sfx;

  proj.customBackgrounds = proj.customBackgrounds || [];
  proj.customCgs = proj.customCgs || [];
  proj.customCharacters = proj.customCharacters || [];
  proj.customProps = proj.customProps || [];
  proj.customBgm = proj.customBgm || [];
  proj.customSfx = proj.customSfx || [];
  proj.items = proj.items || [];
  proj.variables = proj.variables || [];
  proj.endings = proj.endings || [];
  proj.lang = proj.lang || uiLang;
  if (!proj.uiCustom) proj.uiCustom = defaultUiCustomFromTheme(proj.theme || "sakura_otome");
  proj.titleConfig = { ...defaultTitleConfig(), ...(proj.titleConfig || {}) };
  return proj;
}

function slimCloneProject(proj = project) {
  const slim = JSON.parse(JSON.stringify(proj));
  delete slim._starterBgs;
  delete slim._starterCgs;
  delete slim._starterChars;
  delete slim._starterProps;
  delete slim._starterBgm;
  delete slim._starterSfx;
  return slim;
}

function pushUndoSnapshot() {
  undoStack.push(JSON.stringify(slimCloneProject(project)));
  if (undoStack.length > MAX_UNDO) undoStack.shift();
  syncUndoBtn();
}

function syncUndoBtn() {
  const btn = document.getElementById("btn-undo");
  if (btn) btn.disabled = undoStack.length === 0;
}

function performUndo() {
  if (!undoStack.length) return;
  const raw = undoStack.pop();
  project = hydrateStarterRefs(JSON.parse(raw));
  const scenes = getAllScenes(project);
  if (!scenes.some((s) => s.id === selectedSceneId)) {
    selectedSceneId = project.entryNode || scenes[0]?.id || "";
  }
  syncUndoBtn();
  persistProject(true);
  renderAll();
}

function loadInitialProject() {
  try {
    const rawV2 = localStorage.getItem(LS_KEY);
    if (rawV2) return hydrateStarterRefs(JSON.parse(rawV2));
    // Note: intentionally load fresh v2.0 dual-character Mochi & Ink showcase on first v2.0 visit;
    // users can still load any v1.x saved .json via 📂 Load (auto-migrated via migrateProjectToV2).
  } catch {}
  const tpls = createStarterTemplates(uiLang);
  return hydrateStarterRefs(JSON.parse(JSON.stringify(tpls.cozy_cafe_romance)));
}

function persistProject(keepPreviewNode = true) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(slimCloneProject(project)));
  } catch {}
  updateValidationBadge();
  if (typeof runtime !== "undefined") {
    runtime.updateProject(project, keepPreviewNode);
  }
  renderDebugger();
}

const deviceFrame = document.getElementById("device-frame");
const runtime = new CozyVNRuntime(deviceFrame, project, {
  themes: UI_THEMES,
  onStateChange: (st) => renderDebugger(st),
});

// Pre-unlock starter CGs on first studio boot so creators immediately see populated character CG tabs in EXTRA preview
(function ensureStarterPreviewCgsUnlocked() {
  try {
    const k = runtime.cgKey;
    if (!localStorage.getItem(k)) {
      localStorage.setItem(k, JSON.stringify(["cg_mochi_sakura_letter", "cg_ink_starlight_tea"]));
      runtime.render();
    }
  } catch {}
})();

function allBackgrounds() { return [...(project.customBackgrounds || []), ...STARTER_ASSETS.backgrounds]; }
function allCgs() { return [...(project.customCgs || []), ...STARTER_ASSETS.cgs]; }
function allCharacters() { return [...(project.customCharacters || []), ...STARTER_ASSETS.characters]; }
function allProps() { return [...STARTER_ASSETS.props, ...(project.customProps || [])]; }
function allBgm() { return [...(project.customBgm || []), ...STARTER_ASSETS.bgm]; }
function allSfx() { return [...STARTER_ASSETS.sfx, ...(project.customSfx || [])]; }

function charDisplayName(ch) {
  if (!ch) return "";
  if (uiLang === "ko" && ch.koName) return ch.koName;
  if (uiLang === "ja" && ch.jaName) return ch.jaName;
  return ch.name;
}

function findSceneContext(sceneId) {
  for (let cIdx = 0; cIdx < (project.chapters || []).length; cIdx++) {
    const ch = project.chapters[cIdx];
    const sIdx = (ch.scenes || []).findIndex((s) => s.id === sceneId);
    if (sIdx !== -1) return { chapter: ch, chapterIdx: cIdx, scene: ch.scenes[sIdx], sceneIdx: sIdx };
  }
  return null;
}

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
  document.documentElement.lang = uiLang;
  document.getElementById("lang-sel").value = uiLang;
  document.getElementById("lbl-brand-sub").textContent = tr("brandSub");
  document.getElementById("opt-tpl1").textContent = tr("tpl1");
  document.getElementById("opt-tpl2").textContent = tr("tpl2");
  document.getElementById("opt-tpl3").textContent = tr("tpl3");
  document.getElementById("vp-mobile").textContent = tr("vpMobile");
  document.getElementById("vp-desktop").textContent = tr("vpDesktop");
  document.getElementById("btn-undo").textContent = tr("undoBtn");
  document.getElementById("btn-save-json").textContent = tr("saveJson");
  document.getElementById("lbl-load-json").textContent = tr("loadJson");
  document.getElementById("btn-open-export").textContent = tr("exportBtn");

  document.getElementById("tab-btn-scenes").textContent = tr("tabScenes");
  document.getElementById("tab-btn-flow").textContent = tr("tabFlow");
  document.getElementById("tab-btn-stats").textContent = tr("tabStats");
  document.getElementById("tab-btn-endings").textContent = tr("tabEndings");
  document.getElementById("tab-btn-ui").textContent = tr("tabTitleUi");
  document.getElementById("tab-btn-assets").textContent = tr("tabAssets");

  document.getElementById("lbl-live-stage").textContent = tr("liveStage");
  document.getElementById("btn-play-start").textContent = tr("fromTitle");
  document.getElementById("btn-play-scene").textContent = tr("testScene");
  document.getElementById("btn-play-omake").textContent = tr("openOmakeBtn");
  document.getElementById("lbl-debugger-title").textContent = tr("debuggerTitle");
  syncUndoBtn();
}

function updateValidationBadge() {
  const res = validateProject(project);
  const pill = document.getElementById("valid-pill");
  if (!pill) return;
  if (res.issues.length === 0) {
    pill.className = "valid-pill ok";
    pill.textContent = tr("validOk", { n: res.sceneCount });
    pill.title = "0 issues";
  } else {
    pill.className = "valid-pill warn";
    pill.textContent = tr("validWarn", { n: res.issues.length });
    pill.title = res.issues.map((i) => `[${i.level.toUpperCase()}] ${i.msg}`).join("\n");
  }
}

function renderAll() {
  syncStaticChromeLabels();
  document.getElementById("theme-sel").value = project.theme || "sakura_otome";
  setViewport(project.defaultViewport || "mobile");
  renderLeftPanel();
  renderCenterInspector();
  updateValidationBadge();
  renderDebugger();
}

/* ============================================================================
 * LEFT PANEL: CHAPTER FOLDERS, SEARCH, INSERT BELOW, REORDER & DRAG-AND-DROP
 * ============================================================================ */
function sceneMatchesQuery(sc, q) {
  if (!q) return true;
  const needle = q.toLowerCase();
  if ((sc.title || "").toLowerCase().includes(needle)) return true;
  if ((sc.id || "").toLowerCase().includes(needle)) return true;
  for (const ln of sc.lines || []) {
    if ((ln.speaker || "").toLowerCase().includes(needle)) return true;
    if ((ln.text || "").toLowerCase().includes(needle)) return true;
  }
  for (const ch of sc.choices || []) {
    if ((ch.text || "").toLowerCase().includes(needle)) return true;
  }
  return false;
}

function renderLeftPanel() {
  const box = document.getElementById("left-body");
  document.querySelectorAll("#left-tabs button").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === activeTab);
  });

  if (activeTab === "scenes") {
    const chaptersHtml = (project.chapters || []).map((ch, cIdx) => {
      const visibleScenes = (ch.scenes || []).filter((sc) => sceneMatchesQuery(sc, searchQuery));
      const isCollapsed = Boolean(ch.collapsed) && !searchQuery;

      const scenesHtml = isCollapsed
        ? ""
        : `<div class="chapter-scenes" data-drop-chapter="${ch.id}">` +
          (visibleScenes.map((sc) => {
            const firstLine = sc.lines?.[0];
            const previewTxt = firstLine
              ? `${firstLine.speaker ? firstLine.speaker + ": " : ""}${(firstLine.text || "").replace(/\s*\/\/\s*/g, " ")}`
              : sc.outcomeType === "ending_check"
              ? "🏆 Multi-Ending Evaluation"
              : "";
            const badgeClass = `b-${sc.outcomeType || "next"}`;
            const badgeLabel =
              sc.outcomeType === "choice"
                ? `CHOICE (${(sc.choices || []).length})`
                : sc.outcomeType === "schedule_day"
                ? "7-DAY"
                : sc.outcomeType === "ending_check"
                ? "ENDING"
                : "SCENE";
            return `
              <div class="scene-item ${sc.id === selectedSceneId ? "active" : ""}"
                   draggable="true"
                   data-select-scene="${sc.id}"
                   data-drag-scene="${sc.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                  <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
                    <span class="scene-badge ${badgeClass}">${badgeLabel}</span>
                    <span style="font-size:10px;color:var(--muted);font-weight:800;">💬 ${(sc.lines || []).length}</span>
                    ${sc.cgId ? `<span style="font-size:10px;font-weight:800;color:#7c3aed;">🖼️ CG</span>` : ""}
                    ${sc.bgmId ? `<span style="font-size:10px;font-weight:800;color:#db2777;">🎵</span>` : ""}
                    ${project.entryNode === sc.id ? `<span style="font-size:10px;font-weight:900;color:#15803d;">★ START</span>` : ""}
                  </div>
                  <div style="display:flex;gap:2px;" data-stop-click="1">
                    <button class="icon-mini" title="Move Up" data-move-scene="${sc.id}:-1">↑</button>
                    <button class="icon-mini" title="Move Down" data-move-scene="${sc.id}:1">↓</button>
                    <button class="icon-mini" title="Duplicate Scene Below" data-dup-scene="${sc.id}">⧉</button>
                  </div>
                </div>
                <strong style="font-size:12px;">${esc(sc.title || sc.id)}</strong>
                <span style="font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${esc(previewTxt)}
                </span>
              </div>
            `;
          }).join("") || `<div style="font-size:11px;color:var(--muted);padding:4px 6px;">${searchQuery ? "검색 결과 없음" : "비어 있는 챕터 (+ 버튼으로 장면 추가)"}</div>`) +
          `</div>`;

      return `
        <div class="chapter-box">
          <div class="chapter-head" data-toggle-ch="${ch.id}">
            <div class="chapter-title-row">
              <span>${isCollapsed ? "▸" : "▾"}</span>
              <span class="chapter-dot" style="background:${ch.color || "#f497b6"}"></span>
              <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(ch.title)}</span>
              <span style="font-size:10.5px;color:var(--muted);">(${(ch.scenes || []).length})</span>
            </div>
            <div class="chapter-tools" data-stop-click="1">
              <button class="icon-mini" title="Add Scene to Chapter" data-add-in-ch="${ch.id}">＋</button>
              <button class="icon-mini" title="Rename Chapter" data-ren-ch="${ch.id}">✎</button>
              ${project.chapters.length > 1 ? `<button class="icon-mini" title="Delete Empty/Merge Chapter" data-del-ch="${cIdx}">✕</button>` : ""}
            </div>
          </div>
          ${scenesHtml}
        </div>
      `;
    }).join("");

    box.innerHTML = `
      <input type="search" id="scene-search-inp" class="search-input" placeholder="${esc(tr("searchPh"))}" value="${esc(searchQuery)}" />
      <button class="btn btn-primary" id="btn-insert-below" style="width:100%;">${esc(tr("insertBelow"))}</button>
      <button class="btn" id="btn-add-chapter" style="width:100%;">${esc(tr("addChapter"))}</button>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:2px;">
        ${chaptersHtml}
      </div>
    `;

    const searchInp = box.querySelector("#scene-search-inp");
    searchInp.oninput = (e) => {
      const pos = e.target.selectionStart;
      searchQuery = e.target.value;
      renderLeftPanel();
      const again = document.getElementById("scene-search-inp");
      if (again) {
        again.focus();
        try { again.setSelectionRange(pos, pos); } catch {}
      }
    };

    box.querySelector("#btn-insert-below").onclick = () => insertSceneRightBelow();
    box.querySelector("#btn-add-chapter").onclick = () => addNewChapter();

    box.querySelectorAll("[data-stop-click]").forEach((el) => {
      el.addEventListener("click", (e) => e.stopPropagation());
    });

    box.querySelectorAll("[data-toggle-ch]").forEach((hd) => {
      hd.onclick = () => {
        const ch = project.chapters.find((c) => c.id === hd.getAttribute("data-toggle-ch"));
        if (ch) {
          ch.collapsed = !ch.collapsed;
          persistProject(true);
          renderLeftPanel();
        }
      };
    });

    box.querySelectorAll("[data-add-in-ch]").forEach((b) => {
      b.onclick = () => insertSceneRightBelow(b.getAttribute("data-add-in-ch"));
    });

    box.querySelectorAll("[data-ren-ch]").forEach((b) => {
      b.onclick = () => {
        const ch = project.chapters.find((c) => c.id === b.getAttribute("data-ren-ch"));
        if (!ch) return;
        const nv = prompt(uiLang === "ko" ? "챕터 / 이벤트 폴더 이름:" : "Chapter / Event Folder Title:", ch.title);
        if (nv && nv.trim()) {
          pushUndoSnapshot();
          ch.title = nv.trim();
          persistProject(true);
          renderLeftPanel();
        }
      };
    });

    box.querySelectorAll("[data-del-ch]").forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.getAttribute("data-del-ch"));
        if (project.chapters.length <= 1) return;
        pushUndoSnapshot();
        const removed = project.chapters.splice(idx, 1)[0];
        if (removed?.scenes?.length) {
          const targetCh = project.chapters[Math.max(0, idx - 1)];
          targetCh.scenes.push(...removed.scenes);
        }
        persistProject(true);
        renderLeftPanel();
      };
    });

    box.querySelectorAll("[data-select-scene]").forEach((el) => {
      el.onclick = () => {
        selectedSceneId = el.getAttribute("data-select-scene");
        renderLeftPanel();
        renderCenterInspector();
      };
    });

    box.querySelectorAll("[data-move-scene]").forEach((b) => {
      b.onclick = () => {
        const [sid, dirStr] = b.getAttribute("data-move-scene").split(":");
        moveSceneRelative(sid, Number(dirStr));
      };
    });

    box.querySelectorAll("[data-dup-scene]").forEach((b) => {
      b.onclick = () => duplicateSceneBelow(b.getAttribute("data-dup-scene"));
    });

    // HTML5 Drag-and-Drop Reordering Across Scenes & Chapters
    box.querySelectorAll("[data-drag-scene]").forEach((el) => {
      el.addEventListener("dragstart", (e) => {
        dragSceneId = el.getAttribute("data-drag-scene");
        e.dataTransfer.effectAllowed = "move";
      });
      el.addEventListener("dragover", (e) => {
        e.preventDefault();
        el.classList.add("drag-over");
      });
      el.addEventListener("dragleave", () => el.classList.remove("drag-over"));
      el.addEventListener("drop", (e) => {
        e.preventDefault();
        el.classList.remove("drag-over");
        const targetId = el.getAttribute("data-drag-scene");
        if (dragSceneId && targetId && dragSceneId !== targetId) {
          reorderDraggedScene(dragSceneId, targetId);
        }
        dragSceneId = "";
      });
    });
  } else if (activeTab === "flow") {
    const scenes = getAllScenes(project);
    box.innerHTML = `
      <div style="font-size:12px;color:var(--muted);line-height:1.5;">
        ${uiLang === "ko" ? `전체 <b>${project.chapters.length}개 챕터 · ${scenes.length}개 장면</b>의 연결 구조입니다. 노드를 클릭하면 해당 장면을 편집·시연합니다.` : `${project.chapters.length} chapters · ${scenes.length} scenes. Click any node to edit & preview.`}
      </div>
    `;
  } else if (activeTab === "stats") {
    box.innerHTML = `
      <button class="btn btn-primary" id="btn-add-item-left">${esc(tr("addItemBtn"))}</button>
      <button class="btn" id="btn-add-aff">+ ♥ ${uiLang === "ko" ? "공략 호감도 추가" : "Add Affection"}</button>
      <button class="btn" id="btn-add-stat">+ 📊 ${uiLang === "ko" ? "육성 스탯 추가" : "Add Stat"}</button>
      <button class="btn" id="btn-add-flag">+ 🚩 ${uiLang === "ko" ? "스토리 플래그 추가" : "Add Flag"}</button>
      <div style="margin-top:8px;display:flex;flex-direction:column;gap:5px;">
        <div style="font-size:11px;font-weight:800;color:var(--muted);">🎒 ${uiLang === "ko" ? "등록된 가방 아이템" : "Bag Items"} (${project.items.length})</div>
        ${project.items.map((it) => `
          <div class="scene-item" style="flex-direction:row;align-items:center;gap:8px;">
            ${it.icon ? `<img src="${esc(it.icon)}" style="width:26px;height:26px;object-fit:contain;" />` : "🎁"}
            <div style="min-width:0;">
              <strong style="font-size:12px;display:block;">${esc(it.name)}</strong>
              <span style="font-size:10.5px;color:var(--muted);">${esc(it.kind)} · ×${it.initialCount ?? 0}</span>
            </div>
          </div>
        `).join("")}
      </div>
    `;
    box.querySelector("#btn-add-item-left").onclick = () => addNewBagItem();
    box.querySelector("#btn-add-aff").onclick = () => addVariable("affection");
    box.querySelector("#btn-add-stat").onclick = () => addVariable("stat");
    box.querySelector("#btn-add-flag").onclick = () => addVariable("flag");
  } else if (activeTab === "endings") {
    box.innerHTML = `
      <button class="btn btn-primary" id="btn-add-ending">+ 🏆 ${uiLang === "ko" ? "새 멀티 엔딩 추가" : "Add Ending"}</button>
      <div style="margin-top:6px;display:flex;flex-direction:column;gap:6px;">
        ${project.endings.map((e, i) => `
          <div class="scene-item">
            <strong style="font-size:12px;">#${i + 1} ${esc(e.title)}</strong>
            <span style="font-size:10.5px;color:var(--muted);">
              ${(e.conditions || []).length} cond${e.requireItemId ? " · 🔑 Item" : ""}${e.cgId ? " · 🖼️ CG" : ""}
            </span>
          </div>
        `).join("")}
      </div>
    `;
    box.querySelector("#btn-add-ending").onclick = () => {
      pushUndoSnapshot();
      project.endings.splice(Math.max(0, project.endings.length - 1), 0, {
        id: "end_" + Date.now().toString(36),
        title: uiLang === "ko" ? "스페셜 히든 엔딩" : "SPECIAL HIDDEN ENDING",
        badge: "✨ Special",
        bg: "bg_starlight",
        cgId: "",
        charId: "mochi",
        pose: "wink_letter",
        speaker: charDisplayName(allCharacters()[0]),
        text: uiLang === "ko" ? "특별한 조건과 선물을 달성해 히든 엔딩이 열렸습니다!" : "Secret conditions met! Hidden ending unlocked!",
        requireItemId: "",
        conditions: project.variables[0] ? [{ varId: project.variables[0].id, op: "gte", value: 60 }] : [],
      });
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  } else if (activeTab === "ui") {
    box.innerHTML = `
      <button class="btn btn-primary" id="btn-preview-title-left">🏠 ${uiLang === "ko" ? "우측에 타이틀 즉시 보기" : "Preview Title Screen"}</button>
      <button class="btn" id="btn-preview-omake-left">🌟 ${uiLang === "ko" ? "오마케(CG·BGM) 열기" : "Preview EXTRA Room"}</button>
      <button class="btn" id="btn-reset-ui">↺ ${uiLang === "ko" ? "현재 테마 기본값 복원" : "Reset Theme Style"}</button>
    `;
    box.querySelector("#btn-preview-title-left").onclick = () => runtime.resetToTitle();
    box.querySelector("#btn-preview-omake-left").onclick = () => runtime.openOmakeDirectly("cgs");
    box.querySelector("#btn-reset-ui").onclick = () => {
      pushUndoSnapshot();
      project.uiCustom = defaultUiCustomFromTheme(project.theme || "sakura_otome");
      persistProject(true);
      renderCenterInspector();
    };
  } else if (activeTab === "assets") {
    box.innerHTML = `
      <button class="btn btn-primary" id="btn-unlock-all-cgs">🔓 ${uiLang === "ko" ? "모든 CG·특전 해금 상태로 테스트" : "Unlock All CGs for Test"}</button>
      <a href="https://itch.io/s/246117/cozy-cat-vn-rpg-complete-game-dev-bundle-30-off" target="_blank" rel="noopener" class="btn" style="text-decoration:none;text-align:center;margin-top:6px;">🍡 Cozy Cat 16-Pose &amp; UI Bundle (-30%) ↗</a>
      <a href="https://siamnya001gmailcom.itch.io/cozy-rpg-vn-icons-pack" target="_blank" rel="noopener" class="btn" style="text-decoration:none;text-align:center;">🍓 Free 64 Watercolor Icons (CC0) ↗</a>
    `;
    box.querySelector("#btn-unlock-all-cgs").onclick = () => {
      for (const cg of allCgs()) runtime.markUnlocked(runtime.cgKey, cg.id);
      for (const e of project.endings || []) runtime.markUnlocked(runtime.galleryKey, e.id);
      runtime.openOmakeDirectly("cgs");
    };
  }
}

/* ============================================================================
 * SCENE & CHAPTER INSERTION / REORDERING OPERATIONS
 * ============================================================================ */
function addNewChapter() {
  pushUndoSnapshot();
  const palette = ["#f497b6", "#a78bfa", "#60a5fa", "#34d399", "#fbbf24"];
  const idx = project.chapters.length + 1;
  const chId = "ch_" + Date.now().toString(36);
  const scId = "s_" + (Date.now() + 1).toString(36);
  const firstChar = allCharacters()[0];
  project.chapters.push({
    id: chId,
    title: uiLang === "ko" ? `📁 ${idx}장. 새 이벤트 챕터` : uiLang === "ja" ? `📁 第${idx}章 新イベント` : `📁 Ch ${idx}. New Event Folder`,
    color: palette[(idx - 1) % palette.length],
    collapsed: false,
    scenes: [
      {
        id: scId,
        title: uiLang === "ko" ? `${idx}-1. 새 장면` : `${idx}-1. New Scene`,
        bg: "bg_cafe",
        bgmId: "bgm_cafe",
        cgId: "",
        propId: "none",
        stage: {
          left: firstChar ? { charId: firstChar.id, pose: Object.keys(firstChar.poses)[0] || "neutral" } : null,
          center: null,
          right: null,
        },
        lines: [
          {
            id: "ln_" + Date.now().toString(36),
            speakerId: firstChar?.id || "",
            speaker: charDisplayName(firstChar),
            poseChange: "",
            sfxId: "none",
            text: uiLang === "ko" ? "새로운 챕터의 첫 대사입니다!" : "First line of the new chapter!",
          },
        ],
        outcomeType: "next",
        next: "",
        choices: [],
        actions: [],
      },
    ],
  });
  selectedSceneId = scId;
  persistProject(true);
  renderLeftPanel();
  renderCenterInspector();
}

function insertSceneRightBelow(forceChapterId = "") {
  pushUndoSnapshot();
  let targetCh = project.chapters[0];
  let insertIdx = targetCh.scenes.length;
  let refScene = null;

  if (forceChapterId) {
    targetCh = project.chapters.find((c) => c.id === forceChapterId) || targetCh;
    targetCh.collapsed = false;
    insertIdx = targetCh.scenes.length;
    refScene = targetCh.scenes[targetCh.scenes.length - 1] || getAllScenes(project)[0];
  } else {
    const ctx = findSceneContext(selectedSceneId);
    if (ctx) {
      targetCh = ctx.chapter;
      targetCh.collapsed = false;
      insertIdx = ctx.sceneIdx + 1; // RIGHT BELOW CURRENT SCENE!
      refScene = ctx.scene;
    }
  }

  const newId = "s_" + Date.now().toString(36);
  const inheritedStage = refScene?.stage
    ? JSON.parse(JSON.stringify(refScene.stage))
    : { left: { charId: "mochi", pose: "neutral" }, center: null, right: null };

  const activeCharId = inheritedStage.left?.charId || inheritedStage.center?.charId || inheritedStage.right?.charId || "mochi";
  const activeChar = allCharacters().find((c) => c.id === activeCharId) || allCharacters()[0];

  // Re-thread linear 'next' chain automatically if refScene pointed linearly
  const oldNext = refScene?.outcomeType === "next" ? refScene.next : "";

  const newScene = {
    id: newId,
    title: uiLang === "ko" ? `새 장면 (${targetCh.scenes.length + 1})` : `New Scene (${targetCh.scenes.length + 1})`,
    bg: refScene?.bg || "bg_cafe",
    bgmId: refScene?.bgmId || "",
    cgId: "",
    propId: "none",
    stage: inheritedStage,
    lines: [
      {
        id: "ln_" + Date.now().toString(36),
        speakerId: activeChar?.id || "",
        speaker: charDisplayName(activeChar),
        poseChange: "",
        sfxId: "none",
        text: uiLang === "ko" ? "여기에 대사를 입력하세요. (Enter 키로 다음 줄을 바로 추가할 수 있어요!)" : "Type dialogue here. (Press Enter to add the next line right below!)",
      },
    ],
    outcomeType: "next",
    next: oldNext || "",
    choices: [],
    actions: [],
  };

  if (refScene && refScene.outcomeType === "next") {
    refScene.next = newId;
  }

  targetCh.scenes.splice(insertIdx, 0, newScene);
  selectedSceneId = newId;
  persistProject(true);
  renderLeftPanel();
  renderCenterInspector();

  requestAnimationFrame(() => {
    const activeEl = document.querySelector(`[data-select-scene="${newId}"]`);
    if (activeEl) activeEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
}

function duplicateSceneBelow(sceneId) {
  const ctx = findSceneContext(sceneId);
  if (!ctx) return;
  pushUndoSnapshot();
  const copy = JSON.parse(JSON.stringify(ctx.scene));
  copy.id = "s_" + Date.now().toString(36);
  copy.title = `${copy.title} (복사본)`;
  copy.lines = (copy.lines || []).map((l, i) => ({ ...l, id: `ln_${Date.now().toString(36)}_${i}` }));
  ctx.chapter.scenes.splice(ctx.sceneIdx + 1, 0, copy);
  selectedSceneId = copy.id;
  persistProject(true);
  renderLeftPanel();
  renderCenterInspector();
}

function moveSceneRelative(sceneId, delta) {
  const ctx = findSceneContext(sceneId);
  if (!ctx) return;
  const newIdx = ctx.sceneIdx + delta;
  pushUndoSnapshot();
  if (newIdx >= 0 && newIdx < ctx.chapter.scenes.length) {
    const [item] = ctx.chapter.scenes.splice(ctx.sceneIdx, 1);
    ctx.chapter.scenes.splice(newIdx, 0, item);
  } else if (delta < 0 && ctx.chapterIdx > 0) {
    const [item] = ctx.chapter.scenes.splice(ctx.sceneIdx, 1);
    project.chapters[ctx.chapterIdx - 1].scenes.push(item);
  } else if (delta > 0 && ctx.chapterIdx + 1 < project.chapters.length) {
    const [item] = ctx.chapter.scenes.splice(ctx.sceneIdx, 1);
    project.chapters[ctx.chapterIdx + 1].scenes.unshift(item);
  } else {
    undoStack.pop();
    syncUndoBtn();
    return;
  }
  selectedSceneId = sceneId;
  persistProject(true);
  renderLeftPanel();
}

function reorderDraggedScene(srcId, dstId) {
  const src = findSceneContext(srcId);
  const dst = findSceneContext(dstId);
  if (!src || !dst) return;
  pushUndoSnapshot();
  const [moved] = src.chapter.scenes.splice(src.sceneIdx, 1);
  const freshDst = findSceneContext(dstId);
  if (freshDst) {
    freshDst.chapter.scenes.splice(freshDst.sceneIdx, 0, moved);
  } else {
    dst.chapter.scenes.push(moved);
  }
  selectedSceneId = srcId;
  persistProject(true);
  renderLeftPanel();
}

/* ============================================================================
 * CENTER INSPECTOR: 6 TABS
 * ============================================================================ */
function sceneOptionsHtml(selectedId, includeEmptyLabel = "") {
  let html = includeEmptyLabel !== null ? `<option value="">${esc(includeEmptyLabel || "(연결 안 함)")}</option>` : "";
  for (const ch of project.chapters || []) {
    html += `<optgroup label="${esc(ch.title)}">`;
    for (const s of ch.scenes || []) {
      html += `<option value="${esc(s.id)}" ${s.id === selectedId ? "selected" : ""}>${esc(s.title || s.id)}</option>`;
    }
    html += `</optgroup>`;
  }
  return html;
}

function itemOptionsHtml(selectedId, emptyLabel = "(아이템 없음)") {
  return (
    `<option value="">${esc(emptyLabel)}</option>` +
    (project.items || [])
      .map((it) => `<option value="${esc(it.id)}" ${it.id === selectedId ? "selected" : ""}>🎒 ${esc(it.name)}</option>`)
      .join("")
  );
}

function renderCenterInspector() {
  const col = document.getElementById("center-col");
  if (activeTab === "scenes") renderSceneScriptEditor(col);
  else if (activeTab === "flow") renderFlowchartTab(col);
  else if (activeTab === "stats") renderBagAndStatsEditor(col);
  else if (activeTab === "endings") renderEndingsEditor(col);
  else if (activeTab === "ui") renderTitleAndUiDesigner(col);
  else if (activeTab === "assets") renderCgAndAudioManager(col);
}

/* --- TAB 1: SCENE STAGE (3-SLOT) + MULTI-LINE PLAYSCRIPT + OUTCOME --- */
function getActiveStageCharIds(sc) {
  return ["left", "center", "right"]
    .map((sl) => sc.stage?.[sl]?.charId)
    .filter(Boolean);
}

function renderSceneScriptEditor(col) {
  const allSc = getAllScenes(project);
  let ctx = findSceneContext(selectedSceneId);
  if (!ctx && allSc.length) {
    selectedSceneId = allSc[0].id;
    ctx = findSceneContext(selectedSceneId);
  }
  if (!ctx) {
    col.innerHTML = `<div class="card">장면이 없습니다. 좌측에서 장면을 추가해 주세요.</div>`;
    return;
  }
  const sc = ctx.scene;
  sc.stage = sc.stage || { left: null, center: null, right: null };
  sc.lines = sc.lines || [];

  const chars = allCharacters();
  const isMob = (project.defaultViewport || "mobile") === "mobile";
  const fontSz = project.uiCustom?.fontSize || 15;

  const slotCardsHtml = [
    { key: "left", label: tr("slotLeft") },
    { key: "center", label: tr("slotCenter") },
    { key: "right", label: tr("slotRight") },
  ].map(({ key, label }) => {
    const slotObj = sc.stage[key];
    const selChar = slotObj?.charId ? chars.find((c) => c.id === slotObj.charId) : null;
    const poseEntries = selChar ? Object.entries(selChar.poses || {}) : [];
    const curPoseKey = slotObj?.pose && selChar?.poses?.[slotObj.pose] ? slotObj.pose : poseEntries[0]?.[0] || "";
    const thumbPath = selChar && curPoseKey ? selChar.poses[curPoseKey]?.path : "";

    return `
      <div class="slot-card ${selChar ? "occupied" : ""}">
        <div class="slot-head">
          <span>${esc(label)}</span>
          ${selChar ? `<span style="color:${selChar.color || "var(--accent)"};">● ${esc(charDisplayName(selChar))}</span>` : `<span style="color:var(--muted);font-weight:600;">비어 있음</span>`}
        </div>
        <div class="slot-thumb">
          ${thumbPath ? `<img src="${esc(thumbPath)}" alt="${esc(selChar.name)}" />` : `<span style="font-size:11px;color:var(--muted);">—</span>`}
        </div>
        <select data-stage-char="${key}">
          <option value="">(배치 안 함)</option>
          ${chars.map((c) => `<option value="${esc(c.id)}" ${slotObj?.charId === c.id ? "selected" : ""}>${esc(charDisplayName(c))}</option>`).join("")}
        </select>
        ${selChar ? `
          <select data-stage-pose="${key}">
            ${poseEntries.map(([pk, pv]) => `<option value="${esc(pk)}" ${curPoseKey === pk ? "selected" : ""}>${esc(pv.label)}</option>`).join("")}
          </select>
        ` : ""}
      </div>
    `;
  }).join("");

  const linesHtml = sc.lines.map((ln, idx) => {
    const spChar = ln.speakerId ? chars.find((c) => c.id === ln.speakerId) : null;
    const poseOpts = spChar
      ? `<option value="">(표정 유지)</option>` +
        Object.entries(spChar.poses || {})
          .map(([pk, pv]) => `<option value="${esc(pk)}" ${ln.poseChange === pk ? "selected" : ""}>😊 ${esc(pv.label)}</option>`)
          .join("")
      : "";

    const mobPages = paginateDialogueText(ln.text || "", true, fontSz).length;
    const pcPages = paginateDialogueText(ln.text || "", false, fontSz).length;
    const curPages = isMob ? mobPages : pcPages;

    return `
      <div class="line-row" data-line-idx="${idx}">
        <div class="line-top">
          <div class="line-controls-left">
            <span class="line-num">#${idx + 1}</span>
            <select data-ln-spid="${idx}" title="화자 선택 (무대 위 캐릭터 포커스 자동 연동)">
              <option value="" ${!ln.speakerId ? "selected" : ""}>💬 나레이션 / 직접 입력</option>
              ${chars.map((c) => `<option value="${esc(c.id)}" ${ln.speakerId === c.id ? "selected" : ""}>🎤 ${esc(charDisplayName(c))}</option>`).join("")}
            </select>
            <input type="text" data-ln-spname="${idx}" value="${esc(ln.speaker || "")}" placeholder="${uiLang === "ko" ? "표시 이름 (비우면 나레이션)" : "Speaker Name"}" style="width:118px;" />
            ${spChar ? `<select data-ln-pose="${idx}" title="이 대사에서 표정 변경">${poseOpts}</select>` : ""}
            <select data-ln-sfx="${idx}" title="대사 출력 시 효과음">
              ${allSfx().map((sf) => `<option value="${esc(sf.id)}" ${(ln.sfxId || "none") === sf.id ? "selected" : ""}>🔊 ${esc(sf.name)}</option>`).join("")}
            </select>
          </div>
          <div style="display:flex;align-items:center;gap:3px;">
            <span class="page-chip ${curPages > 1 ? "multi" : ""}" data-page-chip="${idx}" title="긴 대사는 대화창 크기에 맞춰 자동으로 다음 페이지로 분할됩니다 (수동 분할: //)">
              ${curPages > 1 ? `📄 자동 ${curPages}페이지 분할` : `📄 1페이지`}
            </span>
            <button class="icon-mini" title="이 대사부터 우측에서 즉시 재생" data-play-line="${idx}">▶</button>
            <button class="icon-mini" title="바로 아래 대사 삽입" data-ins-line="${idx}">＋</button>
            <button class="icon-mini" title="위로 이동" data-mv-line="${idx}:-1">↑</button>
            <button class="icon-mini" title="아래로 이동" data-mv-line="${idx}:1">↓</button>
            <button class="icon-mini" title="줄 삭제" data-del-line="${idx}" style="color:#b91c1c;">✕</button>
          </div>
        </div>
        <textarea class="line-textarea" data-ln-text="${idx}" placeholder="${uiLang === "ko" ? "대사를 입력하세요 (Enter: 다음 대사 줄 추가 & 상대 캐릭터로 자동 교대 · Shift+Enter 또는 //: 수동 페이지 나눔)" : "Type dialogue (Enter: insert next line & alternate speaker · //: manual page split)"}">${esc(ln.text || "")}</textarea>
      </div>
    `;
  }).join("");

  // Outcome Section
  let outcomeDetailHtml = "";
  if (sc.outcomeType === "next") {
    outcomeDetailHtml = `
      <div class="field" style="margin-bottom:0;">
        <label>${uiLang === "ko" ? "이동할 다음 장면" : "Next Target Scene"}</label>
        <select id="sc-next">${sceneOptionsHtml(sc.next, "(엔딩 자동 판정으로 이동)")}</select>
      </div>
    `;
  } else if (sc.outcomeType === "choice") {
    sc.choices = sc.choices || [];
    outcomeDetailHtml = `
      <div style="display:flex;justify-content:flex-end;margin-bottom:8px;">
        <button class="btn btn-primary" id="btn-add-choice">+ ${uiLang === "ko" ? "선택지 추가" : "Add Choice"}</button>
      </div>
      ${sc.choices.map((ch, idx) => `
        <div class="subcard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:12px;">선택지 #${idx + 1}</strong>
            <button class="btn btn-danger" style="padding:2px 8px;font-size:11px;" data-del-choice="${idx}">삭제</button>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>${uiLang === "ko" ? "선택지 문구" : "Choice Button Label"}</label>
              <input type="text" data-ch-text="${idx}" value="${esc(ch.text || "")}" />
            </div>
            <div class="field">
              <label>${uiLang === "ko" ? "선택 시 이동할 장면" : "Jump to Scene"}</label>
              <select data-ch-next="${idx}">${sceneOptionsHtml(ch.next, "(장면 선택)")}</select>
            </div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>🔑 ${uiLang === "ko" ? "선택 조건: 가방에 필요한 아이템 (선택)" : "Requires Bag Item (Optional)"}</label>
              <select data-ch-reqitem="${idx}">${itemOptionsHtml(ch.requireItemId, "(조건 없음)")}</select>
            </div>
            <div class="field">
              <label>🎁 ${uiLang === "ko" ? "선택 보상: 가방에 지급할 아이템 (선택)" : "Grant Bag Item (Optional)"}</label>
              <select data-ch-grantitem="${idx}">${itemOptionsHtml(ch.grantItemId, "(지급 안 함)")}</select>
            </div>
          </div>
          <div style="font-size:11.5px;font-weight:800;color:var(--muted);margin-bottom:5px;">💖 ${uiLang === "ko" ? "호감도 / 스탯 변화 효과" : "Variable Effects"}</div>
          ${(ch.effects || []).map((ef, eIdx) => renderEffectRowHtml(idx, eIdx, ef, "ch")).join("")}
          <button class="btn" style="padding:4px 9px;font-size:11px;" data-add-ch-eff="${idx}">+ ${uiLang === "ko" ? "호감도/스탯 증감 추가" : "Add Stat Effect"}</button>
        </div>
      `).join("")}
    `;
  } else if (sc.outcomeType === "schedule_day") {
    sc.actions = sc.actions || [];
    outcomeDetailHtml = `
      <div class="field">
        <label>📅 ${uiLang === "ko" ? `최종일(Day ${project.calendar?.maxDays || 7}) 종료 후 이동할 장면` : "Scene After Final Day"}</label>
        <select id="sc-after-days">${sceneOptionsHtml(sc.afterMaxDaysNext, "(엔딩 판정 장면 선택)")}</select>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="font-size:12px;">${uiLang === "ko" ? "육성 행동 카드 목록" : "Daily Training Cards"}</strong>
        <button class="btn btn-primary" id="btn-add-sched-act">+ ${uiLang === "ko" ? "행동 카드 추가" : "Add Training Card"}</button>
      </div>
      ${sc.actions.map((act, idx) => `
        <div class="subcard">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <strong style="font-size:12px;">행동 #${idx + 1}</strong>
            <button class="btn btn-danger" style="padding:2px 8px;font-size:11px;" data-del-act="${idx}">삭제</button>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>${uiLang === "ko" ? "버튼 이름" : "Button Label"}</label>
              <input type="text" data-act-text="${idx}" value="${esc(act.text || "")}" />
            </div>
            <div class="field">
              <label>${uiLang === "ko" ? "결과 한 줄 대사" : "Result Dialogue"}</label>
              <input type="text" data-act-res="${idx}" value="${esc(act.resultText || "")}" />
            </div>
          </div>
          ${(act.effects || []).map((ef, eIdx) => renderEffectRowHtml(idx, eIdx, ef, "act")).join("")}
          <button class="btn" style="padding:4px 9px;font-size:11px;" data-add-act-eff="${idx}">+ ${uiLang === "ko" ? "스탯 변화 추가" : "Add Stat Effect"}</button>
        </div>
      `).join("")}
    `;
  } else {
    outcomeDetailHtml = `
      <div style="font-size:12.5px;color:var(--muted);padding:4px 0;">
        🏆 ${uiLang === "ko" ? "이 장면의 대사가 끝나면 [🏆 엔딩] 탭에 등록된 우선순위 조건(호감도·스탯·핵심 아이템)을 검사해 달성한 엔딩 화면과 엔딩 CG를 띄웁니다." : "Evaluates your Endings list top-to-bottom and unlocks the highest-priority matching Ending & CG."}
      </div>
    `;
  }

  col.innerHTML = `
    <!-- Scene Header & Environment -->
    <div class="card">
      <h2>
        <span>🎬 ${esc(ctx.chapter.title)} › ${esc(sc.title || sc.id)}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${project.entryNode === sc.id
            ? `<span class="scene-badge b-ending_check">★ 게임 시작 장면</span>`
            : `<button class="btn" id="btn-make-entry">★ 시작 장면으로 지정</button>`}
          <button class="btn btn-mint" id="btn-test-this-top">▶ 이 장면 테스트</button>
          <button class="btn btn-danger" id="btn-delete-scene">🗑 장면 삭제</button>
        </div>
      </h2>

      <div class="form-grid">
        <div class="field">
          <label>${uiLang === "ko" ? "장면 제목 (목록·분기맵 표시용)" : "Scene Title"}</label>
          <input type="text" id="sc-title" value="${esc(sc.title || "")}" />
        </div>
        <div class="field">
          <label>${uiLang === "ko" ? "소속 챕터 / 이벤트 폴더 이동" : "Chapter Folder"}</label>
          <select id="sc-chapter-move">
            ${project.chapters.map((c) => `<option value="${esc(c.id)}" ${c.id === ctx.chapter.id ? "selected" : ""}>${esc(c.title)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="form-grid">
        <div class="field">
          <label>🏞️ ${uiLang === "ko" ? "배경 (Background)" : "Background"}</label>
          <select id="sc-bg">
            ${allBackgrounds().map((b) => `<option value="${esc(b.id)}" ${sc.bg === b.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>🎵 ${uiLang === "ko" ? "배경음악 (BGM · 장면 진입 시 자동 전환)" : "Scene BGM"}</label>
          <select id="sc-bgm">
            <option value="">(이전 BGM 유지 / 무음)</option>
            ${allBgm().map((m) => `<option value="${esc(m.id)}" ${sc.bgmId === m.id ? "selected" : ""}>🎵 ${esc(m.name)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="form-grid">
        <div class="field" style="margin-bottom:0;">
          <label>🖼️ ${uiLang === "ko" ? "이벤트 CG 컷신 (선택 시 전체화면 일러스트 & 앨범 자동 해금!)" : "Full-Screen Event CG"}</label>
          <select id="sc-cg">
            <option value="">(일반 스탠딩 대화 모드)</option>
            ${allCgs().map((g) => `<option value="${esc(g.id)}" ${sc.cgId === g.id ? "selected" : ""}>🖼️ ${esc(g.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>🍰 ${uiLang === "ko" ? "소품 아이콘 오버레이 (선택)" : "Table/Item Prop"}</label>
          <select id="sc-prop">
            ${allProps().map((p) => `<option value="${esc(p.id)}" ${(sc.propId || "none") === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}
          </select>
        </div>
      </div>
    </div>

    <!-- 3-Slot Multi-Character Stage & Speaker Focus Mode -->
    <div class="card">
      <h2>
        <span>${esc(tr("stageBarTitle"))}</span>
        <div style="display:flex;align-items:center;gap:6px;">
          <label style="font-size:11.5px;color:var(--muted);">${esc(tr("focusModeLabel"))}:</label>
          <select id="proj-focus-mode" style="padding:5px 8px;border-radius:8px;border:1.5px solid var(--accent);font-size:12px;font-weight:800;color:var(--accent);background:#fff8fa;">
            <option value="zoom_dim" ${project.speakerFocusMode === "zoom_dim" ? "selected" : ""}>${esc(tr("focusZoomDim"))}</option>
            <option value="fade_others" ${project.speakerFocusMode === "fade_others" ? "selected" : ""}>${esc(tr("focusFadeOut"))}</option>
            <option value="bounce_dim" ${project.speakerFocusMode === "bounce_dim" ? "selected" : ""}>${esc(tr("focusBounce"))}</option>
            <option value="dim_only" ${project.speakerFocusMode === "dim_only" ? "selected" : ""}>${esc(tr("focusDimOnly"))}</option>
            <option value="none" ${project.speakerFocusMode === "none" ? "selected" : ""}>${esc(tr("focusNone"))}</option>
          </select>
        </div>
      </h2>
      <div class="form-grid-3">${slotCardsHtml}</div>
    </div>

    <!-- Multi-Line Scene Playscript Editor -->
    <div class="card">
      <h2>
        <span>${esc(tr("linesHeader"))}</span>
        <div style="display:flex;gap:6px;">
          <button class="btn" id="btn-bulk-paste">${esc(tr("bulkPasteBtn"))}</button>
          <button class="btn btn-primary" id="btn-add-line-end">${esc(tr("addLineBelow"))}</button>
        </div>
      </h2>
      <div class="line-list">
        ${linesHtml || `<div style="font-size:12px;color:var(--muted);padding:8px;">대사가 없는 판정/분기 장면입니다. 위 버튼을 눌러 대사를 추가할 수 있습니다.</div>`}
      </div>
    </div>

    <!-- End-of-Scene Progression / Branching -->
    <div class="card">
      <h2>
        <span>${esc(tr("endOfSceneHeader"))}</span>
        <select id="sc-outcome-type" style="padding:6px 10px;border-radius:8px;border:1.5px solid var(--border);font-size:12.5px;font-weight:800;">
          <option value="next" ${sc.outcomeType === "next" ? "selected" : ""}>➡ ${esc(tr("outcomeNext"))}</option>
          <option value="choice" ${sc.outcomeType === "choice" ? "selected" : ""}>🔀 ${esc(tr("outcomeChoice"))}</option>
          <option value="schedule_day" ${sc.outcomeType === "schedule_day" ? "selected" : ""}>${esc(tr("outcomeSchedule"))}</option>
          <option value="ending_check" ${sc.outcomeType === "ending_check" ? "selected" : ""}>${esc(tr("outcomeEnding"))}</option>
        </select>
      </h2>
      ${outcomeDetailHtml}
    </div>
  `;

  // Bind Scene Header controls
  const makeEntry = col.querySelector("#btn-make-entry");
  if (makeEntry) {
    makeEntry.onclick = () => {
      pushUndoSnapshot();
      project.entryNode = sc.id;
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  }
  col.querySelector("#btn-test-this-top").onclick = () => runtime.startFromNode(sc.id, 0);
  col.querySelector("#btn-delete-scene").onclick = () => {
    if (getAllScenes(project).length <= 1) return alert("최소 1개의 장면은 남아 있어야 합니다.");
    pushUndoSnapshot();
    ctx.chapter.scenes.splice(ctx.sceneIdx, 1);
    const rem = getAllScenes(project);
    if (project.entryNode === sc.id) project.entryNode = rem[0].id;
    selectedSceneId = rem[Math.min(ctx.sceneIdx, rem.length - 1)].id;
    persistProject(false);
    renderLeftPanel();
    renderCenterInspector();
  };

  col.querySelector("#sc-title").oninput = (e) => {
    sc.title = e.target.value;
    persistProject(true);
    renderLeftPanel();
  };

  col.querySelector("#sc-chapter-move").onchange = (e) => {
    const destCh = project.chapters.find((c) => c.id === e.target.value);
    if (!destCh || destCh.id === ctx.chapter.id) return;
    pushUndoSnapshot();
    ctx.chapter.scenes.splice(ctx.sceneIdx, 1);
    destCh.collapsed = false;
    destCh.scenes.push(sc);
    persistProject(true);
    renderLeftPanel();
    renderCenterInspector();
  };

  col.querySelector("#sc-bg").onchange = (e) => { sc.bg = e.target.value; persistProject(true); runtime.startFromNode(sc.id, runtime.state?.lineIdx || 0); };
  col.querySelector("#sc-bgm").onchange = (e) => { sc.bgmId = e.target.value; persistProject(true); runtime.startFromNode(sc.id, runtime.state?.lineIdx || 0); };
  col.querySelector("#sc-cg").onchange = (e) => { sc.cgId = e.target.value; persistProject(true); renderLeftPanel(); runtime.startFromNode(sc.id, runtime.state?.lineIdx || 0); };
  col.querySelector("#sc-prop").onchange = (e) => { sc.propId = e.target.value; persistProject(true); runtime.startFromNode(sc.id, runtime.state?.lineIdx || 0); };

  // Bind 3-Slot Stage & Focus Mode
  col.querySelector("#proj-focus-mode").onchange = (e) => {
    project.speakerFocusMode = e.target.value;
    persistProject(true);
    runtime.startFromNode(sc.id, Math.min(runtime.state?.lineIdx || 0, Math.max(0, sc.lines.length - 1)));
  };

  col.querySelectorAll("[data-stage-char]").forEach((sel) => {
    sel.onchange = () => {
      pushUndoSnapshot();
      const slot = sel.getAttribute("data-stage-char");
      const cid = sel.value;
      if (!cid) {
        sc.stage[slot] = null;
      } else {
        const chObj = chars.find((c) => c.id === cid);
        const firstPose = Object.keys(chObj?.poses || {})[0] || "neutral";
        sc.stage[slot] = { charId: cid, pose: firstPose };
      }
      persistProject(true);
      renderCenterInspector();
      runtime.startFromNode(sc.id, 0);
    };
  });

  col.querySelectorAll("[data-stage-pose]").forEach((sel) => {
    sel.onchange = () => {
      const slot = sel.getAttribute("data-stage-pose");
      if (sc.stage[slot]) sc.stage[slot].pose = sel.value;
      persistProject(true);
      renderCenterInspector();
      runtime.startFromNode(sc.id, 0);
    };
  });

  // Bind Multi-Line Playscript Rows
  const insertLineAt = (insertIndex, prevSpeakerId = "") => {
    pushUndoSnapshot();
    const stageChars = getActiveStageCharIds(sc);
    let nextCharId = prevSpeakerId;
    if (stageChars.length >= 2 && prevSpeakerId) {
      const pos = stageChars.indexOf(prevSpeakerId);
      nextCharId = stageChars[(pos + 1) % stageChars.length];
    } else if (!nextCharId && stageChars.length) {
      nextCharId = stageChars[0];
    }
    const chObj = chars.find((c) => c.id === nextCharId);
    sc.lines.splice(insertIndex, 0, {
      id: "ln_" + Date.now().toString(36),
      speakerId: chObj?.id || "",
      speaker: chObj ? charDisplayName(chObj) : "",
      poseChange: "",
      sfxId: "none",
      text: "",
    });
    persistProject(true);
    renderLeftPanel();
    renderCenterInspector();
    requestAnimationFrame(() => {
      const ta = col.querySelector(`[data-ln-text="${insertIndex}"]`);
      if (ta) ta.focus();
      runtime.startFromNode(sc.id, insertIndex);
    });
  };

  col.querySelector("#btn-add-line-end").onclick = () => {
    const lastSp = sc.lines[sc.lines.length - 1]?.speakerId || "";
    insertLineAt(sc.lines.length, lastSp);
  };

  col.querySelector("#btn-bulk-paste").onclick = () => openBulkPasteModal(sc);

  col.querySelectorAll("[data-ln-spid]").forEach((sel) => {
    sel.onchange = () => {
      const idx = Number(sel.getAttribute("data-ln-spid"));
      const cid = sel.value;
      sc.lines[idx].speakerId = cid;
      sc.lines[idx].poseChange = "";
      const chObj = chars.find((c) => c.id === cid);
      sc.lines[idx].speaker = chObj ? charDisplayName(chObj) : "";
      persistProject(true);
      renderCenterInspector();
      runtime.startFromNode(sc.id, idx);
    };
  });

  col.querySelectorAll("[data-ln-spname]").forEach((inp) => {
    inp.oninput = () => {
      const idx = Number(inp.getAttribute("data-ln-spname"));
      sc.lines[idx].speaker = inp.value;
      persistProject(true);
    };
  });

  col.querySelectorAll("[data-ln-pose]").forEach((sel) => {
    sel.onchange = () => {
      const idx = Number(sel.getAttribute("data-ln-pose"));
      sc.lines[idx].poseChange = sel.value;
      persistProject(true);
      runtime.startFromNode(sc.id, idx);
    };
  });

  col.querySelectorAll("[data-ln-sfx]").forEach((sel) => {
    sel.onchange = () => {
      const idx = Number(sel.getAttribute("data-ln-sfx"));
      sc.lines[idx].sfxId = sel.value;
      persistProject(true);
      if (sel.value !== "none") runtime.playSfxById(sel.value);
    };
  });

  col.querySelectorAll("[data-ln-text]").forEach((ta) => {
    const idx = Number(ta.getAttribute("data-ln-text"));
    ta.onfocus = () => {
      if (runtime.state?.sceneId !== sc.id || runtime.state?.lineIdx !== idx) {
        runtime.startFromNode(sc.id, idx);
      }
    };
    ta.oninput = () => {
      sc.lines[idx].text = ta.value;
      const pages = paginateDialogueText(ta.value, isMob, fontSz).length;
      const chip = col.querySelector(`[data-page-chip="${idx}"]`);
      if (chip) {
        chip.className = `page-chip ${pages > 1 ? "multi" : ""}`;
        chip.textContent = pages > 1 ? `📄 자동 ${pages}페이지 분할` : `📄 1페이지`;
      }
      persistProject(true);
      renderLeftPanel();
    };
    ta.onkeydown = (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        insertLineAt(idx + 1, sc.lines[idx].speakerId);
      }
    };
  });

  col.querySelectorAll("[data-play-line]").forEach((b) => {
    b.onclick = () => runtime.startFromNode(sc.id, Number(b.getAttribute("data-play-line")));
  });
  col.querySelectorAll("[data-ins-line]").forEach((b) => {
    const idx = Number(b.getAttribute("data-ins-line"));
    b.onclick = () => insertLineAt(idx + 1, sc.lines[idx]?.speakerId || "");
  });
  col.querySelectorAll("[data-mv-line]").forEach((b) => {
    b.onclick = () => {
      const [iStr, dStr] = b.getAttribute("data-mv-line").split(":");
      const idx = Number(iStr);
      const nxt = idx + Number(dStr);
      if (nxt < 0 || nxt >= sc.lines.length) return;
      pushUndoSnapshot();
      const [item] = sc.lines.splice(idx, 1);
      sc.lines.splice(nxt, 0, item);
      persistProject(true);
      renderCenterInspector();
    };
  });
  col.querySelectorAll("[data-del-line]").forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.getAttribute("data-del-line"));
      pushUndoSnapshot();
      sc.lines.splice(idx, 1);
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  });

  // Bind End-of-Scene Outcome Controls
  col.querySelector("#sc-outcome-type").onchange = (e) => {
    pushUndoSnapshot();
    sc.outcomeType = e.target.value;
    if (sc.outcomeType === "choice" && (!sc.choices || !sc.choices.length)) {
      sc.choices = [{ id: "c_" + Date.now().toString(36), text: uiLang === "ko" ? "선택지 1" : "Choice 1", effects: [], next: sc.next || "" }];
    }
    if (sc.outcomeType === "schedule_day") {
      project.calendar.enabled = true;
      if (!sc.actions || !sc.actions.length) {
        sc.actions = [{ id: "a_1", text: "📚 공부하기", resultText: "실력이 올랐다!", effects: [] }];
      }
    }
    persistProject(true);
    renderLeftPanel();
    renderCenterInspector();
  };

  const nextSel = col.querySelector("#sc-next");
  if (nextSel) nextSel.onchange = (e) => { sc.next = e.target.value; persistProject(true); };

  const afterDays = col.querySelector("#sc-after-days");
  if (afterDays) afterDays.onchange = (e) => { sc.afterMaxDaysNext = e.target.value; persistProject(true); };

  const addChoiceBtn = col.querySelector("#btn-add-choice");
  if (addChoiceBtn) {
    addChoiceBtn.onclick = () => {
      pushUndoSnapshot();
      sc.choices.push({
        id: "c_" + Date.now().toString(36),
        text: uiLang === "ko" ? "새 선택지" : "New Choice",
        requireItemId: "",
        grantItemId: "",
        effects: [],
        next: sc.id,
      });
      persistProject(true);
      renderCenterInspector();
    };
  }

  col.querySelectorAll("[data-del-choice]").forEach((b) => {
    b.onclick = () => {
      pushUndoSnapshot();
      sc.choices.splice(Number(b.getAttribute("data-del-choice")), 1);
      persistProject(true);
      renderCenterInspector();
    };
  });
  col.querySelectorAll("[data-ch-text]").forEach((inp) => {
    inp.oninput = () => { sc.choices[Number(inp.getAttribute("data-ch-text"))].text = inp.value; persistProject(true); };
  });
  col.querySelectorAll("[data-ch-next]").forEach((sel) => {
    sel.onchange = () => { sc.choices[Number(sel.getAttribute("data-ch-next"))].next = sel.value; persistProject(true); };
  });
  col.querySelectorAll("[data-ch-reqitem]").forEach((sel) => {
    sel.onchange = () => { sc.choices[Number(sel.getAttribute("data-ch-reqitem"))].requireItemId = sel.value; persistProject(true); };
  });
  col.querySelectorAll("[data-ch-grantitem]").forEach((sel) => {
    sel.onchange = () => { sc.choices[Number(sel.getAttribute("data-ch-grantitem"))].grantItemId = sel.value; persistProject(true); };
  });
  col.querySelectorAll("[data-add-ch-eff]").forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.getAttribute("data-add-ch-eff"));
      if (!project.variables.length) return;
      sc.choices[idx].effects = sc.choices[idx].effects || [];
      sc.choices[idx].effects.push({ varId: project.variables[0].id, op: "add", value: 10 });
      persistProject(true);
      renderCenterInspector();
    };
  });

  const addActBtn = col.querySelector("#btn-add-sched-act");
  if (addActBtn) {
    addActBtn.onclick = () => {
      pushUndoSnapshot();
      sc.actions.push({ id: "act_" + Date.now().toString(36), text: "🍵 휴식하기", resultText: "컨디션이 회복되었다!", effects: [] });
      persistProject(true);
      renderCenterInspector();
    };
  }
  col.querySelectorAll("[data-del-act]").forEach((b) => {
    b.onclick = () => { pushUndoSnapshot(); sc.actions.splice(Number(b.getAttribute("data-del-act")), 1); persistProject(true); renderCenterInspector(); };
  });
  col.querySelectorAll("[data-act-text]").forEach((inp) => {
    inp.oninput = () => { sc.actions[Number(inp.getAttribute("data-act-text"))].text = inp.value; persistProject(true); };
  });
  col.querySelectorAll("[data-act-res]").forEach((inp) => {
    inp.oninput = () => { sc.actions[Number(inp.getAttribute("data-act-res"))].resultText = inp.value; persistProject(true); };
  });
  col.querySelectorAll("[data-add-act-eff]").forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.getAttribute("data-add-act-eff"));
      if (!project.variables.length) return;
      sc.actions[idx].effects = sc.actions[idx].effects || [];
      sc.actions[idx].effects.push({ varId: project.variables[0].id, op: "add", value: 10 });
      persistProject(true);
      renderCenterInspector();
    };
  });

  bindEffectRows(col, sc);
}

function renderEffectRowHtml(parentIdx, effIdx, ef, prefix) {
  return `
    <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;">
      <select data-eff-var="${prefix}:${parentIdx}:${effIdx}" style="flex:1;padding:5px;border-radius:7px;border:1px solid var(--border);">
        ${project.variables.map((v) => `<option value="${esc(v.id)}" ${v.id === ef.varId ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
      </select>
      <select data-eff-op="${prefix}:${parentIdx}:${effIdx}" style="padding:5px;border-radius:7px;border:1px solid var(--border);">
        <option value="add" ${ef.op === "add" ? "selected" : ""}>+ 증감</option>
        <option value="set" ${ef.op === "set" ? "selected" : ""}>= 고정</option>
      </select>
      <input type="text" data-eff-val="${prefix}:${parentIdx}:${effIdx}" value="${esc(String(ef.value))}" style="width:68px;padding:5px;border-radius:7px;border:1px solid var(--border);" />
      <button class="btn btn-danger" style="padding:3px 7px;" data-eff-del="${prefix}:${parentIdx}:${effIdx}">✕</button>
    </div>
  `;
}

function bindEffectRows(col, sc) {
  const getList = (prefix, pIdx) => (prefix === "ch" ? sc.choices[pIdx].effects : sc.actions[pIdx].effects);
  col.querySelectorAll("[data-eff-var]").forEach((el) => {
    el.onchange = () => {
      const [p, pi, ei] = el.getAttribute("data-eff-var").split(":");
      getList(p, Number(pi))[Number(ei)].varId = el.value;
      persistProject(true);
    };
  });
  col.querySelectorAll("[data-eff-op]").forEach((el) => {
    el.onchange = () => {
      const [p, pi, ei] = el.getAttribute("data-eff-op").split(":");
      getList(p, Number(pi))[Number(ei)].op = el.value;
      persistProject(true);
    };
  });
  col.querySelectorAll("[data-eff-val]").forEach((el) => {
    el.oninput = () => {
      const [p, pi, ei] = el.getAttribute("data-eff-val").split(":");
      const raw = el.value.trim();
      getList(p, Number(pi))[Number(ei)].value = raw === "true" ? true : raw === "false" ? false : Number(raw) || 0;
      persistProject(true);
    };
  });
  col.querySelectorAll("[data-eff-del]").forEach((el) => {
    el.onclick = () => {
      const [p, pi, ei] = el.getAttribute("data-eff-del").split(":");
      getList(p, Number(pi)).splice(Number(ei), 1);
      persistProject(true);
      renderCenterInspector();
    };
  });
}

/* --- BULK SCRIPT PASTE MODAL --- */
let bulkTargetScene = null;
function openBulkPasteModal(sc) {
  bulkTargetScene = sc;
  document.getElementById("bulk-paste-modal").classList.add("open");
  document.getElementById("bulk-paste-textarea").focus();
}

document.getElementById("btn-close-bulk").onclick = () => document.getElementById("bulk-paste-modal").classList.remove("open");
document.getElementById("btn-cancel-bulk").onclick = () => document.getElementById("bulk-paste-modal").classList.remove("open");
document.getElementById("btn-confirm-bulk").onclick = () => {
  const raw = document.getElementById("bulk-paste-textarea").value.trim();
  if (!raw || !bulkTargetScene) {
    document.getElementById("bulk-paste-modal").classList.remove("open");
    return;
  }
  pushUndoSnapshot();
  const chars = allCharacters();
  const rows = raw.split(/\r?\n/).map((r) => r.trim()).filter(Boolean);
  for (const row of rows) {
    const m = row.match(/^([^:：]{1,24})\s*[:：]\s*(.+)$/);
    if (m) {
      const rawName = m[1].trim();
      const body = m[2].trim();
      const matched = chars.find((c) =>
        [c.id, c.name, c.koName, c.jaName].filter(Boolean).some((n) => n.toLowerCase() === rawName.toLowerCase())
      );
      bulkTargetScene.lines.push({
        id: "ln_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
        speakerId: matched?.id || "",
        speaker: matched ? charDisplayName(matched) : rawName,
        poseChange: "",
        sfxId: "none",
        text: body,
      });
    } else {
      bulkTargetScene.lines.push({
        id: "ln_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
        speakerId: "",
        speaker: "",
        poseChange: "",
        sfxId: "none",
        text: row,
      });
    }
  }
  document.getElementById("bulk-paste-textarea").value = "";
  document.getElementById("bulk-paste-modal").classList.remove("open");
  persistProject(true);
  renderLeftPanel();
  renderCenterInspector();
};

/* --- TAB 2: VISUAL ROUTE FLOWCHART --- */
function renderFlowchartTab(col) {
  const rows = [];
  for (const ch of project.chapters || []) {
    for (const sc of ch.scenes || []) {
      rows.push({ ch, sc });
    }
  }
  const indexMap = new Map(rows.map((r, i) => [r.sc.id, i]));
  const boxW = 300;
  const boxH = 58;
  const gapY = 30;
  const svgH = Math.max(280, rows.length * (boxH + gapY) + 50);

  let edgesSvg = "";
  rows.forEach(({ sc }, i) => {
    const y1 = 24 + i * (boxH + gapY) + boxH;
    const targets = [];
    if (sc.outcomeType === "next" && sc.next) targets.push({ to: sc.next, color: "#64748b" });
    if (sc.outcomeType === "choice") (sc.choices || []).forEach((c) => c.next && targets.push({ to: c.next, color: "#db2777" }));
    if (sc.outcomeType === "schedule_day" && sc.afterMaxDaysNext) targets.push({ to: sc.afterMaxDaysNext, color: "#d97706" });

    targets.forEach((t, tIdx) => {
      const j = indexMap.get(t.to);
      if (j === undefined) return;
      const y2 = 24 + j * (boxH + gapY);
      const x1 = 190 + (tIdx - 0.5) * 18;
      if (j === i + 1) {
        edgesSvg += `<line x1="${x1}" y1="${y1}" x2="${x1}" y2="${y2}" stroke="${t.color}" stroke-width="2.2" marker-end="url(#arrow)" />`;
      } else {
        const curveX = 375 + (tIdx % 3) * 26;
        edgesSvg += `<path d="M ${40 + boxW} ${y1 - 20} C ${curveX} ${y1 - 20}, ${curveX} ${y2 + 20}, ${40 + boxW} ${y2 + 20}" fill="none" stroke="${t.color}" stroke-width="2" stroke-dasharray="${j < i ? "4 3" : "none"}" marker-end="url(#arrow)" />`;
      }
    });
  });

  const boxesSvg = rows.map(({ ch, sc }, i) => {
    const y = 24 + i * (boxH + gapY);
    const active = sc.id === selectedSceneId;
    return `
      <g class="flow-node" data-jump="${esc(sc.id)}" style="cursor:pointer">
        <rect x="40" y="${y}" width="${boxW}" height="${boxH}" rx="12" fill="${active ? "#fdebf0" : "#ffffff"}" stroke="${active ? "#c95d75" : ch.color || "#c8b29e"}" stroke-width="${active ? 3 : 2}" />
        <text x="54" y="${y + 21}" font-size="10.5" font-weight="800" fill="#846858">${esc(ch.title.slice(0, 18))} · 💬 ${(sc.lines || []).length}${sc.cgId ? " · 🖼️ CG" : ""}</text>
        <text x="54" y="${y + 42}" font-size="12.5" font-weight="800" fill="#3b281e">${esc((sc.title || sc.id).slice(0, 30))}</text>
      </g>
    `;
  }).join("");

  col.innerHTML = `
    <div class="card">
      <h2>🗺️ ${uiLang === "ko" ? "전체 챕터 · 분기 플로우차트 (노드 클릭 시 편집·재생)" : "Interactive Story Route Map"}</h2>
      <div style="overflow:auto;background:#faf4ee;border-radius:12px;border:1px solid var(--border);padding:10px;">
        <svg width="470" height="${svgH}" viewBox="0 0 470 ${svgH}">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#c95d75" />
            </marker>
          </defs>
          ${edgesSvg}
          ${boxesSvg}
        </svg>
      </div>
    </div>
  `;

  col.querySelectorAll("[data-jump]").forEach((g) => {
    g.onclick = () => {
      selectedSceneId = g.getAttribute("data-jump");
      activeTab = "scenes";
      renderLeftPanel();
      renderCenterInspector();
      runtime.startFromNode(selectedSceneId, 0);
    };
  });
}

/* --- TAB 3: INVENTORY BAG & GIFT SYSTEM + STATS / CALENDAR --- */
function addNewBagItem() {
  pushUndoSnapshot();
  const firstIcon = STARTER_ASSETS.itemIcons[0]?.path || "assets/items/06_strawberry_shortcake.png";
  project.items.push({
    id: "item_" + Date.now().toString(36),
    name: uiLang === "ko" ? "수제 마카롱 선물상자" : "Pastel Macaron Gift",
    desc: uiLang === "ko" ? "선물하면 호감도가 +20 오르는 달콤한 디저트" : "Sweet gift (+20 Affection)",
    icon: firstIcon,
    kind: "gift", // "gift" | "consumable" | "key"
    favCharId: "mochi",
    giftBonus: 20,
    targetVar: project.variables[0]?.id || "",
    statBonus: 15,
    initialCount: 1,
  });
  persistProject(false);
  renderLeftPanel();
  renderCenterInspector();
}

function addVariable(type) {
  pushUndoSnapshot();
  const id = `${type}_${Date.now().toString(36)}`;
  project.variables.push({
    id,
    label: type === "affection" ? "New ♥" : type === "flag" ? "Quest Flag" : "Charm",
    type,
    initial: type === "flag" ? false : 10,
    min: 0,
    max: 100,
    showInHud: true,
    color: type === "affection" ? "#ec4899" : "#3b82f6",
  });
  persistProject(false);
  renderLeftPanel();
  renderCenterInspector();
}

function renderBagAndStatsEditor(col) {
  const cal = project.calendar || { enabled: false, startDay: 1, maxDays: 7, labelPrefix: "Day" };
  const chars = allCharacters();

  col.innerHTML = `
    <!-- Inventory Bag & Gift System -->
    <div class="card">
      <h2>
        <span>${esc(tr("bagSectionTitle"))}</span>
        <button class="btn btn-primary" id="btn-add-item-main">${esc(tr("addItemBtn"))}</button>
      </h2>
      <p style="font-size:12px;color:var(--muted);margin-bottom:10px;">
        ${uiLang === "ko"
          ? "플레이어가 게임 중 상단 <b>[🎒 가방]</b> 버튼을 열어 무대 위 캐릭터에게 <b>선물(호감도 상승)</b>하거나, <b>육성 포션(스탯 상승)</b>을 복용하거나, <b>핵심 열쇠/단서</b>로 잠긴 선택지·엔딩을 열 수 있습니다!"
          : "Players can open 🎒 Bag in-game to gift items to characters (+Affection), use stat consumables, or unlock key-item choices & endings!"}
      </p>
      ${(project.items || []).map((it, idx) => `
        <div class="subcard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <img src="${esc(it.icon || STARTER_ASSETS.itemIcons[0].path)}" style="width:38px;height:38px;object-fit:contain;background:#fff;border-radius:9px;padding:3px;border:1px solid var(--border);" />
              <strong>#${idx + 1} ${esc(it.name)}</strong>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <label class="btn" style="padding:4px 8px;font-size:11px;">
                📤 커스텀 아이콘 PNG
                <input type="file" accept="image/*" data-item-upload="${idx}" style="display:none;" />
              </label>
              <button class="btn btn-danger" style="padding:3px 8px;font-size:11px;" data-del-item="${idx}">삭제</button>
            </div>
          </div>
          <div class="form-grid-3">
            <div class="field">
              <label>${uiLang === "ko" ? "아이템 이름" : "Item Name"}</label>
              <input type="text" data-it-name="${idx}" value="${esc(it.name)}" />
            </div>
            <div class="field">
              <label>${uiLang === "ko" ? "내장 수채화 아이콘 선택" : "Preset Watercolor Icon"}</label>
              <select data-it-ico="${idx}">
                ${STARTER_ASSETS.itemIcons.map((ic) => `<option value="${esc(ic.path)}" ${it.icon === ic.path ? "selected" : ""}>${esc(ic.name)}</option>`).join("")}
                ${it.icon?.startsWith("data:") ? `<option value="${esc(it.icon)}" selected>✨ 업로드한 커스텀 아이콘</option>` : ""}
              </select>
            </div>
            <div class="field">
              <label>${uiLang === "ko" ? "아이템 분류 & 시작 보유 수량" : "Item Kind & Initial Qty"}</label>
              <div style="display:flex;gap:5px;">
                <select data-it-kind="${idx}" style="flex:1;">
                  <option value="gift" ${it.kind === "gift" ? "selected" : ""}>🎁 공략 캐릭터 선물</option>
                  <option value="consumable" ${it.kind === "consumable" ? "selected" : ""}>🧪 육성 스탯 소모품</option>
                  <option value="key" ${it.kind === "key" ? "selected" : ""}>🔑 핵심 단서 / 열쇠</option>
                </select>
                <input type="number" min="0" max="99" data-it-qty="${idx}" value="${Number(it.initialCount ?? 1)}" style="width:64px;" title="시작 보유 개수" />
              </div>
            </div>
          </div>
          <div class="form-grid">
            <div class="field" style="margin-bottom:0;">
              <label>${uiLang === "ko" ? "가방 설명 문구" : "Description"}</label>
              <input type="text" data-it-desc="${idx}" value="${esc(it.desc || "")}" />
            </div>
            ${it.kind === "gift" ? `
              <div class="field" style="margin-bottom:0;">
                <label>♥ ${uiLang === "ko" ? "가장 좋아하는 캐릭터 & 선물 호감도 보너스" : "Favorite Character & Bonus"}</label>
                <div style="display:flex;gap:6px;">
                  <select data-it-fav="${idx}" style="flex:1;">
                    ${chars.map((c) => `<option value="${esc(c.id)}" ${it.favCharId === c.id ? "selected" : ""}>${esc(charDisplayName(c))}</option>`).join("")}
                  </select>
                  <input type="number" data-it-gbonus="${idx}" value="${Number(it.giftBonus ?? 25)}" style="width:74px;" />
                </div>
              </div>
            ` : it.kind === "consumable" ? `
              <div class="field" style="margin-bottom:0;">
                <label>📊 ${uiLang === "ko" ? "상승할 스탯 & 수치" : "Target Stat & Bonus"}</label>
                <div style="display:flex;gap:6px;">
                  <select data-it-tvar="${idx}" style="flex:1;">
                    ${project.variables.filter((v) => v.type !== "flag").map((v) => `<option value="${esc(v.id)}" ${it.targetVar === v.id ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
                  </select>
                  <input type="number" data-it-sbonus="${idx}" value="${Number(it.statBonus ?? 15)}" style="width:74px;" />
                </div>
              </div>
            ` : `
              <div class="field" style="margin-bottom:0;">
                <label>🔑 ${uiLang === "ko" ? "용도 안내" : "Key Item Usage"}</label>
                <input type="text" disabled value="선택지 또는 엔딩의 [필요 아이템] 조건에서 지정 가능" />
              </div>
            `}
          </div>
        </div>
      `).join("")}
    </div>

    <!-- Calendar & Variables -->
    <div class="card">
      <h2>📅 ${uiLang === "ko" ? "육성 시뮬레이션 캘린더 (Day 카운터)" : "Day / Turn Calendar"}</h2>
      <div class="form-grid">
        <div class="field">
          <label><input type="checkbox" id="cal-en" ${cal.enabled ? "checked" : ""} /> 상단 HUD에 날짜 표시</label>
        </div>
        <div class="field">
          <label>${uiLang === "ko" ? "최대 육성 일수 (Max Days)" : "Max Days"}</label>
          <input type="number" id="cal-max" value="${cal.maxDays || 7}" />
        </div>
      </div>
    </div>

    <div class="card">
      <h2>💖 ${uiLang === "ko" ? "호감도 · 육성 스탯 · 플래그 변수" : "Affection, Stats & Flags"}</h2>
      ${project.variables.map((v, idx) => `
        <div class="subcard">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <strong>${esc(v.label)} (<code>${esc(v.id)}</code>)</strong>
            <button class="btn btn-danger" style="padding:2px 8px;font-size:11px;" data-del-var="${idx}">삭제</button>
          </div>
          <div class="form-grid">
            <div class="field"><label>표시 이름</label><input type="text" data-v-lbl="${idx}" value="${esc(v.label)}" /></div>
            <div class="field">
              <label>초기값</label>
              ${v.type === "flag"
                ? `<select data-v-init="${idx}"><option value="false" ${!v.initial ? "selected" : ""}>False</option><option value="true" ${v.initial ? "selected" : ""}>True</option></select>`
                : `<input type="number" data-v-init="${idx}" value="${v.initial}" />`}
            </div>
          </div>
          <div style="display:flex;gap:14px;align-items:center;">
            <label style="font-size:12px;font-weight:700;"><input type="checkbox" data-v-hud="${idx}" ${v.showInHud ? "checked" : ""} /> 상단 HUD 바에 표시</label>
            ${v.type !== "flag" ? `<label style="font-size:12px;font-weight:700;">게이지 색상 <input type="color" data-v-col="${idx}" value="${v.color || "#ec4899"}" /></label>` : ""}
          </div>
        </div>
      `).join("")}
    </div>
  `;

  col.querySelector("#btn-add-item-main").onclick = () => addNewBagItem();
  col.querySelectorAll("[data-del-item]").forEach((b) => {
    b.onclick = () => {
      pushUndoSnapshot();
      project.items.splice(Number(b.getAttribute("data-del-item")), 1);
      persistProject(false);
      renderLeftPanel();
      renderCenterInspector();
    };
  });
  col.querySelectorAll("[data-it-name]").forEach((inp) => {
    inp.oninput = () => { project.items[Number(inp.getAttribute("data-it-name"))].name = inp.value; persistProject(true); renderLeftPanel(); };
  });
  col.querySelectorAll("[data-it-ico]").forEach((sel) => {
    sel.onchange = () => { project.items[Number(sel.getAttribute("data-it-ico"))].icon = sel.value; persistProject(true); renderLeftPanel(); renderCenterInspector(); };
  });
  col.querySelectorAll("[data-item-upload]").forEach((inp) => {
    inp.onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const idx = Number(inp.getAttribute("data-item-upload"));
      project.items[idx].icon = await fileToDataUrl(f);
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  });
  col.querySelectorAll("[data-it-kind]").forEach((sel) => {
    sel.onchange = () => { project.items[Number(sel.getAttribute("data-it-kind"))].kind = sel.value; persistProject(true); renderLeftPanel(); renderCenterInspector(); };
  });
  col.querySelectorAll("[data-it-qty]").forEach((inp) => {
    inp.oninput = () => { project.items[Number(inp.getAttribute("data-it-qty"))].initialCount = Number(inp.value) || 0; persistProject(false); renderLeftPanel(); };
  });
  col.querySelectorAll("[data-it-desc]").forEach((inp) => {
    inp.oninput = () => { project.items[Number(inp.getAttribute("data-it-desc"))].desc = inp.value; persistProject(true); };
  });
  col.querySelectorAll("[data-it-fav]").forEach((sel) => {
    sel.onchange = () => { project.items[Number(sel.getAttribute("data-it-fav"))].favCharId = sel.value; persistProject(true); };
  });
  col.querySelectorAll("[data-it-gbonus]").forEach((inp) => {
    inp.oninput = () => { project.items[Number(inp.getAttribute("data-it-gbonus"))].giftBonus = Number(inp.value) || 10; persistProject(true); };
  });
  col.querySelectorAll("[data-it-tvar]").forEach((sel) => {
    sel.onchange = () => { project.items[Number(sel.getAttribute("data-it-tvar"))].targetVar = sel.value; persistProject(true); };
  });
  col.querySelectorAll("[data-it-sbonus]").forEach((inp) => {
    inp.oninput = () => { project.items[Number(inp.getAttribute("data-it-sbonus"))].statBonus = Number(inp.value) || 10; persistProject(true); };
  });

  col.querySelector("#cal-en").onchange = (e) => { project.calendar.enabled = e.target.checked; persistProject(true); };
  col.querySelector("#cal-max").oninput = (e) => { project.calendar.maxDays = Math.max(1, Number(e.target.value) || 7); persistProject(true); };

  col.querySelectorAll("[data-v-lbl]").forEach((inp) => {
    inp.oninput = () => { project.variables[Number(inp.getAttribute("data-v-lbl"))].label = inp.value; persistProject(true); };
  });
  col.querySelectorAll("[data-v-init]").forEach((inp) => {
    inp.onchange = () => {
      const v = project.variables[Number(inp.getAttribute("data-v-init"))];
      v.initial = v.type === "flag" ? inp.value === "true" : Number(inp.value) || 0;
      persistProject(false);
    };
  });
  col.querySelectorAll("[data-v-hud]").forEach((chk) => {
    chk.onchange = () => { project.variables[Number(chk.getAttribute("data-v-hud"))].showInHud = chk.checked; persistProject(true); };
  });
  col.querySelectorAll("[data-v-col]").forEach((inp) => {
    inp.oninput = () => { project.variables[Number(inp.getAttribute("data-v-col"))].color = inp.value; persistProject(true); };
  });
  col.querySelectorAll("[data-del-var]").forEach((btn) => {
    btn.onclick = () => {
      pushUndoSnapshot();
      project.variables.splice(Number(btn.getAttribute("data-del-var")), 1);
      persistProject(false);
      renderLeftPanel();
      renderCenterInspector();
    };
  });
}

/* --- TAB 4: MULTI-ENDINGS EDITOR (WITH ITEM & CG SUPPORT) --- */
function renderEndingsEditor(col) {
  col.innerHTML = `
    <div class="card">
      <h2>🏆 ${uiLang === "ko" ? "멀티 엔딩 우선순위 빌더 (위에서 아래 순서로 조건 판정)" : "Priority Multi-Ending Builder"}</h2>
      ${project.endings.map((end, idx) => `
        <div class="subcard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong>#${idx + 1} — ${esc(end.title)}</strong>
            <div style="display:flex;gap:4px;">
              ${idx > 0 ? `<button class="btn" style="padding:2px 7px;" data-end-up="${idx}">↑</button>` : ""}
              <button class="btn btn-danger" style="padding:2px 8px;" data-end-del="${idx}">삭제</button>
            </div>
          </div>
          <div class="form-grid">
            <div class="field"><label>엔딩 제목</label><input type="text" data-end-title="${idx}" value="${esc(end.title)}" /></div>
            <div class="field"><label>배지 태그</label><input type="text" data-end-badge="${idx}" value="${esc(end.badge || "")}" /></div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>🖼️ 엔딩 전용 이벤트 CG (달성 시 앨범 해금)</label>
              <select data-end-cg="${idx}">
                <option value="">(일반 배경 사용)</option>
                ${allCgs().map((g) => `<option value="${esc(g.id)}" ${end.cgId === g.id ? "selected" : ""}>🖼️ ${esc(g.name)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label>🔑 필요 가방 아이템 조건 (선택)</label>
              <select data-end-reqitem="${idx}">${itemOptionsHtml(end.requireItemId, "(아이템 필요 없음)")}</select>
            </div>
          </div>
          <div class="field"><label>엔딩 에필로그 대사</label><textarea data-end-text="${idx}">${esc(end.text || "")}</textarea></div>
          <div style="font-size:11.5px;font-weight:800;color:var(--muted);margin-bottom:6px;">해금 수치 조건 (비워 두면 기본 노멀 엔딩이 됩니다):</div>
          ${(end.conditions || []).map((c, cIdx) => `
            <div style="display:flex;gap:6px;margin-bottom:6px;">
              <select data-ec-var="${idx}:${cIdx}" style="flex:1;padding:5px;border-radius:7px;border:1px solid var(--border);">
                ${project.variables.map((v) => `<option value="${esc(v.id)}" ${v.id === c.varId ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
              </select>
              <select data-ec-op="${idx}:${cIdx}" style="padding:5px;border-radius:7px;border:1px solid var(--border);">
                <option value="gte" ${c.op === "gte" ? "selected" : ""}>&gt;= 이상</option>
                <option value="lte" ${c.op === "lte" ? "selected" : ""}>&lt;= 이하</option>
                <option value="eq" ${c.op === "eq" ? "selected" : ""}>== 일치</option>
              </select>
              <input type="text" data-ec-val="${idx}:${cIdx}" value="${esc(String(c.value))}" style="width:74px;padding:5px;border-radius:7px;border:1px solid var(--border);" />
              <button class="btn btn-danger" style="padding:3px 7px;" data-ec-del="${idx}:${cIdx}">✕</button>
            </div>
          `).join("")}
          <button class="btn" style="padding:4px 9px;font-size:11px;" data-ec-add="${idx}">+ 수치 조건 추가</button>
        </div>
      `).join("")}
    </div>
  `;

  col.querySelectorAll("[data-end-title]").forEach((el) => {
    el.oninput = () => { project.endings[Number(el.getAttribute("data-end-title"))].title = el.value; persistProject(true); renderLeftPanel(); };
  });
  col.querySelectorAll("[data-end-badge]").forEach((el) => {
    el.oninput = () => { project.endings[Number(el.getAttribute("data-end-badge"))].badge = el.value; persistProject(true); };
  });
  col.querySelectorAll("[data-end-cg]").forEach((el) => {
    el.onchange = () => { project.endings[Number(el.getAttribute("data-end-cg"))].cgId = el.value; persistProject(true); renderLeftPanel(); };
  });
  col.querySelectorAll("[data-end-reqitem]").forEach((el) => {
    el.onchange = () => { project.endings[Number(el.getAttribute("data-end-reqitem"))].requireItemId = el.value; persistProject(true); renderLeftPanel(); };
  });
  col.querySelectorAll("[data-end-text]").forEach((el) => {
    el.oninput = () => { project.endings[Number(el.getAttribute("data-end-text"))].text = el.value; persistProject(true); };
  });
  col.querySelectorAll("[data-end-up]").forEach((btn) => {
    btn.onclick = () => {
      pushUndoSnapshot();
      const i = Number(btn.getAttribute("data-end-up"));
      [project.endings[i - 1], project.endings[i]] = [project.endings[i], project.endings[i - 1]];
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  });
  col.querySelectorAll("[data-end-del]").forEach((btn) => {
    btn.onclick = () => {
      if (project.endings.length <= 1) return;
      pushUndoSnapshot();
      project.endings.splice(Number(btn.getAttribute("data-end-del")), 1);
      persistProject(true);
      renderLeftPanel();
      renderCenterInspector();
    };
  });
  col.querySelectorAll("[data-ec-add]").forEach((btn) => {
    btn.onclick = () => {
      if (!project.variables.length) return;
      const i = Number(btn.getAttribute("data-ec-add"));
      project.endings[i].conditions = project.endings[i].conditions || [];
      project.endings[i].conditions.push({ varId: project.variables[0].id, op: "gte", value: 60 });
      persistProject(true);
      renderCenterInspector();
    };
  });
  col.querySelectorAll("[data-ec-var]").forEach((el) => {
    el.onchange = () => {
      const [ei, ci] = el.getAttribute("data-ec-var").split(":").map(Number);
      project.endings[ei].conditions[ci].varId = el.value;
      persistProject(true);
    };
  });
  col.querySelectorAll("[data-ec-op]").forEach((el) => {
    el.onchange = () => {
      const [ei, ci] = el.getAttribute("data-ec-op").split(":").map(Number);
      project.endings[ei].conditions[ci].op = el.value;
      persistProject(true);
    };
  });
  col.querySelectorAll("[data-ec-val]").forEach((el) => {
    el.oninput = () => {
      const [ei, ci] = el.getAttribute("data-ec-val").split(":").map(Number);
      const raw = el.value.trim();
      project.endings[ei].conditions[ci].value = raw === "true" ? true : raw === "false" ? false : Number(raw) || 0;
      persistProject(true);
    };
  });
  col.querySelectorAll("[data-ec-del]").forEach((el) => {
    el.onclick = () => {
      const [ei, ci] = el.getAttribute("data-ec-del").split(":").map(Number);
      project.endings[ei].conditions.splice(ci, 1);
      persistProject(true);
      renderCenterInspector();
    };
  });
}

/* --- TAB 5: TITLE SCREEN, PARTICLES, OMAKE BONUS & UI SKIN DESIGNER --- */
function renderTitleAndUiDesigner(col) {
  project.titleConfig = { ...defaultTitleConfig(), ...(project.titleConfig || {}) };
  if (!project.uiCustom) project.uiCustom = defaultUiCustomFromTheme(project.theme || "sakura_otome");
  const tc = project.titleConfig;
  const u = project.uiCustom;

  col.innerHTML = `
    <div class="card">
      <h2>
        <span>${esc(tr("titleDesignerHeader"))}</span>
        <button class="btn btn-mint" id="btn-show-title-now">🏠 타이틀 화면 즉시 미리보기</button>
      </h2>
      <div class="form-grid">
        <div class="field">
          <label>${uiLang === "ko" ? "게임 타이틀 제목" : "Game Title"}</label>
          <input type="text" id="meta-title" value="${esc(project.title || "")}" />
        </div>
        <div class="field">
          <label>${uiLang === "ko" ? "상단 서브타이틀 / 캐치프레이즈" : "Subtitle"}</label>
          <input type="text" id="meta-sub" value="${esc(project.subtitle || "")}" />
        </div>
      </div>

      <div class="form-grid-3">
        <div class="field">
          <label>🖼️ ${uiLang === "ko" ? "타이틀 배경 일러스트" : "Title Background"}</label>
          <select id="tc-bg">
            ${allBackgrounds().map((b) => `<option value="${esc(b.id)}" ${tc.bgId === b.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
            ${allCgs().map((g) => `<option value="${esc(g.id)}" ${tc.bgId === g.id ? "selected" : ""}>🖼️ CG: ${esc(g.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>📐 ${esc(tr("titleLayoutLabel"))}</label>
          <select id="tc-layout">
            <option value="center_card" ${tc.layout === "center_card" ? "selected" : ""}>중앙 카드형 (클래식 미연시)</option>
            <option value="bottom_bar" ${tc.layout === "bottom_bar" ? "selected" : ""}>하단 가로 바 (일러스트 강조)</option>
            <option value="left_col" ${tc.layout === "left_col" ? "selected" : ""}>좌측 사이드 메뉴</option>
            <option value="right_col" ${tc.layout === "right_col" ? "selected" : ""}>우측 사이드 메뉴</option>
          </select>
        </div>
        <div class="field">
          <label>✨ ${esc(tr("titleParticleLabel"))}</label>
          <select id="tc-ptc">
            <option value="sakura" ${tc.particleFx === "sakura" ? "selected" : ""}>🌸 흩날리는 벚꽃잎 (Sakura)</option>
            <option value="stars" ${tc.particleFx === "stars" ? "selected" : ""}>✨ 반짝이는 별빛 (Starlight)</option>
            <option value="snow" ${tc.particleFx === "snow" ? "selected" : ""}>❄️ 포근한 첫눈 (Snow)</option>
            <option value="bokeh" ${tc.particleFx === "bokeh" ? "selected" : ""}>🫧 따스한 빛망울 (Bokeh)</option>
            <option value="none" ${tc.particleFx === "none" ? "selected" : ""}>효과 없음</option>
          </select>
        </div>
      </div>

      <div class="form-grid">
        <div class="subcard" style="margin-bottom:0;">
          <strong style="font-size:12px;display:block;margin-bottom:5px;">🎨 전용 타이틀 키아트 배경 업로드 (PNG/JPG)</strong>
          <input type="file" id="up-title-bg" accept="image/*" style="font-size:11.5px;width:100%;" />
          ${tc.customBgImage ? `<button class="btn btn-danger" id="clr-title-bg" style="margin-top:6px;padding:3px 8px;font-size:11px;">✕ 커스텀 배경 제거</button>` : ""}
        </div>
        <div class="subcard" style="margin-bottom:0;">
          <strong style="font-size:12px;display:block;margin-bottom:5px;">🏷️ 타이틀 게임 로고 투명 PNG 업로드</strong>
          <input type="file" id="up-logo-png" accept="image/*" style="font-size:11.5px;width:100%;" />
          ${u.customLogoImage ? `<button class="btn btn-danger" id="clr-logo-png" style="margin-top:6px;padding:3px 8px;font-size:11px;">✕ 로고 제거</button>` : ""}
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:7px;margin-top:12px;">
        <label style="font-size:12.5px;font-weight:700;"><input type="checkbox" id="tc-continue" ${tc.showContinue !== false ? "checked" : ""} /> 📂 타이틀에 '이어하기 (Save/Load)' 버튼 표시</label>
        <label style="font-size:12.5px;font-weight:700;"><input type="checkbox" id="tc-omake" ${tc.showExtra !== false ? "checked" : ""} /> ${esc(tr("showOmakeToggle"))}</label>
        <label style="font-size:12.5px;font-weight:700;"><input type="checkbox" id="tc-settings" ${tc.showSettings !== false ? "checked" : ""} /> ${esc(tr("showSettingsToggle"))}</label>
      </div>

      <div class="field" style="margin-top:12px;margin-bottom:0;">
        <label>${esc(tr("omakeBonusSceneLabel"))}</label>
        <select id="tc-bonus-scene">${sceneOptionsHtml(tc.omakeBonusSceneId, "(특전 보너스 에피소드 사용 안 함)")}</select>
      </div>
    </div>

    <!-- Dialogue Box Customizer -->
    <div class="card">
      <h2>${esc(tr("uiHeader"))}</h2>
      <div class="form-grid">
        <div class="field"><label>대화창 배경 색상</label><input type="color" id="ui-box-hex" value="${esc(u.boxHex || "#fff5f9")}" style="height:38px;" /></div>
        <div class="field"><label>대화창 불투명도 (<span id="lbl-alpha">${u.boxAlpha ?? 94}</span>%)</label><input type="range" id="ui-box-alpha" min="35" max="100" value="${u.boxAlpha ?? 94}" /></div>
        <div class="field"><label>테두리 색상</label><input type="color" id="ui-border-col" value="${esc(u.boxBorder || "#d47494")}" style="height:38px;" /></div>
        <div class="field"><label>모서리 둥글기 (<span id="lbl-rad">${u.borderRadius ?? 20}</span>px)</label><input type="range" id="ui-rad" min="0" max="32" value="${u.borderRadius ?? 20}" /></div>
        <div class="field"><label>이름표 배지 배경색</label><input type="color" id="ui-name-bg" value="${esc(u.nameBg || "#f497b6")}" style="height:38px;" /></div>
        <div class="field"><label>포인트 강조색</label><input type="color" id="ui-accent" value="${esc(u.accent || "#db4c7e")}" style="height:38px;" /></div>
        <div class="field"><label>대사 글자 색상</label><input type="color" id="ui-txt-col" value="${esc(u.textColor || "#4a2233")}" style="height:38px;" /></div>
        <div class="field"><label>대사 글자 크기 (<span id="lbl-fs">${u.fontSize ?? 15}</span>px)</label><input type="range" id="ui-fs" min="13" max="20" value="${u.fontSize ?? 15}" /></div>
      </div>
      <div class="form-grid">
        <div class="field" style="margin-bottom:0;">
          <label>폰트 분위기</label>
          <select id="ui-font">
            <option value="rounded" ${u.fontFamily === "rounded" ? "selected" : ""}>동글동글 귀여운 미연시체 (Rounded)</option>
            <option value="sans" ${u.fontFamily === "sans" ? "selected" : ""}>깔끔한 현대 고딕체 (Sans)</option>
            <option value="serif" ${u.fontFamily === "serif" ? "selected" : ""}>감성 문학 명조체 (Serif)</option>
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>커스텀 대화창 스킨 PNG 업로드 (선택)</label>
          <input type="file" id="up-frame-png" accept="image/*" style="font-size:11.5px;" />
        </div>
      </div>
    </div>
  `;

  col.querySelector("#btn-show-title-now").onclick = () => runtime.resetToTitle();
  col.querySelector("#meta-title").oninput = (e) => { project.title = e.target.value; persistProject(true); runtime.resetToTitle(); };
  col.querySelector("#meta-sub").oninput = (e) => { project.subtitle = e.target.value; persistProject(true); runtime.resetToTitle(); };

  col.querySelector("#tc-bg").onchange = (e) => {
    const val = e.target.value;
    const cgMatch = allCgs().find((g) => g.id === val);
    tc.bgId = val;
    if (cgMatch) tc.customBgImage = cgMatch.path;
    else tc.customBgImage = "";
    persistProject(true);
    runtime.resetToTitle();
  };
  col.querySelector("#tc-layout").onchange = (e) => { tc.layout = e.target.value; persistProject(true); runtime.resetToTitle(); };
  col.querySelector("#tc-ptc").onchange = (e) => { tc.particleFx = e.target.value; persistProject(true); runtime.resetToTitle(); };
  col.querySelector("#tc-continue").onchange = (e) => { tc.showContinue = e.target.checked; persistProject(true); runtime.resetToTitle(); };
  col.querySelector("#tc-omake").onchange = (e) => { tc.showExtra = e.target.checked; persistProject(true); runtime.resetToTitle(); };
  col.querySelector("#tc-settings").onchange = (e) => { tc.showSettings = e.target.checked; persistProject(true); runtime.resetToTitle(); };
  col.querySelector("#tc-bonus-scene").onchange = (e) => { tc.omakeBonusSceneId = e.target.value; persistProject(true); };

  col.querySelector("#up-title-bg").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    tc.customBgImage = await fileToDataUrl(f);
    persistProject(true);
    renderCenterInspector();
    runtime.resetToTitle();
  };
  const clrTitleBg = col.querySelector("#clr-title-bg");
  if (clrTitleBg) clrTitleBg.onclick = () => { tc.customBgImage = ""; persistProject(true); renderCenterInspector(); runtime.resetToTitle(); };

  col.querySelector("#up-logo-png").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    u.customLogoImage = await fileToDataUrl(f);
    persistProject(true);
    renderCenterInspector();
    runtime.resetToTitle();
  };
  const clrLogo = col.querySelector("#clr-logo-png");
  if (clrLogo) clrLogo.onclick = () => { u.customLogoImage = ""; persistProject(true); renderCenterInspector(); runtime.resetToTitle(); };

  const bindUi = (id, key, isNum = false, lblId = "") => {
    col.querySelector(id).oninput = (e) => {
      u[key] = isNum ? Number(e.target.value) : e.target.value;
      if (lblId) col.querySelector(lblId).textContent = u[key];
      persistProject(true);
    };
  };
  bindUi("#ui-box-hex", "boxHex");
  bindUi("#ui-box-alpha", "boxAlpha", true, "#lbl-alpha");
  bindUi("#ui-border-col", "boxBorder");
  bindUi("#ui-rad", "borderRadius", true, "#lbl-rad");
  bindUi("#ui-name-bg", "nameBg");
  bindUi("#ui-accent", "accent");
  bindUi("#ui-txt-col", "textColor");
  bindUi("#ui-fs", "fontSize", true, "#lbl-fs");
  col.querySelector("#ui-font").onchange = (e) => { u.fontFamily = e.target.value; persistProject(true); };
  col.querySelector("#up-frame-png").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    u.customFrameImage = await fileToDataUrl(f);
    persistProject(true);
  };
}

/* --- TAB 6: CHARACTER-TAGGED CG ALBUM, BGM/SFX & CUSTOM CHARACTER UPLOADER --- */
function renderCgAndAudioManager(col) {
  const chars = allCharacters();
  col.innerHTML = `
    <!-- Character-Tagged Event CGs -->
    <div class="card">
      <h2>
        <span>${esc(tr("cgAudioHeader"))}</span>
        <button class="btn btn-mint" id="btn-open-omake-cgs">🌟 오마케 CG 앨범 열기</button>
      </h2>
      <div class="subcard" style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;">
        <div class="field" style="margin-bottom:0;flex:1;min-width:160px;">
          <label>공략 캐릭터 분류 (CG 앨범 탭 자동 분류!)</label>
          <select id="new-cg-char">
            ${chars.map((c) => `<option value="${esc(c.id)}">♥ ${esc(charDisplayName(c))}</option>`).join("")}
            <option value="">공통 / 기타 CG</option>
          </select>
        </div>
        <label class="btn btn-primary" style="cursor:pointer;">
          + 🖼️ 새 이벤트 CG 일러스트 업로드 (PNG/JPG/WebP)
          <input type="file" id="up-cg" accept="image/*" multiple style="display:none;" />
        </label>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:10px;margin-top:10px;">
        ${allCgs().map((g) => `
          <div style="border:1.5px solid var(--border);border-radius:11px;padding:8px;background:#fff;">
            <img src="${esc(g.path)}" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:7px;" />
            <div style="font-size:11.5px;font-weight:800;margin:5px 0 4px;">${esc(g.name)}</div>
            <select data-cg-tag="${esc(g.id)}" style="width:100%;padding:4px 6px;border-radius:6px;border:1px solid var(--border);font-size:11px;">
              ${chars.map((c) => `<option value="${esc(c.id)}" ${g.characterId === c.id ? "selected" : ""}>♥ ${esc(charDisplayName(c))} 루트 CG</option>`).join("")}
              <option value="" ${!g.characterId ? "selected" : ""}>공통 CG</option>
            </select>
          </div>
        `).join("")}
      </div>
    </div>

    <!-- BGM & SFX Audio Manager -->
    <div class="card">
      <h2>
        <span>🎵 BGM 사운드트랙 &amp; 🔊 효과음 (오마케 뮤직룸 자동 수록!)</span>
        <button class="btn btn-mint" id="btn-open-omake-bgm">🎵 BGM 뮤직룸 열기</button>
      </h2>
      <div class="form-grid">
        <div class="subcard" style="margin-bottom:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:12.5px;">🎵 BGM 트랙 (${allBgm().length})</strong>
            <label class="btn btn-primary" style="padding:4px 9px;font-size:11px;cursor:pointer;">
              + BGM 업로드 (.mp3/.ogg/.wav)
              <input type="file" id="up-bgm" accept="audio/*" multiple style="display:none;" />
            </label>
          </div>
          ${allBgm().map((m) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:12px;">
              <span>💿 <b>${esc(m.name)}</b></span>
              <button class="icon-mini" data-test-audio="${esc(m.path)}">▶ 미리듣기</button>
            </div>
          `).join("")}
        </div>

        <div class="subcard" style="margin-bottom:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:12.5px;">🔊 대사 효과음 SE (${allSfx().length - 1})</strong>
            <label class="btn btn-primary" style="padding:4px 9px;font-size:11px;cursor:pointer;">
              + 효과음 업로드 (.wav/.mp3)
              <input type="file" id="up-sfx" accept="audio/*" multiple style="display:none;" />
            </label>
          </div>
          ${allSfx().filter((s) => s.id !== "none").map((s) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:12px;">
              <span>🔔 <b>${esc(s.name)}</b></span>
              <button class="icon-mini" data-test-audio="${esc(s.path)}">▶ 재생</button>
            </div>
          `).join("")}
        </div>
      </div>
    </div>

    <!-- Custom Characters & Backgrounds -->
    <div class="card">
      <h2>🎭 등장 캐릭터 스탠딩 (${chars.length}명) &amp; 배경 추가</h2>
      <div class="form-grid">
        <div class="subcard" style="margin-bottom:0;">
          <strong style="font-size:12.5px;display:block;margin-bottom:6px;">+ 새 공략/등장 캐릭터 등록 (투명 PNG)</strong>
          <div style="display:flex;gap:6px;margin-bottom:6px;">
            <input type="text" id="new-char-name" placeholder="캐릭터 이름 (예: 하루)" style="flex:1;padding:6px 8px;border:1px solid var(--border);border-radius:7px;" />
            <label class="btn btn-primary" style="cursor:pointer;">
              PNG 선택
              <input type="file" id="up-new-char" accept="image/*" multiple style="display:none;" />
            </label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
            ${chars.map((c) => {
              const firstPose = Object.values(c.poses || {})[0]?.path || "";
              return `
                <div style="border:1px solid var(--border);border-radius:9px;padding:6px 8px;background:#fff;display:flex;align-items:center;gap:6px;">
                  ${firstPose ? `<img src="${esc(firstPose)}" style="width:32px;height:32px;object-fit:contain;" />` : ""}
                  <div>
                    <strong style="font-size:11.5px;display:block;">${esc(charDisplayName(c))}</strong>
                    <span style="font-size:10px;color:var(--muted);">표정 ${Object.keys(c.poses || {}).length}종</span>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="subcard" style="margin-bottom:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:12.5px;">🏞️ 배경 이미지 (${allBackgrounds().length}종)</strong>
            <label class="btn btn-primary" style="padding:4px 9px;font-size:11px;cursor:pointer;">
              + 배경 업로드
              <input type="file" id="up-bg" accept="image/*" multiple style="display:none;" />
            </label>
          </div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;">
            ${allBackgrounds().map((b) => `<img src="${esc(b.path)}" title="${esc(b.name)}" style="width:100%;height:56px;object-fit:cover;border-radius:7px;" />`).join("")}
          </div>
        </div>
      </div>
    </div>
  `;

  col.querySelector("#btn-open-omake-cgs").onclick = () => runtime.openOmakeDirectly("cgs");
  col.querySelector("#btn-open-omake-bgm").onclick = () => runtime.openOmakeDirectly("bgm");

  col.querySelector("#up-cg").onchange = async (e) => {
    const charTag = col.querySelector("#new-cg-char").value;
    for (const f of e.target.files || []) {
      const id = "cg_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 5);
      project.customCgs.push({
        id,
        name: f.name.replace(/\.[^.]+$/, ""),
        characterId: charTag,
        path: await fileToDataUrl(f),
      });
      runtime.markUnlocked(runtime.cgKey, id);
    }
    persistProject(true);
    renderCenterInspector();
  };

  col.querySelectorAll("[data-cg-tag]").forEach((sel) => {
    sel.onchange = () => {
      const id = sel.getAttribute("data-cg-tag");
      const target = [...(project.customCgs || []), ...(project._starterCgs || [])].find((c) => c.id === id);
      if (target) target.characterId = sel.value;
      persistProject(true);
    };
  });

  col.querySelector("#up-bgm").onchange = async (e) => {
    for (const f of e.target.files || []) {
      project.customBgm.push({
        id: "bgm_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 5),
        name: f.name.replace(/\.[^.]+$/, ""),
        artist: project.author || "Custom Soundtrack",
        path: await fileToDataUrl(f),
      });
    }
    persistProject(true);
    renderCenterInspector();
  };

  col.querySelector("#up-sfx").onchange = async (e) => {
    for (const f of e.target.files || []) {
      project.customSfx.push({
        id: "sfx_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 5),
        name: f.name.replace(/\.[^.]+$/, ""),
        path: await fileToDataUrl(f),
      });
    }
    persistProject(true);
    renderCenterInspector();
  };

  let previewAudio = null;
  col.querySelectorAll("[data-test-audio]").forEach((b) => {
    b.onclick = () => {
      if (previewAudio) {
        previewAudio.pause();
        previewAudio = null;
      }
      previewAudio = new Audio(b.getAttribute("data-test-audio"));
      previewAudio.volume = 0.55;
      previewAudio.play().catch(() => {});
    };
  });

  col.querySelector("#up-new-char").onchange = async (e) => {
    const files = [...(e.target.files || [])];
    if (!files.length) return;
    const rawName = col.querySelector("#new-char-name").value.trim() || files[0].name.replace(/\.[^.]+$/, "");
    const cid = "char_" + Date.now().toString(36);
    const poses = {};
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const pk = i === 0 ? "neutral" : "pose_" + (i + 1);
      poses[pk] = { label: f.name.replace(/\.[^.]+$/, ""), path: await fileToDataUrl(f) };
    }
    project.customCharacters.push({
      id: cid,
      name: rawName,
      koName: rawName,
      jaName: rawName,
      color: "#f43f5e",
      poses,
    });
    persistProject(true);
    renderCenterInspector();
  };

  col.querySelector("#up-bg").onchange = async (e) => {
    for (const f of e.target.files || []) {
      project.customBackgrounds.push({
        id: "bg_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 5),
        name: f.name.replace(/\.[^.]+$/, ""),
        path: await fileToDataUrl(f),
      });
    }
    persistProject(true);
    renderCenterInspector();
  };
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/* ============================================================================
 * LIVE VARIABLE, BAG & ROUTE DEBUGGER
 * ============================================================================ */
function renderDebugger(st) {
  const box = document.getElementById("debug-vars");
  const lbl = document.getElementById("dbg-node-label");
  if (!box || !lbl) return;
  const curState = st || (typeof runtime !== "undefined" ? runtime.state : null);
  if (!curState) return;

  lbl.textContent =
    curState.screen === "play"
      ? `${curState.sceneId} (L${(curState.lineIdx || 0) + 1})`
      : curState.screen.toUpperCase();

  const varRows = (project.variables || []).map((v) => {
    const val = curState.vars?.[v.id];
    return `
      <div class="debug-row">
        <span>${esc(v.label)}</span>
        <div style="display:flex;align-items:center;gap:5px;">
          <strong style="color:#fde68a;">${String(val)}</strong>
          ${v.type === "flag"
            ? `<button class="dbg-btn" data-dbg-toggle="${esc(v.id)}">Toggle</button>`
            : `<button class="dbg-btn" data-dbg-add="${esc(v.id)}:-10">-10</button><button class="dbg-btn" data-dbg-add="${esc(v.id)}:10">+10</button>`}
        </div>
      </div>
    `;
  }).join("");

  const bagRows = (project.items || []).map((it) => {
    const qty = Number(curState.bag?.[it.id] || 0);
    return `
      <div class="debug-row">
        <span>🎒 ${esc(it.name)}</span>
        <div style="display:flex;align-items:center;gap:5px;">
          <strong style="color:#bbf7d0;">×${qty}</strong>
          <button class="dbg-btn" data-dbg-bag="${esc(it.id)}:1">+1</button>
        </div>
      </div>
    `;
  }).join("");

  box.innerHTML = (varRows + bagRows) || `<div style="opacity:.7">No variables</div>`;

  box.querySelectorAll("[data-dbg-toggle]").forEach((b) => {
    b.onclick = () => {
      if (typeof runtime === "undefined") return;
      const id = b.getAttribute("data-dbg-toggle");
      runtime.state.vars[id] = !runtime.state.vars[id];
      runtime.render();
      renderDebugger();
    };
  });
  box.querySelectorAll("[data-dbg-add]").forEach((b) => {
    b.onclick = () => {
      if (typeof runtime === "undefined") return;
      const [id, delta] = b.getAttribute("data-dbg-add").split(":");
      runtime.state.vars[id] = (Number(runtime.state.vars[id]) || 0) + Number(delta);
      runtime.render();
      renderDebugger();
    };
  });
  box.querySelectorAll("[data-dbg-bag]").forEach((b) => {
    b.onclick = () => {
      if (typeof runtime === "undefined") return;
      const [id, delta] = b.getAttribute("data-dbg-bag").split(":");
      runtime.state.bag[id] = Math.max(0, (Number(runtime.state.bag[id]) || 0) + Number(delta));
      runtime.render();
      renderDebugger();
    };
  });
}

/* ============================================================================
 * TOPBAR, KEYBOARD SHORTCUTS & EXPORT CONTROLS
 * ============================================================================ */
document.querySelectorAll("#left-tabs button").forEach((btn) => {
  btn.onclick = () => {
    activeTab = btn.dataset.tab;
    renderLeftPanel();
    renderCenterInspector();
  };
});

document.getElementById("btn-undo").onclick = () => performUndo();
window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (tag !== "input" && tag !== "textarea") {
      e.preventDefault();
      performUndo();
    }
  }
});

document.getElementById("lang-sel").onchange = (e) => {
  uiLang = e.target.value;
  try { localStorage.setItem("cozyvn_ui_lang", uiLang); } catch {}
  project.lang = uiLang;
  const curTplId = project.id;
  const localizedTpls = createStarterTemplates(uiLang);
  if (localizedTpls[curTplId]) {
    project = hydrateStarterRefs(JSON.parse(JSON.stringify(localizedTpls[curTplId])));
    selectedSceneId = project.entryNode;
  }
  persistProject(false);
  renderAll();
};

document.getElementById("vp-mobile").onclick = () => { setViewport("mobile"); renderCenterInspector(); };
document.getElementById("vp-desktop").onclick = () => { setViewport("desktop"); renderCenterInspector(); };

document.getElementById("theme-sel").onchange = (e) => {
  pushUndoSnapshot();
  project.theme = e.target.value;
  const prevLogo = project.uiCustom?.customLogoImage || "";
  const prevFrame = project.uiCustom?.customFrameImage || "";
  project.uiCustom = {
    ...defaultUiCustomFromTheme(project.theme),
    customLogoImage: prevLogo,
    customFrameImage: prevFrame,
  };
  persistProject(true);
  if (activeTab === "ui") renderCenterInspector();
};

document.getElementById("template-sel").onchange = (e) => {
  const tpls = createStarterTemplates(uiLang);
  const tpl = tpls[e.target.value];
  if (!tpl) return;
  pushUndoSnapshot();
  project = hydrateStarterRefs(JSON.parse(JSON.stringify(tpl)));
  selectedSceneId = project.entryNode;
  persistProject(false);
  renderAll();
};

document.getElementById("btn-play-start").onclick = () => runtime.resetToTitle();
document.getElementById("btn-play-scene").onclick = () => runtime.startFromNode(selectedSceneId, 0);
document.getElementById("btn-play-omake").onclick = () => runtime.openOmakeDirectly("cgs");

document.getElementById("btn-save-json").onclick = () => {
  const blob = new Blob([JSON.stringify(slimCloneProject(project), null, 2)], { type: "application/json" });
  triggerDownload(blob, `${(project.id || "cozyvn-project")}-v2.cozyvn.json`);
};

document.getElementById("input-load-json").onchange = async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    pushUndoSnapshot();
    const parsed = JSON.parse(await f.text());
    project = hydrateStarterRefs(parsed);
    selectedSceneId = project.entryNode || getAllScenes(project)[0]?.id || "";
    persistProject(false);
    renderAll();
  } catch (err) {
    alert("Invalid CozyVN JSON file: " + err.message);
  }
};

// Export Modal
const exportModal = document.getElementById("export-modal");
const openExportModal = () => {
  const res = validateProject(project);
  const banner = document.getElementById("export-validation-banner");
  if (res.issues.length === 0) {
    banner.innerHTML = `<div style="background:#dcfce7;color:#14532d;padding:10px 12px;border-radius:10px;font-size:12.5px;font-weight:700;">✓ 무결성 검증 통과: ${res.sceneCount}개 장면 · 가방 아이템 ${(project.items || []).length}종 · 엔딩 ${(project.endings || []).length}종 모두 정상 연결됨!</div>`;
  } else {
    banner.innerHTML = `<div style="background:#fef3c7;color:#78350f;padding:10px 12px;border-radius:10px;font-size:12px;"><strong>⚠ 출시 전 점검 알림 (${res.issues.length}건):</strong><ul style="margin:6px 0 0 18px;">${res.issues.map((i) => `<li>${esc(i.msg)}</li>`).join("")}</ul></div>`;
  }
  document.getElementById("chk-pro-mode").checked = Boolean(project.proUnlocked);
  document.getElementById("rpy-preview").textContent = generateRenpyScript(project);
  exportModal.classList.add("open");
};

document.getElementById("btn-open-export").onclick = openExportModal;
document.getElementById("valid-pill").onclick = openExportModal;
document.getElementById("btn-close-export").onclick = () => exportModal.classList.remove("open");

document.getElementById("chk-pro-mode").onchange = (e) => {
  project.proUnlocked = e.target.checked;
  persistProject(true);
  document.getElementById("rpy-preview").textContent = generateRenpyScript(project);
};

async function fetchAssetBytes(relPath) {
  try {
    const res = await fetch(relPath);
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

document.getElementById("btn-exp-html5").onclick = async () => {
  const rtSrc = await fetchRuntimeSource();
  const { blob, filename } = await exportHtml5PwaZip(project, rtSrc, fetchAssetBytes);
  triggerDownload(blob, filename);
};

document.getElementById("btn-exp-mobile").onclick = async () => {
  const rtSrc = await fetchRuntimeSource();
  const { blob, filename } = await exportCapacitorMobileZip(project, rtSrc, fetchAssetBytes);
  triggerDownload(blob, filename);
};

document.getElementById("btn-exp-renpy").onclick = async () => {
  const { blob, filename } = await exportRenpyZip(project, fetchAssetBytes);
  triggerDownload(blob, filename);
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

renderAll();
