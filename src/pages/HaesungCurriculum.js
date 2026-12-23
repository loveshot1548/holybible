// src/pages/HaesungCurriculum.js
// 해성교회 유치부 하나바이블 공과 — 교사용 원페이퍼 실행 허브 (분반 리모컨·타이머 · 핵심메시지·기도문 · 5세/7세 팁 · 대타브리핑 · 학부모미션 · Supabase 실시간 동기화)
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Cloud,
  CloudOff,
  ExternalLink,
  FileText,
  Gamepad2,
  Heart,
  Loader2,
  Monitor,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Scissors,
  Search,
  Send,
  Share2,
  Timer,
  Trash2,
  UserCheck,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';

const HANABIBLE_CHANNEL_URL = 'https://youtube.com/@hanabible?si=A4F7MXovY4PZ3XSq';
const LOCAL_CURRICULUM_KEY = 'haesung_curriculum_lessons_v3';
const JUBO_DATA_KEY = 'haesung_jubo_studio_v1';
const ATT_KEY = 'haesung_kindergarten_attendance_v2';
const SYNC_TABLE = 'haesung_curriculum_lessons';
const SYNC_EVENT = 'haesung:attendance-updated';
const WORSHIP_CUES_KEY = 'haesung_worship_live_cues_v4';
const WORSHIP_BC_NAME = 'haesung_worship_live_bc_v4';

const MATERIAL_CATEGORIES = [
  { id: 'common', label: '공통' },
  { id: 'class', label: '반별' },
  { id: 'prep', label: '사전분리' },
  { id: 'print', label: '인쇄' }
];

const VIDEO_TYPES = [
  { id: 'demo', label: '공과시연' },
  { id: 'story', label: '성경스토리' },
  { id: 'song', label: '찬양·율동' },
  { id: 'etc', label: '보조' }
];

const INITIAL_LESSONS = [
  {
    id: 'hana_6_2_u11_l40',
    curriculum_term: '6과정 2학기',
    unit_label: '11단원 40과',
    lesson_date: '2026-11-15',
    title: '하나님이 사람을 남자와 여자로 만드셨어요',
    scripture_ref: '창세기 1장 27절',
    memory_verse: '하나님이 자기 형상 곧 하나님의 형상대로 사람을 창조하시되 남자와 여자를 창조하시고 (창 1:27)',
    theme_song: '하나님 닮아갈래요',
    big_idea: '하나님은 창조 질서에 따라 남자와 여자를 각각 특별하고 소중하게 만드셨어요.',
    closing_prayer: '하나님 아버지, 우리를 남자와 여자로 특별하게 만들어 주셔서 감사해요. 하나님의 질서를 따라 서로 사랑하고 존중하며 살게 도와주세요. 예수님 이름으로 기도합니다. 아멘.',
    age5_tip: '스티커와 접는 선을 미리 살짝 접어두면 5세 아이들이 쉽게 완성해요.',
    age7_tip: '"친구와 다른 점이 왜 멋질까?" 질문 1개를 더 물어보고 발표시켜 주세요.',
    parent_mission: '오늘 밤 아이와 거울을 보며 "하나님이 너를 정말 멋지게 만드셨어!"라고 축복해 주세요.',
    videos: [
      { id: 'v1', type: 'demo', label: '공과시연', url: '' },
      { id: 'v2', type: 'story', label: '성경스토리', url: '' },
      { id: 'v3', type: 'song', label: '찬양·율동', url: '' }
    ],
    materials: [
      { id: 'm1', category: 'common', name: '색연필 · 사인펜 · 풀 (반별 1바구니)', qty: '전 반', assignee: '진행교사', done: false },
      { id: 'm2', category: 'prep', name: '공과 활동지 뜯어내기 및 스티커 사전 분리', qty: '원아수+3', assignee: '전도사님', done: false },
      { id: 'm3', category: 'class', name: '작품 보관 L자 파일 · 네임펜', qty: '반별 1', assignee: '담임교사', done: false },
      { id: 'm4', category: 'print', name: '가정 연계 암송 카드 (A4 4분할)', qty: '25부', assignee: '총무교사', done: false }
    ],
    printables: [
      { id: 'p1', title: '교사용 진행 요약지', spec: 'A4 흑백 10부', url: '', printed: false },
      { id: 'p2', title: '가정 연계 암송 카드', spec: '칼라 양면 25부', url: '', printed: false }
    ],
    timeline: [
      { id: 't1', minutes: '3분', phase: '도입 질문', guide: '출석 인사 후 반별 기도, 하나님이 만드신 남자와 여자의 특별한 모습 살펴보기', done: false },
      { id: 't2', minutes: '10분', phase: '공과 만들기', guide: '시연 영상 순서대로 도안 색칠·접기·스티커 붙이기 진행', done: false },
      { id: 't3', minutes: '5분', phase: '놀이 · 적용', guide: '거울 표정 따라하기 놀이 후 친구와 가족을 존중하는 약속 나누기', done: false },
      { id: 't4', minutes: '2분', phase: '마무리 기도', guide: '아래 마무리 기도문을 아이들과 한 문장씩 따라 기도하며 마침', done: false }
    ],
    play_guide: '[거울 표정 따라하기]\n1. 교사가 "하나님이 만드신 기쁜 얼굴!"을 외치면 아이들이 표정을 지어요.\n2. 옆 친구와 눈을 맞추고 "하나님이 너를 멋지게 만드셨어!" 축복하며 하이파이브해요.',
    teacher_notice: '토요일 오후까지 사전 분리 완료 예정. 주일 오전 10:30 교사 기도회 때 반별 바구니 수령해 주세요.',
    updated_by: '전도사님',
    updated_at: new Date().toISOString()
  },
  {
    id: 'hana_6_2_u11_l41',
    curriculum_term: '6과정 2학기',
    unit_label: '11단원 41과',
    lesson_date: '2026-11-22',
    title: '나쁜 습관을 멈춰요',
    scripture_ref: '고린도전서 6장 12절',
    memory_verse: '모든 것이 내게 가하나 다 유익한 것이 아니요 (고전 6:12)',
    theme_song: '하나님 기뻐하시는 어린이',
    big_idea: '예수님의 힘으로 하나님이 기뻐하지 않으시는 나쁜 습관을 멈출 수 있어요.',
    closing_prayer: '하나님 아버지, 우리 마음과 몸을 지켜 주세요. 나쁜 습관은 예수님 이름으로 멈추고, 하나님이 기뻐하시는 좋은 습관을 지키며 자라게 해주세요. 예수님 이름으로 기도합니다. 아멘.',
    age5_tip: '5세 반은 가위질 없이 미리 오려둔 재료를 풀로 붙이게 해주세요.',
    age7_tip: '내가 이번 주에 고치고 싶은 습관 1가지를 직접 말해보게 해주세요.',
    parent_mission: '이번 주 가정에서 "하나님이 기뻐하시는 좋은 습관 1가지"를 정해 칭찬 스티커를 붙여 주세요.',
    videos: [
      { id: 'v1', type: 'demo', label: '공과시연', url: '' },
      { id: 'v2', type: 'story', label: '성경스토리', url: '' }
    ],
    materials: [
      { id: 'm1', category: 'common', name: '안전가위 · 딱풀 · 색연필', qty: '반별 1', assignee: '진행교사', done: false },
      { id: 'm2', category: 'prep', name: '신호등(초록/빨강) O·X 막대 제작', qty: '반별 1', assignee: '전도사님', done: false }
    ],
    printables: [{ id: 'p1', title: '좋은 습관 약속 스티커판', spec: '칼라 25부', url: '', printed: false }],
    timeline: [
      { id: 't1', minutes: '3분', phase: '도입 질문', guide: '한 주간 잘 지킨 약속 나누기 및 시작 기도', done: false },
      { id: 't2', minutes: '10분', phase: '공과 활동', guide: '교재 활동지 완성 및 이름 적기', done: false },
      { id: 't3', minutes: '5분', phase: '놀이 · 적용', guide: '신호등 멈춰/출발 놀이로 좋은 습관 구별하기', done: false },
      { id: 't4', minutes: '2분', phase: '마무리 기도', guide: '마무리 기도문 따라 기도 후 가정 미션 안내', done: false }
    ],
    play_guide: '[습관 신호등 놀이]\n1. 교사가 생활 속 행동을 말하면 초록(좋아요) / 빨강(멈춰요) 동작을 취해요.\n2. 빨강이 나오면 "예수님 이름으로 멈춰요!"를 함께 외쳐요.',
    teacher_notice: '5세 반은 미리 오려둔 재료를 배부해 주세요.',
    updated_by: '전도사님',
    updated_at: new Date().toISOString()
  }
];

function parseYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

function parseMinutesToSec(str) {
  const m = String(str || '').match(/(\d+)/);
  return Math.max(60, (m ? Number(m[1]) : 5) * 60);
}

function formatMMSS(sec) {
  const s = Math.max(0, sec);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function buildKindergartenSearchUrl(query) {
  const q = `하나바이블 유치부 ${String(query || '').trim()}`.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

function loadLocalLessons() {
  try {
    const raw = localStorage.getItem(LOCAL_CURRICULUM_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch (_) {}
  return INITIAL_LESSONS;
}

function saveLocalLessons(list) {
  try {
    localStorage.setItem(LOCAL_CURRICULUM_KEY, JSON.stringify(list));
  } catch (_) {}
}

function loadTeachersFromAttendance() {
  try {
    const att = JSON.parse(localStorage.getItem(ATT_KEY) || 'null');
    if (Array.isArray(att?.teachers) && att.teachers.length > 0) {
      return att.teachers.map((t) => String(t?.name || '').trim()).filter(Boolean);
    }
  } catch (_) {}
  return ['전도사님', '진행교사', '담임교사', '총무교사'];
}

function dbRowToLesson(row) {
  return {
    id: row.id,
    curriculum_term: row.curriculum_term || '6과정 2학기',
    unit_label: row.unit_label || '',
    lesson_date: row.lesson_date || '',
    title: row.title || '제목 없음',
    scripture_ref: row.scripture_ref || '',
    memory_verse: row.memory_verse || '',
    theme_song: row.theme_song || '',
    big_idea: row.big_idea || '',
    closing_prayer: row.closing_prayer || '',
    age5_tip: row.age5_tip || '',
    age7_tip: row.age7_tip || '',
    parent_mission: row.parent_mission || '',
    videos: Array.isArray(row.videos_json) ? row.videos_json : [],
    materials: Array.isArray(row.materials_json) ? row.materials_json : [],
    printables: Array.isArray(row.printables_json) ? row.printables_json : [],
    timeline: Array.isArray(row.timeline_json) ? row.timeline_json : [],
    play_guide: row.play_guide || '',
    teacher_notice: row.teacher_notice || '',
    updated_by: row.updated_by || '전도사님',
    updated_at: row.updated_at || new Date().toISOString()
  };
}

function lessonToDbRow(lesson) {
  return {
    id: lesson.id,
    curriculum_term: lesson.curriculum_term || '6과정 2학기',
    unit_label: lesson.unit_label || '',
    lesson_date: lesson.lesson_date || '',
    title: lesson.title || '제목 없음',
    scripture_ref: lesson.scripture_ref || '',
    memory_verse: lesson.memory_verse || '',
    theme_song: lesson.theme_song || '',
    big_idea: lesson.big_idea || '',
    closing_prayer: lesson.closing_prayer || '',
    age5_tip: lesson.age5_tip || '',
    age7_tip: lesson.age7_tip || '',
    parent_mission: lesson.parent_mission || '',
    videos_json: Array.isArray(lesson.videos) ? lesson.videos : [],
    materials_json: Array.isArray(lesson.materials) ? lesson.materials : [],
    printables_json: Array.isArray(lesson.printables) ? lesson.printables : [],
    timeline_json: Array.isArray(lesson.timeline) ? lesson.timeline : [],
    play_guide: lesson.play_guide || '',
    teacher_notice: lesson.teacher_notice || '',
    updated_by: lesson.updated_by || '전도사님',
    updated_at: new Date().toISOString()
  };
}

async function copyTextSafe(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (_) {
    return false;
  }
}

export default function HaesungCurriculum({ isDarkMode, onBack, setActiveScreen, onToast, embedded = false }) {
  const [sysDark, setSysDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSysDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark = typeof isDarkMode === 'boolean' ? isDarkMode : sysDark;

  const [lessons, setLessons] = useState(loadLocalLessons);
  const [selectedId, setSelectedId] = useState(() => loadLocalLessons()[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [syncStatus, setSyncStatus] = useState('connecting');
  const [toastMsg, setToastMsg] = useState('');
  const [editorName, setEditorName] = useState(() => {
    try {
      return localStorage.getItem('haesung_curriculum_editor_name') || '전도사님';
    } catch (_) {
      return '전도사님';
    }
  });

  // 분반 리모컨 (수업 모드 + 타이머)
  const [liveClassOpen, setLiveClassOpen] = useState(false);
  const [liveStepIdx, setLiveStepIdx] = useState(0);
  const [timerSec, setTimerSec] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);

  const [newVideoType, setNewVideoType] = useState('demo');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newMatCat, setNewMatCat] = useState('common');
  const [newMatName, setNewMatName] = useState('');
  const [newMatQty, setNewMatQty] = useState('');
  const [newMatAssignee, setNewMatAssignee] = useState('전도사님');
  const [newPrintTitle, setNewPrintTitle] = useState('');
  const [newPrintSpec, setNewPrintSpec] = useState('');
  const [newPrintUrl, setNewPrintUrl] = useState('');
  const [newLessonForm, setNewLessonForm] = useState({
    curriculum_term: '6과정 2학기',
    unit_label: '',
    lesson_date: new Date().toISOString().slice(0, 10),
    title: '',
    scripture_ref: '',
    memory_verse: '',
    theme_song: '',
    big_idea: '',
    closing_prayer: '',
    demoUrl: '',
    storyUrl: '',
    songUrl: ''
  });

  const teachers = useMemo(() => loadTeachersFromAttendance(), []);
  const saveTimerRef = useRef(null);
  const rootRef = useRef(null);

  // iOS Safari 첫 진입 시 스크롤 잠김 방지 (마운트 직후 1px 리플로우)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const target = embedded ? rootRef.current?.closest('main') : rootRef.current;
      if (target) {
        target.scrollTop = 1;
        target.scrollTop = 0;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [embedded]);

  const notify = useCallback(
    (msg) => {
      setToastMsg(msg);
      if (typeof onToast === 'function') onToast(msg);
      setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2400);
    },
    [onToast]
  );

  const fetchFromCloud = useCallback(async (silent = false) => {
    if (!supabase) {
      setSyncStatus('local');
      return;
    }
    if (!silent) setSyncStatus('syncing');
    try {
      const { data, error } = await supabase
        .from(SYNC_TABLE)
        .select('*')
        .order('lesson_date', { ascending: false });
      if (error) throw error;
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map(dbRowToLesson);
        setLessons(mapped);
        saveLocalLessons(mapped);
        setSelectedId((prev) => (mapped.some((l) => l.id === prev) ? prev : mapped[0].id));
      } else {
        const localInit = loadLocalLessons();
        await supabase.from(SYNC_TABLE).upsert(localInit.map(lessonToDbRow), { onConflict: 'id' });
      }
      setSyncStatus('live');
    } catch (_) {
      setSyncStatus('local');
    }
  }, []);

  useEffect(() => {
    fetchFromCloud(false);
    if (!supabase) return undefined;

    const channel = supabase
      .channel('haesung_curriculum_realtime_v3')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: SYNC_TABLE },
        (payload) => {
          if (payload.eventType === 'DELETE' && payload.old?.id) {
            setLessons((prev) => {
              const next = prev.filter((l) => l.id !== payload.old.id);
              saveLocalLessons(next);
              return next;
            });
          } else if (payload.new?.id) {
            const incoming = dbRowToLesson(payload.new);
            setLessons((prev) => {
              const exists = prev.some((l) => l.id === incoming.id);
              const next = exists
                ? prev.map((l) => (l.id === incoming.id ? incoming : l))
                : [incoming, ...prev];
              next.sort((a, b) => String(b.lesson_date || '').localeCompare(String(a.lesson_date || '')));
              saveLocalLessons(next);
              return next;
            });
          }
          setSyncStatus('live');
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setSyncStatus('live');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchFromCloud]);

  const pushLessonToCloud = useCallback(async (lesson) => {
    if (!supabase) return;
    setSyncStatus('syncing');
    try {
      const { error } = await supabase.from(SYNC_TABLE).upsert(lessonToDbRow(lesson), { onConflict: 'id' });
      if (error) throw error;
      setSyncStatus('live');
    } catch (_) {
      setSyncStatus('local');
    }
  }, []);

  const updateActiveLesson = useCallback(
    (updater, immediateCloud = false) => {
      setLessons((prev) => {
        const next = prev.map((item) => {
          if (item.id !== selectedId) return item;
          const patched = typeof updater === 'function' ? updater(item) : { ...item, ...updater };
          const stamped = { ...patched, updated_by: editorName, updated_at: new Date().toISOString() };
          if (immediateCloud) {
            pushLessonToCloud(stamped);
          } else {
            if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
            saveTimerRef.current = setTimeout(() => pushLessonToCloud(stamped), 420);
          }
          return stamped;
        });
        saveLocalLessons(next);
        return next;
      });
    },
    [selectedId, editorName, pushLessonToCloud]
  );

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return lessons;
    return lessons.filter((l) =>
      [
        l.curriculum_term,
        l.unit_label,
        l.title,
        l.scripture_ref,
        l.theme_song,
        l.big_idea,
        ...(l.materials || []).map((m) => m.name),
        ...(l.printables || []).map((p) => p.title)
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [lessons, searchQuery]);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === selectedId) || lessons[0] || null,
    [lessons, selectedId]
  );

  useEffect(() => {
    setActiveVideoIdx(0);
    setLiveClassOpen(false);
    setTimerRunning(false);
  }, [selectedId]);

  // 분반 리모컨 타이머
  useEffect(() => {
    if (!liveClassOpen || !timerRunning) return undefined;
    const id = setInterval(() => {
      setTimerSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [liveClassOpen, timerRunning]);

  const openLiveClass = () => {
    if (!activeLesson) return;
    const steps = activeLesson.timeline || [];
    setLiveStepIdx(0);
    setTimerSec(parseMinutesToSec(steps[0]?.minutes || '3분'));
    setTimerRunning(false);
    setLiveClassOpen(true);
  };

  const goLiveStep = (idx) => {
    const steps = activeLesson?.timeline || [];
    if (idx < 0 || idx >= steps.length) return;
    setLiveStepIdx(idx);
    setTimerSec(parseMinutesToSec(steps[idx]?.minutes || '5분'));
    setTimerRunning(false);
  };

  const prepStats = useMemo(() => {
    if (!activeLesson) return { done: 0, total: 0, pct: 0 };
    const mats = activeLesson.materials || [];
    const prints = activeLesson.printables || [];
    const total = mats.length + prints.length;
    const done = mats.filter((m) => m.done).length + prints.filter((p) => p.printed).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 100 };
  }, [activeLesson]);

  const handleSendToJubo = () => {
    if (!activeLesson) return;
    try {
      const prev = JSON.parse(localStorage.getItem(JUBO_DATA_KEY) || '{}');
      const songVid =
        (activeLesson.videos || []).find((v) => v.type === 'song' && v.url) ||
        (activeLesson.videos || []).find((v) => v.url);
      const chantVid = (activeLesson.videos || []).find((v) => v.type === 'story' && v.url);
      const formattedDate = activeLesson.lesson_date ? `${activeLesson.lesson_date.replace(/-/g, '.')}.` : prev.dateStr;
      const lessonMonth = activeLesson.lesson_date ? String(Number(activeLesson.lesson_date.slice(5, 7))) : prev.month;
      const merged = {
        ...prev,
        dateStr: formattedDate,
        month: lessonMonth || prev.month,
        sermonTitle: activeLesson.title,
        sermonVerse: activeLesson.scripture_ref,
        chantVerse: activeLesson.scripture_ref || prev.chantVerse || '',
        verseRef: activeLesson.scripture_ref || prev.verseRef || '',
        verseText: activeLesson.memory_verse || prev.verseText || '',
        themeSongTitle: activeLesson.theme_song ? `주제곡: ${activeLesson.theme_song}` : prev.themeSongTitle || '',
        songFooter: activeLesson.theme_song ? `"${activeLesson.theme_song}"` : prev.songFooter || '',
        songQrUrl: songVid?.url || prev.songQrUrl || '',
        verseQrUrl: chantVid?.url || prev.verseQrUrl || ''
      };
      localStorage.setItem(JUBO_DATA_KEY, JSON.stringify(merged));
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { source: 'curriculum-to-jubo' } }));
      notify('주보 스튜디오(설교·암송·주제곡·QR)에 반영되었습니다.');
    } catch (_) {
      notify('주보 전송 실패');
    }
  };

  const handleSendToWorshipLive = () => {
    if (!activeLesson) return;
    try {
      const ts = Date.now();
      const slides = [
        {
          id: `hc_intro_${ts}`,
          header: `${activeLesson.unit_label || '하나바이블 공과'} · ${activeLesson.scripture_ref || ''}`,
          text: activeLesson.title,
          sub: activeLesson.big_idea || ''
        }
      ];
      (activeLesson.videos || [])
        .filter((v) => v?.url && parseYoutubeId(v.url))
        .forEach((v, idx) => {
          slides.push({
            id: `hc_vid_${ts}_${idx}`,
            header: `${v.label || '공과 영상'} · ${activeLesson.title}`,
            text: '',
            sub: '',
            videoType: 'youtube',
            videoUrl: v.url
          });
        });
      const matNames = (activeLesson.materials || []).map((m) => m?.name).filter(Boolean);
      if (matNames.length > 0 || activeLesson.memory_verse) {
        slides.push({
          id: `hc_mat_${ts}`,
          header: '오늘의 공과 준비물 · 암송 말씀',
          text: activeLesson.memory_verse || '선생님과 함께 공과 활동을 시작해요!',
          sub: activeLesson.scripture_ref || '',
          materials: matNames
        });
      }
      const newCue = {
        id: `cue_hc_${ts}`,
        type: 'title',
        title: `[공과] ${activeLesson.unit_label || ''} ${activeLesson.title}`.trim().slice(0, 34),
        slides
      };
      const existing = JSON.parse(localStorage.getItem(WORSHIP_CUES_KEY) || '[]');
      localStorage.setItem(WORSHIP_CUES_KEY, JSON.stringify(Array.isArray(existing) ? [...existing, newCue] : [newCue]));
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel(WORSHIP_BC_NAME);
        bc.postMessage({ type: 'ADD_ART_CUE', cue: newCue });
        bc.close();
      }
      notify(`[${activeLesson.title}] 예배 송출창에 ${slides.length}장 전송 완료!`);
    } catch (_) {
      notify('송출창 전송 실패');
    }
  };

  const handleCopyTeacherKakao = async () => {
    if (!activeLesson) return;
    const matLines = (activeLesson.materials || [])
      .map((m) => `- [${m.done ? '완료' : '준비'}] ${m.name}${m.qty ? ` (${m.qty})` : ''}${m.assignee ? ` · ${m.assignee}` : ''}`)
      .join('\n');
    const vidLines = (activeLesson.videos || [])
      .filter((v) => v.url)
      .map((v) => `- ${v.label}: ${v.url}`)
      .join('\n');

    const msg = [
      `[해성유치부 공과] ${activeLesson.unit_label} (${activeLesson.lesson_date})`,
      `${activeLesson.title}`,
      `본문: ${activeLesson.scripture_ref}${activeLesson.theme_song ? ` · 찬양: ${activeLesson.theme_song}` : ''}`,
      activeLesson.big_idea ? `핵심: ${activeLesson.big_idea}` : '',
      '',
      `[영상]`,
      vidLines || `- 공식채널: ${HANABIBLE_CHANNEL_URL}`,
      '',
      `[준비물 ${prepStats.pct}%]`,
      matLines || '- 없음',
      activeLesson.closing_prayer ? `\n[마무리 기도]\n${activeLesson.closing_prayer}` : '',
      activeLesson.teacher_notice ? `\n[전달]\n${activeLesson.teacher_notice}` : ''
    ]
      .filter((x) => x !== '')
      .join('\n');

    const ok = await copyTextSafe(msg);
    notify(ok ? '교사방 안내문 복사 완료' : '복사 실패');
  };

  // 대타 선생님용 30초 속성 브리핑 복사
  const handleCopySubBriefing = async () => {
    if (!activeLesson) return;
    const demoUrl = (activeLesson.videos || []).find((v) => v.type === 'demo' && v.url)?.url || HANABIBLE_CHANNEL_URL;
    const msg = [
      `[해성유치부 대타 선생님 30초 브리핑]`,
      `오늘 공과: ${activeLesson.unit_label} · ${activeLesson.title} (${activeLesson.scripture_ref})`,
      activeLesson.big_idea ? `핵심 1줄: ${activeLesson.big_idea}` : '',
      `시연 영상: ${demoUrl}`,
      activeLesson.age5_tip ? `5세 팁: ${activeLesson.age5_tip}` : '',
      activeLesson.age7_tip ? `7세 팁: ${activeLesson.age7_tip}` : '',
      activeLesson.closing_prayer ? `\n[마무리 기도 — 그대로 읽어주세요]\n"${activeLesson.closing_prayer}"` : '',
      activeLesson.teacher_notice ? `\n[준비물/참고] ${activeLesson.teacher_notice}` : ''
    ]
      .filter((x) => x !== '')
      .join('\n');

    const ok = await copyTextSafe(msg);
    notify(ok ? '대타 30초 브리핑 복사 완료' : '복사 실패');
  };

  // 학부모 반 카톡방용 가정 연계 미션 1초 복사
  const handleCopyParentMission = async () => {
    if (!activeLesson) return;
    const songUrl = (activeLesson.videos || []).find((v) => v.type === 'song' && v.url)?.url || '';
    const msg = [
      `[해성교회 유치부 주일 말씀 나눔]`,
      `오늘 우리 아이들이 배운 말씀은 "${activeLesson.title}" (${activeLesson.scripture_ref}) 입니다.`,
      activeLesson.memory_verse ? `\n암송 말씀: ${activeLesson.memory_verse}` : '',
      activeLesson.parent_mission ? `\n[이번 주 가정 미션]\n${activeLesson.parent_mission}` : '',
      songUrl ? `\n주제 찬양 듣기: ${songUrl}` : ''
    ]
      .filter((x) => x !== '')
      .join('\n');

    const ok = await copyTextSafe(msg);
    notify(ok ? '학부모 카톡 미션 복사 완료' : '복사 실패');
  };

  const handleCreateLesson = async (e) => {
    e.preventDefault();
    if (!newLessonForm.title.trim()) return notify('제목을 입력해 주세요.');
    const videos = [];
    if (newLessonForm.demoUrl.trim()) videos.push({ id: `v_${Date.now()}_1`, type: 'demo', label: '공과시연', url: newLessonForm.demoUrl.trim() });
    if (newLessonForm.storyUrl.trim()) videos.push({ id: `v_${Date.now()}_2`, type: 'story', label: '성경스토리', url: newLessonForm.storyUrl.trim() });
    if (newLessonForm.songUrl.trim()) videos.push({ id: `v_${Date.now()}_3`, type: 'song', label: '찬양·율동', url: newLessonForm.songUrl.trim() });
    if (videos.length === 0) {
      videos.push(
        { id: `v_${Date.now()}_1`, type: 'demo', label: '공과시연', url: '' },
        { id: `v_${Date.now()}_2`, type: 'story', label: '성경스토리', url: '' }
      );
    }

    const created = {
      id: `hana_${Date.now()}`,
      curriculum_term: newLessonForm.curriculum_term.trim() || '6과정 2학기',
      unit_label: newLessonForm.unit_label.trim() || '신규 과',
      lesson_date: newLessonForm.lesson_date,
      title: newLessonForm.title.trim(),
      scripture_ref: newLessonForm.scripture_ref.trim(),
      memory_verse: newLessonForm.memory_verse.trim(),
      theme_song: newLessonForm.theme_song.trim(),
      big_idea: newLessonForm.big_idea.trim(),
      closing_prayer: newLessonForm.closing_prayer.trim(),
      age5_tip: '',
      age7_tip: '',
      parent_mission: '',
      videos,
      materials: [
        { id: `m_${Date.now()}_1`, category: 'common', name: '색연필 · 풀 · 반별 바구니', qty: '전 반', assignee: '진행교사', done: false },
        { id: `m_${Date.now()}_2`, category: 'prep', name: '활동지 · 스티커 사전 분리', qty: '원아수+3', assignee: editorName, done: false }
      ],
      printables: [],
      timeline: [
        { id: `t_${Date.now()}_1`, minutes: '3분', phase: '도입 질문', guide: '출석 인사 및 반별 기도', done: false },
        { id: `t_${Date.now()}_2`, minutes: '10분', phase: '공과 활동', guide: '시연 영상 순서대로 진행', done: false },
        { id: `t_${Date.now()}_3`, minutes: '5분', phase: '놀이 · 적용', guide: '찬양·놀이 및 삶에 적용 나누기', done: false },
        { id: `t_${Date.now()}_4`, minutes: '2분', phase: '마무리 기도', guide: '마무리 기도문 따라 기도하기', done: false }
      ],
      play_guide: '',
      teacher_notice: '',
      updated_by: editorName,
      updated_at: new Date().toISOString()
    };

    const next = [created, ...lessons];
    setLessons(next);
    saveLocalLessons(next);
    setSelectedId(created.id);
    setShowNewModal(false);
    setNewLessonForm({
      curriculum_term: '6과정 2학기',
      unit_label: '',
      lesson_date: new Date().toISOString().slice(0, 10),
      title: '',
      scripture_ref: '',
      memory_verse: '',
      theme_song: '',
      big_idea: '',
      closing_prayer: '',
      demoUrl: '',
      storyUrl: '',
      songUrl: ''
    });
    await pushLessonToCloud(created);
    notify('공과 등록 · 동기화 완료');
  };

  const handleDeleteLesson = async (id) => {
    if (!window.confirm('이 공과를 삭제할까요?')) return;
    const next = lessons.filter((l) => l.id !== id);
    setLessons(next);
    saveLocalLessons(next);
    setSelectedId(next[0]?.id || '');
    if (supabase) {
      try {
        await supabase.from(SYNC_TABLE).delete().eq('id', id);
      } catch (_) {}
    }
    notify('삭제되었습니다.');
  };

  const handleAddVideo = () => {
    if (!newVideoUrl.trim()) return notify('유튜브 링크를 입력해 주세요.');
    const typeMeta = VIDEO_TYPES.find((v) => v.id === newVideoType) || VIDEO_TYPES[0];
    const entry = { id: `v_${Date.now()}`, type: newVideoType, label: typeMeta.label, url: newVideoUrl.trim() };
    updateActiveLesson((cur) => ({ ...cur, videos: [...(cur.videos || []), entry] }), true);
    setNewVideoUrl('');
    notify('영상 추가 · 동기화 완료');
  };

  const handleAddMaterial = () => {
    if (!newMatName.trim()) return notify('준비물을 입력해 주세요.');
    const entry = {
      id: `m_${Date.now()}`,
      category: newMatCat,
      name: newMatName.trim(),
      qty: newMatQty.trim(),
      assignee: newMatAssignee,
      done: false
    };
    updateActiveLesson((cur) => ({ ...cur, materials: [...(cur.materials || []), entry] }), true);
    setNewMatName('');
    setNewMatQty('');
  };

  const handleAddPrintable = () => {
    if (!newPrintTitle.trim()) return notify('인쇄물 이름을 입력해 주세요.');
    const entry = {
      id: `p_${Date.now()}`,
      title: newPrintTitle.trim(),
      spec: newPrintSpec.trim() || 'A4',
      url: newPrintUrl.trim(),
      printed: false
    };
    updateActiveLesson((cur) => ({ ...cur, printables: [...(cur.printables || []), entry] }), true);
    setNewPrintTitle('');
    setNewPrintSpec('');
    setNewPrintUrl('');
  };

  const activeVideos = activeLesson?.videos || [];
  const currentVideo = activeVideos[activeVideoIdx] || activeVideos[0] || null;
  const currentYtId = parseYoutubeId(currentVideo?.url || '');

  const t = {
    page: isDark ? 'bg-[#0B0D12] text-zinc-100' : 'bg-[#F4F5F7] text-zinc-900',
    header: isDark ? 'bg-[#0F1218]/95 border-zinc-800/90' : 'bg-white/95 border-zinc-200/90',
    card: isDark ? 'bg-[#131720] border-zinc-800/90 text-zinc-100' : 'bg-white border-zinc-200/90 text-zinc-900',
    sub: isDark ? 'bg-[#181D28] border-zinc-800 text-zinc-200' : 'bg-zinc-50 border-zinc-200/80 text-zinc-800',
    border: isDark ? 'border-zinc-800' : 'border-zinc-200',
    muted: isDark ? 'text-zinc-400' : 'text-zinc-500',
    btnGhost: isDark
      ? 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-200'
      : 'bg-white hover:bg-zinc-50 border-zinc-200 text-zinc-700',
    btnPrimary: isDark
      ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950'
      : 'bg-[#1E4D32] hover:bg-[#163B26] text-white',
    input: isDark
      ? 'w-full min-w-0 h-8 px-2.5 rounded-lg text-[12px] bg-[#0B0D12] border border-zinc-700/90 text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-emerald-400'
      : 'w-full min-w-0 h-8 px-2.5 rounded-lg text-[12px] bg-white border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-[#1E4D32]',
    textarea: isDark
      ? 'w-full min-w-0 p-2.5 rounded-lg text-[12px] bg-[#0B0D12] border border-zinc-700/90 text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-emerald-400'
      : 'w-full min-w-0 p-2.5 rounded-lg text-[12px] bg-white border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-[#1E4D32]',
    catBadge: (id) => {
      if (isDark) {
        if (id === 'prep') return 'bg-amber-950/60 text-amber-300 border-amber-800/70';
        if (id === 'class') return 'bg-sky-950/60 text-sky-300 border-sky-800/70';
        if (id === 'print') return 'bg-violet-950/60 text-violet-300 border-violet-800/70';
        return 'bg-emerald-950/60 text-emerald-300 border-emerald-800/70';
      }
      if (id === 'prep') return 'bg-amber-50 text-amber-800 border-amber-200';
      if (id === 'class') return 'bg-sky-50 text-sky-800 border-sky-200';
      if (id === 'print') return 'bg-violet-50 text-violet-800 border-violet-200';
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
  };

  return (
    <div
      ref={rootRef}
      style={{ colorScheme: isDark ? 'dark' : 'light', WebkitOverflowScrolling: 'touch' }}
      className={
        embedded
          ? `w-full max-w-full pb-20 touch-pan-y ${t.page} font-sans antialiased`
          : `h-full min-h-0 w-full max-w-full overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-12 ${t.page} font-sans antialiased`
      }
    >
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @media (max-width: 767px) { input, select, textarea { font-size: 16px; } }
        @media print {
          body { background: #ffffff !important; color: #111827 !important; }
          .no-print { display: none !important; }
          .print-sheet {
            box-shadow: none !important;
            border: 1px solid #d4d4d8 !important;
            margin: 0 !important;
            padding: 10mm !important;
            background: #ffffff !important;
            color: #111827 !important;
          }
          @page { size: A4 portrait; margin: 10mm; }
        }
      `}</style>

      {/* 1. 초슬림 1줄 헤더 (포탈 내장 시 중복 고정 헤더 방지) */}
      <header className={`no-print ${embedded ? 'relative' : 'sticky top-0 z-30 pt-[env(safe-area-inset-top)]'} min-h-[48px] border-b backdrop-blur-md px-3 sm:px-5 ${t.header}`}>
        <div className="max-w-[1200px] h-full mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {onBack && (
              <button type="button" onClick={onBack} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${t.btnGhost}`} aria-label="뒤로가기">
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-[14px] font-black tracking-tight whitespace-nowrap truncate">유치부 공과</h1>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                syncStatus === 'live'
                  ? isDark ? 'bg-emerald-950/70 text-emerald-300' : 'bg-emerald-50 text-emerald-700'
                  : isDark ? 'bg-zinc-800 text-zinc-400' : 'bg-zinc-100 text-zinc-500'
              }`}
            >
              {syncStatus === 'live' ? <Cloud className="w-3 h-3" /> : syncStatus === 'syncing' ? <Loader2 className="w-3 h-3 animate-spin" /> : <CloudOff className="w-3 h-3" />}
              <span>{syncStatus === 'live' ? '실시간' : syncStatus === 'syncing' ? '동기화' : '로컬'}</span>
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <a href={HANABIBLE_CHANNEL_URL} target="_blank" rel="noreferrer" className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0" title="하나바이블 공식 유튜브">
              <Play className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">하나바이블</span>
            </a>
            <button type="button" onClick={() => fetchFromCloud(false)} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${t.btnGhost}`} title="새로고침">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            {!embedded && typeof setActiveScreen === 'function' && (
              <>
                <button type="button" onClick={() => setActiveScreen('juboStudio')} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 ${t.btnGhost}`}>
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>주보</span>
                </button>
                <button type="button" onClick={() => setActiveScreen('kindergartenAttendance')} className={`h-8 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 ${t.btnPrimary}`}>
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>출석</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. 메인 반응형 컨테이너 */}
      <main className="max-w-[1200px] mx-auto px-3 sm:px-5 pt-3 grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* 좌측(PC) / 상단(모바일): 공과 목록 */}
        <aside className="no-print lg:col-span-4 lg:sticky lg:top-[60px] space-y-2.5 min-w-0">
          <div className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar ${t.card}`}>
            <a href={HANABIBLE_CHANNEL_URL} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:underline">
              <Play className="w-3.5 h-3.5" /> @hanabible
            </a>
            <div className="flex items-center gap-1 shrink-0">
              {[
                { label: '시연', q: `${activeLesson?.unit_label || ''} 공과시연` },
                { label: '스토리', q: `${activeLesson?.unit_label || ''} 성경스토리` },
                { label: '찬양', q: `${activeLesson?.theme_song || '찬양 율동'}` }
              ].map((b) => (
                <a key={b.label} href={buildKindergartenSearchUrl(b.q)} target="_blank" rel="noreferrer" className={`px-2 py-0.5 rounded-md border text-[10.5px] font-semibold whitespace-nowrap ${t.btnGhost}`}>
                  {b.label}
                </a>
              ))}
            </div>
          </div>

          <div className={`p-3 rounded-xl border space-y-2.5 ${t.card}`}>
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${t.muted}`} />
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="과 · 제목 · 준비물 검색" className={`${t.input} pl-8`} />
              </div>
              <select
                value={editorName}
                onChange={(e) => {
                  setEditorName(e.target.value);
                  try { localStorage.setItem('haesung_curriculum_editor_name', e.target.value); } catch (_) {}
                }}
                className={`h-8 px-2 rounded-lg border text-[11px] font-semibold outline-none shrink-0 ${t.btnGhost}`}
                aria-label="작성자"
              >
                {Array.from(new Set(['전도사님', ...teachers])).map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
              <button type="button" onClick={() => setShowNewModal(true)} className={`h-8 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 ${t.btnPrimary}`}>
                <Plus className="w-3.5 h-3.5" /> 등록
              </button>
            </div>

            <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible lg:max-h-[calc(100dvh-210px)] lg:overflow-y-auto no-scrollbar pb-0.5">
              {filteredLessons.map((lesson) => {
                const isAct = activeLesson?.id === lesson.id;
                const mList = lesson.materials || [];
                const mDone = mList.filter((m) => m.done).length;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setSelectedId(lesson.id)}
                    className={`w-[205px] lg:w-full shrink-0 p-2.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                      isAct
                        ? isDark ? 'bg-emerald-500/15 border-emerald-500/50 text-white' : 'bg-zinc-900 border-zinc-900 text-white'
                        : `${t.sub} hover:border-zinc-400 dark:hover:border-zinc-600`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono opacity-75">
                      <span className="truncate">{lesson.unit_label || '유치부'}</span>
                      <span className="shrink-0">{(lesson.lesson_date || '').slice(5)}</span>
                    </div>
                    <div className="text-[12.5px] font-bold truncate">{lesson.title}</div>
                    <div className="flex items-center justify-between gap-2 text-[10.5px] opacity-75">
                      <span className="truncate">{lesson.scripture_ref || '-'}</span>
                      <span className="font-mono shrink-0">{mDone}/{mList.length}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* 우측(PC) / 하단(모바일): 원페이퍼 교사 실행 시트 */}
        {activeLesson && (
          <article className={`print-sheet lg:col-span-8 p-3.5 sm:p-5 rounded-xl border space-y-4 min-w-0 ${t.card}`}>
            {/* 상단 메타 + 실행 액션 바 */}
            <div className={`pb-3.5 border-b space-y-2.5 ${t.border}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className={`px-2 py-0.5 rounded text-[10.5px] font-bold whitespace-nowrap ${isDark ? 'bg-zinc-800 text-emerald-300' : 'bg-emerald-50 text-[#1E4D32]'}`}>
                    {activeLesson.unit_label}
                  </span>
                  <span className={`text-[11px] font-mono whitespace-nowrap ${t.muted}`}>{activeLesson.lesson_date}</span>
                  <span className={`hidden sm:inline text-[10.5px] truncate ${t.muted}`}>· {activeLesson.updated_by || '전도사님'}</span>
                </div>

                <div className="no-print flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full pb-0.5">
                  <button type="button" onClick={openLiveClass} className="h-7 px-2.5 rounded-lg bg-zinc-900 dark:bg-emerald-500 text-white dark:text-zinc-950 text-[11px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0">
                    <Timer className="w-3 h-3" /> 수업모드
                  </button>
                  <button type="button" onClick={() => setEditMode((v) => !v)} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 ${editMode ? t.btnPrimary + ' border-transparent' : t.btnGhost}`}>
                    <Pencil className="w-3 h-3" /> {editMode ? '완료' : '수정'}
                  </button>
                  <button type="button" onClick={handleCopySubBriefing} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 ${t.btnGhost}`} title="대타 선생님 30초 속성 브리핑 복사">
                    <UserCheck className="w-3 h-3" /> 대타공유
                  </button>
                  <button type="button" onClick={handleCopyTeacherKakao} className="h-7 px-2.5 rounded-lg bg-[#FEE500] hover:bg-amber-300 text-[#191919] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0">
                    <Share2 className="w-3 h-3" /> 교사방
                  </button>
                  <button type="button" onClick={() => window.print()} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 ${t.btnGhost}`}>
                    <Printer className="w-3 h-3" /> 출력
                  </button>
                  <button type="button" onClick={handleSendToWorshipLive} className="h-7 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0">
                    <Monitor className="w-3 h-3" /> 송출창
                  </button>
                  <button type="button" onClick={handleSendToJubo} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 ${t.btnPrimary}`}>
                    <Send className="w-3 h-3" /> 주보
                  </button>
                  <button type="button" onClick={() => handleDeleteLesson(activeLesson.id)} className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 text-rose-500 ${t.btnGhost}`} title="삭제">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {editMode ? (
                <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input type="text" value={activeLesson.title} onChange={(e) => updateActiveLesson({ title: e.target.value })} placeholder="공과 제목" className={`${t.input} font-bold sm:col-span-2`} />
                  <input type="text" value={activeLesson.unit_label} onChange={(e) => updateActiveLesson({ unit_label: e.target.value })} placeholder="단원 · 과" className={t.input} />
                  <input type="date" value={activeLesson.lesson_date} onChange={(e) => updateActiveLesson({ lesson_date: e.target.value })} className={t.input} />
                  <input type="text" value={activeLesson.scripture_ref} onChange={(e) => updateActiveLesson({ scripture_ref: e.target.value })} placeholder="성경 본문" className={t.input} />
                  <input type="text" value={activeLesson.theme_song} onChange={(e) => updateActiveLesson({ theme_song: e.target.value })} placeholder="주제 찬양" className={t.input} />
                  <input type="text" value={activeLesson.big_idea || ''} onChange={(e) => updateActiveLesson({ big_idea: e.target.value })} placeholder="핵심 메시지 (Big Idea 1줄)" className={`${t.input} sm:col-span-2`} />
                  <textarea rows={2} value={activeLesson.memory_verse} onChange={(e) => updateActiveLesson({ memory_verse: e.target.value })} placeholder="암송 말씀" className={`${t.textarea} sm:col-span-2`} />
                </div>
              ) : (
                <div className="space-y-2">
                  <h2 className="text-[16.5px] sm:text-[18px] font-black tracking-tight leading-snug break-keep">{activeLesson.title}</h2>
                  <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-medium ${t.muted}`}>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <BookOpen className="w-3.5 h-3.5" /> {activeLesson.scripture_ref || '-'}
                    </span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Music className="w-3.5 h-3.5" /> {activeLesson.theme_song || '-'}
                    </span>
                  </div>
                  {activeLesson.big_idea && (
                    <div className={`px-3 py-2 rounded-lg border-l-2 border-l-emerald-600 text-[12.5px] font-bold leading-relaxed break-keep ${t.sub}`}>
                      <span className={`text-[10px] font-mono font-bold mr-1.5 ${isDark ? 'text-emerald-400' : 'text-[#1E4D32]'}`}>핵심</span>
                      {activeLesson.big_idea}
                    </div>
                  )}
                  {activeLesson.memory_verse && (
                    <p className={`px-3 py-2 rounded-lg border text-[12px] leading-relaxed break-keep ${t.sub}`}>
                      <span className={`text-[10px] font-mono font-bold mr-1.5 ${t.muted}`}>암송</span>
                      {activeLesson.memory_verse}
                    </p>
                  )}
                </div>
              )}

              {/* 준비 진행률 슬림 바 */}
              <div className="flex items-center gap-2.5 pt-0.5">
                <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}>
                  <div className={`h-full transition-all duration-300 ${isDark ? 'bg-emerald-400' : 'bg-[#1E4D32]'}`} style={{ width: `${prepStats.pct}%` }} />
                </div>
                <span className="text-[10.5px] font-mono font-bold whitespace-nowrap">
                  {prepStats.done}/{prepStats.total} ({prepStats.pct}%)
                </span>
              </div>
            </div>

            {/* 5세 / 7세 1줄 눈높이 팁 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className={`p-2.5 rounded-xl border space-y-1 ${t.sub}`}>
                <span className={`text-[10.5px] font-black ${isDark ? 'text-sky-300' : 'text-sky-700'}`}>5세 눈높이 팁</span>
                {editMode ? (
                  <input type="text" value={activeLesson.age5_tip || ''} onChange={(e) => updateActiveLesson({ age5_tip: e.target.value })} placeholder="5세 반 보조 팁 1줄" className={t.input} />
                ) : (
                  <p className={`text-[12px] leading-relaxed break-keep ${t.muted}`}>{activeLesson.age5_tip || '미등록'}</p>
                )}
              </div>
              <div className={`p-2.5 rounded-xl border space-y-1 ${t.sub}`}>
                <span className={`text-[10.5px] font-black ${isDark ? 'text-violet-300' : 'text-violet-700'}`}>7세 눈높이 팁</span>
                {editMode ? (
                  <input type="text" value={activeLesson.age7_tip || ''} onChange={(e) => updateActiveLesson({ age7_tip: e.target.value })} placeholder="7세 반 심화 질문 1줄" className={t.input} />
                ) : (
                  <p className={`text-[12px] leading-relaxed break-keep ${t.muted}`}>{activeLesson.age7_tip || '미등록'}</p>
                )}
              </div>
            </div>

            {/* 영상 섹션 */}
            <section className="no-print space-y-2">
              <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-1 shrink-0">
                  {activeVideos.map((v, idx) => (
                    <div key={v.id} className="inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => setActiveVideoIdx(idx)}
                        className={`h-7 px-2.5 rounded-l-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer border ${
                          activeVideoIdx === idx ? t.btnPrimary + ' border-transparent' : t.btnGhost
                        }`}
                      >
                        <Play className="w-3 h-3" /> {v.label}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateActiveLesson((cur) => ({ ...cur, videos: (cur.videos || []).filter((x) => x.id !== v.id) }), true)}
                        className={`h-7 px-1.5 rounded-r-lg border-y border-r cursor-pointer ${t.btnGhost}`}
                        title="삭제"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                {currentYtId && (
                  <a href={`https://youtu.be/${currentYtId}`} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:underline">
                    유튜브 <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {currentYtId ? (
                <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${currentYtId}?rel=0&playsinline=1`}
                    title={currentVideo?.label || '영상'}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className={`p-3 rounded-xl border border-dashed flex flex-wrap items-center justify-between gap-2 ${t.sub}`}>
                  <span className={`text-[11.5px] ${t.muted}`}>[{currentVideo?.label || '공과시연'}] 링크 미등록</span>
                  <a href={buildKindergartenSearchUrl(`${activeLesson.unit_label} ${currentVideo?.label || '공과시연'}`)} target="_blank" rel="noreferrer" className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
                    <Play className="w-3.5 h-3.5" /> 영상 찾기
                  </a>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <select value={newVideoType} onChange={(e) => setNewVideoType(e.target.value)} className={`h-8 px-2 rounded-lg border text-[11px] font-semibold outline-none shrink-0 ${t.btnGhost}`}>
                  {VIDEO_TYPES.map((vt) => (
                    <option key={vt.id} value={vt.id}>{vt.label}</option>
                  ))}
                </select>
                <input type="url" value={newVideoUrl} onChange={(e) => setNewVideoUrl(e.target.value)} placeholder="유튜브 링크 붙여넣기" className={`${t.input} flex-1`} />
                <button type="button" onClick={handleAddVideo} className={`h-8 px-3 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${t.btnPrimary}`}>
                  추가
                </button>
              </div>
            </section>

            {/* 준비물 + 인쇄물 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <section className={`md:col-span-7 p-3 rounded-xl border space-y-2.5 min-w-0 ${t.sub}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-black inline-flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5" /> 준비물
                  </span>
                  <span className={`text-[10.5px] font-mono ${t.muted}`}>
                    {(activeLesson.materials || []).filter((m) => m.done).length}/{(activeLesson.materials || []).length}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {(activeLesson.materials || []).map((mat) => {
                    const cat = MATERIAL_CATEGORIES.find((c) => c.id === mat.category) || MATERIAL_CATEGORIES[0];
                    return (
                      <div key={mat.id} className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${t.card}`}>
                        <button
                          type="button"
                          onClick={() => updateActiveLesson((cur) => ({ ...cur, materials: (cur.materials || []).map((x) => (x.id === mat.id ? { ...x, done: !x.done } : x)) }), true)}
                          className="flex items-start gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span className={`w-4 h-4 mt-0.5 rounded border flex items-center justify-center shrink-0 ${mat.done ? (isDark ? 'bg-emerald-500 border-emerald-500 text-zinc-950' : 'bg-[#1E4D32] border-[#1E4D32] text-white') : (isDark ? 'border-zinc-600' : 'border-zinc-300')}`}>
                            {mat.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`px-1.5 py-[1px] rounded text-[9.5px] font-bold border whitespace-nowrap ${t.catBadge(cat.id)}`}>{cat.label}</span>
                              <span className={`text-[12px] font-semibold break-keep ${mat.done ? 'line-through opacity-50' : ''}`}>{mat.name}</span>
                            </div>
                            {(mat.qty || mat.assignee) && (
                              <div className={`text-[10.5px] mt-0.5 ${t.muted}`}>{[mat.qty, mat.assignee].filter(Boolean).join(' · ')}</div>
                            )}
                          </div>
                        </button>
                        <button type="button" onClick={() => updateActiveLesson((cur) => ({ ...cur, materials: (cur.materials || []).filter((x) => x.id !== mat.id) }), true)} className="no-print p-1 text-zinc-400 hover:text-rose-500 cursor-pointer shrink-0">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="no-print space-y-1.5 pt-1">
                  <div className="flex items-center gap-1.5">
                    <select value={newMatCat} onChange={(e) => setNewMatCat(e.target.value)} className={`h-8 px-1.5 rounded-lg border text-[11px] font-semibold outline-none shrink-0 ${t.btnGhost}`}>
                      {MATERIAL_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                    <input type="text" value={newMatName} onChange={(e) => setNewMatName(e.target.value)} placeholder="준비물 추가" className={`${t.input} flex-1`} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input type="text" value={newMatQty} onChange={(e) => setNewMatQty(e.target.value)} placeholder="수량" className={`${t.input} flex-1`} />
                    <select value={newMatAssignee} onChange={(e) => setNewMatAssignee(e.target.value)} className={`h-8 px-2 rounded-lg border text-[11px] font-semibold outline-none shrink-0 ${t.btnGhost}`}>
                      {Array.from(new Set(['전도사님', ...teachers])).map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                    <button type="button" onClick={handleAddMaterial} className={`h-8 px-3 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${t.btnPrimary}`}>
                      추가
                    </button>
                  </div>
                </div>
              </section>

              <section className={`md:col-span-5 p-3 rounded-xl border space-y-2.5 min-w-0 ${t.sub}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-black inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> 인쇄물 · 자료
                  </span>
                  <span className={`text-[10.5px] font-mono ${t.muted}`}>
                    {(activeLesson.printables || []).filter((p) => p.printed).length}/{(activeLesson.printables || []).length}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {(activeLesson.printables || []).map((pr) => (
                    <div key={pr.id} className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${t.card}`}>
                      <button
                        type="button"
                        onClick={() => updateActiveLesson((cur) => ({ ...cur, printables: (cur.printables || []).map((x) => (x.id === pr.id ? { ...x, printed: !x.printed } : x)) }), true)}
                        className="flex items-start gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span className={`w-4 h-4 mt-0.5 rounded border flex items-center justify-center shrink-0 ${pr.printed ? (isDark ? 'bg-emerald-500 border-emerald-500 text-zinc-950' : 'bg-[#1E4D32] border-[#1E4D32] text-white') : (isDark ? 'border-zinc-600' : 'border-zinc-300')}`}>
                          {pr.printed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <div className={`text-[12px] font-semibold truncate ${pr.printed ? 'line-through opacity-50' : ''}`}>{pr.title}</div>
                          <div className={`text-[10.5px] ${t.muted}`}>{pr.spec}</div>
                        </div>
                      </button>
                      <div className="no-print flex items-center gap-1 shrink-0">
                        {pr.url && (
                          <a href={pr.url} target="_blank" rel="noreferrer" className={`h-6 px-1.5 rounded border text-[10px] font-bold inline-flex items-center gap-0.5 whitespace-nowrap ${t.btnGhost}`}>
                            열기 <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        <button type="button" onClick={() => updateActiveLesson((cur) => ({ ...cur, printables: (cur.printables || []).filter((x) => x.id !== pr.id) }), true)} className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="no-print space-y-1.5 pt-1">
                  <div className="flex items-center gap-1.5">
                    <input type="text" value={newPrintTitle} onChange={(e) => setNewPrintTitle(e.target.value)} placeholder="인쇄물 이름" className={`${t.input} flex-1`} />
                    <input type="text" value={newPrintSpec} onChange={(e) => setNewPrintSpec(e.target.value)} placeholder="매수" className={`${t.input} w-20 shrink-0`} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input type="url" value={newPrintUrl} onChange={(e) => setNewPrintUrl(e.target.value)} placeholder="파일 링크 (선택)" className={`${t.input} flex-1`} />
                    <button type="button" onClick={handleAddPrintable} className={`h-8 px-3 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${t.btnPrimary}`}>
                      추가
                    </button>
                  </div>
                </div>
              </section>
            </div>

            {/* 진행 순서 + 마무리 기도문 + 놀이/학부모 미션/전달 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              {/* 좌측: 4단계 진행 순서 + 마무리 기도문 */}
              <div className="md:col-span-7 space-y-3 min-w-0">
                <section className={`p-3 rounded-xl border space-y-2 ${t.sub}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-black">진행 순서</span>
                    <button
                      type="button"
                      onClick={() => updateActiveLesson((cur) => ({ ...cur, timeline: [...(cur.timeline || []), { id: `t_${Date.now()}`, minutes: '5분', phase: '새 단계', guide: '', done: false }] }), true)}
                      className={`no-print h-6 px-2 rounded border text-[10.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${t.btnGhost}`}
                    >
                      <Plus className="w-3 h-3" /> 단계
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {(activeLesson.timeline || []).map((step, idx) => (
                      <div key={step.id} className={`p-2.5 rounded-lg border space-y-1.5 ${t.card}`}>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => updateActiveLesson((cur) => ({ ...cur, timeline: (cur.timeline || []).map((x) => (x.id === step.id ? { ...x, done: !x.done } : x)) }), true)}
                            className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                          >
                            <span className={`w-[18px] h-[18px] rounded-full text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${step.done ? t.btnPrimary : isDark ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-100 text-zinc-700'}`}>
                              {step.done ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                            </span>
                            <span className={`text-[10.5px] font-mono font-bold whitespace-nowrap shrink-0 ${isDark ? 'text-emerald-400' : 'text-[#1E4D32]'}`}>{step.minutes}</span>
                            <span className={`text-[12px] font-bold truncate ${step.done ? 'line-through opacity-50' : ''}`}>{step.phase}</span>
                          </button>
                          {editMode && (
                            <button type="button" onClick={() => updateActiveLesson((cur) => ({ ...cur, timeline: (cur.timeline || []).filter((x) => x.id !== step.id) }), true)} className="no-print text-rose-500 p-0.5 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {editMode ? (
                          <div className="no-print space-y-1.5 pt-0.5">
                            <div className="flex gap-1.5">
                              <input type="text" value={step.minutes} onChange={(e) => updateActiveLesson((cur) => ({ ...cur, timeline: (cur.timeline || []).map((x) => (x.id === step.id ? { ...x, minutes: e.target.value } : x)) }))} className={`${t.input} w-16 shrink-0`} />
                              <input type="text" value={step.phase} onChange={(e) => updateActiveLesson((cur) => ({ ...cur, timeline: (cur.timeline || []).map((x) => (x.id === step.id ? { ...x, phase: e.target.value } : x)) }))} className={`${t.input} flex-1 font-bold`} />
                            </div>
                            <textarea rows={2} value={step.guide} onChange={(e) => updateActiveLesson((cur) => ({ ...cur, timeline: (cur.timeline || []).map((x) => (x.id === step.id ? { ...x, guide: e.target.value } : x)) }))} className={t.textarea} />
                          </div>
                        ) : (
                          step.guide && <p className={`text-[11.5px] leading-relaxed pl-[26px] break-keep ${t.muted}`}>{step.guide}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                {/* 마무리 기도문 (읽기 카드 — 잘림 없음) */}
                <section className={`p-3 rounded-xl border space-y-1.5 ${isDark ? 'bg-emerald-950/20 border-emerald-800/50' : 'bg-emerald-50/50 border-emerald-200'}`}>
                  <span className={`text-[12.5px] font-black inline-flex items-center gap-1.5 ${isDark ? 'text-emerald-300' : 'text-[#1E4D32]'}`}>
                    <Heart className="w-3.5 h-3.5" /> 마무리 기도문
                  </span>
                  {editMode ? (
                    <textarea rows={3} value={activeLesson.closing_prayer || ''} onChange={(e) => updateActiveLesson({ closing_prayer: e.target.value })} placeholder="아이들과 따라 읽을 마무리 기도문" className={t.textarea} />
                  ) : (
                    <p className="text-[12.5px] font-medium leading-relaxed whitespace-pre-line break-keep">
                      {activeLesson.closing_prayer || '등록된 기도문 없음'}
                    </p>
                  )}
                </section>
              </div>

              {/* 우측: 놀이 + 학부모 카톡 미션 + 교사 전달 */}
              <div className="md:col-span-5 space-y-3 min-w-0">
                <section className={`p-3 rounded-xl border space-y-1.5 ${t.sub}`}>
                  <span className="text-[12.5px] font-black inline-flex items-center gap-1.5">
                    <Gamepad2 className="w-3.5 h-3.5" /> 놀이
                  </span>
                  {editMode ? (
                    <textarea rows={4} value={activeLesson.play_guide || ''} onChange={(e) => updateActiveLesson({ play_guide: e.target.value })} placeholder="놀이 진행 내용" className={t.textarea} />
                  ) : (
                    <p className={`text-[12px] whitespace-pre-line leading-relaxed break-keep ${t.muted}`}>
                      {activeLesson.play_guide || '등록된 놀이 없음'}
                    </p>
                  )}
                </section>

                <section className={`p-3 rounded-xl border space-y-2 ${t.sub}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-black">학부모 카톡 미션</span>
                    <button type="button" onClick={handleCopyParentMission} className="no-print h-6 px-2 rounded bg-[#FEE500] hover:bg-amber-300 text-[#191919] text-[10px] font-bold whitespace-nowrap cursor-pointer">
                      카톡 복사
                    </button>
                  </div>
                  {editMode ? (
                    <textarea rows={2} value={activeLesson.parent_mission || ''} onChange={(e) => updateActiveLesson({ parent_mission: e.target.value })} placeholder="가정에서 부모님이 함께할 미션 1줄" className={t.textarea} />
                  ) : (
                    <p className={`text-[12px] leading-relaxed break-keep ${t.muted}`}>
                      {activeLesson.parent_mission || '등록된 가정 미션 없음'}
                    </p>
                  )}
                </section>

                <section className={`p-3 rounded-xl border space-y-1.5 ${isDark ? 'bg-amber-950/25 border-amber-800/50' : 'bg-amber-50/70 border-amber-200'}`}>
                  <span className={`text-[12.5px] font-black ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>교사 전달</span>
                  {editMode ? (
                    <textarea rows={3} value={activeLesson.teacher_notice || ''} onChange={(e) => updateActiveLesson({ teacher_notice: e.target.value })} placeholder="전달사항" className={t.textarea} />
                  ) : (
                    <p className={`text-[12px] whitespace-pre-line leading-relaxed break-keep ${isDark ? 'text-amber-100/90' : 'text-amber-950'}`}>
                      {activeLesson.teacher_notice || '전달사항 없음'}
                    </p>
                  )}
                </section>
              </div>
            </div>
          </article>
        )}
      </main>

      {/* ================================================================= */}
      {/* 3. 분반 리모컨 (수업 모드 + 카운트다운 타이머 풀스크린 모달)          */}
      {/* ================================================================= */}
      {liveClassOpen && activeLesson && (() => {
        const steps = activeLesson.timeline || [];
        const curStep = steps[liveStepIdx] || steps[0];
        const isLast = liveStepIdx >= steps.length - 1;
        return (
          <div className="no-print fixed inset-0 z-[270] bg-[#0B0D12] text-zinc-100 flex flex-col">
            <div className="h-12 px-4 border-b border-zinc-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10.5px] font-mono font-bold shrink-0">
                  {liveStepIdx + 1} / {steps.length}
                </span>
                <span className="text-[13px] font-bold truncate">{activeLesson.title}</span>
              </div>
              <button type="button" onClick={() => { setLiveClassOpen(false); setTimerRunning(false); }} className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center cursor-pointer shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6 flex flex-col items-center justify-center max-w-[640px] w-full mx-auto text-center space-y-6">
              {/* 타이머 */}
              <div className="space-y-2">
                <div className={`text-[48px] sm:text-[60px] font-mono font-black tracking-tight tabular-nums leading-none ${timerSec === 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {formatMMSS(timerSec)}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button type="button" onClick={() => setTimerRunning((r) => !r)} className="h-9 px-4 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer">
                    {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {timerRunning ? '일시정지' : '타이머 시작'}
                  </button>
                  <button type="button" onClick={() => { setTimerRunning(false); setTimerSec(parseMinutesToSec(curStep?.minutes || '5분')); }} className="h-9 px-3 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer">
                    <RotateCcw className="w-3.5 h-3.5" /> 리셋
                  </button>
                </div>
              </div>

              {/* 현재 단계 큰 글씨 카드 */}
              {curStep && (
                <div className="w-full p-5 sm:p-6 rounded-2xl bg-[#131720] border border-zinc-800 space-y-3 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-emerald-400">STEP {liveStepIdx + 1} · {curStep.minutes}</span>
                    <span className="text-[11px] text-zinc-400">{activeLesson.scripture_ref}</span>
                  </div>
                  <h3 className="text-[20px] sm:text-[24px] font-black leading-snug">{curStep.phase}</h3>
                  <p className="text-[15px] sm:text-[17px] text-zinc-200 leading-relaxed whitespace-pre-line break-keep">
                    {curStep.guide}
                  </p>
                  {isLast && activeLesson.closing_prayer && (
                    <div className="pt-3 mt-3 border-t border-zinc-800 space-y-1">
                      <div className="text-[11px] font-bold text-emerald-300">마무리 기도문</div>
                      <p className="text-[15px] text-emerald-100 leading-relaxed whitespace-pre-line break-keep">
                        {activeLesson.closing_prayer}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeLesson.big_idea && (
                <div className="text-[12.5px] text-zinc-400 break-keep">
                  핵심: <span className="text-zinc-200 font-semibold">{activeLesson.big_idea}</span>
                </div>
              )}
            </div>

            <div className="p-3.5 border-t border-zinc-800 bg-[#0F1218] flex items-center justify-between gap-2 max-w-[640px] w-full mx-auto shrink-0">
              <button type="button" disabled={liveStepIdx === 0} onClick={() => goLiveStep(liveStepIdx - 1)} className="h-11 px-4 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-[13px] font-bold inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer">
                <ChevronLeft className="w-4 h-4" /> 이전
              </button>
              {isLast ? (
                <button type="button" onClick={() => { setLiveClassOpen(false); handleCopyParentMission(); }} className="h-11 px-5 rounded-xl bg-[#FEE500] text-[#191919] text-[13px] font-black cursor-pointer">
                  수업 끝 · 학부모 미션 복사
                </button>
              ) : (
                <button type="button" onClick={() => goLiveStep(liveStepIdx + 1)} className="h-11 px-5 rounded-xl bg-emerald-500 text-zinc-950 text-[13px] font-black inline-flex items-center gap-1 cursor-pointer">
                  다음 단계 <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* 4. 신규 공과 등록 모달 */}
      {showNewModal && (
        <div onClick={() => setShowNewModal(false)} className="no-print fixed inset-0 z-[260] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3">
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleCreateLesson} className={`w-full max-w-[460px] max-h-[88dvh] overflow-y-auto rounded-xl border shadow-2xl p-4 space-y-2.5 ${t.card}`}>
            <div className={`flex items-center justify-between pb-2 border-b ${t.border}`}>
              <h3 className="text-[14px] font-black">공과 등록</h3>
              <button type="button" onClick={() => setShowNewModal(false)} className={`p-1 rounded-lg cursor-pointer ${t.muted}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={newLessonForm.curriculum_term} onChange={(e) => setNewLessonForm((p) => ({ ...p, curriculum_term: e.target.value }))} placeholder="과정 · 학기" className={t.input} />
              <input type="date" value={newLessonForm.lesson_date} onChange={(e) => setNewLessonForm((p) => ({ ...p, lesson_date: e.target.value }))} className={t.input} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="text" value={newLessonForm.unit_label} onChange={(e) => setNewLessonForm((p) => ({ ...p, unit_label: e.target.value }))} placeholder="11단원 42과" className={t.input} />
              <input type="text" required value={newLessonForm.title} onChange={(e) => setNewLessonForm((p) => ({ ...p, title: e.target.value }))} placeholder="공과 제목 *" className={`${t.input} col-span-2`} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={newLessonForm.scripture_ref} onChange={(e) => setNewLessonForm((p) => ({ ...p, scripture_ref: e.target.value }))} placeholder="성경 본문" className={t.input} />
              <input type="text" value={newLessonForm.theme_song} onChange={(e) => setNewLessonForm((p) => ({ ...p, theme_song: e.target.value }))} placeholder="주제 찬양" className={t.input} />
            </div>
            <input type="text" value={newLessonForm.big_idea} onChange={(e) => setNewLessonForm((p) => ({ ...p, big_idea: e.target.value }))} placeholder="핵심 메시지 (Big Idea 1줄)" className={t.input} />
            <input type="text" value={newLessonForm.memory_verse} onChange={(e) => setNewLessonForm((p) => ({ ...p, memory_verse: e.target.value }))} placeholder="암송 말씀" className={t.input} />
            <textarea rows={2} value={newLessonForm.closing_prayer} onChange={(e) => setNewLessonForm((p) => ({ ...p, closing_prayer: e.target.value }))} placeholder="마무리 기도문" className={t.textarea} />
            <div className={`p-2.5 rounded-lg border space-y-1.5 ${t.sub}`}>
              <input type="url" value={newLessonForm.demoUrl} onChange={(e) => setNewLessonForm((p) => ({ ...p, demoUrl: e.target.value }))} placeholder="공과시연 유튜브 링크" className={t.input} />
              <input type="url" value={newLessonForm.storyUrl} onChange={(e) => setNewLessonForm((p) => ({ ...p, storyUrl: e.target.value }))} placeholder="성경스토리 유튜브 링크" className={t.input} />
              <input type="url" value={newLessonForm.songUrl} onChange={(e) => setNewLessonForm((p) => ({ ...p, songUrl: e.target.value }))} placeholder="찬양·율동 유튜브 링크" className={t.input} />
            </div>

            <div className="flex justify-end gap-1.5 pt-1">
              <button type="button" onClick={() => setShowNewModal(false)} className={`h-8 px-3 rounded-lg border text-[11.5px] font-bold cursor-pointer ${t.btnGhost}`}>취소</button>
              <button type="submit" className={`h-8 px-3.5 rounded-lg text-[11.5px] font-bold cursor-pointer ${t.btnPrimary}`}>저장 · 동기화</button>
            </div>
          </form>
        </div>
      )}

      {/* 모바일 전용 하단 원터치 수업 실행 바 (포탈 단독 진입 시 노출 · PC 무영향) */}
      {!embedded && activeLesson && !liveClassOpen && (
        <nav className={`no-print md:hidden fixed bottom-0 inset-x-0 z-40 border-t px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 backdrop-blur-lg ${t.header}`}>
          <button
            type="button"
            onClick={openLiveClass}
            className="py-1.5 rounded-xl bg-zinc-900 dark:bg-emerald-500 text-white dark:text-zinc-950 flex flex-col items-center justify-center gap-0.5 text-[10px] font-black cursor-pointer active:scale-95"
          >
            <Timer className="w-[17px] h-[17px]" />
            <span className="whitespace-nowrap">수업모드</span>
          </button>
          <button
            type="button"
            onClick={handleCopySubBriefing}
            className={`py-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer active:scale-95 ${t.btnGhost}`}
          >
            <UserCheck className="w-[17px] h-[17px]" />
            <span className="whitespace-nowrap">대타공유</span>
          </button>
          <button
            type="button"
            onClick={handleCopyTeacherKakao}
            className="py-1.5 rounded-xl bg-[#FEE500] text-[#191919] flex flex-col items-center justify-center gap-0.5 text-[10px] font-black cursor-pointer active:scale-95"
          >
            <Share2 className="w-[17px] h-[17px]" />
            <span className="whitespace-nowrap">교사방</span>
          </button>
          <button
            type="button"
            onClick={handleSendToWorshipLive}
            className="py-1.5 rounded-xl bg-amber-400 text-black flex flex-col items-center justify-center gap-0.5 text-[10px] font-black cursor-pointer active:scale-95"
          >
            <Monitor className="w-[17px] h-[17px]" />
            <span className="whitespace-nowrap">송출창</span>
          </button>
          <button
            type="button"
            onClick={handleSendToJubo}
            className={`py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-black cursor-pointer active:scale-95 ${t.btnPrimary}`}
          >
            <Send className="w-[17px] h-[17px]" />
            <span className="whitespace-nowrap">주보전송</span>
          </button>
        </nav>
      )}

      {toastMsg && (
        <div className="no-print fixed bottom-20 left-1/2 -translate-x-1/2 z-[280] px-3.5 py-2 rounded-full bg-zinc-900 text-white text-[11.5px] font-bold shadow-xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
