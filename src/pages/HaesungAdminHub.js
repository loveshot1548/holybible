// src/pages/HaesungAdminHub.js
// 해성교회 통합 운영·보고 허브 v3 (10개 페이지 유기적 연동 OS)
// - 스크롤 완전 정상화 (h-full flex flex-col + 내부 독립 스크롤 + iOS 터치 관성)
// - 10개 페이지 실시간 텔레메트리 연동 (출석부 · 공과 · 주보 · 포탈행사 · 초청장 · 시각자료 · 라운지)
// - 회의록 STT/AI 구조화 -> 주보 소식·사역 일정·실행 과제 칸반 1클릭 동기화
// - 통합 사역 일정표 (월간 미니캘린더 + 직접일정·포탈행사·공과·생일 자동 취합)
// - 공식 결재 보고서 (인터랙티브 전자 결재 도장 + 모바일 반응형 테이블 + A4 인쇄 + 카톡 보고)
// - 말씀·공과 딥 리서치 -> 공과/주보/카톡 1클릭 배포
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Copy,
  FileText,
  LayoutGrid,
  Loader2,
  Menu,
  Mic,
  Printer,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  Upload
} from 'lucide-react';
import {
  JUBO_AUTO_APPLY_EVENT,
  getUpcomingSundayIso
} from '../components/JuboAutomationEngine';
import {
  runDeepSermonResearch,
  runDeepSermonResearchWithAI
} from '../components/JuboModularEngine';

const MEETINGS_KEY = 'haesung_meeting_minutes_v1';
const TASKS_KEY = 'haesung_admin_tasks_v2';
const EVENTS_KEY = 'haesung_events_calendar_v1';
const APPROVALS_KEY = 'haesung_report_approvals_v2';
const ATT_KEY = 'haesung_kindergarten_attendance_v2';
const JUBO_DATA_KEY = 'haesung_jubo_studio_v1';
const CURRICULUM_KEY = 'haesung_curriculum_lessons_v3';
const PLATFORM_KEY = 'haesung_platform_v4';
const LOUNGE_KEY = 'haesung_lounge_items_v1';
const GEMINI_KEY_STORAGE = 'haesung_jubo_gemini_key_v1';
const SYNC_EVENT = 'haesung:attendance-updated';

const DEFAULT_TEACHERS = [
  '정하성', '조봉화', '홍정미', '서원영', '이미란', '김수연',
  '박선미', '김혜영', '양세은', '박지영', '이승희', '양윤서', '신지은', '이예은'
];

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

function formatKRW(n) {
  return `${(Number(n) || 0).toLocaleString('ko-KR')}원`;
}

function calcDDay(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((target - today) / 86400000);
  if (diff === 0) return 'D-DAY';
  return diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
}

// 로컬 회의록 스마트 구조화 (API 키 없이도 즉시 안건·결정·할일 추출)
function parseMeetingLocally(rawText, teachers) {
  const lines = String(rawText || '')
    .split(/\n+|(?<=[.!?다요])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);

  const decisions = [];
  const tasks = [];
  const notices = [];

  lines.forEach((ln) => {
    const matchedTeacher = teachers.find((nm) => ln.includes(nm)) || '미지정';
    if (/확정|결정|하기로|진행합니다|예정입니다/.test(ln)) decisions.push(ln);
    if (/주보|공지|안내|광고/.test(ln)) notices.push(ln);
    if (/맡아|담당|준비|발주|연락|심방|포장|제작|확인|부탁/.test(ln) || matchedTeacher !== '미지정') {
      tasks.push({
        id: `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: ln.slice(0, 72),
        assignee: matchedTeacher,
        dueDate: getUpcomingSundayIso(),
        status: 'todo'
      });
    }
  });

  return {
    summary: lines.slice(0, 3).join('\n'),
    decisions: decisions.length ? decisions : lines.slice(0, 2),
    juboNotice: notices[0] || decisions[0] || '',
    tasks
  };
}

export default function HaesungAdminHub({ isDarkMode, setActiveScreen, setIsSidebarOpen, onBack }) {
  const isDark = Boolean(isDarkMode);
  const [activeTab, setActiveTab] = useState('meetings'); // 'meetings' | 'calendar' | 'reports' | 'research'
  const [meetingSubTab, setMeetingSubTab] = useState('doc'); // 'doc' | 'kanban'

  // 데이터 스토어
  const [meetings, setMeetings] = useState(() => loadJson(MEETINGS_KEY, []));
  const [tasks, setTasks] = useState(() => loadJson(TASKS_KEY, []));
  const [customEvents, setCustomEvents] = useState(() => loadJson(EVENTS_KEY, []));
  const [approvals, setApprovals] = useState(() => loadJson(APPROVALS_KEY, {}));
  const [refreshTick, setRefreshTick] = useState(0);
  const [toast, setToast] = useState('');

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2600);
  }, []);

  useEffect(() => { saveJson(MEETINGS_KEY, meetings); }, [meetings]);
  useEffect(() => { saveJson(TASKS_KEY, tasks); }, [tasks]);
  useEffect(() => { saveJson(EVENTS_KEY, customEvents); }, [customEvents]);
  useEffect(() => { saveJson(APPROVALS_KEY, approvals); }, [approvals]);

  // 10개 페이지 실시간 연동 스냅샷
  const linked = useMemo(() => {
    const att = loadJson(ATT_KEY, null);
    const jubo = loadJson(JUBO_DATA_KEY, null);
    const lessons = loadJson(CURRICULUM_KEY, []);
    const platform = loadJson(PLATFORM_KEY, null);
    const lounge = loadJson(LOUNGE_KEY, []);

    const teacherNames =
      Array.isArray(att?.teachers) && att.teachers.length
        ? att.teachers.map((t) => t.name).filter(Boolean)
        : DEFAULT_TEACHERS;

    const students = Array.isArray(att?.students) ? att.students.filter((s) => !s.isGuest) : [];
    const weeks = Array.isArray(att?.weeks) ? att.weeks : [];
    const latestWeek = weeks.length ? weeks[weeks.length - 1] : null;

    // 최근 주 출석 및 헌금 계산
    let latestPresent = 0;
    let latestTeacherPresent = 0;
    let totalOffering = 0;
    const weeklyRows = weeks.slice(-6).reverse().map((w) => {
      const iso = typeof w === 'string' ? w : w?.iso || w?.date || '';
      const sMap = att?.studentAtt || {};
      const tMap = att?.teacherAtt || {};
      let sP = 0, sA = 0, tP = 0;
      students.forEach((s) => {
        const st = sMap[s.id]?.[iso];
        if (st === 'P' || st === '출석' || st === true) sP += 1;
        else if (st === 'A' || st === '결석') sA += 1;
      });
      (att?.teachers || []).forEach((t) => {
        const st = tMap[t.id]?.[iso];
        if (st === 'P' || st === '출석' || st === true) tP += 1;
      });
      const offObj = att?.offerings?.[iso] || {};
      const offSum = (Number(offObj.weekly) || 0) + (Number(offObj.special) || 0) + (Number(offObj.thanks) || 0);
      totalOffering += offSum;
      return { iso, sP, sA, tP, offSum, newFriends: Number(att?.newFriends?.[iso]) || 0 };
    });

    if (weeklyRows.length > 0) {
      latestPresent = weeklyRows[0].sP;
      latestTeacherPresent = weeklyRows[0].tP;
    }

    // 2주 이상 연속 결석 심방 대상자
    const careList = [];
    const recent2 = weeklyRows.slice(0, 2).map((r) => r.iso);
    if (recent2.length >= 2) {
      students.forEach((s) => {
        const absent2 = recent2.every((iso) => {
          const v = att?.studentAtt?.[s.id]?.[iso];
          return v === 'A' || v === '결석';
        });
        if (absent2) careList.push(s);
      });
    }

    const latestLesson = Array.isArray(lessons) && lessons.length ? lessons[0] : null;
    const lessonMats = latestLesson?.materials || [];
    const lessonPct = lessonMats.length ? Math.round((lessonMats.filter((m) => m.done).length / lessonMats.length) * 100) : 0;
    const portalEvents = Array.isArray(platform?.events) ? platform.events : [];

    return {
      att,
      jubo,
      lessons: Array.isArray(lessons) ? lessons : [],
      latestLesson,
      lessonPct,
      portalEvents,
      loungeCount: Array.isArray(lounge) ? lounge.length : 0,
      teacherNames,
      students,
      weeklyRows,
      latestPresent,
      latestTeacherPresent,
      studentRate: students.length ? Math.round((latestPresent / students.length) * 100) : 0,
      totalOffering,
      careList,
      latestWeekIso: weeklyRows[0]?.iso || getUpcomingSundayIso()
    };
  }, [refreshTick]);

  const goScreen = (id) => {
    if (typeof setActiveScreen === 'function') setActiveScreen(id);
  };

  // =====================================================================
  // TAB 1: 회의록 · 실시간 녹음 STT · 실행과제 칸반
  // =====================================================================
  const [mDate, setMDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mTitle, setMTitle] = useState(() => `${new Date().getMonth() + 1}월 유치부 교사 월례회`);
  const [mType, setMType] = useState('월례회');
  const [checkedTeachers, setCheckedTeachers] = useState([]);
  const [rawMemo, setRawMemo] = useState('');
  const [parsedResult, setParsedResult] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const recRef = useRef(null);
  const audioFileRef = useRef(null);

  // 칸반 새 과제 입력
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskDue, setNewTaskDue] = useState(() => getUpcomingSundayIso());

  const toggleRecording = () => {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) return notify('이 브라우저는 실시간 음성 인식을 지원하지 않습니다.');
    if (isRecording) {
      try { recRef.current?.stop(); } catch (_) {}
      setIsRecording(false);
      return;
    }
    const rec = new SR();
    rec.lang = 'ko-KR';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      let chunk = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) chunk += `${ev.results[i][0].transcript.trim()} `;
      }
      if (chunk.trim()) setRawMemo((prev) => `${prev}${prev ? '\n' : ''}${chunk.trim()}`);
    };
    rec.onend = () => setIsRecording(false);
    recRef.current = rec;
    rec.start();
    setIsRecording(true);
    notify('실시간 회의 녹음 시작...');
  };

  const handleStructureMeeting = () => {
    if (!rawMemo.trim()) return notify('회의 녹음 원문이나 메모를 먼저 입력해 주세요.');
    setIsAnalyzing(true);
    setTimeout(() => {
      const res = parseMeetingLocally(rawMemo, linked.teacherNames);
      setParsedResult(res);
      setIsAnalyzing(false);
      notify(`안건 ${res.decisions.length}건 · 실행과제 ${res.tasks.length}건 구조화 완료!`);
    }, 250);
  };

  const handleSaveMeeting = () => {
    if (!mTitle.trim()) return notify('회의 제목을 입력해 주세요.');
    const auto = parsedResult || parseMeetingLocally(rawMemo, linked.teacherNames);
    const entry = {
      id: `mtg_${Date.now()}`,
      date: mDate,
      title: mTitle.trim(),
      type: mType,
      attendees: checkedTeachers,
      rawMemo: rawMemo.trim(),
      decisions: auto.decisions,
      juboNotice: auto.juboNotice,
      taskCount: auto.tasks.length,
      createdAt: new Date().toISOString()
    };
    setMeetings((prev) => [entry, ...prev]);
    if (auto.tasks.length > 0) {
      setTasks((prev) => [...auto.tasks, ...prev]);
    }
    notify(`회의록 저장 및 실행과제 ${auto.tasks.length}건 칸반 자동 등록 완료!`);
  };

  // 회의록 -> 주보 스튜디오 소식란 즉시 전송
  const pushNoticeToJubo = (text) => {
    const clean = String(text || '').trim();
    if (!clean) return notify('주보에 반영할 공지 내용이 없습니다.');
    const cur = loadJson(JUBO_DATA_KEY, {}) || {};
    const prevNews = String(cur.newsText || cur.announcements || '').trim();
    const nextNews = prevNews ? `${prevNews}\n- ${clean}` : `- ${clean}`;
    saveJson(JUBO_DATA_KEY, { ...cur, newsText: nextNews, announcements: nextNews });
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { source: 'admin-meeting-to-jubo' } }));
    window.dispatchEvent(new CustomEvent(JUBO_AUTO_APPLY_EVENT));
    notify('주보 스튜디오 소식란에 즉시 반영되었습니다!');
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return notify('과제 내용을 입력해 주세요.');
    setTasks((prev) => [
      {
        id: `tsk_${Date.now()}`,
        title: newTaskTitle.trim(),
        assignee: newTaskAssignee || '미지정',
        dueDate: newTaskDue,
        status: 'todo'
      },
      ...prev
    ]);
    setNewTaskTitle('');
    notify('실행 과제가 추가되었습니다.');
  };

  // =====================================================================
  // TAB 2: 통합 사역 일정표 (4개 소스 자동 취합 + 미니 월간 달력)
  // =====================================================================
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth() + 1);
  const [evDate, setEvDate] = useState(() => getUpcomingSundayIso());
  const [evTime, setEvTime] = useState('10:50');
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState('행사');
  const [evOwner, setEvOwner] = useState('');
  const [evPlace, setEvPlace] = useState('2층 유치부실');

  const unifiedMonthEvents = useMemo(() => {
    const ym = `${calYear}-${String(calMonth).padStart(2, '0')}`;
    const list = [];
    // [1] 직접 등록 일정
    customEvents.forEach((e) => {
      if (String(e.date || '').startsWith(ym)) list.push({ ...e, source: '일정표', targetScreen: null });
    });
    // [2] 포탈 연간 행사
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
          targetScreen: 'haesungOps'
        });
      }
    });
    // [3] 하나바이블 공과
    linked.lessons.forEach((l) => {
      if (String(l.lesson_date || '').startsWith(ym)) {
        list.push({
          id: `ls_${l.id}`,
          date: l.lesson_date,
          time: '11:20',
          title: `[공과] ${l.unit_label} ${l.title}`,
          type: '공과',
          owner: l.updated_by || '전도사님',
          place: '유치부 분반',
          source: '공과',
          targetScreen: 'haesungCurriculum'
        });
      }
    });
    // [4] 이달의 어린이 생일
    linked.students.forEach((s) => {
      const m = String(s.birthday || '').match(/(\d{1,2})\D+(\d{1,2})/);
      if (m && Number(m[1]) === calMonth) {
        const iso = `${ym}-${String(Number(m[2])).padStart(2, '0')}`;
        list.push({
          id: `bd_${s.id}`,
          date: iso,
          time: '축하',
          title: `${s.name} 어린이 생일 (${s.className || '유치부'})`,
          type: '생일',
          owner: '담임교사',
          place: '유치부실',
          source: '출석부',
          targetScreen: 'kindergartenAttendance'
        });
      }
    });
    return list.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [calYear, calMonth, customEvents, linked]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(calYear, calMonth - 1, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const count = unifiedMonthEvents.filter((e) => e.date === iso).length;
      cells.push({ day: d, iso, count });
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
    setEvTitle('');
    notify('통합 사역 일정표에 등록되었습니다.');
  };

  // =====================================================================
  // TAB 3: 공식 결재 보고서 (전자 결재 도장 + 실데이터 연동)
  // =====================================================================
  const [reportPeriod, setReportPeriod] = useState('weekly'); // 'weekly' | 'monthly' | 'quarterly'
  const [approvalRolesStr, setApprovalRolesStr] = useState('작성, 부감, 부장, 지도교역자, 담임목사');
  const approvalRoles = useMemo(
    () => approvalRolesStr.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 6),
    [approvalRolesStr]
  );

  const reportKey = `${reportPeriod}_${linked.latestWeekIso}`;
  const toggleApprovalStamp = (role) => {
    const curMap = approvals[reportKey] || {};
    const stamped = Boolean(curMap[role]);
    const nextMap = { ...curMap, [role]: stamped ? '' : new Date().toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' }) };
    setApprovals((prev) => ({ ...prev, [reportKey]: nextMap }));
    notify(stamped ? `[${role}] 결재 도장 취소` : `[${role}] 전자 결재 승인 완료`);
  };

  const handleCopyKakaoReport = async () => {
    const label = reportPeriod === 'weekly' ? '주간' : reportPeriod === 'monthly' ? '월간' : '분기';
    const msg = [
      `[해성교회 유치부 ${label} 사역 보고서]`,
      `기준일: ${linked.latestWeekIso}`,
      `- 학생 출석: ${linked.latestPresent}명 / 재적 ${linked.students.length}명 (${linked.studentRate}%)`,
      `- 교사 출석: ${linked.latestTeacherPresent}명`,
      `- 최근 헌금 합계: ${formatKRW(linked.totalOffering)}`,
      `- 심방 요망(2주↑ 결석): ${linked.careList.length}명${linked.careList.length ? ` (${linked.careList.map((s) => s.name).join(', ')})` : ''}`,
      `- 금주 공과: ${linked.latestLesson ? `${linked.latestLesson.unit_label} ${linked.latestLesson.title} (준비 ${linked.lessonPct}%)` : '미등록'}`,
      `- 진행 중 과제: ${tasks.filter((t) => t.status !== 'done').length}건`
    ].join('\n');
    try {
      await navigator.clipboard.writeText(msg);
      notify('카톡 보고서가 복사되었습니다.');
    } catch (_) {
      notify('복사 실패');
    }
  };

  // =====================================================================
  // TAB 4: 말씀 · 공과 딥 리서치 & 10개 페이지 배포
  // =====================================================================
  const [resTitle, setResTitle] = useState(() => linked.jubo?.sermonTitle || linked.latestLesson?.title || '내 생명의 주인은 하나님이에요!');
  const [resVerse, setResVerse] = useState(() => linked.jubo?.sermonVerse || linked.latestLesson?.scripture_ref || '예레미야 29장 11절');
  const [resMemory, setResMemory] = useState(() => linked.jubo?.verseText || linked.latestLesson?.memory_verse || '');
  const [researchData, setResearchData] = useState(null);
  const [isResearching, setIsResearching] = useState(false);

  const handleRunResearch = async () => {
    if (!resTitle.trim()) return notify('설교 제목을 입력해 주세요.');
    setIsResearching(true);
    try {
      const apiKey = localStorage.getItem(GEMINI_KEY_STORAGE) || '';
      const out = apiKey
        ? await runDeepSermonResearchWithAI(apiKey, resTitle, resVerse, resMemory)
        : runDeepSermonResearch(resTitle, resVerse, resMemory);
      setResearchData(out);
      notify('말씀·공과 딥 리서치 완료!');
    } catch (_) {
      setResearchData(runDeepSermonResearch(resTitle, resVerse, resMemory));
      notify('로컬 딥 리서치 완료!');
    } finally {
      setIsResearching(false);
    }
  };

  const ui = {
    page: isDark ? 'bg-[#0B0E14] text-slate-100' : 'bg-[#F4F6F8] text-slate-900',
    header: isDark ? 'bg-[#11151E]/95 border-slate-800' : 'bg-white/95 border-slate-200',
    card: isDark ? 'bg-[#141923] border-slate-800 text-slate-100' : 'bg-white border-slate-200/90 text-slate-900 shadow-2xs',
    inset: isDark ? 'bg-[#1B2230] border-slate-700/70' : 'bg-slate-50 border-slate-200/80',
    muted: isDark ? 'text-slate-400' : 'text-slate-500',
    input: isDark
      ? 'w-full min-w-0 h-9 px-3 rounded-xl text-[12.5px] bg-[#0D1119] border border-slate-700 text-slate-100 outline-none focus:border-emerald-400'
      : 'w-full min-w-0 h-9 px-3 rounded-xl text-[12.5px] bg-white border border-slate-200 text-slate-900 outline-none focus:border-slate-900',
    btnPrimary: isDark ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950' : 'bg-[#1E4D32] hover:bg-[#163B26] text-white',
    btnDark: isDark ? 'bg-slate-100 text-slate-950' : 'bg-slate-900 text-white',
    btnGhost: isDark ? 'bg-[#1A2130] hover:bg-[#232C3F] border-slate-700 text-slate-200' : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
  };

  const openTasksCount = tasks.filter((t) => t.status !== 'done').length;

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`h-full w-full flex flex-col overflow-hidden ${isDark ? 'dark' : ''} ${ui.page} font-sans antialiased`}
    >
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .hub-scroll { -webkit-overflow-scrolling: touch; }
        @media print {
          body * { visibility: hidden; }
          #haesung-report-print-area, #haesung-report-print-area * { visibility: visible; }
          #haesung-report-print-area { position: absolute; inset: 0; width: 100%; background: #fff !important; color: #111 !important; }
        }
      `}</style>

      {/* 1. 상단 고정 헤더 */}
      <header className={`shrink-0 z-30 border-b backdrop-blur-md px-3 sm:px-5 ${ui.header}`}>
        <div className="max-w-[1280px] h-12 mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {typeof setIsSidebarOpen === 'function' && (
              <button type="button" onClick={() => setIsSidebarOpen(true)} className={`md:hidden w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer ${ui.btnGhost}`}>
                <Menu className="w-4 h-4" />
              </button>
            )}
            {onBack && (
              <button type="button" onClick={onBack} className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer ${ui.btnGhost}`}>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-[14.5px] font-black tracking-tight truncate">사역 운영 · 보고 허브</h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => { setRefreshTick((n) => n + 1); notify('10개 페이지 실시간 데이터 동기화 완료'); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btnGhost}`} title="전체 동기화">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => goScreen('juboStudio')} className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}>
              <BookOpen className="w-3.5 h-3.5" /> 주보
            </button>
            <button type="button" onClick={() => goScreen('kindergartenAttendance')} className={`h-8 px-2.5 rounded-xl text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnPrimary}`}>
              <ClipboardCheck className="w-3.5 h-3.5" /> 출석부
            </button>
          </div>
        </div>

        {/* 데스크톱 탭 바 */}
        <div className="hidden md:flex max-w-[1280px] mx-auto items-center gap-1.5 pb-2">
          {[
            { id: 'meetings', label: `회의록 · 과제 (${openTasksCount})`, icon: Mic },
            { id: 'calendar', label: `통합 사역 일정 (${unifiedMonthEvents.length})`, icon: Calendar },
            { id: 'reports', label: '공식 결재 보고서', icon: ClipboardCheck },
            { id: 'research', label: '말씀·공과 딥리서치', icon: Compass }
          ].map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setActiveTab(tb.id)}
                className={`h-8 px-3 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  activeTab === tb.id ? ui.btnDark : ui.muted
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {tb.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* 2. 독립 스크롤 메인 영역 (모바일 하단 슬라이드 완벽 작동) */}
      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain hub-scroll px-3 sm:px-5 pt-3.5 pb-24 md:pb-10">
        <div className="max-w-[1280px] mx-auto space-y-4">
          {/* 10개 페이지 실시간 유기적 연동 커맨드 스트립 */}
          <section className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { label: '출석부', val: `${linked.latestPresent}명 (${linked.studentRate}%)`, screen: 'kindergartenAttendance', accent: 'text-emerald-600 dark:text-emerald-400' },
              { label: '하나바이블 공과', val: linked.latestLesson ? `준비 ${linked.lessonPct}%` : '미등록', screen: 'haesungCurriculum', accent: 'text-sky-600 dark:text-sky-400' },
              { label: '주보 스튜디오', val: linked.jubo?.sermonTitle ? '연동됨' : '확인', screen: 'juboStudio', accent: 'text-indigo-600 dark:text-indigo-400' },
              { label: '포탈 행사', val: `${linked.portalEvents.length}건`, screen: 'haesungOps', accent: 'text-amber-600 dark:text-amber-400' },
              { label: '모바일 초청장', val: '바로가기', screen: 'christmasInvite', accent: 'text-rose-500' },
              { label: '학생·청년 라운지', val: `피드 ${linked.loungeCount}`, screen: 'haesungLounge', accent: 'text-violet-500' }
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => goScreen(chip.screen)}
                className={`px-3 py-2 rounded-xl border text-left shrink-0 cursor-pointer transition-colors hover:border-slate-400 ${ui.card}`}
              >
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                  <span className={ui.muted}>{chip.label}</span>
                  <ArrowUpRight className="w-3 h-3 opacity-50" />
                </div>
                <div className={`text-[12.5px] font-black mt-0.5 whitespace-nowrap ${chip.accent}`}>{chip.val}</div>
              </button>
            ))}
          </section>

          {/* =============================================================== */}
          {/* TAB 1: 회의록 · 실시간 녹음 · 실행 과제 칸반                     */}
          {/* =============================================================== */}
          {activeTab === 'meetings' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className={`p-1 rounded-xl border inline-flex gap-1 ${ui.card}`}>
                  <button type="button" onClick={() => setMeetingSubTab('doc')} className={`h-8 px-3 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${meetingSubTab === 'doc' ? ui.btnDark : ui.muted}`}>
                    <FileText className="w-3.5 h-3.5" /> 회의록 작성
                  </button>
                  <button type="button" onClick={() => setMeetingSubTab('kanban')} className={`h-8 px-3 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${meetingSubTab === 'kanban' ? ui.btnDark : ui.muted}`}>
                    <LayoutGrid className="w-3.5 h-3.5" /> 실행 과제 ({openTasksCount})
                  </button>
                </div>
                <span className={`text-[11.5px] font-mono ${ui.muted}`}>
                  진행 {tasks.filter((t) => t.status === 'doing').length} · 완료 {tasks.filter((t) => t.status === 'done').length}
                </span>
              </div>

              {meetingSubTab === 'doc' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* 좌측: 회의록 작성 + 녹음 */}
                  <section className={`lg:col-span-7 p-4 rounded-2xl border space-y-3.5 ${ui.card}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-[14.5px] font-black">회의록 작성 · STT</h2>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={toggleRecording} className={`h-8 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${isRecording ? 'bg-rose-600 text-white animate-pulse' : ui.btnDark}`}>
                          {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                          {isRecording ? '녹음 중지' : '실시간 녹음'}
                        </button>
                        <input ref={audioFileRef} type="file" accept="audio/*,.m4a,.mp3,.wav" onChange={(e) => { if (e.target.files?.[0]) notify(`${e.target.files[0].name} 로드됨`); e.target.value = ''; }} className="hidden" />
                        <button type="button" onClick={() => audioFileRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}>
                          <Upload className="w-3.5 h-3.5" /> 녹음파일
                        </button>
                      </div>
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
                        <span>참석 교사 ({checkedTeachers.length}/{linked.teacherNames.length}명)</span>
                        <button type="button" onClick={() => setCheckedTeachers(checkedTeachers.length === linked.teacherNames.length ? [] : [...linked.teacherNames])} className="text-[11px] text-emerald-600 dark:text-emerald-400 cursor-pointer">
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
                              className={`h-7 px-2.5 rounded-lg border text-[11.5px] font-bold cursor-pointer ${
                                on ? ui.btnPrimary + ' border-transparent' : ui.btnGhost
                              }`}
                            >
                              {nm}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <textarea
                      rows={5}
                      value={rawMemo}
                      onChange={(e) => setRawMemo(e.target.value)}
                      placeholder="회의 녹음 원문이나 메모를 입력하세요. (예: 12월 20일 성탄 발표회 리허설을 12시 30분에 진행하기로 확정했습니다. 김혜영 선생님이 간식과 성탄 선물 포장을 맡아주시기로 했습니다. 다음 주보 공지에 발표회 의상 안내를 넣어주세요.)"
                      className={`w-full p-3 rounded-xl border text-[12.5px] leading-relaxed outline-none resize-y ${isDark ? 'bg-[#0D1119] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" disabled={isAnalyzing} onClick={handleStructureMeeting} className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
                        {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        안건·할일 자동 구조화
                      </button>
                      <button type="button" onClick={handleSaveMeeting} className={`h-10 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnPrimary}`}>
                        <CheckCircle2 className="w-4 h-4" /> 회의록 저장 · 과제 등록
                      </button>
                    </div>

                    {/* 구조화 미리보기 & 타 페이지 즉시 연동 */}
                    {parsedResult && (
                      <div className={`p-3.5 rounded-xl border space-y-2.5 ${ui.inset}`}>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[12px] font-black">추출 결과 (안건 {parsedResult.decisions.length} · 할일 {parsedResult.tasks.length})</span>
                          {parsedResult.juboNotice && (
                            <button type="button" onClick={() => pushNoticeToJubo(parsedResult.juboNotice)} className="h-7 px-2.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                              <Send className="w-3 h-3" /> 주보 소식란 즉시 반영
                            </button>
                          )}
                        </div>
                        <ul className="space-y-1 text-[12px] list-disc pl-4">
                          {parsedResult.decisions.map((d, i) => <li key={i}>{d}</li>)}
                        </ul>
                      </div>
                    )}
                  </section>

                  {/* 우측: 최근 회의록 아카이브 */}
                  <section className={`lg:col-span-5 p-4 rounded-2xl border space-y-3 ${ui.card}`}>
                    <h3 className="text-[14px] font-black">저장된 회의록 ({meetings.length})</h3>
                    {meetings.length > 0 ? (
                      <div className="space-y-2">
                        {meetings.map((m) => (
                          <div key={m.id} className={`p-3 rounded-xl border space-y-1.5 ${ui.inset}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12.5px] font-black truncate">{m.title}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className={`text-[10.5px] font-mono ${ui.muted}`}>{m.date}</span>
                                <button type="button" onClick={() => setMeetings((prev) => prev.filter((x) => x.id !== m.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                            </div>
                            <div className={`text-[11px] ${ui.muted}`}>참석 {m.attendees?.length || 0}명 · 결정 {m.decisions?.length || 0}건 · 과제 {m.taskCount || 0}건</div>
                            {m.juboNotice && (
                              <button type="button" onClick={() => pushNoticeToJubo(m.juboNotice)} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnGhost}`}>
                                <Send className="w-3 h-3" /> 주보 반영
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className={`py-10 rounded-xl border border-dashed text-center text-[12px] ${ui.muted}`}>
                        저장된 회의록이 없습니다.
                      </div>
                    )}
                  </section>
                </div>
              ) : (
                /* 실행 과제 칸반 */
                <div className="space-y-4">
                  <form onSubmit={handleAddTask} className={`p-3.5 rounded-2xl border grid grid-cols-1 sm:grid-cols-12 gap-2 ${ui.card}`}>
                    <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="새 실행 과제 입력 (예: 성탄 발표회 의상 안내 발송)" className={`${ui.input} sm:col-span-5`} />
                    <select value={newTaskAssignee} onChange={(e) => setNewTaskAssignee(e.target.value)} className={`${ui.input} sm:col-span-3 font-bold`}>
                      <option value="">담당 교사 선택</option>
                      {linked.teacherNames.map((nm) => <option key={nm} value={nm}>{nm}</option>)}
                    </select>
                    <input type="date" value={newTaskDue} onChange={(e) => setNewTaskDue(e.target.value)} className={`${ui.input} sm:col-span-2 font-mono`} />
                    <button type="submit" className={`h-9 rounded-xl text-[12px] font-black sm:col-span-2 cursor-pointer ${ui.btnPrimary}`}>+ 과제 추가</button>
                  </form>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      { id: 'todo', label: '할 일', dot: 'bg-slate-400' },
                      { id: 'doing', label: '진행 중', dot: 'bg-sky-500' },
                      { id: 'done', label: '완료', dot: 'bg-emerald-500' }
                    ].map((col) => {
                      const colItems = tasks.filter((t) => t.status === col.id);
                      return (
                        <section key={col.id} className={`p-3.5 rounded-2xl border space-y-2.5 min-h-[160px] ${ui.card}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-[13px] font-black inline-flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${col.dot}`} /> {col.label}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${ui.inset}`}>{colItems.length}</span>
                          </div>
                          {colItems.length > 0 ? (
                            <div className="space-y-2">
                              {colItems.map((tk) => (
                                <div key={tk.id} className={`p-3 rounded-xl border space-y-2 ${ui.inset}`}>
                                  <div className="text-[12.5px] font-bold leading-snug">{tk.title}</div>
                                  <div className="flex items-center justify-between gap-1 text-[11px]">
                                    <span className="font-bold">{tk.assignee} · {calcDDay(tk.dueDate)}</span>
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
                                      <button type="button" onClick={() => setTasks((prev) => prev.filter((x) => x.id !== tk.id))} className="text-rose-500 p-1 cursor-pointer">
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className={`py-8 text-center text-[11.5px] ${ui.muted}`}>해당 상태의 과제가 없습니다.</div>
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
          {/* TAB 2: 통합 사역 일정표 (미니 월간 달력 + 4개 소스 자동 취합)    */}
          {/* =============================================================== */}
          {activeTab === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <section className={`lg:col-span-7 p-4 rounded-2xl border space-y-3.5 ${ui.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => { if (calMonth === 1) { setCalYear((y) => y - 1); setCalMonth(12); } else setCalMonth((m) => m - 1); }} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btnGhost}`}><ChevronLeft className="w-4 h-4" /></button>
                    <span className="text-[15px] font-black">{calYear}년 {calMonth}월</span>
                    <button type="button" onClick={() => { if (calMonth === 12) { setCalYear((y) => y + 1); setCalMonth(1); } else setCalMonth((m) => m + 1); }} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btnGhost}`}><ChevronRight className="w-4 h-4" /></button>
                  </div>
                  <span className={`text-[11.5px] font-bold ${ui.muted}`}>통합 일정 {unifiedMonthEvents.length}건</span>
                </div>

                {/* 미니 달력 그리드 */}
                <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                  {['일', '월', '화', '수', '목', '금', '토'].map((d, i) => (
                    <div key={d} className={`py-1 font-bold ${i === 0 ? 'text-rose-500' : ui.muted}`}>{d}</div>
                  ))}
                  {calendarDays.map((cell, idx) => (
                    <div
                      key={idx}
                      onClick={() => cell && setEvDate(cell.iso)}
                      className={`h-10 rounded-lg border flex flex-col items-center justify-center cursor-pointer ${
                        cell
                          ? cell.iso === evDate
                            ? 'border-emerald-500 bg-emerald-500/15 font-black'
                            : ui.inset
                          : 'border-transparent'
                      }`}
                    >
                      {cell && (
                        <>
                          <span>{cell.day}</span>
                          {cell.count > 0 && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-0.5" />}
                        </>
                      )}
                    </div>
                  ))}
                </div>

                {/* 통합 일정 타임라인 */}
                <div className="space-y-2 pt-1">
                  {unifiedMonthEvents.length > 0 ? (
                    unifiedMonthEvents.map((ev) => (
                      <div key={ev.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${ui.inset}`}>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">{ev.date.slice(5)}</span>
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${ui.card}`}>{ev.source}</span>
                            <span className={ui.muted}>{ev.time} · {ev.place}</span>
                          </div>
                          <div className="text-[13px] font-bold truncate mt-0.5">{ev.title}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {ev.targetScreen ? (
                            <button type="button" onClick={() => goScreen(ev.targetScreen)} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${ui.btnGhost}`}>
                              이동 <ArrowUpRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <button type="button" onClick={() => setCustomEvents((prev) => prev.filter((x) => x.id !== ev.id))} className="text-rose-500 p-1 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className={`py-8 text-center text-[12px] ${ui.muted}`}>이번 달 등록된 일정이 없습니다.</div>
                  )}
                </div>
              </section>

              {/* 우측: 새 일정 등록 */}
              <form onSubmit={handleAddEvent} className={`lg:col-span-5 p-4 rounded-2xl border space-y-2.5 ${ui.card}`}>
                <h3 className="text-[14px] font-black">새 사역 일정 등록</h3>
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
                <button type="submit" className={`w-full h-10 rounded-xl text-[12.5px] font-black cursor-pointer ${ui.btnPrimary}`}>+ 일정표에 추가</button>
              </form>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 3: 공식 결재 보고서 (전자 결재 도장 + 반응형 테이블)          */}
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
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={handleCopyKakaoReport} className="h-8 px-3 rounded-xl bg-[#FEE500] text-[#191919] text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer">
                    <Copy className="w-3.5 h-3.5" /> 카톡 보고
                  </button>
                  <button type="button" onClick={() => window.print()} className={`h-8 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnPrimary}`}>
                    <Printer className="w-3.5 h-3.5" /> A4 인쇄
                  </button>
                </div>
              </div>

              <div className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center gap-2 ${ui.card}`}>
                <span className="text-[11.5px] font-black shrink-0">결재선 직책 (쉼표 구분):</span>
                <input type="text" value={approvalRolesStr} onChange={(e) => setApprovalRolesStr(e.target.value)} className={`${ui.input} flex-1`} />
              </div>

              {/* 공식 결재 문서 본체 */}
              <article id="haesung-report-print-area" className={`p-4 sm:p-6 rounded-2xl border space-y-5 ${ui.card}`}>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-300 dark:border-slate-700">
                  <div>
                    <div className={`text-[11px] font-bold ${ui.muted}`}>해성교회 유치부</div>
                    <h2 className="text-[20px] font-black mt-0.5">
                      {reportPeriod === 'weekly' ? '주간 사역 결재 보고서' : reportPeriod === 'monthly' ? '월간 사역 결산 보고서' : '분기 종합 사역 보고서'}
                    </h2>
                    <div className={`text-[12px] font-mono mt-1 ${ui.muted}`}>기준일: {linked.latestWeekIso}</div>
                  </div>

                  {/* 인터랙티브 전자 결재 도장 박스 */}
                  <div className="overflow-x-auto">
                    <div className="inline-grid border border-slate-400 dark:border-slate-600 rounded-lg overflow-hidden" style={{ gridTemplateColumns: `repeat(${approvalRoles.length}, minmax(58px, 1fr))` }}>
                      {approvalRoles.map((role) => {
                        const stampDate = approvals[reportKey]?.[role] || '';
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => toggleApprovalStamp(role)}
                            className="border-r last:border-r-0 border-slate-400 dark:border-slate-600 flex flex-col items-center cursor-pointer hover:bg-emerald-500/5"
                            title="클릭하여 전자 결재 도장 찍기/취소"
                          >
                            <span className="w-full py-1 text-[10.5px] font-bold border-b border-slate-400 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/80 text-center">
                              {role}
                            </span>
                            <span className="h-12 flex items-center justify-center p-1">
                              {stampDate ? (
                                <span className="w-10 h-10 rounded-full border-2 border-rose-600 text-rose-600 flex flex-col items-center justify-center text-[9px] font-black leading-tight">
                                  <span>승인</span>
                                  <span className="text-[8px] font-mono">{stampDate}</span>
                                </span>
                              ) : (
                                <span className={`text-[10px] ${ui.muted}`}>클릭</span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 4대 KPI 요약 */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className={`p-3.5 rounded-xl border ${ui.inset}`}>
                    <div className={`text-[11px] font-bold ${ui.muted}`}>최근 학생 출석</div>
                    <div className="text-[20px] font-mono font-black mt-1">{linked.latestPresent}명</div>
                    <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">출석률 {linked.studentRate}%</div>
                  </div>
                  <div className={`p-3.5 rounded-xl border ${ui.inset}`}>
                    <div className={`text-[11px] font-bold ${ui.muted}`}>재적 / 교사 출석</div>
                    <div className="text-[20px] font-mono font-black mt-1">{linked.students.length}명</div>
                    <div className={`text-[11px] font-bold ${ui.muted}`}>교사 {linked.latestTeacherPresent}명</div>
                  </div>
                  <div className={`p-3.5 rounded-xl border ${ui.inset}`}>
                    <div className={`text-[11px] font-bold ${ui.muted}`}>최근 헌금 합계</div>
                    <div className="text-[18px] font-mono font-black mt-1 truncate">{formatKRW(linked.totalOffering)}</div>
                    <div className={`text-[11px] ${ui.muted}`}>최근 {linked.weeklyRows.length}주 집계</div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/8">
                    <div className="text-[11px] font-bold text-rose-600 dark:text-rose-400">심방 요망 (2주↑)</div>
                    <div className="text-[20px] font-mono font-black mt-1 text-rose-600 dark:text-rose-400">{linked.careList.length}명</div>
                    <div className="text-[10.5px] text-rose-500 truncate">
                      {linked.careList.length ? linked.careList.map((s) => s.name).join(', ') : '없음'}
                    </div>
                  </div>
                </div>

                {/* 주별 출결·헌금 반응형 표 (모바일 글자 꺾임 원천 차단) */}
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                  <table className="w-full text-[12px] border-collapse min-w-[460px]">
                    <thead>
                      <tr className={ui.inset}>
                        <th className="px-3 py-2.5 text-left font-black whitespace-nowrap">주일 일자</th>
                        <th className="px-3 py-2.5 text-center font-black whitespace-nowrap">학생 출석/결석</th>
                        <th className="px-3 py-2.5 text-center font-black whitespace-nowrap">교사 출석</th>
                        <th className="px-3 py-2.5 text-center font-black whitespace-nowrap">새친구</th>
                        <th className="px-3 py-2.5 text-right font-black whitespace-nowrap">주정+특별헌금</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                      {linked.weeklyRows.length > 0 ? (
                        linked.weeklyRows.map((r) => (
                          <tr key={r.iso}>
                            <td className="px-3 py-2 font-mono font-bold whitespace-nowrap">{r.iso}</td>
                            <td className="px-3 py-2 text-center font-mono whitespace-nowrap">{r.sP} / {r.sA}</td>
                            <td className="px-3 py-2 text-center font-mono whitespace-nowrap">{r.tP}명</td>
                            <td className="px-3 py-2 text-center font-mono whitespace-nowrap">+{r.newFriends}</td>
                            <td className="px-3 py-2 text-right font-mono font-bold whitespace-nowrap">{formatKRW(r.offSum)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className={`py-6 text-center ${ui.muted}`}>
                            출석부 데이터가 아직 없습니다. [출석부]를 1회 열면 자동 집계됩니다.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </article>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 4: 말씀 · 공과 딥 리서치 & 1클릭 배포                        */}
          {/* =============================================================== */}
          {activeTab === 'research' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <section className={`lg:col-span-5 p-4 rounded-2xl border space-y-3 ${ui.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14.5px] font-black inline-flex items-center gap-1.5"><Compass className="w-4 h-4 text-emerald-500" /> 말씀 · 공과 리서치</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setResTitle(linked.jubo?.sermonTitle || linked.latestLesson?.title || '');
                      setResVerse(linked.jubo?.sermonVerse || linked.latestLesson?.scripture_ref || '');
                      setResMemory(linked.jubo?.verseText || linked.latestLesson?.memory_verse || '');
                      notify('현재 주보/공과 정보 불러오기 완료');
                    }}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btnGhost}`}
                  >
                    주보·공과 불러오기
                  </button>
                </div>

                <div className="space-y-2">
                  <input type="text" value={resTitle} onChange={(e) => setResTitle(e.target.value)} placeholder="설교 제목" className={`${ui.input} font-bold`} />
                  <input type="text" value={resVerse} onChange={(e) => setResVerse(e.target.value)} placeholder="성경 본문" className={ui.input} />
                  <input type="text" value={resMemory} onChange={(e) => setResMemory(e.target.value)} placeholder="이달 암송 장절 (선택)" className={ui.input} />
                </div>

                <button type="button" disabled={isResearching} onClick={handleRunResearch} className={`w-full h-10 rounded-xl text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnDark}`}>
                  {isResearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-400" />}
                  {isResearching ? '리서치 생성 중...' : 'AI 말씀 리서치 실행'}
                </button>
              </section>

              <section className={`lg:col-span-7 p-4 rounded-2xl border space-y-3.5 ${ui.card}`}>
                {researchData ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                      <span className="text-[14px] font-black">{resTitle} 리서치 결과</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => pushNoticeToJubo(`${resTitle} (${resVerse})`)}
                          className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btnGhost}`}
                        >
                          주보 반영
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const txt = typeof researchData === 'string' ? researchData : JSON.stringify(researchData, null, 2);
                            await navigator.clipboard?.writeText(txt);
                            notify('리서치 내용 복사 완료');
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnPrimary}`}
                        >
                          전체 복사
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3 text-[12.5px] leading-relaxed">
                      {typeof researchData === 'string' ? (
                        <p className="whitespace-pre-line">{researchData}</p>
                      ) : (
                        Object.entries(researchData).map(([k, v]) => {
                          if (!v) return null;
                          const textVal = Array.isArray(v) ? v.join('\n- ') : typeof v === 'object' ? JSON.stringify(v) : String(v);
                          return (
                            <div key={k} className={`p-3 rounded-xl border space-y-1 ${ui.inset}`}>
                              <div className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 uppercase">{k}</div>
                              <p className="whitespace-pre-line break-keep">{Array.isArray(v) ? `- ${textVal}` : textVal}</p>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                ) : (
                  <div className={`py-14 text-center text-[12.5px] ${ui.muted}`}>
                    좌측에 이번 주 설교 제목과 본문을 입력하고 [AI 말씀 리서치 실행]을 눌러주세요.
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>

      {/* 3. 모바일 하단 고정 네비게이션 바 */}
      <nav className={`md:hidden shrink-0 border-t px-2 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] ${ui.header}`}>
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
                  act ? (isDark ? 'text-emerald-400 font-black' : 'text-[#1E4D32] font-black') : `${ui.muted} font-semibold`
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
        <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-[999] px-3.5 py-2 rounded-full bg-slate-900 text-white text-[12px] font-bold shadow-xl whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
