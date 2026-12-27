// src/components/GratitudeWeeklyView.js
// 감사다이어리 주간(Weekly) 고도화 · 모바일/태블릿/PC 디바이스 최적화 · ThanksDiaryBook 완전 연동 모듈
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Flame,
  Heart,
  PenTool,
  Plus,
  Send,
  Sparkles,
  Star,
  Sun,
  Cloud,
  CloudRain,
  Snowflake,
  Trash2
} from 'lucide-react';

const WEEKLY_META_KEY = 'thanks_book_weekly_meta_v2';
const WEEKLY_TIME_PREFIX = 'thanks_book_weekly_time_v2_';

const DAY_NAMES_EN = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const DAY_NAMES_KO = ['월', '화', '수', '목', '금', '토', '일'];

const TIME_BRUSHES = [
  { id: 'faith', label: '기도·QT', color: '#4A6B53' },
  { id: 'work', label: '일상·사역', color: '#B8523A' },
  { id: 'study', label: '말씀·독서', color: '#3B526B' },
  { id: 'rest', label: '운동·휴식', color: '#C07A3E' }
];

const HOURS_LIST = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

const WEATHER_ICON_MAP = {
  sunny: { icon: Sun, color: '#C07A3E' },
  cloudy: { icon: Cloud, color: '#78756E' },
  rain: { icon: CloudRain, color: '#4A6B82' },
  snow: { icon: Snowflake, color: '#6488A3' }
};

function parseYmdLocal(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function fmtYmd(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function getMondayYmd(ymd) {
  const dt = parseYmdLocal(ymd);
  const dow = dt.getDay(); // 0=Sun..6=Sat
  const diff = dow === 0 ? -6 : 1 - dow;
  dt.setDate(dt.getDate() + diff);
  return fmtYmd(dt);
}

function addDaysYmd(ymd, delta) {
  const dt = parseYmdLocal(ymd);
  dt.setDate(dt.getDate() + delta);
  return fmtYmd(dt);
}

function formatHm(totalMinutes) {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}H ${String(m).padStart(2, '0')}M`;
}

function readDayTimeBlocks(ymd) {
  try {
    const raw = JSON.parse(localStorage.getItem(`${WEEKLY_TIME_PREFIX}${ymd}`) || 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch (_) {}
  return {};
}

export default function GratitudeWeeklyView({
  currentDate,
  todayYmd,
  onSelectDay,
  onOpenDayPopup,
  onShiftWeek,
  onQuickAddThanks,
  onDeleteThanksOnDate,
  onSendWeekThanksToCell,
  personalPrayers = [],
  loadEventsForDate,
  mediaCache = {},
  refreshTick = 0,
  largeFont = false,
  isDark = false,
  hairline = 'border-[#DFD8CA]',
  subtleBg = 'bg-[#EFECE3]',
  txtMain = 'text-[#2C2A27]',
  txtSub = 'text-[#7A746C]'
}) {
  const mondayYmd = useMemo(() => getMondayYmd(currentDate), [currentDate]);
  const [focusedYmd, setFocusedYmd] = useState(currentDate);
  const [mobileLayout, setMobileLayout] = useState('all'); // 'all' (7일 전체 세로) | 'focus' (선택 1일 집중)
  const [activeBrush, setActiveBrush] = useState('faith');
  const [expandedTimeYmd, setExpandedTimeYmd] = useState('');
  const [quickInputs, setQuickInputs] = useState({});
  const [localTick, setLocalTick] = useState(0);

  // 주간 목표 · 별점 · 주간 회고 영구 저장소
  const [weeklyMeta, setWeeklyMeta] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WEEKLY_META_KEY) || 'null');
      if (saved && typeof saved === 'object') return saved;
    } catch (_) {}
    return { goals: {}, reviews: {}, reflections: {} };
  });

  useEffect(() => {
    setFocusedYmd(currentDate);
  }, [currentDate]);

  const updateWeeklyMeta = useCallback((updater) => {
    setWeeklyMeta((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try { localStorage.setItem(WEEKLY_META_KEY, JSON.stringify(next)); } catch (_) {}
      return next;
    });
  }, []);

  // 월~일 7일 전체 실제 데이터 통합 로드 (ThanksDiaryBook의 thanks_book_page / events / prayers / mediaCache 100% 실시간 동기화!)
  const weekDays = useMemo(() => {
    void refreshTick;
    void localTick;
    const prayerCountMap = {};
    (personalPrayers || []).forEach((pr) => {
      if (pr?.date) prayerCountMap[pr.date] = (prayerCountMap[pr.date] || 0) + 1;
    });

    return Array.from({ length: 7 }).map((_, i) => {
      const ymd = addDaysYmd(mondayYmd, i);
      const dt = parseYmdLocal(ymd);
      const md = `${String(dt.getMonth() + 1).padStart(2, '0')}/${String(dt.getDate()).padStart(2, '0')}`;

      let pg = null;
      try {
        pg = JSON.parse(localStorage.getItem(`thanks_book_page_${ymd}`) || 'null');
      } catch (_) {}

      const thanksItems = Array.isArray(pg?.thanksItems)
        ? pg.thanksItems
            .map((it, idx) =>
              typeof it === 'string'
                ? { id: `t_${idx}`, text: it.trim() }
                : { id: it?.id || `t_${idx}`, text: String(it?.text || '').trim() }
            )
            .filter((x) => x.text)
        : [];

      const topList = Array.isArray(pg?.top3) ? pg.top3.filter((x) => (x?.text || '').trim()) : [];
      const topDone = topList.filter((x) => x.done).length;
      const mcheyneCount = Array.isArray(pg?.mcheyneDone) ? pg.mcheyneDone.filter(Boolean).length : 0;
      const events = typeof loadEventsForDate === 'function' ? loadEventsForDate(ymd) : [];
      const timeBlocks = readDayTimeBlocks(ymd);
      const timeMinutes = Object.keys(timeBlocks).length * 60;
      const thumb = mediaCache[`sketch_${ymd}`] || mediaCache[`photo_${ymd}`] || '';

      return {
        idx: i,
        ymd,
        md,
        dayNum: dt.getDate(),
        en: DAY_NAMES_EN[i],
        ko: DAY_NAMES_KO[i],
        isToday: ymd === todayYmd,
        isWeekend: i >= 5,
        mood: pg?.mood || '',
        weather: pg?.weather || 'sunny',
        graceQuote: (pg?.graceQuote || '').trim(),
        thanksItems,
        topCount: topList.length,
        topDone,
        mcheyneCount,
        events,
        prayerCount: prayerCountMap[ymd] || 0,
        timeBlocks,
        timeMinutes,
        thumb,
        isSketch: Boolean(mediaCache[`sketch_${ymd}`])
      };
    });
  }, [mondayYmd, todayYmd, personalPrayers, loadEventsForDate, mediaCache, refreshTick, localTick]);

  // 주간 종합 통계
  const stats = useMemo(() => {
    let recordedDays = 0;
    let totalThanks = 0;
    let totalPrayers = 0;
    let totalMinutes = 0;
    const allThanksLines = [];

    weekDays.forEach((wd) => {
      if (wd.thanksItems.length > 0) recordedDays++;
      totalThanks += wd.thanksItems.length;
      totalPrayers += wd.prayerCount;
      totalMinutes += wd.timeMinutes;
      wd.thanksItems.forEach((it) => {
        allThanksLines.push(`[${wd.md} ${wd.ko}] ${it.text}`);
      });
    });

    return {
      recordedDays,
      ratePct: Math.round((recordedDays / 7) * 100),
      totalThanks,
      totalPrayers,
      totalMinutes,
      allThanksLines
    };
  }, [weekDays]);

  const toggleHourBlock = (ymd, hour) => {
    const cur = readDayTimeBlocks(ymd);
    const next = { ...cur };
    if (next[hour] === activeBrush) delete next[hour];
    else next[hour] = activeBrush;
    try {
      localStorage.setItem(`${WEEKLY_TIME_PREFIX}${ymd}`, JSON.stringify(next));
    } catch (_) {}
    setLocalTick((t) => t + 1);
  };

  const handleQuickSubmit = (ymd) => {
    const txt = (quickInputs[ymd] || '').trim();
    if (!txt) return;
    onQuickAddThanks?.(ymd, txt);
    setQuickInputs((p) => ({ ...p, [ymd]: '' }));
    setLocalTick((t) => t + 1);
  };

  const goalVal = weeklyMeta.goals?.[mondayYmd] || '';
  const reviewStars = Number(weeklyMeta.reviews?.[mondayYmd]) || 4;
  const reflectionVal = weeklyMeta.reflections?.[mondayYmd] || '';

  const cardSurface = isDark ? 'bg-[#1B1D24]/92' : 'bg-white/88';
  const bodySize = largeFont ? 'text-[14.5px]' : 'text-[12.5px]';

  const visibleDays = useMemo(() => {
    if (mobileLayout === 'focus') {
      const hit = weekDays.find((d) => d.ymd === focusedYmd);
      return hit ? [hit] : [weekDays[0]];
    }
    return weekDays;
  }, [weekDays, mobileLayout, focusedYmd]);

  return (
    <div className={`flex-1 min-h-0 flex flex-col overflow-y-auto overscroll-contain hide-scrollbar p-2.5 sm:p-4 lg:p-5 space-y-3 sm:space-y-4 pb-[calc(2.8rem+env(safe-area-inset-bottom))] ${txtMain}`}>
      {/* 1. 주간 에디토리얼 대시보드 카드 (목표 · 별점 · 달성률 · 7일 빠른 점프 · 컬러 타임붓) */}
      <div className={`rounded-2xl border ${hairline} ${cardSurface} p-3 sm:p-4 shadow-xs space-y-3`}>
        {/* 1행: 주간 날짜 이동 + 핵심 3대 배지 + 목장 나눔 전송 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => onShiftWeek?.(-1)} className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border ${hairline} ${subtleBg} flex items-center justify-center cursor-pointer`} title="이전 주">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-2 py-0.5 font-mono text-[12px] sm:text-[13.5px] font-black tracking-tight">
              {weekDays[0].md} <span className={txtSub}>~</span> {weekDays[6].md}
            </div>
            <button type="button" onClick={() => onShiftWeek?.(1)} className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border ${hairline} ${subtleBg} flex items-center justify-center cursor-pointer`} title="다음 주">
              <ChevronRight className="w-4 h-4" />
            </button>
            {todayYmd && (
              <button
                type="button"
                onClick={() => {
                  setFocusedYmd(todayYmd);
                  onShiftWeek?.(0, todayYmd);
                }}
                className={`h-7 px-2 rounded-lg border ${hairline} ${subtleBg} text-[10.5px] font-bold cursor-pointer`}
              >
                이번 주
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2.5 py-1 rounded-full bg-[#B8523A] text-white text-[10.5px] font-black inline-flex items-center gap-1">
              <Flame className="w-3 h-3" /> {stats.recordedDays}/7일 ({stats.ratePct}%)
            </span>
            <span className={`px-2 py-1 rounded-full border ${hairline} ${subtleBg} font-mono text-[10.5px] font-extrabold inline-flex items-center gap-1`}>
              <Heart className="w-3 h-3 text-[#B8523A]" /> 감사 {stats.totalThanks}
            </span>
            <span className={`px-2 py-1 rounded-full border ${hairline} ${subtleBg} font-mono text-[10.5px] font-extrabold inline-flex items-center gap-1`}>
              <Clock className="w-3 h-3 text-[#4A6B53]" /> {formatHm(stats.totalMinutes)}
            </span>
            {typeof onSendWeekThanksToCell === 'function' && stats.allThanksLines.length > 0 && (
              <button
                type="button"
                onClick={() => onSendWeekThanksToCell(stats.allThanksLines)}
                className="h-7 px-2.5 rounded-full bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA] text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer hover:bg-[#2563EB]/20"
                title="이번 주 감사 전체를 목장 나눔으로 전송"
              >
                <Send className="w-3 h-3" /> 주간 목장전송
              </button>
            )}
          </div>
        </div>

        {/* 2행: MY GOAL + REVIEW 별점 (모바일 세로 / 태블릿+PC 12칸 가로) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
          <div className={`md:col-span-8 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border ${hairline} ${subtleBg}`}>
            <span className="px-2 py-0.5 rounded-md bg-[#4A6B53] text-white font-mono text-[10px] font-black shrink-0 inline-flex items-center gap-1">
              <Calendar className="w-3 h-3" /> MY GOAL
            </span>
            <input
              type="text"
              value={goalVal}
              onChange={(e) => updateWeeklyMeta((p) => ({ ...p, goals: { ...(p.goals || {}), [mondayYmd]: e.target.value } }))}
              placeholder="이번 주 핵심 목표와 감사 제목을 적어보세요..."
              className={`flex-1 min-w-0 bg-transparent ${bodySize} font-bold outline-none select-text`}
            />
          </div>

          <div className={`md:col-span-4 flex items-center justify-between px-3 py-1.5 rounded-xl border ${hairline} ${subtleBg}`}>
            <span className={`text-[10.5px] font-mono font-black ${txtSub}`}>REVIEW</span>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateWeeklyMeta((p) => ({ ...p, reviews: { ...(p.reviews || {}), [mondayYmd]: n } }))}
                  className="p-0.5 cursor-pointer active:scale-90"
                  title={`이번 주 감사 별점 ${n}점`}
                >
                  <Star className={`w-4 h-4 ${n <= reviewStars ? 'fill-[#D97706] text-[#D97706]' : 'text-stone-300 dark:text-slate-600'}`} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3행: 7일 월~일 퀵 스트립 (모바일에서 7일 전체 한눈에 확인 + 터치로 이동/집중) */}
        <div className="space-y-2">
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {weekDays.map((wd) => {
              const isFocus = wd.ymd === focusedYmd;
              return (
                <button
                  key={wd.ymd}
                  type="button"
                  onClick={() => {
                    setFocusedYmd(wd.ymd);
                    if (mobileLayout === 'all') {
                      document.getElementById(`tb_weekly_card_${wd.ymd}`)?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
                    }
                  }}
                  className={`py-1.5 px-1 rounded-xl border flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                    isFocus
                      ? 'border-[#B8523A] bg-[#B8523A]/12 ring-1 ring-[#B8523A]/40'
                      : `${hairline} ${subtleBg}`
                  }`}
                >
                  <span className={`text-[9.5px] font-bold ${wd.idx === 6 ? 'text-[#B8523A]' : wd.idx === 5 ? 'text-[#3B526B]' : txtSub}`}>{wd.ko}</span>
                  <span className={`font-mono text-[12px] font-black leading-none ${wd.isToday ? 'text-[#B8523A]' : ''}`}>{wd.dayNum}</span>
                  <div className="flex items-center gap-0.5 mt-0.5 min-h-[6px]">
                    {wd.thanksItems.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[#B8523A]" />}
                    {wd.prayerCount > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[#4A6B53]" />}
                    {wd.events.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[#3B526B]" />}
                    {wd.timeMinutes > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[#C07A3E]" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 4행: 타임트래커 컬러 붓 + 모바일 보기 방식 토글(7일 전체 vs 1일 집중) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-black/5 dark:border-white/5">
            <div className="flex items-center gap-1 flex-wrap">
              <span className={`text-[10px] font-bold mr-0.5 ${txtSub}`}>시간 붓:</span>
              {TIME_BRUSHES.map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setActiveBrush(tb.id)}
                  className={`h-6 px-2 rounded-full border text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-all ${
                    activeBrush === tb.id ? 'text-white border-transparent shadow-2xs' : `${hairline} ${subtleBg} ${txtSub}`
                  }`}
                  style={activeBrush === tb.id ? { backgroundColor: tb.color } : undefined}
                >
                  <span className="w-2 h-2 rounded-full border border-white/60" style={{ backgroundColor: tb.color }} />
                  {tb.label}
                </button>
              ))}
            </div>

            <div className={`flex sm:hidden items-center p-0.5 rounded-lg border ${hairline} ${subtleBg} text-[10px] font-bold`}>
              <button type="button" onClick={() => setMobileLayout('all')} className={`px-2 py-0.5 rounded-md cursor-pointer ${mobileLayout === 'all' ? 'bg-[#2C2A27] text-white dark:bg-[#F4F3EF] dark:text-[#15161A]' : txtSub}`}>7일 전체</button>
              <button type="button" onClick={() => setMobileLayout('focus')} className={`px-2 py-0.5 rounded-md cursor-pointer ${mobileLayout === 'focus' ? 'bg-[#2C2A27] text-white dark:bg-[#F4F3EF] dark:text-[#15161A]' : txtSub}`}>선택일 집중</button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. 7일 전체 반응형 스프레드 그리드 (모바일 1열 풀폭 · 태블릿 2열 · PC 4×2 매거진 스프레드!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3">
        {(mobileLayout === 'focus' && typeof window !== 'undefined' && window.innerWidth < 640 ? visibleDays : weekDays).map((wd) => {
          const isFocus = wd.ymd === focusedYmd;
          const timeExpanded = expandedTimeYmd === wd.ymd || mobileLayout === 'focus';
          const wMeta = WEATHER_ICON_MAP[wd.weather] || WEATHER_ICON_MAP.sunny;
          const WIcon = wMeta.icon;

          return (
            <article
              id={`tb_weekly_card_${wd.ymd}`}
              key={wd.ymd}
              onClick={() => setFocusedYmd(wd.ymd)}
              className={`rounded-2xl border p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 shadow-xs transition-all ${cardSurface} ${
                isFocus ? 'border-[#B8523A] ring-1 ring-[#B8523A]/35 shadow-sm' : hairline
              }`}
            >
              {/* 상단 날짜 · 날씨 · 기분 · 바로가기 액션 */}
              <div className="space-y-2">
                <div className={`flex items-center justify-between pb-1.5 border-b ${hairline}`}>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono text-[15px] font-black leading-none ${wd.isToday ? 'text-[#B8523A]' : ''}`}>{wd.md}</span>
                    <span className={`text-[10.5px] font-mono font-extrabold ${wd.idx === 6 ? 'text-[#B8523A]' : wd.idx === 5 ? 'text-[#3B526B]' : txtSub}`}>
                      {wd.en}·{wd.ko}
                    </span>
                    <WIcon className="w-3.5 h-3.5 shrink-0 opacity-75" style={{ color: wMeta.color }} />
                    {wd.isToday && <span className="px-1.5 py-0.5 rounded-full bg-[#B8523A] text-white text-[8.5px] font-black">TODAY</span>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {wd.mood && <span className="px-1.5 py-0.5 rounded-full bg-[#B8523A]/12 text-[#B8523A] text-[9.5px] font-bold">{wd.mood}</span>}
                    {typeof onOpenDayPopup === 'function' && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onOpenDayPopup(wd.ymd); }}
                        className={`p-1 rounded-md border ${hairline} ${subtleBg} cursor-pointer`}
                        title="한 칸 다꾸 열기"
                      >
                        <PenTool className="w-3 h-3 text-[#B8523A]" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onSelectDay?.(wd.ymd); }}
                      className={`px-1.5 py-0.5 rounded-md border ${hairline} ${subtleBg} text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer hover:border-[#B8523A]`}
                      title="데일리 페이지 펼치기"
                    >
                      <BookOpen className="w-3 h-3" /> 데일리
                    </button>
                  </div>
                </div>

                {/* 그림일기/사진 썸네일 + 일정·기도·맥체인 메타 칩 */}
                {(wd.thumb || wd.events.length > 0 || wd.prayerCount > 0 || wd.mcheyneCount > 0 || wd.topCount > 0) && (
                  <div className="flex items-center gap-2">
                    {wd.thumb && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onOpenDayPopup ? onOpenDayPopup(wd.ymd) : onSelectDay?.(wd.ymd); }}
                        className={`w-12 h-12 rounded-xl border ${hairline} overflow-hidden shrink-0 bg-white cursor-pointer`}
                      >
                        <img src={wd.thumb} alt="" className={`w-full h-full ${wd.isSketch ? 'object-contain p-0.5' : 'object-cover'}`} />
                      </button>
                    )}
                    <div className="flex-1 min-w-0 flex flex-wrap gap-1">
                      {wd.events.slice(0, 2).map((ev) => (
                        <span key={ev.id} className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold truncate max-w-full ${ev.type === 'special' ? 'bg-[#B8523A]/12 text-[#B8523A]' : 'bg-[#3B526B]/12 text-[#3B526B] dark:text-[#93B4D4]'}`}>
                          {ev.type === 'special' ? '★ ' : ''}{ev.text}
                        </span>
                      ))}
                      {wd.prayerCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#4A6B53]/12 text-[#4A6B53] dark:text-[#8FBE94] text-[9.5px] font-bold">기도 {wd.prayerCount}</span>
                      )}
                      {wd.topCount > 0 && (
                        <span className={`px-1.5 py-0.5 rounded border ${hairline} font-mono text-[9.5px] font-bold ${txtSub}`}>실천 {wd.topDone}/{wd.topCount}</span>
                      )}
                      {wd.mcheyneCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#4A6B53]/10 text-[#4A6B53] dark:text-[#8FBE94] font-mono text-[9.5px] font-bold">맥체인 {wd.mcheyneCount}/4</span>
                      )}
                    </div>
                  </div>
                )}

                {/* 감사 기록 리스트 */}
                <div className="space-y-1 min-h-[60px]">
                  {wd.thanksItems.length === 0 ? (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onSelectDay?.(wd.ymd); }}
                      className={`w-full py-2.5 text-left text-[11.5px] italic ${txtSub} opacity-75 hover:opacity-100 cursor-pointer`}
                    >
                      터치해 데일리 열기 또는 아래에 감사 한 줄 기록...
                    </button>
                  ) : (
                    wd.thanksItems.map((it) => (
                      <div key={it.id} className={`group px-2 py-1 rounded-lg ${subtleBg} flex items-start justify-between gap-1.5 ${bodySize} leading-snug`}>
                        <span className="flex items-start gap-1.5 min-w-0">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#B8523A] shrink-0" />
                          <span className="font-medium break-keep">{it.text}</span>
                        </span>
                        {typeof onDeleteThanksOnDate === 'function' && (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onDeleteThanksOnDate(wd.ymd, it.id); setLocalTick((t) => t + 1); }}
                            className="opacity-45 group-hover:opacity-100 text-[#B8523A] p-0.5 shrink-0 cursor-pointer"
                            title="삭제"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                  {wd.graceQuote && (
                    <p className={`text-[11px] italic pl-2 border-l-2 border-[#4A6B53] line-clamp-1 ${txtSub}`}>"{wd.graceQuote}"</p>
                  )}
                </div>

                {/* 인라인 빠른 감사 입력 */}
                <form
                  onSubmit={(e) => { e.preventDefault(); handleQuickSubmit(wd.ymd); }}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1"
                >
                  <input
                    type="text"
                    value={quickInputs[wd.ymd] || ''}
                    onChange={(e) => setQuickInputs((p) => ({ ...p, [wd.ymd]: e.target.value }))}
                    placeholder={`${wd.ko}요일 감사 한 줄 추가...`}
                    className={`flex-1 min-w-0 h-7 px-2 rounded-lg border ${hairline} ${subtleBg} text-[11.5px] outline-none select-text`}
                  />
                  <button
                    type="submit"
                    className="w-7 h-7 rounded-lg bg-[#2C2A27] dark:bg-[#F4F3EF] text-white dark:text-[#15161A] flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                    title="감사 추가"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>

              {/* 하단 인터랙티브 06~24시 컬러 타임블록 */}
              <div className={`pt-2 border-t ${hairline} space-y-1.5`} onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => setExpandedTimeYmd((prev) => (prev === wd.ymd ? '' : wd.ymd))}
                    className={`font-bold inline-flex items-center gap-1 cursor-pointer ${txtSub}`}
                  >
                    <Clock className="w-3 h-3" /> 06~24시 타임블록 {timeExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                  <span className={`font-black ${wd.timeMinutes > 0 ? 'text-[#4A6B53] dark:text-[#8FBE94]' : txtSub}`}>
                    {formatHm(wd.timeMinutes)}
                  </span>
                </div>

                {/* 18시간 터치 컬러 그리드 (9열 × 2행 — 모바일/태블릿/PC 모두 손가락 터치 최적화!) */}
                <div className={`grid grid-cols-9 gap-1 ${timeExpanded ? '' : ''}`}>
                  {HOURS_LIST.map((hr) => {
                    const brush = TIME_BRUSHES.find((b) => b.id === wd.timeBlocks[hr]);
                    return (
                      <button
                        key={hr}
                        type="button"
                        onClick={() => toggleHourBlock(wd.ymd, hr)}
                        title={`${hr}:00 ~ ${hr + 1}:00 (${brush ? brush.label : '터치해 색칠'})`}
                        style={brush ? { backgroundColor: brush.color } : undefined}
                        className={`${timeExpanded ? 'h-6' : 'h-4'} rounded-[5px] border text-[8.5px] font-mono font-bold flex items-center justify-center transition-all cursor-pointer ${
                          brush ? 'text-white border-transparent' : `${hairline} ${subtleBg} ${txtSub}`
                        }`}
                      >
                        {timeExpanded || hr % 3 === 0 ? hr : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}

        {/* 8번째 슬롯: 이번 주 은혜 회고 & 다음 주 기도 다짐 (태블릿 2×4 · PC 4×2 완벽 균형!) */}
        <div className={`rounded-2xl border ${hairline} ${cardSurface} p-3.5 sm:p-4 flex flex-col justify-between gap-3 shadow-xs`}>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-mono font-black uppercase text-[#B8523A] inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> WEEKLY REFLECTION
              </span>
              <span className="text-[10px] font-mono font-bold text-[#4A6B53] inline-flex items-center gap-0.5"><Check className="w-3 h-3" /> 자동저장</span>
            </div>
            <div className="text-[13.5px] font-black">이번 주 가장 감사했던 순간</div>
            <textarea
              rows={5}
              value={reflectionVal}
              onChange={(e) => updateWeeklyMeta((p) => ({ ...p, reflections: { ...(p.reflections || {}), [mondayYmd]: e.target.value } }))}
              placeholder="한 주간 베풀어주신 은혜와 다음 주 기도 다짐을 남겨보세요..."
              className={`w-full p-2.5 rounded-xl border ${hairline} ${subtleBg} ${bodySize} leading-relaxed outline-none resize-none select-text`}
            />
          </div>

          <div className={`p-2.5 rounded-xl border ${hairline} ${subtleBg} space-y-1.5 text-[11px]`}>
            <div className="flex justify-between font-bold">
              <span>이번 주 감사 습관 달성률</span>
              <span className="font-mono font-black text-[#4A6B53]">{stats.ratePct}%</span>
            </div>
            <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div className="h-full bg-[#4A6B53] rounded-full transition-all duration-300" style={{ width: `${stats.ratePct}%` }} />
            </div>
            <div className={`flex justify-between text-[10px] font-mono ${txtSub}`}>
              <span>기도 {stats.totalPrayers}건</span>
              <span>총 집중 {formatHm(stats.totalMinutes)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
