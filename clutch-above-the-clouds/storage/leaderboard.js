const KEY = "skyline_tactical_dualfocus_lb_v4";

export const TIERS = [
  { id: "sovereign", name: "SKY SOVEREIGN", short: "SOV", minScore: 38000, minMap: 85, maxMs: 320, asset: "./assets/rank_radiant.png", color: "#38bdf8" },
  { id: "apex", name: "APEX COMMANDER", short: "APX", minScore: 30000, minMap: 75, maxMs: 380, asset: "./assets/rank_apex.png", color: "#60a5fa" },
  { id: "diamond", name: "DIAMOND TACTICIAN", short: "DIA", minScore: 23500, minMap: 65, maxMs: 450, asset: "./assets/rank_diamond.png", color: "#7dd3fc" },
  { id: "gold", name: "GOLD STRIKER", short: "GLD", minScore: 17000, minMap: 0, maxMs: 9999, asset: "./assets/rank_gold.png", color: "#fde047" },
  { id: "silver", name: "SILVER VANGUARD", short: "SLV", minScore: 10500, minMap: 0, maxMs: 9999, asset: "./assets/rank_silver.png", color: "#cbd5e1" },
  { id: "bronze", name: "BRONZE RECRUIT", short: "BRZ", minScore: 0, minMap: 0, maxMs: 9999, asset: "./assets/rank_bronze.png", color: "#d97766" },
];

const DEFAULT_BOARD = [
  { tag: "SKY", score: 41200, medianMs: 268, mapPct: 92, acc: 94, tierId: "sovereign" },
  { tag: "ACE", score: 33450, medianMs: 318, mapPct: 83, acc: 90, tierId: "apex" },
  { tag: "VEX", score: 30800, medianMs: 346, mapPct: 78, acc: 88, tierId: "apex" },
  { tag: "FLK", score: 26900, medianMs: 374, mapPct: 75, acc: 86, tierId: "diamond" },
  { tag: "ZEN", score: 24100, medianMs: 412, mapPct: 67, acc: 84, tierId: "diamond" },
  { tag: "MID", score: 21400, medianMs: 448, mapPct: 67, acc: 81, tierId: "gold" },
  { tag: "KAI", score: 18650, medianMs: 485, mapPct: 58, acc: 78, tierId: "gold" },
  { tag: "NOV", score: 15200, medianMs: 522, mapPct: 50, acc: 75, tierId: "silver" },
  { tag: "RIO", score: 12300, medianMs: 558, mapPct: 42, acc: 72, tierId: "silver" },
  { tag: "ROK", score: 8900, medianMs: 610, mapPct: 33, acc: 68, tierId: "bronze" },
];

function sanitizeEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const tag = String(raw.tag || "SKY").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "SKY";
  const score = Number.isFinite(Number(raw.score)) ? Math.max(0, Math.round(Number(raw.score))) : 0;
  const medianMs = raw.medianMs == null ? null : (Number.isFinite(Number(raw.medianMs)) ? Math.round(Number(raw.medianMs)) : null);
  const mapPct = Number.isFinite(Number(raw.mapPct)) ? Math.max(0, Math.min(100, Math.round(Number(raw.mapPct)))) : 0;
  const acc = Number.isFinite(Number(raw.acc)) ? Math.max(0, Math.min(100, Math.round(Number(raw.acc)))) : 0;
  const tierId = TIERS.some(t => t.id === raw.tierId) ? raw.tierId : "bronze";
  return { tag, score, medianMs, mapPct, acc, tierId };
}

export class BoothLeaderboard {
  static getTierById(id) {
    return TIERS.find(t => t.id === id) || TIERS[TIERS.length - 1];
  }

  static evaluateTier({ score, mapPct, medianMs, cleared }) {
    // Incomplete runs (0% Sector Integrity early wipe) are strictly capped at BRONZE RECRUIT
    if (!cleared) {
      return TIERS[TIERS.length - 1];
    }
    const effMs = medianMs == null ? 9999 : medianMs;
    for (const tier of TIERS) {
      if (score >= tier.minScore && mapPct >= tier.minMap && effMs <= tier.maxMs) {
        return tier;
      }
    }
    return TIERS[TIERS.length - 1];
  }

  static load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return DEFAULT_BOARD.map(r => ({ ...r }));
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return DEFAULT_BOARD.map(r => ({ ...r }));
      const clean = parsed.map(sanitizeEntry).filter(Boolean);
      return clean.length ? clean.slice(0, 10) : DEFAULT_BOARD.map(r => ({ ...r }));
    } catch {
      return DEFAULT_BOARD.map(r => ({ ...r }));
    }
  }

  static saveEntry(entry) {
    const cleanEntry = sanitizeEntry(entry);
    if (!cleanEntry) return { board: BoothLeaderboard.load(), rank: null };
    const list = BoothLeaderboard.load();
    list.push(cleanEntry);
    list.sort((a, b) => b.score - a.score);
    const top10 = list.slice(0, 10);
    try {
      localStorage.setItem(KEY, JSON.stringify(top10));
    } catch {}
    const rank = top10.findIndex(x => x === cleanEntry) + 1;
    return { board: top10, rank: rank || null };
  }
}
