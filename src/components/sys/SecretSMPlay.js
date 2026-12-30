// src/components/sys/SecretSMPlay.js
// Zero-Plaintext F12-Proof SM Command Center v3
// - 3종 필수 인증(사진 + 음성 + 영상) 완료 시에만 미션 클리어 가능
// - 미디어 저장(다운로드)은 모하나(Dom) 폰에서만 가능 · 섭(Sub) 저장 불가
// - 미션 중 언제든 1:1 시크릿 채팅(directChannel) 즉시 이동 & 복귀 연동
// - JS 번들 민감 평문 0% · Kill-Switch · ESC×2 & 우상단 3연타 위장 · 모바일 최적화

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../lib/supabase';
import { playDeckSoundFx } from './SecretPartnerLiveReceiver';
import {
  usePrivateVault,
  encVault as encryptSecret,
  decVault as decryptSecret,
  encBroadcast,
  setEncLocal,
  getEncLocal,
  getVaultSecurityPolicy,
  subscribeRemoteKillSwitch,
  appendVaultAuditLog,
  fetchRewardWallet,
  awardMissionPoints
} from '../../lib/privateVault';
import { fetchVaultMasterPack, resolvePackTokens, subscribeVaultPackUpdates } from './VaultPackLoader';

export const CLOUD_SM_SESSION_KEY = 'gtc_sm_session_v1';
export const CLOUD_SM_CONTENT_KEY = 'gtc_sm_content_pack_v1';
const SM_PROGRESS_KEY = 'gtc_sm_progress_v1';
export const CLOUD_SM_PROGRESS_KEY = 'gtc_sm_progress_cloud_v1';
const SM_NOTES_KEY = 'gtc_sm_owner_notes_v1';
const SM_PHOTO_STORE_PREFIX = 'gtc_sm_ev_photo_';

function compressSmImageToDataUrl(file, maxSide = 1024, quality = 0.80) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve('');
    reader.onload = () => {
      const raw = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(raw.startsWith('data:image/') ? raw : '');
      img.onload = () => {
        try {
          const sc = Math.min(1, maxSide / Math.max(1, img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * sc));
          c.height = Math.max(1, Math.round(img.height * sc));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality));
        } catch (_) {
          resolve(raw.startsWith('data:image/') ? raw : '');
        }
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}

function buildFallbackSmStages() {
  return [];
}

const SUB_QUICK_REPORTS = [
  '명령 확인했습니다. 바로 수행합니다.',
  '자세 잡았습니다. 대기 중입니다.',
  '3종 인증 업로드 중입니다.',
  '잠시만 기다려 주세요, 준비 중입니다.'
];

async function triggerDomMediaDownload(url, filename) {
  if (!url) return;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
  } catch (_) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export default function SecretSMPlay({
  smSession = null,
  onUpdateSmSession = null,
  liveBusChannelRef = null,
  onOpenDirectChannel = null
}) {
  const vault = usePrivateVault();
  const manifest = vault.manifest;
  const bkt = manifest?.buckets || {};
  const isSubUser = Boolean(vault.authorized && vault.role === 'owner' && manifest);
  const isDomUser = Boolean(vault.authorized && vault.role === 'target' && manifest);
  const domName = vault.targetName || 'PARTNER';
  const subName = vault.ownerName || 'OWNER';

  const [contentPack, setContentPack] = useState({
    stages: [],
    altStages: [],
    penalties: {},
    reversePenalties: {},
    surpriseMissions: [],
    rewards: [],
    slaveContract: null
  });
  const [packSourceMode, setPackSourceMode] = useState('main');
  const [domExtraTab, setDomExtraTab] = useState('surprise');
  const [packLoading, setPackLoading] = useState(true);

  const [currentStage, setCurrentStage] = useState(1);
  const [completedMissions, setCompletedMissions] = useState([]);
  const [ownerNotes, setOwnerNotes] = useState('');
  const [selectedMission, setSelectedMission] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [wallet, setWallet] = useState({ points: 0, streak: 0, bestStreak: 0, coupons: [] });

  const [domMinimized, setDomMinimized] = useState(false);
  const [subMinimized, setSubMinimized] = useState(false);
  const [panicDisguise, setPanicDisguise] = useState(false);
  const [customCmdText, setCustomCmdText] = useState('');
  const [subTimeLeft, setSubTimeLeft] = useState(null);

  // 3종 인증 업로드 상태 (사진 · 음성 · 영상)
  const [uploadingKind, setUploadingKind] = useState(''); // '' | 'photo' | 'audio' | 'video'
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [inspectPhotoUrl, setInspectPhotoUrl] = useState('');
  const [domLoadedPhoto, setDomLoadedPhoto] = useState('');

  const timerRef = useRef(null);
  const recTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recChunksRef = useRef([]);
  const wakeLockRef = useRef(null);
  const panicTapsRef = useRef([]);
  const photoInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const prevCmdTsRef = useRef(0);

  const acquireWakeLock = useCallback(async () => {
    try {
      if ('wakeLock' in navigator && !wakeLockRef.current) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      }
    } catch (_) {}
  }, []);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!vault.authorized || !supabase || !smSession?.isActive) {
      setContentPack({ stages: [], altStages: [], penalties: {}, reversePenalties: {}, surpriseMissions: [], rewards: [], slaveContract: null });
      setPackLoading(false);
      return undefined;
    }
    let alive = true;
    const applyDecryptedPack = (parsed) => {
      if (!alive || !parsed || !Array.isArray(parsed.stages)) return;
      const tokens = { '{{SUB}}': subName, '{{DOM}}': domName, '{{OWNER}}': subName, '{{TARGET}}': domName };
      setContentPack({
        stages: resolvePackTokens(parsed.stages, tokens),
        altStages: Array.isArray(parsed.altStages) ? resolvePackTokens(parsed.altStages, tokens) : [],
        penalties: parsed.penalties && typeof parsed.penalties === 'object' ? resolvePackTokens(parsed.penalties, tokens) : {},
        reversePenalties: parsed.reversePenalties && typeof parsed.reversePenalties === 'object' ? resolvePackTokens(parsed.reversePenalties, tokens) : {},
        surpriseMissions: Array.isArray(parsed.surpriseMissions) ? resolvePackTokens(parsed.surpriseMissions, tokens) : [],
        rewards: Array.isArray(parsed.rewards) ? resolvePackTokens(parsed.rewards, tokens) : [],
        slaveContract: parsed.slaveContract ? resolvePackTokens(parsed.slaveContract, tokens) : null
      });
    };
    setPackLoading(true);
    fetchVaultMasterPack()
      .then((pk) => { if (pk) applyDecryptedPack(pk); })
      .finally(() => { if (alive) setPackLoading(false); });
    const unsub = subscribeVaultPackUpdates((pk) => {
      if (pk) applyDecryptedPack(pk);
    });
    return () => { alive = false; unsub(); };
  }, [vault.authorized, smSession?.isActive, subName, domName]);

  useEffect(() => {
    if (!smSession) return;
    if (typeof smSession.stage === 'number' && smSession.stage >= 1) {
      setCurrentStage(smSession.stage);
    }
    if (Array.isArray(smSession.completedMissions)) {
      setCompletedMissions(smSession.completedMissions);
    }
    const cmdTs = smSession.activeCommand?.dispatchedAt || 0;
    if (isSubUser && cmdTs && cmdTs !== prevCmdTsRef.current) {
      prevCmdTsRef.current = cmdTs;
      setPanicDisguise(false);
      setSubMinimized(false);
      playDeckSoundFx(smSession.activeCommand?.isPenalty ? 'alert' : 'chime', 0.24);
      if (navigator.vibrate) try { navigator.vibrate([100, 60, 180]); } catch (_) {}
    }
  }, [smSession, isSubUser]);

  const activeCmdId = smSession?.activeCommand?.dispatchedAt || 0;
  const activeCmdLimit = smSession?.activeCommand?.timeLimit || 0;
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (!isSubUser || !activeCmdId || !activeCmdLimit) {
      setSubTimeLeft(null);
      return undefined;
    }
    const elapsed = Math.floor((Date.now() - activeCmdId) / 1000);
    const initialRemain = Math.max(0, activeCmdLimit - elapsed);
    setSubTimeLeft(initialRemain);
    if (initialRemain <= 0) return undefined;
    timerRef.current = setInterval(() => {
      setSubTimeLeft((prev) => {
        if (prev === null || prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isSubUser, activeCmdId, activeCmdLimit]);

  const pushSessionPatch = useCallback(async (patch) => {
    const next = {
      ...(smSession || {}),
      ...patch,
      updatedAt: Date.now()
    };
    if (typeof onUpdateSmSession === 'function') {
      await onUpdateSmSession(next);
      return true;
    }
    if (!supabase) return false;
    try {
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_SM_SESSION_KEY,
        payload: encryptSecret(JSON.stringify(next))
      }], { onConflict: 'key' });
      if (liveBusChannelRef?.current) {
        liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_sm_live',
          payload: encBroadcast(next)
        }).catch(() => {});
      }
      return true;
    } catch (_) {
      return false;
    }
  }, [smSession, onUpdateSmSession, liveBusChannelRef]);

  const saveProgress = useCallback(async (stage, completed, extra = {}) => {
    const payload = {
      stage: Math.max(1, Number(stage) || 1),
      completed: Array.isArray(completed) ? completed : [],
      completedMissions: Array.isArray(completed) ? completed : [],
      updatedAt: Date.now(),
      ...extra
    };
    setEncLocal(SM_PROGRESS_KEY, payload, true);
    if (supabase) {
      try {
        await supabase.from('private_sync_store').upsert([{
          key: CLOUD_SM_PROGRESS_KEY,
          payload: encryptSecret(JSON.stringify(payload))
        }], { onConflict: 'key' });
      } catch (_) {}
    }
  }, []);

  const handleCornerStealthTap = () => {
    const now = Date.now();
    panicTapsRef.current = [...panicTapsRef.current.filter((t) => now - t < 750), now];
    if (panicTapsRef.current.length >= 3) {
      panicTapsRef.current = [];
      setPanicDisguise(true);
    }
  };

  const handleJumpToSecretChat = () => {
    if (isSubUser) setSubMinimized(true);
    if (isDomUser) setDomMinimized(true);
    if (typeof onOpenDirectChannel === 'function') onOpenDirectChannel();
  };

  if (!smSession || !smSession.isActive) return null;

  if (panicDisguise) {
    return createPortal(
      <div className="fixed inset-0 z-[100048] flex items-center justify-center p-4 bg-black/90 backdrop-blur-2xl select-none font-sans text-xs">
        <div className="w-full max-w-[380px] rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 text-zinc-800 dark:text-zinc-200 shadow-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-1.5">
              <span>📖</span> 오늘의 말씀 묵상 일지
            </span>
            <button
              type="button"
              onClick={() => setPanicDisguise(false)}
              className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-mono text-[10px] cursor-pointer"
            >
              복귀
            </button>
          </div>
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 space-y-1">
            <span className="font-bold text-[11px] text-emerald-800 dark:text-emerald-300 block">시편 23편 1-2절</span>
            <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              &ldquo;여호와는 나의 목자시니 내게 부족함이 없으리로다 그가 나를 푸른 풀밭에 누이시며 쉴 만한 물 가로 인도하시는도다&rdquo;
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPanicDisguise(false);
              if (isSubUser) setSubMinimized(true);
              if (isDomUser) setDomMinimized(true);
            }}
            className="w-full py-2.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 rounded-xl font-bold text-xs cursor-pointer"
          >
            묵상 닫기
          </button>
        </div>
      </div>,
      document.body
    );
  }

  const rawPhase = smSession.phase || 'dispatched';
  const phase = rawPhase === 'playing' ? 'active' : rawPhase;
  const altStagesList = Array.isArray(contentPack.altStages) ? contentPack.altStages : [];
  const stagesList = (packSourceMode === 'alt' && altStagesList.length > 0)
    ? altStagesList
    : (Array.isArray(contentPack.stages) && contentPack.stages.length > 0 ? contentPack.stages : buildFallbackSmStages());
  const penaltiesMap = contentPack.penalties || {};
  const reversePenaltiesMap = contentPack.reversePenalties || {};
  const surpriseList = Array.isArray(contentPack.surpriseMissions) ? contentPack.surpriseMissions : [];
  const rewardsList = Array.isArray(contentPack.rewards) ? contentPack.rewards : [];
  const slaveContractObj = contentPack.slaveContract || null;
  const maxStageNum = Math.max(1, stagesList.length || 12);

  // 3종 인증 미디어 상태 계산 (사진 + 음성 + 영상)
  const ev = smSession.subEvidence || {};
  const hasPhoto = Boolean(ev.photo?.storeKey || ev.photo?.url);
  const hasAudio = Boolean(ev.audio?.url);
  const hasVideo = Boolean(ev.video?.url);
  const evCount = Number(hasPhoto) + Number(hasAudio) + Number(hasVideo);
  const allThreeSubmitted = hasPhoto && hasAudio && hasVideo;

  // =========================================================================
  // 1. 나 (Sub · vault.role === 'owner') 전용 수신 뷰 (컨트롤 불가 · 3종 업로드)
  // =========================================================================
  if (isSubUser) {
    if (phase === 'dispatched') return null;

    if (phase === 'awaiting_accept') {
      return createPortal(
        <div className="fixed inset-0 z-[100044] bg-black/92 backdrop-blur-2xl flex items-center justify-center p-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] select-none">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-rose-950/90 via-[#120408] to-black border-2 border-rose-500 p-6 text-center space-y-5 shadow-[0_0_60px_rgba(244,63,94,0.65)]">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-300 text-[10.5px] font-mono font-black tracking-widest uppercase">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              PLAY START REQUEST
            </div>
            <div className="space-y-2">
              <h2 className="text-[20px] font-black text-white leading-snug break-keep">
                {domName} 주인님이<br />세션을 시작했습니다
              </h2>
              <p className="text-[12.5px] text-rose-200/85 leading-relaxed break-keep">
                받아주는 순간부터 오늘 멈출지 계속할지의 모든 결정권과 명령권은 {domName} 주인님에게 넘어가며, 모든 미션은 사진+음성+영상 3종 인증을 제출해야 클리어됩니다.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (navigator.vibrate) try { navigator.vibrate([80, 60, 180]); } catch (_) {}
                await pushSessionPatch({
                  phase: 'active',
                  acceptedAt: Date.now(),
                  domDecision: 'continue'
                });
              }}
              className="w-full min-h-[50px] py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:brightness-110 text-white font-black text-[15px] shadow-[0_0_25px_rgba(244,63,94,0.6)] active:scale-95 transition-all cursor-pointer"
            >
              🙇‍♂️ 받아주기 (수락)
            </button>
          </div>
        </div>,
        document.body
      );
    }

    if (phase === 'stopped_by_dom') {
      return null;
    }

    const cmd = smSession.activeCommand || null;

    const uploadEvidenceFile = async (kind, fileOrBlob, extFallback = 'bin') => {
      if (!fileOrBlob || !supabase) return;
      setUploadingKind(kind);
      try {
        const nowTs = Date.now();
        let entry = null;

        if (kind === 'photo') {
          const dataUrl = await compressSmImageToDataUrl(fileOrBlob, 1024, 0.80);
          if (!dataUrl) throw new Error('이미지 변환에 실패했습니다.');
          const storeKey = `${SM_PHOTO_STORE_PREFIX}${nowTs}`;
          const { error: storeErr } = await supabase.from('private_sync_store').upsert([{
            key: storeKey,
            payload: encryptSecret(dataUrl)
          }], { onConflict: 'key' });
          if (storeErr) throw storeErr;
          entry = { storeKey, url: '', ext: 'jpg', at: nowTs };
        } else {
          const rawName = fileOrBlob.name || `rec.${extFallback}`;
          const ext = rawName.includes('.') ? rawName.split('.').pop() : extFallback;
          const fname = `sm_${kind}_${nowTs}.${ext}`;
          let bucket = bkt.auth || bkt.chat || 'chat_media';
          let up = await supabase.storage.from(bucket).upload(fname, fileOrBlob, { upsert: true });
          if (up.error && bkt.chat && bucket !== bkt.chat) {
            bucket = bkt.chat;
            up = await supabase.storage.from(bucket).upload(fname, fileOrBlob, { upsert: true });
          }
          if (up.error) throw up.error;
          const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(fname);
          entry = { url: encryptSecret(publicUrl), file: fname, bucket, ext, at: nowTs };
        }

        const nextEv = {
          ...(smSession.subEvidence || {}),
          [kind]: entry
        };
        const labelMap = { photo: '📸 사진', audio: '🎙️ 음성', video: '🎬 영상' };
        const nextCnt = Number(Boolean(nextEv.photo?.storeKey || nextEv.photo?.url)) + Number(Boolean(nextEv.audio?.url)) + Number(Boolean(nextEv.video?.url));
        await pushSessionPatch({
          subEvidence: nextEv,
          lastSubReply: `${labelMap[kind]} 인증 업로드 완료 (${nextCnt}/3)`,
          lastSubReplyAt: nowTs
        });
        if (navigator.vibrate) try { navigator.vibrate([50, 50]); } catch (_) {}
      } catch (err) {
        alert(`${kind} 업로드 실패: ` + (err?.message || '오류'));
      } finally {
        setUploadingKind('');
      }
    };

    const handleToggleVoiceRecord = async () => {
      if (isRecordingVoice) {
        try { mediaRecorderRef.current?.stop(); } catch (_) {}
        if (recTimerRef.current) clearInterval(recTimerRef.current);
        setIsRecordingVoice(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
        const rec = new MediaRecorder(stream, { mimeType });
        recChunksRef.current = [];
        rec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) recChunksRef.current.push(ev.data);
        };
        rec.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(recChunksRef.current, { type: mimeType });
          if (blob.size > 200) {
            await uploadEvidenceFile('audio', blob, mimeType.includes('mp4') ? 'm4a' : 'webm');
          }
        };
        mediaRecorderRef.current = rec;
        rec.start();
        setRecordSec(0);
        setIsRecordingVoice(true);
        recTimerRef.current = setInterval(() => setRecordSec((s) => s + 1), 1000);
      } catch (_) {
        // 마이크 권한 거부 시 파일 선택으로 폴백
        audioInputRef.current?.click();
      }
    };

    if (subMinimized) {
      return createPortal(
        <button
          type="button"
          onClick={() => setSubMinimized(false)}
          className="fixed bottom-24 left-4 z-[100038] px-4 py-3 rounded-full bg-gradient-to-r from-rose-700 to-red-700 border border-rose-400 text-white text-[12px] font-black shadow-[0_0_25px_rgba(244,63,94,0.75)] flex items-center gap-2 cursor-pointer animate-pulse"
        >
          <span>⛓️</span>
          <span>{cmd ? `명령 수신 (${evCount}/3)` : `${domName} 명령 대기 중`}</span>
        </button>,
        document.body
      );
    }

    return createPortal(
      <div
        onContextMenu={(e) => e.preventDefault()}
        className="fixed inset-0 z-[100042] bg-black/94 backdrop-blur-2xl flex flex-col overflow-hidden select-none h-[100dvh]"
      >
        <button type="button" aria-label="stealth" onClick={handleCornerStealthTap} className="fixed top-0 right-0 w-10 h-10 z-[99995] opacity-0" />

        <div className="shrink-0 px-4 pt-[max(14px,env(safe-area-inset-top))] pb-3 border-b border-rose-900/60 bg-black/70 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-mono text-rose-400 font-black tracking-widest uppercase">
              SUB RECEIVER · LOCKED (NO CONTROL)
            </div>
            <div className="text-[15px] font-black text-white truncate mt-0.5">
              {domName} 주인님 명령 수신 · {currentStage}/{maxStageNum}단계
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {typeof onOpenDirectChannel === 'function' && (
              <button
                type="button"
                onClick={handleJumpToSecretChat}
                className="h-9 px-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer"
              >
                💬 채팅
              </button>
            )}
            <button
              type="button"
              onClick={() => setPanicDisguise(true)}
              className="h-9 px-2.5 rounded-xl bg-emerald-950/70 border border-emerald-600/50 text-emerald-300 text-[10.5px] font-bold cursor-pointer"
            >
              묵상
            </button>
            <button
              type="button"
              onClick={() => setSubMinimized(true)}
              className="h-9 px-2.5 rounded-xl bg-white/10 text-zinc-300 text-[11px] font-bold cursor-pointer"
            >
              접기
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5 pb-[max(28px,env(safe-area-inset-bottom))] max-w-lg mx-auto w-full space-y-4">
          <div className="p-3.5 rounded-2xl bg-rose-950/35 border border-rose-500/40 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] text-rose-300 font-bold">현재 상태</div>
              <div className="text-[13px] font-black text-white mt-0.5">
                {domName} 주인님 전권 통제 중 (계속 진행)
              </div>
            </div>
            <div className="text-right font-mono">
              <div className="text-[10px] text-amber-300">보유 포인트</div>
              <div className="text-[16px] font-black text-white">💎 {wallet.points}P</div>
            </div>
          </div>

          {cmd ? (
            <div className={`p-5 rounded-3xl border-2 space-y-4 shadow-2xl ${
              cmd.isPenalty
                ? 'bg-gradient-to-b from-amber-950/75 via-[#180A04] to-black border-amber-500'
                : 'bg-gradient-to-b from-rose-950/75 via-[#140408] to-black border-rose-500'
            }`}>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-mono font-black ${
                  cmd.isPenalty ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50' : 'bg-rose-500/25 text-rose-300 border border-rose-400/50'
                }`}>
                  {cmd.isPenalty ? '⚠️ 페널티 명령' : '🔞 주인님 실시간 명령'}
                </span>
                {subTimeLeft !== null && (
                  <span className={`px-2.5 py-1 rounded-lg font-mono font-black text-[12px] ${
                    subTimeLeft <= 15 ? 'bg-red-600 text-white animate-pulse' : 'bg-black/70 text-amber-300 border border-white/10'
                  }`}>
                    ⏳ {Math.floor(subTimeLeft / 60)}:{String(subTimeLeft % 60).padStart(2, '0')}
                  </span>
                )}
              </div>

              <h2 className="text-[19px] font-black text-white leading-snug break-keep">
                {cmd.title}
              </h2>

              <div className="p-4 rounded-2xl bg-black/65 border border-white/10 text-[14px] text-rose-100 leading-relaxed whitespace-pre-wrap break-keep font-bold">
                {cmd.body}
              </div>

              {/* 3종 필수 인증 업로드 패널 (사진 + 음성 + 영상 모두 올려야 클리어 조건 충족) */}
              <div className="p-3.5 rounded-2xl bg-black/70 border border-white/15 space-y-3">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-black text-amber-300">필수 3종 인증 제출 (사진+음성+영상)</span>
                  <span className={`font-mono font-black px-2 py-0.5 rounded ${allThreeSubmitted ? 'bg-emerald-500/25 text-emerald-300' : 'bg-white/10 text-zinc-300'}`}>
                    {evCount} / 3 완료
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${allThreeSubmitted ? 'bg-emerald-400' : 'bg-rose-500'}`}
                    style={{ width: `${Math.round((evCount / 3) * 100)}%` }}
                  />
                </div>

                <input ref={photoInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) uploadEvidenceFile('photo', f, 'jpg'); }} />
                <input ref={audioInputRef} type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) uploadEvidenceFile('audio', f, 'm4a'); }} />
                <input ref={videoInputRef} type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) uploadEvidenceFile('video', f, 'mp4'); }} />

                <div className="grid grid-cols-1 gap-2">
                  {/* 1) 사진 */}
                  <button
                    type="button"
                    disabled={Boolean(uploadingKind)}
                    onClick={() => photoInputRef.current?.click()}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-[12px] font-black flex items-center justify-between cursor-pointer disabled:opacity-50 ${
                      hasPhoto ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200' : 'bg-rose-600/90 hover:bg-rose-500 border-rose-400 text-white'
                    }`}
                  >
                    <span>📸 1. 사진 인증 {uploadingKind === 'photo' ? '(전송 중...)' : hasPhoto ? '제출 완료 ✓' : '촬영 · 업로드'}</span>
                    <span className="text-[10px] font-mono opacity-80">{hasPhoto ? '재전송' : '필수'}</span>
                  </button>

                  {/* 2) 음성 (직접 녹음 + 파일 폴백) */}
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={Boolean(uploadingKind)}
                      onClick={handleToggleVoiceRecord}
                      className={`flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl border text-[12px] font-black flex items-center justify-between cursor-pointer disabled:opacity-50 ${
                        isRecordingVoice
                          ? 'bg-red-600 border-red-300 text-white animate-pulse'
                          : hasAudio
                          ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                          : 'bg-rose-600/90 hover:bg-rose-500 border-rose-400 text-white'
                      }`}
                    >
                      <span>
                        🎙️ 2. 음성 인증 {isRecordingVoice ? `녹음 중 (${recordSec}s · 탭해 전송)` : uploadingKind === 'audio' ? '(전송 중...)' : hasAudio ? '제출 완료 ✓' : '바로 녹음하기'}
                      </span>
                      <span className="text-[10px] font-mono opacity-80">{hasAudio ? '재녹음' : '필수'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(uploadingKind) || isRecordingVoice}
                      onClick={() => audioInputRef.current?.click()}
                      className="h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-zinc-200 shrink-0 cursor-pointer"
                      title="음성 파일 직접 선택"
                    >
                      파일
                    </button>
                  </div>

                  {/* 3) 영상 */}
                  <button
                    type="button"
                    disabled={Boolean(uploadingKind)}
                    onClick={() => videoInputRef.current?.click()}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-[12px] font-black flex items-center justify-between cursor-pointer disabled:opacity-50 ${
                      hasVideo ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200' : 'bg-rose-600/90 hover:bg-rose-500 border-rose-400 text-white'
                    }`}
                  >
                    <span>🎬 3. 영상 인증 {uploadingKind === 'video' ? '(전송 중...)' : hasVideo ? '제출 완료 ✓' : '촬영 · 업로드'}</span>
                    <span className="text-[10px] font-mono opacity-80">{hasVideo ? '재전송' : '필수'}</span>
                  </button>
                </div>

                <div className="text-[10.5px] text-zinc-400 text-center break-keep">
                  * 제출된 사진·음성·영상은 {domName} 주인님 기기에서만 열람 및 저장할 수 있습니다.
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-3xl bg-black/50 border border-white/10 text-center space-y-2">
              <div className="text-3xl animate-pulse">⛓️</div>
              <div className="text-[15px] font-black text-white">명령 대기 중</div>
              <p className="text-[12px] text-zinc-400 leading-relaxed break-keep">
                {domName} 주인님이 커맨드 창에서 명령을 고르고 있습니다.<br />
                명령이 발사되면 이 화면에 즉시 표시됩니다.
              </p>
            </div>
          )}

          {/* 섭 전용 빠른 상태 보고 */}
          <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 space-y-2">
            <div className="text-[10.5px] font-mono text-zinc-400 font-bold">{domName} 주인님께 상태 보고</div>
            <div className="grid grid-cols-2 gap-1.5">
              {SUB_QUICK_REPORTS.map((txt) => (
                <button
                  key={txt}
                  type="button"
                  onClick={() => pushSessionPatch({ lastSubReply: txt, lastSubReplyAt: Date.now() })}
                  className="py-2 px-2.5 rounded-xl bg-white/5 hover:bg-rose-600/30 border border-white/10 text-[11px] font-bold text-zinc-200 text-left break-keep cursor-pointer"
                >
                  {txt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  // =========================================================================
  // 2. 모하나 (Dom · vault.role === 'target') 전용 명령 커맨드 창
  // =========================================================================
  if (!isDomUser) return null;

  const shredAllEvidence = async () => {
    if (supabase && smSession?.subEvidence) {
      Object.values(smSession.subEvidence).forEach((item) => {
        if (item?.file && item?.bucket) {
          supabase.storage.from(item.bucket).remove([item.file]).catch(() => {});
        }
        if (item?.storeKey) {
          supabase.from('private_sync_store').delete().eq('key', item.storeKey).then(() => {}).catch(() => {});
        }
      });
    }
    setDomLoadedPhoto('');
    setInspectPhotoUrl('');
  };

  const handleDispatchCommand = async (missionData, isPenalty = false) => {
    setDispatching(true);
    try {
      await shredAllEvidence();
      const ok = await pushSessionPatch({
        phase: 'active',
        domDecision: 'continue',
        subEvidence: {},
        activeCommand: {
          id: missionData.id || `cmd_${Date.now()}`,
          title: missionData.title,
          body: missionData.body,
          points: Number(missionData.points) || 0,
          requiresPhoto: true,
          timeLimit: Number(missionData.timeLimit) || 0,
          isPenalty: Boolean(isPenalty),
          dispatchedAt: Date.now()
        }
      });
      if (ok) {
        if (isPenalty && missionData.points) {
          const nextWallet = await awardMissionPoints(missionData.points, { won: false });
          if (nextWallet) setWallet(nextWallet);
        }
        appendVaultAuditLog({
          type: isPenalty ? 'sm_penalty_dispatch' : 'sm_mission_dispatch',
          severity: isPenalty ? 'warn' : 'info',
          detail: `${domName} 명령 발사: ${missionData.title}`
        }).catch(() => {});
        if (navigator.vibrate) try { navigator.vibrate([60, 50, 120]); } catch (_) {}
      }
    } finally {
      setDispatching(false);
    }
  };

  const handleCompleteMission = async (mission, domOverride = false) => {
    if (!allThreeSubmitted && !domOverride) {
      if (!window.confirm(`현재 인증 제출 현황: ${evCount}/3

${domName} 주인님 권한으로 지금 바로 이 미션을 클리어하고 다음 단계로 넘어가시겠습니까?`)) {
        return;
      }
    }
    const next = completedMissions.includes(mission.id) ? completedMissions : [...completedMissions, mission.id];
    setCompletedMissions(next);
    saveProgress(currentStage, next);
    await shredAllEvidence();
    await pushSessionPatch({
      completedMissions: next,
      stage: currentStage,
      subEvidence: {},
      activeCommand: null
    });
    const nextWallet = await awardMissionPoints(mission.points || 20, { won: true });
    if (nextWallet) setWallet(nextWallet);
    setSelectedMission(null);
    setShowConfirm(false);
    if (navigator.vibrate) try { navigator.vibrate([80, 60, 160]); } catch (_) {}
  };

  const handleStopAndSaveToday = async () => {
    if (!window.confirm(
      `현재 진행 상태(${currentStage}단계 · 완료 ${completedMissions.length}건)를 저장하고 오늘 플레이를 종료하시겠습니까?\n\n양쪽 기기의 모든 SM 창이 깔끔하게 닫히며, 다음에 로고 5회 클릭으로 다시 들어오면 멈춘 부분부터 이어서 시작됩니다.`
    )) return;
    const stopNow = Date.now();
    await saveProgress(currentStage, completedMissions, { pausedAt: stopNow });
    await shredAllEvidence();
    await pushSessionPatch({
      isActive: false,
      phase: 'idle',
      domDecision: 'stop',
      stage: currentStage,
      completedMissions,
      activeCommand: null,
      subEvidence: {},
      pausedAt: stopNow,
      revokedAt: stopNow
    });
    appendVaultAuditLog({
      type: 'sm_dom_stop_and_save',
      severity: 'info',
      detail: `${domName} 주인님 SM 종료 (${currentStage}단계 · 완료 ${completedMissions.length}건 저장)`
    }).catch(() => {});
    if (navigator.vibrate) try { navigator.vibrate([50, 40, 90]); } catch (_) {}
  };

  const handleUnlockNextStage = async () => {
    const nextStage = Math.min(maxStageNum, currentStage + 1);
    setCurrentStage(nextStage);
    saveProgress(nextStage, completedMissions);
    await pushSessionPatch({ stage: nextStage, completedMissions });
  };

  const handleSaveNotes = () => {
    setEncLocal(SM_NOTES_KEY, ownerNotes);
  };

  const handleAdjustPoints = async (delta) => {
    const nextWallet = await awardMissionPoints(delta, { won: delta > 0 });
    if (nextWallet) setWallet(nextWallet);
  };

  if (phase === 'dispatched') {
    return createPortal(
      <div className="fixed inset-0 z-[100044] bg-black/94 backdrop-blur-2xl flex items-center justify-center p-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] select-none">
        <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-rose-950/90 via-[#120408] to-black border-2 border-rose-500 p-6 text-center space-y-5 shadow-[0_0_60px_rgba(244,63,94,0.6)]">
          <div className="text-[10.5px] font-mono text-rose-400 font-black tracking-widest uppercase">
            OWNER COMMAND INVITATION
          </div>
          <h1 className="text-[21px] font-black text-white leading-snug break-keep">
            {domName} 주인님,<br />세션이 열렸습니다
          </h1>
          <p className="text-[12.5px] text-rose-200/85 leading-relaxed break-keep">
            아래 [플레이 스타트]를 누르면 {subName}에게 수락 요청이 전송됩니다. {subName}이 받아주면 커맨드 창으로 직접 명령을 내릴 수 있습니다.
          </p>
          <button
            type="button"
            onClick={async () => {
              if (navigator.vibrate) try { navigator.vibrate([80, 60, 150]); } catch (_) {}
              await pushSessionPatch({ phase: 'awaiting_accept', startedByDomAt: Date.now() });
            }}
            className="w-full min-h-[52px] py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 hover:brightness-110 text-white font-black text-[15px] shadow-[0_0_25px_rgba(244,63,94,0.6)] active:scale-95 transition-all cursor-pointer"
          >
            🔥 플레이 스타트
          </button>
        </div>
      </div>,
      document.body
    );
  }

  if (phase === 'awaiting_accept') {
    return createPortal(
      <div className="fixed inset-0 z-[100044] bg-black/94 backdrop-blur-2xl flex items-center justify-center p-4 select-none">
        <div className="w-full max-w-sm rounded-3xl bg-zinc-950 border border-rose-500/60 p-6 text-center space-y-4">
          <div className="w-10 h-10 mx-auto rounded-full border-2 border-rose-500 border-t-transparent animate-spin" />
          <h2 className="text-[17px] font-black text-white">{subName}의 수락을 기다리는 중...</h2>
          <p className="text-[12px] text-zinc-400 break-keep">
            {subName}이 받아주면 즉시 주인님 전용 커맨드 창과 계속/멈춤 결정 버튼이 열립니다.
          </p>
        </div>
      </div>,
      document.body
    );
  }

  if (domMinimized) {
    return createPortal(
      <button
        type="button"
        onClick={() => setDomMinimized(false)}
        className="fixed bottom-24 right-4 z-[100038] px-4 py-3 rounded-full bg-gradient-to-r from-rose-600 to-red-700 border border-rose-400 text-white text-[12px] font-black shadow-[0_0_25px_rgba(244,63,94,0.75)] flex items-center gap-2 cursor-pointer"
      >
        <span>👑</span>
        <span>커맨드 창 열기 ({currentStage}/{maxStageNum}{evCount > 0 ? ` · 인증 ${evCount}/3` : ''})</span>
      </button>,
      document.body
    );
  }

  const stageData = stagesList.find((s) => s.id === currentStage) || stagesList[0] || null;
  const stageCompletedCount = stageData ? (stageData.missions || []).filter((m) => completedMissions.includes(m.id)).length : 0;
  const canUnlockNext = Boolean(stageData && stageCompletedCount >= (stageData.missions || []).length && currentStage < maxStageNum);
  const isStoppedToday = phase === 'stopped_by_dom';

  const decPhotoUrl = domLoadedPhoto || (ev.photo?.url ? decryptSecret(ev.photo.url) : '');
  const decAudioUrl = hasAudio ? decryptSecret(ev.audio.url) : '';
  const decVideoUrl = hasVideo ? decryptSecret(ev.video.url) : '';

  return createPortal(
    <div className="fixed inset-0 z-[100042] bg-black/95 backdrop-blur-xl flex flex-col overflow-hidden select-none h-[100dvh]">
      <button type="button" aria-label="stealth" onClick={handleCornerStealthTap} className="fixed top-0 right-0 w-10 h-10 z-[99995] opacity-0" />

      <div className="shrink-0 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3 border-b border-rose-900/60 bg-black/85 space-y-2.5">
        <div className="flex items-center justify-between gap-2 max-w-2xl mx-auto w-full">
          <div className="min-w-0">
            <div className="text-[10px] font-mono text-rose-500 font-black tracking-widest uppercase">
              {domName} OWNER COMMAND · E2EE
            </div>
            <h1 className="text-[17px] sm:text-[19px] font-black text-white truncate mt-0.5">
              {subName} 명령 커맨드 창 ({currentStage}/{maxStageNum})
            </h1>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {typeof onOpenDirectChannel === 'function' && (
              <button
                type="button"
                onClick={handleJumpToSecretChat}
                className="h-9 px-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer"
              >
                💬 채팅
              </button>
            )}
            <button
              type="button"
              onClick={() => setPanicDisguise(true)}
              className="h-9 px-2.5 rounded-xl bg-emerald-950/70 border border-emerald-600/50 text-emerald-300 text-[10.5px] font-bold cursor-pointer"
            >
              묵상
            </button>
            <button
              type="button"
              onClick={() => setDomMinimized(true)}
              className="h-9 px-2.5 rounded-xl bg-white/10 text-zinc-300 text-[11px] font-bold cursor-pointer"
            >
              접기
            </button>
          </div>
        </div>

        <div className="max-w-2xl mx-auto w-full grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => pushSessionPatch({ phase: 'active', domDecision: 'continue' })}
            className="min-h-[42px] py-2 px-3 rounded-xl font-black text-[12px] border transition-all cursor-pointer bg-emerald-600 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.45)]"
          >
            🔥 계속 진행 중 ({currentStage}단계)
          </button>
          <button
            type="button"
            onClick={handleStopAndSaveToday}
            className="min-h-[42px] py-2 px-3 rounded-xl font-black text-[12px] border transition-all cursor-pointer bg-amber-600 hover:bg-amber-500 border-amber-400 text-white shadow-[0_0_16px_rgba(245,158,11,0.4)] active:scale-95"
          >
            ⏹ 멈추고 종료 (진행 저장)
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="max-w-2xl mx-auto p-4 pb-[max(36px,env(safe-area-inset-bottom))] space-y-4">
          {isStoppedToday && (
            <div className="p-3.5 rounded-2xl bg-amber-950/50 border border-amber-500/50 text-amber-200 text-[12px] font-bold text-center break-keep">
              오늘 플레이를 멈춤 상태로 전환했습니다. 상단 [계속 진행하기]를 누르면 언제든 다시 명령을 내릴 수 있습니다.
            </div>
          )}

          {/* 3종 인증 검수함 (모하나 폰 전용 저장 + 3/3 완료 시 클리어 가능!) */}
          {(smSession?.activeCommand || smSession?.lastSubReply || evCount > 0) && (
            <div className="p-4 rounded-2xl bg-black/75 border border-emerald-500/45 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-[12.5px] font-black text-emerald-300">
                  📥 {subName} 3종 인증 검수 ({evCount} / 3)
                </div>
                <span className={`px-2 py-0.5 rounded font-mono text-[10.5px] font-black ${allThreeSubmitted ? 'bg-emerald-500/25 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {allThreeSubmitted ? '3종 완료 · 클리어 가능' : '사진·음성·영상 대기 중'}
                </span>
              </div>

              {smSession?.lastSubReply && (
                <div className="px-3 py-2 rounded-xl bg-white/5 text-[11.5px] font-bold text-emerald-200 break-keep">
                  💬 {subName}: {smSession.lastSubReply}
                </div>
              )}

              <div className="space-y-2.5">
                {/* 1) 사진 검수 + 모하나 폰 전용 저장 */}
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-zinc-200">📸 1. 사진 인증</span>
                    {hasPhoto ? (
                      <button
                        type="button"
                        onClick={() => triggerDomMediaDownload(decPhotoUrl, `sm_photo_${Date.now()}.${ev.photo.ext || 'jpg'}`)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10.5px] cursor-pointer"
                      >
                        💾 내 폰에 저장
                      </button>
                    ) : (
                      <span className="text-zinc-500 font-mono">미제출</span>
                    )}
                  </div>
                  {hasPhoto && (
                    <img
                      src={decPhotoUrl}
                      alt="사진 인증"
                      onClick={() => setInspectPhotoUrl(decPhotoUrl)}
                      className="w-full max-h-48 object-cover rounded-lg border border-white/15 cursor-pointer"
                    />
                  )}
                </div>

                {/* 2) 음성 검수 + 모하나 폰 전용 저장 */}
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-zinc-200">🎙️ 2. 음성 인증</span>
                    {hasAudio ? (
                      <button
                        type="button"
                        onClick={() => triggerDomMediaDownload(decAudioUrl, `sm_audio_${Date.now()}.${ev.audio.ext || 'webm'}`)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10.5px] cursor-pointer"
                      >
                        💾 내 폰에 저장
                      </button>
                    ) : (
                      <span className="text-zinc-500 font-mono">미제출</span>
                    )}
                  </div>
                  {hasAudio && <audio src={decAudioUrl} controls className="w-full h-9" />}
                </div>

                {/* 3) 영상 검수 + 모하나 폰 전용 저장 */}
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-zinc-200">🎬 3. 영상 인증</span>
                    {hasVideo ? (
                      <button
                        type="button"
                        onClick={() => triggerDomMediaDownload(decVideoUrl, `sm_video_${Date.now()}.${ev.video.ext || 'mp4'}`)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10.5px] cursor-pointer"
                      >
                        💾 내 폰에 저장
                      </button>
                    ) : (
                      <span className="text-zinc-500 font-mono">미제출</span>
                    )}
                  </div>
                  {hasVideo && <video src={decVideoUrl} controls playsInline className="w-full max-h-56 rounded-lg bg-black" />}
                </div>
              </div>

              {smSession?.activeCommand && (
                <button
                  type="button"
                  onClick={() => handleCompleteMission(smSession.activeCommand, false)}
                  className={`w-full min-h-[46px] py-3 rounded-xl font-black text-[13px] transition-all cursor-pointer ${
                    allThreeSubmitted
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white shadow-lg'
                      : 'bg-gradient-to-r from-amber-600/90 to-rose-600/90 hover:brightness-110 text-white'
                  }`}
                >
                  {allThreeSubmitted
                    ? `✓ [${smSession.activeCommand.title}] 미션 클리어 (+${smSession.activeCommand.points || 20}P & 서버 파기)`
                    : `👑 주인님 권한으로 클리어 (${evCount}/3 제출됨)`}
                </button>
              )}
            </div>
          )}

          {/* 즉석 직접 명령 입력창 */}
          <div className="p-3.5 rounded-2xl bg-rose-950/35 border border-rose-500/40 space-y-2">
            <div className="text-[11px] font-black text-rose-300">⚡ {subName}에게 즉석 직접 명령 내리기</div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customCmdText}
                onChange={(e) => setCustomCmdText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && customCmdText.trim()) {
                    handleDispatchCommand({ title: '주인님 즉석 명령', body: customCmdText.trim(), points: 20, requiresPhoto: true, timeLimit: 180 }, false);
                    setCustomCmdText('');
                  }
                }}
                placeholder="원하는 명령을 직접 적어서 발사..."
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-black/70 border border-white/15 text-white text-[12.5px] outline-none select-text"
              />
              <button
                type="button"
                disabled={dispatching || !customCmdText.trim() || isStoppedToday}
                onClick={() => {
                  handleDispatchCommand({ title: '주인님 즉석 명령', body: customCmdText.trim(), points: 20, requiresPhoto: true, timeLimit: 180 }, false);
                  setCustomCmdText('');
                }}
                className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-[12px] shrink-0 cursor-pointer disabled:opacity-40"
              >
                발사
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/40 to-rose-950/40 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10.5px] text-amber-300">{subName} 보유 포인트</div>
              <div className="text-[20px] font-mono font-black text-white">💎 {wallet.points}P</div>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {[20, 50, -30, -50].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleAdjustPoints(d)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg font-mono font-black text-[11px] cursor-pointer ${
                    d > 0 ? 'bg-emerald-600 text-white' : 'bg-rose-800 text-white'
                  }`}
                >
                  {d > 0 ? `+${d}` : d}
                </button>
              ))}
            </div>
          </div>

          {packLoading ? (
            <div className="p-8 rounded-2xl bg-black/50 border border-white/10 text-center text-[12px] text-zinc-400">
              암호화 콘텐츠 팩 복호화 중...
            </div>
          ) : !stageData ? (
            <div className="p-6 rounded-2xl bg-amber-950/30 border border-amber-500/40 text-center space-y-1.5">
              <div className="text-[13px] font-black text-amber-300">암호화 콘텐츠 팩이 아직 업로드되지 않았습니다</div>
              <p className="text-[11.5px] text-zinc-400 break-keep">
                제어센터 [SM 플레이] 탭에서 sm_content_pack.json을 1회 암호화 업로드하면 1~12단계가 자동 표시됩니다.
              </p>
            </div>
          ) : (
            <>
              {altStagesList.length > 0 && (
                <div className="flex items-center justify-between gap-2 flex-wrap p-2 rounded-xl bg-black/55 border border-white/10">
                  <span className="text-[11px] font-black text-rose-300">활성 12단계 팩</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setPackSourceMode('main')}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black cursor-pointer ${packSourceMode === 'main' ? 'bg-rose-600 text-white' : 'bg-white/10 text-zinc-300'}`}
                    >
                      기본 12단계
                    </button>
                    <button
                      type="button"
                      onClick={() => setPackSourceMode('alt')}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black cursor-pointer ${packSourceMode === 'alt' ? 'bg-fuchsia-600 text-white' : 'bg-white/10 text-zinc-300'}`}
                    >
                      확장 12단계
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-0.5">
                {stagesList.map((s) => (
                  <div
                    key={s.id}
                    className={`flex-1 h-1.5 rounded-full ${
                      s.id < currentStage ? 'bg-emerald-500' : s.id === currentStage ? 'bg-rose-500' : 'bg-zinc-800'
                    }`}
                  />
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-b from-rose-950/60 to-black border border-rose-600/50 space-y-3.5">
                <div>
                  <h2 className="text-[16px] font-black text-white">{stageData.title}</h2>
                  <p className="text-[12px] text-rose-200 mt-1 break-keep">{stageData.subtitle}</p>
                </div>

                <div className="space-y-3">
                  {(stageData.missions || []).map((m) => {
                    const done = completedMissions.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className={`p-3.5 rounded-xl border ${
                          done ? 'bg-emerald-950/30 border-emerald-600/40' : 'bg-black/60 border-white/10'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-black text-white">{m.title}</span>
                            {done && <span className="text-[10px] font-black text-emerald-400 shrink-0">완료</span>}
                          </div>
                          <p className="text-[12px] text-zinc-300 leading-relaxed whitespace-pre-wrap break-keep">{m.body}</p>
                          <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                            <span className="text-[10.5px] font-mono text-amber-400">
                              +{m.points}P · 사진+음성+영상 필수
                            </span>
                            <div className="flex gap-1.5 flex-wrap">
                              {!done && (
                                <button
                                  type="button"
                                  onClick={() => { setSelectedMission(m); setShowConfirm(true); }}
                                  className="min-h-[34px] px-3 py-1 rounded-lg bg-zinc-700 hover:bg-zinc-600 disabled:opacity-35 text-white font-bold text-[11px] cursor-pointer"
                                  title={allThreeSubmitted ? '미션 클리어' : '사진+음성+영상 3종 제출 필요'}
                                >
                                  클리어
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={dispatching || isStoppedToday}
                                onClick={() => handleDispatchCommand(m, false)}
                                className="min-h-[34px] px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] cursor-pointer disabled:opacity-40"
                              >
                                명령 발사
                              </button>
                              {m.penaltyId && penaltiesMap[m.penaltyId] && (
                                <button
                                  type="button"
                                  disabled={dispatching || isStoppedToday}
                                  onClick={() => handleDispatchCommand(penaltiesMap[m.penaltyId], true)}
                                  className="min-h-[34px] px-3 py-1 rounded-lg bg-amber-700 hover:bg-amber-600 text-white font-black text-[11px] cursor-pointer disabled:opacity-40"
                                >
                                  페널티 발사
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {currentStage < maxStageNum && (
                  <button
                    type="button"
                    onClick={handleUnlockNextStage}
                    className={`w-full min-h-[46px] py-3 rounded-xl text-white font-black text-[13px] cursor-pointer transition-all ${
                      canUnlockNext
                        ? 'bg-gradient-to-r from-amber-500 to-rose-600 shadow-lg'
                        : 'bg-white/10 hover:bg-white/15 border border-white/15 text-amber-200'
                    }`}
                  >
                    {canUnlockNext
                      ? `🔓 다음 단계 개방하기 (${currentStage + 1}단계)`
                      : `⏭️ 주인님 권한으로 다음 단계(${currentStage + 1}단계) 바로 열기`}
                  </button>
                )}
              </div>

              <div className="space-y-2 pb-4">
                <div className="text-[12px] font-black text-zinc-400">전체 단계 구조 (1~{maxStageNum})</div>
                {stagesList.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      if (s.id <= currentStage) {
                        setCurrentStage(s.id);
                        saveProgress(s.id, completedMissions);
                        pushSessionPatch({ stage: s.id });
                      }
                    }}
                    className={`p-3 rounded-xl border text-[12px] ${
                      s.id === currentStage
                        ? 'border-rose-500 bg-rose-950/40 text-white'
                        : s.id < currentStage
                        ? 'border-emerald-700/50 bg-emerald-950/20 text-emerald-200 cursor-pointer'
                        : 'border-white/10 bg-black/40 text-zinc-500'
                    }`}
                  >
                    <div className="font-black">
                      {s.id}. {s.title}
                      {s.id > currentStage && ' · 잠김'}
                      {s.id < currentStage && ' · 완료'}
                    </div>
                    <div className="text-[11px] mt-0.5 opacity-80 break-keep">{s.subtitle}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {(surpriseList.length > 0 || Object.keys(reversePenaltiesMap).length > 0 || rewardsList.length > 0 || slaveContractObj) && (
            <div className="p-4 rounded-2xl bg-gradient-to-b from-zinc-950 to-black border border-amber-500/35 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[13px] font-black text-amber-300">⚡ 돌발 · 전용 페널티 · 포상 · 계약서</span>
                <div className="flex gap-1 flex-wrap">
                  {[
                    { id: 'surprise', label: `돌발 (${surpriseList.length})` },
                    { id: 'penalties', label: `전용페널티 (${Object.keys(reversePenaltiesMap).length})` },
                    { id: 'rewards', label: `포상 (${rewardsList.length})` },
                    { id: 'contract', label: '계약서' }
                  ].map((tb) => (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => setDomExtraTab(tb.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black cursor-pointer ${domExtraTab === tb.id ? 'bg-amber-600 text-white' : 'bg-white/10 text-zinc-300 hover:bg-white/15'}`}
                    >
                      {tb.label}
                    </button>
                  ))}
                </div>
              </div>

              {domExtraTab === 'surprise' && (
                <div className="space-y-2">
                  {surpriseList.length > 0 && (
                    <button
                      type="button"
                      disabled={dispatching || isStoppedToday}
                      onClick={() => {
                        const pick = surpriseList[Math.floor(Math.random() * surpriseList.length)];
                        if (pick) handleDispatchCommand(pick, false);
                      }}
                      className="w-full py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:brightness-110 text-white font-black text-[11.5px] cursor-pointer disabled:opacity-40"
                    >
                      🎲 돌발 미션 1개 랜덤 즉시 발사
                    </button>
                  )}
                  <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                    {surpriseList.map((sm) => (
                      <div key={sm.id} className="p-3 rounded-xl bg-black/60 border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-black text-white">{sm.title}</span>
                          <span className="text-[10px] font-mono text-amber-400 shrink-0">+{sm.points || 0}P</span>
                        </div>
                        <p className="text-[11px] text-zinc-300 leading-relaxed break-keep">{sm.body}</p>
                        <button
                          type="button"
                          disabled={dispatching || isStoppedToday}
                          onClick={() => handleDispatchCommand(sm, false)}
                          className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[10.5px] cursor-pointer disabled:opacity-40"
                        >
                          즉시 발사
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {domExtraTab === 'penalties' && (
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {Object.entries(reversePenaltiesMap).map(([pk, pv]) => (
                    <div key={pk} className="p-3 rounded-xl bg-red-950/30 border border-red-800/50 space-y-1.5">
                      <div className="text-[12px] font-black text-rose-300">{pv.title}</div>
                      <p className="text-[11px] text-zinc-300 leading-relaxed break-keep">{pv.description}</p>
                      <button
                        type="button"
                        disabled={dispatching || isStoppedToday}
                        onClick={() => handleDispatchCommand({ id: `pen_${pk}`, title: pv.title, body: pv.description, points: -40, timeLimit: 300 }, true)}
                        className="px-3 py-1 rounded-lg bg-amber-700 hover:bg-amber-600 text-white font-black text-[10.5px] cursor-pointer disabled:opacity-40"
                      >
                        페널티 즉시 발사
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {domExtraTab === 'rewards' && (
                <div className="space-y-2">
                  {rewardsList.map((rw) => (
                    <div key={rw.id} className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-700/40 space-y-1.5">
                      <div className="text-[12px] font-black text-emerald-300">{rw.title}</div>
                      <p className="text-[11px] text-zinc-300 leading-relaxed break-keep">{rw.body}</p>
                      <button
                        type="button"
                        disabled={dispatching || isStoppedToday}
                        onClick={() => handleDispatchCommand({ id: rw.id, title: rw.title, body: rw.body, points: rw.points || 0, timeLimit: 180 }, false)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10.5px] cursor-pointer disabled:opacity-40"
                      >
                        포상 하달
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {domExtraTab === 'contract' && slaveContractObj && (
                <div className="p-3.5 rounded-xl bg-rose-950/35 border border-rose-500/50 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-black text-rose-200">{slaveContractObj.title}</span>
                    <span className="text-[10.5px] font-mono text-amber-300">+{slaveContractObj.points || 500}P</span>
                  </div>
                  <p className="text-[11px] text-rose-200/80 break-keep">{slaveContractObj.description}</p>
                  <pre className="p-2.5 rounded-lg bg-black/70 border border-white/10 text-[11px] text-zinc-200 whitespace-pre-wrap font-sans leading-relaxed max-h-[200px] overflow-y-auto">
                    {slaveContractObj.contractText}
                  </pre>
                  <button
                    type="button"
                    disabled={dispatching || isStoppedToday}
                    onClick={() => handleDispatchCommand({
                      id: 'contract_permanent',
                      title: slaveContractObj.title,
                      body: slaveContractObj.contractText,
                      points: slaveContractObj.points || 500,
                      requiresPhoto: true,
                      timeLimit: 600
                    }, false)}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-fuchsia-700 hover:brightness-110 text-white font-black text-[12px] cursor-pointer disabled:opacity-40"
                  >
                    계약서 작성 명령 발사
                  </button>
                </div>
              )}
            </div>
          )}

                    <div className="p-4 rounded-2xl bg-black/70 border border-white/10 space-y-2 pb-6">
            <div className="text-[12px] font-black text-amber-300">{domName} 전용 관찰 메모</div>
            <textarea
              value={ownerNotes}
              onChange={(e) => setOwnerNotes(e.target.value)}
              rows={3}
              placeholder="반응, 페널티 효과 등을 암호화 기록..."
              className="w-full p-3 rounded-xl bg-zinc-950 border border-white/15 text-white text-[12.5px] outline-none resize-none select-text"
            />
            <button
              type="button"
              onClick={handleSaveNotes}
              className="px-4 py-2 rounded-lg bg-amber-700 hover:bg-amber-600 text-white font-bold text-[11.5px] cursor-pointer"
            >
              메모 암호화 저장
            </button>
          </div>
        </div>
      </div>

      {showConfirm && selectedMission && (
        <div className="fixed inset-0 z-[100048] bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-rose-600 p-5 space-y-4">
            <h3 className="text-[15px] font-black text-white">미션 클리어 처리</h3>
            <p className="text-[13px] text-zinc-300 break-keep">
              &ldquo;{selectedMission.title}&rdquo;의 3종 인증을 확인하고 +{selectedMission.points}P를 지급하시겠습니까? (서버 미디어는 즉시 파기됩니다)
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setShowConfirm(false); setSelectedMission(null); }}
                className="flex-1 py-2.5 rounded-xl bg-zinc-700 text-white font-bold text-[12px] cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => handleCompleteMission(selectedMission, true)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-black text-[12px] cursor-pointer"
              >
                클리어 + 포인트 지급
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectPhotoUrl && (
        <div
          onClick={() => setInspectPhotoUrl('')}
          className="fixed inset-0 z-[100050] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
        >
          <img src={inspectPhotoUrl} alt="인증 원본" className="max-h-[85dvh] max-w-full rounded-2xl border border-white/20 object-contain" />
        </div>
      )}
    </div>,
    document.body
  );
}
