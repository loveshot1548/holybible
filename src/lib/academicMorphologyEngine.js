// src/lib/academicMorphologyEngine.js
// 학술 논문급 히브리어(ETCBC/OSHM) · 헬라어(Robinson) 형태소 분해 · 구문 역할 추론 · 품사 컬러 매핑 엔진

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
    label: '전치사·접속사',
    en: 'Prep/Conj/Part',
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
  C: { pos: '접속사', label: '접속사 וְ(그리고)' },
  R: { pos: '전치사', label: '전치사(ב/ל/כ/מ)' },
  Td: { pos: '정관사', label: '정관사 הַ(그)' },
  Ti: { pos: '의문사', label: '의문불변사 הֲ' },
  Tr: { pos: '관계사', label: '관계사 שֶׁ' }
};

// 구문 역할 자동 추론
function inferSyntacticRole(features, isOT) {
  if (features.posGroup === 'verb') {
    if (features.mood?.includes('분사')) return '서술/수식 분사(Participle)';
    if (features.mood?.includes('부정사')) return '목적/보어 부정사(Infinitive)';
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
  if (features.posGroup === 'particle') return '절 연결 / 관계 표지';
  if (features.posGroup === 'adjective') return '명사 수식 / 서술 형용사';
  if (features.posGroup === 'article') return '한정 관사(Definite)';
  return '보조 어휘';
}

/**
 * 학술 정밀 형태론 파서 (Robinson Greek + ETCBC + OSHM 복합 형태소 분해)
 */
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
    morphemes: [],
    syntacticRole: '보조 어휘',
    style: POS_STYLE_MAP.other
  };

  if (!rawCode || typeof rawCode !== 'string') return base;
  const code = rawCode.trim();

  // 1) 헬라어 Robinson 코드 (예: V-AAP-NSM, N-GSF, T-NSM, CONJ, PREP)
  if (!isOT || code.includes('-') || ['CONJ', 'PREP', 'ADV', 'PRT', 'INJ', 'COND'].includes(code)) {
    const simple = { CONJ: '접속사', PREP: '전치사', ADV: '부사', PRT: '불변사', INJ: '감탄사', COND: '조건접속사' };
    if (simple[code]) {
      const res = { ...base, posGroup: 'particle', posKo: simple[code], summary: simple[code], style: POS_STYLE_MAP.particle };
      res.syntacticRole = inferSyntacticRole(res, false);
      return res;
    }

    const [pos, d = '', ex = ''] = code.split('-');
    if (pos === 'V') {
      const tense = GRK_TENSE[d[0]] || '';
      const voice = GRK_VOICE[d[1]] || '';
      const mood = GRK_MOOD[d[2]] || '';
      let person = '', number = '', gender = '', caseCode = '', caseName = '';

      if (d[2] === 'P') {
        caseCode = ex[0] || d[4] || '';
        caseName = GRK_CASE[caseCode] || '';
        number = GRK_NUM[ex[1] || d[5] || ''] || '';
        gender = GRK_GEN[ex[2] || d[6] || ''] || '';
      } else {
        const pChar = (ex[0] && /[123]/.test(ex[0])) ? ex[0] : (d[3] && /[123]/.test(d[3]) ? d[3] : '');
        person = pChar ? `${pChar}인칭` : '';
        number = GRK_NUM[ex[1] || d[4] || ''] || '';
      }

      const summary = [tense, voice, mood, person, caseName, gender, number].filter(Boolean).join(' · ');
      const res = {
        ...base,
        posGroup: 'verb',
        posKo: d[2] === 'P' ? '동사(분사)' : '동사',
        summary: summary || '동사',
        tense, voice, mood, person, gender, number, caseCode, caseName,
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
      X: ['pronoun', '부정대명사']
    };
    if (posMap[pos]) {
      const [group, posKo] = posMap[pos];
      let person = '', caseCode = '', number = '', gender = '';
      if (pos === 'P' && /[123]/.test(d[0] || '')) {
        person = `${d[0]}인칭`;
        caseCode = d[1] || '';
        number = GRK_NUM[d[2] || ''] || '';
      } else {
        caseCode = d[0] || '';
        number = GRK_NUM[d[1] || ''] || '';
        gender = GRK_GEN[d[2] || ''] || '';
      }
      const caseName = GRK_CASE[caseCode] || '';
      const summary = [posKo, person, caseName, gender, number].filter(Boolean).join(' · ');
      const res = {
        ...base,
        posGroup: group,
        posKo,
        summary,
        person, caseCode, caseName, gender, number,
        style: POS_STYLE_MAP[group]
      };
      res.syntacticRole = inferSyntacticRole(res, false);
      return res;
    }
  }

  // 2) 히브리어 ETCBC 점(.) 표기 (예: verb.qal.perf.p3.m.sg / subs.m.sg.c)
  if (code.includes('.')) {
    const p = code.split('.');
    const main = p[0];
    if (main === 'verb') {
      const stemMap = { qal: '칼(Qal)', nif: '니팔(Niphal)', piel: '피엘(Piel)', pual: '푸알(Pual)', hif: '히필(Hiphil)', hof: '호팔(Hophal)', hit: '히트파엘(Hithpael)' };
      const aspMap = { perf: '완료(Qatal)', impf: '미완료(Yiqtol)', wayq: '바이크톨(Wayyiqtol)', ptca: '능동분사', ptcp: '수동분사', infc: '연계부정사', infa: '절대부정사', impv: '명령형' };
      const stem = stemMap[p[1]] || p[1] || '';
      const tense = aspMap[p[2]] || p[2] || '';
      const person = p.find((x) => /^p[123]$/.test(x))?.replace('p', '') + (p.some((x) => /^p[123]$/.test(x)) ? '인칭' : '') || '';
      const gender = p.includes('m') ? '남성' : p.includes('f') ? '여성' : p.includes('u') ? '공성' : '';
      const number = p.includes('sg') ? '단수' : p.includes('pl') ? '복수' : '';
      const res = {
        ...base,
        posGroup: 'verb',
        posKo: '동사',
        stem, tense, person, gender, number,
        summary: [stem, tense, person, gender, number].filter(Boolean).join(' · '),
        style: POS_STYLE_MAP.verb
      };
      res.syntacticRole = inferSyntacticRole(res, true);
      return res;
    }

    if (['subs', 'nmpr', 'adjv'].includes(main)) {
      const group = main === 'adjv' ? 'adjective' : 'noun';
      const posKo = main === 'nmpr' ? '고유명사' : main === 'adjv' ? '형용사' : '명사';
      const gender = p[1] === 'm' ? '남성' : p[1] === 'f' ? '여성' : '공성';
      const number = p[2] === 'sg' ? '단수' : p[2] === 'pl' ? '복수' : p[2] === 'du' ? '쌍수' : '';
      const state = p[3] === 'c' ? '연계형(Construct)' : p[3] === 'a' ? '절대형(Absolute)' : '';
      const res = {
        ...base,
        posGroup: group,
        posKo,
        gender, number, state,
        caseCode: p[3] === 'c' ? 'CONSTRUCT' : '',
        summary: [posKo, state, gender, number].filter(Boolean).join(' · '),
        style: POS_STYLE_MAP[group]
      };
      res.syntacticRole = inferSyntacticRole(res, true);
      return res;
    }

    const mapSimple = { prep: ['particle', '전치사'], conj: ['particle', '접속사'], art: ['article', '정관사'], prps: ['pronoun', '인칭대명사'], prde: ['pronoun', '지시대명사'], advb: ['particle', '부사'], nega: ['particle', '부정사'] };
    if (mapSimple[main]) {
      const [group, posKo] = mapSimple[main];
      const res = { ...base, posGroup: group, posKo, summary: posKo, style: POS_STYLE_MAP[group] };
      res.syntacticRole = inferSyntacticRole(res, true);
      return res;
    }
  }

  // 3) 히브리어 OSHM 복합 형태소 코드 (예: HR/Ncfsa, HC/Vqw3ms/Sp3ms) — 접두사/어근/접미사 100% 분해!
  if (/^H[A-Z]/.test(code)) {
    const segs = code.replace(/^H/, '').split('/');
    const morphemes = [];
    let coreResult = { ...base };

    segs.forEach((seg) => {
      if (HEB_PREFIX_OSHM[seg]) {
        morphemes.push(HEB_PREFIX_OSHM[seg]);
      } else if (seg.startsWith('Sp')) {
        const p = seg[2] ? `${seg[2]}인칭` : '';
        const g = seg[3] === 'm' ? '남성' : seg[3] === 'f' ? '여성' : '공성';
        const n = seg[4] === 's' ? '단수' : seg[4] === 'p' ? '복수' : '';
        morphemes.push({ pos: '인칭접미사', label: `접미사(${p} ${g} ${n})`.trim() });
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
          stem, tense, person, gender, number,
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
          gender, number, state,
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
 * 절 단위 품사·구문 딥리서치 프로파일러 (논문용 통계 요약)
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
      ? `히브리어 원문 ${words.length}어절 중 동사 ${posCounts.verb}개(${verbRatio}%), 명사 ${posCounts.noun}개(${nounRatio}%)로 구성되어 있습니다.`
      : `헬라어 원문 ${words.length}어절 중 동사 ${posCounts.verb}개(${verbRatio}%), 명사 ${posCounts.noun}개(${nounRatio}%)로 구성되어 있습니다.`
  };
}

/**
 * 학술 논문 / 강해용 Markdown 1:1 대조 분석표 생성기
 */
export function exportAcademicMarkdownTable({ bookKo, chapter, verse, koText, webText, words = [] }) {
  let md = `## ${bookKo} ${chapter}:${verse} — 원어 형태론·구문론 1:1 정밀 분석표\n\n`;
  md += `- **개역개정 4판**: ${koText}\n`;
  if (webText) md += `- **WEB (English)**: ${webText}\n\n`;
  md += `| # | 원어(본문) | 원형(Lemma) | 음역 | Strong's | 품사 | 정밀 형태론 파싱 | 구문 역할 | 영문 직역 | 한글 문맥역 |\n`;
  md += `|---|---|---|---|---|---|---|---|---|---|\n`;

  words.forEach((w, idx) => {
    const m = w.academicMorph || {};
    md += `| ${idx + 1} | ${w.inflected} | ${w.lemma} | ${w.pron || '-'} | ${w.strongs} | ${m.posKo || w.grammarPos} | ${m.summary || w.grammarDecoded} | ${m.syntacticRole || '-'} | ${w.eng} | ${w.korContextual} |\n`;
  });

  return md;
}