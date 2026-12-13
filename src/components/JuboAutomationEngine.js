// src/components/JuboAutomationEngine.js
// 해성교회 유치부 주보 완전 자동화 SaaS 엔진 v1.0 (Zero-Touch SSOT Pipeline)
// - 4계층 자동 병합: Manual Override > 30초 음성 STT Patch > 출석부/생일 실시간 Sync > 52주 연간 마스터 DB
// - Zero-Install Supabase PostgreSQL REST 다중 기기 동기화 (Offline-First 자동 폴백)
// - 52주 연간 CSV 일괄 적재 & 템플릿 내려받기 + 발행 준비도 레이더 + 주일 스냅샷 확정/롤백 + 학부모 카톡 패키지
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import {
  Zap,
  Save,
  AlertTriangle,
  Mic,
  Square,
  Wand2,
  Sparkles,
  Cloud,
  CloudOff,
  Upload,
  Download,
  Check,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Calendar,
  Send,
  Copy,
  RotateCcw,
  Trash2,
  Database,
  FileSpreadsheet,
  Clock,
  Loader2,
  ChevronDown,
  ChevronUp,
  FileAudio,
  ShieldCheck,
  History,
  Settings2,
  Users
} from 'lucide-react';

// =====================================================================
// 1. 스토리지 키 & 환경 변수 상수 (기존 주보·출석부·포탈 단일 진실 원천)
// =====================================================================
export const ANNUAL_MASTER_KEY = 'haesung_jubo_annual_master_v1';
export const LEGACY_ANNUAL_ROSTER_KEY = 'haesung_jubo_annual_roster_v1';
export const WEEKLY_SNAPSHOTS_KEY = 'haesung_jubo_weekly_snapshots_v1';
export const SUPABASE_CFG_KEY = 'haesung_supabase_config_v1';
export const JUBO_AUTO_APPLY_EVENT = 'haesung:jubo-auto-apply';

const ATT_KEY = 'haesung_kindergarten_attendance_v2';
const SHARED_BDAY_KEY = 'haesung_shared_birthdays_v1';
const JUBO_DATA_KEY = 'haesung_jubo_studio_v1';
const JUBO_MODULAR_KEY = 'haesung_jubo_modular_v1';
const HANA_PRESETS_KEY = 'haesung_hana6_presets_v1';

const ENV_SB_URL =
  (typeof process !== 'undefined' && process.env && (process.env.REACT_APP_SUPABASE_URL || process.env.VITE_SUPABASE_URL)) ||
  '';
const ENV_SB_ANON =
  (typeof process !== 'undefined' && process.env && (process.env.REACT_APP_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)) ||
  '';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {}
}

// =====================================================================
// 2. 날짜 · 주일 계산 · 생일 파싱 유틸리티
// =====================================================================
export function getUpcomingSundayIso(baseDate = new Date()) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const dow = d.getDay(); // 0 = Sun
  const add = dow === 0 ? 0 : 7 - dow;
  d.setDate(d.getDate() + add);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getYearSundaysIso(year) {
  const out = [];
  const d = new Date(year, 0, 1);
  while (d.getDay() !== 0) d.setDate(d.getDate() + 1);
  while (d.getFullYear() === year) {
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    d.setDate(d.getDate() + 7);
  }
  return out;
}

export function isoToDotDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso || '');
  return `${m[1]}.${m[2]}.${m[3]}.`;
}

export function dotDateToIso(dotStr) {
  const m = String(dotStr || '').match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  if (!m) return getUpcomingSundayIso();
  return `${m[1]}-${String(Number(m[2])).padStart(2, '0')}-${String(Number(m[3])).padStart(2, '0')}`;
}

export function getWeekOfMonthLabel(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '1주';
  const day = Number(m[3]);
  return `${Math.ceil(day / 7)}주`;
}

export function parseBirthdayMD(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  let m = s.match(/^\d{4}[.\-/](\d{1,2})[.\-/](\d{1,2})$/);
  if (!m) m = s.match(/^(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?$/);
  if (!m) m = s.match(/^(\d{2})(\d{2})$/);
  if (!m) return null;
  const month = Number(m[1]);
  const day = Number(m[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { month, day, normalized: `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
}

// =====================================================================
// 3. Layer 2: 유치부 출석부 · 공유 생일자 · 교사 결석 실시간 추출기
// =====================================================================
export function readLiveOpsForSunday(sundayIso) {
  const monthNum = Number(String(sundayIso || '').slice(5, 7)) || new Date().getMonth() + 1;
  const att = loadJson(ATT_KEY, null);
  const sharedBdays = loadJson(SHARED_BDAY_KEY, []);

  // 1) 생일자 추출 (출석부 학생 우선, 공유 생일자 보완)
  const rawList = Array.isArray(att?.students) && att.students.length > 0 ? att.students : Array.isArray(sharedBdays) ? sharedBdays : [];
  const seen = new Set();
  const monthBirthdays = [];
  rawList.forEach((s) => {
    if (!s || !String(s.name || '').trim() || s.active === false) return;
    const p = parseBirthdayMD(s.birthday);
    if (!p || p.month !== monthNum) return;
    const nm = String(s.name).trim();
    if (seen.has(nm)) return;
    seen.add(nm);
    monthBirthdays.push({
      id: s.id || nm,
      name: nm,
      className: s.className || '',
      month: p.month,
      day: p.day,
      dateDot: `${p.month}.${String(p.day).padStart(2, '0')}`,
      dateKor: `${p.month}월 ${p.day}일`
    });
  });
  monthBirthdays.sort((a, b) => a.day - b.day || a.name.localeCompare(b.name, 'ko'));

  const birthdaysText = monthBirthdays.map((b) => `${b.name}(${b.dateKor})`).join(', ');

  // 2) 교사 목록 및 해당 주일 결석(A) 감지
  const teachers = Array.isArray(att?.teachers) ? att.teachers.filter((t) => t && t.active !== false) : [];
  const absentTeacherNames = [];
  teachers.forEach((t) => {
    const mark = att?.teacherAtt?.[t.id]?.[sundayIso];
    if (mark === 'A') absentTeacherNames.push(String(t.name || '').trim());
  });

  // 3) 하나바이블 저장 공과/프리셋 중 날짜 매칭 탐색
  const presets = loadJson(HANA_PRESETS_KEY, []);
  const matchedPreset = Array.isArray(presets)
    ? presets.find((p) => p && (p.date === sundayIso || dotDateToIso(p.dateStr) === sundayIso))
    : null;

  return {
    monthNum,
    monthBirthdays,
    birthdayList: monthBirthdays,
    birthdaysText,
    teachers,
    absentTeacherNames,
    matchedPreset
  };
}

// 3.5. 52주 연간 마스터 SSOT 브리지 (JuboStudio 배열 <-> AutomationEngine 맵 양방향 통합)
export function loadUnifiedAnnualMaster() {
  const mapObj = { ...(loadJson(ANNUAL_MASTER_KEY, {}) || {}) };
  const legacyArr = loadJson(LEGACY_ANNUAL_ROSTER_KEY, []);
  if (Array.isArray(legacyArr)) {
    legacyArr.forEach((r) => {
      if (!r) return;
      const iso = r.sunday_date || dotDateToIso(r.date || r.dateStr || '');
      if (!iso || mapObj[iso]) return;
      mapObj[iso] = {
        sunday_date: iso,
        week_label: r.weekLabel || getWeekOfMonthLabel(iso),
        worship_presider: r.presider || r.worshipPresider || '',
        praise_leader: r.praise || r.praiseLeader || '',
        prayer_person: r.prayer || r.prayerPerson || '',
        offering_kid: r.offering || r.offeringKid || '',
        clean_duty: r.clean || '',
        part2_event: r.event || r.part2Event || '',
        sermon_title: r.sermonTitle || r.title || '',
        sermon_verse: r.sermonVerse || r.verse || '',
        preacher: r.preacher || '',
        chant_verse: r.chantVerse || '',
        verse_ref: r.verseRef || r.chantVerse || '',
        theme_song: r.themeSong || ''
      };
    });
  }
  return mapObj;
}

export function saveUnifiedAnnualMaster(masterMap) {
  saveJson(ANNUAL_MASTER_KEY, masterMap || {});
  try {
    const arr = Object.values(masterMap || {})
      .filter((r) => r && r.sunday_date)
      .sort((a, b) => String(a.sunday_date).localeCompare(String(b.sunday_date)))
      .map((r) => ({
        date: r.sunday_date,
        dateStr: isoToDotDate(r.sunday_date),
        month: Number(String(r.sunday_date).slice(5, 7)) || 1,
        weekLabel: r.week_label || getWeekOfMonthLabel(r.sunday_date),
        presider: r.worship_presider || '',
        praise: r.praise_leader || '',
        prayer: r.prayer_person || '',
        offering: r.offering_kid || '',
        clean: r.clean_duty || '',
        event: r.part2_event || '',
        sermonTitle: r.sermon_title || '',
        sermonVerse: r.sermon_verse || '',
        preacher: r.preacher || '',
        chantVerse: r.chant_verse || '',
        verseRef: r.verse_ref || '',
        themeSong: r.theme_song || ''
      }));
    saveJson(LEGACY_ANNUAL_ROSTER_KEY, arr);
  } catch (_) {}
}

// =====================================================================
// 4. 52주 연간 마스터 CSV 파서 & 템플릿 다운로더
// =====================================================================
function parseCsvLines(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows = [];
  let row = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQ) {
      if (ch === '"' && clean[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQ = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ',' || ch === '\t') {
      row.push(cur.trim());
      cur = '';
    } else if (ch === '\n') {
      row.push(cur.trim());
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur.trim());
    if (row.some((v) => v !== '')) rows.push(row);
  }
  return rows;
}

export function parseAnnualMasterCsv(csvText) {
  const rows = parseCsvLines(csvText);
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.replace(/\s+/g, '').toLowerCase());

  const findCol = (aliases) => header.findIndex((h) => aliases.some((a) => h.includes(a)));
  const idx = {
    date: findCol(['날짜', '주일', 'date']),
    presider: findCol(['사회', '인도', 'presider']),
    praise: findCol(['찬양', '율동', 'praise']),
    prayer: findCol(['기도', 'prayer']),
    offering: findCol(['헌금', 'offering']),
    clean: findCol(['청소', '간식', 'clean']),
    part2: findCol(['2부', '행사', '활동', 'event']),
    title: findCol(['설교제목', '제목', 'title']),
    verse: findCol(['본문', '성경', 'verse']),
    preacher: findCol(['설교자', '말씀선포', '전도사', 'preacher']),
    chant: findCol(['암송', '챈트', 'chant']),
    song: findCol(['주제곡', '이달의찬양', 'song'])
  };

  const out = [];
  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    const rawDate = idx.date >= 0 ? cols[idx.date] : cols[0];
    const m = String(rawDate || '').match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
    if (!m) continue;
    const sundayDate = `${m[1]}-${String(Number(m[2])).padStart(2, '0')}-${String(Number(m[3])).padStart(2, '0')}`;
    const pick = (k) => (idx[k] >= 0 && cols[idx[k]] !== undefined ? cols[idx[k]].trim() : '');
    out.push({
      sunday_date: sundayDate,
      week_label: getWeekOfMonthLabel(sundayDate),
      worship_presider: pick('presider'),
      praise_leader: pick('praise'),
      prayer_person: pick('prayer'),
      offering_kid: pick('offering'),
      clean_duty: pick('clean'),
      part2_event: pick('part2'),
      sermon_title: pick('title'),
      sermon_verse: pick('verse'),
      preacher: pick('preacher'),
      chant_verse: pick('chant'),
      theme_song: pick('song')
    });
  }
  return out;
}

export function downloadAnnualMasterCsvTemplate(year = new Date().getFullYear(), existingMap = {}) {
  const sundays = getYearSundaysIso(year);
  const headers = ['날짜', '사회', '찬양', '대표기도', '헌금위원', '청소/간식', '2부행사', '설교제목', '성경본문', '설교자', '암송말씀', '주제찬양'];
  const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
  const lines = [headers.join(',')];
  sundays.forEach((iso) => {
    const ex = existingMap[iso] || {};
    lines.push(
      [
        iso,
        ex.worship_presider || '',
        ex.praise_leader || '',
        ex.prayer_person || '',
        ex.offering_kid || '',
        ex.clean_duty || '',
        ex.part2_event || '',
        ex.sermon_title || '',
        ex.sermon_verse || '',
        ex.preacher || '',
        ex.chant_verse || '',
        ex.theme_song || ''
      ]
        .map(esc)
        .join(',')
    );
  });
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `해성유치부_${year}년_52주_주보마스터.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// =====================================================================
// 5. Layer 3: 30초 음성(STT) -> 정형 JSON 패치 추출 엔진 (Gemini + 0원 로컬 NLP)
// =====================================================================
export function parseSttLocally(transcript, currentData = {}, teachers = []) {
  const text = String(transcript || '').trim();
  const patch = {
    news_patches: [],
    roster_overrides: {},
    sermon_overrides: {},
    parent_letter_draft: '',
    family_question_draft: '',
    home_prayer_draft: '',
    parser_engine: 'local',
    engine: 'local',
    detected_summary: [],
    changeSummary: []
  };
  if (!text) return patch;

  const sentences = text
    .split(/(?:[.!?\n]+|(?:\s+(?:그리고|또|그다음|다음으로|마지막으로)\s+))/)
    .map((s) => s.trim())
    .filter(Boolean);

  const teacherNames = (teachers || []).map((t) => String(t.name || '').trim()).filter(Boolean);
  const usedNewsIndices = new Set();
  const baseNewsCount = (currentData.news || []).filter((n) => String(n || '').trim()).length;
  let nextAutoNewsIdx = Math.min(5, baseNewsCount);

  const pushNews = (idx, body, label) => {
    const clamped = Math.max(0, Math.min(7, idx));
    usedNewsIndices.add(clamped);
    patch.news_patches.push({ index: clamped, text: body });
    patch.detected_summary.push(label || `공지 ${clamped + 1}번 반영`);
  };

  const extractPersonAfter = (seg, roleKeywords) => {
    const m1 = seg.match(/([가-힣]{2,4})\s*(선생님|전도사님|집사님|권사님|어린이)?(?:으로|로)\s*(?:바꿔|변경|교체|수정|배정|해줘|해주세요|넣어)/);
    if (m1) return `${m1[1]}${m1[2] ? ' ' + m1[2] : ''}`.trim();
    for (const kw of roleKeywords) {
      const re = new RegExp(`${kw}\s*(?:담당|위원|순서|선생님)?(?:은|는|:)?\s*([가-힣]{2,4}(?:\s*(?:선생님|전도사님|집사님|권사님|어린이))?)`);
      const m2 = seg.match(re);
      if (m2 && !/결석|못와|대신|바꿔|변경/.test(m2[1])) return m2[1].trim();
    }
    const found = teacherNames.filter((nm) => seg.includes(nm));
    if (found.length > 0) return `${found[found.length - 1]} 선생님`;
    return '';
  };

  sentences.forEach((seg) => {
    let handledNonNews = false;

    // A. 번호 지정 공지 N번 패치 (최우선)
    const newsNumMatch = seg.match(/공지(?:사항)?\s*(\d)\s*번(?:에|으로|은|는)?\s*(.+)/);
    if (newsNumMatch) {
      const idx = Math.max(0, Math.min(7, Number(newsNumMatch[1]) - 1));
      const body = newsNumMatch[2]
        .replace(/(?:넣어줘|넣어주세요|추가해줘|추가해주세요|수정해줘|바꿔줘|적어줘|올려줘)\s*$/g, '')
        .trim();
      if (body) pushNews(idx, body, `공지 ${idx + 1}번 반영`);
      return;
    }

    const newsBeforeNum = seg.match(/(.+?)\s*공지(?:사항)?\s*(\d)\s*번(?:에|으로)?/);
    if (newsBeforeNum) {
      const idx = Math.max(0, Math.min(7, Number(newsBeforeNum[2]) - 1));
      const body = newsBeforeNum[1].trim();
      if (body) pushNews(idx, body, `공지 ${idx + 1}번 반영`);
      return;
    }

    // B. 당번 오버라이드 (기도 · 헌금 · 찬양 · 사회) — 먼저 체크해 공지 오인입 차단!
    if (/기도/.test(seg) && /바꿔|변경|교체|대타|결석|담당/.test(seg)) {
      const person = extractPersonAfter(seg, ['대표기도', '기도']);
      if (person) {
        patch.roster_overrides.prayerPerson = person;
        patch.detected_summary.push(`대표기도 → ${person}`);
        handledNonNews = true;
      }
    }
    if (/헌금/.test(seg) && /바꿔|변경|교체|위원|담당|어린이/.test(seg)) {
      const person = extractPersonAfter(seg, ['헌금위원', '헌금']);
      if (person) {
        patch.roster_overrides.offeringKid = person;
        patch.detected_summary.push(`헌금위원 → ${person}`);
        handledNonNews = true;
      }
    }
    if (/찬양|율동/.test(seg) && /바꿔|변경|교체|대타|담당/.test(seg)) {
      const person = extractPersonAfter(seg, ['찬양율동', '찬양']);
      if (person) {
        patch.roster_overrides.praiseLeader = person;
        patch.detected_summary.push(`찬양인도 → ${person}`);
        handledNonNews = true;
      }
    }
    if (/사회/.test(seg) && /바꿔|변경|교체|대타|담당/.test(seg)) {
      const person = extractPersonAfter(seg, ['예배사회', '사회']);
      if (person) {
        patch.roster_overrides.worshipPresider = person;
        patch.detected_summary.push(`사회 → ${person}`);
        handledNonNews = true;
      }
    }

    // C. 설교 제목 · 본문 · 설교자 · 암송 장절
    const titleM = seg.match(/설교\s*제목(?:은|는|:)\s*["']?([^"'\n]+?)["']?(?:으로|로|이야|입니다|해줘|$)/);
    if (titleM) {
      patch.sermon_overrides.sermonTitle = titleM[1].trim();
      patch.detected_summary.push(`설교제목 → ${titleM[1].trim()}`);
      handledNonNews = true;
    }
    const verseM = seg.match(/(?:성경\s*)?본문(?:은|는|:)\s*["']?([^"'\n]+?)["']?(?:으로|로|이야|입니다|해줘|$)/);
    if (verseM) {
      patch.sermon_overrides.sermonVerse = verseM[1].trim();
      patch.detected_summary.push(`성경본문 → ${verseM[1].trim()}`);
      handledNonNews = true;
    }
    const preacherM = seg.match(/(?:설교자|말씀\s*선포)(?:은|는|:)\s*([가-힣]{2,4}(?:\s*(?:전도사님|목사님|강도사님|선생님))?)/);
    if (preacherM) {
      patch.sermon_overrides.preacher = preacherM[1].trim();
      patch.detected_summary.push(`설교자 → ${preacherM[1].trim()}`);
      handledNonNews = true;
    }

    // D. 부모님 편지 초안
    if (/부모님\s*(?:편지|께|글|안내)/.test(seg)) {
      const topicM = seg.match(/["']([^"']+)["']/) || seg.match(/(?:편지(?:에는|에|는)|글(?:에는|에|는))\s*(.+?)(?:내용으로|으로|로)?\s*(?:따뜻하게|정중하게|부드럽게)?\s*(?:써줘|작성|만들어|넣어)/);
      const core = topicM ? topicM[1].trim() : seg.replace(/부모님\s*(?:편지|께|글)(?:에는|에|는)?/, '').trim();
      if (core) {
        patch.parent_letter_draft =
          `사랑하는 학부모님, 한 주간 평안하셨나요?\n이번 주일에는 "${core}"의 마음을 품고 아이들과 기쁨으로 예배했습니다.\n가정에서도 아이와 두 손을 맞잡고 축복하며 따뜻한 한 주 보내시길 기도합니다.`;
        patch.detected_summary.push('부모님 편지 작성');
        handledNonNews = true;
      }
    }

    // E. 번호 미지정 일반 공지 (당번/설교/편지 명령으로 처리된 문장은 제외하고 순차 배정!)
    if (!handledNonNews && /공지|안내|알림|리허설|모임|월례회|발표회|준비물|행사|시상|소풍|수련회/.test(seg)) {
      const body = seg
        .replace(/(?:라고|으로)?\s*공지(?:사항)?(?:에|로)?\s*(?:넣어줘|넣어주세요|추가해줘|추가해주세요|올려줘)\s*$/g, '')
        .trim();
      if (body.length >= 5) {
        while (usedNewsIndices.has(nextAutoNewsIdx) && nextAutoNewsIdx < 7) nextAutoNewsIdx++;
        pushNews(nextAutoNewsIdx, body, `공지 ${nextAutoNewsIdx + 1}번 추가`);
        nextAutoNewsIdx = Math.min(7, nextAutoNewsIdx + 1);
      }
    }
  });

  patch.changeSummary = [...patch.detected_summary];
  return patch;
}

export async function parseSttWithGemini(apiKey, transcript, currentData = {}, teachers = []) {
  const localFallback = parseSttLocally(transcript, currentData, teachers);
  if (!apiKey) return localFallback;

  const teacherList = (teachers || []).map((t) => t.name).filter(Boolean).join(', ');
  const prompt = `당신은 한국 교회 유치부 주보 자동화 시스템의 구조화 파서입니다.
아래 음성 녹음 변환 텍스트(STT)를 분석해 주보에 반영할 변경 사항만 정확한 JSON으로 추출하세요.
언급되지 않은 항목은 빈 값/빈 배열로 두세요. 이모지는 절대 넣지 마세요.

[현재 주보 기본 정보]
- 설교 제목: ${currentData.sermonTitle || ''}
- 성경 본문: ${currentData.sermonVerse || ''}
- 대표기도: ${currentData.prayerPerson || ''}
- 헌금위원: ${currentData.offeringKid || ''}
- 등록 교사 명단: ${teacherList || '정보 없음'}

[음성 STT 텍스트]
${transcript}

[출력 JSON 스키마]
{
  "news_patches": [{ "index": 0, "text": "공지 문장 (0=1번, 3=4번)" }],
  "roster_overrides": {
    "worshipPresider": "",
    "praiseLeader": "",
    "prayerPerson": "",
    "offeringKid": ""
  },
  "sermon_overrides": {
    "sermonTitle": "",
    "sermonVerse": "",
    "preacher": "",
    "chantVerse": ""
  },
  "parent_letter_draft": "요청이 있을 때만 3문장 한국어 편지 작성 (없으면 빈 문자열)",
  "family_question_draft": "요청이 있을 때만 1줄 질문",
  "home_prayer_draft": "요청이 있을 때만 1줄 기도문",
  "detected_summary": ["변경사항 1줄 요약"]
}`;

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
        })
      }
    );
    if (!resp.ok) throw new Error('Gemini parse failed');
    const json = await resp.json();
    const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    return {
      news_patches: Array.isArray(parsed.news_patches) ? parsed.news_patches : localFallback.news_patches,
      roster_overrides: parsed.roster_overrides || {},
      sermon_overrides: parsed.sermon_overrides || {},
      parent_letter_draft: parsed.parent_letter_draft || '',
      family_question_draft: parsed.family_question_draft || '',
      home_prayer_draft: parsed.home_prayer_draft || '',
      detected_summary: Array.isArray(parsed.detected_summary) && parsed.detected_summary.length ? parsed.detected_summary : localFallback.detected_summary,
      changeSummary: Array.isArray(parsed.detected_summary) && parsed.detected_summary.length ? parsed.detected_summary : localFallback.detected_summary,
      parser_engine: 'gemini',
      engine: 'gemini'
    };
  } catch (_) {
    return localFallback;
  }
}

async function transcribeAudioFileWithGemini(apiKey, file) {
  if (!apiKey) throw new Error('오디오 파일 자동 STT에는 Gemini API 키가 필요합니다. (마이크 실시간 녹음은 키 없이 무료 사용 가능)');
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: '이 한국어 음성 메모를 정확하게 받아적어 주세요. 불필요한 설명 없이 받아쓴 텍스트만 출력하세요.' },
              { inlineData: { mimeType: file.type || 'audio/mp4', data: base64 } }
            ]
          }
        ]
      })
    }
  );
  if (!resp.ok) throw new Error('음성 파일 변환에 실패했습니다.');
  const json = await resp.json();
  return (json?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
}

// =====================================================================
// 6. 4계층 무손상 자동 병합 엔진 (Manual > STT > LiveOps > Annual Master)
// =====================================================================
export function mergeBulletinLayers({ sundayIso, currentData, currentModular, annualRow, annualMasterMap, liveOps, sttPatch }) {
  const nextData = { ...(currentData || {}) };
  const nextModular = { ...(currentModular || {}) };
  const monthNum = Number(String(sundayIso || '').slice(5, 7)) || Number(nextData.month) || new Date().getMonth() + 1;
  const yearNum = Number(String(sundayIso || '').slice(0, 4)) || new Date().getFullYear();

  // Layer 1: 52주 연간 마스터
  nextData.dateStr = isoToDotDate(sundayIso);
  nextData.month = String(monthNum);

  if (annualRow) {
    if (annualRow.worship_presider) nextData.worshipPresider = annualRow.worship_presider;
    if (annualRow.praise_leader) nextData.praiseLeader = annualRow.praise_leader;
    if (annualRow.prayer_person) nextData.prayerPerson = annualRow.prayer_person;
    if (annualRow.offering_kid) nextData.offeringKid = annualRow.offering_kid;
    if (annualRow.sermon_title) nextData.sermonTitle = annualRow.sermon_title;
    if (annualRow.sermon_verse) nextData.sermonVerse = annualRow.sermon_verse;
    if (annualRow.preacher) nextData.preacher = annualRow.preacher;
    if (annualRow.chant_verse) nextData.chantVerse = annualRow.chant_verse;
    if (annualRow.verse_ref) nextData.verseRef = annualRow.verse_ref;
    else if (annualRow.chant_verse && !nextData.verseRef) nextData.verseRef = annualRow.chant_verse;
    if (annualRow.verse_text) nextData.verseText = annualRow.verse_text;
    if (annualRow.theme_song) nextData.themeSongTitle = annualRow.theme_song;
  }

  // 월간 1~5주차 전체 당번표(rosterRows) 자동 조립
  if (annualMasterMap && typeof annualMasterMap === 'object') {
    const monthPrefix = `${yearNum}-${String(monthNum).padStart(2, '0')}-`;
    const monthRows = Object.values(annualMasterMap)
      .filter((r) => r && String(r.sunday_date || '').startsWith(monthPrefix))
      .sort((a, b) => String(a.sunday_date).localeCompare(String(b.sunday_date)))
      .slice(0, 5);
    if (monthRows.length > 0) {
      nextData.rosterRows = monthRows.map((r, idx) => ({
        week: `${idx + 1}주`,
        date: `${monthNum}/${Number(String(r.sunday_date).slice(8, 10))}`,
        prayer: r.prayer_person || '',
        offering: r.offering_kid || '',
        praise: r.praise_leader || '',
        clean: r.clean_duty || ''
      }));
    }
  }

  // Layer 2: 출석부 · 하나바이블 프리셋 실시간 동기화 (본문 verseText 훼손 방지)
  if (liveOps) {
    if (liveOps.birthdaysText) {
      nextData.birthdays = liveOps.birthdaysText;
    }
    if (liveOps.matchedPreset) {
      if (!annualRow?.sermon_title && liveOps.matchedPreset.sermonTitle) nextData.sermonTitle = liveOps.matchedPreset.sermonTitle;
      if (!annualRow?.sermon_verse && liveOps.matchedPreset.sermonVerse) nextData.sermonVerse = liveOps.matchedPreset.sermonVerse;
      if (!annualRow?.chant_verse && liveOps.matchedPreset.chantVerse) nextData.chantVerse = liveOps.matchedPreset.chantVerse;
      if (!annualRow?.verse_ref && liveOps.matchedPreset.verseRef) nextData.verseRef = liveOps.matchedPreset.verseRef;
      if (liveOps.matchedPreset.verseText) nextData.verseText = liveOps.matchedPreset.verseText;
      if (liveOps.matchedPreset.songQrUrl && !nextData.songQrUrl) nextData.songQrUrl = liveOps.matchedPreset.songQrUrl;
      if (liveOps.matchedPreset.verseQrUrl && !nextData.verseQrUrl) nextData.verseQrUrl = liveOps.matchedPreset.verseQrUrl;
    }
  }

  // Layer 3: 주간 30초 음성 STT 및 1클릭 대타 오버라이드 (연간 마스터 원본 미훼손)
  if (sttPatch) {
    const ro = { ...(sttPatch.dutyOverrides || {}), ...(sttPatch.roster_overrides || {}) };
    if (ro.worshipPresider) nextData.worshipPresider = ro.worshipPresider;
    if (ro.praiseLeader) nextData.praiseLeader = ro.praiseLeader;
    if (ro.prayerPerson) nextData.prayerPerson = ro.prayerPerson;
    if (ro.offeringKid) nextData.offeringKid = ro.offeringKid;

    const so = sttPatch.sermon_overrides || {};
    if (so.sermonTitle) nextData.sermonTitle = so.sermonTitle;
    if (so.sermonVerse) nextData.sermonVerse = so.sermonVerse;
    if (so.preacher) nextData.preacher = so.preacher;
    if (so.chantVerse) {
      nextData.chantVerse = so.chantVerse;
      nextData.verseRef = so.chantVerse;
    }
    if (so.verseText) nextData.verseText = so.verseText;

    const newsList = Array.isArray(sttPatch.news_patches) ? sttPatch.news_patches : [];
    if (newsList.length > 0) {
      const nextNews = Array.isArray(nextData.news) ? [...nextData.news] : ['', '', '', ''];
      newsList.forEach((np) => {
        const idx = Math.max(0, Math.min(7, Number(np.index) || 0));
        while (nextNews.length <= idx) nextNews.push('');
        if (np.text) nextNews[idx] = np.text;
      });
      nextData.news = nextNews;
    }

    if (sttPatch.parent_letter_draft) nextModular.parentLetter = sttPatch.parent_letter_draft;
    if (sttPatch.family_question_draft) nextModular.familyQuestion = sttPatch.family_question_draft;
    if (sttPatch.home_prayer_draft) nextModular.homePrayer = sttPatch.home_prayer_draft;
  }

  return { nextData, nextModular };
}

// =====================================================================
// 7. 내장 Supabase 클라이언트 직결 동기화 (src/lib/supabase.js 무설정 자동 연동)
// =====================================================================
export function loadSupabaseConfig() {
  return {
    connected: Boolean(supabase),
    url: supabase ? 'auto' : '',
    anonKey: supabase ? 'auto' : ''
  };
}

export const SupabaseSyncClient = {
  isReady() {
    return Boolean(supabase);
  },
  async ping() {
    if (!supabase) return false;
    const { error } = await supabase.from('haesung_weekly_bulletins').select('sunday_date').limit(1);
    if (error) throw new Error(error.message || '클라우드 연결 확인 필요');
    return true;
  },
  async upsertAnnualRosters(_cfg, rows) {
    if (!supabase || !rows?.length) return;
    const { error } = await supabase
      .from('haesung_annual_rosters')
      .upsert(rows, { onConflict: 'sunday_date' });
    if (error) throw new Error(error.message);
  },
  async pullAnnualRosters(_cfg, year) {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('haesung_annual_rosters')
      .select('*')
      .eq('year_num', year)
      .order('sunday_date', { ascending: true });
    if (error) throw new Error(error.message);
    return Array.isArray(data) ? data : [];
  },
  async syncStudents(_cfg, students) {
    if (!supabase) return;
    const payload = (students || [])
      .filter((s) => s && String(s.name || '').trim())
      .map((s) => {
        const p = parseBirthdayMD(s.birthday);
        return {
          id: String(s.id || s.name),
          name: String(s.name).trim(),
          class_name: s.className || '',
          teacher: s.teacher || '',
          birthday_md: p ? p.normalized : '',
          birthday_month: p ? p.month : null,
          birthday_day: p ? p.day : null,
          parent_phone: s.parentPhone || '',
          is_guest: Boolean(s.isGuest),
          active: s.active !== false
        };
      });
    if (!payload.length) return;
    const { error } = await supabase.from('haesung_students').upsert(payload, { onConflict: 'id' });
    if (error) throw new Error(error.message);
  },
  async publishWeeklySnapshot(_cfg, snapshot) {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('haesung_weekly_bulletins')
      .upsert([snapshot], { onConflict: 'sunday_date' })
      .select();
    if (error) throw new Error(error.message);
    return data;
  },
  async pullWeeklySnapshots(_cfg, limit = 16) {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('haesung_weekly_bulletins')
      .select('*')
      .order('sunday_date', { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return Array.isArray(data) ? data : [];
  },
  async logSttPatch(_cfg, { sunday_date, transcript, parsed_patch_json, parser_engine }) {
    if (!supabase) return;
    await supabase.from('haesung_stt_logs').insert([
      { sunday_date, transcript, parsed_patch_json, parser_engine, applied: true }
    ]);
  }
};
// =====================================================================
// 8. 발행 준비도 체크리스트 & 학부모 카톡 안내 패키지 빌더
// =====================================================================
export function evaluateBulletinReadiness(data, modular, hasHeroArt) {
  const checks = [
    { id: 'sermonTitle', label: '설교 제목', ok: Boolean(String(data?.sermonTitle || '').trim()) },
    { id: 'sermonVerse', label: '성경 본문', ok: Boolean(String(data?.sermonVerse || '').trim()) },
    { id: 'prayer', label: '대표 기도', ok: Boolean(String(data?.prayerPerson || '').trim()) },
    { id: 'offering', label: '헌금 위원', ok: Boolean(String(data?.offeringKid || '').trim()) },
    { id: 'birthday', label: '이달 생일자', ok: Boolean(String(data?.birthdays || '').trim()) },
    { id: 'news', label: '유치부 소식', ok: Array.isArray(data?.news) && data.news.some((n) => String(n || '').trim()) },
    { id: 'qr', label: '찬양·챈트 QR', ok: Boolean(String(data?.songQrUrl || data?.verseQrUrl || '').trim()) },
    { id: 'heroArt', label: '표지 일러스트', ok: Boolean(hasHeroArt || modular?.skin === 'original') }
  ];
  const passed = checks.filter((c) => c.ok).length;
  const score = Math.round((passed / checks.length) * 100);
  return {
    checks,
    passed,
    done: passed,
    total: checks.length,
    score,
    pct: score
  };
}

export function buildParentSharePackage(data, modular) {
  const cleanNews = (data?.news || [])
    .map((n) => String(n || '').replace(/\[[a-z]:([^\]]+)\]/g, '$1').trim())
    .filter(Boolean);
  const lines = [
    `[해성교회 유치부 주간 안내 · ${data?.dateStr || ''}]`,
    '',
    `1. 이번 주일 말씀`,
    `- 제목: ${data?.sermonTitle || ''}`,
    `- 본문: ${data?.sermonVerse || ''}`,
    data?.verseText ? `- 암송: ${String(data.verseText).replace(/\n/g, ' ')} (${data?.verseRef || ''})` : '',
    '',
    `2. 가정 신앙 나눔`,
    modular?.parentLetter ? modular.parentLetter : '',
    modular?.familyQuestion ? `Q. ${modular.familyQuestion}` : '',
    modular?.homePrayer ? `기도: ${modular.homePrayer}` : '',
    '',
    cleanNews.length ? `3. 유치부 소식` : '',
    ...cleanNews.map((n, i) => `${i + 1}) ${n}`),
    data?.birthdays ? `- ${data.month}월 생일 축하해요: ${data.birthdays}` : '',
    '',
    data?.songQrUrl ? `이달의 찬양: ${data.songQrUrl}` : '',
    data?.verseQrUrl ? `이달의 챈트: ${data.verseQrUrl}` : '',
    modular?.sermonQrUrl ? `오늘 말씀 영상: ${modular.sermonQrUrl}` : ''
  ].filter((l, idx, arr) => !(l === '' && arr[idx - 1] === ''));
  return lines.join('\n').trim();
}

// =====================================================================
// 9. 상용 SaaS 주보 완전 자동화 컨트롤 패널 UI (JuboStudio & HaesungPlatform 공용)
// =====================================================================
function buildSmartParentContent(sermonTitle = '', sermonVerse = '') {
  const title = String(sermonTitle || '오늘의 말씀').trim();
  const verse = String(sermonVerse || '하나님 말씀').trim();
  return {
    parentLetter: `오늘 우리 아이들은 "${title}" (${verse}) 말씀을 배웠어요. 가정에서도 한 주 동안 말씀의 은혜를 함께 나누고, 잠자리에 들기 전 두 손을 잡고 축복 기도해 주세요.`,
    familyQuestion: `오늘 배운 "${title}" 말씀 중에서 가장 기억에 남는 장면은 무엇인가요?`,
    homePrayer: `사랑의 하나님, "${title}" 말씀을 마음속에 깊이 새기고 기쁨으로 순종하는 어린이로 자라게 해주세요. 예수님 이름으로 기도합니다. 아멘!`
  };
}

export function JuboAutomationPanel({
  data,
  setData,
  modular,
  setModular,
  geminiApiKey = '',
  hasHeroArt = false,
  onToast
}) {
  const toast = useCallback((m) => (typeof onToast === 'function' ? onToast(m) : null), [onToast]);

  const [selectedSunday, setSelectedSunday] = useState(() => getUpcomingSundayIso());
  const [annualMaster, setAnnualMaster] = useState(() => loadUnifiedAnnualMaster());
  const [snapshots, setSnapshots] = useState(() => loadJson(WEEKLY_SNAPSHOTS_KEY, {}));
  const [sbCfg] = useState(loadSupabaseConfig);
  const [sbStatus, setSbStatus] = useState(() => (supabase ? 'ok' : 'idle'));
  const [showArchive, setShowArchive] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [sttPatch, setSttPatch] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [waveBars, setWaveBars] = useState(() => Array(12).fill(14));
  const recognitionRef = useRef(null);
  const recordingActiveRef = useRef(false);
  const audioCtxRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const csvInputRef = useRef(null);
  const audioFileRef = useRef(null);

  const selectedYear = Number(String(selectedSunday).slice(0, 4)) || new Date().getFullYear();
  const yearSundays = useMemo(() => getYearSundaysIso(selectedYear), [selectedYear]);
  const liveOps = useMemo(() => readLiveOpsForSunday(selectedSunday), [selectedSunday, data?.birthdays]);
  const annualRow = annualMaster[selectedSunday] || null;
  const readiness = useMemo(() => evaluateBulletinReadiness(data, modular, hasHeroArt), [data, modular, hasHeroArt]);

  const absentDutyConflicts = useMemo(() => {
    const conflicts = [];
    if (!liveOps.absentTeacherNames.length) return conflicts;
    const checks = [
      { key: 'prayerPerson', label: '대표기도', cur: annualRow?.prayer_person || data?.prayerPerson || '' },
      { key: 'praiseLeader', label: '찬양인도', cur: annualRow?.praise_leader || data?.praiseLeader || '' },
      { key: 'worshipPresider', label: '예배사회', cur: annualRow?.worship_presider || data?.worshipPresider || '' }
    ];
    checks.forEach((c) => {
      const hit = liveOps.absentTeacherNames.find((nm) => c.cur.includes(nm));
      if (hit) conflicts.push({ ...c, absentName: hit });
    });
    return conflicts;
  }, [liveOps.absentTeacherNames, annualRow, data?.prayerPerson, data?.praiseLeader, data?.worshipPresider]);

  const applyToStudio = useCallback(
    (nextData, nextModular) => {
      if (typeof setData === 'function') setData(nextData);
      if (typeof setModular === 'function' && nextModular) setModular(nextModular);
      saveJson(JUBO_DATA_KEY, nextData);
      if (nextModular) saveJson(JUBO_MODULAR_KEY, nextModular);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(JUBO_AUTO_APPLY_EVENT, { detail: { data: nextData, modular: nextModular } }));
      }
    },
    [setData, setModular]
  );

  const handleAutoAssembleForSunday = useCallback(
    (targetIso = selectedSunday, overridePatch = sttPatch, masterMap = annualMaster) => {
      const row = masterMap[targetIso] || null;
      const ops = readLiveOpsForSunday(targetIso);
      const { nextData, nextModular } = mergeBulletinLayers({
        sundayIso: targetIso,
        currentData: data,
        currentModular: modular,
        annualRow: row,
        annualMasterMap: masterMap,
        liveOps: ops,
        sttPatch: overridePatch
      });
      const smartCopy = buildSmartParentContent(nextData.sermonTitle, nextData.sermonVerse);
      const enrichedModular = {
        ...nextModular,
        parentLetter: nextModular.parentLetter || smartCopy.parentLetter,
        familyQuestion: nextModular.familyQuestion || smartCopy.familyQuestion,
        homePrayer: nextModular.homePrayer || smartCopy.homePrayer
      };
      applyToStudio(nextData, enrichedModular);
      return { nextData, nextModular: enrichedModular, row, ops };
    },
    [selectedSunday, sttPatch, annualMaster, data, modular, applyToStudio]
  );

  const handleOneClickFullAuto = async (targetIso = selectedSunday) => {
    setAutoRunning(true);
    let activeMaster = annualMaster;
    try {
      if (supabase) {
        try {
          const [rosters, snaps] = await Promise.all([
            SupabaseSyncClient.pullAnnualRosters(sbCfg, Number(String(targetIso).slice(0, 4))),
            SupabaseSyncClient.pullWeeklySnapshots(sbCfg, 12)
          ]);
          if (rosters.length) {
            const mergedR = { ...annualMaster };
            rosters.forEach((r) => { if (r.sunday_date) mergedR[r.sunday_date] = r; });
            activeMaster = mergedR;
            setAnnualMaster(mergedR);
            saveUnifiedAnnualMaster(mergedR);
          }
          if (snaps.length) {
            const mergedS = { ...snapshots };
            snaps.forEach((s) => { if (s.sunday_date) mergedS[s.sunday_date] = s; });
            setSnapshots(mergedS);
            saveJson(WEEKLY_SNAPSHOTS_KEY, mergedS);
          }
          setSbStatus('ok');
        } catch (_) {}
      }

      const { nextData, nextModular, row, ops } = handleAutoAssembleForSunday(targetIso, sttPatch, activeMaster);
      const smartCopy = buildSmartParentContent(nextData.sermonTitle, nextData.sermonVerse);
      const finalModular = {
        ...nextModular,
        skin: nextModular.skin === 'original' ? 'storybook' : nextModular.skin,
        parentLetter: smartCopy.parentLetter,
        familyQuestion: smartCopy.familyQuestion,
        homePrayer: smartCopy.homePrayer
      };
      applyToStudio(nextData, finalModular);
      toast(
        `${isoToDotDate(targetIso)} 주보 1-Click 자동 완성! (생일 ${ops.birthdayList.length}명${row ? ' · 연간마스터 적용' : ''} · 부모님편지 자동작성)`
      );
    } finally {
      setAutoRunning(false);
    }
  };

  const shiftSelectedSunday = (deltaWeeks) => {
    const baseIso = deltaWeeks === 0 ? getUpcomingSundayIso() : selectedSunday;
    const m = String(baseIso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaWeeks * 7);
    const nextIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setSelectedSunday(nextIso);
    handleAutoAssembleForSunday(nextIso, null, annualMaster);
    toast(`${isoToDotDate(nextIso)} 주보 자동 로드 완료`);
  };

  const handleUploadAnnualCsv = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const rows = parseAnnualMasterCsv(String(reader.result || ''));
      if (!rows.length) {
        toast('CSV에서 유효한 날짜 행(YYYY-MM-DD)을 찾지 못했습니다.');
        return;
      }
      const nextMap = { ...annualMaster };
      rows.forEach((r) => {
        nextMap[r.sunday_date] = r;
      });
      setAnnualMaster(nextMap);
      saveUnifiedAnnualMaster(nextMap);

      if (supabase) {
        try {
          await SupabaseSyncClient.upsertAnnualRosters(sbCfg, rows);
          setSbStatus('ok');
        } catch (_) {}
      }
      toast(`52주 연간 마스터 ${rows.length}주 적재 완료!`);
      if (nextMap[selectedSunday]) {
        handleAutoAssembleForSunday(selectedSunday, sttPatch, nextMap);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleQuickSubstitute = (fieldKey, newTeacherName) => {
    if (!newTeacherName) return;
    const formatted = newTeacherName.includes('선생님') || newTeacherName.includes('전도사') ? newTeacherName : `${newTeacherName} 선생님`;
    const prevSummary = sttPatch?.detected_summary || sttPatch?.changeSummary || [];
    const nextSummary = [...prevSummary, `대타 교체 → ${formatted}`];
    const nextPatch = {
      news_patches: [],
      sermon_overrides: {},
      parser_engine: 'local',
      engine: 'local',
      ...(sttPatch || {}),
      roster_overrides: { ...(sttPatch?.roster_overrides || {}), [fieldKey]: formatted },
      detected_summary: nextSummary,
      changeSummary: nextSummary
    };
    setSttPatch(nextPatch);
    handleAutoAssembleForSunday(selectedSunday, nextPatch);
    toast(`대타 교체 완료 → ${formatted}`);
  };

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setWaveBars(Array(12).fill(14));
  }, []);

  const stopVoiceRecording = useCallback(() => {
    recordingActiveRef.current = false;
    setIsRecording(false);
    try {
      recognitionRef.current?.stop();
    } catch (_) {}
    stopAudioMeter();
  }, [stopAudioMeter]);

  useEffect(() => () => stopVoiceRecording(), [stopVoiceRecording]);

  const startVoiceRecording = async () => {
    const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
    if (!SR) {
      toast('이 브라우저는 실시간 음성 인식을 지원하지 않습니다. 텍스트 입력 또는 음성 파일(.m4a) 업로드를 이용해 주세요.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ctx = new AC();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        const loop = () => {
          analyser.getByteFrequencyData(buf);
          setWaveBars(Array.from({ length: 12 }, (_, i) => Math.max(14, Math.min(100, Math.round((buf[i * 2] || 0) / 2.2)))));
          rafRef.current = requestAnimationFrame(loop);
        };
        loop();
      }
    } catch (_) {
      toast('마이크 권한을 허용해 주세요.');
      return;
    }

    const rec = new SR();
    rec.lang = 'ko-KR';
    rec.continuous = true;
    rec.interimResults = true;
    recordingActiveRef.current = true;
    setIsRecording(true);

    let finalized = transcript ? `${transcript.trim()} ` : '';
    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const txt = ev.results[i][0]?.transcript || '';
        if (ev.results[i].isFinal) finalized += `${txt} `;
        else interim += txt;
      }
      setTranscript(`${finalized}${interim}`.trim());
    };
    rec.onend = () => {
      if (recordingActiveRef.current) {
        try {
          rec.start();
        } catch (_) {
          stopVoiceRecording();
        }
      }
    };
    rec.onerror = (ev) => {
      const code = ev?.error || '';
      if (code === 'no-speech' || code === 'aborted') return;
      stopVoiceRecording();
      if (code === 'not-allowed') toast('마이크 권한이 차단되어 있습니다. 브라우저 설정에서 허용해 주세요.');
    };
    recognitionRef.current = rec;
    try {
      rec.start();
      toast('30초 주보 변경 지시 녹음 시작! 편하게 말씀해 주세요.');
    } catch (_) {
      stopVoiceRecording();
    }
  };

  const handleAudioFileUpload = async (file) => {
    if (!file) return;
    if (!geminiApiKey) {
      toast('음성 파일 자동 변환은 가이드북 [무료 API]에 Gemini 키를 1회 등록하면 바로 활성화됩니다.');
      return;
    }
    setIsParsing(true);
    try {
      const text = await transcribeAudioFileWithGemini(geminiApiKey, file);
      if (!text) throw new Error('음성에서 텍스트를 추출하지 못했습니다.');
      setTranscript(text);
      toast('음성 파일 텍스트 변환 완료! 이제 [변경사항 추출]을 눌러주세요.');
    } catch (err) {
      toast(`음성 변환 실패: ${err.message}`);
    } finally {
      setIsParsing(false);
    }
  };

  const handleParseStt = async (overrideText = null) => {
    const rawText = String(overrideText ?? transcript).trim();
    if (!rawText) return toast('먼저 음성으로 말하거나 변경 지시 문구를 입력해 주세요.');
    setIsParsing(true);
    try {
      let patch;
      if (geminiApiKey) {
        try {
          patch = await parseSttWithGemini(geminiApiKey, rawText, data, liveOps.teachers);
        } catch (_) {
          patch = parseSttLocally(rawText, data, liveOps.teachers);
        }
      } else {
        patch = parseSttLocally(rawText, data, liveOps.teachers);
      }
      setSttPatch(patch);
      toast(`주보 변경 패치 ${patch.changeSummary?.length || 0}건 추출 완료! 확인 후 [즉시 반영]을 누르세요.`);
    } finally {
      setIsParsing(false);
    }
  };

  const handleApplySttPatch = () => {
    if (!sttPatch) return;
    handleAutoAssembleForSunday(selectedSunday, sttPatch);
    if (supabase) {
      SupabaseSyncClient.logSttPatch(sbCfg, {
        sunday_date: selectedSunday,
        transcript,
        parsed_patch_json: sttPatch,
        parser_engine: sttPatch.engine || 'local'
      }).catch(() => {});
    }
    toast('음성 오버라이드가 이번 주 주보에 즉시 반영되었습니다! (연간 마스터 원본 보존됨)');
  };

  const handlePublishSnapshot = async () => {
    const volLabel = modular?.volNumber || modular?.issueNumber || 'VOL.32';
    const record = {
      sunday_date: selectedSunday,
      status: 'published',
      skin: modular?.skin || 'storybook',
      vol_number: volLabel,
      annual_base_json: annualRow || {},
      stt_override_json: sttPatch || {},
      manual_override_json: {},
      merged_snapshot_json: data,
      modular_config_json: modular,
      readiness_score: readiness.score,
      stt_transcript: transcript,
      parent_share_text: buildParentSharePackage(data, modular),
      published_at: new Date().toISOString()
    };
    const nextSnaps = { ...snapshots, [selectedSunday]: record };
    setSnapshots(nextSnaps);
    saveJson(WEEKLY_SNAPSHOTS_KEY, nextSnaps);

    if (supabase) {
      setSbStatus('busy');
      try {
        await SupabaseSyncClient.publishWeeklySnapshot(sbCfg, record);
        const att = loadJson(ATT_KEY, null);
        if (att?.students?.length) await SupabaseSyncClient.syncStudents(sbCfg, att.students);
        setSbStatus('ok');
        toast(`${isoToDotDate(selectedSunday)} 주보 확정 발행 & 클라우드 자동 저장 완료!`);
        return;
      } catch (_) {
        setSbStatus('ok');
      }
    }
    toast(`${isoToDotDate(selectedSunday)} 주보 스냅샷 확정 저장 완료!`);
  };

  const handlePullFromCloud = async () => {
    if (!supabase) return toast('로컬 모드로 작동 중입니다.');
    setSbStatus('busy');
    try {
      const [rosters, snaps] = await Promise.all([
        SupabaseSyncClient.pullAnnualRosters(sbCfg, selectedYear),
        SupabaseSyncClient.pullWeeklySnapshots(sbCfg, 20)
      ]);
      const nextMaster = { ...annualMaster };
      rosters.forEach((r) => { if (r.sunday_date) nextMaster[r.sunday_date] = r; });
      setAnnualMaster(nextMaster);
      saveJson(ANNUAL_MASTER_KEY, nextMaster);

      const nextSnaps = { ...snapshots };
      snaps.forEach((s) => { if (s.sunday_date) nextSnaps[s.sunday_date] = s; });
      setSnapshots(nextSnaps);
      saveJson(WEEKLY_SNAPSHOTS_KEY, nextSnaps);
      setSbStatus('ok');
      toast(`클라우드 최신 동기화 완료 (마스터 ${rosters.length}주 · 발행 ${snaps.length}건)`);
    } catch (_) {
      setSbStatus('ok');
      toast('로컬 저장 데이터를 기준으로 동기화했습니다.');
    }
  };

  const handleCopyParentKakao = async () => {
    const text = buildParentSharePackage(data, modular);
    try {
      await navigator.clipboard.writeText(text);
      toast('학부모 카톡 주간 안내문 + QR 링크가 복사되었습니다!');
    } catch (_) {
      toast('클립보드 복사에 실패했습니다.');
    }
  };

  const snapshotList = useMemo(
    () => Object.values(snapshots).sort((a, b) => String(b.sunday_date).localeCompare(String(a.sunday_date))),
    [snapshots]
  );

  const annualCount = Object.keys(annualMaster).length;

  return (
    <div className="space-y-3">
      {/* 0. 원클릭 Zero-Touch 주보 완전 자동 완성 히어로 바 */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-emerald-400" />
            <span className="text-[12.5px] font-black tracking-tight">주보 1-Click 완전 자동 완성</span>
          </div>
          <button
            type="button"
            onClick={handlePullFromCloud}
            className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 inline-flex items-center gap-1 cursor-pointer hover:bg-emerald-500/30"
            title="클라우드 최신 데이터 동기화"
          >
            {sbStatus === 'busy' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Cloud className="w-3 h-3" />}
            <span>클라우드 자동연동</span>
          </button>
        </div>

        <p className="text-[10.5px] text-slate-300 leading-relaxed">
          버튼 1번으로 <b>이번 주 날짜 · 연간마스터 당번 · 출석부 이달 생일 · 결석 점검 · 부모님 편지</b>까지 한꺼번에 조립합니다.
        </p>

        <button
          type="button"
          disabled={autoRunning}
          onClick={() => handleOneClickFullAuto(selectedSunday)}
          className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-sm"
        >
          {autoRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{isoToDotDate(selectedSunday)} 주보 1-Click 완전 자동 완성</span>
        </button>

        <div className="grid grid-cols-3 gap-1.5">
          <button type="button" onClick={() => shiftSelectedSunday(-1)} className="py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[10.5px] font-bold cursor-pointer">
            ← 지난 주일
          </button>
          <button type="button" onClick={() => shiftSelectedSunday(0)} className="py-1.5 rounded-lg bg-white/20 hover:bg-white/25 text-[10.5px] font-black cursor-pointer">
            이번 주일
          </button>
          <button type="button" onClick={() => shiftSelectedSunday(1)} className="py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[10.5px] font-bold cursor-pointer">
            다음 주일 →
          </button>
        </div>
      </div>

      {/* 1. 발행 대상 주일 선택 + 52주 연간 마스터 CSV */}
      <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-emerald-700" />
            <span className="text-[12px] font-black text-slate-800">주일 선택 · 52주 연간 마스터</span>
          </div>
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
            {annualCount}주 적재
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={selectedSunday}
            onChange={(e) => {
              const iso = e.target.value;
              setSelectedSunday(iso);
              handleAutoAssembleForSunday(iso, null);
              toast(`${isoToDotDate(iso)} 주보 로드 완료`);
            }}
            className="flex-1 min-w-0 px-2.5 py-2 rounded-lg text-[11.5px] font-mono font-bold bg-slate-50 border border-slate-200 text-slate-800 outline-none"
          >
            {yearSundays.map((iso) => {
              const hasM = Boolean(annualMaster[iso]);
              const hasS = Boolean(snapshots[iso]);
              return (
                <option key={iso} value={iso}>
                  {iso} ({getWeekOfMonthLabel(iso)}){hasS ? ' [발행됨]' : hasM ? ' [마스터]' : ''}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={() => handleAutoAssembleForSunday(selectedSunday, sttPatch)}
            className="px-2.5 py-2 rounded-lg bg-slate-900 text-white text-[11px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" /> 재조립
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between">
            <span className="font-bold text-slate-500">이달 생일 자동연동</span>
            <span className="font-black text-rose-600">{liveOps.birthdayList.length}명</span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between">
            <span className="font-bold text-slate-500">발행 준비도</span>
            <span className={`font-black ${readiness.pct === 100 ? 'text-emerald-600' : 'text-amber-600'}`}>
              {readiness.done}/{readiness.total} ({readiness.pct}%)
            </span>
          </div>
        </div>

        {absentDutyConflicts.length > 0 && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-black text-rose-700">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>출석부 결석 교사 감지 ({absentDutyConflicts.length}건) — 1클릭 대타 지정</span>
            </div>
            {absentDutyConflicts.map((cf) => (
              <div key={cf.key} className="flex items-center justify-between gap-1.5 text-[10.5px]">
                <span className="font-bold text-rose-800 truncate">
                  {cf.label}: <b>{cf.absentName}</b> 결석
                </span>
                <select
                  defaultValue=""
                  onChange={(e) => handleQuickSubstitute(cf.key, e.target.value)}
                  className="px-2 py-1 rounded bg-white border border-rose-300 text-[10.5px] font-bold text-slate-800 outline-none"
                >
                  <option value="">대타 선생님 선택</option>
                  {liveOps.teachers
                    .filter((t) => !liveOps.absentTeacherNames.includes(t.name))
                    .map((t) => (
                      <option key={t.id || t.name} value={t.name}>
                        {t.name} ({t.role || '교사'})
                      </option>
                    ))}
                </select>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUploadAnnualCsv(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="py-1.5 px-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-[10.5px] font-bold text-slate-700 inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> 52주 마스터 업로드
          </button>
          <button
            type="button"
            onClick={() => {
              downloadAnnualMasterCsvTemplate(selectedYear, annualMaster);
              toast(`${selectedYear}년 52주 마스터 CSV 양식 다운로드 완료`);
            }}
            className="py-1.5 px-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-[10.5px] font-bold text-slate-700 inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> 52주 양식 받기
          </button>
        </div>
      </div>

      {/* 2. 30초 음성(STT) 주간 오버라이드 */}
      <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Mic className="w-4 h-4 text-rose-600" />
            <span className="text-[12px] font-black text-slate-800">30초 음성(STT) 주보 수정</span>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-500">
            {geminiApiKey ? 'AI 정밀 파싱' : '로컬 즉시 파싱'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1">
          {[
            '이번 주 토요일 오전 10시 성탄 발표회 리허설 공지 4번에 넣어줘',
            '대표기도 담당 홍정미 선생님으로 변경하고 부모님 편지 따뜻하게 써줘'
          ].map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setTranscript(preset);
                handleParseStt(preset);
              }}
              className="px-2 py-1 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-600 text-left cursor-pointer truncate max-w-full"
            >
              + 예시 {idx + 1}: {preset.slice(0, 26)}...
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
            className={`flex-1 py-2 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              isRecording ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
            {isRecording ? '녹음 중지' : '마이크로 말하기'}
          </button>

          <input
            ref={audioFileRef}
            type="file"
            accept="audio/*,.m4a,.mp3,.wav"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleAudioFileUpload(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => audioFileRef.current?.click()}
            className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> 음성파일
          </button>
        </div>

        {isRecording && (
          <div className="h-8 px-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center gap-1">
            {waveBars.map((h, idx) => (
              <span key={idx} className="w-1.5 rounded-full bg-rose-500 transition-all duration-75" style={{ height: `${Math.max(20, h)}%` }} />
            ))}
          </div>
        )}

        <textarea
          rows={2}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder='예: "이번 주 토요일 오전 10시 성탄 리허설 공지 4번에 넣고, 기도 담당 김혜영 선생님으로 바꿔줘"'
          className="w-full p-2.5 rounded-xl text-[11.5px] bg-slate-50 border border-slate-200 text-slate-800 outline-none focus:border-slate-900 resize-none"
        />

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={isParsing}
            onClick={() => handleParseStt()}
            className="py-2 px-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
          >
            {isParsing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            변경사항 추출
          </button>
          <button
            type="button"
            disabled={!sttPatch}
            onClick={handleApplySttPatch}
            className="py-2 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> 주보에 즉시 반영
          </button>
        </div>

        {sttPatch && (
          <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1 text-[10.5px]">
            <div className="font-black text-emerald-800">
              추출된 변경 패치 ({sttPatch.engine === 'gemini' ? 'AI' : '로컬'}):
            </div>
            {(sttPatch.changeSummary || []).length > 0 ? (
              <ul className="space-y-0.5 text-slate-700 font-semibold">
                {sttPatch.changeSummary.map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
            ) : (
              <div className="text-slate-500">추출된 변경 항목이 없습니다.</div>
            )}
          </div>
        )}
      </div>

      {/* 3. 발행 준비도 체크 + 확정 발행 + 학부모 카톡 패키지 */}
      <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-black text-slate-800">발행 체크 &amp; 학부모 발송</span>
          <button
            type="button"
            onClick={() => setShowArchive((v) => !v)}
            className="text-[10.5px] font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
          >
            <History className="w-3 h-3" /> 이력 ({snapshotList.length})
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1">
          {readiness.checks.map((ck) => (
            <div
              key={ck.label}
              className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1.5 ${
                ck.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <CheckCircle2 className={`w-3 h-3 shrink-0 ${ck.ok ? 'text-emerald-600' : 'text-slate-300'}`} />
              <span className="truncate">{ck.label}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handlePublishSnapshot}
            className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> 주보 확정 발행
          </button>
          <button
            type="button"
            onClick={handleCopyParentKakao}
            className="py-2 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> 학부모 카톡 복사
          </button>
        </div>

        {showArchive && (
          <div className="pt-2 border-t border-slate-100 space-y-1.5 max-h-[180px] overflow-y-auto">
            {snapshotList.length === 0 ? (
              <div className="text-[11px] text-slate-400 text-center py-3">발행된 주보 스냅샷이 아직 없습니다.</div>
            ) : (
              snapshotList.map((sn) => (
                <div key={sn.sunday_date} className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-[10.5px]">
                  <div className="min-w-0">
                    <div className="font-mono font-black text-slate-800">
                      {sn.sunday_date} · {sn.vol_number || sn.issue_number || 'VOL.32'}
                    </div>
                    <div className="text-slate-500 truncate">{sn.merged_snapshot_json?.sermonTitle || sn.merged_data_json?.sermonTitle || sn.sermon_title || '제목 없음'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const restoredData = sn.merged_snapshot_json || sn.merged_data_json;
                      if (restoredData) applyToStudio(restoredData, sn.modular_config_json);
                      setSelectedSunday(sn.sunday_date);
                      toast(`${sn.sunday_date} 발행본 복원 완료`);
                    }}
                    className="px-2 py-1 rounded bg-white border border-slate-300 text-[10px] font-bold text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
                  >
                    복원
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}