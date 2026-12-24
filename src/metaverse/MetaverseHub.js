// src/metaverse/MetaverseHub.js (Channel Collision Fixed — Stable Multiplayer Across All Floors)
import React, { useState, useEffect } from 'react';
import VirtualChurchLobby from '../pages/VirtualChurchLobby';
import CafeOffice2F from './CafeOffice2F';
import Sanctuary3F from './Sanctuary3F';
import MediaParents4F from './MediaParents4F';
import Fellowship5F from './Dining5F';
import Education6F from './Education6F';
import SkyGarden7F from './SkyGarden7F';

const ACTIVE_FLOORS = [
  { id: '1F', label: '1F 로비', channel: 'metaverse_lobby_1f' },
  { id: '2F', label: '2F 카페·목양', channel: 'metaverse_cafe_2f' },
  { id: '3F', label: '3F 본당', channel: 'metaverse_sanctuary_3f' },
  { id: '4F', label: '4F 유아실', channel: 'metaverse_parents_4f' },
  { id: '5F', label: '5F 친교·찬양', channel: 'metaverse_dining_5f' },
  { id: '6F', label: '6F 교육관', channel: 'metaverse_edu_6f' },
  { id: '7F', label: '7F 브릭월드', channel: 'metaverse_skygarden_7f' }
];

let _hubAudioCtx = null;
const playHubElevatorChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!_hubAudioCtx) _hubAudioCtx = new AudioCtx();
    if (_hubAudioCtx.state === 'suspended') _hubAudioCtx.resume().catch(() => {});
    const ctx = _hubAudioCtx;
    const now = ctx.currentTime;
    [659.25, 523.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.2);
      gain.gain.setValueAtTime(0.06, now + idx * 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.2 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.2);
      osc.stop(now + idx * 0.2 + 0.4);
    });
  } catch (_) {}
};

export default function MetaverseHub({ setActiveScreen }) {
  const [currentFloor, setCurrentFloor] = useState('1F');
  const [isFloorBarOpen, setIsFloorBarOpen] = useState(true);
  const [transitionBanner, setTransitionBanner] = useState(null);

  useEffect(() => {
    sessionStorage.setItem('gtc_metaverse_session_entered', '1');
    localStorage.setItem('metaverse_active_floor', '1F');
  }, []);

  const handleExitHome = () => {
    sessionStorage.removeItem('gtc_metaverse_session_entered');
    if (setActiveScreen) setActiveScreen('home');
  };

  const handleFloorChange = (targetFl) => {
    const found = ACTIVE_FLOORS.find((f) => f.id === targetFl);
    if (found) {
      if (targetFl !== currentFloor) {
        playHubElevatorChime();
        setTransitionBanner(`${found.label}으로 이동했습니다`);
        setTimeout(() => setTransitionBanner(null), 1800);
      }
      setCurrentFloor(targetFl);
      localStorage.setItem('metaverse_active_floor', targetFl);
    }
  };

  return (
    <div className="w-full h-full flex flex-col relative overflow-hidden select-none">
      {transitionBanner && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-emerald-950/90 border border-emerald-400/50 text-emerald-200 text-xs font-black shadow-2xl flex items-center gap-2 animate-fade-in pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{transitionBanner}</span>
        </div>
      )}

      <div className="fixed bottom-2.5 right-2.5 sm:bottom-4 sm:right-4 z-40 flex items-center">
        {isFloorBarOpen ? (
          <div
            style={{ backgroundColor: 'rgba(20, 22, 28, 0.96)', borderColor: 'rgba(255,255,255,0.2)' }}
            className="backdrop-blur-xl border p-1 rounded-2xl shadow-2xl flex items-center gap-1 overflow-x-auto hide-scrollbar max-w-[95vw] animate-fade-in"
          >
            {ACTIVE_FLOORS.map((fl) => {
              const isActive = currentFloor === fl.id;
              return (
                <button
                  key={fl.id}
                  onClick={() => handleFloorChange(fl.id)}
                  style={{
                    backgroundColor: isActive ? '#10B981' : 'transparent',
                    color: isActive ? '#030712' : '#E5E7EB'
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition-all whitespace-nowrap flex items-center gap-1"
                >
                  <span>{fl.label}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-stone-950 animate-pulse" />}
                </button>
              );
            })}
            <button
              onClick={() => setIsFloorBarOpen(false)}
              style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#9CA3AF' }}
              className="w-7 h-7 rounded-xl text-xs font-bold flex items-center justify-center cursor-pointer ml-0.5 shrink-0"
              title="층 이동 바 접기"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            onClick={() => setIsFloorBarOpen(true)}
            style={{ backgroundColor: 'rgba(20, 22, 28, 0.94)', color: '#34D399', borderColor: 'rgba(255,255,255,0.2)' }}
            className="px-3 py-2 rounded-full border shadow-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <span>{currentFloor} 층 이동</span>
          </button>
        )}
      </div>

      <div className="flex-1 w-full h-full relative">
        {currentFloor === '1F' && <VirtualChurchLobby setActiveScreen={setActiveScreen} onChangeFloor={handleFloorChange} />}
        {currentFloor === '2F' && <CafeOffice2F setActiveScreen={setActiveScreen} onChangeFloor={handleFloorChange} onExitHome={handleExitHome} />}
        {currentFloor === '3F' && <Sanctuary3F setActiveScreen={setActiveScreen} onChangeFloor={handleFloorChange} onExitHome={handleExitHome} />}
        {currentFloor === '4F' && <MediaParents4F setActiveScreen={setActiveScreen} onChangeFloor={handleFloorChange} onExitHome={handleExitHome} />}
        {currentFloor === '5F' && <Fellowship5F setActiveScreen={setActiveScreen} onChangeFloor={handleFloorChange} onExitHome={handleExitHome} />}
        {currentFloor === '6F' && <Education6F setActiveScreen={setActiveScreen} onChangeFloor={handleFloorChange} onExitHome={handleExitHome} />}
        {currentFloor === '7F' && <SkyGarden7F setActiveScreen={setActiveScreen} onChangeFloor={handleFloorChange} onExitHome={handleExitHome} />}
      </div>
    </div>
  );
}