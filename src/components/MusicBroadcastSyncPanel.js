// src/components/MusicBroadcastSyncPanel.js
// 해성교회 뮤직 스튜디오 v7.5 — 예배 자막 콘솔(HaesungWorshipLive) 실시간 양방향 연동 & 유치부 공과 원터치 연동
import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  ExternalLink,
  Flame,
  Monitor,
  Radio,
  RefreshCw,
  Send,
  Sparkles
} from 'lucide-react';

const WORSHIP_LIVE_BC = 'haesung_worship_live_bc_v4';
const WORSHIP_LIVE_CUES_KEY = 'haesung_worship_live_cues_v4';
const CURRICULUM_KEY = 'haesung_curriculum_lessons_v3';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

export default function MusicBroadcastSyncPanel({
  vjOverlayTitle,
  vjOverlaySub,
  onSetVjText,
  followBroadcast,
  onToggleFollowBroadcast,
  onActivateKidsWorship,
  onOpenCleanLedWindow,
  onPushCurrentToBroadcast,
  theme,
  notify
}) {
  const [broadcastCues, setBroadcastCues] = useState(() => loadJson(WORSHIP_LIVE_CUES_KEY, []));
  const [lessons, setLessons] = useState(() => loadJson(CURRICULUM_KEY, []));

  const refreshAll = useCallback(() => {
    setBroadcastCues(loadJson(WORSHIP_LIVE_CUES_KEY, []));
    setLessons(loadJson(CURRICULUM_KEY, []));
    notify?.('방송실 예배 순서 큐 및 유치부 공과 목록을 새로고침했습니다.');
  }, [notify]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === WORSHIP_LIVE_CUES_KEY) setBroadcastCues(loadJson(WORSHIP_LIVE_CUES_KEY, []));
      if (e.key === CURRICULUM_KEY) setLessons(loadJson(CURRICULUM_KEY, []));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const sendLessonToBroadcastAndVj = (lesson) => {
    const title = lesson.title || '하나바이블 공과';
    const sub = lesson.memory_verse || lesson.scripture_ref || lesson.big_idea || '';
    onSetVjText?.(title, sub);
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
        bc.postMessage({
          type: 'PASTOR_LIVE_SLIDE',
          payload: {
            slide: {
              id: `kids_${lesson.id}_${Date.now()}`,
              header: `${lesson.unit_label || '해성 유치부'} · ${lesson.scripture_ref || ''}`,
              text: title,
              sub
            },
            nextSlide: null,
            cueTitle: `유치부 공과 · ${title}`
          }
        });
        setTimeout(() => bc.close(), 250);
      } catch (_) {}
    }
    notify?.(`[${title}] VJ 무대 타이틀 및 방송실 자막에 즉시 적용했습니다!`);
  };

  return (
    <div className="max-w-[1560px] mx-auto grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* 좌측 7컬럼: 예배 방송 자막 콘솔 (HaesungWorshipLive) 실시간 연동 */}
      <section className={`xl:col-span-7 p-4 rounded-2xl border space-y-3.5 ${theme.panelBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className={`text-[13px] font-black inline-flex items-center gap-1.5 ${theme.textPrimary}`}>
              <Radio className="w-4 h-4 text-emerald-500" />
              <span>예배 방송 자막 콘솔 (HaesungWorshipLive) 실시간 연동</span>
            </div>
            <p className={`text-[11px] mt-0.5 ${theme.textMuted}`}>
              방송방 예배 순서 큐를 클릭해 VJ 타이틀과 동기화하거나, 현재 VJ 자막을 방송실 화면으로 바로 송출합니다.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCleanLedWindow}
              className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${theme.btnNeutral}`}
            >
              <ExternalLink className="w-3.5 h-3.5" /> 2번 모니터 LED창
            </button>
            <button
              type="button"
              onClick={refreshAll}
              className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${theme.btnNeutral}`}
            >
              <RefreshCw className="w-3.5 h-3.5" /> 새로고침
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onPushCurrentToBroadcast}
            className="h-10 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> 현재 VJ 자막 즉시 송출
          </button>
          <button
            type="button"
            onClick={onToggleFollowBroadcast}
            className={`h-10 px-3 rounded-xl border text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              followBroadcast ? 'bg-emerald-500 border-emerald-400 text-black' : theme.btnNeutral
            }`}
          >
            <Monitor className="w-3.5 h-3.5" /> 방송방 자막 자동 추종 {followBroadcast ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => window.open(`${window.location.origin}${window.location.pathname}?worship_live=audience`, '_blank', 'noopener,noreferrer')}
            className={`h-10 px-3 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnNeutral}`}
          >
            <ExternalLink className="w-3.5 h-3.5" /> 회중 자막 송출창 열기
          </button>
        </div>

        <div className="space-y-2">
          <div className={`text-[11px] font-mono font-bold ${theme.textMuted}`}>
            현재 방송방 예배 순서 큐 ({broadcastCues.length}건) — 슬라이드 클릭 시 VJ 무대 자막 즉시 반영
          </div>
          {broadcastCues.length === 0 ? (
            <div className={`p-6 rounded-xl border text-center text-[12px] ${theme.subPanelBg} ${theme.textMuted}`}>
              저장된 방송방 예배 순서가 없습니다. [예배 자막·송출] 메뉴를 한 번 열면 기본 순서가 자동 생성됩니다.
            </div>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {broadcastCues.map((cue) => (
                <div key={cue.id} className={`p-3 rounded-xl border space-y-2 ${theme.subPanelBg}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[12px] font-black truncate ${theme.textPrimary}`}>{cue.title}</span>
                    <span className={`text-[10px] font-mono shrink-0 ${theme.textMuted}`}>{(cue.slides || []).length} 슬라이드</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(cue.slides || []).map((sl, idx) => (
                      <button
                        key={sl.id || idx}
                        type="button"
                        onClick={() => {
                          onSetVjText?.(sl.header || cue.title, sl.text || sl.sub || '');
                          notify?.(`[${cue.title} #${idx + 1}] VJ 오버레이 자막에 적용했습니다.`);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold max-w-[260px] truncate cursor-pointer ${theme.btnNeutral}`}
                      >
                        <span className={`font-mono font-bold mr-1 ${theme.accentText}`}>#{idx + 1}</span>
                        {(sl.text || sl.header || '슬라이드').replace(/\n/g, ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 우측 5컬럼: 해성 유치부 플랫폼 유기적 연동 */}
      <section className={`xl:col-span-5 p-4 rounded-2xl border space-y-3.5 ${theme.panelBg}`}>
        <div>
          <div className={`text-[13px] font-black inline-flex items-center gap-1.5 ${theme.textPrimary}`}>
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>해성 유치부 플랫폼 유기적 연동</span>
          </div>
          <p className={`text-[11px] mt-0.5 ${theme.textMuted}`}>
            유치부 커리큘럼(공과·암송말씀)을 불러와 파스텔 햇살 VJ, 120 BPM 밝은 율동 리듬, 별빛 폭죽 FX와 함께 즉시 예배를 진행합니다.
          </p>
        </div>

        <button
          type="button"
          onClick={onActivateKidsWorship}
          className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 hover:brightness-105 text-white text-[12.5px] font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
        >
          <Flame className="w-4 h-4" /> 유치부 예배 원터치 ON (파스텔 VJ + 120BPM + 폭죽 FX)
        </button>

        <div className="space-y-2">
          <div className={`text-[11px] font-mono font-bold flex items-center gap-1.5 ${theme.textMuted}`}>
            <BookOpen className="w-3.5 h-3.5" /> 연동된 하나바이블 공과 · 암송말씀 ({lessons.length}건)
          </div>
          {lessons.length === 0 ? (
            <div className={`p-5 rounded-xl border text-center text-[11.5px] ${theme.subPanelBg} ${theme.textMuted}`}>
              등록된 하나바이블 공과가 없습니다. [하나바이블 공과] 메뉴에 공과를 등록하면 여기에 자동 연동됩니다.
            </div>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {lessons.map((ls) => (
                <div key={ls.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${theme.subPanelBg}`}>
                  <div className="min-w-0">
                    <div className={`text-[12px] font-black truncate ${theme.textPrimary}`}>
                      {ls.unit_label ? `[${ls.unit_label}] ` : ''}{ls.title}
                    </div>
                    {(ls.memory_verse || ls.scripture_ref) && (
                      <div className={`text-[10.5px] truncate mt-0.5 ${theme.textMuted}`}>
                        {ls.scripture_ref} {ls.memory_verse}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => sendLessonToBroadcastAndVj(ls)}
                    className={`h-8 px-3 rounded-lg border text-[11px] font-black shrink-0 cursor-pointer whitespace-nowrap ${theme.btnAccent}`}
                  >
                    VJ · 자막 적용
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
