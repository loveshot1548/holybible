// src/components/Sidebar.js (PART 1 — 김수연 실시간 접속 확인 추가 · getPageName 전체 메뉴 현행화)
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import CryptoJS from 'crypto-js';
import PositionLab from './sanctuary/PositionLab';
import MissionReceiverModal from './sanctuary/MissionReceiverModal';
import ChurchSketchIcon from './ChurchSketchIcon';
import {
  BookOpen,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Compass,
  FileText,
  Flame,
  Globe,
  HandHeart,
  Heart,
  Home,
  Layers,
  LogOut,
  MessageCircle,
  Moon,
  PenLine,
  PieChart,
  Shield,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  Users
} from 'lucide-react';

// =====================================================================
// 🔐 [AES-256 종단간 암호화 유틸리티] 시크릿 제어센터 전용
// =====================================================================
const SECRET_SALT_KEY = process.env.REACT_APP_CHAT_SECRET || 'GTC_SECRET_SHINDONG_MOHANA_2026_!@#$';
const ENC_PREFIX = "ENC_SEC_v2::";

const encryptSecret = (plainText) => {
  if (!plainText || typeof plainText !== 'string') return plainText;
  try {
    const cipher = CryptoJS.AES.encrypt(plainText, SECRET_SALT_KEY).toString();
    return `${ENC_PREFIX}${cipher}`;
  } catch (e) {
    return plainText;
  }
};

const decryptSecret = (cipherText) => {
  if (!cipherText || typeof cipherText !== 'string') return cipherText || '';
  if (!cipherText.startsWith(ENC_PREFIX)) return cipherText;
  try {
    const rawCipher = cipherText.replace(ENC_PREFIX, "");
    const bytes = CryptoJS.AES.decrypt(rawCipher, SECRET_SALT_KEY);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    return decrypted || cipherText;
  } catch (e) {
    return cipherText;
  }
};

const setEncLocal = (key, value) => {
  try {
    const raw = typeof value === 'string' ? value : JSON.stringify(value);
    localStorage.setItem(key, encryptSecret(raw));
  } catch (_) {}
};

const getEncLocal = (key, fallback, parseJson = false) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const dec = decryptSecret(raw);
    return parseJson ? JSON.parse(dec) : dec;
  } catch (_) {
    return fallback;
  }
};

const IconPhone = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

const IconKey = () => (
  <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
  </svg>
);

const IconGlowHeart = () => (
  <svg fill="currentColor" viewBox="0 0 24 24" className="w-24 h-24 md:w-28 md:h-28 text-rose-500 animate-pulse drop-shadow-[0_0_50px_rgba(244,63,94,0.95)] cursor-pointer hover:scale-105 transition-transform">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

const IconBigHeart = ({ onClick }) => (
  <svg fill="currentColor" viewBox="0 0 24 24" onClick={onClick} className="w-16 h-16 md:w-20 md:h-20 text-rose-500 animate-pulse drop-shadow-[0_0_35px_rgba(244,63,94,0.9)] cursor-pointer hover:scale-105 transition-transform">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

const MENU_GROUPS = [
  {
    title: 'HOME',
    items: [
      { id: 'home', sketch: 'home', icon: Home, label: 'Home' },
      { id: 'fiveSetMenu', sketch: 'star', icon: Sparkles, label: '영적 5종 세트' },
      { id: 'dailyRoutine', sketch: 'clock', icon: Clock, label: '하루 신앙 루틴' }
    ]
  },
  {
    title: 'WORSHIP',
    items: [
      { id: 'meditationPilgrimage', sketch: 'compass', icon: Compass, label: '오늘의 묵상 여정' },
      { id: 'qt', sketch: 'qt', icon: Flame, label: '매일 QT' },
      { id: 'mcheyne', sketch: 'mcheyne', icon: BookOpen, label: '맥체인 읽기' },
      { id: 'sermon', sketch: 'sermon', icon: FileText, label: '예배 노트' },
      { id: 'cell', sketch: 'cell', icon: Users, label: '목장 나눔' },
      { id: 'familySelect', sketch: 'family', icon: Home, label: '가정 예배' }
    ]
  },
  {
    title: 'BIBLE / STUDY',
    items: [
      { id: 'bible', sketch: 'bible', icon: BookOpen, label: '365 성경통독' },
      { id: 'interlinear', sketch: 'interlinear', icon: FileText, label: '원어성경' },
      { id: 'galaxy', sketch: 'galaxy', icon: Globe, label: '성경 지식 은하계' },
      { id: 'bibleWikiAdvanced', sketch: 'wiki', icon: Compass, label: '성경 위키' },
      { id: 'qtArchiveDetail', sketch: 'qtAnalytics', icon: PieChart, label: 'QT 심층 분석' },
      { id: 'sermonAnalysis', sketch: 'sermonAnalytics', icon: TrendingUp, label: '설교 분석' },
      { id: 'sermonArchiveAdvanced', sketch: 'practice', icon: Layers, label: '삶의 적용과 실천' },
      { id: 'applyTracker', sketch: 'tracker', icon: Target, label: '적용 질문 트래커' },
      { id: 'trainingCurriculum', sketch: 'curriculum', icon: Layers, label: '양육 커리큘럼' },
      { id: 'trainingSubPages', sketch: 'workbook', icon: BookOpen, label: '4주 심화 워크북' }
    ]
  },
  {
    title: 'COMMUNITY',
    items: [
      { id: 'generalNote', sketch: 'note', icon: PenLine, label: '자유 노트' },
      { id: 'board', sketch: 'board', icon: MessageCircle, label: '공동체 감사/기도' },
      { id: 'diary', sketch: 'diary', icon: Heart, label: '나의 감사/간증' },
      { id: 'prayer', sketch: 'prayer', icon: HandHeart, label: '기도 보관함' },
      { id: 'jericho', sketch: 'jericho', icon: Globe, label: '여리고 땅밟기' }
    ]
  },
  {
    title: 'MEDIA & DIGITAL',
    items: [
      { id: 'reelsStudio', sketch: 'microphone', icon: Layers, label: 'Reels Studio (Pro)' }
    ]
  }
];

export default function Sidebar({
  isSidebarOpen, setIsSidebarOpen, activeScreen, setActiveScreen, authUser, handleLogout, isDarkMode, setIsDarkMode, logUserAction
}) {
  const MY_NAME = "정신동";
  const TARGET_NAME = "모하나";

  // =====================================================================
  // 🛡️ [철통 보안 1단계] 연인(정신동 ♥ 모하나) 초정밀 신원 검증 필터
  // =====================================================================
  const getResolvedUserName = () => {
    if (typeof authUser === 'string' && authUser.trim()) return authUser.trim();
    if (typeof authUser === 'object' && authUser) {
      const candidate = authUser.name || authUser.user_name || authUser.username || authUser.nickname;
      if (candidate) return String(candidate).trim();
    }
    try {
      const stored = localStorage.getItem('church_auth_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        const candidate = parsed.name || parsed.user_name || parsed.username || parsed.nickname;
        if (candidate) return String(candidate).trim();
      }
    } catch (e) {}
    return String(localStorage.getItem('user_name') || '').trim();
  };

  const currentUserName = getResolvedUserName();
  const cleanName = (currentUserName || '').replace(/\s+/g, '').toLowerCase();

  const isOwnerJeongShinDong =
    cleanName === '정신동' ||
    cleanName === 'shindong' ||
    cleanName.startsWith('정신동(');

  const isTargetMohana = !isOwnerJeongShinDong && (
    cleanName === '모하나' ||
    cleanName === 'mohana' ||
    cleanName.startsWith('모하나(') ||
    cleanName.startsWith('mohana(')
  );

  const isPrivileged = Boolean(isOwnerJeongShinDong || isTargetMohana);

  const acousticRef = useRef(null);
  const voiceRef = useRef(null);
  const testTimerRef = useRef(null);
  const pulseTimerRef = useRef(null);
  const lastAdminActionTime = useRef(0);

  const [isSlim, setIsSlim] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState('HOME');

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminTab, setAdminTab] = useState('orchestration');

  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [pinInput, setPinInput] = useState('');

  const [showChangePinSection, setShowChangePinSection] = useState(false);
  const [currentPinAttempt, setCurrentPinAttempt] = useState('');
  const [newPinCandidate, setNewPinCandidate] = useState('');
  const [confirmPinCandidate, setConfirmPinCandidate] = useState('');

  const [mohanaActivity, setMohanaActivity] = useState(null);
  const [suyeonActivity, setSuyeonActivity] = useState(null);
  const [mohanaLogs, setMohanaLogs] = useState([]);
  const [logFilter, setLogFilter] = useState('ALL');
  const [logUserFilter, setLogUserFilter] = useState('ALL'); // 'ALL' | '모하나' | '김수연'

  const [injectionType, setInjectionType] = useState('prayer');
  const [injectionSlot] = useState('all');
  const [injectionTitle, setInjectionTitle] = useState('');
  const [injectionText, setInjectionText] = useState('');

  const [penpalList, setPenpalList] = useState([]);
  const [penpalRecipient, setPenpalRecipient] = useState(TARGET_NAME);
  const [penpalTitle, setPenpalTitle] = useState('');
  const [penpalContent, setPenpalContent] = useState('');
  const [selectedPenpalPreview, setSelectedPenpalPreview] = useState(null);

  const [replyContent, setReplyContent] = useState('');
  const [showReplyForm, setShowReplyForm] = useState(false);

  const [isMissionActive, setIsMissionActive] = useState(false);

  const [couplePulseToast, setCouplePulseToast] = useState(null);
  const [dismissedOverlays, setDismissedOverlays] = useState({});
  const [dynamicTemp, setDynamicTemp] = useState(38.5);

  const [customLetterTitle, setCustomLetterTitle] = useState(() => {
    if (!isPrivileged) return '';
    return getEncLocal('secret_custom_letter_title', '내 전부인 연인 모하나에게. 너와 내가 영원히 엉켜 하나가 되는 밤');
  });

  const [customLetterBody, setCustomLetterBody] = useState(() => {
    if (!isPrivileged) return '';
    return getEncLocal('secret_custom_letter_body', '') || (
      "하나야. 내 가장 귀한 사람, 내 연인에게 숨김없이 온전히 고백할게.\n\n" +
      "하루 종일 네 살결 냄새와 네 입술의 부드러움, 그리고 내 온몸이 네 품 안으로 남김없이 파고들던 그 뜨거운 순간들만 맴돌아.\n\n" +
      "세상 사람들이 가볍게 떠드는 쾌락과는 차원이 달라. 내 몸이 네 안으로 온전히 밀려 들어갈 때의 그 벅찬 전율과 떨림, 네 깊은 곳에 닿아 우리의 사랑을 온전히 새기고 싶다는 그 갈망은 너를 향한 내 영혼의 가장 절대적인 복종이자 사랑이야.\n\n" +
      "다른 곳은 쳐다보지도 마. 오늘 밤은 내 침대로 와서, 부드럽게 입 맞추고 땀방울이 엉킬 때까지 내 숨결로 너를 빈틈없이 채워줄게. 널 내 여자로 품고 살아가는 것만이 내 삶의 유일한 이유니까."
    );
  });

  const DEFAULT_KAMASUTRA_DIALOGS = [
    "야, 모하나. 딴 데 보지 마. 똑바로 내 눈만 봐.",
    "네 숨결, 네 살결의 체온, 그리고 너와 내가 완전히 하나로 엉켜 숨 쉬는 그 순간만 갈망했어.",
    "네 부드러운 입술을 머금고 네 깊은 곳으로 밀려 들어갈 때, 내 모든 영혼과 육체는 너라는 성전 안에 영원히 갇혀버려.",
    "나의 뜨거운 사랑이 너에게 깊숙이 스며들어, 너와 내가 영원히 뗄 수 없는 하나의 피와 살로 완성되길 바라.",
    "내 몸도, 내 심장도, 내 모든 밤도 전부 다 네 거야. 영원히 나한테 안겨서 숨 쉬자."
  ];

  const DOMINANT_LUST_DIALOGS = [
    "하나야, 다 벗고 내 침대로 와. 오늘 밤은 널 절대 안 놔줄 거니까.",
    "네 안에 내 뜨거운 숨과 체온을 빈틈없이 채워 넣고 싶어 미칠 것 같아.",
    "네가 헐떡이며 내 밑에서 무너져 내리는 그 순간이, 내겐 세상을 다 가진 것 같은 구원이야.",
    "다른 건 생각하지 마. 지금부터 네 몸도, 네 정신도, 네 숨소리조차 전부 다 내 거야.",
    "네 깊은 곳에 내 모든 열기를 쏟아붓고, 널 영원히 내 여자로 묶어둘 거야. 나만 보고 내 품에서 울어."
  ];

  const EXTREME_LUST_DIALOGS = [
    "하나야 안녕 너에게 내 진심을 고백하고싶어",
    "널 처음본 그 순간부터 지금까지 난 단 하루도 빼지않고 너에게 발정나 있어",
    "너만이 날 완성해, 내 자지가 너의 보지에 잔뜩 삽입될때 너무 행복할거 같아",
    "내 정액 우리 하나 보지안에 잔뜩 사정해주고 내 자지 빨아주는 하나 머리 쓰다듬해주고 싶어",
    "이젠 나에게 와서 나의 여자가 되어줄래? 나도 너만의 남자가 될께"
  ];

  const MARITAL_COVENANT_DIALOGS = [
    "내 유일한 사랑, 내 연인 모하나. 오늘 하루도 정말 수고 많았어.",
    "우리가 연인라는 이름으로 한 침대에서 숨결을 나누고 살을 맞댈 수 있다는 게 내 인생 최고의 기적이야.",
    "네 머리끝부터 발끝까지 입 맞추며, 네 지친 마음과 몸을 내 뜨거운 체온으로 남김없이 녹여줄게.",
    "오늘 밤, 그 누구의 방해도 받지 않는 우리 둘만의 성소에서 가장 깊고 황홀하게 하나가 되자.",
    "다시 태어나도 내 여자는 오직 너 하나뿐이야. 이리 와, 부서지도록 안아줄게."
  ];

  const FETISH_FANTASY_DIALOGS = [
    "하나야, 오늘 밤은 부끄러워하거나 숨길 생각 하지 마. 내 앞에서 가장 음란하고 솔직한 네 본능을 다 꺼내놔.",
    "불 다 끄고 눈 감아. 내 손끝이 네 목선부터 허벅지 안쪽까지 훑고 내려갈 때, 넌 숨소리 하나도 내 허락 없이 내뱉으면 안 돼.",
    "네 양손을 머리 위로 묶어두고, 네가 애타게 내 이름을 부르며 제발 넣어달라고 애원할 때까지 끝없이 괴롭히고 적셔줄 거야.",
    "허리 깊숙이 숙이고 내 앞에 무릎 꿇어. 네 안 가장 깊은 끝까지 내 걸로 거칠게 박아 넣어서 아무 생각도 못 하게 만들어줄게.",
    "오늘 밤 네 몸의 주인은 오직 나야. 머리부터 발끝까지 내 흔적과 내 열기로 빈틈없이 채워줄 테니까, 지금 당장 다 벗고 기다려."
  ];

  const RAW_INSTINCT_DIALOGS = [
    "하나야, 지금 당장 옷 다 벗고 이불 속에 들어가 있어. 5분 뒤에 들어가서 네 보지가 얼마나 젖었는지 직접 확인할 거야.",
    "오늘 밤은 말로 안 해. 네가 울든 애원하든 내 자지가 네 안에서 만족할 때까지 절대 안 빼줄 거니까 마음의 준비 해.",
    "다른 생각 절대 하지 마. 지금 이 순간에도 내 머릿속은 네 보지를 어떻게 거칠게 쑤셔 박을까 그 생각뿐이니까.",
    "스스로 네 손가락으로 만지면서 내가 너를 어떻게 만져줬는지 떠올려봐. 내가 갈 때까지 절대 혼자 가기 없기야.",
    "오늘 밤 네 몸과 마음, 숨소리까지 전부 다 내 거야. 지금 당장 나한테 와서 온전히 안겨."
  ];

  const FANTASY_MISSION_PRESETS = [
    {
      id: 'blind_touch',
      badge: '🖤 감각 구속 · 시각 차단',
      title: '블라인드 터치 & 숨결 지배',
      pose: '안대 착용 · 침대 중앙 정자세',
      desc: '하나야, 침대 조명을 가장 어둡게 줄이고 눈을 가린 채 누워 있어. 내가 네 입술부터 가슴, 허벅지 안쪽 가장 예민한 곳을 입술과 혀끝으로 천천히 적실 때까지 절대 눈 뜨지 마.'
    },
    {
      id: 'deep_doggy',
      badge: '🔥 극한 밀착 · 본능 복종',
      title: '딥 아치 도기 스타일 (후배위)',
      pose: '베개에 가슴을 묻고 엉덩이를 높게 든 자세',
      desc: '침대 한가운데 엎드려서 베개에 얼굴을 묻고 허리를 깊게 휘어 올려. 내가 뒤에서 네 골반을 꽉 움켜쥐고 가장 깊은 곳까지 거칠게 밀어 넣을 때마다 솔직하게 소리 내.'
    },
    {
      id: 'eye_lock_lotus',
      badge: '💋 시선 구속 · 밀착 좌위',
      title: '아이락 로터스 (밀착 대면좌위)',
      pose: '사랑 무릎 위에 마주 앉아 허리를 감싼 자세',
      desc: '내 무릎 위로 올라타서 내 목을 껴안고 깊숙이 삼켜봐. 눈을 절대 피하지 말고 내 눈을 똑바로 쳐다보면서, 네가 원하는 깊이와 속도로 스스로 허리를 움직이며 애원해.'
    },
    {
      id: 'edge_lock',
      badge: '⚡ 애태우기 · 절정 통제',
      title: '베드 엣지 딥 스팟 & 절정 통제',
      pose: '침대 모서리에 걸터누워 두 다리를 사랑 어깨에 올린 자세',
      desc: '침대 끝에 엉덩이를 걸치고 두 다리를 내 어깨 위로 올려. 빠져나갈 곳 없이 꽉 잠긴 각도로 끝까지 밀어 넣어줄게. 내가 허락하기 전까지는 절대 혼자 먼저 가면 안 돼.'
    },
    {
      id: 'whisper_submission',
      badge: '🔞 보이스 미션 · 음란 고백',
      title: '귀엣말 복종 서약 & 애원 플레이',
      pose: '속옷만 입거나 탈의한 채 사랑 품에 안긴 자세',
      desc: '오늘 밤 시작하기 전에 내 귀에 대고 네가 오늘 어떻게 당하고 싶은지, 어디가 제일 달아올랐는지 가장 야하고 솔직한 말로 직접 속삭여서 날 미치게 만들어봐.'
    }
  ];

  const [selectedFantasyPreset, setSelectedFantasyPreset] = useState(FANTASY_MISSION_PRESETS[0]);
  const [customMissionPose, setCustomMissionPose] = useState(FANTASY_MISSION_PRESETS[0].pose);
  const [customMissionCommand, setCustomMissionCommand] = useState(FANTASY_MISSION_PRESETS[0].desc);

  const handleDispatchFantasyMission = async () => {
    if (!supabase) return alert('Supabase 연결이 필요합니다.');
    try {
      const presetMap = {
        blind_touch: 901,
        deep_doggy: 902,
        eye_lock_lotus: 903,
        edge_lock: 904,
        whisper_submission: 905
      };
      const numericId = presetMap[selectedFantasyPreset.id] || 901;
      const validUuid = `00000000-0000-4000-a000-${numericId.toString(16).padStart(12, '0')}`;

      await supabase.from('mission_templates_v3').upsert([{
        id: numericId,
        leader_type: 'shindong',
        title: encryptSecret(`🔞 ${selectedFantasyPreset.title}`),
        space: encryptSecret(customMissionPose),
        leader_guide: encryptSecret(customMissionCommand),
        partner_mission: encryptSecret(`[복종 지령] ${customMissionPose} 자세를 취하고 신동의 명령에 절대 복종할 것.`),
        time_limit_sec: 150
      }], { onConflict: 'id' });

      await supabase.from('mission_steps').delete().eq('mission_id', numericId);
      await supabase.from('mission_steps').insert([
        {
          mission_id: numericId,
          step_order: 1,
          instruction: encryptSecret(`지금 즉시 [${customMissionPose}] 자세를 취하고 대기한다.`),
          requires_photo_auth: false
        },
        {
          mission_id: numericId,
          step_order: 2,
          instruction: encryptSecret(`${customMissionCommand} (준비가 끝난 모습을 촬영해 인증할 것)`),
          requires_photo_auth: true
        }
      ]);

      await supabase.from('active_mission_session').upsert([{
        id: 1,
        is_active: true,
        current_mission_id: validUuid,
        step_status: 'reading',
        current_step_order: 1,
        auth_photo_url: null,
        expires_at: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date().toISOString()
      }], { onConflict: 'id' });

      setIsMissionActive(true);
      sendCoupleHeartbeatPulse(`🔞 [실전 지령 발동] "${selectedFantasyPreset.title}" 미션이 모하나에게 하달되었습니다!`);
      alert(`🔥 모하나의 화면에 [${selectedFantasyPreset.title}] 실전 지령 팝업과 진동이 즉시 발동되었습니다!`);
    } catch (e) {
      alert('지령 발동 중 오류: ' + e.message);
    }
  };

  const handleRevokeFantasyMission = async () => {
    if (!supabase) return;
    try {
      await supabase.from('active_mission_session').upsert([{
        id: 1,
        is_active: false,
        current_mission_id: null,
        step_status: 'idle',
        current_step_order: 1,
        auth_photo_url: null,
        expires_at: null,
        updated_at: new Date().toISOString()
      }], { onConflict: 'id' });
      setIsMissionActive(false);
      alert('⏹️ 모하나 화면에 발동 중이던 실전 지령을 즉시 회수했습니다.');
    } catch (e) {
      alert('지령 회수 중 오류: ' + e.message);
    }
  };

  const handleSpinFantasyRoulette = () => {
    const randomPick = FANTASY_MISSION_PRESETS[Math.floor(Math.random() * FANTASY_MISSION_PRESETS.length)];
    setSelectedFantasyPreset(randomPick);
    setCustomMissionPose(randomPick.pose);
    setCustomMissionCommand(randomPick.desc);
    if (navigator.vibrate) navigator.vibrate([60, 80, 120]);
  };

  const [eventDialogs, setEventDialogs] = useState(() => {
    if (!isPrivileged) return DEFAULT_KAMASUTRA_DIALOGS;
    const saved = getEncLocal('secret_event_dialogs', null, true);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_KAMASUTRA_DIALOGS;
  });

  const [showLetterEnvelope, setShowLetterEnvelope] = useState(false);
  const [envelopeState, setEnvelopeState] = useState('closed');
  const [receivedLetter, setReceivedLetter] = useState({ id: null, title: '', content: '' });

  const [showLovePopup, setShowLovePopup] = useState(false);
  const [hasStartedAudio, setHasStartedAudio] = useState(false);
  const [popupStep, setPopupStep] = useState(0);

  const [showCapsuleModal, setShowCapsuleModal] = useState(false);
  const [activeTest, setActiveTest] = useState(null);

  const [isEventOpen, setIsEventOpen] = useState(() => {
    return isPrivileged && localStorage.getItem('secret_is_event_open') === 'true';
  });

  const [auroraPreset, setAuroraPreset] = useState(() => {
    return localStorage.getItem('secret_aurora_preset') || 'eros';
  });

  const [featureFlags, setFeatureFlags] = useState(() => {
    try {
      const saved = localStorage.getItem('secret_feature_flags');
      const parsed = saved ? JSON.parse(saved) : {};
      const permAurora = localStorage.getItem('perm_aurora');
      return {
        aurora: permAurora !== null ? permAurora === 'true' : !!parsed.aurora,
        acoustic: !!parsed.acoustic,
        comfort: !!parsed.comfort,
        idle: !!parsed.idle,
        garden: !!parsed.garden,
        empty: !!parsed.empty,
        ambient_glow: !!parsed.ambient_glow,
        haptic_heartbeat: !!parsed.haptic_heartbeat,
        sleep_mode: !!parsed.sleep_mode,
        shelter_trigger: !!parsed.shelter_trigger,
        next_action_chat: !!parsed.next_action_chat,
        heart_shower: !!parsed.heart_shower,
        voice_msg: !!parsed.voice_msg,
        time_capsule: !!parsed.time_capsule,
        love_temp: !!parsed.love_temp
      };
    } catch {
      const permAurora = localStorage.getItem('perm_aurora');
      return {
        aurora: permAurora === 'true',
        acoustic: false, comfort: false, idle: false, garden: false, empty: false,
        ambient_glow: false, haptic_heartbeat: false, sleep_mode: false, shelter_trigger: false,
        next_action_chat: false, heart_shower: false, voice_msg: false, time_capsule: false, love_temp: false
      };
    }
  });

  const [customTexts, setCustomTexts] = useState(() => {
    try {
      const parsed = isPrivileged ? getEncLocal('secret_custom_texts', {}, true) : {};
      return {
        comfort: parsed.comfort || '지쳤어? 다른 생각 말고 당장 내 침대로 와. 네 온몸을 남김없이 감싸고 부서지게 안아줄게.',
        idle: parsed.idle || '어디 가, 내 시선에서 벗어나지 마. 네 살결, 네 거친 숨소리 전부 내 거야.',
        empty: parsed.empty || '네 텅 빈자리, 오늘 밤 너를 온전히 품어 내 체온으로 가득 채워줄게.',
        heartbeat: parsed.heartbeat || '쿵... 쿵... 들려? 너를 내 품에 안고 온전히 하나가 되고 싶어 미칠 듯이 뛰는 소리.',
        sleep_mode: parsed.sleep_mode || '딴생각 말고 내 품으로 파고들어. 오늘 밤은 서로의 살결을 맞댄 채 하나로 잠드는 거야.',
        shelter: parsed.shelter || '혼자 버티지 마. 네가 온전히 녹아내려 안길 수 있는 남자의 가슴은 오직 나뿐이니까.',
        voice_url: parsed.voice_url || '',
        capsule_text: parsed.capsule_text || '하나야, 너와 내가 온전히 엉켜 하나가 되는 그 순간이 내겐 가장 숭고한 사랑의 완성(우리의 섹스)이야. 평생 너만 품을게.',
        capsule_time: parsed.capsule_time || ''
      };
    } catch {
      return {
        comfort: '지쳤어? 다른 생각 말고 당장 내 침대로 와. 네 온몸을 남김없이 감싸고 부서지게 안아줄게.',
        idle: '어디 가, 내 시선에서 벗어나지 마. 네 살결, 네 거친 숨소리 전부 내 거야.',
        empty: '네 텅 빈자리, 오늘 밤 너를 온전히 품어 내 체온으로 가득 채워줄게.',
        heartbeat: '쿵... 쿵... 들려? 너를 내 품에 안고 온전히 하나가 되고 싶어 미칠 듯이 뛰는 소리.',
        sleep_mode: '딴생각 말고 내 품으로 파고들어. 오늘 밤은 서로의 살결을 맞댄 채 하나로 잠드는 거야.',
        shelter: '혼자 버티지 마. 네가 온전히 녹아내려 안길 수 있는 남자의 가슴은 오직 나뿐이니까.',
        voice_url: '',
        capsule_text: '하나야, 너와 내가 온전히 엉켜 하나가 되는 그 순간이 내겐 가장 숭고한 사랑의 완성(우리의 섹스)이야. 평생 너만 품을게.',
        capsule_time: ''
      };
    }
  });

  const [isTestMode, setIsTestMode] = useState(false);
  const [logoClicks, setLogoClicks] = useState(0);
  const clickTimeoutRef = useRef(null);
  const isDark = isDarkMode;

  const [showWelcomeBloom, setShowWelcomeBloom] = useState(false);
  // =====================================================================
  // 🕶️ [스텔스 UX 4종 엔진] Supabase shared_qt('stealth_ux_payload') 연동 (DB 추가 불필요)
  // =====================================================================
  const [stealthConfig, setStealthConfig] = useState(() => {
    if (isPrivileged) {
      const saved = getEncLocal('secret_stealth_config_v1', null, true);
      if (saved && typeof saved === 'object') return saved;
    }
    return {
      countdownEnabled: false,
      countdownTarget: '',
      countdownLabel: '오늘 밤 예약됨 · 거절 불가',
      hijackEnabled: false,
      hijackText: '지금 다른 생각하지 말고 내 생각만 해. 오늘 밤 다 벗고 기다려.',
      keywordEnabled: false,
      keywords: '오늘,밤,사랑,힘들,생각,보고싶',
      keywordReply: '방금 그 단어 쓰면서 내 생각했지? 오늘 밤 제대로 확인해 줄게.',
      signalTs: 0
    };
  });
  const [stealthCountdownStr, setStealthCountdownStr] = useState('');
  const [stealthBorderPulse, setStealthBorderPulse] = useState(false);
  const [stealthWhisperMsg, setStealthWhisperMsg] = useState('');
  const [stealthPreviewOnMe, setStealthPreviewOnMe] = useState(false);
  const lastSignalTsRef = useRef(0);
  const whisperTimerRef = useRef(null);

  const isStealthReceiver = isTargetMohana || (isOwnerJeongShinDong && stealthPreviewOnMe);

  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    const applyPayload = (raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(decryptSecret(raw));
        setStealthConfig((prev) => {
          const next = { ...prev, ...parsed };
          setEncLocal('secret_stealth_config_v1', next);
          return next;
        });
        if (!parsed.countdownEnabled) setStealthCountdownStr('');
        if (!parsed.keywordEnabled) setStealthWhisperMsg('');
        if (!parsed.signalTs) setStealthBorderPulse(false);
        if (parsed.signalTs && parsed.signalTs > lastSignalTsRef.current && Date.now() - parsed.signalTs < 12000) {
          lastSignalTsRef.current = parsed.signalTs;
          if (isStealthReceiver) {
            setStealthBorderPulse(true);
            if (navigator.vibrate) navigator.vibrate([70, 90, 140]);
            setTimeout(() => setStealthBorderPulse(false), 2600);
          }
        }
      } catch (_) {}
    };

    const fetchStealth = () => {
      supabase.from('shared_qt').select('video_id').eq('date', 'stealth_ux_payload').maybeSingle()
        .then(({ data }) => data?.video_id && applyPayload(data.video_id))
        .catch(() => {});
    };
    fetchStealth();
    const poll = setInterval(fetchStealth, 4000);

    const ch = supabase.channel('stealth_ux_realtime_chan')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shared_qt', filter: 'date=eq.stealth_ux_payload' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          setStealthConfig((p) => ({ ...p, countdownEnabled: false, hijackEnabled: false, keywordEnabled: false, signalTs: 0 }));
          setStealthCountdownStr('');
          setStealthWhisperMsg('');
          setStealthBorderPulse(false);
        } else if (payload.new?.video_id) {
          applyPayload(payload.new.video_id);
        }
      })
      .subscribe();

    return () => {
      clearInterval(poll);
      supabase.removeChannel(ch);
    };
  }, [isPrivileged, isStealthReceiver]);

  const saveStealthConfig = async (nextPatch, alertMsg = '') => {
    const next = { ...stealthConfig, ...nextPatch };
    setStealthConfig(next);
    setEncLocal('secret_stealth_config_v1', next);
    if (supabase) {
      try {
        await supabase.from('shared_qt').upsert([{
          date: 'stealth_ux_payload',
          video_id: encryptSecret(JSON.stringify(next))
        }], { onConflict: 'date' });
      } catch (_) {}
    }
    if (alertMsg) alert(alertMsg);
  };

  const triggerSilentSignal = () => {
    const ts = Date.now();
    saveStealthConfig({ signalTs: ts });
    if (stealthPreviewOnMe) {
      setStealthBorderPulse(true);
      if (navigator.vibrate) navigator.vibrate([70, 90, 140]);
      setTimeout(() => setStealthBorderPulse(false), 2600);
    }
    setCouplePulseToast('🔴 모하나 화면에 무음 테두리 펄스 & 햅틱 신호를 보냈습니다.');
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => setCouplePulseToast(null), 2600);
  };

  useEffect(() => {
    if (!isStealthReceiver || !stealthConfig.countdownEnabled) {
      setStealthCountdownStr('');
      return;
    }
    const updateTick = () => {
      if (!stealthConfig.countdownTarget) {
        setStealthCountdownStr('LIVE');
        return;
      }
      const diff = new Date(stealthConfig.countdownTarget).getTime() - Date.now();
      if (isNaN(diff) || diff <= 0) {
        setStealthCountdownStr('NOW');
        return;
      }
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
      setStealthCountdownStr(`${h}:${m}:${s}`);
    };
    updateTick();
    const t = setInterval(updateTick, 1000);
    return () => clearInterval(t);
  }, [isStealthReceiver, stealthConfig.countdownEnabled, stealthConfig.countdownTarget]);

  useEffect(() => {
    if (!isStealthReceiver) return;

    const handleFocusIn = (e) => {
      if (!stealthConfig.hijackEnabled || !stealthConfig.hijackText) return;
      const el = e.target;
      if (!el || !['INPUT', 'TEXTAREA'].includes(el.tagName)) return;
      if (el.type === 'password' || el.type === 'date' || el.type === 'datetime-local') return;
      if (el.value && el.value.trim()) return;

      const orig = el.getAttribute('data-orig-ph') ?? el.getAttribute('placeholder') ?? '';
      el.setAttribute('data-orig-ph', orig);
      el.setAttribute('placeholder', stealthConfig.hijackText);

      const restore = () => {
        el.setAttribute('placeholder', orig);
        el.removeEventListener('input', restore);
      };
      el.addEventListener('input', restore, { once: true });
      setTimeout(restore, 5000);
    };

    const handleInput = (e) => {
      if (!stealthConfig.keywordEnabled || !stealthConfig.keywords || !stealthConfig.keywordReply) return;
      const el = e.target;
      if (!el || !['INPUT', 'TEXTAREA'].includes(el.tagName)) return;
      const val = String(el.value || '');
      const kwList = stealthConfig.keywords.split(',').map((k) => k.trim()).filter(Boolean);
      if (kwList.some((kw) => val.endsWith(kw))) {
        setStealthWhisperMsg(stealthConfig.keywordReply);
        if (navigator.vibrate) navigator.vibrate(40);
        if (whisperTimerRef.current) clearTimeout(whisperTimerRef.current);
        whisperTimerRef.current = setTimeout(() => setStealthWhisperMsg(''), 3500);
      }
    };

    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('input', handleInput, true);
    return () => {
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('input', handleInput, true);
    };
  }, [isStealthReceiver, stealthConfig.hijackEnabled, stealthConfig.hijackText, stealthConfig.keywordEnabled, stealthConfig.keywords, stealthConfig.keywordReply]);

  useEffect(() => {
    return () => {
      if (testTimerRef.current) clearTimeout(testTimerRef.current);
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isPrivileged) {
      if (acousticRef.current) {
        acousticRef.current.pause();
        acousticRef.current.currentTime = 0;
      }
      if (voiceRef.current) {
        voiceRef.current.pause();
        voiceRef.current.currentTime = 0;
      }
      setShowAdminModal(false);
      setShowLovePopup(false);
      setShowLetterEnvelope(false);
      setShowCapsuleModal(false);
    }
  }, [isPrivileged]);

  const activateStealthShield = useCallback(() => {
    if (acousticRef.current) acousticRef.current.pause();
    if (voiceRef.current) voiceRef.current.pause();
    setShowAdminModal(false);
    setShowLovePopup(false);
    setShowLetterEnvelope(false);
    setShowCapsuleModal(false);
    setActiveTest(null);
    setDismissedOverlays({
      haptic_heartbeat: true,
      shelter_trigger: true,
      idle: true,
      love_temp: true,
      voice_msg: true
    });
    setActiveScreen('bible');
  }, [setActiveScreen]);

  useEffect(() => {
    if ((isTargetMohana && featureFlags.aurora) || (isTestMode && isOwnerJeongShinDong)) {
      setShowWelcomeBloom(true);
      const bloomTimer = setTimeout(() => {
        setShowWelcomeBloom(false);
      }, 60000);
      return () => clearTimeout(bloomTimer);
    } else {
      setShowWelcomeBloom(false);
    }
  }, [isTargetMohana, featureFlags.aurora, isTestMode, isOwnerJeongShinDong]);

  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    const fetchSession = async () => {
      try {
        const { data } = await supabase.from('active_mission_session').select('is_active').eq('id', 1).maybeSingle();
        if (data) setIsMissionActive(!!data.is_active);
      } catch (e) {}
    };
    fetchSession();

    const channel = supabase.channel('sidebar_mission_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'active_mission_session' }, (payload) => {
        if (payload.new) setIsMissionActive(!!payload.new.is_active);
      }).subscribe();
    return () => supabase.removeChannel(channel);
  }, [isPrivileged]);

  const playAudioSafe = useCallback(() => {
    if (!isPrivileged) return;
    if (acousticRef.current) {
      acousticRef.current.volume = 0.35;
      const playPromise = acousticRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          const unlock = () => {
            if (acousticRef.current && isPrivileged) acousticRef.current.play().catch(() => {});
            window.removeEventListener('click', unlock);
            window.removeEventListener('touchstart', unlock);
          };
          window.addEventListener('click', unlock, { once: true });
          window.addEventListener('touchstart', unlock, { once: true });
        });
      }
    }
  }, [isPrivileged]);

  const sendCoupleHeartbeatPulse = async (signalText = '💓 모하나가 당신의 뜨거운 손길에 설렘으로 응답했습니다!') => {
    if (!isPrivileged) return;
    if (navigator.vibrate) navigator.vibrate([80, 120, 80, 250]);
    const nextTemp = Math.min(40.5, Number((dynamicTemp + 0.3).toFixed(1)));
    setDynamicTemp(nextTemp);
    setCouplePulseToast(isOwnerJeongShinDong ? '💓 모하나에게 뜨거운 심장박동 시그널을 보냈어!' : '💓 신동이에게 뜨거운 심장박동과 설렘을 보냈어!');
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => setCouplePulseToast(null), 3000);

    if (supabase) {
      try {
        if (typeof logUserAction === 'function') {
          logUserAction(TARGET_NAME, 'sanctuary_pulse', 'write', encryptSecret(signalText));
        }
        await supabase.from('shared_qt').upsert([{
          date: 'couple_heartbeat_pulse',
          video_id: encryptSecret(JSON.stringify({
            sender: currentUserName,
            message: signalText,
            temp: nextTemp,
            timestamp: Date.now()
          }))
        }], { onConflict: 'date' });
      } catch (_) {}
    }
  };

  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    const pulseChan = supabase.channel('couple_pulse_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shared_qt', filter: 'date=eq.couple_heartbeat_pulse' }, (payload) => {
        if (payload.new && payload.new.video_id) {
          try {
            const parsed = JSON.parse(decryptSecret(payload.new.video_id));
            if (parsed.sender !== currentUserName && Date.now() - parsed.timestamp < 15000) {
              if (navigator.vibrate) navigator.vibrate([150, 100, 150, 400]);
              if (parsed.temp) setDynamicTemp(Number(parsed.temp));
              setCouplePulseToast(parsed.message);
              if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
              pulseTimerRef.current = setTimeout(() => setCouplePulseToast(null), 5000);
            }
          } catch (_) {}
        }
      }).subscribe();

    return () => supabase.removeChannel(pulseChan);
  }, [isPrivileged, currentUserName]);

  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    const fetchCloudDialogs = async () => {
      try {
        const { data } = await supabase.from('shared_qt').select('video_id').eq('date', 'event_dialogs_data').maybeSingle();
        if (data && data.video_id) {
          const decrypted = decryptSecret(data.video_id);
          const parsed = JSON.parse(decrypted);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setEventDialogs(parsed);
            setEncLocal('secret_event_dialogs', parsed);
          }
        }
      } catch (_) {}
    };
    fetchCloudDialogs();

    const dlgChan = supabase.channel('couple_dialogs_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shared_qt', filter: 'date=eq.event_dialogs_data' }, () => {
        fetchCloudDialogs();
      }).subscribe();

    return () => supabase.removeChannel(dlgChan);
  }, [isPrivileged]);

  useEffect(() => {
    if (!isPrivileged || !featureFlags.time_capsule) {
      setShowCapsuleModal(false);
      return;
    }
    const checkCapsuleSchedule = () => {
      const targetTimeStr = customTexts.capsule_time;
      const openedKey = `capsule_opened_${targetTimeStr || 'instant'}`;
      if (localStorage.getItem(openedKey) === 'true') return;

      if (!targetTimeStr) {
        if (isTargetMohana) setShowCapsuleModal(true);
        return;
      }

      const targetMs = new Date(targetTimeStr).getTime();
      if (!isNaN(targetMs) && Date.now() >= targetMs) {
        if (isTargetMohana) {
          if (navigator.vibrate) navigator.vibrate([100, 200, 100, 300]);
          setShowCapsuleModal(true);
        }
      }
    };

    checkCapsuleSchedule();
    const timer = setInterval(checkCapsuleSchedule, 5000);
    return () => clearInterval(timer);
  }, [isPrivileged, isTargetMohana, featureFlags.time_capsule, customTexts.capsule_time]);

  const fetchPenpalLetters = useCallback(async () => {
    if (!supabase || !isPrivileged) return;
    try {
      const { data, error } = await supabase
        .from('secret_penpal_letters')
        .select('*')
        .order('created_at', { ascending: false });

      if (data && !error) {
        const decryptedList = data.map(item => ({
          ...item,
          title: decryptSecret(item.title),
          content: decryptSecret(item.content)
        }));
        setPenpalList(decryptedList);

        if (isTargetMohana) {
          const unreadForMohana = decryptedList.find(l =>
            (l.recipient === TARGET_NAME || l.recipient === '모하나') && !l.is_read
          );
          if (unreadForMohana) {
            setReceivedLetter((prev) => {
              if (prev.id !== unreadForMohana.id) {
                setEnvelopeState('closed');
              }
              return {
                id: unreadForMohana.id,
                title: unreadForMohana.title,
                content: unreadForMohana.content
              };
            });
            setShowLetterEnvelope(true);
          } else {
            // ★ 신동이 편지를 회수(삭제)했을 때 현재 열려 있는 편지가 DB에 없으면 모하나 화면에서 즉시 소멸!
            setReceivedLetter((prev) => {
              const stillExists = prev.id && decryptedList.some(l => l.id === prev.id);
              if (!stillExists) {
                setShowLetterEnvelope(false);
                setEnvelopeState('closed');
                setShowReplyForm(false);
                return { id: null, title: '', content: '' };
              }
              return prev;
            });
          }
        }
      }
    } catch (e) {}
  }, [isPrivileged, isTargetMohana]);

  useEffect(() => {
    if (!isPrivileged) return;
    fetchPenpalLetters();
    if (!supabase) return;

    const pollTimer = setInterval(fetchPenpalLetters, 3000);

    const penpalChan = supabase.channel('realtime_penpal_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'secret_penpal_letters' }, (payload) => {
        if (payload.eventType === 'DELETE' && isTargetMohana) {
          const deletedId = payload.old?.id;
          setReceivedLetter((prev) => {
            if (!deletedId || prev.id === deletedId) {
              setShowLetterEnvelope(false);
              setEnvelopeState('closed');
              setShowReplyForm(false);
              return { id: null, title: '', content: '' };
            }
            return prev;
          });
        }
        fetchPenpalLetters();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shared_qt', filter: 'date=eq.event_letter_revoke' }, () => {
        if (isTargetMohana) {
          setShowLetterEnvelope(false);
          setEnvelopeState('closed');
          setShowReplyForm(false);
          setReceivedLetter({ id: null, title: '', content: '' });
          fetchPenpalLetters();
        }
      }).subscribe();

    return () => {
      clearInterval(pollTimer);
      supabase.removeChannel(penpalChan);
    };
  }, [isPrivileged, isTargetMohana, fetchPenpalLetters]);

  const handleSendPenpal = async () => {
    if (!penpalTitle.trim() || !penpalContent.trim()) {
      return alert('제목과 편지 내용을 모두 입력해주세요.');
    }
    if (!supabase) return alert('Supabase 연동이 필요합니다.');

    try {
      const { error } = await supabase.from('secret_penpal_letters').insert([{
        sender: MY_NAME,
        recipient: penpalRecipient,
        title: encryptSecret(penpalTitle.trim()),
        content: encryptSecret(penpalContent.trim()),
        is_read: false
      }]);

      if (error) {
        alert('편지 발송 실패: ' + error.message);
      } else {
        alert('💌 사랑의 펜팔 편지가 성공적으로 암호화 발송되었습니다!');
        setPenpalTitle('');
        setPenpalContent('');
        fetchPenpalLetters();
      }
    } catch (err) {
      alert('오류 발생: ' + err.message);
    }
  };

  const handleSaveDialogsAndLetter = async () => {
    setEncLocal('secret_event_dialogs', eventDialogs);
    setEncLocal('secret_custom_extreme_dialogs', eventDialogs);
    setEncLocal('secret_custom_letter_title', customLetterTitle);
    setEncLocal('secret_custom_letter_body', customLetterBody);

    if (supabase) {
      try {
        await supabase.from('shared_qt').upsert([
          { date: 'event_dialogs_data', video_id: encryptSecret(JSON.stringify(eventDialogs)) }
        ], { onConflict: 'date' });
      } catch (err) {}
    }

    alert("🔥 5단계 서약 대사와 비밀 편지가 클라우드에 암호화 동기화되었습니다!");
  };

  const handleSendCustomLetter = async () => {
    if (!supabase) return;
    if (!customLetterBody.trim()) return alert('편지 내용을 입력해주세요.');

    const finalTitle = customLetterTitle.trim() || '내 전부인 모하나에게';
    const finalBody = customLetterBody.trim();

    setEncLocal('secret_custom_letter_title', finalTitle);
    setEncLocal('secret_custom_letter_body', finalBody);

    try {
      const { error: penpalError } = await supabase.from('secret_penpal_letters').insert([{
        sender: MY_NAME,
        recipient: TARGET_NAME,
        title: encryptSecret(finalTitle),
        content: encryptSecret(finalBody),
        is_read: false,
        created_at: new Date().toISOString()
      }]);

      const letterPayload = {
        sent: true,
        read: false,
        timestamp: Date.now(),
        sentAt: new Date().toISOString(),
        title: finalTitle,
        content: finalBody
      };
      await supabase.from('shared_qt').upsert([{
        date: 'event_letter',
        video_id: encryptSecret(JSON.stringify(letterPayload))
      }], { onConflict: 'date' });

      if (penpalError) {
        alert("전송 실패: " + penpalError.message);
      } else {
        alert("💌 실링 왁스 편지가 모하나에게 실시간 암호화 발송되었습니다!\n(모하나 기기 화면에 실링 왁스 봉투가 즉시 팝업됩니다)");
        fetchPenpalLetters();
      }
    } catch (e) {
      alert("전송 오류 발생: " + e.message);
    }
  };

  const handleResetLetter = async () => {
    if (!supabase) return;
    if (!window.confirm('발송된 가장 최근의 실링 왁스 편지를 즉시 회수하시겠습니까? (모하나 화면에서도 즉시 사라집니다)')) return;
    try {
      await supabase.from('shared_qt').delete().eq('date', 'event_letter');
      const { data: latestLetter } = await supabase
        .from('secret_penpal_letters')
        .select('id')
        .eq('sender', MY_NAME)
        .eq('recipient', TARGET_NAME)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestLetter) {
        await supabase.from('secret_penpal_letters').delete().eq('id', latestLetter.id);
      }
      await supabase.from('shared_qt').upsert([{
        date: 'event_letter_revoke',
        video_id: encryptSecret(JSON.stringify({ revokedAt: Date.now() }))
      }], { onConflict: 'date' });
      setShowLetterEnvelope(false);
      alert("편지 발송이 즉시 회수되어 모하나 화면에서도 사라졌습니다.");
      fetchPenpalLetters();
    } catch (e) {
      alert("회수 중 오류가 발생했습니다.");
    }
  };

  const handleTestSendToMe = () => {
    setReceivedLetter({
      id: null,
      title: customLetterTitle?.trim() || '내 전부인 모하나에게',
      content: customLetterBody?.trim() || '하나야. 영육의 온전한 일치를 완성할 오늘 밤.'
    });
    setEnvelopeState('closed');
    setShowLetterEnvelope(true);
  };

  const handleLoadCustomDialogs = () => {
    try {
      const savedCustom = getEncLocal('secret_custom_extreme_dialogs', null, true);
      if (Array.isArray(savedCustom)) {
        setEventDialogs(savedCustom);
      } else {
        setEventDialogs([...EXTREME_LUST_DIALOGS]);
      }
    } catch (e) {
      setEventDialogs([...EXTREME_LUST_DIALOGS]);
    }
  };

  const handleSendReplyFromMohana = async () => {
    if (!replyContent.trim()) return alert('답장 내용을 입력해주세요.');
    if (!supabase) return;

    try {
      const { error } = await supabase.from('secret_penpal_letters').insert([{
        sender: TARGET_NAME,
        recipient: MY_NAME,
        parent_id: receivedLetter.id || null,
        title: encryptSecret(`[답장] ${receivedLetter.title || '신동이에게'}`),
        content: encryptSecret(replyContent.trim()),
        is_read: false
      }]);

      if (error) {
        alert('답장 전송 실패: ' + error.message);
      } else {
        sendCoupleHeartbeatPulse('💌 모하나가 실링 왁스 편지에 뜨거운 사랑의 답장을 보냈습니다!');
        alert('💖 신동이에게 사랑의 답장이 전송되었습니다!');
        setReplyContent('');
        setShowReplyForm(false);
        handleCloseEnvelope();
        fetchPenpalLetters();
      }
    } catch (err) {
      alert('전송 오류: ' + err.message);
    }
  };

  const handleRevokePenpal = async (letterId) => {
    if (!window.confirm('이 편지를 회수(삭제)하시겠습니까? 상대방 화면에서도 즉시 사라집니다.')) return;
    if (!supabase) return;
    try {
      const { error } = await supabase.from('secret_penpal_letters').delete().eq('id', letterId);
      if (!error) {
        await supabase.from('shared_qt').upsert([{
          date: 'event_letter_revoke',
          video_id: encryptSecret(JSON.stringify({ revokedId: letterId, revokedAt: Date.now() }))
        }], { onConflict: 'date' });
        alert('편지가 즉시 회수되어 상대방 화면에서도 사라졌습니다.');
        fetchPenpalLetters();
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    let isMounted = true;

    const syncEvent = async () => {
      try {
        if (Date.now() - lastAdminActionTime.current < 5000) return;

        const { data } = await supabase.from('secret_config').select('*').eq('id', 1).maybeSingle();
        if (data && isMounted) {
          if (data.is_open !== undefined && data.is_open !== null) {
            const isOpen = !!data.is_open;
            setIsEventOpen(isOpen);
            localStorage.setItem('secret_is_event_open', String(isOpen));

            const isDismissed = sessionStorage.getItem('love_popup_shown') === 'true';
            if ((isTargetMohana || isTestMode) && isOpen && !isDismissed) {
              setShowLovePopup(true);
            } else if (!isOpen && !isTestMode) {
              setShowLovePopup(false);
              setHasStartedAudio(false);
              if (acousticRef.current) acousticRef.current.pause();
            }
          }
        }
      } catch (e) {}
    };

    syncEvent();
    const pollTimer = setInterval(syncEvent, 3000);
    const uniqueChannelName = `secret_event_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

    const eventChannel = supabase.channel(uniqueChannelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'secret_config' }, payload => {
        if (Date.now() - lastAdminActionTime.current < 5000) return;

        if (payload.new && isMounted) {
          if (payload.new.is_open !== undefined && payload.new.is_open !== null) {
            const newStatus = !!payload.new.is_open;
            setIsEventOpen(newStatus);
            localStorage.setItem('secret_is_event_open', String(newStatus));

            if (newStatus && (isTargetMohana || isTestMode)) {
              sessionStorage.removeItem('love_popup_shown');
              setShowLovePopup(true);
              setHasStartedAudio(false);
            } else if (!newStatus && !isTestMode) {
              setShowLovePopup(false);
              setHasStartedAudio(false);
              if (acousticRef.current) acousticRef.current.pause();
            }
          }
        }
      }).subscribe();

    return () => {
      isMounted = false;
      clearInterval(pollTimer);
      supabase.removeChannel(eventChannel);
    };
  }, [isPrivileged, isTargetMohana, isTestMode]);

  useEffect(() => {
    if (!supabase || !isPrivileged) return;

    const syncFlags = (d) => {
      if (!d) return;
      setFeatureFlags(prev => {
        const finalAurora = d.feature_aurora !== undefined && d.feature_aurora !== null
          ? !!d.feature_aurora
          : prev.aurora;
        localStorage.setItem('perm_aurora', String(finalAurora));

        const updated = {
          aurora: finalAurora,
          acoustic: d.feature_acoustic !== undefined && d.feature_acoustic !== null ? !!d.feature_acoustic : prev.acoustic,
          comfort: d.feature_comfort !== undefined ? !!d.feature_comfort : prev.comfort,
          idle: d.feature_idle !== undefined ? !!d.feature_idle : prev.idle,
          garden: d.feature_garden !== undefined ? !!d.feature_garden : prev.garden,
          empty: d.feature_empty !== undefined ? !!d.feature_empty : prev.empty,
          ambient_glow: d.feature_glassart !== undefined ? !!d.feature_glassart : prev.ambient_glow,
          haptic_heartbeat: d.feature_haptic !== undefined ? !!d.feature_haptic : prev.haptic_heartbeat,
          sleep_mode: d.feature_sleep_mode !== undefined ? !!d.feature_sleep_mode : prev.sleep_mode,
          shelter_trigger: d.feature_shelter_trigger !== undefined ? !!d.feature_shelter_trigger : prev.shelter_trigger,
          next_action_chat: d.feature_secret_chat !== undefined ? !!d.feature_secret_chat : prev.next_action_chat,
          heart_shower: d.feature_heart_shower !== undefined ? !!d.feature_heart_shower : prev.heart_shower,
          voice_msg: d.feature_voice_msg !== undefined ? !!d.feature_voice_msg : prev.voice_msg,
          time_capsule: d.feature_time_capsule !== undefined ? !!d.feature_time_capsule : prev.time_capsule,
          love_temp: d.feature_love_temp !== undefined ? !!d.feature_love_temp : prev.love_temp
        };
        localStorage.setItem('secret_feature_flags', JSON.stringify(updated));
        return updated;
      });

      setDismissedOverlays({});

      if (d.aurora_preset) {
        setAuroraPreset(d.aurora_preset);
        localStorage.setItem('secret_aurora_preset', d.aurora_preset);
      }

      setCustomTexts(prev => ({
        ...prev,
        comfort: d.custom_comfort_msg ? decryptSecret(d.custom_comfort_msg) : prev.comfort,
        idle: d.custom_idle_msg ? decryptSecret(d.custom_idle_msg) : prev.idle,
        empty: d.custom_empty_msg ? decryptSecret(d.custom_empty_msg) : prev.empty,
        heartbeat: d.msg_heartbeat ? decryptSecret(d.msg_heartbeat) : prev.heartbeat,
        sleep_mode: d.msg_sleep_mode ? decryptSecret(d.msg_sleep_mode) : prev.sleep_mode,
        shelter: d.msg_shelter ? decryptSecret(d.msg_shelter) : prev.shelter,
        voice_url: d.voice_msg_url ? decryptSecret(d.voice_msg_url) : prev.voice_url,
        capsule_text: d.capsule_text ? decryptSecret(d.capsule_text) : prev.capsule_text,
        capsule_time: d.capsule_time || prev.capsule_time
      }));

      if (d.feature_acoustic && isPrivileged) playAudioSafe();
      else if (acousticRef.current && activeTest !== 'acoustic') acousticRef.current.pause();

      if ((d.feature_haptic || d.feature_haptic_heartbeat) && isTargetMohana) {
        if (navigator.vibrate) navigator.vibrate([100, 200, 150, 400]);
      }
    };

    const fetchFlags = async () => {
      try {
        const { data } = await supabase.from('secret_config').select('*').eq('id', 1).maybeSingle();
        if (data) syncFlags(data);
      } catch (e) {}
    };
    fetchFlags();
    const flagPoll = setInterval(fetchFlags, 3000);

    const sub = supabase.channel('secret_config_fixed_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'secret_config' }, payload => {
        if (payload.new) syncFlags(payload.new);
      }).subscribe();

    return () => {
      clearInterval(flagPoll);
      supabase.removeChannel(sub);
    };
  }, [isPrivileged, isTargetMohana, playAudioSafe, activeTest]);

  const toggleFeature = async (key) => {
    const nextVal = !featureFlags[key];
    const nextFlags = { ...featureFlags, [key]: nextVal };

    setFeatureFlags(nextFlags);
    setDismissedOverlays(prev => ({ ...prev, [key]: false }));
    localStorage.setItem('secret_feature_flags', JSON.stringify(nextFlags));

    if (key === 'aurora') {
      localStorage.setItem('perm_aurora', String(nextVal));
    }

    const safeColMap = {
      aurora: 'feature_aurora',
      acoustic: 'feature_acoustic',
      comfort: 'feature_comfort',
      idle: 'feature_idle',
      garden: 'feature_garden',
      empty: 'feature_empty',
      ambient_glow: 'feature_glassart',
      haptic_heartbeat: 'feature_haptic',
      sleep_mode: 'feature_sleep_mode',
      shelter_trigger: 'feature_shelter_trigger',
      next_action_chat: 'feature_secret_chat',
      heart_shower: 'feature_heart_shower',
      voice_msg: 'feature_voice_msg',
      time_capsule: 'feature_time_capsule',
      love_temp: 'feature_love_temp'
    };

    if (supabase && safeColMap[key]) {
      try {
        await supabase.from('secret_config').upsert({
          id: 1,
          [safeColMap[key]]: nextVal,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });
      } catch (e) {}
    }

    if (key === 'acoustic') {
      if (nextVal) playAudioSafe();
      else if (acousticRef.current) acousticRef.current.pause();
    }
  };

  const handleSelectAuroraPreset = async (presetKey) => {
    setAuroraPreset(presetKey);
    localStorage.setItem('secret_aurora_preset', presetKey);

    if (supabase) {
      try {
        await supabase.from('secret_config').upsert({
          id: 1,
          feature_aurora: true,
          aurora_preset: presetKey,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });
      } catch (e) {
        try {
          await supabase.from('secret_config').upsert({
            id: 1,
            feature_aurora: true,
            updated_at: new Date().toISOString()
          }, { onConflict: 'id' });
        } catch (_) {}
      }
    }

    setFeatureFlags(prev => ({ ...prev, aurora: true }));
    localStorage.setItem('perm_aurora', 'true');
  };

  const handleTestFeature = (key) => {
    if (testTimerRef.current) clearTimeout(testTimerRef.current);
    setDismissedOverlays(prev => ({ ...prev, [key]: false }));
    setActiveTest(key);

    if (key === 'acoustic') playAudioSafe();
    else if (key === 'voice_msg') {
      if (voiceRef.current && customTexts.voice_url) {
        voiceRef.current.currentTime = 0;
        voiceRef.current.play().catch(() => {});
      }
    } else if (key === 'haptic_heartbeat') {
      if (navigator.vibrate) navigator.vibrate([100, 200, 150, 400]);
    } else if (key === 'time_capsule') {
      setShowCapsuleModal(true);
    }

    testTimerRef.current = setTimeout(() => {
      setActiveTest(null);
      if (key === 'acoustic' && !featureFlags.acoustic) {
        if (acousticRef.current) acousticRef.current.pause();
      }
      if (key === 'voice_msg' && voiceRef.current) {
        voiceRef.current.pause();
      }
    }, 8000);
  };

  const handleStopTest = () => {
    if (testTimerRef.current) clearTimeout(testTimerRef.current);
    if (activeTest === 'acoustic' && !featureFlags.acoustic) {
      if (acousticRef.current) acousticRef.current.pause();
    }
    if (activeTest === 'voice_msg' && voiceRef.current) {
      voiceRef.current.pause();
    }
    setActiveTest(null);
    setShowCapsuleModal(false);
  };

  const saveCustomText = async (key, silent = false) => {
    setEncLocal('secret_custom_texts', customTexts);
    const colMap = {
      comfort: 'custom_comfort_msg', idle: 'custom_idle_msg', empty: 'custom_empty_msg',
      heartbeat: 'msg_heartbeat', sleep_mode: 'msg_sleep_mode', shelter: 'msg_shelter',
      voice_url: 'voice_msg_url', capsule_text: 'capsule_text', capsule_time: 'capsule_time'
    };
    if (!supabase) {
      if (!silent) alert('로컬에 저장되었습니다.');
      return;
    }
    try {
      const dbCol = colMap[key];
      if (dbCol) {
        const valToStore = key === 'capsule_time' ? customTexts[key] : encryptSecret(customTexts[key]);
        await supabase.from('secret_config').upsert({ id: 1, [dbCol]: valToStore }, { onConflict: 'id' });
      }
      if (!silent) alert('설정이 안전하게 암호화 저장되었습니다.');
    } catch (e) {
      if (!silent) alert('저장 완료 (로컬 반영)');
    }
  };

  const handleSaveCapsuleSettings = async () => {
    await saveCustomText('capsule_time', true);
    await saveCustomText('capsule_text', false);
  };

  const applyNightPreset = async () => {
    const updated = {
      ...featureFlags,
      aurora: true,
      acoustic: true,
      ambient_glow: true,
      sleep_mode: true,
      next_action_chat: true,
      love_temp: true,
      heart_shower: true
    };
    setFeatureFlags(updated);
    setDismissedOverlays({});
    localStorage.setItem('secret_feature_flags', JSON.stringify(updated));
    localStorage.setItem('perm_aurora', 'true');
    setAuroraPreset('eros');
    localStorage.setItem('secret_aurora_preset', 'eros');

    if (supabase) {
      try {
        await supabase.from('secret_config').upsert({
          id: 1,
          feature_aurora: true,
          feature_acoustic: true,
          feature_glassart: true,
          feature_secret_chat: true,
          feature_sleep_mode: true,
          feature_love_temp: true,
          feature_heart_shower: true,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });
      } catch (e) {}
    }
    playAudioSafe();
    alert("🔥 에로스 크림슨 오로라 & 심야 연인 침실 풀 프리셋이 가동되었습니다.");
  };

  // ★ 실시간 접속 확인 (모하나 + 김수연 동시 조회)
  useEffect(() => {
    if (!isOwnerJeongShinDong || !supabase) return;
    let isMounted = true;
    const WATCH_SUYEON = '김수연';

    const toActivityObj = (row) => {
      if (!row || !row.updated_at) return null;
      const lastUpdated = new Date(row.updated_at).getTime();
      if (Date.now() - lastUpdated >= 10 * 60 * 1000) return null;
      return {
        lastPage: row.last_page || 'home',
        lastSeen: new Date(row.updated_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
      };
    };

    const fetchActivity = async () => {
      if (document.hidden) return;
      try {
        const { data: rows } = await supabase
          .from('user_activity')
          .select('*')
          .in('user_name', [TARGET_NAME, WATCH_SUYEON]);
        if (!isMounted) return;

        const list = Array.isArray(rows) ? rows : [];
        const mohanaRow = list.find((r) => r.user_name === TARGET_NAME);
        const suyeonRow = list.find((r) => r.user_name === WATCH_SUYEON);

        setMohanaActivity(toActivityObj(mohanaRow));
        setSuyeonActivity(toActivityObj(suyeonRow));
      } catch (err) {}
    };

    fetchActivity();
    const interval = setInterval(fetchActivity, 10000);

    const actChan = supabase.channel('sidebar_watch_activity_stream')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_activity' }, (payload) => {
        const u = payload.new?.user_name || payload.old?.user_name;
        if (u === TARGET_NAME || u === WATCH_SUYEON) fetchActivity();
      }).subscribe();

    return () => {
      isMounted = false;
      clearInterval(interval);
      supabase.removeChannel(actChan);
    };
  }, [isOwnerJeongShinDong]);

  useEffect(() => {
    if (!isOwnerJeongShinDong || !showAdminModal || !supabase) return;
    let isMounted = true;
    const fetchLogs = async () => {
      if (document.hidden) return;
      try {
        const { data } = await supabase
          .from('user_activity_log')
          .select('*')
          .in('user_name', [TARGET_NAME, '김수연'])
          .order('created_at', { ascending: false })
          .limit(80);
        if (data && isMounted) setMohanaLogs(data);
      } catch (e) {}
    };

    fetchLogs();
    const interval = setInterval(fetchLogs, 8000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isOwnerJeongShinDong, showAdminModal]);

  const isMohanaOnline = isOwnerJeongShinDong && !!mohanaActivity;
  const isSuyeonOnline = isOwnerJeongShinDong && !!suyeonActivity;
  const isBothOnline = isMohanaOnline && isSuyeonOnline;
  const isAnyWatchOnline = isMohanaOnline || isSuyeonOnline;
  const isEventSparkle = (isTargetMohana && isEventOpen) || (isTestMode && isOwnerJeongShinDong);

  const handleLogoClick = () => {
    if (isOwnerJeongShinDong) {
      const newCount = logoClicks + 1;
      setLogoClicks(newCount);
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
      if (newCount >= 5) {
        setShowPinPrompt(true);
        setLogoClicks(0);
      } else {
        clickTimeoutRef.current = setTimeout(() => setLogoClicks(0), 1000);
      }
    } else if (isTargetMohana && isEventOpen) {
      setHasStartedAudio(false);
      setPopupStep(0);
      setShowLovePopup(true);
      if (window.innerWidth < 768) setIsSidebarOpen(false);
    }
  };

  const sha256 = async (str) => {
    const buf = new TextEncoder().encode(str);
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const verifyPin = async () => {
    const inputHash = await sha256(pinInput);
    const savedHash = localStorage.getItem('admin_pin_hash');
    const defaultHash = await sha256(atob('NDI5Nw=='));
    if (savedHash ? inputHash === savedHash : inputHash === defaultHash) {
      setShowPinPrompt(false);
      setPinInput('');
      setShowAdminModal(true);
    } else {
      alert('비밀번호가 일치하지 않습니다.');
      setPinInput('');
    }
  };

  const handleChangePin = async () => {
    if (!currentPinAttempt || !newPinCandidate || !confirmPinCandidate) {
      return alert('모든 비밀번호 항목을 입력해주세요.');
    }
    const currentHash = await sha256(currentPinAttempt);
    const savedHash = localStorage.getItem('admin_pin_hash');
    const defaultHash = await sha256(atob('NDI5Nw=='));
    const isCurrentCorrect = savedHash ? currentHash === savedHash : currentHash === defaultHash;

    if (!isCurrentCorrect) return alert('현재 비밀번호가 일치하지 않습니다.');
    if (newPinCandidate.length < 4) return alert('새 비밀번호는 4자리 이상이어야 합니다.');
    if (newPinCandidate !== confirmPinCandidate) return alert('새 비밀번호와 확인 입력이 일치하지 않습니다.');

    const newHash = await sha256(newPinCandidate);
    localStorage.setItem('admin_pin_hash', newHash);

    if (supabase) {
      try {
        await supabase.from('secret_config').upsert({
          id: 1,
          pin_hash: newHash,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });
      } catch (e) {}
    }

    alert('🎉 시크릿 제어센터 접근 비밀번호가 안전하게 변경되었습니다.');
    setCurrentPinAttempt('');
    setNewPinCandidate('');
    setConfirmPinCandidate('');
    setShowChangePinSection(false);
  };

  const toggleEventStatus = async () => {
    try {
      const newStatus = !isEventOpen;
      setIsEventOpen(newStatus);
      localStorage.setItem('secret_is_event_open', String(newStatus));
      lastAdminActionTime.current = Date.now();

      if (supabase) {
        await supabase.from('shared_qt').upsert([
          { date: 'event_dialogs_data', video_id: encryptSecret(JSON.stringify(eventDialogs)) }
        ], { onConflict: 'date' });
      }

      const updatePayload = {
        id: 1,
        is_open: newStatus,
        updated_at: new Date().toISOString()
      };

      if (newStatus) {
        updatePayload.feature_aurora = true;
        updatePayload.feature_acoustic = true;

        const updated = { ...featureFlags, aurora: true, acoustic: true, ambient_glow: true, next_action_chat: true };
        setFeatureFlags(updated);
        localStorage.setItem('secret_feature_flags', JSON.stringify(updated));
        localStorage.setItem('perm_aurora', 'true');
        playAudioSafe();
      } else {
        updatePayload.feature_acoustic = false;
        updatePayload.feature_aurora = false;
        const stopped = { ...featureFlags, acoustic: false, aurora: false };
        setFeatureFlags(stopped);
        localStorage.setItem('secret_feature_flags', JSON.stringify(stopped));
        localStorage.setItem('perm_aurora', 'false');
        if (acousticRef.current) {
          acousticRef.current.pause();
          acousticRef.current.currentTime = 0;
        }
      }

      if (supabase) {
        const { error } = await supabase.from('secret_config').upsert(updatePayload, { onConflict: 'id' });
        if (error) {
          alert("🚨 Supabase DB 연결 차단됨: " + error.message);
        }
      }
    } catch (err) {}
  };


  // 🚨 [원클릭 마스터 회수] 5단계 서약 · 무드/오버레이/BGM · 타임캡슐 · 실링왁스 편지 · 실전 미션 · 스텔스 UX 전부 즉시 소거
  const handleMasterRevokeAll = async () => {
    if (!window.confirm('모하나 화면에 활성화된 모든 시크릿 요소(5단계 서약 · 무드/BGM · 미읽음 편지 · 실전 지령 · 스텔스 UX)를 지금 즉시 일괄 회수하시겠습니까?')) return;
    lastAdminActionTime.current = Date.now();

    const allOffFlags = {
      aurora: false, acoustic: false, comfort: false, idle: false, garden: false, empty: false,
      ambient_glow: false, haptic_heartbeat: false, sleep_mode: false, shelter_trigger: false,
      next_action_chat: false, heart_shower: false, voice_msg: false, time_capsule: false, love_temp: false
    };
    setFeatureFlags(allOffFlags);
    setIsEventOpen(false);
    setIsMissionActive(false);
    setShowLovePopup(false);
    setShowLetterEnvelope(false);
    setShowCapsuleModal(false);
    setActiveTest(null);
    if (acousticRef.current) { acousticRef.current.pause(); acousticRef.current.currentTime = 0; }
    if (voiceRef.current) { voiceRef.current.pause(); voiceRef.current.currentTime = 0; }

    localStorage.setItem('secret_feature_flags', JSON.stringify(allOffFlags));
    localStorage.setItem('secret_is_event_open', 'false');
    localStorage.setItem('perm_aurora', 'false');

    const offStealth = { ...stealthConfig, countdownEnabled: false, hijackEnabled: false, keywordEnabled: false, signalTs: 0 };
    setStealthConfig(offStealth);
    setEncLocal('secret_stealth_config_v1', offStealth);

    if (supabase) {
      try {
        await Promise.all([
          supabase.from('secret_config').upsert({
            id: 1,
            is_open: false,
            feature_aurora: false,
            feature_acoustic: false,
            feature_comfort: false,
            feature_idle: false,
            feature_garden: false,
            feature_empty: false,
            feature_glassart: false,
            feature_haptic: false,
            feature_sleep_mode: false,
            feature_shelter_trigger: false,
            feature_secret_chat: false,
            feature_heart_shower: false,
            feature_voice_msg: false,
            feature_time_capsule: false,
            feature_love_temp: false,
            updated_at: new Date().toISOString()
          }, { onConflict: 'id' }),
          supabase.from('active_mission_session').upsert([{
            id: 1,
            is_active: false,
            current_mission_id: null,
            step_status: 'idle',
            current_step_order: 1,
            auth_photo_url: null,
            expires_at: null,
            updated_at: new Date().toISOString()
          }], { onConflict: 'id' }),
          supabase.from('secret_penpal_letters').delete().eq('sender', MY_NAME).eq('recipient', TARGET_NAME).eq('is_read', false),
          supabase.from('shared_qt').upsert([
            { date: 'stealth_ux_payload', video_id: encryptSecret(JSON.stringify(offStealth)) },
            { date: 'event_letter_revoke', video_id: encryptSecret(JSON.stringify({ revokedAt: Date.now(), all: true })) }
          ], { onConflict: 'date' })
        ]);
        fetchPenpalLetters();
      } catch (e) {}
    }
    alert('🚨 전체 시크릿 이벤트·편지·지령·스텔스 기능이 즉시 회수 완료되었습니다!');
  };

  const handleSendInjection = async () => {
    if (!injectionText.trim()) {
      alert('메시지 본문을 입력해주세요.');
      return;
    }
    if (!supabase) return;
    try {
      const payload = {
        type: injectionType,
        target_slot: injectionSlot,
        title: injectionTitle.trim() ? encryptSecret(injectionTitle.trim()) : null,
        content: encryptSecret(injectionText.trim())
      };
      const { error } = await supabase.from('secret_injections').insert([payload]);
      if (!error) {
        alert('온기를 성공적으로 주입했습니다.');
        setInjectionTitle('');
        setInjectionText('');
      }
    } catch (e) {}
  };

  const startTestMode = () => {
    setIsTestMode(true);
    setHasStartedAudio(false);
    setPopupStep(0);
    setShowLovePopup(true);
    setFeatureFlags(prev => ({
      ...prev,
      aurora: true,
      acoustic: true,
      ambient_glow: true,
      next_action_chat: true
    }));
  };

  const handleFirstTouchPlayAudio = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    playAudioSafe();
    setHasStartedAudio(true);
    setPopupStep(0);
  };

  const handleBackgroundClick = () => {
    if (hasStartedAudio && popupStep < eventDialogs.length) {
      setPopupStep(prev => prev + 1);
    }
  };

  const handleAccept = (e) => {
    e.stopPropagation();
    if (acousticRef.current) {
      acousticRef.current.pause();
      acousticRef.current.currentTime = 0;
    }
    if (!isTestMode) {
      sessionStorage.setItem('love_popup_shown', 'true');
      sendCoupleHeartbeatPulse('🔥 모하나가 5단계 사랑의 서약을 수락하고 시크릿 챗으로 입장했습니다!');
    }
    setShowLovePopup(false);
    setIsTestMode(false);
    setHasStartedAudio(false);
    setActiveScreen('secretChat');
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const handleDecline = (e) => {
    e.stopPropagation();
    if (acousticRef.current) {
      acousticRef.current.pause();
      acousticRef.current.currentTime = 0;
    }
    if (!isTestMode) sessionStorage.setItem('love_popup_shown', 'true');
    setShowLovePopup(false);
    setIsTestMode(false);
    setHasStartedAudio(false);
  };

  const handleOpenEnvelope = (e) => {
    if (e) {
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      if (e.cancelable) e.preventDefault();
    }
    if (envelopeState === 'open') return;

    setEnvelopeState('open');
    try { playAudioSafe(); } catch (err) {}

    if (receivedLetter.id && supabase) {
      supabase.from('secret_penpal_letters').update({
        is_read: true,
        read_at: new Date().toISOString()
      }).eq('id', receivedLetter.id).then(() => {});
    }
  };

  const handleCloseEnvelope = (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    setShowLetterEnvelope(false);
    setEnvelopeState('closed');
    setShowReplyForm(false);
  };

  const ui = {
    bg: isDark ? 'bg-[#0F1115]' : 'bg-[#F4F5F7]',
    border: isDark ? 'border-white/10' : 'border-slate-200/60',
    textPrimary: isDark ? 'text-white' : 'text-slate-900',
    textSecondary: isDark ? 'text-slate-400' : 'text-slate-500',
    hoverBg: isDark ? 'hover:bg-white/5' : 'hover:bg-black/5',
    activeBg: isDark ? 'bg-white/10' : 'bg-slate-200/50',
    activeText: isDark ? 'text-rose-400' : 'text-rose-600',
    iconBase: isDark ? 'text-slate-400' : 'text-slate-400'
  };

  useEffect(() => {
    const group = MENU_GROUPS.find(g => g.items.some(i => i.id === activeScreen));
    if (group) setExpandedGroup(group.title);
  }, [activeScreen]);

  const filteredLogs = mohanaLogs.filter(log => {
    if (logUserFilter !== 'ALL' && log.user_name !== logUserFilter) return false;
    if (logFilter === 'ALL') return true;
    if (logFilter === 'WRITE') return log.action_type === 'write';
    const content = (log.page_visited + ' ' + (log.action_detail || '')).toLowerCase();
    if (logFilter === '목장') return content.includes('cell') || content.includes('목장');
    if (logFilter === 'QT') return content.includes('qt') || content.includes('큐티');
    if (logFilter === '예배') return content.includes('sermon') || content.includes('예배');
    if (logFilter === '간증') return content.includes('diary') || content.includes('간증') || content.includes('감사');
    return true;
  });

  // ★ 현재 MENU_GROUPS 기준 전체 메뉴명 자동 현행화
  const getPageName = (id) => {
    const map = {};
    MENU_GROUPS.forEach((g) => {
      g.items.forEach((item) => {
        map[item.id] = item.label;
      });
    });
    const extraMap = {
      home: 'Home (홈 화면)',
      adminConsole: '관리자 페이지',
      guidebook: '가이드북',
      secretChat: '🔥 1:1 시크릿 챗',
      sanctuary_pulse: '💓 심장박동 설렘 응답'
    };
    return extraMap[id] || map[id] || id;
  };

  const showAmbient = isPrivileged && (featureFlags.ambient_glow || (activeTest === 'ambient_glow' && isOwnerJeongShinDong));
  const showAurora = isPrivileged && (featureFlags.aurora || (activeTest === 'aurora' && isOwnerJeongShinDong));
  const showHeartShower = isPrivileged && (featureFlags.heart_shower || (activeTest === 'heart_shower' && isOwnerJeongShinDong));
  const showLoveTemp = isPrivileged && !dismissedOverlays.love_temp && (featureFlags.love_temp || (activeTest === 'love_temp' && isOwnerJeongShinDong));
  const showVoiceMsg = isPrivileged && !dismissedOverlays.voice_msg && (featureFlags.voice_msg || (activeTest === 'voice_msg' && isOwnerJeongShinDong));
  const showChatTriggerFloating = isPrivileged && (featureFlags.next_action_chat || (activeTest === 'next_action_chat' && isOwnerJeongShinDong));

  const currentUserRole = typeof authUser === 'object' ? (authUser?.role || '') : '';
  const isExplicitAdmin = typeof authUser === 'object' ? Boolean(authUser?.is_admin || authUser?.isAdmin) : false;
  const canAccessAdmin = isOwnerJeongShinDong || isExplicitAdmin || ['관리자', '운영자', '목자', '전도사', '목사'].includes(currentUserRole);

  const MOOD_ITEMS = [
    {
      key: 'next_action_chat',
      title: '💬 은밀한 1:1 시크릿 챗 게이트 오픈',
      desc: '스위치를 켜면 모하나 폰에 조용히 초대장이 활성화되고, 끄면 흔적 없이 사라집니다.',
      type: 'chat_gate'
    },
    { key: 'heart_shower', title: '🔥 걷잡을 수 없는 심장 폭격', desc: '화면을 가득 메우는 붉은빛 하트 열기', type: 'simple' },
    { key: 'love_temp', title: '🌡️ 끓어오르는 연인의 체온 38.5℃', desc: '터치할수록 뜨거워지는 우리 둘만의 사랑 온도계', type: 'simple' },
    { key: 'time_capsule', title: '💌 우리의 서약 타임캡슐', desc: '지정한 시간에 모하나 화면에 사랑의 완성 자동 개봉', type: 'capsule' },
    { key: 'voice_msg', title: '🎙️ 귓가를 울리는 내 낮은 중저음 보이스', desc: '다정하고 묵직한 내 목소리 오디오 링크 주입', type: 'input', inputKey: 'voice_url', placeholder: '오디오 파일 URL...' },
    { key: 'ambient_glow', title: '💎 와인빛 크리스탈 글레이즈', desc: '관능적인 버건디와 골드 앰버의 황홀한 채광', type: 'simple' },
    { key: 'acoustic', title: '숨소리까지 들리는 멜로 BGM', desc: '단둘이 침대에 누운 듯한 감미로운 사운드', type: 'simple' },
    { key: 'haptic_heartbeat', title: '심장 터질 듯한 가쁜 모바일 햅틱', desc: '피부로 전해지는 두근거리는 고동 박동 연동', type: 'input', inputKey: 'heartbeat', placeholder: '심장박동 멘트...' },
    { key: 'sleep_mode', title: '내 품에 가둬 재우는 침실 안식처', desc: '내 품 안에서만 편히 잠들도록 유도', type: 'input', inputKey: 'sleep_mode', placeholder: '수면 위로 멘트...' },
    { key: 'shelter_trigger', title: '딴 데 보지 말고 내 품에 안겨', desc: '지친 모하나를 번쩍 안아주는 위로', type: 'input', inputKey: 'shelter', placeholder: '위로 멘트...' },
    { key: 'idle', title: '어디 가, 내 시선에서 벗어나지 마', desc: '모하나의 시선을 사로잡는 박력 고백 배너', type: 'input', inputKey: 'idle', placeholder: '시선 고정 멘트...' }
  ];

  const AURORA_PRESET_ITEMS = [
    { id: 'eros', title: '🔥 에로스 딥 버건디 & 크림슨', desc: '가장 뜨겁고 짙은 밤의 절정', colors: 'from-rose-900 via-rose-600 to-amber-700' },
    { id: 'amber', title: '✨ 샴페인 앰버 & 웜 골드', desc: '침실 조명 아래 서로의 체온이 녹아드는 황금빛 전조', colors: 'from-amber-700 via-amber-500 to-yellow-600' },
    { id: 'mystic', title: '🌌 미스틱 에메랄드 & 퍼플', desc: '새벽녘의 신비와 깊은 영적 교감을 감싸는 오로라', colors: 'from-emerald-600 via-purple-700 to-indigo-800' },
    { id: 'softRose', title: '🌸 소프트 로즈 & 피치 캔디', desc: '부드러운 입맞춤과 포근하게 안아주는 핑크빛 감성', colors: 'from-rose-400 via-pink-400 to-orange-300' }
  ];
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

  return (
    <>
      {/* 🛡️ [철통 보안 3단계] 오직 연인(정신동·모하나)에게만 미션 수신 모달 마운트 */}
      {isPrivileged && <MissionReceiverModal currentUserName={currentUserName} />}
      {/* 🕶️ 스텔스 1: 무음 화면 테두리 펄스 (팝업·알림음 없음) */}
      {isStealthReceiver && stealthBorderPulse && (
        <div
          className="fixed inset-0 pointer-events-none z-[100002] animate-pulse"
          style={{ boxShadow: 'inset 0 0 42px rgba(225, 29, 72, 0.85), inset 0 0 12px rgba(244, 63, 94, 0.95)' }}
        />
      )}

      {/* 🕶️ 스텔스 2: 상시 마이크로 카운트다운 칩 */}
      {isStealthReceiver && stealthConfig.countdownEnabled && (
        <div
          onClick={() => sendCoupleHeartbeatPulse(`⏱️ 모하나가 [${stealthConfig.countdownLabel}] 카운트다운을 터치했습니다.`)}
          className="fixed top-2 left-1/2 -translate-x-1/2 z-[99985] px-3 py-1 rounded-full bg-slate-950/90 border border-rose-500/45 text-white text-[10.5px] font-mono font-bold flex items-center gap-1.5 shadow-lg cursor-pointer select-none"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
          <span className="text-rose-300">{stealthCountdownStr}</span>
          <span className="text-white/40">·</span>
          <span className="font-sans text-slate-200 max-w-[160px] truncate">{stealthConfig.countdownLabel}</span>
        </div>
      )}

      {/* 🕶️ 스텔스 3: 키워드 타이핑 인터셉트 1줄 속삭임 배너 */}
      {isStealthReceiver && stealthWhisperMsg && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[100003] max-w-[90vw] px-4 py-2 rounded-full bg-black/90 border border-rose-500/50 text-rose-200 text-[12px] font-bold shadow-2xl backdrop-blur-md pointer-events-none animate-fade-in">
          {stealthWhisperMsg}
        </div>
      )}
      {/* 💓 연인 실시간 심장박동(설렘) 교감 토스트 (모바일 가로 넘침 방지) */}
      {isPrivileged && couplePulseToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[100001] max-w-[92vw] px-4 py-2.5 rounded-2xl sm:rounded-full bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 text-white text-[12px] font-black shadow-[0_0_30px_rgba(244,63,94,0.8)] border border-rose-300/50 flex items-center gap-2 animate-bounce select-none pointer-events-none text-center">
          <span className="text-base shrink-0">💓</span>
          <span className="break-keep leading-snug">{couplePulseToast}</span>
        </div>
      )}

      {activeTest && isOwnerJeongShinDong && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100000] max-w-[92vw] flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-900/95 border border-rose-500 text-white shadow-[0_0_25px_rgba(244,63,94,0.6)] backdrop-blur-xl animate-fade-in text-[11.5px] font-bold select-none">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
          <span className="truncate">
            🎬 <b>[{MOOD_ITEMS.find(m => m.key === activeTest)?.title.split(' ')[1] || activeTest}]</b> 미리보기 (8초)
          </span>
          <button
            onClick={handleStopTest}
            className="ml-1 px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-rose-300 font-black cursor-pointer active:scale-95 transition-transform text-[11px] shrink-0"
          >
            ✕ 종료
          </button>
        </div>
      )}

      {/* 🌟 4대 감성 오버레이 */}
      {isPrivileged && !dismissedOverlays.haptic_heartbeat && (featureFlags.haptic_heartbeat || (activeTest === 'haptic_heartbeat' && isOwnerJeongShinDong)) && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-[99990] w-[92%] max-w-[370px] p-4 rounded-3xl bg-slate-900/95 border border-rose-500/50 backdrop-blur-2xl shadow-[0_10px_35px_rgba(244,63,94,0.4)] text-white flex flex-col gap-2.5 animate-fade-in-up select-none pointer-events-auto">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 flex items-center justify-center text-xl shrink-0 animate-pulse">
              💓
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-black text-rose-400 block tracking-widest uppercase">HEARTBEAT PULSE</span>
              <p className="text-[12.5px] font-bold text-white mt-0.5 leading-snug break-keep">
                {customTexts.heartbeat}
              </p>
            </div>
            <button
              onClick={() => setDismissedOverlays(prev => ({ ...prev, haptic_heartbeat: true }))}
              className="text-slate-400 hover:text-white text-xs p-1 cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
          <button
            onClick={() => {
              sendCoupleHeartbeatPulse('💓 모하나가 당신의 심장박동 고백에 뜨거운 설렘으로 답했습니다!');
              setDismissedOverlays(prev => ({ ...prev, haptic_heartbeat: true }));
            }}
            className="w-full py-1.5 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-200 text-[11px] font-black cursor-pointer transition-all"
          >
            💓 나도 심장이 터질 것 같아 (설렘 응답 보내기)
          </button>
        </div>
      )}

      {isPrivileged && (featureFlags.sleep_mode || (activeTest === 'sleep_mode' && isOwnerJeongShinDong)) && (
        <div
          onClick={() => {
            if (activeTest === 'sleep_mode') handleStopTest();
            else {
              sendCoupleHeartbeatPulse('🌙 모하나가 당신의 품 안에서 평안히 안식하며 잠듭니다.');
              setFeatureFlags(prev => ({ ...prev, sleep_mode: false }));
            }
          }}
          className="fixed inset-0 z-[99992] bg-[#0A0D14]/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in cursor-pointer pointer-events-auto"
        >
          <div className="w-14 h-14 rounded-full bg-rose-500/10 flex items-center justify-center mb-5 shadow-[0_0_30px_rgba(244,63,94,0.3)]">
            <span className="text-2xl">🌙</span>
          </div>
          <h3 className="text-[18px] font-black text-white mb-2">포근한 침실 안식처</h3>
          <p className="text-[14.5px] font-bold leading-[1.85] text-slate-200 whitespace-pre-wrap max-w-xs break-keep">
            {customTexts.sleep_mode}
          </p>
          <span className="mt-8 text-[11px] text-rose-300 bg-rose-500/15 px-4 py-1.5 rounded-full border border-rose-500/30 pointer-events-none font-bold">
            화면을 터치해 내 품에 안기기 💖
          </span>
        </div>
      )}

      {isPrivileged && !dismissedOverlays.shelter_trigger && (featureFlags.shelter_trigger || (activeTest === 'shelter_trigger' && isOwnerJeongShinDong)) && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[99990] w-[92%] max-w-[380px] p-4 rounded-3xl bg-gradient-to-r from-rose-950/95 via-slate-900/95 to-rose-950/95 border border-rose-500/40 backdrop-blur-2xl shadow-[0_10px_35px_rgba(244,63,94,0.35)] text-white flex flex-col gap-2.5 animate-fade-in-up select-none pointer-events-auto">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 flex items-center justify-center text-xl shrink-0">
              🫂
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-black text-rose-300 tracking-widest uppercase">WARM EMBRACE</span>
              <p className="text-[12.5px] font-bold text-rose-100 mt-0.5 leading-snug break-keep">
                {customTexts.shelter}
              </p>
            </div>
            <button
              onClick={() => setDismissedOverlays(prev => ({ ...prev, shelter_trigger: true }))}
              className="text-slate-400 hover:text-white text-xs p-1 cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
          <button
            onClick={() => {
              sendCoupleHeartbeatPulse('🫂 모하나가 당신의 따뜻한 품으로 파고들며 안겼습니다!');
              setDismissedOverlays(prev => ({ ...prev, shelter_trigger: true }));
            }}
            className="w-full py-1.5 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-200 text-[11px] font-black cursor-pointer transition-all"
          >
            🫂 신동이 품에 폭 안길래 (응답 보내기)
          </button>
        </div>
      )}

      {isPrivileged && !dismissedOverlays.idle && (featureFlags.idle || (activeTest === 'idle' && isOwnerJeongShinDong)) && (
        <div className="fixed inset-x-4 top-20 z-[99990] max-w-sm mx-auto p-4 rounded-3xl bg-slate-900/95 border border-rose-400/40 backdrop-blur-2xl shadow-[0_8px_30px_rgba(244,63,94,0.3)] text-white flex items-center justify-between gap-3 animate-fade-in select-none pointer-events-auto">
          <span className="text-xl shrink-0">🔥</span>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-black text-rose-300 tracking-widest uppercase">ONLY LOOK AT ME</span>
            <p className="text-[12.5px] font-bold text-slate-100 mt-0.5 leading-snug break-keep">
              {customTexts.idle}
            </p>
          </div>
          <button
            onClick={() => {
              sendCoupleHeartbeatPulse('💋 모하나가 당신만 바라보겠다고 응답했습니다!');
              setDismissedOverlays(prev => ({ ...prev, idle: true }));
            }}
            className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[10.5px] font-black shrink-0 cursor-pointer"
          >
            💋 알겠어
          </button>
        </div>
      )}

      {showHeartShower && (
        <div className="fixed inset-0 pointer-events-none z-[99998] overflow-hidden select-none">
          <style>{`
            @keyframes floatHeartShower {
              0% { transform: translateY(105vh) scale(0.6) rotate(0deg); opacity: 0; }
              20% { opacity: 0.9; }
              80% { opacity: 0.9; }
              100% { transform: translateY(-10vh) scale(1.3) rotate(20deg); opacity: 0; }
            }
          `}</style>
          {Array.from({ length: 24 }).map((_, i) => (
            <div
              key={i}
              className="absolute text-rose-500 drop-shadow-[0_0_12px_rgba(244,63,94,0.9)] text-2xl select-none"
              style={{
                left: `${(i * 4.2) % 100}vw`,
                animation: `floatHeartShower ${3.5 + (i % 4) * 0.8}s ease-in infinite`,
                animationDelay: `${i * 0.25}s`
              }}
            >
              {['💖', '🔥', '💋', '💘', '💕', '❤️'][i % 6]}
            </div>
          ))}
        </div>
      )}

      {showLoveTemp && (
        <div
          onClick={() => sendCoupleHeartbeatPulse(`🌡️ 우리 연인의 사랑 온도가 ${dynamicTemp}℃로 뜨겁게 달아올랐습니다!`)}
          title="터치하면 사랑의 온도가 올라가며 상대방에게 신호를 보냅니다"
          className="fixed top-16 right-3 sm:right-4 z-[99990] max-w-[90vw] flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-900/90 border border-rose-500/50 backdrop-blur-xl shadow-[0_4px_20px_rgba(244,63,94,0.4)] animate-fade-in pointer-events-auto select-none cursor-pointer active:scale-95 transition-transform"
        >
          <span className="text-base animate-bounce shrink-0">🌡️</span>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black text-rose-300 tracking-wider truncate">연인 사랑의 온도 (터치)</span>
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
            </div>
            <span className="text-[12px] font-black text-white truncate">
              {dynamicTemp.toFixed(1)}℃ <span className="text-amber-400 font-black text-[11px]">(🔥 타오르는 열기)</span>
            </span>
          </div>
        </div>
      )}

      {showVoiceMsg && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[99995] w-[92%] max-w-[360px] p-3.5 rounded-2xl bg-gradient-to-r from-slate-900/95 via-rose-950/95 to-slate-900/95 border border-rose-400/40 backdrop-blur-2xl shadow-[0_10px_35px_rgba(244,63,94,0.4)] text-white flex items-center gap-3 animate-fade-in-up select-none pointer-events-auto">
          <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-xl shrink-0 animate-pulse">
            🎙
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[12px] font-black text-rose-300 flex items-center gap-1.5">
              <span className="truncate">신동 님의 보이스 메시지</span>
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping shrink-0" />
            </div>
            <p className="text-[11px] text-slate-300 truncate mt-0.5">
              {customTexts.voice_url ? '터치하여 달콤한 목소리를 들어봐' : '다정한 음성이 도착했습니다.'}
            </p>
          </div>
          {customTexts.voice_url && (
            <button
              onClick={() => {
                if (voiceRef.current) {
                  if (voiceRef.current.paused) voiceRef.current.play();
                  else voiceRef.current.pause();
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-[11px] font-black cursor-pointer shadow-xs active:scale-95 transition-all shrink-0"
            >
              재생
            </button>
          )}
          <button
            onClick={() => setDismissedOverlays(prev => ({ ...prev, voice_msg: true }))}
            className="text-slate-400 hover:text-white text-xs p-1 cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {showCapsuleModal && isPrivileged && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fade-in select-none">
          <div className="relative w-full max-w-[360px] p-6 rounded-[28px] bg-gradient-to-br from-[#1E1B4B] via-[#0F172A] to-[#881337] border border-rose-500/40 shadow-[0_20px_60px_rgba(244,63,94,0.4)] text-white flex flex-col gap-4 animate-fade-in-up">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xl shrink-0">💌</span>
                <span className="text-[13px] font-black text-rose-300 uppercase tracking-wider truncate">우리 연인의 비밀 타임캡슐</span>
              </div>
              <button
                onClick={() => setShowCapsuleModal(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-400 hover:text-white text-xs cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-400">약속된 개봉 일시</span>
              <span className="text-[12px] font-mono text-rose-200">
                {customTexts.capsule_time ? new Date(customTexts.capsule_time).toLocaleString('ko-KR') : '지금 즉시 개봉됨'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 text-[13.5px] leading-relaxed text-slate-200 font-bold whitespace-pre-wrap max-h-[220px] overflow-y-auto hide-scrollbar break-keep">
              {customTexts.capsule_text}
            </div>

            <button
              onClick={() => {
                setShowCapsuleModal(false);
                localStorage.setItem(`capsule_opened_${customTexts.capsule_time || 'instant'}`, 'true');
                sendCoupleHeartbeatPulse('💌 모하나가 당신이 예약한 비밀 타임캡슐을 개봉하고 감동했습니다!');
              }}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 text-white font-black text-[13px] shadow-[0_0_20px_rgba(244,63,94,0.4)] active:scale-95 transition-all cursor-pointer text-center"
            >
              내 마음에 깊게 새겨둘게 💖
            </button>
          </div>
        </div>
      )}

      {showWelcomeBloom && isPrivileged && (
        <div className="fixed inset-0 w-screen h-screen pointer-events-none z-[9970] overflow-hidden mix-blend-screen transition-opacity duration-1000">
          <style>{`
            @keyframes welcomeBloomRise {
              0% { transform: translate(-50%, 40%) scale(0.8); opacity: 0; }
              30% { opacity: 0.75; }
              70% { opacity: 0.75; transform: translate(-50%, -10%) scale(1.1); }
              100% { transform: translate(-50%, -30%) scale(1.3); opacity: 0; }
            }
          `}</style>
          <div
            className="absolute bottom-0 left-1/2 w-[120vw] h-[70vh] rounded-[100%] blur-[80px]"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(225,29,72,0.5) 0%, rgba(244,63,94,0.25) 50%, transparent 70%)',
              animation: 'welcomeBloomRise 15s ease-in-out infinite'
            }}
          />
        </div>
      )}

      {showAmbient && (
        <div className="fixed inset-0 w-screen h-screen pointer-events-none z-[9990] overflow-hidden select-none">
          <style>{`
            @keyframes edgeShimmer {
              0%, 100% { opacity: 0.4; box-shadow: inset 0 0 50px rgba(159,18,57,0.3), inset 0 0 100px rgba(225,29,72,0.15); }
              50% { opacity: 0.8; box-shadow: inset 0 0 70px rgba(225,29,72,0.45), inset 0 0 120px rgba(217,119,6,0.25); }
            }
            @keyframes cornerFlare {
              0% { transform: scale(1); opacity: 0.3; }
              50% { transform: scale(1.5); opacity: 0.6; }
              100% { transform: scale(1); opacity: 0.3; }
            }
          `}</style>
          <div className="absolute inset-0 mix-blend-overlay" style={{ animation: 'edgeShimmer 6s ease-in-out infinite' }} />
          <div className="absolute top-0 left-0 w-[40vw] h-[40vw] rounded-full blur-[60px] bg-rose-600/25" style={{ animation: 'cornerFlare 7s infinite' }} />
          <div className="absolute bottom-0 right-0 w-[40vw] h-[40vw] rounded-full blur-[60px] bg-amber-600/25" style={{ animation: 'cornerFlare 8s infinite reverse' }} />
        </div>
      )}

      {showAurora && (
        <div className="fixed inset-0 w-[100dvw] h-[100dvh] pointer-events-none z-[9980] overflow-hidden opacity-95 mix-blend-screen transition-opacity duration-1000 select-none">
          <style>{`
            @keyframes blobA {
              0% { transform: translate(-50%, -50%) translate(-22vw, -18dvh) scale(1); opacity: 0.7; }
              50% { transform: translate(-50%, -50%) translate(12vw, 16dvh) scale(1.25); opacity: 0.95; }
              100% { transform: translate(-50%, -50%) translate(-22vw, -18dvh) scale(1); opacity: 0.7; }
            }
            @keyframes blobB {
              0% { transform: translate(-50%, -50%) translate(22vw, 16dvh) scale(1.1); opacity: 0.75; }
              50% { transform: translate(-50%, -50%) translate(-16vw, -12dvh) scale(0.9); opacity: 0.95; }
              100% { transform: translate(-50%, -50%) translate(22vw, 16dvh) scale(1.1); opacity: 0.75; }
            }
            @keyframes blobC {
              0% { transform: translate(-50%, -50%) scale(0.95); opacity: 0.65; }
              50% { transform: translate(-50%, -50%) scale(1.35); opacity: 0.85; }
              100% { transform: translate(-50%, -50%) scale(0.95); opacity: 0.65; }
            }
          `}</style>

          {auroraPreset === 'eros' && (
            <>
              <div className="absolute top-[50dvh] left-[50dvw] w-[110dvw] h-[110dvw] max-w-[580px] max-h-[580px] rounded-full blur-[80px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(159,18,57,0.75) 0%, rgba(136,19,55,0.45) 50%, transparent 70%)', animation: 'blobA 18s ease-in-out infinite' }} />
              <div className="absolute top-[50dvh] left-[50dvw] w-[115dvw] h-[115dvw] max-w-[620px] max-h-[620px] rounded-full blur-[85px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(225,29,72,0.8) 0%, rgba(190,18,60,0.45) 50%, transparent 70%)', animation: 'blobB 20s ease-in-out infinite' }} />
              <div className="absolute top-[50dvh] left-[50dvw] w-[105dvw] h-[105dvw] max-w-[540px] max-h-[540px] rounded-full blur-[75px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.65) 0%, rgba(180,83,9,0.35) 50%, transparent 70%)', animation: 'blobC 15s ease-in-out infinite' }} />
            </>
          )}

          {auroraPreset === 'amber' && (
            <>
              <div className="absolute top-[50dvh] left-[50dvw] w-[110dvw] h-[110dvw] max-w-[580px] max-h-[580px] rounded-full blur-[80px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.75) 0%, rgba(180,83,9,0.4) 50%, transparent 70%)', animation: 'blobA 18s ease-in-out infinite' }} />
              <div className="absolute top-[50dvh] left-[50dvw] w-[115dvw] h-[115dvw] max-w-[620px] max-h-[620px] rounded-full blur-[85px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.7) 0%, rgba(217,119,6,0.35) 50%, transparent 70%)', animation: 'blobB 20s ease-in-out infinite' }} />
              <div className="absolute top-[50dvh] left-[50dvw] w-[105dvw] h-[105dvw] max-w-[540px] max-h-[540px] rounded-full blur-[75px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.65) 0%, rgba(217,119,6,0.3) 50%, transparent 70%)', animation: 'blobC 15s ease-in-out infinite' }} />
            </>
          )}

          {auroraPreset === 'mystic' && (
            <>
              <div className="absolute top-[50dvh] left-[50dvw] w-[110dvw] h-[110dvw] max-w-[580px] max-h-[580px] rounded-full blur-[80px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.7) 0%, rgba(5,150,105,0.4) 50%, transparent 70%)', animation: 'blobA 18s ease-in-out infinite' }} />
              <div className="absolute top-[50dvh] left-[50dvw] w-[115dvw] h-[115dvw] max-w-[620px] max-h-[620px] rounded-full blur-[85px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.7) 0%, rgba(99,102,241,0.35) 50%, transparent 70%)', animation: 'blobB 20s ease-in-out infinite' }} />
              <div className="absolute top-[50dvh] left-[50dvw] w-[105dvw] h-[105dvw] max-w-[540px] max-h-[540px] rounded-full blur-[75px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(244,63,94,0.6) 0%, rgba(251,113,133,0.3) 50%, transparent 70%)', animation: 'blobC 15s ease-in-out infinite' }} />
            </>
          )}

          {auroraPreset === 'softRose' && (
            <>
              <div className="absolute top-[50dvh] left-[50dvw] w-[110dvw] h-[110dvw] max-w-[580px] max-h-[580px] rounded-full blur-[80px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(244,114,182,0.7) 0%, rgba(236,72,153,0.35) 50%, transparent 70%)', animation: 'blobA 18s ease-in-out infinite' }} />
              <div className="absolute top-[50dvh] left-[50dvw] w-[115dvw] h-[115dvw] max-w-[620px] max-h-[620px] rounded-full blur-[85px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(251,146,60,0.65) 0%, rgba(249,115,22,0.35) 50%, transparent 70%)', animation: 'blobB 20s ease-in-out infinite' }} />
              <div className="absolute top-[50dvh] left-[50dvw] w-[105dvw] h-[105dvw] max-w-[540px] max-h-[540px] rounded-full blur-[75px] will-change-transform" style={{ background: 'radial-gradient(circle, rgba(253,164,175,0.7) 0%, rgba(251,113,133,0.3) 50%, transparent 70%)', animation: 'blobC 15s ease-in-out infinite' }} />
            </>
          )}
        </div>
      )}

      {showChatTriggerFloating && (
        <div className="fixed bottom-[88px] right-4 z-[9995] flex items-center gap-1.5 animate-fade-in-up pointer-events-auto">
          <button
            onClick={activateStealthShield}
            title="주변에 사람이 있을 때 모든 시크릿 화면을 즉시 숨깁니다"
            className="w-9 h-9 rounded-full bg-slate-900/90 hover:bg-black text-slate-300 border border-white/15 flex items-center justify-center text-xs shadow-lg cursor-pointer active:scale-95 shrink-0"
          >
            🛡️
          </button>
          <button
            onClick={() => {
              if (navigator.vibrate) navigator.vibrate([100, 150, 100, 300]);
              setActiveScreen('secretChat');
              if (window.innerWidth < 768) setIsSidebarOpen(false);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900/95 hover:bg-black text-white backdrop-blur-xl border border-rose-500/50 shadow-[0_4px_25px_rgba(244,63,94,0.5)] active:scale-95 transition-all cursor-pointer group"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_10px_rgba(244,63,94,0.9)] shrink-0" />
            <span className="text-[12.5px] font-black tracking-tight text-slate-100 group-hover:text-white whitespace-nowrap">
              {isOwnerJeongShinDong ? '💬 시크릿 챗 바로 입장' : '💖 신동 님의 은밀한 초대'}
            </span>
          </button>
        </div>
      )}

      {/* 하드코어 미션 수신 플로팅 뱃지 (오직 모하나만 렌더링) */}
      {isTargetMohana && isMissionActive && (
        <div className="fixed bottom-24 right-4 z-[9996] animate-bounce pointer-events-auto">
          <button
            onClick={() => {
              if (navigator.vibrate) navigator.vibrate([100, 100, 100]);
              window.dispatchEvent(new Event('trigger_mission_modal'));
            }}
            className="flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-rose-700 to-red-700 text-white backdrop-blur-xl border border-red-400 shadow-[0_0_30px_rgba(225,29,72,0.8)] cursor-pointer"
          >
            <span className="text-[16px]">🔥</span>
            <span className="text-[13px] font-black tracking-widest text-white whitespace-nowrap">
              실전 지령 도착 (터치)
            </span>
          </button>
        </div>
      )}

      <div
        className={`fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[140] md:hidden transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsSidebarOpen(false)}
      />
      <aside id="app-sidebar" className={`fixed inset-y-0 left-0 z-[150] h-full flex flex-col transition-all duration-300 ease-in-out border-r md:relative ${ui.bg} ${ui.border} ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} ${isSlim ? 'w-[72px]' : 'w-[220px] md:w-[260px]'}`}>
        <button onClick={() => setIsSlim(!isSlim)} className={`hidden md:flex absolute top-5 -right-3 w-6 h-6 rounded-full border shadow-sm items-center justify-center z-[160] transition-transform ${isDark ? 'bg-[#1C1C1E] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-700'}`}>
          <ChevronRight className={`w-3.5 h-3.5 transition-transform ${!isSlim ? 'rotate-180' : ''}`} />
        </button>

        <div onClick={handleLogoClick} className={`shrink-0 h-[64px] flex items-center gap-3 px-4 border-b ${ui.border} cursor-pointer transition-colors ${ui.hoverBg} select-none`}>
          <div
            style={
              !isEventSparkle && isBothOnline
                ? { background: 'linear-gradient(135deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6)' }
                : undefined
            }
            className={`w-8 h-8 rounded-lg flex shrink-0 items-center justify-center font-bold text-[13px] shadow-sm transition-all ${
              isEventSparkle
                ? 'bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.9)]'
                : isBothOnline
                ? 'text-white shadow-[0_0_18px_rgba(244,63,94,0.75)]'
                : isMohanaOnline
                ? 'bg-rose-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.85)]'
                : isSuyeonOnline
                ? 'bg-sky-500 text-white shadow-[0_0_15px_rgba(56,189,248,0.85)]'
                : isDark
                ? 'bg-black/30 border border-white/10 text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <ChurchSketchIcon
              name="church"
              fallback={Home}
              className="w-4 h-4"
              isDarkMode={isDark}
              invertOnActive={isEventSparkle || isAnyWatchOnline}
            />
          </div>
          {!isSlim && (
            <>
              <div className="flex flex-col flex-1 overflow-hidden justify-center">
                <span className={`text-[14.5px] font-black leading-tight truncate ${isEventSparkle ? 'text-rose-400' : ui.textPrimary}`}>좋은나무교회</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-[12px] font-bold leading-tight truncate ${ui.textSecondary}`}>{currentUserName || '사용자'}</span>
                  <span
                    style={
                      !isEventSparkle && isBothOnline
                        ? { background: 'linear-gradient(135deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6)' }
                        : undefined
                    }
                    className={`w-1.5 h-1.5 rounded-full ${
                      isEventSparkle
                        ? 'bg-rose-500 animate-pulse'
                        : isBothOnline
                        ? 'animate-pulse'
                        : isMohanaOnline
                        ? 'bg-rose-500 animate-pulse'
                        : isSuyeonOnline
                        ? 'bg-sky-400 animate-pulse'
                        : 'bg-emerald-500'
                    }`}
                  />
                </div>
              </div>
              <ChevronsUpDown className={`w-4 h-4 shrink-0 ${ui.iconBase}`} />
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-4 hide-scrollbar">
          {MENU_GROUPS.map((group, idx) => {
            const isGroupExpanded = expandedGroup === group.title;
            return (
              <div key={idx} className="space-y-1">
                <button onClick={() => { setExpandedGroup(expandedGroup === group.title ? null : group.title); if (isSlim) setIsSlim(false); }} className={`w-full flex items-center justify-between px-2 py-1.5 mb-1 transition-colors rounded-md focus:outline-none ${!isSlim ? ui.hoverBg : ''}`}>
                  {!isSlim ? (<span className={`text-[12px] font-bold tracking-widest ${ui.textSecondary}`}>{group.title}</span>) : (<span className="w-full text-center text-[10px] font-bold text-transparent select-none">-</span>)}
                </button>
                <div className={`grid transition-all duration-300 ease-in-out ${isSlim || isGroupExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <nav className="overflow-hidden space-y-0.5">
                    {group.items.map(item => {
                      const isActive = activeScreen === item.id;
                      const FallbackIcon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => { setActiveScreen(item.id); if (window.innerWidth < 768) setIsSidebarOpen(false); }}
                          title={isSlim ? item.label : undefined}
                          className={`w-full flex items-center gap-3 rounded-xl text-[14px] font-medium transition-colors duration-200 focus:outline-none cursor-pointer ${isSlim ? 'justify-center p-3' : 'px-3 py-2.5'} ${isActive ? `${ui.activeBg} ${ui.activeText} shadow-xs font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
                        >
                          <div className={`shrink-0 w-6 h-6 rounded-lg flex items-center justify-center ${isActive ? 'bg-[#3182F6]/15' : ''}`}>
                            <ChurchSketchIcon
                              name={item.sketch}
                              fallback={FallbackIcon}
                              className="w-[18px] h-[18px]"
                              isDarkMode={isDark}
                            />
                          </div>
                          {!isSlim && <span className="truncate">{item.label}</span>}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </div>
            );
          })}
        </div>

        <div className={`shrink-0 p-4 border-t ${ui.border} flex flex-col gap-2.5`}>
          {canAccessAdmin && (
            <button
              onClick={() => { setActiveScreen('adminConsole'); if (window.innerWidth < 768) setIsSidebarOpen(false); }}
              className={`w-full flex items-center gap-2.5 rounded-xl text-[14px] font-medium transition-colors duration-200 cursor-pointer ${isSlim ? 'justify-center p-3' : 'px-3 py-2.5'} ${activeScreen === 'adminConsole' ? `${ui.activeBg} ${ui.activeText} shadow-xs font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
            >
              <ChurchSketchIcon name="shield" fallback={Shield} className="shrink-0 w-[18px] h-[18px]" isDarkMode={isDark} />
              {!isSlim && <span className="font-bold">관리자 페이지</span>}
            </button>
          )}

          <button
            onClick={() => { setActiveScreen('guidebook'); if (window.innerWidth < 768) setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-2.5 rounded-xl text-[14px] font-medium transition-colors duration-200 cursor-pointer ${isSlim ? 'justify-center p-3' : 'px-3 py-2.5'} ${activeScreen === 'guidebook' ? `${ui.activeBg} ${ui.activeText} shadow-xs font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
          >
            <ChurchSketchIcon name="workbook" fallback={BookOpen} className="shrink-0 w-[18px] h-[18px]" isDarkMode={isDark} />
            {!isSlim && <span>가이드북</span>}
          </button>

          {setIsDarkMode && (
            <div className="flex justify-center mb-1">
              <button onClick={() => setIsDarkMode(!isDarkMode)} title="다크 모드 변경" className={`relative w-16 h-8 rounded-full shadow-inner flex items-center cursor-pointer transition-colors duration-300 ${isDark ? 'bg-black/30 border border-white/10' : 'bg-slate-200/70 border border-slate-300'}`}>
                <div className={`absolute w-6 h-6 rounded-full flex items-center justify-center shadow-sm transition-transform duration-300 ${isDark ? 'translate-x-9 bg-[#2A3441]' : 'translate-x-1 bg-white'}`}>
                  {isDark ? <Moon className="w-3.5 h-3.5 text-[#818CF8]" /> : <Sun className="w-3.5 h-3.5 text-[#EAB308]" />}
                </div>
              </button>
            </div>
          )}

          <button onClick={() => { if (window.confirm('로그아웃 하시겠습니까?')) { if (handleLogout) handleLogout(); setActiveScreen('login'); setIsSidebarOpen(false); } }} title={isSlim ? '로그아웃' : undefined} className={`w-full flex items-center gap-2.5 rounded-xl text-[13.5px] font-bold transition-colors cursor-pointer ${isSlim ? 'justify-center p-3' : 'px-3 py-2.5'} ${isDark ? 'text-rose-400 hover:bg-rose-500/10' : 'text-rose-500 hover:bg-rose-50'}`}>
            <LogOut className="shrink-0 w-[16px] h-[16px]" />{!isSlim && <span>로그아웃</span>}
          </button>
        </div>
      </aside>

      {showPinPrompt && isOwnerJeongShinDong && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[250] flex items-center justify-center p-4 w-full h-full">
          <div className={`w-full max-w-[340px] rounded-[24px] p-6 shadow-2xl backdrop-blur-2xl border ${isDark ? 'bg-[#1C1C1E]/95 border-white/10' : 'bg-white/95 border-white/60'}`}>
            <h3 className={`text-[16px] font-black mb-1.5 text-center ${ui.textPrimary}`}>The Sanctuary 인증</h3>
            <p className={`text-[12px] text-center mb-5 font-medium ${ui.textSecondary}`}>유지보수 분석 PIN을 입력해주세요.</p>
            <input type="password" value={pinInput} onChange={e => setPinInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && verifyPin()} className={`w-full text-center tracking-[0.4em] text-lg py-3 rounded-xl mb-5 outline-none border transition-all ${isDark ? 'bg-black/30 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} autoFocus />
            <div className="flex gap-2 w-full">
              <button onClick={() => { setShowPinPrompt(false); setPinInput(''); }} className={`flex-1 py-3 rounded-xl font-bold text-[13px] transition-colors border cursor-pointer ${isDark ? 'border-white/10 bg-white/5 text-white hover:bg-white/10' : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>취소</button>
              <button onClick={verifyPin} className="flex-1 py-3 rounded-xl bg-slate-800 dark:bg-white text-white dark:text-slate-900 font-black text-[13px] shadow-sm transition-colors cursor-pointer">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* 🔥 연인 시크릿 통제실 모달 */}
      {showAdminModal && isOwnerJeongShinDong && (
        <div
          style={{ colorScheme: 'dark' }}
          className="fixed inset-0 bg-[#0F172A]/95 backdrop-blur-2xl z-[200] flex items-center justify-center p-0 pointer-events-auto select-none animate-fade-in w-full h-[100dvh]"
        >
          <div className="relative w-full h-full md:h-[88vh] md:max-w-4xl md:rounded-[32px] bg-[#1E293B]/60 shadow-[0_0_50px_rgba(0,0,0,0.5)] md:border md:border-white/10 overflow-hidden flex flex-col">

            <div className="shrink-0 px-3.5 sm:px-8 py-3 sm:py-4 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 relative z-10 bg-transparent">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-sm ${mohanaActivity ? 'bg-rose-500 animate-pulse shadow-[0_0_12px_rgba(244,63,94,0.9)]' : 'bg-slate-500'}`} />
                  <span className="text-[14px] sm:text-[17px] font-black tracking-wider text-white uppercase truncate">
                    The Sanctuary : 연인 시크릿 통제실
                  </span>
                </div>
                <button
                  onClick={() => setShowAdminModal(false)}
                  className="sm:hidden w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <button
                  onClick={handleMasterRevokeAll}
                  title="모하나 화면의 모든 시크릿 팝업·편지·지령·무드를 한 번에 즉시 회수합니다"
                  className="px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-black flex items-center gap-1 shadow-sm cursor-pointer active:scale-95 transition-all shrink-0"
                >
                  🚨 전체 즉시회수
                </button>
                <button
                  onClick={activateStealthShield}
                  title="주변에 누가 왔을 때 즉시 성경 화면으로 위장합니다"
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-black flex items-center gap-1 border border-white/10 cursor-pointer shrink-0"
                >
                  🛡️ 스텔스 은폐
                </button>
                <button
                  onClick={() => {
                    setShowAdminModal(false);
                    setActiveScreen('secretChat');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black flex items-center gap-1 shadow-sm cursor-pointer active:scale-95 transition-all shrink-0"
                >
                  💬 시크릿 챗 입장
                </button>
                <button
                  onClick={() => setShowChangePinSection(!showChangePinSection)}
                  className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-rose-300 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer border border-white/10 shrink-0"
                >
                  <IconKey /> PIN 변경
                </button>
                <button
                  onClick={() => setShowAdminModal(false)}
                  className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center text-slate-400 hover:text-white bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>
            </div>

            {showChangePinSection && (
              <div className="shrink-0 p-3.5 sm:px-8 bg-rose-950/40 border-b border-rose-500/30 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in">
                <div className="flex flex-col gap-0.5 text-center sm:text-left">
                  <span className="text-[13px] font-black text-rose-300 flex items-center gap-1.5 justify-center sm:justify-start">
                    <IconKey /> The Sanctuary 접근 비밀번호 재설정
                  </span>
                  <span className="text-[11px] text-slate-300">현재 PIN 검증 후 새로운 4자리 이상 PIN을 설정합니다.</span>
                </div>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                  <input
                    type="password"
                    placeholder="현재 PIN"
                    value={currentPinAttempt}
                    onChange={e => setCurrentPinAttempt(e.target.value)}
                    className="w-full sm:w-24 px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white text-[12px] font-mono outline-none text-center"
                  />
                  <input
                    type="password"
                    placeholder="새 PIN"
                    value={newPinCandidate}
                    onChange={e => setNewPinCandidate(e.target.value)}
                    className="w-full sm:w-24 px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white text-[12px] font-mono outline-none text-center"
                  />
                  <input
                    type="password"
                    placeholder="새 PIN 확인"
                    value={confirmPinCandidate}
                    onChange={e => setConfirmPinCandidate(e.target.value)}
                    className="w-full sm:w-24 px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white text-[12px] font-mono outline-none text-center"
                  />
                  <button
                    onClick={handleChangePin}
                    className="w-full sm:w-auto px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[12px] shadow-sm cursor-pointer active:scale-95 transition-all"
                  >
                    변경 적용
                  </button>
                </div>
              </div>
            )}

            <div className="shrink-0 px-3 sm:px-6 py-2.5 border-b border-white/5 flex gap-1.5 overflow-x-auto hide-scrollbar bg-black/20 relative z-10">
              {[
                { id: 'orchestration', label: '🔥 무드 & 온기 연출' },
                { id: 'penpal', label: '💌 사랑의 펜팔 편지함' },
                { id: 'event', label: '💍 5단계 서약 관리' },
                { id: 'monitoring', label: '📡 실시간 교감 관제실' },
                { id: 'positionLab', label: '🔥 시크릿 체위 연구소' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setAdminTab(tab.id)}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-[12px] sm:text-[13px] font-bold transition-all shrink-0 border cursor-pointer whitespace-nowrap ${
                    adminTab === tab.id ? 'bg-gradient-to-r from-rose-500/20 to-red-600/20 border-rose-400/40 text-white shadow-[0_0_15px_rgba(244,63,94,0.2)]' : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-8 space-y-5 sm:space-y-6 hide-scrollbar w-full relative z-10 pb-[calc(5rem+env(safe-area-inset-bottom))]">

              {/* [TAB 1] 무드 & 온기 연출 */}
              {adminTab === 'orchestration' && (
                <div className="space-y-5 w-full animate-fade-in-up">
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-rose-950/40 to-slate-900/60 border border-rose-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[14.5px] font-black text-rose-300">🔥 정신동 ♥ 모하나 심야 침실 풀 프리셋</h3>
                      <p className="text-[11.5px] text-rose-100/70 mt-1 break-keep">오로라, BGM, 하트 샤워, 체온 38.5℃, 1:1 대화방을 일제히 동기화하여 두 사람의 밤을 뜨겁게 달굽니다.</p>
                    </div>
                    <button onClick={applyNightPreset} className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white font-black text-[13px] shadow-[0_0_20px_rgba(244,63,94,0.4)] transition-all cursor-pointer shrink-0">
                      전체 풀가동 🔥
                    </button>
                  </div>

                  {/* 🕶️ 스텔스 침투 컨트롤러 */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-rose-500/35 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                      <div>
                        <h4 className="text-[14px] font-black text-rose-300">🕶️ 스텔스 침투 컨트롤러 (무팝업)</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">직접 ON/발사할 때만 모하나 화면에 자연스럽게 스며듭니다.</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setStealthPreviewOnMe((v) => !v)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            stealthPreviewOnMe ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-white/5 border-white/10 text-slate-400'
                          }`}
                        >
                          내 폰 테스트 {stealthPreviewOnMe ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={triggerSilentSignal}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer"
                        >
                          🔴 무음 신호 발사
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-black text-white">⏱️ 상시 마이크로 카운트다운 칩</span>
                        <button
                          type="button"
                          onClick={() => saveStealthConfig({ countdownEnabled: !stealthConfig.countdownEnabled })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                            stealthConfig.countdownEnabled ? 'bg-rose-600 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {stealthConfig.countdownEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="datetime-local"
                          value={stealthConfig.countdownTarget}
                          onChange={(e) => setStealthConfig((p) => ({ ...p, countdownTarget: e.target.value }))}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] font-mono text-white outline-none"
                        />
                        <input
                          type="text"
                          value={stealthConfig.countdownLabel}
                          onChange={(e) => setStealthConfig((p) => ({ ...p, countdownLabel: e.target.value }))}
                          placeholder="상태 문구 (예: 오늘 밤 예약됨)"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] text-white outline-none select-text"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => saveStealthConfig({}, '카운트다운 설정이 실시간 반영되었습니다.')}
                        className="w-full py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-bold text-rose-200 cursor-pointer"
                      >
                        카운트다운 저장 · 동기화
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-black text-white">✍️ 입력창 플레이스홀더 스텔스 치환 (5초 후 원복)</span>
                        <button
                          type="button"
                          onClick={() => saveStealthConfig({ hijackEnabled: !stealthConfig.hijackEnabled })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                            stealthConfig.hijackEnabled ? 'bg-rose-600 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {stealthConfig.hijackEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={stealthConfig.hijackText}
                          onChange={(e) => setStealthConfig((p) => ({ ...p, hijackText: e.target.value }))}
                          placeholder="입력창 터치 시 5초간 뜰 문구..."
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] text-white outline-none select-text"
                        />
                        <button
                          type="button"
                          onClick={() => saveStealthConfig({}, '플레이스홀더 치환 문구가 저장되었습니다.')}
                          className="px-3 py-1.5 rounded-lg bg-white/10 text-[11px] font-bold text-white cursor-pointer shrink-0"
                        >
                          저장
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-black text-white">⚡ 키워드 타이핑 인터셉트 (3.5초 속삭임)</span>
                        <button
                          type="button"
                          onClick={() => saveStealthConfig({ keywordEnabled: !stealthConfig.keywordEnabled })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                            stealthConfig.keywordEnabled ? 'bg-rose-600 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {stealthConfig.keywordEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={stealthConfig.keywords}
                        onChange={(e) => setStealthConfig((p) => ({ ...p, keywords: e.target.value }))}
                        placeholder="감지 키워드 (쉼표 구분: 오늘,밤,사랑,생각)"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] text-white outline-none select-text"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={stealthConfig.keywordReply}
                          onChange={(e) => setStealthConfig((p) => ({ ...p, keywordReply: e.target.value }))}
                          placeholder="키워드 입력 시 스쳐갈 한 줄 반응..."
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] text-white outline-none select-text"
                        />
                        <button
                          type="button"
                          onClick={() => saveStealthConfig({}, '키워드 인터셉트 설정이 저장되었습니다.')}
                          className="px-3 py-1.5 rounded-lg bg-white/10 text-[11px] font-bold text-white cursor-pointer shrink-0"
                        >
                          저장
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-800/60 border border-white/10 flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                      <div className="min-w-0">
                        <h4 className="text-[14px] font-black text-white flex flex-wrap items-center gap-2">
                          <span>🌌 4가지 오로라 무드 컨셉 갤러리</span>
                          <span className="text-[10px] font-mono text-rose-400 bg-rose-500/20 px-2 py-0.5 rounded-full border border-rose-500/30">실시간 컬러 동기화</span>
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 break-keep">부드러운 교감부터 뜨겁게 타오르는 붉은빛까지, 원하는 오로라 무드를 터치해 즉시 동기화하세요.</p>
                      </div>
                      <button
                        onClick={() => toggleFeature('aurora')}
                        className={`w-full sm:w-auto px-3 py-1.5 rounded-lg text-[11px] font-black border transition-all cursor-pointer shrink-0 ${
                          featureFlags.aurora ? 'bg-rose-600 border-rose-500 text-white' : 'bg-black/50 border-white/10 text-slate-400'
                        }`}
                      >
                        오로라 마스터 {featureFlags.aurora ? 'ON' : 'OFF'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {AURORA_PRESET_ITEMS.map(preset => {
                        const isSelected = auroraPreset === preset.id;
                        return (
                          <div
                            key={preset.id}
                            onClick={() => handleSelectAuroraPreset(preset.id)}
                            className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col gap-1.5 relative overflow-hidden group ${
                              isSelected
                                ? 'bg-rose-950/30 border-rose-500/80 shadow-[0_0_15px_rgba(244,63,94,0.3)] ring-1 ring-rose-400'
                                : 'bg-black/40 border-white/10 hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-[12.5px] font-black truncate ${isSelected ? 'text-rose-300' : 'text-slate-200'}`}>
                                {preset.title}
                              </span>
                              <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] font-bold shrink-0 ${
                                isSelected ? 'bg-rose-500 border-rose-400 text-white' : 'border-white/20 text-transparent'
                              }`}>
                                ✓
                              </span>
                            </div>
                            <span className="text-[10.5px] text-slate-400 leading-snug break-keep">{preset.desc}</span>
                            <div className={`h-1.5 w-full rounded-full bg-gradient-to-r ${preset.colors} opacity-80 mt-1`} />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[13.5px] font-black text-rose-300">🌸 환영의 로즈 블라썸 & 설렘 펄스</h3>
                      <p className="text-[11px] text-rose-200/70 mt-0.5 break-keep">모하나에게 지금 즉시 뜨거운 심장박동 시그널을 전송하거나 블라썸을 테스트합니다.</p>
                    </div>
                    <div className="flex gap-1.5 shrink-0 w-full sm:w-auto">
                      <button
                        onClick={() => sendCoupleHeartbeatPulse('🔥 신동 님이 당신을 애타게 찾으며 뜨거운 심장박동을 보냈습니다!')}
                        className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-black text-[11px] shadow-sm transition-all cursor-pointer active:scale-95"
                      >
                        💓 심장박동 전송
                      </button>
                      <button
                        onClick={() => {
                          setShowAdminModal(false);
                          setShowWelcomeBloom(true);
                          setTimeout(() => setShowWelcomeBloom(false), 8000);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-[11px] shadow-sm transition-all cursor-pointer shrink-0"
                      >
                        미리보기
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {MOOD_ITEMS.map(item => (
                      <div key={item.key} className="p-4 rounded-2xl bg-slate-800/60 border border-white/10 hover:border-white/20 transition-all flex flex-col gap-2.5 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="text-[13.5px] font-black text-white break-keep">{item.title}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5 leading-snug break-keep">{item.desc}</div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                            {item.key === 'next_action_chat' ? (
                              <button
                                onClick={() => {
                                  setShowAdminModal(false);
                                  setActiveScreen('secretChat');
                                }}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-rose-600 hover:bg-rose-500 text-white shadow-xs cursor-pointer active:scale-95 transition-all"
                              >
                                바로 입장
                              </button>
                            ) : (
                              <button
                                onClick={() => handleTestFeature(item.key)}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-xs cursor-pointer active:scale-95 transition-all"
                              >
                                미리보기
                              </button>
                            )}

                            <button
                              onClick={() => toggleFeature(item.key)}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-black border transition-all cursor-pointer ${
                                featureFlags[item.key]
                                  ? 'bg-rose-600 border-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]'
                                  : 'bg-black/50 border-white/10 text-slate-400 hover:text-white'
                              }`}
                            >
                              {featureFlags[item.key] ? 'ON' : 'OFF'}
                            </button>
                          </div>
                        </div>

                        {item.type === 'capsule' && (
                          <div className="flex flex-col gap-2 mt-1 p-3 rounded-xl bg-black/40 border border-rose-500/20">
                            <div className="flex flex-col gap-1">
                              <span className="text-[10.5px] font-black text-rose-300">⏰ 개봉될 날짜 및 시간 지정 (비워두면 즉시 개봉)</span>
                              <input
                                type="datetime-local"
                                value={customTexts.capsule_time || ''}
                                onChange={(e) => setCustomTexts({ ...customTexts, capsule_time: e.target.value })}
                                className="w-full px-3 py-2 rounded-lg text-[11.5px] font-mono bg-slate-900 border border-white/15 text-white outline-none focus:border-rose-400"
                              />
                            </div>
                            <textarea
                              rows={2}
                              value={customTexts.capsule_text || ''}
                              onChange={(e) => setCustomTexts({ ...customTexts, capsule_text: e.target.value })}
                              placeholder="타임캡슐 서약 멘트..."
                              className="w-full px-3 py-2 rounded-lg text-[11.5px] bg-slate-900 border border-white/15 text-white outline-none resize-none focus:border-rose-400 select-text"
                            />
                            <button
                              onClick={handleSaveCapsuleSettings}
                              className="py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[11px] font-black cursor-pointer transition-colors"
                            >
                              타임캡슐 예약 저장하기
                            </button>
                          </div>
                        )}

                        {item.type === 'input' && (
                          <div className="flex gap-2 mt-1 border-t border-white/5 pt-2.5">
                            <input
                              type="text"
                              value={customTexts[item.inputKey] || ''}
                              placeholder={item.placeholder}
                              onChange={(e) => setCustomTexts({ ...customTexts, [item.inputKey]: e.target.value })}
                              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg text-[11.5px] font-medium bg-black/40 border border-white/10 text-white outline-none focus:border-rose-400 select-text"
                            />
                            <button
                              onClick={() => saveCustomText(item.inputKey)}
                              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                            >
                              저장
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* [TAB 2] 사랑의 펜팔 편지함 */}
              {adminTab === 'penpal' && (
                <div className="space-y-4 w-full animate-fade-in-up">
                  <div className="p-4 sm:p-6 rounded-[24px] bg-slate-800/60 border border-white/10 flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-2 border-b border-white/10">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-black text-white flex flex-wrap items-center gap-2">
                          <span>💌 사랑의 펜팔 편지 작성 및 발송</span>
                          <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded border border-rose-500/40">AES-256 암호화</span>
                        </h3>
                        <p className="text-[11.5px] text-slate-400 mt-0.5 break-keep">연인 모하나에게 깊은 마음을 전합니다. 발송된 편지는 보관함에 영구 보존됩니다.</p>
                      </div>
                      <select
                        value={penpalRecipient}
                        onChange={e => setPenpalRecipient(e.target.value)}
                        className="w-full sm:w-auto px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-rose-300 text-[12px] font-black outline-none cursor-pointer shrink-0"
                      >
                        <option value={TARGET_NAME}>받는 사람: 모하나</option>
                        <option value={MY_NAME}>받는 사람: 정신동 (나에게)</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      value={penpalTitle}
                      onChange={e => setPenpalTitle(e.target.value)}
                      placeholder="편지 제목을 입력하세요..."
                      className="w-full px-4 py-3 rounded-xl text-[13px] font-black bg-black/40 border border-white/10 text-white outline-none focus:border-rose-400 select-text"
                    />

                    <textarea
                      rows={6}
                      value={penpalContent}
                      onChange={e => setPenpalContent(e.target.value)}
                      placeholder="진솔하고 뜨거운 편지 본문을 적어주세요..."
                      className="w-full p-4 rounded-xl text-[12.5px] font-medium leading-relaxed bg-black/40 border border-white/10 text-white outline-none resize-none focus:border-rose-400 select-text"
                    />

                    <div className="flex flex-wrap gap-2 justify-end pt-1">
                      <button
                        onClick={() => setSelectedPenpalPreview({ title: penpalTitle, content: penpalContent, sender: MY_NAME, created_at: new Date().toISOString() })}
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[12px] transition-colors cursor-pointer"
                      >
                        발송 전 미리보기
                      </button>
                      <button
                        onClick={handleSendPenpal}
                        className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-[12.5px] shadow-sm cursor-pointer active:scale-95 transition-all"
                      >
                        편지 암호화 발송 🚀
                      </button>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6 rounded-[24px] bg-slate-800/40 border border-white/10 flex flex-col gap-3">
                    <div className="flex justify-between items-center pb-2 border-b border-white/10">
                      <h4 className="text-[14px] font-black text-white flex items-center gap-2">
                        <span>📜 주고받은 펜팔 서신 목록</span>
                        <span className="text-[11px] font-mono text-rose-400">({penpalList.length}통)</span>
                      </h4>
                      <button onClick={fetchPenpalLetters} className="text-[11px] text-slate-400 hover:text-white cursor-pointer font-bold shrink-0">
                        새로고침 ⟳
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[300px] overflow-y-auto hide-scrollbar pr-1">
                      {penpalList.length === 0 ? (
                        <p className="py-8 text-center text-slate-500 text-[12px]">아직 주고받은 편지가 없습니다.</p>
                      ) : (
                        penpalList.map(letter => {
                          const isFromMe = letter.sender === MY_NAME;
                          return (
                            <div key={letter.id} className="p-3.5 rounded-xl bg-black/40 border border-white/5 hover:border-white/15 flex items-center justify-between gap-3 transition-colors">
                              <div className="flex flex-col min-w-0 flex-1 cursor-pointer" onClick={() => setSelectedPenpalPreview(letter)}>
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black shrink-0 ${isFromMe ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                                    {isFromMe ? '보낸 편지' : '💌 모하나 답장'}
                                  </span>
                                  <span className="text-[13px] font-black text-white truncate">{letter.title}</span>
                                  {letter.is_read && <span className="text-[9.5px] font-mono text-slate-500 shrink-0">[읽음]</span>}
                                </div>
                                <span className="text-[10px] text-slate-500 mt-1 font-mono">
                                  {new Date(letter.created_at).toLocaleString('ko-KR')}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => setSelectedPenpalPreview(letter)}
                                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-bold cursor-pointer"
                                >
                                  열람
                                </button>
                                {isFromMe && (
                                  <button
                                    onClick={() => handleRevokePenpal(letter.id)}
                                    className="px-2.5 py-1 rounded-lg bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800/60 text-[11px] font-bold cursor-pointer"
                                  >
                                    회수
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* [TAB 3] 5단계 서약 관리 */}
              {adminTab === 'event' && (
                <div className="space-y-4 w-full animate-fade-in-up">
                  <div className="p-4 sm:p-6 rounded-[24px] bg-gradient-to-br from-rose-950/40 to-slate-900/60 border border-rose-500/20 flex flex-col gap-4">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 px-1">
                      <span className="text-[15px] sm:text-[16px] font-black text-white flex items-center gap-2">🔥 5단계 사랑의 서약 관리</span>
                      <span className="text-[10px] w-max text-rose-300 font-bold bg-rose-500/20 px-3 py-1 rounded-full border border-rose-500/30">모하나 기기 실시간 대사 동기화</span>
                    </div>
                    <p className="text-[12px] sm:text-[13px] text-slate-300 leading-relaxed px-1 break-keep">
                      모하나의 화면을 압도하며 입술과 심장, 영혼을 하나로 묶는 5단계 사랑의 서약을 가동합니다.
                    </p>

                    <div className="flex flex-col gap-2 bg-black/30 p-3.5 sm:p-4 rounded-xl border border-white/5 mt-1">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-1 gap-2">
                        <span className="text-[12px] font-black text-rose-300">✍️ 5단계 서약 대사 프리셋 선택</span>
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => setEventDialogs([...MARITAL_COVENANT_DIALOGS])} className="text-[10.5px] font-bold text-amber-300 hover:text-white px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 transition-colors border border-amber-500/30 cursor-pointer">
                            연인 순애보
                          </button>
                          <button onClick={() => setEventDialogs([...DEFAULT_KAMASUTRA_DIALOGS])} className="text-[10.5px] font-bold text-slate-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/10 cursor-pointer">
                            1단계 (로맨틱)
                          </button>
                          <button onClick={() => setEventDialogs([...DOMINANT_LUST_DIALOGS])} className="text-[10.5px] font-bold text-rose-300 hover:text-white px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 transition-colors border border-rose-500/30 cursor-pointer">
                            2단계 (지배적)
                          </button>
                          <button onClick={handleLoadCustomDialogs} className="text-[10.5px] font-black text-red-300 hover:text-white px-2.5 py-1 rounded-lg bg-red-900/40 hover:bg-red-900/60 transition-colors border border-red-500/50 cursor-pointer shadow-[0_0_8px_rgba(220,38,38,0.5)]">
                            3단계 (극치/직접입력)
                          </button>
                          <button onClick={() => setEventDialogs([...FETISH_FANTASY_DIALOGS])} className="text-[10.5px] font-black text-fuchsia-300 hover:text-white px-2.5 py-1 rounded-lg bg-fuchsia-900/50 hover:bg-fuchsia-800/70 transition-colors border border-fuchsia-500/60 cursor-pointer shadow-[0_0_12px_rgba(217,70,239,0.5)]">
                            🔞 4단계 (구속·복종 판타지)
                          </button>
                          <button onClick={() => setEventDialogs([...RAW_INSTINCT_DIALOGS])} className="text-[10.5px] font-black text-rose-200 hover:text-white px-2.5 py-1 rounded-lg bg-rose-700/70 hover:bg-rose-600 transition-colors border border-rose-400/60 cursor-pointer shadow-[0_0_12px_rgba(244,63,94,0.6)]">
                            🔥 5단계 (노골적 본능)
                          </button>
                        </div>
                      </div>

                      {eventDialogs.map((dlg, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <span className="text-[11px] font-black text-rose-400 shrink-0 w-11">Step {idx + 1}</span>
                          <input
                            type="text"
                            value={dlg}
                            onChange={(e) => {
                              const updated = [...eventDialogs];
                              updated[idx] = e.target.value;
                              setEventDialogs(updated);
                            }}
                            className="flex-1 min-w-0 px-3 py-2 rounded-lg text-[12px] font-bold bg-black/50 border border-white/10 text-white outline-none focus:border-rose-400 select-text"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-1">
                      <button onClick={startTestMode} className="py-3 px-2 rounded-xl font-bold text-[11.5px] sm:text-[12px] bg-black/30 border border-white/10 text-white hover:bg-white/10 transition-colors cursor-pointer text-center">내 폰 미리보기</button>
                      <button
                        onClick={() => {
                          setShowAdminModal(false);
                          setActiveScreen('secretChat');
                        }}
                        className="py-3 px-2 rounded-xl bg-rose-700/80 hover:bg-rose-700 text-white font-black text-[11.5px] sm:text-[12px] shadow-sm transition-all cursor-pointer text-center"
                      >
                        💬 채팅 입장
                      </button>
                      <button onClick={toggleEventStatus} className={`py-3 px-2 rounded-xl text-white font-black text-[11.5px] sm:text-[12px] shadow-[0_0_20px_rgba(244,63,94,0.3)] transition-all cursor-pointer text-center ${isEventOpen ? 'bg-amber-600 hover:bg-amber-700' : 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500'}`}>
                        {isEventOpen ? '⚠️ 발동 중지' : '🚀 서약 가동'}
                      </button>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6 rounded-[24px] bg-slate-800/50 border border-white/10 flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1 px-1 mb-1">
                      <span className="text-[14.5px] sm:text-[15px] font-black text-white">💌 봉인된 진심 (실링 왁스 편지)</span>
                      <span className="text-[11px] text-rose-400 font-bold">실전 발송 시 모하나 기기 왁스 봉투 직행</span>
                    </div>

                    <input
                      type="text"
                      value={customLetterTitle}
                      onChange={e => setCustomLetterTitle(e.target.value)}
                      placeholder="편지 제목..."
                      className="w-full px-4 py-3.5 rounded-xl text-[13.5px] font-black outline-none border bg-black/40 border-white/10 text-white focus:border-rose-400 select-text"
                    />

                    <textarea
                      value={customLetterBody}
                      onChange={e => setCustomLetterBody(e.target.value)}
                      rows={6}
                      placeholder="깊은 편지 내용..."
                      className="w-full p-4 rounded-xl text-[13px] font-medium leading-[1.8] outline-none resize-none border bg-black/40 border-white/10 text-white focus:border-rose-400 select-text"
                    />

                    <button
                      onClick={handleSaveDialogsAndLetter}
                      className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-black text-[13px] rounded-xl shadow-md active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      💾 수정한 서약 & 편지 클라우드 동기화 저장
                    </button>

                    <div className="grid grid-cols-3 gap-2 mt-1">
                      <button onClick={handleSendCustomLetter} className="py-3 rounded-xl bg-gradient-to-r from-rose-700 to-red-600 hover:from-rose-600 text-white font-black text-[11.5px] sm:text-[12px] shadow-[0_0_15px_rgba(244,63,94,0.4)] transition-all cursor-pointer">
                        실전 발송 🚀
                      </button>
                      <button onClick={handleTestSendToMe} className="py-3 rounded-xl bg-slate-700 text-white font-bold text-[11.5px] sm:text-[12px] shadow-sm hover:bg-slate-600 transition-colors cursor-pointer">미리보기</button>
                      <button onClick={handleResetLetter} className="py-3 rounded-xl font-bold text-[11.5px] sm:text-[12px] transition-colors border border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 cursor-pointer">편지 회수</button>
                    </div>
                  </div>
                </div>
              )}

              {/* [TAB 4] 실시간 교감 관제실 */}
              {adminTab === 'monitoring' && (
                <div className="space-y-4 w-full animate-fade-in-up">
                  <div className="p-4 sm:p-5 rounded-2xl bg-rose-950/20 border border-rose-500/20 flex flex-col gap-2 w-full">
                    <span className="text-[11px] font-black uppercase tracking-widest text-rose-400 flex items-center gap-1.5">
                      💖 내 연인 모하나 실시간 교감 관제실
                    </span>
                    {mohanaActivity ? (
                      <div className="mt-1">
                        <div className="flex items-center gap-1.5 text-rose-400 font-bold text-[12.5px] mb-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
                          <span>실시간 접속 및 교감 중 ({mohanaActivity.lastSeen})</span>
                        </div>
                        <p className="text-[15px] font-black text-white">현재 머무는 위치: <span className="text-rose-300">{getPageName(mohanaActivity.lastPage)}</span></p>
                      </div>
                    ) : (
                      <p className="text-[12.5px] font-bold text-slate-500 mt-1">최근 10분간 활동이 없습니다.</p>
                    )}
                  </div>

                  {/* ★ 김수연 실시간 접속 확인 전용 카드 */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-sky-950/20 border border-sky-500/20 flex flex-col gap-2 w-full">
                    <span className="text-[11px] font-black uppercase tracking-widest text-sky-400 flex items-center gap-1.5">
                      📡 김수연 실시간 접속 확인
                    </span>
                    {suyeonActivity ? (
                      <div className="mt-1">
                        <div className="flex items-center gap-1.5 text-sky-400 font-bold text-[12.5px] mb-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-500 animate-ping shrink-0" />
                          <span>실시간 접속 중 ({suyeonActivity.lastSeen})</span>
                        </div>
                        <p className="text-[15px] font-black text-white">
                          현재 머무는 위치: <span className="text-sky-300">{getPageName(suyeonActivity.lastPage)}</span>
                        </p>
                      </div>
                    ) : (
                      <p className="text-[12.5px] font-bold text-slate-500 mt-1">최근 10분간 접속 기록이 없습니다.</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-3">
                    {/* 대상자 필터 (전체 / 모하나 / 김수연) */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'ALL', label: '전체 대상' },
                        { id: TARGET_NAME, label: '💋 모하나만' },
                        { id: '김수연', label: '📡 김수연만' }
                      ].map(u => (
                        <button
                          key={u.id}
                          onClick={() => setLogUserFilter(u.id)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            logUserFilter === u.id
                              ? u.id === '김수연'
                                ? 'bg-sky-500 text-white'
                                : 'bg-rose-500 text-white'
                              : 'border border-white/10 text-slate-400 bg-white/5'
                          }`}
                        >
                          {u.label}
                        </button>
                      ))}
                    </div>

                    {/* 활동 유형 필터 */}
                    <div className="flex flex-wrap gap-1.5">
                      {['ALL', 'WRITE', '목장', 'QT', '예배', '간증'].map(f => (
                        <button key={f} onClick={() => setLogFilter(f)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${logFilter === f ? 'bg-white text-black' : 'border border-white/10 text-slate-400 bg-white/5'}`}>
                          {f === 'WRITE' ? '📝 작성글/교감만' : f}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/50 overflow-hidden max-h-[300px] overflow-y-auto hide-scrollbar">
                      <div className="divide-y divide-white/5">
                        {filteredLogs.length === 0 ? (
                          <p className="py-10 text-center text-[12px] font-medium text-slate-500">기록된 활동이 없습니다.</p>
                        ) : (
                          filteredLogs.map(log => {
                            const isWrite = log.action_type === 'write';
                            const isSuyeonLog = log.user_name === '김수연';
                            return (
                              <div key={log.id} className="p-3.5 flex flex-col gap-1.5 w-full hover:bg-white/5 transition-colors">
                                <div className="flex justify-between items-center gap-2 w-full">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 border ${
                                        isSuyeonLog
                                          ? 'bg-sky-500/10 border-sky-500/20 text-sky-400'
                                          : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                                      }`}
                                    >
                                      {isSuyeonLog ? '📡 김수연' : '💋 모하나'}
                                    </span>
                                    <span className="text-[12.5px] font-black text-slate-200 truncate">
                                      {isWrite ? '작성/응답 ✍️' : '머무름 ✨'} {getPageName(log.page_visited)}
                                    </span>
                                  </div>
                                  <span className="text-[10.5px] font-bold text-slate-500 shrink-0">
                                    {log.created_at ? new Date(log.created_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : ''}
                                  </span>
                                </div>
                                {log.action_detail && (
                                  <p
                                    className={`text-[11.5px] font-medium leading-[1.6] text-slate-400 pl-2.5 border-l-2 mt-1 break-keep ${
                                      isSuyeonLog ? 'border-sky-500/40' : 'border-rose-500/40'
                                    }`}
                                  >
                                    {decryptSecret(log.action_detail)}
                                  </p>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl border bg-slate-800/50 border-white/10 flex flex-col gap-3 w-full">
                    <span className="text-[13px] font-black text-white">다이렉트 온기 주입</span>
                    <select value={injectionType} onChange={e => setInjectionType(e.target.value)} className="w-full p-3 rounded-xl text-[12.5px] font-bold outline-none border bg-black/40 border-white/10 text-white focus:border-rose-400 cursor-pointer">
                      <option value="prayer">기도 보관함 (익명 기도)</option>
                      <option value="thanks">감사 일기 (익명 감사)</option>
                      <option value="idle_msg">여백의 시간 (3분 멈춤 멘트)</option>
                    </select>
                    <textarea value={injectionText} onChange={e => setInjectionText(e.target.value)} placeholder="주입할 은밀한 문장..." rows={3} className="w-full p-3 rounded-xl text-[12.5px] leading-[1.7] outline-none resize-none border bg-black/40 border-white/10 text-white focus:border-rose-400 select-text" />
                    <button onClick={handleSendInjection} className="w-full py-3.5 mt-1 rounded-xl bg-white text-slate-900 font-black text-[12.5px] shadow-sm active:scale-95 transition-transform cursor-pointer">
                      조용히 주입하기
                    </button>
                  </div>
                </div>
              )}

              {/* [TAB 5] 시크릿 체위 연구소 + 실전 판타지/복종 지령 컨트롤러 */}
              {adminTab === 'positionLab' && (
                <div className="w-full space-y-5 animate-fade-in-up">
                  <div className="p-4 sm:p-6 rounded-[24px] bg-gradient-to-br from-rose-950/70 via-[#120914] to-slate-950 border border-rose-500/40 shadow-[0_0_35px_rgba(225,29,72,0.25)] space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-rose-500/20 pb-3">
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono font-black uppercase tracking-widest text-rose-400 block">
                          COUPLE EROTIC FANTASY & POSITION COMMANDER
                        </span>
                        <h3 className="text-[15.5px] sm:text-[16px] font-black text-white mt-0.5 break-keep">
                          🔞 오늘 밤 실전 체위 · 복종 지령 컨트롤러
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={handleSpinFantasyRoulette}
                        className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-rose-600 hover:from-fuchsia-500 hover:to-rose-500 text-white text-[11.5px] font-black shadow-[0_0_15px_rgba(217,70,239,0.5)] cursor-pointer active:scale-95 transition-all shrink-0"
                      >
                        🎲 오늘 밤 랜덤 체위·플레이 뽑기
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {FANTASY_MISSION_PRESETS.map((preset) => {
                        const isSel = selectedFantasyPreset?.id === preset.id;
                        return (
                          <div
                            key={preset.id}
                            onClick={() => {
                              setSelectedFantasyPreset(preset);
                              setCustomMissionPose(preset.pose);
                              setCustomMissionCommand(preset.desc);
                            }}
                            className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col gap-1 min-w-0 ${
                              isSel
                                ? 'bg-rose-900/40 border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.35)] ring-1 ring-rose-400'
                                : 'bg-black/40 border-white/10 hover:border-rose-500/40'
                            }`}
                          >
                            <span className="text-[10px] font-black text-rose-300 truncate">{preset.badge}</span>
                            <span className="text-[12.5px] font-black text-white truncate">{preset.title}</span>
                            <span className="text-[10.5px] text-slate-400 truncate">{preset.pose}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5 bg-black/50 p-3.5 sm:p-4 rounded-2xl border border-rose-500/20">
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-black text-rose-300">
                          📌 요구할 체위 및 준비 자세 (자유롭게 수정 가능)
                        </label>
                        <input
                          type="text"
                          value={customMissionPose}
                          onChange={(e) => setCustomMissionPose(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-slate-900/90 border border-white/15 text-white text-[12.5px] font-bold outline-none focus:border-rose-400 select-text"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-black text-rose-300">
                          🔥 모하나에게 내릴 은밀하고 자극적인 지령 문구
                        </label>
                        <textarea
                          rows={3}
                          value={customMissionCommand}
                          onChange={(e) => setCustomMissionCommand(e.target.value)}
                          className="w-full p-3.5 rounded-xl bg-slate-900/90 border border-white/15 text-white text-[12.5px] leading-relaxed font-medium outline-none resize-none focus:border-rose-400 select-text"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleDispatchFantasyMission}
                          className="py-3 px-4 rounded-xl bg-gradient-to-r from-rose-600 via-red-600 to-fuchsia-700 hover:from-rose-500 hover:to-fuchsia-600 text-white font-black text-[12px] shadow-[0_0_25px_rgba(225,29,72,0.5)] cursor-pointer active:scale-95 transition-all"
                        >
                          🚀 실전 지령 즉시 발동
                        </button>
                        <button
                          type="button"
                          onClick={handleRevokeFantasyMission}
                          className="py-3 px-4 rounded-xl bg-amber-600/90 hover:bg-amber-500 text-white font-black text-[12px] cursor-pointer active:scale-95 transition-all"
                        >
                          ⏹️ 발동 지령 즉시 회수
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPenpalTitle(`[오늘 밤의 비밀 지령] ${selectedFantasyPreset.title}`);
                            setPenpalContent(`📌 준비 자세: ${customMissionPose}\n\n${customMissionCommand}`);
                            setCustomLetterTitle(`[오늘 밤의 비밀 지령] ${selectedFantasyPreset.title}`);
                            setCustomLetterBody(`📌 준비 자세: ${customMissionPose}\n\n${customMissionCommand}`);
                            alert('💌 이 지령 내용이 [실링 왁스 비밀 편지]와 [펜팔 편지] 본문에 즉시 복사되었습니다!');
                          }}
                          className="py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-rose-200 font-bold text-[12px] cursor-pointer transition-all"
                        >
                          💌 이 지령을 실링 왁스 편지로도 보내기
                        </button>
                      </div>
                    </div>
                  </div>

                  <PositionLab currentUserName={currentUserName} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 펜팔 편지 미리보기 모달 */}
      {selectedPenpalPreview && isPrivileged && (
        <div className="fixed inset-0 z-[100000] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 select-none animate-fade-in">
          <div className="w-full max-w-[420px] rounded-[28px] bg-[#FFFDF9] text-slate-800 p-6 shadow-2xl border border-amber-200/80 flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-amber-100 pb-2.5">
              <span className="text-[11px] font-serif font-black text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded">
                From. {selectedPenpalPreview.sender}
              </span>
              <button onClick={() => setSelectedPenpalPreview(null)} className="text-slate-400 hover:text-slate-800 font-bold text-xs cursor-pointer">✕ 닫기</button>
            </div>
            <h3 className="text-[17px] font-serif font-black text-slate-900 leading-snug break-keep">{selectedPenpalPreview.title}</h3>
            <div className="text-[13px] leading-[1.9] font-serif text-slate-700 whitespace-pre-wrap max-h-[300px] overflow-y-auto hide-scrollbar font-bold break-keep">
              {selectedPenpalPreview.content}
            </div>
            <button
              onClick={() => setSelectedPenpalPreview(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-bold text-[12px] transition-colors cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* 실링 왁스 비밀 편지 게이트 */}
      {showLetterEnvelope && isPrivileged && (
        <div
          className="fixed inset-0 z-[99990] w-full h-full flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl select-none animate-fade-in"
          onClick={envelopeState === 'open' ? handleCloseEnvelope : undefined}
        >
          <div className="relative w-full max-w-[380px] flex flex-col items-center" onClick={e => e.stopPropagation()}>
            {envelopeState !== 'open' ? (
              <div
                onClick={handleOpenEnvelope}
                className="w-full aspect-[4/3] rounded-[28px] bg-[#E8DDD1] shadow-[0_25px_60px_rgba(0,0,0,0.6)] border border-[#D5C6B6] relative overflow-hidden flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all group"
              >
                <div className="absolute inset-0 pointer-events-none">
                  <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 400 300">
                    <polygon points="0,300 200,160 400,300" fill="#DFCDBB" opacity="0.6" />
                    <polygon points="0,0 160,150 0,300" fill="#E2D4C4" opacity="0.4" />
                    <polygon points="400,0 240,150 400,300" fill="#E2D4C4" opacity="0.4" />
                    <polygon points="0,0 200,155 400,0" fill="#D8C5B2" />
                  </svg>
                </div>

                <div className="relative z-20 w-24 h-24 rounded-full flex flex-col items-center justify-center transition-all duration-500 animate-pulse group-hover:scale-105">
                  <div className="relative w-20 h-20 rounded-full flex items-center justify-center shadow-[0_12px_28px_rgba(153,27,27,0.5),inset_0_2px_4px_rgba(255,255,255,0.4),inset_0_-4px_6px_rgba(0,0,0,0.45)] bg-gradient-to-br from-[#A81C1C] via-[#881313] to-[#580B0B] border-2 border-[#B91C1C]/40 pointer-events-none">
                    <div className="flex flex-col items-center justify-center text-center text-[#FDE68A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                      <span className="font-serif text-[11px] font-black tracking-widest leading-tight">ONE</span>
                      <span className="text-[8px] tracking-tighter opacity-80 mt-0.5">FOREVER</span>
                    </div>
                  </div>
                </div>

                <div className="absolute bottom-4 inset-x-3 text-center pointer-events-none">
                  <span className="inline-block text-[11px] sm:text-[11.5px] font-black text-white bg-black/50 px-4 py-1.5 rounded-full backdrop-blur-md shadow-md animate-pulse">
                    왁스를 터치해 사랑스런 신동이의 편지를 열어봐
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-full rounded-[32px] bg-[#FFFDF9] text-slate-800 p-6 sm:p-7 shadow-[0_30px_70px_rgba(0,0,0,0.6)] border border-amber-200/80 flex flex-col gap-4 animate-fade-in-up max-h-[85vh] overflow-y-auto hide-scrollbar">
                <div className="flex items-center justify-between border-b border-amber-150 pb-3">
                  <span className="text-[11.5px] font-serif font-black tracking-widest text-amber-900 bg-amber-100/90 px-3 py-1 rounded-md uppercase">
                    From. 너의 사랑 신동
                  </span>
                  <span className="text-[11px] font-bold text-rose-600">사랑의 펜팔 편지</span>
                </div>

                <h3 className="text-[18px] font-serif font-black text-slate-900 mt-1 leading-snug break-keep">
                  {receivedLetter.title || customLetterTitle}
                </h3>

                <div className="py-2 text-[14px] leading-[1.95] font-serif text-slate-800 font-bold whitespace-pre-wrap max-h-[260px] overflow-y-auto hide-scrollbar break-keep">
                  {receivedLetter.content || customLetterBody}
                </div>

                {showReplyForm ? (
                  <div className="flex flex-col gap-2 pt-2 border-t border-amber-150 animate-fade-in">
                    <span className="text-[11px] font-bold text-rose-600">💌 신동이에게 보낼 답장 쓰기</span>
                    <textarea
                      rows={4}
                      value={replyContent}
                      onChange={e => setReplyContent(e.target.value)}
                      placeholder="신동이에게 전할 진심을 적어줘..."
                      className="w-full p-3 rounded-xl text-[12.5px] font-medium leading-relaxed bg-amber-50/50 border border-amber-200 outline-none text-slate-900 resize-none select-text"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowReplyForm(false)}
                        className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold text-[12px] cursor-pointer"
                      >
                        취소
                      </button>
                      <button
                        onClick={handleSendReplyFromMohana}
                        className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-[12px] cursor-pointer shadow-sm active:scale-95 transition-all"
                      >
                        답장 발송하기 🚀
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 pt-2 border-t border-amber-100">
                    <button
                      onClick={() => setShowReplyForm(true)}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 text-white text-[13px] font-black shadow-md active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>✍️</span> 지금 답장 편지 쓰기
                    </button>
                    <button
                      onClick={handleCloseEnvelope}
                      className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12px] font-bold transition-colors cursor-pointer text-center"
                    >
                      소중히 가슴에 품을게 (닫기)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 사랑의 서약 게이트 */}
      {showLovePopup && (isTargetMohana || (isTestMode && isOwnerJeongShinDong)) && (
        <div
          className="fixed inset-0 z-[9999] w-full h-[100dvh] bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#881337] backdrop-blur-3xl flex flex-col items-center justify-center cursor-pointer transition-opacity duration-1000 select-none overflow-y-auto py-10"
          onClick={!hasStartedAudio ? handleFirstTouchPlayAudio : handleBackgroundClick}
        >
          {isTestMode && (
            <div className="absolute top-6 text-rose-300 font-black text-[10.5px] tracking-widest uppercase animate-pulse px-3.5 py-1 border border-rose-400/40 rounded-full bg-rose-500/20 shadow-sm">
              [ 서약 시뮬레이션 ]
            </div>
          )}

          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-[20%] left-[10%] w-[60vw] h-[60vw] rounded-full bg-rose-600/20 blur-[90px] animate-pulse" />
            <div className="absolute bottom-[20%] right-[10%] w-[70vw] h-[70vw] rounded-full bg-amber-600/20 blur-[100px] animate-pulse" style={{ animationDelay: '2s' }} />
          </div>

          {!hasStartedAudio ? (
            <div className="flex flex-col items-center justify-center gap-6 text-center px-5 w-full max-w-[400px] animate-fade-in relative z-10">
              <IconGlowHeart />
              <div className="flex flex-col gap-3 mt-2">
                <h2 className="text-[20px] sm:text-[23px] font-black text-white leading-[1.6] break-keep drop-shadow-md">
                  이 깊은 밤,<br />
                  <span className="text-rose-400">영혼과 육체의 온전한 서약</span>이 도착했어.
                </h2>
                <div className="mt-8 flex flex-col items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400 animate-ping mb-1" />
                  <span className="text-[14px] font-black text-rose-200 tracking-widest animate-pulse">
                    화면을 터치해
                  </span>
                  <span className="text-[11.5px] font-bold text-rose-300/70 tracking-wider">
                    몸 안 깊숙이 밀려드는 숨결을 느껴봐
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-6 text-center px-5 w-full max-w-[400px] relative z-10">
              {popupStep >= 0 && popupStep < eventDialogs.length && (
                <IconBigHeart
                  onClick={(e) => {
                    e.stopPropagation();
                    if (navigator.vibrate) navigator.vibrate([100, 200, 150, 400]);
                  }}
                />
              )}
              <div className="min-h-[160px] flex flex-col items-center justify-center w-full px-2">
                {eventDialogs.map((dlgText, dIdx) =>
                  popupStep === dIdx && (
                    <h2 key={dIdx} className="text-[20px] sm:text-[24px] font-black text-white leading-[1.7] break-keep animate-fade-in-up drop-shadow-md whitespace-pre-wrap">
                      {dlgText}
                    </h2>
                  )
                )}

                {popupStep === eventDialogs.length && (
                  <div className="flex flex-col items-center w-full animate-fade-in px-1" onClick={(e) => e.stopPropagation()}>
                    <h2 className="text-[20px] sm:text-[25px] font-black text-rose-400 leading-[1.6] break-keep mb-7 text-center drop-shadow-lg">
                      내 연인 모하나, 똑바로 들어.<br />나랑 평생 뜨겁게 사랑하자.<br />
                      <span className="text-white text-[18px] sm:text-[21px] block mt-2 font-black">내 모든 밤과 살결, 영혼은 전부 네 거야.</span>
                    </h2>

                    <div className="flex flex-col gap-3 w-full max-w-[340px]">
                      <button
                        onClick={handleAccept}
                        className="w-full py-3.5 px-4 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white rounded-full font-black text-[14.5px] sm:text-[15.5px] shadow-[0_0_35px_rgba(244,63,94,0.6)] active:scale-95 transition-all cursor-pointer text-center flex items-center justify-center gap-2"
                      >
                        <span>🔥</span> 응, 신동이 품 안에서 남김없이 엉킬래
                      </button>

                      <a
                        href="tel:01030258582"
                        onClick={() => {
                          if (acousticRef.current) {
                            acousticRef.current.pause();
                            acousticRef.current.currentTime = 0;
                          }
                          if (!isTestMode) sessionStorage.setItem('love_popup_shown', 'true');
                          setShowLovePopup(false);
                          setIsTestMode(false);
                          setHasStartedAudio(false);
                        }}
                        className="w-full py-3.5 px-4 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-900 hover:to-black text-white rounded-full font-black text-[13.5px] sm:text-[14px] shadow-[0_0_20px_rgba(244,63,94,0.5)] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer text-center border border-white/10"
                      >
                        <IconPhone className="w-4 h-4 shrink-0" /> 지금 당장 숨소리 들려줘 (전화걸기)
                      </a>

                      <button
                        onClick={handleDecline}
                        className="w-full py-2.5 mt-0.5 bg-transparent text-slate-400 hover:text-white rounded-full font-bold text-[12.5px] active:scale-95 transition-all cursor-pointer"
                      >
                        조금만 더 애태워줄게 (닫기)
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {popupStep < eventDialogs.length && (
                <div className="fixed bottom-6 inset-x-0 flex justify-center pointer-events-none">
                  <span className="text-[11.5px] font-black text-white/60 animate-pulse tracking-widest bg-black/40 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10">
                    화면을 터치해서 다음으로 넘어가
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 🛡️ [철통 보안] 오직 연인에게만 오디오 태그 마운트 */}
      {isPrivileged && (
        <>
          <audio
            ref={acousticRef}
            src="/video/lovely.mp4"
            preload="auto"
            loop
            playsInline
            style={{ display: 'none' }}
          />

          {customTexts.voice_url && (
            <audio
              ref={voiceRef}
              src={customTexts.voice_url}
              preload="auto"
              playsInline
              style={{ display: 'none' }}
            />
          )}
        </>
      )}
    </>
  );
}