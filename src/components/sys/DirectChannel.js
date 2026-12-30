// src/components/sys/DirectChannel.js
// 서버 세션 검증 기반 종단간 암호화 1:1 다이렉트 채널
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import {
  usePrivateVault,
  encChat as encryptText,
  decChat as decryptText,
  setEncChatLocal,
  getEncChatLocal,
  encBroadcast,
  decBroadcast,
  fetchEncryptedPreset,
  getVaultSecurityPolicy,
  subscribeRemoteKillSwitch,
  appendVaultAuditLog,
  CLOUD_DC_STUDIO_KEY,
  fetchDirectStudioConfig,
  saveDirectStudioConfig,
  awardMissionPoints
} from '../../lib/privateVault';
import { fetchVaultMasterPack, subscribeVaultPackUpdates } from './VaultPackLoader';

const SPICY_CHOICE_TEMPLATES = [];
const SPICY_DC_QUICK_CHIPS = [];
const SPICY_DC_OWNER_POOL = [];
const SPICY_DC_PARTNER_POOL = [];

const mergeUniqueStrings = (baseArr = [], extraArr = []) => {
  const seen = new Set();
  const out = [];
  [...(Array.isArray(baseArr) ? baseArr : []), ...(Array.isArray(extraArr) ? extraArr : [])].forEach((s) => {
    const t = String(s || '').trim();
    if (t && !seen.has(t)) { seen.add(t); out.push(t); }
  });
  return out;
};

const mergeUniqueCards = (baseArr = [], extraArr = []) => {
  const seen = new Set();
  const out = [];
  [...(Array.isArray(baseArr) ? baseArr : []), ...(Array.isArray(extraArr) ? extraArr : [])].forEach((c) => {
    if (!c) return;
    const k = c.id || c.title;
    if (k && !seen.has(k)) { seen.add(k); out.push(c); }
  });
  return out;
};

const decodePayload = (content) => {
  const decrypted = decryptText(content);
  try {
    const parsed = JSON.parse(decrypted);
    if (parsed && typeof parsed === 'object' && parsed.text !== undefined) {
      return parsed;
    }
  } catch (e) {}
  return { text: decrypted, isWhisper: false, burnSec: 0, isSelfDestructMedia: false };
};

const triggerHaptic = (pattern) => {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch (e) {}
  }
};

// 고스트 읽기뷰 텍스트
const GHOST_SCRIPTURE =
  '여호와는 나의 목자시니 내게 부족함이 없으리로다 그가 나를 푸른 풀밭에 누이시며 쉴 만한 물 가로 인도하시는도다 내 영혼을 소생시키시고 자기 이름을 위하여 의의 길로 인도하시는도다 ';

// 묵상 읽기 화면
function ReadingPlanView({ onUnlock }) {
  const [clickCount, setClickCount] = useState(0);
  const resetTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleTitleClick = () => {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    if (clickCount + 1 >= 3) {
      triggerHaptic([30, 50, 30]);
      setClickCount(0);
      onUnlock();
    } else {
      setClickCount((prev) => prev + 1);
      resetTimerRef.current = setTimeout(() => setClickCount(0), 1000);
    }
  };

  return (
    <div
      style={{ colorScheme: 'light' }}
      className="fixed inset-0 z-[250] bg-[#f8fafc] text-slate-800 flex flex-col font-sans select-none overflow-y-auto h-[100dvh]"
    >
      <header className="px-4 py-3 pt-[max(12px,env(safe-area-inset-top))] bg-white border-b border-slate-200 flex items-center justify-between shadow-2xs shrink-0">
        <div className="flex items-center gap-2 cursor-pointer" onClick={handleTitleClick}>
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
          <h2 className="text-[14px] font-black tracking-tight text-slate-900">
            2026 맥체인 성경 통독 묵상표
          </h2>
        </div>
        <span className="text-[11px] font-mono text-slate-400">사역 관리 본부</span>
      </header>
      <main className="p-4 space-y-3 flex-1 max-w-lg mx-auto w-full text-[12px]">
        <div className="bg-white border border-slate-200 p-3.5 rounded-lg space-y-2 shadow-2xs">
          <span className="text-[10.5px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">오늘의 통독 본문</span>
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between items-center py-1 border-b border-slate-100">
              <span className="font-bold">창세기 26장</span>
              <span className="text-slate-400 text-[11px]">이삭의 그랄 언약과 우물</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-100">
              <span className="font-bold">마태복음 25장</span>
              <span className="text-slate-400 text-[11px]">열 처녀 비유와 달란트</span>
            </div>
          </div>
        </div>
        <p className="text-center text-[10px] text-slate-400 pt-6">
          * 상단 타이틀을 빠르게 세 번 탭하면 복귀합니다.
        </p>
      </main>
    </div>
  );
}

// 화면 잠금 오버레이
function ScreenLockOverlay({ lockData, isMeOwner, onUnlockByPassword, onForceUnlockByOwner }) {
  const [passInput, setPassInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [failCount, setFailCount] = useState(0);
  const [lockCooldown, setLockCooldown] = useState(0);

  useEffect(() => {
    triggerHaptic([100, 80, 100, 200]);
  }, []);

  useEffect(() => {
    if (lockCooldown <= 0) return undefined;
    const t = setTimeout(() => setLockCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [lockCooldown]);

  const handleTryUnlock = () => {
    if (lockCooldown > 0) return;
    const targetPass = (lockData.password || '').trim();
    if (passInput.trim() === targetPass) {
      triggerHaptic([50, 100, 200]);
      setFailCount(0);
      setErrorMsg('');
      appendVaultAuditLog({
        type: 'screenlock_unlock',
        severity: 'info',
        detail: '화면 잠금 해제 암호 일치'
      }).catch(() => {});
      onUnlockByPassword();
    } else {
      triggerHaptic([200, 100, 200]);
      const nextFails = failCount + 1;
      setFailCount(nextFails);
      setPassInput('');
      if (nextFails >= 5) {
        setLockCooldown(15);
        setFailCount(0);
        setErrorMsg('5회 오입력으로 15초간 입력이 제한됩니다.');
        appendVaultAuditLog({
          type: 'screenlock_lockout',
          severity: 'warn',
          detail: '화면 잠금 해제 5회 연속 실패 — 15초 대기 발동'
        }).catch(() => {});
      } else {
        setErrorMsg(`암호가 일치하지 않습니다 (${nextFails}/5회).`);
      }
    }
  };

  return (
    <div
      style={{ colorScheme: 'dark' }}
      className="fixed inset-0 z-[380] bg-[#080205]/95 backdrop-blur-2xl flex flex-col items-center justify-center p-5 text-center select-none animate-fade-in h-[100dvh]"
    >
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-rose-950/80 via-[#120408] to-black border-2 border-rose-600 p-6 shadow-[0_0_60px_rgba(225,29,72,0.7)] space-y-5">
        <div className="w-16 h-16 mx-auto rounded-full bg-rose-600/20 border border-rose-500 flex items-center justify-center text-3xl animate-pulse shadow-[0_0_25px_rgba(244,63,94,0.6)]">
          ⛓️
        </div>

        <div className="space-y-1.5">
          <span className="text-[10.5px] font-mono font-black tracking-widest text-rose-400 uppercase block">
            SCREEN LOCK ACTIVE
          </span>
          <h2 className="text-[20px] font-black text-white leading-snug">
            화면 잠금 모드 활성화
          </h2>
        </div>

        <div className="p-4 rounded-2xl bg-black/60 border border-rose-500/40 text-[13.5px] font-bold text-rose-100 leading-relaxed whitespace-pre-wrap break-keep max-h-[30vh] overflow-y-auto hide-scrollbar">
          {lockData.command || '화면 잠금 모드가 활성화되어 있습니다.'}
        </div>

        {!isMeOwner ? (
          <div className="space-y-2.5 pt-1">
            <input
              type="text"
              disabled={lockCooldown > 0}
              value={passInput}
              onChange={(e) => {
                setPassInput(e.target.value);
                setErrorMsg('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleTryUnlock()}
              placeholder={lockCooldown > 0 ? `${lockCooldown}초 후 재시도 가능` : '해제 암호 입력...'}
              className="w-full px-4 py-3 rounded-xl bg-black border border-rose-500/60 text-center text-white font-bold text-[15px] outline-none focus:border-rose-400 select-text disabled:opacity-45"
            />
            {errorMsg && <p className="text-[11px] font-bold text-amber-400">{errorMsg}</p>}
            <button
              type="button"
              disabled={lockCooldown > 0}
              onClick={handleTryUnlock}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-black text-[13.5px] shadow-[0_0_20px_rgba(244,63,94,0.5)] cursor-pointer active:scale-95 transition-all disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {lockCooldown > 0 ? `잠금 대기 (${lockCooldown}초)` : '잠금 해제하기 🔓'}
            </button>
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            <p className="text-[11px] text-rose-300 font-mono">
              상대방 화면이 잠금 상태입니다 (해제 코드: {lockData.password || '-'})
            </p>
            <button
              type="button"
              onClick={onForceUnlockByOwner}
              className="w-full py-3 rounded-xl bg-white text-slate-950 font-black text-[13px] cursor-pointer active:scale-95 transition-all"
            >
              즉시 잠금 해제 🔓
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// 강조 알림 팝업
function HighlightAlertPopup({ data, onClose }) {
  useEffect(() => {
    triggerHaptic([80, 40, 120, 40, 250, 60, 400]);
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[350] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer overflow-hidden animate-fade-in select-none"
    >
      <div className="absolute w-[320px] h-[320px] rounded-full bg-rose-600/25 blur-3xl animate-ping pointer-events-none" />
      <div className="absolute w-[450px] h-[450px] rounded-full bg-gradient-to-tr from-rose-900/40 via-fuchsia-900/30 to-amber-600/20 blur-2xl animate-pulse pointer-events-none" />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-sm bg-black/95 border-2 border-rose-500 rounded-2xl p-6 text-center space-y-4 shadow-[0_0_50px_rgba(244,63,94,0.6)]"
      >
        <div className="inline-block px-3 py-1 rounded-full bg-rose-950 border border-rose-500/60 text-rose-300 font-mono text-[11px] tracking-widest uppercase shadow-[0_0_15px_#f43f5e] animate-pulse">
          ⚡ PRIORITY ALERT ⚡
        </div>

        <h2 className="text-[22px] sm:text-[25px] font-black text-white tracking-tight drop-shadow-[0_0_20px_#ff0055] leading-tight break-keep">
          {data.title || 'NEW ALERT'}
        </h2>

        <p className="text-[13.5px] text-rose-200/90 leading-relaxed font-medium drop-shadow-sm whitespace-pre-wrap break-keep">
          {data.subtitle || ''}
        </p>

        <div className="pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 bg-gradient-to-r from-rose-700 via-rose-600 to-amber-600 text-white font-bold rounded-xl text-[13px] shadow-[0_0_20px_rgba(225,29,72,0.8)] active:scale-95 transition-all cursor-pointer"
          >
            확인 (닫기)
          </button>
        </div>
      </div>
    </div>
  );
}

// 10초 휘발 손글씨·스케치 카드 모달
function SketchPadModal({ onSendSketch, onClose }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [strokeColor, setStrokeColor] = useState('#FB7185');
  const [hasStroke, setHasStroke] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0D0B10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const handleDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawingRef.current = true;
    setHasStroke(true);
    const { x, y } = getCoords(e);
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleMove = (e) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const { x, y } = getCoords(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0D0B10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const handleExport = () => {
    if (!canvasRef.current || !hasStroke) return alert('손글씨나 그림을 먼저 그려주세요.');
    const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
    onSendSketch(dataUrl);
  };

  return (
    <div style={{ colorScheme: 'dark' }} className="fixed inset-0 z-[370] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none animate-fade-in">
      <div className="w-full max-w-sm bg-[#111116] border-2 border-rose-500/70 rounded-2xl p-4 space-y-3 shadow-[0_0_40px_rgba(244,63,94,0.45)]">
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <span className="text-[12.5px] font-black text-rose-300">✍️ 10초 휘발 손글씨 · 스케치</span>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white text-sm font-bold cursor-pointer">✕</button>
        </div>
        <canvas
          ref={canvasRef}
          width={340}
          height={240}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={() => { drawingRef.current = false; }}
          onPointerCancel={() => { drawingRef.current = false; }}
          className="w-full aspect-[17/12] rounded-xl border border-rose-500/40 touch-none cursor-crosshair block"
        />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {['#FB7185', '#FFFFFF', '#FBBF24', '#F472B6'].map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setStrokeColor(col)}
                className={`w-6 h-6 rounded-full border-2 cursor-pointer ${strokeColor === col ? 'border-white scale-110' : 'border-white/20'}`}
                style={{ backgroundColor: col }}
              />
            ))}
          </div>
          <button type="button" onClick={handleClear} className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold text-slate-300 cursor-pointer">지우기</button>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-black text-[12.5px] cursor-pointer active:scale-95 transition-all"
        >
          🔥 10초 휘발 손글씨 전송
        </button>
      </div>
    </div>
  );
}

// 양방향 퀴즈/카드/블라인드 투표 모달
function InteractiveCardModal({ card, isMeOwner, ownerName, targetName, uploadBucket, onSubmitAnswer, onTriggerRandomMismatch, onClose }) {
  const [textInput, setTextInput] = useState('');
  const [choicePick, setChoicePick] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const myDone = isMeOwner ? card.ownerDone : card.partnerDone;
  const peerDone = isMeOwner ? card.partnerDone : card.ownerDone;
  const bothDone = Boolean(card.ownerDone && card.partnerDone);
  const isChoice = card.requireType === 'choice';
  const isChoiceMatched = isChoice && bothDone && card.ownerAnswer === card.partnerAnswer;
  const peerName = isMeOwner ? (targetName || '상대방') : (ownerName || '상대방');

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (directChoice = null) => {
    if (isChoice) {
      const picked = directChoice || choicePick;
      if (!picked) return alert('A 또는 B 중 하나를 선택하세요!');
      setIsSubmitting(true);
      await onSubmitAnswer(picked);
      setIsSubmitting(false);
      return;
    }
    if (card.requireType === 'text' && !textInput.trim()) {
      return alert('답변을 입력해주세요!');
    }
    if (card.requireType === 'photo' && !photoFile && !photoPreview) {
      return alert('인증 사진을 첨부해주세요!');
    }

    setIsSubmitting(true);
    let finalAnswer = textInput.trim();

    if (card.requireType === 'photo' && photoFile) {
      try {
        const fileExt = photoFile.name.split('.').pop();
        const fileName = `mission_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.${fileExt}`;
        const { error: upErr } = await supabase.storage.from(uploadBucket).upload(fileName, photoFile);
        if (!upErr) {
          const { data: pUrl } = supabase.storage.from(uploadBucket).getPublicUrl(fileName);
          finalAnswer = pUrl.publicUrl;
        }
      } catch (e) {}
    }

    await onSubmitAnswer(finalAnswer);
    setIsSubmitting(false);
  };

  return (
    <div
      style={{ colorScheme: 'dark' }}
      className="fixed inset-0 z-[360] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in select-none"
    >
      <div className="relative w-full max-w-sm bg-[#111116] border-2 border-amber-500/80 rounded-2xl p-5 text-center space-y-4 shadow-[0_0_40px_rgba(245,158,11,0.4)] max-h-[88dvh] overflow-y-auto hide-scrollbar">
        <div className="flex justify-between items-center border-b border-white/10 pb-2">
          <span className="text-[10.5px] font-mono font-black text-amber-300 bg-amber-950/80 border border-amber-500/50 px-2.5 py-0.5 rounded-full animate-pulse">
            {isChoice ? '🔥 양자택일 블라인드 투표' : '양방향 인터랙티브 카드'}
          </span>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white font-bold text-sm cursor-pointer p-1">
            ✕
          </button>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-[18px] font-black text-white drop-shadow-[0_0_10px_#f59e0b] leading-tight break-keep">
            {card.title}
          </h3>
          <p className="text-[12.5px] text-amber-100/90 leading-relaxed font-medium break-keep">
            {card.description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-black/40 border border-white/10 text-[11px] font-mono">
          <div className={`p-1.5 rounded-lg border ${card.ownerDone ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 font-bold' : 'bg-white/5 border-white/10 text-slate-400'}`}>
            <span>{ownerName || 'OWNER'}: {card.ownerDone ? '선택 완료 ✓' : '고르는 중...'}</span>
          </div>
          <div className={`p-1.5 rounded-lg border ${card.partnerDone ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 font-bold' : 'bg-white/5 border-white/10 text-slate-400'}`}>
            <span>{targetName || 'PARTNER'}: {card.partnerDone ? '선택 완료 ✓' : '고르는 중...'}</span>
          </div>
        </div>

        {!myDone ? (
          <div className="space-y-3 pt-1">
            {isChoice ? (
              <div className="space-y-2">
                {[
                  { key: 'A', label: card.optionA || '선택지 A' },
                  { key: 'B', label: card.optionB || '선택지 B' }
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setChoicePick(opt.label);
                      handleSubmit(opt.label);
                    }}
                    className="w-full p-3.5 rounded-xl bg-gradient-to-r from-rose-950/80 to-black hover:from-rose-700 hover:to-amber-700 border border-rose-500/60 text-left flex items-center gap-2.5 cursor-pointer active:scale-95 transition-all"
                  >
                    <span className="w-6 h-6 rounded-full bg-amber-500 text-black font-mono font-black text-xs flex items-center justify-center shrink-0">{opt.key}</span>
                    <span className="text-[12.5px] font-black text-white break-keep">{opt.label}</span>
                  </button>
                ))}
              </div>
            ) : card.requireType === 'text' ? (
              <textarea
                rows={3}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="응답 내용을 입력해주세요..."
                className="w-full p-2.5 rounded-xl bg-[#1c1c24] border border-white/20 text-[14px] text-white outline-none resize-none focus:border-amber-400 select-text"
              />
            ) : (
              <div className="space-y-2">
                <input type="file" ref={fileRef} accept="image/*" className="hidden" onChange={handlePhotoSelect} />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full py-3 border-2 border-dashed border-amber-500/60 rounded-xl bg-white/5 text-[12px] font-bold text-amber-200 hover:bg-white/10 cursor-pointer"
                >
                  {photoPreview ? '사진 변경하기' : '사진 첨부하기'}
                </button>
                {photoPreview && (
                  <img src={photoPreview} alt="첨부 이미지" className="w-full h-32 object-cover rounded-xl border border-white/20" />
                )}
              </div>
            )}

            {!isChoice && (
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isSubmitting}
                className="w-full py-2.5 bg-gradient-to-r from-amber-600 via-rose-600 to-amber-700 text-white font-bold rounded-xl text-[13px] shadow-[0_0_20px_rgba(245,158,11,0.6)] cursor-pointer active:scale-95 transition-all"
              >
                {isSubmitting ? '인증 업로드 중...' : '응답 제출하기'}
              </button>
            )}
          </div>
        ) : bothDone ? (
          <div className="space-y-3">
            <div className={`p-3.5 rounded-xl border text-left space-y-2 ${isChoiceMatched ? 'bg-emerald-950/50 border-emerald-500' : 'bg-rose-950/40 border-rose-500/70'}`}>
              <div className="text-center font-black text-[13px] text-white">
                {isChoice ? (isChoiceMatched ? '💘 완벽 일치! (+10% SYNC · +25P)' : '🔥 취향 불일치! 즉석 수치 미션 찬스') : '✓ 양측 응답 동시 공개'}
              </div>
              <div className="p-2 rounded-lg bg-black/50 text-[11.5px]">
                <span className="text-amber-300 font-bold">{ownerName}: </span>
                <span className="text-white break-keep">{card.ownerAnswer}</span>
              </div>
              <div className="p-2 rounded-lg bg-black/50 text-[11.5px]">
                <span className="text-rose-300 font-bold">{targetName}: </span>
                <span className="text-white break-keep">{card.partnerAnswer}</span>
              </div>
            </div>
            {isChoice && !isChoiceMatched && typeof onTriggerRandomMismatch === 'function' && (
              <button
                type="button"
                onClick={() => { onTriggerRandomMismatch(); onClose(); }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-fuchsia-600 text-white font-black text-[12px] cursor-pointer"
              >
                🎲 불일치 기념 랜덤 수치 미션 즉시 투하!
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-200 text-[12px] font-bold space-y-1 animate-pulse">
            <div>블라인드 선택 완료 ✓</div>
            <div className="text-[10.5px] text-slate-400 font-normal break-keep">
              {peerName}이 선택을 마치면 결과가 동시에 공개됩니다...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 마스터 설정 스튜디오
function StudioConfigModal({
  currentConfig,
  ownerPool,
  partnerPool,
  wordDict,
  cardTemplates,
  onSave,
  onTriggerCard,
  onActivateScreenLock,
  onPurgeMessages,
  defaultLockCommand = '',
  defaultLockPassword = '',
  ownerName = 'OWNER',
  targetName = 'PARTNER',
  onClose
}) {
  const [activeTab, setActiveTab] = useState('lock');

  const [keywords, setKeywords] = useState(currentConfig.keywords.join(', '));
  const [title, setTitle] = useState(currentConfig.title);
  const [subtitle, setSubtitle] = useState(currentConfig.subtitle);

  const [sMissionsText, setSMissionsText] = useState(ownerPool.join('\n'));
  const [hMissionsText, setHMissionsText] = useState(partnerPool.join('\n'));
  const [wordsText, setWordsText] = useState(wordDict.join(', '));

  const [cardTitle, setCardTitle] = useState('');
  const [cardDesc, setCardDesc] = useState('');
  const [cardType, setCardType] = useState('choice');
  const [cardOptionA, setCardOptionA] = useState('');
  const [cardOptionB, setCardOptionB] = useState('');

  const [lockCommand, setLockCommand] = useState(defaultLockCommand || '');
  const [lockPassword, setLockPassword] = useState(defaultLockPassword || '');

  const handleSaveAll = () => {
    const kwArr = keywords.split(',').map((s) => s.trim()).filter(Boolean);
    const sArr = sMissionsText.split('\n').map((s) => s.trim()).filter(Boolean);
    const hArr = hMissionsText.split('\n').map((s) => s.trim()).filter(Boolean);
    const wArr = wordsText.split(',').map((s) => s.trim()).filter(Boolean);

    onSave({
      config: {
        keywords: kwArr.length ? kwArr : currentConfig.keywords,
        title: title.trim() || currentConfig.title,
        subtitle: subtitle.trim() || currentConfig.subtitle
      },
      ownerPool: sArr.length ? sArr : ownerPool,
      partnerPool: hArr.length ? hArr : partnerPool,
      wordDict: wArr,
      newCard: cardTitle ? { id: Date.now(), title: cardTitle, description: cardDesc, requireType: cardType, optionA: cardOptionA || '선택 A', optionB: cardOptionB || '선택 B' } : null
    });
    onClose();
  };

  return (
    <div
      style={{ colorScheme: 'dark' }}
      className="fixed inset-0 z-[400] bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 select-none"
    >
      <div className="w-full max-w-lg bg-[#121217] border border-amber-500/50 rounded-2xl p-4 sm:p-5 shadow-2xl text-slate-100 font-sans space-y-3.5 max-h-[90dvh] flex flex-col">
        <div className="flex justify-between items-center border-b border-white/10 pb-2.5 shrink-0 gap-2">
          <div className="min-w-0">
            <h3 className="text-[14.5px] sm:text-[15px] font-black text-amber-300 truncate">{ownerName} 전용 채널 설정</h3>
            <p className="text-[10px] text-slate-400 truncate">관리자 전용 설정 창입니다.</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white font-bold text-base cursor-pointer p-1 shrink-0">
            ✕
          </button>
        </div>

        <div className="flex gap-1 p-1 bg-white/5 rounded-xl text-[11px] font-bold shrink-0 overflow-x-auto hide-scrollbar">
          {[
            { id: 'lock', label: '화면 잠금', activeBg: 'bg-rose-600' },
            { id: 'missions', label: '랜덤 항목', activeBg: 'bg-amber-600' },
            { id: 'words', label: '키워드 사전', activeBg: 'bg-amber-600' },
            { id: 'cards', label: '카드 관리', activeBg: 'bg-amber-600' },
            { id: 'keywords', label: '강조 알림', activeBg: 'bg-amber-600' },
            { id: 'purge', label: '🧹 일괄 소거', activeBg: 'bg-red-700' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-1.5 px-2.5 rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === tab.id ? `${tab.activeBg} text-white shadow` : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 text-[12px] pr-0.5 hide-scrollbar">
          {activeTab === 'lock' && (
            <div className="space-y-3 p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40">
              <span className="font-black text-rose-300 text-[13px] block">
                {targetName} 화면 잠금 실행
              </span>
              <p className="text-[11px] text-slate-300 leading-relaxed break-keep">
                실행 시 상대방 화면이 잠금 상태로 전환되며 해제 코드 입력 또는 관리자 해제 전까지 유지됩니다.
              </p>
              <div>
                <label className="block font-bold text-rose-200 mb-1">화면에 표시할 안내 문구</label>
                <textarea
                  rows={3}
                  value={lockCommand}
                  onChange={(e) => setLockCommand(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-white/15 p-2.5 rounded-lg text-white outline-none resize-none select-text"
                />
              </div>
              <div>
                <label className="block font-bold text-rose-200 mb-1">해제 코드 설정</label>
                <input
                  type="text"
                  value={lockPassword}
                  onChange={(e) => setLockPassword(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-white/15 px-3 py-2 rounded-lg text-amber-300 font-bold outline-none select-text"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onActivateScreenLock({ active: true, command: lockCommand, password: lockPassword });
                  onClose();
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-black text-[12.5px] shadow-[0_0_20px_rgba(244,63,94,0.5)] cursor-pointer active:scale-95 transition-all"
              >
                {targetName} 화면 잠금 실행
              </button>
            </div>
          )}

          {activeTab === 'missions' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setSMissionsText(SPICY_DC_OWNER_POOL.join('\n'));
                  setHMissionsText(SPICY_DC_PARTNER_POOL.join('\n'));
                }}
                className="w-full py-2 rounded-xl bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/50 text-rose-200 font-black text-[11px] cursor-pointer"
              >
                🔥 수치 · 고수위 직설 미션 풀로 자동 채우기
              </button>
              <div>
                <label className="block font-bold text-rose-300 mb-1">
                  1. {ownerName} → {targetName} 항목 (줄바꿈 구분)
                </label>
                <textarea
                  rows={4}
                  value={sMissionsText}
                  onChange={(e) => setSMissionsText(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-white/15 p-2.5 rounded-lg text-white outline-none resize-none leading-relaxed select-text"
                />
              </div>
              <div>
                <label className="block font-bold text-purple-300 mb-1">
                  2. {targetName} → {ownerName} 항목 (줄바꿈 구분)
                </label>
                <textarea
                  rows={4}
                  value={hMissionsText}
                  onChange={(e) => setHMissionsText(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-white/15 p-2.5 rounded-lg text-white outline-none resize-none leading-relaxed select-text"
                />
              </div>
            </div>
          )}

          {activeTab === 'words' && (
            <div className="space-y-2">
              <label className="block font-bold text-amber-300">
                LV.3 자동 메시지 키워드 사전 (쉼표 구분)
              </label>
              <textarea
                rows={5}
                value={wordsText}
                onChange={(e) => setWordsText(e.target.value)}
                className="w-full bg-[#1c1c24] border border-white/15 p-2.5 rounded-lg text-amber-200 outline-none resize-none leading-relaxed select-text"
              />
            </div>
          )}

          {activeTab === 'cards' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-2">
                <span className="font-bold text-amber-300 block">새 인터랙티브 카드 생성</span>
                <input
                  type="text"
                  placeholder="카드 제목"
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-white/15 p-2 rounded-lg text-white outline-none select-text"
                />
                <textarea
                  rows={2}
                  placeholder="카드 설명"
                  value={cardDesc}
                  onChange={(e) => setCardDesc(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-white/15 p-2 rounded-lg text-white outline-none resize-none select-text"
                />
                <div className="flex gap-2 items-center">
                  <span className="text-slate-400 text-[10.5px]">입력 방식:</span>
                  <select
                    value={cardType}
                    onChange={(e) => setCardType(e.target.value)}
                    className="bg-[#1c1c24] border border-white/20 px-2 py-1 rounded text-white font-bold"
                  >
                    <option value="choice">🔥 양자택일 블라인드 투표 (A vs B)</option>
                    <option value="text">텍스트 답변 제출</option>
                    <option value="photo">이미지 첨부</option>
                  </select>
                </div>
                {cardType === 'choice' && (
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <input type="text" placeholder="선택지 A..." value={cardOptionA} onChange={(e) => setCardOptionA(e.target.value)} className="bg-[#1c1c24] border border-rose-500/40 p-2 rounded-lg text-white text-[11px] outline-none select-text" />
                    <input type="text" placeholder="선택지 B..." value={cardOptionB} onChange={(e) => setCardOptionB(e.target.value)} className="bg-[#1c1c24] border border-amber-500/40 p-2 rounded-lg text-white text-[11px] outline-none select-text" />
                  </div>
                )}
              </div>

              <div className="space-y-1.5 pt-1">
                <span className="font-bold text-slate-300 block">등록된 카드 목록</span>
                {cardTemplates.map((c, i) => (
                  <div key={c.id || i} className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-amber-200 block truncate">{c.title}</span>
                      <span className="text-[9.5px] text-slate-400">{c.requireType === 'choice' ? '🔥 A vs B 블라인드 투표' : c.requireType === 'photo' ? '📷 사진인증' : '✍️ 텍스트답변'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTriggerCard(c)}
                      className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg text-[10.5px] cursor-pointer shadow shrink-0"
                    >
                      실행
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'keywords' && (
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-rose-300 mb-1">트리거 키워드 (쉼표 구분)</label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-white/15 px-3 py-2 rounded-lg text-rose-100 outline-none select-text"
                />
              </div>
              <div>
                <label className="block font-bold text-rose-300 mb-1">팝업 메인 타이틀</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-white/15 px-3 py-2 rounded-lg text-white font-bold outline-none select-text"
                />
              </div>
              <div>
                <label className="block font-bold text-rose-300 mb-1">팝업 상세 메시지</label>
                <textarea
                  rows={3}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full bg-[#1c1c24] border border-white/15 px-3 py-2 rounded-lg text-slate-200 outline-none resize-none font-normal select-text"
                />
              </div>
            </div>
          )}

          {activeTab === 'purge' && (
            <div className="space-y-3 p-3.5 rounded-xl bg-red-950/30 border border-red-500/40">
              <span className="font-black text-rose-300 text-[13px] block">🧹 1:1 채널 대화 일괄 소거</span>
              <p className="text-[11px] text-slate-300 leading-relaxed break-keep">
                DB와 스토리지 첨부파일을 포함해 양측 화면에서 대화를 즉시 영구 삭제합니다. (삭제 이력은 감사 로그에 기록됩니다)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { onPurgeMessages(10); onClose(); }}
                  className="py-2.5 rounded-xl bg-amber-700 hover:bg-amber-600 text-white font-black text-[12px] cursor-pointer"
                >
                  최근 10건 일괄 소거
                </button>
                <button
                  type="button"
                  onClick={() => { onPurgeMessages('all'); onClose(); }}
                  className="py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-white font-black text-[12px] cursor-pointer"
                >
                  🚨 전체 대화 영구 소거
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-white/10 shrink-0">
          <button type="button" onClick={onClose} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-slate-300 rounded-lg font-bold cursor-pointer">
            닫기
          </button>
          <button type="button" onClick={handleSaveAll} className="px-4 py-1.5 bg-gradient-to-r from-amber-600 to-rose-600 text-white font-bold rounded-lg shadow-md cursor-pointer">
            설정 저장 적용
          </button>
        </div>
      </div>
    </div>
  );
}
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

// 1:1 다이렉트 채널
export default function DirectChannel({ currentUser, setActiveScreen }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isPeerOnline, setIsPeerOnline] = useState(false);
  const [themeLevel, setThemeLevel] = useState(1);

  const [syncScore, setSyncScore] = useState(() => {
    try {
      const encSaved = getEncChatLocal('gtc_cfg_dc_score_e', null);
      if (encSaved !== null && !Number.isNaN(Number(encSaved))) return Number(encSaved);
      const legacy = localStorage.getItem('gtc_cfg_dc_score');
      if (legacy) {
        setEncChatLocal('gtc_cfg_dc_score_e', Number(legacy));
        localStorage.removeItem('gtc_cfg_dc_score');
        return Number(legacy);
      }
      return 69;
    } catch {
      return 69;
    }
  });

  const [isTempMode, setIsTempMode] = useState(false);
  const [activeRevealId, setActiveRevealId] = useState(null);
  const [burnTimers, setBurnTimers] = useState({});

  const [peerTouch, setPeerTouch] = useState(null);
  const [isHeartbeating, setIsHeartbeating] = useState(false);
  const [isReadingView, setIsReadingView] = useState(false);
  const [isPrivacyBlurred, setIsPrivacyBlurred] = useState(false);
  const [blurPrivacyEnabled, setBlurPrivacyEnabled] = useState(() => Boolean(getVaultSecurityPolicy().blurChatOnWindowBlur));

  const [veiledMessageIds, setVeiledMessageIds] = useState(new Set());
  const [hasVeilBanner, setHasVeilBanner] = useState(false);

  const [isHoldingHand, setIsHoldingHand] = useState(false);
  const [isPeerHoldingHand, setIsPeerHoldingHand] = useState(false);
  const [bodyTemp, setBodyTemp] = useState(36.5);
  const [isPeerTyping, setIsPeerTyping] = useState(false);
  const [isGhostTyping, setIsGhostTyping] = useState(false);

  const [activeAlertPopup, setActiveAlertPopup] = useState(null);
  const [showMasterConfig, setShowMasterConfig] = useState(false);
  const [activeCard, setActiveCard] = useState(null);

  // 1. 화면 잠금 상태
  const [screenLockData, setScreenLockData] = useState(null);

  // 2. 실시간 음성 녹음 상태
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const voiceRecorderRef = useRef(null);
  const voiceStreamRef = useRef(null);
  const voiceChunksRef = useRef([]);

  // 3. 퀵 메시지 · 리듬 햅틱 패드 · 10초 손글씨 스케치 상태
  const [showQuickChips, setShowQuickChips] = useState(false);
  const [showRhythmPad, setShowRhythmPad] = useState(false);
  const [showSketchModal, setShowSketchModal] = useState(false);
  const [rhythmTaps, setRhythmTaps] = useState([]);
  const [rhythmFlash, setRhythmFlash] = useState(false);

  const [quickChips, setQuickChips] = useState(SPICY_DC_QUICK_CHIPS);
  const [defaultLockMeta, setDefaultLockMeta] = useState({ command: '', password: '' });

  const [triggerConfig, setTriggerConfig] = useState(() => {
    const saved = getEncChatLocal('gtc_cfg_dc_trig', null);
    return saved || { keywords: [], title: '', subtitle: '' };
  });

  const [ownerPool, setOwnerPool] = useState(() => {
    const s = getEncChatLocal('gtc_cfg_dc_p1', null);
    return Array.isArray(s) && s.length ? s : SPICY_DC_OWNER_POOL;
  });

  const [partnerPool, setPartnerPool] = useState(() => {
    const s = getEncChatLocal('gtc_cfg_dc_p2', null);
    return Array.isArray(s) && s.length ? s : SPICY_DC_PARTNER_POOL;
  });

  const [wordDict, setWordDict] = useState(() => {
    const s = getEncChatLocal('gtc_cfg_dc_dict', null);
    return Array.isArray(s) ? s : [];
  });

  const [cardTemplates, setCardTemplates] = useState(() => {
    const s = getEncChatLocal('gtc_cfg_dc_cards', null);
    return Array.isArray(s) && s.length ? s : SPICY_CHOICE_TEMPLATES;
  });

  const recentMsgTimesRef = useRef([]);
  const typingTimeoutRef = useRef(null);
  const heartbeatTimeoutRef = useRef(null);
  const lastTouchBroadcastRef = useRef(0);
  const chatContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const selfDestructFileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const broadcastChannelRef = useRef(null);

  const vault = usePrivateVault();
  const manifest = vault.manifest;
  const tbl = manifest?.tables || {};
  const sk = manifest?.syncKeys || {};
  const bkt = manifest?.buckets || {};
  const pulseTag = manifest?.pulseSenderTag || 'SYS_PULSE';
  const isOwner = Boolean(vault.authorized && vault.role === 'owner' && manifest);
  const isPartner = Boolean(vault.authorized && vault.role === 'target' && manifest);
  const ownerName = vault.ownerName || 'ADMIN';
  const targetName = vault.targetName || 'USER';
  const currentUserName = vault.userName || (isOwner ? ownerName : targetName);
  const targetPeerName = isPartner ? ownerName : targetName;

  useEffect(() => {
    if (!vault.authorized) return;
    let alive = true;
    fetchEncryptedPreset(sk.chatPresets, null).then((presets) => {
      if (!alive || !presets) return;
      if (Array.isArray(presets.quickChips)) setQuickChips(presets.quickChips);
      setDefaultLockMeta({
        command: presets.defaultLockCommand || '',
        password: presets.defaultLockPassword || ''
      });
      if (presets.triggerConfig) {
        setTriggerConfig((prev) => (prev?.keywords?.length ? prev : presets.triggerConfig));
      }
      if (Array.isArray(presets.ownerPool)) {
        setOwnerPool((prev) => (prev.length ? prev : presets.ownerPool));
      }
      if (Array.isArray(presets.partnerPool)) {
        setPartnerPool((prev) => (prev.length ? prev : presets.partnerPool));
      }
      if (Array.isArray(presets.wordDict)) {
        setWordDict((prev) => (prev.length ? prev : presets.wordDict));
      }
      if (Array.isArray(presets.cardTemplates)) {
        setCardTemplates((prev) => (prev.length > SPICY_CHOICE_TEMPLATES.length ? prev : [...SPICY_CHOICE_TEMPLATES, ...presets.cardTemplates]));
      }
    });
    if (isOwner) {
      fetchVaultMasterPack().then((pk) => {
        if (!alive || !pk?.directChannel) return;
        const dcPack = pk.directChannel;
        if (Array.isArray(dcPack.quickChips) && dcPack.quickChips.length) {
          setQuickChips((prev) => mergeUniqueStrings(prev, dcPack.quickChips));
        }
        if (Array.isArray(dcPack.ownerPool) && dcPack.ownerPool.length) {
          setOwnerPool((prev) => mergeUniqueStrings(prev, dcPack.ownerPool));
        }
        if (Array.isArray(dcPack.partnerPool) && dcPack.partnerPool.length) {
          setPartnerPool((prev) => mergeUniqueStrings(prev, dcPack.partnerPool));
        }
        if (Array.isArray(dcPack.choiceTemplates) && dcPack.choiceTemplates.length) {
          setCardTemplates((prev) => mergeUniqueCards(prev, dcPack.choiceTemplates));
        }
      });
    }
    fetchDirectStudioConfig(null).then((cloudCfg) => {
      if (!alive || !cloudCfg) return;
      if (cloudCfg.config) setTriggerConfig(cloudCfg.config);
      if (Array.isArray(cloudCfg.ownerPool) && cloudCfg.ownerPool.length) setOwnerPool(cloudCfg.ownerPool);
      if (Array.isArray(cloudCfg.partnerPool) && cloudCfg.partnerPool.length) setPartnerPool(cloudCfg.partnerPool);
      if (Array.isArray(cloudCfg.wordDict)) setWordDict(cloudCfg.wordDict);
      if (Array.isArray(cloudCfg.cardTemplates) && cloudCfg.cardTemplates.length) setCardTemplates(cloudCfg.cardTemplates);
    });
    const unsubPack = isOwner
      ? subscribeVaultPackUpdates((pk) => {
          if (!alive || !pk?.directChannel) return;
          const dcPack = pk.directChannel;
          if (Array.isArray(dcPack.quickChips)) setQuickChips((prev) => mergeUniqueStrings(prev, dcPack.quickChips));
          if (Array.isArray(dcPack.ownerPool)) setOwnerPool((prev) => mergeUniqueStrings(prev, dcPack.ownerPool));
          if (Array.isArray(dcPack.partnerPool)) setPartnerPool((prev) => mergeUniqueStrings(prev, dcPack.partnerPool));
          if (Array.isArray(dcPack.choiceTemplates)) setCardTemplates((prev) => mergeUniqueCards(prev, dcPack.choiceTemplates));
        })
      : () => {};
    return () => { alive = false; unsubPack(); };
  }, [vault.authorized, isOwner, sk.chatPresets]);

  // 🛡️ 탭 이탈·화면 잠금 시 자동 성경 묵상표 위장 + 포커스 이탈 블러 가림막 + 원격 Kill-Switch
  useEffect(() => {
    if (!isPartner && !isOwner) return undefined;

    const triggerInstantDisguise = () => {
      if (voiceRecorderRef.current && voiceRecorderRef.current.state === 'recording') {
        try { voiceRecorderRef.current.stop(); } catch (_) {}
      }
      setIsVoiceRecording(false);
      setActiveAlertPopup(null);
      setActiveCard(null);
      setShowMasterConfig(false);
      setIsReadingView(true);
    };

    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        const policy = getVaultSecurityPolicy();
        if (policy.autoDisguiseChatOnHide) {
          triggerInstantDisguise();
        } else if (blurPrivacyEnabled) {
          setIsPrivacyBlurred(true);
        }
      }
    };

    const onVaultHidden = () => {
      const policy = getVaultSecurityPolicy();
      if (policy.autoDisguiseChatOnHide) triggerInstantDisguise();
    };

    const onWindowBlur = () => {
      if (blurPrivacyEnabled) setIsPrivacyBlurred(true);
    };

    const unsubKill = subscribeRemoteKillSwitch(() => {
      triggerInstantDisguise();
    });

    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('vault:visibility-hidden', onVaultHidden);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      unsubKill();
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('vault:visibility-hidden', onVaultHidden);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [isPartner, isOwner, blurPrivacyEnabled]);

  // 언마운트 시 마이크 스트림 및 모든 타이머 완전 정리
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (heartbeatTimeoutRef.current) clearTimeout(heartbeatTimeoutRef.current);
      if (voiceStreamRef.current) {
        voiceStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const scrollToBottom = useCallback((isInstant = false) => {
    if (!chatContainerRef.current) return;
    const el = chatContainerRef.current;
    if (isInstant) el.scrollTop = el.scrollHeight;
    else el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, []);

  const triggerAutoThemeLevel = useCallback(
    (reason) => {
      setThemeLevel((prevLevel) => {
        let targetLevel = prevLevel;
        if (reason === 'temp_msg' && prevLevel < 2) targetLevel = 2;
        if (reason === 'tempo' && prevLevel < 3) targetLevel = 3;
        if (reason === 'touch_sync' || reason === 'sync_max') targetLevel = 3;

        if (targetLevel !== prevLevel) {
          triggerHaptic(targetLevel === 3 ? [60, 80, 120] : [40, 60]);
          if (broadcastChannelRef.current) {
            broadcastChannelRef.current.send({
              type: 'broadcast',
              event: 'theme_level',
              payload: encBroadcast({ user: currentUserName, level: targetLevel })
            });
          }
        }
        return targetLevel;
      });
    },
    [currentUserName]
  );

  const triggerHighlightAlert = useCallback(
    (customPayload = null) => {
      const payload = customPayload || {
        title: triggerConfig.title,
        subtitle: triggerConfig.subtitle,
        from: currentUserName
      };

      setActiveAlertPopup(payload);

      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.send({
          type: 'broadcast',
          event: 'alert_trigger',
          payload: encBroadcast(payload)
        });
      }
    },
    [triggerConfig, currentUserName]
  );

  const handleActivateScreenLock = useCallback((lockPayload) => {
    setScreenLockData(lockPayload);
    appendVaultAuditLog({
      type: 'screenlock_activate',
      severity: 'warn',
      detail: '1:1 채널 화면 잠금 실행'
    }).catch(() => {});
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'screen_lock',
        payload: encBroadcast(lockPayload)
      });
    }
  }, []);

  const handleReleaseScreenLock = useCallback(() => {
    setScreenLockData(null);
    appendVaultAuditLog({
      type: 'screenlock_release',
      severity: 'info',
      detail: '1:1 채널 화면 잠금 해제'
    }).catch(() => {});
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'screen_lock',
        payload: encBroadcast(null)
      });
    }
  }, []);

  const triggerCardSession = useCallback((cardTemplate) => {
    const cardInstance = {
      ...cardTemplate,
      instanceId: Date.now(),
      ownerDone: false,
      partnerDone: false,
      ownerAnswer: '',
      partnerAnswer: ''
    };

    setActiveCard(cardInstance);
    triggerHaptic([50, 80, 100]);

    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'card_start',
        payload: encBroadcast(cardInstance)
      });
    }
  }, []);

  const handleAnswerCard = async (answer) => {
    if (!activeCard) return;

    const updated = {
      ...activeCard,
      ownerDone: isOwner ? true : activeCard.ownerDone,
      partnerDone: !isOwner ? true : activeCard.partnerDone,
      ownerAnswer: isOwner ? answer : activeCard.ownerAnswer,
      partnerAnswer: !isOwner ? answer : activeCard.partnerAnswer,
      fromUser: currentUserName
    };

    setActiveCard(updated);

    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'card_progress',
        payload: encBroadcast(updated)
      });
    }

    if (updated.ownerDone && updated.partnerDone) {
      const matched = updated.requireType === 'choice' && updated.ownerAnswer === updated.partnerAnswer;
      const deltaGauge = matched ? 10 : 7;
      const nextGauge = Math.min(100, syncScore + deltaGauge);
      setSyncScore(nextGauge);
      setEncChatLocal('gtc_cfg_dc_score_e', nextGauge);
      if (matched) awardMissionPoints(25, { won: true }).catch(() => {});

      triggerHighlightAlert({
        title: matched ? '💘 블라인드 선택 완벽 일치! (+25P)' : '카드 완료 · 동기화 지수 상승',
        subtitle: matched
          ? `둘 다 [${updated.ownerAnswer}] 선택!\n동기화 지수: ${nextGauge}% · 보너스 +25P`
          : `양측 응답이 공개되었습니다.\n현재 지수: ${nextGauge}%`
      });

      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.send({
          type: 'broadcast',
          event: 'card_cleared',
          payload: encBroadcast({ syncScore: nextGauge })
        });
      }
    }
  };

  useEffect(() => {
    let tempTimer;
    if (isHoldingHand && isPeerHoldingHand) {
      triggerHaptic([30, 40]);
      tempTimer = setInterval(() => {
        setBodyTemp((prev) => {
          const next = +(prev + 0.15).toFixed(1);
          triggerHaptic(20);
          if (next >= 39.0) {
            triggerAutoThemeLevel('sync_max');
            triggerHighlightAlert({
              title: '동기화 지수가 최고치(39.0)에 도달했습니다',
              subtitle: '실시간 양방향 동기화가 완료되었습니다.'
            });
            return 39.0;
          }
          return next;
        });
      }, 200);
    } else {
      setBodyTemp(36.5);
    }
    return () => clearInterval(tempTimer);
  }, [isHoldingHand, isPeerHoldingHand, triggerAutoThemeLevel, triggerHighlightAlert]);

  // 임시 메시지 자동 삭제 타이머
  useEffect(() => {
    const timer = setInterval(() => {
      setBurnTimers((prev) => {
        const next = { ...prev };
        let hasChanges = false;
        Object.keys(next).forEach((msgId) => {
          if (next[msgId] > 1) {
            next[msgId] -= 1;
            hasChanges = true;
          } else if (next[msgId] === 1) {
            delete next[msgId];
            hasChanges = true;
            setMessages((mList) => {
              const targetMsg = mList.find((m) => String(m.id) === String(msgId));
              if (targetMsg) {
                const p = decodePayload(targetMsg.content);
                if (p.storageFileName) {
                  supabase.storage.from(bkt.chat).remove([p.storageFileName]).catch(() => {});
                }
              }
              return mList.filter((m) => String(m.id) !== String(msgId));
            });
            supabase.from(tbl.chat).delete().eq('id', msgId).then();
            triggerHaptic([60, 60]);
          }
        });
        return hasChanges ? next : prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isPartner && !isOwner) {
      if (setActiveScreen) setActiveScreen('home');
      return;
    }

    let isMounted = true;

    const fetchHistory = async () => {
      try {
        const { data } = await supabase.from(tbl.chat).select('*').order('created_at', { ascending: true });
        if (data && isMounted) {
          setMessages(data);

          const unreadFromPeer = data.filter((m) => m.sender_name !== currentUserName && !m.is_read);
          if (unreadFromPeer.length > 0) {
            const veilIds = new Set(unreadFromPeer.map((m) => m.id));
            setVeiledMessageIds(veilIds);
            setHasVeilBanner(true);
            triggerHaptic([30, 40, 30]);
          } else {
            supabase
              .from(tbl.chat)
              .update({ is_read: true })
              .neq('sender_name', currentUserName)
              .eq('is_read', false)
              .then();
          }

          setTimeout(() => scrollToBottom(true), 60);
        }
      } catch (e) {}
    };
    fetchHistory();

    const roomChannel = supabase.channel('gtc_direct_room_v2', {
      config: { presence: { key: currentUserName } }
    });
    broadcastChannelRef.current = roomChannel;

    roomChannel
      .on('presence', { event: 'sync' }, () => {
        if (!isMounted) return;
        const state = roomChannel.presenceState();
        setIsPeerOnline(Object.keys(state).includes(targetPeerName));
      })
      .on('broadcast', { event: 'touch_move' }, (payload) => {
        const dec = decBroadcast(payload.payload) || payload.payload;
        if (!isMounted || !dec || dec.user === currentUserName) return;
        setPeerTouch(dec.coords);
      })
      .on('broadcast', { event: 'touch_end' }, () => {
        if (!isMounted) return;
        setPeerTouch(null);
      })
      .on('broadcast', { event: 'ping_pulse' }, (payload) => {
        const dec = decBroadcast(payload.payload) || payload.payload;
        if (!isMounted || !dec || dec.user === currentUserName) return;
        triggerHaptic([60, 80, 60, 100, 150]);
        setIsHeartbeating(true);
        if (heartbeatTimeoutRef.current) clearTimeout(heartbeatTimeoutRef.current);
        heartbeatTimeoutRef.current = setTimeout(() => setIsHeartbeating(false), 900);
      })
      .on('broadcast', { event: 'rhythm_haptic' }, (payload) => {
        const dec = decBroadcast(payload.payload) || payload.payload;
        if (!isMounted || !dec || dec.user === currentUserName) return;
        const pattern = Array.isArray(dec.pattern) ? dec.pattern : [90, 90, 90];
        triggerHaptic(pattern);
        let acc = 0;
        pattern.forEach((ms, i) => {
          if (i % 2 === 0) {
            setTimeout(() => setRhythmFlash(true), acc);
            setTimeout(() => setRhythmFlash(false), acc + Math.max(120, ms));
          }
          acc += ms;
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_DC_STUDIO_KEY}` }, () => {
        fetchDirectStudioConfig(null).then((cloudCfg) => {
          if (!isMounted || !cloudCfg) return;
          if (cloudCfg.config) setTriggerConfig(cloudCfg.config);
          if (Array.isArray(cloudCfg.ownerPool)) setOwnerPool(cloudCfg.ownerPool);
          if (Array.isArray(cloudCfg.partnerPool)) setPartnerPool(cloudCfg.partnerPool);
          if (Array.isArray(cloudCfg.wordDict)) setWordDict(cloudCfg.wordDict);
          if (Array.isArray(cloudCfg.cardTemplates)) setCardTemplates(cloudCfg.cardTemplates);
        });
      })
      .on('broadcast', { event: 'theme_level' }, (payload) => {
        const dec = decBroadcast(payload.payload) || payload.payload;
        if (!isMounted || !dec || dec.user === currentUserName) return;
        setThemeLevel(dec.level);
        triggerHaptic([80, 50, 80]);
      })
      .on('broadcast', { event: 'alert_trigger' }, (payload) => {
        if (!isMounted) return;
        const dec = decBroadcast(payload.payload);
        if (dec) setActiveAlertPopup(dec);
      })
      .on('broadcast', { event: 'screen_lock' }, (payload) => {
        if (!isMounted) return;
        setScreenLockData(decBroadcast(payload.payload));
      })
      .on('broadcast', { event: 'sync_hold' }, (payload) => {
        const dec = decBroadcast(payload.payload) || payload.payload;
        if (!isMounted || !dec || dec.user === currentUserName) return;
        setIsPeerHoldingHand(dec.isHolding);
      })
      .on('broadcast', { event: 'typing_ping' }, (payload) => {
        const dec = decBroadcast(payload.payload) || payload.payload;
        if (!isMounted || !dec || dec.user === currentUserName) return;
        setIsPeerTyping(true);
        triggerHaptic(10);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsPeerTyping(false), 2500);
      })
      .on('broadcast', { event: 'card_start' }, (payload) => {
        if (!isMounted) return;
        const dec = decBroadcast(payload.payload);
        if (dec) {
          setActiveCard(dec);
          triggerHaptic([60, 90, 120]);
        }
      })
      .on('broadcast', { event: 'card_progress' }, (payload) => {
        if (!isMounted) return;
        const dec = decBroadcast(payload.payload);
        if (dec) {
          setActiveCard(dec);
          triggerHaptic([40, 60]);
        }
      })
      .on('broadcast', { event: 'card_cleared' }, (payload) => {
        const dec = decBroadcast(payload.payload) || payload.payload;
        if (!isMounted || !dec) return;
        setSyncScore(dec.syncScore);
        triggerHaptic([80, 120, 200]);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: tbl.chat }, (payload) => {
        if (!isMounted) return;
        setMessages((prev) => {
          if (prev.some((m) => m.id === payload.new.id)) return prev;
          return [...prev, payload.new];
        });
        setTimeout(() => scrollToBottom(), 50);

        const now = Date.now();
        recentMsgTimesRef.current = [...recentMsgTimesRef.current.filter((t) => now - t < 30000), now];
        if (recentMsgTimesRef.current.length >= 3) {
          triggerAutoThemeLevel('tempo');
        }

        if (payload.new.sender_name !== currentUserName) {
          triggerHaptic([60, 90, 60]);
          supabase.from(tbl.chat).update({ is_read: true }).eq('id', payload.new.id).then();
        }
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: tbl.chat }, (payload) => {
        if (!isMounted) return;
        setMessages((prev) => prev.filter((m) => m.id !== payload.old.id));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await roomChannel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      isMounted = false;
      supabase.removeChannel(roomChannel);
    };
  }, [isPartner, isOwner, setActiveScreen, currentUserName, targetPeerName, scrollToBottom, triggerAutoThemeLevel, tbl.chat]);

  const handleUnlockAllVeils = () => {
    triggerHaptic([40, 60, 80]);
    setVeiledMessageIds(new Set());
    setHasVeilBanner(false);

    supabase
      .from(tbl.chat)
      .update({ is_read: true })
      .neq('sender_name', currentUserName)
      .eq('is_read', false)
      .then();
  };

  const handleUnlockSingleVeil = (msgId) => {
    triggerHaptic([30, 40]);
    setVeiledMessageIds((prev) => {
      const next = new Set(prev);
      next.delete(msgId);
      if (next.size === 0) setHasVeilBanner(false);
      return next;
    });

    supabase.from(tbl.chat).update({ is_read: true }).eq('id', msgId).then();
  };

  // 실시간 터치 브로드캐스트 (60ms 쓰로틀링으로 모바일 프레임 드랍 방지)
  const handlePointerMoveRoom = (e) => {
    if (!broadcastChannelRef.current) return;
    const now = Date.now();
    if (now - lastTouchBroadcastRef.current < 60) return;
    lastTouchBroadcastRef.current = now;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);

    broadcastChannelRef.current.send({
      type: 'broadcast',
      event: 'touch_move',
      payload: encBroadcast({ user: currentUserName, coords: { x, y } })
    });

    if (peerTouch) {
      const dist = Math.hypot(peerTouch.x - x, peerTouch.y - y);
      if (dist < 8) {
        triggerHaptic([40, 60, 80, 100, 150]);
        triggerAutoThemeLevel('touch_sync');
      }
    }
  };

  const handlePointerEndRoom = () => {
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'touch_end',
        payload: encBroadcast({ user: currentUserName })
      });
    }
  };

  const startHeartbeat = () => {
    triggerHaptic([50, 70, 50, 90]);
    setIsHeartbeating(true);
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'ping_pulse',
        payload: encBroadcast({ user: currentUserName })
      });
    }
    if (heartbeatTimeoutRef.current) clearTimeout(heartbeatTimeoutRef.current);
    heartbeatTimeoutRef.current = setTimeout(() => setIsHeartbeating(false), 800);
  };

  const handleStartHoldHand = () => {
    setIsHoldingHand(true);
    triggerHaptic(40);
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'sync_hold',
        payload: encBroadcast({ user: currentUserName, isHolding: true })
      });
    }
  };

  const handleEndHoldHand = () => {
    if (!isHoldingHand) return;
    setIsHoldingHand(false);
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'sync_hold',
        payload: encBroadcast({ user: currentUserName, isHolding: false })
      });
    }
  };

  const handleTextareaInput = (e) => {
    const val = e.target.value;
    setInputText(val);

    e.target.style.height = '40px';
    e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';

    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'typing_ping',
        payload: encBroadcast({ user: currentUserName })
      });
    }
  };

  const handlePickRandomPrompt = async () => {
    triggerHaptic([40, 60, 80]);
    const missionPool = isOwner ? ownerPool : partnerPool;
    if (!missionPool.length) return;
    const randomMission = missionPool[Math.floor(Math.random() * missionPool.length)];

    const payloadObj = {
      text: randomMission,
      isWhisper: isTempMode,
      burnSec: isTempMode ? 15 : 0,
      isMission: true,
      missionTarget: isOwner ? targetName : ownerName
    };

    const newMsg = {
      sender_name: currentUserName,
      message_type: 'text',
      content: encryptText(JSON.stringify(payloadObj)),
      is_read: false,
      created_at: new Date().toISOString()
    };

    const { error } = await supabase.from(tbl.chat).insert([newMsg]);
    if (error) alert('전송 실패: ' + error.message);
  };

  const checkAndAutoDropWord = useCallback(async () => {
    if (themeLevel === 3 && wordDict.length > 0) {
      if (Math.random() < 0.25) {
        const randomWord = wordDict[Math.floor(Math.random() * wordDict.length)];
        const autoPayload = {
          text: `[자동 메시지] "${randomWord}"`,
          isWhisper: true,
          burnSec: 10,
          isAutoDrop: true
        };

        const autoMsg = {
          sender_name: pulseTag,
          message_type: 'text',
          content: encryptText(JSON.stringify(autoPayload)),
          is_read: false,
          created_at: new Date().toISOString()
        };

        await supabase.from(tbl.chat).insert([autoMsg]);
        triggerHaptic([30, 50]);
      }
    }
  }, [themeLevel, wordDict]);

  const handleLevelChange = (level) => {
    setThemeLevel(level);
    triggerHaptic(level === 3 ? [80, 80, 120] : [50, 50]);
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'theme_level',
        payload: encBroadcast({ user: currentUserName, level })
      });
    }
  };

  const sendMessage = async (type = 'text', rawContent = inputText, extraMeta = {}) => {
    if (!rawContent.trim() && type === 'text') return;

    triggerHaptic(40);
    const messageText = rawContent.trim();

    if (type === 'text' && triggerConfig.keywords.some((k) => messageText.includes(k))) {
      triggerHighlightAlert();
    }

    if (isTempMode || extraMeta.isSelfDestructMedia) {
      triggerAutoThemeLevel('temp_msg');
    }

    const burnDuration = extraMeta.isSelfDestructMedia ? 10 : isTempMode ? 15 : 0;

    const payloadObj = {
      text: messageText,
      isWhisper: isTempMode || !!extraMeta.isSelfDestructMedia,
      burnSec: burnDuration,
      ...extraMeta
    };

    const finalContent = encryptText(JSON.stringify(payloadObj));

    const newMsg = {
      sender_name: currentUserName,
      message_type: type,
      content: finalContent,
      is_read: false,
      created_at: new Date().toISOString()
    };

    if (type === 'text') {
      setInputText('');
      if (textareaRef.current) textareaRef.current.style.height = '40px';
    }

    const { error } = await supabase.from(tbl.chat).insert([newMsg]);
    if (error) alert('전송 실패: ' + error.message);
    else checkAndAutoDropWord();
  };

  // 일반 및 10초 임시 미디어 업로드
  const handleFileUpload = async (e, isSelfDestruct = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const MAX_SIZE_MB = 48;
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      alert(`선택한 파일이 ${Math.round(file.size / (1024 * 1024))}MB로 너무 큽니다.\n50MB 이하 클립으로 전송해주세요.`);
      e.target.value = '';
      return;
    }

    setIsUploading(true);
    setTimeout(() => scrollToBottom(), 50);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${isSelfDestruct ? 'tmp10s_' : ''}${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from(bkt.chat).upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from(bkt.chat).getPublicUrl(fileName);
      const isVideo = file.type.startsWith('video/');
      await sendMessage(isVideo ? 'video' : 'image', publicUrlData.publicUrl, {
        isSelfDestructMedia: isSelfDestruct,
        storageFileName: fileName
      });
    } catch (err) {
      alert('미디어 업로드 실패: ' + err.message);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  // 실시간 음성 녹음 및 전송
  const handleStartVoiceWalkie = async () => {
    if (isVoiceRecording) return;
    voiceChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      voiceRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        voiceStreamRef.current = null;
        if (voiceChunksRef.current.length === 0) return;
        const blob = new Blob(voiceChunksRef.current, { type: mimeType || 'audio/webm' });
        if (blob.size < 1200) return;

        setIsUploading(true);
        try {
          const fileName = `voice_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.webm`;
          const { error } = await supabase.storage.from(bkt.chat).upload(fileName, blob);
          if (!error) {
            const { data: pUrl } = supabase.storage.from(bkt.chat).getPublicUrl(fileName);
            await sendMessage('audio', pUrl.publicUrl, { storageFileName: fileName });
          }
        } catch (_) {}
        setIsUploading(false);
      };

      recorder.start();
      setIsVoiceRecording(true);
      triggerHaptic(50);
    } catch (_) {
      alert('마이크 권한을 허용해주세요.');
    }
  };

  const handleStopVoiceWalkie = () => {
    if (voiceRecorderRef.current && isVoiceRecording) {
      voiceRecorderRef.current.stop();
      setIsVoiceRecording(false);
      triggerHaptic([30, 50]);
    }
  };

  // 내가 보낸 메시지 즉시 회수 (DB + 첨부파일 영구 삭제 -> 상대방 화면 즉시 소멸)
  const handleRevokeMessage = async (msg) => {
    if (!msg?.id) return;
    if (!window.confirm('이 메시지를 즉시 회수(삭제)하시겠습니까? 상대방 화면에서도 바로 사라집니다.')) return;
    try {
      const payload = decodePayload(msg.content);
      if (payload?.storageFileName) {
        await supabase.storage.from(bkt.chat).remove([payload.storageFileName]).catch(() => {});
      }
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      await supabase.from(tbl.chat).delete().eq('id', msg.id);
      triggerHaptic([40, 40]);
    } catch (_) {}
  };

  // 리듬 햅틱 패드 탭 기록 및 전송
  const handleTapRhythmBeat = () => {
    triggerHaptic(45);
    setRhythmFlash(true);
    setTimeout(() => setRhythmFlash(false), 110);
    setRhythmTaps((prev) => [...prev, Date.now()].slice(-10));
  };

  const handleSendRhythmPattern = () => {
    if (rhythmTaps.length < 2) return alert('패드를 2회 이상 원하는 박자로 두드린 뒤 전송하세요.');
    const pattern = [];
    for (let i = 0; i < rhythmTaps.length; i++) {
      pattern.push(95);
      if (i < rhythmTaps.length - 1) {
        pattern.push(Math.min(700, Math.max(60, rhythmTaps[i + 1] - rhythmTaps[i])));
      }
    }
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.send({
        type: 'broadcast',
        event: 'rhythm_haptic',
        payload: encBroadcast({ user: currentUserName, pattern })
      });
    }
    triggerHaptic(pattern);
    setRhythmTaps([]);
    setShowRhythmPad(false);
  };

  // 10초 휘발 손글씨 전송
  const handleSendSketchDataUrl = async (dataUrl) => {
    setShowSketchModal(false);
    await sendMessage('image', dataUrl, { isSelfDestructMedia: true });
  };

  // 일괄 대화 소거 (최근 N건 또는 전체 영구 삭제)
  const handlePurgeMessages = async (countOrAll) => {
    const label = countOrAll === 'all' ? '전체 대화' : `최근 ${countOrAll}건`;
    if (!window.confirm(`${label}를 양측 화면과 DB에서 즉시 영구 삭제하시겠습니까?`)) return;
    try {
      const targets = countOrAll === 'all' ? messages : messages.slice(-Number(countOrAll));
      const ids = targets.map((m) => m.id).filter(Boolean);
      const storageFiles = targets
        .map((m) => decodePayload(m.content)?.storageFileName)
        .filter(Boolean);

      if (storageFiles.length > 0 && bkt.chat) {
        await supabase.storage.from(bkt.chat).remove(storageFiles).catch(() => {});
      }
      if (ids.length > 0) {
        await supabase.from(tbl.chat).delete().in('id', ids);
      }
      setMessages((prev) => prev.filter((m) => !ids.includes(m.id)));
      appendVaultAuditLog({
        type: 'chat_bulk_purge',
        severity: 'critical',
        detail: `1:1 다이렉트 채널 ${label} (${ids.length}건) 영구 소거 완료`
      }).catch(() => {});
      triggerHaptic([60, 60, 120]);
    } catch (_) {}
  };

  const handleRevealStart = (msgId, isWhisper, customBurnSec = 15) => {
    setActiveRevealId(msgId);
    triggerHaptic(20);
    if (isWhisper && !burnTimers[msgId]) {
      setBurnTimers((prev) => ({ ...prev, [msgId]: customBurnSec || 15 }));
    }
  };

  const handleRevealEnd = () => {
    setActiveRevealId(null);
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    let hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? '오후' : '오전';
    hours = hours % 12 || 12;
    return `${ampm} ${hours}:${minutes}`;
  };

  // 🛡️ 비인가 계정 1프레임 노출 원천 차단
  if (!isPartner && !isOwner) {
    return null;
  }

  if (isReadingView) {
    return <ReadingPlanView onUnlock={() => setIsReadingView(false)} />;
  }

  const tensionBg =
    themeLevel === 3
      ? 'bg-gradient-to-b from-[#1c0208] via-[#090003] to-[#040001]'
      : themeLevel === 2
      ? 'bg-gradient-to-b from-[#140508] via-[#0a0507] to-[#050304]'
      : 'bg-gradient-to-b from-[#0e0e11] via-[#0a0a0c] to-[#060608]';

  // 고스트 읽기뷰 타이핑용 반복 성경 텍스트
  const ghostOverlayText = inputText
    ? GHOST_SCRIPTURE.repeat(Math.ceil(inputText.length / GHOST_SCRIPTURE.length) + 1).slice(0, inputText.length)
    : '';

  return (
    <div
      style={{ height: '100dvh', colorScheme: 'dark' }}
      className={`fixed inset-0 z-[180] flex flex-col w-full select-none overflow-hidden text-slate-100 ${tensionBg} transition-colors duration-700`}
      onPointerMove={handlePointerMoveRoom}
      onPointerUp={handlePointerEndRoom}
      onPointerCancel={handlePointerEndRoom}
    >
      {/* 🛡️ 포커스 이탈 프라이버시 블러 가림막 */}
      {isPrivacyBlurred && !screenLockData?.active && (
        <div
          onClick={() => setIsPrivacyBlurred(false)}
          className="fixed inset-0 z-[340] bg-[#090A0F]/85 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center cursor-pointer select-none animate-fade-in"
        >
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-xl mb-3">
            🛡️
          </div>
          <div className="text-[15px] font-black text-white">프라이버시 보호 가림막</div>
          <p className="text-[11.5px] text-slate-400 mt-1">화면을 터치하면 대화를 이어서 볼 수 있습니다.</p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsPrivacyBlurred(false);
              setIsReadingView(true);
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11.5px] font-bold text-slate-200 cursor-pointer"
          >
            성경 통독표로 위장하기
          </button>
        </div>
      )}

      {/* 화면 잠금(ScreenLock) 오버레이 */}
      {screenLockData?.active && (
        <ScreenLockOverlay
          lockData={screenLockData}
          isMeOwner={isOwner}
          onUnlockByPassword={handleReleaseScreenLock}
          onForceUnlockByOwner={handleReleaseScreenLock}
        />
      )}

      {activeAlertPopup && (
        <HighlightAlertPopup data={activeAlertPopup} onClose={() => setActiveAlertPopup(null)} />
      )}

      {showSketchModal && (
        <SketchPadModal
          onSendSketch={handleSendSketchDataUrl}
          onClose={() => setShowSketchModal(false)}
        />
      )}

      {activeCard && (
        <InteractiveCardModal
          card={activeCard}
          isMeOwner={isOwner}
          ownerName={ownerName}
          targetName={targetName}
          uploadBucket={bkt.chat}
          onSubmitAnswer={handleAnswerCard}
          onTriggerRandomMismatch={handlePickRandomPrompt}
          onClose={() => setActiveCard(null)}
        />
      )}

      {showMasterConfig && (
        <StudioConfigModal
          currentConfig={triggerConfig}
          ownerPool={ownerPool}
          partnerPool={partnerPool}
          wordDict={wordDict}
          cardTemplates={cardTemplates}
          onSave={({ config, ownerPool: sm, partnerPool: hm, wordDict: wd, newCard }) => {
            const nextCards = newCard ? [newCard, ...cardTemplates] : cardTemplates;
            setTriggerConfig(config);
            setOwnerPool(sm);
            setPartnerPool(hm);
            setWordDict(wd);
            setCardTemplates(nextCards);
            setEncChatLocal('gtc_cfg_dc_cards', nextCards);
            setEncChatLocal('gtc_cfg_dc_trig', config);
            setEncChatLocal('gtc_cfg_dc_p1', sm);
            setEncChatLocal('gtc_cfg_dc_p2', hm);
            setEncChatLocal('gtc_cfg_dc_dict', wd);
            saveDirectStudioConfig({ config, ownerPool: sm, partnerPool: hm, wordDict: wd, cardTemplates: nextCards }).catch(() => {});
            triggerHaptic([40, 60]);
          }}
          onTriggerCard={(card) => {
            setShowMasterConfig(false);
            triggerCardSession(card);
          }}
          onActivateScreenLock={handleActivateScreenLock}
          onPurgeMessages={handlePurgeMessages}
          defaultLockCommand={defaultLockMeta.command}
          defaultLockPassword={defaultLockMeta.password}
          ownerName={ownerName}
          targetName={targetName}
          onClose={() => setShowMasterConfig(false)}
        />
      )}

      {peerTouch && (
        <div
          className="pointer-events-none fixed z-[220] -translate-x-1/2 -translate-y-1/2 transition-all duration-75"
          style={{ left: `${peerTouch.x}%`, top: `${peerTouch.y}%` }}
        >
          <div className="w-16 h-16 rounded-full bg-rose-500/30 blur-md animate-ping" />
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-rose-600 to-amber-300 blur-xs shadow-[0_0_20px_#e11d48]" />
        </div>
      )}

      {(isHeartbeating || rhythmFlash) && (
        <div className="pointer-events-none fixed inset-0 z-[210] border-4 border-rose-500/80 shadow-[inset_0_0_70px_rgba(244,63,94,0.65)] animate-pulse" />
      )}

      {isHoldingHand && isPeerHoldingHand && (
        <div className="pointer-events-none fixed inset-0 z-[230] border-2 border-amber-500/80 shadow-[inset_0_0_80px_rgba(245,158,11,0.5)] animate-pulse flex items-center justify-center">
          <div className="bg-black/85 border border-amber-500/80 px-4 py-2 rounded-full text-center shadow-[0_0_30px_#f59e0b] animate-bounce">
            <span className="text-[11px] font-mono text-amber-300 block font-bold">실시간 동기화 연결됨</span>
            <span className="text-[20px] font-mono font-black text-rose-500 tracking-wider">
              {bodyTemp}°C {bodyTemp >= 38.5 ? 'ACTIVE' : 'WARMING'}
            </span>
          </div>
        </div>
      )}

      {/* 1. 상단 다크 헤더 바 (iOS 안전 영역 적용) */}
      <header className="relative z-10 flex items-center justify-between px-3 pt-[max(8px,env(safe-area-inset-top))] pb-2 min-h-[54px] bg-black/65 backdrop-blur-xl border-b border-white/[0.08] shrink-0 gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setActiveScreen('home')}
            className="p-1.5 -ml-1 text-slate-400 hover:text-white active:scale-95 cursor-pointer shrink-0"
          >
            ←
          </button>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[14.5px] font-black tracking-tight text-rose-100 truncate">
                {isPartner ? ownerName : targetName}
              </span>
              <span className={`w-2 h-2 rounded-full shrink-0 ${isPeerOnline ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]' : 'bg-slate-600'}`} />
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[8.5px] font-mono text-amber-400 font-bold">SYNC {syncScore}%</span>
              <div className="w-10 h-1 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-amber-500 to-rose-500" style={{ width: `${syncScore}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="flex bg-white/5 p-0.5 rounded border border-white/10 text-[9.5px] font-mono">
            {[1, 2, 3].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => handleLevelChange(lvl)}
                className={`px-1.5 sm:px-2 py-0.5 rounded-xs font-bold cursor-pointer transition-all ${
                  themeLevel === lvl
                    ? 'bg-rose-900/90 text-rose-200 border border-rose-500/40 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                LV.{lvl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onPointerDown={startHeartbeat}
            className="w-8 h-8 rounded-full bg-rose-950/80 border border-rose-600/40 text-rose-300 flex items-center justify-center text-[13px] active:scale-90 transition-all cursor-pointer shadow-xs touch-none"
            title="진동 알림 보내기"
          >
            ♥
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={() => setShowMasterConfig(true)}
              className="w-8 h-8 bg-amber-950/60 hover:bg-amber-900/80 border border-amber-500/40 text-amber-300 rounded-xs text-[12px] flex items-center justify-center cursor-pointer"
              title="채널 설정"
            >
              ⚙
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const next = !blurPrivacyEnabled;
              setBlurPrivacyEnabled(next);
              if (!next) setIsPrivacyBlurred(false);
            }}
            className={`px-2 py-1.5 border text-[10px] font-bold rounded-xs cursor-pointer ${
              blurPrivacyEnabled
                ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-400'
            }`}
            title="창 포커스 이탈 시 자동 블러 가림막 ON/OFF"
          >
            {blurPrivacyEnabled ? '가림막 ON' : '가림막'}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic([50]);
              setIsReadingView(true);
            }}
            className="px-2 py-1.5 bg-white/10 hover:bg-white/20 border border-white/10 text-slate-300 text-[10.5px] font-bold rounded-xs cursor-pointer"
          >
            읽기뷰
          </button>
        </div>
      </header>

      {/* 2. 미확인 메시지 보호 배너 */}
      {hasVeilBanner && (
        <div className="relative z-20 bg-rose-950/90 border-b border-rose-800/60 px-3.5 py-2 flex items-center justify-between gap-2 shadow-lg backdrop-blur-md animate-fade-in">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[14px] shrink-0">💌</span>
            <div className="text-[11px] leading-tight min-w-0">
              <span className="font-bold text-rose-100 block truncate">
                {targetPeerName}의 미확인 메시지 {veiledMessageIds.size}건
              </span>
              <span className="block text-[9.5px] text-rose-300 truncate">주변 시선이 없는 안전한 곳에서 열람하세요</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleUnlockAllVeils}
            className="px-3 py-1 bg-rose-700 hover:bg-rose-600 text-white font-bold text-[10.5px] rounded-xs shadow-xs cursor-pointer active:scale-95 shrink-0"
          >
            모두 열람
          </button>
        </div>
      )}

      {/* 3. 대화 피드 */}
      <main
        ref={chatContainerRef}
        className="relative z-10 flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-2.5 overscroll-contain hide-scrollbar"
      >
        {messages.map((msg, idx) => {
          const isMe = msg.sender_name === currentUserName;
          const isPulseAuto = msg.sender_name === pulseTag;
          const payload = decodePayload(msg.content);
          const isBurnActive = burnTimers[msg.id] !== undefined;
          const isRevealing = activeRevealId === msg.id;
          const isVeiled = veiledMessageIds.has(msg.id);
          const mediaUrl = payload.text || decryptText(msg.content) || msg.content;
          const burnDuration = payload.isSelfDestructMedia ? 10 : payload.burnSec || 15;

          if (isPulseAuto) {
            return (
              <div key={msg.id || idx} className="w-full flex justify-center my-1 animate-pulse select-none">
                <div className="px-3 py-1.5 rounded-full bg-rose-950/60 border border-rose-500/30 text-rose-300 font-serif italic text-[11.5px] shadow-[0_0_12px_rgba(244,63,94,0.3)]">
                  {payload.text}
                </div>
              </div>
            );
          }

          return (
            <div
              key={msg.id || idx}
              className={`flex w-full ${isMe ? 'justify-end' : 'justify-start'} flex-col ${isMe ? 'items-end' : 'items-start'}`}
            >
              <div className={`flex gap-1.5 max-w-[86%] sm:max-w-[70%] ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end`}>
                {isVeiled ? (
                  <div
                    onClick={() => handleUnlockSingleVeil(msg.id)}
                    className="p-3 rounded-xs border border-rose-800/80 bg-rose-950/60 text-rose-200 cursor-pointer shadow-lg hover:bg-rose-900/50 transition-all flex items-center gap-2 select-none"
                  >
                    <span className="text-base animate-pulse">🔒</span>
                    <div>
                      <span className="font-bold text-[12px] block text-rose-100">보호된 메시지</span>
                      <span className="text-[9.5px] text-rose-300/80">탭하여 내용 확인하기</span>
                    </div>
                  </div>
                ) : (
                  <div
                    onPointerDown={() => handleRevealStart(msg.id, payload.isWhisper || payload.isSelfDestructMedia, burnDuration)}
                    onPointerUp={handleRevealEnd}
                    onPointerCancel={handleRevealEnd}
                    onPointerLeave={handleRevealEnd}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`relative p-2.5 sm:p-3 rounded-xs border break-words cursor-pointer select-none transition-all touch-none ${
                      payload.isSelfDestructMedia
                        ? 'bg-gradient-to-br from-rose-950 via-red-950 to-black border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.45)] text-rose-100'
                        : payload.isMission
                        ? 'bg-gradient-to-r from-rose-950 via-purple-950 to-black border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.3)] text-rose-100'
                        : isMe
                        ? 'bg-rose-950/70 border-rose-800/50 text-rose-100 shadow-[0_2px_12px_rgba(225,29,72,0.15)]'
                        : 'bg-[#18181b]/90 border-white/10 text-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.3)]'
                    } ${(payload.isWhisper || payload.isSelfDestructMedia) && !isRevealing ? 'border-dashed border-rose-500/70' : ''}`}
                  >
                    {payload.isMission && (
                      <div className="flex items-center gap-1.5 pb-1 mb-1 border-b border-amber-500/30 text-[10px] font-mono text-amber-300 font-bold">
                        <span>🎲 {payload.missionTarget ? `${payload.missionTarget} 항목` : '랜덤 항목'}</span>
                      </div>
                    )}

                    {(payload.isWhisper || payload.isSelfDestructMedia) && (
                      <div className="flex items-center justify-between gap-2 pb-1 mb-1 border-b border-white/10 text-[9px] font-mono text-rose-300">
                        <span>
                          {payload.isSelfDestructMedia
                            ? '10초 임시 미디어 (자동 삭제)'
                            : `임시 메시지 (${burnDuration}초 후 자동 삭제)`}
                        </span>
                        {isBurnActive && (
                          <span className="font-bold text-rose-400 bg-rose-950/90 px-1.5 rounded animate-pulse shrink-0">
                            {burnTimers[msg.id]}s
                          </span>
                        )}
                      </div>
                    )}

                    {msg.message_type === 'text' && (
                      <div className="relative">
                        <p
                          className={`text-[13.5px] leading-relaxed font-normal whitespace-pre-wrap break-keep ${
                            payload.isWhisper && !isRevealing ? 'blur-md select-none' : ''
                          } transition-all duration-200`}
                        >
                          {payload.text}
                        </p>
                        {payload.isWhisper && !isRevealing && (
                          <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-rose-300 pointer-events-none drop-shadow-md">
                            길게 눌러서 확인
                          </span>
                        )}
                      </div>
                    )}

                    {msg.message_type === 'image' && (
                      <div className="relative">
                        <img
                          src={mediaUrl}
                          alt="미디어"
                          onLoad={() => scrollToBottom()}
                          draggable={false}
                          className={`max-w-[220px] sm:max-w-[280px] max-h-[300px] object-cover rounded-xs mt-1 ${
                            !isRevealing ? 'blur-xl scale-95' : 'blur-none scale-100'
                          } transition-all duration-300`}
                        />
                        {!isRevealing && (
                          <div className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-rose-200 bg-black/50 pointer-events-none text-center px-2">
                            {payload.isSelfDestructMedia ? '길게 눌러서 확인 (10초 후 삭제)' : '길게 눌러서 보기'}
                          </div>
                        )}
                      </div>
                    )}

                    {msg.message_type === 'video' && (
                      <video
                        src={mediaUrl}
                        controls
                        playsInline
                        onLoadedData={() => scrollToBottom()}
                        className="max-w-[240px] sm:max-w-[300px] rounded-xs mt-1"
                      />
                    )}

                    {msg.message_type === 'audio' && (
                      <div className="pt-1 space-y-1">
                        <span className="text-[10px] font-mono text-rose-300 block font-bold">
                          음성 메시지
                        </span>
                        <audio src={mediaUrl} controls preload="metadata" className="h-8 max-w-[220px]" />
                      </div>
                    )}
                  </div>
                )}

                <div className={`flex flex-col mb-0.5 text-[9.5px] font-mono text-slate-500 leading-none shrink-0 ${isMe ? 'items-end' : 'items-start'}`}>
                  {isMe && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRevokeMessage(msg);
                      }}
                      className="text-[9px] text-rose-400/70 hover:text-rose-300 font-sans font-bold mb-0.5 cursor-pointer"
                      title="이 메시지 즉시 회수"
                    >
                      회수
                    </button>
                  )}
                  {isMe && !msg.is_read && (
                    <span className="text-rose-400 font-bold mb-0.5 drop-shadow-[0_0_4px_#e11d48]">1</span>
                  )}
                  <span>{formatTime(msg.created_at)}</span>
                </div>
              </div>
            </div>
          );
        })}

        {isUploading && (
          <div className="flex w-full justify-end animate-pulse">
            <div className="bg-rose-950/80 border border-rose-800/60 p-2.5 rounded-xs text-rose-200 text-[11.5px] flex items-center gap-2">
              <span className="w-3 h-3 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" />
              <span>암호화 미디어·음성 전송 중...</span>
            </div>
          </div>
        )}
      </main>

      {/* 실시간 리듬 햅틱 패드 */}
      {showRhythmPad && (
        <div className="relative z-20 px-3 py-2.5 bg-rose-950/90 border-t border-rose-500/50 flex items-center justify-between gap-2">
          <button
            type="button"
            onPointerDown={handleTapRhythmBeat}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-rose-600/60 to-amber-600/50 border border-rose-400/60 text-white font-black text-[12px] active:scale-95 transition-transform cursor-pointer touch-none"
          >
            💓 여기를 원하는 박자로 탭하세요 ({rhythmTaps.length}회)
          </button>
          <button
            type="button"
            onClick={handleSendRhythmPattern}
            className="px-3 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-[11.5px] cursor-pointer shrink-0"
          >
            진동 발사
          </button>
          <button
            type="button"
            onClick={() => { setRhythmTaps([]); setShowRhythmPad(false); }}
            className="px-2 py-3 rounded-xl bg-white/10 text-slate-300 text-[11px] font-bold cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* 퀵 메시지 바 (Owner 전용) */}
      {isOwner && showQuickChips && quickChips.length > 0 && (
        <div className="relative z-20 px-3 py-2 bg-rose-950/85 border-t border-rose-500/40 flex gap-1.5 overflow-x-auto hide-scrollbar">
          {quickChips.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                sendMessage('text', chip);
                setShowQuickChips(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-black/70 hover:bg-rose-600 border border-rose-400/40 text-rose-100 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              &quot;{chip.slice(0, 26)}...&quot;
            </button>
          ))}
        </div>
      )}

      {/* 상대방 입력 중 표시 */}
      {isPeerTyping && (
        <div className="relative z-20 px-3 py-1 bg-rose-950/60 border-t border-rose-500/30 flex items-center justify-between text-[10px] font-mono text-rose-300 animate-pulse">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span>{targetPeerName}가 입력 중입니다...</span>
          </div>
          <span className="opacity-60">TYPING</span>
        </div>
      )}

      {/* 4. 하단 컨트롤 바 (모바일 입력 공간 최대화) */}
      <footer className="relative z-10 w-full bg-black/75 backdrop-blur-xl border-t border-white/[0.08] flex flex-col shrink-0">
        {/* 상단 퀵 액션 툴바 */}
        <div className="px-3 py-1.5 bg-white/[0.03] border-b border-white/[0.05] flex items-center justify-between gap-2 text-[10.5px] overflow-x-auto hide-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              type="checkbox"
              id="tempMsgToggle"
              checked={isTempMode}
              onChange={(e) => {
                triggerHaptic(30);
                setIsTempMode(e.target.checked);
              }}
              className="accent-rose-600 cursor-pointer"
            />
            <label htmlFor="tempMsgToggle" className="text-rose-200 font-bold cursor-pointer whitespace-nowrap">
              임시(15s)
            </label>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isOwner && (
              <button
                type="button"
                onClick={() => setShowQuickChips((prev) => !prev)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer whitespace-nowrap ${
                  showQuickChips ? 'bg-rose-600 text-white border-rose-400' : 'bg-white/5 border-white/10 text-rose-300'
                }`}
              >
                퀵문구
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowRhythmPad((p) => !p)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer whitespace-nowrap ${
                showRhythmPad ? 'bg-amber-600 text-white border-amber-400' : 'bg-white/5 border-white/10 text-amber-300'
              }`}
            >
              리듬
            </button>

            <button
              type="button"
              onClick={() => setShowSketchModal(true)}
              className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/5 hover:bg-rose-700 border border-rose-500/40 text-rose-200 cursor-pointer whitespace-nowrap"
            >
              손글씨
            </button>

            <button
              type="button"
              onClick={() => selfDestructFileInputRef.current?.click()}
              disabled={isUploading}
              className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-950/90 hover:bg-rose-700 border border-rose-500/60 text-rose-200 cursor-pointer whitespace-nowrap"
            >
              10s임시
            </button>
            <input
              type="file"
              ref={selfDestructFileInputRef}
              className="hidden"
              accept="image/*,video/*"
              onChange={(e) => handleFileUpload(e, true)}
            />

            <button
              type="button"
              onPointerDown={handleStartHoldHand}
              onPointerUp={handleEndHoldHand}
              onPointerCancel={handleEndHoldHand}
              onPointerLeave={handleEndHoldHand}
              onContextMenu={(e) => e.preventDefault()}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all cursor-pointer whitespace-nowrap touch-none ${
                isHoldingHand
                  ? 'bg-amber-600 text-white border-amber-400 shadow-[0_0_12px_#f59e0b]'
                  : 'bg-white/5 border-white/10 text-rose-200 hover:bg-white/10'
              }`}
            >
              {isHoldingHand ? `${bodyTemp}°C` : '동기화'}
            </button>

            <button
              type="button"
              onClick={() => triggerHighlightAlert()}
              className="px-1.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-amber-300 text-[11px] cursor-pointer"
              title="강조 알림 보내기"
            >
              ⚡
            </button>

            {isOwner && (
              <button
                type="button"
                onClick={handlePickRandomPrompt}
                className="px-1.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-rose-400 text-[11px] cursor-pointer"
                title="랜덤 항목 보내기"
              >
                🎲
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                triggerHaptic(20);
                setIsGhostTyping((prev) => !prev);
              }}
              className={`px-1.5 py-0.5 rounded-full border text-[11px] cursor-pointer ${
                isGhostTyping ? 'bg-emerald-950 border-emerald-500/60 text-emerald-400' : 'bg-white/5 border-white/10 text-slate-400'
              }`}
              title="고스트 성경 읽기뷰 타이핑"
            >
              {isGhostTyping ? '🕶️' : '👁️'}
            </button>
          </div>
        </div>

        {/* 하단 입력 행 (모바일 넉넉한 입력창) */}
        <div className="flex items-end px-2.5 py-2 gap-1.5 min-h-[48px]">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="w-9 h-9 rounded-lg bg-white/5 text-slate-300 hover:text-rose-300 active:scale-90 transition-all cursor-pointer shrink-0 font-bold flex items-center justify-center"
            title="일반 미디어 첨부 (최대 50MB)"
          >
            +
          </button>
          <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={(e) => handleFileUpload(e, false)} />

          <button
            type="button"
            onPointerDown={handleStartVoiceWalkie}
            onPointerUp={handleStopVoiceWalkie}
            onPointerCancel={handleStopVoiceWalkie}
            onContextMenu={(e) => e.preventDefault()}
            className={`w-9 h-9 rounded-full transition-all cursor-pointer shrink-0 text-base flex items-center justify-center touch-none ${
              isVoiceRecording
                ? 'bg-rose-600 text-white animate-pulse shadow-[0_0_15px_#f43f5e]'
                : 'bg-white/5 text-rose-300 hover:text-white'
            }`}
            title="길게 눌러 음성 녹음 후 떼면 전송"
          >
            🎙️
          </button>

          {/* 고스트 타이핑 시 실제 입력값 보존 + 읽기뷰 성경 텍스트 오버레이 */}
          <div className="relative flex-1 min-w-0">
            {isGhostTyping && inputText && (
              <div className="pointer-events-none absolute inset-0 px-3 py-2 text-[14px] text-emerald-300 leading-snug overflow-hidden whitespace-pre-wrap break-words">
                {ghostOverlayText}
              </div>
            )}
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={handleTextareaInput}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage('text');
                }
              }}
              placeholder={
                isVoiceRecording
                  ? '🎙️ 녹음 중... (손을 떼면 즉시 전송)'
                  : isGhostTyping
                  ? '성경 구절로 읽기뷰 타이핑 중...'
                  : isTempMode
                  ? '15초 후 삭제될 임시 메시지...'
                  : '메시지를 입력하세요...'
              }
              disabled={isUploading}
              className={`w-full bg-[#18181b] border border-white/10 rounded-lg px-3 py-2 text-[14px] outline-none resize-none hide-scrollbar focus:border-rose-700/80 leading-snug select-text ${
                isGhostTyping && inputText ? 'text-transparent caret-emerald-400' : 'text-slate-100'
              }`}
              style={{ height: '40px', minHeight: '40px' }}
            />
          </div>

          <button
            type="button"
            onClick={() => sendMessage('text')}
            disabled={!inputText.trim() || isUploading}
            className={`h-10 px-3.5 rounded-lg font-bold text-[12px] transition-all shrink-0 cursor-pointer ${
              inputText.trim() && !isUploading
                ? 'bg-rose-900 text-rose-100 hover:bg-rose-800 shadow-[0_0_12px_rgba(225,29,72,0.4)]'
                : 'bg-white/5 text-slate-600 pointer-events-none'
            }`}
          >
            전송
          </button>
        </div>

        <div style={{ height: 'max(8px, env(safe-area-inset-bottom))', width: '100%' }} />
      </footer>
    </div>
  );
}