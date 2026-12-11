// src/components/jubo/SundayDatePicker.js
// PC·모바일 완벽 대응 주일(일요일) 전용 스마트 날짜 선택기 + 인라인 캘린더
import React, { useState, useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Edit3 } from 'lucide-react';

function parseJuboDate(dateStr) {
  const m = String(dateStr || '').match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    const dt = new Date(y, mo, d);
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  return getNearestSunday(new Date());
}

function formatJuboDate(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}.`;
}

function getNearestSunday(base = new Date()) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const day = d.getDay();
  // 오늘이 주일이면 오늘, 아니면 다가오는 가장 가까운 주일
  const diff = day === 0 ? 0 : 7 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export default function SundayDatePicker({ dateStr, month, onChangeDate, onChangeMonth }) {
  const selectedDate = useMemo(() => parseJuboDate(dateStr), [dateStr]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());

  const applyDate = (dt) => {
    onChangeDate(formatJuboDate(dt), String(dt.getMonth() + 1));
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const shiftWeek = (deltaWeeks) => {
    const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + deltaWeeks * 7);
    applyDate(next);
  };

  const jumpThisSunday = () => {
    applyDate(getNearestSunday(new Date()));
    setCalendarOpen(false);
  };

  const stepMonth = (delta) => {
    const cur = Number(month) || selectedDate.getMonth() + 1;
    let nxt = cur + delta;
    if (nxt < 1) nxt = 12;
    if (nxt > 12) nxt = 1;
    onChangeMonth(String(nxt));
  };

  const moveCalendarMonth = (delta) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(viewYear, viewMonth, d));
    return cells;
  }, [viewYear, viewMonth]);

  const today = new Date();
  const isSameDay = (a, b) =>
    a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const weekdayLabel = WEEKDAYS[selectedDate.getDay()] || '일';

  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-black text-slate-600">표지 날짜 · 기준 월</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={jumpThisSunday}
            className="px-2 py-0.5 rounded-md bg-[#F0F7EA] hover:bg-[#E1EFD5] border border-[#C2D7AE] text-[#2D5016] text-[10.5px] font-bold cursor-pointer"
          >
            이번 주일
          </button>
          <button
            type="button"
            onClick={() => setManualOpen((v) => !v)}
            className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold flex items-center gap-0.5 cursor-pointer ${
              manualOpen ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Edit3 className="w-2.5 h-2.5" />
            직접 입력
          </button>
        </div>
      </div>

      {/* 메인 컨트롤: PC·모바일 동일하게 깨짐 없는 2단 그리드 */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        {/* 주일 스테퍼 + 캘린더 토글 */}
        <div className="sm:col-span-8 flex items-center bg-white border border-slate-200 rounded-xl p-1 gap-1 shadow-2xs">
          <button
            type="button"
            onClick={() => shiftWeek(-1)}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 active:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
            title="지난 주 (-7일)"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setViewYear(selectedDate.getFullYear());
              setViewMonth(selectedDate.getMonth());
              setCalendarOpen((v) => !v);
            }}
            className={`flex-1 min-w-0 h-8 px-2 rounded-lg flex items-center justify-center gap-1.5 text-[12.5px] font-black transition-colors cursor-pointer ${
              calendarOpen ? 'bg-[#3F6B22] text-white' : 'hover:bg-emerald-50 text-slate-800'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{dateStr || formatJuboDate(selectedDate)}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full shrink-0 font-bold ${
                calendarOpen
                  ? 'bg-white/20 text-white'
                  : selectedDate.getDay() === 0
                  ? 'bg-[#EAF4E1] text-[#3F6B22]'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {selectedDate.getDay() === 0 ? '주일' : `${weekdayLabel}요일`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => shiftWeek(1)}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 active:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
            title="다음 주 (+7일)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 기준 월 스텝퍼 */}
        <div className="sm:col-span-4 flex items-center justify-between bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
            title="이전 달"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-[12.5px] font-black text-slate-800 select-none">{month || selectedDate.getMonth() + 1}월</span>
          <button
            type="button"
            onClick={() => stepMonth(1)}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
            title="다음 달"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 직접 텍스트 입력 모드 (성탄절 등 특수 표기용) */}
      {manualOpen && (
        <div className="flex items-center gap-1.5 pt-0.5">
          <input
            type="text"
            value={dateStr}
            onChange={(e) => onChangeDate(e.target.value, null)}
            placeholder="예: 2026.12.25."
            className="flex-1 px-2.5 py-1.5 rounded-lg text-[12px] bg-white border border-slate-200 focus:border-emerald-600 outline-none font-bold text-slate-800"
          />
          <input
            type="text"
            value={month}
            onChange={(e) => onChangeMonth(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
            placeholder="월"
            className="w-14 px-2 py-1.5 rounded-lg text-[12px] text-center bg-white border border-slate-200 focus:border-emerald-600 outline-none font-bold text-slate-800"
          />
        </div>
      )}

      {/* 인라인 주일 하이라이트 캘린더 (모바일 뷰포트 밖으로 절대 짤리지 않음) */}
      {calendarOpen && (
        <div className="p-2.5 rounded-xl bg-white border border-[#C2D7AE] shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => moveCalendarMonth(-1)}
              className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[12.5px] font-black text-slate-800">
              {viewYear}년 {viewMonth + 1}월
            </span>
            <button
              type="button"
              onClick={() => moveCalendarMonth(1)}
              className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-black">
            {WEEKDAYS.map((w, i) => (
              <div key={w} className={`py-1 ${i === 0 ? 'text-[#3F6B22]' : i === 6 ? 'text-blue-600' : 'text-slate-400'}`}>
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((dt, idx) => {
              if (!dt) return <div key={`empty_${idx}`} className="h-8" />;
              const isSun = dt.getDay() === 0;
              const isSel = isSameDay(dt, selectedDate);
              const isToday = isSameDay(dt, today);
              return (
                <button
                  key={dt.toISOString()}
                  type="button"
                  onClick={() => {
                    applyDate(dt);
                    setCalendarOpen(false);
                  }}
                  className={`h-8 rounded-lg text-[11.5px] font-bold flex items-center justify-center cursor-pointer transition-colors ${
                    isSel
                      ? 'bg-[#3F6B22] text-white font-black shadow-2xs'
                      : isSun
                      ? 'bg-[#F0F7EA] text-[#2D5016] font-black hover:bg-[#DFECCF]'
                      : 'text-slate-700 hover:bg-slate-100'
                  } ${isToday && !isSel ? 'ring-1 ring-[#3F6B22]' : ''}`}
                >
                  {dt.getDate()}
                </button>
              );
            })}
          </div>
          <div className="text-[10px] text-slate-400 text-center">연두색 칸이 주일(일요일)입니다. 날짜 선택 시 기준 월이 자동 변경됩니다.</div>
        </div>
      )}
    </div>
  );
}