// src/lib/biblicalExegesisEngine.js
// 원어성경 강해·인용 학술 출처 메타데이터 + 히브리어/헬라어 정밀 파싱 + 문구별(Phrase-by-Phrase) 정상 표기 통합 엔진
import { supabase } from './supabase';
import {
  POS_STYLE_MAP,
  parseAcademicMorphology,
  resolveBiblicalMeaning,
  getInflectedPronunciation,
  analyzeGreekSyntaxFromWords,
  cleanEngGlossText,
  cleanKoreanText
} from './academicMorphologyEngine';
import { analyzeHebrewSyntaxFromWords } from './hebrewSyntaxEngine';

// =====================================================================
// 1. 66권 정경 정규화 마스터 (한글 · 영문 · 약어 · 구약/신약 판별)
// =====================================================================
export const CANON_66_META = [
  { ko: '창세기', en: 'Genesis', abbr: '창', isOT: true, section: '모세오경' },
  { ko: '출애굽기', en: 'Exodus', abbr: '출', isOT: true, section: '모세오경' },
  { ko: '레위기', en: 'Leviticus', abbr: '레', isOT: true, section: '모세오경' },
  { ko: '민수기', en: 'Numbers', abbr: '민', isOT: true, section: '모세오경' },
  { ko: '신명기', en: 'Deuteronomy', abbr: '신', isOT: true, section: '모세오경' },
  { ko: '여호수아', en: 'Joshua', abbr: '수', isOT: true, section: '역사서' },
  { ko: '사사기', en: 'Judges', abbr: '삿', isOT: true, section: '역사서' },
  { ko: '룻기', en: 'Ruth', abbr: '룻', isOT: true, section: '역사서' },
  { ko: '사무엘상', en: '1 Samuel', abbr: '삼상', isOT: true, section: '역사서' },
  { ko: '사무엘하', en: '2 Samuel', abbr: '삼하', isOT: true, section: '역사서' },
  { ko: '열왕기상', en: '1 Kings', abbr: '왕상', isOT: true, section: '역사서' },
  { ko: '열왕기하', en: '2 Kings', abbr: '왕하', isOT: true, section: '역사서' },
  { ko: '역대상', en: '1 Chronicles', abbr: '대상', isOT: true, section: '역사서' },
  { ko: '역대하', en: '2 Chronicles', abbr: '대하', isOT: true, section: '역사서' },
  { ko: '에스라', en: 'Ezra', abbr: '스', isOT: true, section: '역사서' },
  { ko: '느헤미야', en: 'Nehemiah', abbr: '느', isOT: true, section: '역사서' },
  { ko: '에스더', en: 'Esther', abbr: '에', isOT: true, section: '역사서' },
  { ko: '욥기', en: 'Job', abbr: '욥', isOT: true, section: '시가서' },
  { ko: '시편', en: 'Psalms', abbr: '시', isOT: true, section: '시가서' },
  { ko: '잠언', en: 'Proverbs', abbr: '잠', isOT: true, section: '시가서' },
  { ko: '전도서', en: 'Ecclesiastes', abbr: '전', isOT: true, section: '시가서' },
  { ko: '아가', en: 'Song of Solomon', abbr: '아', isOT: true, section: '시가서' },
  { ko: '이사야', en: 'Isaiah', abbr: '사', isOT: true, section: '선지서' },
  { ko: '예레미야', en: 'Jeremiah', abbr: '렘', isOT: true, section: '선지서' },
  { ko: '예레미야애가', en: 'Lamentations', abbr: '애', isOT: true, section: '선지서' },
  { ko: '에스겔', en: 'Ezekiel', abbr: '겔', isOT: true, section: '선지서' },
  { ko: '다니엘', en: 'Daniel', abbr: '단', isOT: true, section: '선지서' },
  { ko: '호세아', en: 'Hosea', abbr: '호', isOT: true, section: '선지서' },
  { ko: '요엘', en: 'Joel', abbr: '욜', isOT: true, section: '선지서' },
  { ko: '아모스', en: 'Amos', abbr: '암', isOT: true, section: '선지서' },
  { ko: '오바댜', en: 'Obadiah', abbr: '옵', isOT: true, section: '선지서' },
  { ko: '요나', en: 'Jonah', abbr: '욘', isOT: true, section: '선지서' },
  { ko: '미가', en: 'Micah', abbr: '미', isOT: true, section: '선지서' },
  { ko: '나훔', en: 'Nahum', abbr: '나', isOT: true, section: '선지서' },
  { ko: '하박국', en: 'Habakkuk', abbr: '합', isOT: true, section: '선지서' },
  { ko: '스바냐', en: 'Zephaniah', abbr: '습', isOT: true, section: '선지서' },
  { ko: '학개', en: 'Haggai', abbr: '학', isOT: true, section: '선지서' },
  { ko: '스가랴', en: 'Zechariah', abbr: '슥', isOT: true, section: '선지서' },
  { ko: '말라기', en: 'Malachi', abbr: '말', isOT: true, section: '선지서' },
  { ko: '마태복음', en: 'Matthew', abbr: '마', isOT: false, section: '복음서' },
  { ko: '마가복음', en: 'Mark', abbr: '막', isOT: false, section: '복음서' },
  { ko: '누가복음', en: 'Luke', abbr: '눅', isOT: false, section: '복음서' },
  { ko: '요한복음', en: 'John', abbr: '요', isOT: false, section: '복음서' },
  { ko: '사도행전', en: 'Acts', abbr: '행', isOT: false, section: '역사서' },
  { ko: '로마서', en: 'Romans', abbr: '롬', isOT: false, section: '서신서' },
  { ko: '고린도전서', en: '1 Corinthians', abbr: '고전', isOT: false, section: '서신서' },
  { ko: '고린도후서', en: '2 Corinthians', abbr: '고후', isOT: false, section: '서신서' },
  { ko: '갈라디아서', en: 'Galatians', abbr: '갈', isOT: false, section: '서신서' },
  { ko: '에베소서', en: 'Ephesians', abbr: '엡', isOT: false, section: '서신서' },
  { ko: '빌립보서', en: 'Philippians', abbr: '빌', isOT: false, section: '서신서' },
  { ko: '골로새서', en: 'Colossians', abbr: '골', isOT: false, section: '서신서' },
  { ko: '데살로니가전서', en: '1 Thessalonians', abbr: '살전', isOT: false, section: '서신서' },
  { ko: '데살로니가후서', en: '2 Thessalonians', abbr: '살후', isOT: false, section: '서신서' },
  { ko: '디모데전서', en: '1 Timothy', abbr: '딤전', isOT: false, section: '서신서' },
  { ko: '디모데후서', en: '2 Timothy', abbr: '딤후', isOT: false, section: '서신서' },
  { ko: '디도서', en: 'Titus', abbr: '딛', isOT: false, section: '서신서' },
  { ko: '빌레몬서', en: 'Philemon', abbr: '몬', isOT: false, section: '서신서' },
  { ko: '히브리서', en: 'Hebrews', abbr: '히', isOT: false, section: '서신서' },
  { ko: '야고보서', en: 'James', abbr: '약', isOT: false, section: '서신서' },
  { ko: '베드로전서', en: '1 Peter', abbr: '벧전', isOT: false, section: '서신서' },
  { ko: '베드로후서', en: '2 Peter', abbr: '벧후', isOT: false, section: '서신서' },
  { ko: '요한일서', en: '1 John', abbr: '요일', isOT: false, section: '서신서' },
  { ko: '요한이서', en: '2 John', abbr: '요이', isOT: false, section: '서신서' },
  { ko: '요한삼서', en: '3 John', abbr: '요삼', isOT: false, section: '서신서' },
  { ko: '유다서', en: 'Jude', abbr: '유', isOT: false, section: '서신서' },
  { ko: '요한계시록', en: 'Revelation', abbr: '계', isOT: false, section: '예언서' }
];

const CANON_LOOKUP = {};
CANON_66_META.forEach((b) => {
  const noSpace = b.en.replace(/\s+/g, '');
  [b.ko, b.en, b.abbr, noSpace, b.en.toLowerCase(), noSpace.toLowerCase()].forEach((k) => {
    CANON_LOOKUP[k] = b;
  });
  if (b.en === 'Psalms') CANON_LOOKUP['Psalm'] = CANON_LOOKUP['psalm'] = b;
  if (b.en === 'Song of Solomon') CANON_LOOKUP['Song of Songs'] = CANON_LOOKUP['Song'] = b;
  if (b.ko === '예레미야애가') CANON_LOOKUP['애가'] = b;
});

export function resolveCanonMeta(rawBook) {
  if (!rawBook) return CANON_66_META[0];
  const s = String(rawBook).trim();
  return CANON_LOOKUP[s] || CANON_LOOKUP[s.toLowerCase()] || CANON_LOOKUP[s.replace(/\s+/g, '').toLowerCase()] || CANON_66_META[0];
}

export function parseReferenceToCoords(refStr) {
  if (!refStr || typeof refStr !== 'string') return null;
  const clean = refStr.trim();
  const m = clean.match(/([가-힣a-zA-Z0-9]+)\s*(\d+)\s*(?:장|편|:)\s*(\d+)?/);
  if (!m) return null;
  const meta = resolveCanonMeta(m[1]);
  return {
    bookKo: meta.ko,
    bookEn: meta.en,
    isOT: meta.isOT,
    chapter: Math.max(1, parseInt(m[2], 10) || 1),
    verse: Math.max(1, parseInt(m[3], 10) || 1)
  };
}

// =====================================================================
// 2. 10대 학술 연구 코퍼스 & 권위 주석가 출처 레지스트리 (Provenance Metadata)
// =====================================================================
export const SCHOLARLY_SOURCE_REGISTRY = {
  primary_ot: {
    code: 'BHS / WLC 4.20',
    titleKo: '히브리어 구약 비평 원전',
    authorKo: '티베리아스 마소라 사본 · BHS 비평위원회',
    workTitle: 'Biblia Hebraica Stuttgartensia (BHS) · Westminster Leningrad Codex (WLC)',
    edition: "OpenScriptures Hebrew Bible (OSHB) · Strong's & BDB Lexicon",
    era: 'A.D. 1008 레닌그라드 사본 기반',
    tradition: '마소라 본문(MT) 비평판'
  },
  primary_nt: {
    code: 'NA28 / SBLGNT',
    titleKo: '헬라어 신약 비평 원전',
    authorKo: '네슬레-알란트 사본비평위원회 · SBL',
    workTitle: 'Nestle-Aland Novum Testamentum Graece (NA28) · SBLGNT',
    edition: "MorphGNT · Robinson-Pierpont · Thayer's & Strong's Lexicon",
    era: '2~4세기 파피루스·대문자 사본 비평',
    tradition: '신약 사본 비평 표준판'
  },
  tsk: {
    code: 'TSK + OpenBible',
    titleKo: '상호교차참조',
    authorKo: 'R. A. 토레이 · 제롬 스미스 편찬',
    workTitle: 'Treasury of Scripture Knowledge (TSK) & OpenBible Cross-Reference Index',
    era: '1836년 초판 · 현대 가중치 검증',
    tradition: '정경 내 성경 해석(Scriptura Sui Ipsius Interpres)'
  },
  syntax_ot: {
    code: "BHS Te'amim",
    titleKo: 'BHS 히브리어 구문론·악센트',
    authorKo: '티베리아스 마소라 학파',
    workTitle: 'Masoretic Cantillation & Hebrew Clause Hierarchy (WLC/OSHB)',
    era: 'A.D. 7~10세기 마소라 구문 전승',
    tradition: '구약 원문 구문·절 단락 분석'
  },
  syntax_nt: {
    code: 'NA28 Syntax',
    titleKo: 'NA28 헬라어 구문론',
    authorKo: '코이네 헬라어 구문 분석 엔진',
    workTitle: 'Koine Greek Clause & Participial/Case Discourse Analysis',
    era: '1세기 헬레니즘·신약 코이네 문법',
    tradition: '신약 원문 문장 구조 분석'
  },
  lxx: {
    code: 'LXX Rahlfs-Hanhart',
    titleKo: '70인역(Septuagint) 구약 대조',
    authorKo: '알렉산드리아 유대인 70인 역자단',
    workTitle: 'Septuaginta (Rahlfs-Hanhart Critical Edition)',
    era: 'B.C. 3~2세기 (이집트 알렉산드리아)',
    tradition: '신약 사도들이 직접 인용한 구약 헬라어 표준역'
  },
  targumPeshitta: {
    code: 'Targum / Peshitta',
    titleKo: '아람어 타르굼 & 시리아어 페시타',
    authorKo: '온켈로스 · 요나단 / 초기 시리아 교회',
    workTitle: 'Targum Onkelos & Jonathan (Aramaic) · Syriac Peshitta',
    era: 'B.C. 1세기 ~ A.D. 2세기',
    tradition: '예수님 시대 회당 아람어 주해 및 동방 초대교회 역본'
  },
  josephus: {
    code: 'Josephus (A.D. 75–93)',
    titleKo: '플라비우스 요세푸스 1세기 사료',
    authorKo: '플라비우스 요세푸스 (Flavius Josephus)',
    workTitle: 'Antiquitates Judaicae (유대 고대사) · Bellum Judaicum (유대 전쟁사)',
    era: 'A.D. 75–93년 (로마 플라비우스 왕조기)',
    tradition: '신구약 중간사 및 1세기 팔레스타인 1차 역사 사료'
  },
  geo: {
    code: 'OpenBible Geo',
    titleKo: '성경 고고학 역사 지리',
    authorKo: 'OpenBible.info 고고학 지명 데이터베이스',
    workTitle: 'Ancient Near East & Biblical Sites Geocoding Atlas',
    era: '고대 근동~로마 제국기 실측 좌표',
    tradition: '고고학 발굴 · 지리적 문맥 대조'
  },
  matthewHenry: {
    code: 'Matthew Henry (1706)',
    titleKo: '매튜 헨리 성경 전체 주석',
    authorKo: '매튜 헨리 (Matthew Henry, 1662–1714)',
    workTitle: 'Exposition of the Old and New Testaments (6 Vols.)',
    era: '1706–1714년 (영국 체스터)',
    tradition: '청교도 개혁주의 · 경건 실천 강해'
  },
  netNotes: {
    code: 'NET Bible Notes',
    titleKo: 'NET 사본 비평 · 번역 각주',
    authorKo: 'NET Bible 번역·사본비평 위원회 (25+ 성경학자)',
    workTitle: "NET Bible Full Translator's & Text-Critical Notes (Biblical Studies Press)",
    era: '1996–2019년 (2nd Edition)',
    tradition: '원어 사본비평(TC) · 번역노트(TN) · 연구노트(SN)'
  },
  easton: {
    code: 'Easton (1897)',
    titleKo: '이스톤 성경 백과사전',
    authorKo: '매튜 조지 이스톤 (M. G. Easton, 1823–1894)',
    workTitle: 'Illustrated Bible Dictionary (3rd Edition, Thomas Nelson)',
    era: '1897년 (스코틀랜드 장로교)',
    tradition: '보수 개혁주의 역사·문화·지명 백과'
  }
};

const COMMENTATOR_CATALOG = [
  { match: /calvin|칼빈|깔뱅/i, authorKo: '존 칼빈 (John Calvin, 1509–1564)', workTitle: 'Commentaries on the Bible (제네바 성경주석)', era: '1540–1564년', tradition: '종교개혁 · 개혁주의 역사문법 주해' },
  { match: /keil|delitzsch|카일|델리취/i, authorKo: 'C. F. 카일 & F. 델리취 (Keil & Delitzsch)', workTitle: 'Biblical Commentary on the Old Testament (구약 주석)', era: '1861–1891년', tradition: '보수 루터교 · 구약 히브리어 문법 주해' },
  { match: /matthew\s*henry|매튜\s*헨리|헨리/i, authorKo: '매튜 헨리 (Matthew Henry, 1662–1714)', workTitle: 'Exposition of the Old and New Testaments', era: '1706–1714년', tradition: '청교도 개혁주의 강해' },
  { match: /barnes|반즈/i, authorKo: '앨버트 반즈 (Albert Barnes, 1798–1870)', workTitle: 'Notes on the Old & New Testaments', era: '1832–1870년', tradition: '미국 장로교 · 실용적 절별 주해' },
  { match: /gill|길/i, authorKo: '존 길 (John Gill, 1697–1771)', workTitle: 'Exposition of the Entire Bible', era: '1746–1766년', tradition: '개혁 침례교 · 탈무드/타르굼 비교 주해' },
  { match: /jamieson|fausset|brown|jfb/i, authorKo: '제이미슨 · 포셋 · 브라운 (JFB)', workTitle: 'Commentary Critical and Explanatory on the Whole Bible', era: '1871년', tradition: '복음주의 비평·해설 주석' },
  { match: /bengel|벵겔/i, authorKo: '요한 A. 벵겔 (J. A. Bengel, 1687–1752)', workTitle: 'Gnomon Novi Testamenti (신약 원어 지침)', era: '1742년', tradition: '경건주의 · 신약 헬라어 정밀 주해' },
  { match: /meyer|마이어/i, authorKo: 'H. A. W. 마이어 (H. A. W. Meyer, 1800–1873)', workTitle: 'Critical and Exegetical Commentary on the NT', era: '1832–1859년', tradition: '독일 역사·문법적 신약 원어 주해' },
  { match: /robertson|로버트슨/i, authorKo: 'A. T. 로버트슨 (A. T. Robertson, 1863–1934)', workTitle: 'Word Pictures in the New Testament', era: '1930–1933년', tradition: '신약 헬라어 문법·어휘 그림 주해' },
  { match: /vincent|빈센트/i, authorKo: '마빈 R. 빈센트 (Marvin R. Vincent, 1834–1922)', workTitle: 'Word Studies in the New Testament', era: '1887–1900년', tradition: '신약 원어 어휘 연구' },
  { match: /ellicott|엘리콧/i, authorKo: '찰스 J. 엘리콧 (C. J. Ellicott, 1819–1905)', workTitle: 'Commentary for English Readers', era: '1878–1884년', tradition: '영국 성공회 · 문법적 석의' },
  { match: /pulpit|강단/i, authorKo: 'H. D. M. 스펜스 & J. S. 엑셀 편찬', workTitle: 'The Pulpit Commentary (강단 주석, 23권)', era: '1880–1919년', tradition: '학술 주해 + 설교 개요 종합' },
  { match: /poole|풀/i, authorKo: '매튜 풀 (Matthew Poole, 1624–1679)', workTitle: 'Annotations upon the Holy Bible / Synopsis Criticorum', era: '1669–1685년', tradition: '청교도 개혁주의 · 고전 주석 집대성' },
  { match: /clarke|클라크/i, authorKo: '아담 클라크 (Adam Clarke, 1762–1832)', workTitle: 'Commentary on the Whole Bible', era: '1810–1826년', tradition: '웨슬리안 · 셈어/고대역본 비교 주해' },
  { match: /spurgeon|스펄전/i, authorKo: '찰스 H. 스펄전 (C. H. Spurgeon, 1834–1892)', workTitle: 'The Treasury of David (다윗의 보고)', era: '1869–1885년', tradition: '개혁 침례교 · 시편 설교 강해' },
  { match: /maclaren|맥라렌/i, authorKo: '알렉산더 맥라렌 (Alexander MacLaren, 1826–1910)', workTitle: 'Expositions of Holy Scripture', era: '1904–1910년', tradition: '강해 설교의 대가 · 문맥 중심 강해' },
  { match: /alford|알포드/i, authorKo: '헨리 알포드 (Henry Alford, 1810–1871)', workTitle: 'The Greek Testament (헬라어 신약 주석)', era: '1849–1861년', tradition: '신약 사본비평·헬라어 정밀 석의' },
  { match: /cambridge|케임브리지/i, authorKo: '케임브리지 성경 주석 위원회', workTitle: 'Cambridge Bible for Schools and Colleges', era: '1878–1918년', tradition: '역사적 배경·본문 주해' },
  { match: /wesley|웨슬리/i, authorKo: '존 웨슬리 (John Wesley, 1703–1791)', workTitle: 'Explanatory Notes upon the Old & New Testaments', era: '1755–1765년', tradition: '복음주의 · 성화 중심 간명 주해' }
];

export function resolveCommentaryProvenance(commentatorRaw, isOT = true) {
  const raw = String(commentatorRaw || '').trim();
  for (const item of COMMENTATOR_CATALOG) {
    if (item.match.test(raw)) {
      return { ...item, rawLabel: raw || item.authorKo };
    }
  }
  return {
    authorKo: raw || (isOT ? '구약 고전 주석가' : '신약 고전 주석가'),
    workTitle: raw ? `${raw} Biblical Commentary` : 'Classical Exegetical Commentary Corpus',
    era: '역사·문법적 성경주해 전승',
    tradition: isOT ? '구약 BHS 원문 기반 주해' : '신약 NA28 원문 기반 주해',
    rawLabel: raw || '학술 주석'
  };
}

const MANUSCRIPT_SIGLA_GLOSSARY = [
  { key: 'MT', regex: /\bMT\b/, label: 'MT (마소라 히브리어 표준 본문)' },
  { key: 'LXX', regex: /\bLXX\b/, label: 'LXX (70인역 헬라어 구약)' },
  { key: 'DSS', regex: /\b(?:DSS|4Q|1Q|Qumran)\b/, label: 'DSS (사해 두루마리 사본)' },
  { key: 'Syr', regex: /\b(?:Syr|Peshitta)\b/i, label: 'Syr (시리아어 페시타 역본)' },
  { key: 'Vg', regex: /\b(?:Vg|Vulgate)\b/i, label: 'Vg (제롬 라틴 불가타역)' },
  { key: 'Tg', regex: /\b(?:Tg|Targum)\b/i, label: 'Tg (아람어 타르굼)' },
  { key: 'NA28', regex: /\b(?:NA2[78]|UBS[45]|SBLGNT)\b/, label: 'NA28/UBS5 (현대 신약 비평본)' },
  { key: 'Sinaiticus', regex: /(?:א|Sinaiticus|\b01\b)/, label: 'א (시내산 사본, 4C)' },
  { key: 'Vaticanus', regex: /(?:\bB\b|Vaticanus|\b03\b)/, label: 'B (바티칸 사본, 4C)' },
  { key: 'Papyrus', regex: /(?:𝔓\d+|\bP\d{2}\b)/, label: '𝔓 (초기 파피루스 사본, 2–3C)' },
  { key: 'TC', regex: /\btc\b/i, label: 'tc (본문 사본비평 각주)' },
  { key: 'TN', regex: /\btn\b/i, label: 'tn (원어 번역 주해 각주)' },
  { key: 'SN', regex: /\bsn\b/i, label: 'sn (역사·신학 연구 각주)' }
];

export function extractManuscriptSigla(text) {
  if (!text || typeof text !== 'string') return [];
  const found = [];
  for (const item of MANUSCRIPT_SIGLA_GLOSSARY) {
    if (item.regex.test(text)) found.push(item);
  }
  return found.slice(0, 6);
}

export function formatScholarlyCitation({ sourceKey, commentatorRaw, refLabel, isOT = true, bodyText = '' }) {
  let meta = SCHOLARLY_SOURCE_REGISTRY[sourceKey] || (isOT ? SCHOLARLY_SOURCE_REGISTRY.primary_ot : SCHOLARLY_SOURCE_REGISTRY.primary_nt);
  if (sourceKey === 'commentary') {
    const prov = resolveCommentaryProvenance(commentatorRaw, isOT);
    meta = {
      code: prov.rawLabel,
      authorKo: prov.authorKo,
      workTitle: prov.workTitle,
      era: prov.era,
      tradition: prov.tradition
    };
  }
  const sourceHeader = `[출처: ${meta.authorKo || meta.code} · ${meta.workTitle}${meta.era ? ` (${meta.era})` : ''}${refLabel ? ` — ${refLabel}` : ''}]`;
  const cleanBody = String(bodyText || '').trim();
  return cleanBody ? `${sourceHeader}\n${cleanBody}` : sourceHeader;
}

// =====================================================================
// 3. 히브리어 · 헬라어 유니코드 정밀 정규화 & 양방향(BiDi) 격리 유틸
// =====================================================================
const HEBREW_CHAR_RE = /[\u0590-\u05FF]/;
const GREEK_CHAR_RE = /[\u0370-\u03FF\u1F00-\u1FFF]/;

export function detectScriptIsOT(text, fallbackIsOT = true) {
  if (!text || typeof text !== 'string') return fallbackIsOT;
  if (HEBREW_CHAR_RE.test(text)) return true;
  if (GREEK_CHAR_RE.test(text)) return false;
  return fallbackIsOT;
}

export function decodeHtmlSafe(text) {
  if (!text || typeof text !== 'string') return text || '';
  return text
    .replace(/&#x27;/gi, "'")
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

export function normalizeOriginalScript(text, isOT = true, mode = 'vowels') {
  if (!text || typeof text !== 'string') return '';
  let clean = decodeHtmlSafe(text).trim();
  try { clean = clean.normalize('NFC'); } catch (_) {}

  const actualOT = detectScriptIsOT(clean, isOT);
  clean = clean.replace(/[\u200E\u200F\u202A-\u202E]/g, '').trim();
  if (actualOT) {
    if (mode === 'consonants') return clean.replace(/[\u0591-\u05C7]/g, '');
    if (mode === 'vowels') return clean.replace(/[\u0591-\u05AF]/g, '');
    return clean;
  }
  return clean;
}

export function getOriginalTextStyle(isOT = true) {
  return isOT
    ? {
        fontFamily: "'SBL Hebrew', 'Ezra SIL', 'Taamey Frank CLM', 'Times New Roman', serif",
        direction: 'rtl',
        unicodeBidi: 'isolate'
      }
    : {
        fontFamily: "'SBL Greek', 'Gentium Plus', 'Cardo', 'Times New Roman', serif",
        direction: 'ltr',
        unicodeBidi: 'isolate'
      };
}

// =====================================================================
// 4. Strong's ID 정규화 + 확장 형태론 파서 (OSHB / Robinson / ETCBC 대응)
// =====================================================================
export function getStrongsCandidates(rawId) {
  if (!rawId || typeof rawId !== 'string') return [];
  const clean = rawId.trim().toUpperCase().replace(/[^HG0-9]/g, '');
  if (clean.length < 2) return [rawId.trim().toUpperCase()];
  const prefix = clean[0];
  const numPart = clean.slice(1).replace(/^0+/, '') || '0';
  return Array.from(
    new Set([
      rawId.trim().toUpperCase(),
      `${prefix}${numPart}`,
      `${prefix}${numPart.padStart(4, '0')}`,
      `${prefix}${numPart.padStart(5, '0')}`
    ])
  );
}

export function lookupStrongsInMaster(masterDict, rawId) {
  if (!masterDict || !rawId) return {};
  for (const cand of getStrongsCandidates(rawId)) {
    if (masterDict[cand]) return masterDict[cand];
  }
  return {};
}

export function parseEnhancedMorphology(rawCode, isOT) {
  const base = parseAcademicMorphology ? parseAcademicMorphology(rawCode, isOT) : null;
  const code = String(rawCode || '').trim();

  if (base && base.summary && base.summary !== code && base.posKo !== '일반' && base.posKo !== '기타') {
    return base;
  }

  if (isOT && /^H[A-Z]/.test(code)) {
    const segs = code.replace(/^H/, '').split('/').filter(Boolean);
    const prefixes = [];
    const mainSeg = segs[segs.length - 1] || '';

    for (let i = 0; i < segs.length - 1; i++) {
      const p = segs[i];
      if (p === 'C') prefixes.push('접속사(וְ)');
      else if (p === 'R') prefixes.push('전치사');
      else if (p === 'Td') prefixes.push('정관사(הַ)');
      else if (p === 'Ti') prefixes.push('의문사');
    }

    let posKo = '어휘';
    let posGroup = 'other';
    let caseCode = '';
    let syntacticRole = '문장 구성요소';
    const details = [];

    if (mainSeg.startsWith('V')) {
      posKo = '동사';
      posGroup = 'verb';
      syntacticRole = '핵심 서술어';
      const stemMap = { q: '칼(단순능동)', N: '니팔(수동)', p: '피엘(강조)', P: '푸알(강조수동)', h: '히필(사역)', H: '호팔(사역수동)', t: '히트파엘(재귀)' };
      const conjMap = { p: '완료', i: '미완료', w: '바이크톨(연속)', v: '명령법', r: '능동분사', s: '수동분사', c: '연계부정사', a: '절대부정사' };
      if (stemMap[mainSeg[1]]) details.push(stemMap[mainSeg[1]]);
      if (conjMap[mainSeg[2]]) details.push(conjMap[mainSeg[2]]);
      if (/[123]/.test(mainSeg[3] || '')) details.push(`${mainSeg[3]}인칭`);
      if (mainSeg[4] === 'm') details.push('남성');
      else if (mainSeg[4] === 'f') details.push('여성');
      else if (mainSeg[4] === 'c') details.push('공성');
      if (mainSeg[5] === 's') details.push('단수');
      else if (mainSeg[5] === 'p') details.push('복수');
    } else if (mainSeg.startsWith('N')) {
      posKo = mainSeg[1] === 'p' ? '고유명사' : '명사';
      posGroup = 'noun';
      const gMap = { m: '남성', f: '여성', b: '공성' };
      const nMap = { s: '단수', p: '복수', d: '쌍수' };
      const stMap = { a: '절대형', c: '연계형(~의)', d: '규정형' };
      if (gMap[mainSeg[2]]) details.push(gMap[mainSeg[2]]);
      if (nMap[mainSeg[3]]) details.push(nMap[mainSeg[3]]);
      if (stMap[mainSeg[4]]) details.push(stMap[mainSeg[4]]);
      if (mainSeg[4] === 'c') {
        caseCode = 'CONSTRUCT';
        syntacticRole = '연계 수식명사(~의)';
      } else {
        syntacticRole = '주어/목적어 명사';
      }
    } else if (mainSeg.startsWith('A')) {
      posKo = '형용사';
      posGroup = 'adjective';
      syntacticRole = '명사 수식어';
    } else if (mainSeg.startsWith('P') || mainSeg.startsWith('S')) {
      posKo = '대명사';
      posGroup = 'pronoun';
      syntacticRole = '지시/인칭 대명사';
    } else if (mainSeg === 'R' || mainSeg === 'To') {
      posKo = mainSeg === 'To' ? '목적격표지' : '전치사';
      posGroup = 'particle';
      syntacticRole = mainSeg === 'To' ? '직접목적어 표지(אֵת)' : '전치사구 도입';
    } else if (mainSeg === 'C') {
      posKo = '접속사';
      posGroup = 'particle';
      syntacticRole = '절·문구 연결';
    } else if (mainSeg.startsWith('D')) {
      posKo = '부사';
      posGroup = 'particle';
      syntacticRole = '서술 수식 부사';
    }

    const prefixStr = prefixes.length > 0 ? `${prefixes.join('+')}+` : '';
    const summary = `${prefixStr}${posKo}${details.length ? ` · ${details.join(' ')}` : ''}`;
    return {
      ...(base || {}),
      posKo,
      posGroup,
      caseCode: caseCode || base?.caseCode || '',
      summary,
      syntacticRole,
      style: POS_STYLE_MAP?.[posGroup] || POS_STYLE_MAP?.other || {}
    };
  }

  if (!isOT && code) {
    if (/^PRT/i.test(code)) {
      const isNeg = code.includes('-N');
      return {
        ...(base || {}),
        posKo: isNeg ? '부정불변화사' : '불변화사',
        posGroup: 'particle',
        summary: isNeg ? '부정 불변화사 (아니라/결코~않다)' : '강조·문맥 불변화사',
        syntacticRole: isNeg ? '부정 강조 표지' : '담화 표지',
        style: POS_STYLE_MAP?.particle || {}
      };
    }
    if (/^COND/i.test(code)) {
      return {
        ...(base || {}),
        posKo: '조건접속사',
        posGroup: 'particle',
        summary: '조건 접속사 (만일 ~라면)',
        syntacticRole: '조건절 도입',
        style: POS_STYLE_MAP?.particle || {}
      };
    }
    if (/^(HEB|ARAM)/i.test(code)) {
      return {
        ...(base || {}),
        posKo: '음역어',
        posGroup: 'noun',
        summary: code.startsWith('HEB') ? '히브리어 음역 고유어' : '아람어 음역 고유어',
        syntacticRole: '고유 표현',
        style: POS_STYLE_MAP?.noun || {}
      };
    }
  }

  return base || {
    posKo: '어휘',
    posGroup: 'other',
    caseCode: '',
    summary: code || '일반 어휘',
    syntacticRole: '문장 구성요소',
    style: POS_STYLE_MAP?.other || {}
  };
}

// =====================================================================
// 5. 문구별(Phrase-by-Phrase) 히브리어 · 헬라어 자동 분절 엔진
// =====================================================================
const HEBREW_CLAUSE_STARTERS = new Set(['H9005', 'H9000', 'H834', 'H3588', 'H518', 'H3651', 'H6258', 'H2009']);
const HEBREW_PREP_STRONGS = new Set(['H9003', 'H9001', 'H9002', 'H9006', 'H4480', 'H5921', 'H413', 'H854', 'H5973', 'H996', 'H8478']);
const GREEK_CLAUSE_STARTERS = new Set(['G2532', 'G1161', 'G235', 'G1063', 'G3754', 'G2443', 'G3767', 'G1487', 'G1437', 'G3739', 'G3753', 'G5613']);
const GREEK_PREP_STRONGS = new Set(['G1722', 'G1519', 'G1537', 'G1223', 'G4314', 'G575', 'G1909', 'G3326', 'G4012', 'G5259', 'G3844', 'G2596', 'G4862']);

function inferPhraseRole(phraseWords, isOT, idx) {
  if (!phraseWords || phraseWords.length === 0) return { roleLabel: '구문 문구', tone: 'neutral' };
  const first = phraseWords[0];
  const hasVerb = phraseWords.some((w) => w.isVerb || w.academicMorph?.posGroup === 'verb');
  const firstStrongs = first.strongs || '';
  const firstPos = first.academicMorph?.posGroup || first.grammarType || '';

  if (idx === 0 && (HEBREW_PREP_STRONGS.has(firstStrongs) || GREEK_PREP_STRONGS.has(firstStrongs) || first.grammarPos === '전치사')) {
    return { roleLabel: '도입 전치사구 (시간·배경)', tone: 'amber' };
  }
  if (HEBREW_PREP_STRONGS.has(firstStrongs) || GREEK_PREP_STRONGS.has(firstStrongs) || first.grammarPos === '전치사') {
    return { roleLabel: '전치사 수식구', tone: 'amber' };
  }
  if (firstStrongs === 'H853' || first.grammarPos === '목적격표지') {
    return { roleLabel: '직접 목적어구', tone: 'teal' };
  }
  if (hasVerb) {
    const mainVerb = phraseWords.find((w) => w.isVerb || w.academicMorph?.posGroup === 'verb');
    const verbHint = mainVerb?.academicMorph?.summary
      ? String(mainVerb.academicMorph.summary).split('·')[1]?.trim() || ''
      : '';
    return {
      roleLabel: verbHint ? `핵심 서술절 (${verbHint.slice(0, 14)})` : '핵심 서술절 (동사구)',
      tone: 'blue'
    };
  }
  if (HEBREW_CLAUSE_STARTERS.has(firstStrongs) || GREEK_CLAUSE_STARTERS.has(firstStrongs) || firstPos === 'particle') {
    return { roleLabel: '연결·종속 문구', tone: 'indigo' };
  }
  if (phraseWords.some((w) => w.academicMorph?.caseCode === 'CONSTRUCT' || w.academicMorph?.caseCode === 'G')) {
    return { roleLabel: isOT ? '연계형 명사구' : '소유격 명사구', tone: 'teal' };
  }
  return { roleLabel: '명사·보어 문구', tone: 'neutral' };
}

export function segmentVerseIntoPhrases(wordsList, isOT = true) {
  if (!Array.isArray(wordsList) || wordsList.length === 0) return [];
  const ordered = [...wordsList].sort((a, b) => (a.word_order || a.order || 0) - (b.word_order || b.order || 0));

  // Stage 3: STEPBible 원전 절/구 경계(step_clause_id)가 존재하면 최우선 사용!
  const hasStepClauses = ordered.some((w) => w.stepClauseId || w.step_clause_id);
  const chunks = [];
  if (hasStepClauses) {
    let curClause = null;
    let curBucket = [];
    for (let i = 0; i < ordered.length; i++) {
      const w = ordered[i];
      const cid = w.stepClauseId || w.step_clause_id || curClause || 'C1';
      if (curBucket.length > 0 && cid !== curClause) {
        chunks.push(curBucket);
        curBucket = [w];
        curClause = cid;
      } else {
        curBucket.push(w);
        curClause = cid;
      }
    }
    if (curBucket.length > 0) chunks.push(curBucket);
  }
  let current = [];
  if (!hasStepClauses)

  for (let i = 0; i < ordered.length; i++) {
    const w = ordered[i];
    const prev = current.length > 0 ? current[current.length - 1] : null;
    const sId = (w.strongs || '').toUpperCase();
    const isClauseStarter = isOT ? HEBREW_CLAUSE_STARTERS.has(sId) : GREEK_CLAUSE_STARTERS.has(sId);
    const isPrepStarter = isOT ? HEBREW_PREP_STRONGS.has(sId) : GREEK_PREP_STRONGS.has(sId);
    const isObjMarker = isOT && sId === 'H853';
    const prevEndsPunct = prev && /[,;·.:׃]$/.test(String(prev.inflected || '').trim());
    const prevHasMaqaf = prev && /־$/.test(String(prev.inflected || '').trim());
    const currentHasVerb = current.some((x) => x.isVerb || x.academicMorph?.posGroup === 'verb');

    const shouldBreak =
      current.length > 0 &&
      !prevHasMaqaf &&
      (
        prevEndsPunct ||
        (isClauseStarter && current.length >= 2) ||
        (isPrepStarter && current.length >= 2) ||
        (isObjMarker && current.length >= 2) ||
        ((w.isVerb || w.academicMorph?.posGroup === 'verb') && currentHasVerb && current.length >= 2) ||
        current.length >= 4
      );

    if (shouldBreak) {
      chunks.push(current);
      current = [w];
    } else {
      current.push(w);
    }
  }
  if (current.length > 0) chunks.push(current);

  const merged = [];
  for (let i = 0; i < chunks.length; i++) {
    const ch = chunks[i];
    if (
      ch.length === 1 &&
      i + 1 < chunks.length &&
      ['particle', 'article'].includes(ch[0].academicMorph?.posGroup || ch[0].grammarType)
    ) {
      chunks[i + 1] = [ch[0], ...chunks[i + 1]];
    } else {
      merged.push(ch);
    }
  }

  return merged.map((pWords, idx) => {
    const roleMeta = inferPhraseRole(pWords, isOT, idx);
    const originalPhrase = pWords
      .map((w) => normalizeOriginalScript(w.inflected, isOT, 'vowels'))
      .join(' ')
      .replace(/־\s+/g, '־');

    const pronPhrase = pWords
      .map((w) => String(w.pron || '').replace(/[[\]]/g, '').trim())
      .filter(Boolean)
      .join(' ');

    const korLiteral = pWords
      .map((w) => String(w.korContextual || w.korLemma || '').split(',')[0].trim())
      .filter((t) => t && t !== '원어 어휘')
      .join(' · ');

    const engLiteral = pWords
      .map((w) => String(w.eng || '').trim())
      .filter((t) => t && t !== 'n/a' && t !== '-')
      .join(' ');

    return {
      id: `phrase_${idx + 1}`,
      index: idx + 1,
      isOT,
      roleLabel: roleMeta.roleLabel,
      tone: roleMeta.tone,
      originalPhrase,
      pronPhrase,
      korLiteral: korLiteral || '원어 문구',
      engLiteral,
      strongsList: pWords.map((w) => w.strongs).filter(Boolean),
      words: pWords
    };
  });
}

// =====================================================================
// 6. 전 페이지 공용 마스터 Strong's + 원어 어절 + 주석/사료 통합 로더
// =====================================================================
let _masterStrongsCache = null;
let _masterStrongsPromise = null;
const _verseWordsCache = new Map();
const _globalCorpusCache = {
  commentaries: null,
  matthewHenry: null,
  netNotes: null,
  lxx: null,
  targumPeshitta: null
};
const _chapterCommCache = new Map();
const _chapterMhCache = new Map();

export async function ensureUnifiedMasterStrongs() {
  if (_masterStrongsCache && Object.keys(_masterStrongsCache).length > 0) return _masterStrongsCache;
  if (_masterStrongsPromise) return _masterStrongsPromise;

  _masterStrongsPromise = fetch('/data/strongs_korean_master.json')
    .then((res) => (res.ok ? res.json() : fetch('/data/strongs_korean.json').then((r) => (r.ok ? r.json() : {}))))
    .then((data) => {
      _masterStrongsCache = data || {};
      return _masterStrongsCache;
    })
    .catch(() => {
      _masterStrongsCache = {};
      return _masterStrongsCache;
    });

  return _masterStrongsPromise;
}

const PLACE_D_WORDS = new Set([
  '태초', '시작', '교회', '고린도', '에베소', '갈릴리', '예루살렘', '유대',
  '애굽', '다메섹', '데살로니가', '로마', '아덴', '세상', '하늘', '땅',
  '집', '성전', '바다', '광야', '길', '마음', '날', '때', '밤', '믿음',
  '은혜', '사랑', '진리', '영광', '평강', '능력', '구원', '말씀', '율법'
]);

export function formatContextualKorean(baseKor, caseCode, isOT, suffixKo = '') {
  if (!baseKor || !/[가-힣]/.test(baseKor) || baseKor === '원어 어휘' || baseKor === '번역 중...') return baseKor || '';
  const raw = baseKor.trim();
  const primary = raw.split(',')[0].replace(/\([^)]*\)/g, '').trim();
  if (!primary) return raw;

  if (isOT && suffixKo && !primary.includes(suffixKo)) {
    if (primary.endsWith('다')) return `${suffixKo} ${primary}`;
    if (primary.startsWith('~')) return `${suffixKo.replace(/에게$/, '')} ${primary.replace(/^~/, '')}`;
    return `${suffixKo} ${primary}`;
  }

  if (raw.includes(',') || raw.endsWith('다') || raw.endsWith('의') || raw.endsWith('에게') || raw.endsWith('에서') || raw.startsWith('~')) {
    return raw;
  }

  if (!isOT) {
    if (caseCode === 'G') return `${primary}의`;
    if (caseCode === 'D') return PLACE_D_WORDS.has(primary) ? `${primary}에` : `${primary}에게`;
    if (caseCode === 'A') {
      const code = primary.charCodeAt(primary.length - 1);
      if (code >= 0xac00 && code <= 0xd7a3) {
        const hasBatchim = (code - 0xac00) % 28 > 0;
        if (!primary.endsWith('을') && !primary.endsWith('를')) return `${primary}${hasBatchim ? '을' : '를'}`;
      }
    }
  } else if (caseCode === 'CONSTRUCT' && !primary.endsWith('의')) {
    return `${primary}의`;
  }
  return primary;
}

export async function fetchUnifiedInterlinearVerse(bookInput, chapterNum, verseNum, options = {}) {
  const meta = resolveCanonMeta(bookInput);
  const ch = Math.max(1, parseInt(chapterNum, 10) || 1);
  const vs = Math.max(1, parseInt(verseNum, 10) || 1);
  const isOT = meta.isOT;
  const cacheKey = `${meta.ko}-${ch}-${vs}`;

  const customNotesMap = options.customNotesMap || (() => {
    try { return JSON.parse(localStorage.getItem('custom_lexicon_notes') || '{}'); } catch { return {}; }
  })();

  let rawWords = !options.bypassCache ? _verseWordsCache.get(cacheKey) : null;

  if (!rawWords) {
    if (!supabase) {
      return {
        meta,
        isOT,
        words: [],
        phrases: [],
        syntax: null,
        sourceMeta: isOT ? SCHOLARLY_SOURCE_REGISTRY.primary_ot : SCHOLARLY_SOURCE_REGISTRY.primary_nt
      };
    }
    try {
      const { data } = await supabase
        .from('interlinear_bible')
        .select('*')
        .in('book', Array.from(new Set([meta.ko, meta.en])))
        .eq('chapter', ch)
        .eq('verse', vs)
        .order('word_order', { ascending: true });

      rawWords = Array.isArray(data) ? data : [];
      if (rawWords.length > 0) _verseWordsCache.set(cacheKey, rawWords);
    } catch (_) {
      rawWords = [];
    }
  }

  if (!rawWords || rawWords.length === 0) {
    return {
      meta,
      isOT,
      words: [],
      phrases: [],
      syntax: null,
      sourceMeta: isOT ? SCHOLARLY_SOURCE_REGISTRY.primary_ot : SCHOLARLY_SOURCE_REGISTRY.primary_nt
    };
  }

  const masterDict = await ensureUnifiedMasterStrongs();
  const allCandidates = Array.from(new Set(rawWords.flatMap((w) => getStrongsCandidates(w.strongs_id))));
  const dictMap = new Map();

  if (supabase && allCandidates.length > 0) {
    try {
      const { data: dictRows } = await supabase
        .from('strongs_dictionary')
        .select('*')
        .in('strongs_id', allCandidates);
      (dictRows || []).forEach((row) => {
        getStrongsCandidates(row.strongs_id).forEach((cand) => dictMap.set(cand, row));
      });
    } catch (_) {}
  }

  let autoKoCache = {};
  try { autoKoCache = JSON.parse(localStorage.getItem('interlinear_auto_ko_cache_v1') || '{}'); } catch (_) {}

  const dedup = new Map();
  rawWords.forEach((w) => {
    const order = Number(w.word_order) || (dedup.size + 1);
    if (dedup.has(order)) return;

    const sId = (w.strongs_id || '').trim().toUpperCase();
    const masterEntry = lookupStrongsInMaster(masterDict, sId);
    const dbDict = dictMap.get(sId) || {};
    const effectiveGrammar = w.step_morph || w.grammar || '';
    const academicMorph = parseEnhancedMorphology(effectiveGrammar, isOT);

    const inflected = normalizeOriginalScript(w.original_word || '', isOT, 'vowels');
    const lemma = normalizeOriginalScript(masterEntry.original || dbDict.original_word || inflected, isOT, 'vowels');
    const isInflectedDifferent = Boolean(lemma && inflected && lemma !== inflected);

    const resolved = resolveBiblicalMeaning({
      strongsId: sId,
      masterEntry,
      dbDict,
      dbRow: w,
      autoKoCache
    });

    const cleanEng = cleanEngGlossText(w.step_gloss || '', '') || resolved.eng || cleanEngGlossText(masterEntry.eng || w.gloss, masterEntry.usage) || 'n/a';
    const korLemma = decodeHtmlSafe(cleanKoreanText ? (cleanKoreanText(resolved.korean) || resolved.korean) : resolved.korean) || '원어 어휘';
    const contextualKorean = formatContextualKorean(korLemma, academicMorph.caseCode, isOT, academicMorph.suffixKo);

    const lemmaPron = resolved.overridePron || masterEntry.pron || (w.pronunciation ? `[${w.pronunciation.replace(/[[\]]/g, '')}]` : '');
    const finalPron = resolved.overridePron
      ? resolved.overridePron
      : isInflectedDifferent
      ? getInflectedPronunciation(inflected, isOT, lemmaPron)
      : lemmaPron || getInflectedPronunciation(inflected, isOT, '');

    const userCustomNote = customNotesMap[sId] || null;
    const hasStep = Boolean(w.step_gloss || w.step_morph || (typeof w.krv_token_idx === 'number' && w.krv_token_idx >= 0));
    const sourceCitation = hasStep
      ? `${w.data_source || (isOT ? 'STEPBible TAHOT' : 'STEPBible TAGNT')} · Strong's ${w.step_strongs_ext || sId || (isOT ? 'H0000' : 'G0000')}`
      : `${isOT ? 'BHS' : 'NA28'} · Strong's ${sId || (isOT ? 'H0000' : 'G0000')} (${isOT ? 'BDB' : "Thayer's"})`;

    dedup.set(order, {
      id: w.id || order,
      order,
      word_order: order,
      inflected,
      original_word: inflected,
      lemma,
      isInflectedDifferent,
      pron: finalPron,
      korContextual: decodeHtmlSafe(userCustomNote?.translation || contextualKorean),
      korLemma,
      korean_trans: decodeHtmlSafe(userCustomNote?.translation || contextualKorean),
      eng: decodeHtmlSafe(cleanEng),
      grammarRaw: effectiveGrammar,
      stepGloss: w.step_gloss || '',
      stepMorph: w.step_morph || '',
      stepStrongsExt: w.step_strongs_ext || '',
      stepClauseId: w.step_clause_id || '',
      krvTokenIdx: typeof w.krv_token_idx === 'number' ? w.krv_token_idx : -1,
      krvMatchedToken: w.krv_matched_token || '',
      webTokenIdx: typeof w.web_token_idx === 'number' ? w.web_token_idx : -1,
      alignmentScore: typeof w.alignment_score === 'number' ? w.alignment_score : 0,
      dataSource: w.data_source || '',
      grammarPos: academicMorph.posKo,
      grammarDecoded: academicMorph.summary,
      grammarType: academicMorph.posGroup,
      caseType: academicMorph.caseCode,
      isVerb: academicMorph.posGroup === 'verb',
      isOT,
      strongs: sId || (isOT ? 'H0000' : 'G0000'),
      strongs_id: sId || (isOT ? 'H0000' : 'G0000'),
      academicMorph,
      note: decodeHtmlSafe(resolved.overrideNote || masterEntry.note || ''),
      userCustomNote,
      sourceCitation,
      theologyInsight: getTheologicalGrammarInsight(w.grammar, isOT),
      lexicon: parseUnabridgedAcademicLexicon(dbDict.description || masterEntry.desc || w.dictionary_info || '', masterEntry, isOT),
      ref: `${meta.ko} ${ch}:${vs}`
    });
  });

  const words = Array.from(dedup.values()).sort((a, b) => a.word_order - b.word_order);
  const phrases = segmentVerseIntoPhrases(words, isOT);
  let syntax = null;
  try {
    syntax = words.length > 0 ? (isOT ? analyzeHebrewSyntaxFromWords(words) : analyzeGreekSyntaxFromWords(words)) : null;
  } catch (_) {}

  return {
    meta,
    isOT,
    words,
    phrases,
    syntax,
    sourceMeta: isOT ? SCHOLARLY_SOURCE_REGISTRY.primary_ot : SCHOLARLY_SOURCE_REGISTRY.primary_nt
  };
}

async function loadJsonCached(url, cacheObj, key) {
  if (cacheObj[key]) return cacheObj[key];
  try {
    const res = await fetch(url);
    cacheObj[key] = res.ok ? (await res.json()) || {} : {};
  } catch {
    cacheObj[key] = {};
  }
  return cacheObj[key];
}

export async function loadVerseScholarlyBundle(bookInput, chapterNum, verseNum) {
  const meta = resolveCanonMeta(bookInput);
  const ch = Math.max(1, parseInt(chapterNum, 10) || 1);
  const vs = Math.max(1, parseInt(verseNum, 10) || 1);
  const vKeyKo = `${meta.ko}-${ch}-${vs}`;
  const vKeyEn = `${meta.en}-${ch}-${vs}`;
  const chapKey = `${meta.ko}_${ch}`;

  const [chapComm, globalComm, chapMh, globalMh, netNotes, lxx, targum] = await Promise.all([
    _chapterCommCache.has(chapKey)
      ? Promise.resolve(_chapterCommCache.get(chapKey))
      : fetch(`/data/commentaries_by_chapter/${chapKey}.json`)
          .then((r) => (r.ok ? r.json() : {}))
          .then((d) => { _chapterCommCache.set(chapKey, d || {}); return d || {}; })
          .catch(() => ({})),
    loadJsonCached('/data/commentaries.json', _globalCorpusCache, 'commentaries'),
    _chapterMhCache.has(chapKey)
      ? Promise.resolve(_chapterMhCache.get(chapKey))
      : fetch(`/data/matthew_henry_by_chapter/${chapKey}.json`)
          .then((r) => (r.ok ? r.json() : {}))
          .then((d) => { _chapterMhCache.set(chapKey, d || {}); return d || {}; })
          .catch(() => ({})),
    loadJsonCached('/data/matthew_henry.json', _globalCorpusCache, 'matthewHenry'),
    loadJsonCached('/data/net_notes.json', _globalCorpusCache, 'netNotes'),
    loadJsonCached('/data/lxx_quotes.json', _globalCorpusCache, 'lxx'),
    loadJsonCached('/data/targum_peshitta.json', _globalCorpusCache, 'targumPeshitta')
  ]);

  const commentary = chapComm[vKeyKo] || chapComm[vKeyEn] || globalComm[vKeyKo] || globalComm[vKeyEn] || null;
  const matthewHenry = chapMh[vKeyKo] || chapMh[vKeyEn] || globalMh[vKeyKo] || globalMh[vKeyEn] || null;
  const netNote = netNotes[vKeyKo] || netNotes[vKeyEn] || null;
  const lxxParallel = lxx[vKeyKo] || lxx[vKeyEn] || null;
  const targumPeshitta = targum[vKeyKo] || targum[vKeyEn] || null;

  return {
    meta,
    refLabel: `${meta.ko} ${ch}:${vs}`,
    commentary,
    commentaryProvenance: commentary ? resolveCommentaryProvenance(commentary.commentator, meta.isOT) : null,
    matthewHenry,
    matthewHenryProvenance: SCHOLARLY_SOURCE_REGISTRY.matthewHenry,
    netNote,
    netNoteSigla: netNote ? extractManuscriptSigla(`${netNote.title || ''} ${netNote.note || ''}`) : [],
    netNoteProvenance: SCHOLARLY_SOURCE_REGISTRY.netNotes,
    lxxParallel,
    lxxProvenance: SCHOLARLY_SOURCE_REGISTRY.lxx,
    targumPeshitta,
    targumProvenance: SCHOLARLY_SOURCE_REGISTRY.targumPeshitta
  };
}


// =====================================================================
// 7. 동사 어간/시제 신학 해설 · BDB/Thayer 원전 사전 파서 · 빠른 번역 헬퍼
// =====================================================================
export function getTheologicalGrammarInsight(grammarRaw, isOT) {
  if (!grammarRaw || typeof grammarRaw !== 'string') return null;
  const raw = grammarRaw.trim();

  if (isOT && (raw.includes('.') || /^HV/.test(raw))) {
    const parts = raw.includes('.') ? raw.split('.') : ['verb', '', ''];
    let stem = parts[1] || '';
    let aspect = parts[2] || '';
    if (/^HV/.test(raw)) {
      const m = raw.replace(/^H/, '').split('/').pop() || '';
      stem = { q: 'qal', N: 'nif', p: 'piel', P: 'pual', h: 'hif', H: 'hof', t: 'hit' }[m[1]] || '';
      aspect = { p: 'perf', i: 'impf', w: 'wayq', r: 'ptca', s: 'ptcp', c: 'infc' }[m[2]] || '';
    }
    if (parts[0] === 'verb' || /^HV/.test(raw)) {
      const STEM_THEOLOGY = {
        qal: { title: '칼(Qal) 어간 — 단순 능동', desc: '동사의 가장 본래적인 단순 능동태로 주어의 행동을 사실 그대로 선포합니다.' },
        nif: { title: '니팔(Niphal) 어간 — 수동 / 신적 수동태', desc: '단순 수동 혹은 재귀형으로, 하나님의 주권적 개입을 암시합니다.' },
        piel: { title: '피엘(Piel) 어간 — 강조 능동', desc: '강렬하고 집중적인 반복과 철저한 완결을 뜻합니다.' },
        pual: { title: '푸알(Pual) 어간 — 강조 수동', desc: '피엘의 수동태로 대상에게 온전히 행동의 결과가 임한 상태입니다.' },
        hif: { title: '히필(Hiphil) 어간 — 사역 능동', desc: '주어가 대상에게 그 상태나 행동을 필연적으로 일으키는 사역형입니다.' },
        hof: { title: '호팔(Hophal) 어간 — 사역 수동', desc: '사역의 원인 제공자에 의해 불가항력적으로 이끌려감을 선포합니다.' },
        hit: { title: '히트파엘(Hitpael) 어간 — 재귀 반복', desc: '언약 백성이 하나님 앞에서 전인격적으로 반응하고 자복하는 태도를 묘사합니다.' }
      };
      const ASPECT_THEOLOGY = {
        perf: '완료형(Qatal): 이미 완결된 확정적 사건이자 언약적 성취를 선언합니다.',
        impf: '미완료형(Yiqtol): 계속 전개되거나 장차 이루어질 진행을 뜻합니다.',
        wayq: '바이크톨(Wayyiqtol): 섭리 속에서 구속사적 사건들이 연속됨을 묘사합니다.',
        ptca: '능동분사: 현재 지속되고 있는 주권적 통치를 표현합니다.',
        ptcp: '수동분사: 지속되는 수동적 상태를 나타냅니다.',
        infc: '연계부정사: 목적이나 결과를 이끄는 부정사입니다.'
      };
      const stemInfo = STEM_THEOLOGY[stem];
      if (stemInfo) {
        return { stemTitle: stemInfo.title, stemDesc: stemInfo.desc, aspectDesc: ASPECT_THEOLOGY[aspect] || '', category: 'HEBREW_BINYAN' };
      }
    }
  }

  if (!isOT && (raw.includes('-') || raw.startsWith('V'))) {
    const parts = raw.split('-');
    if (parts[0] === 'V' && parts[1]) {
      const details = parts[1].startsWith('2') ? parts[1].slice(1) : parts[1];
      const tenseChar = details[0];
      const voiceChar = details[1];
      const TENSE_THEOLOGY = {
        A: { title: '부정과거(Aorist) — 단회적·결정적 사건', desc: '그리스도의 십자가 대속과 같이 영단번에 완성된 사건을 선포합니다.' },
        R: { title: '완료(Perfect) — 영구히 유효한 완성', desc: '과거에 완료된 사건의 영적 효력이 현재까지 지속됨을 선언합니다.' },
        P: { title: '현재(Present) — 지속적 진행', desc: '삶 속에서 끊임없이 지속되는 성령의 역사를 나타냅니다.' },
        I: { title: '미완료(Imperfect) — 과거의 지속 과정', desc: '과거의 한 시점에서 지속되었던 과정을 생생하게 묘사합니다.' },
        F: { title: '미래(Future) — 종말론적 확실한 약속', desc: '하나님의 신실하심에 근거한 절대적 성취의 확신입니다.' }
      };
      const VOICE_THEOLOGY = {
        P: '신적 수동태(Passivum Divinum): 인간의 행위가 아니라 하나님께서 주권적으로 역사하셨음을 고백합니다.',
        M: '중간태(Middle Voice): 주어가 자기 자신과 깊은 인격적 연관을 맺고 행함을 뜻합니다.',
        A: '능동태(Active Voice): 주체의 확고한 의지적 결단에 의해 행동이 실행됨을 뜻합니다.'
      };
      const tenseInfo = TENSE_THEOLOGY[tenseChar];
      if (tenseInfo) {
        return { stemTitle: tenseInfo.title, stemDesc: tenseInfo.desc, aspectDesc: VOICE_THEOLOGY[voiceChar] || '', category: 'GREEK_TENSE' };
      }
    }
  }
  return null;
}

export function parseUnabridgedAcademicLexicon(rawDesc, masterEntry, isOT) {
  const desc = rawDesc || masterEntry?.desc || '';
  const etymMatch = desc.match(/\[어원 및 파생\]\s*([^\[]+)/);
  const meaningMatch = desc.match(/\[원어 의미\]\s*([^\[]+)/);
  const usageMatch = desc.match(/\[주요 번역\]\s*([^\[]+)/);
  const rootFromMaster = masterEntry?.root || masterEntry?.original || '';

  return {
    sourceName: isOT ? "BDB & Strong's Lexicon" : "Thayer's & Strong's Lexicon",
    root: rootFromMaster,
    rawFull: desc || (masterEntry?.etym ? `${masterEntry.etym}${masterEntry.usage ? ` / 주요 용례: ${masterEntry.usage}` : ''}` : '등록된 원전 사전 텍스트가 없습니다.'),
    etymology: (etymMatch && etymMatch[1]?.trim()) || masterEntry?.etym || '원어 고유 어근 (Primitive Root)',
    meaning: (meaningMatch && meaningMatch[1]?.trim()) || masterEntry?.eng || '원문 문맥적 기본 정의',
    usage: (usageMatch && usageMatch[1]?.trim()) || masterEntry?.usage || '성경 본문 주요 번역 용례'
  };
}

export async function fetchQuickKoreanTranslate(text) {
  if (!text || typeof text !== 'string') return '';
  const paras = text.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);
  const chunks = paras.length > 0 ? paras : [text.trim()];
  const out = await Promise.all(
    chunks.map(async (p) => {
      try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ko&dt=t&q=${encodeURIComponent(p.slice(0, 2000))}`;
        const res = await fetch(url);
        if (!res.ok) return p;
        const d = await res.json();
        return d[0]?.map((c) => c[0]).join('') || p;
      } catch {
        return p;
      }
    })
  );
  return out.filter(Boolean).join('\n\n');
}

// =====================================================================
// 8. 10대 학술 코퍼스 풀 번들 로더 (요세푸스·지리·이스톤·3역본 포함)
// =====================================================================
const _extraCorpusCache = { josephus: null, geo: null, easton: null, easy: null, web: null };

async function loadExtraJson(url, key) {
  if (_extraCorpusCache[key]) return _extraCorpusCache[key];
  try {
    const res = await fetch(url);
    _extraCorpusCache[key] = res.ok ? (await res.json()) || {} : {};
  } catch {
    _extraCorpusCache[key] = {};
  }
  return _extraCorpusCache[key];
}

export async function loadFull10CorpusBundle(bookInput, chapterNum, verseNum, koText = '', engText = '') {
  const meta = resolveCanonMeta(bookInput);
  const ch = Math.max(1, parseInt(chapterNum, 10) || 1);
  const vs = Math.max(1, parseInt(verseNum, 10) || 1);
  const vKeyKo = `${meta.ko}-${ch}-${vs}`;
  const vKeyEn = `${meta.en}-${ch}-${vs}`;

  const [baseBundle, josephusDb, geoDb, eastonDb, easyDb, webDb] = await Promise.all([
    loadVerseScholarlyBundle(bookInput, ch, vs),
    loadExtraJson('/data/josephus.json', 'josephus'),
    loadExtraJson('/data/bible_geodata.json', 'geo'),
    loadExtraJson('/data/easton_dict.json', 'easton'),
    loadExtraJson('/data/easy_bible.json', 'easy'),
    loadExtraJson('/data/web_bible.json', 'web')
  ]);

  const josephus = josephusDb[vKeyKo] || josephusDb[vKeyEn] || null;
  const geo = geoDb[vKeyKo] || geoDb[vKeyEn] || null;
  const easyText = easyDb[vKeyKo] || easyDb[vKeyEn] || '';
  const webText = webDb[vKeyKo] || webDb[vKeyEn] || '';

  const eastonKey = Object.keys(eastonDb || {}).find((k) => {
    if (koText && koText.includes(k)) return true;
    const lk = k.toLowerCase();
    if (engText && engText.toLowerCase().split(/\s+/).some((w) => w.replace(/[^a-z]/g, '') === lk)) return true;
    if (webText && webText.toLowerCase().split(/\s+/).some((w) => w.replace(/[^a-z]/g, '') === lk)) return true;
    return false;
  });
  const easton = eastonKey ? { word: eastonKey, ...eastonDb[eastonKey] } : null;

  return {
    ...baseBundle,
    josephus,
    josephusProvenance: SCHOLARLY_SOURCE_REGISTRY.josephus,
    geo,
    geoProvenance: SCHOLARLY_SOURCE_REGISTRY.geo,
    easton,
    eastonProvenance: SCHOLARLY_SOURCE_REGISTRY.easton,
    easyText,
    webText
  };
}

// =====================================================================
// 9. 한글 1글자 핵심 성경어 ↔ Strong's 1:1 정밀 매칭 엔진
// =====================================================================
export const KOR_1CHAR_STRONGS_MAP = {
  빛: ['H216', 'H215', 'H3974', 'G5457', 'G5460'],
  땅: ['H776', 'H127', 'G1093'],
  물: ['H4325', 'G5204'],
  죄: ['H2403', 'H2398', 'H5771', 'H6588', 'G266', 'G264'],
  피: ['H1818', 'G129'],
  복: ['H1293', 'H1288', 'H835', 'G2129', 'G3107'],
  영: ['H7307', 'G4151'],
  길: ['H1870', 'H734', 'G3598'],
  집: ['H1004', 'G3614', 'G3624'],
  왕: ['H4428', 'H4430', 'G935'],
  주: ['H3068', 'H136', 'H113', 'G2962'],
  신: ['H430', 'H410', 'G2316'],
  힘: ['H3581', 'H2428', 'H5797', 'G1411', 'G2479'],
  눈: ['H5869', 'G3788'],
  손: ['H3027', 'H3709', 'G5495'],
  입: ['H6310', 'G4750'],
  발: ['H7272', 'G4228'],
  낮: ['H3117', 'G2250'],
  밤: ['H3915', 'G3571'],
  해: ['H8121', 'H8141', 'G2246'],
  달: ['H3394', 'H2320', 'G4582'],
  별: ['H3556', 'G792'],
  산: ['H2022', 'G3735'],
  강: ['H5104', 'H2975', 'G4215'],
  불: ['H784', 'H785', 'G4442'],
  돌: ['H68', 'H69', 'G3037'],
  양: ['H6629', 'H3532', 'H7716', 'G4263', 'G721'],
  소: ['H1241', 'H7794', 'G1016'],
  새: ['H5775', 'H6833', 'G4071', 'G3732'],
  씨: ['H2233', 'G4690'],
  문: ['H6607', 'H8179', 'H1817', 'G2374', 'G4439'],
  성: ['H5892', 'G4172'],
  법: ['H8451', 'H2706', 'H4941', 'G3551'],
  말: ['H1697', 'H559', 'H5483', 'G3056', 'G4487', 'G2462'],
  뜻: ['H2656', 'H7522', 'G2307'],
  옷: ['H899', 'H8071', 'G2440', 'G5509'],
  떡: ['H3899', 'G740'],
  술: ['H3196', 'H7941', 'G3631'],
  잔: ['H3563', 'G4221'],
  칼: ['H2719', 'G3162'],
  활: ['H7198', 'G5115'],
  창: ['H2595', 'G3057'],
  종: ['H5650', 'G1401'],
  딸: ['H1323', 'G2364'],
  형: ['H251', 'G80'],
  적: ['H341', 'H6862', 'G2190'],
  끝: ['H7093', 'H7097', 'G5056'],
  날: ['H3117', 'G2250'],
  때: ['H6256', 'H4150', 'G2540', 'G5550'],
  선: ['H2896', 'G18'],
  악: ['H7451', 'G2556', 'G4190'],
  의: ['H6664', 'H6666', 'G1343'],
  꿈: ['H2472', 'G1798'],
  짐: ['H4853', 'G5413', 'G922'],
  숨: ['H5397', 'H7307', 'G4157'],
  살: ['H1320', 'G4561'],
  뼈: ['H6106', 'G3747'],
  귀: ['H241', 'G3775'],
  목: ['H6677', 'G5137'],
  밭: ['H7704', 'G68'],
  들: ['H7704', 'G68'],
  비: ['H4306', 'H1653', 'G5205'],
  샘: ['H4599', 'H5869', 'G4077'],
  배: ['H591', 'H990', 'G4143', 'G2836'],
  섬: ['H339', 'G3520'],
  못: ['H4548', 'H3489', 'G2247']
};

export function findExactKoreanWordMatch(korToken, wordsList, tokenRatio = 0.5) {
  if (!korToken || !Array.isArray(wordsList) || wordsList.length === 0) return null;
  const clean = String(korToken).replace(/[^가-힣]/g, '');
  if (!clean) return null;

  const stripped = clean.replace(/(하시다|하셨다|하시니|하시며|하리라|하다|되다|이다|으로|에게|에서|부터|까지|처럼|같이|보다|하고|이며|을|를|이|가|은|는|의|도|만|에|로|와|과)$/g, '');
  const total = Math.max(1, wordsList.length);

  const oneCharCandidate = stripped.length === 1 ? stripped : (clean.length === 1 ? clean : '');
  if (oneCharCandidate && KOR_1CHAR_STRONGS_MAP[oneCharCandidate]) {
    const targetSet = new Set(KOR_1CHAR_STRONGS_MAP[oneCharCandidate]);
    const exactHits = [];
    wordsList.forEach((w, idx) => {
      const sNorm = String(w.strongs || w.strongs_id || '').toUpperCase().replace(/^([HG])0+(\d)/, '$1$2');
      if (targetSet.has(sNorm)) {
        const posDist = Math.abs((idx + 0.5) / total - tokenRatio);
        exactHits.push({ order: w.word_order || w.order, score: 20 - posDist * 4 });
      }
    });
    if (exactHits.length > 0) {
      exactHits.sort((a, b) => b.score - a.score);
      return exactHits[0].order;
    }
  }

  if (clean.length < 2) return null;
  const KOR_STOP = new Set(['그리고', '그러나', '그러므로', '또한', '또는', '만일', '왜냐하면', '때문에', '그가', '그의', '그를', '우리', '우리를', '우리에게', '주께서']);
  const candidates = [];

  wordsList.forEach((w, idx) => {
    if (w.academicMorph?.posGroup === 'article') return;
    const primaryStr = String(w.korContextual || w.korLemma || '').split(',')[0] || '';
    const secondaryStr = String(w.korLemma || '');
    const makeRoots = (str) =>
      str
        .split(/[,/()\s~\[\]]+/)
        .map((r) => r.replace(/(하시다|하다|되다|이다|으로|에게|에서|을|를|이|가|은|는|의)$/g, '').trim())
        .filter((r) => r.length >= 2 && !KOR_STOP.has(r));

    const primaryRoots = makeRoots(primaryStr);
    const secondaryRoots = makeRoots(secondaryStr);
    const posDist = Math.abs((idx + 0.5) / total - tokenRatio);

    if (primaryRoots.some((rt) => clean.includes(rt) || (stripped.length >= 2 && rt.includes(stripped)))) {
      candidates.push({ order: w.word_order || w.order, score: 12 - posDist * 4 });
    } else if (w.academicMorph?.posGroup !== 'particle' && secondaryRoots.some((rt) => clean.includes(rt))) {
      candidates.push({ order: w.word_order || w.order, score: 7 - posDist * 4 });
    }
  });

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].order;
}

// =====================================================================
// 10. 원어 단어카드 덱(Word Card Deck) 통합 저장 · 조회 · 동기화 API
// =====================================================================
export function getWordCardDeckKey(deckType = 'sermon', dateStr = '') {
  const safeDate = String(dateStr || '').trim() || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0];
  if (deckType === 'qt') return `word_cards_qt_${safeDate}`;
  if (deckType === 'diary') return `thanks_book_word_cards_${safeDate}`;
  return `word_cards_sermon_${safeDate}`;
}

export function loadWordCardsFromDeck(deckType = 'sermon', dateStr = '') {
  try {
    const raw = localStorage.getItem(getWordCardDeckKey(deckType, dateStr));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWordCardToDeck(deckType = 'sermon', dateStr = '', cardObj = {}) {
  const key = getWordCardDeckKey(deckType, dateStr);
  const prev = loadWordCardsFromDeck(deckType, dateStr);
  const payload = {
    id: cardObj.id || `wc_${Date.now()}_${cardObj.strongs || '0'}`,
    strongs: cardObj.strongs || '',
    inflected: cardObj.inflected || '',
    lemma: cardObj.lemma || cardObj.inflected || '',
    pron: cardObj.pron || '',
    kor: cardObj.kor || cardObj.korContextual || '',
    eng: cardObj.eng || '',
    grammar: cardObj.grammar || cardObj.grammarDecoded || '',
    role: cardObj.role || cardObj.academicMorph?.syntacticRole || '',
    theologyTitle: cardObj.theologyTitle || cardObj.theologyInsight?.stemTitle || '',
    sourceCitation: cardObj.sourceCitation || `${cardObj.isOT ? 'BHS' : 'NA28'} · Strong's ${cardObj.strongs || ''} (${cardObj.isOT ? 'BDB' : "Thayer's"})`,
    ref: cardObj.ref || '',
    book: cardObj.book || '',
    chapter: Number(cardObj.chapter) || 1,
    verse: Number(cardObj.verse) || 1,
    isOT: Boolean(cardObj.isOT),
    savedAt: cardObj.savedAt || new Date().toISOString()
  };
  const next = [payload, ...prev.filter((c) => !(c.strongs === payload.strongs && c.ref === payload.ref))];
  try {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new CustomEvent('gtc-word-cards-updated', { detail: { deckType, date: dateStr } }));
  } catch (_) {}
  return next;
}

export function removeWordCardFromDeck(deckType = 'sermon', dateStr = '', cardId = '') {
  const key = getWordCardDeckKey(deckType, dateStr);
  const next = loadWordCardsFromDeck(deckType, dateStr).filter((c) => c.id !== cardId);
  try {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new CustomEvent('gtc-word-cards-updated', { detail: { deckType, date: dateStr } }));
  } catch (_) {}
  return next;
}


// =====================================================================
// 11. Stage 3 DB 확정 1:1 정렬 인덱스 맵 빌더 (O(1) 즉시 매칭 + 자동 폴백)
// =====================================================================
export function buildVerseExactAlignmentMaps(wordsList) {
  const krvIdxToOrder = new Map();
  const webIdxToOrder = new Map();
  if (!Array.isArray(wordsList)) {
    return { hasExactKrv: false, hasExactWeb: false, krvIdxToOrder, webIdxToOrder };
  }
  wordsList.forEach((w) => {
    const order = w.word_order || w.order;
    const kIdx = typeof w.krvTokenIdx === 'number' ? w.krvTokenIdx : (typeof w.krv_token_idx === 'number' ? w.krv_token_idx : -1);
    const eIdx = typeof w.webTokenIdx === 'number' ? w.webTokenIdx : (typeof w.web_token_idx === 'number' ? w.web_token_idx : -1);
    if (kIdx >= 0 && !krvIdxToOrder.has(kIdx)) krvIdxToOrder.set(kIdx, order);
    if (eIdx >= 0 && !webIdxToOrder.has(eIdx)) webIdxToOrder.set(eIdx, order);
  });
  return {
    hasExactKrv: krvIdxToOrder.size > 0,
    hasExactWeb: webIdxToOrder.size > 0,
    krvIdxToOrder,
    webIdxToOrder
  };
}
