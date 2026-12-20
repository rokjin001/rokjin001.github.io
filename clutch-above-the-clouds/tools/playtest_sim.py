"""
3,000-Run Automated Dual-Focus Esports Balance Simulator for SKYLINE TACTICAL: DUAL-FOCUS 60.
Models both Tactical FPS Flick Reaction (ms + Fitts'-Law cursor travel + Headshot %) and MOBA-style
Peripheral Minimap Radar Check Latency (ms) across 3 player archetypes (1,000 runs each = 3,000 runs)
to calibrate Sector Integrity survival, 60-second Phase 1-4 pacing, and 6 Booth Benchmark Tiers.
"""
import json
from pathlib import Path
import random
import statistics
from dataclasses import dataclass, asdict


@dataclass
class DualFocusConfig:
    round_seconds: float = 60.0
    overdrive_start: float = 48.0
    start_integrity: float = 100.0
    flank_breach_loss: float = 9.0
    expire_loss: float = 4.0
    miss_loss: float = 2.5
    ally_hit_loss: float = 7.0
    main_hit_heal: float = 3.2
    flank_clear_heal: float = 7.5
    cursor_travel_ms: float = 155.0


PROFILES = {
    "Casual_Booth_Visitor": {
        "flick_mean_ms": 470,
        "flick_sd_ms": 110,
        "shot_acc": 0.75,
        "headshot_rate": 0.20,
        "radar_check_mean_ms": 1850,
        "radar_check_sd_ms": 520,
        "radar_notice_prob": 0.62,
        "discipline_prob": 0.84,
    },
    "Ranked_Esports_Grinder": {
        "flick_mean_ms": 335,
        "flick_sd_ms": 68,
        "shot_acc": 0.86,
        "headshot_rate": 0.38,
        "radar_check_mean_ms": 1080,
        "radar_check_sd_ms": 280,
        "radar_notice_prob": 0.84,
        "discipline_prob": 0.93,
    },
    "Pro_Stage_Warmup": {
        "flick_mean_ms": 225,
        "flick_sd_ms": 42,
        "shot_acc": 0.94,
        "headshot_rate": 0.56,
        "radar_check_mean_ms": 640,
        "radar_check_sd_ms": 160,
        "radar_notice_prob": 0.96,
        "discipline_prob": 0.98,
    },
}


def eval_tier(score: int, map_pct: float, med_ms: float, cleared: bool) -> str:
    if not cleared:
        return "BRONZE RECRUIT"
    if score >= 38000 and map_pct >= 85 and med_ms <= 320:
        return "SKY SOVEREIGN"
    if score >= 30000 and map_pct >= 75 and med_ms <= 380:
        return "APEX COMMANDER"
    if score >= 23500 and map_pct >= 65 and med_ms <= 450:
        return "DIAMOND TACTICIAN"
    if score >= 17000:
        return "GOLD STRIKER"
    if score >= 10500:
        return "SILVER VANGUARD"
    return "BRONZE RECRUIT"


def simulate_run(cfg: DualFocusConfig, prof: dict, seed: int) -> dict:
    rng = random.Random(seed)
    t = 0.35
    next_flank = 10.3
    integrity = cfg.start_integrity
    score = 0
    combo = 0
    max_combo = 0
    shots = 0
    hits = 0
    headshots = 0
    flick_ms_list = []
    flanks_spawned = 0
    flanks_cleared = 0

    while t < cfg.round_seconds and integrity > 0:
        overdrive = t >= cfg.overdrive_start
        progress = t / cfg.round_seconds
        od_mult = 2 if overdrive else 1

        # Process off-screen minimap flanker event if scheduled
        if t >= next_flank:
            flanks_spawned += 1
            flank_window_ms = 4400 if t < 20 else (3000 if overdrive else 3500)
            noticed = rng.random() < prof["radar_notice_prob"]
            snap_ms = max(260, rng.gauss(prof["radar_check_mean_ms"], prof["radar_check_sd_ms"]))
            flick_ms = max(110, rng.gauss(prof["flick_mean_ms"], prof["flick_sd_ms"]))

            if noticed and (snap_ms + flick_ms) <= flank_window_ms and rng.random() < prof["shot_acc"]:
                shots += 1
                hits += 1
                flanks_cleared += 1
                combo += 1
                max_combo = max(max_combo, combo)
                hs = rng.random() < prof["headshot_rate"]
                if hs:
                    headshots += 1
                flick_ms_list.append(flick_ms)
                snap_bonus = 160 if snap_ms < 950 else 110
                combo_mult = min(4.0, 1.0 + (combo // 5) * 0.5)
                fast_bonus = 75 if flick_ms <= 260 else 0
                pts = round((380 * (1.5 if hs else 1.0) + fast_bonus) * combo_mult * od_mult)
                score += snap_bonus + pts
                integrity = min(100.0, integrity + cfg.flank_clear_heal)
            else:
                combo = 0
                integrity -= cfg.flank_breach_loss

            flank_gap = 4.6 if t < 20 else (2.85 if overdrive else 4.2 - progress * 0.9)
            next_flank = t + flank_gap

        if integrity <= 0:
            break

        # Main viewport target
        roll = rng.random()
        is_ally = (t >= 20.0) and (roll < 0.14)
        is_flick = (not is_ally) and (roll < (0.52 if overdrive else 0.34))

        if is_ally:
            if rng.random() < prof["discipline_prob"]:
                score += 100
            else:
                shots += 1
                combo = 0
                score = max(0, score - 250)
                integrity -= cfg.ally_hit_loss
        else:
            life_ms = max(880, ((1380 if is_flick else 1650) - progress * 420))
            flick_ms = max(105, rng.gauss(prof["flick_mean_ms"], prof["flick_sd_ms"]))
            if flick_ms <= life_ms:
                shots += 1
                if rng.random() < prof["shot_acc"]:
                    hits += 1
                    combo += 1
                    max_combo = max(max_combo, combo)
                    hs = rng.random() < prof["headshot_rate"]
                    if hs:
                        headshots += 1
                    flick_ms_list.append(flick_ms)
                    base_pts = 240 if is_flick else 135
                    combo_mult = min(4.0, 1.0 + (combo // 5) * 0.5)
                    fast_bonus = 75 if flick_ms <= 260 else 0
                    score += round((base_pts * (1.5 if hs else 1.0) + fast_bonus) * combo_mult * od_mult)
                    integrity = min(100.0, integrity + cfg.main_hit_heal)
                else:
                    combo = 0
                    integrity -= cfg.miss_loss
            else:
                combo = 0
                integrity -= cfg.expire_loss

        base_gap = 0.86 if t < 10 else (0.96 if t < 20 else (0.56 if overdrive else 0.76 - progress * 0.16))
        # Include human cursor travel & post-snap re-centering overhead so simulated run totals match live human play
        t += max(0.46, base_gap) + (cfg.cursor_travel_ms / 1000.0)

    survived = min(cfg.round_seconds, t)
    cleared = integrity > 0 and survived >= cfg.round_seconds
    med_ms = round(statistics.median(flick_ms_list)) if flick_ms_list else 560
    map_pct = round((flanks_cleared / max(1, flanks_spawned)) * 100, 1)
    acc_pct = round((hits / max(1, shots)) * 100, 1)
    tier = eval_tier(score, map_pct, med_ms, cleared)
    return {
        "survived": survived,
        "cleared": cleared,
        "score": score,
        "median_flick_ms": med_ms,
        "map_awareness_pct": map_pct,
        "accuracy_pct": acc_pct,
        "tier": tier,
    }


def main():
    cfg = DualFocusConfig()
    report = {
        "game": "SKYLINE TACTICAL: DUAL-FOCUS 60",
        "total_simulated_runs": 3000,
        "runs_per_profile": 1000,
        "config": asdict(cfg),
        "profiles": {},
    }
    for name, prof in PROFILES.items():
        runs = [simulate_run(cfg, prof, seed=30000 + i) for i in range(1000)]
        tiers = {}
        for r in runs:
            tiers[r["tier"]] = tiers.get(r["tier"], 0) + 1
        report["profiles"][name] = {
            "clear_rate_pct": round(sum(1 for r in runs if r["cleared"]) / 10.0, 1),
            "avg_score": round(sum(r["score"] for r in runs) / len(runs)),
            "avg_median_flick_ms": round(sum(r["median_flick_ms"] for r in runs) / len(runs)),
            "avg_map_awareness_pct": round(sum(r["map_awareness_pct"] for r in runs) / len(runs), 1),
            "avg_accuracy_pct": round(sum(r["accuracy_pct"] for r in runs) / len(runs), 1),
            "tier_distribution": tiers,
        }
    out_path = Path(__file__).resolve().parent / "balance_report.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(json.dumps(report["profiles"], indent=2))


if __name__ == "__main__":
    main()
