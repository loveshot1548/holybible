// src/pages/HaesungAdminHub.js
// 해성교회 통합 사역 운영·보고 허브 Pro v4 (Executive Ministry OS)
// - HaesungPortalCore(computeLiveTelemetry) 완전 동기화 -> 출석·헌금·심방·달란트·포탈행사·공과 실데이터 100% 반영
// - 회의록 STT(16밴드 파형·일시정지·구간태그·음성파일) -> 안건/과제/주보공지 구조화 + 드래그앤드롭 실행 칸반
// - 통합 사역 캘린더 (직접일정 · 포탈행사 · 공과 · 원아생일 · 마감과제 5종 자동 취합 + 카테고리 필터)
// - 공식 결재 보고서 (전자 직인 결재선 · 월별 추이 SVG 차트 · 반별/월별 실데이터 결산표 · A4 공문서 인쇄 · 카톡 보고)
// - 말씀·공과 딥리서치 (연령/목적 프리셋 · 한글 구조화 카드 · 아카이브 보관 · 주보/예배송출창 1클릭 배포)
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Compass,
  Copy,
  Download,
  FileText,
  GripVertical,
  HeartHandshake,
  LayoutGrid,
  Loader2,
  Menu,
  Mic,
  Monitor,
  Pause,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Users,
  Wand2,
  X
} from 'lucide-react';
import {
  JUBO_AUTO_APPLY_EVENT,
  getUpcomingSundayIso
} from '../components/JuboAutomationEngine';
import {
  runDeepSermonResearch,
  runDeepSermonResearchWithAI
} from '../components/JuboModularEngine';
import {
  ATT_KEY,
  ATT_LEGACY_KEY,
  JUBO_KEY,
  SHARED_BIRTHDAYS_KEY,
  PLATFORM_KEY,
  PLATFORM_LEGACY_V3,
  GEMINI_KEY_STORAGE,
  ENV_GEMINI_KEY,
  SYNC_EVENT,
  loadJsonSafe,
  saveJsonSafe,
  broadcastHaesungSync,
  computeLiveTelemetry,
  appendNewsToJuboStudio,
  refineKoreanChurchTranscript,
  analyzeTeacherSttWithGemini,
  transcribeAndAnalyzeAudioWithGemini,
  formatKRW,
  formatDuration,
  calcDDay
} from '../components/HaesungPortalCore';

const MEETINGS_KEY = 'haesung_meeting_minutes_v1';
const TASKS_KEY = 'haesung_admin_tasks_v2';
const EVENTS_KEY = 'haesung_events_calendar_v1';
const APPROVALS_KEY = 'haesung_report_approvals_v2';
const REPORT_NOTES_KEY = 'haesung_report_notes_v1';
const RESEARCH_ARCHIVE_KEY = 'haesung_research_archive_v1';
const CURRICULUM_KEY = 'haesung_curriculum_lessons_v3';
const LOUNGE_KEY = 'haesung_lounge_items_v1';
const WORSHIP_CUES_KEY = 'haesung_worship_live_cues_v4';
const WORSHIP_BC_NAME = 'haesung_worship_live_bc_v4';

const DEFAULT_TEACHERS = [
  '정하성', '조봉화', '홍정미', '서원영', '이미란', '김수연',
  '박선미', '김혜영', '양세은', '박지영', '이승희', '양윤서', '신지은', '이예은'
];

const RESEARCH_HIDDEN_KEYS = new Set(['themeKey', 'engine', 'id', 'createdAt', 'updatedAt']);

const RESEARCH_KEY_ORDER = [
  'themeName',
  'summary',
  'coreMessage',
  'coreTheme',
  'bigIdea',
  'background',
  'historicalContext',
  'context',
  'matchedOriginalWords',
  'wordStudy',
  'keywords',
  'lessonScript',
  'kidsStory',
  'storytelling',
  'illustration',
  'kidsQuestions',
  'questions',
  'discussionQuestions',
  'activities',
  'activityIdeas',
  'materials',
  'parentLetter',
  'parentTip',
  'familyQuestion',
  'homeMission',
  'familyMission',
  'homePrayer',
  'prayer',
  'closingPrayer',
  'artPrompts'
];

const RESEARCH_KEY_LABELS = {
  title: '설교 · 공과 주제',
  verse: '핵심 성경 본문',
  themeName: '핵심 말씀 테마',
  summary: '전체 핵심 요약',
  coreMessage: '핵심 신학 메시지 (Big Idea)',
  coreTheme: '핵심 신학 메시지',
  bigIdea: '핵심 메시지 (Big Idea)',
  background: '성경 역사 · 문화적 배경',
  historicalContext: '성경 역사 · 문화적 배경',
  context: '본문 문맥 해석',
  matchedOriginalWords: '성경 원어 보물 단어',
  keywords: '핵심 단어 · 원어 포인트',
  wordStudy: '원어 · 핵심어 풀이',
  lessonScript: '유치부 설교 · 공과 진행 흐름',
  kidsStory: '유치부 눈높이 설교 스토리',
  storytelling: '유치부 스토리텔링 흐름',
  illustration: '어린이 비유 · 예화',
  kidsQuestions: '어린이 눈높이 3단계 질문',
  questions: '분반 나눔 질문',
  discussionQuestions: '소그룹 · 분반 질문',
  activities: '2부 공과 · 놀이 활동 아이디어',
  activityIdeas: '2부 공과 · 놀이 활동',
  materials: '추천 준비물',
  parentLetter: '학부모 가정 안내 편지',
  familyQuestion: '가정 나눔 질문',
  homeMission: '주간 가정 연계 미션',
  familyMission: '가정 연계 신앙 미션',
  parentTip: '학부모 안내 한마디',
  homePrayer: '가정 축복 기도문',
  prayer: '마무리 축복 기도문',
  closingPrayer: '마무리 기도문',
  artPrompts: 'AI 일러스트 · 색칠공부 프롬프트'
};

const ART_PROMPT_LABELS = {
  storybook: { title: '동화책 수채화', badge: '주보 · 표지용' },
  magazine: { title: '3D 클레이 매거진', badge: '세로 카드 · 포스터용' },
  coloring: { title: '어린이 색칠공부 도안', badge: '2부 공과 활동지용' }
};

function labelResearchKey(k) {
  return RESEARCH_KEY_LABELS[k] || String(k).replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').trim();
}

function getOrderedResearchEntries(data) {
  if (!data || typeof data !== 'object') return [];
  return Object.entries(data)
    .filter(([k, v]) => {
      if (RESEARCH_HIDDEN_KEYS.has(k)) return false;
      if (v === null || v === undefined || v === '') return false;
      if (Array.isArray(v) && v.length === 0) return false;
      if (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0) return false;
      return true;
    })
    .sort(([a], [b]) => {
      const ia = RESEARCH_KEY_ORDER.indexOf(a);
      const ib = RESEARCH_KEY_ORDER.indexOf(b);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
}

function formatOriginalWordText(item) {
  if (!item || typeof item !== 'object') return String(item || '');
  const lang = item.lang ? `[${item.lang}] ` : '';
  const orig = item.orig || item.word || '';
  const sound = item.sound ? ` (${item.sound})` : '';
  const kor = item.kor || item.meaning || '';
  return `${lang}${orig}${sound}${kor ? ` — ${kor}` : ''}`.trim();
}

function formatResearchValuePlain(k, v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) {
    return v
      .map((item) => {
        if (typeof item === 'string') return `• ${item}`;
        if (k === 'matchedOriginalWords' || (item && (item.orig || item.sound || item.kor))) {
          return `• ${formatOriginalWordText(item)}`;
        }
        return `• ${Object.entries(item || {}).map(([sk, sv]) => `${labelResearchKey(sk)}: ${sv}`).join(' / ')}`;
      })
      .join('\n');
  }
  if (typeof v === 'object') {
    if (k === 'artPrompts') {
      return Object.entries(v)
        .filter(([, pv]) => Boolean(pv))
        .map(([pk, pv]) => `[${ART_PROMPT_LABELS[pk]?.title || pk}]\n${pv}`)
        .join('\n\n');
    }
    return Object.entries(v)
      .filter(([, sv]) => Boolean(sv))
      .map(([sk, sv]) => `${labelResearchKey(sk)}: ${Array.isArray(sv) ? sv.join(', ') : String(sv)}`)
      .join('\n');
  }
  return String(v);
}

function parseMeetingSmart(rawText, teachers) {
  const cleaned = refineKoreanChurchTranscript(rawText);
  const lines = String(cleaned || '')
    .split(/\n+|(?<=[.!?다요])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);

  const decisions = [];
  const tasks = [];
  const notices = [];

  lines.forEach((ln) => {
    const matchedTeacher = teachers.find((nm) => ln.includes(nm)) || '미지정';
    const isUrgent = /긴급|오늘까지|당장|꼭|필수/.test(ln);
    const isHigh = /내일|토요일|발주|리허설|인쇄|심방/.test(ln);
    if (/확정|결정|하기로|진행합니다|예정입니다|\[결정\]/.test(ln)) decisions.push(ln.replace(/^\[결정\]\s*/, ''));
    if (/주보|공지|안내|광고|\[주보공지\]/.test(ln)) notices.push(ln.replace(/^\[주보공지\]\s*/, ''));
    if (/맡아|담당|준비|발주|연락|심방|포장|제작|확인|부탁|\[할일\]/.test(ln) || matchedTeacher !== '미지정') {
      tasks.push({
        id: `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: ln.replace(/^\[(안건|결정|할일|주보공지)\]\s*/, '').slice(0, 80),
        assignee: matchedTeacher,
        priority: isUrgent ? '긴급' : isHigh ? '높음' : '보통',
        dueDate: getUpcomingSundayIso(),
        status: 'todo'
      });
    }
  });

  return {
    cleaned,
    summary: lines.slice(0, 3).join('\n'),
    decisions: decisions.length ? decisions : lines.slice(0, 2),
    juboNotice: notices[0] || decisions[0] || '',
    tasks
  };
}

// 보고서 내장용 미니 월별 출석·헌금 SVG 차트 (인쇄 호환)
function MiniReportTrendSvg({ monthlyStats = [], isDark = false }) {
  const rows = (monthlyStats || []).map((m, idx) => ({
    label: m.label || `${m.month ?? idx + 1}월`,
    stu: Number(m.avgStudent ?? m.avgPresent ?? m.students ?? 0),
    off: Number(m.offering ?? m.totalOffering ?? 0)
  }));
  if (!rows.length) return null;

  const W = 640;
  const H = 150;
  const padL = 28;
  const padR = 36;
  const padT = 16;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxStu = Math.max(10, ...rows.map((r) => r.stu)) * 1.15;
  const maxOff = Math.max(50000, ...rows.map((r) => r.off)) * 1.15;
  const stepX = plotW / rows.length;
  const barW = Math.min(20, Math.max(10, stepX * 0.44));

  const pts = rows.map((r, i) => ({
    ...r,
    cx: padL + stepX * i + stepX / 2,
    bh: (r.stu / maxStu) * plotH,
    by: padT + plotH - (r.stu / maxStu) * plotH,
    ly: padT + plotH - (r.off / maxOff) * plotH
  }));

  const offPts = pts.filter((p) => p.off > 0);
  const lineD = offPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.ly.toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
      {[0, 0.5, 1].map((r, i) => {
        const y = padT + plotH * (1 - r);
        return (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y} y2={y} stroke={isDark ? 'rgba(148,163,184,0.14)' : 'rgba(120,113,108,0.12)'} strokeDasharray={r === 0 ? undefined : '3 3'} />
            <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill={isDark ? '#64748B' : '#78716C'} fontFamily="monospace">{Math.round(maxStu * r)}</text>
            <text x={W - padR + 5} y={y + 3} textAnchor="start" fontSize="8.5" fill={isDark ? '#64748B' : '#78716C'} fontFamily="monospace">{r === 0 ? '0' : `${Math.round((maxOff * r) / 10000)}만`}</text>
          </g>
        );
      })}
      {pts.map((p, i) => (
        <g key={i}>
          <rect x={p.cx - barW / 2} y={p.by} width={barW} height={Math.max(2, p.bh)} rx="4" fill={isDark ? '#E58D75' : '#F29E85'} opacity="0.88" />
          <text x={p.cx} y={H - 7} textAnchor="middle" fontSize="9" fontWeight="700" fill={isDark ? '#94A3B8' : '#57514C'}>{p.label}</text>
        </g>
      ))}
      {lineD && <path d={lineD} fill="none" stroke={isDark ? '#7DAEF0' : '#292524'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {offPts.map((p, i) => (
        <circle key={i} cx={p.cx} cy={p.ly} r="3" fill={isDark ? '#7DAEF0' : '#FFFFFF'} stroke={isDark ? '#FFFFFF' : '#292524'} strokeWidth="1.8" />
      ))}
    </svg>
  );
}

export default function HaesungAdminHub({ isDarkMode, setActiveScreen, setIsSidebarOpen, onBack }) {
  const isDark = Boolean(isDarkMode);
  const [activeTab, setActiveTab] = useState('meetings'); // 'meetings' | 'calendar' | 'reports' | 'research'
  const [meetingSubTab, setMeetingSubTab] = useState('doc'); // 'doc' | 'kanban'

  // 저장 스토어
  const [meetings, setMeetings] = useState(() => loadJsonSafe(MEETINGS_KEY, []));
  const [tasks, setTasks] = useState(() => loadJsonSafe(TASKS_KEY, []));
  const [customEvents, setCustomEvents] = useState(() => loadJsonSafe(EVENTS_KEY, []));
  const [approvals, setApprovals] = useState(() => loadJsonSafe(APPROVALS_KEY, {}));
  const [reportNotes, setReportNotes] = useState(() => loadJsonSafe(REPORT_NOTES_KEY, {}));
  const [researchArchive, setResearchArchive] = useState(() => loadJsonSafe(RESEARCH_ARCHIVE_KEY, []));
  const [refreshTick, setRefreshTick] = useState(0);
  const [toast, setToast] = useState('');

  const mainScrollRef = useRef(null);
  const hubBackupInputRef = useRef(null);

  const handleExportHubBackup = () => {
    const payload = {
      version: 4,
      exportedAt: new Date().toISOString(),
      meetings,
      tasks,
      customEvents,
      approvals,
      reportNotes,
      researchArchive
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `해성운영허브_백업_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify('운영 허브 전체 데이터 JSON 백업 완료!');
  };

  const handleImportHubBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const p = JSON.parse(String(reader.result || ''));
        if (Array.isArray(p.meetings)) setMeetings(p.meetings);
        if (Array.isArray(p.tasks)) setTasks(p.tasks);
        if (Array.isArray(p.customEvents)) setCustomEvents(p.customEvents);
        if (p.approvals && typeof p.approvals === 'object') setApprovals(p.approvals);
        if (p.reportNotes && typeof p.reportNotes === 'object') setReportNotes(p.reportNotes);
        if (Array.isArray(p.researchArchive)) setResearchArchive(p.researchArchive);
        notify('운영 허브 JSON 백업 복원 완료!');
      } catch (_) {
        notify('올바른 운영 허브 백업 파일이 아닙니다.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2600);
  }, []);

  useEffect(() => { saveJsonSafe(MEETINGS_KEY, meetings); }, [meetings]);
  useEffect(() => { saveJsonSafe(TASKS_KEY, tasks); }, [tasks]);
  useEffect(() => { saveJsonSafe(EVENTS_KEY, customEvents); }, [customEvents]);
  useEffect(() => { saveJsonSafe(APPROVALS_KEY, approvals); }, [approvals]);
  useEffect(() => { saveJsonSafe(REPORT_NOTES_KEY, reportNotes); }, [reportNotes]);
  useEffect(() => { saveJsonSafe(RESEARCH_ARCHIVE_KEY, researchArchive); }, [researchArchive]);

  useEffect(() => {
    const onSync = () => setRefreshTick((n) => n + 1);
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  // 10개 페이지 실데이터 통합 텔레메트리 (computeLiveTelemetry 기반 - 0명/0원 버그 완전 해결)
  const linked = useMemo(() => {
    const att = loadJsonSafe(ATT_KEY, null) || loadJsonSafe(ATT_LEGACY_KEY, null);
    const jubo = loadJsonSafe(JUBO_KEY, null);
    const sharedBdays = loadJsonSafe(SHARED_BIRTHDAYS_KEY, []);
    const platform = loadJsonSafe(PLATFORM_KEY, null) || loadJsonSafe(PLATFORM_LEGACY_V3, null);
    const portalEvents = Array.isArray(platform?.events) ? platform.events : [];
    const lessons = loadJsonSafe(CURRICULUM_KEY, []);
    const lounge = loadJsonSafe(LOUNGE_KEY, []);

    const telemetry = computeLiveTelemetry(att, jubo, sharedBdays, portalEvents);
    const teacherNames =
      telemetry.teacherRows.length > 0
        ? telemetry.teacherRows.map((t) => t.name).filter(Boolean)
        : DEFAULT_TEACHERS;

    const latestLesson = Array.isArray(lessons) && lessons.length > 0 ? lessons[0] : null;
    const lessonMats = Array.isArray(latestLesson?.materials) ? latestLesson.materials : [];
    const lessonDone = lessonMats.filter((m) => m && (m.done || m.checked)).length;
    const lessonPct = lessonMats.length ? Math.round((lessonDone / lessonMats.length) * 100) : latestLesson ? 100 : 0;

    return {
      telemetry,
      att,
      jubo,
      lessons: Array.isArray(lessons) ? lessons : [],
      latestLesson,
      lessonPct,
      portalEvents,
      loungeCount: Array.isArray(lounge) ? lounge.length : 0,
      teacherNames,
      latestWeekIso: telemetry.latestWeek?.iso || getUpcomingSundayIso()
    };
  }, [refreshTick]);

  const { telemetry } = linked;

  const goScreen = (id) => {
    if (typeof setActiveScreen === 'function') setActiveScreen(id);
    else window.dispatchEvent(new CustomEvent('app:navigate', { detail: { screen: id } }));
  };

  // =====================================================================
  // TAB 1: 회의록 STT (16밴드 파형 · 일시정지 · 구간태그 · AI 분석) + 드래그 칸반
  // =====================================================================
  const [mDate, setMDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mTitle, setMTitle] = useState(() => `${new Date().getMonth() + 1}월 유치부 교사 월례회`);
  const [mType, setMType] = useState('월례회');
  const [checkedTeachers, setCheckedTeachers] = useState([]);
  const [rawMemo, setRawMemo] = useState('');
  const [parsedResult, setParsedResult] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [micBars, setMicBars] = useState(() => new Array(16).fill(10));
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [meetingSearch, setMeetingSearch] = useState('');
  const [expandedMeetingId, setExpandedMeetingId] = useState('');

  // 칸반 상태
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('보통');
  const [newTaskDue, setNewTaskDue] = useState(() => getUpcomingSundayIso());
  const [taskAssigneeFilter, setTaskAssigneeFilter] = useState('전체');
  const [dragTaskId, setDragTaskId] = useState('');
  const [dragOverCol, setDragOverCol] = useState('');

  const recRef = useRef(null);
  const isRecRef = useRef(false);
  const isPauseRef = useRef(false);
  const timerRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const streamRef = useRef(null);
  const audioFileRef = useRef(null);

  const stopRecording = useCallback(() => {
    isRecRef.current = false;
    isPauseRef.current = false;
    setIsRecording(false);
    setIsPaused(false);
    setMicBars(new Array(16).fill(10));
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    try { recRef.current?.stop(); } catch (_) {}
    try { audioCtxRef.current?.close(); } catch (_) {}
    try { streamRef.current?.getTracks().forEach((t) => t.stop()); } catch (_) {}
    audioCtxRef.current = null;
    streamRef.current = null;
  }, []);

  useEffect(() => () => stopRecording(), [stopRecording]);

  const startOrStopRecording = async () => {
    if (isRecording) {
      stopRecording();
      notify('녹음이 종료되었습니다.');
      return;
    }
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) return notify('이 브라우저는 실시간 음성 인식을 지원하지 않습니다. [녹음파일]을 이용해 주세요.');

    isRecRef.current = true;
    isPauseRef.current = false;
    setIsRecording(true);
    setIsPaused(false);
    setRecSec(0);

    timerRef.current = setInterval(() => {
      if (!isPauseRef.current) setRecSec((s) => s + 1);
    }, 1000);

    const rec = new SR();
    rec.lang = 'ko-KR';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      if (isPauseRef.current) return;
      let chunk = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) chunk += `${refineKoreanChurchTranscript(ev.results[i][0].transcript.trim())} `;
      }
      if (chunk.trim()) setRawMemo((prev) => `${prev}${prev ? '\n' : ''}${chunk.trim()}`);
    };
    rec.onend = () => {
      if (isRecRef.current && !isPauseRef.current) {
        setTimeout(() => {
          if (isRecRef.current && !isPauseRef.current) {
            try { rec.start(); } catch (_) {}
          }
        }, 180);
      }
    };
    recRef.current = rec;
    try { rec.start(); } catch (_) {}

    // 16밴드 실시간 마이크 파형
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          const ctx = new AC();
          const an = ctx.createAnalyser();
          an.fftSize = 64;
          ctx.createMediaStreamSource(stream).connect(an);
          const arr = new Uint8Array(an.frequencyBinCount);
          audioCtxRef.current = ctx;
          const tick = () => {
            if (!isPauseRef.current) {
              an.getByteFrequencyData(arr);
              setMicBars(Array.from({ length: 16 }, (_, b) => Math.max(10, Math.min(100, Math.round(((arr[b] || 0) / 255) * 100)))));
            } else {
              setMicBars(new Array(16).fill(10));
            }
            rafRef.current = requestAnimationFrame(tick);
          };
          tick();
        }
      }
    } catch (_) {}
    notify('실시간 회의 STT 녹음을 시작합니다.');
  };

  const togglePauseRec = () => {
    if (!isRecording) return;
    const next = !isPaused;
    isPauseRef.current = next;
    setIsPaused(next);
    try {
      if (next) recRef.current?.stop();
      else recRef.current?.start();
    } catch (_) {}
  };

  const handleUploadAudioFile = async (file) => {
    if (!file) return;
    const apiKey = localStorage.getItem(GEMINI_KEY_STORAGE) || ENV_GEMINI_KEY || '';
    if (!apiKey) {
      notify('녹음파일 자동 STT는 포탈 [설정]에서 무료 Gemini API 키를 1회 등록하면 바로 동작합니다.');
      return;
    }
    setIsAnalyzing(true);
    try {
      const res = await transcribeAndAnalyzeAudioWithGemini(
        apiKey,
        file,
        mDate,
        mTitle,
        linked.teacherNames,
        telemetry.studentRows.map((s) => s.name)
      );
      setRawMemo(res.cleanedTranscript || '');
      const localParsed = parseMeetingSmart(res.cleanedTranscript || '', linked.teacherNames);
      setParsedResult({
        ...localParsed,
        summary: res.kakaoNotice || localParsed.summary,
        juboNotice: res.juboDigest || localParsed.juboNotice,
        tasks:
          Array.isArray(res.actionItems) && res.actionItems.length
            ? res.actionItems.map((a, idx) => ({
                id: `tsk_${Date.now()}_${idx}`,
                title: a.title,
                assignee: a.assignee || '미지정',
                priority: a.priority || '보통',
                dueDate: getUpcomingSundayIso(),
                status: 'todo'
              }))
            : localParsed.tasks
      });
      notify(`[${file.name}] 음성 STT 변환 및 안건·할일 추출 완료!`);
    } catch (err) {
      notify(`음성 변환 실패: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleStructureMeeting = async (useAi = false) => {
    if (!rawMemo.trim()) return notify('회의 녹음 원문이나 메모를 먼저 입력해 주세요.');
    setIsAnalyzing(true);
    try {
      const apiKey = localStorage.getItem(GEMINI_KEY_STORAGE) || ENV_GEMINI_KEY || '';
      if (useAi && apiKey) {
        const res = await analyzeTeacherSttWithGemini(
          apiKey,
          rawMemo,
          mDate,
          mTitle,
          linked.teacherNames,
          telemetry.studentRows.map((s) => s.name)
        );
        const localBase = parseMeetingSmart(res.cleanedTranscript || rawMemo, linked.teacherNames);
        setParsedResult({
          ...localBase,
          summary: res.kakaoNotice || localBase.summary,
          juboNotice: res.juboDigest || localBase.juboNotice,
          tasks:
            Array.isArray(res.actionItems) && res.actionItems.length
              ? res.actionItems.map((a, idx) => ({
                  id: `tsk_${Date.now()}_${idx}`,
                  title: a.title,
                  assignee: a.assignee || '미지정',
                  priority: a.priority || '보통',
                  dueDate: getUpcomingSundayIso(),
                  status: 'todo'
                }))
              : localBase.tasks
        });
        notify('AI 정밀 회의록 구조화 완료!');
      } else {
        const local = parseMeetingSmart(rawMemo, linked.teacherNames);
        setParsedResult(local);
        notify(`안건 ${local.decisions.length}건 · 실행과제 ${local.tasks.length}건 자동 구조화 완료!`);
      }
    } catch (_) {
      const local = parseMeetingSmart(rawMemo, linked.teacherNames);
      setParsedResult(local);
      notify('로컬 정밀 파서로 구조화 완료');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveMeeting = () => {
    if (!mTitle.trim()) return notify('회의 제목을 입력해 주세요.');
    const auto = parsedResult || parseMeetingSmart(rawMemo, linked.teacherNames);
    const entry = {
      id: `mtg_${Date.now()}`,
      date: mDate,
      title: mTitle.trim(),
      type: mType,
      attendees: checkedTeachers,
      rawMemo: rawMemo.trim(),
      summary: auto.summary,
      decisions: auto.decisions,
      juboNotice: auto.juboNotice,
      taskCount: auto.tasks.length,
      createdAt: new Date().toISOString()
    };
    setMeetings((prev) => [entry, ...prev]);
    if (auto.tasks.length > 0) setTasks((prev) => [...auto.tasks, ...prev]);
    setExpandedMeetingId(entry.id);
    notify(`회의록 저장 및 실행과제 ${auto.tasks.length}건 칸반 자동 등록 완료!`);
  };

  const pushNoticeToJubo = (text) => {
    const clean = String(text || '').trim();
    if (!clean) return notify('주보에 반영할 공지 내용이 없습니다.');
    const ok = appendNewsToJuboStudio(clean);
    if (!ok) {
      const cur = loadJsonSafe(JUBO_KEY, {}) || {};
      const prevArr = Array.isArray(cur.news) ? cur.news : [];
      const nextArr = [...prevArr, clean];
      const prevNews = String(cur.newsText || cur.announcements || '').trim();
      const nextNews = prevNews ? `${prevNews}\n- ${clean}` : `- ${clean}`;
      saveJsonSafe(JUBO_KEY, { ...cur, news: nextArr, newsText: nextNews, announcements: nextNews });
    }
    broadcastHaesungSync('admin-meeting-to-jubo');
    window.dispatchEvent(new CustomEvent(JUBO_AUTO_APPLY_EVENT));
    notify('주보 스튜디오 소식란에 즉시 반영되었습니다!');
  };

  const copyMeetingKakao = async (m) => {
    const txt = [
      `[해성교회 유치부 ${m.type} 회의록]`,
      `일시: ${m.date} · 제목: ${m.title}`,
      `참석(${m.attendees?.length || 0}명): ${(m.attendees || []).join(', ') || '미체크'}`,
      '',
      '■ 확정 안건',
      ...(m.decisions || []).map((d, i) => `${i + 1}. ${d}`),
      m.juboNotice ? `\n■ 주보 공지\n- ${m.juboNotice}` : ''
    ].join('\n');
    try {
      await navigator.clipboard.writeText(txt);
      notify('카톡 공유용 회의록 복사 완료!');
    } catch (_) {}
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return notify('과제 내용을 입력해 주세요.');
    setTasks((prev) => [
      {
        id: `tsk_${Date.now()}`,
        title: newTaskTitle.trim(),
        assignee: newTaskAssignee || '미지정',
        priority: newTaskPriority,
        dueDate: newTaskDue,
        status: 'todo'
      },
      ...prev
    ]);
    setNewTaskTitle('');
    notify('실행 과제가 추가되었습니다.');
  };

  const filteredMeetings = useMemo(() => {
    const q = meetingSearch.trim().toLowerCase();
    if (!q) return meetings;
    return meetings.filter((m) =>
      [m.title, m.type, m.rawMemo, ...(m.decisions || [])].some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [meetings, meetingSearch]);

  const filteredTasks = useMemo(
    () => (taskAssigneeFilter === '전체' ? tasks : tasks.filter((t) => t.assignee === taskAssigneeFilter)),
    [tasks, taskAssigneeFilter]
  );

  // =====================================================================
  // TAB 2: 통합 사역 일정표 (5개 실데이터 소스 자동 취합 + 카테고리 필터)
  // =====================================================================
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth() + 1);
  const [selectedDayIso, setSelectedDayIso] = useState(() => getUpcomingSundayIso());
  const [calFilter, setCalFilter] = useState('전체'); // '전체' | '일정표' | '포탈행사' | '공과' | '생일' | '마감'
  const [evDate, setEvDate] = useState(() => getUpcomingSundayIso());
  const [evTime, setEvTime] = useState('10:50');
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState('행사');
  const [evOwner, setEvOwner] = useState('');
  const [evPlace, setEvPlace] = useState('2층 유치부실');

  const unifiedMonthEvents = useMemo(() => {
    const ym = `${calYear}-${String(calMonth).padStart(2, '0')}`;
    const list = [];
    customEvents.forEach((e) => {
      if (String(e.date || '').startsWith(ym)) list.push({ ...e, source: '일정표', dot: '#292524', targetScreen: null });
    });
    linked.portalEvents.forEach((e) => {
      if (String(e.date || '').startsWith(ym)) {
        list.push({
          id: `pe_${e.id}`,
          date: e.date,
          time: e.time || '10:50',
          title: e.title,
          type: '포탈행사',
          owner: e.owner || '운영팀',
          place: e.location || '유치부실',
          source: '포탈행사',
          dot: '#C95C42',
          targetScreen: 'haesungPlatform'
        });
      }
    });
    linked.lessons.forEach((l) => {
      if (String(l.lesson_date || '').startsWith(ym)) {
        list.push({
          id: `ls_${l.id}`,
          date: l.lesson_date,
          time: '11:20',
          title: `[공과] ${l.unit_label || ''} ${l.title}`.trim(),
          type: '공과',
          owner: l.updated_by || '전도사님',
          place: '유치부 분반',
          source: '공과',
          dot: '#4A7EC2',
          targetScreen: 'haesungPlatform'
        });
      }
    });
    telemetry.studentRows.forEach((s) => {
      const m = String(s.birthday || '').match(/(\d{1,2})\D+(\d{1,2})/);
      if (m && Number(m[1]) === calMonth) {
        const iso = `${ym}-${String(Number(m[2])).padStart(2, '0')}`;
        list.push({
          id: `bd_${s.id}`,
          date: iso,
          time: '생일',
          title: `${s.name} 어린이 생일 (${s.className || '유치부'})`,
          type: '생일',
          owner: '담임교사',
          place: '유치부실',
          source: '생일',
          dot: '#E11D48',
          targetScreen: 'kindergartenAttendance'
        });
      }
    });
    tasks.forEach((t) => {
      if (t.status !== 'done' && String(t.dueDate || '').startsWith(ym)) {
        list.push({
          id: `td_${t.id}`,
          date: t.dueDate,
          time: '마감',
          title: `[과제] ${t.title}`,
          type: '마감',
          owner: t.assignee || '미지정',
          place: '회의 과제',
          source: '마감',
          dot: '#D97706',
          targetScreen: null
        });
      }
    });
    const sorted = list.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return calFilter === '전체' ? sorted : sorted.filter((x) => x.source === calFilter);
  }, [calYear, calMonth, customEvents, linked.portalEvents, linked.lessons, telemetry.studentRows, tasks, calFilter]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(calYear, calMonth - 1, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth, 0).getDate();
    const todayIso = new Date().toISOString().slice(0, 10);
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayItems = unifiedMonthEvents.filter((e) => e.date === iso);
      cells.push({ day: d, iso, items: dayItems, isToday: iso === todayIso });
    }
    return cells;
  }, [calYear, calMonth, unifiedMonthEvents]);

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!evTitle.trim()) return notify('일정 제목을 입력해 주세요.');
    setCustomEvents((prev) => [
      { id: `ev_${Date.now()}`, date: evDate, time: evTime, title: evTitle.trim(), type: evType, owner: evOwner || '미지정', place: evPlace },
      ...prev
    ]);
    setSelectedDayIso(evDate);
    setEvTitle('');
    notify('통합 사역 일정표에 등록되었습니다.');
  };

  // =====================================================================
  // TAB 3: 공식 결재 보고서 (전자 직인 + 실데이터 월별/반별 결산표 + 메모)
  // =====================================================================
  const [reportPeriod, setReportPeriod] = useState('weekly');
  const [approvalRolesStr, setApprovalRolesStr] = useState('작성, 부감, 부장, 지도교역자, 담임목사');
  const approvalRoles = useMemo(
    () => approvalRolesStr.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 6),
    [approvalRolesStr]
  );

  const reportKey = `${reportPeriod}_${linked.latestWeekIso}`;
  const curApprovals = approvals[reportKey] || {};
  const approvedCount = approvalRoles.filter((r) => Boolean(curApprovals[r])).length;

  const toggleApprovalStamp = (role) => {
    const stamped = Boolean(curApprovals[role]);
    const nextMap = { ...curApprovals, [role]: stamped ? '' : new Date().toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' }) };
    setApprovals((prev) => ({ ...prev, [reportKey]: nextMap }));
    notify(stamped ? `[${role}] 전자 결재 취소` : `[${role}] 전자 결재 승인 완료`);
  };

  const activeMonthlyRows = useMemo(
    () => (telemetry.monthlyStats || []).filter((m) => (m.avgStudent || 0) > 0 || (m.offering || 0) > 0),
    [telemetry.monthlyStats]
  );

  const handleCopyKakaoReport = async () => {
    const label = reportPeriod === 'weekly' ? '주간' : reportPeriod === 'monthly' ? '월간' : '분기';
    const recentStu = telemetry.latestWeek ? `${telemetry.latestWeek.sP}명 (${telemetry.latestWeek.sRate}%)` : `주평균 ${telemetry.avgStudentPresent}명 (${telemetry.overallStudentRate}%)`;
    const msg = [
      `[해성교회 유치부 ${label} 사역 결재 보고서]`,
      `기준일: ${linked.latestWeekIso} · 결재: ${approvedCount}/${approvalRoles.length}`,
      `- 학생 출석: ${recentStu} / 재적 ${telemetry.regularCount}명`,
      `- 교사 출석: ${telemetry.latestWeek ? `${telemetry.latestWeek.tP}명` : `${telemetry.overallTeacherRate}%`} / 총 ${telemetry.teacherCount}명`,
      `- ${telemetry.targetYear}년 누적 헌금: ${formatKRW(telemetry.totalOfferingYear)} (주평균 ${formatKRW(telemetry.avgWeeklyOffering)})`,
      `- 심방 필요(3주 연속 결석): ${telemetry.careStudents.length}명${telemetry.careStudents.length ? ` (${telemetry.careStudents.map((s) => s.name).join(', ')})` : ''}`,
      `- 금주 공과: ${linked.latestLesson ? `${linked.latestLesson.unit_label || ''} ${linked.latestLesson.title}` : telemetry.jubo.sermonTitle || '미등록'}`,
      reportNotes[reportKey]?.trim() ? `\n■ 사역 보고 · 기도제목\n${reportNotes[reportKey].trim()}` : ''
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(msg);
      notify('카톡 결재 보고서가 복사되었습니다.');
    } catch (_) {
      notify('복사 실패');
    }
  };

  // =====================================================================
  // TAB 4: 말씀 · 공과 딥 리서치 & 다채널 배포 (주보 · 송출창 · 아카이브)
  // =====================================================================
  const [resTitle, setResTitle] = useState(() => telemetry.jubo.sermonTitle || linked.latestLesson?.title || '내 생명의 주인은 하나님이에요!');
  const [resVerse, setResVerse] = useState(() => telemetry.jubo.sermonVerse || linked.latestLesson?.scripture_ref || '예레미야 29장 11절');
  const [resMemory, setResMemory] = useState(() => telemetry.jubo.chantVerse || linked.latestLesson?.memory_verse || '');
  const [resFocus, setResFocus] = useState('유치부 눈높이 설교·활동');
  const [researchData, setResearchData] = useState(null);
  const [isResearching, setIsResearching] = useState(false);
  const [showApiKeyBox, setShowApiKeyBox] = useState(false);
  const [geminiKeyDraft, setGeminiKeyDraft] = useState(() => localStorage.getItem(GEMINI_KEY_STORAGE) || '');
  const hasGeminiKey = Boolean((localStorage.getItem(GEMINI_KEY_STORAGE) || ENV_GEMINI_KEY || '').trim());

  const handleSaveGeminiKey = () => {
    const clean = geminiKeyDraft.trim();
    if (clean) {
      localStorage.setItem(GEMINI_KEY_STORAGE, clean);
      notify('Gemini AI 키 저장 완료! 이제 정밀 AI 딥리서치·회의록 분석이 활성화됩니다.');
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
      notify('저장된 API 키를 해제하고 로컬 분석 모드로 전환했습니다.');
    }
    setShowApiKeyBox(false);
  };

  const handleRunResearch = async () => {
    if (!resTitle.trim()) return notify('설교 제목을 입력해 주세요.');
    setIsResearching(true);
    try {
      const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || ENV_GEMINI_KEY || '').trim();
      const focusPrompt = `${resMemory ? `${resMemory} ` : ''}[초점: ${resFocus}]`;
      const out = apiKey
        ? await runDeepSermonResearchWithAI(apiKey, resTitle, resVerse, focusPrompt)
        : runDeepSermonResearch(resTitle, resVerse, resMemory);
      setResearchData(out);
      const savedItem = {
        id: `res_${Date.now()}`,
        title: resTitle.trim(),
        verse: resVerse.trim(),
        focus: resFocus,
        data: out,
        createdAt: new Date().toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' })
      };
      setResearchArchive((prev) => {
        const deduped = prev.filter((x) => !(x.title === savedItem.title && x.focus === savedItem.focus));
        return [savedItem, ...deduped].slice(0, 15);
      });
      notify(out?.engine === 'local' ? '로컬 말씀·공과 리서치 완료 및 보관함 저장!' : 'AI 말씀·공과 딥리서치 완료 및 보관함 저장!');
    } catch (_) {
      const out = runDeepSermonResearch(resTitle, resVerse, resMemory);
      setResearchData(out);
      notify('로컬 딥리서치 완료!');
    } finally {
      setIsResearching(false);
    }
  };

  const pushResearchToWorshipLive = () => {
    if (!researchData) return;
    const ts = Date.now();
    const entries =
      typeof researchData === 'string'
        ? [{ header: resTitle, text: researchData.slice(0, 160), sub: resVerse }]
        : getOrderedResearchEntries(researchData)
            .filter(([k]) => k !== 'artPrompts')
            .slice(0, 5)
            .map(([k, v]) => ({
              header: `${resTitle} · ${labelResearchKey(k)}`,
              text: formatResearchValuePlain(k, v).slice(0, 160),
              sub: resVerse
            }));
    const newCue = {
      id: `cue_res_${ts}`,
      type: 'title',
      title: `[리서치] ${resTitle.slice(0, 22)}`,
      slides: entries.map((sl, i) => ({ id: `sres_${ts}_${i}`, ...sl }))
    };
    const existing = loadJsonSafe(WORSHIP_CUES_KEY, []);
    saveJsonSafe(WORSHIP_CUES_KEY, Array.isArray(existing) ? [...existing, newCue] : [newCue]);
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel(WORSHIP_BC_NAME);
        bc.postMessage({ type: 'ADD_ART_CUE', cue: newCue });
        bc.close();
      }
    } catch (_) {}
    notify(`[${resTitle}] 리서치 슬라이드 ${entries.length}장을 예배 송출창에 전송 완료!`);
  };

  // 포탈과 100% 통일된 고대비 웜-파스텔 디자인 토큰
  const ui = {
    page: isDark ? 'bg-[#0C0F16] text-[#F1F5F9]' : 'bg-[#FAF8F5] text-[#1F1C1A]',
    header: isDark ? 'bg-[#111520]/95 border-[#202736]' : 'bg-white/95 border-[#E6DFD6]',
    card: isDark ? 'bg-[#141925] border-[#232A38] text-[#F1F5F9]' : 'bg-white border-[#E6DFD6] text-[#1F1C1A] shadow-[0_2px_8px_rgba(80,65,50,0.04)]',
    inset: isDark ? 'bg-[#1A202E] border-[#2A3344]' : 'bg-[#F7F4EF] border-[#E8E1D8]',
    border: isDark ? 'border-[#232A38]' : 'border-[#E6DFD6]',
    muted: isDark ? 'text-[#94A3B8]' : 'text-[#6B6560]',
    input: isDark
      ? 'w-full min-w-0 h-9 px-3 rounded-xl text-[12.5px] bg-[#0E121A] border border-[#2D3648] text-[#F1F5F9] outline-none focus:border-[#F2A68D]'
      : 'w-full min-w-0 h-9 px-3 rounded-xl text-[12.5px] bg-white border border-[#DDD5CA] text-[#1F1C1A] outline-none focus:border-[#292524]',
    btnDark: isDark ? 'bg-[#F8FAFC] hover:bg-white text-[#0B0E14]' : 'bg-[#292524] hover:bg-[#1C1917] text-white shadow-xs',
    btnAccent: isDark ? 'bg-[#F29E85] hover:bg-[#F5B5A1] text-[#1C1412]' : 'bg-[#C95C42] hover:bg-[#B44D35] text-white shadow-[0_2px_6px_rgba(201,92,66,0.22)]',
    btnSoft: isDark ? 'bg-[#202736] hover:bg-[#2A3346] text-[#E2E8F0]' : 'bg-[#EFEAE3] hover:bg-[#E5DED4] text-[#3D3733]',
    btnGhost: isDark ? 'bg-[#141925] hover:bg-[#1C2230] border-[#2B3345] text-[#E2E8F0]' : 'bg-white hover:bg-[#F7F4EF] border-[#DDD5CA] text-[#3D3733]'
  };

  const openTasksCount = tasks.filter((t) => t.status !== 'done').length;
  const doneTasksCount = tasks.filter((t) => t.status === 'done').length;
  const taskProgressPct = tasks.length ? Math.round((doneTasksCount / tasks.length) * 100) : 0;

  return (
    <div
      style={{
        colorScheme: isDark ? 'dark' : 'light',
        fontFamily: "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', sans-serif"
      }}
      className={`h-[100dvh] w-full max-w-full flex flex-col overflow-hidden ${isDark ? 'dark' : ''} ${ui.page} antialiased break-keep`}
    >
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .hub-scroll { -webkit-overflow-scrolling: touch; }
        .hub-tabular { font-variant-numeric: tabular-nums; }
        @media (max-width: 767px) { .hub-root-inputs input, .hub-root-inputs select, .hub-root-inputs textarea { font-size: 16px; } }
        @media print {
          body * { visibility: hidden; }
          #haesung-report-print-area, #haesung-report-print-area * { visibility: visible; }
          #haesung-report-print-area { position: absolute; inset: 0; width: 100%; border: none !important; box-shadow: none !important; background: #fff !important; color: #111 !important; }
        }
      `}</style>

      {/* 1. 상단 고정 헤더 (포탈과 통일된 2단 네비게이션) */}
      <header className={`shrink-0 z-30 border-b backdrop-blur-md px-3 sm:px-6 pt-[max(0.45rem,env(safe-area-inset-top))] ${ui.header}`}>
        <div className="max-w-[1360px] h-11 mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {onBack && (
              <button type="button" onClick={onBack} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.btnGhost}`} aria-label="뒤로가기">
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            {typeof setIsSidebarOpen === 'function' && (
              <button type="button" onClick={() => setIsSidebarOpen(true)} className={`md:hidden w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.btnGhost}`} aria-label="메뉴">
                <Menu className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0 flex items-center gap-2">
              <h1 className="text-[14.5px] sm:text-[15.5px] font-black tracking-tight truncate">사역 운영 · 보고 허브</h1>
              <span className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold ${ui.btnSoft}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${telemetry.connectedAtt ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {telemetry.connectedAtt ? `재적 ${telemetry.regularCount} · 연평균 ${telemetry.overallStudentRate}%` : '실시간 연동'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <input ref={hubBackupInputRef} type="file" accept=".json,application/json" onChange={handleImportHubBackup} className="hidden" />
            <button type="button" onClick={handleExportHubBackup} className={`hidden sm:inline-flex w-8 h-8 rounded-lg border items-center justify-center cursor-pointer ${ui.btnGhost}`} title="운영 허브 JSON 백업">
              <Download className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => hubBackupInputRef.current?.click()} className={`hidden sm:inline-flex w-8 h-8 rounded-lg border items-center justify-center cursor-pointer ${ui.btnGhost}`} title="운영 허브 JSON 복원">
              <Upload className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => { setRefreshTick((n) => n + 1); notify('전 모듈 실시간 데이터 동기화 완료'); }} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btnGhost}`} title="데이터 새로고침">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => goScreen('haesungPlatform')} className={`hidden sm:inline-flex h-8 px-2.5 rounded-lg border text-[11.5px] font-bold items-center gap-1 cursor-pointer ${ui.btnGhost}`}>
              <LayoutGrid className="w-3.5 h-3.5" /> 유치부 포탈
            </button>
            <button type="button" onClick={() => goScreen('juboStudio')} className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}>
              <BookOpen className="w-3.5 h-3.5" /> 주보
            </button>
            <button type="button" onClick={() => goScreen('kindergartenAttendance')} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnAccent}`}>
              <ClipboardCheck className="w-3.5 h-3.5" /> 출석부
            </button>
          </div>
        </div>

        {/* PC/태블릿 서브 탭 바 */}
        <div className="hidden md:flex max-w-[1360px] mx-auto items-center justify-between gap-2 py-2 border-t border-black/5 dark:border-white/5">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'meetings', label: `회의록 · 실행 과제`, badge: openTasksCount, icon: Mic },
              { id: 'calendar', label: `통합 사역 일정`, badge: unifiedMonthEvents.length, icon: Calendar },
              { id: 'reports', label: `공식 결재 보고서`, badge: `${approvedCount}/${approvalRoles.length}`, icon: ClipboardCheck },
              { id: 'research', label: `말씀 · 공과 딥리서치`, badge: researchArchive.length || null, icon: Compass }
            ].map((tb) => {
              const Icon = tb.icon;
              const act = activeTab === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setActiveTab(tb.id)}
                  className={`h-8 px-3 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    act ? ui.btnDark : `${ui.muted} hover:bg-black/5 dark:hover:bg-white/5`
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tb.label}</span>
                  {tb.badge !== null && tb.badge !== 0 && (
                    <span className={`px-1.5 py-[1px] rounded-full text-[10px] font-mono font-bold ${act ? 'bg-white/20 text-white dark:bg-black/20 dark:text-black' : ui.btnSoft}`}>
                      {tb.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className={`text-[11px] font-mono hub-tabular ${ui.muted}`}>
            기준 주일 {linked.latestWeekIso} · 교사 {telemetry.teacherCount}명
          </div>
        </div>
      </header>

      {/* 2. 독립 스크롤 메인 워크스페이스 */}
      <main ref={mainScrollRef} className="hub-root-inputs flex-1 min-h-0 overflow-y-auto overscroll-contain hub-scroll px-3.5 sm:px-6 pt-4 pb-24 md:pb-10">
        <div className="max-w-[1360px] mx-auto space-y-4">
          {/* 전폭 6열 실시간 텔레메트리 커맨드 바 (실데이터 100% 반영) */}
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 hub-tabular">
            {[
              {
                label: '출석부 실집계',
                val: telemetry.latestWeek ? `${telemetry.latestWeek.sP}명 (${telemetry.latestWeek.sRate}%)` : `${telemetry.overallStudentRate}%`,
                sub: `연평균 ${telemetry.avgStudentPresent}명 · 교사 ${telemetry.overallTeacherRate}%`,
                screen: 'kindergartenAttendance',
                dot: '#EE9379'
              },
              {
                label: `${telemetry.targetYear} 누적 헌금`,
                val: formatKRW(telemetry.totalOfferingYear),
                sub: `주평균 ${formatKRW(telemetry.avgWeeklyOffering)}`,
                screen: 'kindergartenAttendance',
                dot: '#7DAEF0'
              },
              {
                label: '하나바이블 공과',
                val: linked.latestLesson ? `준비 ${linked.lessonPct}%` : '등록 필요',
                sub: linked.latestLesson?.title || '공과 페이지 연동',
                screen: 'haesungPlatform',
                dot: '#7CC9B0'
              },
              {
                label: '포탈 행사 · 심방',
                val: `행사 ${linked.portalEvents.length} · 심방 ${telemetry.careStudents.length}`,
                sub: telemetry.upcomingEvent ? `${telemetry.upcomingEvent.title}` : '일정 확인',
                screen: 'haesungPlatform',
                dot: '#E11D48'
              },
              {
                label: '예배 자막 · 송출',
                val: '4화면 방송실',
                sub: '송출창 · 폰 리모컨',
                screen: 'haesungWorshipLive',
                dot: '#D97706'
              },
              {
                label: '학생 · 청년 라운지',
                val: `피드 ${linked.loungeCount}건`,
                sub: '청년 대화장 이동',
                screen: 'haesungLounge',
                dot: '#8B5CF6'
              }
            ].map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => goScreen(c.screen)}
                className={`group p-3 rounded-2xl border text-left cursor-pointer transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C95C42]/50 min-w-0 ${ui.card}`}
              >
                <div className="flex items-center justify-between gap-1 text-[10.5px] font-bold">
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.dot }} />
                    <span className={`truncate ${ui.muted}`}>{c.label}</span>
                  </span>
                  <ArrowUpRight className="w-3 h-3 opacity-40 group-hover:opacity-100 shrink-0" />
                </div>
                <div className="text-[14px] sm:text-[14.5px] font-mono font-black mt-1 truncate">{c.val}</div>
                <div className={`text-[10.5px] mt-0.5 truncate ${ui.muted}`}>{c.sub}</div>
              </button>
            ))}
          </section>

          {/* =============================================================== */}
          {/* TAB 1: 회의록 STT · 안건 구조화 · 드래그앤드롭 실행 칸반          */}
          {/* =============================================================== */}
          {activeTab === 'meetings' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className={`p-1 rounded-xl border inline-flex gap-1 ${ui.card}`}>
                  <button type="button" onClick={() => setMeetingSubTab('doc')} className={`h-8 px-3 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${meetingSubTab === 'doc' ? ui.btnDark : ui.muted}`}>
                    <FileText className="w-3.5 h-3.5" /> 회의록 작성 · STT
                  </button>
                  <button type="button" onClick={() => setMeetingSubTab('kanban')} className={`h-8 px-3 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${meetingSubTab === 'kanban' ? ui.btnDark : ui.muted}`}>
                    <LayoutGrid className="w-3.5 h-3.5" /> 실행 과제 보드 ({openTasksCount})
                  </button>
                </div>

                <div className="flex items-center gap-2.5 text-[11.5px] font-mono hub-tabular">
                  <span className={ui.muted}>과제 완료율</span>
                  <div className={`w-24 h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-[#EDE6DC]'}`}>
                    <div className="h-full rounded-full bg-gradient-to-r from-[#F29E85] to-[#C95C42] transition-all duration-300" style={{ width: `${taskProgressPct}%` }} />
                  </div>
                  <span className="font-black">{taskProgressPct}% ({doneTasksCount}/{tasks.length})</span>
                </div>
              </div>

              {meetingSubTab === 'doc' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* 좌측 7열: 회의록 STT 스튜디오 */}
                  <section className={`lg:col-span-7 p-4 sm:p-5 rounded-2xl border space-y-3.5 ${ui.card}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-[15px] font-black">회의록 작성 · 실시간 STT</h2>
                        <p className={`text-[11.5px] mt-0.5 ${ui.muted}`}>녹음하거나 메모를 입력하면 확정 안건 · 담당자별 실행 과제 · 주보 공지로 자동 분리됩니다.</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-black hub-tabular ${isRecording ? (isPaused ? 'bg-amber-500 text-white' : 'bg-rose-600 text-white') : ui.btnSoft}`}>
                        {isRecording ? `${isPaused ? 'PAUSED' : 'REC'} ${formatDuration(recSec)}` : 'STANDBY'}
                      </span>
                    </div>

                    {/* 16밴드 실시간 마이크 파형 */}
                    <div className={`h-11 px-4 rounded-xl border flex items-center justify-center gap-1.5 ${ui.inset}`}>
                      {micBars.map((val, idx) => (
                        <div key={idx} className={`w-1.5 rounded-full transition-all duration-75 ${isRecording && !isPaused ? 'bg-[#C95C42]' : isDark ? 'bg-slate-600' : 'bg-[#D6CEC3]'}`} style={{ height: `${Math.max(16, val)}%` }} />
                      ))}
                    </div>

                    {/* 녹음 컨트롤 4버튼 */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button type="button" onClick={startOrStopRecording} className={`h-9 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${isRecording ? 'bg-rose-600 hover:bg-rose-700 text-white' : ui.btnDark}`}>
                        {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                        {isRecording ? '녹음 종료' : '실시간 녹음'}
                      </button>
                      <button type="button" disabled={!isRecording} onClick={togglePauseRec} className={`h-9 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 ${ui.btnGhost}`}>
                        {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        {isPaused ? '이어서' : '일시정지'}
                      </button>
                      <input ref={audioFileRef} type="file" accept="audio/*,.m4a,.mp3,.wav,.webm" onChange={(e) => { handleUploadAudioFile(e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
                      <button type="button" onClick={() => audioFileRef.current?.click()} className={`h-9 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnGhost}`}>
                        <Upload className="w-3.5 h-3.5" /> 녹음파일 STT
                      </button>
                      <button type="button" onClick={() => { setRawMemo(''); setParsedResult(null); }} className={`h-9 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnSoft}`}>
                        <X className="w-3.5 h-3.5" /> 초기화
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} className={`${ui.input} sm:col-span-4 font-mono`} />
                      <input type="text" value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="회의 제목" className={`${ui.input} sm:col-span-5 font-bold`} />
                      <select value={mType} onChange={(e) => setMType(e.target.value)} className={`${ui.input} sm:col-span-3 font-bold`}>
                        <option value="월례회">월례회</option>
                        <option value="주간기도회">주간기도회</option>
                        <option value="행사기획">행사기획</option>
                        <option value="임원회의">임원회의</option>
                      </select>
                    </div>

                    {/* 참석 교사 체크 */}
                    <div className={`p-3 rounded-xl border space-y-2 ${ui.inset}`}>
                      <div className="flex items-center justify-between text-[11.5px] font-bold">
                        <span className="inline-flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> 참석 교사 ({checkedTeachers.length}/{linked.teacherNames.length}명)</span>
                        <button type="button" onClick={() => setCheckedTeachers(checkedTeachers.length === linked.teacherNames.length ? [] : [...linked.teacherNames])} className="text-[11px] font-black text-[#C95C42] dark:text-[#F29E85] hover:underline cursor-pointer">
                          {checkedTeachers.length === linked.teacherNames.length ? '전체 해제' : '전원 출석'}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {linked.teacherNames.map((nm) => {
                          const on = checkedTeachers.includes(nm);
                          return (
                            <button
                              key={nm}
                              type="button"
                              onClick={() => setCheckedTeachers((prev) => (on ? prev.filter((x) => x !== nm) : [...prev, nm]))}
                              className={`h-7 px-2.5 rounded-lg border text-[11.5px] font-bold cursor-pointer transition-colors ${
                                on ? ui.btnDark + ' border-transparent' : ui.btnGhost
                              }`}
                            >
                              {on ? `✓ ${nm}` : nm}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 라이브 구간 태그 */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10.5px] font-bold ${ui.muted}`}>구간 태그:</span>
                      {['안건', '결정', '할일', '주보공지'].map((tg) => (
                        <button
                          key={tg}
                          type="button"
                          onClick={() => setRawMemo((prev) => `${prev}${prev ? '\n' : ''}[${tg}] `)}
                          className={`h-6 px-2 rounded-md border text-[10.5px] font-bold cursor-pointer ${ui.btnGhost}`}
                        >
                          + [{tg}]
                        </button>
                      ))}
                      {!rawMemo.trim() && (
                        <button
                          type="button"
                          onClick={() => setRawMemo('[결정] 12월 20일 성탄 발표회 리허설을 12시 30분에 진행하기로 확정했습니다.\n[할일] 김혜영 선생님이 간식과 성탄 선물 포장을 맡아주시기로 했습니다.\n[주보공지] 다음 주보 공지에 발표회 의상(흰 상의) 안내를 넣어주세요.')}
                          className="ml-auto h-6 px-2 rounded-md text-[10.5px] font-bold text-[#C95C42] dark:text-[#F29E85] hover:underline cursor-pointer"
                        >
                          예시 메모 채우기
                        </button>
                      )}
                    </div>

                    <textarea
                      rows={5}
                      value={rawMemo}
                      onChange={(e) => setRawMemo(e.target.value)}
                      placeholder="회의 녹음 원문이나 메모를 입력하세요. (예: 12월 20일 성탄 발표회 리허설을 12시 30분에 진행하기로 확정했습니다. 김혜영 선생님이 간식과 성탄 선물 포장을 맡아주시기로 했습니다. 다음 주보 공지에 발표회 의상 안내를 넣어주세요.)"
                      className={`w-full p-3 rounded-xl border text-[12.5px] leading-relaxed outline-none resize-y ${isDark ? 'bg-[#0E121A] border-[#2D3648] text-[#F1F5F9]' : 'bg-white border-[#DDD5CA] text-[#1F1C1A]'}`}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button type="button" disabled={isAnalyzing} onClick={() => handleStructureMeeting(false)} className={`h-10 rounded-xl border text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.btnGhost}`}>
                        {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        즉시 구조화
                      </button>
                      <button type="button" disabled={isAnalyzing} onClick={() => handleStructureMeeting(true)} className={`h-10 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.btnDark}`}>
                        {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                        AI 정밀 구조화
                      </button>
                      <button type="button" onClick={handleSaveMeeting} className={`h-10 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnAccent}`}>
                        <CheckCircle2 className="w-4 h-4" /> 회의록 저장 · 과제 등록
                      </button>
                    </div>

                    {parsedResult && (
                      <div className={`p-3.5 rounded-xl border space-y-2.5 ${ui.inset}`}>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[12px] font-black">구조화 미리보기 (결정 {parsedResult.decisions.length} · 과제 {parsedResult.tasks.length})</span>
                          {parsedResult.juboNotice && (
                            <button type="button" onClick={() => pushNoticeToJubo(parsedResult.juboNotice)} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnAccent}`}>
                              <Send className="w-3 h-3" /> 주보 소식란 반영
                            </button>
                          )}
                        </div>
                        <ul className="space-y-1 text-[12px] list-disc pl-4">
                          {parsedResult.decisions.map((d, i) => <li key={i}>{d}</li>)}
                        </ul>
                        {parsedResult.tasks.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {parsedResult.tasks.map((tk) => (
                              <span key={tk.id} className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${ui.card}`}>
                                {tk.assignee}: {tk.title.slice(0, 26)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </section>

                  {/* 우측 5열: 저장된 회의록 아카이브 (검색 + 상세 펼침 + 카톡 복사) */}
                  <section className={`lg:col-span-5 p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.card}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[14.5px] font-black">저장된 회의록 ({meetings.length})</h3>
                      <div className="relative w-40">
                        <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${ui.muted}`} />
                        <input type="text" value={meetingSearch} onChange={(e) => setMeetingSearch(e.target.value)} placeholder="회의 검색..." className={`${ui.input} h-8 pl-8 text-[11.5px]`} />
                      </div>
                    </div>

                    {filteredMeetings.length > 0 ? (
                      <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
                        {filteredMeetings.map((m) => {
                          const isExp = expandedMeetingId === m.id;
                          return (
                            <div key={m.id} className={`p-3.5 rounded-xl border space-y-2 transition-colors ${ui.inset}`}>
                              <div className="flex items-start justify-between gap-2">
                                <button type="button" onClick={() => setExpandedMeetingId(isExp ? '' : m.id)} className="min-w-0 flex-1 text-left cursor-pointer">
                                  <div className="flex items-center gap-1.5">
                                    <span className={`px-1.5 py-[1px] rounded text-[10px] font-bold ${ui.btnSoft}`}>{m.type}</span>
                                    <span className={`text-[10.5px] font-mono ${ui.muted}`}>{m.date}</span>
                                  </div>
                                  <div className="text-[13px] font-black truncate mt-0.5">{m.title}</div>
                                </button>
                                <button type="button" onClick={() => setMeetings((prev) => prev.filter((x) => x.id !== m.id))} className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer shrink-0">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className={`text-[11px] ${ui.muted}`}>
                                참석 {m.attendees?.length || 0}명 · 결정 {m.decisions?.length || 0}건 · 과제 {m.taskCount || 0}건
                              </div>

                              {isExp && (
                                <div className={`pt-2 border-t ${ui.border} space-y-2 text-[11.5px]`}>
                                  {m.decisions?.length > 0 && (
                                    <ul className="list-disc pl-4 space-y-0.5">
                                      {m.decisions.map((d, i) => <li key={i}>{d}</li>)}
                                    </ul>
                                  )}
                                  {m.rawMemo && <p className={`p-2 rounded-lg border whitespace-pre-line text-[11px] ${ui.card} ${ui.muted}`}>{m.rawMemo}</p>}
                                </div>
                              )}

                              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                                <button type="button" onClick={() => copyMeetingKakao(m)} className="h-7 px-2.5 rounded-lg bg-[#FEE500] text-[#191919] text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer">
                                  <Copy className="w-3 h-3" /> 카톡 복사
                                </button>
                                {m.juboNotice && (
                                  <button type="button" onClick={() => pushNoticeToJubo(m.juboNotice)} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}>
                                    <Send className="w-3 h-3" /> 주보 반영
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => { setMDate(m.date); setMTitle(m.title); setMType(m.type); setCheckedTeachers(m.attendees || []); setRawMemo(m.rawMemo || ''); notify('편집창으로 불러왔습니다.'); }}
                                  className={`h-7 px-2 rounded-lg text-[10.5px] font-bold cursor-pointer ml-auto ${ui.btnSoft}`}
                                >
                                  불러오기
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className={`py-12 rounded-xl border border-dashed text-center space-y-1.5 ${ui.muted}`}>
                        <FileText className="w-6 h-6 mx-auto opacity-40" />
                        <div className="text-[12.5px] font-bold">저장된 회의록이 없습니다</div>
                        <p className="text-[11px]">좌측에서 회의를 녹음하거나 메모를 입력해 저장해 보세요.</p>
                      </div>
                    )}
                  </section>
                </div>
              ) : (
                /* 실행 과제 드래그앤드롭 칸반 보드 */
                <div className="space-y-3.5">
                  <form onSubmit={handleAddTask} className={`p-3.5 rounded-2xl border grid grid-cols-1 sm:grid-cols-12 gap-2 ${ui.card}`}>
                    <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="새 실행 과제 입력 (예: 성탄 발표회 의상 안내 발송)" className={`${ui.input} sm:col-span-4`} />
                    <select value={newTaskAssignee} onChange={(e) => setNewTaskAssignee(e.target.value)} className={`${ui.input} sm:col-span-2 font-bold`}>
                      <option value="">담당 교사</option>
                      {linked.teacherNames.map((nm) => <option key={nm} value={nm}>{nm}</option>)}
                    </select>
                    <select value={newTaskPriority} onChange={(e) => setNewTaskPriority(e.target.value)} className={`${ui.input} sm:col-span-2 font-bold`}>
                      <option value="긴급">긴급</option>
                      <option value="높음">높음</option>
                      <option value="보통">보통</option>
                    </select>
                    <input type="date" value={newTaskDue} onChange={(e) => setNewTaskDue(e.target.value)} className={`${ui.input} sm:col-span-2 font-mono`} />
                    <button type="submit" className={`h-9 rounded-xl text-[12px] font-black sm:col-span-2 inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnAccent}`}>
                      <Plus className="w-3.5 h-3.5" /> 과제 추가
                    </button>
                  </form>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className={`text-[11px] font-semibold ${ui.muted}`}>PC: 카드를 끌어 상태 이동 · 모바일: 버튼으로 다음 단계 이동</span>
                    <select value={taskAssigneeFilter} onChange={(e) => setTaskAssigneeFilter(e.target.value)} className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-bold outline-none ${ui.btnGhost}`}>
                      <option value="전체">담당: 전체 선생님</option>
                      {linked.teacherNames.map((nm) => <option key={nm} value={nm}>담당: {nm}</option>)}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      { id: 'todo', label: '할 일', dot: '#94A3B8' },
                      { id: 'doing', label: '진행 중', dot: '#4A7EC2' },
                      { id: 'done', label: '완료', dot: '#059669' }
                    ].map((col) => {
                      const colItems = filteredTasks.filter((t) => t.status === col.id);
                      const isOver = dragOverCol === col.id && Boolean(dragTaskId);
                      return (
                        <section
                          key={col.id}
                          onDragOver={(e) => { e.preventDefault(); setDragOverCol(col.id); }}
                          onDragLeave={() => setDragOverCol('')}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (dragTaskId) setTasks((prev) => prev.map((x) => (x.id === dragTaskId ? { ...x, status: col.id } : x)));
                            setDragTaskId('');
                            setDragOverCol('');
                          }}
                          className={`p-3.5 rounded-2xl border space-y-2.5 min-h-[180px] transition-all ${ui.card} ${isOver ? 'ring-2 ring-[#C95C42]' : ''}`}
                        >
                          <div className="flex items-center justify-between pb-1 border-b border-black/5 dark:border-white/5">
                            <span className="text-[13px] font-black inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col.dot }} /> {col.label}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${ui.btnSoft}`}>{colItems.length}</span>
                          </div>
                          {colItems.length > 0 ? (
                            <div className="space-y-2">
                              {colItems.map((tk) => (
                                <div
                                  key={tk.id}
                                  draggable
                                  onDragStart={() => setDragTaskId(tk.id)}
                                  onDragEnd={() => { setDragTaskId(''); setDragOverCol(''); }}
                                  className={`p-3 rounded-xl border space-y-2 cursor-grab active:cursor-grabbing ${ui.inset}`}
                                >
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="flex items-start gap-1.5 min-w-0">
                                      <GripVertical className="w-3.5 h-3.5 mt-0.5 opacity-40 shrink-0" />
                                      <span className={`text-[12.5px] font-bold leading-snug ${tk.status === 'done' ? 'line-through opacity-55' : ''}`}>{tk.title}</span>
                                    </div>
                                    {tk.priority && tk.priority !== '보통' && (
                                      <span className={`px-1.5 py-[1px] rounded text-[10px] font-black shrink-0 ${tk.priority === '긴급' ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'}`}>
                                        {tk.priority}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between gap-1 text-[11px]">
                                    <span className={`font-bold ${ui.muted}`}>{tk.assignee} · {calcDDay(tk.dueDate)}</span>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = tk.status === 'todo' ? 'doing' : tk.status === 'doing' ? 'done' : 'todo';
                                          setTasks((prev) => prev.map((x) => (x.id === tk.id ? { ...x, status: next } : x)));
                                        }}
                                        className={`h-6 px-2 rounded-md border text-[10.5px] font-bold cursor-pointer ${ui.btnGhost}`}
                                      >
                                        {tk.status === 'done' ? '되돌리기' : '다음 단계'}
                                      </button>
                                      <button type="button" onClick={() => setTasks((prev) => prev.filter((x) => x.id !== tk.id))} className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer">
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className={`py-10 text-center text-[11.5px] ${ui.muted}`}>과제를 이곳으로 끌어다 놓으세요.</div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 2: 통합 사역 일정표 (5종 실데이터 자동 통합 + 필터)            */}
          {/* =============================================================== */}
          {activeTab === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <section className={`lg:col-span-8 p-4 sm:p-5 rounded-2xl border space-y-3.5 ${ui.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => { if (calMonth === 1) { setCalYear((y) => y - 1); setCalMonth(12); } else setCalMonth((m) => m - 1); }} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btnGhost}`}><ChevronLeft className="w-4 h-4" /></button>
                    <span className="text-[16px] font-black">{calYear}년 {calMonth}월</span>
                    <button type="button" onClick={() => { if (calMonth === 12) { setCalYear((y) => y + 1); setCalMonth(1); } else setCalMonth((m) => m + 1); }} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btnGhost}`}><ChevronRight className="w-4 h-4" /></button>
                  </div>

                  {/* 카테고리 필터 칩 */}
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {['전체', '포탈행사', '공과', '생일', '마감', '일정표'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setCalFilter(f)}
                        className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold whitespace-nowrap cursor-pointer ${calFilter === f ? ui.btnDark + ' border-transparent' : ui.btnGhost}`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 월간 캘린더 (일정 도트 + 미니 미리보기) */}
                <div className="grid grid-cols-7 gap-1.5 text-center text-[11px]">
                  {['일', '월', '화', '수', '목', '금', '토'].map((d, i) => (
                    <div key={d} className={`py-1 font-black ${i === 0 ? 'text-rose-500' : i === 6 ? 'text-sky-600 dark:text-sky-400' : ui.muted}`}>{d}</div>
                  ))}
                  {calendarDays.map((cell, idx) => (
                    <div
                      key={idx}
                      onClick={() => { if (cell) { setSelectedDayIso(cell.iso); setEvDate(cell.iso); } }}
                      className={`min-h-[54px] sm:min-h-[68px] p-1.5 rounded-xl border flex flex-col items-start justify-between cursor-pointer transition-all ${
                        cell
                          ? cell.iso === selectedDayIso
                            ? 'border-[#C95C42] ring-1 ring-[#C95C42]/40 bg-[#FFF5F2] dark:bg-[#C95C42]/15'
                            : ui.inset + ' hover:border-slate-400'
                          : 'border-transparent pointer-events-none'
                      }`}
                    >
                      {cell && (
                        <>
                          <span className={`text-[11px] font-mono ${cell.isToday ? 'px-1.5 py-[1px] rounded-full bg-[#292524] text-white dark:bg-[#F29E85] dark:text-black font-black' : 'font-bold'}`}>
                            {cell.day}
                          </span>
                          <div className="w-full flex items-center gap-0.5 flex-wrap">
                            {cell.items.slice(0, 3).map((it) => (
                              <span key={it.id} className="w-2 h-2 rounded-full" style={{ backgroundColor: it.dot }} title={it.title} />
                            ))}
                            {cell.items.length > 3 && <span className="text-[9px] font-mono font-bold opacity-70">+{cell.items.length - 3}</span>}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>

                {/* 통합 월간 일정 리스트 */}
                <div className="space-y-2 pt-2 border-t border-black/5 dark:border-white/5">
                  <div className="flex items-center justify-between text-[12px] font-black">
                    <span>{calMonth}월 통합 사역 타임라인 ({unifiedMonthEvents.length}건)</span>
                    <span className={`text-[11px] font-mono ${ui.muted}`}>선택일: {selectedDayIso}</span>
                  </div>
                  {unifiedMonthEvents.length > 0 ? (
                    <div className="space-y-1.5">
                      {unifiedMonthEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                            ev.date === selectedDayIso ? 'border-[#C95C42]/60 bg-[#FFF8F5] dark:bg-[#C95C42]/10' : ui.inset
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-2 h-8 rounded-full shrink-0" style={{ backgroundColor: ev.dot }} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-[11px] flex-wrap">
                                <span className="font-mono font-black">{ev.date.slice(5)}</span>
                                <span className={`px-1.5 py-[1px] rounded text-[10px] font-bold border ${ui.card}`}>{ev.source}</span>
                                <span className={ui.muted}>{ev.time} · {ev.place}</span>
                              </div>
                              <div className="text-[13px] font-black truncate mt-0.5">{ev.title}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`hidden sm:inline text-[10.5px] font-mono font-bold ${ui.muted}`}>{calcDDay(ev.date)}</span>
                            {ev.targetScreen ? (
                              <button type="button" onClick={() => goScreen(ev.targetScreen)} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${ui.btnGhost}`}>
                                이동 <ArrowUpRight className="w-3 h-3" />
                              </button>
                            ) : ev.source === '일정표' ? (
                              <button type="button" onClick={() => setCustomEvents((prev) => prev.filter((x) => x.id !== ev.id))} className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={`py-8 text-center text-[12px] ${ui.muted}`}>해당 조건의 사역 일정이 없습니다.</div>
                  )}
                </div>
              </section>

              {/* 우측 4열: 새 사역 일정 등록 */}
              <form onSubmit={handleAddEvent} className={`lg:col-span-4 p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.card}`}>
                <div>
                  <h3 className="text-[14.5px] font-black">새 사역 일정 등록</h3>
                  <p className={`text-[11px] mt-0.5 ${ui.muted}`}>달력에서 날짜를 클릭하면 아래에 자동 입력됩니다.</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={evDate} onChange={(e) => setEvDate(e.target.value)} className={`${ui.input} font-mono`} />
                  <input type="time" value={evTime} onChange={(e) => setEvTime(e.target.value)} className={`${ui.input} font-mono`} />
                </div>
                <input type="text" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="일정 제목 (예: 성탄 발표회 리허설)" className={`${ui.input} font-bold`} />
                <div className="grid grid-cols-2 gap-2">
                  <select value={evType} onChange={(e) => setEvType(e.target.value)} className={`${ui.input} font-bold`}>
                    <option value="행사">행사</option>
                    <option value="회의">회의</option>
                    <option value="심방">심방</option>
                    <option value="교육">교육</option>
                  </select>
                  <select value={evOwner} onChange={(e) => setEvOwner(e.target.value)} className={`${ui.input} font-bold`}>
                    <option value="">담당 교사</option>
                    {linked.teacherNames.map((nm) => <option key={nm} value={nm}>{nm}</option>)}
                  </select>
                </div>
                <input type="text" value={evPlace} onChange={(e) => setEvPlace(e.target.value)} placeholder="장소" className={ui.input} />
                <button type="submit" className={`w-full h-10 rounded-xl text-[12.5px] font-black cursor-pointer ${ui.btnAccent}`}>+ 통합 일정표에 추가</button>
              </form>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 3: 공식 결재 보고서 (전자 직인 + 월별/반별 실데이터 + 인쇄)   */}
          {/* =============================================================== */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              <div className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${ui.card}`}>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[{ id: 'weekly', label: '주간 보고서' }, { id: 'monthly', label: '월간 결산' }, { id: 'quarterly', label: '분기 종합' }].map((rp) => (
                    <button key={rp.id} type="button" onClick={() => setReportPeriod(rp.id)} className={`h-8 px-3 rounded-xl text-[12px] font-bold cursor-pointer ${reportPeriod === rp.id ? ui.btnDark : ui.btnGhost + ' border'}`}>
                      {rp.label}
                    </button>
                  ))}
                  <span className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold ${ui.btnSoft}`}>
                    전자결재 {approvedCount}/{approvalRoles.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={handleCopyKakaoReport} className="h-8 px-3 rounded-xl bg-[#FEE500] hover:bg-amber-300 text-[#191919] text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer">
                    <Copy className="w-3.5 h-3.5" /> 카톡 보고
                  </button>
                  <button type="button" onClick={() => window.print()} className={`h-8 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAccent}`}>
                    <Printer className="w-3.5 h-3.5" /> A4 공문 인쇄
                  </button>
                </div>
              </div>

              <div className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center gap-2 ${ui.card}`}>
                <span className="text-[11.5px] font-black shrink-0">결재선 직책 (쉼표 구분):</span>
                <input type="text" value={approvalRolesStr} onChange={(e) => setApprovalRolesStr(e.target.value)} className={`${ui.input} flex-1`} />
              </div>

              {/* 공식 결재 문서 A4 본체 */}
              <article id="haesung-report-print-area" className={`p-4 sm:p-7 rounded-2xl border space-y-5 hub-tabular ${ui.card}`}>
                <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b-2 ${isDark ? 'border-slate-700' : 'border-[#292524]'}`}>
                  <div>
                    <div className="text-[11px] font-mono font-black tracking-wider text-[#C95C42] dark:text-[#F29E85]">HAESUNG CHURCH KINDERGARTEN REPORT</div>
                    <h2 className="text-[22px] font-black mt-0.5 tracking-tight">
                      {reportPeriod === 'weekly' ? '해성유치부 주간 사역 결재 보고서' : reportPeriod === 'monthly' ? '해성유치부 월간 사역 결산 보고서' : '해성유치부 분기 종합 사역 보고서'}
                    </h2>
                    <div className={`text-[12px] font-mono mt-1 ${ui.muted}`}>
                      기준일: {linked.latestWeekIso} · 집계 구간: {telemetry.targetYear}년 {telemetry.recordedWeeksCount}주 누적
                    </div>
                  </div>

                  {/* 인터랙티브 전자 직인 결재선 */}
                  <div className="overflow-x-auto">
                    <div className="inline-grid border border-slate-400 dark:border-slate-600 rounded-lg overflow-hidden" style={{ gridTemplateColumns: `repeat(${approvalRoles.length}, minmax(60px, 1fr))` }}>
                      {approvalRoles.map((role) => {
                        const stampDate = curApprovals[role] || '';
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => toggleApprovalStamp(role)}
                            className="border-r last:border-r-0 border-slate-400 dark:border-slate-600 flex flex-col items-center cursor-pointer hover:bg-[#C95C42]/5"
                            title="클릭하여 전자 결재 직인 승인/취소"
                          >
                            <span className={`w-full py-1 text-[10.5px] font-black border-b border-slate-400 dark:border-slate-600 text-center ${ui.inset}`}>
                              {role}
                            </span>
                            <span className="h-12 flex items-center justify-center p-1">
                              {stampDate ? (
                                <span className="w-10 h-10 rounded-full border-2 border-[#C95C42] text-[#C95C42] flex flex-col items-center justify-center text-[9px] font-black leading-tight rotate-[-8deg]">
                                  <span>결재</span>
                                  <span className="text-[7.5px] font-mono">{stampDate}</span>
                                </span>
                              ) : (
                                <span className={`text-[10px] ${ui.muted}`}>서명</span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 4대 실데이터 KPI */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className={`p-3.5 rounded-xl border ${ui.inset}`}>
                    <div className={`text-[11px] font-bold ${ui.muted}`}>학생 출석 ({telemetry.recordedWeeksCount}주 누적)</div>
                    <div className="text-[22px] font-mono font-black mt-1">{telemetry.overallStudentRate}%</div>
                    <div className="text-[11px] font-bold text-[#C95C42] dark:text-[#F29E85]">
                      최근 {telemetry.latestWeek ? `${telemetry.latestWeek.sP}명` : '-'} · 주평균 {telemetry.avgStudentPresent}명
                    </div>
                  </div>
                  <div className={`p-3.5 rounded-xl border ${ui.inset}`}>
                    <div className={`text-[11px] font-bold ${ui.muted}`}>재적 / 교사 출석률</div>
                    <div className="text-[22px] font-mono font-black mt-1">{telemetry.regularCount}명 <span className="text-[12px] font-sans font-semibold opacity-70">/ 교사 {telemetry.teacherCount}명</span></div>
                    <div className={`text-[11px] font-bold ${ui.muted}`}>교사 출석률 {telemetry.overallTeacherRate}%</div>
                  </div>
                  <div className={`p-3.5 rounded-xl border ${ui.inset}`}>
                    <div className={`text-[11px] font-bold ${ui.muted}`}>{telemetry.targetYear}년 누적 헌금</div>
                    <div className="text-[19px] font-mono font-black mt-1 truncate">{formatKRW(telemetry.totalOfferingYear)}</div>
                    <div className={`text-[11px] ${ui.muted}`}>주평균 {formatKRW(telemetry.avgWeeklyOffering)}</div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-rose-500/35 bg-rose-500/8">
                    <div className="text-[11px] font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1">
                      <HeartHandshake className="w-3.5 h-3.5" /> 심방 필요 (3주↑ 결석)
                    </div>
                    <div className="text-[22px] font-mono font-black mt-1 text-rose-600 dark:text-rose-400">{telemetry.careStudents.length}명</div>
                    <div className="text-[10.5px] text-rose-600/85 dark:text-rose-300 truncate">
                      {telemetry.careStudents.length ? telemetry.careStudents.map((s) => `${s.name}(${s.className})`).join(', ') : '해당 없음'}
                    </div>
                  </div>
                </div>

                {/* 월별 출석·헌금 추이 미니 그래프 */}
                {activeMonthlyRows.length > 0 && (
                  <div className={`p-3.5 rounded-xl border space-y-2 ${ui.inset}`}>
                    <div className="flex items-center justify-between text-[11.5px] font-black">
                      <span>{telemetry.targetYear}년 월별 출석(막대) · 헌금(선) 추이</span>
                      <span className={`font-mono text-[10.5px] ${ui.muted}`}>출석부 실데이터 자동 집계</span>
                    </div>
                    <MiniReportTrendSvg monthlyStats={telemetry.monthlyStats} isDark={isDark} />
                  </div>
                )}

                {/* 월별 결산표 + 반별 현황표 2단 구성 */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 overflow-x-auto rounded-xl border border-black/10 dark:border-white/10">
                    <table className="w-full text-[12px] border-collapse min-w-[360px]">
                      <thead>
                        <tr className={ui.inset}>
                          <th className="px-3 py-2 text-left font-black">월</th>
                          <th className="px-3 py-2 text-center font-black">주평균 출석</th>
                          <th className="px-3 py-2 text-right font-black">월 누적 헌금</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/5 dark:divide-white/10">
                        {activeMonthlyRows.length > 0 ? (
                          activeMonthlyRows.slice(-6).reverse().map((m, idx) => (
                            <tr key={idx}>
                              <td className="px-3 py-2 font-bold">{m.label || `${m.month}월`}</td>
                              <td className="px-3 py-2 text-center font-mono">{m.avgStudent ?? m.avgPresent ?? 0}명</td>
                              <td className="px-3 py-2 text-right font-mono font-bold">{formatKRW(m.offering ?? m.totalOffering ?? 0)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={3} className={`py-6 text-center ${ui.muted}`}>[출석부]를 1회 열면 월별 결산 데이터가 자동 집계됩니다.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="lg:col-span-5 overflow-x-auto rounded-xl border border-black/10 dark:border-white/10">
                    <table className="w-full text-[12px] border-collapse">
                      <thead>
                        <tr className={ui.inset}>
                          <th className="px-3 py-2 text-left font-black">반 / 담임</th>
                          <th className="px-3 py-2 text-center font-black">인원</th>
                          <th className="px-3 py-2 text-right font-black">출석률</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/5 dark:divide-white/10">
                        {(telemetry.classStats || []).map((c) => (
                          <tr key={c.className}>
                            <td className="px-3 py-2 font-bold truncate">{c.className} <span className={`text-[10.5px] font-normal ${ui.muted}`}>{c.teacherName || ''}</span></td>
                            <td className="px-3 py-2 text-center font-mono">{c.count}명</td>
                            <td className="px-3 py-2 text-right font-mono font-black text-[#C95C42] dark:text-[#F29E85]">{c.rate}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 특이사항 · 기도제목 · 다음 주 사역 계획 입력 */}
                <div className="space-y-1.5">
                  <label className="text-[12px] font-black block">사역 특이사항 · 기도제목 · 다음 주 계획 (인쇄 시 공문서 포함)</label>
                  <textarea
                    rows={3}
                    value={reportNotes[reportKey] || ''}
                    onChange={(e) => setReportNotes((prev) => ({ ...prev, [reportKey]: e.target.value }))}
                    placeholder="예: 성탄 발표회 리허설 완료, 심방 대상 4가정 전화 안부 예정, 새친구 환영 선물 준비..."
                    className={`w-full p-3 rounded-xl border text-[12.5px] leading-relaxed outline-none resize-none ${isDark ? 'bg-[#0E121A] border-[#2D3648] text-[#F1F5F9]' : 'bg-[#FBF9F6] border-[#DDD5CA] text-[#1F1C1A]'}`}
                  />
                </div>
              </article>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 4: 말씀 · 공과 딥 리서치 & 다채널 1클릭 배포                  */}
          {/* =============================================================== */}
          {activeTab === 'research' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-5 space-y-3.5">
                <section className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-black inline-flex items-center gap-1.5"><Compass className="w-4 h-4 text-[#C95C42]" /> 말씀 · 공과 딥리서치</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setResTitle(telemetry.jubo.sermonTitle || linked.latestLesson?.title || '');
                        setResVerse(telemetry.jubo.sermonVerse || linked.latestLesson?.scripture_ref || '');
                        setResMemory(telemetry.jubo.chantVerse || linked.latestLesson?.memory_verse || '');
                        notify('현재 주보/공과 정보 불러오기 완료');
                      }}
                      className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btnGhost}`}
                    >
                      주보·공과 불러오기
                    </button>
                  </div>

                  {/* 리서치 초점 프리셋 */}
                  <div className="flex flex-wrap gap-1.5">
                    {['유치부 눈높이 설교·활동', '교사용 성경 원어·배경', '부모 가정연계 미션', '2부 만들기·놀이 아이디어'].map((fc) => (
                      <button
                        key={fc}
                        type="button"
                        onClick={() => setResFocus(fc)}
                        className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${resFocus === fc ? ui.btnDark + ' border-transparent' : ui.btnGhost}`}
                      >
                        {fc}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <input type="text" value={resTitle} onChange={(e) => setResTitle(e.target.value)} placeholder="설교 / 공과 제목" className={`${ui.input} font-bold`} />
                    <input type="text" value={resVerse} onChange={(e) => setResVerse(e.target.value)} placeholder="성경 본문 (예: 예레미야 29장 11절)" className={ui.input} />
                    <input type="text" value={resMemory} onChange={(e) => setResMemory(e.target.value)} placeholder="이달 암송 말씀 (선택)" className={ui.input} />
                  </div>

                  <button type="button" disabled={isResearching} onClick={handleRunResearch} className={`w-full h-10 rounded-xl text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.btnAccent}`}>
                    {isResearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {isResearching ? '딥리서치 분석 중...' : 'AI 말씀 · 공과 딥리서치 실행'}
                  </button>

                  {/* 분석 엔진 상태 & Gemini API 키 간편 설정 */}
                  <div className={`pt-2 border-t flex items-center justify-between gap-2 text-[11px] ${ui.border}`}>
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <span className={`w-2 h-2 rounded-full ${hasGeminiKey ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                      <span className={ui.muted}>{hasGeminiKey ? 'Gemini AI 정밀 엔진 연결됨' : '로컬 기본 엔진 (API 키 미설정)'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowApiKeyBox((v) => !v)}
                      className="text-[11px] font-black text-[#C95C42] dark:text-[#F29E85] hover:underline cursor-pointer shrink-0"
                    >
                      {showApiKeyBox ? '닫기' : hasGeminiKey ? '키 변경' : 'AI 키 연결'}
                    </button>
                  </div>

                  {showApiKeyBox && (
                    <div className={`p-2.5 rounded-xl border space-y-2 ${ui.inset}`}>
                      <input
                        type="password"
                        value={geminiKeyDraft}
                        onChange={(e) => setGeminiKeyDraft(e.target.value)}
                        placeholder="Gemini API Key (AIza...)"
                        className={ui.input}
                      />
                      <button type="button" onClick={handleSaveGeminiKey} className={`w-full h-8 rounded-lg text-[11.5px] font-black cursor-pointer ${ui.btnDark}`}>
                        API 키 저장 (회의록 · 딥리서치 공용)
                      </button>
                    </div>
                  )}
                </section>

                {/* 최근 리서치 보관함 */}
                {researchArchive.length > 0 && (
                  <section className={`p-4 rounded-2xl border space-y-2 ${ui.card}`}>
                    <div className="text-[12.5px] font-black inline-flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> 리서치 보관함 ({researchArchive.length})</div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {researchArchive.map((item) => (
                        <div key={item.id} className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-[11.5px] ${ui.inset}`}>
                          <button
                            type="button"
                            onClick={() => { setResTitle(item.title); setResVerse(item.verse); if (item.focus) setResFocus(item.focus); setResearchData(item.data); }}
                            className="min-w-0 flex-1 text-left cursor-pointer hover:underline"
                          >
                            <div className="truncate">
                              <span className={`font-mono text-[10px] mr-1.5 ${ui.muted}`}>{item.createdAt}</span>
                              <span className="font-bold">{item.title}</span>
                            </div>
                            {item.focus && <div className={`text-[10px] truncate mt-0.5 ${ui.muted}`}>{item.focus}</div>}
                          </button>
                          <button type="button" onClick={() => setResearchArchive((prev) => prev.filter((x) => x.id !== item.id))} className="text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"><X className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              <section className={`lg:col-span-7 p-4 sm:p-5 rounded-2xl border space-y-3.5 ${ui.card}`}>
                {researchData ? (
                  <>
                    <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10.5px] font-mono font-bold text-[#C95C42] dark:text-[#F29E85]">{resFocus}</span>
                          {typeof researchData === 'object' && researchData?.engine && (
                            <span className={`px-1.5 py-[1px] rounded text-[9.5px] font-bold ${researchData.engine === 'local' ? ui.btnSoft : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}`}>
                              {researchData.engine === 'local' ? '로컬 기본 분석' : 'Gemini AI 정밀 분석'}
                            </span>
                          )}
                        </div>
                        <h3 className="text-[15.5px] font-black truncate mt-0.5">{resTitle}</h3>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button type="button" onClick={pushResearchToWorshipLive} className="h-8 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
                          <Monitor className="w-3.5 h-3.5" /> 송출창 전송
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const juboLine =
                              typeof researchData === 'object' && researchData?.familyQuestion
                                ? `${resTitle} (${resVerse}) · 가정 나눔: ${researchData.familyQuestion}`
                                : `${resTitle} (${resVerse})`;
                            pushNoticeToJubo(juboLine);
                          }}
                          className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}
                        >
                          <Send className="w-3.5 h-3.5" /> 주보 반영
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const txt =
                              typeof researchData === 'string'
                                ? researchData
                                : getOrderedResearchEntries(researchData)
                                    .map(([k, v]) => `[${labelResearchKey(k)}]\n${formatResearchValuePlain(k, v)}`)
                                    .join('\n\n');
                            if (navigator.share) {
                              try { await navigator.share({ title: resTitle, text: txt }); return; } catch (_) {}
                            }
                            await navigator.clipboard?.writeText(txt);
                            notify('리서치 전체 내용 복사 완료!');
                          }}
                          className={`h-8 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnDark}`}
                        >
                          <Share2 className="w-3.5 h-3.5" /> 복사·공유
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3 text-[12.5px] leading-relaxed">
                      {typeof researchData === 'string' ? (
                        <p className="whitespace-pre-line">{researchData}</p>
                      ) : (
                        getOrderedResearchEntries(researchData).map(([k, v]) => {
                          // [전용 카드 1] 성경 원어 보물 단어 (객체 배열 -> 시각적 단어 칩 카드)
                          if (k === 'matchedOriginalWords' && Array.isArray(v)) {
                            return (
                              <div key={k} className={`p-3.5 rounded-xl border space-y-2.5 ${ui.inset}`}>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11.5px] font-black text-[#C95C42] dark:text-[#F29E85]">{labelResearchKey(k)}</span>
                                  <span className={`text-[10px] font-mono ${ui.muted}`}>{v.length}개 원어</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {v.map((w, idx) => (
                                    <div key={idx} className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 ${ui.card}`}>
                                      <div className="min-w-0 space-y-0.5">
                                        <div className="flex items-center gap-1.5">
                                          {w?.lang && (
                                            <span className="px-1.5 py-[1px] rounded bg-[#C95C42]/12 text-[#C95C42] dark:bg-[#F29E85]/15 dark:text-[#F29E85] text-[9.5px] font-black shrink-0">
                                              {w.lang}
                                            </span>
                                          )}
                                          <span className="text-[13px] font-black truncate">{w?.sound || formatOriginalWordText(w)}</span>
                                        </div>
                                        {w?.kor && <div className={`text-[11.5px] font-medium truncate ${ui.muted}`}>{w.kor}</div>}
                                      </div>
                                      {w?.orig && (
                                        <span className="text-[18px] font-serif font-black tracking-wide shrink-0 text-[#292524] dark:text-[#F8FAFC]">
                                          {w.orig}
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          }

                          // [전용 카드 2] AI 일러스트 · 색칠공부 프롬프트 (객체 -> 3종 개별 복사 카드)
                          if (k === 'artPrompts' && typeof v === 'object' && !Array.isArray(v)) {
                            return (
                              <div key={k} className={`p-3.5 rounded-xl border space-y-2.5 ${ui.inset}`}>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11.5px] font-black text-[#C95C42] dark:text-[#F29E85]">{labelResearchKey(k)}</span>
                                  <span className={`text-[10px] ${ui.muted}`}>이미지 생성 도구에 바로 붙여넣기</span>
                                </div>
                                <div className="space-y-2">
                                  {Object.entries(v).map(([pk, pv]) => {
                                    if (!pv) return null;
                                    const meta = ART_PROMPT_LABELS[pk] || { title: pk, badge: '프롬프트' };
                                    return (
                                      <div key={pk} className={`p-3 rounded-xl border space-y-1.5 ${ui.card}`}>
                                        <div className="flex items-center justify-between gap-2">
                                          <div className="flex items-center gap-1.5 min-w-0">
                                            <span className="text-[12px] font-black truncate">{meta.title}</span>
                                            <span className={`px-1.5 py-[1px] rounded text-[9.5px] font-bold shrink-0 ${ui.btnSoft}`}>{meta.badge}</span>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={async () => {
                                              await navigator.clipboard?.writeText(String(pv));
                                              notify(`[${meta.title}] 프롬프트 복사 완료!`);
                                            }}
                                            className={`h-6 px-2 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 ${ui.btnGhost}`}
                                          >
                                            <Copy className="w-3 h-3" /> 복사
                                          </button>
                                        </div>
                                        <p className={`text-[11.5px] font-mono leading-relaxed break-words ${ui.muted}`}>{String(pv)}</p>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          }

                          // [전용 카드 3] 일반 텍스트 / 리스트 항목 (깔끔한 한글 카드 + 개별 복사)
                          const formatted = formatResearchValuePlain(k, v);
                          if (!formatted) return null;
                          return (
                            <div key={k} className={`p-3.5 rounded-xl border space-y-1.5 ${ui.inset}`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11.5px] font-black text-[#C95C42] dark:text-[#F29E85]">{labelResearchKey(k)}</span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await navigator.clipboard?.writeText(formatted);
                                    notify(`[${labelResearchKey(k)}] 복사 완료!`);
                                  }}
                                  className={`h-6 px-2 rounded-md text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.muted} hover:text-current`}
                                  title="이 항목만 복사"
                                >
                                  <Copy className="w-3 h-3" /> 복사
                                </button>
                              </div>
                              <p className="whitespace-pre-line break-keep leading-relaxed">{formatted}</p>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                ) : (
                  <div className={`py-16 text-center space-y-2 ${ui.muted}`}>
                    <Compass className="w-8 h-8 mx-auto opacity-35" />
                    <div className="text-[13.5px] font-bold">설교·공과 딥리서치 대기 중</div>
                    <p className="text-[12px]">좌측에서 설교 제목과 초점 프리셋을 고른 뒤 [AI 말씀 · 공과 딥리서치 실행]을 눌러보세요.</p>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>

      {/* 3. 모바일 하단 고정 엄지존 내비게이션 */}
      <nav className={`md:hidden shrink-0 border-t px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] ${ui.header}`}>
        <div className="grid grid-cols-4 gap-1">
          {[
            { id: 'meetings', label: '회의록', icon: Mic },
            { id: 'calendar', label: '일정표', icon: Calendar },
            { id: 'reports', label: '결재보고', icon: ClipboardCheck },
            { id: 'research', label: '딥리서치', icon: Compass }
          ].map((tb) => {
            const Icon = tb.icon;
            const act = activeTab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setActiveTab(tb.id)}
                className={`py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  act ? (isDark ? 'text-[#F29E85] font-black' : 'text-[#292524] font-black') : `${ui.muted} font-semibold`
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                <span className="text-[10px]">{tb.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {toast && (
        <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-[999] max-w-[92vw] px-4 py-2.5 rounded-xl bg-[#292524] text-white text-[12px] font-bold shadow-2xl border border-white/15 truncate">
          {toast}
        </div>
      )}
    </div>
  );
}
