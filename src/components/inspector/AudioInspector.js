// src/components/inspector/AudioInspector.js (Live AudioDSP VU/LUFS Metering + Real-Time Track FX Binding)
import React, { useMemo, useState, useEffect } from 'react';
import { useNLEStore } from '../../store/useNLEStore';
import { audioDSP } from '../../engine/AudioDSP';

const SvgVolume = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.757 3.63 8.25 4.51 8.25H6.75z" />
  </svg>
);
const SvgDucking = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
  </svg>
);
const SvgEqualizer = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 13.5V3.75m0 9.75a1.5 1.5 0 010 3m0-3a1.5 1.5 0 000 3m0 3.75V16.5m12-3V3.75m0 9.75a1.5 1.5 0 010 3m0-3a1.5 1.5 0 000 3m0 3.75V16.5m-6-9V3.75m0 3.75a1.5 1.5 0 010 3m0-3a1.5 1.5 0 000 3m0 9.75V10.5" />
  </svg>
);
const SvgReverb = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3" />
  </svg>
);
const SvgReset = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
  </svg>
);

export default function AudioInspector({ clip }) {
  const { updateClip, isPlaying } = useNLEStore();
  const [liveMeter, setLiveMeter] = useState({ l: 0, r: 0, lufs: -70 });

  const trackId = clip?.trackId || 'A1';
  const volume = clip?.volume ?? 100;
  const pan = clip?.pan ?? 0;
  const fadeIn = clip?.fadeIn ?? 0;
  const fadeOut = clip?.fadeOut ?? 0;
  const ducking = {
    enabled: clip?.autoDucking ?? false,
    reductionDb: clip?.duckingAmount ?? -18,
    attackMs: clip?.duckingAttack ?? 120,
    releaseMs: clip?.duckingRelease ?? 350
  };
  const eq = { low: 0, mid: 0, high: 0, air: 0, ...(clip?.eq || {}) };
  const reverb = clip?.reverb || { enabled: false, type: 'studio', wet: 25 };
  const voiceFx = clip?.voiceFx || 'none';

  // ★ AudioDSP 60fps 실시간 VU · LUFS 미터링
  useEffect(() => {
    if (!clip || !isPlaying) {
      setLiveMeter({ l: 0, r: 0, lufs: -70 });
      return;
    }
    let rafId;
    const tick = () => {
      const lvl = typeof audioDSP?.getTrackLevel === 'function' ? audioDSP.getTrackLevel(trackId) : 0;
      const lufs = typeof audioDSP?.getMasterLoudnessLUFS === 'function' ? audioDSP.getMasterLoudnessLUFS() : -70;
      const lMult = pan > 0 ? 1 - (pan / 100) * 0.45 : 1;
      const rMult = pan < 0 ? 1 - (Math.abs(pan) / 100) * 0.45 : 1;
      setLiveMeter({
        l: Math.min(100, Math.round(lvl * lMult)),
        r: Math.min(100, Math.round(lvl * rMult)),
        lufs
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [clip, isPlaying, trackId, pan]);

  // ★ 슬라이더 조작 시 AudioDSP에 즉시 동기화
  const syncDsp = (next = {}) => {
    if (typeof audioDSP?.updateTrackFX === 'function') {
      audioDSP.updateTrackFX(trackId, {
        volume: next.volume ?? volume,
        pan: (next.pan ?? pan) / 100,
        eq: next.eq ?? eq,
        reverbType: (next.reverb ?? reverb).enabled ? (next.reverb ?? reverb).type : 'none',
        voiceFx: next.voiceFx ?? voiceFx
      });
    }
  };

  const eqSvgPath = useMemo(() => {
    const getY = (db) => 25 - (db / 15) * 20;
    return `M 0,25 C 30,${getY(eq.low)} 60,${getY(eq.low)} 90,${getY(eq.mid)} C 120,${getY(eq.mid)} 150,${getY(eq.high)} 180,${getY(eq.high)} C 210,${getY(eq.air)} 230,${getY(eq.air)} 240,${getY(eq.air)}`;
  }, [eq.low, eq.mid, eq.high, eq.air]);

  if (!clip) return null;

  const handleChange = (key, value) => {
    updateClip(clip.id, { [key]: value });
    syncDsp({ [key]: value });
  };

  const handleEqChange = (band, value) => {
    const nextEq = { ...eq, [band]: Number(value) };
    updateClip(clip.id, { eq: nextEq });
    syncDsp({ eq: nextEq });
  };

  const handleDuckingChange = (key, value) => {
    const nextEnabled = key === 'enabled' ? value : ducking.enabled;
    const nextDb = key === 'reductionDb' ? Number(value) : ducking.reductionDb;
    updateClip(clip.id, { autoDucking: nextEnabled, duckingAmount: nextDb });
    if (typeof audioDSP?.setDucking === 'function') {
      audioDSP.setDucking(nextEnabled, trackId, nextDb);
    }
  };

  const handleReverbChange = (key, value) => {
    const nextRev = { ...reverb, [key]: value };
    updateClip(clip.id, { reverb: nextRev });
    syncDsp({ reverb: nextRev });
  };

  const volumeDb = Math.round(20 * Math.log10(Math.max(0.001, volume / 100)));
  const isClipping = liveMeter.l >= 96 || liveMeter.r >= 96 || volume > 140;

  return (
    <div className="p-3.5 bg-[#12141C] border border-white/10 rounded-2xl space-y-3.5 select-none text-zinc-300 font-sans shadow-xl text-xs">
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="p-1 rounded bg-emerald-500/10 text-emerald-400"><SvgVolume /></span>
          <span className="font-mono font-black text-xs text-white tracking-wider">FAIRLIGHT AUDIO DSP</span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px]">
          <span className="text-sky-400 font-bold">{liveMeter.lufs} LUFS</span>
          <span className={`px-1.5 py-0.2 rounded font-bold border ${isClipping ? 'bg-rose-950 text-rose-400 border-rose-800 animate-pulse' : 'bg-emerald-950 text-emerald-400 border-emerald-800'}`}>
            {isClipping ? 'CLIP' : 'OK'}
          </span>
        </div>
      </div>

      {/* 실시간 스테레오 VU 미터 */}
      <div className="bg-[#08090C] p-2 rounded-xl border border-white/5 space-y-1">
        <div className="flex justify-between text-[9px] font-mono text-zinc-500">
          <span>-60dB</span><span>-36dB</span><span>-18dB</span><span>-6dB</span>
          <span className="text-amber-400">0dB</span><span className="text-rose-400">+6dB</span>
        </div>
        <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden flex">
          <div className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 transition-all duration-75" style={{ width: `${liveMeter.l}%` }} />
        </div>
        <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden flex">
          <div className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 transition-all duration-75" style={{ width: `${liveMeter.r}%` }} />
        </div>
      </div>

      {/* 볼륨 · 패닝 · 페이드 */}
      <div className="space-y-3 bg-[#090A0E] p-3 rounded-xl border border-white/5">
        <div className="space-y-1">
          <div className="flex justify-between items-center text-[10.5px] font-bold">
            <span className="text-zinc-400">MASTER CLIP GAIN</span>
            <div className="flex items-center gap-2">
              <span className={`font-mono font-black ${volume > 100 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {volume}% ({volumeDb > 0 ? `+${volumeDb}` : volumeDb} dB)
              </span>
              <button onClick={() => { handleChange('volume', 100); handleChange('pan', 0); }} className="text-zinc-500 hover:text-white p-0.5 cursor-pointer"><SvgReset /></button>
            </div>
          </div>
          <input type="range" min="0" max="200" step="1" value={volume} onChange={(e) => handleChange('volume', Number(e.target.value))} className="w-full h-1.5 accent-emerald-400 bg-zinc-800 rounded cursor-pointer" />
        </div>

        <div className="space-y-1 pt-1.5 border-t border-white/5">
          <div className="flex justify-between text-[10px] font-mono text-zinc-400 font-bold">
            <span>STEREO PANNING</span>
            <span className="text-white">{pan === 0 ? 'C (CENTER)' : pan < 0 ? `L ${Math.abs(pan)}%` : `R ${pan}%`}</span>
          </div>
          <input type="range" min="-100" max="100" step="2" value={pan} onChange={(e) => handleChange('pan', Number(e.target.value))} className="w-full h-1 accent-[#00E5FF] bg-zinc-800 rounded cursor-pointer" />
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1.5 border-t border-white/5">
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono text-zinc-400 font-bold">
              <span>FADE IN</span><span className="text-emerald-300">{fadeIn.toFixed(1)}s</span>
            </div>
            <input type="range" min="0" max="5.0" step="0.1" value={fadeIn} onChange={(e) => handleChange('fadeIn', Number(e.target.value))} className="w-full h-1 accent-emerald-400 bg-zinc-800 rounded cursor-pointer" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono text-zinc-400 font-bold">
              <span>FADE OUT</span><span className="text-emerald-300">{fadeOut.toFixed(1)}s</span>
            </div>
            <input type="range" min="0" max="5.0" step="0.1" value={fadeOut} onChange={(e) => handleChange('fadeOut', Number(e.target.value))} className="w-full h-1 accent-emerald-400 bg-zinc-800 rounded cursor-pointer" />
          </div>
        </div>
      </div>

      {/* 오토 더킹 */}
      <div className="p-3 bg-[#090A0E] rounded-xl border border-white/5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="p-1 rounded bg-amber-500/10 text-amber-400"><SvgDucking /></span>
            <span className="text-xs font-bold text-white">배경음악 오토 더킹 (Sidechain)</span>
          </div>
          <input type="checkbox" checked={ducking.enabled} onChange={(e) => handleDuckingChange('enabled', e.target.checked)} className="w-4 h-4 accent-amber-400 cursor-pointer" />
        </div>
        {ducking.enabled && (
          <div className="space-y-1 pt-2 border-t border-white/5">
            <div className="flex justify-between text-[10px] font-mono text-zinc-400 font-bold">
              <span>GAIN REDUCTION</span><span className="text-amber-400">{ducking.reductionDb} dB</span>
            </div>
            <input type="range" min="-36" max="-6" step="1" value={ducking.reductionDb} onChange={(e) => handleDuckingChange('reductionDb', e.target.value)} className="w-full h-1 accent-amber-400 bg-zinc-800 rounded cursor-pointer" />
          </div>
        )}
      </div>

      {/* 4-Band Parametric EQ */}
      <div className="p-3 bg-[#090A0E] rounded-xl border border-white/5 space-y-2.5">
        <div className="flex items-center justify-between border-b border-white/5 pb-1.5">
          <div className="flex items-center gap-1.5">
            <span className="p-1 rounded bg-teal-500/10 text-teal-400"><SvgEqualizer /></span>
            <span className="font-mono font-black text-xs text-white tracking-wider">4-BAND PARAMETRIC EQ</span>
          </div>
          <button onClick={() => { const z = { low: 0, mid: 0, high: 0, air: 0 }; updateClip(clip.id, { eq: z }); syncDsp({ eq: z }); }} className="text-zinc-500 hover:text-white p-0.5 cursor-pointer"><SvgReset /></button>
        </div>

        <div className="h-12 bg-black/60 rounded-lg border border-white/10 relative overflow-hidden flex items-center justify-center p-1">
          <svg className="w-full h-full" viewBox="0 0 240 50">
            <path d={eqSvgPath} fill="none" stroke="#00E5FF" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {[
            { k: 'low', l: 'LOW (250Hz)' }, { k: 'mid', l: 'MID (1kHz)' },
            { k: 'high', l: 'HIGH (4kHz)' }, { k: 'air', l: 'AIR (10kHz)' }
          ].map((b) => (
            <div key={b.k} className="space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-zinc-400 font-bold">
                <span>{b.l}</span><span className="text-teal-400">{eq[b.k] > 0 ? `+${eq[b.k]}` : eq[b.k]} dB</span>
              </div>
              <input type="range" min="-15" max="15" step="0.5" value={eq[b.k]} onChange={(e) => handleEqChange(b.k, e.target.value)} className="w-full h-1 accent-teal-400 bg-zinc-800 rounded cursor-pointer" />
            </div>
          ))}
        </div>
      </div>

      {/* 공간계 리버브 */}
      <div className="p-3 bg-[#090A0E] rounded-xl border border-white/5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="p-1 rounded bg-indigo-500/10 text-indigo-400"><SvgReverb /></span>
            <span className="font-mono font-black text-xs text-white">STUDIO REVERB</span>
          </div>
          <input type="checkbox" checked={reverb.enabled} onChange={(e) => handleReverbChange('enabled', e.target.checked)} className="w-4 h-4 accent-indigo-400 cursor-pointer" />
        </div>
        {reverb.enabled && (
          <select value={reverb.type} onChange={(e) => handleReverbChange('type', e.target.value)} className="w-full bg-[#14161F] border border-white/10 rounded-lg p-1.5 text-white text-[10.5px] font-bold outline-none cursor-pointer">
            <option value="studio">스튜디오 룸 (Studio)</option>
            <option value="cathedral">대성당/예배당 (Cathedral)</option>
            <option value="hall">콘서트 홀 (Hall)</option>
          </select>
        )}
      </div>
    </div>
  );
}