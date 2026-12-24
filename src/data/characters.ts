import type { BibleTestament } from './bibleBooks';

export type CharacterId =
  | 'moses'
  | 'noah'
  | 'daniel'
  | 'david'
  | 'esther'
  | 'ruth'
  | 'solomon'
  | 'paul'
  | 'peter'
  | 'jonah';

export type SkillEffectType =
  | 'eliminate'      // 摩西：分開紅海（移除 2 個錯項／清干擾）
  | 'shield'         // 挪亞：方舟庇護（擋下干擾＋保連擊）
  | 'reveal'         // 但以理：洞察異象（偷看線索／高亮配對）
  | 'slow_time'      // 大衛：溫柔豎琴（暫緩自己計時＋音符減緩對手）
  | 'double_score'   // 以斯帖：黃金時刻（得分 ×2＋額外衝刺）
  | 'combo_harvest'  // 路得：忠貞麥穗（連擊額外星光＋保護失誤）
  | 'wisdom_hint'    // 所羅門：智慧明燈（顯示經卷分類與關鍵提示）
  | 'scroll_peek'    // 保羅：飛鴿書信（自己加速＋飄古代捲軸給領先者撥開）
  | 'net_frenzy'     // 彼得：滿載漁網（限時內每次答對額外雙倍漁獲）
  | 'bubble_shuffle';// 約拿：海霧泡泡（柔和海泡將領先者卡片重排一次）

export interface DiceFace {
  steps: number;
  bonusDust?: number;
  grantShield?: boolean;
  label: string;
}

export interface BibleCharacter {
  id: CharacterId;
  name: string;
  title: string;
  roleTag: string;
  testament: BibleTestament;
  color: string;
  bgColor: string;
  accentColor: string;
  stats: {
    speed: number;    // 1..5
    wisdom: number;   // 1..5
    guard: number;    // 1..5
    comeback: number; // 1..5
  };
  customDiceName: string;
  customDice: [DiceFace, DiceFace, DiceFace, DiceFace, DiceFace, DiceFace];
  skill: {
    name: string;
    type: SkillEffectType;
    shortDesc: string;
    detailDesc: string;
    isDisruption: boolean;
  };
  bookIds: string[];
  chapterRef: string;
  traits: [string, string, string];
  storySpark: string;
}

export const CHARACTERS: BibleCharacter[] = [
  {
    id: 'moses',
    name: '摩西',
    title: '紅海領路人',
    roleTag: '開路守護',
    testament: 'hebrew',
    color: '#1D9BF0',
    bgColor: '#E6F5FF',
    accentColor: '#1264A3',
    stats: { speed: 3, wisdom: 4, guard: 5, comeback: 3 },
    customDiceName: '牧杖穩定骰',
    customDice: [
      { steps: 2, label: '2 步' },
      { steps: 3, label: '3 步' },
      { steps: 4, label: '4 步' },
      { steps: 4, label: '4 步' },
      { steps: 5, label: '5 步' },
      { steps: 2, bonusDust: 3, label: '🌊 +3 星塵' },
    ],
    skill: {
      name: '分開紅海',
      type: 'eliminate',
      shortDesc: '推開 2 個干擾錯項並清除視線泡泡',
      detailDesc: '像分開紅海一樣把眼前的錯誤選項往兩側推開，同時立即解除自己畫面上的趣味干擾。',
      isDisruption: false,
    },
    bookIds: ['exo', 'deu'],
    chapterRef: '出埃及記 第 14 章',
    traits: ['世上最謙和的人', '帶領百姓穿越紅海', '執筆撰寫摩西五經'],
    storySpark: '在《精讀本聖經》出埃及記中，可以看到以色列人過紅海與曠野路線地圖喔！',
  },
  {
    id: 'noah',
    name: '挪亞',
    title: '彩虹方舟建造者',
    roleTag: '穩健防禦',
    testament: 'hebrew',
    color: '#1E9E6B',
    bgColor: '#E5F8EF',
    accentColor: '#126E49',
    stats: { speed: 3, wisdom: 3, guard: 5, comeback: 4 },
    customDiceName: '方舟安穩骰',
    customDice: [
      { steps: 3, label: '3 步' },
      { steps: 3, label: '3 步' },
      { steps: 4, label: '4 步' },
      { steps: 4, label: '4 步' },
      { steps: 4, label: '4 步' },
      { steps: 2, grantShield: true, label: '🛡️ 護盾' },
    ],
    skill: {
      name: '方舟庇護罩',
      type: 'shield',
      shortDesc: '展開彩虹護盾，抵擋干擾並保護連擊',
      detailDesc: '啟動溫暖的彩虹方舟防護罩，完整擋下接下來 1 次對手的趣味干擾並加贈護盾獎勵分。',
      isDisruption: false,
    },
    bookIds: ['gen', 'heb'],
    chapterRef: '創世記 第 6–9 章',
    traits: ['與上帝同行的正義之人', '細心打造巨大木造方舟', '看見彩虹之約的應許'],
    storySpark: '在創世記精讀本注釋裡，還能對照方舟的實際尺寸與結構比例！',
  },
  {
    id: 'daniel',
    name: '但以理',
    title: '獅子坑的智者',
    roleTag: '洞察智慧',
    testament: 'hebrew',
    color: '#7C4DFF',
    bgColor: '#F1EBFF',
    accentColor: '#5229CC',
    stats: { speed: 3, wisdom: 5, guard: 4, comeback: 3 },
    customDiceName: '星象洞察骰',
    customDice: [
      { steps: 2, label: '2 步' },
      { steps: 3, label: '3 步' },
      { steps: 4, label: '4 步' },
      { steps: 4, label: '4 步' },
      { steps: 6, label: '6 步' },
      { steps: 1, bonusDust: 4, label: '🔍 +4 星塵' },
    ],
    skill: {
      name: '洞察異象',
      type: 'reveal',
      shortDesc: '直接高亮 1 組正解或偷看隱藏線索',
      detailDesc: '冷靜看穿題目關鍵：連連看與排序立即亮起正解指引，猜人物提前揭開最後一條超明顯線索！',
      isDisruption: false,
    },
    bookIds: ['dan'],
    chapterRef: '但以理書 第 6 章',
    traits: ['堅持每天面向窗前禱告三次', '解開巴比倫國王的奇異夢境', '在獅子坑裡平靜安睡無恙'],
    storySpark: '翻開《精讀本聖經》但以理書，探索古代巴比倫宮殿與鼓舞人心的預言。',
  },
  {
    id: 'david',
    name: '大衛',
    title: '詩篇豎琴牧者',
    roleTag: '節奏平衡',
    testament: 'hebrew',
    color: '#E85D4A',
    bgColor: '#FFECE8',
    accentColor: '#B83928',
    stats: { speed: 4, wisdom: 4, guard: 3, comeback: 4 },
    customDiceName: '豎琴節拍骰',
    customDice: [
      { steps: 1, label: '1 步' },
      { steps: 2, label: '2 步' },
      { steps: 4, label: '4 步' },
      { steps: 5, label: '5 步' },
      { steps: 5, label: '5 步' },
      { steps: 3, bonusDust: 3, label: '🎵 +3 星塵' },
    ],
    skill: {
      name: '溫柔豎琴',
      type: 'slow_time',
      shortDesc: '暫緩自身倒數 4 秒，送音符放慢對手',
      detailDesc: '彈奏悠揚豎琴旋律，為自己凍結倒數計時 4 秒並加分，同時讓領先對手畫面飄過可愛音符！',
      isDisruption: true,
    },
    bookIds: ['1sa', 'psa'],
    chapterRef: '詩篇 第 23 篇',
    traits: ['細心照顧羊群的牧羊少年', '擅長彈奏豎琴安慰人心', '撰寫許多溫暖動人的詩篇'],
    storySpark: '詩篇第 23 篇「耶和華是我的牧者」是許多人最愛反覆品讀的安慰詩章。',
  },
  {
    id: 'esther',
    name: '以斯帖',
    title: '黃金時刻王后',
    roleTag: '關鍵逆轉',
    testament: 'hebrew',
    color: '#D9468F',
    bgColor: '#FDEAF4',
    accentColor: '#A32163',
    stats: { speed: 4, wisdom: 4, guard: 3, comeback: 5 },
    customDiceName: '王冠翻盤骰',
    customDice: [
      { steps: 1, label: '1 步' },
      { steps: 3, label: '3 步' },
      { steps: 3, label: '3 步' },
      { steps: 5, label: '5 步' },
      { steps: 6, label: '6 步' },
      { steps: 2, bonusDust: 4, label: '👑 +4 星塵' },
    ],
    skill: {
      name: '黃金時刻',
      type: 'double_score',
      shortDesc: '接下來 8 秒得分 ×2，搶答額外衝刺',
      detailDesc: '抓準關鍵時機挺身而出！8 秒內所有答對與配對積分直接翻倍，是最後關頭逆轉冠軍的王牌。',
      isDisruption: false,
    },
    bookIds: ['est'],
    chapterRef: '以斯帖記 第 4–5 章',
    traits: ['沉著冷靜且富同理心的王后', '抓準合適時機向國王建言', '以智慧與勇氣守護同胞平安'],
    storySpark: '讀完以斯帖記簡介，你會發現波斯王宮「書珊城」的真實考古細節！',
  },
  {
    id: 'ruth',
    name: '路得',
    title: '伯利恆拾穗者',
    roleTag: '連擊收穫',
    testament: 'hebrew',
    color: '#E08E1B',
    bgColor: '#FFF5DF',
    accentColor: '#A66206',
    stats: { speed: 3, wisdom: 3, guard: 4, comeback: 5 },
    customDiceName: '豐收麥穗骰',
    customDice: [
      { steps: 2, label: '2 步' },
      { steps: 3, label: '3 步' },
      { steps: 3, label: '3 步' },
      { steps: 4, label: '4 步' },
      { steps: 1, bonusDust: 4, label: '🌾 +4 星塵' },
      { steps: 2, bonusDust: 3, label: '🌾 +3 星塵' },
    ],
    skill: {
      name: '忠貞麥穗',
      type: 'combo_harvest',
      shortDesc: '答對額外掉落麥穗分，連擊不易中斷',
      detailDesc: '發動 10 秒豐收祝福，每次配對或答對都會額外收穫金色麥穗加分，失誤 1 次仍保住連擊！',
      isDisruption: false,
    },
    bookIds: ['rut'],
    chapterRef: '路得記 第 1–2 章',
    traits: ['對婆婆拿俄米展現忠貞之愛', '勤奮在伯利恆麥田撿拾麥穗', '親切謙和贏得全城稱讚'],
    storySpark: '路得記篇幅精簡只有 4 章，非常適合晚上全家人一起朗讀分享！',
  },
  {
    id: 'solomon',
    name: '所羅門',
    title: '智慧箴言之王',
    roleTag: '博學提示',
    testament: 'hebrew',
    color: '#C98A00',
    bgColor: '#FFF8DB',
    accentColor: '#8B5D00',
    stats: { speed: 2, wisdom: 5, guard: 4, comeback: 4 },
    customDiceName: '智慧明燈骰',
    customDice: [
      { steps: 2, label: '2 步' },
      { steps: 2, label: '2 步' },
      { steps: 4, label: '4 步' },
      { steps: 5, label: '5 步' },
      { steps: 5, label: '5 步' },
      { steps: 2, bonusDust: 4, label: '💡 +4 星塵' },
    ],
    skill: {
      name: '智慧明燈',
      type: 'wisdom_hint',
      shortDesc: '立即點亮經卷分類提示並附贈星光分',
      detailDesc: '點亮智慧明燈：直接顯示本題相關經卷提示與篩選線索，並立刻獲得穩定智慧加分。',
      isDisruption: false,
    },
    bookIds: ['1ki', 'pro'],
    chapterRef: '列王紀上 第 3 章',
    traits: ['向謙卑求得明辨是非的智慧', '寫下數千句實用的生活箴言', '督造宏偉莊嚴的耶路撒冷聖殿'],
    storySpark: '箴言裡藏著許多交友、理財與溝通的黃金法則，天天讀一節超實用！',
  },
  {
    id: 'paul',
    name: '保羅',
    title: '遠行書信使徒',
    roleTag: '極速衝刺',
    testament: 'greek',
    color: '#2F6BFF',
    bgColor: '#E9F0FF',
    accentColor: '#1B46B8',
    stats: { speed: 5, wisdom: 5, guard: 2, comeback: 3 },
    customDiceName: '遠行疾風骰',
    customDice: [
      { steps: 0, bonusDust: 2, label: '⛺ +2 星塵' },
      { steps: 2, label: '2 步' },
      { steps: 5, label: '5 步' },
      { steps: 6, label: '6 步' },
      { steps: 7, label: '7 步' },
      { steps: 8, label: '8 步!' },
    ],
    skill: {
      name: '飛鴿書信',
      type: 'scroll_peek',
      shortDesc: '自己衝刺加分，並寄古代捲軸給領先者',
      detailDesc: '自己獲得極速衝刺獎勵，同時寄出一張可愛的古代捲軸飄過領先對手畫面 2.5 秒（點一下即可滑走）！',
      isDisruption: true,
    },
    bookIds: ['act', 'rom', '1co'],
    chapterRef: '使徒行傳 第 13–28 章',
    traits: ['以織帳棚自食其力的熱心使徒', '展開多趟跨越地中海的傳道旅程', '撰寫 14 卷充滿鼓勵的聖經書信'],
    storySpark: '精讀本使徒行傳附有保羅三次遠行路線地圖，搭配書信讀起來更有畫面感！',
  },
  {
    id: 'peter',
    name: '彼得',
    title: '加利利漁夫使徒',
    roleTag: '爆發漁獲',
    testament: 'greek',
    color: '#0E8FA3',
    bgColor: '#E2F8FB',
    accentColor: '#095F6D',
    stats: { speed: 4, wisdom: 3, guard: 3, comeback: 5 },
    customDiceName: '豐收漁網骰',
    customDice: [
      { steps: 1, label: '1 步' },
      { steps: 2, label: '2 步' },
      { steps: 4, label: '4 步' },
      { steps: 5, label: '5 步' },
      { steps: 6, label: '6 步' },
      { steps: 1, bonusDust: 5, label: '🐟 +5 星塵' },
    ],
    skill: {
      name: '滿載漁網',
      type: 'net_frenzy',
      shortDesc: '8 秒內每次配對／答對多撈額外加分魚',
      detailDesc: '拋出滿載漁網！8 秒內每次成功配對、分類或答題都會額外撈起閃亮小魚狂飆積分。',
      isDisruption: false,
    },
    bookIds: ['mat', 'act', '1pe'],
    chapterRef: '路加福音 第 5 章',
    traits: ['性格直爽熱情的加利利湖漁夫', '虛心改過後在五旬節勇敢作見證', '寫信安慰信徒把憂慮交託給上帝'],
    storySpark: '彼得前書第 5 章提醒我們「要把一切憂慮卸給上帝」，既溫暖又真實！',
  },
  {
    id: 'jonah',
    name: '約拿',
    title: '大魚奇遇先知',
    roleTag: '趣味翻盤',
    testament: 'hebrew',
    color: '#3E7CB1',
    bgColor: '#E8F2FC',
    accentColor: '#22507A',
    stats: { speed: 5, wisdom: 2, guard: 3, comeback: 5 },
    customDiceName: '海浪奇遇骰',
    customDice: [
      { steps: 0, bonusDust: 3, label: '🐋 +3 星塵' },
      { steps: 1, label: '1 步' },
      { steps: 5, label: '5 步' },
      { steps: 6, label: '6 步' },
      { steps: 7, label: '7 步' },
      { steps: 8, label: '8 步!' },
    ],
    skill: {
      name: '海霧大泡泡',
      type: 'bubble_shuffle',
      shortDesc: '吐出海霧泡泡讓領先者卡片重新洗牌',
      detailDesc: '噴出柔和夢幻的海浪大泡泡！讓領先對手盤面卡片輕柔洗牌 1 次，替自己製造翻盤笑料！',
      isDisruption: true,
    },
    bookIds: ['jon'],
    chapterRef: '約拿書 第 1–4 章',
    traits: ['乘船出海經歷難忘的大魚奇遇', '向尼尼微全城傳遞警訊見證悔改', '從一棵葫蘆樹學會體會上帝慈悲'],
    storySpark: '約拿書只有短短 48 節經文，充滿戲劇張力與溫柔的同理心功課！',
  },
];

export const CHARACTERS_BY_ID: Record<CharacterId, BibleCharacter> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c]),
) as Record<CharacterId, BibleCharacter>;

export const CHARACTER_IDS: CharacterId[] = CHARACTERS.map((c) => c.id);
