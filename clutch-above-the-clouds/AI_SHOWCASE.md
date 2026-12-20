# AI_SHOWCASE.md — 4-Agent Esports Design Pivot & 3,000-Run Telemetry Calibration

**Project:** `SKYLINE TACTICAL: DUAL-FOCUS 60`  
**Hackathon:** Cloud9 × JetBrains — *Sky's The Limit Hackathon 2026* (Category 3: Event Mini Game + Best AI-Powered Workflow Story)  
**Live Booth Playable URL:** https://rokjin001.github.io/clutch-above-the-clouds/  
**JetBrains IDE Tooling:** JetBrains PyCharm Professional `2024.3.1.1` (Python Monte Carlo playtest balancer `tools/playtest_sim.py`, border flood-fill sprite alpha-matting pipeline `tools/cut_sprites.py`, and ES Module web runtime)

---

## 1. Honest Design Story: Why Our First Prototype Failed — And How a 4-Agent Esports Huddle Fixed It

Our first prototype was a generic 60-second target clicker reskinned with sky-jet sprites. During human playtesting, our Board Director immediately called out the flaw:

> *"How does clicking floating drones actually warm up an esports player before a match? Real esports requires split-second target flicking, precision aim, AND fast minimap camera movement to read off-screen flanks."*

Instead of patching visuals solo, we convened a structured **4-Agent Multi-Model Design Huddle** where each agent critiqued the prototype from a distinct discipline:

1. **Product & Esports UX Strategist (Claude CLI):** Identified the bridge between tactical FPS shooters (precision flick-aim + headshot discipline) and MOBAs (peripheral minimap awareness + fast camera snapping), proposing a unified 3-sector panoramic arena (`2880 × 560`) with a live post-match telemetry scorecard (`Median Flick ms`, `Shot Accuracy %`, `Map Awareness %`, `APM`).
2. **Systems & Compliance Architect (OpenAI Codex CLI):** Verified all official Cloud9 × JetBrains rules (100% original IP/art with zero unauthorized third-party logos, MIT open-source repo, JetBrains PyCharm workflow) and architected the `performance.now()` reaction-time sampler, `140ms` cubic-out camera whip-pan, and `3,000-run` Python Monte Carlo difficulty balancer (`tools/playtest_sim.py`).
3. **First-Time Player UX Reviewer (Muse Web Side-Chat):** Enforced **mouse-first unified controls** (eliminating mandatory `WASD` / `QWE` keyboard clutter for convention booth visitors — click targets in view to shoot, click pulsing off-screen radar sectors directly on the bottom-right **Tactical Minimap** to whip-pan snap the camera, with optional `1/2/3` or `A/S/D` hotkeys for PC pros) and designed the **zero-text 4-phase 60-second onboarding curve** (`0–10s` Flick Calibration → `10–20s` Guided Minimap Snap Drill → `20–48s` Dual-Focus Live → `48–60s` Final 12s Clutch Overdrive `2×`).
4. **Lead Engineering & Visual Pipeline Agent (Google Antigravity in JetBrains PyCharm):** Generated and alpha-matted **14 bespoke visual assets** (3 distinct 16:9 sky-facility sector arenas, 1 top-down orthographic tactical radar blueprint, 4 cel-shaded combat/ally drones, and 6 progressive esports rank crests), visually QA'd every cut PNG on a dark-slate contact sheet to eliminate white fringe, and implemented the 60fps HTML5 Canvas + layered Web Audio engine.

---

## 2. Quantitative AI Balancing: 3,000 Simulated Dual-Focus Runs in PyCharm

To ensure a first-time convention booth visitor enjoys a full 60-second adrenaline rush while high-elo players still face a genuine dual-focus skill ceiling, we wrote [`tools/playtest_sim.py`](./tools/playtest_sim.py) in **JetBrains PyCharm Professional 2024.3.1.1**.

The simulator models **both** Gaussian flick-aim reaction latency (`ms` + headshot bullseye ratio + green-ally trigger discipline) **and** peripheral minimap radar-check latency (`ms`) across **3,000 full 60-second runs** (`1,000` runs per player archetype). Our first simulation pass revealed that our initial `GOLD STRIKER` threshold (`9,800` pts) placed `98.8%` of casual visitors straight into Gold. Using the simulation telemetry ([`tools/balance_report.json`](./tools/balance_report.json)), we recalibrated all 6 rank gates into a clean competitive bell curve:

| Player Archetype (1,000 Runs Each) | 60s Survival | Avg Score | Median Flick | Map Awareness | Primary Earned Tier Distribution |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Casual Booth Visitor** | `100.0%` | `16,933` | `470 ms` | `45.3%` | `54.9%` Silver · `44.7%` Gold · `0.2%` Bronze |
| **Ranked Esports Grinder** | `100.0%` | `28,503` | `335 ms` | `72.2%` | `42.4%` Diamond · `32.8%` Gold · `24.7%` Apex |
| **Pro Stage Warmup** | `100.0%` | `58,724` | `225 ms` | `90.3%` | `64.7%` **SKY SOVEREIGN** · `32.4%` Apex |

---

## 3. Automated Sprite Alpha-Matting & Visual QA Pipeline (`tools/cut_sprites.py`)

Standard luminance threshold cutouts often chew into white sci-fi armor highlights or eat translucent emerald energy rings. In [`tools/cut_sprites.py`](./tools/cut_sprites.py), we engineered a **max-channel distance-from-white border flood-fill with 2px background color decontamination** and connected-component island filtering (`<150px` speck removal), outputting a dark-slate QA contact sheet before shipping a single sprite to production.

---

## 4. Transparency & Licensing

- **100% Original Assets, Clean CC0 BGM & Branding:** All 14 visual assets, 7 split-layer 44.1kHz tactical FPS SFX samples (`tools/build_sfx_wavs.py`), and ES Module source files were created specifically for this hackathon under the **MIT License**; the 143 BPM Liquid Drum & Bass BGM loop (`assets/bgm_skyline_dnb.mp3`) is sourced from `"Black Diamond"` by *withthelove* under **CC0 1.0 Universal Public Domain** ([`assets/LICENSE-BGM.txt`](./assets/LICENSE-BGM.txt)), with zero copyrighted third-party game assets or unauthorized trademarks.
- **Zero External Runtime Dependencies:** Runs instantaneously at 60fps in any modern desktop or booth kiosk browser with offline `localStorage` Top-10 Leaderboard persistence.
