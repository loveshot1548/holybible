// src/components/sys/PartnerSecretConsole.js
// 모하나 전용 시크릿제어센터 (복호화 불가 PBKDF2-SHA256 21만회 단방향 PIN 잠금 + 양방향 역발송 + SM 전용 제어 + 공유 사진첩)
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { encVault, decVault, encBroadcast } from '../../lib/privateVault';
import SecretEncryptedAlbum from './SecretEncryptedAlbum';

// 🔐 단방향 PBKDF2-SHA256 (210,000회 키 스트레칭) — 원문 PIN은 코드 어디에도 존재하지 않으며 복호화 절대 불가!
const DEFAULT_PARTNER_PIN_SALT_HEX = 'd2d1cc0d2eb430c9da488aac92453651ad6611398de5c91049226b8f9ca8e5f1';
const DEFAULT_PARTNER_PIN_HASH_HEX = 'cec3f0984b9f3cfae9aa22f84f6e11f9d3e2cff7bad1a26e0ac421bb60eeb199';
const PBKDF2_ITERATIONS = 210000;
const CLOUD_PARTNER_PIN_KEY = 'gtc_partner_pin_pbkdf2_v1';
const LOCAL_PARTNER_PIN_GUARD_KEY = 'gtc_partner_pin_guard_v1';
const CLOUD_EVENT_LIVE_KEY = 'gtc_event_live_v1';
const CLOUD_ACTIVE_MISSION_KEY = 'gtc_active_mission_v1';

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

export default function PartnerSecretConsole({
  open = false,
  onClose,
  onQuickHide,
  onOpenDirectChannel,
  myName = 'OWNER',
  partnerName = 'PARTNER',
  quickPresets = [],
  vaultPresets = {},
  smSession = null,
  onUpdateSmSession,
  liveBusChannelRef = null,
  tbl = {},
  lk = {}
}) {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinChecking, setPinChecking] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinRecord, setPinRecord] = useState({
    salt: DEFAULT_PARTNER_PIN_SALT_HEX,
    hash: DEFAULT_PARTNER_PIN_HASH_HEX
  });
  const [activeTab, setActiveTab] = useState('sm');
  const [showPinChange, setShowPinChange] = useState(false);
  const [newPin1, setNewPin1] = useState('');
  const [newPin2, setNewPin2] = useState('');

  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [customCmd, setCustomCmd] = useState('');
  const [letterTitle, setLetterTitle] = useState('');
  const [letterBody, setLetterBody] = useState('');
  const [eventTheme, setEventTheme] = useState('romantic');
  const [eventCustomLine, setEventCustomLine] = useState('');
  const [toast, setToast] = useState('');

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3800);
  };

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

  useEffect(() => {
    if (!open) {
      setUnlocked(false);
      setPinInput('');
      setPinError('');
      setShowPinChange(false);
    }
  }, [open]);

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
        if (navigator.vibrate) try { navigator.vibrate([45, 35, 80]); } catch (_) {}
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

  // SM 플레이 시작 / 종료 (모하나 단독 권한!)
  const handleStartSmByPartner = async () => {
    const startNow = Date.now();
    await onUpdateSmSession?.({
      isActive: true,
      phase: 'playing',
      stage: 1,
      completedMissions: [],
      activeCommand: null,
      targetUser: myName,
      initiatedBy: partnerName,
      startedAt: startNow
    });
    flash(`🔥 SM 플레이를 시작했습니다! ${myName}님 화면에 즉시 동기화되었습니다.`);
  };

  const handleStopSmByPartner = async () => {
    if (!window.confirm('진행 중인 SM 플레이를 종료하시겠습니까?')) return;
    await onUpdateSmSession?.({
      isActive: false,
      phase: 'idle',
      activeCommand: null,
      targetUser: myName,
      revokedAt: Date.now()
    });
    flash('⏹️ SM 플레이를 깔끔하게 종료했습니다.');
  };

  // 전체 미션/프리셋 중 선택해 나(OWNER)에게 암호화 역발송
  const handleReverseDispatchPreset = async (preset) => {
    if (!preset) return;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const numericId = 950 + Math.max(0, selectedPresetIdx);
    const validUuid = `00000000-0000-4000-b000-${numericId.toString(16).padStart(12, '0')}`;
    const poseTxt = preset.pose || preset.space || '지정 대기 자세';
    const cmdTxt = customCmd.trim() || preset.command || preset.leader_guide || '지시를 확인하고 즉시 응답해 주세요.';
    const fullTitle = `👑 [${partnerName} 지령] ${preset.title || '시크릿 미션'}`;
    const descForOwner = `${partnerName}님이 보낸 시크릿 미션입니다. [${poseTxt}] 자세로 준비해 주세요.`;
    const steps = [
      { id: 1, step_order: 1, instruction: `${partnerName}님의 지령: [${poseTxt}] 자세를 취하고 대기하세요.`, requires_photo_auth: false },
      { id: 2, step_order: 2, instruction: `${cmdTxt} (인증 사진 촬영 후 공유 사진첩 저장)`, requires_photo_auth: true }
    ];
    const snap = {
      id: numericId,
      uuid: validUuid,
      is_active: true,
      current_mission_id: validUuid,
      step_status: 'reading',
      current_step_order: 1,
      expires_at: new Date(now + 3 * 60 * 60 * 1000).toISOString(),
      updated_at: nowIso,
      dispatchedAt: now,
      sender: partnerName,
      targetUser: myName,
      fromPartnerConsole: true,
      mission: {
        id: numericId,
        leader_type: lk?.primary || 'partner',
        title: fullTitle,
        space: poseTxt,
        leader_guide: cmdTxt,
        partner_mission: descForOwner,
        time_limit_sec: 150,
        points: 50,
        steps
      }
    };
    try {
      if (supabase) {
        await supabase.from('private_sync_store').upsert([{
          key: CLOUD_ACTIVE_MISSION_KEY,
          payload: encVault(JSON.stringify(snap))
        }], { onConflict: 'key' });
      }
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_mission_live',
          payload: encBroadcast(snap)
        });
      }
      setCustomCmd('');
      flash(`⚡ [${preset.title}] 미션을 ${myName}님에게 암호화 역발송했습니다!`);
    } catch (e) {
      alert('미션 역발송 오류: ' + (e?.message || String(e)));
    }
  };

  // 5단계 이벤트 역발송 (모하나 -> 나)
  const handleReverseSendEvent = async () => {
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const baseDialogs = Array.isArray(vaultPresets?.dialogs?.[eventTheme]) && vaultPresets.dialogs[eventTheme].length > 0
      ? vaultPresets.dialogs[eventTheme]
      : ['잠깐 시간 있어?', '지금 네 생각나서 내가 먼저 불렀어.', '시크릿채팅으로 바로 들어와.'];
    const finalDialogs = eventCustomLine.trim() ? [eventCustomLine.trim(), ...baseDialogs.slice(1)] : baseDialogs;
    const evSnap = {
      is_open: true,
      updated_at: nowIso,
      triggeredAt: now,
      sender: partnerName,
      targetUser: myName,
      dialogs: finalDialogs,
      fromPartnerConsole: true
    };
    try {
      if (supabase) {
        await supabase.from('private_sync_store').upsert([{
          key: CLOUD_EVENT_LIVE_KEY,
          payload: encVault(JSON.stringify(evSnap))
        }], { onConflict: 'key' });
      }
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_event_live',
          payload: encBroadcast(evSnap)
        });
      }
      setEventCustomLine('');
      flash(`💍 5단계 시크릿 이벤트를 ${myName}님 화면으로 역발송했습니다!`);
    } catch (e) {
      alert('이벤트 역발송 오류: ' + (e?.message || String(e)));
    }
  };

  // 시크릿 편지 역발송 (모하나 -> 나, AES-256 암호화)
  const handleReverseSendLetter = async () => {
    if (!letterBody.trim()) return alert('편지 내용을 입력해 주세요.');
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const tStr = letterTitle.trim() || `${partnerName}님이 보낸 시크릿 편지`;
    const bStr = letterBody.trim();
    try {
      if (supabase && tbl?.letters) {
        await supabase.from(tbl.letters).insert([{
          sender: partnerName,
          recipient: myName,
          title: encVault(tStr),
          content: encVault(bStr),
          is_read: false,
          created_at: nowIso
        }]);
      }
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_letter_live',
          payload: encBroadcast({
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
      flash(`💌 암호화 시크릿 편지를 ${myName}님에게 보냈습니다!`);
    } catch (e) {
      alert('편지 발송 오류: ' + (e?.message || String(e)));
    }
  };

  // 시퀀스/하트 시그널 역발송
  const handleReverseSignal = async (label) => {
    if (!liveBusChannelRef?.current) return;
    await liveBusChannelRef.current.send({
      type: 'broadcast',
      event: 'vault_deck_ack',
      payload: encBroadcast({ sender: partnerName, status: 'partner_seq', label, ts: Date.now() })
    }).catch(() => {});
    flash(`✨ [${label}] 시퀀스 시그널을 ${myName}님에게 보냈습니다!`);
  };

  if (!open) return null;

  // STEP 1: 단방향 PBKDF2-SHA256 인증 게이트 (외관: 시스템 유지보수 패널)
  if (!unlocked) {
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
              onClick={onClose}
              className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold text-[12.5px] cursor-pointer"
            >
              닫기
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

  // 🔥 STEP 2: 모하나 전용 시크릿제어센터
  const activePreset = quickPresets[selectedPresetIdx] || quickPresets[0] || null;

  return (
    <div className="fixed inset-0 z-[100040] bg-[#0B0E16] text-white flex flex-col overflow-hidden">
      <header className="shrink-0 px-3.5 py-3 border-b border-white/10 bg-[#121622] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
          <div className="min-w-0">
            <div className="text-[13.5px] font-black truncate">{partnerName} 전용 시크릿제어센터</div>
            <div className="text-[10px] text-rose-300/80 font-mono">대상: {myName} · E2EE 암호화 활성</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowPinChange((v) => !v)}
            className="px-2.5 py-1.5 rounded-xl bg-white/10 text-slate-200 text-[11px] font-bold cursor-pointer"
          >
            🔑 PIN
          </button>
          <button
            type="button"
            onClick={() => { onClose?.(); onQuickHide?.(); }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 border border-white/15 text-amber-200 text-[11px] font-black cursor-pointer"
          >
            🛡️ 화면 전환
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 text-white font-black cursor-pointer"
          >
            ✕
          </button>
        </div>
      </header>

      {showPinChange && (
        <div className="shrink-0 px-4 py-3 bg-rose-950/40 border-b border-rose-500/30 flex flex-wrap items-center gap-2 text-[11.5px]">
          <input type="password" inputMode="numeric" value={newPin1} onChange={(e) => setNewPin1(e.target.value)} placeholder="새 PIN (4~8자리)" className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white outline-none w-36" />
          <input type="password" inputMode="numeric" value={newPin2} onChange={(e) => setNewPin2(e.target.value)} placeholder="새 PIN 확인" className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white outline-none w-36" />
          <button type="button" onClick={handleSaveNewPin} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-black cursor-pointer">암호화 저장</button>
        </div>
      )}

      {toast && (
        <div className="shrink-0 px-4 py-2 bg-emerald-600/25 border-b border-emerald-400/40 text-emerald-200 text-[11.5px] font-black text-center">
          {toast}
        </div>
      )}

      <nav className="shrink-0 px-3 py-2 border-b border-white/10 bg-black/30 flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
        {[
          { id: 'sm', label: `⛓️ SM · 전체 미션${smSession?.isActive ? ' ●' : ''}` },
          { id: 'dispatch', label: '🔥 이벤트 · 편지 · 시퀀스' },
          { id: 'album', label: '📸 시크릿 사진첩' },
          { id: 'chat', label: '💬 시크릿채팅' }
        ].map((tb) => (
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
            className={`px-3.5 py-2 rounded-xl text-[12px] font-black border shrink-0 cursor-pointer transition-all ${activeTab === tb.id ? 'bg-rose-600/30 border-rose-400 text-white' : 'bg-white/5 border-transparent text-slate-400 hover:text-white'}`}
          >
            {tb.label}
          </button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-4xl w-full mx-auto space-y-5 pb-16">
        {activeTab === 'sm' && (
          <div className="space-y-5">
            <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-950/60 via-[#150812] to-black border border-rose-500/40 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[15px] font-black text-rose-300">⛓️ SM 플레이 전용 제어 ({partnerName} 단독 권한)</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    SM 플레이 시작 및 종료는 오직 {partnerName}님만 컨트롤할 수 있습니다.
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${smSession?.isActive ? 'bg-rose-600/30 border-rose-400 text-rose-200 animate-pulse' : 'bg-white/10 border-white/15 text-slate-300'}`}>
                  {smSession?.isActive ? '● 진행 중' : '대기 중'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleStartSmByPartner}
                  className="py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:brightness-110 text-white font-black text-[13px] cursor-pointer active:scale-95"
                >
                  🔥 SM 플레이 시작
                </button>
                <button
                  type="button"
                  onClick={handleStopSmByPartner}
                  className="py-3.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/15 text-slate-200 font-black text-[13px] cursor-pointer active:scale-95"
                >
                  ⏹️ SM 플레이 종료
                </button>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="text-[14px] font-black text-white">
                🎯 전체 미션 · 프리셋 목록 ({quickPresets.length}종 · {myName}님에게 임의 발송)
              </div>
              {quickPresets.length === 0 ? (
                <div className="text-[12px] text-slate-400 py-4 text-center">등록된 프리셋 미션을 불러오는 중입니다.</div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[260px] overflow-y-auto pr-1">
                    {quickPresets.map((p, idx) => (
                      <button
                        key={p.id || idx}
                        type="button"
                        onClick={() => setSelectedPresetIdx(idx)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${selectedPresetIdx === idx ? 'bg-rose-600/20 border-rose-400 text-white' : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25'}`}
                      >
                        <div className="text-[12px] font-black truncate">{p.title || `미션 #${idx + 1}`}</div>
                        <div className="text-[10.5px] text-slate-400 truncate mt-0.5">{p.pose || p.space || '자유 자세'}</div>
                      </button>
                    ))}
                  </div>

                  {activePreset && (
                    <div className="p-3.5 rounded-xl bg-black/50 border border-rose-500/30 space-y-2.5">
                      <div className="text-[12px] font-black text-rose-300">선택 미션: {activePreset.title}</div>
                      <input
                        type="text"
                        value={customCmd}
                        onChange={(e) => setCustomCmd(e.target.value)}
                        placeholder={`${myName}님에게 전할 추가 지령 (비우면 기본 미션 발송)...`}
                        className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white text-[12px] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleReverseDispatchPreset(activePreset)}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-fuchsia-600 to-rose-600 text-white font-black text-[13px] cursor-pointer active:scale-95"
                      >
                        ⚡ {myName}님에게 이 미션 즉시 발송
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'dispatch' && (
          <div className="space-y-5">
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="text-[14px] font-black text-rose-300">💍 5단계 시크릿 이벤트 역발송 ({partnerName} → {myName})</div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'marital', l: '프리셋 A' },
                  { id: 'romantic', l: '프리셋 1' },
                  { id: 'dominant', l: '프리셋 2' },
                  { id: 'extreme', l: '프리셋 3' },
                  { id: 'raw', l: '프리셋 5' }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEventTheme(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${eventTheme === t.id ? 'bg-rose-600/30 border-rose-400 text-white' : 'bg-black/40 border-white/10 text-slate-400'}`}
                  >
                    {t.l}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={eventCustomLine}
                onChange={(e) => setEventCustomLine(e.target.value)}
                placeholder="첫 화면 커스텀 멘트 (비우면 선택한 프리셋 문구로 발송)..."
                className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-[12px] outline-none"
              />
              <button
                type="button"
                onClick={handleReverseSendEvent}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-black text-[13px] cursor-pointer active:scale-95"
              >
                🚀 {myName}님 화면에 5단계 이벤트 발동
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="text-[14px] font-black text-amber-300">💌 암호화 시크릿 편지 보내기 ({partnerName} → {myName})</div>
              <input
                type="text"
                value={letterTitle}
                onChange={(e) => setLetterTitle(e.target.value)}
                placeholder="편지 제목..."
                className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-[12px] font-bold outline-none"
              />
              <textarea
                rows={4}
                value={letterBody}
                onChange={(e) => setLetterBody(e.target.value)}
                placeholder={`${myName}님에게 보낼 비밀 편지 내용 (AES-256 암호화 전송)...`}
                className="w-full p-3 rounded-xl bg-black/50 border border-white/15 text-white text-[12px] outline-none resize-none"
              />
              <button
                type="button"
                onClick={handleReverseSendLetter}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 text-slate-950 font-black text-[13px] cursor-pointer active:scale-95"
              >
                💌 암호화 편지 즉시 발송
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
              <div className="text-[14px] font-black text-fuchsia-300">✨ 1클릭 시퀀스 호출 시그널</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  '💓 지금 바로 보고 싶어',
                  '💬 시크릿채팅 들어와',
                  '🔥 오늘 밤 시퀀스 예약',
                  '📸 사진첩 확인해줘!'
                ].map((sig) => (
                  <button
                    key={sig}
                    type="button"
                    onClick={() => handleReverseSignal(sig)}
                    className="py-2.5 px-2 rounded-xl bg-fuchsia-950/50 border border-fuchsia-500/35 hover:bg-fuchsia-900/60 text-fuchsia-100 text-[11px] font-bold cursor-pointer active:scale-95"
                  >
                    {sig}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'album' && (
          <SecretEncryptedAlbum
            myName={myName}
            partnerName={partnerName}
            currentUserName={partnerName}
            liveBusChannelRef={liveBusChannelRef}
          />
        )}
      </div>
    </div>
  );
}
