// src/pages/HaesungPlatform.js
// 해성유치부 통합 운영 플랫폼 v2 (하나바이블 공과·영상·자료실 · 교사공지 녹음 STT 요약 · 부모안내 · ISO QR · 교사·행사)
// - 여름성경학교/포스터/감사카드 제거 · 실무 핵심 5대 모듈 고밀도 압축
// - 다크/라이트/iOS Safari 다크모드 완벽 대응 · 줄 늘어남/가로 넘침 원천 차단 · 이모지 0개
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Menu,
  LayoutGrid,
  BookOpen,
  ClipboardList,
  Users,
  Calendar,
  Wand2,
  MessageSquare,
  Copy,
  CheckCircle2,
  Printer,
  Download,
  Upload,
  Plus,
  Trash2,
  ExternalLink,
  RefreshCw,
  Send,
  Loader2,
  X,
  Search,
  Mic,
  Square,
  Play,
  Video,
  FileText,
  Paperclip,
  Eye,
  Clock,
  Check,
  ChevronRight,
  Link2,
  ListChecks,
  Volume2
} from 'lucide-react';
import { RealScannableQr } from '../components/JuboModularEngine';

// =====================================================================
// 1. 공용 스토리지 키 & IndexedDB (학습자료 파일 영구 보관)
// =====================================================================
const ATT_KEY = 'haesung_kindergarten_attendance_v2';
const JUBO_KEY = 'haesung_jubo_studio_v1';
const HANA_PRESETS_KEY = 'haesung_hana6_presets_v1';
const GEMINI_KEY_STORAGE = 'haesung_jubo_gemini_key_v1';
const PLATFORM_KEY = 'haesung_ai_platform_v2';
const LEGACY_PLATFORM_KEY = 'haesung_ai_platform_v1';
const SYNC_EVENT = 'haesung:attendance-updated';

const ENV_GEMINI_KEY =
  (typeof process !== 'undefined' && process.env && (process.env.REACT_APP_GEMINI_API_KEY || process.env.REACT_APP_GOOGLE_API_KEY)) ||
  '';

const MATERIALS_DB = 'haesung_lesson_materials_db_v1';
const MATERIALS_STORE = 'files';

function openMaterialsDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IDB'));
    const req = indexedDB.open(MATERIALS_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(MATERIALS_STORE)) {
        req.result.createObjectStore(MATERIALS_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveMaterialBlob(id, dataUrl) {
  try {
    const db = await openMaterialsDb();
    await new Promise((res, rej) => {
      const tx = db.transaction(MATERIALS_STORE, 'readwrite');
      tx.objectStore(MATERIALS_STORE).put(dataUrl, id);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
  } catch (_) {}
}

async function loadMaterialBlob(id) {
  try {
    const db = await openMaterialsDb();
    return await new Promise((res) => {
      const tx = db.transaction(MATERIALS_STORE, 'readonly');
      const req = tx.objectStore(MATERIALS_STORE).get(id);
      req.onsuccess = () => res(req.result || '');
      req.onerror = () => res('');
    });
  } catch (_) {
    return '';
  }
}

async function deleteMaterialBlob(id) {
  try {
    const db = await openMaterialsDb();
    await new Promise((res) => {
      const tx = db.transaction(MATERIALS_STORE, 'readwrite');
      tx.objectStore(MATERIALS_STORE).delete(id);
      tx.oncomplete = res;
      tx.onerror = res;
    });
  } catch (_) {}
}

// =====================================================================
// 2. 유튜브 ID 파서 & 오디오 STT / AI 요약 엔진
// =====================================================================
function extractYoutubeId(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^[\w-]{11}$/.test(s)) return s;
  const patterns = [
    /(?:youtube\.com\/watch\?[^#]*v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
    /(?:youtube\.com\/live\/)([\w-]{11})/
  ];
  for (let i = 0; i < patterns.length; i++) {
    const m = s.match(patterns[i]);
    if (m && m[1]) return m[1];
  }
  return '';
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n}B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)}KB`;
  return `${(n / (1024 * 1024)).toFixed(1)}MB`;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// 무비용 로컬 한국어 STT 회의록 -> 교사 공지 구조화 요약 엔진
function summarizeTeacherTranscriptLocally(transcript, context) {
  const raw = String(transcript || '').trim();
  if (!raw) return '';
  const sentences = raw
    .split(/(?<=[.?!요다])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  const schedule = [];
  const tasks = [];
  const care = [];
  const general = [];

  sentences.forEach((line) => {
    if (/\d{1,2}시|\d{1,2}분|오전|오후|주일|토요일|금요일|월례회|기도회|리허설|모임|일정|날짜|\d{1,2}월|\d{1,2}일/.test(line)) {
      schedule.push(line);
    } else if (/준비|챙겨|가져|당번|기도|찬양|사회|헌금|청소|간식|자료|놀이북|영상|출력|인쇄|확인|담당/.test(line)) {
      tasks.push(line);
    } else if (/결석|심방|새친구|생일|아프|감기|기도제목|안부|연락|축하/.test(line)) {
      care.push(line);
    } else {
      general.push(line);
    }
  });

  const blocks = [`[해성유치부 교사 공지 요약]`, `기준일: ${context.dateStr}`];
  if (general.length > 0) {
    blocks.push('', '1. 핵심 전달사항', ...general.map((g) => `- ${g}`));
  }
  if (schedule.length > 0) {
    blocks.push('', '2. 일정 · 시간 안내', ...schedule.map((s) => `- ${s}`));
  }
  if (tasks.length > 0) {
    blocks.push('', '3. 준비물 · 당번 체크', ...tasks.map((t) => `- ${t}`));
  }
  if (care.length > 0) {
    blocks.push('', '4. 심방 · 생일 · 기도제목', ...care.map((c) => `- ${c}`));
  }
  if (general.length === 0 && schedule.length === 0 && tasks.length === 0 && care.length === 0) {
    blocks.push('', '1. 전달 내용', `- ${raw}`);
  }
  blocks.push('', '확인하신 선생님께서는 댓글로 체크 부탁드립니다.');
  return blocks.join('\n');
}

// Gemini 2.5 Flash 텍스트 정밀 요약 (STT 원문 -> 교사 공지)
async function summarizeTranscriptWithGemini(apiKey, transcript, context) {
  if (!apiKey) throw new Error('Gemini API 키가 없습니다. 로컬 요약으로 대체하거나 키를 등록해 주세요.');
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `당신은 한국 교회 유치부 운영 디렉터입니다. 아래 교사 녹음(STT) 원문을 카카오톡 교사 단톡방에 바로 올릴 수 있도록 군더더기 없이 간결하고 정확하게 구조화 요약하세요.
규칙:
- 이모지, 마크다운(**, ##) 절대 사용 금지
- 누락 없이 [핵심 공지 / 일정·시간 / 준비물·당번 / 심방·기도제목] 중 해당하는 항목만 번호 목록으로 정리
- 구어체·반복어를 자연스러운 서면 공지체로 정돈
- 기준 주일: ${context.dateStr}, 금주 설교: ${context.sermonTitle}

[녹음 원문]
${transcript}`
              }
            ]
          }
        ],
        generationConfig: { temperature: 0.3 }
      })
    }
  );
  if (!resp.ok) throw new Error('AI 요약 호출에 실패했습니다.');
  const json = await resp.json();
  const out = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!out.trim()) throw new Error('AI 응답이 비어 있습니다.');
  return out.trim();
}

// Gemini 2.5 Flash 오디오 파일/녹음본 직접 STT + 요약 (iOS Safari 완벽 백업)
async function transcribeAudioWithGemini(apiKey, audioBlob, context) {
  if (!apiKey) throw new Error('오디오 파일 자동 STT는 Gemini API 키가 필요합니다.');
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error('오디오 읽기 실패'));
    reader.readAsDataURL(audioBlob);
  });

  const mimeType = audioBlob.type && audioBlob.type.startsWith('audio/') ? audioBlob.type : 'audio/webm';
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { inlineData: { mimeType, data: base64 } },
              {
                text: `이 한국어 음성 녹음을 정확히 텍스트로 받아쓰기(STT)한 뒤, 해성유치부 교사 단톡방 공지용으로 구조화 요약해 주세요.
반드시 아래 JSON 형식으로만 답하세요(마크다운 금지, 이모지 금지):
{"transcript":"받아쓴 전체 원문","summary":"[해성유치부 교사 공지 요약]\\n기준일: ${context.dateStr}\\n..."}`
              }
            ]
          }
        ],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
      })
    }
  );
  if (!resp.ok) throw new Error('오디오 STT 요청 실패 (파일 크기 15MB 이하 권장)');
  const json = await resp.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = JSON.parse(rawText.replace(/```json|```/g, '').trim());
  return {
    transcript: String(parsed.transcript || '').trim(),
    summary: String(parsed.summary || '').trim()
  };
}

async function polishTextWithGemini(apiKey, rawText, toneGuide) {
  if (!apiKey) throw new Error('Gemini API 키가 등록되어 있지 않습니다.');
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `당신은 한국 교회 유치부 전문 디렉터입니다. 아래 글을 ${toneGuide} 톤으로 간결하고 정중하게 다듬어 주세요. 이모지와 마크다운(**)은 절대 사용하지 말고 순수 텍스트로 출력하세요.\n\n${rawText}`
              }
            ]
          }
        ],
        generationConfig: { temperature: 0.4 }
      })
    }
  );
  if (!resp.ok) throw new Error('AI 다듬기 호출 실패');
  const json = await resp.json();
  const out = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!out.trim()) throw new Error('응답이 비어 있습니다.');
  return out.trim();
}

// =====================================================================
// 3. 총회교육개발원 하나바이블 6과정 실제 유튜브 구조 반영 공과 시드
//    (공과시연영상 · 성경스토리 · 단원송 · 단원챈트 + 5단계 진행 구조)
// =====================================================================
const VIDEO_CATEGORY_OPTIONS = ['공과시연', '성경스토리', '단원송(찬양)', '단원 챈트', '교사 참고'];

const DEFAULT_CURRICULUM = [
  {
    id: 'hana_6_43',
    course: '6과정 2학기',
    unit: '12단원',
    lesson: '43과',
    date: '2026-12-13',
    title: '모두가 행복한 세상을 만들어요',
    bigIdea: '하나님은 도움이 필요한 이웃을 사랑으로 돌보시며, 우리도 사랑을 행동으로 보여주길 원하세요.',
    verse: '호세아 6장 1절',
    chant: '오라 우리가 여호와께로 돌아가자 (호세아 6장 1절)',
    song: '샬롬을 보여줄래요',
    materials: '43과 교회용 놀이북, 43과 교사용 도움자료, 풀(양면테이프), 찍찍이(까슬이·보슬이)',
    status: '진행중',
    keyPoints: [
      '그림 속 외롭고 아프고 약한 이웃을 함께 찾으며 하나님의 돌보심을 이해한다.',
      '도움 카드(응원해, 같이 놀자, 기도할게, 함께 나눌게)를 사랑손 바구니에 담아본다.',
      '이웃을 돕는 작은 실천이 곧 하나님을 사랑하는 일임을 고백하고 기도한다.'
    ],
    steps: {
      intro: '말씀안경 착! 생각 쑥쑥 — 그림 속 도움이 필요한 이웃을 살펴보고 하나님의 마음을 나눠요.',
      activity: '사랑손 바구니 도안을 선 따라 접고 손잡이를 붙여 도움 카드를 넣어요.',
      apply: '바구니에서 도움 카드를 뽑아 외로운 친구·아픈 이웃을 도울 방법을 이야기해요.',
      prayer: '하나님 아버지, 주변에 도움이 필요한 이웃을 잘 살피고 사랑으로 돌보는 어린이가 되게 해주세요. 아멘.'
    },
    videos: [
      { id: 'v_43_demo', category: '공과시연', title: '12단원 43과 유치부 공과시연영상', url: 'https://www.youtube.com/watch?v=TdAD-SOzrkA' },
      { id: 'v_43_story', category: '성경스토리', title: '12단원 43과 영유아유치부 성경스토리', url: 'https://www.youtube.com/watch?v=WaY_E8yCxAY' },
      { id: 'v_12_song', category: '단원송(찬양)', title: '12단원송 - 샬롬을 보여줄래요', url: 'https://www.youtube.com/watch?v=GY3Lw_y24i4' },
      { id: 'v_12_chant', category: '단원 챈트', title: '12단원 챈트 [호세아 6장 1절]', url: 'https://www.youtube.com/watch?v=kvt_IYQ8oXE' }
    ],
    attachments: [],
    externalLinks: [{ id: 'ext_1', label: '총회교육.com 공과 자료실', url: 'http://총회교육.com' }]
  },
  {
    id: 'hana_6_42',
    course: '6과정 2학기',
    unit: '12단원',
    lesson: '42과',
    date: '2026-12-06',
    title: '하나님의 샬롬을 전해요',
    bigIdea: '예수님 안에서 참된 평화(샬롬)를 누리고 가정과 친구에게 전해요.',
    verse: '예레미야 29장 11절',
    chant: '오라 우리가 여호와께로 돌아가자 (호세아 6장 1절)',
    song: '샬롬을 보여줄래요',
    materials: '42과 교회용 놀이북, 교사용 도움자료, 색연필, 풀',
    status: '완료',
    keyPoints: [
      '하나님이 주시는 참된 평안(샬롬)이 무엇인지 성경 스토리로 이해한다.',
      '가정과 유치부 친구들에게 평화의 인사를 나누는 연습을 한다.',
      '주중 가정 연계 활동을 통해 가족과 함께 감사 기도를 드린다.'
    ],
    steps: {
      intro: '마음이 불안하거나 속상했던 경험을 나누고 평안을 주시는 하나님을 소개해요.',
      activity: '42과 놀이북 스티커와 만들기 활동을 진행하며 핵심 문장을 반복해요.',
      apply: '옆 친구 손을 잡고 "예수님의 평안(샬롬)을 전해줄게"라고 인사해요.',
      prayer: '평화의 왕 예수님, 우리 마음과 가정에 참된 샬롬을 가득 채워주세요. 아멘.'
    },
    videos: [
      { id: 'v_42_story', category: '성경스토리', title: '12단원 42과 영유아유치부 성경스토리', url: 'https://www.youtube.com/watch?v=eeCVgd0lFhM' },
      { id: 'v_12_song2', category: '단원송(찬양)', title: '12단원송 - 샬롬을 보여줄래요', url: 'https://www.youtube.com/watch?v=GY3Lw_y24i4' },
      { id: 'v_12_chant2', category: '단원 챈트', title: '12단원 챈트 [호세아 6장 1절]', url: 'https://www.youtube.com/watch?v=kvt_IYQ8oXE' }
    ],
    attachments: [],
    externalLinks: []
  },
  {
    id: 'hana_6_44',
    course: '6과정 2학기',
    unit: '12단원',
    lesson: '44과',
    date: '2026-12-20',
    title: '하나님께로 돌아가요 (12단원 마무리)',
    bigIdea: '언제나 우리를 기다리시는 하나님께 기쁨으로 나아가 예배해요.',
    verse: '호세아 6장 1절',
    chant: '오라 우리가 여호와께로 돌아가자 (호세아 6장 1절)',
    song: '샬롬을 보여줄래요',
    materials: '44과 교회용 놀이북, 성탄 발표회 큐시트, 달란트 스티커',
    status: '예정',
    keyPoints: [
      '12단원 전체 핵심 말씀과 호세아 6장 1절 챈트를 함께 복습한다.',
      '성경 스토리 영상을 시청하며 하나님께 돌아가는 기쁨을 배운다.',
      '가정에서 한 주간 실천할 감사와 사랑의 약속을 정한다.'
    ],
    steps: {
      intro: '12단원 챈트와 단원송을 함께 부르며 지난 시간 배운 말씀을 떠올려요.',
      activity: '44과 놀이북 활동으로 단원 핵심 내용을 정리해요.',
      apply: '이번 주 가족과 함께 실천할 사랑의 미션 1가지를 정해요.',
      prayer: '언제나 우리를 사랑하시는 하나님, 매일 말씀 따라 살아가는 어린이가 되게 해주세요. 아멘.'
    },
    videos: [
      { id: 'v_44_story', category: '성경스토리', title: '12단원 44과 영유아유치부 성경스토리', url: 'https://www.youtube.com/watch?v=BxhN-MB-3tI' },
      { id: 'v_12_chant3', category: '단원 챈트', title: '12단원 챈트 [호세아 6장 1절]', url: 'https://www.youtube.com/watch?v=kvt_IYQ8oXE' }
    ],
    attachments: [],
    externalLinks: []
  }
];

const DEFAULT_EVENTS = [
  {
    id: 'ev_1',
    title: '2026 해성유치부 성탄 감사 발표회',
    category: '절기행사',
    date: '2026-12-20',
    time: '오후 2시 00분',
    location: '해성교회 본당 (3층)',
    budget: 350000,
    spent: 180000,
    status: '준비중',
    description: '아기 예수님 탄생을 축하하며 유치부 어린이들이 준비한 찬양과 율동 발표회입니다.',
    checklist: [
      { id: 'c1', text: '발표회 찬양·율동 음원 및 MR 최종 점검', done: true },
      { id: 'c2', text: '어린이 의상 사이즈 확인 및 소품 준비', done: true },
      { id: 'c3', text: '성탄 선물 및 간식 30세트 발주', done: false },
      { id: 'c4', text: '부모님 초청 안내문 발송', done: false }
    ]
  },
  {
    id: 'ev_2',
    title: '유치부 주일학교 수료예배 & 진급식',
    category: '정기행사',
    date: '2026-12-27',
    time: '오전 10시 50분',
    location: '2층 유치부실',
    budget: 200000,
    spent: 0,
    status: '기획중',
    description: '한 해 동안 믿음 안에서 자란 유치부 어린이들을 축복하고 유년부 진급을 축하합니다.',
    checklist: [
      { id: 'c1', text: '수료증 및 개근상 명단 확정 (출석부 연동)', done: false },
      { id: 'c2', text: '연간 활동 하이라이트 영상 편집', done: false }
    ]
  },
  {
    id: 'ev_3',
    title: '상반기 유치부 달란트 시장',
    category: '특별활동',
    date: '2027-05-30',
    time: '오전 11시 45분 (2부)',
    location: '2층 유치부실',
    budget: 450000,
    spent: 0,
    status: '기획중',
    description: '주일 출석과 말씀 암송으로 모은 달란트로 장을 보고 나눔을 실천하는 축제입니다.',
    checklist: [
      { id: 'c1', text: '출석부 달란트 잔액 정산 및 쿠폰 준비', done: false },
      { id: 'c2', text: '문구·완구·먹거리 부스 물품 구매', done: false }
    ]
  }
];

const DEFAULT_QRS = [
  { id: 'qr1', label: '12단원송 - 샬롬을 보여줄래요', url: 'https://www.youtube.com/watch?v=GY3Lw_y24i4', note: '찬양·율동' },
  { id: 'qr2', label: '12단원 챈트 (호세아 6:1)', url: 'https://www.youtube.com/watch?v=kvt_IYQ8oXE', note: '말씀 암송' },
  { id: 'qr3', label: '43과 성경스토리 영상', url: 'https://www.youtube.com/watch?v=WaY_E8yCxAY', note: '가정 복습' }
];

function loadJsonSafe(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function loadPlatformState() {
  const saved = loadJsonSafe(PLATFORM_KEY, null) || loadJsonSafe(LEGACY_PLATFORM_KEY, null);
  const rawCur = Array.isArray(saved?.curriculum) && saved.curriculum.length ? saved.curriculum : DEFAULT_CURRICULUM;
  const normalizedCur = rawCur.map((c) => ({
    course: '6과정 2학기',
    bigIdea: '',
    keyPoints: [],
    steps: { intro: '', activity: '', apply: '', prayer: '' },
    videos: [],
    attachments: [],
    externalLinks: [],
    ...c,
    steps: { intro: '', activity: '', apply: '', prayer: '', ...(c.steps || {}) },
    keyPoints: Array.isArray(c.keyPoints) ? c.keyPoints : [],
    videos: Array.isArray(c.videos) ? c.videos : [],
    attachments: Array.isArray(c.attachments) ? c.attachments : [],
    externalLinks: Array.isArray(c.externalLinks) ? c.externalLinks : []
  }));
  const rawEvents = (Array.isArray(saved?.events) && saved.events.length ? saved.events : DEFAULT_EVENTS).filter(
    (e) => e.category !== 'VBS' && !String(e.title || '').includes('여름성경학교')
  );
  return {
    curriculum: normalizedCur,
    events: rawEvents.length ? rawEvents : DEFAULT_EVENTS,
    qrs: Array.isArray(saved?.qrs) && saved.qrs.length ? saved.qrs : DEFAULT_QRS,
    sttHistory: Array.isArray(saved?.sttHistory) ? saved.sttHistory : []
  };
}

function calcDDay(isoDate) {
  if (!isoDate) return '';
  const target = new Date(`${isoDate}T00:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((target - today) / 86400000);
  if (diff === 0) return 'D-DAY';
  return diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
}

function parseBirthdayMD(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const m = s.match(/^\d{4}[.\-/](\d{1,2})[.\-/](\d{1,2})$/) || s.match(/^(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?$/);
  if (!m) return null;
  const mo = Number(m[1]);
  const dy = Number(m[2]);
  return mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31 ? { month: mo, day: dy } : null;
}

function downloadSvgElementAsPng(svgEl, filename, pixelSize = 1024) {
  if (!svgEl) return;
  const svgStr = new XMLSerializer().serializeToString(svgEl);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = pixelSize;
    canvas.height = pixelSize;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pixelSize, pixelSize);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, pixelSize, pixelSize);
    URL.revokeObjectURL(url);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = filename;
    a.click();
  };
  img.src = url;
}

// =====================================================================
// 4. 메인 플랫폼 컴포넌트: HaesungPlatform (5대 핵심 모듈 고밀도 UI)
// =====================================================================
const PLATFORM_TABS = [
  { id: 'overview', label: '통합 허브', shortLabel: '허브', icon: LayoutGrid },
  { id: 'curriculum', label: '하나바이블 공과', shortLabel: '공과', icon: BookOpen },
  { id: 'comms', label: '교사STT·부모안내·QR', shortLabel: '공지·QR', icon: MessageSquare },
  { id: 'teachers', label: '교사 사역', shortLabel: '교사', icon: Users },
  { id: 'events', label: '연간 행사', shortLabel: '행사', icon: Calendar }
];

export default function HaesungPlatform({
  initialModule = 'overview',
  isDarkMode,
  setActiveScreen,
  onBack,
  setIsSidebarOpen
}) {
  // iOS Safari / OS 시스템 다크모드 자동 감지 + props 동기화
  const [sysDark, setSysDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSysDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark = typeof isDarkMode === 'boolean' ? isDarkMode : sysDark;

  const normalizeTab = (mod) => {
    if (PLATFORM_TABS.some((t) => t.id === mod)) return mod;
    return 'overview';
  };

  const [activeTab, setActiveTab] = useState(() => normalizeTab(initialModule));
  useEffect(() => {
    if (initialModule) setActiveTab(normalizeTab(initialModule));
  }, [initialModule]);

  const [attData, setAttData] = useState(() => loadJsonSafe(ATT_KEY, null));
  const [juboData, setJuboData] = useState(() => loadJsonSafe(JUBO_KEY, null));
  const [platform, setPlatform] = useState(loadPlatformState);
  const [geminiApiKey] = useState(() => localStorage.getItem(GEMINI_KEY_STORAGE) || ENV_GEMINI_KEY || '');

  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);
  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2500);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(PLATFORM_KEY, JSON.stringify(platform));
    } catch (_) {}
  }, [platform]);

  const refreshLinkedStores = useCallback(() => {
    setAttData(loadJsonSafe(ATT_KEY, null));
    setJuboData(loadJsonSafe(JUBO_KEY, null));
  }, []);

  useEffect(() => {
    window.addEventListener(SYNC_EVENT, refreshLinkedStores);
    window.addEventListener('storage', refreshLinkedStores);
    return () => {
      window.removeEventListener(SYNC_EVENT, refreshLinkedStores);
      window.removeEventListener('storage', refreshLinkedStores);
    };
  }, [refreshLinkedStores]);

  const goScreen = (screenId) => {
    if (typeof setActiveScreen === 'function') setActiveScreen(screenId);
    else window.dispatchEvent(new CustomEvent('app:navigate', { detail: { screen: screenId } }));
  };

  const handleGoBack = () => {
    if (typeof onBack === 'function') return onBack();
    goScreen('home');
  };

  const handleOpenSidebar = () => {
    if (typeof setIsSidebarOpen === 'function') return setIsSidebarOpen(true);
    window.dispatchEvent(new CustomEvent('app:open-sidebar'));
  };

  // ===================================================================
  // 실시간 집계 요약 (출석부 · 주보 · 행사 통합)
  // ===================================================================
  const liveSummary = useMemo(() => {
    const students = attData?.students || [];
    const teachers = attData?.teachers || [];
    const curMonth = Number(juboData?.month) || new Date().getMonth() + 1;

    const monthBirthdays = students
      .map((s) => {
        const p = parseBirthdayMD(s.birthday);
        return p && p.month === curMonth ? { ...s, ...p } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.day - b.day);

    const allDates = Object.keys(attData?.weeklyRecords || {}).sort();
    const last3 = allDates.slice(-3);
    const careStudents =
      last3.length >= 3
        ? students.filter((s) => !s.isGuest && last3.every((iso) => attData?.studentAtt?.[s.id]?.[iso] === 'A'))
        : [];

    const teacherRows = teachers.map((t) => {
      const m = attData?.teacherAtt?.[t.id] || {};
      const vals = Object.values(m);
      const p = vals.filter((v) => v === 'P').length;
      const a = vals.filter((v) => v === 'A').length;
      return { ...t, present: p, absent: a, rate: p + a > 0 ? Math.round((p / (p + a)) * 100) : 0 };
    });

    const todayIso = new Date().toISOString().slice(0, 10);
    const upcomingEvent =
      [...platform.events].filter((e) => e.date >= todayIso).sort((a, b) => a.date.localeCompare(b.date))[0] ||
      platform.events[0];

    return {
      studentCount: students.length,
      teacherCount: teachers.length,
      curMonth,
      monthBirthdays,
      careStudents,
      teacherRows,
      upcomingEvent,
      sermonTitle: juboData?.sermonTitle || '모두가 행복한 세상을 만들어요',
      sermonVerse: juboData?.sermonVerse || '호세아 6장 1절',
      chantVerse: juboData?.verseRef || juboData?.chantVerse || '호세아 6장 1절',
      dateStr: juboData?.dateStr || '2026.12.13.',
      prayerPerson: juboData?.prayerPerson || '담당 교사',
      offeringKid: juboData?.offeringKid || '헌금 어린이',
      praiseLeader: juboData?.praiseLeader || '찬양 선생님',
      worshipPresider: juboData?.worshipPresider || '사회 선생님'
    };
  }, [attData, juboData, platform.events]);

  // ===================================================================
  // TAB 2: 하나바이블 공과 · 유튜브 플레이어 · 학습자료실 상태
  // ===================================================================
  const [selectedLessonId, setSelectedLessonId] = useState(platform.curriculum[0]?.id || '');
  const [lessonSearch, setLessonSearch] = useState('');
  const [showAddLessonModal, setShowAddLessonModal] = useState(false);
  const [newLessonForm, setNewLessonForm] = useState({
    course: '6과정 2학기',
    unit: '12단원',
    lesson: '',
    date: '2026-12-27',
    title: '',
    bigIdea: '',
    verse: '',
    chant: '',
    song: '',
    materials: '',
    videoUrl: ''
  });

  const activeLesson = useMemo(
    () => platform.curriculum.find((c) => c.id === selectedLessonId) || platform.curriculum[0] || null,
    [platform.curriculum, selectedLessonId]
  );

  const [activeVideoId, setActiveVideoId] = useState('');
  useEffect(() => {
    if (activeLesson?.videos?.length) {
      setActiveVideoId(activeLesson.videos[0].id);
    } else {
      setActiveVideoId('');
    }
  }, [activeLesson?.id]);

  const activeVideo = useMemo(() => {
    if (!activeLesson?.videos?.length) return null;
    return activeLesson.videos.find((v) => v.id === activeVideoId) || activeLesson.videos[0];
  }, [activeLesson, activeVideoId]);

  const [newVideoForm, setNewVideoForm] = useState({ category: '공과시연', title: '', url: '' });
  const [newKeyPoint, setNewKeyPoint] = useState('');
  const [newExtLink, setNewExtLink] = useState({ label: '', url: '' });
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const materialInputRef = useRef(null);

  const updateLesson = useCallback((id, patch) => {
    setPlatform((prev) => ({
      ...prev,
      curriculum: prev.curriculum.map((c) => (c.id === id ? { ...c, ...patch } : c))
    }));
  }, []);

  const filteredCurriculum = useMemo(() => {
    const q = lessonSearch.trim().toLowerCase();
    if (!q) return platform.curriculum;
    return platform.curriculum.filter((c) =>
      [c.course, c.unit, c.lesson, c.title, c.verse, c.bigIdea].some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [platform.curriculum, lessonSearch]);

  const handleCreateLesson = (e) => {
    e.preventDefault();
    if (!newLessonForm.title.trim()) return showToast('공과 제목을 입력해 주세요.');
    const vid = extractYoutubeId(newLessonForm.videoUrl);
    const item = {
      id: `hana_${Date.now()}`,
      course: newLessonForm.course.trim() || '6과정',
      unit: newLessonForm.unit.trim() || '단원',
      lesson: newLessonForm.lesson.trim() || '신규과',
      date: newLessonForm.date,
      title: newLessonForm.title.trim(),
      bigIdea: newLessonForm.bigIdea.trim(),
      verse: newLessonForm.verse.trim(),
      chant: newLessonForm.chant.trim(),
      song: newLessonForm.song.trim(),
      materials: newLessonForm.materials.trim(),
      status: '예정',
      keyPoints: newLessonForm.bigIdea.trim() ? [newLessonForm.bigIdea.trim()] : [],
      steps: { intro: '', activity: '', apply: '', prayer: '' },
      videos: vid
        ? [{ id: `v_${Date.now()}`, category: '공과시연', title: `${newLessonForm.lesson || ''} 공과 영상`.trim(), url: `https://www.youtube.com/watch?v=${vid}` }]
        : [],
      attachments: [],
      externalLinks: []
    };
    setPlatform((p) => ({ ...p, curriculum: [item, ...p.curriculum] }));
    setSelectedLessonId(item.id);
    setShowAddLessonModal(false);
    setNewLessonForm({
      course: newLessonForm.course,
      unit: newLessonForm.unit,
      lesson: '',
      date: newLessonForm.date,
      title: '',
      bigIdea: '',
      verse: '',
      chant: '',
      song: '',
      materials: '',
      videoUrl: ''
    });
    showToast(`[${item.title}] 공과가 추가되었습니다.`);
  };

  const handleAddLessonVideo = (e) => {
    e.preventDefault();
    if (!activeLesson) return;
    const ytId = extractYoutubeId(newVideoForm.url);
    if (!ytId) return showToast('올바른 유튜브 주소(URL) 또는 영상 ID를 입력해 주세요.');
    const vObj = {
      id: `v_${Date.now()}`,
      category: newVideoForm.category,
      title: newVideoForm.title.trim() || `${activeLesson.lesson} ${newVideoForm.category}`,
      url: `https://www.youtube.com/watch?v=${ytId}`
    };
    updateLesson(activeLesson.id, { videos: [...activeLesson.videos, vObj] });
    setActiveVideoId(vObj.id);
    setNewVideoForm({ category: newVideoForm.category, title: '', url: '' });
    showToast('유튜브 영상이 공과 플레이리스트에 추가되었습니다.');
  };

  const handleUploadLessonFiles = async (fileList) => {
    if (!activeLesson || !fileList?.length) return;
    const added = [];
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      if (f.size > 15 * 1024 * 1024) {
        showToast(`[${f.name}] 15MB 이하 파일만 첨부할 수 있습니다.`);
        continue;
      }
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve('');
        reader.readAsDataURL(f);
      });
      if (!dataUrl) continue;
      const attId = `mat_${Date.now()}_${i}`;
      await saveMaterialBlob(attId, dataUrl);
      added.push({
        id: attId,
        name: f.name,
        mime: f.type || 'application/octet-stream',
        size: f.size,
        uploadedAt: new Date().toISOString().slice(0, 10)
      });
    }
    if (added.length) {
      updateLesson(activeLesson.id, { attachments: [...added, ...activeLesson.attachments] });
      showToast(`학습자료 ${added.length}건 저장 완료`);
    }
  };

  const handleOpenOrDownloadAttachment = async (att, mode = 'download') => {
    const dataUrl = await loadMaterialBlob(att.id);
    if (!dataUrl) return showToast('저장된 파일을 찾을 수 없습니다.');
    if (mode === 'preview' && (att.mime.startsWith('image/') || att.mime === 'application/pdf')) {
      setPreviewAttachment({ ...att, dataUrl });
      return;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = att.name;
    a.click();
  };

  const handleDeleteAttachment = async (attId) => {
    if (!activeLesson) return;
    await deleteMaterialBlob(attId);
    updateLesson(activeLesson.id, { attachments: activeLesson.attachments.filter((a) => a.id !== attId) });
    showToast('자료가 삭제되었습니다.');
  };

  const handlePushLessonToJubo = (lesson) => {
    try {
      const curJubo = loadJsonSafe(JUBO_KEY, {}) || {};
      const songVid = lesson.videos.find((v) => v.category.includes('찬양'));
      const chantVid = lesson.videos.find((v) => v.category.includes('챈트'));
      const nextDate = lesson.date ? `${lesson.date.replace(/-/g, '.')}.` : curJubo.dateStr;
      const nextMonth = lesson.date ? String(Number(lesson.date.slice(5, 7))) : curJubo.month;
      const updated = {
        ...curJubo,
        dateStr: nextDate,
        month: nextMonth,
        sermonTitle: lesson.title,
        sermonVerse: lesson.verse,
        chantVerse: lesson.chant,
        verseText: lesson.chant,
        themeSongTitle: lesson.song ? `주제곡: ${lesson.song}` : curJubo.themeSongTitle,
        songQrUrl: songVid?.url || curJubo.songQrUrl,
        verseQrUrl: chantVid?.url || curJubo.verseQrUrl
      };
      localStorage.setItem(JUBO_KEY, JSON.stringify(updated));

      const presets = loadJsonSafe(HANA_PRESETS_KEY, []) || [];
      if (!presets.some((x) => x.sermonTitle === lesson.title)) {
        presets.unshift({
          id: `hp_${Date.now()}`,
          unitNo: lesson.unit,
          lessonNo: lesson.lesson,
          sermonTitle: lesson.title,
          sermonVerse: lesson.verse,
          chantVerse: lesson.chant,
          themeSongTitle: lesson.song
        });
        localStorage.setItem(HANA_PRESETS_KEY, JSON.stringify(presets));
      }
      refreshLinkedStores();
      showToast(`[${lesson.lesson}] 설교·암송·영상 QR 주보 전송 완료`);
    } catch (_) {
      showToast('주보 연동 중 오류가 발생했습니다.');
    }
  };

  // ===================================================================
  // TAB 3: 교사 공지 (녹음 STT -> 자동 요약) · 부모안내 · ISO QR 허브
  // ===================================================================
  const [commTab, setCommTab] = useState('teacherStt'); // 'teacherStt' | 'parent' | 'qr'
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [sttTranscript, setSttTranscript] = useState('');
  const [sttInterim, setSttInterim] = useState('');
  const [teacherNoticeText, setTeacherNoticeText] = useState('');
  const [recordedAudioUrl, setRecordedAudioUrl] = useState('');
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const audioUploadRef = useRef(null);
  const finalTranscriptRef = useRef('');

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }, []);

  const stopRecordingSession = useCallback(() => {
    setIsRecording(false);
    setSttInterim('');
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch (_) {}
    recognitionRef.current = null;

    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    return () => {
      stopRecordingSession();
    };
  }, [stopRecordingSession]);

  const startRecordingSession = async () => {
    if (isRecording) {
      stopRecordingSession();
      return;
    }

    finalTranscriptRef.current = sttTranscript ? `${sttTranscript.trim()} ` : '';
    setSttInterim('');
    setRecordSeconds(0);
    setIsRecording(true);

    recordTimerRef.current = setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);

    // 1) 실시간 Web Speech API STT 시작 (Chrome/Edge/Android/Safari 지원 시)
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      try {
        const rec = new SR();
        rec.lang = 'ko-KR';
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const txt = event.results[i][0]?.transcript || '';
            if (event.results[i].isFinal) {
              finalTranscriptRef.current += `${txt.trim()} `;
            } else {
              interim += txt;
            }
          }
          setSttTranscript(finalTranscriptRef.current.trim());
          setSttInterim(interim.trim());
        };
        rec.onerror = () => {};
        rec.start();
        recognitionRef.current = rec;
      } catch (_) {}
    }

    // 2) 백업 오디오 동시 녹음 (다시 듣기 + iOS/오디오 AI STT 폴백)
    try {
      if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        audioChunksRef.current = [];
        mr.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        mr.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: mr.mimeType || 'audio/webm' });
          setRecordedBlob(blob);
          setRecordedAudioUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
          stream.getTracks().forEach((t) => t.stop());
        };
        mr.start();
        mediaRecorderRef.current = mr;
      }
    } catch (_) {
      if (!SR) {
        stopRecordingSession();
        showToast('마이크 권한을 허용하거나 [음성파일 업로드]를 이용해 주세요.');
      }
    }
  };

  const handleSummarizeStt = async (useAi = false) => {
    const cleanText = sttTranscript.trim();
    if (!cleanText && !recordedBlob) return showToast('먼저 녹음하거나 STT 원문을 입력해 주세요.');

    setIsSummarizing(true);
    try {
      let finalTranscript = cleanText;
      let summary = '';

      if (!cleanText && recordedBlob) {
        // 원문 없이 오디오만 녹음된 경우(iOS Safari 등) -> Gemini 오디오 직접 STT + 요약
        const res = await transcribeAudioWithGemini(geminiApiKey, recordedBlob, liveSummary);
        finalTranscript = res.transcript;
        summary = res.summary || summarizeTeacherTranscriptLocally(res.transcript, liveSummary);
        setSttTranscript(finalTranscript);
      } else if (useAi && geminiApiKey) {
        summary = await summarizeTranscriptWithGemini(geminiApiKey, cleanText, liveSummary);
      } else {
        summary = summarizeTeacherTranscriptLocally(cleanText, liveSummary);
      }

      setTeacherNoticeText(summary);
      setPlatform((p) => ({
        ...p,
        sttHistory: [
          {
            id: `stt_${Date.now()}`,
            createdAt: new Date().toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
            transcript: finalTranscript,
            summary
          },
          ...(p.sttHistory || []).slice(0, 9)
        ]
      }));
      showToast(useAi && geminiApiKey ? 'AI 교사 공지 구조화 요약 완료' : '녹음 내용 교사 공지 요약 완료');
    } catch (err) {
      if (cleanText) {
        const localSum = summarizeTeacherTranscriptLocally(cleanText, liveSummary);
        setTeacherNoticeText(localSum);
        showToast('로컬 엔진으로 교사 공지를 요약했습니다.');
      } else {
        showToast(err.message);
      }
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleUploadAudioForStt = async (file) => {
    if (!file) return;
    setRecordedBlob(file);
    setRecordedAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    if (!geminiApiKey) {
      showToast('음성 파일이 로드되었습니다. 자동 STT는 Gemini API 키 등록 후 실행됩니다.');
      return;
    }
    setIsSummarizing(true);
    try {
      const res = await transcribeAudioWithGemini(geminiApiKey, file, liveSummary);
      setSttTranscript(res.transcript);
      setTeacherNoticeText(res.summary || summarizeTeacherTranscriptLocally(res.transcript, liveSummary));
      setPlatform((p) => ({
        ...p,
        sttHistory: [
          {
            id: `stt_${Date.now()}`,
            createdAt: new Date().toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
            transcript: res.transcript,
            summary: res.summary
          },
          ...(p.sttHistory || []).slice(0, 9)
        ]
      }));
      showToast('음성 파일 STT 변환 및 교사 공지 요약 완료');
    } catch (err) {
      showToast(err.message);
    } finally {
      setIsSummarizing(false);
    }
  };

  const insertAutoTeacherTemplate = () => {
    const careNames =
      liveSummary.careStudents.length > 0
        ? liveSummary.careStudents.map((s) => `${s.name}(${s.className})`).join(', ')
        : '없음';
    const bdayNames =
      liveSummary.monthBirthdays.length > 0
        ? liveSummary.monthBirthdays.map((b) => `${b.name}(${b.month}/${b.day})`).join(', ')
        : '확인 필요';
    const text = `[해성유치부 주일 교사 공지]
기준일: ${liveSummary.dateStr}

1. 예배 · 당번 안내
- 교사 기도회: 오전 10시 20분 (유치부실)
- 사회: ${liveSummary.worshipPresider} / 찬양: ${liveSummary.praiseLeader}
- 기도: ${liveSummary.prayerPerson} / 헌금: ${liveSummary.offeringKid}

2. 금주 하나바이블 공과
- 제목: ${activeLesson?.title || liveSummary.sermonTitle} (${activeLesson?.verse || liveSummary.sermonVerse})
- 준비물: ${activeLesson?.materials || '공과책 및 기본 준비물'}

3. 심방 · 생일 체크
- 3주 연속 결석 심방: ${careNames}
- ${liveSummary.curMonth}월 생일 어린이: ${bdayNames}`;
    setTeacherNoticeText(text);
    showToast('주보·출석부 연동 교사 공지 초안 생성');
  };

  // 부모안내문 생성
  const [parentPreset, setParentPreset] = useState('weekly');
  const [parentExtraNote, setParentExtraNote] = useState('');
  const [parentNoticeText, setParentNoticeText] = useState('');
  const [isPolishingParent, setIsPolishingParent] = useState(false);

  useEffect(() => {
    const bdayNames =
      liveSummary.monthBirthdays.length > 0
        ? liveSummary.monthBirthdays.map((b) => `${b.name}(${b.month}/${b.day})`).join(', ')
        : juboData?.birthdays || '이달 생일자 확인';
    const ev = liveSummary.upcomingEvent;
    let out = '';
    if (parentPreset === 'birthday') {
      out = `[해성교회 유치부 ${liveSummary.curMonth}월 생일 축하 안내]\n\n사랑하는 학부모님, 평안하신지요.\n하나님의 귀한 선물로 태어난 ${liveSummary.curMonth}월 생일 어린이들을 진심으로 축복합니다.\n\n- 이달의 생일 어린이: ${bdayNames}\n- 축하 순서: 주일 2부 순서 (오전 11시 45분)\n\n가정에서도 아이를 꼭 안아주시며 축복 기도해 주세요.`;
    } else if (parentPreset === 'welcome') {
      out = `[해성교회 유치부 새친구 환영 안내]\n\n안녕하세요 학부모님. 오늘 해성교회 유치부 예배에 함께해 주셔서 진심으로 환영합니다.\n\n- 예배 시간: 주일 오전 10시 50분 (2층 유치부실)\n- 금주 말씀: ${liveSummary.sermonTitle} (${liveSummary.sermonVerse})\n\n아이가 즐겁고 안전하게 예배에 적응할 수 있도록 선생님들이 정성껏 섬기겠습니다.`;
    } else if (parentPreset === 'care') {
      out = `[해성교회 유치부 안부 인사]\n\n학부모님 안녕하세요. 이번 주일 예배에서 아이 얼굴을 보지 못해 많이 보고 싶었습니다.\n환절기에 아이와 가족 모두 건강하고 평안하시길 기도합니다.\n다음 주일 건강한 모습으로 다시 만나길 기다리겠습니다.`;
    } else {
      out = `[해성교회 유치부 주간 가정통신문]\n날짜: ${liveSummary.dateStr}\n\n안녕하세요 학부모님. 이번 주일 유치부 예배와 가정 연계 안내드립니다.\n\n1. 이번 주 말씀\n- 제목: ${liveSummary.sermonTitle}\n- 본문: ${liveSummary.sermonVerse}\n- 암송: ${liveSummary.chantVerse}\n\n2. 주요 소식\n- 예배 시간: 주일 오전 10시 50분 (2층 유치부실)\n- ${liveSummary.curMonth}월 생일자: ${bdayNames}${ev ? `\n- 예정 행사: ${ev.title} (${ev.date}, ${calcDDay(ev.date)})` : ''}\n\n3. 가정 연계\n주보 QR코드로 이달의 찬양과 챈트를 들려주시고 잠들기 전 함께 기도해 주세요.`;
    }
    if (parentExtraNote.trim()) out += `\n\n[추가 안내]\n${parentExtraNote.trim()}`;
    setParentNoticeText(out);
  }, [parentPreset, parentExtraNote, liveSummary, juboData]);

  // 독립 ISO QR 허브
  const [newQr, setNewQr] = useState({ label: '', url: '', note: '' });
  const qrSvgRefs = useRef({});
  const handleAddQr = (e) => {
    e.preventDefault();
    if (!newQr.label.trim() || !newQr.url.trim()) return showToast('QR 이름과 URL을 입력해 주세요.');
    setPlatform((p) => ({ ...p, qrs: [{ id: `qr_${Date.now()}`, ...newQr }, ...p.qrs] }));
    setNewQr({ label: '', url: '', note: '' });
    showToast('스캔 가능한 ISO QR 코드 생성 완료');
  };

  // ===================================================================
  // TAB 4: 교사 사역 관리 (출석부 양방향 동기화)
  // ===================================================================
  const [newTeacher, setNewTeacher] = useState({ name: '', role: '믿음반', phone: '', memo: '' });
  const updateAttTeacher = (id, patch) => {
    const cur = loadJsonSafe(ATT_KEY, null);
    if (!cur || !Array.isArray(cur.teachers)) return showToast('유치부 출석부를 먼저 한 번 열어주세요.');
    cur.teachers = cur.teachers.map((t) => (t.id === id ? { ...t, ...patch } : t));
    localStorage.setItem(ATT_KEY, JSON.stringify(cur));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
    refreshLinkedStores();
    showToast('교사 정보 동기화 완료');
  };

  const addAttTeacher = (e) => {
    e.preventDefault();
    if (!newTeacher.name.trim()) return showToast('선생님 성함을 입력해 주세요.');
    const cur = loadJsonSafe(ATT_KEY, null);
    if (!cur || !Array.isArray(cur.teachers)) return showToast('유치부 출석부를 먼저 한 번 열어주세요.');
    const id = `t_${Date.now()}`;
    cur.teachers.push({
      id,
      name: newTeacher.name.trim(),
      role: newTeacher.role.trim() || '교사',
      phone: newTeacher.phone.trim(),
      memo: newTeacher.memo.trim(),
      active: true
    });
    cur.teacherAtt = { ...(cur.teacherAtt || {}), [id]: {} };
    localStorage.setItem(ATT_KEY, JSON.stringify(cur));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
    refreshLinkedStores();
    setNewTeacher({ name: '', role: '믿음반', phone: '', memo: '' });
    showToast(`[${newTeacher.name}] 선생님 등록 및 출석부 동기화 완료`);
  };

  // ===================================================================
  // TAB 5: 연간 행사 관리
  // ===================================================================
  const [selectedEventId, setSelectedEventId] = useState(platform.events[0]?.id || '');
  const [newEventForm, setNewEventForm] = useState({
    title: '',
    category: '특별행사',
    date: '2027-04-04',
    time: '오전 10시 50분',
    location: '2층 유치부실',
    budget: 300000
  });
  const [newCheckText, setNewCheckText] = useState('');
  const activeEvent = platform.events.find((e) => e.id === selectedEventId) || platform.events[0];

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newEventForm.title.trim()) return showToast('행사명을 입력해 주세요.');
    const ev = {
      id: `ev_${Date.now()}`,
      ...newEventForm,
      budget: Number(newEventForm.budget) || 0,
      spent: 0,
      status: '기획중',
      description: '',
      checklist: []
    };
    setPlatform((p) => ({ ...p, events: [...p.events, ev] }));
    setSelectedEventId(ev.id);
    setNewEventForm({ title: '', category: '특별행사', date: '2027-04-04', time: '오전 10시 50분', location: '2층 유치부실', budget: 300000 });
    showToast(`[${ev.title}] 행사 등록 완료`);
  };

  const updateEvent = (id, patch) => {
    setPlatform((p) => ({ ...p, events: p.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  };

  const deleteEvent = (id) => {
    if (platform.events.length <= 1) return showToast('최소 1개 행사는 유지되어야 합니다.');
    if (!window.confirm('이 행사를 삭제할까요?')) return;
    setPlatform((p) => ({ ...p, events: p.events.filter((e) => e.id !== id) }));
    showToast('행사가 삭제되었습니다.');
  };

  // ===================================================================
  // 미니멀 고밀도 UI 토큰 (라이트 · 다크 · iOS Safari 다크모드 완벽 대응)
  // ===================================================================
  const ui = {
    canvas: isDark ? 'bg-[#0E1117] text-[#F2F4F6]' : 'bg-[#F3F4F6] text-[#191F28]',
    header: isDark ? 'bg-[#141820]/95 border-[#252C38]' : 'bg-white/95 border-[#E5E8EB]',
    card: isDark ? 'bg-[#161B24] border-[#262D3B] text-[#F2F4F6]' : 'bg-white border-[#E5E8EB] text-[#191F28]',
    subCard: isDark ? 'bg-[#1D2330] border-[#2C3445]' : 'bg-[#F8F9FA] border-[#E9ECF0]',
    border: isDark ? 'border-[#252C38]' : 'border-[#E5E8EB]',
    textSub: isDark ? 'text-[#9BA4B0]' : 'text-[#5C6673]',
    textMuted: isDark ? 'text-[#6B7684]' : 'text-[#8B95A1]',
    input: isDark
      ? 'hp-field-dark bg-[#10141C] border-[#2F3748] text-[#F2F4F6] placeholder:text-[#6B7684] focus:border-[#E5E7EB]'
      : 'hp-field-light bg-white border-[#D8DCE2] text-[#191F28] placeholder:text-[#9CA3AF] focus:border-[#191F28]',
    primaryBtn: isDark ? 'bg-[#F2F4F6] hover:bg-white text-[#10141C]' : 'bg-[#191F28] hover:bg-black text-white',
    softBtn: isDark ? 'bg-[#232A38] hover:bg-[#2C3546] text-[#DCE1E8]' : 'bg-[#EFF1F4] hover:bg-[#E3E7EC] text-[#3B4452]',
    ghostBtn: isDark ? 'bg-[#161B24] hover:bg-[#1E2532] text-[#DCE1E8] border-[#2E3647]' : 'bg-white hover:bg-[#F8F9FA] text-[#333D4B] border-[#D8DCE2]'
  };

  return (
    <div
      style={{
        colorScheme: isDark ? 'dark' : 'light',
        fontFamily: "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', sans-serif"
      }}
      className={`hp-root w-full max-w-full h-[100dvh] flex flex-col overflow-x-hidden overflow-y-hidden relative select-none break-keep ${ui.canvas}`}
    >
      <style>{`
        .hp-root { -webkit-text-size-adjust: 100%; }
        .hp-tabular { font-variant-numeric: tabular-nums; }
        .hp-no-scrollbar::-webkit-scrollbar { display: none; }
        .hp-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .hp-safe-top { padding-top: max(0.45rem, env(safe-area-inset-top)); }
        .hp-safe-bottom { padding-bottom: max(0.35rem, env(safe-area-inset-bottom)); }
        /* iOS Safari 다크모드 입력폼 색상 강제 보호 + 포커스 줌 방지 */
        .hp-field-dark { background-color: #10141C !important; color: #F2F4F6 !important; -webkit-text-fill-color: #F2F4F6; color-scheme: dark; }
        .hp-field-dark option { background-color: #161B24; color: #F2F4F6; }
        .hp-field-light { background-color: #FFFFFF !important; color: #191F28 !important; -webkit-text-fill-color: #191F28; color-scheme: light; }
        .hp-field-light option { background-color: #FFFFFF; color: #191F28; }
        @media (max-width: 767px) {
          .hp-root input, .hp-root select, .hp-root textarea { font-size: 16px; }
        }
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          body > *:not(#haesung-qr-print-root) { display: none !important; }
          #haesung-qr-print-root { display: block !important; background: #FFFFFF !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      {toast && (
        <div className="fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-4 z-[999] max-w-[92vw] px-3 py-2 rounded-xl bg-[#191F28] text-white text-[12px] font-bold shadow-xl flex items-center gap-2 border border-white/15">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      {/* 1. 초슬림 상단 헤더 (줄 늘어남 0%) */}
      <header className={`shrink-0 hp-safe-top px-2.5 sm:px-4 pb-2 border-b ${ui.header} backdrop-blur-md z-30`}>
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <button type="button" onClick={handleGoBack} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.ghostBtn}`} aria-label="뒤로가기">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={handleOpenSidebar} className={`md:hidden w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.ghostBtn}`} aria-label="메뉴">
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 min-w-0">
              <h1 className="text-[14px] sm:text-[15px] font-black tracking-tight truncate">해성유치부 플랫폼</h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 shrink-0 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> SYNC
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
            <button type="button" onClick={() => goScreen('juboStudio')} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}>
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>주보</span>
            </button>
            <button type="button" onClick={() => goScreen('kindergartenAttendance')} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.primaryBtn}`}>
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              <span>출석부</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. PC/태블릿 슬림 서브탭 바 */}
      <nav className={`hidden md:block shrink-0 border-b ${ui.border} ${isDark ? 'bg-[#141820]' : 'bg-white'} px-4`}>
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 py-1.5">
          <div className="flex items-center gap-1 overflow-x-auto hp-no-scrollbar">
            {PLATFORM_TABS.map((t) => {
              const Icon = t.icon;
              const act = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`h-8 px-3 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    act ? ui.primaryBtn : `${ui.textSub} hover:bg-slate-100 dark:hover:bg-white/5`
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
          <div className={`text-[11px] font-mono hp-tabular shrink-0 whitespace-nowrap ${ui.textSub}`}>
            {liveSummary.dateStr} · 학생 {liveSummary.studentCount} · 교사 {liveSummary.teacherCount}
          </div>
        </div>
      </nav>

      {/* 3. 메인 스크롤 콘텐츠 (고밀도 압축 패딩 · 가로 넘침 차단) */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 sm:px-4 py-2.5 sm:py-3 pb-20 md:pb-6 overscroll-contain hp-no-scrollbar">
        <div className="max-w-[1440px] mx-auto space-y-2.5 min-w-0">
          {/* ================================================================= */}
          {/* TAB 1: 통합 허브                                                    */}
          {/* ================================================================= */}
          {activeTab === 'overview' && (
            <div className="space-y-2.5">
              {/* 4대 실시간 지표 1줄 요약 */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 hp-tabular">
                <button type="button" onClick={() => goScreen('kindergartenAttendance')} className={`p-3 rounded-xl border text-left cursor-pointer min-w-0 ${ui.card}`}>
                  <div className={`text-[10.5px] font-semibold truncate ${ui.textSub}`}>유치부 재적 · 교사</div>
                  <div className="text-[19px] font-mono font-black mt-0.5 truncate">
                    {liveSummary.studentCount}명 <span className={`text-[12px] font-semibold ${ui.textMuted}`}>/ {liveSummary.teacherCount}</span>
                  </div>
                  <div className={`text-[10.5px] mt-0.5 truncate ${ui.textMuted}`}>3주 결석 심방 {liveSummary.careStudents.length}명</div>
                </button>

                <button type="button" onClick={() => setActiveTab('curriculum')} className={`p-3 rounded-xl border text-left cursor-pointer min-w-0 ${ui.card}`}>
                  <div className={`text-[10.5px] font-semibold truncate ${ui.textSub}`}>진행 공과 ({activeLesson?.lesson || '하나바이블'})</div>
                  <div className="text-[13.5px] font-black mt-1 truncate">{activeLesson?.title || liveSummary.sermonTitle}</div>
                  <div className={`text-[10.5px] mt-0.5 truncate ${ui.textSub}`}>{activeLesson?.verse || liveSummary.sermonVerse}</div>
                </button>

                <button type="button" onClick={() => { setCommTab('teacherStt'); setActiveTab('comms'); }} className={`p-3 rounded-xl border text-left cursor-pointer min-w-0 ${ui.card}`}>
                  <div className={`text-[10.5px] font-semibold truncate ${ui.textSub}`}>교사 공지 STT 요약</div>
                  <div className="text-[19px] font-mono font-black mt-0.5">{platform.sttHistory.length}건</div>
                  <div className={`text-[10.5px] mt-0.5 truncate ${ui.textMuted}`}>마이크 녹음 → 카톡 공지 자동화</div>
                </button>

                <button type="button" onClick={() => setActiveTab('events')} className={`p-3 rounded-xl border text-left cursor-pointer min-w-0 ${ui.card}`}>
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-[10.5px] font-semibold truncate ${ui.textSub}`}>예정 행사</span>
                    {liveSummary.upcomingEvent && (
                      <span className="px-1.5 py-[1px] rounded text-[9.5px] font-mono font-black bg-[#191F28] text-white dark:bg-white dark:text-[#10141C] shrink-0">
                        {calcDDay(liveSummary.upcomingEvent.date)}
                      </span>
                    )}
                  </div>
                  <div className="text-[13.5px] font-black mt-1 truncate">{liveSummary.upcomingEvent?.title || '등록된 행사 없음'}</div>
                  <div className={`text-[10.5px] font-mono mt-0.5 truncate ${ui.textMuted}`}>{liveSummary.upcomingEvent?.date || ''}</div>
                </button>
              </div>

              {/* 핵심 사역 바로가기 6종 그리드 */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {[
                  { title: '주보 스튜디오', sub: '4스킨 · AI활동지 · QR', icon: BookOpen, onClick: () => goScreen('juboStudio') },
                  { title: '유치부 출석부', sub: '모바일뷰 · 생일연동', icon: ClipboardList, onClick: () => goScreen('kindergartenAttendance') },
                  { title: '하나바이블 공과', sub: `영상·자료 ${platform.curriculum.length}과`, icon: Video, onClick: () => setActiveTab('curriculum') },
                  { title: '교사공지 STT', sub: '녹음 변환 · 핵심요약', icon: Mic, onClick: () => { setCommTab('teacherStt'); setActiveTab('comms'); } },
                  { title: '부모안내 · QR', sub: '가정통신 · 스캔 QR', icon: MessageSquare, onClick: () => { setCommTab('parent'); setActiveTab('comms'); } },
                  { title: '교사 · 행사', sub: `교사 ${liveSummary.teacherCount} · 행사 ${platform.events.length}`, icon: Calendar, onClick: () => setActiveTab('events') }
                ].map((m, idx) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={m.onClick}
                      className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-2 cursor-pointer transition-colors hover:border-slate-400 active:scale-[0.98] min-w-0 ${ui.card}`}
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="w-4 h-4 shrink-0" />
                        <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${ui.textMuted}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-black truncate">{m.title}</div>
                        <div className={`text-[10.5px] truncate mt-0.5 ${ui.textSub}`}>{m.sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 하단 2컬럼 실무 요약: 금주 공과 핵심 + 이달 생일/심방 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
                <section className={`lg:col-span-7 p-3.5 rounded-xl border space-y-2 min-w-0 ${ui.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[13px] font-black truncate">금주 하나바이블 핵심 요약 ({activeLesson?.unit} {activeLesson?.lesson})</h2>
                    <button type="button" onClick={() => setActiveTab('curriculum')} className={`text-[11px] font-bold shrink-0 whitespace-nowrap cursor-pointer ${ui.textSub}`}>
                      영상·자료 보기
                    </button>
                  </div>
                  {activeLesson && (
                    <div className="space-y-1.5 text-[12px]">
                      <div className={`p-2.5 rounded-lg border ${ui.subCard}`}>
                        <div className="font-black">{activeLesson.title} <span className={`font-semibold text-[11px] ml-1 ${ui.textSub}`}>({activeLesson.verse})</span></div>
                        {activeLesson.bigIdea && <div className={`text-[11.5px] mt-1 leading-snug ${ui.textSub}`}>{activeLesson.bigIdea}</div>}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <div className={`px-2.5 py-1.5 rounded-lg border text-[11.5px] truncate ${ui.subCard}`}>
                          <span className={`font-bold mr-1.5 ${ui.textMuted}`}>영상</span>
                          <span className="font-semibold">{activeLesson.videos.length}개 연결됨</span>
                        </div>
                        <div className={`px-2.5 py-1.5 rounded-lg border text-[11.5px] truncate ${ui.subCard}`}>
                          <span className={`font-bold mr-1.5 ${ui.textMuted}`}>준비물</span>
                          <span className="font-semibold">{activeLesson.materials || '미입력'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                <section className={`lg:col-span-5 p-3.5 rounded-xl border space-y-2 min-w-0 ${ui.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[13px] font-black truncate">{liveSummary.curMonth}월 생일 · 심방 체크</h2>
                    <button type="button" onClick={refreshLinkedStores} className={`p-1 rounded cursor-pointer ${ui.textSub}`} title="동기화">
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className={`p-2.5 rounded-lg border text-[11.5px] space-y-1 ${ui.subCard}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-bold shrink-0 ${ui.textSub}`}>이달 생일자</span>
                      <span className="font-bold truncate">
                        {liveSummary.monthBirthdays.length > 0
                          ? liveSummary.monthBirthdays.map((b) => `${b.name}(${b.month}/${b.day})`).join(', ')
                          : '등록된 생일자 없음'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-bold shrink-0 ${ui.textSub}`}>3주 연속 결석</span>
                      <span className={`font-bold truncate ${liveSummary.careStudents.length > 0 ? 'text-rose-500' : ''}`}>
                        {liveSummary.careStudents.length > 0
                          ? liveSummary.careStudents.map((s) => `${s.name}(${s.className})`).join(', ')
                          : '없음'}
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 2: 하나바이블 공과 (유튜브 플레이어 · 5단계 구조 · 학습자료실)    */}
          {/* ================================================================= */}
          {activeTab === 'curriculum' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
              {/* 좌측 4컬럼: 공과 목록 + 검색 + 추가 */}
              <aside className={`lg:col-span-4 p-3 rounded-xl border space-y-2 min-w-0 ${ui.card}`}>
                <div className="flex items-center justify-between gap-1.5">
                  <h2 className="text-[13.5px] font-black truncate">하나바이블 공과 ({filteredCurriculum.length})</h2>
                  <button
                    type="button"
                    onClick={() => setShowAddLessonModal(true)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer ${ui.primaryBtn}`}
                  >
                    <Plus className="w-3.5 h-3.5" /> 공과 추가
                  </button>
                </div>

                <div className="relative">
                  <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${ui.textMuted}`} />
                  <input
                    type="text"
                    value={lessonSearch}
                    onChange={(e) => setLessonSearch(e.target.value)}
                    placeholder="단원·과·제목·본문 검색"
                    className={`w-full h-8 pl-8 pr-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`}
                  />
                </div>

                {/* 모바일 가로 칩 / PC 세로 리스트 능동형 전환 */}
                <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible hp-no-scrollbar pb-0.5 lg:max-h-[68vh] lg:overflow-y-auto">
                  {filteredCurriculum.map((c) => {
                    const isSel = activeLesson?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedLessonId(c.id)}
                        className={`min-w-[195px] lg:min-w-0 lg:w-full p-2.5 rounded-xl border text-left transition-colors cursor-pointer shrink-0 ${
                          isSel ? ui.primaryBtn + ' border-transparent' : ui.subCard
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 text-[10.5px] font-mono">
                          <span className="font-bold truncate">{c.unit} {c.lesson}</span>
                          <span className={isSel ? 'opacity-80 shrink-0' : `${ui.textMuted} shrink-0`}>{c.date.slice(5)}</span>
                        </div>
                        <div className="text-[12.5px] font-black truncate mt-0.5">{c.title}</div>
                        <div className={`text-[10.5px] mt-1 flex items-center justify-between gap-1 ${isSel ? 'opacity-80' : ui.textSub}`}>
                          <span className="truncate">{c.verse}</span>
                          <span className="font-mono shrink-0">영상 {c.videos.length} · 자료 {c.attachments.length}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* 우측 8컬럼: 선택 공과 상세 (유튜브 플레이어 + 핵심 포인트 + 5단계 구조 + 자료실) */}
              {activeLesson && (
                <div className="lg:col-span-8 space-y-2.5 min-w-0">
                  {/* 공과 헤더 & 주보 연동 액션 */}
                  <section className={`p-3 rounded-xl border space-y-2.5 min-w-0 ${ui.card}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono">
                          <span className={`px-1.5 py-0.5 rounded font-bold ${ui.softBtn}`}>{activeLesson.course}</span>
                          <span className="font-bold">{activeLesson.unit} {activeLesson.lesson}</span>
                          <span className={ui.textMuted}>{activeLesson.date}</span>
                        </div>
                        <h2 className="text-[16px] sm:text-[17px] font-black tracking-tight mt-1 leading-snug">{activeLesson.title}</h2>
                        <div className={`text-[11.5px] mt-0.5 ${ui.textSub}`}>
                          본문: <b>{activeLesson.verse}</b> · 찬양: <b>{activeLesson.song || '-'}</b>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                        <select
                          value={activeLesson.status}
                          onChange={(e) => updateLesson(activeLesson.id, { status: e.target.value })}
                          className={`h-8 px-2 rounded-lg text-[11.5px] font-bold border outline-none cursor-pointer ${ui.input}`}
                        >
                          <option value="예정">예정</option>
                          <option value="진행중">진행중</option>
                          <option value="완료">완료</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handlePushLessonToJubo(activeLesson)}
                          className={`h-8 px-3 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.primaryBtn}`}
                        >
                          <Send className="w-3.5 h-3.5" /> 주보로 전송
                        </button>
                        {platform.curriculum.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!window.confirm(`[${activeLesson.title}] 공과를 삭제할까요?`)) return;
                              setPlatform((p) => ({ ...p, curriculum: p.curriculum.filter((x) => x.id !== activeLesson.id) }));
                              showToast('공과가 삭제되었습니다.');
                            }}
                            className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer text-slate-400 hover:text-rose-500 ${ui.ghostBtn}`}
                            title="공과 삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 1. 하나바이블 유튜브 영상 플레이어 & 멀티 트랙 전환 */}
                    <div className={`rounded-xl border overflow-hidden ${ui.subCard}`}>
                      {activeVideo && extractYoutubeId(activeVideo.url) ? (
                        <div className="w-full aspect-video bg-black">
                          <iframe
                            key={activeVideo.id}
                            title={activeVideo.title}
                            src={`https://www.youtube-nocookie.com/embed/${extractYoutubeId(activeVideo.url)}?rel=0&modestbranding=1`}
                            className="w-full h-full border-0 block"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      ) : (
                        <div className="py-8 px-4 text-center space-y-1">
                          <Video className={`w-6 h-6 mx-auto ${ui.textMuted}`} />
                          <div className="text-[12.5px] font-bold">등록된 유튜브 영상이 없습니다</div>
                          <p className={`text-[11px] ${ui.textSub}`}>아래에서 하나바이블 유튜브 링크를 붙여넣으면 교사들이 즉시 시청할 수 있습니다.</p>
                        </div>
                      )}

                      {/* 영상 트랙 선택 바 */}
                      <div className={`p-2.5 border-t ${ui.border} space-y-2`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 overflow-x-auto hp-no-scrollbar flex-1 min-w-0">
                            {activeLesson.videos.map((v) => {
                              const isAct = activeVideo?.id === v.id;
                              return (
                                <div key={v.id} className="inline-flex items-center shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setActiveVideoId(v.id)}
                                    className={`h-7 px-2.5 rounded-l-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                                      isAct ? ui.primaryBtn : ui.softBtn
                                    }`}
                                  >
                                    <Play className="w-3 h-3 shrink-0" />
                                    <span>{v.category}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateLesson(activeLesson.id, { videos: activeLesson.videos.filter((x) => x.id !== v.id) })}
                                    className={`h-7 px-1.5 rounded-r-lg text-[10px] border-l border-black/10 dark:border-white/10 cursor-pointer ${
                                      isAct ? ui.primaryBtn : ui.softBtn
                                    }`}
                                    title="영상 제거"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>

                          <a
                            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`총회교육개발원 하나바이블 유치부 ${activeLesson.unit} ${activeLesson.lesson}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`h-7 px-2 rounded-lg text-[10.5px] font-bold border inline-flex items-center gap-1 shrink-0 whitespace-nowrap ${ui.ghostBtn}`}
                          >
                            <ExternalLink className="w-3 h-3" /> 유튜브 찾기
                          </a>
                        </div>

                        {/* 유튜브 링크 추가 폼 */}
                        <form onSubmit={handleAddLessonVideo} className="grid grid-cols-12 gap-1.5">
                          <select
                            value={newVideoForm.category}
                            onChange={(e) => setNewVideoForm((p) => ({ ...p, category: e.target.value }))}
                            className={`col-span-4 sm:col-span-3 h-8 px-2 rounded-lg text-[11px] font-bold border outline-none ${ui.input}`}
                          >
                            {VIDEO_CATEGORY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={newVideoForm.title}
                            onChange={(e) => setNewVideoForm((p) => ({ ...p, title: e.target.value }))}
                            placeholder="영상 제목 (선택)"
                            className={`col-span-8 sm:col-span-3 h-8 px-2.5 rounded-lg text-[11.5px] border outline-none ${ui.input}`}
                          />
                          <input
                            type="url"
                            value={newVideoForm.url}
                            onChange={(e) => setNewVideoForm((p) => ({ ...p, url: e.target.value }))}
                            placeholder="유튜브 링크 붙여넣기 (https://youtu.be/...)"
                            className={`col-span-9 sm:col-span-4 h-8 px-2.5 rounded-lg text-[11.5px] font-mono border outline-none ${ui.input}`}
                          />
                          <button type="submit" className={`col-span-3 sm:col-span-2 h-8 rounded-lg text-[11.5px] font-bold cursor-pointer whitespace-nowrap ${ui.primaryBtn}`}>
                            영상 추가
                          </button>
                        </form>
                      </div>
                    </div>
                  </section>

                  {/* 2. 공과 핵심 포인트 & 4단계 교수·학습 구조 (하나바이블 공식 시연 구조 반영) */}
                  <section className={`p-3 rounded-xl border space-y-2.5 min-w-0 ${ui.card}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-black flex items-center gap-1.5">
                        <ListChecks className="w-4 h-4 shrink-0" />
                        <span>공과 핵심 요약 & 교사 진행 가이드</span>
                      </h3>
                      <span className={`text-[10.5px] font-mono ${ui.textMuted}`}>자동 저장</span>
                    </div>

                    {/* 핵심 주제 (Big Idea) & 준비물 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className={`block text-[10.5px] font-bold mb-1 ${ui.textSub}`}>핵심 메시지 (Big Idea)</label>
                        <input
                          type="text"
                          value={activeLesson.bigIdea || ''}
                          onChange={(e) => updateLesson(activeLesson.id, { bigIdea: e.target.value })}
                          placeholder="오늘 아이들이 꼭 기억해야 할 한 문장"
                          className={`w-full h-9 px-2.5 rounded-lg text-[12px] font-semibold border outline-none ${ui.input}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-[10.5px] font-bold mb-1 ${ui.textSub}`}>공과 준비물 (놀이북 · 교사용 도움자료)</label>
                        <input
                          type="text"
                          value={activeLesson.materials || ''}
                          onChange={(e) => updateLesson(activeLesson.id, { materials: e.target.value })}
                          placeholder="놀이북, 교사용 도움자료, 풀, 색연필 등"
                          className={`w-full h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`}
                        />
                      </div>
                    </div>

                    {/* 자료 핵심 포인트 리스트 */}
                    <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.subCard}`}>
                      <div className="text-[11.5px] font-black">교사 전달 핵심 포인트 ({activeLesson.keyPoints.length})</div>
                      <div className="space-y-1">
                        {activeLesson.keyPoints.map((kp, idx) => (
                          <div key={idx} className={`px-2.5 py-1.5 rounded-lg border flex items-start justify-between gap-2 text-[12px] ${ui.card}`}>
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="font-mono font-black text-[11px] mt-0.5 shrink-0">{idx + 1}.</span>
                              <span className="leading-snug">{kp}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => updateLesson(activeLesson.id, { keyPoints: activeLesson.keyPoints.filter((_, i) => i !== idx) })}
                              className="text-slate-400 hover:text-rose-500 shrink-0 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!newKeyPoint.trim()) return;
                          updateLesson(activeLesson.id, { keyPoints: [...activeLesson.keyPoints, newKeyPoint.trim()] });
                          setNewKeyPoint('');
                        }}
                        className="flex gap-1.5 pt-0.5"
                      >
                        <input
                          type="text"
                          value={newKeyPoint}
                          onChange={(e) => setNewKeyPoint(e.target.value)}
                          placeholder="핵심 전달 포인트 추가..."
                          className={`flex-1 h-8 px-2.5 rounded-lg text-[12px] border outline-none min-w-0 ${ui.input}`}
                        />
                        <button type="submit" className={`h-8 px-3 rounded-lg text-[11.5px] font-bold shrink-0 cursor-pointer ${ui.primaryBtn}`}>
                          추가
                        </button>
                      </form>
                    </div>

                    {/* 하나바이블 4단계 교수·학습 흐름 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { k: 'intro', label: '1단계 · 말씀안경 착! (도입 질문)' },
                        { k: 'activity', label: '2단계 · 교회용 놀이북 만들기' },
                        { k: 'apply', label: '3단계 · 삶에 적용 · 나눔 대화' },
                        { k: 'prayer', label: '4단계 · 함께 기도해요' }
                      ].map((st) => (
                        <div key={st.k}>
                          <label className={`block text-[10.5px] font-bold mb-1 ${ui.textSub}`}>{st.label}</label>
                          <textarea
                            rows={2}
                            value={activeLesson.steps?.[st.k] || ''}
                            onChange={(e) =>
                              updateLesson(activeLesson.id, { steps: { ...activeLesson.steps, [st.k]: e.target.value } })
                            }
                            className={`w-full p-2 rounded-lg text-[11.5px] leading-snug border outline-none resize-none ${ui.input}`}
                          />
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* 3. 학습 자료실 (PDF · PPT · HWP · 이미지 업로드 + 외부 링크) */}
                  <section className={`p-3 rounded-xl border space-y-2.5 min-w-0 ${ui.card}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Paperclip className="w-4 h-4 shrink-0" />
                        <h3 className="text-[13px] font-black truncate">학습 자료실 (지도안 · 활동지 · PPT · PDF)</h3>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          ref={materialInputRef}
                          type="file"
                          multiple
                          accept=".pdf,.ppt,.pptx,.hwp,.hwpx,.doc,.docx,.png,.jpg,.jpeg,.webp,.mp3"
                          onChange={(e) => {
                            handleUploadLessonFiles(e.target.files);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => materialInputRef.current?.click()}
                          className={`h-8 px-3 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${ui.primaryBtn}`}
                        >
                          <Upload className="w-3.5 h-3.5" /> 자료 파일 업로드
                        </button>
                      </div>
                    </div>

                    {activeLesson.attachments.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {activeLesson.attachments.map((att) => {
                          const canPreview = att.mime.startsWith('image/') || att.mime === 'application/pdf';
                          return (
                            <div key={att.id} className={`px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 min-w-0 ${ui.subCard}`}>
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-4 h-4 shrink-0 opacity-70" />
                                <div className="min-w-0">
                                  <div className="text-[12px] font-bold truncate">{att.name}</div>
                                  <div className={`text-[10px] font-mono ${ui.textMuted}`}>{formatBytes(att.size)} · {att.uploadedAt}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {canPreview && (
                                  <button type="button" onClick={() => handleOpenOrDownloadAttachment(att, 'preview')} className={`p-1.5 rounded-md cursor-pointer ${ui.softBtn}`} title="미리보기">
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button type="button" onClick={() => handleOpenOrDownloadAttachment(att, 'download')} className={`p-1.5 rounded-md cursor-pointer ${ui.softBtn}`} title="다운로드">
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" onClick={() => handleDeleteAttachment(att.id)} className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 cursor-pointer" title="삭제">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className={`px-3 py-3 rounded-lg border border-dashed text-center text-[11.5px] ${ui.textSub} ${ui.border}`}>
                        공과 지도안(PDF/HWP/PPT)이나 활동지 이미지를 올려 교사들과 공유하세요.
                      </div>
                    )}

                    {/* 외부 참고 링크 */}
                    <div className={`pt-2 border-t ${ui.border} space-y-1.5`}>
                      <div className="flex flex-wrap gap-1.5">
                        {activeLesson.externalLinks.map((lk) => (
                          <span key={lk.id} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${ui.subCard}`}>
                            <Link2 className="w-3 h-3 shrink-0" />
                            <a href={lk.url} target="_blank" rel="noopener noreferrer" className="hover:underline truncate max-w-[180px]">{lk.label}</a>
                            <button
                              type="button"
                              onClick={() => updateLesson(activeLesson.id, { externalLinks: activeLesson.externalLinks.filter((x) => x.id !== lk.id) })}
                              className="text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!newExtLink.label.trim() || !newExtLink.url.trim()) return;
                          updateLesson(activeLesson.id, {
                            externalLinks: [...activeLesson.externalLinks, { id: `lk_${Date.now()}`, ...newExtLink }]
                          });
                          setNewExtLink({ label: '', url: '' });
                        }}
                        className="grid grid-cols-12 gap-1.5"
                      >
                        <input
                          type="text"
                          value={newExtLink.label}
                          onChange={(e) => setNewExtLink((p) => ({ ...p, label: e.target.value }))}
                          placeholder="자료 링크명"
                          className={`col-span-4 h-8 px-2.5 rounded-lg text-[11.5px] border outline-none ${ui.input}`}
                        />
                        <input
                          type="url"
                          value={newExtLink.url}
                          onChange={(e) => setNewExtLink((p) => ({ ...p, url: e.target.value }))}
                          placeholder="https://..."
                          className={`col-span-6 h-8 px-2.5 rounded-lg text-[11.5px] font-mono border outline-none ${ui.input}`}
                        />
                        <button type="submit" className={`col-span-2 h-8 rounded-lg text-[11px] font-bold cursor-pointer ${ui.softBtn}`}>링크</button>
                      </form>
                    </div>
                  </section>
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 3: 교사공지 (녹음 STT 요약) · 부모안내 · ISO QR 허브             */}
          {/* ================================================================= */}
          {activeTab === 'comms' && (
            <div className="space-y-2.5">
              {/* 3분할 세그먼트 전환 */}
              <div className={`p-1 rounded-xl border grid grid-cols-3 gap-1 max-w-[480px] ${ui.card}`}>
                {[
                  { id: 'teacherStt', label: '교사공지 (녹음 STT)' },
                  { id: 'parent', label: '부모안내 자동작성' },
                  { id: 'qr', label: `QR 허브 (${platform.qrs.length})` }
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setCommTab(st.id)}
                    className={`h-8 rounded-lg text-[11.5px] font-bold cursor-pointer whitespace-nowrap truncate px-2 ${
                      commTab === st.id ? ui.primaryBtn : ui.textSub
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* --- 3-A. 교사 공지 녹음 -> STT -> 구조화 요약 --- */}
              {commTab === 'teacherStt' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
                  {/* 좌측 6컬럼: 녹음 콘솔 + 실시간 STT 원문 */}
                  <section className={`lg:col-span-6 p-3.5 rounded-xl border space-y-2.5 min-w-0 ${ui.card}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-[14px] font-black truncate">교사 회의·공지 녹음 STT</h2>
                        <p className={`text-[11px] truncate ${ui.textSub}`}>말씀하시면 실시간 텍스트로 변환 후 교사 공지문으로 요약합니다.</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-black hp-tabular shrink-0 ${isRecording ? 'bg-rose-600 text-white' : ui.softBtn}`}>
                        {isRecording ? `REC ${formatDuration(recordSeconds)}` : 'READY'}
                      </span>
                    </div>

                    {/* 녹음 & 파일 업로드 컨트롤 바 */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={startRecordingSession}
                        className={`h-10 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] ${
                          isRecording ? 'bg-rose-600 hover:bg-rose-700 text-white' : ui.primaryBtn
                        }`}
                      >
                        {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-4 h-4" />}
                        <span>{isRecording ? '녹음 정지' : '녹음 시작'}</span>
                      </button>

                      <input
                        ref={audioUploadRef}
                        type="file"
                        accept="audio/*,.m4a,.mp3,.wav,.webm"
                        onChange={(e) => {
                          handleUploadAudioForStt(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => audioUploadRef.current?.click()}
                        className={`h-10 rounded-xl text-[12px] font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>음성파일 STT</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSttTranscript('');
                          setSttInterim('');
                          finalTranscriptRef.current = '';
                          setRecordedBlob(null);
                          setRecordedAudioUrl('');
                        }}
                        className={`col-span-2 sm:col-span-1 h-10 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.softBtn}`}
                      >
                        <X className="w-3.5 h-3.5" /> 원문 비우기
                      </button>
                    </div>

                    {!speechSupported && (
                      <div className={`px-2.5 py-2 rounded-lg border text-[11px] ${ui.subCard} ${ui.textSub}`}>
                        현재 브라우저는 실시간 STT 제한이 있을 수 있습니다. 녹음 정지 후 [AI 정밀 요약] 또는 아이폰 [음성파일 STT]를 누르면 자동 변환됩니다.
                      </div>
                    )}

                    {recordedAudioUrl && (
                      <div className={`p-2 rounded-lg border flex items-center gap-2 ${ui.subCard}`}>
                        <Volume2 className="w-4 h-4 shrink-0 opacity-70" />
                        <audio controls src={recordedAudioUrl} className="w-full h-8" />
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={`font-bold ${ui.textSub}`}>변환된 음성 원문 (직접 수정 가능)</span>
                        {sttInterim && <span className="text-rose-500 font-semibold truncate max-w-[60%]">인식중: {sttInterim}</span>}
                      </div>
                      <textarea
                        rows={7}
                        value={sttTranscript}
                        onChange={(e) => {
                          setSttTranscript(e.target.value);
                          finalTranscriptRef.current = e.target.value;
                        }}
                        placeholder="녹음 시작을 누르고 공지할 내용을 편하게 말씀하세요. (예: 이번 주일 교사 기도회는 10시 20분 정시에 시작하고, 43과 놀이북이랑 찍찍이 준비해 주세요. 김로운 어린이 감기 결석이라 심방 연락 부탁드립니다.)"
                        className={`w-full p-3 rounded-xl text-[12.5px] leading-relaxed border outline-none resize-y ${ui.input}`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={isSummarizing}
                        onClick={() => handleSummarizeStt(false)}
                        className={`h-9 rounded-lg text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}
                      >
                        {isSummarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        즉시 구조화 요약
                      </button>
                      <button
                        type="button"
                        disabled={isSummarizing}
                        onClick={() => handleSummarizeStt(true)}
                        className={`h-9 rounded-lg text-[12px] font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.ghostBtn}`}
                      >
                        {isSummarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                        AI 정밀 요약
                      </button>
                    </div>
                  </section>

                  {/* 우측 6컬럼: 완성된 교사 공지문 + 최근 STT 이력 */}
                  <section className={`lg:col-span-6 p-3.5 rounded-xl border space-y-2.5 min-w-0 ${ui.card}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[14px] font-black truncate">요약된 교사 공지문</h2>
                      <button
                        type="button"
                        onClick={insertAutoTeacherTemplate}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border shrink-0 whitespace-nowrap cursor-pointer ${ui.ghostBtn}`}
                      >
                        주보·당번 자동채움
                      </button>
                    </div>

                    <textarea
                      rows={11}
                      value={teacherNoticeText}
                      onChange={(e) => setTeacherNoticeText(e.target.value)}
                      placeholder="좌측에서 녹음 후 [즉시 구조화 요약]을 누르거나 [주보·당번 자동채움]을 누르면 카카오톡 공지문이 완성됩니다."
                      className={`w-full p-3 rounded-xl text-[12.5px] leading-relaxed border outline-none resize-y ${ui.input}`}
                    />

                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={!teacherNoticeText.trim()}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(teacherNoticeText);
                            showToast('교사 공지문이 복사되었습니다.');
                          } catch (_) {}
                        }}
                        className={`h-9 px-4 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${ui.primaryBtn}`}
                      >
                        <Copy className="w-3.5 h-3.5" /> 카톡 복사
                      </button>
                      {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                        <button
                          type="button"
                          disabled={!teacherNoticeText.trim()}
                          onClick={() => navigator.share({ title: '해성유치부 교사 공지', text: teacherNoticeText }).catch(() => {})}
                          className={`h-9 px-3 rounded-lg text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 ${ui.softBtn}`}
                        >
                          <Send className="w-3.5 h-3.5" /> 공유
                        </button>
                      )}
                    </div>

                    {/* 최근 녹음 요약 보관함 */}
                    {platform.sttHistory.length > 0 && (
                      <div className={`pt-2.5 border-t ${ui.border} space-y-1.5`}>
                        <div className="flex items-center justify-between text-[11.5px] font-black">
                          <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> 최근 녹음 요약 ({platform.sttHistory.length})</span>
                        </div>
                        <div className="space-y-1 max-h-36 overflow-y-auto">
                          {platform.sttHistory.map((h) => (
                            <div key={h.id} className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11.5px] ${ui.subCard}`}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSttTranscript(h.transcript);
                                  setTeacherNoticeText(h.summary);
                                }}
                                className="min-w-0 flex-1 text-left truncate cursor-pointer hover:underline"
                              >
                                <span className={`font-mono text-[10.5px] mr-1.5 ${ui.textMuted}`}>{h.createdAt}</span>
                                <span className="font-semibold">{h.transcript.slice(0, 48)}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPlatform((p) => ({ ...p, sttHistory: p.sttHistory.filter((x) => x.id !== h.id) }))}
                                className="text-slate-400 hover:text-rose-500 shrink-0 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* --- 3-B. 부모안내 자동작성 --- */}
              {commTab === 'parent' && (
                <section className={`p-3.5 rounded-xl border space-y-2.5 max-w-[820px] ${ui.card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[14px] font-black">부모안내 가정통신문 자동 작성</h2>
                    <div className="flex items-center gap-1 overflow-x-auto hp-no-scrollbar">
                      {[
                        { id: 'weekly', label: '주간 안내' },
                        { id: 'birthday', label: '생일 축하' },
                        { id: 'welcome', label: '새친구 환영' },
                        { id: 'care', label: '결석 안부' }
                      ].map((pr) => (
                        <button
                          key={pr.id}
                          type="button"
                          onClick={() => setParentPreset(pr.id)}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border whitespace-nowrap cursor-pointer ${
                            parentPreset === pr.id ? ui.primaryBtn + ' border-transparent' : ui.ghostBtn
                          }`}
                        >
                          {pr.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={parentExtraNote}
                    onChange={(e) => setParentExtraNote(e.target.value)}
                    placeholder="추가 안내 문구 (선택)"
                    className={`w-full h-9 px-3 rounded-lg text-[12px] border outline-none ${ui.input}`}
                  />

                  <textarea
                    rows={11}
                    value={parentNoticeText}
                    onChange={(e) => setParentNoticeText(e.target.value)}
                    className={`w-full p-3 rounded-xl text-[12.5px] leading-relaxed border outline-none resize-y ${ui.input}`}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={isPolishingParent}
                      onClick={async () => {
                        setIsPolishingParent(true);
                        try {
                          const out = await polishTextWithGemini(geminiApiKey, parentNoticeText, '따뜻하고 정중한 유치부 학부모 가정통신문');
                          setParentNoticeText(out);
                          showToast('AI 문장 다듬기 완료');
                        } catch (err) {
                          showToast(err.message);
                        } finally {
                          setIsPolishingParent(false);
                        }
                      }}
                      className={`h-9 px-3 rounded-lg text-[12px] font-bold border inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.ghostBtn}`}
                    >
                      {isPolishingParent ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                      AI 다듬기
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(parentNoticeText);
                          showToast('부모안내문이 복사되었습니다.');
                        } catch (_) {}
                      }}
                      className={`h-9 px-4 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${ui.primaryBtn}`}
                    >
                      <Copy className="w-3.5 h-3.5" /> 카톡 복사
                    </button>
                  </div>
                </section>
              )}

              {/* --- 3-C. ISO 정식 QR 생성 허브 --- */}
              {commTab === 'qr' && (
                <section className={`p-3.5 rounded-xl border space-y-3 ${ui.card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[14px] font-black">ISO 정식 스캔 QR 생성 허브</h2>
                      <p className={`text-[11px] ${ui.textSub}`}>유튜브·신청서 링크 입력 즉시 스마트폰 카메라로 찍히는 QR 생성 및 1024px PNG 저장</p>
                    </div>
                    <button type="button" onClick={() => window.print()} className={`h-8 px-3 rounded-lg text-[11.5px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}>
                      <Printer className="w-3.5 h-3.5" /> QR 시트 인쇄
                    </button>
                  </div>

                  <form onSubmit={handleAddQr} className={`p-2.5 rounded-xl border grid grid-cols-1 sm:grid-cols-12 gap-1.5 ${ui.subCard}`}>
                    <input type="text" value={newQr.label} onChange={(e) => setNewQr((p) => ({ ...p, label: e.target.value }))} placeholder="QR 이름 *" className={`sm:col-span-4 h-9 px-2.5 rounded-lg text-[12px] font-bold border outline-none ${ui.input}`} />
                    <input type="url" value={newQr.url} onChange={(e) => setNewQr((p) => ({ ...p, url: e.target.value }))} placeholder="https://..." className={`sm:col-span-6 h-9 px-2.5 rounded-lg text-[12px] font-mono border outline-none ${ui.input}`} />
                    <button type="submit" className={`sm:col-span-2 h-9 rounded-lg text-[12px] font-bold cursor-pointer ${ui.primaryBtn}`}>QR 생성</button>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {platform.qrs.map((q) => (
                      <div key={q.id} className={`p-2.5 rounded-xl border flex items-center gap-3 min-w-0 ${ui.subCard}`}>
                        <div ref={(el) => { qrSvgRefs.current[q.id] = el; }} className="p-1.5 rounded-lg bg-white border border-slate-200 shrink-0">
                          <RealScannableQr value={q.url} size={68} fgColor="#111827" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-[12.5px] font-black truncate">{q.label}</div>
                          <div className={`text-[10.5px] font-mono truncate ${ui.textSub}`}>{q.url}</div>
                          <div className="flex items-center gap-1 pt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                const svg = qrSvgRefs.current[q.id]?.querySelector('svg');
                                downloadSvgElementAsPng(svg, `QR_${q.label}.png`, 1024);
                                showToast(`[${q.label}] 1024px PNG 저장`);
                              }}
                              className={`h-7 px-2 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.primaryBtn}`}
                            >
                              <Download className="w-3 h-3" /> PNG
                            </button>
                            <a href={q.url} target="_blank" rel="noopener noreferrer" className={`h-7 px-2 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 ${ui.softBtn}`}>
                              <ExternalLink className="w-3 h-3" /> 열기
                            </a>
                            <button
                              type="button"
                              onClick={() => setPlatform((p) => ({ ...p, qrs: p.qrs.filter((x) => x.id !== q.id) }))}
                              className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer ml-auto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 4: 교사 사역 관리 (출석부 양방향 동기화)                          */}
          {/* ================================================================= */}
          {activeTab === 'teachers' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
              <form onSubmit={addAttTeacher} className={`lg:col-span-4 p-3.5 rounded-xl border space-y-2 min-w-0 ${ui.card}`}>
                <h2 className="text-[13.5px] font-black">교사 신규 등록 (출석부 동기화)</h2>
                <input type="text" value={newTeacher.name} onChange={(e) => setNewTeacher((p) => ({ ...p, name: e.target.value }))} placeholder="선생님 성함 *" className={`w-full h-9 px-2.5 rounded-lg text-[12px] font-bold border outline-none ${ui.input}`} />
                <input type="text" value={newTeacher.role} onChange={(e) => setNewTeacher((p) => ({ ...p, role: e.target.value }))} placeholder="직분 / 담당반" className={`w-full h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
                <input type="tel" value={newTeacher.phone} onChange={(e) => setNewTeacher((p) => ({ ...p, phone: e.target.value }))} placeholder="연락처 (010-0000-0000)" className={`w-full h-9 px-2.5 rounded-lg text-[12px] font-mono border outline-none ${ui.input}`} />
                <input type="text" value={newTeacher.memo} onChange={(e) => setNewTeacher((p) => ({ ...p, memo: e.target.value }))} placeholder="사역 메모" className={`w-full h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
                <button type="submit" className={`w-full h-9 rounded-lg text-[12px] font-bold cursor-pointer ${ui.primaryBtn}`}>교사 등록</button>

                {juboData?.rosterRows && (
                  <div className={`pt-2.5 border-t ${ui.border} space-y-1`}>
                    <div className="text-[11.5px] font-black">{liveSummary.curMonth}월 주보 당번</div>
                    {juboData.rosterRows.map((r, i) => (
                      <div key={i} className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${ui.subCard}`}>
                        <span className="font-mono font-bold shrink-0">{r.week}주차</span>
                        <span className={`truncate ${ui.textSub}`}>기도 {r.prayer} · 청소 {r.clean}</span>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              <section className={`lg:col-span-8 p-3.5 rounded-xl border space-y-2.5 min-w-0 ${ui.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[13.5px] font-black truncate">교사 사역 · 연간 출석률 ({liveSummary.teacherRows.length}명)</h2>
                  <button type="button" onClick={() => goScreen('kindergartenAttendance')} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border shrink-0 whitespace-nowrap cursor-pointer ${ui.ghostBtn}`}>
                    출석 체크
                  </button>
                </div>

                {liveSummary.teacherRows.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {liveSummary.teacherRows.map((t) => (
                      <div key={t.id} className={`p-2.5 rounded-xl border space-y-1.5 min-w-0 ${ui.subCard}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 truncate">
                            <span className="text-[13.5px] font-black">{t.name}</span>
                            <span className={`text-[11px] font-semibold ml-1.5 ${ui.textSub}`}>{t.role}</span>
                          </div>
                          <span className="text-[12px] font-mono font-black hp-tabular shrink-0">{t.rate}%</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="tel"
                            defaultValue={t.phone || ''}
                            placeholder="연락처"
                            onBlur={(e) => { if (e.target.value.trim() !== (t.phone || '')) updateAttTeacher(t.id, { phone: e.target.value.trim() }); }}
                            className={`h-8 px-2 rounded-md text-[11px] font-mono border outline-none ${ui.input}`}
                          />
                          <input
                            type="text"
                            defaultValue={t.memo || ''}
                            placeholder="사역 메모"
                            onBlur={(e) => { if (e.target.value.trim() !== (t.memo || '')) updateAttTeacher(t.id, { memo: e.target.value.trim() }); }}
                            className={`h-8 px-2 rounded-md text-[11px] border outline-none ${ui.input}`}
                          />
                        </div>
                        <div className={`text-[10.5px] font-mono ${ui.textMuted}`}>
                          출석 {t.present}회 · 결석 {t.absent}회
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`p-5 rounded-xl border text-center text-[12px] ${ui.subCard}`}>유치부 출석부를 한 번 열면 14명 교사 데이터가 자동 연동됩니다.</div>
                )}
              </section>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 5: 연간 행사 관리                                                */}
          {/* ================================================================= */}
          {activeTab === 'events' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
              <div className="lg:col-span-5 space-y-2.5 min-w-0">
                <section className={`p-3 rounded-xl border space-y-2 ${ui.card}`}>
                  <h2 className="text-[13.5px] font-black">연간 행사 ({platform.events.length})</h2>
                  <div className="space-y-1.5">
                    {platform.events.map((ev) => {
                      const active = activeEvent?.id === ev.id;
                      const doneCnt = (ev.checklist || []).filter((c) => c.done).length;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setSelectedEventId(ev.id)}
                          className={`w-full p-2.5 rounded-xl border text-left cursor-pointer ${
                            active ? ui.primaryBtn + ' border-transparent' : ui.subCard
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12.5px] font-black truncate">{ev.title}</span>
                            <span className="text-[10px] font-mono font-bold shrink-0">{calcDDay(ev.date)}</span>
                          </div>
                          <div className={`text-[10.5px] font-mono mt-0.5 flex items-center justify-between gap-2 ${active ? 'opacity-80' : ui.textSub}`}>
                            <span className="truncate">{ev.date} · {ev.location}</span>
                            <span className="shrink-0">체크 {doneCnt}/{(ev.checklist || []).length}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <form onSubmit={handleAddEvent} className={`p-3 rounded-xl border space-y-2 ${ui.card}`}>
                  <h3 className="text-[12.5px] font-black">새 행사 등록</h3>
                  <input type="text" value={newEventForm.title} onChange={(e) => setNewEventForm((p) => ({ ...p, title: e.target.value }))} placeholder="행사명 *" className={`w-full h-9 px-2.5 rounded-lg text-[12px] font-bold border outline-none ${ui.input}`} />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input type="date" value={newEventForm.date} onChange={(e) => setNewEventForm((p) => ({ ...p, date: e.target.value }))} className={`h-9 px-2 rounded-lg text-[11.5px] font-mono border outline-none ${ui.input}`} />
                    <input type="text" value={newEventForm.location} onChange={(e) => setNewEventForm((p) => ({ ...p, location: e.target.value }))} placeholder="장소" className={`h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
                  </div>
                  <button type="submit" className={`w-full h-9 rounded-lg text-[12px] font-bold cursor-pointer ${ui.primaryBtn}`}>행사 추가</button>
                </form>
              </div>

              {activeEvent && (
                <section className={`lg:col-span-7 p-3.5 rounded-xl border space-y-3 min-w-0 ${ui.card}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className={`text-[10.5px] font-mono font-bold ${ui.textSub}`}>{activeEvent.category} · {calcDDay(activeEvent.date)}</span>
                      <h2 className="text-[16px] font-black tracking-tight mt-0.5">{activeEvent.title}</h2>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setParentPreset('weekly');
                          setParentExtraNote(`[${activeEvent.title}] 안내\n- 일시: ${activeEvent.date} ${activeEvent.time}\n- 장소: ${activeEvent.location}\n${activeEvent.description || ''}`);
                          setCommTab('parent');
                          setActiveTab('comms');
                          showToast('부모안내문으로 행사 정보가 연결되었습니다.');
                        }}
                        className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> 부모안내 연동
                      </button>
                      <button type="button" onClick={() => deleteEvent(activeEvent.id)} className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer" title="삭제">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 hp-tabular">
                    <div>
                      <label className={`block text-[10px] font-bold mb-0.5 ${ui.textSub}`}>날짜</label>
                      <input type="date" value={activeEvent.date} onChange={(e) => updateEvent(activeEvent.id, { date: e.target.value })} className={`w-full h-8 px-2 rounded-lg text-[11.5px] font-mono border outline-none ${ui.input}`} />
                    </div>
                    <div>
                      <label className={`block text-[10px] font-bold mb-0.5 ${ui.textSub}`}>시간</label>
                      <input type="text" value={activeEvent.time} onChange={(e) => updateEvent(activeEvent.id, { time: e.target.value })} className={`w-full h-8 px-2 rounded-lg text-[11.5px] border outline-none ${ui.input}`} />
                    </div>
                    <div>
                      <label className={`block text-[10px] font-bold mb-0.5 ${ui.textSub}`}>예산 (원)</label>
                      <input type="number" step="10000" value={activeEvent.budget} onChange={(e) => updateEvent(activeEvent.id, { budget: Number(e.target.value) || 0 })} className={`w-full h-8 px-2 rounded-lg text-[11.5px] font-mono border outline-none ${ui.input}`} />
                    </div>
                    <div>
                      <label className={`block text-[10px] font-bold mb-0.5 ${ui.textSub}`}>집행액 (원)</label>
                      <input type="number" step="10000" value={activeEvent.spent} onChange={(e) => updateEvent(activeEvent.id, { spent: Number(e.target.value) || 0 })} className={`w-full h-8 px-2 rounded-lg text-[11.5px] font-mono border outline-none ${ui.input}`} />
                    </div>
                  </div>

                  <div>
                    <label className={`block text-[10px] font-bold mb-0.5 ${ui.textSub}`}>행사 개요</label>
                    <textarea rows={2} value={activeEvent.description || ''} onChange={(e) => updateEvent(activeEvent.id, { description: e.target.value })} className={`w-full p-2 rounded-lg text-[12px] border outline-none resize-none ${ui.input}`} />
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[12px] font-black">준비 체크리스트</div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newCheckText.trim()) return;
                        updateEvent(activeEvent.id, { checklist: [...(activeEvent.checklist || []), { id: `ck_${Date.now()}`, text: newCheckText.trim(), done: false }] });
                        setNewCheckText('');
                      }}
                      className="flex gap-1.5"
                    >
                      <input type="text" value={newCheckText} onChange={(e) => setNewCheckText(e.target.value)} placeholder="준비 항목 추가" className={`flex-1 h-9 px-2.5 rounded-lg text-[12px] border outline-none min-w-0 ${ui.input}`} />
                      <button type="submit" className={`h-9 px-3 rounded-lg text-[11.5px] font-bold shrink-0 cursor-pointer ${ui.primaryBtn}`}>추가</button>
                    </form>
                    <div className="space-y-1">
                      {(activeEvent.checklist || []).map((ck) => (
                        <div key={ck.id} className={`px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 ${ui.subCard}`}>
                          <label className="flex items-center gap-2 text-[12px] font-semibold cursor-pointer flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={ck.done}
                              onChange={() =>
                                updateEvent(activeEvent.id, { checklist: activeEvent.checklist.map((x) => (x.id === ck.id ? { ...x, done: !x.done } : x)) })
                              }
                              className="rounded accent-[#191F28] shrink-0"
                            />
                            <span className={`truncate ${ck.done ? 'line-through opacity-50' : ''}`}>{ck.text}</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => updateEvent(activeEvent.id, { checklist: activeEvent.checklist.filter((x) => x.id !== ck.id) })}
                            className="text-slate-400 hover:text-rose-500 shrink-0 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </main>

      {/* 4. 모바일 전용 5탭 하단 썸존 네비게이션 (iOS safe-area 대응) */}
      <nav className={`md:hidden hp-safe-bottom fixed bottom-0 inset-x-0 z-40 border-t ${ui.header} backdrop-blur-lg px-1 pt-1`}>
        <div className="grid grid-cols-5 gap-0.5">
          {PLATFORM_TABS.map((t) => {
            const Icon = t.icon;
            const act = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`py-1 rounded-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  act ? (isDark ? 'text-white font-black' : 'text-[#191F28] font-black') : `${ui.textMuted} font-semibold`
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                <span className="text-[10px] leading-tight whitespace-nowrap">{t.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 5. 신규 공과 등록 모달 */}
      {showAddLessonModal && (
        <div onClick={() => setShowAddLessonModal(false)} className="fixed inset-0 z-[360] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleCreateLesson} className={`w-full sm:max-w-[460px] max-h-[90dvh] rounded-t-2xl sm:rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${ui.card}`}>
            <div className={`px-4 py-3 border-b ${ui.border} flex items-center justify-between`}>
              <span className="text-[14px] font-black">하나바이블 공과 신규 등록</span>
              <button type="button" onClick={() => setShowAddLessonModal(false)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-2.5 overflow-y-auto">
              <div className="grid grid-cols-3 gap-1.5">
                <input type="text" value={newLessonForm.course} onChange={(e) => setNewLessonForm((p) => ({ ...p, course: e.target.value }))} placeholder="6과정 2학기" className={`h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
                <input type="text" value={newLessonForm.unit} onChange={(e) => setNewLessonForm((p) => ({ ...p, unit: e.target.value }))} placeholder="12단원" className={`h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
                <input type="text" value={newLessonForm.lesson} onChange={(e) => setNewLessonForm((p) => ({ ...p, lesson: e.target.value }))} placeholder="45과" className={`h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input type="date" value={newLessonForm.date} onChange={(e) => setNewLessonForm((p) => ({ ...p, date: e.target.value }))} className={`h-9 px-2 rounded-lg text-[11.5px] font-mono border outline-none ${ui.input}`} />
                <input type="text" value={newLessonForm.verse} onChange={(e) => setNewLessonForm((p) => ({ ...p, verse: e.target.value }))} placeholder="성경 본문" className={`h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
              </div>
              <input type="text" value={newLessonForm.title} onChange={(e) => setNewLessonForm((p) => ({ ...p, title: e.target.value }))} placeholder="공과 / 설교 제목 *" className={`w-full h-9 px-2.5 rounded-lg text-[12.5px] font-bold border outline-none ${ui.input}`} />
              <input type="text" value={newLessonForm.bigIdea} onChange={(e) => setNewLessonForm((p) => ({ ...p, bigIdea: e.target.value }))} placeholder="핵심 메시지 (Big Idea)" className={`w-full h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
              <input type="text" value={newLessonForm.song} onChange={(e) => setNewLessonForm((p) => ({ ...p, song: e.target.value }))} placeholder="단원송 (주제 찬양)" className={`w-full h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
              <input type="text" value={newLessonForm.chant} onChange={(e) => setNewLessonForm((p) => ({ ...p, chant: e.target.value }))} placeholder="단원 챈트 (암송 말씀)" className={`w-full h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
              <input type="text" value={newLessonForm.materials} onChange={(e) => setNewLessonForm((p) => ({ ...p, materials: e.target.value }))} placeholder="준비물 (놀이북, 도움자료 등)" className={`w-full h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
              <input type="url" value={newLessonForm.videoUrl} onChange={(e) => setNewLessonForm((p) => ({ ...p, videoUrl: e.target.value }))} placeholder="대표 유튜브 영상 링크 (선택)" className={`w-full h-9 px-2.5 rounded-lg text-[12px] font-mono border outline-none ${ui.input}`} />
              <button type="submit" className={`w-full h-10 rounded-xl text-[12.5px] font-black cursor-pointer ${ui.primaryBtn}`}>공과 저장</button>
            </div>
          </form>
        </div>
      )}

      {/* 6. 학습자료 미리보기 모달 (이미지 / PDF) */}
      {previewAttachment && (
        <div onClick={() => setPreviewAttachment(null)} className="fixed inset-0 z-[370] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[820px] h-[85dvh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${ui.card}`}>
            <div className={`px-4 py-2.5 border-b ${ui.border} flex items-center justify-between gap-2`}>
              <span className="text-[13px] font-black truncate">{previewAttachment.name}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <a href={previewAttachment.dataUrl} download={previewAttachment.name} className={`h-7 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 ${ui.primaryBtn}`}>
                  <Download className="w-3 h-3" /> 다운로드
                </a>
                <button type="button" onClick={() => setPreviewAttachment(null)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex-1 bg-black/5 overflow-auto flex items-center justify-center p-2">
              {previewAttachment.mime.startsWith('image/') ? (
                <img src={previewAttachment.dataUrl} alt={previewAttachment.name} className="max-w-full max-h-full object-contain rounded-lg" />
              ) : (
                <iframe title={previewAttachment.name} src={previewAttachment.dataUrl} className="w-full h-full border-0 rounded-lg bg-white" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* 7. A4 QR 스티커 시트 인쇄 포털 */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="haesung-qr-print-root" className="hidden">
            <div style={{ width: '190mm', margin: '0 auto' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 900, marginBottom: '12px', color: '#111827' }}>해성교회 유치부 QR 코드 시트</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10mm' }}>
                {platform.qrs.map((q) => (
                  <div key={q.id} style={{ border: '1px solid #D1D5DB', borderRadius: '12px', padding: '14px', textAlign: 'center', background: '#FFFFFF' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
                      <RealScannableQr value={q.url} size={132} fgColor="#111827" />
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 900, color: '#111827' }}>{q.label}</div>
                    <div style={{ fontSize: '9px', color: '#6B7280', marginTop: '3px', wordBreak: 'break-all' }}>{q.url}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}