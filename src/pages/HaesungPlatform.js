// src/pages/HaesungPlatform.js
// 해성유치부 통합 운영 포탈 v4 (Ultra-Precision Edition)
// - 하나바이블 공과 유튜브 공식 카탈로그 자동 매핑 + 유튜브 URL 실시간 파싱(oEmbed/AI) + 준비물·4단계 자동 기록
// - 교사 직분(전도사/목사/장로/권사/집사) · 부서직책(부장/부감/총무/회계/서기/찬양/미디어) 마스터 등록·수정 및 출석부 양방향 동기화
// - ISO 정식 QR 허브 정밀화 (중복제거 · 임시링크 진단 · 주보 QR 인라인 수정 · 확대 스캔 테스트 · 라벨 카드 PNG)
// - 교사 공지 STT 초고도화 (연속 자동재연결 · 일시정지 · 라이브 구간태그 · 실명/도메인 교정 · 카톡/액션테이블/주보2줄 3단 요약)
// - 연간 행사 Notion(표/타임라인) · Confluence(기획서/안전/예산) · Jira(칸반/이슈트래커/능동리스크대응/텍스트파싱) 워크스페이스
import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense, lazy } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Menu,
  LayoutGrid,
  BookOpen,
  ClipboardList,
  Users,
  Calendar,
  Wand2,
  MessageSquare,
  Copy,
  CheckCircle2,
  Printer,
  Download,
  Upload,
  Trash2,
  ExternalLink,
  RefreshCw,
  Send,
  Loader2,
  X,
  Search,
  Mic,
  Square,
  Play,
  Pause,
  FileText,
  Clock,
  Check,
  ChevronRight,
  ListChecks,
  Volume2,
  Settings,
  Image as ImageIcon,
  HeartHandshake,
  Phone,
  Database,
  KeyRound,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  Maximize2,
  Edit3,
  Columns,
  Table as TableIcon,
  GanttChart,
  ShieldAlert,
  Tag,
  Bell,
  GripVertical,
  Share2,
  ChevronLeft,
  Camera
} from 'lucide-react';
import { RealScannableQr } from '../components/JuboModularEngine';
import {
  ATT_KEY,
  ATT_LEGACY_KEY,
  JUBO_KEY,
  JUBO_MODULAR_KEY,
  SHARED_BIRTHDAYS_KEY,
  HANA_PRESETS_KEY,
  GEMINI_KEY_STORAGE,
  PLATFORM_KEY,
  PLATFORM_LEGACY_V3,
  PLATFORM_LEGACY_V2,
  SYNC_EVENT,
  ENV_GEMINI_KEY,
  DB_STORES,
  ART_PRESETS,
  DEFAULT_CHURCH_TITLES,
  DEFAULT_DEPT_POSITIONS,
  DEFAULT_CLASSES,
  OFFICIAL_HANA_CATALOG,
  EVENT_STAGES,
  loadJsonSafe,
  saveJsonSafe,
  broadcastHaesungSync,
  savePortalBlob,
  loadPortalBlob,
  deletePortalBlob,
  pushArtToJuboStudio,
  autoMapLessonWithCatalog,
  parseYoutubeLessonUrl,
  formatTeacherDisplayRole,
  formatKRW,
  formatBytes,
  formatDuration,
  calcDDay,
  getNextSundayInfo,
  extractYoutubeId,
  validateQrUrl,
  downloadSvgElementAsPng,
  computeLiveTelemetry,
  appendTalentToAttendance,
  appendNewsToJuboStudio,
  refineKoreanChurchTranscript,
  analyzeTeacherSttLocally,
  analyzeTeacherSttWithGemini,
  transcribeAndAnalyzeAudioWithGemini,
  polishNoticeTextWithGemini,
  normalizeEventItem,
  evaluateEventHealth,
  parseEventFromRawTextLocally,
  parseEventFromRawTextWithGemini,
  composeArtPrompt,
  generateNanoBananaImage,
} from '../components/HaesungPortalCore';

const HaesungCurriculum = lazy(() => import('./HaesungCurriculum'));
const HaesungArtStudio = lazy(() => import('./HaesungArtStudio'));
const HaesungParentReport = lazy(() => import('./HaesungParentReport'));
const WeeklyActivityAlbum = lazy(() => import('../components/WeeklyActivityAlbum'));
import { readLocalWeeklyPhotos, WEEKLY_ALBUM_EVENT } from '../lib/weeklyActivitySync';

const VIDEO_CATEGORY_OPTIONS = ['공과시연', '성경스토리', '단원송(찬양)', '단원 챈트', '교사 참고'];

const PORTAL_TABS = [
  { id: 'overview', label: '통합 관제', shortLabel: '관제', icon: LayoutGrid },
  { id: 'curriculum', label: '하나바이블 공과', shortLabel: '공과', icon: BookOpen },
  { id: 'comms', label: '교사STT·알림장·QR', shortLabel: '알림·QR', icon: MessageSquare },
  { id: 'art', label: '시각자료·작화', shortLabel: '작화', icon: ImageIcon },
  { id: 'activity', label: '주간 활동내역', shortLabel: '활동앨범', icon: Camera },
  { id: 'people', label: '교사·출결·달란트', shortLabel: '교사·달란트', icon: Users },
  { id: 'events', label: '연간 행사', shortLabel: '행사', icon: Calendar }
];

function normalizeLesson(c) {
  return {
    id: c.id || `hana_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    course: c.course || '6과정 2학기',
    unit: c.unit || c.unitNo || '',
    lesson: c.lesson || c.lessonNo || '',
    date: c.date || '',
    title: c.title || c.sermonTitle || '',
    bigIdea: c.bigIdea || '',
    verse: c.verse || c.sermonVerse || '',
    chant: c.chant || c.chantVerse || '',
    song: c.song || c.themeSongTitle || '',
    materials: c.materials || '',
    status: c.status || '예정',
    keyPoints: Array.isArray(c.keyPoints) ? c.keyPoints : [],
    steps: { intro: '', activity: '', apply: '', prayer: '', ...(c.steps || {}) },
    videos: Array.isArray(c.videos) ? c.videos : [],
    attachments: Array.isArray(c.attachments) ? c.attachments : [],
    externalLinks: Array.isArray(c.externalLinks) ? c.externalLinks : []
  };
}

function loadPortalState() {
  const v4 = loadJsonSafe(PLATFORM_KEY, null);
  const prev = !v4 ? loadJsonSafe(PLATFORM_LEGACY_V3, null) || loadJsonSafe(PLATFORM_LEGACY_V2, null) : null;
  const saved = v4 || prev || {};

  let curriculum = Array.isArray(saved.curriculum) ? saved.curriculum.map(normalizeLesson) : [];
  // v3 -> v4 최초 업그레이드 시 영상이 비어있는 기존 공과에 공식 유튜브/준비물 자동 매핑
  if (!v4 && curriculum.length > 0) {
    curriculum = curriculum.map((c) => (c.videos.length === 0 ? autoMapLessonWithCatalog(c).updated : c));
  }
  if (curriculum.length === 0) {
    const presets = loadJsonSafe(HANA_PRESETS_KEY, []);
    if (Array.isArray(presets) && presets.length > 0) {
      curriculum = presets.map((p, idx) =>
        autoMapLessonWithCatalog(
          normalizeLesson({
            id: p.id || `preset_${idx}`,
            unit: p.unitNo || '',
            lesson: p.lessonNo || '',
            title: p.sermonTitle || p.unitTitle || '',
            verse: p.sermonVerse || '',
            chant: p.chantVerse || '',
            song: p.themeSongTitle || '',
            status: idx === 0 ? '진행중' : '예정'
          })
        ).updated
      );
    }
  }

  const events = Array.isArray(saved.events)
    ? saved.events
        .filter((e) => e.category !== 'VBS' && !String(e.title || '').includes('여름성경학교'))
        .map(normalizeEventItem)
    : [];

  return {
    curriculum,
    events,
    qrs: Array.isArray(saved.qrs) ? saved.qrs : [],
    sttHistory: Array.isArray(saved.sttHistory) ? saved.sttHistory : [],
    gallery: Array.isArray(saved.gallery) ? saved.gallery : [],
    churchTitles:
      Array.isArray(saved.churchTitles) && saved.churchTitles.length ? saved.churchTitles : DEFAULT_CHURCH_TITLES,
    deptPositions:
      Array.isArray(saved.deptPositions) && saved.deptPositions.length ? saved.deptPositions : DEFAULT_DEPT_POSITIONS
  };
}

// =====================================================================
// 메인 해성유치부 통합 운영 포탈 v4
// =====================================================================

// =====================================================================
// 상용 SaaS급 인터랙티브 차트 1: 월별 출결 · 헌금 복합 차트 (소프트 파스텔 튜닝)
// (유려한 곡선 무빙 라이트닝 · 발광 오브 · 포인트 확장 · 전월 대비 증가분 Δ · 백라이트)
// =====================================================================
function ProAttendanceOfferingChart({ monthlyStats = [], overallRate = 0, isDark = false }) {
  const rows = useMemo(() => {
    const base = Array.isArray(monthlyStats) && monthlyStats.length > 0 ? monthlyStats : [];
    return base.map((m, idx) => {
      const monthNum = m.month ?? m.m ?? idx + 1;
      const label = m.label || `${monthNum}월`;
      const avgStudent = Number(m.avgStudent ?? m.avgPresent ?? m.studentAvg ?? m.present ?? m.students ?? 0);
      const offering = Number(m.offering ?? m.totalOffering ?? m.offeringTotal ?? m.amount ?? 0);
      return { monthNum, label, avgStudent, offering };
    });
  }, [monthlyStats]);

  const latestActiveIdx = useMemo(() => {
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i].avgStudent > 0 || rows[i].offering > 0) return i;
    }
    return Math.max(0, rows.length - 1);
  }, [rows]);

  const [hoverIdx, setHoverIdx] = useState(null);
  const [backlightOn, setBacklightOn] = useState(true);

  const activeIdx = hoverIdx !== null && rows[hoverIdx] ? hoverIdx : latestActiveIdx;
  const activeRow = rows[activeIdx] || null;
  const prevRow = activeIdx > 0 ? rows[activeIdx - 1] : null;

  const studentDelta = activeRow && prevRow ? +(activeRow.avgStudent - prevRow.avgStudent).toFixed(1) : 0;
  const offeringDelta = activeRow && prevRow ? activeRow.offering - prevRow.offering : 0;

  if (!rows.length) {
    return (
      <div className={`h-[260px] rounded-2xl border border-dashed flex items-center justify-center text-[12px] ${isDark ? 'border-slate-800 text-slate-500' : 'border-stone-200 text-stone-400'}`}>
        출석부 데이터가 연동되면 월별 출결·헌금 그래프가 표시됩니다.
      </div>
    );
  }

  const W = 680;
  const H = 252;
  const padL = 36;
  const padR = 46;
  const padT = 26;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxStu = Math.max(10, ...rows.map((r) => r.avgStudent)) * 1.16;
  const maxOff = Math.max(50000, ...rows.map((r) => r.offering)) * 1.16;
  const stepX = plotW / Math.max(1, rows.length);
  const barW = Math.min(24, Math.max(12, stepX * 0.42));

  const points = rows.map((r, i) => {
    const cx = padL + stepX * i + stepX / 2;
    const barH = Math.max(0, (r.avgStudent / maxStu) * plotH);
    const barY = padT + plotH - barH;
    const lineY = padT + plotH - (r.offering / maxOff) * plotH;
    return { ...r, i, cx, barH, barY, lineY, hasOff: r.offering > 0 };
  });

  const linePts = points.filter((p) => p.hasOff);
  const buildSmoothPath = (pts) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].cx} ${pts[0].lineY}`;
    let d = `M ${pts[0].cx.toFixed(1)} ${pts[0].lineY.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midX = ((p0.cx + p1.cx) / 2).toFixed(1);
      d += ` C ${midX} ${p0.lineY.toFixed(1)}, ${midX} ${p1.lineY.toFixed(1)}, ${p1.cx.toFixed(1)} ${p1.lineY.toFixed(1)}`;
    }
    return d;
  };

  const linePath = buildSmoothPath(linePts);
  const areaPath =
    linePts.length > 1
      ? `${linePath} L ${linePts[linePts.length - 1].cx.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${linePts[0].cx.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const activePt = points[activeIdx] || null;
  const fmtMan = (v) => (v >= 10000 ? `${Math.round(v / 10000)}만` : v > 0 ? `${Math.round(v / 1000)}천` : '0');

  return (
    <div className="space-y-3 select-none">
      <style>{`
        @keyframes hp4FluidTrail {
          0% { stroke-dashoffset: 100; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes hp4PulseRing {
          0% { transform: scale(1); opacity: 0.72; }
          100% { transform: scale(2.4); opacity: 0; }
        }
        .hp4-fluid-trail {
          stroke-dasharray: 22 78;
          animation: hp4FluidTrail 4.2s linear infinite;
        }
        .hp4-fluid-core {
          stroke-dasharray: 8 92;
          animation: hp4FluidTrail 4.2s linear infinite;
        }
        .hp4-pulse-dot {
          transform-box: fill-box;
          transform-origin: center;
          animation: hp4PulseRing 1.9s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
      `}</style>

      {/* 상단 인터랙티브 HUD (파스텔 소프트 톤) */}
      <div className={`px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition-colors ${isDark ? 'bg-[#121622] border-slate-800' : 'bg-[#FBF9F6] border-[#EDE7DF]'}`}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
          <span className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-[11px] ${isDark ? 'bg-[#F2A68D]/20 text-[#F8C4B4]' : 'bg-[#FDECE6] text-[#B85741]'}`}>
            {activeRow?.label || '-'}
          </span>

          <div className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F29E85]" />
            <span className={isDark ? 'text-slate-400' : 'text-[#78716C]'}>출석</span>
            <span className="font-mono font-black hp4-tabular">{activeRow?.avgStudent ?? 0}명</span>
            {prevRow && studentDelta !== 0 && (
              <span className={`text-[10.5px] font-mono font-bold px-1.5 py-[1px] rounded-md ${studentDelta > 0 ? 'bg-[#ECFDF5] text-[#059669] dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-[#FFF1F2] text-[#E11D48] dark:bg-rose-500/15 dark:text-rose-300'}`}>
                {studentDelta > 0 ? `▲ +${studentDelta}` : `▼ ${studentDelta}`}
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#8BB8F1]" />
            <span className={isDark ? 'text-slate-400' : 'text-[#78716C]'}>헌금</span>
            <span className="font-mono font-black hp4-tabular">{formatKRW(activeRow?.offering || 0)}</span>
            {prevRow && offeringDelta !== 0 && (
              <span className={`text-[10.5px] font-mono font-bold px-1.5 py-[1px] rounded-md ${offeringDelta > 0 ? 'bg-[#EFF6FF] text-[#3B82F6] dark:bg-sky-500/15 dark:text-sky-300' : 'bg-[#FEF7E6] text-[#B47B2B] dark:bg-amber-500/15 dark:text-amber-300'}`}>
                {offeringDelta > 0 ? `▲ +${formatKRW(offeringDelta)}` : `▼ ${formatKRW(offeringDelta)}`}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`hidden sm:inline text-[11px] font-mono font-bold ${isDark ? 'text-slate-400' : 'text-[#78716C]'}`}>
            연평균 {overallRate}%
          </span>
          <button
            type="button"
            onClick={() => setBacklightOn((v) => !v)}
            className={`h-6 px-2.5 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
              backlightOn
                ? isDark
                  ? 'bg-[#F2A68D]/15 border-[#F2A68D]/45 text-[#F8C4B4] shadow-[0_0_12px_rgba(242,166,141,0.22)]'
                  : 'bg-[#FFF3EE] border-[#F4C2B3] text-[#B85741]'
                : isDark
                ? 'bg-slate-900 border-slate-700 text-slate-500'
                : 'bg-white border-stone-200 text-stone-400'
            }`}
          >
            백라이트 {backlightOn ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* 메인 인터랙티브 SVG 그래프 */}
      <div className="relative w-full overflow-hidden rounded-xl">
        {/* 소프트 파스텔 백라이트 오라 */}
        {backlightOn && activePt && (
          <div
            className="pointer-events-none absolute top-0 bottom-6 w-40 -translate-x-1/2 rounded-full blur-2xl transition-all duration-300"
            style={{
              left: `${(activePt.cx / W) * 100}%`,
              background: isDark
                ? 'radial-gradient(circle, rgba(242,158,133,0.22) 0%, rgba(139,184,241,0.16) 55%, transparent 78%)'
                : 'radial-gradient(circle, rgba(242,158,133,0.22) 0%, rgba(147,197,253,0.16) 55%, transparent 78%)'
            }}
          />
        )}

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block relative z-10" onMouseLeave={() => setHoverIdx(null)}>
          <defs>
            <linearGradient id="hp4BarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? '#F5B5A1' : '#F6B8A5'} />
              <stop offset="100%" stopColor={isDark ? '#D47B63' : '#E58D75'} />
            </linearGradient>
            <linearGradient id="hp4BarActiveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBA78E" />
              <stop offset="100%" stopColor="#E0735B" />
            </linearGradient>
            <linearGradient id="hp4AreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity={isDark ? '0.24' : '0.22'} />
              <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="hp4LineStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7DAEF0" />
              <stop offset="50%" stopColor="#A594F9" />
              <stop offset="100%" stopColor="#F29E85" />
            </linearGradient>
            <linearGradient id="hp4BeamTrail" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.3" />
            </linearGradient>
            <filter id="hp4SoftGlow" x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 가로 기준선 & 좌우 축 라벨 */}
          {[0, 0.5, 1].map((ratio, idx) => {
            const y = padT + plotH * (1 - ratio);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  x2={W - padR}
                  y1={y}
                  y2={y}
                  stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(120,113,108,0.10)'}
                  strokeDasharray={ratio === 0 ? undefined : '4 4'}
                />
                <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="9.5" fill={isDark ? '#64748B' : '#A8A29E'} fontFamily="monospace">
                  {Math.round(maxStu * ratio)}
                </text>
                <text x={W - padR + 8} y={y + 3} textAnchor="start" fontSize="9.5" fill={isDark ? '#64748B' : '#A8A29E'} fontFamily="monospace">
                  {fmtMan(maxOff * ratio)}
                </text>
              </g>
            );
          })}

          {/* 활성 월 수직 가이드라인 */}
          {activePt && (
            <line
              x1={activePt.cx}
              x2={activePt.cx}
              y1={padT - 6}
              y2={padT + plotH}
              stroke={isDark ? 'rgba(242,158,133,0.45)' : 'rgba(224,115,91,0.32)'}
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
          )}

          {/* 헌금 추이 파스텔 면적 */}
          {areaPath && <path d={areaPath} fill="url(#hp4AreaGrad)" />}

          {/* 월별 학생 출석 막대 (소프트 피치 파스텔) */}
          {points.map((p) => {
            const isAct = p.i === activeIdx;
            return (
              <g key={`bar_${p.i}`}>
                <rect
                  x={p.cx - barW / 2}
                  y={p.barY}
                  width={barW}
                  height={Math.max(2, p.barH)}
                  rx={7}
                  fill={isAct ? 'url(#hp4BarActiveGrad)' : 'url(#hp4BarGrad)'}
                  opacity={hoverIdx === null ? 0.88 : isAct ? 1 : 0.42}
                  filter={backlightOn && isAct ? 'url(#hp4SoftGlow)' : undefined}
                  className="transition-all duration-200"
                />
                <text
                  x={p.cx}
                  y={H - 10}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={isAct ? '800' : '600'}
                  fill={isAct ? (isDark ? '#F5B5A1' : '#C8644B') : isDark ? '#64748B' : '#78716C'}
                >
                  {p.label}
                </text>
              </g>
            );
          })}

          {/* 헌금 추이 곡선 + 유려한 무빙 라이트닝 (pathLength=100 무끊김 루프 + 발광 오브) */}
          {linePath && (
            <>
              <path
                id="hp4OfferingCurve"
                d={linePath}
                pathLength="100"
                fill="none"
                stroke="url(#hp4LineStroke)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {backlightOn && (
                <>
                  <path
                    d={linePath}
                    pathLength="100"
                    fill="none"
                    stroke="url(#hp4BeamTrail)"
                    strokeWidth="5.2"
                    strokeLinecap="round"
                    opacity="0.55"
                    filter="url(#hp4SoftGlow)"
                    className="hp4-fluid-trail"
                  />
                  <path
                    d={linePath}
                    pathLength="100"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    opacity="0.92"
                    className="hp4-fluid-core"
                  />
                  <circle r="4.2" fill="#FFFFFF" filter="url(#hp4SoftGlow)" opacity="0.95">
                    <animateMotion dur="4.2s" repeatCount="indefinite" rotate="auto">
                      <mpath href="#hp4OfferingCurve" />
                    </animateMotion>
                  </circle>
                </>
              )}
            </>
          )}

          {/* 데이터 포인트 (마우스·터치 시 포인트 확장 + 펄스 링) */}
          {linePts.map((p) => {
            const isAct = p.i === activeIdx;
            return (
              <g key={`pt_${p.i}`}>
                {isAct && backlightOn && (
                  <circle
                    cx={p.cx}
                    cy={p.lineY}
                    r={7}
                    fill="none"
                    stroke="#93C5FD"
                    strokeWidth="2"
                    className="hp4-pulse-dot"
                  />
                )}
                <circle
                  cx={p.cx}
                  cy={p.lineY}
                  r={isAct ? 6.5 : 3.6}
                  fill={isAct ? '#7DAEF0' : isDark ? '#0F172A' : '#FFFFFF'}
                  stroke={isAct ? '#FFFFFF' : '#7DAEF0'}
                  strokeWidth={isAct ? 2.5 : 2}
                  filter={backlightOn && isAct ? 'url(#hp4SoftGlow)' : undefined}
                  className="transition-all duration-200"
                />
              </g>
            );
          })}

          {/* 마우스·터치 히트존 */}
          {points.map((p) => (
            <rect
              key={`hit_${p.i}`}
              x={p.cx - stepX / 2}
              y={padT - 8}
              width={stepX}
              height={plotH + 30}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(p.i)}
              onTouchStart={() => setHoverIdx(p.i)}
              onClick={() => setHoverIdx(p.i)}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

// =====================================================================
// 상용 SaaS급 인터랙티브 차트 2: 반별 출석률 · 누적 달란트 (파스텔 + 좌→우 라이트닝 웨이브)
// =====================================================================
const PASTEL_CLASS_DOTS = ['#F29E85', '#8BB8F1', '#EBB86B', '#B8A0EE', '#7CC9B0', '#F09BB2', '#A3C4E8'];

function ProClassBreakdownChart({ classStats = [], studentRows = [], isDark = false, selectedClass = '전체', onSelectClass }) {
  const [hoveredCls, setHoveredCls] = useState('');

  // studentRows 기반 반별 실제 달란트 합계 보정 (0T 누락 완벽 방지)
  const talentByClass = useMemo(() => {
    const map = {};
    (studentRows || []).forEach((s) => {
      const k = s.className || '미배정';
      map[k] = (map[k] || 0) + (Number(s.totalTalent) || 0);
    });
    return map;
  }, [studentRows]);

  const enriched = useMemo(
    () =>
      (classStats || []).map((c, idx) => {
        const name = c.className || c.name || '미배정';
        const directTalent = Number(c.totalTalent ?? c.talentPool ?? c.talentSum ?? c.sumTalent ?? c.talent ?? 0);
        const talent = directTalent > 0 ? directTalent : talentByClass[name] || 0;
        return {
          name,
          count: c.count ?? c.studentCount ?? 0,
          teacher: c.teacherName || c.teacher || '',
          rate: Math.max(0, Math.min(100, Number(c.rate ?? c.attendanceRate ?? 0))),
          talent,
          dotColor: PASTEL_CLASS_DOTS[idx % PASTEL_CLASS_DOTS.length],
          idx
        };
      }),
    [classStats, talentByClass]
  );

  const maxTalent = Math.max(100, ...enriched.map((c) => c.talent));

  if (!enriched.length) {
    return (
      <div className={`p-6 rounded-xl border border-dashed text-center text-[12px] ${isDark ? 'border-slate-800 text-slate-500' : 'border-stone-200 text-stone-400'}`}>
        반별 출석 데이터가 없습니다.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <style>{`
        @keyframes hp4BarLightSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          20% { opacity: 0.85; }
          80% { opacity: 0.85; }
          100% { transform: translateX(260%); opacity: 0; }
        }
        .hp4-bar-sweep {
          animation: hp4BarLightSweep 3.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
      `}</style>

      {enriched.map((c) => {
        const talentPct = c.talent > 0 ? Math.max(8, Math.round((c.talent / maxTalent) * 100)) : 0;
        const isHot = hoveredCls === c.name || selectedClass === c.name;
        const sweepDelay = `${(c.idx * 0.26).toFixed(2)}s`;

        return (
          <button
            key={c.name}
            type="button"
            onMouseEnter={() => setHoveredCls(c.name)}
            onMouseLeave={() => setHoveredCls('')}
            onClick={() => onSelectClass && onSelectClass(c.name)}
            className={`w-full p-3 rounded-xl border text-left transition-all duration-200 cursor-pointer relative overflow-hidden ${
              isHot
                ? isDark
                  ? 'bg-[#1A202E] border-[#F2A68D]/50 shadow-[0_0_20px_rgba(242,166,141,0.14)] -translate-y-[1px]'
                  : 'bg-white border-[#F2B5A0] shadow-[0_6px_18px_rgba(232,141,114,0.12)] -translate-y-[1px]'
                : isDark
                ? 'bg-[#161B26] border-slate-800/90 hover:border-slate-700'
                : 'bg-[#FBF9F6] border-[#EDE7DF] hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 transition-transform duration-200 ${isHot ? 'scale-125' : ''}`}
                  style={{
                    backgroundColor: c.dotColor,
                    boxShadow: isHot ? `0 0 8px ${c.dotColor}` : 'none'
                  }}
                />
                <span className="text-[13px] font-black truncate">{c.name}</span>
                <span className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-[#78716C]'}`}>
                  {c.count}명{c.teacher ? ` · ${c.teacher}` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-[11.5px] font-mono font-black hp4-tabular shrink-0">
                <span className={isDark ? 'text-[#F5B5A1]' : 'text-[#C8644B]'}>출석 {c.rate}%</span>
                <span className={isDark ? 'text-[#93C5FD]' : 'text-[#4A7EC2]'}>{c.talent.toLocaleString()}T</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {/* 출석률 바: 소프트 피치 파스텔 + 좌→우 라이트닝 웨이브 */}
              <div className={`h-2 rounded-full overflow-hidden relative ${isDark ? 'bg-slate-800' : 'bg-[#EFEAE4]'}`}>
                <div
                  className="h-full rounded-full relative overflow-hidden transition-all duration-500"
                  style={{
                    width: `${c.rate}%`,
                    background: 'linear-gradient(90deg, #F7C3B0 0%, #EE9379 100%)',
                    boxShadow: isHot ? '0 0 10px rgba(238,147,121,0.6)' : 'none'
                  }}
                >
                  <span
                    className="hp4-bar-sweep absolute inset-y-0 left-0 w-1/2 pointer-events-none"
                    style={{
                      animationDelay: sweepDelay,
                      background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.85) 50%, transparent 100%)'
                    }}
                  />
                </div>
              </div>

              {/* 누적 달란트 바: 소프트 스카이-라벤더 파스텔 + 좌→우 라이트닝 웨이브 */}
              <div className={`h-2 rounded-full overflow-hidden relative ${isDark ? 'bg-slate-800' : 'bg-[#EFEAE4]'}`}>
                <div
                  className="h-full rounded-full relative overflow-hidden transition-all duration-500"
                  style={{
                    width: `${talentPct}%`,
                    background: 'linear-gradient(90deg, #B5D2FA 0%, #83B1EE 100%)',
                    boxShadow: isHot ? '0 0 10px rgba(131,177,238,0.55)' : 'none'
                  }}
                >
                  <span
                    className="hp4-bar-sweep absolute inset-y-0 left-0 w-1/2 pointer-events-none"
                    style={{
                      animationDelay: `${(c.idx * 0.26 + 0.5).toFixed(2)}s`,
                      background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.85) 50%, transparent 100%)'
                    }}
                  />
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default function HaesungPlatform({
  initialModule = 'overview',
  isDarkMode,
  setActiveScreen,
  onBack,
  setIsSidebarOpen,
  authUser = null
}) {
  const [sysDark, setSysDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSysDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  const isDark = typeof isDarkMode === 'boolean' ? isDarkMode : sysDark;

  const resolveTab = (mod) => {
    if (mod === 'teachers') return 'people';
    if (PORTAL_TABS.some((t) => t.id === mod)) return mod;
    return 'overview';
  };
  const [activeTab, setActiveTab] = useState(() => resolveTab(initialModule));
  useEffect(() => {
    if (initialModule) setActiveTab(resolveTab(initialModule));
  }, [initialModule]);

  const [attData, setAttData] = useState(() => loadJsonSafe(ATT_KEY, null) || loadJsonSafe(ATT_LEGACY_KEY, null));
  const [juboData, setJuboData] = useState(() => loadJsonSafe(JUBO_KEY, null));
  const [juboModular, setJuboModular] = useState(() => loadJsonSafe(JUBO_MODULAR_KEY, null));
  const [sharedBirthdays, setSharedBirthdays] = useState(() => loadJsonSafe(SHARED_BIRTHDAYS_KEY, []));
  const [liveLessonsV3, setLiveLessonsV3] = useState(() => loadJsonSafe('haesung_curriculum_lessons_v3', []));
  const [liveArtGallery, setLiveArtGallery] = useState(() => loadJsonSafe('haesung_art_studio_gallery_v1', []));
  const [weeklyPhotoCount, setWeeklyPhotoCount] = useState(() => readLocalWeeklyPhotos().length);
  const [portal, setPortal] = useState(loadPortalState);
  const [geminiApiKey, setGeminiApiKey] = useState(() => localStorage.getItem(GEMINI_KEY_STORAGE) || ENV_GEMINI_KEY || '');

  const [showSearchModal, setShowSearchModal] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const backupFileRef = useRef(null);

  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);
  const mainScrollRef = useRef(null);

  // iOS Safari 탭 진입/전환 시 스크롤 잠김 방지
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const el = mainScrollRef.current;
      if (el) {
        el.scrollTop = 1;
        el.scrollTop = 0;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [activeTab]);
  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2800);
  }, []);

  useEffect(() => {
    saveJsonSafe(PLATFORM_KEY, portal);
  }, [portal]);

  const refreshAllLinkedStores = useCallback(() => {
    setAttData(loadJsonSafe(ATT_KEY, null) || loadJsonSafe(ATT_LEGACY_KEY, null));
    setJuboData(loadJsonSafe(JUBO_KEY, null));
    setJuboModular(loadJsonSafe(JUBO_MODULAR_KEY, null));
    setSharedBirthdays(loadJsonSafe(SHARED_BIRTHDAYS_KEY, []));
    setLiveLessonsV3(loadJsonSafe('haesung_curriculum_lessons_v3', []));
    setLiveArtGallery(loadJsonSafe('haesung_art_studio_gallery_v1', []));
    setWeeklyPhotoCount(readLocalWeeklyPhotos().length);
  }, []);

  useEffect(() => {
    window.addEventListener(SYNC_EVENT, refreshAllLinkedStores);
    window.addEventListener('storage', refreshAllLinkedStores);
    window.addEventListener(WEEKLY_ALBUM_EVENT, refreshAllLinkedStores);
    return () => {
      window.removeEventListener(SYNC_EVENT, refreshAllLinkedStores);
      window.removeEventListener('storage', refreshAllLinkedStores);
      window.removeEventListener(WEEKLY_ALBUM_EVENT, refreshAllLinkedStores);
    };
  }, [refreshAllLinkedStores]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearchModal((v) => !v);
      } else if (e.key === 'Escape') {
        setShowSearchModal(false);
        setShowSettingsModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const goScreen = (screenId) => {
    if (typeof setActiveScreen === 'function') setActiveScreen(screenId);
    else window.dispatchEvent(new CustomEvent('app:navigate', { detail: { screen: screenId } }));
  };
  const handleGoBack = () => (typeof onBack === 'function' ? onBack() : goScreen('home'));
  const handleOpenSidebar = () =>
    typeof setIsSidebarOpen === 'function' ? setIsSidebarOpen(true) : window.dispatchEvent(new CustomEvent('app:open-sidebar'));

  const telemetry = useMemo(
    () => computeLiveTelemetry(attData, juboData, sharedBirthdays, portal.events),
    [attData, juboData, sharedBirthdays, portal.events]
  );
  const nextSunday = useMemo(() => getNextSundayInfo(), []);
  const teacherNames = useMemo(() => telemetry.teacherRows.map((t) => t.name), [telemetry.teacherRows]);
  const studentNames = useMemo(() => telemetry.studentRows.map((s) => s.name), [telemetry.studentRows]);

  // ===================================================================
  // TAB 2: 하나바이블 공과 — 유튜브 자동 파싱 & 카탈로그 자동 매핑
  // ===================================================================
  const [selectedLessonId, setSelectedLessonId] = useState(portal.curriculum[0]?.id || '');
  const [lessonSearch, setLessonSearch] = useState('');
  const [showAddLessonModal, setShowAddLessonModal] = useState(false);
  const [isParsingYt, setIsParsingYt] = useState(false);
  const [newLessonForm, setNewLessonForm] = useState({
    course: '6과정 2학기',
    unit: '12단원',
    lesson: '',
    date: nextSunday.iso,
    title: '',
    bigIdea: '',
    verse: '',
    chant: '',
    song: '',
    materials: '',
    videoUrl: ''
  });

  const activeLesson = useMemo(
    () => portal.curriculum.find((c) => c.id === selectedLessonId) || portal.curriculum[0] || null,
    [portal.curriculum, selectedLessonId]
  );

  const [activeVideoId, setActiveVideoId] = useState('');
  useEffect(() => {
    setActiveVideoId(activeLesson?.videos?.[0]?.id || '');
  }, [activeLesson?.id]);

  const activeVideo = useMemo(() => {
    if (!activeLesson?.videos?.length) return null;
    return activeLesson.videos.find((v) => v.id === activeVideoId) || activeLesson.videos[0];
  }, [activeLesson, activeVideoId]);

  const [newVideoForm, setNewVideoForm] = useState({ category: '공과시연', title: '', url: '' });
  const [newKeyPoint, setNewKeyPoint] = useState('');
  const [newExtLink, setNewExtLink] = useState({ label: '', url: '' });
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const materialInputRef = useRef(null);

  const updateLesson = useCallback((id, patch) => {
    setPortal((prev) => ({
      ...prev,
      curriculum: prev.curriculum.map((c) => (c.id === id ? { ...c, ...patch } : c))
    }));
  }, []);

  const filteredCurriculum = useMemo(() => {
    const q = lessonSearch.trim().toLowerCase();
    if (!q) return portal.curriculum;
    return portal.curriculum.filter((c) =>
      [c.course, c.unit, c.lesson, c.title, c.verse, c.bigIdea, c.materials].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    );
  }, [portal.curriculum, lessonSearch]);

  // 전체 공과 유튜브 + 준비물 + 4단계 일괄 자동 매핑
  const handleAutoMapAllLessons = () => {
    let mappedCount = 0;
    setPortal((prev) => {
      const next = prev.curriculum.map((c) => {
        const res = autoMapLessonWithCatalog(c);
        if (res.matched) mappedCount++;
        return res.updated;
      });
      return { ...prev, curriculum: next };
    });
    showToast(`${mappedCount}개 공과에 공식 하나바이블 유튜브 영상·준비물·4단계 가이드 자동 매핑 완료`);
  };

  // 공식 하나바이블 6과정 2학기 전체 6과(40~44과 + 성탄주일) 불러오기
  const handleImportFullHanaCatalog = () => {
    let added = 0;
    setPortal((prev) => {
      const ids = new Set(prev.curriculum.map((c) => c.id));
      const toAdd = OFFICIAL_HANA_CATALOG.filter((c) => !ids.has(c.id)).map(normalizeLesson);
      added = toAdd.length;
      if (!toAdd.length) return prev;
      return { ...prev, curriculum: [...toAdd, ...prev.curriculum] };
    });
    setSelectedLessonId(OFFICIAL_HANA_CATALOG[OFFICIAL_HANA_CATALOG.length - 1].id);
    showToast(added ? `공식 6과정 2학기 ${added}개 공과(유튜브·준비물·지도안 포함) 등록 완료` : '공식 6과정 2학기 공과가 이미 모두 등록되어 있습니다.');
  };

  // 유튜브 URL 실시간 파싱 -> 영상 추가 + 주제/준비물/4단계 자동 기록
  const handleParseAndAttachYoutube = async (e) => {
    if (e) e.preventDefault();
    if (!activeLesson) return;
    if (!newVideoForm.url.trim()) return showToast('유튜브 링크(URL)를 먼저 붙여넣어 주세요.');

    setIsParsingYt(true);
    try {
      const parsed = await parseYoutubeLessonUrl(newVideoForm.url, geminiApiKey);
      const exists = activeLesson.videos.some((v) => extractYoutubeId(v.url) === parsed.ytId);
      const vObj = {
        id: `v_${Date.now()}`,
        category: newVideoForm.category || parsed.category,
        title: newVideoForm.title.trim() || parsed.videoTitle,
        url: parsed.url
      };
      const nextVideos = exists ? activeLesson.videos : [...activeLesson.videos, vObj];

      // 비어있는 필드(또는 공식 카탈로그 정밀 매칭 시) 자동 채움
      const patch = {
        videos: nextVideos,
        bigIdea: activeLesson.bigIdea?.trim() ? activeLesson.bigIdea : parsed.bigIdea || activeLesson.bigIdea,
        materials: activeLesson.materials?.trim() ? activeLesson.materials : parsed.materials || activeLesson.materials,
        verse: activeLesson.verse?.trim() ? activeLesson.verse : parsed.verse || activeLesson.verse,
        chant: activeLesson.chant?.trim() ? activeLesson.chant : parsed.chant || activeLesson.chant,
        song: activeLesson.song?.trim() ? activeLesson.song : parsed.song || activeLesson.song,
        keyPoints: activeLesson.keyPoints?.length ? activeLesson.keyPoints : parsed.keyPoints || [],
        steps: {
          intro: activeLesson.steps?.intro?.trim() ? activeLesson.steps.intro : parsed.steps?.intro || '',
          activity: activeLesson.steps?.activity?.trim() ? activeLesson.steps.activity : parsed.steps?.activity || '',
          apply: activeLesson.steps?.apply?.trim() ? activeLesson.steps.apply : parsed.steps?.apply || '',
          prayer: activeLesson.steps?.prayer?.trim() ? activeLesson.steps.prayer : parsed.steps?.prayer || ''
        }
      };

      updateLesson(activeLesson.id, patch);
      if (!exists) setActiveVideoId(vObj.id);
      setNewVideoForm({ category: parsed.category, title: '', url: '' });
      showToast(`[${parsed.source}] 영상 연결 및 주제·준비물 자동 기록 완료`);
    } catch (err) {
      showToast(err.message);
    } finally {
      setIsParsingYt(false);
    }
  };

  // 신규 공과 모달에서 유튜브 URL 자동 파싱
  const handleParseNewLessonModalUrl = async () => {
    if (!newLessonForm.videoUrl.trim()) return showToast('유튜브 링크를 입력해 주세요.');
    setIsParsingYt(true);
    try {
      const p = await parseYoutubeLessonUrl(newLessonForm.videoUrl, geminiApiKey);
      setNewLessonForm((prev) => ({
        ...prev,
        course: p.course || prev.course,
        unit: p.unit || prev.unit,
        lesson: p.lesson || prev.lesson,
        title: p.title || prev.title,
        bigIdea: p.bigIdea || prev.bigIdea,
        verse: p.verse || prev.verse,
        chant: p.chant || prev.chant,
        song: p.song || prev.song,
        materials: p.materials || prev.materials
      }));
      showToast(`[${p.source}] 공과 정보 자동 채움 완료`);
    } catch (err) {
      showToast(err.message);
    } finally {
      setIsParsingYt(false);
    }
  };

  const handleCreateLesson = (e) => {
    e.preventDefault();
    if (!newLessonForm.title.trim()) return showToast('공과 제목을 입력해 주세요.');
    const ytId = extractYoutubeId(newLessonForm.videoUrl);
    const rawItem = normalizeLesson({
      id: `hana_${Date.now()}`,
      ...newLessonForm,
      keyPoints: newLessonForm.bigIdea.trim() ? [newLessonForm.bigIdea.trim()] : [],
      videos: ytId
        ? [{ id: `v_${Date.now()}`, category: '공과시연', title: `${newLessonForm.lesson || ''} 공과 영상`.trim(), url: `https://www.youtube.com/watch?v=${ytId}` }]
        : []
    });
    const finalItem = autoMapLessonWithCatalog(rawItem).updated;
    setPortal((p) => ({ ...p, curriculum: [finalItem, ...p.curriculum] }));
    setSelectedLessonId(finalItem.id);
    setShowAddLessonModal(false);
    setNewLessonForm({
      course: newLessonForm.course,
      unit: newLessonForm.unit,
      lesson: '',
      date: nextSunday.iso,
      title: '',
      bigIdea: '',
      verse: '',
      chant: '',
      song: '',
      materials: '',
      videoUrl: ''
    });
    showToast(`[${finalItem.title}] 공과 등록 및 자동 매핑 완료`);
  };

  const handleUploadLessonFiles = async (fileList) => {
    if (!activeLesson || !fileList?.length) return;
    const added = [];
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      if (f.size > 15 * 1024 * 1024) {
        showToast(`[${f.name}] 15MB 이하 파일만 첨부 가능합니다.`);
        continue;
      }
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve('');
        reader.readAsDataURL(f);
      });
      if (!dataUrl) continue;
      const attId = `mat_${Date.now()}_${i}`;
      await savePortalBlob(DB_STORES.FILES, attId, dataUrl);
      added.push({
        id: attId,
        name: f.name,
        mime: f.type || 'application/octet-stream',
        size: f.size,
        uploadedAt: new Date().toISOString().slice(0, 10)
      });
    }
    if (added.length) {
      updateLesson(activeLesson.id, { attachments: [...added, ...activeLesson.attachments] });
      showToast(`학습자료 ${added.length}건 저장 완료`);
    }
  };

  const handleAttachmentAction = async (att, mode = 'download') => {
    const dataUrl = await loadPortalBlob(DB_STORES.FILES, att.id);
    if (!dataUrl) return showToast('파일 데이터를 찾을 수 없습니다.');
    if (mode === 'preview' && (att.mime.startsWith('image/') || att.mime === 'application/pdf')) {
      setPreviewAttachment({ ...att, dataUrl });
      return;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = att.name;
    a.click();
  };

  const handlePushLessonToJubo = (lesson) => {
    const curJubo = loadJsonSafe(JUBO_KEY, {}) || {};
    const curMod = loadJsonSafe(JUBO_MODULAR_KEY, {}) || {};
    const songVid = lesson.videos.find((v) => v.category.includes('찬양'));
    const chantVid = lesson.videos.find((v) => v.category.includes('챈트'));
    const storyVid = lesson.videos.find((v) => v.category.includes('스토리') || v.category.includes('시연'));
    const nextDate = lesson.date ? `${lesson.date.replace(/-/g, '.')}.` : curJubo.dateStr;
    const nextMonth = lesson.date ? String(Number(lesson.date.slice(5, 7))) : curJubo.month;

    saveJsonSafe(JUBO_KEY, {
      ...curJubo,
      dateStr: nextDate,
      month: nextMonth,
      sermonTitle: lesson.title,
      sermonVerse: lesson.verse,
      chantVerse: lesson.chant,
      verseText: lesson.chant,
      themeSongTitle: lesson.song ? `주제곡: ${lesson.song}` : curJubo.themeSongTitle,
      ...(songVid?.url ? { songQrUrl: songVid.url } : {}),
      ...(chantVid?.url ? { verseQrUrl: chantVid.url } : {})
    });
    if (storyVid?.url) {
      saveJsonSafe(JUBO_MODULAR_KEY, { ...curMod, sermonQrUrl: storyVid.url });
    }
    broadcastHaesungSync('portal-lesson');
    refreshAllLinkedStores();
    showToast(`[${lesson.lesson || lesson.title}] 설교·암송·실제 유튜브 QR 주보 전송 완료`);
  };

  // ===================================================================
  // TAB 3: 초정밀 교사 STT (연속 자동재연결 · 일시정지 · 구간태그 · 3단 요약) + 부모안내 + QR 허브
  // ===================================================================
  const [commTab, setCommTab] = useState('teacherStt'); // 'teacherStt' | 'parent' | 'qr'
  const [parentReportTargetDate, setParentReportTargetDate] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micBars, setMicBars] = useState(() => new Array(16).fill(8));
  const [sttTranscript, setSttTranscript] = useState('');
  const [sttInterim, setSttInterim] = useState('');
  const [sttSegments, setSttSegments] = useState([]);
  const [summaryViewMode, setSummaryViewMode] = useState('kakao'); // 'kakao' | 'actions' | 'jubo'
  const [sttResult, setSttResult] = useState({
    kakaoNotice: '',
    juboDigest: '',
    actionItems: [],
    mentionedTeachers: [],
    mentionedStudents: []
  });
  const [recordedAudioUrl, setRecordedAudioUrl] = useState('');
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  const isRecordingRef = useRef(false);
  const isPausedRef = useRef(false);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const audioCtxRef = useRef(null);
  const animFrameRef = useRef(null);
  const audioUploadRef = useRef(null);
  const finalTranscriptRef = useRef('');
  const recSecRef = useRef(0);

  const speechSupported = useMemo(
    () => typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
    []
  );

  const stopRecordingSession = useCallback(() => {
    isRecordingRef.current = false;
    isPausedRef.current = false;
    setIsRecording(false);
    setIsPaused(false);
    setSttInterim('');
    setMicBars(new Array(16).fill(8));
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    try {
      audioCtxRef.current?.close();
    } catch (_) {}
    audioCtxRef.current = null;
    try {
      recognitionRef.current?.stop();
    } catch (_) {}
    recognitionRef.current = null;
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch (_) {}
  }, []);

  useEffect(() => () => stopRecordingSession(), [stopRecordingSession]);

  const spawnSpeechRecognizer = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    try {
      const rec = new SR();
      rec.lang = 'ko-KR';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        if (isPausedRef.current) return;
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const rawPiece = String(event.results[i][0]?.transcript || '').trim();
          if (!rawPiece) continue;
          const refined = refineKoreanChurchTranscript(rawPiece);
          if (event.results[i].isFinal) {
            finalTranscriptRef.current = `${finalTranscriptRef.current}${finalTranscriptRef.current ? ' ' : ''}${refined}`;
            setSttSegments((prev) => [
              ...prev,
              { id: `seg_${Date.now()}_${i}`, time: formatDuration(recSecRef.current), text: refined }
            ]);
          } else {
            interim += `${refined} `;
          }
        }
        setSttTranscript(finalTranscriptRef.current.trim());
        setSttInterim(interim.trim());
      };
      rec.onerror = (ev) => {
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          isRecordingRef.current = false;
        }
      };
      // Chrome/Android 60초 자동끊김 원천 차단: 녹음 중이면 무중단 자동 재연결
      rec.onend = () => {
        if (isRecordingRef.current && !isPausedRef.current) {
          setTimeout(() => {
            if (isRecordingRef.current && !isPausedRef.current) {
              try {
                rec.start();
              } catch (_) {}
            }
          }, 180);
        }
      };
      rec.start();
      return rec;
    } catch (_) {
      return null;
    }
  }, []);

  const startRecordingSession = async () => {
    if (isRecording) {
      stopRecordingSession();
      return;
    }

    finalTranscriptRef.current = sttTranscript.trim();
    setSttInterim('');
    setRecordSeconds(0);
    recSecRef.current = 0;
    isRecordingRef.current = true;
    isPausedRef.current = false;
    setIsRecording(true);
    setIsPaused(false);

    recordTimerRef.current = setInterval(() => {
      if (!isPausedRef.current) {
        recSecRef.current += 1;
        setRecordSeconds(recSecRef.current);
      }
    }, 1000);

    recognitionRef.current = spawnSpeechRecognizer();

    try {
      if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          const src = ctx.createMediaStreamSource(stream);
          src.connect(analyser);
          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          audioCtxRef.current = ctx;
          const tick = () => {
            if (!isPausedRef.current) {
              analyser.getByteFrequencyData(dataArr);
              const bars = [];
              for (let b = 0; b < 16; b++) {
                bars.push(Math.max(8, Math.min(100, Math.round(((dataArr[b] || 0) / 255) * 100))));
              }
              setMicBars(bars);
            } else {
              setMicBars(new Array(16).fill(10));
            }
            animFrameRef.current = requestAnimationFrame(tick);
          };
          tick();
        }
        const mr = new MediaRecorder(stream);
        audioChunksRef.current = [];
        mr.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        mr.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: mr.mimeType || 'audio/webm' });
          setRecordedBlob(blob);
          setRecordedAudioUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
          stream.getTracks().forEach((t) => t.stop());
        };
        mr.start();
        mediaRecorderRef.current = mr;
      }
    } catch (_) {
      if (!recognitionRef.current) {
        stopRecordingSession();
        showToast('마이크 권한을 허용하거나 [음성파일 STT]를 이용해 주세요.');
      }
    }
  };

  const togglePauseRecording = () => {
    if (!isRecording) return;
    const nextPaused = !isPaused;
    isPausedRef.current = nextPaused;
    setIsPaused(nextPaused);
    try {
      if (nextPaused) {
        recognitionRef.current?.stop();
        if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.pause();
      } else {
        recognitionRef.current = spawnSpeechRecognizer();
        if (mediaRecorderRef.current?.state === 'paused') mediaRecorderRef.current.resume();
      }
    } catch (_) {}
  };

  const insertLiveSttTag = (tagLabel) => {
    const stamp = `[${tagLabel}] `;
    finalTranscriptRef.current = `${finalTranscriptRef.current}${finalTranscriptRef.current ? '\n' : ''}${stamp}`;
    setSttTranscript(finalTranscriptRef.current);
    showToast(`${stamp.trim()} 구간 태그 삽입`);
  };

  const handleSummarizeStt = async (useAi = false) => {
    const cleanText = sttTranscript.trim();
    if (!cleanText && !recordedBlob) return showToast('먼저 녹음하거나 STT 원문을 입력해 주세요.');
    const ctxDate = telemetry.jubo.dateStr || nextSunday.iso;
    const ctxSermon = activeLesson?.title || telemetry.jubo.sermonTitle;

    setIsSummarizing(true);
    try {
      let res = null;
      if (!cleanText && recordedBlob) {
        res = await transcribeAndAnalyzeAudioWithGemini(geminiApiKey, recordedBlob, ctxDate, ctxSermon, teacherNames, studentNames);
        setSttTranscript(res.cleanedTranscript);
      } else if (useAi && geminiApiKey) {
        res = await analyzeTeacherSttWithGemini(geminiApiKey, cleanText, ctxDate, ctxSermon, teacherNames, studentNames);
        setSttTranscript(res.cleanedTranscript);
      } else {
        res = analyzeTeacherSttLocally(cleanText, ctxDate, teacherNames, studentNames);
        setSttTranscript(res.cleanedTranscript);
      }

      setSttResult({
        kakaoNotice: res.kakaoNotice,
        juboDigest: res.juboDigest,
        actionItems: res.actionItems || [],
        mentionedTeachers: res.mentionedTeachers || [],
        mentionedStudents: res.mentionedStudents || []
      });

      setPortal((p) => ({
        ...p,
        sttHistory: [
          {
            id: `stt_${Date.now()}`,
            createdAt: new Date().toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
            transcript: res.cleanedTranscript,
            kakaoNotice: res.kakaoNotice,
            juboDigest: res.juboDigest,
            actionItems: res.actionItems || []
          },
          ...(p.sttHistory || []).slice(0, 14)
        ]
      }));
      showToast(useAi && geminiApiKey ? 'AI 초정밀 3단 요약 및 담당자 매칭 완료' : '구조화 요약 및 실행항목 추출 완료');
    } catch (err) {
      if (cleanText) {
        const local = analyzeTeacherSttLocally(cleanText, ctxDate, teacherNames, studentNames);
        setSttResult({
          kakaoNotice: local.kakaoNotice,
          juboDigest: local.juboDigest,
          actionItems: local.actionItems,
          mentionedTeachers: local.mentionedTeachers,
          mentionedStudents: local.mentionedStudents
        });
        showToast('로컬 정밀 엔진으로 요약 완료');
      } else {
        showToast(err.message);
      }
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleUploadAudioForStt = async (file) => {
    if (!file) return;
    setRecordedBlob(file);
    setRecordedAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    if (!geminiApiKey) {
      showToast('음성파일 로드 완료. 자동 STT는 [API 설정]에서 Gemini API 키 등록 후 실행됩니다.');
      return;
    }
    setIsSummarizing(true);
    try {
      const ctxDate = telemetry.jubo.dateStr || nextSunday.iso;
      const res = await transcribeAndAnalyzeAudioWithGemini(
        geminiApiKey,
        file,
        ctxDate,
        activeLesson?.title || telemetry.jubo.sermonTitle,
        teacherNames,
        studentNames
      );
      setSttTranscript(res.cleanedTranscript);
      setSttResult({
        kakaoNotice: res.kakaoNotice,
        juboDigest: res.juboDigest,
        actionItems: res.actionItems || [],
        mentionedTeachers: res.mentionedTeachers || [],
        mentionedStudents: res.mentionedStudents || []
      });
      setPortal((p) => ({
        ...p,
        sttHistory: [
          {
            id: `stt_${Date.now()}`,
            createdAt: new Date().toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
            transcript: res.cleanedTranscript,
            kakaoNotice: res.kakaoNotice,
            juboDigest: res.juboDigest,
            actionItems: res.actionItems || []
          },
          ...(p.sttHistory || []).slice(0, 14)
        ]
      }));
      showToast('음성파일 STT 변환 및 3단 구조화 요약 완료');
    } catch (err) {
      showToast(err.message);
    } finally {
      setIsSummarizing(false);
    }
  };

  const insertLiveDataTeacherNotice = () => {
    const careNames = telemetry.careStudents.length
      ? telemetry.careStudents.map((s) => `${s.name}(${s.className})`).join(', ')
      : '없음';
    const bdayNames = telemetry.monthBirthdays.length
      ? telemetry.monthBirthdays.map((b) => `${b.name}(${b.month}/${b.day})`).join(', ')
      : telemetry.jubo.birthdays || '미등록';

    const notice = `[해성유치부 주일 교사 공지]
기준일: ${telemetry.jubo.dateStr || nextSunday.label}

1. 예배 · 당번 현황
- 교사 기도회: 오전 10시 20분 (유치부실)
- 사회: ${telemetry.jubo.worshipPresider || '미지정'} / 찬양: ${telemetry.jubo.praiseLeader || '미지정'}
- 기도: ${telemetry.jubo.prayerPerson || '미지정'} / 헌금: ${telemetry.jubo.offeringKid || '미지정'}

2. 금주 하나바이블 공과
- 제목: ${activeLesson?.title || telemetry.jubo.sermonTitle || '미입력'} (${activeLesson?.verse || telemetry.jubo.sermonVerse || '-'})
- 준비물: ${activeLesson?.materials || '공과책 및 기본 준비물'}

3. 출결 · 심방 · 생일 (${telemetry.curMonth}월)
- 최근 출석: ${telemetry.latestWeek ? `학생 ${telemetry.latestWeek.sP}명(${telemetry.latestWeek.sRate}%) / 교사 ${telemetry.latestWeek.tP}명` : '출석부 미연동'}
- 3주 연속 결석 심방: ${careNames}
- 이달 생일자: ${bdayNames}${telemetry.upcomingEvent ? `\n\n4. 예정 행사\n- ${telemetry.upcomingEvent.title} (${telemetry.upcomingEvent.date} · ${calcDDay(telemetry.upcomingEvent.date)})` : ''}`;

    setSttResult((prev) => ({ ...prev, kakaoNotice: notice }));
    setSummaryViewMode('kakao');
    showToast('실시간 출결·주보·공과 데이터로 교사 공지 자동 조합 완료');
  };

  const applyTeacherNoticeTemplate = (type) => {
    const careNames = telemetry.careStudents.length
      ? telemetry.careStudents.map((s) => `${s.name}(${s.className})`).join(', ')
      : '없음';
    if (type === 'weekly') {
      insertLiveDataTeacherNotice();
      return;
    }
    let text = '';
    if (type === 'care') {
      text = `[해성유치부 긴급 심방 요청]
기준일: ${telemetry.jubo.dateStr || nextSunday.label}

최근 3주 연속 결석 어린이 안부 확인 및 심방 부탁드립니다.
- 대상 어린이: ${careNames}
- 확인 사항: 건강 상태 및 다음 주일 등원 여부

연락 후 교사방에 간단히 공유 부탁드립니다.`;
    } else if (type === 'event') {
      const ev = telemetry.upcomingEvent;
      text = `[해성유치부 행사 준비 최종 점검]
행사명: ${ev ? `${ev.title} (${ev.date} · ${calcDDay(ev.date)})` : '예정 행사'}
장소: ${ev?.location || '2층 유치부실'} / 총괄: ${ev?.owner || '미지정'}

담당 선생님께서는 맡으신 준비물과 진행 순서를 오늘까지 최종 확인해 주세요.`;
    } else if (type === 'prayer') {
      text = `[해성유치부 주일 교사 기도회 안내]
일시: ${nextSunday.label} 오전 10시 20분 (유치부실)

1. 금주 말씀(${activeLesson?.title || telemetry.jubo.sermonTitle || '주일 말씀'})이 아이들 마음에 깊이 심기도록
2. 아픈 친구들과 결석 어린이(${careNames})의 건강과 회복을 위해
3. 섬기는 모든 선생님들의 영육 간 강건함을 위해

정시에 모여 함께 기도해요!`;
    }
    setSttResult((prev) => ({ ...prev, kakaoNotice: text }));
    showToast('교사 공지 템플릿이 자동 적용되었습니다.');
  };

  // 부모안내 자동작성
  const [parentPreset, setParentPreset] = useState('weekly');
  const [parentExtraNote, setParentExtraNote] = useState('');
  const [parentNoticeText, setParentNoticeText] = useState('');
  const [isPolishingParent, setIsPolishingParent] = useState(false);

  useEffect(() => {
    const bdayNames = telemetry.monthBirthdays.length
      ? telemetry.monthBirthdays.map((b) => `${b.name}(${b.month}/${b.day})`).join(', ')
      : telemetry.jubo.birthdays || '등록된 생일자 없음';
    const sermon = activeLesson?.title || telemetry.jubo.sermonTitle || '주일 예배 말씀';
    const verse = activeLesson?.verse || telemetry.jubo.sermonVerse || '-';
    const chant = activeLesson?.chant || telemetry.jubo.chantVerse || '-';
    const ev = telemetry.upcomingEvent;

    let out = '';
    if (parentPreset === 'birthday') {
      out = `[해성교회 유치부 ${telemetry.curMonth}월 생일 축하 안내]\n\n학부모님, 평안하신지요.\n하나님의 귀한 선물로 태어난 ${telemetry.curMonth}월 생일 어린이들을 축복합니다.\n\n- 이달 생일 어린이: ${bdayNames}\n- 축하 순서: 주일 2부 순서 (오전 11시 45분)\n\n가정에서도 아이를 꼭 안아주시며 축복 기도해 주세요.`;
    } else if (parentPreset === 'welcome') {
      out = `[해성교회 유치부 새친구 환영 인사]\n\n안녕하세요 학부모님. 해성교회 유치부 예배에 함께해 주셔서 진심으로 환영합니다.\n\n- 예배 시간: 주일 오전 10시 50분 (2층 유치부실)\n- 금주 말씀: ${sermon} (${verse})\n\n아이가 즐겁고 안전하게 예배에 적응할 수 있도록 선생님들이 정성껏 섬기겠습니다.`;
    } else if (parentPreset === 'care') {
      out = `[해성교회 유치부 사랑의 안부 인사]\n\n학부모님 안녕하세요. 이번 주일 예배에서 아이 얼굴을 보지 못해 많이 보고 싶었습니다.\n환절기에 아이와 가족 모두 건강하고 평안하시길 기도합니다.\n다음 주일 건강한 모습으로 다시 만나길 기다리겠습니다.`;
    } else {
      out = `[해성교회 유치부 주간 가정통신문]\n날짜: ${telemetry.jubo.dateStr || nextSunday.label}\n\n안녕하세요 학부모님. 이번 주일 유치부 예배 및 가정 신앙교육 안내드립니다.\n\n1. 이번 주 말씀\n- 제목: ${sermon}\n- 본문: ${verse}\n- 암송: ${chant}\n\n2. 주요 소식\n- 예배 시간: 주일 오전 10시 50분 (2층 유치부실)\n- ${telemetry.curMonth}월 생일자: ${bdayNames}${ev ? `\n- 예정 행사: ${ev.title} (${ev.date} · ${calcDDay(ev.date)})` : ''}\n\n3. 가정 연계\n주보 QR코드로 이달의 찬양과 챈트를 들려주시고 잠들기 전 함께 축복 기도해 주세요.`;
    }
    if (parentExtraNote.trim()) out += `\n\n[추가 안내]\n${parentExtraNote.trim()}`;
    setParentNoticeText(out);
  }, [parentPreset, parentExtraNote, telemetry, activeLesson, nextSunday.label]);

  // ===================================================================
  // QR 허브 정밀화 (자동 중복제거 · 유효성 진단 · 주보 QR 인라인 수정 · 스캔 테스트 모달)
  // ===================================================================
  const [newQr, setNewQr] = useState({ label: '', url: '' });
  const [editingQrId, setEditingQrId] = useState('');
  const [editingQrUrl, setEditingQrUrl] = useState('');
  const [scanModalQr, setScanModalQr] = useState(null);
  const qrSvgRefs = useRef({});

  const allQrs = useMemo(() => {
    const juboItems = [];
    if (juboData?.songQrUrl) juboItems.push({ id: 'jubo_song', slot: 'songQrUrl', label: '주보 · 찬양 율동', url: juboData.songQrUrl, synced: true });
    if (juboData?.verseQrUrl) juboItems.push({ id: 'jubo_chant', slot: 'verseQrUrl', label: '주보 · 말씀 챈트', url: juboData.verseQrUrl, synced: true });
    if (juboModular?.sermonQrUrl) juboItems.push({ id: 'jubo_sermon', slot: 'sermonQrUrl', label: '주보 · 말씀 영상', url: juboModular.sermonQrUrl, synced: true });
    if (juboModular?.homeActivityQrUrl) juboItems.push({ id: 'jubo_home', slot: 'homeActivityQrUrl', label: '주보 · 가정 활동', url: juboModular.homeActivityQrUrl, synced: true });
    if (juboModular?.churchNewsQrUrl) juboItems.push({ id: 'jubo_church', slot: 'churchNewsQrUrl', label: '주보 · 교회 소식', url: juboModular.churchNewsQrUrl, synced: true });

    const seenUrls = new Set(juboItems.map((x) => String(x.url || '').trim().toLowerCase()));
    const customItems = portal.qrs.filter((q) => !seenUrls.has(String(q.url || '').trim().toLowerCase()));
    return [...juboItems, ...customItems].map((item) => ({
      ...item,
      health: validateQrUrl(item.url)
    }));
  }, [juboData, juboModular, portal.qrs]);

  const warnQrCount = useMemo(() => allQrs.filter((q) => q.health.status !== 'ok').length, [allQrs]);

  const handleAddQr = (e) => {
    e.preventDefault();
    const label = newQr.label.trim();
    const url = newQr.url.trim();
    if (!label || !url) return showToast('QR 이름과 URL을 입력해 주세요.');
    const check = validateQrUrl(url);
    if (check.status === 'error') return showToast(`URL 오류: ${check.message}`);
    setPortal((p) => ({ ...p, qrs: [{ id: `qr_${Date.now()}`, label, url }, ...p.qrs] }));
    setNewQr({ label: '', url: '' });
    showToast(`[${label}] 정식 ISO QR 생성 완료`);
  };

  const handleSaveEditedQrUrl = (q) => {
    const clean = editingQrUrl.trim();
    const check = validateQrUrl(clean);
    if (check.status === 'error') return showToast(`URL 오류: ${check.message}`);
    if (q.synced && q.slot) {
      if (q.slot === 'songQrUrl' || q.slot === 'verseQrUrl') {
        const cur = loadJsonSafe(JUBO_KEY, {}) || {};
        saveJsonSafe(JUBO_KEY, { ...cur, [q.slot]: clean });
      } else {
        const cur = loadJsonSafe(JUBO_MODULAR_KEY, {}) || {};
        saveJsonSafe(JUBO_MODULAR_KEY, { ...cur, [q.slot]: clean });
      }
      broadcastHaesungSync('portal-qr-edit');
      refreshAllLinkedStores();
    } else {
      setPortal((p) => ({ ...p, qrs: p.qrs.map((x) => (x.id === q.id ? { ...x, url: clean } : x)) }));
    }
    setEditingQrId('');
    setEditingQrUrl('');
    showToast(`[${q.label}] QR 주소 업데이트 완료`);
  };

  // 임시 플레이스홀더 QR을 실제 검증된 하나바이블 공식 유튜브 영상 링크로 1클릭 일괄 교체
  const handleSyncRealHanaQrsToJubo = () => {
    const lesson = activeLesson?.videos?.length ? activeLesson : OFFICIAL_HANA_CATALOG[4]; // 44과/성탄주일
    const songVid = lesson.videos.find((v) => v.category.includes('찬양')) || { url: 'https://www.youtube.com/watch?v=GY3Lw_y24i4' };
    const chantVid = lesson.videos.find((v) => v.category.includes('챈트')) || { url: 'https://www.youtube.com/watch?v=kvt_IYQ8oXE' };
    const storyVid = lesson.videos.find((v) => v.category.includes('스토리')) || { url: 'https://www.youtube.com/watch?v=WaY_E8yCxAY' };
    const demoVid = lesson.videos.find((v) => v.category.includes('시연')) || { url: 'https://www.youtube.com/watch?v=TdAD-SOzrkA' };

    const curJubo = loadJsonSafe(JUBO_KEY, {}) || {};
    saveJsonSafe(JUBO_KEY, { ...curJubo, songQrUrl: songVid.url, verseQrUrl: chantVid.url });
    const curMod = loadJsonSafe(JUBO_MODULAR_KEY, {}) || {};
    saveJsonSafe(JUBO_MODULAR_KEY, { ...curMod, sermonQrUrl: storyVid.url, homeActivityQrUrl: demoVid.url });
    // 커스텀 QR에 남아있던 임시 플레이스홀더도 정리
    setPortal((p) => ({
      ...p,
      qrs: p.qrs.filter((q) => !/haesung-kids-/i.test(q.url))
    }));
    broadcastHaesungSync('portal-qr-sync');
    refreshAllLinkedStores();
    showToast('주보 QR 4종을 실제 하나바이블 유튜브 링크로 일괄 교체 완료!');
  };

  // ===================================================================
  // TAB 4: 시각자료 · 작화 스튜디오 (기존 유지)
  // ===================================================================
  const [artPresetId, setArtPresetId] = useState('sermon_slide');
  const [artTopic, setArtTopic] = useState('');
  const [artVerse, setArtVerse] = useState('');
  const [artExtra, setArtExtra] = useState('');
  const [customArtPrompt, setCustomArtPrompt] = useState('');
  const [isGeneratingArt, setIsGeneratingArt] = useState(false);
  const [galleryThumbs, setGalleryThumbs] = useState({});
  const [selectedGalleryId, setSelectedGalleryId] = useState('');
  const artUploadInputRef = useRef(null);

  useEffect(() => {
    if (!artTopic && (activeLesson?.title || telemetry.jubo.sermonTitle)) {
      setArtTopic(activeLesson?.title || telemetry.jubo.sermonTitle);
      setArtVerse(activeLesson?.verse || telemetry.jubo.sermonVerse);
    }
  }, [activeLesson?.title, telemetry.jubo.sermonTitle]);

  useEffect(() => {
    let alive = true;
    Promise.all(portal.gallery.map(async (g) => [g.id, await loadPortalBlob(DB_STORES.GALLERY, g.id)])).then((pairs) => {
      if (!alive) return;
      const map = {};
      pairs.forEach(([k, v]) => { if (v) map[k] = v; });
      setGalleryThumbs(map);
    });
    return () => { alive = false; };
  }, [portal.gallery]);

  const effectiveArtPrompt = useMemo(
    () => customArtPrompt.trim() || composeArtPrompt(artPresetId, artTopic, artVerse, artExtra),
    [customArtPrompt, artPresetId, artTopic, artVerse, artExtra]
  );
  const activeArtItem = useMemo(
    () => portal.gallery.find((g) => g.id === selectedGalleryId) || portal.gallery[0] || null,
    [portal.gallery, selectedGalleryId]
  );

  const handleGenerateArt = async () => {
    const preset = ART_PRESETS.find((p) => p.id === artPresetId) || ART_PRESETS[0];
    setIsGeneratingArt(true);
    try {
      const dataUrl = await generateNanoBananaImage(geminiApiKey, effectiveArtPrompt, preset.ratio);
      const id = `art_${Date.now()}`;
      await savePortalBlob(DB_STORES.GALLERY, id, dataUrl);
      const meta = {
        id,
        title: artTopic.trim() || preset.label,
        presetId: preset.id,
        presetLabel: preset.label,
        ratio: preset.ratio,
        createdAt: new Date().toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      };
      setPortal((p) => ({ ...p, gallery: [meta, ...p.gallery] }));
      setGalleryThumbs((prev) => ({ ...prev, [id]: dataUrl }));
      setSelectedGalleryId(id);
      showToast(`[${preset.label}] 고화질 작화 생성 완료`);
    } catch (err) {
      showToast(err.message);
    } finally {
      setIsGeneratingArt(false);
    }
  };

  const handleUploadCustomArt = async (file) => {
    if (!file) return;
    const dataUrl = await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = () => resolve('');
      r.readAsDataURL(file);
    });
    if (!dataUrl) return;
    const id = `art_${Date.now()}`;
    await savePortalBlob(DB_STORES.GALLERY, id, dataUrl);
    const meta = {
      id,
      title: file.name.replace(/\.[^.]+$/, ''),
      presetId: artPresetId,
      presetLabel: '업로드 이미지',
      ratio: '16:9',
      createdAt: new Date().toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    };
    setPortal((p) => ({ ...p, gallery: [meta, ...p.gallery] }));
    setGalleryThumbs((prev) => ({ ...prev, [id]: dataUrl }));
    setSelectedGalleryId(id);
    showToast('시각자료 갤러리 저장 완료');
  };

  const handleSendArtToJubo = async (item, slotKey) => {
    const dataUrl = galleryThumbs[item.id] || (await loadPortalBlob(DB_STORES.GALLERY, item.id));
    if (!dataUrl) return showToast('이미지를 불러올 수 없습니다.');
    await pushArtToJuboStudio(slotKey, dataUrl);
    showToast(slotKey === 'hero_art' ? '주보 표지 메인 일러스트에 즉시 연결 완료!' : '주보 속면 색칠 도안에 즉시 연결 완료!');
  };

  // ===================================================================
  // TAB 5: 교사 직분·직책·담당반 등록 & 마스터 관리 + 출결·달란트
  // ===================================================================
  const [peopleSubTab, setPeopleSubTab] = useState('teachers'); // 'teachers' | 'talent' | 'care'
  const [selectedClassFilter, setSelectedClassFilter] = useState('전체');
  const [teacherRoleFilter, setTeacherRoleFilter] = useState('전체');
  const [showRoleMaster, setShowRoleMaster] = useState(false);
  const [newChurchTitle, setNewChurchTitle] = useState('');
  const [newDeptPosition, setNewDeptPosition] = useState('');
  const [newTeacher, setNewTeacher] = useState({
    name: '',
    churchTitle: '집사',
    deptPosition: '담임교사',
    assignedClass: '믿음반',
    phone: '',
    memo: ''
  });

  const filteredTalentStudents = useMemo(
    () =>
      telemetry.studentRows
        .filter((s) => !s.isGuest && (selectedClassFilter === '전체' || s.className === selectedClassFilter))
        .sort((a, b) => b.totalTalent - a.totalTalent),
    [telemetry.studentRows, selectedClassFilter]
  );

  const filteredTeachers = useMemo(() => {
    if (teacherRoleFilter === '전체') return telemetry.teacherRows;
    if (teacherRoleFilter === '교역자·임원') {
      return telemetry.teacherRows.filter((t) => /전도사|목사|교역자|부장|부감|총무|회계|서기/.test(`${t.churchTitle} ${t.deptPosition} ${t.role}`));
    }
    if (teacherRoleFilter === '찬양·미디어') {
      return telemetry.teacherRows.filter((t) => /찬양|율동|반주|미디어/.test(`${t.deptPosition} ${t.role}`));
    }
    return telemetry.teacherRows.filter((t) => /담임|보조|반/.test(`${t.deptPosition} ${t.assignedClass} ${t.role}`));
  }, [telemetry.teacherRows, teacherRoleFilter]);

  const handleQuickTalent = (student, delta, reason) => {
    const ok = appendTalentToAttendance(student.id, delta, reason, telemetry.latestWeek?.iso || nextSunday.iso);
    if (!ok) return showToast('출석부 데이터가 연동되어 있지 않습니다.');
    refreshAllLinkedStores();
    showToast(`[${student.name}] ${delta > 0 ? `+${delta}T` : `${delta}T`} (${reason}) 동기화 완료`);
  };

  const updateAttTeacher = (id, patch) => {
    const cur = loadJsonSafe(ATT_KEY, null);
    if (!cur || !Array.isArray(cur.teachers)) return showToast('유치부 출석부를 먼저 1회 열어주세요.');
    cur.teachers = cur.teachers.map((t) => {
      if (t.id !== id) return t;
      const merged = { ...t, ...patch };
      if ('churchTitle' in patch || 'deptPosition' in patch || 'assignedClass' in patch) {
        merged.role = formatTeacherDisplayRole(merged.churchTitle, merged.deptPosition, merged.assignedClass);
      }
      return merged;
    });
    saveJsonSafe(ATT_KEY, cur);
    broadcastHaesungSync('portal-teacher');
    refreshAllLinkedStores();
    showToast('교사 직분·정보가 출석부에 실시간 동기화되었습니다.');
  };

  const deleteAttTeacher = (teacher) => {
    if (!window.confirm(`[${teacher.name}] 선생님을 명단에서 삭제할까요? (출석부에도 반영됩니다)`)) return;
    const cur = loadJsonSafe(ATT_KEY, null);
    if (!cur || !Array.isArray(cur.teachers)) return;
    cur.teachers = cur.teachers.filter((t) => t.id !== teacher.id);
    saveJsonSafe(ATT_KEY, cur);
    broadcastHaesungSync('portal-teacher-del');
    refreshAllLinkedStores();
    showToast(`[${teacher.name}] 교사 삭제 완료`);
  };

  const addAttTeacher = (e) => {
    e.preventDefault();
    if (!newTeacher.name.trim()) return showToast('선생님 성함을 입력해 주세요.');
    const cur = loadJsonSafe(ATT_KEY, null);
    if (!cur || !Array.isArray(cur.teachers)) return showToast('유치부 출석부를 먼저 1회 열어 초기 데이터를 생성해 주세요.');
    const id = `t_${Date.now()}`;
    const roleLabel = formatTeacherDisplayRole(newTeacher.churchTitle, newTeacher.deptPosition, newTeacher.assignedClass);
    cur.teachers.push({
      id,
      name: newTeacher.name.trim(),
      churchTitle: newTeacher.churchTitle,
      deptPosition: newTeacher.deptPosition,
      assignedClass: newTeacher.assignedClass,
      role: roleLabel,
      phone: newTeacher.phone.trim(),
      memo: newTeacher.memo.trim(),
      active: true
    });
    cur.teacherAtt = { ...(cur.teacherAtt || {}), [id]: {} };
    saveJsonSafe(ATT_KEY, cur);
    broadcastHaesungSync('portal-teacher-add');
    refreshAllLinkedStores();
    setNewTeacher((p) => ({ ...p, name: '', phone: '', memo: '' }));
    showToast(`[${newTeacher.name} (${roleLabel})] 출석부 동기화 등록 완료`);
  };

  // ===================================================================
  // TAB 6: 연간 행사 — Notion · Confluence · Jira 하이브리드 워크스페이스
  // ===================================================================
  const TEACHER_ALERTS_KEY = 'haesung_teacher_event_alerts_v1';
  const [eventViewMode, setEventViewMode] = useState('kanban'); // 'kanban' | 'timeline' | 'table'
  const [selectedEventId, setSelectedEventId] = useState(portal.events[0]?.id || '');
  const [eventDetailTab, setEventDetailTab] = useState('issues'); // 'issues' | 'collab' | 'spec' | 'budget'
  const [showEventParserModal, setShowEventParserModal] = useState(false);
  const [rawEventParseText, setRawEventParseText] = useState('');
  const [isParsingEvent, setIsParsingEvent] = useState(false);

  // 드래그 앤 드롭 · 모바일 스크롤 · 선생님 협업 알림 상태
  const [dragEventId, setDragEventId] = useState('');
  const [dragOverStage, setDragOverStage] = useState('');
  const [dragIssueId, setDragIssueId] = useState('');
  const [dragOverIssueId, setDragOverIssueId] = useState('');
  const [activeTeacherFilter, setActiveTeacherFilter] = useState('전체');
  const [showAlertInbox, setShowAlertInbox] = useState(false);
  const [riskPanelOpen, setRiskPanelOpen] = useState(true);
  const [teacherAlerts, setTeacherAlerts] = useState(() => loadJsonSafe(TEACHER_ALERTS_KEY, []));
  const [collabAuthor, setCollabAuthor] = useState('');
  const [collabMention, setCollabMention] = useState('');
  const [collabText, setCollabText] = useState('');
  const eventDetailRef = useRef(null);

  useEffect(() => {
    saveJsonSafe(TEACHER_ALERTS_KEY, teacherAlerts);
  }, [teacherAlerts]);

  useEffect(() => {
    const syncAlerts = () => setTeacherAlerts(loadJsonSafe(TEACHER_ALERTS_KEY, []));
    window.addEventListener(SYNC_EVENT, syncAlerts);
    window.addEventListener('storage', syncAlerts);
    return () => {
      window.removeEventListener(SYNC_EVENT, syncAlerts);
      window.removeEventListener('storage', syncAlerts);
    };
  }, []);

  const [newEventForm, setNewEventForm] = useState({
    title: '',
    category: '정기행사',
    date: nextSunday.iso,
    time: '오전 10시 50분',
    location: '2층 유치부실',
    owner: '미지정',
    budget: ''
  });
  const [newIssueForm, setNewIssueForm] = useState({ title: '', priority: '보통', assignee: '미지정', dueDate: '' });
  const [newBudgetRow, setNewBudgetRow] = useState({ item: '', planned: '', actual: '' });

  const enrichedEvents = useMemo(
    () => portal.events.map((ev) => ({ ...ev, health: evaluateEventHealth(ev) })),
    [portal.events]
  );

  const globalEventRisks = useMemo(() => {
    const items = [];
    enrichedEvents.forEach((ev) => {
      ev.health.alerts.forEach((al, idx) => {
        items.push({ id: `${ev.id}_${idx}`, eventId: ev.id, eventTitle: ev.title, ...al });
      });
    });
    return items.sort((a, b) => (a.level === 'critical' ? -1 : 1) - (b.level === 'critical' ? -1 : 1));
  }, [enrichedEvents]);

  const activeEvent = useMemo(
    () => enrichedEvents.find((e) => e.id === selectedEventId) || enrichedEvents[0] || null,
    [enrichedEvents, selectedEventId]
  );

  const updateEvent = (id, patch) => {
    setPortal((p) => ({
      ...p,
      events: p.events.map((e) => {
        if (e.id !== id) return e;
        const merged = { ...e, ...patch };
        if (patch.budgetItems) {
          merged.budget = patch.budgetItems.reduce((a, b) => a + (Number(b.planned) || 0), 0);
          merged.spent = patch.budgetItems.reduce((a, b) => a + (Number(b.actual) || 0), 0);
        }
        return merged;
      })
    }));
  };

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newEventForm.title.trim()) return showToast('행사명을 입력해 주세요.');
    const ev = normalizeEventItem({
      id: `ev_${Date.now()}`,
      ...newEventForm,
      stage: 'backlog',
      budget: Number(newEventForm.budget) || 0,
      spent: 0,
      issues: []
    });
    setPortal((p) => ({ ...p, events: [...p.events, ev] }));
    setSelectedEventId(ev.id);
    setNewEventForm({ title: '', category: '정기행사', date: nextSunday.iso, time: '오전 10시 50분', location: '2층 유치부실', owner: '미지정', budget: '' });
    showToast(`[${ev.title}] 행사 등록 완료`);
  };

  const handleParseEventText = async (useAi = false) => {
    if (!rawEventParseText.trim()) return showToast('파싱할 행사 공지나 계획서 내용을 붙여넣어 주세요.');
    setIsParsingEvent(true);
    try {
      const ev = useAi && geminiApiKey
        ? await parseEventFromRawTextWithGemini(geminiApiKey, rawEventParseText, teacherNames)
        : parseEventFromRawTextLocally(rawEventParseText, teacherNames);
      setPortal((p) => ({ ...p, events: [ev, ...p.events] }));
      setSelectedEventId(ev.id);
      setShowEventParserModal(false);
      setRawEventParseText('');
      showToast(`[${ev.title}] 행사·일정·Jira 태스크 ${ev.issues.length}건 자동 파싱 완료`);
    } catch (_) {
      showToast('파싱 중 오류가 발생했습니다.');
    } finally {
      setIsParsingEvent(false);
    }
  };

  const handleAddIssueToEvent = (e) => {
    e.preventDefault();
    if (!activeEvent || !newIssueForm.title.trim()) return;
    const nextNum = (activeEvent.issues?.length || 0) + 1;
    const issue = {
      id: `iss_${Date.now()}`,
      key: `HS-${nextNum}`,
      title: newIssueForm.title.trim(),
      status: 'todo',
      priority: newIssueForm.priority,
      assignee: newIssueForm.assignee,
      dueDate: newIssueForm.dueDate || activeEvent.date
    };
    updateEvent(activeEvent.id, { issues: [...(activeEvent.issues || []), issue] });
    setNewIssueForm({ title: '', priority: '보통', assignee: '미지정', dueDate: '' });
  };

  const pushSttActionsToJiraEvent = () => {
    if (!sttResult.actionItems.length) return showToast('추출된 실행 항목이 없습니다.');
    const target = activeEvent;
    const baseIdx = target?.issues?.length || 0;
    const mapped = sttResult.actionItems.map((act, idx) => ({
      id: `iss_${Date.now()}_${idx}`,
      key: `HS-${baseIdx + idx + 1}`,
      title: act.title,
      status: 'todo',
      priority: act.priority || '보통',
      assignee: act.assignee || '미지정',
      dueDate: target?.date || nextSunday.iso
    }));

    if (target) {
      updateEvent(target.id, { issues: [...(target.issues || []), ...mapped] });
      showToast(`[${target.title}] Jira 이슈 트래커에 ${mapped.length}건 자동 전송 완료`);
    } else {
      const ev = normalizeEventItem({
        id: `ev_${Date.now()}`,
        title: `${telemetry.jubo.dateStr || nextSunday.label} 주일 사역 실행 보드`,
        category: '정기행사',
        stage: 'in_progress',
        date: nextSunday.iso,
        issues: mapped
      });
      setPortal((p) => ({ ...p, events: [ev, ...p.events] }));
      setSelectedEventId(ev.id);
      showToast(`새 행사 보드에 Jira 이슈 ${mapped.length}건 생성 완료`);
    }
  };

  const sendEventProactiveAlertToTeachers = (ev) => {
    const open = (ev.issues || []).filter((i) => i.status !== 'done');
    const msg = `[해성유치부 행사 점검 공지]
행사명: ${ev.title} (${ev.date} · ${calcDDay(ev.date)})
일시/장소: ${ev.time} / ${ev.location}
총괄: ${ev.owner || '미지정'} · 진행률: ${ev.health.progress}%

미완료 준비 항목 (${open.length}건):
${open.length ? open.map((i) => `- [${i.priority}] ${i.title} (담당: ${i.assignee})`).join('\n') : '- 모든 항목 완료'}

확인 부탁드립니다.`;
    setSttResult((prev) => ({ ...prev, kakaoNotice: msg }));
    setSummaryViewMode('kakao');
    setCommTab('teacherStt');
    setActiveTab('comms');
    showToast(`[${ev.title}] 미완료 점검 교사 공지 초안 생성`);
  };
  
  // 모바일 카드 클릭 시 상세 워크스페이스로 부드럽게 포커스
  const handleSelectEventCard = (evId, targetSubTab) => {
    setSelectedEventId(evId);
    if (targetSubTab) setEventDetailTab(targetSubTab);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        eventDetailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  // 칸반 카드 드래그 앤 드롭 & 모바일 원탭 단계 이동
  const handleMoveEventStage = (evId, targetStage) => {
    const targetEv = portal.events.find((e) => e.id === evId);
    if (!targetEv || targetEv.stage === targetStage) return;
    const stageMeta = EVENT_STAGES.find((s) => s.id === targetStage);
    const logEntry = {
      id: `cmt_${Date.now()}`,
      author: collabAuthor || '운영팀',
      text: `진행 단계를 [${stageMeta?.short || targetStage}]로 이동했습니다.`,
      mention: targetEv.owner && targetEv.owner !== '미지정' ? targetEv.owner : '',
      createdAt: new Date().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    };
    updateEvent(evId, {
      stage: targetStage,
      comments: [logEntry, ...(targetEv.comments || [])]
    });
    showToast(`[${targetEv.title}] → ${stageMeta?.short || targetStage} 단계로 이동`);
  };

  const handleShiftEventStage = (ev, delta) => {
    const curIdx = EVENT_STAGES.findIndex((s) => s.id === ev.stage);
    const nextIdx = curIdx + delta;
    if (nextIdx < 0 || nextIdx >= EVENT_STAGES.length) return;
    handleMoveEventStage(ev.id, EVENT_STAGES[nextIdx].id);
  };

  // 이슈 트래커 드래그 앤 드롭 순서 변경
  const handleDropIssueOrder = (targetIssueId) => {
    if (!activeEvent || !dragIssueId || dragIssueId === targetIssueId) {
      setDragIssueId('');
      setDragOverIssueId('');
      return;
    }
    const list = [...(activeEvent.issues || [])];
    const fromIdx = list.findIndex((x) => x.id === dragIssueId);
    const toIdx = list.findIndex((x) => x.id === targetIssueId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    updateEvent(activeEvent.id, { issues: list });
    setDragIssueId('');
    setDragOverIssueId('');
    showToast(`[${moved.key}] 태스크 순서를 변경했습니다.`);
  };

  // 담당 선생님 알람 발송 (인앱 알림함 + 브라우저 푸시 + 모바일 공유/문자/카톡 복사)
  const notifyTeacherForTask = async ({ ev, issue = null, targetTeacher = '', customMessage = '', shareMode = false }) => {
    const teacher = (targetTeacher || issue?.assignee || ev?.owner || '').trim();
    if (!teacher || teacher === '미지정') {
      showToast('먼저 담당 선생님을 지정해 주세요.');
      return;
    }
    const baseText =
      customMessage ||
      (issue
        ? `[${ev.title}] "${issue.title}" (${issue.priority} · 마감 ${issue.dueDate || ev.date}) 담당 확인 부탁드립니다.`
        : `[${ev.title}] (${ev.date} · ${calcDDay(ev.date)}) 총괄 점검 확인 부탁드립니다.`);

    const newAlert = {
      id: `al_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      eventId: ev.id,
      eventTitle: ev.title,
      issueId: issue?.id || '',
      issueKey: issue?.key || '',
      issueTitle: issue?.title || '',
      teacher,
      message: baseText,
      status: 'unread',
      createdAt: new Date().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    };

    setTeacherAlerts((prev) => [newAlert, ...prev].slice(0, 50));
    broadcastHaesungSync('teacher-alert');

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          new Notification(`해성유치부 협업 알림 · ${teacher} 선생님`, { body: baseText });
        } catch (_) {}
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    }

    const sharePayload = `[해성유치부 협업 요청]\n받는 분: ${teacher} 선생님\n${baseText}\n장소: ${ev.location || '유치부실'}`;
    if (shareMode) {
      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({ title: `해성유치부 협업 알림 (${teacher})`, text: sharePayload });
          showToast(`${teacher} 선생님께 공유 창을 열었습니다.`);
          return;
        } catch (_) {}
      }
      const matchedTeacher = telemetry.teacherRows.find((t) => t.name === teacher);
      if (matchedTeacher?.phone) {
        const cleanPhone = String(matchedTeacher.phone).replace(/[^0-9]/g, '');
        window.location.href = `sms:${cleanPhone}?body=${encodeURIComponent(sharePayload)}`;
        showToast(`${teacher} 선생님 문자 앱으로 연결했습니다.`);
        return;
      }
    }

    try {
      await navigator.clipboard?.writeText(sharePayload);
      showToast(`${teacher} 선생님 알림 등록 완료 (카톡 전달용 문구 복사됨)`);
    } catch (_) {
      showToast(`${teacher} 선생님 알림함에 알람을 띄웠습니다.`);
    }
  };

  // 알림 확인 / 할 일 바로 완료 협업 응답
  const handleRespondToAlert = (al, completeIssue = false) => {
    setTeacherAlerts((prev) =>
      prev.map((x) => (x.id === al.id ? { ...x, status: completeIssue ? 'done' : 'read' } : x))
    );
    if (completeIssue && al.eventId) {
      const targetEv = portal.events.find((e) => e.id === al.eventId);
      if (targetEv) {
        const nextIssues = al.issueId
          ? (targetEv.issues || []).map((iss) => (iss.id === al.issueId ? { ...iss, status: 'done' } : iss))
          : targetEv.issues || [];
        const replyLog = {
          id: `cmt_${Date.now()}`,
          author: al.teacher,
          text: al.issueTitle ? `[${al.issueKey}] "${al.issueTitle}" 완료 처리했습니다.` : '행사 점검 확인 완료했습니다.',
          mention: '',
          createdAt: new Date().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        };
        updateEvent(targetEv.id, { issues: nextIssues, comments: [replyLog, ...(targetEv.comments || [])] });
      }
    }
    broadcastHaesungSync('teacher-alert');
    showToast(completeIssue ? `[${al.teacher}] 완료 보고 및 태스크 자동 완료 반영` : `[${al.teacher}] 알림 확인 처리됨`);
  };

  // 협업 댓글 등록 (+ @멘션 선생님 자동 알람 연동)
  const handleAddEventComment = (e, quickText = '') => {
    if (e) e.preventDefault();
    const content = (quickText || collabText).trim();
    if (!activeEvent || !content) return;
    const author = collabAuthor || teacherNames[0] || '선생님';
    const entry = {
      id: `cmt_${Date.now()}`,
      author,
      text: content,
      mention: collabMention,
      createdAt: new Date().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    };
    updateEvent(activeEvent.id, { comments: [entry, ...(activeEvent.comments || [])] });
    if (collabMention) {
      notifyTeacherForTask({
        ev: activeEvent,
        targetTeacher: collabMention,
        customMessage: `${author} 선생님의 협업 메시지: "${content}"`
      });
    } else {
      showToast('협업 코멘트가 등록되었습니다.');
    }
    setCollabText('');
  };

  const filteredEvents = useMemo(() => {
    if (activeTeacherFilter === '전체') return enrichedEvents;
    return enrichedEvents.filter(
      (ev) =>
        ev.owner === activeTeacherFilter ||
        (ev.issues || []).some((iss) => iss.assignee === activeTeacherFilter)
    );
  }, [enrichedEvents, activeTeacherFilter]);

  const visibleTeacherAlerts = useMemo(() => {
    if (activeTeacherFilter === '전체') return teacherAlerts;
    return teacherAlerts.filter((al) => al.teacher === activeTeacherFilter);
  }, [teacherAlerts, activeTeacherFilter]);

  const unreadAlertCount = useMemo(
    () => visibleTeacherAlerts.filter((al) => al.status === 'unread').length,
    [visibleTeacherAlerts]
  );
  
  // 전역 검색
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const list = [];
    telemetry.studentRows.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.className.toLowerCase().includes(q)) {
        list.push({
          type: '어린이',
          title: `${s.name} (${s.className})`,
          sub: `출석 ${s.present}회 (${s.rate}%) · ${s.totalTalent}T`,
          action: () => { setSelectedClassFilter(s.className); setPeopleSubTab('talent'); setActiveTab('people'); }
        });
      }
    });
    telemetry.teacherRows.forEach((t) => {
      if (t.name.toLowerCase().includes(q) || String(t.role || '').toLowerCase().includes(q) || String(t.churchTitle || '').includes(q)) {
        list.push({
          type: '교사',
          title: `${t.name} (${t.role})`,
          sub: `연간 출석 ${t.rate}%`,
          action: () => { setPeopleSubTab('teachers'); setActiveTab('people'); }
        });
      }
    });
    const searchableLessons = Array.isArray(liveLessonsV3) && liveLessonsV3.length > 0
      ? liveLessonsV3.map((l) => ({ id: l.id, unit: l.unit_label || '', lesson: l.curriculum_term || '', title: l.title || '', verse: l.scripture_ref || '' }))
      : portal.curriculum;
    searchableLessons.forEach((c) => {
      if (String(c.title).toLowerCase().includes(q) || String(c.verse).toLowerCase().includes(q) || String(c.unit).toLowerCase().includes(q)) {
        list.push({
          type: '공과',
          title: `${c.unit} · ${c.title}`.replace(/^ · /, ''),
          sub: c.verse,
          action: () => { setSelectedLessonId(c.id); setActiveTab('curriculum'); }
        });
      }
    });
    portal.events.forEach((e) => {
      if (e.title.toLowerCase().includes(q)) {
        list.push({
          type: '행사',
          title: e.title,
          sub: `${e.date} · ${e.location}`,
          action: () => { setSelectedEventId(e.id); setActiveTab('events'); }
        });
      }
    });
    return list.slice(0, 12);
  }, [globalSearch, telemetry.studentRows, telemetry.teacherRows, liveLessonsV3, portal.curriculum, portal.events]);

  const handleExportPortalBackup = () => {
    const blob = new Blob([JSON.stringify({ version: 4, exportedAt: new Date().toISOString(), portal }, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `해성유치부포탈_v4_백업_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('포탈 백업 JSON 다운로드 완료');
  };

  const handleImportPortalBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const next = parsed.portal || parsed;
        if (!Array.isArray(next.curriculum)) throw new Error('Invalid');
        setPortal({
          curriculum: next.curriculum.map(normalizeLesson),
          events: Array.isArray(next.events) ? next.events.map(normalizeEventItem) : [],
          qrs: Array.isArray(next.qrs) ? next.qrs : [],
          sttHistory: Array.isArray(next.sttHistory) ? next.sttHistory : [],
          gallery: Array.isArray(next.gallery) ? next.gallery : [],
          churchTitles: Array.isArray(next.churchTitles) && next.churchTitles.length ? next.churchTitles : DEFAULT_CHURCH_TITLES,
          deptPositions: Array.isArray(next.deptPositions) && next.deptPositions.length ? next.deptPositions : DEFAULT_DEPT_POSITIONS
        });
        showToast('포탈 백업 복원 완료');
      } catch (_) {
        showToast('올바른 포탈 백업 파일이 아닙니다.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // ===================================================================
  // 에디토리얼 소프트 파스텔 디자인 토큰 (유치부 화사·부드러운 톤 · 다크/라이트/iOS 호환)
  // ===================================================================
  const ui = {
    canvas: isDark ? 'bg-[#0C0F16] text-[#F1F5F9]' : 'bg-[#FAF8F5] text-[#1F1C1A]',
    header: isDark ? 'bg-[#111520]/95 border-[#202736]' : 'bg-white/95 border-[#E6DFD6]',
    card: isDark ? 'bg-[#141925] border-[#232A38] text-[#F1F5F9]' : 'bg-white border-[#E6DFD6] text-[#1F1C1A] shadow-[0_2px_8px_rgba(80,65,50,0.04)]',
    inset: isDark ? 'bg-[#1A202E] border-[#2A3344]' : 'bg-[#F7F4EF] border-[#E8E1D8]',
    border: isDark ? 'border-[#232A38]' : 'border-[#E6DFD6]',
    textSub: isDark ? 'text-[#94A3B8]' : 'text-[#57514C]',
    textMuted: isDark ? 'text-[#64748B]' : 'text-[#7A736D]',
    input: isDark
      ? 'hp4-dark-field bg-[#0E121A] border-[#2D3648] text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#F2A68D]'
      : 'hp4-light-field bg-white border-[#DDD5CA] text-[#1F1C1A] placeholder:text-[#8C847D] focus:border-[#292524]',
    primaryBtn: isDark ? 'bg-[#F8FAFC] hover:bg-white text-[#0B0E14]' : 'bg-[#292524] hover:bg-[#1C1917] text-white shadow-xs',
    forestBtn: isDark ? 'bg-[#F29E85] hover:bg-[#F5B5A1] text-[#1C1412]' : 'bg-[#C95C42] hover:bg-[#B44D35] text-white shadow-[0_2px_6px_rgba(201,92,66,0.25)]',
    softBtn: isDark ? 'bg-[#202736] hover:bg-[#2A3346] text-[#E2E8F0]' : 'bg-[#EFEAE3] hover:bg-[#E5DED4] text-[#3D3733]',
    ghostBtn: isDark ? 'bg-[#141925] hover:bg-[#1C2230] text-[#E2E8F0] border-[#2B3345]' : 'bg-white hover:bg-[#F7F4EF] text-[#3D3733] border-[#DDD5CA]'
  };

  const latestLiveLesson = Array.isArray(liveLessonsV3) && liveLessonsV3.length > 0 ? liveLessonsV3[0] : null;
  const totalLiveArtCount = (Array.isArray(liveArtGallery) ? liveArtGallery.length : 0) + portal.gallery.length;
  const liveLessonVidCount = latestLiveLesson ? (latestLiveLesson.videos || []).filter((v) => v?.url).length : activeLesson?.videos?.length || 0;
  const pipelineSteps = [
    { step: '01', label: '공과 · 영상', status: latestLiveLesson ? `${latestLiveLesson.unit_label || '등록'} · 영상 ${liveLessonVidCount}` : activeLesson ? `${activeLesson.lesson || '등록'} · 영상 ${liveLessonVidCount}` : '공과 미등록', ready: Boolean(latestLiveLesson || activeLesson?.videos?.length), onClick: () => setActiveTab('curriculum') },
    { step: '02', label: '시각자료 · 작화', status: totalLiveArtCount > 0 ? `갤러리 ${totalLiveArtCount}장` : '작화 생성', ready: totalLiveArtCount > 0, onClick: () => setActiveTab('art') },
    { step: '03', label: '주보 스튜디오', status: telemetry.jubo.sermonTitle ? '설교 연동됨' : '미연동', ready: Boolean(telemetry.jubo.sermonTitle), onClick: () => goScreen('juboStudio') },
    { step: '04', label: '교사STT · QR', status: warnQrCount > 0 ? `QR 점검 ${warnQrCount}건` : `STT ${portal.sttHistory.length}건`, ready: warnQrCount === 0 && portal.sttHistory.length > 0, onClick: () => { setCommTab(warnQrCount > 0 ? 'qr' : 'teacherStt'); setActiveTab('comms'); } },
    { step: '05', label: '출결 · 달란트', status: telemetry.latestWeek ? `최근 ${telemetry.latestWeek.sP}명 (${telemetry.latestWeek.sRate}%)` : '출석부 열기', ready: Boolean(telemetry.latestWeek), onClick: () => goScreen('kindergartenAttendance') },
    { step: '06', label: '주간 활동앨범', status: weeklyPhotoCount > 0 ? `사진 ${weeklyPhotoCount}장 · PC동기화` : '사진 올리기', ready: weeklyPhotoCount > 0, onClick: () => setActiveTab('activity') }
  ];

  return (
    <div
      style={{
        colorScheme: isDark ? 'dark' : 'light',
        fontFamily: "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', sans-serif"
      }}
      className={`hp4-root w-full max-w-full h-[100dvh] flex flex-col overflow-x-hidden overflow-y-hidden relative select-none break-keep ${ui.canvas}`}
    >
      <style>{`
        .hp4-root { -webkit-text-size-adjust: 100%; }
        .hp4-tabular { font-variant-numeric: tabular-nums; }
        .hp3-no-scroll::-webkit-scrollbar, .hp4-no-scroll::-webkit-scrollbar { display: none; }
        .hp3-no-scroll, .hp4-no-scroll { -ms-overflow-style: none; scrollbar-width: none; }
        .hp4-safe-top { padding-top: max(0.5rem, env(safe-area-inset-top)); }
        .hp4-safe-bottom { padding-bottom: max(0.35rem, env(safe-area-inset-bottom)); }
        .hp4-dark-field { background-color: #0E121A !important; color: #F1F5F9 !important; -webkit-text-fill-color: #F1F5F9; color-scheme: dark; }
        .hp4-dark-field option { background-color: #131720; color: #F1F5F9; }
        .hp4-light-field { background-color: #FFFFFF !important; color: #111827 !important; -webkit-text-fill-color: #111827; color-scheme: light; }
        .hp4-light-field option { background-color: #FFFFFF; color: #111827; }
        @media (max-width: 767px) { .hp4-root input, .hp4-root select, .hp4-root textarea { font-size: 16px; } }
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          body > *:not(#haesung-qr-print-root) { display: none !important; }
          #haesung-qr-print-root { display: block !important; background: #FFFFFF !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      {toast && (
        <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-5 z-[999] max-w-[92vw] px-3.5 py-2.5 rounded-xl bg-[#111827] text-white text-[12px] font-bold shadow-2xl flex items-center gap-2 border border-white/15">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      {/* 1. 상단 통합 헤더 */}
      <header className={`shrink-0 hp4-safe-top px-3 sm:px-6 pb-2.5 border-b ${ui.header} backdrop-blur-md z-30`}>
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <button type="button" onClick={handleGoBack} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.ghostBtn}`} aria-label="뒤로가기"><ArrowLeft className="w-4 h-4" /></button>
            <button type="button" onClick={handleOpenSidebar} className={`md:hidden w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.ghostBtn}`} aria-label="메뉴"><Menu className="w-4 h-4" /></button>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-[13.5px] sm:text-[15.5px] font-black tracking-tight whitespace-nowrap">해성유치부<span className="hidden sm:inline"> 포탈</span></h1>
              <span className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold shrink-0 whitespace-nowrap ${ui.softBtn}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${telemetry.connectedAtt ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {nextSunday.daysLeft === 0 ? '오늘 주일' : `주일 D-${nextSunday.daysLeft}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            <button type="button" onClick={() => setShowSearchModal(true)} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}>
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline">통합 검색</span>
              <span className={`hidden lg:inline text-[10px] font-mono px-1 rounded ${ui.softBtn}`}>Ctrl K</span>
            </button>
            <button type="button" onClick={() => { setApiKeyDraft(geminiApiKey); setShowSettingsModal(true); }} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${ui.ghostBtn}`} title="API 키 · 백업 설정">
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => goScreen('haesungAdminHub')} className={`hidden sm:inline-flex h-8 px-2.5 rounded-lg text-[11.5px] font-bold border items-center gap-1 cursor-pointer ${ui.ghostBtn}`} title="회의록·일정표·결재 보고선">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline">운영 허브</span>
              <span className="lg:hidden">운영</span>
            </button>
            <button type="button" onClick={() => goScreen('juboStudio')} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}>
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">주보 스튜디오</span>
              <span className="sm:hidden">주보</span>
            </button>
            <button type="button" onClick={() => goScreen('kindergartenAttendance')} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.forestBtn}`}>
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">유치부 출석부</span>
              <span className="sm:hidden">출석</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. PC/태블릿 서브 내비게이션 */}
      <nav className={`hidden md:block shrink-0 border-b ${ui.border} ${isDark ? 'bg-[#11151E]' : 'bg-white'} px-6`}>
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4 py-2">
          <div className="flex items-center gap-1.5 overflow-x-auto hp4-no-scroll">
            {PORTAL_TABS.map((t) => {
              const Icon = t.icon;
              const act = activeTab === t.id;
              const badgeCount =
                t.id === 'people' ? telemetry.careStudents.length : t.id === 'events' ? globalEventRisks.length : t.id === 'comms' ? warnQrCount : 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`h-8 px-3 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    act ? ui.primaryBtn : `${ui.textSub} hover:bg-slate-100 dark:hover:bg-white/5`
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                  {badgeCount > 0 && (
                    <span className={`px-1.5 py-[1px] rounded-full text-[9.5px] font-mono ${t.id === 'comms' ? 'bg-amber-500 text-white' : 'bg-rose-500 text-white'}`}>
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className={`text-[11px] font-mono hp4-tabular shrink-0 whitespace-nowrap flex items-center gap-3 ${ui.textSub}`}>
            <span>{telemetry.connectedAtt ? `재적 ${telemetry.regularCount} · 교사 ${telemetry.teacherCount}` : '출석부 미연동'}</span>
            {telemetry.connectedAtt && <span>누적달란트 {telemetry.totalTalentPool.toLocaleString()}T</span>}
            <button type="button" onClick={refreshAllLinkedStores} className="hover:opacity-100 opacity-70 cursor-pointer" title="실시간 동기화"><RefreshCw className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      </nav>

      {/* 3. 메인 스크롤 콘텐츠 */}
      <main
        ref={mainScrollRef}
        style={{ WebkitOverflowScrolling: 'touch' }}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden touch-pan-y px-3.5 sm:px-6 py-4 sm:py-5 pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-10 overscroll-contain hp4-no-scroll"
      >
        <div className="max-w-[1440px] mx-auto space-y-4 min-w-0">
          {/* ================================================================= */}
          {/* TAB 1: 통합 관제                                                    */}
          {/* ================================================================= */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {!telemetry.connectedAtt && (
                <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${ui.card}`}>
                  <div>
                    <div className="text-[13.5px] font-black">유치부 출석부 실제 데이터가 아직 로드되지 않았습니다</div>
                    <p className={`text-[12px] mt-0.5 ${ui.textSub}`}>[유치부 출석부]를 1회 열면 출결·교사·달란트·헌금 데이터가 자동 연동됩니다.</p>
                  </div>
                  <button type="button" onClick={() => goScreen('kindergartenAttendance')} className={`h-9 px-4 rounded-xl text-[12px] font-bold cursor-pointer ${ui.forestBtn}`}>유치부 출석부 열기</button>
                </div>
              )}

              {/* 주간 사역 5단계 파이프라인 */}
              <section className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-black">주간 사역 워크플로우</h2>
                   
                  </div>
                  <span className={`text-[11px] font-mono font-bold ${ui.textSub}`}>{nextSunday.label}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {pipelineSteps.map((st, idx) => (
                    <button key={st.step} type="button" onClick={st.onClick} className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer group hover:border-slate-400 min-w-0 ${ui.inset}`}>
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <span className={`text-[10.5px] font-mono font-black ${ui.textMuted}`}>STEP {st.step}</span>
                        <span className={`w-2 h-2 rounded-full ${st.ready ? 'bg-[#7CC9B0]' : isDark ? 'bg-slate-600' : 'bg-[#DDD6CC]'}`} />
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[13px] font-black truncate">{st.label}</span>
                        {idx < pipelineSteps.length - 1 ? <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${ui.textMuted}`} /> : <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${ui.textMuted}`} />}
                      </div>
                      <div className={`text-[11px] mt-1 truncate ${ui.textSub}`}>{st.status}</div>
                    </button>
                  ))}
                </div>
              </section>

              {/* 4대 실시간 KPI (백라이트 글로우 · 호버 리프트 · 미니 프로그레스) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 hp4-tabular">
                <button
                  type="button"
                  onClick={() => goScreen('kindergartenAttendance')}
                  className={`group relative overflow-hidden p-4 rounded-2xl border text-left cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F2B5A0] hover:shadow-[0_10px_28px_rgba(242,158,133,0.16)] min-w-0 ${ui.card}`}
                >
                  <div className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-[#F29E85]/20 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity" />
                  <div className={`text-[11px] font-bold truncate ${ui.textSub}`}>학생 출석률 ({telemetry.recordedWeeksCount}주 누적)</div>
                  <div className="text-[26px] font-mono font-black mt-1 tracking-tight">{telemetry.overallStudentRate}%</div>
                  <div className={`mt-2 h-1.5 w-full rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-[#F3EEE7]'}`}>
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, telemetry.overallStudentRate)}%`, background: 'linear-gradient(90deg, #F7C3B0 0%, #EB8F75 100%)' }} />
                  </div>
                  <div className={`text-[11px] mt-1.5 truncate ${ui.textMuted}`}>주평균 {telemetry.avgStudentPresent}명 · 교사 {telemetry.overallTeacherRate}%</div>
                </button>

                <button
                  type="button"
                  onClick={() => { setPeopleSubTab('talent'); setActiveTab('people'); }}
                  className={`group relative overflow-hidden p-4 rounded-2xl border text-left cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/50 hover:shadow-[0_10px_28px_rgba(245,158,11,0.12)] min-w-0 ${ui.card}`}
                >
                  <div className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-amber-400/15 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity" />
                  <div className={`text-[11px] font-bold truncate ${ui.textSub}`}>유치부 누적 달란트</div>
                  <div className="text-[26px] font-mono font-black mt-1 tracking-tight">{telemetry.totalTalentPool.toLocaleString()}T</div>
                  <div className={`text-[11px] mt-3 truncate ${ui.textMuted}`}>재적 {telemetry.regularCount}명 · 거래 {telemetry.talentLogs.length}건</div>
                </button>

                <button
                  type="button"
                  onClick={() => goScreen('kindergartenAttendance')}
                  className={`group relative overflow-hidden p-4 rounded-2xl border text-left cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-500/50 hover:shadow-[0_10px_28px_rgba(14,165,233,0.12)] min-w-0 ${ui.card}`}
                >
                  <div className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-sky-500/12 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity" />
                  <div className={`text-[11px] font-bold truncate ${ui.textSub}`}>{telemetry.targetYear}년 누적 헌금</div>
                  <div className="text-[21px] sm:text-[24px] font-mono font-black mt-1 tracking-tight truncate">{formatKRW(telemetry.totalOfferingYear)}</div>
                  <div className={`text-[11px] mt-3 truncate ${ui.textMuted}`}>주평균 {formatKRW(telemetry.avgWeeklyOffering)}</div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('events')}
                  className={`group relative overflow-hidden p-4 rounded-2xl border text-left cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-500/50 hover:shadow-[0_10px_28px_rgba(244,63,94,0.12)] min-w-0 ${ui.card}`}
                >
                  <div className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-rose-500/12 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-[11px] font-bold truncate ${ui.textSub}`}>행사 점검 · 심방</span>
                    {globalEventRisks.length > 0 && <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 text-[10px] font-mono font-black">점검 {globalEventRisks.length}</span>}
                  </div>
                  <div className="text-[26px] font-mono font-black mt-1 tracking-tight">{telemetry.careStudents.length}명 <span className={`text-[12px] font-sans font-semibold ${ui.textMuted}`}>심방 필요</span></div>
                  <div className={`text-[11px] mt-3 truncate ${ui.textMuted}`}>{telemetry.upcomingEvent ? `${telemetry.upcomingEvent.title} (${calcDDay(telemetry.upcomingEvent.date)})` : '예정 행사 없음'}</div>
                </button>
              </div>

              {/* 복합 SVG 차트 (무빙 라이트 · 포인트 확장 · 증가분 HUD) + 반별 백라이트 차트 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <section className={`lg:col-span-7 p-4 sm:p-5 rounded-2xl border space-y-3 min-w-0 ${ui.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[14.5px] font-black tracking-tight">{telemetry.targetYear}년 월별 출결 · 헌금 추이</h3>
                      
                    </div>
                    <button type="button" onClick={() => goScreen('kindergartenAttendance')} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}>상세 분석</button>
                  </div>
                  <ProAttendanceOfferingChart monthlyStats={telemetry.monthlyStats} overallRate={telemetry.overallStudentRate} isDark={isDark} />
                </section>
                <section className={`lg:col-span-5 p-4 sm:p-5 rounded-2xl border space-y-3 min-w-0 ${ui.card}`}>
                  <div>
                    <h3 className="text-[14.5px] font-black tracking-tight">반별 출석률 · 누적 달란트</h3>
                    
                  </div>
                  <ProClassBreakdownChart
                    classStats={telemetry.classStats}
                    studentRows={telemetry.studentRows}
                    isDark={isDark}
                    selectedClass={selectedClassFilter}
                    onSelectClass={(cls) => { setSelectedClassFilter(cls); setPeopleSubTab('talent'); setActiveTab('people'); }}
                  />
                </section>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 2: 하나바이블 공과 (신규 HaesungCurriculum.js 완전 연동)         */}
          {/* ================================================================= */}
          {activeTab === 'curriculum' && (
            <div className="-mx-3.5 sm:-mx-6 -mt-4 sm:-mt-5">
              <Suspense fallback={<div className="p-10 text-center text-sm opacity-70">하나바이블 공과 불러오는 중...</div>}>
                <HaesungCurriculum
                  embedded={true}
                  isDarkMode={isDark}
                  setActiveScreen={setActiveScreen}
                  onToast={showToast}
                />
              </Suspense>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 3: 초정밀 교사 STT + 부모안내 + 정밀 QR 허브                     */}
          {/* ================================================================= */}
          {activeTab === 'comms' && (
            <div className="space-y-4">
              <div className={`p-1 rounded-xl border grid grid-cols-3 gap-1 max-w-[520px] ${ui.card}`}>
                {[
                  { id: 'teacherStt', label: '교사공지 (초정밀 STT)' },
                  { id: 'parent', label: '학부모 알림장 카드' },
                  { id: 'qr', label: `QR 허브 (${allQrs.length})` }
                ].map((st) => (
                  <button key={st.id} type="button" onClick={() => setCommTab(st.id)} className={`h-8 rounded-lg text-[12px] font-bold cursor-pointer whitespace-nowrap truncate px-2 ${commTab === st.id ? ui.primaryBtn : ui.textSub}`}>
                    {st.label}
                  </button>
                ))}
              </div>

              {/* --- 3-A. 초정밀 교사 STT --- */}
              {commTab === 'teacherStt' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <section className={`lg:col-span-6 p-4 sm:p-5 rounded-2xl border space-y-3.5 min-w-0 ${ui.card}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-[15px] font-black">교사 회의 · 공지 초정밀 녹음 STT</h2>
                        <p className={`text-[11.5px] mt-0.5 ${ui.textSub}`}>무중단 연속 녹음 · 도메인 용어 자동교정 · 14명 교사/26명 어린이 실명 자동 매칭</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-black hp4-tabular shrink-0 ${isRecording ? (isPaused ? 'bg-amber-500 text-white' : 'bg-rose-600 text-white') : ui.softBtn}`}>
                        {isRecording ? `${isPaused ? 'PAUSED' : 'REC'} ${formatDuration(recordSeconds)}` : 'STANDBY'}
                      </span>
                    </div>

                    {/* 16밴드 파형 미터 */}
                    <div className={`h-12 px-4 rounded-xl border flex items-center justify-center gap-1.5 ${ui.inset}`}>
                      {micBars.map((val, idx) => (
                        <div key={idx} className={`w-1.5 rounded-full transition-all duration-75 ${isRecording && !isPaused ? 'bg-rose-500' : isDark ? 'bg-slate-600' : 'bg-slate-300'}`} style={{ height: `${Math.max(15, val)}%` }} />
                      ))}
                    </div>

                    {/* 녹음 / 일시정지 / 음성파일 / 초기화 */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button type="button" onClick={startRecordingSession} className={`h-10 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${isRecording ? 'bg-rose-600 hover:bg-rose-700 text-white' : ui.primaryBtn}`}>
                        {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-4 h-4" />}
                        <span>{isRecording ? '녹음 종료' : '녹음 시작'}</span>
                      </button>

                      <button type="button" disabled={!isRecording} onClick={togglePauseRecording} className={`h-10 rounded-xl text-[12px] font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${ui.ghostBtn}`}>
                        {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        <span>{isPaused ? '이어서' : '일시정지'}</span>
                      </button>

                      <input ref={audioUploadRef} type="file" accept="audio/*,.m4a,.mp3,.wav,.webm" onChange={(e) => { handleUploadAudioForStt(e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
                      <button type="button" onClick={() => audioUploadRef.current?.click()} className={`h-10 rounded-xl text-[12px] font-bold border inline-flex items-center justify-center gap-1 cursor-pointer ${ui.ghostBtn}`}>
                        <Upload className="w-3.5 h-3.5" /> 음성파일
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSttTranscript('');
                          setSttInterim('');
                          setSttSegments([]);
                          setSttResult({ kakaoNotice: '', juboDigest: '', actionItems: [], mentionedTeachers: [], mentionedStudents: [] });
                          finalTranscriptRef.current = '';
                          setRecordedBlob(null);
                          setRecordedAudioUrl('');
                        }}
                        className={`h-10 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.softBtn}`}
                      >
                        <X className="w-3.5 h-3.5" /> 초기화
                      </button>
                    </div>

                    {/* 라이브 구간 북마크 태그 */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10.5px] font-bold ${ui.textMuted}`}>구간 태그:</span>
                      {['핵심', '일정', '준비물', '심방'].map((tg) => (
                        <button key={tg} type="button" onClick={() => insertLiveSttTag(tg)} className={`h-6 px-2 rounded-md text-[10.5px] font-bold border cursor-pointer ${ui.ghostBtn}`}>
                          + [{tg}]
                        </button>
                      ))}
                    </div>

                    {recordedAudioUrl && (
                      <div className={`p-2.5 rounded-xl border flex items-center gap-2 ${ui.inset}`}>
                        <Volume2 className="w-4 h-4 shrink-0 opacity-70" />
                        <audio controls src={recordedAudioUrl} className="w-full h-8" />
                        <a href={recordedAudioUrl} download={`교사회의녹음_${new Date().toISOString().slice(0, 10)}.webm`} className={`h-7 px-2 rounded-md text-[10.5px] font-bold inline-flex items-center shrink-0 ${ui.softBtn}`}>
                          <Download className="w-3 h-3" />
                        </a>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={`font-bold ${ui.textSub}`}>STT 변환 원문 ({sttTranscript.length}자 · 발화 {sttSegments.length}구간)</span>
                        {sttInterim && <span className="text-rose-500 font-semibold truncate max-w-[55%]">인식중: {sttInterim}</span>}
                      </div>
                      <textarea
                        rows={6}
                        value={sttTranscript}
                        onChange={(e) => { setSttTranscript(e.target.value); finalTranscriptRef.current = e.target.value; }}
                        placeholder="녹음 시작을 누르고 말씀하세요. (예: 정하성 전도사님 이번 주일 교사 기도회는 오전 10시 20분 정시 시작입니다. 44과 놀이북과 보석 스티커는 김수연 서기 선생님이 챙겨주세요. 김로운 어린이 감기 결석이라 심방 연락 부탁드립니다.)"
                        className={`w-full p-3 rounded-xl text-[12.5px] leading-relaxed border outline-none resize-y ${ui.input}`}
                      />
                    </div>

                    {/* 인식된 실명 태그 표시 */}
                    {(sttResult.mentionedTeachers.length > 0 || sttResult.mentionedStudents.length > 0) && (
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        {sttResult.mentionedTeachers.map((n) => (
                          <span key={`mt_${n}`} className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">교사: {n}</span>
                        ))}
                        {sttResult.mentionedStudents.map((n) => (
                          <span key={`ms_${n}`} className="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 font-bold">어린이: {n}</span>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" disabled={isSummarizing} onClick={() => handleSummarizeStt(false)} className={`h-10 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}>
                        {isSummarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        즉시 구조화 요약
                      </button>
                      <button type="button" disabled={isSummarizing} onClick={() => handleSummarizeStt(true)} className={`h-10 rounded-xl text-[12px] font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.ghostBtn}`}>
                        {isSummarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                        AI 초정밀 요약
                      </button>
                    </div>
                  </section>

                  {/* 우측 6컬럼: 교사 공지 브리핑 스튜디오 (카드 프리뷰 / 카톡 / 액션테이블 / 주보2줄) */}
                  <section className={`lg:col-span-6 p-4 sm:p-5 rounded-2xl border space-y-3.5 min-w-0 ${ui.card}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className={`p-0.5 rounded-lg inline-flex gap-0.5 ${ui.inset}`}>
                        {[
                          { id: 'kakao', label: '카톡 공지' },
                          { id: 'card', label: '브리핑 카드' },
                          { id: 'actions', label: `액션 (${sttResult.actionItems.length})` },
                          { id: 'jubo', label: '주보 2줄' }
                        ].map((m) => (
                          <button key={m.id} type="button" onClick={() => setSummaryViewMode(m.id)} className={`h-7 px-2.5 rounded-md text-[11px] font-bold cursor-pointer ${summaryViewMode === m.id ? ui.primaryBtn : ui.textSub}`}>
                            {m.label}
                          </button>
                        ))}
                      </div>
                      <button type="button" onClick={insertLiveDataTeacherNotice} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}>출결·주보 자동채움</button>
                    </div>

                    {/* 원클릭 교사 공지 프리셋 칩 */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10.5px] font-bold ${ui.textMuted}`}>빠른 작성:</span>
                      {[
                        { id: 'weekly', label: '주일예배 브리핑' },
                        { id: 'care', label: '긴급 심방 요청' },
                        { id: 'event', label: '행사 준비 점검' },
                        { id: 'prayer', label: '교사 기도회' }
                      ].map((tp) => (
                        <button
                          key={tp.id}
                          type="button"
                          onClick={() => applyTeacherNoticeTemplate(tp.id)}
                          className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${ui.ghostBtn}`}
                        >
                          + {tp.label}
                        </button>
                      ))}
                    </div>

                    {summaryViewMode === 'card' && (
                      <div className={`rounded-2xl border overflow-hidden ${isDark ? 'bg-[#10141F] border-slate-700' : 'bg-[#FFFDF9] border-[#E6DCD0]'}`}>
                        <div className="px-4 py-3.5 bg-gradient-to-r from-[#292524] to-[#44403C] text-white flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-mono tracking-wider text-[#F7C3B0] font-bold">HAESUNG TEACHER BRIEFING</div>
                            <div className="text-[14.5px] font-black mt-0.5">해성유치부 주일 교사 브리핑</div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-white/15 text-[11px] font-mono font-black shrink-0">
                            {nextSunday.daysLeft === 0 ? '오늘 주일' : `주일 D-${nextSunday.daysLeft}`}
                          </span>
                        </div>
                        <div className="p-4 space-y-3 text-[12px]">
                          <div className="grid grid-cols-2 gap-2">
                            <div className={`p-2.5 rounded-xl border ${ui.inset}`}>
                              <div className={`text-[10px] font-bold ${ui.textMuted}`}>금주 공과 · 말씀</div>
                              <div className="font-black mt-0.5 truncate">{activeLesson?.title || telemetry.jubo.sermonTitle || '미입력'}</div>
                            </div>
                            <div className={`p-2.5 rounded-xl border ${ui.inset}`}>
                              <div className={`text-[10px] font-bold ${ui.textMuted}`}>심방 필요 · 생일</div>
                              <div className="font-black mt-0.5">심방 {telemetry.careStudents.length}명 · 생일 {telemetry.monthBirthdays.length}명</div>
                            </div>
                          </div>
                          <div className={`p-3 rounded-xl border whitespace-pre-line leading-relaxed max-h-[210px] overflow-y-auto ${ui.inset}`}>
                            {sttResult.kakaoNotice.trim() || '상단 [빠른 작성] 칩을 누르거나 좌측에서 녹음·요약하면 교사 브리핑 카드가 자동 완성됩니다.'}
                          </div>
                        </div>
                      </div>
                    )}

                    {summaryViewMode === 'kakao' && (
                      <textarea
                        rows={10}
                        value={sttResult.kakaoNotice}
                        onChange={(e) => setSttResult((p) => ({ ...p, kakaoNotice: e.target.value }))}
                        placeholder="녹음 후 [즉시 구조화 요약] 또는 [AI 초정밀 요약]을 누르면 카카오톡 교사 공지문이 완성됩니다."
                        className={`w-full p-3.5 rounded-xl text-[12.5px] leading-relaxed border outline-none resize-y ${ui.input}`}
                      />
                    )}

                    {summaryViewMode === 'actions' && (
                      <div className={`rounded-xl border overflow-hidden ${ui.border}`}>
                        {sttResult.actionItems.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="w-full text-[11.5px] border-collapse">
                              <thead>
                                <tr className={ui.inset}>
                                  <th className="px-3 py-2 text-left font-bold">실행 항목</th>
                                  <th className="px-2 py-2 text-center font-bold w-20">담당자</th>
                                  <th className="px-2 py-2 text-center font-bold w-20">기한</th>
                                  <th className="px-2 py-2 text-center font-bold w-14">우선</th>
                                </tr>
                              </thead>
                              <tbody className={`divide-y ${isDark ? 'divide-[#232A38]' : 'divide-[#E2E6EC]'}`}>
                                {sttResult.actionItems.map((act) => (
                                  <tr key={act.id}>
                                    <td className="px-3 py-2 font-semibold">{act.title}</td>
                                    <td className="px-2 py-2 text-center font-bold">{act.assignee}</td>
                                    <td className="px-2 py-2 text-center font-mono text-[10.5px]">{act.due}</td>
                                    <td className="px-2 py-2 text-center">
                                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${act.priority === '긴급' ? 'bg-rose-500/15 text-rose-500' : act.priority === '높음' ? 'bg-amber-500/15 text-amber-600' : ui.softBtn}`}>
                                        {act.priority}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className={`p-6 text-center text-[12px] ${ui.textSub}`}>녹음을 요약하면 담당자·기한·우선순위가 자동 추출됩니다.</div>
                        )}
                      </div>
                    )}

                    {summaryViewMode === 'jubo' && (
                      <div className="space-y-2">
                        <textarea
                          rows={4}
                          value={sttResult.juboDigest}
                          onChange={(e) => setSttResult((p) => ({ ...p, juboDigest: e.target.value }))}
                          placeholder="주보 유치부 소식란에 들어갈 1~2줄 압축 광고 문구"
                          className={`w-full p-3.5 rounded-xl text-[12.5px] leading-relaxed border outline-none ${ui.input}`}
                        />
                        <button
                          type="button"
                          disabled={!sttResult.juboDigest.trim()}
                          onClick={() => {
                            if (appendNewsToJuboStudio(sttResult.juboDigest)) showToast('주보 스튜디오 [유치부 소식]에 추가 완료!');
                            else showToast('주보 스튜디오를 먼저 1회 열어주세요.');
                          }}
                          className={`h-9 px-4 rounded-xl text-[12px] font-bold cursor-pointer disabled:opacity-40 ${ui.forestBtn}`}
                        >
                          주보 소식란에 즉시 추가
                        </button>
                      </div>
                    )}

                    {/* 통합 발송·연동 바 */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        disabled={!sttResult.kakaoNotice.trim()}
                        onClick={async () => {
                          try { await navigator.clipboard.writeText(sttResult.kakaoNotice); showToast('교사 공지문 복사 완료'); } catch (_) {}
                        }}
                        className="h-9 rounded-lg bg-[#FEE500] hover:bg-amber-300 text-[#191919] text-[11.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        <Copy className="w-3.5 h-3.5" /> 카톡 복사
                      </button>
                      <button
                        type="button"
                        disabled={!sttResult.kakaoNotice.trim()}
                        onClick={async () => {
                          if (navigator.share) {
                            try { await navigator.share({ title: '해성유치부 교사 공지', text: sttResult.kakaoNotice }); return; } catch (_) {}
                          }
                          try { await navigator.clipboard.writeText(sttResult.kakaoNotice); showToast('공유할 공지문이 복사되었습니다.'); } catch (_) {}
                        }}
                        className={`h-9 rounded-lg text-[11.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 ${ui.primaryBtn}`}
                      >
                        <Share2 className="w-3.5 h-3.5" /> 바로 공유
                      </button>
                      <button
                        type="button"
                        disabled={!sttResult.actionItems.length}
                        onClick={pushSttActionsToJiraEvent}
                        className={`h-9 rounded-lg text-[11.5px] font-bold border inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 ${ui.ghostBtn}`}
                      >
                        <ListChecks className="w-3.5 h-3.5" /> 행사 Jira
                      </button>
                      <button
                        type="button"
                        disabled={!sttResult.kakaoNotice.trim()}
                        onClick={() => { setParentExtraNote(sttResult.kakaoNotice); setCommTab('parent'); showToast('학부모 알림장으로 연결 완료'); }}
                        className={`h-9 rounded-lg text-[11.5px] font-bold border inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 ${ui.ghostBtn}`}
                      >
                        <Send className="w-3.5 h-3.5" /> 알림장 연동
                      </button>
                    </div>

                    {portal.sttHistory.length > 0 && (
                      <div className={`pt-3 border-t ${ui.border} space-y-1.5`}>
                        <div className="text-[11.5px] font-black flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> 최근 녹음 요약 ({portal.sttHistory.length})</div>
                        <div className="space-y-1 max-h-32 overflow-y-auto">
                          {portal.sttHistory.map((h) => (
                            <div key={h.id} className={`px-3 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11.5px] ${ui.inset}`}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSttTranscript(h.transcript || '');
                                  setSttResult({ kakaoNotice: h.kakaoNotice || h.summary || '', juboDigest: h.juboDigest || '', actionItems: h.actionItems || [], mentionedTeachers: [], mentionedStudents: [] });
                                }}
                                className="min-w-0 flex-1 text-left truncate cursor-pointer hover:underline"
                              >
                                <span className={`font-mono text-[10.5px] mr-2 ${ui.textMuted}`}>{h.createdAt}</span>
                                <span className="font-semibold">{(h.transcript || '').slice(0, 48)}</span>
                              </button>
                              <button type="button" onClick={() => setPortal((p) => ({ ...p, sttHistory: p.sttHistory.filter((x) => x.id !== h.id) }))} className="text-slate-400 hover:text-rose-500 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* --- 3-B. 학부모 알림장 카드 스튜디오 Pro (고도화 개별 페이지 통합) --- */}
              {commTab === 'parent' && (
                <Suspense fallback={<div className="p-10 text-center text-sm opacity-70">학부모 알림장 카드 스튜디오 불러오는 중...</div>}>
                  <HaesungParentReport embedded={true} isDarkMode={isDark} authUser={authUser} initialDate={parentReportTargetDate} onToast={showToast} />
                </Suspense>
              )}

              {/* --- 3-C. 정밀 ISO QR 허브 (중복 제거 · 임시링크 진단 · 인라인 수정 · 스캔 테스트) --- */}
              {commTab === 'qr' && (
                <section className={`p-4 sm:p-5 rounded-2xl border space-y-4 ${ui.card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-black">ISO 정식 스캔 QR 허브 (정밀 검증)</h2>
                      <p className={`text-[11.5px] mt-0.5 ${ui.textSub}`}>중복 자동 제거 · 임시링크 경고 · 주보 연동 QR 인라인 수정 · 확대 스캔 테스트 · 라벨 카드 PNG</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button type="button" onClick={handleSyncRealHanaQrsToJubo} className={`h-8 px-3 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.forestBtn}`}>
                        <Sparkles className="w-3.5 h-3.5" /> 하나바이블 실제 QR 일괄 교체
                      </button>
                      <button type="button" onClick={() => window.print()} className={`h-8 px-3 rounded-lg text-[11.5px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}>
                        <Printer className="w-3.5 h-3.5" /> A4 시트 인쇄
                      </button>
                    </div>
                  </div>

                  {warnQrCount > 0 && (
                    <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>임시/플레이스홀더 링크 {warnQrCount}건 감지됨 — 실제 유튜브나 교회 링크로 교체해야 스캔 후 정상 열립니다.</span>
                      </div>
                      <button type="button" onClick={handleSyncRealHanaQrsToJubo} className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold cursor-pointer shrink-0">
                        실제 링크로 자동 교체
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleAddQr} className={`p-3 rounded-xl border grid grid-cols-1 sm:grid-cols-12 gap-2 ${ui.inset}`}>
                    <input type="text" value={newQr.label} onChange={(e) => setNewQr((p) => ({ ...p, label: e.target.value }))} placeholder="QR 이름 *" className={`sm:col-span-4 h-9 px-3 rounded-lg text-[12px] font-bold border outline-none ${ui.input}`} />
                    <input type="url" value={newQr.url} onChange={(e) => setNewQr((p) => ({ ...p, url: e.target.value }))} placeholder="https://www.youtube.com/watch?v=..." className={`sm:col-span-6 h-9 px-3 rounded-lg text-[12px] font-mono border outline-none ${ui.input}`} />
                    <button type="submit" className={`sm:col-span-2 h-9 rounded-lg text-[12px] font-bold cursor-pointer ${ui.primaryBtn}`}>QR 생성</button>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {allQrs.map((q) => {
                      const isEd = editingQrId === q.id;
                      return (
                        <div key={q.id} className={`p-3.5 rounded-xl border space-y-2.5 min-w-0 ${ui.inset}`}>
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => setScanModalQr(q)}
                              ref={(el) => { qrSvgRefs.current[q.id] = el; }}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 shrink-0 cursor-pointer hover:ring-2 hover:ring-[#1F5132]"
                              title="클릭하여 확대 스캔 테스트"
                            >
                              <RealScannableQr value={q.url} size={74} fgColor="#111827" />
                            </button>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[13px] font-black truncate">{q.label}</span>
                                {q.synced && <span className="px-1.5 py-[1px] rounded text-[9.5px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">주보연동</span>}
                              </div>
                              <div>
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-[1px] rounded text-[10px] font-bold ${
                                    q.health.status === 'ok'
                                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                      : q.health.status === 'warn'
                                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                      : 'bg-rose-500/15 text-rose-600'
                                  }`}
                                >
                                  {q.health.message}
                                </span>
                              </div>
                              <div className={`text-[10.5px] font-mono truncate ${ui.textSub}`}>{q.url}</div>
                            </div>
                          </div>

                          {isEd ? (
                            <div className="flex gap-1.5">
                              <input type="url" value={editingQrUrl} onChange={(e) => setEditingQrUrl(e.target.value)} className={`flex-1 h-8 px-2 rounded-lg text-[11px] font-mono border outline-none ${ui.input}`} />
                              <button type="button" onClick={() => handleSaveEditedQrUrl(q)} className={`h-8 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${ui.forestBtn}`}>저장</button>
                              <button type="button" onClick={() => setEditingQrId('')} className={`h-8 px-2 rounded-lg text-[11px] cursor-pointer ${ui.softBtn}`}>취소</button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 flex-wrap">
                              <button type="button" onClick={() => setScanModalQr(q)} className={`h-7 px-2 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.primaryBtn}`}>
                                <Maximize2 className="w-3 h-3" /> 스캔테스트
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const svg = qrSvgRefs.current[q.id]?.querySelector('svg');
                                  downloadSvgElementAsPng(svg, `QR카드_${q.label}.png`, 1024, q.label);
                                  showToast(`[${q.label}] 라벨 카드형 PNG 저장`);
                                }}
                                className={`h-7 px-2 rounded-md text-[10.5px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}
                              >
                                <Download className="w-3 h-3" /> 카드PNG
                              </button>
                              <button type="button" onClick={() => { setEditingQrId(q.id); setEditingQrUrl(q.url); }} className={`h-7 px-2 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.softBtn}`}>
                                <Edit3 className="w-3 h-3" /> 수정
                              </button>
                              <a href={q.url} target="_blank" rel="noopener noreferrer" className={`h-7 px-2 rounded-md text-[10.5px] font-bold inline-flex items-center ${ui.softBtn}`} title="링크 열기">
                                <ExternalLink className="w-3 h-3" />
                              </a>
                              {!q.synced && (
                                <button type="button" onClick={() => setPortal((p) => ({ ...p, qrs: p.qrs.filter((x) => x.id !== q.id) }))} className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer ml-auto">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 4: 시각자료 · 활동지 스튜디오 (독립 컴포넌트 HaesungArtStudio)    */}
          {/* ================================================================= */}
          {activeTab === 'art' && (
            <Suspense fallback={<div className="p-10 text-center text-sm opacity-70">시각자료 스튜디오 불러오는 중...</div>}>
              <HaesungArtStudio isDarkMode={isDark} onToast={showToast} />
            </Suspense>
          )}

          {/* ================================================================= */}
          {/* TAB 4.5: 주간 활동내역 (반별 모바일 업로드 · 클라우드 앨범 · PC 동기화) */}
          {/* ================================================================= */}
          {activeTab === 'activity' && (
            <Suspense fallback={<div className="p-10 text-center text-sm opacity-70">주간 활동내역 앨범 불러오는 중...</div>}>
              <WeeklyActivityAlbum
                isDark={isDark}
                authUser={authUser}
                teacherRows={telemetry.teacherRows}
                classList={telemetry.classStats.map((c) => c.className)}
                onToast={showToast}
                onOpenParentReport={(targetWeek) => {
                  if (targetWeek) setParentReportTargetDate(targetWeek);
                  setCommTab('parent');
                  setActiveTab('comms');
                }}
              />
            </Suspense>
          )}

          {/* ================================================================= */}
          {/* TAB 5: 교사 직분·직책 등록 & 관리 · 달란트 · 심방                     */}
          {/* ================================================================= */}
          {activeTab === 'people' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={`p-1 rounded-xl border inline-grid grid-cols-3 gap-1 ${ui.card}`}>
                  {[
                    { id: 'teachers', label: `교사 · 직분 (${telemetry.teacherCount})` },
                    { id: 'talent', label: `달란트 · 출결 (${telemetry.regularCount})` },
                    { id: 'care', label: `심방 · 생일 (${telemetry.careStudents.length})` }
                  ].map((st) => (
                    <button key={st.id} type="button" onClick={() => setPeopleSubTab(st.id)} className={`h-8 px-3 rounded-lg text-[11.5px] font-bold cursor-pointer whitespace-nowrap ${peopleSubTab === st.id ? ui.primaryBtn : ui.textSub}`}>
                      {st.label}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => goScreen('kindergartenAttendance')} className={`h-9 px-3.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${ui.forestBtn}`}>
                  <ClipboardList className="w-4 h-4" /> 주일 출석부 열기
                </button>
              </div>

              {/* --- 5-A. 교사 직분 · 부서직책 · 담당반 등록 & 마스터 관리 --- */}
              {peopleSubTab === 'teachers' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-4 space-y-3 min-w-0">
                    <form onSubmit={addAttTeacher} className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.card}`}>
                      <div className="flex items-center justify-between">
                        <h3 className="text-[14.5px] font-black">교사 · 직분 신규 등록</h3>
                        <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">출석부 실시간 동기화</span>
                      </div>

                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>선생님 성함 *</label>
                        <input type="text" value={newTeacher.name} onChange={(e) => setNewTeacher((p) => ({ ...p, name: e.target.value }))} placeholder="성함 입력" className={`w-full h-9 px-3 rounded-xl text-[12.5px] font-bold border outline-none ${ui.input}`} />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>교회 직분</label>
                          <select value={newTeacher.churchTitle} onChange={(e) => setNewTeacher((p) => ({ ...p, churchTitle: e.target.value }))} className={`w-full h-9 px-2.5 rounded-xl text-[12px] font-bold border outline-none ${ui.input}`}>
                            <option value="">직분 선택</option>
                            {portal.churchTitles.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>부서 직책</label>
                          <select value={newTeacher.deptPosition} onChange={(e) => setNewTeacher((p) => ({ ...p, deptPosition: e.target.value }))} className={`w-full h-9 px-2.5 rounded-xl text-[12px] font-bold border outline-none ${ui.input}`}>
                            {portal.deptPositions.map((dp) => <option key={dp} value={dp}>{dp}</option>)}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>담당반</label>
                        <select value={newTeacher.assignedClass} onChange={(e) => setNewTeacher((p) => ({ ...p, assignedClass: e.target.value }))} className={`w-full h-9 px-2.5 rounded-xl text-[12px] font-bold border outline-none ${ui.input}`}>
                          {DEFAULT_CLASSES.map((cls) => <option key={cls} value={cls}>{cls}</option>)}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <input type="tel" value={newTeacher.phone} onChange={(e) => setNewTeacher((p) => ({ ...p, phone: e.target.value }))} placeholder="연락처 (010-...)" className={`h-9 px-3 rounded-xl text-[12px] font-mono border outline-none ${ui.input}`} />
                        <input type="text" value={newTeacher.memo} onChange={(e) => setNewTeacher((p) => ({ ...p, memo: e.target.value }))} placeholder="사역 메모" className={`h-9 px-3 rounded-xl text-[12px] border outline-none ${ui.input}`} />
                      </div>

                      <div className={`px-3 py-2 rounded-xl border text-[11.5px] flex items-center justify-between ${ui.inset}`}>
                        <span className={ui.textSub}>출석부 표기 미리보기</span>
                        <span className="font-black">{formatTeacherDisplayRole(newTeacher.churchTitle, newTeacher.deptPosition, newTeacher.assignedClass)}</span>
                      </div>

                      <button type="submit" className={`w-full h-10 rounded-xl text-[12.5px] font-black cursor-pointer ${ui.primaryBtn}`}>
                        교사 · 직분 등록
                      </button>
                    </form>

                    {/* 커스텀 직분 / 부서 직책 마스터 관리 */}
                    <section className={`p-4 rounded-2xl border space-y-2.5 ${ui.card}`}>
                      <button type="button" onClick={() => setShowRoleMaster((v) => !v)} className="w-full flex items-center justify-between text-[13px] font-black cursor-pointer">
                        <span className="inline-flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" /> 직분 · 부서 직책 마스터 관리</span>
                        <ChevronRight className={`w-4 h-4 transition-transform ${showRoleMaster ? 'rotate-90' : ''}`} />
                      </button>

                      {showRoleMaster && (
                        <div className={`pt-2.5 border-t ${ui.border} space-y-3`}>
                          <div className="space-y-1.5">
                            <div className={`text-[11px] font-bold ${ui.textSub}`}>교회 직분 목록 ({portal.churchTitles.length})</div>
                            <div className="flex flex-wrap gap-1">
                              {portal.churchTitles.map((ct) => (
                                <span key={ct} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${ui.softBtn}`}>
                                  {ct}
                                  <button type="button" onClick={() => setPortal((p) => ({ ...p, churchTitles: p.churchTitles.filter((x) => x !== ct) }))} className="opacity-60 hover:text-rose-500 cursor-pointer"><X className="w-3 h-3" /></button>
                                </span>
                              ))}
                            </div>
                            <div className="flex gap-1.5">
                              <input type="text" value={newChurchTitle} onChange={(e) => setNewChurchTitle(e.target.value)} placeholder="직분 추가 (예: 선교사)" className={`flex-1 h-8 px-2.5 rounded-lg text-[11.5px] border outline-none ${ui.input}`} />
                              <button
                                type="button"
                                onClick={() => {
                                  const v = newChurchTitle.trim();
                                  if (!v || portal.churchTitles.includes(v)) return;
                                  setPortal((p) => ({ ...p, churchTitles: [...p.churchTitles, v] }));
                                  setNewChurchTitle('');
                                  showToast(`[${v}] 직분 추가 완료`);
                                }}
                                className={`h-8 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${ui.primaryBtn}`}
                              >
                                추가
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className={`text-[11px] font-bold ${ui.textSub}`}>부서 직책 목록 ({portal.deptPositions.length})</div>
                            <div className="flex flex-wrap gap-1">
                              {portal.deptPositions.map((dp) => (
                                <span key={dp} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${ui.softBtn}`}>
                                  {dp}
                                  <button type="button" onClick={() => setPortal((p) => ({ ...p, deptPositions: p.deptPositions.filter((x) => x !== dp) }))} className="opacity-60 hover:text-rose-500 cursor-pointer"><X className="w-3 h-3" /></button>
                                </span>
                              ))}
                            </div>
                            <div className="flex gap-1.5">
                              <input type="text" value={newDeptPosition} onChange={(e) => setNewDeptPosition(e.target.value)} placeholder="직책 추가 (예: 간식팀장)" className={`flex-1 h-8 px-2.5 rounded-lg text-[11.5px] border outline-none ${ui.input}`} />
                              <button
                                type="button"
                                onClick={() => {
                                  const v = newDeptPosition.trim();
                                  if (!v || portal.deptPositions.includes(v)) return;
                                  setPortal((p) => ({ ...p, deptPositions: [...p.deptPositions, v] }));
                                  setNewDeptPosition('');
                                  showToast(`[${v}] 직책 추가 완료`);
                                }}
                                className={`h-8 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${ui.primaryBtn}`}
                              >
                                추가
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </section>
                  </div>

                  {/* 우측 8컬럼: 교사 명단 (직분·직책·담당반 인라인 수정 + 출석률) */}
                  <section className={`lg:col-span-8 p-4 sm:p-5 rounded-2xl border space-y-3.5 min-w-0 ${ui.card}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[14.5px] font-black">유치부 교사 명단 · 직분 관리 ({filteredTeachers.length}명)</h3>
                      <div className="flex items-center gap-1 overflow-x-auto hp4-no-scroll">
                        {['전체', '교역자·임원', '담임교사', '찬양·미디어'].map((f) => (
                          <button key={f} type="button" onClick={() => setTeacherRoleFilter(f)} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border whitespace-nowrap cursor-pointer ${teacherRoleFilter === f ? ui.primaryBtn + ' border-transparent' : ui.ghostBtn}`}>
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredTeachers.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {filteredTeachers.map((t) => (
                          <div key={t.id} className={`p-3.5 rounded-xl border space-y-2.5 min-w-0 ${ui.inset}`}>
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                                <span className="text-[14.5px] font-black">{t.name}</span>
                                <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold ${ui.softBtn}`}>{t.role}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[12.5px] font-mono font-black hp4-tabular">{t.rate}%</span>
                                <button type="button" onClick={() => deleteAttTeacher(t)} className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer" title="삭제"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                            </div>

                            {/* 직분 · 직책 · 담당반 즉시 수정 3분할 */}
                            <div className="grid grid-cols-3 gap-1.5">
                              <select value={t.churchTitle || ''} onChange={(e) => updateAttTeacher(t.id, { churchTitle: e.target.value })} className={`h-8 px-1.5 rounded-lg text-[11px] font-bold border outline-none cursor-pointer ${ui.input}`}>
                                <option value="">직분</option>
                                {portal.churchTitles.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                              </select>
                              <select value={t.deptPosition || ''} onChange={(e) => updateAttTeacher(t.id, { deptPosition: e.target.value })} className={`h-8 px-1.5 rounded-lg text-[11px] font-bold border outline-none cursor-pointer ${ui.input}`}>
                                <option value="">직책</option>
                                {portal.deptPositions.map((dp) => <option key={dp} value={dp}>{dp}</option>)}
                              </select>
                              <select value={t.assignedClass || ''} onChange={(e) => updateAttTeacher(t.id, { assignedClass: e.target.value })} className={`h-8 px-1.5 rounded-lg text-[11px] font-bold border outline-none cursor-pointer ${ui.input}`}>
                                <option value="">담당반</option>
                                {DEFAULT_CLASSES.map((cls) => <option key={cls} value={cls}>{cls}</option>)}
                              </select>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5">
                              <input type="tel" defaultValue={t.phone || ''} placeholder="연락처" onBlur={(e) => { if (e.target.value.trim() !== (t.phone || '')) updateAttTeacher(t.id, { phone: e.target.value.trim() }); }} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-mono border outline-none ${ui.input}`} />
                              <input type="text" defaultValue={t.memo || ''} placeholder="사역 메모" onBlur={(e) => { if (e.target.value.trim() !== (t.memo || '')) updateAttTeacher(t.id, { memo: e.target.value.trim() }); }} className={`h-8 px-2.5 rounded-lg text-[11.5px] border outline-none ${ui.input}`} />
                            </div>

                            <div className="flex items-center justify-between text-[10.5px]">
                              <span className={`font-mono ${ui.textMuted}`}>출석 {t.present}회 · 결석 {t.absent}회</span>
                              {t.phone && (
                                <a href={`tel:${t.phone}`} className="font-bold inline-flex items-center gap-1 hover:underline">
                                  <Phone className="w-3 h-3" /> 전화
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className={`p-6 rounded-xl border text-center text-[12px] ${ui.inset} ${ui.textSub}`}>해당 직분/직책 교사가 없습니다.</div>
                    )}
                  </section>
                </div>
              )}

              {/* --- 5-B. 달란트 원장 --- */}
              {peopleSubTab === 'talent' && (
                <section className={`p-4 sm:p-5 rounded-2xl border space-y-3.5 ${ui.card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-black">어린이 출결 · 달란트 실시간 원장</h2>
                      <p className={`text-[11.5px] mt-0.5 ${ui.textSub}`}>지급·차감 내역이 유치부 출석부 달란트 은행에 즉시 동기화됩니다.</p>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto hp4-no-scroll">
                      {['전체', ...telemetry.classStats.map((c) => c.className)].map((cls) => (
                        <button key={cls} type="button" onClick={() => setSelectedClassFilter(cls)} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border whitespace-nowrap cursor-pointer ${selectedClassFilter === cls ? ui.primaryBtn + ' border-transparent' : ui.ghostBtn}`}>
                          {cls}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 hp4-tabular">
                    {filteredTalentStudents.map((s) => (
                      <div key={s.id} className={`p-3.5 rounded-xl border space-y-2.5 ${ui.inset}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 truncate"><span className="text-[14px] font-black">{s.name}</span><span className={`text-[11.5px] ml-1.5 ${ui.textSub}`}>{s.className}</span></div>
                          <span className="text-[15px] font-mono font-black shrink-0">{s.totalTalent.toLocaleString()}T</span>
                        </div>
                        <div className={`text-[11px] font-mono flex items-center justify-between ${ui.textMuted}`}>
                          <span>출석 {s.present}회 ({s.rate}%)</span>
                          <span>자동 {s.autoTalent} · 보너스 +{s.manualBonus}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button type="button" onClick={() => handleQuickTalent(s, telemetry.talentRules.recite, '말씀 암송')} className={`h-8 rounded-lg text-[11px] font-bold cursor-pointer ${ui.forestBtn}`}>암송 +{telemetry.talentRules.recite}T</button>
                          <button type="button" onClick={() => handleQuickTalent(s, 10, '예배 모범')} className={`h-8 rounded-lg text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}>보너스 +10T</button>
                          <button type="button" onClick={() => handleQuickTalent(s, -10, '달란트 사용')} className={`h-8 rounded-lg text-[11px] font-bold cursor-pointer ${ui.softBtn}`}>사용 -10T</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* --- 5-C. 심방 · 생일 --- */}
              {peopleSubTab === 'care' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <section className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.card}`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[14px] font-black flex items-center gap-1.5"><HeartHandshake className="w-4 h-4 text-rose-500" /> 심방 필요 (3주 연속 결석)</h3>
                      <span className="font-mono text-[12px] font-black text-rose-500">{telemetry.careStudents.length}명</span>
                    </div>
                    {telemetry.careStudents.length > 0 ? (
                      <div className="space-y-2">
                        {telemetry.careStudents.map((s) => (
                          <div key={s.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${ui.inset}`}>
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-black">{s.name} <span className={`text-[11.5px] font-medium ml-1 ${ui.textSub}`}>{s.className} · 출석률 {s.rate}%</span></div>
                              {s.memo && <div className={`text-[11px] mt-0.5 ${ui.textMuted}`}>{s.memo}</div>}
                            </div>
                            <button type="button" onClick={() => { setParentPreset('care'); setCommTab('parent'); setActiveTab('comms'); }} className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}>안부문자</button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className={`p-5 rounded-xl border text-center text-[12px] ${ui.inset} ${ui.textSub}`}>최근 3주 연속 결석 어린이가 없습니다.</div>
                    )}
                  </section>

                  <section className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.card}`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[14px] font-black">{telemetry.curMonth}월 생일 어린이</h3>
                      <span className="font-mono text-[12px] font-black">{telemetry.monthBirthdays.length}명</span>
                    </div>
                    {telemetry.monthBirthdays.length > 0 ? (
                      <div className="space-y-2">
                        {telemetry.monthBirthdays.map((b) => (
                          <div key={b.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${ui.inset}`}>
                            <div><span className="text-[13.5px] font-black">{b.name}</span><span className={`text-[11.5px] ml-2 ${ui.textSub}`}>{b.className} · {b.month}월 {b.day}일</span></div>
                            <button type="button" onClick={() => handleQuickTalent(b, telemetry.talentRules.birthday, `${b.month}월 생일`)} className={`h-8 px-3 rounded-lg text-[11px] font-bold cursor-pointer ${ui.forestBtn}`}>생일 +{telemetry.talentRules.birthday}T</button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className={`p-5 rounded-xl border text-center text-[12px] ${ui.inset} ${ui.textSub}`}>출석부에서 어린이 생일을 입력하면 자동 연동됩니다.</div>
                    )}
                  </section>
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 6: 연간 행사 — Notion · Confluence · Jira 하이브리드 워크스페이스 */}
          {/* ================================================================= */}
          {activeTab === 'events' && (
            <div className="space-y-4 antialiased">
              {/* 1. 상단 행사 점검 요약 (미니멀 SaaS 리스크 보드) */}
              {globalEventRisks.length > 0 && (() => {
                const critCount = globalEventRisks.filter((r) => r.level === 'critical').length;
                const warnCount = globalEventRisks.length - critCount;
                return (
                  <section className={`rounded-2xl border overflow-hidden ${ui.card}`}>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center gap-1.5 text-[12.5px] font-black tracking-tight">
                          <ShieldAlert className={`w-4 h-4 shrink-0 ${critCount > 0 ? 'text-rose-500' : 'text-amber-500'}`} />
                          <span>행사 점검 요약</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-bold">
                          {critCount > 0 && (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${isDark ? 'bg-rose-500/15 text-rose-300' : 'bg-rose-50 text-rose-700'}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              긴급 {critCount}
                            </span>
                          )}
                          {warnCount > 0 && (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${isDark ? 'bg-amber-500/15 text-amber-300' : 'bg-amber-50 text-amber-800'}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              주의 {warnCount}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRiskPanelOpen((v) => !v)}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${ui.softBtn}`}
                      >
                        {riskPanelOpen ? '접기' : `펼치기 (${globalEventRisks.length})`}
                      </button>
                    </div>

                    {riskPanelOpen && (
                      <div className={`border-t ${ui.border} grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px ${isDark ? 'divide-[#232A38] bg-[#232A38]' : 'divide-slate-100 bg-slate-100'}`}>
                        {globalEventRisks.slice(0, 6).map((rk) => {
                          const isCrit = rk.level === 'critical';
                          return (
                            <button
                              key={rk.id}
                              type="button"
                              onClick={() => handleSelectEventCard(rk.eventId, 'issues')}
                              className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer group ${
                                isDark ? 'bg-[#131720] hover:bg-[#19202E]' : 'bg-white hover:bg-[#F8FAFC]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isCrit ? 'bg-rose-500' : 'bg-amber-500'}`} />
                                <div className="min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-2">
                                  <span className="text-[12px] font-black truncate">{rk.eventTitle}</span>
                                  <span className={`text-[11.5px] font-medium truncate ${isCrit ? (isDark ? 'text-rose-300' : 'text-rose-600') : ui.textSub}`}>
                                    {rk.text}
                                  </span>
                                </div>
                              </div>
                              <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${ui.textMuted}`} />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })()}

              {/* 2. 상단 컨트롤 바: 뷰 스위처 + 담당 교사 필터 + 선생님 알림함 + 자동 파싱 */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5 hide-scrollbar">
                  <div className={`p-1 rounded-xl border inline-flex gap-1 shrink-0 ${ui.card}`}>
                    {[
                      { id: 'kanban', label: '칸반 보드', icon: Columns },
                      { id: 'timeline', label: '연간 로드맵', icon: GanttChart },
                      { id: 'table', label: '목록 표', icon: TableIcon }
                    ].map((v) => {
                      const Icon = v.icon;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setEventViewMode(v.id)}
                          className={`h-8 px-3 rounded-lg text-[12px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                            eventViewMode === v.id ? ui.primaryBtn + ' shadow-xs' : `${isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" /> {v.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* 담당 선생님별 필터 */}
                  <select
                    value={activeTeacherFilter}
                    onChange={(e) => setActiveTeacherFilter(e.target.value)}
                    className={`h-10 px-3 rounded-xl text-[12px] font-bold border outline-none shrink-0 cursor-pointer ${ui.input}`}
                  >
                    <option value="전체">담당: 전체 선생님</option>
                    {teacherNames.map((nm) => (
                      <option key={nm} value={nm}>담당: {nm} 선생님</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAlertInbox((v) => !v)}
                    className={`relative h-10 px-3.5 rounded-xl border text-[12px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      showAlertInbox
                        ? ui.primaryBtn + ' border-transparent'
                        : unreadAlertCount > 0
                        ? isDark
                          ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                          : 'bg-rose-50 border-rose-300 text-rose-700'
                        : ui.ghostBtn
                    }`}
                  >
                    <Bell className={`w-3.5 h-3.5 ${unreadAlertCount > 0 ? 'animate-pulse' : ''}`} />
                    <span>교사 알림함</span>
                    {unreadAlertCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-mono font-black leading-none">
                        {unreadAlertCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowEventParserModal(true)}
                    className={`h-10 px-3.5 rounded-xl text-[12px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs ${ui.forestBtn}`}
                  >
                    <Wand2 className="w-3.5 h-3.5" /> 공지·계획서 파싱
                  </button>
                </div>
              </div>

              {/* 2-B. 담당 선생님 협업 알림함 (접이식 실시간 수신함) */}
              {showAlertInbox && (
                <section className={`p-4 rounded-2xl border space-y-3 ${ui.card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-dashed border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-rose-500" />
                      <span className="text-[13.5px] font-black">
                        선생님 협업 알림함 ({activeTeacherFilter === '전체' ? '전체' : `${activeTeacherFilter} 선생님`} · 미확인 {unreadAlertCount}건)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {unreadAlertCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setTeacherAlerts((prev) => prev.map((x) => (x.status === 'unread' ? { ...x, status: 'read' } : x)));
                            broadcastHaesungSync('teacher-alert');
                            showToast('모든 알림을 읽음 처리했습니다.');
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}
                        >
                          모두 확인
                        </button>
                      )}
                      {visibleTeacherAlerts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!window.confirm('완료·확인된 알림을 정리할까요?')) return;
                            setTeacherAlerts((prev) => prev.filter((x) => x.status === 'unread'));
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}
                        >
                          완료 알림 정리
                        </button>
                      )}
                    </div>
                  </div>

                  {visibleTeacherAlerts.length === 0 ? (
                    <div className={`py-6 text-center text-[12px] font-semibold ${ui.textSub}`}>
                      도착한 협업 알림이 없습니다. 아래 태스크나 행사에서 [알림] 버튼을 눌러 담당 선생님께 즉시 요청해 보세요.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                      {visibleTeacherAlerts.map((al) => (
                        <div
                          key={al.id}
                          className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all ${
                            al.status === 'unread'
                              ? isDark
                                ? 'bg-rose-950/25 border-rose-500/40'
                                : 'bg-amber-50/70 border-amber-300'
                              : ui.inset
                          }`}
                        >
                          <div
                            onClick={() => handleSelectEventCard(al.eventId, al.issueId ? 'issues' : 'collab')}
                            className="min-w-0 flex-1 cursor-pointer space-y-0.5"
                          >
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-black ${al.status === 'done' ? 'bg-emerald-600 text-white' : al.status === 'unread' ? 'bg-rose-600 text-white' : ui.softBtn}`}>
                                {al.status === 'done' ? '완료보고' : al.status === 'unread' ? '새 알림' : '확인됨'}
                              </span>
                              <span className="text-[12px] font-black">{al.teacher} 선생님</span>
                              <span className={`text-[10.5px] font-mono font-semibold ${ui.textSub}`}>{al.createdAt}</span>
                            </div>
                            <div className={`text-[12.5px] font-bold leading-snug ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                              {al.message}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {al.status === 'unread' && (
                              <button
                                type="button"
                                onClick={() => handleRespondToAlert(al, false)}
                                className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}
                              >
                                확인
                              </button>
                            )}
                            {al.status !== 'done' && (
                              <button
                                type="button"
                                onClick={() => handleRespondToAlert(al, true)}
                                className={`h-8 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.forestBtn}`}
                              >
                                완료 보고
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* 3. 뷰 1: 드래그 앤 드롭 4컬럼 칸반 보드 (모바일 가로 스냅 스와이프 + 고선명 카드) */}
              {eventViewMode === 'kanban' && (
                <div className="space-y-1.5">
                  <div className={`flex items-center justify-between px-1 text-[11px] font-semibold ${ui.textSub}`}>
                    <span>PC: 카드를 끌어 단계 이동 · 모바일: 좌우 스와이프 &amp; 화살표 원탭 이동</span>
                    <span className="font-mono font-bold">총 {filteredEvents.length}개 행사</span>
                  </div>

                  <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 md:grid md:grid-cols-2 xl:grid-cols-4 md:overflow-visible md:pb-0">
                    {EVENT_STAGES.map((st, stageIdx) => {
                      const colEvents = filteredEvents.filter((e) => e.stage === st.id);
                      const isOver = dragOverStage === st.id && Boolean(dragEventId);
                      const dotColor =
                        st.id === 'done'
                          ? 'bg-emerald-500'
                          : st.id === 'review'
                          ? 'bg-amber-500'
                          : st.id === 'in_progress'
                          ? 'bg-sky-500'
                          : 'bg-slate-400';

                      return (
                        <div
                          key={st.id}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragOverStage !== st.id) setDragOverStage(st.id);
                          }}
                          onDragLeave={() => {
                            if (dragOverStage === st.id) setDragOverStage('');
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const droppedId = e.dataTransfer.getData('text/plain') || dragEventId;
                            if (droppedId) handleMoveEventStage(droppedId, st.id);
                            setDragEventId('');
                            setDragOverStage('');
                          }}
                          className={`min-w-[82vw] sm:min-w-[300px] md:min-w-0 snap-center p-3 rounded-2xl border space-y-2.5 min-h-[190px] transition-all duration-150 ${ui.card} ${
                            isOver
                              ? isDark
                                ? 'ring-2 ring-emerald-400 bg-emerald-950/25 border-emerald-400/60'
                                : 'ring-2 ring-[#1F5132] bg-emerald-50/50 border-[#1F5132]'
                              : ''
                          }`}
                        >
                          <div className="flex items-center justify-between px-1 pb-1.5 border-b border-slate-200/70 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                              <span className={`w-2.5 h-2.5 rounded-full ${dotColor}`} />
                              <span className={`text-[13px] font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                {st.label}
                              </span>
                            </div>
                            <span className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-black ${ui.softBtn}`}>
                              {colEvents.length}
                            </span>
                          </div>

                          <div className="space-y-2.5">
                            {colEvents.map((ev) => {
                              const isSel = activeEvent?.id === ev.id;
                              const isDragging = dragEventId === ev.id;
                              return (
                                <div
                                  key={ev.id}
                                  draggable
                                  onDragStart={(e) => {
                                    setDragEventId(ev.id);
                                    e.dataTransfer.setData('text/plain', ev.id);
                                    e.dataTransfer.effectAllowed = 'move';
                                  }}
                                  onDragEnd={() => {
                                    setDragEventId('');
                                    setDragOverStage('');
                                  }}
                                  onClick={() => handleSelectEventCard(ev.id)}
                                  className={`p-3.5 rounded-xl border space-y-2.5 cursor-grab active:cursor-grabbing transition-all ${
                                    isDragging ? 'opacity-45 scale-[0.98]' : ''
                                  } ${
                                    isSel
                                      ? isDark
                                        ? 'bg-[#1D2433] ring-2 ring-emerald-400 border-emerald-400/50 shadow-md'
                                        : 'bg-white ring-2 ring-[#1F5132] border-[#1F5132]/30 shadow-md'
                                      : isDark
                                      ? 'bg-[#181E2B] border-[#2C3548] hover:border-slate-500'
                                      : 'bg-white border-slate-200/90 hover:border-slate-400 shadow-[0_1px_3px_rgba(15,23,42,0.06)]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1.5">
                                    <div className="flex items-center gap-1.5">
                                      <GripVertical className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                                      <span
                                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-extrabold ${
                                          ev.health.riskLevel === '위험'
                                            ? 'bg-rose-600 text-white'
                                            : ev.health.riskLevel === '주의'
                                            ? isDark
                                              ? 'bg-amber-500/25 text-amber-300'
                                              : 'bg-amber-100 text-amber-900'
                                            : isDark
                                            ? 'bg-emerald-500/20 text-emerald-300'
                                            : 'bg-emerald-100 text-emerald-800'
                                        }`}
                                      >
                                        {ev.health.riskLevel}
                                      </span>
                                    </div>
                                    <span className={`font-mono text-[11.5px] font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                      {calcDDay(ev.date)}
                                    </span>
                                  </div>

                                  <div className={`text-[14px] font-black leading-snug tracking-tight ${isDark ? 'text-white' : 'text-slate-950'}`}>
                                    {ev.title}
                                  </div>

                                  <div className={`text-[11.5px] font-semibold flex items-center justify-between gap-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                    <span className="font-mono font-bold">{ev.date}</span>
                                    <span className="truncate">총괄: <b>{ev.owner || '미지정'}</b></span>
                                  </div>

                                  <div className="space-y-1">
                                    <div className={`flex items-center justify-between text-[11px] font-mono font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                                      <span>진행률 {ev.health.progress}%</span>
                                      <span>{ev.health.done}/{ev.health.total} 완료</span>
                                    </div>
                                    <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                                      <div
                                        className="h-full rounded-full bg-[#1F5132] dark:bg-emerald-400 transition-all duration-300"
                                        style={{ width: `${ev.health.progress}%` }}
                                      />
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={stageIdx === 0}
                                        onClick={() => handleShiftEventStage(ev, -1)}
                                        className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer ${ui.ghostBtn}`}
                                        title="이전 단계로 이동"
                                      >
                                        <ChevronLeft className="w-3.5 h-3.5" />
                                      </button>
                                      <select
                                        value={ev.stage}
                                        onChange={(e) => handleMoveEventStage(ev.id, e.target.value)}
                                        className={`h-7 px-1.5 rounded-lg text-[11px] font-bold border outline-none cursor-pointer ${ui.input}`}
                                      >
                                        {EVENT_STAGES.map((opt) => (
                                          <option key={opt.id} value={opt.id}>{opt.short}</option>
                                        ))}
                                      </select>
                                      <button
                                        type="button"
                                        disabled={stageIdx === EVENT_STAGES.length - 1}
                                        onClick={() => handleShiftEventStage(ev, 1)}
                                        className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer ${ui.ghostBtn}`}
                                        title="다음 단계로 이동"
                                      >
                                        <ChevronRight className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      {ev.budget > 0 && (
                                        <span className={`text-[10.5px] font-mono font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                          {ev.health.budgetRatio}%
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => notifyTeacherForTask({ ev, shareMode: false })}
                                        className={`h-7 px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                                          isDark
                                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25'
                                            : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                        }`}
                                        title="총괄 선생님께 알림 보내기"
                                      >
                                        <Bell className="w-3 h-3" /> 알림
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}

                            {colEvents.length === 0 && (
                              <div className={`py-8 px-3 rounded-xl border border-dashed text-center text-[11.5px] font-semibold ${ui.textSub} ${ui.border}`}>
                                {isOver ? '여기에 놓으면 단계가 이동됩니다' : '행사를 이 칸으로 끌어다 놓으세요'}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. 뷰 2: 연간 1~12월 타임라인 로드맵 */}
              {eventViewMode === 'timeline' && (
                <section className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${ui.card}`}>
                  <h3 className="text-[14.5px] font-black">연간 행사 로드맵 (1월 ~ 12월)</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((mo) => {
                      const monthEvs = filteredEvents.filter((e) => e.date && Number(e.date.slice(5, 7)) === mo);
                      return (
                        <div key={mo} className={`p-3 rounded-xl border min-h-[112px] space-y-1.5 ${ui.inset}`}>
                          <div className="flex items-center justify-between text-[12px] font-mono font-black">
                            <span>{mo}월</span>
                            {monthEvs.length > 0 && <span className="text-emerald-600 dark:text-emerald-400">{monthEvs.length}건</span>}
                          </div>
                          {monthEvs.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => handleSelectEventCard(ev.id)}
                              className={`w-full p-2 rounded-lg border text-left text-[11.5px] cursor-pointer ${activeEvent?.id === ev.id ? ui.primaryBtn + ' border-transparent' : ui.card}`}
                            >
                              <div className="font-black truncate">{ev.title}</div>
                              <div className="font-mono text-[10px] font-bold opacity-85 mt-0.5">{ev.date.slice(5)} · {ev.health.progress}%</div>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 5. 뷰 3: 목록 표 */}
              {eventViewMode === 'table' && (
                <section className={`rounded-2xl border overflow-hidden ${ui.card}`}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[12.5px] border-collapse hp4-tabular">
                      <thead>
                        <tr className={ui.inset}>
                          <th className="px-4 py-3 text-left font-black whitespace-nowrap">행사명</th>
                          <th className="px-3 py-3 text-center font-black whitespace-nowrap">단계</th>
                          <th className="px-3 py-3 text-center font-black whitespace-nowrap">날짜 / D-Day</th>
                          <th className="px-3 py-3 text-center font-black whitespace-nowrap">총괄</th>
                          <th className="px-3 py-3 text-center font-black whitespace-nowrap">진행률</th>
                          <th className="px-3 py-3 text-right font-black whitespace-nowrap">집행 / 예산</th>
                          <th className="px-3 py-3 text-center font-black whitespace-nowrap">리스크</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isDark ? 'divide-[#232A38]' : 'divide-[#E2E6EC]'}`}>
                        {filteredEvents.map((ev) => (
                          <tr key={ev.id} onClick={() => handleSelectEventCard(ev.id)} className={`cursor-pointer transition-colors ${activeEvent?.id === ev.id ? ui.inset : ''}`}>
                            <td className="px-4 py-3 font-black whitespace-nowrap">{ev.title}</td>
                            <td className="px-3 py-3 text-center whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded text-[11px] font-extrabold ${ui.softBtn}`}>
                                {EVENT_STAGES.find((s) => s.id === ev.stage)?.short}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-center font-mono text-[11.5px] font-bold whitespace-nowrap">{ev.date} ({calcDDay(ev.date)})</td>
                            <td className="px-3 py-3 text-center font-bold whitespace-nowrap">{ev.owner}</td>
                            <td className="px-3 py-3 text-center font-mono font-black whitespace-nowrap">{ev.health.done}/{ev.health.total} ({ev.health.progress}%)</td>
                            <td className="px-3 py-3 text-right font-mono text-[11.5px] font-bold whitespace-nowrap">{formatKRW(ev.spent)} / {formatKRW(ev.budget)}</td>
                            <td className="px-3 py-3 text-center whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded text-[11px] font-extrabold ${ev.health.riskLevel === '위험' ? 'bg-rose-600 text-white' : ev.health.riskLevel === '주의' ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'}`}>
                                {ev.health.riskLevel}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* 6. 하단: 새 행사 빠른 등록(4컬럼) + 선택 행사 협업 상세 워크스페이스(8컬럼) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <form onSubmit={handleAddEvent} className={`lg:col-span-4 p-4 sm:p-5 rounded-2xl border space-y-2.5 min-w-0 order-2 lg:order-1 ${ui.card}`}>
                  <h3 className="text-[14.5px] font-black">새 행사 빠른 등록</h3>
                  <input type="text" value={newEventForm.title} onChange={(e) => setNewEventForm((p) => ({ ...p, title: e.target.value }))} placeholder="행사명 *" className={`w-full h-10 px-3 rounded-xl text-[13px] font-bold border outline-none ${ui.input}`} />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="date" value={newEventForm.date} onChange={(e) => setNewEventForm((p) => ({ ...p, date: e.target.value }))} className={`h-10 px-2.5 rounded-xl text-[12px] font-mono font-bold border outline-none ${ui.input}`} />
                    <select value={newEventForm.owner} onChange={(e) => setNewEventForm((p) => ({ ...p, owner: e.target.value }))} className={`h-10 px-2 rounded-xl text-[12px] font-bold border outline-none ${ui.input}`}>
                      <option value="미지정">총괄 교사 선택</option>
                      {teacherNames.map((nm) => <option key={nm} value={nm}>{nm}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" value={newEventForm.location} onChange={(e) => setNewEventForm((p) => ({ ...p, location: e.target.value }))} placeholder="장소" className={`h-10 px-3 rounded-xl text-[12.5px] font-semibold border outline-none ${ui.input}`} />
                    <input type="number" step="10000" value={newEventForm.budget} onChange={(e) => setNewEventForm((p) => ({ ...p, budget: e.target.value }))} placeholder="예산 (원)" className={`h-10 px-3 rounded-xl text-[12.5px] font-mono font-bold border outline-none ${ui.input}`} />
                  </div>
                  <button type="submit" className={`w-full h-10 rounded-xl text-[13px] font-extrabold cursor-pointer ${ui.primaryBtn}`}>행사 등록</button>
                </form>

                {activeEvent ? (
                  <section ref={eventDetailRef} className={`lg:col-span-8 p-4 sm:p-5 rounded-2xl border space-y-4 min-w-0 order-1 lg:order-2 scroll-mt-4 ${ui.card}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap text-[11.5px] font-mono">
                          <span className={`px-2 py-0.5 rounded-md font-extrabold ${ui.softBtn}`}>{activeEvent.category}</span>
                          <span className="font-black">{calcDDay(activeEvent.date)}</span>
                          <span className={`font-extrabold ${activeEvent.health.riskLevel === '위험' ? 'text-rose-600 dark:text-rose-400' : activeEvent.health.riskLevel === '주의' ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-400'}`}>
                            리스크: {activeEvent.health.riskLevel}
                          </span>
                        </div>
                        <h2 className="text-[19px] font-black tracking-tight mt-1">{activeEvent.title}</h2>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap shrink-0 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => notifyTeacherForTask({ ev: activeEvent, shareMode: true })}
                          className={`h-9 px-3 rounded-xl text-[12px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${ui.forestBtn}`}
                        >
                          <Bell className="w-3.5 h-3.5" /> 총괄 알림·공유
                        </button>
                        <button
                          type="button"
                          onClick={() => sendEventProactiveAlertToTeachers(activeEvent)}
                          className={`h-9 px-3 rounded-xl text-[12px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}
                        >
                          <Send className="w-3.5 h-3.5" /> 미완료 공지
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setParentPreset('weekly');
                            setParentExtraNote(`[${activeEvent.title}] 안내\n- 일시: ${activeEvent.date} ${activeEvent.time}\n- 장소: ${activeEvent.location}\n${activeEvent.description || ''}`);
                            setCommTab('parent');
                            setActiveTab('comms');
                            showToast('부모안내문 연동 완료');
                          }}
                          className={`h-9 px-3 rounded-xl text-[12px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}
                        >
                          <MessageSquare className="w-3.5 h-3.5" /> 부모안내
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!window.confirm('이 행사를 삭제할까요?')) return;
                            setPortal((p) => ({ ...p, events: p.events.filter((e) => e.id !== activeEvent.id) }));
                            showToast('행사 삭제 완료');
                          }}
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer ${ui.ghostBtn}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* 모바일 가로 스크롤 대응 상세 서브탭 (이슈 · 협업댓글 · 기획서 · 예산) */}
                    <div className="overflow-x-auto pb-0.5 hide-scrollbar">
                      <div className={`p-1 rounded-xl border inline-flex gap-1 whitespace-nowrap ${ui.inset}`}>
                        {[
                          { id: 'issues', label: `이슈 트래커 (${activeEvent.health.done}/${activeEvent.health.total})` },
                          { id: 'collab', label: `협업 · 댓글 (${(activeEvent.comments || []).length})` },
                          { id: 'spec', label: '기획서 · 안전' },
                          { id: 'budget', label: `예산 원장 (${activeEvent.health.budgetRatio}%)` }
                        ].map((dt) => (
                          <button
                            key={dt.id}
                            type="button"
                            onClick={() => setEventDetailTab(dt.id)}
                            className={`h-8 px-3 rounded-lg text-[12px] font-extrabold cursor-pointer transition-all ${
                              eventDetailTab === dt.id ? ui.primaryBtn + ' shadow-xs' : `${isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`
                            }`}
                          >
                            {dt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 6-1. 드래그 정렬 + 담당자 원클릭 알림 지원 이슈 트래커 */}
                    {eventDetailTab === 'issues' && (
                      <div className="space-y-3">
                        <form onSubmit={handleAddIssueToEvent} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <input type="text" value={newIssueForm.title} onChange={(e) => setNewIssueForm((p) => ({ ...p, title: e.target.value }))} placeholder="새 준비 태스크 / 이슈 입력..." className={`sm:col-span-5 h-10 px-3 rounded-xl text-[12.5px] font-semibold border outline-none ${ui.input}`} />
                          <div className="grid grid-cols-12 gap-2 sm:contents">
                            <select value={newIssueForm.priority} onChange={(e) => setNewIssueForm((p) => ({ ...p, priority: e.target.value }))} className={`col-span-4 sm:col-span-2 h-10 px-2 rounded-xl text-[12px] font-bold border outline-none ${ui.input}`}>
                              <option value="긴급">긴급</option>
                              <option value="높음">높음</option>
                              <option value="보통">보통</option>
                            </select>
                            <select value={newIssueForm.assignee} onChange={(e) => setNewIssueForm((p) => ({ ...p, assignee: e.target.value }))} className={`col-span-5 sm:col-span-3 h-10 px-2 rounded-xl text-[12px] font-bold border outline-none ${ui.input}`}>
                              <option value="미지정">담당 교사</option>
                              {teacherNames.map((nm) => <option key={nm} value={nm}>{nm}</option>)}
                            </select>
                            <button type="submit" className={`col-span-3 sm:col-span-2 h-10 rounded-xl text-[12px] font-extrabold cursor-pointer ${ui.primaryBtn}`}>추가</button>
                          </div>
                        </form>

                        <div className="space-y-2">
                          {(activeEvent.issues || []).map((iss) => {
                            const isIssOver = dragOverIssueId === iss.id && dragIssueId !== iss.id;
                            return (
                              <div
                                key={iss.id}
                                draggable
                                onDragStart={() => setDragIssueId(iss.id)}
                                onDragOver={(e) => {
                                  e.preventDefault();
                                  if (dragOverIssueId !== iss.id) setDragOverIssueId(iss.id);
                                }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  handleDropIssueOrder(iss.id);
                                }}
                                onDragEnd={() => {
                                  setDragIssueId('');
                                  setDragOverIssueId('');
                                }}
                                className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all ${ui.inset} ${
                                  isIssOver ? 'ring-2 ring-emerald-500 border-emerald-500' : ''
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <GripVertical className="w-4 h-4 text-slate-400 shrink-0 cursor-grab" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextSt = iss.status === 'todo' ? 'in_progress' : iss.status === 'in_progress' ? 'done' : 'todo';
                                      updateEvent(activeEvent.id, { issues: activeEvent.issues.map((x) => (x.id === iss.id ? { ...x, status: nextSt } : x)) });
                                    }}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-black shrink-0 cursor-pointer ${
                                      iss.status === 'done'
                                        ? 'bg-emerald-600 text-white'
                                        : iss.status === 'in_progress'
                                        ? 'bg-sky-600 text-white'
                                        : isDark
                                        ? 'bg-slate-700 text-slate-100'
                                        : 'bg-slate-200 text-slate-800'
                                    }`}
                                  >
                                    {iss.status === 'done' ? '완료' : iss.status === 'in_progress' ? '진행' : '할일'}
                                  </button>
                                  <span className={`font-mono text-[11px] font-bold shrink-0 ${ui.textSub}`}>{iss.key}</span>
                                  <span className={`text-[13px] font-bold break-keep ${iss.status === 'done' ? 'line-through opacity-50' : isDark ? 'text-white' : 'text-slate-900'}`}>
                                    {iss.title}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap shrink-0 pl-6 sm:pl-0">
                                  <select
                                    value={iss.priority}
                                    onChange={(e) => updateEvent(activeEvent.id, { issues: activeEvent.issues.map((x) => (x.id === iss.id ? { ...x, priority: e.target.value } : x)) })}
                                    className={`h-8 px-2 rounded-lg text-[11px] font-bold border outline-none ${ui.input}`}
                                  >
                                    <option value="긴급">긴급</option>
                                    <option value="높음">높음</option>
                                    <option value="보통">보통</option>
                                  </select>
                                  <select
                                    value={iss.assignee || '미지정'}
                                    onChange={(e) => {
                                      const nextAssignee = e.target.value;
                                      updateEvent(activeEvent.id, { issues: activeEvent.issues.map((x) => (x.id === iss.id ? { ...x, assignee: nextAssignee } : x)) });
                                      if (nextAssignee !== '미지정') {
                                        notifyTeacherForTask({ ev: activeEvent, issue: { ...iss, assignee: nextAssignee }, targetTeacher: nextAssignee });
                                      }
                                    }}
                                    className={`h-8 px-2 rounded-lg text-[11px] font-bold border outline-none ${ui.input}`}
                                  >
                                    <option value="미지정">미지정</option>
                                    {teacherNames.map((nm) => <option key={nm} value={nm}>{nm}</option>)}
                                  </select>

                                  <button
                                    type="button"
                                    onClick={() => notifyTeacherForTask({ ev: activeEvent, issue: iss, shareMode: false })}
                                    className={`h-8 px-2 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                                      isDark
                                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                                        : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                    }`}
                                    title="담당 선생님께 알림 띄우기"
                                  >
                                    <Bell className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => notifyTeacherForTask({ ev: activeEvent, issue: iss, shareMode: true })}
                                    className={`h-8 px-2 rounded-lg border inline-flex items-center justify-center cursor-pointer ${ui.ghostBtn}`}
                                    title="카톡/문자로 즉시 공유"
                                  >
                                    <Share2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateEvent(activeEvent.id, { issues: activeEvent.issues.filter((x) => x.id !== iss.id) })}
                                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                          {(!activeEvent.issues || activeEvent.issues.length === 0) && (
                            <div className={`p-5 rounded-xl border border-dashed text-center text-[12.5px] font-semibold ${ui.textSub} ${ui.border}`}>
                              등록된 태스크가 없습니다. 위 입력칸에서 준비 항목과 담당 교사를 배정하세요.
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 6-1B. 선생님 실시간 협업 · 댓글 & @멘션 알림 스레드 */}
                    {eventDetailTab === 'collab' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-1.5">
                          {['준비 완료했습니다', '내일까지 마무리할게요', '물품 지원이 필요해요', '예산 확인 부탁드립니다'].map((qMsg) => (
                            <button
                              key={qMsg}
                              type="button"
                              onClick={() => handleAddEventComment(null, qMsg)}
                              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.ghostBtn}`}
                            >
                              + {qMsg}
                            </button>
                          ))}
                        </div>

                        <form onSubmit={handleAddEventComment} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <div className="grid grid-cols-2 gap-2 sm:contents">
                            <select
                              value={collabAuthor || teacherNames[0] || ''}
                              onChange={(e) => setCollabAuthor(e.target.value)}
                              className={`sm:col-span-3 h-10 px-2 rounded-xl text-[12px] font-bold border outline-none ${ui.input}`}
                            >
                              <option value="운영팀">작성: 운영팀</option>
                              {teacherNames.map((nm) => <option key={nm} value={nm}>작성: {nm}</option>)}
                            </select>
                            <select
                              value={collabMention}
                              onChange={(e) => setCollabMention(e.target.value)}
                              className={`sm:col-span-3 h-10 px-2 rounded-xl text-[12px] font-bold border outline-none ${ui.input}`}
                            >
                              <option value="">@알림 없음</option>
                              {teacherNames.map((nm) => <option key={nm} value={nm}>@{nm} 알림</option>)}
                            </select>
                          </div>
                          <div className="flex gap-2 sm:contents">
                            <input
                              type="text"
                              value={collabText}
                              onChange={(e) => setCollabText(e.target.value)}
                              placeholder="진행 상황 공유 또는 요청 남기기..."
                              className={`flex-1 min-w-0 sm:col-span-4 h-10 px-3 rounded-xl text-[12.5px] font-semibold border outline-none ${ui.input}`}
                            />
                            <button type="submit" className={`px-4 sm:px-0 sm:col-span-2 h-10 rounded-xl text-[12px] font-extrabold shrink-0 cursor-pointer ${ui.primaryBtn}`}>
                              등록
                            </button>
                          </div>
                        </form>

                        <div className="space-y-2 max-h-[280px] overflow-y-auto">
                          {(activeEvent.comments || []).map((cm) => (
                            <div key={cm.id} className={`p-3 rounded-xl border space-y-1 ${ui.inset}`}>
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-black">{cm.author}</span>
                                  {cm.mention && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-extrabold text-[10px]">
                                      @{cm.mention} 알림발송
                                    </span>
                                  )}
                                </div>
                                <span className={`font-mono font-semibold ${ui.textSub}`}>{cm.createdAt}</span>
                              </div>
                              <div className={`text-[12.5px] font-semibold leading-relaxed ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                                {cm.text}
                              </div>
                            </div>
                          ))}
                          {(!activeEvent.comments || activeEvent.comments.length === 0) && (
                            <div className={`p-6 rounded-xl border border-dashed text-center text-[12px] font-semibold ${ui.textSub} ${ui.border}`}>
                              아직 협업 기록이 없습니다. @알림 교사를 선택하고 메시지를 남기면 해당 선생님 알림함에 즉시 표시됩니다.
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 6-2. 기획서 · 안전 계획 */}
                    {eventDetailTab === 'spec' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>날짜</label>
                            <input type="date" value={activeEvent.date} onChange={(e) => updateEvent(activeEvent.id, { date: e.target.value })} className={`w-full h-10 px-2.5 rounded-xl text-[12px] font-mono font-bold border outline-none ${ui.input}`} />
                          </div>
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>시간</label>
                            <input type="text" value={activeEvent.time} onChange={(e) => updateEvent(activeEvent.id, { time: e.target.value })} className={`w-full h-10 px-2.5 rounded-xl text-[12.5px] font-semibold border outline-none ${ui.input}`} />
                          </div>
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>장소</label>
                            <input type="text" value={activeEvent.location} onChange={(e) => updateEvent(activeEvent.id, { location: e.target.value })} className={`w-full h-10 px-2.5 rounded-xl text-[12.5px] font-semibold border outline-none ${ui.input}`} />
                          </div>
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>총괄 담당</label>
                            <select
                              value={activeEvent.owner || '미지정'}
                              onChange={(e) => {
                                const nextOwner = e.target.value;
                                updateEvent(activeEvent.id, { owner: nextOwner });
                                if (nextOwner !== '미지정') {
                                  notifyTeacherForTask({ ev: { ...activeEvent, owner: nextOwner }, targetTeacher: nextOwner });
                                }
                              }}
                              className={`w-full h-10 px-2 rounded-xl text-[12px] font-bold border outline-none ${ui.input}`}
                            >
                              <option value="미지정">미지정</option>
                              {teacherNames.map((nm) => <option key={nm} value={nm}>{nm}</option>)}
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>행사 목적 · 진행 개요</label>
                          <textarea rows={3} value={activeEvent.description || ''} onChange={(e) => updateEvent(activeEvent.id, { description: e.target.value })} className={`w-full p-3 rounded-xl text-[12.5px] font-medium border outline-none resize-none ${ui.input}`} />
                        </div>
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${ui.textSub}`}>안전 · 비상 대처 계획 (알레르기 · 동선 · 우천 시 대안)</label>
                          <textarea rows={2} value={activeEvent.safetyPlan || ''} onChange={(e) => updateEvent(activeEvent.id, { safetyPlan: e.target.value })} placeholder="예: 알레르기 어린이 간식 분리, 귀가 시 보호자 직접 인계, 구급함 비치" className={`w-full p-3 rounded-xl text-[12.5px] font-medium border outline-none resize-none ${ui.input}`} />
                        </div>
                      </div>
                    )}

                    {/* 6-3. 항목별 예산 원장 */}
                    {eventDetailTab === 'budget' && (
                      <div className="space-y-3 hp4-tabular">
                        <div className="grid grid-cols-3 gap-2">
                          <div className={`p-3 rounded-xl border ${ui.inset}`}>
                            <div className={`text-[11px] font-bold ${ui.textSub}`}>총 예산</div>
                            <div className="text-[16px] font-mono font-black mt-0.5">{formatKRW(activeEvent.budget)}</div>
                          </div>
                          <div className={`p-3 rounded-xl border ${ui.inset}`}>
                            <div className={`text-[11px] font-bold ${ui.textSub}`}>실 집행액</div>
                            <div className="text-[16px] font-mono font-black mt-0.5">{formatKRW(activeEvent.spent)}</div>
                          </div>
                          <div className={`p-3 rounded-xl border ${ui.inset}`}>
                            <div className={`text-[11px] font-bold ${ui.textSub}`}>잔액</div>
                            <div className={`text-[16px] font-mono font-black mt-0.5 ${activeEvent.budget - activeEvent.spent < 0 ? 'text-rose-500' : ''}`}>
                              {formatKRW(activeEvent.budget - activeEvent.spent)}
                            </div>
                          </div>
                        </div>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!newBudgetRow.item.trim()) return;
                            const next = [
                              ...(activeEvent.budgetItems || []),
                              { id: `bg_${Date.now()}`, item: newBudgetRow.item.trim(), planned: Number(newBudgetRow.planned) || 0, actual: Number(newBudgetRow.actual) || 0 }
                            ];
                            updateEvent(activeEvent.id, { budgetItems: next });
                            setNewBudgetRow({ item: '', planned: '', actual: '' });
                          }}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-2"
                        >
                          <input type="text" value={newBudgetRow.item} onChange={(e) => setNewBudgetRow((p) => ({ ...p, item: e.target.value }))} placeholder="지출 항목 (예: 성탄 선물)" className={`sm:col-span-5 h-10 px-2.5 rounded-xl text-[12.5px] font-semibold border outline-none ${ui.input}`} />
                          <div className="grid grid-cols-12 gap-2 sm:contents">
                            <input type="number" step="1000" value={newBudgetRow.planned} onChange={(e) => setNewBudgetRow((p) => ({ ...p, planned: e.target.value }))} placeholder="계획(원)" className={`col-span-5 sm:col-span-3 h-10 px-2 rounded-xl text-[12px] font-mono font-bold border outline-none ${ui.input}`} />
                            <input type="number" step="1000" value={newBudgetRow.actual} onChange={(e) => setNewBudgetRow((p) => ({ ...p, actual: e.target.value }))} placeholder="집행(원)" className={`col-span-4 sm:col-span-2 h-10 px-2 rounded-xl text-[12px] font-mono font-bold border outline-none ${ui.input}`} />
                            <button type="submit" className={`col-span-3 sm:col-span-2 h-10 rounded-xl text-[12px] font-extrabold cursor-pointer ${ui.primaryBtn}`}>추가</button>
                          </div>
                        </form>

                        {(activeEvent.budgetItems || []).length > 0 && (
                          <div className="space-y-1.5">
                            {activeEvent.budgetItems.map((bg) => (
                              <div key={bg.id} className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-[12.5px] ${ui.inset}`}>
                                <span className="font-bold truncate">{bg.item}</span>
                                <div className="flex items-center gap-3 font-mono text-[12px] shrink-0">
                                  <span className={ui.textSub}>계획 {formatKRW(bg.planned)}</span>
                                  <span className="font-black">집행 {formatKRW(bg.actual)}</span>
                                  <button type="button" onClick={() => updateEvent(activeEvent.id, { budgetItems: activeEvent.budgetItems.filter((x) => x.id !== bg.id) })} className="text-slate-400 hover:text-rose-500 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                ) : (
                  <section className={`lg:col-span-8 p-8 rounded-2xl border text-center space-y-2 order-1 lg:order-2 ${ui.card}`}>
                    <Calendar className={`w-8 h-8 mx-auto ${ui.textMuted}`} />
                    <h3 className="text-[15px] font-black">행사를 등록하거나 공지 텍스트를 자동 파싱하세요</h3>
                    <p className={`text-[12.5px] font-semibold ${ui.textSub}`}>카톡 공지나 행사 계획서를 붙여넣으면 일정·예산·준비 태스크까지 자동 구조화됩니다.</p>
                  </section>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* 4. 모바일 전용 하단 썸존 바 (5슬롯 여유 배치 + 전체메뉴 드로어 · PC 무영향) */}
      <nav className={`md:hidden hp4-safe-bottom fixed bottom-0 inset-x-0 z-40 border-t ${ui.header} backdrop-blur-lg px-2 pt-1.5`}>
        <div className="grid grid-cols-5 gap-1">
          {[
            { id: 'overview', label: '관제', icon: LayoutGrid },
            { id: 'curriculum', label: '공과', icon: BookOpen },
            { id: 'comms', label: '알림·QR', icon: MessageSquare, badge: warnQrCount },
            { id: 'people', label: '교사·달란트', icon: Users, badge: telemetry.careStudents.length },
            { id: '__more__', label: '전체메뉴', icon: Menu, badge: globalEventRisks.length }
          ].map((item) => {
            const Icon = item.icon;
            const isMoreActive = item.id === '__more__' && (mobileMoreOpen || ['art', 'activity', 'events'].includes(activeTab));
            const act = activeTab === item.id || isMoreActive;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === '__more__') setMobileMoreOpen(true);
                  else setActiveTab(item.id);
                }}
                className={`relative py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  act
                    ? isDark ? 'bg-white/10 text-white font-black' : 'bg-[#F3EEE7] text-[#1F1C1A] font-black'
                    : `${ui.textMuted} font-semibold`
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                <span className="text-[10px] leading-tight whitespace-nowrap">{item.label}</span>
                {item.badge > 0 && (
                  <span className="absolute top-1 right-2.5 min-w-[14px] h-[14px] px-1 rounded-full bg-rose-500 text-white text-[8.5px] font-mono font-black flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 모바일 전용 전체메뉴 & 빠른 실행 바텀시트 */}
      {mobileMoreOpen && (
        <div onClick={() => setMobileMoreOpen(false)} className="md:hidden fixed inset-0 z-[400] bg-black/55 backdrop-blur-[2px] flex items-end">
          <div onClick={(e) => e.stopPropagation()} className={`w-full rounded-t-3xl border-t p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 max-h-[82dvh] overflow-y-auto shadow-2xl ${ui.card}`}>
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto -mt-1" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-black">해성유치부 포탈 전체 메뉴</h3>
                <p className={`text-[11px] ${ui.textSub}`}>
                  {telemetry.connectedAtt ? `재적 ${telemetry.regularCount}명 · 교사 ${telemetry.teacherCount}명 · ${telemetry.totalTalentPool.toLocaleString()}T` : '출석부 연동 대기 중'}
                </p>
              </div>
              <button type="button" onClick={() => setMobileMoreOpen(false)} className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer ${ui.ghostBtn}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {PORTAL_TABS.map((t) => {
                const Icon = t.icon;
                const act = activeTab === t.id;
                const bdg = t.id === 'people' ? telemetry.careStudents.length : t.id === 'events' ? globalEventRisks.length : t.id === 'comms' ? warnQrCount : 0;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => { setActiveTab(t.id); setMobileMoreOpen(false); }}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                      act ? ui.primaryBtn + ' border-transparent' : ui.inset
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-[12.5px] font-black truncate">{t.label}</span>
                    </span>
                    {bdg > 0 && <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9.5px] font-mono font-black shrink-0">{bdg}</span>}
                  </button>
                );
              })}
            </div>

            <div className={`pt-3 border-t space-y-2 ${ui.border}`}>
              <div className={`text-[11px] font-bold ${ui.textSub}`}>빠른 이동 · 도구</div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => { setMobileMoreOpen(false); goScreen('kindergartenAttendance'); }} className={`h-10 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.forestBtn}`}>
                  <ClipboardList className="w-4 h-4" /> 유치부 출석부
                </button>
                <button type="button" onClick={() => { setMobileMoreOpen(false); goScreen('juboStudio'); }} className={`h-10 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}>
                  <BookOpen className="w-4 h-4" /> 주보 스튜디오
                </button>
                <button type="button" onClick={() => { setMobileMoreOpen(false); goScreen('haesungAdminHub'); }} className={`h-10 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}>
                  <FileText className="w-4 h-4" /> 운영 허브
                </button>
                <button type="button" onClick={() => { setMobileMoreOpen(false); setShowSearchModal(true); }} className={`h-10 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}>
                  <Search className="w-4 h-4" /> 통합 검색
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. 확대 QR 스캔 테스트 모달 */}
      {scanModalQr && (
        <div onClick={() => setScanModalQr(null)} className="fixed inset-0 z-[390] bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[360px] rounded-2xl border shadow-2xl p-5 text-center space-y-3.5 ${ui.card}`}>
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-black truncate">{scanModalQr.label}</span>
              <button type="button" onClick={() => setScanModalQr(null)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200 inline-flex justify-center">
              <RealScannableQr value={scanModalQr.url} size={248} fgColor="#111827" />
            </div>
            <div className={`text-[11px] font-mono break-all ${ui.textSub}`}>{scanModalQr.url}</div>
            <div className={`text-[11.5px] font-bold ${scanModalQr.health?.status === 'ok' ? 'text-emerald-600' : 'text-amber-600'}`}>
              {scanModalQr.health?.status === 'ok' ? '스마트폰 카메라를 위 QR에 대어 즉시 테스트해 보세요.' : `주의: ${scanModalQr.health?.message}`}
            </div>
          </div>
        </div>
      )}

      {/* 6. 행사 공지·계획서 스마트 자동 파싱 모달 */}
      {showEventParserModal && (
        <div onClick={() => setShowEventParserModal(false)} className="fixed inset-0 z-[385] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[540px] rounded-2xl border shadow-2xl overflow-hidden ${ui.card}`}>
            <div className={`px-4 py-3 border-b ${ui.border} flex items-center justify-between`}>
              <span className="text-[14px] font-black">행사 공지 · 계획서 자동 파싱 (Notion / Jira 변환)</span>
              <button type="button" onClick={() => setShowEventParserModal(false)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3">
              <p className={`text-[12px] ${ui.textSub}`}>카카오톡 행사 공지나 한글 계획서 내용을 그대로 붙여넣으면 행사명·일시·장소·예산·담당교사·세부 Jira 태스크까지 자동으로 구조화합니다.</p>
              <textarea
                rows={8}
                value={rawEventParseText}
                onChange={(e) => setRawEventParseText(e.target.value)}
                placeholder={`예시:\n2026 성탄 감사 발표회\n일시: 2026년 12월 20일 오후 2시\n장소: 해성교회 본당 3층\n예산: 350,000원 / 총괄: 홍정미\n- 음원 MR 최종 점검 (신지은)\n- 성탄 간식 30세트 발주 (이미란)\n- 부모님 초청 안내문 발송 (김수연)`}
                className={`w-full p-3 rounded-xl text-[12.5px] leading-relaxed border outline-none ${ui.input}`}
              />
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={isParsingEvent} onClick={() => handleParseEventText(false)} className={`h-10 rounded-xl text-[12px] font-bold cursor-pointer disabled:opacity-50 ${ui.primaryBtn}`}>
                  즉시 로컬 파싱 등록
                </button>
                <button type="button" disabled={isParsingEvent} onClick={() => handleParseEventText(true)} className={`h-10 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.forestBtn}`}>
                  {isParsingEvent ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />} AI 정밀 파싱 등록
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. 전역 검색 모달 (Ctrl+K) */}
      {showSearchModal && (
        <div onClick={() => setShowSearchModal(false)} className="fixed inset-0 z-[380] bg-black/55 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[500px] rounded-2xl border shadow-2xl overflow-hidden ${ui.card}`}>
            <div className={`px-4 py-3 border-b ${ui.border} flex items-center gap-2.5`}>
              <Search className={`w-4 h-4 shrink-0 ${ui.textMuted}`} />
              <input type="text" autoFocus value={globalSearch} onChange={(e) => setGlobalSearch(e.target.value)} placeholder="어린이, 교사, 직분, 공과, 행사 빠른 검색..." className="flex-1 bg-transparent text-[13.5px] font-semibold outline-none" />
              <button type="button" onClick={() => setShowSearchModal(false)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2.5 space-y-1">
              {globalSearch.trim() ? (
                searchResults.length > 0 ? (
                  searchResults.map((r, i) => (
                    <button key={i} type="button" onClick={() => { r.action(); setShowSearchModal(false); setGlobalSearch(''); }} className={`w-full px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${ui.inset}`}>
                      <div className="min-w-0"><div className="text-[12.5px] font-black truncate">{r.title}</div><div className={`text-[11px] truncate ${ui.textSub}`}>{r.sub}</div></div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${ui.softBtn}`}>{r.type}</span>
                    </button>
                  ))
                ) : (
                  <div className={`py-8 text-center text-[12px] ${ui.textSub}`}>검색 결과가 없습니다.</div>
                )
              ) : (
                <div className={`py-6 text-center text-[12px] ${ui.textSub}`}>이름, 반, 직분, 공과, 행사를 입력해 바로 이동하세요.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 8. API 키 · 데이터 백업 모달 */}
      {showSettingsModal && (
        <div onClick={() => setShowSettingsModal(false)} className="fixed inset-0 z-[380] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[440px] rounded-2xl border shadow-2xl overflow-hidden ${ui.card}`}>
            <div className={`px-4 py-3 border-b ${ui.border} flex items-center justify-between`}>
              <span className="text-[14px] font-black">포탈 환경 설정 · 백업</span>
              <button type="button" onClick={() => setShowSettingsModal(false)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-4">
              <div className="space-y-2">
                <div className="text-[12.5px] font-black flex items-center gap-1.5"><KeyRound className="w-4 h-4" /> Gemini API 키 (주보·작화·STT·파싱 공용)</div>
                <div className="flex gap-2">
                  <input type="password" value={apiKeyDraft} onChange={(e) => setApiKeyDraft(e.target.value)} placeholder="AIza... 키 입력" className={`flex-1 h-9 px-3 rounded-xl text-[12px] font-mono border outline-none ${ui.input}`} />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = apiKeyDraft.trim();
                      setGeminiApiKey(clean);
                      if (clean) localStorage.setItem(GEMINI_KEY_STORAGE, clean);
                      else localStorage.removeItem(GEMINI_KEY_STORAGE);
                      showToast(clean ? 'Gemini API 키 저장 완료' : 'API 키 해제됨');
                    }}
                    className={`h-9 px-3.5 rounded-xl text-[12px] font-bold shrink-0 cursor-pointer ${ui.forestBtn}`}
                  >
                    저장
                  </button>
                </div>
              </div>
              <div className={`pt-3 border-t ${ui.border} space-y-2`}>
                <div className="text-[12.5px] font-black flex items-center gap-1.5"><Database className="w-4 h-4" /> 포탈 데이터 백업 · 복원 (JSON)</div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={handleExportPortalBackup} className={`h-9 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.primaryBtn}`}><Download className="w-3.5 h-3.5" /> JSON 백업</button>
                  <input ref={backupFileRef} type="file" accept=".json,application/json" onChange={handleImportPortalBackup} className="hidden" />
                  <button type="button" onClick={() => backupFileRef.current?.click()} className={`h-9 rounded-xl text-[12px] font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}><Upload className="w-3.5 h-3.5" /> 백업 복원</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 9. 신규 공과 등록 모달 (유튜브 URL 자동 파싱 포함) */}
      {showAddLessonModal && (
        <div onClick={() => setShowAddLessonModal(false)} className="fixed inset-0 z-[370] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleCreateLesson} className={`w-full sm:max-w-[480px] max-h-[90dvh] rounded-t-2xl sm:rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${ui.card}`}>
            <div className={`px-4 py-3 border-b ${ui.border} flex items-center justify-between`}>
              <span className="text-[14px] font-black">하나바이블 공과 등록 (유튜브 자동 파싱)</span>
              <button type="button" onClick={() => setShowAddLessonModal(false)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-2.5 overflow-y-auto">
              <div className="flex gap-1.5">
                <input type="url" value={newLessonForm.videoUrl} onChange={(e) => setNewLessonForm((p) => ({ ...p, videoUrl: e.target.value }))} placeholder="유튜브 URL 먼저 붙여넣기 → 자동 채움" className={`flex-1 h-9 px-3 rounded-xl text-[12px] font-mono border outline-none ${ui.input}`} />
                <button type="button" disabled={isParsingYt} onClick={handleParseNewLessonModalUrl} className={`h-9 px-3 rounded-xl text-[11.5px] font-bold shrink-0 inline-flex items-center gap-1 cursor-pointer ${ui.forestBtn}`}>
                  {isParsingYt ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />} 파싱
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input type="text" value={newLessonForm.course} onChange={(e) => setNewLessonForm((p) => ({ ...p, course: e.target.value }))} placeholder="6과정 2학기" className={`h-9 px-2.5 rounded-xl text-[12px] border outline-none ${ui.input}`} />
                <input type="text" value={newLessonForm.unit} onChange={(e) => setNewLessonForm((p) => ({ ...p, unit: e.target.value }))} placeholder="12단원" className={`h-9 px-2.5 rounded-xl text-[12px] border outline-none ${ui.input}`} />
                <input type="text" value={newLessonForm.lesson} onChange={(e) => setNewLessonForm((p) => ({ ...p, lesson: e.target.value }))} placeholder="44과" className={`h-9 px-2.5 rounded-xl text-[12px] border outline-none ${ui.input}`} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={newLessonForm.date} onChange={(e) => setNewLessonForm((p) => ({ ...p, date: e.target.value }))} className={`h-9 px-2.5 rounded-xl text-[11.5px] font-mono border outline-none ${ui.input}`} />
                <input type="text" value={newLessonForm.verse} onChange={(e) => setNewLessonForm((p) => ({ ...p, verse: e.target.value }))} placeholder="성경 본문" className={`h-9 px-2.5 rounded-xl text-[12px] border outline-none ${ui.input}`} />
              </div>
              <input type="text" value={newLessonForm.title} onChange={(e) => setNewLessonForm((p) => ({ ...p, title: e.target.value }))} placeholder="공과 / 설교 제목 *" className={`w-full h-9 px-3 rounded-xl text-[12.5px] font-bold border outline-none ${ui.input}`} />
              <input type="text" value={newLessonForm.bigIdea} onChange={(e) => setNewLessonForm((p) => ({ ...p, bigIdea: e.target.value }))} placeholder="핵심 메시지 (Big Idea)" className={`w-full h-9 px-3 rounded-xl text-[12px] border outline-none ${ui.input}`} />
              <input type="text" value={newLessonForm.materials} onChange={(e) => setNewLessonForm((p) => ({ ...p, materials: e.target.value }))} placeholder="준비물 (놀이북, 도움자료 등)" className={`w-full h-9 px-3 rounded-xl text-[12px] border outline-none ${ui.input}`} />
              <button type="submit" className={`w-full h-10 rounded-xl text-[12.5px] font-black cursor-pointer ${ui.primaryBtn}`}>공과 저장</button>
            </div>
          </form>
        </div>
      )}

      {/* 10. 학습자료 미리보기 모달 */}
      {previewAttachment && (
        <div onClick={() => setPreviewAttachment(null)} className="fixed inset-0 z-[380] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[820px] h-[85dvh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${ui.card}`}>
            <div className={`px-4 py-2.5 border-b ${ui.border} flex items-center justify-between gap-2`}>
              <span className="text-[13px] font-black truncate">{previewAttachment.name}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <a href={previewAttachment.dataUrl} download={previewAttachment.name} className={`h-7 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 ${ui.primaryBtn}`}><Download className="w-3 h-3" /> 다운로드</a>
                <button type="button" onClick={() => setPreviewAttachment(null)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex-1 bg-black/5 overflow-auto flex items-center justify-center p-2">
              {previewAttachment.mime.startsWith('image/') ? (
                <img src={previewAttachment.dataUrl} alt={previewAttachment.name} className="max-w-full max-h-full object-contain rounded-lg" />
              ) : (
                <iframe title={previewAttachment.name} src={previewAttachment.dataUrl} className="w-full h-full border-0 rounded-lg bg-white" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* 11. A4 QR 시트 인쇄 포털 */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="haesung-qr-print-root" className="hidden">
            <div style={{ width: '190mm', margin: '0 auto' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 900, marginBottom: '12px', color: '#111827' }}>해성교회 유치부 QR 코드 시트</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10mm' }}>
                {allQrs.map((q) => (
                  <div key={q.id} style={{ border: '1px solid #D1D5DB', borderRadius: '12px', padding: '14px', textAlign: 'center', background: '#FFFFFF' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
                      <RealScannableQr value={q.url} size={132} fgColor="#111827" />
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 900, color: '#111827' }}>{q.label}</div>
                    <div style={{ fontSize: '9px', color: '#6B7280', marginTop: '3px', wordBreak: 'break-all' }}>{q.url}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}