// src/pages/HaesungScheduleHub.js
// 해성교회 사역·일정 허브 (타임라인 간트 · 사역 프로젝트 · 할 일 리스트/칸반 · 팀 가동률 히트맵/1클릭 인계 · 실시간 공유)
// - 해성교회 웜 아이보리/딥 틸 라이트 테마 + 고대비 미드나잇 다크 4색 액센트 테마
// - 목업 데이터 0% · PC/태블릿/모바일 능동형 반응형 · 해성교회 전 페이지 유기적 연동 · 노로그인 공유 링크 지원
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  FolderPlus,
  Globe,
  Layers,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
  Users,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  ACCENT_THEMES,
  HAESUNG_MODULES,
  HAESUNG_MODULE_MAP,
  PRIORITY_META,
  PROJECT_COLOR_SWATCHES,
  SCHEDULE_CLOUD_KEY,
  SCHEDULE_REALTIME_CHANNEL,
  SCHEDULE_SHARE_PREFIX,
  STATUS_META,
  addDaysIso,
  buildScheduleIcsString,
  computeWorkloadAnalytics,
  createEmptyScheduleWorkspace,
  diffDaysIso,
  fetchCloudScheduleWorkspace,
  fetchRegisteredChurchMembers,
  findBestHandoverSuggestions,
  findConflictingFollowers,
  formatKorHeaderDate,
  formatKorShortDate,
  getDateRangeList,
  getMemberInitials,
  getMembersFreeOnDate,
  getStartOfWeekIso,
  getTaskDueInfo,
  getTaskProgress,
  loadLocalScheduleWorkspace,
  publishScheduleShareLink,
  pushCloudScheduleWorkspace,
  saveLocalScheduleWorkspace,
  toIsoDate,
  triggerDownloadText,
  uid
} from '../components/HaesungScheduleCore';

// 컴팩트 인라인 SVG (검색 · 알림종 — 외부 아이콘 의존성 안전)
const IconSearchSvg = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="11" cy="11" r="7.5" />
    <path d="M20 20l-3.8-3.8" />
  </svg>
);

const IconBellSvg = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 01-3.46 0" />
  </svg>
);

// 원형 프로젝트 진행률 링 (Evenload 사이드바 시그니처)
function ProgressRingSvg({ pct = 0, color = '#14B8A6', track = 'rgba(148,163,184,0.22)', size = 16 }) {
  const r = (size - 3) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.max(0, Math.min(100, pct)) / 100) * circ;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth="2.3" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

// 아바타 배지
function MemberBadge({ member, size = 'sm' }) {
  const dim = size === 'lg' ? 'w-9 h-9 text-[12px]' : size === 'md' ? 'w-7 h-7 text-[10.5px]' : 'w-6 h-6 text-[9.5px]';
  const bg = member?.color || '#0F766E';
  return (
    <span
      style={{ backgroundColor: bg }}
      className={`${dim} rounded-full text-white font-black inline-flex items-center justify-center shrink-0 ring-1 ring-black/15 shadow-xs select-none`}
      title={member ? `${member.name} (${member.role || '봉사자'})` : '미배정'}
    >
      {getMemberInitials(member?.name || '?')}
    </span>
  );
}

export default function HaesungScheduleHub({
  standalone = false,
  shareSlug = '',
  isDarkMode: externalDark = false,
  setActiveScreen,
  setIsSidebarOpen,
  authUser,
  onBack
}) {
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const clientIdRef = useRef(`hs_cli_${Math.random().toString(36).slice(2, 8)}`);
  const liveChannelRef = useRef(null);
  const cloudSaveTimerRef = useRef(null);
  const jsonImportRef = useRef(null);

  // 로컬 테마 오버라이드 (앱 다크모드와 연동하되 설정에서 즉시 전환 가능)
  const [darkOverride, setDarkOverride] = useState(null);
  const isDark = darkOverride !== null ? darkOverride : Boolean(externalDark);

  // 메인 워크스페이스 데이터 (목업 0% — 로컬 + Supabase 클라우드 실시간 동기화)
  const [workspace, setWorkspace] = useState(() => (standalone ? createEmptyScheduleWorkspace() : loadLocalScheduleWorkspace()));
  const [syncState, setSyncState] = useState(standalone ? 'loading' : 'local'); // 'loading' | 'local' | 'saving' | 'synced' | 'shared_view'
  const [undoSnapshot, setUndoSnapshot] = useState(null);

  // 내비게이션 & 뷰 상태
  const [activeTab, setActiveTab] = useState('timeline'); // 'timeline' | 'projects' | 'tasks' | 'team' | 'settings'
  const [timelineZoom, setTimelineZoom] = useState(28); // 14 (2w) | 28 (4w) | 84 (12w)
  const [timelineStartIso, setTimelineStartIso] = useState(() => addDaysIso(getStartOfWeekIso(todayIso, 0), -3));
  const [timelineGroupBy, setTimelineGroupBy] = useState('projects'); // 'projects' | 'people'
  const [filterOwnerId, setFilterOwnerId] = useState('all');
  const [filterProjectId, setFilterProjectId] = useState('all');

  // Tasks 뷰 상태
  const [tasksViewMode, setTasksViewMode] = useState('list'); // 'list' | 'board'
  const [tasksOnlyLate, setTasksOnlyLate] = useState(false);
  const [tasksSortBy, setTasksSortBy] = useState('due'); // 'due' | 'status' | 'priority'

  // Team 히트맵 드릴다운 상태
  const [selectedHeatCell, setSelectedHeatCell] = useState(null); // { memberId, dateIso }

  // 간트 바 드래그 / 리사이즈 & 의존성 연쇄 이동 프롬프트
  const ganttDragRef = useRef(null);
  const [dragPreview, setDragPreview] = useState(null); // { taskId, startDate, endDate }
  const [cascadePrompt, setCascadePrompt] = useState(null); // { movedTask, followers, deltaDays, prevTasks }
  const [hoveredDayIso, setHoveredDayIso] = useState(null);

  // 모달 & 드로어 상태
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [newMemberModalOpen, setNewMemberModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareUrlResult, setShareUrlResult] = useState('');
  const [shareBusy, setShareBusy] = useState(false);
  const [importUsersModalOpen, setImportUsersModalOpen] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // 폼 상태
  const [taskForm, setTaskForm] = useState({
    title: '',
    projectId: '',
    ownerId: '',
    startDate: todayIso,
    endDate: addDaysIso(todayIso, 3),
    hoursPerDay: 2,
    priority: 'medium',
    status: 'todo',
    dependsOn: '',
    linkedModule: '',
    notes: ''
  });
  const [projectForm, setProjectForm] = useState({
    name: '',
    subtitle: '',
    colorId: 'teal',
    dueDate: addDaysIso(todayIso, 21),
    linkedModule: ''
  });
  const [memberForm, setMemberForm] = useState({
    name: '',
    role: '',
    dailyHours: 4,
    color: '#0F766E'
  });
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [newMemoText, setNewMemoText] = useState('');

  const notify = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 2800);
  }, []);

  // =====================================================================
  // 1. 초기 클라우드 로드 & Supabase Realtime 멀티디바이스 동기화
  // =====================================================================
  useEffect(() => {
    let alive = true;
    if (standalone && shareSlug) {
      fetchCloudScheduleWorkspace(`${SCHEDULE_SHARE_PREFIX}${shareSlug}`).then((cloud) => {
        if (!alive) return;
        if (cloud) {
          setWorkspace(cloud);
          setSyncState('shared_view');
        } else {
          setSyncState('local');
          notify('공유된 일정 데이터를 찾을 수 없습니다.');
        }
      });
      return () => { alive = false; };
    }

    // 통합 앱 모드: 클라우드 최신본이 더 새로우면 병합
    fetchCloudScheduleWorkspace(SCHEDULE_CLOUD_KEY).then((cloud) => {
      if (!alive) return;
      if (cloud && (cloud.updatedAt || 0) > (workspace.updatedAt || 0)) {
        setWorkspace(cloud);
        saveLocalScheduleWorkspace(cloud);
        setSyncState('synced');
      } else if (cloud) {
        setSyncState('synced');
      }
    });

    if (!supabase) return () => { alive = false; };
    const ch = supabase.channel(SCHEDULE_REALTIME_CHANNEL, { config: { broadcast: { self: false } } });
    liveChannelRef.current = ch;
    ch.on('broadcast', { event: 'ws_sync' }, ({ payload }) => {
      if (!alive || !payload || payload.sender === clientIdRef.current) return;
      if (payload.workspace && (payload.workspace.updatedAt || 0) >= (workspace.updatedAt || 0)) {
        setWorkspace(payload.workspace);
        saveLocalScheduleWorkspace(payload.workspace);
        setSyncState('synced');
      }
    }).subscribe();

    return () => {
      alive = false;
      if (cloudSaveTimerRef.current) clearTimeout(cloudSaveTimerRef.current);
      supabase.removeChannel(ch);
      liveChannelRef.current = null;
    };
  }, [standalone, shareSlug]);

  // 워크스페이스 변경 커밋 (로컬 즉시 저장 + 디바운스 클라우드 저장 + 멀티디바이스 브로드캐스트)
  const updateWorkspace = useCallback((updater, recordUndo = true) => {
    if (standalone) {
      notify('공유 열람 화면입니다. 수정은 해성교회 앱 내부에서 진행해 주세요.');
      return;
    }
    setWorkspace((prev) => {
      if (recordUndo) setUndoSnapshot(prev);
      const nextRaw = typeof updater === 'function' ? updater(prev) : updater;
      const next = { ...nextRaw, updatedAt: Date.now() };
      saveLocalScheduleWorkspace(next);

      if (cloudSaveTimerRef.current) clearTimeout(cloudSaveTimerRef.current);
      setSyncState('saving');
      cloudSaveTimerRef.current = setTimeout(async () => {
        const res = await pushCloudScheduleWorkspace(next, SCHEDULE_CLOUD_KEY);
        setSyncState(res.ok ? 'synced' : 'local');
        if (res.ok && liveChannelRef.current) {
          liveChannelRef.current.send({
            type: 'broadcast',
            event: 'ws_sync',
            payload: { sender: clientIdRef.current, workspace: next }
          }).catch(() => {});
        }
      }, 650);

      return next;
    });
  }, [standalone, notify]);

  const handleUndoLast = useCallback(() => {
    if (!undoSnapshot) return;
    const snap = undoSnapshot;
    setUndoSnapshot(null);
    setCascadePrompt(null);
    updateWorkspace(snap, false);
    notify('이전 상태로 되돌렸습니다.');
  }, [undoSnapshot, updateWorkspace, notify]);

  // Ctrl+K 커맨드 검색 단축키
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchModalOpen(false);
        setAlertsOpen(false);
        setSelectedTaskId(null);
        setNewTaskModalOpen(false);
        setNewProjectModalOpen(false);
        setNewMemberModalOpen(false);
        setShareModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // =====================================================================
  // 2. 파생 데이터 & 실시간 가동률 계산
  // =====================================================================
  const accent = ACCENT_THEMES[workspace.settings?.accentId] || ACCENT_THEMES.mint;
  const projectMap = useMemo(() => {
    const m = {};
    (workspace.projects || []).forEach((p) => { m[p.id] = p; });
    return m;
  }, [workspace.projects]);
  const memberMap = useMemo(() => {
    const m = {};
    (workspace.members || []).forEach((mb) => { m[mb.id] = mb; });
    return m;
  }, [workspace.members]);

  const timelineDates = useMemo(() => getDateRangeList(timelineStartIso, timelineZoom), [timelineStartIso, timelineZoom]);
  const heatmapDates = useMemo(() => getDateRangeList(todayIso, 10), [todayIso]);

  const analytics = useMemo(
    () => computeWorkloadAnalytics(workspace, timelineDates, todayIso),
    [workspace, timelineDates, todayIso]
  );
  const heatAnalytics = useMemo(
    () => computeWorkloadAnalytics(workspace, heatmapDates, todayIso),
    [workspace, heatmapDates, todayIso]
  );

  // 전체 요약 수치 (지연 건수 · 초과 인원 · 진행중/예정/완료)
  const summaryStats = useMemo(() => {
    const tasks = workspace.tasks || [];
    const inProgress = tasks.filter((t) => t.status === 'in_progress');
    const todo = tasks.filter((t) => t.status === 'todo');
    const done = tasks.filter((t) => t.status === 'done');
    const open = [...inProgress, ...todo].sort((a, b) => String(a.endDate).localeCompare(String(b.endDate)));
    const late = open.filter((t) => diffDaysIso(todayIso, t.endDate) < 0);
    const overEntries = Object.entries(heatAnalytics.overloadedMemberDays || {});
    return { inProgress, todo, done, open, late, overEntries };
  }, [workspace.tasks, todayIso, heatAnalytics.overloadedMemberDays]);

  // 프로젝트별 진척률 및 상태
  const projectStats = useMemo(() => {
    return (workspace.projects || []).map((proj) => {
      const pTasks = (workspace.tasks || []).filter((t) => t.projectId === proj.id);
      const doneCnt = pTasks.filter((t) => t.status === 'done').length;
      const openTasks = pTasks.filter((t) => t.status !== 'done');
      const lateCnt = openTasks.filter((t) => diffDaysIso(todayIso, t.endDate) < 0).length;
      const pct = pTasks.length > 0 ? Math.round((doneCnt / pTasks.length) * 100) : 0;
      const dueDiff = proj.dueDate ? diffDaysIso(todayIso, proj.dueDate) : null;
      let health = '정상';
      if (lateCnt > 0 || (dueDiff !== null && dueDiff < 0 && openTasks.length > 0)) health = '지연';
      else if (dueDiff !== null && dueDiff <= 5 && openTasks.length > 0) health = '주의';
      const swatch = PROJECT_COLOR_SWATCHES.find((s) => s.id === proj.colorId) || PROJECT_COLOR_SWATCHES[0];
      return { proj, pTasks, doneCnt, openCnt: openTasks.length, lateCnt, pct, dueDiff, health, swatch };
    });
  }, [workspace.projects, workspace.tasks, todayIso]);

  const selectedTask = useMemo(
    () => (workspace.tasks || []).find((t) => t.id === selectedTaskId) || null,
    [workspace.tasks, selectedTaskId]
  );

  // 필터된 태스크 (Tasks 탭)
  const filteredTasksList = useMemo(() => {
    let list = [...(workspace.tasks || [])];
    if (filterProjectId !== 'all') list = list.filter((t) => t.projectId === filterProjectId);
    if (filterOwnerId !== 'all') list = list.filter((t) => t.ownerId === filterOwnerId);
    if (tasksOnlyLate) list = list.filter((t) => t.status !== 'done' && diffDaysIso(todayIso, t.endDate) < 0);

    const prioRank = { high: 0, medium: 1, low: 2 };
    const statusRank = { in_progress: 0, todo: 1, done: 2 };
    list.sort((a, b) => {
      if (tasksSortBy === 'priority') return (prioRank[a.priority] ?? 1) - (prioRank[b.priority] ?? 1);
      if (tasksSortBy === 'status') return (statusRank[a.status] ?? 1) - (statusRank[b.status] ?? 1);
      return String(a.endDate || '').localeCompare(String(b.endDate || ''));
    });
    return list;
  }, [workspace.tasks, filterProjectId, filterOwnerId, tasksOnlyLate, tasksSortBy, todayIso]);

  // =====================================================================
  // 3. 간트 바 직접 드래그 (이동 / 시작·종료 리사이즈) & 의존성 연쇄 이동
  // =====================================================================
  const dayColPx = timelineZoom === 14 ? 46 : timelineZoom === 28 ? 30 : 14;

  const startBarDrag = (e, task, mode) => {
    if (standalone) return;
    e.stopPropagation();
    e.preventDefault();
    ganttDragRef.current = {
      task,
      mode, // 'move' | 'resize-start' | 'resize-end'
      startX: e.clientX,
      origStart: task.startDate,
      origEnd: task.endDate,
      moved: false
    };
    setDragPreview({ taskId: task.id, startDate: task.startDate, endDate: task.endDate });
  };

  useEffect(() => {
    const onMove = (e) => {
      const dg = ganttDragRef.current;
      if (!dg) return;
      const dx = e.clientX - dg.startX;
      const deltaDays = Math.round(dx / dayColPx);
      if (Math.abs(dx) > 4) dg.moved = true;

      let ns = dg.origStart;
      let ne = dg.origEnd;
      if (dg.mode === 'move') {
        ns = addDaysIso(dg.origStart, deltaDays);
        ne = addDaysIso(dg.origEnd, deltaDays);
      } else if (dg.mode === 'resize-start') {
        const cand = addDaysIso(dg.origStart, deltaDays);
        ns = cand <= dg.origEnd ? cand : dg.origEnd;
      } else if (dg.mode === 'resize-end') {
        const cand = addDaysIso(dg.origEnd, deltaDays);
        ne = cand >= dg.origStart ? cand : dg.origStart;
      }
      setDragPreview({ taskId: dg.task.id, startDate: ns, endDate: ne });
    };

    const onUp = () => {
      const dg = ganttDragRef.current;
      if (!dg) return;
      ganttDragRef.current = null;
      setDragPreview((cur) => {
        if (!cur) return null;
        if (!dg.moved) {
          setSelectedTaskId(dg.task.id);
          return null;
        }
        if (cur.startDate !== dg.origStart || cur.endDate !== dg.origEnd) {
          const prevTasks = workspace.tasks || [];
          const movedTask = { ...dg.task, startDate: cur.startDate, endDate: cur.endDate };
          const deltaEnd = diffDaysIso(dg.origEnd, cur.endDate);
          const followers = findConflictingFollowers(movedTask, prevTasks);

          updateWorkspace((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) => (t.id === dg.task.id ? movedTask : t))
          }));

          if (followers.length > 0 && deltaEnd > 0) {
            setCascadePrompt({
              movedTask,
              followers,
              deltaDays: deltaEnd,
              prevTasks
            });
          } else {
            notify(`'${dg.task.title}' 일정이 ${formatKorShortDate(cur.startDate)} ~ ${formatKorShortDate(cur.endDate)}로 조정되었습니다.`);
          }
        }
        return null;
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dayColPx, workspace.tasks, updateWorkspace, notify]);

  const applyCascadeMove = () => {
    if (!cascadePrompt) return;
    const { followers, deltaDays, movedTask } = cascadePrompt;
    const fIds = new Set(followers.map((f) => f.id));
    updateWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (!fIds.has(t.id)) return t;
        const gap = Math.max(deltaDays, diffDaysIso(t.startDate, movedTask.endDate) + 1);
        return {
          ...t,
          startDate: addDaysIso(t.startDate, gap),
          endDate: addDaysIso(t.endDate, gap)
        };
      })
    }), false);
    setCascadePrompt(null);
    notify(`후속 일정 ${followers.length}건을 함께 이동했습니다.`);
  };

  // =====================================================================
  // 4. CRUD 액션 (사역 · 봉사자 · 일정 · 인계 · 교인/부서 실제 연동 · 공유)
  // =====================================================================
  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!projectForm.name.trim()) return notify('사역(프로젝트) 이름을 입력해 주세요.');
    const np = {
      id: uid('prj'),
      name: projectForm.name.trim(),
      subtitle: projectForm.subtitle.trim(),
      colorId: projectForm.colorId || 'teal',
      dueDate: projectForm.dueDate || addDaysIso(todayIso, 21),
      linkedModule: projectForm.linkedModule || ''
    };
    updateWorkspace((prev) => ({ ...prev, projects: [...prev.projects, np] }));
    setProjectForm({ name: '', subtitle: '', colorId: 'teal', dueDate: addDaysIso(todayIso, 21), linkedModule: '' });
    setNewProjectModalOpen(false);
    notify(`사역 '${np.name}'이 생성되었습니다.`);
  };

  const handleDeleteProject = (projId) => {
    if (!window.confirm('이 사역(프로젝트)을 삭제할까요? 연결된 일정의 프로젝트 지정이 해제됩니다.')) return;
    updateWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projId),
      tasks: prev.tasks.map((t) => (t.projectId === projId ? { ...t, projectId: '' } : t))
    }));
    notify('사역이 삭제되었습니다.');
  };

  const handleCreateMember = (e) => {
    e.preventDefault();
    if (!memberForm.name.trim()) return notify('봉사자 이름을 입력해 주세요.');
    const nm = {
      id: uid('mem'),
      name: memberForm.name.trim(),
      role: memberForm.role.trim() || '봉사자',
      dailyHours: Math.max(0.5, Number(memberForm.dailyHours) || workspace.settings?.defaultDailyHours || 4),
      color: memberForm.color || '#0F766E'
    };
    updateWorkspace((prev) => ({ ...prev, members: [...prev.members, nm] }));
    setMemberForm({ name: '', role: '', dailyHours: workspace.settings?.defaultDailyHours || 4, color: '#0F766E' });
    setNewMemberModalOpen(false);
    notify(`봉사자 '${nm.name}'님이 등록되었습니다.`);
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return notify('일정 제목을 입력해 주세요.');
    const sDate = taskForm.startDate || todayIso;
    const eDate = taskForm.endDate && taskForm.endDate >= sDate ? taskForm.endDate : sDate;
    const nt = {
      id: uid('tsk'),
      title: taskForm.title.trim(),
      projectId: taskForm.projectId || (workspace.projects[0]?.id || ''),
      ownerId: taskForm.ownerId || (workspace.members[0]?.id || ''),
      startDate: sDate,
      endDate: eDate,
      hoursPerDay: Math.max(0.5, Number(taskForm.hoursPerDay) || 2),
      priority: taskForm.priority || 'medium',
      status: taskForm.status || 'todo',
      dependsOn: taskForm.dependsOn || '',
      linkedModule: taskForm.linkedModule || '',
      subtasks: [],
      memos: taskForm.notes.trim() ? [{ id: uid('mm'), text: taskForm.notes.trim(), author: authUser?.name || '담당자', at: todayIso }] : []
    };
    updateWorkspace((prev) => ({ ...prev, tasks: [...prev.tasks, nt] }));
    setTaskForm({
      title: '',
      projectId: nt.projectId,
      ownerId: nt.ownerId,
      startDate: todayIso,
      endDate: addDaysIso(todayIso, 3),
      hoursPerDay: 2,
      priority: 'medium',
      status: 'todo',
      dependsOn: '',
      linkedModule: '',
      notes: ''
    });
    setNewTaskModalOpen(false);
    notify(`일정 '${nt.title}'이 등록되었습니다.`);
  };

  const handleToggleTaskDone = (taskId) => {
    updateWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextDone = t.status !== 'done';
        return {
          ...t,
          status: nextDone ? 'done' : 'in_progress',
          completedAt: nextDone ? todayIso : ''
        };
      })
    }));
  };

  const handleChangeTaskStatus = (taskId, nextStatus) => {
    updateWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status: nextStatus, completedAt: nextStatus === 'done' ? todayIso : '' } : t))
    }));
  };

  const handleReassignTask = (taskId, newOwnerId) => {
    const newMem = memberMap[newOwnerId];
    const tk = (workspace.tasks || []).find((t) => t.id === taskId);
    updateWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ownerId: newOwnerId } : t))
    }));
    if (tk && newMem) notify(`'${tk.title}' 일정을 ${newMem.name}님에게 인계했습니다.`);
  };

  const handleOpenImportRegisteredUsers = async () => {
    setImportUsersModalOpen(true);
    setLoadingUsers(true);
    const list = await fetchRegisteredChurchMembers();
    setRegisteredUsers(list);
    setLoadingUsers(false);
  };

  const handleAddImportedUser = (u) => {
    const exists = (workspace.members || []).some((m) => m.name === u.name);
    if (exists) return notify(`'${u.name}'님은 이미 등록되어 있습니다.`);
    const palette = ['#0F766E', '#2563EB', '#D97706', '#7C3AED', '#E11D48', '#0284C7'];
    const nm = {
      id: uid('mem'),
      name: u.name,
      role: u.role || '봉사자',
      dailyHours: workspace.settings?.defaultDailyHours || 4,
      color: palette[(workspace.members || []).length % palette.length]
    };
    updateWorkspace((prev) => ({ ...prev, members: [...prev.members, nm] }));
    notify(`교인 '${u.name}'님을 팀에 추가했습니다.`);
  };

  // 사용자가 명시적으로 클릭할 때만 해성교회 실제 페이지들과 1:1 매핑된 빈 사역 그룹 생성 (목업 일정 0개!)
  const handleLinkHaesungCoreDepts = () => {
    const coreLinks = [
      { name: '주일 예배·방송', subtitle: '예배 자막·송출 및 주보 연동', colorId: 'sky', linkedModule: 'haesungWorshipLive' },
      { name: '교회학교·유치부', subtitle: '교회학교 허브·알림장 연동', colorId: 'teal', linkedModule: 'haesungNextGen' },
      { name: '찬양·뮤직 사역', subtitle: '뮤직·VJ 스튜디오 연동', colorId: 'lilac', linkedModule: 'haesungMusicStudio' },
      { name: '행정·행사 운영', subtitle: '회의록·초청장 연동', colorId: 'amber', linkedModule: 'haesungAdminHub' }
    ];
    const existingNames = new Set((workspace.projects || []).map((p) => p.name));
    const toAdd = coreLinks
      .filter((c) => !existingNames.has(c.name))
      .map((c) => ({ ...c, id: uid('prj'), dueDate: addDaysIso(todayIso, 30) }));
    if (toAdd.length === 0) return notify('해성교회 기본 사역 부서가 이미 모두 연결되어 있습니다.');
    updateWorkspace((prev) => ({ ...prev, projects: [...prev.projects, ...toAdd] }));
    notify(`해성교회 ${toAdd.length}개 사역 부서가 실제 페이지와 연결되었습니다.`);
  };

  const handlePublishShare = async () => {
    setShareBusy(true);
    const res = await publishScheduleShareLink(workspace);
    setShareBusy(false);
    if (!res.ok) return notify(`공유 링크 생성 실패: ${res.reason}`);
    setShareUrlResult(res.url);
    try {
      await navigator.clipboard.writeText(res.url);
      notify('공유 링크가 클립보드에 복사되었습니다!');
    } catch (_) {
      notify('공유 링크가 생성되었습니다.');
    }
  };

  const handleNavigateHaesungPage = (screenId) => {
    if (!screenId || standalone) return;
    if (typeof setActiveScreen === 'function') {
      setActiveScreen(screenId);
    }
  };

  const handleImportJsonFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed && Array.isArray(parsed.projects) && Array.isArray(parsed.tasks)) {
          updateWorkspace({ ...createEmptyScheduleWorkspace(), ...parsed });
          notify('일정 백업 파일(.json)을 불러왔습니다.');
        } else {
          notify('올바른 해성교회 일정 백업 파일이 아닙니다.');
        }
      } catch (_) {
        notify('JSON 파싱에 실패했습니다.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // =====================================================================
  // 5. 테마 스타일 토큰 (라이트: 해성교회 웜 아이보리+틸 / 다크: Evenload 미드나잇)
  // =====================================================================
  const th = {
    root: isDark ? 'bg-[#0E1117] text-[#F1F5F9]' : 'bg-[#FAF9F6] text-[#182221]',
    rail: isDark ? 'bg-[#121621] border-white/[0.08]' : 'bg-[#F4F2EC] border-[#E4E0D5]',
    surface: isDark ? 'bg-[#161B26] border-white/[0.08]' : 'bg-white border-[#E5E1D8]',
    surfaceSub: isDark ? 'bg-[#1C2230] border-white/[0.08]' : 'bg-[#F7F5EF] border-[#E8E4DC]',
    border: isDark ? 'border-white/[0.08]' : 'border-[#E5E1D8]',
    muted: isDark ? 'text-[#8B95A8]' : 'text-[#64706D]',
    input: isDark
      ? 'bg-[#0F131C] border-white/[0.11] text-white placeholder:text-slate-500'
      : 'bg-[#FAF9F6] border-[#DDD8CE] text-[#182221] placeholder:text-stone-400',
    btnGhost: isDark
      ? 'bg-white/[0.05] hover:bg-white/[0.10] border-white/[0.09] text-slate-200'
      : 'bg-white hover:bg-[#F3F0E9] border-[#E2DDD3] text-[#283533]',
    accentHex: isDark ? accent.accentDark : accent.accentLight
  };

  const navItems = [
    { id: 'timeline', label: '타임라인', icon: Calendar },
    { id: 'projects', label: '사역·프로젝트', icon: Layers },
    { id: 'tasks', label: '할 일', icon: ClipboardList },
    { id: 'team', label: '봉사자·팀', icon: Users },
    { id: 'settings', label: '설정·공유', icon: SlidersHorizontal }
  ];

  // 검색 결과 (Ctrl+K)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        tasks: (workspace.tasks || []).slice(0, 5),
        projects: (workspace.projects || []).slice(0, 4),
        modules: HAESUNG_MODULES.slice(0, 6)
      };
    }
    return {
      tasks: (workspace.tasks || []).filter((t) => t.title.toLowerCase().includes(q)).slice(0, 8),
      projects: (workspace.projects || []).filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6),
      modules: HAESUNG_MODULES.filter((m) => m.label.toLowerCase().includes(q) || m.group.toLowerCase().includes(q)).slice(0, 6)
    };
  }, [searchQuery, workspace.tasks, workspace.projects]);

  const isEmptyWorkspace = (workspace.projects || []).length === 0 && (workspace.tasks || []).length === 0 && (workspace.members || []).length === 0;

  // =====================================================================
  // 6. 렌더링
  // =====================================================================
  return (
    <div className={`h-[100dvh] w-full flex overflow-hidden font-sans antialiased select-none ${th.root}`}>
      <input ref={jsonImportRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportJsonFile} />

      {/* 토스트 알림 */}
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[160] px-4 py-2 rounded-full bg-[#111827] text-white border border-white/15 text-[12px] font-bold shadow-2xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* ============================================================= */}
      {/* 좌측 데스크톱 전용 워크스페이스 레일 (Evenload 스타일 + 해성교회 연동) */}
      {/* ============================================================= */}
      <aside className={`hidden lg:flex w-[236px] shrink-0 border-r flex-col overflow-hidden ${th.rail}`}>
        {/* 워크스페이스 브랜드 헤더 */}
        <div className={`px-4 pt-4 pb-3 border-b flex items-center justify-between gap-2 ${th.border}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              style={{ backgroundColor: accent.pillBg, color: accent.pillText }}
              className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-[13px] shrink-0 shadow-sm"
            >
              해성
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-black truncate leading-tight">
                {workspace.settings?.workspaceName || '해성교회 일정 허브'}
              </div>
              <div className={`text-[10.5px] font-medium truncate ${th.muted}`}>
                {standalone ? '공유 열람 전용' : syncState === 'synced' ? '실시간 클라우드 동기화' : syncState === 'saving' ? '동기화 중...' : '로컬 저장'}
              </div>
            </div>
          </div>
          {!standalone && typeof onBack === 'function' && (
            <button
              type="button"
              onClick={onBack}
              title="이전 화면"
              className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${th.btnGhost}`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 5대 핵심 뷰 내비게이션 */}
        <nav className="p-2.5 space-y-0.5">
          {navItems.map((item) => {
            const IC = item.icon;
            const act = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full h-9 px-3 rounded-xl text-[12.5px] font-bold flex items-center justify-between cursor-pointer transition-colors ${
                  act
                    ? isDark
                      ? 'bg-white/[0.09] text-white'
                      : 'bg-white text-[#0F766E] shadow-xs border border-[#E5E1D8]'
                    : `${th.muted} hover:bg-black/[0.04] dark:hover:bg-white/[0.04]`
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <IC className="w-4 h-4 shrink-0" style={act ? { color: th.accentHex } : undefined} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'tasks' && summaryStats.open.length > 0 && (
                  <span className={`text-[10.5px] font-mono font-bold ${th.muted}`}>{summaryStats.open.length}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* 사역·프로젝트 진행률 링 목록 (Evenload 시그니처) */}
        <div className={`flex-1 min-h-0 overflow-y-auto px-3 py-2 border-t ${th.border} space-y-1.5`}>
          <div className="flex items-center justify-between px-1 pt-1 pb-1">
            <span className={`text-[10.5px] font-extrabold tracking-wide uppercase ${th.muted}`}>사역 현황</span>
            {!standalone && (
              <button
                type="button"
                onClick={() => setNewProjectModalOpen(true)}
                className={`w-5 h-5 rounded-md flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer ${th.muted}`}
                title="새 사역 추가"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {projectStats.length === 0 ? (
            <div className={`px-2 py-3 rounded-xl text-[11px] leading-relaxed ${th.muted}`}>
              등록된 사역이 없습니다. <b className="font-bold">+</b> 버튼으로 첫 사역을 추가하세요.
            </div>
          ) : (
            projectStats.map(({ proj, pct, lateCnt, swatch }) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => {
                  setFilterProjectId((cur) => (cur === proj.id ? 'all' : proj.id));
                  setActiveTab('timeline');
                }}
                className={`w-full px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                  filterProjectId === proj.id
                    ? isDark
                      ? 'bg-white/[0.08] text-white'
                      : 'bg-white text-[#182221] shadow-2xs'
                    : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <ProgressRingSvg
                    pct={pct}
                    color={isDark ? swatch.barDark : swatch.barLight}
                    track={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)'}
                    size={16}
                  />
                  <span className="text-[12px] font-semibold truncate">{proj.name}</span>
                </span>
                {lateCnt > 0 ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-mono text-[10px] font-black shrink-0">
                    {lateCnt}
                  </span>
                ) : (
                  <span className={`font-mono text-[10.5px] font-bold shrink-0 ${th.muted}`}>{pct}%</span>
                )}
              </button>
            ))
          )}
        </div>

        {/* 해성교회 전체 페이지 유기적 바로가기 */}
        {!standalone && (
          <div className={`p-3 border-t space-y-1.5 ${th.border}`}>
            <div className={`text-[10px] font-extrabold px-1 ${th.muted}`}>해성교회 연동 페이지</div>
            <div className="grid grid-cols-2 gap-1">
              {HAESUNG_MODULES.slice(0, 6).map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleNavigateHaesungPage(mod.id)}
                  className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-bold truncate text-left cursor-pointer transition-colors ${th.btnGhost}`}
                  title={`${mod.label} 페이지로 이동`}
                >
                  {mod.short}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* ============================================================= */}
      {/* 우측 메인 콘텐츠 영역 (모바일 · 태블릿 · PC 100% 반응형) */}
      {/* ============================================================= */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* 상단 헤더 바 */}
        <header className={`shrink-0 px-3 sm:px-6 pt-3 pb-2.5 border-b space-y-2.5 ${th.border}`}>
          <div className="flex items-center justify-between gap-2">
            {/* 좌측: 모바일 사이드바 버튼 + 오늘 날짜 & 실시간 상태 */}
            <div className="flex items-center gap-2.5 min-w-0">
              {!standalone && typeof setIsSidebarOpen === 'function' && (
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(true)}
                  className={`lg:hidden w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer ${th.btnGhost}`}
                  aria-label="전체 메뉴"
                >
                  <Menu className="w-4 h-4" />
                </button>
              )}
              <div className="min-w-0">
                <h1 className="text-[16px] sm:text-[20px] font-black tracking-tight truncate">
                  {activeTab === 'timeline'
                    ? formatKorHeaderDate(todayIso)
                    : activeTab === 'projects'
                    ? '사역 · 프로젝트'
                    : activeTab === 'tasks'
                    ? '할 일 · 보드'
                    : activeTab === 'team'
                    ? '봉사자 · 팀 가동률'
                    : '설정 · 실시간 공유'}
                </h1>
                <p className={`text-[11px] sm:text-[12px] font-medium truncate ${summaryStats.late.length > 0 || summaryStats.overEntries.length > 0 ? 'text-amber-500 dark:text-amber-400' : th.muted}`}>
                  {summaryStats.late.length > 0 || summaryStats.overEntries.length > 0
                    ? [
                        summaryStats.late.length > 0 ? `지연 일정 ${summaryStats.late.length}건` : '',
                        summaryStats.overEntries.length > 0 ? `초과 배정 봉사자 ${summaryStats.overEntries.length}명` : ''
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : (workspace.tasks || []).length > 0
                    ? `진행·대기 ${summaryStats.open.length}건 · 완료 ${summaryStats.done.length}건`
                    : '해성교회 사역과 봉사자 일정을 한곳에서 연결 관리합니다'}
                </p>
              </div>
            </div>

            {/* 우측: 검색(Ctrl K) · 알림 · 다크/라이트 · 공유 · + 새 일정 */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSearchModalOpen(true)}
                className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${th.btnGhost}`}
                title="검색 및 해성교회 페이지 이동 (Ctrl+K)"
              >
                <IconSearchSvg className="w-3.5 h-3.5 opacity-75" />
                <span className="hidden md:inline">검색</span>
                <kbd className="hidden xl:inline px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[9.5px] opacity-75">Ctrl K</kbd>
              </button>

              {/* 알림 벨 */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAlertsOpen((v) => !v)}
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer relative ${th.btnGhost}`}
                  title="지연 및 초과 배정 알림"
                >
                  <IconBellSvg className="w-4 h-4" />
                  {(summaryStats.late.length + summaryStats.overEntries.length) > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-black flex items-center justify-center">
                      {summaryStats.late.length + summaryStats.overEntries.length}
                    </span>
                  )}
                </button>

                {alertsOpen && (
                  <div className={`absolute right-0 top-10 w-[290px] max-w-[88vw] rounded-2xl border shadow-2xl p-3 z-50 space-y-2 ${th.surface}`}>
                    <div className="flex items-center justify-between text-[12px] font-black">
                      <span>실시간 일정 알림</span>
                      <button type="button" onClick={() => setAlertsOpen(false)} className="opacity-60 hover:opacity-100 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                    </div>
                    {summaryStats.late.length === 0 && summaryStats.overEntries.length === 0 ? (
                      <div className={`py-4 text-center text-[11.5px] ${th.muted}`}>지연되거나 초과 배정된 일정이 없습니다.</div>
                    ) : (
                      <div className="space-y-1.5 max-h-60 overflow-y-auto">
                        {summaryStats.late.map((tk) => (
                          <button
                            key={tk.id}
                            type="button"
                            onClick={() => { setSelectedTaskId(tk.id); setAlertsOpen(false); }}
                            className="w-full p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-left cursor-pointer"
                          >
                            <div className="text-[11.5px] font-bold text-rose-500 dark:text-rose-300 truncate">{tk.title}</div>
                            <div className={`text-[10px] ${th.muted}`}>{getTaskDueInfo(tk, todayIso).label}</div>
                          </button>
                        ))}
                        {summaryStats.overEntries.map(([mId, days]) => (
                          <button
                            key={mId}
                            type="button"
                            onClick={() => { setActiveTab('team'); setAlertsOpen(false); }}
                            className="w-full p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-left cursor-pointer"
                          >
                            <div className="text-[11.5px] font-bold text-amber-600 dark:text-amber-300">
                              {memberMap[mId]?.name || '봉사자'}님 초과 배정 ({days}일)
                            </div>
                            <div className={`text-[10px] ${th.muted}`}>팀 탭에서 1클릭으로 업무를 인계할 수 있습니다.</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDarkOverride(!isDark)}
                className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${th.btnGhost}`}
                title={isDark ? '해성 라이트 모드로 전환' : '미드나잇 다크 모드로 전환'}
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-[#0F766E]" />}
              </button>

              {!standalone && (
                <>
                  <button
                    type="button"
                    onClick={() => { setShareModalOpen(true); setShareUrlResult(''); }}
                    className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${th.btnGhost}`}
                    title="공유 링크 · 캘린더 내보내기"
                  >
                    <Globe className="w-3.5 h-3.5" style={{ color: th.accentHex }} />
                    <span className="hidden sm:inline">공유</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTaskForm((prev) => ({
                        ...prev,
                        projectId: prev.projectId || (workspace.projects[0]?.id || ''),
                        ownerId: prev.ownerId || (workspace.members[0]?.id || '')
                      }));
                      setNewTaskModalOpen(true);
                    }}
                    style={isDark ? { backgroundColor: '#F8FAFC', color: '#0F172A' } : { backgroundColor: accent.accentLight, color: '#FFFFFF' }}
                    className="h-8 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer shadow-sm whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>새 일정</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 모바일·태블릿 상단 세그먼트 필 탭 (캡쳐 IMG_5077~5082 상단 내비게이션 그대로!) */}
          <div className="flex lg:hidden items-center gap-1 overflow-x-auto no-sb pb-0.5">
            {navItems.map((item) => {
              const act = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  style={act ? { backgroundColor: accent.pillBg, color: accent.pillText } : undefined}
                  className={`h-8 px-3.5 rounded-full text-[12px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                    act ? 'shadow-sm' : `${th.muted} bg-black/[0.04] dark:bg-white/[0.06]`
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* 의존성 연쇄 이동 프롬프트 바 (IMG_5079 재현!) */}
        {cascadePrompt && (
          <div className={`shrink-0 mx-3 sm:mx-6 mt-2.5 px-3.5 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[12px] ${th.surface}`}>
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: th.accentHex }} />
              <span className="font-semibold truncate">
                <b>{cascadePrompt.movedTask.title}</b> 일정이 {formatKorShortDate(cascadePrompt.movedTask.startDate)}~{formatKorShortDate(cascadePrompt.movedTask.endDate)}로 이동했습니다.
                연결된 후속 일정 <b>{cascadePrompt.followers.map((f) => f.title).join(', ')}</b>도 함께 이동할까요?
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={applyCascadeMove}
                style={{ backgroundColor: accent.pillBg, color: accent.pillText }}
                className="h-7 px-3 rounded-lg text-[11px] font-black cursor-pointer"
              >
                후속 일정도 함께 이동
              </button>
              <button
                type="button"
                onClick={handleUndoLast}
                className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${th.btnGhost}`}
              >
                <RotateCcw className="w-3 h-3" /> 실행취소
              </button>
              <button type="button" onClick={() => setCascadePrompt(null)} className={`p-1 cursor-pointer ${th.muted}`}><X className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        )}

        {/* 스크롤 본문 영역 */}
        <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 space-y-4">
          {/* =========================================================== */}
          {/* 빈 워크스페이스 안내 (목업 데이터 0% — 깔끔한 실사용 시작 화면) */}
          {/* =========================================================== */}
          {isEmptyWorkspace && activeTab !== 'settings' && (
            <div className={`rounded-2xl border p-6 sm:p-8 max-w-3xl mx-auto my-4 space-y-5 ${th.surface}`}>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: th.accentHex }}>
                  <Calendar className="w-3.5 h-3.5" /> 해성교회 통합 일정 워크스페이스
                </div>
                <h2 className="text-[19px] sm:text-[22px] font-black tracking-tight">
                  실제 사역과 봉사자를 등록하고 바로 시작하세요
                </h2>
                <p className={`text-[13px] leading-relaxed ${th.muted}`}>
                  가상 예시 데이터 없이 깔끔하게 시작합니다. 사역 부서를 해성교회 각 페이지(교회학교·유치부·주보·예배송출·찬양·행정)와 연결하면
                  타임라인 간트, 칸반 보드, 봉사자 가동률 히트맵, 공유 링크가 실시간으로 연동됩니다.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setNewProjectModalOpen(true)}
                  className={`p-4 rounded-xl border text-left space-y-1 cursor-pointer transition-colors ${th.surfaceSub} hover:border-teal-500/60`}
                >
                  <div className="text-[13px] font-black flex items-center gap-1.5">
                    <FolderPlus className="w-4 h-4" style={{ color: th.accentHex }} /> 1. 첫 사역 만들기
                  </div>
                  <p className={`text-[11.5px] ${th.muted}`}>예배·교육·행사 프로젝트를 만들고 담당 페이지 연결</p>
                </button>

                <button
                  type="button"
                  onClick={() => setNewMemberModalOpen(true)}
                  className={`p-4 rounded-xl border text-left space-y-1 cursor-pointer transition-colors ${th.surfaceSub} hover:border-teal-500/60`}
                >
                  <div className="text-[13px] font-black flex items-center gap-1.5">
                    <Users className="w-4 h-4" style={{ color: th.accentHex }} /> 2. 봉사자 등록
                  </div>
                  <p className={`text-[11.5px] ${th.muted}`}>일일 봉사 여력을 설정해 초과 배정을 자동 감지</p>
                </button>

                <button
                  type="button"
                  onClick={() => setNewTaskModalOpen(true)}
                  className={`p-4 rounded-xl border text-left space-y-1 cursor-pointer transition-colors ${th.surfaceSub} hover:border-teal-500/60`}
                >
                  <div className="text-[13px] font-black flex items-center gap-1.5">
                    <Plus className="w-4 h-4" style={{ color: th.accentHex }} /> 3. 첫 일정 등록
                  </div>
                  <p className={`text-[11.5px] ${th.muted}`}>타임라인에서 드래그로 날짜·기간·인계를 즉시 조정</p>
                </button>
              </div>

              {!standalone && (
                <div className={`pt-4 border-t flex flex-wrap items-center gap-2 ${th.border}`}>
                  <button
                    type="button"
                    onClick={handleLinkHaesungCoreDepts}
                    style={{ backgroundColor: accent.pillBg, color: accent.pillText }}
                    className="h-9 px-4 rounded-xl text-[12px] font-black cursor-pointer"
                  >
                    해성교회 4대 기본 사역 부서 연결하기
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenImportRegisteredUsers}
                    className={`h-9 px-3.5 rounded-xl border text-[12px] font-bold cursor-pointer ${th.btnGhost}`}
                  >
                    등록 교인 명단에서 봉사자 불러오기
                  </button>
                  <button
                    type="button"
                    onClick={() => jsonImportRef.current?.click()}
                    className={`h-9 px-3.5 rounded-xl border text-[12px] font-bold cursor-pointer ${th.btnGhost}`}
                  >
                    백업 JSON 불러오기
                  </button>
                </div>
              )}
            </div>
          )}

          {/* =========================================================== */}
          {/* VIEW 1: 타임라인 (Gantt + Daily Capacity Stacked Chart + Open Tasks + Next 5 Days + Due Date Table) */}
          {/* =========================================================== */}
          {activeTab === 'timeline' && !isEmptyWorkspace && (
            <>
              {/* 1-A. 인터랙티브 타임라인 간트 + 일별 팀 여력 스택 차트 카드 */}
              <section className={`rounded-2xl border overflow-hidden ${th.surface}`}>
                {/* 툴바 */}
                <div className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${th.border}`}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[13.5px] font-black">타임라인</span>
                    <div className={`inline-flex items-center rounded-lg border overflow-hidden text-[11.5px] font-bold ${th.surfaceSub}`}>
                      <button
                        type="button"
                        onClick={() => setTimelineStartIso((d) => addDaysIso(d, -7))}
                        className="h-7 px-2 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        title="이전 주"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 font-mono text-[11px] whitespace-nowrap">
                        {formatKorShortDate(timelineDates[0]?.iso)} – {formatKorShortDate(timelineDates[timelineDates.length - 1]?.iso)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTimelineStartIso((d) => addDaysIso(d, 7))}
                        className="h-7 px-2 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        title="다음 주"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTimelineStartIso(addDaysIso(getStartOfWeekIso(todayIso, workspace.settings?.weekStartsOn || 0), -3))}
                      className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${th.btnGhost}`}
                    >
                      오늘
                    </button>
                    {filterProjectId !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setFilterProjectId('all')}
                        className="h-7 px-2.5 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{projectMap[filterProjectId]?.name}</span>
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <select
                      value={filterOwnerId}
                      onChange={(e) => setFilterOwnerId(e.target.value)}
                      className={`h-7 px-2 rounded-lg border text-[11px] font-bold outline-none cursor-pointer ${th.input}`}
                    >
                      <option value="all">전체 봉사자</option>
                      {(workspace.members || []).map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>

                    <div className={`inline-flex p-0.5 rounded-lg border text-[11px] font-bold ${th.surfaceSub}`}>
                      <button
                        type="button"
                        onClick={() => setTimelineGroupBy('projects')}
                        className={`h-6 px-2.5 rounded-md cursor-pointer ${timelineGroupBy === 'projects' ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-[#0F766E] shadow-2xs') : th.muted}`}
                      >
                        사역별
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimelineGroupBy('people')}
                        className={`h-6 px-2.5 rounded-md cursor-pointer ${timelineGroupBy === 'people' ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-[#0F766E] shadow-2xs') : th.muted}`}
                      >
                        봉사자별
                      </button>
                    </div>

                    <div className={`inline-flex p-0.5 rounded-lg border text-[11px] font-mono font-bold ${th.surfaceSub}`}>
                      {[
                        { d: 14, lbl: '2주' },
                        { d: 28, lbl: '4주' },
                        { d: 84, lbl: '12주' }
                      ].map((zm) => (
                        <button
                          key={zm.d}
                          type="button"
                          onClick={() => setTimelineZoom(zm.d)}
                          className={`h-6 px-2 rounded-md cursor-pointer ${timelineZoom === zm.d ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-[#0F766E] shadow-2xs') : th.muted}`}
                        >
                          {zm.lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 간트 그리드 + 하단 팀 일별 여력 스택 차트 (단일 가로 스크롤 축으로 완벽 정렬!) */}
                <div className="overflow-x-auto">
                  <div style={{ minWidth: `${210 + timelineDates.length * dayColPx}px` }}>
                    {/* 날짜 눈금 헤더 */}
                    <div className={`flex border-b ${th.border}`}>
                      <div className={`w-[210px] shrink-0 px-4 py-2 text-[10.5px] font-extrabold uppercase tracking-wide ${th.muted}`}>
                        {timelineGroupBy === 'projects' ? '사역 · 마감일' : '봉사자 · 일일 여력'}
                      </div>
                      <div className="flex relative">
                        {timelineDates.map((d, idx) => {
                          const isTd = d.iso === todayIso;
                          const showMonth = idx === 0 || d.day === 1 || d.dow === (workspace.settings?.weekStartsOn || 0);
                          return (
                            <div
                              key={d.iso}
                              style={{ width: `${dayColPx}px` }}
                              onMouseEnter={() => setHoveredDayIso(d.iso)}
                              onMouseLeave={() => setHoveredDayIso(null)}
                              className={`shrink-0 py-1.5 text-center border-l ${isDark ? 'border-white/[0.04]' : 'border-stone-200/70'} ${d.isSunday ? (isDark ? 'bg-white/[0.025]' : 'bg-amber-50/50') : ''}`}
                            >
                              <div className={`text-[9px] font-mono leading-none h-3 ${th.muted}`}>
                                {showMonth ? `${d.month}/${d.day}` : ''}
                              </div>
                              <div className="mt-1 flex justify-center">
                                <span
                                  style={isTd ? { backgroundColor: isDark ? '#F8FAFC' : accent.accentLight, color: isDark ? '#0F172A' : '#FFFFFF' } : undefined}
                                  className={`w-5 h-5 rounded-full text-[10.5px] font-mono font-bold inline-flex items-center justify-center ${
                                    isTd ? 'shadow-sm' : d.isSunday ? 'text-rose-500 dark:text-rose-400' : th.muted
                                  }`}
                                >
                                  {d.day}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 행 목록 (사역별 OR 봉사자별) */}
                    {(() => {
                      const rows =
                        timelineGroupBy === 'projects'
                          ? projectStats
                              .filter((ps) => filterProjectId === 'all' || ps.proj.id === filterProjectId)
                              .map((ps) => ({
                                id: ps.proj.id,
                                title: ps.proj.name,
                                sub: `${ps.proj.dueDate ? `${formatKorShortDate(ps.proj.dueDate)} 마감` : '기한 미정'} · ${ps.doneCnt}/${ps.pTasks.length} 완료`,
                                badge: ps.health !== '정상' ? ps.health : '',
                                dotColor: isDark ? ps.swatch.barDark : ps.swatch.barLight,
                                linkedModule: ps.proj.linkedModule,
                                tasks: (workspace.tasks || []).filter(
                                  (t) => t.projectId === ps.proj.id && (filterOwnerId === 'all' || t.ownerId === filterOwnerId)
                                )
                              }))
                          : (workspace.members || [])
                              .filter((m) => filterOwnerId === 'all' || m.id === filterOwnerId)
                              .map((m) => ({
                                id: m.id,
                                title: m.name,
                                sub: `${m.role || '봉사자'} · ${m.dailyHours || workspace.settings?.defaultDailyHours || 4}h/일`,
                                badge: heatAnalytics.overloadedMemberDays[m.id] ? `${heatAnalytics.overloadedMemberDays[m.id]}일 초과` : '',
                                dotColor: m.color || '#0F766E',
                                memberObj: m,
                                tasks: (workspace.tasks || []).filter(
                                  (t) => t.ownerId === m.id && (filterProjectId === 'all' || t.projectId === filterProjectId)
                                )
                              }));

                      // 프로젝트 미지정 일정도 누락 없이 표시
                      if (timelineGroupBy === 'projects' && filterProjectId === 'all') {
                        const unassigned = (workspace.tasks || []).filter(
                          (t) => !t.projectId && (filterOwnerId === 'all' || t.ownerId === filterOwnerId)
                        );
                        if (unassigned.length > 0) {
                          rows.push({
                            id: '__unassigned__',
                            title: '일반 일정',
                            sub: `${unassigned.length}건`,
                            badge: '',
                            dotColor: '#64748B',
                            tasks: unassigned
                          });
                        }
                      }

                      const todayIdx = timelineDates.findIndex((d) => d.iso === todayIso);
                      const gridW = timelineDates.length * dayColPx;

                      return rows.length === 0 ? (
                        <div className={`py-10 text-center text-[12.5px] ${th.muted}`}>
                          표시할 일정이 없습니다. 상단 <b>+ 새 일정</b> 버튼으로 추가해 보세요.
                        </div>
                      ) : (
                        rows.map((row) => {
                          const rowH = Math.max(54, row.tasks.length * 32 + 16);
                          return (
                            <div key={row.id} className={`flex border-b ${th.border}`}>
                              {/* 좌측 행 라벨 */}
                              <div className="w-[210px] shrink-0 px-4 py-3 flex flex-col justify-start gap-0.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  {row.memberObj ? (
                                    <MemberBadge member={row.memberObj} size="sm" />
                                  ) : (
                                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: row.dotColor }} />
                                  )}
                                  <span className="text-[12.5px] font-extrabold truncate">{row.title}</span>
                                </div>
                                <div className={`text-[10.5px] pl-4.5 ${th.muted}`}>{row.sub}</div>
                                <div className="flex items-center gap-1.5 pl-4.5 mt-0.5">
                                  {row.badge && (
                                    <span className={`text-[10px] font-black ${row.badge.includes('지연') || row.badge.includes('초과') ? 'text-rose-500 dark:text-rose-400' : 'text-amber-500'}`}>
                                      {row.badge}
                                    </span>
                                  )}
                                  {row.linkedModule && !standalone && HAESUNG_MODULE_MAP[row.linkedModule] && (
                                    <button
                                      type="button"
                                      onClick={() => handleNavigateHaesungPage(row.linkedModule)}
                                      className="text-[10px] font-bold text-teal-600 dark:text-teal-300 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <span>{HAESUNG_MODULE_MAP[row.linkedModule].short}</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* 우측 간트 바 트랙 */}
                              <div className="relative" style={{ width: `${gridW}px`, height: `${rowH}px` }}>
                                {/* 세로 날짜 격자 */}
                                <div className="absolute inset-0 flex pointer-events-none">
                                  {timelineDates.map((d) => (
                                    <div
                                      key={d.iso}
                                      style={{ width: `${dayColPx}px` }}
                                      className={`h-full border-l ${isDark ? 'border-white/[0.035]' : 'border-stone-200/60'} ${d.isSunday ? (isDark ? 'bg-white/[0.018]' : 'bg-amber-50/40') : ''}`}
                                    />
                                  ))}
                                </div>

                                {/* 오늘 기준 수직선 */}
                                {todayIdx >= 0 && (
                                  <div
                                    style={{ left: `${todayIdx * dayColPx + dayColPx / 2}px` }}
                                    className={`absolute top-0 bottom-0 w-[1.5px] z-[5] pointer-events-none ${isDark ? 'bg-white/60' : 'bg-[#0F766E]/60'}`}
                                  />
                                )}

                                {/* 각 태스크 바 */}
                                {row.tasks.map((tk, tIdx) => {
                                  const effStart = dragPreview?.taskId === tk.id ? dragPreview.startDate : tk.startDate;
                                  const effEnd = dragPreview?.taskId === tk.id ? dragPreview.endDate : tk.endDate;
                                  const startOff = diffDaysIso(timelineDates[0].iso, effStart);
                                  const span = Math.max(1, diffDaysIso(effStart, effEnd) + 1);
                                  if (startOff + span < 0 || startOff > timelineDates.length) return null;

                                  const leftPx = startOff * dayColPx + 2;
                                  const widthPx = Math.max(dayColPx - 4, span * dayColPx - 4);
                                  const topPx = 8 + tIdx * 32;
                                  const pObj = projectMap[tk.projectId];
                                  const sw = PROJECT_COLOR_SWATCHES.find((s) => s.id === pObj?.colorId) || PROJECT_COLOR_SWATCHES[0];
                                  const owner = memberMap[tk.ownerId];
                                  const prog = getTaskProgress(tk);
                                  const due = getTaskDueInfo(tk, todayIso);
                                  const isDone = tk.status === 'done';
                                  const barBg = isDone
                                    ? isDark
                                      ? 'rgba(255,255,255,0.06)'
                                      : 'rgba(15,23,42,0.05)'
                                    : isDark
                                    ? sw.barDark
                                    : sw.barLight;
                                  const barText = isDone ? (isDark ? '#CBD5E1' : '#475569') : isDark ? sw.textOnBar : '#FFFFFF';

                                  return (
                                    <div
                                      key={tk.id}
                                      style={{
                                        left: `${leftPx}px`,
                                        top: `${topPx}px`,
                                        width: `${widthPx}px`,
                                        height: '26px',
                                        backgroundColor: barBg,
                                        color: barText,
                                        backgroundImage: isDone
                                          ? 'repeating-linear-gradient(-45deg, transparent, transparent 5px, rgba(148,163,184,0.16) 5px, rgba(148,163,184,0.16) 10px)'
                                          : undefined
                                      }}
                                      onPointerDown={(e) => startBarDrag(e, tk, 'move')}
                                      className={`group absolute z-10 rounded-full px-1.5 flex items-center justify-between gap-1.5 text-[11px] font-extrabold shadow-xs select-none touch-none ${
                                        standalone ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
                                      } ${isDone ? 'border border-white/15' : ''} ${dragPreview?.taskId === tk.id ? 'ring-2 ring-white shadow-lg z-20' : ''}`}
                                      title={`${tk.title} (${formatKorShortDate(effStart)} ~ ${formatKorShortDate(effEnd)} · ${tk.hoursPerDay}h/일)`}
                                    >
                                      {/* 좌측 리사이즈 핸들 */}
                                      {!standalone && (
                                        <span
                                          onPointerDown={(e) => startBarDrag(e, tk, 'resize-start')}
                                          className="absolute left-0 top-0 bottom-0 w-2.5 cursor-ew-resize rounded-l-full"
                                        />
                                      )}

                                      <div className="flex items-center gap-1.5 min-w-0">
                                        {owner && <MemberBadge member={owner} size="sm" />}
                                        <span className={`truncate ${isDone ? 'line-through opacity-80' : ''}`}>{tk.title}</span>
                                      </div>

                                      {prog.total > 0 && widthPx > 95 && (
                                        <span className="font-mono text-[10px] opacity-80 shrink-0 pr-1">
                                          {prog.done}/{prog.total}
                                        </span>
                                      )}

                                      {/* 우측 리사이즈 핸들 */}
                                      {!standalone && (
                                        <span
                                          onPointerDown={(e) => startBarDrag(e, tk, 'resize-end')}
                                          className="absolute right-0 top-0 bottom-0 w-2.5 cursor-ew-resize rounded-r-full"
                                        />
                                      )}

                                      {/* 지연 라벨 (바 오른쪽 바깥 표시 — IMG_5079 재현!) */}
                                      {due.isLate && (
                                        <span
                                          style={{ left: `${widthPx + 6}px` }}
                                          className="absolute top-1 text-[10px] font-extrabold text-rose-500 dark:text-rose-400 whitespace-nowrap pointer-events-none"
                                        >
                                          {due.label}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })
                      );
                    })()}

                    {/* 하단 일별 팀 배정 시간 스택 바 차트 (IMG_5077 / IMG_5079 정교 재현!) */}
                    <div className={`flex items-end py-3 ${isDark ? 'bg-[#121621]/60' : 'bg-[#FAF9F6]'}`}>
                      <div className="w-[210px] shrink-0 px-4 space-y-0.5 self-center">
                        <div className="text-[11.5px] font-extrabold">일별 봉사 배정</div>
                        <div className={`text-[10.5px] font-mono ${th.muted}`}>
                          일일 정원 {analytics.teamDailyCap}h
                        </div>
                      </div>

                      <div className="relative flex items-end h-[64px]" style={{ width: `${timelineDates.length * dayColPx}px` }}>
                        {/* 정원 점선 기준선 */}
                        {analytics.teamDailyCap > 0 && (
                          <div
                            style={{ bottom: '44px' }}
                            className={`absolute left-0 right-0 border-t border-dashed pointer-events-none ${isDark ? 'border-white/20' : 'border-stone-400/60'}`}
                          />
                        )}
                        {timelineDates.map((d) => {
                          const dp = analytics.byDateProject[d.iso];
                          const maxRef = Math.max(analytics.teamDailyCap * 1.25, 8);
                          const entries = Object.entries(dp?.byProject || {});
                          const hasOver = (dp?.overMemberIds || []).length > 0;
                          return (
                            <div
                              key={d.iso}
                              style={{ width: `${dayColPx}px` }}
                              onMouseEnter={() => setHoveredDayIso(d.iso)}
                              onMouseLeave={() => setHoveredDayIso(null)}
                              className="shrink-0 h-full flex flex-col justify-end items-center px-[3px] relative cursor-pointer"
                            >
                              {hasOver && (
                                <span className="w-full h-[3px] rounded-full bg-rose-500 mb-0.5" />
                              )}
                              <div className="w-full flex flex-col-reverse gap-[1px] overflow-hidden rounded-t-sm">
                                {entries.map(([pId, hrs]) => {
                                  const sw = PROJECT_COLOR_SWATCHES.find((s) => s.id === projectMap[pId]?.colorId) || PROJECT_COLOR_SWATCHES[0];
                                  const hPx = Math.max(3, Math.min(54, Math.round((hrs / maxRef) * 54)));
                                  return (
                                    <div
                                      key={pId}
                                      style={{ height: `${hPx}px`, backgroundColor: isDark ? sw.barDark : sw.barLight }}
                                      className="w-full opacity-90"
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 차트 범례 + 마우스 호버 날짜 요약 */}
                    <div className={`px-4 py-2 border-t flex flex-wrap items-center justify-between gap-2 text-[10.5px] ${th.border} ${th.muted}`}>
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-teal-400" /> 사역별 배정시간</span>
                        <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> 개인 일일 여력 초과</span>
                        <span className="inline-flex items-center gap-1.5"><span className="w-4 border-t border-dashed border-current" /> 팀 일일 정원</span>
                      </div>
                      <div className="font-mono font-bold">
                        {hoveredDayIso && analytics.byDateProject[hoveredDayIso]
                          ? `${formatKorShortDate(hoveredDayIso)} · 총 ${analytics.byDateProject[hoveredDayIso].totalHours}h / ${analytics.teamDailyCap}h`
                          : '일정 바를 드래그해 이동하거나 양끝을 당겨 기간을 조절하세요'}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 1-B. 하단 2단 대시보드 카드 (Open Tasks 액센트 카드 + Next 5 Days 봉사자 여력 — IMG_5077/5079/5083!) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* 좌측: 진행·대기 일정 (Accent Color Signature Card!) */}
                <section
                  style={{
                    backgroundColor: isDark ? accent.openCardDark : accent.openCardLight,
                    color: isDark ? accent.openCardDarkText : '#102420'
                  }}
                  className="rounded-2xl p-5 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[12px] font-extrabold opacity-80">진행 · 대기 일정</div>
                      <div className="flex items-baseline gap-3 mt-1">
                        <span className="text-[42px] font-black font-mono leading-none tracking-tight">
                          {summaryStats.open.length}
                        </span>
                        <div className="text-[11.5px] font-bold leading-snug opacity-85">
                          <div>진행 중 {summaryStats.inProgress.length}</div>
                          <div>예정 {summaryStats.todo.length}</div>
                          <div>완료 {summaryStats.done.length}</div>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('tasks')}
                      className="px-2.5 py-1 rounded-lg bg-black/10 hover:bg-black/15 text-[11px] font-black cursor-pointer"
                    >
                      전체 보기 →
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-0.5">
                    {summaryStats.open.length === 0 ? (
                      <div className="py-6 text-center text-[12px] font-bold opacity-75">남은 일정이 모두 완료되었습니다.</div>
                    ) : (
                      summaryStats.open.slice(0, 7).map((tk) => {
                        const due = getTaskDueInfo(tk, todayIso);
                        return (
                          <div
                            key={tk.id}
                            className="px-3 py-2 rounded-xl bg-black/[0.07] hover:bg-black/[0.12] flex items-center justify-between gap-2 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => handleToggleTaskDone(tk.id)}
                                className="w-4 h-4 rounded-full border-2 border-current/60 hover:bg-current/20 shrink-0 cursor-pointer"
                                title="완료 처리"
                              />
                              <button
                                type="button"
                                onClick={() => setSelectedTaskId(tk.id)}
                                className="text-[12.5px] font-extrabold truncate text-left cursor-pointer"
                              >
                                {tk.title}
                              </button>
                            </div>
                            <span className={`text-[11px] font-mono font-black shrink-0 ${due.isLate ? 'underline' : 'opacity-80'}`}>
                              {due.label}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>

                {/* 우측: 향후 5일 봉사자 여력 (Next 5 days) */}
                <section className={`rounded-2xl border p-5 flex flex-col gap-3.5 ${th.surface}`}>
                  <div className="flex items-center justify-between">
                    <div className="text-[13.5px] font-black">향후 5일 봉사자 배정</div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('team')}
                      className={`text-[11.5px] font-mono font-bold hover:underline cursor-pointer ${th.muted}`}
                    >
                      {analytics.next5BookedTotal}/{analytics.next5CapTotal}h ↗
                    </button>
                  </div>

                  {analytics.memberNext5.length === 0 ? (
                    <div className={`py-8 text-center text-[12px] ${th.muted}`}>
                      등록된 봉사자가 없습니다. [봉사자·팀]에서 추가해 주세요.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {analytics.memberNext5.map(({ member, booked, capacity, overDays, ratio }) => {
                        const isOver = overDays > 0 || booked > capacity;
                        const barCol = isOver ? '#F43F5E' : ratio >= 0.85 ? '#F59E0B' : th.accentHex;
                        return (
                          <button
                            key={member.id}
                            type="button"
                            onClick={() => {
                              setSelectedHeatCell({ memberId: member.id, dateIso: todayIso });
                              setActiveTab('team');
                            }}
                            className="w-full text-left space-y-1.5 cursor-pointer group"
                          >
                            <div className="flex items-center justify-between gap-2 text-[12px]">
                              <div className="flex items-center gap-2 min-w-0">
                                <MemberBadge member={member} size="sm" />
                                <span className="font-bold truncate group-hover:underline">{member.name}</span>
                                {overDays > 0 && (
                                  <span className="text-[10.5px] font-bold text-rose-500 dark:text-rose-400">
                                    {overDays}일 초과
                                  </span>
                                )}
                              </div>
                              <span className={`font-mono text-[11px] font-bold shrink-0 ${isOver ? 'text-rose-500' : th.muted}`}>
                                {booked}/{capacity}h
                              </span>
                            </div>
                            <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/[0.08]' : 'bg-stone-200'}`}>
                              <div
                                style={{ width: `${Math.min(100, Math.round(ratio * 100))}%`, backgroundColor: barCol }}
                                className="h-full rounded-full transition-all"
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* 1-C. 마감일순 사역 요약 테이블 (IMG_5083 하단 Projects by due date!) */}
              {projectStats.length > 0 && (
                <section className={`rounded-2xl border overflow-hidden ${th.surface}`}>
                  <div className={`px-4 py-3 border-b flex items-center justify-between ${th.border}`}>
                    <span className="text-[13px] font-black">마감일순 사역 현황</span>
                    <button type="button" onClick={() => setActiveTab('projects')} className={`text-[11px] font-bold cursor-pointer ${th.muted}`}>
                      전체 사역 관리 →
                    </button>
                  </div>
                  <div className="divide-y divide-black/5 dark:divide-white/[0.06]">
                    {[...projectStats]
                      .sort((a, b) => String(a.proj.dueDate || '9999').localeCompare(String(b.proj.dueDate || '9999')))
                      .map(({ proj, pTasks, doneCnt, pct, dueDiff, health, swatch }) => (
                        <div key={proj.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                          <div className="flex items-center gap-2.5 min-w-[160px]">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: isDark ? swatch.barDark : swatch.barLight }} />
                            <div>
                              <div className="font-extrabold">{proj.name}</div>
                              {proj.subtitle && <div className={`text-[10.5px] ${th.muted}`}>{proj.subtitle}</div>}
                            </div>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-black ${
                            health === '지연'
                              ? 'bg-rose-500/15 text-rose-500 dark:text-rose-400'
                              : health === '주의'
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          }`}>
                            {health}
                          </span>
                          <div className="font-mono text-[11px]">
                            <b>{pct}%</b> <span className={th.muted}>({doneCnt}/{pTasks.length})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`font-mono text-[11px] ${th.muted}`}>
                              {proj.dueDate ? formatKorShortDate(proj.dueDate) : '-'}
                              {dueDiff !== null && ` (${dueDiff < 0 ? `${Math.abs(dueDiff)}일 경과` : `D-${dueDiff}`})`}
                            </span>
                            {proj.linkedModule && !standalone && HAESUNG_MODULE_MAP[proj.linkedModule] && (
                              <button
                                type="button"
                                onClick={() => handleNavigateHaesungPage(proj.linkedModule)}
                                className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${th.btnGhost}`}
                              >
                                <span>{HAESUNG_MODULE_MAP[proj.linkedModule].short}</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </section>
              )}
            </>
          )}

          {/* =========================================================== */}
          {/* VIEW 2: 사역 · 프로젝트 (Projects Grid + Haesung Module Links) */}
          {/* =========================================================== */}
          {activeTab === 'projects' && !isEmptyWorkspace && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={`text-[12.5px] font-bold ${th.muted}`}>
                  총 {projectStats.length}개 사역 · 각 사역을 해성교회 실제 페이지와 연결할 수 있습니다
                </div>
                {!standalone && (
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={handleLinkHaesungCoreDepts} className={`h-8 px-3 rounded-xl border text-[11.5px] font-bold cursor-pointer ${th.btnGhost}`}>
                      해성 기본 부서 연결
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewProjectModalOpen(true)}
                      style={{ backgroundColor: accent.pillBg, color: accent.pillText }}
                      className="h-8 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> 새 사역 추가
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {projectStats.map(({ proj, pTasks, doneCnt, openCnt, lateCnt, pct, health, swatch }) => {
                  const mod = HAESUNG_MODULE_MAP[proj.linkedModule];
                  return (
                    <div key={proj.id} className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${th.surface}`}>
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ProgressRingSvg pct={pct} color={isDark ? swatch.barDark : swatch.barLight} size={24} />
                            <div className="min-w-0">
                              <div className="text-[14px] font-black truncate">{proj.name}</div>
                              <div className={`text-[11px] truncate ${th.muted}`}>{proj.subtitle || '설명 없음'}</div>
                            </div>
                          </div>
                          {!standalone && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(proj.id)}
                              className={`p-1 rounded-lg hover:text-rose-500 cursor-pointer ${th.muted}`}
                              title="사역 삭제"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap text-[11px] font-bold">
                          <span className={`px-2 py-0.5 rounded-full ${
                            health === '지연' ? 'bg-rose-500/15 text-rose-500' : health === '주의' ? 'bg-amber-500/15 text-amber-500' : 'bg-emerald-500/15 text-emerald-500'
                          }`}>{health}</span>
                          <span className={th.muted}>진행/대기 {openCnt} · 완료 {doneCnt}</span>
                          {lateCnt > 0 && <span className="text-rose-500">지연 {lateCnt}</span>}
                        </div>

                        <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-stone-200'}`}>
                          <div style={{ width: `${pct}%`, backgroundColor: isDark ? swatch.barDark : swatch.barLight }} className="h-full rounded-full" />
                        </div>
                      </div>

                      <div className={`pt-2.5 border-t flex items-center justify-between gap-2 text-[11px] ${th.border}`}>
                        <span className={`font-mono ${th.muted}`}>
                          마감 {proj.dueDate ? formatKorShortDate(proj.dueDate) : '미정'} ({pTasks.length}건)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => { setFilterProjectId(proj.id); setActiveTab('timeline'); }}
                            className={`h-7 px-2 rounded-lg border font-bold cursor-pointer ${th.btnGhost}`}
                          >
                            타임라인
                          </button>
                          {mod && !standalone && (
                            <button
                              type="button"
                              onClick={() => handleNavigateHaesungPage(mod.id)}
                              style={{ backgroundColor: accent.pillBg, color: accent.pillText }}
                              className="h-7 px-2.5 rounded-lg font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>{mod.short}</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =========================================================== */}
          {/* VIEW 3: 할 일 · 보드 (List + Inline Plan Bar & 3-Column Kanban — IMG_5078!) */}
          {/* =========================================================== */}
          {activeTab === 'tasks' && !isEmptyWorkspace && (
            <div className="space-y-3.5">
              {/* 상단 필터 바 */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className={`inline-flex p-0.5 rounded-xl border text-[11.5px] font-bold ${th.surfaceSub}`}>
                    <button
                      type="button"
                      onClick={() => setTasksViewMode('list')}
                      className={`h-7 px-3 rounded-lg cursor-pointer ${tasksViewMode === 'list' ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-[#0F766E] shadow-2xs') : th.muted}`}
                    >
                      리스트
                    </button>
                    <button
                      type="button"
                      onClick={() => setTasksViewMode('board')}
                      className={`h-7 px-3 rounded-lg cursor-pointer ${tasksViewMode === 'board' ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-[#0F766E] shadow-2xs') : th.muted}`}
                    >
                      칸반 보드
                    </button>
                  </div>

                  {/* 사역 필터 칩 */}
                  <button
                    type="button"
                    onClick={() => setFilterProjectId('all')}
                    className={`h-7 px-2.5 rounded-full border text-[11px] font-bold cursor-pointer ${filterProjectId === 'all' ? (isDark ? 'bg-white/15 border-white/30 text-white' : 'bg-[#0F766E] border-[#0F766E] text-white') : th.btnGhost}`}
                  >
                    전체 사역
                  </button>
                  {(workspace.projects || []).map((p) => {
                    const sw = PROJECT_COLOR_SWATCHES.find((s) => s.id === p.colorId) || PROJECT_COLOR_SWATCHES[0];
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setFilterProjectId(p.id)}
                        className={`h-7 px-2.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                          filterProjectId === p.id ? (isDark ? 'bg-white/15 border-white/30 text-white' : 'bg-white border-teal-600 text-teal-800 shadow-xs') : th.btnGhost
                        }`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: sw.hex }} />
                        <span>{p.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={filterOwnerId}
                    onChange={(e) => setFilterOwnerId(e.target.value)}
                    className={`h-7 px-2 rounded-lg border text-[11px] font-bold outline-none cursor-pointer ${th.input}`}
                  >
                    <option value="all">전체 봉사자</option>
                    {(workspace.members || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => setTasksOnlyLate((v) => !v)}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      tasksOnlyLate ? 'bg-rose-500 text-white border-rose-500' : th.btnGhost
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" /> 지연 ({summaryStats.late.length})
                  </button>
                  <select
                    value={tasksSortBy}
                    onChange={(e) => setTasksSortBy(e.target.value)}
                    className={`h-7 px-2 rounded-lg border text-[11px] font-bold outline-none cursor-pointer ${th.input}`}
                  >
                    <option value="due">마감일순</option>
                    <option value="priority">우선순위순</option>
                    <option value="status">상태순</option>
                  </select>
                </div>
              </div>

              {/* 3-A. 리스트 뷰 (IMG_5078: 상태 그룹 + 인라인 Plan 바 + → 시작 원클릭!) */}
              {tasksViewMode === 'list' ? (
                <div className="space-y-4">
                  {[
                    { key: 'in_progress', label: '진행 중' },
                    { key: 'todo', label: '예정' },
                    { key: 'done', label: '완료' }
                  ].map((grp) => {
                    const gTasks = filteredTasksList.filter((t) => t.status === grp.key);
                    if (gTasks.length === 0) return null;
                    return (
                      <div key={grp.key} className={`rounded-2xl border overflow-hidden ${th.surface}`}>
                        <div className={`px-4 py-2 border-b flex items-center justify-between text-[11.5px] font-black ${th.border} ${th.surfaceSub}`}>
                          <span>{grp.label} <span className={`font-mono ml-1 ${th.muted}`}>{gTasks.length}</span></span>
                          <div className={`hidden md:grid grid-cols-[120px_110px_90px_70px_76px] gap-2 text-[10.5px] font-bold ${th.muted}`}>
                            <span>담당</span><span>일정 바</span><span>마감</span><span>배정</span><span></span>
                          </div>
                        </div>
                        <div className="divide-y divide-black/5 dark:divide-white/[0.06]">
                          {gTasks.map((tk) => {
                            const proj = projectMap[tk.projectId];
                            const sw = PROJECT_COLOR_SWATCHES.find((s) => s.id === proj?.colorId) || PROJECT_COLOR_SWATCHES[0];
                            const owner = memberMap[tk.ownerId];
                            const prog = getTaskProgress(tk);
                            const due = getTaskDueInfo(tk, todayIso);
                            const prio = PRIORITY_META[tk.priority] || PRIORITY_META.medium;
                            const spanDays = Math.max(1, diffDaysIso(tk.startDate, tk.endDate) + 1);
                            const weekHours = Number((Math.min(7, spanDays) * (Number(tk.hoursPerDay) || 1)).toFixed(1));
                            // 28일 기준 미니 Plan 바 위치 계산
                            const barStartPct = Math.max(0, Math.min(82, ((diffDaysIso(timelineDates[0].iso, tk.startDate)) / Math.max(1, timelineDates.length)) * 100));
                            const barWidthPct = Math.max(12, Math.min(100 - barStartPct, (spanDays / Math.max(1, timelineDates.length)) * 100));

                            return (
                              <div key={tk.id} className="px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2 hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleTaskDone(tk.id)}
                                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer ${
                                      tk.status === 'done'
                                        ? 'bg-emerald-500 border-emerald-500 text-white'
                                        : isDark ? 'border-white/35 hover:border-teal-400' : 'border-stone-400 hover:border-teal-600'
                                    }`}
                                  >
                                    {tk.status === 'done' && <Check className="w-2.5 h-2.5" />}
                                  </button>
                                  <div className="min-w-0 flex-1 cursor-pointer" onClick={() => setSelectedTaskId(tk.id)}>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className={`text-[13px] font-extrabold ${tk.status === 'done' ? 'line-through opacity-55' : ''}`}>
                                        {tk.title}
                                      </span>
                                      {tk.priority === 'high' && (
                                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 text-[9.5px] font-black">{prio.label}</span>
                                      )}
                                    </div>
                                    <div className={`flex items-center gap-2 text-[10.5px] mt-0.5 ${th.muted}`}>
                                      {proj && (
                                        <span className="inline-flex items-center gap-1">
                                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: sw.hex }} />
                                          {proj.name}
                                        </span>
                                      )}
                                      {prog.total > 0 && <span className="font-mono">체크 {prog.done}/{prog.total}</span>}
                                      {(tk.memos || []).length > 0 && <span>메모 {tk.memos.length}</span>}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex md:grid md:grid-cols-[120px_110px_90px_70px_76px] items-center gap-2 text-[11.5px] pl-6 md:pl-0">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {owner ? (
                                      <>
                                        <MemberBadge member={owner} size="sm" />
                                        <span className="truncate font-semibold">{owner.name}</span>
                                      </>
                                    ) : (
                                      <span className={th.muted}>미배정</span>
                                    )}
                                  </div>

                                  {/* 인라인 Plan 미니 타임라인 바 (IMG_5078!) */}
                                  <div className={`hidden md:block relative h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-stone-200'}`}>
                                    <div
                                      style={{ left: `${barStartPct}%`, width: `${barWidthPct}%`, backgroundColor: isDark ? sw.barDark : sw.barLight }}
                                      className="absolute top-0 bottom-0 rounded-full"
                                    />
                                  </div>

                                  <span className={`font-mono text-[11px] font-bold ${due.isLate ? 'text-rose-500' : due.isToday ? 'text-amber-500' : th.muted}`}>
                                    {due.label}
                                  </span>

                                  <span className={`font-mono text-[11px] ${th.muted}`}>{weekHours}h</span>

                                  <div className="flex justify-end ml-auto md:ml-0">
                                    {!standalone && tk.status === 'todo' && (
                                      <button
                                        type="button"
                                        onClick={() => handleChangeTaskStatus(tk.id, 'in_progress')}
                                        className={`h-6 px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-0.5 cursor-pointer ${th.btnGhost}`}
                                      >
                                        <ArrowRight className="w-3 h-3" /> 시작
                                      </button>
                                    )}
                                    {!standalone && tk.status === 'in_progress' && (
                                      <button
                                        type="button"
                                        onClick={() => handleChangeTaskStatus(tk.id, 'done')}
                                        className="h-6 px-2 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10.5px] font-extrabold cursor-pointer"
                                      >
                                        완료
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* 3-B. 3열 칸반 보드 (예정 · 진행 중 · 완료) */
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {[
                    { key: 'todo', label: '예정' },
                    { key: 'in_progress', label: '진행 중' },
                    { key: 'done', label: '완료' }
                  ].map((col) => {
                    const colTasks = filteredTasksList.filter((t) => t.status === col.key);
                    return (
                      <div
                        key={col.key}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          const dragId = e.dataTransfer.getData('text/hs-task-id');
                          if (dragId && !standalone) handleChangeTaskStatus(dragId, col.key);
                        }}
                        className={`rounded-2xl border p-3 space-y-2.5 min-h-[260px] ${th.surfaceSub}`}
                      >
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[12.5px] font-black">{col.label}</span>
                          <span className={`px-2 py-0.5 rounded-full font-mono text-[10.5px] font-bold ${th.surface}`}>{colTasks.length}</span>
                        </div>
                        {colTasks.map((tk) => {
                          const proj = projectMap[tk.projectId];
                          const sw = PROJECT_COLOR_SWATCHES.find((s) => s.id === proj?.colorId) || PROJECT_COLOR_SWATCHES[0];
                          const owner = memberMap[tk.ownerId];
                          const due = getTaskDueInfo(tk, todayIso);
                          const prog = getTaskProgress(tk);
                          return (
                            <div
                              key={tk.id}
                              draggable={!standalone}
                              onDragStart={(e) => e.dataTransfer.setData('text/hs-task-id', tk.id)}
                              onClick={() => setSelectedTaskId(tk.id)}
                              className={`p-3 rounded-xl border shadow-2xs space-y-2 cursor-pointer transition-all hover:border-teal-500/60 ${th.surface}`}
                            >
                              <div className="flex items-center justify-between gap-1.5 text-[10.5px]">
                                <span className="inline-flex items-center gap-1.5 font-bold truncate">
                                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: sw.hex }} />
                                  {proj?.name || '일반'}
                                </span>
                                <span className={`font-mono font-bold ${due.isLate ? 'text-rose-500' : th.muted}`}>{due.label}</span>
                              </div>
                              <div className={`text-[13px] font-extrabold leading-snug ${tk.status === 'done' ? 'line-through opacity-60' : ''}`}>
                                {tk.title}
                              </div>
                              <div className="flex items-center justify-between pt-1">
                                <div className="flex items-center gap-1.5">
                                  {owner && <MemberBadge member={owner} size="sm" />}
                                  {prog.total > 0 && <span className={`font-mono text-[10.5px] ${th.muted}`}>{prog.done}/{prog.total}</span>}
                                </div>
                                {!standalone && col.key !== 'done' && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleChangeTaskStatus(tk.id, col.key === 'todo' ? 'in_progress' : 'done');
                                    }}
                                    className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold cursor-pointer ${th.btnGhost}`}
                                  >
                                    {col.key === 'todo' ? '시작 →' : '완료 ✓'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* =========================================================== */}
          {/* VIEW 4: 봉사자 · 팀 가동률 히트맵 & 1클릭 업무 인계 (IMG_5080 / IMG_5081!) */}
          {/* =========================================================== */}
          {activeTab === 'team' && !isEmptyWorkspace && (
            <div className="space-y-4">
              {/* 4-A. 향후 10일 봉사자별 가동률 히트맵 */}
              <section className={`rounded-2xl border p-4 space-y-3 ${th.surface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-black">향후 10일 봉사 배정 히트맵</h2>
                    <p className={`text-[11px] ${th.muted}`}>날짜 칸을 클릭하면 해당 날짜의 일정과 1클릭 업무 인계 옵션을 확인할 수 있습니다.</p>
                  </div>
                  <div className="flex items-center gap-2 text-[10.5px] font-bold">
                    <span className={th.muted}>여유</span>
                    <span className={`w-3.5 h-3.5 rounded ${isDark ? 'bg-white/[0.06]' : 'bg-stone-200'}`} />
                    <span className="w-3.5 h-3.5 rounded bg-sky-500/45" />
                    <span className="w-3.5 h-3.5 rounded bg-rose-500" />
                    <span className={th.muted}>초과</span>
                  </div>
                </div>

                {(workspace.members || []).length === 0 ? (
                  <div className={`py-8 text-center text-[12px] space-y-2 ${th.muted}`}>
                    <div>등록된 봉사자가 없습니다.</div>
                    {!standalone && (
                      <div className="flex justify-center gap-2">
                        <button type="button" onClick={() => setNewMemberModalOpen(true)} style={{ backgroundColor: accent.pillBg, color: accent.pillText }} className="h-8 px-3 rounded-xl text-[11.5px] font-black cursor-pointer">
                          + 봉사자 등록
                        </button>
                        <button type="button" onClick={handleOpenImportRegisteredUsers} className={`h-8 px-3 rounded-xl border text-[11.5px] font-bold cursor-pointer ${th.btnGhost}`}>
                          교인 명단 불러오기
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] border-separate border-spacing-1.5">
                      <thead>
                        <tr>
                          <th className="w-[155px] text-left" />
                          {heatmapDates.map((d) => (
                            <th key={d.iso} className="text-center pb-1">
                              <div className={`text-[10px] font-bold ${d.isSunday ? 'text-rose-500' : th.muted}`}>{d.dowKor}</div>
                              <div className="mt-0.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded-full font-mono text-[10.5px] font-black ${
                                    d.iso === todayIso
                                      ? isDark ? 'bg-white text-slate-950' : 'bg-[#0F766E] text-white'
                                      : ''
                                  }`}
                                >
                                  {d.day}
                                </span>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(workspace.members || []).map((m) => {
                          const cap = Math.max(0.5, Number(m.dailyHours) || workspace.settings?.defaultDailyHours || 4);
                          return (
                            <tr key={m.id}>
                              <td className="pr-2">
                                <div className="flex items-center gap-2">
                                  <MemberBadge member={m} size="md" />
                                  <div className="min-w-0">
                                    <div className="text-[12px] font-extrabold truncate">{m.name}</div>
                                    <div className={`text-[10px] font-mono ${th.muted}`}>{cap}h/일</div>
                                  </div>
                                </div>
                              </td>
                              {heatmapDates.map((d) => {
                                const cell = heatAnalytics.byMemberDate[m.id]?.[d.iso] || { hours: 0, tasks: [] };
                                const h = cell.hours;
                                const isOver = h > cap + 0.01;
                                const isSel = selectedHeatCell?.memberId === m.id && selectedHeatCell?.dateIso === d.iso;
                                const bgStyle = isOver
                                  ? 'bg-[#DC4C4C] text-white'
                                  : h >= cap * 0.75
                                  ? isDark ? 'bg-[#335C81] text-white' : 'bg-[#0F766E] text-white'
                                  : h > 0
                                  ? isDark ? 'bg-[#253652] text-slate-200' : 'bg-[#CCFBF1] text-[#115E59]'
                                  : isDark ? 'bg-white/[0.04] text-transparent' : 'bg-stone-100 text-transparent';

                                return (
                                  <td key={d.iso}>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedHeatCell({ memberId: m.id, dateIso: d.iso })}
                                      className={`w-full h-10 rounded-xl font-mono text-[12px] font-extrabold transition-all cursor-pointer ${bgStyle} ${
                                        isSel ? 'ring-2 ring-white dark:ring-white scale-[1.03] shadow-md' : 'hover:opacity-90'
                                      }`}
                                    >
                                      {h > 0 ? h : '·'}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* 4-B. 선택 날짜 상세 & 1클릭 업무 인계 카드 (IMG_5080 정확 구현!) */}
              {selectedHeatCell && memberMap[selectedHeatCell.memberId] && (() => {
                const mem = memberMap[selectedHeatCell.memberId];
                const cap = Math.max(0.5, Number(mem.dailyHours) || workspace.settings?.defaultDailyHours || 4);
                const cell = heatAnalytics.byMemberDate[mem.id]?.[selectedHeatCell.dateIso] || { hours: 0, tasks: [] };
                const over = Number(Math.max(0, cell.hours - cap).toFixed(1));
                const freePeers = getMembersFreeOnDate(selectedHeatCell.dateIso, mem.id, workspace);

                // 초과 시 가장 먼저 인계할 수 있는 최적 1클릭 제안 계산 (순수 결정론적 수학)
                let bestSuggestion = null;
                if (over > 0 && cell.tasks.length > 0) {
                  for (const tk of cell.tasks) {
                    const cands = findBestHandoverSuggestions(tk, mem.id, workspace);
                    if (cands[0]?.fitsAllDays) {
                      bestSuggestion = { task: tk, target: cands[0].member };
                      break;
                    }
                  }
                }

                return (
                  <section className={`rounded-2xl border p-5 grid grid-cols-1 lg:grid-cols-2 gap-5 ${th.surface}`}>
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <MemberBadge member={mem} size="lg" />
                          <div>
                            <div className="text-[14px] font-black">{mem.name}</div>
                            <div className={`text-[11.5px] ${th.muted}`}>{formatKorHeaderDate(selectedHeatCell.dateIso)}</div>
                          </div>
                        </div>
                        <button type="button" onClick={() => setSelectedHeatCell(null)} className={`p-1 cursor-pointer ${th.muted}`}><X className="w-4 h-4" /></button>
                      </div>

                      <div className="flex items-baseline gap-2.5">
                        <span className={`text-[34px] font-black font-mono leading-none ${over > 0 ? 'text-rose-500' : ''}`}>
                          {cell.hours}
                        </span>
                        <div className="text-[12px] font-bold">
                          <div className={th.muted}>정원 {cap}h</div>
                          <div className={over > 0 ? 'text-rose-500' : 'text-emerald-500'}>
                            {over > 0 ? `${over}h 초과` : `${Number((cap - cell.hours).toFixed(1))}h 여유`}
                          </div>
                        </div>
                      </div>

                      {/* 당일 배정 바 */}
                      <div className={`h-2.5 rounded-full overflow-hidden flex gap-0.5 ${isDark ? 'bg-white/10' : 'bg-stone-200'}`}>
                        {cell.tasks.map((tk) => {
                          const sw = PROJECT_COLOR_SWATCHES.find((s) => s.id === projectMap[tk.projectId]?.colorId) || PROJECT_COLOR_SWATCHES[0];
                          const pct = Math.min(100, ((Number(tk.hoursPerDay) || 1) / Math.max(cap, cell.hours)) * 100);
                          return <div key={tk.id} style={{ width: `${pct}%`, backgroundColor: isDark ? sw.barDark : sw.barLight }} className="h-full" />;
                        })}
                      </div>

                      {/* 1클릭 자동 인계 제안 버튼 (IMG_5080) */}
                      {bestSuggestion && !standalone && (
                        <button
                          type="button"
                          onClick={() => handleReassignTask(bestSuggestion.task.id, bestSuggestion.target.id)}
                          className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${th.surfaceSub} hover:border-teal-500`}
                        >
                          <div>
                            <div className="text-[12.5px] font-black">
                              ‘{bestSuggestion.task.title}’ → {bestSuggestion.target.name}님에게 인계
                            </div>
                            <div className={`text-[11px] ${th.muted}`}>
                              전 기간 여력이 충분하며 {mem.name}님의 초과 배정이 즉시 해소됩니다
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 shrink-0" style={{ color: th.accentHex }} />
                        </button>
                      )}

                      {/* 이 날 여유 있는 봉사자 목록 */}
                      <div className="space-y-1.5 pt-1">
                        <div className={`text-[11px] font-extrabold ${th.muted}`}>이 날 여유 있는 봉사자</div>
                        {freePeers.length === 0 ? (
                          <div className={`text-[11.5px] ${th.muted}`}>여유 인원이 없습니다.</div>
                        ) : (
                          freePeers.map(({ member: fm, freeHours }) => (
                            <div key={fm.id} className="flex items-center justify-between text-[12px]">
                              <span className="font-bold">{fm.name}</span>
                              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{freeHours}h 여유</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* 우측: 이 날 배정된 일정 & 직접 인계 드롭다운 */}
                    <div className="space-y-2.5">
                      <div className={`text-[11.5px] font-extrabold ${th.muted}`}>이 날 배정된 일정 ({cell.tasks.length}건)</div>
                      {cell.tasks.length === 0 ? (
                        <div className={`p-6 rounded-xl border text-center text-[12px] ${th.surfaceSub} ${th.muted}`}>
                          배정된 일정이 없는 여유 날짜입니다.
                        </div>
                      ) : (
                        cell.tasks.map((tk) => {
                          const sw = PROJECT_COLOR_SWATCHES.find((s) => s.id === projectMap[tk.projectId]?.colorId) || PROJECT_COLOR_SWATCHES[0];
                          return (
                            <div key={tk.id} className={`p-3 rounded-xl border space-y-2 ${th.surfaceSub}`}>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: sw.hex }} />
                                  <button type="button" onClick={() => setSelectedTaskId(tk.id)} className="text-[13px] font-extrabold truncate hover:underline cursor-pointer">
                                    {tk.title}
                                  </button>
                                </div>
                                <span className="font-mono text-[11.5px] font-black shrink-0">{tk.hoursPerDay}h/일</span>
                              </div>
                              <div className={`text-[11px] font-mono ${th.muted}`}>
                                {formatKorShortDate(tk.startDate)} ~ {formatKorShortDate(tk.endDate)}
                              </div>
                              {!standalone && (
                                <div className="flex items-center justify-between gap-2 pt-1">
                                  <span className={`text-[11px] font-bold ${th.muted}`}>다른 봉사자에게 인계</span>
                                  <select
                                    value={tk.ownerId || ''}
                                    onChange={(e) => handleReassignTask(tk.id, e.target.value)}
                                    className={`h-7 px-2 rounded-lg border text-[11px] font-bold outline-none cursor-pointer ${th.input}`}
                                  >
                                    {(workspace.members || []).map((m) => (
                                      <option key={m.id} value={m.id}>{m.name} {m.id === mem.id ? '(현재)' : ''}</option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </section>
                );
              })()}

              {/* 4-C. 봉사자(People) 카드 그리드 (IMG_5081 하단!) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-black">봉사자 목록 ({(workspace.members || []).length}명)</h3>
                  {!standalone && (
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={handleOpenImportRegisteredUsers} className={`h-8 px-3 rounded-xl border text-[11.5px] font-bold cursor-pointer ${th.btnGhost}`}>
                        교인 불러오기
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewMemberModalOpen(true)}
                        style={{ backgroundColor: accent.pillBg, color: accent.pillText }}
                        className="h-8 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> 봉사자 추가
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {analytics.memberNext5.map(({ member, booked, capacity, overDays, ratio }) => {
                    const mOpenTasks = (workspace.tasks || []).filter((t) => t.ownerId === member.id && t.status !== 'done');
                    return (
                      <div key={member.id} className={`rounded-2xl border p-4 space-y-3 ${th.surface}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <MemberBadge member={member} size="lg" />
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-black truncate">{member.name}</div>
                              <div className={`text-[11px] truncate ${th.muted}`}>{member.role || '봉사자'}</div>
                            </div>
                          </div>
                          <span className={`font-mono text-[11.5px] font-bold shrink-0 ${overDays > 0 ? 'text-rose-500' : th.muted}`}>
                            {booked}/{capacity}h
                          </span>
                        </div>

                        <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-stone-200'}`}>
                          <div
                            style={{ width: `${Math.min(100, Math.round(ratio * 100))}%`, backgroundColor: overDays > 0 ? '#F43F5E' : th.accentHex }}
                            className="h-full rounded-full"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className={`text-[10.5px] font-bold ${th.muted}`}>진행·대기 일정 {mOpenTasks.length}건</div>
                          <div className="flex flex-wrap gap-1">
                            {mOpenTasks.slice(0, 4).map((tk) => {
                              const sw = PROJECT_COLOR_SWATCHES.find((s) => s.id === projectMap[tk.projectId]?.colorId) || PROJECT_COLOR_SWATCHES[0];
                              return (
                                <button
                                  key={tk.id}
                                  type="button"
                                  onClick={() => setSelectedTaskId(tk.id)}
                                  className={`px-2 py-0.5 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${th.surfaceSub}`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: sw.hex }} />
                                  <span className="truncate max-w-[120px]">{tk.title}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => { setFilterOwnerId(member.id); setActiveTab('timeline'); }}
                          className="text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer hover:underline"
                          style={{ color: th.accentHex }}
                        >
                          타임라인에서 보기 <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================== */}
          {/* VIEW 5: 설정 · 테마 · 프로젝트 색상 · 공유 & 백업 (IMG_5082!) */}
          {/* =========================================================== */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-5xl">
              {/* 좌측: 외관 테마 + 워크스페이스 + 근무/봉사 기준 + 알림 */}
              <div className="space-y-4">
                <section className={`rounded-2xl border p-4 space-y-3.5 ${th.surface}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[13.5px] font-black">화면 테마 · 액센트 색상</div>
                      <div className={`text-[11px] ${th.muted}`}>해성교회 라이트 / 캡쳐 다크 모드 및 4색 액센트</div>
                    </div>
                    <div className={`inline-flex p-0.5 rounded-xl border text-[11px] font-bold ${th.surfaceSub}`}>
                      <button
                        type="button"
                        onClick={() => setDarkOverride(false)}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer ${!isDark ? 'bg-white text-[#0F766E] shadow-xs' : th.muted}`}
                      >
                        라이트
                      </button>
                      <button
                        type="button"
                        onClick={() => setDarkOverride(true)}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer ${isDark ? 'bg-white/15 text-white' : th.muted}`}
                      >
                        다크
                      </button>
                    </div>
                  </div>

                  {/* 4색 액센트 카드 (IMG_5082 그대로!) */}
                  <div className="grid grid-cols-4 gap-2">
                    {Object.values(ACCENT_THEMES).map((ac) => {
                      const sel = (workspace.settings?.accentId || 'mint') === ac.id;
                      return (
                        <button
                          key={ac.id}
                          type="button"
                          onClick={() => updateWorkspace((prev) => ({ ...prev, settings: { ...prev.settings, accentId: ac.id } }), false)}
                          className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                            sel ? 'ring-2 ring-offset-1 ring-teal-500 border-transparent' : th.border
                          }`}
                        >
                          <div style={{ backgroundColor: ac.swatch }} className="w-full h-11 rounded-lg p-2 flex flex-col justify-between">
                            <span className="w-7 h-1.5 rounded-full bg-black/45" />
                            <span className="w-9 h-1.5 rounded-full bg-black/30 self-end" />
                            <span className="w-6 h-1.5 rounded-full bg-black/40" />
                          </div>
                          <span className="text-[11px] font-extrabold">{ac.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className={`rounded-2xl border p-4 space-y-3 ${th.surface}`}>
                  <div className="text-[13.5px] font-black">워크스페이스 · 봉사 기준</div>
                  <label className="block space-y-1 text-[11.5px]">
                    <span className={`font-bold ${th.muted}`}>허브 이름</span>
                    <input
                      type="text"
                      value={workspace.settings?.workspaceName || ''}
                      onChange={(e) => updateWorkspace((p) => ({ ...p, settings: { ...p.settings, workspaceName: e.target.value } }), false)}
                      className={`w-full h-9 px-3 rounded-xl border font-bold outline-none ${th.input}`}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2.5 text-[11.5px]">
                    <label className="space-y-1">
                      <span className={`font-bold ${th.muted}`}>기본 일일 봉사 여력 (시간)</span>
                      <input
                        type="number"
                        min={1}
                        max={16}
                        step={0.5}
                        value={workspace.settings?.defaultDailyHours || 4}
                        onChange={(e) => updateWorkspace((p) => ({ ...p, settings: { ...p.settings, defaultDailyHours: Number(e.target.value) || 4 } }), false)}
                        className={`w-full h-9 px-3 rounded-xl border font-mono font-bold outline-none ${th.input}`}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className={`font-bold ${th.muted}`}>주간 시작 요일</span>
                      <select
                        value={workspace.settings?.weekStartsOn ?? 0}
                        onChange={(e) => updateWorkspace((p) => ({ ...p, settings: { ...p.settings, weekStartsOn: Number(e.target.value) } }), false)}
                        className={`w-full h-9 px-3 rounded-xl border font-bold outline-none ${th.input}`}
                      >
                        <option value={0}>일요일 (주일 시작)</option>
                        <option value={1}>월요일 시작</option>
                      </select>
                    </label>
                  </div>
                </section>

                <section className={`rounded-2xl border p-4 space-y-2.5 ${th.surface}`}>
                  <div className="text-[13.5px] font-black">데이터 공유 · 백업 · 캘린더 내보내기</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { setShareModalOpen(true); setShareUrlResult(''); }}
                      style={{ backgroundColor: accent.pillBg, color: accent.pillText }}
                      className="h-9 px-3 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5" /> 실시간 공유 링크
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ics = buildScheduleIcsString(workspace);
                        triggerDownloadText(ics, `해성교회_사역일정_${todayIso}.ics`, 'text/calendar;charset=utf-8');
                        notify('표준 캘린더(.ics) 파일로 내보냈습니다.');
                      }}
                      className={`h-9 px-3 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${th.btnGhost}`}
                    >
                      <Download className="w-3.5 h-3.5" /> .ics 캘린더 저장
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerDownloadText(JSON.stringify(workspace, null, 2), `haesung_schedule_${todayIso}.json`, 'application/json');
                        notify('JSON 백업 파일이 저장되었습니다.');
                      }}
                      className={`h-9 px-3 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${th.btnGhost}`}
                    >
                      <Download className="w-3.5 h-3.5" /> JSON 백업
                    </button>
                    <button
                      type="button"
                      onClick={() => jsonImportRef.current?.click()}
                      className={`h-9 px-3 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${th.btnGhost}`}
                    >
                      <Upload className="w-3.5 h-3.5" /> JSON 복원
                    </button>
                  </div>
                </section>
              </div>

              {/* 우측: 프로젝트 색상 매트릭스 + 봉사자 여력 빠른 편집 (IMG_5082 우측 패널!) */}
              <div className="space-y-4">
                <section className={`rounded-2xl border p-4 space-y-3 ${th.surface}`}>
                  <div className="text-[13.5px] font-black">사역별 타임라인 색상</div>
                  {(workspace.projects || []).length === 0 ? (
                    <div className={`text-[12px] py-3 ${th.muted}`}>사역을 추가하면 여기에서 막대·도트 색상을 즉시 변경할 수 있습니다.</div>
                  ) : (
                    <div className="space-y-2.5">
                      {(workspace.projects || []).map((p) => (
                        <div key={p.id} className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-bold truncate">{p.name}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {PROJECT_COLOR_SWATCHES.map((sw) => (
                              <button
                                key={sw.id}
                                type="button"
                                onClick={() => updateWorkspace((prev) => ({
                                  ...prev,
                                  projects: prev.projects.map((x) => (x.id === p.id ? { ...x, colorId: sw.id } : x))
                                }), false)}
                                style={{ backgroundColor: sw.hex }}
                                className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                                  p.colorId === sw.id ? 'ring-2 ring-offset-2 ring-current scale-110' : 'opacity-75 hover:opacity-100'
                                }`}
                                title={sw.label}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className={`rounded-2xl border p-4 space-y-3 ${th.surface}`}>
                  <div className="flex items-center justify-between">
                    <div className="text-[13.5px] font-black">봉사자 일일 여력 관리</div>
                    {!standalone && (
                      <button type="button" onClick={() => setNewMemberModalOpen(true)} className="text-[11.5px] font-extrabold cursor-pointer" style={{ color: th.accentHex }}>
                        + 봉사자 추가
                      </button>
                    )}
                  </div>
                  {(workspace.members || []).length === 0 ? (
                    <div className={`text-[12px] py-3 ${th.muted}`}>등록된 봉사자가 없습니다.</div>
                  ) : (
                    <div className="space-y-2">
                      {(workspace.members || []).map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <MemberBadge member={m} size="sm" />
                            <div className="min-w-0">
                              <div className="text-[12px] font-bold truncate">{m.name}</div>
                              <div className={`text-[10px] truncate ${th.muted}`}>{m.role}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <input
                              type="number"
                              min={0.5}
                              max={16}
                              step={0.5}
                              value={m.dailyHours || 4}
                              onChange={(e) => updateWorkspace((prev) => ({
                                ...prev,
                                members: prev.members.map((x) => (x.id === m.id ? { ...x, dailyHours: Number(e.target.value) || 4 } : x))
                              }), false)}
                              className={`w-16 h-7 px-2 rounded-lg border font-mono text-[11px] font-bold text-right ${th.input}`}
                            />
                            <span className={`text-[10.5px] font-mono ${th.muted}`}>h/일</span>
                            {!standalone && (
                              <button
                                type="button"
                                onClick={() => updateWorkspace((prev) => ({
                                  ...prev,
                                  members: prev.members.filter((x) => x.id !== m.id),
                                  tasks: prev.tasks.map((t) => (t.ownerId === m.id ? { ...t, ownerId: '' } : t))
                                }))}
                                className={`p-1 hover:text-rose-500 cursor-pointer ${th.muted}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ============================================================= */}
      {/* 슬라이드오버 일정 상세 편집 드로어 (체크리스트 · 의존성 · 메모 · 페이지 바로가기) */}
      {/* ============================================================= */}
      {selectedTask && (
        <div className="fixed inset-0 z-[140] bg-black/50 backdrop-blur-[2px] flex justify-end" onClick={() => setSelectedTaskId(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[420px] h-full border-l shadow-2xl flex flex-col overflow-hidden ${th.surface}`}
          >
            <div className={`px-4 py-3 border-b flex items-center justify-between ${th.border}`}>
              <span className="text-[13px] font-black">일정 상세 · 체크리스트</span>
              <div className="flex items-center gap-1">
                {!standalone && (
                  <button
                    type="button"
                    onClick={() => {
                      updateWorkspace((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== selectedTask.id) }));
                      setSelectedTaskId(null);
                      notify('일정을 삭제했습니다.');
                    }}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    title="일정 삭제"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button type="button" onClick={() => setSelectedTaskId(null)} className={`p-1.5 rounded-lg cursor-pointer ${th.muted}`}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-[12px]">
              <input
                type="text"
                readOnly={standalone}
                value={selectedTask.title}
                onChange={(e) => updateWorkspace((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === selectedTask.id ? { ...t, title: e.target.value } : t)) }), false)}
                className={`w-full h-10 px-3 rounded-xl border text-[15px] font-black outline-none ${th.input}`}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className={`text-[10.5px] font-bold ${th.muted}`}>상태</span>
                  <select
                    disabled={standalone}
                    value={selectedTask.status}
                    onChange={(e) => handleChangeTaskStatus(selectedTask.id, e.target.value)}
                    className={`w-full h-8 px-2 rounded-lg border font-bold ${th.input}`}
                  >
                    {Object.values(STATUS_META).map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className={`text-[10.5px] font-bold ${th.muted}`}>우선순위</span>
                  <select
                    disabled={standalone}
                    value={selectedTask.priority || 'medium'}
                    onChange={(e) => updateWorkspace((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === selectedTask.id ? { ...t, priority: e.target.value } : t)) }))}
                    className={`w-full h-8 px-2 rounded-lg border font-bold ${th.input}`}
                  >
                    {Object.values(PRIORITY_META).map((pr) => <option key={pr.id} value={pr.id}>{pr.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className={`text-[10.5px] font-bold ${th.muted}`}>시작일</span>
                  <input
                    type="date"
                    disabled={standalone}
                    value={selectedTask.startDate}
                    onChange={(e) => updateWorkspace((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === selectedTask.id ? { ...t, startDate: e.target.value } : t)) }))}
                    className={`w-full h-8 px-2 rounded-lg border font-mono ${th.input}`}
                  />
                </label>
                <label className="space-y-1">
                  <span className={`text-[10.5px] font-bold ${th.muted}`}>마감일</span>
                  <input
                    type="date"
                    disabled={standalone}
                    value={selectedTask.endDate}
                    onChange={(e) => updateWorkspace((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === selectedTask.id ? { ...t, endDate: e.target.value } : t)) }))}
                    className={`w-full h-8 px-2 rounded-lg border font-mono ${th.input}`}
                  />
                </label>
                <label className="space-y-1">
                  <span className={`text-[10.5px] font-bold ${th.muted}`}>담당 봉사자</span>
                  <select
                    disabled={standalone}
                    value={selectedTask.ownerId || ''}
                    onChange={(e) => handleReassignTask(selectedTask.id, e.target.value)}
                    className={`w-full h-8 px-2 rounded-lg border font-bold ${th.input}`}
                  >
                    <option value="">미배정</option>
                    {(workspace.members || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className={`text-[10.5px] font-bold ${th.muted}`}>일일 소요시간 (h)</span>
                  <input
                    type="number"
                    min={0.5}
                    max={12}
                    step={0.5}
                    disabled={standalone}
                    value={selectedTask.hoursPerDay || 1}
                    onChange={(e) => updateWorkspace((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === selectedTask.id ? { ...t, hoursPerDay: Number(e.target.value) || 1 } : t)) }))}
                    className={`w-full h-8 px-2 rounded-lg border font-mono font-bold ${th.input}`}
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className={`text-[10.5px] font-bold ${th.muted}`}>선행 의존 일정 (선행 일정이 밀리면 자동 연쇄 알림)</span>
                <select
                  disabled={standalone}
                  value={selectedTask.dependsOn || ''}
                  onChange={(e) => updateWorkspace((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === selectedTask.id ? { ...t, dependsOn: e.target.value } : t)) }))}
                  className={`w-full h-8 px-2 rounded-lg border font-bold ${th.input}`}
                >
                  <option value="">연결 없음</option>
                  {(workspace.tasks || []).filter((t) => t.id !== selectedTask.id).map((t) => (
                    <option key={t.id} value={t.id}>{t.title} ({formatKorShortDate(t.endDate)})</option>
                  ))}
                </select>
              </label>

              {/* 해성교회 페이지 직결 버튼 */}
              <div className="space-y-1.5">
                <span className={`text-[10.5px] font-bold block ${th.muted}`}>해성교회 연동 페이지</span>
                <div className="flex gap-1.5">
                  <select
                    disabled={standalone}
                    value={selectedTask.linkedModule || projectMap[selectedTask.projectId]?.linkedModule || ''}
                    onChange={(e) => updateWorkspace((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === selectedTask.id ? { ...t, linkedModule: e.target.value } : t)) }))}
                    className={`flex-1 h-8 px-2 rounded-lg border font-bold ${th.input}`}
                  >
                    <option value="">연결 안 함</option>
                    {HAESUNG_MODULES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                  {!standalone && (selectedTask.linkedModule || projectMap[selectedTask.projectId]?.linkedModule) && (
                    <button
                      type="button"
                      onClick={() => handleNavigateHaesungPage(selectedTask.linkedModule || projectMap[selectedTask.projectId]?.linkedModule)}
                      style={{ backgroundColor: accent.pillBg, color: accent.pillText }}
                      className="h-8 px-3 rounded-lg font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      열기 <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* 세부 체크리스트 */}
              <div className={`pt-3 border-t space-y-2 ${th.border}`}>
                <div className="text-[12px] font-black">세부 체크리스트 ({getTaskProgress(selectedTask).done}/{getTaskProgress(selectedTask).total})</div>
                {(selectedTask.subtasks || []).map((st) => (
                  <div key={st.id} className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                      <input
                        type="checkbox"
                        disabled={standalone}
                        checked={Boolean(st.done)}
                        onChange={() => updateWorkspace((p) => ({
                          ...p,
                          tasks: p.tasks.map((t) =>
                            t.id === selectedTask.id
                              ? { ...t, subtasks: (t.subtasks || []).map((x) => (x.id === st.id ? { ...x, done: !x.done } : x)) }
                              : t
                          )
                        }))}
                        className="accent-teal-600"
                      />
                      <span className={`truncate ${st.done ? 'line-through opacity-55' : ''}`}>{st.text}</span>
                    </label>
                    {!standalone && (
                      <button
                        type="button"
                        onClick={() => updateWorkspace((p) => ({
                          ...p,
                          tasks: p.tasks.map((t) =>
                            t.id === selectedTask.id ? { ...t, subtasks: (t.subtasks || []).filter((x) => x.id !== st.id) } : t
                          )
                        }))}
                        className={`p-0.5 hover:text-rose-500 cursor-pointer ${th.muted}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {!standalone && (
                  <div className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      value={newSubtaskText}
                      onChange={(e) => setNewSubtaskText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newSubtaskText.trim()) {
                          e.preventDefault();
                          const text = newSubtaskText.trim();
                          setNewSubtaskText('');
                          updateWorkspace((p) => ({
                            ...p,
                            tasks: p.tasks.map((t) => (t.id === selectedTask.id ? { ...t, subtasks: [...(t.subtasks || []), { id: uid('st'), text, done: false }] } : t))
                          }));
                        }
                      }}
                      placeholder="체크 항목 추가 후 Enter..."
                      className={`flex-1 h-8 px-2.5 rounded-lg border outline-none ${th.input}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSubtaskText.trim()) return;
                        const text = newSubtaskText.trim();
                        setNewSubtaskText('');
                        updateWorkspace((p) => ({
                          ...p,
                          tasks: p.tasks.map((t) => (t.id === selectedTask.id ? { ...t, subtasks: [...(t.subtasks || []), { id: uid('st'), text, done: false }] } : t))
                        }));
                      }}
                      className={`h-8 px-2.5 rounded-lg border font-bold cursor-pointer ${th.btnGhost}`}
                    >
                      추가
                    </button>
                  </div>
                )}
              </div>

              {/* 진행 메모 */}
              <div className={`pt-3 border-t space-y-2 ${th.border}`}>
                <div className="text-[12px] font-black">진행 메모</div>
                {(selectedTask.memos || []).map((mm) => (
                  <div key={mm.id} className={`p-2.5 rounded-xl border text-[11.5px] space-y-0.5 ${th.surfaceSub}`}>
                    <div className={`text-[10px] font-mono ${th.muted}`}>{mm.author} · {mm.at}</div>
                    <div>{mm.text}</div>
                  </div>
                ))}
                {!standalone && (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newMemoText}
                      onChange={(e) => setNewMemoText(e.target.value)}
                      placeholder="공유할 메모 입력..."
                      className={`flex-1 h-8 px-2.5 rounded-lg border outline-none ${th.input}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newMemoText.trim()) return;
                        const text = newMemoText.trim();
                        setNewMemoText('');
                        updateWorkspace((p) => ({
                          ...p,
                          tasks: p.tasks.map((t) =>
                            t.id === selectedTask.id
                              ? { ...t, memos: [...(t.memos || []), { id: uid('mm'), text, author: authUser?.name || '담당자', at: todayIso }] }
                              : t
                          )
                        }));
                      }}
                      className={`h-8 px-2.5 rounded-lg border font-bold cursor-pointer ${th.btnGhost}`}
                    >
                      등록
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* 모달 1: 새 일정 추가 */}
      {/* ============================================================= */}
      {newTaskModalOpen && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setNewTaskModalOpen(false)}>
          <form onSubmit={handleCreateTask} onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-3 text-[12px] ${th.surface}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-black">새 사역 일정 등록</h3>
              <button type="button" onClick={() => setNewTaskModalOpen(false)} className={`p-1 cursor-pointer ${th.muted}`}><X className="w-4 h-4" /></button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={taskForm.title}
              onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="일정 제목 (예: 주일 2부 예배 자막 검수)"
              className={`w-full h-9 px-3 rounded-xl border font-bold outline-none ${th.input}`}
            />
            <div className="grid grid-cols-2 gap-2">
              <select value={taskForm.projectId} onChange={(e) => setTaskForm((p) => ({ ...p, projectId: e.target.value }))} className={`h-9 px-2.5 rounded-xl border font-bold ${th.input}`}>
                <option value="">사역 선택 (선택)</option>
                {(workspace.projects || []).map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
              </select>
              <select value={taskForm.ownerId} onChange={(e) => setTaskForm((p) => ({ ...p, ownerId: e.target.value }))} className={`h-9 px-2.5 rounded-xl border font-bold ${th.input}`}>
                <option value="">담당 봉사자 (선택)</option>
                {(workspace.members || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <input type="date" value={taskForm.startDate} onChange={(e) => setTaskForm((p) => ({ ...p, startDate: e.target.value }))} className={`h-9 px-2.5 rounded-xl border font-mono ${th.input}`} />
              <input type="date" value={taskForm.endDate} onChange={(e) => setTaskForm((p) => ({ ...p, endDate: e.target.value }))} className={`h-9 px-2.5 rounded-xl border font-mono ${th.input}`} />
              <input type="number" min={0.5} max={12} step={0.5} value={taskForm.hoursPerDay} onChange={(e) => setTaskForm((p) => ({ ...p, hoursPerDay: e.target.value }))} placeholder="일일 시간(h)" className={`h-9 px-2.5 rounded-xl border font-mono font-bold ${th.input}`} />
              <select value={taskForm.priority} onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))} className={`h-9 px-2.5 rounded-xl border font-bold ${th.input}`}>
                <option value="high">우선순위: 높음</option>
                <option value="medium">우선순위: 보통</option>
                <option value="low">우선순위: 낮음</option>
              </select>
            </div>
            <select value={taskForm.linkedModule} onChange={(e) => setTaskForm((p) => ({ ...p, linkedModule: e.target.value }))} className={`w-full h-9 px-2.5 rounded-xl border font-bold ${th.input}`}>
              <option value="">해성교회 연동 페이지 (선택)</option>
              {HAESUNG_MODULES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
            <textarea rows={2} value={taskForm.notes} onChange={(e) => setTaskForm((p) => ({ ...p, notes: e.target.value }))} placeholder="간단한 메모 (선택)" className={`w-full p-2.5 rounded-xl border outline-none resize-none ${th.input}`} />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setNewTaskModalOpen(false)} className={`h-9 px-4 rounded-xl border font-bold cursor-pointer ${th.btnGhost}`}>취소</button>
              <button type="submit" style={{ backgroundColor: accent.pillBg, color: accent.pillText }} className="h-9 px-5 rounded-xl font-black cursor-pointer">등록</button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================= */}
      {/* 모달 2: 새 사역(프로젝트) 추가 */}
      {/* ============================================================= */}
      {newProjectModalOpen && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setNewProjectModalOpen(false)}>
          <form onSubmit={handleCreateProject} onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-3 text-[12px] ${th.surface}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-black">새 사역(프로젝트) 만들기</h3>
              <button type="button" onClick={() => setNewProjectModalOpen(false)} className={`p-1 cursor-pointer ${th.muted}`}><X className="w-4 h-4" /></button>
            </div>
            <input type="text" required autoFocus value={projectForm.name} onChange={(e) => setProjectForm((p) => ({ ...p, name: e.target.value }))} placeholder="사역 이름 (예: 겨울성경학교 준비)" className={`w-full h-9 px-3 rounded-xl border font-bold outline-none ${th.input}`} />
            <input type="text" value={projectForm.subtitle} onChange={(e) => setProjectForm((p) => ({ ...p, subtitle: e.target.value }))} placeholder="부서 또는 간단 설명" className={`w-full h-9 px-3 rounded-xl border outline-none ${th.input}`} />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={projectForm.dueDate} onChange={(e) => setProjectForm((p) => ({ ...p, dueDate: e.target.value }))} className={`h-9 px-2.5 rounded-xl border font-mono ${th.input}`} />
              <select value={projectForm.linkedModule} onChange={(e) => setProjectForm((p) => ({ ...p, linkedModule: e.target.value }))} className={`h-9 px-2.5 rounded-xl border font-bold ${th.input}`}>
                <option value="">연동 페이지 선택</option>
                {HAESUNG_MODULES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className={`text-[11px] font-bold ${th.muted}`}>색상</span>
              {PROJECT_COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setProjectForm((p) => ({ ...p, colorId: sw.id }))}
                  style={{ backgroundColor: sw.hex }}
                  className={`w-6 h-6 rounded-full cursor-pointer ${projectForm.colorId === sw.id ? 'ring-2 ring-offset-2 ring-current scale-110' : 'opacity-75'}`}
                />
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setNewProjectModalOpen(false)} className={`h-9 px-4 rounded-xl border font-bold cursor-pointer ${th.btnGhost}`}>취소</button>
              <button type="submit" style={{ backgroundColor: accent.pillBg, color: accent.pillText }} className="h-9 px-5 rounded-xl font-black cursor-pointer">사역 생성</button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================= */}
      {/* 모달 3: 새 봉사자 추가 */}
      {/* ============================================================= */}
      {newMemberModalOpen && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setNewMemberModalOpen(false)}>
          <form onSubmit={handleCreateMember} onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl space-y-3 text-[12px] ${th.surface}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-black">봉사자 등록</h3>
              <button type="button" onClick={() => setNewMemberModalOpen(false)} className={`p-1 cursor-pointer ${th.muted}`}><X className="w-4 h-4" /></button>
            </div>
            <input type="text" required autoFocus value={memberForm.name} onChange={(e) => setMemberForm((p) => ({ ...p, name: e.target.value }))} placeholder="이름" className={`w-full h-9 px-3 rounded-xl border font-bold outline-none ${th.input}`} />
            <input type="text" value={memberForm.role} onChange={(e) => setMemberForm((p) => ({ ...p, role: e.target.value }))} placeholder="직분 · 담당 (예: 유치부 교사, 방송팀)" className={`w-full h-9 px-3 rounded-xl border outline-none ${th.input}`} />
            <label className="block space-y-1">
              <span className={`text-[11px] font-bold ${th.muted}`}>일일 봉사 가능 시간 (h)</span>
              <input type="number" min={0.5} max={16} step={0.5} value={memberForm.dailyHours} onChange={(e) => setMemberForm((p) => ({ ...p, dailyHours: e.target.value }))} className={`w-full h-9 px-3 rounded-xl border font-mono font-bold ${th.input}`} />
            </label>
            <div className="flex items-center gap-2">
              {['#0F766E', '#2563EB', '#D97706', '#7C3AED', '#E11D48', '#0284C7'].map((hex) => (
                <button key={hex} type="button" onClick={() => setMemberForm((p) => ({ ...p, color: hex }))} style={{ backgroundColor: hex }} className={`w-6 h-6 rounded-full cursor-pointer ${memberForm.color === hex ? 'ring-2 ring-offset-2 ring-current' : 'opacity-75'}`} />
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setNewMemberModalOpen(false)} className={`h-9 px-4 rounded-xl border font-bold cursor-pointer ${th.btnGhost}`}>취소</button>
              <button type="submit" style={{ backgroundColor: accent.pillBg, color: accent.pillText }} className="h-9 px-5 rounded-xl font-black cursor-pointer">등록</button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================= */}
      {/* 모달 4: 등록 교인 명단 불러오기 (Supabase app_users 실데이터) */}
      {/* ============================================================= */}
      {importUsersModalOpen && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setImportUsersModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-3 text-[12px] ${th.surface}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-black">등록 교인에서 봉사자 불러오기</h3>
              <button type="button" onClick={() => setImportUsersModalOpen(false)} className={`p-1 cursor-pointer ${th.muted}`}><X className="w-4 h-4" /></button>
            </div>
            {loadingUsers ? (
              <div className={`py-8 text-center ${th.muted}`}>등록 교인 명단 조회 중...</div>
            ) : registeredUsers.length === 0 ? (
              <div className={`py-8 text-center ${th.muted}`}>조회된 교인이 없습니다. 직접 봉사자를 등록해 주세요.</div>
            ) : (
              <div className="max-h-72 overflow-y-auto space-y-1.5">
                {registeredUsers.map((u) => (
                  <div key={u.name} className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${th.surfaceSub}`}>
                    <div>
                      <div className="font-bold">{u.name}</div>
                      <div className={`text-[10.5px] ${th.muted}`}>{u.role}{u.church ? ` · ${u.church}` : ''}</div>
                    </div>
                    <button type="button" onClick={() => handleAddImportedUser(u)} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${th.btnGhost}`}>
                      + 추가
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* 모달 5: 실시간 공유 링크 & 캘린더 배포 */}
      {/* ============================================================= */}
      {shareModalOpen && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setShareModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-3.5 text-[12px] ${th.surface}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-black">일정 실시간 공유</h3>
              <button type="button" onClick={() => setShareModalOpen(false)} className={`p-1 cursor-pointer ${th.muted}`}><X className="w-4 h-4" /></button>
            </div>
            <p className={`leading-relaxed ${th.muted}`}>
              현재 해성교회 사역 일정표의 스냅샷 링크를 생성합니다. 링크를 받은 교역자·교사·봉사자는 로그인 없이도 모바일·태블릿·PC에서 바로 타임라인과 배정을 열람할 수 있습니다.
            </p>
            <button
              type="button"
              disabled={shareBusy}
              onClick={handlePublishShare}
              style={{ backgroundColor: accent.pillBg, color: accent.pillText }}
              className="w-full h-10 rounded-xl font-black text-[12.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${shareBusy ? 'animate-spin' : ''}`} />
              {shareBusy ? '공유 링크 생성 중...' : '노로그인 공유 링크 생성 및 복사'}
            </button>
            {shareUrlResult && (
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 ${th.surfaceSub}`}>
                <input type="text" readOnly value={shareUrlResult} className="flex-1 bg-transparent font-mono text-[11px] outline-none select-all" />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(shareUrlResult);
                    notify('공유 링크를 복사했습니다.');
                  }}
                  className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${th.btnGhost}`}
                >
                  <Copy className="w-3 h-3" /> 복사
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* 모달 6: Ctrl+K 커맨드 검색 & 해성교회 전 페이지 즉시 이동 */}
      {/* ============================================================= */}
      {searchModalOpen && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-[2px] flex items-start justify-center pt-16 p-4" onClick={() => setSearchModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden ${th.surface}`}>
            <div className={`px-4 py-3 border-b flex items-center gap-2.5 ${th.border}`}>
              <IconSearchSvg className="w-4 h-4 opacity-70" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="일정, 사역, 해성교회 페이지 검색..."
                className="flex-1 bg-transparent text-[13.5px] font-semibold outline-none"
              />
              <button type="button" onClick={() => setSearchModalOpen(false)} className={`text-[11px] font-mono ${th.muted} cursor-pointer`}>ESC</button>
            </div>

            <div className="p-3 max-h-[60vh] overflow-y-auto space-y-3 text-[12px]">
              {searchResults.tasks.length > 0 && (
                <div className="space-y-1">
                  <div className={`text-[10px] font-extrabold px-2 ${th.muted}`}>일정</div>
                  {searchResults.tasks.map((tk) => (
                    <button
                      key={tk.id}
                      type="button"
                      onClick={() => { setSelectedTaskId(tk.id); setSearchModalOpen(false); }}
                      className="w-full px-2.5 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-between cursor-pointer"
                    >
                      <span className="font-bold truncate">{tk.title}</span>
                      <span className={`font-mono text-[10.5px] ${th.muted}`}>{formatKorShortDate(tk.endDate)}</span>
                    </button>
                  ))}
                </div>
              )}

              {!standalone && searchResults.modules.length > 0 && (
                <div className="space-y-1">
                  <div className={`text-[10px] font-extrabold px-2 ${th.muted}`}>해성교회 연동 페이지 바로가기</div>
                  <div className="grid grid-cols-2 gap-1">
                    {searchResults.modules.map((mod) => (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => { setSearchModalOpen(false); handleNavigateHaesungPage(mod.id); }}
                        className={`px-2.5 py-2 rounded-xl border text-left flex items-center justify-between cursor-pointer ${th.btnGhost}`}
                      >
                        <span className="font-bold truncate">{mod.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
