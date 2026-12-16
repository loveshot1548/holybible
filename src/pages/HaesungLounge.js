// src/pages/HaesungLounge.js
// 해성교회 학생부(14-19) · 청년부(2030) 라운지
// - 학생부(14-19): 24H 스토리 · 밸런스 A/B 투표 · 찬양 릴스 시어터 · 익명 고민/수행 피드 (Gen-Z 에너지 UI)
// - 청년부(2030): 에디토리얼 매거진 말씀카드 · 워십 셋리스트(코드/BPM/시어터) · 소모임/번개 참여 · 중보기도 피드 (차분한 매거진 UI)
// - 크리에이터 스튜디오: 사진 · 그림 · 영상(MP4/WebM) · 유튜브 링크를 카드 배경으로 자유롭게 업로드 & 텍스트 오버레이(어둡기 조절)
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Headphones,
  Heart,
  Image as ImageIcon,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Sun,
  Trash2,
  Users,
  Video,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';

const SESSION_KEY = 'haesung_lounge_session_v1';
const LOCAL_MEMBERS_KEY = 'haesung_lounge_members_v1';
const LOCAL_ITEMS_KEY = 'haesung_lounge_items_v1';
const ATT_KEY = 'haesung_kindergarten_attendance_v2';
const JUBO_DATA_KEY = 'haesung_jubo_studio_v1';
const MEMBERS_TABLE = 'haesung_lounge_members';
const ITEMS_TABLE = 'haesung_lounge_items';
const SYNC_EVENT = 'haesung:attendance-updated';

const YOUTH_TAGS = ['전체', '기도요청', '수행·시험', '신앙질문', '찬양픽'];
const YOUNG_TAGS = ['전체', '중보기도', '신앙·질문', '일상·직장', '찬양나눔'];

const CARD_THEMES = [
  { id: 'obsidian', label: '옵시디언', swatch: '#141720', bg: 'linear-gradient(145deg, #1E2230 0%, #0B0D13 100%)', text: '#F8FAFC', sub: 'rgba(248,250,252,0.68)' },
  { id: 'ivory', label: '아이보리', swatch: '#F5EFE4', bg: 'linear-gradient(145deg, #FCFBF7 0%, #EFE8D8 100%)', text: '#1C1917', sub: 'rgba(28,25,23,0.62)' },
  { id: 'forest', label: '포레스트', swatch: '#163826', bg: 'linear-gradient(145deg, #1C4530 0%, #0B1F15 100%)', text: '#ECFDF5', sub: 'rgba(167,243,208,0.82)' },
  { id: 'aurora', label: '오로라', swatch: '#4F46E5', bg: 'linear-gradient(135deg, #312E81 0%, #581C87 52%, #831843 100%)', text: '#FFFFFF', sub: 'rgba(224,231,255,0.84)' },
  { id: 'sunset', label: '선셋', swatch: '#EA580C', bg: 'linear-gradient(135deg, #9A3412 0%, #EA580C 55%, #F59E0B 100%)', text: '#FFFFFF', sub: 'rgba(254,243,199,0.88)' },
  { id: 'cobalt', label: '코발트', swatch: '#1D4ED8', bg: 'linear-gradient(135deg, #172554 0%, #1D4ED8 60%, #0284C7 100%)', text: '#FFFFFF', sub: 'rgba(186,230,253,0.85)' }
];

const INITIAL_ITEMS = [
  // ================= 학생부 (14-19) =================
  {
    id: 'y_story_1',
    dept: 'youth',
    kind: 'story',
    author_name: '김서연',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    payload: {
      tag: '야자전',
      caption: '야자 시작 전 잠언 3장 5-6절 읽고 시작! 다들 시험 기간 끝까지 파이팅',
      verse: '너는 마음을 다하여 여호와를 신뢰하라 (잠 3:5)',
      themeId: 'sunset',
      reactions: { amen: 14, fire: 8 }
    }
  },
  {
    id: 'y_story_2',
    dept: 'youth',
    kind: 'story',
    author_name: '박준혁',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    payload: {
      tag: '등굣길',
      caption: '아침 버스에서 위러브 시간의 강을 건너 무한 반복 중',
      verse: '여호와는 나의 목자시니 내게 부족함이 없으리로다 (시 23:1)',
      themeId: 'cobalt',
      reactions: { amen: 19, fire: 11 }
    }
  },
  {
    id: 'y_story_3',
    dept: 'youth',
    kind: 'story',
    author_name: '전도사님',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 8).toISOString(),
    payload: {
      tag: '주일공지',
      caption: '이번 주일 오전 11시 비전홀! 특송 연습은 10시 20분에 모입니다.',
      verse: '내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라 (빌 4:13)',
      themeId: 'forest',
      reactions: { amen: 24, fire: 15 }
    }
  },
  {
    id: 'y_track_1',
    dept: 'youth',
    kind: 'track',
    author_name: '학생부 찬양팀',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 10).toISOString(),
    payload: {
      order: 1,
      title: '시간의 강을 건너',
      artist: 'WELOVE (위러브)',
      songKey: 'G Key',
      bpm: '74 BPM',
      youtubeUrl: '',
      lyricLines: [
        '시간의 강을 건너 주님 품에 안길 때',
        '영원한 사랑 안에서 쉼을 얻으리',
        '세상의 모든 소리가 잠잠해질 때',
        '주의 음성만이 내 안에 울리네'
      ],
      leaderNote: '후렴 2번 반복 후 다 같이 손 들고 고백합니다.',
      votes: 22
    }
  },
  {
    id: 'y_track_2',
    dept: 'youth',
    kind: 'track',
    author_name: '이하은',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 9).toISOString(),
    payload: {
      order: 2,
      title: '나의 모습 나의 소유',
      artist: '제이어스 (J-US)',
      songKey: 'A Key',
      bpm: '76 BPM',
      youtubeUrl: '',
      lyricLines: [
        '나의 모습 나의 소유 주님 앞에 드립니다',
        '주님만이 나의 전부 되십니다',
        '작은 나의 삶 드려 주님의 길 따르리',
        '영원토록 주만 찬양하리'
      ],
      leaderNote: '브릿지 빌드업 구간 드럼 인 맞춰서 찬양해요.',
      votes: 17
    }
  },
  {
    id: 'y_poll_1',
    dept: 'youth',
    kind: 'poll',
    author_name: '학생부 임원단',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
    payload: {
      question: '이번 주일 엔딩 찬양 뭐 부를까?',
      optionA: '위러브 - 시간의 강을 건너',
      optionB: '아이자야씩스티원 - 주의 나라',
      votesA: 16,
      votesB: 11
    }
  },
  {
    id: 'y_thread_1',
    dept: 'youth',
    kind: 'thread',
    author_name: '익명(고2)',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 1.5).toISOString(),
    payload: {
      tag: '수행·시험',
      content: '내일 영어 수행평가 발표 있는데 너무 떨려요. 긴장 안 하고 잘 마칠 수 있게 기도해주세요!',
      themeId: 'aurora',
      anonymous: true,
      prayers: 15,
      replies: [
        { id: 'r1', author: '전도사님', text: '하나님이 평안한 마음 주실 거야! 끝까지 응원하고 기도할게.', createdAt: '40분 전' }
      ]
    }
  },
  {
    id: 'y_thread_2',
    dept: 'youth',
    kind: 'thread',
    author_name: '익명(중3)',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
    payload: {
      tag: '신앙질문',
      content: '친구들이랑 있을 때 교회 다닌다고 말하기가 가끔 눈치 보일 때가 있는데 어떻게 해야 할까요?',
      themeId: 'obsidian',
      anonymous: true,
      prayers: 9,
      replies: []
    }
  },

  // ================= 청년부 (2030) =================
  {
    id: 'g_track_1',
    dept: 'young',
    kind: 'track',
    author_name: '청년부 워십팀',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 12).toISOString(),
    payload: {
      order: 1,
      title: '그 사랑이 내려와',
      artist: '마커스워십',
      songKey: 'E Key',
      bpm: '72 BPM',
      youtubeUrl: '',
      lyricLines: [
        '그 사랑이 내려와 나를 덮으시네',
        '연약한 나의 영혼 다시 일으키시네',
        '메마른 땅 위에 단비 내리듯이',
        '주의 은혜가 내 삶을 적시네'
      ],
      leaderNote: '인트로 피아노 솔로 8마디 후 1절 조용히 들어갑니다.',
      votes: 21
    }
  },
  {
    id: 'g_track_2',
    dept: 'young',
    kind: 'track',
    author_name: '청년부 워십팀',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 11).toISOString(),
    payload: {
      order: 2,
      title: '광야를 지나며',
      artist: '히즈윌 (HisWill)',
      songKey: 'C Key',
      bpm: '68 BPM',
      youtubeUrl: '',
      lyricLines: [
        '왜 나를 깊은 어둠 속에 홀로 두시는지',
        '어두운 밤은 왜 그리 길었는지',
        '나를 고독하게 나를 낮아지게',
        '세상 어디도 기댈 곳이 없게 하셨네'
      ],
      leaderNote: '말씀 직후 결단 찬양 · 반주 최소화하고 회중 목소리 중심으로.',
      votes: 28
    }
  },
  {
    id: 'g_quote_1',
    dept: 'young',
    kind: 'quote',
    author_name: '청년부 목양팀',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 7).toISOString(),
    payload: {
      num: '01',
      scripture: '빌립보서 4장 6-7절',
      quote: '불안은 상황을 통제하려는 마음에서 오고, 평안은 상황을 하나님께 맡기는 신뢰에서 시작됩니다.',
      question: '이번 주 내 힘으로 쥐고 있던 걱정 한 가지를 기도로 내려놓는다면 무엇인가요?',
      themeId: 'ivory'
    }
  },
  {
    id: 'g_quote_2',
    dept: 'young',
    kind: 'quote',
    author_name: '청년부 목양팀',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
    payload: {
      num: '02',
      scripture: '로마서 12장 2절',
      quote: '세상의 속도에 쫓겨 내 영혼의 방향을 잃지 마십시오. 멈춰 서서 하나님의 선하신 뜻을 분별하는 시간이 진짜 경쟁력입니다.',
      question: '출퇴근길 혹은 잠들기 전 10분, 말씀과 기도로 구별할 나만의 시간은 언제인가요?',
      themeId: 'forest'
    }
  },
  {
    id: 'g_crew_1',
    dept: 'young',
    kind: 'crew',
    author_name: '청년부 임원단',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    payload: {
      title: '토요 아침 한강 러닝 + 15분 QT',
      schedule: '매주 토요일 오전 7:30 · 한강공원',
      members: ['정민수', '최유진', '박서현']
    }
  },
  {
    id: 'g_crew_2',
    dept: 'young',
    kind: 'crew',
    author_name: '목양팀',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    payload: {
      title: '퇴근 후 온라인 성경통독 30분',
      schedule: '화·목 밤 9:30 · 줌/라운지',
      members: ['김도윤', '이수빈']
    }
  },
  {
    id: 'g_thread_1',
    dept: 'young',
    kind: 'thread',
    author_name: '익명 청년',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    payload: {
      tag: '중보기도',
      content: '이번 주 금요일 최종 임원 면접을 앞두고 있습니다. 준비한 것들을 차분히 말할 수 있도록, 무엇보다 하나님이 인도하시는 길로 담대히 나아가도록 중보 부탁드립니다.',
      themeId: 'forest',
      anonymous: true,
      prayers: 23,
      replies: [
        { id: 'gr1', author: '목양팀', text: '금요일 면접 시간 맞춰 함께 기도하겠습니다. 평안함으로 담대히 임하세요!', createdAt: '1시간 전' }
      ]
    }
  }
];

function parseYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

function buildYoutubeSearchUrl(q) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(String(q || '').trim())}`;
}

function formatMMSS(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function timeAgoLabel(iso) {
  if (!iso) return '방금';
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '방금';
  if (mins < 60) return `${mins}분 전`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}시간 전`;
  return `${Math.floor(hrs / 24)}일 전`;
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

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

function compressImageFile(file, maxWidth = 1080, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (w > maxWidth) {
        h = Math.round((h * maxWidth) / w);
        w = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function readVideoFileSafe(file) {
  return new Promise((resolve) => {
    // 3.5MB 이하는 DataURL로 영구 저장 가능, 그 이상은 즉시 재생용 Blob URL
    if (file.size <= 3.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => resolve({ url: String(reader.result || ''), persisted: true });
      reader.onerror = () => resolve({ url: URL.createObjectURL(file), persisted: false });
      reader.readAsDataURL(file);
    } else {
      resolve({ url: URL.createObjectURL(file), persisted: false });
    }
  });
}

async function copyTextSafe(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  return false;
}

function scopeLabel(scope, role) {
  if (role === 'operator') return '오퍼레이터';
  if (scope === 'all') return '전체 허용';
  if (scope === 'youth') return '학생부';
  if (scope === 'young') return '청년부';
  return '미승인';
}

function getLyricLines(payload) {
  if (Array.isArray(payload?.lyricLines) && payload.lyricLines.length > 0) return payload.lyricLines;
  const raw = String(payload?.lyricHighlight || '').trim();
  if (!raw) return [];
  return raw.split('\n').map((s) => s.trim()).filter(Boolean);
}

function getThemeById(id) {
  return CARD_THEMES.find((x) => x.id === id) || CARD_THEMES[0];
}

// =====================================================================
// 메인 컴포넌트: 해성교회 학생부(14-19) · 청년부(2030) 라운지
// =====================================================================
export default function HaesungLounge({ isDarkMode, onBack, onToast }) {
  const [sysDark, setSysDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [manualDark, setManualDark] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSysDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark = manualDark !== null ? manualDark : typeof isDarkMode === 'boolean' ? isDarkMode : sysDark;

  const [members, setMembers] = useState(() => loadJson(LOCAL_MEMBERS_KEY, []));
  const [session, setSession] = useState(() => loadJson(SESSION_KEY, null));
  const [items, setItems] = useState(() => {
    const saved = loadJson(LOCAL_ITEMS_KEY, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_ITEMS;
  });

  const [toastMsg, setToastMsg] = useState('');

  // 인증 게이트
  const [authName, setAuthName] = useState('');
  const [authPhone4, setAuthPhone4] = useState('');
  const [authDept, setAuthDept] = useState('youth');
  const [bootstrapOperator, setBootstrapOperator] = useState(false);

  // 오퍼레이터 권한 모달
  const [showPermModal, setShowPermModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPhone4, setNewMemberPhone4] = useState('');
  const [newMemberScope, setNewMemberScope] = useState('young');
  const [memberSearch, setMemberSearch] = useState('');

  // 부서 & 뷰 모드 ('feed' | 'reels')
  const [activeDept, setActiveDept] = useState('youth');
  const [viewMode, setViewMode] = useState('feed');

  // 워십 시어터 플레이어 상태
  const [activeTrackId, setActiveTrackId] = useState('');
  const [isPlayingTrack, setIsPlayingTrack] = useState(false);
  const [isAudioFocus, setIsAudioFocus] = useState(false);
  const [sleepMin, setSleepMin] = useState(0);
  const [sleepRemainSec, setSleepRemainSec] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [lyricIdx, setLyricIdx] = useState(0);
  const [theaterTab, setTheaterTab] = useState('note');
  const [praiseTeamMode, setPraiseTeamMode] = useState(false);
  const [quickNoteText, setQuickNoteText] = useState('');
  const [quickLinkInput, setQuickLinkInput] = useState('');
  const [trackForm, setTrackForm] = useState({
    title: '',
    artist: '',
    songKey: 'G Key',
    bpm: '75 BPM',
    youtubeUrl: '',
    lyricHighlight: '',
    leaderNote: ''
  });

  // ★ 크리에이터 스튜디오 (사진 · 그림 · 영상 · 유튜브 배경 자유 업로드)
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [creatorKind, setCreatorKind] = useState('thread');
  const [creatorTag, setCreatorTag] = useState('기도요청');
  const [creatorText, setCreatorText] = useState('');
  const [creatorVerse, setCreatorVerse] = useState('');
  const [creatorThemeId, setCreatorThemeId] = useState('obsidian');
  const [creatorBgType, setCreatorBgType] = useState('color'); // 'color' | 'image' | 'video' | 'youtube'
  const [creatorBgUrl, setCreatorBgUrl] = useState('');
  const [creatorBgDim, setCreatorBgDim] = useState(45);
  const [creatorYtInput, setCreatorYtInput] = useState('');
  const [creatorAnon, setCreatorAnon] = useState(true);
  const creatorImgRef = useRef(null);
  const creatorVidRef = useRef(null);

  // 청년부 소모임 추가
  const [showNewCrew, setShowNewCrew] = useState(false);
  const [crewTitle, setCrewTitle] = useState('');
  const [crewSchedule, setCrewSchedule] = useState('');

  // 스토리 뷰어 & 학생부 투표 & 피드
  const [viewingStoryIdx, setViewingStoryIdx] = useState(-1);
  const [storyProgress, setStoryProgress] = useState(0);
  const [votedPolls, setVotedPolls] = useState(() => loadJson('haesung_lounge_voted_polls', {}));
  const [showNewPoll, setShowNewPoll] = useState(false);
  const [pollQ, setPollQ] = useState('');
  const [pollA, setPollA] = useState('');
  const [pollB, setPollB] = useState('');

  const [feedTag, setFeedTag] = useState('전체');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [openReplyId, setOpenReplyId] = useState('');
  const [prayedIds, setPrayedIds] = useState(() => loadJson('haesung_lounge_prayed_ids', {}));
  const [heartBurstId, setHeartBurstId] = useState('');

  const notify = useCallback(
    (msg) => {
      setToastMsg(msg);
      if (typeof onToast === 'function') onToast(msg);
      setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2400);
    },
    [onToast]
  );

  const currentMember = useMemo(() => {
    if (!session) return null;
    return (
      members.find((m) => m.id === session.id) ||
      members.find((m) => m.name === session.name && m.phone_last4 === session.phone_last4) ||
      null
    );
  }, [members, session]);

  const isOperator = currentMember?.role === 'operator' && currentMember?.status === 'approved';
  const hasAccess = Boolean(
    currentMember &&
      currentMember.status === 'approved' &&
      (currentMember.role === 'operator' || ['youth', 'young', 'all'].includes(currentMember.allowed_scope))
  );
  const canSwitchDept = Boolean(isOperator || currentMember?.allowed_scope === 'all');

  useEffect(() => {
    if (!currentMember || !hasAccess) return;
    if (!canSwitchDept) {
      if (currentMember.allowed_scope === 'youth' && activeDept !== 'youth') setActiveDept('youth');
      if (currentMember.allowed_scope === 'young' && activeDept !== 'young') setActiveDept('young');
    }
  }, [currentMember, hasAccess, canSwitchDept, activeDept]);

  useEffect(() => {
    setFeedTag('전체');
    setCreatorTag(activeDept === 'youth' ? '기도요청' : '중보기도');
    setActiveTrackId('');
    setIsPlayingTrack(false);
    setLyricIdx(0);
    setElapsedSec(0);
  }, [activeDept]);

  // Supabase 동기화
  const syncFromCloud = useCallback(async () => {
    if (!supabase) return;
    try {
      const [mRes, iRes] = await Promise.all([
        supabase.from(MEMBERS_TABLE).select('*').order('created_at', { ascending: false }),
        supabase.from(ITEMS_TABLE).select('*').order('created_at', { ascending: false }).limit(200)
      ]);
      if (!mRes.error && Array.isArray(mRes.data)) {
        setMembers(mRes.data);
        saveJson(LOCAL_MEMBERS_KEY, mRes.data);
      }
      if (!iRes.error && Array.isArray(iRes.data)) {
        if (iRes.data.length > 0) {
          setItems(iRes.data);
          saveJson(LOCAL_ITEMS_KEY, iRes.data);
        } else {
          const seed = loadJson(LOCAL_ITEMS_KEY, INITIAL_ITEMS);
          await supabase.from(ITEMS_TABLE).upsert(seed, { onConflict: 'id' });
        }
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    syncFromCloud();
    if (!supabase) return undefined;
    const ch = supabase
      .channel('haesung_lounge_v5')
      .on('postgres_changes', { event: '*', schema: 'public', table: MEMBERS_TABLE }, (payload) => {
        if (payload.eventType === 'DELETE' && payload.old?.id) {
          setMembers((prev) => {
            const next = prev.filter((m) => m.id !== payload.old.id);
            saveJson(LOCAL_MEMBERS_KEY, next);
            return next;
          });
        } else if (payload.new?.id) {
          setMembers((prev) => {
            const exists = prev.some((m) => m.id === payload.new.id);
            const next = exists ? prev.map((m) => (m.id === payload.new.id ? payload.new : m)) : [payload.new, ...prev];
            saveJson(LOCAL_MEMBERS_KEY, next);
            return next;
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: ITEMS_TABLE }, (payload) => {
        if (payload.eventType === 'DELETE' && payload.old?.id) {
          setItems((prev) => {
            const next = prev.filter((it) => it.id !== payload.old.id);
            saveJson(LOCAL_ITEMS_KEY, next);
            return next;
          });
        } else if (payload.new?.id) {
          setItems((prev) => {
            const exists = prev.some((it) => it.id === payload.new.id);
            const next = exists ? prev.map((it) => (it.id === payload.new.id ? payload.new : it)) : [payload.new, ...prev];
            saveJson(LOCAL_ITEMS_KEY, next);
            return next;
          });
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [syncFromCloud]);

  const upsertMember = async (memberObj) => {
    setMembers((prev) => {
      const exists = prev.some((m) => m.id === memberObj.id);
      const next = exists ? prev.map((m) => (m.id === memberObj.id ? memberObj : m)) : [memberObj, ...prev];
      saveJson(LOCAL_MEMBERS_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from(MEMBERS_TABLE).upsert(memberObj, { onConflict: 'id' });
      } catch (_) {}
    }
  };

  const upsertItem = async (itemObj) => {
    setItems((prev) => {
      const exists = prev.some((it) => it.id === itemObj.id);
      const next = exists ? prev.map((it) => (it.id === itemObj.id ? itemObj : it)) : [itemObj, ...prev];
      saveJson(LOCAL_ITEMS_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from(ITEMS_TABLE).upsert(itemObj, { onConflict: 'id' });
      } catch (_) {}
    }
  };

  const deleteItem = async (id) => {
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      saveJson(LOCAL_ITEMS_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from(ITEMS_TABLE).delete().eq('id', id);
      } catch (_) {}
    }
    notify('삭제되었습니다.');
  };

  // 인증 핸들러
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const cleanName = authName.trim();
    const cleanLast4 = authPhone4.replace(/[^0-9]/g, '').slice(-4);
    if (!cleanName) return notify('성명을 입력해 주세요.');
    if (cleanLast4.length !== 4) return notify('휴대폰 뒤 4자리를 입력해 주세요.');

    const existing = members.find((m) => m.name === cleanName && m.phone_last4 === cleanLast4);
    if (existing) {
      const sess = { id: existing.id, name: existing.name, phone_last4: existing.phone_last4 };
      setSession(sess);
      saveJson(SESSION_KEY, sess);
      if (existing.allowed_scope === 'youth' || existing.allowed_scope === 'young') setActiveDept(existing.allowed_scope);
      else setActiveDept(authDept);
      notify(existing.status === 'approved' ? `${existing.name}님 환영합니다.` : '승인 대기 중입니다.');
      return;
    }

    const operatorCount = members.filter((m) => m.role === 'operator' && m.status === 'approved').length;
    const isInitialOp = operatorCount === 0 && bootstrapOperator;

    const newMember = {
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      phone_last4: cleanLast4,
      department: authDept,
      role: isInitialOp ? 'operator' : 'member',
      allowed_scope: isInitialOp ? 'all' : 'none',
      status: isInitialOp ? 'approved' : 'pending',
      approved_by: isInitialOp ? '최초 개설' : '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    await upsertMember(newMember);
    const sess = { id: newMember.id, name: newMember.name, phone_last4: newMember.phone_last4 };
    setSession(sess);
    saveJson(SESSION_KEY, sess);
    setActiveDept(authDept);
    notify(isInitialOp ? '오퍼레이터 권한으로 입장했습니다.' : '권한 요청이 전달되었습니다.');
  };

  const handleUpdateMemberPermission = async (member, patch) => {
    await upsertMember({ ...member, ...patch, approved_by: currentMember?.name || '오퍼레이터', updated_at: new Date().toISOString() });
    notify(`${member.name}님 권한 변경`);
  };

  const handleAddPreApprovedMember = async (e) => {
    e.preventDefault();
    const cleanName = newMemberName.trim();
    const cleanLast4 = newMemberPhone4.replace(/[^0-9]/g, '').slice(-4);
    if (!cleanName || cleanLast4.length !== 4) return notify('성명과 뒤 4자리를 입력해 주세요.');
    const isOp = newMemberScope === 'operator';
    await upsertMember({
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      phone_last4: cleanLast4,
      department: newMemberScope === 'youth' ? 'youth' : 'young',
      role: isOp ? 'operator' : 'member',
      allowed_scope: isOp ? 'all' : newMemberScope,
      status: 'approved',
      approved_by: currentMember?.name || '오퍼레이터',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    setNewMemberName('');
    setNewMemberPhone4('');
    notify(`${cleanName}님 등록 완료`);
  };

  const handleImportFromChurchRoster = async () => {
    const att = loadJson(ATT_KEY, null);
    const list = Array.isArray(att?.teachers) ? att.teachers : [];
    if (!list.length) return notify('가져올 기존 명단이 없습니다.');
    let added = 0;
    for (const t of list) {
      const name = String(t?.name || '').trim();
      const phone4 = String(t?.phone || '').replace(/[^0-9]/g, '').slice(-4) || '0000';
      if (!name || members.some((m) => m.name === name)) continue;
      await upsertMember({
        id: `mem_${Date.now()}_${added}`,
        name,
        phone_last4: phone4,
        department: 'young',
        role: 'leader',
        allowed_scope: 'all',
        status: 'approved',
        approved_by: currentMember?.name || '오퍼레이터',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      added += 1;
    }
    notify(added > 0 ? `${added}명 가져왔습니다.` : '이미 등록되어 있습니다.');
  };

  // 데이터 슬라이스
  const deptTracks = useMemo(
    () => items.filter((it) => it.dept === activeDept && it.kind === 'track').sort((a, b) => (a.payload?.order ?? 99) - (b.payload?.order ?? 99)),
    [items, activeDept]
  );
  const currentTrackIdx = useMemo(() => {
    const idx = deptTracks.findIndex((t) => t.id === activeTrackId);
    return idx >= 0 ? idx : 0;
  }, [deptTracks, activeTrackId]);
  const currentTrack = deptTracks[currentTrackIdx] || null;
  const activeLyrics = useMemo(() => getLyricLines(currentTrack?.payload), [currentTrack]);

  useEffect(() => {
    if (!isPlayingTrack) return undefined;
    const t1 = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    const t2 = activeLyrics.length > 1 ? setInterval(() => setLyricIdx((i) => (i + 1) % activeLyrics.length), 3400) : null;
    return () => {
      clearInterval(t1);
      if (t2) clearInterval(t2);
    };
  }, [isPlayingTrack, activeLyrics.length]);

  useEffect(() => {
    if (sleepRemainSec <= 0) return undefined;
    const timer = setInterval(() => {
      setSleepRemainSec((prev) => {
        if (prev <= 1) {
          setIsPlayingTrack(false);
          setSleepMin(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sleepRemainSec]);

  useEffect(() => {
    setLyricIdx(0);
    setElapsedSec(0);
    setQuickLinkInput(currentTrack?.payload?.youtubeUrl || '');
  }, [currentTrack?.id]);

  const youthStories = useMemo(() => items.filter((it) => it.dept === 'youth' && it.kind === 'story'), [items]);
  const youthPolls = useMemo(() => items.filter((it) => it.dept === 'youth' && it.kind === 'poll'), [items]);
  const youngQuotes = useMemo(() => items.filter((it) => it.dept === 'young' && it.kind === 'quote'), [items]);
  const youngCrews = useMemo(() => items.filter((it) => it.dept === 'young' && it.kind === 'crew'), [items]);
  const deptThreads = useMemo(() => {
    const list = items.filter((it) => it.dept === activeDept && it.kind === 'thread');
    if (feedTag === '전체') return list;
    return list.filter((it) => it.payload?.tag === feedTag);
  }, [items, activeDept, feedTag]);

  // 릴스(세로 숏폼)용 통합 리스트
  const reelsItems = useMemo(() => {
    const list = [];
    if (activeDept === 'youth') {
      youthStories.forEach((s) =>
        list.push({
          ...s,
          reelType: '스토리',
          text: s.payload?.caption,
          sub: s.payload?.verse,
          themeId: s.payload?.themeId || 'sunset',
          bgType: s.payload?.bgType || (s.payload?.image ? 'image' : 'color'),
          bgUrl: s.payload?.bgUrl || s.payload?.image || '',
          bgDim: s.payload?.bgDim ?? 45
        })
      );
    } else {
      youngQuotes.forEach((q) =>
        list.push({
          ...q,
          reelType: '말씀카드',
          text: q.payload?.quote,
          sub: q.payload?.scripture,
          themeId: q.payload?.themeId || 'ivory',
          bgType: q.payload?.bgType || 'color',
          bgUrl: q.payload?.bgUrl || '',
          bgDim: q.payload?.bgDim ?? 45
        })
      );
    }
    deptThreads.forEach((th) =>
      list.push({
        ...th,
        reelType: th.payload?.tag || '나눔',
        text: th.payload?.content,
        sub: th.payload?.verse || '',
        themeId: th.payload?.themeId || 'obsidian',
        bgType: th.payload?.bgType || (th.payload?.image ? 'image' : 'color'),
        bgUrl: th.payload?.bgUrl || th.payload?.image || '',
        bgDim: th.payload?.bgDim ?? 45
      })
    );
    return list;
  }, [activeDept, youthStories, youngQuotes, deptThreads]);

  // 체크인
  const todayCheckinId = `checkin_${activeDept}_${todayKey()}`;
  const checkinItem = useMemo(() => items.find((it) => it.id === todayCheckinId), [items, todayCheckinId]);
  const checkedNames = Array.isArray(checkinItem?.payload?.names) ? checkinItem.payload.names : [];
  const isCheckedIn = Boolean(currentMember && checkedNames.includes(currentMember.name));

  const handleToggleCheckin = async () => {
    if (!currentMember) return;
    const nextNames = isCheckedIn ? checkedNames.filter((n) => n !== currentMember.name) : [...checkedNames, currentMember.name];
    await upsertItem({
      id: todayCheckinId,
      dept: activeDept,
      kind: 'checkin',
      author_name: currentMember.name,
      pinned: false,
      created_at: checkinItem?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: { date: todayKey(), names: nextNames }
    });
    notify(isCheckedIn ? '체크인 취소' : `${currentMember.name}님 예배 체크인 완료`);
  };

  useEffect(() => {
    if (viewingStoryIdx < 0 || !youthStories[viewingStoryIdx]) return undefined;
    setStoryProgress(0);
    const step = 100 / 50;
    const timer = setInterval(() => {
      setStoryProgress((p) => {
        if (p + step >= 100) {
          if (viewingStoryIdx + 1 < youthStories.length) {
            setViewingStoryIdx((i) => i + 1);
            return 0;
          }
          setViewingStoryIdx(-1);
          return 0;
        }
        return p + step;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [viewingStoryIdx, youthStories]);

  // 시어터 핸들러
  const handleSaveQuickTheaterNote = async () => {
    const txt = quickNoteText.trim();
    if (!txt) return notify('묵상 한 줄을 입력해 주세요.');
    await upsertItem({
      id: `thr_${Date.now()}`,
      dept: activeDept,
      kind: 'thread',
      author_name: currentMember?.name || '교인',
      pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: {
        tag: activeDept === 'youth' ? '찬양픽' : '찬양나눔',
        content: `[${currentTrack?.payload?.title || '찬양'}] ${txt}`,
        verse: currentTrack?.payload?.artist || '',
        themeId: activeDept === 'youth' ? 'aurora' : 'forest',
        bgType: 'color',
        bgUrl: '',
        bgDim: 45,
        anonymous: false,
        prayers: 1,
        replies: []
      }
    });
    setQuickNoteText('');
    notify('찬양 묵상이 피드에 공유되었습니다.');
  };

  const handleAttachYoutubeLink = async () => {
    if (!currentTrack) return;
    const id = parseYoutubeId(quickLinkInput);
    if (!id) return notify('올바른 유튜브 영상 링크를 붙여넣어 주세요.');
    await upsertItem({
      ...currentTrack,
      updated_at: new Date().toISOString(),
      payload: { ...currentTrack.payload, youtubeUrl: quickLinkInput.trim() }
    });
    setTheaterTab('note');
    notify('유튜브 영상이 즉시 연결되었습니다.');
  };

  const handleAddTrack = async (e) => {
    e.preventDefault();
    if (!trackForm.title.trim()) return notify('곡 제목을 입력해 주세요.');
    const lines = trackForm.lyricHighlight.split('\n').map((s) => s.trim()).filter(Boolean);
    const newId = `trk_${Date.now()}`;
    await upsertItem({
      id: newId,
      dept: activeDept,
      kind: 'track',
      author_name: currentMember?.name || '찬양팀',
      pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: {
        order: deptTracks.length + 1,
        title: trackForm.title.trim(),
        artist: trackForm.artist.trim() || '찬양팀',
        songKey: trackForm.songKey.trim() || 'G Key',
        bpm: trackForm.bpm.trim() || '75 BPM',
        youtubeUrl: trackForm.youtubeUrl.trim(),
        lyricLines: lines,
        leaderNote: trackForm.leaderNote.trim(),
        votes: 1
      }
    });
    setTrackForm({ title: '', artist: '', songKey: 'G Key', bpm: '75 BPM', youtubeUrl: '', lyricHighlight: '', leaderNote: '' });
    setActiveTrackId(newId);
    setTheaterTab('note');
    notify('트랙이 추가되었습니다.');
  };

  const handleVoteTrack = async (track) => {
    await upsertItem({ ...track, updated_at: new Date().toISOString(), payload: { ...track.payload, votes: (Number(track.payload?.votes) || 0) + 1 } });
  };

  // 청년부 소모임 참여 토글 & 추가
  const handleToggleCrewJoin = async (crew) => {
    if (!currentMember) return;
    const list = Array.isArray(crew.payload?.members) ? crew.payload.members : [];
    const joined = list.includes(currentMember.name);
    const nextMembers = joined ? list.filter((n) => n !== currentMember.name) : [...list, currentMember.name];
    await upsertItem({
      ...crew,
      updated_at: new Date().toISOString(),
      payload: { ...crew.payload, members: nextMembers }
    });
    notify(joined ? '소모임 참여 취소' : `${crew.payload?.title} 참여 완료`);
  };

  const handleAddCrew = async (e) => {
    e.preventDefault();
    if (!crewTitle.trim()) return notify('소모임 이름을 입력해 주세요.');
    await upsertItem({
      id: `crw_${Date.now()}`,
      dept: 'young',
      kind: 'crew',
      author_name: currentMember?.name || '청년부',
      pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: {
        title: crewTitle.trim(),
        schedule: crewSchedule.trim() || '일정 협의',
        members: [currentMember?.name || '청년부']
      }
    });
    setCrewTitle('');
    setCrewSchedule('');
    setShowNewCrew(false);
    notify('소모임이 개설되었습니다.');
  };

  // ★ 크리에이터 스튜디오 오픈 & 발행 (사진·그림·영상·유튜브 배경 지원)
  const openCreator = (kind = 'thread') => {
    setCreatorKind(kind);
    setCreatorTag(activeDept === 'youth' ? '기도요청' : '중보기도');
    setCreatorText('');
    setCreatorVerse('');
    setCreatorBgType('color');
    setCreatorBgUrl('');
    setCreatorYtInput('');
    setCreatorBgDim(45);
    setCreatorThemeId(kind === 'quote' ? 'ivory' : activeDept === 'youth' ? 'aurora' : 'forest');
    setCreatorOpen(true);
  };

  const handleCreatorPublish = async () => {
    if (!creatorText.trim() && creatorBgType === 'color') return notify('내용이나 배경 미디어를 추가해 주세요.');
    const mediaPayload = {
      themeId: creatorThemeId,
      bgType: creatorBgType,
      bgUrl: creatorBgUrl,
      bgDim: creatorBgDim
    };

    if (creatorKind === 'story') {
      await upsertItem({
        id: `sty_${Date.now()}`,
        dept: 'youth',
        kind: 'story',
        author_name: currentMember?.name || '학생부',
        pinned: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        payload: {
          tag: '묵상',
          caption: creatorText.trim(),
          verse: creatorVerse.trim(),
          ...mediaPayload,
          reactions: { amen: 1, fire: 0 }
        }
      });
    } else if (creatorKind === 'quote') {
      await upsertItem({
        id: `quo_${Date.now()}`,
        dept: 'young',
        kind: 'quote',
        author_name: currentMember?.name || '목양팀',
        pinned: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        payload: {
          num: String(youngQuotes.length + 1).padStart(2, '0'),
          scripture: creatorVerse.trim() || '주일 말씀',
          quote: creatorText.trim(),
          question: '',
          ...mediaPayload
        }
      });
    } else {
      await upsertItem({
        id: `thr_${Date.now()}`,
        dept: activeDept,
        kind: 'thread',
        author_name: creatorAnon ? `익명(${activeDept === 'youth' ? '학생부' : '청년부'})` : currentMember?.name || '교인',
        pinned: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        payload: {
          tag: creatorTag,
          content: creatorText.trim(),
          verse: creatorVerse.trim(),
          ...mediaPayload,
          anonymous: creatorAnon,
          prayers: 1,
          replies: []
        }
      });
    }
    setCreatorOpen(false);
    notify('게시되었습니다.');
  };

  const handleTogglePray = async (thread, fromDoubleTap = false) => {
    const already = Boolean(prayedIds[thread.id]);
    if (fromDoubleTap) {
      setHeartBurstId(thread.id);
      setTimeout(() => setHeartBurstId(''), 600);
      if (already) return;
    }
    const nextMap = { ...prayedIds, [thread.id]: !already };
    setPrayedIds(nextMap);
    saveJson('haesung_lounge_prayed_ids', nextMap);
    const nextCount = Math.max(0, (Number(thread.payload?.prayers) || 0) + (already ? -1 : 1));
    await upsertItem({ ...thread, updated_at: new Date().toISOString(), payload: { ...thread.payload, prayers: nextCount } });
  };

  const handleAddReply = async (thread) => {
    const txt = String(replyDrafts[thread.id] || '').trim();
    if (!txt) return;
    const nextReplies = [
      ...(Array.isArray(thread.payload?.replies) ? thread.payload.replies : []),
      { id: `rep_${Date.now()}`, author: currentMember?.name || '교인', text: txt, createdAt: '방금' }
    ];
    setReplyDrafts((p) => ({ ...p, [thread.id]: '' }));
    await upsertItem({ ...thread, updated_at: new Date().toISOString(), payload: { ...thread.payload, replies: nextReplies } });
  };

  const handleVotePoll = async (poll, choice) => {
    if (votedPolls[poll.id] === choice) return;
    const prevChoice = votedPolls[poll.id];
    const nextA = Math.max(0, (Number(poll.payload?.votesA) || 0) + (choice === 'A' ? 1 : prevChoice === 'A' ? -1 : 0));
    const nextB = Math.max(0, (Number(poll.payload?.votesB) || 0) + (choice === 'B' ? 1 : prevChoice === 'B' ? -1 : 0));
    const nextMap = { ...votedPolls, [poll.id]: choice };
    setVotedPolls(nextMap);
    saveJson('haesung_lounge_voted_polls', nextMap);
    await upsertItem({ ...poll, updated_at: new Date().toISOString(), payload: { ...poll.payload, votesA: nextA, votesB: nextB } });
  };

  const handleAddPoll = async (e) => {
    e.preventDefault();
    if (!pollQ.trim() || !pollA.trim() || !pollB.trim()) return notify('질문과 선택지를 입력해 주세요.');
    await upsertItem({
      id: `pol_${Date.now()}`,
      dept: 'youth',
      kind: 'poll',
      author_name: currentMember?.name || '학생부',
      pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: { question: pollQ.trim(), optionA: pollA.trim(), optionB: pollB.trim(), votesA: 0, votesB: 0 }
    });
    setPollQ('');
    setPollA('');
    setPollB('');
    setShowNewPoll(false);
    notify('투표 등록 완료');
  };

  const isSafeMediaUrl = (url) => {
    const u = String(url || '').trim();
    if (!u) return false;
    return /^(https?:\/\/|data:(?:image|video)\/|blob:)/i.test(u);
  };

  // ★ 공용 카드 배경 렌더러 (색상 / 사진·그림 / MP4 영상 / 유튜브 배경 · 안전 URL 검증)
  const renderCardBackground = (bgType, bgUrl, themeId, bgDim = 45) => {
    const th = getThemeById(themeId);
    const safeUrl = isSafeMediaUrl(bgUrl) ? bgUrl : '';
    if (bgType === 'image' && safeUrl) {
      return (
        <>
          <img src={safeUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ backgroundColor: `rgba(8, 10, 16, ${bgDim / 100})` }} />
        </>
      );
    }
    if (bgType === 'video' && safeUrl) {
      return (
        <>
          <video src={safeUrl} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ backgroundColor: `rgba(8, 10, 16, ${bgDim / 100})` }} />
        </>
      );
    }
    if (bgType === 'youtube' && bgUrl) {
      const yId = parseYoutubeId(bgUrl);
      if (yId) {
        return (
          <>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${yId}?autoplay=1&mute=1&loop=1&playlist=${yId}&controls=0&playsinline=1`}
              title="배경 영상"
              className="absolute inset-0 w-full h-full border-0 pointer-events-none scale-125"
              allow="autoplay; encrypted-media"
            />
            <div className="absolute inset-0" style={{ backgroundColor: `rgba(8, 10, 16, ${bgDim / 100})` }} />
          </>
        );
      }
    }
    return <div className="absolute inset-0" style={{ background: th.bg }} />;
  };

  // 부서별 테마 차별화 (학생부: 비비드 인디고·다크 / 청년부: 웜 에디토리얼·포레스트)
  const isYouth = activeDept === 'youth';
  const t = {
    page: isDark
      ? isYouth
        ? 'bg-[#070911] text-zinc-100'
        : 'bg-[#0C0F0E] text-stone-100'
      : isYouth
      ? 'bg-[#F3F5FB] text-zinc-900'
      : 'bg-[#F6F4EF] text-stone-900',
    header: isDark ? 'bg-[#0D1018]/92 border-zinc-800/80' : 'bg-white/92 border-zinc-200/85',
    surface: isDark ? 'bg-[#121622] border-zinc-800/90 text-zinc-100' : 'bg-white border-zinc-200/85 text-zinc-900 shadow-sm',
    subtle: isDark ? 'bg-[#181D2B] border-zinc-800 text-zinc-200' : 'bg-zinc-100/90 border-zinc-200/80 text-zinc-800',
    divider: isDark ? 'border-zinc-800/90' : 'border-zinc-200/80',
    muted: isDark ? 'text-zinc-400' : 'text-zinc-500',
    btnGhost: isDark ? 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-200' : 'bg-white hover:bg-zinc-50 border-zinc-200 text-zinc-700',
    btnAccent: isYouth
      ? 'bg-gradient-to-r from-[#3B82F6] to-[#7C3AED] hover:brightness-110 text-white'
      : isDark
      ? 'bg-emerald-400 hover:bg-emerald-300 text-zinc-950'
      : 'bg-[#1E4D32] hover:bg-[#163B26] text-white',
    input: isDark
      ? 'w-full min-w-0 h-9 px-3 rounded-xl text-[12.5px] bg-[#090B11] border border-zinc-700/90 text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-indigo-400'
      : 'w-full min-w-0 h-9 px-3 rounded-xl text-[12.5px] bg-white border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900',
    textarea: isDark
      ? 'w-full min-w-0 p-3 rounded-xl text-[12.5px] bg-[#090B11] border border-zinc-700/90 text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-indigo-400'
      : 'w-full min-w-0 p-3 rounded-xl text-[12.5px] bg-white border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900'
  };

  const pendingMembersCount = members.filter((m) => m.status === 'pending').length;
  const approvedOperatorsCount = members.filter((m) => m.role === 'operator' && m.status === 'approved').length;

  // ===================================================================
  // GATE VIEW: 미인증 / 미승인 교인 접속 인증 화면
  // ===================================================================
  if (!hasAccess) {
    return (
      <div style={{ colorScheme: isDark ? 'dark' : 'light' }} className={`h-full w-full flex flex-col overflow-y-auto overscroll-contain ${isDark ? 'dark' : ''} ${t.page} font-sans antialiased`}>
        <header className={`h-12 border-b px-3 sm:px-5 flex items-center justify-between ${t.header}`}>
          <div className="flex items-center gap-2">
            {onBack && (
              <button type="button" onClick={onBack} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${t.btnGhost}`}>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <span className="text-[14px] font-black tracking-tight">해성교회 라운지</span>
          </div>
          <button type="button" onClick={() => setManualDark((d) => !(d !== null ? d : isDark))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${t.btnGhost}`}>
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className={`w-full max-w-[400px] p-5 sm:p-6 rounded-2xl border space-y-4 ${t.surface}`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${t.subtle}`}>
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-[15.5px] font-black tracking-tight">해성교회 라운지</h1>
                <p className={`text-[11.5px] ${t.muted}`}>성명 · 휴대폰 뒤 4자리</p>
              </div>
            </div>

            {currentMember && currentMember.status !== 'approved' ? (
              <div className={`p-4 rounded-xl border space-y-3 ${t.subtle}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-black">{currentMember.name} ({currentMember.phone_last4})</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 text-[10.5px] font-bold">
                    {currentMember.status === 'blocked' ? '접속 제한' : '승인 대기'}
                  </span>
                </div>
                <p className={`text-[12px] leading-relaxed ${t.muted}`}>오퍼레이터 승인 후 자동으로 입장됩니다.</p>
                <div className="flex gap-2">
                  <button type="button" onClick={syncFromCloud} className={`flex-1 h-9 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${t.btnGhost}`}>
                    <RefreshCw className="w-3.5 h-3.5" /> 상태 확인
                  </button>
                  <button type="button" onClick={() => { setSession(null); saveJson(SESSION_KEY, null); }} className={`h-9 px-3 rounded-xl border text-[12px] font-bold cursor-pointer ${t.btnGhost}`}>변경</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5">
                  {[{ id: 'youth', label: '학생부 (14-19)' }, { id: 'young', label: '청년부 (2030)' }].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setAuthDept(d.id)}
                      className={`h-9 rounded-xl border text-[12px] font-bold cursor-pointer ${
                        authDept === d.id ? (isDark ? 'bg-zinc-100 text-zinc-900 border-zinc-100' : 'bg-zinc-900 text-white border-zinc-900') : t.btnGhost
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <input type="text" required value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="성명 *" className={`${t.input} col-span-7`} />
                  <input type="tel" required maxLength={4} value={authPhone4} onChange={(e) => setAuthPhone4(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="뒤 4자리 *" className={`${t.input} col-span-5 font-mono text-center`} />
                </div>
                {approvedOperatorsCount === 0 && (
                  <label className={`p-2.5 rounded-xl border flex items-center gap-2 text-[11.5px] font-semibold cursor-pointer ${t.subtle}`}>
                    <input type="checkbox" checked={bootstrapOperator} onChange={(e) => setBootstrapOperator(e.target.checked)} className="rounded" />
                    <span>최초 오퍼레이터(권한 관리자)로 개설</span>
                  </label>
                )}
                <button type="submit" className={`w-full h-10 rounded-xl text-[12.5px] font-black cursor-pointer ${t.btnAccent}`}>입장하기</button>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  const ytId = parseYoutubeId(currentTrack?.payload?.youtubeUrl || '');
  const creatorTheme = getThemeById(creatorThemeId);
  const creatorIsMedia = creatorBgType !== 'color' && Boolean(creatorBgUrl);

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`h-full w-full max-w-full flex flex-col overflow-hidden ${isDark ? 'dark' : ''} ${t.page} font-sans antialiased`}
    >
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .lounge-scroll { -webkit-overflow-scrolling: touch; }
        @media (max-width: 767px) { input, select, textarea { font-size: 16px; } }
      `}</style>

      {/* 1. 상단 고정 헤더 (모바일 겹침 방지 2단 분리) */}
      <header className={`shrink-0 z-30 border-b backdrop-blur-xl px-3 sm:px-5 ${t.header}`}>
        <div className="max-w-[1240px] h-12 mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {onBack && (
              <button type="button" onClick={onBack} className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer ${t.btnGhost}`}>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className={`inline-flex p-0.5 rounded-xl border shrink-0 ${t.subtle}`}>
              {[{ id: 'youth', label: '학생부' }, { id: 'young', label: '청년부' }].map((d) => {
                const locked = !canSwitchDept && currentMember?.allowed_scope !== d.id;
                const active = activeDept === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setActiveDept(d.id)}
                    className={`h-7 px-3 rounded-lg text-[11.5px] font-black whitespace-nowrap ${
                      locked
                        ? 'opacity-30 cursor-not-allowed'
                        : active
                        ? d.id === 'youth'
                          ? 'bg-gradient-to-r from-[#3B82F6] to-[#7C3AED] text-white'
                          : 'bg-[#1E4D32] text-white'
                        : `${t.muted} cursor-pointer`
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isOperator && (
              <button type="button" onClick={() => setShowPermModal(true)} className={`h-8 px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${t.btnGhost}`}>
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                <span className="hidden sm:inline">권한</span>
                {pendingMembersCount > 0 && <span className="px-1.5 rounded-full bg-rose-600 text-white text-[9.5px] font-mono">{pendingMembersCount}</span>}
              </button>
            )}

            <button type="button" onClick={() => setManualDark((d) => !(d !== null ? d : isDark))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${t.btnGhost}`} aria-label="다크모드 전환">
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            <button type="button" onClick={() => { setSession(null); saveJson(SESSION_KEY, null); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${t.btnGhost}`} title="로그아웃">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 서브 액션 바: 피드/릴스 전환 + 예배 체크인 + 올리기 */}
        <div className={`max-w-[1240px] py-1.5 mx-auto border-t flex items-center justify-between gap-2 ${t.divider}`}>
          <div className={`inline-flex p-0.5 rounded-xl border shrink-0 ${t.subtle}`}>
            {[{ id: 'feed', label: '피드' }, { id: 'reels', label: '릴스' }].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`h-7 px-3 rounded-lg text-[11px] font-black whitespace-nowrap cursor-pointer ${
                  viewMode === m.id ? (isDark ? 'bg-zinc-100 text-zinc-950' : 'bg-zinc-900 text-white') : t.muted
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleCheckin}
              className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer border ${
                isCheckedIn ? t.btnGhost : (isDark ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' : 'border-emerald-600/30 bg-emerald-50 text-emerald-800')
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>{isCheckedIn ? `출석(${checkedNames.length})` : '예배 체크인'}</span>
            </button>
            <button type="button" onClick={() => openCreator('thread')} className={`h-7 px-3 rounded-full text-[11px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${t.btnAccent}`}>
              <Plus className="w-3.5 h-3.5" /> 올리기
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* VIEW MODE 1: 세로 스냅 릴스 (사진 · 그림 · 영상 배경 지원)          */}
      {/* ================================================================= */}
      {viewMode === 'reels' ? (
        <div className="flex-1 w-full min-h-0 bg-black flex justify-center overflow-hidden">
          <div className="w-full max-w-[440px] h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar">
            {reelsItems.map((it) => {
              const isMedia = it.bgType !== 'color' && Boolean(it.bgUrl);
              const th = getThemeById(it.themeId);
              const isPrayed = Boolean(prayedIds[it.id]);
              return (
                <section
                  key={it.id}
                  onDoubleClick={() => it.kind === 'thread' && handleTogglePray(it, true)}
                  className="relative w-full h-full snap-start snap-always flex items-center justify-center overflow-hidden bg-black cursor-pointer select-none"
                >
                  {renderCardBackground(it.bgType, it.bgUrl, it.themeId, it.bgDim)}

                  <div className="relative z-10 px-7 pr-16 space-y-3" style={{ color: isMedia ? '#FFFFFF' : th.text }}>
                    <span className="px-3 py-1 rounded-full bg-black/35 backdrop-blur-sm text-white text-[11px] font-black inline-block">
                      {it.reelType}
                    </span>
                    <p className="text-[22px] font-black leading-[1.6] whitespace-pre-line break-keep drop-shadow-sm">
                      {it.text}
                    </p>
                    {it.sub && <p className="text-[13px] font-semibold" style={{ color: isMedia ? 'rgba(255,255,255,0.82)' : th.sub }}>{it.sub}</p>}
                  </div>

                  <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none z-10" />

                  {heartBurstId === it.id && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                      <Heart className="w-24 h-24 text-rose-500 fill-rose-500 animate-ping" />
                    </div>
                  )}

                  <div className="absolute right-3 bottom-16 z-20 flex flex-col items-center gap-4 text-white">
                    {it.kind === 'thread' && (
                      <button type="button" onClick={() => handleTogglePray(it)} className="flex flex-col items-center gap-1 cursor-pointer">
                        <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center">
                          <Heart className={`w-5 h-5 ${isPrayed ? 'text-rose-500 fill-rose-500' : 'text-white'}`} />
                        </div>
                        <span className="text-[11px] font-bold">{it.payload?.prayers || 0}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await copyTextSafe(`[해성교회 라운지 · ${it.author_name}]\n${it.text}`);
                        notify('복사되었습니다.');
                      }}
                      className="flex flex-col items-center gap-1 cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center">
                        <Send className="w-5 h-5 text-white" />
                      </div>
                      <span className="text-[10.5px] font-bold">공유</span>
                    </button>
                  </div>

                  <div className="absolute left-4 right-16 bottom-6 z-20 text-white">
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-black">@{it.author_name}</span>
                      <span className="text-[11px] text-white/65">{timeAgoLabel(it.created_at)}</span>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        /* =============================================================== */
        /* VIEW MODE 2: 학생부 vs 청년부 확실한 차별화 레이아웃               */
        /* =============================================================== */
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain lounge-scroll pb-24">
          <main className="max-w-[1240px] mx-auto px-3 sm:px-5 pt-3.5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* =========================================================== */}
            {/* LEFT COLUMN (PC 5열) — 학생부 vs 청년부 전용 모듈 분기       */}
            {/* =========================================================== */}
            <section className="lg:col-span-5 lg:sticky lg:top-16 space-y-4 min-w-0">
              {isYouth ? (
                /* ------------------------------------------------------- */
                /* [학생부 14-19] 24H 스토리 + 숏폼 찬양 시어터 + 밸런스 투표 */
                /* ------------------------------------------------------- */
                <>
                  {/* 스토리 링 */}
                  <div className={`p-3 rounded-3xl border ${t.surface}`}>
                    <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-0.5">
                      <button type="button" onClick={() => openCreator('story')} className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group">
                        <div className={`w-14 h-14 rounded-full border-2 border-dashed flex items-center justify-center group-hover:border-indigo-500 ${t.divider} ${t.muted}`}>
                          <Plus className="w-5 h-5" />
                        </div>
                        <span className={`text-[10.5px] font-bold ${t.muted}`}>스토리</span>
                      </button>
                      {youthStories.map((st, idx) => (
                        <button key={st.id} type="button" onClick={() => setViewingStoryIdx(idx)} className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group">
                          <div className="w-14 h-14 rounded-full p-[2.5px] bg-gradient-to-tr from-[#3B82F6] via-[#8B5CF6] to-[#EC4899] transition-transform group-hover:scale-105">
                            <div className={`w-full h-full rounded-full flex items-center justify-center text-[11.5px] font-black border-2 ${isDark ? 'bg-zinc-950 border-zinc-950 text-white' : 'bg-white border-white text-zinc-900'}`}>
                              {String(st.author_name || '학생').slice(0, 3)}
                            </div>
                          </div>
                          <span className={`text-[10.5px] font-bold max-w-[58px] truncate ${t.muted}`}>{st.author_name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 학생부 찬양 시어터 (다크 네온 숏폼 스타일) */}
                  <div className="rounded-[26px] bg-[#0F1322] border border-indigo-500/25 text-white shadow-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
                        <span className="text-[11.5px] font-black text-indigo-200 truncate">학생부 워십 시어터</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => setIsAudioFocus((v) => !v)} className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer border ${isAudioFocus ? 'bg-indigo-500 border-indigo-500 text-white' : 'bg-white/5 border-white/15 text-white/75'}`}>
                          <Headphones className="w-3 h-3" /> 오디오
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const order = [0, 15, 30, 60];
                            const next = order[(order.indexOf(sleepMin) + 1) % order.length];
                            setSleepMin(next);
                            setSleepRemainSec(next * 60);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold cursor-pointer border ${sleepRemainSec > 0 ? 'bg-amber-500/20 border-amber-400/50 text-amber-300' : 'bg-white/5 border-white/15 text-white/75'}`}
                        >
                          {sleepRemainSec > 0 ? formatMMSS(sleepRemainSec) : '타이머'}
                        </button>
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      {isAudioFocus ? (
                        <div className="px-4 py-3.5 rounded-2xl bg-indigo-950/60 border border-indigo-400/25 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <button type="button" onClick={() => setIsPlayingTrack((p) => !p)} className="w-10 h-10 rounded-full bg-indigo-500 text-white flex items-center justify-center shrink-0 cursor-pointer">
                              {isPlayingTrack ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                            </button>
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-black truncate">{currentTrack?.payload?.title}</div>
                              <div className="text-[11px] text-indigo-300 font-mono">AUDIO · {formatMMSS(elapsedSec)}</div>
                            </div>
                          </div>
                          <button type="button" onClick={() => setIsAudioFocus(false)} className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold cursor-pointer">가사</button>
                        </div>
                      ) : ytId ? (
                        <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black">
                          <iframe src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&playsinline=1`} title={currentTrack?.payload?.title} className="w-full h-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                        </div>
                      ) : (
                        <div onClick={() => activeLyrics.length > 0 && setLyricIdx((i) => (i + 1) % activeLyrics.length)} className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950 via-[#15192B] to-[#0B0E18] border border-white/10 space-y-2.5 cursor-pointer">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-mono font-bold text-indigo-300">{currentTrack?.payload?.artist} · {currentTrack?.payload?.songKey}</span>
                            <a href={buildYoutubeSearchUrl(`${currentTrack?.payload?.title || ''} ${currentTrack?.payload?.artist || ''}`)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="px-2.5 py-1 rounded-full bg-indigo-500 text-white text-[10.5px] font-bold inline-flex items-center gap-1">
                              <Play className="w-3 h-3 fill-current" /> 유튜브
                            </a>
                          </div>
                          <div className="space-y-1.5 py-1">
                            {(activeLyrics.length > 0 ? activeLyrics : [currentTrack?.payload?.title || '찬양 선택']).map((line, idx) => (
                              <p key={idx} className={`transition-all duration-300 break-keep ${idx === lyricIdx ? 'text-[16px] font-black text-white' : 'text-[12.5px] text-white/40'}`}>{line}</p>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {deptTracks.map((trk) => (
                          <button key={trk.id} type="button" onClick={() => setActiveTrackId(trk.id)} className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer border ${currentTrack?.id === trk.id ? 'bg-indigo-500 border-indigo-500 text-white' : 'bg-white/5 border-white/10 text-white/65'}`}>
                            {trk.payload?.title}
                          </button>
                        ))}
                        <button type="button" onClick={() => setTheaterTab((cur) => (cur === 'add' ? 'note' : 'add'))} className="px-2.5 py-1.5 rounded-xl bg-white/10 text-[11px] font-bold whitespace-nowrap cursor-pointer">+ 곡신청</button>
                      </div>

                      <div className="grid grid-cols-2 p-1 rounded-xl bg-white/10 text-[11.5px] font-bold">
                        <button type="button" onClick={() => setTheaterTab('note')} className={`py-1.5 rounded-lg cursor-pointer ${theaterTab === 'note' ? 'bg-white text-zinc-950' : 'text-white/70'}`}>실시간 찬양 묵상</button>
                        <button type="button" onClick={() => setTheaterTab('link')} className={`py-1.5 rounded-lg cursor-pointer ${theaterTab === 'link' ? 'bg-white text-zinc-950' : 'text-white/70'}`}>영상 링크 연결</button>
                      </div>

                      {theaterTab === 'note' && (
                        <div className="flex gap-1.5">
                          <input type="text" value={quickNoteText} onChange={(e) => setQuickNoteText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSaveQuickTheaterNote()} placeholder="찬양 들으며 떠오른 한 줄..." className="flex-1 h-9 px-3 rounded-xl bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                          <button type="button" onClick={handleSaveQuickTheaterNote} className="h-9 px-3.5 rounded-xl bg-indigo-500 text-white text-[11.5px] font-black cursor-pointer shrink-0">공유</button>
                        </div>
                      )}

                      {theaterTab === 'link' && (
                        <div className="flex gap-1.5">
                          <input type="url" value={quickLinkInput} onChange={(e) => setQuickLinkInput(e.target.value)} placeholder="https://youtu.be/..." className="flex-1 h-9 px-3 rounded-xl bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                          <button type="button" onClick={handleAttachYoutubeLink} className="h-9 px-3.5 rounded-xl bg-indigo-500 text-white text-[11.5px] font-bold cursor-pointer shrink-0">적용</button>
                        </div>
                      )}

                      {theaterTab === 'add' && (
                        <form onSubmit={handleAddTrack} className="space-y-2">
                          <div className="grid grid-cols-2 gap-1.5">
                            <input type="text" value={trackForm.title} onChange={(e) => setTrackForm((p) => ({ ...p, title: e.target.value }))} placeholder="찬양 제목 *" className="h-8 px-2.5 rounded-lg bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                            <input type="text" value={trackForm.artist} onChange={(e) => setTrackForm((p) => ({ ...p, artist: e.target.value }))} placeholder="팀명" className="h-8 px-2.5 rounded-lg bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                          </div>
                          <input type="url" value={trackForm.youtubeUrl} onChange={(e) => setTrackForm((p) => ({ ...p, youtubeUrl: e.target.value }))} placeholder="유튜브 링크 (선택)" className="w-full h-8 px-2.5 rounded-lg bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                          <button type="submit" className="w-full h-8 rounded-lg bg-amber-400 text-zinc-950 text-[11.5px] font-black cursor-pointer">트랙 등록</button>
                        </form>
                      )}
                    </div>
                  </div>

                  {/* 학생부 밸런스 게임 A/B 투표 */}
                  <div className={`p-3.5 rounded-3xl border space-y-3 ${t.surface}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-black">{youthPolls[0]?.payload?.question || '밸런스 투표'}</span>
                      <button type="button" onClick={() => setShowNewPoll((v) => !v)} className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${t.btnGhost}`}><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    {showNewPoll && (
                      <form onSubmit={handleAddPoll} className={`p-2.5 rounded-xl border space-y-1.5 ${t.subtle}`}>
                        <input type="text" value={pollQ} onChange={(e) => setPollQ(e.target.value)} placeholder="투표 질문" className={t.input} />
                        <div className="grid grid-cols-2 gap-1.5">
                          <input type="text" value={pollA} onChange={(e) => setPollA(e.target.value)} placeholder="선택지 A" className={t.input} />
                          <input type="text" value={pollB} onChange={(e) => setPollB(e.target.value)} placeholder="선택지 B" className={t.input} />
                        </div>
                        <button type="submit" className={`w-full h-8 rounded-xl text-[11px] font-black cursor-pointer ${t.btnAccent}`}>등록</button>
                      </form>
                    )}
                    <div className="space-y-2">
                      {youthPolls.slice(0, 2).map((poll) => {
                        const vA = Number(poll.payload?.votesA) || 0;
                        const vB = Number(poll.payload?.votesB) || 0;
                        const tot = vA + vB;
                        const pctA = tot ? Math.round((vA / tot) * 100) : 50;
                        const pctB = tot ? 100 - pctA : 50;
                        const myVote = votedPolls[poll.id];
                        return (
                          <div key={poll.id} className="space-y-1.5">
                            {[{ side: 'A', label: poll.payload?.optionA, pct: pctA }, { side: 'B', label: poll.payload?.optionB, pct: pctB }].map((opt) => (
                              <button key={opt.side} type="button" onClick={() => handleVotePoll(poll, opt.side)} className={`relative w-full h-10 px-3.5 rounded-xl border overflow-hidden flex items-center justify-between text-[12px] font-bold cursor-pointer ${myVote === opt.side ? 'border-indigo-500' : t.divider}`}>
                                <span className={`absolute inset-y-0 left-0 transition-all duration-500 ${myVote === opt.side ? 'bg-indigo-500/20' : isDark ? 'bg-zinc-800/80' : 'bg-zinc-100'}`} style={{ width: `${opt.pct}%` }} />
                                <span className="relative z-10 truncate pr-2">{opt.label}</span>
                                <span className="relative z-10 font-mono text-[11px] font-black shrink-0">{opt.pct}%</span>
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                /* ------------------------------------------------------- */
                /* [청년부 2030] 워십 콘티 셋리스트(코드/BPM) + 청년 소모임   */
                /* ------------------------------------------------------- */
                <>
                  {/* 청년부 에디토리얼 워십 셋리스트 */}
                  <div className={`rounded-2xl border overflow-hidden ${t.surface}`}>
                    <div className="p-4 bg-gradient-to-br from-[#163826] via-[#10261B] to-[#0B120E] text-white space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono tracking-widest text-emerald-300 uppercase">SUNDAY WORSHIP SETLIST</div>
                          <h2 className="text-[16px] font-black truncate mt-0.5">{currentTrack?.payload?.title || '찬양 콘티'}</h2>
                          <div className="text-[11.5px] text-white/70">{currentTrack?.payload?.artist} · {currentTrack?.payload?.songKey} · {currentTrack?.payload?.bpm}</div>
                        </div>
                        <button type="button" onClick={() => setIsPlayingTrack((p) => !p)} className="w-10 h-10 rounded-full bg-emerald-400 text-zinc-950 flex items-center justify-center shrink-0 cursor-pointer">
                          {isPlayingTrack ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                        </button>
                      </div>

                      {ytId ? (
                        <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                          <iframe src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&playsinline=1`} title={currentTrack?.payload?.title} className="w-full h-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                        </div>
                      ) : activeLyrics.length > 0 && (
                        <div onClick={() => setLyricIdx((i) => (i + 1) % activeLyrics.length)} className="p-3 rounded-xl bg-black/30 border border-white/10 space-y-1 cursor-pointer">
                          {activeLyrics.map((ln, idx) => (
                            <p key={idx} className={`transition-all ${idx === lyricIdx ? 'text-[13.5px] font-black text-emerald-200' : 'text-[11.5px] text-white/40'}`}>{ln}</p>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => setPraiseTeamMode((v) => !v)} className={`h-7 px-2.5 rounded-lg text-[10.5px] font-bold border cursor-pointer ${praiseTeamMode ? 'bg-emerald-400 text-zinc-950 border-emerald-400' : 'bg-white/10 border-white/15 text-white'}`}>코드·메모</button>
                          <button type="button" onClick={() => setTheaterTab((cur) => (cur === 'link' ? 'note' : 'link'))} className="h-7 px-2.5 rounded-lg bg-white/10 border border-white/15 text-[10.5px] font-bold cursor-pointer">영상연결</button>
                        </div>
                        {currentTrack && (
                          <a href={currentTrack.payload?.youtubeUrl || buildYoutubeSearchUrl(`${currentTrack.payload?.title} ${currentTrack.payload?.artist}`)} target="_blank" rel="noreferrer" className="h-7 px-3 rounded-lg bg-white text-zinc-950 text-[10.5px] font-black inline-flex items-center gap-1">
                            <Play className="w-3 h-3 fill-current" /> 듣기
                          </a>
                        )}
                      </div>

                      {theaterTab === 'link' && (
                        <div className="flex gap-1.5 pt-1">
                          <input type="url" value={quickLinkInput} onChange={(e) => setQuickLinkInput(e.target.value)} placeholder="유튜브 링크 붙여넣기..." className="flex-1 h-8 px-2.5 rounded-lg bg-black/40 border border-white/15 text-[11.5px] text-white outline-none" />
                          <button type="button" onClick={handleAttachYoutubeLink} className="h-8 px-3 rounded-lg bg-emerald-400 text-zinc-950 text-[11px] font-black cursor-pointer">적용</button>
                        </div>
                      )}
                    </div>

                    {/* 트랙 리스트 */}
                    <div className={`divide-y ${t.divider}`}>
                      {deptTracks.map((trk, idx) => (
                        <div key={trk.id} onClick={() => setActiveTrackId(trk.id)} className={`px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer ${currentTrack?.id === trk.id ? (isDark ? 'bg-emerald-500/12' : 'bg-emerald-50/70') : ''}`}>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`text-[11px] font-mono w-4 text-center ${t.muted}`}>{idx + 1}</span>
                            <div className="min-w-0">
                              <div className="text-[13px] font-bold truncate">{trk.payload?.title}</div>
                              <div className={`text-[11px] truncate ${t.muted}`}>{trk.payload?.artist}{praiseTeamMode && ` · ${trk.payload?.songKey} · ${trk.payload?.bpm}`}</div>
                            </div>
                          </div>
                          <button type="button" onClick={(e) => { e.stopPropagation(); handleVoteTrack(trk); }} className={`h-7 px-2 rounded-full border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${t.btnGhost}`}>
                            <Heart className="w-3 h-3 text-rose-500" /> {trk.payload?.votes || 0}
                          </button>
                        </div>
                      ))}
                    </div>

                    {praiseTeamMode && currentTrack?.payload?.leaderNote && (
                      <div className={`px-4 py-2.5 border-t text-[11.5px] ${t.subtle} ${t.divider}`}>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-1.5">인도자 메모</span>
                        {currentTrack.payload.leaderNote}
                      </div>
                    )}
                  </div>

                  {/* 청년부 전용: 소모임 · 번개 크루 */}
                  <div className={`p-4 rounded-2xl border space-y-3 ${t.surface}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-[13.5px] font-black">청년부 소모임 · 번개</span>
                      </div>
                      <button type="button" onClick={() => setShowNewCrew((v) => !v)} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${t.btnGhost}`}>+ 개설</button>
                    </div>

                    {showNewCrew && (
                      <form onSubmit={handleAddCrew} className={`p-2.5 rounded-xl border space-y-1.5 ${t.subtle}`}>
                        <input type="text" value={crewTitle} onChange={(e) => setCrewTitle(e.target.value)} placeholder="소모임 이름 (예: 주일 점심 카페QT)" className={t.input} />
                        <div className="flex gap-1.5">
                          <input type="text" value={crewSchedule} onChange={(e) => setCrewSchedule(e.target.value)} placeholder="시간 · 장소" className={`${t.input} flex-1`} />
                          <button type="submit" className={`h-9 px-3 rounded-xl text-[11px] font-black cursor-pointer ${t.btnAccent}`}>등록</button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-2">
                      {youngCrews.map((crw) => {
                        const mList = Array.isArray(crw.payload?.members) ? crw.payload.members : [];
                        const joined = Boolean(currentMember && mList.includes(currentMember.name));
                        return (
                          <div key={crw.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${t.subtle}`}>
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-black truncate">{crw.payload?.title}</div>
                              <div className={`text-[11px] truncate ${t.muted}`}>{crw.payload?.schedule} · {mList.length}명 참여</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleCrewJoin(crw)}
                              className={`h-7 px-2.5 rounded-lg text-[11px] font-black whitespace-nowrap cursor-pointer shrink-0 ${
                                joined ? t.btnGhost + ' border' : t.btnAccent
                              }`}
                            >
                              {joined ? '참여중' : '참여하기'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </section>

            {/* =========================================================== */}
            {/* RIGHT COLUMN (PC 7열)                                        */}
            {/* =========================================================== */}
            <section className="lg:col-span-7 space-y-4 min-w-0">
              {/* [청년부 전용] 매거진 에디토리얼 설교 말씀 카드 */}
              {!isYouth && (
                <div className="flex md:grid md:grid-cols-2 gap-3 overflow-x-auto md:overflow-x-visible snap-x snap-mandatory no-scrollbar pb-0.5">
                  {youngQuotes.map((q, qIdx) => {
                    const isMedia = q.payload?.bgType && q.payload.bgType !== 'color' && q.payload?.bgUrl;
                    const th = getThemeById(q.payload?.themeId || 'ivory');
                    return (
                      <div key={q.id} className="relative w-[290px] md:w-full shrink-0 snap-start rounded-2xl border border-black/10 overflow-hidden shadow-sm">
                        {renderCardBackground(q.payload?.bgType || 'color', q.payload?.bgUrl || '', q.payload?.themeId || 'ivory', q.payload?.bgDim ?? 45)}
                        <div className="relative z-10 p-5 flex flex-col justify-between gap-4 min-h-[210px]" style={{ color: isMedia ? '#FFFFFF' : th.text }}>
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-mono font-black opacity-80">{q.payload?.num || String(qIdx + 1).padStart(2, '0')} · {q.payload?.scripture}</span>
                              <button type="button" onClick={() => openCreator('quote')} className="w-6 h-6 rounded-lg bg-black/15 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
                            </div>
                            <p className="text-[15px] font-bold leading-[1.68] break-keep" style={{ fontFamily: "'MaruBuri', 'Gowun Batang', serif" }}>
                              “{q.payload?.quote}”
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button type="button" onClick={async () => { await copyTextSafe(`"${q.payload?.quote}" (${q.payload?.scripture})`); notify('복사되었습니다.'); }} className="h-7 px-2.5 rounded-lg bg-black/15 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
                              <Copy className="w-3 h-3" /> 복사
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                try {
                                  const prev = loadJson(JUBO_DATA_KEY, {});
                                  saveJson(JUBO_DATA_KEY, { ...prev, sermonVerse: q.payload?.scripture || prev.sermonVerse, chantVerse: q.payload?.scripture || prev.chantVerse, verseRef: q.payload?.scripture || prev.verseRef, verseText: q.payload?.quote || prev.verseText });
                                  window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { source: 'lounge-to-jubo' } }));
                                  notify('주보에 반영되었습니다.');
                                } catch (_) {}
                              }}
                              className="h-7 px-2.5 rounded-lg bg-black/15 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3 h-3" /> 주보
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 필터 + 새 카드 버튼 */}
              <div className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${t.surface}`}>
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {(isYouth ? YOUTH_TAGS : YOUNG_TAGS).map((tg) => (
                    <button key={tg} type="button" onClick={() => setFeedTag(tg)} className={`h-7 px-3 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${feedTag === tg ? t.btnAccent : t.muted}`}>
                      {tg}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => openCreator('thread')} className={`h-7 px-3 rounded-full text-[11px] font-black whitespace-nowrap cursor-pointer shrink-0 ${t.btnGhost} border`}>
                  + 새 카드
                </button>
              </div>

              {/* 피드 카드 리스트 (사진·그림·영상·유튜브 배경 오버레이 지원) */}
              <div className="space-y-3.5">
                {deptThreads.map((th) => {
                  const isPrayed = Boolean(prayedIds[th.id]);
                  const replies = Array.isArray(th.payload?.replies) ? th.payload.replies : [];
                  const bgType = th.payload?.bgType || (th.payload?.image ? 'image' : 'color');
                  const bgUrl = th.payload?.bgUrl || th.payload?.image || '';
                  const bgDim = th.payload?.bgDim ?? 45;
                  const isMedia = bgType !== 'color' && Boolean(bgUrl);
                  const cardTheme = getThemeById(th.payload?.themeId || (isYouth ? 'aurora' : 'forest'));

                  return (
                    <article key={th.id} className={`rounded-2xl border overflow-hidden ${t.surface}`}>
                      <div className="px-4 py-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11.5px] font-black shrink-0 ${t.subtle}`}>
                            {String(th.author_name || '교').slice(0, 1)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[12.5px] font-black truncate">{th.author_name}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.subtle}`}>{th.payload?.tag}</span>
                            </div>
                            <span className={`text-[10.5px] ${t.muted}`}>{timeAgoLabel(th.created_at)}</span>
                          </div>
                        </div>
                        {(isOperator || th.author_name === currentMember?.name) && (
                          <button type="button" onClick={() => deleteItem(th.id)} className="text-zinc-400 hover:text-rose-500 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* 카드 본문 스테이지 (사진/그림/영상/유튜브 배경 + 텍스트 오버레이) */}
                      <div
                        onDoubleClick={() => handleTogglePray(th, true)}
                        className="relative min-h-[210px] px-6 py-8 flex flex-col justify-center gap-2 overflow-hidden cursor-pointer select-none"
                      >
                        {renderCardBackground(bgType, bgUrl, th.payload?.themeId || (isYouth ? 'aurora' : 'forest'), bgDim)}

                        <div className="relative z-10 space-y-2" style={{ color: isMedia ? '#FFFFFF' : cardTheme.text }}>
                          <p className="text-[16.5px] font-bold leading-[1.68] whitespace-pre-line break-keep drop-shadow-xs">
                            {th.payload?.content}
                          </p>
                          {th.payload?.verse && (
                            <span className="text-[11.5px] font-semibold block" style={{ color: isMedia ? 'rgba(255,255,255,0.82)' : cardTheme.sub }}>
                              — {th.payload.verse}
                            </span>
                          )}
                        </div>

                        {heartBurstId === th.id && (
                          <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                            <Heart className="w-20 h-20 text-white fill-white drop-shadow-2xl animate-ping" />
                          </div>
                        )}
                      </div>

                      <div className="px-4 py-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => handleTogglePray(th)} className={`h-8 px-3 rounded-full border text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${isPrayed ? 'border-rose-500/60 bg-rose-500/10 text-rose-500' : t.btnGhost}`}>
                            <Heart className={`w-3.5 h-3.5 ${isPrayed ? 'fill-current' : ''}`} />
                            <span>함께 기도 {th.payload?.prayers || 0}</span>
                          </button>
                          <button type="button" onClick={() => setOpenReplyId((id) => (id === th.id ? '' : th.id))} className={`h-8 px-3 rounded-full border text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${t.btnGhost}`}>
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>{replies.length}</span>
                          </button>
                        </div>
                        <button type="button" onClick={async () => { await copyTextSafe(`[해성교회 라운지] ${th.payload?.content}`); notify('복사되었습니다.'); }} className={`p-1.5 rounded-lg cursor-pointer ${t.muted}`}>
                          <Send className="w-4 h-4" />
                        </button>
                      </div>

                      {(replies.length > 0 || openReplyId === th.id) && (
                        <div className={`px-4 pb-3.5 pt-2 border-t space-y-2 ${t.divider}`}>
                          {replies.map((r) => (
                            <div key={r.id} className="text-[12px] flex items-baseline gap-1.5">
                              <span className="font-bold shrink-0">{r.author}</span>
                              <span className={`break-keep ${t.muted}`}>{r.text}</span>
                            </div>
                          ))}
                          {openReplyId === th.id && (
                            <div className="flex items-center gap-1.5 pt-1">
                              <input type="text" value={replyDrafts[th.id] || ''} onChange={(e) => setReplyDrafts((p) => ({ ...p, [th.id]: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && handleAddReply(th)} placeholder="응원의 한마디..." className={`${t.input} h-8 flex-1`} />
                              <button type="button" onClick={() => handleAddReply(th)} className={`h-8 px-3 rounded-xl text-[11px] font-black cursor-pointer ${t.btnAccent}`}>등록</button>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </main>
        </div>
      )}

      {/* ================================================================= */}
      {/* ★ 크리에이터 스튜디오 모달 (사진 · 그림 · 영상 · 유튜브 배경 자유 업로드) */}
      {/* ================================================================= */}
      {creatorOpen && (
        <div onClick={() => setCreatorOpen(false)} className="fixed inset-0 z-[275] bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-[780px] rounded-t-3xl sm:rounded-2xl border overflow-hidden shadow-2xl flex flex-col max-h-[92dvh] ${t.surface}`}>
            <div className={`px-4 py-3 border-b flex items-center justify-between ${t.divider}`}>
              <button type="button" onClick={() => setCreatorOpen(false)} className={`text-[13px] font-bold cursor-pointer ${t.muted}`}>취소</button>
              <span className="text-[14.5px] font-black">새 게시물 · 배경 스튜디오</span>
              <button type="button" onClick={handleCreatorPublish} className="text-[13.5px] font-black text-[#3B82F6] cursor-pointer">공유하기</button>
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
              {/* 좌측 실시간 배경 프리뷰 (사진/그림/영상/유튜브 + 텍스트 오버레이) */}
              <div className={`md:col-span-6 p-4 flex items-center justify-center border-b md:border-b-0 md:border-r ${t.divider} ${t.subtle}`}>
                <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden shadow-lg flex flex-col justify-between p-6">
                  {renderCardBackground(creatorBgType, creatorBgUrl, creatorThemeId, creatorBgDim)}

                  <div className="relative z-10 flex items-center justify-between text-[11px] font-bold opacity-85" style={{ color: creatorIsMedia ? '#FFFFFF' : creatorTheme.text }}>
                    <span>{creatorKind === 'story' ? '24H 스토리' : creatorKind === 'quote' ? '말씀 카드' : creatorTag}</span>
                    <span>{todayKey()}</span>
                  </div>

                  <p className="relative z-10 text-[17px] font-black leading-[1.6] whitespace-pre-line break-keep my-auto drop-shadow-xs" style={{ color: creatorIsMedia ? '#FFFFFF' : creatorTheme.text }}>
                    {creatorText || '사진·그림·영상을 배경으로 올리고 오늘의 은혜를 적어보세요.'}
                  </p>

                  <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold" style={{ color: creatorIsMedia ? 'rgba(255,255,255,0.85)' : creatorTheme.sub }}>
                    <span className="truncate">{creatorVerse || '해성교회 라운지'}</span>
                    <span>— {creatorAnon && creatorKind === 'thread' ? '익명' : currentMember?.name}</span>
                  </div>
                </div>
              </div>

              {/* 우측 컨트롤 패널 */}
              <div className="md:col-span-6 p-4 space-y-3">
                <div className={`grid grid-cols-2 p-1 rounded-xl ${t.subtle} text-[11.5px] font-bold`}>
                  <button type="button" onClick={() => setCreatorKind('thread')} className={`py-1.5 rounded-lg cursor-pointer ${creatorKind === 'thread' ? t.surface : t.muted}`}>피드 카드</button>
                  <button type="button" onClick={() => setCreatorKind(isYouth ? 'story' : 'quote')} className={`py-1.5 rounded-lg cursor-pointer ${creatorKind !== 'thread' ? t.surface : t.muted}`}>
                    {isYouth ? '24H 스토리' : '매거진 말씀카드'}
                  </button>
                </div>

                {/* 배경 소스 선택: 사진·그림 / 영상 파일 / 유튜브 / 컬러 */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <input
                      ref={creatorImgRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const dataUrl = await compressImageFile(f);
                          setCreatorBgType('image');
                          setCreatorBgUrl(dataUrl);
                        } catch (_) {}
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={creatorVidRef}
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const res = await readVideoFileSafe(f);
                        setCreatorBgType('video');
                        setCreatorBgUrl(res.url);
                        if (!res.persisted) notify('대용량 영상은 현재 세션에서 재생됩니다.');
                        e.target.value = '';
                      }}
                    />

                    <button type="button" onClick={() => creatorImgRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${creatorBgType === 'image' ? t.btnAccent + ' border-transparent' : t.btnGhost}`}>
                      <ImageIcon className="w-3.5 h-3.5" /> 사진·그림
                    </button>
                    <button type="button" onClick={() => creatorVidRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${creatorBgType === 'video' ? t.btnAccent + ' border-transparent' : t.btnGhost}`}>
                      <Video className="w-3.5 h-3.5" /> 영상 파일
                    </button>
                    <button type="button" onClick={() => setCreatorBgType('youtube')} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${creatorBgType === 'youtube' ? t.btnAccent + ' border-transparent' : t.btnGhost}`}>
                      <Play className="w-3.5 h-3.5" /> 유튜브
                    </button>
                    {creatorBgType !== 'color' && (
                      <button type="button" onClick={() => { setCreatorBgType('color'); setCreatorBgUrl(''); }} className="h-8 px-2 rounded-xl text-[11px] font-bold text-rose-500 cursor-pointer">
                        배경 해제
                      </button>
                    )}
                  </div>

                  {creatorBgType === 'youtube' && (
                    <div className="flex gap-1.5">
                      <input type="url" value={creatorYtInput} onChange={(e) => setCreatorYtInput(e.target.value)} placeholder="유튜브/쇼츠 링크 붙여넣기..." className={`${t.input} flex-1 h-8`} />
                      <button
                        type="button"
                        onClick={() => {
                          if (!parseYoutubeId(creatorYtInput)) return notify('올바른 유튜브 링크를 입력해 주세요.');
                          setCreatorBgUrl(creatorYtInput.trim());
                        }}
                        className={`h-8 px-3 rounded-xl text-[11px] font-bold cursor-pointer ${t.btnAccent}`}
                      >
                        적용
                      </button>
                    </div>
                  )}

                  {creatorIsMedia ? (
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className={`whitespace-nowrap font-bold ${t.muted}`}>배경 어둡기</span>
                      <input type="range" min={0} max={80} value={creatorBgDim} onChange={(e) => setCreatorBgDim(Number(e.target.value))} className="flex-1" />
                      <span className="font-mono w-7 text-right">{creatorBgDim}%</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      {CARD_THEMES.map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => setCreatorThemeId(th.id)}
                          style={{ backgroundColor: th.swatch }}
                          title={th.label}
                          className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                            creatorThemeId === th.id ? 'border-[#3B82F6] scale-110' : 'border-white/30'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {creatorKind === 'thread' && (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                      {(isYouth ? YOUTH_TAGS : YOUNG_TAGS)
                        .filter((x) => x !== '전체')
                        .map((tg) => (
                          <button key={tg} type="button" onClick={() => setCreatorTag(tg)} className={`h-6 px-2.5 rounded-full text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${creatorTag === tg ? t.btnAccent : `${t.btnGhost} border`}`}>
                            {tg}
                          </button>
                        ))}
                    </div>
                    <label className={`inline-flex items-center gap-1 text-[11px] font-bold shrink-0 cursor-pointer ${t.muted}`}>
                      <input type="checkbox" checked={creatorAnon} onChange={(e) => setCreatorAnon(e.target.checked)} className="rounded" />
                      <span>익명</span>
                    </label>
                  </div>
                )}

                <textarea rows={4} value={creatorText} onChange={(e) => setCreatorText(e.target.value)} placeholder="오늘의 묵상, 기도제목, 고민을 자유롭게 남겨보세요..." className={t.textarea} />
                <input type="text" value={creatorVerse} onChange={(e) => setCreatorVerse(e.target.value)} placeholder="성경 구절 또는 한 줄 부제 (선택)" className={t.input} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 오퍼레이터 권한 관리 모달 */}
      {isOperator && showPermModal && (
        <div onClick={() => setShowPermModal(false)} className="fixed inset-0 z-[270] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[500px] max-h-[86dvh] overflow-y-auto rounded-2xl border shadow-2xl p-4 sm:p-5 space-y-4 ${t.surface}`}>
            <div className={`flex items-center justify-between pb-2.5 border-b ${t.divider}`}>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-500" />
                <h3 className="text-[14.5px] font-black">교인 접속 권한 관리</h3>
              </div>
              <button type="button" onClick={() => setShowPermModal(false)} className={`p-1 cursor-pointer ${t.muted}`}><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleAddPreApprovedMember} className={`p-3 rounded-xl border space-y-2 ${t.subtle}`}>
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-black">직접 추가</span>
                <button type="button" onClick={handleImportFromChurchRoster} className={`h-6 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${t.btnGhost}`}>기존 명단 가져오기</button>
              </div>
              <div className="grid grid-cols-12 gap-1.5">
                <input type="text" value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} placeholder="성명" className={`${t.input} col-span-4`} />
                <input type="tel" maxLength={4} value={newMemberPhone4} onChange={(e) => setNewMemberPhone4(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="뒤4자리" className={`${t.input} col-span-3 font-mono text-center`} />
                <select value={newMemberScope} onChange={(e) => setNewMemberScope(e.target.value)} className={`h-9 px-2 rounded-xl border text-[11px] font-bold col-span-3 outline-none ${t.btnGhost}`}>
                  <option value="youth">학생부</option>
                  <option value="young">청년부</option>
                  <option value="all">전체 허용</option>
                  <option value="operator">오퍼레이터</option>
                </select>
                <button type="submit" className={`h-9 rounded-xl text-[11px] font-black col-span-2 cursor-pointer ${t.btnAccent}`}>추가</button>
              </div>
            </form>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-black">등록 목록 ({members.length}명)</span>
                <input type="text" value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} placeholder="이름 검색" className={`${t.input} w-36 h-7`} />
              </div>
              <div className={`divide-y rounded-xl border overflow-hidden ${t.divider}`}>
                {members
                  .filter((m) => !memberSearch.trim() || m.name.includes(memberSearch.trim()))
                  .map((m) => {
                    const currentVal = m.status !== 'approved' ? 'none' : m.role === 'operator' ? 'operator' : m.allowed_scope || 'young';
                    return (
                      <div key={m.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[12.5px] font-bold truncate">{m.name}</span>
                            <span className={`text-[11px] font-mono ${t.muted}`}>({m.phone_last4})</span>
                          </div>
                          <div className={`text-[10.5px] ${t.muted}`}>{scopeLabel(m.allowed_scope, m.role)}</div>
                        </div>
                        <select
                          value={currentVal}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v === 'none') handleUpdateMemberPermission(m, { role: 'member', allowed_scope: 'none', status: 'blocked' });
                            else if (v === 'operator') handleUpdateMemberPermission(m, { role: 'operator', allowed_scope: 'all', status: 'approved' });
                            else handleUpdateMemberPermission(m, { role: 'member', allowed_scope: v, status: 'approved' });
                          }}
                          className={`h-8 px-2 rounded-xl border text-[11px] font-bold outline-none ${t.btnGhost}`}
                        >
                          <option value="none">미승인</option>
                          <option value="youth">학생부</option>
                          <option value="young">청년부</option>
                          <option value="all">전체 허용</option>
                          <option value="operator">오퍼레이터</option>
                        </select>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 학생부 스토리 뷰어 (사진/그림/영상 배경 지원) */}
      {viewingStoryIdx >= 0 && youthStories[viewingStoryIdx] && (() => {
        const st = youthStories[viewingStoryIdx];
        const bgType = st.payload?.bgType || (st.payload?.image ? 'image' : 'color');
        const bgUrl = st.payload?.bgUrl || st.payload?.image || '';
        return (
          <div onClick={() => setViewingStoryIdx(-1)} className="fixed inset-0 z-[280] bg-black/90 flex items-center justify-center p-3">
            <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-[380px] aspect-[9/15] rounded-2xl overflow-hidden bg-zinc-900 text-white p-4 flex flex-col justify-between shadow-2xl select-none">
              {renderCardBackground(bgType, bgUrl, st.payload?.themeId || 'sunset', st.payload?.bgDim ?? 45)}
              <div className="relative z-20 space-y-2">
                <div className="flex gap-1">
                  {youthStories.map((s, i) => (
                    <div key={s.id} className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden">
                      <div className="h-full bg-white transition-all duration-100" style={{ width: i < viewingStoryIdx ? '100%' : i === viewingStoryIdx ? `${storyProgress}%` : '0%' }} />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-black">{st.author_name}</span>
                  <button type="button" onClick={() => setViewingStoryIdx(-1)} className="w-7 h-7 rounded-full bg-black/40 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="relative z-20 space-y-3 my-auto">
                <p className="text-[20px] font-black leading-snug break-keep">{st.payload?.caption}</p>
                {st.payload?.verse && <div className="px-3.5 py-2.5 rounded-xl bg-black/35 text-[12px] font-semibold">{st.payload.verse}</div>}
              </div>
              <div className="relative z-20 flex justify-center">
                <button
                  type="button"
                  onClick={async () => {
                    await upsertItem({ ...st, payload: { ...st.payload, reactions: { ...(st.payload?.reactions || {}), amen: (Number(st.payload?.reactions?.amen) || 0) + 1 } } });
                    notify('아멘 +1');
                  }}
                  className="h-9 px-5 rounded-full bg-white text-zinc-950 text-[12px] font-black cursor-pointer shadow-lg"
                >
                  아멘 {st.payload?.reactions?.amen || 0}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {toastMsg && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[290] px-3.5 py-2 rounded-full bg-zinc-900 text-white text-[11.5px] font-bold shadow-xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
