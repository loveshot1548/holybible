// src/components/sys/SecretCommandDeck.js
// 실시간 미션 컨트롤 데크 (3단 풀스크린 관제 HUD · 라이브 폰 미러 & 원격 터치 스파크 · 스트림덱 패드 · 햅틱 리듬 · DJ 사운드보드 · 큐시트/IFTTT/스케줄러 · 실데이터 인사이트)
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { encBroadcast, getEncLocal, setEncLocal } from '../../lib/privateVault';
import { playDeckSoundFx } from './SecretPartnerLiveReceiver';
import { fetchVaultMasterPack, subscribeVaultPackUpdates } from './VaultPackLoader';

const CUE_STORAGE_KEY = 'gtc_vault_cuesheets_v1';
const RULES_STORAGE_KEY = 'gtc_vault_ifttt_rules_v1';
const SCHED_STORAGE_KEY = 'gtc_vault_scheduler_v1';

const DEFAULT_CUESHEETS = [
  {
    id: 'cue_welcome_mood',
    name: '심야 무드 연출 시퀀스',
    steps: [
      { id: 's1', kind: 'feature_on', feature: 'aurora', label: '오로라 무드 ON', delaySec: 0 },
      { id: 's2', kind: 'bgm_play', volume: 0.35, label: 'BGM 페이드인 (35%)', delaySec: 2 },
      { id: 's3', kind: 'sound_fx', fxId: 'chime', label: '차임 효과음 재생', delaySec: 3 },
      { id: 's4', kind: 'toast', text: '오늘 하루도 고생 많았어. 잠깐 쉬어가자.', burnSec: 30, label: '30초 자가소멸 메시지', delaySec: 4 },
      { id: 's5', kind: 'ack_ping', question: '지금 잠깐 통화나 채널 괜찮아?', label: '체크인 핑 전송', delaySec: 6 }
    ]
  },
  {
    id: 'cue_direct_call',
    name: '1:1 채널 집중 호출 시퀀스',
    steps: [
      { id: 'c1', kind: 'haptic', duration: 120, label: '진동 펄스 1회', delaySec: 0 },
      { id: 'c2', kind: 'sound_fx', fxId: 'knock', label: '노크 효과음', delaySec: 1 },
      { id: 'c3', kind: 'teleport', screen: 'directChannel', force: false, label: '1:1 채널 스포트라이트 호출', delaySec: 2 }
    ]
  }
];

const DEFAULT_IFTTT_RULES = {
  onOnlineWelcome: {
    enabled: false,
    delaySec: 3,
    text: '접속했구나! 잠깐 확인해 줄 게 있어.'
  },
  onPageTrigger: {
    enabled: false,
    targetPage: 'home',
    fxId: 'chime',
    text: '지금 화면 보고 있네 :)'
  },
  onLetterReadAlert: {
    enabled: true,
    fxId: 'sparkle'
  },
  onMissionFail: {
    enabled: false,
    delaySec: 2,
    text: ''
  },
  onLongIdle: {
    enabled: false,
    idleMin: 15,
    text: ''
  }
};

const SOUND_FX_PADS = [
  { id: 'chime', label: '차임벨', desc: '부드러운 화음' },
  { id: 'heartbeat', label: '심장박동', desc: '저음 두근거림' },
  { id: 'knock', label: '노크 3회', desc: '똑똑똑 신호' },
  { id: 'sparkle', label: '스파클', desc: '반짝임 상승음' },
  { id: 'bell', label: '크리스탈벨', desc: '맑은 종소리' },
  { id: 'alert', label: '시그널', desc: '즉각 집중음' }
];

const QUICK_OVERLAY_FLAGS = [
  { key: 'aurora', label: '오로라 무드' },
  { key: 'acoustic', label: 'BGM 사운드' },
  { key: 'ambient_glow', label: '앰비언트 글로우' },
  { key: 'heart_shower', label: '하트 샤워' },
  { key: 'haptic_heartbeat', label: '심박 햅틱' },
  { key: 'sleep_mode', label: '나이트 모드' }
];

const TELEPORT_TARGETS = [
  { screen: 'directChannel', label: '1:1 다이렉트 채널' },
  { screen: 'home', label: '메인 홈' },
  { screen: 'bible', label: '성경 화면 (위장)' },
  { screen: 'diary', label: '나의 감사/간증' }
];

const ACK_BADGE_MAP = {
  ready: { label: '🟢 지금 가능', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45' },
  wait: { label: '🟡 잠시만', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/45' },
  busy: { label: '🔴 나중에', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/45' }
};

function formatElapsedKorean(ts) {
  if (!ts) return '기록 없음';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}초 전`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}분 전`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}시간 전`;
  return `${Math.floor(diffSec / 86400)}일 전`;
}

export default function SecretCommandDeck({
  targetName = 'PARTNER',
  myName = 'ADMIN',
  partnerActivity = null,
  partnerBusOnline = false,
  featureFlags = {},
  auroraPreset = 'eros',
  isEventOpen = false,
  isMissionActive = false,
  dynamicTemp = 36.5,
  mailList = [],
  activityLogs = [],
  liveBusChannelRef = null,
  lastAckStatus = null, // { status, label, ts }
  deckFeed = [],
  onAppendFeed = null,
  onToggleFeature = null,
  onToggleEvent = null,
  onSendSyncSignal = null,
  onSendBurnLetter = null,
  onMasterRevokeAll = null,
  onQuickHide = null,
  onSwitchTab = null,
  onOpenDirectChannel = null,
  nakjangLocked = false,
  nakjangRemainLabel = '',
  onTriggerNakjangLock = null
}) {
  const [deckMode, setDeckMode] = useState('live'); // 'live' | 'automation' | 'insights'
  const [sparkStyle, setSparkStyle] = useState('ripple'); // 'ripple' | 'heart'
  const [sparkColor, setSparkColor] = useState('#F43F5E');
  const [mirrorSparks, setMirrorSparks] = useState([]);
  const [toastInput, setToastInput] = useState('');
  const [toastBurnSec, setToastBurnSec] = useState(30); // 0 | 10 | 30 | 180
  const [bgmVolume, setBgmVolume] = useState(35);
  const [ackQuestion, setAckQuestion] = useState('지금 잠깐 괜찮아?');
  const [teleportScreen, setTeleportScreen] = useState('directChannel');
  const [teleportForce, setTeleportForce] = useState(false);

  // 자가소멸 퀵 편지 폼
  const [burnLetterOpen, setBurnLetterOpen] = useState(false);
  const [burnTitle, setBurnTitle] = useState('');
  const [burnBody, setBurnBody] = useState('');
  const [burnTimerSec, setBurnTimerSec] = useState(30); // 30 | 180 | -1 (close immediately)

  // 라이브 햅틱 리듬 패드 상태
  const [rhythmPulseActive, setRhythmPulseActive] = useState(false);
  const [rhythmTapCount, setRhythmTapCount] = useState(0);
  const sparkDrawRef = useRef(false);
  const lastSparkTsRef = useRef(0);

  // 큐시트 · IFTTT · 스케줄러 상태 (암호화 로컬 영속)
  const [cueSheets, setCueSheets] = useState(() => {
    const saved = getEncLocal(CUE_STORAGE_KEY);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_CUESHEETS;
  });
  const [runningCue, setRunningCue] = useState(null); // { cueId, stepIdx, total }
  const cueTimersRef = useRef([]);
  const [newCueName, setNewCueName] = useState('');
  const [newCueToast, setNewCueToast] = useState('');
  const [newCueDelay, setNewCueDelay] = useState(5);

  const [rules, setRules] = useState(() => {
    const saved = getEncLocal(RULES_STORAGE_KEY);
    return saved && typeof saved === 'object' ? { ...DEFAULT_IFTTT_RULES, ...saved } : DEFAULT_IFTTT_RULES;
  });

  const [cloudIftttPreset, setCloudIftttPreset] = useState(null);

  useEffect(() => {
    let alive = true;
    const applyPack = (pk) => {
      if (!alive || !pk) return;
      if (Array.isArray(pk.cueSheets) && pk.cueSheets.length > 0) {
        setCueSheets((prev) => {
          const ids = new Set(prev.map((c) => c.id));
          const extra = pk.cueSheets.filter((c) => c && c.id && !ids.has(c.id));
          return extra.length > 0 ? [...prev, ...extra] : prev;
        });
      }
      if (pk.iftttRules && typeof pk.iftttRules === 'object') {
        setCloudIftttPreset(pk.iftttRules);
      }
    };
    fetchVaultMasterPack().then(applyPack);
    const unsub = subscribeVaultPackUpdates(applyPack);
    return () => { alive = false; unsub(); };
  }, []);

  const [scheduledJobs, setScheduledJobs] = useState(() => {
    const saved = getEncLocal(SCHED_STORAGE_KEY);
    return Array.isArray(saved) ? saved : [];
  });
  const [schedAt, setSchedAt] = useState('');
  const [schedKind, setSchedKind] = useState('toast'); // 'toast' | 'event_on' | 'ack_ping' | 'bgm_on'
  const [schedText, setSchedText] = useState('');

  const prevOnlineRef = useRef(partnerBusOnline);
  const prevPageRef = useRef(partnerActivity?.currentPage || '');
  const prevReadCountRef = useRef(mailList.filter((m) => m.sender === myName && m.is_read).length);

  // 공용 E2EE 데크 커맨드 발사기
  const emitDeckCommand = useCallback(async (cmd, feedLabel = '') => {
    if (cmd?.kind === 'kill_all' && nakjangLocked) {
      alert(`🔒 [낙장불입 잠금 중] KILL SWITCH가 차단되었습니다! (남은 시간: ${nakjangRemainLabel})`);
      return false;
    }
    const payloadObj = { ...cmd, targetUser: targetName, ts: Date.now() };
    let sentOk = false;
    if (liveBusChannelRef?.current) {
      try {
        const res = await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_deck_cmd',
          payload: encBroadcast(payloadObj)
        });
        sentOk = res === 'ok';
      } catch (_) {}
    }
    if (feedLabel && typeof onAppendFeed === 'function') {
      onAppendFeed({
        type: cmd.kind,
        label: feedLabel,
        ok: sentOk,
        ts: Date.now()
      });
    }
    if (sentOk && cmd?.kind && ['live_toast', 'ack_ping', 'teleport'].includes(cmd.kind) && typeof onTriggerNakjangLock === 'function') {
      onTriggerNakjangLock(`관제 데크 발송 (${cmd.kind})`).catch(() => {});
    }
    return sentOk;
  }, [liveBusChannelRef, targetName, onAppendFeed, nakjangLocked, nakjangRemainLabel, onTriggerNakjangLock]);

  // IFTTT Rule 1: 오프라인 -> 온라인 감지 시 자동 실행
  useEffect(() => {
    const wasOnline = prevOnlineRef.current;
    prevOnlineRef.current = partnerBusOnline;
    if (!wasOnline && partnerBusOnline && rules.onOnlineWelcome?.enabled) {
      const waitMs = Math.max(1, Number(rules.onOnlineWelcome.delaySec) || 3) * 1000;
      const t = setTimeout(() => {
        emitDeckCommand(
          { kind: 'live_toast', text: rules.onOnlineWelcome.text || '접속했구나!', burnSec: 30 },
          `🤖 IFTTT 자동 발송 (접속 감지): ${rules.onOnlineWelcome.text}`
        );
      }, waitMs);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [partnerBusOnline, rules.onOnlineWelcome, emitDeckCommand]);

  // IFTTT Rule 2: 특정 페이지 진입 감지 시 자동 실행
  useEffect(() => {
    const curPage = partnerActivity?.currentPage || '';
    const prevPage = prevPageRef.current;
    prevPageRef.current = curPage;
    if (curPage && curPage !== prevPage && rules.onPageTrigger?.enabled) {
      if (curPage.toLowerCase().includes(String(rules.onPageTrigger.targetPage || '').toLowerCase())) {
        emitDeckCommand(
          { kind: 'sound_fx', fxId: rules.onPageTrigger.fxId || 'chime', volume: 0.22 },
          `🤖 IFTTT 페이지 트리거(${curPage}): 효과음`
        );
        if (rules.onPageTrigger.text) {
          emitDeckCommand(
            { kind: 'live_toast', text: rules.onPageTrigger.text, burnSec: 20 },
            `🤖 IFTTT 페이지 트리거(${curPage}): ${rules.onPageTrigger.text}`
          );
        }
      }
    }
  }, [partnerActivity?.currentPage, rules.onPageTrigger, emitDeckCommand]);

  // IFTTT Rule 3: 편지 읽음 감지 시 관제실 알림음
  useEffect(() => {
    const curRead = mailList.filter((m) => m.sender === myName && m.is_read).length;
    if (curRead > prevReadCountRef.current && rules.onLetterReadAlert?.enabled) {
      playDeckSoundFx(rules.onLetterReadAlert.fxId || 'sparkle', 0.24);
      if (typeof onAppendFeed === 'function') {
        onAppendFeed({ type: 'read_receipt', label: `✓ ${targetName}님이 편지를 열람했습니다`, ok: true, ts: Date.now() });
      }
    }
    prevReadCountRef.current = curRead;
  }, [mailList, myName, targetName, rules.onLetterReadAlert, onAppendFeed]);

  const lastActivityTsRef = useRef(Date.now());
  const idleFiredRef = useRef(false);
  useEffect(() => {
    lastActivityTsRef.current = Date.now();
    idleFiredRef.current = false;
  }, [partnerActivity?.currentPage, partnerActivity?.lastSeenAt, partnerBusOnline]);

  useEffect(() => {
    if (!partnerBusOnline || !rules.onLongIdle?.enabled) return undefined;
    const iv = setInterval(() => {
      const limitMs = Math.max(1, Number(rules.onLongIdle?.idleMin) || 15) * 60 * 1000;
      if (!idleFiredRef.current && Date.now() - lastActivityTsRef.current >= limitMs) {
        idleFiredRef.current = true;
        emitDeckCommand(
          { kind: 'live_toast', text: rules.onLongIdle.text || '잠시 확인해 줘.', burnSec: 30 },
          `🤖 IFTTT 장시간 무응답(${rules.onLongIdle.idleMin || 15}분)`
        );
      }
    }, 30000);
    return () => clearInterval(iv);
  }, [partnerBusOnline, rules.onLongIdle, emitDeckCommand]);

  // 정밀 스케줄러 폴링 (15초마다 예정 시각 도달 작업 자동 실행)
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      setScheduledJobs((prev) => {
        let changed = false;
        const next = prev.map((job) => {
          if (job.status !== 'pending') return job;
          const due = new Date(job.runAt).getTime();
          if (!Number.isFinite(due) || now < due) return job;
          changed = true;
          if (job.kind === 'toast') {
            emitDeckCommand({ kind: 'live_toast', text: job.text || '예약된 시크릿 알림', burnSec: 30 }, `⏰ 예약 토스트 실행: ${job.text}`);
          } else if (job.kind === 'ack_ping') {
            emitDeckCommand({ kind: 'ack_ping', question: job.text || '지금 괜찮아?' }, '⏰ 예약 체크인 핑 실행');
          } else if (job.kind === 'bgm_on' && typeof onToggleFeature === 'function' && !featureFlags.acoustic) {
            onToggleFeature('acoustic');
          } else if (job.kind === 'event_on' && typeof onToggleEvent === 'function' && !isEventOpen) {
            onToggleEvent();
          }
          return { ...job, status: 'done', executedAt: now };
        });
        if (changed) setEncLocal(SCHED_STORAGE_KEY, next);
        return changed ? next : prev;
      });
    };
    const iv = setInterval(tick, 15000);
    tick();
    return () => clearInterval(iv);
  }, [emitDeckCommand, onToggleFeature, featureFlags.acoustic, onToggleEvent, isEventOpen]);

  // 큐시트 실행기
  const stopCueSheet = useCallback(() => {
    cueTimersRef.current.forEach((id) => clearTimeout(id));
    cueTimersRef.current = [];
    setRunningCue(null);
  }, []);

  useEffect(() => () => stopCueSheet(), [stopCueSheet]);

  const runCueSheet = (cue) => {
    stopCueSheet();
    if (!cue?.steps?.length) return;
    let accumSec = 0;
    setRunningCue({ cueId: cue.id, stepIdx: 0, total: cue.steps.length });

    cue.steps.forEach((step, idx) => {
      accumSec += Math.max(0, Number(step.delaySec) || 0);
      const tId = setTimeout(() => {
        setRunningCue({ cueId: cue.id, stepIdx: idx + 1, total: cue.steps.length });
        if (step.kind === 'feature_on' && typeof onToggleFeature === 'function' && !featureFlags[step.feature]) {
          onToggleFeature(step.feature);
        } else if (step.kind === 'bgm_play') {
          emitDeckCommand({ kind: 'bgm_control', action: 'play', volume: step.volume ?? 0.35 }, `🎬 큐시트: ${step.label}`);
        } else if (step.kind === 'sound_fx') {
          emitDeckCommand({ kind: 'sound_fx', fxId: step.fxId || 'chime', volume: 0.25 }, `🎬 큐시트: ${step.label}`);
        } else if (step.kind === 'toast' || step.kind === 'live_toast') {
          emitDeckCommand({ kind: 'live_toast', text: step.text, burnSec: step.burnSec || 30 }, `🎬 큐시트: ${step.label}`);
        } else if (step.kind === 'ack_ping') {
          emitDeckCommand({ kind: 'ack_ping', question: step.question || '지금 괜찮아?' }, `🎬 큐시트: ${step.label}`);
        } else if (step.kind === 'haptic') {
          emitDeckCommand({ kind: 'haptic_tap', duration: step.duration || 100, color: '#F43F5E' }, `🎬 큐시트: ${step.label}`);
        } else if (step.kind === 'teleport') {
          emitDeckCommand({ kind: 'teleport', screen: step.screen || 'directChannel', force: Boolean(step.force), label: step.label }, `🎬 큐시트: ${step.label}`);
        }
        if (idx === cue.steps.length - 1) {
          setTimeout(() => setRunningCue(null), 1200);
        }
      }, accumSec * 1000);
      cueTimersRef.current.push(tId);
    });
  };

  // 원격 터치 스파크 핸들러 (미니 폰 프리뷰 위 탭/드래그)
  const fireMirrorSpark = (e, rect) => {
    const now = Date.now();
    if (now - lastSparkTsRef.current < 85) return;
    lastSparkTsRef.current = now;
    const nx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const sid = `ms_${now}_${Math.random().toString(36).slice(2, 5)}`;
    setMirrorSparks((prev) => [...prev.slice(-14), { id: sid, nx, ny, style: sparkStyle, color: sparkColor }]);
    setTimeout(() => setMirrorSparks((prev) => prev.filter((x) => x.id !== sid)), 1200);
    emitDeckCommand({ kind: 'touch_spark', nx, ny, style: sparkStyle, color: sparkColor });
  };

  // 라이브 햅틱 리듬 패드 탭
  const handleRhythmTap = () => {
    setRhythmPulseActive(true);
    setRhythmTapCount((c) => c + 1);
    playDeckSoundFx('heartbeat', 0.14);
    if (navigator.vibrate) try { navigator.vibrate(45); } catch (_) {}
    emitDeckCommand({ kind: 'haptic_tap', duration: 95, color: sparkColor });
    setTimeout(() => setRhythmPulseActive(false), 220);
  };

  // 실데이터 기반 통합 관제 피드 & 인사이트 계산 (목업 0%)
  const unreadSentCount = useMemo(() => mailList.filter((m) => m.sender === myName && !m.is_read).length, [mailList, myName]);
  const readSentCount = useMemo(() => mailList.filter((m) => m.sender === myName && m.is_read).length, [mailList, myName]);
  const activeFlagCount = useMemo(() => Object.values(featureFlags || {}).filter(Boolean).length, [featureFlags]);

  const unifiedTimeline = useMemo(() => {
    const items = [];
    (deckFeed || []).forEach((f, idx) => {
      items.push({ id: `df_${idx}_${f.ts}`, ts: f.ts, tag: 'CMD', color: 'text-cyan-300 bg-cyan-500/15', text: f.label });
    });
    (mailList || []).slice(0, 12).forEach((m) => {
      const ts = new Date(m.created_at || 0).getTime();
      items.push({
        id: `ml_${m.id}`,
        ts,
        tag: m.is_read ? '열람✓' : '미열람',
        color: m.is_read ? 'text-emerald-300 bg-emerald-500/15' : 'text-amber-300 bg-amber-500/15',
        text: `${m.sender === myName ? '발송' : '답장'} · ${m.title}`
      });
    });
    (activityLogs || []).slice(0, 16).forEach((lg, idx) => {
      const ts = new Date(lg.created_at || 0).getTime();
      items.push({
        id: `lg_${lg.id || idx}`,
        ts,
        tag: lg.action_type || 'VIEW',
        color: 'text-slate-300 bg-white/10',
        text: `${lg.user_name || targetName} · ${lg.page_visited || 'home'}`
      });
    });
    return items.sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 28);
  }, [deckFeed, mailList, activityLogs, myName, targetName]);

  const realInsights = useMemo(() => {
    const hourBuckets = Array.from({ length: 24 }, () => 0);
    const pageCounts = {};
    (activityLogs || []).forEach((lg) => {
      const d = new Date(lg.created_at || 0);
      if (!Number.isNaN(d.getTime())) hourBuckets[d.getHours()] += 1;
      const pg = lg.page_visited || 'home';
      pageCounts[pg] = (pageCounts[pg] || 0) + 1;
    });
    const maxHourVal = Math.max(1, ...hourBuckets);
    const topPages = Object.entries(pageCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const readDurationsMin = (mailList || [])
      .filter((m) => m.sender === myName && m.is_read && m.created_at && m.read_at)
      .map((m) => Math.max(0, (new Date(m.read_at).getTime() - new Date(m.created_at).getTime()) / 60000));
    const avgReadMin = readDurationsMin.length > 0
      ? Number((readDurationsMin.reduce((a, b) => a + b, 0) / readDurationsMin.length).toFixed(1))
      : null;

    const totalSent = readSentCount + unreadSentCount;
    const readRatePct = totalSent > 0 ? Math.round((readSentCount / totalSent) * 100) : 0;

    return { hourBuckets, maxHourVal, topPages, avgReadMin, readRatePct, totalSent };
  }, [activityLogs, mailList, myName, readSentCount, unreadSentCount]);

  const isOnlineLive = Boolean(partnerBusOnline || partnerActivity?.isOnline);
  const ackBadge = lastAckStatus?.status ? ACK_BADGE_MAP[lastAckStatus.status] : null;

  return (
    <div className="space-y-4 w-full">
      {/* ================================================================= */}
      {/* 상단 라이브 텔레메트리 리본 + 데크 내부 서브모드 전환 */}
      {/* ================================================================= */}
      <div className="p-3 sm:p-4 rounded-2xl bg-[#0B1120]/90 border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
          <span className={`px-2.5 py-1 rounded-full font-black border inline-flex items-center gap-1.5 ${
            isOnlineLive
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45'
              : 'bg-slate-800 text-slate-400 border-white/10'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isOnlineLive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
            {targetName} {isOnlineLive ? 'LIVE 온라인' : '오프라인'}
          </span>

          <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-slate-200 font-mono font-bold">
            화면: {partnerActivity?.currentPage || '대기'}
          </span>

          <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-slate-300 font-mono">
            최근활동: {formatElapsedKorean(partnerActivity?.lastActive || activityLogs[0]?.created_at)}
          </span>

          <span className="px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300 font-mono font-bold">
            온도 {Number(dynamicTemp || 36.5).toFixed(1)}°C · 활성효과 {activeFlagCount}
          </span>

          {ackBadge && (
            <span className={`px-2.5 py-1 rounded-full font-black border ${ackBadge.cls}`}>
              응답: {ackBadge.label} ({formatElapsedKorean(lastAckStatus.ts)})
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10 shrink-0 self-start lg:self-auto">
          {[
            { id: 'live', label: '🎛️ 관제 메인' },
            { id: 'automation', label: '🎬 큐시트·자동화' },
            { id: 'insights', label: '📊 반응 인사이트' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setDeckMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-[11.5px] font-black transition-all cursor-pointer whitespace-nowrap ${
                deckMode === m.id ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* ================================================================= */}
      {/* MODE 1: 3단 풀스크린 미션 컨트롤 HUD (텔레메트리 · 폰 미러/피드 · 스트림덱) */}
      {/* ================================================================= */}
      {deckMode === 'live' && (
        <div className="grid grid-cols-1 xl:grid-cols-[270px_minmax(0,1fr)_340px] gap-4 items-start">
          {/* [좌측] 실시간 상태 스위치 & 모듈 퀵 점프 */}
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-black text-slate-200 tracking-wide">⚡ 라이브 효과 스위처</span>
                <span className="text-[10px] font-mono text-rose-300">프리셋: {auroraPreset}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_OVERLAY_FLAGS.map((fl) => {
                  const on = Boolean(featureFlags[fl.key]);
                  return (
                    <button
                      key={fl.key}
                      type="button"
                      onClick={() => onToggleFeature && onToggleFeature(fl.key)}
                      className={`px-2.5 py-2 rounded-xl border text-left text-[11px] font-bold flex items-center justify-between gap-1 cursor-pointer transition-all ${
                        on
                          ? 'bg-rose-500/20 border-rose-400/50 text-white shadow-[0_0_12px_rgba(244,63,94,0.22)]'
                          : 'bg-black/35 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="truncate">{fl.label}</span>
                      <span className={`w-2 h-2 rounded-full shrink-0 ${on ? 'bg-rose-400' : 'bg-slate-600'}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 실시간 상태 요약 + 6대 정밀 탭 바로가기 */}
            <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-2.5">
              <span className="text-[12px] font-black text-slate-200 block">🧭 정밀 관제 모듈 바로가기</span>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
                <button type="button" onClick={() => onSwitchTab && onSwitchTab('mailbox')} className="p-2.5 rounded-xl bg-black/35 hover:bg-white/10 border border-white/10 text-left cursor-pointer">
                  <div className="text-rose-300">💌 편지함</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">읽음 {readSentCount} · 미열람 {unreadSentCount}</div>
                </button>
                <button type="button" onClick={() => onSwitchTab && onSwitchTab('event')} className="p-2.5 rounded-xl bg-black/35 hover:bg-white/10 border border-white/10 text-left cursor-pointer">
                  <div className="text-amber-300">💍 5단계 카드</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">{isEventOpen ? '● 활성 ON' : '대기 OFF'}</div>
                </button>
                <button type="button" onClick={() => onSwitchTab && onSwitchTab('presetStudio')} className="p-2.5 rounded-xl bg-black/35 hover:bg-white/10 border border-white/10 text-left cursor-pointer">
                  <div className="text-pink-300">🔥 미션·프리셋</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">{isMissionActive ? '● 진행 중' : '대기 중'}</div>
                </button>
                <button type="button" onClick={() => onSwitchTab && onSwitchTab('security')} className="p-2.5 rounded-xl bg-black/35 hover:bg-white/10 border border-white/10 text-left cursor-pointer">
                  <div className="text-emerald-300">🛡️ 보안·감사</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">ESC×2 즉시위장</div>
                </button>
              </div>
              <button
                type="button"
                onClick={() => onOpenDirectChannel && onOpenDirectChannel()}
                className="w-full py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-[11.5px] font-black cursor-pointer"
              >
                💬 1:1 다이렉트 채널 열기
              </button>
            </div>
          </div>

          {/* [중앙] 라이브 폰 미러 (원격 터치 스파크 캔버스) + 통합 관제 타임라인 */}
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10 flex flex-col md:flex-row gap-4 items-center md:items-stretch">
              {/* 인터랙티브 라이브 폰 미러 */}
              <div className="flex flex-col items-center gap-2 shrink-0">
                <div className="flex items-center gap-1.5 text-[10.5px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSparkStyle('ripple')}
                    className={`px-2 py-0.5 rounded-lg border cursor-pointer ${sparkStyle === 'ripple' ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'border-white/10 text-slate-400'}`}
                  >
                    파동 스파크
                  </button>
                  <button
                    type="button"
                    onClick={() => setSparkStyle('heart')}
                    className={`px-2 py-0.5 rounded-lg border cursor-pointer ${sparkStyle === 'heart' ? 'bg-rose-500/20 border-rose-400 text-rose-200' : 'border-white/10 text-slate-400'}`}
                  >
                    ♥ 하트 터치
                  </button>
                  {['#F43F5E', '#38BDF8', '#FACC15', '#34D399'].map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setSparkColor(col)}
                      style={{ backgroundColor: col }}
                      className={`w-4 h-4 rounded-full cursor-pointer ${sparkColor === col ? 'ring-2 ring-white scale-110' : 'opacity-65'}`}
                    />
                  ))}
                </div>

                {/* 9:16 Live Phone Mirror Surface */}
                <div
                  onPointerDown={(e) => {
                    sparkDrawRef.current = true;
                    fireMirrorSpark(e, e.currentTarget.getBoundingClientRect());
                  }}
                  onPointerMove={(e) => {
                    if (!sparkDrawRef.current) return;
                    fireMirrorSpark(e, e.currentTarget.getBoundingClientRect());
                  }}
                  onPointerUp={() => { sparkDrawRef.current = false; }}
                  onPointerLeave={() => { sparkDrawRef.current = false; }}
                  className="relative w-[206px] h-[340px] rounded-[28px] border-[3px] border-slate-600/80 bg-gradient-to-b from-[#090D16] via-[#131B2E] to-[#0B0F1A] shadow-[0_0_30px_rgba(0,0,0,0.65)] overflow-hidden cursor-crosshair touch-none select-none"
                >
                  {/* 폰 상단 노치 */}
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-3.5 rounded-full bg-black/90 z-20" />

                  {/* 오로라 활성화 시 미러 배경 동기화 */}
                  {featureFlags.aurora && (
                    <div className="absolute inset-0 bg-gradient-to-tr from-rose-600/30 via-purple-600/20 to-cyan-500/25 animate-pulse pointer-events-none" />
                  )}

                  {/* 파트너 화면 미러 상태 카드 */}
                  <div className="relative z-10 p-3 pt-8 h-full flex flex-col justify-between pointer-events-none">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-300">
                        <span>{isOnlineLive ? '🟢 LIVE' : '⚪ STANDBY'}</span>
                        <span>{partnerActivity?.currentPage || 'home'}</span>
                      </div>
                      <div className="p-2 rounded-xl bg-black/45 border border-white/10 text-[10px] space-y-1">
                        <div className="font-black text-white flex justify-between">
                          <span>5단계 카드</span>
                          <span className={isEventOpen ? 'text-rose-400' : 'text-slate-500'}>{isEventOpen ? 'ON' : 'OFF'}</span>
                        </div>
                        <div className="font-black text-white flex justify-between">
                          <span>활성 미션</span>
                          <span className={isMissionActive ? 'text-amber-300' : 'text-slate-500'}>{isMissionActive ? '진행중' : '없음'}</span>
                        </div>
                        <div className="font-black text-white flex justify-between">
                          <span>BGM</span>
                          <span className={featureFlags.acoustic ? 'text-emerald-300' : 'text-slate-500'}>{featureFlags.acoustic ? `${bgmVolume}%` : 'OFF'}</span>
                        </div>
                        <div className="font-black text-white flex justify-between">
                          <span>미읽음 편지</span>
                          <span className={unreadSentCount > 0 ? 'text-amber-300' : 'text-slate-500'}>{unreadSentCount}통</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-center space-y-1">
                      <div className="text-[10px] font-bold text-slate-300/90 bg-black/50 rounded-full py-1 px-2 border border-white/10">
                        화면을 터치·드래그하면<br />상대 기기에 실시간 투사됩니다
                      </div>
                    </div>
                  </div>

                  {/* 로컬 터치 스파크 프리뷰 */}
                  {mirrorSparks.map((sp) => (
                    <div
                      key={sp.id}
                      style={{ left: `${sp.nx * 100}%`, top: `${sp.ny * 100}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-30"
                    >
                      {sp.style === 'heart' ? (
                        <span style={{ color: sp.color }} className="text-[20px] animate-bounce block">♥</span>
                      ) : (
                        <span style={{ borderColor: sp.color }} className="block w-8 h-8 rounded-full border-2 animate-ping" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 통합 실시간 관제 타임라인 피드 */}
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-[12.5px] font-black text-white">📡 통합 라이브 관제 피드</span>
                  <span className="text-[10px] font-mono text-slate-400">최근 {unifiedTimeline.length}건</span>
                </div>
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1 hide-scrollbar">
                  {unifiedTimeline.length === 0 ? (
                    <div className="py-12 text-center text-[11.5px] text-slate-500">아직 기록된 관제 이벤트가 없습니다.</div>
                  ) : (
                    unifiedTimeline.map((item) => (
                      <div key={item.id} className="px-2.5 py-2 rounded-xl bg-black/35 border border-white/5 flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] font-black shrink-0 ${item.color}`}>
                            {item.tag}
                          </span>
                          <span className="text-slate-200 truncate font-medium">{item.text}</span>
                        </div>
                        <span className="text-[9.5px] font-mono text-slate-500 shrink-0">
                          {formatElapsedKorean(item.ts)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* 원격 호출 (Teleport / Spotlight) & 체크인 핑 퀵 바 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-2">
                <div className="text-[12px] font-black text-emerald-300">📡 원탭 체크인 핑 (3버튼 응답)</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={ackQuestion}
                    onChange={(e) => setAckQuestion(e.target.value)}
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-black/45 border border-white/15 text-[11.5px] text-white outline-none"
                    placeholder="질문 입력..."
                  />
                  <button
                    type="button"
                    onClick={() => emitDeckCommand({ kind: 'ack_ping', question: ackQuestion }, `📡 체크인 핑 발송: ${ackQuestion}`)}
                    className="h-8 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] shrink-0 cursor-pointer"
                  >
                    핑 발사
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-black text-sky-300">🧭 원격 호출 · 화면 이동</span>
                  <label className="text-[10px] text-slate-300 inline-flex items-center gap-1 cursor-pointer">
                    <input type="checkbox" checked={teleportForce} onChange={(e) => setTeleportForce(e.target.checked)} className="accent-sky-400" />
                    <span>즉시 강제이동</span>
                  </label>
                </div>
                <div className="flex gap-1.5">
                  <select
                    value={teleportScreen}
                    onChange={(e) => setTeleportScreen(e.target.value)}
                    className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-black/45 border border-white/15 text-[11.5px] text-white outline-none cursor-pointer"
                  >
                    {TELEPORT_TARGETS.map((tt) => <option key={tt.screen} value={tt.screen}>{tt.label}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const meta = TELEPORT_TARGETS.find((x) => x.screen === teleportScreen);
                      emitDeckCommand(
                        { kind: 'teleport', screen: teleportScreen, force: teleportForce, label: `${meta?.label || teleportScreen}로 와줘` },
                        `🧭 원격 호출 (${teleportForce ? '강제' : '배너'}): ${meta?.label}`
                      );
                    }}
                    className="h-8 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-[11px] shrink-0 cursor-pointer"
                  >
                    호출
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* [우측] 스트림덱 택티컬 커맨드 패드 + 햅틱 리듬 패드 + DJ 사운드보드 */}
          <div className="space-y-3">
            {/* 즉석 자가소멸 1줄 토스트 */}
            <div className="p-3.5 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-black text-rose-300">💬 즉시 시크릿 토스트</span>
                <select
                  value={toastBurnSec}
                  onChange={(e) => setToastBurnSec(Number(e.target.value))}
                  className="h-6 px-1.5 rounded bg-black/50 border border-white/15 text-[10px] text-amber-300 font-bold outline-none"
                >
                  <option value={0}>일반(6초)</option>
                  <option value={10}>🔥 10초 자가소멸</option>
                  <option value={30}>🔥 30초 자가소멸</option>
                  <option value={180}>🔥 3분 자가소멸</option>
                </select>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={toastInput}
                  onChange={(e) => setToastInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && toastInput.trim()) {
                      emitDeckCommand({ kind: 'live_toast', text: toastInput.trim(), burnSec: toastBurnSec }, `💬 토스트 발사: ${toastInput.trim()}`);
                      setToastInput('');
                    }
                  }}
                  placeholder="상대 화면 상단에 즉시 띄울 한 줄..."
                  className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-black/45 border border-white/15 text-[11.5px] text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!toastInput.trim()) return;
                    emitDeckCommand({ kind: 'live_toast', text: toastInput.trim(), burnSec: toastBurnSec }, `💬 토스트 발사: ${toastInput.trim()}`);
                    setToastInput('');
                  }}
                  className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] shrink-0 cursor-pointer"
                >
                  발사
                </button>
              </div>
            </div>

            {/* Stream-Deck 8-Pad 택티컬 버튼 매트릭스 */}
            <div className="p-3.5 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-2.5">
              <div className="text-[12px] font-black text-white">🎛️ 스트림덱 택티컬 패드</div>
              <div className="grid grid-cols-2 gap-2 text-[11px] font-black">
                <button
                  type="button"
                  onClick={() => emitDeckCommand({ kind: 'ack_ping', question: ackQuestion }, '📡 퀵 체크인 핑')}
                  className="p-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 cursor-pointer active:scale-95 transition-all"
                >
                  💓 체크인 핑
                </button>
                <button
                  type="button"
                  onClick={() => onSendSyncSignal && onSendSyncSignal(`💓 ${myName}님이 실시간 시그널을 보냈어!`)}
                  className="p-2.5 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/35 text-pink-200 cursor-pointer active:scale-95 transition-all"
                >
                  ⚡ 심박 시그널
                </button>
                <button
                  type="button"
                  onClick={() => emitDeckCommand({ kind: 'teleport', screen: 'directChannel', force: false, label: '1:1 채널로 잠깐 와줘' }, '📲 1:1 채널 호출')}
                  className="p-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 cursor-pointer active:scale-95 transition-all"
                >
                  📲 채널 호출
                </button>
                <button
                  type="button"
                  onClick={() => onToggleEvent && onToggleEvent()}
                  className={`p-2.5 rounded-xl border cursor-pointer active:scale-95 transition-all ${
                    isEventOpen ? 'bg-rose-600 text-white border-rose-400' : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
                  }`}
                >
                  💍 5단계 {isEventOpen ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setBurnLetterOpen((v) => !v)}
                  className="p-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 cursor-pointer active:scale-95 transition-all"
                >
                  🔥 자가소멸 편지
                </button>
                <button
                  type="button"
                  onClick={() => onQuickHide && onQuickHide()}
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 cursor-pointer active:scale-95 transition-all"
                >
                  🛡️ 즉시 위장
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFeature && onToggleFeature('acoustic')}
                  className={`p-2.5 rounded-xl border cursor-pointer active:scale-95 transition-all ${
                    featureFlags.acoustic ? 'bg-indigo-500/30 border-indigo-400 text-indigo-100' : 'bg-white/5 border-white/15 text-slate-300'
                  }`}
                >
                  🎵 BGM {featureFlags.acoustic ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (nakjangLocked) {
                      alert(`🔒 [낙장불입 잠금 중] KILL SWITCH가 차단되었습니다! (남은 시간: ${nakjangRemainLabel})`);
                      return;
                    }
                    emitDeckCommand({ kind: 'kill_all' }, '🚨 KILL SWITCH 발동');
                    if (onMasterRevokeAll) onMasterRevokeAll();
                  }}
                  className={`p-2.5 rounded-xl border text-white transition-all ${
                    nakjangLocked
                      ? 'bg-zinc-800 border-zinc-600 opacity-50 cursor-not-allowed'
                      : 'bg-red-700/85 hover:bg-red-600 border-red-400/60 cursor-pointer active:scale-95'
                  }`}
                >
                  {nakjangLocked ? `🔒 잠금 ${nakjangRemainLabel}` : '🚨 KILL SWITCH'}
                </button>
              </div>

              {/* 자가소멸(Burn-after-Reading) 퀵 편지 작성 인라인 */}
              {burnLetterOpen && (
                <div className="p-3 rounded-xl bg-black/50 border border-amber-400/35 space-y-2 mt-2">
                  <div className="flex items-center justify-between text-[11px] font-black text-amber-300">
                    <span>🔥 자가소멸 시크릿 편지</span>
                    <select
                      value={burnTimerSec}
                      onChange={(e) => setBurnTimerSec(Number(e.target.value))}
                      className="px-1.5 py-0.5 rounded bg-slate-900 border border-white/15 text-[10px]"
                    >
                      <option value={30}>열람 후 30초 삭제</option>
                      <option value={180}>열람 후 3분 삭제</option>
                      <option value={-1}>닫으면 즉시 삭제</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={burnTitle}
                    onChange={(e) => setBurnTitle(e.target.value)}
                    placeholder="편지 제목..."
                    className="w-full h-8 px-2.5 rounded-lg bg-slate-900/90 border border-white/10 text-[11.5px] text-white outline-none"
                  />
                  <textarea
                    rows={2}
                    value={burnBody}
                    onChange={(e) => setBurnBody(e.target.value)}
                    placeholder="열람 후 흔적 없이 삭제될 내용..."
                    className="w-full p-2 rounded-lg bg-slate-900/90 border border-white/10 text-[11.5px] text-white outline-none resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!burnBody.trim()) return;
                      if (typeof onSendBurnLetter === 'function') {
                        onSendBurnLetter(burnTitle.trim() || `${targetName}에게 (자가소멸)`, burnBody.trim(), burnTimerSec);
                      }
                      setBurnTitle('');
                      setBurnBody('');
                      setBurnLetterOpen(false);
                    }}
                    className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11.5px] cursor-pointer"
                  >
                    자가소멸 편지 즉시 발송
                  </button>
                </div>
              )}
            </div>

            {/* 라이브 햅틱 리듬 패드 + DJ 사운드보드 */}
            <div className="p-3.5 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="text-[12px] font-black text-white">🥁 라이브 햅틱 리듬 &amp; DJ</div>
                  <div className="text-[10px] text-slate-400">패드를 두드린 박자 그대로 상대 기기 진동</div>
                </div>
                <button
                  type="button"
                  onPointerDown={handleRhythmTap}
                  className={`w-14 h-14 rounded-full font-black text-[10.5px] border-2 cursor-pointer transition-all shrink-0 flex flex-col items-center justify-center ${
                    rhythmPulseActive
                      ? 'bg-rose-500 border-white text-white scale-95 shadow-[0_0_24px_rgba(244,63,94,0.9)]'
                      : 'bg-rose-500/20 border-rose-400/60 text-rose-200 hover:bg-rose-500/30'
                  }`}
                >
                  <span>TAP</span>
                  <span className="font-mono text-[9px] opacity-80">{rhythmTapCount}</span>
                </button>
              </div>

              {/* 원격 BGM 볼륨 페이더 */}
              <label className="block space-y-1 text-[10.5px]">
                <div className="flex justify-between font-bold text-slate-300">
                  <span>원격 BGM 볼륨 페이더</span>
                  <span className="font-mono text-rose-300">{bgmVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={bgmVolume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setBgmVolume(v);
                    emitDeckCommand({ kind: 'bgm_control', volume: v / 100 });
                  }}
                  className="w-full accent-rose-500 cursor-pointer"
                />
              </label>

              {/* 6종 원샷 효과음 패드 */}
              <div className="grid grid-cols-3 gap-1.5">
                {SOUND_FX_PADS.map((fx) => (
                  <button
                    key={fx.id}
                    type="button"
                    onClick={() => {
                      playDeckSoundFx(fx.id, 0.16);
                      emitDeckCommand({ kind: 'sound_fx', fxId: fx.id, volume: 0.28 }, `🔊 효과음 발사: ${fx.label}`);
                    }}
                    className="py-1.5 px-2 rounded-lg bg-black/40 hover:bg-white/10 border border-white/10 text-[10.5px] font-bold text-slate-200 cursor-pointer active:scale-95"
                    title={fx.desc}
                  >
                    🔊 {fx.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 2: 큐시트 시퀀서 · IFTTT 조건부 자동화 · 정밀 스케줄러 */}
      {/* ================================================================= */}
      {deckMode === 'automation' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 1) 공연 큐시트(Cue Sheet) 시퀀서 */}
          <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-black text-white">🎬 공연 큐시트 시퀀서</span>
              {runningCue && (
                <button type="button" onClick={stopCueSheet} className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10.5px] font-black cursor-pointer">
                  ⏹ 중지 ({runningCue.stepIdx}/{runningCue.total})
                </button>
              )}
            </div>

            <div className="space-y-2">
              {cueSheets.map((cue) => {
                const isRunning = runningCue?.cueId === cue.id;
                return (
                  <div key={cue.id} className={`p-3 rounded-xl border space-y-2 ${isRunning ? 'bg-rose-950/40 border-rose-400/50' : 'bg-black/35 border-white/10'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-black text-white truncate">{cue.name}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => runCueSheet(cue)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10.5px] font-black cursor-pointer"
                        >
                          ▶ 실행
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = cueSheets.filter((x) => x.id !== cue.id);
                            setCueSheets(next);
                            setEncLocal(CUE_STORAGE_KEY, next);
                          }}
                          className="px-1.5 py-1 rounded-lg bg-white/5 text-slate-400 hover:text-rose-400 text-[10.5px] cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      {cue.steps.map((st, idx) => (
                        <div key={st.id} className="flex items-center justify-between text-[10.5px] text-slate-300">
                          <span className="truncate">{idx + 1}. {st.label}</span>
                          <span className="font-mono text-slate-500 shrink-0">+{st.delaySec}s</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 커스텀 큐시트 추가 */}
            <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
              <div className="text-[11px] font-bold text-slate-300">+ 나만의 2단계 퀵 시퀀스 추가</div>
              <input
                type="text"
                value={newCueName}
                onChange={(e) => setNewCueName(e.target.value)}
                placeholder="시퀀스 이름 (예: 퇴근길 인사)"
                className="w-full h-8 px-2.5 rounded-lg bg-slate-900 border border-white/10 text-[11.5px] text-white outline-none"
              />
              <input
                type="text"
                value={newCueToast}
                onChange={(e) => setNewCueToast(e.target.value)}
                placeholder="전송할 시크릿 메시지..."
                className="w-full h-8 px-2.5 rounded-lg bg-slate-900 border border-white/10 text-[11.5px] text-white outline-none"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={newCueDelay}
                  onChange={(e) => setNewCueDelay(Number(e.target.value) || 5)}
                  className="w-16 h-8 px-2 rounded-lg bg-slate-900 border border-white/10 text-[11px] font-mono text-white"
                />
                <span className="text-[10.5px] text-slate-400">초 뒤 체크인 핑</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!newCueName.trim() || !newCueToast.trim()) return;
                    const created = {
                      id: `cue_${Date.now()}`,
                      name: newCueName.trim(),
                      steps: [
                        { id: 'a', kind: 'sound_fx', fxId: 'chime', label: '차임 효과음', delaySec: 0 },
                        { id: 'b', kind: 'toast', text: newCueToast.trim(), burnSec: 30, label: `메시지: ${newCueToast.trim().slice(0, 14)}`, delaySec: 1 },
                        { id: 'c', kind: 'ack_ping', question: '확인했어?', label: '체크인 핑', delaySec: newCueDelay }
                      ]
                    };
                    const next = [created, ...cueSheets];
                    setCueSheets(next);
                    setEncLocal(CUE_STORAGE_KEY, next);
                    setNewCueName('');
                    setNewCueToast('');
                  }}
                  className="ml-auto h-8 px-3 rounded-lg bg-rose-600 text-white text-[11px] font-black cursor-pointer"
                >
                  저장
                </button>
              </div>
            </div>
          </div>

          {/* 2) IFTTT 조건부 자동 트리거 */}
          <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-black text-white">🤖 조건부 자동화 룰 (IFTTT)</span>
              {cloudIftttPreset && (
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...DEFAULT_IFTTT_RULES, ...cloudIftttPreset };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  className="px-2 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-[10px] font-black cursor-pointer"
                >
                  암호화 팩 룰 적용
                </button>
              )}
            </div>

            {/* Rule 1 */}
            <div className="p-3 rounded-xl bg-black/35 border border-white/10 space-y-2">
              <label className="flex items-center justify-between text-[12px] font-bold text-emerald-300 cursor-pointer">
                <span>접속(온라인 전환) 자동 환영</span>
                <input
                  type="checkbox"
                  checked={Boolean(rules.onOnlineWelcome?.enabled)}
                  onChange={(e) => {
                    const next = { ...rules, onOnlineWelcome: { ...rules.onOnlineWelcome, enabled: e.target.checked } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  className="accent-emerald-400"
                />
              </label>
              <input
                type="text"
                value={rules.onOnlineWelcome?.text || ''}
                onChange={(e) => {
                  const next = { ...rules, onOnlineWelcome: { ...rules.onOnlineWelcome, text: e.target.value } };
                  setRules(next);
                  setEncLocal(RULES_STORAGE_KEY, next);
                }}
                className="w-full h-8 px-2.5 rounded-lg bg-slate-900 border border-white/10 text-[11.5px] text-white outline-none"
              />
            </div>

            {/* Rule 2 */}
            <div className="p-3 rounded-xl bg-black/35 border border-white/10 space-y-2">
              <label className="flex items-center justify-between text-[12px] font-bold text-sky-300 cursor-pointer">
                <span>특정 페이지 진입 시 자동 시그널</span>
                <input
                  type="checkbox"
                  checked={Boolean(rules.onPageTrigger?.enabled)}
                  onChange={(e) => {
                    const next = { ...rules, onPageTrigger: { ...rules.onPageTrigger, enabled: e.target.checked } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  className="accent-sky-400"
                />
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={rules.onPageTrigger?.targetPage || 'home'}
                  onChange={(e) => {
                    const next = { ...rules, onPageTrigger: { ...rules.onPageTrigger, targetPage: e.target.value } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  placeholder="페이지명 (예: home)"
                  className="w-24 h-8 px-2 rounded-lg bg-slate-900 border border-white/10 text-[11px] font-mono text-white outline-none"
                />
                <input
                  type="text"
                  value={rules.onPageTrigger?.text || ''}
                  onChange={(e) => {
                    const next = { ...rules, onPageTrigger: { ...rules.onPageTrigger, text: e.target.value } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  placeholder="응원 메시지..."
                  className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-slate-900 border border-white/10 text-[11px] text-white outline-none"
                />
              </div>
            </div>

            {/* Rule 3 */}
            <div className="p-3 rounded-xl bg-black/35 border border-white/10">
              <label className="flex items-center justify-between text-[12px] font-bold text-amber-300 cursor-pointer">
                <span>편지 열람 감지 시 관제실 알림음</span>
                <input
                  type="checkbox"
                  checked={Boolean(rules.onLetterReadAlert?.enabled)}
                  onChange={(e) => {
                    const next = { ...rules, onLetterReadAlert: { ...rules.onLetterReadAlert, enabled: e.target.checked } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  className="accent-amber-400"
                />
              </label>
              <p className="text-[10.5px] text-slate-400 mt-1">상대방이 편지 봉투를 여는 즉시 관제실에 스파클 사운드가 울립니다.</p>
            </div>

            <div className="p-3 rounded-xl bg-black/35 border border-white/10 space-y-2">
              <label className="flex items-center justify-between text-[12px] font-bold text-rose-300 cursor-pointer">
                <span>미션 실패 시 즉시 안내 발송</span>
                <input
                  type="checkbox"
                  checked={Boolean(rules.onMissionFail?.enabled)}
                  onChange={(e) => {
                    const next = { ...rules, onMissionFail: { ...rules.onMissionFail, enabled: e.target.checked } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  className="accent-rose-400"
                />
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={rules.onMissionFail?.text || ''}
                  onChange={(e) => {
                    const next = { ...rules, onMissionFail: { ...rules.onMissionFail, text: e.target.value } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  placeholder="실패 안내 메시지..."
                  className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-slate-900 border border-white/10 text-[11px] text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => emitDeckCommand({ kind: 'live_toast', text: rules.onMissionFail?.text || '다시 확인해 줘.', burnSec: 35 }, '🤖 실패 안내 발송')}
                  className="px-2 h-8 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-[10px] font-black shrink-0 cursor-pointer"
                >
                  발사
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-black/35 border border-white/10 space-y-2">
              <label className="flex items-center justify-between text-[12px] font-bold text-fuchsia-300 cursor-pointer">
                <span>장시간 무응답({rules.onLongIdle?.idleMin || 15}분) 알림</span>
                <input
                  type="checkbox"
                  checked={Boolean(rules.onLongIdle?.enabled)}
                  onChange={(e) => {
                    const next = { ...rules, onLongIdle: { ...rules.onLongIdle, enabled: e.target.checked } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  className="accent-fuchsia-400"
                />
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={rules.onLongIdle?.idleMin || 15}
                  onChange={(e) => {
                    const next = { ...rules, onLongIdle: { ...rules.onLongIdle, idleMin: Number(e.target.value) || 15 } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  className="w-16 h-8 px-2 rounded-lg bg-slate-900 border border-white/10 text-[11px] font-mono text-white outline-none"
                />
                <input
                  type="text"
                  value={rules.onLongIdle?.text || ''}
                  onChange={(e) => {
                    const next = { ...rules, onLongIdle: { ...rules.onLongIdle, text: e.target.value } };
                    setRules(next);
                    setEncLocal(RULES_STORAGE_KEY, next);
                  }}
                  placeholder="무응답 알림 메시지..."
                  className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-slate-900 border border-white/10 text-[11px] text-white outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3) 정밀 예약 스케줄러 */}
          <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-3">
            <div className="text-[13px] font-black text-white">⏰ 정밀 예약 스케줄러</div>
            <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2 text-[11.5px]">
              <input
                type="datetime-local"
                value={schedAt}
                onChange={(e) => setSchedAt(e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg bg-slate-900 border border-white/10 text-white font-mono outline-none"
              />
              <select
                value={schedKind}
                onChange={(e) => setSchedKind(e.target.value)}
                className="w-full h-8 px-2 rounded-lg bg-slate-900 border border-white/10 text-white font-bold outline-none"
              >
                <option value="toast">시크릿 토스트 발송</option>
                <option value="ack_ping">체크인 핑 발송</option>
                <option value="bgm_on">BGM 자동 ON</option>
                <option value="event_on">5단계 카드 이벤트 ON</option>
              </select>
              {(schedKind === 'toast' || schedKind === 'ack_ping') && (
                <input
                  type="text"
                  value={schedText}
                  onChange={(e) => setSchedText(e.target.value)}
                  placeholder="예약 문구 입력..."
                  className="w-full h-8 px-2.5 rounded-lg bg-slate-900 border border-white/10 text-white outline-none"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  if (!schedAt) return;
                  const job = {
                    id: `sch_${Date.now()}`,
                    runAt: schedAt,
                    kind: schedKind,
                    text: schedText.trim(),
                    status: 'pending'
                  };
                  const next = [job, ...scheduledJobs];
                  setScheduledJobs(next);
                  setEncLocal(SCHED_STORAGE_KEY, next);
                  setSchedText('');
                }}
                className="w-full h-8 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black cursor-pointer"
              >
                예약 등록
              </button>
            </div>

            <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
              {scheduledJobs.length === 0 ? (
                <div className="py-6 text-center text-[11px] text-slate-500">예약된 작업이 없습니다.</div>
              ) : (
                scheduledJobs.map((job) => (
                  <div key={job.id} className="p-2.5 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        [{job.status === 'done' ? '완료✓' : '대기'}] {job.kind} {job.text ? `· ${job.text}` : ''}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">{job.runAt.replace('T', ' ')}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = scheduledJobs.filter((x) => x.id !== job.id);
                        setScheduledJobs(next);
                        setEncLocal(SCHED_STORAGE_KEY, next);
                      }}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 3: 실데이터 기반 반응 인사이트 (활동 로그 · 편지 열람 속도) */}
      {/* ================================================================= */}
      {deckMode === 'insights' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10">
              <div className="text-[11px] text-slate-400 font-bold">편지 열람률</div>
              <div className="text-[28px] font-mono font-black text-emerald-300 mt-1">{realInsights.readRatePct}%</div>
              <div className="text-[10px] text-slate-500 font-mono">발송 {realInsights.totalSent}통 중 {readSentCount}통 열람</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10">
              <div className="text-[11px] text-slate-400 font-bold">평균 열람 반응 시간</div>
              <div className="text-[28px] font-mono font-black text-sky-300 mt-1">
                {realInsights.avgReadMin !== null ? `${realInsights.avgReadMin}분` : '-'}
              </div>
              <div className="text-[10px] text-slate-500">실제 발송→열람 시각 기반</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10">
              <div className="text-[11px] text-slate-400 font-bold">수집된 활동 로그</div>
              <div className="text-[28px] font-mono font-black text-amber-300 mt-1">{activityLogs.length}</div>
              <div className="text-[10px] text-slate-500">최근 실시간 접속 이력</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10">
              <div className="text-[11px] text-slate-400 font-bold">최근 체크인 상태</div>
              <div className="text-[18px] font-black text-white mt-2">{ackBadge ? ackBadge.label : '대기 중'}</div>
              <div className="text-[10px] text-slate-500 font-mono">{lastAckStatus?.ts ? formatElapsedKorean(lastAckStatus.ts) : '응답 대기'}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* 24시간대별 접속 패턴 차트 */}
            <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-3">
              <div className="text-[12.5px] font-black text-white">📊 24시간대별 실제 접속 패턴</div>
              <div className="h-36 flex items-end gap-1 pt-2">
                {realInsights.hourBuckets.map((cnt, hr) => {
                  const pct = Math.max(4, Math.round((cnt / realInsights.maxHourVal) * 100));
                  return (
                    <div key={hr} className="flex-1 flex flex-col items-center gap-1 h-full justify-end" title={`${hr}시: ${cnt}건`}>
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full rounded-t-sm ${cnt > 0 ? 'bg-gradient-to-t from-rose-600 to-amber-400' : 'bg-white/5'}`}
                      />
                      {hr % 4 === 0 && <span className="text-[9px] font-mono text-slate-500">{hr}</span>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 주요 머무는 페이지 TOP 5 */}
            <div className="p-4 rounded-2xl bg-[#0F172A]/85 border border-white/10 space-y-3">
              <div className="text-[12.5px] font-black text-white">📍 주요 방문 페이지 TOP 5</div>
              {realInsights.topPages.length === 0 ? (
                <div className="py-10 text-center text-[11.5px] text-slate-500">집계된 페이지 방문 로그가 없습니다.</div>
              ) : (
                <div className="space-y-2.5">
                  {realInsights.topPages.map(([pg, cnt]) => {
                    const pct = Math.round((cnt / Math.max(1, activityLogs.length)) * 100);
                    return (
                      <div key={pg} className="space-y-1 text-[11.5px]">
                        <div className="flex justify-between font-mono">
                          <span className="font-bold text-slate-200">{pg}</span>
                          <span className="text-slate-400">{cnt}회 ({pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-sky-400" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
