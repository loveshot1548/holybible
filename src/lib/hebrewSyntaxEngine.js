// src/lib/hebrewSyntaxEngine.js
// 마소라 억양 악센트(Te'amim) 정밀 구문론 분석기 (실룩 vs 메테그 구분 · 단일절/이분절 라벨 정합성 보정)

const ACCENTS = {
  // 제1급: 대휴지 (Emperors) - 절/대주제 분할
  ATNACH: '\u0591',      // ֑ (아트나흐: 전반부 대휴지)
  SILLUQ: '\u05BD',      // ֽ (절 끝에서는 실룩, 절 중간에서는 강세부호 메테그!)
  SOF_PASUQ: '\u05C3',   // ׃ (절 종결 부호 소프 파숙)

  // 제2급: 주분리 (Kings) - 절 내 핵심 통사구 분할
  SEGOLTA: '\u0592',     // ֒ (세골타)
  ZAQEF_QATON: '\u0594', // ֔ (자케프 카톤)
  ZAQEF_GADOL: '\u0595', // ֕ (자케프 가돌)
  TIFCHA: '\u0596',      // ֖ (팁하: 대휴지 직전 분리)

  // 제3급: 차분리 (Dukes) - 세부 부사구/수식구 한정
  REVIA: '\u0597',       // ֗ (레비아)
  PASHTA: '\u0599',      // ֤ (파쉬타)
  YETIV: '\u059A',       // ֚ (예티브)
  TEVIR: '\u059B',       // ֛ (테비르)
  ZARQA: '\u0598',       // ֘ (자르카)

  // 제4급: 소분리 (Counts)
  GERESH: '\u059C',      // ֜ (게레쉬)
  GARSHAYIM: '\u059E',   // ֞ (가르샤임)
  PAZER: '\u05A1',       // ֡ (파제르)
  TELISHA_G: '\u05A0'    // ֠ (텔리샤 그돌라)
};

function getWordAccent(text, isLastWord = false, hasAtnachInVerse = false) {
  if (!text) return { level: 5, name: '연결 사슬', type: '종속 결합' };

  // 절의 마지막 어절이거나 소프 파숙(׃)이 동반된 경우에만 실룩(Silluq) 대휴지로 판정 (절 중간 \u05BD는 메테그 강세부호)
  const isVerseEndSilluq = text.includes(ACCENTS.SOF_PASUQ) || (isLastWord && text.includes(ACCENTS.SILLUQ));
  if (isVerseEndSilluq) {
    return {
      level: 1,
      name: '실룩 (Silluq)',
      type: hasAtnachInVerse ? '절 종결 대휴지 (B부 종결)' : '절 종결 대휴지 (단일절 완결)'
    };
  }
  if (text.includes(ACCENTS.ATNACH)) {
    return { level: 1, name: '아트나흐 (Atnach)', type: '전반부 대휴지 (A부 종결)' };
  }
  if (text.includes(ACCENTS.TIFCHA)) {
    return { level: 2, name: '팁하 (Tifcha)', type: '대휴지 선행 서술 마디 분할' };
  }
  if (text.includes(ACCENTS.ZAQEF_QATON) || text.includes(ACCENTS.ZAQEF_GADOL)) {
    return { level: 2, name: '자케프 (Zaqef)', type: '핵심 주어/목적어구 분할' };
  }
  if (text.includes(ACCENTS.SEGOLTA)) {
    return { level: 2, name: '세골타 (Segolta)', type: '전반부 주분리' };
  }
  if (text.includes(ACCENTS.REVIA)) {
    return { level: 3, name: '레비아 (Revia)', type: '수식 부사구 한정' };
  }
  if (text.includes(ACCENTS.PASHTA) || text.includes(ACCENTS.YETIV)) {
    return { level: 3, name: '파쉬타/예티브', type: '어구 분리' };
  }
  if (text.includes(ACCENTS.TEVIR)) {
    return { level: 3, name: '테비르 (Tevir)', type: '보조 분리' };
  }
  return { level: 5, name: '연결부호(Sharath)', type: '단어 결합 사슬' };
}

export function analyzeHebrewSyntaxFromWords(words) {
  if (!words || !Array.isArray(words) || words.length === 0) return null;

  // 먼저 절 전체에서 아트나흐(Atnach) 위치 사전 탐색
  const atnachIndex = words.findIndex((w) => {
    const raw = w.inflected || w.original_word || '';
    return raw.includes(ACCENTS.ATNACH);
  });
  const hasAtnach = atnachIndex !== -1;

  const clauseHierarchy = [];
  let currentUnitWords = [];

  words.forEach((w, idx) => {
    const rawWord = w.inflected || w.original_word || '';
    const isLastWord = idx === words.length - 1;
    currentUnitWords.push(rawWord);
    const accent = getWordAccent(rawWord, isLastWord, hasAtnach);

    // Level 1 또는 2 분리 악센트, 혹은 마지막 어절에서 통사 마디 분할
    if (accent.level <= 2 || isLastWord) {
      const partPrefix = !hasAtnach
        ? '[단일절]'
        : idx <= atnachIndex
        ? '[A부 선행절]'
        : '[B부 귀결절]';

      clauseHierarchy.push({
        unit: currentUnitWords.join(' '),
        pauseType: isLastWord && accent.level > 2 ? '실룩 (Silluq)' : accent.name,
        role: `${partPrefix} ${isLastWord && accent.level > 2 ? (hasAtnach ? '절 종결 대휴지 (B부 종결)' : '절 종결 대휴지 (단일절 완결)') : accent.type} (제${idx + 1}어절 매듭)`
      });
      currentUnitWords = [];
    }
  });

  const cantillationExegesis = hasAtnach
    ? `본 절은 마소라 악센트 체계에 따라 제${atnachIndex + 1}어절의 아트나흐(Atnach, ֑) 대휴지에서 전반부(A부)와 후반부(B부)로 양분됩니다. 전반부는 사건의 배경과 주체를 제시하고, 후반부는 그 귀결과 신학적 완결을 선포합니다.`
    : `본 절은 아트나흐 없이 단일 대휴지(Silluq, ֽ)로 완결되는 압축 구문으로, 총 ${clauseHierarchy.length}개 마디가 끊어지지 않고 하나의 완결된 진술로 이어집니다.`;

  return {
    clauseHierarchy,
    cantillationExegesis
  };
}
