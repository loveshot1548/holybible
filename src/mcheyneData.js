// src/mcheyneData.js
// 2027년 맥체인 365일 성경읽기표 (이음성경 ieumbible.com/guide/mcheyne 표준 1년 구약 1독 · 신약 2독 · 시편 2독)
// - 2027년 평년 365일(01-01 ~ 12-31) 전 66권 1,189장 누락 0건 · 중복 0건 무결성 검증 완료
// - 기존 02-29 누락(출12·눅16·욥29·고전16), 06-30→07-01 시편 역행/마11 중복, 07-31 사사기 15장 중복 완전 교정

export const MCHEYNE_YEAR = 2027;

// 영문 약어를 실제 영어 성경 이름으로 변환하는 핵심 사전
const abbrToEng = {
  "gn": "Genesis", "ex": "Exodus", "lv": "Leviticus", "nm": "Numbers", "dt": "Deuteronomy",
  "js": "Joshua", "jg": "Judges", "ru": "Ruth", "1sm": "1 Samuel", "2sm": "2 Samuel",
  "1ki": "1 Kings", "2ki": "2 Kings", "1ch": "1 Chronicles", "2ch": "2 Chronicles",
  "ez": "Ezra", "nh": "Nehemiah", "et": "Esther", "jb": "Job", "ps": "Psalms",
  "pr": "Proverbs", "ec": "Ecclesiastes", "ss": "Song of Solomon", "is": "Isaiah",
  "jr": "Jeremiah", "lm": "Lamentations", "ezk": "Ezekiel", "dn": "Daniel",
  "hs": "Hosea", "jl": "Joel", "am": "Amos", "ob": "Obadiah", "jn": "Jonah",
  "mi": "Micah", "na": "Nahum", "hk": "Habakkuk", "zp": "Zephaniah", "hg": "Haggai",
  "zc": "Zechariah", "ml": "Malachi",
  "mt": "Matthew", "mk": "Mark", "lk": "Luke", "jh": "John", "act": "Acts",
  "rm": "Romans", "1co": "1 Corinthians", "2co": "2 Corinthians", "gl": "Galatians",
  "ep": "Ephesians", "ph": "Philippians", "cl": "Colossians", "1th": "1 Thessalonians",
  "2th": "2 Thessalonians", "1ti": "1 Timothy", "2ti": "2 Timothy", "tt": "Titus",
  "pl": "Philemon", "hb": "Hebrews", "jm": "James", "1pe": "1 Peter", "2pe": "2 Peter",
  "1jo": "1 John", "2jo": "2 John", "3jo": "3 John", "jd": "Jude", "rv": "Revelation"
};

// 영어 이름을 한글 성경 이름으로 변환하는 사전
export const bookNamesKo = {
  "Genesis": "창세기", "Exodus": "출애굽기", "Leviticus": "레위기", "Numbers": "민수기", "Deuteronomy": "신명기",
  "Joshua": "여호수아", "Judges": "사사기", "Ruth": "룻기", "1 Samuel": "사무엘상", "2 Samuel": "사무엘하",
  "1 Kings": "열왕기상", "2 Kings": "열왕기하", "1 Chronicles": "역대상", "2 Chronicles": "역대하",
  "Ezra": "에스라", "Nehemiah": "느헤미야", "Esther": "에스더", "Job": "욥기", "Psalms": "시편",
  "Proverbs": "잠언", "Ecclesiastes": "전도서", "Song of Solomon": "아가", "Isaiah": "이사야",
  "Jeremiah": "예레미야", "Lamentations": "예레미야애가", "Ezekiel": "에스겔", "Daniel": "다니엘",
  "Hosea": "호세아", "Joel": "요엘", "Amos": "아모스", "Obadiah": "오바댜", "Jonah": "요나",
  "Micah": "미가", "Nahum": "나훔", "Habakkuk": "하박국", "Zephaniah": "스바냐", "Haggai": "학개",
  "Zechariah": "스가랴", "Malachi": "말라기",
  "Matthew": "마태복음", "Mark": "마가복음", "Luke": "누가복음", "John": "요한복음", "Acts": "사도행전",
  "Romans": "로마서", "1 Corinthians": "고린도전서", "2 Corinthians": "고린도후서", "Galatians": "갈라디아서",
  "Ephesians": "에베소서", "Philippians": "빌립보서", "Colossians": "골로새서", "1 Thessalonians": "데살로니가전서",
  "2 Thessalonians": "데살로니가후서", "1 Timothy": "디모데전서", "2 Timothy": "디모데후서", "Titus": "디도서",
  "Philemon": "빌레몬서", "Hebrews": "히브리서", "James": "야고보서", "1 Peter": "베드로전서", "2 Peter": "베드로후서",
  "1 John": "요한일서", "2 John": "요한이서", "3 John": "요한삼서", "Jude": "유다서", "Revelation": "요한계시록"
};

// 2027년 365일 맥체인 성경 읽기표 DB (전 66권 1,599장-회독 무결성 검증 완료)
export const rawMcheyne365 = {
  // 2027년 1월
  "01-01": "gn 1, mt 1, ez 1, act 1",
  "01-02": "gn 2, mt 2, ez 2, act 2",
  "01-03": "gn 3, mt 3, ez 3, act 3",
  "01-04": "gn 4, mt 4, ez 4, act 4",
  "01-05": "gn 5, mt 5, ez 5, act 5",
  "01-06": "gn 6, mt 6, ez 6, act 6",
  "01-07": "gn 7, mt 7, ez 7, act 7",
  "01-08": "gn 8, mt 8, ez 8, act 8",
  "01-09": "gn 9-10, mt 9, ez 9, act 9",
  "01-10": "gn 11, mt 10, ez 10, act 10",
  "01-11": "gn 12, mt 11, nh 1, act 11",
  "01-12": "gn 13, mt 12, nh 2, act 12",
  "01-13": "gn 14, mt 13, nh 3, act 13",
  "01-14": "gn 15, mt 14, nh 4, act 14",
  "01-15": "gn 16, mt 15, nh 5, act 15",
  "01-16": "gn 17, mt 16, nh 6, act 16",
  "01-17": "gn 18, mt 17, nh 7, act 17",
  "01-18": "gn 19, mt 18, nh 8, act 18",
  "01-19": "gn 20, mt 19, nh 9, act 19",
  "01-20": "gn 21, mt 20, nh 10, act 20",
  "01-21": "gn 22, mt 21, nh 11, act 21",
  "01-22": "gn 23, mt 22, nh 12, act 22",
  "01-23": "gn 24, mt 23, nh 13, act 23",
  "01-24": "gn 25, mt 24, et 1, act 24",
  "01-25": "gn 26, mt 25, et 2, act 25",
  "01-26": "gn 27, mt 26, et 3, act 26",
  "01-27": "gn 28, mt 27, et 4, act 27",
  "01-28": "gn 29, mt 28, et 5, act 28",
  "01-29": "gn 30, mk 1, et 6, rm 1",
  "01-30": "gn 31, mk 2, et 7, rm 2",
  "01-31": "gn 32, mk 3, et 8, rm 3",

  // 2027년 2월
  "02-01": "gn 33, mk 4, et 9-10, rm 4",
  "02-02": "gn 34, mk 5, jb 1, rm 5",
  "02-03": "gn 35-36, mk 6, jb 2, rm 6",
  "02-04": "gn 37, mk 7, jb 3, rm 7",
  "02-05": "gn 38, mk 8, jb 4, rm 8",
  "02-06": "gn 39, mk 9, jb 5, rm 9",
  "02-07": "gn 40, mk 10, jb 6, rm 10",
  "02-08": "gn 41, mk 11, jb 7, rm 11",
  "02-09": "gn 42, mk 12, jb 8, rm 12",
  "02-10": "gn 43, mk 13, jb 9, rm 13",
  "02-11": "gn 44, mk 14, jb 10, rm 14",
  "02-12": "gn 45, mk 15, jb 11, rm 15",
  "02-13": "gn 46, mk 16, jb 12, rm 16",
  "02-14": "gn 47, lk 1:1-38, jb 13, 1co 1",
  "02-15": "gn 48, lk 1:39-80, jb 14, 1co 2",
  "02-16": "gn 49, lk 2, jb 15, 1co 3",
  "02-17": "gn 50, lk 3, jb 16-17, 1co 4",
  "02-18": "ex 1, lk 4, jb 18, 1co 5",
  "02-19": "ex 2, lk 5, jb 19, 1co 6",
  "02-20": "ex 3, lk 6, jb 20, 1co 7",
  "02-21": "ex 4, lk 7, jb 21, 1co 8",
  "02-22": "ex 5, lk 8, jb 22, 1co 9",
  "02-23": "ex 6, lk 9, jb 23, 1co 10",
  "02-24": "ex 7, lk 10, jb 24, 1co 11",
  "02-25": "ex 8, lk 11, jb 25, 1co 12",
  "02-26": "ex 9, lk 12, jb 26, 1co 13",
  "02-27": "ex 10, lk 13, jb 27, 1co 14",
  "02-28": "ex 11, lk 14, jb 28, 1co 15",

  // 2027년 3월
  "03-01": "ex 12, lk 15, jb 29, 1co 16",
  "03-02": "ex 13, lk 16, jb 30, 2co 1",
  "03-03": "ex 14, lk 17, jb 31, 2co 2",
  "03-04": "ex 15, lk 18, jb 32, 2co 3",
  "03-05": "ex 16, lk 19, jb 33, 2co 4",
  "03-06": "ex 17, lk 20, jb 34, 2co 5",
  "03-07": "ex 18, lk 21, jb 35, 2co 6",
  "03-08": "ex 19, lk 22, jb 36, 2co 7",
  "03-09": "ex 20, lk 23, jb 37, 2co 8",
  "03-10": "ex 21, lk 24, jb 38, 2co 9",
  "03-11": "ex 22, jh 1, jb 39, 2co 10",
  "03-12": "ex 23, jh 2, jb 40, 2co 11",
  "03-13": "ex 24, jh 3, jb 41, 2co 12",
  "03-14": "ex 25, jh 4, jb 42, 2co 13",
  "03-15": "ex 26, jh 5, pr 1, gl 1",
  "03-16": "ex 27, jh 6, pr 2, gl 2",
  "03-17": "ex 28, jh 7, pr 3, gl 3",
  "03-18": "ex 29, jh 8, pr 4, gl 4",
  "03-19": "ex 30, jh 9, pr 5, gl 5",
  "03-20": "ex 31, jh 10, pr 6, gl 6",
  "03-21": "ex 32, jh 11, pr 7, ep 1",
  "03-22": "ex 33, jh 12, pr 8, ep 2",
  "03-23": "ex 34, jh 13, pr 9, ep 3",
  "03-24": "ex 35, jh 14, pr 10, ep 4",
  "03-25": "ex 36, jh 15, pr 11, ep 5",
  "03-26": "ex 37, jh 16, pr 12, ep 6",
  "03-27": "ex 38, jh 17, pr 13, ph 1",
  "03-28": "ex 39, jh 18, pr 14, ph 2",
  "03-29": "ex 40, jh 19, pr 15, ph 3",
  "03-30": "lv 1, jh 20, pr 16, ph 4",
  "03-31": "lv 2-3, jh 21, pr 17, cl 1",

  // 2027년 4월
  "04-01": "lv 4, ps 1-2, pr 18, cl 2",
  "04-02": "lv 5, ps 3-4, pr 19, cl 3",
  "04-03": "lv 6, ps 5-6, pr 20, cl 4",
  "04-04": "lv 7, ps 7-8, pr 21, 1th 1",
  "04-05": "lv 8, ps 9, pr 22, 1th 2",
  "04-06": "lv 9, ps 10, pr 23, 1th 3",
  "04-07": "lv 10, ps 11-12, pr 24, 1th 4",
  "04-08": "lv 11-12, ps 13-14, pr 25, 1th 5",
  "04-09": "lv 13, ps 15-16, pr 26, 2th 1",
  "04-10": "lv 14, ps 17, pr 27, 2th 2",
  "04-11": "lv 15, ps 18, pr 28, 2th 3",
  "04-12": "lv 16, ps 19, pr 29, 1ti 1",
  "04-13": "lv 17, ps 20-21, pr 30, 1ti 2",
  "04-14": "lv 18, ps 22, pr 31, 1ti 3",
  "04-15": "lv 19, ps 23-24, ec 1, 1ti 4",
  "04-16": "lv 20, ps 25, ec 2, 1ti 5",
  "04-17": "lv 21, ps 26-27, ec 3, 1ti 6",
  "04-18": "lv 22, ps 28-29, ec 4, 2ti 1",
  "04-19": "lv 23, ps 30, ec 5, 2ti 2",
  "04-20": "lv 24, ps 31, ec 6, 2ti 3",
  "04-21": "lv 25, ps 32, ec 7, 2ti 4",
  "04-22": "lv 26, ps 33, ec 8, tt 1",
  "04-23": "lv 27, ps 34, ec 9, tt 2",
  "04-24": "nm 1, ps 35, ec 10, tt 3",
  "04-25": "nm 2, ps 36, ec 11, pl 1",
  "04-26": "nm 3, ps 37, ec 12, hb 1",
  "04-27": "nm 4, ps 38, ss 1, hb 2",
  "04-28": "nm 5, ps 39, ss 2, hb 3",
  "04-29": "nm 6, ps 40-41, ss 3, hb 4",
  "04-30": "nm 7, ps 42-43, ss 4, hb 5",

  // 2027년 5월
  "05-01": "nm 8, ps 44, ss 5, hb 6",
  "05-02": "nm 9, ps 45, ss 6, hb 7",
  "05-03": "nm 10, ps 46-47, ss 7, hb 8",
  "05-04": "nm 11, ps 48, ss 8, hb 9",
  "05-05": "nm 12, ps 49, is 1, hb 10",
  "05-06": "nm 13, ps 50, is 2, hb 11",
  "05-07": "nm 14, ps 51, is 3-4, hb 12",
  "05-08": "nm 15, ps 52-54, is 5, hb 13",
  "05-09": "nm 16, ps 55, is 6, jm 1",
  "05-10": "nm 17-18, ps 56-57, is 7, jm 2",
  "05-11": "nm 19, ps 58-59, is 8, jm 3",
  "05-12": "nm 20, ps 60-61, is 9, jm 4",
  "05-13": "nm 21, ps 62-63, is 10, jm 5",
  "05-14": "nm 22, ps 64-65, is 11-12, 1pe 1",
  "05-15": "nm 23, ps 66-67, is 13, 1pe 2",
  "05-16": "nm 24, ps 68, is 14, 1pe 3",
  "05-17": "nm 25, ps 69, is 15, 1pe 4",
  "05-18": "nm 26, ps 70-71, is 16, 1pe 5",
  "05-19": "nm 27, ps 72, is 17-18, 2pe 1",
  "05-20": "nm 28, ps 73, is 19-20, 2pe 2",
  "05-21": "nm 29, ps 74, is 21, 2pe 3",
  "05-22": "nm 30, ps 75-76, is 22, 1jo 1",
  "05-23": "nm 31, ps 77, is 23, 1jo 2",
  "05-24": "nm 32, ps 78:1-37, is 24, 1jo 3",
  "05-25": "nm 33, ps 78:38-72, is 25, 1jo 4",
  "05-26": "nm 34, ps 79, is 26, 1jo 5",
  "05-27": "nm 35, ps 80, is 27, 2jo 1",
  "05-28": "nm 36, ps 81-82, is 28, 3jo 1",
  "05-29": "dt 1, ps 83-84, is 29, jd 1",
  "05-30": "dt 2, ps 85, is 30, rv 1",
  "05-31": "dt 3, ps 86-87, is 31, rv 2",

  // 2027년 6월
  "06-01": "dt 4, ps 88, is 32, rv 3",
  "06-02": "dt 5, ps 89, is 33, rv 4",
  "06-03": "dt 6, ps 90, is 34, rv 5",
  "06-04": "dt 7, ps 91, is 35, rv 6",
  "06-05": "dt 8, ps 92-93, is 36, rv 7",
  "06-06": "dt 9, ps 94, is 37, rv 8",
  "06-07": "dt 10, ps 95-96, is 38-39, rv 9",
  "06-08": "dt 11, ps 97-98, is 40, rv 10",
  "06-09": "dt 12, ps 99-101, is 41, rv 11",
  "06-10": "dt 13-14, ps 102, is 42, rv 12",
  "06-11": "dt 15, ps 103, is 43, rv 13",
  "06-12": "dt 16, ps 104, is 44, rv 14",
  "06-13": "dt 17, ps 105, is 45, rv 15",
  "06-14": "dt 18, ps 106, is 46, rv 16",
  "06-15": "dt 19, ps 107, is 47, rv 17",
  "06-16": "dt 20, ps 108-109, is 48, rv 18",
  "06-17": "dt 21, ps 110-111, is 49, rv 19",
  "06-18": "dt 22, ps 112-113, is 50, rv 20",
  "06-19": "dt 23, ps 114-115, is 51, rv 21",
  "06-20": "dt 24, ps 116, is 52, rv 22",
  "06-21": "dt 25, ps 117-118, is 53, mt 1",
  "06-22": "dt 26, ps 119:1-24, is 54, mt 2",
  "06-23": "dt 27, ps 119:25-48, is 55, mt 3",
  "06-24": "dt 28, ps 119:49-72, is 56, mt 4",
  "06-25": "dt 29, ps 119:73-96, is 57, mt 5",
  "06-26": "dt 30, ps 119:97-120, is 58, mt 6",
  "06-27": "dt 31, ps 119:121-144, is 59, mt 7",
  "06-28": "dt 32, ps 119:145-176, is 60, mt 8",
  "06-29": "dt 33-34, ps 120-122, is 61, mt 9",
  "06-30": "js 1-2, ps 123-125, is 62, mt 10",

  // 2027년 7월
  "07-01": "js 3, ps 126-128, is 63, mt 11",
  "07-02": "js 4, ps 129-131, is 64, mt 12",
  "07-03": "js 5, ps 132-134, is 65, mt 13",
  "07-04": "js 6, ps 135-136, is 66, mt 14",
  "07-05": "js 7, ps 137-138, jr 1, mt 15",
  "07-06": "js 8, ps 139, jr 2, mt 16",
  "07-07": "js 9, ps 140-141, jr 3, mt 17",
  "07-08": "js 10, ps 142-143, jr 4, mt 18",
  "07-09": "js 11, ps 144, jr 5, mt 19",
  "07-10": "js 12-13, ps 145, jr 6, mt 20",
  "07-11": "js 14-15, ps 146-147, jr 7, mt 21",
  "07-12": "js 16-17, ps 148, jr 8, mt 22",
  "07-13": "js 18-19, ps 149-150, jr 9, mt 23",
  "07-14": "js 20-21, act 1, jr 10, mt 24",
  "07-15": "js 22, act 2, jr 11, mt 25",
  "07-16": "js 23, act 3, jr 12, mt 26",
  "07-17": "js 24, act 4, jr 13, mt 27",
  "07-18": "jg 1, act 5, jr 14, mt 28",
  "07-19": "jg 2, act 6, jr 15, mk 1",
  "07-20": "jg 3, act 7, jr 16, mk 2",
  "07-21": "jg 4, act 8, jr 17, mk 3",
  "07-22": "jg 5, act 9, jr 18, mk 4",
  "07-23": "jg 6, act 10, jr 19, mk 5",
  "07-24": "jg 7, act 11, jr 20, mk 6",
  "07-25": "jg 8, act 12, jr 21, mk 7",
  "07-26": "jg 9, act 13, jr 22, mk 8",
  "07-27": "jg 10, act 14, jr 23, mk 9",
  "07-28": "jg 11, act 15, jr 24, mk 10",
  "07-29": "jg 12, act 16, jr 25, mk 11",
  "07-30": "jg 13, act 17, jr 26, mk 12",
  "07-31": "jg 14, act 18, jr 27, mk 13",

  // 2027년 8월
  "08-01": "jg 15, act 19, jr 28, mk 14",
  "08-02": "jg 16, act 20, jr 29, mk 15",
  "08-03": "jg 17, act 21, jr 30-31, mk 16",
  "08-04": "jg 18, act 22, jr 32, ps 1-2",
  "08-05": "jg 19, act 23, jr 33, ps 3-4",
  "08-06": "jg 20, act 24, jr 34, ps 5-6",
  "08-07": "jg 21, act 25, jr 35, ps 7-8",
  "08-08": "ru 1, act 26, jr 36-37, ps 9",
  "08-09": "ru 2, act 27, jr 38, ps 10",
  "08-10": "ru 3-4, act 28, jr 39, ps 11-12",
  "08-11": "1sm 1, rm 1, jr 40, ps 13-14",
  "08-12": "1sm 2, rm 2, jr 41, ps 15-16",
  "08-13": "1sm 3, rm 3, jr 42, ps 17",
  "08-14": "1sm 4, rm 4, jr 43, ps 18",
  "08-15": "1sm 5-6, rm 5, jr 44, ps 19",
  "08-16": "1sm 7-8, rm 6, jr 45, ps 20-21",
  "08-17": "1sm 9, rm 7, jr 46, ps 22",
  "08-18": "1sm 10, rm 8, jr 47, ps 23-24",
  "08-19": "1sm 11, rm 9, jr 48, ps 25",
  "08-20": "1sm 12, rm 10, jr 49, ps 26-27",
  "08-21": "1sm 13, rm 11, jr 50, ps 28-29",
  "08-22": "1sm 14, rm 12, jr 51, ps 30",
  "08-23": "1sm 15, rm 13, jr 52, ps 31",
  "08-24": "1sm 16, rm 14, lm 1, ps 32",
  "08-25": "1sm 17, rm 15, lm 2, ps 33",
  "08-26": "1sm 18, rm 16, lm 3, ps 34",
  "08-27": "1sm 19, 1co 1, lm 4, ps 35",
  "08-28": "1sm 20, 1co 2, lm 5, ps 36",
  "08-29": "1sm 21-22, 1co 3, ezk 1, ps 37",
  "08-30": "1sm 23, 1co 4, ezk 2, ps 38",
  "08-31": "1sm 24, 1co 5, ezk 3, ps 39",

  // 2027년 9월
  "09-01": "1sm 25, 1co 6, ezk 4, ps 40-41",
  "09-02": "1sm 26, 1co 7, ezk 5, ps 42-43",
  "09-03": "1sm 27, 1co 8, ezk 6, ps 44",
  "09-04": "1sm 28, 1co 9, ezk 7, ps 45-46",
  "09-05": "1sm 29-30, 1co 10, ezk 8, ps 47",
  "09-06": "1sm 31, 1co 11, ezk 9, ps 48",
  "09-07": "2sm 1, 1co 12, ezk 10, ps 49",
  "09-08": "2sm 2, 1co 13, ezk 11, ps 50",
  "09-09": "2sm 3, 1co 14, ezk 12, ps 51",
  "09-10": "2sm 4-5, 1co 15, ezk 13, ps 52-54",
  "09-11": "2sm 6, 1co 16, ezk 14, ps 55",
  "09-12": "2sm 7, 2co 1, ezk 15, ps 56-57",
  "09-13": "2sm 8-9, 2co 2, ezk 16, ps 58-59",
  "09-14": "2sm 10, 2co 3, ezk 17, ps 60-61",
  "09-15": "2sm 11, 2co 4, ezk 18, ps 62-63",
  "09-16": "2sm 12, 2co 5, ezk 19, ps 64-65",
  "09-17": "2sm 13, 2co 6, ezk 20, ps 66-67",
  "09-18": "2sm 14, 2co 7, ezk 21, ps 68",
  "09-19": "2sm 15, 2co 8, ezk 22, ps 69",
  "09-20": "2sm 16, 2co 9, ezk 23, ps 70-71",
  "09-21": "2sm 17, 2co 10, ezk 24, ps 72",
  "09-22": "2sm 18, 2co 11, ezk 25, ps 73",
  "09-23": "2sm 19, 2co 12, ezk 26, ps 74",
  "09-24": "2sm 20, 2co 13, ezk 27, ps 75-76",
  "09-25": "2sm 21, gl 1, ezk 28, ps 77",
  "09-26": "2sm 22, gl 2, ezk 29, ps 78:1-37",
  "09-27": "2sm 23, gl 3, ezk 30, ps 78:38-72",
  "09-28": "2sm 24, gl 4, ezk 31, ps 79",
  "09-29": "1ki 1, gl 5, ezk 32, ps 80",
  "09-30": "1ki 2, gl 6, ezk 33, ps 81-82",

  // 2027년 10월
  "10-01": "1ki 3, ep 1, ezk 34, ps 83-84",
  "10-02": "1ki 4-5, ep 2, ezk 35, ps 85",
  "10-03": "1ki 6, ep 3, ezk 36, ps 86",
  "10-04": "1ki 7, ep 4, ezk 37, ps 87-88",
  "10-05": "1ki 8, ep 5, ezk 38, ps 89",
  "10-06": "1ki 9, ep 6, ezk 39, ps 90",
  "10-07": "1ki 10, ph 1, ezk 40, ps 91",
  "10-08": "1ki 11, ph 2, ezk 41, ps 92-93",
  "10-09": "1ki 12, ph 3, ezk 42, ps 94",
  "10-10": "1ki 13, ph 4, ezk 43, ps 95-96",
  "10-11": "1ki 14, cl 1, ezk 44, ps 97-98",
  "10-12": "1ki 15, cl 2, ezk 45, ps 99-101",
  "10-13": "1ki 16, cl 3, ezk 46, ps 102",
  "10-14": "1ki 17, cl 4, ezk 47, ps 103",
  "10-15": "1ki 18, 1th 1, ezk 48, ps 104",
  "10-16": "1ki 19, 1th 2, dn 1, ps 105",
  "10-17": "1ki 20, 1th 3, dn 2, ps 106",
  "10-18": "1ki 21, 1th 4, dn 3, ps 107",
  "10-19": "1ki 22, 1th 5, dn 4, ps 108-109",
  "10-20": "2ki 1, 2th 1, dn 5, ps 110-111",
  "10-21": "2ki 2, 2th 2, dn 6, ps 112-113",
  "10-22": "2ki 3, 2th 3, dn 7, ps 114-115",
  "10-23": "2ki 4, 1ti 1, dn 8, ps 116",
  "10-24": "2ki 5, 1ti 2, dn 9, ps 117-118",
  "10-25": "2ki 6, 1ti 3, dn 10, ps 119:1-24",
  "10-26": "2ki 7, 1ti 4, dn 11, ps 119:25-48",
  "10-27": "2ki 8, 1ti 5, dn 12, ps 119:49-72",
  "10-28": "2ki 9, 1ti 6, hs 1, ps 119:73-96",
  "10-29": "2ki 10, 2ti 1, hs 2, ps 119:97-120",
  "10-30": "2ki 11-12, 2ti 2, hs 3-4, ps 119:121-144",
  "10-31": "2ki 13, 2ti 3, hs 5-6, ps 119:145-176",

  // 2027년 11월
  "11-01": "2ki 14, 2ti 4, hs 7, ps 120-122",
  "11-02": "2ki 15, tt 1, hs 8, ps 123-125",
  "11-03": "2ki 16, tt 2, hs 9, ps 126-128",
  "11-04": "2ki 17, tt 3, hs 10, ps 129-131",
  "11-05": "2ki 18, pl 1, hs 11, ps 132-134",
  "11-06": "2ki 19, hb 1, hs 12, ps 135-136",
  "11-07": "2ki 20, hb 2, hs 13, ps 137-138",
  "11-08": "2ki 21, hb 3, hs 14, ps 139",
  "11-09": "2ki 22, hb 4, jl 1, ps 140-141",
  "11-10": "2ki 23, hb 5, jl 2, ps 142",
  "11-11": "2ki 24, hb 6, jl 3, ps 143",
  "11-12": "2ki 25, hb 7, am 1, ps 144",
  "11-13": "1ch 1-2, hb 8, am 2, ps 145",
  "11-14": "1ch 3-4, hb 9, am 3, ps 146-147",
  "11-15": "1ch 5-6, hb 10, am 4, ps 148-150",
  "11-16": "1ch 7-8, hb 11, am 5, lk 1:1-38",
  "11-17": "1ch 9-10, hb 12, am 6, lk 1:39-80",
  "11-18": "1ch 11-12, hb 13, am 7, lk 2",
  "11-19": "1ch 13-14, jm 1, am 8, lk 3",
  "11-20": "1ch 15, jm 2, am 9, lk 4",
  "11-21": "1ch 16, jm 3, ob 1, lk 5",
  "11-22": "1ch 17, jm 4, jn 1, lk 6",
  "11-23": "1ch 18, jm 5, jn 2, lk 7",
  "11-24": "1ch 19-20, 1pe 1, jn 3, lk 8",
  "11-25": "1ch 21, 1pe 2, jn 4, lk 9",
  "11-26": "1ch 22, 1pe 3, mi 1, lk 10",
  "11-27": "1ch 23, 1pe 4, mi 2, lk 11",
  "11-28": "1ch 24-25, 1pe 5, mi 3, lk 12",
  "11-29": "1ch 26-27, 2pe 1, mi 4, lk 13",
  "11-30": "1ch 28, 2pe 2, mi 5, lk 14",

  // 2027년 12월
  "12-01": "1ch 29, 2pe 3, mi 6, lk 15",
  "12-02": "2ch 1, 1jo 1, mi 7, lk 16",
  "12-03": "2ch 2, 1jo 2, na 1, lk 17",
  "12-04": "2ch 3-4, 1jo 3, na 2, lk 18",
  "12-05": "2ch 5:1-6:11, 1jo 4, na 3, lk 19",
  "12-06": "2ch 6:12-42, 1jo 5, hk 1, lk 20",
  "12-07": "2ch 7, 2jo 1, hk 2, lk 21",
  "12-08": "2ch 8, 3jo 1, hk 3, lk 22",
  "12-09": "2ch 9, jd 1, zp 1, lk 23",
  "12-10": "2ch 10, rv 1, zp 2, lk 24",
  "12-11": "2ch 11-12, rv 2, zp 3, jh 1",
  "12-12": "2ch 13, rv 3, hg 1, jh 2",
  "12-13": "2ch 14-15, rv 4, hg 2, jh 3",
  "12-14": "2ch 16, rv 5, zc 1, jh 4",
  "12-15": "2ch 17, rv 6, zc 2, jh 5",
  "12-16": "2ch 18, rv 7, zc 3, jh 6",
  "12-17": "2ch 19-20, rv 8, zc 4, jh 7",
  "12-18": "2ch 21, rv 9, zc 5, jh 8",
  "12-19": "2ch 22-23, rv 10, zc 6, jh 9",
  "12-20": "2ch 24, rv 11, zc 7, jh 10",
  "12-21": "2ch 25, rv 12, zc 8, jh 11",
  "12-22": "2ch 26, rv 13, zc 9, jh 12",
  "12-23": "2ch 27-28, rv 14, zc 10, jh 13",
  "12-24": "2ch 29, rv 15, zc 11, jh 14",
  "12-25": "2ch 30, rv 16, zc 12:1-13:1, jh 15",
  "12-26": "2ch 31, rv 17, zc 13:2-9, jh 16",
  "12-27": "2ch 32, rv 18, zc 14, jh 17",
  "12-28": "2ch 33, rv 19, ml 1, jh 18",
  "12-29": "2ch 34, rv 20, ml 2, jh 19",
  "12-30": "2ch 35, rv 21, ml 3, jh 20",
  "12-31": "2ch 36, rv 22, ml 4, jh 21"
};

function formatPassageTitle(engName, koName, chapInfo, label) {
  const hasColon = String(chapInfo || '').includes(':');
  const unit = hasColon ? '' : (engName === 'Psalms' ? '편' : '장');
  return `${koName} ${chapInfo}${unit} (${label})`;
}

// 날짜 키("MM-DD" 또는 "YYYY-MM-DD")로 오늘의 맥체인 4개 본문 디코딩
export const getMcheynePlan = (monthDayOrYmd) => {
  const rawKey = String(monthDayOrYmd || '').trim();
  const monthDay = rawKey.length >= 10 ? rawKey.substring(5, 10) : rawKey;

  // 윤년 2월 29일 접속 시 안전한 보충/복습 본문 반환 (null 크래시 방지)
  const dataString = rawMcheyne365[monthDay] || (monthDay === '02-29' ? 'ps 23, ps 121, rm 8, 1co 13' : null);
  if (!dataString) return null;

  const parts = dataString.split(',').map((s) => s.trim());
  const labels = ['가정1', '가정2', '개인1', '개인2'];

  return parts.map((part, index) => {
    let bookAbbr = '';
    let chapInfo = '';
    const spaceIdx = part.indexOf(' ');

    if (spaceIdx !== -1) {
      bookAbbr = part.substring(0, spaceIdx).trim();
      chapInfo = part.substring(spaceIdx + 1).trim();
    } else {
      const match = part.match(/^([a-zA-Z0-9]+?)([0-9:\-~]+)$/);
      if (match) {
        bookAbbr = match[1];
        chapInfo = match[2];
      } else {
        bookAbbr = part;
        chapInfo = '1';
      }
    }

    const engName = abbrToEng[bookAbbr] || bookAbbr;
    const koName = bookNamesKo[engName] || engName;
    const shortLabel = `${koName} ${chapInfo}${String(chapInfo).includes(':') ? '' : (engName === 'Psalms' ? '편' : '장')}`;

    return {
      book: engName,
      bookKo: koName,
      chapterString: chapInfo,
      trackLabel: labels[index] || `본문${index + 1}`,
      shortTitle: shortLabel,
      title: formatPassageTitle(engName, koName, chapInfo, labels[index] || `본문${index + 1}`)
    };
  });
};

// 2027년 월별 전체 맥체인 통독표 행 생성 (Mcheyne.js 전체 통독표 모달용)
export const getMcheyneMonthSchedule = (monthNum, year = MCHEYNE_YEAR) => {
  const m = Math.max(1, Math.min(12, Number(monthNum) || 1));
  const y = Number(year) || MCHEYNE_YEAR;
  const daysInMonth = new Date(y, m, 0).getDate();
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const rows = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(m).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const mdKey = `${mm}-${dd}`;
    const ymd = `${y}-${mdKey}`;
    const dowIdx = new Date(y, m - 1, d).getDay();
    rows.push({
      day: d,
      mdKey,
      ymd,
      dow: weekdays[dowIdx],
      isSunday: dowIdx === 0,
      isSaturday: dowIdx === 6,
      plans: getMcheynePlan(mdKey) || []
    });
  }
  return rows;
};
