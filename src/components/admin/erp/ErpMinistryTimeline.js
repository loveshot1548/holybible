// src/components/admin/erp/ErpMinistryTimeline.js
// 사역 로드맵 & 공정 관제 — WBS 간트 · 칸반 · 의존성 영구저장 · 회계원장 실집행 연동 · 의결회의록/심방 초안 자동수신
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../../../lib/supabase';

const PHASES = ['기획 및 준비', '실행 및 홍보', '본 행사 진행', '사후 평가 및 결산'];

const PHASE_THEMES = {
  '기획 및 준비': {
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    bar: 'bg-[#DCD6FA]/90 border-[#B8ACF6] text-purple-950',
    barFill: 'bg-purple-600',
    dot: 'bg-purple-500',
    accentBorder: 'border-l-purple-500'
  },
  '실행 및 홍보': {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'bg-[#CEEAD6]/90 border-[#9AD3AA] text-emerald-950',
    barFill: 'bg-emerald-600',
    dot: 'bg-emerald-500',
    accentBorder: 'border-l-emerald-500'
  },
  '본 행사 진행': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'bg-[#FEE3A2]/90 border-[#F9C851] text-amber-950',
    barFill: 'bg-amber-600',
    dot: 'bg-amber-500',
    accentBorder: 'border-l-amber-500'
  },
  '사후 평가 및 결산': {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    bar: 'bg-[#D0E7FD]/90 border-[#93C8FA] text-sky-950',
    barFill: 'bg-sky-600',
    dot: 'bg-sky-500',
    accentBorder: 'border-l-sky-500'
  }
};

const getLocalToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const addDays = (dateStr, days) => {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const diffDays = (startStr, endStr) => {
  const s = new Date(startStr);
  const e = new Date(endStr);
  return Math.round((e - s) / (1000 * 60 * 60 * 24));
};

const PROJECT_WBS_PRESETS = [
  {
    label: '전교인 수련회/수양회',
    project_name: '전교인 영적 각성 수련회',
    department: '교육위원회',
    priority: '긴급',
    phase: '기획 및 준비',
    allocated_budget: 5000000,
    durationDays: 21,
    subtasks: [
      { title: '수련회 주제 선정 및 강사 섭외 확정', completed: true, assignee: '담당목사', priority: '높음', offsetDays: 3 },
      { title: '수양관 장소 계약 및 대형버스 예약', completed: false, assignee: '행정간사', priority: '높음', offsetDays: 7 },
      { title: '주보 공고 및 목장별 참가 신청 접수', completed: false, assignee: '목자단', priority: '보통', offsetDays: 14 },
      { title: '수련회 교재 인쇄 및 찬양팀 리허설', completed: false, assignee: '찬양팀장', priority: '보통', offsetDays: 19 }
    ]
  },
  {
    label: '새생명 전도축제',
    project_name: '새생명 초청 전도축제 (VIP 초청주일)',
    department: '선교위원회',
    priority: '긴급',
    phase: '실행 및 홍보',
    allocated_budget: 3000000,
    durationDays: 28,
    subtasks: [
      { title: '목장별 태신자(VIP) 명단 작정 및 중보기도 게시', completed: true, assignee: '선교위원장', priority: '높음', offsetDays: 5 },
      { title: '초청장 및 전도 선물 세트 제작 배부', completed: false, assignee: '준비팀', priority: '보통', offsetDays: 14 },
      { title: '초청 주일 본당 데코레이션 및 환영 만찬 준비', completed: false, assignee: '봉사부', priority: '높음', offsetDays: 26 }
    ]
  },
  {
    label: '절기 감사예배 (성탄/부활)',
    project_name: '절기 연합 감사예배 및 발표회',
    department: '예배사역부',
    priority: '높음',
    phase: '기획 및 준비',
    allocated_budget: 2000000,
    durationDays: 14,
    subtasks: [
      { title: '절기 특별 칸타타 및 부서별 발표 순서 확정', completed: true, assignee: '예배부장', priority: '높음', offsetDays: 4 },
      { title: '무대 음향·조명 점검 및 전체 리허설', completed: false, assignee: '방송팀', priority: '보통', offsetDays: 12 },
      { title: '절기 헌금 봉투 비치 및 이웃사랑 나눔 준비', completed: false, assignee: '재정부', priority: '보통', offsetDays: 13 }
    ]
  },
  {
    label: '신년도 예산·사역계획',
    project_name: '차기 회계연도 사역계획 및 예산안 편성',
    department: '재정관리부',
    priority: '높음',
    phase: '기획 및 준비',
    allocated_budget: 0,
    durationDays: 18,
    subtasks: [
      { title: '각 위원회 및 교구별 사업계획서·예산요구서 취합', completed: true, assignee: '재정부장', priority: '높음', offsetDays: 6 },
      { title: '예산심의위원회 조정 및 당회 상정 보고', completed: false, assignee: '회계장로', priority: '높음', offsetDays: 12 },
      { title: '공동의회 의결 상정용 결산·예산 총람 인쇄', completed: false, assignee: '행정실', priority: '보통', offsetDays: 17 }
    ]
  }
];

// =========================================================================
// 엔터프라이즈 모노크롬 SVG 아이콘 세트
// =========================================================================
const SvgSearch = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);
const SvgPlus = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);
const SvgClose = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.3} stroke="currentColor" className="w-4 h-4 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
const SvgGrip = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-zinc-300 group-hover:text-zinc-500 transition-colors shrink-0">
    <circle cx="8" cy="6" r="2" /><circle cx="16" cy="6" r="2" /><circle cx="8" cy="12" r="2" /><circle cx="16" cy="12" r="2" /><circle cx="8" cy="18" r="2" /><circle cx="16" cy="18" r="2" />
  </svg>
);
const SvgChevronDown = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
  </svg>
);
const SvgCheckCircle = () => (
  <svg fill="currentColor" viewBox="0 0 20 20" className="w-3.5 h-3.5 text-emerald-500 shrink-0">
    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
  </svg>
);
const SvgBranch = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-zinc-300 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v11.25a2.25 2.25 0 002.25 2.25H18" />
  </svg>
);
const SvgCopy = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
  </svg>
);
const SvgDownload = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);
const SvgLink = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
  </svg>
);
const SvgArrowRight = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
  </svg>
);

const calculateDDay = (targetDateStr, progress = 0) => {
  if (progress === 100) {
    return {
      text: '완료됨',
      isOverdue: false,
      isUrgent: false,
      days: 999,
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold'
    };
  }
  if (!targetDateStr) {
    return { text: '-', isOverdue: false, isUrgent: false, days: 0, badgeClass: 'bg-zinc-100 text-zinc-500 border-zinc-200' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(targetDateStr);
  target.setHours(0, 0, 0, 0);
  const dDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));

  if (dDays === 0) {
    return { text: 'D-Day', isOverdue: false, isUrgent: true, days: 0, badgeClass: 'bg-rose-600 text-white border-rose-600 font-black' };
  }
  if (dDays > 0) {
    const isUrgent = dDays <= 5;
    return {
      text: `D-${dDays}`,
      isOverdue: false,
      isUrgent,
      days: dDays,
      badgeClass: isUrgent
        ? 'bg-amber-50 text-amber-800 border-amber-300 font-black'
        : 'bg-zinc-100 text-zinc-700 border-zinc-200 font-bold'
    };
  }
  return {
    text: `D+${Math.abs(dDays)} 지연`,
    isOverdue: true,
    isUrgent: false,
    days: dDays,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-300 font-black'
  };
};

// 로컬 메타 백업(순서·의존성 영구 보존)
// =========================================================================
// 200~500명 대형 집회 D-Day 역산 마스터 플랜 (6개 분과 자동 생성 블루프린트)
// =========================================================================
const buildLargeEventMasterPlan = (eventTitle, dDayStr, scale = 500) => {
  const is500 = Number(scale) >= 400;
  const scaleLabel = is500 ? '500명 대형' : '200명 중형';
  const baseTitle = (eventTitle || '연합 부흥성회').trim();

  return [
    {
      project_name: `[기획·총괄] ${baseTitle} 마스터 플랜`,
      department: '기획위원회',
      phase: '기획 및 준비',
      priority: '긴급',
      manager: '총괄디렉터',
      start_date: addDays(dDayStr, -60),
      end_date: addDays(dDayStr, -30),
      allocated_budget: is500 ? 4000000 : 2000000,
      subtasks: [
        { title: '집회 주제·목표 확정 및 당회 기획안 품의', completed: false, assignee: '담당목사', priority: '긴급', due_date: addDays(dDayStr, -55) },
        { title: '주강사·게스트 섭외 및 사례/의전 확정', completed: false, assignee: '기획팀장', priority: '긴급', due_date: addDays(dDayStr, -48) },
        { title: `${scaleLabel} 수용 공간 확정 및 행사 안전보험 가입`, completed: false, assignee: '행정간사', priority: '높음', due_date: addDays(dDayStr, -40) },
        { title: '6개 분과 TF 팀장 위촉 및 1차 준비위원회 소집', completed: false, assignee: '총괄디렉터', priority: '높음', due_date: addDays(dDayStr, -32) }
      ]
    },
    {
      project_name: `[홍보·등록] ${baseTitle} 사전접수 및 초청`,
      department: '홍보미디어부',
      phase: '실행 및 홍보',
      priority: '높음',
      manager: '홍보팀장',
      start_date: addDays(dDayStr, -45),
      end_date: addDays(dDayStr, -7),
      allocated_budget: is500 ? 2500000 : 1200000,
      subtasks: [
        { title: '메인 포스터·현수막·모바일 초청장 디자인 발주', completed: false, assignee: '디자인팀', priority: '높음', due_date: addDays(dDayStr, -38) },
        { title: 'QR 사전등록 폼 오픈 및 목장별 참석 인원 취합', completed: false, assignee: '등록팀장', priority: '긴급', due_date: addDays(dDayStr, -28) },
        { title: 'D-14 / D-7 / D-1 리마인드 문자·카톡 일괄 발송', completed: false, assignee: '행정실', priority: '보통', due_date: addDays(dDayStr, -14) },
        { title: `집회 교재·명찰·순서지 ${is500 ? '550부' : '230부'} 인쇄 검수`, completed: false, assignee: '홍보팀장', priority: '높음', due_date: addDays(dDayStr, -7) }
      ]
    },
    {
      project_name: `[예배·방송] ${baseTitle} 음향·조명·리허설`,
      department: '예배사역부',
      phase: '실행 및 홍보',
      priority: '긴급',
      manager: '예배방송팀장',
      start_date: addDays(dDayStr, -30),
      end_date: addDays(dDayStr, -1),
      allocated_budget: is500 ? 3500000 : 1500000,
      subtasks: [
        { title: '찬양팀 콘티 확정 및 특송/중보기도 순서 배치', completed: false, assignee: '찬양팀장', priority: '높음', due_date: addDays(dDayStr, -20) },
        { title: '본당 음향·조명·LED 자막·유튜브 송출 장비 점검', completed: false, assignee: '방송실장', priority: '긴급', due_date: addDays(dDayStr, -10) },
        { title: '당일 분 단위 큐시트(Run Sheet) 확정 및 전 팀 배포', completed: false, assignee: '예배방송팀장', priority: '긴급', due_date: addDays(dDayStr, -4) },
        { title: 'D-1 전체 동선·음향·조명 드라이 리허설 완료', completed: false, assignee: '전 분과', priority: '긴급', due_date: addDays(dDayStr, -1) }
      ]
    },
    {
      project_name: `[시설·안전·주차] ${baseTitle} 동선 및 현장통제`,
      department: '시설안전부',
      phase: '본 행사 진행',
      priority: '긴급',
      manager: '안전총괄',
      start_date: addDays(dDayStr, -21),
      end_date: dDayStr,
      allocated_budget: is500 ? 1800000 : 800000,
      subtasks: [
        { title: `${scaleLabel} 입퇴장 동선·비상구·병목구간 안전 시뮬레이션`, completed: false, assignee: '안전총괄', priority: '긴급', due_date: addDays(dDayStr, -14) },
        { title: '임시 주차장 확보·셔틀버스 배차·주차요원 무전기 배정', completed: false, assignee: '주차팀장', priority: '높음', due_date: addDays(dDayStr, -10) },
        { title: '구급함·AED·유아/노약자 전용석 및 안내 배너 설치', completed: false, assignee: '의료안내팀', priority: '높음', due_date: addDays(dDayStr, -2) },
        { title: '당일 본당 좌석·냉난방·화장실 소모품 최종 점검', completed: false, assignee: '시설팀', priority: '긴급', due_date: dDayStr }
      ]
    },
    {
      project_name: `[식사·환대] ${baseTitle} 케이터링·안내데스크`,
      department: '봉사위원회',
      phase: '본 행사 진행',
      priority: '높음',
      manager: '봉사부장',
      start_date: addDays(dDayStr, -14),
      end_date: dDayStr,
      allocated_budget: is500 ? 6000000 : 2500000,
      subtasks: [
        { title: `식사/다과/생수 ${is500 ? '500인분' : '200인분'} 업체 발주 및 위생 확인`, completed: false, assignee: '식당팀장', priority: '긴급', due_date: addDays(dDayStr, -10) },
        { title: 'VIP/새신자 환영 데스크 및 선물 웰컴키트 포장', completed: false, assignee: '새가족팀', priority: '높음', due_date: addDays(dDayStr, -3) },
        { title: '로비 등록 부스(사전/현장 분리) 및 봉사자 조 편성', completed: false, assignee: '봉사부장', priority: '높음', due_date: addDays(dDayStr, -2) },
        { title: '행사 종료 후 쓰레기 분리배출 및 본당 원상복구', completed: false, assignee: '봉사팀', priority: '보통', due_date: dDayStr }
      ]
    },
    {
      project_name: `[결산·사후관리] ${baseTitle} 피드백 및 회계결산`,
      department: '재정관리부',
      phase: '사후 평가 및 결산',
      priority: '보통',
      manager: '회계간사',
      start_date: addDays(dDayStr, 1),
      end_date: addDays(dDayStr, 7),
      allocated_budget: 0,
      subtasks: [
        { title: '새신자·결신자 명단 목장 배정 및 48시간 내 안부 연락', completed: false, assignee: '교구목사', priority: '긴급', due_date: addDays(dDayStr, 2) },
        { title: '영수증 취합 및 회계 원장 지출결의서 최종 결산', completed: false, assignee: '회계간사', priority: '높음', due_date: addDays(dDayStr, 4) },
        { title: '현장 사진/영상 아카이빙 및 성도 감사 나눔 배포', completed: false, assignee: '미디어팀', priority: '보통', due_date: addDays(dDayStr, 5) },
        { title: 'TF 분과별 평가회의(잘된 점·보완점) 및 차기 매뉴얼화', completed: false, assignee: '총괄디렉터', priority: '보통', due_date: addDays(dDayStr, 7) }
      ]
    }
  ];
};

const DEFAULT_RUNSHEET_ITEMS = [
  { id: 'rs1', time: '08:00', duration: '60분', title: '전 분과 스태프 소집 · 무전기 지급 · 아침 기도회', dept: '기획총괄', manager: '총괄디렉터', cue: '무전기 채널 1(총괄) / 2(방송) / 3(주차·안내)', status: '대기' },
  { id: 'rs2', time: '09:00', duration: '30분', title: '본당 음향·조명·자막 체크 및 등록/주차 부스 오픈', dept: '예배·안전', manager: '방송·주차팀', cue: '로비 BGM 송출, 주차요원 6명 외부 배치', status: '대기' },
  { id: 'rs3', time: '09:30', duration: '30분', title: '성도 입장 · QR 출석 체크 · 안내 및 착석 유도', dept: '등록·안내', manager: '봉사부장', cue: '앞자리부터 순차 안내, 유아/노약자석 확보', status: '대기' },
  { id: 'rs4', time: '10:00', duration: '25분', title: '오프닝 영상 및 경배와 찬양', dept: '예배·방송', manager: '찬양팀장', cue: '본당 조명 60% 디밍, 무대 워시 ON, 자막 송출', status: '대기' },
  { id: 'rs5', time: '10:25', duration: '50분', title: '주제 말씀 선포 및 결단 기도회', dept: '예배·방송', manager: '주강사', cue: '강대상 핀마이크 ON, 기도회 시 반주 페이드인', status: '대기' },
  { id: 'rs6', time: '11:15', duration: '15분', title: '축도 · 광고 · 단체 기념촬영 및 퇴장 안내', dept: '기획·안전', manager: '안내팀장', cue: '식당/셔틀 동선 구역별 순차 퇴장 유도', status: '대기' },
  { id: 'rs7', time: '11:30', duration: '60분', title: '애찬(식사) 교제 및 VIP 환영 라운지 운영', dept: '식사·환대', manager: '봉사부장', cue: '배식 라인 2개 운영, 새가족 선물 증정', status: '대기' }
];

const RUNSHEET_STORAGE_KEY = 'erp_ministry_runsheet_v1';

const getMetaMap = () => {
  try {
    return JSON.parse(localStorage.getItem('erp_timeline_meta_v1') || '{}') || {};
  } catch {
    return {};
  }
};
const saveMetaMap = (list) => {
  try {
    const map = {};
    list.forEach(p => {
      map[p.id] = { order_index: p.order_index, dependencies: p.dependencies || [] };
    });
    localStorage.setItem('erp_timeline_meta_v1', JSON.stringify(map));
  } catch (_) {}
};

export default function ErpMinistryTimeline() {
  const [projects, setProjects] = useState([]);
  const [ledgerDeptSpendMap, setLedgerDeptSpendMap] = useState({});
  const [viewMode, setViewMode] = useState('gantt'); // 'gantt' | 'kanban' | 'feed' | 'dday'
  const [scaleDays, setScaleDays] = useState(60);
  const [windowOffsetDays, setWindowOffsetDays] = useState(0);
  const [showMasterModal, setShowMasterModal] = useState(false);
  const [masterForm, setMasterForm] = useState(() => ({
    title: '2027 연합 부흥성회',
    dDay: addDays(getLocalToday(), 45),
    scale: 500
  }));
  const [runsheetItems, setRunsheetItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RUNSHEET_STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (_) {}
    return DEFAULT_RUNSHEET_ITEMS;
  });
  const [newRunItem, setNewRunItem] = useState({ time: '12:00', duration: '30분', title: '', dept: '예배·방송', manager: '', cue: '' });

  const saveRunsheet = useCallback((nextItems) => {
    setRunsheetItems(nextItems);
    try {
      localStorage.setItem(RUNSHEET_STORAGE_KEY, JSON.stringify(nextItems));
    } catch (_) {}
  }, []);
  const [showKpiStrip, setShowKpiStrip] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [showFilterBar, setShowFilterBar] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [mobileGanttMode, setMobileGanttMode] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'cards' : 'split'
  );

  const [filterDept, setFilterDept] = useState('ALL');
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [filterRisk, setFilterRisk] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMsg, setToastMsg] = useState(null);
  const [collapsedPhases, setCollapsedPhases] = useState({});

  const projectsRef = useRef(projects);
  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);

  const [activeDragItem, setActiveDragItem] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const [dragOverItem, setDragOverItem] = useState(null);

  const ganttContainerRef = useRef(null);
  const [ganttDrag, setGanttDrag] = useState(null);

  const [selectedProject, setSelectedProject] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [newSubtask, setNewSubtask] = useState({ title: '', assignee: '', due_date: '', priority: '보통' });
  const [newLogMemo, setNewLogMemo] = useState('');
  const [newLogDate, setNewLogDate] = useState(() => getLocalToday());

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const createInitialForm = useCallback(() => {
    const today = getLocalToday();
    return {
      project_name: '',
      department: '',
      start_date: today,
      end_date: addDays(today, 14),
      manager: '',
      priority: '보통',
      phase: '기획 및 준비',
      allocated_budget: '',
      actual_spent: 0,
      progress: 0,
      dependencies: [],
      order_index: 0,
      subtasks: [
        { id: 1, title: '사역 기본 기획안 수립 및 당회 품의', completed: true, assignee: '담당교역자', priority: '높음', due_date: today },
        { id: 2, title: '예산 및 인력 배정 확정', completed: false, assignee: '행정간사', priority: '보통', due_date: addDays(today, 5) }
      ],
      logs: []
    };
  }, []);

  const [form, setForm] = useState(() => createInitialForm());

  // 1. 사역 로드맵 + 회계원장 부서별 실집행액 동시 로드
  const fetchTimeline = useCallback(async () => {
    if (!supabase) return;
    try {
      const [tlRes, ledgerRes] = await Promise.all([
        supabase.from('erp_ministry_timeline').select('*'),
        supabase.from('erp_financial_ledger').select('department, amount, status, lines')
      ]);

      if (tlRes.data && !tlRes.error) {
        const metaMap = getMetaMap();
        const sanitized = tlRes.data.map((d, i) => {
          const localMeta = metaMap[d.id] || {};
          return {
            ...d,
            code: d.code || `MP-${String(i + 1).padStart(2, '0')}`,
            order_index: d.order_index ?? localMeta.order_index ?? i * 1000,
            dependencies: Array.isArray(d.dependencies) ? d.dependencies : localMeta.dependencies || []
          };
        });
        setProjects(sanitized);
      }

      if (ledgerRes.data && !ledgerRes.error) {
        const deptSpend = {};
        ledgerRes.data.forEach(v => {
          if (v.status === 'CANCELED') return;
          const dept = v.department || '재정부';
          const expAmt = Array.isArray(v.lines)
            ? v.lines.reduce(
                (s, l) => s + (String(l.account_code || '').startsWith('5') ? Number(l.debit) || 0 : 0),
                0
              )
            : Number(v.amount) || 0;
          deptSpend[dept] = (deptSpend[dept] || 0) + expAmt;
        });
        setLedgerDeptSpendMap(deptSpend);
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  // 타 모듈(의결 회의록 / 목양 아카이브)에서 전송된 사역 로드맵 초안 자동 수신
  useEffect(() => {
    const consumeTimelineDraft = () => {
      try {
        const raw = localStorage.getItem('erp_timeline_draft');
        if (!raw) return;
        localStorage.removeItem('erp_timeline_draft');
        const draft = JSON.parse(raw);
        if (!draft) return;

        const base = createInitialForm();
        setForm({
          ...base,
          project_name: draft.project_name || '',
          department: draft.department || '기획위원회',
          start_date: draft.start_date || base.start_date,
          end_date: draft.end_date || base.end_date,
          manager: draft.manager || '',
          priority: draft.priority || '높음',
          phase: draft.phase || '기획 및 준비',
          allocated_budget: draft.allocated_budget || 0,
          subtasks: Array.isArray(draft.subtasks) && draft.subtasks.length > 0 ? draft.subtasks : base.subtasks
        });
        setShowCreateModal(true);
        showToast(`${draft.sourceLabel || '연동 모듈'}에서 사역 WBS 초안을 불러왔습니다.`);
      } catch (_) {}
    };

    consumeTimelineDraft();
    window.addEventListener('storage', consumeTimelineDraft);
    window.addEventListener('focus', consumeTimelineDraft);
    return () => {
      window.removeEventListener('storage', consumeTimelineDraft);
      window.removeEventListener('focus', consumeTimelineDraft);
    };
  }, [createInitialForm, showToast]);

  const dynamicDepartments = useMemo(() => {
    const defaults = ['예배사역부', '청년교구', '교구사역국', '선교위원회', '교육위원회', '재정관리부'];
    const dbDepts = projects.map(p => p.department).filter(Boolean);
    return Array.from(new Set([...defaults, ...dbDepts])).sort();
  }, [projects]);

  const cascadeDependencies = useCallback((projectId, newEndDate, currentProjects) => {
    let updated = [...currentProjects];
    const dependents = updated.filter(p => p.dependencies?.includes(projectId));

    dependents.forEach(dep => {
      const minStartDate = addDays(newEndDate, 1);
      if (new Date(dep.start_date) < new Date(minStartDate)) {
        const duration = diffDays(dep.start_date, dep.end_date);
        const newDepStart = minStartDate;
        const newDepEnd = addDays(newDepStart, duration);
        const index = updated.findIndex(p => p.id === dep.id);
        updated[index] = { ...updated[index], start_date: newDepStart, end_date: newDepEnd };
        updated = cascadeDependencies(dep.id, newDepEnd, updated);
      }
    });
    return updated;
  }, []);

  // ★ DB 동기화 (order_index · dependencies 포함 저장 + 컬럼 미존재 시 자동 폴백 + 로컬 백업)
  const syncProjectsToDB = async (updatedProjects) => {
    saveMetaMap(projectsRef.current);
    if (!supabase) return;
    try {
      for (const p of updatedProjects) {
        const coreFields = {
          start_date: p.start_date,
          end_date: p.end_date,
          phase: p.phase,
          progress: p.progress,
          allocated_budget: Number(p.allocated_budget) || 0,
          actual_spent: Number(p.actual_spent) || 0,
          manager: p.manager,
          priority: p.priority
        };
        const { error } = await supabase
          .from('erp_ministry_timeline')
          .update({
            ...coreFields,
            order_index: p.order_index ?? 0,
            dependencies: Array.isArray(p.dependencies) ? p.dependencies : []
          })
          .eq('id', p.id);

        if (error && error.code === 'PGRST204') {
          await supabase.from('erp_ministry_timeline').update(coreFields).eq('id', p.id);
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!ganttDrag || !ganttContainerRef.current) return;
      const rect = ganttContainerRef.current.getBoundingClientRect();
      const trackWidth = Math.max(300, rect.width);
      const pxPerDay = trackWidth / scaleDays;
      const shiftDays = Math.round((e.clientX - ganttDrag.startX) / pxPerDay);
      if (shiftDays === 0) return;

      setProjects(prev => {
        const newProjects = [...prev];
        const idx = newProjects.findIndex(p => p.id === ganttDrag.id);
        if (idx === -1) return prev;

        const target = { ...newProjects[idx] };
        if (ganttDrag.mode === 'move') {
          target.start_date = addDays(ganttDrag.origStart, shiftDays);
          target.end_date = addDays(ganttDrag.origEnd, shiftDays);
        } else if (ganttDrag.mode === 'left') {
          const newStart = addDays(ganttDrag.origStart, shiftDays);
          if (new Date(newStart) <= new Date(target.end_date)) target.start_date = newStart;
        } else if (ganttDrag.mode === 'right') {
          const newEnd = addDays(ganttDrag.origEnd, shiftDays);
          if (new Date(newEnd) >= new Date(target.start_date)) target.end_date = newEnd;
        }

        newProjects[idx] = target;
        return cascadeDependencies(target.id, target.end_date, newProjects);
      });
    };

    const handleMouseUp = () => {
      if (ganttDrag) {
        syncProjectsToDB(projectsRef.current);
        setGanttDrag(null);
        showToast('타임라인 일정이 저장되었습니다.');
      }
    };

    if (ganttDrag) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = 'none';
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
    };
  }, [ganttDrag, scaleDays, cascadeDependencies, showToast]);

  const handleApplyWbsPreset = (preset) => {
    const baseStart = form.start_date || getLocalToday();
    const generatedSubtasks = preset.subtasks.map((st, idx) => ({
      id: Date.now() + idx,
      title: st.title,
      completed: st.completed,
      assignee: st.assignee,
      priority: st.priority,
      due_date: addDays(baseStart, st.offsetDays)
    }));

    setForm(prev => ({
      ...prev,
      project_name: preset.project_name,
      department: preset.department,
      priority: preset.priority,
      phase: preset.phase,
      allocated_budget: preset.allocated_budget,
      end_date: addDays(baseStart, preset.durationDays),
      subtasks: generatedSubtasks
    }));
    showToast(`[${preset.label}] 표준 WBS 과업 및 예산 템플릿이 적용되었습니다.`);
  };

  const handleAddProject = async (e) => {
    e.preventDefault();
    if (!form.project_name.trim()) return alert('사역 프로젝트명을 입력해주세요.');
    if (!form.department.trim()) return alert('사역 주관 부서를 입력해주세요.');

    const maxOrder = projects.length > 0 ? Math.max(...projects.map(p => p.order_index || 0)) : 0;
    const progress =
      form.subtasks.length > 0
        ? Math.round((form.subtasks.filter(s => s.completed).length / form.subtasks.length) * 100)
        : 0;
    const generatedId = `proj_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const deps = (form.dependencies || []).filter(Boolean);

    const dbPayload = {
      id: generatedId,
      project_name: form.project_name.trim(),
      department: form.department.trim(),
      start_date: form.start_date,
      end_date: form.end_date,
      manager: form.manager.trim(),
      priority: form.priority,
      phase: form.phase,
      allocated_budget: Number(form.allocated_budget) || 0,
      actual_spent: Number(form.actual_spent) || 0,
      progress,
      status: progress === 100 ? '완료' : '진행중',
      subtasks: form.subtasks,
      logs: [{ id: Date.now(), date: getLocalToday(), memo: '사역 프로젝트 최초 수립' }]
    };

    if (supabase) {
      const { error } = await supabase.from('erp_ministry_timeline').insert([
        { ...dbPayload, order_index: maxOrder + 1000, dependencies: deps }
      ]);
      if (error) {
        if (error.code === 'PGRST204') {
          const { error: fallbackErr } = await supabase.from('erp_ministry_timeline').insert([dbPayload]);
          if (fallbackErr) return alert(`저장 실패: ${fallbackErr.message}`);
        } else {
          return alert(`저장 실패: ${error.message}`);
        }
      }
    }

    const uiPayload = {
      ...dbPayload,
      code: `MP-${String(projects.length + 1).padStart(2, '0')}`,
      order_index: maxOrder + 1000,
      dependencies: deps
    };

    const nextList = [...projects, uiPayload];
    setProjects(nextList);
    saveMetaMap(nextList);
    setShowCreateModal(false);
    setForm(createInitialForm());
    showToast('새로운 사역 프로젝트가 수립되었습니다.');
  };

  // ★ 200~500명 대형 집회 6개 분과 마스터 WBS 일괄 생성 (D-Day 역산)
  const handleGenerateMasterPlan = async (e) => {
    e.preventDefault();
    if (!masterForm.title.trim() || !masterForm.dDay) return alert('행사명과 목표 행사일(D-Day)을 입력해주세요.');
    const blueprint = buildLargeEventMasterPlan(masterForm.title, masterForm.dDay, masterForm.scale);
    const maxOrder = projects.length > 0 ? Math.max(...projects.map(p => p.order_index || 0)) : 0;
    const baseCount = projects.length;
    const createdList = [];
    let prevId = null;

    for (let i = 0; i < blueprint.length; i++) {
      const bp = blueprint[i];
      const generatedId = `proj_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 4)}`;
      const deps = prevId && i < 4 ? [prevId] : [];
      const subtasksWithId = bp.subtasks.map((st, sIdx) => ({ ...st, id: Date.now() + i * 100 + sIdx }));
      const dbPayload = {
        id: generatedId,
        project_name: bp.project_name,
        department: bp.department,
        start_date: bp.start_date,
        end_date: bp.end_date,
        manager: bp.manager,
        priority: bp.priority,
        phase: bp.phase,
        allocated_budget: bp.allocated_budget,
        actual_spent: 0,
        progress: 0,
        status: '진행중',
        subtasks: subtasksWithId,
        logs: [{ id: Date.now() + i, date: getLocalToday(), memo: `${masterForm.scale}명 규모 마스터 플랜 자동 수립 (D-Day: ${masterForm.dDay})` }]
      };

      if (supabase) {
        const { error } = await supabase.from('erp_ministry_timeline').insert([
          { ...dbPayload, order_index: maxOrder + (i + 1) * 1000, dependencies: deps }
        ]);
        if (error && error.code === 'PGRST204') {
          await supabase.from('erp_ministry_timeline').insert([dbPayload]);
        }
      }

      createdList.push({
        ...dbPayload,
        code: `MP-${String(baseCount + i + 1).padStart(2, '0')}`,
        order_index: maxOrder + (i + 1) * 1000,
        dependencies: deps
      });
      prevId = generatedId;
    }

    const nextList = [...projects, ...createdList];
    setProjects(nextList);
    saveMetaMap(nextList);
    setShowMasterModal(false);
    setWindowOffsetDays(0);
    showToast(`[${masterForm.title}] ${masterForm.scale}명 규모 6개 분과 WBS(총 24개 과업)가 자동 생성되었습니다.`);
  };

  // ★ 타 모듈 연동: 프로젝트 예산 -> 회계재정 지출 전표 기장 요청
  const handleRequestExpenseVoucher = (proj) => {
    const amt = Number(proj.actual_spent || proj.allocated_budget || 0);
    const draft = {
      sourceLabel: `사역로드맵(${proj.code})`,
      voucher_type: '지출결의서',
      transaction_date: getLocalToday(),
      department: proj.department || '재정부',
      manager: proj.manager || '회계간사',
      description: `[사역집행 ${proj.code}] ${proj.project_name}`,
      proof_type: '전자세금계산서',
      debit_code: '50400',
      credit_code: '10300',
      amount: amt
    };
    try {
      localStorage.setItem('erp_voucher_draft', JSON.stringify(draft));
      window.dispatchEvent(new Event('storage'));
    } catch (_) {}
    showToast('회계재정 원장 전표 초안으로 전송되었습니다. 회계재정 탭에서 바로 기장하세요.');
  };

  const handleDuplicateProject = (proj) => {
    const today = getLocalToday();
    setForm({
      project_name: `[복사] ${proj.project_name}`,
      department: proj.department || '',
      start_date: proj.start_date || today,
      end_date: proj.end_date || addDays(today, 14),
      manager: proj.manager || '',
      priority: proj.priority || '보통',
      phase: '기획 및 준비',
      allocated_budget: proj.allocated_budget || 0,
      actual_spent: 0,
      progress: 0,
      dependencies: [],
      order_index: 0,
      subtasks: (proj.subtasks || []).map((st, idx) => ({ ...st, id: Date.now() + idx, completed: false })),
      logs: []
    });
    setSelectedProject(null);
    setShowCreateModal(true);
  };

  const handleUpdateProjectFields = async (id, patch) => {
    const nextList = projects.map(p => (p.id === id ? { ...p, ...patch } : p));
    setProjects(nextList);
    saveMetaMap(nextList);
    if (selectedProject?.id === id) {
      setSelectedProject(prev => ({ ...prev, ...patch }));
    }
    if (supabase) {
      const dbPatch = { ...patch };
      delete dbPatch.code;
      if (Object.keys(dbPatch).length > 0) {
        const { error } = await supabase.from('erp_ministry_timeline').update(dbPatch).eq('id', id);
        if (error && error.code === 'PGRST204') {
          delete dbPatch.dependencies;
          delete dbPatch.order_index;
          if (Object.keys(dbPatch).length > 0) {
            await supabase.from('erp_ministry_timeline').update(dbPatch).eq('id', id);
          }
        }
      }
    }
  };

  const handleUpdatePhase = async (id, nextPhase) => {
    await handleUpdateProjectFields(id, { phase: nextPhase });
    showToast(`공정 단계가 [${nextPhase}](으)로 변경되었습니다.`);
  };

  const onDragStart = (e, projectId) => {
    e.dataTransfer.setData('text/plain', projectId);
    e.dataTransfer.effectAllowed = 'move';
    setActiveDragItem(projectId);
  };
  const onDragEnd = () => {
    setActiveDragItem(null);
    setDragOverColumn(null);
  };
  const onDragOverPhase = (e, phaseName) => {
    e.preventDefault();
    if (dragOverColumn !== phaseName) setDragOverColumn(phaseName);
  };
  const onDragOverItem = (e, projectId) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverItem(projectId);
  };

  const onDrop = async (e, phaseName) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData('text/plain') || activeDragItem;
    setDragOverColumn(null);
    setDragOverItem(null);
    setActiveDragItem(null);
    if (!draggedId) return;

    setProjects(prev => {
      let updated = [...prev];
      const draggedIdx = updated.findIndex(p => p.id === draggedId);
      if (draggedIdx === -1) return prev;
      const draggedProject = { ...updated[draggedIdx], phase: phaseName };

      let phaseList = updated
        .filter(p => p.phase === phaseName && p.id !== draggedId)
        .sort((a, b) => a.order_index - b.order_index);
      let newOrderIndex = draggedProject.order_index;

      if (dragOverItem) {
        const dropTargetIdx = phaseList.findIndex(p => p.id === dragOverItem);
        if (dropTargetIdx === 0) newOrderIndex = phaseList[0].order_index - 1000;
        else if (dropTargetIdx > 0) {
          newOrderIndex = (phaseList[dropTargetIdx - 1].order_index + phaseList[dropTargetIdx].order_index) / 2;
        }
      } else {
        newOrderIndex = phaseList.length > 0 ? phaseList[phaseList.length - 1].order_index + 1000 : 1000;
      }

      draggedProject.order_index = newOrderIndex;
      updated[draggedIdx] = draggedProject;
      const sorted = updated.sort((a, b) => a.order_index - b.order_index);
      saveMetaMap(sorted);
      syncProjectsToDB([draggedProject]);
      return sorted;
    });
  };

  const handleToggleSubtask = async (projectId, subtaskId) => {
    const target = projects.find(p => p.id === projectId);
    if (!target) return;
    const updatedSubtasks = (target.subtasks || []).map(s =>
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    );
    const completedCount = updatedSubtasks.filter(s => s.completed).length;
    const autoProgress =
      updatedSubtasks.length > 0 ? Math.round((completedCount / updatedSubtasks.length) * 100) : target.progress;

    const updatedProject = {
      ...target,
      subtasks: updatedSubtasks,
      progress: autoProgress,
      status: autoProgress === 100 ? '완료' : '진행중'
    };
    setProjects(prev => prev.map(p => (p.id === projectId ? updatedProject : p)));
    if (selectedProject?.id === projectId) setSelectedProject(updatedProject);

    if (supabase) {
      await supabase
        .from('erp_ministry_timeline')
        .update({ subtasks: updatedSubtasks, progress: autoProgress, status: updatedProject.status })
        .eq('id', projectId);
    }
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtask.title.trim() || !selectedProject) return;
    const newItem = { id: Date.now(), ...newSubtask, completed: false };
    const updatedSubtasks = [...(selectedProject.subtasks || []), newItem];
    const autoProgress = Math.round((updatedSubtasks.filter(s => s.completed).length / updatedSubtasks.length) * 100);

    const updatedProject = {
      ...selectedProject,
      subtasks: updatedSubtasks,
      progress: autoProgress,
      status: autoProgress === 100 ? '완료' : '진행중'
    };
    setSelectedProject(updatedProject);
    setProjects(prev => prev.map(p => (p.id === selectedProject.id ? updatedProject : p)));
    setNewSubtask({ title: '', assignee: '', due_date: '', priority: '보통' });

    if (supabase) {
      await supabase
        .from('erp_ministry_timeline')
        .update({ subtasks: updatedSubtasks, progress: autoProgress, status: updatedProject.status })
        .eq('id', selectedProject.id);
    }
  };

  const handleDeleteSubtask = async (subtaskId) => {
    if (!selectedProject) return;
    const updatedSubtasks = (selectedProject.subtasks || []).filter(s => s.id !== subtaskId);
    const autoProgress =
      updatedSubtasks.length > 0
        ? Math.round((updatedSubtasks.filter(s => s.completed).length / updatedSubtasks.length) * 100)
        : 0;

    const updatedProject = {
      ...selectedProject,
      subtasks: updatedSubtasks,
      progress: autoProgress,
      status: autoProgress === 100 ? '완료' : '진행중'
    };
    setSelectedProject(updatedProject);
    setProjects(prev => prev.map(p => (p.id === selectedProject.id ? updatedProject : p)));

    if (supabase) {
      await supabase
        .from('erp_ministry_timeline')
        .update({ subtasks: updatedSubtasks, progress: autoProgress, status: updatedProject.status })
        .eq('id', selectedProject.id);
    }
  };

  const handleAddLog = async (e) => {
    e.preventDefault();
    if (!newLogMemo.trim() || !selectedProject) return;
    const updatedProject = {
      ...selectedProject,
      logs: [{ id: Date.now(), date: newLogDate, memo: newLogMemo.trim() }, ...(selectedProject.logs || [])]
    };
    setSelectedProject(updatedProject);
    setProjects(prev => prev.map(p => (p.id === selectedProject.id ? updatedProject : p)));
    setNewLogMemo('');
    if (supabase) {
      await supabase.from('erp_ministry_timeline').update({ logs: updatedProject.logs }).eq('id', selectedProject.id);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('해당 사역 프로젝트를 영구 삭제하시겠습니까?')) return;
    if (supabase) await supabase.from('erp_ministry_timeline').delete().eq('id', id);
    const nextList = projects
      .filter(p => p.id !== id)
      .map(p => ({ ...p, dependencies: p.dependencies?.filter(dep => dep !== id) }));
    setProjects(nextList);
    saveMetaMap(nextList);
    if (selectedProject?.id === id) setSelectedProject(null);
    showToast('사역 프로젝트가 삭제되었습니다.');
  };

  const metrics = useMemo(() => {
    const total = projects.length;
    const completed = projects.filter(p => p.progress === 100).length;
    const avgProgress =
      total > 0 ? Math.round(projects.reduce((a, b) => a + (Number(b.progress) || 0), 0) / total) : 0;

    let overdueCount = 0;
    let urgentCount = 0;
    let totalSubtasks = 0;
    let completedSubtasks = 0;

    projects.forEach(p => {
      const d = calculateDDay(p.end_date, p.progress);
      if (d.isOverdue) overdueCount++;
      else if (d.isUrgent) urgentCount++;

      const subs = p.subtasks || [];
      totalSubtasks += subs.length;
      completedSubtasks += subs.filter(s => s.completed).length;
    });

    const totalBudget = projects.reduce((acc, cur) => acc + (Number(cur.allocated_budget) || 0), 0);
    const totalSpent = projects.reduce((acc, cur) => acc + (Number(cur.actual_spent) || 0), 0);
    const burnRate = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;

    return {
      total,
      completed,
      inProgress: total - completed,
      avgProgress,
      overdueCount,
      urgentCount,
      totalBudget,
      totalSpent,
      burnRate,
      totalSubtasks,
      completedSubtasks
    };
  }, [projects]);

  const handleCopyRapportSummary = () => {
    const todayStr = getLocalToday();
    const lines = [
      `[사역 본부 공정 & 예산 보고서] (${todayStr} 기준)`,
      `• 전체 사역: 총 ${metrics.total}건 (완료 ${metrics.completed}건 / 진행 ${metrics.inProgress}건 / 평균 진척률 ${metrics.avgProgress}%)`,
      `• 일정 리스크: 지연 ${metrics.overdueCount}건 / 임박(D-5 이내) ${metrics.urgentCount}건`,
      `• 총 배정 예산: ₩${metrics.totalBudget.toLocaleString()} (실집행: ₩${metrics.totalSpent.toLocaleString()} / 집행률 ${metrics.burnRate}%)`,
      ``,
      `[단계별 주요 사역 현황]`
    ];

    PHASES.forEach(ph => {
      const list = projects.filter(p => p.phase === ph);
      if (list.length > 0) {
        lines.push(`\n[${ph}] (${list.length}건)`);
        list.forEach(p => {
          const dday = calculateDDay(p.end_date, p.progress);
          lines.push(`- [${p.code}] ${p.project_name} (${p.department}/${p.manager || '미지정'}) : 진척 ${p.progress}% | ${dday.text}`);
        });
      }
    });

    navigator.clipboard?.writeText?.(lines.join('\n'));
    showToast('당회/목회 브리핑 보고서가 클립보드에 복사되었습니다.');
  };

  const filteredProjects = useMemo(() => {
    return projects
      .filter(p => {
        const matchesSearch =
          !searchTerm ||
          p.project_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.manager?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.code?.toLowerCase().includes(searchTerm.toLowerCase());

        const dday = calculateDDay(p.end_date, p.progress);
        const matchesRisk =
          filterRisk === 'ALL' ||
          (filterRisk === 'OVERDUE' && dday.isOverdue) ||
          (filterRisk === 'URGENT' && dday.isUrgent);

        return (
          (filterDept === 'ALL' || p.department === filterDept) &&
          (filterPriority === 'ALL' || p.priority === filterPriority) &&
          matchesRisk &&
          matchesSearch
        );
      })
      .sort((a, b) => a.order_index - b.order_index);
  }, [projects, filterDept, filterPriority, filterRisk, searchTerm]);

  const exportTimelineCSV = useCallback(() => {
    if (filteredProjects.length === 0) return alert('내보낼 프로젝트 내역이 없습니다.');
    const headers = ['코드', '사역프로젝트명', '주관부서', '공정단계', '우선순위', '책임자', '시작일', '종료일', 'D-Day', '공정률(%)', '배정예산', '실집행액', 'WBS달성'];
    const rows = filteredProjects.map(p => {
      const dday = calculateDDay(p.end_date, p.progress);
      const subs = p.subtasks || [];
      return [
        p.code,
        `"${(p.project_name || '').replace(/"/g, '""')}"`,
        `"${(p.department || '').replace(/"/g, '""')}"`,
        p.phase,
        p.priority || '보통',
        `"${(p.manager || '미지정').replace(/"/g, '""')}"`,
        p.start_date,
        p.end_date,
        dday.text,
        `${p.progress}%`,
        p.allocated_budget || 0,
        p.actual_spent || 0,
        `${subs.filter(s => s.completed).length}/${subs.length}`
      ];
    });
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `사역로드맵_WBS공정표_${getLocalToday()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredProjects]);

  const ganttScale = useMemo(() => {
    const days = [];
    const baseDate = new Date();
    baseDate.setHours(0, 0, 0, 0);
    baseDate.setDate(baseDate.getDate() - 10 + windowOffsetDays);
    const todayIso = getLocalToday();

    for (let i = 0; i < scaleDays; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      const str = d.toISOString().split('T')[0];
      days.push({
        dateStr: str,
        dayNum: d.getDate(),
        month: d.getMonth() + 1,
        year: d.getFullYear(),
        shortMonth: d.toLocaleString('en-US', { month: 'short' }),
        isWeekend: d.getDay() === 0 || d.getDay() === 6,
        isToday: str === todayIso
      });
    }
    return days;
  }, [scaleDays, windowOffsetDays]);

  const timelineMonthSegments = useMemo(() => {
    const map = new Map();
    ganttScale.forEach(d => {
      const key = `${d.year}-${d.month}`;
      if (!map.has(key)) {
        map.set(key, { key, year: d.year, month: d.month, shortMonth: d.shortMonth, count: 0 });
      }
      map.get(key).count += 1;
    });
    return Array.from(map.values()).map(seg => ({
      ...seg,
      widthPercent: (seg.count / ganttScale.length) * 100
    }));
  }, [ganttScale]);

  const todayLineLeftPercent = useMemo(() => {
    const idx = ganttScale.findIndex(d => d.isToday);
    if (idx === -1) return null;
    return ((idx + 0.5) / ganttScale.length) * 100;
  }, [ganttScale]);

  const getGanttBarStyle = (startStr, endStr) => {
    if (!startStr || !endStr || ganttScale.length === 0) return { left: '0%', width: '8%' };
    const gridStart = new Date(ganttScale[0].dateStr).getTime();
    const gridEnd = new Date(ganttScale[ganttScale.length - 1].dateStr).getTime();
    const totalDuration = Math.max(86400000, gridEnd - gridStart);

    const sTime = new Date(startStr).getTime();
    const eTime = new Date(endStr).getTime();

    const leftPercent = Math.max(0, Math.min(96, ((sTime - gridStart) / totalDuration) * 100));
    const rightPercent = Math.max(leftPercent + 3, Math.min(100, ((eTime - gridStart) / totalDuration) * 100));
    return { left: `${leftPercent}%`, width: `${Math.max(3.5, rightPercent - leftPercent)}%` };
  };

  const togglePhaseCollapse = (ph) => {
    setCollapsedPhases(prev => ({ ...prev, [ph]: !prev[ph] }));
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#FAFAFA] border border-zinc-200/90 rounded-2xl overflow-hidden font-sans text-zinc-900 text-[12px] shadow-[0_1px_3px_rgba(0,0,0,0.03)] select-none relative">
      {toastMsg && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[500] px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold shadow-2xl border border-white/15 flex items-center gap-2 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. 모바일 최적화 초슬림 헤더 */}
      <div className="px-3 sm:px-6 py-2 sm:py-3 border-b border-zinc-200/90 flex flex-col gap-2 bg-white shrink-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-zinc-900 text-white font-mono text-[9.5px] sm:text-[10px] font-black tracking-wider shrink-0">
              WBS
            </span>
            <span className="text-zinc-900 font-black text-[13px] sm:text-[14px] truncate">사역 로드맵 &amp; 공정 관제</span>
            <span className="hidden md:inline text-[11px] font-mono text-zinc-400">
              ({metrics.avgProgress}% · {metrics.total}건)
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowKpiStrip(v => !v)}
              className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                showKpiStrip ? 'bg-zinc-900 text-white border-zinc-900' : 'border-zinc-200 bg-white text-zinc-600'
              }`}
            >
              지표 {showKpiStrip ? '접기' : '보기'}
            </button>
            <button
              type="button"
              onClick={() => setShowFilterBar(v => !v)}
              className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                showFilterBar ? 'bg-zinc-900 text-white border-zinc-900' : 'border-zinc-200 bg-white text-zinc-600'
              }`}
            >
              필터
            </button>
            <button
              type="button"
              onClick={exportTimelineCSV}
              className="hidden sm:flex px-2.5 py-1 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 font-bold text-[11px] items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <SvgDownload /> <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleCopyRapportSummary}
              className="hidden sm:flex px-2.5 py-1 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 font-bold text-[11px] items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <SvgCopy /> <span>브리핑</span>
            </button>
            <button
              type="button"
              onClick={() => setShowMasterModal(true)}
              className="px-2.5 py-1 sm:py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-lg sm:rounded-xl text-[10.5px] sm:text-[11px] shadow-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              title="200~500명 대형 집회 6개 분과 WBS 자동 생성"
            >
              <span>대형집회 마스터</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(createInitialForm());
                setShowCreateModal(true);
              }}
              className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white font-black rounded-lg sm:rounded-xl text-[11px] sm:text-[11.5px] shadow-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <SvgPlus /> <span>신규</span>
            </button>
          </div>
        </div>

        {/* 뷰 스위처 1행 컴팩트 바 */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-1 sm:flex-initial bg-zinc-100 p-0.5 rounded-xl border border-zinc-200/80 text-[11px] font-bold overflow-x-auto hide-scrollbar">
            {[
              { id: 'gantt', label: '타임라인' },
              { id: 'kanban', label: '칸반' },
              { id: 'feed', label: 'WBS' },
              { id: 'dday', label: 'D-Day' },
              { id: 'runsheet', label: '당일 큐시트' }
            ].map(v => (
              <button
                key={v.id}
                type="button"
                onClick={() => setViewMode(v.id)}
                className={`flex-1 sm:flex-initial px-2.5 sm:px-3 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === v.id ? 'bg-white text-zinc-950 shadow-2xs font-black' : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          {viewMode === 'gantt' && (
            <button
              type="button"
              onClick={() => setMobileGanttMode(prev => (prev === 'cards' ? 'split' : 'cards'))}
              className="sm:hidden px-2.5 py-1 rounded-lg border border-zinc-300 bg-white text-zinc-800 font-bold text-[10.5px] cursor-pointer whitespace-nowrap shrink-0"
            >
              {mobileGanttMode === 'cards' ? '차트 보기' : '카드 보기'}
            </button>
          )}
        </div>
      </div>

      {/* 2. 4대 KPI 요약 스트립 */}
      {showKpiStrip && (
        <div className="px-4 sm:px-6 py-2.5 bg-white border-b border-zinc-200/80 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 shrink-0">
          <div className="p-3 rounded-xl border border-zinc-200/80 bg-[#FAFAFA] flex flex-col justify-between">
            <div className="flex justify-between items-center text-[10px] font-bold text-zinc-400 uppercase font-mono whitespace-nowrap tabular-nums">
              <span>VELOCITY / 공정률</span>
              <span className="text-zinc-900 font-black">{metrics.completed}/{metrics.total} 완료</span>
            </div>
            <div className="flex items-baseline justify-between mt-1 whitespace-nowrap tabular-nums">
              <span className="text-lg sm:text-xl font-black text-zinc-900 font-mono">{metrics.avgProgress}%</span>
              <span className="text-[10.5px] font-bold text-emerald-600">진행 {metrics.inProgress}건</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden mt-1.5">
              <div className="h-full bg-zinc-900 transition-all duration-500" style={{ width: `${metrics.avgProgress}%` }} />
            </div>
          </div>

          <div
            onClick={() => setFilterRisk(prev => (prev === 'ALL' ? 'OVERDUE' : prev === 'OVERDUE' ? 'URGENT' : 'ALL'))}
            className="p-3 rounded-xl border border-zinc-200/80 bg-[#FAFAFA] hover:border-zinc-400 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="flex justify-between items-center text-[10px] font-bold text-zinc-400 uppercase font-mono whitespace-nowrap">
              <span>SCHEDULE RISK</span>
              <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-zinc-200 text-zinc-700 font-sans font-bold">
                {filterRisk === 'ALL' ? '전체보기' : filterRisk === 'OVERDUE' ? '지연필터' : '임박필터'}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1 whitespace-nowrap tabular-nums">
              <span className="text-lg sm:text-xl font-black text-rose-600 font-mono">지연 {metrics.overdueCount}</span>
              <span className="text-xs font-bold text-zinc-300">/</span>
              <span className="text-sm sm:text-base font-black text-amber-600 font-mono">임박 {metrics.urgentCount}</span>
            </div>
            <span className="text-[10px] font-bold text-zinc-400 mt-1 block truncate">클릭하여 리스크 사역 필터링</span>
          </div>

          <div className="p-3 rounded-xl border border-zinc-200/80 bg-[#FAFAFA] flex flex-col justify-between">
            <div className="flex justify-between items-center text-[10px] font-bold text-zinc-400 uppercase font-mono whitespace-nowrap tabular-nums">
              <span>BUDGET RAPPORT</span>
              <span className="text-indigo-600 font-black">집행 {metrics.burnRate}%</span>
            </div>
            <div className="mt-1 truncate whitespace-nowrap tabular-nums">
              <span className="text-sm sm:text-base font-black text-zinc-900 font-mono">₩{metrics.totalBudget.toLocaleString()}</span>
            </div>
            <span className="text-[10px] font-mono text-zinc-500 mt-1 block truncate tabular-nums">
              실집행: ₩{metrics.totalSpent.toLocaleString()}
            </span>
          </div>

          <div className="p-3 rounded-xl border border-zinc-200/80 bg-[#FAFAFA] flex flex-col justify-between">
            <div className="flex justify-between items-center text-[10px] font-bold text-zinc-400 uppercase font-mono whitespace-nowrap tabular-nums">
              <span>WBS SUBTASKS</span>
              <span className="text-emerald-600 font-black">
                {metrics.totalSubtasks > 0 ? Math.round((metrics.completedSubtasks / metrics.totalSubtasks) * 100) : 0}%
              </span>
            </div>
            <div className="flex items-baseline justify-between mt-1 whitespace-nowrap tabular-nums">
              <span className="text-lg sm:text-xl font-black text-zinc-900 font-mono">
                {metrics.completedSubtasks} <span className="text-xs font-normal text-zinc-400">/ {metrics.totalSubtasks}</span>
              </span>
              <span className="text-[10.5px] font-bold text-zinc-500">세부 과업</span>
            </div>
            <span className="text-[10px] font-bold text-zinc-400 mt-1 block truncate">체크리스트 완료 시 공정률 자동 반영</span>
          </div>
        </div>
      )}

      {/* 3. 필터 바 (모바일 토글형으로 공간 절약) */}
      {showFilterBar && (
      <div className="px-3 sm:px-6 py-2 bg-zinc-50 border-b border-zinc-200/90 flex flex-wrap justify-between items-center gap-2 shrink-0 text-[11.5px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            value={filterDept}
            onChange={e => setFilterDept(e.target.value)}
            className="border border-zinc-200 bg-white px-2.5 py-1 rounded-lg font-bold text-zinc-700 outline-none cursor-pointer shadow-2xs whitespace-nowrap"
          >
            <option value="ALL">전체 부서</option>
            {dynamicDepartments.map(d => <option key={d} value={d}>{d}</option>)}
          </select>

          <select
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}
            className="border border-zinc-200 bg-white px-2.5 py-1 rounded-lg font-bold text-zinc-700 outline-none cursor-pointer shadow-2xs whitespace-nowrap"
          >
            <option value="ALL">전체 우선순위</option>
            <option value="긴급">긴급 (Critical)</option>
            <option value="높음">높음 (High)</option>
            <option value="보통">보통 (Normal)</option>
          </select>

          {viewMode === 'gantt' && (
            <div className="flex items-center bg-zinc-200/70 p-0.5 rounded-lg text-[10.5px] font-bold">
              {[
                { d: 30, label: '30일' },
                { d: 60, label: '60일' },
                { d: 90, label: '90일' }
              ].map(s => (
                <button
                  key={s.d}
                  type="button"
                  onClick={() => setScaleDays(s.d)}
                  className={`px-2 py-0.5 rounded-md cursor-pointer transition-all whitespace-nowrap ${
                    scaleDays === s.d ? 'bg-white text-zinc-950 font-black shadow-2xs' : 'text-zinc-600'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
          {viewMode === 'gantt' && (
            <div className="flex items-center bg-white border border-zinc-200 rounded-lg p-0.5 text-[10.5px] font-bold shadow-2xs">
              <button
                type="button"
                onClick={() => setWindowOffsetDays(d => d - 15)}
                className="px-2 py-0.5 rounded hover:bg-zinc-100 text-zinc-600 cursor-pointer"
                title="15일 이전으로 이동"
              >
                ◀ 이전
              </button>
              <button
                type="button"
                onClick={() => setWindowOffsetDays(0)}
                className="px-2 py-0.5 rounded hover:bg-zinc-100 text-zinc-900 font-black cursor-pointer"
              >
                오늘
              </button>
              <button
                type="button"
                onClick={() => setWindowOffsetDays(d => d + 15)}
                className="px-2 py-0.5 rounded hover:bg-zinc-100 text-zinc-600 cursor-pointer"
                title="15일 다음으로 이동"
              >
                다음 ▶
              </button>
            </div>
          )}


        </div>

        <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-[160px]">
          <span className="absolute left-2.5 top-2 text-zinc-400 pointer-events-none"><SvgSearch /></span>
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="사역명, 코드(MP-01), 책임자..."
            className="w-full pl-8 pr-6 py-1 border border-zinc-200 bg-white rounded-lg outline-none focus:border-zinc-900 font-bold text-zinc-800 placeholder:text-zinc-400 select-text shadow-2xs"
          />
          {searchTerm && (
            <button type="button" onClick={() => setSearchTerm('')} className="absolute right-2 top-1 text-[10px] text-zinc-400 hover:text-zinc-800 cursor-pointer">
              ✕
            </button>
          )}
        </div>
      </div>
      )}

      {/* 4-A. [메인 뷰 1] 타임라인 */}
      {viewMode === 'gantt' && (
        <div className="flex-1 overflow-x-auto overflow-y-auto overscroll-contain bg-white relative hide-scrollbar">
          {mobileGanttMode === 'cards' ? (
            <div className="sm:hidden p-3 space-y-4 pb-20">
              {PHASES.map(phaseName => {
                const phaseProjects = filteredProjects.filter(p => p.phase === phaseName);
                const theme = PHASE_THEMES[phaseName];
                return (
                  <div key={phaseName} className="space-y-2">
                    <div className="flex items-center justify-between px-1 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${theme.dot}`} />
                        <span className="font-black text-xs text-zinc-900">{phaseName}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border tabular-nums ${theme.badge}`}>
                        {phaseProjects.length}건
                      </span>
                    </div>

                    {phaseProjects.length === 0 ? (
                      <div className="p-3 rounded-xl border border-dashed border-zinc-200 text-center text-zinc-400 text-[11px]">
                        등록된 사역 없음
                      </div>
                    ) : (
                      phaseProjects.map(p => {
                        const dday = calculateDDay(p.end_date, p.progress);
                        return (
                          <div
                            key={p.id}
                            onClick={() => setSelectedProject(p)}
                            className={`p-3.5 rounded-xl bg-white border border-zinc-200 border-l-4 ${theme.accentBorder} shadow-2xs space-y-2`}
                          >
                            <div className="flex justify-between items-start gap-2 whitespace-nowrap">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-[10px] font-black text-zinc-400">{p.code}</span>
                                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-zinc-100 text-zinc-600">{p.department}</span>
                                </div>
                                <h4 className="font-black text-[13.5px] text-zinc-900 truncate mt-0.5">{p.project_name}</h4>
                              </div>
                              <span className={`px-2 py-0.5 rounded-md font-mono text-[10px] border shrink-0 tabular-nums ${dday.badgeClass}`}>
                                {dday.text}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 whitespace-nowrap tabular-nums">
                              <span>{p.start_date.slice(5)} ~ {p.end_date.slice(5)}</span>
                              <span className="font-sans font-bold text-zinc-700">담당: {p.manager || '미지정'}</span>
                            </div>

                            <div className="w-full h-5 rounded-full border p-0.5 flex items-center relative overflow-hidden bg-zinc-50 border-zinc-200">
                              <div className={`h-full rounded-full transition-all ${theme.bar}`} style={{ width: `${Math.max(12, p.progress)}%` }} />
                              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-black text-zinc-800 tabular-nums">
                                공정률 {p.progress}% · WBS {(p.subtasks || []).filter(s => s.completed).length}/{(p.subtasks || []).length}
                              </span>
                            </div>
                            {(p.subtasks || []).length > 0 && (
                              <div className="pt-1 space-y-1 border-t border-zinc-100" onClick={e => e.stopPropagation()}>
                                {(p.subtasks || []).slice(0, 3).map(st => (
                                  <label key={st.id} className="flex items-center gap-2 text-[11px] font-semibold text-zinc-700 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={st.completed}
                                      onChange={() => handleToggleSubtask(p.id, st.id)}
                                      className="w-3.5 h-3.5 rounded accent-zinc-900 shrink-0"
                                    />
                                    <span className={`truncate ${st.completed ? 'line-through text-zinc-400' : ''}`}>{st.title}</span>
                                  </label>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          <div className={`${mobileGanttMode === 'cards' ? 'hidden sm:flex' : 'flex'} min-w-[720px] sm:min-w-[1080px] flex-col relative`}>
            <div className="flex border-b border-zinc-200 bg-zinc-50/95 text-[11px] font-mono sticky top-0 z-30 shadow-2xs">
              <div className="w-[148px] sm:w-[310px] px-3 sm:px-5 py-2.5 font-black text-zinc-500 uppercase tracking-wider border-r border-zinc-200 shrink-0 font-sans flex items-center justify-between bg-zinc-50 sticky left-0 z-40 shadow-[2px_0_6px_rgba(0,0,0,0.04)] whitespace-nowrap">
                <span className="truncate">사역 및 WBS 항목</span>
                <span className="text-[10px] font-mono font-bold text-zinc-400 hidden sm:inline">D-Day</span>
              </div>

              <div ref={ganttContainerRef} className="flex-1 flex flex-col relative overflow-hidden">
                <div className="flex border-b border-zinc-200/70 divide-x divide-zinc-200">
                  {timelineMonthSegments.map(seg => (
                    <div key={seg.key} style={{ width: `${seg.widthPercent}%` }} className="py-1.5 px-2 text-center font-bold text-zinc-700 truncate bg-white/60 whitespace-nowrap">
                      {seg.year}.{seg.month}월 <span className="text-zinc-400 font-normal">({seg.shortMonth})</span>
                    </div>
                  ))}
                </div>

                <div className="flex h-5 items-center relative">
                  {ganttScale.map((d, idx) => (
                    <div
                      key={d.dateStr}
                      style={{ width: `${100 / ganttScale.length}%` }}
                      className={`h-full flex items-center justify-center text-[9px] border-r border-zinc-100 tabular-nums ${
                        d.isToday ? 'bg-rose-500 text-white font-black' : d.isWeekend ? 'bg-zinc-100/70 text-zinc-400' : 'text-zinc-400'
                      }`}
                    >
                      {scaleDays <= 30 || idx % 2 === 0 || d.isToday ? d.dayNum : ''}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="divide-y divide-zinc-200 bg-white relative">
              {PHASES.map(phaseName => {
                const phaseProjects = filteredProjects.filter(p => p.phase === phaseName);
                const isCollapsed = collapsedPhases[phaseName];
                const theme = PHASE_THEMES[phaseName] || PHASE_THEMES['기획 및 준비'];

                const startDates = phaseProjects.map(p => p.start_date).filter(Boolean);
                const endDates = phaseProjects.map(p => p.end_date).filter(Boolean);
                const minStart = startDates.length > 0 ? [...startDates].sort()[0] : '-';
                const maxEnd = endDates.length > 0 ? [...endDates].sort().reverse()[0] : '-';

                return (
                  <div key={phaseName} className="flex flex-col">
                    <div className="px-3 sm:px-5 py-2 bg-zinc-100/90 border-b border-zinc-200 flex items-center justify-between whitespace-nowrap">
                      <div className="flex items-center gap-2 cursor-pointer" onClick={() => togglePhaseCollapse(phaseName)}>
                        <button type="button" className={`text-zinc-400 hover:text-zinc-700 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}>
                          <SvgChevronDown />
                        </button>
                        <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                        <span className="font-black text-[12px] sm:text-[12.5px] text-zinc-900 tracking-tight">{phaseName}</span>
                        <span className="hidden md:inline text-[10.5px] font-mono text-zinc-400 ml-1 tabular-nums">({minStart} ~ {maxEnd})</span>
                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold border ml-1 tabular-nums ${theme.badge}`}>{phaseProjects.length}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-zinc-500 font-bold text-[10.5px]">
                        <span className="hidden sm:inline ml-1 font-mono text-[10px] tabular-nums">{phaseProjects.length} Projects</span>
                      </div>
                    </div>

                    {!isCollapsed && (
                      <div className="divide-y divide-zinc-100">
                        {phaseProjects.length === 0 ? (
                          <div className="py-5 px-5 text-zinc-400 text-[11px] italic">이 단계에 배정된 사역이 없습니다.</div>
                        ) : (
                          phaseProjects.map(p => {
                            const dday = calculateDDay(p.end_date, p.progress);
                            const barStyle = getGanttBarStyle(p.start_date, p.end_date);
                            const isDraggingThis = ganttDrag?.id === p.id;
                            const subtasks = p.subtasks || [];

                            return (
                              <React.Fragment key={p.id}>
                                <div className={`flex items-stretch transition-colors min-h-[44px] group ${isDraggingThis ? 'bg-indigo-50/40' : 'hover:bg-zinc-50/60'}`}>
                                  <div
                                    className="w-[148px] sm:w-[310px] px-3 sm:px-5 py-2 border-r border-zinc-200 shrink-0 flex items-center justify-between gap-1.5 cursor-pointer bg-white group-hover:bg-zinc-50 sticky left-0 z-20 shadow-[2px_0_6px_rgba(0,0,0,0.03)] whitespace-nowrap"
                                    onClick={() => setSelectedProject(p)}
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="hidden sm:inline-block font-mono text-[10px] font-black text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200 shrink-0">
                                        {p.code}
                                      </span>
                                      {p.progress === 100 ? <SvgCheckCircle /> : <span className={`w-2 h-2 rounded-full shrink-0 ${theme.dot}`} />}
                                      <span className="font-black text-[11.5px] sm:text-[12.5px] text-zinc-900 truncate tracking-tight group-hover:text-indigo-600">
                                        {p.project_name}
                                      </span>
                                      {p.dependencies?.length > 0 && (
                                        <span className="hidden md:inline-flex items-center text-[9.5px] font-mono text-zinc-400" title="선행 의존 사역 연결됨">
                                          <SvgLink />
                                        </span>
                                      )}
                                    </div>

                                    <span className={`px-1.5 sm:px-2 py-0.5 rounded-md font-mono text-[9.5px] sm:text-[10px] border shrink-0 tabular-nums ${dday.badgeClass}`}>
                                      {dday.text}
                                    </span>
                                  </div>

                                  <div className="flex-1 relative flex items-center">
                                    <div className="absolute inset-0 flex pointer-events-none">
                                      {ganttScale.map(d => (
                                        <div key={d.dateStr} style={{ width: `${100 / ganttScale.length}%` }} className={`h-full border-r border-zinc-100/60 ${d.isWeekend ? 'bg-zinc-50/70' : ''}`} />
                                      ))}
                                    </div>

                                    {todayLineLeftPercent !== null && (
                                      <div style={{ left: `${todayLineLeftPercent}%` }} className="absolute top-0 bottom-0 w-[1.5px] bg-rose-500/80 z-10 pointer-events-none" />
                                    )}

                                    <div
                                      className={`absolute h-[26px] rounded-full border shadow-2xs overflow-hidden flex items-center px-2.5 transition-shadow cursor-move ${theme.bar} ${
                                        isDraggingThis ? 'ring-2 ring-zinc-900 z-30 shadow-md' : 'z-10 hover:shadow-sm'
                                      }`}
                                      style={barStyle}
                                      onClick={() => setSelectedProject(p)}
                                    >
                                      <div className={`absolute bottom-0 left-0 top-0 opacity-20 ${theme.barFill}`} style={{ width: `${p.progress}%` }} />
                                      <div
                                        onMouseDown={e => {
                                          e.stopPropagation();
                                          setGanttDrag({ id: p.id, mode: 'left', startX: e.clientX, origStart: p.start_date, origEnd: p.end_date });
                                        }}
                                        className="absolute left-0 top-0 bottom-0 w-2.5 cursor-ew-resize hover:bg-black/15 z-30"
                                      />
                                      <div
                                        onMouseDown={e => {
                                          e.stopPropagation();
                                          setGanttDrag({ id: p.id, mode: 'move', startX: e.clientX, origStart: p.start_date, origEnd: p.end_date });
                                        }}
                                        className="absolute inset-x-2.5 top-0 bottom-0 cursor-move z-20"
                                      />
                                      <div className="relative z-10 flex items-center justify-between w-full pointer-events-none text-[10px] font-black gap-1 whitespace-nowrap tabular-nums">
                                        <span className="truncate">{p.manager || p.department} ({p.progress}%)</span>
                                        <span className="font-mono text-[9px] opacity-75 shrink-0 hidden sm:inline">
                                          {p.start_date.slice(5)}~{p.end_date.slice(5)}
                                        </span>
                                      </div>
                                      <div
                                        onMouseDown={e => {
                                          e.stopPropagation();
                                          setGanttDrag({ id: p.id, mode: 'right', startX: e.clientX, origStart: p.start_date, origEnd: p.end_date });
                                        }}
                                        className="absolute right-0 top-0 bottom-0 w-2.5 cursor-ew-resize hover:bg-black/15 z-30"
                                      />
                                    </div>
                                  </div>
                                </div>

                                {subtasks.map((st, stIdx) => {
                                  const subBarStyle = getGanttBarStyle(p.start_date, st.due_date || p.end_date);
                                  return (
                                    <div key={st.id || stIdx} className="flex items-stretch bg-zinc-50/40 hover:bg-zinc-50 transition-colors min-h-[32px]">
                                      <div
                                        className="w-[148px] sm:w-[310px] pl-4 sm:pl-9 pr-3 sm:pr-5 py-1 border-r border-zinc-200 shrink-0 flex items-center justify-between gap-1.5 cursor-pointer bg-zinc-50 sticky left-0 z-20 shadow-[2px_0_6px_rgba(0,0,0,0.03)] whitespace-nowrap"
                                        onClick={() => setSelectedProject(p)}
                                      >
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          <SvgBranch />
                                          <input
                                            type="checkbox"
                                            checked={st.completed}
                                            onChange={() => handleToggleSubtask(p.id, st.id)}
                                            onClick={e => e.stopPropagation()}
                                            className="w-3.5 h-3.5 rounded accent-zinc-900 cursor-pointer shrink-0"
                                          />
                                          <span className={`text-[11px] font-bold truncate ${st.completed ? 'line-through text-zinc-400' : 'text-zinc-700'}`}>
                                            {st.title}
                                          </span>
                                        </div>
                                        <span className="hidden sm:inline text-[9.5px] font-mono text-zinc-400 shrink-0">{st.assignee || '배정중'}</span>
                                      </div>

                                      <div className="flex-1 relative flex items-center">
                                        {todayLineLeftPercent !== null && (
                                          <div style={{ left: `${todayLineLeftPercent}%` }} className="absolute top-0 bottom-0 w-[1.5px] bg-rose-500/40 z-10 pointer-events-none" />
                                        )}
                                        <div
                                          className={`absolute h-[15px] rounded-full border border-dashed opacity-80 overflow-hidden flex items-center px-2 pointer-events-none ${theme.bar}`}
                                          style={subBarStyle}
                                        >
                                          <span className="text-[8.5px] font-bold truncate">{st.title}</span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </React.Fragment>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4-B. [뷰 2] 칸반 보드 */}
      {viewMode === 'kanban' && (
        <div className="flex-1 overflow-x-auto overflow-y-auto bg-zinc-100/60 p-3 sm:p-5 hide-scrollbar">
          <div className="flex sm:grid sm:grid-cols-4 gap-3.5 sm:gap-4 h-full snap-x snap-mandatory overflow-x-auto hide-scrollbar">
            {PHASES.map((phaseName, phIdx) => {
              const phaseProjects = filteredProjects.filter(p => p.phase === phaseName);
              const theme = PHASE_THEMES[phaseName];

              return (
                <div
                  key={phaseName}
                  onDragOver={e => onDragOverPhase(e, phaseName)}
                  onDragLeave={() => setDragOverColumn(null)}
                  onDrop={e => onDrop(e, phaseName)}
                  className={`w-[85vw] sm:w-auto shrink-0 snap-center bg-white border rounded-2xl flex flex-col h-full overflow-hidden transition-all shadow-2xs ${
                    dragOverColumn === phaseName ? 'border-zinc-800 ring-2 ring-zinc-200 bg-zinc-50/50' : 'border-zinc-200/90'
                  }`}
                >
                  <div className="px-4 py-3 bg-zinc-50/80 border-b border-zinc-200 flex justify-between items-center shrink-0 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${theme.dot}`} />
                      <span className="font-black text-[13px] text-zinc-900 tracking-tight">{phaseName}</span>
                    </div>
                    <span className="text-[11px] font-mono bg-white border border-zinc-200 text-zinc-700 px-2 py-0.5 rounded-md font-black tabular-nums">
                      {phaseProjects.length}
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-2.5 hide-scrollbar">
                    {phaseProjects.map(p => {
                      const dday = calculateDDay(p.end_date, p.progress);
                      const isDragOverThis = dragOverItem === p.id;

                      return (
                        <React.Fragment key={p.id}>
                          {isDragOverThis && <div className="h-1 bg-zinc-900 rounded-full my-1" />}
                          <div
                            draggable
                            onDragStart={e => onDragStart(e, p.id)}
                            onDragEnd={onDragEnd}
                            onDragOver={e => onDragOverItem(e, p.id)}
                            onClick={() => setSelectedProject(p)}
                            className={`bg-white border border-l-4 ${theme.accentBorder} rounded-xl p-3.5 space-y-2.5 transition-all cursor-grab active:cursor-grabbing shadow-2xs hover:border-zinc-400 group ${
                              activeDragItem === p.id ? 'opacity-40 scale-95 border-dashed border-zinc-400' : 'border-zinc-200'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-2 whitespace-nowrap">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <SvgGrip />
                                <span className="font-mono text-[10px] font-black text-zinc-400 bg-zinc-100 px-1.5 py-0.2 rounded border border-zinc-200 shrink-0">
                                  {p.code}
                                </span>
                                <span className="font-black text-[13px] text-zinc-900 leading-snug truncate">{p.project_name}</span>
                              </div>
                              <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 tabular-nums ${dday.badgeClass}`}>
                                {dday.text}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <div className="flex justify-between text-[10.5px] font-bold text-zinc-500 whitespace-nowrap tabular-nums">
                                <span>{p.department}</span>
                                <strong className="text-zinc-900 font-mono">{p.progress}%</strong>
                              </div>
                              <div className="w-full bg-zinc-100 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-300 ${p.progress === 100 ? 'bg-emerald-500' : 'bg-zinc-900'}`}
                                  style={{ width: `${p.progress}%` }}
                                />
                              </div>
                            </div>

                            <div className="flex justify-between items-center pt-2 border-t border-zinc-100 text-[10.5px] whitespace-nowrap">
                              <span className="text-zinc-600 font-bold bg-zinc-50 px-2 py-0.5 rounded border border-zinc-200/80">
                                담당: {p.manager || '미지정'}
                              </span>

                              <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                                {phIdx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdatePhase(p.id, PHASES[phIdx - 1])}
                                    className="px-1.5 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-600 font-bold text-[10px] cursor-pointer"
                                  >
                                    이전
                                  </button>
                                )}
                                {phIdx < PHASES.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdatePhase(p.id, PHASES[phIdx + 1])}
                                    className="px-1.5 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-600 font-bold text-[10px] cursor-pointer"
                                  >
                                    다음
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4-C. [뷰 3] WBS 테이블 */}
      {viewMode === 'feed' && (
        <div className="flex-1 overflow-y-auto bg-zinc-50 p-3.5 sm:p-5 space-y-3.5 hide-scrollbar">
          {filteredProjects.length === 0 ? (
            <div className="text-center py-20 bg-white border border-zinc-200 rounded-2xl text-zinc-400 font-bold">
              조건에 해당하는 사역 일정이 없습니다.
            </div>
          ) : (
            filteredProjects.map(p => {
              const dday = calculateDDay(p.end_date, p.progress);
              const subtasks = p.subtasks || [];
              const theme = PHASE_THEMES[p.phase] || PHASE_THEMES['기획 및 준비'];
              const ledgerDeptSpend = ledgerDeptSpendMap[p.department] || 0;

              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProject(p)}
                  className={`bg-white border border-zinc-200 border-l-4 ${theme.accentBorder} rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-2xs hover:border-zinc-300 transition-colors cursor-pointer`}
                >
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 whitespace-nowrap">
                        <span className="font-mono text-[10.5px] font-black text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200">
                          {p.code}
                        </span>
                        <span className="font-black text-sm sm:text-[15px] text-zinc-900 tracking-tight truncate">{p.project_name}</span>
                        <span className="bg-zinc-100 border border-zinc-200 text-zinc-700 px-2 py-0.5 rounded-md text-[10.5px] font-bold">
                          {p.department}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border ${theme.badge}`}>{p.phase}</span>
                      </div>
                      <div className="text-[11px] sm:text-[11.5px] text-zinc-500 font-mono font-medium flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                        <span>기간: {p.start_date} ~ {p.end_date}</span>
                        <span>책임: {p.manager || '미지정'}</span>
                        <span>
                          배정예산: ₩{Number(p.allocated_budget || 0).toLocaleString()} (프로젝트집행: ₩{Number(p.actual_spent || 0).toLocaleString()} / 회계원장 부서누적: ₩{ledgerDeptSpend.toLocaleString()})
                        </span>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] shrink-0 border shadow-2xs whitespace-nowrap tabular-nums ${dday.badgeClass}`}>
                      {dday.text}
                    </span>
                  </div>

                  <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-between text-[11px] font-black text-zinc-500 uppercase tracking-wider mb-2 whitespace-nowrap tabular-nums">
                      <span>WBS 실행 체크리스트 ({subtasks.filter(s => s.completed).length}/{subtasks.length})</span>
                      <span className="font-mono text-zinc-900">{p.progress}% 완료</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {subtasks.map(s => (
                        <div
                          key={s.id}
                          onClick={() => handleToggleSubtask(p.id, s.id)}
                          className={`flex items-center gap-2.5 p-2 rounded-lg border text-[12px] cursor-pointer transition-colors ${
                            s.completed ? 'bg-zinc-100/60 border-transparent' : 'bg-white border-zinc-200 hover:border-zinc-300'
                          }`}
                        >
                          <input type="checkbox" checked={s.completed} readOnly className="w-4 h-4 accent-zinc-900 cursor-pointer shrink-0" />
                          <div className="flex flex-col min-w-0">
                            <span className={`font-bold truncate ${s.completed ? 'line-through text-zinc-400' : 'text-zinc-800'}`}>{s.title}</span>
                            <span className="text-[9.5px] font-bold text-zinc-500 flex items-center gap-1.5 mt-0.5 whitespace-nowrap tabular-nums">
                              {s.assignee && <span className="bg-zinc-200/70 px-1.5 rounded">{s.assignee}</span>}
                              {s.due_date && <span className="font-mono text-zinc-400">{s.due_date}</span>}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 4-D. [뷰 4] D-Day 리스크 관제 */}
      {viewMode === 'dday' && (
        <div className="flex-1 overflow-y-auto bg-zinc-50 p-3.5 sm:p-5 space-y-3 hide-scrollbar">
          <div className="bg-white border border-zinc-200 p-4 rounded-2xl shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="font-black text-zinc-900 text-sm sm:text-[14.5px]">D-Day 일정 리스크 집중 관제</h4>
              <p className="text-[11.5px] font-medium text-zinc-500">기한이 초과되었거나 마감일이 임박한 순서대로 정렬합니다.</p>
            </div>
            <div className="flex gap-1.5 shrink-0 whitespace-nowrap tabular-nums">
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-mono font-black text-xs">
                지연 {metrics.overdueCount}건
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-mono font-black text-xs">
                임박 {metrics.urgentCount}건
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {[...filteredProjects]
              .sort((a, b) => calculateDDay(a.end_date, a.progress).days - calculateDDay(b.end_date, b.progress).days)
              .map(p => {
                const dday = calculateDDay(p.end_date, p.progress);
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedProject(p)}
                    className="bg-white border border-zinc-200 p-3.5 sm:p-4 rounded-xl flex justify-between items-center gap-3 shadow-2xs hover:border-zinc-400 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap whitespace-nowrap">
                        <span className="font-mono text-[10px] font-black text-zinc-500 bg-zinc-100 px-1.5 py-0.2 rounded border border-zinc-200">
                          {p.code}
                        </span>
                        <span className="font-black text-xs sm:text-[14px] text-zinc-900 tracking-tight truncate">{p.project_name}</span>
                        <span className="text-[10px] font-bold text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200">
                          {p.department}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500 font-mono font-medium tabular-nums">
                        목표일: {p.end_date} | 공정률: {p.progress}% | 책임: {p.manager || '미지정'}
                      </div>
                    </div>
                    <span className={`px-3 py-1.5 rounded-lg font-mono font-black text-[11.5px] border shadow-2xs shrink-0 whitespace-nowrap tabular-nums ${dday.badgeClass}`}>
                      {dday.text}
                    </span>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* 4-E. [뷰 5] 200~500명 대형 집회 당일 큐시트 (분 단위 Run Sheet) */}
      {viewMode === 'runsheet' && (
        <div className="flex-1 overflow-y-auto bg-zinc-50 p-3.5 sm:p-5 space-y-3.5 hide-scrollbar">
          <div className="bg-white border border-zinc-200 p-4 rounded-2xl shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-[10px] font-black">RUN SHEET</span>
                <h4 className="font-black text-zinc-900 text-sm sm:text-[15px]">당일 분 단위 진행 큐시트 (200~500명 현장 관제)</h4>
              </div>
              <p className="text-[11.5px] font-medium text-zinc-500 mt-0.5">
                무대·음향·조명·안내·주차 스태프가 동시에 확인하는 실시간 타임테이블입니다.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  saveRunsheet(DEFAULT_RUNSHEET_ITEMS);
                  showToast('500명 연합집회 표준 큐시트를 불러왔습니다.');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-[11px] cursor-pointer"
              >
                표준 큐시트 초기화
              </button>
              <button
                type="button"
                onClick={() => {
                  const txt = runsheetItems
                    .map(r => `[${r.time} (${r.duration})] ${r.title} | ${r.dept}(${r.manager || '-'}) | Cue: ${r.cue || '-'}`)
                    .join('\n');
                  navigator.clipboard?.writeText?.(`[당일 집회 진행 큐시트]\n${txt}`);
                  showToast('당일 큐시트가 클립보드에 복사되었습니다.');
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <SvgCopy /> 스태프 공유 복사
              </button>
            </div>
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              if (!newRunItem.title.trim()) return;
              const next = [...runsheetItems, { ...newRunItem, id: `rs_${Date.now()}`, status: '대기' }].sort((a, b) =>
                a.time.localeCompare(b.time)
              );
              saveRunsheet(next);
              setNewRunItem({ time: '12:00', duration: '20분', title: '', dept: '예배·방송', manager: '', cue: '' });
              showToast('큐시트 순서가 추가되었습니다.');
            }}
            className="bg-white border border-zinc-200 p-3 rounded-2xl grid grid-cols-2 sm:grid-cols-12 gap-2 shadow-2xs"
          >
            <input
              type="time"
              value={newRunItem.time}
              onChange={e => setNewRunItem({ ...newRunItem, time: e.target.value })}
              className="col-span-1 sm:col-span-2 border border-zinc-200 bg-zinc-50 px-2 py-1.5 rounded-lg font-mono font-bold text-[12px] outline-none"
            />
            <input
              type="text"
              value={newRunItem.duration}
              onChange={e => setNewRunItem({ ...newRunItem, duration: e.target.value })}
              placeholder="소요(예: 20분)"
              className="col-span-1 sm:col-span-1 border border-zinc-200 bg-zinc-50 px-2 py-1.5 rounded-lg font-bold text-[11.5px] outline-none"
            />
            <input
              type="text"
              value={newRunItem.title}
              onChange={e => setNewRunItem({ ...newRunItem, title: e.target.value })}
              placeholder="진행 순서명 (예: 오프닝 영상 및 찬양)"
              className="col-span-2 sm:col-span-3 border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 rounded-lg font-bold text-[12px] outline-none focus:bg-white focus:border-zinc-900"
              required
            />
            <input
              type="text"
              value={newRunItem.dept}
              onChange={e => setNewRunItem({ ...newRunItem, dept: e.target.value })}
              placeholder="분과"
              className="col-span-1 sm:col-span-1 border border-zinc-200 bg-zinc-50 px-2 py-1.5 rounded-lg font-bold text-[11.5px] outline-none"
            />
            <input
              type="text"
              value={newRunItem.manager}
              onChange={e => setNewRunItem({ ...newRunItem, manager: e.target.value })}
              placeholder="담당자"
              className="col-span-1 sm:col-span-1 border border-zinc-200 bg-zinc-50 px-2 py-1.5 rounded-lg font-bold text-[11.5px] outline-none"
            />
            <input
              type="text"
              value={newRunItem.cue}
              onChange={e => setNewRunItem({ ...newRunItem, cue: e.target.value })}
              placeholder="음향·조명·동선 Cue 메모"
              className="col-span-2 sm:col-span-3 border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 rounded-lg font-bold text-[11.5px] outline-none focus:bg-white focus:border-zinc-900"
            />
            <button
              type="submit"
              className="col-span-2 sm:col-span-1 bg-zinc-900 hover:bg-zinc-800 text-white font-black rounded-lg py-1.5 text-[12px] cursor-pointer"
            >
              추가
            </button>
          </form>

          <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-400 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                    <th className="py-2.5 px-3.5 w-20">시간</th>
                    <th className="py-2.5 px-2.5 w-16">소요</th>
                    <th className="py-2.5 px-3">진행 순서</th>
                    <th className="py-2.5 px-3 w-28">담당 분과</th>
                    <th className="py-2.5 px-3">무대 · 음향 · 동선 Cue</th>
                    <th className="py-2.5 px-3 w-24 text-center">상태</th>
                    <th className="py-2.5 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {runsheetItems.map(item => {
                    const nextStatus = item.status === '대기' ? '진행중' : item.status === '진행중' ? '완료' : '대기';
                    const badgeCls =
                      item.status === '완료'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : item.status === '진행중'
                        ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                        : 'bg-zinc-100 text-zinc-600 border-zinc-200';
                    return (
                      <tr key={item.id} className={`hover:bg-zinc-50/70 ${item.status === '완료' ? 'opacity-60' : ''}`}>
                        <td className="py-2.5 px-3.5 font-mono font-black text-zinc-900 whitespace-nowrap tabular-nums">{item.time}</td>
                        <td className="py-2.5 px-2.5 font-mono text-[11px] text-zinc-500 whitespace-nowrap">{item.duration}</td>
                        <td className={`py-2.5 px-3 font-black text-zinc-900 ${item.status === '완료' ? 'line-through text-zinc-400' : ''}`}>
                          {item.title}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-700 font-bold text-[10.5px]">
                            {item.dept}
                          </span>
                          {item.manager && <span className="ml-1.5 text-[11px] text-zinc-500 font-bold">{item.manager}</span>}
                        </td>
                        <td className="py-2.5 px-3 text-[11.5px] font-medium text-zinc-600">{item.cue || '-'}</td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              saveRunsheet(runsheetItems.map(r => (r.id === item.id ? { ...r, status: nextStatus } : r)))
                            }
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-black border cursor-pointer ${badgeCls}`}
                          >
                            {item.status}
                          </button>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => saveRunsheet(runsheetItems.filter(r => r.id !== item.id))}
                            className="text-zinc-300 hover:text-rose-600 font-bold cursor-pointer px-1"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4-F. 200~500명 대형 집회 마스터 WBS 원클릭 생성 모달 */}
      {showMasterModal && (
        <div
          className="fixed inset-0 z-[410] bg-zinc-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowMasterModal(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-zinc-300 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-indigo-950 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold text-indigo-300 uppercase tracking-wider block">LARGE-SCALE EVENT MASTER</span>
                <h3 className="text-[15.5px] font-black tracking-tight mt-0.5">200~500명 대형 집회 6분과 WBS 자동 생성</h3>
              </div>
              <button type="button" onClick={() => setShowMasterModal(false)} className="text-indigo-200 hover:text-white p-1 cursor-pointer">
                <SvgClose />
              </button>
            </div>

            <form onSubmit={handleGenerateMasterPlan} className="p-5 space-y-4 text-[12px]">
              <p className="text-zinc-600 leading-relaxed font-medium bg-indigo-50/70 border border-indigo-100 p-3 rounded-xl">
                목표 행사일(D-Day)만 입력하면 <b>D-60부터 D+7까지</b> 6개 분과(기획·홍보등록·예배방송·시설안전주차·식사환대·사후결산)의 <b>24개 핵심 과업</b>과 선행 의존성이 한 번에 자동 세팅됩니다.
              </p>

              <div>
                <label className="block text-[11px] font-black text-zinc-500 uppercase mb-1">집회 / 행사명 *</label>
                <input
                  type="text"
                  value={masterForm.title}
                  onChange={e => setMasterForm({ ...masterForm, title: e.target.value })}
                  placeholder="예: 2027 전교인 연합 부흥성회"
                  className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white px-3 py-2.5 rounded-xl font-bold text-[13px] outline-none focus:border-indigo-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black text-zinc-500 uppercase mb-1">목표 행사일 (D-Day) *</label>
                  <input
                    type="date"
                    value={masterForm.dDay}
                    onChange={e => setMasterForm({ ...masterForm, dDay: e.target.value })}
                    className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white px-3 py-2.5 rounded-xl font-mono font-bold text-[12.5px] outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-zinc-500 uppercase mb-1">예상 참석 규모</label>
                  <select
                    value={masterForm.scale}
                    onChange={e => setMasterForm({ ...masterForm, scale: Number(e.target.value) })}
                    className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white px-3 py-2.5 rounded-xl font-bold text-[12.5px] outline-none cursor-pointer"
                  >
                    <option value={200}>200명 규모 (중형 연합집회)</option>
                    <option value={500}>500명 규모 (대형 연합집회)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
                <button type="button" onClick={() => setShowMasterModal(false)} className="px-4 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 font-bold text-zinc-700 cursor-pointer">
                  취소
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black cursor-pointer shadow-sm">
                  6개 분과 마스터 일괄 생성
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. 신규 사역 프로젝트 수립 모달 */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-[400] bg-zinc-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl font-sans flex flex-col max-h-[92vh] overflow-hidden border border-zinc-300"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center px-5 py-4 border-b border-zinc-200 bg-zinc-900 text-white shrink-0">
              <h3 className="text-[15px] font-black tracking-tight">신규 사역 프로젝트 수립 (WBS)</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-zinc-400 hover:text-white font-bold p-1 rounded-md cursor-pointer">
                <SvgClose />
              </button>
            </div>

            <form onSubmit={handleAddProject} className="flex-1 overflow-y-auto hide-scrollbar p-5 space-y-4">
              <div className="bg-zinc-50 p-3.5 rounded-xl border border-zinc-200 space-y-2">
                <div className="flex items-center justify-between whitespace-nowrap">
                  <span className="text-[10px] font-black text-zinc-400 uppercase tracking-wider">QUICK WBS TEMPLATES</span>
                  <span className="text-[10px] font-mono text-zinc-400">WBS 하위 과업 자동 세팅</span>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                  {PROJECT_WBS_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyWbsPreset(preset)}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-zinc-900 hover:text-white text-zinc-700 border border-zinc-200 text-[11px] font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1 pl-1">
                  사역 프로젝트명 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.project_name}
                  onChange={e => setForm({ ...form, project_name: e.target.value })}
                  placeholder="예: 2026 전교인 수련회 및 부흥성회"
                  className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white p-2.5 rounded-xl font-bold text-[13px] text-zinc-900 outline-none focus:border-zinc-900 select-text"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1 pl-1">
                    주관 사역 부서 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    list="new-dept-options"
                    value={form.department}
                    onChange={e => setForm({ ...form, department: e.target.value })}
                    placeholder="부서 선택 또는 직접 입력..."
                    className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white p-2.5 rounded-xl font-bold text-[12.5px] outline-none focus:border-zinc-900 select-text"
                    required
                  />
                  <datalist id="new-dept-options">
                    {dynamicDepartments.map(d => <option key={d} value={d} />)}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1 pl-1">사역 공정 단계</label>
                  <select
                    value={form.phase}
                    onChange={e => setForm({ ...form, phase: e.target.value })}
                    className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white p-2.5 rounded-xl font-bold text-zinc-800 outline-none cursor-pointer"
                  >
                    {PHASES.map(ph => <option key={ph} value={ph}>{ph}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1 pl-1">
                    시작일 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={e => setForm({ ...form, start_date: e.target.value })}
                    className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white p-2.5 rounded-xl font-mono text-[12.5px] font-bold outline-none cursor-pointer tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1 pl-1">
                    종료일 (D-Day) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.end_date}
                    min={form.start_date}
                    onChange={e => setForm({ ...form, end_date: e.target.value })}
                    className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white p-2.5 rounded-xl font-mono text-[12.5px] font-bold outline-none cursor-pointer tabular-nums"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1 pl-1">총괄 책임자</label>
                  <input
                    type="text"
                    value={form.manager}
                    onChange={e => setForm({ ...form, manager: e.target.value })}
                    placeholder="예: 김목회 목사"
                    className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white p-2.5 rounded-xl font-bold text-[12.5px] outline-none select-text"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1 pl-1">배정 예산 (원)</label>
                  <input
                    type="number"
                    min="0"
                    step="10000"
                    value={form.allocated_budget}
                    onChange={e => setForm({ ...form, allocated_budget: e.target.value })}
                    placeholder="예: 3000000"
                    className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white p-2.5 rounded-xl font-mono font-bold text-[12.5px] outline-none select-text tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1 pl-1">우선순위</label>
                  <select
                    value={form.priority}
                    onChange={e => setForm({ ...form, priority: e.target.value })}
                    className="w-full border border-zinc-300 bg-zinc-50 focus:bg-white p-2.5 rounded-xl font-bold text-rose-700 outline-none cursor-pointer"
                  >
                    <option value="보통">보통 (Normal)</option>
                    <option value="높음">높음 (High)</option>
                    <option value="긴급">긴급 (Critical)</option>
                  </select>
                </div>
              </div>

              {projects.length > 0 && (
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1 pl-1">
                    선행 의존 사역 연결 (선행 사역 지연 시 자동 일정 조정)
                  </label>
                  <select
                    value={form.dependencies?.[0] || ''}
                    onChange={e => setForm({ ...form, dependencies: e.target.value ? [e.target.value] : [] })}
                    className="w-full border border-zinc-300 bg-zinc-50 p-2.5 rounded-xl font-bold text-zinc-800 outline-none cursor-pointer text-[12px]"
                  >
                    <option value="">선행 의존 사역 없음 (독립 일정)</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        [{p.code}] {p.project_name} (종료: {p.end_date})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200 shrink-0 whitespace-nowrap">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-5 py-2.5 bg-zinc-100 hover:bg-zinc-200 rounded-xl font-bold text-[12.5px] text-zinc-700 cursor-pointer">
                  취소
                </button>
                <button type="submit" className="px-6 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white font-black rounded-xl text-[12.5px] cursor-pointer shadow-sm">
                  프로젝트 수립
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. 상세 프로젝트 인스펙터 모달 (회계 전표 기장 요청 연동 탑재) */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-[400] bg-zinc-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-3xl bg-white border border-zinc-300 rounded-t-3xl sm:rounded-2xl p-4 sm:p-6 shadow-2xl font-sans flex flex-col max-h-[92vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-start border-b border-zinc-200 pb-3.5 mb-4 shrink-0 gap-2">
              <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
                <span className="font-mono text-[10.5px] font-black bg-zinc-900 text-white px-2 py-0.5 rounded shrink-0">
                  {selectedProject.code}
                </span>
                <input
                  type="text"
                  value={selectedProject.project_name || ''}
                  onChange={e => handleUpdateProjectFields(selectedProject.id, { project_name: e.target.value })}
                  className="text-base sm:text-[17px] font-black text-zinc-900 tracking-tight bg-transparent border-b border-transparent focus:border-zinc-900 outline-none flex-1 min-w-[180px]"
                />
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleRequestExpenseVoucher(selectedProject)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>지출 전표 이관</span>
                  <SvgArrowRight />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateProject(selectedProject)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <SvgCopy /> 복제
                </button>
                <button type="button" onClick={() => setSelectedProject(null)} className="text-zinc-400 hover:text-zinc-900 font-bold p-1 rounded-md hover:bg-zinc-100 cursor-pointer shrink-0">
                  <SvgClose />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto hide-scrollbar space-y-5 px-0.5 pb-4">
              <div className="bg-zinc-50 border border-zinc-200 p-3.5 sm:p-4 rounded-xl space-y-3 text-[12px]">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[10px] font-black text-zinc-400 uppercase block mb-1">진행 공정 단계</label>
                    <select
                      value={selectedProject.phase}
                      onChange={e => handleUpdatePhase(selectedProject.id, e.target.value)}
                      className="w-full border border-zinc-300 bg-white px-2.5 py-1.5 rounded-lg font-bold outline-none cursor-pointer"
                    >
                      {PHASES.map(ph => <option key={ph} value={ph}>{ph}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-zinc-400 uppercase block mb-1">시작일</label>
                    <input
                      type="date"
                      value={selectedProject.start_date}
                      onChange={e => handleUpdateProjectFields(selectedProject.id, { start_date: e.target.value })}
                      className="w-full border border-zinc-300 bg-white px-2.5 py-1.5 rounded-lg font-mono font-bold outline-none tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-zinc-400 uppercase block mb-1">
                      종료일 ({calculateDDay(selectedProject.end_date, selectedProject.progress).text})
                    </label>
                    <input
                      type="date"
                      value={selectedProject.end_date}
                      onChange={e => handleUpdateProjectFields(selectedProject.id, { end_date: e.target.value })}
                      className="w-full border border-zinc-300 bg-white px-2.5 py-1.5 rounded-lg font-mono font-bold outline-none tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-zinc-200/70">
                  <div>
                    <label className="text-[10px] font-black text-zinc-400 uppercase block mb-1">총괄 책임자</label>
                    <input
                      type="text"
                      value={selectedProject.manager || ''}
                      onChange={e => handleUpdateProjectFields(selectedProject.id, { manager: e.target.value })}
                      placeholder="담당자 이름"
                      className="w-full border border-zinc-300 bg-white px-2.5 py-1.5 rounded-lg font-bold outline-none select-text"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-zinc-400 uppercase block mb-1">배정 예산 (₩)</label>
                    <input
                      type="number"
                      min="0"
                      step="10000"
                      value={selectedProject.allocated_budget || 0}
                      onChange={e => handleUpdateProjectFields(selectedProject.id, { allocated_budget: Number(e.target.value) || 0 })}
                      className="w-full border border-zinc-300 bg-white px-2.5 py-1.5 rounded-lg font-mono font-bold outline-none select-text tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-indigo-600 uppercase block mb-1">
                      실집행 결산액 (₩)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="10000"
                      value={selectedProject.actual_spent || 0}
                      onChange={e => handleUpdateProjectFields(selectedProject.id, { actual_spent: Number(e.target.value) || 0 })}
                      className="w-full border border-indigo-300 bg-white px-2.5 py-1.5 rounded-lg font-mono font-bold text-indigo-700 outline-none select-text tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex justify-between items-end border-b border-zinc-100 pb-2 whitespace-nowrap">
                  <div>
                    <span className="font-black text-zinc-900 text-sm block">WBS 하위 실행 태스크</span>
                    <span className="text-[10.5px] font-bold text-zinc-400">체크 시 전체 공정률이 자동 계산됩니다</span>
                  </div>
                  <span className="font-mono font-black text-indigo-600 text-sm bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-100 tabular-nums">
                    {selectedProject.progress}% 완료
                  </span>
                </div>

                <form onSubmit={handleAddSubtask} className="flex flex-wrap sm:flex-nowrap gap-2 bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
                  <input
                    type="text"
                    value={newSubtask.title}
                    onChange={e => setNewSubtask({ ...newSubtask, title: e.target.value })}
                    placeholder="새로운 세부 실행 과업 입력..."
                    className="flex-1 min-w-[160px] border border-zinc-200 bg-white px-3 py-2 rounded-lg text-[12px] font-bold outline-none focus:border-zinc-900 select-text"
                    required
                  />
                  <input
                    type="text"
                    value={newSubtask.assignee}
                    onChange={e => setNewSubtask({ ...newSubtask, assignee: e.target.value })}
                    placeholder="담당자"
                    className="w-24 border border-zinc-200 bg-white px-2 py-2 rounded-lg text-[12px] font-bold outline-none text-center select-text"
                  />
                  <input
                    type="date"
                    value={newSubtask.due_date}
                    onChange={e => setNewSubtask({ ...newSubtask, due_date: e.target.value })}
                    className="w-32 border border-zinc-200 bg-white px-2 py-2 rounded-lg text-[11.5px] font-mono font-bold outline-none cursor-pointer text-zinc-600 tabular-nums"
                  />
                  <button type="submit" className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-black rounded-lg text-[12px] cursor-pointer shrink-0 whitespace-nowrap">
                    추가
                  </button>
                </form>

                <div className="space-y-1.5 max-h-48 overflow-y-auto hide-scrollbar border border-zinc-200 rounded-xl p-1.5 bg-white">
                  {(selectedProject.subtasks || []).map(s => (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between p-2.5 rounded-lg border text-[12px] transition-colors ${
                        s.completed ? 'bg-zinc-50 border-transparent' : 'bg-white border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1" onClick={() => handleToggleSubtask(selectedProject.id, s.id)}>
                        <input type="checkbox" checked={s.completed} readOnly className="w-4 h-4 accent-zinc-900 cursor-pointer shrink-0" />
                        <span className={`font-bold truncate ${s.completed ? 'line-through text-zinc-400' : 'text-zinc-900'}`}>{s.title}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2 whitespace-nowrap tabular-nums">
                        {s.assignee && (
                          <span className="bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded text-[10px] font-bold border border-zinc-200">
                            {s.assignee}
                          </span>
                        )}
                        {s.due_date && <span className="font-mono text-zinc-400 text-[10px] font-bold">{s.due_date.slice(5)}</span>}
                        <button type="button" onClick={() => handleDeleteSubtask(s.id)} className="text-zinc-300 hover:text-rose-500 px-1 font-bold cursor-pointer">
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-zinc-200">
                <div className="flex justify-between items-end whitespace-nowrap">
                  <span className="font-black text-zinc-900 text-sm">사역 히스토리 &amp; 의사결정 로그</span>
                  <span className="text-[10.5px] font-mono text-zinc-400 tabular-nums">총 {selectedProject.logs?.length || 0}건</span>
                </div>

                <form onSubmit={handleAddLog} className="flex flex-wrap sm:flex-nowrap gap-2">
                  <input
                    type="date"
                    value={newLogDate}
                    onChange={e => setNewLogDate(e.target.value)}
                    className="w-32 border border-zinc-200 bg-zinc-50 px-2.5 py-2 rounded-lg font-mono font-bold text-[11.5px] outline-none cursor-pointer shrink-0 text-zinc-700 tabular-nums"
                    required
                  />
                  <input
                    type="text"
                    value={newLogMemo}
                    onChange={e => setNewLogMemo(e.target.value)}
                    placeholder="당회 승인, 예산 변경, 특이사항 기록..."
                    className="flex-1 min-w-[160px] border border-zinc-200 bg-zinc-50 focus:bg-white px-3 py-2 rounded-lg text-[12.5px] font-bold outline-none focus:border-zinc-900 select-text"
                    required
                  />
                  <button type="submit" className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-black rounded-lg text-[12px] cursor-pointer shrink-0 whitespace-nowrap">
                    기록
                  </button>
                </form>

                <div className="space-y-1.5 max-h-36 overflow-y-auto hide-scrollbar bg-zinc-50/60 p-2 rounded-xl border border-zinc-200">
                  {(selectedProject.logs || []).map(l => (
                    <div key={l.id} className="p-2 bg-white border border-zinc-200/80 rounded-lg text-[12px] flex items-center gap-2.5">
                      <span className="font-mono text-zinc-400 font-bold text-[10.5px] shrink-0 tabular-nums">[{l.date}]</span>
                      <span className="text-zinc-800 font-bold break-keep">{l.memo}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3.5 border-t border-zinc-200 shrink-0 mt-2 whitespace-nowrap">
              <button
                type="button"
                onClick={() => handleDeleteProject(selectedProject.id)}
                className="px-3.5 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-zinc-200 hover:border-rose-200 rounded-xl font-bold text-[11.5px] cursor-pointer"
              >
                프로젝트 삭제
              </button>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="px-7 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-black rounded-xl text-[12px] cursor-pointer shadow-xs"
              >
                저장 완료 및 닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}