"""
1,000-Run Automated AI Playtest Difficulty Balancer for CLUTCH ABOVE THE CLOUDS.
Simulates Beginner, Casual Booth Fan, and Pro Esports reaction profiles across 60s (3,600 ticks @ 60Hz)
to tune target spawn cadence, shrink rate, and final-10s OVERTIME CLUTCH pressure.
"""
import json
import math
import random
from dataclasses import dataclass, asdict

@dataclass
class BalanceConfig:
    round_seconds: float = 60.0
    overtime_start: float = 50.0
    base_spawn_interval: float = 0.88
    min_spawn_interval: float = 0.36
    base_radius: float = 44.0
    min_radius: float = 24.0
    base_lifetime: float = 1.45
    min_lifetime: float = 0.62
    max_altitude: float = 100.0
    start_altitude: float = 55.0
    hit_altitude_gain: float = 3.8
    miss_altitude_loss: float = 16.0
    expire_altitude_loss: float = 14.5

PROFILES = {
    "Beginner": {"reaction_mean": 0.62, "reaction_sd": 0.14, "accuracy": 0.72},
    "Casual_Booth_Fan": {"reaction_mean": 0.44, "reaction_sd": 0.10, "accuracy": 0.84},
    "Esports_Pro": {"reaction_mean": 0.28, "reaction_sd": 0.06, "accuracy": 0.94},
}

def simulate_run(cfg: BalanceConfig, profile: dict, seed: int):
    rng = random.Random(seed)
    t = 0.0
    alt = cfg.start_altitude
    score = 0
    combo = 0
    max_combo = 0
    hits = 0
    misses = 0
    survived = 0.0

    while t < cfg.round_seconds and alt > 0:
        progress = t / cfg.round_seconds
        overtime = t >= cfg.overtime_start
        spawn_dt = cfg.base_spawn_interval - (cfg.base_spawn_interval - cfg.min_spawn_interval) * (progress ** 1.15)
        if overtime:
            spawn_dt *= 0.82
        life = cfg.base_lifetime - (cfg.base_lifetime - cfg.min_lifetime) * progress
        if overtime:
            life *= 0.85

        react = max(0.14, rng.gauss(profile["reaction_mean"], profile["reaction_sd"]))
        if react <= life and rng.random() < profile["accuracy"]:
            hits += 1
            combo += 1
            max_combo = max(max_combo, combo)
            mult = min(8, 1 + combo // 4)
            speed_bonus = int(max(0, (life - react) / life) * 120)
            score += (100 + speed_bonus) * mult * (2 if overtime else 1)
            alt = min(cfg.max_altitude, alt + cfg.hit_altitude_gain)
        else:
            misses += 1
            combo = 0
            alt -= cfg.expire_altitude_loss if react > life else cfg.miss_altitude_loss

        t += spawn_dt
        survived = min(cfg.round_seconds, t)

    return {
        "survived": survived,
        "cleared": alt > 0 and survived >= cfg.round_seconds,
        "score": score,
        "max_combo": max_combo,
        "accuracy": round(hits / max(1, hits + misses) * 100, 1),
    }

def main():
    cfg = BalanceConfig()
    report = {"config": asdict(cfg), "runs_per_profile": 1000, "profiles": {}}
    for name, prof in PROFILES.items():
        runs = [simulate_run(cfg, prof, seed=10000 + i) for i in range(1000)]
        avg_surv = sum(r["survived"] for r in runs) / len(runs)
        clear_rate = sum(1 for r in runs if r["cleared"]) / len(runs) * 100
        avg_score = sum(r["score"] for r in runs) / len(runs)
        avg_combo = sum(r["max_combo"] for r in runs) / len(runs)
        report["profiles"][name] = {
            "avg_survival_sec": round(avg_surv, 2),
            "clear_rate_pct": round(clear_rate, 1),
            "avg_score": int(avg_score),
            "avg_max_combo": round(avg_combo, 1),
        }
    out_path = r"c:\Users\Pc\Desktop\유틸\UtilBox-Site\clutch-above-the-clouds\tools\balance_report.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(json.dumps(report["profiles"], indent=2))

if __name__ == "__main__":
    main()
