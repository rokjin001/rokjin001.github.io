/**
 * CozyVN Studio v1.1 — Canonical Project Schema, Event CG Registry, Custom UI Skin Schema,
 * Static Graph Validator, & Localized Starter Templates (KO / JA / EN / ES).
 */

export const STARTER_ASSETS = {
  backgrounds: [
    { id: "bg_cafe", name: "Cozy Bakery & Tea Café", path: "assets/backgrounds/bg_cozy_cafe_day.png" },
    { id: "bg_courtyard", name: "Sakura Academy Courtyard", path: "assets/backgrounds/bg_sakura_courtyard.png" },
    { id: "bg_bedroom", name: "Pastel Study Bedroom", path: "assets/backgrounds/bg_cozy_bedroom_desk.png" },
    { id: "bg_starlight", name: "Starlight Lantern Park", path: "assets/backgrounds/bg_starlight_park_night.png" },
  ],
  cgs: [
    { id: "cg_morning_latte", name: "Event CG 1: Bashful Heart-Latte Morning", path: "assets/cgs/cg_morning_latte.png" },
    { id: "cg_starlight_letter", name: "Event CG 2: Starlight Park Love Letter", path: "assets/cgs/cg_starlight_letter.png" },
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
    boxHex: "#fffbf5",
    boxAlpha: 95,
    boxBorder: "#6e4e3d",
    borderWidth: 3,
    borderRadius: 16,
    textColor: "#3e2b22",
    fontSize: 15,
    fontFamily: "sans",
    nameBg: "#b6ded0",
    nameText: "#3e2b22",
    choiceBg: "#fff7ee",
    choiceBorder: "#c99b84",
    accent: "#c95d75",
    hudBg: "rgba(78, 54, 41, 0.88)",
    hudText: "#fffaf4",
  },
  sakura_otome: {
    id: "sakura_otome",
    name: "Sakura Pastel Otome",
    boxHex: "#fff5f9",
    boxAlpha: 95,
    boxBorder: "#d47494",
    borderWidth: 3,
    borderRadius: 20,
    textColor: "#4a2233",
    fontSize: 15,
    fontFamily: "rounded",
    nameBg: "#f497b6",
    nameText: "#ffffff",
    choiceBg: "#ffffff",
    choiceBorder: "#e59ab3",
    accent: "#db4c7e",
    hudBg: "rgba(112, 42, 68, 0.88)",
    hudText: "#fff5f8",
  },
  midnight_glass: {
    id: "midnight_glass",
    name: "Midnight Dark Glass",
    boxHex: "#0f172a",
    boxAlpha: 92,
    boxBorder: "#64748b",
    borderWidth: 2,
    borderRadius: 12,
    textColor: "#f8fafc",
    fontSize: 15,
    fontFamily: "sans",
    nameBg: "#38bdf8",
    nameText: "#0f172a",
    choiceBg: "#1e293b",
    choiceBorder: "#475569",
    accent: "#38bdf8",
    hudBg: "rgba(15, 23, 42, 0.90)",
    hudText: "#e2e8f0",
  },
};

export function defaultUiCustomFromTheme(themeId = "sakura_otome") {
  const t = UI_THEMES[themeId] || UI_THEMES.sakura_otome;
  return {
    boxHex: t.boxHex,
    boxAlpha: t.boxAlpha,
    boxBorder: t.boxBorder,
    borderWidth: t.borderWidth,
    borderRadius: t.borderRadius,
    textColor: t.textColor,
    fontSize: t.fontSize,
    fontFamily: t.fontFamily, // "sans" | "serif" | "rounded"
    nameBg: t.nameBg,
    nameText: t.nameText,
    accent: t.accent,
    customFrameImage: "", // DataURL of custom Photoshop/CSP dialogue frame PNG
    customLogoImage: "",  // DataURL of custom Title Screen logo PNG
  };
}

export function createStarterTemplates(lang = "en") {
  const isKo = lang === "ko";
  const isJa = lang === "ja";

  return {
    cozy_cafe_romance: {
      schemaVersion: 1,
      id: "cozy_cafe_romance",
      lang,
      title: isKo ? "모찌의 코지 카페 로맨스" : isJa ? "モチのコージーカフェ・ロマンス" : "Mochi's Cozy Café Romance",
      author: "Mochi & Ink Studio",
      subtitle: isKo ? "호감도 + 이벤트 CG + 멀티엔딩 미연시" : isJa ? "好感度＋イベントCG＋マルチED恋愛SLG" : "Affection + Event CG + Multi-Ending Cozy Dating Sim",
      defaultViewport: "mobile",
      theme: "sakura_otome",
      uiCustom: defaultUiCustomFromTheme("sakura_otome"),
      proUnlocked: false,
      calendar: { enabled: false, startDay: 1, maxDays: 7, labelPrefix: isKo ? "Day" : isJa ? "Day" : "Day" },
      variables: [
        { id: "affection_mochi", label: isKo ? "모찌 호감도 ♥" : isJa ? "モチ好感度 ♥" : "Mochi ♥", type: "affection", initial: 20, min: 0, max: 100, showInHud: true, color: "#ec4899" },
        { id: "sweet_tooth", label: isKo ? "딸기케이크 주문" : isJa ? "苺ケーキ注文" : "Ordered Shortcake", type: "flag", initial: false, showInHud: false },
      ],
      entryNode: "s_welcome",
      nodes: [
        {
          id: "s_welcome",
          type: "dialogue",
          title: isKo ? "1. 모찌 카페의 아침 종소리" : isJa ? "1. モチカフェの朝のベル" : "1. Morning Bell at Mochi's Café",
          bg: "bg_cafe",
          cgId: "",
          charId: "mochi",
          pose: "happy_wave",
          charPos: "center",
          propId: "prop_sign",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo
            ? "딸랑~! 모찌의 코지 카페에 어서 오세요! 오늘 아침 첫 번째 손님이시네요!"
            : isJa
            ? "チリン♪ モチのコージーカフェへようこそ！今朝いちばんのお客様ですね！"
            : "Ding-aling! Welcome to Mochi's Cozy Café! You're my very first guest this morning!",
          next: "s_order_choice",
        },
        {
          id: "s_order_choice",
          type: "choice",
          title: isKo ? "2. 아침 메뉴 주문 선택지" : isJa ? "2. モーニング注文の選択" : "2. Choose Your Morning Order",
          bg: "bg_cafe",
          cgId: "",
          charId: "mochi",
          pose: "neutral",
          charPos: "center",
          propId: "prop_latte",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo
            ? "방금 따끈한 민트 우유 거품이랑 신선한 딸기 케이크를 준비했어요! 어떤 걸로 드릴까요?"
            : isJa
            ? "ふわふわのミントミルクと摘みたて苺ケーキをご用意しました！今日はどれにしますか？"
            : "I just steamed fresh mint milk and sliced strawberries! What sounds coziest today?",
          choices: [
            {
              id: "c_latte",
              text: isKo
                ? "하트 라떼아트를 칭찬하며 딸기 케이크 세트를 주문한다! (♥ +25)"
                : isJa
                ? "ハートのラテアートを褒めて苺ケーキセットを頼む！(♥ +25)"
                : "Compliment Mochi's heart-latte art & order cake! (♥ +25)",
              effects: [
                { varId: "affection_mochi", op: "add", value: 25 },
                { varId: "sweet_tooth", op: "set", value: true },
              ],
              next: "s_blush_reply",
            },
            {
              id: "c_rush",
              text: isKo ? "바빠서 테이크아웃 커피 한 잔만 부탁한다. (♥ +5)" : isJa ? "急いでいるのでテイクアウトだけ頼む (♥ +5)" : "Just a quick takeaway cup, I'm in a hurry. (♥ +5)",
              effects: [{ varId: "affection_mochi", op: "add", value: 5 }],
              next: "s_gentle_reply",
            },
            {
              id: "c_tease",
              text: isKo ? "앞치마 하트 주머니가 살짝 삐뚤어졌다고 놀린다! (♥ -10)" : isJa ? "エプロンのポケットが少し曲がっているとからかう (♥ -10)" : "Tease her slightly crooked apron pocket! (♥ -10)",
              effects: [{ varId: "affection_mochi", op: "add", value: -10 }],
              next: "s_pout_reply",
            },
          ],
        },
        {
          id: "s_blush_reply",
          type: "dialogue",
          title: isKo ? "3A. 수줍은 하트 라떼 (이벤트 CG 해금!)" : isJa ? "3A. 照れ笑いラテ (イベントCG解放!)" : "3A. Mochi's Bashful Blush (Event CG!)",
          bg: "bg_cafe",
          cgId: "cg_morning_latte",
          charId: "mochi",
          pose: "shy_blush",
          charPos: "center",
          propId: "prop_latte",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo
            ? "에헤헤... 하트 거품 눈치채셨어요?! 손님 오시기 전에 열 번이나 연습했거든요!"
            : isJa
            ? "えへへ…ハートの泡、気づいてくれましたか？！開店前に10回も練習したんです！"
            : "Ehehe... you noticed the little foam heart?! I practiced ten times before opening just for you!",
          next: "s_evening_invite",
        },
        {
          id: "s_gentle_reply",
          type: "dialogue",
          title: isKo ? "3B. 따끈한 테이크아웃 잔" : isJa ? "3B. 温かいテイクアウト" : "3B. Warm Takeaway Cup",
          bg: "bg_cafe",
          cgId: "",
          charId: "mochi",
          pose: "tea_time",
          charPos: "center",
          propId: "none",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo ? "네! 가시는 길에 손 시리지 않게 따뜻하게 감싸 쥐고 가세요!" : isJa ? "はい！帰り道で手が冷えないよう温かく持っていってくださいね！" : "Of course! Hold it carefully so your paws stay nice and toasty on the way!",
          next: "s_evening_invite",
        },
        {
          id: "s_pout_reply",
          type: "dialogue",
          title: isKo ? "3C. 볼 빵빵 삐짐" : isJa ? "3C. ぷっくり怒り顔" : "3C. Puffed-Cheek Pout",
          bg: "bg_cafe",
          cgId: "",
          charId: "mochi",
          pose: "angry_pout",
          charPos: "center",
          propId: "none",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo ? "흥! 발이 짧아서 등 뒤 리본을 똑바로 묶기 힘들단 말이에요!" : isJa ? "むーっ！お手々が短くて後ろのリボンをまっすぐ結べないんですー！" : "Hmph! My paws are too stubby to tie the back bow straight, okay?!",
          next: "s_evening_invite",
        },
        {
          id: "s_evening_invite",
          type: "choice",
          title: isKo ? "4. 마감 시간의 데이트 신청" : isJa ? "4. 閉店時間の約束" : "4. Closing Time Question",
          bg: "bg_starlight",
          cgId: "",
          charId: "mochi",
          pose: "wink_letter",
          charPos: "center",
          propId: "prop_candy",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo
            ? "저기... 가시기 전에요! 오늘 해 질 녘에 가게 문 닫고 별빛 공원 등불 보러 갈 건데..."
            : isJa
            ? "あの…お帰りの前に！夕暮れにお店を閉めたあと、星光公園のランタンを見に行くのですが…"
            : "Um... before you go! I'm closing the shop at sunset to watch the lanterns in Starlight Park...",
          choices: [
            {
              id: "c_walk_together",
              text: isKo ? "마감 정리를 도와주고 별빛 등불 아래를 함께 걷는다! (♥ +25)" : isJa ? "閉店を手伝って一緒にランタンの下を歩く！(♥ +25)" : "Offer to help close up & walk under the lanterns together! (♥ +25)",
              effects: [{ varId: "affection_mochi", op: "add", value: 25 }],
              next: "s_eval_endings",
            },
            {
              id: "c_wave_bye",
              text: isKo ? "손을 흔들며 다음 주에 다시 오겠다고 인사한다." : isJa ? "手を振ってまた来週来ると約束する" : "Wave goodbye and promise to visit next week.",
              effects: [],
              next: "s_eval_endings",
            },
          ],
        },
        {
          id: "s_eval_endings",
          type: "ending_check",
          title: isKo ? "5. 멀티 엔딩 조건 자동 판정" : isJa ? "5. マルチエンディング判定" : "5. Evaluate Romance Ending",
        },
      ],
      endings: [
        {
          id: "end_true_letter",
          title: isKo ? "TRUE ENDING — 별빛 아래 분홍 하트 편지" : isJa ? "TRUE ENDING — 星空のピンクハートレター" : "TRUE ENDING — Pink Heart Letter Under the Stars",
          badge: "💖 True Romance",
          bg: "bg_starlight",
          cgId: "cg_starlight_letter",
          charId: "mochi",
          pose: "wink_letter",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo
            ? "반짝이는 공원 등불 아래, 모찌가 분홍 하트 편지를 두 손에 꼭 쥐여 줍니다. \"내일 아침에도 꼭 와주실 거죠... 약속?\""
            : isJa
            ? "輝く公園のランタンの下、モチがピンクのハート封筒をそっと手渡してくれます。「明日の朝も…絶対に来てくださいね？」"
            : "Under the glowing park lanterns, Mochi presses a warm pink heart envelope into your hands. \"Come back every morning... promise?\"",
          conditions: [
            { varId: "affection_mochi", op: "gte", value: 65 },
            { varId: "sweet_tooth", op: "eq", value: true },
          ],
        },
        {
          id: "end_cozy_regular",
          title: isKo ? "GOOD ENDING — 창가 자리 단골손님" : isJa ? "GOOD ENDING — 窓際席の常連さん" : "GOOD ENDING — Favorite Café Regular",
          badge: "🍵 Sweet Regular",
          bg: "bg_cafe",
          cgId: "",
          charId: "mochi",
          pose: "joyful_laugh",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo
            ? "모찌는 매주 햇살 드는 창가 자리를 비워 두고 가장 환한 두 발 인사로 맞아 줍니다!"
            : isJa
            ? "モチは毎週、日当たりのいい窓際席を空けて一番の笑顔で迎えてくれます！"
            : "Mochi saves the sunny window seat for you every week, always greeting you with her happiest two-paw wave!",
          conditions: [{ varId: "affection_mochi", op: "gte", value: 35 }],
        },
        {
          id: "end_sleepy_raincheck",
          title: isKo ? "NORMAL ENDING — 다음을 기약하는 찻잔" : isJa ? "NORMAL ENDING — また今度のティーカップ" : "NORMAL ENDING — Raincheck Cup",
          badge: "🌙 Cozy Acquaintance",
          bg: "bg_cafe",
          cgId: "",
          charId: "mochi",
          pose: "sad_droop",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo
            ? "모찌는 카운터 너머로 가로등이 켜지는 걸 바라보며 다음번엔 조금 더 오래 머물러 주길 바라고 있습니다."
            : isJa
            ? "モチはカウンター越しに街灯が灯るのを見つめながら、次はもう少し長くいてほしいなと願っています。"
            : "Mochi watches the streetlamps flicker on from behind the counter, hoping next time you'll stay a little longer.",
          conditions: [],
        },
      ],
    },

    seven_day_academy: {
      schemaVersion: 1,
      id: "seven_day_academy",
      lang,
      title: isKo ? "별빛 학원 7일 육성 다이어리" : isJa ? "星光学園7日間育成ダイアリー" : "7-Day Starlight Academy",
      author: "Mochi & Ink Studio",
      subtitle: isKo ? "7일 캘린더 & 매력·레시피 스탯 육성 시뮬레이션" : isJa ? "7日間カレンダー＆ステータス育成SLG" : "7-Day Calendar & Stat-Raising Dating Sim",
      defaultViewport: "desktop",
      theme: "cozy_cream",
      uiCustom: defaultUiCustomFromTheme("cozy_cream"),
      proUnlocked: false,
      calendar: { enabled: true, startDay: 1, maxDays: 7, labelPrefix: "Day" },
      variables: [
        { id: "affection_mochi", label: isKo ? "모찌 ♥" : isJa ? "モチ ♥" : "Mochi ♥", type: "affection", initial: 15, min: 0, max: 100, showInHud: true, color: "#ec4899" },
        { id: "stat_charm", label: isKo ? "매력 ✨" : isJa ? "魅力 ✨" : "Charm ✨", type: "stat", initial: 10, min: 0, max: 100, showInHud: true, color: "#f59e0b" },
        { id: "stat_knowledge", label: isKo ? "레시피 실력 📖" : isJa ? "レシピ技術 📖" : "Recipe Skill 📖", type: "stat", initial: 10, min: 0, max: 100, showInHud: true, color: "#3b82f6" },
      ],
      entryNode: "s_intro",
      nodes: [
        {
          id: "s_intro",
          type: "dialogue",
          title: isKo ? "1. 벚꽃 축제까지 남은 7일" : isJa ? "1. 桜フェスティバルまで残り7日" : "1. 7 Days Until the Sakura Festival",
          bg: "bg_courtyard",
          cgId: "",
          charId: "mochi",
          pose: "surprised",
          charPos: "center",
          propId: "prop_sign",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo
            ? "별빛 디저트 축제까지 딱 7일 남았어요! 매일 행동을 골라 매력과 레시피 실력, 호감도를 키워 최고의 엔딩을 열어 보세요!"
            : isJa
            ? "星光スイーツ祭まであと7日！毎日の行動を選んで魅力・レシピ技術・好感度を育てましょう！"
            : "Only 7 days left until the Starlight Pastry Festival! Train your Charm and Recipe Skill each day to unlock our grand finale!",
          next: "s_daily_planner",
        },
        {
          id: "s_daily_planner",
          type: "schedule_day",
          title: isKo ? "2. 하루 일정 선택 허브 (1~7일 반복)" : isJa ? "2. 1日の育成スケジュール (1〜7日目)" : "2. Daily Planner Hub (Days 1–7 Loop)",
          bg: "bg_bedroom",
          cgId: "",
          charId: "mochi",
          pose: "neutral",
          charPos: "center",
          propId: "none",
          speaker: isKo ? "오늘의 일정" : isJa ? "今日の予定" : "Daily Schedule",
          text: isKo ? "오늘 하루는 어떤 활동으로 보낼까요?" : isJa ? "今日はどの行動でパラメータを育てますか？" : "How will you spend today before evening falls?",
          afterMaxDaysNext: "s_festival_eval",
          actions: [
            {
              id: "act_cafe",
              text: isKo ? "☕ 카페 아르바이트 돕기 (♥ +12, 매력 +10)" : isJa ? "☕ カフェの手伝い (♥ +12, 魅力 +10)" : "☕ Help Mochi at the Café (♥ +12, Charm +10)",
              effects: [
                { varId: "affection_mochi", op: "add", value: 12 },
                { varId: "stat_charm", op: "add", value: 10 },
              ],
              eventText: isKo ? "모찌 옆에서 손님을 맞이하며 뺨이 발그레해졌습니다!" : isJa ? "モチの隣でお客様を迎えて仲が深まりました！" : "You greeted guests beside Mochi all afternoon! Her cheeks glowed rosy pink.",
              eventBg: "bg_cafe",
              eventPose: "happy_wave",
            },
            {
              id: "act_study",
              text: isKo ? "📖 창가 책상에서 레시피 연구 (레시피 +16, ♥ +4)" : isJa ? "📖 机でレシピ研究 (レシピ +16, ♥ +4)" : "📖 Practice Pastry Recipes at Desk (Recipe +16, ♥ +4)",
              effects: [
                { varId: "stat_knowledge", op: "add", value: 16 },
                { varId: "affection_mochi", op: "add", value: 4 },
              ],
              eventText: isKo ? "햇살 드는 책상에서 파스텔 시럽 황금 비율을 완성했습니다!" : isJa ? "日当たりの良い机で特製レシピノートを完成させました！" : "You perfected your pastel potion glaze notes by the sunny bedroom window!",
              eventBg: "bg_bedroom",
              eventPose: "tea_time",
            },
            {
              id: "act_stroll",
              text: isKo ? "🌸 벚꽃 교정 산책하기 (매력 +15, ♥ +8)" : isJa ? "🌸 桜の中庭を散歩 (魅力 +15, ♥ +8)" : "🌸 Stroll Under Sakura Petals (Charm +15, ♥ +8)",
              effects: [
                { varId: "stat_charm", op: "add", value: 15 },
                { varId: "affection_mochi", op: "add", value: 8 },
              ],
              eventText: isKo ? "모찌의 귀 위에 내려앉은 벚꽃잎을 털어 주며 웃음꽃을 피웠습니다!" : isJa ? "桜の花びらが舞う中庭で楽しいひとときを過ごしました！" : "Cherry blossom petals drifted onto Mochi's ears as you practiced festival greetings!",
              eventBg: "bg_courtyard",
              eventPose: "joyful_laugh",
            },
          ],
        },
        {
          id: "s_festival_eval",
          type: "ending_check",
          title: isKo ? "3. 7일차 축제 엔딩 판정" : isJa ? "3. 7日目フェスティバルED判定" : "3. Day 7 Festival Ending Check",
        },
      ],
      endings: [
        {
          id: "end_royal_pastry",
          title: isKo ? "FESTIVAL CROWN — 별빛 축제 우승 & 사랑 고백!" : isJa ? "FESTIVAL CROWN — 星光祭グランプリ＆告白！" : "FESTIVAL CROWN — Starlight Duo Champions!",
          badge: "👑 Perfect Stat & Love",
          bg: "bg_starlight",
          cgId: "cg_starlight_letter",
          charId: "mochi",
          pose: "wink_letter",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo
            ? "매력과 레시피, 호감도까지 모두 완벽! 별빛 등불 아래에서 우승 트로피와 모찌의 하트 편지를 동시에 받았습니다!"
            : isJa
            ? "魅力もレシピも好感度も満点！ランタンの星空の下、優勝トロフィーとハートの手紙を受け取りました！"
            : "With dazzling Charm, master recipes, and overflowing affection, your booth wins 1st Prize under the lantern sky!",
          conditions: [
            { varId: "affection_mochi", op: "gte", value: 60 },
            { varId: "stat_charm", op: "gte", value: 45 },
            { varId: "stat_knowledge", op: "gte", value: 40 },
          ],
        },
        {
          id: "end_master_baker",
          title: isKo ? "MASTER BAKER — 전설의 파티시에 엔딩" : isJa ? "MASTER BAKER — 伝説のパティシエED" : "SCHOLAR ENDING — Legendary Recipe Artisan",
          badge: "📖 Master Baker",
          bg: "bg_cafe",
          cgId: "cg_morning_latte",
          charId: "mochi",
          pose: "tea_time",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo ? "10분 만에 모든 딸기 케이크와 포션 티가 완판! 학원 최고의 파티시에로 이름을 날렸습니다!" : isJa ? "開始10分でケーキが完売！学園一のパティシエとして名を馳せました！" : "Your strawberry shortcake and pastel potions sold out in ten minutes!",
          conditions: [{ varId: "stat_knowledge", op: "gte", value: 65 }],
        },
        {
          id: "end_festival_stroll",
          title: isKo ? "COZY ENDING — 포근한 벚꽃 축제의 추억" : isJa ? "COZY ENDING — 桜祭りの思い出" : "COZY ENDING — Sweet Sakura Memories",
          badge: "🌸 Festival Evening",
          bg: "bg_courtyard",
          cgId: "",
          charId: "mochi",
          pose: "happy_wave",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo ? "우승 트로피는 놓쳤지만 모찌와 별사탕을 나누어 먹은 7일은 잊지 못할 추억이 되었습니다." : isJa ? "トロフィーは逃したけれど、モチと星キャンディを分け合った7日間は宝物になりました。" : "Even without the grand trophy, sharing star candies with Mochi made these 7 days unforgettable.",
          conditions: [],
        },
      ],
    },

    moonlit_teahouse: {
      schemaVersion: 1,
      id: "moonlit_teahouse",
      lang,
      title: isKo ? "파스텔 포션의 비밀" : isJa ? "パステルポーションの秘密" : "Secret of the Pastel Potion",
      author: "Mochi & Ink Studio",
      subtitle: isKo ? "단서 플래그 & 분기 추리 단편 노벨" : isJa ? "手がかりフラグ＆分岐推理ショートVN" : "Clue Flag & Branching Mystery Short VN",
      defaultViewport: "desktop",
      theme: "midnight_glass",
      uiCustom: defaultUiCustomFromTheme("midnight_glass"),
      proUnlocked: false,
      calendar: { enabled: false, startDay: 1, maxDays: 3, labelPrefix: "Night" },
      variables: [
        { id: "affection_mochi", label: isKo ? "신뢰도 ♥" : isJa ? "信頼度 ♥" : "Trust ♥", type: "affection", initial: 30, min: 0, max: 100, showInHud: true, color: "#38bdf8" },
        { id: "found_star_key", label: isKo ? "별사탕 병 단서 발견" : isJa ? "星キャンディ瓶の手がかり" : "Found Star Jar Clue", type: "flag", initial: false, showInHud: true },
      ],
      entryNode: "s_night_bell",
      nodes: [
        {
          id: "s_night_bell",
          type: "choice",
          title: isKo ? "1. 한밤중 뒤바뀐 포션 라벨" : isJa ? "1. 真夜中に入れ替わったラベル" : "1. Midnight Counter Mystery",
          bg: "bg_cafe",
          cgId: "",
          charId: "mochi",
          pose: "surprised",
          charPos: "center",
          propId: "prop_potions",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo ? "큰일이에요! 세 가지 밤차 포션 병의 라벨이 뒤바뀌었어요! 어디부터 조사해 볼까요?" : isJa ? "大変です！3つの夜茶ポーションのラベルが入れ替わっています！どこから調べますか？" : "Oh! Someone swapped the labels on our three glowing evening tea potions! Where should we check first?",
          choices: [
            {
              id: "c_inspect_jar",
              text: isKo ? "황동 종 옆의 별사탕 유리병 밑을 자세히 조사한다 🔍" : isJa ? "ベルの隣にある星キャンディ瓶の下を調べる 🔍" : "Inspect the smiley star candy jar beside the brass bell 🔍",
              effects: [
                { varId: "found_star_key", op: "set", value: true },
                { varId: "affection_mochi", op: "add", value: 30 },
              ],
              next: "s_clue_found",
            },
            {
              id: "c_guess_pink",
              text: isKo ? "감으로 분홍색 병을 바로 고른다!" : isJa ? "勘でピンクの瓶をすぐ選ぶ！" : "Just guess the pink bottle right away!",
              effects: [{ varId: "affection_mochi", op: "add", value: -5 }],
              next: "s_eval_mystery",
            },
          ],
        },
        {
          id: "s_clue_found",
          type: "dialogue",
          title: isKo ? "2. 숨겨진 리본 암호 메모" : isJa ? "2. 隠されたリボン暗号メモ" : "2. Hidden Recipe Ribbon",
          bg: "bg_starlight",
          cgId: "",
          charId: "mochi",
          pose: "joyful_laugh",
          charPos: "center",
          propId: "prop_candy",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo ? "찾았어요!! 종 아래에 제가 적어 둔 색상표 메모가 있었어요! 별표 = 달콤 드림베리 차!" : isJa ? "見つけました！！ベルの下に色分けメモがありました！星マーク＝ドリームベリー茶です！" : "Aha!! Tucked under the brass bell was my color-coded ribbon note! Star = Sweet Dream Berry!",
          next: "s_eval_mystery",
        },
        {
          id: "s_eval_mystery",
          type: "ending_check",
          title: isKo ? "3. 추리 결과 엔딩 판정" : isJa ? "3. 推理エンディング判定" : "3. Mystery Resolution",
        },
      ],
      endings: [
        {
          id: "end_detective",
          title: isKo ? "TRUE DETECTIVE — 별빛 티하우스 사건 해결!" : isJa ? "TRUE DETECTIVE — 星光ティーハウスの名推理！" : "TRUE DETECTIVE — The Starlight Brew Solved!",
          badge: "🔍 True Mystery Clear",
          bg: "bg_starlight",
          cgId: "cg_starlight_letter",
          charId: "mochi",
          pose: "wink_letter",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo ? "예리한 관찰력 덕분에 손님들에게 정확한 드림베리 티를 대접하고 별 다섯 개 호평을 받았습니다!" : isJa ? "鋭い観察眼のおかげで正しいドリームベリー茶をお出しでき、五つ星の大好評を得ました！" : "Thanks to your sharp eye, the midnight guests sip the exact Dream Berry elixir!",
          conditions: [{ varId: "found_star_key", op: "eq", value: true }],
        },
        {
          id: "end_fizzy_oops",
          title: isKo ? "COMEDY ENDING — 톡톡 터지는 탄산 해프닝!" : isJa ? "COMEDY ENDING — シュワシュワ炭酸ハプニング！" : "COMEDY ENDING — Fizzy Pink Sparkles!",
          badge: "✨ Oopsie Potion",
          bg: "bg_cafe",
          cgId: "",
          charId: "mochi",
          pose: "shy_blush",
          speaker: isKo ? "모찌" : isJa ? "モチ" : "Mochi",
          text: isKo ? "펑! 그 병은 웃음이 멈추지 않는 톡톡 스파클링 소다였어요! 모찌가 입을 가리고 까르르 웃습니다!" : isJa ? "ポンッ！その瓶は笑いが止まらないスパークリングソーダでした！" : "Poof! That bottle was extra-fizzy giggling soda! Mochi can't stop laughing behind her paws!",
          conditions: [],
        },
      ],
    },
  };
}

export function validateProject(proj) {
  const issues = [];
  const nodeMap = new Map((proj.nodes || []).map((n) => [n.id, n]));

  if (!proj.entryNode || !nodeMap.has(proj.entryNode)) {
    issues.push({ level: "error", msg: `Entry scene "${proj.entryNode || "(empty)"}" does not exist.` });
  }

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
          msg: `Unreachable Ending: "${end.title}" sits below fallback ending "${endings[unconditionalIdx].title}". Move it higher!`,
        });
      }
      for (const c of conds) {
        const v = (proj.variables || []).find((x) => x.id === c.varId);
        if (!v) issues.push({ level: "error", msg: `Ending "${end.title}" references deleted variable "${c.varId}".` });
      }
    });
    if (unconditionalIdx === -1) {
      issues.push({ level: "warn", msg: "Tip: Add a 0-condition Fallback Ending at the bottom." });
    }
  }

  return { valid: !issues.some((i) => i.level === "error"), issues, reachableCount: visited.size };
}
