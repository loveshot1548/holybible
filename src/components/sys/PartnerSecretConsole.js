// src/components/sys/PartnerSecretConsole.js
// 모하나 주인님 전용 시크릿제어센터 v3 (봄꽃 파스텔 핑크 프라이빗 라운지)
// - 미해제 시 외관 위장: 시스템 유지보수 패널 (복호화 불가 PBKDF2-SHA256 21만회 단방향 PIN 잠금)
// - 해제 후: 모하나(주인) 전용 봄꽃 파스텔 핑크 프라이빗 라운지 · 지령 대상 정신동(모하나 전용)
// - 기존 AES-256 암호화(encVault/decVault/encBroadcast) · Supabase 키 · VaultPackLoader 메모리 복호화 100% 보존
// - SM 플레이 1~12단계 비주얼 트랙 · 단독 시작/단계 지정/커맨드 창/저장 종료
// - 통합 미션 덱(주인 지령 · 1~12단계 개별 · 돌발 호출 · 연속 코스 · 포상/계약서 · 자유 직접 지령) + 인증샷 블러 검수
// - 즉석 명령 · 5단계 시크릿 이벤트 · 암호화 비밀 편지 · 1클릭 호출 시그널 · 공유 사진첩 · 1:1 시크릿채팅
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { encVault, decVault, encBroadcast, fetchEncryptedPreset } from '../../lib/privateVault';
import SecretEncryptedAlbum from './SecretEncryptedAlbum';
import { fetchVaultMasterPack, resolvePackTokens, subscribeVaultPackUpdates } from './VaultPackLoader';

// 단방향 PBKDF2-SHA256 (210,000회 키 스트레칭) — 원문 PIN은 코드 어디에도 존재하지 않으며 복호화 절대 불가
const DEFAULT_PARTNER_PIN_SALT_HEX = 'd2d1cc0d2eb430c9da488aac92453651ad6611398de5c91049226b8f9ca8e5f1';
const DEFAULT_PARTNER_PIN_HASH_HEX = 'cec3f0984b9f3cfae9aa22f84f6e11f9d3e2cff7bad1a26e0ac421bb60eeb199';
const PBKDF2_ITERATIONS = 210000;

const CLOUD_PARTNER_PIN_KEY = 'gtc_partner_pin_pbkdf2_v1';
const LOCAL_PARTNER_PIN_GUARD_KEY = 'gtc_partner_pin_guard_v1';
const CLOUD_PARTNER_EVENT_LIVE_KEY = 'gtc_partner_event_live_v1';
const CLOUD_PARTNER_DIALOGS_KEY = 'gtc_partner_event_dialogs_v1';
const CLOUD_REVERSE_MISSION_KEY = 'gtc_reverse_mission_v1';
const CLOUD_REVERSE_MISSION_PHOTO_KEY = 'gtc_reverse_mission_photo_v1';
const CLOUD_SM_PROGRESS_KEY = 'gtc_sm_progress_cloud_v1';
const CLOUD_PARTNER_LOUNGE_CONFIG_KEY = 'gtc_partner_lounge_config_v1';

function buildDefaultLoungeConfig(myName, partnerName) {
  return {
    headerTitle: `${partnerName} 주인님 라운지`,
    heroBadge: '🌸 MO·HA·NA PRIVATE LOUNGE',
    heroTitle: `${partnerName} 주인님, 오늘 ${myName}을 어떻게 갖고 놀까요?`,
    heroDesc: `여기는 오직 ${partnerName} 주인님만을 위해 열린 비밀 공간이에요. 부드럽게 시작해도 좋고, 마음 가는 대로 거칠게 지령을 내려도 ${myName}은 전부 따를 준비가 되어 있어요.`,
    showTabs: { missions: true, dispatch: true, album: true, chat: true },
    showQuickShortcuts: true,
    customInstantCmds: null, // null이면 마스터 팩 기본 목록 사용, 배열이면 사용자 편집본 우선 반영
    letterTemplates: [
      { l: '🌸 생각나', t: `${myName}, 지금 잠깐 내 생각만 해`, b: `오늘따라 자꾸 생각나서 먼저 보냈어.
지금 하던 일 잠깐 멈추고 나한테만 집중해.
오늘 밤엔 내가 원하는 대로 다 맞춰줄 거지?` },
      { l: '👑 오늘 밤 예고', t: `오늘 밤은 ${partnerName} 주인님 타임`, b: `${myName}, 오늘 밤 주도권은 100% 내 거야.
거절도 변명도 없이 내가 시키는 대로 전부 따라와.
준비됐으면 지금 바로 시크릿채팅으로 보고해.` },
      { l: '🔥 명령 대기', t: `지금 당장 명령 받을 준비해`, b: `아무도 못 보게 화면 살짝 가리고 읽어.
지금부터 내가 부를 때마다 바로 반응해야 해.
얼마나 기다렸는지 솔직하게 말해봐.` }
    ],
    draftLetter: { title: '', body: '' },
    quickSignals: [
      '🌸 지금 바로 내 생각만 해',
      '💬 시크릿채팅 바로 들어와',
      '👑 오늘 밤 주도권은 내 거야',
      '📸 지금 바로 인증샷 보내',
      '🔥 무릎 꿇고 명령 대기해',
      '💓 심장 뛰는 음성 녹음해',
      '🎀 잘했어, 오늘 포상 줄게',
      '⚡ 지금 당장 응답해!'
    ],
    updatedAt: 0
  };
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

function bytesToHex(buf) {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function derivePartnerPinHash(pinText, saltHex) {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(String(pinText || '')),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await window.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    256
  );
  return bytesToHex(bits);
}

function readPinGuard() {
  try {
    const raw = localStorage.getItem(LOCAL_PARTNER_PIN_GUARD_KEY);
    if (!raw) return { fails: 0, lockedUntil: 0 };
    const parsed = JSON.parse(decVault(raw));
    return parsed && typeof parsed === 'object' ? parsed : { fails: 0, lockedUntil: 0 };
  } catch (_) {
    return { fails: 0, lockedUntil: 0 };
  }
}

function writePinGuard(obj) {
  try {
    localStorage.setItem(LOCAL_PARTNER_PIN_GUARD_KEY, encVault(JSON.stringify(obj)));
  } catch (_) {}
}

function safeUnwrapImg(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let cur = raw.trim();
  for (let i = 0; i < 4; i++) {
    if (/^(https?:\/\/|\/|blob:|data:image\/)/i.test(cur)) return cur;
    try {
      const dec = decVault(cur);
      if (!dec || dec === cur) break;
      cur = dec.trim();
    } catch (_) {
      break;
    }
  }
  return /^(https?:\/\/|\/|blob:|data:image\/)/i.test(cur) ? cur : '';
}

// 어색한 구식 호칭 실시간 정제 (기존 클라우드 팩에서도 자연스러운 톤 유지)
function sanitizePartnerCopy(value, ownerName = '정신동', partnerName = '모하나') {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value
      .replace(/\uC5EC\uBCF4,\s*/g, `${ownerName}, `)
      .replace(/\uC5EC\uBCF4/g, ownerName)
      .replace(/\uB0B4 \uBAB8 \uB2E4 \uB2F9\uC2E0 \uAC70\uC57C/g, `내 몸 다 ${partnerName} 주인님 거야`)
      .replace(/\uB2F9\uC2E0\uC774 \uC8FC\uC778\uB2D8/g, '완벽한 주인님')
      .replace(/\uB2F9\uC2E0/g, '주인님');
  }
  if (Array.isArray(value)) return value.map((v) => sanitizePartnerCopy(v, ownerName, partnerName));
  if (typeof value === 'object') {
    const out = {};
    Object.keys(value).forEach((k) => {
      out[k] = sanitizePartnerCopy(value[k], ownerName, partnerName);
    });
    return out;
  }
  return value;
}

function formatTimerLabel(sec) {
  const s = Math.max(0, Number(sec) || 0);
  if (!s) return '자유 시간';
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r > 0 ? `${m}분 ${r}초` : `${m}분`;
}

// 기본 중립 폴백 (실제 미션·이벤트·즉석 명령은 PIN 해제 후 AES-256 클라우드 마스터 팩에서 메모리 복호화)
function buildFallbackPartnerMissions(ownerName, partnerName) {
  return [
    {
      id: 700,
      title: '직접 지령 보내기',
      space: '실내',
      points: 30,
      time_limit_sec: 180,
      leader_guide: `${partnerName} 주인님의 지령을 입력해 전달하세요.`,
      partner_mission: `${ownerName}에게 전달할 내용을 작성하고 인증을 요청합니다.`,
      steps: [
        { id: 1, step_order: 1, instruction: '지령 내용을 확인하고 준비합니다.', requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: '완료 후 인증을 제출합니다.', requires_photo_auth: true }
      ],
      penalty: { title: '시간 연장', description: '지연 시 다음 요청에 추가 조건을 적용합니다.' }
    }
  ];
}

function buildFallbackEventPresets(ownerName) {
  return {
    dominant: {
      label: '기본 5단계',
      dialogs: [
        `${ownerName}, 잠시 하던 일을 멈추고 내 말에 집중해.`,
        '지금 내가 먼저 부르는 거야.',
        '다른 생각 말고 끝까지 집중해서 읽어.',
        '준비가 됐으면 아래 버튼을 눌러.',
        '지금 바로 1:1 시크릿채팅으로 들어와.'
      ]
    }
  };
}

export default function PartnerSecretConsole({
  open = false,
  isOwnerPreview = false,
  ownerPreviewThreshold = false,
  timedInvite = null,
  bypassPinByInvite = false,
  timedInviteRemainText = '',
  midnightEvent = null,
  secretJourneyCfg = null,
  ownerBusOnline = false,
  onPassThresholdGate = null,
  onTurnBackAtThreshold = null,
  onRequestNextTier = null,
  onPresenceStartChat = null,
  onAcceptTimedInvite = null,
  onDeclineTimedInvite = null,
  onBackToOwnerConsole = null,
  onClose,
  onQuickHide,
  onOpenDirectChannel,
  myName = 'OWNER',
  partnerName = 'PARTNER',
  smSession = null,
  onUpdateSmSession,
  liveBusChannelRef = null,
  tbl = {},
  lk = {},
  sk = {}
}) {
  const [unlocked, setUnlocked] = useState(() => Boolean(isOwnerPreview || (bypassPinByInvite && timedInvite?.status === 'accepted')));
  const [inviteAccepted, setInviteAccepted] = useState(() => Boolean(timedInvite?.status === 'accepted'));
  const [ownerTierPreview, setOwnerTierPreview] = useState(0); // 0 = 풀뷰(4단계), 1~4 = 특정 단계 미리보기
  const [localGatePassedTier, setLocalGatePassedTier] = useState(0);
  const [showInnerPresenceModal, setShowInnerPresenceModal] = useState(false);
  const isPresenceActive = Boolean(!isOwnerPreview && ownerBusOnline && secretJourneyCfg?.presenceInviteEnabled === true);
  useEffect(() => {
    if (!isPresenceActive) setShowInnerPresenceModal(false);
  }, [isPresenceActive]);

  const rawUnlockedTier = Math.max(1, Math.min(4, Number(secretJourneyCfg?.unlockedTier) || 4));
  const effectiveTier = isOwnerPreview
    ? (ownerTierPreview >= 1 && ownerTierPreview <= 4 ? ownerTierPreview : 4)
    : rawUnlockedTier;
  const gatePassedTier = Math.max(Number(secretJourneyCfg?.thresholdPassedTier) || 0, localGatePassedTier);
  const needsFinalThresholdGate = Boolean(
    ownerPreviewThreshold
    || (!isOwnerPreview && secretJourneyCfg?.thresholdEnabled !== false && gatePassedTier < effectiveTier)
  );

  // 00시 랜덤 이벤트 진입 시 추천 탭 자동 포커스 (채팅 제외 내부 탭)
  useEffect(() => {
    if (!open || !midnightEvent?.tab) return;
    if (['lounge', 'missions', 'dispatch', 'album'].includes(midnightEvent.tab)) {
      setActiveTab(midnightEvent.tab);
    }
  }, [open, midnightEvent?.tab]);

  // 00시 랜덤 이벤트로 바로 들어왔을 때 무비번 자동 해제
  useEffect(() => {
    if (open && bypassPinByInvite && !timedInvite) {
      setUnlocked(true);
    }
  }, [open, bypassPinByInvite, timedInvite]);
  const [ownerEditMode, setOwnerEditMode] = useState(false);
  const [ownerTestPinScreen, setOwnerTestPinScreen] = useState(false);
  const [loungeConfig, setLoungeConfig] = useState(() => buildDefaultLoungeConfig(myName, partnerName));
  const [syncingConfig, setSyncingConfig] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(0);
  const [newInstantDraft, setNewInstantDraft] = useState('');
  const [newSignalDraft, setNewSignalDraft] = useState('');
  const [newTplLabel, setNewTplLabel] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pinChecking, setPinChecking] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinRecord, setPinRecord] = useState({
    salt: DEFAULT_PARTNER_PIN_SALT_HEX,
    hash: DEFAULT_PARTNER_PIN_HASH_HEX
  });
  const [activeTab, setActiveTab] = useState('lounge'); // 'lounge' | 'missions' | 'dispatch' | 'album'
  const [showPinChange, setShowPinChange] = useState(false);
  const [newPin1, setNewPin1] = useState('');
  const [newPin2, setNewPin2] = useState('');

  // ★ PIN 해제(open && unlocked) 이후에만 메모리에서 암호화 마스터 팩 복호화
  const [vaultPack, setVaultPack] = useState(null);
  const pscTokens = useMemo(
    () => ({
      '{{OWNER}}': myName,
      '{{TARGET}}': partnerName,
      '{{DOM}}': partnerName,
      '{{SUB}}': myName,
      '{{PRIMARY}}': lk?.primary || 'primary',
      '{{SECONDARY}}': lk?.secondary || 'secondary'
    }),
    [myName, partnerName, lk?.primary, lk?.secondary]
  );

  // 1) 1~12단계 SM 스테이지 (vaultPack.stages)
  const smStages = useMemo(() => {
    if (unlocked && Array.isArray(vaultPack?.stages) && vaultPack.stages.length > 0) {
      return sanitizePartnerCopy(resolvePackTokens(vaultPack.stages, pscTokens), myName, partnerName);
    }
    return [];
  }, [unlocked, vaultPack, pscTokens, myName, partnerName]);

  // 2) 주인 역전·고수위 지령 덱 (vaultPack.partnerReverseMissions + DB)
  const defaultReverseMissions = useMemo(() => {
    if (unlocked && Array.isArray(vaultPack?.partnerReverseMissions) && vaultPack.partnerReverseMissions.length > 0) {
      return sanitizePartnerCopy(resolvePackTokens(vaultPack.partnerReverseMissions, pscTokens), myName, partnerName);
    }
    return buildFallbackPartnerMissions(myName, partnerName);
  }, [unlocked, vaultPack, pscTokens, myName, partnerName]);

  const [dbReverseMissions, setDbReverseMissions] = useState([]);
  const reverseMissions = useMemo(() => {
    const map = new Map();
    defaultReverseMissions.forEach((m, idx) => {
      const k = m?.id ? `rev_${m.id}_${idx}` : `rev_i_${idx}`;
      if (!Array.from(map.values()).some((ex) => ex.title === m.title)) {
        map.set(k, { ...m, _cat: 'reverse', _key: k });
      }
    });
    dbReverseMissions.forEach((m, idx) => {
      if (m && m.title && !Array.from(map.values()).some((ex) => ex.title === m.title)) {
        const k = `db_${m.id || idx}`;
        map.set(k, { ...m, _cat: 'reverse', _key: k });
      }
    });
    return Array.from(map.values());
  }, [defaultReverseMissions, dbReverseMissions]);

  // 3) 1~12단계 개별 미션 플래튼 목록
  const stageMissionsFlat = useMemo(() => {
    const list = [];
    smStages.forEach((st) => {
      (st.missions || []).forEach((m, mi) => {
        list.push({
          id: 8000 + (Number(st.id) || 1) * 10 + mi,
          _key: `stg_${st.id}_${m.id || mi}`,
          _cat: 'stage',
          stageNum: Number(st.id) || 1,
          stageTitle: st.title,
          title: `[${st.id}단계] ${m.title}`,
          space: `${st.id}단계 · ${partnerName} 주인님 지정`,
          points: Number(m.points) || 40,
          time_limit_sec: Number(m.timeLimit) || 180,
          requiresPhoto: Boolean(m.requiresPhoto),
          leader_guide: st.subtitle || `${partnerName} 주인님 ${st.id}단계 조교 지령`,
          partner_mission: m.body || '',
          steps: [
            { id: 1, step_order: 1, instruction: `${partnerName} 주인님 ${st.id}단계 지령 확인 후 자세를 잡으세요.`, requires_photo_auth: false },
            { id: 2, step_order: 2, instruction: m.body || '지령 수행 후 인증을 제출하세요.', requires_photo_auth: Boolean(m.requiresPhoto) }
          ],
          penalty: { title: `${st.id}단계 페널티`, description: '지연·미흡 시 즉시 추가 복종 및 페널티 적용.' }
        });
      });
    });
    return list;
  }, [smStages, partnerName]);

  // 4) 돌발 호출 미션 (집 / 직장 / 외출)
  const surpriseMissionsList = useMemo(() => {
    if (!unlocked || !Array.isArray(vaultPack?.surpriseMissions)) return [];
    const resolved = sanitizePartnerCopy(resolvePackTokens(vaultPack.surpriseMissions, pscTokens), myName, partnerName);
    return resolved.map((m, idx) => ({
      id: 9000 + idx,
      _key: `sur_${m.id || idx}`,
      _cat: 'surprise',
      title: m.title,
      space: m.title?.includes('직장') ? '직장 (긴급)' : m.title?.includes('외출') ? '외출 중' : '지금 있는 곳',
      points: Number(m.points) || 45,
      time_limit_sec: Number(m.timeLimit) || 90,
      requiresPhoto: Boolean(m.requiresPhoto),
      leader_guide: `${partnerName} 주인님 긴급 돌발 호출`,
      partner_mission: m.body || '',
      steps: [
        { id: 1, step_order: 1, instruction: `⚡ 긴급 돌발 호출! 즉시 하던 일을 멈추고 준비하세요.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: m.body || '즉시 수행 후 인증하세요.', requires_photo_auth: Boolean(m.requiresPhoto) }
      ],
      penalty: { title: '돌발 지연 페널티', description: '지연·거절 시 즉시 가혹 페널티 및 소원권 추가.' }
    }));
  }, [unlocked, vaultPack, pscTokens, myName, partnerName]);

  // 5) 연속 코스 프리셋 & 포상/노예계약서
  const coursePresets = useMemo(() => {
    if (!unlocked || !Array.isArray(vaultPack?.coursePresets)) return [];
    return sanitizePartnerCopy(resolvePackTokens(vaultPack.coursePresets, pscTokens), myName, partnerName);
  }, [unlocked, vaultPack, pscTokens, myName, partnerName]);

  const rewardsList = useMemo(() => {
    if (!unlocked || !Array.isArray(vaultPack?.rewards)) return [];
    return sanitizePartnerCopy(resolvePackTokens(vaultPack.rewards, pscTokens), myName, partnerName);
  }, [unlocked, vaultPack, pscTokens, myName, partnerName]);

  const slaveContract = useMemo(() => {
    if (!unlocked || !vaultPack?.slaveContract) return null;
    return sanitizePartnerCopy(resolvePackTokens(vaultPack.slaveContract, pscTokens), myName, partnerName);
  }, [unlocked, vaultPack, pscTokens, myName, partnerName]);

  // 6) 모하나 전용 즉석 명령 목록 (partnerInstantCommands + 모하나용 quickChips 통합)
  const instantCmds = useMemo(() => {
    const out = [];
    if (unlocked && Array.isArray(vaultPack?.partnerInstantCommands)) {
      sanitizePartnerCopy(resolvePackTokens(vaultPack.partnerInstantCommands, pscTokens), myName, partnerName)
        .forEach((c) => { if (c && !out.includes(c)) out.push(c); });
    }
    if (unlocked && Array.isArray(vaultPack?.directChannel?.quickChips)) {
      sanitizePartnerCopy(resolvePackTokens(vaultPack.directChannel.quickChips, pscTokens), myName, partnerName)
        .filter((c) => /자지|모하나|무릎|M자|개자지|허벅지/.test(c))
        .forEach((c) => { if (c && !out.includes(c)) out.push(c); });
    }
    return out;
  }, [unlocked, vaultPack, pscTokens, myName, partnerName]);

  const effectiveInstantCmds = useMemo(() => {
    if (Array.isArray(loungeConfig?.customInstantCmds)) {
      return loungeConfig.customInstantCmds;
    }
    return instantCmds;
  }, [loungeConfig?.customInstantCmds, instantCmds]);

  const effectiveLetterTemplates = useMemo(() => {
    if (Array.isArray(loungeConfig?.letterTemplates) && loungeConfig.letterTemplates.length > 0) {
      return loungeConfig.letterTemplates;
    }
    return buildDefaultLoungeConfig(myName, partnerName).letterTemplates;
  }, [loungeConfig?.letterTemplates, myName, partnerName]);

  const effectiveQuickSignals = useMemo(() => {
    if (Array.isArray(loungeConfig?.quickSignals) && loungeConfig.quickSignals.length > 0) {
      return loungeConfig.quickSignals;
    }
    return buildDefaultLoungeConfig(myName, partnerName).quickSignals;
  }, [loungeConfig?.quickSignals, myName, partnerName]);

  const partnerEventPresets = useMemo(() => {
    if (unlocked && vaultPack?.partnerEventPresets && typeof vaultPack.partnerEventPresets === 'object') {
      return sanitizePartnerCopy(resolvePackTokens(vaultPack.partnerEventPresets, pscTokens), myName, partnerName);
    }
    return buildFallbackEventPresets(myName);
  }, [unlocked, vaultPack, pscTokens, myName, partnerName]);

  // UI 인터랙션 상태
  const [missionCat, setMissionCat] = useState('reverse'); // 'reverse' | 'stage' | 'surprise' | 'course' | 'special' | 'custom'
  const [missionSearch, setMissionSearch] = useState('');
  const [selectedMissionKey, setSelectedMissionKey] = useState('');
  const [previewStageNum, setPreviewStageNum] = useState(1);
  const [activeCourseTrack, setActiveCourseTrack] = useState(null); // { courseId, stepIdx }

  const [customPose, setCustomPose] = useState('');
  const [customCmd, setCustomCmd] = useState('');
  const [customInstantText, setCustomInstantText] = useState('');

  // 자유 직접 지령 상태
  const [freeTitle, setFreeTitle] = useState('');
  const [freeSpace, setFreeSpace] = useState('침실');
  const [freeBody, setFreeBody] = useState('');
  const [freeTimeSec, setFreeTimeSec] = useState(180);
  const [freePhotoReq, setFreePhotoReq] = useState(true);

  const [liveRevMission, setLiveRevMission] = useState(null);
  const [liveRevPhoto, setLiveRevPhoto] = useState('');
  const [photoRevealed, setPhotoRevealed] = useState(false);
  const [inspectPhoto, setInspectPhoto] = useState(false);

  const [eventTheme, setEventTheme] = useState('dominant');
  const [eventDialogs, setEventDialogs] = useState(() => buildFallbackEventPresets(myName).dominant.dialogs);
  const [isReverseEventOpen, setIsReverseEventOpen] = useState(false);

  const [letterTitle, setLetterTitle] = useState('');
  const [letterBody, setLetterBody] = useState('');
  const [toast, setToast] = useState('');
  const [savedSmProgress, setSavedSmProgress] = useState({ stage: 1, completedMissions: [], pausedAt: 0 });

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4200);
  };

  // 현재 카테고리 표시 미션 목록
  const visibleMissionList = useMemo(() => {
    const base =
      missionCat === 'stage'
        ? stageMissionsFlat
        : missionCat === 'surprise'
        ? surpriseMissionsList
        : reverseMissions;
    const q = missionSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((m) =>
      `${m.title || ''} ${m.space || ''} ${m.partner_mission || ''}`.toLowerCase().includes(q)
    );
  }, [missionCat, stageMissionsFlat, surpriseMissionsList, reverseMissions, missionSearch]);

  const activeMission = useMemo(() => {
    if (!visibleMissionList.length) return null;
    return visibleMissionList.find((m) => m._key === selectedMissionKey) || visibleMissionList[0];
  }, [visibleMissionList, selectedMissionKey]);

  const totalDeckCount = reverseMissions.length + stageMissionsFlat.length + surpriseMissionsList.length;

  // 1) PIN 해시만 먼저 로드 (미해제 상태에서 민감 데이터 복호화 0%)
  useEffect(() => {
    if (!open || !supabase) return;
    supabase
      .from('private_sync_store')
      .select('payload')
      .eq('key', CLOUD_PARTNER_PIN_KEY)
      .maybeSingle()
      .then(({ data }) => {
        if (!data?.payload) return;
        try {
          const parsed = JSON.parse(decVault(data.payload));
          if (parsed?.salt && parsed?.hash) setPinRecord({ salt: parsed.salt, hash: parsed.hash });
        } catch (_) {}
      })
      .catch(() => {});
  }, [open]);

  // 2) PIN 해제(open && unlocked) 이후에만 암호화 클라우드 마스터 팩 · 진행도 · 문구 메모리 복호화
  useEffect(() => {
    if (!open || !unlocked || !supabase) {
      setVaultPack(null);
      return undefined;
    }
    let alive = true;
    fetchVaultMasterPack().then((pk) => {
      if (!alive || !pk) return;
      setVaultPack(pk);
      const firstDialogs = pk?.partnerEventPresets?.dominant?.dialogs;
      if (Array.isArray(firstDialogs) && firstDialogs.length > 0) {
        setEventDialogs((prev) => {
          const fb = buildFallbackEventPresets(myName).dominant.dialogs;
          const isFallback = Array.isArray(prev) && prev.length === fb.length && prev[0] === fb[0];
          return isFallback
            ? sanitizePartnerCopy(resolvePackTokens(firstDialogs, pscTokens), myName, partnerName)
            : prev;
        });
      }
    });
    const unsub = subscribeVaultPackUpdates((pk) => {
      if (alive) setVaultPack(pk || null);
    });

    supabase
      .from('private_sync_store')
      .select('payload')
      .eq('key', CLOUD_SM_PROGRESS_KEY)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive || !data?.payload) return;
        try {
          const parsed = JSON.parse(decVault(data.payload));
          if (parsed && typeof parsed === 'object') {
            const stg = Math.max(1, Number(parsed.stage) || 1);
            setSavedSmProgress({
              stage: stg,
              completedMissions: Array.isArray(parsed.completedMissions)
                ? parsed.completedMissions
                : Array.isArray(parsed.completed)
                ? parsed.completed
                : [],
              pausedAt: Number(parsed.pausedAt) || 0
            });
            setPreviewStageNum(stg);
          }
        } catch (_) {}
      })
      .catch(() => {});

    supabase
      .from('private_sync_store')
      .select('payload')
      .eq('key', CLOUD_PARTNER_DIALOGS_KEY)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive || !data?.payload) return;
        try {
          const parsed = JSON.parse(decVault(data.payload));
          if (Array.isArray(parsed) && parsed.length > 0) {
            setEventDialogs(sanitizePartnerCopy(parsed, myName, partnerName));
          }
        } catch (_) {}
      })
      .catch(() => {});

    if (sk?.positionPresets) {
      fetchEncryptedPreset(sk.positionPresets, null)
        .then((presets) => {
          if (!alive) return;
          const secKey = lk?.secondary || 'secondary';
          const list = Array.isArray(presets?.templates)
            ? presets.templates.filter((t) => t && t.leader_type === secKey)
            : [];
          if (list.length > 0) setDbReverseMissions(sanitizePartnerCopy(list, myName, partnerName));
        })
        .catch(() => {});
    }

    return () => {
      alive = false;
      unsub();
    };
  }, [open, unlocked, sk?.positionPresets, lk?.secondary, myName, partnerName, pscTokens]);

  const applyLoungeConfigPayload = useCallback((parsed, notifyPartner = false) => {
    if (!parsed || typeof parsed !== 'object') return;
    const def = buildDefaultLoungeConfig(myName, partnerName);
    const merged = {
      ...def,
      ...parsed,
      showTabs: { ...def.showTabs, ...(parsed.showTabs || {}) }
    };
    setLoungeConfig((prev) => {
      if ((Number(parsed.updatedAt) || 0) > 0 && (Number(parsed.updatedAt) || 0) === (Number(prev?.updatedAt) || 0)) {
        return prev;
      }
      if (parsed.draftLetter && typeof parsed.draftLetter === 'object') {
        if (typeof parsed.draftLetter.title === 'string') setLetterTitle(parsed.draftLetter.title);
        if (typeof parsed.draftLetter.body === 'string') setLetterBody(parsed.draftLetter.body);
      }
      if (Array.isArray(parsed.eventDialogs) && parsed.eventDialogs.length > 0) {
        setEventDialogs(sanitizePartnerCopy(parsed.eventDialogs, myName, partnerName));
      }
      if (notifyPartner && !isOwnerPreview) {
        flash('🌸 라운지 구성·편지가 최신 상태로 실시간 동기화되었어요!');
      }
      return merged;
    });
    if (Number(parsed.updatedAt) > 0) setLastSyncedAt(Number(parsed.updatedAt));
  }, [myName, partnerName, isOwnerPreview]);

  const fetchLiveLoungeConfig = useCallback(async (notifyPartner = false) => {
    if (!supabase) return;
    try {
      const [{ data: cfgRow }, { data: dlgRow }] = await Promise.all([
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_PARTNER_LOUNGE_CONFIG_KEY).maybeSingle(),
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_PARTNER_DIALOGS_KEY).maybeSingle()
      ]);
      if (cfgRow?.payload) {
        try {
          const parsed = JSON.parse(decVault(cfgRow.payload));
          applyLoungeConfigPayload(parsed, notifyPartner);
        } catch (_) {}
      }
      if (dlgRow?.payload) {
        try {
          const parsedDlg = JSON.parse(decVault(dlgRow.payload));
          if (Array.isArray(parsedDlg) && parsedDlg.length > 0) {
            setEventDialogs(sanitizePartnerCopy(parsedDlg, myName, partnerName));
          }
        } catch (_) {}
      }
    } catch (_) {}
  }, [applyLoungeConfigPayload, myName, partnerName]);

  const persistLoungeConfigRealtime = useCallback(async (nextConfigOverride = null, toastMsg = '') => {
    if (!supabase) return;
    setSyncingConfig(true);
    try {
      const now = Date.now();
      const baseCfg = nextConfigOverride || loungeConfig;
      const payloadObj = {
        ...baseCfg,
        draftLetter: { title: letterTitle, body: letterBody },
        eventDialogs: eventDialogs,
        updatedAt: now
      };
      setLoungeConfig(payloadObj);
      setLastSyncedAt(now);
      const encCfg = encVault(JSON.stringify(payloadObj));
      const encDlgs = encVault(JSON.stringify(eventDialogs));
      await supabase.from('private_sync_store').upsert([
        { key: CLOUD_PARTNER_LOUNGE_CONFIG_KEY, payload: encCfg },
        { key: CLOUD_PARTNER_DIALOGS_KEY, payload: encDlgs }
      ], { onConflict: 'key' });
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_partner_lounge_sync',
          payload: encBroadcast(payloadObj)
        }).catch(() => {});
      }
      flash(toastMsg || `☁️ ${partnerName} 폰 화면에 제어센터 구성·편지가 실시간 암호화 동기화되었습니다!`);
    } catch (e) {
      alert('실시간 동기화 오류: ' + (e?.message || String(e)));
    } finally {
      setSyncingConfig(false);
    }
  }, [loungeConfig, letterTitle, letterBody, eventDialogs, liveBusChannelRef, partnerName]);


  // ★ v5 완전 초기화면 리셋 (SM 진행 1단계/0건 + 활성 미션/이벤트/편지초안/라운지 커스텀 편집 전부 최초 초기 상태로 리셋 & 양쪽 실시간 동기화!)
  const handleFullResetToInitialScreen = useCallback(async () => {
    if (!window.confirm(
      `모하나 전용 라운지를 완전 초기화면으로 리셋할까요?\n\n• SM 플레이 진행 기록 초기화 (1단계 · 완료 0건)\n• 진행 중 역전 미션 · 5단계 이벤트 OFF\n• 편지 초안 · 라운지 편집 구성 최초 기본값 복원\n• 모하나 폰 화면에도 실시간 동기화 반영`
    )) return;
    setSyncingConfig(true);
    try {
      const now = Date.now();
      const nowIso = new Date(now).toISOString();
      const freshConfig = { ...buildDefaultLoungeConfig(myName, partnerName), updatedAt: now };
      const defaultPackDlgs = vaultPack?.partnerEventPresets?.dominant?.dialogs;
      const freshDialogs = Array.isArray(defaultPackDlgs) && defaultPackDlgs.length > 0
        ? sanitizePartnerCopy(resolvePackTokens(defaultPackDlgs, pscTokens), myName, partnerName)
        : buildFallbackEventPresets(myName).dominant.dialogs;

      const freshProg = { stage: 1, completed: [], completedMissions: [], pausedAt: 0, updatedAt: 0 };
      const offMission = { is_active: false, step_status: 'idle', fromPartnerConsole: true, sender: partnerName, targetUser: myName, revokedAt: now, updated_at: nowIso };
      const offEvent = { is_open: false, updated_at: nowIso, triggeredAt: now, sender: partnerName, targetUser: myName, dialogs: freshDialogs, fromPartnerConsole: true };

      // 1) 로컬 상태 전부 최초 초기값 복원
      try { localStorage.removeItem('gtc_sm_progress_v1'); } catch (_) {}
      setSavedSmProgress({ stage: 1, completedMissions: [], pausedAt: 0 });
      setPreviewStageNum(1);
      setLiveRevMission(null);
      setLiveRevPhoto('');
      setPhotoRevealed(false);
      setIsReverseEventOpen(false);
      setEventTheme('dominant');
      setEventDialogs(freshDialogs);
      setLetterTitle('');
      setLetterBody('');
      setCustomPose('');
      setCustomCmd('');
      setCustomInstantText('');
      setFreeTitle('');
      setFreeBody('');
      setMissionCat('reverse');
      setMissionSearch('');
      setSelectedMissionKey('');
      setActiveCourseTrack(null);
      setOwnerEditMode(false);
      setOwnerTestPinScreen(false);
      setActiveTab('lounge');
      setLoungeConfig(freshConfig);
      setLastSyncedAt(now);

      // 2) 클라우드 암호화 상태 일괄 초기화
      if (supabase) {
        try {
          await supabase.from('private_sync_store').upsert([
            { key: CLOUD_SM_PROGRESS_KEY, payload: encVault(JSON.stringify(freshProg)) },
            { key: CLOUD_REVERSE_MISSION_KEY, payload: encVault(JSON.stringify(offMission)) },
            { key: CLOUD_REVERSE_MISSION_PHOTO_KEY, payload: '' },
            { key: CLOUD_PARTNER_EVENT_LIVE_KEY, payload: encVault(JSON.stringify(offEvent)) },
            { key: CLOUD_PARTNER_DIALOGS_KEY, payload: encVault(JSON.stringify(freshDialogs)) },
            { key: CLOUD_PARTNER_LOUNGE_CONFIG_KEY, payload: encVault(JSON.stringify({ ...freshConfig, draftLetter: { title: '', body: '' }, eventDialogs: freshDialogs })) }
          ], { onConflict: 'key' });
        } catch (_) {}
      }

      // 3) SM 세션 완전 비활성화 + 브로드캐스트 실시간 동기화
      await onUpdateSmSession?.({
        isActive: false,
        phase: 'idle',
        stage: 1,
        completedMissions: [],
        activeCommand: null,
        subEvidence: {},
        domUser: partnerName,
        subUser: myName,
        targetUser: partnerName,
        pausedAt: 0,
        startedAt: 0,
        revokedAt: now,
        updatedAt: now
      });

      if (liveBusChannelRef?.current) {
        try {
          await Promise.all([
            liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_mission_live', payload: encBroadcast(offMission) }),
            liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_event_live', payload: encBroadcast(offEvent) }),
            liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_partner_lounge_sync', payload: encBroadcast({ ...freshConfig, draftLetter: { title: '', body: '' }, eventDialogs: freshDialogs }) })
          ]);
        } catch (_) {}
      }

      flash('✨ 완전 초기화면으로 리셋 완료! 모하나 폰에도 최초 초기 화면이 실시간 반영되었어요.');
    } catch (e) {
      alert('초기화 처리 오류: ' + (e?.message || String(e)));
    } finally {
      setSyncingConfig(false);
    }
  }, [myName, partnerName, vaultPack, pscTokens, onUpdateSmSession, liveBusChannelRef]);

  const fetchLiveReverseMission = useCallback(async () => {
    if (!supabase) return;
    try {
      const [{ data: mRow }, { data: pRow }, { data: evRow }] = await Promise.all([
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_REVERSE_MISSION_KEY).maybeSingle(),
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_REVERSE_MISSION_PHOTO_KEY).maybeSingle(),
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_PARTNER_EVENT_LIVE_KEY).maybeSingle()
      ]);
      if (mRow?.payload) {
        const parsed = JSON.parse(decVault(mRow.payload));
        setLiveRevMission(parsed?.is_active ? parsed : null);
        if (parsed?.is_active && parsed?.step_status === 'pending_approval') {
          const inlineImg = safeUnwrapImg(parsed.auth_photo_url || '');
          const storeImg = pRow?.payload ? safeUnwrapImg(pRow.payload) : '';
          const nextImg = storeImg || inlineImg || '';
          setLiveRevPhoto((prev) => {
            if (prev !== nextImg) setPhotoRevealed(false);
            return nextImg;
          });
        } else {
          setLiveRevPhoto('');
          setPhotoRevealed(false);
        }
      } else {
        setLiveRevMission(null);
        setLiveRevPhoto('');
        setPhotoRevealed(false);
      }
      if (evRow?.payload) {
        try {
          const evObj = JSON.parse(decVault(evRow.payload));
          setIsReverseEventOpen(Boolean(evObj?.is_open));
        } catch (_) {}
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!open || !unlocked || !supabase) return undefined;
    fetchLiveReverseMission();
    fetchLiveLoungeConfig(false);
    const ch = supabase
      .channel(`gtc_partner_rev_mission_rt_v4_${isOwnerPreview ? 'own' : 'prt'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_REVERSE_MISSION_KEY}` }, () => {
        fetchLiveReverseMission();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_REVERSE_MISSION_PHOTO_KEY}` }, () => {
        fetchLiveReverseMission();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_PARTNER_EVENT_LIVE_KEY}` }, () => {
        fetchLiveReverseMission();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_PARTNER_LOUNGE_CONFIG_KEY}` }, () => {
        fetchLiveLoungeConfig(true);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_PARTNER_DIALOGS_KEY}` }, () => {
        fetchLiveLoungeConfig(true);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_SM_PROGRESS_KEY}` }, async () => {
        try {
          const { data } = await supabase.from('private_sync_store').select('payload').eq('key', CLOUD_SM_PROGRESS_KEY).maybeSingle();
          if (data?.payload) {
            const parsed = JSON.parse(decVault(data.payload));
            if (parsed && typeof parsed === 'object') {
              const stg = Math.max(1, Number(parsed.stage) || 1);
              setSavedSmProgress({
                stage: stg,
                completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : Array.isArray(parsed.completed) ? parsed.completed : [],
                pausedAt: Number(parsed.pausedAt) || 0
              });
              setPreviewStageNum(stg);
            }
          }
        } catch (_) {}
      })
      .subscribe();
    const iv = setInterval(() => {
      if (!document.hidden) {
        fetchLiveReverseMission();
        if (!ownerEditMode) fetchLiveLoungeConfig(false);
      }
    }, 6000);
    return () => {
      clearInterval(iv);
      supabase.removeChannel(ch);
    };
  }, [open, unlocked, isOwnerPreview, ownerEditMode, fetchLiveReverseMission, fetchLiveLoungeConfig]);

  useEffect(() => {
    if (!open) {
      setUnlocked(Boolean(isOwnerPreview));
      setInviteAccepted(false);
      setOwnerTestPinScreen(false);
      setPinInput('');
      setPinError('');
      setShowPinChange(false);
      setPhotoRevealed(false);
    } else if (isOwnerPreview) {
      setUnlocked(true);
    } else if (bypassPinByInvite && timedInvite) {
      if (timedInvite.status === 'accepted') {
        setInviteAccepted(true);
        setUnlocked(true);
      } else {
        setInviteAccepted(false);
        setUnlocked(false);
      }
    }
  }, [open, isOwnerPreview, bypassPinByInvite, timedInvite?.id, timedInvite?.status]);

  const handleVerifyPin = useCallback(async (e) => {
    if (e) e.preventDefault();
    if (pinChecking) return;
    const guard = readPinGuard();
    const now = Date.now();
    if (guard.lockedUntil > now) {
      const remSec = Math.ceil((guard.lockedUntil - now) / 1000);
      setPinError(`접근이 일시 제한되었습니다. (${remSec}초 후 재시도)`);
      return;
    }
    if (!pinInput.trim()) return;
    setPinChecking(true);
    setPinError('');
    try {
      const derived = await derivePartnerPinHash(pinInput.trim(), pinRecord.salt);
      if (constantTimeEqualHex(derived, pinRecord.hash)) {
        writePinGuard({ fails: 0, lockedUntil: 0 });
        setUnlocked(true);
        setPinInput('');
        if (navigator.vibrate) try { navigator.vibrate([40, 30, 70]); } catch (_) {}
      } else {
        const nextFails = (guard.fails || 0) + 1;
        const lockedUntil = nextFails >= 5 ? now + 5 * 60 * 1000 : 0;
        writePinGuard({ fails: nextFails, lockedUntil });
        setPinInput('');
        setPinError(
          lockedUntil
            ? '반복 오류로 5분간 접근이 제한되었습니다.'
            : `인증 코드가 올바르지 않습니다. (${nextFails}/5)`
        );
      }
    } catch (_) {
      setPinError('인증 처리 중 오류가 발생했습니다.');
    } finally {
      setPinChecking(false);
    }
  }, [pinChecking, pinInput, pinRecord]);

  const handleSaveNewPin = async () => {
    if (!/^\d{4,8}$/.test(newPin1.trim())) return alert('4~8자리 숫자로 입력해 주세요.');
    if (newPin1.trim() !== newPin2.trim()) return alert('새 비밀번호가 서로 일치하지 않습니다.');
    try {
      const newSaltBytes = new Uint8Array(32);
      window.crypto.getRandomValues(newSaltBytes);
      const newSaltHex = bytesToHex(newSaltBytes);
      const newHashHex = await derivePartnerPinHash(newPin1.trim(), newSaltHex);
      const nextRec = { salt: newSaltHex, hash: newHashHex, updatedAt: Date.now() };
      setPinRecord({ salt: newSaltHex, hash: newHashHex });
      if (supabase) {
        await supabase.from('private_sync_store').upsert([{
          key: CLOUD_PARTNER_PIN_KEY,
          payload: encVault(JSON.stringify(nextRec))
        }], { onConflict: 'key' });
      }
      setNewPin1('');
      setNewPin2('');
      setShowPinChange(false);
      flash('🔐 새 비밀번호가 단방향 PBKDF2-SHA256으로 안전하게 변경되었습니다.');
    } catch (err) {
      alert('비밀번호 변경 오류: ' + (err?.message || String(err)));
    }
  };

  // =========================================================================
  // 1) SM 플레이 시작 (이어서 / 1단계 / 선택 단계) · 커맨드 창 열기 · 저장 종료
  // =========================================================================
  const handleStartSmByPartner = async (forceRestartFromStage1 = false, explicitStage = null) => {
    const startNow = Date.now();
    let resumeStage = explicitStage
      ? Math.max(1, Math.min(12, Number(explicitStage)))
      : forceRestartFromStage1
      ? 1
      : (smSession?.isActive && smSession?.stage ? smSession.stage : (savedSmProgress?.stage || 1));
    let resumeCompleted = forceRestartFromStage1
      ? []
      : (smSession?.isActive && Array.isArray(smSession?.completedMissions)
        ? smSession.completedMissions
        : (Array.isArray(savedSmProgress?.completedMissions) ? savedSmProgress.completedMissions : []));

    if (!forceRestartFromStage1 && !explicitStage && !smSession?.isActive && supabase) {
      try {
        const { data } = await supabase
          .from('private_sync_store')
          .select('payload')
          .eq('key', CLOUD_SM_PROGRESS_KEY)
          .maybeSingle();
        if (data?.payload) {
          const parsed = JSON.parse(decVault(data.payload));
          if (parsed && typeof parsed === 'object') {
            resumeStage = Math.max(1, Number(parsed.stage) || resumeStage);
            resumeCompleted = Array.isArray(parsed.completedMissions)
              ? parsed.completedMissions
              : Array.isArray(parsed.completed)
              ? parsed.completed
              : resumeCompleted;
          }
        }
      } catch (_) {}
    }

    if (forceRestartFromStage1 && supabase) {
      const resetProg = { stage: 1, completed: [], completedMissions: [], pausedAt: 0, updatedAt: startNow };
      setSavedSmProgress({ stage: 1, completedMissions: [], pausedAt: 0 });
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_SM_PROGRESS_KEY,
        payload: encVault(JSON.stringify(resetProg))
      }], { onConflict: 'key' }).then(() => {}, () => {});
    }

    await onUpdateSmSession?.({
      isActive: true,
      phase: 'active',
      domDecision: 'continue',
      stage: resumeStage,
      completedMissions: resumeCompleted,
      activeCommand: smSession?.isActive ? (smSession.activeCommand || null) : null,
      subEvidence: smSession?.isActive ? (smSession.subEvidence || {}) : {},
      domUser: partnerName,
      subUser: myName,
      targetUser: partnerName,
      initiatedBy: partnerName,
      startedAt: smSession?.isActive && smSession?.startedAt ? smSession.startedAt : startNow,
      updatedAt: startNow
    });
    if (navigator.vibrate) try { navigator.vibrate([60, 45, 130]); } catch (_) {}
    onClose?.();
    setTimeout(() => {
      window.dispatchEvent(new Event('gtc_sm_open_dom_window'));
    }, 80);
  };

  const handleOpenActiveSmWindow = () => {
    onClose?.();
    setTimeout(() => {
      window.dispatchEvent(new Event('gtc_sm_open_dom_window'));
    }, 60);
  };

  const handleStopSmByPartner = async () => {
    const curStage = Math.max(1, Number(smSession?.stage) || savedSmProgress?.stage || 1);
    const curCompleted = Array.isArray(smSession?.completedMissions)
      ? smSession.completedMissions
      : (savedSmProgress?.completedMissions || []);
    if (!window.confirm(
      `현재 진행(${curStage}단계 · 완료 ${curCompleted.length}건)을 저장하고 SM 플레이를 종료할까요?\n\n양쪽 화면이 깔끔하게 닫히며, 다음에 다시 시작하면 멈춘 곳부터 이어집니다.`
    )) return;
    const stopNow = Date.now();
    const progObj = { stage: curStage, completed: curCompleted, completedMissions: curCompleted, pausedAt: stopNow, updatedAt: stopNow };
    setSavedSmProgress({ stage: curStage, completedMissions: curCompleted, pausedAt: stopNow });
    if (supabase) {
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_SM_PROGRESS_KEY,
        payload: encVault(JSON.stringify(progObj))
      }], { onConflict: 'key' }).then(() => {}, () => {});
    }
    await onUpdateSmSession?.({
      isActive: false,
      phase: 'idle',
      stage: curStage,
      completedMissions: curCompleted,
      activeCommand: null,
      subEvidence: {},
      domUser: partnerName,
      subUser: myName,
      targetUser: partnerName,
      pausedAt: stopNow,
      revokedAt: stopNow,
      updatedAt: stopNow
    });
    flash(`🌸 ${curStage}단계 진행 저장 후 SM 플레이를 깔끔하게 종료했어요.`);
  };

  // =========================================================================
  // 2) 모하나 → 정신동 전용 미션 발송 + 실시간 인증 검수(승인/반려/회수)
  // =========================================================================
  const handleReverseDispatchPreset = async (preset, overrideOpts = {}) => {
    if (!preset) return;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const numericId = Number(preset.id) || (700 + Math.floor(Math.random() * 200));
    const validUuid = `00000000-0000-4000-b000-${numericId.toString(16).padStart(12, '0')}`;
    const poseTxt = (overrideOpts.space ?? customPose).trim() || preset.space || preset.pose || '침실';
    const guideTxt = preset.leader_guide || `${partnerName} 주인님의 전용 지령입니다.`;
    const extraCmd = (overrideOpts.cmd ?? customCmd).trim();
    const baseMissionTxt = preset.partner_mission || preset.body || preset.command || `${partnerName} 주인님의 지시에 따라 즉시 수행하세요.`;
    const cmdTxt = extraCmd ? `${baseMissionTxt}\n\n[🌸 ${partnerName} 주인님 추가 지령] ${extraCmd}` : baseMissionTxt;
    const rawTitle = String(preset.title || '전용 지령');
    const fullTitle = rawTitle.startsWith('👑') || rawTitle.startsWith('🌸') ? rawTitle : `👑 [${partnerName} 지령] ${rawTitle}`;
    const reqPhoto = preset.requiresPhoto !== undefined ? Boolean(preset.requiresPhoto) : true;

    const steps = Array.isArray(preset.steps) && preset.steps.length > 0 && !extraCmd
      ? preset.steps
      : [
          { id: 1, step_order: 1, instruction: `${partnerName} 주인님 지령 [${poseTxt}]: 지금 바로 자세를 잡고 준비하세요.`, requires_photo_auth: false },
          { id: 2, step_order: 2, instruction: cmdTxt, requires_photo_auth: reqPhoto }
        ];

    const snap = {
      id: numericId,
      uuid: validUuid,
      is_active: true,
      current_mission_id: validUuid,
      step_status: 'reading',
      current_step_order: 1,
      auth_photo_url: null,
      auth_photo_store_key: null,
      last_quick_reply: '',
      expires_at: new Date(now + 3 * 60 * 60 * 1000).toISOString(),
      updated_at: nowIso,
      dispatchedAt: now,
      sender: partnerName,
      targetUser: myName,
      fromPartnerConsole: true,
      mission: {
        id: numericId,
        leader_type: lk?.secondary || 'secondary',
        title: fullTitle,
        space: poseTxt,
        leader_guide: guideTxt,
        partner_mission: cmdTxt,
        time_limit_sec: Number(preset.time_limit_sec || preset.timeLimit) || 180,
        points: Number(preset.points) || 55,
        steps,
        penalty: preset.penalty || { title: '지연 페널티', description: `${partnerName} 주인님 소원권 1장 즉시 추가.` }
      }
    };

    try {
      if (supabase) {
        await supabase.from('private_sync_store').upsert([
          { key: CLOUD_REVERSE_MISSION_KEY, payload: encVault(JSON.stringify(snap)) },
          { key: CLOUD_REVERSE_MISSION_PHOTO_KEY, payload: '' }
        ], { onConflict: 'key' });
      }
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_mission_live',
          payload: encBroadcast(snap)
        });
      }
      setLiveRevMission(snap);
      setLiveRevPhoto('');
      setPhotoRevealed(false);
      setCustomPose('');
      setCustomCmd('');
      if (navigator.vibrate) try { navigator.vibrate([45, 30, 75]); } catch (_) {}
      flash(`🌸 [${rawTitle}] 지령을 ${myName} 화면으로 즉시 발송했어요!`);
    } catch (e) {
      alert('미션 발송 오류: ' + (e?.message || String(e)));
    }
  };

  const handleDispatchFreeCustomMission = async () => {
    if (!freeBody.trim()) return alert(`${myName}에게 내릴 지령 내용을 입력해 주세요.`);
    await handleReverseDispatchPreset(
      {
        id: 9800 + (Date.now() % 190),
        title: freeTitle.trim() || `${partnerName} 주인님 즉흥 지령`,
        space: freeSpace.trim() || '침실',
        points: 70,
        time_limit_sec: Number(freeTimeSec) || 180,
        requiresPhoto: freePhotoReq,
        leader_guide: `${partnerName} 주인님 자유 지령`,
        partner_mission: freeBody.trim()
      },
      { space: freeSpace.trim() || '침실', cmd: '' }
    );
    setFreeTitle('');
    setFreeBody('');
  };

  const handleDispatchCourseStep = async (course, stepIdx) => {
    const m = course?.missions?.[stepIdx];
    if (!m) return;
    setActiveCourseTrack({ courseId: course.id, stepIdx });
    await handleReverseDispatchPreset({
      id: 9500 + stepIdx,
      title: `[${course.name} · ${stepIdx + 1}/${course.missions.length}] ${m.title}`,
      space: `${course.name} · STEP ${stepIdx + 1}`,
      points: Number(m.points) || 65,
      time_limit_sec: Number(m.timeLimit) || 180,
      requiresPhoto: true,
      leader_guide: course.description || `${partnerName} 주인님 연속 코스`,
      partner_mission: m.body
    });
  };

  const handleApproveReverseMission = async (approved) => {
    if (!liveRevMission || !supabase) return;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const totalSteps = liveRevMission.mission?.steps?.length || 2;
    const nextOrder = (liveRevMission.current_step_order || 1) + 1;
    const isLast = nextOrder > totalSteps;

    const nextSnap = {
      ...liveRevMission,
      step_status: approved ? (isLast ? 'completed' : 'acting') : 'failed',
      current_step_order: approved && !isLast ? nextOrder : (liveRevMission.current_step_order || 1),
      auth_photo_url: approved ? null : liveRevMission.auth_photo_url,
      auth_photo_store_key: approved ? null : liveRevMission.auth_photo_store_key,
      updated_at: nowIso,
      dispatchedAt: now
    };
    await supabase.from('private_sync_store').upsert([
      { key: CLOUD_REVERSE_MISSION_KEY, payload: encVault(JSON.stringify(nextSnap)) },
      ...(approved ? [{ key: CLOUD_REVERSE_MISSION_PHOTO_KEY, payload: '' }] : [])
    ], { onConflict: 'key' });
    if (liveBusChannelRef?.current) {
      await liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'vault_mission_live',
        payload: encBroadcast(nextSnap)
      }).catch(() => {});
    }
    setLiveRevMission(nextSnap);
    if (approved) {
      setLiveRevPhoto('');
      setPhotoRevealed(false);
    }
    flash(approved ? (isLast ? `🌸 ${myName}의 수행을 최종 승인했어요!` : `✓ Step 승인! 다음 단계로 넘어갔어요.`) : `✕ 반려(페널티) 처리했어요.`);
  };

  const handleRevokeReverseMission = async () => {
    if (!supabase) return;
    const now = Date.now();
    const offSnap = {
      is_active: false,
      step_status: 'idle',
      fromPartnerConsole: true,
      sender: partnerName,
      targetUser: myName,
      revokedAt: now,
      updated_at: new Date(now).toISOString()
    };
    await supabase.from('private_sync_store').upsert([
      { key: CLOUD_REVERSE_MISSION_KEY, payload: encVault(JSON.stringify(offSnap)) },
      { key: CLOUD_REVERSE_MISSION_PHOTO_KEY, payload: '' }
    ], { onConflict: 'key' });
    if (liveBusChannelRef?.current) {
      await liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'vault_mission_live',
        payload: encBroadcast(offSnap)
      }).catch(() => {});
    }
    setLiveRevMission(null);
    setLiveRevPhoto('');
    setPhotoRevealed(false);
    flash('⏹ 진행 중이던 미션을 깔끔하게 회수했어요.');
  };

  // 모하나 → 정신동 즉석 명령 발송
  const handleSendPartnerInstantCmd = async (cmdText) => {
    const clean = String(cmdText || '').trim();
    if (!clean) return;
    if (supabase && sk?.pulse) {
      await supabase.from('private_sync_store').upsert([{
        key: sk.pulse,
        payload: encVault(JSON.stringify({
          sender: partnerName,
          targetUser: myName,
          message: `👑 [${partnerName} 주인님 즉석 명령] ${clean}`,
          temp: 40.2,
          timestamp: Date.now()
        }))
      }], { onConflict: 'key' }).then(() => {}, () => {});
    }
    if (liveBusChannelRef?.current) {
      await liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'vault_deck_ack',
        payload: encBroadcast({ sender: partnerName, status: 'partner_cmd', label: `👑 즉석 명령: ${clean}`, ts: Date.now() })
      }).catch(() => {});
    }
    setCustomInstantText('');
    if (navigator.vibrate) try { navigator.vibrate([35, 25, 55]); } catch (_) {}
    flash(`⚡ ${myName} 화면 상단에 즉석 명령을 바로 보냈어요!`);
  };

  // =========================================================================
  // 3) 모하나 → 정신동 전용 5단계 이벤트 발송 / 문구 저장 / 회수
  // =========================================================================
  const handleSelectPartnerEventTheme = (themeKey) => {
    setEventTheme(themeKey);
    const preset = partnerEventPresets[themeKey];
    if (preset?.dialogs) setEventDialogs([...preset.dialogs]);
  };

  const handleSavePartnerDialogs = async () => {
    await persistLoungeConfigRealtime(loungeConfig, `☁️ 5단계 이벤트 문구가 ${partnerName} 폰과 실시간 동기화 저장되었어요!`);
  };

  const handleReverseSendEvent = async (turnOn = true) => {
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const cleanDialogs = eventDialogs.map((d) => String(d || '').trim()).filter(Boolean);
    const fallbackDlgs = partnerEventPresets.dominant?.dialogs || Object.values(partnerEventPresets)[0]?.dialogs || [];
    const finalDialogs = cleanDialogs.length > 0 ? cleanDialogs : fallbackDlgs;
    const evSnap = {
      is_open: Boolean(turnOn),
      updated_at: nowIso,
      triggeredAt: now,
      sender: partnerName,
      targetUser: myName,
      dialogs: finalDialogs,
      fromPartnerConsole: true
    };
    try {
      if (supabase) {
        await supabase.from('private_sync_store').upsert([
          { key: CLOUD_PARTNER_EVENT_LIVE_KEY, payload: encVault(JSON.stringify(evSnap)) },
          { key: CLOUD_PARTNER_DIALOGS_KEY, payload: encVault(JSON.stringify(finalDialogs)) }
        ], { onConflict: 'key' });
      }
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_event_live',
          payload: encBroadcast(evSnap)
        });
      }
      setIsReverseEventOpen(Boolean(turnOn));
      flash(turnOn ? `🌸 ${partnerName} 전용 5단계 이벤트를 ${myName} 화면에 발동했어요!` : `⏹ ${myName} 화면의 5단계 이벤트를 회수했어요.`);
    } catch (e) {
      alert('이벤트 발송 오류: ' + (e?.message || String(e)));
    }
  };

  // 4) 암호화 편지 역발송 (모하나 -> 정신동)
  const handleReverseSendLetter = async () => {
    if (!letterBody.trim()) return alert('편지 내용을 입력해 주세요.');
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const tStr = letterTitle.trim() || `${partnerName} 주인님의 시크릿 편지`;
    const bStr = letterBody.trim();
    try {
      let insertedId = null;
      if (supabase && tbl?.letters) {
        const { data: ins } = await supabase.from(tbl.letters).insert([{
          sender: partnerName,
          recipient: myName,
          title: encVault(tStr),
          content: encVault(bStr),
          is_read: false,
          created_at: nowIso
        }]).select('id').maybeSingle();
        insertedId = ins?.id || null;
      }
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_letter_live',
          payload: encBroadcast({
            id: insertedId,
            title: tStr,
            content: bStr,
            sender: partnerName,
            targetUser: myName,
            ts: now,
            fromPartnerConsole: true
          })
        });
      }
      setLetterTitle('');
      setLetterBody('');
      flash(`💌 암호화 비밀 편지를 ${myName}에게 보냈어요!`);
    } catch (e) {
      alert('편지 발송 오류: ' + (e?.message || String(e)));
    }
  };

  const handleReverseSignal = async (label) => {
    if (!liveBusChannelRef?.current) return;
    await liveBusChannelRef.current.send({
      type: 'broadcast',
      event: 'vault_deck_ack',
      payload: encBroadcast({ sender: partnerName, status: 'partner_seq', label, ts: Date.now() })
    }).catch(() => {});
    if (navigator.vibrate) try { navigator.vibrate([30, 20, 45]); } catch (_) {}
    flash(`🌸 [${label}] 시그널을 ${myName}에게 보냈어요!`);
  };

  if (!open) return null;

  // =========================================================================
  // STEP 0 (v6): 한시적 시크릿 편지 초대장 전체 화면 (무비번 입장 -> 승낙 시 제어센터 오픈 / 거절 시 밖으로!)
  // =========================================================================
  if (bypassPinByInvite && timedInvite && !inviteAccepted) {
    return (
      <div className="fixed inset-0 z-[100040] bg-gradient-to-br from-[#FFF4F8] via-[#FFE6F0] to-[#FBD2E4] text-[#3B1326] flex flex-col overflow-hidden select-none animate-fade-in">
        {/* 은은한 봄꽃 파스텔 핑크 글로우 */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-16 w-80 h-80 rounded-full bg-[#FF9EC5]/40 blur-3xl" />
          <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#FFD1E5]/55 blur-3xl" />
          <div className="absolute -bottom-24 left-1/4 w-80 h-80 rounded-full bg-[#FFA8CC]/35 blur-3xl" />
        </div>

        {/* 상단 바: 보낸 사람 + 남은 개방 시간 */}
        <div className="relative z-10 shrink-0 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-white/80 backdrop-blur-md border border-[#F5C2D7] text-[#C2255C] text-[11px] font-black shadow-2xs">
            💌 {timedInvite.bannerText || `${myName}이 보낸 편지`}
          </span>
          {timedInviteRemainText && (
            <span className="px-3 py-1 rounded-full bg-[#3B1326]/10 border border-[#F3B5CF] text-[#7A1C41] font-mono text-[10.5px] font-black">
              ⏳ {timedInviteRemainText}
            </span>
          )}
        </div>

        {/* 중앙 전체화면 편지지 */}
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
          <div className="w-full max-w-[540px] max-h-full rounded-[32px] bg-white/90 backdrop-blur-2xl border-2 border-[#F5C2D7] shadow-[0_24px_65px_rgba(214,51,108,0.22)] flex flex-col overflow-hidden">
            {/* 상단 편지 헤더 */}
            <div className="shrink-0 px-6 pt-7 pb-5 bg-gradient-to-br from-[#FF85B3]/18 via-[#FFF5F9] to-white border-b border-[#F7D6E4] text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#FF85B3] via-[#EC4899] to-[#D6336C] text-white flex items-center justify-center text-[26px] shadow-[0_8px_22px_rgba(236,72,153,0.38)]">
                💌
              </div>
              <div className="text-[10.5px] font-mono font-black tracking-[0.22em] text-[#D6336C] uppercase">
                FROM {myName} · SECRET INVITATION
              </div>
              <h2 className="text-[20px] sm:text-[23px] font-black text-[#3B1326] leading-snug tracking-tight break-keep">
                {timedInvite.title || `${partnerName}에게 보내는 편지`}
              </h2>
            </div>

            {/* 편지 본문 (긴 편지도 부드럽게 스크롤) */}
            <div className="flex-1 min-h-[160px] overflow-y-auto px-6 sm:px-8 py-6">
              <div className="text-[14.5px] sm:text-[15.5px] font-semibold text-[#4A1C32] leading-[1.95] whitespace-pre-wrap break-keep">
                {timedInvite.body}
              </div>
              <div className="mt-6 pt-4 border-t border-dashed border-[#F3C6D9] text-right text-[12px] font-black text-[#B8295A]">
                — {myName} 보냄
              </div>
            </div>

            {/* 하단 승낙 / 거절 2버튼 */}
            <div className="shrink-0 px-6 pb-6 pt-4 bg-[#FFF7FA]/90 border-t border-[#F7D6E4] space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    await onDeclineTimedInvite?.();
                  }}
                  className="py-3.5 px-4 rounded-2xl bg-white hover:bg-[#FFF0F6] border-2 border-[#EBC2D4] text-[#7A284B] font-black text-[14px] cursor-pointer active:scale-[0.98] transition-all"
                >
                  거절
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setInviteAccepted(true);
                    setUnlocked(true);
                    await onAcceptTimedInvite?.();
                  }}
                  className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FF85B3] via-[#EC4899] to-[#D6336C] hover:brightness-105 text-white font-black text-[14.5px] shadow-[0_10px_26px_rgba(236,72,153,0.40)] cursor-pointer active:scale-[0.98] transition-all"
                >
                  🌸 승낙
                </button>
              </div>
              <p className="text-center text-[10.5px] font-bold text-[#9C3D66]/85">
                승낙하면 {partnerName} 전용 시크릿제어센터가 열리고, 거절하면 바로 밖으로 나갑니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ★ 오너의 [관문 미리보기] 버튼 클릭 시 즉시 마지막 관문 표시
  if (ownerPreviewThreshold) {
    return (
      <div className="fixed inset-0 z-[100045] bg-gradient-to-br from-[#1C0B16] via-[#2B0F21] to-[#140711] text-white flex items-center justify-center p-4 sm:p-8 select-none animate-fade-in">
        <div className="w-full max-w-[490px] rounded-[32px] bg-[#240D1C]/95 border border-pink-400/35 shadow-[0_24px_70px_rgba(236,72,153,0.32)] overflow-hidden">
          <div className="px-6 pt-7 pb-5 text-center border-b border-pink-300/15 bg-gradient-to-b from-pink-500/15 to-transparent space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center text-[26px] shadow-lg">
              🚪
            </div>
            <div className="text-[10.5px] font-mono font-black tracking-[0.22em] text-pink-300 uppercase">
              FINAL THRESHOLD · PREVIEW ({rawUnlockedTier}단계)
            </div>
            <h2 className="text-[21px] font-black tracking-tight text-white break-keep">
              {secretJourneyCfg?.thresholdTitle || '마지막 문 앞에서'}
            </h2>
          </div>
          <div className="px-6 sm:px-8 py-6">
            <p className="text-[14px] sm:text-[15px] text-pink-100/95 leading-[1.9] whitespace-pre-wrap break-keep text-center font-medium">
              {secretJourneyCfg?.thresholdBody || `이 문 너머에는 그동안 숨겨왔던 ${myName}의 아주 솔직한 모습이 있어요.\n여기서는 모든 걸 ${partnerName}에게 맡기고 따르기로 했어요.\n\n혹시 지금 조금 망설여지거나 마음이 편하지 않다면,\n언제든 뒤로 가도 정말 괜찮아요.`}
            </p>
          </div>
          <div className="px-6 pb-6 pt-4 bg-black/25 border-t border-pink-300/15 space-y-2.5">
            <button
              type="button"
              onClick={() => onPassThresholdGate?.(rawUnlockedTier)}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FF85B3] via-[#EC4899] to-[#D6336C] text-white font-black text-[14.5px] shadow-lg cursor-pointer"
            >
              🌸 네, 문을 열어볼게요 (미리보기 통과)
            </button>
            <button
              type="button"
              onClick={() => onTurnBackAtThreshold?.()}
              className="w-full py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-pink-200 font-bold text-[13px] cursor-pointer"
            >
              지금은 다음에 열어볼래요 (뒤로가기 · 미리보기 닫기)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // STEP 1: 단방향 PBKDF2-SHA256 인증 게이트 (완벽 위장: 시스템 유지보수 패널)
  // =========================================================================
  if (!unlocked || (isOwnerPreview && ownerTestPinScreen)) {
    return (
      <div className="fixed inset-0 z-[100040] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
        <form
          onSubmit={handleVerifyPin}
          className="w-full max-w-[336px] rounded-2xl bg-[#1C1C1E]/95 border border-white/10 p-6 shadow-2xl space-y-4 text-center"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              <h3 className="text-[15px] font-bold text-slate-100">시스템 유지보수 패널</h3>
            </div>
            <p className="text-[11.5px] text-slate-400 leading-relaxed">
              앱 진단 및 캐시 관리용 영역입니다.<br />관리자 인증 코드를 입력해주세요.
            </p>
          </div>

          <input
            type="password"
            inputMode="numeric"
            autoFocus
            maxLength={8}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="인증 코드"
            className="w-full py-3 rounded-xl bg-black/35 border border-white/10 text-center text-[18px] tracking-[0.45em] font-mono font-semibold text-slate-100 placeholder:text-[12px] placeholder:tracking-normal placeholder:text-slate-500 outline-none focus:border-slate-400"
          />

          {pinError && (
            <div className="text-[11px] font-medium text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg py-2 px-3">
              {pinError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => (isOwnerPreview && ownerTestPinScreen ? setOwnerTestPinScreen(false) : onClose?.())}
              className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold text-[12.5px] cursor-pointer"
            >
              {isOwnerPreview && ownerTestPinScreen ? '라운지 복귀' : '닫기'}
            </button>
            <button
              type="submit"
              disabled={pinChecking || pinInput.length < 4}
              className="py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 border border-white/10 text-white font-semibold text-[12.5px] cursor-pointer disabled:opacity-40"
            >
              {pinChecking ? '확인 중...' : '확인'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // =========================================================================
  // STEP 1.5 (v7): 실제 시크릿제어센터 진입 직전 마지막 관문 경고 화면 (모든 진입 경로 공통!)
  //   - 통과 시 thresholdPassedTier 갱신 + 오너 알림
  //   - 뒤로가기 시 시크릿페이지 완전 종료 + 오너에게 부드러운 안내 알림 발송
  // =========================================================================
  if (needsFinalThresholdGate) {
    return (
      <div className="fixed inset-0 z-[100045] bg-gradient-to-br from-[#1C0B16] via-[#2B0F21] to-[#140711] text-white flex items-center justify-center p-4 sm:p-8 select-none animate-fade-in">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-24 left-1/4 w-80 h-80 rounded-full bg-pink-500/20 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-rose-500/15 blur-3xl" />
        </div>
        <div className="relative z-10 w-full max-w-[490px] rounded-[32px] bg-[#240D1C]/95 backdrop-blur-2xl border border-pink-400/35 shadow-[0_24px_75px_rgba(236,72,153,0.34)] overflow-hidden">
          <div className="px-6 pt-7 pb-5 text-center border-b border-pink-300/15 bg-gradient-to-b from-pink-500/15 to-transparent space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#FF85B3] via-[#EC4899] to-[#BE185D] flex items-center justify-center text-[26px] shadow-[0_8px_24px_rgba(236,72,153,0.45)]">
              🚪
            </div>
            <div className="text-[10.5px] font-mono font-black tracking-[0.22em] text-pink-300 uppercase">
              FINAL THRESHOLD · {effectiveTier}단계 공간
            </div>
            <h2 className="text-[21px] sm:text-[23px] font-black tracking-tight text-white break-keep">
              {secretJourneyCfg?.thresholdTitle || '마지막 문 앞에서'}
            </h2>
          </div>

          <div className="px-6 sm:px-8 py-6">
            <p className="text-[14px] sm:text-[15px] text-pink-100/95 leading-[1.95] whitespace-pre-wrap break-keep text-center font-medium">
              {secretJourneyCfg?.thresholdBody || `이 문 너머에는 그동안 숨겨왔던 ${myName}의 아주 솔직한 모습이 있어요.\n여기서는 모든 걸 ${partnerName}에게 맡기고 따르기로 했어요.\n\n혹시 지금 조금 망설여지거나 마음이 편하지 않다면,\n언제든 뒤로 가도 정말 괜찮아요.\n그래도 조심스럽게 문을 열어볼까요?`}
            </p>
          </div>

          <div className="px-6 pb-6 pt-4 bg-black/25 border-t border-pink-300/15 space-y-2.5">
            <button
              type="button"
              onClick={async () => {
                setLocalGatePassedTier(effectiveTier);
                await onPassThresholdGate?.(effectiveTier);
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FF85B3] via-[#EC4899] to-[#D6336C] hover:brightness-110 text-white font-black text-[14.5px] shadow-[0_10px_28px_rgba(236,72,153,0.42)] cursor-pointer active:scale-[0.98] transition-all"
            >
              🌸 네, 문을 열어볼게요
            </button>
            <button
              type="button"
              onClick={async () => {
                await onTurnBackAtThreshold?.();
              }}
              className="w-full py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-pink-200 font-bold text-[13px] cursor-pointer active:scale-[0.98] transition-all"
            >
              지금은 다음에 열어볼래요 (뒤로가기)
            </button>
            <p className="text-center text-[10.5px] text-pink-200/65 font-semibold">
              뒤로가기를 누르면 이 비밀 공간은 바로 닫히고 원래 화면으로 돌아가요.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: 🌸 MO·HA·NA PRIVATE LOUNGE (봄꽃 파스텔 핑크 모하나 주인님 전용 공간)
  // =========================================================================
  const curSmStage = Math.max(1, Number(smSession?.stage) || savedSmProgress?.stage || 1);
  const curSmCompletedCnt = smSession?.isActive
    ? (Array.isArray(smSession?.completedMissions) ? smSession.completedMissions.length : 0)
    : (savedSmProgress?.completedMissions?.length || 0);
  const hasSavedPoint = (savedSmProgress?.stage || 1) > 1 || (savedSmProgress?.completedMissions?.length || 0) > 0;
  const previewStageObj = smStages.find((s) => Number(s.id) === Number(previewStageNum)) || smStages[0] || null;

  // 라이브 미션 수신·검수 카드 (라운지 & 미션덱 공용)
  const renderLiveMissionBanner = () => {
    if (!liveRevMission?.is_active) return null;
    const isPending = liveRevMission.step_status === 'pending_approval';
    const isDone = liveRevMission.step_status === 'completed';
    const isFailed = liveRevMission.step_status === 'failed';
    return (
      <div className="rounded-3xl bg-white/90 backdrop-blur-xl border-2 border-[#F06595] shadow-[0_12px_32px_rgba(230,73,128,0.18)] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-black text-[#C2255C] tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-[#E64980] animate-ping" />
              {myName} LIVE · STEP {liveRevMission.current_step_order || 1}
            </div>
            <div className="text-[14.5px] font-black text-[#3B1326] mt-0.5 break-keep">
              {liveRevMission.mission?.title}
            </div>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-black shrink-0 ${
            isPending
              ? 'bg-gradient-to-r from-[#FF6B9D] to-[#E64980] text-white shadow-sm animate-bounce'
              : isDone
              ? 'bg-emerald-500 text-white'
              : isFailed
              ? 'bg-rose-100 text-rose-700 border border-rose-300'
              : 'bg-[#FFF0F6] text-[#C2255C] border border-[#F5C2D7]'
          }`}>
            {isPending ? '📸 인증샷 도착!' : isDone ? '✓ 완료됨' : isFailed ? '반려 · 페널티' : '수행 중'}
          </span>
        </div>

        {liveRevMission.last_quick_reply && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-[#FFF0F6] border border-[#F7C5DA] text-[12px] font-bold text-[#6E1F40]">
            💬 {myName} 보고: {liveRevMission.last_quick_reply}
          </div>
        )}

        {isPending && (
          <div className="space-y-2.5">
            {liveRevPhoto ? (
              <div className="relative rounded-2xl overflow-hidden border-2 border-[#F5B8D1] bg-[#FFF5F8]">
                <img
                  src={liveRevPhoto}
                  alt="인증샷"
                  onClick={() => (photoRevealed ? setInspectPhoto(true) : setPhotoRevealed(true))}
                  className={`w-full max-h-64 object-cover cursor-pointer transition-all duration-300 ${photoRevealed ? 'blur-0' : 'blur-2xl scale-105'}`}
                />
                {!photoRevealed && (
                  <button
                    type="button"
                    onClick={() => setPhotoRevealed(true)}
                    className="absolute inset-0 flex flex-col items-center justify-center bg-[#3B1326]/30 text-white font-black text-[13px] gap-1 cursor-pointer"
                  >
                    <span className="px-4 py-2 rounded-full bg-white/90 text-[#B8295A] shadow-md">
                      🌸 터치해서 인증샷 확인하기
                    </span>
                    <span className="text-[10.5px] text-white/90">주변 시선 보호 블러 적용 중</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="py-6 rounded-2xl bg-[#FFF5F8] border border-[#F5C6DA] text-center text-[11.5px] text-[#A84A73] font-bold animate-pulse">
                🔐 암호화 인증샷 복호화 중...
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleApproveReverseMission(true)}
                className="py-3 rounded-2xl bg-gradient-to-r from-[#20C997] to-[#12B886] hover:brightness-105 text-white font-black text-[12.5px] shadow-sm cursor-pointer active:scale-95"
              >
                ✓ 승인 (잘했어)
              </button>
              <button
                type="button"
                onClick={() => handleApproveReverseMission(false)}
                className="py-3 rounded-2xl bg-gradient-to-r from-[#F03E3E] to-[#D6336C] hover:brightness-105 text-white font-black text-[12.5px] shadow-sm cursor-pointer active:scale-95"
              >
                ✕ 반려 (페널티)
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          {photoRevealed && liveRevPhoto ? (
            <button type="button" onClick={() => setPhotoRevealed(false)} className="text-[11px] font-bold text-[#A84A73] hover:text-[#7A1C41] cursor-pointer">
              🙈 사진 다시 가리기
            </button>
          ) : <span />}
          <button
            type="button"
            onClick={handleRevokeReverseMission}
            className="px-3 py-1.5 rounded-xl bg-[#FFF0F6] hover:bg-[#FFE0ED] border border-[#F5C2D7] text-[11px] font-black text-[#A61E4D] cursor-pointer"
          >
            미션 회수 ⏹
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      style={{ colorScheme: 'light' }}
      className="fixed inset-0 z-[100040] bg-gradient-to-br from-[#FFF6F9] via-[#FFEAF2] to-[#FBD6E7] text-[#3B1326] flex flex-col overflow-hidden select-none"
    >
      {/* 은은한 봄꽃 파스텔 핑크 보케 글로우 레이어 */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-16 w-72 h-72 rounded-full bg-[#FFB3D1]/35 blur-3xl" />
        <div className="absolute top-1/3 -right-20 w-80 h-80 rounded-full bg-[#FFD6E7]/50 blur-3xl" />
        <div className="absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-[#FFA8CC]/30 blur-3xl" />
      </div>

      {/* ★ 정신동 관리자 전용 실시간 점검·편집·동기화 바 (모하나 폰에서는 0% 비노출!) */}
      {isOwnerPreview && (
        <div className="relative z-20 shrink-0 px-3 sm:px-4 py-1.5 bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#581C87] text-white border-b border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] shadow-md">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-full bg-pink-500/30 border border-pink-300/40 text-pink-200 font-mono text-[9.5px] font-black shrink-0">
              ADMIN LIVE SYNC
            </span>
            <span className="font-extrabold truncate">
              {partnerName} 전용 화면 점검 중 {lastSyncedAt > 0 ? `· 최근 동기화 ${new Date(lastSyncedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setOwnerEditMode((v) => !v)}
              className={`h-7 px-2.5 rounded-xl font-black text-[10.5px] border cursor-pointer transition-all ${
                ownerEditMode
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-xs'
                  : 'bg-white/12 hover:bg-white/20 text-white border-white/20'
              }`}
            >
              {ownerEditMode ? '✏️ 구성 편집 ON (수정 중)' : '✏️ 구성·편지 편집 켜기'}
            </button>
            <button
              type="button"
              onClick={() => setOwnerTestPinScreen(true)}
              className="h-7 px-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-[10.5px] cursor-pointer"
              title="모하나 폰에서 처음 뜨는 위장 PIN 잠금 화면 점검"
            >
              🔒 PIN 화면 점검
            </button>
            <button
              type="button"
              disabled={syncingConfig}
              onClick={() => persistLoungeConfigRealtime()}
              className="h-7 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-white font-black text-[10.5px] shadow-sm cursor-pointer disabled:opacity-50"
            >
              {syncingConfig ? '동기화 중...' : `☁️ ${partnerName} 폰 즉시 동기화`}
            </button>
            <button
              type="button"
              disabled={syncingConfig}
              onClick={handleFullResetToInitialScreen}
              title="SM 진행·미션·이벤트·편지·구성 편집을 모두 최초 초기 화면 상태로 완전 리셋"
              className="h-7 px-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 border border-rose-300/40 text-white font-black text-[10.5px] cursor-pointer disabled:opacity-50"
            >
              🔄 완전 초기화면 리셋
            </button>
            {typeof onBackToOwnerConsole === 'function' && (
              <button
                type="button"
                onClick={onBackToOwnerConsole}
                className="h-7 px-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 font-black text-[10.5px] cursor-pointer"
              >
                ← 내 제어센터 복귀
              </button>
            )}
          </div>
        </div>
      )}

      {/* 상단 모하나 시그니처 글래스 헤더 */}
      <header className="relative z-10 shrink-0 px-3.5 sm:px-5 py-3 pt-[max(12px,env(safe-area-inset-top))] bg-white/75 backdrop-blur-xl border-b border-[#F5C6DA] flex items-center justify-between gap-2 shadow-[0_4px_20px_rgba(225,75,135,0.08)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FF85B3] via-[#EC4899] to-[#D6336C] text-white flex items-center justify-center text-[17px] shadow-[0_4px_14px_rgba(236,72,153,0.35)] shrink-0">
            🌸
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-black tracking-tight text-[#3B1326] truncate">
                {loungeConfig.headerTitle || `${partnerName} 주인님 라운지`}
              </span>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-[#FFF0F6] border border-[#F5C2D7] text-[9.5px] font-black text-[#C2255C]">
                PRIVATE
              </span>
            </div>
            <div className="text-[10.5px] font-bold text-[#9C3D66] flex items-center gap-1.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E64980] animate-pulse shrink-0" />
              <span>{myName} · {partnerName} 전용 대기 중 · E2EE</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isPresenceActive && (
            <button
              type="button"
              onClick={() => setShowInnerPresenceModal(true)}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FFF0F6] to-[#FFE0ED] border border-[#F06595] text-[#C2255C] text-[10.5px] font-black inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title={`${myName}님이 지금 함께 접속 중이에요`}
            >
              <span className="w-2 h-2 rounded-full bg-[#EC4899] animate-ping" />
              <span className="hidden sm:inline">{myName} 접속 중 · 1</span>
              <span className="sm:hidden">접속·1</span>
            </button>
          )}
          {isOwnerPreview && (
            <select
              value={ownerTierPreview}
              onChange={(e) => setOwnerTierPreview(Number(e.target.value))}
              className="h-7 px-2 rounded-xl bg-indigo-50 border border-indigo-300 text-indigo-800 text-[10.5px] font-black outline-none cursor-pointer"
              title="모하나 화면을 단계별로 실시간 미리보기"
            >
              <option value={0}>👁️ 전체(4단계)</option>
              <option value={1}>👁️ 1단계 뷰</option>
              <option value={2}>👁️ 2단계 뷰</option>
              <option value={3}>👁️ 3단계 뷰</option>
              <option value={4}>👁️ 4단계 뷰</option>
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowPinChange((v) => !v)}
            className="px-2.5 py-1.5 rounded-xl bg-[#FFF0F6] hover:bg-[#FFE0ED] border border-[#F5C2D7] text-[#8A1C4A] text-[11px] font-black cursor-pointer"
          >
            🔑 PIN
          </button>
          <button
            type="button"
            onClick={() => { onClose?.(); onQuickHide?.(); }}
            className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#5C243C] to-[#3B1326] text-[#FFD8E8] text-[11px] font-black shadow-xs cursor-pointer"
          >
            🛡️ 위장
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/80 hover:bg-[#FFE0ED] border border-[#F5C2D7] text-[#7A1C41] font-black cursor-pointer"
          >
            ✕
          </button>
        </div>
      </header>

      {/* PIN 변경 바 */}
      {showPinChange && (
        <div className="relative z-10 shrink-0 px-4 py-3 bg-[#FFF0F6]/95 border-b border-[#F5B8D1] flex flex-wrap items-center gap-2 text-[11.5px]">
          <input
            type="password"
            inputMode="numeric"
            value={newPin1}
            onChange={(e) => setNewPin1(e.target.value)}
            placeholder="새 PIN (4~8자리)"
            className="px-3 py-1.5 rounded-xl bg-white border border-[#F3B5CF] text-[#3B1326] outline-none w-36 font-mono"
          />
          <input
            type="password"
            inputMode="numeric"
            value={newPin2}
            onChange={(e) => setNewPin2(e.target.value)}
            placeholder="새 PIN 확인"
            className="px-3 py-1.5 rounded-xl bg-white border border-[#F3B5CF] text-[#3B1326] outline-none w-36 font-mono"
          />
          <button
            type="button"
            onClick={handleSaveNewPin}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#D6336C] text-white font-black cursor-pointer"
          >
            암호화 저장
          </button>
        </div>
      )}

      {/* 토스트 알림 */}
      {toast && (
        <div className="relative z-10 shrink-0 px-4 py-2.5 bg-gradient-to-r from-[#EC4899] via-[#E11D6D] to-[#F43F5E] text-white text-[12px] font-black text-center shadow-md">
          {toast}
        </div>
      )}

      {/* 스타일리시 봄꽃 파스텔 핑크 탭 네비게이션 */}
      <nav className="relative z-10 shrink-0 px-3 py-2 bg-white/60 backdrop-blur-md border-b border-[#F5C6DA] flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
        {[
          { id: 'lounge', label: effectiveTier >= 4 ? `🌸 라운지 · SM${smSession?.isActive ? ' ●' : ''}` : effectiveTier >= 2 ? '🌸 비밀 라운지 · 소원' : '🌸 비밀 아지트', show: true },
          { id: 'missions', label: `👑 미션 덱 (${totalDeckCount})`, show: effectiveTier >= 3 && loungeConfig.showTabs?.missions !== false },
          { id: 'dispatch', label: effectiveTier >= 3 ? `💌 이벤트 · 편지${isReverseEventOpen ? ' ●' : ''}` : '💌 비밀 편지', show: loungeConfig.showTabs?.dispatch !== false },
          { id: 'album', label: '📸 사진첩', show: loungeConfig.showTabs?.album !== false },
          { id: 'chat', label: '💬 시크릿채팅', show: loungeConfig.showTabs?.chat !== false }
        ].filter((tb) => tb.show || (isOwnerPreview && ownerEditMode)).map((tb) => {
          const isAct = activeTab === tb.id;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => {
                if (tb.id === 'chat') {
                  onClose?.();
                  onOpenDirectChannel?.();
                } else {
                  setActiveTab(tb.id);
                }
              }}
              className={`px-3.5 py-2 rounded-2xl text-[12px] font-black border shrink-0 cursor-pointer transition-all ${
                isAct
                  ? 'bg-gradient-to-r from-[#EC4899] to-[#D6336C] border-transparent text-white shadow-[0_4px_14px_rgba(230,73,128,0.32)]'
                  : 'bg-white/80 border-[#F5C6DA] text-[#7A284B] hover:bg-[#FFF0F6]'
              }`}
            >
              {tb.label}
            </button>
          );
        })}
      </nav>

      {/* 메인 콘텐츠 스크롤 영역 */}
      <div className="relative z-10 flex-1 overflow-y-auto p-3.5 sm:p-6 max-w-4xl w-full mx-auto space-y-5 pb-20">

        {/* ================================================================= */}
        {/* [TAB 1] 🌸 모하나 프라이빗 라운지 · SM 시작 & 즉석 지령 */}
        {/* ================================================================= */}
        {activeTab === 'lounge' && (
          <div className="space-y-5">
            {/* ★ 관리자 구성 편집 패널 (편집 ON일 때만 노출 · 저장 시 모하나 폰 실시간 반영!) */}
            {isOwnerPreview && ownerEditMode && (
              <div className="rounded-3xl bg-white/95 border-2 border-indigo-400 shadow-lg p-4 space-y-3 text-[#1E1B4B]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-100">
                  <span className="text-[12.5px] font-black text-indigo-700">✏️ 라운지 헤더 · 웰컴 문구 · 탭 구성 실시간 편집</span>
                  <button
                    type="button"
                    disabled={syncingConfig}
                    onClick={() => persistLoungeConfigRealtime()}
                    className="px-3 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-black cursor-pointer"
                  >
                    ☁️ 변경사항 즉시 동기화
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]">
                  <label className="space-y-0.5">
                    <span className="text-[10px] font-bold text-indigo-700">상단 헤더 타이틀</span>
                    <input type="text" value={loungeConfig.headerTitle || ''} onChange={(e) => setLoungeConfig((p) => ({ ...p, headerTitle: e.target.value }))} className="w-full px-3 py-1.5 rounded-xl bg-indigo-50/60 border border-indigo-200 font-bold outline-none" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] font-bold text-indigo-700">히어로 배지 문구</span>
                    <input type="text" value={loungeConfig.heroBadge || ''} onChange={(e) => setLoungeConfig((p) => ({ ...p, heroBadge: e.target.value }))} className="w-full px-3 py-1.5 rounded-xl bg-indigo-50/60 border border-indigo-200 font-mono font-bold outline-none" />
                  </label>
                  <label className="space-y-0.5 sm:col-span-2">
                    <span className="text-[10px] font-bold text-indigo-700">웰컴 메인 문구</span>
                    <input type="text" value={loungeConfig.heroTitle || ''} onChange={(e) => setLoungeConfig((p) => ({ ...p, heroTitle: e.target.value }))} className="w-full px-3 py-1.5 rounded-xl bg-indigo-50/60 border border-indigo-200 font-black outline-none" />
                  </label>
                  <label className="space-y-0.5 sm:col-span-2">
                    <span className="text-[10px] font-bold text-indigo-700">웰컴 서브 설명</span>
                    <textarea rows={2} value={loungeConfig.heroDesc || ''} onChange={(e) => setLoungeConfig((p) => ({ ...p, heroDesc: e.target.value }))} className="w-full px-3 py-1.5 rounded-xl bg-indigo-50/60 border border-indigo-200 outline-none resize-none" />
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-bold">
                  <span className="text-indigo-700">노출 탭:</span>
                  {[
                    { k: 'missions', l: '미션 덱' },
                    { k: 'dispatch', l: '이벤트·편지' },
                    { k: 'album', l: '사진첩' },
                    { k: 'chat', l: '시크릿채팅' }
                  ].map((tb) => (
                    <label key={tb.k} className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={loungeConfig.showTabs?.[tb.k] !== false}
                        onChange={(e) => setLoungeConfig((p) => ({ ...p, showTabs: { ...(p.showTabs || {}), [tb.k]: e.target.checked } }))}
                        className="accent-indigo-600"
                      />
                      <span>{tb.l}</span>
                    </label>
                  ))}
                  <label className="inline-flex items-center gap-1 cursor-pointer ml-auto">
                    <input
                      type="checkbox"
                      checked={loungeConfig.showQuickShortcuts !== false}
                      onChange={(e) => setLoungeConfig((p) => ({ ...p, showQuickShortcuts: e.target.checked }))}
                      className="accent-indigo-600"
                    />
                    <span>하단 숏컷 카드</span>
                  </label>
                </div>
              </div>
            )}

            {/* 🌙 00시 10분 한정 랜덤 이벤트 배너 */}
            {midnightEvent && (
              <div className="rounded-3xl bg-gradient-to-r from-[#3B0764] via-[#831843] to-[#BE185D] text-white p-4 sm:p-5 border border-pink-300/35 shadow-[0_12px_32px_rgba(190,24,93,0.32)] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-[10px] font-mono font-black tracking-widest text-pink-200 uppercase">
                    MIDNIGHT 10-MIN RANDOM · 인생을 {partnerName}에게 맡긴다
                  </div>
                  <div className="text-[15.5px] font-black flex items-center gap-1.5">
                    <span>{midnightEvent.icon || '🌙'}</span>
                    <span>{midnightEvent.title}</span>
                  </div>
                  <div className="text-[11.5px] text-pink-100/90 break-keep">{midnightEvent.desc}</div>
                </div>
                {midnightEvent.tab === 'chat' && (
                  <button
                    type="button"
                    onClick={() => { onClose?.(); onOpenDirectChannel?.(); }}
                    className="px-4 py-2 rounded-2xl bg-white text-[#9D174D] text-[12px] font-black shrink-0 cursor-pointer shadow-sm"
                  >
                    💬 1:1 채팅 열기 →
                  </button>
                )}
              </div>
            )}

            {/* 모하나 전용 웰컴 시그니처 히어로 */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FF85B3] via-[#EC4899] to-[#C2255C] text-white p-5 sm:p-6 shadow-[0_14px_38px_rgba(214,51,108,0.28)]">
              <div className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full bg-white/15 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-12 -left-10 w-40 h-40 rounded-full bg-[#FFE3EE]/20 blur-2xl" />
              <div className="relative space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[10.5px] font-black tracking-wide">
                    {loungeConfig.heroBadge || '🌸 MO·HA·NA PRIVATE LOUNGE'}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/20 text-[10.5px] font-black">
                    {smSession?.isActive ? `🔥 SM 진행 중 · ${curSmStage}단계` : `✨ ${myName} 명령 대기 중`}
                  </span>
                </div>

                <div>
                  <h2 className="text-[20px] sm:text-[23px] font-black leading-snug tracking-tight break-keep">
                    {effectiveTier >= 4
                      ? (loungeConfig.heroTitle || `${partnerName} 주인님, 오늘 ${myName}을 어떻게 갖고 놀까요?`)
                      : effectiveTier === 3
                      ? `${partnerName}님만의 비밀 공간 · 조금 더 특별한 미션이 열렸어요`
                      : effectiveTier === 2
                      ? `${partnerName}님, 오늘은 어떤 작은 소원을 들어드릴까요?`
                      : `${partnerName}님, 우리 둘만의 비밀 아지트에 오신 걸 환영해요`}
                  </h2>
                  <p className="text-[12px] text-white/90 mt-1 leading-relaxed break-keep">
                    {effectiveTier >= 4
                      ? (loungeConfig.heroDesc || `여기는 오직 ${partnerName} 주인님만을 위해 열린 비밀 공간이에요.`)
                      : effectiveTier >= 2
                      ? `가볍게 장난치듯 소원이나 부탁을 적어 보내보세요. ${myName}은 기쁘게 들어줄 준비가 되어 있어요.`
                      : `편안하게 사진첩과 비밀 편지, 1:1 대화를 나눌 수 있는 공간이에요. 천천히 둘러보셔도 괜찮아요.`}
                  </p>
                </div>

                {/* 3단 실시간 현황 미니 글래스 카드 */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded-2xl bg-white/18 backdrop-blur-md p-2.5 text-center border border-white/20">
                    <div className="text-[10px] text-white/80 font-bold">{effectiveTier >= 4 ? 'SM 진행 단계' : '열린 공간 단계'}</div>
                    <div className="text-[15px] font-black mt-0.5">{effectiveTier >= 4 ? `${curSmStage} / 12단계` : `${effectiveTier} / 4단계`}</div>
                  </div>
                  <div className="rounded-2xl bg-white/18 backdrop-blur-md p-2.5 text-center border border-white/20">
                    <div className="text-[10px] text-white/80 font-bold">{effectiveTier >= 3 ? '완료한 지령' : '둘만의 상태'}</div>
                    <div className="text-[15px] font-black mt-0.5">{effectiveTier >= 3 ? `${curSmCompletedCnt}건` : (isPresenceActive ? '함께 접속' : '비밀 공간')}</div>
                  </div>
                  <div className="rounded-2xl bg-white/18 backdrop-blur-md p-2.5 text-center border border-white/20">
                    <div className="text-[10px] text-white/80 font-bold">{effectiveTier >= 3 ? '전용 미션 덱' : '이용 가능 메뉴'}</div>
                    <div className="text-[15px] font-black mt-0.5">{effectiveTier >= 3 ? `${totalDeckCount}종` : (effectiveTier === 2 ? '소원·사진·채팅' : '편지·사진·채팅')}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* 진행 중 미션 / 인증샷 도착 라이브 배너 */}
            {renderLiveMissionBanner()}

            {/* SM 플레이 12단계 비주얼 런처 (4단계 해금 시에만 표시!) */}
            {effectiveTier >= 4 && (
            <div className="rounded-3xl bg-white/85 backdrop-blur-xl border border-[#F5C6DA] shadow-[0_10px_28px_rgba(219,75,130,0.10)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[15.5px] font-black text-[#3B1326]">
                    👑 SM 플레이 원터치 시작 ({partnerName} 단독 권한)
                  </div>
                  <div className="text-[11.5px] text-[#7D3A58] mt-0.5 break-keep">
                    시작을 누르면 바로 {partnerName} 주인님 커맨드 창이 열리고, {myName} 화면이 실시간 명령 수신 모드로 전환돼요.
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-[10.5px] font-black border ${
                  smSession?.isActive
                    ? 'bg-[#FFE0ED] border-[#F06595] text-[#C2255C] animate-pulse'
                    : 'bg-[#FFF5F8] border-[#F5C6DA] text-[#9C3D66]'
                }`}>
                  {smSession?.isActive ? `● LIVE · ${curSmStage}단계` : '준비 완료'}
                </span>
              </div>

              {/* 메인 SM 시작 / 열기 / 종료 버튼 */}
              {smSession?.isActive ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleOpenActiveSmWindow}
                    className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FF6B9D] via-[#E64980] to-[#C2255C] hover:brightness-105 text-white font-black text-[13.5px] shadow-[0_8px_22px_rgba(230,73,128,0.35)] cursor-pointer active:scale-[0.98]"
                  >
                    👑 SM 주인님 커맨드 창 바로 열기
                  </button>
                  <button
                    type="button"
                    onClick={handleStopSmByPartner}
                    className="py-3.5 px-4 rounded-2xl bg-[#FFF0F6] hover:bg-[#FFE0ED] border border-[#F3B5CF] text-[#8A1C4A] font-black text-[13px] cursor-pointer active:scale-[0.98]"
                  >
                    ⏹ 오늘 플레이 저장하고 종료
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {hasSavedPoint && (
                    <div className="px-3.5 py-2.5 rounded-2xl bg-[#FFF0F6] border border-[#F5B8D1] flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="text-[#8A1C4A] font-bold">
                        🎀 저장된 진행: <b>{savedSmProgress.stage}단계</b> · 완료 {savedSmProgress.completedMissions.length}건
                      </span>
                      <span className="text-[10.5px] font-black text-[#D6336C]">바로 이어하기 가능</span>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleStartSmByPartner(false)}
                      className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FF6B9D] via-[#E64980] to-[#C2255C] hover:brightness-105 text-white font-black text-[13.5px] shadow-[0_8px_22px_rgba(230,73,128,0.35)] cursor-pointer active:scale-[0.98]"
                    >
                      {hasSavedPoint ? `🔥 멈춘 곳(${savedSmProgress.stage}단계)부터 SM 시작` : '🔥 지금 바로 SM 플레이 시작'}
                    </button>
                    {hasSavedPoint ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('저장된 진행 기록을 초기화하고 1단계부터 새로 시작할까요?')) {
                            handleStartSmByPartner(true);
                          }
                        }}
                        className="py-3.5 px-4 rounded-2xl bg-[#FFF0F6] hover:bg-[#FFE0ED] border border-[#F3B5CF] text-[#8A1C4A] font-black text-[12.5px] cursor-pointer active:scale-[0.98]"
                      >
                        ↺ 1단계부터 새로 시작하기
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveTab('missions')}
                        className="py-3.5 px-4 rounded-2xl bg-[#FFF0F6] hover:bg-[#FFE0ED] border border-[#F3B5CF] text-[#8A1C4A] font-black text-[13px] cursor-pointer active:scale-[0.98]"
                      >
                        👑 미션 먼저 구경하고 고르기 →
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 1~12단계 비주얼 스테이지 셀렉터 + 미리보기 */}
              {smStages.length > 0 && (
                <div className="pt-3 border-t border-[#F7D6E4] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-black text-[#6E1F40]">
                      🌸 1~12단계 수위 코스 미리보기 (원하는 단계 터치)
                    </span>
                    <span className="text-[10.5px] font-bold text-[#B84573]">
                      선택: {previewStageNum}단계
                    </span>
                  </div>
                  <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                    {smStages.map((st) => {
                      const n = Number(st.id);
                      const isSel = Number(previewStageNum) === n;
                      const isCur = curSmStage === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setPreviewStageNum(n)}
                          className={`py-2 rounded-xl text-[11px] font-black border transition-all cursor-pointer ${
                            isSel
                              ? 'bg-gradient-to-b from-[#EC4899] to-[#C2255C] text-white border-transparent shadow-sm scale-105'
                              : isCur
                              ? 'bg-[#FFE0ED] border-[#F06595] text-[#A61E4D]'
                              : 'bg-[#FFF7FA] border-[#F5CEE0] text-[#7D3A58] hover:bg-[#FFEBF3]'
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>

                  {previewStageObj && (
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-[#FFF5F9] to-[#FFEBF3] border border-[#F5C2D7] space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-[13px] font-black text-[#3B1326]">{previewStageObj.title}</div>
                          <div className="text-[11px] text-[#7D3A58] mt-0.5 break-keep">{previewStageObj.subtitle}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStartSmByPartner(false, previewStageObj.id)}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#D6336C] text-white text-[11px] font-black shadow-xs cursor-pointer active:scale-95 shrink-0"
                        >
                          🔥 {previewStageObj.id}단계로 바로 SM 시작
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(previewStageObj.missions || []).map((m, mi) => (
                          <div key={m.id || mi} className="p-3 rounded-2xl bg-white/85 border border-[#F5CEE0] flex flex-col justify-between gap-2">
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11.5px] font-black text-[#3B1326]">{m.title}</span>
                                <span className="text-[10px] font-mono font-black text-[#D6336C] shrink-0">+{m.points || 30}P</span>
                              </div>
                              <p className="text-[10.5px] text-[#6E3450] mt-1 line-clamp-2 leading-relaxed break-keep">{m.body}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleReverseDispatchPreset({
                                id: 8000 + Number(previewStageObj.id) * 10 + mi,
                                title: `[${previewStageObj.id}단계] ${m.title}`,
                                space: `${previewStageObj.id}단계 · ${partnerName} 주인님 지정`,
                                points: m.points || 40,
                                time_limit_sec: m.timeLimit || 180,
                                requiresPhoto: Boolean(m.requiresPhoto),
                                leader_guide: previewStageObj.subtitle,
                                partner_mission: m.body
                              })}
                              className="w-full py-1.5 rounded-xl bg-[#FFF0F6] hover:bg-[#FFE0ED] border border-[#F3B5CF] text-[#B8295A] text-[11px] font-black cursor-pointer"
                            >
                              ⚡ 이 미션만 {myName}에게 바로 발송
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            )}

            {/* 1클릭 소원 / 즉석 명령 바 (2단계 이상 해금 시 표시!) */}
            {effectiveTier >= 2 && (
            <div className="rounded-3xl bg-white/85 backdrop-blur-xl border border-[#F5C6DA] shadow-[0_10px_28px_rgba(219,75,130,0.09)] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[13.5px] font-black text-[#3B1326]">
                  ⚡ 1클릭 즉석 명령 ({myName} 화면에 바로 띄우기)
                </div>
                <span className="text-[10px] font-bold text-[#B84573]">터치 즉시 발송</span>
              </div>
              <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
                {effectiveInstantCmds.map((cmd, i) => (
                  <div key={i} className="inline-flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSendPartnerInstantCmd(cmd)}
                      className={`px-3.5 py-2 bg-[#FFF0F6] hover:bg-gradient-to-r hover:from-[#EC4899] hover:to-[#D6336C] hover:text-white border border-[#F5C2D7] text-[#7A1C41] text-[11.5px] font-extrabold whitespace-nowrap cursor-pointer transition-all active:scale-95 ${isOwnerPreview && ownerEditMode ? 'rounded-l-2xl border-r-0' : 'rounded-2xl'}`}
                    >
                      “{cmd}”
                    </button>
                    {isOwnerPreview && ownerEditMode && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextList = effectiveInstantCmds.filter((_, idx2) => idx2 !== i);
                          const nextCfg = { ...loungeConfig, customInstantCmds: nextList };
                          persistLoungeConfigRealtime(nextCfg, '☁️ 즉석 명령 칩 삭제 후 실시간 동기화했어요!');
                        }}
                        className="px-2 py-2 rounded-r-2xl bg-rose-100 hover:bg-rose-500 hover:text-white border border-[#F5C2D7] text-rose-700 text-[11px] font-black cursor-pointer"
                        title="칩 삭제"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {isOwnerPreview && ownerEditMode && (
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    value={newInstantDraft}
                    onChange={(e) => setNewInstantDraft(e.target.value)}
                    placeholder="모하나 화면에 추가할 1클릭 즉석 명령 칩 입력..."
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-[#1E1B4B] text-[11.5px] font-bold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const v = newInstantDraft.trim();
                      if (!v) return;
                      const nextCfg = { ...loungeConfig, customInstantCmds: [v, ...effectiveInstantCmds] };
                      setNewInstantDraft('');
                      persistLoungeConfigRealtime(nextCfg, '☁️ 새 즉석 명령 칩을 모하나 폰에 실시간 반영했어요!');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-[11px] font-black cursor-pointer shrink-0"
                  >
                    + 칩 추가·동기화
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInstantText}
                  onChange={(e) => setCustomInstantText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendPartnerInstantCmd(customInstantText); }}
                  placeholder={`${myName} 화면에 바로 보낼 한 줄 명령을 적어보세요...`}
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl bg-[#FFF8FB] border border-[#F3B5CF] text-[#3B1326] placeholder:text-[#B97A97] text-[12.5px] font-bold outline-none focus:border-[#E64980]"
                />
                <button
                  type="button"
                  onClick={() => handleSendPartnerInstantCmd(customInstantText)}
                  className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#D6336C] hover:brightness-105 text-white font-black text-[12.5px] shrink-0 shadow-sm cursor-pointer active:scale-95"
                >
                  발송 ⚡
                </button>
              </div>
            </div>

            )}

            {/* 빠른 이동 숏컷 카드 (단계별 자동 필터링!) */}
            {loungeConfig.showQuickShortcuts !== false && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                ...(effectiveTier >= 3 ? [{ ic: '👑', t: '미션 덱 고르기', sub: `${totalDeckCount}종 지령 선택`, fn: () => setActiveTab('missions') }] : []),
                { ic: '💌', t: effectiveTier >= 3 ? '5단계 이벤트' : '비밀 편지 쓰기', sub: isReverseEventOpen ? '발동 중' : (effectiveTier >= 3 ? '연출 · 발송' : '마음 전하기'), fn: () => setActiveTab('dispatch') },
                { ic: '📸', t: '시크릿 사진첩', sub: '암호화 공유 앨범', fn: () => setActiveTab('album') },
                { ic: '💬', t: '1:1 시크릿채팅', sub: `${myName}와 바로 대화`, fn: () => { onClose?.(); onOpenDirectChannel?.(); } }
              ].map((scCard) => (
                <button
                  key={scCard.t}
                  type="button"
                  onClick={scCard.fn}
                  className="p-3.5 rounded-2xl bg-white/80 hover:bg-white border border-[#F5C6DA] text-left shadow-xs hover:shadow-md transition-all cursor-pointer active:scale-[0.98]"
                >
                  <div className="text-[20px]">{scCard.ic}</div>
                  <div className="text-[12.5px] font-black text-[#3B1326] mt-1">{scCard.t}</div>
                  <div className="text-[10.5px] text-[#9C3D66] font-semibold mt-0.5">{scCard.sub}</div>
                </button>
              ))}
            </div>
            )}

            {/* ★ v7 단계별 오픈 안내 & 다음 단계 구경 요청 카드 (1~3단계일 때만 부드럽게 표시) */}
            {effectiveTier < 4 && secretJourneyCfg?.allowPartnerStepRequest !== false && (
              <div className="rounded-3xl bg-white/80 backdrop-blur-xl border border-dashed border-[#E6A4C1] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[12.5px] font-black text-[#6B1D42]">
                    🔐 현재 {effectiveTier}단계 공간이 열려 있어요
                  </div>
                  <div className="text-[11px] text-[#8C3B5E] break-keep">
                    지금 이 단계가 편하면 그대로 머물러도 좋고, 다음 공간이 궁금해지면 신호를 보낼 수 있어요.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRequestNextTier?.(effectiveTier + 1);
                    flash(`✨ ${myName}님에게 "${effectiveTier + 1}단계도 조금 궁금해요" 신호를 보냈어요!`);
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-[#FFF0F6] hover:bg-[#FFE0ED] border border-[#F06595]/50 text-[#B8295A] text-[11.5px] font-black shrink-0 cursor-pointer active:scale-95"
                >
                  ✨ {effectiveTier + 1}단계 궁금해요
                </button>
              </div>
            )}
          </div>
        )}

        {/* 콘솔 내부 동시접속 대화창 유도 모달 */}
        {showInnerPresenceModal && isPresenceActive && (
          <div onClick={() => setShowInnerPresenceModal(false)} className="fixed inset-0 z-[100060] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[350px] rounded-[28px] bg-white border-2 border-[#F5C2D7] p-6 text-center space-y-4 shadow-2xl text-[#3B1326]">
              <div className="text-[30px]">💬</div>
              <h3 className="text-[16.5px] font-black break-keep">지금 {myName}님도 함께 접속 중이에요.<br />1:1 대화를 걸어볼까요?</h3>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setShowInnerPresenceModal(false)} className="py-2.5 rounded-2xl border border-[#EBC2D4] text-[#7A284B] font-black text-[12px] cursor-pointer">계속 둘러보기</button>
                <button type="button" onClick={() => { setShowInnerPresenceModal(false); onPresenceStartChat?.(); }} className="py-2.5 rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#D6336C] text-white font-black text-[12px] cursor-pointer">대화 걸러 가기</button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* [TAB 2] 👑 모하나 전용 미션 선택 & 즉시 발송 덱 */}
        {/* ================================================================= */}
        {activeTab === 'missions' && (
          <div className="space-y-4">
            {renderLiveMissionBanner()}

            {/* 카테고리 필터 칩 */}
            <div className="rounded-3xl bg-white/85 backdrop-blur-xl border border-[#F5C6DA] p-4 space-y-3 shadow-[0_8px_24px_rgba(219,75,130,0.09)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[15px] font-black text-[#3B1326]">👑 {partnerName} 주인님 미션 아틀리에</div>
                  <div className="text-[11px] text-[#8C3B5E] mt-0.5">마음에 드는 카드를 골라 터치 한 번으로 {myName}에게 지령을 내려보세요.</div>
                </div>
                {['reverse', 'stage', 'surprise'].includes(missionCat) && visibleMissionList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const pick = visibleMissionList[Math.floor(Math.random() * visibleMissionList.length)];
                      if (pick) setSelectedMissionKey(pick._key);
                      flash(`🎲 랜덤 미션 선택: ${pick?.title}`);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF85B3] to-[#E64980] text-white text-[11px] font-black shadow-xs cursor-pointer active:scale-95"
                  >
                    🎲 랜덤 뽑기
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'reverse', l: `👑 주인 지령 (${reverseMissions.length})` },
                  { id: 'stage', l: `🔥 1~12단계 (${stageMissionsFlat.length})` },
                  { id: 'surprise', l: `⚡ 돌발 호출 (${surpriseMissionsList.length})` },
                  { id: 'course', l: `🎀 연속 코스 (${coursePresets.length})` },
                  { id: 'special', l: '📜 포상 · 노예계약서' },
                  { id: 'custom', l: '✍️ 직접 지령 작성' }
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { setMissionCat(c.id); setSelectedMissionKey(''); }}
                    className={`px-3 py-1.5 rounded-xl text-[11.5px] font-black border cursor-pointer transition-all ${
                      missionCat === c.id
                        ? 'bg-gradient-to-r from-[#EC4899] to-[#D6336C] border-transparent text-white shadow-xs'
                        : 'bg-[#FFF5F9] border-[#F5C6DA] text-[#7A284B] hover:bg-[#FFE6F0]'
                    }`}
                  >
                    {c.l}
                  </button>
                ))}
              </div>

              {['reverse', 'stage', 'surprise'].includes(missionCat) && (
                <input
                  type="text"
                  value={missionSearch}
                  onChange={(e) => setMissionSearch(e.target.value)}
                  placeholder="키워드 검색 (예: 거울, 무릎, 음성, 안대, 낙인, 직장, 노팬티...)"
                  className="w-full px-3.5 py-2 rounded-2xl bg-[#FFF8FB] border border-[#F3B5CF] text-[12px] text-[#3B1326] placeholder:text-[#B97A97] font-semibold outline-none focus:border-[#E64980]"
                />
              )}
            </div>

            {/* A) 카드형 미션 선택 덱 (주인 지령 / 1~12단계 / 돌발 호출) */}
            {['reverse', 'stage', 'surprise'].includes(missionCat) && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
                  {visibleMissionList.map((m) => {
                    const isSel = activeMission?._key === m._key;
                    const reqPhoto = m.requiresPhoto !== undefined ? m.requiresPhoto : Boolean(m.steps?.some((s) => s.requires_photo_auth));
                    return (
                      <button
                        key={m._key}
                        type="button"
                        onClick={() => setSelectedMissionKey(m._key)}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          isSel
                            ? 'bg-gradient-to-br from-[#FFF0F6] to-[#FFE0ED] border-[#E64980] ring-2 ring-[#F06595]/30 shadow-md'
                            : 'bg-white/85 border-[#F5CEE0] hover:border-[#F08CB5] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[12.5px] font-black text-[#3B1326] leading-snug break-keep">{m.title}</div>
                          <span className="px-2 py-0.5 rounded-full bg-[#FFE6F0] text-[#C2255C] font-mono text-[10px] font-black shrink-0">
                            +{m.points || 55}P
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[10px] font-bold text-[#8C3B5E]">
                          <span>📍 {m.space || '침실'}</span>
                          <span>· ⏱ {formatTimerLabel(m.time_limit_sec)}</span>
                          {reqPhoto && <span className="px-1.5 py-0.5 rounded-md bg-[#FFF0F6] border border-[#F5C2D7] text-[#C2255C]">📸 인증</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeMission && (
                  <div className="rounded-3xl bg-white/92 backdrop-blur-xl border-2 border-[#F06595]/65 p-5 shadow-[0_12px_30px_rgba(230,73,128,0.14)] space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFE0ED] text-[#C2255C] text-[10.5px] font-black">
                        🌸 선택된 지령 미리보기
                      </span>
                      <span className="text-[11px] font-mono font-black text-[#A61E4D]">
                        +{activeMission.points || 55}P · {formatTimerLabel(activeMission.time_limit_sec)}
                      </span>
                    </div>

                    <div className="text-[15px] font-black text-[#3B1326] break-keep">{activeMission.title}</div>

                    <div className="p-3.5 rounded-2xl bg-[#FFF6FA] border border-[#F5CEE0] text-[12px] text-[#522038] leading-relaxed whitespace-pre-line break-keep">
                      {activeMission.partner_mission || activeMission.leader_guide}
                    </div>

                    {activeMission.penalty?.description && (
                      <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700 font-bold break-keep">
                        ⚠️ 실패 시 페널티 [{activeMission.penalty.title}]: {activeMission.penalty.description}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={customPose}
                        onChange={(e) => setCustomPose(e.target.value)}
                        placeholder={`장소 변경 (기본: ${activeMission.space || '침실'})`}
                        className="px-3.5 py-2.5 rounded-2xl bg-[#FFF8FB] border border-[#F3B5CF] text-[#3B1326] text-[12px] font-semibold outline-none focus:border-[#E64980]"
                      />
                      <input
                        type="text"
                        value={customCmd}
                        onChange={(e) => setCustomCmd(e.target.value)}
                        placeholder={`${myName}에게 덧붙일 한 마디 (선택)...`}
                        className="px-3.5 py-2.5 rounded-2xl bg-[#FFF8FB] border border-[#F3B5CF] text-[#3B1326] text-[12px] font-semibold outline-none focus:border-[#E64980]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleReverseDispatchPreset(activeMission)}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FF6B9D] via-[#E64980] to-[#C2255C] hover:brightness-105 text-white font-black text-[13.5px] shadow-[0_8px_22px_rgba(230,73,128,0.34)] cursor-pointer active:scale-[0.98]"
                    >
                      🌸 지금 바로 {myName}에게 이 미션 발송 ⚡
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* B) 연속 코스 시퀀스 (vaultPack.coursePresets) */}
            {missionCat === 'course' && (
              <div className="space-y-3">
                {coursePresets.map((course) => (
                  <div key={course.id} className="rounded-3xl bg-white/90 border border-[#F5C6DA] p-5 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[14.5px] font-black text-[#3B1326]">🎀 {course.name}</div>
                        <div className="text-[11.5px] text-[#8C3B5E] mt-0.5">{course.description}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDispatchCourseStep(course, 0)}
                        className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#D6336C] text-white text-[11.5px] font-black shadow-xs cursor-pointer active:scale-95"
                      >
                        🔥 STEP 1부터 시작
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(course.missions || []).map((cm, ci) => {
                        const isTracking = activeCourseTrack?.courseId === course.id && activeCourseTrack?.stepIdx === ci;
                        return (
                          <div key={ci} className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${isTracking ? 'bg-[#FFF0F6] border-[#E64980]' : 'bg-[#FFF9FB] border-[#F6D5E3]'}`}>
                            <div className="min-w-0">
                              <div className="text-[12px] font-black text-[#3B1326]">STEP {ci + 1} · {cm.title}</div>
                              <p className="text-[11px] text-[#6E3450] mt-0.5 break-keep">{cm.body}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDispatchCourseStep(course, ci)}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#FFE0ED] border border-[#F3B5CF] text-[#B8295A] text-[11px] font-black shrink-0 cursor-pointer"
                            >
                              ⚡ 발송
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* C) 포상 & 노예계약서 */}
            {missionCat === 'special' && (
              <div className="space-y-4">
                {slaveContract && (
                  <div className="rounded-3xl bg-gradient-to-br from-[#FFF0F6] via-white to-[#FFE4EF] border-2 border-[#E64980] p-5 shadow-md space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[15px] font-black text-[#A61E4D]">📜 {slaveContract.title}</div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#D6336C] text-white font-mono text-[10.5px] font-black">
                        +{slaveContract.points || 500}P
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#7D3A58]">{slaveContract.description}</p>
                    <div className="p-3.5 rounded-2xl bg-white/90 border border-[#F5C2D7] text-[11.5px] text-[#3B1326] whitespace-pre-line leading-relaxed max-h-56 overflow-y-auto">
                      {slaveContract.contractText}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleReverseDispatchPreset({
                        id: 9999,
                        title: `📜 ${slaveContract.title}`,
                        space: `${partnerName} 주인님 앞`,
                        points: slaveContract.points || 500,
                        time_limit_sec: 300,
                        requiresPhoto: true,
                        leader_guide: slaveContract.description,
                        partner_mission: slaveContract.contractText
                      })}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#D6336C] via-[#C2255C] to-[#9C1446] text-white font-black text-[13px] shadow-md cursor-pointer active:scale-[0.98]"
                    >
                      📜 {myName}에게 영구 노예계약서 서명 지령 발송
                    </button>
                  </div>
                )}

                {rewardsList.length > 0 && (
                  <div className="rounded-3xl bg-white/85 border border-[#F5C6DA] p-5 space-y-3">
                    <div className="text-[14px] font-black text-[#3B1326]">🎀 {partnerName} 주인님 특별 포상 내리기</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {rewardsList.map((rw) => (
                        <div key={rw.id} className="p-3.5 rounded-2xl bg-[#FFF6FA] border border-[#F5CEE0] flex flex-col justify-between gap-2.5">
                          <div>
                            <div className="text-[12.5px] font-black text-[#A61E4D]">{rw.title}</div>
                            <p className="text-[11px] text-[#6E3450] mt-1 leading-relaxed break-keep">{rw.body}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSendPartnerInstantCmd(`[🎀 특별 포상 허락] ${rw.title} — ${rw.body}`)}
                            className="w-full py-2 rounded-xl bg-gradient-to-r from-[#FF85B3] to-[#E64980] text-white text-[11.5px] font-black cursor-pointer active:scale-95"
                          >
                            🎀 이 포상 바로 하사하기
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* D) 자유 직접 지령 작성 */}
            {missionCat === 'custom' && (
              <div className="rounded-3xl bg-white/90 border border-[#F5C6DA] p-5 shadow-sm space-y-3.5">
                <div className="text-[15px] font-black text-[#3B1326]">✍️ {partnerName} 주인님 자유 지령 직접 쓰기</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={freeTitle}
                    onChange={(e) => setFreeTitle(e.target.value)}
                    placeholder="지령 제목 (예: 지금 바로 무릎 꿇고 인증)"
                    className="px-3.5 py-2.5 rounded-2xl bg-[#FFF8FB] border border-[#F3B5CF] text-[#3B1326] text-[12.5px] font-bold outline-none focus:border-[#E64980]"
                  />
                  <input
                    type="text"
                    value={freeSpace}
                    onChange={(e) => setFreeSpace(e.target.value)}
                    placeholder="지정 장소 (예: 침실 전신거울 앞)"
                    className="px-3.5 py-2.5 rounded-2xl bg-[#FFF8FB] border border-[#F3B5CF] text-[#3B1326] text-[12.5px] font-bold outline-none focus:border-[#E64980]"
                  />
                </div>
                <textarea
                  rows={4}
                  value={freeBody}
                  onChange={(e) => setFreeBody(e.target.value)}
                  placeholder={`${myName}에게 시키고 싶은 자세, 멘트, 규칙을 마음껏 적어주세요...`}
                  className="w-full p-3.5 rounded-2xl bg-[#FFF8FB] border border-[#F3B5CF] text-[#3B1326] text-[12.5px] font-medium outline-none focus:border-[#E64980] resize-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-[#FFF5F9] border border-[#F5CEE0] text-[11.5px] font-bold text-[#7A284B]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={freePhotoReq}
                      onChange={(e) => setFreePhotoReq(e.target.checked)}
                      className="accent-[#E64980] w-4 h-4"
                    />
                    <span>📸 인증샷 제출 필수</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <span>⏱ 제한시간</span>
                    <select
                      value={freeTimeSec}
                      onChange={(e) => setFreeTimeSec(Number(e.target.value))}
                      className="px-2.5 py-1 rounded-xl bg-white border border-[#F3B5CF] font-mono font-black text-[#C2255C] outline-none"
                    >
                      <option value={60}>1분</option>
                      <option value={120}>2분</option>
                      <option value={180}>3분</option>
                      <option value={300}>5분</option>
                      <option value={600}>10분</option>
                    </select>
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleDispatchFreeCustomMission}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FF6B9D] via-[#E64980] to-[#C2255C] hover:brightness-105 text-white font-black text-[13.5px] shadow-[0_8px_22px_rgba(230,73,128,0.34)] cursor-pointer active:scale-[0.98]"
                >
                  🌸 작성한 지령 {myName}에게 즉시 발송 ⚡
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* [TAB 3] 💌 5단계 시크릿 이벤트 · 암호화 편지 · 1클릭 호출 시그널 */}
        {/* ================================================================= */}
        {activeTab === 'dispatch' && (
          <div className="space-y-5">
            {/* 5단계 시크릿 이벤트 스튜디오 */}
            <div className="rounded-3xl bg-white/88 backdrop-blur-xl border border-[#F5C6DA] shadow-[0_10px_28px_rgba(219,75,130,0.10)] p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <div className="text-[15px] font-black text-[#3B1326]">🌸 5단계 시크릿 이벤트 ({partnerName} → {myName})</div>
                  <div className="text-[11px] text-[#8C3B5E] mt-0.5">무드를 고르고 멘트를 다듬은 뒤 발동하면 {myName} 화면에 5단계 연출이 뜹니다.</div>
                </div>
                <span className={`px-3 py-1 rounded-full text-[10.5px] font-black border ${
                  isReverseEventOpen
                    ? 'bg-[#FFE0ED] border-[#F06595] text-[#C2255C] animate-pulse'
                    : 'bg-[#FFF5F8] border-[#F5C6DA] text-[#9C3D66]'
                }`}>
                  {isReverseEventOpen ? '● 발동 중' : '대기 OFF'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {Object.entries(partnerEventPresets).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPartnerEventTheme(key)}
                    className={`px-3 py-1.5 rounded-xl text-[11.5px] font-black border cursor-pointer transition-all ${
                      eventTheme === key
                        ? 'bg-gradient-to-r from-[#EC4899] to-[#D6336C] border-transparent text-white shadow-xs'
                        : 'bg-[#FFF5F9] border-[#F5C6DA] text-[#7A284B] hover:bg-[#FFE6F0]'
                    }`}
                  >
                    {meta.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 bg-[#FFF7FA] p-3.5 rounded-2xl border border-[#F5CEE0]">
                {eventDialogs.map((line, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="px-2 py-1 rounded-lg bg-[#FFE0ED] text-[10px] font-mono font-black text-[#C2255C] shrink-0">
                      Step {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={line}
                      onChange={(e) => {
                        const next = [...eventDialogs];
                        next[idx] = e.target.value;
                        setEventDialogs(next);
                      }}
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-[#F3B5CF] text-[#3B1326] text-[12px] font-bold outline-none focus:border-[#E64980]"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleSavePartnerDialogs}
                  className="py-2.5 rounded-2xl bg-[#FFF0F6] hover:bg-[#FFE0ED] border border-[#F3B5CF] text-[#8A1C4A] font-black text-[12px] cursor-pointer"
                >
                  💾 문구만 저장
                </button>
                <button
                  type="button"
                  onClick={() => handleReverseSendEvent(true)}
                  className="py-2.5 rounded-2xl bg-gradient-to-r from-[#FF6B9D] via-[#E64980] to-[#C2255C] hover:brightness-105 text-white font-black text-[12.5px] shadow-sm cursor-pointer active:scale-95"
                >
                  🌸 {myName} 화면에 발동 ON
                </button>
                <button
                  type="button"
                  onClick={() => handleReverseSendEvent(false)}
                  className="py-2.5 rounded-2xl bg-[#5C243C] hover:bg-[#471A2E] text-[#FFD8E8] font-black text-[12px] cursor-pointer"
                >
                  ⏹ 이벤트 OFF (회수)
                </button>
              </div>
            </div>

            {/* 암호화 비밀 편지 역발송 + 관리자 실시간 초안·템플릿 동기화 */}
            <div className="rounded-3xl bg-white/88 backdrop-blur-xl border border-[#F5C6DA] shadow-[0_10px_28px_rgba(219,75,130,0.09)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[15px] font-black text-[#3B1326]">💌 암호화 비밀 편지 ({partnerName} → {myName})</div>
                <div className="flex flex-wrap gap-1">
                  {effectiveLetterTemplates.map((tpl, ti) => (
                    <div key={`${tpl.l}_${ti}`} className="inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => { setLetterTitle(tpl.t); setLetterBody(tpl.b); }}
                        className={`px-2.5 py-1 bg-[#FFF0F6] hover:bg-[#FFE0ED] border border-[#F5C2D7] text-[#B8295A] text-[10.5px] font-black cursor-pointer ${isOwnerPreview && ownerEditMode ? 'rounded-l-xl border-r-0' : 'rounded-xl'}`}
                      >
                        {tpl.l}
                      </button>
                      {isOwnerPreview && ownerEditMode && effectiveLetterTemplates.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextTpls = effectiveLetterTemplates.filter((_, k) => k !== ti);
                            persistLoungeConfigRealtime({ ...loungeConfig, letterTemplates: nextTpls }, '☁️ 편지 템플릿 삭제 후 실시간 동기화했어요!');
                          }}
                          className="px-1.5 py-1 rounded-r-xl bg-rose-100 hover:bg-rose-500 hover:text-white border border-[#F5C2D7] text-rose-700 text-[10px] font-black cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={letterTitle}
                onChange={(e) => setLetterTitle(e.target.value)}
                placeholder="편지 제목..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FFF8FB] border border-[#F3B5CF] text-[#3B1326] text-[12.5px] font-bold outline-none focus:border-[#E64980]"
              />
              <textarea
                rows={4}
                value={letterBody}
                onChange={(e) => setLetterBody(e.target.value)}
                placeholder={`${myName}에게 보낼 은밀한 편지 내용 (AES-256 암호화 전송)...`}
                className="w-full p-3.5 rounded-2xl bg-[#FFF8FB] border border-[#F3B5CF] text-[#3B1326] text-[12.5px] outline-none focus:border-[#E64980] resize-none"
              />
              {isOwnerPreview && (
                <div className="p-3 rounded-2xl bg-indigo-50/80 border border-indigo-200 space-y-2 text-[#1E1B4B]">
                  <div className="text-[11px] font-black text-indigo-700">☁️ 관리자 실시간 편지 동기화 (모하나 폰 편지함에 즉시 반영)</div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={syncingConfig}
                      onClick={() => persistLoungeConfigRealtime(loungeConfig, `☁️ 현재 작성한 편지 초안을 ${partnerName} 폰 편지 입력칸에 실시간 동기화했어요!`)}
                      className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-black cursor-pointer"
                    >
                      💾 편지 초안 {partnerName} 폰에 실시간 동기화
                    </button>
                    <input
                      type="text"
                      value={newTplLabel}
                      onChange={(e) => setNewTplLabel(e.target.value)}
                      placeholder="새 템플릿 이름 (예: 🌸 데이트)"
                      className="w-40 px-2.5 py-1.5 rounded-xl bg-white border border-indigo-200 text-[11px] font-bold outline-none"
                    />
                    <button
                      type="button"
                      disabled={syncingConfig}
                      onClick={() => {
                        if (!letterBody.trim()) return alert('템플릿으로 저장할 편지 내용을 먼저 입력해 주세요.');
                        const lbl = newTplLabel.trim() || `🌸 템플릿 ${effectiveLetterTemplates.length + 1}`;
                        const nextTpls = [...effectiveLetterTemplates, { l: lbl, t: letterTitle.trim() || lbl, b: letterBody.trim() }];
                        setNewTplLabel('');
                        persistLoungeConfigRealtime({ ...loungeConfig, letterTemplates: nextTpls }, `☁️ [${lbl}] 편지 템플릿을 추가해 ${partnerName} 폰에 실시간 동기화했어요!`);
                      }}
                      className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black cursor-pointer shrink-0"
                    >
                      + 템플릿 저장·동기화
                    </button>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={handleReverseSendLetter}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FF85B3] via-[#E64980] to-[#C2255C] text-white font-black text-[13px] shadow-md cursor-pointer active:scale-[0.98]"
              >
                💌 암호화 비밀 편지 즉시 발송
              </button>
            </div>

            {/* 1클릭 호출 시그널 패드 */}
            <div className="rounded-3xl bg-white/88 backdrop-blur-xl border border-[#F5C6DA] p-5 space-y-3">
              <div className="text-[14.5px] font-black text-[#3B1326]">✨ 1클릭 실시간 호출 시그널 ({partnerName} → {myName})</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {effectiveQuickSignals.map((sig, si) => (
                  <div key={`${sig}_${si}`} className="relative flex">
                    <button
                      type="button"
                      onClick={() => handleReverseSignal(sig)}
                      className="flex-1 py-3 px-2.5 rounded-2xl bg-[#FFF5F9] hover:bg-gradient-to-r hover:from-[#EC4899] hover:to-[#D6336C] hover:text-white border border-[#F5C6DA] text-[#7A1C41] text-[11.5px] font-black cursor-pointer transition-all active:scale-95"
                    >
                      {sig}
                    </button>
                    {isOwnerPreview && ownerEditMode && effectiveQuickSignals.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextSigs = effectiveQuickSignals.filter((_, k) => k !== si);
                          persistLoungeConfigRealtime({ ...loungeConfig, quickSignals: nextSigs }, '☁️ 호출 시그널 삭제 후 실시간 동기화했어요!');
                        }}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center cursor-pointer shadow"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {isOwnerPreview && ownerEditMode && (
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    value={newSignalDraft}
                    onChange={(e) => setNewSignalDraft(e.target.value)}
                    placeholder="모하나 화면에 추가할 1클릭 호출 시그널 입력..."
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-[#1E1B4B] text-[11.5px] font-bold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const v = newSignalDraft.trim();
                      if (!v) return;
                      setNewSignalDraft('');
                      persistLoungeConfigRealtime({ ...loungeConfig, quickSignals: [...effectiveQuickSignals, v] }, '☁️ 새 호출 시그널을 모하나 폰에 실시간 반영했어요!');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-[11px] font-black cursor-pointer shrink-0"
                  >
                    + 시그널 추가·동기화
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* [TAB 4] 📸 암호화 공유 사진첩 */}
        {/* ================================================================= */}
        {activeTab === 'album' && (
          <div className="rounded-3xl bg-white/85 backdrop-blur-xl border border-[#F5C6DA] p-3 sm:p-4 shadow-sm">
            <SecretEncryptedAlbum
              myName={myName}
              partnerName={partnerName}
              currentUserName={partnerName}
              liveBusChannelRef={liveBusChannelRef}
            />
          </div>
        )}
      </div>

      {/* 인증샷 원본 전체화면 확대 모달 */}
      {inspectPhoto && liveRevPhoto && (
        <div
          onClick={() => setInspectPhoto(false)}
          className="fixed inset-0 z-[100055] bg-[#1F0914]/92 backdrop-blur-md flex items-center justify-center p-4"
        >
          <img
            src={liveRevPhoto}
            alt="인증샷 원본"
            className="max-h-[85dvh] max-w-full rounded-3xl border-2 border-[#F5B8D1] object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
