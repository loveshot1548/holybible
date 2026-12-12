// src/components/JuboAutomationEngine.js
// 해성교회 유치부 주보 완전 자동화 SaaS 엔진 v1.0 (Zero-Touch SSOT Pipeline)
// - 4계층 자동 병합: Manual Override > 30초 음성 STT Patch > 출석부/생일 실시간 Sync > 52주 연간 마스터 DB
// - Zero-Install Supabase PostgreSQL REST 다중 기기 동기화 (Offline-First 자동 폴백)
// - 52주 연간 CSV 일괄 적재 & 템플릿 내려받기 + 발행 준비도 레이더 + 주일 스냅샷 확정/롤백 + 학부모 카톡 패키지
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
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
    birthdaysText,
    teachers,
    absentTeacherNames,
    matchedPreset
  };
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
    detected_summary: []
  };
  if (!text) return patch;

  const sentences = text
    .split(/(?:[.!?\n]+|(?:\s+(?:그리고|또|그다음|다음으로|마지막으로)\s+))/)
    .map((s) => s.trim())
    .filter(Boolean);

  const teacherNames = (teachers || []).map((t) => String(t.name || '').trim()).filter(Boolean);

  const extractPersonAfter = (seg, roleKeywords) => {
    // 1) "김혜영 선생님으로", "강선우로 변경"
    const m1 = seg.match(/([가-힣]{2,4})\s*(선생님|전도사님|집사님|권사님|어린이)?(?:으로|로)\s*(?:바꿔|변경|교체|수정|배정|해줘|해주세요|넣어)/);
    if (m1) return `${m1[1]}${m1[2] ? ' ' + m1[2] : ''}`.trim();
    // 2) "기도 담당 김혜영"
    for (const kw of roleKeywords) {
      const re = new RegExp(`${kw}\\s*(?:담당|위원|순서|선생님)?(?:은|는|:)?\\s*([가-힣]{2,4}(?:\\s*(?:선생님|전도사님|집사님|권사님|어린이))?)`);
      const m2 = seg.match(re);
      if (m2 && !/결석|못와|대신|바꿔|변경/.test(m2[1])) return m2[1].trim();
    }
    // 3) 알려진 교사 이름 중 마지막 언급 이름 (대타 대상)
    const found = teacherNames.filter((nm) => seg.includes(nm));
    if (found.length > 0) return `${found[found.length - 1]} 선생님`;
    return '';
  };

  sentences.forEach((seg) => {
    // A. 공지 N번 패치
    const newsNumMatch = seg.match(/공지(?:사항)?\s*(\d)\s*번(?:에|으로|은|는)?\s*(.+)/);
    if (newsNumMatch) {
      const idx = Math.max(0, Math.min(7, Number(newsNumMatch[1]) - 1));
      const body = newsNumMatch[2]
        .replace(/(?:넣어줘|넣어주세요|추가해줘|추가해주세요|수정해줘|바꿔줘|적어줘|올려줘)\s*$/g, '')
        .trim();
      if (body) {
        patch.news_patches.push({ index: idx, text: body });
        patch.detected_summary.push(`공지 ${idx + 1}번 반영`);
      }
      return;
    }

    const newsBeforeNum = seg.match(/(.+?)\s*공지(?:사항)?\s*(\d)\s*번(?:에|으로)?/);
    if (newsBeforeNum) {
      const idx = Math.max(0, Math.min(7, Number(newsBeforeNum[2]) - 1));
      const body = newsBeforeNum[1].replace(/^(?:이번\s*주|다음\s*주)?\s*/, (m) => m).trim();
      if (body) {
        patch.news_patches.push({ index: idx, text: body });
        patch.detected_summary.push(`공지 ${idx + 1}번 반영`);
      }
      return;
    }

    if (/공지|안내|알림|리허설|모임|월례회|발표회|준비물/.test(seg) && !/부모님\s*편지/.test(seg)) {
      const body = seg
        .replace(/(?:라고|으로)?\s*공지(?:사항)?(?:에|로)?\s*(?:넣어줘|넣어주세요|추가해줘|추가해주세요|올려줘)\s*$/g, '')
        .trim();
      if (body.length >= 5) {
        const nextIdx = Math.min(5, (currentData.news || []).filter(Boolean).length);
        patch.news_patches.push({ index: nextIdx, text: body });
        patch.detected_summary.push(`공지 ${nextIdx + 1}번 추가`);
      }
    }

    // B. 당번 오버라이드 (기도 · 헌금 · 찬양 · 사회)
    if (/기도/.test(seg) && /바꿔|변경|교체|대타|결석|담당/.test(seg)) {
      const person = extractPersonAfter(seg, ['대표기도', '기도']);
      if (person) {
        patch.roster_overrides.prayerPerson = person;
        patch.detected_summary.push(`대표기도 → ${person}`);
      }
    }
    if (/헌금/.test(seg) && /바꿔|변경|교체|위원|담당|어린이/.test(seg)) {
      const person = extractPersonAfter(seg, ['헌금위원', '헌금']);
      if (person) {
        patch.roster_overrides.offeringKid = person;
        patch.detected_summary.push(`헌금위원 → ${person}`);
      }
    }
    if (/찬양|율동/.test(seg) && /바꿔|변경|교체|대타|담당/.test(seg)) {
      const person = extractPersonAfter(seg, ['찬양율동', '찬양']);
      if (person) {
        patch.roster_overrides.praiseLeader = person;
        patch.detected_summary.push(`찬양인도 → ${person}`);
      }
    }
    if (/사회/.test(seg) && /바꿔|변경|교체|대타|담당/.test(seg)) {
      const person = extractPersonAfter(seg, ['예배사회', '사회']);
      if (person) {
        patch.roster_overrides.worshipPresider = person;
        patch.detected_summary.push(`사회 → ${person}`);
      }
    }

    // C. 설교 제목 · 본문 · 암송
    const titleM = seg.match(/설교\s*제목(?:은|는|:)\s*["']?([^"'\n]+?)["']?(?:으로|로|이야|입니다|해줘|$)/);
    if (titleM) {
      patch.sermon_overrides.sermonTitle = titleM[1].trim();
      patch.detected_summary.push(`설교제목 수정`);
    }
    const verseM = seg.match(/(?:성경\s*)?본문(?:은|는|:)\s*["']?([^"'\n]+?)["']?(?:으로|로|이야|입니다|해줘|$)/);
    if (verseM) {
      patch.sermon_overrides.sermonVerse = verseM[1].trim();
      patch.detected_summary.push(`성경본문 수정`);
    }

    // D. 부모님 편지 초안
    if (/부모님\s*(?:편지|께|글|안내)/.test(seg)) {
      const topicM = seg.match(/["']([^"']+)["']/) || seg.match(/(?:편지(?:에는|에|는)|글(?:에는|에|는))\s*(.+?)(?:내용으로|으로|로)?\s*(?:따뜻하게|정중하게|부드럽게)?\s*(?:써줘|작성|만들어|넣어)/);
      const core = topicM ? topicM[1].trim() : seg.replace(/부모님\s*(?:편지|께|글)(?:에는|에|는)?/, '').trim();
      if (core) {
        patch.parent_letter_draft =
          `사랑하는 학부모님, 한 주간 평안하셨나요?\n이번 주일에는 "${core}"의 마음을 품고 아이들과 기쁨으로 예배했습니다.\n가정에서도 아이와 두 손을 맞잡고 축복하며 따뜻한 한 주 보내시길 기도합니다.`;
        patch.detected_summary.push('부모님 편지 작성');
      }
    }
  });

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
      parser_engine: 'gemini'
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
export function mergeBulletinLayers({ sundayIso, currentData, currentModular, annualRow, liveOps, sttPatch }) {
  const nextData = { ...(currentData || {}) };
  const nextModular = { ...(currentModular || {}) };
  const monthNum = Number(String(sundayIso || '').slice(5, 7)) || Number(nextData.month) || new Date().getMonth() + 1;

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
    if (annualRow.chant_verse) {
      nextData.chantVerse = annualRow.chant_verse;
      nextData.verseText = annualRow.chant_verse;
    }
    if (annualRow.theme_song) nextData.themeSongTitle = annualRow.theme_song;
  }

  // Layer 2: 출석부 · 하나바이블 프리셋 실시간 동기화
  if (liveOps) {
    if (liveOps.birthdaysText) {
      nextData.birthdays = liveOps.birthdaysText;
    }
    if (liveOps.matchedPreset) {
      if (!annualRow?.sermon_title && liveOps.matchedPreset.sermonTitle) nextData.sermonTitle = liveOps.matchedPreset.sermonTitle;
      if (!annualRow?.sermon_verse && liveOps.matchedPreset.sermonVerse) nextData.sermonVerse = liveOps.matchedPreset.sermonVerse;
      if (!annualRow?.chant_verse && liveOps.matchedPreset.chantVerse) {
        nextData.chantVerse = liveOps.matchedPreset.chantVerse;
        nextData.verseText = liveOps.matchedPreset.chantVerse;
      }
    }
  }

  // Layer 3: 주간 30초 음성 STT 오버라이드 (연간 마스터 원본 미훼손)
  if (sttPatch) {
    const ro = sttPatch.roster_overrides || {};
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
      nextData.verseText = so.chantVerse;
    }

    if (Array.isArray(sttPatch.news_patches) && sttPatch.news_patches.length > 0) {
      const nextNews = Array.isArray(nextData.news) ? [...nextData.news] : ['', '', '', ''];
      sttPatch.news_patches.forEach((np) => {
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
// 7. Zero-Install Supabase REST 동기화 클라이언트 (패키지 설치 0개)
// =====================================================================
export function loadSupabaseConfig() {
  const saved = loadJson(SUPABASE_CFG_KEY, null);
  return {
    url: (saved?.url || ENV_SB_URL || '').replace(/\/+$/, ''),
    anonKey: saved?.anonKey || ENV_SB_ANON || ''
  };
}

async function sbFetch(cfg, path, { method = 'GET', body = null, prefer = '' } = {}) {
  if (!cfg.url || !cfg.anonKey) throw new Error('Supabase URL과 Anon Key를 먼저 입력해 주세요.');
  const headers = {
    apikey: cfg.anonKey,
    Authorization: `Bearer ${cfg.anonKey}`,
    'Content-Type': 'application/json'
  };
  if (prefer) headers.Prefer = prefer;
  const resp = await fetch(`${cfg.url}/rest/v1/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Supabase HTTP ${resp.status}: ${errText.slice(0, 120) || '요청 실패'}`);
  }
  const text = await resp.text();
  return text ? JSON.parse(text) : null;
}

export const SupabaseSyncClient = {
  async ping(cfg) {
    await sbFetch(cfg, 'haesung_weekly_bulletins?select=sunday_date&limit=1');
    return true;
  },
  async upsertAnnualRosters(cfg, rows) {
    if (!rows.length) return;
    return sbFetch(cfg, 'haesung_annual_rosters?on_conflict=sunday_date', {
      method: 'POST',
      body: rows,
      prefer: 'resolution=merge-duplicates,return=minimal'
    });
  },
  async pullAnnualRosters(cfg, year) {
    const rows = await sbFetch(cfg, `haesung_annual_rosters?year_num=eq.${year}&order=sunday_date.asc`);
    return Array.isArray(rows) ? rows : [];
  },
  async syncStudents(cfg, students) {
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
    return sbFetch(cfg, 'haesung_students?on_conflict=id', {
      method: 'POST',
      body: payload,
      prefer: 'resolution=merge-duplicates,return=minimal'
    });
  },
  async publishWeeklySnapshot(cfg, snapshot) {
    return sbFetch(cfg, 'haesung_weekly_bulletins?on_conflict=sunday_date', {
      method: 'POST',
      body: [snapshot],
      prefer: 'resolution=merge-duplicates,return=representation'
    });
  },
  async pullWeeklySnapshots(cfg, limit = 16) {
    const rows = await sbFetch(cfg, `haesung_weekly_bulletins?order=sunday_date.desc&limit=${limit}`);
    return Array.isArray(rows) ? rows : [];
  },
  async logSttPatch(cfg, { sunday_date, transcript, parsed_patch_json, parser_engine }) {
    return sbFetch(cfg, 'haesung_stt_logs', {
      method: 'POST',
      body: [{ sunday_date, transcript, parsed_patch_json, parser_engine, applied: true }],
      prefer: 'return=minimal'
    });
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
  return {
    checks,
    passed,
    total: checks.length,
    score: Math.round((passed / checks.length) * 100)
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

  const [selectedSunday, setSelectedSunday] = useState(() => dotDateToIso(data?.dateStr));
  const [annualMaster, setAnnualMaster] = useState(() => loadJson(ANNUAL_MASTER_KEY, {}));
  const [snapshots, setSnapshots] = useState(() => loadJson(WEEKLY_SNAPSHOTS_KEY, {}));
  const [sbCfg, setSbCfg] = useState(loadSupabaseConfig);
  const [sbStatus, setSbStatus] = useState('idle'); // 'idle' | 'ok' | 'err' | 'busy'
  const [showCloudSetup, setShowCloudSetup] = useState(false);
  const [showArchive, setShowArchive] = useState(false);

  // STT 녹음 상태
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

  // 결석 교사 당번 충돌 감지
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

  // 주보 스튜디오 실시간 반영 헬퍼 (setData 직접 호출 + localStorage + CustomEvent 이중 보장)
  const applyToStudio = useCallback(
    (nextData, nextModular) => {
      if (typeof setData === 'function') {
        setData(nextData);
      }
      if (typeof setModular === 'function' && nextModular) {
        setModular(nextModular);
      }
      saveJson(JUBO_DATA_KEY, nextData);
      if (nextModular) saveJson(JUBO_MODULAR_KEY, nextModular);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(JUBO_AUTO_APPLY_EVENT, { detail: { data: nextData, modular: nextModular } }));
      }
    },
    [setData, setModular]
  );

  // 1) 날짜 선택 시 4계층 자동 조립 실행
  const handleAutoAssembleForSunday = useCallback(
    (targetIso = selectedSunday, overridePatch = sttPatch) => {
      const row = annualMaster[targetIso] || null;
      const ops = readLiveOpsForSunday(targetIso);
      const { nextData, nextModular } = mergeBulletinLayers({
        sundayIso: targetIso,
        currentData: data,
        currentModular: modular,
        annualRow: row,
        liveOps: ops,
        sttPatch: overridePatch
      });
      applyToStudio(nextData, nextModular);
      toast(`${isoToDotDate(targetIso)} 주보 자동 조립 완료${row ? ' (연간마스터 + 출석부 연동)' : ' (출석부 생일 연동)'}`);
    },
    [selectedSunday, sttPatch, annualMaster, data, modular, applyToStudio, toast]
  );

  // 2) 52주 연간 마스터 CSV 적재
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
      saveJson(ANNUAL_MASTER_KEY, nextMap);

      if (sbCfg.url && sbCfg.anonKey) {
        try {
          await SupabaseSyncClient.upsertAnnualRosters(sbCfg, rows);
          toast(`연간 마스터 ${rows.length}주 적재 + Supabase 클라우드 동기화 완료`);
        } catch (_) {
          toast(`연간 마스터 ${rows.length}주 로컬 적재 완료 (클라우드 동기화는 설정 확인)`);
        }
      } else {
        toast(`연간 마스터 ${rows.length}주 적재 완료`);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  // 3) 실시간 Web Speech STT + 12밴드 오디오 파형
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

  const stopRecording = useCallback(() => {
    recordingActiveRef.current = false;
    setIsRecording(false);
    try {
      recognitionRef.current?.stop();
    } catch (_) {}
    stopAudioMeter();
  }, [stopAudioMeter]);

  useEffect(() => () => stopRecording(), [stopRecording]);

  const startRecording = async () => {
    const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) {
      toast('이 브라우저는 실시간 마이크 STT를 지원하지 않습니다. 아래 텍스트 입력 또는 음성 파일 업로드를 이용해 주세요.');
      return;
    }

    recordingActiveRef.current = true;
    setIsRecording(true);

    // 12밴드 파형 시작
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!recordingActiveRef.current) return;
        analyser.getByteFrequencyData(buf);
        const bars = Array.from({ length: 12 }, (_, i) => Math.max(12, Math.min(100, Math.round((buf[i + 1] / 255) * 100))));
        setWaveBars(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (_) {}

    const spawnRec = () => {
      if (!recordingActiveRef.current) return;
      const rec = new SpeechRec();
      rec.lang = 'ko-KR';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (ev) => {
        let finalSeg = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          if (ev.results[i].isFinal) finalSeg += ev.results[i][0].transcript + ' ';
        }
        if (finalSeg.trim()) {
          setTranscript((prev) => `${prev ? prev.trim() + ' ' : ''}${finalSeg.trim()}`);
        }
      };
      rec.onend = () => {
        if (recordingActiveRef.current) setTimeout(spawnRec, 180);
      };
      rec.onerror = () => {
        if (!recordingActiveRef.current) stopRecording();
      };
      recognitionRef.current = rec;
      try {
        rec.start();
      } catch (_) {}
    };
    spawnRec();
  };

  // 4) STT 텍스트 -> JSON 패치 추출
  const handleExtractSttPatch = async () => {
    if (!transcript.trim()) return toast('음성 녹음 또는 수정 지시 문장을 먼저 입력해 주세요.');
    setIsParsing(true);
    try {
      const parsed = await parseSttWithGemini(geminiApiKey, transcript, data, liveOps.teachers);
      setSttPatch(parsed);
      const count = (parsed.detected_summary || []).length;
      toast(count > 0 ? `STT 변경사항 ${count}건 추출 완료 (${parsed.parser_engine === 'gemini' ? 'AI' : '로컬'})` : '추출된 변경 항목이 없습니다. 문장을 구체적으로 적어 주세요.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleApplySttPatch = async () => {
    if (!sttPatch) return;
    handleAutoAssembleForSunday(selectedSunday, sttPatch);
    if (sbCfg.url && sbCfg.anonKey) {
      SupabaseSyncClient.logSttPatch(sbCfg, {
        sunday_date: selectedSunday,
        transcript,
        parsed_patch_json: sttPatch,
        parser_engine: sttPatch.parser_engine || 'local'
      }).catch(() => {});
    }
  };

  // 5) 오디오 파일(iPhone .m4a 등) 업로드 STT
  const handleAudioFileStt = async (file) => {
    if (!file) return;
    setIsParsing(true);
    try {
      const text = await transcribeAudioFileWithGemini(geminiApiKey, file);
      setTranscript((prev) => (prev ? `${prev}\n${text}` : text));
      toast('음성 파일 텍스트 변환 완료. [변경사항 추출]을 눌러 반영하세요.');
    } catch (err) {
      toast(err.message);
    } finally {
      setIsParsing(false);
    }
  };

  // 6) 1-Click 주보 확정 발행 (Snapshot Publish + Supabase Cloud Sync + 카톡 패키지 복사)
  const handlePublishWeekly = async () => {
    const shareText = buildParentSharePackage(data, modular);
    const record = {
      sunday_date: selectedSunday,
      status: 'published',
      skin: modular?.skin || 'storybook',
      vol_number: modular?.volNumber || '',
      annual_base_json: annualRow || {},
      stt_override_json: sttPatch || {},
      manual_override_json: {},
      merged_snapshot_json: data,
      modular_config_json: modular,
      readiness_score: readiness.score,
      stt_transcript: transcript,
      parent_share_text: shareText,
      published_at: new Date().toISOString()
    };

    const nextSnaps = { ...snapshots, [selectedSunday]: record };
    setSnapshots(nextSnaps);
    saveJson(WEEKLY_SNAPSHOTS_KEY, nextSnaps);

    let cloudMsg = '';
    if (sbCfg.url && sbCfg.anonKey) {
      setSbStatus('busy');
      try {
        await SupabaseSyncClient.publishWeeklySnapshot(sbCfg, record);
        const att = loadJson(ATT_KEY, null);
        if (att?.students?.length) {
          await SupabaseSyncClient.syncStudents(sbCfg, att.students);
        }
        setSbStatus('ok');
        cloudMsg = ' + 클라우드 동기화';
      } catch (err) {
        setSbStatus('err');
        cloudMsg = ' (로컬 발행 완료 / 클라우드 확인 필요)';
      }
    }
    toast(`${isoToDotDate(selectedSunday)} 주보 확정 발행 완료${cloudMsg}`);
  };

  // 7) Supabase 클라우드 연결 테스트 & 불러오기
  const handleSaveAndTestSupabase = async () => {
    const clean = { url: sbCfg.url.trim().replace(/\/+$/, ''), anonKey: sbCfg.anonKey.trim() };
    setSbCfg(clean);
    saveJson(SUPABASE_CFG_KEY, clean);
    if (!clean.url || !clean.anonKey) {
      setSbStatus('idle');
      return toast('Supabase 설정이 비워졌습니다. 로컬 오프라인 모드로 작동합니다.');
    }
    setSbStatus('busy');
    try {
      await SupabaseSyncClient.ping(clean);
      setSbStatus('ok');
      toast('Supabase 클라우드 연결 성공 (다중 기기 실시간 동기화 준비됨)');
    } catch (err) {
      setSbStatus('err');
      toast(err.message);
    }
  };

  const handlePullFromCloud = async () => {
    if (!sbCfg.url || !sbCfg.anonKey) return toast('먼저 Supabase URL과 Anon Key를 연결해 주세요.');
    setSbStatus('busy');
    try {
      const [rosters, snaps] = await Promise.all([
        SupabaseSyncClient.pullAnnualRosters(sbCfg, selectedYear),
        SupabaseSyncClient.pullWeeklySnapshots(sbCfg, 20)
      ]);
      if (rosters.length) {
        const nextMap = { ...annualMaster };
        rosters.forEach((r) => { nextMap[r.sunday_date] = r; });
        setAnnualMaster(nextMap);
        saveJson(ANNUAL_MASTER_KEY, nextMap);
      }
      if (snaps.length) {
        const nextSnaps = { ...snapshots };
        snaps.forEach((s) => { nextSnaps[s.sunday_date] = s; });
        setSnapshots(nextSnaps);
        saveJson(WEEKLY_SNAPSHOTS_KEY, nextSnaps);
        const match = nextSnaps[selectedSunday];
        if (match?.merged_snapshot_json) {
          applyToStudio(match.merged_snapshot_json, match.modular_config_json || modular);
        }
      }
      setSbStatus('ok');
      toast(`클라우드 동기화 완료 (마스터 ${rosters.length}주 · 스냅샷 ${snaps.length}건)`);
    } catch (err) {
      setSbStatus('err');
      toast(err.message);
    }
  };

  const sortedSnapshots = useMemo(
    () => Object.values(snapshots).sort((a, b) => String(b.sunday_date || '').localeCompare(String(a.sunday_date || ''))),
    [snapshots]
  );

  const annualCount = Object.keys(annualMaster).length;
  const inputCls = 'w-full px-2.5 py-1.5 rounded-lg text-[11.5px] bg-white border border-slate-200 text-slate-900 outline-none focus:border-slate-900';

  return (
    <div className="space-y-3">
      {/* 1. 상단 Zero-Touch 주일 선택 + 발행 준비도 레이더 */}
      <section className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-slate-900" />
            <span className="text-[12px] font-black text-slate-900">주보 완전 자동화 파이프라인</span>
          </div>
          <button
            type="button"
            onClick={() => setShowCloudSetup((v) => !v)}
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border inline-flex items-center gap-1 cursor-pointer ${
              sbStatus === 'ok' || (sbCfg.url && sbCfg.anonKey)
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            {sbCfg.url && sbCfg.anonKey ? <Cloud className="w-3 h-3" /> : <CloudOff className="w-3 h-3" />}
            <span>{sbCfg.url && sbCfg.anonKey ? '클라우드' : '로컬모드'}</span>
          </button>
        </div>

        {/* 주일 날짜 선택 + 1클릭 자동 조립 */}
        <div className="grid grid-cols-12 gap-1.5">
          <select
            value={selectedSunday}
            onChange={(e) => setSelectedSunday(e.target.value)}
            className="col-span-7 px-2 py-1.5 rounded-lg text-[11.5px] font-mono font-bold bg-slate-50 border border-slate-200 text-slate-900 outline-none"
          >
            {yearSundays.map((iso) => (
              <option key={iso} value={iso}>
                {iso} ({getWeekOfMonthLabel(iso)}){annualMaster[iso] ? ' · 마스터' : ''}{snapshots[iso] ? ' · 발행됨' : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => handleAutoAssembleForSunday(selectedSunday, sttPatch)}
            className="col-span-5 py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-black text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" /> 자동 조립
          </button>
        </div>

        {/* 발행 준비도 프로그레스 + 누락 항목 칩 */}
        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-bold text-slate-700">발행 준비도 ({readiness.passed}/{readiness.total})</span>
            <span className="font-mono font-black text-slate-900">{readiness.score}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${readiness.score === 100 ? 'bg-emerald-600' : 'bg-slate-900'}`}
              style={{ width: `${readiness.score}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {readiness.checks.map((c) => (
              <span
                key={c.id}
                className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border ${
                  c.ok
                    ? 'bg-white border-slate-200 text-slate-600'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {c.ok ? '✓ ' : '! '}{c.label}
              </span>
            ))}
          </div>
        </div>

        {/* 교사 결석 충돌 자동 경보 & 1클릭 대타 교체 */}
        {absentDutyConflicts.length > 0 && (
          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-black text-rose-700">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>출석부 교사 결석 감지 — 대타 지정 필요</span>
            </div>
            {absentDutyConflicts.map((cf) => (
              <div key={cf.key} className="flex items-center justify-between gap-1.5 text-[10.5px]">
                <span className="font-bold text-rose-800 truncate">
                  {cf.label}: {cf.cur} (결석)
                </span>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const nextData = { ...data, [cf.key]: e.target.value };
                    applyToStudio(nextData, modular);
                    toast(`${cf.label} 대타 → ${e.target.value} 반영`);
                  }}
                  className="px-1.5 py-1 rounded bg-white border border-rose-300 text-[10.5px] font-bold text-slate-800 outline-none"
                >
                  <option value="">대타 선택...</option>
                  {liveOps.teachers
                    .filter((t) => !liveOps.absentTeacherNames.includes(t.name))
                    .map((t) => (
                      <option key={t.id} value={`${t.name} 선생님`}>{t.name} ({t.role})</option>
                    ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Supabase 클라우드 다중 기기 동기화 설정 (접이식) */}
      {showCloudSetup && (
        <section className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-black text-slate-900 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" /> Supabase 다중 기기 동기화
            </span>
            <span className="text-[9.5px] font-mono text-slate-500">REST API (무설치)</span>
          </div>
          <input
            type="url"
            value={sbCfg.url}
            onChange={(e) => setSbCfg((p) => ({ ...p, url: e.target.value }))}
            placeholder="https://xxxx.supabase.co"
            className={`${inputCls} font-mono`}
          />
          <input
            type="password"
            value={sbCfg.anonKey}
            onChange={(e) => setSbCfg((p) => ({ ...p, anonKey: e.target.value }))}
            placeholder="Supabase Anon Public Key"
            className={`${inputCls} font-mono`}
          />
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={sbStatus === 'busy'}
              onClick={handleSaveAndTestSupabase}
              className="py-1.5 px-2 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
            >
              {sbStatus === 'busy' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              저장 · 연결 테스트
            </button>
            <button
              type="button"
              disabled={sbStatus === 'busy'}
              onClick={handlePullFromCloud}
              className="py-1.5 px-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> 클라우드 불러오기
            </button>
          </div>
          <p className="text-[9.5px] text-slate-500 leading-snug">
            동봉된 <b>haesung_supabase_schema.sql</b>을 Supabase SQL Editor에서 1회 실행하면 PC·태블릿·모바일이 실시간 동기화됩니다.
          </p>
        </section>
      )}

      {/* 3. 주간 30초 음성(STT) 오버라이드 엔진 */}
      <section className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-black text-slate-900 flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5" /> 30초 음성(STT) 주간 오버라이드
          </span>
          <span className="text-[9.5px] font-mono font-bold text-slate-400">마스터 무손상</span>
        </div>

        {/* 실시간 마이크 녹음 + 오디오 파일 업로드 */}
        <div className="grid grid-cols-12 gap-1.5">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`col-span-7 py-2 px-2.5 rounded-lg text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              isRecording
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-slate-900 hover:bg-black text-white'
            }`}
          >
            {isRecording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{isRecording ? '녹음 중지' : '음성 녹음 시작'}</span>
          </button>

          <input
            ref={audioFileRef}
            type="file"
            accept="audio/*,.m4a,.mp3,.wav"
            onChange={(e) => { handleAudioFileStt(e.target.files?.[0]); e.target.value = ''; }}
            className="hidden"
          />
          <button
            type="button"
            disabled={isParsing}
            onClick={() => audioFileRef.current?.click()}
            className="col-span-5 py-2 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <FileAudio className="w-3.5 h-3.5" /> 음성파일
          </button>
        </div>

        {/* 12밴드 실시간 파형 미터 */}
        {isRecording && (
          <div className="h-9 px-3 rounded-lg bg-slate-950 flex items-end justify-between gap-1 py-1.5">
            {waveBars.map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-full bg-emerald-400 transition-all duration-75"
                style={{ height: `${Math.max(15, h)}%` }}
              />
            ))}
          </div>
        )}

        <textarea
          rows={3}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder='예: "이번 주 토요일 오전 10시 성탄 발표 리허설 공지 4번에 넣어줘. 이승희 선생님 결석이라 기도 담당 김혜영 선생님으로 바꾸고, 부모님 편지에는 감사의 열매를 나누는 한 주로 써줘."'
          className={`${inputCls} resize-none leading-relaxed`}
        />

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={isParsing}
            onClick={handleExtractSttPatch}
            className="py-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-900 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
          >
            {isParsing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            변경사항 추출
          </button>
          <button
            type="button"
            disabled={!sttPatch}
            onClick={handleApplySttPatch}
            className="py-1.5 px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> 주보에 즉시 반영
          </button>
        </div>

        {/* 추출된 JSON 패치 Diff 미리보기 */}
        {sttPatch && (
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-[10.5px]">
            <div className="flex items-center justify-between">
              <span className="font-black text-slate-800">추출된 주간 오버라이드 ({sttPatch.parser_engine === 'gemini' ? 'AI' : '로컬'})</span>
              <button
                type="button"
                onClick={() => setSttPatch(null)}
                className="text-[10px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                초기화
              </button>
            </div>
            {(sttPatch.news_patches || []).map((np, i) => (
              <div key={i} className="text-slate-700">
                <b>공지 {np.index + 1}번:</b> {np.text}
              </div>
            ))}
            {Object.entries(sttPatch.roster_overrides || {})
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="text-slate-700">
                  <b>당번 변경({k}):</b> {v}
                </div>
              ))}
            {Object.entries(sttPatch.sermon_overrides || {})
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="text-slate-700">
                  <b>말씀 변경({k}):</b> {v}
                </div>
              ))}
            {sttPatch.parent_letter_draft && (
              <div className="text-slate-700 line-clamp-2">
                <b>부모님 편지:</b> {sttPatch.parent_letter_draft}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 4. Layer 1: 52주 연간 마스터 DB + Layer 2 출석부 생일 연동 */}
      <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-black text-slate-900 flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5" /> 52주 연간 마스터 & 출석부 연동
          </span>
          <span className="text-[10px] font-mono font-bold text-slate-500">{annualCount}주 적재됨</span>
        </div>

        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,.tsv,.txt"
          onChange={(e) => { handleUploadAnnualCsv(e.target.files?.[0]); e.target.value = ''; }}
          className="hidden"
        />

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => downloadAnnualMasterCsvTemplate(selectedYear, annualMaster)}
            className="py-1.5 px-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> 52주 양식 받기
          </button>
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="py-1.5 px-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> 52주 CSV 적재
          </button>
        </div>

        <div className="px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-[10.5px] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-bold text-slate-800 truncate">
              출석부 {liveOps.monthNum}월 생일자 ({liveOps.monthBirthdays.length}명)
            </div>
            <div className="text-slate-500 truncate">
              {liveOps.birthdaysText || '출석부에 생일을 등록하면 자동 추출됩니다'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!liveOps.birthdaysText) return toast(`${liveOps.monthNum}월 등록 생일자가 없습니다.`);
              applyToStudio({ ...data, month: String(liveOps.monthNum), birthdays: liveOps.birthdaysText }, modular);
              toast(`${liveOps.monthNum}월 생일자 ${liveOps.monthBirthdays.length}명 주보 반영`);
            }}
            className="px-2 py-1 rounded-md bg-slate-900 text-white text-[10px] font-bold shrink-0 cursor-pointer"
          >
            생일 반영
          </button>
        </div>
      </section>

      {/* 5. 1-Click 주보 확정 발행 & 학부모 카톡 안내 패키지 & 스냅샷 아카이브 */}
      <section className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handlePublishWeekly}
            className="py-2 px-2.5 rounded-lg bg-slate-900 hover:bg-black text-white text-[11.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> 주보 확정 발행
          </button>
          <button
            type="button"
            onClick={async () => {
              const txt = buildParentSharePackage(data, modular);
              try {
                await navigator.clipboard.writeText(txt);
                toast('학부모 카톡 주간 안내문 + QR 링크 복사 완료');
              } catch (_) {
                toast('복사 권한이 필요합니다.');
              }
            }}
            className="py-2 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> 카톡 안내 복사
          </button>
        </div>

        {/* 주간 스냅샷 아카이브 토글 */}
        <button
          type="button"
          onClick={() => setShowArchive((v) => !v)}
          className="w-full py-1.5 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700 flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" /> 발행 주보 아카이브 ({sortedSnapshots.length}건)
          </span>
          {showArchive ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showArchive && (
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {sortedSnapshots.length === 0 ? (
              <div className="text-[10.5px] text-slate-400 text-center py-2">발행된 주보 스냅샷이 없습니다.</div>
            ) : (
              sortedSnapshots.map((snap) => (
                <div
                  key={snap.sunday_date}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-[10.5px]"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-bold text-slate-800">{snap.sunday_date}</div>
                    <div className="text-slate-500 truncate">{snap.merged_snapshot_json?.sermonTitle || '제목 없음'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (snap.merged_snapshot_json) {
                        applyToStudio(snap.merged_snapshot_json, snap.modular_config_json || modular);
                        setSelectedSunday(snap.sunday_date);
                        toast(`${snap.sunday_date} 발행본 복원 완료`);
                      }
                    }}
                    className="px-2 py-1 rounded bg-white border border-slate-300 text-[10px] font-bold text-slate-800 hover:bg-slate-100 shrink-0 cursor-pointer"
                  >
                    복원
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}