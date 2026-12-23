/**
 * CozyVN Studio v2.0 — Multi-Platform Exporters:
 *   1. HTML5 + Offline Mobile PWA ZIP (itch.io & Smartphone Home-Screen App — bundles BGM, SFX, Item Icons, CGs, Multi-Char Sprites)
 *   2. Capacitor v8 Android / iOS Mobile App Project ZIP (with 0-Setup GitHub Cloud APK Action)
 *   3. Clean Ren'Py (.rpy) v2.0 Project ZIP (3-Slot Stage left/center/right + Speaker Focus Transforms + Bag Dict + Multi-Line Scenes + BGM/SFX!)
 */
import { buildZipBlob } from "./zip_writer.js";
import { RUNTIME_CSS, flattenScenes } from "./runtime_player.js";
import { UI_THEMES, migrateProjectToV2 } from "./schema_and_templates.js";

function slugify(s) {
  return String(s || "cozyvn-game")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "cozyvn-game";
}

function safeRenpyId(raw, prefix = "cv") {
  const clean = String(raw || "id").replace(/[^a-zA-Z0-9_]/g, "_");
  return `${prefix}_${clean}`;
}

function escapeRenpyText(s) {
  return String(s ?? "")
    .replace(/\s*\/\/\s*/g, "\\n")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\[/g, "[[")
    .replace(/\{/g, "{{")
    .replace(/%/g, "%%")
    .replace(/\r?\n/g, "\\n");
}

function dataUrlToBytes(dataUrl) {
  const comma = dataUrl.indexOf(",");
  const b64 = dataUrl.slice(comma + 1);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function collectReferencedAssets(rawProject, fetchAssetBytes) {
  const project = migrateProjectToV2(rawProject);
  const files = new Map();

  const rewritePath = async (origPath, fallbackName) => {
    if (!origPath) return "";
    if (origPath.startsWith("data:")) {
      let ext = "png";
      if (origPath.includes("audio/mpeg") || origPath.includes("audio/mp3")) ext = "mp3";
      else if (origPath.includes("audio/wav")) ext = "wav";
      else if (origPath.includes("audio/ogg")) ext = "ogg";
      else if (origPath.includes("image/webp")) ext = "webp";
      else if (origPath.includes("image/jpeg")) ext = "jpg";
      const target = `assets/custom/${fallbackName}.${ext}`;
      if (!files.has(target)) files.set(target, dataUrlToBytes(origPath));
      return target;
    }
    const clean = origPath.replace(/^\.?\//, "");
    if (!files.has(clean)) {
      const bytes = await fetchAssetBytes(clean);
      if (bytes) files.set(clean, bytes);
    }
    return clean;
  };

  for (const listKey of ["_starterBgs", "customBackgrounds", "_starterCgs", "customCgs", "_starterProps", "customProps", "_starterBgm", "customBgm", "_starterSfx", "customSfx"]) {
    for (const item of project[listKey] || []) {
      if (item.path) item.path = await rewritePath(item.path, item.id);
    }
  }
  for (const it of project.items || []) {
    if (it.icon) it.icon = await rewritePath(it.icon, it.id);
  }
  for (const listKey of ["_starterChars", "customCharacters"]) {
    for (const ch of project[listKey] || []) {
      for (const [poseKey, poseObj] of Object.entries(ch.poses || {})) {
        if (poseObj.path) poseObj.path = await rewritePath(poseObj.path, `${ch.id}_${poseKey}`);
      }
    }
  }
  if (project.uiCustom?.customFrameImage) {
    project.uiCustom.customFrameImage = await rewritePath(project.uiCustom.customFrameImage, "ui_dialogue_frame");
  }
  if (project.uiCustom?.customLogoImage) {
    project.uiCustom.customLogoImage = await rewritePath(project.uiCustom.customLogoImage, "ui_title_logo");
  }
  if (project.titleConfig?.customBgImage) {
    project.titleConfig.customBgImage = await rewritePath(project.titleConfig.customBgImage, "ui_title_bg");
  }
  return { exportProject: project, assetFiles: files };
}

async function buildStandaloneWebFiles(project, runtimeJsSource, fetchAssetBytes, prefixDir = "") {
  const { exportProject, assetFiles } = await collectReferencedAssets(project, fetchAssetBytes);
  const pfx = prefixDir ? `${prefixDir.replace(/\/+$/, "")}/` : "";
  const isMobile = exportProject.defaultViewport === "mobile";

  const manifest = {
    name: exportProject.title || "CozyVN Game",
    short_name: (exportProject.title || "CozyVN").slice(0, 14),
    description: exportProject.subtitle || "Interactive Visual Novel built with CozyVN Studio v2.0",
    start_url: "./index.html",
    display: "standalone",
    orientation: isMobile ? "portrait" : "any",
    background_color: "#1e1612",
    theme_color: "#c95d75",
  };

  const assetUrls = ["./index.html", "./manifest.json", "./runtime.js", ...[...assetFiles.keys()].map((k) => `./${k}`)];
  const swJs = `
const CACHE = "cozyvn-pwa-v2";
const ASSETS = ${JSON.stringify(assetUrls)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS))));
self.addEventListener("fetch", (e) => e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))));
`.trim() + "\n";

  const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1.0, user-scalable=no" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <link rel="manifest" href="./manifest.json" />
  <title>${(exportProject.title || "CozyVN Game").replace(/</g, "&lt;")}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #0f172a; overflow: hidden; display: flex; align-items: center; justify-content: center; }
    #game-shell {
      width: 100%; height: 100%;
      ${isMobile ? "max-width: 480px;" : "max-width: 1280px; aspect-ratio: 16 / 9; max-height: 100vh;"}
      box-shadow: 0 18px 50px rgba(0,0,0,0.55);
    }
    @media (max-width: 768px) { #game-shell { max-width: 100%; max-height: 100%; aspect-ratio: auto; } }
    ${RUNTIME_CSS}
  </style>
</head>
<body>
  <div id="game-shell"></div>
  <script type="module">
    import { CozyVNRuntime } from "./runtime.js";
    const PROJECT = ${JSON.stringify(exportProject)};
    const THEMES = ${JSON.stringify(UI_THEMES)};
    new CozyVNRuntime(document.getElementById("game-shell"), PROJECT, {
      themes: THEMES,
      showWatermark: ${exportProject.proUnlocked ? "false" : "true"}
    });
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  </script>
</body>
</html>
`;

  const entries = [
    { path: `${pfx}index.html`, data: indexHtml },
    { path: `${pfx}manifest.json`, data: JSON.stringify(manifest, null, 2) },
    { path: `${pfx}sw.js`, data: swJs },
    { path: `${pfx}runtime.js`, data: runtimeJsSource },
  ];
  for (const [relPath, bytes] of assetFiles.entries()) {
    entries.push({ path: `${pfx}${relPath}`, data: bytes });
  }
  return entries;
}

export async function exportHtml5PwaZip(project, runtimeJsSource, fetchAssetBytes) {
  const entries = await buildStandaloneWebFiles(project, runtimeJsSource, fetchAssetBytes, "");
  return {
    filename: `${slugify(project.title)}_HTML5_PWA.zip`,
    blob: await buildZipBlob(entries),
  };
}

export async function exportCapacitorMobileZip(project, runtimeJsSource, fetchAssetBytes) {
  const slug = slugify(project.title);
  const entries = await buildStandaloneWebFiles(project, runtimeJsSource, fetchAssetBytes, "www");

  const pkgJson = {
    name: slug,
    version: "1.0.0",
    private: true,
    dependencies: { "@capacitor/android": "^8.0.0", "@capacitor/core": "^8.0.0", "@capacitor/ios": "^8.0.0" },
    devDependencies: { "@capacitor/cli": "^8.0.0" },
  };
  const capConfig = {
    appId: `studio.mochiink.${slug.replace(/[^a-z0-9]/g, "") || "vn"}`,
    appName: project.title || "CozyVN Game",
    webDir: "www",
  };
  const ghWorkflow = `name: Build Android APK (CozyVN Cloud Builder)
on:
  workflow_dispatch:
  push:
    branches: [ main ]
permissions:
  contents: read
jobs:
  build-apk:
    runs-on: ubuntu-latest
    timeout-minutes: 35
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "22" }
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: "21" }
      - run: |
          npm install
          npx cap add android
          npx cap sync android
      - working-directory: android
        run: chmod +x gradlew && ./gradlew assembleDebug --no-daemon
      - uses: actions/upload-artifact@v4
        with:
          name: ${slug}-android-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
`;
  entries.push(
    { path: "package.json", data: JSON.stringify(pkgJson, null, 2) },
    { path: "capacitor.config.json", data: JSON.stringify(capConfig, null, 2) },
    { path: ".github/workflows/build-android-apk.yml", data: ghWorkflow }
  );
  return {
    filename: `${slug}_Mobile_Android_iOS_Capacitor.zip`,
    blob: await buildZipBlob(entries),
  };
}

/**
 * Ren'Py (.rpy) v2.0 Transpiler — 3-Slot Stage, Shared Character Tags, Speaker Focus Transforms, Bag Dict & Audio!
 */
export function generateRenpyScript(rawProject) {
  const project = migrateProjectToV2(rawProject);
  const scenes = flattenScenes(project);

  const lines = [
    `# Generated by CozyVN Studio v2.0 (Mochi & Ink Studio)`,
    `# Title: ${project.title || "Untitled Cozy VN"}`,
    ``,
    `transform cv_focus_active:`,
    `    zoom 1.06`,
    `    matrixcolor BrightnessMatrix(0.0)`,
    ``,
    `transform cv_focus_dim:`,
    `    zoom 1.0`,
    `    matrixcolor TintMatrix("#999999")`,
    ``,
    `transform cv_focus_fade:`,
    `    alpha 0.28`,
    ``,
    `default cv_day = ${Number(project.calendar?.startDay || 1)}`,
    `default cv_bag = ${JSON.stringify(Object.fromEntries((project.items || []).filter((i) => i.initialCount > 0).map((i) => [i.id, Number(i.initialCount)])))}`,
  ];

  for (const v of project.variables || []) {
    const pyVal = v.type === "flag" ? (v.initial ? "True" : "False") : Number(v.initial ?? 0);
    lines.push(`default ${safeRenpyId(v.id, "var")} = ${pyVal}`);
  }
  lines.push("");

  const allBgs = [...(project.customBackgrounds || []), ...(project._starterBgs || [])];
  for (const bg of allBgs) if (bg.path) lines.push(`image ${safeRenpyId(bg.id, "bg")} = "${bg.path}"`);

  const allCgs = [...(project.customCgs || []), ...(project._starterCgs || [])];
  for (const cg of allCgs) if (cg.path) lines.push(`image ${safeRenpyId(cg.id, "cg")} = "${cg.path}"`);

  const allChars = [...(project.customCharacters || []), ...(project._starterChars || [])];
  for (const ch of allChars) {
    const chTag = safeRenpyId(ch.id, "ch");
    for (const [poseKey, poseObj] of Object.entries(ch.poses || {})) {
      if (poseObj.path) lines.push(`image ${chTag} ${safeRenpyId(poseKey, "p")} = "${poseObj.path}"`);
    }
  }
  lines.push("");

  const allBgm = [...(project.customBgm || []), ...(project._starterBgm || [])];
  const allSfx = [...(project.customSfx || []), ...(project._starterSfx || [])];
  const bgmPath = (id) => allBgm.find((b) => b.id === id)?.path || "";
  const sfxPath = (id) => allSfx.find((s) => s.id === id)?.path || "";

  const emitEffects = (effects, indent = "    ") => {
    const defMap = new Map((project.variables || []).map((v) => [v.id, v]));
    for (const ef of effects || []) {
      const def = defMap.get(ef.varId);
      if (!def) continue;
      const vid = safeRenpyId(ef.varId, "var");
      if (def.type === "flag") {
        lines.push(`${indent}$ ${vid} = ${ef.value === true || ef.value === "true" ? "True" : "False"}`);
      } else {
        const val = Number(ef.value ?? 0);
        if (ef.op === "set") lines.push(`${indent}$ ${vid} = ${val}`);
        else if (ef.op === "sub") lines.push(`${indent}$ ${vid} -= ${val}`);
        else lines.push(`${indent}$ ${vid} += ${val}`);
      }
    }
  };

  const condToPy = (conds, reqItemId = "") => {
    const parts = [];
    if (reqItemId) parts.push(`(cv_bag.get("${reqItemId}", 0) >= 1)`);
    for (const c of conds || []) {
      const vid = safeRenpyId(c.varId, "var");
      const def = (project.variables || []).find((v) => v.id === c.varId);
      const rhs = def?.type === "flag" ? (c.value === true || c.value === "true" ? "True" : "False") : Number(c.value ?? 0);
      const opMap = { gte: ">=", lte: "<=", gt: ">", lt: "<", ne: "!=", eq: "==" };
      parts.push(`(${vid} ${opMap[c.op] || "=="} ${rhs})`);
    }
    return parts.length ? parts.join(" and ") : "True";
  };

  lines.push(`label start:`);
  lines.push(`    jump ${safeRenpyId(project.entryNode, "scene")}`);
  lines.push("");

  const focusMode = project.speakerFocusMode || "zoom_dim";

  for (const sc of scenes) {
    lines.push(`label ${safeRenpyId(sc.id, "scene")}:`);
    if (sc.bgmId && bgmPath(sc.bgmId)) {
      lines.push(`    play music "${bgmPath(sc.bgmId)}" fadein 0.8`);
    }

    if (sc.cgId) {
      lines.push(`    scene ${safeRenpyId(sc.cgId, "cg")}`);
    } else if (sc.bg) {
      lines.push(`    scene ${safeRenpyId(sc.bg, "bg")}`);
    }

    const curStage = JSON.parse(JSON.stringify(sc.stage || { left: null, center: null, right: null }));

    const emitStageForSpeaker = (speakerId) => {
      if (sc.cgId) return;
      const occupied = ["left", "center", "right"].filter((sl) => curStage[sl]?.charId);
      const hasSpk = speakerId && occupied.some((sl) => curStage[sl]?.charId === speakerId);
      for (const slot of occupied) {
        const { charId, pose } = curStage[slot];
        const chTag = safeRenpyId(charId, "ch");
        const pAttr = safeRenpyId(pose || "neutral", "p");
        let tf = "";
        if (hasSpk && focusMode !== "none") {
          tf = charId === speakerId ? ", cv_focus_active" : focusMode === "fade_others" ? ", cv_focus_fade" : ", cv_focus_dim";
        }
        lines.push(`    show ${chTag} ${pAttr} at ${slot}${tf}`);
      }
    };

    if ((sc.lines || []).length === 0) emitStageForSpeaker("");

    for (const ln of sc.lines || []) {
      if (ln.speakerId && ln.poseChange) {
        for (const sl of ["left", "center", "right"]) {
          if (curStage[sl]?.charId === ln.speakerId) curStage[sl].pose = ln.poseChange;
        }
      }
      emitStageForSpeaker(ln.speakerId || "");
      if (ln.sfxId && ln.sfxId !== "none" && sfxPath(ln.sfxId)) {
        lines.push(`    play sound "${sfxPath(ln.sfxId)}"`);
      }
      if (ln.speaker) lines.push(`    "${escapeRenpyText(ln.speaker)}" "${escapeRenpyText(ln.text)}"`);
      else lines.push(`    "${escapeRenpyText(ln.text)}"`);
    }

    if (sc.outcomeType === "next") {
      lines.push(`    jump ${sc.next ? safeRenpyId(sc.next, "scene") : "cv_evaluate_endings"}`);
    } else if (sc.outcomeType === "ending_check") {
      lines.push(`    jump cv_evaluate_endings`);
    } else if (sc.outcomeType === "choice") {
      lines.push(`    menu:`);
      for (const ch of sc.choices || []) {
        const condClause = ch.requireItemId ? ` if cv_bag.get("${ch.requireItemId}", 0) >= 1` : "";
        lines.push(`        "${escapeRenpyText(ch.text)}"${condClause}:`);
        emitEffects(ch.effects, "            ");
        if (ch.grantItemId) lines.push(`            $ cv_bag["${ch.grantItemId}"] = cv_bag.get("${ch.grantItemId}", 0) + 1`);
        lines.push(`            jump ${ch.next ? safeRenpyId(ch.next, "scene") : "cv_evaluate_endings"}`);
      }
    } else if (sc.outcomeType === "schedule_day") {
      const maxD = Number(project.calendar?.maxDays || 7);
      const afterLbl = sc.afterMaxDaysNext ? safeRenpyId(sc.afterMaxDaysNext, "scene") : "cv_evaluate_endings";
      lines.push(`    if cv_day > ${maxD}:`);
      lines.push(`        jump ${afterLbl}`);
      lines.push(`    menu:`);
      for (const act of sc.actions || []) {
        lines.push(`        "${escapeRenpyText(act.text)}":`);
        emitEffects(act.effects, "            ");
        lines.push(`            "${escapeRenpyText(act.eventText || "Schedule complete!")}"`);
        lines.push(`            $ cv_day += 1`);
        lines.push(`            jump ${safeRenpyId(sc.id, "scene")}`);
      }
    }
    lines.push("");
  }

  lines.push(`label cv_evaluate_endings:`);
  (project.endings || []).forEach((end, idx) => {
    const kw = idx === 0 ? "if" : "elif";
    lines.push(`    ${kw} ${condToPy(end.conditions, end.requireItemId)}:`);
    if (end.cgId) lines.push(`        scene ${safeRenpyId(end.cgId, "cg")}`);
    else if (end.bg) lines.push(`        scene ${safeRenpyId(end.bg, "bg")}`);
    lines.push(`        "${escapeRenpyText(end.title)}" "${escapeRenpyText(end.text)}"`);
    lines.push(`        return`);
  });
  lines.push(`    return`);
  return lines.join("\n") + "\n";
}

export async function exportRenpyZip(project, fetchAssetBytes) {
  const { exportProject, assetFiles } = await collectReferencedAssets(project, fetchAssetBytes);
  const rpy = generateRenpyScript(exportProject);
  const slug = slugify(exportProject.title);
  const entries = [
    { path: "game/script.rpy", data: rpy },
    { path: "RENPY_QUICKSTART.txt", data: "Copy the 'game/' folder into a new Ren'Py 8.x project and click Launch Project!\n" },
  ];
  for (const [relPath, bytes] of assetFiles.entries()) {
    entries.push({ path: `game/${relPath}`, data: bytes });
  }
  return { filename: `${slug}_RenPy_Source.zip`, blob: await buildZipBlob(entries), rpySource: rpy };
}
