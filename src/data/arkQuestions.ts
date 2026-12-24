export interface ArkBlueprintOption {
  icon: string;
  label: string;
}

export interface ArkBlueprintQuestion {
  id: string;
  stageTag: string;
  prompt: string;
  options: [ArkBlueprintOption, ArkBlueprintOption, ArkBlueprintOption, ArkBlueprintOption];
  correctIndex: 0 | 1 | 2 | 3;
  studyRef: string;
  studyNote: string;
  bookId: string;
}

export interface ArkBlueprintStagePool {
  stepNumber: number; // 對應建造步驟（1, 2, 4, 5, 7, 8）
  partTitle: string;
  questions: ArkBlueprintQuestion[];
}

export interface ArkAnimal {
  id: string;
  icon: string;
  name: string;
}

/**
 * 《同心建方舟》藍圖施工題庫（完全依據 JW.ORG《精讀本聖經》創世記 6–9 章，零血腥、老少咸宜）
 */
export const ARK_BLUEPRINT_STAGE_POOLS: ArkBlueprintStagePool[] = [
  {
    stepNumber: 1,
    partTitle: '鋪設船底龍骨',
    questions: [
      {
        id: 'ark-wood-1',
        stageTag: '藍圖第 1 步・選主木材',
        prompt: '創世記 6:14 中，上帝吩咐挪亞要用哪種木材建造方舟？',
        options: [
          { icon: '🪵', label: '高脂樹木' },
          { icon: '🎍', label: '青翠竹子' },
          { icon: '🌴', label: '沙漠棕櫚葉' },
          { icon: '🧱', label: '泥磚石塊' },
        ],
        correctIndex: 0,
        studyRef: '創世記 6:14',
        studyNote: '「你要用高脂樹木造一隻方舟。」富含樹脂的木材特別堅固耐水！',
        bookId: 'gen',
      },
      {
        id: 'ark-wood-2',
        stageTag: '藍圖第 1 步・選材秘密',
        prompt: '上帝指示使用富含樹脂的「高脂樹木」造方舟，主要是因為它有什麼優點？',
        options: [
          { icon: '🎈', label: '輕到能飛上天' },
          { icon: '🛡️', label: '耐水浸泡又不易腐爛' },
          { icon: '🍬', label: '散發甜甜的糖果味' },
          { icon: '❄️', label: '能自動結冰降溫' },
        ],
        correctIndex: 1,
        studyRef: '創世記 6:14',
        studyNote: '高脂樹木富含天然樹脂，防水又不易腐爛，最適合建造長遠航行的方舟。',
        bookId: 'gen',
      },
    ],
  },
  {
    stepNumber: 2,
    partTitle: '內外防水密封',
    questions: [
      {
        id: 'ark-tar-1',
        stageTag: '藍圖第 2 步・防水塗層',
        prompt: '創世記 6:14 中，方舟的裡面和外面都要塗上什麼材料來防水？',
        options: [
          { icon: '🍯', label: '天然蜂蜜' },
          { icon: '🪣', label: '焦油' },
          { icon: '🥛', label: '山羊鮮奶' },
          { icon: '🧂', label: '細白海鹽' },
        ],
        correctIndex: 1,
        studyRef: '創世記 6:14',
        studyNote: '「方舟內外要塗上焦油。」厚實的焦油把木板縫隙緊緊封住，滴水不漏！',
        bookId: 'gen',
      },
      {
        id: 'ark-tar-2',
        stageTag: '藍圖第 2 步・密封工法',
        prompt: '依照上帝給挪亞的藍圖，焦油應該塗在方舟的哪個部位？',
        options: [
          { icon: '🚤', label: '只塗在船頭裝飾' },
          { icon: '🪟', label: '只塗在窗戶玻璃上' },
          { icon: '✨', label: '方舟裡面和外面都要塗' },
          { icon: '🚩', label: '只塗在旗桿頂端' },
        ],
        correctIndex: 2,
        studyRef: '創世記 6:14',
        studyNote: '方舟內外雙面都塗上焦油，提供雙重防水保護！',
        bookId: 'gen',
      },
    ],
  },
  {
    stepNumber: 4,
    partTitle: '架起三層甲板',
    questions: [
      {
        id: 'ark-deck-1',
        stageTag: '藍圖第 4 步・船艙層數',
        prompt: '創世記 6:16 記載，方舟內部一共要建造成幾層甲板？',
        options: [
          { icon: '1️⃣', label: '單層平底船' },
          { icon: '🏗️', label: '三層（底層、二層、三層）' },
          { icon: '🏢', label: '十層摩天大樓' },
          { icon: '⛺', label: '沒有甲板的帳篷船' },
        ],
        correctIndex: 1,
        studyRef: '創世記 6:16',
        studyNote: '「方舟要有底層、第二層、第三層。」三層結構大幅增加了承載空間與穩固度！',
        bookId: 'gen',
      },
      {
        id: 'ark-deck-2',
        stageTag: '藍圖第 4 步・船艙格局',
        prompt: '創世記 6:14 提到，方舟裡面要隔出許多什麼空間來安置家人與動物？',
        options: [
          { icon: '🚪', label: '許多房間（隔間）' },
          { icon: '🏊', label: '露天大泳池' },
          { icon: '🎠', label: '旋轉木馬廣場' },
          { icon: '⛷️', label: '室內滑雪道' },
        ],
        correctIndex: 0,
        studyRef: '創世記 6:14',
        studyNote: '「方舟裡要有房間。」整齊的隔間既加固船體，又讓各類動物都能安穩居住！',
        bookId: 'gen',
      },
    ],
  },
  {
    stepNumber: 5,
    partTitle: '打造透光窗與側門',
    questions: [
      {
        id: 'ark-size-1',
        stageTag: '藍圖第 5 步・黃金比例尺寸',
        prompt: '創世記 6:15 記載，方舟的長、寬、高各是多少肘尺？',
        options: [
          { icon: '📏', label: '長 300・寬 50・高 30 肘尺' },
          { icon: '📐', label: '長 30・寬 30・高 30 肘尺' },
          { icon: '🧭', label: '長 100・寬 100・高 10 肘尺' },
          { icon: '🛶', label: '長 12・寬 4・高 2 肘尺' },
        ],
        correctIndex: 0,
        studyRef: '創世記 6:15',
        studyNote: '長 300、寬 50、高 30 肘尺（長寬比 6:1），是現代造船學也稱讚的超穩固比例！',
        bookId: 'gen',
      },
      {
        id: 'ark-size-2',
        stageTag: '藍圖第 5 步・門窗設計',
        prompt: '創世記 6:16 記載，方舟的入口大門應該開在什麼位置？',
        options: [
          { icon: '⬇️', label: '開在船底水線下' },
          { icon: '🚪', label: '開在方舟的一側' },
          { icon: '🔝', label: '只開在屋頂煙囪口' },
          { icon: '🔒', label: '完全不開門' },
        ],
        correctIndex: 1,
        studyRef: '創世記 6:16',
        studyNote: '方舟的門開在一側方便家人與動物進入，上方還留有高 1 肘尺的透光窗戶！',
        bookId: 'gen',
      },
    ],
  },
  {
    stepNumber: 7,
    partTitle: '挪亞一家同心登船',
    questions: [
      {
        id: 'ark-family-1',
        stageTag: '藍圖第 7 步・全家登船',
        prompt: '創世記 7:13 與彼得後書 2:5 記載，連同挪亞在內共有幾位家人進了方舟？',
        options: [
          { icon: '✌️', label: '只有 2 人' },
          { icon: '👨‍👩‍👦‍👦', label: '一家共 8 人' },
          { icon: '🏘️', label: '整座城市 800 人' },
          { icon: '👤', label: '只有挪亞 1 人' },
        ],
        correctIndex: 1,
        studyRef: '創世記 7:13',
        studyNote: '挪亞夫妻、三個兒子和三個兒媳一共 8 人齊心合力、平安進入方舟！',
        bookId: 'gen',
      },
      {
        id: 'ark-family-2',
        stageTag: '藍圖第 7 步・同心團隊',
        prompt: '創世記 6:10 記載，與挪亞並肩同心建造方舟的三個兒子叫什麼名字？',
        options: [
          { icon: '🤝', label: '閃、含、雅弗' },
          { icon: '🎸', label: '亞伯拉罕、以撒、雅各' },
          { icon: '⛵', label: '彼得、雅各、約翰' },
          { icon: '📜', label: '沙得拉、米煞、亞伯尼哥' },
        ],
        correctIndex: 0,
        studyRef: '創世記 6:10',
        studyNote: '閃、含、雅弗和父母及妻子全家同心協作，數十年如一日完成方舟工程！',
        bookId: 'gen',
      },
    ],
  },
  {
    stepNumber: 8,
    partTitle: '平安靠岸・彩虹之約',
    questions: [
      {
        id: 'ark-finale-1',
        stageTag: '藍圖最終步・希望信使',
        prompt: '創世記 8:11 記載，哪種鳥傍晚飛回方舟時，嘴裡銜著一片剛摘下的橄欖葉？',
        options: [
          { icon: '🕊️', label: '鴿子' },
          { icon: '🐧', label: '企鵝' },
          { icon: '🦚', label: '孔雀' },
          { icon: '🦉', label: '貓頭鷹' },
        ],
        correctIndex: 0,
        studyRef: '創世記 8:11',
        studyNote: '鴿子銜回一片剛摘下的橄欖葉，讓挪亞一家欣喜地知道大地上的水已經退了！',
        bookId: 'gen',
      },
      {
        id: 'ark-finale-2',
        stageTag: '藍圖最終步・停靠高山',
        prompt: '創世記 8:4 記載，大水漸退後，方舟最後安穩停在哪座山脈上？',
        options: [
          { icon: '🏔️', label: '西奈山' },
          { icon: '⛰️', label: '亞拉臘山脈' },
          { icon: '🌿', label: '橄欖山' },
          { icon: '🏜️', label: '迦密山' },
        ],
        correctIndex: 1,
        studyRef: '創世記 8:4',
        studyNote: '七月十七日，方舟安穩停在亞拉臘山脈上，準備迎接重獲新生的大地！',
        bookId: 'gen',
      },
      {
        id: 'ark-finale-3',
        stageTag: '藍圖最終步・永恆記號',
        prompt: '創世記 9:13 記載，離開方舟後上帝在雲彩中放了什麼作為立約的記號？',
        options: [
          { icon: '🌈', label: '彩虹' },
          { icon: '☄️', label: '流星雨' },
          { icon: '🌙', label: '藍色滿月' },
          { icon: '❄️', label: '金色雪花' },
        ],
        correctIndex: 0,
        studyRef: '創世記 9:13',
        studyNote: '「我把彩虹放在雲彩中，作為我跟大地立約的記號。」美麗的彩虹滿載平安與應許！',
        bookId: 'gen',
      },
    ],
  },
];

/** 登船配對動物池（共 12 種可愛溫和動物，每波挑 3 種成對登船） */
export const ARK_ANIMALS: ArkAnimal[] = [
  { id: 'dove', icon: '🕊️', name: '白鴿' },
  { id: 'lion', icon: '🦁', name: '獅子' },
  { id: 'sheep', icon: '🐑', name: '綿羊' },
  { id: 'camel', icon: '🐪', name: '駱駝' },
  { id: 'elephant', icon: '🐘', name: '大象' },
  { id: 'giraffe', icon: '🦒', name: '長頸鹿' },
  { id: 'deer', icon: '🦌', name: '梅花鹿' },
  { id: 'zebra', icon: '🦓', name: '斑馬' },
  { id: 'goat', icon: '🐐', name: '山羊' },
  { id: 'ox', icon: '🐂', name: '公牛' },
  { id: 'swan', icon: '🦢', name: '天鵝' },
  { id: 'rabbit', icon: '🐇', name: '白兔' },
];
