/**
 * CozyVN Studio v2.0 — Hierarchical Chapter -> Scene -> Multi-Line Script Schema,
 * 3-Slot Stage (Left/Center/Right) + 5 Speaker Focus Modes, Inventory Bag & Gifts,
 * Custom Title Designer + Omake (Character-Tabbed CG Album + BGM Music Room + Bonus Scene),
 * Audio Registry, Validator, and Lossless v1.x -> v2.0 Migrator.
 */

export const STARTER_ASSETS = {
  backgrounds: [
    { id: "bg_cafe", name: "Cozy Bakery & Tea Café", path: "assets/backgrounds/bg_cozy_cafe_day.png" },
    { id: "bg_courtyard", name: "Sakura Academy Courtyard", path: "assets/backgrounds/bg_sakura_courtyard.png" },
    { id: "bg_bedroom", name: "Pastel Study Bedroom", path: "assets/backgrounds/bg_cozy_bedroom_desk.png" },
    { id: "bg_starlight", name: "Starlight Lantern Park", path: "assets/backgrounds/bg_starlight_park_night.png" },
  ],
  cgs: [
    { id: "cg_mochi_sakura_letter", name: "Mochi CG 1: Sakura Love Letter", characterId: "mochi", path: "assets/cgs/cg_mochi_sakura_letter.png" },
    { id: "cg_morning_latte", name: "Mochi CG 2: Bashful Heart-Latte Morning", characterId: "mochi", path: "assets/cgs/cg_morning_latte.png" },
    { id: "cg_ink_starlight_tea", name: "Ink CG 1: Starlight Terrace Tea", characterId: "ink", path: "assets/cgs/cg_ink_starlight_tea.png" },
  ],
  characters: [
    {
      id: "mochi",
      name: "Mochi",
      koName: "모찌",
      jaName: "モチ",
      color: "#ec4899",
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
        wink_letter: { label: "Playful Wink + Letter", path: "assets/characters/mochi_15_wink_letter.png" },
      },
    },
    {
      id: "ink",
      name: "Ink",
      koName: "잉크",
      jaName: "インク",
      color: "#8b5cf6",
      affectionVar: "affection_ink",
      poses: {
        neutral: { label: "Calm Smile", path: "assets/characters/ink_01_neutral.png" },
        happy_wave: { label: "Friendly Wave", path: "assets/characters/ink_02_happy_wave.png" },
        shy_book: { label: "Bashful Recipe Book", path: "assets/characters/ink_03_shy_book.png" },
        tea_smile: { label: "Starlight Tea Serve", path: "assets/characters/ink_04_tea_smile.png" },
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
  bgm: [
    { id: "bgm_cafe", name: "Satie — Gymnopédie No. 1 (Cozy Café Grand Piano)", artist: "Erik Satie · Public Domain Acoustic Piano", path: "assets/audio/bgm_cafe_gymnopedie.mp3" },
    { id: "bgm_starlight", name: "Debussy — Clair de Lune (Starlight Romance Piano)", artist: "Claude Debussy · Public Domain Grand Piano", path: "assets/audio/bgm_starlight_clair.mp3" },
  ],
  sfx: [
    { id: "none", name: "(No SFX)", path: "" },
    { id: "sfx_bell", name: "Café Door Chime", path: "assets/audio/sfx_cafe_bell.wav" },
    { id: "sfx_heart", name: "Heart Affection Chime", path: "assets/audio/sfx_heart_chime.wav" },
    { id: "sfx_gift", name: "Item / Gift Sparkle", path: "assets/audio/sfx_item_gift.wav" },
    { id: "sfx_tap", name: "Warm Wood Tap", path: "assets/audio/sfx_wood_tap.wav" },
  ],
  itemIcons: [
    { id: "ico_cake", name: "Strawberry Shortcake", path: "assets/items/06_strawberry_shortcake.png" },
    { id: "ico_matcha", name: "Cat Matcha Teacup", path: "assets/items/05_cat_matcha_teacup.png" },
    { id: "ico_book", name: "Lavender Recipe Book", path: "assets/items/29_lavender_spellbook.png" },
    { id: "ico_potion", name: "Starlight Stamina Potion", path: "assets/items/02_mp_potion_star.png" },
    { id: "ico_key", name: "Secret Heart Key", path: "assets/items/27_heart_key.png" },
    { id: "ico_taiyaki", name: "Warm Taiyaki Pastry", path: "assets/items/10_taiyaki_fish.png" },
    { id: "ico_honey", name: "Golden Honey Jar", path: "assets/items/07_honey_jar.png" },
    { id: "ico_coin", name: "Cat Paw Gold Coin", path: "assets/items/22_cat_paw_coin.png" },
  ],
};

export const UI_THEMES = {
  cozy_cream: {
    id: "cozy_cream",
    name: "Cozy Cream & Mint",
    boxHex: "#fffbf5",
    boxAlpha: 94,
    boxBorder: "#6e4e3d",
    borderWidth: 3,
    borderRadius: 18,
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
    boxAlpha: 94,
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
    borderRadius: 14,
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
    fontFamily: t.fontFamily,
    nameBg: t.nameBg,
    nameText: t.nameText,
    accent: t.accent,
    customFrameImage: "",
    customLogoImage: "",
  };
}

export function defaultTitleConfig() {
  return {
    bgId: "bg_cafe",
    customBgImage: "",
    layout: "center_card", // "center_card" | "bottom_bar" | "left_col" | "right_col"
    particleFx: "sakura",  // "sakura" | "stars" | "snow" | "bokeh" | "none"
    showContinue: true,
    showSettings: true,
    showExtra: true,
    omakeBonusSceneId: "", // optional unlockable bonus episode scene
  };
}

/**
 * Flatten chapters -> scenes in authored order for runtime lookup & validation
 */
export function getAllScenes(proj) {
  if (Array.isArray(proj.chapters) && proj.chapters.length) {
    const out = [];
    for (const ch of proj.chapters) {
      for (const sc of ch.scenes || []) out.push(sc);
    }
    return out;
  }
  return proj.nodes || [];
}

/**
 * Lossless v1.x -> v2.0 Migrator
 */
export function migrateProjectToV2(rawProj) {
  const proj = JSON.parse(JSON.stringify(rawProj));
  if (proj.schemaVersion >= 2 && Array.isArray(proj.chapters)) {
    proj.speakerFocusMode = proj.speakerFocusMode || "zoom_dim";
    proj.titleConfig = { ...defaultTitleConfig(), ...(proj.titleConfig || {}) };
    proj.items = proj.items || [];
    return proj;
  }

  const migratedScenes = (proj.nodes || []).map((n) => {
    const stage = { left: null, center: null, right: null };
    if (n.charId && n.charId !== "none") {
      const slot = ["left", "center", "right"].includes(n.charPos) ? n.charPos : "center";
      stage[slot] = { charId: n.charId, pose: n.pose || "neutral" };
    }
    const lines = n.type === "ending_check"
      ? []
      : [
          {
            id: "ln_" + n.id,
            speakerId: n.charId && n.charId !== "none" ? n.charId : "",
            speaker: n.speaker || "",
            text: n.text || "",
            poseChange: "",
            sfxId: "none",
          },
        ];
    return {
      id: n.id,
      title: n.title || n.id,
      bg: n.bg || "bg_cafe",
      bgmId: "",
      cgId: n.cgId || "",
      propId: n.propId || "none",
      stage,
      lines,
      outcomeType: n.type === "dialogue" ? "next" : n.type, // "next" | "choice" | "schedule_day" | "ending_check"
      next: n.next || "",
      choices: n.choices || [],
      actions: n.actions || [],
      afterMaxDaysNext: n.afterMaxDaysNext || "",
    };
  });

  proj.schemaVersion = 2;
  proj.speakerFocusMode = "zoom_dim";
  proj.titleConfig = defaultTitleConfig();
  proj.items = proj.items || [];
  proj.chapters = [
    {
      id: "ch_main",
      title: "📁 Chapter 1 — Main Story",
      color: "#f497b6",
      collapsed: false,
      scenes: migratedScenes,
    },
  ];
  delete proj.nodes;
  return proj;
}

export function createStarterTemplates(lang = "en") {
  const isKo = lang === "ko";
  const isJa = lang === "ja";
  const mochiName = isKo ? "모찌" : isJa ? "モチ" : "Mochi";
  const inkName = isKo ? "잉크" : isJa ? "インク" : "Ink";

  return {
    cozy_cafe_romance: {
      schemaVersion: 2,
      id: "cozy_cafe_romance",
      lang,
      title: isKo ? "모찌 & 잉크의 별빛 카페 로맨스" : isJa ? "モチ＆インクの星光カフェロマンス" : "Mochi & Ink's Starlight Café",
      author: "Mochi & Ink Studio",
      subtitle: isKo ? "2인 스탠딩 · 화자 포커스 · 선물 가방 · 공략별 CG 미연시" : isJa ? "2人立ち絵・贈り物バッグ・キャラ別CG恋愛SLG" : "Dual-Character · Gift Bag · Character CG Dating Sim",
      defaultViewport: "mobile",
      theme: "sakura_otome",
      speakerFocusMode: "zoom_dim", // "zoom_dim" | "fade_others" | "bounce_dim" | "dim_only" | "none"
      uiCustom: defaultUiCustomFromTheme("sakura_otome"),
      titleConfig: {
        ...defaultTitleConfig(),
        bgId: "bg_cafe",
        layout: "center_card",
        particleFx: "sakura",
        omakeBonusSceneId: "s_omake_party",
      },
      proUnlocked: false,
      calendar: { enabled: false, startDay: 1, maxDays: 7, labelPrefix: "Day" },
      variables: [
        { id: "affection_mochi", label: isKo ? "모찌 ♥" : isJa ? "モチ ♥" : "Mochi ♥", type: "affection", initial: 25, min: 0, max: 100, showInHud: true, color: "#ec4899" },
        { id: "affection_ink", label: isKo ? "잉크 ♥" : isJa ? "インク ♥" : "Ink ♥", type: "affection", initial: 25, min: 0, max: 100, showInHud: true, color: "#8b5cf6" },
      ],
      items: [
        {
          id: "item_shortcake",
          name: isKo ? "딸기 쇼트케이크" : isJa ? "苺ショートケーキ" : "Strawberry Shortcake",
          desc: isKo ? "모찌가 가장 좋아하는 달콤한 선물 (선물 시 호감도 +25)" : isJa ? "モチの大好物スイーツ (プレゼントで好感度+25)" : "Mochi's favorite sweet gift (+25 Affection)",
          icon: "assets/items/06_strawberry_shortcake.png",
          kind: "gift",
          favCharId: "mochi",
          giftBonus: 25,
          initialCount: 1,
        },
        {
          id: "item_recipe_book",
          name: isKo ? "라벤더 시집 노트" : isJa ? "ラベンダー詩集ノート" : "Lavender Poetry Book",
          desc: isKo ? "잉크가 아끼는 보랏빛 레시피 시집 (선물 시 호감도 +25)" : isJa ? "インクが喜ぶ紫の詩集ノート (プレゼントで好感度+25)" : "Ink's favorite lavender notebook (+25 Affection)",
          icon: "assets/items/29_lavender_spellbook.png",
          kind: "gift",
          favCharId: "ink",
          giftBonus: 25,
          initialCount: 1,
        },
      ],
      entryNode: "s_cafe_banter",
      chapters: [
        {
          id: "ch_1_morning",
          title: isKo ? "📁 1장. 아침 카페의 두 바리스타" : isJa ? "📁 第1章 朝のカフェのふたり" : "📁 Ch 1. Two Baristas at Dawn",
          color: "#f497b6",
          collapsed: false,
          scenes: [
            {
              id: "s_cafe_banter",
              title: isKo ? "1-1. 모찌와 잉크의 티키타카 인사" : isJa ? "1-1. モチとインクの掛け合い挨拶" : "1-1. Mochi & Ink Morning Banter",
              bg: "bg_cafe",
              bgmId: "bgm_cafe",
              cgId: "",
              propId: "prop_latte",
              stage: {
                left: { charId: "mochi", pose: "happy_wave" },
                center: null,
                right: { charId: "ink", pose: "neutral" },
              },
              lines: [
                {
                  id: "l1",
                  speakerId: "mochi",
                  speaker: mochiName,
                  poseChange: "happy_wave",
                  sfxId: "sfx_bell",
                  text: isKo
                    ? "딸랑~! 어서 오세요! 오늘 아침 첫 손님이시네요! 저기 오른쪽에 서 있는 친구는 오늘부터 같이 일하게 된 밤하늘 티 블렌더 '잉크'예요!"
                    : isJa
                    ? "チリン♪ いらっしゃいませ！今朝いちばんのお客様ですね！右にいるのは今日から一緒に働く紅茶ブレンダーの『インク』です！"
                    : "Ding-aling! Welcome in! Meet my co-barista standing on the right — this is Ink, our starlight tea blender!",
                },
                {
                  id: "l2",
                  speakerId: "ink",
                  speaker: inkName,
                  poseChange: "happy_wave",
                  sfxId: "none",
                  text: isKo
                    ? "반가워요. 모찌가 아침 내내 앞치마 리본을 고쳐 매면서 첫 손님이 언제 오시나 창밖만 보고 있었답니다. 상단의 '🎒 가방' 버튼을 눌러 선물을 건네주실 수도 있어요."
                    : isJa
                    ? "はじめまして、インクです。モチったら開店前からずっと窓の外ばかり見ていたんですよ。上の『🎒 持ち物』ボタンからプレゼントも渡せます。"
                    : "Nice to meet you. Mochi spent all morning adjusting her apron bow waiting for you! Try opening your 🎒 Bag above to give either of us a gift!",
                },
                {
                  id: "l3",
                  speakerId: "mochi",
                  speaker: mochiName,
                  poseChange: "shy_blush",
                  sfxId: "sfx_heart",
                  text: isKo
                    ? "이, 잉크!! 그건 비밀이랬잖아!! ...아무튼! 이 대사처럼 문장이 세 줄, 네 줄 이상 길어지더라도 대화창 밖으로 글자가 절대 넘치지 않고 자연스럽게 다음 페이지로 나뉘어 넘어가니까 마음껏 긴 이야기를 쓰셔도 괜찮아요!//자, 오늘 오후엔 누구와 함께 특별한 시간을 보내고 싶으신가요?"
                    : isJa
                    ? "イ、インク！！それは秘密って言ったのに！！…とにかく！こんなふうにセリフが長くなっても枠から溢れず自動で次のページに分割されるので安心してくださいね！//さあ、今日の午後はどちらと一緒に過ごしますか？"
                    : "I-Ink!! That was supposed to be a secret!! Anyway — notice how long multi-sentence speeches automatically paginate cleanly into the next dialogue box without ever overflowing!//Now, who would you like to spend your afternoon break with?",
                },
              ],
              outcomeType: "choice",
              choices: [
                {
                  id: "c_pick_mochi",
                  text: isKo ? "🌸 모찌와 벚꽃 교정으로 피크닉 가기 (모찌 ♥ +30)" : isJa ? "🌸 モチと桜の中庭へ行く (モチ ♥ +30)" : "🌸 Picnic with Mochi under Sakura petals (Mochi ♥ +30)",
                  requireItemId: "",
                  grantItemId: "",
                  effects: [{ varId: "affection_mochi", op: "add", value: 30 }],
                  next: "s_mochi_cg_date",
                },
                {
                  id: "c_pick_ink",
                  text: isKo ? "🌙 잉크와 별빛 테라스에서 밤차 마시기 (잉크 ♥ +30)" : isJa ? "🌙 インクと星光テラスでお茶する (インク ♥ +30)" : "🌙 Sip Starlight Tea on the terrace with Ink (Ink ♥ +30)",
                  requireItemId: "",
                  grantItemId: "",
                  effects: [{ varId: "affection_ink", op: "add", value: 30 }],
                  next: "s_ink_cg_date",
                },
              ],
            },
          ],
        },
        {
          id: "ch_2_routes",
          title: isKo ? "📁 2장. 공략 캐릭터별 데이트 & 이벤트 CG" : isJa ? "📁 第2章 キャラ別デート＆イベントCG" : "📁 Ch 2. Character Routes & Event CGs",
          color: "#a78bfa",
          collapsed: false,
          scenes: [
            {
              id: "s_mochi_cg_date",
              title: isKo ? "2-A. [모찌 CG] 벚꽃 아래 하트 편지" : isJa ? "2-A. [モチCG] 桜の下のハートレター" : "2-A. [Mochi CG] Sakura Love Letter",
              bg: "bg_courtyard",
              bgmId: "bgm_starlight",
              cgId: "cg_mochi_sakura_letter",
              propId: "none",
              stage: { left: null, center: { charId: "mochi", pose: "wink_letter" }, right: null },
              lines: [
                {
                  id: "lm1",
                  speakerId: "mochi",
                  speaker: mochiName,
                  sfxId: "sfx_heart",
                  text: isKo
                    ? "흩날리는 벚꽃잎 사이로 모찌가 두 손에 꼭 쥔 분홍 하트 편지를 내밉니다. \"내일 아침에도... 꼭 제 라떼 마시러 와주실 거죠?\""
                    : isJa
                    ? "舞い散る桜の花びらの中、モチが両手でピンクのハート封筒を差し出します。「明日の朝も…私のラテを飲みに来てくれますか？」"
                    : "Under swirling sakura petals, Mochi shyly offers a pink heart-sealed envelope with both stubby paws.",
                },
              ],
              outcomeType: "next",
              next: "s_eval_romance",
            },
            {
              id: "s_ink_cg_date",
              title: isKo ? "2-B. [잉크 CG] 별빛 테라스의 밤차" : isJa ? "2-B. [インクCG] 星光テラスの夜茶" : "2-B. [Ink CG] Starlight Terrace Tea",
              bg: "bg_starlight",
              bgmId: "bgm_starlight",
              cgId: "cg_ink_starlight_tea",
              propId: "none",
              stage: { left: null, center: { charId: "ink", pose: "tea_smile" }, right: null },
              lines: [
                {
                  id: "li1",
                  speakerId: "ink",
                  speaker: inkName,
                  sfxId: "sfx_heart",
                  text: isKo
                    ? "은은한 등불이 켜진 밤 테라스에서 잉크가 별빛이 일렁이는 찻잔을 건넵니다. \"당신과 함께 마시는 밤차는... 시집 속 문장보다 더 따뜻하네요.\""
                    : isJa
                    ? "ランタンが灯る夜のテラスで、インクが星明かりのティーカップを差し出します。「あなたと飲む夜のお茶は、どんな詩よりも温かいですね。」"
                    : "On the lantern-lit twilight terrace, Ink gently offers you a warm teacup shimmering with starlight.",
                },
              ],
              outcomeType: "next",
              next: "s_eval_romance",
            },
            {
              id: "s_eval_romance",
              title: isKo ? "2-C. 멀티 엔딩 최종 판정" : isJa ? "2-C. マルチエンディング判定" : "2-C. Evaluate Route Ending",
              bg: "bg_starlight",
              bgmId: "",
              cgId: "",
              propId: "none",
              stage: { left: null, center: null, right: null },
              lines: [],
              outcomeType: "ending_check",
            },
          ],
        },
        {
          id: "ch_3_omake",
          title: isKo ? "📁 3장. 클리어 특전 (오마케 보너스 씬)" : isJa ? "📁 第3章 クリア特典おまけエピソード" : "📁 Ch 3. Omake Bonus Episode",
          color: "#fbbf24",
          collapsed: false,
          scenes: [
            {
              id: "s_omake_party",
              title: isKo ? "특전: 마감 후의 비밀 디저트 파티!" : isJa ? "特典: 閉店後の秘密スイーツパーティー！" : "Bonus: After-Hours Secret Dessert Party!",
              bg: "bg_cafe",
              bgmId: "bgm_cafe",
              cgId: "",
              propId: "prop_candy",
              stage: {
                left: { charId: "mochi", pose: "joyful_laugh" },
                center: null,
                right: { charId: "ink", pose: "tea_smile" },
              },
              lines: [
                {
                  id: "lo1",
                  speakerId: "mochi",
                  speaker: mochiName,
                  sfxId: "sfx_gift",
                  text: isKo
                    ? "와아~! 엔딩을 클리어해서 오마케(EXTRA) 비밀 에피소드를 찾아내셨군요!! 오늘 밤은 딸기 케이크 무제한 파티예요!"
                    : isJa
                    ? "わぁ〜！エンディングクリア特典のおまけエピソードへようこそ！！今夜は苺ケーキ食べ放題パーティーです！"
                    : "Yay!! You unlocked the secret EXTRA Omake bonus episode! Unlimited strawberry shortcake tonight!",
                },
                {
                  id: "lo2",
                  speakerId: "ink",
                  speaker: inkName,
                  sfxId: "none",
                  text: isKo
                    ? "플레이해 주셔서 고맙습니다. 이제 에디터에서 나만의 미연시와 육성 시뮬레이션을 마음껏 만들어 보세요!"
                    : isJa
                    ? "遊んでくれてありがとうございます。ぜひあなただけの物語をCozyVN Studioで作ってみてくださいね！"
                    : "Thank you for playing! Now enjoy crafting your very own visual novel in CozyVN Studio!",
                },
              ],
              outcomeType: "ending_check",
            },
          ],
        },
      ],
      endings: [
        {
          id: "end_mochi_true",
          title: isKo ? "MOCHI TRUE ENDING — 벚꽃과 분홍 하트 편지" : isJa ? "MOCHI TRUE ENDING — 桜とピンクハートレター" : "MOCHI TRUE ENDING — Sakura Heart Letter",
          badge: "🌸 Mochi True Love",
          bg: "bg_courtyard",
          cgId: "cg_mochi_sakura_letter",
          charId: "mochi",
          pose: "wink_letter",
          speaker: mochiName,
          text: isKo ? "모찌의 진엔딩 달성! 오마케(EXTRA) 앨범에 모찌 전용 CG와 특전 보너스 스토리가 해금되었습니다!" : isJa ? "モチのトゥルーエンド達成！EXTRAに専用CGとおまけストーリーが解放されました！" : "Mochi True Ending reached! Check EXTRA for Mochi's CG Album & Bonus Omake Episode!",
          conditions: [{ varId: "affection_mochi", op: "gte", value: 50 }],
        },
        {
          id: "end_ink_true",
          title: isKo ? "INK TRUE ENDING — 별빛 테라스의 약속" : isJa ? "INK TRUE ENDING — 星光テラスの約束" : "INK TRUE ENDING — Starlight Terrace Promise",
          badge: "🌙 Ink True Love",
          bg: "bg_starlight",
          cgId: "cg_ink_starlight_tea",
          charId: "ink",
          pose: "tea_smile",
          speaker: inkName,
          text: isKo ? "잉크의 진엔딩 달성! 오마케(EXTRA) 앨범의 '잉크' 탭에 별빛 테라스 CG와 BGM이 해금되었습니다!" : isJa ? "インクのトゥルーエンド達成！EXTRAの『インク』タブにCGが解放されました！" : "Ink True Ending reached! Ink's Starlight CG is now unlocked in the EXTRA CG Album!",
          conditions: [{ varId: "affection_ink", op: "gte", value: 50 }],
        },
        {
          id: "end_cafe_friends",
          title: isKo ? "COZY ENDING — 다정한 카페의 단골" : isJa ? "COZY ENDING — 仲良しカフェの常連さん" : "COZY ENDING — Beloved Café Regular",
          badge: "🍵 Cozy Trio",
          bg: "bg_cafe",
          cgId: "",
          charId: "mochi",
          pose: "happy_wave",
          speaker: mochiName,
          text: isKo ? "모찌와 잉크 두 사람 모두와 포근한 우정을 쌓았습니다! 가방 속 선물을 건네면 특별한 진엔딩도 열 수 있어요!" : isJa ? "ふたりと温かい友情を育みました！バッグのプレゼントを渡すと特別なエンディングも見られますよ！" : "You became Mochi and Ink's favorite regular! Try gifting items from your Bag to unlock secret routes!",
          conditions: [],
        },
      ],
    },

    seven_day_academy: migrateProjectToV2({
      schemaVersion: 1,
      id: "seven_day_academy",
      lang,
      title: isKo ? "별빛 학원 7일 육성 다이어리" : isJa ? "星光学園7日間育成ダイアリー" : "7-Day Starlight Academy",
      author: "Mochi & Ink Studio",
      subtitle: isKo ? "7일 캘린더 · 스탯 육성 · 스태미나 포션 가방" : isJa ? "7日間カレンダー・ステータス育成・持ち物バッグ" : "7-Day Calendar · Stat-Raising · Inventory Bag",
      defaultViewport: "desktop",
      theme: "cozy_cream",
      uiCustom: defaultUiCustomFromTheme("cozy_cream"),
      proUnlocked: false,
      calendar: { enabled: true, startDay: 1, maxDays: 7, labelPrefix: "Day" },
      variables: [
        { id: "affection_mochi", label: isKo ? "모찌 ♥" : isJa ? "モチ ♥" : "Mochi ♥", type: "affection", initial: 15, min: 0, max: 100, showInHud: true, color: "#ec4899" },
        { id: "stat_charm", label: isKo ? "매력 ✨" : isJa ? "魅力 ✨" : "Charm ✨", type: "stat", initial: 10, min: 0, max: 100, showInHud: true, color: "#f59e0b" },
        { id: "stat_knowledge", label: isKo ? "레시피 📖" : isJa ? "レシピ 📖" : "Recipe 📖", type: "stat", initial: 10, min: 0, max: 100, showInHud: true, color: "#3b82f6" },
      ],
      items: [
        {
          id: "item_star_potion",
          name: isKo ? "별빛 집중 포션" : isJa ? "星光の集中ポーション" : "Starlight Focus Potion",
          desc: isKo ? "마시면 레시피 실력 +20 상승! (가방에서 사용)" : isJa ? "使うとレシピ+20アップ！" : "Drink from Bag for +20 Recipe Skill!",
          icon: "assets/items/02_mp_potion_star.png",
          kind: "consumable",
          useVarId: "stat_knowledge",
          useBonus: 20,
          initialCount: 2,
        },
      ],
      entryNode: "s_intro",
      nodes: [
        {
          id: "s_intro",
          type: "dialogue",
          title: isKo ? "1. 축제까지 남은 7일" : isJa ? "1. 桜祭まで残り7日" : "1. 7 Days Until the Festival",
          bg: "bg_courtyard",
          charId: "mochi",
          pose: "surprised",
          charPos: "center",
          propId: "prop_sign",
          speaker: mochiName,
          text: isKo ? "축제까지 7일 남았어요! 매일 일정을 고르고 가방(🎒)의 별빛 포션도 활용해 스탯을 키워 보세요!" : isJa ? "お祭りまであと7日！毎日の予定とバッグのポーションでパラメータを育てましょう！" : "7 days until the festival! Pick daily schedules and use Starlight Potions from your 🎒 Bag!",
          next: "s_daily_planner",
        },
        {
          id: "s_daily_planner",
          type: "schedule_day",
          title: isKo ? "2. 7일 육성 일정 허브" : isJa ? "2. 7日間育成スケジュール" : "2. Daily Planner Hub",
          bg: "bg_bedroom",
          charId: "mochi",
          pose: "neutral",
          charPos: "center",
          propId: "none",
          speaker: isKo ? "일정 선택" : isJa ? "スケジュール" : "Schedule",
          text: isKo ? "오늘 하루는 어떤 훈련을 할까요?" : isJa ? "今日はどの行動を選びますか？" : "Choose today's activity:",
          afterMaxDaysNext: "s_festival_eval",
          actions: [
            { id: "act_cafe", text: isKo ? "☕ 카페 실습 (♥ +12, 매력 +10)" : isJa ? "☕ カフェ実習 (♥ +12, 魅力 +10)" : "☕ Café Shift (♥ +12, Charm +10)", effects: [{ varId: "affection_mochi", op: "add", value: 12 }, { varId: "stat_charm", op: "add", value: 10 }], eventText: isKo ? "즐겁게 카페 손님을 맞이했습니다!" : "Great café shift!", eventBg: "bg_cafe", eventPose: "happy_wave" },
            { id: "act_study", text: isKo ? "📖 레시피 연구 (레시피 +16, ♥ +4)" : isJa ? "📖 レシピ研究 (レシピ +16, ♥ +4)" : "📖 Recipe Study (Recipe +16, ♥ +4)", effects: [{ varId: "stat_knowledge", op: "add", value: 16 }, { varId: "affection_mochi", op: "add", value: 4 }], eventText: isKo ? "달콤한 신메뉴 노트를 완성했습니다!" : "Perfected your recipe notes!", eventBg: "bg_bedroom", eventPose: "tea_time" },
          ],
        },
        { id: "s_festival_eval", type: "ending_check", title: isKo ? "3. 축제 엔딩 판정" : "3. Ending Evaluation" },
      ],
      endings: [
        { id: "end_crown", title: isKo ? "FESTIVAL CROWN — 축제 우승!" : "FESTIVAL CROWN — Grand Champions!", badge: "👑 Grand Prize", bg: "bg_starlight", cgId: "cg_mochi_sakura_letter", charId: "mochi", pose: "wink_letter", speaker: mochiName, text: isKo ? "모든 스탯과 호감도를 달성해 별빛 축제 우승을 차지했습니다!" : "Your stats and affection won 1st Prize!", conditions: [{ varId: "affection_mochi", op: "gte", value: 45 }, { varId: "stat_knowledge", op: "gte", value: 45 }] },
        { id: "end_normal", title: isKo ? "COZY ENDING — 벚꽃 축제의 추억" : "COZY ENDING — Sweet Memories", badge: "🌸 Cozy Finish", bg: "bg_courtyard", cgId: "", charId: "mochi", pose: "happy_wave", speaker: mochiName, text: isKo ? "포근하고 즐거운 7일간의 학원 축제를 마쳤습니다!" : "What an unforgettable 7 days!", conditions: [] },
      ],
    }),

    moonlit_teahouse: migrateProjectToV2({
      schemaVersion: 1,
      id: "moonlit_teahouse",
      lang,
      title: isKo ? "파스텔 포션과 비밀 열쇠" : isJa ? "パステルポーションと秘密の鍵" : "Secret of the Heart Key",
      author: "Mochi & Ink Studio",
      subtitle: isKo ? "핵심 단서 아이템 획득 & 가방 조건 분기 추리" : isJa ? "証拠アイテム獲得＆分岐推理ノベル" : "Key Item Bag Condition Mystery VN",
      defaultViewport: "desktop",
      theme: "midnight_glass",
      uiCustom: defaultUiCustomFromTheme("midnight_glass"),
      proUnlocked: false,
      calendar: { enabled: false, startDay: 1, maxDays: 3, labelPrefix: "Night" },
      variables: [{ id: "affection_ink", label: isKo ? "잉크 신뢰도 ♥" : "Ink Trust ♥", type: "affection", initial: 30, min: 0, max: 100, showInHud: true, color: "#38bdf8" }],
      items: [
        {
          id: "item_heart_key",
          name: isKo ? "하트 비밀 열쇠" : isJa ? "ハートの秘密鍵" : "Secret Heart Key",
          desc: isKo ? "별사탕 병 밑에서 찾은 황금 열쇠 (진엔딩 해금 단서)" : "Golden key unlocking the secret recipe drawer",
          icon: "assets/items/27_heart_key.png",
          kind: "key",
          initialCount: 0,
        },
      ],
      entryNode: "s_night_bell",
      nodes: [
        {
          id: "s_night_bell",
          type: "choice",
          title: isKo ? "1. 잠긴 레시피 서랍 조사" : "1. Locked Recipe Drawer",
          bg: "bg_cafe",
          charId: "ink",
          pose: "neutral",
          charPos: "center",
          propId: "prop_potions",
          speaker: inkName,
          text: isKo ? "한밤중 티하우스 서랍이 잠겨 있어요. 어디를 먼저 조사해 볼까요?" : "The midnight recipe drawer is locked. Where should we search?",
          choices: [
            { id: "c_find_key", text: isKo ? "🔍 별사탕 유리병 아래를 조사한다 (하트 열쇠 획득!)" : "🔍 Search under the star candy jar (Obtain Heart Key!)", grantItemId: "item_heart_key", effects: [{ varId: "affection_ink", op: "add", value: 25 }], next: "s_drawer_choice" },
            { id: "c_skip_search", text: isKo ? "그냥 서랍 손잡이를 당겨 본다" : "Try pulling the drawer handle directly", effects: [], next: "s_drawer_choice" },
          ],
        },
        {
          id: "s_drawer_choice",
          type: "choice",
          title: isKo ? "2. 비밀 서랍 열기 (아이템 조건 선택지)" : "2. Open the Secret Drawer",
          bg: "bg_starlight",
          charId: "ink",
          pose: "shy_book",
          charPos: "center",
          propId: "prop_candy",
          speaker: inkName,
          text: isKo ? "하트 모양 열쇠구멍이 보입니다!" : "There's a heart-shaped keyhole on the drawer!",
          choices: [
            { id: "c_use_key", text: isKo ? "🔑 [하트 비밀 열쇠 필요] 열쇠로 서랍을 연다!" : "🔑 [Requires Heart Key] Unlock with Secret Heart Key!", requireItemId: "item_heart_key", effects: [{ varId: "affection_ink", op: "add", value: 30 }], next: "s_eval_mystery" },
            { id: "c_give_up", text: isKo ? "내일 아침에 다시 열어 본다" : "Wait until tomorrow morning", effects: [], next: "s_eval_mystery" },
          ],
        },
        { id: "s_eval_mystery", type: "ending_check", title: isKo ? "3. 추리 엔딩 판정" : "3. Mystery Resolution" },
      ],
      endings: [
        { id: "end_key_true", title: isKo ? "TRUE DETECTIVE — 비밀의 별빛 차 해금!" : "TRUE DETECTIVE — Starlight Elixir Unlocked!", badge: "🔑 True Mystery", bg: "bg_starlight", cgId: "cg_ink_starlight_tea", charId: "ink", pose: "tea_smile", speaker: inkName, text: isKo ? "가방 속 하트 열쇠로 비밀 레시피를 찾아냈습니다!" : "Your Secret Heart Key unlocked the legendary Starlight Tea!", conditions: [], requireItemId: "item_heart_key" },
        { id: "end_sleepy", title: isKo ? "NORMAL ENDING — 잠긴 서랍의 수수께끼" : "NORMAL ENDING — Unsolved Drawer", badge: "🌙 Cozy Mystery", bg: "bg_cafe", cgId: "", charId: "ink", pose: "neutral", speaker: inkName, text: isKo ? "열쇠를 찾지 못해 다음 날을 기약했습니다. 다시 도전해 별사탕 병 밑을 조사해 보세요!" : "Try searching under the star candy jar next time!", conditions: [] },
      ],
    }),
  };
}

export function validateProject(rawProj) {
  const proj = migrateProjectToV2(rawProj);
  const issues = [];
  const scenes = getAllScenes(proj);
  const sceneMap = new Map(scenes.map((s) => [s.id, s]));

  if (!proj.entryNode || !sceneMap.has(proj.entryNode)) {
    issues.push({ level: "error", msg: `Start scene "${proj.entryNode || "(empty)"}" does not exist.` });
  }

  const visited = new Set();
  const bonusId = proj.titleConfig?.omakeBonusSceneId;
  const q = [];
  if (proj.entryNode && sceneMap.has(proj.entryNode)) q.push(proj.entryNode);
  if (bonusId && sceneMap.has(bonusId)) q.push(bonusId);

  while (q.length) {
    const cur = q.shift();
    if (visited.has(cur)) continue;
    visited.add(cur);
    const sc = sceneMap.get(cur);
    if (!sc) continue;
    if (sc.outcomeType === "next" && sc.next) {
      if (!sceneMap.has(sc.next)) issues.push({ level: "error", msg: `Scene "${sc.title}" points to missing scene "${sc.next}".` });
      else q.push(sc.next);
    } else if (sc.outcomeType === "choice") {
      for (const ch of sc.choices || []) {
        if (!ch.next || !sceneMap.has(ch.next)) {
          issues.push({ level: "error", msg: `Choice "${(ch.text || "").slice(0, 24)}" in "${sc.title}" has invalid target.` });
        } else q.push(ch.next);
      }
    } else if (sc.outcomeType === "schedule_day" && sc.afterMaxDaysNext) {
      if (!sceneMap.has(sc.afterMaxDaysNext)) {
        issues.push({ level: "error", msg: `Schedule "${sc.title}" has invalid final-day scene.` });
      } else q.push(sc.afterMaxDaysNext);
    }
  }

  for (const sc of scenes) {
    if (!visited.has(sc.id)) {
      issues.push({ level: "warn", msg: `Unreachable scene: "${sc.title}" is not linked from Start.` });
    }
  }

  const endings = proj.endings || [];
  if (!endings.length) {
    issues.push({ level: "error", msg: "At least 1 ending is required." });
  } else {
    let fallbackIdx = -1;
    endings.forEach((e, idx) => {
      const hasCond = (e.conditions && e.conditions.length > 0) || Boolean(e.requireItemId);
      if (!hasCond && fallbackIdx === -1) fallbackIdx = idx;
      else if (fallbackIdx !== -1 && idx > fallbackIdx) {
        issues.push({ level: "warn", msg: `Unreachable Ending: "${e.title}" is below fallback ending "${endings[fallbackIdx].title}".` });
      }
    });
  }

  return { valid: !issues.some((i) => i.level === "error"), issues, sceneCount: scenes.length };
}
