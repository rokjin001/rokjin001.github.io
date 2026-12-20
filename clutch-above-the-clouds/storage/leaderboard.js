const KEY = "c9_clutch_clouds_leaderboard_v1";

const DEFAULT_BOARD = [
  { tag: "SKY", score: 24800, acc: 95, combo: 26, grade: "S+", mode: "BOOTH PRO" },
  { tag: "BLZ", score: 18450, acc: 91, combo: 19, grade: "S", mode: "BOOTH" },
  { tag: "JET", score: 13200, acc: 86, combo: 14, grade: "A", mode: "BOOTH" },
  { tag: "VCT", score: 8900, acc: 81, combo: 10, grade: "B", mode: "BOOTH" },
  { tag: "LCS", score: 5400, acc: 76, combo: 7, grade: "B", mode: "BOOTH" },
];

export class BoothLeaderboard {
  static load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return DEFAULT_BOARD.map(r => ({ ...r }));
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_BOARD.map(r => ({ ...r }));
    } catch {
      return DEFAULT_BOARD.map(r => ({ ...r }));
    }
  }

  static saveEntry(entry) {
    const list = BoothLeaderboard.load();
    list.push(entry);
    list.sort((a, b) => b.score - a.score);
    const top10 = list.slice(0, 10);
    try {
      localStorage.setItem(KEY, JSON.stringify(top10));
    } catch {}
    const rank = top10.findIndex(x => x === entry) + 1;
    return { board: top10, rank: rank || null };
  }

  static computeGrade(score, acc, cleared) {
    if (cleared && score >= 22000 && acc >= 90) return "S+";
    if (cleared && score >= 15000) return "S";
    if (score >= 9500) return "A";
    if (score >= 5000) return "B";
    return "C";
  }
}
