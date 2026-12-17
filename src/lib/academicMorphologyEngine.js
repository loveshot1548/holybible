// src/lib/academicMorphologyEngine.js
// 학술 논문급 히브리어(ETCBC/OSHM) · 헬라어(Robinson) 형태소 분해 · 구문 역할 · 자동 한글 독음 · 오역 정제 엔진

export const POS_STYLE_MAP = {
  verb: {
    id: 'verb',
    label: '동사',
    en: 'Verb',
    badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    highlight: 'bg-rose-500/20 text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/40',
    dot: '#E11D48'
  },
  noun: {
    id: 'noun',
    label: '명사',
    en: 'Noun',
    badge: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
    highlight: 'bg-blue-500/20 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/40',
    dot: '#2563EB'
  },
  adjective: {
    id: 'adjective',
    label: '형용사',
    en: 'Adjective',
    badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
    highlight: 'bg-amber-500/20 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/40',
    dot: '#D97706'
  },
  pronoun: {
    id: 'pronoun',
    label: '대명사',
    en: 'Pronoun',
    badge: 'bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30',
    highlight: 'bg-violet-500/20 text-violet-700 dark:text-violet-300 ring-1 ring-violet-500/40',
    dot: '#7C3AED'
  },
  particle: {
    id: 'particle',
    label: '전치사·접속사·부사',
    en: 'Prep/Conj/Adv',
    badge: 'bg-teal-500/15 text-teal-700 dark:text-teal-400 border-teal-500/30',
    highlight: 'bg-teal-500/20 text-teal-800 dark:text-teal-300 ring-1 ring-teal-500/40',
    dot: '#0D9488'
  },
  article: {
    id: 'article',
    label: '관사',
    en: 'Article',
    badge: 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30',
    highlight: 'bg-slate-500/20 text-slate-700 dark:text-slate-300 ring-1 ring-slate-500/40',
    dot: '#64748B'
  },
  other: {
    id: 'other',
    label: '기타어휘',
    en: 'Other',
    badge: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30',
    highlight: 'bg-zinc-500/20 text-zinc-700 dark:text-zinc-300 ring-1 ring-zinc-500/40',
    dot: '#71717A'
  }
};

// =====================================================================
// 1. 고빈도 · 기계번역 오역 정밀 교정 사전 (Strong's H/G + ETCBC 접두사)
// =====================================================================
export const VERIFIED_STRONGS_OVERRIDES = {
  // ETCBC 히브리어 접두사 & 핵심 불변사 (DB 실데이터 기준)
  H853: { kor: '[목적격 표지] ~을/를', eng: '[object marker]', pron: '[에트]', note: '한정된 직접목적어를 가리키는 히브리어 고유 표지(에트)' },
  H854: { kor: '~와 함께', eng: 'with', pron: '[에트]' },
  H9000: { kor: '그리고, ~와', eng: 'and', pron: '[웨]' },
  H9001: { kor: '~에게, ~을 위하여', eng: 'to, for', pron: '[레]' },
  H9002: { kor: '~처럼, ~같이', eng: 'like, as', pron: '[케]' },
  H9003: { kor: '~안에, ~에, ~로', eng: 'in, by, with', pron: '[베]' },
  H9004: { kor: '[의문 접두사] ~인가?', eng: 'whether?', pron: '[하]' },
  H9005: { kor: '그리고, ~와', eng: 'and', pron: '[웨]' },
  H9006: { kor: '~로부터, ~보다', eng: 'from, out of', pron: '[미]' },
  H9007: { kor: '~하는, 관계사', eng: 'that, which', pron: '[쉐]' },
  H9008: { kor: '그 (정관사)', eng: 'the', pron: '[하]' },
  H9009: { kor: '그 (정관사)', eng: 'the', pron: '[하]' },

  // 구약 주요 오역 교정
  H430: { kor: '하나님', eng: 'God' },
  H518: { kor: '만일 ~하면, 참으로', eng: 'if, indeed' },
  H776: { kor: '땅, 세상', eng: 'earth, land' },
  H1254: { kor: '창조하시다', eng: 'create' },
  H1961: { kor: '되다, 존재하다', eng: 'be, become' },
  H3068: { kor: '여호와 (주)', eng: 'YHWH, LORD' },
  H3588: { kor: '왜냐하면, ~때문에, 실로', eng: 'for, because, indeed' },
  H3966: { kor: '심히, 매우, 크게', eng: 'very, exceedingly' },
  H3973: { kor: '버리다, 거절하다', eng: 'reject, refuse' },
  H3988: { kor: '버리다, 거절하다', eng: 'reject, despise' },
  H5704: { kor: '~까지, 지극히', eng: 'until, even to' },
  H5921: { kor: '~위에, ~에게, ~에 대하여', eng: 'upon, against, over' },
  H7107: { kor: '진노하시다, 크게 노하다', eng: 'be angry, be wroth' },
  H7225: { kor: '태초, 처음, 시작', eng: 'beginning, first' },
  H7307: { kor: '영, 성령, 바람', eng: 'Spirit, wind, breath' },
  H7363: { kor: '운행하시다, 품으시다', eng: 'hover, brood over' },
  H8064: { kor: '하늘, 하늘들', eng: 'heavens, sky' },
  H8414: { kor: '혼돈, 공허', eng: 'formlessness, void' },
  H8415: { kor: '깊음, 심연', eng: 'deep, abyss' },

  // 신약 strongs_korean_master.json 확인된 대표 기계오역 교정
  G19: { kor: '선함, 양선', eng: 'goodness' },
  G104: { kor: '항상, 늘', eng: 'always, ever' },
  G1000: { kor: '돌 던질 거리', eng: 'a throw, cast' },
  G1001: { kor: '수심을 재다', eng: 'sound the depth' },
  G1002: { kor: '화살, 투창', eng: 'dart, missile' },
  G1006: { kor: '먹이다, 치다', eng: 'feed, tend' },
  G1008: { kor: '채소, 풀', eng: 'herb, plant' },
  G1009: { kor: '포도송이', eng: 'cluster of grapes' },
  G1012: { kor: '뜻, 계획, 의논', eng: 'counsel, purpose, will' },
  G1014: { kor: '원하다, 뜻하다', eng: 'will, wish, intend' },
  G1018: { kor: '다스리다, 주장하다', eng: 'rule, umpire' },
  G1019: { kor: '더디다, 지체하다', eng: 'be slow, delay' },
  G1025: { kor: '갓난아기, 유아', eng: 'infant, babe' },
  G1038: { kor: '무두장이 (가죽 장인)', eng: 'tanner' },
  G1054: { kor: '갈라디아의', eng: 'Galatian' },
  G1121: { kor: '글자, 문서, 성경', eng: 'letter, writing, Scripture' },
  G1130: { kor: '헐벗다', eng: 'be naked' },
  G1131: { kor: '벌거벗은, 헐벗은', eng: 'naked' },
  G1144: { kor: '눈물', eng: 'tear' },
  G1159: { kor: '소비하다, 허비하다', eng: 'spend, consume' },
  G1165: { kor: '드러내다, 구경거리로 삼다', eng: 'make a public example' },
  G1198: { kor: '갇힌 자, 결박된 자', eng: 'prisoner, bound one' },
  G1199: { kor: '결박, 사슬, 끈', eng: 'bond, chain' },
  G1212: { kor: '명백한, 분명한', eng: 'clear, evident' },
  G1225: { kor: '고발하다, 참소하다', eng: 'accuse, slander' },
  G1245: { kor: '정하게 하다, 깨끗이 하다', eng: 'cleanse thoroughly' },
  G1327: { kor: '네거리, 큰길 출구', eng: 'main road, outlet' },
  G1341: { kor: '의로운 심판', eng: 'righteous judgment' },
  G1352: { kor: '그러므로', eng: 'therefore, wherefore' },
  G1362: { kor: '배, 갑절의', eng: 'double, twofold' },
  G1368: { kor: '걸러내다', eng: 'strain out' },
  G1381: { kor: '시험하다, 분별하다, 옳게 여기다', eng: 'test, approve, discern' },
  G1451: { kor: '가까이, 가까운', eng: 'near, at hand' },
  G1473: { kor: '나, 내가', eng: 'I', note: '1인칭 단수 인칭대명사 (주어 강조)' },
  G1511: { kor: '~이다, 존재하다', eng: 'to be' },
  G1581: { kor: '찍어 버리다, 베어 내다', eng: 'cut down, cut off' },
  G1606: { kor: '숨을 거두다, 운명하다', eng: 'breathe out, expire' },
  G1651: { kor: '책망하다, 죄를 드러내다', eng: 'convict, rebuke, reprove' },
  G1659: { kor: '자유롭게 하다, 해방하다', eng: 'set free, deliver' },
  G1781: { kor: '명령하다, 분부하다', eng: 'command, charge' },
  G1851: { kor: '위엄, 탁월함', eng: 'prominence, eminence' },
  G1929: { kor: '건네주다, 맡기다', eng: 'hand over, give' },
  G2008: { kor: '꾸짖다, 엄히 경계하다', eng: 'rebuke, warn' },
  G205: { kor: '전리품, 가장 좋은 몫', eng: 'spoils, top of the heap' },
  G216: { kor: '말 못하는, 벙어리', eng: 'mute, speechless' },
  G2191: { kor: '독사', eng: 'viper' },
  G2247: { kor: '못', eng: 'nail' }
};

// 기계번역 오염 문자열 자동 판별기
const CORRUPTED_KOR_EXACT = new Set([
  '원어 어휘', '제대로', '비유해서', '객관적으로', '적극적으로', '부사적으로', '아니면',
  '독주회', '싱크대', '수요일', '김밥자', '오전', '적', '맙소사', '가산기', '네일',
  '캐스트', '다트', '피드', '허브', '클러스터', '밴드', '처분되다', '교장', '죄수',
  '배달하다', '요금', '과세하다', '쇼를 하다', '유령을 포기해라', '콘센트를 통해',
  '갈라지다', '조각', '찢다', '배신하다', '선두를 달리다', '여유가 없다', '그냥 문장',
  '둘로 접히는 무대 배경', '매니페스트 토큰', '납 포로', '어', '음', '변태', '가방'
]);

const CORRUPTED_KOR_REGEX = /(베이스랑|문자 그대로 또는 비유적|주민 중 하나|또는 .*의 주민|중성 현재 분사|경사진 경우|힙의 상단|은하계 또는|피어싱|클렌징|렌더링|바인더가|컴퓨터|콘센트|유령을 포기|더블 드라크마|노예 운전사|연설가의 입술|자신에게 투자)/i;

const BROKEN_ENG_REGEX = /^(properly|figuratively|literally|from\s+[gh]\d+|compare\s|equivalent\s+to|same\s+as|akin\s+to|used\s+only|of\s+uncertain|a\s+primary|by\s+analogy|adverbially|impersonally|actively|objectively|or\s+into|so\s+also|in\s+the\s+oblique|원어\s*단어)/i;

// DB korean_trans(실제 영문 문맥 gloss) -> 자연스러운 한글 매핑 (ETCBC/SBL 최빈어)
const CONTEXT_ENG_TO_KO = {
  in: '~안에, ~에',
  beginning: '태초, 처음',
  create: '창조하다',
  'god(s)': '하나님',
  god: '하나님',
  '[object marker]': '[목적격 표지]',
  the: '그',
  heavens: '하늘들',
  heaven: '하늘',
  and: '그리고',
  earth: '땅',
  be: '있다, 되다',
  emptiness: '혼돈, 공허',
  darkness: '어둠, 흑암',
  upon: '~위에, ~에게',
  on: '~위에',
  face: '표면, 얼굴',
  'primeval ocean': '깊음, 심연',
  wind: '영, 바람',
  spirit: '영, 성령',
  shake: '운행하다',
  say: '말씀하다',
  light: '빛',
  see: '보다',
  good: '좋다, 선하다',
  separate: '나누다',
  between: '~사이에',
  call: '부르다',
  day: '낮, 날',
  night: '밤',
  evening: '저녁',
  morning: '아침',
  one: '하나, 첫째',
  for: '왜냐하면, ~을 위해',
  because: '왜냐하면',
  if: '만일 ~하면',
  reject: '버리다, 거절하다',
  despise: '멸시하다, 버리다',
  'be angry': '진노하다',
  angry: '진노하다',
  wroth: '진노하다',
  until: '~까지',
  very: '심히, 매우',
  exceedingly: '심히, 지극히',
  much: '많이, 심히',
  not: '아니다, ~않다',
  no: '없다, 아니다',
  to: '~에게, ~로',
  from: '~로부터',
  with: '~와 함께',
  all: '모든',
  man: '사람',
  son: '아들',
  house: '집',
  king: '왕',
  people: '백성',
  heart: '마음',
  hand: '손',
  word: '말씀',
  name: '이름',
  lord: '주, 여호와',
  love: '사랑하다',
  give: '주다',
  come: '오다',
  go: '가다',
  know: '알다',
  hear: '듣다',
  make: '만들다, 행하다',
  do: '행하다',
  have: '가지다'
};

export function cleanEngGlossText(rawEng, rawUsage = '') {
  const norm = (s) =>
    String(s || '')
      .replace(/^["'\-+X\s]+|["'\s]+$/g, '')
      .replace(/--/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const eng = norm(rawEng);
  const usage = norm(rawUsage);

  if (!eng || eng.toLowerCase() === 'n/a' || BROKEN_ENG_REGEX.test(eng) || eng.length > 42) {
    if (usage) {
      const picks = usage
        .split(/[,;]+/)
        .map((u) => norm(u))
        .filter((u) => u && !/^x\s/i.test(u) && !BROKEN_ENG_REGEX.test(u))
        .slice(0, 2);
      if (picks.length > 0) return picks.join(', ');
    }
  }
  return eng || usage.split(/[,;]+/)[0]?.trim() || 'n/a';
}

export function cleanKoreanText(rawKor) {
  if (!rawKor || typeof rawKor !== 'string') return '';
  const cleaned = rawKor.replace(/^["'\s]+|["'\s]+$/g, '').trim();
  if (!/[가-힣]/.test(cleaned)) return '';
  if (CORRUPTED_KOR_EXACT.has(cleaned)) return '';
  if (CORRUPTED_KOR_REGEX.test(cleaned)) return '';
  if (/^[a-z0-9\s]+의\s*베이스/i.test(cleaned)) return '';
  return cleaned;
}

/**
 * 학술 정밀 의미 결정기:
 * 1) VERIFIED_STRONGS_OVERRIDES (검증된 성경 원어 교정 사전)
 * 2) DB 문맥 영어(w.korean_trans / w.gloss) -> CONTEXT_ENG_TO_KO 매칭 (ETCBC 문맥 최우선!)
 * 3) masterEntry.korean / dbDict.meaning (오염 필터링 통과 시)
 * 4) autoKoCache (실시간 번역 캐시)
 */
export function resolveBiblicalMeaning({ strongsId, masterEntry = {}, dbDict = {}, dbRow = {}, autoKoCache = {} }) {
  const sId = String(strongsId || '').trim().toUpperCase();
  const normalizedId = sId ? `${sId[0]}${sId.slice(1).replace(/^0+/, '') || '0'}` : '';
  const override = VERIFIED_STRONGS_OVERRIDES[sId] || VERIFIED_STRONGS_OVERRIDES[normalizedId] || null;

  // DB interlinear_bible에서는 gloss가 NULL이고 korean_trans에 영문 문맥 직역이 들어있는 경우가 대부분
  const dbRowTrans = String(dbRow.korean_trans || '').trim();
  const dbRowIsEng = dbRowTrans && !/[가-힣]/.test(dbRowTrans);
  const contextEngRaw = dbRow.gloss || (dbRowIsEng ? dbRowTrans : '');

  const cleanEng = override?.eng || cleanEngGlossText(contextEngRaw || masterEntry.eng, masterEntry.usage);

  // 문맥 영어와 masterEntry.eng의 불일치(어원 오역) 방지
  const contextKey = String(contextEngRaw || '').trim().toLowerCase();
  const contextKor = CONTEXT_ENG_TO_KO[contextKey] || '';

  const masterKor = cleanKoreanText(masterEntry.korean);
  const dbDictKor = cleanKoreanText(dbDict.meaning);
  const dbRowKor = !dbRowIsEng ? cleanKoreanText(dbRowTrans) : '';
  const cachedKor = cleanKoreanText(autoKoCache[sId] || autoKoCache[normalizedId]);

  const lemmaMeaning = override?.kor || dbRowKor || contextKor || masterKor || dbDictKor || cachedKor || '';
  const needsAutoTranslate = !lemmaMeaning && Boolean(cleanEng) && cleanEng !== 'n/a' && !cleanEng.startsWith('[');

  return {
    eng: cleanEng,
    korean: lemmaMeaning || cleanEng || '원어',
    needsAutoTranslate,
    overrideNote: override?.note || '',
    overridePron: override?.pron || ''
  };
}

// =====================================================================
// 2. 본문 활용형 유니코드 -> 한글 독음 자동 변환기 (히브리어 & 헬라어)
// =====================================================================
const HEB_CONS_MAP = {
  'א': '', 'ב': '브', 'ג': '그', 'ד': '드', 'ה': '흐', 'ו': '브', 'ז': '즈',
  'ח': '흐', 'ט': '트', 'י': '이', 'כ': '크', 'ך': '크', 'ל': '르', 'מ': '므',
  'ם': '므', 'נ': '느', 'ן': '느', 'ס': '스', 'ע': '', 'פ': '프', 'ף': '프',
  'צ': '츠', 'ץ': '츠', 'ק': '크', 'ר': '르', 'ש': '쉬', 'ת': '트'
};
const HEB_CONS_ONSET = {
  'א': 'ㅇ', 'ב': 'ㅂ', 'ג': 'ㄱ', 'ד': 'ㄷ', 'ה': 'ㅎ', 'ו': 'ㅂ', 'ז': 'ㅈ',
  'ח': 'ㅎ', 'ט': 'ㅌ', 'י': 'ㅇ', 'כ': 'ㅋ', 'ך': 'ㅋ', 'ל': 'ㄹ', 'מ': 'ㅁ',
  'ם': 'ㅁ', 'נ': 'ㄴ', 'ן': 'ㄴ', 'ס': 'ㅅ', 'ע': 'ㅇ', 'פ': 'ㅍ', 'ף': 'ㅍ',
  'צ': 'ㅊ', 'ץ': 'ㅊ', 'ק': 'ㅋ', 'ר': 'ㄹ', 'ש': 'ㅅ', 'ת': 'ㅌ'
};
const HEB_CODA_MAP = {
  'ב': 'ㅂ', 'ג': 'ㄱ', 'ד': 'ㄷ', 'כ': 'ㅋ', 'ך': 'ㅋ', 'ל': 'ㄹ',
  'מ': 'ㅁ', 'ם': 'ㅁ', 'נ': 'ㄴ', 'ן': 'ㄴ', 'ס': 'ㅅ', 'פ': 'ㅍ', 'ף': 'ㅍ',
  'ק': 'ㄱ', 'ר': 'ㄹ', 'ת': 'ㅌ'
};

const CHOSEONG = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const JUNGSEONG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
const JONGSEONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

function composeHangul(cho, jung, jong = '') {
  const ci = CHOSEONG.indexOf(cho);
  const ji = JUNGSEONG.indexOf(jung);
  const ki = JONGSEONG.indexOf(jong);
  if (ci < 0 || ji < 0 || ki < 0) return '';
  return String.fromCharCode(0xac00 + ci * 21 * 28 + ji * 28 + ki);
}

/**
 * 히브리어 본문 활용형(니쿠드 포함) -> 자연스러운 한글 음역 (예: מְאַסְתָּנוּ -> 메아스타누, קָצַפְתָּ -> 카차프타, עָלֵינוּ -> 알레이누)
 */
export function transliterateHebrewToKorean(rawWord) {
  if (!rawWord || typeof rawWord !== 'string') return '';
  // 악센트(cantillation) & 소프 파숙 & 마케프 제거 (니쿠드/다게쉬/신점은 유지)
  const cleaned = rawWord.replace(/[\u0591-\u05AF\u05BD\u05BE\u05C0\u05C3\u05C6]/g, '').trim();
  if (!/[\u05D0-\u05EA]/.test(cleaned)) return '';

  const chars = Array.from(cleaned);
  const units = []; // { base, dagesh, shin, sin, vowels: [] }

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch >= '\u05D0' && ch <= '\u05EA') {
      units.push({ base: ch, dagesh: false, shin: false, sin: false, vowels: [] });
    } else if (units.length > 0) {
      const cur = units[units.length - 1];
      if (ch === '\u05BC') cur.dagesh = true;
      else if (ch === '\u05C1') cur.shin = true;
      else if (ch === '\u05C2') cur.sin = true;
      else if (/[\u05B0-\u05BB\u05C7]/.test(ch)) cur.vowels.push(ch);
    }
  }

  let out = '';
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const next = units[i + 1];

    // 묵음 마트레스(א, ה, ו, י) 처리
    if ((u.base === 'ה' || u.base === 'א') && u.vowels.length === 0 && i === units.length - 1) continue;
    if (u.base === 'ו' && u.dagesh && u.vowels.length === 0) {
      // Shureq (וּ) -> 앞 글자에 이미 ㅜ가 없으면 우
      out += '우';
      continue;
    }
    if (u.base === 'ו' && u.vowels.includes('\u05B9') && !u.dagesh) {
      // Holam male (וֹ)
      if (i === 0) out += '오';
      else out += '오';
      continue;
    }

    // 초성 결정
    let cho = HEB_CONS_ONSET[u.base] || 'ㅇ';
    if (u.base === 'ש') cho = u.sin ? 'ㅅ' : 'ㅅ'; // shin은 쉬/샤로 처리
    if (u.base === 'ב' && !u.dagesh && i > 0) cho = 'ㅂ';
    if (u.base === 'פ' && !u.dagesh && i > 0) cho = 'ㅍ';
    if (u.base === 'כ' && !u.dagesh && i > 0) cho = 'ㅋ';
    if (u.base === 'י' && u.vowels.length === 0 && i > 0) {
      // 모음 없는 요드(장모음 이/에이 표지)
      continue;
    }

    // 모음 결정
    const v = u.vowels[0] || '';
    let jung = '';
    if (v === '\u05B7' || v === '\u05B8' || v === '\u05B2') jung = 'ㅏ'; // patach, qamats, hataf-patach
    else if (v === '\u05B5' || v === '\u05B6' || v === '\u05B1') jung = 'ㅔ'; // tsere, segol, hataf-segol
    else if (v === '\u05B4') jung = 'ㅣ'; // hiriq
    else if (v === '\u05B9' || v === '\u05BA' || v === '\u05B3' || v === '\u05C7') jung = 'ㅗ'; // holam, hataf-qamats
    else if (v === '\u05BB') jung = 'ㅜ'; // qubuts
    else if (v === '\u05B0') {
      // Shewa: 단어 첫 글자거나 연속 쉐와 뒤는 유성(ㅔ), 어중 종성은 묵음(ㅡ/받침)
      jung = i === 0 ? 'ㅔ' : '';
    }

    // 다음 글자가 모음 없는 וֹ(홀람 말레) 또는 וּ(슈루크)이면 현재 자음과 결합
    if (!jung && next && next.base === 'ו' && next.dagesh && next.vowels.length === 0) {
      jung = 'ㅜ';
      i += 1;
    } else if (!jung && next && next.base === 'ו' && next.vowels.includes('\u05B9') && !next.dagesh) {
      jung = 'ㅗ';
      i += 1;
    }

    // י + 모음은 야/예/요/유
    if (u.base === 'י' && jung) {
      if (jung === 'ㅏ') jung = 'ㅑ';
      else if (jung === 'ㅔ') jung = 'ㅖ';
      else if (jung === 'ㅗ') jung = 'ㅛ';
      else if (jung === 'ㅜ') jung = 'ㅠ';
      cho = 'ㅇ';
    }

    // שׁ (신) + 모음 -> 샤/셰/쇼/슈/쉬
    if (u.base === 'ש' && !u.sin && jung) {
      if (jung === 'ㅏ') jung = 'ㅑ';
      else if (jung === 'ㅔ') jung = 'ㅖ';
      else if (jung === 'ㅗ') jung = 'ㅛ';
      else if (jung === 'ㅜ') jung = 'ㅠ';
      else if (jung === 'ㅣ') jung = 'ㅟ';
    }

    // 츠(צ) 발음 보정
    if (u.base === 'צ') cho = 'ㅊ';

    if (jung) {
      // 다음 글자가 무모음이고, 그 뒤에 모음 표지(וּ 슈루크 / וֹ 홀람말레)가 붙지 않을 때만 받침 처리
      let jong = '';
      const after = units[i + 1];
      const afterNext = units[i + 2];
      const afterTakesMaterVowel = Boolean(
        afterNext &&
        afterNext.base === 'ו' &&
        ((afterNext.dagesh && afterNext.vowels.length === 0) || (afterNext.vowels.includes('\u05B9') && !afterNext.dagesh))
      );
      if (after && !afterTakesMaterVowel && after.vowels.length === 0 && !after.dagesh && after.base !== 'ה' && after.base !== 'א' && after.base !== 'י' && after.base !== 'ו') {
        const coda = HEB_CODA_MAP[after.base];
        if (coda && (i + 1 === units.length - 1 || units[i + 2])) {
          if (coda === 'ㄴ' || coda === 'ㅁ' || coda === 'ㄹ' || coda === 'ㄱ' || coda === 'ㅂ') {
            jong = coda;
            i += 1;
          }
        }
      }
      // 에이(ֵי) 이중모음 처리
      const nextAfter = units[i + 1];
      if (!jong && nextAfter && nextAfter.base === 'י' && nextAfter.vowels.length === 0) {
        out += composeHangul(cho, jung);
        if (jung === 'ㅔ' || jung === 'ㅏ' || jung === 'ㅗ') out += '이';
        i += 1;
        continue;
      }
      out += composeHangul(cho, jung, jong);
    } else {
      // 무모음 자음 (어중 무성 쉐와 or 어말 자음)
      if (i === units.length - 1 && (u.base === 'א' || u.base === 'ה')) continue;
      if (u.base === 'ו' && i === 0) out += '웨';
      else out += HEB_CONS_MAP[u.base] || '';
    }
  }

  return out ? `[${out}]` : '';
}

/**
 * 헬라어 본문 활용형(다이어크리틱 포함) -> 한글 음역 (예: ἐποίησεν -> 에포이에센, θεός -> 데오스)
 */
export function transliterateGreekToKorean(rawWord) {
  if (!rawWord || typeof rawWord !== 'string') return '';
  const nfd = rawWord.normalize('NFD');
  const hasRough = /\u0314/.test(nfd);
  const plain = nfd.replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^α-ως]/g, '');
  if (!plain) return '';

  // 음절 단위 간단 음역 (에라스무스 학술 발음 기준)
  let s = plain;
  const roughPrefix = hasRough && /^[αεηιουω]/.test(s) ? 'ㅎ' : '';

  const tokens = [];
  let idx = 0;
  while (idx < s.length) {
    const two = s.slice(idx, idx + 2);
    if (['αι', 'ει', 'οι', 'υι', 'αυ', 'ευ', 'ηυ', 'ου'].includes(two)) {
      tokens.push({ type: 'v', val: two });
      idx += 2;
      continue;
    }
    const ch = s[idx];
    if ('αεηιουω'.includes(ch)) {
      tokens.push({ type: 'v', val: ch });
    } else {
      tokens.push({ type: 'c', val: ch });
    }
    idx += 1;
  }

  const G_CHO = {
    β: 'ㅂ', γ: 'ㄱ', δ: 'ㄷ', ζ: 'ㅈ', θ: 'ㅌ', κ: 'ㅋ', λ: 'ㄹ',
    μ: 'ㅁ', ν: 'ㄴ', π: 'ㅍ', ρ: 'ㄹ', σ: 'ㅅ', ς: 'ㅅ', τ: 'ㅌ', φ: 'ㅍ', χ: 'ㅋ'
  };
  const G_VOWEL = {
    α: ['ㅏ'], ε: ['ㅔ'], η: ['ㅔ'], ι: ['ㅣ'], ο: ['ㅗ'], υ: ['ㅟ'], ω: ['ㅗ'],
    αι: ['ㅏ', 'ㅣ'], ει: ['ㅔ', 'ㅣ'], οι: ['ㅗ', 'ㅣ'], υι: ['ㅟ'],
    αυ: ['ㅏ', 'ㅜ'], ευ: ['ㅔ', 'ㅜ'], ηυ: ['ㅔ', 'ㅜ'], ου: ['ㅜ']
  };

  let res = '';
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.type === 'v') {
      const vs = G_VOWEL[tk.val] || ['ㅏ'];
      const cho = i === 0 && roughPrefix ? roughPrefix : 'ㅇ';
      res += composeHangul(cho, vs[0]);
      if (vs[1]) res += composeHangul('ㅇ', vs[1]);
    } else {
      if (tk.val === 'ξ') {
        const nxt = tokens[i + 1];
        if (nxt && nxt.type === 'v') {
          const vs = G_VOWEL[nxt.val] || ['ㅏ'];
          res += '크' + composeHangul('ㅅ', vs[0]) + (vs[1] ? composeHangul('ㅇ', vs[1]) : '');
          i += 1;
        } else {
          res += '크스';
        }
        continue;
      }
      if (tk.val === 'ψ') {
        const nxt = tokens[i + 1];
        if (nxt && nxt.type === 'v') {
          const vs = G_VOWEL[nxt.val] || ['ㅏ'];
          res += '프' + composeHangul('ㅅ', vs[0]) + (vs[1] ? composeHangul('ㅇ', vs[1]) : '');
          i += 1;
        } else {
          res += '프스';
        }
        continue;
      }
      const nxt = tokens[i + 1];
      const cho = G_CHO[tk.val] || 'ㅇ';
      if (nxt && nxt.type === 'v') {
        const vs = G_VOWEL[nxt.val] || ['ㅏ'];
        res += composeHangul(cho, vs[0]);
        if (vs[1]) res += composeHangul('ㅇ', vs[1]);
        i += 1;
      } else {
        res += composeHangul(cho, 'ㅡ');
      }
    }
  }
  return res ? `[${res}]` : '';
}

export function getInflectedPronunciation(inflectedWord, isOT, fallbackPron = '') {
  const auto = isOT ? transliterateHebrewToKorean(inflectedWord) : transliterateGreekToKorean(inflectedWord);
  if (auto) return auto;
  if (fallbackPron) return `[${String(fallbackPron).replace(/[[\]]/g, '')}]`;
  return '';
}

// =====================================================================
// 3. 학술 정밀 형태론 파서 (Robinson Greek 제2부정과거 포함 + ETCBC 단독/복합 + OSHM)
// =====================================================================
const GRK_CASE = { N: '주격(Nom)', G: '속격(Gen)', D: '여격(Dat)', A: '대격(Acc)', V: '호격(Voc)' };
const GRK_NUM = { S: '단수(Sg)', P: '복수(Pl)' };
const GRK_GEN = { M: '남성(Masc)', F: '여성(Fem)', N: '중성(Neut)' };
const GRK_TENSE = { P: '현재(Pres)', I: '미완료(Impf)', F: '미래(Fut)', A: '부정과거(Aor)', R: '완료(Perf)', L: '과거완료(Plup)' };
const GRK_VOICE = { A: '능동태(Act)', M: '중간태(Mid)', P: '수동태(Pass)', E: '중간/수동', D: '디포(Dep)', O: '수동디포', N: '중간/수동디포' };
const GRK_MOOD = { I: '직설법(Ind)', S: '접속법(Subj)', M: '명령법(Impv)', N: '부정사(Inf)', P: '분사(Ptc)', O: '희구법(Opt)' };

const HEB_STEM_OSHM = {
  q: '칼(Qal·단순능동)', N: '니팔(Niphal·수동/재귀)', p: '피엘(Piel·강조능동)',
  P: '푸알(Pual·강조수동)', h: '히필(Hiphil·사역능동)', H: '호팔(Hophal·사역수동)',
  t: '히트파엘(Hithpael·재귀)', o: '폴렐(Polel)', O: '폴랄(Polal)'
};
const HEB_CONJ_OSHM = {
  p: '완료(Qatal)', i: '미완료(Yiqtol)', w: '바이크톨(Wayyiqtol)',
  v: '명령(Impv)', r: '능동분사(PtcA)', s: '수동분사(PtcP)',
  c: '연계부정사(InfC)', a: '절대부정사(InfA)', j: '권유형(Juss)', h: '청유형(Coh)'
};
const HEB_PREFIX_OSHM = {
  C: { pos: '접속사', group: 'particle', label: '접속사 וְ(그리고)' },
  R: { pos: '전치사', group: 'particle', label: '전치사(ב/ל/כ/מ)' },
  Td: { pos: '정관사', group: 'article', label: '정관사 הַ(그)' },
  Ti: { pos: '의문사', group: 'particle', label: '의문불변사 הֲ' },
  Tr: { pos: '관계사', group: 'particle', label: '관계사 שֶׁ' }
};

function buildSuffixKorean(person, number, gender, attachPosGroup) {
  if (!person && !number) return '';
  let base = '';
  if (person === '1인칭') base = number === '복수' ? '우리' : '나';
  else if (person === '2인칭') base = number === '복수' ? '너희' : '너';
  else if (person === '3인칭') base = number === '복수' ? '그들' : gender === '여성' ? '그녀' : '그';
  else if (number === '복수') base = '우리';
  if (!base) return '';

  if (attachPosGroup === 'verb') return `${base}를`;
  if (attachPosGroup === 'particle') return `${base}에게`;
  return `${base}의`;
}

// 동사 어미에 내포된 주어(Pro-drop)를 초보자도 직관적으로 이해할 수 있게 표기
function buildImplicitSubject(person, number, gender = '') {
  if (!person) return '';
  const isPl = number?.includes('복수');
  const isFem = gender?.includes('여성');
  if (person === '1인칭') return isPl ? '우리가 (1인칭 복수)' : '내가 (1인칭 단수)';
  if (person === '2인칭') return isPl ? '너희가 (2인칭 복수)' : '당신이/주께서 (2인칭 단수)';
  if (person === '3인칭') return isPl ? '그들이 (3인칭 복수)' : isFem ? '그녀가 (3인칭 여성)' : '그가 (3인칭 단수)';
  return '';
}

// 구문 역할 자동 추론
function inferSyntacticRole(features, isOT) {
  if (features.posGroup === 'verb') {
    if (features.tense?.includes('절대부정사')) return '강조 절대부정사(Emphatic Inf.Abs)';
    if (features.tense?.includes('연계부정사') || features.mood?.includes('부정사')) return '목적/보어 부정사(Infinitive)';
    if (features.tense?.includes('분사') || features.mood?.includes('분사')) return '서술/수식 분사(Participle)';
    return '핵심 서술어(Main Predicate)';
  }
  if (!isOT) {
    if (features.caseCode === 'N') return '주어 / 주격보어(Subject)';
    if (features.caseCode === 'A') return '직접목적어(Direct Object)';
    if (features.caseCode === 'D') return '간접목적어 / 수단(Indirect Obj)';
    if (features.caseCode === 'G') return '속격 수식어(~의 · Genitive)';
    if (features.caseCode === 'V') return '호칭어(Vocative)';
  } else {
    if (features.state === '연계형(Construct)') return '연계형 수식어(~의 · Construct)';
    if (features.morphemes?.some((m) => m.pos === '전치사')) return '전치사구(Prepositional Phrase)';
    if (features.posGroup === 'noun') return '주어 / 목적어 명사구';
  }
  if (features.posGroup === 'particle') {
    if (features.posKo === '부사') return '동사 수식 부사(Adverbial)';
    if (features.posKo === '전치사') return '전치사구 표지(Preposition)';
    if (features.posKo === '접속사') return '절 연결 접속사(Conjunction)';
    return '절 연결 / 관계 표지';
  }
  if (features.posGroup === 'adjective') return '명사 수식 / 서술 형용사';
  if (features.posGroup === 'pronoun') return '지시·인칭 대명사';
  if (features.posGroup === 'article') return '한정 정관사(Definite Article)';
  return '보조 어휘';
}

export function parseAcademicMorphology(rawCode, isOT = false) {
  const base = {
    raw: rawCode || '',
    posGroup: 'other',
    posKo: '어휘',
    summary: '일반어휘',
    stem: '',
    tense: '',
    voice: '',
    mood: '',
    person: '',
    gender: '',
    number: '',
    caseCode: '',
    caseName: '',
    state: '',
    suffixKo: '',
    implicitSubject: '',
    morphemes: [],
    syntacticRole: '보조 어휘',
    style: POS_STYLE_MAP.other
  };

  if (!rawCode || typeof rawCode !== 'string') return base;
  const code = rawCode.trim();

  // -------------------------------------------------------------------
  // 1) 헬라어 Robinson 코드 (제2부정과거 V-2AAI-3S · PRT-N · S-/C-/K-/Q- 완벽 대응)
  // -------------------------------------------------------------------
  const simpleGreekBase = code.split('-')[0].toUpperCase();
  const GREEK_SIMPLE_MAP = {
    CONJ: ['particle', '접속사'],
    PREP: ['particle', '전치사'],
    ADV: ['particle', '부사'],
    PRT: ['particle', '불변사'],
    INJ: ['particle', '감탄사'],
    COND: ['particle', '조건접속사'],
    HEB: ['other', '히브리 음역어'],
    ARAM: ['other', '아람 음역어']
  };

  if (!isOT || code.includes('-') || Boolean(GREEK_SIMPLE_MAP[code.toUpperCase()])) {
    if (GREEK_SIMPLE_MAP[simpleGreekBase] && (!isOT || code === code.toUpperCase())) {
      const [grp, ko] = GREEK_SIMPLE_MAP[simpleGreekBase];
      const subTag = code.includes('-N') ? ' (부정)' : code.includes('-I') ? ' (의문)' : code.includes('-C') ? ' (축약)' : code.includes('-S') ? ' (최상급)' : '';
      const res = {
        ...base,
        posGroup: grp,
        posKo: ko,
        summary: `${ko}${subTag}`,
        style: POS_STYLE_MAP[grp]
      };
      res.syntacticRole = inferSyntacticRole(res, false);
      return res;
    }

    const [pos, dRaw = '', ex = ''] = code.split('-');
    if (pos === 'V') {
      // ★ 제2부정과거(2A), 제2완료(2R), 제2미래(2F) 앞자리 '2' 제거 보정!
      const isSecondForm = dRaw.startsWith('2');
      const d = isSecondForm ? dRaw.slice(1) : dRaw;

      const tenseBase = GRK_TENSE[d[0]] || '';
      const tense = isSecondForm && tenseBase ? `제2${tenseBase}` : tenseBase;
      const voice = GRK_VOICE[d[1]] || '';
      const mood = GRK_MOOD[d[2]] || '';
      let person = '';
      let number = '';
      let gender = '';
      let caseCode = '';
      let caseName = '';

      if (d[2] === 'P') {
        const tail = ex || d.slice(3);
        caseCode = tail[0] || '';
        caseName = GRK_CASE[caseCode] || '';
        number = GRK_NUM[tail[1] || ''] || '';
        gender = GRK_GEN[tail[2] || ''] || '';
      } else if (d[2] !== 'N') {
        const tail = ex || d.slice(3);
        const pChar = tail[0] && /[123]/.test(tail[0]) ? tail[0] : '';
        person = pChar ? `${pChar}인칭` : '';
        number = GRK_NUM[tail[1] || ''] || '';
      }

      const summary = [tense, voice, mood, person, caseName, gender, number].filter(Boolean).join(' · ');
      const res = {
        ...base,
        posGroup: 'verb',
        posKo: d[2] === 'P' ? '동사(분사)' : d[2] === 'N' ? '동사(부정사)' : '동사',
        summary: summary || '동사',
        tense,
        voice,
        mood,
        person,
        gender,
        number,
        caseCode,
        caseName,
        implicitSubject: d[2] !== 'P' && d[2] !== 'N' ? buildImplicitSubject(person, number, gender) : '',
        style: POS_STYLE_MAP.verb
      };
      res.syntacticRole = inferSyntacticRole(res, false);
      return res;
    }

    const posMap = {
      N: ['noun', '명사'],
      A: ['adjective', '형용사'],
      T: ['article', '정관사'],
      P: ['pronoun', '인칭대명사'],
      R: ['pronoun', '관계대명사'],
      D: ['pronoun', '지시대명사'],
      F: ['pronoun', '재귀대명사'],
      I: ['pronoun', '의문대명사'],
      X: ['pronoun', '부정대명사'],
      S: ['pronoun', '소유대명사'],
      C: ['pronoun', '상호대명사'],
      K: ['pronoun', '상관대명사'],
      Q: ['pronoun', '의문/상관대명사']
    };
    if (posMap[pos]) {
      const [group, posKo] = posMap[pos];
      let person = '';
      let caseCode = '';
      let number = '';
      let gender = '';
      if ((pos === 'P' || pos === 'F' || pos === 'S') && /[123]/.test(dRaw[0] || '')) {
        person = `${dRaw[0]}인칭`;
        caseCode = dRaw[1] || '';
        number = GRK_NUM[dRaw[2] || ''] || '';
        gender = GRK_GEN[dRaw[3] || ''] || '';
      } else {
        caseCode = dRaw[0] || '';
        number = GRK_NUM[dRaw[1] || ''] || '';
        gender = GRK_GEN[dRaw[2] || ''] || '';
      }
      const caseName = GRK_CASE[caseCode] || '';
      const summary = [posKo, person, caseName, gender, number].filter(Boolean).join(' · ');
      const res = {
        ...base,
        posGroup: group,
        posKo,
        summary,
        person,
        caseCode,
        caseName,
        gender,
        number,
        style: POS_STYLE_MAP[group]
      };
      res.syntacticRole = inferSyntacticRole(res, false);
      return res;
    }
  }

  // -------------------------------------------------------------------
  // 2) 히브리어 ETCBC 표기 (단독 코드 prep/conj/art/advb/nega + 점(.) 복합 코드 100% 대응!)
  // -------------------------------------------------------------------
  const etcbcParts = code.toLowerCase().split('.');
  const main = etcbcParts[0];

  const ETCBC_SIMPLE_POS = {
    prep: ['particle', '전치사'],
    conj: ['particle', '접속사'],
    art: ['article', '정관사'],
    prps: ['pronoun', '인칭대명사'],
    prde: ['pronoun', '지시대명사'],
    prin: ['pronoun', '의문대명사'],
    advb: ['particle', '부사'],
    nega: ['particle', '부정어'],
    inrg: ['particle', '의문사'],
    intj: ['particle', '감탄사']
  };

  // 접미대명사(prs) 추출 헬퍼
  const prsIdx = etcbcParts.indexOf('prs');
  let suffixPerson = '';
  let suffixNumber = '';
  let suffixGender = '';
  const mainParts = prsIdx >= 0 ? etcbcParts.slice(0, prsIdx) : etcbcParts;
  if (prsIdx >= 0) {
    const tail = etcbcParts.slice(prsIdx + 1);
    const sp = tail.find((x) => /^p[123]$/.test(x));
    if (sp) suffixPerson = `${sp.replace('p', '')}인칭`;
    if (tail.includes('sg')) suffixNumber = '단수';
    else if (tail.includes('pl')) suffixNumber = '복수';
    if (tail.includes('m')) suffixGender = '남성';
    else if (tail.includes('f')) suffixGender = '여성';
    else if (tail.includes('u') || tail.includes('c')) suffixGender = '공성';
  }

  // ★ 부사적 절대부정사(advb.qal.infa 등) 또는 verb.* -> 동사로 정확 분류!
  const hasVerbAspect = mainParts.some((x) => ['qal', 'nif', 'piel', 'pual', 'hif', 'hof', 'hit', 'infa', 'infc', 'perf', 'impf', 'wayq', 'ptca', 'ptcp', 'impv'].includes(x));
  if (main === 'verb' || (main === 'advb' && hasVerbAspect)) {
    const stemMap = { qal: '칼(Qal)', nif: '니팔(Niphal)', piel: '피엘(Piel)', pual: '푸알(Pual)', hif: '히필(Hiphil)', hof: '호팔(Hophal)', hit: '히트파엘(Hithpael)' };
    const aspMap = { perf: '완료(Qatal)', impf: '미완료(Yiqtol)', wayq: '바이크톨(Wayyiqtol)', ptca: '능동분사', ptcp: '수동분사', infc: '연계부정사', infa: '절대부정사', impv: '명령형' };
    const stemKey = mainParts.find((x) => stemMap[x]) || mainParts[1] || '';
    const aspKey = mainParts.find((x) => aspMap[x]) || mainParts[2] || '';
    const stem = stemMap[stemKey] || stemKey;
    const tense = aspMap[aspKey] || aspKey;
    const isInfinitive = aspKey === 'infa' || aspKey === 'infc';
    const pToken = mainParts.find((x) => /^p[123]$/.test(x));
    const person = pToken ? `${pToken.replace('p', '')}인칭` : '';
    const gender = isInfinitive ? '' : mainParts.includes('m') ? '남성' : mainParts.includes('f') ? '여성' : mainParts.includes('u') ? '공성' : '';
    const number = isInfinitive ? '' : mainParts.includes('sg') ? '단수' : mainParts.includes('pl') ? '복수' : '';
    const suffixKo = prsIdx >= 0 ? buildSuffixKorean(suffixPerson, suffixNumber, suffixGender, 'verb') : '';
    const implicitSubject = !isInfinitive && aspKey !== 'ptca' && aspKey !== 'ptcp' ? buildImplicitSubject(person, number, gender) : '';
    const morphemes = [{ pos: '동사', label: `${stem} ${tense}`.trim() }];
    if (implicitSubject) morphemes.push({ pos: '내포주어', label: `주어 어미(${implicitSubject.split(' ')[0]})` });
    if (prsIdx >= 0) morphemes.push({ pos: '접미대명사', label: `목적격 접미(${suffixKo || `${suffixPerson} ${suffixNumber}`})` });

    const res = {
      ...base,
      posGroup: 'verb',
      posKo: aspKey === 'infa' ? '동사(절대부정사)' : aspKey === 'infc' ? '동사(부정사)' : '동사',
      stem,
      tense,
      person,
      gender,
      number,
      suffixKo,
      implicitSubject,
      morphemes,
      summary: [stem, tense, person, gender, number, suffixKo ? `+접미(${suffixKo})` : ''].filter(Boolean).join(' · '),
      style: POS_STYLE_MAP.verb
    };
    res.syntacticRole = inferSyntacticRole(res, true);
    return res;
  }

  if (['subs', 'nmpr', 'adjv'].includes(main)) {
    const group = main === 'adjv' ? 'adjective' : 'noun';
    const posKo = main === 'nmpr' ? '고유명사' : main === 'adjv' ? '형용사' : '명사';
    const gender = mainParts.includes('m') ? '남성' : mainParts.includes('f') ? '여성' : mainParts.includes('u') ? '공성' : '';
    const number = mainParts.includes('sg') ? '단수' : mainParts.includes('pl') ? '복수' : mainParts.includes('du') ? '쌍수' : '';
    const state = mainParts.includes('c') ? '연계형(Construct)' : mainParts.includes('a') ? '절대형(Absolute)' : '';
    const suffixKo = prsIdx >= 0 ? buildSuffixKorean(suffixPerson, suffixNumber, suffixGender, 'noun') : '';
    const morphemes = [{ pos: posKo, label: `${posKo}(${state || gender || '기본'})` }];
    if (prsIdx >= 0) morphemes.push({ pos: '접미대명사', label: `소유 접미(${suffixKo || `${suffixPerson} ${suffixNumber}`})` });

    const res = {
      ...base,
      posGroup: group,
      posKo,
      gender,
      number,
      state,
      suffixKo,
      morphemes,
      caseCode: mainParts.includes('c') ? 'CONSTRUCT' : '',
      summary: [posKo, state, gender, number, suffixKo ? `+소유(${suffixKo})` : ''].filter(Boolean).join(' · '),
      style: POS_STYLE_MAP[group]
    };
    res.syntacticRole = inferSyntacticRole(res, true);
    return res;
  }

  if (ETCBC_SIMPLE_POS[main]) {
    const [group, posKo] = ETCBC_SIMPLE_POS[main];
    const suffixKo = prsIdx >= 0 ? buildSuffixKorean(suffixPerson, suffixNumber, suffixGender, 'particle') : '';
    const morphemes = [{ pos: posKo, label: posKo }];
    if (prsIdx >= 0) morphemes.push({ pos: '접미대명사', label: `접미(${suffixKo || `${suffixPerson} ${suffixNumber}`})` });

    const res = {
      ...base,
      posGroup: group,
      posKo,
      suffixKo,
      morphemes,
      summary: [posKo, suffixKo ? `+접미(${suffixKo})` : ''].filter(Boolean).join(' · '),
      style: POS_STYLE_MAP[group]
    };
    res.syntacticRole = inferSyntacticRole(res, true);
    return res;
  }

  // -------------------------------------------------------------------
  // 3) 히브리어 OSHM 복합 형태소 코드 (예: HR/Ncfsa, HC/Vqw3ms/Sp3ms, HC, HR)
  // -------------------------------------------------------------------
  if (/^H[A-Z]/.test(code)) {
    const segs = code.replace(/^H/, '').split('/');
    const morphemes = [];
    let coreResult = { ...base };

    segs.forEach((seg) => {
      if (HEB_PREFIX_OSHM[seg]) {
        const pref = HEB_PREFIX_OSHM[seg];
        morphemes.push(pref);
        if (coreResult.posGroup === 'other') {
          coreResult = {
            ...coreResult,
            posGroup: pref.group,
            posKo: pref.pos,
            summary: pref.label,
            style: POS_STYLE_MAP[pref.group]
          };
        }
      } else if (seg.startsWith('Sp')) {
        const p = seg[2] ? `${seg[2]}인칭` : '';
        const g = seg[3] === 'm' ? '남성' : seg[3] === 'f' ? '여성' : '공성';
        const n = seg[4] === 's' ? '단수' : seg[4] === 'p' ? '복수' : '';
        const sufKo = buildSuffixKorean(p, n, g, coreResult.posGroup);
        coreResult.suffixKo = sufKo;
        morphemes.push({ pos: '인칭접미사', label: `접미사(${sufKo || `${p} ${g} ${n}`})`.trim() });
      } else if (seg.startsWith('V')) {
        const stem = HEB_STEM_OSHM[seg[1]] || '';
        const tense = HEB_CONJ_OSHM[seg[2]] || '';
        const person = /[123]/.test(seg[3] || '') ? `${seg[3]}인칭` : '';
        const gender = seg[4] === 'm' ? '남성' : seg[4] === 'f' ? '여성' : seg[4] === 'c' ? '공성' : '';
        const number = seg[5] === 's' ? '단수' : seg[5] === 'p' ? '복수' : '';
        morphemes.push({ pos: '동사', label: `${stem} ${tense}`.trim() });
        coreResult = {
          ...coreResult,
          posGroup: 'verb',
          posKo: '동사',
          stem,
          tense,
          person,
          gender,
          number,
          implicitSubject: buildImplicitSubject(person, number, gender),
          summary: [stem, tense, person, gender, number].filter(Boolean).join(' · '),
          style: POS_STYLE_MAP.verb
        };
      } else if (seg.startsWith('N')) {
        const gender = seg[2] === 'm' ? '남성' : seg[2] === 'f' ? '여성' : '공성';
        const number = seg[3] === 's' ? '단수' : seg[3] === 'p' ? '복수' : seg[3] === 'd' ? '쌍수' : '';
        const state = seg[4] === 'c' ? '연계형(Construct)' : seg[4] === 'a' ? '절대형(Absolute)' : '';
        morphemes.push({ pos: '명사', label: `명사(${state || gender})` });
        coreResult = {
          ...coreResult,
          posGroup: 'noun',
          posKo: seg[1] === 'p' ? '고유명사' : '명사',
          gender,
          number,
          state,
          caseCode: seg[4] === 'c' ? 'CONSTRUCT' : '',
          summary: [seg[1] === 'p' ? '고유명사' : '명사', state, gender, number].filter(Boolean).join(' · '),
          style: POS_STYLE_MAP.noun
        };
      }
    });

    coreResult.morphemes = morphemes;
    coreResult.syntacticRole = inferSyntacticRole(coreResult, true);
    return coreResult;
  }

  return base;
}

/**
 * 신약 헬라어 절·구문 분석기 (NA28 절 경계 · 주동사 · 분사구문 · 전치사구 자동 분할)
 */
export function analyzeGreekSyntaxFromWords(words = []) {
  if (!Array.isArray(words) || words.length === 0) return null;

  const clauseHierarchy = [];
  let currentBuf = [];
  let mainVerbsCount = 0;
  let ptcCount = 0;

  words.forEach((w, idx) => {
    const m = w.academicMorph || {};
    if (m.posGroup === 'verb') {
      if (m.mood?.includes('분사')) ptcCount += 1;
      else if (!m.mood?.includes('부정사')) mainVerbsCount += 1;
    }

    const startsNewClause =
      idx > 0 &&
      currentBuf.length >= 2 &&
      (m.posKo === '접속사' || m.posKo === '관계대명사' || m.posKo === '조건접속사');

    if (startsNewClause) {
      const hasVerb = currentBuf.some((x) => x.academicMorph?.posGroup === 'verb');
      clauseHierarchy.push({
        unit: currentBuf.map((x) => x.inflected).join(' '),
        pauseType: hasVerb ? '주절/서술절' : '명사구/전치사구',
        role: `${currentBuf[0]?.korContextual || ''} ~ ${currentBuf[currentBuf.length - 1]?.korContextual || ''} (제${idx}어절 매듭)`
      });
      currentBuf = [];
    }
    currentBuf.push(w);
  });

  if (currentBuf.length > 0) {
    const hasVerb = currentBuf.some((x) => x.academicMorph?.posGroup === 'verb');
    clauseHierarchy.push({
      unit: currentBuf.map((x) => x.inflected).join(' '),
      pauseType: hasVerb ? '종결 서술절' : '종결 보어구',
      role: `${currentBuf[0]?.korContextual || ''} ~ ${currentBuf[currentBuf.length - 1]?.korContextual || ''} (제${words.length}어절 종결)`
    });
  }

  const cantillationExegesis = `본 헬라어 절은 총 ${words.length}어절, ${clauseHierarchy.length}개 통사 마디로 구성되며 정동사 ${mainVerbsCount}개와 분사 ${ptcCount}개가 문장의 핵심 시제·양상 구조를 형성합니다.`;
  return { clauseHierarchy, cantillationExegesis };
}

/**
 * 절 단위 품사·구문 딥리서치 프로파일러 (합계 100% 일치 보장)
 */
export function buildVerseMorphoProfile(words = [], isOT = false) {
  const posCounts = { verb: 0, noun: 0, adjective: 0, pronoun: 0, particle: 0, article: 0, other: 0 };
  const verbs = [];
  const nouns = [];

  words.forEach((w) => {
    const group = w.academicMorph?.posGroup || 'other';
    posCounts[group] = (posCounts[group] || 0) + 1;
    if (group === 'verb') verbs.push(w);
    if (group === 'noun') nouns.push(w);
  });

  const total = words.length || 1;
  const verbRatio = Math.round((posCounts.verb / total) * 100);
  const nounRatio = Math.round((posCounts.noun / total) * 100);
  const particleAndArt = posCounts.particle + posCounts.article;

  return {
    totalWords: words.length,
    posCounts,
    verbRatio,
    nounRatio,
    keyVerbs: verbs.map((v) => ({
      word: v.inflected,
      kor: v.korContextual,
      eng: v.eng,
      detail: v.academicMorph?.summary || v.grammarDecoded,
      strongs: v.strongs
    })),
    keyNouns: nouns.slice(0, 6).map((n) => ({
      word: n.inflected,
      kor: n.korContextual,
      role: n.academicMorph?.syntacticRole || ''
    })),
    syntaxSummary: isOT
      ? `히브리어 원문 ${words.length}어절 중 동사 ${posCounts.verb}개(${verbRatio}%), 명사 ${posCounts.noun}개(${nounRatio}%), 기능어(전치사·접속사·관사) ${particleAndArt}개로 구성되어 있습니다.`
      : `헬라어 원문 ${words.length}어절 중 동사 ${posCounts.verb}개(${verbRatio}%), 명사 ${posCounts.noun}개(${nounRatio}%), 기능어(전치사·접속사·관사) ${particleAndArt}개로 구성되어 있습니다.`
  };
}

/**
 * 학술 논문 / 강해용 Markdown 1:1 대조 분석표 생성기
 */
export function exportAcademicMarkdownTable({ bookKo, chapter, verse, koText, webText, words = [] }) {
  let md = `## ${bookKo} ${chapter}:${verse} — 원어 형태론·구문론 1:1 정밀 분석표\n\n`;
  md += `- **개역개정 4판**: ${koText}\n`;
  if (webText) md += `- **WEB (English)**: ${webText}\n\n`;
  md += `| # | 원어(본문) | 원형(Lemma) | 본문 독음 | Strong's | 품사 | 정밀 형태론 파싱 | 구문 역할 | 영문 직역 | 한글 문맥역 |\n`;
  md += `|---|---|---|---|---|---|---|---|---|---|\n`;

  words.forEach((w, idx) => {
    const m = w.academicMorph || {};
    md += `| ${idx + 1} | ${w.inflected} | ${w.lemma} | ${w.pron || '-'} | ${w.strongs} | ${m.posKo || w.grammarPos} | ${m.summary || w.grammarDecoded} | ${m.syntacticRole || '-'} | ${w.eng} | ${w.korContextual} |\n`;
  });

  return md;
}
