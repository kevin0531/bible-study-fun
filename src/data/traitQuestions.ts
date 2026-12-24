import type { BibleTestament } from './bibleBooks';
import type { CharacterId } from './characters';

/** 1. 人物特徵「極速連連看」配對題組 */
export interface TraitLinkPair {
  id: string;
  person: string;
  characterId?: CharacterId;
  trait: string;
  icon: string;
  bookId: string;
  note: string;
}

export const TRAIT_LINK_PAIRS: TraitLinkPair[] = [
  { id: 'tl-1', person: '挪亞', characterId: 'noah', trait: '建造巨大木造方舟', icon: '⛵', bookId: 'gen', note: '創世記第 6 章：挪亞順服建造方舟並見證彩虹之約' },
  { id: 'tl-2', person: '摩西', characterId: 'moses', trait: '舉杖分開紅海海水', icon: '🌊', bookId: 'exo', note: '出埃及記第 14 章：帶領百姓走乾地平安度過紅海' },
  { id: 'tl-3', person: '但以理', characterId: 'daniel', trait: '在獅子坑平安過夜', icon: '🦁', bookId: 'dan', note: '但以理書第 6 章：堅持每天禱告，在獅子坑毫髮無傷' },
  { id: 'tl-4', person: '路得', characterId: 'ruth', trait: '在伯利恆麥田撿麥穗', icon: '🌾', bookId: 'rut', note: '路得記第 2 章：忠貞照顧婆婆拿俄米，勤奮拾穗' },
  { id: 'tl-5', person: '大衛', characterId: 'david', trait: '彈奏豎琴安慰人心', icon: '🎵', bookId: '1sa', note: '撒母耳記上第 16 章：牧羊少年大衛彈琴撫慰人心' },
  { id: 'tl-6', person: '約拿', characterId: 'jonah', trait: '大魚腹中奇遇三天', icon: '🐋', bookId: 'jon', note: '約拿書第 1–2 章：經歷大魚拯救後前往尼尼微傳信' },
  { id: 'tl-7', person: '以斯帖', characterId: 'esther', trait: '勇敢晉見王守護同胞', icon: '👑', bookId: 'est', note: '以斯帖記第 5 章：冷靜有智慧地向國王建言' },
  { id: 'tl-8', person: '所羅門', characterId: 'solomon', trait: '祈求智慧並撰寫箴言', icon: '💡', bookId: '1ki', note: '列王紀上第 3 章：求明辨是非的智慧而不求財富' },
  { id: 'tl-9', person: '保羅', characterId: 'paul', trait: '織帳棚與遠行寫書信', icon: '✉️', bookId: 'act', note: '使徒行傳第 18 章：邊織帳棚維生邊熱心傳播好消息' },
  { id: 'tl-10', person: '彼得', characterId: 'peter', trait: '加利利湖滿載漁網', icon: '🐟', bookId: 'luk', note: '路加福音第 5 章：順從指引撒網捕獲滿滿漁獲' },
  { id: 'tl-11', person: '亞伯拉罕', trait: '仰望繁星被稱上帝朋友', icon: '⭐', bookId: 'gen', note: '創世記第 15 章：展現非凡信心，離開故土遵從指引' },
  { id: 'tl-12', person: '撒拉', trait: '高齡喜迎兒子以撒', icon: '👶', bookId: 'gen', note: '創世記第 21 章：亞伯拉罕的妻子，親眼見證應許成真' },
  { id: 'tl-13', person: '約瑟', trait: '解開法老七年豐年夢', icon: '🌙', bookId: 'gen', note: '創世記第 41 章：寬恕兄長並靠智慧儲糧渡過饑荒' },
  { id: 'tl-14', person: '撒母耳', trait: '童年夜裡回應上帝呼喚', icon: '🕯️', bookId: '1sa', note: '撒母耳記上第 3 章：自幼在聖幕忠心服務，傾聽指引' },
  { id: 'tl-15', person: '約書亞', trait: '帶領百姓繞行耶利哥城', icon: '🎺', bookId: 'jos', note: '約書亞記第 6 章：充滿信心帶領民眾進入應許之地' },
  { id: 'tl-16', person: '底波拉', trait: '在棕樹下以智慧斷案', icon: '🌴', bookId: 'jdg', note: '士師記第 4 章：受百姓敬重的女先知與女士師' },
  { id: 'tl-17', person: '尼希米', trait: '52 天齊心重修城牆', icon: '🧱', bookId: 'neh', note: '尼希米記第 6 章：善於組織與禱告，帶領全民完成工程' },
  { id: 'tl-18', person: '約伯', trait: '逆境中仍堅守忠義正直', icon: '🏔️', bookId: 'job', note: '約伯記第 42 章：歷經試煉不放棄信念，晚年加倍蒙福' },
  { id: 'tl-19', person: '以利亞', trait: '在迦密山祈求天降火驗明真神', icon: '🔥', bookId: '1ki', note: '列王紀上第 18 章：勇敢維護純潔崇拜的熱心先知' },
  { id: 'tl-20', person: '馬利亞', trait: '謙卑領受天使加百列喜訊', icon: '🕊️', bookId: 'luk', note: '路加福音第 1 章：說出讚美詩篇，細心撫養耶穌成長' },
  { id: 'tl-21', person: '提摩太', trait: '自幼熟讀聖經成為年輕同工', icon: '📜', bookId: '2ti', note: '提摩太後書第 3 章：在外婆羅以與母親友妮基教導下成長' },
  { id: 'tl-22', person: '利百加', trait: '熱心打水款待遠客與駱駝', icon: '🐪', bookId: 'gen', note: '創世記第 24 章：勤快又慷慨好客的美好榜樣' },
  { id: 'tl-23', person: '路加', trait: '以醫生身分細緻撰寫福音書', icon: '🩺', bookId: 'luk', note: '歌羅西書第 4 章：親愛的醫生路加，亦執筆使徒行傳' },
  { id: 'tl-24', person: '以斯拉', trait: '專心研讀並教導律法的抄經士', icon: '🖋️', bookId: 'ezr', note: '以斯拉記第 7 章：立志考究、遵行並教導上帝的誡命' },
];

/** 2. 聖經版「猜猜我是誰？」翻牌推理資料 */
export type GuessWhoTraitKey =
  | 'isHebrew'
  | 'isWoman'
  | 'seaOrWater'
  | 'leaderOrRoyal'
  | 'wroteBook'
  | 'shepherdOrNature'
  | 'visionOrMiracle';

export interface GuessWhoQuestion {
  key: GuessWhoTraitKey;
  label: string;
  shortTag: string;
  icon: string;
}

export const GUESS_WHO_QUESTIONS: GuessWhoQuestion[] = [
  { key: 'isHebrew', label: '主要記載在希伯來語經卷（舊約）？', shortTag: '希伯來語經卷', icon: '📜' },
  { key: 'isWoman', label: '是聖經中的女性忠僕？', shortTag: '女性人物', icon: '🌸' },
  { key: 'seaOrWater', label: '著名事跡與海洋、船隻或水流有關？', shortTag: '水／海洋／船', icon: '🌊' },
  { key: 'leaderOrRoyal', label: '曾擔任君王、王后或民族領袖／士師？', shortTag: '王室／領袖', icon: '👑' },
  { key: 'wroteBook', label: '曾親自執筆撰寫聖經中的書卷？', shortTag: '執筆聖經書卷', icon: '🖋️' },
  { key: 'shepherdOrNature', label: '曾牧羊、耕種、拾穗或與動物／田園互動？', shortTag: '牧羊／田園／動物', icon: '🌾' },
  { key: 'visionOrMiracle', label: '曾解夢、見異象或經歷著名奇蹟保護？', shortTag: '解夢／異象／奇蹟', icon: '✨' },
];

export interface GuessWhoPerson {
  id: string;
  name: string;
  characterId?: CharacterId;
  emoji: string;
  accent: string;
  bookId: string;
  summary: string;
  flags: Record<GuessWhoTraitKey, boolean>;
}

export const GUESS_WHO_ROSTER: GuessWhoPerson[] = [
  {
    id: 'gw-moses',
    name: '摩西',
    characterId: 'moses',
    emoji: '🌊',
    accent: '#1D9BF0',
    bookId: 'exo',
    summary: '帶領百姓過紅海、牧過羊並執筆摩西五經的謙和領袖',
    flags: { isHebrew: true, isWoman: false, seaOrWater: true, leaderOrRoyal: true, wroteBook: true, shepherdOrNature: true, visionOrMiracle: true },
  },
  {
    id: 'gw-noah',
    name: '挪亞',
    characterId: 'noah',
    emoji: '⛵',
    accent: '#1E9E6B',
    bookId: 'gen',
    summary: '在洪水前建造巨大方舟、照顧動物並見證彩虹應許',
    flags: { isHebrew: true, isWoman: false, seaOrWater: true, leaderOrRoyal: false, wroteBook: false, shepherdOrNature: true, visionOrMiracle: true },
  },
  {
    id: 'gw-daniel',
    name: '但以理',
    characterId: 'daniel',
    emoji: '🦁',
    accent: '#7C4DFF',
    bookId: 'dan',
    summary: '在巴比倫堅守禱告、解開國王之夢且在獅子坑平安無恙',
    flags: { isHebrew: true, isWoman: false, seaOrWater: false, leaderOrRoyal: true, wroteBook: true, shepherdOrNature: true, visionOrMiracle: true },
  },
  {
    id: 'gw-david',
    name: '大衛',
    characterId: 'david',
    emoji: '🎵',
    accent: '#E85D4A',
    bookId: 'psa',
    summary: '牧羊出身、擅彈豎琴並撰寫多篇詩篇的以色列君王',
    flags: { isHebrew: true, isWoman: false, seaOrWater: false, leaderOrRoyal: true, wroteBook: true, shepherdOrNature: true, visionOrMiracle: false },
  },
  {
    id: 'gw-esther',
    name: '以斯帖',
    characterId: 'esther',
    emoji: '👑',
    accent: '#D9468F',
    bookId: 'est',
    summary: '以冷靜智慧與勇氣向波斯國王建言、守護同胞的王后',
    flags: { isHebrew: true, isWoman: true, seaOrWater: false, leaderOrRoyal: true, wroteBook: false, shepherdOrNature: false, visionOrMiracle: false },
  },
  {
    id: 'gw-ruth',
    name: '路得',
    characterId: 'ruth',
    emoji: '🌾',
    accent: '#E08E1B',
    bookId: 'rut',
    summary: '不離不棄照顧婆婆拿俄米，在伯利恆麥田拾穗的摩押女子',
    flags: { isHebrew: true, isWoman: true, seaOrWater: false, leaderOrRoyal: false, wroteBook: false, shepherdOrNature: true, visionOrMiracle: false },
  },
  {
    id: 'gw-solomon',
    name: '所羅門',
    characterId: 'solomon',
    emoji: '💡',
    accent: '#C98A00',
    bookId: 'pro',
    summary: '向謙卑求智慧、建造耶路撒冷聖殿並執筆箴言的君王',
    flags: { isHebrew: true, isWoman: false, seaOrWater: false, leaderOrRoyal: true, wroteBook: true, shepherdOrNature: false, visionOrMiracle: true },
  },
  {
    id: 'gw-paul',
    name: '保羅',
    characterId: 'paul',
    emoji: '✉️',
    accent: '#2F6BFF',
    bookId: 'act',
    summary: '乘船遠行地中海傳播好消息並撰寫 14 卷書信的使徒',
    flags: { isHebrew: false, isWoman: false, seaOrWater: true, leaderOrRoyal: false, wroteBook: true, shepherdOrNature: false, visionOrMiracle: true },
  },
  {
    id: 'gw-peter',
    name: '彼得',
    characterId: 'peter',
    emoji: '🐟',
    accent: '#0E8FA3',
    bookId: '1pe',
    summary: '加利利湖漁夫出身、撰寫彼得前後書的熱心使徒',
    flags: { isHebrew: false, isWoman: false, seaOrWater: true, leaderOrRoyal: false, wroteBook: true, shepherdOrNature: true, visionOrMiracle: true },
  },
  {
    id: 'gw-jonah',
    name: '約拿',
    characterId: 'jonah',
    emoji: '🐋',
    accent: '#3E7CB1',
    bookId: 'jon',
    summary: '乘船遇風浪、在大魚腹中獲救並學會體會慈悲的先知',
    flags: { isHebrew: true, isWoman: false, seaOrWater: true, leaderOrRoyal: false, wroteBook: true, shepherdOrNature: true, visionOrMiracle: true },
  },
  {
    id: 'gw-deborah',
    name: '底波拉',
    emoji: '🌴',
    accent: '#2E8B57',
    bookId: 'jdg',
    summary: '在以法蓮山區棕樹下為百姓排憂解難的女先知與士師',
    flags: { isHebrew: true, isWoman: true, seaOrWater: false, leaderOrRoyal: true, wroteBook: false, shepherdOrNature: true, visionOrMiracle: false },
  },
  {
    id: 'gw-mary',
    name: '馬利亞',
    emoji: '🕊️',
    accent: '#4F7CAC',
    bookId: 'luk',
    summary: '謙卑回應天使加百列喜訊、細心撫養耶穌長大的母親',
    flags: { isHebrew: false, isWoman: true, seaOrWater: false, leaderOrRoyal: false, wroteBook: false, shepherdOrNature: false, visionOrMiracle: true },
  },
];

/** 3. 「剝洋蔥」人物賽道競速漸進線索題庫 */
export interface ClueRallyQuestion {
  id: string;
  answer: string;
  characterId?: CharacterId;
  options: [string, string, string, string];
  clues: [string, string, string]; // 由難到易：3格 -> 2格 -> 1格
  bookId: string;
  testament: BibleTestament;
  categoryHint: string;
  funFact: string;
}

export const CLUE_RALLY_QUESTIONS: ClueRallyQuestion[] = [
  {
    id: 'cr-1',
    answer: '但以理',
    characterId: 'daniel',
    options: ['但以理', '約瑟', '所羅門', '以西結'],
    clues: [
      '少年時在巴比倫王宮受訓，卻堅持清淡飲食只吃蔬菜和水',
      '為尼布甲尼撒王解開巨像之夢，並每天開窗禱告三次',
      '即使被投進獅子坑裡過夜，隔天早晨依然毫髮無傷！',
    ],
    bookId: 'dan',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・先知書',
    funFact: '但以理忠心服務長達數十年，見證了多個古代帝國的更迭。',
  },
  {
    id: 'cr-2',
    answer: '路得',
    characterId: 'ruth',
    options: ['路得', '以斯帖', '撒拉', '利百加'],
    clues: [
      '原本出身摩押地，卻說出「你的民族就是我的民族」的感人承諾',
      '隨著婆婆拿俄米回到伯利恆，勤奮地在田間彎腰工作',
      '在善良的波阿斯田裡撿拾麥穗，後來成為大衛王的曾祖母！',
    ],
    bookId: 'rut',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・歷史書',
    funFact: '《路得記》是聖經中唯二以女性命名的經卷之一！',
  },
  {
    id: 'cr-3',
    answer: '摩西',
    characterId: 'moses',
    options: ['摩西', '約書亞', '挪亞', '以利亞'],
    clues: [
      '嬰兒時期被母親放進塗上瀝青的紙莎草籃子裡，漂在尼羅河蘆葦叢',
      '曾在米甸地牧羊四十年，後來在燃燒卻沒燒毀的荊棘前蒙召',
      '舉起手杖分開紅海海水，並在西奈山領受十誡石板！',
    ],
    bookId: 'exo',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・摩西五經',
    funFact: '聖經稱摩西是當時世上最謙和的人（民數記 12:3）。',
  },
  {
    id: 'cr-4',
    answer: '保羅',
    characterId: 'paul',
    options: ['保羅', '彼得', '路加', '提摩太'],
    clues: [
      '出生於基利家的大數城，擁有一手縫製帳棚的好本領',
      '曾在大馬士革的路上看見耀眼天光，從此成為熱心傳道者',
      '展開多趟地中海航程，寫下《羅馬書》《哥林多前書》等 14 卷書信！',
    ],
    bookId: 'act',
    testament: 'greek',
    categoryHint: '希臘語經卷・使徒行傳與書信',
    funFact: '保羅寫給年輕同工提摩太的信至今仍激勵著無數年輕人。',
  },
  {
    id: 'cr-5',
    answer: '大衛',
    characterId: 'david',
    options: ['大衛', '撒母耳', '所羅門', '約拿單'],
    clues: [
      '是伯利恆耶西家裡年紀最小的兒子，從小在山坡照顧羊群',
      '擅長彈奏優美豎琴，歌聲與琴音能讓人心情恢復平靜',
      '創作了「耶和華是我的牧者」等數十篇動人詩篇的君王！',
    ],
    bookId: 'psa',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・詩歌智慧書',
    funFact: '大衛也非常重視聖殿的音樂讚美，親自規劃樂師團隊。',
  },
  {
    id: 'cr-6',
    answer: '挪亞',
    characterId: 'noah',
    options: ['挪亞', '亞伯拉罕', '約拿', '彼得'],
    clues: [
      '在眾人冷漠嘲笑的世代，依然專心傳講正義之道並與上帝同行',
      '花費數十年與三個兒子一起照著精密藍圖打造三層木造船隻',
      '洪水退去後派出鴿子叼回橄欖葉，並看見天際第一道彩虹之約！',
    ],
    bookId: 'gen',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・摩西五經',
    funFact: '鴿子銜回新鮮橄欖葉，從此成為平安與希望的經典象徵。',
  },
  {
    id: 'cr-7',
    answer: '以斯帖',
    characterId: 'esther',
    options: ['以斯帖', '底波拉', '馬利亞', '路得'],
    clues: [
      '原本的希伯來名字叫「哈大沙」，由堂兄末底改細心撫養長大',
      '成為波斯王后後，在關鍵時刻籌備了兩場充滿智慧的宴席',
      '鼓起勇氣面見國王建言，讓全體猶太同胞免於危難平安度過！',
    ],
    bookId: 'est',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・歷史書',
    funFact: '「哈大沙」原意是清香常綠的桃金孃樹，象徵優雅與堅韌。',
  },
  {
    id: 'cr-8',
    answer: '所羅門',
    characterId: 'solomon',
    options: ['所羅門', '大衛', '尼希米', '以斯拉'],
    clues: [
      '熱愛觀察自然界，熟悉各種樹木花卉、飛鳥走獸與魚類知識',
      '在夢中蒙上帝應允實現一個心願時，他選擇求「明辨是非的智慧」',
      '督造宏偉的耶路撒冷聖殿，並寫下《箴言》與《傳道書》！',
    ],
    bookId: '1ki',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・歷史書與智慧書',
    funFact: '示巴女王特地遠道而來聆聽所羅門的智慧，讚嘆比傳聞更精彩！',
  },
  {
    id: 'cr-9',
    answer: '彼得',
    characterId: 'peter',
    options: ['彼得', '保羅', '約翰', '雅各'],
    clues: [
      '原本名叫西門，與弟弟安得烈在加利利湖經營捕魚船隊',
      '曾經一整夜都沒捕到魚，卻因聽從指引往深水下網而滿載而歸',
      '在五旬節挺身發言激勵數千人，並寫下《彼得前書》《彼得後書》！',
    ],
    bookId: '1pe',
    testament: 'greek',
    categoryHint: '希臘語經卷・福音書與書信',
    funFact: '彼得真誠坦率的性格讓他在改過後成為極具同理心的長老。',
  },
  {
    id: 'cr-10',
    answer: '約拿',
    characterId: 'jonah',
    options: ['約拿', '挪亞', '以利亞', '彌迦'],
    clues: [
      '原本接到向東方大城傳信的任務，卻搭船往反方向他施出海',
      '經歷一場奇異的海上風暴後，在大魚腹中靜思祈禱了三天三夜',
      '看著一棵一夜長大又枯萎的葫蘆樹，終於明白上帝的寬大憐憫！',
    ],
    bookId: 'jon',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・先知書',
    funFact: '約拿坦白把自己的固執與學習過程寫成書卷，非常真誠謙卑！',
  },
  {
    id: 'cr-11',
    answer: '約瑟',
    options: ['約瑟', '但以理', '撒母耳', '雅各'],
    clues: [
      '年輕時穿上父親贈送的彩衣，並做過麥捆與日月星辰的特別夢境',
      '在埃及歷經冤屈仍保持正直與勤奮，處處贏得長官信任',
      '替法老解開七年豐收與七年饑荒之夢，成為宰相並寬恕兄長！',
    ],
    bookId: 'gen',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・摩西五經',
    funFact: '約瑟在重逢兄長時展現了令人動容的寬恕與親情。',
  },
  {
    id: 'cr-12',
    answer: '尼希米',
    options: ['尼希米', '以斯拉', '約書亞', '所羅門'],
    clues: [
      '原在波斯王宮擔任貼身的御前司酒長，聽聞故鄉消息時默默祈禱',
      '夜間親自悄悄巡視殘破城牆，制定分工合作的家家戶戶修繕計畫',
      '帶領眾人團結一心，只花 52 天就奇蹟似重修好耶路撒冷城牆！',
    ],
    bookId: 'neh',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・歷史書',
    funFact: '尼希米在書裡留下許多「瞬間默禱」的示範，面對壓力立刻向天父求助。',
  },
  {
    id: 'cr-13',
    answer: '撒母耳',
    options: ['撒母耳', '提摩太', '大衛', '以利沙'],
    clues: [
      '母親哈拿為他懇切禱告，每年還親手縫製一件合身的小無袖袍送去',
      '還在聖幕裡當小幫手時，夜裡連續聽見呼喚他的名字',
      '回應「請說，僕人敬聽」，後來成為膏立君王的忠心先知！',
    ],
    bookId: '1sa',
    testament: 'hebrew',
    categoryHint: '希伯來語經卷・歷史書',
    funFact: '撒母耳一生清廉正直，從小到大始終如一地忠於上帝。',
  },
  {
    id: 'cr-14',
    answer: '提摩太',
    options: ['提摩太', '路加', '馬可', '約翰'],
    clues: [
      '居住在路司得，從小跟著外婆羅以和母親友妮基一起學習聖經',
      '在當地口碑極好，受使徒保羅邀請結伴展開跨城服務旅程',
      '聖經有兩卷書信以他的名字命名，勉勵大家別看輕自己年輕！',
    ],
    bookId: '2ti',
    testament: 'greek',
    categoryHint: '希臘語經卷・保羅書信',
    funFact: '保羅稱讚提摩太「真誠關心別人」，是不可多得的好夥伴。',
  },
];

/** 4. 聖經故事「時光排排站」歷史先後事件 */
export interface TimelineEvent {
  id: string;
  eraOrder: number; // 越小越早，用來比對正確順序
  eraLabel: string;
  title: string;
  person: string;
  icon: string;
  bookId: string;
}

export const TIMELINE_EVENTS: TimelineEvent[] = [
  { id: 'tm-1', eraOrder: 1, eraLabel: '太古創世時期', title: '挪亞建造方舟並見證彩虹之約', person: '挪亞', icon: '⛵', bookId: 'gen' },
  { id: 'tm-2', eraOrder: 2, eraLabel: '先祖時期（約前 20 世紀）', title: '亞伯拉罕仰望繁星領受應許', person: '亞伯拉罕', icon: '⭐', bookId: 'gen' },
  { id: 'tm-3', eraOrder: 3, eraLabel: '埃及寄居時期', title: '約瑟解開法老豐年之夢儲糧救荒', person: '約瑟', icon: '🌙', bookId: 'gen' },
  { id: 'tm-4', eraOrder: 4, eraLabel: '出埃及時期（前 1513 年）', title: '摩西舉杖分開紅海帶領百姓出行', person: '摩西', icon: '🌊', bookId: 'exo' },
  { id: 'tm-5', eraOrder: 5, eraLabel: '進入應許之地', title: '約書亞帶領百姓渡過約旦河', person: '約書亞', icon: '🎺', bookId: 'jos' },
  { id: 'tm-6', eraOrder: 6, eraLabel: '士師時期', title: '路得在伯利恆麥田拾穗照顧婆婆', person: '路得', icon: '🌾', bookId: 'rut' },
  { id: 'tm-7', eraOrder: 7, eraLabel: '士師末期', title: '小撒母耳在聖幕夜裡回應上帝呼喚', person: '撒母耳', icon: '🕯️', bookId: '1sa' },
  { id: 'tm-8', eraOrder: 8, eraLabel: '聯合王國時期', title: '牧羊人大衛彈奏豎琴並創作詩篇', person: '大衛', icon: '🎵', bookId: 'psa' },
  { id: 'tm-9', eraOrder: 9, eraLabel: '聖殿建成時期', title: '所羅門求得智慧並建造耶路撒冷聖殿', person: '所羅門', icon: '💡', bookId: '1ki' },
  { id: 'tm-10', eraOrder: 10, eraLabel: '先知時期（約前 9 世紀）', title: '約拿經歷大魚奇遇前往尼尼微傳信', person: '約拿', icon: '🐋', bookId: 'jon' },
  { id: 'tm-11', eraOrder: 11, eraLabel: '巴比倫時期（前 6 世紀）', title: '但以理在獅子坑裡安然度過一夜', person: '但以理', icon: '🦁', bookId: 'dan' },
  { id: 'tm-12', eraOrder: 12, eraLabel: '波斯時期（前 5 世紀）', title: '以斯帖王后充滿智慧建言守護同胞', person: '以斯帖', icon: '👑', bookId: 'est' },
  { id: 'tm-13', eraOrder: 13, eraLabel: '重建家園時期（前 455 年）', title: '尼希米帶領百姓 52 天重修城牆', person: '尼希米', icon: '🧱', bookId: 'neh' },
  { id: 'tm-14', eraOrder: 14, eraLabel: '公元 1 世紀初', title: '彼得在加利利湖下網滿載漁獲', person: '彼得', icon: '🐟', bookId: 'luk' },
  { id: 'tm-15', eraOrder: 15, eraLabel: '公元 1 世紀中葉', title: '保羅揚帆地中海寫下鼓勵書信', person: '保羅', icon: '✉️', bookId: 'act' },
  { id: 'tm-16', eraOrder: 16, eraLabel: '公元 1 世紀末（約 96 年）', title: '使徒約翰在拔摩島記下《啟示錄》', person: '約翰', icon: '🌅', bookId: 'rev' },
];

/** 5. 桌遊「經卷驚喜格」隨機趣味事件卡 */
export interface BoardSurpriseCard {
  id: string;
  title: string;
  description: string;
  effect: 'dust' | 'shield' | 'jump' | 'quiz';
  value: number;
  quizQuestion?: string;
  quizOptions?: [string, string];
  quizAnswerIndex?: 0 | 1;
  bookRef?: string;
}

export const BOARD_SURPRISE_CARDS: BoardSurpriseCard[] = [
  {
    id: 'bs-1',
    title: '伯利恆豐收祝福',
    description: '路得把滿籃金色麥穗分享給你，立刻獲得 +5 聖經星塵！',
    effect: 'dust',
    value: 5,
    bookRef: '路得記 第 2 章',
  },
  {
    id: 'bs-2',
    title: '彩虹方舟護盾',
    description: '挪亞贈送你一道彩虹護盾，下場小遊戲開局自動抵擋 1 次干擾！',
    effect: 'shield',
    value: 1,
    bookRef: '創世記 第 9 章',
  },
  {
    id: 'bs-3',
    title: '地中海順風揚帆',
    description: '保羅的帆船搭上好風勢，一口氣向前多跳躍 3 格！',
    effect: 'jump',
    value: 3,
    bookRef: '使徒行傳 第 16 章',
  },
  {
    id: 'bs-4',
    title: '精讀本快問快答',
    description: '答對這題就能贏得 +6 星塵：整本《精讀本聖經》一共有幾卷書？',
    effect: 'quiz',
    value: 6,
    quizQuestion: '《精讀本聖經》總共收錄了多少卷聖經書卷？',
    quizOptions: ['66 卷（39 希伯來語＋27 希臘語）', '50 卷（25 希伯來語＋25 希臘語）'],
    quizAnswerIndex: 0,
    bookRef: '聖經卷目總覽',
  },
  {
    id: 'bs-5',
    title: '精讀本快問快答',
    description: '答對贏 +6 星塵：以下哪一卷書記載了「愛的真諦」第 13 章？',
    effect: 'quiz',
    value: 6,
    quizQuestion: '著名的「愛是長久忍耐、和藹仁慈」記載在哪一卷聖經？',
    quizOptions: ['哥林多前書', '約拿書'],
    quizAnswerIndex: 0,
    bookRef: '哥林多前書 第 13 章',
  },
  {
    id: 'bs-6',
    title: '精讀本快問快答',
    description: '答對贏 +6 星塵：哪一位聖經人物被稱為「世上最謙和的人」？',
    effect: 'quiz',
    value: 6,
    quizQuestion: '民數記第 12 章稱讚哪位領袖是當時世上最謙和的人？',
    quizOptions: ['摩西', '所羅門'],
    quizAnswerIndex: 0,
    bookRef: '民數記 第 12 章',
  },
  {
    id: 'bs-7',
    title: '精讀本快問快答',
    description: '答對贏 +6 星塵：尼希米帶領百姓花了幾天重修好耶路撒冷城牆？',
    effect: 'quiz',
    value: 6,
    quizQuestion: '大家齊心協力只花了幾天就修好耶路撒冷城牆？',
    quizOptions: ['52 天', '365 天'],
    quizAnswerIndex: 0,
    bookRef: '尼希米記 第 6 章',
  },
  {
    id: 'bs-8',
    title: '加利利滿網加碼',
    description: '彼得分享滿滿一網星光魚獲，獲得 +4 聖經星塵！',
    effect: 'dust',
    value: 4,
    bookRef: '路加福音 第 5 章',
  },
];
