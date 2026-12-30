// src/components/sys/StatusOverlay.js
// 서버 검증 세션 전용 실시간 미션 · Canvas 스크래치 복권 · 연장/스킵 협상 · 소원권 지갑 모달
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../lib/supabase';
import {
  usePrivateVault,
  encVault as encryptSecret,
  decVault as decryptSecret,
  fetchEncryptedPreset,
  getVaultSecurityPolicy,
  subscribeRemoteKillSwitch,
  CLOUD_WALLET_KEY,
  CLOUD_NEGOTIATION_KEY,
  CLOUD_SCRATCH_KEY,
  fetchRewardWallet,
  saveRewardWallet,
  awardMissionPoints,
  appendMissionHistory,
  fetchMissionNegotiation,
  saveMissionNegotiation,
  fetchScratchCard,
  saveScratchCard
} from '../../lib/privateVault';
import { fetchVaultMasterPack } from './VaultPackLoader';

const CLOUD_ACTIVE_MISSION_KEY = 'gtc_active_mission_v2';
const CLOUD_ACTIVE_MISSION_PHOTO_KEY = 'gtc_active_mission_photo_v1';
const CLOUD_REVERSE_MISSION_KEY = 'gtc_reverse_mission_v1';
const CLOUD_REVERSE_MISSION_PHOTO_KEY = 'gtc_reverse_mission_photo_v1';

function compressAuthPhotoToDataUrl(file, maxSide = 1024, quality = 0.80) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일 읽기 실패'));
    reader.onload = () => {
      const raw = String(reader.result || '');
      const img = new Image();
      img.onerror = () => {
        if (raw.startsWith('data:image/')) resolve(raw);
        else reject(new Error('이미지 디코딩 실패'));
      };
      img.onload = () => {
        try {
          const sc = Math.min(1, maxSide / Math.max(1, img.width, img.height));
          const w = Math.max(1, Math.round(img.width * sc));
          const h = Math.max(1, Math.round(img.height * sc));
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', quality));
        } catch (_) {
          resolve(raw);
        }
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}

const isTargetNameMatched = (payloadTarget, myRealName, myVaultTarget) => {
  const cleanPayload = String(payloadTarget || '').trim();
  if (!cleanPayload || ['PARTNER', 'USER', 'ADMIN', 'OWNER'].includes(cleanPayload.toUpperCase())) return true;
  const candidates = [myRealName, myVaultTarget]
    .map((s) => String(s || '').trim())
    .filter((s) => s && !['PARTNER', 'USER', 'ADMIN', 'OWNER'].includes(s.toUpperCase()));
  if (candidates.length === 0) return true;
  return candidates.some((c) => c === cleanPayload || c.startsWith(cleanPayload) || cleanPayload.startsWith(c));
};

const NEUTRAL_QUICK_REPLIES = [
  '확인했어',
  '준비 중이야',
  '잠깐만 기다려줘',
  '인증 완료했어'
];

const parseMissionIdFromDb = (rawId) => {
  if (!rawId) return 1;
  const str = String(rawId).trim();
  if (str.startsWith('00000000-0000-4000-a000-')) {
    const hexTail = str.replace('00000000-0000-4000-a000-', '');
    const num = parseInt(hexTail, 16);
    return isNaN(num) ? 1 : num;
  }
  if (str.startsWith('00000000-0000-0000-0000-')) {
    const tail = str.replace('00000000-0000-0000-0000-', '');
    const num = parseInt(tail, 10);
    return isNaN(num) ? 1 : num;
  }
  const num = parseInt(str, 10);
  return isNaN(num) ? 1 : num;
};

const IconCamera = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
  </svg>
);

// =====================================================================
// 🎟️ 손가락으로 긁어서 여는 Canvas 스크래치 복권 미션 모달
// =====================================================================
function ScratchCardModal({ card, ownerName, onComplete, onDismiss }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef(0);
  const [revealed, setRevealed] = useState(false);
  const [scratchPct, setScratchPct] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#B45309');
    grad.addColorStop(0.45, '#F59E0B');
    grad.addColorStop(0.75, '#BE123C');
    grad.addColorStop(1, '#78350F');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎟️ 손가락으로 문질러 확인하세요', w / 2, h / 2 - 8);
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = 'rgba(254,243,199,0.85)';
    ctx.fillText('SECRET SCRATCH MISSION', w / 2, h / 2 + 16);
  }, [card?.id, revealed]);

  const scratchAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    strokesRef.current += 1;
    if (strokesRef.current % 8 === 0) {
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let cleared = 0;
        let total = 0;
        for (let i = 3; i < imgData.length; i += 32) {
          total += 1;
          if (imgData[i] < 40) cleared += 1;
        }
        const pct = Math.round((cleared / Math.max(1, total)) * 100);
        setScratchPct(pct);
        if (pct >= 42) {
          setRevealed(true);
          if (navigator.vibrate) try { navigator.vibrate([80, 60, 150, 80, 220]); } catch (_) {}
        }
      } catch (_) {}
    }
  };

  return (
    <div className="fixed inset-0 z-[99998] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4 select-none animate-fade-in">
      <div className="w-full max-w-[380px] rounded-[28px] bg-gradient-to-b from-[#1F0810] via-[#0E0408] to-black border-2 border-amber-500/80 p-5 shadow-[0_0_60px_rgba(245,158,11,0.45)] space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <div>
            <span className="text-[10px] font-mono font-black text-amber-400 tracking-widest uppercase block">
              {card.badge || 'SECRET SCRATCH'}
            </span>
            <h3 className="text-[16px] font-black text-white mt-0.5">{ownerName}의 시크릿 복권 도착!</h3>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="w-8 h-8 rounded-full bg-white/10 text-zinc-300 font-bold text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* 스크래치 영역 */}
        <div className="relative w-full min-h-[190px] rounded-2xl overflow-hidden border border-amber-400/50 bg-[#14070B]">
          <div className="p-4 flex flex-col items-center justify-center text-center min-h-[190px] space-y-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[10.5px] font-black">
              보상 +{card.rewardPoints || 40}P
            </span>
            <h4 className="text-[16px] font-black text-white leading-snug break-keep">{card.title}</h4>
            <p className="text-[12.5px] text-rose-100 leading-relaxed whitespace-pre-wrap break-keep">{card.body}</p>
          </div>

          {!revealed && (
            <canvas
              ref={canvasRef}
              width={340}
              height={190}
              onPointerDown={(e) => {
                drawingRef.current = true;
                scratchAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (drawingRef.current) scratchAt(e.clientX, e.clientY);
              }}
              onPointerUp={() => { drawingRef.current = false; }}
              onPointerCancel={() => { drawingRef.current = false; }}
              className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
            />
          )}
        </div>

        {!revealed ? (
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-amber-300/80 font-mono">긁은 정도: {scratchPct}%</span>
            <button
              type="button"
              onClick={() => {
                setRevealed(true);
                if (navigator.vibrate) try { navigator.vibrate([80, 60, 180]); } catch (_) {}
              }}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-amber-200 font-bold cursor-pointer"
            >
              한 번에 열기
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onComplete(card)}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-600 to-red-600 text-white font-black text-[13.5px] shadow-[0_0_25px_rgba(244,63,94,0.5)] cursor-pointer active:scale-95 transition-all"
          >
            🔥 확인 &amp; 수행 수락 (+{card.rewardPoints || 40}P)
          </button>
        )}
      </div>
    </div>
  );
}

export default function StatusOverlay({ liveBusChannelRef = null } = {}) {
  const vault = usePrivateVault();
  const manifest = vault.manifest;
  const tbl = manifest?.tables || {};
  const sk = manifest?.syncKeys || {};
  const bkt = manifest?.buckets || {};
  const lk = manifest?.leaderKeys || {};
  const ownerName = vault.ownerName || 'ADMIN';
  const targetName = vault.targetName || 'USER';
  const isPartner = Boolean(vault.authorized && vault.role === 'target' && manifest);
  const isOwner = Boolean(vault.authorized && vault.role === 'owner' && manifest);
  const isReceiver = isPartner || isOwner;
  const myMissionCloudKey = isOwner ? CLOUD_REVERSE_MISSION_KEY : CLOUD_ACTIVE_MISSION_KEY;
  const myPhotoCloudKey = isOwner ? CLOUD_REVERSE_MISSION_PHOTO_KEY : CLOUD_ACTIVE_MISSION_PHOTO_KEY;

  const [fallbackTemplates, setFallbackTemplates] = useState([]);
  const [quickReplies, setQuickReplies] = useState(NEUTRAL_QUICK_REPLIES);

  useEffect(() => {
    if (!isPartner) return;
    let alive = true;
    fetchEncryptedPreset(sk.positionPresets, null).then((presets) => {
      if (!alive || !presets) return;
      if (Array.isArray(presets.templates)) setFallbackTemplates(presets.templates);
      if (Array.isArray(presets.quickReplies) && presets.quickReplies.length > 0) {
        setQuickReplies(Array.from(new Set([...NEUTRAL_QUICK_REPLIES, ...presets.quickReplies])).slice(0, 8));
      }
    });
    return () => { alive = false; };
  }, [isPartner, sk.positionPresets]);

  const [showModal, setShowModal] = useState(false);
  const [session, setSession] = useState(null);
  const [missionData, setMissionData] = useState(null);

  useEffect(() => {
    if (!missionData) {
      setQuickReplies(NEUTRAL_QUICK_REPLIES);
      return undefined;
    }
    let alive = true;
    fetchVaultMasterPack().then((pk) => {
      if (!alive || !Array.isArray(pk?.statusQuickReplies) || pk.statusQuickReplies.length === 0) return;
      setQuickReplies(Array.from(new Set([...pk.statusQuickReplies, ...NEUTRAL_QUICK_REPLIES])).slice(0, 8));
    });
    return () => { alive = false; };
  }, [missionData]);
  const [steps, setSteps] = useState([]);

  const [isAccepted, setIsAccepted] = useState(false);
  const [selectedQuickReply, setSelectedQuickReply] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [panicMode, setPanicMode] = useState(false);

  // 신규 확장 상태: 스크래치 카드 · 협상 상태 · 포인트/소원권 지갑
  const [scratchCard, setScratchCard] = useState(null);
  const [dismissedScratchId, setDismissedScratchId] = useState('');
  const [negStatusMsg, setNegStatusMsg] = useState('');
  const [negPending, setNegPending] = useState(false);
  const [wallet, setWallet] = useState({ points: 100, streak: 0, bestStreak: 0, coupons: [], redemptions: [] });
  const [showWalletDrawer, setShowWalletDrawer] = useState(false);
  const [couponNote, setCouponNote] = useState('');

  const wakeLockRef = useRef(null);
  const timerRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastSessionTimestampRef = useRef(null);
  const manuallyDismissedAtRef = useRef(null);
  const lastResolvedNegIdRef = useRef('');
  const lastMissionTsRef = useRef(0);

  const requestWakeLock = async () => {
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      }
    } catch (err) {}
  };

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  };

  const reportStatusToOwner = useCallback(async (status, quickReplyText = null) => {
    if (!supabase || !isReceiver) return;
    const nowIso = new Date().toISOString();
    try {
      if (isOwner) {
        // 역전 미션 수행자(정신동) -> 모하나 제어센터로 상태 & 빠른 응답 기록
        const { data: revRow } = await supabase.from('private_sync_store').select('payload').eq('key', CLOUD_REVERSE_MISSION_KEY).maybeSingle();
        if (revRow?.payload) {
          const obj = JSON.parse(decryptSecret(revRow.payload));
          await supabase.from('private_sync_store').upsert([{
            key: CLOUD_REVERSE_MISSION_KEY,
            payload: encryptSecret(JSON.stringify({
              ...obj,
              step_status: status === 'read' ? (obj.step_status || 'reading') : status,
              ...(quickReplyText ? { last_quick_reply: quickReplyText } : {}),
              updated_at: nowIso
            }))
          }], { onConflict: 'key' });
        }
        if (quickReplyText && sk.pulse) {
          await supabase.from('private_sync_store').upsert([{
            key: sk.pulse,
            payload: encryptSecret(JSON.stringify({
              sender: ownerName,
              message: `[${ownerName} 응답] ${quickReplyText}`,
              temp: 39.8,
              timestamp: Date.now()
            }))
          }], { onConflict: 'key' });
        }
        return;
      }

      const updatePayload = {
        partner_status: status,
        updated_at: nowIso
      };
      if (quickReplyText) {
        updatePayload.partner_quick_reply = encryptSecret(quickReplyText);
        await supabase.from('private_sync_store').upsert([{
          key: sk.pulse,
          payload: encryptSecret(JSON.stringify({
            sender: targetName,
            message: `[${targetName} 응답] ${quickReplyText}`,
            temp: 39.8,
            timestamp: Date.now()
          }))
        }], { onConflict: 'key' });
      }
      if (tbl.missionStatus) {
        await supabase
          .from(tbl.missionStatus)
          .upsert({ id: 1, ...updatePayload }, { onConflict: 'id' });
      }
    } catch (e) {}
  }, [isReceiver, isOwner, sk.pulse, tbl.missionStatus, targetName, ownerName]);

  // 스크래치 · 협상 · 지갑 실시간 동기화
  const syncExtraStores = useCallback(async () => {
    if (!isPartner) return;
    const [w, sc, neg] = await Promise.all([
      fetchRewardWallet(),
      fetchScratchCard(),
      fetchMissionNegotiation()
    ]);
    if (w) setWallet(w);
    const scTargetOk = isTargetNameMatched(sc?.targetUser, vault.userName, vault.targetName);
    if (sc && sc.active && scTargetOk && sc.id !== dismissedScratchId) {
      setScratchCard(sc);
    } else if (!sc || !sc.active) {
      setScratchCard(null);
    }

    if (neg && neg.id && neg.status && neg.status !== 'pending' && lastResolvedNegIdRef.current !== `${neg.id}_${neg.status}`) {
      lastResolvedNegIdRef.current = `${neg.id}_${neg.status}`;
      setNegPending(false);
      if (neg.status === 'approved' && neg.type === 'extend_60s') {
        setTimeLeft((prev) => (prev !== null ? prev + 60 : 120));
        setNegStatusMsg('⏱️ +60초 연장이 승인되었습니다!');
        if (navigator.vibrate) try { navigator.vibrate([60, 50, 120]); } catch (_) {}
      } else if (neg.status === 'approved' && neg.type === 'skip_pass') {
        setNegStatusMsg('🛡️ 면제권 스킵이 승인되었습니다!');
      } else if (neg.status === 'rejected') {
        setNegStatusMsg('✕ 요청이 거절되었습니다. 제한시간 내에 완료하세요!');
        if (navigator.vibrate) try { navigator.vibrate([180, 80, 180]); } catch (_) {}
      }
      setTimeout(() => setNegStatusMsg(''), 4000);
    }
  }, [isPartner, dismissedScratchId]);

  // 활성 세션 실시간 동기화 (양방향: 파트너는 정방향 미션, OWNER는 모하나 역전 미션 수신)
  const fetchSessionData = useCallback(async (forceOpen = false) => {
    if (!supabase || !isReceiver) return;
    try {
      const [{ data: legacySession }, { data: cloudRow }] = await Promise.all([
        (isPartner && tbl.missionSession)
          ? supabase.from(tbl.missionSession).select('*').eq('id', 1).maybeSingle()
          : Promise.resolve({ data: null }),
        supabase.from('private_sync_store').select('payload').eq('key', myMissionCloudKey).maybeSingle()
      ]);

      let cloudSnap = null;
      if (cloudRow?.payload) {
        try {
          cloudSnap = JSON.parse(decryptSecret(cloudRow.payload));
        } catch (_) {}
      }

      if (isPartner && cloudSnap && !isTargetNameMatched(cloudSnap.targetUser, vault.userName, vault.targetName)) {
        cloudSnap = null;
      }
      if (isOwner && cloudSnap && !cloudSnap.fromPartnerConsole) {
        cloudSnap = null;
      }

      const legacyTs = legacySession?.updated_at ? new Date(legacySession.updated_at).getTime() : 0;
      const cloudTs = Math.max(
        cloudSnap?.updated_at ? new Date(cloudSnap.updated_at).getTime() : 0,
        Number(cloudSnap?.dispatchedAt) || 0,
        Number(cloudSnap?.revokedAt) || 0
      );
      const useCloudPrimary = Boolean(cloudSnap && (isOwner || cloudTs >= legacyTs));
      const sessionData = useCloudPrimary ? cloudSnap : (legacySession || cloudSnap);
      const effectiveTs = Math.max(legacyTs, cloudTs);

      if (!sessionData || !sessionData.is_active) {
        // 직전 회수(오래된 타임스탬프)가 방금 뜬 강제 페널티 팝업을 닫아버리지 못하도록 방어!
        if (effectiveTs > 0 && lastMissionTsRef.current > effectiveTs + 200) {
          return;
        }
        setShowModal(false);
        setPanicMode(false);
        setSession(null);
        setIsAccepted(false);
        setTimeLeft(null);
        setNegPending(false);
        lastSessionTimestampRef.current = null;
        manuallyDismissedAtRef.current = null;
        releaseWakeLock();
        return;
      }
      if (effectiveTs > lastMissionTsRef.current) lastMissionTsRef.current = effectiveTs;

      if (sessionData.expires_at) {
        const expTime = new Date(sessionData.expires_at).getTime();
        if (expTime > 0 && expTime + (10 * 60 * 1000) < Date.now()) {
          setShowModal(false);
          setSession(null);
          return;
        }
      }

      const sessionStamp = `${sessionData.current_mission_id}_${sessionData.step_status}_${sessionData.current_step_order}_${sessionData.updated_at || sessionData.dispatchedAt || ''}`;
      if (lastSessionTimestampRef.current !== sessionStamp) {
        lastSessionTimestampRef.current = sessionStamp;
        if (sessionData.step_status === 'reading') {
          setIsAccepted(false);
          setTimeLeft(null);
          setNegPending(false);
          setPanicMode(false);
          manuallyDismissedAtRef.current = null;
        }
      }

      const currentMissionId = parseMissionIdFromDb(sessionData.current_mission_id || sessionData.id);
      const embeddedMission = cloudSnap?.mission && cloudSnap.is_active ? cloudSnap.mission : null;
      let templatePayload = embeddedMission || fallbackTemplates.find(t => t.id === currentMissionId) || fallbackTemplates[0] || {
        id: currentMissionId, leader_type: lk.primary, title: '안내 항목', space: '', leader_guide: '', partner_mission: '', time_limit_sec: 120, steps: [], penalty: { title: '', description: '' }
      };

      if (!embeddedMission && tbl.missionTemplates) {
        try {
          const { data: mData } = await supabase
            .from(tbl.missionTemplates)
            .select('*')
            .eq('id', currentMissionId)
            .maybeSingle();

          if (mData) {
            templatePayload = {
              ...templatePayload,
              ...mData,
              title: decryptSecret(mData.title) || templatePayload.title,
              space: decryptSecret(mData.space) || templatePayload.space,
              leader_guide: decryptSecret(mData.leader_guide) || templatePayload.leader_guide,
              partner_mission: decryptSecret(mData.partner_mission) || templatePayload.partner_mission,
              reference_image_url: mData.reference_image_url ? decryptSecret(mData.reference_image_url) : templatePayload.reference_image_url
            };
          }
        } catch (e) {}
      }

      let decryptedSteps = Array.isArray(embeddedMission?.steps) && embeddedMission.steps.length > 0
        ? embeddedMission.steps
        : [];
      if (decryptedSteps.length === 0 && tbl.missionSteps) {
        try {
          const { data: sData } = await supabase
            .from(tbl.missionSteps)
            .select('*')
            .eq('mission_id', currentMissionId)
            .order('step_order', { ascending: true });

          if (sData && sData.length > 0) {
            decryptedSteps = sData.map(s => ({ ...s, instruction: decryptSecret(s.instruction) }));
          }
        } catch (e) {}
      }

      if (decryptedSteps.length === 0) {
        decryptedSteps = templatePayload.steps || [
          { id: 999, step_order: 1, instruction: '지시에 따라 준비하세요.', requires_photo_auth: false }
        ];
      }

      let penaltyPayload = embeddedMission?.penalty || templatePayload.penalty || { title: '추가 안내', description: '지정된 항목을 확인하세요.' };
      if (!embeddedMission?.penalty?.title && tbl.penalty) {
        try {
          const { data: pData } = await supabase
            .from(tbl.penalty)
            .select('*')
            .eq('mission_id', currentMissionId)
            .maybeSingle();

          if (pData) {
            penaltyPayload = {
              title: decryptSecret(pData.title),
              description: decryptSecret(pData.description)
            };
          }
        } catch (e) {}
      }

      setSession(sessionData);
      setMissionData({
        ...templatePayload,
        title: decryptSecret(templatePayload.title),
        space: decryptSecret(templatePayload.space),
        leader_guide: decryptSecret(templatePayload.leader_guide),
        partner_mission: decryptSecret(templatePayload.partner_mission),
        reference_image_url: templatePayload.reference_image_url ? decryptSecret(templatePayload.reference_image_url) : '',
        time_limit_sec: templatePayload.time_limit_sec || 120,
        penalty: penaltyPayload
      });
      setSteps(decryptedSteps);

      if (forceOpen || !manuallyDismissedAtRef.current) {
        setShowModal(true);
        requestWakeLock();
      }

      if (sessionData.step_status === 'reading' || sessionData.step_status === 'idle') {
        reportStatusToOwner('read');
      } else if (sessionData.step_status === 'acting') {
        setIsAccepted(true);
      }
    } catch (e) {
      console.error("[StatusOverlay] Sync Error:", e);
    }
  }, [isReceiver, isPartner, isOwner, myMissionCloudKey, vault.userName, vault.targetName, reportStatusToOwner, fallbackTemplates, tbl.missionSession, tbl.missionTemplates, tbl.missionSteps, tbl.penalty, lk.primary]);

  useEffect(() => {
    if (!isReceiver) return undefined;

    fetchSessionData();
    if (isPartner) syncExtraStores();

    const handleTriggerEvent = () => {
      setPanicMode(false);
      manuallyDismissedAtRef.current = null;
      fetchSessionData(true);
      if (isPartner) syncExtraStores();
    };

    const handleLiveMissionBroadcast = (ev) => {
      const snap = ev?.detail;
      if (!snap) return;
      if (isOwner && !snap.fromPartnerConsole) return;
      if (isPartner && snap.fromPartnerConsole) return;

      const snapTs = Math.max(
        Number(snap.dispatchedAt) || 0,
        Number(snap.revokedAt) || 0,
        snap.updated_at ? new Date(snap.updated_at).getTime() : 0
      );

      if (!snap.is_active) {
        // 더 최신 미션(예: 임의 회수 페널티)이 이미 떠 있으면 오래된 회수 브로드캐스트 무시!
        if (snapTs > 0 && lastMissionTsRef.current > snapTs + 150) return;
        setShowModal(false);
        setPanicMode(false);
        setSession(null);
        setIsAccepted(false);
        setTimeLeft(null);
        lastSessionTimestampRef.current = null;
        manuallyDismissedAtRef.current = null;
        releaseWakeLock();
        return;
      }
      if (snapTs > lastMissionTsRef.current) lastMissionTsRef.current = snapTs;
      setPanicMode(false);
      manuallyDismissedAtRef.current = null;
      if (snap.mission) {
        setSession(snap);
        setMissionData({
          ...snap.mission,
          title: decryptSecret(snap.mission.title),
          space: decryptSecret(snap.mission.space),
          leader_guide: decryptSecret(snap.mission.leader_guide),
          partner_mission: decryptSecret(snap.mission.partner_mission),
          reference_image_url: snap.mission.reference_image_url ? decryptSecret(snap.mission.reference_image_url) : '',
          time_limit_sec: snap.mission.time_limit_sec || 120,
          penalty: snap.mission.penalty || { title: '추가 안내', description: '지정된 항목을 확인하세요.' }
        });
        setSteps(
          Array.isArray(snap.mission.steps) && snap.mission.steps.length > 0
            ? snap.mission.steps
            : [{ id: 1, step_order: 1, instruction: '지시에 따라 준비하세요.', requires_photo_auth: false }]
        );
        if (snap.step_status === 'reading') {
          setIsAccepted(false);
          setTimeLeft(null);
          setNegPending(false);
        }
        setShowModal(true);
        requestWakeLock();
        if (navigator.vibrate) try { navigator.vibrate([120, 80, 200]); } catch (_) {}
      } else {
        fetchSessionData(true);
      }
    };

    const handleLiveScratchBroadcast = (ev) => {
      const card = ev?.detail;
      if (!card || !card.active) {
        setScratchCard(null);
        return;
      }
      setPanicMode(false);
      setScratchCard(card);
      if (navigator.vibrate) try { navigator.vibrate([100, 60, 180]); } catch (_) {}
    };

    window.addEventListener('gtc_sys_open_overlay', handleTriggerEvent);
    window.addEventListener('gtc_sys_live_mission_payload', handleLiveMissionBroadcast);
    window.addEventListener('gtc_sys_live_scratch_payload', handleLiveScratchBroadcast);

    // Broadcast가 0.1초 즉시 반영 + 오프라인/백그라운드 복귀 대비 6초 백업 폴링
    const pollingTimer = setInterval(() => {
      if (document.hidden) return;
      fetchSessionData(false);
      syncExtraStores();
    }, 6000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        const policy = getVaultSecurityPolicy();
        if (policy.autoDisguiseChatOnHide || policy.autoLockOnHide) {
          setPanicMode(true);
          setScratchCard(null);
          releaseWakeLock();
        }
      } else if (document.visibilityState === 'visible') {
        fetchSessionData(false);
        syncExtraStores();
      }
    };
    const handleVaultHidden = () => {
      const policy = getVaultSecurityPolicy();
      if (policy.autoDisguiseChatOnHide || policy.autoLockOnHide) {
        setPanicMode(true);
        setScratchCard(null);
        releaseWakeLock();
      }
    };
    const unsubKill = subscribeRemoteKillSwitch(() => {
      setPanicMode(true);
      setScratchCard(null);
      manuallyDismissedAtRef.current = Date.now();
      setShowModal(false);
      releaseWakeLock();
    });
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('vault:visibility-hidden', handleVaultHidden);
    window.addEventListener('focus', handleVisibility);

    const subChannel = supabase.channel(`gtc_overlay_stream_v3_${isOwner ? 'owner' : 'partner'}`);
    if (isPartner && tbl.missionSession) {
      subChannel.on('postgres_changes', { event: '*', schema: 'public', table: tbl.missionSession }, (payload) => {
        if (payload.eventType === 'DELETE' || (payload.new && payload.new.is_active === false)) {
          const rowTs = payload.new?.updated_at ? new Date(payload.new.updated_at).getTime() : 0;
          if (rowTs > 0 && lastMissionTsRef.current > rowTs + 150) return;
          fetchSessionData(false);
        } else {
          setPanicMode(false);
          manuallyDismissedAtRef.current = null;
          fetchSessionData(true);
        }
      });
    }
    subChannel
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store' }, (payload) => {
        const k = payload.new?.key;
        if (k === myMissionCloudKey) {
          setPanicMode(false);
          manuallyDismissedAtRef.current = null;
          fetchSessionData(true);
        } else if (isPartner && (k === CLOUD_SCRATCH_KEY || k === CLOUD_NEGOTIATION_KEY || k === CLOUD_WALLET_KEY)) {
          if (k === CLOUD_SCRATCH_KEY) setPanicMode(false);
          syncExtraStores();
        }
      })
      .subscribe();

    return () => {
      unsubKill();
      window.removeEventListener('gtc_sys_open_overlay', handleTriggerEvent);
      window.removeEventListener('gtc_sys_live_mission_payload', handleLiveMissionBroadcast);
      window.removeEventListener('gtc_sys_live_scratch_payload', handleLiveScratchBroadcast);
      clearInterval(pollingTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('vault:visibility-hidden', handleVaultHidden);
      window.removeEventListener('focus', handleVisibility);
      supabase.removeChannel(subChannel);
      releaseWakeLock();
    };
  }, [isReceiver, isPartner, isOwner, myMissionCloudKey, fetchSessionData, syncExtraStores, tbl.missionSession]);

  // 카운트다운 타이머
  useEffect(() => {
    if (timeLeft !== null && timeLeft > 0 && session?.step_status !== 'completed' && session?.step_status !== 'failed') {
      if (timeLeft <= 10 && navigator.vibrate) try { navigator.vibrate(80); } catch (e) {}
      timerRef.current = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0 && session?.step_status !== 'completed' && session?.step_status !== 'failed') {
      handleTimeOver();
    }
    return () => clearTimeout(timerRef.current);
  }, [timeLeft, session]);

  const handleTimeOver = async () => {
    if (!session || session.step_status === 'failed') return;
    try {
      await supabase
        .from(tbl.missionSession)
        .update({ step_status: 'failed', updated_at: new Date().toISOString() })
        .eq('id', 1);
      if (navigator.vibrate) try { navigator.vibrate([300, 100, 300, 100, 500]); } catch (e) {}
    } catch (e) {}
  };

  const handleAcceptMission = async () => {
    setIsAccepted(true);
    const limit = missionData?.time_limit_sec || 120;
    setTimeLeft(limit);
    reportStatusToOwner('acting', selectedQuickReply || '미션을 확인하고 즉시 수행을 시작했습니다.');
    if (isPartner) {
      window.dispatchEvent(new CustomEvent('gtc_partner_confirmed_mission', { detail: { title: missionData?.title || '프리셋 미션' } }));
    }
    const nowIso = new Date().toISOString();
    if (supabase) {
      if (isPartner && tbl.missionSession) {
        await supabase.from(tbl.missionSession).update({ step_status: 'acting', updated_at: nowIso }).eq('id', 1);
      }
      try {
        const { data: cmRow } = await supabase.from('private_sync_store').select('payload').eq('key', myMissionCloudKey).maybeSingle();
        if (cmRow?.payload) {
          const cmObj = JSON.parse(decryptSecret(cmRow.payload));
          await supabase.from('private_sync_store').upsert([{
            key: myMissionCloudKey,
            payload: encryptSecret(JSON.stringify({ ...cmObj, step_status: 'acting', updated_at: nowIso }))
          }], { onConflict: 'key' });
        }
      } catch (_) {}
    }
    if (navigator.vibrate) try { navigator.vibrate([120, 80, 250, 80, 400]); } catch (e) {}
  };

  // 타이머 연장(+60초) / 면제권 스킵 협상 요청
  const handleRequestNegotiation = async (type) => {
    if (type === 'skip_pass' && (Number(wallet.points) || 0) < 80) {
      setNegStatusMsg('면제권 스킵에는 80P가 필요합니다.');
      setTimeout(() => setNegStatusMsg(''), 2500);
      return;
    }
    setNegPending(true);
    const reqObj = {
      id: `neg_${Date.now()}`,
      type,
      status: 'pending',
      note: type === 'skip_pass' ? '이번 한 번만 면제권 쓸게... 봐줘!' : '조금만 더 시간 줘! (+60초 요청)',
      ts: Date.now()
    };
    await saveMissionNegotiation(reqObj);
    await reportStatusToOwner('acting', reqObj.note);
    setNegStatusMsg(type === 'skip_pass' ? '🛡️ 면제권 스킵 승인 대기 중...' : '⏱️ +60초 연장 승인 대기 중...');
  };

  // 스크래치 복권 완료
  const handleCompleteScratch = async (card) => {
    setDismissedScratchId(card.id);
    setScratchCard(null);
    await saveScratchCard({ ...card, active: false, completedAt: new Date().toISOString() });
    const nextW = await awardMissionPoints(Number(card.rewardPoints) || 40, { won: true });
    setWallet(nextW);
    await appendMissionHistory({
      title: `🎟️ [스크래치] ${card.title}`,
      space: '스크래치 복권',
      leader: 'primary',
      status: 'completed',
      pointsDelta: Number(card.rewardPoints) || 40
    });
    await reportStatusToOwner('acting', `🎟️ 스크래치 복권 [${card.title}] 확인 및 수락 완료!`);
  };

  // 파트너 쿠폰(소원권) 사용 요청
  const handleRedeemCoupon = async (cp) => {
    if ((Number(wallet.points) || 0) < cp.cost) return alert(`포인트가 부족합니다 (필요: ${cp.cost}P / 보유: ${wallet.points}P).`);
    if (!window.confirm(`[${cp.title}] 쿠폰을 ${cp.cost}P로 사용 요청하시겠습니까?`)) return;
    const red = {
      id: `red_${Date.now()}`,
      couponId: cp.id,
      couponTitle: cp.title,
      cost: cp.cost,
      note: couponNote.trim(),
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    const nextW = {
      ...wallet,
      points: Math.max(0, (Number(wallet.points) || 0) - cp.cost),
      redemptions: [red, ...(wallet.redemptions || [])].slice(0, 30)
    };
    setWallet(nextW);
    setCouponNote('');
    await saveRewardWallet(nextW);
    await reportStatusToOwner('acting', `🎁 [${cp.title}] 쿠폰 사용 요청! ${red.note ? `(${red.note})` : ''}`);
    alert(`🎁 [${cp.title}] 사용 요청을 ${ownerName}에게 보냈습니다!`);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !session) return;
    setIsUploading(true);
    try {
      // 모든 기기(iOS HEIC/고해상도 포함)에서 100% 정상 표시되도록 JPEG Data URL로 변환 후 AES-256 암호화 저장
      const dataUrl = await compressAuthPhotoToDataUrl(file, 1024, 0.80);
      const encDataUrl = encryptSecret(dataUrl);
      const nowTs = Date.now();
      const nowIso = new Date(nowTs).toISOString();

      const { error: photoErr } = await supabase.from('private_sync_store').upsert([{
        key: myPhotoCloudKey,
        payload: encDataUrl
      }], { onConflict: 'key' });
      if (photoErr) throw photoErr;

      if (isPartner && tbl.missionSession) {
        await supabase.from(tbl.missionSession).update({
          step_status: 'pending_approval',
          auth_photo_url: null,
          updated_at: nowIso
        }).eq('id', 1);
      }
      try {
        const { data: cmRow } = await supabase.from('private_sync_store').select('payload').eq('key', myMissionCloudKey).maybeSingle();
        if (cmRow?.payload) {
          const cmObj = JSON.parse(decryptSecret(cmRow.payload));
          await supabase.from('private_sync_store').upsert([{
            key: myMissionCloudKey,
            payload: encryptSecret(JSON.stringify({
              ...cmObj,
              step_status: 'pending_approval',
              auth_photo_store_key: myPhotoCloudKey,
              auth_photo_url: null,
              updated_at: nowIso
            }))
          }], { onConflict: 'key' });
        }
      } catch (_) {}

      setSession((prev) => (prev ? { ...prev, step_status: 'pending_approval', auth_photo_store_key: myPhotoCloudKey, updated_at: nowIso } : prev));
      await reportStatusToOwner('pending_approval', '📸 인증샷을 암호화 전송했습니다.');
      if (navigator.vibrate) try { navigator.vibrate([60, 50, 120]); } catch (_) {}
    } catch (err) {
      alert('사진 암호화 전송에 실패했습니다. 다시 시도해 주세요: ' + (err?.message || String(err)));
    } finally {
      setIsUploading(false);
    }
  };

  const handleNextStepWithoutAuth = async () => {
    if (!session || !steps) return;
    const isLastStep = session.current_step_order >= steps.length;
    const nextSt = isLastStep ? 'completed' : 'acting';
    const nextOrd = isLastStep ? session.current_step_order : session.current_step_order + 1;
    const nowIso = new Date().toISOString();
    if (isPartner && tbl.missionSession) {
      await supabase.from(tbl.missionSession).update({
        step_status: nextSt,
        current_step_order: nextOrd,
        updated_at: nowIso
      }).eq('id', 1);
    }
    try {
      const { data: cmRow } = await supabase.from('private_sync_store').select('payload').eq('key', myMissionCloudKey).maybeSingle();
      if (cmRow?.payload) {
        const cmObj = JSON.parse(decryptSecret(cmRow.payload));
        await supabase.from('private_sync_store').upsert([{
          key: myMissionCloudKey,
          payload: encryptSecret(JSON.stringify({ ...cmObj, step_status: nextSt, current_step_order: nextOrd, updated_at: nowIso }))
        }], { onConflict: 'key' });
      }
    } catch (_) {}
    setSession((prev) => (prev ? { ...prev, step_status: nextSt, current_step_order: nextOrd, updated_at: nowIso } : prev));

    if (isLastStep) {
      const nextW = await awardMissionPoints(35, { won: true });
      setWallet(nextW);
      await appendMissionHistory({
        title: missionData?.title || '미션',
        space: missionData?.space || '',
        leader: missionData?.leader_type === lk.secondary ? 'secondary' : 'primary',
        status: 'completed',
        pointsDelta: 35
      });
    }
  };

  const handleSendQuickReply = (replyText) => {
    setSelectedQuickReply(replyText);
    reportStatusToOwner(isAccepted ? 'acting' : 'read', replyText);
    if (navigator.vibrate) try { navigator.vibrate(50); } catch (e) {}
  };

  if (!isReceiver) return null;

  // 스크래치 복권이 활성 상태이고 미션 모달이 닫혀 있어도 독립 팝업 표시
  const portalWrap = (node) => (typeof document !== 'undefined' ? createPortal(node, document.body) : node);

  if (scratchCard && scratchCard.active && !panicMode) {
    return portalWrap(
      <ScratchCardModal
        card={scratchCard}
        ownerName={ownerName}
        onComplete={handleCompleteScratch}
        onDismiss={() => {
          setDismissedScratchId(scratchCard.id);
          setScratchCard(null);
        }}
      />
    );
  }

  if (!showModal || !session || !missionData) {
    return null;
  }

  const isPrimaryLeader = missionData.leader_type === lk.primary;
  const currentStep = steps.find(s => s.step_order === session.current_step_order) || steps[0];
  const isFailed = session.step_status === 'failed';
  const isCompleted = session.step_status === 'completed';
  const isPending = session.step_status === 'pending_approval';

  if (panicMode) {
    return portalWrap(
      <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/90 backdrop-blur-2xl select-none animate-fade-in font-sans text-xs">
        <div className="w-full max-w-[380px] rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 text-zinc-800 dark:text-zinc-200 shadow-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-1.5">
              <span>📖</span> 오늘의 말씀 묵상 일지
            </span>
            <button onClick={() => setPanicMode(false)} className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-500 font-mono text-[10px] cursor-pointer">
              확인 (복귀)
            </button>
          </div>
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 space-y-1">
            <span className="font-bold text-[11px] text-emerald-800 dark:text-emerald-300 block">시편 23편 1-2절</span>
            <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              "여호와는 나의 목자시니 내게 부족함이 없으리로다 그가 나를 푸른 풀밭에 누이시며 쉴 만한 물 가로 인도하시는도다"
            </p>
          </div>
          <button
            onClick={() => {
              setPanicMode(false);
              manuallyDismissedAtRef.current = Date.now();
              setShowModal(false);
              releaseWakeLock();
            }}
            className="w-full py-2.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 rounded-xl font-bold text-xs cursor-pointer"
          >
            묵상 닫기
          </button>
        </div>
      </div>
    );
  }

  if (isFailed) {
    const penalty = missionData.penalty;
    return portalWrap(
      <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center p-6 bg-red-950/95 backdrop-blur-3xl animate-fade-in select-none">
        <h1 className="text-4xl font-black text-red-500 mb-2 animate-pulse">TIME OVER</h1>
        <p className="text-red-300 font-bold mb-8">제한 시간 초과 · 페널티 확정</p>
        <div className="w-full max-w-sm bg-black/70 border border-red-600/60 rounded-2xl p-6 shadow-[0_0_50px_rgba(220,38,38,0.5)]">
          <h2 className="text-red-400 font-black text-lg mb-3">🔥 수치 페널티 안내</h2>
          {penalty && (penalty.title || penalty.description) ? (
            <>
              <p className="text-white font-bold text-base bg-red-900/50 p-3 rounded-xl border border-red-500/40 mb-3">{penalty.title}</p>
              <p className="text-red-200 leading-relaxed text-sm whitespace-pre-wrap">{penalty.description}</p>
            </>
          ) : (
            <p className="text-red-200 text-sm leading-relaxed">추가 안내를 확인해 주세요.</p>
          )}
          <button
            onClick={() => {
              manuallyDismissedAtRef.current = Date.now();
              setShowModal(false);
              releaseWakeLock();
            }}
            className="w-full mt-5 py-3 bg-red-700 hover:bg-red-600 text-white font-black rounded-xl text-xs cursor-pointer"
          >
            페널티 확인 및 닫기
          </button>
        </div>
      </div>
    );
  }

  if (isCompleted) {
    return portalWrap(
      <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center p-6 bg-emerald-950/95 backdrop-blur-3xl animate-fade-in select-none">
        <h1 className="text-4xl font-black text-emerald-400 mb-2">COMPLETE</h1>
        <p className="text-emerald-200 font-bold mb-2">모든 단계 수행 완료!</p>
        <p className="text-amber-300 font-mono font-black text-sm mb-8">💎 보유 포인트 {wallet.points}P · 🔥 {wallet.streak}연승</p>
        <button
          onClick={() => {
            manuallyDismissedAtRef.current = Date.now();
            setShowModal(false);
            releaseWakeLock();
          }}
          className="px-8 py-3.5 bg-emerald-600 text-white font-black rounded-xl hover:bg-emerald-500 shadow-lg cursor-pointer"
        >
          창 닫기
        </button>
      </div>
    );
  }

  return portalWrap(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl animate-fade-in select-none font-sans text-xs">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[90vw] max-w-[420px] h-[300px] rounded-full bg-rose-600/25 blur-[100px] animate-pulse" />
      </div>

      <div className="relative w-full max-w-[410px] h-[88dvh] max-h-[760px] rounded-[28px] bg-gradient-to-b from-[#160408] via-[#0A0204] to-[#050102] border-2 border-rose-600 shadow-[0_0_60px_rgba(244,63,94,0.6)] flex flex-col gap-3 animate-fade-in-up overflow-hidden">

        {/* 상단 헤더 */}
        <div className="flex items-center justify-between border-b border-rose-900/60 pb-3 p-5 shrink-0 bg-black/50 z-20 gap-2">
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] font-mono text-rose-500 font-bold tracking-widest uppercase mb-1">
              STEP {session.current_step_order} / {steps.length || 1}
            </span>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
              <span className="text-[13.5px] font-mono font-black tracking-widest text-rose-400 uppercase truncate">
                {isOwner ? `👑 ${targetName} 주인님 지령` : (isPrimaryLeader ? `${ownerName} 명령` : `${targetName} 역전`)}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowWalletDrawer((v) => !v)}
                className="px-2 py-0.5 rounded-lg bg-amber-950/70 border border-amber-500/50 text-amber-300 font-mono font-black text-[10px] cursor-pointer"
                title="포인트 & 소원권 지갑 열기"
              >
                💎 {wallet.points}P
              </button>
              <button
                onClick={() => setPanicMode(true)}
                className="px-2 py-0.5 rounded-lg bg-emerald-950/60 border border-emerald-700/60 text-emerald-300 font-bold text-[10px] cursor-pointer"
              >
                묵상
              </button>
              <button
                onClick={() => {
                  manuallyDismissedAtRef.current = Date.now();
                  setShowModal(false);
                }}
                className="px-2 py-0.5 rounded-lg bg-white/10 text-zinc-300 font-bold text-[10px] cursor-pointer"
              >
                _
              </button>
            </div>
            {timeLeft !== null && (
              <span className={`font-mono font-black text-[11px] px-2 py-0.5 rounded ${timeLeft <= 10 ? 'bg-red-600 text-white animate-pulse' : 'bg-zinc-900 text-rose-400'}`}>
                ⏳ {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
              </span>
            )}
          </div>
        </div>

        {/* 협상 결과 토스트 */}
        {negStatusMsg && (
          <div className="mx-5 px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-[11.5px] font-black text-center">
            {negStatusMsg}
          </div>
        )}

        {/* 💎 소원권 지갑 드로어 */}
        {showWalletDrawer ? (
          <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-3 hide-scrollbar">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-black text-amber-300">💎 내 포인트 &amp; 소원권 지갑</span>
              <button onClick={() => setShowWalletDrawer(false)} className="text-[11px] text-zinc-400 hover:text-white cursor-pointer">미션으로 돌아가기</button>
            </div>
            <div className="p-3 rounded-2xl bg-black/60 border border-amber-500/30 flex items-center justify-between">
              <div>
                <div className="text-[18px] font-mono font-black text-white">💎 {wallet.points} P</div>
                <div className="text-[10.5px] text-rose-300">현재 🔥 {wallet.streak}연승 · 최고 {wallet.bestStreak}연승</div>
              </div>
            </div>
            <input
              type="text"
              value={couponNote}
              onChange={(e) => setCouponNote(e.target.value)}
              placeholder="쿠폰 사용 시 함께 보낼 요청 메모 (선택)..."
              className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-white text-[11.5px] outline-none select-text"
            />
            <div className="space-y-2">
              {(wallet.coupons || []).map((cp) => (
                <div key={cp.id} className="p-3 rounded-xl bg-black/70 border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[12px] font-black text-white">{cp.badge || '🎟️'} {cp.title}</div>
                    <p className="text-[10.5px] text-zinc-400 mt-0.5 break-keep">{cp.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={(Number(wallet.points) || 0) < cp.cost}
                    onClick={() => handleRedeemCoupon(cp)}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-white font-black text-[10.5px] shrink-0 cursor-pointer"
                  >
                    {cp.cost}P 사용
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* 미션 카드 본문 영역 */
          <div className="flex-1 relative overflow-y-auto hide-scrollbar flex flex-col px-5 pb-4">
            <div className="space-y-3.5 pb-10">
              <div className="space-y-1 mt-1">
                <h3 className="text-[18px] font-black text-white leading-tight break-keep">{missionData.title}</h3>
                <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-rose-950/90 border border-rose-600/60 text-rose-300 font-mono text-[10.5px] font-bold">
                    📍 {missionData.space}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-zinc-300 font-mono text-[10px]">
                    ⏳ 제한시간 {missionData.time_limit_sec}초
                  </span>
                </div>
              </div>

              {missionData.reference_image_url && (
                <img src={missionData.reference_image_url} alt="가이드" className="w-full rounded-2xl border border-white/10 shadow-lg object-contain bg-zinc-900" />
              )}

              {currentStep && (
                <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 shadow-md">
                  <span className="text-[10px] text-rose-400 font-black mb-1 block">현재 단계 수행 지시</span>
                  <p className="text-white text-[14px] leading-relaxed whitespace-pre-wrap font-bold">{currentStep.instruction}</p>
                </div>
              )}

              <div className="space-y-2 py-1">
                <div className="p-3.5 rounded-2xl bg-rose-950/50 border border-rose-500/60 shadow-inner">
                  <span className="text-[10.5px] font-black text-rose-300 font-mono tracking-wider block mb-1">
                    {isOwner ? `${ownerName} 직접 수행 미션` : (isPrimaryLeader ? `${targetName} 직접 미션` : `${targetName} 리드 가이드`)}
                  </span>
                  <p className="text-[13px] text-rose-100 font-black leading-relaxed whitespace-pre-wrap break-keep">
                    {isOwner ? (missionData.partner_mission || missionData.leader_guide) : (isPrimaryLeader ? missionData.partner_mission : missionData.leader_guide)}
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-black/70 border border-white/15">
                  <span className="text-[10px] font-black text-zinc-400 font-mono tracking-wider block mb-1">
                    {isPrimaryLeader ? `${ownerName} 디렉팅` : `${ownerName} 수행 항목`}
                  </span>
                  <p className="text-[11.5px] text-zinc-300 leading-relaxed whitespace-pre-wrap break-keep">
                    {isPrimaryLeader ? missionData.leader_guide : missionData.partner_mission}
                  </p>
                </div>
              </div>

              <div className="space-y-1 pt-2 border-t border-rose-950/80">
                <span className="text-[10px] font-mono text-zinc-400 block font-bold mb-1.5">
                  {isOwner ? targetName : ownerName}에게 즉시 보낼 빠른 응답:
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {quickReplies.map((reply) => (
                    <button
                      key={reply}
                      onClick={() => handleSendQuickReply(reply)}
                      className={`py-2 px-2 rounded-xl text-[10.5px] font-bold border transition-all text-center truncate cursor-pointer ${
                        selectedQuickReply === reply
                          ? 'bg-rose-600 text-white border-rose-400 shadow-sm'
                          : 'bg-black/60 border-white/10 text-zinc-400 hover:text-white hover:border-rose-900'
                      }`}
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 하단 제어 버튼 + 타이머 연장/면제권 스킵 협상 바 */}
        <div className="p-4 pb-[max(16px,env(safe-area-inset-bottom))] bg-black border-t border-white/10 shrink-0 flex flex-col gap-2 z-20">
          {isAccepted && !isPending && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={negPending}
                onClick={() => handleRequestNegotiation('extend_60s')}
                className="py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300 font-bold text-[11px] cursor-pointer disabled:opacity-45"
              >
                ⏱️ +60초 연장 요청
              </button>
              <button
                type="button"
                disabled={negPending}
                onClick={() => handleRequestNegotiation('skip_pass')}
                className="py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-rose-500/40 text-rose-300 font-bold text-[11px] cursor-pointer disabled:opacity-45"
              >
                🛡️ 면제권 스킵 (-80P)
              </button>
            </div>
          )}

          {!isAccepted ? (
            <button
              onClick={handleAcceptMission}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:opacity-90 text-white font-black text-[14px] shadow-[0_0_25px_rgba(244,63,94,0.6)] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              확인 및 수행 시작
            </button>
          ) : isPending ? (
            <div className="w-full py-3.5 text-center bg-amber-950/50 border border-amber-600/50 rounded-2xl text-amber-400 font-bold animate-pulse text-sm">
              {isOwner ? targetName : ownerName} 인증샷 컨펌 대기 중...
            </div>
          ) : currentStep?.requires_photo_auth ? (
            <label className="w-full py-4 flex items-center justify-center gap-2 rounded-2xl font-black text-sm transition-all bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_20px_rgba(225,29,72,0.6)] cursor-pointer active:scale-95">
              <IconCamera />
              {isUploading ? '암호화 전송 중...' : '인증샷 촬영 · 암호화 전송'}
              <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" disabled={isUploading} onChange={handlePhotoUpload} />
            </label>
          ) : (
            <button
              onClick={handleNextStepWithoutAuth}
              className="w-full py-4 rounded-2xl font-black text-sm transition-all cursor-pointer bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_20px_rgba(225,29,72,0.6)] active:scale-95"
            >
              현재 단계 완료
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
