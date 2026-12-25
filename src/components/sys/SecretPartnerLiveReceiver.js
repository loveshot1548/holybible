// src/components/sys/SecretPartnerLiveReceiver.js
// 파트너 기기 전용 실시간 원격 수신기 (터치 스파크 · 라이브 햅틱 펄스 · DJ 사운드보드 · 퀵 체크인 응답 · 원격 호출 · 패닉 위장)
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { encBroadcast } from '../../lib/privateVault';

let _fxAudioCtx = null;
function getFxAudioCtx() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!_fxAudioCtx) _fxAudioCtx = new AC();
  if (_fxAudioCtx.state === 'suspended') _fxAudioCtx.resume().catch(() => {});
  return _fxAudioCtx;
}

export function playDeckSoundFx(fxId = 'chime', vol = 0.25) {
  try {
    const ctx = getFxAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const v = Math.max(0.02, Math.min(0.45, vol));

    const tone = (freq, start, dur, type = 'sine', gainMul = 1) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      g.gain.setValueAtTime(0.001, now + start);
      g.gain.linearRampToValueAtTime(v * gainMul, now + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + start + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };

    if (fxId === 'heartbeat') {
      tone(72, 0, 0.16, 'sine', 1.4);
      tone(64, 0.22, 0.22, 'sine', 1.2);
    } else if (fxId === 'knock') {
      tone(150, 0, 0.07, 'triangle', 1.2);
      tone(140, 0.16, 0.07, 'triangle', 1.2);
      tone(145, 0.32, 0.09, 'triangle', 1.3);
    } else if (fxId === 'sparkle') {
      [880, 1174.66, 1396.91, 1760].forEach((f, i) => tone(f, i * 0.065, 0.28, 'sine', 0.7));
    } else if (fxId === 'bell') {
      tone(1046.5, 0, 0.75, 'sine', 0.9);
      tone(2093.0, 0, 0.45, 'triangle', 0.35);
    } else if (fxId === 'alert') {
      tone(587.33, 0, 0.16, 'triangle', 0.9);
      tone(880, 0.16, 0.28, 'triangle', 0.9);
    } else {
      // default chime
      tone(523.25, 0, 0.28, 'sine', 0.85);
      tone(659.25, 0.12, 0.32, 'sine', 0.85);
      tone(783.99, 0.24, 0.45, 'sine', 0.9);
    }
  } catch (_) {}
}

export default function SecretPartnerLiveReceiver({
  isPartner = false,
  targetName = 'PARTNER',
  liveBusChannelRef = null,
  acousticRef = null,
  setActiveScreen = null,
  onQuickPanicHide = null
}) {
  const [sparks, setSparks] = useState([]);
  const [pulseFlash, setPulseFlash] = useState(null); // { color, id }
  const [deckToast, setDeckToast] = useState(null); // { id, text, burnSec, remainSec }
  const [ackPrompt, setAckPrompt] = useState(null); // { id, question }
  const [spotlightCall, setSpotlightCall] = useState(null); // { screen, label }
  const panicTapsRef = useRef([]);

  // Burn countdown for self-destructing toast
  useEffect(() => {
    if (!deckToast || !deckToast.burnSec) return undefined;
    const t = setInterval(() => {
      setDeckToast((prev) => {
        if (!prev) return null;
        const next = (prev.remainSec ?? prev.burnSec) - 1;
        if (next <= 0) return null;
        return { ...prev, remainSec: next };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [deckToast?.id, deckToast?.burnSec]);

  // Partner stealth panic: ESC x2 or top-right corner rapid 3-tap
  useEffect(() => {
    if (!isPartner) return undefined;
    let lastEsc = 0;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        const now = Date.now();
        if (now - lastEsc < 480) {
          setDeckToast(null);
          setAckPrompt(null);
          setSpotlightCall(null);
          setSparks([]);
          if (typeof onQuickPanicHide === 'function') onQuickPanicHide();
        }
        lastEsc = now;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPartner, onQuickPanicHide]);

  const sendAckReply = useCallback((statusCode, label) => {
    setAckPrompt(null);
    if (navigator.vibrate) try { navigator.vibrate(40); } catch (_) {}
    if (liveBusChannelRef?.current) {
      liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'vault_deck_ack',
        payload: encBroadcast({
          status: statusCode,
          label,
          sender: targetName,
          ts: Date.now()
        })
      }).catch(() => {});
    }
  }, [liveBusChannelRef, targetName]);

  // Receive decrypted commands dispatched by SyncConsole's liveBusChannel
  useEffect(() => {
    if (!isPartner) return undefined;

    const onDeckCmd = (ev) => {
      const cmd = ev?.detail;
      if (!cmd || !cmd.kind) return;

      if (cmd.kind === 'touch_spark') {
        const id = `sp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        const entry = {
          id,
          nx: Math.max(0.03, Math.min(0.97, Number(cmd.nx) || 0.5)),
          ny: Math.max(0.03, Math.min(0.97, Number(cmd.ny) || 0.5)),
          style: cmd.style || 'ripple',
          color: cmd.color || '#F43F5E'
        };
        setSparks((prev) => [...prev.slice(-18), entry]);
        if (navigator.vibrate) try { navigator.vibrate(22); } catch (_) {}
        setTimeout(() => {
          setSparks((prev) => prev.filter((x) => x.id !== id));
        }, 1450);
      } else if (cmd.kind === 'haptic_tap') {
        const ms = Math.max(30, Math.min(350, Number(cmd.duration) || 85));
        if (navigator.vibrate) try { navigator.vibrate(ms); } catch (_) {}
        const fid = Date.now();
        setPulseFlash({ id: fid, color: cmd.color || '#F43F5E' });
        setTimeout(() => setPulseFlash((p) => (p?.id === fid ? null : p)), 420);
      } else if (cmd.kind === 'sound_fx') {
        playDeckSoundFx(cmd.fxId || 'chime', Number(cmd.volume) || 0.25);
        if (navigator.vibrate) try { navigator.vibrate([35, 45, 35]); } catch (_) {}
      } else if (cmd.kind === 'bgm_control') {
        if (acousticRef?.current) {
          if (typeof cmd.volume === 'number') {
            acousticRef.current.volume = Math.max(0, Math.min(1, cmd.volume));
          }
          if (cmd.action === 'play') acousticRef.current.play().catch(() => {});
          else if (cmd.action === 'pause') acousticRef.current.pause();
        }
      } else if (cmd.kind === 'live_toast') {
        const burnSec = Number(cmd.burnSec) || 0;
        const tid = Date.now();
        setDeckToast({
          id: tid,
          text: String(cmd.text || ''),
          burnSec,
          remainSec: burnSec || 0
        });
        if (navigator.vibrate) try { navigator.vibrate([60, 50, 80]); } catch (_) {}
        if (!burnSec) {
          setTimeout(() => setDeckToast((p) => (p?.id === tid ? null : p)), 6500);
        }
      } else if (cmd.kind === 'ack_ping') {
        playDeckSoundFx('chime', 0.22);
        if (navigator.vibrate) try { navigator.vibrate([70, 60, 70]); } catch (_) {}
        setAckPrompt({
          id: Date.now(),
          question: String(cmd.question || '지금 잠깐 괜찮아?')
        });
      } else if (cmd.kind === 'teleport') {
        if (cmd.force && typeof setActiveScreen === 'function' && cmd.screen) {
          setActiveScreen(cmd.screen);
          playDeckSoundFx('sparkle', 0.2);
        } else {
          playDeckSoundFx('bell', 0.2);
          setSpotlightCall({
            screen: cmd.screen || 'directChannel',
            label: cmd.label || '1:1 비밀 채널에서 기다리고 있어'
          });
        }
      } else if (cmd.kind === 'kill_all') {
        setSparks([]);
        setPulseFlash(null);
        setDeckToast(null);
        setAckPrompt(null);
        setSpotlightCall(null);
      }
    };

    window.addEventListener('gtc_vault_deck_cmd', onDeckCmd);
    return () => window.removeEventListener('gtc_vault_deck_cmd', onDeckCmd);
  }, [isPartner, acousticRef, setActiveScreen]);

  if (!isPartner) return null;

  const handleCornerStealthTap = () => {
    const now = Date.now();
    panicTapsRef.current = [...panicTapsRef.current.filter((t) => now - t < 750), now];
    if (panicTapsRef.current.length >= 3) {
      panicTapsRef.current = [];
      setDeckToast(null);
      setAckPrompt(null);
      setSpotlightCall(null);
      setSparks([]);
      if (typeof onQuickPanicHide === 'function') onQuickPanicHide();
    }
  };

  const overlayUi = (
    <>
      {/* 보이지 않는 우상단 3연타 스텔스 패닉 센서 */}
      <button
        type="button"
        aria-label="stealth-corner"
        onClick={handleCornerStealthTap}
        className="fixed top-0 right-0 w-10 h-10 z-[195] opacity-0 pointer-events-auto"
      />

      {/* 라이브 햅틱 펄스 화면 가장자리 글로우 */}
      {pulseFlash && (
        <div
          style={{ boxShadow: `inset 0 0 72px ${pulseFlash.color}88` }}
          className="fixed inset-0 z-[230] pointer-events-none transition-opacity duration-300"
        />
      )}

      {/* 원격 터치 스파크 & 하트 파동 */}
      {sparks.length > 0 && (
        <div className="fixed inset-0 z-[232] pointer-events-none overflow-hidden">
          {sparks.map((sp) => (
            <div
              key={sp.id}
              style={{ left: `${sp.nx * 100}%`, top: `${sp.ny * 100}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              {sp.style === 'heart' ? (
                <div
                  style={{ color: sp.color, textShadow: `0 0 18px ${sp.color}` }}
                  className="text-[28px] animate-bounce"
                >
                  ♥
                </div>
              ) : (
                <span
                  style={{ borderColor: sp.color, boxShadow: `0 0 22px ${sp.color}` }}
                  className="block w-12 h-12 rounded-full border-2 animate-ping"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* 시크릿 라이브 토스트 (자가소멸 타이머 지원) */}
      {deckToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[240] w-[92vw] max-w-sm pointer-events-auto animate-fade-in-up">
          <div className="px-4 py-3 rounded-2xl bg-slate-950/92 border border-rose-400/45 text-white shadow-[0_10px_35px_rgba(0,0,0,0.55)] backdrop-blur-xl flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[13px] font-bold leading-snug break-keep">{deckToast.text}</div>
              {deckToast.burnSec > 0 && (
                <div className="text-[10px] font-mono text-amber-300">
                  🔥 {deckToast.remainSec}초 뒤 자동 소멸
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDeckToast(null)}
              className="text-slate-400 hover:text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* 원탭 체크인 핑 (지금 가능 / 잠시만 / 나중에) */}
      {ackPrompt && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[242] w-[92vw] max-w-sm pointer-events-auto animate-fade-in-up">
          <div className="p-4 rounded-2xl bg-slate-950/95 border border-emerald-400/40 text-white shadow-2xl backdrop-blur-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-black text-emerald-300">📡 {ackPrompt.question}</span>
              <button type="button" onClick={() => setAckPrompt(null)} className="text-slate-400 hover:text-white text-xs cursor-pointer">✕</button>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[11.5px] font-black">
              <button
                type="button"
                onClick={() => sendAckReply('ready', '지금 가능')}
                className="py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
              >
                🟢 지금 가능
              </button>
              <button
                type="button"
                onClick={() => sendAckReply('wait', '잠시만')}
                className="py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
              >
                🟡 잠시만
              </button>
              <button
                type="button"
                onClick={() => sendAckReply('busy', '나중에')}
                className="py-2 rounded-xl bg-rose-500/85 hover:bg-rose-500 text-white cursor-pointer"
              >
                🔴 나중에
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 원격 호출 스포트라이트 배너 */}
      {spotlightCall && (
        <div className="fixed top-20 right-4 z-[241] max-w-[280px] pointer-events-auto animate-fade-in">
          <div className="p-3 rounded-2xl bg-gradient-to-r from-rose-950/95 to-slate-950/95 border border-rose-400/50 text-white shadow-2xl backdrop-blur-xl space-y-2">
            <div className="text-[12px] font-bold leading-snug">{spotlightCall.label}</div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const targetSc = spotlightCall.screen;
                  setSpotlightCall(null);
                  if (typeof setActiveScreen === 'function') setActiveScreen(targetSc);
                }}
                className="flex-1 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-black cursor-pointer"
              >
                바로 이동 →
              </button>
              <button
                type="button"
                onClick={() => setSpotlightCall(null)}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 text-slate-300 text-[11px] font-bold cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  return typeof document !== 'undefined' ? createPortal(overlayUi, document.body) : overlayUi;
}
