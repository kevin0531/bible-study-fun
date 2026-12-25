import type { CharacterId } from './characters.ts';

/* =========================================================
   1. 🎣 加利利湖釣魚趣（Galilee Fishing）資料
   ========================================================= */
export interface FishingTokenDef {
  icon: string;
  label: string;
}

export interface FishingMission {
  id: string;
  title: string;
  prompt: string;
  bookId: string;
  chapterRef: string;
  goodItems: FishingTokenDef[];
  decoyItems: FishingTokenDef[];
  studyNote: string;
}

export const FISHING_MISSIONS: FishingMission[] = [
  {
    id: 'fish-peter',
    title: '彼得滿載漁網',
    prompt: '幫彼得和安得烈收網！只點選湖裡的「🐟 鮮魚」和「⛵ 漁船／船槳」',
    bookId: 'luk',
    chapterRef: '路加福音 5 章',
    goodItems: [
      { icon: '🐟', label: '加利利鮮魚' },
      { icon: '🐠', label: '金尾大魚' },
      { icon: '⛵', label: '小漁船' },
    ],
    decoyItems: [
      { icon: '🌿', label: '湖底水草' },
      { icon: '🪨', label: '河岸石頭' },
      { icon: '🥾', label: '舊草鞋' },
    ],
    studyNote: '彼得聽從耶穌的話再下網，結果漁網裝得滿滿的，連夥伴的船也裝滿了魚！',
  },
  {
    id: 'fish-noah',
    title: '挪亞方舟祝福',
    prompt: '幫挪亞接住祝福信物！只點選「🕊️ 白鴿、🌿 橄欖枝、🌈 彩虹」',
    bookId: 'gen',
    chapterRef: '創世記 8～9 章',
    goodItems: [
      { icon: '🕊️', label: '和平白鴿' },
      { icon: '🌿', label: '嫩橄欖枝' },
      { icon: '🌈', label: '彩虹記號' },
    ],
    decoyItems: [
      { icon: '🌧️', label: '厚厚烏雲' },
      { icon: '🪨', label: '小碎石' },
      { icon: '🐚', label: '空貝殼' },
    ],
    studyNote: '白鴿銜著一片剛摘下的橄欖葉飛回方舟，帶來大地重現生機的好消息！',
  },
  {
    id: 'fish-harvest',
    title: '田園與牧場祝福',
    prompt: '收集大衛與路得的田園祝福！只點選「🌾 金黃麥穗、🐑 小綿羊、🎵 豎琴」',
    bookId: 'rut',
    chapterRef: '路得記 2 章／詩篇 23 篇',
    goodItems: [
      { icon: '🌾', label: '金黃麥穗' },
      { icon: '🐑', label: '溫馴小羊' },
      { icon: '🎵', label: '讚美豎琴' },
    ],
    decoyItems: [
      { icon: '🌵', label: '乾枯荊棘' },
      { icon: '🪨', label: '路邊石塊' },
      { icon: '🍂', label: '枯落葉' },
    ],
    studyNote: '耶和華像細心的牧人照顧羊群，也慷慨賜福給勤勞拾穗、心存忠貞的人！',
  },
];

/* =========================================================
   2. 🏺 聖經寶物尋寶趣（Bible Treasure Hunt）資料
   ========================================================= */
export interface TreasureItem {
  id: string;
  icon: string;
  label: string;
}

export interface TreasureHuntRound {
  id: string;
  characterId: CharacterId;
  personName: string;
  bookId: string;
  chapterRef: string;
  hint: string;
  /** 屬於該聖經人物的 3 件經典代表寶物 */
  correctItems: [TreasureItem, TreasureItem, TreasureItem];
  studyNote: string;
}

export const ALL_TREASURE_DECOYS: TreasureItem[] = [
  { id: 't-staff', icon: '🪄', label: '牧羊木杖' },
  { id: 't-tablets', icon: '🪨', label: '十誡石版' },
  { id: 't-redsea', icon: '🌊', label: '紅海海浪' },
  { id: 't-ark', icon: '⛵', label: '高脂木方舟' },
  { id: 't-dove', icon: '🕊️', label: '銜葉白鴿' },
  { id: 't-rainbow', icon: '🌈', label: '七色彩虹' },
  { id: 't-harp', icon: '🎵', label: '金色豎琴' },
  { id: 't-sheep', icon: '🐑', label: '伯利恆羊群' },
  { id: 't-psalm', icon: '📖', label: '詩篇歌集' },
  { id: 't-crown', icon: '👑', label: '王后金冠' },
  { id: 't-scepter', icon: '✨', label: '黃金王杖' },
  { id: 't-banquet', icon: '🍇', label: '王宮筵席' },
  { id: 't-wheat', icon: '🌾', label: '金黃大麥穗' },
  { id: 't-basket', icon: '🧺', label: '拾穗竹籃' },
  { id: 't-hearth', icon: '🏡', label: '伯利恆家園' },
  { id: 't-lion', icon: '🦁', label: '溫馴獅子' },
  { id: 't-window', icon: '🪟', label: '朝聖城禱告窗' },
  { id: 't-veggies', icon: '🥗', label: '清淡蔬菜餐' },
  { id: 't-scroll', icon: '📜', label: '會眾書信' },
  { id: 't-tent', icon: '⛺', label: '織造帳篷' },
  { id: 't-compass', icon: '🧭', label: '地中海航線' },
  { id: 't-fishnet', icon: '🐟', label: '滿載漁網' },
  { id: 't-boat', icon: '🚣', label: '加利利漁船' },
  { id: 't-keys', icon: '🔑', label: '信心見證' },
  { id: 't-temple', icon: '🏛️', label: '宏偉聖殿' },
  { id: 't-proverbs', icon: '💡', label: '三千句箴言' },
  { id: 't-cedar', icon: '🌲', label: '黎巴嫩雪松' },
  { id: 't-whale', icon: '🐋', label: '海中大魚' },
  { id: 't-gourd', icon: '🌿', label: '遮蔭葫蘆藤' },
  { id: 't-city', icon: '🏙️', label: '尼尼微大城' },
];

export const TREASURE_HUNT_ROUNDS: TreasureHuntRound[] = [
  {
    id: 'hunt-moses',
    characterId: 'moses',
    personName: '摩西',
    bookId: 'exo',
    chapterRef: '出埃及記 14～20 章',
    hint: '帶領以色列人走出埃及、在西奈山領受律法的謙和領袖',
    correctItems: [
      { id: 't-staff', icon: '🪄', label: '牧羊木杖' },
      { id: 't-tablets', icon: '🪨', label: '十誡石版' },
      { id: 't-redsea', icon: '🌊', label: '紅海海浪' },
    ],
    studyNote: '摩西舉起牧杖分開紅海，並在西奈山領受了十誡石版！',
  },
  {
    id: 'hunt-noah',
    characterId: 'noah',
    personName: '挪亞',
    bookId: 'gen',
    chapterRef: '創世記 6～9 章',
    hint: '一家 8 口同心造大船、見證彩虹之約的義人',
    correctItems: [
      { id: 't-ark', icon: '⛵', label: '高脂木方舟' },
      { id: 't-dove', icon: '🕊️', label: '銜葉白鴿' },
      { id: 't-rainbow', icon: '🌈', label: '七色彩虹' },
    ],
    studyNote: '挪亞造好高脂木方舟，放飛白鴿得知水退，並看見上帝立約的彩虹！',
  },
  {
    id: 'hunt-david',
    characterId: 'david',
    personName: '大衛',
    bookId: 'psa',
    chapterRef: '詩篇 23 篇',
    hint: '從牧羊少年成為熱愛音樂與詩歌的以色列君王',
    correctItems: [
      { id: 't-harp', icon: '🎵', label: '金色豎琴' },
      { id: 't-sheep', icon: '🐑', label: '伯利恆羊群' },
      { id: 't-psalm', icon: '📖', label: '詩篇歌集' },
    ],
    studyNote: '大衛細心牧放羊群、彈奏豎琴，寫下許多流傳千古的溫暖《詩篇》！',
  },
  {
    id: 'hunt-esther',
    characterId: 'esther',
    personName: '以斯帖',
    bookId: 'est',
    chapterRef: '以斯帖記 5 章',
    hint: '在波斯王宮裡溫柔又有勇氣、機智保護同胞的王后',
    correctItems: [
      { id: 't-crown', icon: '👑', label: '王后金冠' },
      { id: 't-scepter', icon: '✨', label: '黃金王杖' },
      { id: 't-banquet', icon: '🍇', label: '王宮筵席' },
    ],
    studyNote: '王向以斯帖伸出金杖，她用智慧設下筵席，勇敢地保護了同胞！',
  },
  {
    id: 'hunt-ruth',
    characterId: 'ruth',
    personName: '路得',
    bookId: 'rut',
    chapterRef: '路得記 2 章',
    hint: '忠貞陪伴婆婆拿俄米回到伯利恆辛勤拾穗的好媳婦',
    correctItems: [
      { id: 't-wheat', icon: '🌾', label: '金黃大麥穗' },
      { id: 't-basket', icon: '🧺', label: '拾穗竹籃' },
      { id: 't-hearth', icon: '🏡', label: '伯利恆家園' },
    ],
    studyNote: '路得在伯利恆大麥田拾穗照顧婆婆，她的忠貞愛心成為美好榜樣！',
  },
  {
    id: 'hunt-daniel',
    characterId: 'daniel',
    personName: '但以理',
    bookId: 'dan',
    chapterRef: '但以理書 1、6 章',
    hint: '從少年到年老都堅持禱告、在獅子坑平安無事的先知',
    correctItems: [
      { id: 't-lion', icon: '🦁', label: '溫馴獅子' },
      { id: 't-window', icon: '🪟', label: '朝聖城禱告窗' },
      { id: 't-veggies', icon: '🥗', label: '清淡蔬菜餐' },
    ],
    studyNote: '但以理少年時堅持吃清淡蔬菜、天天開窗禱告，在獅子坑蒙上帝守護！',
  },
  {
    id: 'hunt-paul',
    characterId: 'paul',
    personName: '保羅',
    bookId: 'act',
    chapterRef: '使徒行傳 18 章',
    hint: '自食其力織帳篷、走遍地中海寫信鼓勵會眾的使徒',
    correctItems: [
      { id: 't-scroll', icon: '📜', label: '會眾書信' },
      { id: 't-tent', icon: '⛺', label: '織造帳篷' },
      { id: 't-compass', icon: '🧭', label: '地中海航線' },
    ],
    studyNote: '保羅一邊織造帳篷維持生計，一邊遠航地中海並寫下 14 卷鼓勵人心的書信！',
  },
  {
    id: 'hunt-solomon',
    characterId: 'solomon',
    personName: '所羅門',
    bookId: '1ki',
    chapterRef: '列王紀上 4～6 章',
    hint: '向上帝求智慧而非財富、建造聖殿並寫下無數箴言的明君',
    correctItems: [
      { id: 't-temple', icon: '🏛️', label: '宏偉聖殿' },
      { id: 't-proverbs', icon: '💡', label: '三千句箴言' },
      { id: 't-cedar', icon: '🌲', label: '黎巴嫩雪松' },
    ],
    studyNote: '所羅門用黎巴嫩雪松建造宏偉聖殿，並寫下充滿生活智慧的《箴言》！',
  },
  {
    id: 'hunt-jonah',
    characterId: 'jonah',
    personName: '約拿',
    bookId: 'jon',
    chapterRef: '約拿書 1～4 章',
    hint: '經歷海中大魚三天三夜、學會上帝慈悲寬恕的先知',
    correctItems: [
      { id: 't-whale', icon: '🐋', label: '海中大魚' },
      { id: 't-gourd', icon: '🌿', label: '遮蔭葫蘆藤' },
      { id: 't-city', icon: '🏙️', label: '尼尼微大城' },
    ],
    studyNote: '上帝藉著大魚與遮蔭的葫蘆藤，溫柔地教導約拿體會慈悲與憐憫！',
  },
];

/* =========================================================
   3. 🧺 五餅二魚分享接力（Loaves & Fishes Relay）資料
   ========================================================= */
export type LoavesFoodKind = 'bread' | 'fish' | 'combo';

export interface LoavesGuestDef {
  avatar: string;
  groupName: string;
}

export const LOAVES_GUEST_POOL: LoavesGuestDef[] = [
  { avatar: '👦', groupName: '小男孩一家' },
  { avatar: '👵', groupName: '親切長輩' },
  { avatar: '👨‍👩‍👧', groupName: '加利利家庭' },
  { avatar: '👧', groupName: '歡喜小朋友' },
  { avatar: '🧔', groupName: '遠道旅人' },
  { avatar: '👩‍👦', groupName: '母子同樂' },
];

/* =========================================================
   4. 🕊️ 飛鴿傳書拼金句（Dove Verse Builder）資料
   ========================================================= */
export interface DoveVerseItem {
  id: string;
  bookId: string;
  ref: string;
  theme: string;
  /** 4 段依序拼成完整鼓勵金句 */
  segments: [string, string, string, string];
  note: string;
}

export const DOVE_VERSES: DoveVerseItem[] = [
  {
    id: 'v-pro-17-22',
    bookId: 'pro',
    ref: '箴言 17:22',
    theme: '保持喜樂',
    segments: ['喜樂的心', '是治病', '的', '良藥'],
    note: '常常保持喜樂感恩的心情，對身心靈都有莫大益處！',
  },
  {
    id: 'v-1co-13-4',
    bookId: '1co',
    ref: '哥林多前書 13:4',
    theme: '真摯的愛',
    segments: ['愛，是', '長久忍耐、', '和藹', '仁慈的'],
    note: '真正的愛體現在日常的耐心、體貼與溫柔和藹中。',
  },
  {
    id: 'v-pro-17-17',
    bookId: 'pro',
    ref: '箴言 17:17',
    theme: '珍貴友誼',
    segments: ['真朋友', '時刻顯出', '真摯的', '愛心'],
    note: '好朋友無論順境逆境都會彼此關心扶持！',
  },
  {
    id: 'v-psa-23-1',
    bookId: 'psa',
    ref: '詩篇 23:1',
    theme: '安心信靠',
    segments: ['耶和華', '是我的', '牧人，我必', '一無所缺'],
    note: '大衛寫下這首安慰人心的詩歌，表達對上帝滿滿的信靠！',
  },
  {
    id: 'v-act-20-35',
    bookId: 'act',
    ref: '使徒行傳 20:35',
    theme: '樂於分享',
    segments: ['施與', '比接受', '更加', '快樂'],
    note: '主動分享與幫助身邊的人，會為自己帶來最踏實的喜悅！',
  },
  {
    id: 'v-pro-16-24',
    bookId: 'pro',
    ref: '箴言 16:24',
    theme: '溫暖言語',
    segments: ['仁慈的話', '像蜂蜜，', '使人甘甜', '又健康'],
    note: '一句溫柔鼓勵的好話，就像甜美的蜂蜜一樣滋潤人心！',
  },
  {
    id: 'v-1co-16-14',
    bookId: '1co',
    ref: '哥林多前書 16:14',
    theme: '以愛行事',
    segments: ['你們做', '任何事，', '都要用', '愛心去做'],
    note: '無論在家庭、考查班或日常小事上，用愛心去做最美！',
  },
  {
    id: 'v-jhn-13-34',
    bookId: 'joh',
    ref: '約翰福音 13:34',
    theme: '彼此相愛',
    segments: ['你們要', '彼此相愛，', '像我愛', '你們一樣'],
    note: '彼此相愛是耶穌留給門徒最溫暖、最顯著的標誌！',
  },
];

/* =========================================================
   5. 🌳 聖經親友關係網（Bible Family Links）資料
   ========================================================= */
export interface BibleFamilyBond {
  id: string;
  personA: string;
  iconA: string;
  personB: string;
  iconB: string;
  relationTag: string;
  clue: string;
  bookId: string;
  chapterRef: string;
  studyNote: string;
}

export const BIBLE_FAMILY_BONDS: BibleFamilyBond[] = [
  {
    id: 'bond-naomi-ruth',
    personA: '拿俄米',
    iconA: '👵',
    personB: '路得',
    iconB: '🌾',
    relationTag: '婆媳情深',
    clue: '深愛婆婆的兒媳堅定地說：「你到哪裡去，我也到哪裡去！」',
    bookId: 'rut',
    chapterRef: '路得記 1 章',
    studyNote: '路得不離不棄陪伴拿俄米回到伯利恆，寫下最動人的婆媳情誼！',
  },
  {
    id: 'bond-david-jonathan',
    personA: '大衛',
    iconA: '🎵',
    personB: '約拿單',
    iconB: '🤝',
    relationTag: '生死摯友',
    clue: '他們彼此立下深厚友誼之約，真誠扶持、毫無嫉妒！',
    bookId: '1sa',
    chapterRef: '撒母耳記上 18 章',
    studyNote: '約拿單不計較王位，全心支持好友大衛，是聖經最美的友誼典範！',
  },
  {
    id: 'bond-moses-aaron',
    personA: '摩西',
    iconA: '🪄',
    personB: '亞倫',
    iconB: '🗣️',
    relationTag: '兄弟同工',
    clue: '上帝安排這位哥哥作為代言人，與弟弟並肩帶領以色列人！',
    bookId: 'exo',
    chapterRef: '出埃及記 4 章',
    studyNote: '亞倫與摩西兄弟同心協力，互相支援完成艱鉅的使命！',
  },
  {
    id: 'bond-abraham-sarah',
    personA: '亞伯拉罕',
    iconA: '🌟',
    personB: '撒拉',
    iconB: '⛺',
    relationTag: '信心伴侶',
    clue: '他們攜手離開家鄉吾珥，在帳篷裡彼此敬重並迎來應許之子以撒！',
    bookId: 'gen',
    chapterRef: '創世記 12、21 章',
    studyNote: '亞伯拉罕與撒拉憑著信心同行一生，成為許多人的美好榜樣！',
  },
  {
    id: 'bond-martha-mary',
    personA: '馬大',
    iconA: '🍲',
    personB: '馬利亞',
    iconB: '📖',
    relationTag: '伯大尼姊妹',
    clue: '住在伯大尼的熱心姊妹，一人忙著款待，一人專心坐在耶穌腳前聽道！',
    bookId: 'luk',
    chapterRef: '路加福音 10 章',
    studyNote: '馬大、馬利亞與弟弟拉撒路一家都是耶穌非常喜愛的親密朋友！',
  },
  {
    id: 'bond-isaac-rebekah',
    personA: '以撒',
    iconA: '🌿',
    personB: '利百加',
    iconB: '🏺',
    relationTag: '溫馨夫妻',
    clue: '在井旁熱心替十隻駱駝打水的勤快女子，遠行成為這位先祖的愛妻！',
    bookId: 'gen',
    chapterRef: '創世記 24 章',
    studyNote: '利百加的慷慨與勤勞打動人心，與以撒組成了充滿愛心的家庭！',
  },
  {
    id: 'bond-paul-timothy',
    personA: '保羅',
    iconA: '📜',
    personB: '提摩太',
    iconB: '🌱',
    relationTag: '傳道好搭檔',
    clue: '經驗豐富的使徒像父親般栽培這位年輕同工，寫了兩封暖心書信鼓勵他！',
    bookId: '1ti',
    chapterRef: '提摩太前書 1 章',
    studyNote: '提摩太從小跟外祖母羅以和母親友妮基學習聖經，長大成為保羅最信任的同工！',
  },
  {
    id: 'bond-peter-andrew',
    personA: '彼得',
    iconA: '🐟',
    personB: '安得烈',
    iconB: '⛵',
    relationTag: '漁夫兄弟',
    clue: '在加利利湖一起捕魚的親兄弟，弟弟一找到彌賽亞就立刻帶哥哥來見耶穌！',
    bookId: 'joh',
    chapterRef: '約翰福音 1 章',
    studyNote: '安得烈迫不及待與哥哥彼得分享好消息，兩兄弟一起成了耶穌的門徒！',
  },
  {
    id: 'bond-hannah-samuel',
    personA: '哈拿',
    iconA: '🙏',
    personB: '撒母耳',
    iconB: '🧥',
    relationTag: '敬虔母子',
    clue: '媽媽每年都親手縫製一件合身的小無袖外袍，帶到聖幕送給敬愛上帝的兒子！',
    bookId: '1sa',
    chapterRef: '撒母耳記上 2 章',
    studyNote: '撒母耳從小就在聖幕裡忠心服務，媽媽哈拿的愛與榜樣深深影響了他！',
  },
  {
    id: 'bond-esther-mordecai',
    personA: '以斯帖',
    iconA: '👑',
    personB: '末底改',
    iconB: '🛡️',
    relationTag: '互相扶持堂兄妹',
    clue: '像父親一樣細心撫養堂妹長大，在關鍵時刻彼此打氣保護同胞！',
    bookId: 'est',
    chapterRef: '以斯帖記 2、4 章',
    studyNote: '末底改悉心教導以斯帖，兩人在波斯王宮展現了非凡的勇氣與忠誠！',
  },
  {
    id: 'bond-noah-sons',
    personA: '挪亞',
    iconA: '🌈',
    personB: '閃、含、雅弗',
    iconB: '🪵',
    relationTag: '同心建方舟父子',
    clue: '父子齊心砍木塗焦油，花數十年攜手建造完成巨大的高脂木方舟！',
    bookId: 'gen',
    chapterRef: '創世記 6 章',
    studyNote: '挪亞與三個兒子齊心協作，全家 8 口安然度過大洪水！',
  },
  {
    id: 'bond-joseph-benjamin',
    personA: '約瑟',
    iconA: '🌾',
    personB: '便雅憫',
    iconB: '🤗',
    relationTag: '重逢親兄弟',
    clue: '在埃及相隔多年重逢時，哥哥激動地抱住最疼愛的親弟弟喜極而泣！',
    bookId: 'gen',
    chapterRef: '創世記 45 章',
    studyNote: '約瑟以寬恕與仁慈對待全家，讓一家人在埃及重新團圓！',
  },
];
