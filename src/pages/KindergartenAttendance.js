// src/pages/KindergartenAttendance.js
// 해성교회 유치부 통합 출결 · 달란트 · 헌금 · 분석 · 보고 플랫폼 (High-Density Responsive Commercial Edition)
// - Mobile · Tablet · PC 모든 화면에서 스크롤 압박 ZERO를 위한 고밀도 밸런스 호흡 설계
// - 1-Tap 주간 출결 + 인라인 결석사유 + 월간 매트릭스 + 달란트 원장 + 1스크린 완결형 SVG 분석 대시보드 + 유치부 일지
// - 2026 해성유치부 실제 엑셀 데이터(26명 학생 · 14명 교사 · 52주 출결 · 43주 헌금 · 결석사유 · VBS) 100% 탑재
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Menu,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Users,
  UserPlus,
  UserCheck,
  BarChart3,
  FileText,
  Award,
  Coins,
  Plus,
  Edit3,
  Trash2,
  Printer,
  Copy,
  Download,
  Upload,
  Search,
  TrendingUp,
  RotateCcw,
  Sliders,
  CheckCircle2,
  Undo2,
  HeartHandshake,
  Database,
  Smartphone,
  RefreshCw
} from 'lucide-react';
import {
  ATTENDANCE_SYNC_EVENT,
  SHARED_BIRTHDAYS_KEY,
  syncBirthdaysToJuboStudio,
  mergeExternalBirthdays,
  KindergartenRegisterView,
  MobileFieldHub,
  parseBirthdayMonthDay
} from '../components/KindergartenExtensions';
import { supabase } from '../lib/supabase';

const STORAGE_KEY = 'haesung_kindergarten_attendance_v2';
const LEGACY_STORAGE_KEY = 'haesung_kindergarten_attendance_v1';
const FONT_SCALE_KEY = 'haesung_att_large_font';

// =====================================================================
// 1. 2026 해성유치부 실제 엑셀 데이터 (단일 진실 원천 시드)
// =====================================================================
const RAW_SEED_2026 = {"dates2026":["2026-01-04","2026-01-11","2026-01-18","2026-01-25","2026-02-01","2026-02-08","2026-02-15","2026-02-22","2026-03-01","2026-03-08","2026-03-15","2026-03-22","2026-03-29","2026-04-05","2026-04-12","2026-04-19","2026-04-26","2026-05-03","2026-05-10","2026-05-17","2026-05-24","2026-05-31","2026-06-07","2026-06-14","2026-06-21","2026-06-28","2026-07-05","2026-07-12","2026-07-19","2026-07-26","2026-08-02","2026-08-09","2026-08-16","2026-08-23","2026-08-30","2026-09-06","2026-09-13","2026-09-20","2026-09-27","2026-10-04","2026-10-11","2026-10-18","2026-10-25","2026-11-01","2026-11-08","2026-11-15","2026-11-22","2026-11-29","2026-12-06","2026-12-13","2026-12-20","2026-12-27"],"students":[{"id":"s_01","name":"곽소은","className":"믿음반","teacher":"김혜영 (양세은)","isGuest":false,"active":true,"memo":"","att52":"1101111111101011101010101011001101111111101011001---"},{"id":"s_02","name":"권희율","className":"믿음반","teacher":"김혜영 (양세은)","isGuest":false,"active":true,"memo":"","att52":"1010110011111111110001101111000111111100111000011---"},{"id":"s_03","name":"김로운","className":"믿음반","teacher":"김혜영 (양세은)","isGuest":false,"active":true,"memo":"","att52":"1111001100110101011101001001100100001000101100000---"},{"id":"s_04","name":"박리나","className":"믿음반","teacher":"김혜영 (양세은)","isGuest":false,"active":true,"memo":"","att52":"1111110010111111101001111011101001110010111100111---"},{"id":"s_05","name":"장하리","className":"믿음반","teacher":"김혜영 (양세은)","isGuest":false,"active":true,"memo":"","att52":"--------10000001110000001101010001010010001000100---"},{"id":"s_06","name":"이시안","className":"소망반","teacher":"박지영","isGuest":false,"active":true,"memo":"","att52":"1111111111101111111011111011010111011111111101111---"},{"id":"s_07","name":"김소이","className":"소망반","teacher":"박지영","isGuest":false,"active":true,"memo":"","att52":"-----------------------------------11101111001110---"},{"id":"s_08","name":"황예진","className":"사랑반","teacher":"이승희","isGuest":false,"active":true,"memo":"","att52":"000000000001001011111101010101100101100010-011000---"},{"id":"s_09","name":"김아진","className":"사랑반","teacher":"이승희","isGuest":false,"active":true,"memo":"","att52":"111111101111111111111101111111111011111111-101111---"},{"id":"s_10","name":"최지원","className":"사랑반","teacher":"이승희","isGuest":false,"active":true,"memo":"","att52":"1111110101111110111101111111011101011110111111111---"},{"id":"s_11","name":"정도율","className":"사랑반","teacher":"이승희","isGuest":false,"active":true,"memo":"","att52":"010000001010001010101001010001010100101010100101----"},{"id":"s_12","name":"김도현","className":"사랑반","teacher":"이승희","isGuest":false,"active":true,"memo":"","att52":"1110110100010000111001111011111110111100111111111---"},{"id":"s_13","name":"송지호","className":"기쁨반","teacher":"홍정미","isGuest":false,"active":true,"memo":"","att52":"0000000000100000010000010100000100010001000001000---"},{"id":"s_14","name":"양하람","className":"기쁨반","teacher":"홍정미","isGuest":false,"active":true,"memo":"","att52":"1111111111111111111111111111111111011111111111111---"},{"id":"s_15","name":"최시후","className":"기쁨반","teacher":"홍정미","isGuest":false,"active":true,"memo":"","att52":"1111110111111111111111111111111111101101111111111---"},{"id":"s_16","name":"강선우","className":"기쁨반","teacher":"홍정미","isGuest":false,"active":true,"memo":"","att52":"1101110111111111011101111110111101111111111011111---"},{"id":"s_17","name":"김은수","className":"화평반","teacher":"양윤서 (이예은)","isGuest":false,"active":true,"memo":"","att52":"1111100111111111111101111111111111111111111111111---"},{"id":"s_18","name":"김은우","className":"화평반","teacher":"양윤서 (이예은)","isGuest":false,"active":true,"memo":"","att52":"1111110111111111111101111111111111111111111111111---"},{"id":"s_19","name":"곽유준","className":"화평반","teacher":"양윤서 (이예은)","isGuest":false,"active":true,"memo":"","att52":"1101111111101011101010101011001101011111101011001---"},{"id":"s_20","name":"구현모","className":"화평반","teacher":"양윤서 (이예은)","isGuest":false,"active":true,"memo":"","att52":"100111111101111111111011111111110111110011-111111---"},{"id":"s_21","name":"권유진","className":"온유반","teacher":"박선미","isGuest":false,"active":true,"memo":"","att52":"----------------110000101111000111011100111000011---"},{"id":"s_22","name":"김로아","className":"온유반","teacher":"박선미","isGuest":false,"active":true,"memo":"","att52":"-----------1----011101001001100100001000101100000---"},{"id":"s_23","name":"곽연우","className":"새친구","teacher":"","isGuest":true,"active":true,"memo":"","att52":"--------------------------10--------00--0-----------"},{"id":"s_24","name":"신미아","className":"새친구","teacher":"","isGuest":true,"active":true,"memo":"","att52":"----------------------------------------1-----------"},{"id":"s_25","name":"김신","className":"새친구","teacher":"","isGuest":true,"active":true,"memo":"","att52":"------------------------------------------1---------"},{"id":"s_26","name":"김윤권","className":"새친구","teacher":"","isGuest":true,"active":true,"memo":"","att52":"------------------------------------------1---------"}],"teachers":[{"id":"t_01","name":"정하성","role":"전도사님","active":true,"att52":"111111111111111111111111111111111111111111-111111---"},{"id":"t_02","name":"조봉화","role":"부장","active":true,"att52":"111111111111111111111111111111111111111111-111111---"},{"id":"t_03","name":"홍정미","role":"부감(기쁨반)","active":true,"att52":"111111111111111111111111111111111011111111-111111---"},{"id":"t_04","name":"서원영","role":"총무","active":true,"att52":"101111111111111111111111111111101111111111-111111---"},{"id":"t_05","name":"이미란","role":"회계","active":true,"att52":"110011111111011111111111111111111111111111-111111---"},{"id":"t_06","name":"김수연","role":"서기","active":true,"att52":"111111111101111111111111111111110111111011-111111---"},{"id":"t_07","name":"박선미","role":"찬양(온유반)","active":true,"att52":"111111111111111111111111111111111111111111-111000---"},{"id":"t_08","name":"김혜영","role":"믿음반","active":true,"att52":"111111111110111111111111111111111111111111-111111---"},{"id":"t_09","name":"양세은","role":"믿음반","active":true,"att52":"111111011111111111111111111111111110111111-111111---"},{"id":"t_10","name":"박지영","role":"소망반","active":true,"att52":"111111111111111111111111111111111111111111-111111---"},{"id":"t_11","name":"이승희","role":"사랑반","active":true,"att52":"111111111111111111111111111111111111111111-111111---"},{"id":"t_12","name":"양윤서","role":"화평반","active":true,"att52":"000110010111101111110111011111000101111110-111110---"},{"id":"t_13","name":"신지은","role":"미디어","active":true,"att52":"111111111111111111111111111111111111111111-111111---"},{"id":"t_14","name":"이예은","role":"화평반","active":true,"att52":"111110010101111-------------------11-0--------------"}],"weeklyRecords":{"2026-01-04":{"offering":22500},"2026-01-11":{"offering":32000},"2026-01-18":{"offering":24000},"2026-01-25":{"offering":25000},"2026-02-01":{"offering":35000},"2026-02-08":{"offering":43000},"2026-02-15":{"offering":11000},"2026-02-22":{"offering":28000},"2026-03-01":{"offering":26000},"2026-03-08":{"offering":27000},"2026-03-15":{"offering":36000},"2026-03-22":{"offering":19000},"2026-03-29":{"offering":35000,"specialOfferings":[{"id":"so_1","type":"십일조","donor":"최시후","amount":0,"note":"주보/출석부 기록"},{"id":"so_2","type":"감사헌금","donor":"최시후","amount":0,"note":"주보/출석부 기록"}]},"2026-04-05":{"offering":41000},"2026-04-12":{"offering":41000},"2026-04-19":{"offering":11000},"2026-04-26":{"offering":71000,"newFriends":["김봄","한솔","한결","정시율"]},"2026-05-03":{"offering":29000},"2026-05-10":{"offering":30000},"2026-05-17":{"offering":20000},"2026-05-24":{"offering":20000},"2026-05-31":{"offering":44000},"2026-06-07":{"offering":30000},"2026-06-14":{"offering":38000},"2026-06-21":{"offering":31000},"2026-06-28":{"offering":22000},"2026-07-05":{"offering":31000},"2026-07-12":{"offering":32000},"2026-07-19":{"offering":22000},"2026-07-26":{"offering":29000},"2026-08-02":{"offering":32000},"2026-08-09":{"offering":29500},"2026-08-23":{"offering":31000},"2026-08-30":{"offering":23000},"2026-09-06":{"offering":20000},"2026-09-13":{"offering":26000},"2026-09-20":{"offering":20000},"2026-09-27":{"offering":37000},"2026-10-04":{"offering":28000},"2026-11-01":{"offering":20000},"2026-11-08":{"offering":24000},"2026-11-15":{"offering":41000},"2026-11-22":{"offering":30000,"specialOfferings":[{"id":"so_3","type":"감사헌금","donor":"김소이","amount":20000,"note":"유치부 일지 기록"}],"newFriends":["새친구(일지기록)"]}},"absenceReasons":{"2026-02-01":{"s_03":{"category":"가족일정","detail":"아빠 출근"},"s_08":{"category":"질병/감기","detail":"열"}},"2026-02-08":{"s_17":{"category":"질병/감기","detail":"독감"}},"2026-03-22":{"s_06":{"category":"질병/감기","detail":"열감기"},"t_08":{"category":"질병/감기","detail":"감기"}}},"vbsDates":["2026-07-05","2026-07-11","2026-07-12"],"vbsAtt":{"s_01":{"2026-07-05":"P","2026-07-11":"A","2026-07-12":"P"},"s_02":{"2026-07-05":"P","2026-07-11":"A","2026-07-12":"P"},"s_03":{"2026-07-05":"A","2026-07-11":"A","2026-07-12":"P"},"s_04":{"2026-07-05":"P","2026-07-12":"P"},"s_05":{"2026-07-05":"A","2026-07-11":"P","2026-07-12":"P"},"s_06":{"2026-07-05":"P","2026-07-11":"P","2026-07-12":"P"},"s_08":{"2026-07-05":"A","2026-07-11":"P","2026-07-12":"P"},"s_09":{"2026-07-05":"P","2026-07-12":"P"},"s_10":{"2026-07-05":"P","2026-07-11":"P","2026-07-12":"P"},"s_11":{"2026-07-05":"A","2026-07-12":"A"},"s_13":{"2026-07-05":"A","2026-07-12":"A"},"s_14":{"2026-07-05":"P","2026-07-11":"P","2026-07-12":"P"},"s_15":{"2026-07-05":"P","2026-07-11":"P","2026-07-12":"P"},"s_16":{"2026-07-05":"P","2026-07-12":"A"},"s_17":{"2026-07-05":"P","2026-07-11":"P","2026-07-12":"P"},"s_18":{"2026-07-05":"P","2026-07-11":"P","2026-07-12":"P"},"s_19":{"2026-07-05":"P","2026-07-11":"A","2026-07-12":"P"},"s_20":{"2026-07-05":"P","2026-07-12":"P"},"s_21":{"2026-07-05":"P","2026-07-12":"P"},"s_22":{"2026-07-05":"A","2026-07-12":"P"},"s_12":{"2026-07-05":"P","2026-07-11":"P","2026-07-12":"P"},"s_23":{"2026-07-05":"P","2026-07-12":"A"},"t_01":{"2026-07-05":"P"},"t_02":{"2026-07-05":"P"},"t_03":{"2026-07-05":"P"},"t_04":{"2026-07-05":"P"},"t_05":{"2026-07-05":"A"},"t_06":{"2026-07-05":"P"},"t_07":{"2026-07-05":"P"},"t_08":{"2026-07-05":"P"},"t_09":{"2026-07-05":"P"},"t_10":{"2026-07-05":"P"},"t_11":{"2026-07-05":"P"},"t_12":{"2026-07-05":"P"},"t_13":{"2026-07-05":"P"}}};

const ABSENCE_CATEGORIES = ['질병/감기', '가족일정', '여행/외출', '개인사정', '컨디션/늦잠', '기타'];

const DEFAULT_TALENT_RULES = {
  present: 10,
  vbs: 15,
  recite: 5,
  offering: 5,
  newFriend: 20,
  birthday: 15
};

const DEFAULT_CLASSES = ['믿음반', '소망반', '사랑반', '기쁨반', '화평반', '온유반', '새친구'];

const TABS = [
  { id: 'weekly', label: '주간 출결', shortLabel: '출결 체크', icon: UserCheck },
  { id: 'register', label: '신규 등록 · 생일', shortLabel: '등록·생일', icon: UserPlus },
  { id: 'matrix', label: '월간 출석부', shortLabel: '월간표', icon: Calendar },
  { id: 'talent', label: '달란트 은행', shortLabel: '달란트', icon: Award },
  { id: 'analytics', label: '통계 · 분석', shortLabel: '분석', icon: BarChart3 },
  { id: 'report', label: '일지 · 보고서', shortLabel: '보고서', icon: FileText }
];

// =====================================================================
// 2. 날짜 · 포맷 · 초기 데이터 생성 유틸리티
// =====================================================================
function getSundaysOfYear(year) {
  const res = [];
  const d = new Date(year, 0, 1);
  while (d.getDay() !== 0) d.setDate(d.getDate() + 1);
  while (d.getFullYear() === year) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    res.push(`${y}-${m}-${day}`);
    d.setDate(d.getDate() + 7);
  }
  return res;
}

function formatLocalIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getThisWeekSundayIso(baseDate = new Date()) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const diffToSunday = (7 - d.getDay()) % 7;
  d.setDate(d.getDate() + diffToSunday);
  return formatLocalIso(d);
}

function formatKoreanDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso || '';
  return `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일 (주일)`;
}

function formatShortDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso || '';
  return `${Number(m[2])}/${Number(m[3])}`;
}

function formatKRW(num) {
  const n = Number(num) || 0;
  return `${n.toLocaleString('ko-KR')}원`;
}

function buildInitialState() {
  const studentAtt = {};
  const students = RAW_SEED_2026.students.map((s) => {
    const map = {};
    RAW_SEED_2026.dates2026.forEach((iso, idx) => {
      const ch = s.att52[idx];
      if (ch === '1') map[iso] = 'P';
      else if (ch === '0') map[iso] = 'A';
    });
    studentAtt[s.id] = map;
    return {
      id: s.id,
      name: s.name,
      className: s.className,
      teacher: s.teacher || '',
      isGuest: Boolean(s.isGuest),
      active: true,
      birthday: '',
      memo: ''
    };
  });

  const teacherAtt = {};
  const teachers = RAW_SEED_2026.teachers.map((t) => {
    const map = {};
    RAW_SEED_2026.dates2026.forEach((iso, idx) => {
      const ch = t.att52[idx];
      if (ch === '1') map[iso] = 'P';
      else if (ch === '0') map[iso] = 'A';
    });
    teacherAtt[t.id] = map;
    return {
      id: t.id,
      name: t.name,
      role: t.role,
      active: true,
      memo: ''
    };
  });

  return {
    version: 2,
    departmentName: '해성교회 유치부',
    classes: DEFAULT_CLASSES,
    students,
    teachers,
    studentAtt,
    teacherAtt,
    absenceReasons: RAW_SEED_2026.absenceReasons || {},
    weeklyRecords: RAW_SEED_2026.weeklyRecords || {},
    vbsDates: RAW_SEED_2026.vbsDates || ['2026-07-05', '2026-07-11', '2026-07-12'],
    vbsAtt: RAW_SEED_2026.vbsAtt || {},
    talentRules: DEFAULT_TALENT_RULES,
    talentLogs: []
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.teachers)) {
        const base = buildInitialState();
        return {
          ...base,
          ...parsed,
          version: 2,
          students: parsed.students.map((s) => ({ birthday: '', memo: '', active: true, ...s })),
          teachers: parsed.teachers.map((t) => ({ memo: '', active: true, ...t })),
          talentRules: { ...DEFAULT_TALENT_RULES, ...(parsed.talentRules || {}) },
          classes: Array.isArray(parsed.classes) && parsed.classes.length ? parsed.classes : DEFAULT_CLASSES
        };
      }
    }
  } catch (_) {}
  return buildInitialState();
}

// =====================================================================
// 3. 고밀도 반응형 SVG 차트 (높이 고정 비율로 스크롤 압박 완전 제거)
// =====================================================================
function MonthlyAttendanceChart({ monthlyStats, overallRate, isDark }) {
  const [activeIdx, setActiveIdx] = useState(null);
  const maxPop = Math.max(22, ...monthlyStats.map((m) => Math.max(m.avgStudentPresent, m.avgTeacherPresent, m.maxStudentPresent)));
  const W = 640;
  const H = 178;
  const padL = 28;
  const padR = 34;
  const padT = 14;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const stepX = plotW / 12;

  const yPop = (v) => padT + plotH - (v / maxPop) * plotH;
  const yRate = (r) => padT + plotH - (Math.min(100, Math.max(0, r)) / 100) * plotH;

  const ratePoints = monthlyStats
    .map((m, i) => (m.recordedWeeks > 0 ? `${padL + stepX * (i + 0.5)},${yRate(m.studentRate)}` : null))
    .filter(Boolean)
    .join(' ');

  const selected = activeIdx !== null ? monthlyStats[activeIdx] : null;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="inline-flex items-center gap-1 font-semibold">
            <span className={`w-2 h-2 rounded-[2px] ${isDark ? 'bg-emerald-400' : 'bg-[#2B5329]'}`} />
            학생 평균
          </span>
          <span className="inline-flex items-center gap-1 font-semibold">
            <span className={`w-2 h-2 rounded-[2px] ${isDark ? 'bg-slate-600' : 'bg-slate-300'}`} />
            교사 평균
          </span>
          <span className="inline-flex items-center gap-1 font-semibold">
            <span className="w-3 h-[2px] bg-amber-500 inline-block rounded-full" />
            출석률(%)
          </span>
        </div>

        <div className={`px-2 py-0.5 rounded font-mono text-[10.5px] font-bold tabular-nums ${
          selected && selected.recordedWeeks > 0
            ? isDark ? 'bg-emerald-500/15 text-emerald-300' : 'bg-[#EFF6EE] text-[#1F3D1E]'
            : isDark ? 'bg-white/5 text-slate-400' : 'bg-slate-100 text-slate-600'
        }`}>
          {selected && selected.recordedWeeks > 0
            ? `${selected.month}월 · 학생 ${selected.avgStudentPresent.toFixed(1)}명 (${selected.studentRate}%) · 교사 ${selected.avgTeacherPresent.toFixed(1)}명`
            : `연평균 ${overallRate}% · 월 클릭 시 상세`}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[380px] h-[168px] sm:h-[188px] block select-none">
          {[0, 50, 100].map((pct) => {
            const y = yRate(pct);
            return (
              <g key={pct}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={isDark ? 'rgba(255,255,255,0.07)' : '#E5E7EB'}
                  strokeDasharray={pct === 0 ? '' : '3 3'}
                />
                <text x={W - padR + 5} y={y + 3.5} fontSize="9.5" fill={isDark ? '#64748B' : '#94A3B8'} className="font-mono">
                  {pct}%
                </text>
              </g>
            );
          })}

          {overallRate > 0 && (
            <line
              x1={padL}
              y1={yRate(overallRate)}
              x2={W - padR}
              y2={yRate(overallRate)}
              stroke="#F59E0B"
              strokeWidth="1"
              strokeDasharray="4 3"
              opacity="0.45"
            />
          )}

          {[0, Math.round(maxPop / 2), maxPop].map((val) => (
            <text key={val} x={padL - 5} y={yPop(val) + 3.5} textAnchor="end" fontSize="9.5" fill={isDark ? '#64748B' : '#94A3B8'} className="font-mono">
              {val}
            </text>
          ))}

          {monthlyStats.map((m, i) => {
            const cx = padL + stepX * (i + 0.5);
            const barW = 13;
            const sH = m.recordedWeeks > 0 ? plotH - (yPop(m.avgStudentPresent) - padT) : 0;
            const tH = m.recordedWeeks > 0 ? plotH - (yPop(m.avgTeacherPresent) - padT) : 0;
            const isSel = activeIdx === i;
            return (
              <g
                key={m.month}
                onMouseEnter={() => setActiveIdx(i)}
                onMouseLeave={() => setActiveIdx(null)}
                onClick={() => setActiveIdx(isSel ? null : i)}
                className="cursor-pointer"
              >
                <rect
                  x={cx - stepX / 2 + 2}
                  y={padT}
                  width={stepX - 4}
                  height={plotH}
                  rx="5"
                  fill={isSel ? (isDark ? 'rgba(255,255,255,0.05)' : 'rgba(43,83,41,0.06)') : 'transparent'}
                />
                {sH > 0 && (
                  <rect
                    x={cx - barW - 1}
                    y={yPop(m.avgStudentPresent)}
                    width={barW}
                    height={Math.max(3, sH)}
                    rx="3"
                    fill={isDark ? '#34D399' : '#2B5329'}
                    opacity={isSel ? 1 : 0.9}
                  />
                )}
                {tH > 0 && (
                  <rect
                    x={cx + 1}
                    y={yPop(m.avgTeacherPresent)}
                    width={barW}
                    height={Math.max(3, tH)}
                    rx="3"
                    fill={isDark ? '#475569' : '#CBD5E1'}
                    opacity={isSel ? 1 : 0.92}
                  />
                )}
                <text
                  x={cx}
                  y={H - 7}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={isSel ? '800' : '600'}
                  fill={isSel ? (isDark ? '#34D399' : '#2B5329') : isDark ? '#94A3B8' : '#475569'}
                >
                  {m.month}월
                </text>
              </g>
            );
          })}

          {ratePoints && (
            <polyline points={ratePoints} fill="none" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          )}
          {monthlyStats.map((m, i) =>
            m.recordedWeeks > 0 ? (
              <circle
                key={`d_${m.month}`}
                cx={padL + stepX * (i + 0.5)}
                cy={yRate(m.studentRate)}
                r={activeIdx === i ? 4.5 : 3}
                fill={isDark ? '#121824' : '#FFFFFF'}
                stroke="#F59E0B"
                strokeWidth="2"
              />
            ) : null
          )}
        </svg>
      </div>
    </div>
  );
}

function MonthlyOfferingChart({ monthlyStats, isDark }) {
  const maxOff = Math.max(100000, ...monthlyStats.map((m) => m.totalOffering + m.totalSpecial));
  const W = 500;
  const H = 178;
  const padL = 38;
  const padR = 8;
  const padT = 20;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const stepX = plotW / 12;
  const yVal = (v) => padT + plotH - (v / maxOff) * plotH;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[340px] h-[168px] sm:h-[188px] block select-none">
        {[0, 0.5, 1].map((f, idx) => {
          const val = Math.round((maxOff * f) / 10000) * 10000;
          const y = yVal(val);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={isDark ? 'rgba(255,255,255,0.07)' : '#E5E7EB'} strokeDasharray={idx === 0 ? '' : '3 3'} />
              <text x={padL - 5} y={y + 3.5} textAnchor="end" fontSize="9.5" fill={isDark ? '#64748B' : '#94A3B8'} className="font-mono">
                {val > 0 ? `${(val / 10000).toFixed(0)}만` : '0'}
              </text>
            </g>
          );
        })}

        {monthlyStats.map((m, i) => {
          const cx = padL + stepX * (i + 0.5);
          const barW = 19;
          const total = m.totalOffering + m.totalSpecial;
          const h = total > 0 ? Math.max(4, plotH - (yVal(total) - padT)) : 0;
          return (
            <g key={m.month}>
              {h > 0 && (
                <>
                  <rect x={cx - barW / 2} y={yVal(total)} width={barW} height={h} rx="3.5" fill={isDark ? '#60A5FA' : '#2563EB'} opacity="0.88" />
                  <text x={cx} y={yVal(total) - 4} textAnchor="middle" fontSize="8.5" fontWeight="700" fill={isDark ? '#93C5FD' : '#1E40AF'} className="font-mono">
                    {(total / 10000).toFixed(1)}
                  </text>
                </>
              )}
              <text x={cx} y={H - 7} textAnchor="middle" fontSize="10" fontWeight="600" fill={isDark ? '#94A3B8' : '#475569'}>
                {m.month}월
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// =====================================================================
// 4. 개인 출결 · 달란트 · 수정 통합 상세 드로어
// =====================================================================
function PersonDetailDrawer({ person, isTeacher, onClose, state, setState, yearSundays, selectedYear, onTalentAdd, onToast, isDark, ui }) {
  const [editName, setEditName] = useState(person?.name || '');
  const [editClass, setEditClass] = useState(person?.className || '');
  const [editTeacher, setEditTeacher] = useState(person?.teacher || '');
  const [editRole, setEditRole] = useState(person?.role || '');
  const [editBirthday, setEditBirthday] = useState(person?.birthday || '');
  const [editMemo, setEditMemo] = useState(person?.memo || '');
  const [editGuest, setEditGuest] = useState(Boolean(person?.isGuest));
  const [quickTalentAmt, setQuickTalentAmt] = useState(10);
  const [quickTalentReason, setQuickTalentReason] = useState('말씀 암송');

  useEffect(() => {
    if (!person) return;
    setEditName(person.name || '');
    setEditClass(person.className || '');
    setEditTeacher(person.teacher || '');
    setEditRole(person.role || '');
    setEditBirthday(person.birthday || '');
    setEditMemo(person.memo || '');
    setEditGuest(Boolean(person.isGuest));
  }, [person]);

  if (!person) return null;

  const attMap = isTeacher ? state.teacherAtt?.[person.id] || {} : state.studentAtt?.[person.id] || {};
  const myReasons = [];
  Object.entries(state.absenceReasons || {}).forEach(([iso, dayObj]) => {
    if (iso.startsWith(`${selectedYear}-`) && dayObj?.[person.id]) {
      myReasons.push({ iso, ...dayObj[person.id] });
    }
  });
  myReasons.sort((a, b) => b.iso.localeCompare(a.iso));

  const myTalentLogs = !isTeacher ? (state.talentLogs || []).filter((l) => l.studentId === person.id) : [];

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const nm = editName.trim();
    if (!nm) return;
    if (isTeacher) {
      setState((prev) => ({
        ...prev,
        teachers: prev.teachers.map((t) => (t.id === person.id ? { ...t, name: nm, role: editRole.trim() || t.role, memo: editMemo.trim() } : t))
      }));
    } else {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === person.id
            ? { ...s, name: nm, className: editClass, teacher: editTeacher.trim(), birthday: editBirthday.trim(), memo: editMemo.trim(), isGuest: editGuest }
            : s
        )
      }));
    }
    onToast(`[${nm}] 정보가 수정되었습니다.`);
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[340] bg-slate-900/50 backdrop-blur-sm flex justify-end">
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-[440px] h-full sm:h-full border-l shadow-2xl flex flex-col overflow-hidden ${ui.card}`}
      >
        <div className={`px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b ${ui.border} flex items-center justify-between gap-2`}>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[15.5px] font-black truncate">{person.name}</h3>
              <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${ui.pillActive}`}>
                {isTeacher ? person.role : person.className}
              </span>
            </div>
            <p className={`text-[11.5px] font-mono tabular-nums mt-0.5 ${ui.textSub}`}>
              {selectedYear}년 출석 {person.present}회 · 결석 {person.absent}회 ({person.rate}%)
              {!isTeacher ? ` · ${person.totalTalent.toLocaleString()}T` : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className={`p-1.5 rounded-lg cursor-pointer ${ui.textSub} hover:bg-slate-100 dark:hover:bg-white/10`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 pb-[calc(2rem+env(safe-area-inset-bottom))] space-y-4">
          <form onSubmit={handleSaveProfile} className={`p-3 rounded-xl border ${ui.subCard} space-y-2`}>
            <div className="text-[12px] font-black flex items-center justify-between">
              <span>기본 정보 수정</span>
              <button type="submit" className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${ui.accentBtn}`}>
                변경 저장
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>이름</label>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className={`w-full px-2.5 py-1.5 rounded-lg text-[12.5px] font-bold border outline-none ${ui.input}`} />
              </div>
              {isTeacher ? (
                <div>
                  <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>직분 / 담당반</label>
                  <input type="text" value={editRole} onChange={(e) => setEditRole(e.target.value)} className={`w-full px-2.5 py-1.5 rounded-lg text-[12.5px] border outline-none ${ui.input}`} />
                </div>
              ) : (
                <div>
                  <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>소속 반</label>
                  <select value={editClass} onChange={(e) => setEditClass(e.target.value)} className={`w-full px-2 py-1.5 rounded-lg text-[12.5px] font-bold border outline-none ${ui.input}`}>
                    {state.classes.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}
            </div>

            {!isTeacher && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>담임 선생님</label>
                  <input type="text" value={editTeacher} onChange={(e) => setEditTeacher(e.target.value)} placeholder="담임선생님" className={`w-full px-2.5 py-1.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
                </div>
                <div>
                  <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>생일 (월/일)</label>
                  <input type="text" value={editBirthday} onChange={(e) => setEditBirthday(e.target.value)} placeholder="예: 05-14" className={`w-full px-2.5 py-1.5 rounded-lg text-[12px] font-mono border outline-none ${ui.input}`} />
                </div>
              </div>
            )}

            <div>
              <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>특이사항 · 기도제목 · 알레르기 메모</label>
              <input type="text" value={editMemo} onChange={(e) => setEditMemo(e.target.value)} placeholder="교사 참고 메모 입력" className={`w-full px-2.5 py-1.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
            </div>

            {!isTeacher && (
              <label className="inline-flex items-center gap-2 text-[11.5px] font-semibold cursor-pointer">
                <input type="checkbox" checked={editGuest} onChange={(e) => setEditGuest(e.target.checked)} className="rounded" />
                <span>새친구 / 방문 어린이로 분류</span>
              </label>
            )}
          </form>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px] font-black">
              <span>{selectedYear}년 52주 출석 흐름</span>
              <span className={`text-[10.5px] font-normal ${ui.textSub}`}>초록=출석 · 빨강=결석</span>
            </div>
            <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1">
              {yearSundays.map((iso) => {
                const st = attMap[iso];
                const rs = state.absenceReasons?.[iso]?.[person.id];
                return (
                  <div
                    key={iso}
                    title={`${iso} · ${st === 'P' ? '출석' : st === 'A' ? `결석${rs ? ` (${rs.category})` : ''}` : '미기록'}`}
                    className={`h-5 rounded-[4px] flex items-center justify-center text-[9px] font-mono font-bold ${
                      st === 'P'
                        ? isDark ? 'bg-emerald-500/35 text-emerald-200' : 'bg-[#2B5329] text-white'
                        : st === 'A'
                        ? isDark ? 'bg-rose-500/30 text-rose-200' : 'bg-rose-100 text-rose-700'
                        : isDark ? 'bg-white/5 text-slate-600' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {Number(iso.slice(5, 7))}
                  </div>
                );
              })}
            </div>
          </div>

          {!isTeacher && (
            <div className={`p-3 rounded-xl border ${ui.subCard} space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-black">달란트 즉시 조정</span>
                <span className="font-mono font-black text-[13px] text-[#2B5329] dark:text-emerald-400">잔액 {person.totalTalent.toLocaleString()}T</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { d: 5, l: '암송 +5T' },
                  { d: 10, l: '출석 +10T' },
                  { d: 20, l: '칭찬 +20T' },
                  { d: -10, l: '사용 -10T' }
                ].map((chip) => (
                  <button
                    key={chip.d}
                    type="button"
                    onClick={() => onTalentAdd(person.id, chip.d, chip.d > 0 ? chip.l.split(' ')[0] : '달란트 사용')}
                    className={`h-8 rounded-lg text-[10.5px] font-bold border cursor-pointer active:scale-95 ${
                      chip.d > 0 ? ui.pillActive : ui.ghostBtn
                    }`}
                  >
                    {chip.l}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-12 gap-1.5">
                <input type="number" value={quickTalentAmt} onChange={(e) => setQuickTalentAmt(Number(e.target.value))} className={`col-span-3 h-9 px-2 rounded-lg text-[12px] font-mono font-bold border outline-none ${ui.input}`} />
                <input type="text" value={quickTalentReason} onChange={(e) => setQuickTalentReason(e.target.value)} placeholder="사유" className={`col-span-6 h-9 px-2.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
                <button type="button" onClick={() => onTalentAdd(person.id, quickTalentAmt, quickTalentReason)} className={`col-span-3 h-9 rounded-lg text-[11.5px] font-bold cursor-pointer ${ui.accentBtn}`}>반영</button>
              </div>
              {myTalentLogs.length > 0 && (
                <div className="space-y-1 max-h-24 overflow-y-auto pt-1">
                  {myTalentLogs.slice(0, 8).map((l) => (
                    <div key={l.id} className="flex items-center justify-between text-[11px]">
                      <span className={ui.textSub}>{l.date} · {l.reason}</span>
                      <span className={`font-mono font-bold ${l.amount >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                        {l.amount >= 0 ? `+${l.amount}T` : `${l.amount}T`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[12px] font-black">결석 사유 이력 ({myReasons.length}건)</div>
            {myReasons.length > 0 ? (
              <div className="space-y-1">
                {myReasons.map((r) => (
                  <div key={r.iso} className={`px-2.5 py-1.5 rounded-lg border ${ui.subCard} flex items-center justify-between text-[11.5px]`}>
                    <span className="font-mono font-bold">{r.iso}</span>
                    <span className="font-semibold text-rose-600 dark:text-rose-400">{r.category}{r.detail ? ` — ${r.detail}` : ''}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className={`text-[12px] ${ui.textSub}`}>기록된 결석 사유가 없습니다.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// 5. 명단 · 반 · 백업 통합 관리 모달 (4탭 구조화)
// =====================================================================
function RosterManagerModal({ open, onClose, state, setState, isDark, ui, onToast, onExportCsv }) {
  const [tab, setTab] = useState('students');
  const [newStudent, setNewStudent] = useState({ name: '', className: state.classes[0] || '믿음반', teacher: '', isGuest: false });
  const [newTeacher, setNewTeacher] = useState({ name: '', role: '믿음반' });
  const [newClassName, setNewClassName] = useState('');
  const [renamingClass, setRenamingClass] = useState(null);
  const fileInputRef = useRef(null);

  if (!open) return null;

  const updateStudent = (id, patch) => {
    setState((prev) => ({ ...prev, students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  };

  const addStudent = (e) => {
    e.preventDefault();
    const nm = newStudent.name.trim();
    if (!nm) return;
    const id = `s_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      students: [...prev.students, { id, name: nm, className: newStudent.className || prev.classes[0] || '믿음반', teacher: newStudent.teacher.trim(), isGuest: Boolean(newStudent.isGuest), active: true, birthday: '', memo: '' }],
      studentAtt: { ...prev.studentAtt, [id]: {} }
    }));
    setNewStudent({ name: '', className: newStudent.className, teacher: '', isGuest: false });
    onToast(`[${nm}] 어린이가 명단에 추가되었습니다.`);
  };

  const deleteStudent = (s) => {
    if (!window.confirm(`[${s.name}] 어린이를 삭제할까요? 출석 기록도 함께 제거됩니다.`)) return;
    setState((prev) => {
      const nextAtt = { ...prev.studentAtt };
      delete nextAtt[s.id];
      return { ...prev, students: prev.students.filter((x) => x.id !== s.id), studentAtt: nextAtt };
    });
    onToast(`[${s.name}] 삭제 완료`);
  };

  const updateTeacher = (id, patch) => {
    setState((prev) => ({ ...prev, teachers: prev.teachers.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  };

  const addTeacher = (e) => {
    e.preventDefault();
    const nm = newTeacher.name.trim();
    if (!nm) return;
    const id = `t_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      teachers: [...prev.teachers, { id, name: nm, role: newTeacher.role.trim() || '교사', active: true, memo: '' }],
      teacherAtt: { ...prev.teacherAtt, [id]: {} }
    }));
    setNewTeacher({ name: '', role: '' });
    onToast(`[${nm}] 선생님이 추가되었습니다.`);
  };

  const deleteTeacher = (t) => {
    if (!window.confirm(`[${t.name}] 선생님을 삭제할까요?`)) return;
    setState((prev) => {
      const nextAtt = { ...prev.teacherAtt };
      delete nextAtt[t.id];
      return { ...prev, teachers: prev.teachers.filter((x) => x.id !== t.id), teacherAtt: nextAtt };
    });
    onToast(`[${t.name}] 삭제 완료`);
  };

  const addClass = (e) => {
    e.preventDefault();
    const c = newClassName.trim();
    if (!c || state.classes.includes(c)) return;
    setState((prev) => ({ ...prev, classes: [...prev.classes, c] }));
    setNewClassName('');
    onToast(`[${c}] 반이 추가되었습니다.`);
  };

  const commitRenameClass = (oldName, newNameRaw) => {
    const nn = newNameRaw.trim();
    setRenamingClass(null);
    if (!nn || nn === oldName || state.classes.includes(nn)) return;
    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c === oldName ? nn : c)),
      students: prev.students.map((s) => (s.className === oldName ? { ...s, className: nn } : s))
    }));
    onToast(`[${oldName}] -> [${nn}] 일괄 변경 완료`);
  };

  const removeClass = (cls) => {
    if (state.classes.length <= 1) return;
    if (!window.confirm(`[${cls}] 반을 삭제할까요? 소속 학생은 첫 번째 반으로 이동합니다.`)) return;
    const fallback = state.classes.find((x) => x !== cls) || '믿음반';
    setState((prev) => ({
      ...prev,
      classes: prev.classes.filter((x) => x !== cls),
      students: prev.students.map((s) => (s.className === cls ? { ...s, className: fallback } : s))
    }));
  };

  const handleBackupJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.departmentName}_출석부백업_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    onToast('전체 데이터 JSON 백업 완료');
  };

  const handleRestoreJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!Array.isArray(parsed.students) || !Array.isArray(parsed.teachers)) throw new Error('Invalid');
        setState((prev) => ({ ...prev, ...parsed, talentRules: { ...DEFAULT_TALENT_RULES, ...(parsed.talentRules || {}) } }));
        onToast('백업 파일에서 복원 완료');
      } catch (_) {
        onToast('올바른 출석부 백업(JSON) 파일이 아닙니다.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[340] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-3">
      <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[760px] max-h-[86vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${ui.card}`}>
        <div className={`px-4 py-2.5 border-b ${ui.border} flex items-center justify-between gap-2`}>
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-4 h-4 text-[#2B5329] dark:text-emerald-400 shrink-0" />
            <h3 className="text-[14px] font-black">명단 · 반 · 백업 통합 관리</h3>
          </div>
          <button type="button" onClick={onClose} className={`p-1 rounded-lg cursor-pointer ${ui.textSub} hover:bg-slate-100 dark:hover:bg-white/10`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`px-4 py-2 border-b ${ui.border} flex items-center gap-1.5 overflow-x-auto hide-scrollbar`}>
          {[
            { id: 'students', label: `학생 (${state.students.length})` },
            { id: 'teachers', label: `교사 (${state.teachers.length})` },
            { id: 'classes', label: `반·부서 (${state.classes.length})` },
            { id: 'backup', label: '백업 · 복원' }
          ].map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`px-3 py-1 rounded-lg text-[11.5px] font-bold border whitespace-nowrap cursor-pointer ${tab === t.id ? ui.pillActive : ui.ghostBtn}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {tab === 'students' && (
            <>
              <form onSubmit={addStudent} className={`p-2.5 rounded-xl border ${ui.subCard} grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center`}>
                <input type="text" value={newStudent.name} onChange={(e) => setNewStudent((p) => ({ ...p, name: e.target.value }))} placeholder="어린이 이름" className={`sm:col-span-3 px-2.5 py-1.5 rounded-lg text-[12px] font-bold border outline-none ${ui.input}`} />
                <select value={newStudent.className} onChange={(e) => setNewStudent((p) => ({ ...p, className: e.target.value }))} className={`sm:col-span-3 px-2 py-1.5 rounded-lg text-[12px] font-bold border outline-none ${ui.input}`}>
                  {state.classes.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="text" value={newStudent.teacher} onChange={(e) => setNewStudent((p) => ({ ...p, teacher: e.target.value }))} placeholder="담임선생님 (선택)" className={`sm:col-span-3 px-2.5 py-1.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
                <button type="submit" className={`sm:col-span-3 py-1.5 px-3 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1 cursor-pointer ${ui.accentBtn}`}>
                  <UserPlus className="w-3.5 h-3.5" /> 추가
                </button>
              </form>

              <div className="space-y-1 overflow-x-auto">
                {state.students.map((s, idx) => (
                  <div key={s.id} className={`min-w-[520px] sm:min-w-0 p-1.5 rounded-lg border ${ui.subCard} grid grid-cols-12 gap-1.5 items-center`}>
                    <span className={`col-span-1 text-center font-mono text-[11px] font-bold ${ui.textMuted}`}>{idx + 1}</span>
                    <input type="text" value={s.name} onChange={(e) => updateStudent(s.id, { name: e.target.value })} className={`col-span-3 px-2 py-1 rounded-md text-[12px] font-bold border outline-none ${ui.input}`} />
                    <select value={s.className} onChange={(e) => updateStudent(s.id, { className: e.target.value })} className={`col-span-3 px-1.5 py-1 rounded-md text-[11.5px] font-semibold border outline-none ${ui.input}`}>
                      {state.classes.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <input type="text" value={s.teacher || ''} onChange={(e) => updateStudent(s.id, { teacher: e.target.value })} placeholder="담임" className={`col-span-3 px-2 py-1 rounded-md text-[11.5px] border outline-none ${ui.input}`} />
                    <div className="col-span-2 flex items-center justify-end gap-1">
                      <button type="button" onClick={() => updateStudent(s.id, { isGuest: !s.isGuest })} className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${s.isGuest ? (isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-50 text-amber-700 border-amber-300') : ui.ghostBtn}`}>
                        {s.isGuest ? '새친구' : '재적'}
                      </button>
                      <button type="button" onClick={() => deleteStudent(s)} className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'teachers' && (
            <>
              <form onSubmit={addTeacher} className={`p-2.5 rounded-xl border ${ui.subCard} grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center`}>
                <input type="text" value={newTeacher.name} onChange={(e) => setNewTeacher((p) => ({ ...p, name: e.target.value }))} placeholder="선생님 이름" className={`sm:col-span-4 px-2.5 py-1.5 rounded-lg text-[12px] font-bold border outline-none ${ui.input}`} />
                <input type="text" value={newTeacher.role} onChange={(e) => setNewTeacher((p) => ({ ...p, role: e.target.value }))} placeholder="직분 / 담당반" className={`sm:col-span-5 px-2.5 py-1.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
                <button type="submit" className={`sm:col-span-3 py-1.5 px-3 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1 cursor-pointer ${ui.accentBtn}`}>
                  <UserPlus className="w-3.5 h-3.5" /> 추가
                </button>
              </form>
              <div className="space-y-1 overflow-x-auto">
                {state.teachers.map((t, idx) => (
                  <div key={t.id} className={`min-w-[440px] sm:min-w-0 p-1.5 rounded-lg border ${ui.subCard} grid grid-cols-12 gap-1.5 items-center`}>
                    <span className={`col-span-1 text-center font-mono text-[11px] font-bold ${ui.textMuted}`}>{idx + 1}</span>
                    <input type="text" value={t.name} onChange={(e) => updateTeacher(t.id, { name: e.target.value })} className={`col-span-4 px-2 py-1 rounded-md text-[12px] font-bold border outline-none ${ui.input}`} />
                    <input type="text" value={t.role} onChange={(e) => updateTeacher(t.id, { role: e.target.value })} className={`col-span-6 px-2 py-1 rounded-md text-[12px] border outline-none ${ui.input}`} />
                    <div className="col-span-1 flex justify-end">
                      <button type="button" onClick={() => deleteTeacher(t)} className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'classes' && (
            <div className="space-y-3">
              <div className={`p-3 rounded-xl border ${ui.subCard} flex flex-col sm:flex-row sm:items-center justify-between gap-2`}>
                <div className="text-[12px] font-bold">부서명 설정 (헤더 · 보고서 · 엑셀 파일명 연동)</div>
                <input type="text" value={state.departmentName} onChange={(e) => setState((prev) => ({ ...prev, departmentName: e.target.value }))} className={`sm:w-52 px-2.5 py-1.5 rounded-lg text-[12.5px] font-bold border outline-none ${ui.input}`} />
              </div>
              <form onSubmit={addClass} className={`p-2.5 rounded-xl border ${ui.subCard} flex gap-2`}>
                <input type="text" value={newClassName} onChange={(e) => setNewClassName(e.target.value)} placeholder="새 반 이름 입력" className={`flex-1 px-2.5 py-1.5 rounded-lg text-[12px] font-bold border outline-none ${ui.input}`} />
                <button type="submit" className={`px-3.5 py-1.5 rounded-lg text-[12px] font-bold cursor-pointer ${ui.accentBtn}`}>반 추가</button>
              </form>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {state.classes.map((cls) => {
                  const cnt = state.students.filter((s) => s.className === cls).length;
                  const isRenaming = renamingClass?.oldName === cls;
                  return (
                    <div key={cls} className={`p-2.5 rounded-xl border ${ui.subCard} flex items-center justify-between gap-1.5`}>
                      {isRenaming ? (
                        <input
                          type="text"
                          autoFocus
                          value={renamingClass.value}
                          onChange={(e) => setRenamingClass({ oldName: cls, value: e.target.value })}
                          onBlur={() => commitRenameClass(cls, renamingClass.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') commitRenameClass(cls, renamingClass.value); if (e.key === 'Escape') setRenamingClass(null); }}
                          className={`flex-1 min-w-0 px-2 py-0.5 rounded text-[12px] font-bold border outline-none ${ui.input}`}
                        />
                      ) : (
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold truncate">{cls}</div>
                          <div className={`text-[10.5px] font-mono ${ui.textSub}`}>{cnt}명</div>
                        </div>
                      )}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button type="button" onClick={() => setRenamingClass({ oldName: cls, value: cls })} className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                        {state.classes.length > 1 && <button type="button" onClick={() => removeClass(cls)} className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'backup' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-2`}>
                <div className="flex items-center gap-1.5 font-black text-[12.5px]"><Database className="w-4 h-4 text-[#2B5329] dark:text-emerald-400" />전체 백업 (JSON)</div>
                <p className={`text-[11.5px] ${ui.textSub}`}>모든 출석·헌금·달란트·명단 데이터를 파일 1개로 안전하게 저장합니다.</p>
                <button type="button" onClick={handleBackupJson} className={`w-full py-1.5 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${ui.accentBtn}`}><Download className="w-3.5 h-3.5" /> JSON 다운로드</button>
              </div>
              <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-2`}>
                <div className="flex items-center gap-1.5 font-black text-[12.5px]"><Upload className="w-4 h-4 text-blue-600 dark:text-blue-400" />백업 복원 (JSON)</div>
                <p className={`text-[11.5px] ${ui.textSub}`}>저장해 둔 JSON 백업 파일을 불러와 데이터를 즉시 복원합니다.</p>
                <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleRestoreJson} className="hidden" />
                <button type="button" onClick={() => fileInputRef.current?.click()} className={`w-full py-1.5 rounded-lg text-[12px] font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}><Upload className="w-3.5 h-3.5" /> 파일 불러오기</button>
              </div>
              <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-2`}>
                <div className="font-black text-[12.5px]">엑셀 파일 내보내기 (CSV)</div>
                <p className={`text-[11.5px] ${ui.textSub}`}>52주 학생·교사 출석부와 헌금을 엑셀 호환 CSV로 저장합니다.</p>
                <button type="button" onClick={onExportCsv} className={`w-full py-1.5 rounded-lg text-[12px] font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}><Download className="w-3.5 h-3.5" /> CSV 저장</button>
              </div>
              <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-2`}>
                <div className="font-black text-[12.5px] text-rose-600 dark:text-rose-400">2026 원본 데이터 초기화</div>
                <p className={`text-[11.5px] ${ui.textSub}`}>처음 불러온 2026년 해성교회 유치부 원본 출석부로 되돌립니다.</p>
                <button type="button" onClick={() => { if (window.confirm('2026년 원본 데이터로 초기화할까요?')) { setState(buildInitialState()); onToast('원본 출석부 데이터로 복원 완료'); } }} className="w-full py-1.5 rounded-lg text-[12px] font-bold border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center justify-center gap-1.5 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" /> 원본 복원</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// 6. 메인 통합 컴포넌트: 고밀도 밸런스 호흡 (PC · 태블릿 · 모바일)
// =====================================================================
export default function KindergartenAttendance({ isDarkMode, setActiveScreen, onBack, setIsSidebarOpen }) {
  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark = typeof isDarkMode === 'boolean' ? isDarkMode : systemDark;

  const [state, setState] = useState(loadState);
  const [activeTab, setActiveTab] = useState('weekly');
  const thisWeekSunday = useMemo(() => getThisWeekSundayIso(), []);
  const [selectedYear, setSelectedYear] = useState(() => Number(getThisWeekSundayIso().slice(0, 4)));
  const [selectedDate, setSelectedDate] = useState(() => getThisWeekSundayIso());

  const [padRole, setPadRole] = useState('students');
  const [classFilter, setClassFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [mobileHubOpen, setMobileHubOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [cloudSyncing, setCloudSyncing] = useState(false);

  // 1) 명단/생일 변경 시 주보 스튜디오 공유 저장소(haesung_shared_birthdays_v1) 자동 동기화
  const birthdaySig = useMemo(
    () => state.students.map((s) => `${s.id}:${s.name}:${s.className}:${s.birthday || ''}`).join('|'),
    [state.students]
  );

  useEffect(() => {
    syncBirthdaysToJuboStudio(state.students);
  }, [birthdaySig]);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg, undoFn = null) => {
    setToast({ msg, undoFn });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), undoFn ? 4200 : 2400);
  }, []);

  // 1-A) Supabase 클라우드 출결 최신본 자동 Pull (다중 교사 기기 간 실시간 동기화)
  const handlePullCloudAttendance = useCallback(async (silent = false) => {
    if (!supabase) {
      if (!silent) showToast('오프라인 로컬 모드로 동작 중입니다.');
      return;
    }
    setCloudSyncing(true);
    try {
      const { data, error } = await supabase
        .from('haesung_attendance_logs')
        .select('payload_json')
        .eq('sync_key', `attendance_${selectedYear}`)
        .maybeSingle();
      if (!error && data?.payload_json && Array.isArray(data.payload_json.students)) {
        setState((prev) => ({
          ...prev,
          ...data.payload_json,
          version: 2,
          talentRules: { ...DEFAULT_TALENT_RULES, ...(data.payload_json.talentRules || {}) }
        }));
        if (!silent) showToast('클라우드 최신 출결 데이터를 불러왔습니다.');
      } else if (!silent) {
        showToast('현재 기기가 최신 상태입니다.');
      }
    } catch (_) {
      if (!silent) showToast('클라우드 동기화 확인 중 오류가 발생했습니다.');
    } finally {
      setCloudSyncing(false);
    }
  }, [selectedYear, showToast]);

  useEffect(() => {
    handlePullCloudAttendance(true);
  }, [selectedYear]);

  // 1-B) Supabase 실시간 백그라운드 동기화 (원아 명단 + 출결 스냅샷 1.8초 디바운스)
  useEffect(() => {
    if (!supabase) return undefined;
    const timer = setTimeout(async () => {
      try {
        const studentPayload = (state.students || [])
          .filter((s) => s && String(s.name || '').trim())
          .map((s) => {
            const p = parseBirthdayMonthDay(s.birthday);
            return {
              id: String(s.id || s.name),
              name: String(s.name).trim(),
              class_name: s.className || '',
              teacher: s.teacher || '',
              birthday_md: p ? `${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}` : '',
              birthday_month: p ? p.month : null,
              birthday_day: p ? p.day : null,
              parent_phone: s.parentPhone || '',
              is_guest: Boolean(s.isGuest),
              active: s.active !== false
            };
          });
        if (studentPayload.length > 0) {
          await supabase.from('haesung_students').upsert(studentPayload, { onConflict: 'id' });
        }
        await supabase.from('haesung_attendance_logs').upsert(
          {
            sync_key: `attendance_${selectedYear}`,
            year_num: selectedYear,
            payload_json: state
          },
          { onConflict: 'sync_key' }
        );
      } catch (_) {}
    }, 1800);
    return () => clearTimeout(timer);
  }, [state, selectedYear]);

  // 2) 주보 스튜디오 등 외부에서 생일 수정 시 유치부 명단에 실시간 역반영
  useEffect(() => {
    const syncFromExternal = (ev) => {
      if (ev?.detail?.source === 'kindergarten') return;
      setState((prev) => {
        const res = mergeExternalBirthdays(prev.students);
        return res.changed ? { ...prev, students: res.students } : prev;
      });
    };
    const onStorage = (e) => {
      if (e.key === SHARED_BIRTHDAYS_KEY) syncFromExternal();
    };
    window.addEventListener(ATTENDANCE_SYNC_EVENT, syncFromExternal);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(ATTENDANCE_SYNC_EVENT, syncFromExternal);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  const [largeFont, setLargeFont] = useState(() => {
    try { return localStorage.getItem(FONT_SCALE_KEY) === 'true'; } catch { return false; }
  });

  const [matrixScope, setMatrixScope] = useState('students');
  const [matrixMonth, setMatrixMonth] = useState(() => Number(getThisWeekSundayIso().slice(5, 7)));
  const [reportScope, setReportScope] = useState('weekly');
  const [reportMonth, setReportMonth] = useState(() => Number(getThisWeekSundayIso().slice(5, 7)));

  const [showRosterModal, setShowRosterModal] = useState(false);
  const [detailTarget, setDetailTarget] = useState(null);
  const [reasonNoteTarget, setReasonNoteTarget] = useState(null);
  const [reasonCategory, setReasonCategory] = useState('질병/감기');
  const [reasonDetail, setReasonDetail] = useState('');
  const [talentTarget, setTalentTarget] = useState(null);
  const [talentDelta, setTalentDelta] = useState(10);
  const [talentReason, setTalentReason] = useState('말씀 암송');
  const [showTalentRuleEdit, setShowTalentRuleEdit] = useState(false);

  const [specialForm, setSpecialForm] = useState({ type: '감사헌금', donor: '', amount: '' });
  const [newFriendInput, setNewFriendInput] = useState('');


  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent(ATTENDANCE_SYNC_EVENT, { detail: { source: 'kindergarten' } }));
    } catch (_) {}
  }, [state]);

  const toggleLargeFont = () => {
    setLargeFont((prev) => {
      const next = !prev;
      try { localStorage.setItem(FONT_SCALE_KEY, String(next)); } catch (_) {}
      return next;
    });
  };

  const yearSundays = useMemo(() => getSundaysOfYear(selectedYear), [selectedYear]);
  const isThisWeek = selectedDate === thisWeekSunday;

  const handleSelectDate = useCallback((nextIso) => {
    if (!nextIso) return;
    const y = Number(String(nextIso).slice(0, 4));
    if (y && y !== selectedYear) setSelectedYear(y);
    setSelectedDate(nextIso);
  }, [selectedYear]);

  const jumpToThisWeek = useCallback(() => {
    const sun = getThisWeekSundayIso();
    setSelectedYear(Number(sun.slice(0, 4)));
    setSelectedDate(sun);
  }, []);

  useEffect(() => {
    if (!yearSundays.includes(selectedDate)) {
      const curSun = getThisWeekSundayIso();
      if (yearSundays.includes(curSun)) {
        setSelectedDate(curSun);
      } else {
        const m = selectedDate.slice(5, 7);
        const match = yearSundays.find((d) => d.slice(5, 7) === m) || yearSundays[0];
        if (match) setSelectedDate(match);
      }
    }
  }, [yearSundays, selectedDate]);

  const handleGoBack = () => {
    if (typeof onBack === 'function') return onBack();
    if (typeof setActiveScreen === 'function') return setActiveScreen('home');
    window.dispatchEvent(new CustomEvent('app:navigate', { detail: { screen: '__back__' } }));
  };

  const handleOpenSidebar = () => {
    if (typeof setIsSidebarOpen === 'function') return setIsSidebarOpen(true);
    window.dispatchEvent(new CustomEvent('app:open-sidebar'));
  };

  const setAttendanceMark = (isTeacher, personId, dateIso, status) => {
    const key = isTeacher ? 'teacherAtt' : 'studentAtt';
    setState((prev) => {
      const personMap = { ...(prev[key][personId] || {}) };
      if (!status) delete personMap[dateIso];
      else personMap[dateIso] = status;
      return { ...prev, [key]: { ...prev[key], [personId]: personMap } };
    });
  };

  const quickSetAbsenceCategory = (isTeacher, personId, category) => {
    setState((prev) => {
      const cur = prev.absenceReasons?.[selectedDate]?.[personId];
      const nextDay = { ...(prev.absenceReasons?.[selectedDate] || {}) };
      if (cur && cur.category === category && !cur.detail) delete nextDay[personId];
      else nextDay[personId] = { category, detail: cur?.detail || '' };
      return { ...prev, absenceReasons: { ...prev.absenceReasons, [selectedDate]: nextDay } };
    });
  };

  const markClassPresent = (clsName) => {
    const targets = state.students.filter((s) => (clsName === '전체' ? !s.isGuest : s.className === clsName));
    const snapshot = state.studentAtt;
    setState((prev) => {
      const nextAtt = { ...prev.studentAtt };
      targets.forEach((s) => { nextAtt[s.id] = { ...(nextAtt[s.id] || {}), [selectedDate]: 'P' }; });
      return { ...prev, studentAtt: nextAtt };
    });
    showToast(`${clsName === '전체' ? '재적 전체' : clsName} ${targets.length}명 출석 처리`, () => {
      setState((prev) => ({ ...prev, studentAtt: snapshot }));
    });
  };

  const markRemainingAbsent = () => {
    if (padRole === 'students') {
      const targets = state.students.filter((s) => !s.isGuest && (classFilter === '전체' || s.className === classFilter) && !state.studentAtt?.[s.id]?.[selectedDate]);
      if (targets.length === 0) return showToast('미체크 재적 학생이 없습니다.');
      const snapshot = state.studentAtt;
      setState((prev) => {
        const nextAtt = { ...prev.studentAtt };
        targets.forEach((s) => { nextAtt[s.id] = { ...(nextAtt[s.id] || {}), [selectedDate]: 'A' }; });
        return { ...prev, studentAtt: nextAtt };
      });
      showToast(`미체크 학생 ${targets.length}명 결석 처리`, () => setState((prev) => ({ ...prev, studentAtt: snapshot })));
    } else {
      const targets = state.teachers.filter((t) => !state.teacherAtt?.[t.id]?.[selectedDate]);
      if (targets.length === 0) return showToast('미체크 교사가 없습니다.');
      const snapshot = state.teacherAtt;
      setState((prev) => {
        const nextAtt = { ...prev.teacherAtt };
        targets.forEach((t) => { nextAtt[t.id] = { ...(nextAtt[t.id] || {}), [selectedDate]: 'A' }; });
        return { ...prev, teacherAtt: nextAtt };
      });
      showToast(`미체크 교사 ${targets.length}명 결석 처리`, () => setState((prev) => ({ ...prev, teacherAtt: snapshot })));
    }
  };

  const markAllTeachersPresent = () => {
    const snapshot = state.teacherAtt;
    setState((prev) => {
      const nextAtt = { ...prev.teacherAtt };
      prev.teachers.forEach((t) => { nextAtt[t.id] = { ...(nextAtt[t.id] || {}), [selectedDate]: 'P' }; });
      return { ...prev, teacherAtt: nextAtt };
    });
    showToast(`교사 ${state.teachers.length}명 전원 출석 처리`, () => setState((prev) => ({ ...prev, teacherAtt: snapshot })));
  };

  const openReasonModal = (person, isTeacher) => {
    const existing = state.absenceReasons?.[selectedDate]?.[person.id];
    setReasonNoteTarget({ id: person.id, name: person.name, isTeacher });
    setReasonCategory(existing?.category || '질병/감기');
    setReasonDetail(existing?.detail || '');
  };

  const saveReasonModal = (e) => {
    e.preventDefault();
    if (!reasonNoteTarget) return;
    setAttendanceMark(reasonNoteTarget.isTeacher, reasonNoteTarget.id, selectedDate, 'A');
    setState((prev) => ({
      ...prev,
      absenceReasons: {
        ...prev.absenceReasons,
        [selectedDate]: {
          ...(prev.absenceReasons?.[selectedDate] || {}),
          [reasonNoteTarget.id]: { category: reasonCategory, detail: reasonDetail.trim() }
        }
      }
    }));
    showToast(`[${reasonNoteTarget.name}] 결석 사유 저장`);
    setReasonNoteTarget(null);
  };

  const currentWeekRecord = state.weeklyRecords[selectedDate] || {};
  const updateWeekRecord = (patch) => {
    setState((prev) => ({
      ...prev,
      weeklyRecords: { ...prev.weeklyRecords, [selectedDate]: { ...(prev.weeklyRecords[selectedDate] || {}), ...patch } }
    }));
  };

  const addSpecialOffering = (e) => {
    e.preventDefault();
    if (!specialForm.donor.trim() && !specialForm.amount) return;
    const item = { id: `so_${Date.now()}`, type: specialForm.type, donor: specialForm.donor.trim() || '무명', amount: Number(String(specialForm.amount).replace(/[^0-9]/g, '')) || 0, note: '' };
    updateWeekRecord({ specialOfferings: [...(currentWeekRecord.specialOfferings || []), item] });
    setSpecialForm({ type: specialForm.type, donor: '', amount: '' });
    showToast('특별헌금 기록 완료');
  };

  const removeSpecialOffering = (id) => updateWeekRecord({ specialOfferings: (currentWeekRecord.specialOfferings || []).filter((x) => x.id !== id) });

  const addNewFriend = (e) => {
    e.preventDefault();
    const nm = newFriendInput.trim();
    if (!nm) return;
    updateWeekRecord({ newFriends: [...(currentWeekRecord.newFriends || []), nm] });
    setNewFriendInput('');
    showToast(`새친구 [${nm}] 등록`);
  };

  const removeNewFriend = (idx) => updateWeekRecord({ newFriends: (currentWeekRecord.newFriends || []).filter((_, i) => i !== idx) });

  const toggleVbsAtt = (personId, vbsDate) => {
    setState((prev) => {
      const cur = prev.vbsAtt?.[personId]?.[vbsDate];
      const nextVal = cur === 'P' ? 'A' : cur === 'A' ? null : 'P';
      const personMap = { ...(prev.vbsAtt?.[personId] || {}) };
      if (!nextVal) delete personMap[vbsDate];
      else personMap[vbsDate] = nextVal;
      return { ...prev, vbsAtt: { ...prev.vbsAtt, [personId]: personMap } };
    });
  };

  const addTalentTransaction = (studentId, delta, reason) => {
    const amt = Number(delta) || 0;
    if (!amt) return;
    const log = { id: `tl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, studentId, date: selectedDate, amount: amt, reason: reason.trim() || (amt > 0 ? '보너스 지급' : '달란트 시장 사용') };
    setState((prev) => ({ ...prev, talentLogs: [log, ...(prev.talentLogs || [])] }));
    showToast(`${amt > 0 ? `+${amt}` : amt} 달란트 반영`);
  };

  const batchAwardPresentTalent = (amount, reason) => {
    const presentIds = state.students.filter((s) => state.studentAtt?.[s.id]?.[selectedDate] === 'P').map((s) => s.id);
    if (presentIds.length === 0) return showToast('선택한 주일에 출석 체크된 어린이가 없습니다.');
    const now = Date.now();
    const newLogs = presentIds.map((sid, idx) => ({ id: `tl_${now}_${idx}`, studentId: sid, date: selectedDate, amount, reason }));
    const prevLogs = state.talentLogs || [];
    setState((prev) => ({ ...prev, talentLogs: [...newLogs, ...(prev.talentLogs || [])] }));
    showToast(`${formatShortDate(selectedDate)} 출석 ${presentIds.length}명 +${amount}T 지급`, () => setState((prev) => ({ ...prev, talentLogs: prevLogs })));
  };

  // 실시간 통합 집계 엔진
  const analytics = useMemo(() => {
    const sundays = yearSundays;
    const weekSummaries = sundays.map((iso) => {
      let sP = 0, sA = 0, tP = 0, tA = 0;
      state.students.forEach((s) => { const m = state.studentAtt?.[s.id]?.[iso]; if (m === 'P') sP++; else if (m === 'A') sA++; });
      state.teachers.forEach((t) => { const m = state.teacherAtt?.[t.id]?.[iso]; if (m === 'P') tP++; else if (m === 'A') tA++; });
      const rec = state.weeklyRecords[iso] || {};
      const offering = Number(rec.offering) || 0;
      const specialTotal = (rec.specialOfferings || []).reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
      const newFriendsCount = (rec.newFriends || []).length;
      const hasData = sP + sA + tP + tA > 0;
      const sRate = sP + sA > 0 ? Math.round((sP / (sP + sA)) * 100) : 0;
      const tRate = tP + tA > 0 ? Math.round((tP / (tP + tA)) * 100) : 0;
      return { iso, month: Number(iso.slice(5, 7)), sP, sA, tP, tA, sRate, tRate, offering, specialTotal, newFriendsCount, hasData };
    });

    const weekMap = {};
    weekSummaries.forEach((w) => { weekMap[w.iso] = w; });

    const monthlyStats = Array.from({ length: 12 }, (_, idx) => {
      const mo = idx + 1;
      const weeks = weekSummaries.filter((w) => w.month === mo);
      const recWeeks = weeks.filter((w) => w.hasData);
      const sumSP = recWeeks.reduce((a, b) => a + b.sP, 0);
      const sumSA = recWeeks.reduce((a, b) => a + b.sA, 0);
      const sumTP = recWeeks.reduce((a, b) => a + b.tP, 0);
      const sumTA = recWeeks.reduce((a, b) => a + b.tA, 0);
      const totalOffering = weeks.reduce((a, b) => a + b.offering, 0);
      const totalSpecial = weeks.reduce((a, b) => a + b.specialTotal, 0);
      const cnt = recWeeks.length;
      return {
        month: mo,
        weeks,
        recordedWeeks: cnt,
        avgStudentPresent: cnt ? sumSP / cnt : 0,
        maxStudentPresent: cnt ? Math.max(...recWeeks.map((w) => w.sP)) : 0,
        avgTeacherPresent: cnt ? sumTP / cnt : 0,
        studentRate: sumSP + sumSA > 0 ? Math.round((sumSP / (sumSP + sumSA)) * 100) : 0,
        teacherRate: sumTP + sumTA > 0 ? Math.round((sumTP / (sumTP + sumTA)) * 100) : 0,
        totalOffering,
        totalSpecial
      };
    });

    const recordedSundays = weekSummaries.filter((w) => w.hasData).map((w) => w.iso);
    const recent3 = recordedSundays.slice(-3);
    const recent4 = recordedSundays.slice(-4);
    const rules = state.talentRules || DEFAULT_TALENT_RULES;

    const studentStats = state.students.map((s) => {
      let p = 0, a = 0;
      sundays.forEach((iso) => { const m = state.studentAtt?.[s.id]?.[iso]; if (m === 'P') p++; else if (m === 'A') a++; });
      const vbsP = Object.values(state.vbsAtt?.[s.id] || {}).filter((v) => v === 'P').length;
      const manualLogs = (state.talentLogs || []).filter((l) => l.studentId === s.id);
      const manualBonus = manualLogs.filter((l) => l.amount > 0).reduce((acc, x) => acc + x.amount, 0);
      const manualSpent = manualLogs.filter((l) => l.amount < 0).reduce((acc, x) => acc + Math.abs(x.amount), 0);
      const autoTalent = p * (Number(rules.present) || 0) + vbsP * (Number(rules.vbs) || 0);
      const totalTalent = autoTalent + manualBonus - manualSpent;
      const consecutiveAbsent = !s.isGuest && recent3.length >= 3 && recent3.every((iso) => state.studentAtt?.[s.id]?.[iso] === 'A');
      return { ...s, present: p, absent: a, rate: p + a > 0 ? Math.round((p / (p + a)) * 100) : 0, vbsPresent: vbsP, autoTalent, manualBonus, manualSpent, totalTalent, consecutiveAbsent };
    });

    const teacherStats = state.teachers.map((t) => {
      let p = 0, a = 0;
      sundays.forEach((iso) => { const m = state.teacherAtt?.[t.id]?.[iso]; if (m === 'P') p++; else if (m === 'A') a++; });
      return { ...t, present: p, absent: a, rate: p + a > 0 ? Math.round((p / (p + a)) * 100) : 0 };
    });

    const classStats = state.classes
      .map((cls) => {
        const members = studentStats.filter((s) => s.className === cls);
        const sumP = members.reduce((a, b) => a + b.present, 0);
        const sumA = members.reduce((a, b) => a + b.absent, 0);
        const todayP = members.filter((s) => state.studentAtt?.[s.id]?.[selectedDate] === 'P').length;
        const todayA = members.filter((s) => state.studentAtt?.[s.id]?.[selectedDate] === 'A').length;
        const recent4Rates = recent4.map((iso) => {
          const rp = members.filter((s) => state.studentAtt?.[s.id]?.[iso] === 'P').length;
          const ra = members.filter((s) => state.studentAtt?.[s.id]?.[iso] === 'A').length;
          return { iso, rate: rp + ra > 0 ? Math.round((rp / (rp + ra)) * 100) : null };
        });
        return { className: cls, count: members.length, teacher: members.find((m) => m.teacher)?.teacher || '', sumP, sumA, rate: sumP + sumA > 0 ? Math.round((sumP / (sumP + sumA)) * 100) : 0, todayP, todayA, recent4Rates };
      })
      .filter((c) => c.count > 0);

    const reasonDist = {};
    let totalReasonCount = 0;
    Object.entries(state.absenceReasons || {}).forEach(([iso, dayObj]) => {
      if (!iso.startsWith(`${selectedYear}-`)) return;
      Object.values(dayObj || {}).forEach((r) => {
        const cat = r?.category || '기타';
        reasonDist[cat] = (reasonDist[cat] || 0) + 1;
        totalReasonCount++;
      });
    });

    const totalRecordedWeeks = recordedSundays.length;
    const totalSP = weekSummaries.reduce((a, b) => a + b.sP, 0);
    const totalSA = weekSummaries.reduce((a, b) => a + b.sA, 0);
    const totalTP = weekSummaries.reduce((a, b) => a + b.tP, 0);
    const totalTA = weekSummaries.reduce((a, b) => a + b.tA, 0);
    const totalOffering = weekSummaries.reduce((a, b) => a + b.offering, 0);
    const totalSpecialOffering = weekSummaries.reduce((a, b) => a + b.specialTotal, 0);
    const offeringWeeks = weekSummaries.filter((w) => w.offering > 0).length;

    const regularStudents = studentStats.filter((s) => !s.isGuest);
    const todayStudentChecked = regularStudents.filter((s) => Boolean(state.studentAtt?.[s.id]?.[selectedDate])).length;
    const todayTeacherChecked = teacherStats.filter((t) => Boolean(state.teacherAtt?.[t.id]?.[selectedDate])).length;

    return {
      weekSummaries,
      weekMap,
      monthlyStats,
      studentStats,
      teacherStats,
      classStats,
      reasonDist,
      totalReasonCount,
      recent4,
      totalRecordedWeeks,
      avgStudentPresent: totalRecordedWeeks ? (totalSP / totalRecordedWeeks).toFixed(1) : '0.0',
      overallStudentRate: totalSP + totalSA > 0 ? Math.round((totalSP / (totalSP + totalSA)) * 100) : 0,
      overallTeacherRate: totalTP + totalTA > 0 ? Math.round((totalTP / (totalTP + totalTA)) * 100) : 0,
      totalOffering,
      totalSpecialOffering,
      avgOffering: offeringWeeks ? Math.round(totalOffering / offeringWeeks) : 0,
      offeringWeeks,
      careList: studentStats.filter((s) => s.consecutiveAbsent),
      topStudents: [...regularStudents].sort((a, b) => b.present - a.present).slice(0, 5),
      regularCount: regularStudents.length,
      todayStudentChecked,
      todayStudentUnmarked: Math.max(0, regularStudents.length - todayStudentChecked),
      todayTeacherChecked,
      todayTeacherUnmarked: Math.max(0, teacherStats.length - todayTeacherChecked)
    };
  }, [state, yearSundays, selectedYear, selectedDate]);

  const selectedWeekSummary = analytics.weekMap[selectedDate] || { sP: 0, sA: 0, tP: 0, tA: 0, sRate: 0, tRate: 0, offering: 0, specialTotal: 0, newFriendsCount: 0 };

  const shiftSunday = (delta) => {
    const m = String(selectedDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + delta * 7);
    handleSelectDate(formatLocalIso(d));
  };

  const handleExportCsv = () => {
    const header = ['구분', '반/직분', '담임', '이름', '출석일', '결석일', '출석률(%)', '달란트', ...yearSundays.map(formatShortDate)];
    const rows = [];
    analytics.studentStats.forEach((s) => {
      rows.push([s.isGuest ? '새친구' : '학생', s.className, s.teacher || '', s.name, s.present, s.absent, `${s.rate}%`, s.totalTalent, ...yearSundays.map((iso) => { const m = state.studentAtt?.[s.id]?.[iso]; return m === 'P' ? '1' : m === 'A' ? '.' : ''; })]);
    });
    analytics.teacherStats.forEach((t) => {
      rows.push(['교사', t.role, '', t.name, t.present, t.absent, `${t.rate}%`, '', ...yearSundays.map((iso) => { const m = state.teacherAtt?.[t.id]?.[iso]; return m === 'P' ? '1' : m === 'A' ? '.' : ''; })]);
    });
    rows.push(['헌금', '주정헌금(원)', '', '', analytics.totalOffering, '', '', '', ...yearSundays.map((iso) => state.weeklyRecords?.[iso]?.offering || '')]);
    const csvText = '\uFEFF' + [header, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.departmentName}_출석부_${selectedYear}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(`${selectedYear}년 출석부 CSV 저장 완료`);
  };

  const buildWeeklyReportText = () => {
    const rec = state.weeklyRecords[selectedDate] || {};
    const dayReasons = state.absenceReasons?.[selectedDate] || {};
    const absentStudents = state.students.filter((s) => state.studentAtt?.[s.id]?.[selectedDate] === 'A');
    const absentTeachers = state.teachers.filter((t) => state.teacherAtt?.[t.id]?.[selectedDate] === 'A');
    const totalWithFriends = selectedWeekSummary.sP + (rec.newFriends || []).length;

    const lines = [
      `[${state.departmentName} 주간 일지]`,
      `날짜: ${formatKoreanDate(selectedDate)}`,
      ``,
      `1. 출석 현황`,
      `- 학생: 출석 ${selectedWeekSummary.sP}명 / 결석 ${selectedWeekSummary.sA}명 (${selectedWeekSummary.sRate}%)`,
      `- 교사: 출석 ${selectedWeekSummary.tP}명 / 결석 ${selectedWeekSummary.tA}명 (${selectedWeekSummary.tRate}%)`,
      `- 새친구 포함: ${totalWithFriends}명${(rec.newFriends || []).length ? ` (${rec.newFriends.join(', ')})` : ''}`,
      ``,
      `2. 헌금 현황`,
      `- 주정헌금: ${formatKRW(rec.offering || 0)}`
    ];
    if ((rec.specialOfferings || []).length > 0) {
      rec.specialOfferings.forEach((so) => { lines.push(`- ${so.type}: ${so.donor}${so.amount > 0 ? ` (${formatKRW(so.amount)})` : ''}`); });
    }
    if (absentStudents.length > 0 || absentTeachers.length > 0) {
      lines.push(``, `3. 결석자 및 사유`);
      absentStudents.forEach((s) => { const rs = dayReasons[s.id]; lines.push(`- [학생/${s.className}] ${s.name}${rs ? ` : ${rs.category}${rs.detail ? ` (${rs.detail})` : ''}` : ''}`); });
      absentTeachers.forEach((t) => { const rs = dayReasons[t.id]; lines.push(`- [교사] ${t.name}${rs ? ` : ${rs.category}${rs.detail ? ` (${rs.detail})` : ''}` : ''}`); });
    }
    if (rec.memo) lines.push(``, `4. 특이사항`, rec.memo);
    return lines.join('\n');
  };

  // 2주 이상 연속 결석 심방 요망 원아 자동 추출
  const pastoralCareAlerts = useMemo(() => {
    const pastSundays = yearSundays.filter((d) => d <= selectedDate).slice(-4).reverse();
    if (pastSundays.length < 2) return [];
    const out = [];
    (state.students || []).forEach((s) => {
      if (!s || s.isGuest || s.active === false) return;
      let streak = 0;
      for (const dt of pastSundays) {
        if (state.studentAtt?.[s.id]?.[dt] === 'A') streak++;
        else break;
      }
      if (streak >= 2) {
        const lastReason = state.absenceReasons?.[pastSundays[0]]?.[s.id];
        out.push({
          id: s.id,
          name: s.name,
          className: s.className,
          teacher: s.teacher || '',
          streak,
          reason: lastReason ? `${lastReason.category}${lastReason.detail ? `(${lastReason.detail})` : ''}` : '사유 미입력'
        });
      }
    });
    return out.sort((a, b) => b.streak - a.streak || a.name.localeCompare(b.name, 'ko'));
  }, [yearSundays, selectedDate, state.students, state.studentAtt, state.absenceReasons]);

  const buildMonthlyReportText = () => {
    const moPrefix = `${selectedYear}-${String(reportMonth).padStart(2, '0')}-`;
    const moSundays = yearSundays.filter((iso) => iso.startsWith(moPrefix));
    let totalSP = 0, totalSA = 0, totalTP = 0, totalOff = 0, totalSpec = 0, totalNew = 0;
    const weekLines = moSundays.map((iso, idx) => {
      const sP = state.students.filter((s) => state.studentAtt?.[s.id]?.[iso] === 'P').length;
      const sA = state.students.filter((s) => state.studentAtt?.[s.id]?.[iso] === 'A').length;
      const tP = state.teachers.filter((t) => state.teacherAtt?.[t.id]?.[iso] === 'P').length;
      const rec = state.weeklyRecords?.[iso] || {};
      const off = Number(rec.offering || 0);
      const spec = (rec.specialOfferings || []).reduce((acc, x) => acc + Number(x.amount || 0), 0);
      const nf = (rec.newFriends || []).length;
      totalSP += sP; totalSA += sA; totalTP += tP; totalOff += off; totalSpec += spec; totalNew += nf;
      return `- ${idx + 1}주차 (${formatShortDate(iso)}): 학생 ${sP}명(결석 ${sA}) · 교사 ${tP}명 · 주정 ${formatKRW(off)}${spec ? ` + 특별 ${formatKRW(spec)}` : ''}`;
    });
    const avgSP = moSundays.length ? Math.round(totalSP / moSundays.length) : 0;
    const avgRate = (totalSP + totalSA) > 0 ? Math.round((totalSP / (totalSP + totalSA)) * 100) : 0;
    const lines = [
      `[${state.departmentName} ${selectedYear}년 ${reportMonth}월 월간 결산 보고서]`,
      ``,
      `1. 월간 출석 요약 (${moSundays.length}주)`,
      `- 주평균 학생 출석: ${avgSP}명 (월 평균 출석률 ${avgRate}%)`,
      `- 월 누적 출석: 학생 ${totalSP}명 / 교사 ${totalTP}명 / 새친구 ${totalNew}명`,
      ``,
      `2. 월간 헌금 결산`,
      `- 주정헌금 합계: ${formatKRW(totalOff)}`,
      `- 특별헌금 합계: ${formatKRW(totalSpec)}`,
      `- 월 총 헌금액: ${formatKRW(totalOff + totalSpec)}`,
      ``,
      `3. 주차별 상세`,
      ...weekLines
    ];
    if (pastoralCareAlerts.length > 0) {
      lines.push(``, `4. 심방 요망 (2주 이상 연속 결석: ${pastoralCareAlerts.length}명)`);
      pastoralCareAlerts.forEach((a) => lines.push(`- [${a.className}] ${a.name} (${a.streak}주 연속 결석 / ${a.reason})`));
    }
    return lines.join('\n');
  };

  const handleCopyReport = async () => {
    try {
      const txt = reportScope === 'monthly' ? buildMonthlyReportText() : buildWeeklyReportText();
      await navigator.clipboard.writeText(txt);
      showToast(reportScope === 'monthly' ? `${reportMonth}월 월간 결산 보고서가 복사되었습니다.` : '주간 유치부 일지가 복사되었습니다.');
    } catch (_) {
      showToast('복사에 실패했습니다.');
    }
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return analytics.studentStats.filter((s) => {
      if (classFilter !== '전체' && s.className !== classFilter) return false;
      const mark = state.studentAtt?.[s.id]?.[selectedDate];
      if (statusFilter === 'unmarked' && (mark || s.isGuest)) return false;
      if (statusFilter === 'present' && mark !== 'P') return false;
      if (statusFilter === 'absent' && mark !== 'A') return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.className.toLowerCase().includes(q) && !(s.teacher || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [analytics.studentStats, classFilter, statusFilter, searchQuery, state.studentAtt, selectedDate]);

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return analytics.teacherStats.filter((t) => {
      const mark = state.teacherAtt?.[t.id]?.[selectedDate];
      if (statusFilter === 'unmarked' && mark) return false;
      if (statusFilter === 'present' && mark !== 'P') return false;
      if (statusFilter === 'absent' && mark !== 'A') return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.role.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [analytics.teacherStats, statusFilter, searchQuery, state.teacherAtt, selectedDate]);

  const matrixDates = useMemo(() => {
    if (matrixScope === 'vbs') return state.vbsDates;
    if (matrixMonth === 0) return yearSundays;
    return yearSundays.filter((iso) => Number(iso.slice(5, 7)) === matrixMonth);
  }, [matrixScope, matrixMonth, yearSundays, state.vbsDates]);

  const activeDetailPerson = useMemo(() => {
    if (!detailTarget) return null;
    return detailTarget.isTeacher
      ? analytics.teacherStats.find((t) => t.id === detailTarget.id) || null
      : analytics.studentStats.find((s) => s.id === detailTarget.id) || null;
  }, [detailTarget, analytics.studentStats, analytics.teacherStats]);

  const ui = {
    canvas: isDark ? 'bg-[#0B0F17] text-[#F1F5F9]' : 'bg-[#F6F7F9] text-[#111827]',
    header: isDark ? 'bg-[#0F1420]/95 border-white/8' : 'bg-white/95 border-slate-200/80',
    card: isDark ? 'bg-[#121824] border-white/8 text-[#F1F5F9]' : 'bg-white border-slate-200/85 text-[#111827]',
    subCard: isDark ? 'bg-[#182030] border-white/8 text-slate-200' : 'bg-[#F8FAFC] border-slate-200/75 text-slate-800',
    border: isDark ? 'border-white/8' : 'border-slate-200/85',
    textMain: isDark ? 'text-[#F8FAFC]' : 'text-[#111827]',
    textSub: isDark ? 'text-slate-400' : 'text-slate-600',
    textMuted: isDark ? 'text-slate-500' : 'text-slate-400',
    input: isDark ? 'bg-[#0F1522] border-white/12 text-white placeholder:text-slate-500 focus:border-emerald-400' : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B5329]',
    accentBtn: isDark ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950' : 'bg-[#2B5329] hover:bg-[#1F3D1E] text-white',
    ghostBtn: isDark ? 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200',
    pillActive: isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' : 'bg-[#EFF6EE] text-[#1F3D1E] border-[#C2DBC0]',
    nameTxt: largeFont ? 'text-[16px]' : 'text-[13.5px]',
    metaTxt: largeFont ? 'text-[12px]' : 'text-[11px]',
    btnTxt: largeFont ? 'text-[12.5px]' : 'text-[11.5px]'
  };

  // 고밀도 우측 커맨드 패널 (PC 1스크린 완벽 수납 · 모바일 바텀시트 공용)
  const renderWeeklyCommandPanel = () => (
    <div className="space-y-2.5">
      {/* 1. 진행률 + 원클릭 마감 */}
      <section className={`p-3 rounded-xl border ${ui.card} space-y-2`}>
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-black">{formatShortDate(selectedDate)} 체크 마감</span>
          <span className="font-mono text-[11px] font-bold text-[#2B5329] dark:text-emerald-400 att-tabular">
            학생 {analytics.todayStudentChecked}/{analytics.regularCount} · 교사 {analytics.todayTeacherChecked}/{state.teachers.length}
          </span>
        </div>
        <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
          <div className={`h-full transition-all duration-300 ${isDark ? 'bg-emerald-400' : 'bg-[#2B5329]'}`} style={{ width: `${Math.round((analytics.todayStudentChecked / Math.max(1, analytics.regularCount)) * 100)}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" onClick={handleCopyReport} className={`py-1.5 px-2 rounded-lg text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer ${ui.accentBtn}`}>
            <Copy className="w-3.5 h-3.5" /> 카톡 일지 복사
          </button>
          <button type="button" onClick={() => { setMobilePanelOpen(false); setActiveTab('report'); }} className={`py-1.5 px-2 rounded-lg text-[11.5px] font-bold border flex items-center justify-center gap-1 cursor-pointer ${ui.ghostBtn}`}>
            <FileText className="w-3.5 h-3.5" /> 일지 · 인쇄
          </button>
        </div>
      </section>

      {/* 2. 헌금 & 특별헌금 */}
      <section className={`p-3 rounded-xl border ${ui.card} space-y-2`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-[#2B5329] dark:text-emerald-400" />
            <h3 className="text-[12.5px] font-black">헌금 기록</h3>
          </div>
          <span className="text-[11.5px] font-mono font-black att-tabular text-[#2B5329] dark:text-emerald-400">
            합계 {formatKRW((Number(currentWeekRecord.offering) || 0) + selectedWeekSummary.specialTotal)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label className={`text-[11px] font-bold whitespace-nowrap ${ui.textSub}`}>주정헌금</label>
          <input
            type="number"
            step="1000"
            value={currentWeekRecord.offering || ''}
            onChange={(e) => updateWeekRecord({ offering: Number(e.target.value) || 0 })}
            placeholder="30000"
            className={`flex-1 px-2.5 py-1.5 rounded-lg text-[13.5px] font-mono font-black border outline-none att-tabular ${ui.input}`}
          />
        </div>

        <div className={`pt-2 border-t ${ui.border} space-y-1.5`}>
          <div className={`text-[10.5px] font-bold ${ui.textSub}`}>특별헌금 (감사 · 십일조 · 생일)</div>
          <form onSubmit={addSpecialOffering} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
            <div className="grid grid-cols-2 gap-1.5 sm:contents">
              <select value={specialForm.type} onChange={(e) => setSpecialForm((p) => ({ ...p, type: e.target.value }))} className={`sm:col-span-4 h-8 px-1.5 rounded-md text-[11.5px] font-bold border outline-none ${ui.input}`}>
                <option value="감사헌금">감사헌금</option>
                <option value="십일조">십일조</option>
                <option value="생일헌금">생일헌금</option>
                <option value="절기헌금">절기헌금</option>
              </select>
              <input type="text" value={specialForm.donor} onChange={(e) => setSpecialForm((p) => ({ ...p, donor: e.target.value }))} placeholder="이름" className={`sm:col-span-4 h-8 px-2 rounded-md text-[12px] border outline-none ${ui.input}`} />
            </div>
            <div className="flex gap-1.5 sm:contents">
              <input type="number" value={specialForm.amount} onChange={(e) => setSpecialForm((p) => ({ ...p, amount: e.target.value }))} placeholder="금액(원)" className={`flex-1 min-w-0 sm:col-span-3 h-8 px-2 rounded-md text-[12px] font-mono border outline-none ${ui.input}`} />
              <button type="submit" className={`w-12 sm:w-auto sm:col-span-1 h-8 rounded-md flex items-center justify-center shrink-0 cursor-pointer ${ui.accentBtn}`} aria-label="특별헌금 추가"><Plus className="w-4 h-4" /></button>
            </div>
          </form>

          {(currentWeekRecord.specialOfferings || []).length > 0 && (
            <div className="space-y-1">
              {currentWeekRecord.specialOfferings.map((so) => (
                <div key={so.id} className={`px-2 py-1 rounded-md border ${ui.subCard} flex items-center justify-between text-[11.5px]`}>
                  <span><b>{so.type}</b> · {so.donor} {so.amount > 0 ? `(${formatKRW(so.amount)})` : ''}</span>
                  <button type="button" onClick={() => removeSpecialOffering(so.id)} className="text-slate-400 hover:text-rose-500 cursor-pointer"><X className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. 새친구 & 주간 메모 */}
      <section className={`p-3 rounded-xl border ${ui.card} space-y-2`}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[12.5px] font-black">새친구 · 방문 어린이</h3>
            <span className={`text-[10.5px] font-mono font-bold ${ui.textSub}`}>{(currentWeekRecord.newFriends || []).length}명</span>
          </div>
          <form onSubmit={addNewFriend} className="flex gap-1.5">
            <input type="text" value={newFriendInput} onChange={(e) => setNewFriendInput(e.target.value)} placeholder="새친구 이름 입력" className={`flex-1 px-2.5 py-1 rounded-md text-[11.5px] border outline-none ${ui.input}`} />
            <button type="submit" className={`px-2.5 py-1 rounded-md text-[11.5px] font-bold cursor-pointer ${ui.accentBtn}`}>추가</button>
          </form>
          {(currentWeekRecord.newFriends || []).length > 0 && (
            <div className="flex flex-wrap gap-1">
              {currentWeekRecord.newFriends.map((nf, idx) => (
                <span key={idx} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${ui.pillActive}`}>
                  {nf}
                  <button type="button" onClick={() => removeNewFriend(idx)} className="hover:text-rose-500 cursor-pointer"><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className={`pt-2 border-t ${ui.border} space-y-1`}>
          <label className="block text-[11.5px] font-black">주간 특이사항 · 심방 메모</label>
          <textarea rows={2} value={currentWeekRecord.memo || ''} onChange={(e) => updateWeekRecord({ memo: e.target.value })} placeholder="예배 특이사항이나 기도제목을 남겨두세요." className={`w-full px-2.5 py-1.5 rounded-lg text-[11.5px] border outline-none resize-none ${ui.input}`} />
        </div>
      </section>
    </div>
  );

  return (
    <div
      style={{
        colorScheme: isDark ? 'dark' : 'light',
        fontFamily: "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
      }}
      className={`w-full max-w-full h-[100dvh] flex flex-col overflow-x-hidden overflow-y-hidden relative select-none break-keep ${ui.canvas}`}
    >
      <style>{`
        .att-tabular { font-variant-numeric: tabular-nums; }
        @supports (padding: max(0px)) {
          .att-safe-bottom { padding-bottom: max(0.35rem, env(safe-area-inset-bottom)); }
        }
        @media print {
          @page { size: A4 portrait; margin: 12mm; }
          html, body, #root { position: static !important; overflow: visible !important; height: auto !important; }
          body > *:not(#att-print-root) { display: none !important; }
          #att-print-root { display: block !important; background: #FFFFFF !important; color: #111827 !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      {toast && (
        <div className="fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-4 z-[999] max-w-[92vw] px-3 py-2 rounded-xl bg-slate-900 text-white text-[12px] font-bold shadow-xl flex items-center gap-2 border border-white/10">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">{toast.msg}</span>
          {toast.undoFn && (
            <button type="button" onClick={() => { toast.undoFn(); setToast(null); }} className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-amber-300 text-[11px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer">
              <Undo2 className="w-3 h-3" /> 되돌리기
            </button>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 1. 슬림 통합 상단 헤더 (48px 높이로 콘텐츠 가시 면적 극대화)             */}
      {/* ===================================================================== */}
      <header className={`shrink-0 px-2.5 sm:px-4 py-1.5 border-b ${ui.header} backdrop-blur-md z-30 w-full max-w-full overflow-hidden`}>
        <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 flex-1">
            <button type="button" onClick={handleGoBack} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.ghostBtn}`} aria-label="뒤로가기">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={handleOpenSidebar} className={`md:hidden w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.ghostBtn}`} aria-label="전체 메뉴">
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <h1 className={`text-[13.5px] sm:text-[15px] font-black tracking-tight truncate ${ui.textMain}`}>{state.departmentName}</h1>
              <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className={`px-1 sm:px-1.5 py-0.5 rounded-md text-[10.5px] sm:text-[11px] font-mono font-bold border outline-none cursor-pointer shrink-0 ${ui.input}`}>
                {[2025, 2026, 2027, 2028].map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handlePullCloudAttendance(false)}
              disabled={cloudSyncing}
              className={`h-8 px-2 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${ui.ghostBtn}`}
              title="클라우드 최신 출결 불러오기"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden lg:inline">동기화</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileHubOpen(true)}
              className={`h-8 px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-[11.5px] font-extrabold border inline-flex items-center gap-1 cursor-pointer transition-transform active:scale-95 ${
                isDark
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-[#111827] text-white border-[#111827]'
              }`}
              title="모바일 현장뷰"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">모바일 현장뷰</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`hidden sm:inline-flex h-8 px-2.5 rounded-lg text-[11.5px] font-bold border items-center gap-1 cursor-pointer ${
                activeTab === 'register' ? ui.pillActive : ui.ghostBtn
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>신규 등록</span>
            </button>
            <button type="button" onClick={toggleLargeFont} className={`h-8 px-2 rounded-lg text-[10.5px] sm:text-[11px] font-bold border cursor-pointer ${largeFont ? (isDark ? 'bg-white text-slate-900 border-white' : 'bg-slate-900 text-white border-slate-900') : ui.ghostBtn}`} title="글자 크게 보기">
              {largeFont ? '큰' : '가+'}
            </button>
            <button type="button" onClick={() => setShowRosterModal(true)} className={`h-8 px-2 sm:px-2.5 rounded-lg text-[11.5px] font-bold border flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`} title="명단·설정">
              <Edit3 className="w-3.5 h-3.5" /><span className="hidden sm:inline">명단·설정</span>
            </button>
            <button type="button" onClick={handleExportCsv} className={`hidden md:inline-flex h-8 px-2.5 rounded-lg text-[11.5px] font-bold border items-center gap-1 cursor-pointer ${ui.ghostBtn}`}>
              <Download className="w-3.5 h-3.5" /> 엑셀
            </button>
            <button type="button" onClick={() => window.print()} className={`hidden sm:flex h-8 px-2.5 rounded-lg text-[11.5px] font-bold items-center gap-1 cursor-pointer ${ui.accentBtn}`}>
              <Printer className="w-3.5 h-3.5" /><span>일지 인쇄</span>
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 2. PC·태블릿 슬림 서브탭 바 (38px 높이)                                */}
      {/* ===================================================================== */}
      <nav className={`hidden md:block shrink-0 border-b ${ui.border} ${isDark ? 'bg-[#0F1420]' : 'bg-white'} px-4`}>
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 py-1">
          <div className="flex items-center gap-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              const act = activeTab === t.id;
              return (
                <button key={t.id} type="button" onClick={() => setActiveTab(t.id)} className={`px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors border ${act ? ui.pillActive : `border-transparent ${ui.textSub} hover:bg-slate-100 dark:hover:bg-white/5`}`}>
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  {t.id === 'analytics' && analytics.careList.length > 0 && (
                    <span className="px-1.5 py-[1px] rounded-full bg-rose-500 text-white text-[10px] font-mono">{analytics.careList.length}</span>
                  )}
                </button>
              );
            })}
          </div>
          <div className={`text-[11px] font-mono att-tabular ${ui.textSub}`}>
            최근 {analytics.totalRecordedWeeks}주 · 학생 평균 <b className={ui.textMain}>{analytics.avgStudentPresent}명</b> ({analytics.overallStudentRate}%)
          </div>
        </div>
      </nav>

      {/* ===================================================================== */}
      {/* 3. 메인 스크롤 콘텐츠 뷰포트 (컴팩트 호흡 패딩)                          */}
      {/* ===================================================================== */}
      <main className="flex-1 w-full max-w-full overflow-y-auto overflow-x-hidden px-2.5 sm:px-4 py-2.5 sm:py-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-6 hide-scrollbar">
        <div className="max-w-[1440px] w-full min-w-0 mx-auto space-y-2.5 sm:space-y-3">
          {/* ================================================================= */}
          {/* TAB 1: 주간 출결 (통합 1박스 커맨드바 + 고밀도 1-Tap 출결 카드)      */}
          {/* ================================================================= */}
          {activeTab === 'weekly' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
              {/* 좌측 메인 출결 영역 (8컬럼) */}
              <div className="xl:col-span-8 space-y-2.5 min-w-0 w-full">
                {/* 통합 1-BOX 컨트롤 헤더 (기존 2박스 -> 1박스 압축, 세로 공간 90px 절약!) */}
                <div className={`p-2.5 rounded-xl border ${ui.card} space-y-2`}>
                  {/* Row 1: 주일 선택 + 당일 실시간 핵심 지표 칩 (모바일 좌우 오버플로우 ZERO) */}
                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 min-w-0 w-full">
                    <div className="flex items-center gap-1 w-full sm:w-auto min-w-0">
                      <button type="button" onClick={() => shiftSunday(-1)} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.ghostBtn}`} aria-label="지난 주일">
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <select value={selectedDate} onChange={(e) => handleSelectDate(e.target.value)} className={`flex-1 min-w-0 w-full sm:w-auto px-2 h-8 rounded-lg text-[12px] sm:text-[12.5px] font-black font-mono border outline-none cursor-pointer truncate ${ui.input}`}>
                        {yearSundays.map((iso) => {
                          const w = analytics.weekMap[iso];
                          const isCur = iso === thisWeekSunday;
                          return (
                            <option key={iso} value={iso}>
                              {iso} ({Number(iso.slice(5, 7))}/{Number(iso.slice(8, 10))}){isCur ? ' · 이번 주' : ''}{w?.hasData ? ` · ${w.sP}명` : ''}
                            </option>
                          );
                        })}
                      </select>
                      <button type="button" onClick={() => shiftSunday(1)} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.ghostBtn}`} aria-label="다음 주일">
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={jumpToThisWeek}
                        className={`h-8 px-2.5 rounded-lg text-[11px] font-black border shrink-0 cursor-pointer ${
                          isThisWeek ? ui.accentBtn + ' border-transparent' : ui.ghostBtn
                        }`}
                      >
                        금주
                      </button>
                    </div>

                    {/* 인라인 실시간 숫자 칩 (한 줄에 직관 노출) */}
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono att-tabular">
                      <span className={`px-2 py-1 rounded-md border font-bold ${ui.pillActive}`}>출석 {selectedWeekSummary.sP}</span>
                      <span className={`px-2 py-1 rounded-md border font-bold ${isDark ? 'bg-rose-500/15 text-rose-300 border-rose-500/30' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>결석 {selectedWeekSummary.sA}</span>
                      <span className={`px-2 py-1 rounded-md border font-bold ${ui.subCard}`}>교사 {selectedWeekSummary.tP}/{state.teachers.length}</span>
                      <span className={`hidden sm:inline-flex px-2 py-1 rounded-md border font-bold ${ui.subCard}`}>
                        헌금 {(currentWeekRecord.offering || 0) > 0 ? `${((currentWeekRecord.offering || 0) / 10000).toFixed(1)}만` : '0원'}
                      </span>
                      <button type="button" onClick={() => setMobilePanelOpen(true)} className={`xl:hidden h-7 px-2.5 rounded-md text-[11px] font-sans font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.accentBtn} border-transparent`}>
                        <Coins className="w-3 h-3" /> 헌금·마감
                      </button>
                    </div>
                  </div>

                  {/* Row 2: 학생/교사 전환 + 반 필터 + 검색 (1줄 통합) */}
                  <div className={`pt-2 border-t ${ui.border} flex flex-wrap items-center justify-between gap-1.5`}>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => { setPadRole('students'); setStatusFilter('all'); }} className={`h-7 px-2.5 rounded-md text-[11.5px] font-bold border cursor-pointer ${padRole === 'students' ? ui.accentBtn + ' border-transparent' : ui.ghostBtn}`}>
                        학생 {state.students.length}
                      </button>
                      <button type="button" onClick={() => { setPadRole('teachers'); setStatusFilter('all'); }} className={`h-7 px-2.5 rounded-md text-[11.5px] font-bold border cursor-pointer ${padRole === 'teachers' ? ui.accentBtn + ' border-transparent' : ui.ghostBtn}`}>
                        교사 {state.teachers.length}
                      </button>
                    </div>

                    {padRole === 'students' && (
                      <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar w-full sm:flex-1 min-w-0">
                        {['전체', ...state.classes].map((cls) => {
                          const act = classFilter === cls;
                          const cs = analytics.classStats.find((x) => x.className === cls);
                          return (
                            <button key={cls} type="button" onClick={() => setClassFilter(cls)} className={`h-7 px-2 rounded-md text-[11px] font-bold border whitespace-nowrap cursor-pointer inline-flex items-center gap-1 ${act ? ui.pillActive : ui.ghostBtn}`}>
                              <span>{cls}</span>
                              {cs && <span className="font-mono text-[10px] opacity-70">{cs.todayP}/{cs.count}</span>}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="relative w-full sm:w-36 shrink-0">
                      <Search className={`w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 ${ui.textMuted}`} />
                      <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="이름 검색" className={`w-full h-7 pl-7 pr-2 rounded-md text-[11.5px] border outline-none ${ui.input}`} />
                    </div>
                  </div>

                  {/* Row 3: 상태 필터 + 일괄 자동화 버튼 */}
                  <div className={`pt-1.5 border-t ${ui.border} flex flex-wrap items-center justify-between gap-1.5`}>
                    <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                      {[
                        { id: 'all', label: '전체' },
                        { id: 'unmarked', label: `미체크 ${padRole === 'students' ? analytics.todayStudentUnmarked : analytics.todayTeacherUnmarked}` },
                        { id: 'present', label: '출석만' },
                        { id: 'absent', label: '결석만' }
                      ].map((sf) => (
                        <button key={sf.id} type="button" onClick={() => setStatusFilter(sf.id)} className={`px-2 py-0.5 rounded text-[11px] font-bold border whitespace-nowrap cursor-pointer ${statusFilter === sf.id ? ui.pillActive : ui.ghostBtn}`}>
                          {sf.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => (padRole === 'students' ? markClassPresent(classFilter) : markAllTeachersPresent())} className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${ui.pillActive}`}>
                        {padRole === 'students' ? `${classFilter} 일괄 출석` : '교사 전원 출석'}
                      </button>
                      <button type="button" onClick={markRemainingAbsent} className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}>
                        미체크 결석
                      </button>
                    </div>
                  </div>
                </div>

                {/* 고밀도 1-Tap 출결 카드 그리드 (1화면에 10~12명 이상 한눈에 노출!) */}
                {padRole === 'students' ? (
                  filteredStudents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                      {filteredStudents.map((s) => {
                        const mark = state.studentAtt?.[s.id]?.[selectedDate];
                        const reason = state.absenceReasons?.[selectedDate]?.[s.id];
                        return (
                          <div
                            key={s.id}
                            className={`px-2.5 py-2 rounded-xl border transition-colors ${
                              mark === 'P'
                                ? isDark ? 'bg-emerald-950/25 border-emerald-700/50' : 'bg-[#F2F9F2] border-[#B4D6B4]'
                                : mark === 'A'
                                ? isDark ? 'bg-rose-950/25 border-rose-800/50' : 'bg-[#FFF5F5] border-rose-200'
                                : ui.card
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button type="button" onClick={() => setDetailTarget({ id: s.id, isTeacher: false })} className="min-w-0 text-left cursor-pointer group">
                                <div className="flex items-center gap-1.5 flex-wrap leading-tight">
                                  <span className={`${ui.nameTxt} font-black tracking-tight group-hover:underline`}>{s.name}</span>
                                  <span className={`px-1.5 py-[1px] rounded text-[10px] font-bold border ${ui.subCard}`}>{s.className}</span>
                                  {s.consecutiveAbsent && <span className="px-1.5 py-[1px] rounded text-[9.5px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">심방</span>}
                                </div>
                                <div className={`${ui.metaTxt} font-mono att-tabular mt-0.5 leading-tight truncate ${ui.textSub}`}>
                                  {s.present}회 ({s.rate}%) · {s.totalTalent}T{s.memo ? ` · ${s.memo}` : ''}
                                </div>
                              </button>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMark(false, s.id, selectedDate, mark === 'P' ? null : 'P')}
                                  className={`h-9 md:h-8 px-2.5 rounded-lg ${ui.btnTxt} font-black border cursor-pointer inline-flex items-center gap-1 ${
                                    mark === 'P' ? (isDark ? 'bg-emerald-500 text-slate-950 border-emerald-500' : 'bg-[#2B5329] text-white border-[#2B5329]') : ui.ghostBtn
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[2.5]" /> 출석
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMark(false, s.id, selectedDate, mark === 'A' ? null : 'A')}
                                  className={`h-9 md:h-8 px-2.5 rounded-lg ${ui.btnTxt} font-black border cursor-pointer inline-flex items-center gap-1 ${
                                    mark === 'A' ? 'bg-rose-600 text-white border-rose-600' : ui.ghostBtn
                                  }`}
                                >
                                  <X className="w-3.5 h-3.5 stroke-[2.5]" /> 결석
                                </button>
                              </div>
                            </div>

                            {mark === 'A' && (
                              <div className="mt-1.5 pt-1.5 border-t border-rose-200/70 dark:border-rose-900/40 flex items-center gap-1 flex-wrap">
                                {['질병/감기', '가족일정', '여행/외출', '컨디션/늦잠'].map((cat) => {
                                  const isAct = reason?.category === cat;
                                  return (
                                    <button key={cat} type="button" onClick={() => quickSetAbsenceCategory(false, s.id, cat)} className={`px-1.5 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${isAct ? 'bg-rose-600 text-white border-rose-600' : isDark ? 'bg-white/5 border-white/10 text-slate-300' : 'bg-white border-rose-200/80 text-slate-700'}`}>
                                      {cat}
                                    </button>
                                  );
                                })}
                                <button type="button" onClick={() => openReasonModal(s, false)} className={`px-1.5 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${ui.ghostBtn}`}>
                                  {reason?.detail ? `메모: ${reason.detail}` : '+ 메모'}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={`p-6 rounded-xl border text-center space-y-1 ${ui.card}`}>
                      <div className="text-[13.5px] font-bold">조건에 해당하는 어린이가 없습니다.</div>
                      <p className={`text-[11.5px] ${ui.textSub}`}>{statusFilter === 'unmarked' ? '모든 재적 어린이 출결 체크를 완료했습니다.' : '필터나 검색어를 확인해 주세요.'}</p>
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                    {filteredTeachers.map((t) => {
                      const mark = state.teacherAtt?.[t.id]?.[selectedDate];
                      const reason = state.absenceReasons?.[selectedDate]?.[t.id];
                      return (
                        <div key={t.id} className={`px-2.5 py-2 rounded-xl border transition-colors ${mark === 'P' ? (isDark ? 'bg-emerald-950/25 border-emerald-700/50' : 'bg-[#F2F9F2] border-[#B4D6B4]') : mark === 'A' ? (isDark ? 'bg-rose-950/25 border-rose-800/50' : 'bg-[#FFF5F5] border-rose-200') : ui.card}`}>
                          <div className="flex items-center justify-between gap-2">
                            <button type="button" onClick={() => setDetailTarget({ id: t.id, isTeacher: true })} className="min-w-0 text-left cursor-pointer group">
                              <div className="flex items-center gap-1.5 leading-tight">
                                <span className={`${ui.nameTxt} font-black group-hover:underline`}>{t.name}</span>
                                <span className={`px-1.5 py-[1px] rounded text-[10px] font-bold border ${ui.subCard}`}>{t.role}</span>
                              </div>
                              <div className={`${ui.metaTxt} font-mono att-tabular mt-0.5 leading-tight ${ui.textSub}`}>출석 {t.present}회 · 결석 {t.absent}회 ({t.rate}%)</div>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <button type="button" onClick={() => setAttendanceMark(true, t.id, selectedDate, mark === 'P' ? null : 'P')} className={`h-9 md:h-8 px-2.5 rounded-lg ${ui.btnTxt} font-black border cursor-pointer inline-flex items-center gap-1 ${mark === 'P' ? (isDark ? 'bg-emerald-500 text-slate-950 border-emerald-500' : 'bg-[#2B5329] text-white border-[#2B5329]') : ui.ghostBtn}`}>
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" /> 출석
                              </button>
                              <button type="button" onClick={() => setAttendanceMark(true, t.id, selectedDate, mark === 'A' ? null : 'A')} className={`h-9 md:h-8 px-2.5 rounded-lg ${ui.btnTxt} font-black border cursor-pointer inline-flex items-center gap-1 ${mark === 'A' ? 'bg-rose-600 text-white border-rose-600' : ui.ghostBtn}`}>
                                <X className="w-3.5 h-3.5 stroke-[2.5]" /> 결석
                              </button>
                            </div>
                          </div>
                          {mark === 'A' && (
                            <div className="mt-1.5 pt-1.5 border-t border-rose-200/70 dark:border-rose-900/40 flex items-center gap-1 flex-wrap">
                              {['질병/감기', '가족일정', '개인사정'].map((cat) => {
                                const isAct = reason?.category === cat;
                                return <button key={cat} type="button" onClick={() => quickSetAbsenceCategory(true, t.id, cat)} className={`px-1.5 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${isAct ? 'bg-rose-600 text-white border-rose-600' : ui.ghostBtn}`}>{cat}</button>;
                              })}
                              <button type="button" onClick={() => openReasonModal(t, true)} className={`px-1.5 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${ui.ghostBtn}`}>{reason?.detail ? `메모: ${reason.detail}` : '+ 메모'}</button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* PC 우측 고정 커맨드 패널 (4컬럼) */}
              <div className="hidden xl:block xl:col-span-4 sticky top-2.5">
                {renderWeeklyCommandPanel()}
              </div>
            </div>
          )}
          {activeTab === 'register' && (
            <KindergartenRegisterView
              state={state}
              setState={setState}
              selectedDate={selectedDate}
              onToast={showToast}
              isDark={isDark}
              ui={ui}
              onOpenJuboStudio={() => {
                if (typeof setActiveScreen === 'function') setActiveScreen('juboStudio');
                else window.dispatchEvent(new CustomEvent('app:navigate', { detail: { screen: 'juboStudio' } }));
              }}
            />
          )}
          {/* ================================================================= */}
          {/* TAB 2: 월간 출석부 매트릭스 (콤팩트 밀도)                            */}
          {/* ================================================================= */}
          {activeTab === 'matrix' && (
            <div className="space-y-2.5">
              <div className={`p-2.5 rounded-xl border ${ui.card} flex flex-wrap items-center justify-between gap-2`}>
                <div className="flex items-center gap-1">
                  {[
                    { id: 'students', label: '학생 출석부' },
                    { id: 'teachers', label: '교사 출석부' },
                    { id: 'vbs', label: '여름성경학교(VBS)' }
                  ].map((sc) => (
                    <button key={sc.id} type="button" onClick={() => setMatrixScope(sc.id)} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold border cursor-pointer ${matrixScope === sc.id ? ui.accentBtn + ' border-transparent' : ui.ghostBtn}`}>
                      {sc.label}
                    </button>
                  ))}
                </div>
                {matrixScope !== 'vbs' && (
                  <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                    <button type="button" onClick={() => setMatrixMonth(0)} className={`px-2 py-1 rounded text-[11px] font-bold border cursor-pointer shrink-0 ${matrixMonth === 0 ? ui.pillActive : ui.ghostBtn}`}>연간 52주</button>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((mo) => (
                      <button key={mo} type="button" onClick={() => setMatrixMonth(mo)} className={`px-2 py-1 rounded text-[11px] font-bold border cursor-pointer shrink-0 ${matrixMonth === mo ? ui.pillActive : ui.ghostBtn}`}>{mo}월</button>
                    ))}
                  </div>
                )}
              </div>

              {/* 모바일 전용 달란트 카드 리스트 (PC 테이블 무영향) */}
              <div className="md:hidden space-y-2 att-tabular">
                {[...analytics.studentStats].filter((s) => !s.isGuest).sort((a, b) => b.totalTalent - a.totalTalent).map((s, idx) => (
                  <div key={`mt_${s.id}`} className={`p-3 rounded-xl border space-y-2 ${ui.card}`}>
                    <div className="flex items-center justify-between gap-2">
                      <button type="button" onClick={() => setDetailTarget({ id: s.id, isTeacher: false })} className="flex items-center gap-2 min-w-0 text-left cursor-pointer">
                        <span className={`w-6 h-6 rounded-full text-[11px] font-mono font-black flex items-center justify-center shrink-0 ${idx < 3 ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300' : ui.subCard}`}>
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[14px] font-black truncate">{s.name}</div>
                          <div className={`text-[10.5px] ${ui.textSub}`}>{s.className} · 자동 {s.autoTalent}T / 보너스 +{s.manualBonus}T / 사용 -{s.manualSpent}T</div>
                        </div>
                      </button>
                      <span className="text-[17px] font-mono font-black text-[#2B5329] dark:text-emerald-400 shrink-0">
                        {s.totalTalent.toLocaleString()}T
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" onClick={() => addTalentTransaction(s.id, state.talentRules.recite, '말씀 암송')} className={`h-9 rounded-lg text-[12px] font-bold border cursor-pointer ${ui.pillActive}`}>
                        말씀 암송 +{state.talentRules.recite}T
                      </button>
                      <button type="button" onClick={() => { setTalentTarget(s); setTalentDelta(10); setTalentReason('보너스 지급'); }} className={`h-9 rounded-lg text-[12px] font-bold border cursor-pointer ${ui.ghostBtn}`}>
                        달란트 조정
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className={`hidden md:block rounded-xl border overflow-hidden ${ui.card}`}>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[12px] att-tabular">
                    <thead>
                      <tr className={isDark ? 'bg-white/[0.04]' : 'bg-slate-50'}>
                        <th className={`sticky left-0 z-10 px-2.5 py-2 text-left font-bold border-b border-r whitespace-nowrap ${isDark ? 'bg-[#161E2E]' : 'bg-slate-50'} ${ui.border}`}>
                          {matrixScope === 'teachers' ? '직분 / 이름' : '반 / 이름'}
                        </th>
                        <th className={`px-2 py-2 text-center font-bold border-b border-r whitespace-nowrap ${ui.border}`}>출석</th>
                        <th className={`px-2 py-2 text-center font-bold border-b border-r whitespace-nowrap ${ui.border}`}>율</th>
                        {matrixDates.map((iso) => (
                          <th key={iso} className={`px-1.5 py-1.5 text-center font-mono text-[11px] font-bold border-b border-r whitespace-nowrap ${ui.border}`}>{formatShortDate(iso)}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {matrixScope === 'students' && analytics.studentStats.map((s) => (
                        <tr key={s.id} className={`border-b ${ui.border} hover:bg-slate-50/70 dark:hover:bg-white/[0.02]`}>
                          <td className={`sticky left-0 z-10 px-2.5 py-1.5 border-r whitespace-nowrap ${isDark ? 'bg-[#121824]' : 'bg-white'} ${ui.border}`}>
                            <button type="button" onClick={() => setDetailTarget({ id: s.id, isTeacher: false })} className="text-left cursor-pointer hover:underline">
                              <span className={`text-[10px] font-bold mr-1.5 ${ui.textMuted}`}>{s.className}</span>
                              <span className="font-bold">{s.name}</span>
                            </button>
                          </td>
                          <td className={`px-2 py-1.5 text-center font-mono font-bold border-r ${ui.border}`}>{s.present}</td>
                          <td className={`px-2 py-1.5 text-center font-mono font-bold border-r ${ui.border} ${s.rate >= 80 ? 'text-emerald-600 dark:text-emerald-400' : s.rate < 50 && s.present + s.absent > 0 ? 'text-rose-500' : ''}`}>{s.rate}%</td>
                          {matrixDates.map((iso) => {
                            const m = state.studentAtt?.[s.id]?.[iso];
                            const rs = state.absenceReasons?.[iso]?.[s.id];
                            const nextStatus = m === 'P' ? 'A' : m === 'A' ? null : 'P';
                            return (
                              <td key={iso} className={`p-0.5 text-center border-r ${ui.border}`}>
                                <button type="button" onClick={() => setAttendanceMark(false, s.id, iso, nextStatus)} title={rs ? `사유: ${rs.category} ${rs.detail}` : '클릭 전환'} className={`w-7 h-7 rounded-md text-[11px] font-black cursor-pointer inline-flex items-center justify-center relative ${m === 'P' ? (isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#E6F4E6] text-[#1F3D1E]') : m === 'A' ? (isDark ? 'bg-rose-500/20 text-rose-300' : 'bg-rose-50 text-rose-600') : 'text-slate-300 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-white/5'}`}>
                                  {m === 'P' ? '출' : m === 'A' ? '결' : '-'}
                                  {rs && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 absolute top-0.5 right-0.5" />}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}

                      {matrixScope === 'teachers' && analytics.teacherStats.map((t) => (
                        <tr key={t.id} className={`border-b ${ui.border} hover:bg-slate-50/70 dark:hover:bg-white/[0.02]`}>
                          <td className={`sticky left-0 z-10 px-2.5 py-1.5 border-r whitespace-nowrap ${isDark ? 'bg-[#121824]' : 'bg-white'} ${ui.border}`}>
                            <button type="button" onClick={() => setDetailTarget({ id: t.id, isTeacher: true })} className="text-left cursor-pointer hover:underline">
                              <span className={`text-[10px] font-bold mr-1.5 ${ui.textMuted}`}>{t.role}</span>
                              <span className="font-bold">{t.name}</span>
                            </button>
                          </td>
                          <td className={`px-2 py-1.5 text-center font-mono font-bold border-r ${ui.border}`}>{t.present}</td>
                          <td className={`px-2 py-1.5 text-center font-mono font-bold border-r ${ui.border}`}>{t.rate}%</td>
                          {matrixDates.map((iso) => {
                            const m = state.teacherAtt?.[t.id]?.[iso];
                            const nextStatus = m === 'P' ? 'A' : m === 'A' ? null : 'P';
                            return (
                              <td key={iso} className={`p-0.5 text-center border-r ${ui.border}`}>
                                <button type="button" onClick={() => setAttendanceMark(true, t.id, iso, nextStatus)} className={`w-7 h-7 rounded-md text-[11px] font-black cursor-pointer inline-flex items-center justify-center ${m === 'P' ? (isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#E6F4E6] text-[#1F3D1E]') : m === 'A' ? (isDark ? 'bg-rose-500/20 text-rose-300' : 'bg-rose-50 text-rose-600') : 'text-slate-300 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-white/5'}`}>
                                  {m === 'P' ? '출' : m === 'A' ? '결' : '-'}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}

                      {matrixScope === 'vbs' && analytics.studentStats.map((s) => (
                        <tr key={s.id} className={`border-b ${ui.border}`}>
                          <td className={`sticky left-0 z-10 px-2.5 py-1.5 border-r whitespace-nowrap ${isDark ? 'bg-[#121824]' : 'bg-white'} ${ui.border}`}>
                            <span className={`text-[10px] font-bold mr-1.5 ${ui.textMuted}`}>{s.className}</span>
                            <span className="font-bold">{s.name}</span>
                          </td>
                          <td className={`px-2 py-1.5 text-center font-mono font-bold border-r ${ui.border}`}>{s.vbsPresent}일</td>
                          <td className={`px-2 py-1.5 text-center font-mono font-bold border-r ${ui.border}`}>{Math.round((s.vbsPresent / Math.max(1, state.vbsDates.length)) * 100)}%</td>
                          {state.vbsDates.map((iso) => {
                            const m = state.vbsAtt?.[s.id]?.[iso];
                            return (
                              <td key={iso} className={`p-0.5 text-center border-r ${ui.border}`}>
                                <button type="button" onClick={() => toggleVbsAtt(s.id, iso)} className={`w-8 h-7 rounded-md text-[11px] font-black cursor-pointer inline-flex items-center justify-center ${m === 'P' ? (isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#E6F4E6] text-[#1F3D1E]') : m === 'A' ? (isDark ? 'bg-rose-500/20 text-rose-300' : 'bg-rose-50 text-rose-600') : 'text-slate-300 dark:text-slate-600'}`}>
                                  {m === 'P' ? '출' : m === 'A' ? '결' : '-'}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}

                      {matrixScope !== 'vbs' && (
                        <tr className={`font-bold ${isDark ? 'bg-white/[0.04]' : 'bg-slate-50'}`}>
                          <td className={`sticky left-0 z-10 px-2.5 py-2 border-r ${isDark ? 'bg-[#161E2E]' : 'bg-slate-50'} ${ui.border}`}>주차 합계 (출석/헌금)</td>
                          <td colSpan={2} className={`px-2 py-2 text-center font-mono text-[11px] border-r ${ui.border}`}>{matrixScope === 'students' ? `평균 ${analytics.avgStudentPresent}명` : `${analytics.overallTeacherRate}%`}</td>
                          {matrixDates.map((iso) => {
                            const w = analytics.weekMap[iso];
                            return (
                              <td key={iso} className={`px-1 py-1.5 text-center font-mono text-[10.5px] border-r ${ui.border}`}>
                                <div className="font-black text-[#2B5329] dark:text-emerald-400">{matrixScope === 'students' ? w?.sP || 0 : w?.tP || 0}명</div>
                                {matrixScope === 'students' && (w?.offering || 0) > 0 && <div className={`text-[9.5px] ${ui.textMuted}`}>{(w.offering / 10000).toFixed(1)}만</div>}
                              </td>
                            );
                          })}
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 3: 달란트 은행 (콤팩트 테이블)                                   */}
          {/* ================================================================= */}
          {activeTab === 'talent' && (
            <div className="space-y-2.5">
              <div className={`p-3 rounded-xl border ${ui.card} space-y-2.5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-black">유치부 달란트 은행</h2>
                    <p className={`text-[11.5px] ${ui.textSub}`}>주일 출석({state.talentRules.present}T) · 성경학교({state.talentRules.vbs}T) 자동 적립</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button type="button" onClick={() => batchAwardPresentTalent(state.talentRules.recite, `${formatShortDate(selectedDate)} 말씀 암송`)} className={`h-8 px-3 rounded-lg text-[11.5px] font-bold cursor-pointer ${ui.accentBtn}`}>
                      {formatShortDate(selectedDate)} 출석자 암송 +{state.talentRules.recite}T
                    </button>
                    <button type="button" onClick={() => setShowTalentRuleEdit((v) => !v)} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold border flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}>
                      <Sliders className="w-3.5 h-3.5" /> 기준
                    </button>
                  </div>
                </div>

                {showTalentRuleEdit && (
                  <div className={`p-2.5 rounded-lg border ${ui.subCard} grid grid-cols-3 sm:grid-cols-6 gap-2`}>
                    {[
                      { k: 'present', label: '주일 출석' },
                      { k: 'vbs', label: '성경학교' },
                      { k: 'recite', label: '말씀 암송' },
                      { k: 'offering', label: '헌금/봉사' },
                      { k: 'newFriend', label: '친구 초청' },
                      { k: 'birthday', label: '생일' }
                    ].map((r) => (
                      <div key={r.k}>
                        <label className={`block text-[10.5px] font-bold mb-0.5 ${ui.textSub}`}>{r.label}</label>
                        <input type="number" value={state.talentRules[r.k]} onChange={(e) => setState((prev) => ({ ...prev, talentRules: { ...prev.talentRules, [r.k]: Number(e.target.value) || 0 } }))} className={`w-full px-2 py-1 rounded text-[12px] font-mono font-bold border outline-none ${ui.input}`} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`rounded-xl border overflow-hidden ${ui.card}`}>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[12px] att-tabular">
                    <thead>
                      <tr className={isDark ? 'bg-white/[0.04]' : 'bg-slate-50'}>
                        <th className={`px-3 py-2 text-left font-bold border-b ${ui.border}`}>순위 / 이름</th>
                        <th className={`px-3 py-2 text-left font-bold border-b ${ui.border}`}>반</th>
                        <th className={`px-3 py-2 text-right font-bold border-b ${ui.border}`}>자동 적립</th>
                        <th className={`px-3 py-2 text-right font-bold border-b ${ui.border}`}>보너스</th>
                        <th className={`px-3 py-2 text-right font-bold border-b ${ui.border}`}>사용</th>
                        <th className={`px-3 py-2 text-right font-bold border-b ${ui.border}`}>잔액</th>
                        <th className={`px-3 py-2 text-right font-bold border-b ${ui.border}`}>조정</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...analytics.studentStats].filter((s) => !s.isGuest).sort((a, b) => b.totalTalent - a.totalTalent).map((s, idx) => (
                        <tr key={s.id} className={`border-b last:border-b-0 ${ui.border}`}>
                          <td className="px-3 py-1.5 font-bold whitespace-nowrap">
                            <span className={`inline-block w-5 font-mono text-[11px] ${idx < 3 ? 'text-amber-500 font-black' : ui.textMuted}`}>{idx + 1}</span>
                            <button type="button" onClick={() => setDetailTarget({ id: s.id, isTeacher: false })} className="hover:underline cursor-pointer">{s.name}</button>
                          </td>
                          <td className={`px-3 py-1.5 whitespace-nowrap ${ui.textSub}`}>{s.className}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{s.autoTalent.toLocaleString()}T</td>
                          <td className="px-3 py-1.5 text-right font-mono text-emerald-600 dark:text-emerald-400">+{s.manualBonus.toLocaleString()}T</td>
                          <td className="px-3 py-1.5 text-right font-mono text-rose-500">-{s.manualSpent.toLocaleString()}T</td>
                          <td className="px-3 py-1.5 text-right font-mono font-black text-[13px]">{s.totalTalent.toLocaleString()}T</td>
                          <td className="px-3 py-1.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button type="button" onClick={() => addTalentTransaction(s.id, state.talentRules.recite, '말씀 암송')} className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${ui.pillActive}`}>+{state.talentRules.recite}T</button>
                              <button type="button" onClick={() => { setTalentTarget(s); setTalentDelta(10); setTalentReason('보너스 지급'); }} className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}>조정</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {(state.talentLogs || []).length > 0 && (
                <section className={`p-3 rounded-xl border ${ui.card} space-y-1.5`}>
                  <h3 className="text-[12.5px] font-black">최근 달란트 변동 원장</h3>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {state.talentLogs.slice(0, 20).map((log) => {
                      const st = state.students.find((x) => x.id === log.studentId);
                      return (
                        <div key={log.id} className={`px-2.5 py-1.5 rounded-lg border ${ui.subCard} flex items-center justify-between text-[11.5px]`}>
                          <span><span className={`font-mono mr-2 ${ui.textMuted}`}>{log.date}</span><b>{st?.name || '학생'}</b> · {log.reason}</span>
                          <span className={`font-mono font-black ${log.amount >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>{log.amount >= 0 ? `+${log.amount}T` : `${log.amount}T`}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 4: 통계 · 분석 (1-Screen 완결 Bento 대시보드 · 스크롤 압박 ZERO) */}
          {/* ================================================================= */}
          {activeTab === 'analytics' && (
            <div className="space-y-2.5">
              {/* Row 1: 초슬림 4 KPI 카드 (높이 66px) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 att-tabular">
                <div className={`px-3 py-2.5 rounded-xl border ${ui.card} flex items-baseline justify-between gap-2`}>
                  <div>
                    <div className={`text-[11px] font-bold ${ui.textSub}`}>학생 출석률 ({analytics.totalRecordedWeeks}주)</div>
                    <div className={`text-[10.5px] mt-0.5 ${ui.textMuted}`}>주간 평균 {analytics.avgStudentPresent}명</div>
                  </div>
                  <div className="text-[22px] font-black font-mono tracking-tight text-[#2B5329] dark:text-emerald-400">{analytics.overallStudentRate}%</div>
                </div>

                <div className={`px-3 py-2.5 rounded-xl border ${ui.card} flex items-baseline justify-between gap-2`}>
                  <div>
                    <div className={`text-[11px] font-bold ${ui.textSub}`}>교사 평균 출석률</div>
                    <div className={`text-[10.5px] mt-0.5 ${ui.textMuted}`}>교사 {state.teachers.length}명 기준</div>
                  </div>
                  <div className="text-[22px] font-black font-mono tracking-tight">{analytics.overallTeacherRate}%</div>
                </div>

                <div className={`px-3 py-2.5 rounded-xl border ${ui.card} flex items-baseline justify-between gap-2`}>
                  <div className="min-w-0">
                    <div className={`text-[11px] font-bold ${ui.textSub}`}>{selectedYear}년 누적 헌금</div>
                    <div className={`text-[10.5px] mt-0.5 truncate ${ui.textMuted}`}>평균 {formatKRW(analytics.avgOffering)}</div>
                  </div>
                  <div className="text-[17px] sm:text-[19px] font-black font-mono tracking-tight shrink-0">{formatKRW(analytics.totalOffering + analytics.totalSpecialOffering)}</div>
                </div>

                <div className={`px-3 py-2.5 rounded-xl border ${ui.card} flex items-baseline justify-between gap-2`}>
                  <div>
                    <div className={`text-[11px] font-bold ${ui.textSub}`}>심방 필요 (3주 결석)</div>
                    <div className={`text-[10.5px] mt-0.5 ${ui.textMuted}`}>최근 3주 자동 감지</div>
                  </div>
                  <div className={`text-[22px] font-black font-mono tracking-tight ${analytics.careList.length > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{analytics.careList.length}명</div>
                </div>
              </div>

              {/* Row 2: 월별 출석 추이(7컬럼) + 월별 헌금 추이(5컬럼) 나란히 배치! */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
                <section className={`lg:col-span-7 p-3.5 rounded-xl border ${ui.card} space-y-2`}>
                  <h3 className="text-[13.5px] font-black">{selectedYear}년 월별 학생 · 교사 출석 추이</h3>
                  <MonthlyAttendanceChart monthlyStats={analytics.monthlyStats} overallRate={analytics.overallStudentRate} isDark={isDark} />
                </section>

                <section className={`lg:col-span-5 p-3.5 rounded-xl border ${ui.card} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13.5px] font-black">월별 헌금 추이 (만원)</h3>
                    <span className="text-[11.5px] font-mono font-bold text-blue-600 dark:text-blue-400 att-tabular">
                      {formatKRW(analytics.totalOffering + analytics.totalSpecialOffering)}
                    </span>
                  </div>
                  <MonthlyOfferingChart monthlyStats={analytics.monthlyStats} isDark={isDark} />
                </section>
              </div>

              {/* Row 3: 반별 출석률(5컬럼) · 우수 출석 TOP5(3.5 -> 4컬럼) · 심방&사유(3컬럼) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
                <section className={`lg:col-span-5 p-3.5 rounded-xl border ${ui.card} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-black">반별 출석률 · 최근 4주</h3>
                    <span className={`text-[10.5px] font-mono ${ui.textMuted}`}>{analytics.recent4.map(formatShortDate).join(' · ')}</span>
                  </div>
                  <div className="space-y-2">
                    {analytics.classStats.map((c) => (
                      <div key={c.className} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="font-bold truncate">{c.className} <span className={`font-normal text-[10.5px] ${ui.textSub}`}>({c.count})</span></span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <div className="flex items-center gap-0.5">
                              {c.recent4Rates.map((r) => (
                                <span key={r.iso} title={`${r.iso}: ${r.rate !== null ? `${r.rate}%` : '미기록'}`} className={`w-4 h-4 rounded-[3px] text-[9px] font-mono flex items-center justify-center font-bold ${r.rate === null ? (isDark ? 'bg-white/5 text-slate-600' : 'bg-slate-100 text-slate-400') : r.rate >= 75 ? (isDark ? 'bg-emerald-500/30 text-emerald-200' : 'bg-[#D6ECD6] text-[#1F3D1E]') : r.rate >= 50 ? (isDark ? 'bg-amber-500/30 text-amber-200' : 'bg-amber-100 text-amber-800') : isDark ? 'bg-rose-500/30 text-rose-200' : 'bg-rose-100 text-rose-700'}`}>
                                  {r.rate !== null ? Math.round(r.rate / 10) : '-'}
                                </span>
                              ))}
                            </div>
                            <span className="font-mono font-black att-tabular w-8 text-right">{c.rate}%</span>
                          </div>
                        </div>
                        <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
                          <div className={`h-full rounded-full ${c.rate >= 75 ? (isDark ? 'bg-emerald-400' : 'bg-[#2B5329]') : c.rate >= 55 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${c.rate}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className={`lg:col-span-3 p-3.5 rounded-xl border ${ui.card} space-y-2`}>
                  <div className="flex items-center gap-1.5 text-[#2B5329] dark:text-emerald-400">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <h3 className="text-[13px] font-black">우수 출석 TOP 5</h3>
                  </div>
                  <div className="space-y-1">
                    {analytics.topStudents.map((s, idx) => (
                      <button key={s.id} type="button" onClick={() => setDetailTarget({ id: s.id, isTeacher: false })} className={`w-full px-2.5 py-1.5 rounded-lg border ${ui.subCard} hover:border-[#2B5329] dark:hover:border-emerald-400 flex items-center justify-between text-[12px] cursor-pointer text-left`}>
                        <span className="truncate"><span className="font-mono font-black mr-1 text-amber-500">{idx + 1}.</span><b>{s.name}</b> <span className={`text-[10.5px] ${ui.textSub}`}>({s.className})</span></span>
                        <span className="font-mono font-bold text-[#2B5329] dark:text-emerald-400 shrink-0 ml-1">{s.present}회</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className={`lg:col-span-4 p-3.5 rounded-xl border ${ui.card} space-y-3`}>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                      <HeartHandshake className="w-3.5 h-3.5" />
                      <h3 className="text-[13px] font-black">심방 알림 (최근 3주 결석)</h3>
                    </div>
                    {analytics.careList.length > 0 ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        {analytics.careList.map((s) => (
                          <button key={s.id} type="button" onClick={() => setDetailTarget({ id: s.id, isTeacher: false })} className={`px-2 py-1.5 rounded-lg border ${ui.subCard} hover:border-rose-400 flex items-center justify-between text-[11.5px] cursor-pointer text-left`}>
                            <span className="truncate"><b>{s.name}</b> <span className={`text-[10px] ${ui.textSub}`}>{s.className}</span></span>
                            <span className="font-mono text-[10.5px] text-rose-500 font-bold shrink-0">{s.rate}%</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className={`text-[11.5px] ${ui.textSub}`}>3주 연속 결석 어린이가 없습니다.</p>
                    )}
                  </div>

                  <div className={`pt-2.5 border-t ${ui.border} space-y-1.5`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[12.5px] font-black">결석 사유 분포</h3>
                      <span className={`text-[10.5px] font-mono ${ui.textMuted}`}>총 {analytics.totalReasonCount}건</span>
                    </div>
                    {analytics.totalReasonCount > 0 ? (
                      <div className="space-y-1.5">
                        {Object.entries(analytics.reasonDist).sort((a, b) => b[1] - a[1]).map(([cat, cnt]) => {
                          const pct = Math.round((cnt / analytics.totalReasonCount) * 100);
                          return (
                            <div key={cat} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[11.5px]">
                                <span className="font-semibold">{cat}</span>
                                <span className="font-mono font-bold">{cnt}건 ({pct}%)</span>
                              </div>
                              <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
                                <div className="h-full rounded-full bg-rose-500/80" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className={`text-[11.5px] ${ui.textSub}`}>기록된 결석 사유가 없습니다.</p>
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 5: 유치부 일지 · 월간 결산 보고서 (콤팩트 A4 뷰)                 */}
          {/* ================================================================= */}
          {activeTab === 'report' && (
            <div className="space-y-3">
              <div className={`p-2.5 rounded-xl border ${ui.card} flex flex-wrap items-center justify-between gap-2`}>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => setReportScope('weekly')} className={`h-8 px-3 rounded-lg text-[12px] font-bold border cursor-pointer ${reportScope === 'weekly' ? ui.accentBtn + ' border-transparent' : ui.ghostBtn}`}>주간 유치부 일지</button>
                  <button type="button" onClick={() => setReportScope('monthly')} className={`h-8 px-3 rounded-lg text-[12px] font-bold border cursor-pointer ${reportScope === 'monthly' ? ui.accentBtn + ' border-transparent' : ui.ghostBtn}`}>월간 결산 보고서</button>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {reportScope === 'weekly' ? (
                    <select value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className={`h-8 px-2 rounded-lg text-[12px] font-mono font-bold border outline-none ${ui.input}`}>
                      {yearSundays.map((iso) => <option key={iso} value={iso}>{iso} ({formatShortDate(iso)})</option>)}
                    </select>
                  ) : (
                    <select value={reportMonth} onChange={(e) => setReportMonth(Number(e.target.value))} className={`h-8 px-2 rounded-lg text-[12px] font-bold border outline-none ${ui.input}`}>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((mo) => <option key={mo} value={mo}>{selectedYear}년 {mo}월 결산</option>)}
                    </select>
                  )}
                  <button type="button" onClick={handleCopyReport} className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold border flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}><Copy className="w-3.5 h-3.5" /> 카톡 복사</button>
                  <button type="button" onClick={() => window.print()} className={`h-8 px-3 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${ui.accentBtn}`}><Printer className="w-3.5 h-3.5" /> A4 인쇄</button>
                </div>
              </div>

              <div className={`max-w-[800px] mx-auto p-4 sm:p-5 rounded-xl border shadow-sm space-y-4 ${ui.card}`}>
                {reportScope === 'weekly' ? (
                  <>
                    <div className={`flex items-end justify-between pb-2.5 border-b-2 ${isDark ? 'border-white/20' : 'border-slate-900'}`}>
                      <div>
                        <div className={`text-[11px] font-bold ${ui.textSub}`}>{state.departmentName}</div>
                        <h2 className="text-[19px] font-black tracking-tight">유치부 주간 일지</h2>
                      </div>
                      <div className="text-right font-mono text-[12.5px] font-bold">{formatKoreanDate(selectedDate)}</div>
                    </div>

                    <table className={`w-full border-collapse text-[12.5px] border att-tabular ${ui.border}`}>
                      <thead>
                        <tr className={isDark ? 'bg-white/5' : 'bg-slate-50'}>
                          <th className={`p-2 text-left font-bold border ${ui.border} w-1/3`}>구분</th>
                          <th className={`p-2 text-center font-bold border ${ui.border}`}>출석</th>
                          <th className={`p-2 text-center font-bold border ${ui.border}`}>결석</th>
                          <th className={`p-2 text-center font-bold border ${ui.border}`}>출석률</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className={`p-2 font-bold border ${ui.border}`}>학생 출석현황</td>
                          <td className={`p-2 text-center font-mono font-black border ${ui.border}`}>{selectedWeekSummary.sP}명</td>
                          <td className={`p-2 text-center font-mono border ${ui.border}`}>{selectedWeekSummary.sA}명</td>
                          <td className={`p-2 text-center font-mono font-bold border ${ui.border}`}>{selectedWeekSummary.sRate}%</td>
                        </tr>
                        <tr>
                          <td className={`p-2 font-bold border ${ui.border}`}>교사 출석현황</td>
                          <td className={`p-2 text-center font-mono font-black border ${ui.border}`}>{selectedWeekSummary.tP}명</td>
                          <td className={`p-2 text-center font-mono border ${ui.border}`}>{selectedWeekSummary.tA}명</td>
                          <td className={`p-2 text-center font-mono font-bold border ${ui.border}`}>{selectedWeekSummary.tRate}%</td>
                        </tr>
                        <tr>
                          <td className={`p-2 font-bold border ${ui.border}`}>새친구 포함 인원</td>
                          <td colSpan={3} className={`p-2 font-mono font-bold border ${ui.border}`}>
                            {selectedWeekSummary.sP + (currentWeekRecord.newFriends || []).length}명
                            {(currentWeekRecord.newFriends || []).length > 0 && <span className={`font-sans font-normal text-[11.5px] ml-2 ${ui.textSub}`}>({currentWeekRecord.newFriends.join(', ')})</span>}
                          </td>
                        </tr>
                        <tr>
                          <td className={`p-2 font-bold border ${ui.border}`}>헌금 내역</td>
                          <td colSpan={3} className={`p-2 border ${ui.border}`}>
                            <div className="font-mono font-black text-[13.5px]">주정헌금 {formatKRW(currentWeekRecord.offering || 0)}</div>
                            {(currentWeekRecord.specialOfferings || []).map((so) => (
                              <div key={so.id} className={`text-[11.5px] mt-0.5 ${ui.textSub}`}>• {so.type}: {so.donor} {so.amount > 0 ? `(${formatKRW(so.amount)})` : ''}</div>
                            ))}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <h4 className="text-[12.5px] font-black">반별 출결 요약</h4>
                        <div className="space-y-1">
                          {analytics.classStats.map((c) => (
                            <div key={c.className} className={`px-2.5 py-1 rounded-lg border ${ui.subCard} flex items-center justify-between text-[12px]`}>
                              <span className="font-bold">{c.className}</span>
                              <span className="font-mono">출석 {c.todayP} / 결석 {c.todayA}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="text-[12.5px] font-black">결석자 및 결석 사유</h4>
                        <div className="space-y-1 text-[12px]">
                          {state.students.filter((s) => state.studentAtt?.[s.id]?.[selectedDate] === 'A').map((s) => {
                            const rs = state.absenceReasons?.[selectedDate]?.[s.id];
                            return (
                              <div key={s.id} className={`px-2.5 py-1 rounded-lg border ${ui.subCard} flex items-center justify-between gap-2`}>
                                <span><b>{s.name}</b> ({s.className})</span>
                                <span className={`text-[11px] ${rs ? 'font-bold text-rose-500' : ui.textMuted}`}>{rs ? `${rs.category}${rs.detail ? ` · ${rs.detail}` : ''}` : '미기록'}</span>
                              </div>
                            );
                          })}
                          {state.teachers.filter((t) => state.teacherAtt?.[t.id]?.[selectedDate] === 'A').map((t) => {
                            const rs = state.absenceReasons?.[selectedDate]?.[t.id];
                            return (
                              <div key={t.id} className={`px-2.5 py-1 rounded-lg border ${ui.subCard} flex items-center justify-between gap-2`}>
                                <span><b>{t.name}</b> (교사)</span>
                                <span className={`text-[11px] ${rs ? 'font-bold text-rose-500' : ui.textMuted}`}>{rs ? `${rs.category}${rs.detail ? ` · ${rs.detail}` : ''}` : '미기록'}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {currentWeekRecord.memo && (
                      <div className={`p-3 rounded-lg border ${ui.subCard} text-[12px] whitespace-pre-wrap`}>
                        <div className="font-black text-[11.5px] mb-0.5">특이사항</div>
                        {currentWeekRecord.memo}
                      </div>
                    )}
                  </>
                ) : (
                  (() => {
                    const ms = analytics.monthlyStats[reportMonth - 1];
                    return (
                      <>
                        <div className={`flex items-end justify-between pb-2.5 border-b-2 ${isDark ? 'border-white/20' : 'border-slate-900'}`}>
                          <div>
                            <div className={`text-[11px] font-bold ${ui.textSub}`}>{state.departmentName}</div>
                            <h2 className="text-[19px] font-black tracking-tight">{selectedYear}년 {reportMonth}월 종합 결산</h2>
                          </div>
                          <div className="text-right font-mono text-[12px] font-bold">기록 {ms.recordedWeeks}주</div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center att-tabular">
                          <div className={`p-2.5 rounded-lg border ${ui.subCard}`}>
                            <div className={`text-[10.5px] font-bold ${ui.textSub}`}>월 학생 평균</div>
                            <div className="text-[16px] font-black font-mono mt-0.5">{ms.avgStudentPresent.toFixed(1)}명 ({ms.studentRate}%)</div>
                          </div>
                          <div className={`p-2.5 rounded-lg border ${ui.subCard}`}>
                            <div className={`text-[10.5px] font-bold ${ui.textSub}`}>월 교사 평균</div>
                            <div className="text-[16px] font-black font-mono mt-0.5">{ms.avgTeacherPresent.toFixed(1)}명 ({ms.teacherRate}%)</div>
                          </div>
                          <div className={`p-2.5 rounded-lg border ${ui.subCard}`}>
                            <div className={`text-[10.5px] font-bold ${ui.textSub}`}>월 헌금 합계</div>
                            <div className="text-[16px] font-black font-mono mt-0.5">{formatKRW(ms.totalOffering + ms.totalSpecial)}</div>
                          </div>
                        </div>

                        <table className={`w-full border-collapse text-[12.5px] border att-tabular ${ui.border}`}>
                          <thead>
                            <tr className={isDark ? 'bg-white/5' : 'bg-slate-50'}>
                              <th className={`p-2 text-left border ${ui.border}`}>주일 날짜</th>
                              <th className={`p-2 text-center border ${ui.border}`}>학생 출석/결석</th>
                              <th className={`p-2 text-center border ${ui.border}`}>교사 출석/결석</th>
                              <th className={`p-2 text-right border ${ui.border}`}>주정헌금</th>
                            </tr>
                          </thead>
                          <tbody>
                            {ms.weeks.map((w) => (
                              <tr key={w.iso}>
                                <td className={`p-2 font-mono font-bold border ${ui.border}`}>{w.iso}</td>
                                <td className={`p-2 text-center font-mono border ${ui.border}`}>{w.sP} / {w.sA} ({w.sRate}%)</td>
                                <td className={`p-2 text-center font-mono border ${ui.border}`}>{w.tP} / {w.tA}</td>
                                <td className={`p-2 text-right font-mono font-bold border ${ui.border}`}>{formatKRW(w.offering)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </>
                    );
                  })()
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ===================================================================== */}
      {/* 4. 모바일 전용 하단 고정 썸존 네비게이션 바 (md 미만에서만 노출)          */}
      {/* ===================================================================== */}
      <nav className={`md:hidden att-safe-bottom fixed bottom-0 inset-x-0 z-40 border-t ${ui.header} backdrop-blur-lg px-2 pt-1.5`}>
        <div className="grid grid-cols-5 gap-1">
          {[
            { id: 'weekly', label: '출결 체크', icon: UserCheck },
            { id: 'matrix', label: '월간표', icon: Calendar },
            { id: 'talent', label: '달란트', icon: Award },
            { id: 'analytics', label: '분석', icon: BarChart3, dot: analytics.careList.length > 0 },
            { id: '__more__', label: '더보기', icon: Menu, dot: pastoralCareAlerts.length > 0 }
          ].map((item) => {
            const Icon = item.icon;
            const isMoreAct = item.id === '__more__' && (mobileMoreOpen || ['register', 'report'].includes(activeTab));
            const act = activeTab === item.id || isMoreAct;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === '__more__') setMobileMoreOpen(true);
                  else setActiveTab(item.id);
                }}
                className={`py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer relative transition-colors ${
                  act
                    ? isDark ? 'bg-emerald-500/15 text-emerald-300 font-black' : 'bg-[#EFF6EE] text-[#1F3D1E] font-black'
                    : `${ui.textSub} font-semibold`
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                <span className="text-[10px] leading-tight whitespace-nowrap">{item.label}</span>
                {item.dot && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 absolute top-1.5 right-3" />}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 모바일 출석부 더보기 바텀시트 */}
      {mobileMoreOpen && (
        <div onClick={() => setMobileMoreOpen(false)} className="md:hidden fixed inset-0 z-[360] bg-slate-900/55 backdrop-blur-sm flex items-end">
          <div onClick={(e) => e.stopPropagation()} className={`w-full rounded-t-3xl border-t p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5 shadow-2xl ${ui.card}`}>
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto -mt-1" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-black">{state.departmentName} 전체 메뉴</h3>
                <p className={`text-[11px] font-mono ${ui.textSub}`}>
                  재적 {analytics.regularCount}명 · 교사 {state.teachers.length}명 · {selectedYear}년 평균 {analytics.overallStudentRate}%
                </p>
              </div>
              <button type="button" onClick={() => setMobileMoreOpen(false)} className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer ${ui.ghostBtn}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => { setActiveTab(t.id); setMobileMoreOpen(false); }}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${activeTab === t.id ? ui.pillActive : ui.subCard}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-[12.5px] font-bold truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
            <div className={`pt-2.5 border-t ${ui.border} grid grid-cols-2 gap-2`}>
              <button type="button" onClick={() => { setMobileMoreOpen(false); setMobileHubOpen(true); }} className={`h-10 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.accentBtn}`}>
                <Smartphone className="w-4 h-4" /> 모바일 현장뷰
              </button>
              <button type="button" onClick={() => { setMobileMoreOpen(false); setShowRosterModal(true); }} className={`h-10 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}>
                <Edit3 className="w-4 h-4" /> 명단 · 설정
              </button>
              <button type="button" onClick={() => { setMobileMoreOpen(false); setMobilePanelOpen(true); }} className={`h-10 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}>
                <Coins className="w-4 h-4" /> 헌금 · 마감
              </button>
              <button type="button" onClick={() => { setMobileMoreOpen(false); handleExportCsv(); }} className={`h-10 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.ghostBtn}`}>
                <Download className="w-4 h-4" /> 엑셀 저장
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 모바일/태블릿 헌금·마감 바텀 시트 */}
      {mobilePanelOpen && (
        <div onClick={() => setMobilePanelOpen(false)} className="fixed inset-0 z-[330] bg-slate-900/55 backdrop-blur-sm xl:hidden flex items-end sm:items-center justify-center">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-[460px] max-h-[85vh] rounded-t-2xl sm:rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${ui.canvas}`}>
            <div className={`px-4 py-2.5 border-b ${ui.border} ${ui.card} flex items-center justify-between`}>
              <span className="text-[13.5px] font-black">{formatShortDate(selectedDate)} 헌금 · 새친구 · 마감</span>
              <button type="button" onClick={() => setMobilePanelOpen(false)} className={`p-1 rounded-lg ${ui.textSub}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">{renderWeeklyCommandPanel()}</div>
          </div>
        </div>
      )}

      {/* 상세 결석 사유 메모 모달 */}
      {reasonNoteTarget && (
        <div onClick={() => setReasonNoteTarget(null)} className="fixed inset-0 z-[350] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form onClick={(e) => e.stopPropagation()} onSubmit={saveReasonModal} className={`w-full max-w-[380px] rounded-2xl border shadow-2xl p-4 space-y-3 ${ui.card}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-black">{reasonNoteTarget.name} 결석 사유 상세</h3>
                <p className={`text-[11px] font-mono ${ui.textSub}`}>{selectedDate}</p>
              </div>
              <button type="button" onClick={() => setReasonNoteTarget(null)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="flex flex-wrap gap-1">
              {ABSENCE_CATEGORIES.map((cat) => (
                <button key={cat} type="button" onClick={() => setReasonCategory(cat)} className={`px-2 py-1 rounded-md text-[11.5px] font-bold border cursor-pointer ${reasonCategory === cat ? ui.pillActive : ui.ghostBtn}`}>{cat}</button>
              ))}
            </div>
            <input type="text" autoFocus value={reasonDetail} onChange={(e) => setReasonDetail(e.target.value)} placeholder="상세 메모 (예: 열감기, 할머니댁 방문)" className={`w-full px-3 py-2 rounded-lg text-[12.5px] border outline-none ${ui.input}`} />
            <div className="flex justify-end gap-1.5">
              <button type="button" onClick={() => setReasonNoteTarget(null)} className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border cursor-pointer ${ui.ghostBtn}`}>취소</button>
              <button type="submit" className={`px-3.5 py-1.5 rounded-lg text-[12px] font-bold cursor-pointer ${ui.accentBtn}`}>저장</button>
            </div>
          </form>
        </div>
      )}

      {/* 달란트 개별 조정 모달 */}
      {talentTarget && (
        <div onClick={() => setTalentTarget(null)} className="fixed inset-0 z-[350] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[360px] rounded-2xl border shadow-2xl p-4 space-y-3 ${ui.card}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-black">{talentTarget.name} 달란트 조정</h3>
                <p className={`text-[11px] font-mono ${ui.textSub}`}>현재 잔액: {talentTarget.totalTalent.toLocaleString()}T</p>
              </div>
              <button type="button" onClick={() => setTalentTarget(null)} className={`p-1 rounded-lg cursor-pointer ${ui.textSub}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[5, 10, 20, -10].map((v) => (
                <button key={v} type="button" onClick={() => setTalentDelta(v)} className={`py-1.5 rounded-lg text-[12px] font-mono font-bold border cursor-pointer ${talentDelta === v ? ui.pillActive : ui.ghostBtn}`}>{v > 0 ? `+${v}T` : `${v}T`}</button>
              ))}
            </div>
            <div className="grid grid-cols-12 gap-1.5">
              <input type="number" value={talentDelta} onChange={(e) => setTalentDelta(Number(e.target.value))} className={`col-span-4 px-2.5 py-1.5 rounded-lg text-[13px] font-mono font-bold border outline-none ${ui.input}`} />
              <input type="text" value={talentReason} onChange={(e) => setTalentReason(e.target.value)} placeholder="사유" className={`col-span-8 px-2.5 py-1.5 rounded-lg text-[12px] border outline-none ${ui.input}`} />
            </div>
            <div className="flex justify-end gap-1.5">
              <button type="button" onClick={() => setTalentTarget(null)} className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border cursor-pointer ${ui.ghostBtn}`}>취소</button>
              <button type="button" onClick={() => { addTalentTransaction(talentTarget.id, talentDelta, talentReason); setTalentTarget(null); }} className={`px-3.5 py-1.5 rounded-lg text-[12px] font-bold cursor-pointer ${ui.accentBtn}`}>반영</button>
            </div>
          </div>
        </div>
      )}

      <PersonDetailDrawer person={activeDetailPerson} isTeacher={Boolean(detailTarget?.isTeacher)} onClose={() => setDetailTarget(null)} state={state} setState={setState} yearSundays={yearSundays} selectedYear={selectedYear} onTalentAdd={addTalentTransaction} onToast={showToast} isDark={isDark} ui={ui} />
      <RosterManagerModal open={showRosterModal} onClose={() => setShowRosterModal(false)} state={state} setState={setState} isDark={isDark} ui={ui} onToast={showToast} onExportCsv={handleExportCsv} />
      <MobileFieldHub
        open={mobileHubOpen}
        onClose={() => setMobileHubOpen(false)}
        state={state}
        setState={setState}
        selectedDate={selectedDate}
        setSelectedDate={handleSelectDate}
        yearSundays={yearSundays}
        analytics={analytics}
        selectedWeekSummary={selectedWeekSummary}
        onSetAttendance={setAttendanceMark}
        onQuickAbsenceReason={quickSetAbsenceCategory}
        onOpenReasonModal={openReasonModal}
        onMarkClassPresent={markClassPresent}
        onMarkRemainingAbsent={markRemainingAbsent}
        onMarkAllTeachersPresent={markAllTeachersPresent}
        onUpdateWeekRecord={updateWeekRecord}
        onAddSpecialOffering={(sf) => {
          const item = {
            id: `so_${Date.now()}`,
            type: sf.type,
            donor: sf.donor.trim() || '무명',
            amount: Number(String(sf.amount).replace(/[^0-9]/g, '')) || 0,
            note: ''
          };
          updateWeekRecord({ specialOfferings: [...(currentWeekRecord.specialOfferings || []), item] });
          showToast('특별헌금 기록 완료');
        }}
        onRemoveSpecialOffering={removeSpecialOffering}
        onAddNewFriend={(nm) => {
          updateWeekRecord({ newFriends: [...(currentWeekRecord.newFriends || []), nm] });
          showToast(`새친구 [${nm}] 등록`);
        }}
        onRemoveNewFriend={removeNewFriend}
        onTalentAdd={addTalentTransaction}
        onCopyReport={handleCopyReport}
        buildWeeklyReportText={buildWeeklyReportText}
        onToast={showToast}
        isDark={isDark}
      />
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="att-print-root" className="hidden p-4 font-sans text-slate-900">
            <div style={{ borderBottom: '2px solid #111827', paddingBottom: 12, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>{state.departmentName}</div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>
                  {reportScope === 'monthly' ? `${selectedYear}년 ${reportMonth}월 월간 결산 보고서` : '유치부 주간 일지'}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#334155', marginTop: 4 }}>
                  {reportScope === 'monthly' ? `기준 기간: ${selectedYear}년 ${reportMonth}월` : `예배 일자: ${formatKoreanDate(selectedDate)}`}
                </div>
              </div>
              <table style={{ borderCollapse: 'collapse', fontSize: 11, textAlign: 'center' }}>
                <thead>
                  <tr>
                    <th style={{ border: '1px solid #334155', padding: '3px 10px', background: '#F8FAFC' }}>작성</th>
                    <th style={{ border: '1px solid #334155', padding: '3px 10px', background: '#F8FAFC' }}>부감</th>
                    <th style={{ border: '1px solid #334155', padding: '3px 10px', background: '#F8FAFC' }}>부장</th>
                    <th style={{ border: '1px solid #334155', padding: '3px 10px', background: '#F8FAFC' }}>교역자</th>
                    <th style={{ border: '1px solid #334155', padding: '3px 10px', background: '#F8FAFC' }}>담임목사</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid #334155', height: 34, width: 52 }} />
                    <td style={{ border: '1px solid #334155', height: 34, width: 52 }} />
                    <td style={{ border: '1px solid #334155', height: 34, width: 52 }} />
                    <td style={{ border: '1px solid #334155', height: 34, width: 52 }} />
                    <td style={{ border: '1px solid #334155', height: 34, width: 52 }} />
                  </tr>
                </tbody>
              </table>
            </div>
            <pre style={{ fontFamily: 'inherit', whiteSpace: 'pre-wrap', fontSize: 13.5, lineHeight: 1.85 }}>
              {reportScope === 'monthly' ? buildMonthlyReportText() : buildWeeklyReportText()}
            </pre>
            {reportScope === 'weekly' && pastoralCareAlerts.length > 0 && (
              <div style={{ marginTop: 18, padding: 12, border: '1px solid #FCA5A5', background: '#FEF2F2', borderRadius: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 900, color: '#991B1B', marginBottom: 6 }}>
                  [심방 요망] 2주 이상 연속 결석 어린이 ({pastoralCareAlerts.length}명)
                </div>
                {pastoralCareAlerts.map((a) => (
                  <div key={a.id} style={{ fontSize: 12, lineHeight: 1.65 }}>
                    • [{a.className}] <b>{a.name}</b> — {a.streak}주 연속 결석 ({a.reason}) {a.teacher ? `/ 담임: ${a.teacher}` : ''}
                  </div>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}