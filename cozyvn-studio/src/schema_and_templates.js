/**
 * CozyVN Studio — Canonical Project Schema, Static Graph Validator, & 3 Playable Starter Templates
 * Unifies Desktop (16:9) & Smartphone Portrait (9:16) VN/Dating-Sim creation with 100% deterministic
 * state semantics across HTML5/PWA, Capacitor Mobile App, and Ren'Py (.rpy) exports.
 */

export const STARTER_ASSETS = {
  backgrounds: [
    { id: "bg_cafe", name: "Cozy Bakery & Tea Café", path: "assets/backgrounds/bg_cozy_cafe_day.png" },
    { id: "bg_courtyard", name: "Sakura Academy Courtyard", path: "assets/backgrounds/bg_sakura_courtyard.png" },
    { id: "bg_bedroom", name: "Pastel Study Bedroom", path: "assets/backgrounds/bg_cozy_bedroom_desk.png" },
    { id: "bg_starlight", name: "Starlight Lantern Park", path: "assets/backgrounds/bg_starlight_park_night.png" },
  ],
  characters: [
    {
      id: "mochi",
      name: "Mochi",
      color: "#c95d75",
      affectionVar: "affection_mochi",
      poses: {
        neutral: { label: "Neutral Smile", path: "assets/characters/mochi_01_neutral.png" },
        happy_wave: { label: "Happy Wave", path: "assets/characters/mochi_02_happy_wave.png" },
        joyful_laugh: { label: "Joyful Laugh", path: "assets/characters/mochi_03_joyful_laugh.png" },
        tea_time: { label: "Cozy Tea Time", path: "assets/characters/mochi_04_tea_time.png" },
        sad_droop: { label: "Sad Droopy Ears", path: "assets/characters/mochi_05_sad_droop.png" },
        angry_pout: { label: "Puffed Angry Pout", path: "assets/characters/mochi_07_angry_pout.png" },
        surprised: { label: "Surprised Paws", path: "assets/characters/mochi_09_surprised.png" },
        shy_blush: { label: "Bashful Blush", path: "assets/characters/mochi_14_shy_blush.png" },
        wink_letter: { label: "Playful Wink + Heart Letter", path: "assets/characters/mochi_15_wink_letter.png" },
      },
    },
  ],
  props: [
    { id: "none", name: "(No Prop)", path: "" },
    { id: "prop_latte", name: "Heart Latte & Shortcake", path: "assets/props/prop_02_latte_and_shortcake.png" },
    { id: "prop_potions", name: "Pastel Potion Trio", path: "assets/props/prop_01_pastel_potion_trio.png" },
    { id: "prop_candy", name: "Star Candy Jar & Bell", path: "assets/props/prop_03_star_candy_and_bell.png" },
    { id: "prop_sign", name: "Cat-Ear Wood Signboard", path: "assets/props/prop_04_cat_ear_wood_sign.png" },
  ],
};

export const UI_THEMES = {
  cozy_cream: {
    id: "cozy_cream",
    name: "Cozy Cream & Mint",
    boxBg: "rgba(255, 251, 245, 0.95)",
    boxBorder: "#6e4e3d",
    textColor: "#3e2b22",
    nameBg: "#b6ded0",
    nameText: "#3e2b22",
    choiceBg: "#fff7ee",
    choiceHover: "#fde8ef",
    choiceBorder: "#c99b84",
    accent: "#c95d75",
    hudBg: "rgba(78, 54, 41, 0.88)",
    hudText: "#fffaf4",
  },
  sakura_otome: {
    id: "sakura_otome",
    name: "Sakura Pastel Otome",
    boxBg: "rgba(255, 245, 249, 0.95)",
    boxBorder: "#d47494",
    textColor: "#4a2233",
    nameBg: "#f497b6",
    nameText: "#ffffff",
    choiceBg: "#ffffff",
    choiceHover: "#ffe4ee",
    choiceBorder: "#e59ab3",
    accent: "#db4c7e",
    hudBg: "rgba(112, 42, 68, 0.88)",
    hudText: "#fff5f8",
  },
  midnight_glass: {
    id: "midnight_glass",
    name: "Midnight Dark Glass",
    boxBg: "rgba(15, 23, 42, 0.92)",
    boxBorder: "#64748b",
    textColor: "#f8fafc",
    nameBg: "#38bdf8",
    nameText: "#0f172a",
    choiceBg: "rgba(30, 41, 59, 0.95)",
    choiceHover: "rgba(56, 189, 248, 0.24)",
    choiceBorder: "#475569",
    accent: "#38bdf8",
    hudBg: "rgba(15, 23, 42, 0.90)",
    hudText: "#e2e8f0",
  },
};

export function createStarterTemplates() {
  return {
    cozy_cafe_romance: {
      schemaVersion: 1,
      id: "cozy_cafe_romance",
      title: "Mochi's Cozy Café Romance",
      author: "Mochi & Ink Studio",
      subtitle: "Affection + Multi-Ending Cozy Dating Sim",
      defaultViewport: "mobile", // "desktop" (16:9) | "mobile" (9:16)
      theme: "sakura_otome",
      proUnlocked: false,
      calendar: { enabled: false, startDay: 1, maxDays: 7, labelPrefix: "Day" },
      variables: [
        { id: "affection_mochi", label: "Mochi ♥", type: "affection", initial: 20, min: 0, max: 100, showInHud: true, color: "#ec4899" },
        { id: "sweet_tooth", label: "Ordered Shortcake", type: "flag", initial: false, showInHud: false },
      ],
      entryNode: "s_welcome",
      nodes: [
        {
          id: "s_welcome",
          type: "dialogue",
          title: "1. Morning Bell at Mochi's Café",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "happy_wave",
          charPos: "center",
          propId: "prop_sign",
          speaker: "Mochi",
          text: "Ding-aling! Welcome to Mochi's Cozy Café! You're my very first guest this morning!",
          next: "s_order_choice",
        },
        {
          id: "s_order_choice",
          type: "choice",
          title: "2. Choose Your Morning Order",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "neutral",
          charPos: "center",
          propId: "prop_latte",
          speaker: "Mochi",
          text: "I just steamed fresh mint milk and sliced strawberries! What sounds coziest today?",
          choices: [
            {
              id: "c_latte",
              text: "Compliment Mochi's heart-latte art & order cake! (♥ +25)",
              effects: [
                { varId: "affection_mochi", op: "add", value: 25 },
                { varId: "sweet_tooth", op: "set", value: true },
              ],
              next: "s_blush_reply",
            },
            {
              id: "c_rush",
              text: "Just a quick takeaway cup, I'm in a hurry. (♥ +5)",
              effects: [{ varId: "affection_mochi", op: "add", value: 5 }],
              next: "s_gentle_reply",
            },
            {
              id: "c_tease",
              text: "Tease her slightly crooked apron pocket! (♥ -10)",
              effects: [{ varId: "affection_mochi", op: "add", value: -10 }],
              next: "s_pout_reply",
            },
          ],
        },
        {
          id: "s_blush_reply",
          type: "dialogue",
          title: "3A. Mochi's Bashful Blush",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "shy_blush",
          charPos: "center",
          propId: "prop_latte",
          speaker: "Mochi",
          text: "Ehehe... you noticed the little foam heart?! I practiced ten times before opening just for you!",
          next: "s_evening_invite",
        },
        {
          id: "s_gentle_reply",
          type: "dialogue",
          title: "3B. Warm Takeaway Cup",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "tea_time",
          charPos: "center",
          propId: "none",
          speaker: "Mochi",
          text: "Of course! Hold it carefully so your paws stay nice and toasty on the way!",
          next: "s_evening_invite",
        },
        {
          id: "s_pout_reply",
          type: "dialogue",
          title: "3C. Puffed-Cheek Pout",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "angry_pout",
          charPos: "center",
          propId: "none",
          speaker: "Mochi",
          text: "Hmph! My paws are too stubby to tie the back bow straight, okay?!",
          next: "s_evening_invite",
        },
        {
          id: "s_evening_invite",
          type: "choice",
          title: "4. Closing Time Question",
          bg: "bg_starlight",
          charId: "mochi",
          pose: "wink_letter",
          charPos: "center",
          propId: "prop_candy",
          speaker: "Mochi",
          text: "Um... before you go! I'm closing the shop at sunset to watch the lanterns in Starlight Park...",
          choices: [
            {
              id: "c_walk_together",
              text: "Offer to help close up & walk under the lanterns together! (♥ +25)",
              effects: [{ varId: "affection_mochi", op: "add", value: 25 }],
              next: "s_eval_endings",
            },
            {
              id: "c_wave_bye",
              text: "Wave goodbye and promise to visit next week.",
              effects: [],
              next: "s_eval_endings",
            },
          ],
        },
        {
          id: "s_eval_endings",
          type: "ending_check",
          title: "5. Evaluate Romance Ending",
        },
      ],
      endings: [
        {
          id: "end_true_letter",
          title: "TRUE ENDING — Pink Heart Letter Under the Stars",
          badge: "💖 True Romance",
          bg: "bg_starlight",
          charId: "mochi",
          pose: "wink_letter",
          speaker: "Mochi",
          text: "Under the glowing park lanterns, Mochi presses a warm pink heart envelope into your hands. \"Come back every morning... promise?\"",
          conditions: [
            { varId: "affection_mochi", op: "gte", value: 65 },
            { varId: "sweet_tooth", op: "eq", value: true },
          ],
        },
        {
          id: "end_cozy_regular",
          title: "GOOD ENDING — Favorite Café Regular",
          badge: "🍵 Sweet Regular",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "joyful_laugh",
          speaker: "Mochi",
          text: "Mochi saves the sunny window seat for you every week, always greeting you with her happiest two-paw wave!",
          conditions: [{ varId: "affection_mochi", op: "gte", value: 35 }],
        },
        {
          id: "end_sleepy_raincheck",
          title: "NORMAL ENDING — Raincheck Cup",
          badge: "🌙 Cozy Acquaintance",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "sad_droop",
          speaker: "Mochi",
          text: "Mochi watches the streetlamps flicker on from behind the counter, hoping next time you'll stay a little longer.",
          conditions: [],
        },
      ],
    },

    seven_day_academy: {
      schemaVersion: 1,
      id: "seven_day_academy",
      title: "7-Day Starlight Academy",
      author: "Mochi & Ink Studio",
      subtitle: "7-Day Calendar & Stat-Raising Dating Sim (Ren'ai Tsukuru Style!)",
      defaultViewport: "desktop",
      theme: "cozy_cream",
      proUnlocked: false,
      calendar: { enabled: true, startDay: 1, maxDays: 7, labelPrefix: "Day" },
      variables: [
        { id: "affection_mochi", label: "Mochi ♥", type: "affection", initial: 15, min: 0, max: 100, showInHud: true, color: "#ec4899" },
        { id: "stat_charm", label: "Charm ✨", type: "stat", initial: 10, min: 0, max: 100, showInHud: true, color: "#f59e0b" },
        { id: "stat_knowledge", label: "Recipe Skill 📖", type: "stat", initial: 10, min: 0, max: 100, showInHud: true, color: "#3b82f6" },
      ],
      entryNode: "s_intro",
      nodes: [
        {
          id: "s_intro",
          type: "dialogue",
          title: "1. 7 Days Until the Sakura Festival",
          bg: "bg_courtyard",
          charId: "mochi",
          pose: "surprised",
          charPos: "center",
          propId: "prop_sign",
          speaker: "Mochi",
          text: "Only 7 days left until the Starlight Pastry Festival! Train your Charm and Recipe Skill each day to unlock our grand finale!",
          next: "s_daily_planner",
        },
        {
          id: "s_daily_planner",
          type: "schedule_day",
          title: "2. Daily Planner Hub (Days 1–7 Loop)",
          bg: "bg_bedroom",
          charId: "mochi",
          pose: "neutral",
          charPos: "center",
          propId: "none",
          speaker: "Daily Schedule",
          text: "How will you spend today before evening falls?",
          afterMaxDaysNext: "s_festival_eval",
          actions: [
            {
              id: "act_cafe",
              text: "☕ Help Mochi at the Café (♥ +12, Charm +10)",
              effects: [
                { varId: "affection_mochi", op: "add", value: 12 },
                { varId: "stat_charm", op: "add", value: 10 },
              ],
              eventText: "You greeted guests beside Mochi all afternoon! Her cheeks glowed rosy pink.",
              eventBg: "bg_cafe",
              eventPose: "happy_wave",
            },
            {
              id: "act_study",
              text: "📖 Practice Pastry Recipes at Desk (Recipe +16, ♥ +4)",
              effects: [
                { varId: "stat_knowledge", op: "add", value: 16 },
                { varId: "affection_mochi", op: "add", value: 4 },
              ],
              eventText: "You perfected your pastel potion glaze notes by the sunny bedroom window!",
              eventBg: "bg_bedroom",
              eventPose: "tea_time",
            },
            {
              id: "act_stroll",
              text: "🌸 Stroll Under Sakura Petals (Charm +15, ♥ +8)",
              effects: [
                { varId: "stat_charm", op: "add", value: 15 },
                { varId: "affection_mochi", op: "add", value: 8 },
              ],
              eventText: "Cherry blossom petals drifted onto Mochi's ears as you practiced festival greetings!",
              eventBg: "bg_courtyard",
              eventPose: "joyful_laugh",
            },
          ],
        },
        {
          id: "s_festival_eval",
          type: "ending_check",
          title: "3. Day 7 Festival Ending Check",
        },
      ],
      endings: [
        {
          id: "end_royal_pastry",
          title: "FESTIVAL CROWN — Starlight Duo Champions!",
          badge: "👑 Perfect Stat & Love",
          bg: "bg_starlight",
          charId: "mochi",
          pose: "wink_letter",
          speaker: "Mochi",
          text: "With dazzling Charm, master recipes, and overflowing affection, your booth wins 1st Prize under the lantern sky!",
          conditions: [
            { varId: "affection_mochi", op: "gte", value: 60 },
            { varId: "stat_charm", op: "gte", value: 45 },
            { varId: "stat_knowledge", op: "gte", value: 40 },
          ],
        },
        {
          id: "end_master_baker",
          title: "SCHOLAR ENDING — Legendary Recipe Artisan",
          badge: "📖 Master Baker",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "tea_time",
          speaker: "Mochi",
          text: "Your strawberry shortcake and pastel potions sold out in ten minutes! Every academy chef wants your recipe notebook!",
          conditions: [{ varId: "stat_knowledge", op: "gte", value: 65 }],
        },
        {
          id: "end_festival_stroll",
          title: "COZY ENDING — Sweet Sakura Memories",
          badge: "🌸 Festival Evening",
          bg: "bg_courtyard",
          charId: "mochi",
          pose: "happy_wave",
          speaker: "Mochi",
          text: "Even without the grand trophy, sharing star candies with Mochi made these 7 days unforgettable.",
          conditions: [],
        },
      ],
    },

    moonlit_teahouse: {
      schemaVersion: 1,
      id: "moonlit_teahouse",
      title: "Secret of the Pastel Potion",
      author: "Mochi & Ink Studio",
      subtitle: "Clue Flag & Branching Mystery Short VN",
      defaultViewport: "desktop",
      theme: "midnight_glass",
      proUnlocked: false,
      calendar: { enabled: false, startDay: 1, maxDays: 3, labelPrefix: "Night" },
      variables: [
        { id: "affection_mochi", label: "Trust ♥", type: "affection", initial: 30, min: 0, max: 100, showInHud: true, color: "#38bdf8" },
        { id: "found_star_key", label: "Found Star Jar Clue", type: "flag", initial: false, showInHud: true },
      ],
      entryNode: "s_night_bell",
      nodes: [
        {
          id: "s_night_bell",
          type: "choice",
          title: "1. Midnight Counter Mystery",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "surprised",
          charPos: "center",
          propId: "prop_potions",
          speaker: "Mochi",
          text: "Oh! Someone swapped the labels on our three glowing evening tea potions! Where should we check first?",
          choices: [
            {
              id: "c_inspect_jar",
              text: "Inspect the smiley star candy jar beside the brass bell 🔍",
              effects: [
                { varId: "found_star_key", op: "set", value: true },
                { varId: "affection_mochi", op: "add", value: 30 },
              ],
              next: "s_clue_found",
            },
            {
              id: "c_guess_pink",
              text: "Just guess the pink bottle right away!",
              effects: [{ varId: "affection_mochi", op: "add", value: -5 }],
              next: "s_eval_mystery",
            },
          ],
        },
        {
          id: "s_clue_found",
          type: "dialogue",
          title: "2. Hidden Recipe Ribbon",
          bg: "bg_starlight",
          charId: "mochi",
          pose: "joyful_laugh",
          charPos: "center",
          propId: "prop_candy",
          speaker: "Mochi",
          text: "Aha!! Tucked under the brass bell was my color-coded ribbon note! Star = Sweet Dream Berry!",
          next: "s_eval_mystery",
        },
        {
          id: "s_eval_mystery",
          type: "ending_check",
          title: "3. Mystery Resolution",
        },
      ],
      endings: [
        {
          id: "end_detective",
          title: "TRUE DETECTIVE — The Starlight Brew Solved!",
          badge: "🔍 True Mystery Clear",
          bg: "bg_starlight",
          charId: "mochi",
          pose: "wink_letter",
          speaker: "Mochi",
          text: "Thanks to your sharp eye, the midnight guests sip the exact Dream Berry elixir and leave glowing five-star notes!",
          conditions: [{ varId: "found_star_key", op: "eq", value: true }],
        },
        {
          id: "end_fizzy_oops",
          title: "COMEDY ENDING — Fizzy Pink Sparkles!",
          badge: "✨ Oopsie Potion",
          bg: "bg_cafe",
          charId: "mochi",
          pose: "shy_blush",
          speaker: "Mochi",
          text: "Poof! That bottle was extra-fizzy giggling soda! Mochi can't stop laughing behind her paws!",
          conditions: [],
        },
      ],
    },
  };
}

/**
 * Static Graph & Ending Validator — Detects broken scene links, missing fallback endings,
 * and shadowed / unreachable endings (Wolf CTO + Fox CSO requirement).
 */
export function validateProject(proj) {
  const issues = [];
  const nodeMap = new Map((proj.nodes || []).map((n) => [n.id, n]));

  if (!proj.entryNode || !nodeMap.has(proj.entryNode)) {
    issues.push({ level: "error", msg: `Entry scene "${proj.entryNode || "(empty)"}" does not exist.` });
  }

  // BFS reachability from entryNode
  const visited = new Set();
  const q = proj.entryNode && nodeMap.has(proj.entryNode) ? [proj.entryNode] : [];
  while (q.length) {
    const cur = q.shift();
    if (visited.has(cur)) continue;
    visited.add(cur);
    const node = nodeMap.get(cur);
    if (!node) continue;
    if (node.type === "dialogue" && node.next) {
      if (!nodeMap.has(node.next)) issues.push({ level: "error", msg: `Scene "${node.title}" points to missing scene "${node.next}".` });
      else q.push(node.next);
    } else if (node.type === "choice") {
      for (const ch of node.choices || []) {
        if (!ch.next || !nodeMap.has(ch.next)) {
          issues.push({ level: "error", msg: `Choice "${ch.text.slice(0, 26)}..." in "${node.title}" has an invalid target scene.` });
        } else {
          q.push(ch.next);
        }
      }
    } else if (node.type === "schedule_day" && node.afterMaxDaysNext) {
      if (!nodeMap.has(node.afterMaxDaysNext)) {
        issues.push({ level: "error", msg: `Schedule hub "${node.title}" has an invalid final-day scene "${node.afterMaxDaysNext}".` });
      } else {
        q.push(node.afterMaxDaysNext);
      }
    }
  }

  for (const n of proj.nodes || []) {
    if (!visited.has(n.id)) {
      issues.push({ level: "warn", msg: `Unreachable scene: "${n.title}" is never connected from the start.` });
    }
  }

  const endings = proj.endings || [];
  if (endings.length === 0) {
    issues.push({ level: "error", msg: "At least 1 ending is required in Ending Manager." });
  } else {
    let unconditionalIdx = -1;
    endings.forEach((end, idx) => {
      const conds = end.conditions || [];
      if (conds.length === 0 && unconditionalIdx === -1) {
        unconditionalIdx = idx;
      } else if (unconditionalIdx !== -1 && idx > unconditionalIdx) {
        issues.push({
          level: "warn",
          msg: `Unreachable Ending: "${end.title}" sits below fallback ending "${endings[unconditionalIdx].title}" (which has 0 conditions and catches everything above it). Move "${end.title}" higher!`,
        });
      }
      for (const c of conds) {
        const v = (proj.variables || []).find((x) => x.id === c.varId);
        if (!v) {
          issues.push({ level: "error", msg: `Ending "${end.title}" references deleted variable "${c.varId}".` });
        } else if (v.type !== "flag" && c.op === "gte" && Number(c.value) > Number(v.max ?? 100)) {
          issues.push({
            level: "warn",
            msg: `Impossible Condition: Ending "${end.title}" requires ${v.label} >= ${c.value}, exceeding max (${v.max ?? 100}).`,
          });
        }
      }
    });
    if (unconditionalIdx === -1) {
      issues.push({
        level: "warn",
        msg: "Tip: Add a fallback Default/Normal Ending at the bottom with 0 conditions so every playthrough reaches an ending.",
      });
    }
  }

  return { valid: !issues.some((i) => i.level === "error"), issues, reachableCount: visited.size };
}
