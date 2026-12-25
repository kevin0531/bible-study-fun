import { lazy } from 'react';
import type { MiniGameId } from '../../shared/protocol';
import type { MiniGameDefinition, UpcomingMiniGameIdea } from './types';

// 動態分包載入（Code-Splitting）：首頁免預載 13 款遊戲與題庫，點開任一款再按需秒載！
const TraitLinkMatchGame = lazy(() =>
  import('./traitLinkMatch/TraitLinkMatchGame').then((m) => ({ default: m.TraitLinkMatchGame })),
);
const BibleMemoryFlipGame = lazy(() =>
  import('./bibleMemoryFlip/BibleMemoryFlipGame').then((m) => ({ default: m.BibleMemoryFlipGame })),
);
const ArkBuildersGame = lazy(() =>
  import('./arkBuilders/ArkBuildersGame').then((m) => ({ default: m.ArkBuildersGame })),
);
const BibleJigsawGame = lazy(() =>
  import('./bibleJigsaw/BibleJigsawGame').then((m) => ({ default: m.BibleJigsawGame })),
);
const BibleMapPinGame = lazy(() =>
  import('./bibleMapPin/BibleMapPinGame').then((m) => ({ default: m.BibleMapPinGame })),
);
const GalileeFishingGame = lazy(() =>
  import('./galileeFishing/GalileeFishingGame').then((m) => ({ default: m.GalileeFishingGame })),
);
const BibleTreasureHuntGame = lazy(() =>
  import('./bibleTreasureHunt/BibleTreasureHuntGame').then((m) => ({
    default: m.BibleTreasureHuntGame,
  })),
);
const LoavesFishesRelayGame = lazy(() =>
  import('./loavesFishesRelay/LoavesFishesRelayGame').then((m) => ({
    default: m.LoavesFishesRelayGame,
  })),
);
const DoveVerseBuilderGame = lazy(() =>
  import('./doveVerseBuilder/DoveVerseBuilderGame').then((m) => ({
    default: m.DoveVerseBuilderGame,
  })),
);
const BibleFamilyLinksGame = lazy(() =>
  import('./bibleFamilyLinks/BibleFamilyLinksGame').then((m) => ({
    default: m.BibleFamilyLinksGame,
  })),
);
const ClueKartRallyGame = lazy(() =>
  import('./clueKartRally/ClueKartRallyGame').then((m) => ({ default: m.ClueKartRallyGame })),
);
const ScrollRushSorterGame = lazy(() =>
  import('./scrollRushSorter/ScrollRushSorterGame').then((m) => ({
    default: m.ScrollRushSorterGame,
  })),
);
const TimelineExpressGame = lazy(() =>
  import('./timelineExpress/TimelineExpressGame').then((m) => ({
    default: m.TimelineExpressGame,
  })),
);

/**
 * 可擴充小遊戲插件註冊表（共 13 款老少咸宜、100% 零血腥聖經互動小遊戲）
 */
export const MINI_GAME_REGISTRY: MiniGameDefinition[] = [
  {
    id: 'trait-link-match',
    title: '人物特徵連連看',
    shortTitle: '特徵連連看',
    category: 'memory',
    subtitle: '把聖經人物、經典特色與精讀本卷目快速連起來！',
    icon: '🔗',
    badge: '人氣主打',
    durationSec: 45,
    bibleFocus: '24 組人物與經卷配對',
    accentColor: '#1E9E6B',
    howToPlay: '點選左側人物與右側特徵就能配對消去，第 3 波起加入「精讀本卷目」加倍挑戰！',
    Component: TraitLinkMatchGame,
  },
  {
    id: 'bible-memory-flip',
    title: '聖經記憶翻翻樂',
    shortTitle: '記憶翻翻樂',
    category: 'memory',
    subtitle: '先看 1.8 秒記住位置，翻牌配對聖經人物與經典故事！',
    icon: '🃏',
    badge: '老少咸宜',
    durationSec: 55,
    bibleFocus: '12 張翻牌記憶配對與精讀本小彩蛋',
    accentColor: '#7C4DFF',
    howToPlay: '開局先亮牌 1.8 秒，蓋牌後翻開兩張卡片，把聖經人物與對應故事配成一對就能得分！',
    Component: BibleMemoryFlipGame,
  },
  {
    id: 'ark-builders',
    title: '同心建方舟',
    shortTitle: '同心建方舟',
    category: 'coop',
    subtitle: '依創世記藍圖選材施工，再迎接成對可愛動物登上方舟！',
    icon: '⛵',
    badge: '人氣協力',
    durationSec: 50,
    bibleFocus: '創世記 6～9 章方舟建造與彩虹之約',
    accentColor: '#C86D2D',
    howToPlay: '依序答對上帝給挪亞的建造藍圖，並點選兩隻相同動物送牠們成對登船，集齊 8 個階段就能點亮彩虹完工！',
    Component: ArkBuildersGame,
  },
  {
    id: 'bible-jigsaw-5x5',
    title: '聖經人物 5×5 拼圖賽',
    shortTitle: '5×5 拼圖賽',
    category: 'memory',
    subtitle: '隨機抽出聖經人物繪本大圖，點兩塊對調歸位鎖定比速度！',
    icon: '🧩',
    badge: '人氣拼圖',
    durationSec: 90,
    bibleFocus: '6 幅聖經人物故事大圖＋台灣手語延伸連結',
    accentColor: '#0E9AA7',
    howToPlay: '點選任意兩塊拼圖直接交換位置，拼到正確格子會自動發光鎖定！最先拼出全部 25 塊就能獲得速度加碼獎！',
    Component: BibleJigsawGame,
  },
  {
    id: 'bible-map-pin',
    title: '聖經地圖指指看',
    shortTitle: '地圖指指看',
    category: 'bible',
    subtitle: '在地中海與聖經古地插畫地圖上，依線索點出紅海、伯利恆與加利利海！',
    icon: '🗺️',
    badge: '探索地理',
    durationSec: 50,
    bibleFocus: '12 個經典聖經古地與傳道航線',
    accentColor: '#2E8B57',
    howToPlay: '閱讀每一站的聖經故事線索，在地中海古地圖上直接點選對應地標旗標，串起 6 站探索航線！',
    Component: BibleMapPinGame,
  },
  {
    id: 'galilee-fishing',
    title: '加利利湖釣魚趣',
    shortTitle: '加利利釣魚',
    category: 'action',
    subtitle: '看準湖面游過的目標快手拉起，避開水草收滿漁網！',
    icon: '🎣',
    badge: '反應快手',
    durationSec: 45,
    bibleFocus: '路加福音 5 章・加利利湖滿載漁網',
    accentColor: '#1B8AC2',
    howToPlay: '依照任務指示，點擊湖面 3 條水道中游過的指定聖經寶物或魚群，避開干擾物累積高連擊！',
    Component: GalileeFishingGame,
  },
  {
    id: 'bible-treasure-hunt',
    title: '聖經寶物尋寶趣',
    shortTitle: '寶物尋寶趣',
    category: 'memory',
    subtitle: '從 3×3 古代文物桌中，快手找出指定聖經人物的 3 件隨身寶物！',
    icon: '🏺',
    badge: '眼力尋寶',
    durationSec: 45,
    bibleFocus: '9 位聖經人物 27 件經典隨身文物',
    accentColor: '#C47D1A',
    howToPlay: '看上方聖經人物與簡介，從下方 9 件古代文物中點出屬於他的 3 件代表寶物，連續過關拿速度加碼！',
    Component: BibleTreasureHuntGame,
  },
  {
    id: 'loaves-fishes-relay',
    title: '五餅二魚分享接力',
    shortTitle: '五餅二魚',
    category: 'coop',
    subtitle: '手速接力分送大麥餅與烤小魚給草地上的群眾，裝滿 12 個籃子！',
    icon: '🧺',
    badge: '同心接力',
    durationSec: 40,
    bibleFocus: '馬太福音 14 章・五餅二魚分享奇蹟',
    accentColor: '#2BB673',
    howToPlay: '看排在最前面的夥伴想要大麥餅、烤小魚還是套餐，按下對應按鈕快速分送，全員同心裝滿 12 籃！',
    Component: LoavesFishesRelayGame,
  },
  {
    id: 'dove-verse-builder',
    title: '飛鴿傳書拼金句',
    shortTitle: '飛鴿拼金句',
    category: 'bible',
    subtitle: '把打散的《詩篇》與《箴言》鼓勵金句字卡依序拼好，派出白鴿送出！',
    icon: '🕊️',
    badge: '鼓勵金句',
    durationSec: 55,
    bibleFocus: '8 則精選聖經鼓勵金句與經文出處',
    accentColor: '#5C6BC0',
    howToPlay: '依正確語順點選下方 4 張字卡拼回完整聖經鼓勵金句，完成就會派出白鴿起飛傳遞祝福！',
    Component: DoveVerseBuilderGame,
  },
  {
    id: 'bible-family-links',
    title: '聖經親友關係網',
    shortTitle: '親友關係網',
    category: 'coop',
    subtitle: '配對拿俄米與路得、大衛與約拿單等 12 組溫馨聖經親友與摯友！',
    icon: '🌳',
    badge: '溫馨關係',
    durationSec: 45,
    bibleFocus: '12 組聖經家庭、手足與摯友故事',
    accentColor: '#3B8F56',
    howToPlay: '看左邊聖經人物與關係提示，從 4 個選項選出正確的家人或摯友，點亮 8 片家族樹綠葉！',
    Component: BibleFamilyLinksGame,
  },
  {
    id: 'clue-kart-rally',
    title: '剝洋蔥線索競速',
    shortTitle: '線索競速',
    category: 'action',
    subtitle: '線索一層層揭曉，越早猜中聖經人物就衝越前面！',
    icon: '🏁',
    badge: '搶答競速',
    durationSec: 55,
    bibleFocus: '14 位人物 3 層漸進線索',
    accentColor: '#E85D4A',
    howToPlay: '每 3.6 秒多給 1 條線索，越早猜中分數越高！猜錯只會小打滑一下，放心搶答。',
    Component: ClueKartRallyGame,
  },
  {
    id: 'scroll-rush-sorter',
    title: '66 卷經書快分類',
    shortTitle: '66 卷快分類',
    category: 'action',
    subtitle: '左右一滑，快速分辨希伯來語經卷與希臘語經卷！',
    icon: '📜',
    badge: '35 秒快手',
    durationSec: 35,
    bibleFocus: '精讀本聖經完整 66 卷',
    accentColor: '#1D9BF0',
    howToPlay: '看書卷名稱與提示，往左滑分進希伯來語經卷（39 卷），往右滑分進希臘語經卷（27 卷）！',
    Component: ScrollRushSorterGame,
  },
  {
    id: 'timeline-express',
    title: '聖經故事排排站',
    shortTitle: '故事排排站',
    category: 'bible',
    subtitle: '從挪亞方舟到啟示錄，把經典事件依年代排成時間軸！',
    icon: '⏳',
    badge: '歷史年代',
    durationSec: 45,
    bibleFocus: '16 個聖經歷史大事件',
    accentColor: '#E08E1B',
    howToPlay: '依發生先後，從「最早 (1)」到「最晚 (4)」依序點選卡片並鎖定順序！',
    Component: TimelineExpressGame,
  },
];

export const MINI_GAMES_BY_ID: Record<MiniGameId, MiniGameDefinition> = Object.fromEntries(
  MINI_GAME_REGISTRY.map((g) => [g.id, g]),
) as Record<MiniGameId, MiniGameDefinition>;

export const UPCOMING_MINI_GAMES: UpcomingMiniGameIdea[] = [
  {
    id: 'lost-sheep-maze',
    title: '尋回迷路小羊',
    icon: '🐑',
    tagline: '滑動走過溫馨小迷宮，幫好牧人帶迷路小羊安全回羊圈',
  },
  {
    id: 'manna-catcher',
    title: '拾取嗎哪接接樂',
    icon: '🌾',
    tagline: '左右移動籃子接住清晨天降嗎哪，第六天還有雙倍加分',
  },
  {
    id: 'solomon-scale-balance',
    title: '所羅門智慧天平',
    icon: '⚖️',
    tagline: '放入愛心、謙卑與誠實砝碼，讓智慧天平達成完美平衡',
  },
  {
    id: 'bible-spot-diff',
    title: '聖經故事找不同',
    icon: '🔍',
    tagline: '比對兩張溫馨聖經插畫，眼明手快找出 5 處細微差異',
  },
  {
    id: 'nehemiah-wall-builder',
    title: '同心重修城牆',
    icon: '🧱',
    tagline: '抓準節奏疊放城牆石塊，與夥伴同心修好耶路撒冷城牆',
  },
  {
    id: 'sower-garden-grow',
    title: '撒種好土花園',
    icon: '🌱',
    tagline: '在 3×3 農地播種澆水除荊棘，收成 30、60、100 倍麥穗',
  },
];
