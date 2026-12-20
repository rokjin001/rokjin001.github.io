# AI_SHOWCASE.md — How Our 4-Agent AI Org Built & Balanced *CLUTCH ABOVE THE CLOUDS*

> Prepared for the **$1,000 "Best AI-Powered Workflow Story"** bonus prize — **Cloud9 × JetBrains: Sky's The Limit Hackathon 2026** (Category 3: Event Mini Game).

## 1. The Multi-Agent Workflow (Built Like a Mini Esports Org)
Instead of prompting a single model to dump a monolithic HTML file, we operated a structured 4-role AI workflow alongside JetBrains tooling:

| Role | Responsibilities | Concrete Output |
|---|---|---|
| **Strategy / Game Design (CSO)** | Booth fan psychology, 60s replay hook, Clutch Card grading | Designed 1-hand mouse loop, cloud-drift arena, and 10s Overtime Clutch |
| **Technical Architecture & Compliance (CTO)** | Official Devpost rule audit, deterministic 60Hz PRNG, audio hygiene | Separated `game/`, `audio/`, `storage/`, `ui/`, `tools/`; eliminated audio drones |
| **Lead Implementation & QA (CEO)** | Canvas 60fps engine, 3,000-run Python balance simulator, visual QA | Built playable kiosk app + ran automated difficulty tuning |
| **JetBrains IDE Workflow** | Project inspection, Python simulator profiling & JS refactoring | Verified clean modular ES modules and reproducible Python balance script |

## 2. Data-Driven Difficulty Balancing via 3,000 Automated AI Playtests
Rather than guessing spawn rates and altitude penalties by hand, we wrote [`tools/playtest_sim.py`](./tools/playtest_sim.py) to simulate **1,000 seeded 60-second runs per skill tier** (3,000 runs total across *Beginner*, *Casual Booth Fan*, and *Esports Pro*).

### Iteration 1 (Too Easy — Low Booth Replay Tension)
- `hit_altitude_gain = 7.5`, `miss_altitude_loss = 11.0`, `min_lifetime = 0.82s`
- **Result**: Beginners cleared **90.8%** of runs (`58.4s` avg) and Casual Fans cleared **99.9%** — almost nobody felt clutch pressure.

### Iteration 2 (Tuned Booth Sweet Spot — Shipped in `game/engine.js`)
- `hit_altitude_gain = 3.8`, `miss_altitude_loss = 16.0`, `expire_altitude_loss = 14.5`, `min_lifetime = 0.62s`
- **Result** (full output saved in [`tools/balance_report.json`](./tools/balance_report.json)):

| Simulated Player Profile | Avg Survival | 60s Clear Rate | Avg Score | Avg Max Combo |
|---|---:|---:|---:|---:|
| **Beginner** (`620ms` reaction, 72% acc) | `24.4s` | `0.0%` | `5,445` | `7.2×` |
| **Casual Booth Fan** (`440ms` reaction, 84% acc) | **`53.4s`** | **`64.1%`** | `28,206` | `16.4×` |
| **Esports Pro** (`280ms` reaction, 94% acc) | `60.0s` | `100.0%` | `85,261` | `38.6×` |

**Why this matters for a live Cloud9 booth**: Casual fans reach the final 10-second **OVERTIME CLUTCH** on most runs (`53.4s` avg, `64.1%` clear), creating maximum crowd excitement and "one more 60-second try!" replayability, while esports pros can chase `S+` scores above 80,000.
