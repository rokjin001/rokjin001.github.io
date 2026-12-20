const KEY = "skyline_tactical_dualfocus_lb_v2";

export const TIERS = [
  { id: "radiant", name: "SKY RADIANT", short: "RAD", minScore: 58000, minMap: 85, maxMs: 285, asset: "./assets/rank_radiant.png", color: "#38bdf8" },
  { id: "apex", name: "APEX COMMANDER", short: "APX", minScore: 40000, minMap: 75, maxMs: 360, asset: "./assets/rank_apex.png", color: "#60a5fa" },
  { id: "diamond", name: "DIAMOND TACTICIAN", short: "DIA", minScore: 28000, minMap: 62, maxMs: 430, asset: "./assets/rank_diamond.png", color: "#7dd3fc" },
  { id: "gold", name: "GOLD STRIKER", short: "GLD", minScore: 19500, minMap: 0, maxMs: 9999, asset: "./assets/rank_gold.png", color: "#fde047" },
  { id: "silver", name: "SILVER VANGUARD", short: "SLV", minScore: 11500, minMap: 0, maxMs: 9999, asset: "./assets/rank_silver.png", color: "#cbd5e1" },
  { id: "bronze", name: "BRONZE RECRUIT", short: "BRZ", minScore: 0, minMap: 0, maxMs: 9999, asset: "./assets/rank_bronze.png", color: "#d97766" },
];

const DEFAULT_BOARD = [
  { tag: "SKY", score: 68400, medianMs: 228, mapPct: 92, acc: 95, tierId: "radiant" },
  { tag: "ACE", score: 44800, medianMs: 312, mapPct: 83, acc: 90, tierId: "apex" },
  { tag: "FLK", score: 32600, medianMs: 358, mapPct: 75, acc: 87, tierId: "diamond" },
  { tag: "MID", score: 21900, medianMs: 482, mapPct: 55, acc: 80, tierId: "gold" },
  { tag: "ROK", score: 14200, medianMs: 540, mapPct: 40, acc: 74, tierId: "silver" },
];

function sanitizeEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const tag = String(raw.tag || "SKY").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "SKY";
  const score = Number.isFinite(Number(raw.score)) ? Math.max(0, Math.round(Number(raw.score))) : 0;
  const medianMs = raw.medianMs == null ? null : (Number.isFinite(Number(raw.medianMs)) ? Math.round(Number(raw.medianMs)) : null);
  const mapPct = Number.isFinite(Number(raw.mapPct)) ? Math.max(0, Math.min(100, Math.round(Number(raw.mapPct)))) : 100;
  const acc = Number.isFinite(Number(raw.acc)) ? Math.max(0, Math.min(100, Math.round(Number(raw.acc)))) : 0;
  const tierId = TIERS.some(t => t.id === raw.tierId) ? raw.tierId : "bronze";
  return { tag, score, medianMs, mapPct, acc, tierId };
}

export class BoothLeaderboard {
  static getTierById(id) {
    return TIERS.find(t => t.id === id) || TIERS[TIERS.length - 1];
  }

  static evaluateTier({ score, mapPct, medianMs, cleared }) {
    const effMs = medianMs == null ? 9999 : medianMs;
    for (const tier of TIERS) {
      if (tier.id === "radiant" && !cleared) continue;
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
