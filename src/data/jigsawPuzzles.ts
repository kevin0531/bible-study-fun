import type { CharacterId } from './characters.ts';

export const JW_TSL_URL = 'https://www.jw.org/tss/';

export interface BibleJigsawPuzzle {
  id: string;
  title: string;
  characterName: string;
  characterId: CharacterId;
  bookId: string;
  chapterRef: string;
  storySummary: string;
  imageUrl: string;
}

/**
 * 6 幅原創繪本風 600×600 聖經人物場景拼圖（零血腥、零版權風險、手機秒開），
 * 拼完可點擊前往 JW.ORG 台灣手語（https://www.jw.org/tss/）延伸閱讀！
 */
export const JIGSAW_PUZZLES: BibleJigsawPuzzle[] = [
  {
    id: 'moses-red-sea',
    title: '摩西分開紅海',
    characterName: '摩西',
    characterId: 'moses',
    bookId: 'exo',
    chapterRef: '出埃及記 14 章',
    storySummary: '摩西高舉牧杖憑信心仰望上帝，紅海分開成為穩固道路！',
    imageUrl: './puzzles/moses-red-sea.svg',
  },
  {
    id: 'noah-ark-rainbow',
    title: '挪亞方舟與彩虹之約',
    characterName: '挪亞',
    characterId: 'noah',
    bookId: 'gen',
    chapterRef: '創世記 6～9 章',
    storySummary: '挪亞一家 8 口與成對動物平安出舟，七色彩虹高掛天際！',
    imageUrl: './puzzles/noah-ark-rainbow.svg',
  },
  {
    id: 'daniel-peaceful-lions',
    title: '但以理平安禱告',
    characterName: '但以理',
    characterId: 'daniel',
    bookId: 'dan',
    chapterRef: '但以理書 6 章',
    storySummary: '但以理天天堅定禱告，在天使守護下平平安安度過夜晚！',
    imageUrl: './puzzles/daniel-peaceful-lions.svg',
  },
  {
    id: 'david-shepherd-harp',
    title: '大衛牧羊彈豎琴',
    characterName: '大衛',
    characterId: 'david',
    bookId: 'psa',
    chapterRef: '詩篇 23 篇',
    storySummary: '年輕牧羊人大衛在伯利恆青草溪畔彈奏柔和豎琴讚美上帝！',
    imageUrl: './puzzles/david-shepherd-harp.svg',
  },
  {
    id: 'esther-royal-courage',
    title: '以斯帖王宮勇氣',
    characterName: '以斯帖',
    characterId: 'esther',
    bookId: 'est',
    chapterRef: '以斯帖記 5 章',
    storySummary: '以斯帖憑著智慧、溫柔與勇氣在關鍵時刻挺身保護同胞！',
    imageUrl: './puzzles/esther-royal-courage.svg',
  },
  {
    id: 'ruth-wheat-harvest',
    title: '路得伯利恆拾麥穗',
    characterName: '路得',
    characterId: 'ruth',
    bookId: 'rut',
    chapterRef: '路得記 2 章',
    storySummary: '忠貞勤奮的路得在金色麥田中拾取麥穗，展現真誠的愛！',
    imageUrl: './puzzles/ruth-wheat-harvest.svg',
  },
];
