import type { MiniGameId } from '../../shared/protocol';
import { BibleGuessWhoGame } from './bibleGuessWho/BibleGuessWhoGame';
import { ClueKartRallyGame } from './clueKartRally/ClueKartRallyGame';
import { ScrollRushSorterGame } from './scrollRushSorter/ScrollRushSorterGame';
import { TimelineExpressGame } from './timelineExpress/TimelineExpressGame';
import { TraitLinkMatchGame } from './traitLinkMatch/TraitLinkMatchGame';
import type { MiniGameDefinition, UpcomingMiniGameIdea } from './types';

/**
 * 可擴充小遊戲插件註冊表（Super Mario Party 風格架構）
 * 未來新增第 6、第 10、第 20 款小遊戲時，只需實作元件並在此註冊 1 筆即可自動接軌！
 */
export const MINI_GAME_REGISTRY: MiniGameDefinition[] = [
  {
    id: 'trait-link-match',
    title: '人物特徵極速連連看',
    shortTitle: '極速連連看',
    subtitle: '把聖經人物、經典物件與精讀本卷目閃電連線配對！',
    icon: '🔗',
    badge: '招牌主打',
    durationSec: 45,
    bibleFocus: '24 組人物特徵與對應經卷',
    accentColor: '#1E9E6B',
    howToPlay: '點選左側聖經人物與右側特徵卡連線消去；第 3 波起加入「精讀本卷目」加倍挑戰！',
    Component: TraitLinkMatchGame,
  },
  {
    id: 'bible-guess-who',
    title: '聖經版「猜猜我是誰？」',
    shortTitle: '猜猜我是誰',
    subtitle: '透過特徵提問啪啪翻蓋排除人物卡，推理找出神秘主角！',
    icon: '🕵️',
    badge: '考查班最愛',
    durationSec: 60,
    bibleFocus: '12 位人物背景與 7 大特徵維度',
    accentColor: '#7C4DFF',
    howToPlay: '點擊下方特徵問題（如：是否為女性、是否航海），系統自動翻蓋不符合者，點選頭像鎖定答案！',
    Component: BibleGuessWhoGame,
  },
  {
    id: 'clue-kart-rally',
    title: '剝洋蔥人物賽道競速',
    shortTitle: '人物賽道競速',
    subtitle: '像瑪利歐賽車比快！越早從漸進線索猜中人物衝越遠！',
    icon: '🏁',
    badge: '瑪利歐賽道',
    durationSec: 55,
    bibleFocus: '14 位聖經人物 3 階段深度線索',
    accentColor: '#E85D4A',
    howToPlay: '每 3.6 秒揭露一條新線索，越早答對衝越多格！答錯只會踩到香蕉皮打滑 1.4 秒，零扣血。',
    Component: ClueKartRallyGame,
  },
  {
    id: 'scroll-rush-sorter',
    title: '精讀本 66 卷急流分類',
    shortTitle: '66 卷急流分類',
    subtitle: '左右快滑卡片！火速辨識希伯來語經卷與希臘語經卷！',
    icon: '📜',
    badge: '35 秒極速',
    durationSec: 35,
    bibleFocus: '《精讀本聖經》完整 66 卷書目',
    accentColor: '#1D9BF0',
    howToPlay: '閱讀書卷名稱與 1 句簡介，往左滑進希伯來語經卷（39 卷），往右滑進希臘語經卷（27 卷）！',
    Component: ScrollRushSorterGame,
  },
  {
    id: 'timeline-express',
    title: '聖經故事時光排排站',
    shortTitle: '時光排排站',
    subtitle: '從挪亞方舟到啟示錄，將經典聖經事件依年代排成時間軸！',
    icon: '⏳',
    badge: '歷史脈絡',
    durationSec: 45,
    bibleFocus: '16 個橫跨整本聖經的歷史座標',
    accentColor: '#E08E1B',
    howToPlay: '依發生時間由「最早 (1)」到「最晚 (4)」依序點擊事件卡並鎖定答案，秒懂聖經大時代！',
    Component: TimelineExpressGame,
  },
];

export const MINI_GAMES_BY_ID: Record<MiniGameId, MiniGameDefinition> = Object.fromEntries(
  MINI_GAME_REGISTRY.map((g) => [g.id, g]),
) as Record<MiniGameId, MiniGameDefinition>;

export const UPCOMING_MINI_GAMES: UpcomingMiniGameIdea[] = [
  { id: 'coop-ark', title: '同心協力建方舟（合作）', icon: '⛵', tagline: '全員協力答題收集木材與動物徽章' },
  { id: 'forehead-party', title: '考查班頭頂比手畫腳', icon: '🎭', tagline: '舉起手機面對親友，輪流描述聖經詞卡' },
  { id: 'bible-map-pin', title: '聖經古地圖指指看', icon: '🗺️', tagline: '在地中海插畫地圖點出紅海、伯利恆與加利利湖' },
];
