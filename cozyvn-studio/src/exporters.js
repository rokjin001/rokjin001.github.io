/**
 * CozyVN Studio — Multi-Platform Exporters:
 *   1. HTML5 + Offline Mobile PWA ZIP (itch.io Instant Play + Smartphone "Add to Home Screen")
 *   2. Capacitor v8 Mobile App Store Project ZIP (Android APK/AAB + iOS + Zero-Install GitHub Cloud APK Action!)
 *   3. Clean Ren'Py (.rpy) Project ZIP (Wolf CTO deterministic state/branch/ending equivalence contract!)
 */
import { buildZipBlob } from "./zip_writer.js";
import { RUNTIME_CSS } from "./runtime_player.js";
import { UI_THEMES } from "./schema_and_templates.js";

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

async function collectReferencedAssets(project, fetchAssetBytes) {
  // Collects only the backgrounds, character sprites, and props referenced or available in project
  const files = new Map(); // zipPath -> Uint8Array
  const rewritePath = async (origPath, fallbackName) => {
    if (!origPath) return "";
    if (origPath.startsWith("data:")) {
      const ext = origPath.includes("image/webp") ? "webp" : origPath.includes("image/jpeg") ? "jpg" : "png";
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

  const clone = JSON.parse(JSON.stringify(project));
  for (const listKey of ["_starterBgs", "customBackgrounds", "_starterCgs", "customCgs", "_starterProps", "customProps"]) {
    for (const item of clone[listKey] || []) {
      if (item.path) item.path = await rewritePath(item.path, item.id);
    }
  }
  if (clone.uiCustom?.customFrameImage) {
    clone.uiCustom.customFrameImage = await rewritePath(clone.uiCustom.customFrameImage, "ui_dialogue_frame");
  }
  if (clone.uiCustom?.customLogoImage) {
    clone.uiCustom.customLogoImage = await rewritePath(clone.uiCustom.customLogoImage, "ui_title_logo");
  }
  for (const listKey of ["_starterChars", "customCharacters"]) {
    for (const ch of clone[listKey] || []) {
      for (const [poseKey, poseObj] of Object.entries(ch.poses || {})) {
        if (poseObj.path) poseObj.path = await rewritePath(poseObj.path, `${ch.id}_${poseKey}`);
      }
    }
  }
  return { exportProject: clone, assetFiles: files };
}

async function buildStandaloneWebFiles(project, runtimeJsSource, fetchAssetBytes, prefixDir = "") {
  const { exportProject, assetFiles } = await collectReferencedAssets(project, fetchAssetBytes);
  const pfx = prefixDir ? `${prefixDir.replace(/\/+$/, "")}/` : "";
  const isMobile = exportProject.defaultViewport === "mobile";

  const manifest = {
    name: exportProject.title || "CozyVN Game",
    short_name: (exportProject.title || "CozyVN").slice(0, 14),
    description: exportProject.subtitle || "Interactive Visual Novel built with CozyVN Studio",
    start_url: "./index.html",
    display: "standalone",
    orientation: isMobile ? "portrait" : "any",
    background_color: "#1e1612",
    theme_color: "#c95d75",
  };

  const assetUrls = ["./index.html", "./manifest.json", "./runtime.js", ...[...assetFiles.keys()].map((k) => `./${k}`)];
  const swJs = `
const CACHE = "cozyvn-pwa-v1";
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
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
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

/**
 * 1. Export itch.io-ready HTML5 + Offline Smartphone PWA ZIP
 */
export async function exportHtml5PwaZip(project, runtimeJsSource, fetchAssetBytes) {
  const entries = await buildStandaloneWebFiles(project, runtimeJsSource, fetchAssetBytes, "");
  entries.push({
    path: "ITCH_AND_MOBILE_PWA_GUIDE.txt",
    data:
      `${project.title} — HTML5 & Mobile PWA Package (Built with CozyVN Studio)\n\n` +
      `HOW TO PUBLISH ON ITCH.IO (2 CLICKS):\n` +
      `1. Create a new project on itch.io -> Set "Kind of project" to "HTML".\n` +
      `2. Upload this exact ZIP file and check "This file will be played in the browser" + "Mobile friendly".\n` +
      `   Recommended embed size: ${project.defaultViewport === "mobile" ? "400 x 780 (Portrait)" : "960 x 540 (Landscape)"} + Enable Fullscreen button!\n\n` +
      `HOW TO INSTALL AS AN OFFLINE SMARTPHONE APP (PWA):\n` +
      `Open your hosted game URL in Safari (iOS) or Chrome (Android) -> Tap Share/Menu -> "Add to Home Screen"!\n`,
  });
  return {
    filename: `${slugify(project.title)}_HTML5_PWA.zip`,
    blob: await buildZipBlob(entries),
  };
}

/**
 * 2. Export Capacitor v8 Android / iOS Mobile App Project ZIP (with 0-Setup GitHub Cloud APK Builder!)
 */
export async function exportCapacitorMobileZip(project, runtimeJsSource, fetchAssetBytes) {
  const slug = slugify(project.title);
  const entries = await buildStandaloneWebFiles(project, runtimeJsSource, fetchAssetBytes, "www");

  const pkgJson = {
    name: slug,
    version: "1.0.0",
    private: true,
    description: `${project.title} — Mobile Visual Novel built with CozyVN Studio`,
    dependencies: {
      "@capacitor/android": "^8.0.0",
      "@capacitor/core": "^8.0.0",
      "@capacitor/ios": "^8.0.0",
    },
    devDependencies: {
      "@capacitor/cli": "^8.0.0",
    },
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
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Set up Java 21
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "21"

      - name: Install Capacitor & Generate Android Project
        run: |
          npm install
          npx cap add android
          npx cap sync android

      - name: Build Installable Android APK
        working-directory: android
        run: chmod +x gradlew && ./gradlew assembleDebug --no-daemon

      - name: Upload Ready-to-Install Android APK
        uses: actions/upload-artifact@v4
        with:
          name: ${slug}-android-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
`;

  const guide = `# 📱 ${project.title} — Android & iOS Mobile App Build Guide

Generated by **CozyVN Studio (Mochi & Ink Studio)**.

## Option A — Zero-Install Cloud Android APK Build (No Android Studio Needed!)
1. Extract this ZIP and upload all files (including the \`.github/\` folder and \`www/\`) to a new **GitHub** repository.
2. Open the **Actions** tab on GitHub -> click **Build Android APK (CozyVN Cloud Builder)** -> **Run workflow**.
3. In ~3 minutes, download \`${slug}-android-apk\` right from the workflow summary and install \`app-debug.apk\` on your Android phone!

## Option B — Google Play Store (.aab) & Apple iOS App Store Local Build
\`\`\`bash
npm install
npx cap add android
npx cap add ios
npx cap sync
npx cap open android   # Opens Android Studio to sign & export Google Play .aab
npx cap open ios       # Opens Xcode on macOS to sign & archive for TestFlight / App Store
\`\`\`
`;

  entries.push(
    { path: "package.json", data: JSON.stringify(pkgJson, null, 2) },
    { path: "capacitor.config.json", data: JSON.stringify(capConfig, null, 2) },
    { path: ".github/workflows/build-android-apk.yml", data: ghWorkflow },
    { path: "MOBILE_APP_BUILD_GUIDE.md", data: guide }
  );

  return {
    filename: `${slug}_Mobile_Android_iOS_Capacitor.zip`,
    blob: await buildZipBlob(entries),
  };
}

/**
 * 3. Export Deterministic Ren'Py (.rpy) Source Project ZIP (Wolf CTO Equivalence Contract)
 */
export function generateRenpyScript(project) {
  const lines = [
    `# Generated by CozyVN Studio (Mochi & Ink Studio)`,
    `# Title: ${project.title || "Untitled Cozy VN"}`,
    `# Deterministic State & Branch Equivalence Contract v1.0`,
    ``,
    `default cv_day = ${Number(project.calendar?.startDay || 1)}`,
  ];

  // Declare variables using Ren'Py `default` so save/load & rollback track them cleanly
  for (const v of project.variables || []) {
    const pyVal = v.type === "flag" ? (v.initial ? "True" : "False") : Number(v.initial ?? 0);
    lines.push(`default ${safeRenpyId(v.id, "var")} = ${pyVal}`);
  }
  lines.push("");

  // Image declarations for backgrounds, Event CGs, character poses, and props
  const allBgs = [...(project.customBackgrounds || []), ...(project._starterBgs || [])];
  for (const bg of allBgs) {
    if (bg.path) lines.push(`image ${safeRenpyId(bg.id, "bg")} = "${bg.path}"`);
  }
  const allCgs = [...(project.customCgs || []), ...(project._starterCgs || [])];
  for (const cg of allCgs) {
    if (cg.path) lines.push(`image ${safeRenpyId(cg.id, "cg")} = "${cg.path}"`);
  }
  const allChars = [...(project.customCharacters || []), ...(project._starterChars || [])];
  for (const ch of allChars) {
    for (const [poseKey, poseObj] of Object.entries(ch.poses || {})) {
      if (poseObj.path) lines.push(`image ${safeRenpyId(ch.id + "_" + poseKey, "ch")} = "${poseObj.path}"`);
    }
  }
  lines.push("");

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
        if (def.min !== undefined && def.max !== undefined) {
          lines.push(`${indent}$ ${vid} = max(${Number(def.min)}, min(${Number(def.max)}, ${vid}))`);
        }
      }
    }
  };

  const condToPy = (conds) => {
    if (!conds || !conds.length) return "True";
    return conds
      .map((c) => {
        const vid = safeRenpyId(c.varId, "var");
        const def = (project.variables || []).find((v) => v.id === c.varId);
        const rhs = def?.type === "flag"
          ? (c.value === true || c.value === "true" ? "True" : "False")
          : Number(c.value ?? 0);
        const opMap = { gte: ">=", lte: "<=", gt: ">", lt: "<", ne: "!=", eq: "==" };
        return `(${vid} ${opMap[c.op] || "=="} ${rhs})`;
      })
      .join(" and ");
  };

  // Entry label start
  lines.push(`label start:`);
  lines.push(`    jump ${safeRenpyId(project.entryNode, "node")}`);
  lines.push("");

  // Emit every scene node
  for (const node of project.nodes || []) {
    lines.push(`label ${safeRenpyId(node.id, "node")}:`);
    if (node.type === "ending_check") {
      lines.push(`    jump cv_evaluate_endings`);
      lines.push("");
      continue;
    }

    if (node.cgId) {
      lines.push(`    scene ${safeRenpyId(node.cgId, "cg")}`);
    } else {
      if (node.bg) lines.push(`    scene ${safeRenpyId(node.bg, "bg")}`);
      if (node.charId && node.charId !== "none") {
        lines.push(`    show ${safeRenpyId(node.charId + "_" + (node.pose || "neutral"), "ch")} at center`);
      }
    }

    if (node.type === "dialogue") {
      if (node.speaker) lines.push(`    "${escapeRenpyText(node.speaker)}" "${escapeRenpyText(node.text)}"`);
      else lines.push(`    "${escapeRenpyText(node.text)}"`);
      lines.push(`    jump ${node.next ? safeRenpyId(node.next, "node") : "cv_evaluate_endings"}`);
    } else if (node.type === "choice") {
      lines.push(`    menu:`);
      if (node.text) {
        if (node.speaker) lines.push(`        "${escapeRenpyText(node.speaker)}" "${escapeRenpyText(node.text)}"`);
        else lines.push(`        "${escapeRenpyText(node.text)}"`);
      }
      for (const ch of node.choices || []) {
        lines.push(`        "${escapeRenpyText(ch.text)}":`);
        emitEffects(ch.effects, "            ");
        lines.push(`            jump ${ch.next ? safeRenpyId(ch.next, "node") : "cv_evaluate_endings"}`);
      }
    } else if (node.type === "schedule_day") {
      const maxD = Number(project.calendar?.maxDays || 7);
      const afterLbl = node.afterMaxDaysNext ? safeRenpyId(node.afterMaxDaysNext, "node") : "cv_evaluate_endings";
      lines.push(`    if cv_day > ${maxD}:`);
      lines.push(`        jump ${afterLbl}`);
      lines.push(`    menu:`);
      lines.push(`        "${escapeRenpyText(node.text || "Choose today's schedule:")}"`);
      for (const act of node.actions || []) {
        lines.push(`        "${escapeRenpyText(act.text)}":`);
        emitEffects(act.effects, "            ");
        if (act.eventBg) lines.push(`            scene ${safeRenpyId(act.eventBg, "bg")}`);
        if (act.eventPose && node.charId) {
          lines.push(`            show ${safeRenpyId(node.charId + "_" + act.eventPose, "ch")} at center`);
        }
        lines.push(`            "${escapeRenpyText(act.eventText || "Schedule complete!")}"`);
        lines.push(`            $ cv_day += 1`);
        lines.push(`            jump ${safeRenpyId(node.id, "node")}`);
      }
    }
    lines.push("");
  }

  // Priority-ordered multi-ending evaluator
  lines.push(`label cv_evaluate_endings:`);
  const endings = project.endings || [];
  endings.forEach((end, idx) => {
    const kw = idx === 0 ? "if" : "elif";
    lines.push(`    ${kw} ${condToPy(end.conditions)}:`);
    if (end.cgId) {
      lines.push(`        scene ${safeRenpyId(end.cgId, "cg")}`);
    } else {
      if (end.bg) lines.push(`        scene ${safeRenpyId(end.bg, "bg")}`);
      if (end.charId) lines.push(`        show ${safeRenpyId(end.charId + "_" + (end.pose || "wink_letter"), "ch")} at center`);
    }
    lines.push(`        "${escapeRenpyText(end.title)}" "${escapeRenpyText(end.text)}"`);
    lines.push(`        return`);
  });
  lines.push(`    return`);
  return lines.join("\n") + "\n";
}

export async function exportRenpyZip(project, fetchAssetBytes) {
  const { exportProject, assetFiles } = await collectReferencedAssets(project, fetchAssetBytes);
  const rpy = generateRenpyScript(exportProject);
  const slug = slugify(project.title);
  const entries = [
    { path: "game/script.rpy", data: rpy },
    {
      path: "RENPY_QUICKSTART.txt",
      data:
        `How to run in Ren'Py 8.x:\n` +
        `1. Create a new blank project in the Ren'Py Launcher.\n` +
        `2. Copy the 'game/' folder from this ZIP into your Ren'Py project folder (overwriting game/script.rpy).\n` +
        `3. Click 'Launch Project' in Ren'Py!\n`,
    },
  ];
  for (const [relPath, bytes] of assetFiles.entries()) {
    entries.push({ path: `game/${relPath}`, data: bytes });
  }
  return {
    filename: `${slug}_RenPy_Source.zip`,
    blob: await buildZipBlob(entries),
    rpySource: rpy,
  };
}
