// src/pages/HaesungLounge.js
// 해성교회 학생부(1419 하이틴 아지트) · 청년부(2030 딥-라운지) v2
// - Discord 'Living Room' + Instagram Notes 실시간 접속자 & 20자 상태 말풍선 & 1탭 찌르기(Boop)
// - 4~6인 단짝 스쿼드 불꽃 스트릭 & 친구 깨우기
// - 워십 잼(실시간 탄막 · 오디오모드 · 수면타이머 · 9:16 인스타 스토리 찬양카드) + 찬양팀 콘티 랩(본당 자막 스튜디오 1클릭 전송)
// - LIVE 아지트 드롭인 방 3종 (2AM 익명 촛불 합심기도실 + 영적5종세트 자동체크 · 뽀모도로 공부방 · 새벽 수다방)
// - Partiful 스타일 번개·크루 RSVP + 1020 밸런스 게임 A vs B 진영 대결 + 스토리 + 릴스/피드 + 말씀 DROP + 월간 Spiritual Wrapped
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Moon,
  Plus,
  Send,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Video,
  Home,
  Flame,
  Music,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  WorshipJamAndContiLab,
  LiveAgitRoomPanel,
  PartifulCrewAndBalanceHub,
  SquadFlameStrip,
  SpiritualWrappedModal,
  getLocalTodayYmd,
  parseYoutubeVideoId
} from '../components/LoungeInteractiveModules';

const LOUNGE_STORAGE_PREFIX = 'haesung_lounge_v2_state_';
const LOUNGE_TABLE = 'haesung_lounge_items';
const LOUNGE_RT_PREFIX = 'haesung_lounge_live_v2_';

const STUDENT_BOOP_PRESETS = [
  { id: 'cheer', label: '응원 찌르기', msg: '오늘도 화이팅! 힘내라고 찔렀어요' },
  { id: 'pray', label: '기도 불꽃', msg: '지금 잠깐 네 생각나서 축복 기도 보냈어' },
  { id: 'snack', label: '야식·떡볶이 콜?', msg: '출출한데 야자 끝나고 수다방에서 얘기하자' },
  { id: 'study', label: '25분 같이 공부', msg: '뽀모도로 공부방 켜놨어! 25분만 같이 집중하자' }
];

const YOUTH_BLESS_PRESETS = [
  { id: 'pray', label: '짧은 중보', msg: '오늘 하루 평안하고 지혜롭길 잠깐 기도했어요.' },
  { id: 'work', label: '퇴근길 응원', msg: '오늘도 일터·학교에서 정말 수고 많으셨어요.' },
  { id: 'coffee', label: '주일 커피 한 잔', msg: '이번 주일 예배 끝나고 잠깐 커피 한 잔 해요!' },
  { id: 'word', label: '말씀 힘내세요', msg: '세상의 속도에 흔들리지 않는 한 주 되시길 응원합니다.' }
];

const YOUTH_STATUS_CHIPS = ['퇴근길 찬양', '야근·집중중', '카페 QT', '취준·이직준비', '잠시 휴식중'];
const STUDENT_STATUS_CHIPS = ['시험 벼락치기 중', '야자 끝! 찬양중', '수행평가 살려줘', '기도 필요해요'];

const LOUNGE_MOCK_IDS = new Set([
  'st_y1', 'st_y2', 'st_y3', 'st_s1', 'st_s2', 'st_s3',
  'song_y1', 'song_y2', 'song_y3', 'song_s1', 'song_s2',
  'pr_y1', 'pr_y2', 'pr_s1', 'pr_s2',
  'cr_y1', 'cr_y2', 'cr_s1', 'cr_s2',
  'pl_y1', 'pl_s1',
  'dr_y1', 'dr_y2', 'dr_s1', 'dr_s2',
  'pt_y1', 'pt_s1',
  'ch_y1', 'ch_s1'
]);
const LOUNGE_MOCK_NAMES = new Set(['김서연', '박준혁', '최하은', '이지은', '이도현', '이민수', '정유진']);

function getInitialDataForDept() {
  return {
    stories: [],
    songs: [],
    prayers: [],
    crews: [],
    polls: [],
    drops: [],
    posts: [],
    chat: [],
    checkins: []
  };
}

function sanitizeLoungeState(rawState) {
  const base = getInitialDataForDept();
  if (!rawState || typeof rawState !== 'object') return base;
  const cleanArr = (arr) => (Array.isArray(arr) ? arr.filter((it) => it && !LOUNGE_MOCK_IDS.has(it.id)) : []);
  return {
    ...base,
    ...rawState,
    stories: cleanArr(rawState.stories),
    songs: cleanArr(rawState.songs),
    prayers: cleanArr(rawState.prayers),
    crews: cleanArr(rawState.crews),
    polls: cleanArr(rawState.polls),
    drops: cleanArr(rawState.drops),
    posts: cleanArr(rawState.posts),
    chat: cleanArr(rawState.chat),
    checkins: Array.isArray(rawState.checkins)
      ? rawState.checkins.filter((nm) => nm && !LOUNGE_MOCK_NAMES.has(nm))
      : []
  };
}

function loadDeptState(dept) {
  try {
    const raw = localStorage.getItem(`${LOUNGE_STORAGE_PREFIX}${dept}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const cleaned = sanitizeLoungeState(parsed);
        localStorage.setItem(`${LOUNGE_STORAGE_PREFIX}${dept}`, JSON.stringify(cleaned));
        return cleaned;
      }
    }
  } catch (_) {}
  return getInitialDataForDept();
}

function saveDeptState(dept, stateObj) {
  try {
    localStorage.setItem(`${LOUNGE_STORAGE_PREFIX}${dept}`, JSON.stringify(stateObj));
  } catch (_) {}
}

export default function HaesungLounge({ isDarkMode = false, onBack }) {
  const authUser = useMemo(() => {
    try {
      const raw = localStorage.getItem('church_auth_user');
      return raw ? JSON.parse(raw) : { name: localStorage.getItem('login_user_name') || '게스트' };
    } catch (_) {
      return { name: '게스트' };
    }
  }, []);
  const userName = authUser?.name || '성도';
  const isAdmin = Boolean(authUser?.isAdmin || authUser?.is_admin || authUser?.role === '운영자' || authUser?.role === '관리자' || authUser?.role === 'admin');

  const [dept, setDept] = useState('student'); // 'student' (1419) | 'youth' (2030)
  const [darkLocal, setDarkLocal] = useState(isDarkMode);
  const [mainTab, setMainTab] = useState('lounge'); // 'lounge' | 'agit' | 'reels' | 'conti'
  const [deptData, setDeptData] = useState(() => loadDeptState('student'));

  // 실시간 Presence (지금 접속 중 + 20자 상태 말풍선) & Broadcast (찌르기 · 탄막 · 뽀모도로 · 실시간 동기화)
  const [myStatusNote, setMyStatusNote] = useState(() => localStorage.getItem('lounge_my_status_note') || '');
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [onlinePeers, setOnlinePeers] = useState([]);
  const [pokeTarget, setPokeTarget] = useState(null);
  const [danmakuList, setDanmakuList] = useState([]);
  const [sharedPomodoro, setSharedPomodoro] = useState(null);

  // 모달들: 스토리 뷰어 · 새 글/릴스/스토리 올리기 · 월간 Wrapped
  const [activeStory, setActiveStory] = useState(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerType, setComposerType] = useState('feed'); // 'feed' | 'reels' | 'story'
  const [compText, setCompText] = useState('');
  const [compTag, setCompTag] = useState('일상나눔');
  const [compYtUrl, setCompYtUrl] = useState('');
  const [compPhotoUrl, setCompPhotoUrl] = useState('');
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [postCommentMap, setPostCommentMap] = useState({});
  const [dropReflection, setDropReflection] = useState('');
  const [activeDropIdx, setActiveDropIdx] = useState(0);
  const [toast, setToast] = useState('');

  const rtChannelRef = useRef(null);
  const photoInputRef = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2400);
  }, []);

  // 부서 전환 시 데이터 로드 + Supabase DB(존재 시) 동기화
  useEffect(() => {
    const localInitial = loadDeptState(dept);
    setDeptData(localInitial);

    let alive = true;
    if (supabase) {
      supabase
        .from(LOUNGE_TABLE)
        .select('payload')
        .eq('dept_key', dept)
        .maybeSingle()
        .then(({ data, error }) => {
          if (!alive || error || !data?.payload) return;
          const merged = sanitizeLoungeState({ ...localInitial, ...data.payload });
          setDeptData(merged);
          saveDeptState(dept, merged);
        })
        .catch(() => {});
    }
    return () => { alive = false; };
  }, [dept]);

  // 상태 변경 시 로컬 + Supabase DB + Realtime Broadcast 동시 반영
  const commitDeptData = useCallback(
    (updater) => {
      setDeptData((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        saveDeptState(dept, next);
        if (supabase) {
          supabase
            .from(LOUNGE_TABLE)
            .upsert({ dept_key: dept, payload: next, updated_at: new Date().toISOString() }, { onConflict: 'dept_key' })
            .then(() => {})
            .catch(() => {});
        }
        try {
          rtChannelRef.current?.send({
            type: 'broadcast',
            event: 'lounge_state_sync',
            payload: { dept, state: next, by: userName }
          });
        } catch (_) {}
        return next;
      });
    },
    [dept, userName]
  );

  // Supabase Realtime: Presence(실시간 접속자 & 말풍선) + Broadcast(찌르기 · 탄막 · 뽀모도로 · 상태동기화)
  useEffect(() => {
    if (!supabase) {
      setOnlinePeers([{ name: userName, note: myStatusNote, online: true }]);
      return undefined;
    }
    const chName = `${LOUNGE_RT_PREFIX}${dept}`;
    const ch = supabase.channel(chName, {
      config: { presence: { key: userName } }
    });

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState();
      const peers = [];
      Object.values(state || {}).forEach((arr) => {
        if (Array.isArray(arr) && arr[0]) {
          peers.push(arr[0]);
        }
      });
      if (!peers.some((p) => p.name === userName)) {
        peers.unshift({ name: userName, note: myStatusNote, online: true });
      }
      setOnlinePeers(peers);
    })
      .on('broadcast', { event: 'lounge_boop' }, ({ payload }) => {
        if (payload?.to === userName) {
          notify(`[${dept === "youth" ? "응원·중보" : "찌르기"}] ${payload.from}님: "${payload.msg}"`);
        }
      })
      .on('broadcast', { event: 'lounge_danmaku' }, ({ payload }) => {
        if (!payload?.text) return;
        const item = { id: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, ...payload };
        setDanmakuList((prev) => [...prev.slice(-10), item]);
        setTimeout(() => {
          setDanmakuList((prev) => prev.filter((x) => x.id !== item.id));
        }, 4200);
      })
      .on('broadcast', { event: 'lounge_pomodoro' }, ({ payload }) => {
        if (payload) setSharedPomodoro(payload);
      })
      .on('broadcast', { event: 'lounge_state_sync' }, ({ payload }) => {
        if (payload?.dept === dept && payload?.state && payload.by !== userName) {
          setDeptData(payload.state);
          saveDeptState(dept, payload.state);
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          ch.track({ name: userName, note: myStatusNote, online: true, joinedAt: Date.now() }).catch(() => {});
        }
      });

    rtChannelRef.current = ch;
    return () => {
      rtChannelRef.current = null;
      supabase.removeChannel(ch);
    };
  }, [dept, userName, myStatusNote, notify]);

  const handleSaveMyNote = () => {
    const clean = noteDraft.trim().slice(0, 22);
    setMyStatusNote(clean);
    localStorage.setItem('lounge_my_status_note', clean);
    setEditingNote(false);
    try {
      rtChannelRef.current?.track({ name: userName, note: clean, online: true, joinedAt: Date.now() });
    } catch (_) {}
    notify(clean ? `상태 말풍선 업데이트: "${clean}"` : '상태 말풍선을 비웠어요.');
  };

  const handleSendPoke = (targetName, msg) => {
    try {
      rtChannelRef.current?.send({
        type: 'broadcast',
        event: 'lounge_boop',
        payload: { from: userName, to: targetName, msg }
      });
    } catch (_) {}
    setPokeTarget(null);
    notify(dept === 'youth' ? `${targetName}님께 짧은 응원·중보를 보냈습니다.` : `${targetName}님에게 찌르기를 보냈어요!`);
  };

  const handleSendDanmaku = (payload) => {
    const item = { id: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, ...payload };
    setDanmakuList((prev) => [...prev.slice(-10), item]);
    setTimeout(() => {
      setDanmakuList((prev) => prev.filter((x) => x.id !== item.id));
    }, 4200);
    try {
      rtChannelRef.current?.send({ type: 'broadcast', event: 'lounge_danmaku', payload });
    } catch (_) {}
  };

  useEffect(() => {
    setCompTag(dept === 'youth' ? '일상·직장' : '일상·학교');
    setActiveDropIdx(0);
  }, [dept]);

  const handleQuickStatusChip = (chipText) => {
    const next = myStatusNote === chipText ? '' : chipText;
    setMyStatusNote(next);
    localStorage.setItem('lounge_my_status_note', next);
    try {
      rtChannelRef.current?.track({ name: userName, note: next, online: true, joinedAt: Date.now() });
    } catch (_) {}
    notify(next ? `오늘의 상태: "${next}"` : '상태 표시를 비웠어요.');
  };

  const handleShareDropReflection = (drop) => {
    const txt = dropReflection.trim();
    if (!txt) return notify('오늘 말씀에 대한 한 줄 적용을 적어주세요.');
    commitDeptData((prev) => ({
      ...prev,
      posts: [
        {
          id: `pt_dr_${Date.now()}`,
          type: 'feed',
          author: userName,
          tag: `말씀적용 · ${drop?.ref || '묵상'}`,
          text: txt,
          mediaUrl: '',
          youtubeUrl: '',
          likes: [userName],
          comments: [],
          createdAt: '방금 전'
        },
        ...(prev.posts || [])
      ]
    }));
    setDropReflection('');
    notify('말씀 한 줄 적용이 2030 라운지 피드에 공유되었습니다.');
  };

  const handleWorshipCheckIn = () => {
    const already = (deptData.checkins || []).includes(userName);
    if (already) return notify(dept === 'youth' ? '오늘 주일·라운지 체크인을 이미 완료했습니다.' : '오늘 출석 도장을 이미 찍었어요!');
    commitDeptData((prev) => ({
      ...prev,
      checkins: [...(prev.checkins || []), userName]
    }));
    notify(dept === 'youth' ? '주일 체크인 완료! 평안한 한 주 되세요.' : '출석 도장 완료! 우리 반 스쿼드 불꽃이 밝아졌어요.');
  };

  const handlePublishComposer = (e) => {
    e.preventDefault();
    if (!compText.trim() && !compPhotoUrl && !compYtUrl.trim()) {
      return notify('내용이나 사진/영상 링크를 입력해 주세요.');
    }
    if (composerType === 'story') {
      const newStory = {
        id: `st_${Date.now()}`,
        author: userName,
        text: compText.trim(),
        photoUrl: compPhotoUrl,
        bg: dept === 'youth' ? 'linear-gradient(135deg, #1E293B, #0F172A)' : 'linear-gradient(135deg, #6D28D9, #4F46E5)',
        createdAt: getLocalTodayYmd()
      };
      commitDeptData((prev) => ({ ...prev, stories: [newStory, ...(prev.stories || [])] }));
      notify('24시간 스토리를 올렸어요!');
    } else {
      const newPost = {
        id: `pt_${Date.now()}`,
        type: composerType,
        author: userName,
        tag: compTag,
        text: compText.trim(),
        mediaUrl: compPhotoUrl,
        youtubeUrl: compYtUrl.trim(),
        likes: [userName],
        comments: [],
        createdAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
      };
      commitDeptData((prev) => ({ ...prev, posts: [newPost, ...(prev.posts || [])] }));
      notify(composerType === 'reels' ? '릴스 영상이 올라갔어요!' : '피드 글이 올라갔어요!');
    }
    setCompText('');
    setCompYtUrl('');
    setCompPhotoUrl('');
    setComposerOpen(false);
  };

  const isYouth = dept === 'youth';
  const myCheckedIn = (deptData.checkins || []).includes(userName);

  // 스쿼드 멤버 목록 구성 (실제 접속자 · 체크인 멤버만 표시)
  const squadMembers = useMemo(() => {
    const onlineNames = onlinePeers.map((p) => p?.name).filter(Boolean);
    const baseNames = Array.from(new Set([userName, ...(deptData.checkins || []), ...onlineNames])).slice(0, 6);
    return baseNames.map((nm) => ({
      name: nm,
      done: (deptData.checkins || []).includes(nm)
    }));
  }, [userName, deptData.checkins, onlinePeers]);

  // 온라인 + 기본 멤버 말풍선 스트립
  const presenceStrip = useMemo(() => {
    const map = new Map();
    onlinePeers.forEach((p) => {
      if (p?.name && p.name !== userName) map.set(p.name, { ...p, online: true });
    });
    (deptData.stories || []).forEach((s) => {
      if (s.author !== userName && !map.has(s.author)) {
        map.set(s.author, { name: s.author, note: s.text?.slice(0, 14) || '', online: false, story: s });
      }
    });
    return Array.from(map.values());
  }, [onlinePeers, deptData.stories, userName]);

  const pageBg = darkLocal
    ? isYouth
      ? 'bg-[#090B10] text-white'
      : 'bg-[#0B0C18] text-white'
    : isYouth
    ? 'bg-[#F4F5F7] text-slate-900'
    : 'bg-[#F3F2FA] text-slate-900';

  const cardBg = darkLocal ? 'bg-[#141720] border-[#252A38]' : 'bg-white border-slate-200/90';

  const wrappedStats = useMemo(() => {
    const topSong = [...(deptData.songs || [])].sort((a, b) => (b.votes || 0) - (a.votes || 0))[0];
    return {
      streakDays: myCheckedIn ? 1 : 0,
      prayersCount: (deptData.prayers || []).reduce((acc, p) => acc + (p.candleCount || 1), 0),
      songsCount: (deptData.songs || []).length,
      postsCount: (deptData.posts || []).length + (deptData.chat || []).length,
      topSongTitle: topSong ? `${topSong.title} · ${topSong.artist}` : ''
    };
  }, [deptData, myCheckedIn]);

  const filteredPosts = useMemo(() => {
    const list = deptData.posts || [];
    if (mainTab === 'reels') return list.filter((p) => p.type === 'reels' || Boolean(p.youtubeUrl));
    return list;
  }, [deptData.posts, mainTab]);

  return (
    <div className={`h-full w-full flex flex-col overflow-hidden transition-colors ${pageBg}`}>
      <style>{`.no-sb::-webkit-scrollbar{display:none;}.no-sb{-ms-overflow-style:none;scrollbar-width:none;}`}</style>

      {/* 1. 상단 네비게이션 헤더 (학생부 1419 vs 청년부 2030 완전 이원화) */}
      <header className={`shrink-0 border-b px-3.5 sm:px-5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 space-y-2 z-30 ${darkLocal ? 'bg-[#0E1018]/95 border-white/10' : 'bg-white/95 border-slate-200'} backdrop-blur-md`}>
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${darkLocal ? 'bg-white/5 border-white/15 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                aria-label="뒤로"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            {/* 학생부 / 청년부 스위처 */}
            <div className={`p-1 rounded-full border inline-flex items-center gap-0.5 text-[12px] font-black ${darkLocal ? 'bg-white/[0.05] border-white/10' : 'bg-slate-100 border-slate-200'}`}>
              <button
                type="button"
                onClick={() => setDept('student')}
                className={`px-3.5 py-1 rounded-full cursor-pointer transition-all ${
                  dept === 'student'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : darkLocal
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                학생부 1419
              </button>
              <button
                type="button"
                onClick={() => setDept('youth')}
                className={`px-3.5 py-1 rounded-full cursor-pointer transition-all ${
                  dept === 'youth'
                    ? 'bg-slate-950 text-amber-300 shadow-sm border border-amber-400/40'
                    : darkLocal
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                청년부 2030
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleWorshipCheckIn}
              className={`md:hidden h-8 px-2.5 rounded-full border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                myCheckedIn
                  ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-500'
                  : darkLocal
                  ? 'bg-white/5 border-white/15 text-slate-200'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{myCheckedIn ? '완료' : '출석'}</span>
            </button>
            <button
              type="button"
              onClick={() => setWrappedOpen(true)}
              className={`h-8 px-2.5 rounded-full border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${
                darkLocal ? 'bg-amber-400/15 border-amber-400/40 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
              title="나의 월간 영적 Wrapped 리캡 카드"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">리캡</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkLocal((d) => !d)}
              className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer ${darkLocal ? 'bg-white/5 border-white/15 text-amber-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
              title="다크/라이트 전환"
            >
              {darkLocal ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {isAdmin && (
              <span className="hidden sm:inline-flex items-center gap-1 h-8 px-2.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 dark:text-emerald-300 text-[10.5px] font-black">
                <Shield className="w-3 h-3" /> 관리자
              </span>
            )}
          </div>
        </div>

        {/* PC/태블릿 서브 탭 + 예배 체크인 + 올리기 (모바일은 하단 전용 5탭 네비게이션 사용) */}
        <div className="hidden md:flex max-w-5xl mx-auto items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 overflow-x-auto no-sb text-[12px] font-black">
            {(isYouth
              ? [
                  { id: 'lounge', label: '2030 라운지' },
                  { id: 'agit', label: '2AM 촛불기도' },
                  { id: 'conti', label: '워십세션·콘티' },
                  { id: 'reels', label: '매거진·피드' }
                ]
              : [
                  { id: 'lounge', label: '아지트 홈' },
                  { id: 'agit', label: '공부방·밤기도' },
                  { id: 'conti', label: '워십잼·콘티' },
                  { id: 'reels', label: '릴스·스토리' }
                ]
            ).map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setMainTab(tb.id)}
                className={`h-8 px-3 rounded-full cursor-pointer whitespace-nowrap transition-colors ${
                  mainTab === tb.id
                    ? isYouth
                      ? 'bg-slate-950 dark:bg-amber-400 text-white dark:text-black'
                      : 'bg-indigo-600 text-white'
                    : darkLocal
                    ? 'bg-white/[0.05] text-slate-400 hover:text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleWorshipCheckIn}
              className={`h-8 px-3 rounded-full border text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                myCheckedIn
                  ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-600 dark:text-emerald-300'
                  : darkLocal
                  ? 'bg-white/5 border-white/15 text-slate-200'
                  : 'bg-white border-slate-200 text-slate-800'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{myCheckedIn ? (isYouth ? '체크인 완료' : '출석 완료') : isYouth ? '주일 체크인' : '출석 도장'}</span>
            </button>
            <button
              type="button"
              onClick={() => { setComposerType(mainTab === 'reels' ? 'reels' : 'feed'); setComposerOpen(true); }}
              className={`h-8 px-3.5 rounded-full text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer shadow-sm whitespace-nowrap ${
                isYouth
                  ? 'bg-slate-950 dark:bg-white text-white dark:text-black'
                  : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> {isYouth ? '나눔 쓰기' : '스토리·릴스'}
            </button>
          </div>
        </div>
      </header>

      {/* 2. 메인 스크롤 본문 (모바일 네이티브 앱감 + PC 2단 와이드 최적화) */}
      <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 sm:px-5 py-3.5 sm:py-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="max-w-5xl mx-auto space-y-4">
          {/* [슬롯 1] 세대별 실시간 상태 스트립 (1글자 줄바꿈 깨짐 완전 보정) */}
          <section className={`rounded-[24px] border p-3.5 shadow-xs ${cardBg}`}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`w-2 h-2 rounded-full shrink-0 animate-pulse ${isYouth ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                <span className="text-[12.5px] font-black tracking-tight break-keep truncate">
                  {isYouth ? '오늘의 2030 체크인' : '지금 아지트 ON'}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black shrink-0 whitespace-nowrap ${
                  darkLocal ? 'bg-white/10 text-emerald-300' : 'bg-slate-100 text-slate-700'
                }`}>
                  {Math.max(1, onlinePeers.length)}명 접속
                </span>
              </div>
              <span className="text-[10.5px] text-slate-400 font-semibold shrink-0 whitespace-nowrap">
                {isYouth ? '탭해서 중보·스토리' : '탭해서 콕·스토리'}
              </span>
            </div>

            {/* 청년부 전용: 오늘의 일상 모드 원탭 칩 (퇴근길·야근중·카페QT·취준·휴식) */}
            {isYouth && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-sb pb-2">
                {YOUTH_STATUS_CHIPS.map((chip) => {
                  const selected = myStatusNote === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleQuickStatusChip(chip)}
                      className={`h-6 px-2.5 rounded-full text-[10.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                        selected
                          ? 'bg-slate-950 dark:bg-amber-400 text-white dark:text-black border-transparent'
                          : darkLocal
                          ? 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-amber-400/50'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-end gap-3 overflow-x-auto no-sb pt-3 pb-1">
              {/* 내 상태 말풍선 + 스토리 올리기 */}
              <div className="flex flex-col items-center gap-1 shrink-0 relative">
                <button
                  type="button"
                  onClick={() => { setNoteDraft(myStatusNote); setEditingNote(true); }}
                  className={`-mt-2.5 mb-0.5 px-2.5 py-1 rounded-2xl text-[10px] font-bold max-w-[96px] truncate shadow-xs border cursor-pointer ${
                    darkLocal ? 'bg-[#1F2536] border-white/15 text-amber-300' : 'bg-slate-900 border-slate-800 text-white'
                  }`}
                >
                  {myStatusNote || (isYouth ? '+ 한 줄 근황' : '+ 상태 말풍선')}
                </button>
                <button
                  type="button"
                  onClick={() => { setComposerType('story'); setComposerOpen(true); }}
                  className={`w-14 h-14 rounded-full border-2 border-dashed flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                    isYouth
                      ? darkLocal
                        ? 'border-amber-400/60 bg-amber-400/10 text-amber-300'
                        : 'border-slate-400 bg-slate-50 text-slate-700'
                      : darkLocal
                      ? 'border-indigo-400/60 bg-indigo-500/10 text-indigo-300'
                      : 'border-indigo-400 bg-indigo-50 text-indigo-600'
                  }`}
                >
                  <Plus className="w-5 h-5" />
                </button>
                <span className="text-[11px] font-bold truncate max-w-[64px]">{userName}</span>
              </div>

              {/* 친구/멤버 아바타 + 말풍선 */}
              {presenceStrip.map((peer, idx) => (
                <div key={`${peer.name}_${idx}`} className="flex flex-col items-center gap-1 shrink-0 relative">
                  {peer.note && (
                    <span
                      className={`-mt-2.5 mb-0.5 px-2 py-0.5 rounded-2xl text-[10px] font-bold max-w-[96px] truncate border shadow-xs ${
                        darkLocal ? 'bg-[#1B2030] border-white/15 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {peer.note}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (peer.story) setActiveStory(peer.story);
                      else setPokeTarget(peer.name);
                    }}
                    className={`w-14 h-14 rounded-full p-[2.5px] cursor-pointer relative transition-transform active:scale-95 ${
                      isYouth
                        ? 'bg-gradient-to-tr from-slate-800 via-amber-500 to-orange-500'
                        : 'bg-gradient-to-tr from-indigo-500 via-violet-500 to-lime-400'
                    }`}
                  >
                    <div className={`w-full h-full rounded-full flex items-center justify-center text-[12px] font-black ${darkLocal ? 'bg-[#141720] text-white' : 'bg-white text-slate-900'}`}>
                      {peer.name.slice(0, 3)}
                    </div>
                    {peer.online && (
                      <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#141720] absolute bottom-0 right-0" />
                    )}
                  </button>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-bold truncate max-w-[56px]">{peer.name}</span>
                    <button
                      type="button"
                      onClick={() => setPokeTarget(peer.name)}
                      className={`text-[9.5px] font-black hover:underline cursor-pointer ${
                        isYouth ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-500 dark:text-indigo-400'
                      }`}
                      title={isYouth ? '짧은 중보·응원 보내기' : '친구 콕 찌르기'}
                    >
                      {isYouth ? '중보' : '콕'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* [탭 A] 라운지 통합 홈 — 학생부(스쿼드·공부·밸런스) vs 청년부(에디토리얼 말씀·크루·2AM기도) 완전 이원화 */}
          {mainTab === 'lounge' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* 좌측 메인 컬럼 (7열) */}
              <div className="lg:col-span-7 space-y-4">
                {isYouth ? (
                  /* ===== 청년부(2030) 시그니처 히어로: WEEKLY WORD DROP 에디토리얼 매거진 카드 ===== */
                  (() => {
                    const drops = deptData.drops || [];
                    const activeDrop = drops[activeDropIdx % Math.max(1, drops.length)] || {
                      tag: 'WORD DROP',
                      ref: '말씀을 등록해 주세요',
                      text: '이번 주 청년부와 함께 나눌 첫 말씀 문장을 등록해 보세요.'
                    };
                    return (
                      <section className="rounded-[24px] p-5 bg-gradient-to-br from-[#0F1117] via-[#151822] to-[#0B0D12] border border-white/10 text-white shadow-xl space-y-4 relative overflow-hidden">
                        <div className="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />
                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-mono font-black tracking-wider shrink-0">
                              WEEKLY WORD DROP
                            </span>
                            <span className="text-[11.5px] font-mono text-slate-400 truncate">{activeDrop.ref}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {drops.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setActiveDropIdx((i) => (i + 1) % drops.length)}
                                className="h-7 px-2.5 rounded-full bg-white/10 hover:bg-white/15 text-[10.5px] font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                              >
                                다음 ({(activeDropIdx % drops.length) + 1}/{drops.length})
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(`"${activeDrop.text}" (${activeDrop.ref})`);
                                  notify('오늘의 말씀 문장을 복사했어요.');
                                } catch (_) {}
                              }}
                              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 cursor-pointer"
                              title="말씀 복사"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <blockquote className="relative z-10 text-[18px] sm:text-[20px] font-black leading-[1.55] tracking-tight break-keep">
                          “{activeDrop.text}”
                        </blockquote>

                        <div className="relative z-10 flex items-center gap-1.5 pt-1">
                          <input
                            type="text"
                            value={dropReflection}
                            onChange={(e) => setDropReflection(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleShareDropReflection(activeDrop)}
                            placeholder="이번 주 내 일상에 적용할 한 줄 묵상을 남겨보세요..."
                            className="flex-1 min-w-0 h-9 px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-[12px] text-white placeholder:text-slate-400 outline-none focus:border-amber-400"
                          />
                          <button
                            type="button"
                            onClick={() => handleShareDropReflection(activeDrop)}
                            className="h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" /> 나누기
                          </button>
                        </div>
                      </section>
                    );
                  })()
                ) : (
                  /* ===== 학생부(1419) 시그니처 히어로: 우리 반 스쿼드 불꽃 + 공부방 바로 합류 ===== */
                  <SquadFlameStrip
                    dept={dept}
                    isDark={darkLocal}
                    squadMembers={squadMembers}
                    streakDays={wrappedStats.streakDays}
                    myCheckedToday={myCheckedIn}
                    onCheckInToday={handleWorshipCheckIn}
                    onPokeFriend={handleSendPoke}
                    onQuickOpenStudy={() => setMainTab('agit')}
                  />
                )}

                <WorshipJamAndContiLab
                  dept={dept}
                  isDark={darkLocal}
                  songs={deptData.songs || []}
                  userName={userName}
                  onlineCount={Math.max(1, onlinePeers.length)}
                  danmakuList={danmakuList}
                  onSendDanmaku={handleSendDanmaku}
                  onVoteSong={(songId) => {
                    commitDeptData((prev) => ({
                      ...prev,
                      songs: (prev.songs || []).map((s) => {
                        if (s.id !== songId) return s;
                        const list = Array.isArray(s.votedBy) ? s.votedBy : [];
                        const has = list.includes(userName);
                        const nextList = has ? list.filter((u) => u !== userName) : [...list, userName];
                        return { ...s, votedBy: nextList, votes: Math.max(0, (s.votes || 0) + (has ? -1 : 1)) };
                      })
                    }));
                  }}
                  onAddSong={(newSong) => {
                    commitDeptData((prev) => ({ ...prev, songs: [{ id: `song_${Date.now()}`, ...newSong }, ...(prev.songs || [])] }));
                    notify(`[${newSong.title}] 이번 주 워십에 추가 완료!`);
                  }}
                  onUpdateSong={(songId, patch) => {
                    commitDeptData((prev) => ({
                      ...prev,
                      songs: (prev.songs || []).map((s) => (s.id === songId ? { ...s, ...patch } : s))
                    }));
                  }}
                  onDeleteSong={(songId) => {
                    commitDeptData((prev) => ({
                      ...prev,
                      songs: (prev.songs || []).filter((s) => s.id !== songId)
                    }));
                    notify('찬양을 셋리스트에서 삭제했습니다.');
                  }}
                  onShareConfession={(song, text) => {
                    commitDeptData((prev) => ({
                      ...prev,
                      posts: [
                        {
                          id: `pt_cf_${Date.now()}`,
                          type: 'feed',
                          author: userName,
                          tag: `찬양고백 · ${song.title}`,
                          text,
                          mediaUrl: '',
                          youtubeUrl: '',
                          likes: [userName],
                          comments: [],
                          createdAt: '방금 전'
                        },
                        ...(prev.posts || [])
                      ]
                    }));
                    notify('찬양 고백을 라운지 피드에 공유했어요!');
                  }}
                  notify={notify}
                />

                {/* 학생부 전용: 하단 오늘의 응원 말씀 카드 (목업 없이 실제 등록 말씀만 표시) */}
                {!isYouth && (
                  <section className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[12px] font-black tracking-wide uppercase text-indigo-400">1419 POWER VERSE · 오늘의 말씀</span>
                      <button
                        type="button"
                        onClick={() => {
                          const ref = window.prompt('성경 구절을 입력하세요 (예: 빌립보서 4장 13절)');
                          if (!ref || !ref.trim()) return;
                          const txt = window.prompt('오늘의 말씀 본문을 입력하세요');
                          if (!txt || !txt.trim()) return;
                          commitDeptData((prev) => ({
                            ...prev,
                            drops: [{ id: `dr_${Date.now()}`, tag: `DROP ${String((prev.drops || []).length + 1).padStart(2, '0')}`, ref: ref.trim(), text: txt.trim() }, ...(prev.drops || [])]
                          }));
                          notify('오늘의 말씀이 등록되었어요!');
                        }}
                        className="text-[11px] font-black text-indigo-500 dark:text-indigo-300 hover:underline cursor-pointer"
                      >
                        + 말씀 등록
                      </button>
                    </div>
                    {(deptData.drops || []).length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {(deptData.drops || []).map((dr) => (
                          <div key={dr.id} className="p-4 rounded-2xl bg-gradient-to-br from-[#191632] to-[#111424] border border-indigo-500/25 text-white space-y-2 shadow-md">
                            <div className="text-[10.5px] font-mono font-black text-lime-300 tracking-wider">
                              {dr.tag} · {dr.ref}
                            </div>
                            <p className="text-[14px] font-black leading-relaxed break-keep">"{dr.text}"</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className={`p-4 rounded-2xl border border-dashed text-center text-[12px] ${cardBg} text-slate-400`}>
                        등록된 오늘의 말씀이 없습니다. 우측 [+ 말씀 등록]으로 첫 말씀을 올려보세요.
                      </div>
                    )}
                  </section>
                )}
              </div>

              {/* 우측 인터랙션 컬럼 (5열): 청년부=2030 크루→2AM기도실 / 학생부=공부방→밸런스·번개 */}
              <div className="lg:col-span-5 space-y-4">
                {(() => {
                  const agitEl = (
                    <LiveAgitRoomPanel
                      dept={dept}
                      isDark={darkLocal}
                      userName={userName}
                      onlinePeers={onlinePeers}
                      chatMessages={deptData.chat || []}
                      prayers={deptData.prayers || []}
                      sharedPomodoro={sharedPomodoro}
                      onSendChat={(text) => {
                        const msg = {
                          id: `ch_${Date.now()}`,
                          author: userName,
                          text,
                          time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
                        };
                        commitDeptData((prev) => ({ ...prev, chat: [...(prev.chat || []).slice(-60), msg] }));
                      }}
                      onAddPrayer={(pr) => {
                        commitDeptData((prev) => ({ ...prev, prayers: [{ id: `pr_${Date.now()}`, ...pr }, ...(prev.prayers || [])] }));
                        notify(isYouth ? '2AM 촛불기도실에 기도가 올라갔습니다. (영적5종세트 자동 체크)' : '밤기도 촛불실에 기도제목이 올라갔어요!');
                      }}
                      onPrayTogether={(prId) => {
                        commitDeptData((prev) => ({
                          ...prev,
                          prayers: (prev.prayers || []).map((p) => {
                            if (p.id !== prId) return p;
                            const list = Array.isArray(p.prayedBy) ? p.prayedBy : [];
                            const nextList = list.includes(userName) ? list : [...list, userName];
                            return { ...p, candleCount: (p.candleCount || 1) + 1, prayedBy: nextList };
                          })
                        }));
                      }}
                      onSyncPomodoro={(pomoState) => {
                        setSharedPomodoro(pomoState);
                        try {
                          rtChannelRef.current?.send({ type: 'broadcast', event: 'lounge_pomodoro', payload: pomoState });
                        } catch (_) {}
                      }}
                      notify={notify}
                    />
                  );
                  const hubEl = (
                    <PartifulCrewAndBalanceHub
                      dept={dept}
                      isDark={darkLocal}
                      userName={userName}
                      crews={deptData.crews || []}
                      polls={deptData.polls || []}
                      onCreateCrew={(newCrew) => {
                        commitDeptData((prev) => ({ ...prev, crews: [{ id: `cr_${Date.now()}`, ...newCrew }, ...(prev.crews || [])] }));
                        notify(`[${newCrew.title}] 모임 카드가 열렸어요!`);
                      }}
                      onRsvpCrew={(crewId, status) => {
                        commitDeptData((prev) => ({
                          ...prev,
                          crews: (prev.crews || []).map((c) => {
                            if (c.id !== crewId) return c;
                            const nextRsvps = { ...(c.rsvps || {}) };
                            if (!status) delete nextRsvps[userName];
                            else nextRsvps[userName] = status;
                            return { ...c, rsvps: nextRsvps };
                          })
                        }));
                      }}
                      onVotePoll={(pollId, side) => {
                        commitDeptData((prev) => ({
                          ...prev,
                          polls: (prev.polls || []).map((pl) => {
                            if (pl.id !== pollId) return pl;
                            const nextA = (pl.votesA || []).filter((u) => u !== userName);
                            const nextB = (pl.votesB || []).filter((u) => u !== userName);
                            if (side === 'A') nextA.push(userName);
                            else nextB.push(userName);
                            return { ...pl, votesA: nextA, votesB: nextB };
                          })
                        }));
                      }}
                      onCommentPoll={(pollId, side, text) => {
                        commitDeptData((prev) => ({
                          ...prev,
                          polls: (prev.polls || []).map((pl) =>
                            pl.id !== pollId
                              ? pl
                              : { ...pl, comments: [...(pl.comments || []), { id: `pc_${Date.now()}`, side, author: userName, text }] }
                          )
                        }));
                      }}
                      onCreatePoll={(newPoll) => {
                        commitDeptData((prev) => ({ ...prev, polls: [{ id: `pl_${Date.now()}`, ...newPoll }, ...(prev.polls || [])] }));
                        notify(isYouth ? '새 라이프 토픽 투표가 열렸습니다.' : '새 밸런스 게임 투표가 열렸어요!');
                      }}
                      notify={notify}
                    />
                  );
                  return isYouth ? (
                    <>
                      {hubEl}
                      {agitEl}
                    </>
                  ) : (
                    <>
                      {agitEl}
                      {hubEl}
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* [탭 B] 2AM 기도실 · 공부방 · 수다방 집중 뷰 */}
          {mainTab === 'agit' && (
            <div className="max-w-3xl mx-auto space-y-4">
              <LiveAgitRoomPanel
                dept={dept}
                isDark={darkLocal}
                userName={userName}
                onlinePeers={onlinePeers}
                chatMessages={deptData.chat || []}
                prayers={deptData.prayers || []}
                sharedPomodoro={sharedPomodoro}
                onSendChat={(text) => {
                  const msg = {
                    id: `ch_${Date.now()}`,
                    author: userName,
                    text,
                    time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
                  };
                  commitDeptData((prev) => ({ ...prev, chat: [...(prev.chat || []).slice(-60), msg] }));
                }}
                onAddPrayer={(pr) => {
                  commitDeptData((prev) => ({ ...prev, prayers: [{ id: `pr_${Date.now()}`, ...pr }, ...(prev.prayers || [])] }));
                  notify('2AM 기도실에 촛불이 켜졌습니다.');
                }}
                onPrayTogether={(prId) => {
                  commitDeptData((prev) => ({
                    ...prev,
                    prayers: (prev.prayers || []).map((p) => {
                      if (p.id !== prId) return p;
                      const list = Array.isArray(p.prayedBy) ? p.prayedBy : [];
                      const nextList = list.includes(userName) ? list : [...list, userName];
                      return { ...p, candleCount: (p.candleCount || 1) + 1, prayedBy: nextList };
                    })
                  }));
                }}
                onSyncPomodoro={(pomoState) => {
                  setSharedPomodoro(pomoState);
                  try {
                    rtChannelRef.current?.send({ type: 'broadcast', event: 'lounge_pomodoro', payload: pomoState });
                  } catch (_) {}
                }}
                notify={notify}
              />
            </div>
          )}

          {/* [탭 C] 워십 잼 & 찬양팀 예배 콘티 랩 집중 뷰 */}
          {mainTab === 'conti' && (
            <div className="max-w-3xl mx-auto space-y-4">
              <WorshipJamAndContiLab
                dept={dept}
                isDark={darkLocal}
                songs={deptData.songs || []}
                userName={userName}
                onlineCount={Math.max(1, onlinePeers.length)}
                danmakuList={danmakuList}
                onSendDanmaku={handleSendDanmaku}
                onVoteSong={(songId) => {
                  commitDeptData((prev) => ({
                    ...prev,
                    songs: (prev.songs || []).map((s) => {
                      if (s.id !== songId) return s;
                      const list = Array.isArray(s.votedBy) ? s.votedBy : [];
                      const has = list.includes(userName);
                      const nextList = has ? list.filter((u) => u !== userName) : [...list, userName];
                      return { ...s, votedBy: nextList, votes: Math.max(0, (s.votes || 0) + (has ? -1 : 1)) };
                    })
                  }));
                }}
                onAddSong={(newSong) => {
                  commitDeptData((prev) => ({ ...prev, songs: [{ id: `song_${Date.now()}`, ...newSong }, ...(prev.songs || [])] }));
                  notify(`[${newSong.title}] 추가 완료!`);
                }}
                onUpdateSong={(songId, patch) => {
                  commitDeptData((prev) => ({
                    ...prev,
                    songs: (prev.songs || []).map((s) => (s.id === songId ? { ...s, ...patch } : s))
                  }));
                }}
                onDeleteSong={(songId) => {
                  commitDeptData((prev) => ({
                    ...prev,
                    songs: (prev.songs || []).filter((s) => s.id !== songId)
                  }));
                }}
                onShareConfession={(song, text) => {
                  commitDeptData((prev) => ({
                    ...prev,
                    posts: [
                      {
                        id: `pt_cf_${Date.now()}`,
                        type: 'feed',
                        author: userName,
                        tag: `찬양고백 · ${song.title}`,
                        text,
                        mediaUrl: '',
                        youtubeUrl: '',
                        likes: [userName],
                        comments: [],
                        createdAt: '방금 전'
                      },
                      ...(prev.posts || [])
                    ]
                  }));
                }}
                notify={notify}
              />
            </div>
          )}

          {/* [탭 D] 릴스 & 소셜 피드 */}
          {mainTab === 'reels' && (
            <div className="max-w-2xl mx-auto space-y-3.5">
              {filteredPosts.length === 0 ? (
                <div className={`p-10 rounded-3xl border text-center space-y-2 ${cardBg}`}>
                  <Video className="w-8 h-8 mx-auto text-indigo-400" />
                  <div className="text-[14px] font-black">아직 올라온 릴스·피드가 없어요</div>
                  <button
                    type="button"
                    onClick={() => { setComposerType('reels'); setComposerOpen(true); }}
                    className="h-9 px-4 rounded-full bg-indigo-600 text-white text-[12px] font-black cursor-pointer"
                  >
                    첫 번째 릴스 올리기
                  </button>
                </div>
              ) : (
                filteredPosts.map((post) => {
                  const ytId = parseYoutubeVideoId(post.youtubeUrl);
                  const liked = Array.isArray(post.likes) && post.likes.includes(userName);
                  const cDraft = postCommentMap[post.id] || '';
                  return (
                    <article key={post.id} className={`rounded-[24px] border overflow-hidden shadow-xs ${cardBg}`}>
                      <div className="px-4 py-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                            {post.author.slice(0, 2)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[13px] font-black truncate">{post.author}</span>
                              {post.tag && (
                                <span className="px-2 py-[1px] rounded-full bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 text-[10px] font-bold">
                                  #{post.tag}
                                </span>
                              )}
                            </div>
                            <span className="text-[10.5px] text-slate-400">{post.createdAt}</span>
                          </div>
                        </div>
                        {(isAdmin || post.author === userName) && (
                          <button
                            type="button"
                            onClick={() => commitDeptData((prev) => ({ ...prev, posts: (prev.posts || []).filter((x) => x.id !== post.id) }))}
                            className="p-1.5 text-slate-400 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {ytId && (
                        <div className="w-full aspect-video bg-black">
                          <iframe
                            src={`https://www.youtube.com/embed/${ytId}?rel=0&playsinline=1`}
                            title={post.tag || '릴스'}
                            className="w-full h-full border-0"
                            allow="autoplay; encrypted-media; fullscreen"
                            allowFullScreen
                          />
                        </div>
                      )}
                      {post.mediaUrl && (
                        <img src={post.mediaUrl} alt="" className="w-full max-h-[380px] object-cover" />
                      )}

                      <div className="p-4 space-y-3">
                        {post.text && <p className="text-[13.5px] font-semibold leading-relaxed whitespace-pre-line break-keep">{post.text}</p>}

                        <div className="flex items-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              commitDeptData((prev) => ({
                                ...prev,
                                posts: (prev.posts || []).map((x) => {
                                  if (x.id !== post.id) return x;
                                  const arr = Array.isArray(x.likes) ? x.likes : [];
                                  return { ...x, likes: arr.includes(userName) ? arr.filter((u) => u !== userName) : [...arr, userName] };
                                })
                              }));
                            }}
                            className={`inline-flex items-center gap-1 text-[12px] font-black cursor-pointer ${liked ? 'text-rose-500' : 'text-slate-400'}`}
                          >
                            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} /> {(post.likes || []).length}
                          </button>
                          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-slate-400">
                            <MessageCircle className="w-4 h-4" /> {(post.comments || []).length}
                          </span>
                        </div>

                        {(post.comments || []).length > 0 && (
                          <div className="space-y-1 pt-2 border-t border-slate-200/50 dark:border-white/10">
                            {(post.comments || []).map((c) => (
                              <div key={c.id} className="text-[12px]">
                                <span className="font-black mr-1.5">{c.author}</span>
                                <span className={darkLocal ? 'text-slate-300' : 'text-slate-700'}>{c.text}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={cDraft}
                            onChange={(e) => setPostCommentMap((p) => ({ ...p, [post.id]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && cDraft.trim()) {
                                commitDeptData((prev) => ({
                                  ...prev,
                                  posts: (prev.posts || []).map((x) =>
                                    x.id !== post.id ? x : { ...x, comments: [...(x.comments || []), { id: `cm_${Date.now()}`, author: userName, text: cDraft.trim() }] }
                                  )
                                }));
                                setPostCommentMap((p) => ({ ...p, [post.id]: '' }));
                              }
                            }}
                            placeholder="댓글 남기기..."
                            className={`flex-1 h-8 px-3 rounded-xl border text-[12px] outline-none ${darkLocal ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200'}`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!cDraft.trim()) return;
                              commitDeptData((prev) => ({
                                ...prev,
                                posts: (prev.posts || []).map((x) =>
                                  x.id !== post.id ? x : { ...x, comments: [...(x.comments || []), { id: `cm_${Date.now()}`, author: userName, text: cDraft.trim() }] }
                                )
                              }));
                              setPostCommentMap((p) => ({ ...p, [post.id]: '' }));
                            }}
                            className="h-8 px-3 rounded-xl bg-indigo-600 text-white text-[11px] font-black cursor-pointer"
                          >
                            등록
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}
        </div>
      </main>

      {/* 상태 말풍선 / 근황 편집 모달 */}
      {editingNote && (
        <div className="fixed inset-0 z-[940] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setEditingNote(false)}>
          <div className={`w-full max-w-[360px] rounded-3xl p-5 border space-y-3 ${cardBg}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-black">{isYouth ? '오늘의 한 줄 근황 (22자)' : '내 상태 말풍선 (22자)'}</h3>
              <button type="button" onClick={() => setEditingNote(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input
              autoFocus
              type="text"
              maxLength={22}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveMyNote()}
              placeholder={isYouth ? '예: 퇴근길 어노인팅 정주행 중' : '예: 야자 끝! 찬양 듣는중'}
              className={`w-full h-11 px-3.5 rounded-xl border text-[14px] font-bold outline-none ${darkLocal ? 'bg-black/40 border-white/15 text-white' : 'bg-slate-50 border-slate-200'}`}
            />
            <div className="flex flex-wrap gap-1.5">
              {(isYouth ? YOUTH_STATUS_CHIPS : STUDENT_STATUS_CHIPS).map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setNoteDraft(ex)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    isYouth ? 'bg-amber-400/15 text-amber-600 dark:text-amber-300' : 'bg-indigo-500/15 text-indigo-500 dark:text-indigo-300'
                  }`}
                >
                  {ex}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleSaveMyNote}
              className={`w-full h-10 rounded-xl text-[13px] font-black cursor-pointer ${
                isYouth ? 'bg-slate-950 dark:bg-amber-400 text-white dark:text-black' : 'bg-indigo-600 text-white'
              }`}
            >
              {isYouth ? '근황 업데이트' : '말풍선 띄우기'}
            </button>
          </div>
        </div>
      )}

      {/* 학생부: 친구 콕 찌르기 / 청년부: 짧은 중보·응원 보내기 팝업 */}
      {pokeTarget && (
        <div className="fixed inset-0 z-[940] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setPokeTarget(null)}>
          <div className={`w-full max-w-[340px] rounded-3xl p-5 border space-y-3 ${cardBg}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-black">
                {isYouth ? `${pokeTarget}님께 짧은 응원·중보` : `${pokeTarget}님 콕 찌르기`}
              </h3>
              <button type="button" onClick={() => setPokeTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(isYouth ? YOUTH_BLESS_PRESETS : STUDENT_BOOP_PRESETS).map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => handleSendPoke(pokeTarget, bp.msg)}
                  className={`p-3 rounded-2xl border text-left space-y-1 cursor-pointer transition-all active:scale-95 ${
                    darkLocal ? 'bg-white/5 border-white/10 hover:border-amber-400' : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                  }`}
                >
                  <div className={`text-[12.5px] font-black ${isYouth ? 'text-amber-600 dark:text-amber-300' : 'text-indigo-500 dark:text-indigo-400'}`}>
                    {bp.label}
                  </div>
                  <div className="text-[10.5px] text-slate-400 leading-snug break-keep">{bp.msg}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 24시간 스토리 뷰어 */}
      {activeStory && (
        <div className="fixed inset-0 z-[950] bg-black/90 flex items-center justify-center p-4" onClick={() => setActiveStory(null)}>
          <div
            style={{ background: activeStory.bg || 'linear-gradient(135deg, #4F46E5, #7C3AED)' }}
            className="w-full max-w-[360px] aspect-[9/16] rounded-[30px] p-6 flex flex-col justify-between text-white relative overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {activeStory.photoUrl && <img src={activeStory.photoUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" />}
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <div className="text-[14px] font-black">{activeStory.author}</div>
                <div className="text-[11px] text-white/75">{activeStory.createdAt}</div>
              </div>
              <button type="button" onClick={() => setActiveStory(null)} className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative z-10 my-auto text-center">
              <p className="text-[22px] font-black leading-relaxed whitespace-pre-line break-keep drop-shadow">
                {activeStory.text}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                handleSendPoke(activeStory.author, `"${activeStory.text?.slice(0, 14)}..." 스토리 보고 응원 보냈어요!`);
                setActiveStory(null);
              }}
              className="relative z-10 h-11 rounded-2xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-[13px] font-black cursor-pointer"
            >
              응원 불꽃 보내기
            </button>
          </div>
        </div>
      )}

      {/* 새 스토리 / 피드 / 릴스 올리기 모달 */}
      {composerOpen && (
        <div className="fixed inset-0 z-[940] bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4" onClick={() => setComposerOpen(false)}>
          <form onSubmit={handlePublishComposer} className={`w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 border space-y-3 ${cardBg}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="inline-flex p-1 rounded-xl bg-slate-500/15 text-[11.5px] font-black">
                {[
                  { id: 'feed', label: '피드 글' },
                  { id: 'reels', label: '릴스 영상' },
                  { id: 'story', label: '24h 스토리' }
                ].map((ct) => (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => setComposerType(ct.id)}
                    className={`px-3 py-1 rounded-lg cursor-pointer ${composerType === ct.id ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                  >
                    {ct.label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setComposerOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            {composerType !== 'story' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {(isYouth ? ['일상·직장', '중보기도', '찬양묵상', '러닝·크루', '신앙고민'] : ['일상·학교', '시험·수행', '찬양픽', '신앙질문', '간증']).map((tg) => (
                  <button
                    key={tg}
                    type="button"
                    onClick={() => setCompTag(tg)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      compTag === tg ? 'bg-indigo-600 text-white' : 'bg-slate-500/15 text-slate-400'
                    }`}
                  >
                    #{tg}
                  </button>
                ))}
              </div>
            )}

            <textarea
              rows={4}
              value={compText}
              onChange={(e) => setCompText(e.target.value)}
              placeholder={composerType === 'story' ? '24시간 스토리에 남길 짧은 근황...' : '오늘 나눌 이야기, 웃긴 일, 은혜받은 한 줄을 자유롭게 적어보세요...'}
              className={`w-full p-3 rounded-2xl border text-[13.5px] outline-none resize-none ${darkLocal ? 'bg-black/40 border-white/15 text-white' : 'bg-slate-50 border-slate-200'}`}
            />

            {composerType === 'reels' && (
              <input
                type="url"
                value={compYtUrl}
                onChange={(e) => setCompYtUrl(e.target.value)}
                placeholder="유튜브 쇼츠 / 연습 영상 링크 붙여넣기"
                className={`w-full h-10 px-3 rounded-xl border text-[12.5px] outline-none ${darkLocal ? 'bg-black/40 border-white/15 text-white' : 'bg-slate-50 border-slate-200'}`}
              />
            )}

            <div className="flex items-center justify-between gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const r = new FileReader();
                    r.onload = () => setCompPhotoUrl(String(r.result || ''));
                    r.readAsDataURL(f);
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className={`h-9 px-3 rounded-xl border text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${darkLocal ? 'bg-white/5 border-white/15 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'}`}
              >
                <ImageIcon className="w-4 h-4 text-indigo-400" /> {compPhotoUrl ? '사진 변경' : '사진 첨부'}
              </button>
              <button type="submit" className="h-10 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[13px] font-black cursor-pointer">
                올리기
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 월간 Spiritual Wrapped 9:16 모달 */}
      <SpiritualWrappedModal
        isOpen={wrappedOpen}
        onClose={() => setWrappedOpen(false)}
        userName={userName}
        dept={dept}
        stats={wrappedStats}
        notify={notify}
      />

      {/* 모바일 전용 하단 5탭 네비게이션 바 (PC 화면 무영향 · 답답함 없는 원탭 탐색) */}
      <nav
        className={`md:hidden shrink-0 border-t px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 z-30 backdrop-blur-lg ${
          darkLocal ? 'bg-[#0E1018]/95 border-white/10' : 'bg-white/95 border-slate-200'
        }`}
      >
        {[
          { id: 'lounge', label: isYouth ? '라운지' : '아지트', icon: Home, onClick: () => setMainTab('lounge') },
          { id: 'agit', label: isYouth ? '2AM기도' : '공부·기도', icon: Flame, onClick: () => setMainTab('agit') },
          { id: 'compose', label: isYouth ? '글쓰기' : '올리기', icon: Plus, isPrimary: true, onClick: () => { setComposerType(mainTab === 'reels' ? 'reels' : 'feed'); setComposerOpen(true); } },
          { id: 'conti', label: '워십·콘티', icon: Music, onClick: () => setMainTab('conti') },
          { id: 'reels', label: isYouth ? '피드' : '릴스', icon: Video, onClick: () => setMainTab('reels') }
        ].map((tb) => {
          const IconC = tb.icon;
          const act = !tb.isPrimary && mainTab === tb.id;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={tb.onClick}
              className={`py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-black cursor-pointer transition-all active:scale-95 ${
                tb.isPrimary
                  ? isYouth
                    ? 'bg-slate-950 dark:bg-amber-400 text-white dark:text-black shadow-sm'
                    : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : act
                  ? isYouth
                    ? 'text-amber-600 dark:text-amber-300 bg-amber-500/10'
                    : 'text-indigo-600 dark:text-indigo-300 bg-indigo-500/10'
                  : darkLocal
                  ? 'text-slate-400'
                  : 'text-slate-500'
              }`}
            >
              <IconC className="w-[18px] h-[18px]" />
              <span className="leading-tight whitespace-nowrap">{tb.label}</span>
            </button>
          );
        })}
      </nav>

      {toast && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-[999] px-4 py-2.5 rounded-2xl bg-slate-950 dark:bg-amber-400 text-white dark:text-black text-[12px] font-black shadow-2xl border border-white/15 whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
