// src/components/DiarySpiralPlannerViews.js
// 감사 다이어리 Pro — 스파이럴데이(Spiralday) 스타일 주간(Weekly) 7일 스프레드 · 형광펜 타임테이블 · D-Day · 습관 트래커
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Clock,
  Eraser,
  Star,
  Flag,
  Check,
  Plus,
  X,
  Sparkles,
  CalendarDays
} from 'lucide-react';

export const HIGHLIGHTER_PALETTE = [
  { id: 'mint', label: '민트', color: '#99E6C8' },
  { id: 'sky', label: '스카이', color: '#9DD6F7' },
  { id: 'lemon', label: '레몬', color: '#FCE588' },
  { id: 'peach', label: '피치', color: '#FBC29D' },
  { id: 'pink', label: '로즈', color: '#F8B4CB' },
  { id: 'lavender', label: '라벤더', color: '#C9B8F5' }
];

const HOURS_LIST = Array.from({ length: 19 }, (_, i) => i + 6); // 06 ~ 24시
const DEFAULT_HABITS = ['물 2L', '말씀읽기', '기도', '감사기록'];

const TIMETABLE_KEY = (ymd) => `thanks_book_timetable_v1_${ymd}`;
const DDAY_KEY = 'thanks_book_dday_v1';
const HABITS_LIST_KEY = 'thanks_book_habits_list_v1';
const HABITS_DAY_KEY = (ymd) => `thanks_book_habits_day_v1_${ymd}`;
const WEEKLY_META_KEY = (weekMonYmd) => `thanks_book_weekly_meta_v1_${weekMonYmd}`;

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {}
}

export function formatMinutesToHM(totalMins) {
  const m = Math.max(0, Math.round(totalMins || 0));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return { h, m: rem, text: `${h}H ${String(rem).padStart(2, '0')}M` };
}

export function getTimetableTotalMinutes(slotsObj) {
  if (!slotsObj || typeof slotsObj !== 'object') return 0;
  // 각 슬롯 = 30분
  return Object.values(slotsObj).filter(Boolean).length * 30;
}

export function getMondayOfWeek(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
  const dow = dt.getDay(); // 0=Sun..6=Sat
  const diff = dow === 0 ? -6 : 1 - dow;
  dt.setDate(dt.getDate() + diff);
  return dt;
}

function formatYmd(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

// ============================================================================
// 1. 데일리 상단 D-DAY + TOTAL TIME + 하단 HABIT TRACKER 바
// ============================================================================
export function DailyDdayAndHabitStrip({
  currentDate,
  totalMinutes = 0,
  isDark = false,
  hairline,
  subtleBg,
  txtSub
}) {
  const [ddayCfg, setDdayCfg] = useState(() => loadJson(DDAY_KEY, { title: '', targetDate: '' }));
  const [editingDday, setEditingDday] = useState(false);
  const [draftTitle, setDraftTitle] = useState(ddayCfg.title || '');
  const [draftDate, setDraftDate] = useState(ddayCfg.targetDate || currentDate);

  const [habitsList, setHabitsList] = useState(() => loadJson(HABITS_LIST_KEY, DEFAULT_HABITS));
  const [dayChecks, setDayChecks] = useState(() => loadJson(HABITS_DAY_KEY(currentDate), {}));
  const [addingHabit, setAddingHabit] = useState(false);
  const [newHabitText, setNewHabitText] = useState('');

  useEffect(() => {
    setDayChecks(loadJson(HABITS_DAY_KEY(currentDate), {}));
  }, [currentDate]);

  const ddayLabel = useMemo(() => {
    if (!ddayCfg.title || !ddayCfg.targetDate) return '';
    const [cy, cm, cd] = currentDate.split('-').map(Number);
    const [ty, tm, td] = ddayCfg.targetDate.split('-').map(Number);
    const diff = Math.round((new Date(ty, tm - 1, td) - new Date(cy, cm - 1, cd)) / 86400000);
    if (diff === 0) return `${ddayCfg.title} D-DAY`;
    return diff > 0 ? `${ddayCfg.title} D-${diff}` : `${ddayCfg.title} D+${Math.abs(diff)}`;
  }, [ddayCfg, currentDate]);

  const hm = formatMinutesToHM(totalMinutes);

  const toggleHabit = (name) => {
    setDayChecks((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      saveJson(HABITS_DAY_KEY(currentDate), next);
      return next;
    });
  };

  const handleAddHabit = () => {
    const clean = newHabitText.trim();
    if (!clean || habitsList.includes(clean)) {
      setAddingHabit(false);
      setNewHabitText('');
      return;
    }
    const next = [...habitsList, clean].slice(0, 8);
    setHabitsList(next);
    saveJson(HABITS_LIST_KEY, next);
    setNewHabitText('');
    setAddingHabit(false);
  };

  return (
    <div className="space-y-2">
      {/* D-DAY & TOTAL TIME 집중 시간 헤더 바 */}
      <div className={`px-3 py-2 rounded-xl border ${hairline} ${subtleBg} flex flex-wrap items-center justify-between gap-2`}>
        <div className="flex items-center gap-2 min-w-0">
          {editingDday ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="D-Day 제목 (예: 특새)"
                className={`h-7 px-2 rounded-lg border ${hairline} bg-transparent text-[11.5px] font-bold w-32 outline-none select-text`}
              />
              <input
                type="date"
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                className={`h-7 px-1.5 rounded-lg border ${hairline} bg-transparent text-[11px] font-mono outline-none`}
              />
              <button
                type="button"
                onClick={() => {
                  const next = { title: draftTitle.trim(), targetDate: draftDate };
                  setDdayCfg(next);
                  saveJson(DDAY_KEY, next);
                  setEditingDday(false);
                }}
                className="h-7 px-2.5 rounded-lg bg-[#B8523A] text-white text-[11px] font-bold cursor-pointer"
              >
                저장
              </button>
              <button type="button" onClick={() => setEditingDday(false)} className={`p-1 ${txtSub} cursor-pointer`}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraftTitle(ddayCfg.title || '');
                setDraftDate(ddayCfg.targetDate || currentDate);
                setEditingDday(true);
              }}
              className="inline-flex items-center gap-1.5 text-[11.5px] font-bold cursor-pointer hover:opacity-80"
            >
              <Flag className="w-3.5 h-3.5 text-[#B8523A]" />
              <span className={ddayLabel ? 'text-[#B8523A]' : txtSub}>
                {ddayLabel || '+ D-Day 설정'}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-baseline gap-1.5 shrink-0">
          <span className={`text-[10px] font-mono font-bold uppercase ${txtSub}`}>TOTAL TIME</span>
          <span className="font-mono text-[18px] font-black tracking-tight text-[#3B526B] dark:text-[#93C5FD]">
            {hm.h}<span className="text-[11px] font-bold mx-0.5">H</span>
            {String(hm.m).padStart(2, '0')}<span className="text-[11px] font-bold ml-0.5">M</span>
          </span>
        </div>
      </div>

      {/* HABIT TRACKER 습관 체크 바 */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className={`text-[10px] font-mono font-bold uppercase mr-0.5 ${txtSub}`}>HABIT</span>
        {habitsList.map((hb) => {
          const checked = Boolean(dayChecks[hb]);
          return (
            <button
              key={hb}
              type="button"
              onClick={() => toggleHabit(hb)}
              className={`h-6 px-2 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                checked
                  ? 'bg-[#4A6B53] border-[#4A6B53] text-white'
                  : `${hairline} ${subtleBg} ${txtSub}`
              }`}
            >
              <span className={`w-3 h-3 rounded-xs border flex items-center justify-center ${checked ? 'border-white/70 bg-white/20' : 'border-current opacity-50'}`}>
                {checked && <Check className="w-2.5 h-2.5" />}
              </span>
              <span>{hb}</span>
            </button>
          );
        })}
        {addingHabit ? (
          <div className="inline-flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={newHabitText}
              onChange={(e) => setNewHabitText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddHabit(); }}
              placeholder="습관명"
              className={`h-6 w-20 px-1.5 rounded border ${hairline} bg-transparent text-[11px] outline-none select-text`}
            />
            <button type="button" onClick={handleAddHabit} className="h-6 px-1.5 rounded bg-[#4A6B53] text-white text-[10px] font-bold cursor-pointer">추가</button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddingHabit(true)}
            className={`h-6 px-1.5 rounded-md border border-dashed ${hairline} ${txtSub} text-[10.5px] font-bold inline-flex items-center cursor-pointer`}
          >
            <Plus className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 2. 데일리 형광펜 타임테이블 (06~24시 30분 단위 드래그 칠하기)
// ============================================================================
export function DailyTimeTableWidget({
  currentDate,
  onTotalMinutesChange,
  isDark = false,
  hairline,
  subtleBg,
  txtSub
}) {
  const [slots, setSlots] = useState(() => loadJson(TIMETABLE_KEY(currentDate), {}));
  const [activeColor, setActiveColor] = useState(HIGHLIGHTER_PALETTE[0].color);
  const [eraserOn, setEraserOn] = useState(false);
  const draggingRef = useRef(false);

  useEffect(() => {
    const loaded = loadJson(TIMETABLE_KEY(currentDate), {});
    setSlots(loaded);
    onTotalMinutesChange?.(getTimetableTotalMinutes(loaded));
  }, [currentDate, onTotalMinutesChange]);

  const paintSlot = useCallback((slotKey) => {
    setSlots((prev) => {
      const nextVal = eraserOn ? '' : activeColor;
      if ((prev[slotKey] || '') === nextVal) return prev;
      const next = { ...prev };
      if (nextVal) next[slotKey] = nextVal;
      else delete next[slotKey];
      saveJson(TIMETABLE_KEY(currentDate), next);
      onTotalMinutesChange?.(getTimetableTotalMinutes(next));
      return next;
    });
  }, [eraserOn, activeColor, currentDate, onTotalMinutesChange]);

  const totalMins = getTimetableTotalMinutes(slots);
  const hm = formatMinutesToHM(totalMins);

  return (
    <div
      className={`pt-2 border-t ${hairline} space-y-2 select-none`}
      onPointerUp={() => { draggingRef.current = false; }}
      onPointerLeave={() => { draggingRef.current = false; }}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#3B526B] dark:text-[#93C5FD] inline-flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" /> TIMETABLE · 형광펜 타임라인 ({hm.text})
        </span>
        <div className="flex items-center gap-1">
          {HIGHLIGHTER_PALETTE.map((hp) => (
            <button
              key={hp.id}
              type="button"
              title={`형광펜: ${hp.label}`}
              onClick={() => { setActiveColor(hp.color); setEraserOn(false); }}
              style={{ backgroundColor: hp.color }}
              className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                !eraserOn && activeColor === hp.color ? 'scale-125 ring-2 ring-[#2C2A27] dark:ring-white ring-offset-1' : 'opacity-80 hover:opacity-100'
              }`}
            />
          ))}
          <button
            type="button"
            onClick={() => setEraserOn((v) => !v)}
            title="형광펜 지우개"
            className={`ml-1 h-5 px-1.5 rounded text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${
              eraserOn ? 'bg-[#B8523A] text-white' : `${subtleBg} ${txtSub}`
            }`}
          >
            <Eraser className="w-3 h-3" /> 지움
          </button>
        </div>
      </div>

      {/* 06시~24시 2컬럼(오전 06~14 / 오후 15~24) 컴팩트 형광펜 그리드 */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
        {HOURS_LIST.map((hr) => {
          const k0 = `${hr}_0`;
          const k1 = `${hr}_1`;
          return (
            <div key={hr} className="flex items-center gap-1.5 h-5">
              <span className={`w-5 text-right font-mono text-[10px] font-bold shrink-0 ${txtSub}`}>
                {String(hr).padStart(2, '0')}
              </span>
              <div className={`flex-1 h-4 rounded border ${hairline} overflow-hidden grid grid-cols-2 divide-x ${isDark ? 'divide-white/10' : 'divide-black/10'}`}>
                {[k0, k1].map((sk) => (
                  <div
                    key={sk}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      draggingRef.current = true;
                      paintSlot(sk);
                    }}
                    onPointerEnter={() => {
                      if (draggingRef.current) paintSlot(sk);
                    }}
                    style={{ backgroundColor: slots[sk] || 'transparent' }}
                    className="h-full cursor-crosshair transition-colors hover:opacity-80"
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 3. 주간(WEEKLY) 7일 나란히 펼침 스프레드 (Spiralday 스타일)
// ============================================================================
export function WeeklyPlannerSpread({
  currentDate,
  onSelectDay,
  isDark = false,
  hairline,
  subtleBg,
  txtMain,
  txtSub
}) {
  const monday = useMemo(() => getMondayOfWeek(currentDate), [currentDate]);
  const weekKey = formatYmd(monday);

  const [weekMeta, setWeekMeta] = useState(() => loadJson(WEEKLY_META_KEY(weekKey), { goal: '', rating: 4 }));
  useEffect(() => {
    setWeekMeta(loadJson(WEEKLY_META_KEY(weekKey), { goal: '', rating: 4 }));
  }, [weekKey]);

  const updateWeekMeta = (patch) => {
    setWeekMeta((prev) => {
      const next = { ...prev, ...patch };
      saveJson(WEEKLY_META_KEY(weekKey), next);
      return next;
    });
  };

  const weekDays = useMemo(() => {
    const dowEn = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const ymd = formatYmd(dt);
      const pg = loadJson(`thanks_book_page_${ymd}`, null);
      const tt = loadJson(TIMETABLE_KEY(ymd), {});
      const tasks = Array.isArray(pg?.top3) ? pg.top3.filter((x) => (x?.text || '').trim()) : [];
      const thanks = Array.isArray(pg?.thanksItems) ? pg.thanksItems.filter((x) => (x?.text || '').trim()) : [];
      const totalMins = getTimetableTotalMinutes(tt);
      return {
        ymd,
        mmdd: `${dt.getMonth() + 1}/${dt.getDate()}`,
        dow: dowEn[i],
        isSun: i === 6,
        isSat: i === 5,
        tasks,
        thanks,
        tt,
        totalMins
      };
    });
  }, [monday]);

  const statusSymbol = (t) => {
    const st = t.status || (t.done ? 'done' : 'todo');
    if (st === 'done') return '○';
    if (st === 'progress') return '△';
    if (st === 'moved') return '→';
    if (st === 'cancel') return '✕';
    return '☐';
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden p-3 sm:p-4 gap-3">
      {/* 상단: MY GOAL + REVIEW OF THE WEEK 별점 */}
      <div className={`pb-2.5 border-b ${hairline} flex flex-wrap items-center justify-between gap-2.5 shrink-0`}>
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <span className="px-2 py-0.5 rounded-md bg-[#4A6B53]/15 text-[#4A6B53] dark:text-[#8FBE94] text-[10.5px] font-mono font-bold shrink-0 inline-flex items-center gap-1">
            <CalendarDays className="w-3 h-3" /> MY GOAL
          </span>
          <input
            type="text"
            value={weekMeta.goal || ''}
            onChange={(e) => updateWeekMeta({ goal: e.target.value })}
            placeholder="이번 주 핵심 목표와 감사 제목을 적어보세요..."
            className={`flex-1 min-w-0 bg-transparent text-[13px] font-bold outline-none select-text ${txtMain}`}
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`text-[10px] font-mono font-bold uppercase ${txtSub}`}>REVIEW</span>
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updateWeekMeta({ rating: n })}
                className="cursor-pointer p-0.5"
              >
                <Star className={`w-4 h-4 ${n <= (weekMeta.rating || 0) ? 'text-[#D97706] fill-[#D97706]' : 'text-stone-400/40'}`} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 7일 나란히 펼침 컬럼 (모바일 가로 스크롤 / 데스크톱 7열 풀 그리드) */}
      <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto hide-scrollbar">
        <div className="grid grid-cols-7 gap-2 min-w-[780px] h-full">
          {weekDays.map((day) => {
            const isCurr = day.ymd === currentDate;
            const hm = formatMinutesToHM(day.totalMins);
            return (
              <div
                key={day.ymd}
                onClick={() => onSelectDay?.(day.ymd)}
                className={`rounded-xl border p-2 flex flex-col justify-between gap-2 cursor-pointer transition-all hover:border-[#B8523A] ${
                  isCurr ? 'border-[#B8523A] ring-1 ring-[#B8523A]/35' : hairline
                } ${isDark ? 'bg-[#17181C]/70' : 'bg-white/75'}`}
              >
                <div className="space-y-1.5">
                  <div className={`pb-1 border-b ${hairline} flex items-baseline justify-between`}>
                    <span className={`font-mono text-[13px] font-black ${day.isSun ? 'text-[#B8523A]' : day.isSat ? 'text-[#3B526B]' : txtMain}`}>
                      {day.mmdd}
                    </span>
                    <span className={`font-mono text-[9.5px] font-bold ${txtSub}`}>{day.dow}</span>
                  </div>

                  {/* 할 일 & 감사 요약 */}
                  <div className="space-y-1 min-h-[74px]">
                    {day.tasks.slice(0, 4).map((t, ti) => (
                      <div key={ti} className="flex items-center justify-between gap-1 text-[10.5px]">
                        <span className="truncate font-medium">{t.text}</span>
                        <span className="font-mono font-bold text-[#B8523A] shrink-0">{statusSymbol(t)}</span>
                      </div>
                    ))}
                    {day.tasks.length === 0 && day.thanks.slice(0, 2).map((th, ti) => (
                      <div key={ti} className={`text-[10.5px] truncate ${txtSub}`}>• {th.text}</div>
                    ))}
                    {day.tasks.length === 0 && day.thanks.length === 0 && (
                      <span className={`text-[10px] opacity-40 block pt-2 ${txtSub}`}>터치해 기록</span>
                    )}
                  </div>
                </div>

                {/* 미니 타임블록 미리보기 (06~24시) */}
                <div className="space-y-1">
                  <div className={`p-1 rounded-lg border ${hairline} space-y-0.5`}>
                    {HOURS_LIST.filter((_, idx) => idx % 2 === 0).map((hr) => (
                      <div key={hr} className="flex items-center gap-1 h-2">
                        <span className="w-3 font-mono text-[8px] opacity-45">{hr}</span>
                        <div className="flex-1 h-1.5 rounded-xs overflow-hidden grid grid-cols-2 bg-black/[0.04] dark:bg-white/[0.05]">
                          <div style={{ backgroundColor: day.tt[`${hr}_0`] || 'transparent' }} />
                          <div style={{ backgroundColor: day.tt[`${hr}_1`] || 'transparent' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className={`pt-1 border-t ${hairline} text-center font-mono text-[11px] font-black text-[#3B526B] dark:text-[#93C5FD]`}>
                    {hm.text}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
