// src/components/HaesungScheduleCore.js
// 해성교회 사역·일정 허브 데이터 엔진 (목업 0% · Supabase 실시간 멀티디바이스 동기화 · 공유 링크 · 가동률/인계 계산 · ICS 출력)
import { supabase } from '../lib/supabase';

export const SCHEDULE_STORAGE_KEY = 'haesung_schedule_hub_v1';
export const SCHEDULE_CLOUD_KEY = 'haesung_schedule_workspace_v1';
export const SCHEDULE_SHARE_PREFIX = 'haesung_schedule_share_';
export const SCHEDULE_REALTIME_CHANNEL = 'haesung_schedule_live_v1';

// =====================================================================
// 1. 해성교회 전 페이지 유기적 연동 레지스트리 (App.js / Sidebar.js 100% 일치)
// =====================================================================
export const HAESUNG_MODULES = [
  { id: 'haesungNextGen', label: '교회학교 통합 허브', short: '교회학교', group: '다음세대', color: '#0F766E' },
  { id: 'haesungPlatform', label: '해성유치부 포탈', short: '유치부포탈', group: '다음세대', color: '#14B8A6' },
  { id: 'juboStudio', label: '주보 스튜디오', short: '주보제작', group: '예배·홍보', color: '#F59E0B' },
  { id: 'haesungCurriculum', label: '하나바이블 공과', short: '공과준비', group: '다음세대', color: '#10B981' },
  { id: 'haesungParentReport', label: '학부모 알림장', short: '알림장', group: '소통', color: '#D97706' },
  { id: 'kindergartenAttendance', label: '유치부 출석부', short: '출석부', group: '다음세대', color: '#06B6D4' },
  { id: 'christmasInvite', label: '모바일 초청장', short: '초청장', group: '행사·홍보', color: '#FB7185' },
  { id: 'haesungWorshipLive', label: '예배 자막·송출', short: '자막송출', group: '방송·예배', color: '#60A5FA' },
  { id: 'haesungMusicStudio', label: '뮤직·VJ 스튜디오', short: '뮤직·VJ', group: '찬양·미디어', color: '#A78BFA' },
  { id: 'haesungAdminHub', label: '회의록·일정·보고선', short: '행정·회의', group: '행정', color: '#64748B' },
  { id: 'haesungLounge', label: '학생·청년 라운지', short: '청년라운지', group: '청년', color: '#38BDF8' },
  { id: 'pastorSermonVault', label: '목회자 설교 서재', short: '설교서재', group: '목회', color: '#8B5CF6' }
];

export const HAESUNG_MODULE_MAP = HAESUNG_MODULES.reduce((acc, m) => {
  acc[m.id] = m;
  return acc;
}, {});

// =====================================================================
// 2. 해성교회 라이트 + 캡쳐(Evenload) 다크 4색 액센트 테마 시스템
// =====================================================================
export const ACCENT_THEMES = {
  mint: {
    id: 'mint',
    label: '해성 틸',
    swatch: '#34D399',
    accentLight: '#0F766E',
    accentDark: '#34D399',
    pillBg: '#2AC79A',
    pillText: '#06281E',
    openCardLight: '#D9F4EA',
    openCardDark: '#239E79',
    openCardDarkText: '#052319',
    ringTrackDark: 'rgba(52,211,153,0.18)',
    ringTrackLight: 'rgba(15,118,110,0.14)'
  },
  sun: {
    id: 'sun',
    label: '선 골드',
    swatch: '#F5B841',
    accentLight: '#B45309',
    accentDark: '#F5B841',
    pillBg: '#F5B841',
    pillText: '#231603',
    openCardLight: '#FEF3C7',
    openCardDark: '#EAB308',
    openCardDarkText: '#241703',
    ringTrackDark: 'rgba(245,184,65,0.2)',
    ringTrackLight: 'rgba(180,83,9,0.14)'
  },
  sky: {
    id: 'sky',
    label: '스카이',
    swatch: '#60A5FA',
    accentLight: '#0369A1',
    accentDark: '#60A5FA',
    pillBg: '#60A5FA',
    pillText: '#081B33',
    openCardLight: '#E0F2FE',
    openCardDark: '#60A5FA',
    openCardDarkText: '#071B33',
    ringTrackDark: 'rgba(96,165,250,0.2)',
    ringTrackLight: 'rgba(3,105,161,0.14)'
  },
  lilac: {
    id: 'lilac',
    label: '라일락',
    swatch: '#A78BFA',
    accentLight: '#6D28D9',
    accentDark: '#A78BFA',
    pillBg: '#A78BFA',
    pillText: '#1A0E38',
    openCardLight: '#EDE9FE',
    openCardDark: '#A78BFA',
    openCardDarkText: '#160B30',
    ringTrackDark: 'rgba(167,139,250,0.22)',
    ringTrackLight: 'rgba(109,40,217,0.14)'
  }
};

export const PROJECT_COLOR_SWATCHES = [
  { id: 'teal', hex: '#14B8A6', barDark: '#2DD4BF', barLight: '#0F766E', textOnBar: '#042F2E', label: '해성틸' },
  { id: 'sky', hex: '#60A5FA', barDark: '#7CB3FC', barLight: '#2563EB', textOnBar: '#0B1E3A', label: '블루' },
  { id: 'amber', hex: '#F59E0B', barDark: '#F2C14E', barLight: '#D97706', textOnBar: '#2A1804', label: '앰버' },
  { id: 'mint', hex: '#34D399', barDark: '#6EE7B7', barLight: '#059669', textOnBar: '#063022', label: '민트' },
  { id: 'coral', hex: '#FB7185', barDark: '#F48A9B', barLight: '#E11D48', textOnBar: '#360B15', label: '코랄' },
  { id: 'lilac', hex: '#A78BFA', barDark: '#B79DFC', barLight: '#7C3AED', textOnBar: '#1E1142', label: '라일락' }
];

export const PRIORITY_META = {
  high: { id: 'high', label: '높음', color: '#F43F5E' },
  medium: { id: 'medium', label: '보통', color: '#F59E0B' },
  low: { id: 'low', label: '낮음', color: '#64748B' }
};

export const STATUS_META = {
  todo: { id: 'todo', label: '예정' },
  in_progress: { id: 'in_progress', label: '진행 중' },
  done: { id: 'done', label: '완료' }
};

// =====================================================================
// 3. 순수 빈 워크스페이스 생성 (목업 데이터 0%)
// =====================================================================
export function createEmptyScheduleWorkspace() {
  return {
    version: 'hs_sched_v1',
    updatedAt: Date.now(),
    settings: {
      workspaceName: '해성교회 사역 일정 허브',
      accentId: 'mint',
      defaultDailyHours: 4,
      weekStartsOn: 0, // 0=일요일(주일), 1=월요일
      alerts: {
        sundaySummary: true,
        lateTasks: true,
        overCapacity: true
      }
    },
    projects: [],
    members: [],
    tasks: []
  };
}

export function uid(prefix = 'hs') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

// =====================================================================
// 4. KST 안전 날짜 연산 유틸 (UTC 시차 밀림 0%)
// =====================================================================
export function toIsoDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(iso) {
  if (!iso || typeof iso !== 'string') return new Date();
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function addDaysIso(iso, days) {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function diffDaysIso(fromIso, toIso) {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function getStartOfWeekIso(iso, weekStartsOn = 0) {
  const d = parseIsoDate(iso);
  const dow = d.getDay();
  const diff = (dow - weekStartsOn + 7) % 7;
  d.setDate(d.getDate() - diff);
  return toIsoDate(d);
}

export function getDateRangeList(startIso, count) {
  const arr = [];
  for (let i = 0; i < count; i++) {
    const iso = addDaysIso(startIso, i);
    const d = parseIsoDate(iso);
    arr.push({
      iso,
      day: d.getDate(),
      month: d.getMonth() + 1,
      dow: d.getDay(),
      dowKor: ['일', '월', '화', '수', '목', '금', '토'][d.getDay()],
      isSunday: d.getDay() === 0,
      isSaturday: d.getDay() === 6
    });
  }
  return arr;
}

export function formatKorHeaderDate(iso) {
  const d = parseIsoDate(iso);
  const dow = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][d.getDay()];
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${dow}`;
}

export function formatKorShortDate(iso) {
  if (!iso) return '-';
  const d = parseIsoDate(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export function getTaskDueInfo(task, todayIso) {
  if (!task || !task.endDate) return { label: '-', isLate: false, isToday: false, daysDiff: 0 };
  if (task.status === 'done') {
    return { label: `완료 · ${formatKorShortDate(task.completedAt || task.endDate)}`, isLate: false, isToday: false, daysDiff: 0 };
  }
  const diff = diffDaysIso(todayIso, task.endDate);
  if (diff < 0) return { label: `${Math.abs(diff)}일 지연`, isLate: true, isToday: false, daysDiff: diff };
  if (diff === 0) return { label: '오늘 마감', isLate: false, isToday: true, daysDiff: 0 };
  if (diff === 1) return { label: '내일 마감', isLate: false, isToday: false, daysDiff: 1 };
  return { label: formatKorShortDate(task.endDate), isLate: false, isToday: false, daysDiff: diff };
}

export function getTaskProgress(task) {
  const subs = Array.isArray(task?.subtasks) ? task.subtasks : [];
  if (subs.length === 0) {
    return { done: task?.status === 'done' ? 1 : 0, total: 0, pct: task?.status === 'done' ? 100 : task?.status === 'in_progress' ? 50 : 0 };
  }
  const done = subs.filter((s) => s.done).length;
  return { done, total: subs.length, pct: Math.round((done / subs.length) * 100) };
}

export function getMemberInitials(name = '') {
  const clean = String(name || '').trim();
  if (!clean) return '?';
  if (/^[A-Za-z]/.test(clean)) return clean.slice(0, 2).toUpperCase();
  return clean.length >= 2 ? clean.slice(-2) : clean;
}

// =====================================================================
// 5. 실시간 가동률 · 초과 배정 · 1클릭 업무 인계 · 의존성 연쇄 이동 엔진
// =====================================================================
export function computeWorkloadAnalytics(workspace, rangeDates, todayIso) {
  const members = workspace.members || [];
  const tasks = workspace.tasks || [];
  const defaultCap = Number(workspace.settings?.defaultDailyHours) || 4;

  const memberMap = {};
  members.forEach((m) => {
    memberMap[m.id] = { ...m, dailyCap: Math.max(0.5, Number(m.dailyHours) || defaultCap) };
  });

  // byMemberDate[memberId][iso] = { hours, tasks: [] }
  const byMemberDate = {};
  members.forEach((m) => {
    byMemberDate[m.id] = {};
    rangeDates.forEach((d) => {
      byMemberDate[m.id][d.iso] = { hours: 0, tasks: [] };
    });
  });

  // byDateProject[iso] = { totalHours, teamCap, overCount, byProject: { [projId]: hours } }
  const teamDailyCap = members.reduce((sum, m) => sum + Math.max(0.5, Number(m.dailyHours) || defaultCap), 0);
  const byDateProject = {};
  rangeDates.forEach((d) => {
    byDateProject[d.iso] = { totalHours: 0, teamCap: teamDailyCap, overMemberIds: [], byProject: {} };
  });

  const activeTasks = tasks.filter((tk) => tk.status !== 'done');
  activeTasks.forEach((tk) => {
    const hpd = Math.max(0.5, Number(tk.hoursPerDay) || 1);
    rangeDates.forEach((d) => {
      if (d.iso >= tk.startDate && d.iso <= tk.endDate) {
        const dp = byDateProject[d.iso];
        dp.totalHours = Number((dp.totalHours + hpd).toFixed(1));
        const pKey = tk.projectId || '__none__';
        dp.byProject[pKey] = Number(((dp.byProject[pKey] || 0) + hpd).toFixed(1));

        if (tk.ownerId && byMemberDate[tk.ownerId]?.[d.iso]) {
          const cell = byMemberDate[tk.ownerId][d.iso];
          cell.hours = Number((cell.hours + hpd).toFixed(1));
          cell.tasks.push(tk);
        }
      }
    });
  });

  // 초과 배정 탐지
  const overloadedMemberDays = {};
  members.forEach((m) => {
    const cap = memberMap[m.id].dailyCap;
    let overDays = 0;
    rangeDates.forEach((d) => {
      const h = byMemberDate[m.id]?.[d.iso]?.hours || 0;
      if (h > cap + 0.01) {
        overDays += 1;
        byDateProject[d.iso].overMemberIds.push(m.id);
      }
    });
    if (overDays > 0) overloadedMemberDays[m.id] = overDays;
  });

  // 향후 5일 요약 (Today ~ Today+4)
  const next5 = getDateRangeList(todayIso, 5);
  let next5BookedTotal = 0;
  let next5CapTotal = 0;
  const memberNext5 = members.map((m) => {
    const capDay = memberMap[m.id].dailyCap;
    const cap5 = Number((capDay * 5).toFixed(1));
    let booked5 = 0;
    let overDays5 = 0;
    next5.forEach((d) => {
      let dayH = 0;
      activeTasks.forEach((tk) => {
        if (tk.ownerId === m.id && d.iso >= tk.startDate && d.iso <= tk.endDate) {
          dayH += Math.max(0.5, Number(tk.hoursPerDay) || 1);
        }
      });
      booked5 += dayH;
      if (dayH > capDay + 0.01) overDays5 += 1;
    });
    booked5 = Number(booked5.toFixed(1));
    next5BookedTotal += booked5;
    next5CapTotal += cap5;
    return {
      member: m,
      booked: booked5,
      capacity: cap5,
      overDays: overDays5,
      ratio: cap5 > 0 ? booked5 / cap5 : 0
    };
  });

  return {
    byMemberDate,
    byDateProject,
    teamDailyCap: Number(teamDailyCap.toFixed(1)),
    overloadedMemberDays,
    memberNext5,
    next5BookedTotal: Number(next5BookedTotal.toFixed(1)),
    next5CapTotal: Number(next5CapTotal.toFixed(1))
  };
}

// 결정론적 1클릭 인계 후보 추천 (해당 일정의 모든 날짜에 여유가 있는 봉사자 계산)
export function findBestHandoverSuggestions(task, fromMemberId, workspace) {
  if (!task) return [];
  const members = workspace.members || [];
  const tasks = (workspace.tasks || []).filter((t) => t.status !== 'done' && t.id !== task.id);
  const defaultCap = Number(workspace.settings?.defaultDailyHours) || 4;
  const spanDays = Math.max(1, Math.min(45, diffDaysIso(task.startDate, task.endDate) + 1));
  const dates = getDateRangeList(task.startDate, spanDays);
  const needH = Math.max(0.5, Number(task.hoursPerDay) || 1);

  return members
    .filter((m) => m.id !== fromMemberId)
    .map((m) => {
      const cap = Math.max(0.5, Number(m.dailyHours) || defaultCap);
      let minFree = Infinity;
      let fitsAllDays = true;
      dates.forEach((d) => {
        let used = 0;
        tasks.forEach((tk) => {
          if (tk.ownerId === m.id && d.iso >= tk.startDate && d.iso <= tk.endDate) {
            used += Math.max(0.5, Number(tk.hoursPerDay) || 1);
          }
        });
        const free = Number((cap - used).toFixed(1));
        if (free < minFree) minFree = free;
        if (used + needH > cap + 0.01) fitsAllDays = false;
      });
      return { member: m, fitsAllDays, minFree: minFree === Infinity ? cap : minFree };
    })
    .sort((a, b) => Number(b.fitsAllDays) - Number(a.fitsAllDays) || b.minFree - a.minFree);
}

export function getMembersFreeOnDate(dateIso, excludeMemberId, workspace) {
  const members = workspace.members || [];
  const tasks = (workspace.tasks || []).filter((t) => t.status !== 'done');
  const defaultCap = Number(workspace.settings?.defaultDailyHours) || 4;

  return members
    .filter((m) => m.id !== excludeMemberId)
    .map((m) => {
      const cap = Math.max(0.5, Number(m.dailyHours) || defaultCap);
      let used = 0;
      tasks.forEach((tk) => {
        if (tk.ownerId === m.id && dateIso >= tk.startDate && dateIso <= tk.endDate) {
          used += Math.max(0.5, Number(tk.hoursPerDay) || 1);
        }
      });
      return { member: m, freeHours: Number(Math.max(0, cap - used).toFixed(1)), usedHours: Number(used.toFixed(1)), cap };
    })
    .filter((x) => x.freeHours > 0)
    .sort((a, b) => b.freeHours - a.freeHours);
}

// 후속 의존성 일정 충돌 탐지 (캡쳐 IMG_5079의 "Move downstream tasks too" 기능!)
export function findConflictingFollowers(movedTask, allTasks) {
  if (!movedTask) return [];
  return (allTasks || []).filter(
    (tk) => tk.id !== movedTask.id && tk.dependsOn === movedTask.id && tk.startDate <= movedTask.endDate
  );
}

// =====================================================================
// 6. 로컬 + Supabase 실시간 동기화 + 공유 링크 + 교인 불러오기 + ICS 내보내기
// =====================================================================
export function loadLocalScheduleWorkspace() {
  try {
    const raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (!raw) return createEmptyScheduleWorkspace();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyScheduleWorkspace();
    const base = createEmptyScheduleWorkspace();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}), alerts: { ...base.settings.alerts, ...(parsed.settings?.alerts || {}) } },
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      members: Array.isArray(parsed.members) ? parsed.members : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : []
    };
  } catch (_) {
    return createEmptyScheduleWorkspace();
  }
}

export function saveLocalScheduleWorkspace(ws) {
  try {
    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(ws));
    return true;
  } catch (_) {
    return false;
  }
}

export async function fetchCloudScheduleWorkspace(key = SCHEDULE_CLOUD_KEY) {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('shared_qt')
      .select('video_id')
      .eq('date', key)
      .maybeSingle();
    if (error || !data?.video_id) return null;
    const parsed = JSON.parse(data.video_id);
    if (!parsed || typeof parsed !== 'object') return null;
    const base = createEmptyScheduleWorkspace();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}), alerts: { ...base.settings.alerts, ...(parsed.settings?.alerts || {}) } },
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      members: Array.isArray(parsed.members) ? parsed.members : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : []
    };
  } catch (_) {
    return null;
  }
}

export async function pushCloudScheduleWorkspace(ws, key = SCHEDULE_CLOUD_KEY) {
  if (!supabase) return { ok: false, reason: 'no_supabase' };
  try {
    const payload = JSON.stringify({ ...ws, updatedAt: Date.now() });
    const { error } = await supabase
      .from('shared_qt')
      .upsert([{ date: key, video_id: payload }], { onConflict: 'date' });
    if (error) return { ok: false, reason: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: String(e?.message || 'sync_error') };
  }
}

export async function publishScheduleShareLink(ws, customSlug = '') {
  const slug = (customSlug || `hs_${Date.now().toString(36)}`).replace(/[^a-zA-Z0-9_-]/g, '');
  const shareKey = `${SCHEDULE_SHARE_PREFIX}${slug}`;
  const res = await pushCloudScheduleWorkspace(ws, shareKey);
  if (!res.ok) return { ok: false, reason: res.reason };
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = `${origin}/?haesung_schedule=${encodeURIComponent(slug)}`;
  return { ok: true, slug, url };
}

export async function fetchRegisteredChurchMembers() {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('app_users')
      .select('name, role, office, church')
      .limit(120);
    if (error || !Array.isArray(data)) return [];
    const seen = new Set();
    const out = [];
    data.forEach((row) => {
      const nm = String(row?.name || '').trim();
      if (!nm || seen.has(nm)) return;
      seen.add(nm);
      out.push({
        name: nm,
        role: row.office || row.role || '봉사자',
        church: row.church || ''
      });
    });
    return out;
  } catch (_) {
    return [];
  }
}

// 표준 iCalendar (.ics) 파일 생성 (구글 캘린더 · 애플 캘린더 즉시 등록)
export function buildScheduleIcsString(ws) {
  const projMap = {};
  (ws.projects || []).forEach((p) => { projMap[p.id] = p; });
  const memMap = {};
  (ws.members || []).forEach((m) => { memMap[m.id] = m; });

  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const fmtDate = (iso) => String(iso || toIsoDate()).replace(/-/g, '');
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';

  const events = (ws.tasks || []).map((tk) => {
    const endExcl = addDaysIso(tk.endDate || tk.startDate, 1);
    const pName = projMap[tk.projectId]?.name || '해성교회';
    const oName = memMap[tk.ownerId]?.name || '미배정';
    const desc = `사역: ${pName} | 담당: ${oName} | 일일 배정: ${tk.hoursPerDay || 1}h${tk.notes ? `\\n메모: ${tk.notes}` : ''}`;
    return [
      'BEGIN:VEVENT',
      `UID:${tk.id}@haesung.schedule`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${fmtDate(tk.startDate)}`,
      `DTEND;VALUE=DATE:${fmtDate(endExcl)}`,
      `SUMMARY:${esc(`[${pName}] ${tk.title}`)}`,
      `DESCRIPTION:${esc(desc)}`,
      'END:VEVENT'
    ].join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Haesung Church//Ministry Schedule Hub//KO',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${esc(ws.settings?.workspaceName || '해성교회 사역 일정')}`,
    ...events,
    'END:VCALENDAR'
  ].join('\r\n');
}

export function triggerDownloadText(content, filename, mime = 'text/plain;charset=utf-8') {
  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    return true;
  } catch (_) {
    return false;
  }
}
