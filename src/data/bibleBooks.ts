export type BibleTestament = 'hebrew' | 'greek';

export type BibleBookCategory =
  | '摩西五經'
  | '歷史書'
  | '詩歌智慧書'
  | '先知書'
  | '福音書'
  | '使徒歷史與書信'
  | '啟示預言';

export interface BibleBook {
  id: string;
  order: number;
  name: string;
  testament: BibleTestament;
  category: BibleBookCategory;
  shortHint: string;
}

export const STUDY_BIBLE_INDEX_URL =
  'https://www.jw.org/cmn-hant/%E5%A4%9A%E5%AA%92%E9%AB%94%E5%9C%96%E6%9B%B8%E9%A4%A8/%E8%81%96%E7%B6%93/%E7%B2%BE%E8%AE%80%E6%9C%AC%E8%81%96%E7%B6%93/%E8%81%96%E7%B6%93%E5%8D%B7%E7%9B%AE/';

export function getStudyBibleBookUrl(bookName?: string): string {
  if (!bookName) return STUDY_BIBLE_INDEX_URL;
  return `${STUDY_BIBLE_INDEX_URL}${encodeURIComponent(bookName)}/`;
}

export const BIBLE_BOOKS: BibleBook[] = [
  // 希伯來語經卷（39 卷）
  { id: 'gen', order: 1, name: '創世記', testament: 'hebrew', category: '摩西五經', shortHint: '記載天地萬物的創造、挪亞方舟與亞伯拉罕等先祖故事' },
  { id: 'exo', order: 2, name: '出埃及記', testament: 'hebrew', category: '摩西五經', shortHint: '摩西帶領以色列人離開埃及、分開紅海並在西奈山領受律法' },
  { id: 'lev', order: 3, name: '利未記', testament: 'hebrew', category: '摩西五經', shortHint: '教導以色列人如何保持聖潔、愛人如己並正確崇拜上帝' },
  { id: 'num', order: 4, name: '民數記', testament: 'hebrew', category: '摩西五經', shortHint: '記錄以色列人在曠野旅程中的學習、信心與上帝的照顧' },
  { id: 'deu', order: 5, name: '申命記', testament: 'hebrew', category: '摩西五經', shortHint: '摩西在進入應許之地前重申上帝誡命，勉勵百姓全心愛上帝' },

  { id: 'jos', order: 6, name: '約書亞記', testament: 'hebrew', category: '歷史書', shortHint: '約書亞鼓起勇氣帶領百姓渡過約旦河，進入應許之地安居' },
  { id: 'jdg', order: 7, name: '士師記', testament: 'hebrew', category: '歷史書', shortHint: '記載底波拉、基甸等忠心士師在困難時期協助百姓回轉向善' },
  { id: 'rut', order: 8, name: '路得記', testament: 'hebrew', category: '歷史書', shortHint: '摩押女子路得忠貞照顧婆婆拿俄米，在伯利恆麥田蒙受祝福' },
  { id: '1sa', order: 9, name: '撒母耳記上', testament: 'hebrew', category: '歷史書', shortHint: '先知撒母耳從小服務，並膏立年輕牧羊人大衛成為未來君王' },
  { id: '2sa', order: 10, name: '撒母耳記下', testament: 'hebrew', category: '歷史書', shortHint: '記載大衛在耶路撒冷作王統治、保持謙卑悔改與對上帝忠誠' },
  { id: '1ki', order: 11, name: '列王紀上', testament: 'hebrew', category: '歷史書', shortHint: '所羅門求得超凡智慧並建造聖殿，先知以利亞堅定維護正確崇拜' },
  { id: '2ki', order: 12, name: '列王紀下', testament: 'hebrew', category: '歷史書', shortHint: '記載先知以利沙行奇蹟助人，以及猶大與以色列歷代君王歷史' },
  { id: '1ch', order: 13, name: '歷代志上', testament: 'hebrew', category: '歷史書', shortHint: '整理家譜與大衛籌備聖殿音樂與建築材料的熱心榜樣' },
  { id: '2ch', order: 14, name: '歷代志下', testament: 'hebrew', category: '歷史書', shortHint: '記錄所羅門奉獻聖殿與約沙法、希西家等良善君王的信心' },
  { id: 'ezr', order: 15, name: '以斯拉記', testament: 'hebrew', category: '歷史書', shortHint: '熟讀律法的抄經士以斯拉協助百姓返回家鄉並重建聖殿' },
  { id: 'neh', order: 16, name: '尼希米記', testament: 'hebrew', category: '歷史書', shortHint: '尼希米同心協力帶領百姓在短短 52 天內重修耶路撒冷城牆' },
  { id: 'est', order: 17, name: '以斯帖記', testament: 'hebrew', category: '歷史書', shortHint: '以斯帖王后充滿智慧與勇氣向國王建言，平安守護同胞' },

  { id: 'job', order: 18, name: '約伯記', testament: 'hebrew', category: '詩歌智慧書', shortHint: '約伯在連番考驗中依然堅守忠義，展現對造物主的深厚信任' },
  { id: 'psa', order: 19, name: '詩篇', testament: 'hebrew', category: '詩歌智慧書', shortHint: '收錄 150 首讚美、禱告與安慰人心的優美詩歌，多篇出自大衛' },
  { id: 'pro', order: 20, name: '箴言', testament: 'hebrew', category: '詩歌智慧書', shortHint: '滿載實用的日常生活智慧、好朋友相處與家庭幸福之道' },
  { id: 'ecc', order: 21, name: '傳道書', testament: 'hebrew', category: '詩歌智慧書', shortHint: '引導人看清人生真正有價值的事，學會知足與敬畏上帝' },
  { id: 'sng', order: 22, name: '雅歌', testament: 'hebrew', category: '詩歌智慧書', shortHint: '以優美田園詩歌頌揚純真、專一且堅定不移的愛情' },

  { id: 'isa', order: 23, name: '以賽亞書', testament: 'hebrew', category: '先知書', shortHint: '充滿希望的預言，描繪未來地球成為和平安樂樂園的美好前景' },
  { id: 'jer', order: 24, name: '耶利米書', testament: 'hebrew', category: '先知書', shortHint: '先知耶利米雖然年輕卻勇敢宣講真理，展現長久的忍耐' },
  { id: 'lam', order: 25, name: '耶利米哀歌', testament: 'hebrew', category: '先知書', shortHint: '五首抒情詩歌，在逆境中仍仰望上帝每天早晨更新的忠貞之愛' },
  { id: 'ezk', order: 26, name: '以西結書', testament: 'hebrew', category: '先知書', shortHint: '透過壯觀異象與生動比喻，強調純潔崇拜與重新振作的希望' },
  { id: 'dan', order: 27, name: '但以理書', testament: 'hebrew', category: '先知書', shortHint: '但以理在巴比倫堅守禱告習慣、解開夢境並在獅子坑平安無恙' },
  { id: 'hos', order: 28, name: '何西阿書', testament: 'hebrew', category: '先知書', shortHint: '以深情比喻展現上帝樂意寬恕、期待人誠心回轉的溫暖慈悲' },
  { id: 'jol', order: 29, name: '約珥書', testament: 'hebrew', category: '先知書', shortHint: '勉勵人人誠心親近上帝，並預告聖靈將傾注在男女老幼身上' },
  { id: 'amo', order: 30, name: '阿摩司書', testament: 'hebrew', category: '先知書', shortHint: '牧羊人阿摩司呼籲社會重視公平正義，真心關懷弱勢鄰人' },
  { id: 'oba', order: 31, name: '俄巴底亞書', testament: 'hebrew', category: '先知書', shortHint: '希伯來語經卷最短的一卷，提醒人們要展現手足關愛而非傲慢' },
  { id: 'jon', order: 32, name: '約拿書', testament: 'hebrew', category: '先知書', shortHint: '約拿經歷大魚奇遇後前往尼尼微傳信，學會體會上帝的憐憫' },
  { id: 'mic', order: 33, name: '彌迦書', testament: 'hebrew', category: '先知書', shortHint: '指出上帝期許人行公正、愛仁慈，並謙虛地與上帝同行' },
  { id: 'nah', order: 34, name: '那鴻書', testament: 'hebrew', category: '先知書', shortHint: '安慰受壓迫的人民，保證上帝是患難中可靠的避難所' },
  { id: 'hab', order: 35, name: '哈巴谷書', testament: 'hebrew', category: '先知書', shortHint: '教導人在困惑中耐心等候上帝，憑著信心依然能充滿喜樂' },
  { id: 'zep', order: 36, name: '西番雅書', testament: 'hebrew', category: '先知書', shortHint: '鼓勵謙和的人尋求正義與柔和，並預告各國人民將團結同心' },
  { id: 'hag', order: 37, name: '哈該書', testament: 'hebrew', category: '先知書', shortHint: '提醒百姓把重要的屬靈目標放首位，激勵大家恢復熱心' },
  { id: 'zec', order: 38, name: '撒迦利亞書', testament: 'hebrew', category: '先知書', shortHint: '透過一連串鼓舞人心的夜間異象，強調要彼此說真話、愛和平' },
  { id: 'mal', order: 39, name: '瑪拉基書', testament: 'hebrew', category: '先知書', shortHint: '希伯來語經卷最後一卷，鼓勵人把最好的獻給上帝並珍惜婚姻家庭' },

  // 希臘語經卷（27 卷）
  { id: 'mat', order: 40, name: '馬太福音', testament: 'greek', category: '福音書', shortHint: '收錄登山寶訓、主禱文與許多生動比喻，介紹天上的王國' },
  { id: 'mrk', order: 41, name: '馬可福音', testament: 'greek', category: '福音書', shortHint: '節奏明快地記錄耶穌四處關懷民眾、醫治病患與行奇蹟的事跡' },
  { id: 'luk', order: 42, name: '路加福音', testament: 'greek', category: '福音書', shortHint: '醫生路加細緻查考並記錄良善撒馬利亞人、浪子回頭等溫暖比喻' },
  { id: 'joh', order: 43, name: '約翰福音', testament: 'greek', category: '福音書', shortHint: '深刻描寫耶穌的愛心、謙卑替門徒洗腳與成為「好牧人」的教導' },

  { id: 'act', order: 44, name: '使徒行傳', testament: 'greek', category: '使徒歷史與書信', shortHint: '記錄五旬節後彼得、保羅等門徒團結合作、揚帆各地傳播好消息' },
  { id: 'rom', order: 45, name: '羅馬書', testament: 'greek', category: '使徒歷史與書信', shortHint: '保羅論述上帝的慈悲不偏心，鼓勵大家以善勝惡、彼此和睦' },
  { id: '1co', order: 46, name: '哥林多前書', testament: 'greek', category: '使徒歷史與書信', shortHint: '包含著名的「愛的真諦」第 13 章，教導會眾保持團結與秩序' },
  { id: '2co', order: 47, name: '哥林多後書', testament: 'greek', category: '使徒歷史與書信', shortHint: '保羅分享在困境中蒙受安慰的經歷，並鼓勵甘心樂意地施與助人' },
  { id: 'gal', order: 48, name: '加拉太書', testament: 'greek', category: '使徒歷史與書信', shortHint: '列出愛心、喜樂、和平、仁慈、溫和、自制等九種美好「聖靈果實」' },
  { id: 'eph', order: 49, name: '以弗所書', testament: 'greek', category: '使徒歷史與書信', shortHint: '教導夫妻相愛、兒女孝敬父母，並穿戴保護信心的屬靈盔甲' },
  { id: 'php', order: 50, name: '腓立比書', testament: 'greek', category: '使徒歷史與書信', shortHint: '洋溢喜樂的書信，鼓勵人凡事禱告感恩，常思念真實美好的事' },
  { id: 'col', order: 51, name: '歌羅西書', testament: 'greek', category: '使徒歷史與書信', shortHint: '提醒大家穿上憐恤、仁慈、謙卑與寬恕，用愛心把彼此緊密聯繫' },
  { id: '1th', order: 52, name: '帖撒羅尼迦前書', testament: 'greek', category: '使徒歷史與書信', shortHint: '保羅稱讚年輕會眾的愛心與勤奮，鼓勵彼此不斷安慰鼓勵' },
  { id: '2th', order: 53, name: '帖撒羅尼迦後書', testament: 'greek', category: '使徒歷史與書信', shortHint: '教導信徒保持頭腦冷靜、勤勉工作，行善永不放棄' },
  { id: '1ti', order: 54, name: '提摩太前書', testament: 'greek', category: '使徒歷史與書信', shortHint: '保羅親切指導年輕同工提摩太如何在言行、愛心與信心上作榜樣' },
  { id: '2ti', order: 55, name: '提摩太後書', testament: 'greek', category: '使徒歷史與書信', shortHint: '保羅勉勵提摩太牢記從小學習的聖經真理，堅定走完信心賽程' },
  { id: 'tit', order: 56, name: '提多書', testament: 'greek', category: '使徒歷史與書信', shortHint: '鼓勵各年齡層的信徒在生活中展現良善品行、處事合理溫和' },
  { id: 'phm', order: 57, name: '腓利門書', testament: 'greek', category: '使徒歷史與書信', shortHint: '保羅以充滿同理心的口吻寫短箋，請求腓利門如親兄弟般接納阿尼西謀' },
  { id: 'heb', order: 58, name: '希伯來書', testament: 'greek', category: '使徒歷史與書信', shortHint: '第 11 章猶如「信心名人堂」，讚揚挪亞、亞伯拉罕、摩西等眾多榜樣' },
  { id: 'jas', order: 59, name: '雅各書', testament: 'greek', category: '使徒歷史與書信', shortHint: '強調快快聽、慢慢說、控制舌頭，並用實際行動表現真誠的信心' },
  { id: '1pe', order: 60, name: '彼得前書', testament: 'greek', category: '使徒歷史與書信', shortHint: '使徒彼得鼓勵大家把一切憂慮卸給上帝，因上帝時刻關心我們' },
  { id: '2pe', order: 61, name: '彼得後書', testament: 'greek', category: '使徒歷史與書信', shortHint: '提醒人不斷培養知識、自制與親愛弟兄之情，盼望正義的新世界' },
  { id: '1jn', order: 62, name: '約翰一書', testament: 'greek', category: '使徒歷史與書信', shortHint: '闡明「上帝就是愛」，鼓勵人不只在言語上，更要在行動中相愛' },
  { id: '2jn', order: 63, name: '約翰二書', testament: 'greek', category: '使徒歷史與書信', shortHint: '鼓勵信徒持續走在真理與彼此相愛的道路上，遠離虛假教導' },
  { id: '3jn', order: 64, name: '約翰三書', testament: 'greek', category: '使徒歷史與書信', shortHint: '稱讚該猶熱心款待遠道而來的弟兄，鼓勵人多多效法良善榜樣' },
  { id: 'jud', order: 65, name: '猶大書', testament: 'greek', category: '使徒歷史與書信', shortHint: '勉勵大家在神聖的信仰上強化自己，常懷憐憫並留在上帝的愛裡' },

  { id: 'rev', order: 66, name: '啟示錄', testament: 'greek', category: '啟示預言', shortHint: '以壯麗象徵應許上帝將擦去所有眼淚，帶來沒有痛苦與悲傷的新天地' },
];

export const BIBLE_BOOKS_BY_ID: Record<string, BibleBook> = Object.fromEntries(
  BIBLE_BOOKS.map((b) => [b.id, b]),
);
