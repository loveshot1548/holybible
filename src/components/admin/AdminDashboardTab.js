// src/components/admin/AdminDashboardTab.js
import React, { useState, useMemo, useCallback } from 'react';

const SvgUsers = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
  </svg>
);
const SvgDownload = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);
const SvgCopy = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
  </svg>
);
const SvgCheck = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);
const IconClose = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.3} stroke="currentColor" className="w-4 h-4 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
const SvgSearch = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);
const SvgChevronLeft = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
  </svg>
);
const SvgChevronRight = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
  </svg>
);

export default function AdminDashboardTab({
  cells = [],
  cellMembers = [],
  attendance = [],
  currentWeek,
  users = [],
  realStats,
  exportAttendanceCSV,
  setSelectedWeekOffset,
  setSelectedUserProfile,
  setActiveReportCell,
  getReportForCell,
  handleToggleRoutineCheck
}) {
  const [activeChecklistCell, setActiveChecklistCell] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [reportFilter, setReportFilter] = useState('ALL'); // 'ALL' | 'SUBMITTED' | 'UNSUBMITTED'
  const [sortBy, setSortBy] = useState('DEFAULT'); // 'DEFAULT' | 'ATT_DESC' | 'ATT_ASC' | 'SIZE_DESC'
  const [copiedSummary, setCopiedSummary] = useState(false);

  const weekDates = useMemo(() => currentWeek?.dates || [], [currentWeek]);
  const weekDateSet = useMemo(() => new Set(weekDates.map(d => d.full)), [weekDates]);

  // 1. O(A) 단일 패스 출석 해시맵 인덱싱 (모든 중첩 탐색 제거)
  const attIndex = useMemo(() => {
    const byUserDate = new Map(); // key: `${name}::${date}` -> { sun, q, m, t }
    const userWeeklyQmt = new Map(); // key: name -> number

    (attendance || []).forEach(a => {
      if (a.status !== '출석') return;
      const uName = (a.user_name || '').trim();
      const dt = a.date;
      if (!uName || !dt) return;

      const key = `${uName}::${dt}`;
      let rec = byUserDate.get(key);
      if (!rec) {
        rec = { sun: false, q: false, m: false, t: false };
        byUserDate.set(key, rec);
      }

      const rawType = (a.type || '').trim();
      const upper = rawType.toUpperCase();

      if (rawType === '주일' || rawType === '주일예배') rec.sun = true;
      if (upper === 'QT' || rawType === '큐티') rec.q = true;
      if (rawType === '맥체인' || rawType === '성경' || rawType === '통독' || rawType === '성경통독') rec.m = true;
      if (rawType === '감사' || rawType === '목장' || rawType === '감사나눔') rec.t = true;
    });

    // 주간 Q/M/T 합산 사전 계산
    byUserDate.forEach((rec, key) => {
      const sep = key.lastIndexOf('::');
      const uName = key.slice(0, sep);
      const dt = key.slice(sep + 2);
      if (!weekDateSet.has(dt)) return;
      const cnt = (rec.q ? 1 : 0) + (rec.m ? 1 : 0) + (rec.t ? 1 : 0);
      if (cnt > 0) {
        userWeeklyQmt.set(uName, (userWeeklyQmt.get(uName) || 0) + cnt);
      }
    });

    return { byUserDate, userWeeklyQmt };
  }, [attendance, weekDateSet]);

  // 유저 사전 (O(1) 조회)
  const userByName = useMemo(() => {
    const map = new Map();
    (users || []).forEach(u => {
      if (u?.name) map.set(u.name.trim(), u);
    });
    return map;
  }, [users]);

  // 목장별 멤버 사전 (O(1) 조회)
  const membersByCellId = useMemo(() => {
    const map = new Map();
    (cellMembers || []).forEach(m => {
      const cid = String(m.cell_id);
      if (!map.has(cid)) map.set(cid, []);
      map.get(cid).push(m);
    });
    return map;
  }, [cellMembers]);

  // 2. 목장별 출석률 · 보고서 · 주간 Q/M/T 데이터 가공
  const enrichedCells = useMemo(() => {
    const sunStr = currentWeek?.sunStr || '';

    return (cells || []).map((c, idx) => {
      const members = membersByCellId.get(String(c.id)) || [];
      const report = getReportForCell ? getReportForCell(c) : null;

      let sundayAttCount = 0;
      let weeklyQmtCount = 0;

      const memberDetails = members.map(m => {
        const uName = (m.user_name || '').trim();
        const isAtt = Boolean(attIndex.byUserDate.get(`${uName}::${sunStr}`)?.sun);
        if (isAtt) sundayAttCount += 1;

        const memberQmt = attIndex.userWeeklyQmt.get(uName) || 0;
        weeklyQmtCount += memberQmt;

        const userRecord = userByName.get(uName) || {
          name: m.user_name,
          role: m.assigned_role || '목원'
        };

        return { ...m, isAtt, memberQmt, userRecord };
      });

      const attRate = members.length > 0 ? Math.round((sundayAttCount / members.length) * 100) : 0;

      return {
        ...c,
        orderNo: idx + 1,
        members,
        memberDetails,
        sundayAttCount,
        attRate,
        weeklyQmtCount,
        report,
        hasReport: Boolean(report)
      };
    });
  }, [cells, membersByCellId, attIndex, currentWeek?.sunStr, userByName, getReportForCell]);

  // 3. 검색 · 필터 · 정렬
  const filteredAndSortedCells = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = enrichedCells.filter(c => {
      if (reportFilter === 'SUBMITTED' && !c.hasReport) return false;
      if (reportFilter === 'UNSUBMITTED' && c.hasReport) return false;
      if (!q) return true;
      return (
        (c.name || '').toLowerCase().includes(q) ||
        (c.shepherd_name || '').toLowerCase().includes(q) ||
        c.memberDetails.some(m => (m.user_name || '').toLowerCase().includes(q))
      );
    });

    if (sortBy === 'ATT_DESC') {
      return [...filtered].sort((a, b) => b.attRate - a.attRate || b.sundayAttCount - a.sundayAttCount);
    }
    if (sortBy === 'ATT_ASC') {
      return [...filtered].sort((a, b) => a.attRate - b.attRate || a.sundayAttCount - b.sundayAttCount);
    }
    if (sortBy === 'SIZE_DESC') {
      return [...filtered].sort((a, b) => b.members.length - a.members.length);
    }
    return filtered;
  }, [enrichedCells, searchQuery, reportFilter, sortBy]);

  // 4. 상단 KPI 요약 통계
  const summaryStats = useMemo(() => {
    const totalCells = enrichedCells.length;
    const submittedCells = enrichedCells.filter(c => c.hasReport).length;
    const assignedNameSet = new Set((cellMembers || []).map(m => (m.user_name || '').trim()).filter(Boolean));
    const assignedMembersCount = assignedNameSet.size;
    const totalSaints = realStats?.totalSaints ?? users.length ?? 0;
    const unassignedCount = Math.max(0, totalSaints - assignedMembersCount);
    const todayAttCount = realStats?.todayAttCount ?? 0;
    const totalAttRate = realStats?.totalAttRate ?? 0;
    const reportRate = totalCells > 0 ? Math.round((submittedCells / totalCells) * 100) : 0;

    return {
      totalCells,
      submittedCells,
      reportRate,
      assignedMembersCount,
      unassignedCount,
      totalSaints,
      todayAttCount,
      totalAttRate
    };
  }, [enrichedCells, cellMembers, realStats, users.length]);

  // 주간 관제 브리핑 원클릭 복사 (카톡/리더십 보고용)
  const handleCopyWeeklyBriefing = useCallback(() => {
    const lines = [
      `[목장 주간 출결 관제 브리핑 | ${currentWeek?.range || ''}]`,
      `• 주일 출석: ${summaryStats.todayAttCount}/${summaryStats.totalSaints}명 (${summaryStats.totalAttRate}%)`,
      `• 보고서 제출: ${summaryStats.submittedCells}/${summaryStats.totalCells}개 목장 (${summaryStats.reportRate}%)`,
      '',
      ...enrichedCells.map(
        c => `- ${c.name} (${c.shepherd_name || '미지정'}): 출석 ${c.sundayAttCount}/${c.members.length}명(${c.attRate}%) · 보고서 ${c.hasReport ? '제출' : '미제출'}`
      )
    ];
    navigator.clipboard?.writeText?.(lines.join('\n')).catch(() => {});
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 1800);
  }, [currentWeek?.range, summaryStats, enrichedCells]);

  const activeCellMemberList = useMemo(() => {
    if (!activeChecklistCell) return [];
    const members = membersByCellId.get(String(activeChecklistCell.id)) || [];
    const memberNames = members.map(m => m.user_name);
    if (activeChecklistCell.shepherd_name && !memberNames.includes(activeChecklistCell.shepherd_name)) {
      memberNames.unshift(activeChecklistCell.shepherd_name);
    }
    return memberNames;
  }, [activeChecklistCell, membersByCellId]);

  const activeModalQmtSummary = useMemo(() => {
    if (!activeChecklistCell || activeCellMemberList.length === 0) {
      return { qTotal: 0, mTotal: 0, tTotal: 0 };
    }
    let qTotal = 0;
    let mTotal = 0;
    let tTotal = 0;

    activeCellMemberList.forEach(name => {
      const cleanName = (name || '').trim();
      weekDates.forEach(d => {
        const rec = attIndex.byUserDate.get(`${cleanName}::${d.full}`);
        if (!rec) return;
        if (rec.q) qTotal += 1;
        if (rec.m) mTotal += 1;
        if (rec.t) tTotal += 1;
      });
    });

    return { qTotal, mTotal, tTotal };
  }, [activeChecklistCell, activeCellMemberList, weekDates, attIndex]);

  const handleExportModalQmtCSV = useCallback(() => {
    if (!activeChecklistCell || activeCellMemberList.length === 0) return;
    const headers = [
      '성도명',
      ...weekDates.map(d => `${d.month}/${d.dayNum}(${d.dayName})`),
      '주간달성합계'
    ];

    const rows = activeCellMemberList.map(name => {
      const cleanName = (name || '').trim();
      let sum = 0;
      const dayCells = weekDates.map(d => {
        const rec = attIndex.byUserDate.get(`${cleanName}::${d.full}`);
        const flags = [rec?.q ? 'Q' : '', rec?.m ? 'M' : '', rec?.t ? 'T' : ''].filter(Boolean).join('/');
        sum += (rec?.q ? 1 : 0) + (rec?.m ? 1 : 0) + (rec?.t ? 1 : 0);
        return flags || '-';
      });
      return [`"${name}"`, ...dayCells, `${sum}회`];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeChecklistCell.name}_QMT루틴점검표_${currentWeek?.sunStr || '금주'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeChecklistCell, activeCellMemberList, weekDates, attIndex, currentWeek?.sunStr]);

  return (
    <div className="h-full flex flex-col gap-3 min-h-0 overflow-hidden box-border font-sans select-none text-zinc-900 bg-[#FAFAFA]">
      {/* [1] 상단 4대 핵심 KPI 벤토 그리드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 shrink-0">
        <div
          onClick={() => setReportFilter(reportFilter === 'UNSUBMITTED' ? 'ALL' : 'UNSUBMITTED')}
          className="bg-white rounded-xl border border-zinc-200/90 hover:border-zinc-400 p-3.5 shadow-2xs flex flex-col justify-between cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[10.5px] font-black uppercase tracking-wider text-zinc-400">운영 목장</span>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200 tabular-nums">
              보고서 {summaryStats.submittedCells}/{summaryStats.totalCells}
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-2 whitespace-nowrap">
            <div className="flex items-baseline gap-1">
              <span className="text-[24px] font-black font-mono text-zinc-900 leading-none tabular-nums">
                {summaryStats.totalCells}
              </span>
              <span className="text-[11px] font-bold text-zinc-500">개</span>
            </div>
            <span className="text-[10.5px] font-mono font-bold text-emerald-600 tabular-nums">
              제출률 {summaryStats.reportRate}%
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200/90 p-3.5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[10.5px] font-black uppercase tracking-wider text-zinc-400">재적 및 배정</span>
            <span
              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums ${
                summaryStats.unassignedCount > 0
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
              }`}
            >
              {summaryStats.unassignedCount > 0 ? `미배정 ${summaryStats.unassignedCount}명` : '전원 배정'}
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-2 whitespace-nowrap">
            <div className="flex items-baseline gap-1">
              <span className="text-[24px] font-black font-mono text-zinc-900 leading-none tabular-nums">
                {summaryStats.totalSaints}
              </span>
              <span className="text-[11px] font-bold text-zinc-500">명</span>
            </div>
            <span className="text-[10.5px] font-mono font-bold text-zinc-400 tabular-nums">
              배정 {summaryStats.assignedMembersCount}명
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200/90 p-3.5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[10.5px] font-black uppercase tracking-wider text-zinc-400">주일 출석</span>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
              {currentWeek?.sunStr?.slice(5) || '금주'}
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-2 whitespace-nowrap">
            <div className="flex items-baseline gap-1">
              <span className="text-[24px] font-black font-mono text-emerald-600 leading-none tabular-nums">
                {summaryStats.todayAttCount}
              </span>
              <span className="text-[11px] font-bold text-zinc-500">명</span>
            </div>
            <span className="text-[10.5px] font-mono font-bold text-zinc-400 tabular-nums">
              결석 {Math.max(0, summaryStats.totalSaints - summaryStats.todayAttCount)}명
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200/90 p-3.5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[10.5px] font-black uppercase tracking-wider text-zinc-400">종합 출석률</span>
            <span className="text-[9.5px] font-mono font-black text-zinc-900 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200">
              LIVE
            </span>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline justify-between mb-1.5 whitespace-nowrap">
              <div className="flex items-baseline gap-1">
                <span className="text-[24px] font-black font-mono text-zinc-900 leading-none tabular-nums">
                  {summaryStats.totalAttRate}
                </span>
                <span className="text-[11px] font-bold text-zinc-500">%</span>
              </div>
              <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
                {summaryStats.todayAttCount}/{summaryStats.totalSaints}명
              </span>
            </div>
            <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
              <div
                style={{ width: `${Math.min(100, summaryStats.totalAttRate)}%` }}
                className="h-full bg-zinc-900 rounded-full transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </div>

      {/* [2] 메인 목장 편성 및 출결·루틴 관제 컨테이너 */}
      <div className="flex-1 flex flex-col overflow-hidden bg-white rounded-2xl border border-zinc-200/90 shadow-2xs">
        <div className="px-4 sm:px-5 py-3 border-b border-zinc-200/90 bg-zinc-50/70 flex flex-wrap justify-between items-center shrink-0 gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-[14.5px] font-black text-zinc-900 tracking-tight whitespace-nowrap">
              목장 편성 및 주간 출결 관제
            </h3>
            <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-md border bg-white border-zinc-200 text-zinc-600 whitespace-nowrap tabular-nums">
              {currentWeek?.range}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap ml-auto">
            <div className="flex items-center rounded-lg border border-zinc-200 bg-zinc-200/60 p-0.5 text-[11px] font-bold shrink-0">
              <button
                type="button"
                onClick={() => setSelectedWeekOffset(prev => prev - 1)}
                className="px-2 py-1 text-zinc-700 hover:bg-white rounded-md cursor-pointer flex items-center gap-0.5 whitespace-nowrap"
              >
                <SvgChevronLeft /> 이전 주
              </button>
              <button
                type="button"
                onClick={() => setSelectedWeekOffset(0)}
                className={`px-2.5 py-1 rounded-md cursor-pointer whitespace-nowrap ${
                  currentWeek?.isCurrentWeek ? 'bg-white text-zinc-950 font-black shadow-2xs' : 'text-zinc-600 hover:bg-white'
                }`}
              >
                이번 주
              </button>
              <button
                type="button"
                onClick={() => setSelectedWeekOffset(prev => prev + 1)}
                className="px-2 py-1 text-zinc-700 hover:bg-white rounded-md cursor-pointer flex items-center gap-0.5 whitespace-nowrap"
              >
                다음 주 <SvgChevronRight />
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyWeeklyBriefing}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-white hover:bg-zinc-100 text-zinc-700 border border-zinc-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              title="주간 요약 텍스트 복사"
            >
              {copiedSummary ? <><SvgCheck /> 복사됨</> : <><SvgCopy /> 요약 복사</>}
            </button>

            <button
              type="button"
              onClick={exportAttendanceCSV}
              className="px-3 py-1.5 text-[11px] font-bold rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <SvgDownload /> CSV
            </button>
          </div>
        </div>

        {/* 서브 필터 & 검색 바 */}
        <div className="px-4 sm:px-5 py-2 border-b border-zinc-100 bg-white flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex bg-zinc-100 p-0.5 rounded-lg border border-zinc-200/70 text-[10.5px] font-bold">
              {[
                { id: 'ALL', label: `전체 (${enrichedCells.length})` },
                { id: 'SUBMITTED', label: `제출 (${summaryStats.submittedCells})` },
                { id: 'UNSUBMITTED', label: `미제출 (${summaryStats.totalCells - summaryStats.submittedCells})` }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReportFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md whitespace-nowrap cursor-pointer tabular-nums ${
                    reportFilter === tab.id ? 'bg-white text-zinc-950 font-black shadow-2xs' : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-zinc-50 border border-zinc-200 text-[11px] font-bold text-zinc-700 outline-none cursor-pointer"
            >
              <option value="DEFAULT">기본 편성순</option>
              <option value="ATT_DESC">출석률 높은순</option>
              <option value="ATT_ASC">출석률 낮은순</option>
              <option value="SIZE_DESC">편성 인원순</option>
            </select>
          </div>

          <div className="relative w-full sm:w-56">
            <span className="absolute left-2.5 top-2 text-zinc-400 pointer-events-none"><SvgSearch /></span>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="목장, 목자, 소속 성도 검색..."
              className="w-full pl-8 pr-6 py-1 text-[11.5px] bg-zinc-50 border border-zinc-200 rounded-lg outline-none focus:bg-white focus:border-zinc-900 font-medium placeholder:text-zinc-400"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} className="absolute right-2 top-1 text-[11px] text-zinc-400 hover:text-zinc-800 cursor-pointer">
                ✕
              </button>
            )}
          </div>
        </div>

        {/* 데스크톱/태블릿 고밀도 테이블 */}
        <div className="hidden md:block flex-1 w-full overflow-x-auto overflow-y-auto hide-scrollbar bg-white">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-zinc-50/90 text-zinc-500 text-[10.5px] font-black uppercase tracking-wider border-b border-zinc-200 sticky top-0 z-10 whitespace-nowrap">
                <th className="py-2.5 px-3.5 w-12 text-center">No</th>
                <th className="py-2.5 px-3 w-36">목장명</th>
                <th className="py-2.5 px-3 w-28">담당 목자</th>
                <th className="py-2.5 px-3 w-32">주일 출석률</th>
                <th className="py-2.5 px-3">소속 목원 (흑색: 주일성수)</th>
                <th className="py-2.5 px-3 w-24 text-center">보고서</th>
                <th className="py-2.5 px-3.5 w-28 text-center">루틴 관제</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 font-medium">
              {filteredAndSortedCells.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center text-zinc-400 font-bold">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <SvgUsers />
                      <span>조건에 해당하는 목장이 없습니다.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAndSortedCells.map(c => (
                  <tr key={c.id} className="hover:bg-zinc-50/80 transition-colors">
                    <td className="py-2.5 px-3.5 text-center text-zinc-400 font-mono text-[11px] tabular-nums whitespace-nowrap">
                      {String(c.orderNo).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 px-3 font-black text-zinc-900 whitespace-nowrap">{c.name}</td>
                    <td className="py-2.5 px-3 text-zinc-700 font-bold whitespace-nowrap">
                      {c.shepherd_name || <span className="text-zinc-300 italic font-normal">미지정</span>}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between items-center text-[10.5px] font-mono tabular-nums">
                          <span className="font-black text-zinc-900">{c.attRate}%</span>
                          <span className="text-zinc-400">{c.sundayAttCount}/{c.members.length}명</span>
                        </div>
                        <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                          <div style={{ width: `${c.attRate}%` }} className="h-full bg-zinc-900 rounded-full transition-all duration-300" />
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap gap-1 text-[11px]">
                        {c.memberDetails.length === 0 ? (
                          <span className="text-zinc-300 italic">미배정</span>
                        ) : (
                          c.memberDetails.map(m => (
                            <button
                              key={m.id || m.user_name}
                              type="button"
                              onClick={() => setSelectedUserProfile && setSelectedUserProfile(m.userRecord)}
                              className={`font-bold cursor-pointer px-2 py-0.5 rounded-md border transition-colors whitespace-nowrap ${
                                m.isAtt
                                  ? 'bg-zinc-900 text-white border-zinc-900'
                                  : 'bg-white text-zinc-500 border-zinc-200 hover:border-zinc-400 hover:text-zinc-900'
                              }`}
                            >
                              {m.user_name}
                            </button>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReportCell({
                            ...c,
                            reportData: c.report || {
                              word_sharing: '미제출 (작성된 데이터가 없습니다.)',
                              thanks_sharing: '미제출 (작성된 데이터가 없습니다.)',
                              prayer_requests: '미제출 (작성된 데이터가 없습니다.)'
                            }
                          });
                        }}
                        className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold cursor-pointer border whitespace-nowrap ${
                          c.hasReport
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-zinc-50 border-zinc-200/80 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700'
                        }`}
                      >
                        {c.hasReport ? '제출됨' : '미제출'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setActiveChecklistCell(c)}
                        className="px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-[10.5px] font-black cursor-pointer whitespace-nowrap tabular-nums"
                      >
                        Q/M/T ({c.weeklyQmtCount})
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 모바일 전용 고밀도 카드 리스트 (가로 스크롤 0%) */}
        <div className="md:hidden flex-1 overflow-y-auto p-3 space-y-2.5 bg-zinc-50/50 hide-scrollbar">
          {filteredAndSortedCells.length === 0 ? (
            <div className="py-14 text-center text-zinc-400 text-xs font-bold">조건에 해당하는 목장이 없습니다.</div>
          ) : (
            filteredAndSortedCells.map(c => (
              <div key={c.id} className="p-3.5 rounded-xl bg-white border border-zinc-200 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] font-mono font-bold text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded">
                      #{String(c.orderNo).padStart(2, '0')}
                    </span>
                    <span className="text-[13.5px] font-black text-zinc-900 truncate">{c.name}</span>
                    <span className="text-[11px] font-bold text-zinc-500">({c.shepherd_name || '미지정'})</span>
                  </div>
                  <span className="text-[10.5px] font-mono font-black text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200 tabular-nums">
                    {c.sundayAttCount}/{c.members.length} ({c.attRate}%)
                  </span>
                </div>

                <div className="flex flex-wrap gap-1">
                  {c.memberDetails.length === 0 ? (
                    <span className="text-[11px] text-zinc-300 italic">미배정</span>
                  ) : (
                    c.memberDetails.map(m => (
                      <button
                        key={m.id || m.user_name}
                        type="button"
                        onClick={() => setSelectedUserProfile && setSelectedUserProfile(m.userRecord)}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold border whitespace-nowrap ${
                          m.isAtt ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-zinc-50 text-zinc-500 border-zinc-200'
                        }`}
                      >
                        {m.user_name}
                      </button>
                    ))
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReportCell({
                        ...c,
                        reportData: c.report || {
                          word_sharing: '미제출 (작성된 데이터가 없습니다.)',
                          thanks_sharing: '미제출 (작성된 데이터가 없습니다.)',
                          prayer_requests: '미제출 (작성된 데이터가 없습니다.)'
                        }
                      });
                    }}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border whitespace-nowrap cursor-pointer ${
                      c.hasReport ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-zinc-50 text-zinc-500 border-zinc-200'
                    }`}
                  >
                    보고서: {c.hasReport ? '제출됨' : '미제출'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveChecklistCell(c)}
                    className="py-1.5 rounded-lg text-[11px] font-black bg-zinc-900 text-white whitespace-nowrap cursor-pointer tabular-nums"
                  >
                    Q/M/T ({c.weeklyQmtCount})
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* [3] 실시간 Q/M/T 주간 체크표 모달 */}
      {activeChecklistCell && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center p-2 sm:p-4 bg-zinc-950/60 backdrop-blur-xs select-none"
          onClick={() => setActiveChecklistCell(null)}
        >
          <div
            className="w-full max-w-4xl bg-white rounded-2xl p-4 sm:p-5 shadow-2xl border border-zinc-200 flex flex-col gap-3.5 max-h-[90vh]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex flex-wrap justify-between items-center border-b border-zinc-200 pb-3 gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-900 shrink-0" />
                <h3 className="text-[15px] font-black text-zinc-900 whitespace-nowrap">
                  {activeChecklistCell.name} 주간 Q/M/T 루틴 점검표
                </h3>
                <span className="text-[10.5px] font-mono font-bold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded-md border border-zinc-200 whitespace-nowrap tabular-nums">
                  {currentWeek?.range}
                </span>
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                <div className="hidden sm:flex items-center gap-1.5 text-[10.5px] font-mono font-bold mr-1 whitespace-nowrap tabular-nums">
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">Q {activeModalQmtSummary.qTotal}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">M {activeModalQmtSummary.mTotal}</span>
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">T {activeModalQmtSummary.tTotal}</span>
                </div>
                <button
                  type="button"
                  onClick={handleExportModalQmtCSV}
                  className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <SvgDownload /> CSV
                </button>
                <button
                  type="button"
                  onClick={() => setActiveChecklistCell(null)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg border border-zinc-200 cursor-pointer"
                >
                  <IconClose />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-x-auto overflow-y-auto hide-scrollbar border border-zinc-200 rounded-xl bg-white">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-[110px_repeat(7,minmax(0,1fr))] items-center bg-zinc-50 border-b border-zinc-200 sticky top-0 z-10">
                  <div className="text-left font-black text-[10.5px] text-zinc-500 uppercase tracking-wider pl-3.5 border-r border-zinc-200 py-2.5 whitespace-nowrap">
                    성도명 (합계)
                  </div>
                  {weekDates.map(d => (
                    <div
                      key={d.full}
                      className={`flex flex-col items-center justify-center py-2 border-r border-zinc-100 last:border-0 whitespace-nowrap ${
                        d.isToday ? 'bg-zinc-900 text-white' : 'text-zinc-600'
                      }`}
                    >
                      <span className={`text-[10px] font-bold ${d.dayName === '일' && !d.isToday ? 'text-rose-500' : ''}`}>{d.dayName}</span>
                      <span className={`text-[12px] font-mono font-black mt-0.5 tabular-nums ${d.isToday ? 'text-white' : 'text-zinc-800'}`}>{d.dayNum}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col divide-y divide-zinc-100 bg-white">
                  {activeCellMemberList.length === 0 ? (
                    <div className="py-16 text-zinc-400 text-center font-medium text-[12.5px]">목장에 등록된 성도가 없습니다.</div>
                  ) : (
                    activeCellMemberList.map(name => {
                      const cleanName = (name || '').trim();
                      const memberWeeklyDone = attIndex.userWeeklyQmt.get(cleanName) || 0;

                      return (
                        <div key={name} className="grid grid-cols-[110px_repeat(7,minmax(0,1fr))] items-center hover:bg-zinc-50/80 transition-colors">
                          <div className="flex items-center justify-between min-w-0 px-3 py-2.5 border-r border-zinc-200 bg-white whitespace-nowrap">
                            <span className="font-black text-[12px] text-zinc-900 truncate">{name}</span>
                            <span className="text-[10px] font-mono font-bold text-zinc-400 tabular-nums ml-1">{memberWeeklyDone}</span>
                          </div>
                          {weekDates.map(d => {
                            const rec = attIndex.byUserDate.get(`${cleanName}::${d.full}`);
                            const isQ = Boolean(rec?.q);
                            const isM = Boolean(rec?.m);
                            const isT = Boolean(rec?.t);

                            return (
                              <div key={d.full} className="flex items-center justify-center gap-1 border-r border-zinc-100 last:border-0 py-2">
                                <button
                                  type="button"
                                  onClick={() => handleToggleRoutineCheck && handleToggleRoutineCheck(name, d.full, 'Q')}
                                  className={`w-5 h-5 rounded text-[9.5px] font-black flex items-center justify-center cursor-pointer border ${
                                    isQ ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-zinc-300 border-zinc-200 hover:border-zinc-400 hover:text-zinc-600'
                                  }`}
                                >
                                  Q
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleRoutineCheck && handleToggleRoutineCheck(name, d.full, 'M')}
                                  className={`w-5 h-5 rounded text-[9.5px] font-black flex items-center justify-center cursor-pointer border ${
                                    isM ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-zinc-300 border-zinc-200 hover:border-zinc-400 hover:text-zinc-600'
                                  }`}
                                >
                                  M
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleRoutineCheck && handleToggleRoutineCheck(name, d.full, 'T')}
                                  className={`w-5 h-5 rounded text-[9.5px] font-black flex items-center justify-center cursor-pointer border ${
                                    isT ? 'bg-amber-500 text-zinc-950 border-amber-500' : 'bg-white text-zinc-300 border-zinc-200 hover:border-zinc-400 hover:text-zinc-600'
                                  }`}
                                >
                                  T
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 pt-1 whitespace-nowrap">
              <span className="text-[11px] font-bold text-zinc-500">
                * <b className="text-indigo-600">Q</b>: 큐티 / <b className="text-emerald-600">M</b>: 맥체인·성경 / <b className="text-amber-600">T</b>: 감사나눔
              </span>
              <button
                type="button"
                onClick={() => setActiveChecklistCell(null)}
                className="px-5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-black text-[12px] cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}