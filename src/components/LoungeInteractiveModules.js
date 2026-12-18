// src/components/LoungeInteractiveModules.js
// 해성교회 학생부(1419) · 청년부(2030) 라운지 v2 인터랙티브 핵심 모듈
// 1. LiveAgitRoomPanel: 3대 드롭인 아지트방 (새벽 수다방 · 뽀모도로 공부방 · 2AM 익명 촛불 기도실)
// 2. WorshipJamAndContiLab: 워십 잼 실시간 싱크·탄막 리액션·9:16 가사카드 저장 + 찬양팀 콘티 랩(본당 자막 스튜디오 1클릭 전송)
// 3. PartifulCrewAndBalanceHub: Partiful 스타일 번개·크루 RSVP + 1020 밸런스 게임 A vs B 진영 대결
// 4. SquadStreakAndWrappedModal: 단짝 스쿼드 불꽃 스트릭 깨우기 + 월간 Spiritual Wrapped 9:16 PNG 리캡 카드
import React, { useState, useEffect, useRef, useMemo } from 'react';
import html2canvas from 'html2canvas';
import {
  Bell,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Coffee,
  Download,
  Flame,
  HandHeart,
  Headphones,
  Heart,
  MapPin,
  MessageCircle,
  Monitor,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Share2,
  Trash2,
  Zap
} from 'lucide-react';

// =====================================================================
// 공통 유틸: 유튜브 ID 파싱 · 본당 송출 스튜디오 직결 · 영적5종세트 기도 자동 체크
// =====================================================================
export function parseYoutubeVideoId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

export function getLocalTodayYmd() {
  const o = new Date().getTimezoneOffset() * 60000;
  return new Date(Date.now() - o).toISOString().split('T')[0];
}

export function syncLoungePrayerToSpiritualFiveSet(prayerText) {
  try {
    const today = getLocalTodayYmd();
    const clean = String(prayerText || '').trim();
    if (clean) {
      const existing = JSON.parse(localStorage.getItem('globalPrayers') || '[]');
      const arr = Array.isArray(existing) ? existing : [];
      arr.unshift({
        id: Date.now(),
        text: `[라운지 합심기도] ${clean}`,
        status: 'praying',
        date: today
      });
      localStorage.setItem('globalPrayers', JSON.stringify(arr.slice(0, 200)));
    }
    const daily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
    const prev = daily[today] || {};
    daily[today] = {
      ...prev,
      checks: {
        ...(prev.checks || {}),
        기도하기: true,
        _manualOff_기도하기: false
      }
    };
    localStorage.setItem('qt_daily', JSON.stringify(daily));
    window.dispatchEvent(new Event('storage'));
    return true;
  } catch (_) {
    return false;
  }
}

export function exportContiSongToWorshipLive(song, deptLabel = '학생·청년부') {
  try {
    const CUES_KEY = 'haesung_worship_live_cues_v4';
    const BC_NAME = 'haesung_worship_live_bc_v4';
    const lines = String(song.lyrics || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const slides = [];
    if (lines.length === 0) {
      slides.push({
        id: `sl_lounge_${Date.now()}_0`,
        header: `${song.title} (${song.artist || deptLabel})`,
        text: `${song.title}\n${song.keySignature || ''} ${song.bpm ? `${song.bpm} BPM` : ''}`.trim(),
        sub: `${deptLabel} 라운지 콘티`
      });
    } else {
      for (let i = 0; i < lines.length; i += 2) {
        slides.push({
          id: `sl_lounge_${Date.now()}_${i}`,
          header: song.title,
          text: lines.slice(i, i + 2).join('\n'),
          sub: `${Math.floor(i / 2) + 1} / ${Math.ceil(lines.length / 2)}`
        });
      }
    }
    const newCue = {
      id: `cue_lounge_${Date.now()}`,
      type: 'song',
      title: `찬양 · ${song.title}${song.keySignature ? ` (${song.keySignature})` : ''}`,
      slides
    };
    const prevCues = JSON.parse(localStorage.getItem(CUES_KEY) || '[]');
    const nextCues = Array.isArray(prevCues) ? [...prevCues, newCue] : [newCue];
    localStorage.setItem(CUES_KEY, JSON.stringify(nextCues));
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(BC_NAME);
      bc.postMessage({ type: 'ADD_ART_CUE', cue: newCue });
      bc.close();
    }
    return newCue;
  } catch (_) {
    return null;
  }
}

export function exportFullSetlistToWorshipLive(songs, deptLabel = '청년부') {
  const created = [];
  (songs || []).forEach((s) => {
    const res = exportContiSongToWorshipLive(s, deptLabel);
    if (res) created.push(res);
  });
  return created.length;
}

// =====================================================================
// 1. 워십 잼(Worship Jam) + 실시간 가사 탄막 + 콘티 랩(Conti Lab) + 9:16 감성카드
// =====================================================================
const REHEARSAL_PARTS = ['인도', '보컬', '건반', '기타', '드럼', '방송'];
const DANMAKU_EMOTIONS = [
  { id: 'amen', label: '아멘', color: '#FDE047', bg: 'rgba(250, 204, 21, 0.22)' },
  { id: 'fire', label: '은혜폭발', color: '#FB923C', bg: 'rgba(251, 146, 60, 0.24)' },
  { id: 'tears', label: '눈물남', color: '#7DD3FC', bg: 'rgba(56, 189, 248, 0.22)' },
  { id: 'worship', label: '떼창중', color: '#C084FC', bg: 'rgba(192, 132, 252, 0.24)' }
];

export function WorshipJamAndContiLab({
  dept,
  isDark,
  songs = [],
  userName,
  onlineCount = 1,
  danmakuList = [],
  onSendDanmaku,
  onVoteSong,
  onAddSong,
  onUpdateSong,
  onDeleteSong,
  onShareConfession,
  notify
}) {
  const isYouth = dept === 'youth';
  const [activeSongId, setActiveSongId] = useState(songs[0]?.id || '');
  const [modeTab, setModeTab] = useState('jam'); // 'jam' | 'conti' | 'add'
  const [audioFocus, setAudioFocus] = useState(false);
  const [sleepMin, setSleepMin] = useState(0);
  const [sleepSecLeft, setSleepSecLeft] = useState(0);
  const [confessionInput, setConfessionInput] = useState('');
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [shareCardQuote, setShareCardQuote] = useState('');

  // 새 곡 신청 폼
  const [newTitle, setNewTitle] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newYtUrl, setNewYtUrl] = useState('');
  const [newKey, setNewKey] = useState('E Key');
  const [newBpm, setNewBpm] = useState('72');
  const [newLyrics, setNewLyrics] = useState('');

  // 콘티 메모 입력
  const [partTag, setPartTag] = useState('건반');
  const [partMemo, setPartMemo] = useState('');

  const cardExportRef = useRef(null);

  useEffect(() => {
    if (!songs.some((s) => s.id === activeSongId) && songs[0]) {
      setActiveSongId(songs[0].id);
    }
  }, [songs, activeSongId]);

  useEffect(() => {
    if (sleepSecLeft <= 0) return undefined;
    const t = setInterval(() => {
      setSleepSecLeft((prev) => {
        if (prev <= 1) {
          setSleepMin(0);
          notify?.('수면 타이머 종료 — 평안한 밤 되세요.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [sleepSecLeft, notify]);

  const sortedSongs = useMemo(
    () => [...songs].sort((a, b) => (b.votes || 0) - (a.votes || 0)),
    [songs]
  );
  const activeSong = sortedSongs.find((s) => s.id === activeSongId) || sortedSongs[0] || null;
  const activeYtId = parseYoutubeVideoId(activeSong?.youtubeUrl || '');
  const lyricLines = String(activeSong?.lyrics || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const cycleSleepTimer = () => {
    const seq = [0, 15, 30, 60];
    const next = seq[(seq.indexOf(sleepMin) + 1) % seq.length];
    setSleepMin(next);
    setSleepSecLeft(next * 60);
    if (next > 0) notify?.(`워십 잼 수면 타이머 ${next}분 설정`);
  };

  const handleCreateSong = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return notify?.('찬양 제목을 입력해 주세요.');
    onAddSong({
      title: newTitle.trim(),
      artist: newArtist.trim() || '워십팀',
      youtubeUrl: newYtUrl.trim(),
      keySignature: newKey.trim() || 'G Key',
      bpm: Number(newBpm) || 72,
      lyrics: newLyrics.trim(),
      votes: 1,
      votedBy: [userName],
      partNotes: [],
      partChecks: {},
      addedBy: userName
    });
    setNewTitle('');
    setNewArtist('');
    setNewYtUrl('');
    setNewLyrics('');
    setModeTab('jam');
  };

  const handleSubmitConfession = () => {
    const txt = confessionInput.trim();
    if (!txt || !activeSong) return;
    onSendDanmaku?.({ text: txt, label: userName, color: '#FDE047', bg: 'rgba(15, 23, 42, 0.82)' });
    onShareConfession?.(activeSong, txt);
    setShareCardQuote(txt);
    setConfessionInput('');
  };

  const handleAddPartMemo = () => {
    if (!partMemo.trim() || !activeSong) return;
    const nextNotes = [
      ...(activeSong.partNotes || []),
      { id: `pn_${Date.now()}`, part: partTag, author: userName, text: partMemo.trim(), at: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) }
    ];
    onUpdateSong(activeSong.id, { partNotes: nextNotes });
    setPartMemo('');
    notify?.(`[${partTag}] 리허설 메모 등록 완료`);
  };

  const handleTogglePartCheck = (part) => {
    if (!activeSong) return;
    const prev = activeSong.partChecks || {};
    const list = Array.isArray(prev[part]) ? prev[part] : [];
    const exists = list.includes(userName);
    const nextList = exists ? list.filter((u) => u !== userName) : [...list, userName];
    onUpdateSong(activeSong.id, { partChecks: { ...prev, [part]: nextList } });
  };

  const handleDownloadStoryCard = async () => {
    if (!cardExportRef.current) return;
    try {
      const canvas = await html2canvas(cardExportRef.current, { scale: 2, backgroundColor: '#0A0D16', useCORS: true });
      const a = document.createElement('a');
      a.download = `해성라운지_찬양카드_${(activeSong?.title || 'worship').replace(/\s+/g, '_')}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      notify?.('9:16 인스타 스토리 감성 카드 저장 완료!');
    } catch (_) {
      notify?.('이미지 저장에 실패했습니다.');
    }
  };

  const fmtTimer = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div
      className={`rounded-[24px] overflow-hidden border shadow-xl ${
        isYouth
          ? 'bg-[#0C0E14] border-white/10 text-white'
          : 'bg-[#101223] border-violet-500/25 text-white'
      }`}
    >
      {/* 상단 세션 바 */}
      <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full animate-pulse ${isYouth ? 'bg-amber-400' : 'bg-lime-400'}`} />
          <span className="text-[12px] font-black tracking-wide uppercase truncate">
            {isYouth ? '2030 WORSHIP JAM · LP SESSION' : '1419 워십 잼 · LIVE'}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10.5px] font-bold text-emerald-300 shrink-0">
            {onlineCount}명 함께 듣는 중
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAudioFocus((v) => !v)}
            className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer border ${
              audioFocus ? 'bg-indigo-500 border-indigo-400 text-white' : 'bg-white/5 border-white/15 text-slate-300'
            }`}
          >
            <Headphones className="w-3 h-3" /> 오디오
          </button>
          <button
            type="button"
            onClick={cycleSleepTimer}
            className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer border ${
              sleepSecLeft > 0 ? 'bg-amber-400/20 border-amber-400/60 text-amber-300' : 'bg-white/5 border-white/15 text-slate-300'
            }`}
          >
            <Clock className="w-3 h-3" /> {sleepSecLeft > 0 ? fmtTimer(sleepSecLeft) : '타이머'}
          </button>
        </div>
      </div>

      {/* 모드 전환 탭 */}
      <div className="px-4 pt-3 flex items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-xl bg-white/[0.06] border border-white/10 text-[11.5px] font-black">
          <button
            type="button"
            onClick={() => setModeTab('jam')}
            className={`px-3 py-1 rounded-lg cursor-pointer transition-colors ${
              modeTab === 'jam' ? (isYouth ? 'bg-amber-400 text-black' : 'bg-violet-500 text-white') : 'text-slate-400 hover:text-white'
            }`}
          >
            워십 잼
          </button>
          <button
            type="button"
            onClick={() => setModeTab('conti')}
            className={`px-3 py-1 rounded-lg cursor-pointer transition-colors ${
              modeTab === 'conti' ? (isYouth ? 'bg-amber-400 text-black' : 'bg-violet-500 text-white') : 'text-slate-400 hover:text-white'
            }`}
          >
            예배 콘티 랩
          </button>
          <button
            type="button"
            onClick={() => setModeTab('add')}
            className={`px-3 py-1 rounded-lg cursor-pointer transition-colors ${
              modeTab === 'add' ? 'bg-emerald-400 text-black' : 'text-slate-400 hover:text-white'
            }`}
          >
            + 곡 신청
          </button>
        </div>

        {activeSong && (
          <button
            type="button"
            onClick={() => {
              const res = exportContiSongToWorshipLive(activeSong, isYouth ? '청년부' : '학생부');
              if (res) notify?.(`[${activeSong.title}] 예배 자막·송출 스튜디오 큐시트로 전송 완료!`);
            }}
            className="h-7 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-400 hover:text-black border border-emerald-400/50 text-emerald-300 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
            title="이 찬양을 본당 예배 자막·송출 스튜디오로 즉시 보냅니다"
          >
            <Monitor className="w-3 h-3" /> 본당 자막전송
          </button>
        )}
      </div>

      {/* [1] 워십 잼 스테이지 */}
      {modeTab === 'jam' && activeSong && (
        <div className="p-4 space-y-3">
          {/* 비디오 / 오디오 스테이지 + 실시간 탄막 오버레이 */}
          <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-black">
            {audioFocus || !activeYtId ? (
              <div className="p-5 bg-gradient-to-br from-[#161B2E] via-[#111524] to-[#0B0D14] space-y-3 min-h-[175px] flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[18px] font-black text-white truncate">{activeSong.title}</div>
                    <div className="text-[12px] font-semibold text-slate-400 mt-0.5">
                      {activeSong.artist} · {activeSong.keySignature || 'G Key'} · {activeSong.bpm || 72} BPM
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                    <Music className="w-5 h-5 text-amber-300" />
                  </div>
                </div>
                {lyricLines.length > 0 && (
                  <div className="p-3 rounded-xl bg-black/35 border border-white/10 space-y-1">
                    {lyricLines.slice(0, 4).map((ln, idx) => (
                      <p key={idx} className={`text-[13px] leading-snug ${idx === 0 ? 'font-black text-white' : 'font-semibold text-white/55'}`}>
                        {ln}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full aspect-video relative">
                <iframe
                  src={`https://www.youtube.com/embed/${activeYtId}?rel=0&modestbranding=1&playsinline=1`}
                  title={activeSong.title}
                  className="w-full h-full border-0"
                  allow="autoplay; encrypted-media; fullscreen"
                  allowFullScreen
                />
              </div>
            )}

            {/* 실시간 플로팅 탄막 리액션 레이어 */}
            {danmakuList.length > 0 && (
              <div className="absolute inset-x-3 top-3 pointer-events-none flex flex-col gap-1.5 items-end z-20">
                {danmakuList.slice(-4).map((dm) => (
                  <span
                    key={dm.id}
                    style={{ backgroundColor: dm.bg || 'rgba(15,23,42,0.82)', color: dm.color || '#FDE047' }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-black backdrop-blur-md border border-white/15 shadow-lg animate-bounce"
                  >
                    {dm.label ? `${dm.label}: ` : ''}{dm.text}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 실시간 떼창 탄막 리액션 버튼 바 */}
          <div className="grid grid-cols-4 gap-1.5">
            {DANMAKU_EMOTIONS.map((em) => (
              <button
                key={em.id}
                type="button"
                onClick={() => onSendDanmaku?.({ text: em.label, label: userName, color: em.color, bg: em.bg })}
                className="h-8 rounded-xl bg-white/[0.06] hover:bg-white/15 active:scale-95 border border-white/10 text-[11.5px] font-black transition-all cursor-pointer"
                style={{ color: em.color }}
              >
                + {em.label}
              </button>
            ))}
          </div>

          {/* 실시간 찬양 한 줄 고백 + 9:16 인스타 스토리 카드 만들기 */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={confessionInput}
              onChange={(e) => setConfessionInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmitConfession()}
              placeholder="찬양 들으며 떠오른 고백 한 줄 (실시간 탄막 + 피드 공유)..."
              className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-white/[0.06] border border-white/10 text-[12.5px] text-white placeholder:text-slate-500 outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={handleSubmitConfession}
              className={`h-9 px-3.5 rounded-xl text-[12px] font-black cursor-pointer shrink-0 ${
                isYouth ? 'bg-amber-400 text-black' : 'bg-violet-500 text-white'
              }`}
            >
              공유
            </button>
            <button
              type="button"
              onClick={() => {
                setShareCardQuote(confessionInput.trim() || lyricLines.slice(0, 2).join('\n') || activeSong.title);
                setShareCardOpen(true);
              }}
              className="h-9 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              title="9:16 인스타 스토리 찬양 카드 만들기"
            >
              <Share2 className="w-3.5 h-3.5" /> 카드
            </button>
          </div>

          {/* 주간 셋리스트 & 다음 곡 투표 큐 */}
          <div className="space-y-1.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono font-bold text-slate-400">THIS WEEK SETLIST · 투표순 자동 예약 ({sortedSongs.length})</span>
              <button
                type="button"
                onClick={() => {
                  const cnt = exportFullSetlistToWorshipLive(sortedSongs, isYouth ? '청년부' : '학생부');
                  notify?.(`전체 셋리스트 ${cnt}곡을 예배 자막 스튜디오로 일괄 전송했습니다!`);
                }}
                className="text-[10.5px] font-bold text-emerald-300 hover:underline cursor-pointer"
              >
                전체 콘티 송출전송
              </button>
            </div>
            <div className="space-y-1.5">
              {sortedSongs.map((s, idx) => {
                const isSel = s.id === activeSong.id;
                const voted = Array.isArray(s.votedBy) && s.votedBy.includes(userName);
                return (
                  <div
                    key={s.id}
                    onClick={() => setActiveSongId(s.id)}
                    className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSel
                        ? isYouth
                          ? 'bg-amber-400/15 border-amber-400/70'
                          : 'bg-violet-500/20 border-violet-400/70'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-[11px] font-black text-slate-400 w-4 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13px] font-black text-white truncate">{s.title}</span>
                          {s.keySignature && (
                            <span className="px-1.5 py-[1px] rounded bg-white/10 text-[9.5px] font-mono font-bold text-amber-300 shrink-0">
                              {s.keySignature}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 truncate block">{s.artist} · {s.bpm || 72} BPM</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onVoteSong(s.id);
                      }}
                      className={`h-7 px-2.5 rounded-full border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                        voted
                          ? 'bg-rose-500/20 border-rose-400/60 text-rose-300'
                          : 'bg-white/5 border-white/15 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Heart className={`w-3 h-3 ${voted ? 'fill-current' : ''}`} /> {s.votes || 0}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* [2] 예배 콘티 랩 (찬양팀 파트별 연습 체크 & 리허설 메모) */}
      {modeTab === 'conti' && activeSong && (
        <div className="p-4 space-y-3.5 text-[12px]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div>
              <div className="text-[15px] font-black text-white">{activeSong.title}</div>
              <div className="text-[11px] text-slate-400">
                {activeSong.artist} · {activeSong.keySignature || 'Key 미정'} · {activeSong.bpm || 72} BPM
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={activeSong.keySignature || ''}
                onChange={(e) => onUpdateSong(activeSong.id, { keySignature: e.target.value })}
                placeholder="E Key"
                className="w-16 h-7 px-2 rounded-lg bg-white/10 border border-white/15 text-[11px] font-mono text-amber-300 text-center outline-none"
              />
              <input
                type="number"
                value={activeSong.bpm || 72}
                onChange={(e) => onUpdateSong(activeSong.id, { bpm: Number(e.target.value) || 72 })}
                className="w-14 h-7 px-2 rounded-lg bg-white/10 border border-white/15 text-[11px] font-mono text-sky-300 text-center outline-none"
              />
              {songs.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteSong(activeSong.id)}
                  className="h-7 px-2 rounded-lg bg-red-500/20 text-red-300 cursor-pointer"
                  title="곡 삭제"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* 파트별 연습 완료 체크보드 */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-black text-amber-300 block">파트별 이번 주 연습 완료 체크 (탭하여 체크)</span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {REHEARSAL_PARTS.map((pt) => {
                const members = Array.isArray(activeSong.partChecks?.[pt]) ? activeSong.partChecks[pt] : [];
                const mine = members.includes(userName);
                return (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => handleTogglePartCheck(pt)}
                    className={`p-2 rounded-xl border text-center cursor-pointer transition-all ${
                      mine
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : members.length > 0
                        ? 'bg-white/10 border-white/20 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-400'
                    }`}
                  >
                    <div className="text-[11.5px] font-black">{pt}</div>
                    <div className="text-[9.5px] font-mono mt-0.5 truncate">
                      {members.length > 0 ? members.join(',') : '대기'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 파트별 리허설 합주 메모 (전조 · 브릿지 · 드럼 빌드업 등) */}
          <div className="space-y-2">
            <span className="text-[11px] font-black text-sky-300 block">합주 · 리허설 디렉팅 메모</span>
            <div className="flex items-center gap-1.5">
              <select
                value={partTag}
                onChange={(e) => setPartTag(e.target.value)}
                className="h-8 px-2 rounded-lg bg-[#181D2B] border border-white/15 text-[11px] font-bold text-white outline-none shrink-0"
              >
                {REHEARSAL_PARTS.map((pt) => <option key={pt} value={pt}>{pt}</option>)}
              </select>
              <input
                type="text"
                value={partMemo}
                onChange={(e) => setPartMemo(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddPartMemo()}
                placeholder="예: 브릿지 후렴 2번 반복 + G->A 전조"
                className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-white/[0.06] border border-white/15 text-[11.5px] text-white outline-none"
              />
              <button
                type="button"
                onClick={handleAddPartMemo}
                className="h-8 px-3 rounded-lg bg-sky-400 text-black text-[11px] font-black cursor-pointer shrink-0"
              >
                추가
              </button>
            </div>
            <div className="space-y-1.5 max-h-[140px] overflow-y-auto">
              {(activeSong.partNotes || []).length === 0 ? (
                <div className="py-3 text-center text-[11px] text-slate-500">아직 등록된 합주 디렉팅 메모가 없습니다.</div>
              ) : (
                (activeSong.partNotes || []).map((pn) => (
                  <div key={pn.id} className="px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2 text-[11.5px]">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-black shrink-0">{pn.part}</span>
                      <span className="text-slate-100 break-keep">{pn.text}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0">{pn.author}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 가사 확인 및 자막 직결 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400">찬양 가사 (본당 자막 스튜디오 전송 시 2줄 자동 분할)</span>
            </div>
            <textarea
              rows={4}
              value={activeSong.lyrics || ''}
              onChange={(e) => onUpdateSong(activeSong.id, { lyrics: e.target.value })}
              placeholder="찬양 가사를 붙여넣어 두면 버튼 한 번으로 본당 예배 자막이 완성됩니다..."
              className="w-full p-2.5 rounded-xl bg-black/40 border border-white/15 text-[11.5px] text-white outline-none resize-none leading-relaxed"
            />
          </div>
        </div>
      )}

      {/* [3] 새 찬양 신청 폼 */}
      {modeTab === 'add' && (
        <form onSubmit={handleCreateSong} className="p-4 space-y-2.5 text-[12px]">
          <div className="grid grid-cols-2 gap-2">
            <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="찬양 제목 *" className="h-9 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-white outline-none" />
            <input type="text" value={newArtist} onChange={(e) => setNewArtist(e.target.value)} placeholder="아티스트 (예: WELOVE, 마커스)" className="h-9 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-white outline-none" />
          </div>
          <div className="grid grid-cols-12 gap-2">
            <input type="url" value={newYtUrl} onChange={(e) => setNewYtUrl(e.target.value)} placeholder="유튜브 링크 (선택)" className="col-span-6 h-9 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-white outline-none" />
            <input type="text" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="E Key" className="col-span-3 h-9 px-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-white outline-none text-center" />
            <input type="number" value={newBpm} onChange={(e) => setNewBpm(e.target.value)} placeholder="BPM" className="col-span-3 h-9 px-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-white outline-none text-center" />
          </div>
          <textarea rows={3} value={newLyrics} onChange={(e) => setNewLyrics(e.target.value)} placeholder="가사 붙여넣기 (선택 — 본당 자막 스튜디오로 바로 보낼 수 있어요)" className="w-full p-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-white outline-none resize-none" />
          <button type="submit" className="w-full h-10 rounded-xl bg-emerald-400 text-black text-[13px] font-black cursor-pointer">
            이번 주 워십 잼 큐에 신청하기
          </button>
        </form>
      )}

      {/* 9:16 인스타 스토리 찬양 감성 카드 모달 */}
      {shareCardOpen && activeSong && (
        <div className="fixed inset-0 z-[960] bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setShareCardOpen(false)}>
          <div className="w-full max-w-[340px] space-y-3" onClick={(e) => e.stopPropagation()}>
            <div
              ref={cardExportRef}
              className="aspect-[9/16] w-full rounded-[28px] p-7 flex flex-col justify-between relative overflow-hidden border border-white/20 shadow-2xl"
              style={{
                background: isYouth
                  ? 'radial-gradient(circle at 20% 15%, #3B2667 0%, #121521 55%, #07090F 100%)'
                  : 'radial-gradient(circle at 80% 15%, #5B21B6 0%, #1E1B4B 50%, #090A14 100%)'
              }}
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-white/70">
                <span>HAESUNG {isYouth ? '2030' : '1419'} AGIT</span>
                <span>{getLocalTodayYmd()}</span>
              </div>
              <div className="space-y-4 my-auto">
                <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-black text-amber-300">
                  {activeSong.title} · {activeSong.artist}
                </span>
                <p className="text-[22px] font-black text-white leading-[1.45] whitespace-pre-line break-keep">
                  "{shareCardQuote}"
                </p>
              </div>
              <div className="pt-4 border-t border-white/15 flex items-center justify-between text-[11.5px] text-white/75 font-bold">
                <span>by {userName}</span>
                <span className="text-amber-300">WORSHIP JAM</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={handleDownloadStoryCard} className="h-11 rounded-2xl bg-amber-400 text-black text-[13px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Download className="w-4 h-4" /> 이미지 저장
              </button>
              <button type="button" onClick={() => setShareCardOpen(false)} className="h-11 rounded-2xl bg-white/15 text-white text-[13px] font-bold cursor-pointer">
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 2. LIVE 아지트 드롭인 방 3종 (새벽 수다방 · 뽀모도로 공부방 · 2AM 익명 촛불 기도실)
// =====================================================================
export function LiveAgitRoomPanel({
  dept,
  isDark,
  userName,
  onlinePeers = [],
  chatMessages = [],
  prayers = [],
  onSendChat,
  onAddPrayer,
  onPrayTogether,
  onSyncPomodoro,
  sharedPomodoro,
  notify
}) {
  const isYouth = dept === 'youth';
  const focusDefaultSec = isYouth ? 50 * 60 : 25 * 60;
  const breakDefaultSec = isYouth ? 15 * 60 : 5 * 60;

  const [roomTab, setRoomTab] = useState(isYouth ? 'prayer' : 'study'); // 학생부=공부방 우선, 청년부=2AM기도실 우선
  const [chatInput, setChatInput] = useState('');
  const [prayerInput, setPrayerInput] = useState('');
  const [prayerAnon, setPrayerAnon] = useState(true);
  const [prayingTargetId, setPrayingTargetId] = useState('');
  const [prayCountdown, setPrayCountdown] = useState(0);

  // 뽀모도로 / 딥워크 로컬 카운트다운 (공유 상태 동기화)
  const [pomoSec, setPomoSec] = useState(focusDefaultSec);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoMode, setPomoMode] = useState('focus'); // 'focus' | 'break'
  const [myStudyGoal, setMyStudyGoal] = useState('');

  useEffect(() => {
    setRoomTab(dept === 'youth' ? 'prayer' : 'study');
    setPomoRunning(false);
    setPomoMode('focus');
    setPomoSec(dept === 'youth' ? 50 * 60 : 25 * 60);
  }, [dept]);

  useEffect(() => {
    if (!sharedPomodoro) return;
    setPomoMode(sharedPomodoro.mode || 'focus');
    setPomoRunning(Boolean(sharedPomodoro.running));
    if (sharedPomodoro.running && sharedPomodoro.endsAt) {
      const rem = Math.max(0, Math.round((sharedPomodoro.endsAt - Date.now()) / 1000));
      setPomoSec(rem);
    } else if (typeof sharedPomodoro.remainSec === 'number') {
      setPomoSec(sharedPomodoro.remainSec);
    }
  }, [sharedPomodoro]);

  useEffect(() => {
    if (!pomoRunning) return undefined;
    const t = setInterval(() => {
      setPomoSec((s) => {
        if (s <= 1) {
          setPomoRunning(false);
          notify?.(pomoMode === 'focus' ? (isYouth ? '50분 딥워크 완료! 잠시 쉬며 묵상해요.' : '25분 집중 완료! 5분 쉬면서 스트레칭해요.') : '휴식 끝! 다시 집중 타임 시작해볼까요?');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [pomoRunning, pomoMode, isYouth, notify]);

  // 1분 합심 기도 카운트다운 타이머
  useEffect(() => {
    if (prayCountdown <= 0) return undefined;
    const t = setInterval(() => {
      setPrayCountdown((s) => {
        if (s <= 1) {
          setPrayingTargetId('');
          notify?.('1분 합심 기도 완료! 메인 [영적5종세트] 기도도 자동 체크되었어요.');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [prayCountdown, notify]);

  const handleStartPraying = (pr) => {
    setPrayingTargetId(pr.id);
    setPrayCountdown(60);
    onPrayTogether(pr.id);
    syncLoungePrayerToSpiritualFiveSet(pr.text);
    notify?.('1분 합심 기도 시작! 지금 같은 마음으로 기도하고 있어요.');
  };

  const handleSubmitPrayer = (e) => {
    e.preventDefault();
    if (!prayerInput.trim()) return;
    onAddPrayer({
      text: prayerInput.trim(),
      author: prayerAnon ? '익명의 촛불' : userName,
      isAnon: prayerAnon,
      candleCount: 1,
      prayedBy: [userName],
      createdAt: new Date().toISOString()
    });
    syncLoungePrayerToSpiritualFiveSet(prayerInput.trim());
    setPrayerInput('');
  };

  const handleTogglePomodoro = () => {
    const nextRun = !pomoRunning;
    const baseSec = pomoSec > 0 ? pomoSec : pomoMode === 'focus' ? focusDefaultSec : breakDefaultSec;
    setPomoRunning(nextRun);
    onSyncPomodoro?.({
      mode: pomoMode,
      running: nextRun,
      remainSec: baseSec,
      endsAt: nextRun ? Date.now() + baseSec * 1000 : null,
      host: userName
    });
  };

  const handleSwitchPomoMode = (nextMode) => {
    const sec = nextMode === 'focus' ? focusDefaultSec : breakDefaultSec;
    setPomoMode(nextMode);
    setPomoSec(sec);
    setPomoRunning(false);
    onSyncPomodoro?.({ mode: nextMode, running: false, remainSec: sec, endsAt: null, host: userName });
  };

  const cardSurface = isDark ? 'bg-[#141720] border-[#252A38] text-white' : 'bg-white border-slate-200 text-slate-900';
  const fmtMMSS = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className={`rounded-[24px] border overflow-hidden shadow-sm ${cardSurface}`}>
      {/* 3대 드롭인 방 탭 (학생부: 25분 공부방 우선 / 청년부: 2AM 촛불기도실 우선) */}
      <div className={`p-2 border-b grid grid-cols-3 gap-1.5 text-[11.5px] font-black ${isDark ? 'border-[#252A38] bg-[#10131C]' : 'border-slate-100 bg-slate-50'}`}>
        {(isYouth
          ? [
              { id: 'prayer', label: '2AM 촛불기도실', icon: Flame },
              { id: 'study', label: '50분 딥워크·QT', icon: BookOpen },
              { id: 'chat', label: '퇴근후 라운지톡', icon: MessageCircle }
            ]
          : [
              { id: 'study', label: '25분 공부방', icon: BookOpen },
              { id: 'prayer', label: '밤기도 촛불실', icon: Flame },
              { id: 'chat', label: '야자끝 수다방', icon: MessageCircle }
            ]
        ).map((rt) => {
          const Ic = rt.icon;
          const act = roomTab === rt.id;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => setRoomTab(rt.id)}
              className={`h-9 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                act
                  ? rt.id === 'prayer'
                    ? 'bg-amber-400 text-black shadow-xs'
                    : isYouth
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-black shadow-xs'
                    : 'bg-indigo-600 text-white shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Ic className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{rt.label}</span>
            </button>
          );
        })}
      </div>

      {/* [방 1] 2AM 익명 촛불 기도실 */}
      {roomTab === 'prayer' && (
        <div className="p-4 bg-gradient-to-b from-[#0E111B] via-[#121624] to-[#0B0D14] text-white space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[14px] font-black text-amber-300 flex items-center gap-1.5">
                <Flame className="w-4 h-4 fill-amber-400 text-amber-300" />
                <span>2AM 심야 촛불 합심 기도실</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                익명으로 진심을 남기면 친구들이 1분간 함께 촛불을 밝히고 기도해 줍니다.
              </p>
            </div>
            {prayCountdown > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-amber-400 text-black text-[11px] font-mono font-black shrink-0 animate-pulse">
                기도중 {prayCountdown}s
              </span>
            )}
          </div>

          <form onSubmit={handleSubmitPrayer} className="space-y-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={prayerInput}
                onChange={(e) => setPrayerInput(e.target.value)}
                placeholder="지금 가장 무거운 고민이나 기도제목을 조용히 올려보세요..."
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-white/[0.07] border border-white/15 text-[12.5px] text-white placeholder:text-slate-500 outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="h-10 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-[12px] font-black cursor-pointer shrink-0"
              >
                촛불켜기
              </button>
            </div>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 font-semibold cursor-pointer">
              <input type="checkbox" checked={prayerAnon} onChange={(e) => setPrayerAnon(e.target.checked)} className="accent-amber-400" />
              <span>완전 익명으로 올리기 (이름 비공개)</span>
            </label>
          </form>

          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-0.5">
            {prayers.map((pr) => {
              const isPrayingThis = prayingTargetId === pr.id && prayCountdown > 0;
              const candlePower = Math.min(1, 0.25 + (pr.candleCount || 1) * 0.12);
              return (
                <div
                  key={pr.id}
                  style={{
                    boxShadow: isPrayingThis ? '0 0 24px rgba(251, 191, 36, 0.35)' : `0 0 ${Math.round(candlePower * 16)}px rgba(251, 191, 36, 0.12)`
                  }}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isPrayingThis
                      ? 'bg-amber-400/15 border-amber-400'
                      : 'bg-white/[0.04] border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[10.5px]">
                        <span className="font-bold text-amber-300">{pr.author}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-slate-400 font-mono">촛불 {pr.candleCount || 1}개 켜짐</span>
                      </div>
                      <p className="text-[13.5px] font-bold text-white leading-relaxed break-keep">{pr.text}</p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-[10.5px] text-slate-400 truncate">
                      {Array.isArray(pr.prayedBy) && pr.prayedBy.length > 0
                        ? `${pr.prayedBy.slice(0, 3).join(', ')}${pr.prayedBy.length > 3 ? ` 외 ${pr.prayedBy.length - 3}명` : ''} 기도함`
                        : '첫 번째 촛불을 밝혀주세요'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStartPraying(pr)}
                      className={`h-8 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0 transition-all active:scale-95 ${
                        isPrayingThis
                          ? 'bg-amber-400 text-black'
                          : 'bg-amber-400/20 hover:bg-amber-400 hover:text-black border border-amber-400/45 text-amber-200'
                      }`}
                    >
                      <HandHeart className="w-3.5 h-3.5" />
                      <span>{isPrayingThis ? `1분 기도 중 (${prayCountdown}s)` : '지금 1분 같이 기도'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* [방 2] 공부 · 야자 뽀모도로방 (실시간 동기화 타이머) */}
      {roomTab === 'study' && (
        <div className="p-4 space-y-4">
          <div className="p-5 rounded-2xl bg-gradient-to-br from-[#131829] to-[#0B0E18] text-white text-center space-y-3 border border-indigo-500/30">
            <div className="inline-flex p-1 rounded-xl bg-white/10 text-[11px] font-black">
              <button
                type="button"
                onClick={() => handleSwitchPomoMode('focus')}
                className={`px-3 py-1 rounded-lg cursor-pointer ${pomoMode === 'focus' ? 'bg-lime-400 text-black' : 'text-slate-300'}`}
              >
                {isYouth ? '50분 딥워크·스터디' : '25분 집중 공부'}
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPomoMode('break')}
                className={`px-3 py-1 rounded-lg cursor-pointer ${pomoMode === 'break' ? 'bg-sky-400 text-black' : 'text-slate-300'}`}
              >
                {isYouth ? '15분 묵상·QT' : '5분 휴식 · 수다'}
              </button>
            </div>

            <div className="text-[48px] font-mono font-black tracking-tight tabular-nums leading-none">
              {fmtMMSS(pomoSec)}
            </div>
            <div className="text-[11.5px] text-slate-400">
              {sharedPomodoro?.host ? `${sharedPomodoro.host}님이 방 타이머를 동기화 중` : '타이머를 시작하면 접속 중인 친구들과 시간이 함께 흐릅니다'}
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleTogglePomodoro}
                className={`h-10 px-6 rounded-xl text-[13px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                  pomoRunning ? 'bg-amber-400 text-black' : 'bg-lime-400 text-black'
                }`}
              >
                {pomoRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{pomoRunning ? '일시정지' : '다같이 집중 시작'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPomoMode(pomoMode)}
                className="h-10 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> 리셋
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={myStudyGoal}
              onChange={(e) => setMyStudyGoal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && myStudyGoal.trim()) {
                  onSendChat(`[공부목표] ${myStudyGoal.trim()}`);
                  setMyStudyGoal('');
                  notify?.('공부 목표를 아지트에 공유했어요!');
                }
              }}
              placeholder={dept === 'youth' ? '오늘 목표 (예: 자격증 인강 2강 끝내기, 이력서 정리)' : '오늘 목표 (예: 영어 단어 50개, 수학 프린트 3장)'}
              className={`flex-1 h-9 px-3 rounded-xl border text-[12px] outline-none ${isDark ? 'bg-[#0E1119] border-[#262C3D] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
            />
            <button
              type="button"
              onClick={() => {
                if (!myStudyGoal.trim()) return;
                onSendChat(`[공부목표] ${myStudyGoal.trim()}`);
                setMyStudyGoal('');
                notify?.('공부 목표 선언 완료!');
              }}
              className="h-9 px-3 rounded-xl bg-indigo-600 text-white text-[11.5px] font-black cursor-pointer shrink-0"
            >
              목표선언
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-bold text-slate-400">지금 깨어있는 멤버:</span>
            {onlinePeers.map((p, idx) => (
              <span key={`${p.name}_${idx}`} className={`px-2 py-0.5 rounded-full font-bold ${isDark ? 'bg-white/10 text-emerald-300' : 'bg-emerald-50 text-emerald-700'}`}>
                {p.name}{p.note ? ` · ${p.note}` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* [방 3] 새벽 수다 · 야식방 (실시간 라이브 채팅) */}
      {roomTab === 'chat' && (
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-sb pb-0.5">
            {(isYouth ? ['오늘 퇴근길 추천 찬양은?', '주일 예배 후 커피 한 잔?', '이번 주 감사한 일 한 가지', '요즘 읽는 책·QT 나눔'] : ['야식 뭐 먹을지 추천좀', '주일 예배 몇 시에 모여?', '오늘 학교에서 제일 웃겼던 일', '시험 화이팅 응원!']).map((ice) => (
              <button
                key={ice}
                type="button"
                onClick={() => onSendChat(ice)}
                className={`h-7 px-2.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
                  isDark ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/15' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                }`}
              >
                + {ice}
              </button>
            ))}
          </div>

          <div className={`rounded-2xl p-3 space-y-2 h-[250px] overflow-y-auto border ${isDark ? 'bg-[#0C0E15] border-[#222736]' : 'bg-slate-50 border-slate-200'}`}>
            {chatMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-[12px] gap-1">
                <Coffee className="w-5 h-5 opacity-60" />
                <span>아지트 불이 켜졌어요! 첫 인사를 남겨보세요.</span>
              </div>
            ) : (
              chatMessages.map((msg) => {
                const mine = msg.author === userName;
                return (
                  <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <span className="text-[10px] font-bold text-slate-400 px-1 mb-0.5">
                      {msg.author} · {msg.time}
                    </span>
                    <div
                      className={`max-w-[82%] px-3 py-2 rounded-2xl text-[12.5px] font-semibold leading-snug break-keep ${
                        mine
                          ? 'bg-indigo-600 text-white rounded-tr-sm'
                          : isDark
                          ? 'bg-[#1A1F2E] text-slate-100 rounded-tl-sm'
                          : 'bg-white border border-slate-200 text-slate-900 rounded-tl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              onSendChat(chatInput.trim());
              setChatInput('');
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="수다방에 메시지 보내기..."
              className={`flex-1 h-10 px-3.5 rounded-xl border text-[13px] outline-none ${isDark ? 'bg-[#0C0E15] border-[#262C3D] text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
            />
            <button type="submit" className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[12.5px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0">
              <Send className="w-3.5 h-3.5" /> 전송
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 3. Partiful 스타일 번개·크루 RSVP + 1020 신앙 밸런스 게임 진영 대결
// =====================================================================
const VIBE_GRADIENTS = [
  'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
  'linear-gradient(135deg, #0F766E 0%, #0EA5E9 100%)',
  'linear-gradient(135deg, #BE123C 0%, #EA580C 100%)',
  'linear-gradient(135deg, #1E293B 0%, #334155 100%)'
];

export function PartifulCrewAndBalanceHub({
  dept,
  isDark,
  userName,
  crews = [],
  polls = [],
  onCreateCrew,
  onRsvpCrew,
  onVotePoll,
  onCommentPoll,
  onCreatePoll,
  notify
}) {
  const [showCrewForm, setShowCrewForm] = useState(false);
  const [crewTitle, setCrewTitle] = useState('');
  const [crewWhen, setCrewWhen] = useState('이번 주일 예배 직후');
  const [crewPlace, setCrewPlace] = useState('교회 앞 집결');
  const [crewMax, setCrewMax] = useState(6);
  const [crewVibeIdx, setCrewVibeIdx] = useState(0);

  const [showPollForm, setShowPollForm] = useState(false);
  const [pollQ, setPollQ] = useState('');
  const [pollA, setPollA] = useState('');
  const [pollB, setPollB] = useState('');
  const [pollCommentMap, setPollCommentMap] = useState({});

  const cardSurface = isDark ? 'bg-[#141720] border-[#252A38] text-white' : 'bg-white border-slate-200 text-slate-900';

  const handleAddCrew = (e) => {
    e.preventDefault();
    if (!crewTitle.trim()) return notify?.('번개/크루 이름을 입력해 주세요.');
    onCreateCrew({
      title: crewTitle.trim(),
      whenLabel: crewWhen.trim() || '시간 협의',
      place: crewPlace.trim() || '장소 협의',
      maxMembers: Number(crewMax) || 6,
      vibeBg: VIBE_GRADIENTS[crewVibeIdx % VIBE_GRADIENTS.length],
      host: userName,
      rsvps: { [userName]: 'going' }
    });
    setCrewTitle('');
    setShowCrewForm(false);
  };

  const handleAddPoll = (e) => {
    e.preventDefault();
    if (!pollQ.trim() || !pollA.trim() || !pollB.trim()) return notify?.('질문과 A/B 선택지를 모두 입력해 주세요.');
    onCreatePoll({
      question: pollQ.trim(),
      optA: pollA.trim(),
      optB: pollB.trim(),
      votesA: [userName],
      votesB: [],
      comments: []
    });
    setPollQ(''); setPollA(''); setPollB('');
    setShowPollForm(false);
  };

  const isYouth = dept === 'youth';

  const crewSection = (
    <section className={`rounded-[24px] border p-4 space-y-3 shadow-sm ${cardSurface}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            <h3 className="text-[14.5px] font-black tracking-tight">
              {dept === 'youth' ? '2030 크루 · 번개 팟' : '1419 떡볶이·카공·찬양 번개'} ({crews.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowCrewForm((v) => !v)}
            className={`h-8 px-3 rounded-full text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer ${isYouth ? "bg-slate-950 dark:bg-amber-400 text-white dark:text-black" : "bg-indigo-600 hover:bg-indigo-500 text-white"}`}
          >
            <Plus className="w-3.5 h-3.5" /> {isYouth ? "크루 개설" : "번개 열기"}
          </button>
        </div>

        {showCrewForm && (
          <form onSubmit={handleAddCrew} className={`p-3.5 rounded-2xl border space-y-2.5 text-[12px] ${isDark ? 'bg-[#0E1119] border-[#262C3D]' : 'bg-slate-50 border-slate-200'}`}>
            <input type="text" value={crewTitle} onChange={(e) => setCrewTitle(e.target.value)} placeholder="예: 주일 예배 후 마라탕 팟 / 한강 5km 찬양 러닝" className={`w-full h-9 px-3 rounded-xl border outline-none font-bold ${isDark ? 'bg-[#141824] border-[#2E3548] text-white' : 'bg-white border-slate-200'}`} />
            <div className="grid grid-cols-3 gap-2">
              <input type="text" value={crewWhen} onChange={(e) => setCrewWhen(e.target.value)} placeholder="일시" className={`h-9 px-2.5 rounded-xl border outline-none ${isDark ? 'bg-[#141824] border-[#2E3548] text-white' : 'bg-white border-slate-200'}`} />
              <input type="text" value={crewPlace} onChange={(e) => setCrewPlace(e.target.value)} placeholder="장소" className={`h-9 px-2.5 rounded-xl border outline-none ${isDark ? 'bg-[#141824] border-[#2E3548] text-white' : 'bg-white border-slate-200'}`} />
              <input type="number" min={2} max={30} value={crewMax} onChange={(e) => setCrewMax(Number(e.target.value))} placeholder="정원" className={`h-9 px-2.5 rounded-xl border outline-none text-center ${isDark ? 'bg-[#141824] border-[#2E3548] text-white' : 'bg-white border-slate-200'}`} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {VIBE_GRADIENTS.map((bg, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCrewVibeIdx(i)}
                    style={{ background: bg }}
                    className={`w-6 h-6 rounded-full cursor-pointer ${crewVibeIdx === i ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-900' : ''}`}
                  />
                ))}
              </div>
              <button type="submit" className="h-8 px-4 rounded-xl bg-amber-400 text-black font-black cursor-pointer">
                파티 카드 생성
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {crews.map((cr) => {
            const rsvps = cr.rsvps || {};
            const goingList = Object.entries(rsvps).filter(([, st]) => st === 'going').map(([nm]) => nm);
            const maybeList = Object.entries(rsvps).filter(([, st]) => st === 'maybe').map(([nm]) => nm);
            const mySt = rsvps[userName] || '';
            return (
              <div key={cr.id} className={`rounded-2xl overflow-hidden border flex flex-col justify-between ${isDark ? 'border-white/10 bg-[#10131C]' : 'border-slate-200 bg-white'}`}>
                {/* Partiful 스타일 포스터 상단 */}
                <div style={{ background: cr.vibeBg || VIBE_GRADIENTS[0] }} className="p-3.5 text-white space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold text-white/85">
                    <span>HOST · {cr.host}</span>
                    <span className="px-2 py-0.5 rounded-full bg-black/30 font-mono">
                      {goingList.length} / {cr.maxMembers || 6}명
                    </span>
                  </div>
                  <div className="text-[15.5px] font-black leading-snug break-keep">{cr.title}</div>
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold text-white/90 pt-0.5">
                    <span className="inline-flex items-center gap-1"><Calendar className="w-3 h-3" /> {cr.whenLabel}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {cr.place}</span>
                  </div>
                </div>

                {/* 참석자 아바타 스택 + 3단 RSVP 칩 */}
                <div className="p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1 flex-wrap min-w-0">
                      {goingList.slice(0, 5).map((nm) => (
                        <span key={nm} className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 dark:text-emerald-300 font-black text-[10.5px]">
                          {nm}
                        </span>
                      ))}
                      {goingList.length > 5 && <span className="text-[10px] text-slate-400">+{goingList.length - 5}</span>}
                      {goingList.length === 0 && <span className="text-slate-400">첫 번째 참석자가 되어보세요</span>}
                    </div>
                    {maybeList.length > 0 && <span className="text-[10px] text-amber-500 shrink-0">고민 {maybeList.length}</span>}
                  </div>

                  <div className="grid grid-cols-3 gap-1 text-[11px] font-black">
                    {[
                      { id: 'going', label: isYouth ? '참여할게요' : '무조건 감', cls: 'bg-emerald-500 text-black' },
                      { id: 'maybe', label: isYouth ? '일정 조율중' : '눈치보는중', cls: 'bg-amber-400 text-black' },
                      { id: 'heart', label: isYouth ? '응원해요' : '마음만함께', cls: 'bg-indigo-500 text-white' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onRsvpCrew(cr.id, mySt === opt.id ? '' : opt.id)}
                        className={`h-8 rounded-xl cursor-pointer transition-all active:scale-95 ${
                          mySt === opt.id
                            ? opt.cls
                            : isDark
                            ? 'bg-white/[0.06] text-slate-300 hover:bg-white/15'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
  );

  const pollSection = (
    <section className={`rounded-[24px] border p-4 space-y-3 shadow-sm ${cardSurface}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <h3 className="text-[14.5px] font-black tracking-tight">{isYouth ? "2030 스몰토크 · 라이프 토픽" : "1419 밸런스 게임 · 진영 배틀"}</h3>
          </div>
          <button
            type="button"
            onClick={() => setShowPollForm((v) => !v)}
            className={`h-7 px-2.5 rounded-full text-[11px] font-bold cursor-pointer border ${isDark ? 'bg-white/5 border-white/15 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'}`}
          >
            + 투표 제안
          </button>
        </div>

        {showPollForm && (
          <form onSubmit={handleAddPoll} className={`p-3 rounded-2xl border space-y-2 text-[12px] ${isDark ? 'bg-[#0E1119] border-[#262C3D]' : 'bg-slate-50 border-slate-200'}`}>
            <input type="text" value={pollQ} onChange={(e) => setPollQ(e.target.value)} placeholder="밸런스 게임 질문 (예: 수련회 새벽 2시 vs 아침 6시)" className={`w-full h-9 px-3 rounded-xl border outline-none font-bold ${isDark ? 'bg-[#141824] border-[#2E3548] text-white' : 'bg-white border-slate-200'}`} />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={pollA} onChange={(e) => setPollA(e.target.value)} placeholder="A 선택지" className={`h-9 px-3 rounded-xl border outline-none ${isDark ? 'bg-[#141824] border-[#2E3548] text-white' : 'bg-white border-slate-200'}`} />
              <input type="text" value={pollB} onChange={(e) => setPollB(e.target.value)} placeholder="B 선택지" className={`h-9 px-3 rounded-xl border outline-none ${isDark ? 'bg-[#141824] border-[#2E3548] text-white' : 'bg-white border-slate-200'}`} />
            </div>
            <button type="submit" className="w-full h-8 rounded-xl bg-indigo-600 text-white font-black cursor-pointer">투표 올리기</button>
          </form>
        )}

        <div className="space-y-3">
          {polls.map((pl) => {
            const vA = Array.isArray(pl.votesA) ? pl.votesA : [];
            const vB = Array.isArray(pl.votesB) ? pl.votesB : [];
            const total = vA.length + vB.length;
            const pctA = total > 0 ? Math.round((vA.length / total) * 100) : 50;
            const pctB = total > 0 ? 100 - pctA : 50;
            const mySide = vA.includes(userName) ? 'A' : vB.includes(userName) ? 'B' : '';
            const cText = pollCommentMap[pl.id] || '';

            return (
              <div key={pl.id} className={`p-3.5 rounded-2xl border space-y-2.5 ${isDark ? 'bg-[#0F121B] border-[#23293A]' : 'bg-slate-50/80 border-slate-200'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-black break-keep">{pl.question}</span>
                  <span className="text-[10.5px] font-mono text-slate-400 shrink-0">{total}명 참여</span>
                </div>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onVotePoll(pl.id, 'A')}
                    className={`w-full relative overflow-hidden rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                      mySide === 'A' ? 'border-indigo-500 ring-1 ring-indigo-500' : isDark ? 'border-white/10' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="absolute inset-y-0 left-0 bg-indigo-500/20 transition-all duration-500" style={{ width: `${pctA}%` }} />
                    <div className="relative z-10 flex items-center justify-between gap-2 text-[12.5px] font-bold">
                      <span>A. {pl.optA}</span>
                      <span className="font-mono font-black text-indigo-400">{pctA}%</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onVotePoll(pl.id, 'B')}
                    className={`w-full relative overflow-hidden rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                      mySide === 'B' ? 'border-rose-500 ring-1 ring-rose-500' : isDark ? 'border-white/10' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="absolute inset-y-0 left-0 bg-rose-500/20 transition-all duration-500" style={{ width: `${pctB}%` }} />
                    <div className="relative z-10 flex items-center justify-between gap-2 text-[12.5px] font-bold">
                      <span>B. {pl.optB}</span>
                      <span className="font-mono font-black text-rose-400">{pctB}%</span>
                    </div>
                  </button>
                </div>

                {/* 진영별 실시간 한 줄 배틀 댓글 */}
                {(pl.comments || []).length > 0 && (
                  <div className="space-y-1 pt-1">
                    {(pl.comments || []).slice(-3).map((cm) => (
                      <div key={cm.id} className="text-[11.5px] flex items-start gap-1.5">
                        <span className={`px-1.5 py-[1px] rounded text-[9.5px] font-black shrink-0 ${cm.side === 'A' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-rose-500/20 text-rose-400'}`}>
                          {cm.side || '중립'}파
                        </span>
                        <span className="font-bold shrink-0">{cm.author}:</span>
                        <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{cm.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="text"
                    value={cText}
                    onChange={(e) => setPollCommentMap((p) => ({ ...p, [pl.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && cText.trim()) {
                        onCommentPoll(pl.id, mySide || 'A', cText.trim());
                        setPollCommentMap((p) => ({ ...p, [pl.id]: '' }));
                      }
                    }}
                    placeholder={isYouth ? '내 생각이나 경험을 한 줄로 나눠보세요...' : mySide ? `${mySide}파 입장으로 한 마디 남기기...` : '투표하고 내 진영을 변호해보세요...'}
                    className={`flex-1 h-8 px-2.5 rounded-lg border text-[11.5px] outline-none ${isDark ? 'bg-black/35 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!cText.trim()) return;
                      onCommentPoll(pl.id, mySide || 'A', cText.trim());
                      setPollCommentMap((p) => ({ ...p, [pl.id]: '' }));
                    }}
                    className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-black text-[11px] font-black cursor-pointer shrink-0"
                  >
                    {isYouth ? '나누기' : '참전'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
  );

  return (
    <div className="space-y-4">
      {isYouth ? (
        <>
          {crewSection}
          {pollSection}
        </>
      ) : (
        <>
          {pollSection}
          {crewSection}
        </>
      )}
    </div>
  );
}

// =====================================================================
// 4. 스쿼드 불꽃 스트릭 바 + 월간 Spiritual Wrapped 9:16 PNG 모달
// =====================================================================
export function SquadFlameStrip({
  dept,
  isDark,
  squadMembers = [],
  streakDays = 7,
  myCheckedToday = false,
  onCheckInToday,
  onPokeFriend,
  onQuickOpenStudy
}) {
  return (
    <div
      className={`rounded-2xl p-3.5 border flex flex-col gap-2.5 ${
        isDark
          ? 'bg-gradient-to-r from-[#161326] via-[#171929] to-[#121622] border-indigo-400/35 text-white'
          : 'bg-gradient-to-r from-indigo-50 via-white to-amber-50 border-indigo-200/80 text-slate-900'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-black flex items-center justify-center shadow-sm shrink-0">
            <Flame className="w-4 h-4 fill-current" />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-black leading-tight break-keep">
              {dept === 'youth' ? '2030 스쿼드' : '우리 반 스쿼드'} 불꽃 {streakDays}일 연속 유지중
            </div>
            <div className={`text-[10.5px] font-semibold break-keep ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              반 친구 중 누구든 오늘 인증하면 불꽃이 계속 타올라요
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCheckInToday}
          className={`h-8 px-3 rounded-xl text-[11.5px] font-black cursor-pointer shrink-0 whitespace-nowrap ${
            myCheckedToday
              ? 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-300 border border-emerald-500/40'
              : 'bg-amber-400 hover:bg-amber-300 text-black shadow-xs'
          }`}
        >
          {myCheckedToday ? '오늘 인증완료' : '불꽃 지키기'}
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-sb">
        {squadMembers.map((m) => (
          <button
            key={m.name}
            type="button"
            onClick={() => !m.done && onPokeFriend(m.name, '불꽃 꺼지기 전! 얼른 들어와서 한 줄 남겨줘')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer border ${
              m.done
                ? isDark
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : isDark
                ? 'bg-white/5 border-white/10 text-slate-400 hover:border-amber-400 hover:text-amber-300'
                : 'bg-white border-slate-200 text-slate-500 hover:border-amber-400'
            }`}
            title={m.done ? '오늘 인증 완료' : '클릭해서 친구 깨우기 찌르기'}
          >
            {m.done ? <Check className="w-3 h-3" /> : <Bell className="w-3 h-3 text-amber-400" />}
            <span>{m.name}</span>
          </button>
        ))}
      </div>

      {dept !== 'youth' && typeof onQuickOpenStudy === 'function' && (
        <button
          type="button"
          onClick={onQuickOpenStudy}
          className={`w-full h-8 px-3 rounded-xl border text-[11px] font-black flex items-center justify-between cursor-pointer transition-colors ${
            isDark
              ? 'bg-indigo-500/15 border-indigo-400/35 text-indigo-200 hover:bg-indigo-500/25'
              : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" /> 25분 뽀모도로 공부방 바로 합류하기
          </span>
          <span className="text-[10px] opacity-80">입장 →</span>
        </button>
      )}
    </div>
  );
}

export function SpiritualWrappedModal({ isOpen, onClose, userName, dept, stats, notify }) {
  const wrapRef = useRef(null);
  if (!isOpen) return null;

  const handleSaveWrapped = async () => {
    if (!wrapRef.current) return;
    try {
      const canvas = await html2canvas(wrapRef.current, { scale: 2, backgroundColor: '#090B12', useCORS: true });
      const a = document.createElement('a');
      a.download = `해성라운지_월간리캡_${userName}_${getLocalTodayYmd()}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      notify?.('월간 영적 Wrapped 카드 저장 완료!');
    } catch (_) {
      notify?.('이미지 저장 실패');
    }
  };

  return (
    <div className="fixed inset-0 z-[970] bg-black/85 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-[350px] space-y-3" onClick={(e) => e.stopPropagation()}>
        <div
          ref={wrapRef}
          className="aspect-[9/16] w-full rounded-[30px] p-7 flex flex-col justify-between text-white relative overflow-hidden border border-white/20 shadow-2xl"
          style={{
            background:
              dept === 'youth'
                ? 'linear-gradient(155deg, #1E1B4B 0%, #0F172A 52%, #090A10 100%)'
                : 'linear-gradient(155deg, #4C1D95 0%, #1E1B4B 48%, #090D16 100%)'
          }}
        >
          <div className="space-y-1">
            <div className="text-[11px] font-mono font-bold text-amber-300 tracking-widest">
              2026 SPIRITUAL WRAPPED
            </div>
            <div className="text-[24px] font-black leading-tight">
              {userName}님의<br />뜨거웠던 라운지 기록
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 my-auto">
            {[
              { label: '스쿼드 불꽃', val: `${stats.streakDays}일`, accent: 'text-amber-300' },
              { label: '함께 올린 기도', val: `${stats.prayersCount}회`, accent: 'text-emerald-300' },
              { label: '워십 잼 찬양', val: `${stats.songsCount}곡`, accent: 'text-sky-300' },
              { label: '아지트 소통', val: `${stats.postsCount}건`, accent: 'text-violet-300' }
            ].map((it) => (
              <div key={it.label} className="p-3.5 rounded-2xl bg-white/[0.08] border border-white/15">
                <div className="text-[11px] text-white/65 font-bold">{it.label}</div>
                <div className={`text-[24px] font-mono font-black mt-1 ${it.accent}`}>{it.val}</div>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-2xl bg-black/35 border border-white/10 space-y-1">
            <div className="text-[10.5px] font-mono text-amber-300 font-black">THIS MONTH TOP PRAISE</div>
            <div className="text-[14px] font-black truncate">{stats.topSongTitle || '시간을 뚫고 · WELOVE'}</div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-white/60 pt-2 border-t border-white/10">
            <span>HAESUNG {dept === 'youth' ? '2030' : '1419'}</span>
            <span>#함께타오르는우리</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={handleSaveWrapped} className="h-11 rounded-2xl bg-amber-400 text-black text-[13px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
            <Download className="w-4 h-4" /> 리캡 이미지 저장
          </button>
          <button type="button" onClick={onClose} className="h-11 rounded-2xl bg-white/15 text-white text-[13px] font-bold cursor-pointer">
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
