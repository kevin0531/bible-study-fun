export type BoardTileKind =
  | 'start'    // 伊甸起點（經過獎勵 +3 星塵）
  | 'grace'    // 恩典藍格（+3 星塵）
  | 'surprise' // 經卷驚喜格（抽事件／快問快答）
  | 'blessing' // 忠僕祝福格（往前跳躍 2 格或護盾）
  | 'harmony'; // 全體同樂格（全員 +2 星塵）

export interface BoardTile {
  index: number;
  name: string;
  landmark: string;
  kind: BoardTileKind;
  icon: string;
  /** 響應式 SVG 座標 (0..1000 x 0..640) */
  x: number;
  y: number;
}

export const BOARD_TILE_COUNT = 24;
export const STAR_COST_DUST = 10;

/**
 * 24 格「聖光旅途」環形棋盤座標（均勻順時針分佈，避免棋子與標籤重疊）
 * 頂部 8 格 (0..7)、右側 4 格 (8..11)、底部 8 格 (12..19)、左側 4 格 (20..23)
 */
export const BOARD_TILES: BoardTile[] = [
  // Top row (left -> right, 8 tiles evenly spaced from x=95 to x=905)
  { index: 0, name: '伊甸起點', landmark: '起點祝福', kind: 'start', icon: '🌿', x: 95, y: 92 },
  { index: 1, name: '亞拉臘山', landmark: '方舟港灣', kind: 'grace', icon: '⛵', x: 211, y: 84 },
  { index: 2, name: '吾珥星野', landmark: '仰望繁星', kind: 'surprise', icon: '❓', x: 327, y: 80 },
  { index: 3, name: '米甸牧場', landmark: '溫馨羊群', kind: 'grace', icon: '🐑', x: 443, y: 78 },
  { index: 4, name: '紅海浪岸', landmark: '分開浪花', kind: 'blessing', icon: '🌊', x: 557, y: 78 },
  { index: 5, name: '西奈高地', landmark: '十誡石板', kind: 'grace', icon: '📜', x: 673, y: 80 },
  { index: 6, name: '約旦河畔', landmark: '信心渡河', kind: 'surprise', icon: '❓', x: 789, y: 84 },
  { index: 7, name: '耶利哥道', landmark: '吹角歡呼', kind: 'grace', icon: '🎺', x: 905, y: 92 },

  // Right column (top -> bottom, 4 tiles evenly spaced from y=184 to y=456)
  { index: 8, name: '棕樹山丘', landmark: '底波拉樹', kind: 'harmony', icon: '🌴', x: 916, y: 184 },
  { index: 9, name: '伯利恆田', landmark: '拾穗麥田', kind: 'grace', icon: '🌾', x: 922, y: 274 },
  { index: 10, name: '示羅聖幕', landmark: '傾聽呼喚', kind: 'surprise', icon: '❓', x: 922, y: 366 },
  { index: 11, name: '琴聲山谷', landmark: '詩篇豎琴', kind: 'blessing', icon: '🎵', x: 916, y: 456 },

  // Bottom row (right -> left, 8 tiles evenly spaced from x=905 to x=95)
  { index: 12, name: '耶路撒冷', landmark: '智慧聖殿', kind: 'harmony', icon: '🏛️', x: 905, y: 548 },
  { index: 13, name: '迦密山頂', landmark: '信心見證', kind: 'grace', icon: '🔥', x: 789, y: 556 },
  { index: 14, name: '尼尼微城', landmark: '大魚港岸', kind: 'surprise', icon: '❓', x: 673, y: 560 },
  { index: 15, name: '巴比倫園', landmark: '獅子坑畔', kind: 'grace', icon: '🦁', x: 557, y: 562 },
  { index: 16, name: '書珊王宮', landmark: '黃金時刻', kind: 'blessing', icon: '👑', x: 443, y: 562 },
  { index: 17, name: '城牆工坊', landmark: '同心修建', kind: 'grace', icon: '🧱', x: 327, y: 560 },
  { index: 18, name: '拿撒勒家', landmark: '謙卑喜訊', kind: 'surprise', icon: '❓', x: 211, y: 556 },
  { index: 19, name: '加利利湖', landmark: '滿載漁網', kind: 'grace', icon: '🐟', x: 95, y: 548 },

  // Left column (bottom -> top, 4 tiles evenly spaced from y=456 to y=184)
  { index: 20, name: '橄欖山坡', landmark: '和平比喻', kind: 'harmony', icon: '🕊️', x: 84, y: 456 },
  { index: 21, name: '安提阿港', landmark: '書信啟航', kind: 'grace', icon: '✉️', x: 78, y: 366 },
  { index: 22, name: '路司得鎮', landmark: '年輕榜樣', kind: 'surprise', icon: '❓', x: 78, y: 274 },
  { index: 23, name: '拔摩海島', landmark: '新天盼望', kind: 'blessing', icon: '🌅', x: 84, y: 184 },
];

export const STAR_CANDIDATE_TILES = [4, 6, 9, 12, 15, 16, 19, 21];
