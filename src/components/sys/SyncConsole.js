// src/components/sys/SyncConsole.js
// 서버 세션 검증 통과 기기에만 React.lazy로 동적 로드되는 전용 제어·동기화 엔진
// (하드코딩 키 · 실명 · 전화번호 · 프리셋 평문 0건 — 모든 프리셋은 private_sync_store 암호문에서 런타임 복호화)
import React, { useMemo,  useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../lib/supabase';
import PresetManager from './PresetManager';
import StatusOverlay from './StatusOverlay';
const SecretSMPlay = lazy(() => import('./SecretSMPlay'));
const SecretEncryptedAlbum = lazy(() => import('./SecretEncryptedAlbum'));
const PartnerSecretConsole = lazy(() => import('./PartnerSecretConsole'));
const CLOUD_SM_SESSION_KEY = 'gtc_sm_session_v1';
const CLOUD_SM_CONTENT_KEY = 'gtc_sm_content_pack_v1';
const CLOUD_PARTNER_GATE_KEY = 'gtc_partner_console_gate_v1';
const CLOUD_TIMED_INVITE_KEY = 'gtc_partner_timed_invite_v1';
const LOCAL_TIMED_INVITE_HISTORY_KEY = 'gtc_timed_invite_history_v1';
const CLOUD_SECRET_JOURNEY_KEY = 'gtc_secret_journey_cfg_v1';

const SECRET_TIER_META = [
  { tier: 1, name: '1단계 · 비밀 아지트', badge: '입문', desc: '1:1 시크릿 채팅 · 암호화 공유 사진첩 · 비밀 편지만 부드럽게 오픈 (SM/지령 숨김)' },
  { tier: 2, name: '2단계 · 소원권 · 가벼운 부탁', badge: '스위트', desc: '오늘의 소원권 · 1클릭 가벼운 부탁 · 직접 소원 적기 해금 (SM 숨김)' },
  { tier: 3, name: '3단계 · 미션 덱 · 5단계 이벤트', badge: '심화', desc: '주인 지령 덱 · 돌발 호출 · 5단계 이벤트 연출 해금 (SM 1~12단계만 잠금)' },
  { tier: 4, name: '4단계 · 풀 제어센터 (SM 1~12단계)', badge: '전체 오픈', desc: 'SM 플레이 1~12단계 포함 시크릿제어센터 전 기능 완전 해금' }
];

const MIDNIGHT_EVENT_POOL = [
  { id: 'wish_10min', minTier: 1, tab: 'lounge', icon: '🎁', title: '오늘의 10분 소원권', desc: '지금 10분 안에 적은 소원은 무엇이든 무조건 들어주기로 했어요.' },
  { id: 'direct_chat', minTier: 1, tab: 'chat', icon: '💬', title: '자정의 1:1 비밀 토크', desc: '10분간 둘만 아는 솔직한 이야기를 나누는 시크릿 채팅방이 열렸어요.' },
  { id: 'secret_photo', minTier: 1, tab: 'album', icon: '📸', title: '시크릿 사진첩 10분 열람', desc: '지금 10분간 암호화 사진첩에서 비밀 사진 확인·조르기가 가능해요.' },
  { id: 'sweet_roulette', minTier: 2, tab: 'lounge', icon: '🎲', title: '가벼운 부탁 · 즉석 명령 룰렛', desc: '원하는 부탁이나 한 줄 지령을 지금 바로 보내볼 수 있어요.' },
  { id: 'event_dispatch', minTier: 3, tab: 'dispatch', icon: '🌸', title: '5단계 이벤트 즉석 발동권', desc: '모하나가 직접 고른 5단계 이벤트를 10분 안에 바로 보낼 수 있어요.' },
  { id: 'sm_unlock_10m', minTier: 4, tab: 'lounge', icon: '👑', title: '풀 제어센터 10분 전권 위임', desc: 'SM 1~12단계 포함 모든 권한이 10분간 완전히 모하나에게 열렸어요.' }
];

function getTodayKstDateKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function buildDefaultSecretJourneyCfg(myName, targetName) {
  return {
    unlockedTier: 1,
    allowPartnerStepRequest: true,
    thresholdEnabled: true,
    thresholdPassedTier: 0,
    thresholdTitle: '마지막 문 앞에서',
    thresholdBody: `이 문 너머에는 그동안 숨겨왔던 ${myName}의 아주 솔직한 모습이 있어요.\n여기서는 모든 걸 ${targetName}에게 맡기고 따르기로 했어요.\n\n혹시 지금 조금 망설여지거나 마음이 편하지 않다면,\n언제든 뒤로 가도 정말 괜찮아요.\n그래도 조심스럽게 문을 열어볼까요?`,
    lastTurnedBackAt: 0,
    midnightEnabled: false,
    midnightMode: 'first_visit', // 'first_visit' | 'exact_00'
    midnightDurationMin: 10,
    midnightSafePool: ['wish_10min', 'direct_chat', 'secret_photo', 'sweet_roulette'],
    midnightTestUntil: 0,
    midnightLastDateKey: '',
    midnightSessionStartAt: 0,
    midnightPickedEvent: null,
    presenceInviteEnabled: false,
    updatedAt: 0
  };
}

function toLocalDateTimeValue(ts) {
  const d = new Date(Number(ts) || Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatInviteRemain(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}시간 ${String(m).padStart(2, '0')}분`;
  if (m > 0) return `${m}분 ${String(s).padStart(2, '0')}초`;
  return `${s}초`;
}
const LOCAL_PARTNER_GATE_KEY = 'gtc_partner_console_gate_local_v1';
import { invalidateVaultPackCache } from './VaultPackLoader';
import SecretCommandDeck from './SecretCommandDeck';
import SecretPartnerLiveReceiver, { playDeckSoundFx } from './SecretPartnerLiveReceiver';
import {
  usePrivateVault,
  encVault as encryptSecret,
  decVault as decryptSecret,
  encBroadcast,
  decBroadcast,
  setEncLocal,
  getEncLocal,
  verifyOrUpdatePrivatePin,
  fetchEncryptedPreset,
  getPinGuardState,
  syncPinGuardFromCloud,
  resetPinGuard,
  fetchVaultAuditLogs,
  appendVaultAuditLog,
  clearVaultAuditLogs,
  getVaultSecurityPolicy,
  saveVaultSecurityPolicy,
  runVaultSecurityScan,
  shredLocalVaultTraces,
  triggerRemoteKillSwitch,
  subscribeRemoteKillSwitch,
  exportEncryptedVaultBackup,
  importEncryptedVaultBackup,
  saveDuressPin,
  clearDuressPin,
  hasDuressPinConfigured,
  checkDuressPin
} from '../../lib/privateVault';

const CLOUD_ACTIVE_MISSION_KEY = 'gtc_active_mission_v2';
const CLOUD_EVENT_LIVE_KEY = 'gtc_event_live_v1';
const CLOUD_PARTNER_EVENT_LIVE_KEY = 'gtc_partner_event_live_v1';
const CLOUD_PENALTY_LETTER_KEY = 'gtc_penalty_letter_live_v1';
const CLOUD_ACTIVE_MISSION_PHOTO_KEY = 'gtc_active_mission_photo_v1';
const CLOUD_NAKJANGBULIP_KEY = 'gtc_nakjangbulip_v1';
const LOCAL_NAKJANGBULIP_KEY = 'gtc_nakjangbulip_local_v1';

const getNakjangDateKey = (ts = Date.now()) => {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getMsUntilNextMidnight = (ts = Date.now()) => {
  const d = new Date(ts);
  const nextMid = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, nextMid.getTime() - ts);
};

const formatNakjangRemain = (ms) => {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
const VAULT_LIVE_BUS_CHANNEL = 'gtc_vault_live_bus_v1';

const isTargetNameMatched = (payloadTarget, myRealName, myVaultTarget) => {
  const cleanPayload = String(payloadTarget || '').trim();
  if (!cleanPayload || ['PARTNER', 'USER', 'ADMIN', 'OWNER'].includes(cleanPayload.toUpperCase())) return true;
  const candidates = [myRealName, myVaultTarget]
    .map((s) => String(s || '').trim())
    .filter((s) => s && !['PARTNER', 'USER', 'ADMIN', 'OWNER'].includes(s.toUpperCase()));
  if (candidates.length === 0) return true;
  return candidates.some((c) => c === cleanPayload || c.startsWith(cleanPayload) || cleanPayload.startsWith(c));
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

export default function SyncConsole({
  isDarkMode,
  setIsSidebarOpen,
  setActiveScreen,
  logUserAction,
  menuGroups = [],
  logoTriggerRef,
  onStatusChange
}) {
  const vault = usePrivateVault();
  const manifest = vault.manifest;
  const tbl = manifest?.tables || {};
  const sk = manifest?.syncKeys || {};
  const bkt = manifest?.buckets || {};
  const lk = manifest?.leaderKeys || {};
  const flagCols = manifest?.cols || {};
  const textCols = manifest?.textCols || {};
  const bgmSrc = manifest?.bgmUrl || '';
  const isOwner = Boolean(vault.authorized && vault.role === 'owner' && manifest);
  const isPartner = Boolean(vault.authorized && vault.role === 'target' && manifest);
  const isPrivileged = Boolean(vault.authorized && manifest && (isOwner || isPartner));

  const MY_NAME = vault.ownerName || 'OWNER';
  const TARGET_NAME = vault.targetName || 'PARTNER';
  const WATCH_NAME = vault.watchName || '';
  const OWNER_PHONE = vault.ownerPhone || '';
  const currentUserName = vault.userName || (isOwner ? MY_NAME : TARGET_NAME);

  const acousticRef = useRef(null);
  const voiceRef = useRef(null);
  const testTimerRef = useRef(null);
  const pulseTimerRef = useRef(null);
  const lastAdminActionTime = useRef(0);
  const liveBusChannelRef = useRef(null);
  const lastEventTsRef = useRef(0);
  const lastLetterTsRef = useRef(0);
  const lastSmTsRef = useRef(0);
  const lastRevealTsRef = useRef(0);
  const eventLockedByPenaltyRef = useRef(false);
  const receivedLetterRef = useRef({ id: null, title: '', content: '', sender: '', fromChoiceChaos: false });
  const [partnerBusOnline, setPartnerBusOnline] = useState(false);
  const [ownerBusOnline, setOwnerBusOnline] = useState(false);
  const [showPresenceChatModal, setShowPresenceChatModal] = useState(false);
  const [presencePillDismissed, setPresencePillDismissed] = useState(false);
  const [eventDispatchStatus, setEventDispatchStatus] = useState('');


  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminTab, setAdminTab] = useState('deck');
  const [lastAckStatus, setLastAckStatus] = useState(null);
  const [deckFeed, setDeckFeed] = useState([]);
  const [letterBurnRemain, setLetterBurnRemain] = useState(0);

  const appendDeckFeed = useCallback((entry) => {
    setDeckFeed((prev) => [entry, ...prev.slice(0, 49)]);
  }, []);

  const updateSmSession = useCallback(async (nextSession) => {
    const nowTs = Math.max(Date.now(), Number(nextSession?.updatedAt) || 0);
    const normalized = nextSession?.isActive
      ? {
          ...nextSession,
          phase: nextSession.phase === 'playing' ? 'active' : (nextSession.phase || 'active'),
          domUser: nextSession.domUser || TARGET_NAME,
          subUser: nextSession.subUser || MY_NAME,
          targetUser: TARGET_NAME,
          updatedAt: nowTs
        }
      : {
          ...(nextSession || {}),
          isActive: false,
          phase: 'idle',
          domUser: TARGET_NAME,
          subUser: MY_NAME,
          targetUser: TARGET_NAME,
          updatedAt: nowTs
        };

    lastSmTsRef.current = Math.max(lastSmTsRef.current, nowTs);
    setSmSession(normalized.isActive ? normalized : null);
    if (!supabase) return;
    try {
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_SM_SESSION_KEY,
        payload: encryptSecret(JSON.stringify(normalized))
      }], { onConflict: 'key' });
      if (liveBusChannelRef.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_sm_live',
          payload: encBroadcast(normalized)
        }).catch(() => {});
      }
    } catch (_) {}
  }, [MY_NAME, TARGET_NAME]);

  useEffect(() => {
    if (!supabase || !isPrivileged) return undefined;
    let alive = true;
    const fetchSm = async () => {
      try {
        const { data } = await supabase
          .from('private_sync_store')
          .select('payload')
          .eq('key', CLOUD_SM_SESSION_KEY)
          .maybeSingle();
        if (!alive) return;
        if (data?.payload) {
          const parsed = JSON.parse(decryptSecret(data.payload));
          const parsedTs = Math.max(Number(parsed?.updatedAt) || 0, Number(parsed?.startedAt) || 0, Number(parsed?.revokedAt) || 0);
          // 오래된 비활성 페이로드가 방금 시작된 SM 세션을 덮어쓰지 못하도록 방어!
          if (!parsed?.isActive && parsedTs > 0 && lastSmTsRef.current > parsedTs + 200) {
            return;
          }
          // 발송자 블라인드 봉인 중(모하나 시작 전)에는 OWNER 화면에 SM 세션을 절대 노출하지 않음!
          if (isOwner && parsed?.fromChoiceChaos && parsed?.phase === 'dispatched' && isChoiceChaosLockedRef.current) {
            setSmSession(null);
            return;
          }
          if (parsedTs > lastSmTsRef.current) lastSmTsRef.current = parsedTs;
          const fixedParsed = parsed?.isActive
            ? { ...parsed, phase: parsed.phase === 'playing' ? 'active' : parsed.phase }
            : null;
          setSmSession(fixedParsed);
        } else {
          if (lastSmTsRef.current === 0) setSmSession(null);
        }
      } catch (_) {}
    };
    fetchSm();
    const smPoll = setInterval(() => {
      if (!document.hidden) fetchSm();
    }, 4500);
    const onSmVis = () => { if (!document.hidden) fetchSm(); };
    document.addEventListener('visibilitychange', onSmVis);
    const smCh = supabase
      .channel('gtc_sm_sync_ch_v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_SM_SESSION_KEY}` }, () => {
        fetchSm();
      })
      .subscribe();
    return () => {
      alive = false;
      clearInterval(smPoll);
      document.removeEventListener('visibilitychange', onSmVis);
      supabase.removeChannel(smCh);
    };
  }, [isPrivileged, isOwner, isPartner, vault.userName, vault.targetName]);

  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [showPartnerConsole, setShowPartnerConsole] = useState(false);
  // ★ v6 한시적 휘발성 시크릿제어센터 편지 초대 이벤트 (날짜·시간 예약/재발송 · 상단 핑크 라인 팝업 · 무비번 입장 · 승낙/거절 · 미접속 시 자연 휘발)
  const [timedInvite, setTimedInvite] = useState(null);
  const [timedInviteNow, setTimedInviteNow] = useState(() => Date.now());
  const [partnerInviteBypass, setPartnerInviteBypass] = useState(false);
  const [ownerPreviewInvite, setOwnerPreviewInvite] = useState(null);
  const [inviteBannerInput, setInviteBannerInput] = useState('');
  const [inviteTitleInput, setInviteTitleInput] = useState('');
  const [inviteBodyInput, setInviteBodyInput] = useState('');
  const [inviteStartInput, setInviteStartInput] = useState(() => toLocalDateTimeValue(Date.now()));
  const [inviteEndInput, setInviteEndInput] = useState(() => toLocalDateTimeValue(Date.now() + 60 * 60 * 1000));
  const [inviteSaving, setInviteSaving] = useState(false);
  // ★ v7 단계별 오픈 · 마지막 관문 · 00시 10분 랜덤 이벤트 · 동시접속 대화 유도
  const [secretJourneyCfg, setSecretJourneyCfg] = useState(() => buildDefaultSecretJourneyCfg(MY_NAME, TARGET_NAME));
  const [secretJourneyHydrated, setSecretJourneyHydrated] = useState(false);
  const [journeyNow, setJourneyNow] = useState(() => Date.now());
  const [midnightBypass, setMidnightBypass] = useState(false);
  const [ownerPreviewThreshold, setOwnerPreviewThreshold] = useState(false);
  const [journeySaving, setJourneySaving] = useState(false);
  const [journeyStatusMsg, setJourneyStatusMsg] = useState('');
  const [inviteStatusMsg, setInviteStatusMsg] = useState('');
  const [inviteHistory, setInviteHistory] = useState(() => {
    try {
      const saved = getEncLocal(LOCAL_TIMED_INVITE_HISTORY_KEY, [], true);
      return Array.isArray(saved) ? saved : [];
    } catch (_) {
      return [];
    }
  });
  const [ownerReceivedPartnerEvent, setOwnerReceivedPartnerEvent] = useState(false);
  // 🔐 [임의 회수 페널티 5번] 모하나 전용 제어센터 로그인 방법 + PIN 공개 팝업 상태 (OWNER에게는 절대 미노출!)
  const CLOUD_CONSOLE_REVEAL_KEY = 'gtc_partner_console_reveal_v1';
  const [consoleRevealPopup, setConsoleRevealPopup] = useState(null);
  const [partnerRevealUnlocked, setPartnerRevealUnlocked] = useState(false);
  const [partnerGateState, setPartnerGateState] = useState(() => {
    const cached = getEncLocal(LOCAL_PARTNER_GATE_KEY, null, true);
    if (cached && typeof cached === 'object' && ['locked', 'auto', 'open'].includes(cached.mode)) {
      return { mode: cached.mode, lockedAt: Number(cached.lockedAt) || 0, updatedAt: Number(cached.updatedAt) || 0 };
    }
    return { mode: 'locked', lockedAt: 0, updatedAt: 0 };
  });
  const partnerGateMode = partnerGateState.mode;
  const partnerGateLockedAt = partnerGateState.lockedAt;
  const decodePartnerRevealCode = () => [110, 104, 99, 109].map((v) => String.fromCharCode(v ^ 90)).join('');
  const [pinInput, setPinInput] = useState('');
  const [pinErrorMsg, setPinErrorMsg] = useState('');
  const [pinVerifying, setPinVerifying] = useState(false);
  const [pinGuard, setPinGuard] = useState(() => getPinGuardState());

  const [showChangePinSection, setShowChangePinSection] = useState(false);
  const [currentPinAttempt, setCurrentPinAttempt] = useState('');
  const [newPinCandidate, setNewPinCandidate] = useState('');
  const [confirmPinCandidate, setConfirmPinCandidate] = useState('');
  const [pinChangeMsg, setPinChangeMsg] = useState('');

  // 보안 정책 · 자가 진단 · 감사 로그 · 백업 복원 상태
  const [secPolicy, setSecPolicy] = useState(() => getVaultSecurityPolicy());
  const [secScan, setSecScan] = useState(() => runVaultSecurityScan());
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditFilter, setAuditFilter] = useState('ALL');
  const [secNotice, setSecNotice] = useState('');
  const [showDuressDecoy, setShowDuressDecoy] = useState(false);
  const [duressConfigured, setDuressConfigured] = useState(false);
  const [duressPinDraft, setDuressPinDraft] = useState('');
  const [purgingChat, setPurgingChat] = useState(false);
  const backupFileInputRef = useRef(null);
  const idleLockTimerRef = useRef(null);

  const [partnerActivity, setPartnerActivity] = useState(null);
  const [watchActivity, setWatchActivity] = useState(null);
  const [activityLogs, setActivityLogs] = useState([]);
  const [logFilter, setLogFilter] = useState('NON_HOME');
  const [logUserFilter, setLogUserFilter] = useState('ALL'); // 'ALL' | target | watch
  const [logsRefreshing, setLogsRefreshing] = useState(false);

  const [injectionType, setInjectionType] = useState('prayer');
  const [injectionSlot] = useState('all');
  const [injectionTitle, setInjectionTitle] = useState('');
  const [injectionText, setInjectionText] = useState('');

  const [mailList, setMailList] = useState([]);
  const [mailRecipient, setMailRecipient] = useState(TARGET_NAME);
  const [mailTitle, setMailTitle] = useState('');
  const [mailContent, setMailContent] = useState('');
  const [selectedMailPreview, setSelectedMailPreview] = useState(null);

  const [replyContent, setReplyContent] = useState('');
  const [showReplyForm, setShowReplyForm] = useState(false);

  const [isMissionActive, setIsMissionActive] = useState(false);
  const [smSession, setSmSession] = useState(null);
  const [smPackStatus, setSmPackStatus] = useState('');
  const smPackInputRef = useRef(null);

  // 🔥 절대 낙장불입 v2 (No-Take-Backs & SM Mission 1/3 Gate Architecture)
  //    1) 한 번 발송하는 즉시 무조건 낙장불입 봉인 (임의 발송·회수 원천 차단)
  //    2) 해제 활성화 조건 = SM 스타트만으로 절대 안 풀림! 반드시 [SM 플레이 미션 3번 클리어] 완료 필수!
  //    3) 파트너(모하나) 시크릿채팅(교회 아이콘 5회 탭): 반드시 [SM 플레이 1번 미션 클리어] 시에만 무조건 오픈, 미클리어 시 철저 방어!
  const [nakjangState, setNakjangState] = useState(() => {
    const saved = getEncLocal(LOCAL_NAKJANGBULIP_KEY, null, true);
    if (saved && typeof saved === 'object') return saved;
    return {
      armed: true,
      lockedUntil: 0,
      history24h: [],
      lastAction: '',
      lastDurationHrs: 0,
      dailyMercyUsedDate: '',
      dailyMercyUsedAt: 0,
      smPenaltyRequired: false,
      smPenaltyClearedAt: 0,
      smMission1UnlockedAt: 0,
      smMission3UnlockedAt: 0,
      lastSmResetAt: 0,
      updatedAt: 0
    };
  });
  const [nakjangNow, setNakjangNow] = useState(() => Date.now());

  // 🎲 [임의 회수 페널티 · 선택의 시간]
  // - 회수 전에는 어떤 동작도 임의로 실행하지 않음 (순수 감시 대기)
  // - 임의 회수 시에만 [프리셋 스튜디오 전체 · 이벤트 5종 · 편지 · SM 시작] 중 무작위 1종 암호화 강제 발송
  // - 발동 중: 어디서든 회수 버튼 완전 소멸 + 발송자 본인 확인 절대 불가 (완전 블라인드)
  // - 모하나(TARGET_NAME)가 선택/시작을 눌러야 비로소 발송 내역 공개 및 봉인 해제!
  const CHOICE_CHAOS_LOCAL_KEY = 'gtc_choice_chaos_v1';
  const CHOICE_CHAOS_CLOUD_KEY = 'choice_chaos_lock_v1';
  const [choiceChaosState, setChoiceChaosState] = useState(() => {
    const saved = getEncLocal(CHOICE_CHAOS_LOCAL_KEY, null);
    if (saved && typeof saved === 'object') return saved;
    return { active: false, triggeredAt: 0, reason: '', firedItems: [], confirmedAt: 0, confirmedAction: '', sealedLetterTs: 0 };
  });
  const [choiceFiring, setChoiceFiring] = useState(false);
  const isChoiceChaosLocked = Boolean(choiceChaosState?.active && !choiceChaosState?.confirmedAt);
  const isChoiceChaosLockedRef = useRef(isChoiceChaosLocked);
  const choiceChaosStateRef = useRef(choiceChaosState);
  useEffect(() => {
    isChoiceChaosLockedRef.current = isChoiceChaosLocked;
    choiceChaosStateRef.current = choiceChaosState;
  }, [isChoiceChaosLocked, choiceChaosState]);

  // 클라우드(private_sync_store) 양방향 암호화 동기화 — OWNER와 모하나 기기 실시간 연동!
  useEffect(() => {
    if (!supabase || !isPrivileged) return undefined;
    let alive = true;
    const syncChoiceCloud = async () => {
      try {
        const { data } = await supabase
          .from('private_sync_store')
          .select('payload')
          .eq('key', CHOICE_CHAOS_CLOUD_KEY)
          .maybeSingle();
        if (!alive || !data?.payload) return;
        const parsed = JSON.parse(decryptSecret(data.payload));
        if (parsed && typeof parsed === 'object') {
          setChoiceChaosState((prev) => {
            const prevTs = Math.max(Number(prev?.triggeredAt) || 0, Number(prev?.confirmedAt) || 0);
            const nextTs = Math.max(Number(parsed?.triggeredAt) || 0, Number(parsed?.confirmedAt) || 0);
            if (nextTs >= prevTs) {
              setEncLocal(CHOICE_CHAOS_LOCAL_KEY, parsed, true);
              return parsed;
            }
            return prev;
          });
        }
      } catch (_) {}
    };
    syncChoiceCloud();
    const ch = supabase
      .channel('gtc_choice_chaos_sync_v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CHOICE_CHAOS_CLOUD_KEY}` }, () => {
        syncChoiceCloud();
      })
      .subscribe();
    return () => {
      alive = false;
      supabase.removeChannel(ch);
    };
  }, [isPrivileged]);

  // 모하나 기기 전용: 오프라인 중 발동된 [제어센터 오픈 팝업] 및 [강제 페널티 편지] 클라우드 자동 수신 (확인 전 절대 소멸 방지!)
  useEffect(() => {
    if (!supabase || !isPartner) return undefined;
    let alive = true;
    const fetchRevealAndPenaltyLetter = async () => {
      try {
        const [{ data: revData }, { data: pLetterData }] = await Promise.all([
          supabase.from('private_sync_store').select('payload').eq('key', CLOUD_CONSOLE_REVEAL_KEY).maybeSingle(),
          supabase.from('private_sync_store').select('payload').eq('key', CLOUD_PENALTY_LETTER_KEY).maybeSingle()
        ]);
        if (!alive) return;
        if (revData?.payload) {
          const parsed = JSON.parse(decryptSecret(revData.payload));
          const pTs = Math.max(Number(parsed?.triggeredAt) || 0, Number(parsed?.confirmedAt) || 0);
          if (parsed?.active && isTargetNameMatched(parsed?.targetUser, vault.userName, vault.targetName)) {
            if (pTs >= lastRevealTsRef.current) lastRevealTsRef.current = pTs;
            setConsoleRevealPopup(parsed);
            setPartnerRevealUnlocked(true);
          } else if (parsed?.confirmedAt && Number(parsed.confirmedAt) >= lastRevealTsRef.current) {
            setConsoleRevealPopup(null);
            if (Number(parsed.confirmedAt) > (Number(partnerGateLockedAt) || 0)) {
              setPartnerRevealUnlocked(true);
            }
          }
        }
        if (pLetterData?.payload) {
          const pl = JSON.parse(decryptSecret(pLetterData.payload));
          const plTs = Number(pl?.triggeredAt) || 0;
          if (pl?.active && isTargetNameMatched(pl?.targetUser, vault.userName, vault.targetName)) {
            if (plTs >= lastLetterTsRef.current) {
              lastLetterTsRef.current = plTs;
              const nextL = {
                id: pl.id || null,
                title: pl.title || '',
                content: pl.content || '',
                sender: pl.sender || MY_NAME,
                burnSec: 0,
                fromChoiceChaos: true,
                ts: plTs
              };
              receivedLetterRef.current = nextL;
              setReceivedLetter(nextL);
              setShowLetterEnvelope(true);
            }
          }
        }
      } catch (_) {}
    };
    fetchRevealAndPenaltyLetter();
    const rPoll = setInterval(() => { if (!document.hidden) fetchRevealAndPenaltyLetter(); }, 6000);
    const rch = supabase
      .channel('gtc_partner_console_reveal_ch_v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_CONSOLE_REVEAL_KEY}` }, () => {
        fetchRevealAndPenaltyLetter();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_PENALTY_LETTER_KEY}` }, () => {
        fetchRevealAndPenaltyLetter();
      })
      .subscribe();
    return () => {
      alive = false;
      clearInterval(rPoll);
      supabase.removeChannel(rch);
    };
  }, [isPartner, MY_NAME, vault.userName, vault.targetName]);

  // OWNER(정신동) 전용: 모하나가 보낸 [5단계 역전 이벤트] 클라우드 실시간/오프라인 수신!
  useEffect(() => {
    if (!supabase || !isOwner) return undefined;
    let alive = true;
    const fetchPartnerReverseEvent = async () => {
      try {
        const { data } = await supabase
          .from('private_sync_store')
          .select('payload')
          .eq('key', CLOUD_PARTNER_EVENT_LIVE_KEY)
          .maybeSingle();
        if (!alive || !data?.payload) return;
        const parsed = JSON.parse(decryptSecret(data.payload));
        if (!parsed) return;
        const evVer = String(parsed.triggeredAt || parsed.updated_at || 'v1');
        const seenVer = sessionStorage.getItem('gtc_partner_ev_seen_ver') || '';
        if (parsed.is_open && parsed.fromPartnerConsole && seenVer !== evVer) {
          if (Array.isArray(parsed.dialogs) && parsed.dialogs.length > 0) setEventDialogs(parsed.dialogs);
          sessionStorage.setItem('gtc_partner_ev_active_ver', evVer);
          setOwnerReceivedPartnerEvent(true);
          setPopupStep(0);
          setHasStartedAudio(false);
          setShowStepModal(true);
        } else if (!parsed.is_open && ownerReceivedPartnerEvent) {
          setOwnerReceivedPartnerEvent(false);
          setShowStepModal(false);
        }
      } catch (_) {}
    };
    fetchPartnerReverseEvent();
    const pEvPoll = setInterval(() => { if (!document.hidden) fetchPartnerReverseEvent(); }, 6000);
    const pEvCh = supabase
      .channel('gtc_owner_partner_event_rt_v1')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_PARTNER_EVENT_LIVE_KEY}` }, () => {
        fetchPartnerReverseEvent();
      })
      .subscribe();
    return () => {
      alive = false;
      clearInterval(pEvPoll);
      supabase.removeChannel(pEvCh);
    };
  }, [isOwner, ownerReceivedPartnerEvent]);
  const partnerLogoClicksRef = useRef(0);
  const partnerLogoTapTimesRef = useRef([]);
  const partnerLogoTimerRef = useRef(null);
  const partnerEventOpenDelayRef = useRef(null);

  useEffect(() => {
    const iv = setInterval(() => setNakjangNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  const smCompletedList = Array.isArray(smSession?.completedMissions) ? smSession.completedMissions : [];
  const smActiveClearedCount = smSession?.isActive
    ? Math.max(smCompletedList.length, Math.max(0, (Number(smSession?.stage) || 1) - 1))
    : 0;
  const smSessionStartedAt = Number(smSession?.startedAt) || 0;
  const lastLockOrMercyAt = Math.max(Number(nakjangState?.dailyMercyUsedAt) || 0, Number(nakjangState?.lastSmResetAt) || 0);
  const isFreshSmRound = smSession?.isActive && (smSessionStartedAt === 0 || smSessionStartedAt >= lastLockOrMercyAt - 2000);



  const isSmMission3Cleared = Boolean(
    (isFreshSmRound && smActiveClearedCount >= 3) ||
    ((Number(nakjangState?.smMission3UnlockedAt) || 0) > (Number(nakjangState?.lastSmResetAt) || 0) &&
     (Number(nakjangState?.smMission3UnlockedAt) || 0) >= (Number(nakjangState?.dailyMercyUsedAt) || 0))
  );

  const todayDateKey = getNakjangDateKey(nakjangNow);
  const midnightRemainLabel = formatNakjangRemain(getMsUntilNextMidnight(nakjangNow));
  const isDailyMercyUsedToday = nakjangState?.dailyMercyUsedDate === todayDateKey;
  const isSmPenaltyActive = Boolean(
    nakjangState?.smPenaltyRequired ||
    ((Number(nakjangState?.dailyMercyUsedAt) || 0) > (Number(nakjangState?.smPenaltyClearedAt) || 0))
  );
  const nakjangRemainMs = Math.max(0, (Number(nakjangState?.lockedUntil) || 0) - nakjangNow);
  const isNakjangLocked = nakjangRemainMs > 0 || isSmPenaltyActive;

  // ★ 파트너(모하나) 제어센터 로고 5회 클릭 잠금 게이트 동기화 (완전 잠금 / 발사 후 자동개방 / 상시 허용)
  const applyPartnerGatePayload = useCallback((parsed) => {
    if (!parsed || typeof parsed !== 'object') return;
    const resolvedMode = ['locked', 'auto', 'open'].includes(parsed.mode)
      ? parsed.mode
      : parsed.open === true
      ? 'open'
      : 'locked';
    const nextGate = {
      mode: resolvedMode,
      lockedAt: Number(parsed.lockedAt) || 0,
      updatedAt: Number(parsed.updatedAt) || Date.now()
    };
    setPartnerGateState((prev) => {
      if (prev.mode === nextGate.mode && prev.lockedAt === nextGate.lockedAt && prev.updatedAt === nextGate.updatedAt) {
        return prev;
      }
      setEncLocal(LOCAL_PARTNER_GATE_KEY, nextGate, true);
      return nextGate;
    });
    if (resolvedMode === 'locked') {
      partnerLogoClicksRef.current = 0;
      partnerLogoTapTimesRef.current = [];
      setPartnerRevealUnlocked(false);
      setShowPartnerConsole(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase || (!isOwner && !isPartner)) return undefined;
    let alive = true;
    const loadGate = async () => {
      try {
        const { data } = await supabase
          .from('private_sync_store')
          .select('payload')
          .eq('key', CLOUD_PARTNER_GATE_KEY)
          .maybeSingle();
        if (!alive || !data?.payload) return;
        const parsed = JSON.parse(decryptSecret(data.payload));
        applyPartnerGatePayload(parsed);
      } catch (_) {}
    };
    loadGate();
    const onGateVis = () => {
      if (document.visibilityState === 'visible') loadGate();
    };
    document.addEventListener('visibilitychange', onGateVis);
    const gatePoll = setInterval(() => {
      if (!document.hidden) loadGate();
    }, 5000);
    const gch = supabase
      .channel('gtc_partner_gate_rt_v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_PARTNER_GATE_KEY}` }, () => {
        loadGate();
      })
      .on('broadcast', { event: 'vault_partner_gate_sync' }, ({ payload }) => {
        try {
          if (!payload) return;
          const parsed = JSON.parse(decryptSecret(typeof payload === 'string' ? payload : payload.d || ''));
          applyPartnerGatePayload(parsed);
        } catch (_) {}
      })
      .subscribe();
    return () => {
      alive = false;
      clearInterval(gatePoll);
      document.removeEventListener('visibilitychange', onGateVis);
      supabase.removeChannel(gch);
    };
  }, [isOwner, isPartner, applyPartnerGatePayload]);

  const setPartnerConsoleGateMode = async (nextMode) => {
    if (!supabase || !isOwner) return;
    if (!['locked', 'auto', 'open'].includes(nextMode)) return;
    const now = Date.now();
    const nextLockedAt = nextMode === 'locked' ? now : (nextMode === 'auto' ? now : 0);
    const nextGate = { mode: nextMode, open: nextMode === 'open', lockedAt: nextLockedAt, updatedAt: now };
    setPartnerGateState(nextGate);
    setEncLocal(LOCAL_PARTNER_GATE_KEY, nextGate, true);
    try {
      const encPayload = encryptSecret(JSON.stringify(nextGate));
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_PARTNER_GATE_KEY,
        payload: encPayload
      }], { onConflict: 'key' });
      if (liveBusChannelRef?.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_partner_gate_sync',
          payload: encPayload
        }).catch(() => {});
      }
      if (nextMode === 'locked') {
        await supabase.from('private_sync_store').upsert([{
          key: CLOUD_CONSOLE_REVEAL_KEY,
          payload: encryptSecret(JSON.stringify({ active: false, lockedAt: now, targetUser: TARGET_NAME }))
        }], { onConflict: 'key' }).then(() => {}, () => {});
      }
    } catch (_) {}
  };

  // ★ v6 한시적 시크릿 편지 초대장 실시간 동기화 (Supabase + Broadcast + 5초 폴링)
  const applyTimedInvitePayload = useCallback((parsed) => {
    if (!parsed || typeof parsed !== 'object' || !parsed.id) {
      setTimedInvite(null);
      return;
    }
    setTimedInvite(parsed);
  }, []);

  useEffect(() => {
    if (!supabase || (!isOwner && !isPartner)) return undefined;
    let alive = true;
    const loadInvite = async () => {
      try {
        const { data } = await supabase
          .from('private_sync_store')
          .select('payload')
          .eq('key', CLOUD_TIMED_INVITE_KEY)
          .maybeSingle();
        if (!alive) return;
        if (!data?.payload) {
          setTimedInvite(null);
          return;
        }
        const parsed = JSON.parse(decryptSecret(data.payload));
        applyTimedInvitePayload(parsed);
      } catch (_) {}
    };
    loadInvite();
    const onInvVis = () => {
      if (document.visibilityState === 'visible') loadInvite();
    };
    document.addEventListener('visibilitychange', onInvVis);
    const invPoll = setInterval(() => {
      if (!document.hidden) loadInvite();
    }, 5000);
    const ich = supabase
      .channel(`gtc_timed_invite_rt_v6_${isOwner ? 'own' : 'prt'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_TIMED_INVITE_KEY}` }, () => {
        loadInvite();
      })
      .on('broadcast', { event: 'vault_timed_invite_sync' }, ({ payload }) => {
        try {
          if (!payload) return;
          const parsed = JSON.parse(decryptSecret(typeof payload === 'string' ? payload : payload.d || ''));
          applyTimedInvitePayload(parsed);
        } catch (_) {}
      })
      .subscribe();
    return () => {
      alive = false;
      clearInterval(invPoll);
      document.removeEventListener('visibilitychange', onInvVis);
      supabase.removeChannel(ich);
    };
  }, [isOwner, isPartner, applyTimedInvitePayload]);

  // 1초 타이머 (예약/개방 카운트다운 및 시간 만료 시 자동 휘발!)
  useEffect(() => {
    if (!timedInvite?.id || timedInvite.status === 'cancelled' || timedInvite.status === 'declined') return undefined;
    const tick = setInterval(() => {
      setTimedInviteNow(Date.now());
    }, 1000);
    return () => clearInterval(tick);
  }, [timedInvite?.id, timedInvite?.status]);

  const timedInvitePhase = useMemo(() => {
    if (!timedInvite?.id) return 'none';
    if (timedInvite.status === 'cancelled') return 'cancelled';
    if (timedInvite.status === 'declined') return 'declined';
    const startMs = Number(timedInvite.startAt) || 0;
    const endMs = Number(timedInvite.endAt) || 0;
    if (endMs <= startMs || timedInviteNow >= endMs) return 'expired';
    if (timedInviteNow < startMs) return 'scheduled';
    return timedInvite.status === 'accepted' ? 'accepted_live' : 'live';
  }, [timedInvite, timedInviteNow]);

  const isTimedInviteWindowActive = timedInvitePhase === 'live' || timedInvitePhase === 'accepted_live';
  const timedInviteRemainMs = isTimedInviteWindowActive ? Math.max(0, (Number(timedInvite?.endAt) || 0) - timedInviteNow) : 0;
  const timedInviteUntilStartMs = timedInvitePhase === 'scheduled' ? Math.max(0, (Number(timedInvite?.startAt) || 0) - timedInviteNow) : 0;

  // 시간 만료 시 모하나 화면에서 자동 휘발 & 제어센터 자동 닫힘 (로고 5회 잠금 상태 존중)
  useEffect(() => {
    if (isPartner && partnerInviteBypass && !isTimedInviteWindowActive) {
      setPartnerInviteBypass(false);
      if (partnerGateMode === 'locked' && showPartnerConsole) {
        setShowPartnerConsole(false);
      }
    }
  }, [isPartner, partnerInviteBypass, isTimedInviteWindowActive, partnerGateMode, showPartnerConsole]);

  // 기존 로고 5회 완전 잠금 가드: 단, 유효한 한시적 초대 패스 입장 중에는 차단하지 않음!
  useEffect(() => {
    if (isPartner && partnerGateMode === 'locked' && showPartnerConsole && !(partnerInviteBypass && isTimedInviteWindowActive)) {
      setShowPartnerConsole(false);
    }
  }, [isPartner, partnerGateMode, showPartnerConsole, partnerInviteBypass, isTimedInviteWindowActive]);

  const persistTimedInviteToCloud = useCallback(async (nextObj) => {
    setTimedInvite(nextObj);
    setTimedInviteNow(Date.now());
    if (!supabase) return;
    const encPayload = nextObj ? encryptSecret(JSON.stringify(nextObj)) : '';
    try {
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_TIMED_INVITE_KEY,
        payload: encPayload
      }], { onConflict: 'key' }).then(() => {}, () => {});
      if (liveBusChannelRef?.current && encPayload) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_timed_invite_sync',
          payload: encPayload
        }).catch(() => {});
      }
    } catch (_) {}
  }, [liveBusChannelRef]);

  const handleDispatchTimedInvite = async () => {
    if (!isOwner) return;
    const sMs = new Date(inviteStartInput).getTime();
    const eMs = new Date(inviteEndInput).getTime();
    if (!Number.isFinite(sMs) || !Number.isFinite(eMs) || eMs <= sMs) {
      alert('종료 날짜/시간은 시작 날짜/시간보다 뒤여야 합니다.');
      return;
    }
    if (eMs <= Date.now()) {
      alert('종료 시간이 이미 지났습니다. 현재 이후의 종료 시간을 설정해 주세요.');
      return;
    }
    const cleanBody = inviteBodyInput.trim();
    if (!cleanBody) {
      alert('편지 본문 내용을 입력해 주세요.');
      return;
    }
    const now = Date.now();
    const cleanBanner = inviteBannerInput.trim() || `${MY_NAME}이 보낸 편지`;
    const cleanTitle = inviteTitleInput.trim() || `${TARGET_NAME}에게 보내는 비밀 초대장`;
    const nextObj = {
      id: `inv_${now}`,
      bannerText: cleanBanner,
      title: cleanTitle,
      body: cleanBody,
      senderName: MY_NAME,
      targetUser: TARGET_NAME,
      startAt: sMs,
      endAt: eMs,
      status: 'scheduled',
      acceptedAt: 0,
      declinedAt: 0,
      createdAt: now,
      updatedAt: now
    };
    setInviteSaving(true);
    try {
      await persistTimedInviteToCloud(nextObj);
      const nextHist = [
        { id: nextObj.id, bannerText: cleanBanner, title: cleanTitle, body: cleanBody, savedAt: now },
        ...inviteHistory.filter((x) => x.title !== cleanTitle || x.body !== cleanBody)
      ].slice(0, 8);
      setInviteHistory(nextHist);
      setEncLocal(LOCAL_TIMED_INVITE_HISTORY_KEY, nextHist, true);
      const isImmediate = sMs <= now + 15000;
      setInviteStatusMsg(
        isImmediate
          ? `🌸 즉시 발송 완료! 지금부터 ${formatInviteRemain(eMs - now)} 동안 ${TARGET_NAME} 앱 상단에 분홍색 라인 팝업이 표시되며, 미접속 시 자동 휘발됩니다.`
          : `⏳ 예약 발송 완료! 설정한 시작 시각에 ${TARGET_NAME} 앱 상단에 자동 표시되고 종료 시각이 지나면 휘발됩니다.`
      );
    } finally {
      setInviteSaving(false);
    }
  };

  const handleCancelTimedInvite = async () => {
    if (!isOwner || !timedInvite) return;
    if (!window.confirm('현재 예약/개방 중인 한시적 초대 이벤트를 즉시 회수(취소)할까요?')) return;
    const now = Date.now();
    await persistTimedInviteToCloud({
      ...timedInvite,
      status: 'cancelled',
      updatedAt: now
    });
    setInviteStatusMsg('⏹ 한시적 초대 이벤트를 즉시 회수했습니다.');
  };

  const handlePartnerAcceptTimedInvite = useCallback(async () => {
    if (ownerPreviewInvite) {
      setOwnerPreviewInvite((prev) => (prev ? { ...prev, status: 'accepted', acceptedAt: Date.now() } : null));
      return;
    }
    if (!timedInvite?.id) return;
    const now = Date.now();
    const updated = {
      ...timedInvite,
      status: 'accepted',
      acceptedAt: now,
      updatedAt: now
    };
    await persistTimedInviteToCloud(updated);
    try {
      if (liveBusChannelRef?.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_deck_ack',
          payload: encBroadcast({ sender: TARGET_NAME, status: 'invite_accepted', label: `🌸 ${TARGET_NAME}님이 비밀 편지를 승낙하고 시크릿제어센터에 입장했습니다!`, ts: now })
        }).catch(() => {});
      }
    } catch (_) {}
  }, [ownerPreviewInvite, timedInvite, persistTimedInviteToCloud, liveBusChannelRef, TARGET_NAME]);

  const handlePartnerDeclineTimedInvite = useCallback(async () => {
    if (ownerPreviewInvite) {
      setOwnerPreviewInvite(null);
      setShowPartnerConsole(false);
      setShowAdminModal(true);
      return;
    }
    const now = Date.now();
    setPartnerInviteBypass(false);
    setShowPartnerConsole(false);
    if (timedInvite?.id) {
      const updated = {
        ...timedInvite,
        status: 'declined',
        declinedAt: now,
        updatedAt: now
      };
      await persistTimedInviteToCloud(updated);
      try {
        if (liveBusChannelRef?.current) {
          liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_deck_ack',
            payload: encBroadcast({ sender: TARGET_NAME, status: 'invite_declined', label: `🚪 ${TARGET_NAME}님이 비밀 편지 초대를 거절하고 나갔습니다.`, ts: now })
          }).catch(() => {});
        }
      } catch (_) {}
    }
  }, [ownerPreviewInvite, timedInvite, persistTimedInviteToCloud, liveBusChannelRef, TARGET_NAME]);

  // ★ v7 시크릿 여정(단계별 오픈 · 마지막 관문 · 00시 10분 랜덤 · 동시접속) 클라우드 실시간 동기화
  const persistSecretJourneyToCloud = useCallback(async (nextObj) => {
    const merged = { ...buildDefaultSecretJourneyCfg(MY_NAME, TARGET_NAME), ...(nextObj || {}), updatedAt: Date.now() };
    setSecretJourneyCfg(merged);
    setSecretJourneyHydrated(true);
    if (!supabase) return true;
    try {
      const enc = encryptSecret(JSON.stringify(merged));
      const { error } = await supabase
        .from('private_sync_store')
        .upsert({ key: CLOUD_SECRET_JOURNEY_KEY, payload: enc, updated_at: new Date().toISOString() }, { onConflict: 'key' });
      if (error) console.warn('[SyncConsole] secretJourney upsert warn:', error.message);
      try {
        if (liveBusChannelRef?.current) {
          liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_secret_journey_sync',
            payload: { d: enc }
          }).catch(() => {});
        }
      } catch (_) {}
      return !error;
    } catch (_) {
      return false;
    }
  }, [MY_NAME, TARGET_NAME]);

  useEffect(() => {
    if (!supabase || (!isOwner && !isPartner)) return undefined;
    let alive = true;
    const loadJourney = async () => {
      try {
        const { data } = await supabase
          .from('private_sync_store')
          .select('payload')
          .eq('key', CLOUD_SECRET_JOURNEY_KEY)
          .maybeSingle();
        if (!alive || !data?.payload) return;
        const parsed = JSON.parse(decryptSecret(data.payload));
        if (parsed && typeof parsed === 'object') {
          setSecretJourneyCfg((prev) => ({ ...buildDefaultSecretJourneyCfg(MY_NAME, TARGET_NAME), ...prev, ...parsed }));
        }
      } catch (_) {} finally {
        if (alive) setSecretJourneyHydrated(true);
      }
    };
    loadJourney();
    const onJVis = () => { if (document.visibilityState === 'visible') loadJourney(); };
    document.addEventListener('visibilitychange', onJVis);
    const jPoll = setInterval(() => { if (!document.hidden) loadJourney(); }, 6000);
    const jch = supabase
      .channel(`gtc_secret_journey_rt_v7_${isOwner ? 'own' : 'prt'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_SECRET_JOURNEY_KEY}` }, () => {
        loadJourney();
      })
      .subscribe();
    return () => {
      alive = false;
      clearInterval(jPoll);
      document.removeEventListener('visibilitychange', onJVis);
      supabase.removeChannel(jch);
    };
  }, [isOwner, isPartner, MY_NAME, TARGET_NAME]);

  // ★ v7.1 동시접속 토글 OFF / 오너 퇴장 / 클라우드 로딩 전 완벽 차단 + 열린 모달 즉시 자동 닫기
  const isPresenceBadgeAllowed = Boolean(secretJourneyHydrated && secretJourneyCfg.presenceInviteEnabled === true);
  useEffect(() => {
    if (!isPresenceBadgeAllowed || !ownerBusOnline) {
      setShowPresenceChatModal(false);
    }
  }, [isPresenceBadgeAllowed, ownerBusOnline]);

  // 00시 10분 랜덤 이벤트 1초 타이머 (활성화 또는 테스트 중일 때만!)
  useEffect(() => {
    if (!secretJourneyCfg.midnightEnabled && !(Number(secretJourneyCfg.midnightTestUntil) > Date.now())) return undefined;
    const iv = setInterval(() => setJourneyNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [secretJourneyCfg.midnightEnabled, secretJourneyCfg.midnightTestUntil]);

  // 오늘의 해금 단계에 맞는 안전한 00시 랜덤 이벤트 선택기
  const pickDailyMidnightEvent = useCallback((cfgObj) => {
    const tier = Math.max(1, Math.min(4, Number(cfgObj?.unlockedTier) || 1));
    const allowedIds = Array.isArray(cfgObj?.midnightSafePool) && cfgObj.midnightSafePool.length > 0
      ? cfgObj.midnightSafePool
      : ['wish_10min', 'direct_chat', 'secret_photo'];
    const candidates = MIDNIGHT_EVENT_POOL.filter((ev) => ev.minTier <= tier && allowedIds.includes(ev.id));
    const pool = candidates.length > 0 ? candidates : MIDNIGHT_EVENT_POOL.filter((ev) => ev.minTier <= tier);
    const picked = pool[Math.floor(Math.random() * Math.max(1, pool.length))] || MIDNIGHT_EVENT_POOL[0];
    return { ...picked, dateKey: getTodayKstDateKey(Date.now()) };
  }, []);

  // 파트너가 00시 이후 첫 접속 시 'first_visit' 10분 세션 자동 개시!
  const midnightInitRef = useRef('');
  useEffect(() => {
    if (!isPartner || !secretJourneyCfg.midnightEnabled) return;
    const todayKey = getTodayKstDateKey(journeyNow);
    const durationMs = Math.max(1, Number(secretJourneyCfg.midnightDurationMin) || 10) * 60 * 1000;
    if (secretJourneyCfg.midnightMode === 'first_visit') {
      if (secretJourneyCfg.midnightLastDateKey !== todayKey && midnightInitRef.current !== todayKey) {
        midnightInitRef.current = todayKey;
        const picked = pickDailyMidnightEvent(secretJourneyCfg);
        persistSecretJourneyToCloud({
          ...secretJourneyCfg,
          midnightLastDateKey: todayKey,
          midnightSessionStartAt: Date.now(),
          midnightPickedEvent: picked
        });
      }
    } else {
      // exact_00 모드: 00:00~00:10 정각 창에서 오늘의 랜덤 이벤트 미생성 시 자동 추첨
      const d = new Date(journeyNow);
      const minSinceMid = d.getHours() * 60 + d.getMinutes();
      if (minSinceMid < Math.ceil(durationMs / 60000) && secretJourneyCfg.midnightLastDateKey !== todayKey && midnightInitRef.current !== todayKey) {
        midnightInitRef.current = todayKey;
        const picked = pickDailyMidnightEvent(secretJourneyCfg);
        persistSecretJourneyToCloud({
          ...secretJourneyCfg,
          midnightLastDateKey: todayKey,
          midnightSessionStartAt: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime(),
          midnightPickedEvent: picked
        });
      }
    }
  }, [isPartner, secretJourneyCfg, journeyNow, pickDailyMidnightEvent, persistSecretJourneyToCloud]);

  // 현재 00시 10분 랜덤 이벤트 활성화 여부 & 남은 시간 계산
  const midnightWindowStatus = useMemo(() => {
    const durationMs = Math.max(1, Number(secretJourneyCfg.midnightDurationMin) || 10) * 60 * 1000;
    const testUntil = Number(secretJourneyCfg.midnightTestUntil) || 0;
    if (testUntil > journeyNow) {
      return {
        active: true,
        isTest: true,
        remainMs: Math.max(0, testUntil - journeyNow),
        pickedEvent: secretJourneyCfg.midnightPickedEvent || MIDNIGHT_EVENT_POOL[0]
      };
    }
    if (!secretJourneyCfg.midnightEnabled) {
      return { active: false, isTest: false, remainMs: 0, pickedEvent: null };
    }
    const todayKey = getTodayKstDateKey(journeyNow);
    if (secretJourneyCfg.midnightMode === 'exact_00') {
      const d = new Date(journeyNow);
      const startMs = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
      const endMs = startMs + durationMs;
      if (journeyNow >= startMs && journeyNow < endMs) {
        return {
          active: true,
          isTest: false,
          remainMs: Math.max(0, endMs - journeyNow),
          pickedEvent: secretJourneyCfg.midnightPickedEvent || MIDNIGHT_EVENT_POOL[0]
        };
      }
      return { active: false, isTest: false, remainMs: 0, pickedEvent: null };
    }
    // first_visit 모드
    const startMs = Number(secretJourneyCfg.midnightSessionStartAt) || 0;
    if (secretJourneyCfg.midnightLastDateKey === todayKey && startMs > 0) {
      const endMs = startMs + durationMs;
      if (journeyNow < endMs) {
        return {
          active: true,
          isTest: false,
          remainMs: Math.max(0, endMs - journeyNow),
          pickedEvent: secretJourneyCfg.midnightPickedEvent || MIDNIGHT_EVENT_POOL[0]
        };
      }
    }
    return { active: false, isTest: false, remainMs: 0, pickedEvent: null };
  }, [secretJourneyCfg, journeyNow]);

  // 00시 이벤트 만료 시 자동 퇴장
  useEffect(() => {
    if (isPartner && midnightBypass && !midnightWindowStatus.active && !partnerInviteBypass) {
      setMidnightBypass(false);
      setShowPartnerConsole(false);
    }
  }, [isPartner, midnightBypass, midnightWindowStatus.active, partnerInviteBypass]);

  // 마지막 관문 통과 / 돌아가기 핸들러
  const handlePassThresholdGate = useCallback(async (tierPassed) => {
    if (ownerPreviewThreshold || ownerPreviewInvite) {
      setOwnerPreviewThreshold(false);
      return;
    }
    const now = Date.now();
    const nextTier = Math.max(Number(secretJourneyCfg.thresholdPassedTier) || 0, Number(tierPassed) || 1);
    await persistSecretJourneyToCloud({ ...secretJourneyCfg, thresholdPassedTier: nextTier });
    try {
      if (liveBusChannelRef?.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_deck_ack',
          payload: encBroadcast({
            sender: TARGET_NAME,
            status: 'threshold_passed',
            label: `🌸 ${TARGET_NAME}님이 마지막 관문을 통과해 ${nextTier}단계 시크릿제어센터에 입장했어요!`,
            ts: now
          })
        }).catch(() => {});
      }
    } catch (_) {}
  }, [ownerPreviewThreshold, ownerPreviewInvite, secretJourneyCfg, persistSecretJourneyToCloud, TARGET_NAME]);

  const handleTurnBackAtThreshold = useCallback(async () => {
    if (ownerPreviewThreshold || ownerPreviewInvite) {
      setOwnerPreviewThreshold(false);
      setOwnerPreviewInvite(null);
      setShowPartnerConsole(false);
      setShowAdminModal(true);
      return;
    }
    const now = Date.now();
    setShowPartnerConsole(false);
    setPartnerInviteBypass(false);
    setMidnightBypass(false);
    await persistSecretJourneyToCloud({ ...secretJourneyCfg, lastTurnedBackAt: now });
    try {
      if (liveBusChannelRef?.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_deck_ack',
          payload: encBroadcast({
            sender: TARGET_NAME,
            status: 'threshold_turned_back',
            label: `🌸 ${TARGET_NAME}님이 마지막 문 앞에서 잠시 고민하다가 발걸음을 돌렸어요.`,
            ts: now
          })
        }).catch(() => {});
      }
    } catch (_) {}
  }, [ownerPreviewThreshold, ownerPreviewInvite, secretJourneyCfg, persistSecretJourneyToCloud, TARGET_NAME]);

  const handlePartnerRequestNextTier = useCallback((reqTier) => {
    const now = Date.now();
    try {
      if (liveBusChannelRef?.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_deck_ack',
          payload: encBroadcast({
            sender: TARGET_NAME,
            status: 'tier_request',
            label: `✨ ${TARGET_NAME}님이 ${reqTier}단계도 조금 궁금하다고 신호를 보냈어요!`,
            ts: now
          })
        }).catch(() => {});
      }
    } catch (_) {}
  }, [TARGET_NAME]);

  const handlePartnerStartPresenceChat = useCallback(() => {
    setShowPresenceChatModal(false);
    setShowPartnerConsole(false);
    setActiveScreen('directChannel');
    try {
      if (liveBusChannelRef?.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_deck_ack',
          payload: encBroadcast({
            sender: TARGET_NAME,
            status: 'presence_chat_open',
            label: `💬 ${TARGET_NAME}님이 함께 접속 중인 걸 보고 1:1 대화창으로 들어왔어요!`,
            ts: Date.now()
          })
        }).catch(() => {});
      }
    } catch (_) {}
  }, [setActiveScreen, TARGET_NAME]);

  const isPartnerLogoGateOpen = useMemo(() => {
    if (partnerGateMode === 'locked') return false;
    if (partnerGateMode === 'open') return true;
    const sinceTs = Number(partnerGateLockedAt) || 0;
    const hasFreshReveal = Boolean(
      consoleRevealPopup?.active ||
      (partnerRevealUnlocked && (Number(lastRevealTsRef.current) || 0) > sinceTs)
    );
    const hasFreshSm = Boolean(smSession?.isActive && (Number(smSession?.startedAt) || Number(smSession?.updatedAt) || 0) > sinceTs);
    const hasFreshNakjang = Boolean(isNakjangLocked && (Number(nakjangState?.updatedAt) || 0) > sinceTs);
    return hasFreshReveal || hasFreshSm || hasFreshNakjang;
  }, [partnerGateMode, partnerGateLockedAt, consoleRevealPopup?.active, partnerRevealUnlocked, smSession?.isActive, smSession?.startedAt, smSession?.updatedAt, isNakjangLocked, nakjangState?.updatedAt]);

  const isSmMission1Cleared = Boolean(
    isPartnerLogoGateOpen ||
    (partnerGateMode !== 'locked' && (
      partnerRevealUnlocked ||
      consoleRevealPopup?.active ||
      smSession?.isActive ||
      isNakjangLocked
    ))
  );
  const nakjangRemainLabel = isSmPenaltyActive
    ? `SM 3미션 필수 (${Math.min(3, smActiveClearedCount)}/3)`
    : formatNakjangRemain(nakjangRemainMs);
  const nakjangCount24h = (nakjangState?.history24h || []).filter((ts) => nakjangNow - ts < 24 * 60 * 60 * 1000).length;
  const nextNakjangHrs = 3 * Math.pow(2, nakjangCount24h);

  const persistNakjangState = useCallback(async (nextState) => {
    setNakjangState(nextState);
    setEncLocal(LOCAL_NAKJANGBULIP_KEY, nextState, true);
    if (!supabase) return;
    try {
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_NAKJANGBULIP_KEY,
        payload: encryptSecret(JSON.stringify(nextState))
      }], { onConflict: 'key' });
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!supabase || !isPrivileged) return undefined;
    let alive = true;
    const syncNakjangCloud = async () => {
      try {
        const { data } = await supabase.from('private_sync_store').select('payload').eq('key', CLOUD_NAKJANGBULIP_KEY).maybeSingle();
        if (!alive || !data?.payload) return;
        const parsed = JSON.parse(decryptSecret(data.payload));
        if (parsed && typeof parsed === 'object') {
          setNakjangState((prev) => {
            const mercyAt = Math.max(Number(prev?.dailyMercyUsedAt) || 0, Number(parsed?.dailyMercyUsedAt) || 0);
            const clearedAt = Math.max(Number(prev?.smPenaltyClearedAt) || 0, Number(parsed?.smPenaltyClearedAt) || 0);
            const mergedMercyDate = [prev?.dailyMercyUsedDate || '', parsed?.dailyMercyUsedDate || ''].sort().pop() || '';
            const penaltyOn = mercyAt > clearedAt;
            const useParsed = (Number(parsed?.updatedAt) || 0) >= (Number(prev?.updatedAt) || 0);
            const merged = {
              ...prev,
              ...parsed,
              lockedUntil: useParsed ? (Number(parsed?.lockedUntil) || 0) : Math.max(Number(prev?.lockedUntil) || 0, Number(parsed?.lockedUntil) || 0),
              dailyMercyUsedDate: mergedMercyDate,
              dailyMercyUsedAt: mercyAt,
              smPenaltyClearedAt: clearedAt,
              smPenaltyRequired: penaltyOn,
              smMission1UnlockedAt: Math.max(Number(prev?.smMission1UnlockedAt) || 0, Number(parsed?.smMission1UnlockedAt) || 0),
              smMission3UnlockedAt: Math.max(Number(prev?.smMission3UnlockedAt) || 0, Number(parsed?.smMission3UnlockedAt) || 0),
              lastSmResetAt: Math.max(Number(prev?.lastSmResetAt) || 0, Number(parsed?.lastSmResetAt) || 0),
              armed: true,
              history24h: Array.from(new Set([...(prev?.history24h || []), ...(parsed?.history24h || [])]))
                .filter((ts) => Date.now() - ts < 24 * 60 * 60 * 1000)
                .sort((a, b) => a - b)
            };
            setEncLocal(LOCAL_NAKJANGBULIP_KEY, merged, true);
            return merged;
          });
        }
      } catch (_) {}
    };
    syncNakjangCloud();
    const njCh = supabase
      .channel('gtc_nakjang_cloud_sync_v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_NAKJANGBULIP_KEY}` }, () => {
        syncNakjangCloud();
      })
      .subscribe();
    return () => { alive = false; supabase.removeChannel(njCh); };
  }, [isPrivileged]);

  useEffect(() => {
    if (!isFreshSmRound) return;
    const now = Date.now();
    const need1 = smActiveClearedCount >= 1 && (Number(nakjangState?.smMission1UnlockedAt) || 0) <= (Number(nakjangState?.lastSmResetAt) || 0);
    const need3 = smActiveClearedCount >= 3 && (Number(nakjangState?.smMission3UnlockedAt) || 0) <= (Number(nakjangState?.lastSmResetAt) || 0);
    if (!need1 && !need3) return;
    const nextState = {
      ...nakjangState,
      smMission1UnlockedAt: need1 ? now : nakjangState.smMission1UnlockedAt,
      smMission3UnlockedAt: need3 ? now : nakjangState.smMission3UnlockedAt,
      updatedAt: now
    };
    persistNakjangState(nextState);
    if (need3) {
      appendVaultAuditLog({ type: 'nakjangbulip_sm3_verified', severity: 'info', detail: '🔓 SM 플레이 미션 3번 클리어 확인 — 낙장불입/페널티 해제 버튼 활성화됨' }).catch(() => {});
    } else if (need1) {
      appendVaultAuditLog({ type: 'nakjangbulip_sm1_verified', severity: 'info', detail: '🔓 SM 플레이 미션 1번 클리어 확인 — 파트너 교회 아이콘 5회 탭 시크릿채팅 개방' }).catch(() => {});
    }
  }, [isFreshSmRound, smActiveClearedCount, nakjangState, persistNakjangState]);

  const triggerNakjangLock = useCallback(async (actionLabel = '시크릿 발송', forceEngage = true) => {
    void forceEngage;
    const now = Date.now();
    const valid24h = (nakjangState?.history24h || []).filter((ts) => now - ts < 24 * 60 * 60 * 1000);
    const nextHistory = [...valid24h, now];
    const hrs = 3 * Math.pow(2, nextHistory.length - 1);
    const nextUntil = Math.max(Number(nakjangState?.lockedUntil) || 0, now + hrs * 60 * 60 * 1000);
    const nextState = {
      ...nakjangState,
      armed: true,
      lockedUntil: nextUntil,
      history24h: nextHistory,
      lastAction: actionLabel,
      lastDurationHrs: hrs,
      smPenaltyRequired: true,
      updatedAt: now
    };
    await persistNakjangState(nextState);
    appendVaultAuditLog({
      type: 'nakjangbulip_lock',
      severity: 'critical',
      detail: `🔥 절대 낙장불입 자동 발동 (${actionLabel}) — 24h ${nextHistory.length}회차 · ${hrs}h · 해제 조건: SM 미션 3번 클리어`
    }).catch(() => {});
    return hrs;
  }, [nakjangState, persistNakjangState]);

  const handleUnlockAfterSm3 = useCallback(async () => {
    if (!isSmMission3Cleared) {
      alert(`🔒 [해제 조건 미충족] 현재 SM 플레이 클리어: ${Math.min(3, smActiveClearedCount)} / 3\n\n반드시 SM 플레이 미션 3번까지 클리어해야 낙장불입 해제 버튼이 활성화됩니다.`);
      return;
    }
    if (!window.confirm('🔓 SM 플레이 미션 3번 클리어가 확인되었습니다!\n\n낙장불입 잠금 및 살길 페널티를 해제하시겠습니까?')) return;
    const now = Date.now();
    await persistNakjangState({
      ...nakjangState,
      armed: true,
      lockedUntil: 0,
      smPenaltyRequired: false,
      smPenaltyClearedAt: now,
      lastAction: '🔓 SM 미션 3번 클리어 공식 해제 완료',
      updatedAt: now
    });
    appendVaultAuditLog({ type: 'nakjangbulip_sm3_unlocked', severity: 'info', detail: '🔓 SM 미션 3번 클리어 조건 충족 -> 낙장불입 공식 해제' }).catch(() => {});
    alert('✅ SM 플레이 3번 미션 클리어 인증으로 낙장불입 봉인이 공식 해제되었습니다!');
  }, [isSmMission3Cleared, smActiveClearedCount, nakjangState, persistNakjangState]);

  const guardNakjangRevoke = useCallback((actionName = '회수/종료') => {
    if (isChoiceChaosLocked) {
      alert(`🎲 [선택의 시간 — 회수 절대 금지]\n\n"${actionName}" 실행 불가!\n랜덤 강제 발송(이벤트·SM·편지)이 발동되어 ${TARGET_NAME}님이 직접 확인하기 전까지 어떤 회수도 불가능합니다.`);
      return true;
    }
    const penaltyOn = Boolean(
      nakjangState?.smPenaltyRequired ||
      ((Number(nakjangState?.dailyMercyUsedAt) || 0) > (Number(nakjangState?.smPenaltyClearedAt) || 0))
    );
    const rem = Math.max(0, (Number(nakjangState?.lockedUntil) || 0) - Date.now());
    if (penaltyOn || rem > 0) {
      alert(`🔒 [절대 낙장불입 봉인 중] ${actionName}가 원천 차단되었습니다!\n\n해제 활성화 조건: SM 플레이 미션 3번 클리어 (현재 ${Math.min(3, smActiveClearedCount)} / 3)\n${rem > 0 ? `타이머 잔여: ${formatNakjangRemain(rem)}\n` : ''}\n임의 발송·회수는 절대 불가능하며, SM 미션 3번 클리어 후 [낙장불입] 탭에서 공식 해제가 활성화됩니다.`);
      return true;
    }
    return false;
  }, [nakjangState, smActiveClearedCount]);

  const [syncToast, setSyncToast] = useState(null);
  const [dismissedOverlays, setDismissedOverlays] = useState({});
  const [dynamicTemp, setDynamicTemp] = useState(38.5);

  const [vaultPresets, setVaultPresets] = useState({
    defaultLetterTitle: '',
    defaultLetterBody: '',
    dialogs: {},
    fantasyMissionPresets: [],
    defaultCustomTexts: {},
    defaultStealth: {}
  });

  const [customLetterTitle, setCustomLetterTitle] = useState(() => getEncLocal('gtc_cfg_msg_t', ''));
  const [customLetterBody, setCustomLetterBody] = useState(() => getEncLocal('gtc_cfg_msg_b', ''));

  const QUICK_PRESETS = vaultPresets.fantasyMissionPresets || [];
  const [selectedPreset, setSelectedPreset] = useState(null);
  const [customMissionPose, setCustomMissionPose] = useState('');
  const [customMissionCommand, setCustomMissionCommand] = useState('');

  const handleDispatchPreset = async () => {
    if (!supabase || !selectedPreset) return alert('프리셋을 불러오는 중입니다.');
    try {
      const presetIndex = QUICK_PRESETS.findIndex((p) => p.id === selectedPreset.id);
      const numericId = 901 + (presetIndex >= 0 ? presetIndex : 0);
      const validUuid = `00000000-0000-4000-a000-${numericId.toString(16).padStart(12, '0')}`;

      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
      const fullTitle = `🔞 ${selectedPreset?.title || '프리셋 알림'}`;
      const partnerDesc = `[안내] ${customMissionPose} 자세를 취하고 ${MY_NAME}의 명령에 진행해 주세요.`;
      const presetSteps = [
        { id: 1, step_order: 1, instruction: `지금 즉시 [${customMissionPose}] 자세를 취하고 대기한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `${customMissionCommand} (준비가 끝난 모습을 촬영해 인증할 것)`, requires_photo_auth: true }
      ];

      const { error: cloudErr } = await supabase.from('private_sync_store').upsert([{
        key: CLOUD_ACTIVE_MISSION_KEY,
        payload: encryptSecret(JSON.stringify({
          id: numericId,
          uuid: validUuid,
          is_active: true,
          current_mission_id: validUuid,
          step_status: 'reading',
          current_step_order: 1,
          auth_photo_url: null,
          expires_at: expiresAt,
          updated_at: nowIso,
          dispatchedAt: Date.now(),
          targetUser: TARGET_NAME,
          mission: {
            id: numericId,
            leader_type: lk.primary,
            title: fullTitle,
            space: customMissionPose,
            leader_guide: customMissionCommand,
            partner_mission: partnerDesc,
            reference_image_url: '',
            time_limit_sec: 150,
            points: 45,
            steps: presetSteps,
            penalty: { title: '시간 초과 안내', description: '지정된 시간을 초과했습니다.' }
          }
        }))
      }], { onConflict: 'key' });

      let legacyErr = null;
      if (tbl.missionTemplates) {
        await supabase.from(tbl.missionTemplates).upsert([{
          id: numericId,
          leader_type: lk.primary,
          title: encryptSecret(fullTitle),
          space: encryptSecret(customMissionPose),
          leader_guide: encryptSecret(customMissionCommand),
          partner_mission: encryptSecret(partnerDesc),
          time_limit_sec: 150
        }], { onConflict: 'id' });
      }
      if (tbl.missionSteps) {
        await supabase.from(tbl.missionSteps).delete().eq('mission_id', numericId);
        await supabase.from(tbl.missionSteps).insert(
          presetSteps.map((s) => ({
            mission_id: numericId,
            step_order: s.step_order,
            instruction: encryptSecret(s.instruction),
            requires_photo_auth: s.requires_photo_auth
          }))
        );
      }
      if (tbl.missionSession) {
        const { error: sErr } = await supabase.from(tbl.missionSession).upsert([{
          id: 1,
          is_active: true,
          current_mission_id: validUuid,
          step_status: 'reading',
          current_step_order: 1,
          auth_photo_url: null,
          expires_at: expiresAt,
          updated_at: nowIso
        }], { onConflict: 'id' });
        legacyErr = sErr || null;
      }

      const missionSnapForBus = {
        id: numericId,
        uuid: validUuid,
        is_active: true,
        current_mission_id: validUuid,
        step_status: 'reading',
        current_step_order: 1,
        auth_photo_url: null,
        expires_at: expiresAt,
        updated_at: nowIso,
        dispatchedAt: Date.now(),
        targetUser: TARGET_NAME,
        mission: {
          id: numericId,
          leader_type: lk.primary,
          title: fullTitle,
          space: customMissionPose,
          leader_guide: customMissionCommand,
          partner_mission: partnerDesc,
          reference_image_url: '',
          time_limit_sec: 150,
          points: 45,
          steps: presetSteps,
          penalty: { title: '시간 초과 안내', description: '지정된 시간을 초과했습니다.' }
        }
      };
      let busSent = false;
      if (liveBusChannelRef.current) {
        try {
          const r = await liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_mission_live',
            payload: encBroadcast(missionSnapForBus)
          });
          busSent = r === 'ok';
        } catch (_) {}
      }
      if (cloudErr && legacyErr && !busSent) throw new Error(cloudErr.message || legacyErr.message);

      setIsMissionActive(true);
      await triggerNakjangLock(`프리셋 미션 발동 (${selectedPreset?.title || '프리셋'})`);
      appendVaultAuditLog({ type: 'preset_dispatch', severity: 'info', detail: `프리셋 발동 완료 (#${numericId} · 대상:${TARGET_NAME})` }).catch(() => {});
      sendSyncSignal(`🔞 [프리셋 알림 발동] "${selectedPreset?.title || '프리셋 알림'}" 프리셋이 활성화되었습니다.`);
      alert(`${TARGET_NAME} 화면에 [${selectedPreset?.title || '프리셋 알림'}] 프리셋 알림 팝업과 진동이 즉시 발동되었습니다!`);
    } catch (e) {
      alert('항목 발동 중 오류: ' + e.message);
    }
  };

  const handleRevokePreset = async () => {
    if (guardNakjangRevoke('프리셋 미션 회수')) return;
    if (!supabase) return;
    try {
      const nowIso = new Date().toISOString();
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_ACTIVE_MISSION_KEY,
        payload: encryptSecret(JSON.stringify({ is_active: false, step_status: 'idle', updated_at: nowIso, revokedAt: Date.now(), targetUser: TARGET_NAME }))
      }], { onConflict: 'key' });
      if (tbl.missionSession) {
        await supabase.from(tbl.missionSession).upsert([{
          id: 1,
          is_active: false,
          current_mission_id: null,
          step_status: 'idle',
          current_step_order: 1,
          auth_photo_url: null,
          expires_at: null,
          updated_at: nowIso
        }], { onConflict: 'id' });
      }
      if (liveBusChannelRef.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_mission_live',
          payload: encBroadcast({ is_active: false, step_status: 'idle', updated_at: nowIso, targetUser: TARGET_NAME })
        }).catch(() => {});
      }
      setIsMissionActive(false);
    setSmSession(null);
      appendVaultAuditLog({ type: 'preset_revoke', severity: 'info', detail: '프리셋 알림 회수' }).catch(() => {});
      await triggerHourOfChoiceChaos('프리셋 미션 임의 회수');
    } catch (e) {
      alert('항목 회수 중 오류: ' + e.message);
    }
  };

  const handleSpinPreset = () => {
    if (!QUICK_PRESETS.length) return;
    const randomPick = QUICK_PRESETS[Math.floor(Math.random() * QUICK_PRESETS.length)];
    setSelectedPreset(randomPick);
    setCustomMissionPose(randomPick.pose);
    setCustomMissionCommand(randomPick.desc);
    if (navigator.vibrate) navigator.vibrate([60, 80, 120]);
  };

  const [eventDialogs, setEventDialogs] = useState(() => {
    const saved = getEncLocal('gtc_cfg_steps', null, true);
    return Array.isArray(saved) && saved.length > 0 ? saved : [];
  });

  const [showLetterEnvelope, setShowLetterEnvelope] = useState(false);
  const [envelopeState, setEnvelopeState] = useState('closed');
  const [receivedLetter, setReceivedLetter] = useState({ id: null, title: '', content: '' });

  const [showStepModal, setShowStepModal] = useState(false);
  const [hasStartedAudio, setHasStartedAudio] = useState(false);
  const [popupStep, setPopupStep] = useState(0);

  const [showCapsuleModal, setShowCapsuleModal] = useState(false);
  const [activeTest, setActiveTest] = useState(null);

  const [isEventOpen, setIsEventOpen] = useState(() => {
    if (!isPrivileged) return false;
    const encVal = getEncLocal('gtc_cfg_ev_open_e', null);
    if (encVal !== null) return encVal === 'true';
    return localStorage.getItem('gtc_cfg_ev_open') === 'true';
  });

  const [auroraPreset, setAuroraPreset] = useState(() => {
    const encVal = getEncLocal('gtc_cfg_bg_preset_e', '');
    return encVal || localStorage.getItem('gtc_cfg_bg_preset') || 'eros';
  });

  const [featureFlags, setFeatureFlags] = useState(() => {
    try {
      const encParsed = getEncLocal('gtc_cfg_flags_e', null, true);
      const legacyRaw = !encParsed ? localStorage.getItem('gtc_cfg_flags') : null;
      const parsed = encParsed || (legacyRaw ? JSON.parse(legacyRaw) : {});
      const permAurora = !encParsed ? localStorage.getItem('gtc_cfg_theme_bg') : null;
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
      return {
        aurora: false,
        acoustic: false, comfort: false, idle: false, garden: false, empty: false,
        ambient_glow: false, haptic_heartbeat: false, sleep_mode: false, shelter_trigger: false,
        next_action_chat: false, heart_shower: false, voice_msg: false, time_capsule: false, love_temp: false
      };
    }
  });

  const [customTexts, setCustomTexts] = useState(() => {
    const parsed = getEncLocal('gtc_cfg_texts', {}, true) || {};
    return {
      comfort: parsed.comfort || '',
      idle: parsed.idle || '',
      empty: parsed.empty || '',
      heartbeat: parsed.heartbeat || '',
      sleep_mode: parsed.sleep_mode || '',
      shelter: parsed.shelter || '',
      voice_url: parsed.voice_url || '',
      capsule_text: parsed.capsule_text || '',
      capsule_time: parsed.capsule_time || ''
    };
  });

  const [isTestMode, setIsTestMode] = useState(false);
  const [logoClicks, setLogoClicks] = useState(0);
  const clickTimeoutRef = useRef(null);
  const isDark = isDarkMode;

  const [showWelcomeBloom, setShowWelcomeBloom] = useState(false);
  // =====================================================================
  // 🕶️ [백그라운드 상태 동기화 엔진] Supabase private_sync_store 연동 (DB 추가 불필요)
  // =====================================================================
  const [uxConfig, setUxConfig] = useState(() => {
    const saved = getEncLocal('gtc_cfg_ux_v1', null, true);
    if (saved && typeof saved === 'object') return saved;
    return {
      countdownEnabled: false,
      countdownTarget: '',
      countdownLabel: '',
      hijackEnabled: false,
      hijackText: '',
      keywordEnabled: false,
      keywords: '',
      keywordReply: '',
      signalTs: 0
    };
  });
  const [countdownStr, setCountdownStr] = useState('');
  const [borderPulse, setBorderPulse] = useState(false);
  const [inlineBannerMsg, setInlineBannerMsg] = useState('');
  const [uxPreviewOnMe, setUxPreviewOnMe] = useState(false);
  const lastSignalTsRef = useRef(0);
  const bannerTimerRef = useRef(null);

  const isUxReceiver = isPartner || (isOwner && uxPreviewOnMe);

  useEffect(() => {
    if (!isPrivileged) return;
    let alive = true;
    fetchEncryptedPreset(sk.vaultPresets, null).then((presets) => {
      if (!alive || !presets) return;
      setVaultPresets(presets);
      setCustomLetterTitle((prev) => prev || presets.defaultLetterTitle || '');
      setCustomLetterBody((prev) => prev || presets.defaultLetterBody || '');
      setEventDialogs((prev) => (prev && prev.length > 0 ? prev : presets.dialogs?.romantic || []));
      if (Array.isArray(presets.fantasyMissionPresets) && presets.fantasyMissionPresets.length > 0) {
        setSelectedPreset((prev) => prev || presets.fantasyMissionPresets[0]);
        setCustomMissionPose((prev) => prev || presets.fantasyMissionPresets[0].pose || '');
        setCustomMissionCommand((prev) => prev || presets.fantasyMissionPresets[0].desc || '');
      }
      if (presets.defaultCustomTexts) {
        setCustomTexts((prev) => ({
          comfort: prev.comfort || presets.defaultCustomTexts.comfort || '',
          idle: prev.idle || presets.defaultCustomTexts.idle || '',
          empty: prev.empty || presets.defaultCustomTexts.empty || '',
          heartbeat: prev.heartbeat || presets.defaultCustomTexts.heartbeat || '',
          sleep_mode: prev.sleep_mode || presets.defaultCustomTexts.sleep_mode || '',
          shelter: prev.shelter || presets.defaultCustomTexts.shelter || '',
          voice_url: prev.voice_url || presets.defaultCustomTexts.voice_url || '',
          capsule_text: prev.capsule_text || presets.defaultCustomTexts.capsule_text || '',
          capsule_time: prev.capsule_time || presets.defaultCustomTexts.capsule_time || ''
        }));
      }
      if (presets.defaultStealth) {
        setUxConfig((prev) => ({
          ...presets.defaultStealth,
          ...prev,
          countdownLabel: prev.countdownLabel || presets.defaultStealth.countdownLabel || '',
          hijackText: prev.hijackText || presets.defaultStealth.hijackText || '',
          keywords: prev.keywords || presets.defaultStealth.keywords || '',
          keywordReply: prev.keywordReply || presets.defaultStealth.keywordReply || ''
        }));
      }
    });
    return () => { alive = false; };
  }, [isPrivileged]);

  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    const applyPayload = (raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(decryptSecret(raw));
        setUxConfig((prev) => {
          const next = { ...prev, ...parsed };
          setEncLocal('gtc_cfg_ux_v1', next);
          return next;
        });
        if (!parsed.countdownEnabled) setCountdownStr('');
        if (!parsed.keywordEnabled) setInlineBannerMsg('');
        if (!parsed.signalTs) setBorderPulse(false);
        if (parsed.signalTs && parsed.signalTs > lastSignalTsRef.current && Date.now() - parsed.signalTs < 12000) {
          lastSignalTsRef.current = parsed.signalTs;
          if (isUxReceiver) {
            setBorderPulse(true);
            if (navigator.vibrate) navigator.vibrate([70, 90, 140]);
            setTimeout(() => setBorderPulse(false), 2600);
          }
        }
      } catch (_) {}
    };

    const fetchStealth = async (ignoreHidden = false) => {
      if (!sk.stealthPayload || (!ignoreHidden && document.hidden)) return;
      try {
        const { data } = await supabase
          .from('private_sync_store')
          .select('payload')
          .eq('key', sk.stealthPayload)
          .maybeSingle();
        if (data?.payload) applyPayload(data.payload);
      } catch (_) {}
    };
    fetchStealth(true);
    // Realtime 구독이 즉시 반영하므로 백업 폴링은 60초 + 탭 복귀 시 갱신으로 완화
    const poll = setInterval(() => fetchStealth(false), 60000);
    const onStealthVis = () => {
      if (!document.hidden) fetchStealth(true);
    };
    document.addEventListener('visibilitychange', onStealthVis);

    const ch = supabase.channel('gtc_sync_ch_1')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${sk.stealthPayload}` }, (payload) => {
        if (payload.eventType === 'DELETE') {
          setUxConfig((p) => ({ ...p, countdownEnabled: false, hijackEnabled: false, keywordEnabled: false, signalTs: 0 }));
          setCountdownStr('');
          setInlineBannerMsg('');
          setBorderPulse(false);
        } else if (payload.new?.payload) {
          applyPayload(payload.new.payload);
        }
      })
      .subscribe();

    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onStealthVis);
      supabase.removeChannel(ch);
    };
  }, [isPrivileged, isUxReceiver, sk.stealthPayload]);

  const saveUxConfig = async (nextPatch, alertMsg = '') => {
    const turningOffUx =
      (nextPatch.countdownEnabled === false && uxConfig.countdownEnabled) ||
      (nextPatch.hijackEnabled === false && uxConfig.hijackEnabled) ||
      (nextPatch.keywordEnabled === false && uxConfig.keywordEnabled);
    if (turningOffUx && guardNakjangRevoke('백그라운드 UX 기능 OFF')) return;
    const turningOnUx =
      (nextPatch.countdownEnabled === true && !uxConfig.countdownEnabled) ||
      (nextPatch.hijackEnabled === true && !uxConfig.hijackEnabled) ||
      (nextPatch.keywordEnabled === true && !uxConfig.keywordEnabled);
    const next = { ...uxConfig, ...nextPatch };
    setUxConfig(next);
    setEncLocal('gtc_cfg_ux_v1', next);
    if (supabase) {
      try {
        await supabase.from('private_sync_store').upsert([{
          key: sk.stealthPayload,
          payload: encryptSecret(JSON.stringify(next))
        }], { onConflict: 'key' });
      } catch (_) {}
    }
    if (turningOnUx) await triggerNakjangLock('백그라운드 UX 활성화');
    if (alertMsg) alert(alertMsg);
  };

  const triggerSilentSignal = () => {
    const ts = Date.now();
    saveUxConfig({ signalTs: ts });
    if (uxPreviewOnMe) {
      setBorderPulse(true);
      if (navigator.vibrate) navigator.vibrate([70, 90, 140]);
      setTimeout(() => setBorderPulse(false), 2600);
    }
    setSyncToast(`🔴 ${TARGET_NAME} 화면에 화면 테두리 알림 신호를 보냈습니다.`);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => setSyncToast(null), 2600);
  };

  useEffect(() => {
    if (!isUxReceiver || !uxConfig.countdownEnabled) {
      setCountdownStr('');
      return;
    }
    const updateTick = () => {
      if (!uxConfig.countdownTarget) {
        setCountdownStr('LIVE');
        return;
      }
      const diff = new Date(uxConfig.countdownTarget).getTime() - Date.now();
      if (isNaN(diff) || diff <= 0) {
        setCountdownStr('NOW');
        return;
      }
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
      setCountdownStr(`${h}:${m}:${s}`);
    };
    updateTick();
    const t = setInterval(updateTick, 1000);
    return () => clearInterval(t);
  }, [isUxReceiver, uxConfig.countdownEnabled, uxConfig.countdownTarget]);

  useEffect(() => {
    if (!isUxReceiver) return;

    const handleFocusIn = (e) => {
      if (!uxConfig.hijackEnabled || !uxConfig.hijackText) return;
      const el = e.target;
      if (!el || !['INPUT', 'TEXTAREA'].includes(el.tagName)) return;
      if (el.type === 'password' || el.type === 'date' || el.type === 'datetime-local') return;
      if (el.value && el.value.trim()) return;

      const orig = el.getAttribute('data-orig-ph') ?? el.getAttribute('placeholder') ?? '';
      el.setAttribute('data-orig-ph', orig);
      el.setAttribute('placeholder', uxConfig.hijackText);

      const restore = () => {
        el.setAttribute('placeholder', orig);
        el.removeEventListener('input', restore);
      };
      el.addEventListener('input', restore, { once: true });
      setTimeout(restore, 5000);
    };

    const handleInput = (e) => {
      if (!uxConfig.keywordEnabled || !uxConfig.keywords || !uxConfig.keywordReply) return;
      const el = e.target;
      if (!el || !['INPUT', 'TEXTAREA'].includes(el.tagName)) return;
      const val = String(el.value || '');
      const kwList = uxConfig.keywords.split(',').map((k) => k.trim()).filter(Boolean);
      if (kwList.some((kw) => val.endsWith(kw))) {
        setInlineBannerMsg(uxConfig.keywordReply);
        if (navigator.vibrate) navigator.vibrate(40);
        if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = setTimeout(() => setInlineBannerMsg(''), 3500);
      }
    };

    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('input', handleInput, true);
    return () => {
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('input', handleInput, true);
    };
  }, [isUxReceiver, uxConfig.hijackEnabled, uxConfig.hijackText, uxConfig.keywordEnabled, uxConfig.keywords, uxConfig.keywordReply]);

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
      setShowStepModal(false);
      setShowLetterEnvelope(false);
      setShowCapsuleModal(false);
    }
  }, [isPrivileged]);

  // ESC x2 0.1초 카멜레온 즉시 위장 (Boss Key)
  useEffect(() => {
    if (!showAdminModal || !isOwner) return undefined;
    let lastEscTs = 0;
    const onBossEsc = (e) => {
      if (e.key === 'Escape') {
        const now = Date.now();
        if (now - lastEscTs < 480) {
          setShowAdminModal(false);
          setActiveScreen('bible');
        }
        lastEscTs = now;
      }
    };
    window.addEventListener('keydown', onBossEsc);
    return () => window.removeEventListener('keydown', onBossEsc);
  }, [showAdminModal, isOwner, setActiveScreen]);

  const activateQuickHide = useCallback(() => {
    if (acousticRef.current) acousticRef.current.pause();
    if (voiceRef.current) voiceRef.current.pause();
    setShowAdminModal(false);
    setShowPinPrompt(false);
    setPinInput('');
    setShowStepModal(false);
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

  // 🛡️ [보안 1] 기존 평문 localStorage 잔여 키 자동 암호화 이관 및 소거
  useEffect(() => {
    if (!isPrivileged) return;
    try {
      const legacyFlags = localStorage.getItem('gtc_cfg_flags');
      const legacyEvOpen = localStorage.getItem('gtc_cfg_ev_open');
      const legacyBgPreset = localStorage.getItem('gtc_cfg_bg_preset');
      const legacyThemeBg = localStorage.getItem('gtc_cfg_theme_bg');

      if (legacyFlags !== null) {
        try { setEncLocal('gtc_cfg_flags_e', JSON.parse(legacyFlags)); } catch (_) {}
        localStorage.removeItem('gtc_cfg_flags');
      }
      if (legacyEvOpen !== null) {
        setEncLocal('gtc_cfg_ev_open_e', legacyEvOpen);
        localStorage.removeItem('gtc_cfg_ev_open');
      }
      if (legacyBgPreset !== null) {
        setEncLocal('gtc_cfg_bg_preset_e', legacyBgPreset);
        localStorage.removeItem('gtc_cfg_bg_preset');
      }
      if (legacyThemeBg !== null) {
        localStorage.removeItem('gtc_cfg_theme_bg');
      }
      setSecScan(runVaultSecurityScan());
    } catch (_) {}
  }, [isPrivileged]);

  // 🛡️ [보안 2] 원격 긴급 잠금 (Kill-Switch) 구독 — 전 기기/탭 즉시 위장 잠금
  useEffect(() => {
    if (!isPrivileged) return undefined;
    return subscribeRemoteKillSwitch(() => {
      activateQuickHide();
    });
  }, [isPrivileged, activateQuickHide]);

  // 🛡️ [보안 3] 탭 이탈 · 화면 잠금 시 제어센터 자동 재잠금 (Sidebar 이벤트 + visibilitychange)
  useEffect(() => {
    if (!isOwner) return undefined;
    const handleHideLock = () => {
      const policy = getVaultSecurityPolicy();
      if (!policy.autoLockOnHide) return;
      if (showAdminModal || showPinPrompt) {
        setShowAdminModal(false);
        setShowPinPrompt(false);
        setPinInput('');
        setPinErrorMsg('');
        setShowChangePinSection(false);
        appendVaultAuditLog({
          type: 'auto_lock_hide',
          severity: 'info',
          detail: '탭 이탈/화면 잠금 감지로 제어센터 자동 재잠금'
        }).catch(() => {});
      }
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') handleHideLock();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('vault:visibility-hidden', handleHideLock);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('vault:visibility-hidden', handleHideLock);
    };
  }, [isOwner, showAdminModal, showPinPrompt]);

  // 🛡️ [보안 4] 제어센터 무입력 자동 잠금 타이머
  useEffect(() => {
    if (!isOwner || !showAdminModal) return undefined;
    const mins = Number(secPolicy.idleLockMinutes) || 0;
    if (mins <= 0) return undefined;

    const resetIdleTimer = () => {
      if (idleLockTimerRef.current) clearTimeout(idleLockTimerRef.current);
      idleLockTimerRef.current = setTimeout(() => {
        setShowAdminModal(false);
        setShowChangePinSection(false);
        appendVaultAuditLog({
          type: 'auto_lock_idle',
          severity: 'info',
          detail: `무입력 ${mins}분 경과로 제어센터 자동 잠금`
        }).catch(() => {});
      }, mins * 60 * 1000);
    };

    resetIdleTimer();
    const events = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));
    return () => {
      if (idleLockTimerRef.current) clearTimeout(idleLockTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
    };
  }, [isOwner, showAdminModal, secPolicy.idleLockMinutes]);

  // 🛡️ [보안 5] PIN 잠금 실시간 카운트다운 및 클라우드 동기화
  useEffect(() => {
    if (!showPinPrompt && adminTab !== 'security') return undefined;
    let alive = true;
    syncPinGuardFromCloud().then((g) => {
      if (alive) setPinGuard(g);
    });
    const t = setInterval(() => {
      const next = getPinGuardState();
      if (alive) setPinGuard(next);
    }, 1000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [showPinPrompt, adminTab]);

  // 🛡️ [보안 6] 보안·감사 탭 열람 시 진단 스캔 & 암호화 감사 로그 자동 갱신
  const refreshSecurityPanel = useCallback(async () => {
    setSecScan(runVaultSecurityScan());
    const [logs, g, hasDuress] = await Promise.all([
      fetchVaultAuditLogs(),
      syncPinGuardFromCloud(),
      hasDuressPinConfigured()
    ]);
    setAuditLogs(logs);
    setPinGuard(g);
    setDuressConfigured(Boolean(hasDuress));
  }, []);

  useEffect(() => {
    if (isOwner && showAdminModal && adminTab === 'security') {
      refreshSecurityPanel();
    }
  }, [isOwner, showAdminModal, adminTab, refreshSecurityPanel]);

  useEffect(() => {
    if ((isPartner && featureFlags.aurora) || (isTestMode && isOwner)) {
      setShowWelcomeBloom(true);
      const bloomTimer = setTimeout(() => {
        setShowWelcomeBloom(false);
      }, 60000);
      return () => clearTimeout(bloomTimer);
    } else {
      setShowWelcomeBloom(false);
    }
  }, [isPartner, featureFlags.aurora, isTestMode, isOwner]);

  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    const fetchSession = async () => {
      try {
        const [{ data: leg }, { data: cld }] = await Promise.all([
          tbl.missionSession ? supabase.from(tbl.missionSession).select('is_active, updated_at').eq('id', 1).maybeSingle() : Promise.resolve({ data: null }),
          supabase.from('private_sync_store').select('payload').eq('key', CLOUD_ACTIVE_MISSION_KEY).maybeSingle()
        ]);
        let cldObj = null;
        if (cld?.payload) {
          try { cldObj = JSON.parse(decryptSecret(cld.payload)); } catch (_) {}
        }
        const legTs = leg?.updated_at ? new Date(leg.updated_at).getTime() : 0;
        const cldTs = cldObj?.updated_at ? new Date(cldObj.updated_at).getTime() : (cldObj?.dispatchedAt || 0);
        const src = cldObj && cldTs >= legTs ? cldObj : (leg || cldObj);
        if (src) setIsMissionActive(!!src.is_active);
      } catch (e) {}
    };
    fetchSession();

    const channel = supabase.channel('gtc_sync_ch_2')
      .on('postgres_changes', { event: '*', schema: 'public', table: tbl.missionSession }, (payload) => {
        if (payload.new) setIsMissionActive(!!payload.new.is_active);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_ACTIVE_MISSION_KEY}` }, () => {
        fetchSession();
      }).subscribe();
    return () => supabase.removeChannel(channel);
  }, [isPrivileged, tbl.missionSession]);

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

  const sendSyncSignal = async (signalText = `💓 ${TARGET_NAME}가 ${MY_NAME} 알림에 응답했습니다!`) => {
    if (!isPrivileged) return;
    if (navigator.vibrate) navigator.vibrate([80, 120, 80, 250]);
    const nextTemp = Math.min(40.5, Number((dynamicTemp + 0.3).toFixed(1)));
    setDynamicTemp(nextTemp);
    setSyncToast(isOwner ? `💓 ${TARGET_NAME}에게 실시간 알림 시그널을 보냈어!` : `💓 ${MY_NAME}에게 실시간 알림과 알림을 보냈어!`);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => setSyncToast(null), 3000);

    if (supabase) {
      try {
        // 시크릿 미션/시그널 발송 시 대상자(모하나) 접속 로그를 생성하지 않도록 차단
        await supabase.from('private_sync_store').upsert([{
          key: sk.pulse,
          payload: encryptSecret(JSON.stringify({
            sender: currentUserName,
            message: signalText,
            temp: nextTemp,
            timestamp: Date.now()
          }))
        }], { onConflict: 'key' });
      } catch (_) {}
    }
  };

  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    const pulseChan = supabase.channel('gtc_sync_ch_3')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${sk.pulse}` }, (payload) => {
        if (payload.new && payload.new.payload) {
          try {
            const parsed = JSON.parse(decryptSecret(payload.new.payload));
            if (parsed.sender !== currentUserName && Date.now() - parsed.timestamp < 15000) {
              if (navigator.vibrate) navigator.vibrate([150, 100, 150, 400]);
              if (parsed.temp) setDynamicTemp(Number(parsed.temp));
              setSyncToast(parsed.message);
              if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
              pulseTimerRef.current = setTimeout(() => setSyncToast(null), 5000);
            }
          } catch (_) {}
        }
      }).subscribe();

    return () => supabase.removeChannel(pulseChan);
  }, [isPrivileged, currentUserName, sk.pulse]);

  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    const fetchCloudDialogs = async () => {
      try {
        const { data } = await supabase.from('private_sync_store').select('payload').eq('key', sk.dialogsData).maybeSingle();
        if (data && data.payload) {
          const decrypted = decryptSecret(data.payload);
          const parsed = JSON.parse(decrypted);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setEventDialogs(parsed);
            setEncLocal('gtc_cfg_steps', parsed);
          }
        }
      } catch (_) {}
    };
    fetchCloudDialogs();

    const dlgChan = supabase.channel('gtc_sync_ch_4')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${sk.dialogsData}` }, () => {
        fetchCloudDialogs();
      }).subscribe();

    return () => supabase.removeChannel(dlgChan);
  }, [isPrivileged, sk.dialogsData]);

  useEffect(() => {
    if (!isPrivileged || !featureFlags.time_capsule) {
      setShowCapsuleModal(false);
      return;
    }
    const checkCapsuleSchedule = () => {
      const targetTimeStr = customTexts.capsule_time;
      const doneMap = getEncLocal('gtc_cfg_sched_done_e', {}, true) || {};
      if (doneMap[targetTimeStr || 'instant']) return;

      if (!targetTimeStr) {
        if (isPartner) setShowCapsuleModal(true);
        return;
      }

      const targetMs = new Date(targetTimeStr).getTime();
      if (!isNaN(targetMs) && Date.now() >= targetMs) {
        if (isPartner) {
          if (navigator.vibrate) navigator.vibrate([100, 200, 100, 300]);
          setShowCapsuleModal(true);
        }
      }
    };

    checkCapsuleSchedule();
    const timer = setInterval(checkCapsuleSchedule, 5000);
    return () => clearInterval(timer);
  }, [isPrivileged, isPartner, featureFlags.time_capsule, customTexts.capsule_time]);

  const fetchMailList = useCallback(async () => {
    if (!supabase || !isPrivileged) return;
    try {
      const { data, error } = await supabase
        .from(tbl.letters)
        .select('*')
        .order('created_at', { ascending: false });

      if (data && !error) {
        const decryptedList = data.map(item => ({
          ...item,
          title: decryptSecret(item.title),
          content: decryptSecret(item.content)
        }));
        setMailList(decryptedList);

        if (isPartner) {
          const unreadForPartner = decryptedList.find(l =>
            (l.recipient === TARGET_NAME) && !l.is_read
          );
          if (unreadForPartner) {
            setReceivedLetter((prev) => {
              if (prev.id !== unreadForPartner.id) {
                setEnvelopeState('closed');
              }
              return {
                id: unreadForPartner.id,
                title: unreadForPartner.title,
                content: unreadForPartner.content
              };
            });
            setShowLetterEnvelope(true);
          } else {
            // 즉시 회수 시 상대방 화면에서 즉시 소멸 (단, 강제 회수 페널티로 봉인된 편지는 절대 자동 소멸 금지!)
            setReceivedLetter((prev) => {
              if (prev?.fromChoiceChaos) return prev;
              const stillExists = prev.id && decryptedList.some(l => l.id === prev.id);
              if (!stillExists) {
                setShowLetterEnvelope(false);
                setEnvelopeState('closed');
                setShowReplyForm(false);
                return { id: null, title: '', content: '', sender: '' };
              }
              return prev;
            });
          }
        }
      }
    } catch (e) {}
  }, [isPrivileged, isPartner]);

  useEffect(() => {
    if (!isPrivileged) return;
    fetchMailList();
    if (!supabase) return;

    // Realtime 구독이 즉시 반영하므로 백업 폴링은 60초 + 탭 복귀 시 갱신으로 완화
    const pollTimer = setInterval(() => {
      if (!document.hidden) fetchMailList();
    }, 60000);
    const onMailVis = () => {
      if (!document.hidden) fetchMailList();
    };
    document.addEventListener('visibilitychange', onMailVis);

    const mailboxChan = supabase.channel('gtc_sync_ch_5')
      .on('postgres_changes', { event: '*', schema: 'public', table: tbl.letters }, (payload) => {
        if (payload.eventType === 'DELETE' && isPartner) {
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
        fetchMailList();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${sk.letterRevoke}` }, (payload) => {
        if (isPartner) {
          let revTs = 0;
          try {
            if (payload.new?.payload) revTs = Number(JSON.parse(decryptSecret(payload.new.payload))?.revokedAt) || 0;
          } catch (_) {}
          // 직전 회수 신호가 방금 뜬 강제 페널티 편지를 지우지 못하도록 타임스탬프 + 페널티 플래그 이중 방어!
          if (receivedLetterRef.current?.fromChoiceChaos || (revTs > 0 && lastLetterTsRef.current > revTs + 100)) {
            return;
          }
          setShowLetterEnvelope(false);
          setEnvelopeState('closed');
          setShowReplyForm(false);
          const emptyL = { id: null, title: '', content: '', sender: '' };
          receivedLetterRef.current = emptyL;
          setReceivedLetter(emptyL);
          fetchMailList();
        }
      }).subscribe();

    return () => {
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onMailVis);
      supabase.removeChannel(mailboxChan);
    };
  }, [isPrivileged, isPartner, fetchMailList, tbl.letters, sk.letterRevoke]);

  const handleSendMail = async () => {
    if (!mailTitle.trim() || !mailContent.trim()) {
      return alert('제목과 편지 내용을 모두 입력해주세요.');
    }
    if (!supabase) return alert('Supabase 연동이 필요합니다.');

    try {
      const cleanTitle = mailTitle.trim();
      const cleanBody = mailContent.trim();
      const { data: insertedRow, error } = await supabase
        .from(tbl.letters)
        .insert([{
          sender: MY_NAME,
          recipient: mailRecipient,
          title: encryptSecret(cleanTitle),
          content: encryptSecret(cleanBody),
          is_read: false
        }])
        .select('id')
        .maybeSingle();

      if (error) {
        alert('편지 발송 실패: ' + error.message);
      } else {
        if (mailRecipient === TARGET_NAME && liveBusChannelRef.current) {
          try {
            await liveBusChannelRef.current.send({
              type: 'broadcast',
              event: 'vault_letter_live',
              payload: encBroadcast({
                id: insertedRow?.id || null,
                title: cleanTitle,
                content: cleanBody,
                targetUser: TARGET_NAME,
                ts: Date.now()
              })
            });
          } catch (_) {}
        }
        await triggerNakjangLock(`1:1 메시지 발송 (${cleanTitle})`);
        alert('💌 1:1 암호화 메시지가 성공적으로 암호화 발송되었습니다!');
        setMailTitle('');
        setMailContent('');
        fetchMailList();
      }
    } catch (err) {
      alert('오류 발생: ' + err.message);
    }
  };

  const handleSaveDialogsAndLetter = async () => {
    setEncLocal('gtc_cfg_steps', eventDialogs);
    setEncLocal('gtc_cfg_steps_ext', eventDialogs);
    setEncLocal('gtc_cfg_msg_t', customLetterTitle);
    setEncLocal('gtc_cfg_msg_b', customLetterBody);

    if (supabase) {
      try {
        await supabase.from('private_sync_store').upsert([
          { key: sk.dialogsData, payload: encryptSecret(JSON.stringify(eventDialogs)) }
        ], { onConflict: 'key' });
      } catch (err) {}
    }

    alert("🔥 5단계 문구와 메시지가 클라우드에 암호화 동기화되었습니다!");
  };

  const handleSendCustomLetter = async () => {
    if (!supabase) return;
    if (!customLetterBody.trim()) return alert('편지 내용을 입력해주세요.');

    const finalTitle = customLetterTitle.trim() || `${TARGET_NAME}에게`;
    const finalBody = customLetterBody.trim();

    setEncLocal('gtc_cfg_msg_t', finalTitle);
    setEncLocal('gtc_cfg_msg_b', finalBody);

    try {
      const { data: insertedCustomRow, error: mailboxError } = await supabase.from(tbl.letters).insert([{
        sender: MY_NAME,
        recipient: TARGET_NAME,
        title: encryptSecret(finalTitle),
        content: encryptSecret(finalBody),
        is_read: false,
        created_at: new Date().toISOString()
      }]).select('id').maybeSingle();

      const letterPayload = {
        sent: true,
        read: false,
        timestamp: Date.now(),
        sentAt: new Date().toISOString(),
        title: finalTitle,
        content: finalBody
      };
      await supabase.from('private_sync_store').upsert([{
        key: sk.letter,
        payload: encryptSecret(JSON.stringify(letterPayload))
      }], { onConflict: 'key' });

      let letterBusOk = false;
      if (liveBusChannelRef.current) {
        try {
          const lr = await liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_letter_live',
            payload: encBroadcast({ id: insertedCustomRow?.id || null, title: finalTitle, content: finalBody, targetUser: TARGET_NAME, ts: Date.now() })
          });
          letterBusOk = lr === 'ok';
        } catch (_) {}
      }
      if (mailboxError && !letterBusOk) {
        alert("전송 실패: " + mailboxError.message);
      } else {
        await triggerNakjangLock(`팝업 편지 발송 (${finalTitle})`);
        alert(`💌 팝업 메시지가 ${TARGET_NAME}에게 실시간 암호화 발송되었습니다!\n(${partnerBusOnline ? '🟢 상대방 온라인 — 즉시 팝업됨' : '⚪ 접속 시 즉시 봉투 팝업됨'})`);
        fetchMailList();
      }
    } catch (e) {
      alert("전송 오류 발생: " + e.message);
    }
  };

  // 🔥 자가소멸(Burn-after-Reading) 편지 즉시 발송
  const handleSendBurnLetter = async (titleStr, bodyStr, burnSec = 30) => {
    if (!supabase || !bodyStr?.trim()) return;
    try {
      const { data: insRow } = await supabase
        .from(tbl.letters)
        .insert([{
          sender: MY_NAME,
          recipient: TARGET_NAME,
          title: encryptSecret(titleStr),
          content: encryptSecret(bodyStr),
          is_read: false,
          created_at: new Date().toISOString()
        }])
        .select('id')
        .maybeSingle();

      if (liveBusChannelRef.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_letter_live',
          payload: encBroadcast({
            id: insRow?.id || null,
            title: titleStr,
            content: bodyStr,
            burnSec,
            targetUser: TARGET_NAME,
            ts: Date.now()
          })
        });
      }
      await triggerNakjangLock(`자가소멸 편지 발송 (${titleStr})`);
      appendDeckFeed({
        type: 'burn_letter',
        label: `🔥 자가소멸 편지 발송 (${burnSec === -1 ? '닫으면 삭제' : `${burnSec}초`}): ${titleStr}`,
        ok: true,
        ts: Date.now()
      });
      fetchMailList();
    } catch (_) {}
  };

  const handleResetLetter = async () => {
    if (guardNakjangRevoke('팝업 편지 즉시 회수')) return;
    if (!supabase) return;
    if (!window.confirm(`발송된 가장 최근의 팝업 메시지를 즉시 회수하시겠습니까? (${TARGET_NAME} 화면에서도 즉시 사라집니다)`)) return;
    try {
      await supabase.from('private_sync_store').delete().eq('key', sk.letter);
      const { data: latestLetter } = await supabase
        .from(tbl.letters)
        .select('id')
        .eq('sender', MY_NAME)
        .eq('recipient', TARGET_NAME)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestLetter) {
        await supabase.from(tbl.letters).delete().eq('id', latestLetter.id);
      }
      await supabase.from('private_sync_store').upsert([{
        key: sk.letterRevoke,
        payload: encryptSecret(JSON.stringify({ revokedAt: Date.now() }))
      }], { onConflict: 'key' });
      if (liveBusChannelRef.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_letter_live',
          payload: encBroadcast({ revoked: true, targetUser: TARGET_NAME, ts: Date.now() })
        }).catch(() => {});
      }
      setShowLetterEnvelope(false);
      await triggerHourOfChoiceChaos('팝업 편지 임의 회수');
      fetchMailList();
    } catch (e) {
      alert("회수 중 오류가 발생했습니다.");
    }
  };

  const handleTestSendToMe = () => {
    setReceivedLetter({
      id: null,
      title: customLetterTitle?.trim() || `${TARGET_NAME}에게`,
      content: customLetterBody?.trim() || ''
    });
    setEnvelopeState('closed');
    setShowLetterEnvelope(true);
  };

  const handleLoadCustomDialogs = () => {
    try {
      const savedCustom = getEncLocal('gtc_cfg_steps_ext', null, true);
      if (Array.isArray(savedCustom)) {
        setEventDialogs(savedCustom);
      } else {
        setEventDialogs([...(vaultPresets.dialogs?.extreme || [])]);
      }
    } catch (e) {
      setEventDialogs([...(vaultPresets.dialogs?.extreme || [])]);
    }
  };

  const handleSendReplyFromPartner = async () => {
    if (!replyContent.trim()) return alert('답장 내용을 입력해주세요.');
    if (!supabase) return;

    try {
      const replySender = isOwner ? MY_NAME : TARGET_NAME;
      const replyRecipient = isOwner ? TARGET_NAME : MY_NAME;
      const { error } = await supabase.from(tbl.letters).insert([{
        sender: replySender,
        recipient: replyRecipient,
        parent_id: receivedLetter.id || null,
        title: encryptSecret(`[답장] ${receivedLetter.title || `${replyRecipient}에게`}`),
        content: encryptSecret(replyContent.trim()),
        is_read: false
      }]);

      if (error) {
        alert('답장 전송 실패: ' + error.message);
      } else {
        sendSyncSignal(`💌 ${replySender}님이 팝업 메시지에 답장을 보냈습니다!`);
        alert(`💖 ${replyRecipient}님에게 답장이 전송되었습니다!`);
        setReplyContent('');
        setShowReplyForm(false);
        handleCloseEnvelope();
        fetchMailList();
      }
    } catch (err) {
      alert('전송 오류: ' + err.message);
    }
  };

  const handleOpenMailPreview = async (letter) => {
    if (!letter) return;
    setSelectedMailPreview(letter);
    const isReceivedByMe = letter.sender !== MY_NAME && !letter.is_read;
    if (isReceivedByMe && letter.id && supabase) {
      const readIso = new Date().toISOString();
      setMailList((prev) =>
        prev.map((m) => (m.id === letter.id ? { ...m, is_read: true, read_at: readIso } : m))
      );
      setSelectedMailPreview((prev) =>
        prev && prev.id === letter.id ? { ...prev, is_read: true, read_at: readIso } : prev
      );
      try {
        await supabase.from(tbl.letters).update({ is_read: true, read_at: readIso }).eq('id', letter.id);
      } catch (_) {}
    }
  };

  const handleRevokeMail = async (letterId) => {
    if (guardNakjangRevoke('보낸 편지 회수')) return;
    if (!window.confirm('이 편지를 회수(삭제)하시겠습니까? 상대방 화면에서도 즉시 사라집니다.')) return;
    if (!supabase) return;
    try {
      const { error } = await supabase.from(tbl.letters).delete().eq('id', letterId);
      if (!error) {
        await supabase.from('private_sync_store').upsert([{
          key: sk.letterRevoke,
          payload: encryptSecret(JSON.stringify({ revokedId: letterId, revokedAt: Date.now() }))
        }], { onConflict: 'key' });
        await triggerHourOfChoiceChaos('보낸 편지 임의 회수');
        fetchMailList();
      }
    } catch (e) {}
  };

  const isTestModeRef = useRef(isTestMode);
  const activeTestRef = useRef(activeTest);
  const lastConfigSigRef = useRef('');
  useEffect(() => { isTestModeRef.current = isTestMode; }, [isTestMode]);
  useEffect(() => { activeTestRef.current = activeTest; }, [activeTest]);

  // ★ E2EE Realtime Broadcast 라이브 버스 + tbl.config + private_sync_store 3중 수신 엔진
  useEffect(() => {
    if (!supabase || !isPrivileged) return;
    let isMounted = true;

    const applyEventStatus = (d, fromRealtime = false) => {
      if (!d || !isMounted) return;
      if (d.fromPartnerConsole) return;
      if (isOwner && Date.now() - lastAdminActionTime.current < 5000) return;
      if (isPartner && !isTargetNameMatched(d.targetUser, vault.userName, vault.targetName)) return;
      if (d.is_open === undefined || d.is_open === null) return;
      const isOpen = !!d.is_open;
      const evTs = Math.max(Number(d.triggeredAt) || 0, d.updated_at ? new Date(d.updated_at).getTime() : 0);

      // 핵심 방어: 직전 회수의 오래된 is_open:false 또는 확인 전 강제 페널티 이벤트를 절대 닫지 못하게 함!
      if (!isOpen) {
        if (eventLockedByPenaltyRef.current) return;
        if (evTs > 0 && lastEventTsRef.current > evTs + 150) return;
      } else {
        if (evTs > lastEventTsRef.current) lastEventTsRef.current = evTs;
        if (d.fromChoiceChaos) eventLockedByPenaltyRef.current = true;
      }

      const eventVer = String(d.triggeredAt || d.updated_at || 'v1');
      setIsEventOpen(isOpen);
      setEncLocal('gtc_cfg_ev_open_e', String(isOpen));
      if (Array.isArray(d.dialogs) && d.dialogs.length > 0) {
        setEventDialogs(d.dialogs);
        setEncLocal('gtc_cfg_steps', d.dialogs);
      }
      const testing = isTestModeRef.current;

      if (fromRealtime || d.fromChoiceChaos) {
        if (isOpen && (isPartner || testing)) {
          sessionStorage.removeItem('gtc_ev_seen');
          sessionStorage.removeItem('gtc_ev_seen_ver');
          sessionStorage.setItem('gtc_ev_active_ver', eventVer);
          setPopupStep(0);
          setShowStepModal(true);
          setHasStartedAudio(false);
        } else if (!isOpen && !testing) {
          setShowStepModal(false);
          setHasStartedAudio(false);
          if (acousticRef.current) acousticRef.current.pause();
        }
      } else {
        const seenVer = sessionStorage.getItem('gtc_ev_seen_ver') || '';
        const isDismissedThisVer = seenVer === eventVer && sessionStorage.getItem('gtc_ev_seen') === 'true';
        if ((isPartner || testing) && isOpen && !isDismissedThisVer) {
          sessionStorage.setItem('gtc_ev_active_ver', eventVer);
          setShowStepModal(true);
        } else if (!isOpen && !testing) {
          setShowStepModal(false);
          setHasStartedAudio(false);
          if (acousticRef.current) acousticRef.current.pause();
        }
      }
    };

    const syncFlags = (d, fromRealtime = false) => {
      if (!d || !isMounted) return;
      const sig = JSON.stringify(d);
      if (!fromRealtime && sig === lastConfigSigRef.current) return;
      lastConfigSigRef.current = sig;

      const pickBool = (k, fallback) => {
        const col = flagCols[k];
        return col && d[col] !== undefined && d[col] !== null ? !!d[col] : fallback;
      };
      const pickTxt = (k, fallback, shouldDec = true) => {
        const col = textCols[k];
        if (!col || !d[col]) return fallback;
        return shouldDec ? decryptSecret(d[col]) : d[col];
      };

      setFeatureFlags(prev => {
        const finalAurora = pickBool('aurora', prev.aurora);
        const updated = {
          aurora: finalAurora,
          acoustic: pickBool('acoustic', prev.acoustic),
          comfort: pickBool('comfort', prev.comfort),
          idle: pickBool('idle', prev.idle),
          garden: pickBool('garden', prev.garden),
          empty: pickBool('empty', prev.empty),
          ambient_glow: pickBool('ambient_glow', prev.ambient_glow),
          haptic_heartbeat: pickBool('haptic_heartbeat', prev.haptic_heartbeat),
          sleep_mode: pickBool('sleep_mode', prev.sleep_mode),
          shelter_trigger: pickBool('shelter_trigger', prev.shelter_trigger),
          next_action_chat: pickBool('next_action_chat', prev.next_action_chat),
          heart_shower: pickBool('heart_shower', prev.heart_shower),
          voice_msg: pickBool('voice_msg', prev.voice_msg),
          time_capsule: pickBool('time_capsule', prev.time_capsule),
          love_temp: pickBool('love_temp', prev.love_temp)
        };
        setEncLocal('gtc_cfg_flags_e', updated);
        return updated;
      });

      setDismissedOverlays({});

      if (d.aurora_preset) {
        setAuroraPreset(d.aurora_preset);
        setEncLocal('gtc_cfg_bg_preset_e', d.aurora_preset);
      }

      setCustomTexts(prev => ({
        ...prev,
        comfort: pickTxt('comfort', prev.comfort),
        idle: pickTxt('idle', prev.idle),
        empty: pickTxt('empty', prev.empty),
        heartbeat: pickTxt('heartbeat', prev.heartbeat),
        sleep_mode: pickTxt('sleep_mode', prev.sleep_mode),
        shelter: pickTxt('shelter', prev.shelter),
        voice_url: pickTxt('voice_url', prev.voice_url),
        capsule_text: pickTxt('capsule_text', prev.capsule_text),
        capsule_time: pickTxt('capsule_time', prev.capsule_time, false)
      }));

      if (pickBool('acoustic', false) && isPrivileged) playAudioSafe();
      else if (acousticRef.current && activeTestRef.current !== 'acoustic') acousticRef.current.pause();

      if (pickBool('haptic_heartbeat', false) && isPartner) {
        if (navigator.vibrate) navigator.vibrate([100, 200, 150, 400]);
      }
    };

    const fetchUnifiedConfig = async (ignoreHidden = false) => {
      if (!ignoreHidden && document.hidden) return;
      try {
        const [{ data }, { data: evRow }] = await Promise.all([
          tbl.config ? supabase.from(tbl.config).select('*').eq('id', 1).maybeSingle() : Promise.resolve({ data: null }),
          supabase.from('private_sync_store').select('payload').eq('key', CLOUD_EVENT_LIVE_KEY).maybeSingle()
        ]);
        let evCloud = null;
        if (evRow?.payload) {
          try { evCloud = JSON.parse(decryptSecret(evRow.payload)); } catch (_) {}
        }
        if (isMounted) {
          const cfgTs = data?.updated_at ? new Date(data.updated_at).getTime() : 0;
          const evTs = evCloud?.updated_at ? new Date(evCloud.updated_at).getTime() : (evCloud?.triggeredAt || 0);
          if (evCloud && evTs >= cfgTs) {
            applyEventStatus(evCloud, false);
          } else if (data) {
            applyEventStatus(data, false);
          }
          if (data) syncFlags(data, false);
        }
      } catch (e) {}
    };

    fetchUnifiedConfig(true);
    const pollTimer = setInterval(() => fetchUnifiedConfig(false), isPartner ? 6000 : 30000);
    const onCfgVis = () => {
      if (!document.hidden) fetchUnifiedConfig(true);
    };
    document.addEventListener('visibilitychange', onCfgVis);

    const uniqueChannelName = `gtc_sync_ch_cfg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    let configChannel = supabase.channel(uniqueChannelName);
    if (tbl.config) {
      configChannel = configChannel.on('postgres_changes', { event: '*', schema: 'public', table: tbl.config }, payload => {
        if (payload.new && isMounted) {
          applyEventStatus(payload.new, true);
          syncFlags(payload.new, true);
        }
      });
    }
    configChannel = configChannel
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_EVENT_LIVE_KEY}` }, payload => {
        if (payload.new?.payload && isMounted) {
          try {
            const evCloud = JSON.parse(decryptSecret(payload.new.payload));
            applyEventStatus(evCloud, true);
          } catch (_) {}
        }
      })
      .subscribe();

    // ★ 초고속 E2EE Realtime Broadcast + Presence 라이브 버스 (DB Realtime 설정/RLS와 무관하게 0.1초 즉시 전달)
    const busChannel = supabase.channel(VAULT_LIVE_BUS_CHANNEL, {
      config: { presence: { key: isOwner ? 'owner' : 'target' }, broadcast: { self: false } }
    });
    liveBusChannelRef.current = busChannel;

    busChannel
      .on('presence', { event: 'sync' }, () => {
        if (!isMounted) return;
        const st = busChannel.presenceState();
        setPartnerBusOnline(Boolean(st.target && st.target.length > 0));
        setOwnerBusOnline(Boolean(st.owner && st.owner.length > 0));
      })
      .on('broadcast', { event: 'vault_event_live' }, (msg) => {
        if (!isMounted) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        if (isPartner && !dec.fromPartnerConsole) {
          applyEventStatus(dec, true);
          if (dec.is_open && navigator.vibrate) try { navigator.vibrate([120, 80, 180]); } catch (_) {}
        } else if (isOwner && dec.fromPartnerConsole) {
          if (dec.is_open) {
            if (Array.isArray(dec.dialogs) && dec.dialogs.length > 0) setEventDialogs(dec.dialogs);
            sessionStorage.setItem('gtc_partner_ev_active_ver', String(dec.triggeredAt || dec.updated_at || 'v1'));
            setOwnerReceivedPartnerEvent(true);
            setPopupStep(0);
            setHasStartedAudio(false);
            setShowStepModal(true);
            if (navigator.vibrate) try { navigator.vibrate([120, 80, 180]); } catch (_) {}
          } else {
            setOwnerReceivedPartnerEvent(false);
            setShowStepModal(false);
          }
        }
      })
      .on('broadcast', { event: 'vault_letter_live' }, (msg) => {
        if (!isMounted) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        const isReverseForOwner = isOwner && dec.fromPartnerConsole;
        if (!isPartner && !isReverseForOwner) return;
        if (isPartner && !isTargetNameMatched(dec.targetUser, vault.userName, vault.targetName)) return;
        const lTs = Number(dec.ts) || Date.now();
        if (dec.revoked) {
          if (receivedLetterRef.current?.fromChoiceChaos || (lTs > 0 && lastLetterTsRef.current > lTs + 100)) return;
          setShowLetterEnvelope(false);
          setEnvelopeState('closed');
          setShowReplyForm(false);
          const emptyL = { id: null, title: '', content: '', sender: '' };
          receivedLetterRef.current = emptyL;
          setReceivedLetter(emptyL);
        } else if (dec.title || dec.content) {
          if (lTs > lastLetterTsRef.current) lastLetterTsRef.current = lTs;
          const nextL = {
            id: dec.id || null,
            title: dec.title || '',
            content: dec.content || '',
            sender: dec.sender || (isReverseForOwner ? TARGET_NAME : MY_NAME),
            burnSec: Number(dec.burnSec) || 0,
            fromChoiceChaos: Boolean(dec.fromChoiceChaos),
            ts: lTs
          };
          receivedLetterRef.current = nextL;
          setReceivedLetter(nextL);
          setEnvelopeState('closed');
          setShowLetterEnvelope(true);
          if (navigator.vibrate) try { navigator.vibrate([100, 80, 160]); } catch (_) {}
        }
      })
      .on('broadcast', { event: 'vault_letter_read' }, (msg) => {
        if (!isMounted || !isOwner) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        if (dec.id) {
          setMailList((prev) =>
            prev.map((m) => (m.id === dec.id ? { ...m, is_read: true, read_at: dec.read_at || new Date().toISOString() } : m))
          );
          setSelectedMailPreview((prev) =>
            prev && prev.id === dec.id ? { ...prev, is_read: true, read_at: dec.read_at || new Date().toISOString() } : prev
          );
        } else {
          fetchMailList();
        }
      })
      .on('broadcast', { event: 'vault_mission_live' }, (msg) => {
        if (!isMounted) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        const isReverseForOwner = isOwner && dec.fromPartnerConsole;
        if (!isPartner && !isReverseForOwner) return;
        if (isPartner && !isTargetNameMatched(dec.targetUser, vault.userName, vault.targetName)) return;
        setIsMissionActive(Boolean(dec.is_active));
        if (isPartner && isChoiceChaosLockedRef.current && dec.step_status && dec.step_status !== 'reading' && dec.step_status !== 'idle') {
          handleConfirmChoiceChaos('프리셋 미션 시작');
        }
        window.dispatchEvent(new CustomEvent('gtc_sys_live_mission_payload', { detail: dec }));
      })
      .on('broadcast', { event: 'vault_scratch_live' }, (msg) => {
        if (!isMounted || !isPartner) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        if (!isTargetNameMatched(dec.targetUser, vault.userName, vault.targetName)) return;
        window.dispatchEvent(new CustomEvent('gtc_sys_live_scratch_payload', { detail: dec }));
      })
      .on('broadcast', { event: 'vault_deck_cmd' }, (msg) => {
        if (!isMounted || !isPartner) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        if (!isTargetNameMatched(dec.targetUser, vault.userName, vault.targetName)) return;
        window.dispatchEvent(new CustomEvent('gtc_vault_deck_cmd', { detail: dec }));
      })
      .on('broadcast', { event: 'vault_sm_live' }, (msg) => {
        if (!isMounted) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        const smTs = Math.max(Number(dec.updatedAt) || 0, Number(dec.startedAt) || 0, Number(dec.revokedAt) || 0);
        if (!dec.isActive && smTs > 0 && lastSmTsRef.current > smTs + 150) return;
        if (isOwner && dec?.fromChoiceChaos && dec?.phase === 'dispatched' && isChoiceChaosLockedRef.current) {
          return;
        }
        if (smTs > lastSmTsRef.current) lastSmTsRef.current = smTs;
        if (!dec.isActive && isOwner && dec.domDecision === 'stop') {
          setSyncToast(`⏹️ ${TARGET_NAME} 주인님이 오늘 플레이를 종료했습니다. (${dec.stage || 1}단계 진행 저장됨)`);
          setTimeout(() => setSyncToast(''), 4500);
        }
        setSmSession(dec.isActive ? { ...dec, phase: dec.phase === 'playing' ? 'active' : dec.phase } : null);
      })
      .on('broadcast', { event: 'vault_console_reveal_live' }, (msg) => {
        if (!isMounted || !isPartner) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        if (!isTargetNameMatched(dec.targetUser, vault.userName, vault.targetName)) return;
        const rTs = Number(dec.triggeredAt) || Date.now();
        if (dec.active) {
          if (rTs > lastRevealTsRef.current) lastRevealTsRef.current = rTs;
          setConsoleRevealPopup(dec);
          if (navigator.vibrate) try { navigator.vibrate([120, 70, 120, 70, 220]); } catch (_) {}
        } else if (dec.confirmedAt && Number(dec.confirmedAt) >= lastRevealTsRef.current) {
          setConsoleRevealPopup(null);
        }
      })
      .on('broadcast', { event: 'choice_chaos_confirmed' }, (msg) => {
        if (!isMounted) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        setChoiceChaosState(dec);
        setEncLocal(CHOICE_CHAOS_LOCAL_KEY, dec, true);
        if (isOwner) {
          const item = Array.isArray(dec.firedItems) && dec.firedItems[0] ? dec.firedItems[0] : null;
          const desc = item ? `[${item.cat}] ${item.title}` : '랜덤 발송 항목';
          setSyncToast(`🔓 ${TARGET_NAME}님이 선택/시작했습니다! 발동 항목: ${desc}`);
          setTimeout(() => setSyncToast(''), 7000);
          fetchMailList();
          // 모하나가 SM을 시작했으면 즉시 OWNER 화면에도 SM 세션 동기화!
          if (item?.kind === 'sm' && supabase) {
            supabase.from('private_sync_store').select('payload').eq('key', CLOUD_SM_SESSION_KEY).maybeSingle().then(({ data }) => {
              if (data?.payload) {
                try {
                  const p = JSON.parse(decryptSecret(data.payload));
                  if (p?.isActive) setSmSession(p);
                } catch (_) {}
              }
            }).catch(() => {});
          }
        }
      })
      .on('broadcast', { event: 'vault_album_react' }, (msg) => {
        if (!isMounted) return;
        const dec = decBroadcast(msg.payload);
        const myActorName = isOwner ? MY_NAME : TARGET_NAME;
        if (!dec || dec.sender === myActorName) return;
        setSyncToast(`${dec.sender}님이 사진첩 [${dec.memo || '사진'}]에 '${dec.reactionLabel}' 반응을 남겼습니다.`);
        setTimeout(() => setSyncToast(''), 5500);
        if (navigator.vibrate) try { navigator.vibrate([50, 40, 80]); } catch (_) {}
      })
      .on('broadcast', { event: 'vault_album_nudge' }, (msg) => {
        if (!isMounted) return;
        const dec = decBroadcast(msg.payload);
        const myActorName = isOwner ? MY_NAME : TARGET_NAME;
        if (!dec || dec.sender === myActorName) return;
        setSyncToast(`${dec.sender}님의 ${dec.kindLabel || '업로드 조르기'}: "${dec.message || '새 사진·영상을 올려주세요'}"`);
        setTimeout(() => setSyncToast(''), 6500);
        if (navigator.vibrate) try { navigator.vibrate([90, 50, 120]); } catch (_) {}
      })
      .on('broadcast', { event: 'vault_album_nudge_fulfilled' }, (msg) => {
        if (!isMounted) return;
        const dec = decBroadcast(msg.payload);
        const myActorName = isOwner ? MY_NAME : TARGET_NAME;
        if (!dec || dec.sender === myActorName) return;
        setSyncToast(`${dec.sender}님이 조르기에 응답해 새 ${dec.mediaLabel || '사진·영상'}(${dec.count || 1}건)을 사진첩에 올렸습니다!`);
        setTimeout(() => setSyncToast(''), 6500);
        if (navigator.vibrate) try { navigator.vibrate([60, 40, 120]); } catch (_) {}
      })
      .on('broadcast', { event: 'vault_secret_journey_sync' }, (msg) => {
        if (!isMounted) return;
        try {
          const raw = typeof msg?.payload === 'string' ? msg.payload : msg?.payload?.d;
          if (!raw) return;
          const parsed = JSON.parse(decryptSecret(raw));
          if (parsed && typeof parsed === 'object') {
            setSecretJourneyCfg((prev) => ({ ...buildDefaultSecretJourneyCfg(MY_NAME, TARGET_NAME), ...prev, ...parsed }));
            setSecretJourneyHydrated(true);
          }
        } catch (_) {}
      })
      .on('broadcast', { event: 'vault_deck_ack' }, (msg) => {
        if (!isMounted || !isOwner) return;
        const dec = decBroadcast(msg.payload);
        if (!dec) return;
        setLastAckStatus({ status: dec.status, label: dec.label, ts: dec.ts || Date.now() });
        playDeckSoundFx('chime', 0.24);
        // ★ v7 마지막 관문 발걸음 돌림 / 통과 / 동시접속 대화 / 다음 단계 요청 시 오너 상단 토스트 즉시 알림!
        if (['threshold_turned_back', 'threshold_passed', 'tier_request', 'presence_chat_open', 'invite_accepted', 'invite_declined'].includes(dec.status)) {
          setSyncToast(dec.label);
          setTimeout(() => setSyncToast(''), 8500);
        }
        appendDeckFeed({
          type: 'ack_reply',
          label: `📡 ${dec.sender || TARGET_NAME}: ${dec.label}`,
          ok: dec.status !== 'threshold_turned_back',
          ts: dec.ts || Date.now()
        });
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          try {
            await busChannel.track({ role: isOwner ? 'owner' : 'target', at: Date.now() });
          } catch (_) {}
        }
      });

    return () => {
      isMounted = false;
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onCfgVis);
      supabase.removeChannel(configChannel);
      supabase.removeChannel(busChannel);
      if (liveBusChannelRef.current === busChannel) liveBusChannelRef.current = null;
    };
  }, [isPrivileged, isOwner, isPartner, playAudioSafe, tbl.config, vault.userName, vault.targetName]);

  const toggleFeature = async (key) => {
    const nextVal = !featureFlags[key];
    if (!nextVal && guardNakjangRevoke(`기능 OFF (${key})`)) return;
    const nextFlags = { ...featureFlags, [key]: nextVal };

    setFeatureFlags(nextFlags);
    setDismissedOverlays(prev => ({ ...prev, [key]: false }));
    setEncLocal('gtc_cfg_flags_e', nextFlags);

    if (key === 'aurora') {
      
    }

    if (supabase && tbl.config && flagCols[key]) {
      try {
        await supabase.from(tbl.config).upsert({
          id: 1,
          [flagCols[key]]: nextVal,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });
      } catch (e) {}
    }

    if (nextVal) {
      await triggerNakjangLock(`효과 활성화 (${key})`);
    }
    if (key === 'acoustic') {
      if (nextVal) playAudioSafe();
      else if (acousticRef.current) acousticRef.current.pause();
    }
  };

  const handleSelectAuroraPreset = async (presetKey) => {
    setAuroraPreset(presetKey);
    setEncLocal('gtc_cfg_bg_preset_e', presetKey);

    if (supabase) {
      try {
        await supabase.from(tbl.config).upsert({
          id: 1,
          ...(flagCols.aurora ? { [flagCols.aurora]: true } : {}),
          aurora_preset: presetKey,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });
      } catch (e) {
        try {
          await supabase.from(tbl.config).upsert({
            id: 1,
            ...(flagCols.aurora ? { [flagCols.aurora]: true } : {}),
            updated_at: new Date().toISOString()
          }, { onConflict: 'id' });
        } catch (_) {}
      }
    }

    setFeatureFlags(prev => ({ ...prev, aurora: true }));
    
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
    setEncLocal('gtc_cfg_texts', customTexts);
    if (!supabase || !tbl.config) {
      if (!silent) alert('로컬에 저장되었습니다.');
      return;
    }
    try {
      const dbCol = textCols[key];
      if (dbCol) {
        const valToStore = key === 'capsule_time' ? customTexts[key] : encryptSecret(customTexts[key]);
        await supabase.from(tbl.config).upsert({ id: 1, [dbCol]: valToStore }, { onConflict: 'id' });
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
    setEncLocal('gtc_cfg_flags_e', updated);
    
    setAuroraPreset('eros');
    setEncLocal('gtc_cfg_bg_preset_e', 'eros');

    if (supabase) {
      try {
        const nightPatch = { id: 1, updated_at: new Date().toISOString() };
        ['aurora', 'acoustic', 'ambient_glow', 'next_action_chat', 'sleep_mode', 'love_temp', 'heart_shower'].forEach((k) => {
          if (flagCols[k]) nightPatch[flagCols[k]] = true;
        });
        await supabase.from(tbl.config).upsert(nightPatch, { onConflict: 'id' });
      } catch (e) {}
    }
    playAudioSafe();
    appendVaultAuditLog({ type: 'night_preset', severity: 'info', detail: '통합 테마 프리셋 활성화' }).catch(() => {});
    alert("🔥 통합 테마 프리셋이 활성화되었습니다.");
  };

  const matchesUserPrefix = useCallback((rawName, baseName) => {
    const cleanRaw = String(rawName || '').trim();
    const cleanBase = String(baseName || '').trim();
    if (!cleanRaw || !cleanBase || cleanBase === 'PARTNER') return false;
    return cleanRaw === cleanBase || cleanRaw.startsWith(`${cleanBase}(`) || cleanRaw.startsWith(cleanBase);
  }, []);

  // ★ 실시간 접속 확인 (user_activity + user_activity_log 이중 교차 검증 · 접미사/공백 포함 · 오프라인 시에도 마지막 기록 표시)
  useEffect(() => {
    if (!isOwner || !supabase) return undefined;
    let isMounted = true;
    const WATCH_TARGET = String(WATCH_NAME || '').trim();
    const PRIMARY_TARGET = String(TARGET_NAME || '').trim();
    if (!PRIMARY_TARGET || PRIMARY_TARGET === 'PARTNER') return undefined;

    const buildPresence = (actRows, logRows, targetBase) => {
      if (!targetBase) return null;
      const myActs = (actRows || []).filter((r) => matchesUserPrefix(r.user_name, targetBase));
      const myLogs = (logRows || []).filter((r) => matchesUserPrefix(r.user_name, targetBase));

      const latestAct = myActs.sort((a, b) => new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime())[0] || null;
      const latestLog = myLogs.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())[0] || null;

      const tsAct = latestAct?.updated_at ? new Date(latestAct.updated_at).getTime() : 0;
      const tsLog = latestLog?.created_at ? new Date(latestLog.created_at).getTime() : 0;
      const bestTs = Math.max(Number.isFinite(tsAct) ? tsAct : 0, Number.isFinite(tsLog) ? tsLog : 0);
      if (!bestTs) return null;

      // 최근 방문한 실제 페이지 (home 외의 최근 페이지가 10분 이내 있으면 함께 제공)
      const latestNonHomeLog = myLogs.find((l) => l.page_visited && l.page_visited !== 'home') || null;
      const bestPage =
        tsLog >= tsAct
          ? (latestLog?.page_visited || latestAct?.last_page || 'home')
          : (latestAct?.last_page || latestLog?.page_visited || 'home');

      const diffMs = Math.max(0, Date.now() - bestTs);
      const isOnline = diffMs < 10 * 60 * 1000;
      const dObj = new Date(bestTs);
      const isToday = dObj.toDateString() === new Date().toDateString();
      const timeStr = dObj.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
      const dateTimeStr = isToday
        ? `오늘 ${timeStr}`
        : `${dObj.getMonth() + 1}/${dObj.getDate()} ${timeStr}`;

      return {
        isOnline,
        matchedName: latestAct?.user_name || latestLog?.user_name || targetBase,
        lastPage: bestPage,
        lastNonHomePage: latestNonHomeLog?.page_visited || '',
        lastSeen: timeStr,
        lastSeenFull: dateTimeStr,
        updatedMs: bestTs,
        source: tsLog > tsAct ? 'log' : 'activity'
      };
    };

    const fetchActivity = async () => {
      if (document.hidden) return;
      try {
        const queries = [
          supabase.from('user_activity').select('*').ilike('user_name', `${PRIMARY_TARGET}%`).order('updated_at', { ascending: false }).limit(5),
          supabase.from('user_activity_log').select('user_name, page_visited, created_at').ilike('user_name', `${PRIMARY_TARGET}%`).order('created_at', { ascending: false }).limit(10)
        ];
        if (WATCH_TARGET) {
          queries.push(
            supabase.from('user_activity').select('*').ilike('user_name', `${WATCH_TARGET}%`).order('updated_at', { ascending: false }).limit(5),
            supabase.from('user_activity_log').select('user_name, page_visited, created_at').ilike('user_name', `${WATCH_TARGET}%`).order('created_at', { ascending: false }).limit(10)
          );
        }
        const results = await Promise.all(queries);
        if (!isMounted) return;

        const pAct = results[0]?.data || [];
        const pLog = results[1]?.data || [];
        const wAct = WATCH_TARGET ? (results[2]?.data || []) : [];
        const wLog = WATCH_TARGET ? (results[3]?.data || []) : [];

        setPartnerActivity(buildPresence(pAct, pLog, PRIMARY_TARGET));
        setWatchActivity(WATCH_TARGET ? buildPresence(wAct, wLog, WATCH_TARGET) : null);
      } catch (err) {}
    };

    fetchActivity();
    // Realtime 구독이 즉시 반영하므로 백업 폴링은 60초 + 탭 복귀 시 갱신으로 완화
    const interval = setInterval(fetchActivity, 60000);
    let actRtTimer = null;
    const scheduleActRefresh = () => {
      if (actRtTimer) clearTimeout(actRtTimer);
      actRtTimer = setTimeout(() => { if (isMounted) fetchActivity(); }, 800);
    };
    const onActVis = () => {
      if (!document.hidden) fetchActivity();
    };
    document.addEventListener('visibilitychange', onActVis);

    const actChan = supabase.channel('gtc_sync_ch_8_v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_activity' }, (payload) => {
        const u = payload.new?.user_name || payload.old?.user_name;
        if (matchesUserPrefix(u, PRIMARY_TARGET) || (WATCH_TARGET && matchesUserPrefix(u, WATCH_TARGET))) scheduleActRefresh();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'user_activity_log' }, (payload) => {
        const u = payload.new?.user_name;
        if (matchesUserPrefix(u, PRIMARY_TARGET) || (WATCH_TARGET && matchesUserPrefix(u, WATCH_TARGET))) scheduleActRefresh();
      })
      .subscribe();

    return () => {
      isMounted = false;
      if (actRtTimer) clearTimeout(actRtTimer);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onActVis);
      supabase.removeChannel(actChan);
    };
  }, [isOwner, TARGET_NAME, WATCH_NAME, matchesUserPrefix]);

  const fetchActivityLogsNow = useCallback(async () => {
    if (!isOwner || !supabase) return;
    const PRIMARY_TARGET = String(TARGET_NAME || '').trim();
    const WATCH_TARGET = String(WATCH_NAME || '').trim();
    if (!PRIMARY_TARGET || PRIMARY_TARGET === 'PARTNER') return;
    setLogsRefreshing(true);
    try {
      const reqs = [
        supabase
          .from('user_activity_log')
          .select('*')
          .ilike('user_name', `${PRIMARY_TARGET}%`)
          .order('created_at', { ascending: false })
          .limit(120)
      ];
      if (WATCH_TARGET) {
        reqs.push(
          supabase
            .from('user_activity_log')
            .select('*')
            .ilike('user_name', `${WATCH_TARGET}%`)
            .order('created_at', { ascending: false })
            .limit(120)
        );
      }
      const resArr = await Promise.all(reqs);
      const merged = [];
      const seenIds = new Set();
      resArr.forEach((r) => {
        (r?.data || []).forEach((item) => {
          const k = item.id || `${item.user_name}_${item.created_at}_${item.page_visited}`;
          if (!seenIds.has(k)) {
            seenIds.add(k);
            merged.push(item);
          }
        });
      });
      merged.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      setActivityLogs(merged.slice(0, 200));
    } catch (_) {} finally {
      setLogsRefreshing(false);
    }
  }, [isOwner, TARGET_NAME, WATCH_NAME]);

  useEffect(() => {
    if (!isOwner || !showAdminModal || !supabase) return undefined;
    fetchActivityLogsNow();
    // Realtime 구독이 즉시 반영하므로 백업 폴링은 60초 + 탭 복귀 시 갱신으로 완화
    const interval = setInterval(() => {
      if (!document.hidden) fetchActivityLogsNow();
    }, 60000);
    let logRtTimer = null;
    const scheduleLogRefresh = () => {
      if (logRtTimer) clearTimeout(logRtTimer);
      logRtTimer = setTimeout(() => fetchActivityLogsNow(), 800);
    };
    const onLogVis = () => {
      if (!document.hidden) fetchActivityLogsNow();
    };
    document.addEventListener('visibilitychange', onLogVis);
    const logChan = supabase
      .channel('gtc_sync_ch_logs_v2')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'user_activity_log' }, (payload) => {
        const u = payload.new?.user_name;
        if (matchesUserPrefix(u, TARGET_NAME) || (WATCH_NAME && matchesUserPrefix(u, WATCH_NAME))) {
          scheduleLogRefresh();
        }
      })
      .subscribe();
    return () => {
      if (logRtTimer) clearTimeout(logRtTimer);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onLogVis);
      supabase.removeChannel(logChan);
    };
  }, [isOwner, showAdminModal, fetchActivityLogsNow, TARGET_NAME, WATCH_NAME, matchesUserPrefix]);

  const isPartnerOnline = isOwner && Boolean(partnerActivity?.isOnline);
  const isWatchOnline = isOwner && Boolean(watchActivity?.isOnline);
  const isBothOnline = isPartnerOnline && isWatchOnline;
  const isAnyWatchOnline = isPartnerOnline || isWatchOnline;
  const isEventSparkle = (isPartner && isEventOpen) || (isTestMode && isOwner);

  const handleLogoClick = () => {
    if (isOwner) {
      const newCount = logoClicks + 1;
      setLogoClicks(newCount);
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
      if (newCount >= 5) {
        setShowPinPrompt(true);
        setLogoClicks(0);
      } else {
        clickTimeoutRef.current = setTimeout(() => setLogoClicks(0), 1000);
      }
    } else if (isPartner) {
      // 🔒 완전 잠금 또는 게이트 미개방 시 로고 5회 클릭은 100% 무반응 차단!
      if (!isPartnerLogoGateOpen) {
        partnerLogoClicksRef.current = 0;
        partnerLogoTapTimesRef.current = [];
        if (partnerLogoTimerRef.current) clearTimeout(partnerLogoTimerRef.current);
        if (partnerEventOpenDelayRef.current) clearTimeout(partnerEventOpenDelayRef.current);
        if (isEventOpen) {
          setHasStartedAudio(false);
          setPopupStep(0);
          setShowStepModal(true);
          if (window.innerWidth < 768) setIsSidebarOpen(false);
        }
        return;
      }

      // 🔓 게이트 개방 상태: 모바일 터치 지터/속도 편차에 강한 2.4초 롤링 5연타 카운터
      const nowTap = Date.now();
      const recentTaps = [...(partnerLogoTapTimesRef.current || []), nowTap].filter((ts) => nowTap - ts <= 2400);
      partnerLogoTapTimesRef.current = recentTaps;
      partnerLogoClicksRef.current = recentTaps.length;

      if (partnerLogoTimerRef.current) clearTimeout(partnerLogoTimerRef.current);
      if (partnerEventOpenDelayRef.current) clearTimeout(partnerEventOpenDelayRef.current);

      if (recentTaps.length >= 5) {
        partnerLogoClicksRef.current = 0;
        partnerLogoTapTimesRef.current = [];
        setShowStepModal(false);
        setShowPartnerConsole(true);
        if (window.innerWidth < 768) setIsSidebarOpen(false);
        if (navigator.vibrate) try { navigator.vibrate([45, 35, 80]); } catch (_) {}
        return;
      }

      partnerLogoTimerRef.current = setTimeout(() => {
        partnerLogoClicksRef.current = 0;
        partnerLogoTapTimesRef.current = [];
      }, 2400);

      if (isEventOpen && recentTaps.length === 1) {
        partnerEventOpenDelayRef.current = setTimeout(() => {
          if (partnerLogoTapTimesRef.current.length <= 1) {
            setHasStartedAudio(false);
            setPopupStep(0);
            setShowStepModal(true);
            if (window.innerWidth < 768) setIsSidebarOpen(false);
          }
        }, 320);
      }
    }
  };

  useEffect(() => {
    if (logoTriggerRef) {
      logoTriggerRef.current = handleLogoClick;
    }
    return () => {
      if (logoTriggerRef) logoTriggerRef.current = null;
    };
  });

  useEffect(() => {
    if (typeof onStatusChange === 'function') {
      onStatusChange({
        sparkle: isEventSparkle,
        bothOnline: isBothOnline,
        primaryOnline: isPartnerOnline,
        secondaryOnline: isWatchOnline
      });
    }
  }, [isEventSparkle, isBothOnline, isPartnerOnline, isWatchOnline, onStatusChange]);

  const verifyPin = async () => {
    if (pinVerifying) return;
    const latestGuard = getPinGuardState();
    if (latestGuard.isLocked) {
      setPinGuard(latestGuard);
      setPinErrorMsg(`연속 오입력으로 잠금 중입니다 (${latestGuard.remainSec}초 남음).`);
      return;
    }
    if (!pinInput.trim()) {
      setPinErrorMsg('PIN을 입력해주세요.');
      return;
    }
    setPinVerifying(true);
    setPinErrorMsg('');
    try {
      const isDuress = await checkDuressPin(pinInput);
      if (isDuress) {
        setShowPinPrompt(false);
        setPinInput('');
        setPinErrorMsg('');
        setShowDuressDecoy(true);
        return;
      }
      const res = await verifyOrUpdatePrivatePin(pinInput);
      if (res && res.ok) {
        setShowPinPrompt(false);
        setPinInput('');
        setPinErrorMsg('');
        setPinGuard(getPinGuardState());
        setSecScan(runVaultSecurityScan());
        setShowAdminModal(true);
      } else if (res?.reason === 'locked') {
        const g = getPinGuardState();
        setPinGuard(g);
        setPinErrorMsg(`보안 잠금 발동 (${res.remainSec || g.remainSec}초 후 재시도 가능)`);
        setPinInput('');
        if (navigator.vibrate) navigator.vibrate([120, 60, 180]);
      } else {
        const g = getPinGuardState();
        setPinGuard(g);
        const untilLock = Math.max(0, 3 - (res?.fails || g.fails));
        setPinErrorMsg(
          untilLock > 0
            ? `PIN이 일치하지 않습니다 (${res?.fails || g.fails}회 실패 · ${untilLock}회 후 잠금)`
            : 'PIN이 일치하지 않습니다.'
        );
        setPinInput('');
        if (navigator.vibrate) navigator.vibrate([80, 50, 80]);
      }
    } finally {
      setPinVerifying(false);
    }
  };

  const handleChangePin = async () => {
    setPinChangeMsg('');
    if (!currentPinAttempt || !newPinCandidate || !confirmPinCandidate) {
      setPinChangeMsg('모든 비밀번호 항목을 입력해주세요.');
      return;
    }
    if (newPinCandidate.length < 4) {
      setPinChangeMsg('새 비밀번호는 4자리 이상이어야 합니다.');
      return;
    }
    if (newPinCandidate !== confirmPinCandidate) {
      setPinChangeMsg('새 비밀번호와 확인 입력이 일치하지 않습니다.');
      return;
    }

    const res = await verifyOrUpdatePrivatePin(currentPinAttempt, newPinCandidate);
    if (!res || !res.ok) {
      setPinGuard(getPinGuardState());
      setPinChangeMsg(
        res?.reason === 'locked'
          ? `보안 잠금 중입니다 (${res.remainSec}초 후 재시도).`
          : `현재 비밀번호가 일치하지 않습니다 (${res?.fails || 1}회 실패).`
      );
      return;
    }

    setPinChangeMsg('');
    setCurrentPinAttempt('');
    setNewPinCandidate('');
    setConfirmPinCandidate('');
    setShowChangePinSection(false);
    setSecNotice('제어센터 PIN이 서버에 안전하게 변경되었습니다.');
    setTimeout(() => setSecNotice(''), 3000);
    alert('🎉 제어센터 접근 비밀번호가 서버에 안전하게 변경되었습니다.');
  };

  // 🛡️ 보안·감사 전용 핸들러 (정책 변경 · 로컬 흔적 소거 · 암호화 백업/복원 · 원격 Kill-Switch)
  const handleUpdateSecPolicy = (patch) => {
    const next = saveVaultSecurityPolicy(patch);
    setSecPolicy(next);
    setSecScan(runVaultSecurityScan());
    appendVaultAuditLog({
      type: 'policy_update',
      severity: 'info',
      detail: `보안 정책 변경 (이탈잠금:${next.autoLockOnHide ? 'ON' : 'OFF'}, 무입력:${next.idleLockMinutes}분)`
    }).then((logs) => setAuditLogs(logs));
  };

  const handleExportVaultBackup = () => {
    const bundle = {
      eventDialogs,
      customLetterTitle,
      customLetterBody,
      customTexts,
      uxConfig,
      featureFlags,
      auroraPreset
    };
    const encText = exportEncryptedVaultBackup(bundle);
    if (!encText) return alert('암호화 백업 생성에 실패했습니다.');
    const blob = new Blob([encText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vault_backup_${new Date().toISOString().slice(0, 10)}.enc.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    appendVaultAuditLog({
      type: 'backup_export',
      severity: 'info',
      detail: '암호화 설정 백업 파일(.enc.json) 내보내기 완료'
    }).then((logs) => setAuditLogs(logs));
    setSecNotice('AES-256 암호화 백업 파일이 다운로드되었습니다.');
    setTimeout(() => setSecNotice(''), 3000);
  };

  const handleImportVaultBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const parsed = importEncryptedVaultBackup(ev.target?.result);
      if (!parsed) {
        alert('복호화에 실패했습니다. 동일한 세션 키로 백업된 .enc.json 파일인지 확인해주세요.');
        return;
      }
      if (Array.isArray(parsed.eventDialogs)) {
        setEventDialogs(parsed.eventDialogs);
        setEncLocal('gtc_cfg_steps', parsed.eventDialogs);
      }
      if (typeof parsed.customLetterTitle === 'string') {
        setCustomLetterTitle(parsed.customLetterTitle);
        setEncLocal('gtc_cfg_msg_t', parsed.customLetterTitle);
      }
      if (typeof parsed.customLetterBody === 'string') {
        setCustomLetterBody(parsed.customLetterBody);
        setEncLocal('gtc_cfg_msg_b', parsed.customLetterBody);
      }
      if (parsed.customTexts && typeof parsed.customTexts === 'object') {
        setCustomTexts(parsed.customTexts);
        setEncLocal('gtc_cfg_texts', parsed.customTexts);
      }
      if (parsed.uxConfig && typeof parsed.uxConfig === 'object') {
        setUxConfig(parsed.uxConfig);
        setEncLocal('gtc_cfg_ux_v1', parsed.uxConfig);
      }
      if (parsed.featureFlags && typeof parsed.featureFlags === 'object') {
        setFeatureFlags(parsed.featureFlags);
        setEncLocal('gtc_cfg_flags_e', parsed.featureFlags);
      }
      if (typeof parsed.auroraPreset === 'string') {
        setAuroraPreset(parsed.auroraPreset);
        setEncLocal('gtc_cfg_bg_preset_e', parsed.auroraPreset);
      }
      const logs = await appendVaultAuditLog({
        type: 'backup_import',
        severity: 'warn',
        detail: `암호화 백업 복원 완료 (${file.name})`
      });
      setAuditLogs(logs);
      setSecNotice('암호화 백업 설정이 복원되었습니다.');
      setTimeout(() => setSecNotice(''), 3200);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleShredLocalTraces = async () => {
    if (!window.confirm('이 기기의 로컬 캐시·평문 흔적·임시 설정을 즉시 소거하시겠습니까? (서버 데이터와 로그인 세션은 유지됩니다)')) return;
    const removed = await shredLocalVaultTraces({ includeSessionToken: false });
    await refreshSecurityPanel();
    setSecNotice(`로컬 캐시 흔적 ${removed.length}건을 안전하게 소거했습니다.`);
    setTimeout(() => setSecNotice(''), 3000);
  };

  const handleTriggerKillSwitch = async () => {
    if (guardNakjangRevoke('전 기기 원격 긴급 잠금 (Kill-Switch)')) return;
    if (!window.confirm('현재 열려 있는 모든 기기·탭의 제어센터, 1:1 채널, 오버레이를 원격으로 즉시 위장 잠금하시겠습니까?')) return;
    await triggerRemoteKillSwitch('제어센터에서 원격 긴급 잠금(Kill-Switch) 실행');
  };

  const handleSaveDuressPin = async () => {
    if (duressPinDraft.trim().length < 4) return alert('듀레스(위장) PIN은 4자리 이상 입력해주세요.');
    const res = await saveDuressPin(duressPinDraft.trim());
    if (res?.ok) {
      setDuressConfigured(true);
      setDuressPinDraft('');
      await refreshSecurityPanel();
      setSecNotice('듀레스(가짜 위장) PIN이 등록되었습니다. 이 PIN 입력 시 유지보수 위장 화면이 열립니다.');
      setTimeout(() => setSecNotice(''), 3500);
    }
  };

  const handleClearDuressPin = async () => {
    if (!window.confirm('등록된 듀레스(위장) PIN을 해제하시겠습니까?')) return;
    await clearDuressPin();
    setDuressConfigured(false);
    await refreshSecurityPanel();
    setSecNotice('듀레스(위장) PIN이 해제되었습니다.');
    setTimeout(() => setSecNotice(''), 2600);
  };

  const handlePurgeDirectChat = async (mode = 'recent10') => {
    if (guardNakjangRevoke('1:1 다이렉트 채널 대화 소거')) return;
    if (!supabase || !tbl.chat || purgingChat) return;
    const isAll = mode === 'all';
    if (!window.confirm(isAll ? '1:1 다이렉트 채널의 전체 대화와 첨부 파일을 영구 삭제하시겠습니까?' : '1:1 다이렉트 채널의 최근 10건 대화를 영구 삭제하시겠습니까?')) return;
    setPurgingChat(true);
    try {
      const q = supabase.from(tbl.chat).select('id, content').order('created_at', { ascending: false });
      const { data: rows } = isAll ? await q : await q.limit(10);
      const list = Array.isArray(rows) ? rows : [];
      const ids = list.map((r) => r.id).filter(Boolean);
      if (ids.length > 0) {
        await supabase.from(tbl.chat).delete().in('id', ids);
      }
      await appendVaultAuditLog({
        type: 'console_chat_purge',
        severity: 'critical',
        detail: `제어센터에서 1:1 채널 ${isAll ? '전체' : '최근 10건'} (${ids.length}건) 영구 소거`
      });
      await refreshSecurityPanel();
      setSecNotice(`1:1 다이렉트 채널 메시지 ${ids.length}건을 영구 소거했습니다.`);
      setTimeout(() => setSecNotice(''), 3200);
    } catch (e) {
      alert('일괄 소거 오류: ' + e.message);
    } finally {
      setPurgingChat(false);
    }
  };

  const toggleEventStatus = async () => {
    try {
      const newStatus = !isEventOpen;
      if (!newStatus && guardNakjangRevoke('5단계 카드 이벤트 OFF 회수')) return;
      setIsEventOpen(newStatus);
      appendVaultAuditLog({ type: 'event_toggle', severity: 'info', detail: `5단계 카드 이벤트 ${newStatus ? 'ON' : 'OFF'}` }).catch(() => {});
      setEncLocal('gtc_cfg_ev_open_e', String(newStatus));
      lastAdminActionTime.current = Date.now();

      const nowIso = new Date().toISOString();
      const safeDialogs = Array.isArray(eventDialogs) && eventDialogs.length > 0
        ? eventDialogs
        : ['잠깐 시간 있어?', '지금 이 순간 네 생각이 나서 불렀어.', '우리만의 비밀 채널에서 기다리고 있을게.'];

      const eventSnapshot = {
        is_open: newStatus,
        updated_at: nowIso,
        triggeredAt: Date.now(),
        targetUser: TARGET_NAME,
        dialogs: safeDialogs
      };

      // 1) 최우선: E2EE Realtime Broadcast 즉시 발사 (상대방 화면 0.1초 팝업)
      let broadcastOk = false;
      if (liveBusChannelRef.current) {
        try {
          const bcRes = await liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_event_live',
            payload: encBroadcast(eventSnapshot)
          });
          broadcastOk = bcRes === 'ok';
        } catch (_) {}
      }

      // 2) private_sync_store 영속 저장 (접속 대기 / 오프라인 후 로그인 시 자동 팝업)
      let syncStoreErr = null;
      if (supabase) {
        const syncRows = [
          {
            key: CLOUD_EVENT_LIVE_KEY,
            payload: encryptSecret(JSON.stringify(eventSnapshot))
          }
        ];
        if (Array.isArray(eventDialogs) && eventDialogs.length > 0 && sk.dialogsData) {
          syncRows.push({ key: sk.dialogsData, payload: encryptSecret(JSON.stringify(eventDialogs)) });
        }
        const { error: ssErr } = await supabase.from('private_sync_store').upsert(syncRows, { onConflict: 'key' });
        if (ssErr) syncStoreErr = ssErr.message;
      }

      const updatePayload = {
        id: 1,
        is_open: newStatus,
        updated_at: nowIso
      };

      if (!newStatus && guardNakjangRevoke('5단계 이벤트 OFF')) return;
      if (newStatus) {
        if (flagCols.aurora) updatePayload[flagCols.aurora] = true;
        if (flagCols.acoustic) updatePayload[flagCols.acoustic] = true;

        const updated = { ...featureFlags, aurora: true, acoustic: true, ambient_glow: true, next_action_chat: true };
        setFeatureFlags(updated);
        setEncLocal('gtc_cfg_flags_e', updated);
        playAudioSafe();
      } else {
        if (flagCols.acoustic) updatePayload[flagCols.acoustic] = false;
        if (flagCols.aurora) updatePayload[flagCols.aurora] = false;
        const stopped = { ...featureFlags, acoustic: false, aurora: false };
        setFeatureFlags(stopped);
        setEncLocal('gtc_cfg_flags_e', stopped);
        if (acousticRef.current) {
          acousticRef.current.pause();
          acousticRef.current.currentTime = 0;
        }
      }

      // 3) 기존 tbl.config 병행 저장
      let cfgErrMsg = null;
      if (supabase && tbl.config) {
        const { error } = await supabase.from(tbl.config).upsert(updatePayload, { onConflict: 'id' });
        if (error) {
          const { error: fallbackErr } = await supabase.from(tbl.config).upsert({ id: 1, is_open: newStatus, updated_at: nowIso }, { onConflict: 'id' });
          if (fallbackErr) cfgErrMsg = fallbackErr.message;
        }
      }

      if (syncStoreErr && cfgErrMsg && !broadcastOk) {
        const errText = `🚨 이벤트 발송 실패 — DB 권한/연결 오류: ${syncStoreErr} / ${cfgErrMsg}`;
        setEventDispatchStatus(errText);
        alert(errText);
      } else {
        const deliveryDesc = partnerBusOnline
          ? `🟢 ${TARGET_NAME} 기기 실시간 연결됨 → 즉시 팝업 발사 완료`
          : `⚪ ${TARGET_NAME} 현재 오프라인 → 접속 즉시 자동 팝업 예약됨`;
        const warnPart = syncStoreErr ? ` (동기화 경고: ${syncStoreErr})` : '';
        if (newStatus) {
          await triggerNakjangLock('5단계 카드 이벤트 ON 발송');
          const statusMsg = `✅ 5단계 이벤트 ON 발송 완료! (${deliveryDesc})${warnPart}`;
          setEventDispatchStatus(statusMsg);
          alert(statusMsg);
        } else {
          setEventDispatchStatus(`🎲 5단계 이벤트 임의 OFF 회수 → 선택의 시간 페널티 발동!`);
          await triggerHourOfChoiceChaos('5단계 이벤트 임의 OFF 회수');
        }
      }
    } catch (err) {
      const errMsg = '🚨 이벤트 발송 예외: ' + (err?.message || String(err));
      setEventDispatchStatus(errMsg);
      alert(errMsg);
    }
  };


  // 🚨 [원클릭 마스터 회수] 5단계 이벤트 · 무드/오버레이/BGM · 예약알림 · 카드 편지 · 실전 미션 · 백그라운드 UX 전부 즉시 소거
  const handleMasterRevokeAll = async (opts = {}) => {
    const isMercyBypass = Boolean(opts && opts.__dailyMercyBypass === true);
    if (!isMercyBypass && guardNakjangRevoke('전체 즉시회수 (KILL SWITCH)')) return;
    if (!isMercyBypass && !window.confirm(`${TARGET_NAME} 화면에 활성화된 모든 보안 요소(5단계 이벤트 · 무드/BGM · 미읽음 편지 · 프리셋 알림 · 백그라운드 UX)를 지금 즉시 일괄 회수하시겠습니까?`)) return;
    lastAdminActionTime.current = Date.now();

    const allOffFlags = {
      aurora: false, acoustic: false, comfort: false, idle: false, garden: false, empty: false,
      ambient_glow: false, haptic_heartbeat: false, sleep_mode: false, shelter_trigger: false,
      next_action_chat: false, heart_shower: false, voice_msg: false, time_capsule: false, love_temp: false
    };
    setFeatureFlags(allOffFlags);
    setIsEventOpen(false);
    setIsMissionActive(false);
    setShowStepModal(false);
    setShowLetterEnvelope(false);
    setShowCapsuleModal(false);
    setActiveTest(null);
    if (acousticRef.current) { acousticRef.current.pause(); acousticRef.current.currentTime = 0; }
    if (voiceRef.current) { voiceRef.current.pause(); voiceRef.current.currentTime = 0; }

    setEncLocal('gtc_cfg_flags_e', allOffFlags);
    setEncLocal('gtc_cfg_ev_open_e', 'false');
    

    const offStealth = { ...uxConfig, countdownEnabled: false, hijackEnabled: false, keywordEnabled: false, signalTs: 0 };
    setUxConfig(offStealth);
    setEncLocal('gtc_cfg_ux_v1', offStealth);

    if (supabase) {
      try {
        await Promise.all([
          (() => {
            const offPatch = { id: 1, is_open: false, updated_at: new Date().toISOString() };
            Object.values(flagCols).forEach((col) => { if (col) offPatch[col] = false; });
            return supabase.from(tbl.config).upsert(offPatch, { onConflict: 'id' });
          })(),
          supabase.from(tbl.missionSession).upsert([{
            id: 1,
            is_active: false,
            current_mission_id: null,
            step_status: 'idle',
            current_step_order: 1,
            auth_photo_url: null,
            expires_at: null,
            updated_at: new Date().toISOString()
          }], { onConflict: 'id' }),
          supabase.from(tbl.letters).delete().eq('sender', MY_NAME).eq('recipient', TARGET_NAME).eq('is_read', false),
          supabase.from('private_sync_store').upsert([
            { key: sk.stealthPayload, payload: encryptSecret(JSON.stringify(offStealth)) },
            { key: sk.letterRevoke, payload: encryptSecret(JSON.stringify({ revokedAt: Date.now(), all: true })) },
            { key: CLOUD_EVENT_LIVE_KEY, payload: encryptSecret(JSON.stringify({ is_open: false, updated_at: new Date().toISOString(), targetUser: TARGET_NAME })) },
            { key: CLOUD_ACTIVE_MISSION_KEY, payload: encryptSecret(JSON.stringify({ is_active: false, step_status: 'idle', updated_at: new Date().toISOString(), targetUser: TARGET_NAME })) }
          ], { onConflict: 'key' })
        ]);
        fetchMailList();
      } catch (e) {}
    }
    if (liveBusChannelRef.current) {
      const nowOffIso = new Date().toISOString();
      liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_event_live', payload: encBroadcast({ is_open: false, updated_at: nowOffIso, targetUser: TARGET_NAME }) }).catch(() => {});
      liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_mission_live', payload: encBroadcast({ is_active: false, step_status: 'idle', updated_at: nowOffIso, targetUser: TARGET_NAME }) }).catch(() => {});
      liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_letter_live', payload: encBroadcast({ revoked: true, targetUser: TARGET_NAME }) }).catch(() => {});
      liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_scratch_live', payload: encBroadcast({ active: false, targetUser: TARGET_NAME }) }).catch(() => {});
      await updateSmSession({ isActive: false, phase: 'idle', targetUser: TARGET_NAME, revokedAt: Date.now() });
    }
    appendVaultAuditLog({ type: isMercyBypass ? 'daily_mercy_revoke' : 'master_revoke', severity: 'critical', detail: isMercyBypass ? '🛟 하루 1회 유일한 살길 긴급 회수 실행 (SM 플레이 시작 페널티 발동)' : '마스터 전체 즉시 회수 실행' }).catch(() => {});
    if (!isMercyBypass) {
      await triggerHourOfChoiceChaos('전체 일괄 회수 시도');
    }
  };

  // 🛟 [하루 딱 1회 · 00:00~24:00 유일한 살길 긴급 회수] + 강력한 SM 플레이 시작 필수 페널티!
  const handleDailyMercyRevoke = async () => {
    const now = Date.now();
    const today = getNakjangDateKey(now);
    if (nakjangState?.dailyMercyUsedDate === today) {
      alert(`⏳ 오늘(00:00~24:00) 유일한 살길 회수권을 이미 사용했습니다.\n\n다음 사용 가능 시각: 내일 00:00 (남은 시간 ${formatNakjangRemain(getMsUntilNextMidnight(now))})`);
      return;
    }

    if (!window.confirm(
      `🛟 [하루 1회 · 유일한 살길 긴급 회수 (00:00~24:00)]\n\n오늘 딱 한 번만 모든 활성 항목을 즉시 회수하고 현재 잠금을 풀어드립니다.\n\n⚠️ 강력한 페널티 조건:\n이 버튼을 누른 직후부터는 편지·미션·이벤트 무엇을 보내든,\n다음에는 무조건 [🔥 SM 플레이 시작(발동)]을 눌러야만 낙장불입 및 모든 회수/OFF 봉인이 종료될 수 있습니다.\n\n정말 오늘의 유일한 살길을 사용하시겠습니까?`
    )) return;

    await handleMasterRevokeAll({ __dailyMercyBypass: true });
    await persistNakjangState({
      ...nakjangState,
      armed: true,
      lockedUntil: 0,
      dailyMercyUsedDate: today,
      dailyMercyUsedAt: now,
      lastSmResetAt: now,
      smMission1UnlockedAt: Number(nakjangState?.smMission1UnlockedAt) || 0,
      smMission3UnlockedAt: 0,
      smPenaltyRequired: true,
      lastAction: '🛟 하루 1회 긴급 회수 (SM 미션 3번 클리어 페널티)',
      updatedAt: now
    });
    if (navigator.vibrate) try { navigator.vibrate([160, 80, 160, 80, 260]); } catch (_) {}
    await triggerHourOfChoiceChaos('하루 1회 긴급 회수 실행');
  };

  // 🎲 [임의 회수 페널티 — 선택의 시간 (절대 암호화 · 발송자 완전 블라인드 · 회수 일체 금지)]
  // - 회수 전에는 절대 임의 동작 ZERO! 오직 내가 임의 회수를 실행했을 때만 페널티성으로 강제 발동
  // - 무작위 풀: [프리셋 스튜디오 전체 · 이벤트 5종 · 편지 · SM 시작] 중 1종
  // - 발송자 본인 확인 완전 불가 -> 모하나(TARGET_NAME)가 선택/시작을 눌러야 비로소 인지 및 해제!
  const triggerHourOfChoiceChaos = useCallback(async (reasonLabel = '임의 회수 페널티') => {
    if (choiceFiring || isChoiceChaosLockedRef.current) return;
    setChoiceFiring(true);
    // 직전 회수 DB/Realtime 신호가 먼저 정리되도록 320ms 대기 후, 회수보다 확실히 큰 타임스탬프로 페널티 발동!
    await new Promise((r) => setTimeout(r, 320));
    const now = Date.now() + 800;
    const nowIso = new Date(now).toISOString();

    // 4대 영역 전체 풀 구성: ① 프리셋 스튜디오 전체 · ② 이벤트 5종 · ③ 편지 · ④ SM 시작
    const allPresetItems = Array.isArray(QUICK_PRESETS) ? QUICK_PRESETS : [];
    const dialogBuckets = [
      { key: 'marital', name: '이벤트 프리셋 A', dialogs: vaultPresets?.dialogs?.marital },
      { key: 'romantic', name: '이벤트 프리셋 1', dialogs: vaultPresets?.dialogs?.romantic },
      { key: 'dominant', name: '이벤트 프리셋 2', dialogs: vaultPresets?.dialogs?.dominant },
      { key: 'extreme', name: '이벤트 프리셋 3', dialogs: vaultPresets?.dialogs?.extreme },
      { key: 'raw', name: '이벤트 프리셋 5', dialogs: vaultPresets?.dialogs?.raw }
    ].filter((b) => Array.isArray(b.dialogs) && b.dialogs.length > 0);

    const categoryRoll = ['preset', 'event5', 'letter', 'sm', 'console_reveal'];
    // 프리셋 스튜디오 목록이 비어있다면 나머지 4개 카테고리에서 추첨
    const validCats = allPresetItems.length > 0 ? categoryRoll : ['event5', 'letter', 'sm', 'console_reveal'];
    const chosenCat = validCats[Math.floor(Math.random() * validCats.length)];

    let pickedMeta = { seq: 1, kind: chosenCat, cat: '시크릿', title: '시크릿 랜덤 항목', firedAt: now };
    let sealedLetterTs = 0;

    try {
      const ops = [];

      if (chosenCat === 'preset') {
        const rp = allPresetItems[Math.floor(Math.random() * allPresetItems.length)];
        const presetIdx = allPresetItems.findIndex((p) => p.id === rp.id);
        const numericId = 901 + (presetIdx >= 0 ? presetIdx : 0);
        const validUuid = `00000000-0000-4000-a000-${numericId.toString(16).padStart(12, '0')}`;
        const expiresAt = new Date(now + 3 * 60 * 60 * 1000).toISOString();
        const poseTxt = rp.pose || rp.space || '지정 대기 자세';
        const cmdTxt = rp.command || rp.leader_guide || rp.desc || '지시를 확인하고 즉시 시작해 주세요.';
        const fullTitle = `🔞 ${rp.title || '프리셋 미션'}`;
        const partnerDesc = `[안내] ${poseTxt} 자세를 취하고 ${MY_NAME}의 명령에 진행해 주세요.`;
        const presetSteps = [
          { id: 1, step_order: 1, instruction: `지금 즉시 [${poseTxt}] 자세를 취하고 대기한다.`, requires_photo_auth: false },
          { id: 2, step_order: 2, instruction: `${cmdTxt} (준비가 끝난 모습을 촬영해 인증할 것)`, requires_photo_auth: true }
        ];
        pickedMeta = { seq: 1, kind: 'preset', cat: '프리셋 스튜디오', title: rp.title || '랜덤 프리셋', firedAt: now };

        const missionSnap = {
          id: numericId,
          uuid: validUuid,
          is_active: true,
          current_mission_id: validUuid,
          step_status: 'reading',
          current_step_order: 1,
          auth_photo_url: null,
          expires_at: expiresAt,
          updated_at: nowIso,
          dispatchedAt: now,
          targetUser: TARGET_NAME,
          fromChoiceChaos: true,
          mission: {
            id: numericId,
            leader_type: lk.primary,
            title: fullTitle,
            space: poseTxt,
            leader_guide: cmdTxt,
            partner_mission: partnerDesc,
            reference_image_url: '',
            time_limit_sec: 150,
            points: 45,
            steps: presetSteps,
            penalty: { title: '시간 초과 안내', description: '지정된 시간을 초과했습니다.' }
          }
        };

        if (supabase) {
          await supabase.from('private_sync_store').upsert([
            { key: CLOUD_ACTIVE_MISSION_KEY, payload: encryptSecret(JSON.stringify(missionSnap)) },
            { key: CLOUD_ACTIVE_MISSION_PHOTO_KEY, payload: '' }
          ], { onConflict: 'key' }).then(() => {}, () => {});
          if (tbl.missionTemplates) {
            await supabase.from(tbl.missionTemplates).upsert([{
              id: numericId,
              leader_type: lk.primary,
              title: encryptSecret(fullTitle),
              space: encryptSecret(poseTxt),
              leader_guide: encryptSecret(cmdTxt),
              partner_mission: encryptSecret(partnerDesc),
              time_limit_sec: 150
            }], { onConflict: 'id' }).then(() => {}, () => {});
          }
          if (tbl.missionSession) {
            await supabase.from(tbl.missionSession).upsert([{
              id: 1,
              is_active: true,
              current_mission_id: validUuid,
              step_status: 'reading',
              current_step_order: 1,
              auth_photo_url: null,
              expires_at: expiresAt,
              updated_at: nowIso
            }], { onConflict: 'id' }).then(() => {}, () => {});
          }
        }
        if (liveBusChannelRef.current) {
          ops.push(liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_mission_live',
            payload: encBroadcast(missionSnap)
          }).catch(() => {}));
        }
      } else if (chosenCat === 'event5') {
        const pickedEv = dialogBuckets.length > 0
          ? dialogBuckets[Math.floor(Math.random() * dialogBuckets.length)]
          : { key: 'default', name: '5단계 시크릿 이벤트', dialogs: ['잠깐 시간 있어?', '지금 이 순간 네 생각이 나서 불렀어.', '우리만의 비밀 채널에서 기다리고 있을게.'] };
        pickedMeta = { seq: 1, kind: 'event5', cat: '이벤트 5종', title: pickedEv.name, firedAt: now };

        const evSnap = {
          is_open: true,
          updated_at: nowIso,
          triggeredAt: now,
          targetUser: TARGET_NAME,
          dialogs: pickedEv.dialogs,
          fromChoiceChaos: true
        };
        if (supabase) {
          await supabase.from('private_sync_store').upsert([
            { key: CLOUD_EVENT_LIVE_KEY, payload: encryptSecret(JSON.stringify(evSnap)) }
          ], { onConflict: 'key' }).then(() => {}, () => {});
          if (tbl.config) {
            await supabase.from(tbl.config).upsert({ id: 1, is_open: true, updated_at: nowIso }, { onConflict: 'id' }).then(() => {}, () => {});
          }
        }
        if (liveBusChannelRef.current) {
          ops.push(liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_event_live',
            payload: encBroadcast(evSnap)
          }).catch(() => {}));
        }
      } else if (chosenCat === 'letter') {
        const letterPool = [
          {
            title: vaultPresets?.defaultLetterTitle || '비밀 봉인 편지가 도착했습니다',
            body: vaultPresets?.defaultLetterBody || '취소도 회수도 불가능한 진심 100% 시크릿 편지입니다. 지금 바로 열어 확인해 주세요.'
          },
          {
            title: '회수 불가 · 한밤의 시크릿 편지',
            body: '보냈다가 회수하려다 걸려서 강제 봉인된 운명의 편지입니다. 지금 바로 확인하고 답장해 주세요.'
          },
          {
            title: '낙장불입 · 오직 너에게만 전하는 편지',
            body: '지금 이 순간 가장 전하고 싶었던 마음을 암호화해서 보냅니다. 확인 후 시크릿채팅으로 와줘.'
          }
        ];
        const pickedL = letterPool[Math.floor(Math.random() * letterPool.length)];
        sealedLetterTs = now;
        pickedMeta = { seq: 1, kind: 'letter', cat: '시크릿 편지', title: pickedL.title, firedAt: now };

        let insertedLetterId = null;
        if (supabase && tbl.letters) {
          try {
            const { data: insL } = await supabase.from(tbl.letters).insert([{
              sender: MY_NAME,
              recipient: TARGET_NAME,
              title: encryptSecret(pickedL.title),
              content: encryptSecret(pickedL.body),
              is_read: false,
              created_at: nowIso
            }]).select('id').maybeSingle();
            insertedLetterId = insL?.id || null;
          } catch (_) {}
        }
        if (supabase) {
          await supabase.from('private_sync_store').upsert([{
            key: CLOUD_PENALTY_LETTER_KEY,
            payload: encryptSecret(JSON.stringify({
              active: true,
              id: insertedLetterId,
              title: pickedL.title,
              content: pickedL.body,
              sender: MY_NAME,
              targetUser: TARGET_NAME,
              triggeredAt: now,
              fromChoiceChaos: true
            }))
          }], { onConflict: 'key' }).then(() => {}, () => {});
        }
        if (liveBusChannelRef.current) {
          ops.push(liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_letter_live',
            payload: encBroadcast({
              id: insertedLetterId,
              title: pickedL.title,
              content: pickedL.body,
              sender: MY_NAME,
              targetUser: TARGET_NAME,
              ts: now,
              fromChoiceChaos: true
            })
          }).catch(() => {}));
        }
      } else if (chosenCat === 'console_reveal') {
        // 🔐 5번 페널티: 모하나에게 시크릿제어센터 로그인 방법 + PIN 팝업 강제 공개! (OWNER 완전 블라인드)
        pickedMeta = {
          seq: 1,
          kind: 'console_reveal',
          cat: '제어센터 오픈',
          title: '🔐 시크릿제어센터 로그인 방법 · PIN 공개 팝업',
          firedAt: now
        };
        const revealSnap = {
          active: true,
          triggeredAt: now,
          sender: MY_NAME,
          targetUser: TARGET_NAME,
          fromChoiceChaos: true
        };
        if (supabase) {
          await supabase.from('private_sync_store').upsert([{
            key: CLOUD_CONSOLE_REVEAL_KEY,
            payload: encryptSecret(JSON.stringify(revealSnap))
          }], { onConflict: 'key' }).then(() => {}, () => {});
        }
        if (liveBusChannelRef.current) {
          ops.push(liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_console_reveal_live',
            payload: encBroadcast(revealSnap)
          }).catch(() => {}));
        }
      } else {
        // SM 시작 (초대장 발송 — 모하나가 시작 누르기 전까지 OWNER 화면엔 비공개!)
        pickedMeta = { seq: 1, kind: 'sm', cat: 'SM 플레이', title: '⛓️ SM 플레이 강제 시작 초대장', firedAt: now };
        const smPayload = {
          isActive: true,
          phase: 'dispatched',
          stage: 1,
          completedMissions: [],
          activeCommand: null,
          domUser: TARGET_NAME,
          subUser: MY_NAME,
          targetUser: TARGET_NAME,
          startedAt: now,
          updatedAt: now,
          fromChoiceChaos: true
        };
        if (supabase) {
          await supabase.from('private_sync_store').upsert([{
            key: CLOUD_SM_SESSION_KEY,
            payload: encryptSecret(JSON.stringify(smPayload))
          }], { onConflict: 'key' }).then(() => {}, () => {});
        }
        if (liveBusChannelRef.current) {
          ops.push(liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_sm_live',
            payload: encBroadcast(smPayload)
          }).catch(() => {}));
        }
      }

      // 절대 암호화 저장 (발송자 본인에게는 모하나가 선택/시작 누르기 전까지 완전 블라인드!)
      const nextChaos = {
        active: true,
        triggeredAt: now,
        reason: reasonLabel,
        firedItems: [pickedMeta],
        confirmedAt: 0,
        confirmedAction: '',
        sealedLetterTs,
        targetUser: TARGET_NAME
      };
      setChoiceChaosState(nextChaos);
      setEncLocal(CHOICE_CHAOS_LOCAL_KEY, nextChaos, true);

      if (supabase) {
        ops.push(supabase.from('private_sync_store').upsert([
          { key: CHOICE_CHAOS_CLOUD_KEY, payload: encryptSecret(JSON.stringify(nextChaos)) }
        ], { onConflict: 'key' }).then(() => {}).catch(() => {}));
      }
      await Promise.allSettled(ops);
    } catch (_) {}

    // 감사 로그에도 상세 내용 비공개 처리!
    appendVaultAuditLog({
      type: 'revoke_penalty_blind_seal',
      severity: 'critical',
      detail: `🔒 임의 회수 페널티 발동 (${reasonLabel}) — 발송 내역 암호화 블라인드 봉인`
    }).catch(() => {});

    if (navigator.vibrate) try { navigator.vibrate([120, 60, 220]); } catch (_) {}
    setChoiceFiring(false);
    alert(
      `🎲 [임의 회수 페널티 — 선택의 시간 강제 발동!]\n\n회수할 거면 왜 보냈어!\n[프리셋 스튜디오 · 이벤트 5종 · 편지 · SM 시작 · 제어센터 오픈(로그인·PIN)] 중 무작위 1종이 암호화 강제 발송되었습니다.\n\n🙈 발송자 본인 확인 불가 · 모든 회수 버튼 소멸\n🔓 오직 ${TARGET_NAME}님이 직접 선택 또는 시작을 눌러야만 무엇이 나갔는지 공개되고 봉인이 해제됩니다.`
    );
  }, [choiceFiring, QUICK_PRESETS, vaultPresets, MY_NAME, TARGET_NAME, tbl, lk]);

  // 모하나(TARGET_NAME)가 선택/시작/열람을 누르면 자동 호출 -> OWNER에게 공개 & 봉인 해제!
  const handleConfirmChoiceChaos = useCallback(async (actionDesc = '선택/시작 확인') => {
    const cur = choiceChaosStateRef.current;
    if (!cur?.active || cur?.confirmedAt) return;
    const next = {
      ...cur,
      active: false,
      confirmedAt: Date.now(),
      confirmedAction: actionDesc
    };
    setChoiceChaosState(next);
    setEncLocal(CHOICE_CHAOS_LOCAL_KEY, next, true);
    if (supabase) {
      try {
        await supabase.from('private_sync_store').upsert([
          { key: CHOICE_CHAOS_CLOUD_KEY, payload: encryptSecret(JSON.stringify(next)) }
        ], { onConflict: 'key' });
      } catch (_) {}
    }
    if (liveBusChannelRef.current) {
      liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'choice_chaos_confirmed',
        payload: encBroadcast(next)
      }).catch(() => {});
    }
  }, []);

  // 모하나(isPartner)가 SM 플레이를 시작(phase !== 'dispatched')하거나 미션을 시작하면 자동 감지하여 OWNER에게 공개!
  useEffect(() => {
    if (!isPartner || !isChoiceChaosLocked) return;
    if (smSession?.isActive && smSession?.phase && smSession.phase !== 'dispatched') {
      handleConfirmChoiceChaos('SM 플레이 시작');
    }
  }, [isPartner, isChoiceChaosLocked, smSession?.isActive, smSession?.phase, handleConfirmChoiceChaos]);

  useEffect(() => {
    if (!isPartner) return undefined;
    const onMissionConfirmed = (ev) => {
      if (isChoiceChaosLockedRef.current) {
        const t = ev?.detail?.title ? `프리셋 미션 시작 (${ev.detail.title})` : '프리셋 미션 시작';
        handleConfirmChoiceChaos(t);
      }
    };
    window.addEventListener('gtc_partner_confirmed_mission', onMissionConfirmed);
    return () => window.removeEventListener('gtc_partner_confirmed_mission', onMissionConfirmed);
  }, [isPartner, handleConfirmChoiceChaos]);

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
      const { error } = await supabase.from(tbl.injections).insert([payload]);
      if (!error) {
        alert('정상 등록되었습니다.');
        setInjectionTitle('');
        setInjectionText('');
      }
    } catch (e) {}
  };

  const startTestMode = () => {
    setIsTestMode(true);
    setHasStartedAudio(false);
    setPopupStep(0);
    setShowStepModal(true);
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
    eventLockedByPenaltyRef.current = false;
    if (isPartner && isChoiceChaosLockedRef.current) {
      handleConfirmChoiceChaos('5단계 이벤트 시작');
    }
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
      sessionStorage.setItem('gtc_ev_seen', 'true'); sessionStorage.setItem('gtc_ev_seen_ver', sessionStorage.getItem('gtc_ev_active_ver') || 'v1');
      sendSyncSignal(`🔥 ${TARGET_NAME}가 5단계 이벤트을 수락하고 보안 챗으로 입장했습니다!`);
      if (isPartner && isChoiceChaosLockedRef.current) handleConfirmChoiceChaos('5단계 이벤트 선택·입장');
    }
    eventLockedByPenaltyRef.current = false;
    if (isOwner && ownerReceivedPartnerEvent) {
      const pVer = sessionStorage.getItem('gtc_partner_ev_active_ver') || 'v1';
      sessionStorage.setItem('gtc_partner_ev_seen_ver', pVer);
      setOwnerReceivedPartnerEvent(false);
    }
    setShowStepModal(false);
    setIsTestMode(false);
    setHasStartedAudio(false);
    setActiveScreen('directChannel');
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const handleDecline = (e) => {
    e.stopPropagation();
    if (acousticRef.current) {
      acousticRef.current.pause();
      acousticRef.current.currentTime = 0;
    }
    eventLockedByPenaltyRef.current = false;
    if (isOwner && ownerReceivedPartnerEvent) {
      const pVer = sessionStorage.getItem('gtc_partner_ev_active_ver') || 'v1';
      sessionStorage.setItem('gtc_partner_ev_seen_ver', pVer);
      setOwnerReceivedPartnerEvent(false);
    } else if (!isTestMode) {
      sessionStorage.setItem('gtc_ev_seen', 'true');
      sessionStorage.setItem('gtc_ev_seen_ver', sessionStorage.getItem('gtc_ev_active_ver') || 'v1');
    }
    setShowStepModal(false);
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
    if (isPartner && receivedLetter?.fromChoiceChaos && supabase) {
      supabase.from('private_sync_store').upsert([{
        key: CLOUD_PENALTY_LETTER_KEY,
        payload: encryptSecret(JSON.stringify({ active: false, confirmedAt: Date.now(), targetUser: TARGET_NAME }))
      }], { onConflict: 'key' }).then(() => {}).catch(() => {});
    }
    if (isPartner && isChoiceChaosLockedRef.current) {
      handleConfirmChoiceChaos('시크릿 편지 열람');
    }
    if (receivedLetter.burnSec > 0) {
      setLetterBurnRemain(receivedLetter.burnSec);
    }
    try { playAudioSafe(); } catch (err) {}

    if (supabase) {
      const readIso = new Date().toISOString();
      const markReadAsync = async () => {
        try {
          let targetId = receivedLetter.id || null;
          if (!targetId) {
            const { data: latestUnread } = await supabase
              .from(tbl.letters)
              .select('id')
              .eq('recipient', TARGET_NAME)
              .eq('is_read', false)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            targetId = latestUnread?.id || null;
          }
          if (targetId) {
            await supabase
              .from(tbl.letters)
              .update({ is_read: true, read_at: readIso })
              .eq('id', targetId);
            setMailList((prev) =>
              prev.map((m) => (m.id === targetId ? { ...m, is_read: true, read_at: readIso } : m))
            );
          }
          if (liveBusChannelRef.current) {
            liveBusChannelRef.current.send({
              type: 'broadcast',
              event: 'vault_letter_read',
              payload: encBroadcast({ id: targetId, read_at: readIso, reader: TARGET_NAME, ts: Date.now() })
            }).catch(() => {});
          }
        } catch (_) {}
      };
      markReadAsync();
    }
  };

  // 자가소멸 편지 카운트다운 및 만료 시 DB 완전 삭제
  useEffect(() => {
    if (!showLetterEnvelope || envelopeState !== 'open' || letterBurnRemain <= 0) return undefined;
    const iv = setInterval(() => {
      setLetterBurnRemain((prev) => {
        if (prev <= 1) {
          clearInterval(iv);
          if (receivedLetter.id && supabase) {
            supabase.from(tbl.letters).delete().eq('id', receivedLetter.id).then(() => {});
          }
          setShowLetterEnvelope(false);
          setEnvelopeState('closed');
          setShowReplyForm(false);
          setReceivedLetter({ id: null, title: '', content: '', burnSec: 0 });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [showLetterEnvelope, envelopeState, letterBurnRemain, receivedLetter.id, tbl.letters]);

  const handleCloseEnvelope = (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (receivedLetter.burnSec && receivedLetter.id && supabase) {
      supabase.from(tbl.letters).delete().eq('id', receivedLetter.id).then(() => {});
    }
    setLetterBurnRemain(0);
    setShowLetterEnvelope(false);
    setEnvelopeState('closed');
    setShowReplyForm(false);
    receivedLetterRef.current = { id: null, title: '', content: '', sender: '', fromChoiceChaos: false };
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



  const scopedUserLogs = activityLogs.filter((log) => {
    if (logUserFilter === 'ALL') return true;
    return matchesUserPrefix(log.user_name, logUserFilter);
  });

  // 90초 이내 동일 사용자 + 동일 페이지 view 연속 중복 기록 병합 (Home 도배로 실제 페이지가 묻히는 현상 해결)
  const dedupedScopedLogs = (() => {
    const out = [];
    scopedUserLogs.forEach((lg) => {
      const prev = out[out.length - 1];
      const pg = lg.page_visited || 'home';
      const ts = lg.created_at ? new Date(lg.created_at).getTime() : 0;
      if (
        prev &&
        prev.user_name === lg.user_name &&
        (prev.page_visited || 'home') === pg &&
        prev.action_type === 'view' &&
        lg.action_type === 'view' &&
        Math.abs((prev._ts || 0) - ts) <= 90 * 1000
      ) {
        prev._repeatCount = (prev._repeatCount || 1) + 1;
      } else {
        out.push({ ...lg, _ts: ts, _repeatCount: 1 });
      }
    });
    return out;
  })();

  const monitoringSummary = (() => {
    const pageCounts = {};
    const slotCounts = { dawn: 0, morning: 0, afternoon: 0, night: 0 };
    let writeCnt = 0;
    let homeCnt = 0;
    let nonHomeCnt = 0;
    dedupedScopedLogs.forEach((lg) => {
      const pg = lg.page_visited || 'home';
      if (pg === 'home') homeCnt += 1;
      else {
        nonHomeCnt += 1;
        pageCounts[pg] = (pageCounts[pg] || 0) + 1;
      }
      if (lg.action_type === 'write') writeCnt += 1;
      if (lg.created_at) {
        const h = new Date(lg.created_at).getHours();
        if (h >= 0 && h < 6) slotCounts.dawn += 1;
        else if (h >= 6 && h < 12) slotCounts.morning += 1;
        else if (h >= 12 && h < 19) slotCounts.afternoon += 1;
        else slotCounts.night += 1;
      }
    });
    const topPages = Object.entries(pageCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const total = dedupedScopedLogs.length || 1;
    const partnerLogCount = activityLogs.filter((l) => matchesUserPrefix(l.user_name, TARGET_NAME)).length;
    const watchLogCount = WATCH_NAME ? activityLogs.filter((l) => matchesUserPrefix(l.user_name, WATCH_NAME)).length : 0;
    return { topPages, slotCounts, writeCnt, homeCnt, nonHomeCnt, totalRaw: dedupedScopedLogs.length, total, partnerLogCount, watchLogCount };
  })();

  const filteredLogs = dedupedScopedLogs.filter((log) => {
    if (logFilter === 'ALL') return true;
    if (logFilter === 'NON_HOME') return (log.page_visited || 'home') !== 'home' || log.action_type === 'write';
    if (logFilter === 'WRITE') return log.action_type === 'write';
    const content = (String(log.page_visited || '') + ' ' + String(log.action_detail || '')).toLowerCase();
    if (logFilter === '목장') return content.includes('cell') || content.includes('목장');
    if (logFilter === 'QT') return content.includes('qt') || content.includes('큐티') || content.includes('meditation');
    if (logFilter === '예배') return content.includes('sermon') || content.includes('예배') || content.includes('family') || content.includes('worship');
    if (logFilter === '간증') return content.includes('diary') || content.includes('간증') || content.includes('감사') || content.includes('thanks');
    return true;
  });

  // ★ 현재 MENU_GROUPS + 전체 서브화면 55종 한글 페이지명 완비
  const getPageName = (id) => {
    const map = {};
    (menuGroups || []).forEach((g) => {
      g.items.forEach((item) => {
        map[item.id] = item.label;
      });
    });
    const extraMap = {
      home: 'Home (홈 화면)',
      fiveSetMenu: '영적 5종 세트',
      dailyRoutine: '하루 신앙 루틴',
      meditationPilgrimage: '오늘의 묵상 여정',
      qt: '매일 큐티 (QT)',
      mcheyne: '맥체인 성경읽기',
      sermon: '예배 노트',
      pastorSermonVault: '목회자 설교 서재',
      cell: '목장 나눔',
      familySelect: '가정 예배',
      familyPrivateLogin: '가정 예배 (비공개)',
      familyPublic: '가정 예배 (공개)',
      familyPrivate: '가정 예배 (가족방)',
      bible: '365 성경통독',
      bibleReadNote: '성경 읽기 노트',
      bibleMap: '성경 지도',
      interlinear: '원어성경',
      interlinear_kids: '어린이 원어성경',
      interlinearKids: '어린이 원어성경',
      galaxy: '성경 지식 은하계',
      bibleKnowledgeGalaxy: '성경 지식 은하계',
      bibleSecondBrain: '성경 세컨드 브레인',
      bibleWiki: '성경 위키',
      bibleWikiAdvanced: '성경 위키',
      qtArchiveDetail: '큐티 심층 분석',
      sermonAnalysis: '설교 분석',
      sermonAnalytics: '설교 분석',
      sermonArchive: '설교 보관함',
      sermonArchiveAdvanced: '삶의 적용과 실천',
      applyTracker: '적용 질문 트래커',
      trainingCurriculum: '양육 커리큘럼',
      trainingSubPages: '4주 심화 워크북',
      generalNote: '자유 노트',
      board: '공동체 감사/기도',
      diary: '나의 감사/간증',
      thanksDiaryBook: '감사 다이어리 북',
      prayer: '기도 보관함',
      jericho: '여리고 땅밟기',
      jerusalem_tycoon: '예루살렘 타이쿤',
      jerusalemTycoon: '예루살렘 타이쿤',
      virtualChurch: '가상 교회',
      reelsStudio: '릴스 스튜디오',
      haesungNextGen: '교회학교 통합 허브',
      haesungPlatform: '해성유치부 포탈',
      juboStudio: '주보 스튜디오',
      haesungCurriculum: '하나바이블 공과',
      haesungParentReport: '학부모 알림장',
      kindergartenAttendance: '유치부 출석부',
      christmasInvite: '모바일 초청장',
      haesungWorshipLive: '예배 자막·송출',
      haesungMusicStudio: '뮤직·VJ 스튜디오',
      haesungAdminHub: '회의록·일정·보고선',
      haesungLounge: '학생·청년 라운지',
      youthCurriculum: '청소년 공과',
      adminConsole: '관리자 페이지',
      guidebook: '가이드북',
      appGuidebook: '가이드북',
      directChannel: '1:1 다이렉트 채널',
      sys_pulse: '실시간 응답',
      가정예배: '가정 예배',
      목장나눔: '목장 나눔',
      '감사/간증': '나의 감사/간증'
    };
    return extraMap[id] || map[id] || id || '알 수 없는 화면';
  };

  const showAmbient = isPrivileged && (featureFlags.ambient_glow || (activeTest === 'ambient_glow' && isOwner));
  const showAurora = isPrivileged && (featureFlags.aurora || (activeTest === 'aurora' && isOwner));
  const showHeartShower = isPrivileged && (featureFlags.heart_shower || (activeTest === 'heart_shower' && isOwner));
  const showLoveTemp = isPrivileged && !dismissedOverlays.love_temp && (featureFlags.love_temp || (activeTest === 'love_temp' && isOwner));
  const showVoiceMsg = isPrivileged && !dismissedOverlays.voice_msg && (featureFlags.voice_msg || (activeTest === 'voice_msg' && isOwner));
  const showChatTriggerFloating = isPrivileged && (featureFlags.next_action_chat || (activeTest === 'next_action_chat' && isOwner));



  const MOOD_ITEMS = [
    {
      key: 'next_action_chat',
      title: '1:1 다이렉트 채널 바로가기 표시',
      desc: `ON 시 상대방 화면에 바로가기 버튼이 표시되고 OFF 시 즉시 사라집니다.`,
      type: 'chat_gate'
    },
    { key: 'heart_shower', title: '플로팅 아이콘 효과', desc: '화면 전체 애니메이션 효과', type: 'simple' },
    { key: 'love_temp', title: '상단 상태 배지 표시', desc: '터치 시 실시간 응답을 보내는 상태 배지', type: 'simple' },
    { key: 'time_capsule', title: '예약 메시지 팝업', desc: `지정한 시간에 예약 메시지가 자동 표시됩니다.`, type: 'capsule' },
    { key: 'voice_msg', title: '음성 파일 플레이어', desc: '오디오 URL 연결 및 재생', type: 'input', inputKey: 'voice_url', placeholder: '오디오 파일 URL...' },
    { key: 'ambient_glow', title: '화면 테두리 글로우 효과', desc: '은은한 외곽 조명 효과', type: 'simple' },
    { key: 'acoustic', title: '배경 음악 (BGM)', desc: '배경 오디오 재생', type: 'simple' },
    { key: 'haptic_heartbeat', title: '하단 진동 알림 카드', desc: '진동 패턴과 함께 하단 카드 표시', type: 'input', inputKey: 'heartbeat', placeholder: '알림 문구...' },
    { key: 'sleep_mode', title: '전체 화면 야간 안내', desc: '전체 화면 다크 오버레이 표시', type: 'input', inputKey: 'sleep_mode', placeholder: '야간 안내 문구...' },
    { key: 'shelter_trigger', title: '하단 고정 배너', desc: `하단 응원 배너 표시`, type: 'input', inputKey: 'shelter', placeholder: '위로 멘트...' },
    { key: 'idle', title: '상단 고정 배너', desc: `상단 안내 배너 표시`, type: 'input', inputKey: 'idle', placeholder: '상단 배너 문구...' }
  ];

  const AURORA_PRESET_ITEMS = [
    { id: 'eros', title: '버건디 & 크림슨', desc: '깊은 와인 톤 배경', colors: 'from-rose-900 via-rose-600 to-amber-700' },
    { id: 'amber', title: '앰버 & 웜 골드', desc: '따뜻한 골드 톤 배경', colors: 'from-amber-700 via-amber-500 to-yellow-600' },
    { id: 'mystic', title: '에메랄드 & 퍼플', desc: '차분한 블루·퍼플 톤 배경', colors: 'from-emerald-600 via-purple-700 to-indigo-800' },
    { id: 'softRose', title: '소프트 로즈 & 피치', desc: '부드러운 파스텔 톤 배경', colors: 'from-rose-400 via-pink-400 to-orange-300' }
  ];
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

  if (!isPrivileged) return null;

  const consoleContent = (
    <>
      {/* 인증된 세션에만 미션 수신 모달 마운트 */}
      {isPrivileged && <StatusOverlay liveBusChannelRef={liveBusChannelRef} />}
      {isPrivileged && smSession?.isActive && (
        <Suspense fallback={null}>
          <SecretSMPlay
            smSession={smSession}
            onUpdateSmSession={updateSmSession}
            liveBusChannelRef={liveBusChannelRef}
            onOpenDirectChannel={() => {
              if (isPartner && !isSmMission1Cleared) {
                alert('🔒 [시크릿채팅 잠금] SM 플레이 1번 미션을 먼저 클리어해야 시크릿채팅에 진입할 수 있습니다.');
                return;
              }
              setShowAdminModal(false);
              setActiveScreen('directChannel');
            }}
          />
        </Suspense>
      )}
      {/* 🕶️ 백그라운드 1: 화면 테두리 펄스 */}
      {isUxReceiver && borderPulse && (
        <div
          className="fixed inset-0 pointer-events-none z-[100002] animate-pulse"
          style={{ boxShadow: 'inset 0 0 42px rgba(225, 29, 72, 0.85), inset 0 0 12px rgba(244, 63, 94, 0.95)' }}
        />
      )}

      {/* 🕶️ 백그라운드 2: 상시 마이크로 카운트다운 칩 */}
      {isUxReceiver && uxConfig.countdownEnabled && (
        <div
          onClick={() => sendSyncSignal(`⏱️ ${TARGET_NAME}가 [${uxConfig.countdownLabel}] 카운트다운을 터치했습니다.`)}
          className="fixed top-2 left-1/2 -translate-x-1/2 z-[99985] px-3 py-1 rounded-full bg-slate-950/90 border border-rose-500/45 text-white text-[10.5px] font-mono font-bold flex items-center gap-1.5 shadow-lg cursor-pointer select-none"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
          <span className="text-rose-300">{countdownStr}</span>
          <span className="text-white/40">·</span>
          <span className="font-sans text-slate-200 max-w-[160px] truncate">{uxConfig.countdownLabel}</span>
        </div>
      )}

      {/* 🕶️ 백그라운드 3: 키워드 감지 배너 */}
      {isUxReceiver && inlineBannerMsg && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[100003] max-w-[90vw] px-4 py-2 rounded-full bg-black/90 border border-rose-500/50 text-rose-200 text-[12px] font-bold shadow-2xl backdrop-blur-md pointer-events-none animate-fade-in">
          {inlineBannerMsg}
        </div>
      )}
      {/* 💓 전용 실시간 실시간 알림(알림) 교감 토스트 (모바일 가로 넘침 방지) */}
      {isPrivileged && syncToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[100001] max-w-[92vw] px-4 py-2.5 rounded-2xl sm:rounded-full bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 text-white text-[12px] font-black shadow-[0_0_30px_rgba(244,63,94,0.8)] border border-rose-300/50 flex items-center gap-2 animate-bounce select-none pointer-events-none text-center">
          <span className="text-base shrink-0">💓</span>
          <span className="break-keep leading-snug">{syncToast}</span>
        </div>
      )}

      {activeTest && isOwner && (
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

      {/* 🌟 오버레이 알림 컴포넌트 */}
      {isPrivileged && !dismissedOverlays.haptic_heartbeat && (featureFlags.haptic_heartbeat || (activeTest === 'haptic_heartbeat' && isOwner)) && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-[99990] w-[92%] max-w-[370px] p-4 rounded-3xl bg-slate-900/95 border border-rose-500/50 backdrop-blur-2xl shadow-[0_10px_35px_rgba(244,63,94,0.4)] text-white flex flex-col gap-2.5 animate-fade-in-up select-none pointer-events-auto">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 flex items-center justify-center text-xl shrink-0 animate-pulse">
              💓
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-black text-rose-400 block tracking-widest uppercase">LIVE SIGNAL</span>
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
              sendSyncSignal(`💓 ${TARGET_NAME}가 ${MY_NAME}의 실시간 알림에 응답했습니다!`);
              setDismissedOverlays(prev => ({ ...prev, haptic_heartbeat: true }));
            }}
            className="w-full py-1.5 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-200 text-[11px] font-black cursor-pointer transition-all"
          >
            확인 응답 보내기
          </button>
        </div>
      )}

      {isPrivileged && (featureFlags.sleep_mode || (activeTest === 'sleep_mode' && isOwner)) && (
        <div
          onClick={() => {
            if (activeTest === 'sleep_mode') handleStopTest();
            else {
              sendSyncSignal(`🌙 ${TARGET_NAME}가 ${MY_NAME} 화면 알림을 확인했습니다.`);
              setFeatureFlags(prev => ({ ...prev, sleep_mode: false }));
            }
          }}
          className="fixed inset-0 z-[99992] bg-[#0A0D14]/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in cursor-pointer pointer-events-auto"
        >
          <div className="w-14 h-14 rounded-full bg-rose-500/10 flex items-center justify-center mb-5 shadow-[0_0_30px_rgba(244,63,94,0.3)]">
            <span className="text-2xl">🌙</span>
          </div>
          <h3 className="text-[18px] font-black text-white mb-2">야간 안내 화면</h3>
          <p className="text-[14.5px] font-bold leading-[1.85] text-slate-200 whitespace-pre-wrap max-w-xs break-keep">
            {customTexts.sleep_mode}
          </p>
          <span className="mt-8 text-[11px] text-rose-300 bg-rose-500/15 px-4 py-1.5 rounded-full border border-rose-500/30 pointer-events-none font-bold">
            화면을 터치하여 닫기
          </span>
        </div>
      )}

      {isPrivileged && !dismissedOverlays.shelter_trigger && (featureFlags.shelter_trigger || (activeTest === 'shelter_trigger' && isOwner)) && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[99990] w-[92%] max-w-[380px] p-4 rounded-3xl bg-gradient-to-r from-rose-950/95 via-slate-900/95 to-rose-950/95 border border-rose-500/40 backdrop-blur-2xl shadow-[0_10px_35px_rgba(244,63,94,0.35)] text-white flex flex-col gap-2.5 animate-fade-in-up select-none pointer-events-auto">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 flex items-center justify-center text-xl shrink-0">
              🫂
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-black text-rose-300 tracking-widest uppercase">QUICK NOTICE</span>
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
              sendSyncSignal(`🫂 ${TARGET_NAME}가 ${MY_NAME} 알림에 응답했습니다!`);
              setDismissedOverlays(prev => ({ ...prev, shelter_trigger: true }));
            }}
            className="w-full py-1.5 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-200 text-[11px] font-black cursor-pointer transition-all"
          >
            확인 응답 보내기
          </button>
        </div>
      )}

      {isPrivileged && !dismissedOverlays.idle && (featureFlags.idle || (activeTest === 'idle' && isOwner)) && (
        <div className="fixed inset-x-4 top-20 z-[99990] max-w-sm mx-auto p-4 rounded-3xl bg-slate-900/95 border border-rose-400/40 backdrop-blur-2xl shadow-[0_8px_30px_rgba(244,63,94,0.3)] text-white flex items-center justify-between gap-3 animate-fade-in select-none pointer-events-auto">
          <span className="text-xl shrink-0">🔥</span>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-black text-rose-300 tracking-widest uppercase">FOCUS NOTICE</span>
            <p className="text-[12.5px] font-bold text-slate-100 mt-0.5 leading-snug break-keep">
              {customTexts.idle}
            </p>
          </div>
          <button
            onClick={() => {
              sendSyncSignal(`💋 ${TARGET_NAME}가 응답했습니다!`);
              setDismissedOverlays(prev => ({ ...prev, idle: true }));
            }}
            className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[10.5px] font-black shrink-0 cursor-pointer"
          >
            확인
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

      {/* 🌸 [v6 한시적 시크릿 편지 초대장] 모하나 앱 상단 분홍색 라인 팝업 (클릭 시 무비번 입장 -> 전체화면 편지 -> 승낙/거절 · 만료 시 자동 휘발!) */}
      {isPartner && isTimedInviteWindowActive && !showPartnerConsole && (
        <div className="fixed top-2 sm:top-3 inset-x-3 z-[99998] flex justify-center pointer-events-none animate-fade-in">
          <button
            type="button"
            onClick={() => {
              setPartnerInviteBypass(true);
              setShowPartnerConsole(true);
            }}
            className="pointer-events-auto w-full max-w-[460px] px-4 py-2.5 rounded-full bg-gradient-to-r from-[#FF85B3] via-[#EC4899] to-[#D6336C] hover:brightness-105 text-white border border-white/45 shadow-[0_8px_28px_rgba(236,72,153,0.45)] flex items-center justify-between gap-2.5 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping shrink-0" />
              <span className="text-[13px] font-black tracking-tight truncate">
                💌 {timedInvite?.bannerText || `${MY_NAME}이 보낸 편지`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-0.5 rounded-full bg-black/20 font-mono text-[10px] font-bold">
                {formatInviteRemain(timedInviteRemainMs)}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white text-[#C2255C] text-[10.5px] font-black shadow-2xs">
                {timedInvitePhase === 'accepted_live' ? '다시 입장 →' : '열기 →'}
              </span>
            </div>
          </button>
        </div>
      )}

      {/* 🌙 [v7 00시 10분 한정] 인생을 모하나에게 맡긴다 랜덤 이벤트 상단 배너 (오너 활성화 시에만 노출!) */}
      {isPartner && midnightWindowStatus.active && !showPartnerConsole && !isTimedInviteWindowActive && (
        <div className="fixed top-2 sm:top-3 inset-x-3 z-[99997] flex justify-center pointer-events-none animate-fade-in">
          <button
            type="button"
            onClick={() => {
              setMidnightBypass(true);
              setShowPartnerConsole(true);
            }}
            className="pointer-events-auto w-full max-w-[470px] px-4 py-2.5 rounded-full bg-gradient-to-r from-[#4C1D95] via-[#9D174D] to-[#DB2777] hover:brightness-110 text-white border border-pink-200/45 shadow-[0_8px_30px_rgba(157,23,77,0.5)] flex items-center justify-between gap-2.5 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[15px] animate-pulse shrink-0">{midnightWindowStatus.pickedEvent?.icon || '🌙'}</span>
              <span className="text-[12.5px] font-black tracking-tight truncate">
                00시 랜덤 · {midnightWindowStatus.pickedEvent?.title || '인생을 모하나에게 맡긴다'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-0.5 rounded-full bg-black/30 font-mono text-[10px] font-bold">
                {formatInviteRemain(midnightWindowStatus.remainMs)}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white text-[#9D174D] text-[10.5px] font-black">
                열기 →
              </span>
            </div>
          </button>
        </div>
      )}

      {/* 💕 [v7 동시접속자 감지] 오너와 모하나가 같은 시간 접속 중일 때 모하나 앱 하단에 은은한 배지 -> 클릭 시 대화창 인도! */}
      {isPartner && ownerBusOnline && isPresenceBadgeAllowed && !showPartnerConsole && !presencePillDismissed && (
        <div className="fixed bottom-20 right-3 sm:right-4 z-[99991] pointer-events-auto animate-fade-in">
          <button
            type="button"
            onClick={() => setShowPresenceChatModal(true)}
            className="flex items-center gap-2 pl-3 pr-3.5 py-2 rounded-full bg-white/95 dark:bg-slate-900/95 border border-pink-300/80 dark:border-pink-400/50 shadow-[0_8px_24px_rgba(236,72,153,0.32)] backdrop-blur-xl cursor-pointer active:scale-95 transition-all"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-pink-500" />
            </span>
            <span className="text-[11.5px] font-black text-[#8A1C4A] dark:text-pink-200 whitespace-nowrap">
              지금 함께 접속 중 · 1
            </span>
          </button>
        </div>
      )}

      {/* 💬 동시접속 클릭 시 1:1 대화 유도 모달 */}
      {isPartner && showPresenceChatModal && ownerBusOnline && isPresenceBadgeAllowed && (
        <div
          onClick={() => setShowPresenceChatModal(false)}
          className="fixed inset-0 z-[100050] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-[28px] bg-gradient-to-b from-[#FFF5F9] to-white border-2 border-[#F5C2D7] shadow-[0_24px_60px_rgba(214,51,108,0.28)] p-6 text-center space-y-4 text-[#3B1326]"
          >
            <div className="w-13 h-13 mx-auto rounded-2xl bg-gradient-to-br from-[#FF85B3] via-[#EC4899] to-[#D6336C] text-white flex items-center justify-center text-[24px] shadow-md">
              💬
            </div>
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pink-100 text-[#C2255C] text-[10.5px] font-black">
                <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse" />
                {MY_NAME}님 지금 접속 중
              </div>
              <h3 className="text-[17px] font-black leading-snug break-keep">
                지금 {MY_NAME}님도 이 공간에 들어와 있어요.<br />1:1 대화를 걸어볼까요?
              </h3>
              <p className="text-[12px] text-[#8C3B5E] leading-relaxed break-keep">
                대화 걸러 가기를 누르면 둘만의 암호화 1:1 대화창으로 바로 이동해요.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPresenceChatModal(false)}
                className="py-3 px-3 rounded-2xl bg-white hover:bg-[#FFF0F6] border border-[#EBC2D4] text-[#7A284B] text-[12.5px] font-black cursor-pointer"
              >
                조용히 둘러보기
              </button>
              <button
                type="button"
                onClick={handlePartnerStartPresenceChat}
                className="py-3 px-3 rounded-2xl bg-gradient-to-r from-[#FF85B3] via-[#EC4899] to-[#D6336C] text-white text-[12.5px] font-black shadow-md cursor-pointer active:scale-[0.98]"
              >
                💬 대화 걸러 가기
              </button>
            </div>
            <button
              type="button"
              onClick={() => { setShowPresenceChatModal(false); setPresencePillDismissed(true); }}
              className="text-[10.5px] font-bold text-[#B86A8C] hover:underline cursor-pointer"
            >
              오늘 이 알림 숨기기
            </button>
          </div>
        </div>
      )}

      {showLoveTemp && (
        <div
          onClick={() => sendSyncSignal(`🌡️ 상태 지수가 ${dynamicTemp}℃로 업데이트되었습니다!`)}
          title="터치하면 1:1 온도가 올라가며 상대방에게 신호를 보냅니다"
          className="fixed top-16 right-3 sm:right-4 z-[99990] max-w-[90vw] flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-900/90 border border-rose-500/50 backdrop-blur-xl shadow-[0_4px_20px_rgba(244,63,94,0.4)] animate-fade-in pointer-events-auto select-none cursor-pointer active:scale-95 transition-transform"
        >
          <span className="text-base animate-bounce shrink-0">🌡️</span>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black text-rose-300 tracking-wider truncate">실시간 상태 (터치)</span>
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
            </div>
            <span className="text-[12px] font-black text-white truncate">
              {dynamicTemp.toFixed(1)}℃ <span className="text-amber-400 font-black text-[11px]">(활성)</span>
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
              <span className="truncate">{MY_NAME} 님의 음성 메시지</span>
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping shrink-0" />
            </div>
            <p className="text-[11px] text-slate-300 truncate mt-0.5">
              {customTexts.voice_url ? '터치하여 오디오를 재생하세요' : '음성 메시지가 도착했습니다.'}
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
                <span className="text-[13px] font-black text-rose-300 uppercase tracking-wider truncate">예약 메시지 도착</span>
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
                const doneMap = getEncLocal('gtc_cfg_sched_done_e', {}, true) || {}; setEncLocal('gtc_cfg_sched_done_e', { ...doneMap, [customTexts.capsule_time || 'instant']: true });
                sendSyncSignal(`💌 ${TARGET_NAME}가 ${MY_NAME} 예약 메시지를 확인했습니다!`);
              }}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 text-white font-black text-[13px] shadow-[0_0_20px_rgba(244,63,94,0.4)] active:scale-95 transition-all cursor-pointer text-center"
            >
              확인 완료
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
            onClick={activateQuickHide}
            title="주변에 사람이 있을 때 현재 오버레이를 즉시 숨깁니다"
            className="w-9 h-9 rounded-full bg-slate-900/90 hover:bg-black text-slate-300 border border-white/15 flex items-center justify-center text-xs shadow-lg cursor-pointer active:scale-95 shrink-0"
          >
            🛡️
          </button>
          <button
            onClick={() => {
              if (navigator.vibrate) navigator.vibrate([100, 150, 100, 300]);
              setActiveScreen('directChannel');
              if (window.innerWidth < 768) setIsSidebarOpen(false);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900/95 hover:bg-black text-white backdrop-blur-xl border border-rose-500/50 shadow-[0_4px_25px_rgba(244,63,94,0.5)] active:scale-95 transition-all cursor-pointer group"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_10px_rgba(244,63,94,0.9)] shrink-0" />
            <span className="text-[12.5px] font-black tracking-tight text-slate-100 group-hover:text-white whitespace-nowrap">
              {isOwner ? '💬 다이렉트 채널 입장' : `${MY_NAME} 다이렉트 채널`}
            </span>
          </button>
        </div>
      )}

      {/* 미션 수신 플로팅 뱃지 */}
      {isPartner && isMissionActive && (
        <div className="fixed bottom-24 right-4 z-[9996] animate-bounce pointer-events-auto">
          <button
            onClick={() => {
              if (navigator.vibrate) navigator.vibrate([100, 100, 100]);
              window.dispatchEvent(new Event('gtc_sys_open_overlay'));
            }}
            className="flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-rose-700 to-red-700 text-white backdrop-blur-xl border border-red-400 shadow-[0_0_30px_rgba(225,29,72,0.8)] cursor-pointer"
          >
            <span className="text-[16px]">🔥</span>
            <span className="text-[13px] font-black tracking-widest text-white whitespace-nowrap">
              새 알림 도착 (터치)
            </span>
          </button>
        </div>
      )}

      {showPinPrompt && isOwner && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[250] flex items-center justify-center p-4 w-full h-full">
          <div className={`w-full max-w-[348px] rounded-[24px] p-6 shadow-2xl backdrop-blur-2xl border ${isDark ? 'bg-[#1C1C1E]/95 border-white/10' : 'bg-white/95 border-white/60'}`}>
            <div className="flex items-center justify-center gap-1.5 mb-1.5">
              <span className={`w-2 h-2 rounded-full ${pinGuard.isLocked ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'}`} />
              <h3 className={`text-[16px] font-black text-center ${ui.textPrimary}`}>시스템 유지보수 인증</h3>
            </div>
            <p className={`text-[12px] text-center mb-4 font-medium ${ui.textSecondary}`}>
              {pinGuard.isLocked
                ? `보안 잠금 활성화됨 · ${pinGuard.remainSec}초 후 재시도`
                : '서버 검증 PIN을 입력해주세요 (3회 오류 시 자동 잠금)'}
            </p>

            {pinGuard.isLocked ? (
              <div className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-center space-y-1">
                <div className="text-[12px] font-black text-rose-400">🔒 브루트포스 차단 잠금</div>
                <div className="text-[22px] font-mono font-black text-rose-300 tabular-nums">
                  {Math.floor(pinGuard.remainSec / 60)}:{String(pinGuard.remainSec % 60).padStart(2, '0')}
                </div>
                <div className="text-[10.5px] text-rose-200/80">누적 실패 {pinGuard.fails}회 · 감사 로그에 기록되었습니다</div>
              </div>
            ) : (
              <input
                type="password"
                inputMode="numeric"
                value={pinInput}
                disabled={pinVerifying}
                onChange={e => {
                  setPinInput(e.target.value);
                  if (pinErrorMsg) setPinErrorMsg('');
                }}
                onKeyDown={e => e.key === 'Enter' && verifyPin()}
                className={`w-full text-center tracking-[0.4em] text-lg py-3 rounded-xl mb-3 outline-none border transition-all ${
                  pinErrorMsg
                    ? 'border-rose-500 bg-rose-500/10 text-rose-400'
                    : isDark
                    ? 'bg-black/30 border-white/10 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
                autoFocus
              />
            )}

            {pinErrorMsg && !pinGuard.isLocked && (
              <p className="text-[11.5px] font-bold text-rose-400 text-center mb-3">{pinErrorMsg}</p>
            )}

            <div className="flex gap-2 w-full">
              <button
                onClick={() => { setShowPinPrompt(false); setPinInput(''); setPinErrorMsg(''); }}
                className={`flex-1 py-3 rounded-xl font-bold text-[13px] transition-colors border cursor-pointer ${isDark ? 'border-white/10 bg-white/5 text-white hover:bg-white/10' : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
              >
                취소
              </button>
              <button
                disabled={pinGuard.isLocked || pinVerifying}
                onClick={verifyPin}
                className="flex-1 py-3 rounded-xl bg-slate-800 dark:bg-white text-white dark:text-slate-900 font-black text-[13px] shadow-sm transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {pinVerifying ? '검증 중...' : pinGuard.isLocked ? '잠금됨' : '확인'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🎭 듀레스(가짜 위장) PIN 전용 유지보수/성경 통독 통계 위장 모달 */}
      {showDuressDecoy && isOwner && (
        <div
          style={{ colorScheme: 'light' }}
          className="fixed inset-0 z-[260] bg-slate-100/95 backdrop-blur-md flex items-center justify-center p-4 select-none animate-fade-in"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-5 text-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <h3 className="text-[15px] font-black text-slate-900">시스템 유지보수 · 성경 통독 통계</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDuressDecoy(false)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10.5px] text-slate-500 font-bold">DB 연결</div>
                <div className="text-[14px] font-mono font-black text-emerald-600 mt-0.5">NORMAL</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10.5px] text-slate-500 font-bold">캐시 용량</div>
                <div className="text-[14px] font-mono font-black text-slate-800 mt-0.5">1.4 MB</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10.5px] text-slate-500 font-bold">통독 진도</div>
                <div className="text-[14px] font-mono font-black text-indigo-600 mt-0.5">94.2%</div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 space-y-1 text-[12px]">
              <div className="font-black text-emerald-800">📖 오늘의 맥체인 통독 안내</div>
              <p className="text-slate-600 leading-relaxed">
                구약 · 신약 본문 동기화 및 로컬 폰트 캐시 무결성 점검이 정상 완료되었습니다. 이상 항목 0건.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowDuressDecoy(false);
                setActiveScreen('bible');
              }}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[12.5px] cursor-pointer"
            >
              확인 및 성경 본문으로 이동
            </button>
          </div>
        </div>
      )}

      {/* 🔥 실시간 제어 센터 모달 */}
      {showAdminModal && isOwner && (
        <div
          style={{ colorScheme: 'dark' }}
          className="fixed inset-0 bg-[#0F172A]/95 backdrop-blur-2xl z-[200] flex items-center justify-center p-0 pointer-events-auto select-none animate-fade-in w-full h-[100dvh]"
        >
          <div className="relative w-full h-full md:h-[94vh] md:max-w-[1440px] md:rounded-[28px] bg-[#111827]/90 shadow-[0_0_60px_rgba(0,0,0,0.65)] md:border md:border-white/10 overflow-hidden flex flex-col">

            <div className="shrink-0 px-3.5 sm:px-8 py-3 sm:py-4 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 relative z-10 bg-transparent">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-sm ${partnerActivity?.isOnline ? 'bg-rose-500 animate-pulse shadow-[0_0_12px_rgba(244,63,94,0.9)]' : 'bg-slate-500'}`} />
                  <span className="text-[14px] sm:text-[17px] font-black tracking-wider text-white uppercase truncate">
                    System Console : 실시간 제어 센터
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
                  onClick={() => setAdminTab('nakjang')}
                  title="낙장불입 모드 제어 페이지로 이동"
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 shadow-sm cursor-pointer transition-all shrink-0 border ${
                    isNakjangLocked
                      ? 'bg-red-700 border-red-400 text-white animate-pulse'
                      : nakjangState?.armed
                      ? 'bg-rose-600 border-rose-400 text-white'
                      : 'bg-white/10 border-white/15 text-rose-200 hover:bg-white/20'
                  }`}
                >
                  {isNakjangLocked ? `🔒 낙장불입 ${nakjangRemainLabel}` : nakjangState?.armed ? '🔥 낙장불입 ON' : '🔥 낙장불입'}
                </button>
{!isChoiceChaosLocked && (
                <button
                  onClick={handleMasterRevokeAll}
                  title={isNakjangLocked ? `낙장불입 잠금 중 (${nakjangRemainLabel})` : '상대방 화면의 활성화된 모든 항목을 한 번에 즉시 회수합니다'}
                  className={`px-2.5 py-1.5 rounded-xl text-white text-[11px] font-black flex items-center gap-1 shadow-sm transition-all shrink-0 ${
                    isNakjangLocked ? 'bg-zinc-700 opacity-50 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-500 cursor-pointer active:scale-95'
                  }`}
                >
                  {isNakjangLocked ? '🔒 회수 잠금' : '🚨 전체 즉시회수'}
                </button>
                )}
                <button
                  onClick={activateQuickHide}
                  title="주변에 누가 왔을 때 즉시 성경 화면으로 위장합니다"
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-black flex items-center gap-1 border border-white/10 cursor-pointer shrink-0"
                >
                  🛡️ 화면 전환
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminModal(false);
                    setShowPartnerConsole(true);
                  }}
                  title={`${TARGET_NAME} 전용 시크릿제어센터 화면으로 즉시 전환해 구성 점검 및 실시간 동기화 수정`}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-500 hover:brightness-110 text-white text-[11px] font-black flex items-center gap-1 shadow-sm cursor-pointer active:scale-95 transition-all shrink-0 border border-pink-300/40"
                >
                  🌸 {TARGET_NAME} 화면 전환
                </button>
                <button
                  onClick={() => {
                    setShowAdminModal(false);
                    setActiveScreen('directChannel');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black flex items-center gap-1 shadow-sm cursor-pointer active:scale-95 transition-all shrink-0"
                >
                  💬 다이렉트 채널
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
                    <IconKey /> 제어 센터 PIN 재설정
                  </span>
                  <span className="text-[11px] text-slate-300">현재 PIN 검증 후 새로운 4자리 이상 PIN을 설정합니다.</span>
                  {pinChangeMsg && <span className="text-[11px] font-bold text-amber-300">{pinChangeMsg}</span>}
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
                { id: 'nakjang', label: isNakjangLocked ? `🔒 낙장불입 (${nakjangRemainLabel})` : nakjangState?.armed ? '🔥 낙장불입 ●' : '🔥 낙장불입' },
                { id: 'deck', label: '🎛️ 라이브 관제 데크' },
                { id: 'orchestration', label: '🔥 테마 & 효과 설정' },
                { id: 'mailbox', label: '💌 1:1 메시지 보관함' },
                { id: 'timedInvite', label: `🌸 한시적 초대${isTimedInviteWindowActive ? ' ●' : timedInvitePhase === 'scheduled' ? ' ⏳' : ''}` },
                { id: 'event', label: '💍 5단계 카드 이벤트' },
                { id: 'monitoring', label: '📡 실시간 접속 현황' },
                { id: 'presetStudio', label: '🔥 프리셋 스튜디오' },
                { id: 'smPlay', label: `⛓️ SM 플레이${smSession?.isActive ? ' ●' : ''}` },
                { id: 'album', label: '📸 시크릿 사진첩' },
                { id: 'security', label: `🛡️ 보안·감사 (${secScan.score}점)` }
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

              {/* [TAB -1] 🔥 낙장불입 (No-Take-Backs) 메인 의탁 페이지 */}
              {adminTab === 'nakjang' && (
                <div className="space-y-5 w-full max-w-3xl mx-auto animate-fade-in-up">
                  <div className={`p-6 sm:p-8 rounded-[28px] border-2 text-center space-y-6 transition-all ${
                    isNakjangLocked
                      ? 'bg-gradient-to-b from-red-950/90 via-[#160408] to-black border-red-500 shadow-[0_0_60px_rgba(239,68,68,0.45)]'
                      : nakjangState?.armed
                      ? 'bg-gradient-to-b from-rose-950/85 via-[#14050A] to-black border-rose-500 shadow-[0_0_45px_rgba(244,63,94,0.35)]'
                      : 'bg-gradient-to-b from-slate-900/90 via-[#0E1118] to-black border-white/15'
                  }`}>
                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-300 text-[10.5px] font-mono font-black tracking-widest uppercase">
                        POINT OF NO RETURN · 24H ESCALATION (×2)
                      </span>
                      <h2 className="text-[24px] sm:text-[30px] font-black text-white tracking-tight">
                        🔥 낙장불입 (落張不入)
                      </h2>
                      <p className="text-[13px] sm:text-[14px] text-rose-200/90 leading-relaxed break-keep max-w-xl mx-auto">
                        내 인생과 오늘의 모든 선택을 운과 오로지 <b>{TARGET_NAME}</b>에게 의탁합니다.<br />
                        이 버튼이 켜진 상태에서 미션 · SM 플레이 · 5단계 이벤트 · 편지를 발송하면<br />
                        <b>기본 3시간(24시간 내 누적 시 2배씩 6h → 12h → 24h)</b> 동안 모든 회수 및 OFF가 원천 봉인됩니다.
                      </p>
                    </div>

                    {/* 초대형 메인 의탁 버튼: 누르면 즉시 봉인 실행! */}
                    <div className="py-2 flex flex-col items-center justify-center gap-3">
                      <button
                        type="button"
                        disabled={isNakjangLocked}
                        onClick={async () => {
                          if (isNakjangLocked) return;
                          if (!window.confirm(`🔥 [낙장불입]을 지금 즉시 실행(봉인)하시겠습니까?\n\n확인하는 순간부터 ${nextNakjangHrs}시간 동안 모든 메뉴의 회수 · OFF · Kill-Switch가 원천 차단되며, 24시간 내 추가 발송 시 2배씩(${nextNakjangHrs * 2}시간) 늘어납니다.`)) return;
                          await triggerNakjangLock('낙장불입 즉시 봉인 실행', true);
                          if (navigator.vibrate) try { navigator.vibrate([120, 60, 220]); } catch (_) {}
                        }}
                        className={`w-full max-w-md min-h-[92px] sm:min-h-[108px] px-6 py-5 rounded-3xl border-2 font-black transition-all flex flex-col items-center justify-center gap-1.5 ${
                          isNakjangLocked
                            ? 'bg-red-950/80 border-red-500 text-white cursor-not-allowed shadow-[0_0_40px_rgba(239,68,68,0.55)]'
                            : nakjangState?.armed
                            ? 'bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 border-rose-300 text-white cursor-pointer active:scale-95 shadow-[0_0_45px_rgba(244,63,94,0.65)]'
                            : 'bg-white/10 hover:bg-rose-600/30 border-white/25 hover:border-rose-400 text-white cursor-pointer active:scale-95'
                        }`}
                      >
                        {isNakjangLocked ? (
                          <>
                            <span className="text-[12px] font-mono text-red-300 tracking-widest uppercase animate-pulse">
                              🔒 회수 완전 봉인 중 (해제 불가)
                            </span>
                            <span className="text-[32px] sm:text-[38px] font-mono tracking-wider leading-none">
                              {nakjangRemainLabel}
                            </span>
                            <span className="text-[11px] text-rose-200/85">
                              최근 발동: {nakjangState.lastAction || '시크릿 발송'} ({nakjangState.lastDurationHrs || 3}시간 잠금)
                            </span>
                          </>
                        ) : nakjangState?.armed ? (
                          <>
                            <span className="text-[20px] sm:text-[23px]">🔥 낙장불입 ON (의탁 대기 중)</span>
                            <span className="text-[12px] font-bold text-rose-100">
                              지금 발송 시 즉시 {nextNakjangHrs}시간 동안 회수/OFF 완전 봉인 · (탭하여 OFF)
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-[20px] sm:text-[23px]">🔥 낙장불입 켜기 (운과 {TARGET_NAME}에게 의탁)</span>
                            <span className="text-[12px] font-medium text-slate-300">
                              장난 발송 원천 차단 · 다음 발송 시 {nextNakjangHrs}시간 잠금 예정
                            </span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* ⛓️ SM 미션 클리어 게이트 (1번 클리어 → 모하나 5회 탭 시크릿채팅 | 3번 클리어 → 낙장불입 해제 활성화!) */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-red-950/90 via-[#17060C] to-black border-2 border-amber-400/70 text-left space-y-3 shadow-[0_0_35px_rgba(245,158,11,0.28)]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-black text-amber-300">
                          ⛓️ SM 미션 클리어 연동 게이트 (실수 진입 100% 방어)
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full font-mono text-[10.5px] font-black ${isSmMission3Cleared ? 'bg-emerald-500 text-slate-950' : 'bg-red-600 text-white animate-pulse'}`}>
                          클리어 {Math.min(3, smActiveClearedCount)} / 3
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className={`p-3 rounded-xl border ${isSmMission1Cleared ? 'bg-emerald-950/50 border-emerald-400/60' : 'bg-black/50 border-white/10'}`}>
                          <div className="flex items-center justify-between text-[11px] font-black">
                            <span className={isSmMission1Cleared ? 'text-emerald-300' : 'text-slate-300'}>GATE 1 · 미션 1번 클리어</span>
                            <span className="font-mono">{isSmMission1Cleared ? '🔓 개방됨' : '🔒 차단됨'}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-1 break-keep">
                            클리어 시 <b>{TARGET_NAME}</b> 앱 어디서든 <b>교회 아이콘 5회 클릭</b>으로 시크릿채팅 무조건 진입 (미클리어 시 절대 불가)
                          </p>
                        </div>
                        <div className={`p-3 rounded-xl border ${isSmMission3Cleared ? 'bg-emerald-950/50 border-emerald-400/60' : 'bg-black/50 border-white/10'}`}>
                          <div className="flex items-center justify-between text-[11px] font-black">
                            <span className={isSmMission3Cleared ? 'text-emerald-300' : 'text-rose-300'}>GATE 2 · 미션 3번 클리어</span>
                            <span className="font-mono">{isSmMission3Cleared ? '🔓 해제 가능' : `🔒 ${Math.min(3, smActiveClearedCount)}/3`}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-1 break-keep">
                            SM 스타트가 아닌 <b>미션 3번 클리어 완료</b> 시에만 낙장불입 · 페널티 공식 해제 버튼이 활성화됩니다.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setAdminTab('smPlay')}
                          className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:brightness-110 text-white text-[12px] font-black cursor-pointer active:scale-95 transition-all"
                        >
                          ⛓️ SM 플레이 탭 이동 ({smSession?.isActive ? '진행 중' : '시작하기'})
                        </button>
                        <button
                          type="button"
                          disabled={!isSmMission3Cleared || !isNakjangLocked}
                          onClick={handleUnlockAfterSm3}
                          className={`py-2.5 px-4 rounded-xl border text-[12px] font-black transition-all ${
                            isSmMission3Cleared && isNakjangLocked
                              ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-300 text-slate-950 cursor-pointer active:scale-95 shadow-[0_0_24px_rgba(16,185,129,0.5)]'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-500 cursor-not-allowed'
                          }`}
                        >
                          {isSmMission3Cleared && isNakjangLocked
                            ? '🔓 미션 3회 클리어 완료 — 낙장불입 해제 실행'
                            : `🔒 미션 3번 클리어 후 해제 활성화 (${Math.min(3, smActiveClearedCount)}/3)`}
                        </button>
                      </div>
                    </div>

                    {/* 🛟 하루 딱 1회(00:00~24:00) 유일한 살길 긴급 회수 버튼 */}
                    <div className={`p-4 sm:p-5 rounded-2xl border text-left space-y-3 ${
                      isDailyMercyUsedToday || isChoiceChaosLocked
                        ? 'bg-black/50 border-white/10'
                        : 'bg-gradient-to-r from-amber-950/60 via-stone-950/70 to-rose-950/60 border-amber-400/50'
                    }`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-[13px] font-black text-amber-300">
                            🛟 하루 1회 · 유일한 살길 (긴급 회수권)
                          </div>
                          <div className="text-[11px] text-slate-300 mt-0.5 break-keep">
                            매일 <b>00:00 ~ 24:00</b> 딱 1번만 발송된 항목을 긴급 회수할 수 있습니다.
                            <span className="block text-rose-300 font-bold mt-0.5">
                              ※ 사용 페널티: 이후 무엇을 보내든 반드시 [SM 플레이 시작(발동)]을 눌러야만 낙장불입 종료 가능
                            </span>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full font-mono text-[10.5px] font-black border shrink-0 ${
                          isDailyMercyUsedToday
                            ? 'bg-zinc-800 border-zinc-600 text-zinc-400'
                            : 'bg-amber-500/20 border-amber-400 text-amber-200'
                        }`}>
                          {isDailyMercyUsedToday ? `오늘 사용됨 · 초기화 ${midnightRemainLabel}` : '오늘 1 / 1회 남음'}
                        </span>
                      </div>

                      {!isChoiceChaosLocked ? (
                        <button
                          type="button"
                          disabled={isDailyMercyUsedToday}
                          onClick={handleDailyMercyRevoke}
                          className={`w-full py-3 px-4 rounded-xl border font-black text-[13px] transition-all ${
                            isDailyMercyUsedToday
                              ? 'bg-zinc-800/80 border-zinc-700 text-zinc-400 cursor-not-allowed'
                              : 'bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 border-amber-300 text-slate-950 cursor-pointer active:scale-95 shadow-[0_0_25px_rgba(245,158,11,0.4)]'
                          }`}
                        >
                          {isDailyMercyUsedToday
                            ? `⏳ 오늘의 살길 소진 완료 (00:00 초기화까지 ${midnightRemainLabel})`
                            : '🛟 오늘의 유일한 살길 — 1회 긴급 회수 실행 (주의: 회수 시 선택의 시간 페널티 발동!)'}
                        </button>
                      ) : (
                        <div className="w-full py-3 px-4 rounded-xl border border-rose-500/40 bg-rose-950/50 text-center text-[12px] font-black text-rose-300">
                          🚫 선택의 시간 발동 중 — 회수 버튼 일체 소멸 ({TARGET_NAME} 선택/시작 전까지 봉인)
                        </div>
                      )}
                    </div>

                    {/* 🎲 [임의 회수 페널티 · 선택의 시간] 회수 전 임의 동작 ZERO · 회수 시에만 블라인드 강제 발동 */}
                    <div className={`p-4 sm:p-5 rounded-2xl border-2 text-left space-y-3 transition-all ${
                      isChoiceChaosLocked
                        ? 'border-fuchsia-500/80 bg-gradient-to-br from-fuchsia-950/80 via-rose-950/75 to-black shadow-[0_0_30px_rgba(217,70,239,0.32)]'
                        : 'border-white/15 bg-black/45'
                    }`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-[14px] font-black text-fuchsia-300 flex items-center gap-1.5">
                            🎲 선택의 시간 (임의 회수 전용 페널티 · 절대 암호화)
                          </div>
                          <div className="text-[11px] text-slate-200 mt-0.5 break-keep leading-relaxed">
                            평소에는 <b>어떤 임의 동작도 하지 않습니다.</b> 오직 내가 보낸 항목을 <b>임의로 회수</b>했을 때만
                            <b> [프리셋 스튜디오 전체 · 이벤트 5종 · 편지 · SM 시작 · 제어센터 오픈(로그인·PIN)]</b> 중 무작위 1종이 암호화 강제 발송됩니다.
                            <span className="block text-rose-300 font-bold mt-0.5">
                              ※ 발동 시 모든 회수 버튼 소멸 · 발송자 확인 불가 · {TARGET_NAME} 선택/시작 시에만 공개!
                            </span>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-black border shrink-0 ${
                          isChoiceChaosLocked
                            ? 'bg-rose-600/30 border-rose-400 text-rose-200 animate-pulse'
                            : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                        }`}>
                          {isChoiceChaosLocked ? '🔒 블라인드 봉인 중' : '🛡️ 회수 감시 대기'}
                        </span>
                      </div>

                      {isChoiceChaosLocked ? (
                        <div className="p-3.5 rounded-xl bg-black/75 border border-rose-500/45 text-center space-y-1.5">
                          <div className="text-[13px] font-black text-rose-300">🙈 발송 내역 완전 비공개 (AES 암호화 봉인)</div>
                          <div className="text-[11px] text-slate-300 break-keep leading-relaxed">
                            임의 회수 페널티({choiceChaosState.reason})로 무작위 1종이 강제 발송되었습니다.<br />
                            <b>{TARGET_NAME}</b>님이 직접 <b>선택 또는 시작</b>을 눌러야만 무엇이 발송되었는지 공개되며, 그 전까지 앱 어디에서도 회수가 불가능합니다.
                          </div>
                        </div>
                      ) : choiceChaosState?.confirmedAt > 0 && Array.isArray(choiceChaosState?.firedItems) && choiceChaosState.firedItems[0] ? (
                        <div className="p-3 rounded-xl bg-emerald-950/45 border border-emerald-400/40 space-y-1">
                          <div className="text-[11px] font-black text-emerald-300">
                            🔓 {TARGET_NAME}님 선택/시작 완료 ({choiceChaosState.confirmedAction || '확인'}) — 발동 내역 공개됨
                          </div>
                          <div className="text-[12.5px] font-black text-white">
                            [{choiceChaosState.firedItems[0].cat}] {choiceChaosState.firedItems[0].title}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            이제 확인된 항목에 맞춰 SM 플레이나 시크릿채팅(로고 5회 클릭 상시 개방)을 바로 이어가실 수 있습니다.
                          </div>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-slate-300 text-center">
                          🛡️ 정상 대기 중 — 내가 임의 회수를 실행하기 전까지는 어떠한 랜덤 발송도 일어나지 않습니다.
                        </div>
                      )}
                    </div>

                    {/* 24시간 누적 2배 패널티 단계표 */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-center">
                      {[
                        { n: 1, hrs: 3 },
                        { n: 2, hrs: 6 },
                        { n: 3, hrs: 12 },
                        { n: 4, hrs: 24 }
                      ].map((step) => {
                        const reached = nakjangCount24h >= step.n;
                        const isNext = nakjangCount24h + 1 === step.n;
                        return (
                          <div
                            key={step.n}
                            className={`p-3 rounded-2xl border ${
                              reached
                                ? 'bg-red-600/30 border-red-400 text-white'
                                : isNext
                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                : 'bg-black/40 border-white/10 text-slate-400'
                            }`}
                          >
                            <div className="text-[10.5px] font-mono font-bold">24h 내 {step.n}회차</div>
                            <div className="text-[18px] font-mono font-black mt-0.5">{step.hrs}시간</div>
                            <div className="text-[9.5px] mt-0.5">
                              {reached ? '발동 완료' : isNext ? '다음 적용' : '대기'}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 text-left text-[11.5px] text-slate-300 space-y-1 break-keep">
                      <div className="font-black text-emerald-300">✓ 잠금 중에도 정상 작동하는 기능</div>
                      <div>• {TARGET_NAME}의 답장 수신, 1:1 시크릿 채팅 대화, SM 플레이 진행 및 3종 인증은 모두 정상 작동합니다.</div>
                      <div className="font-black text-rose-300 pt-1">✕ 잠금 중 완전 차단되는 기능</div>
                      <div>• 전체 즉시회수(KILL SWITCH), SM 플레이 즉시 회수, 미션/프리셋 회수, 5단계 이벤트 OFF, 보낸 편지/팝업 회수 및 낙장불입 OFF가 모두 봉인됩니다.</div>
                    </div>
                  </div>
                </div>
              )}

              {/* [TAB 0] 🎛️ 실시간 미션 컨트롤 데크 (3단 HUD · 폰 미러 · 스트림덱 · 햅틱 · DJ · 큐시트 · 인사이트) */}
              {adminTab === 'deck' && (
                <SecretCommandDeck
                  targetName={TARGET_NAME}
                  myName={MY_NAME}
                  partnerActivity={partnerActivity}
                  partnerBusOnline={partnerBusOnline}
                  featureFlags={featureFlags}
                  auroraPreset={auroraPreset}
                  isEventOpen={isEventOpen}
                  isMissionActive={isMissionActive}
                  dynamicTemp={dynamicTemp}
                  mailList={mailList}
                  activityLogs={activityLogs}
                  liveBusChannelRef={liveBusChannelRef}
                  lastAckStatus={lastAckStatus}
                  deckFeed={deckFeed}
                  onAppendFeed={appendDeckFeed}
                  onToggleFeature={toggleFeature}
                  onToggleEvent={toggleEventStatus}
                  onSendSyncSignal={sendSyncSignal}
                  onSendBurnLetter={handleSendBurnLetter}
                  onMasterRevokeAll={handleMasterRevokeAll}
                  onQuickHide={activateQuickHide}
                  onSwitchTab={setAdminTab}
                  nakjangLocked={isNakjangLocked}
                  nakjangRemainLabel={nakjangRemainLabel}
                  onTriggerNakjangLock={triggerNakjangLock}
                  onOpenDirectChannel={() => {
                    setShowAdminModal(false);
                    setActiveScreen('directChannel');
                  }}
                />
              )}

              {/* [TAB 1] 테마 & 효과 설정 */}
              {adminTab === 'orchestration' && (
                <div className="space-y-5 w-full animate-fade-in-up">
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-rose-950/40 to-slate-900/60 border border-rose-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[14.5px] font-black text-rose-300">🔥 {MY_NAME} ♥ {TARGET_NAME} 통합 테마 프리셋</h3>
                      <p className="text-[11.5px] text-rose-100/70 mt-1 break-keep">배경 테마, BGM, 이펙트, 다이렉트 채널을 한 번에 활성화합니다.</p>
                    </div>
                    <button onClick={applyNightPreset} className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white font-black text-[13px] shadow-[0_0_20px_rgba(244,63,94,0.4)] transition-all cursor-pointer shrink-0">
                      통합 프리셋 ON
                    </button>
                  </div>

                  {/* 🕶️ 백그라운드 침투 컨트롤러 */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-rose-500/35 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                      <div>
                        <h4 className="text-[14px] font-black text-rose-300">🕶️ 백그라운드 상태 컨트롤러</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">직접 ON/발사할 때만 {TARGET_NAME} 화면에 자연스럽게 스며듭니다.</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setUxPreviewOnMe((v) => !v)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            uxPreviewOnMe ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-white/5 border-white/10 text-slate-400'
                          }`}
                        >
                          내 폰 테스트 {uxPreviewOnMe ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={triggerSilentSignal}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer"
                        >
                          🔴 화면 테두리 알림
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-black text-white">⏱️ 상시 마이크로 카운트다운 칩</span>
                        <button
                          type="button"
                          onClick={() => saveUxConfig({ countdownEnabled: !uxConfig.countdownEnabled })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                            uxConfig.countdownEnabled ? 'bg-rose-600 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {uxConfig.countdownEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="datetime-local"
                          value={uxConfig.countdownTarget}
                          onChange={(e) => setUxConfig((p) => ({ ...p, countdownTarget: e.target.value }))}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] font-mono text-white outline-none"
                        />
                        <input
                          type="text"
                          value={uxConfig.countdownLabel}
                          onChange={(e) => setUxConfig((p) => ({ ...p, countdownLabel: e.target.value }))}
                          placeholder="상태 문구 (예: 오늘 밤 예약됨)"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] text-white outline-none select-text"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => saveUxConfig({}, '카운트다운 설정이 실시간 반영되었습니다.')}
                        className="w-full py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-bold text-rose-200 cursor-pointer"
                      >
                        카운트다운 저장 · 동기화
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-black text-white">✍️ 입력창 힌트 임시 표시 (5초 후 원복)</span>
                        <button
                          type="button"
                          onClick={() => saveUxConfig({ hijackEnabled: !uxConfig.hijackEnabled })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                            uxConfig.hijackEnabled ? 'bg-rose-600 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {uxConfig.hijackEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={uxConfig.hijackText}
                          onChange={(e) => setUxConfig((p) => ({ ...p, hijackText: e.target.value }))}
                          placeholder="입력창 터치 시 5초간 뜰 문구..."
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] text-white outline-none select-text"
                        />
                        <button
                          type="button"
                          onClick={() => saveUxConfig({}, '플레이스홀더 치환 문구가 저장되었습니다.')}
                          className="px-3 py-1.5 rounded-lg bg-white/10 text-[11px] font-bold text-white cursor-pointer shrink-0"
                        >
                          저장
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-black text-white">⚡ 키워드 감지 배너 (3.5초 표시)</span>
                        <button
                          type="button"
                          onClick={() => saveUxConfig({ keywordEnabled: !uxConfig.keywordEnabled })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                            uxConfig.keywordEnabled ? 'bg-rose-600 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {uxConfig.keywordEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={uxConfig.keywords}
                        onChange={(e) => setUxConfig((p) => ({ ...p, keywords: e.target.value }))}
                        placeholder="감지 키워드 (쉼표 구분: 오늘,밤,사랑,생각)"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] text-white outline-none select-text"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={uxConfig.keywordReply}
                          onChange={(e) => setUxConfig((p) => ({ ...p, keywordReply: e.target.value }))}
                          placeholder="키워드 입력 시 스쳐갈 한 줄 반응..."
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-[11.5px] text-white outline-none select-text"
                        />
                        <button
                          type="button"
                          onClick={() => saveUxConfig({}, '키워드 배너 설정이 저장되었습니다.')}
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
                          <span>🌌 배경 컬러 테마 선택</span>
                          <span className="text-[10px] font-mono text-rose-400 bg-rose-500/20 px-2 py-0.5 rounded-full border border-rose-500/30">실시간 컬러 동기화</span>
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 break-keep">원하는 배경 그라데이션 테마를 선택해 실시간 동기화합니다.</p>
                      </div>
                      <button
                        onClick={() => toggleFeature('aurora')}
                        className={`w-full sm:w-auto px-3 py-1.5 rounded-lg text-[11px] font-black border transition-all cursor-pointer shrink-0 ${
                          featureFlags.aurora ? 'bg-rose-600 border-rose-500 text-white' : 'bg-black/50 border-white/10 text-slate-400'
                        }`}
                      >
                        배경 테마 {featureFlags.aurora ? 'ON' : 'OFF'}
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
                      <h3 className="text-[13.5px] font-black text-rose-300">실시간 진동 알림 & 배경 효과</h3>
                      <p className="text-[11px] text-rose-200/70 mt-0.5 break-keep">{TARGET_NAME}에게 실시간 알림을 보내거나 배경 효과를 미리보기합니다.</p>
                    </div>
                    <div className="flex gap-1.5 shrink-0 w-full sm:w-auto">
                      <button
                        onClick={() => sendSyncSignal(`🔥 ${MY_NAME} 님이 실시간 실시간 알림을 보냈습니다!`)}
                        className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-black text-[11px] shadow-sm transition-all cursor-pointer active:scale-95"
                      >
                        실시간 알림 전송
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
                                  setActiveScreen('directChannel');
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
                              placeholder="예약 메시지 내용..."
                              className="w-full px-3 py-2 rounded-lg text-[11.5px] bg-slate-900 border border-white/15 text-white outline-none resize-none focus:border-rose-400 select-text"
                            />
                            <button
                              onClick={handleSaveCapsuleSettings}
                              className="py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[11px] font-black cursor-pointer transition-colors"
                            >
                              예약 설정 저장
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

              {/* [TAB 2] 1:1 메시지 보관함 */}
              {adminTab === 'mailbox' && (
                <div className="space-y-4 w-full animate-fade-in-up">
                  <div className="p-4 sm:p-6 rounded-[24px] bg-slate-800/60 border border-white/10 flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-2 border-b border-white/10">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-black text-white flex flex-wrap items-center gap-2">
                          <span>1:1 메시지 작성 및 발송</span>
                          <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded border border-rose-500/40">AES-256 암호화</span>
                        </h3>
                        <p className="text-[11.5px] text-slate-400 mt-0.5 break-keep">암호화된 1:1 메시지를 발송하고 보관함에 저장합니다.</p>
                      </div>
                      <select
                        value={mailRecipient}
                        onChange={e => setMailRecipient(e.target.value)}
                        className="w-full sm:w-auto px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-rose-300 text-[12px] font-black outline-none cursor-pointer shrink-0"
                      >
                        <option value={TARGET_NAME}>받는 사람: {TARGET_NAME}</option>
                        <option value={MY_NAME}>받는 사람: {MY_NAME} (나에게)</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      value={mailTitle}
                      onChange={e => setMailTitle(e.target.value)}
                      placeholder="편지 제목을 입력하세요..."
                      className="w-full px-4 py-3 rounded-xl text-[13px] font-black bg-black/40 border border-white/10 text-white outline-none focus:border-rose-400 select-text"
                    />

                    <textarea
                      rows={6}
                      value={mailContent}
                      onChange={e => setMailContent(e.target.value)}
                      placeholder="메시지 본문을 입력하세요..."
                      className="w-full p-4 rounded-xl text-[12.5px] font-medium leading-relaxed bg-black/40 border border-white/10 text-white outline-none resize-none focus:border-rose-400 select-text"
                    />

                    <div className="flex flex-wrap gap-2 justify-end pt-1">
                      <button
                        onClick={() => setSelectedMailPreview({ title: mailTitle, content: mailContent, sender: MY_NAME, created_at: new Date().toISOString() })}
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[12px] transition-colors cursor-pointer"
                      >
                        발송 전 미리보기
                      </button>
                      <button
                        onClick={handleSendMail}
                        className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-[12.5px] shadow-sm cursor-pointer active:scale-95 transition-all"
                      >
                        암호화 발송
                      </button>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6 rounded-[24px] bg-slate-800/40 border border-white/10 flex flex-col gap-3">
                    <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-white/10">
                      <h4 className="text-[14px] font-black text-white flex flex-wrap items-center gap-2">
                        <span>발송 / 수신 메시지 목록</span>
                        <span className="text-[11px] font-mono text-rose-400">({mailList.length}통)</span>
                        {mailList.length > 0 && (() => {
                          const sentMails = mailList.filter((m) => m.sender === MY_NAME);
                          const readCnt = sentMails.filter((m) => Boolean(m.is_read)).length;
                          const unreadCnt = sentMails.length - readCnt;
                          return sentMails.length > 0 ? (
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                ✓ 읽음 {readCnt}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                ● 안 읽음 {unreadCnt}
                              </span>
                            </span>
                          ) : null;
                        })()}
                      </h4>
                      <button onClick={fetchMailList} className="text-[11px] text-slate-400 hover:text-white cursor-pointer font-bold shrink-0">
                        새로고침 ⟳
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[300px] overflow-y-auto hide-scrollbar pr-1">
                      {mailList.length === 0 ? (
                        <p className="py-8 text-center text-slate-500 text-[12px]">아직 주고받은 편지가 없습니다.</p>
                      ) : (
                        mailList.map(letter => {
                          const isFromMe = letter.sender === MY_NAME;
                          const isRead = Boolean(letter.is_read);
                          // 블라인드 봉인 중 방금 페널티로 발송된 미읽음 편지는 OWNER 목록에서 완전 은폐!
                          if (isOwner && isChoiceChaosLocked && isFromMe && !isRead && choiceChaosState?.sealedLetterTs > 0) {
                            const lTs = new Date(letter.created_at).getTime() || 0;
                            if (Math.abs(lTs - choiceChaosState.sealedLetterTs) < 15000) return null;
                          }
                          return (
                            <div key={letter.id} className="p-3.5 rounded-xl bg-black/40 border border-white/5 hover:border-white/15 flex items-center justify-between gap-3 transition-colors">
                              <div className="flex flex-col min-w-0 flex-1 cursor-pointer" onClick={() => handleOpenMailPreview(letter)}>
                                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black shrink-0 ${isFromMe ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                                    {isFromMe ? '보낸 편지' : `💌 ${TARGET_NAME} 답장`}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black shrink-0 border ${
                                    isRead
                                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                      : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                                  }`}>
                                    {isRead ? '✓ 읽음' : '● 안 읽음'}
                                  </span>
                                  <span className="text-[13px] font-black text-white truncate">{letter.title}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-500 mt-1 font-mono">
                                  <span>발송 {new Date(letter.created_at).toLocaleString('ko-KR')}</span>
                                  {isRead && letter.read_at && (
                                    <span className="text-emerald-400/90">
                                      · 열람 {new Date(letter.read_at).toLocaleString('ko-KR')}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => handleOpenMailPreview(letter)}
                                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-bold cursor-pointer"
                                >
                                  열람
                                </button>
                                {isFromMe && !isChoiceChaosLocked && (
                                  <button
                                    onClick={() => handleRevokeMail(letter.id)}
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

              {/* [TAB 3] 5단계 카드 이벤트 */}
              {/* [TAB] 🌸 한시적 휘발성 시크릿제어센터 편지 초대 이벤트 */}
              {adminTab === 'timedInvite' && (
                <div className="space-y-4 w-full max-w-3xl mx-auto animate-fade-in-up">
                  <div className="p-4 sm:p-6 rounded-[26px] bg-gradient-to-br from-pink-950/55 via-slate-900/85 to-rose-950/45 border border-pink-400/35 space-y-4 shadow-[0_0_40px_rgba(236,72,153,0.16)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10.5px] font-mono font-black tracking-widest text-pink-300 uppercase">
                          VOLATILE TIMED SECRET INVITATION
                        </div>
                        <h3 className="text-[16px] sm:text-[18px] font-black text-white mt-0.5">
                          🌸 한시적 시크릿 편지 초대장 (무비번 입장 · 미접속 시 자동 휘발)
                        </h3>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[11px] font-black border ${
                        timedInvitePhase === 'live'
                          ? 'bg-pink-500/25 border-pink-300 text-pink-200 animate-pulse'
                          : timedInvitePhase === 'accepted_live'
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : timedInvitePhase === 'scheduled'
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : timedInvitePhase === 'declined'
                          ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                          : 'bg-white/10 border-white/15 text-slate-300'
                      }`}>
                        {timedInvitePhase === 'live' && `🌸 개방 중 · 남은 ${formatInviteRemain(timedInviteRemainMs)}`}
                        {timedInvitePhase === 'accepted_live' && `✅ ${TARGET_NAME} 승낙 입장함 · 남은 ${formatInviteRemain(timedInviteRemainMs)}`}
                        {timedInvitePhase === 'scheduled' && `⏳ 예약 대기 · 시작까지 ${formatInviteRemain(timedInviteUntilStartMs)}`}
                        {timedInvitePhase === 'declined' && `🚪 ${TARGET_NAME} 거절함`}
                        {timedInvitePhase === 'expired' && '💨 시간 만료 휘발됨'}
                        {timedInvitePhase === 'cancelled' && '⏹ 회수(취소)됨'}
                        {timedInvitePhase === 'none' && '⚪ 발송 대기'}
                      </span>
                    </div>

                    <p className="text-[12px] text-slate-300 leading-relaxed break-keep">
                      지정한 날짜·시간 동안만 {TARGET_NAME} 앱 최상단에 <b>분홍색 라인 팝업(“{inviteBannerInput || `${MY_NAME}이 보낸 편지`}”)</b>이 표시됩니다.<br />
                      • 클릭 시 <b>비밀번호 없이 즉시 입장</b> → 첫 화면 전체에 아래 편지 + <b>[승낙 / 거절]</b> 버튼 표시<br />
                      • <b>승낙</b>: 시크릿제어센터 오픈 · <b>거절</b>: 즉시 퇴장 · <b>시간 내 미접속</b>: 흔적 없이 자연 휘발
                    </p>

                    {/* 현재 발송/예약 상태 상세 카드 */}
                    {timedInvite?.id && (
                      <div className="p-3.5 rounded-2xl bg-black/45 border border-white/10 text-[11.5px] space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-black text-pink-200">현재 등록된 초대장: “{timedInvite.title}”</span>
                          <span className="font-mono text-[10.5px] text-slate-400">
                            {toLocalDateTimeValue(timedInvite.startAt).replace('T', ' ')} ~ {toLocalDateTimeValue(timedInvite.endAt).replace('T', ' ')}
                          </span>
                        </div>
                        {timedInvite.acceptedAt > 0 && (
                          <div className="text-emerald-300 font-bold text-[11px]">
                            ✅ {TARGET_NAME} 승낙 시각: {new Date(timedInvite.acceptedAt).toLocaleString('ko-KR')}
                          </div>
                        )}
                        {timedInvite.declinedAt > 0 && (
                          <div className="text-rose-300 font-bold text-[11px]">
                            🚪 {TARGET_NAME} 거절 시각: {new Date(timedInvite.declinedAt).toLocaleString('ko-KR')}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 날짜 · 시간 예약 설정 */}
                    <div className="p-3.5 rounded-2xl bg-black/35 border border-white/10 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] font-black text-pink-300">① 개방 날짜 · 유지 시간 설정 (언제든 새 시간으로 재발송)</span>
                        <div className="flex flex-wrap gap-1">
                          {[
                            { l: '지금+30분', min: 30 },
                            { l: '지금+1시간', min: 60 },
                            { l: '지금+3시간', min: 180 },
                            { l: '지금+6시간', min: 360 }
                          ].map((q) => (
                            <button
                              key={q.l}
                              type="button"
                              onClick={() => {
                                const now = Date.now();
                                setInviteStartInput(toLocalDateTimeValue(now));
                                setInviteEndInput(toLocalDateTimeValue(now + q.min * 60 * 1000));
                              }}
                              className="px-2 py-1 rounded-lg bg-pink-500/20 hover:bg-pink-500/35 border border-pink-400/35 text-pink-200 text-[10.5px] font-black cursor-pointer"
                            >
                              {q.l}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              const now = new Date();
                              const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 0, 0);
                              setInviteStartInput(toLocalDateTimeValue(now.getTime()));
                              setInviteEndInput(toLocalDateTimeValue(Math.max(now.getTime() + 30 * 60 * 1000, end.getTime())));
                            }}
                            className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 text-[10.5px] font-bold cursor-pointer"
                          >
                            오늘 자정까지
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11.5px]">
                        <label className="space-y-1">
                          <span className="text-[10.5px] font-bold text-slate-300">개방 시작 날짜 · 시간</span>
                          <input
                            type="datetime-local"
                            value={inviteStartInput}
                            onChange={(e) => setInviteStartInput(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-black/55 border border-white/15 text-white font-mono text-[12px] outline-none focus:border-pink-400"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10.5px] font-bold text-slate-300">자동 휘발(종료) 날짜 · 시간</span>
                          <input
                            type="datetime-local"
                            value={inviteEndInput}
                            onChange={(e) => setInviteEndInput(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-black/55 border border-white/15 text-white font-mono text-[12px] outline-none focus:border-pink-400"
                          />
                        </label>
                      </div>
                    </div>

                    {/* 편지 작성 영역 */}
                    <div className="p-3.5 rounded-2xl bg-black/35 border border-white/10 space-y-2.5">
                      <span className="text-[12px] font-black text-pink-300 block">② 상단 분홍색 라인 배너 &amp; 전체화면 편지 작성</span>
                      <input
                        type="text"
                        value={inviteBannerInput}
                        onChange={(e) => setInviteBannerInput(e.target.value)}
                        placeholder={`상단 분홍색 라인 문구 (기본: ${MY_NAME}이 보낸 편지)`}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-black/55 border border-white/15 text-white text-[12.5px] font-bold outline-none focus:border-pink-400 select-text"
                      />
                      <input
                        type="text"
                        value={inviteTitleInput}
                        onChange={(e) => setInviteTitleInput(e.target.value)}
                        placeholder={`편지 제목 (예: ${TARGET_NAME}에게, 오늘 잠깐만 내 공간으로 들어와 줄래?)`}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-black/55 border border-white/15 text-white text-[13px] font-black outline-none focus:border-pink-400 select-text"
                      />
                      <textarea
                        rows={7}
                        value={inviteBodyInput}
                        onChange={(e) => setInviteBodyInput(e.target.value)}
                        placeholder={`${TARGET_NAME}가 상단 분홍색 라인을 누르면 첫 화면 전체에 표시될 편지를 자유롭게 작성하세요...\n\n승낙 버튼을 누르면 시크릿제어센터가 열리고, 거절을 누르면 바로 밖으로 나가게 됩니다.`}
                        className="w-full p-3.5 rounded-xl bg-black/55 border border-white/15 text-white text-[12.5px] leading-[1.8] outline-none resize-none focus:border-pink-400 select-text"
                      />
                    </div>

                    {/* 실행 버튼 3종 */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={inviteSaving}
                        onClick={handleDispatchTimedInvite}
                        className="sm:col-span-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FF85B3] via-[#EC4899] to-[#D6336C] hover:brightness-110 text-white font-black text-[13px] shadow-[0_8px_24px_rgba(236,72,153,0.4)] cursor-pointer active:scale-[0.98] disabled:opacity-50"
                      >
                        {inviteSaving ? '암호화 발송 중...' : '🚀 설정한 날짜·시간으로 초대장 발송 (재발송)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const sMs = new Date(inviteStartInput).getTime() || Date.now();
                          const eMs = Math.max(Date.now() + 3600000, new Date(inviteEndInput).getTime() || (Date.now() + 3600000));
                          setOwnerPreviewInvite({
                            id: `preview_${Date.now()}`,
                            bannerText: inviteBannerInput.trim() || `${MY_NAME}이 보낸 편지`,
                            title: inviteTitleInput.trim() || `${TARGET_NAME}에게 보내는 비밀 초대장`,
                            body: inviteBodyInput.trim() || `여기에 ${MY_NAME}님이 작성한 편지 본문이 첫 화면 전체로 표시됩니다.\n\n승낙하면 시크릿제어센터로 바로 입장하고, 거절하면 밖으로 나갑니다.`,
                            senderName: MY_NAME,
                            startAt: sMs,
                            endAt: eMs,
                            status: 'scheduled',
                            isPreview: true
                          });
                          setShowAdminModal(false);
                          setShowPartnerConsole(true);
                        }}
                        className="py-3.5 px-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-black text-[12px] cursor-pointer"
                      >
                        👁️ 편지 화면 미리보기
                      </button>
                    </div>

                    {(isTimedInviteWindowActive || timedInvitePhase === 'scheduled') && (
                      <button
                        type="button"
                        onClick={handleCancelTimedInvite}
                        className="w-full py-2.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-[11.5px] font-black cursor-pointer"
                      >
                        ⏹ 현재 예약/개방 중인 초대장 즉시 회수 (즉시 닫기)
                      </button>
                    )}

                    {inviteStatusMsg && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-pink-500/15 border border-pink-400/40 text-pink-100 text-[11.5px] font-bold break-keep">
                        {inviteStatusMsg}
                      </div>
                    )}

                    {/* 이전 발송 편지 빠른 불러오기 (재발송 편의) */}
                    {inviteHistory.length > 0 && (
                      <div className="pt-2 border-t border-white/10 space-y-2">
                        <div className="text-[11px] font-black text-slate-300">📋 최근 발송 편지 (클릭해 불러온 뒤 날짜·시간만 바꿔 재발송)</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {inviteHistory.map((hi) => (
                            <button
                              key={hi.id}
                              type="button"
                              onClick={() => {
                                setInviteBannerInput(hi.bannerText || '');
                                setInviteTitleInput(hi.title || '');
                                setInviteBodyInput(hi.body || '');
                                const now = Date.now();
                                setInviteStartInput(toLocalDateTimeValue(now));
                                setInviteEndInput(toLocalDateTimeValue(now + 60 * 60 * 1000));
                                setInviteStatusMsg(`📋 "${hi.title}" 편지를 불러왔습니다. 날짜·시간을 확인한 뒤 발송 버튼을 누르세요.`);
                              }}
                              className="p-2.5 rounded-xl bg-black/40 hover:bg-white/10 border border-white/10 text-left cursor-pointer transition-colors"
                            >
                              <div className="text-[11.5px] font-black text-pink-200 truncate">{hi.title}</div>
                              <div className="text-[10px] text-slate-400 truncate mt-0.5">{hi.body}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ★ v7 단계별 오픈 · 마지막 관문 · 00시 10분 랜덤 · 동시접속 통합 제어 패널 */}
                  <div className="p-4 sm:p-6 rounded-[26px] bg-gradient-to-br from-indigo-950/55 via-slate-900/90 to-fuchsia-950/45 border border-fuchsia-400/35 space-y-5 shadow-[0_0_40px_rgba(192,38,211,0.14)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono font-black tracking-widest text-fuchsia-300 uppercase">
                          STEPWISE UNLOCK · FINAL THRESHOLD · MIDNIGHT 10M · PRESENCE
                        </div>
                        <h3 className="text-[16px] font-black text-white mt-0.5">
                          🌙 단계별 오픈 · 마지막 관문 · 00시 랜덤 · 동시접속 제어
                        </h3>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-300/40 text-fuchsia-200 text-[11px] font-black">
                        현재 해금: {secretJourneyCfg.unlockedTier}단계 · 관문통과 {secretJourneyCfg.thresholdPassedTier || 0}단계
                      </span>
                    </div>

                    {/* 1) 단계별 페이지 오픈 (1~4단계) */}
                    <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-black text-pink-200">① 단계별 시크릿제어센터 해금 단계</span>
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={secretJourneyCfg.allowPartnerStepRequest !== false}
                            onChange={(e) => persistSecretJourneyToCloud({ ...secretJourneyCfg, allowPartnerStepRequest: e.target.checked })}
                            className="accent-pink-500"
                          />
                          <span>파트너 다음단계 요청 허용</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {SECRET_TIER_META.map((tm) => {
                          const active = Number(secretJourneyCfg.unlockedTier) === tm.tier;
                          return (
                            <button
                              key={tm.tier}
                              type="button"
                              onClick={async () => {
                                await persistSecretJourneyToCloud({ ...secretJourneyCfg, unlockedTier: tm.tier });
                                setJourneyStatusMsg(`✅ 모하나 시크릿제어센터를 [${tm.name}]으로 설정했습니다.`);
                              }}
                              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                active
                                  ? 'bg-gradient-to-br from-pink-600/35 to-fuchsia-600/30 border-pink-300 text-white shadow-md'
                                  : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/10 text-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[12px] font-black">{tm.name}</span>
                                <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${active ? 'bg-pink-400 text-slate-950' : 'bg-white/10 text-slate-300'}`}>{tm.badge}</span>
                              </div>
                              <p className="text-[10.5px] opacity-80 mt-1 leading-snug break-keep">{tm.desc}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2) 마지막 관문 경고 화면 설정 */}
                    <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12.5px] font-black text-rose-200">② 진입 직전 마지막 관문 경고문</span>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={secretJourneyCfg.thresholdEnabled !== false}
                              onChange={(e) => persistSecretJourneyToCloud({ ...secretJourneyCfg, thresholdEnabled: e.target.checked })}
                              className="accent-rose-500"
                            />
                            <span>관문 ON</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setOwnerPreviewThreshold(true);
                              setShowAdminModal(false);
                              setShowPartnerConsole(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-black text-white cursor-pointer"
                          >
                            🚪 관문 미리보기
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await persistSecretJourneyToCloud({ ...secretJourneyCfg, thresholdPassedTier: 0 });
                              setJourneyStatusMsg('🔄 마지막 관문 통과 기록을 초기화했습니다. 다음 입장 시 다시 관문이 표시됩니다.');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-[10.5px] font-black text-rose-200 cursor-pointer"
                          >
                            통과기록 리셋
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={secretJourneyCfg.thresholdTitle || ''}
                        onChange={(e) => setSecretJourneyCfg((p) => ({ ...p, thresholdTitle: e.target.value }))}
                        placeholder="관문 제목 (예: 마지막 문 앞에서)"
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white text-[12px] font-bold outline-none"
                      />
                      <textarea
                        rows={4}
                        value={secretJourneyCfg.thresholdBody || ''}
                        onChange={(e) => setSecretJourneyCfg((p) => ({ ...p, thresholdBody: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-slate-100 text-[12px] leading-relaxed outline-none resize-y"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-400">
                          {secretJourneyCfg.lastTurnedBackAt > 0
                            ? `최근 발걸음 돌림: ${new Date(secretJourneyCfg.lastTurnedBackAt).toLocaleString('ko-KR')}`
                            : '뒤로가기 시 시크릿페이지 완전 종료 + 오너에게 즉시 알림 발송'}
                        </span>
                        <button
                          type="button"
                          disabled={journeySaving}
                          onClick={async () => {
                            setJourneySaving(true);
                            await persistSecretJourneyToCloud(secretJourneyCfg);
                            setJourneySaving(false);
                            setJourneyStatusMsg('✅ 마지막 관문 문구를 실시간 저장했습니다.');
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black cursor-pointer"
                        >
                          문구 저장
                        </button>
                      </div>
                    </div>

                    {/* 3) 00시 10분 '인생을 모하나에게 맡긴다' 랜덤 이벤트 */}
                    <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-[12.5px] font-black text-indigo-200">③ 매일 00시 10분 · 인생을 {TARGET_NAME}에게 맡긴다 랜덤 이벤트</div>
                          <div className="text-[10.5px] text-slate-400">오너가 활성화한 동안만 열리며, 현재 해금 단계({secretJourneyCfg.unlockedTier}단계) 이하의 안전한 항목만 랜덤 추첨됩니다.</div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const nextOn = !secretJourneyCfg.midnightEnabled;
                            await persistSecretJourneyToCloud({ ...secretJourneyCfg, midnightEnabled: nextOn });
                            setJourneyStatusMsg(nextOn ? '🌙 00시 10분 랜덤 이벤트를 활성화했습니다!' : '⏹ 00시 10분 랜덤 이벤트를 비활성화했습니다.');
                          }}
                          className={`px-3.5 py-1.5 rounded-xl font-black text-[11.5px] cursor-pointer transition-all ${
                            secretJourneyCfg.midnightEnabled
                              ? 'bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white shadow-md'
                              : 'bg-white/10 text-slate-300 border border-white/15'
                          }`}
                        >
                          {secretJourneyCfg.midnightEnabled ? '🌙 활성화 ON' : '⚪ 꺼짐 (OFF)'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => persistSecretJourneyToCloud({ ...secretJourneyCfg, midnightMode: 'first_visit' })}
                          className={`p-2.5 rounded-xl border text-left cursor-pointer ${secretJourneyCfg.midnightMode !== 'exact_00' ? 'bg-indigo-500/25 border-indigo-300 text-white' : 'bg-white/5 border-white/10 text-slate-300'}`}
                        >
                          <div className="font-black">✨ 00시 이후 첫 접속부터 10분 (추천)</div>
                          <div className="text-[10px] opacity-80 mt-0.5">자정에 자고 있어도 낮에 처음 열 때 10분간 발동</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => persistSecretJourneyToCloud({ ...secretJourneyCfg, midnightMode: 'exact_00' })}
                          className={`p-2.5 rounded-xl border text-left cursor-pointer ${secretJourneyCfg.midnightMode === 'exact_00' ? 'bg-indigo-500/25 border-indigo-300 text-white' : 'bg-white/5 border-white/10 text-slate-300'}`}
                        >
                          <div className="font-black">🕛 매일 00:00 ~ 00:10 정각 10분만</div>
                          <div className="text-[10px] opacity-80 mt-0.5">딱 자정 10분간만 열리고 미접속 시 휘발</div>
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[10.5px] font-bold text-slate-300">랜덤 추첨 후보 (현재 {secretJourneyCfg.unlockedTier}단계 이하 자동 안전 필터)</div>
                        <div className="flex flex-wrap gap-1.5">
                          {MIDNIGHT_EVENT_POOL.map((ev) => {
                            const checked = (secretJourneyCfg.midnightSafePool || []).includes(ev.id);
                            const overTier = ev.minTier > Number(secretJourneyCfg.unlockedTier || 1);
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => {
                                  const cur = Array.isArray(secretJourneyCfg.midnightSafePool) ? secretJourneyCfg.midnightSafePool : [];
                                  const next = checked ? cur.filter((x) => x !== ev.id) : [...cur, ev.id];
                                  if (next.length === 0) return;
                                  persistSecretJourneyToCloud({ ...secretJourneyCfg, midnightSafePool: next });
                                }}
                                className={`px-2.5 py-1 rounded-xl border text-[10.5px] font-bold cursor-pointer ${
                                  checked
                                    ? (overTier ? 'bg-amber-500/20 border-amber-400/50 text-amber-200' : 'bg-pink-500/25 border-pink-300 text-pink-100')
                                    : 'bg-white/5 border-white/10 text-slate-400'
                                }`}
                              >
                                {ev.icon} {ev.title}{overTier ? ` (${ev.minTier}단계+)` : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const picked = pickDailyMidnightEvent(secretJourneyCfg);
                            const until = Date.now() + 10 * 60 * 1000;
                            await persistSecretJourneyToCloud({
                              ...secretJourneyCfg,
                              midnightTestUntil: until,
                              midnightPickedEvent: picked
                            });
                            setJourneyStatusMsg(`⚡ 지금 즉시 10분 테스트 발동! 추첨 항목: [${picked.icon} ${picked.title}]`);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:brightness-110 text-white text-[11.5px] font-black cursor-pointer"
                        >
                          ⚡ 지금 즉시 10분 테스트 발동
                        </button>
                        {Number(secretJourneyCfg.midnightTestUntil) > journeyNow && (
                          <button
                            type="button"
                            onClick={async () => {
                              await persistSecretJourneyToCloud({ ...secretJourneyCfg, midnightTestUntil: 0 });
                              setJourneyStatusMsg('⏹ 10분 테스트 이벤트를 종료했습니다.');
                            }}
                            className="px-3 py-2 rounded-xl bg-rose-950/80 border border-rose-500/40 text-rose-200 text-[11px] font-black cursor-pointer"
                          >
                            ⏹ 테스트 즉시 종료 ({formatInviteRemain(midnightWindowStatus.remainMs)})
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 4) 동시접속자 감지 & 대화 유도 */}
                    <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[12.5px] font-black text-emerald-200">④ 동시접속자 감지 → 1:1 대화창 유도</div>
                        <div className="text-[10.5px] text-slate-400">
                          오너와 {TARGET_NAME}이 동시 접속 시 {TARGET_NAME} 앱에 “지금 함께 접속 중 · 1” 표시 → 클릭 시 대화창 인도
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const nextVal = !secretJourneyCfg.presenceInviteEnabled;
                          await persistSecretJourneyToCloud({ ...secretJourneyCfg, presenceInviteEnabled: nextVal });
                          setJourneyStatusMsg(nextVal ? '💚 동시접속 대화 유도 배지를 켰습니다.' : '⚪ 동시접속 배지를 껐습니다.');
                        }}
                        className={`px-3.5 py-1.5 rounded-xl font-black text-[11.5px] cursor-pointer ${
                          secretJourneyCfg.presenceInviteEnabled ? 'bg-emerald-600 text-white' : 'bg-white/10 text-slate-300 border border-white/15'
                        }`}
                      >
                        {secretJourneyCfg.presenceInviteEnabled ? '🟢 동시접속 배지 ON' : '⚪ OFF'}
                      </button>
                    </div>

                    {journeyStatusMsg && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/40 text-fuchsia-100 text-[11.5px] font-bold">
                        {journeyStatusMsg}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {adminTab === 'event' && (
                <div className="space-y-4 w-full animate-fade-in-up">
                  <div className="p-4 sm:p-6 rounded-[24px] bg-gradient-to-br from-rose-950/40 to-slate-900/60 border border-rose-500/20 flex flex-col gap-4">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 px-1">
                      <span className="text-[15px] sm:text-[16px] font-black text-white flex items-center gap-2">5단계 카드 이벤트 관리</span>
                      <span className={`text-[10.5px] w-max font-black px-3 py-1 rounded-full border ${partnerBusOnline ? 'text-emerald-300 bg-emerald-500/20 border-emerald-400/50' : 'text-amber-200 bg-amber-500/15 border-amber-400/40'}`}>
                        {partnerBusOnline ? `🟢 ${TARGET_NAME} 수신기 실시간 연결됨` : `⚪ ${TARGET_NAME} 오프라인 (접속 시 자동 팝업)`}
                      </span>
                    </div>
                    <p className="text-[12px] sm:text-[13px] text-slate-300 leading-relaxed px-1 break-keep">
                      {TARGET_NAME} 화면의 5단계 카드 이벤트를 제어합니다.
                    </p>

                    <div className="flex flex-col gap-2 bg-black/30 p-3.5 sm:p-4 rounded-xl border border-white/5 mt-1">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-1 gap-2">
                        <span className="text-[12px] font-black text-rose-300">5단계 문구 프리셋 선택</span>
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => setEventDialogs([...(vaultPresets.dialogs?.marital || [])])} className="text-[10.5px] font-bold text-amber-300 hover:text-white px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 transition-colors border border-amber-500/30 cursor-pointer">
                            프리셋 A
                          </button>
                          <button onClick={() => setEventDialogs([...(vaultPresets.dialogs?.romantic || [])])} className="text-[10.5px] font-bold text-slate-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/10 cursor-pointer">
                            프리셋 1
                          </button>
                          <button onClick={() => setEventDialogs([...(vaultPresets.dialogs?.dominant || [])])} className="text-[10.5px] font-bold text-rose-300 hover:text-white px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 transition-colors border border-rose-500/30 cursor-pointer">
                            프리셋 2
                          </button>
                          <button onClick={handleLoadCustomDialogs} className="text-[10.5px] font-black text-red-300 hover:text-white px-2.5 py-1 rounded-lg bg-red-900/40 hover:bg-red-900/60 transition-colors border border-red-500/50 cursor-pointer shadow-[0_0_8px_rgba(220,38,38,0.5)]">
                            프리셋 3 (사용자)
                          </button>
                          <button onClick={() => setEventDialogs([...(vaultPresets.dialogs?.[Object.keys(vaultPresets.dialogs || {})[4]] || [])])} className="text-[10.5px] font-black text-fuchsia-300 hover:text-white px-2.5 py-1 rounded-lg bg-fuchsia-900/50 hover:bg-fuchsia-800/70 transition-colors border border-fuchsia-500/60 cursor-pointer shadow-[0_0_12px_rgba(217,70,239,0.5)]">
                            프리셋 4
                          </button>
                          <button onClick={() => setEventDialogs([...(vaultPresets.dialogs?.raw || [])])} className="text-[10.5px] font-black text-rose-200 hover:text-white px-2.5 py-1 rounded-lg bg-rose-700/70 hover:bg-rose-600 transition-colors border border-rose-400/60 cursor-pointer shadow-[0_0_12px_rgba(244,63,94,0.6)]">
                            프리셋 5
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
                          setActiveScreen('directChannel');
                        }}
                        className="py-3 px-2 rounded-xl bg-rose-700/80 hover:bg-rose-700 text-white font-black text-[11.5px] sm:text-[12px] shadow-sm transition-all cursor-pointer text-center"
                      >
                        💬 채팅 입장
                      </button>
                      {!(isChoiceChaosLocked && isEventOpen) && (
                        <button onClick={toggleEventStatus} className={`py-3 px-2 rounded-xl text-white font-black text-[11.5px] sm:text-[12px] shadow-[0_0_20px_rgba(244,63,94,0.3)] transition-all cursor-pointer text-center ${isEventOpen ? 'bg-amber-600 hover:bg-amber-700' : 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500'}`}>
                          {isEventOpen ? '이벤트 OFF (회수)' : '🚀 이벤트 ON 발송'}
                        </button>
                      )}
                    </div>
                    {eventDispatchStatus && (
                      <div className="px-3.5 py-2 rounded-xl bg-black/50 border border-rose-400/40 text-[11.5px] font-bold text-rose-200 break-keep">
                        {eventDispatchStatus}
                      </div>
                    )}
                  </div>

                  <div className="p-4 sm:p-6 rounded-[24px] bg-slate-800/50 border border-white/10 flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1 px-1 mb-1">
                      <span className="text-[14.5px] sm:text-[15px] font-black text-white">팝업 카드 메시지</span>
                      <span className="text-[11px] text-rose-400 font-bold">발송 시 대상 기기에 즉시 팝업 표시</span>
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
                      수정 내용 암호화 동기화 저장
                    </button>

                    <div className="grid grid-cols-3 gap-2 mt-1">
                      <button onClick={handleSendCustomLetter} className="py-3 rounded-xl bg-gradient-to-r from-rose-700 to-red-600 hover:from-rose-600 text-white font-black text-[11.5px] sm:text-[12px] shadow-[0_0_15px_rgba(244,63,94,0.4)] transition-all cursor-pointer">
                        발송
                      </button>
                      <button onClick={handleTestSendToMe} className="py-3 rounded-xl bg-slate-700 text-white font-bold text-[11.5px] sm:text-[12px] shadow-sm hover:bg-slate-600 transition-colors cursor-pointer">미리보기</button>
                      {!isChoiceChaosLocked && (<button onClick={handleResetLetter} className="py-3 rounded-xl font-bold text-[11.5px] sm:text-[12px] transition-colors border border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 cursor-pointer">즉시 회수</button>)}
                    </div>
                  </div>
                </div>
              )}

              {/* [TAB 4] 실시간 접속 현황 */}
              {adminTab === 'monitoring' && (
                <div className="space-y-4 w-full animate-fade-in-up">
                  <div className="p-4 sm:p-5 rounded-2xl bg-rose-950/20 border border-rose-500/20 flex flex-col gap-2 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black uppercase tracking-widest text-rose-400 flex items-center gap-1.5">
                        💖 {TARGET_NAME} 실시간 접속 현황
                      </span>
                      <span className="text-[10px] font-mono text-rose-300/80">
                        이중 감시 정상 · 수집 로그 {monitoringSummary.partnerLogCount}건
                      </span>
                    </div>
                    {partnerActivity?.isOnline ? (
                      <div className="mt-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-rose-400 font-bold text-[12.5px]">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
                          <span>실시간 접속 중 ({partnerActivity.lastSeenFull})</span>
                        </div>
                        <p className="text-[15px] font-black text-white">
                          현재 머무는 위치: <span className="text-rose-300">{getPageName(partnerActivity.lastPage)}</span>
                        </p>
                        {partnerActivity.lastPage === 'home' && partnerActivity.lastNonHomePage && (
                          <p className="text-[11.5px] font-bold text-slate-400">
                            직전 열람 페이지: <span className="text-rose-200">{getPageName(partnerActivity.lastNonHomePage)}</span>
                          </p>
                        )}
                      </div>
                    ) : partnerActivity ? (
                      <div className="mt-1 space-y-1">
                        <p className="text-[12.5px] font-bold text-slate-400">
                          오프라인 · 마지막 접속: <span className="text-slate-200">{partnerActivity.lastSeenFull}</span>
                        </p>
                        <p className="text-[12px] font-bold text-slate-400">
                          마지막 위치: <span className="text-rose-300">{getPageName(partnerActivity.lastPage)}</span>
                          {partnerActivity.lastPage === 'home' && partnerActivity.lastNonHomePage && (
                            <span className="text-slate-500 ml-1.5">(직전 메뉴: {getPageName(partnerActivity.lastNonHomePage)})</span>
                          )}
                        </p>
                      </div>
                    ) : (
                      <p className="text-[12.5px] font-bold text-slate-500 mt-1">
                        아직 수집된 {TARGET_NAME} 활동 기록이 없습니다. (대상 계정 로그인 시 실시간 자동 연동)
                      </p>
                    )}
                  </div>

                  {/* 보조 대상 실시간 접속 확인 카드 */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-sky-950/20 border border-sky-500/20 flex flex-col gap-2 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black uppercase tracking-widest text-sky-400 flex items-center gap-1.5">
                        📡 {WATCH_NAME || '보조 대상'} 실시간 접속 확인
                      </span>
                      <span className="text-[10px] font-mono text-sky-300/80">
                        수집 로그 {monitoringSummary.watchLogCount}건
                      </span>
                    </div>
                    {watchActivity?.isOnline ? (
                      <div className="mt-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-sky-400 font-bold text-[12.5px]">
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-500 animate-ping shrink-0" />
                          <span>실시간 접속 중 ({watchActivity.lastSeenFull})</span>
                        </div>
                        <p className="text-[15px] font-black text-white">
                          현재 머무는 위치: <span className="text-sky-300">{getPageName(watchActivity.lastPage)}</span>
                        </p>
                        {watchActivity.lastPage === 'home' && watchActivity.lastNonHomePage && (
                          <p className="text-[11.5px] font-bold text-slate-400">
                            직전 열람 페이지: <span className="text-sky-200">{getPageName(watchActivity.lastNonHomePage)}</span>
                          </p>
                        )}
                      </div>
                    ) : watchActivity ? (
                      <div className="mt-1 space-y-1">
                        <p className="text-[12.5px] font-bold text-slate-400">
                          오프라인 · 마지막 접속: <span className="text-slate-200">{watchActivity.lastSeenFull}</span>
                        </p>
                        <p className="text-[12px] font-bold text-slate-400">
                          마지막 위치: <span className="text-sky-300">{getPageName(watchActivity.lastPage)}</span>
                          {watchActivity.lastPage === 'home' && watchActivity.lastNonHomePage && (
                            <span className="text-slate-500 ml-1.5">(직전 메뉴: {getPageName(watchActivity.lastNonHomePage)})</span>
                          )}
                        </p>
                      </div>
                    ) : (
                      <p className="text-[12.5px] font-bold text-slate-500 mt-1">최근 접속 기록이 없습니다.</p>
                    )}
                  </div>

                  {/* 📊 접속 패턴 요약 카드 (실제 방문 페이지 TOP 5 · 시간대 분포) */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/75 border border-white/10 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[12px] font-black text-white">
                        📊 접속 패턴 요약 (실제 페이지 {monitoringSummary.nonHomeCnt}건 · 홈 {monitoringSummary.homeCnt}건)
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10.5px] font-mono text-rose-300">작성/응답 {monitoringSummary.writeCnt}건</span>
                        <button
                          type="button"
                          onClick={fetchActivityLogsNow}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-slate-200 cursor-pointer"
                        >
                          {logsRefreshing ? '갱신중...' : '새로고침 ⟳'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                        <span className="text-[10.5px] font-bold text-slate-400 block">실제 방문 메뉴 TOP 5 (홈 제외)</span>
                        {monitoringSummary.topPages.length === 0 ? (
                          <span className="text-[11px] text-slate-500">아직 홈 화면 외 다른 메뉴 이동 기록이 없습니다</span>
                        ) : (
                          monitoringSummary.topPages.map(([pg, cnt], idx) => (
                            <div key={pg} className="flex items-center justify-between text-[11.5px] gap-2">
                              <span className="font-bold text-slate-200 truncate">
                                <span className="text-rose-400 font-mono mr-1.5">#{idx + 1}</span>
                                {getPageName(pg)}
                              </span>
                              <span className="font-mono text-[10.5px] text-slate-400 shrink-0">{cnt}회</span>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                        <span className="text-[10.5px] font-bold text-slate-400 block">접속 시간대 분포</span>
                        <div className="grid grid-cols-4 gap-1.5 text-center">
                          {[
                            { label: '새벽', sub: '0-6시', val: monitoringSummary.slotCounts.dawn },
                            { label: '오전', sub: '6-12시', val: monitoringSummary.slotCounts.morning },
                            { label: '오후', sub: '12-19시', val: monitoringSummary.slotCounts.afternoon },
                            { label: '심야', sub: '19-24시', val: monitoringSummary.slotCounts.night }
                          ].map((sl) => {
                            const pct = monitoringSummary.totalRaw ? Math.round((sl.val / monitoringSummary.totalRaw) * 100) : 0;
                            return (
                              <div key={sl.label} className="p-1.5 rounded-lg bg-white/5 border border-white/5">
                                <div className="text-[10px] font-bold text-slate-300">{sl.label}</div>
                                <div className="text-[13px] font-mono font-black text-rose-300 mt-0.5">{pct}%</div>
                                <div className="text-[9px] font-mono text-slate-500">{sl.val}건</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    {/* 대상자 필터 */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'ALL', label: '전체 대상' },
                        { id: TARGET_NAME, label: `💋 ${TARGET_NAME}만 (${monitoringSummary.partnerLogCount})` },
                        ...(WATCH_NAME ? [{ id: WATCH_NAME, label: `📡 ${WATCH_NAME}만 (${monitoringSummary.watchLogCount})` }] : [])
                      ].map(u => (
                        <button
                          key={u.id}
                          onClick={() => setLogUserFilter(u.id)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            logUserFilter === u.id
                              ? u.id === WATCH_NAME
                                ? 'bg-sky-500 text-white'
                                : 'bg-rose-500 text-white'
                              : 'border border-white/10 text-slate-400 bg-white/5'
                          }`}
                        >
                          {u.label}
                        </button>
                      ))}
                    </div>

                    {/* 활동 유형 필터 (기본: 홈 제외 실제 페이지 이동 우선 표시) */}
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'NON_HOME', label: '실제 페이지만 (홈 제외)' },
                        { id: 'ALL', label: '전체 (홈 포함)' },
                        { id: 'WRITE', label: '작성 기록만' },
                        { id: '목장', label: '목장' },
                        { id: 'QT', label: 'QT' },
                        { id: '예배', label: '예배' },
                        { id: '간증', label: '간증' }
                      ].map(f => (
                        <button key={f.id} onClick={() => setLogFilter(f.id)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${logFilter === f.id ? 'bg-white text-black' : 'border border-white/10 text-slate-400 bg-white/5'}`}>
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/50 overflow-hidden max-h-[420px] overflow-y-auto hide-scrollbar">
                      <div className="divide-y divide-white/5">
                        {filteredLogs.length === 0 ? (
                          <div className="py-10 px-4 text-center space-y-2">
                            <p className="text-[12px] font-medium text-slate-400">
                              {logFilter === 'NON_HOME'
                                ? '선택된 대상의 홈 화면 외 페이지 이동 기록이 아직 없습니다.'
                                : '기록된 활동이 없습니다.'}
                            </p>
                            {logFilter === 'NON_HOME' && monitoringSummary.homeCnt > 0 && (
                              <button
                                type="button"
                                onClick={() => setLogFilter('ALL')}
                                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-slate-200 cursor-pointer"
                              >
                                홈 화면 접속 기록 {monitoringSummary.homeCnt}건 함께 보기
                              </button>
                            )}
                          </div>
                        ) : (
                          filteredLogs.map((log, idx) => {
                            const isWrite = log.action_type === 'write';
                            const isWatchLog = Boolean(WATCH_NAME && matchesUserPrefix(log.user_name, WATCH_NAME));
                            const dObj = log.created_at ? new Date(log.created_at) : null;
                            const timeBadge = dObj
                              ? `${dObj.toDateString() === new Date().toDateString() ? '오늘' : `${dObj.getMonth() + 1}/${dObj.getDate()}`} ${dObj.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`
                              : '';
                            return (
                              <div key={log.id || idx} className="p-3.5 flex flex-col gap-1.5 w-full hover:bg-white/5 transition-colors">
                                <div className="flex justify-between items-center gap-2 w-full">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 border ${
                                        isWatchLog
                                          ? 'bg-sky-500/10 border-sky-500/20 text-sky-400'
                                          : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                                      }`}
                                    >
                                      {isWatchLog ? `📡 ${log.user_name || WATCH_NAME}` : `💋 ${log.user_name || TARGET_NAME}`}
                                    </span>
                                    <span className="text-[12.5px] font-black text-slate-200 truncate">
                                      {isWrite ? '작성/응답 ✍️' : '접속 ✨'} {getPageName(log.page_visited)}
                                    </span>
                                    {log._repeatCount > 1 && (
                                      <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9.5px] font-mono text-slate-300 shrink-0">
                                        ×{log._repeatCount}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10.5px] font-bold text-slate-500 shrink-0">
                                    {timeBadge}
                                  </span>
                                </div>
                                {log.action_detail && (
                                  <p
                                    className={`text-[11.5px] font-medium leading-[1.6] text-slate-400 pl-2.5 border-l-2 mt-1 break-keep ${
                                      isWatchLog ? 'border-sky-500/40' : 'border-rose-500/40'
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
                    <span className="text-[13px] font-black text-white">익명 메시지 등록</span>
                    <select value={injectionType} onChange={e => setInjectionType(e.target.value)} className="w-full p-3 rounded-xl text-[12.5px] font-bold outline-none border bg-black/40 border-white/10 text-white focus:border-rose-400 cursor-pointer">
                      <option value="prayer">기도 보관함 (익명 기도)</option>
                      <option value="thanks">감사 일기 (익명 감사)</option>
                      <option value="idle_msg">여백의 시간 (3분 멈춤 멘트)</option>
                    </select>
                    <textarea value={injectionText} onChange={e => setInjectionText(e.target.value)} placeholder="등록할 문장을 입력하세요..." rows={3} className="w-full p-3 rounded-xl text-[12.5px] leading-[1.7] outline-none resize-none border bg-black/40 border-white/10 text-white focus:border-rose-400 select-text" />
                    <button onClick={handleSendInjection} className="w-full py-3.5 mt-1 rounded-xl bg-white text-slate-900 font-black text-[12.5px] shadow-sm active:scale-95 transition-transform cursor-pointer">
                      등록하기
                    </button>
                  </div>
                </div>
              )}

              {/* [TAB 5] 프리셋 스튜디오 + 퀵 프리셋 컨트롤러 */}
              {adminTab === 'presetStudio' && (
                <div className="w-full space-y-5 animate-fade-in-up">
                  <div className="p-4 sm:p-6 rounded-[24px] bg-gradient-to-br from-rose-950/70 via-[#120914] to-slate-950 border border-rose-500/40 shadow-[0_0_35px_rgba(225,29,72,0.25)] space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-rose-500/20 pb-3">
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono font-black uppercase tracking-widest text-rose-400 block">
                          PRESET & SCHEDULE DISPATCHER
                        </span>
                        <h3 className="text-[15.5px] sm:text-[16px] font-black text-white mt-0.5 break-keep">
                          퀵 프리셋 즉시 발송 컨트롤러
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={handleSpinPreset}
                        className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-rose-600 hover:from-fuchsia-500 hover:to-rose-500 text-white text-[11.5px] font-black shadow-[0_0_15px_rgba(217,70,239,0.5)] cursor-pointer active:scale-95 transition-all shrink-0"
                      >
                        랜덤 프리셋 선택
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {QUICK_PRESETS.map((preset) => {
                        const isSel = selectedPreset?.id === preset.id;
                        return (
                          <div
                            key={preset.id}
                            onClick={() => {
                              setSelectedPreset(preset);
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
                          항목 제목 / 서브 정보 (수정 가능)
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
                          {TARGET_NAME}에게 보낼 안내 문구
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
                          onClick={handleDispatchPreset}
                          className="py-3 px-4 rounded-xl bg-gradient-to-r from-rose-600 via-red-600 to-fuchsia-700 hover:from-rose-500 hover:to-fuchsia-600 text-white font-black text-[12px] shadow-[0_0_25px_rgba(225,29,72,0.5)] cursor-pointer active:scale-95 transition-all"
                        >
                          즉시 활성화
                        </button>
{!isChoiceChaosLocked && (
                        <button
                          type="button"
                          onClick={handleRevokePreset}
                          className="py-3 px-4 rounded-xl bg-amber-600/90 hover:bg-amber-500 text-white font-black text-[12px] cursor-pointer active:scale-95 transition-all"
                        >
                          즉시 회수
                        </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setMailTitle(`[프리셋 안내] ${selectedPreset?.title || '프리셋 알림'}`);
                            setMailContent(`📌 준비 자세: ${customMissionPose}\n\n${customMissionCommand}`);
                            setCustomLetterTitle(`[프리셋 안내] ${selectedPreset?.title || '프리셋 알림'}`);
                            setCustomLetterBody(`📌 준비 자세: ${customMissionPose}\n\n${customMissionCommand}`);
                            alert('선택한 내용이 메시지 편집창에 복사되었습니다.');
                          }}
                          className="py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-rose-200 font-bold text-[12px] cursor-pointer transition-all"
                        >
                          팝업 메시지로 복사
                        </button>
                      </div>
                    </div>
                  </div>

                  <PresetManager
                    liveBusChannelRef={liveBusChannelRef}
                    partnerBusOnline={partnerBusOnline}
                    nakjangLocked={isNakjangLocked}
                    nakjangRemainLabel={nakjangRemainLabel}
                    onTriggerNakjangLock={triggerNakjangLock}
                  />
                </div>
              )}

              {/* [TAB 5-B] ⛓️ SM 플레이 제어 (내가 시작/회수 · 모하나 전권 명령) */}
              {adminTab === 'smPlay' && (
                <div className="space-y-4 w-full animate-fade-in-up">
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-950/60 via-[#12060B] to-slate-950 border border-rose-500/40 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <span className="text-[10px] font-mono font-black text-rose-400 tracking-widest uppercase block">
                          REVERSE COMMAND SESSION · AES-256 E2EE
                        </span>
                        <h3 className="text-[16px] font-black text-white mt-0.5">
                          ⛓️ {TARGET_NAME} 주인님 SM 플레이 세션 제어
                        </h3>
                        <p className="text-[11.5px] text-slate-300 mt-1 break-keep">
                          내가 [시작]을 누르면 {TARGET_NAME} 화면에 커맨드 창이 열립니다. {TARGET_NAME}이 스타트하고 내가 받아주면, 그 뒤로는 {TARGET_NAME}만 계속/멈춤과 명령을 결정합니다.
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[11px] font-mono font-black border shrink-0 self-start ${
                        smSession?.isActive
                          ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}>
                        {smSession?.isActive
                          ? smSession.phase === 'active'
                            ? '● 진행 중 (주인님 통제)'
                            : smSession.phase === 'awaiting_accept'
                            ? '● 수락 대기'
                            : smSession.phase === 'stopped_by_dom'
                            ? '● 주인님이 멈춤'
                            : '● 스타트 대기'
                          : '대기 OFF'}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-black/55 border border-rose-500/35 text-center space-y-1.5">
                      <div className="text-[13px] font-black text-rose-300">
                        🔒 SM 플레이 시작 · 종료는 {TARGET_NAME} 전용 권한입니다
                      </div>
                      <div className="text-[11px] text-slate-300 break-keep leading-relaxed">
                        {TARGET_NAME} 앱에서 로고 5회 클릭 → 전용 PIN 해제 후 직접 SM 플레이를 시작·종료할 수 있습니다.<br />
                        (단, 내가 발송한 항목을 임의 회수할 경우 <b>선택의 시간</b> 블라인드 페널티로 강제 발동될 수 있습니다.)
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="text-[11px] text-slate-300 break-keep">
                          <span className="font-black text-emerald-300 block">🔐 F12 평문 노출 0% · AES-256 통합 마스터 팩 업로드</span>
                          <span>vault_master_pack_upload.json(또는 sm_content_pack.json)을 1회 올리면 AES-256 암호화되어 전 모듈(미션·스크래치·코스·1:1채널·큐시트·SM)에 즉시 동기화됩니다.</span>
                          {smPackStatus && <span className="block text-amber-300 font-bold mt-0.5">{smPackStatus}</span>}
                        </div>
                        <div className="shrink-0">
                          <input
                            ref={smPackInputRef}
                            type="file"
                            accept=".json,application/json"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (!f || !supabase) return;
                              try {
                                const parsed = JSON.parse(await f.text());
                                if (!Array.isArray(parsed?.stages)) throw new Error('올바른 마스터/SM JSON 파일이 아닙니다.');
                                const { error } = await supabase.from('private_sync_store').upsert([{
                                  key: CLOUD_SM_CONTENT_KEY,
                                  payload: encryptSecret(JSON.stringify(parsed))
                                }], { onConflict: 'key' });
                                if (error) throw error;
                                invalidateVaultPackCache();
                                const extraCnt = (Array.isArray(parsed.spicyExpansionMissions) ? parsed.spicyExpansionMissions.length : 0)
                                  + (Array.isArray(parsed.scratchCards) ? parsed.scratchCards.length : 0)
                                  + (Array.isArray(parsed.surpriseMissions) ? parsed.surpriseMissions.length : 0);
                                setSmPackStatus(`✓ AES-256 암호화 완료 (${parsed.stages.length}단계 · 추가항목 ${extraCnt}건)`);
                                appendVaultAuditLog({ type: 'sm_pack_upload', severity: 'info', detail: `통합 암호화 마스터 팩 업로드 (${parsed.stages.length}단계)` }).catch(() => {});
                              } catch (err) {
                                setSmPackStatus('업로드 실패: ' + (err?.message || '오류'));
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => smPackInputRef.current?.click()}
                            className="h-9 px-3.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-[11.5px] font-black cursor-pointer"
                          >
                            📦 통합 마스터 팩 업로드
                          </button>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-black/45 border border-white/15 space-y-2 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-black text-amber-300">🛡️ {TARGET_NAME} 폰 로고 5회 클릭 진입 잠금 제어</span>
                          <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-black ${
                            partnerGateMode === 'locked'
                              ? 'bg-rose-600 text-white'
                              : partnerGateMode === 'open'
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-amber-500 text-slate-950'
                          }`}>
                            {partnerGateMode === 'locked' ? '🔒 완전 잠금 중' : partnerGateMode === 'open' ? '🔓 상시 허용 중' : '⚡ 발사 후 자동개방'}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-300 break-keep leading-relaxed">
                          • <b>완전 잠금</b>: {TARGET_NAME} 폰에서 로고 5회 클릭을 100% 무반응 차단(열려있던 창도 즉시 닫힘).<br />
                          • <b>발사 후 자동개방</b>: 잠금 시점 이후 새로 SM·리빌 발동 시에만 개방. • <b>상시 허용</b>: 언제든 5회 클릭으로 입장.
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: 'locked', label: '🔒 완전 잠금', act: 'bg-rose-600 text-white border-rose-400' },
                            { id: 'auto', label: '⚡ 발사 후 자동', act: 'bg-amber-600 text-white border-amber-400' },
                            { id: 'open', label: '🔓 상시 허용', act: 'bg-emerald-600 text-white border-emerald-400' }
                          ].map((gm) => (
                            <button
                              key={gm.id}
                              type="button"
                              onClick={() => setPartnerConsoleGateMode(gm.id)}
                              className={`h-8 px-2 rounded-lg font-black text-[10.5px] cursor-pointer border transition-all ${
                                partnerGateMode === gm.id
                                  ? gm.act
                                  : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
                              }`}
                            >
                              {gm.label}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setShowAdminModal(false);
                              setShowPartnerConsole(true);
                            }}
                            className="sm:col-span-2 h-8 rounded-lg bg-gradient-to-r from-pink-500 to-rose-500 hover:brightness-110 text-white text-[11px] font-black cursor-pointer transition-all"
                          >
                            🌸 {TARGET_NAME} 전용 제어센터 화면 전환 (점검·편집)
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`${TARGET_NAME} 라운지의 SM 진행 기록(1단계·0건), 미션, 이벤트, 편집 설정을 모두 완전 초기화면으로 리셋할까요?`)) return;
                              const now = Date.now();
                              const nowIso = new Date(now).toISOString();
                              try { localStorage.removeItem('gtc_sm_progress_v1'); } catch (_) {}
                              if (supabase) {
                                try {
                                  await supabase.from('private_sync_store').upsert([
                                    { key: 'gtc_sm_progress_cloud_v1', payload: encryptSecret(JSON.stringify({ stage: 1, completed: [], completedMissions: [], pausedAt: 0, updatedAt: 0 })) },
                                    { key: 'gtc_reverse_mission_v1', payload: encryptSecret(JSON.stringify({ is_active: false, step_status: 'idle', fromPartnerConsole: true, sender: TARGET_NAME, targetUser: MY_NAME, revokedAt: now, updated_at: nowIso })) },
                                    { key: 'gtc_reverse_mission_photo_v1', payload: '' },
                                    { key: 'gtc_partner_event_live_v1', payload: encryptSecret(JSON.stringify({ is_open: false, updated_at: nowIso, triggeredAt: now, sender: TARGET_NAME, targetUser: MY_NAME, fromPartnerConsole: true })) },
                                    { key: 'gtc_partner_lounge_config_v1', payload: '' }
                                  ], { onConflict: 'key' });
                                } catch (_) {}
                              }
                              await updateSmSession({
                                isActive: false, phase: 'idle', stage: 1, completedMissions: [], activeCommand: null, subEvidence: {},
                                domUser: TARGET_NAME, subUser: MY_NAME, targetUser: TARGET_NAME, pausedAt: 0, startedAt: 0, revokedAt: now, updatedAt: now
                              });
                              alert(`✨ ${TARGET_NAME} 전용 제어센터가 완전 초기화면으로 리셋되었습니다!`);
                            }}
                            className="h-8 rounded-lg bg-rose-700/90 hover:bg-rose-600 border border-rose-400/40 text-white text-[10.5px] font-black cursor-pointer transition-all"
                          >
                            🔄 완전 초기화면 리셋
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* [TAB 6] 🛡️ 보안 점검 · 노출 진단 · 자동 잠금 · 접근 감사 로그 · 암호화 백업 */}
              {adminTab === 'album' && (
                <div className="space-y-4 w-full max-w-4xl mx-auto animate-fade-in-up">
                  <Suspense fallback={<div className="py-10 text-center text-slate-400 text-[12px]">🔐 암호화 사진첩 불러오는 중...</div>}>
                    <SecretEncryptedAlbum
                      myName={MY_NAME}
                      partnerName={TARGET_NAME}
                      currentUserName={MY_NAME}
                      liveBusChannelRef={liveBusChannelRef}
                    />
                  </Suspense>
                </div>
              )}

              {adminTab === 'security' && (
                <div className="space-y-5 w-full animate-fade-in-up">
                  {secNotice && (
                    <div className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[12px] font-bold">
                      ✓ {secNotice}
                    </div>
                  )}

                  {/* 1) 실시간 보안 점수 & 노출 위험도 자가 진단 */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-white/10 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center font-mono font-black border shrink-0 ${
                            secScan.grade === 'SAFE'
                              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                              : secScan.grade === 'WARN'
                              ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                              : 'bg-rose-500/15 border-rose-500/60 text-rose-300'
                          }`}
                        >
                          <span className="text-[19px] leading-none">{secScan.score}</span>
                          <span className="text-[9px] tracking-widest mt-0.5">{secScan.grade}</span>
                        </div>
                        <div>
                          <h3 className="text-[15px] font-black text-white">실시간 보안 · 노출 위험도 진단</h3>
                          <p className="text-[11.5px] text-slate-400 mt-0.5">
                            통신 암호화 · 메모리 키 격리 · 로컬 평문 잔여물 · PIN 잠금 상태를 점검합니다.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={refreshSecurityPanel}
                          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11.5px] font-bold cursor-pointer"
                        >
                          재점검 ⟳
                        </button>
                        <button
                          type="button"
                          onClick={handleShredLocalTraces}
                          className="px-3 py-1.5 rounded-xl bg-amber-600/85 hover:bg-amber-500 text-white text-[11.5px] font-black cursor-pointer"
                        >
                          로컬 흔적 소거
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(secScan.checks || []).map((chk) => (
                        <div
                          key={chk.id}
                          className={`p-3 rounded-xl border flex items-start justify-between gap-2 ${
                            chk.level === 'safe'
                              ? 'bg-emerald-950/20 border-emerald-500/25'
                              : chk.level === 'warn'
                              ? 'bg-amber-950/25 border-amber-500/35'
                              : 'bg-rose-950/30 border-rose-500/45'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-black text-white">{chk.label}</div>
                            <div className="text-[11px] text-slate-300 mt-0.5 leading-snug break-keep">{chk.detail}</div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-black shrink-0 ${
                              chk.level === 'safe'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : chk.level === 'warn'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-rose-500/25 text-rose-300'
                            }`}
                          >
                            {chk.level === 'safe' ? '안전' : chk.level === 'warn' ? '주의' : '위험'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2) 자동 잠금 · 프라이버시 위장 정책 + 원격 Kill-Switch */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/75 border border-white/10 space-y-3">
                      <h4 className="text-[14px] font-black text-white">자동 잠금 · 프라이버시 정책</h4>

                      <div className="flex items-center justify-between gap-2 py-1.5 border-b border-white/5">
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold text-slate-100">탭 이탈 · 화면 잠금 시 즉시 재잠금</div>
                          <div className="text-[10.5px] text-slate-400">폰을 끄거나 다른 앱으로 전환하면 제어센터 즉시 닫힘</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUpdateSecPolicy({ autoLockOnHide: !secPolicy.autoLockOnHide })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer shrink-0 ${
                            secPolicy.autoLockOnHide ? 'bg-emerald-600 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {secPolicy.autoLockOnHide ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 py-1.5 border-b border-white/5">
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold text-slate-100">무입력 자동 잠금 시간</div>
                          <div className="text-[10.5px] text-slate-400">제어센터를 열어둔 채 조작이 없으면 자동 잠금</div>
                        </div>
                        <select
                          value={secPolicy.idleLockMinutes}
                          onChange={(e) => handleUpdateSecPolicy({ idleLockMinutes: Number(e.target.value) })}
                          className="px-2.5 py-1 rounded-lg bg-black/60 border border-white/15 text-[11.5px] font-bold text-white outline-none cursor-pointer"
                        >
                          <option value={1}>1분</option>
                          <option value={3}>3분 (권장)</option>
                          <option value={5}>5분</option>
                          <option value={10}>10분</option>
                          <option value={0}>끄기</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between gap-2 py-1.5 border-b border-white/5">
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold text-slate-100">1:1 채널 · 오버레이 이탈 시 자동 위장</div>
                          <div className="text-[10.5px] text-slate-400">백그라운드 전환 시 성경 묵상 화면으로 자동 전환</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUpdateSecPolicy({ autoDisguiseChatOnHide: !secPolicy.autoDisguiseChatOnHide })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer shrink-0 ${
                            secPolicy.autoDisguiseChatOnHide ? 'bg-emerald-600 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {secPolicy.autoDisguiseChatOnHide ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 py-1.5">
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold text-slate-100">창 포커스 이탈 시 대화 블러 가림막</div>
                          <div className="text-[10.5px] text-slate-400">멀티태스킹 미리보기·옆자리 엿보기 방지</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUpdateSecPolicy({ blurChatOnWindowBlur: !secPolicy.blurChatOnWindowBlur })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer shrink-0 ${
                            secPolicy.blurChatOnWindowBlur ? 'bg-emerald-600 text-white' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {secPolicy.blurChatOnWindowBlur ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/75 border border-white/10 flex flex-col justify-between gap-3">
                      <div className="space-y-2.5">
                        <h4 className="text-[14px] font-black text-white">원격 긴급 잠금 &amp; 암호화 백업</h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed break-keep">
                          다른 기기나 탭에 제어센터·1:1 채널이 열려 있을 때 원격 Kill-Switch로 즉시 위장 잠금하거나, 커스텀 설정을 AES-256 암호화 파일로 백업·복원합니다.
                        </p>

                        <button
                          type="button"
                          onClick={handleTriggerKillSwitch}
                          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-700 to-red-600 hover:from-rose-600 hover:to-red-500 text-white font-black text-[12px] shadow-md cursor-pointer active:scale-95 transition-all"
                        >
                          🚨 전 기기 원격 긴급 잠금 (Kill-Switch)
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={purgingChat}
                            onClick={() => handlePurgeDirectChat('recent10')}
                            className="py-2 px-2.5 rounded-xl bg-amber-950/60 hover:bg-amber-900/70 border border-amber-500/40 text-amber-200 text-[11px] font-black cursor-pointer disabled:opacity-45"
                          >
                            🧹 1:1 최근 10건 소거
                          </button>
                          <button
                            type="button"
                            disabled={purgingChat}
                            onClick={() => handlePurgeDirectChat('all')}
                            className="py-2 px-2.5 rounded-xl bg-red-950/70 hover:bg-red-900/80 border border-red-500/50 text-rose-200 text-[11px] font-black cursor-pointer disabled:opacity-45"
                          >
                            🧹 1:1 전체 대화 소거
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={handleExportVaultBackup}
                            className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[11.5px] font-bold cursor-pointer"
                          >
                            암호화 백업 (.enc)
                          </button>
                          <button
                            type="button"
                            onClick={() => backupFileInputRef.current?.click()}
                            className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-rose-200 text-[11.5px] font-bold cursor-pointer"
                          >
                            백업 복원 불러오기
                          </button>
                          <input
                            ref={backupFileInputRef}
                            type="file"
                            accept=".json,.enc.json,application/json"
                            onChange={handleImportVaultBackup}
                            className="hidden"
                          />
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-2">
                        <div className="text-[11px] text-slate-300">
                          PIN 가드 상태:{' '}
                          <b className={pinGuard.fails > 0 ? 'text-amber-300' : 'text-emerald-300'}>
                            {pinGuard.isLocked ? `잠금(${pinGuard.remainSec}초)` : `실패 ${pinGuard.fails}회`}
                          </b>
                        </div>
                        {pinGuard.fails > 0 && (
                          <button
                            type="button"
                            onClick={async () => {
                              const clean = await resetPinGuard();
                              setPinGuard(clean);
                              setSecScan(runVaultSecurityScan());
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-slate-200 cursor-pointer"
                          >
                            카운트 초기화
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 2-B) 듀레스 PIN (가짜 위장 PIN) 설정 */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/75 border border-emerald-500/25 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-[13.5px] font-black text-emerald-300">🎭 듀레스 PIN (가짜 위장 PIN)</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 break-keep">
                          누군가 앞에서 PIN 입력을 요구할 때 이 번호를 넣으면 오류 대신 평범한 &lsquo;성경 통독 유지보수 통계&rsquo; 화면이 열리고 감사 로그에 경고가 기록됩니다.
                        </p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black border ${duressConfigured ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300' : 'bg-white/5 border-white/10 text-slate-400'}`}>
                        {duressConfigured ? 'ACTIVE' : '미설정'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="password"
                        inputMode="numeric"
                        value={duressPinDraft}
                        onChange={(e) => setDuressPinDraft(e.target.value)}
                        placeholder="가짜 위장 PIN (4자리 이상, 진짜 PIN과 다르게)"
                        className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white text-[12px] font-mono outline-none focus:border-emerald-400"
                      />
                      <button
                        type="button"
                        onClick={handleSaveDuressPin}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11.5px] cursor-pointer shrink-0"
                      >
                        위장 PIN 저장
                      </button>
                      {duressConfigured && (
                        <button
                          type="button"
                          onClick={handleClearDuressPin}
                          className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 font-bold text-[11.5px] cursor-pointer shrink-0"
                        >
                          해제
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 3) 암호화 접근 감사 로그 (Audit Trail) */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/75 border border-white/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                      <div>
                        <h4 className="text-[14px] font-black text-white">접근 감사 로그 (AES-256 암호화 저장)</h4>
                        <p className="text-[11px] text-slate-400">PIN 성공/실패 · 잠금 발동 · 원격 제어 · 백업 이력이 최대 80건 보관됩니다.</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={refreshSecurityPanel}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-slate-200 cursor-pointer"
                        >
                          새로고침
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm('암호화 감사 로그를 초기화하시겠습니까?')) return;
                            const next = await clearVaultAuditLogs();
                            setAuditLogs(next);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-700/50 text-[11px] font-bold text-rose-300 cursor-pointer"
                        >
                          로그 초기화
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'ALL', label: `전체 (${auditLogs.length})` },
                        { id: 'AUTH', label: '인증·잠금' },
                        { id: 'ALERT', label: '경고·위험만' },
                        { id: 'CTRL', label: '제어·백업' }
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setAuditFilter(f.id)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            auditFilter === f.id ? 'bg-white text-slate-950' : 'bg-white/5 text-slate-400 border border-white/10'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-xl border border-white/10 bg-black/40 max-h-[280px] overflow-y-auto divide-y divide-white/5 hide-scrollbar">
                      {auditLogs
                        .filter((lg) => {
                          if (auditFilter === 'ALL') return true;
                          if (auditFilter === 'ALERT') return lg.severity === 'warn' || lg.severity === 'critical';
                          if (auditFilter === 'AUTH') return String(lg.type || '').includes('pin') || String(lg.type || '').includes('lock') || String(lg.type || '').includes('session');
                          return !String(lg.type || '').includes('pin') && !String(lg.type || '').includes('session');
                        })
                        .map((lg) => (
                          <div key={lg.id} className="p-3 flex items-start justify-between gap-3 text-[11.5px]">
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-black uppercase ${
                                    lg.severity === 'critical'
                                      ? 'bg-rose-500/25 text-rose-300'
                                      : lg.severity === 'warn'
                                      ? 'bg-amber-500/25 text-amber-300'
                                      : 'bg-sky-500/20 text-sky-300'
                                  }`}
                                >
                                  {lg.severity === 'critical' ? 'CRIT' : lg.severity === 'warn' ? 'WARN' : 'INFO'}
                                </span>
                                <span className="font-bold text-slate-100 break-keep">{lg.detail}</span>
                              </div>
                              <div className="text-[10px] font-mono text-slate-500">
                                {lg.device || 'Unknown'} · {lg.actor} · {lg.type}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-slate-500 shrink-0">
                              {lg.ts ? new Date(lg.ts).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
                            </span>
                          </div>
                        ))}
                      {auditLogs.length === 0 && (
                        <div className="py-8 text-center text-[12px] text-slate-500">기록된 감사 로그가 없습니다.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 메시지 편지 미리보기 모달 */}
      {selectedMailPreview && isPrivileged && (
        <div className="fixed inset-0 z-[100000] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 select-none animate-fade-in">
          <div className="w-full max-w-[420px] rounded-[28px] bg-[#FFFDF9] text-slate-800 p-6 shadow-2xl border border-amber-200/80 flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-amber-100 pb-2.5">
              <span className="text-[11px] font-serif font-black text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded">
                From. {selectedMailPreview.sender}
                {selectedMailPreview.id && (
                  <span className={`ml-2 px-2 py-0.5 rounded-full text-[9.5px] font-black ${selectedMailPreview.is_read ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {selectedMailPreview.is_read
                      ? `✓ 읽음${selectedMailPreview.read_at ? ` (${new Date(selectedMailPreview.read_at).toLocaleString('ko-KR')})` : ''}`
                      : '● 안 읽음'}
                  </span>
                )}
              </span>
              <button onClick={() => setSelectedMailPreview(null)} className="text-slate-400 hover:text-slate-800 font-bold text-xs cursor-pointer">✕ 닫기</button>
            </div>
            <h3 className="text-[17px] font-serif font-black text-slate-900 leading-snug break-keep">{selectedMailPreview.title}</h3>
            <div className="text-[13px] leading-[1.9] font-serif text-slate-700 whitespace-pre-wrap max-h-[300px] overflow-y-auto hide-scrollbar font-bold break-keep">
              {selectedMailPreview.content}
            </div>
            <button
              onClick={() => setSelectedMailPreview(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-bold text-[12px] transition-colors cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* 팝업 메시지 카드 모달 */}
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
                    터치하여 {receivedLetter.sender || MY_NAME}의 메시지를 확인하세요
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-full rounded-[32px] bg-[#FFFDF9] text-slate-800 p-6 sm:p-7 shadow-[0_30px_70px_rgba(0,0,0,0.6)] border border-amber-200/80 flex flex-col gap-4 animate-fade-in-up max-h-[85vh] overflow-y-auto hide-scrollbar">
                <div className="flex items-center justify-between border-b border-amber-150 pb-3">
                  <span className="text-[11.5px] font-serif font-black tracking-widest text-amber-900 bg-amber-100/90 px-3 py-1 rounded-md uppercase">
                    From. {receivedLetter.sender || MY_NAME}
                  </span>
                  <span className="text-[11px] font-bold text-rose-600">1:1 암호화 메시지</span>
                </div>

                <h3 className="text-[18px] font-serif font-black text-slate-900 mt-1 leading-snug break-keep">
                  {receivedLetter.title || customLetterTitle}
                </h3>

                <div className="py-2 text-[14px] leading-[1.95] font-serif text-slate-800 font-bold whitespace-pre-wrap max-h-[260px] overflow-y-auto hide-scrollbar break-keep">
                  {receivedLetter.content || customLetterBody}
                </div>

                {showReplyForm ? (
                  <div className="flex flex-col gap-2 pt-2 border-t border-amber-150 animate-fade-in">
                    <span className="text-[11px] font-bold text-rose-600">💌 {isOwner ? TARGET_NAME : MY_NAME}에게 보낼 답장 쓰기</span>
                    <textarea
                      rows={4}
                      value={replyContent}
                      onChange={e => setReplyContent(e.target.value)}
                      placeholder="전할 진심을 적어줘..."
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
                        onClick={handleSendReplyFromPartner}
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
                      <span>✍️</span> 답장 작성하기
                    </button>
                    <button
                      onClick={handleCloseEnvelope}
                      className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12px] font-bold transition-colors cursor-pointer text-center"
                    >
                      확인 (닫기)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5단계 순차 카드 모달 */}
      {showStepModal && (isPartner || ((isTestMode || ownerReceivedPartnerEvent) && isOwner)) && (
        <div
          className="fixed inset-0 z-[9999] w-full h-[100dvh] bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#881337] backdrop-blur-3xl flex flex-col items-center justify-center cursor-pointer transition-opacity duration-1000 select-none overflow-y-auto py-10"
          onClick={!hasStartedAudio ? handleFirstTouchPlayAudio : handleBackgroundClick}
        >
          {isTestMode && (
            <div className="absolute top-6 text-rose-300 font-black text-[10.5px] tracking-widest uppercase animate-pulse px-3.5 py-1 border border-rose-400/40 rounded-full bg-rose-500/20 shadow-sm">
              [ 미리보기 ]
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
                  새로운 메시지가<br />
                  <span className="text-rose-400">도착했습니다</span>.
                </h2>
                <div className="mt-8 flex flex-col items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400 animate-ping mb-1" />
                  <span className="text-[14px] font-black text-rose-200 tracking-widest animate-pulse">
                    화면을 터치해
                  </span>
                  <span className="text-[11.5px] font-bold text-rose-300/70 tracking-wider">
                    터치하여 내용을 확인하세요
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
                      {ownerReceivedPartnerEvent && isOwner ? `${MY_NAME}님, ${TARGET_NAME}님의 메시지입니다.` : `${TARGET_NAME}님, 확인해 주세요.`}<br />
                      <span className="text-white text-[18px] sm:text-[21px] block mt-2 font-black">1:1 채널로 이동하거나 전화를 걸 수 있습니다.</span>
                    </h2>

                    <div className="flex flex-col gap-3 w-full max-w-[340px]">
                      <button
                        onClick={handleAccept}
                        className="w-full py-3.5 px-4 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white rounded-full font-black text-[14.5px] sm:text-[15.5px] shadow-[0_0_35px_rgba(244,63,94,0.6)] active:scale-95 transition-all cursor-pointer text-center flex items-center justify-center gap-2"
                      >
                        1:1 다이렉트 채널 상태
                      </button>

                      <a
                        href={OWNER_PHONE ? `tel:${OWNER_PHONE}` : "#"}
                        onClick={() => {
                          if (acousticRef.current) {
                            acousticRef.current.pause();
                            acousticRef.current.currentTime = 0;
                          }
                          if (!isTestMode) { sessionStorage.setItem('gtc_ev_seen', 'true'); sessionStorage.setItem('gtc_ev_seen_ver', sessionStorage.getItem('gtc_ev_active_ver') || 'v1'); }
                          setShowStepModal(false);
                          setIsTestMode(false);
                          setHasStartedAudio(false);
                        }}
                        className="w-full py-3.5 px-4 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-900 hover:to-black text-white rounded-full font-black text-[13.5px] sm:text-[14px] shadow-[0_0_20px_rgba(244,63,94,0.5)] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer text-center border border-white/10"
                      >
                        <IconPhone className="w-4 h-4 shrink-0" /> 전화 걸기
                      </a>

                      <button
                        onClick={handleDecline}
                        className="w-full py-2.5 mt-0.5 bg-transparent text-slate-400 hover:text-white rounded-full font-bold text-[12.5px] active:scale-95 transition-all cursor-pointer"
                      >
                        닫기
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

      {/* 📡 파트너 기기 실시간 원격 수신기 (터치 스파크 · 라이브 햅틱 · 사운드보드 · 퀵 체크인 · 원격 호출) */}
      {isPartner && (
        <SecretPartnerLiveReceiver
          isPartner={isPartner}
          targetName={TARGET_NAME}
          liveBusChannelRef={liveBusChannelRef}
          acousticRef={acousticRef}
          setActiveScreen={setActiveScreen}
          onQuickPanicHide={activateQuickHide}
        />
      )}

      {/* 🔐 [임의 회수 페널티 5번] 모하나 전용 시크릿제어센터 로그인 방법 & PIN 자동 공개 팝업 */}
      {isPartner && consoleRevealPopup?.active && (
        <div className="fixed inset-0 z-[100045] bg-black/92 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-sm rounded-[28px] bg-gradient-to-b from-[#1E1024] via-[#120D1A] to-[#08090F] border-2 border-fuchsia-500/60 p-6 shadow-[0_0_50px_rgba(217,70,239,0.38)] text-center space-y-5">
            <div className="space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-fuchsia-600/25 border border-fuchsia-400/50 mx-auto flex items-center justify-center text-3xl shadow-inner">
                🔐
              </div>
              <div className="inline-flex px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 font-mono text-[10px] font-black tracking-widest">
                SECRET CONTROL CENTER UNLOCKED
              </div>
              <h3 className="text-[19px] font-black text-white leading-snug break-keep">
                {TARGET_NAME} 전용 시크릿제어센터가<br />자동으로 개방되었습니다
              </h3>
              <p className="text-[11.5px] text-slate-300 leading-relaxed break-keep">
                {MY_NAME}님이 보낸 항목을 임의로 회수해 페널티가 발동되었습니다.<br />
                아래 입장 방법과 비밀번호로 언제든 시크릿제어센터에 들어올 수 있습니다.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-black/60 border border-white/15 space-y-3 text-left">
              <div className="space-y-0.5">
                <div className="text-[10px] font-mono font-bold text-fuchsia-300">STEP 1 · 접속 방법</div>
                <div className="text-[12.5px] font-black text-white">
                  앱 상단 <span className="text-amber-300">교회 로고를 빠르게 5회 연속 클릭</span>
                </div>
              </div>
              <div className="pt-2 border-t border-white/10 space-y-1">
                <div className="text-[10px] font-mono font-bold text-fuchsia-300">STEP 2 · 전용 비밀번호 (PIN)</div>
                <div className="py-2.5 rounded-xl bg-fuchsia-950/60 border border-fuchsia-400/40 text-center font-mono text-[26px] font-black tracking-[0.45em] text-amber-200 select-all">
                  {decodePartnerRevealCode()}
                </div>
              </div>
              <div className="pt-2 border-t border-white/10 text-[10.5px] text-slate-300 leading-relaxed">
                • 양방향 시크릿 공유 사진첩 · SM 플레이 단독 시작/종료<br />
                • 전체 미션/이벤트/편지 역발송 · 1:1 시크릿채팅
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={async () => {
                  setConsoleRevealPopup(null);
                  if (supabase) {
                    supabase.from('private_sync_store').upsert([{
                      key: CLOUD_CONSOLE_REVEAL_KEY,
                      payload: encryptSecret(JSON.stringify({ active: false, confirmedAt: Date.now(), targetUser: TARGET_NAME }))
                    }], { onConflict: 'key' }).then(() => {}).catch(() => {});
                  }
                  await handleConfirmChoiceChaos('시크릿제어센터 로그인·PIN 확인 후 입장');
                  setShowPartnerConsole(true);
                }}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-rose-600 to-amber-500 hover:brightness-110 text-white font-black text-[13.5px] cursor-pointer active:scale-95 shadow-[0_0_25px_rgba(236,72,153,0.45)]"
              >
                🔓 지금 바로 제어센터 입장하기
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConsoleRevealPopup(null);
                  if (supabase) {
                    supabase.from('private_sync_store').upsert([{
                      key: CLOUD_CONSOLE_REVEAL_KEY,
                      payload: encryptSecret(JSON.stringify({ active: false, confirmedAt: Date.now(), targetUser: TARGET_NAME }))
                    }], { onConflict: 'key' }).then(() => {}).catch(() => {});
                  }
                  await handleConfirmChoiceChaos('시크릿제어센터 로그인·PIN 확인');
                }}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-[12px] cursor-pointer"
              >
                확인 (나중에 로고 5회 클릭으로 입장)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🔐 모하나 전용 시크릿제어센터 (파트너 접근 + 정신동 관리자 실시간 전환·편집·동기화 지원) */}
      {(isPartner || isOwner) && showPartnerConsole && (
        <Suspense fallback={null}>
          <PartnerSecretConsole
            open={showPartnerConsole}
            isOwnerPreview={isOwner && !ownerPreviewInvite && !ownerPreviewThreshold}
            ownerPreviewThreshold={ownerPreviewThreshold}
            timedInvite={ownerPreviewInvite || (partnerInviteBypass && isTimedInviteWindowActive ? timedInvite : null)}
            bypassPinByInvite={Boolean(ownerPreviewInvite || ownerPreviewThreshold || (partnerInviteBypass && isTimedInviteWindowActive) || (midnightBypass && midnightWindowStatus.active))}
            timedInviteRemainText={
              ownerPreviewInvite
                ? '미리보기 모드'
                : (isTimedInviteWindowActive
                  ? formatInviteRemain(timedInviteRemainMs)
                  : (midnightBypass && midnightWindowStatus.active ? `🌙 00시 랜덤 ${formatInviteRemain(midnightWindowStatus.remainMs)}` : ''))
            }
            midnightEvent={midnightBypass && midnightWindowStatus.active ? midnightWindowStatus.pickedEvent : null}
            secretJourneyCfg={secretJourneyCfg}
            ownerBusOnline={Boolean(ownerBusOnline && isPresenceBadgeAllowed)}
            onPassThresholdGate={handlePassThresholdGate}
            onTurnBackAtThreshold={handleTurnBackAtThreshold}
            onRequestNextTier={handlePartnerRequestNextTier}
            onPresenceStartChat={handlePartnerStartPresenceChat}
            onAcceptTimedInvite={handlePartnerAcceptTimedInvite}
            onDeclineTimedInvite={handlePartnerDeclineTimedInvite}
            onClose={() => {
              setShowPartnerConsole(false);
              setPartnerInviteBypass(false);
              setMidnightBypass(false);
              if (ownerPreviewInvite || ownerPreviewThreshold) {
                setOwnerPreviewInvite(null);
                setOwnerPreviewThreshold(false);
                setShowAdminModal(true);
              }
            }}
            onBackToOwnerConsole={isOwner ? () => {
              setShowPartnerConsole(false);
              setOwnerPreviewInvite(null);
              setShowAdminModal(true);
            } : undefined}
            onQuickHide={activateQuickHide}
            onOpenDirectChannel={() => {
              setShowPartnerConsole(false);
              setActiveScreen('directChannel');
            }}
            myName={MY_NAME}
            partnerName={TARGET_NAME}
            quickPresets={QUICK_PRESETS}
            vaultPresets={vaultPresets}
            smSession={smSession}
            onUpdateSmSession={updateSmSession}
            liveBusChannelRef={liveBusChannelRef}
            tbl={tbl}
            lk={lk}
            sk={sk}
          />
        </Suspense>
      )}

      {/* 🛡️ [철통 보안] 인증 세션 전용 오디오 태그 마운트 */}
      {isPrivileged && (
        <>
          <audio
            ref={acousticRef}
            src={bgmSrc}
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

  return typeof document !== 'undefined' ? createPortal(consoleContent, document.body) : consoleContent;
}
