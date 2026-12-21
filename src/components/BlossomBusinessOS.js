// src/components/BlossomBusinessOS.js
// 블라썸토퍼 1인 공방 올인원 비즈니스 OS v9.0 (Linear · Jira · Confluence · Toss Business급 상용 SaaS)
// - 주요 이벤트 VIP D-Day 핀 티커 바 + 커스텀 8색 컬러 태그 + 일정 확장(Expand) & Confluence 슬라이드 상세 드로어(체크리스트·멀티데이)
// - 달력 날짜 간 드래그 앤 드롭(Reschedule) + Jira 스타일 5단계 칸반 보드 드래그 앤 드롭(정산완료 드롭 시 수입 자동 연동)
// - 모던 핀테크 가계부(수입·지출·정산상태·고정비 원터치·세무 CSV) + 주별/월별/분기별/연간 복합 차트(바+순수익 꺾은선) & 도넛 차트
// - 재료 구매·재고 현황표(입고 시 지출 자동 연동) + 출강 기관 CRM + 출강 견적서/거래명세서 A4 원터치 인쇄
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Building2,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns3,
  ExternalLink,
  FileSpreadsheet,
  Flag,
  List,
  Maximize2,
  Minimize2,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X
} from 'lucide-react';
import { CRAFT_CATEGORIES } from './BlossomCraftEngine';

export const BUS_EVENTS_KEY = 'blossom_os_events_v7';
export const BUS_TX_KEY = 'blossom_os_transactions_v7';
export const BUS_INV_KEY = 'blossom_os_inventory_v7';
export const BUS_CRM_KEY = 'blossom_os_crm_v7';
export const BUS_GOAL_KEY = 'blossom_os_monthly_goal_v7';

const EVENT_COLORS = [
  { id: 'blue', hex: '#C47B6A', soft: '#FAF2EE', text: '#B26A59', label: '모던 블루' },
  { id: 'indigo', hex: '#7A9480', soft: '#EEF2FF', text: '#4338CA', label: '인디고' },
  { id: 'teal', hex: '#0F766E', soft: '#F0FDFA', text: '#0F766E', label: '에메랄드 틸' },
  { id: 'amber', hex: '#B45309', soft: '#FFFBEB', text: '#B45309', label: '웜 앰버' },
  { id: 'rose', hex: '#BE123C', soft: '#FFF1F2', text: '#BE123C', label: '소프트 로즈' },
  { id: 'violet', hex: '#B88B58', soft: '#F5F3FF', text: '#6D28D9', label: '바이올렛' },
  { id: 'slate', hex: '#334155', soft: '#F1F5F9', text: '#334155', label: '슬레이트' },
  { id: 'orange', hex: '#C2410C', soft: '#FFF7ED', text: '#C2410C', label: '테라코타' }
];

const EVENT_TYPES = [
  { id: 'oneday', label: '원데이 클래스', defaultColor: '#C47B6A' },
  { id: 'outreach', label: '외부 출강', defaultColor: '#7A9480' },
  { id: 'cert', label: '자격증반', defaultColor: '#B88B58' },
  { id: 'order', label: '주문제작 마감', defaultColor: '#B45309' },
  { id: 'milestone', label: '주요 이벤트 · 행사', defaultColor: '#BE123C' },
  { id: 'restock', label: '재료입고 · 휴무', defaultColor: '#334155' }
];

const KANBAN_STAGES = [
  { id: '문의·상담', label: '문의 · 상담', accent: '#64748B' },
  { id: '예약확정', label: '예약 확정', accent: '#C47B6A' },
  { id: '재료준비중', label: '재료 · 도안 준비', accent: '#B45309' },
  { id: '진행완료', label: '진행 · 출고 완료', accent: '#B88B58' },
  { id: '정산완료', label: '결제 · 정산 완료', accent: '#0F766E' }
];

const DEFAULT_CHECKLIST = [
  { id: 'c1', text: '도안 최종 확정 및 A4/실루엣 출력', done: false },
  { id: 'c2', text: '인원수별 재료 · 소모품 키트 패킹', done: false },
  { id: 'c3', text: '현장 세팅 · 택배 발송 확인', done: false },
  { id: 'c4', text: '입금 확인 및 세금계산서/영수증 발행', done: false }
];

const INCOME_CHANNELS = ['원데이 클래스', '외부 출강', '자격증반', '아이디어스', '스마트스토어', '쿠팡', '인스타 DM 주문', '기타 수입'];
const EXPENSE_CATEGORIES = ['재료 구매', '임대·관리비', '포장·택배비', '장비·공구', '마케팅·광고', '교육·자격', '기타 지출'];
const PAYMENT_METHODS = ['계좌이체', '카드결제', '세금계산서', '현금영수증', '플랫폼정산'];

const FIXED_EXPENSE_PRESETS = [
  { title: '공방 월세 및 관리비', category: '임대·관리비', amount: 550000, payment: '계좌이체' },
  { title: '포장재 · 택배비 정산', category: '포장·택배비', amount: 45000, payment: '카드결제' },
  { title: '공방 전기·수도·인터넷', category: '임대·관리비', amount: 85000, payment: '계좌이체' }
];

const SEASON_DDAYS = [
  { m: 2, d: 14, label: '발렌타인·졸업 시즌' },
  { m: 3, d: 2, label: '입학·새학기 토퍼' },
  { m: 5, d: 5, label: '어린이날 체험' },
  { m: 5, d: 8, label: '어버이날 대목' },
  { m: 5, d: 15, label: '스승의날 선물' },
  { m: 9, d: 25, label: '추석 용돈토퍼' },
  { m: 12, d: 25, label: '크리스마스 원데이' }
];

function loadArr(key, fallback = []) {
  try {
    const r = localStorage.getItem(key);
    const p = r ? JSON.parse(r) : fallback;
    return Array.isArray(p) ? p : fallback;
  } catch (_) { return fallback; }
}
function saveVal(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function mkId(p = 'bo') { return `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`; }

export function calcDDayInfo(isoDate) {
  if (!isoDate) return { diff: 999, text: '', urgent: false };
  const parts = String(isoDate).split('-').map(Number);
  if (parts.length !== 3) return { diff: 999, text: '', urgent: false };
  const now = new Date();
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target0 = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
  const diff = Math.round((target0 - today0) / 86400000);
  if (diff === 0) return { diff: 0, text: 'D-DAY', urgent: true };
  if (diff > 0) return { diff, text: `D-${diff}`, urgent: diff <= 3 };
  return { diff, text: `D+${Math.abs(diff)}`, urgent: false };
}


function normalizeKanbanStatus(st) {
  if (KANBAN_STAGES.some((k) => k.id === st)) return st;
  if (st === '결제완료') return '정산완료';
  if (st === '입금대기') return '진행완료';
  return '예약확정';
}

// 홈 런치패드 실시간 요약 지표용 헬퍼
export function getBusinessOsSnapshot() {
  const events = loadArr(BUS_EVENTS_KEY, []);
  const txs = loadArr(BUS_TX_KEY, []);
  const inv = loadArr(BUS_INV_KEY, []);
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const today = todayIso();

  let monthIncome = 0, monthExpense = 0;
  txs.forEach((t) => {
    if (String(t.date || '').startsWith(ym)) {
      if (t.type === 'income') monthIncome += Number(t.amount) || 0;
      else monthExpense += Number(t.amount) || 0;
    }
  });

  const upcomingEvents = events
    .filter((e) => String(e.endDate || e.date || '') >= today)
    .sort((a, b) => (b.isMajor ? 1 : 0) - (a.isMajor ? 1 : 0) || String(a.date).localeCompare(String(b.date)));

  const majorDDays = events
    .filter((e) => e.isMajor && String(e.date || '') >= today)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .slice(0, 3);

  const monthClassCount = events.filter(
    (e) => String(e.date || '').startsWith(ym) && ['oneday', 'outreach', 'cert'].includes(e.type)
  ).length;

  const lowStockItems = inv.filter((it) => (Number(it.stock) || 0) <= (Number(it.minStock) || 0));

  let nextSeason = null, bestDiff = 9999;
  SEASON_DDAYS.forEach((s) => {
    let target = new Date(now.getFullYear(), s.m - 1, s.d);
    let diff = Math.ceil((target.getTime() - now.getTime()) / 86400000);
    if (diff < 0) {
      target = new Date(now.getFullYear() + 1, s.m - 1, s.d);
      diff = Math.ceil((target.getTime() - now.getTime()) / 86400000);
    }
    if (diff < bestDiff) { bestDiff = diff; nextSeason = { label: s.label, dday: diff }; }
  });

  return {
    monthIncome, monthExpense, monthNet: monthIncome - monthExpense,
    monthClassCount, lowStockCount: lowStockItems.length,
    upcomingCount: upcomingEvents.length, upcomingTop: upcomingEvents.slice(0, 3),
    majorDDays, nextSeason
  };
}

function buildDemoBusinessData() {
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1;
  const pad = (n) => String(n).padStart(2, '0');
  const prevM = m === 1 ? 12 : m - 1, prevY = m === 1 ? y - 1 : y;
  const prev2M = prevM === 1 ? 12 : prevM - 1, prev2Y = prevM === 1 ? prevY - 1 : prevY;
  const dPlus = (days) => {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
  };

  const events = [
    { id: 'ev_d1', date: dPlus(1), endDate: dPlus(1), time: '14:00', type: 'oneday', color: '#C47B6A', isMajor: false, craft: '글라스아트', title: '아치 썬캐처 2인 원데이', client: '김서연 외 1명', headcount: 2, unitPrice: 55000, totalAmount: 110000, location: '블라썸 공방', status: '예약확정', syncedTx: false, notes: '브라스 납선 3mm 희망', checklist: DEFAULT_CHECKLIST.map((c, i) => ({ ...c, done: i < 2 })) },
    { id: 'ev_d2', date: dPlus(3), endDate: dPlus(3), time: '10:30', type: 'outreach', color: '#7A9480', isMajor: true, craft: '제스모나이트', title: '김포 양촌초 학부모회 단체 출강', client: '양촌초등학교', headcount: 24, unitPrice: 28000, totalAmount: 672000, location: '양촌초 다목적실', status: '재료준비중', syncedTx: false, notes: '웨이비 트레이 24세트 · 세금계산서 요청', checklist: DEFAULT_CHECKLIST.map((c, i) => ({ ...c, done: i === 0 })) },
    { id: 'ev_d3', date: dPlus(5), endDate: dPlus(6), time: '11:00', type: 'milestone', color: '#BE123C', isMajor: true, craft: '토퍼', title: '김포 플리마켓 팝업 부스 참가', client: '라베니체 플리마켓', headcount: 1, unitPrice: 450000, totalAmount: 450000, location: '김포 라베니체 광장', status: '재료준비중', syncedTx: false, notes: '주말 2일간 신상 토퍼·글라스아트 전시 판매', checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c })) },
    { id: 'ev_d4', date: dPlus(-2), endDate: dPlus(-2), time: '11:00', type: 'outreach', color: '#0F766E', isMajor: false, craft: '슈링클스', title: '청소년 수련관 키링 특강', client: '김포청소년수련관', headcount: 18, unitPrice: 22000, totalAmount: 396000, location: '수련관 2층', status: '정산완료', syncedTx: true, notes: 'UV레진 도밍 포함', checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c, done: true })) },
    { id: 'ev_d5', date: dPlus(8), endDate: dPlus(8), time: '16:00', type: 'order', color: '#B45309', isMajor: false, craft: '생일토퍼', title: '아이디어스 맞춤 토퍼 6건 출고', client: '아이디어스 주문건', headcount: 6, unitPrice: 17000, totalAmount: 102000, location: '택배 발송', status: '문의·상담', syncedTx: false, notes: '샴페인 호일지 4건, 로즈골드 2건', checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c })) }
  ];

  const txs = [
    { id: 'tx_d1', date: dPlus(-2), type: 'income', category: '외부 출강', craft: '슈링클스', title: '김포청소년수련관 18명 출강', amount: 396000, payment: '세금계산서', settled: true, color: '#7A9480', memo: '출강 정산 완료' },
    { id: 'tx_d2', date: dPlus(-1), type: 'income', category: '아이디어스', craft: '토퍼', title: '맞춤 토퍼 주간 정산', amount: 285000, payment: '플랫폼정산', settled: true, color: '#B45309', memo: '16건 판매' },
    { id: 'tx_d3', date: `${y}-${pad(m)}-05`, type: 'income', category: '원데이 클래스', craft: '글라스아트', title: '주말 커플 썬캐처 클래스', amount: 220000, payment: '카드결제', settled: true, color: '#C47B6A', memo: '4인' },
    { id: 'tx_d4', date: `${y}-${pad(m)}-03`, type: 'expense', category: '재료 구매', craft: '글라스아트', title: '마블 글라스 시트지 20종 & 3mm 납선', amount: 145000, payment: '카드결제', settled: true, color: '#BE123C', memo: '출강 예비분 포함' },
    { id: 'tx_d5', date: `${y}-${pad(m)}-01`, type: 'expense', category: '임대·관리비', craft: '공통', title: '공방 월세 및 관리비', amount: 550000, payment: '계좌이체', settled: true, color: '#334155', memo: '고정비' },
    { id: 'tx_d6', date: `${prevY}-${pad(prevM)}-18`, type: 'income', category: '외부 출강', craft: '글라스아트', title: '기업 사내 동호회 출강 20명', amount: 780000, payment: '세금계산서', settled: true, color: '#7A9480', memo: '' },
    { id: 'tx_d7', date: `${prevY}-${pad(prevM)}-12`, type: 'income', category: '스마트스토어', craft: '제스모나이트', title: '웨이비 트레이 온라인 매출', amount: 440000, payment: '플랫폼정산', settled: true, color: '#0F766E', memo: '' },
    { id: 'tx_d8', date: `${prevY}-${pad(prevM)}-08`, type: 'expense', category: '재료 구매', craft: '제스모나이트', title: 'AC100 베이스 5kg + 리퀴드 2kg', amount: 128000, payment: '카드결제', settled: true, color: '#BE123C', memo: '' },
    { id: 'tx_d9', date: `${prev2Y}-${pad(prev2M)}-22`, type: 'income', category: '자격증반', craft: '토퍼', title: '토퍼 창업반 수강료', amount: 650000, payment: '계좌이체', settled: true, color: '#B88B58', memo: '' },
    { id: 'tx_d10', date: `${prev2Y}-${pad(prev2M)}-10`, type: 'expense', category: '포장·택배비', craft: '공통', title: '안전봉투·완충재·택배비', amount: 94000, payment: '카드결제', settled: true, color: '#334155', memo: '' }
  ];

  const inv = [
    { id: 'inv_d1', craft: '글라스아트', name: '3mm 앤틱 브라스 납선 (50m 롤)', spec: '3mm × 50m', stock: 2, minStock: 3, unit: '롤', unitCost: 18500, supplier: '글라스아트몰', url: '' },
    { id: 'inv_d2', craft: '글라스아트', name: '마블 글라스 시트지 (앰버/블루)', spec: 'A4 시트', stock: 18, minStock: 10, unit: '장', unitCost: 2200, supplier: '스튜디오써니', url: '' },
    { id: 'inv_d3', craft: '토퍼', name: '머메이드지 350g 딥차콜', spec: 'A4 100매', stock: 1, minStock: 2, unit: '팩', unitCost: 16500, supplier: '페이퍼몰', url: '' },
    { id: 'inv_d4', craft: '토퍼', name: '미러 샴페인 골드 호일지 280g', spec: 'A4 20매', stock: 6, minStock: 3, unit: '팩', unitCost: 9800, supplier: '페이퍼몰', url: '' },
    { id: 'inv_d5', craft: '제스모나이트', name: 'AC100 베이스 파우더 2.5kg', spec: '2.5kg', stock: 1, minStock: 2, unit: '통', unitCost: 24000, supplier: '제스모나이트코리아', url: '' },
    { id: 'inv_d6', craft: '슈링클스', name: '반투명 화이트 슈링클스 시트', spec: 'A4 20매', stock: 9, minStock: 5, unit: '팩', unitCost: 12000, supplier: '쿠팡', url: '' }
  ];

  const crm = [
    { id: 'crm_d1', name: '양촌초등학교 학부모회', contact: '박지현 담당자', phone: '010-2345-6789', category: '학교·기관 출강', visits: 3, totalSpent: 1680000, memo: '연 2~3회 정기 출강, 세금계산서 발행 필수' },
    { id: 'crm_d2', name: '김포청소년수련관', contact: '이민호 주임', phone: '010-9876-5432', category: '공공기관 출강', visits: 2, totalSpent: 820000, memo: '방학 특강 슈링클스·글라스아트 선호' }
  ];
  return { events, txs, inv, crm };
}

function openQuoteInvoicePrint(ev, logoDataUrl = '') {
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const total = Number(ev.totalAmount) || (Number(ev.headcount || 1) * Number(ev.unitPrice || 0));
  const supply = Math.round(total / 1.1);
  const vat = total - supply;
  const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"/><title>블라썸토퍼 견적서 - ${esc(ev.title)}</title>
  <style>
    @page{size:A4 portrait;margin:0;}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
    body{margin:0;background:#F2ECE4;font-family:'Pretendard','Malgun Gothic',sans-serif;color:#2C2623;}
    .bar{background:#3A322E;color:#fff;padding:10px 18px;display:flex;justify-content:space-between;align-items:center;font-size:12px;}
    .bar button{background:#C47B6A;color:#fff;border:0;padding:7px 16px;border-radius:8px;font-weight:700;cursor:pointer;}
    .page{width:210mm;min-height:297mm;margin:14px auto;background:#fff;padding:18mm 16mm;box-shadow:0 12px 32px rgba(0,0,0,0.08);}
    .top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #3A322E;padding-bottom:6mm;margin-bottom:8mm;}
    h1{margin:0;font-size:22pt;letter-spacing:0.18em;color:#3A322E;}
    .meta{display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-bottom:8mm;font-size:9.5pt;}
    .box{border:1px solid #E6DDD3;border-radius:10px;padding:4mm 5mm;background:#FAF6F0;}
    .box h3{margin:0 0 2.5mm;font-size:8.5pt;color:#C47B6A;letter-spacing:0.08em;}
    .row{display:flex;justify-content:space-between;padding:1mm 0;border-bottom:1px dashed #E6DDD3;}
    .row:last-child{border:0;}
    table{width:100%;border-collapse:collapse;font-size:9.5pt;margin-top:4mm;}
    th{background:#FAF2EE;color:#1E3A8A;padding:3mm;border-top:1.5px solid #3A322E;border-bottom:1px solid #3A322E;text-align:left;}
    td{padding:3.2mm;border-bottom:1px solid #E6DDD3;}
    .right{text-align:right;}.mono{font-family:ui-monospace,monospace;}
    .sum{margin-top:6mm;margin-left:auto;width:85mm;border:1.5px solid #3A322E;border-radius:10px;padding:4mm 5mm;background:#FAF6F0;}
    .sum-total{font-size:13pt;font-weight:800;color:#3A322E;border-top:1px solid #D8CDC2;padding-top:2.5mm;margin-top:2mm;display:flex;justify-content:space-between;}
    .foot{margin-top:14mm;font-size:8.5pt;color:#786C65;line-height:1.7;border-top:1px solid #E6DDD3;padding-top:4mm;}
    @media print{.bar{display:none!important;}body{background:#fff;}.page{margin:0;box-shadow:none;}}
  </style></head><body>
  <div class="bar"><span><strong>블라썸토퍼 공방</strong> · 출강/클래스 견적서 & 거래명세서</span><button onclick="window.print()">인쇄 / PDF 저장</button></div>
  <div class="page">
    <div class="top">
      <div><h1>견 적 서</h1><div style="font-size:9pt;color:#786C65;margin-top:2mm;">QUOTATION / TRANSACTION STATEMENT</div></div>
      <div style="text-align:right;">
        ${logoDataUrl ? `<img src="${logoDataUrl}" style="height:10mm;object-fit:contain;" />` : `<div style="font-weight:800;font-size:13pt;letter-spacing:0.12em;">BLOSSOM TOPPER</div>`}
        <div style="font-size:8.5pt;color:#786C65;margin-top:1mm;">경기도 김포시 · 블라썸토퍼 공방 (@blossom_topper_)</div>
      </div>
    </div>
    <div class="meta">
      <div class="box">
        <h3>수신 (CLIENT)</h3>
        <div class="row"><span>기관 / 고객명</span><strong>${esc(ev.client || '-')}</strong></div>
        <div class="row"><span>진행 일시</span><span class="mono">${esc(ev.date)}${ev.endDate && ev.endDate !== ev.date ? ` ~ ${esc(ev.endDate)}` : ''} ${esc(ev.time || '')}</span></div>
        <div class="row"><span>진행 장소</span><span>${esc(ev.location || '블라썸 공방')}</span></div>
      </div>
      <div class="box">
        <h3>공급자 (SUPPLIER)</h3>
        <div class="row"><span>상호명</span><strong>블라썸토퍼 공방</strong></div>
        <div class="row"><span>발행일자</span><span class="mono">${todayIso()}</span></div>
        <div class="row"><span>진행상태</span><span>${esc(ev.status || '예약확정')}</span></div>
      </div>
    </div>
    <table>
      <thead><tr><th>품목 / 클래스명</th><th>카테고리</th><th class="right">수량/인원</th><th class="right">단가</th><th class="right">합계금액</th></tr></thead>
      <tbody>
        <tr>
          <td><strong>${esc(ev.title)}</strong>${ev.notes ? `<div style="font-size:8pt;color:#786C65;margin-top:1mm;">${esc(ev.notes)}</div>` : ''}</td>
          <td>${esc(ev.craft || '-')}</td>
          <td class="right mono">${Number(ev.headcount || 1)}명(건)</td>
          <td class="right mono">${Number(ev.unitPrice || total).toLocaleString()}원</td>
          <td class="right mono"><strong>${total.toLocaleString()}원</strong></td>
        </tr>
      </tbody>
    </table>
    <div class="sum">
      <div class="row"><span>공급가액</span><span class="mono">${supply.toLocaleString()}원</span></div>
      <div class="row"><span>부가세(포함 기준)</span><span class="mono">${vat.toLocaleString()}원</span></div>
      <div class="sum-total"><span>총 합계금액</span><span class="mono">${total.toLocaleString()}원</span></div>
    </div>
    <div class="foot">
      · 본 견적서는 블라썸토퍼 공방 원데이 클래스 및 외부 출강/주문제작 진행을 위해 발행되었습니다.<br/>
      · 출강 재료 준비 및 도안 세팅은 진행일 5일 전 확정 인원 기준으로 준비됩니다.
    </div>
  </div></body></html>`;
  const w = window.open('', '_blank', 'width=860,height=980');
  if (w) { w.document.open(); w.document.write(html); w.document.close(); }
}

export default function BlossomBusinessOS({
  initialTab = 'dashboard', // 'dashboard' | 'calendar' | 'ledger' | 'inventory'
  isDark = false,
  logoDataUrl = '',
  onNotify,
  onDataChanged
}) {
  const [subTab, setSubTab] = useState(initialTab);
  useEffect(() => { setSubTab(initialTab); }, [initialTab]);

  const [events, setEvents] = useState(() => loadArr(BUS_EVENTS_KEY, []));
  const [txs, setTxs] = useState(() => loadArr(BUS_TX_KEY, []));
  const [inventory, setInventory] = useState(() => loadArr(BUS_INV_KEY, []));
  const [crmList, setCrmList] = useState(() => loadArr(BUS_CRM_KEY, []));
  const [monthlyGoal, setMonthlyGoal] = useState(() => {
    try { return Number(localStorage.getItem(BUS_GOAL_KEY)) || 3000000; } catch (_) { return 3000000; }
  });

  useEffect(() => { saveVal(BUS_EVENTS_KEY, events); onDataChanged?.(); }, [events, onDataChanged]);
  useEffect(() => { saveVal(BUS_TX_KEY, txs); onDataChanged?.(); }, [txs, onDataChanged]);
  useEffect(() => { saveVal(BUS_INV_KEY, inventory); onDataChanged?.(); }, [inventory, onDataChanged]);
  useEffect(() => { saveVal(BUS_CRM_KEY, crmList); onDataChanged?.(); }, [crmList, onDataChanged]);
  useEffect(() => { try { localStorage.setItem(BUS_GOAL_KEY, String(monthlyGoal)); } catch (_) {} }, [monthlyGoal]);

  // 지표 기간 필터 + 차트 호버
  const [periodMode, setPeriodMode] = useState('monthly');
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState(-1);

  // 일정표(달력 / Jira 칸반 / 타임라인) + 확장(Expand) + 드래그 앤 드롭 + Confluence 슬라이드 상세 드로어
  const [scheduleView, setScheduleView] = useState('calendar'); // 'calendar' | 'kanban' | 'timeline'
  const [calendarExpanded, setCalendarExpanded] = useState(false);
  const [calDate, setCalDate] = useState(() => new Date());
  const [selectedDateStr, setSelectedDateStr] = useState(() => todayIso());
  const [draggingEventId, setDraggingEventId] = useState('');
  const [dragOverTarget, setDragOverTarget] = useState('');
  const [detailEventId, setDetailEventId] = useState('');
  const [newCheckText, setNewCheckText] = useState('');

  // 일정 등록 폼
  const [evForm, setEvForm] = useState({
    date: todayIso(), endDate: todayIso(), time: '14:00', type: 'oneday', color: '#C47B6A', isMajor: false,
    craft: '글라스아트', title: '', client: '', headcount: 1, unitPrice: 50000, location: '블라썸 공방', status: '예약확정', notes: ''
  });

  // 가계부(수입·지출) 폼 & 필터
  const [txForm, setTxForm] = useState({
    date: todayIso(), type: 'income', category: '원데이 클래스', craft: '글라스아트',
    title: '', amount: '', payment: '계좌이체', settled: true, color: '#C47B6A', memo: ''
  });
  const [txFilterType, setTxFilterType] = useState('all');
  const [txSearch, setTxSearch] = useState('');

  // 재고 & CRM
  const [invCraftFilter, setInvCraftFilter] = useState('전체');
  const [invForm, setInvForm] = useState({ craft: '글라스아트', name: '', spec: '', stock: 5, minStock: 2, unit: '개', unitCost: 10000, supplier: '', url: '' });
  const [crmForm, setCrmForm] = useState({ name: '', contact: '', phone: '', category: '학교·기관 출강', memo: '' });

  // 글로벌 모던 SaaS 디자인 시스템 (Linear · Notion · Toss Business 스타일 — 녹색 탈피, 맑고 세련된 뉴트럴 + 소프트 블루)
  const ui = isDark
    ? {
        bg: 'bg-[#141210] text-[#F4F4F5]',
        card: 'bg-[#1C1917] border-white/[0.08]',
        panel: 'bg-[#24201D] border-white/[0.07]',
        border: 'border-white/[0.08]',
        muted: 'text-[#A3978F]',
        btn: 'bg-white/[0.05] hover:bg-white/[0.10] border-white/[0.09] text-[#E4E4E7]',
        btnPrimary: 'bg-[#C47B6A] hover:bg-[#B26A59] text-white border-transparent font-bold',
        btnDark: 'bg-[#F4F4F5] hover:bg-white text-[#2C2623] border-transparent font-bold',
        btnWarm: 'bg-[#D97706] hover:bg-[#B45309] text-white border-transparent font-bold',
        input: 'bg-[#24201D] border-white/[0.12] text-[#F4F4F5] placeholder:text-[#786C65] focus:border-[#E0A494]'
      }
    : {
        bg: 'bg-[#F8F4EE] text-[#2C2623]',
        card: 'bg-[#FFFFFF] border-[#E6DDD3] shadow-[0_1px_6px_rgba(15,23,42,0.03)]',
        panel: 'bg-[#F2ECE4] border-[#E6DDD3]',
        border: 'border-[#E6DDD3]',
        muted: 'text-[#786C65]',
        btn: 'bg-[#FAF6F0] hover:bg-[#F2ECE4] border-[#E6DDD3] text-[#4E443E]',
        btnPrimary: 'bg-[#C47B6A] hover:bg-[#B26A59] text-white border-transparent font-bold',
        btnDark: 'bg-[#3A322E] hover:bg-[#4A403B] text-white border-transparent font-bold',
        btnWarm: 'bg-[#B45309] hover:bg-[#92400E] text-white border-transparent font-bold',
        input: 'bg-[#FFFFFF] border-[#D8CDC2] text-[#2C2623] placeholder:text-[#A3978F] focus:border-[#C47B6A]'
      };

  // 주요 이벤트 D-Day 리스트 (상단 핀 티커 바용)
  const pinnedMajorEvents = useMemo(() => {
    const today = todayIso();
    return events
      .filter((e) => e.isMajor || e.type === 'milestone')
      .map((e) => ({ ...e, dday: calcDDayInfo(e.date) }))
      .filter((e) => e.date >= today || e.dday.diff >= -3)
      .sort((a, b) => a.dday.diff - b.dday.diff)
      .slice(0, 6);
  }, [events]);

  // 기간별 자동 경영 집계 엔진
  const analytics = useMemo(() => {
    const now = new Date();
    const yr = Number(selectedYear) || now.getFullYear();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const yearTxs = txs.filter((t) => String(t.date || '').startsWith(String(yr)));
    const yearEvents = events.filter((e) => String(e.date || '').startsWith(String(yr)));

    let totalIncome = 0, totalExpense = 0, unsettledIncome = 0;
    yearTxs.forEach((t) => {
      if (t.type === 'income') {
        totalIncome += Number(t.amount) || 0;
        if (t.settled === false) unsettledIncome += Number(t.amount) || 0;
      } else totalExpense += Number(t.amount) || 0;
    });

    const curMonthIncome = txs
      .filter((t) => t.type === 'income' && String(t.date || '').startsWith(ym))
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);

    const outreachEvents = yearEvents.filter((e) => e.type === 'outreach');
    const classEvents = yearEvents.filter((e) => ['oneday', 'outreach', 'cert'].includes(e.type));
    const totalStudents = classEvents.reduce((s, e) => s + (Number(e.headcount) || 0), 0);

    let buckets = [];
    if (periodMode === 'weekly') {
      for (let w = 7; w >= 0; w--) {
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - w * 7);
        const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6);
        const sIso = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
        const eIso = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
        const inc = txs.filter((t) => t.type === 'income' && t.date >= sIso && t.date <= eIso).reduce((s, t) => s + (Number(t.amount) || 0), 0);
        const exp = txs.filter((t) => t.type === 'expense' && t.date >= sIso && t.date <= eIso).reduce((s, t) => s + (Number(t.amount) || 0), 0);
        const clsCnt = events.filter((e) => ['oneday', 'outreach', 'cert'].includes(e.type) && e.date >= sIso && e.date <= eIso).length;
        buckets.push({ label: `${start.getMonth() + 1}/${start.getDate()}`, income: inc, expense: exp, net: inc - exp, classCnt: clsCnt });
      }
    } else if (periodMode === 'monthly') {
      for (let m = 1; m <= 12; m++) {
        const key = `${yr}-${String(m).padStart(2, '0')}`;
        const inc = yearTxs.filter((t) => t.type === 'income' && String(t.date).startsWith(key)).reduce((s, t) => s + (Number(t.amount) || 0), 0);
        const exp = yearTxs.filter((t) => t.type === 'expense' && String(t.date).startsWith(key)).reduce((s, t) => s + (Number(t.amount) || 0), 0);
        const clsCnt = yearEvents.filter((e) => ['oneday', 'outreach', 'cert'].includes(e.type) && String(e.date).startsWith(key)).length;
        buckets.push({ label: `${m}월`, income: inc, expense: exp, net: inc - exp, classCnt: clsCnt });
      }
    } else if (periodMode === 'quarterly') {
      for (let q = 1; q <= 4; q++) {
        const months = [(q - 1) * 3 + 1, (q - 1) * 3 + 2, (q - 1) * 3 + 3].map((m) => `${yr}-${String(m).padStart(2, '0')}`);
        const inc = yearTxs.filter((t) => t.type === 'income' && months.some((mk) => String(t.date).startsWith(mk))).reduce((s, t) => s + (Number(t.amount) || 0), 0);
        const exp = yearTxs.filter((t) => t.type === 'expense' && months.some((mk) => String(t.date).startsWith(mk))).reduce((s, t) => s + (Number(t.amount) || 0), 0);
        const clsCnt = yearEvents.filter((e) => ['oneday', 'outreach', 'cert'].includes(e.type) && months.some((mk) => String(e.date).startsWith(mk))).length;
        buckets.push({ label: `Q${q}`, income: inc, expense: exp, net: inc - exp, classCnt: clsCnt });
      }
    } else {
      for (let yIter = yr - 2; yIter <= yr + 1; yIter++) {
        const yStr = String(yIter);
        const inc = txs.filter((t) => t.type === 'income' && String(t.date).startsWith(yStr)).reduce((s, t) => s + (Number(t.amount) || 0), 0);
        const exp = txs.filter((t) => t.type === 'expense' && String(t.date).startsWith(yStr)).reduce((s, t) => s + (Number(t.amount) || 0), 0);
        const clsCnt = events.filter((e) => ['oneday', 'outreach', 'cert'].includes(e.type) && String(e.date).startsWith(yStr)).length;
        buckets.push({ label: `${yIter}`, income: inc, expense: exp, net: inc - exp, classCnt: clsCnt });
      }
    }

    const channelMap = {};
    yearTxs.forEach((t) => {
      if (t.type === 'income') channelMap[t.category] = (channelMap[t.category] || 0) + (Number(t.amount) || 0);
    });
    const donutColors = ['#C47B6A', '#7A9480', '#0F766E', '#B45309', '#BE123C', '#B88B58'];
    const incomeChannels = Object.entries(channelMap)
      .map(([name, val]) => ({ name, val }))
      .sort((a, b) => b.val - a.val)
      .map((item, idx) => ({ ...item, color: donutColors[idx % donutColors.length] }));

    const craftCounts = {};
    classEvents.forEach((e) => {
      const k = e.craft || '기타';
      if (!craftCounts[k]) craftCounts[k] = { name: k, count: 0, students: 0 };
      craftCounts[k].count += 1;
      craftCounts[k].students += Number(e.headcount) || 0;
    });

    const maxBucketVal = Math.max(100000, ...buckets.map((b) => Math.max(b.income, b.expense, Math.abs(b.net))));

    return {
      totalIncome, totalExpense, netProfit: totalIncome - totalExpense, unsettledIncome,
      vatReserve: Math.max(0, Math.round((totalIncome - totalExpense) * 0.1)),
      marginPct: totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0,
      curMonthIncome,
      goalPct: monthlyGoal > 0 ? Math.min(100, Math.round((curMonthIncome / monthlyGoal) * 100)) : 0,
      outreachCount: outreachEvents.length, totalClassCount: classEvents.length, totalStudents,
      buckets, maxBucketVal, incomeChannels,
      craftRanking: Object.values(craftCounts).sort((a, b) => b.count - a.count)
    };
  }, [txs, events, periodMode, selectedYear, monthlyGoal]);

  // 캘린더 날짜 셀 (멀티데이 일정 date ~ endDate 모두 반영!)
  const calendarDays = useMemo(() => {
    const y = calDate.getFullYear(), m = calDate.getMonth();
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayItems = events.filter((e) => {
        const s = e.date || '';
        const en = e.endDate && e.endDate >= s ? e.endDate : s;
        return iso >= s && iso <= en;
      });
      cells.push({ day: d, iso, items: dayItems });
    }
    return cells;
  }, [calDate, events]);

  // 일정 CRUD & Jira/Confluence 드래그 앤 드롭 핸들러
  const updateEvent = (id, patch) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!evForm.title.trim()) return onNotify?.('일정 제목을 입력해 주세요.');
    const totalAmount = Math.max(0, Number(evForm.headcount || 1) * Number(evForm.unitPrice || 0));
    const endD = evForm.endDate && evForm.endDate >= evForm.date ? evForm.endDate : evForm.date;
    const item = {
      ...evForm, id: mkId('ev'), endDate: endD, totalAmount, syncedTx: false,
      checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c }))
    };
    setEvents((prev) => [item, ...prev]);
    setEvForm((p) => ({ ...p, title: '', client: '', notes: '', isMajor: false }));
    onNotify?.(`[${item.title}] 일정이 등록되었습니다.`);
  };

  const handleSyncEventToLedger = (ev) => {
    if (ev.syncedTx) return onNotify?.('이미 수입 장부에 반영된 일정입니다.');
    const chLabel = ev.type === 'outreach' ? '외부 출강' : ev.type === 'cert' ? '자격증반' : ev.type === 'order' ? '아이디어스' : '원데이 클래스';
    const amt = Number(ev.totalAmount) || (Number(ev.headcount || 1) * Number(ev.unitPrice || 0));
    if (amt <= 0) return onNotify?.('금액이 0원입니다. 금액을 먼저 입력해 주세요.');
    setTxs((prev) => [{
      id: mkId('tx'), date: ev.date, type: 'income', category: chLabel, craft: ev.craft || '공통',
      title: `${ev.title} (${ev.client || `${ev.headcount}명`})`, amount: amt, payment: '계좌이체', settled: true, color: ev.color || '#C47B6A', memo: '일정표 자동 연동'
    }, ...prev]);
    updateEvent(ev.id, { status: '정산완료', syncedTx: true });
    onNotify?.(`${amt.toLocaleString()}원이 수입 장부에 자동 기록되었습니다!`);
  };

  // 달력 날짜 드롭 -> 멀티데이 기간을 유지한 채 날짜 이동!
  const handleDropEventOnDate = (targetIso) => {
    if (!draggingEventId) return;
    const ev = events.find((x) => x.id === draggingEventId);
    if (!ev || ev.date === targetIso) { setDraggingEventId(''); setDragOverTarget(''); return; }
    const oldStart = new Date(ev.date);
    const oldEnd = new Date(ev.endDate || ev.date);
    const spanDays = Math.max(0, Math.round((oldEnd.getTime() - oldStart.getTime()) / 86400000));
    const newStart = new Date(targetIso);
    const newEnd = new Date(newStart.getFullYear(), newStart.getMonth(), newStart.getDate() + spanDays);
    const newEndIso = `${newEnd.getFullYear()}-${String(newEnd.getMonth() + 1).padStart(2, '0')}-${String(newEnd.getDate()).padStart(2, '0')}`;
    updateEvent(ev.id, { date: targetIso, endDate: newEndIso });
    setSelectedDateStr(targetIso);
    setDraggingEventId(''); setDragOverTarget('');
    onNotify?.(`[${ev.title}] → ${targetIso}로 일정이 이동되었습니다.`);
  };

  // Jira 칸반 보드 컬럼 드롭 -> 상태 변경 (+ 정산완료 드롭 시 수입 장부 원터치 연동!)
  const handleDropEventOnKanban = (stageId) => {
    if (!draggingEventId) return;
    const ev = events.find((x) => x.id === draggingEventId);
    if (!ev) { setDraggingEventId(''); setDragOverTarget(''); return; }
    updateEvent(ev.id, { status: stageId });
    setDraggingEventId(''); setDragOverTarget('');
    if (stageId === '정산완료' && !ev.syncedTx && Number(ev.totalAmount) > 0) {
      handleSyncEventToLedger(ev);
    } else {
      onNotify?.(`[${ev.title}] → [${stageId}] 단계로 이동했습니다.`);
    }
  };

  const handleAddTx = (e) => {
    e.preventDefault();
    const amt = Number(String(txForm.amount).replace(/[^0-9]/g, ''));
    if (!txForm.title.trim() || !amt) return onNotify?.('내역과 금액을 입력해 주세요.');
    setTxs((prev) => [{ ...txForm, id: mkId('tx'), amount: amt }, ...prev]);
    setTxForm((p) => ({ ...p, title: '', amount: '', memo: '' }));
    onNotify?.(`${txForm.type === 'income' ? '수입' : '지출'} ${amt.toLocaleString()}원 기록 완료`);
  };

  const handleQuickFixedExpense = (preset) => {
    setTxs((prev) => [{
      id: mkId('tx'), date: todayIso(), type: 'expense', category: preset.category, craft: '공통',
      title: preset.title, amount: preset.amount, payment: preset.payment, settled: true, color: '#334155', memo: '고정비 원터치 등록'
    }, ...prev]);
    onNotify?.(`[${preset.title}] ${preset.amount.toLocaleString()}원이 지출 장부에 기록되었습니다.`);
  };

  const handleAddInventory = (e) => {
    e.preventDefault();
    if (!invForm.name.trim()) return onNotify?.('재료명을 입력해 주세요.');
    setInventory((prev) => [{ ...invForm, id: mkId('inv'), stock: Number(invForm.stock) || 0, minStock: Number(invForm.minStock) || 0, unitCost: Number(invForm.unitCost) || 0 }, ...prev]);
    setInvForm((p) => ({ ...p, name: '', spec: '', url: '' }));
    onNotify?.('재료가 재고 현황표에 등록되었습니다.');
  };

  const handleAdjustStock = (id, delta, recordExpense = false) => {
    const target = inventory.find((x) => x.id === id);
    if (!target) return;
    setInventory((prev) => prev.map((it) => (it.id === id ? { ...it, stock: Math.max(0, (Number(it.stock) || 0) + delta) } : it)));
    if (recordExpense && delta > 0 && target.unitCost > 0) {
      const cost = delta * Number(target.unitCost);
      setTxs((prev) => [{
        id: mkId('tx'), date: todayIso(), type: 'expense', category: '재료 구매', craft: target.craft || '공통',
        title: `${target.name} ${delta}${target.unit || '개'} 입고`, amount: cost, payment: '카드결제', settled: true, color: '#BE123C', memo: target.supplier || ''
      }, ...prev]);
      onNotify?.(`재고 +${delta} 입고 및 재료비 ${cost.toLocaleString()}원 지출 자동 기록 완료!`);
    }
  };

  const handleAddCrm = (e) => {
    e.preventDefault();
    if (!crmForm.name.trim()) return onNotify?.('기관명 또는 고객명을 입력해 주세요.');
    setCrmList((prev) => [{ ...crmForm, id: mkId('crm'), visits: 1, totalSpent: 0 }, ...prev]);
    setCrmForm({ name: '', contact: '', phone: '', category: '학교·기관 출강', memo: '' });
    onNotify?.('출강 기관/고객이 등록되었습니다.');
  };

  const handleExportLedgerCsv = () => {
    const header = ['날짜', '구분', '정산상태', '카테고리/채널', '공방품목', '내역', '금액(원)', '결제/증빙', '메모'];
    const rows = txs.map((t) => [
      t.date, t.type === 'income' ? '수입' : '지출', t.settled === false ? '예정/미수' : '정산완료', t.category, t.craft,
      `"${String(t.title || '').replace(/"/g, '""')}"`, t.amount, t.payment, `"${String(t.memo || '').replace(/"/g, '""')}"`
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = `BlossomTopper_수입지출장부_${todayIso()}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify?.('세무·엑셀용 한글 CSV 장부가 저장되었습니다!');
  };

  const handleLoadDemoData = () => {
    const demo = buildDemoBusinessData();
    setEvents(demo.events); setTxs(demo.txs); setInventory(demo.inv); setCrmList(demo.crm);
    onNotify?.('샘플 공방 경영 데이터가 채워졌습니다. 달력과 칸반 보드에서 카드를 드래그해 보세요!');
  };

  const handleClearAllBusinessData = () => {
    if (!window.confirm('등록된 공방 일정·수입지출·재고·CRM 데이터를 모두 비우시겠습니까?')) return;
    setEvents([]); setTxs([]); setInventory([]); setCrmList([]); setDetailEventId('');
    onNotify?.('모든 경영 데이터가 초기화되었습니다.');
  };

  const filteredTxs = useMemo(() => (
    txs
      .filter((t) => (txFilterType === 'all' ? true : t.type === txFilterType))
      .filter((t) => !txSearch.trim() || `${t.title} ${t.category} ${t.craft} ${t.memo}`.toLowerCase().includes(txSearch.toLowerCase()))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
  ), [txs, txFilterType, txSearch]);

  const lowStockList = useMemo(() => inventory.filter((it) => (Number(it.stock) || 0) <= (Number(it.minStock) || 0)), [inventory]);
  const filteredInventory = useMemo(() => (invCraftFilter === '전체' ? inventory : inventory.filter((i) => i.craft === invCraftFilter)), [inventory, invCraftFilter]);
  const selectedDayEvents = useMemo(() => events.filter((e) => selectedDateStr >= e.date && selectedDateStr <= (e.endDate || e.date)), [events, selectedDateStr]);
  const detailEvent = useMemo(() => events.find((e) => e.id === detailEventId) || null, [events, detailEventId]);

  return (
    <div className={`h-full w-full flex flex-col overflow-hidden relative ${ui.bg}`}>
      {/* 상단 비즈니스 OS 네비게이션 (모바일 가로 스와이프 1줄 · 터치 40px · 줄바꿈 0%) */}
      <div className={`shrink-0 px-3.5 sm:px-4 py-2 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb ${ui.card}`}>
        <div className="flex items-center gap-1.5 shrink-0">
          {[
            { id: 'dashboard', label: '경영 지표', icon: BarChart3 },
            { id: 'calendar', label: '일정 · 칸반', icon: CalendarIcon },
            { id: 'ledger', label: '가계부 · 장부', icon: Wallet },
            { id: 'inventory', label: `재료 · CRM${lowStockList.length ? ` (${lowStockList.length})` : ''}`, icon: Package }
          ].map((tb) => {
            const IC = tb.icon;
            return (
              <button key={tb.id} type="button" onClick={() => setSubTab(tb.id)} className={`h-9.5 px-3.5 rounded-xl border text-[12.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${subTab === tb.id ? ui.btnDark : ui.btn}`}>
                <IC className="w-4 h-4 shrink-0" /> <span>{tb.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 pl-2">
          {txs.length === 0 && events.length === 0 && (
            <button type="button" onClick={handleLoadDemoData} className={`h-9 px-3 rounded-xl text-[12px] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${ui.btnPrimary}`}>
              <Sparkles className="w-3.5 h-3.5 shrink-0" /> 샘플 체험
            </button>
          )}
          {(txs.length > 0 || events.length > 0 || inventory.length > 0) && (
            <button type="button" onClick={handleClearAllBusinessData} className={`h-9 px-3 rounded-xl border text-[11.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}>
              <RefreshCw className="w-3.5 h-3.5 shrink-0" /> 초기화
            </button>
          )}
          <button type="button" onClick={handleExportLedgerCsv} className={`h-9 px-3 rounded-xl border text-[12px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}>
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#0F766E] shrink-0" /> CSV
          </button>
        </div>
      </div>

      {/* 주요 이벤트 D-Day 핀 티커 바 (Milestone D-Day Bar) */}
      {pinnedMajorEvents.length > 0 && (
        <div className={`shrink-0 px-3.5 sm:px-4 py-1.5 border-b flex items-center gap-2 overflow-x-auto no-sb ${isDark ? 'bg-[#181513] border-white/[0.06]' : 'bg-[#F3F5FA] border-[#E6DDD3]'}`}>
          <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wider text-[#C47B6A] dark:text-[#E0A494] inline-flex items-center gap-1">
            <Flag className="w-3 h-3" /> MAJOR D-DAY
          </span>
          {pinnedMajorEvents.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => { setSubTab('calendar'); setDetailEventId(ev.id); }}
              className={`shrink-0 h-7 px-2.5 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.01] ${ui.card}`}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ev.color || '#C47B6A' }} />
              <span className="font-mono font-extrabold text-[10.5px]" style={{ color: ev.dday.urgent ? '#BE123C' : (ev.color || '#C47B6A') }}>{ev.dday.text}</span>
              <span className="max-w-[160px] truncate">{ev.title}</span>
              <span className={`text-[9.5px] font-mono ${ui.muted}`}>{ev.date.slice(5)}</span>
            </button>
          ))}
        </div>
      )}

      {/* 본문 스크롤 영역 (모바일 관성 스크롤 & 하단 탭바 여백 확보) */}
      <div style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-3.5 pb-24 md:pb-8 sm:p-5">
        <div className="max-w-[1380px] mx-auto space-y-5">
          {/* =================================================================
              TAB 1: 경영 지표 · 리포트 (복합 바+추세선 차트 & 채널 도넛 차트)
          ================================================================= */}
          {subTab === 'dashboard' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'weekly', l: '주별 (8주)' },
                    { id: 'monthly', l: '월별 (1~12월)' },
                    { id: 'quarterly', l: '분기별 (Q1~Q4)' },
                    { id: 'yearly', l: '연간 추이' }
                  ].map((p) => (
                    <button key={p.id} type="button" onClick={() => setPeriodMode(p.id)} className={`h-8 px-3 rounded-lg border text-[11.5px] font-bold cursor-pointer ${periodMode === p.id ? ui.btnDark : ui.btn}`}>{p.l}</button>
                  ))}
                  <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-mono font-bold outline-none ${ui.input}`}>
                    {[2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}년</option>)}
                  </select>
                </div>

                {/* 월 매출 목표 게이지 */}
                <div className={`px-3.5 py-1.5 rounded-xl border flex items-center gap-3 text-[11px] ${ui.card}`}>
                  <span className={ui.muted}>월 목표 매출</span>
                  <input type="number" step={500000} value={monthlyGoal} onChange={(e) => setMonthlyGoal(Math.max(100000, Number(e.target.value) || 0))} className={`w-24 h-6.5 px-2 rounded border font-mono text-right font-bold outline-none ${ui.input}`} />
                  <div className="w-24 h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div className="h-full bg-[#C47B6A] transition-all" style={{ width: `${analytics.goalPct}%` }} />
                  </div>
                  <span className="font-mono font-extrabold text-[#C47B6A] dark:text-[#E0A494]">{analytics.goalPct}%</span>
                </div>
              </div>

              {/* 4대 모던 KPI 카드 */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  { label: `${selectedYear}년 총 수입`, val: `${analytics.totalIncome.toLocaleString()}원`, sub: `이번 달 ${analytics.curMonthIncome.toLocaleString()}원${analytics.unsettledIncome > 0 ? ` · 미수 ${analytics.unsettledIncome.toLocaleString()}원` : ''}`, icon: TrendingUp, accent: '#0F766E' },
                  { label: `${selectedYear}년 총 지출`, val: `${analytics.totalExpense.toLocaleString()}원`, sub: `재료·고정비·운영비 합계`, icon: TrendingDown, accent: '#BE123C' },
                  { label: `${selectedYear}년 순수익`, val: `${analytics.netProfit.toLocaleString()}원`, sub: `순이익률 ${analytics.marginPct}% · 부가세 적립 권장 ${analytics.vatReserve.toLocaleString()}원`, icon: Wallet, accent: '#C47B6A' },
                  { label: `클래스 · 외부 출강`, val: `${analytics.totalClassCount}회 (출강 ${analytics.outreachCount}회)`, sub: `누적 수강생 ${analytics.totalStudents}명 · 부족재고 ${lowStockList.length}건`, icon: Briefcase, accent: '#7A9480' }
                ].map((k) => {
                  const IC = k.icon;
                  return (
                    <div key={k.label} className={`rounded-2xl border p-4 space-y-1.5 ${ui.card}`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-[11px] font-semibold ${ui.muted}`}>{k.label}</span>
                        <span className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${k.accent}18`, color: k.accent }}><IC className="w-3.5 h-3.5" /></span>
                      </div>
                      <div className="text-[18px] sm:text-[21px] font-extrabold font-mono tracking-tight">{k.val}</div>
                      <div className={`text-[10.5px] truncate ${ui.muted}`}>{k.sub}</div>
                    </div>
                  );
                })}
              </div>

              {/* 복합 SVG 차트(수입/지출 바 + 순수익 꺾은선) + 채널 도넛 차트 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className={`lg:col-span-8 rounded-2xl border p-5 space-y-3 ${ui.card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[14px] font-extrabold">기간별 수입 · 지출 · 순수익 추이</h3>
                      <p className={`text-[11px] ${ui.muted}`}>막대 위에 마우스를 올리면 상세 금액과 출강 횟수가 표시됩니다.</p>
                    </div>
                    <div className="flex items-center gap-3 text-[10.5px]">
                      <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#C47B6A]" /> 수입</span>
                      <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#E11D48]/65" /> 지출</span>
                      <span className="inline-flex items-center gap-1"><span className="w-3 h-0.5 bg-[#0F766E]" /> 순수익 추세</span>
                    </div>
                  </div>

                  {/* 호버 상세 뱃지 */}
                  <div className="h-5 text-[11px] font-mono">
                    {hoveredBucketIdx >= 0 && analytics.buckets[hoveredBucketIdx] ? (
                      <div className="inline-flex items-center gap-3 px-2.5 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.07]">
                        <strong>{analytics.buckets[hoveredBucketIdx].label}</strong>
                        <span className="text-[#C47B6A]">수입 {analytics.buckets[hoveredBucketIdx].income.toLocaleString()}원</span>
                        <span className="text-[#BE123C]">지출 {analytics.buckets[hoveredBucketIdx].expense.toLocaleString()}원</span>
                        <span className="text-[#0F766E] font-bold">순수익 {analytics.buckets[hoveredBucketIdx].net.toLocaleString()}원</span>
                        <span>수업 {analytics.buckets[hoveredBucketIdx].classCnt}회</span>
                      </div>
                    ) : <span className={ui.muted}>기간 막대에 마우스를 올려 세부 수치를 확인하세요</span>}
                  </div>

                  <div className="w-full h-[225px]">
                    <svg viewBox="0 0 640 210" className="w-full h-full overflow-visible">
                      {[0, 0.25, 0.5, 0.75, 1].map((r) => (
                        <g key={r}>
                          <line x1="38" y1={174 - r * 144} x2="632" y2={174 - r * 144} stroke={isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9'} strokeWidth="1" />
                          <text x="32" y={177 - r * 144} textAnchor="end" fontSize="9" fontFamily="monospace" fill={isDark ? '#786C65' : '#94A3B8'}>
                            {Math.round((analytics.maxBucketVal * r) / 10000)}만
                          </text>
                        </g>
                      ))}

                      {/* 수입/지출 바 */}
                      {analytics.buckets.map((b, idx) => {
                        const slotW = 590 / Math.max(1, analytics.buckets.length);
                        const cx = 42 + idx * slotW + slotW / 2;
                        const bw = Math.min(18, slotW * 0.28);
                        const incH = (b.income / analytics.maxBucketVal) * 144;
                        const expH = (b.expense / analytics.maxBucketVal) * 144;
                        return (
                          <g key={b.label} onMouseEnter={() => setHoveredBucketIdx(idx)} onMouseLeave={() => setHoveredBucketIdx(-1)} style={{ cursor: 'pointer' }}>
                            <rect x={cx - slotW / 2} y="24" width={slotW} height="156" fill={hoveredBucketIdx === idx ? (isDark ? 'rgba(255,255,255,0.03)' : 'rgba(37,99,235,0.04)') : 'transparent'} rx="6" />
                            <rect x={cx - bw - 1.5} y={174 - incH} width={bw} height={Math.max(2, incH)} rx="4" fill="#C47B6A" opacity={hoveredBucketIdx === idx ? 1 : 0.85} />
                            <rect x={cx + 1.5} y={174 - expH} width={bw} height={Math.max(2, expH)} rx="4" fill="#E11D48" opacity={hoveredBucketIdx === idx ? 0.85 : 0.55} />
                            {b.classCnt > 0 && <text x={cx} y={Math.min(164, 174 - Math.max(incH, expH) - 7)} textAnchor="middle" fontSize="9" fontWeight="700" fill="#7A9480">{b.classCnt}회</text>}
                            <text x={cx} y="194" textAnchor="middle" fontSize="9.5" fill={isDark ? '#A3978F' : '#64748B'}>{b.label}</text>
                          </g>
                        );
                      })}

                      {/* 순수익 꺾은선 추세선 */}
                      {analytics.buckets.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#0F766E"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          pointerEvents="none"
                          points={analytics.buckets.map((b, idx) => {
                            const slotW = 590 / Math.max(1, analytics.buckets.length);
                            const cx = 42 + idx * slotW + slotW / 2;
                            const py = 174 - (Math.max(0, b.net) / analytics.maxBucketVal) * 144;
                            return `${cx.toFixed(1)},${py.toFixed(1)}`;
                          }).join(' ')}
                        />
                      )}
                    </svg>
                  </div>
                </div>

                {/* 우측: 채널별 매출 도넛 차트 & 품목별 출강 횟수 */}
                <div className={`lg:col-span-4 rounded-2xl border p-5 space-y-4 ${ui.card}`}>
                  <div className="space-y-3">
                    <h3 className="text-[13.5px] font-extrabold">채널별 매출 도넛 분석</h3>
                    {analytics.incomeChannels.length === 0 ? (
                      <p className={`text-[11px] py-4 text-center ${ui.muted}`}>수입 내역을 기록하면 채널별 도넛 차트가 그려집니다.</p>
                    ) : (
                      <div className="flex items-center gap-4">
                        <svg viewBox="0 0 100 100" className="w-24 h-24 shrink-0 -rotate-90">
                          <circle cx="50" cy="50" r="36" fill="none" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9'} strokeWidth="14" />
                          {(() => {
                            const C = 2 * Math.PI * 36;
                            let offset = 0;
                            return analytics.incomeChannels.map((ch) => {
                              const pct = analytics.totalIncome > 0 ? ch.val / analytics.totalIncome : 0;
                              const seg = pct * C;
                              const el = <circle key={ch.name} cx="50" cy="50" r="36" fill="none" stroke={ch.color} strokeWidth="14" strokeDasharray={`${seg} ${C}`} strokeDashoffset={-offset} />;
                              offset += seg;
                              return el;
                            });
                          })()}
                        </svg>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          {analytics.incomeChannels.slice(0, 5).map((ch) => {
                            const pct = analytics.totalIncome > 0 ? Math.round((ch.val / analytics.totalIncome) * 100) : 0;
                            return (
                              <div key={ch.name} className="flex items-center justify-between gap-1.5 text-[10.5px]">
                                <span className="inline-flex items-center gap-1.5 truncate"><span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: ch.color }} /><span className="truncate font-semibold">{ch.name}</span></span>
                                <span className="font-mono font-bold shrink-0">{pct}%</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className={`pt-3.5 border-t space-y-2 ${ui.border}`}>
                    <h3 className="text-[13px] font-extrabold">품목별 원데이 · 출강 횟수</h3>
                    {analytics.craftRanking.length === 0 ? (
                      <p className={`text-[11px] ${ui.muted}`}>달력/칸반에 일정을 등록하면 품목별 실적이 집계됩니다.</p>
                    ) : analytics.craftRanking.map((cr) => (
                      <div key={cr.name} className={`px-3 py-2 rounded-xl border flex items-center justify-between text-[11.5px] ${ui.panel}`}>
                        <span className="font-bold">{cr.name}</span>
                        <span className="font-mono text-[11px] font-bold text-[#C47B6A] dark:text-[#E0A494]">{cr.count}회 · {cr.students}명</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* =================================================================
              TAB 2: 공방 일정표 — 월간 달력(드래그) · Jira 칸반 보드(드래그) · 타임라인 + 확장 보기
          ================================================================= */}
          {subTab === 'calendar' && (
            <div className="space-y-3.5">
              {/* 뷰 스위처 + 확장 보기 버튼 (모바일 3등분 세그먼트 · 절대 줄바꿈 없음) */}
              <div className="flex items-center justify-between gap-2 overflow-x-auto no-sb">
                <div className="flex items-center gap-1.5 shrink-0">
                  {[
                    { id: 'calendar', l: '월간 달력', ic: CalendarIcon },
                    { id: 'kanban', l: '칸반 보드', ic: Columns3 },
                    { id: 'timeline', l: 'D-Day 목록', ic: List }
                  ].map((vw) => {
                    const IC = vw.ic;
                    return (
                      <button key={vw.id} type="button" onClick={() => setScheduleView(vw.id)} className={`h-9.5 px-3.5 rounded-xl border text-[12.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${scheduleView === vw.id ? ui.btnPrimary : ui.btn}`}>
                        <IC className="w-4 h-4 shrink-0" /> <span>{vw.l}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="hidden md:flex items-center gap-2 shrink-0">
                  <span className={`hidden xl:inline text-[11.5px] ${ui.muted}`}>카드를 드래그해 날짜·상태를 옮기고 클릭하면 상세 편집이 열립니다.</span>
                  {scheduleView === 'calendar' && (
                    <button type="button" onClick={() => setCalendarExpanded((v) => !v)} className={`h-9 px-3 rounded-xl border text-[12px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${calendarExpanded ? ui.btnDark : ui.btn}`}>
                      {calendarExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                      <span>{calendarExpanded ? '기본 보기' : '달력 확장'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* VIEW A: 월간 달력 (드래그 앤 드롭 날짜 이동 + 멀티데이 + 커스텀 색상 + 확장 지원) */}
              {scheduleView === 'calendar' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className={`${calendarExpanded ? 'lg:col-span-12' : 'lg:col-span-8'} rounded-2xl border p-4 space-y-3 ${ui.card}`}>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setCalDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`}><ChevronLeft className="w-4 h-4" /></button>
                        <h3 className="text-[16px] font-extrabold font-mono">{calDate.getFullYear()}년 {calDate.getMonth() + 1}월</h3>
                        <button type="button" onClick={() => setCalDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))} className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`}><ChevronRight className="w-4 h-4" /></button>
                        <button type="button" onClick={() => { const n = new Date(); setCalDate(n); setSelectedDateStr(todayIso()); }} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>오늘</button>
                      </div>
                      <span className={`text-[10.5px] ${ui.muted}`}>일정을 드래그해 다른 날짜에 놓으면 즉시 변경됩니다</span>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold">
                      {['일', '월', '화', '수', '목', '금', '토'].map((w, i) => (
                        <div key={w} className={`py-1 ${i === 0 ? 'text-[#BE123C]' : i === 6 ? 'text-[#C47B6A]' : ui.muted}`}>{w}</div>
                      ))}
                      {calendarDays.map((cell, idx) => {
                        if (!cell) return <div key={`empty_${idx}`} className={calendarExpanded ? 'h-12 md:h-[112px]' : 'h-12 md:h-[88px]'} />;
                        const isSel = cell.iso === selectedDateStr;
                        const isToday = cell.iso === todayIso();
                        const isDropOver = dragOverTarget === `day_${cell.iso}`;
                        return (
                          <div
                            key={cell.iso}
                            onClick={() => { setSelectedDateStr(cell.iso); setEvForm((p) => ({ ...p, date: cell.iso, endDate: cell.iso })); }}
                            onDragOver={(e) => { e.preventDefault(); setDragOverTarget(`day_${cell.iso}`); }}
                            onDragLeave={() => { if (dragOverTarget === `day_${cell.iso}`) setDragOverTarget(''); }}
                            onDrop={(e) => { e.preventDefault(); handleDropEventOnDate(cell.iso); }}
                            className={`${calendarExpanded ? 'h-12 md:h-[112px]' : 'h-12 md:h-[88px]'} p-1 md:p-1.5 rounded-xl border text-left flex flex-col items-center md:items-stretch justify-between transition-all cursor-pointer overflow-hidden ${
                              isDropOver
                                ? 'border-[#C47B6A] bg-[#FAF2EE] dark:bg-[#C47B6A]/20 ring-2 ring-[#C47B6A]'
                                : isSel
                                ? 'border-[#C47B6A] ring-1 ring-[#C47B6A]/40 bg-[#FAF2EE]/70 dark:bg-[#C47B6A]/15'
                                : `${ui.panel} hover:border-[#C47B6A]/40`
                            }`}
                          >
                            <div className="flex items-center justify-center md:justify-between w-full">
                              <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11.5px] font-mono font-bold ${isToday ? 'bg-[#C47B6A] text-white' : ''}`}>{cell.day}</span>
                              {cell.items.some((x) => x.isMajor) && <Star className="hidden md:inline w-3 h-3 text-[#B45309] fill-[#B45309]" />}
                            </div>
                            {/* 모바일: 깔끔한 애플 캘린더 컬러 도트 */}
                            <div className="flex md:hidden items-center justify-center gap-1 pb-0.5">
                              {cell.items.slice(0, 4).map((ev) => (
                                <span key={ev.id} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: ev.color || '#C47B6A' }} />
                              ))}
                            </div>
                            {/* 데스크톱: 드래그 가능한 일정 칩 */}
                            <div className="hidden md:block space-y-0.5 w-full overflow-hidden">
                              {cell.items.slice(0, calendarExpanded ? 3 : 2).map((ev) => {
                                const col = ev.color || '#C47B6A';
                                return (
                                  <div
                                    key={ev.id}
                                    draggable
                                    onDragStart={(e) => { e.stopPropagation(); setDraggingEventId(ev.id); }}
                                    onClick={(e) => { e.stopPropagation(); setDetailEventId(ev.id); }}
                                    style={{ backgroundColor: isDark ? `${col}33` : `${col}18`, borderLeft: `3px solid ${col}`, color: isDark ? '#F4F4F5' : '#2C2623' }}
                                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded truncate cursor-grab active:cursor-grabbing hover:brightness-95"
                                    title={`${ev.title} (드래그 이동 / 클릭 상세)`}
                                  >
                                    {ev.isMajor ? 'VIP ' : ''}{ev.title}
                                  </div>
                                );
                              })}
                              {cell.items.length > (calendarExpanded ? 3 : 2) && <div className={`text-[9px] font-mono pl-1 ${ui.muted}`}>+{cell.items.length - (calendarExpanded ? 3 : 2)}건</div>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 우측 4칸: 빠른 일정 등록 & 선택일 리스트 (달력 확장 시 숨김) */}
                  {!calendarExpanded && (
                    <div className="lg:col-span-4 space-y-4">
                      <form onSubmit={handleAddEvent} className={`rounded-2xl border p-4 space-y-2.5 ${ui.card}`}>
                        <div className="flex items-center justify-between">
                          <h4 className="text-[13px] font-extrabold">새 일정 · 출강 · 이벤트 등록</h4>
                          <label className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#B45309] cursor-pointer">
                            <input type="checkbox" checked={evForm.isMajor} onChange={(e) => setEvForm((p) => ({ ...p, isMajor: e.target.checked }))} className="accent-[#B45309]" />
                            <span>VIP 주요 D-Day</span>
                          </label>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                          <label className="space-y-0.5"><span className={`text-[9.5px] ${ui.muted}`}>시작일</span><input type="date" value={evForm.date} onChange={(e) => setEvForm((p) => ({ ...p, date: e.target.value, endDate: p.endDate < e.target.value ? e.target.value : p.endDate }))} className={`w-full h-8 px-2 rounded-lg border font-mono outline-none ${ui.input}`} /></label>
                          <label className="space-y-0.5"><span className={`text-[9.5px] ${ui.muted}`}>종료일 (멀티데이)</span><input type="date" min={evForm.date} value={evForm.endDate} onChange={(e) => setEvForm((p) => ({ ...p, endDate: e.target.value }))} className={`w-full h-8 px-2 rounded-lg border font-mono outline-none ${ui.input}`} /></label>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                          <input type="time" value={evForm.time} onChange={(e) => setEvForm((p) => ({ ...p, time: e.target.value }))} className={`h-8 px-2 rounded-lg border font-mono outline-none ${ui.input}`} />
                          <select value={evForm.type} onChange={(e) => { const f = EVENT_TYPES.find((t) => t.id === e.target.value); setEvForm((p) => ({ ...p, type: e.target.value, color: f?.defaultColor || p.color })); }} className={`h-8 px-1.5 rounded-lg border font-semibold outline-none ${ui.input}`}>
                            {EVENT_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                          </select>
                          <select value={evForm.craft} onChange={(e) => setEvForm((p) => ({ ...p, craft: e.target.value }))} className={`h-8 px-1.5 rounded-lg border font-semibold outline-none ${ui.input}`}>
                            {CRAFT_CATEGORIES.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}
                          </select>
                        </div>

                        <input type="text" placeholder="일정 · 클래스 · 출강 제목 *" value={evForm.title} onChange={(e) => setEvForm((p) => ({ ...p, title: e.target.value }))} className={`w-full h-8.5 px-2.5 rounded-lg border text-[11.5px] font-semibold outline-none ${ui.input}`} />

                        <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                          <input type="text" placeholder="기관/고객명" value={evForm.client} onChange={(e) => setEvForm((p) => ({ ...p, client: e.target.value }))} className={`h-8 px-2 rounded-lg border outline-none ${ui.input}`} />
                          <input type="number" min={1} placeholder="인원" value={evForm.headcount} onChange={(e) => setEvForm((p) => ({ ...p, headcount: Number(e.target.value) }))} className={`h-8 px-2 rounded-lg border font-mono outline-none ${ui.input}`} />
                          <input type="number" step={1000} placeholder="단가(원)" value={evForm.unitPrice} onChange={(e) => setEvForm((p) => ({ ...p, unitPrice: Number(e.target.value) }))} className={`h-8 px-2 rounded-lg border font-mono outline-none ${ui.input}`} />
                        </div>

                        {/* 커스텀 색상 태그 선택기 */}
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <div className="flex items-center gap-1.5">
                            {EVENT_COLORS.map((ec) => (
                              <button key={ec.id} type="button" onClick={() => setEvForm((p) => ({ ...p, color: ec.hex }))} title={ec.label} className={`w-4.5 h-4.5 rounded-full cursor-pointer transition-transform ${evForm.color === ec.hex ? 'ring-2 ring-offset-1 ring-[#3A322E] dark:ring-white scale-110' : 'opacity-75 hover:opacity-100'}`} style={{ backgroundColor: ec.hex }} />
                            ))}
                          </div>
                          <button type="submit" className={`h-8 px-3.5 rounded-lg text-[11px] inline-flex items-center gap-1 cursor-pointer ${ui.btnPrimary}`}><Plus className="w-3.5 h-3.5" /> 저장</button>
                        </div>
                      </form>

                      <div className={`rounded-2xl border p-4 space-y-2 ${ui.card}`}>
                        <div className="flex items-center justify-between">
                          <h4 className="text-[12.5px] font-extrabold">{selectedDateStr} 일정 ({selectedDayEvents.length})</h4>
                          <span className={`text-[10px] ${ui.muted}`}>클릭 시 상세·체크리스트 열림</span>
                        </div>
                        {(selectedDayEvents.length > 0 ? selectedDayEvents : events.slice(0, 4)).map((ev) => {
                          const dd = calcDDayInfo(ev.date);
                          return (
                            <div key={ev.id} onClick={() => setDetailEventId(ev.id)} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors hover:border-[#C47B6A]/50 ${ui.panel}`} style={{ borderLeft: `4px solid ${ev.color || '#C47B6A'}` }}>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-[10px]">
                                  <span className="font-mono font-extrabold" style={{ color: dd.urgent ? '#BE123C' : (ev.color || '#C47B6A') }}>{dd.text}</span>
                                  <span className={ui.muted}>{ev.date} · {normalizeKanbanStatus(ev.status)}</span>
                                </div>
                                <div className="text-[12px] font-bold truncate mt-0.5">{ev.isMajor ? 'VIP ' : ''}{ev.title}</div>
                              </div>
                              <span className="font-mono text-[11px] font-bold shrink-0">{Number(ev.totalAmount || 0).toLocaleString()}원</span>
                            </div>
                          );
                        })}
                        {events.length === 0 && <p className={`text-[11px] py-4 text-center ${ui.muted}`}>등록된 일정이 없습니다.</p>}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* VIEW B: Jira 스타일 5단계 칸반 보드 (드래그 앤 드롭!) */}
              {scheduleView === 'kanban' && (
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  {KANBAN_STAGES.map((stage) => {
                    const colCards = events.filter((e) => normalizeKanbanStatus(e.status) === stage.id);
                    const isOver = dragOverTarget === `kb_${stage.id}`;
                    return (
                      <div
                        key={stage.id}
                        onDragOver={(e) => { e.preventDefault(); setDragOverTarget(`kb_${stage.id}`); }}
                        onDragLeave={() => { if (dragOverTarget === `kb_${stage.id}`) setDragOverTarget(''); }}
                        onDrop={(e) => { e.preventDefault(); handleDropEventOnKanban(stage.id); }}
                        className={`rounded-2xl border p-3 min-h-[420px] flex flex-col gap-2.5 transition-all ${ui.panel} ${isOver ? 'ring-2 ring-[#C47B6A] border-[#C47B6A]' : ''}`}
                      >
                        <div className="flex items-center justify-between px-1">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: stage.accent }} />
                            <span className="text-[12px] font-extrabold">{stage.label}</span>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] font-mono text-[10px] font-bold">{colCards.length}</span>
                        </div>

                        <div className="space-y-2 flex-1">
                          {colCards.map((ev) => {
                            const dd = calcDDayInfo(ev.date);
                            const chk = ev.checklist || [];
                            const doneCnt = chk.filter((c) => c.done).length;
                            return (
                              <div
                                key={ev.id}
                                draggable
                                onDragStart={() => setDraggingEventId(ev.id)}
                                onClick={() => setDetailEventId(ev.id)}
                                style={{ borderTop: `3px solid ${ev.color || '#C47B6A'}` }}
                                className={`p-3 rounded-xl border space-y-2 cursor-grab active:cursor-grabbing hover:shadow-md transition-all ${ui.card}`}
                              >
                                <div className="flex items-center justify-between gap-1 text-[10px]">
                                  <span className="font-mono font-extrabold px-1.5 py-0.5 rounded" style={{ backgroundColor: `${ev.color || '#C47B6A'}18`, color: ev.color || '#C47B6A' }}>{dd.text}</span>
                                  <span className={`font-mono ${ui.muted}`}>{ev.date.slice(5)}</span>
                                </div>
                                <div className="text-[12px] font-bold leading-snug">{ev.isMajor ? 'VIP ' : ''}{ev.title}</div>
                                <div className={`text-[10.5px] ${ui.muted}`}>{ev.craft} · {ev.client || '개인'} ({ev.headcount}명)</div>
                                <div className="flex items-center justify-between pt-1 border-t border-black/[0.05] dark:border-white/[0.06] text-[10.5px] font-mono">
                                  <span className="font-bold">{Number(ev.totalAmount || 0).toLocaleString()}원</span>
                                  {chk.length > 0 && <span className={ui.muted}>체크 {doneCnt}/{chk.length}</span>}
                                </div>
                              </div>
                            );
                          })}
                          {colCards.length === 0 && (
                            <div className={`h-24 rounded-xl border border-dashed flex items-center justify-center text-[10.5px] ${ui.muted}`}>여기로 카드 드롭</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* VIEW C: 타임라인 / D-Day 전체 리스트 */}
              {scheduleView === 'timeline' && (
                <div className={`rounded-2xl border p-4 space-y-2.5 ${ui.card}`}>
                  {[...events].sort((a, b) => String(a.date).localeCompare(String(b.date))).map((ev) => {
                    const dd = calcDDayInfo(ev.date);
                    return (
                      <div key={ev.id} onClick={() => setDetailEventId(ev.id)} className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:border-[#C47B6A]/50 ${ui.panel}`} style={{ borderLeft: `4px solid ${ev.color || '#C47B6A'}` }}>
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-14 py-1 rounded-lg text-center font-mono text-[11px] font-extrabold shrink-0" style={{ backgroundColor: `${ev.color || '#C47B6A'}18`, color: ev.color || '#C47B6A' }}>{dd.text}</span>
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold truncate">{ev.isMajor ? 'VIP ' : ''}{ev.title}</div>
                            <div className={`text-[11px] ${ui.muted}`}>{ev.date}{ev.endDate && ev.endDate !== ev.date ? ` ~ ${ev.endDate}` : ''} {ev.time} · {ev.craft} · {ev.client || '개인'} · {ev.headcount}명</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <span className="font-mono font-bold text-[12px]">{Number(ev.totalAmount || 0).toLocaleString()}원</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/[0.06] dark:bg-white/[0.08]">{normalizeKanbanStatus(ev.status)}</span>
                          <button type="button" onClick={() => openQuoteInvoicePrint(ev, logoDataUrl)} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Printer className="w-3 h-3" /> 견적서</button>
                        </div>
                      </div>
                    );
                  })}
                  {events.length === 0 && <p className={`py-8 text-center text-[12px] ${ui.muted}`}>등록된 공방 일정이 없습니다.</p>}
                </div>
              )}
            </div>
          )}

          {/* =================================================================
              TAB 3: 스타일리쉬 모던 가계부 (수입 · 지출 · 고정비 원터치 · 정산상태)
          ================================================================= */}
          {subTab === 'ledger' && (
            <div className="space-y-4">
              {/* 상단 3대 핀테크 요약 카드 + 고정비 원터치 바 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className={`rounded-2xl border p-4 flex items-center justify-between ${ui.card}`}>
                  <div><div className={`text-[11px] font-semibold ${ui.muted}`}>누적 총 수입</div><div className="text-[19px] font-extrabold font-mono text-[#0F766E] mt-0.5">+{txs.filter((t) => t.type === 'income').reduce((s, t) => s + (Number(t.amount) || 0), 0).toLocaleString()}원</div></div>
                  <TrendingUp className="w-5 h-5 text-[#0F766E] opacity-75" />
                </div>
                <div className={`rounded-2xl border p-4 flex items-center justify-between ${ui.card}`}>
                  <div><div className={`text-[11px] font-semibold ${ui.muted}`}>누적 총 지출</div><div className="text-[19px] font-extrabold font-mono text-[#BE123C] mt-0.5">-{txs.filter((t) => t.type === 'expense').reduce((s, t) => s + (Number(t.amount) || 0), 0).toLocaleString()}원</div></div>
                  <TrendingDown className="w-5 h-5 text-[#BE123C] opacity-75" />
                </div>
                <div className={`rounded-2xl border p-4 flex items-center justify-between ${ui.card}`}>
                  <div><div className={`text-[11px] font-semibold ${ui.muted}`}>순수익 잔액</div><div className="text-[19px] font-extrabold font-mono text-[#C47B6A] mt-0.5">{(txs.filter((t) => t.type === 'income').reduce((s, t) => s + (Number(t.amount) || 0), 0) - txs.filter((t) => t.type === 'expense').reduce((s, t) => s + (Number(t.amount) || 0), 0)).toLocaleString()}원</div></div>
                  <Wallet className="w-5 h-5 text-[#C47B6A] opacity-75" />
                </div>
              </div>

              {/* 빠른 거래 입력 + 고정비 원터치 버튼 */}
              <div className={`rounded-2xl border p-4 space-y-3 ${ui.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px] font-extrabold">거래 빠른 기록</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[10.5px] ${ui.muted}`}>고정비 1클릭:</span>
                    {FIXED_EXPENSE_PRESETS.map((fp) => (
                      <button key={fp.title} type="button" onClick={() => handleQuickFixedExpense(fp)} className={`h-6.5 px-2.5 rounded-full border text-[10px] font-bold cursor-pointer ${ui.btn}`}>+ {fp.title}</button>
                    ))}
                  </div>
                </div>
                <form onSubmit={handleAddTx} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-12 gap-2 items-end">
                  <div className="lg:col-span-2 grid grid-cols-2 gap-1">
                    <button type="button" onClick={() => setTxForm((p) => ({ ...p, type: 'income', category: INCOME_CHANNELS[0], color: '#C47B6A' }))} className={`h-8.5 rounded-lg border text-[11px] font-bold cursor-pointer ${txForm.type === 'income' ? ui.btnPrimary : ui.btn}`}>수입</button>
                    <button type="button" onClick={() => setTxForm((p) => ({ ...p, type: 'expense', category: EXPENSE_CATEGORIES[0], color: '#BE123C' }))} className={`h-8.5 rounded-lg border text-[11px] font-bold cursor-pointer ${txForm.type === 'expense' ? 'bg-[#BE123C] text-white border-transparent' : ui.btn}`}>지출</button>
                  </div>
                  <input type="date" value={txForm.date} onChange={(e) => setTxForm((p) => ({ ...p, date: e.target.value }))} className={`lg:col-span-2 h-8.5 px-2 rounded-lg border text-[11px] font-mono outline-none ${ui.input}`} />
                  <select value={txForm.category} onChange={(e) => setTxForm((p) => ({ ...p, category: e.target.value }))} className={`lg:col-span-2 h-8.5 px-2 rounded-lg border text-[11px] font-semibold outline-none ${ui.input}`}>
                    {(txForm.type === 'income' ? INCOME_CHANNELS : EXPENSE_CATEGORIES).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input type="text" placeholder="거래 내역 *" value={txForm.title} onChange={(e) => setTxForm((p) => ({ ...p, title: e.target.value }))} className={`lg:col-span-2 h-8.5 px-2.5 rounded-lg border text-[11.5px] outline-none ${ui.input}`} />
                  <input type="number" step={1000} placeholder="금액(원) *" value={txForm.amount} onChange={(e) => setTxForm((p) => ({ ...p, amount: e.target.value }))} className={`lg:col-span-2 h-8.5 px-2.5 rounded-lg border text-[11.5px] font-mono outline-none ${ui.input}`} />
                  <select value={txForm.payment} onChange={(e) => setTxForm((p) => ({ ...p, payment: e.target.value }))} className={`lg:col-span-1 h-8.5 px-1.5 rounded-lg border text-[10.5px] outline-none ${ui.input}`}>
                    {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                  </select>
                  <button type="submit" className={`lg:col-span-1 h-8.5 rounded-lg text-[11.5px] cursor-pointer ${ui.btnDark}`}>기록</button>
                </form>
              </div>

              {/* 거래 내역 테이블 */}
              <div className={`rounded-2xl border p-4 space-y-3 ${ui.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {[{ id: 'all', l: '전체' }, { id: 'income', l: '수입만' }, { id: 'expense', l: '지출만' }].map((f) => (
                      <button key={f.id} type="button" onClick={() => setTxFilterType(f.id)} className={`h-7.5 px-3 rounded-lg border text-[11px] font-bold cursor-pointer ${txFilterType === f.id ? ui.btnDark : ui.btn}`}>{f.l}</button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search className={`w-3.5 h-3.5 absolute left-2.5 top-2 ${ui.muted}`} />
                    <input type="text" value={txSearch} onChange={(e) => setTxSearch(e.target.value)} placeholder="내역 · 채널 검색" className={`h-7.5 pl-8 pr-3 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-[11.5px]">
                    <thead>
                      <tr className={`border-b text-left text-[10.5px] ${ui.border} ${ui.muted}`}>
                        <th className="py-2 px-2">날짜</th>
                        <th className="py-2 px-2">구분</th>
                        <th className="py-2 px-2">채널/항목</th>
                        <th className="py-2 px-2">내역</th>
                        <th className="py-2 px-2">결제/정산</th>
                        <th className="py-2 px-2 text-right">금액</th>
                        <th className="py-2 px-2 text-center">삭제</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTxs.map((t) => (
                        <tr key={t.id} className={`border-b last:border-0 hover:bg-black/[0.015] dark:hover:bg-white/[0.02] ${ui.border}`}>
                          <td className="py-2.5 px-2 font-mono text-[11px]">{t.date}</td>
                          <td className="py-2.5 px-2">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.type === 'income' ? 'bg-teal-500/12 text-[#0F766E] dark:text-teal-300' : 'bg-rose-500/12 text-[#BE123C] dark:text-rose-300'}`}>
                              {t.type === 'income' ? '수입' : '지출'}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 font-semibold">{t.category}</td>
                          <td className="py-2.5 px-2 font-medium">{t.title}</td>
                          <td className="py-2.5 px-2">
                            <button
                              type="button"
                              onClick={() => setTxs((p) => p.map((x) => (x.id === t.id ? { ...x, settled: x.settled === false ? true : false } : x)))}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${t.settled === false ? 'bg-amber-500/15 text-[#B45309]' : 'bg-black/[0.05] dark:bg-white/[0.08] text-slate-600 dark:text-slate-300'}`}
                            >
                              {t.payment} · {t.settled === false ? '예정/미수' : '완료'}
                            </button>
                          </td>
                          <td className={`py-2.5 px-2 text-right font-mono font-extrabold ${t.type === 'income' ? 'text-[#0F766E] dark:text-teal-300' : 'text-[#BE123C] dark:text-rose-300'}`}>
                            {t.type === 'income' ? '+' : '-'}{Number(t.amount || 0).toLocaleString()}원
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <button type="button" onClick={() => setTxs((p) => p.filter((x) => x.id !== t.id))} className="p-1 opacity-50 hover:opacity-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </td>
                        </tr>
                      ))}
                      {filteredTxs.length === 0 && (
                        <tr><td colSpan={7} className={`py-10 text-center text-[11.5px] ${ui.muted}`}>기록된 수입·지출 내역이 없습니다. 상단에서 첫 거래를 기록하거나 [샘플 데이터 체험]을 눌러보세요.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              TAB 4: 재료 구매 · 재고 현황표 & 출강 기관 CRM
          ================================================================= */}
          {subTab === 'inventory' && (
            <div className="space-y-5">
              <form onSubmit={handleAddInventory} className={`rounded-2xl border p-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-12 gap-2 items-end ${ui.card}`}>
                <select value={invForm.craft} onChange={(e) => setInvForm((p) => ({ ...p, craft: e.target.value }))} className={`lg:col-span-2 h-8.5 px-2 rounded-lg border text-[11px] font-semibold outline-none ${ui.input}`}>
                  {['글라스아트', '토퍼', '슈링클스', '제스모나이트', '발포세라믹', '포장·부자재'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="text" placeholder="재료명 *" value={invForm.name} onChange={(e) => setInvForm((p) => ({ ...p, name: e.target.value }))} className={`lg:col-span-3 h-8.5 px-2.5 rounded-lg border text-[11.5px] outline-none ${ui.input}`} />
                <input type="text" placeholder="규격" value={invForm.spec} onChange={(e) => setInvForm((p) => ({ ...p, spec: e.target.value }))} className={`lg:col-span-1 h-8.5 px-2 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                <input type="number" min={0} placeholder="현재수량" value={invForm.stock} onChange={(e) => setInvForm((p) => ({ ...p, stock: e.target.value }))} className={`lg:col-span-1 h-8.5 px-2 rounded-lg border text-[11px] font-mono outline-none ${ui.input}`} />
                <input type="number" min={0} placeholder="안전재고" value={invForm.minStock} onChange={(e) => setInvForm((p) => ({ ...p, minStock: e.target.value }))} className={`lg:col-span-1 h-8.5 px-2 rounded-lg border text-[11px] font-mono outline-none ${ui.input}`} />
                <input type="number" step={500} placeholder="단가(원)" value={invForm.unitCost} onChange={(e) => setInvForm((p) => ({ ...p, unitCost: e.target.value }))} className={`lg:col-span-2 h-8.5 px-2 rounded-lg border text-[11px] font-mono outline-none ${ui.input}`} />
                <input type="text" placeholder="구매처" value={invForm.supplier} onChange={(e) => setInvForm((p) => ({ ...p, supplier: e.target.value }))} className={`lg:col-span-1 h-8.5 px-2 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                <button type="submit" className={`lg:col-span-1 h-8.5 rounded-lg text-[11.5px] cursor-pointer ${ui.btnPrimary}`}>추가</button>
              </form>

              <div className={`rounded-2xl border p-4 space-y-3 ${ui.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 flex-wrap">
                    {['전체', '글라스아트', '토퍼', '슈링클스', '제스모나이트', '발포세라믹', '포장·부자재'].map((c) => (
                      <button key={c} type="button" onClick={() => setInvCraftFilter(c)} className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${invCraftFilter === c ? ui.btnDark : ui.btn}`}>{c}</button>
                    ))}
                  </div>
                  {lowStockList.length > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/12 text-[#B45309] dark:text-amber-300 text-[11px] font-bold inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> 발주 필요 재료 {lowStockList.length}종
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-[11.5px]">
                    <thead>
                      <tr className={`border-b text-left text-[10.5px] ${ui.border} ${ui.muted}`}>
                        <th className="py-2 px-2">품목</th>
                        <th className="py-2 px-2">재료명 · 규격</th>
                        <th className="py-2 px-2 text-center">현재 재고</th>
                        <th className="py-2 px-2 text-center">상태</th>
                        <th className="py-2 px-2 text-right">단가</th>
                        <th className="py-2 px-2">구매처</th>
                        <th className="py-2 px-2 text-right">원터치 입고·지출</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInventory.map((it) => {
                        const isLow = (Number(it.stock) || 0) <= (Number(it.minStock) || 0);
                        return (
                          <tr key={it.id} className={`border-b last:border-0 ${ui.border}`}>
                            <td className="py-2.5 px-2 font-semibold">{it.craft}</td>
                            <td className="py-2.5 px-2">
                              <div className="font-bold">{it.name}</div>
                              {it.spec && <div className={`text-[10px] ${ui.muted}`}>{it.spec} · 안전재고 {it.minStock}{it.unit}</div>}
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="flex items-center justify-center gap-1.5">
                                <button type="button" onClick={() => handleAdjustStock(it.id, -1, false)} className={`w-6.5 h-6.5 rounded border font-bold cursor-pointer ${ui.btn}`}>-</button>
                                <span className="min-w-[46px] text-center font-mono font-extrabold">{it.stock}{it.unit}</span>
                                <button type="button" onClick={() => handleAdjustStock(it.id, 1, false)} className={`w-6.5 h-6.5 rounded border font-bold cursor-pointer ${ui.btn}`}>+</button>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isLow ? 'bg-rose-500/12 text-[#BE123C]' : 'bg-teal-500/12 text-[#0F766E]'}`}>
                                {isLow ? '발주 필요' : '여유'}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono">{Number(it.unitCost || 0).toLocaleString()}원</td>
                            <td className="py-2.5 px-2">
                              {it.url ? <a href={it.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#C47B6A] font-semibold hover:underline">{it.supplier || '링크'} <ExternalLink className="w-3 h-3" /></a> : <span>{it.supplier || '-'}</span>}
                            </td>
                            <td className="py-2.5 px-2 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button type="button" onClick={() => handleAdjustStock(it.id, 1, true)} className={`h-7 px-2.5 rounded-lg text-[10.5px] cursor-pointer ${ui.btnPrimary}`}>+1 입고(지출연동)</button>
                                <button type="button" onClick={() => setInventory((p) => p.filter((x) => x.id !== it.id))} className="p-1 opacity-55 hover:opacity-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredInventory.length === 0 && <tr><td colSpan={7} className={`py-8 text-center text-[11.5px] ${ui.muted}`}>등록된 재료가 없습니다.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${ui.card}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-extrabold inline-flex items-center gap-1.5"><Building2 className="w-4 h-4 text-[#C47B6A]" /> 출강 기관 · 단골 고객 CRM</h3>
                  <span className={`text-[10.5px] ${ui.muted}`}>학교·기업·복지관 담당자 및 출강 이력 관리</span>
                </div>
                <form onSubmit={handleAddCrm} className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  <input type="text" placeholder="기관/고객명 *" value={crmForm.name} onChange={(e) => setCrmForm((p) => ({ ...p, name: e.target.value }))} className={`h-8 px-2.5 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                  <input type="text" placeholder="담당자" value={crmForm.contact} onChange={(e) => setCrmForm((p) => ({ ...p, contact: e.target.value }))} className={`h-8 px-2.5 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                  <input type="text" placeholder="연락처" value={crmForm.phone} onChange={(e) => setCrmForm((p) => ({ ...p, phone: e.target.value }))} className={`h-8 px-2.5 rounded-lg border text-[11px] font-mono outline-none ${ui.input}`} />
                  <input type="text" placeholder="분류" value={crmForm.category} onChange={(e) => setCrmForm((p) => ({ ...p, category: e.target.value }))} className={`h-8 px-2.5 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                  <input type="text" placeholder="특이사항 메모" value={crmForm.memo} onChange={(e) => setCrmForm((p) => ({ ...p, memo: e.target.value }))} className={`h-8 px-2.5 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                  <button type="submit" className={`h-8 rounded-lg text-[11px] cursor-pointer ${ui.btnDark}`}>CRM 등록</button>
                </form>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {crmList.map((c) => (
                    <div key={c.id} className={`p-3 rounded-xl border flex items-start justify-between gap-2 ${ui.panel}`}>
                      <div>
                        <div className="flex items-center gap-2"><span className="text-[12.5px] font-bold">{c.name}</span><span className={`text-[10px] px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/10 ${ui.muted}`}>{c.category}</span></div>
                        <div className={`text-[11px] mt-0.5 ${ui.muted}`}>{c.contact} · {c.phone}</div>
                        {c.memo && <div className="text-[11px] mt-1">{c.memo}</div>}
                      </div>
                      <button type="button" onClick={() => setCrmList((p) => p.filter((x) => x.id !== c.id))} className="p-1 opacity-55 hover:opacity-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          Confluence / Jira 스타일 우측 슬라이드 상세 드로어 (일정 확장 편집 + 체크리스트 + 색상 + D-Day 핀)
      ===================================================================== */}
      {detailEvent && (
        <div className="fixed inset-0 z-[520] bg-black/40 backdrop-blur-[1px] flex justify-end" onClick={() => setDetailEventId('')}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md h-full border-l shadow-2xl flex flex-col overflow-hidden ${ui.card}`}>
            <div className={`px-5 py-4 border-b flex items-center justify-between gap-2 ${ui.border}`} style={{ borderTop: `4px solid ${detailEvent.color || '#C47B6A'}` }}>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-extrabold" style={{ backgroundColor: `${detailEvent.color || '#C47B6A'}18`, color: detailEvent.color || '#C47B6A' }}>
                  {calcDDayInfo(detailEvent.date).text}
                </span>
                <button
                  type="button"
                  onClick={() => updateEvent(detailEvent.id, { isMajor: !detailEvent.isMajor })}
                  className={`h-7 px-2.5 rounded-full border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${detailEvent.isMajor ? 'bg-amber-500/15 border-amber-500/40 text-[#B45309]' : ui.btn}`}
                >
                  <Star className={`w-3 h-3 ${detailEvent.isMajor ? 'fill-[#B45309]' : ''}`} /> {detailEvent.isMajor ? '주요 D-Day 고정됨' : '주요 이벤트 고정'}
                </button>
              </div>
              <button type="button" onClick={() => setDetailEventId('')} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
              <input type="text" value={detailEvent.title} onChange={(e) => updateEvent(detailEvent.id, { title: e.target.value })} className={`w-full h-9.5 px-3 rounded-xl border text-[14px] font-extrabold outline-none ${ui.input}`} />

              {/* 커스텀 색상 태그 8종 */}
              <div className="space-y-1">
                <span className={`text-[10.5px] font-bold ${ui.muted}`}>일정 컬러 태그</span>
                <div className="flex items-center gap-2">
                  {EVENT_COLORS.map((ec) => (
                    <button key={ec.id} type="button" onClick={() => updateEvent(detailEvent.id, { color: ec.hex })} className={`w-5.5 h-5.5 rounded-full cursor-pointer ${detailEvent.color === ec.hex ? 'ring-2 ring-offset-2 ring-[#3A322E] dark:ring-white' : ''}`} style={{ backgroundColor: ec.hex }} />
                  ))}
                </div>
              </div>

              {/* 칸반 진행 상태 */}
              <div className="space-y-1">
                <span className={`text-[10.5px] font-bold ${ui.muted}`}>진행 단계 (Jira 칸반 연동)</span>
                <div className="flex flex-wrap gap-1.5">
                  {KANBAN_STAGES.map((st) => (
                    <button key={st.id} type="button" onClick={() => updateEvent(detailEvent.id, { status: st.id })} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${normalizeKanbanStatus(detailEvent.status) === st.id ? ui.btnDark : ui.btn}`}>{st.label}</button>
                  ))}
                </div>
              </div>

              {/* 기간 · 인원 · 금액 */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <label className="space-y-0.5"><span className={ui.muted}>시작일</span><input type="date" value={detailEvent.date} onChange={(e) => updateEvent(detailEvent.id, { date: e.target.value })} className={`w-full h-8 px-2 rounded-lg border font-mono outline-none ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>종료일</span><input type="date" value={detailEvent.endDate || detailEvent.date} onChange={(e) => updateEvent(detailEvent.id, { endDate: e.target.value })} className={`w-full h-8 px-2 rounded-lg border font-mono outline-none ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>인원/수량</span><input type="number" min={1} value={detailEvent.headcount} onChange={(e) => { const hc = Number(e.target.value) || 1; updateEvent(detailEvent.id, { headcount: hc, totalAmount: hc * Number(detailEvent.unitPrice || 0) }); }} className={`w-full h-8 px-2 rounded-lg border font-mono outline-none ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>총 금액(원)</span><input type="number" step={1000} value={detailEvent.totalAmount} onChange={(e) => updateEvent(detailEvent.id, { totalAmount: Number(e.target.value) || 0 })} className={`w-full h-8 px-2 rounded-lg border font-mono font-bold outline-none ${ui.input}`} /></label>
              </div>

              {/* Confluence 스타일 준비 체크리스트 + 진행률 바 */}
              <div className={`p-3.5 rounded-xl border space-y-2.5 ${ui.panel}`}>
                {(() => {
                  const list = detailEvent.checklist || DEFAULT_CHECKLIST;
                  const done = list.filter((c) => c.done).length;
                  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
                  return (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span>준비 체크리스트</span>
                        <span className="font-mono text-[#C47B6A]">{pct}% ({done}/{list.length})</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden"><div className="h-full bg-[#C47B6A] transition-all" style={{ width: `${pct}%` }} /></div>
                      <div className="space-y-1.5">
                        {list.map((ck) => (
                          <label key={ck.id} className="flex items-center gap-2 text-[11.5px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(ck.done)}
                              onChange={() => updateEvent(detailEvent.id, { checklist: list.map((x) => (x.id === ck.id ? { ...x, done: !x.done } : x)) })}
                              className="accent-[#C47B6A]"
                            />
                            <span className={ck.done ? `line-through ${ui.muted}` : ''}>{ck.text}</span>
                          </label>
                        ))}
                      </div>
                      <div className="flex gap-1.5 pt-1">
                        <input type="text" value={newCheckText} onChange={(e) => setNewCheckText(e.target.value)} placeholder="체크 항목 추가..." className={`flex-1 h-7.5 px-2.5 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                        <button type="button" onClick={() => { if (!newCheckText.trim()) return; updateEvent(detailEvent.id, { checklist: [...list, { id: mkId('ck'), text: newCheckText.trim(), done: false }] }); setNewCheckText(''); }} className={`h-7.5 px-2.5 rounded-lg text-[10.5px] cursor-pointer ${ui.btnDark}`}>추가</button>
                      </div>
                    </>
                  );
                })()}
              </div>

              <label className="block space-y-1">
                <span className={`text-[10.5px] font-bold ${ui.muted}`}>상세 메모 · 준비물 · 세금계산서 정보</span>
                <textarea rows={3} value={detailEvent.notes || ''} onChange={(e) => updateEvent(detailEvent.id, { notes: e.target.value })} className={`w-full p-2.5 rounded-xl border text-[11.5px] outline-none resize-none ${ui.input}`} />
              </label>
            </div>

            <div className={`px-5 py-3 border-t flex items-center justify-between gap-2 ${ui.border}`}>
              <button type="button" onClick={() => { setEvents((p) => p.filter((x) => x.id !== detailEvent.id)); setDetailEventId(''); onNotify?.('일정이 삭제되었습니다.'); }} className="h-8.5 px-3 rounded-lg bg-rose-500/12 text-[#BE123C] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /> 삭제</button>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => openQuoteInvoicePrint(detailEvent, logoDataUrl)} className={`h-8.5 px-3 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Printer className="w-3.5 h-3.5" /> 견적서 PDF</button>
                <button type="button" disabled={detailEvent.syncedTx} onClick={() => handleSyncEventToLedger(detailEvent)} className={`h-8.5 px-3.5 rounded-lg text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${ui.btnPrimary}`}><CheckCircle2 className="w-3.5 h-3.5" /> {detailEvent.syncedTx ? '수입 반영됨' : '수입 자동반영'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
