# SKYLINE TACTICAL: DUAL-FOCUS 60

> **60-Second Esports Flick-Aim (`ms`) & Minimap Camera-Snap (`Map Awareness %`) Pre-Match Warmup & Booth Challenge**  
> Built for **Cloud9 × JetBrains: Sky's The Limit Hackathon 2026** (*Category 3: Event Mini Game* + *AI-Powered Workflow Showcase*)

- **Play Live in Browser (Zero Install):** https://rokjin001.github.io/clutch-above-the-clouds/
- **AI Workflow & 3,000-Run Telemetry Report:** [`AI_SHOWCASE.md`](./AI_SHOWCASE.md)
- **License:** [MIT](./LICENSE)

---

## Why Esports Players & Booth Fans Love It

Most convention booth mini-games are simple whack-a-mole clickers with no connection to real competitive play. **`SKYLINE TACTICAL: DUAL-FOCUS 60`** trains and benchmarks the **two core cognitive-motor skills** shared across tactical FPS shooters and MOBAs — using **mouse-first unified controls** in an addictive 60-second round:

1. **Precision Flick-Aim & Headshot Discipline (`Median Reaction ms`):**
   - Click hostile drones across a 3-sector panoramic sky facility (`2880 × 560`).
   - Hit the glowing center optic (`45%` inner radius) for a **1.5× Headshot Crit**, crystalline audio confirm, and `<260ms` Fast-Flick bonus.
   - **Trigger Discipline:** Hold fire on emerald **Ally Shield Beacons** (`+100` discipline bonus; shooting an ally costs `-250` pts and breaks combo).
2. **Peripheral Minimap Awareness & Fast Camera-Snap (`Map Awareness %`):**
   - Watch the live bottom-right **Tactical Radar Minimap**!
   - When an off-screen **Crimson Flanker** breaches an adjacent sector (`SECTOR A: SKY HANGAR`, `SECTOR MID: SPIRE PLAZA`, or `SECTOR B: ORBITAL RELAY`), concentric crimson radar rings pulse on the minimap.
   - **Click that sector directly on the Minimap** (or press optional `1 / 2 / 3` / `A / S / D` hotkeys) to trigger a **`140ms` Whip-Pan Camera Snap** across the sky arena and neutralize the flanker before your sector is breached!

---

## 4-Phase 60-Second Booth Progression

| Time Window | Phase | Focus |
| :--- | :--- | :--- |
| **`0s – 10s`** | `PHASE 1 · FLICK CALIBRATION` | Pure main-viewport flick & headshot warmup in Sector Mid |
| **`10s – 20s`** | `PHASE 2 · MINIMAP SNAP DRILL` | Guided first off-screen radar ping + `140ms` camera whip-pan |
| **`20s – 48s`** | `PHASE 3 · DUAL-FOCUS LIVE` | Concurrent flick targets, ally hold-fire decoys & multi-sector flanks |
| **`48s – 60s`** | `FINAL 12s · CLUTCH OVERDRIVE 2×` | `2×` score multiplier, faster flank rotations & clutch timer pulse |

At `0.0s`, players receive a **Post-Match Esports Telemetry Card** featuring their **Median Flick (`ms`)**, **Shot Accuracy (`%`)**, **Map Awareness (`%`)**, **Headshot Rate (`%`)**, **APM**, one of **6 bespoke Rank Crests** (`BRONZE RECRUIT` → `SKY SOVEREIGN`; incomplete runs are strictly capped at `BRONZE RECRUIT`), and a persistent **Top-10 Local Booth Leaderboard** with instant `SPACE` replay.

---

## Project Structure & JetBrains PyCharm Workflow

Developed and calibrated with **JetBrains PyCharm Professional 2024.3.1.1**:

```text
clutch-above-the-clouds/
├── index.html               # Booth kiosk shell, live telemetry HUD & post-match card
├── ui/styles.css            # Sky-blue (#009EE0) holographic esports UI styling
├── game/engine.js           # 60Hz panoramic 3-sector camera, minimap radar & particle engine
├── audio/sfx.js             # Layered Web Audio tactical SFX (transients, radar pings, whip-pan)
├── storage/leaderboard.js   # 6-tier rank evaluator & localStorage Top-10 booth leaderboard
├── assets/                  # 14 bespoke sky-sector backgrounds, radar blueprint, drones & crests
├── tools/
│   ├── playtest_sim.py      # 3,000-run Python Monte Carlo dual-focus difficulty balancer
│   ├── balance_report.json  # Output telemetry across Casual, Ranked Grinder & Pro profiles
│   └── cut_sprites.py       # Border flood-fill alpha-matting & dark-slate QA contact sheet tool
└── .idea/                   # JetBrains PyCharm project & run configurations
```

### Running Locally & Re-Running the 3,000-Run Simulator

```bash
# 1. Re-run the 3,000-run Python balance simulator
python tools/playtest_sim.py

# 2. Serve the zero-dependency ES Module web game locally
python -m http.server 8080
# Open http://localhost:8080
```
