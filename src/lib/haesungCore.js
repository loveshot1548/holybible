// src/lib/haesungCore.js
// 해성교회 교회학교 통합 코어 엔진 v1.0 (유아부 · 유치부 · 유초등부)
// - 부서별 네임스페이스 완벽 분리 + 기존 유치부(kinder) 데이터 100% 하위 호환
// - Supabase shared_qt 클라우드 자동 동기화 + localStorage 오프라인 0ms 폴백
// - 예배 자막·송출(HaesungWorshipLive) 실시간 연동 버스 (보호자 호출 · 인터랙티브 슬라이드 · 주일 1-패스)
// - 0-의존성 ISO/IEC 18004 QR 코드 매트릭스 생성기 (Version 1~4 Byte Mode · 오프라인 100% 스캔 가능)
// - Web Audio 실시간 효과음 엔진 (박수 · 팡파르 · 딩동댕 · 드럼롤 · 별도장 · POS 결제음)
import { supabase } from './supabase';

export const HAESUNG_DEPARTMENTS = [
  {
    id: 'infant',
    name: '유아부',
    ageLabel: '0~4세',
    roomName: '2층 유아부실',
    accent: '#F59E0B',
    badgeBg: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    classes: ['사랑반', '기쁨반', '평안반']
  },
  {
    id: 'kinder',
    name: '유치부',
    ageLabel: '5~7세',
    roomName: '2층 유치부실',
    accent: '#0D9488',
    badgeBg: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    classes: ['믿음반', '소망반', '사랑반', '은혜반']
  },
  {
    id: 'elementary',
    name: '유초등부',
    ageLabel: '초1~6',
    roomName: '3층 교육관',
    accent: '#2563EB',
    badgeBg: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
    classes: ['1-2학년반', '3-4학년반', '5-6학년반']
  }
];

export const ALLERGY_PRESETS = ['우유', '견과류', '땅콩', '달걀', '복숭아', '밀가루', '갑각류', '대두'];

export const TALENT_RULES = [
  { key: 'attend', label: '예배 출석', amount: 10 },
  { key: 'bible', label: '성경책 지참', amount: 5 },
  { key: 'memory', label: '말씀 암송', amount: 10 },
  { key: 'mission', label: '가정 미션', amount: 10 },
  { key: 'friend', label: '새친구 전도', amount: 30 }
];

export const DEFAULT_POS_BOOTHS = [
  {
    id: 'booth_snack',
    name: '간식 코너',
    items: [
      { id: 'it_1', name: '떡볶이 컵', price: 20, stock: 40 },
      { id: 'it_2', name: '솜사탕 / 팝콘', price: 15, stock: 50 },
      { id: 'it_3', name: '슬러시 · 주스', price: 10, stock: 60 },
      { id: 'it_4', name: '과자 꾸러미', price: 25, stock: 35 }
    ]
  },
  {
    id: 'booth_stationery',
    name: '문구 · 완구점',
    items: [
      { id: 'it_5', name: '캐릭터 스티커팩', price: 15, stock: 45 },
      { id: 'it_6', name: '색연필 · 볼펜 세트', price: 30, stock: 30 },
      { id: 'it_7', name: '키링 · 지비츠', price: 35, stock: 25 },
      { id: 'it_8', name: '보드게임 · 레고 미니', price: 80, stock: 12 }
    ]
  },
  {
    id: 'booth_game',
    name: '미니게임 · 뽑기방',
    items: [
      { id: 'it_9', name: '행운의 캡슐 뽑기 1회', price: 20, stock: 100 },
      { id: 'it_10', name: '링던지기 도전권', price: 10, stock: 100 },
      { id: 'it_11', name: '인생네컷 포토부스', price: 25, stock: 60 }
    ]
  }
];

export const DEFAULT_QUIZ_BANK = [
  {
    id: 'qz_1',
    question: '하나님이 천지를 창조하실 때 첫째 날에 만드신 것은 무엇일까요?',
    options: ['해와 달과 별', '빛', '바다와 육지', '아담과 하와'],
    answerIdx: 1,
    ref: '창세기 1:3'
  },
  {
    id: 'qz_2',
    question: '물맷돌 하나로 거인 골리앗을 이긴 믿음의 소년은 누구일까요?',
    options: ['요셉', '모세', '다윗', '다니엘'],
    answerIdx: 2,
    ref: '사무엘상 17:49'
  },
  {
    id: 'qz_3',
    question: '예수님이 보리떡 5개와 물고기 2마리로 먹이신 사람은 몇 명(장정 기준)이었을까요?',
    options: ['500명', '1,000명', '5,000명', '10,000명'],
    answerIdx: 2,
    ref: '요한복음 6:10'
  },
  {
    id: 'qz_4',
    question: '사자 굴에 던져졌지만 하나님이 사자의 입을 막아 지켜주신 선지자는?',
    options: ['다니엘', '요나', '엘리야', '이사야'],
    answerIdx: 0,
    ref: '다니엘 6:22'
  },
  {
    id: 'qz_5',
    question: '예수님을 보기 위해 돌무화과나무 위로 올라간 세리장의 이름은?',
    options: ['바울', '삭개오', '베드로', '마태'],
    answerIdx: 1,
    ref: '누가복음 19:4'
  }
];

export const DEFAULT_EVENTS = [
  {
    id: 'ev_christmas',
    slug: 'christmas',
    title: '2026 성탄 감사 축하예배',
    date: '2026-12-25',
    location: '해성교회 2층 교육관 · 본당',
    theme: '기쁘다 구주 오셨네!',
    budget: 500000,
    expenses: [],
    registrations: []
  },
  {
    id: 'ev_vbs',
    slug: 'vbs_2027',
    title: '2027 여름성경학교 (VBS)',
    date: '2027-07-24',
    location: '해성교회 전 교육관',
    theme: '하나님 나라의 용사들!',
    budget: 1500000,
    expenses: [],
    registrations: []
  },
  {
    id: 'ev_talent',
    slug: 'talent_market',
    title: '상반기 달란트 시장 페스티벌',
    date: '2027-05-16',
    location: '해성교회 교육관 앞마당',
    theme: '기쁨으로 나누는 달란트 축제',
    budget: 600000,
    expenses: [],
    registrations: []
  }
];

export const ACTIVE_DEPT_STORAGE_KEY = 'haesung_active_dept_v1';
export const ACTIVE_INVITE_SLUG_KEY = 'haesung_active_invite_slug';
export const WORSHIP_LIVE_BC_NAME = 'haesung_worship_live_bc_v4';
export const WORSHIP_LIVE_RT_NAME = 'haesung_worship_live_rt_v4';

export function getDeptMeta(deptId) {
  return HAESUNG_DEPARTMENTS.find((d) => d.id === deptId) || HAESUNG_DEPARTMENTS[1];
}

// 부서별 저장 키 분리 (유치부 kinder는 기존 레거시 키와 100% 하위 호환)
export function getDeptScopedKey(baseKey, deptId = 'kinder') {
  if (!deptId || deptId === 'kinder') return baseKey;
  return `${baseKey}__${deptId}`;
}

export function getNextGenStateKey(deptId = 'kinder') {
  return `haesung_nextgen_state_v1_${deptId}`;
}

export function getCloudRecordKey(deptId = 'kinder') {
  return `haesung_nextgen_v1_${deptId}`;
}

export function getNearestSundayStr(baseDate = new Date()) {
  const d = new Date(baseDate);
  const diff = d.getDay(); // 0=일요일
  d.setDate(d.getDate() - diff);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createEmptyDeptState(deptId = 'kinder') {
  const meta = getDeptMeta(deptId);
  const sunday = getNearestSundayStr();
  return {
    deptId,
    updatedAt: '',
    pinHash: '',
    weekly: {
      date: sunday,
      title: '',
      scripture: '',
      memoryVerse: '',
      preacher: '',
      familyQuestion: '',
      notice: ''
    },
    children: [],
    attendance: {}, // { 'YYYY-MM-DD': { childId: { present, bible, memory, mission, friend, pickupBy, pickupAt } } }
    talentLedger: [], // [{ id, childId, childName, delta, reason, boothName, date, createdAt }]
    posBooths: DEFAULT_POS_BOOTHS.map((b) => ({ ...b, items: b.items.map((it) => ({ ...it })) })),
    activeCalls: [], // [{ id, childId, childName, badgeNo, roomName, msg, calledAt }]
    visitations: [], // [{ id, childId, childName, date, teacher, note, createdAt }]
    quizzes: DEFAULT_QUIZ_BANK.map((q) => ({ ...q })),
    flashcards: [
      { id: 'fc_1', title: '하나님이 만드신 세상', sub: '창세기 1장 1절', emoji: '🌍', bg: '#0F766E' },
      { id: 'fc_2', title: '예수님은 나의 좋은 목자', sub: '시편 23편 1절', emoji: '🐑', bg: '#2563EB' },
      { id: 'fc_3', title: '서로 사랑해요', sub: '요한복음 13장 34절', emoji: '❤️', bg: '#E11D48' },
      { id: 'fc_4', title: '항상 기뻐해요 · 감사해요', sub: '데살로니가전서 5장 16-18절', emoji: '🌟', bg: '#D97706' }
    ],
    parentMissions: [], // [{ id, week, childId, childName, parentName, memoryDone, prayerLine, photoDataUrl, approved, createdAt }]
    events: DEFAULT_EVENTS.map((e) => ({ ...e, expenses: [...e.expenses], registrations: [...e.registrations] })),
    meta: { roomName: meta.roomName }
  };
}

// 간단한 결정적 PIN 해시 (교사 잠금용)
export function hashTeacherPin(pin) {
  const raw = `haesung_pin_2026::${String(pin || '').trim()}`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `pin_${(h >>> 0).toString(16)}`;
}

// =====================================================================
// 로컬 + Supabase shared_qt 클라우드 자동 동기화 엔진 (별도 테이블 생성 불필요!)
// =====================================================================
export function loadLocalDeptState(deptId = 'kinder') {
  const fallback = createEmptyDeptState(deptId);
  try {
    const raw = localStorage.getItem(getNextGenStateKey(deptId));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      ...fallback,
      ...parsed,
      deptId,
      weekly: { ...fallback.weekly, ...(parsed.weekly || {}) },
      children: Array.isArray(parsed.children) ? parsed.children : [],
      attendance: parsed.attendance && typeof parsed.attendance === 'object' ? parsed.attendance : {},
      talentLedger: Array.isArray(parsed.talentLedger) ? parsed.talentLedger : [],
      posBooths: Array.isArray(parsed.posBooths) && parsed.posBooths.length > 0 ? parsed.posBooths : fallback.posBooths,
      activeCalls: Array.isArray(parsed.activeCalls) ? parsed.activeCalls : [],
      visitations: Array.isArray(parsed.visitations) ? parsed.visitations : [],
      quizzes: Array.isArray(parsed.quizzes) && parsed.quizzes.length > 0 ? parsed.quizzes : fallback.quizzes,
      flashcards: Array.isArray(parsed.flashcards) && parsed.flashcards.length > 0 ? parsed.flashcards : fallback.flashcards,
      parentMissions: Array.isArray(parsed.parentMissions) ? parsed.parentMissions : [],
      events: Array.isArray(parsed.events) && parsed.events.length > 0 ? parsed.events : fallback.events
    };
  } catch (_) {
    return fallback;
  }
}

export function saveLocalDeptState(deptId, state) {
  const key = getNextGenStateKey(deptId);
  const stamped = { ...state, deptId, updatedAt: state.updatedAt || new Date().toISOString() };
  try {
    localStorage.setItem(key, JSON.stringify(stamped));
    window.dispatchEvent(new CustomEvent('haesung:nextgen-updated', { detail: { deptId } }));
    return true;
  } catch (_) {
    // 모바일 Safari QuotaExceededError 자동 방어: 미션 사진 데이터URL만 경량화해 재시도
    try {
      const slim = {
        ...stamped,
        parentMissions: Array.isArray(stamped.parentMissions)
          ? stamped.parentMissions.slice(0, 15).map((m) => ({ ...m, photoDataUrl: '' }))
          : []
      };
      localStorage.setItem(key, JSON.stringify(slim));
      window.dispatchEvent(new CustomEvent('haesung:nextgen-updated', { detail: { deptId, trimmed: true } }));
      return true;
    } catch (__) {
      return false;
    }
  }
}

export function isCompactMobileViewport() {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

export async function fetchCloudDeptState(deptId = 'kinder') {
  if (!supabase) return null;
  try {
    const cloudKey = getCloudRecordKey(deptId);
    const { data, error } = await supabase
      .from('shared_qt')
      .select('video_id')
      .eq('date', cloudKey)
      .maybeSingle();
    if (error || !data?.video_id) return null;
    const parsed = JSON.parse(data.video_id);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

export async function pushCloudDeptState(deptId = 'kinder', state) {
  if (!supabase || !state) return false;
  try {
    const cloudKey = getCloudRecordKey(deptId);
    const safeState = {
      ...state,
      deptId,
      updatedAt: state.updatedAt || new Date().toISOString(),
      // 클라우드 용량 안전: 최근 미션 사진은 최대 25건 유지
      parentMissions: Array.isArray(state.parentMissions) ? state.parentMissions.slice(0, 25) : []
    };
    const { error } = await supabase
      .from('shared_qt')
      .upsert([{ date: cloudKey, video_id: JSON.stringify(safeState) }]);
    return !error;
  } catch (_) {
    return false;
  }
}

// 기존 KindergartenAttendance(유치부 출석부) 데이터 자동 탐지 & 가져오기
export function discoverLegacyAttendanceChildren() {
  const found = [];
  const seenNames = new Set();
  const candidateKeys = [
    'haesung_kinder_students_v1',
    'kindergarten_students',
    'kindergarten_attendance_students',
    'haesung_attendance_v1',
    'haesung_students_v1'
  ];

  // localStorage 키 전체 스캔하여 아동 배열이 들어있는 레거시 데이터도 안전하게 탐지
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /kinder|child|student|attend/i.test(k) && !k.startsWith('haesung_nextgen_')) {
        if (!candidateKeys.includes(k)) candidateKeys.push(k);
      }
    }
  } catch (_) {}

  candidateKeys.forEach((key) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.students)
        ? parsed.students
        : Array.isArray(parsed?.children)
        ? parsed.children
        : [];
      arr.forEach((item, idx) => {
        const name = String(item?.name || item?.studentName || '').trim();
        if (!name || seenNames.has(name)) return;
        seenNames.add(name);
        found.push({
          id: item.id || `ch_imp_${Date.now()}_${idx}`,
          code: String(found.length + 1).padStart(2, '0'),
          name,
          className: String(item.className || item.class || item.group || '믿음반'),
          birthday: String(item.birthday || item.birth || ''),
          parentName: String(item.parentName || item.parent || ''),
          parentPhone: String(item.parentPhone || item.phone || ''),
          allergies: Array.isArray(item.allergies) ? item.allergies : [],
          memo: String(item.memo || item.note || ''),
          talentBalance: Number(item.talent || item.talentBalance || 0)
        });
      });
    } catch (_) {}
  });
  return found;
}

// =====================================================================
// 달란트 계산 · 생일자 · 2주 이상 장기결석 분석 헬퍼
// =====================================================================
export function getChildTalentBalance(child, ledger = []) {
  const base = Number(child?.talentBalance || 0);
  if (!Array.isArray(ledger) || ledger.length === 0) return base;
  const fromLedger = ledger
    .filter((tx) => tx.childId === child.id)
    .reduce((sum, tx) => sum + (Number(tx.delta) || 0), 0);
  return Math.max(0, base + fromLedger);
}

export function getMonthBirthdays(children = [], monthNum = new Date().getMonth() + 1) {
  return (children || []).filter((c) => {
    const b = String(c.birthday || '').trim();
    const m = b.match(/(?:\d{4}[-./])?(\d{1,2})[-./](\d{1,2})/);
    if (!m) return false;
    return Number(m[1]) === Number(monthNum);
  });
}

export function getConsecutiveAbsentChildren(children = [], attendance = {}, refSundayStr = getNearestSundayStr(), minWeeks = 2) {
  const sundays = [];
  const base = new Date(`${refSundayStr}T00:00:00`);
  for (let i = 0; i < 6; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() - i * 7);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (attendance[key] && Object.keys(attendance[key]).length > 0) {
      sundays.push(key);
    }
  }
  if (sundays.length < minWeeks) return [];

  const results = [];
  (children || []).forEach((child) => {
    let absentStreak = 0;
    for (const sKey of sundays) {
      const rec = attendance[sKey]?.[child.id];
      if (rec?.present) break;
      absentStreak += 1;
    }
    if (absentStreak >= minWeeks) {
      results.push({ child, absentWeeks: absentStreak, lastCheckedDate: sundays[0] });
    }
  });
  return results.sort((a, b) => b.absentWeeks - a.absentWeeks);
}

// =====================================================================
// 예배 자막·송출(HaesungWorshipLive) & 주보/공과 실시간 교차 통신 버스
// =====================================================================
function dispatchWorshipLivePacket(bcMsg, rtEvent, rtPayload) {
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel(WORSHIP_LIVE_BC_NAME);
      bc.postMessage(bcMsg);
      setTimeout(() => { try { bc.close(); } catch (_) {} }, 120);
    } catch (_) {}
  }

  if (supabase && rtEvent) {
    try {
      const ch = supabase.channel(WORSHIP_LIVE_RT_NAME);
      ch.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          ch.send({ type: 'broadcast', event: rtEvent, payload: rtPayload }).catch?.(() => {});
          setTimeout(() => { try { supabase.removeChannel(ch); } catch (_) {} }, 600);
        }
      });
    } catch (_) {}
  }
}

export function sendParentCallToWorshipLive({ deptName, roomName, badgeNo, childName }) {
  const numPart = badgeNo ? `${badgeNo}번 ` : '';
  const text = `[${deptName} 보호자 호출] ${numPart}${childName} 어린이 보호자님, ${roomName}로 잠시 와주세요.`;
  const payload = { active: true, text, speed: 13, source: 'nextgen_parent_call', ts: Date.now() };
  dispatchWorshipLivePacket({ type: 'PARENT_CALL_ALERT', payload }, 'parent_call_alert', payload);
  return text;
}

export function clearParentCallFromWorshipLive() {
  const payload = { active: false, text: '', speed: 14, source: 'nextgen_parent_call', ts: Date.now() };
  dispatchWorshipLivePacket({ type: 'PARENT_CALL_ALERT', payload }, 'parent_call_alert', payload);
}

export function pushInteractiveSlideToWorshipLive({ header, text, sub = '', accentColor = '#FDE047', bgGradStops = ['#0F172A', '#1E3A8A', '#0F172A'], image = '' }) {
  const slide = {
    id: `nextgen_live_${Date.now()}`,
    header: String(header || ''),
    text: String(text || ''),
    sub: String(sub || ''),
    ...(image ? { image } : {})
  };
  const style = {
    bgType: 'gradient',
    bgGradType: 'linear',
    bgGradAngle: 145,
    bgGradStops,
    isLight: false,
    textColor: '#FFFFFF',
    accentColor,
    fontSize: 58,
    headerSize: 28,
    subSize: 24,
    textAlign: 'center',
    verticalAlign: 'center',
    fontId: 'pretendard'
  };
  const payload = { slide, style, ts: Date.now() };
  dispatchWorshipLivePacket({ type: 'PUSH_INTERACTIVE_SLIDE', payload }, 'push_interactive_slide', payload);
}

// 주일 1-패스 통합 동기화: 주보 + 공과 + 예배 자막·송출 큐시트 동시 반영!
export function syncWeeklyOnePassToAllModules(deptId, weekly, birthdays = []) {
  const meta = getDeptMeta(deptId);
  const juboKey = getDeptScopedKey('haesung_jubo_studio_v1', deptId);

  // 1) 주보 스튜디오 동기화
  try {
    const prevJubo = JSON.parse(localStorage.getItem(juboKey) || '{}');
    const bNames = birthdays.map((b) => b.name).join(', ');
    const nextJubo = {
      ...prevJubo,
      date: weekly.date || prevJubo.date || '',
      sermonTitle: weekly.title || prevJubo.sermonTitle || '',
      title: weekly.title || prevJubo.title || '',
      bibleVerse: weekly.scripture || prevJubo.bibleVerse || '',
      scripture: weekly.scripture || prevJubo.scripture || '',
      preacher: weekly.preacher || prevJubo.preacher || '',
      memoryVerse: weekly.memoryVerse || prevJubo.memoryVerse || '',
      familyQuestion: weekly.familyQuestion || prevJubo.familyQuestion || '',
      birthdayNames: bNames || prevJubo.birthdayNames || '',
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(juboKey, JSON.stringify(nextJubo));
    // 기본 주보 키에도 동시 반영(kinder 외 부서에서도 열었을 때 최신 내용 확인 가능)
    if (deptId === 'kinder') {
      localStorage.setItem('haesung_jubo_studio_v1', JSON.stringify(nextJubo));
    }
  } catch (_) {}

  // 2) 예배 자막·송출 큐시트에 주일 말씀·암송·생일축하 3장 큐시트 자동 전송
  const slides = [];
  if (weekly.title || weekly.scripture) {
    slides.push({
      id: `op_word_${Date.now()}`,
      header: `${meta.name} 주일 말씀 · ${weekly.date || ''}`,
      text: weekly.title || '주일 말씀',
      sub: [weekly.scripture, weekly.preacher].filter(Boolean).join(' · ')
    });
  }
  if (weekly.memoryVerse) {
    slides.push({
      id: `op_mem_${Date.now() + 1}`,
      header: '이달의 암송 말씀',
      text: weekly.memoryVerse,
      sub: `${meta.name} 다 함께 외쳐요!`
    });
  }
  if (weekly.familyQuestion) {
    slides.push({
      id: `op_fam_${Date.now() + 2}`,
      header: '가정에서 함께 나눠요',
      text: weekly.familyQuestion,
      sub: '주중 가정 연계 미션'
    });
  }
  if (birthdays.length > 0) {
    slides.push({
      id: `op_bday_${Date.now() + 3}`,
      header: '이달의 생일 축하해요!',
      text: birthdays.map((b) => b.name).join(' · '),
      sub: '하나님의 사랑 안에 쑥쑥 자라나길 축복합니다'
    });
  }

  if (slides.length > 0) {
    const cue = {
      id: `cue_onepass_${deptId}_${Date.now()}`,
      type: 'title',
      title: `[1-패스] ${meta.name} ${weekly.date || ''} 말씀·암송·생일`,
      slides
    };
    dispatchWorshipLivePacket({ type: 'ADD_ART_CUE', cue }, null, null);
  }

  window.dispatchEvent(new Event('storage'));
  return { syncedSlides: slides.length, juboKey };
}

// =====================================================================
// Web Audio 인터랙티브 효과음 (예배 퀴즈 · 별도장 · 룰렛 · 달란트 POS 결제)
// =====================================================================
export function playKidsSfx(kind = 'ding') {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const now = ctx.currentTime;

    const tone = (freq, start, dur, type = 'triangle', gainVal = 0.22) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      g.gain.setValueAtTime(0.001, now + start);
      g.gain.exponentialRampToValueAtTime(gainVal, now + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };

    if (kind === 'ding' || kind === 'correct') {
      tone(523.25, 0, 0.22, 'triangle', 0.26);
      tone(659.25, 0.14, 0.22, 'triangle', 0.26);
      tone(783.99, 0.28, 0.45, 'triangle', 0.28);
    } else if (kind === 'fanfare' || kind === 'birthday') {
      tone(523.25, 0, 0.15, 'sawtooth', 0.14);
      tone(659.25, 0.12, 0.15, 'sawtooth', 0.14);
      tone(783.99, 0.24, 0.18, 'sawtooth', 0.16);
      tone(1046.5, 0.38, 0.65, 'triangle', 0.28);
    } else if (kind === 'stamp' || kind === 'pop') {
      tone(220, 0, 0.12, 'sine', 0.3);
      tone(660, 0.06, 0.18, 'triangle', 0.22);
    } else if (kind === 'pos') {
      tone(880, 0, 0.12, 'sine', 0.22);
      tone(1318.5, 0.1, 0.28, 'sine', 0.24);
    } else if (kind === 'drumroll') {
      for (let i = 0; i < 12; i++) {
        tone(110 + (i % 2) * 28, i * 0.065, 0.06, 'triangle', 0.16 + i * 0.01);
      }
      tone(523.25, 0.82, 0.4, 'triangle', 0.26);
    } else if (kind === 'alert') {
      tone(784, 0, 0.18, 'sine', 0.22);
      tone(1046.5, 0.2, 0.32, 'sine', 0.22);
    }

    setTimeout(() => { try { ctx.close(); } catch (_) {} }, 1500);
  } catch (_) {}
}

// =====================================================================
// 0-의존성 ISO/IEC 18004 QR 코드 생성기 (Version 1~4, Byte Mode, EC Level L)
// - 외부 API/npm 없이 100% 오프라인 동작 · 스마트폰/POS 카메라로 실제 스캔 가능!
// =====================================================================
const QR_GF_EXP = new Uint8Array(512);
const QR_GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    QR_GF_EXP[i] = x;
    QR_GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
})();

function qrGfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
}

function qrRsGenPoly(ecCount) {
  let poly = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= qrGfMul(poly[j], QR_GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function qrRsCompute(dataBytes, ecCount) {
  const gen = qrRsGenPoly(ecCount);
  const res = new Array(ecCount).fill(0);
  for (let i = 0; i < dataBytes.length; i++) {
    const factor = dataBytes[i] ^ res.shift();
    res.push(0);
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        res[j] ^= qrGfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

// EC Level L capacities (1-block versions 1~4: up to 78 UTF-8 bytes)
const QR_VERSIONS_L = [
  { ver: 1, size: 21, dataCw: 19, ecCw: 7, align: [] },
  { ver: 2, size: 25, dataCw: 34, ecCw: 10, align: [6, 18] },
  { ver: 3, size: 29, dataCw: 55, ecCw: 15, align: [6, 22] },
  { ver: 4, size: 33, dataCw: 80, ecCw: 20, align: [6, 26] }
];

// Format info bits for EC Level L (01) + Mask 0..7 (precomputed BCH(15,5) ^ 0x5412)
const QR_FORMAT_L = [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976];

export function generateQrMatrix(text) {
  const utf8 = Array.from(new TextEncoder().encode(String(text || 'HS')));
  const spec = QR_VERSIONS_L.find((v) => utf8.length + 2 <= v.dataCw) || QR_VERSIONS_L[QR_VERSIONS_L.length - 1];
  const bytes = utf8.slice(0, spec.dataCw - 2);

  // Bitstream: Mode 0100 (Byte) + 8-bit length + payload + terminator + padding
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  bytes.forEach((b) => pushBits(b, 8));
  pushBits(0, Math.min(4, spec.dataCw * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataCw.push(b);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCw.length < spec.dataCw) {
    dataCw.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  const ecCw = qrRsCompute(dataCw, spec.ecCw);
  const allCw = [...dataCw, ...ecCw];

  const size = spec.size;
  const grid = Array.from({ length: size }, () => new Int8Array(size)); // 0=empty, 1=dark, -1=light
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  const setMod = (r, c, dark, isFunc = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = dark ? 1 : -1;
    if (isFunc) reserved[r][c] = 1;
  };

  // Finder patterns + separators
  const drawFinder = (tr, tc) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = tr + dr;
        const c = tc + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const isDark =
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setMod(r, c, isDark, true);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setMod(6, i, i % 2 === 0, true);
    setMod(i, 6, i % 2 === 0, true);
  }

  // Alignment pattern (Version 2~4)
  if (spec.align.length >= 2) {
    const ac = spec.align[1];
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const isDark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
        setMod(ac + dr, ac + dc, isDark, true);
      }
    }
  }

  // Reserve format info areas + dark module
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = 1;
    reserved[size - 1 - i][8] = 1;
  }
  setMod(size - 8, 8, true, true);

  // Place data bits in zig-zag columns (using Mask 0: (r + c) % 2 === 0)
  const maskId = 0;
  let bitIdx = 0;
  const totalBits = allCw.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (reserved[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (allCw[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        const masked = (r + c) % 2 === 0 ? bit ^ 1 : bit;
        grid[r][c] = masked ? 1 : -1;
      }
    }
  }

  // Write format info (EC Level L, Mask 0)
  const fmt = QR_FORMAT_L[maskId];
  for (let i = 0; i <= 5; i++) setMod(8, i, ((fmt >> (14 - i)) & 1) === 1, true);
  setMod(8, 7, ((fmt >> 8) & 1) === 1, true);
  setMod(8, 8, ((fmt >> 7) & 1) === 1, true);
  setMod(7, 8, ((fmt >> 6) & 1) === 1, true);
  for (let i = 0; i <= 5; i++) setMod(5 - i, 8, ((fmt >> (5 - i)) & 1) === 1, true);

  for (let i = 0; i < 8; i++) setMod(8, size - 1 - i, ((fmt >> i) & 1) === 1, true);
  for (let i = 0; i < 7; i++) setMod(size - 7 + i, 8, ((fmt >> (14 - i)) & 1) === 1, true);

  return grid.map((row) => Array.from(row, (v) => v === 1));
}

export function qrMatrixToSvgMarkup(text, sizePx = 128, fg = '#111827', bg = '#FFFFFF') {
  const mat = generateQrMatrix(text);
  const n = mat.length;
  const quiet = 2;
  const total = n + quiet * 2;
  const rects = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mat[r][c]) rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/><g fill="${fg}">${rects.join('')}</g></svg>`;
}
