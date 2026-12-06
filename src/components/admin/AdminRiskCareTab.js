// src/components/admin/AdminRiskCareTab.js
import React, { useState, useMemo, useCallback } from 'react';

const SvgSearch = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);
const SvgPhone = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
  </svg>
);
const SvgFileText = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
  </svg>
);
const SvgDownload = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);
const SvgShieldCheck = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-8 h-8 text-emerald-600 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
  </svg>
);

export default function AdminRiskCareTab({
  visibleUsers = [],
  attendance = [],
  memberHealthStatus = {},
  handleCycleHealthStatus,
  setCareTargetUser,
  cells = [],
  cellMembers = []
}) {
  const [viewMode, setViewMode] = useState('triage'); // 'triage' | 'table'
  const [severityFilter, setSeverityFilter] = useState('ALL'); // 'ALL' | 'RED' | 'YELLOW'
  const [searchQuery, setSearchQuery] = useState('');

  // 1. 최근 8주 주일 날짜 배열 (KST 기준)
  const recentSundays = useMemo(() => {
    const sundays = [];
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const kst = new Date(utc + 9 * 3600000);
    const day = kst.getDay();
    const baseSunday = new Date(kst);
    baseSunday.setDate(kst.getDate() - day + (day === 0 ? 0 : 7));

    for (let i = 0; i < 8; i++) {
      const targetSun = new Date(baseSunday);
      targetSun.setDate(baseSunday.getDate() - i * 7);
      sundays.push(
        `${targetSun.getFullYear()}-${String(targetSun.getMonth() + 1).padStart(2, '0')}-${String(targetSun.getDate()).padStart(2, '0')}`
      );
    }
    return sundays;
  }, []);

  // 성도별 소속 목장명 O(1) 매핑 (props 또는 user 객체 폴백)
  const cellNameByUser = useMemo(() => {
    const cellMap = new Map();
    (cells || []).forEach(c => cellMap.set(String(c.id), c.name));
    const userMap = new Map();
    (cellMembers || []).forEach(m => {
      const cName = cellMap.get(String(m.cell_id));
      if (cName && m.user_name) userMap.set(m.user_name.trim(), cName);
    });
    return userMap;
  }, [cells, cellMembers]);

  // 2. O(A) 단일 패스 주일 출석 인덱싱 및 연속 결석 분석
  const userAbsenceAnalysis = useMemo(() => {
    const sundaySetByUser = new Map();
    const latestSundayByUser = new Map();

    (attendance || []).forEach(a => {
      if (a.status !== '출석') return;
      const t = (a.type || '').trim();
      if (t !== '주일' && t !== '주일예배') return;
      const uName = (a.user_name || '').trim();
      if (!uName || !a.date) return;

      if (!sundaySetByUser.has(uName)) sundaySetByUser.set(uName, new Set());
      sundaySetByUser.get(uName).add(a.date);

      const prev = latestSundayByUser.get(uName);
      if (!prev || a.date > prev) latestSundayByUser.set(uName, a.date);
    });

    const analysisMap = new Map();
    (visibleUsers || []).forEach(u => {
      const uName = (u.name || '').trim();
      const sunSet = sundaySetByUser.get(uName) || new Set();

      let consecutiveCount = 0;
      for (const sunDate of recentSundays) {
        if (sunSet.has(sunDate)) break;
        consecutiveCount++;
      }

      const lastAttendedDate = latestSundayByUser.get(uName) || '기록 없음';
      const manualTag = memberHealthStatus[u.name];
      let finalStatus = 'green';
      let reason = '주일 성수 안정권';

      if (manualTag) {
        finalStatus = manualTag;
        if (manualTag === 'red') {
          reason = `${consecutiveCount > 0 ? `${consecutiveCount}주 결석 · ` : ''}관리자 지정 긴급`;
        } else if (manualTag === 'yellow') {
          reason = `${consecutiveCount > 0 ? `${consecutiveCount}주 결석 · ` : ''}관리자 지정 주의`;
        }
      } else if (consecutiveCount >= 4) {
        finalStatus = 'red';
        reason = `${consecutiveCount}주 연속 결석 (긴급 심방)`;
      } else if (consecutiveCount === 3) {
        finalStatus = 'yellow';
        reason = '3주 연속 결석 (안부 확인)';
      } else if (consecutiveCount > 0) {
        finalStatus = 'green';
        reason = `${consecutiveCount}주 결석 (단기 관찰)`;
      }

      const cellLabel = cellNameByUser.get(uName) || u.shepherd_name || u.group || '';

      analysisMap.set(u.name, {
        consecutiveCount,
        lastAttendedDate,
        status: finalStatus,
        reason,
        cellLabel
      });
    });

    return analysisMap;
  }, [visibleUsers, attendance, recentSundays, memberHealthStatus, cellNameByUser]);

  // 3. 위험군 분류 및 연속 결석 내림차순 정렬
  const { redUsers, yellowUsers, healthyCount } = useMemo(() => {
    const red = [];
    const yellow = [];
    let healthy = 0;

    (visibleUsers || []).forEach(u => {
      const st = userAbsenceAnalysis.get(u.name)?.status || 'green';
      if (st === 'red') red.push(u);
      else if (st === 'yellow') yellow.push(u);
      else healthy++;
    });

    const sortByStreak = (a, b) =>
      (userAbsenceAnalysis.get(b.name)?.consecutiveCount || 0) -
      (userAbsenceAnalysis.get(a.name)?.consecutiveCount || 0);

    red.sort(sortByStreak);
    yellow.sort(sortByStreak);

    return { redUsers: red, yellowUsers: yellow, healthyCount: healthy };
  }, [visibleUsers, userAbsenceAnalysis]);

  const totalAtRisk = redUsers.length + yellowUsers.length;

  // 4. 검색 및 등급 필터
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...redUsers, ...yellowUsers].filter(u => {
      const info = userAbsenceAnalysis.get(u.name);
      const st = info?.status || 'green';
      if (severityFilter === 'RED' && st !== 'red') return false;
      if (severityFilter === 'YELLOW' && st !== 'yellow') return false;
      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.office || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q) ||
        (info?.cellLabel || '').toLowerCase().includes(q)
      );
    });
  }, [redUsers, yellowUsers, userAbsenceAnalysis, severityFilter, searchQuery]);

  const filteredRed = useMemo(
    () => filteredUsers.filter(u => userAbsenceAnalysis.get(u.name)?.status === 'red'),
    [filteredUsers, userAbsenceAnalysis]
  );
  const filteredYellow = useMemo(
    () => filteredUsers.filter(u => userAbsenceAnalysis.get(u.name)?.status === 'yellow'),
    [filteredUsers, userAbsenceAnalysis]
  );

  // 심방 대상자 CSV 추출
  const handleExportRiskCSV = useCallback(() => {
    if (filteredUsers.length === 0) return;
    const headers = ['등급', '성도명', '직분', '직책', '소속목장', '결석현황', '최근출석일', '연락처'];
    const rows = filteredUsers.map(u => {
      const info = userAbsenceAnalysis.get(u.name);
      const level = info?.status === 'red' ? '긴급심방' : '주의관찰';
      return [
        level,
        `"${(u.name || '').replace(/"/g, '""')}"`,
        u.office || '성도',
        u.role || '목원',
        `"${(info?.cellLabel || '미배정').replace(/"/g, '""')}"`,
        `"${(info?.reason || '').replace(/"/g, '""')}"`,
        info?.lastAttendedDate || '기록 없음',
        u.phone || ''
      ];
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `집중케어_심방대상자_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredUsers, userAbsenceAnalysis]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white rounded-2xl border border-zinc-200/90 shadow-2xs overflow-hidden font-sans select-none text-zinc-900">
      {/* [1] 상단 4-Grid KPI */}
      <div className="shrink-0 bg-zinc-50/80 border-b border-zinc-200/90 px-4 sm:px-5 py-3.5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div
          onClick={() => setSeverityFilter('ALL')}
          className="bg-white hover:border-zinc-400 rounded-xl border border-zinc-200/80 p-3 flex flex-col justify-between shadow-2xs cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">케어 대상</span>
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between mt-1.5 whitespace-nowrap">
            <div className="flex items-baseline gap-1">
              <span className="text-[22px] font-black font-mono text-zinc-900 leading-none tabular-nums">{totalAtRisk}</span>
              <span className="text-[11px] font-bold text-zinc-500">명</span>
            </div>
            <span className="text-[10.5px] font-mono text-zinc-400 tabular-nums">전체 {visibleUsers.length}명</span>
          </div>
        </div>

        <div
          onClick={() => setSeverityFilter(severityFilter === 'RED' ? 'ALL' : 'RED')}
          className="bg-white hover:border-rose-300 rounded-xl border border-zinc-200/80 p-3 flex flex-col justify-between shadow-2xs cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />긴급 (4주+)
            </span>
            <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-black bg-rose-50 text-rose-700 border border-rose-200">즉시 조치</span>
          </div>
          <div className="flex items-baseline gap-1 mt-1.5 whitespace-nowrap">
            <span className="text-[22px] font-black font-mono text-rose-600 leading-none tabular-nums">{redUsers.length}</span>
            <span className="text-[11px] font-bold text-zinc-500">명</span>
          </div>
        </div>

        <div
          onClick={() => setSeverityFilter(severityFilter === 'YELLOW' ? 'ALL' : 'YELLOW')}
          className="bg-white hover:border-amber-300 rounded-xl border border-zinc-200/80 p-3 flex flex-col justify-between shadow-2xs cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />주의 (3주)
            </span>
            <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-black bg-amber-50 text-amber-800 border border-amber-200">안부 확인</span>
          </div>
          <div className="flex items-baseline gap-1 mt-1.5 whitespace-nowrap">
            <span className="text-[22px] font-black font-mono text-amber-700 leading-none tabular-nums">{yellowUsers.length}</span>
            <span className="text-[11px] font-bold text-zinc-500">명</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200/80 p-3 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-600 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />정상 성수군
            </span>
            <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">안정권</span>
          </div>
          <div className="flex items-baseline gap-1 mt-1.5 whitespace-nowrap">
            <span className="text-[22px] font-black font-mono text-zinc-900 leading-none tabular-nums">{healthyCount}</span>
            <span className="text-[11px] font-bold text-zinc-500">명</span>
          </div>
        </div>
      </div>

      {/* [2] 툴바 & 필터 */}
      <div className="shrink-0 bg-white border-b border-zinc-200/90 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="flex bg-zinc-100 p-0.5 rounded-lg border border-zinc-200/80 text-[11px] font-bold">
            {[
              { id: 'ALL', label: `전체 (${totalAtRisk})` },
              { id: 'RED', label: `긴급 (${redUsers.length})` },
              { id: 'YELLOW', label: `주의 (${yellowUsers.length})` }
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSeverityFilter(t.id)}
                className={`px-3 py-1 rounded-md whitespace-nowrap cursor-pointer tabular-nums ${
                  severityFilter === t.id ? 'bg-white text-zinc-950 shadow-2xs font-black' : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative flex items-center w-40 sm:w-56">
            <span className="absolute left-2.5 text-zinc-400 pointer-events-none"><SvgSearch /></span>
            <input
              type="text"
              placeholder="성도명, 목장, 직분 검색..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-6 py-1.5 text-[11.5px] bg-zinc-50 border border-zinc-200 rounded-lg outline-none focus:bg-white focus:border-zinc-900 text-zinc-900 font-bold placeholder:text-zinc-400 placeholder:font-medium"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} className="absolute right-2 top-1.5 text-[10px] text-zinc-400 hover:text-zinc-800 cursor-pointer">
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          <div className="flex bg-zinc-100 p-0.5 rounded-lg border border-zinc-200/80 text-[10.5px] font-bold">
            <button
              type="button"
              onClick={() => setViewMode('triage')}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap cursor-pointer ${
                viewMode === 'triage' ? 'bg-white text-zinc-950 shadow-2xs font-black' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              케어 보드
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-zinc-950 shadow-2xs font-black' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              테이블 뷰
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportRiskCSV}
            disabled={filteredUsers.length === 0}
            className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white text-[11px] font-bold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <SvgDownload /> CSV
          </button>
        </div>
      </div>

      {/* [3] 메인 뷰포트 */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 min-h-0 hide-scrollbar bg-zinc-50/50 pb-16">
        {totalAtRisk === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-24 gap-3 bg-white rounded-2xl border border-zinc-200 shadow-2xs">
            <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200/80"><SvgShieldCheck /></div>
            <h4 className="text-[15px] font-black text-zinc-900 tracking-tight">전체 성도가 주일 예배에 정상 성수 중입니다</h4>
            <p className="text-[11.5px] font-medium text-zinc-500 max-w-sm leading-relaxed">
              연속 결석(3주: 주의, 4주 이상: 긴급)이 감지되면 자동으로 케어 큐에 등록됩니다.
            </p>
          </div>
        ) : viewMode === 'triage' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {/* 긴급 심방 큐 */}
            {severityFilter !== 'YELLOW' && (
              <div className="bg-white border border-zinc-200/90 rounded-2xl p-4 flex flex-col gap-3 shadow-2xs">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                    <span className="font-black text-[13px] text-zinc-900 tracking-tight">긴급 케어 큐 (4주+ 장기 결석)</span>
                  </div>
                  <span className="text-[10px] font-mono font-black text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md tabular-nums">
                    {filteredRed.length}명
                  </span>
                </div>

                <div className="space-y-2">
                  {filteredRed.length === 0 ? (
                    <div className="py-10 text-center text-zinc-400 text-[11.5px] font-medium bg-zinc-50/50 rounded-xl border border-dashed border-zinc-200">
                      해당 조건의 긴급 대상 성도가 없습니다.
                    </div>
                  ) : (
                    filteredRed.map(u => {
                      const info = userAbsenceAnalysis.get(u.name);
                      return (
                        <div key={u.name} className="p-3.5 rounded-xl bg-white border border-zinc-200/90 hover:border-zinc-400 flex flex-col gap-2.5 shadow-2xs">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={(e) => handleCycleHealthStatus && handleCycleHealthStatus(u.name, e)}
                                title="상태 수동 변경"
                                className="w-3.5 h-3.5 rounded-full bg-rose-500 shrink-0 ring-2 ring-rose-100 hover:scale-110 cursor-pointer"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-black text-[13.5px] text-zinc-900">{u.name}</span>
                                  <span className="text-[10px] font-bold text-zinc-600 bg-zinc-100 px-1.5 py-0.2 rounded border border-zinc-200">{u.office || '성도'}</span>
                                  {info?.cellLabel && (
                                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-100">{info.cellLabel}</span>
                                  )}
                                </div>
                                <span className="text-[11px] text-rose-700 font-bold mt-0.5 block font-mono truncate">• {info?.reason}</span>
                              </div>
                            </div>
                            {u.phone && (
                              <a href={`tel:${u.phone}`} className="p-2 rounded-lg bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border border-zinc-200 shrink-0" title="전화 걸기">
                                <SvgPhone />
                              </a>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-zinc-100 text-[10.5px] whitespace-nowrap">
                            <span className="text-zinc-400 font-mono tabular-nums">
                              최근 출석: <b className="text-zinc-700">{info?.lastAttendedDate}</b>
                            </span>
                            <button
                              type="button"
                              onClick={() => setCareTargetUser && setCareTargetUser(u)}
                              className="px-3 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-[11px] cursor-pointer flex items-center gap-1"
                            >
                              <SvgFileText /> 케어 기록
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* 주의 관찰 큐 */}
            {severityFilter !== 'RED' && (
              <div className="bg-white border border-zinc-200/90 rounded-2xl p-4 flex flex-col gap-3 shadow-2xs">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                    <span className="font-black text-[13px] text-zinc-900 tracking-tight">주의 관찰 큐 (3주 결석)</span>
                  </div>
                  <span className="text-[10px] font-mono font-black text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md tabular-nums">
                    {filteredYellow.length}명
                  </span>
                </div>

                <div className="space-y-2">
                  {filteredYellow.length === 0 ? (
                    <div className="py-10 text-center text-zinc-400 text-[11.5px] font-medium bg-zinc-50/50 rounded-xl border border-dashed border-zinc-200">
                      해당 조건의 주의 대상 성도가 없습니다.
                    </div>
                  ) : (
                    filteredYellow.map(u => {
                      const info = userAbsenceAnalysis.get(u.name);
                      return (
                        <div key={u.name} className="p-3.5 rounded-xl bg-white border border-zinc-200/90 hover:border-zinc-400 flex flex-col gap-2.5 shadow-2xs">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={(e) => handleCycleHealthStatus && handleCycleHealthStatus(u.name, e)}
                                title="상태 수동 변경"
                                className="w-3.5 h-3.5 rounded-full bg-amber-400 shrink-0 ring-2 ring-amber-100 hover:scale-110 cursor-pointer"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-black text-[13.5px] text-zinc-900">{u.name}</span>
                                  <span className="text-[10px] font-bold text-zinc-600 bg-zinc-100 px-1.5 py-0.2 rounded border border-zinc-200">{u.office || '성도'}</span>
                                  {info?.cellLabel && (
                                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-100">{info.cellLabel}</span>
                                  )}
                                </div>
                                <span className="text-[11px] text-amber-800 font-bold mt-0.5 block font-mono truncate">• {info?.reason}</span>
                              </div>
                            </div>
                            {u.phone && (
                              <a href={`tel:${u.phone}`} className="p-2 rounded-lg bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border border-zinc-200 shrink-0" title="전화 걸기">
                                <SvgPhone />
                              </a>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-zinc-100 text-[10.5px] whitespace-nowrap">
                            <span className="text-zinc-400 font-mono tabular-nums">
                              최근 출석: <b className="text-zinc-700">{info?.lastAttendedDate}</b>
                            </span>
                            <button
                              type="button"
                              onClick={() => setCareTargetUser && setCareTargetUser(u)}
                              className="px-3 py-1 rounded-lg bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-bold text-[11px] cursor-pointer flex items-center gap-1"
                            >
                              <SvgFileText /> 안부 기록
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-zinc-200/90 shadow-2xs overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px] min-w-[680px]">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/95 text-[10px] font-black text-zinc-400 uppercase tracking-wider sticky top-0 z-10 whitespace-nowrap">
                  <th className="py-2.5 px-4 w-14 text-center">상태</th>
                  <th className="py-2.5 px-3 w-28">성도명</th>
                  <th className="py-2.5 px-3 w-36">직분 / 소속</th>
                  <th className="py-2.5 px-3">연속 결석 현황</th>
                  <th className="py-2.5 px-3 w-28 font-mono">최근 출석</th>
                  <th className="py-2.5 px-4 w-28 text-right">케어 액션</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-medium">
                {filteredUsers.map(u => {
                  const info = userAbsenceAnalysis.get(u.name);
                  const isRed = info?.status === 'red';
                  return (
                    <tr key={u.name} className="hover:bg-zinc-50/70 whitespace-nowrap">
                      <td className="py-2.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => handleCycleHealthStatus && handleCycleHealthStatus(u.name, e)}
                          title="상태 수동 전환"
                          className={`w-3.5 h-3.5 rounded-full inline-block cursor-pointer ${isRed ? 'bg-rose-500 ring-2 ring-rose-100' : 'bg-amber-400 ring-2 ring-amber-100'}`}
                        />
                      </td>
                      <td className="py-2.5 px-3 font-black text-zinc-900">{u.name}</td>
                      <td className="py-2.5 px-3">
                        <span className="font-bold text-zinc-700 bg-zinc-100 px-1.5 py-0.2 rounded border border-zinc-200 text-[10.5px] mr-1.5">{u.office || '성도'}</span>
                        {info?.cellLabel && <span className="text-[10.5px] text-indigo-700 font-bold">{info.cellLabel}</span>}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`font-bold text-[11px] ${isRed ? 'text-rose-700' : 'text-amber-800'}`}>{info?.reason}</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-500 tabular-nums">{info?.lastAttendedDate}</td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setCareTargetUser && setCareTargetUser(u)}
                          className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-[10.5px] font-bold cursor-pointer"
                        >
                          일지 작성
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}