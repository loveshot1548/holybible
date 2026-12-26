// src/components/BlossomBusinessOS.js
// 블라썸 공방 올인원 경영 OS — 채널별 원가·순마진 계산 · 출강 A4 견적서 · 수입/지출 장부(CSV) · 재고/CRM
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  Download,
  FileText,
  Package,
  Plus,
  Printer,
  Trash2,
  Copy,
  Share2,
  Sparkles,
  Users
} from 'lucide-react';
import { safeStorage, triggerFileDownload } from './BlossomStudioShell';
import {
  clearStudioHandoff,
  loadLatestStudioHandoff,
  subscribeStudioHandoff
} from './BlossomAtelierBridge';
import { getCraftStudioProfile } from './BlossomCraftProfiles';

const BIZ_LEDGER_KEY = 'blossom_biz_ledger_v30';
const BIZ_INVENTORY_KEY = 'blossom_biz_inventory_v30';
const BIZ_CRM_KEY = 'blossom_biz_crm_v30';

const SALES_CHANNELS = [
  { id: 'direct', label: '공방 직거래 / 인스타', feePct: 0, pgPct: 0 },
  { id: 'smartstore', label: '네이버 스마트스토어', feePct: 2.0, pgPct: 3.63 },
  { id: 'idus', label: '아이디어스 (idus)', feePct: 15.0, pgPct: 3.3 },
  { id: 'coupang', label: '쿠팡 마켓플레이스', feePct: 10.8, pgPct: 0 }
];

const DEFAULT_INVENTORY = [
  { id: 'inv_1', name: '흑지 350g (A4)', cat: '토퍼', stock: 45, minStock: 20, unitCost: 350 },
  { id: 'inv_2', name: '글라스아트 리드선 3mm 골드', cat: '글라스아트', stock: 2, minStock: 3, unitCost: 11500 },
  { id: 'inv_3', name: '제스모나이트 AC100 베이스 1kg', cat: '제스모나이트', stock: 3, minStock: 2, unitCost: 18500 },
  { id: 'inv_4', name: '발포세라믹 파우더 1kg', cat: '발포세라믹', stock: 1, minStock: 2, unitCost: 22000 },
  { id: 'inv_5', name: '슈링클스 반투명 시트 (A4)', cat: '슈링클스', stock: 28, minStock: 15, unitCost: 750 }
];

export function calcDDayInfo(targetDateStr, baseDate = null) {
  if (!targetDateStr) {
    return { diff: 0, days: 0, dday: '-', label: '일정 미정', text: '일정 미정', isToday: false, isPast: false, isUrgent: false, isSoon: false, tone: 'neutral', date: '' };
  }
  const parseLocal = (val) => {
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
      return new Date(val.getFullYear(), val.getMonth(), val.getDate());
    }
    const str = String(val).trim();
    const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const parsed = new Date(str);
    if (Number.isNaN(parsed.getTime())) return null;
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  };
  const today = parseLocal(baseDate || new Date());
  const target = parseLocal(targetDateStr);
  if (!target || !today) {
    return { diff: 0, days: 0, dday: '-', label: '날짜 오류', text: '-', isToday: false, isPast: false, isUrgent: false, isSoon: false, tone: 'neutral', date: String(targetDateStr) };
  }
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  const label = diff === 0 ? 'D-DAY' : diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
  const dday = diff === 0 ? 'D-Day' : diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
  const isToday = diff === 0;
  const isPast = diff < 0;
  const isUrgent = diff >= 0 && diff <= 7;
  const isSoon = diff >= 0 && diff <= 30;
  const tone = isPast ? 'muted' : isToday || isUrgent ? 'urgent' : isSoon ? 'soon' : 'normal';
  return { diff, days: diff, label, dday, text: label, isToday, isPast, isUrgent, isSoon, tone, date: String(targetDateStr).slice(0, 10) };
}

export function getBusinessOsSnapshot() {
  const ledger = safeStorage.load(BIZ_LEDGER_KEY, []);
  const inventory = safeStorage.load(BIZ_INVENTORY_KEY, DEFAULT_INVENTORY);
  const crm = safeStorage.load(BIZ_CRM_KEY, []);
  const ym = new Date().toISOString().slice(0, 7);
  const monthRows = Array.isArray(ledger) ? ledger.filter((r) => String(r.date || '').startsWith(ym)) : [];
  const monthRevenue = monthRows.filter((r) => r.type === 'income').reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const monthExpense = monthRows.filter((r) => r.type === 'expense').reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const lowStockCount = Array.isArray(inventory) ? inventory.filter((i) => Number(i.stock) <= Number(i.minStock)).length : 0;
  return {
    monthRevenue,
    monthExpense,
    monthProfit: monthRevenue - monthExpense,
    lowStockCount,
    upcomingCount: 0,
    nextEvent: null,
    totalCustomers: Array.isArray(crm) ? crm.length : 0
  };
}

export default function BlossomBusinessOS({
  initialTab = 'cost',
  isDark = false,
  logoDataUrl = '',
  onNotify,
  onDataChanged
}) {
  const resolveBizTab = (t) => {
    if (['cost', 'quote', 'ledger', 'inventory', 'crm', 'sns'].includes(t)) return t;
    if (t === 'calendar') return 'quote';
    return 'cost';
  };
  const [tab, setTab] = useState(() => resolveBizTab(initialTab));

  useEffect(() => {
    setTab(resolveBizTab(initialTab));
  }, [initialTab]);

  // 1. 채널별 실원가 · 마진 계산기
  const [costForm, setCostForm] = useState({
    itemName: '글라스아트 썬캐처 원데이 / 완제품',
    channelId: 'idus',
    sellPrice: 38000,
    materialCost: 7800,
    packagingCost: 1800,
    shippingBurden: 0,
    laborMinutes: 35,
    hourlyWage: 18000,
    includeVat: true
  });

  // 2. 출강 · 단체 원데이 A4 견적서
  const [quote, setQuote] = useState({
    orgName: '김포시 청소년문화센터',
    managerName: '담당자님',
    classDate: new Date().toISOString().slice(0, 10),
    craftTitle: '발포세라믹 미니가든 원데이 출강',
    headcount: 20,
    kitPricePerPerson: 16000,
    instructorFee: 180000,
    travelFee: 30000,
    includeVat: true,
    note: '전원 개별 재료 키트·앞치마·포장 박스 포함 (출강 3일 전 최종 인원 확정)'
  });

  // 3. 수입·지출 장부
  const [ledger, setLedger] = useState(() => safeStorage.load(BIZ_LEDGER_KEY, []));
  const [newTx, setNewTx] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'income',
    channel: '스마트스토어',
    title: '',
    amount: ''
  });

  // 4. 재료 재고
  const [inventory, setInventory] = useState(() => safeStorage.load(BIZ_INVENTORY_KEY, DEFAULT_INVENTORY));
  const [newInv, setNewInv] = useState({ name: '', cat: '토퍼', stock: 10, minStock: 5, unitCost: 1000 });

  // 5. 고객 CRM
  const [crm, setCrm] = useState(() => safeStorage.load(BIZ_CRM_KEY, []));
  const [newCust, setNewCust] = useState({ name: '', phone: '', tag: '원데이', status: '상담중', memo: '' });
  const [handoff, setHandoff] = useState(() => loadLatestStudioHandoff());
  const [snsPlatform, setSnsPlatform] = useState('instagram'); // 'instagram' | 'blog'
  const [snsCustomNote, setSnsCustomNote] = useState('');

  useEffect(() => {
    return subscribeStudioHandoff((payload) => {
      setHandoff(payload);
    });
  }, []);

  const applyHandoffToCost = () => {
    if (!handoff) return;
    setCostForm((p) => ({
      ...p,
      itemName: `${handoff.title} (${handoff.craftLabel})`,
      materialCost: handoff.materialCost || p.materialCost,
      sellPrice: handoff.sellPrice || p.sellPrice
    }));
    setTab('cost');
    notify(`[${handoff.title}] 실원가·마진 계산기에 자동 반영됨`);
  };

  const applyHandoffToQuote = () => {
    if (!handoff) return;
    setQuote((p) => ({
      ...p,
      craftTitle: `${handoff.title} (${handoff.craftLabel} · ${handoff.widthMm}×${handoff.heightMm}mm)`,
      kitPricePerPerson: Math.max(10000, Math.round((handoff.materialCost * 2.2) / 1000) * 1000)
    }));
    setTab('quote');
    notify(`[${handoff.title}] 출강 A4 견적서에 자동 반영됨`);
  };

  const applyHandoffToCrm = () => {
    if (!handoff) return;
    setNewCust((p) => ({
      ...p,
      memo: `[${handoff.craftLabel}] ${handoff.title} (${handoff.widthMm}×${handoff.heightMm}mm · ${handoff.bomSummary || `원가 ${handoff.materialCost.toLocaleString()}원`})`
    }));
    setTab('crm');
    notify('CRM 주문 메모에 도안 스펙이 자동 입력되었습니다.');
  };

  const notify = (m) => { if (typeof onNotify === 'function') onNotify(m); };

  const saveLedger = (next) => {
    setLedger(next);
    safeStorage.save(BIZ_LEDGER_KEY, next);
    if (typeof onDataChanged === 'function') onDataChanged();
  };
  const saveInventory = (next) => {
    setInventory(next);
    safeStorage.save(BIZ_INVENTORY_KEY, next);
    if (typeof onDataChanged === 'function') onDataChanged();
  };
  const saveCrm = (next) => {
    setCrm(next);
    safeStorage.save(BIZ_CRM_KEY, next);
    if (typeof onDataChanged === 'function') onDataChanged();
  };

  // 원가 계산 결과
  const costResult = useMemo(() => {
    const ch = SALES_CHANNELS.find((c) => c.id === costForm.channelId) || SALES_CHANNELS[0];
    const sell = Math.max(0, Number(costForm.sellPrice) || 0);
    const feeTotal = Math.round(sell * ((ch.feePct + ch.pgPct) / 100));
    const vat = costForm.includeVat ? Math.round(sell / 11) : 0;
    const labor = Math.round(((Number(costForm.laborMinutes) || 0) / 60) * (Number(costForm.hourlyWage) || 0));
    const directCost = (Number(costForm.materialCost) || 0) + (Number(costForm.packagingCost) || 0) + (Number(costForm.shippingBurden) || 0);
    const totalOut = directCost + feeTotal + vat + labor;
    const netProfit = sell - totalOut;
    const netNoLabor = sell - (directCost + feeTotal + vat);
    const marginPct = sell > 0 ? Number(((netProfit / sell) * 100).toFixed(1)) : 0;
    const denom = Math.max(0.15, 1 - (ch.feePct + ch.pgPct) / 100 - (costForm.includeVat ? 1 / 11 : 0) - 0.35);
    const recommended35 = Math.ceil((directCost + labor) / denom / 100) * 100;
    return { ch, feeTotal, vat, labor, directCost, totalOut, netProfit, netNoLabor, marginPct, recommended35 };
  }, [costForm]);

  // 출강 견적 결과
  const quoteCalc = useMemo(() => {
    const n = Math.max(1, Number(quote.headcount) || 1);
    const kitSum = n * (Number(quote.kitPricePerPerson) || 0);
    const subTotal = kitSum + (Number(quote.instructorFee) || 0) + (Number(quote.travelFee) || 0);
    const vat = quote.includeVat ? Math.round(subTotal * 0.1) : 0;
    const grandTotal = subTotal + vat;
    return { n, kitSum, subTotal, vat, grandTotal, perPerson: Math.round(grandTotal / n) };
  }, [quote]);

  // 월간 장부 집계
  const ledgerSummary = useMemo(() => {
    const ym = new Date().toISOString().slice(0, 7);
    const mRows = ledger.filter((r) => String(r.date || '').startsWith(ym));
    const inc = mRows.filter((r) => r.type === 'income').reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const exp = mRows.filter((r) => r.type === 'expense').reduce((s, r) => s + (Number(r.amount) || 0), 0);
    return { ym, inc, exp, net: inc - exp };
  }, [ledger]);

  const handlePrintQuoteA4 = () => {
    const w = window.open('', '_blank', 'width=860,height=1050');
    if (!w) return notify('팝업 차단을 해제해 주세요.');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>견적서_${quote.orgName}</title>
    <style>
      @page{size:A4 portrait;margin:14mm;}
      body{font-family:'Pretendard','Malgun Gothic',sans-serif;color:#1C2120;margin:0;padding:16px;}
      .hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2.5px solid #1C2120;padding-bottom:12px;margin-bottom:18px;}
      h1{font-size:24px;margin:0;letter-spacing:0.18em;}
      table{width:100%;border-collapse:collapse;margin-top:12px;font-size:13px;}
      th,td{border:1px solid #D6CFC7;padding:9px 10px;}
      th{background:#F5F2EC;text-align:left;}
      .r{text-align:right;font-variant-numeric:tabular-nums;}
      .tot{background:#1C2120;color:#FFF;font-weight:800;font-size:15px;}
      .note{margin-top:18px;padding:12px;background:#FAF8F5;border:1px solid #E5DDD4;border-radius:8px;font-size:12px;line-height:1.6;}
    </style></head><body>
    <div class="hd">
      <div>${logoDataUrl ? `<img src="${logoDataUrl}" style="height:26px;margin-bottom:6px;"/><br/>` : ''}<h1>견 적 서</h1><div style="font-size:12px;color:#666;margin-top:4px;">발행일: ${new Date().toISOString().slice(0, 10)}</div></div>
      <div style="text-align:right;font-size:12px;line-height:1.6;"><b>블라썸토퍼 아틀리에</b><br/>경기도 김포시 · @blossom_topper_<br/>수신: ${quote.orgName} ${quote.managerName}</div>
    </div>
    <div style="font-size:13px;margin-bottom:10px;"><b>행사명:</b> ${quote.craftTitle} (${quote.classDate} · ${quoteCalc.n}명 기준)</div>
    <table>
      <thead><tr><th>항목</th><th class="r">수량</th><th class="r">단가</th><th class="r">금액</th></tr></thead>
      <tbody>
        <tr><td>실습 재료 키트 (${quote.craftTitle})</td><td class="r">${quoteCalc.n}명</td><td class="r">${Number(quote.kitPricePerPerson).toLocaleString()}원</td><td class="r">${quoteCalc.kitSum.toLocaleString()}원</td></tr>
        <tr><td>전문 강사료</td><td class="r">1식</td><td class="r">${Number(quote.instructorFee).toLocaleString()}원</td><td class="r">${Number(quote.instructorFee).toLocaleString()}원</td></tr>
        <tr><td>출장·운반비</td><td class="r">1식</td><td class="r">${Number(quote.travelFee).toLocaleString()}원</td><td class="r">${Number(quote.travelFee).toLocaleString()}원</td></tr>
        <tr><td colspan="3" class="r"><b>공급가액 합계</b></td><td class="r"><b>${quoteCalc.subTotal.toLocaleString()}원</b></td></tr>
        <tr><td colspan="3" class="r">부가가치세 (10%)</td><td class="r">${quoteCalc.vat.toLocaleString()}원</td></tr>
        <tr class="tot"><td colspan="3" class="r">총 견적 금액 (1인당 약 ${quoteCalc.perPerson.toLocaleString()}원)</td><td class="r">${quoteCalc.grandTotal.toLocaleString()}원</td></tr>
      </tbody>
    </table>
    <div class="note"><b>비고 및 안내</b><br/>${quote.note}</div>
    <script>window.onload=()=>setTimeout(()=>window.print(),250);</script></body></html>`);
    w.document.close();
  };

  const handleExportLedgerCsv = () => {
    const header = '날짜,구분,채널,내역,금액';
    const rows = ledger.map((r) => `${r.date},${r.type === 'income' ? '수입' : '지출'},${r.channel},"${String(r.title || '').replace(/"/g, '""')}",${r.amount}`);
    triggerFileDownload('\uFEFF' + [header, ...rows].join('\n'), `블라썸공방_장부_${ledgerSummary.ym}.csv`, 'text/csv;charset=utf-8');
    notify('장부 CSV 저장 완료');
  };

  const ui = {
    bg: isDark ? 'bg-[#121417] text-[#F4EFEA]' : 'bg-[#F6F4F0] text-[#1C2120]',
    card: isDark ? 'bg-[#1A1D21] border-white/10' : 'bg-white border-[#E5DDD4]',
    sub: isDark ? 'bg-[#14171A] border-white/10' : 'bg-[#FAF8F4] border-[#EAE3DA]',
    input: isDark ? 'bg-[#111316] border-white/15 text-white' : 'bg-white border-[#DDD5C9] text-[#1C2120]',
    muted: isDark ? 'text-stone-400' : 'text-stone-500'
  };

  return (
    <div className={`h-full w-full flex flex-col overflow-hidden ${ui.bg}`}>
      <div className={`shrink-0 px-3 py-2 border-b flex items-center gap-1.5 overflow-x-auto no-sb ${ui.card}`}>
        {[
          { id: 'cost', label: '원가·실마진', icon: Calculator },
          { id: 'quote', label: '출강 견적서', icon: FileText },
          { id: 'ledger', label: '수입·지출 장부', icon: BarChart3 },
          { id: 'inventory', label: `재고 (${inventory.filter((i) => i.stock <= i.minStock).length}부족)`, icon: Package },
          { id: 'crm', label: `고객 CRM (${crm.length})`, icon: Users },
          { id: 'sns', label: '인스타·블로그', icon: Share2 }
        ].map((t) => {
          const IC = t.icon;
          const act = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-8 px-3 rounded-lg text-[11.5px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                act ? 'bg-[#1C2120] dark:bg-[#C47B6A] text-white' : `border ${ui.card}`
              }`}
            >
              <IC className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
        <div className="max-w-[960px] mx-auto space-y-4 pb-16">
          {handoff && (
            <div className={`p-3.5 rounded-2xl border border-[#0F766E]/45 bg-[#0F766E]/[0.07] flex flex-wrap items-center justify-between gap-2.5`}>
              <div className="min-w-0 space-y-0.5">
                <div className="text-[11px] font-mono font-black text-[#0F766E] dark:text-emerald-400 inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> STUDIO LIVE HANDOFF · {handoff.craftLabel}
                </div>
                <div className="text-[13px] font-black truncate">
                  {handoff.title} ({handoff.widthMm}×{handoff.heightMm}mm · 추정원가 {Number(handoff.materialCost || 0).toLocaleString()}원)
                </div>
                {handoff.bomSummary && <div className={`text-[11px] truncate ${ui.muted}`}>{handoff.bomSummary}</div>}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                <button type="button" onClick={applyHandoffToCost} className="h-7 px-2.5 rounded-lg bg-[#0F766E] text-white text-[10.5px] font-black cursor-pointer">원가 반영</button>
                <button type="button" onClick={applyHandoffToQuote} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.card}`}>견적서 반영</button>
                <button type="button" onClick={applyHandoffToCrm} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.card}`}>CRM 주문</button>
                <button type="button" onClick={() => setTab('sns')} className="h-7 px-2.5 rounded-lg bg-[#C47B6A] text-white text-[10.5px] font-black cursor-pointer">SNS·블로그 생성</button>
                <button type="button" onClick={() => { clearStudioHandoff(); setHandoff(null); }} className="h-7 px-2 rounded-lg text-[10px] opacity-60 hover:opacity-100 cursor-pointer">닫기</button>
              </div>
            </div>
          )}
          {tab === 'cost' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              <div className={`lg:col-span-7 p-4 rounded-2xl border space-y-3 ${ui.card}`}>
                <div className="text-[13.5px] font-black">판매 채널별 원가 · 수수료 · 실마진 시뮬레이터</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11.5px]">
                  <label className="space-y-1 sm:col-span-2">
                    <span className={`font-bold ${ui.muted}`}>품목명</span>
                    <input type="text" value={costForm.itemName} onChange={(e) => setCostForm((p) => ({ ...p, itemName: e.target.value }))} className={`w-full h-9 px-2.5 rounded-lg border outline-none ${ui.input}`} />
                  </label>
                  <label className="space-y-1">
                    <span className={`font-bold ${ui.muted}`}>판매 채널 (수수료 자동)</span>
                    <select value={costForm.channelId} onChange={(e) => setCostForm((p) => ({ ...p, channelId: e.target.value }))} className={`w-full h-9 px-2 rounded-lg border outline-none ${ui.input}`}>
                      {SALES_CHANNELS.map((c) => <option key={c.id} value={c.id}>{c.label} ({(c.feePct + c.pgPct).toFixed(1)}%)</option>)}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className={`font-bold ${ui.muted}`}>판매가 (원)</span>
                    <input type="number" step={500} value={costForm.sellPrice} onChange={(e) => setCostForm((p) => ({ ...p, sellPrice: Number(e.target.value) }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono font-bold outline-none ${ui.input}`} />
                  </label>
                  <label className="space-y-1">
                    <span className={`font-bold ${ui.muted}`}>재료비 합계 (원)</span>
                    <input type="number" step={100} value={costForm.materialCost} onChange={(e) => setCostForm((p) => ({ ...p, materialCost: Number(e.target.value) }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono outline-none ${ui.input}`} />
                  </label>
                  <label className="space-y-1">
                    <span className={`font-bold ${ui.muted}`}>포장·완충재비 (원)</span>
                    <input type="number" step={100} value={costForm.packagingCost} onChange={(e) => setCostForm((p) => ({ ...p, packagingCost: Number(e.target.value) }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono outline-none ${ui.input}`} />
                  </label>
                  <label className="space-y-1">
                    <span className={`font-bold ${ui.muted}`}>제작 시간 (분)</span>
                    <input type="number" step={5} value={costForm.laborMinutes} onChange={(e) => setCostForm((p) => ({ ...p, laborMinutes: Number(e.target.value) }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono outline-none ${ui.input}`} />
                  </label>
                  <label className="space-y-1">
                    <span className={`font-bold ${ui.muted}`}>목표 시급 (원)</span>
                    <input type="number" step={1000} value={costForm.hourlyWage} onChange={(e) => setCostForm((p) => ({ ...p, hourlyWage: Number(e.target.value) }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono outline-none ${ui.input}`} />
                  </label>
                </div>
                <label className="inline-flex items-center gap-2 text-[11.5px] font-bold cursor-pointer">
                  <input type="checkbox" checked={costForm.includeVat} onChange={(e) => setCostForm((p) => ({ ...p, includeVat: e.target.checked }))} className="w-4 h-4 accent-[#0F766E]" />
                  <span>일반과세자 부가세(10%) 반영</span>
                </label>
              </div>

              <div className={`lg:col-span-5 p-4 rounded-2xl border space-y-3 ${ui.card}`}>
                <div className="text-[12px] font-bold opacity-70">{costResult.ch.label} 정산 리포트</div>
                <div className="p-3.5 rounded-xl bg-[#1C2120] text-white space-y-1">
                  <div className="text-[11px] opacity-75">인건비 포함 순이익 (마진율)</div>
                  <div className="text-[24px] font-mono font-black">
                    {costResult.netProfit.toLocaleString()}원
                    <span className={`ml-2 text-[14px] ${costResult.marginPct >= 30 ? 'text-emerald-400' : 'text-amber-300'}`}>({costResult.marginPct}%)</span>
                  </div>
                  <div className="text-[11px] text-emerald-300">인건비 제외 현금 마진: {costResult.netNoLabor.toLocaleString()}원</div>
                </div>
                <div className="space-y-1.5 text-[12px]">
                  <div className="flex justify-between"><span className={ui.muted}>재료·포장·배송</span><span className="font-mono font-bold">-{costResult.directCost.toLocaleString()}원</span></div>
                  <div className="flex justify-between"><span className={ui.muted}>채널+PG 수수료 ({(costResult.ch.feePct + costResult.ch.pgPct).toFixed(1)}%)</span><span className="font-mono font-bold text-rose-500">-{costResult.feeTotal.toLocaleString()}원</span></div>
                  <div className="flex justify-between"><span className={ui.muted}>부가세 예비분</span><span className="font-mono font-bold">-{costResult.vat.toLocaleString()}원</span></div>
                  <div className="flex justify-between"><span className={ui.muted}>제작 인건비 ({costForm.laborMinutes}분)</span><span className="font-mono font-bold">-{costResult.labor.toLocaleString()}원</span></div>
                </div>
                <div className={`p-3 rounded-xl border text-[11.5px] flex items-center justify-between ${ui.sub}`}>
                  <span>순마진 35% 권장 판매가</span>
                  <b className="font-mono text-[13px] text-[#0F766E] dark:text-emerald-400">{costResult.recommended35.toLocaleString()}원</b>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    saveLedger([{ id: `tx_${Date.now()}`, date: new Date().toISOString().slice(0, 10), type: 'income', channel: costResult.ch.label, title: costForm.itemName, amount: costForm.sellPrice }, ...ledger]);
                    notify('장부에 판매 매출 1건 기록됨');
                  }}
                  className="w-full h-9 rounded-xl bg-[#0F766E] text-white text-[12px] font-black cursor-pointer"
                >
                  이 금액으로 장부에 매출 바로 등록
                </button>
              </div>
            </div>
          )}

          {tab === 'quote' && (
            <div className={`p-4 rounded-2xl border space-y-3.5 ${ui.card}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-[14px] font-black">기관 · 단체 원데이 출강 A4 견적서</div>
                <button type="button" onClick={handlePrintQuoteA4} className="h-9 px-3.5 rounded-xl bg-[#1C2120] dark:bg-[#C47B6A] text-white text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer">
                  <Printer className="w-4 h-4" /> A4 견적서 인쇄 · PDF
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11.5px]">
                <label className="space-y-1"><span className={ui.muted}>수신 기관명</span><input type="text" value={quote.orgName} onChange={(e) => setQuote((p) => ({ ...p, orgName: e.target.value }))} className={`w-full h-9 px-2.5 rounded-lg border ${ui.input}`} /></label>
                <label className="space-y-1"><span className={ui.muted}>출강 예정일</span><input type="date" value={quote.classDate} onChange={(e) => setQuote((p) => ({ ...p, classDate: e.target.value }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-1"><span className={ui.muted}>참여 인원 (명)</span><input type="number" min={1} value={quote.headcount} onChange={(e) => setQuote((p) => ({ ...p, headcount: Number(e.target.value) }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono font-bold ${ui.input}`} /></label>
                <label className="space-y-1 sm:col-span-3"><span className={ui.muted}>강의 / 품목명</span><input type="text" value={quote.craftTitle} onChange={(e) => setQuote((p) => ({ ...p, craftTitle: e.target.value }))} className={`w-full h-9 px-2.5 rounded-lg border font-bold ${ui.input}`} /></label>
                <label className="space-y-1"><span className={ui.muted}>1인 재료키트 단가</span><input type="number" step={500} value={quote.kitPricePerPerson} onChange={(e) => setQuote((p) => ({ ...p, kitPricePerPerson: Number(e.target.value) }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-1"><span className={ui.muted}>강사료 (원)</span><input type="number" step={10000} value={quote.instructorFee} onChange={(e) => setQuote((p) => ({ ...p, instructorFee: Number(e.target.value) }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-1"><span className={ui.muted}>출장·운반비 (원)</span><input type="number" step={5000} value={quote.travelFee} onChange={(e) => setQuote((p) => ({ ...p, travelFee: Number(e.target.value) }))} className={`w-full h-9 px-2.5 rounded-lg border font-mono ${ui.input}`} /></label>
              </div>
              <div className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${ui.sub}`}>
                <div className="text-[12px]">공급가 {quoteCalc.subTotal.toLocaleString()}원 + VAT {quoteCalc.vat.toLocaleString()}원</div>
                <div className="text-[18px] font-mono font-black text-[#0F766E] dark:text-emerald-400">
                  총 {quoteCalc.grandTotal.toLocaleString()}원 <span className="text-[11.5px] opacity-75">(1인 {quoteCalc.perPerson.toLocaleString()}원)</span>
                </div>
              </div>
            </div>
          )}

          {tab === 'ledger' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                <div className={`p-3 rounded-xl border ${ui.card}`}><div className={`text-[10.5px] font-bold ${ui.muted}`}>{ledgerSummary.ym} 매출</div><div className="text-[16px] font-mono font-black text-emerald-600">{ledgerSummary.inc.toLocaleString()}원</div></div>
                <div className={`p-3 rounded-xl border ${ui.card}`}><div className={`text-[10.5px] font-bold ${ui.muted}`}>{ledgerSummary.ym} 지출</div><div className="text-[16px] font-mono font-black text-rose-500">{ledgerSummary.exp.toLocaleString()}원</div></div>
                <div className={`p-3 rounded-xl border ${ui.card}`}><div className={`text-[10.5px] font-bold ${ui.muted}`}>월 순이익</div><div className="text-[16px] font-mono font-black">{ledgerSummary.net.toLocaleString()}원</div></div>
              </div>
              <div className={`p-3.5 rounded-2xl border space-y-2.5 ${ui.card}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-black">거래 내역 추가</span>
                  <button type="button" onClick={handleExportLedgerCsv} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.card}`}><Download className="w-3.5 h-3.5" /> CSV 저장</button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-12 gap-2">
                  <input type="date" value={newTx.date} onChange={(e) => setNewTx((p) => ({ ...p, date: e.target.value }))} className={`sm:col-span-3 h-9 px-2 rounded-lg border font-mono text-[11.5px] ${ui.input}`} />
                  <select value={newTx.type} onChange={(e) => setNewTx((p) => ({ ...p, type: e.target.value }))} className={`sm:col-span-2 h-9 px-2 rounded-lg border text-[11.5px] font-bold ${ui.input}`}>
                    <option value="income">수입 (+)</option>
                    <option value="expense">지출 (-)</option>
                  </select>
                  <input type="text" value={newTx.title} onChange={(e) => setNewTx((p) => ({ ...p, title: e.target.value }))} placeholder="내용 (예: 토퍼 주문제작 2건)" className={`col-span-2 sm:col-span-4 h-9 px-2.5 rounded-lg border text-[12px] ${ui.input}`} />
                  <input type="number" value={newTx.amount} onChange={(e) => setNewTx((p) => ({ ...p, amount: e.target.value }))} placeholder="금액" className={`sm:col-span-2 h-9 px-2 rounded-lg border font-mono text-[12px] ${ui.input}`} />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTx.title.trim() || !Number(newTx.amount)) return;
                      saveLedger([{ id: `tx_${Date.now()}`, ...newTx, amount: Number(newTx.amount) }, ...ledger]);
                      setNewTx((p) => ({ ...p, title: '', amount: '' }));
                    }}
                    className="sm:col-span-1 h-9 rounded-lg bg-[#0F766E] text-white font-black text-[12px] cursor-pointer"
                  >
                    +
                  </button>
                </div>
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
                  {ledger.map((r) => (
                    <div key={r.id} className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-[12px] ${ui.sub}`}>
                      <span className="truncate"><b className="font-mono mr-2 opacity-60">{r.date}</b>{r.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`font-mono font-black ${r.type === 'income' ? 'text-emerald-600' : 'text-rose-500'}`}>
                          {r.type === 'income' ? '+' : '-'}{Number(r.amount).toLocaleString()}원
                        </span>
                        <button type="button" onClick={() => saveLedger(ledger.filter((x) => x.id !== r.id))} className="text-stone-400 hover:text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                  {ledger.length === 0 && <div className={`py-6 text-center text-[12px] ${ui.muted}`}>등록된 장부 내역이 없습니다.</div>}
                </div>
              </div>
            </div>
          )}

          {tab === 'inventory' && (
            <div className={`p-4 rounded-2xl border space-y-3 ${ui.card}`}>
              <div className="text-[13.5px] font-black">공방 재료 재고 · 부족 자동 경고</div>
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-2">
                <input type="text" value={newInv.name} onChange={(e) => setNewInv((p) => ({ ...p, name: e.target.value }))} placeholder="재료명" className={`col-span-2 sm:col-span-5 h-9 px-2.5 rounded-lg border text-[12px] ${ui.input}`} />
                <input type="number" value={newInv.stock} onChange={(e) => setNewInv((p) => ({ ...p, stock: Number(e.target.value) }))} placeholder="현재수량" className={`sm:col-span-2 h-9 px-2 rounded-lg border font-mono text-[12px] ${ui.input}`} />
                <input type="number" value={newInv.minStock} onChange={(e) => setNewInv((p) => ({ ...p, minStock: Number(e.target.value) }))} placeholder="안전재고" className={`sm:col-span-2 h-9 px-2 rounded-lg border font-mono text-[12px] ${ui.input}`} />
                <input type="number" value={newInv.unitCost} onChange={(e) => setNewInv((p) => ({ ...p, unitCost: Number(e.target.value) }))} placeholder="단가" className={`sm:col-span-2 h-9 px-2 rounded-lg border font-mono text-[12px] ${ui.input}`} />
                <button
                  type="button"
                  onClick={() => {
                    if (!newInv.name.trim()) return;
                    saveInventory([{ id: `inv_${Date.now()}`, ...newInv }, ...inventory]);
                    setNewInv({ name: '', cat: '토퍼', stock: 10, minStock: 5, unitCost: 1000 });
                  }}
                  className="sm:col-span-1 h-9 rounded-lg bg-[#0F766E] text-white font-black cursor-pointer"
                >
                  <Plus className="w-4 h-4 mx-auto" />
                </button>
              </div>
              <div className="space-y-1.5">
                {inventory.map((it) => {
                  const low = Number(it.stock) <= Number(it.minStock);
                  return (
                    <div key={it.id} className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-[12px] ${low ? 'border-rose-500/40 bg-rose-500/[0.06]' : ui.sub}`}>
                      <div className="min-w-0 flex items-center gap-2">
                        {low && <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                        <span className="font-bold truncate">{it.name}</span>
                        <span className={`text-[10.5px] font-mono ${ui.muted}`}>단가 {Number(it.unitCost).toLocaleString()}원</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => saveInventory(inventory.map((x) => x.id === it.id ? { ...x, stock: Math.max(0, x.stock - 1) } : x))} className="w-7 h-7 rounded border font-bold cursor-pointer">-</button>
                        <span className={`w-10 text-center font-mono font-black ${low ? 'text-rose-500' : ''}`}>{it.stock}</span>
                        <button type="button" onClick={() => saveInventory(inventory.map((x) => x.id === it.id ? { ...x, stock: x.stock + 1 } : x))} className="w-7 h-7 rounded border font-bold cursor-pointer">+</button>
                        <button type="button" onClick={() => saveInventory(inventory.filter((x) => x.id !== it.id))} className="p-1 text-stone-400 hover:text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'crm' && (
            <div className={`p-4 rounded-2xl border space-y-3 ${ui.card}`}>
              <div className="text-[13.5px] font-black">수강생 · 단골 고객 CRM</div>
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-2">
                <input type="text" value={newCust.name} onChange={(e) => setNewCust((p) => ({ ...p, name: e.target.value }))} placeholder="이름" className={`sm:col-span-3 h-9 px-2.5 rounded-lg border text-[12px] ${ui.input}`} />
                <input type="tel" value={newCust.phone} onChange={(e) => setNewCust((p) => ({ ...p, phone: e.target.value }))} placeholder="연락처" className={`sm:col-span-3 h-9 px-2.5 rounded-lg border text-[12px] ${ui.input}`} />
                <input type="text" value={newCust.memo} onChange={(e) => setNewCust((p) => ({ ...p, memo: e.target.value }))} placeholder="수강/주문 메모" className={`col-span-2 sm:col-span-5 h-9 px-2.5 rounded-lg border text-[12px] ${ui.input}`} />
                <button
                  type="button"
                  onClick={() => {
                    if (!newCust.name.trim()) return;
                    saveCrm([{ id: `c_${Date.now()}`, ...newCust, createdAt: new Date().toISOString().slice(0, 10) }, ...crm]);
                    setNewCust({ name: '', phone: '', tag: '원데이', memo: '' });
                  }}
                  className="sm:col-span-1 h-9 rounded-lg bg-[#0F766E] text-white font-black cursor-pointer"
                >
                  +
                </button>
              </div>
              <div className="space-y-1.5">
                {crm.map((c) => (
                  <div key={c.id} className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-[12px] ${ui.sub}`}>
                    <div className="min-w-0"><b>{c.name}</b> <span className={`font-mono text-[11px] ml-1 ${ui.muted}`}>{c.phone}</span> <span className="ml-2 opacity-80">{c.memo}</span></div>
                    <button type="button" onClick={() => saveCrm(crm.filter((x) => x.id !== c.id))} className="text-stone-400 hover:text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
                {crm.length === 0 && <div className={`py-6 text-center text-[12px] ${ui.muted}`}>등록된 고객이 없습니다.</div>}
              </div>
            </div>
          )}

          {tab === 'sns' && (() => {
            const prof = getCraftStudioProfile(handoff?.craftKey || 'glass_art');
            const workTitle = handoff?.title || costForm.itemName || '블라썸 공방 신상 작품';
            const sizeTxt = handoff ? `${handoff.widthMm}×${handoff.heightMm}mm` : '150×200mm';
            const bomTxt = handoff?.bomSummary || '공방 정품 프리미엄 재료 · 1:1 맞춤 설계';
            const instaText = [
              `✨ [${prof.studioName}] ${workTitle}`,
              ``,
              `실측 ${sizeTxt} 사이즈로 정교하게 설계해 완성한 블라썸토퍼 아틀리에 신작입니다.`,
              `• 제작 스펙: ${bomTxt}`,
              snsCustomNote ? `• 공방 노트: ${snsCustomNote}` : '',
              ``,
              `📌 원데이 클래스 · 단체 출강 · 주문제작 문의는 프로필 링크 또는 DM으로 편하게 남겨주세요!`,
              ``,
              prof.snsGuide?.hashtags || '#블라썸토퍼 #김포공방 #원데이클래스 #핸드메이드'
            ].filter(Boolean).join('\n');

            const blogText = [
              `[김포 공방 블라썸토퍼] ${workTitle} 제작기 · 원데이 클래스 & 주문제작 안내`,
              ``,
              `안녕하세요, 김포 블라썸토퍼 아틀리에(@blossom_topper_)입니다.`,
              `오늘은 ${prof.studioName}에서 정밀 도안 설계부터 마감까지 완성한 '${workTitle}'(${sizeTxt}) 제작 과정을 소개해 드릴게요.`,
              ``,
              `■ 작품 규격 및 재료 스펙`,
              `- 품목: ${prof.studioName}`,
              `- 실측 크기: ${sizeTxt}`,
              `- 재료/공정: ${bomTxt}`,
              snsCustomNote ? `- 추가 안내: ${snsCustomNote}` : '',
              ``,
              `■ 실제 공방 제작 공정`,
              ...(prof.snsGuide?.processSteps || []),
              ``,
              `■ 촬영 & 스타일링 포인트`,
              `${prof.snsGuide?.channelTip || ''}`,
              ``,
              `원데이 클래스, 기업·학교 단체 출강, 커스텀 주문제작 모두 가능합니다.`,
              `문의: 인스타그램 @blossom_topper_ / 네이버 톡톡`,
              ``,
              prof.snsGuide?.hashtags || ''
            ].filter(Boolean).join('\n');

            const activeCopy = snsPlatform === 'instagram' ? instaText : blogText;
            return (
              <div className={`p-4 rounded-2xl border space-y-3.5 ${ui.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[14px] font-black">인스타그램 · 네이버 블로그 SEO 자동 발행 스튜디오</div>
                    <div className={`text-[11px] ${ui.muted}`}>스튜디오 도안 치수·재료·공정 데이터가 자동으로 본문에 채워집니다.</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => setSnsPlatform('instagram')} className={`h-8 px-3 rounded-lg text-[11px] font-black cursor-pointer ${snsPlatform === 'instagram' ? 'bg-[#C47B6A] text-white' : `border ${ui.card}`}`}>인스타 피드·릴스</button>
                    <button type="button" onClick={() => setSnsPlatform('blog')} className={`h-8 px-3 rounded-lg text-[11px] font-black cursor-pointer ${snsPlatform === 'blog' ? 'bg-[#0F766E] text-white' : `border ${ui.card}`}`}>네이버 블로그 SEO</button>
                  </div>
                </div>

                <input
                  type="text"
                  value={snsCustomNote}
                  onChange={(e) => setSnsCustomNote(e.target.value)}
                  placeholder="추가하고 싶은 한 줄 (예: 이번 주 토요일 원데이 잔여 2석!)"
                  className={`w-full h-9 px-3 rounded-lg border text-[12px] outline-none ${ui.input}`}
                />

                <div className={`p-3 rounded-xl border text-[11px] space-y-1 ${ui.sub}`}>
                  <div className="font-black text-[#0F766E] dark:text-emerald-400">릴스 · 촬영 팁 ({prof.studioCode})</div>
                  <div>• <b>릴스 훅:</b> {prof.snsGuide?.reelsHook}</div>
                  <div>• <b>사진 구도:</b> {prof.snsGuide?.channelTip}</div>
                </div>

                <textarea
                  readOnly
                  value={activeCopy}
                  rows={12}
                  className={`w-full p-3 rounded-xl border text-[12px] leading-relaxed font-sans outline-none ${ui.input}`}
                />

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeCopy);
                      notify(`${snsPlatform === 'instagram' ? '인스타그램' : '네이버 블로그'} 본문이 클립보드에 복사되었습니다!`);
                    }}
                    className="h-9 px-4 rounded-xl bg-[#1C2120] dark:bg-[#0F766E] text-white text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> 본문 전체 복사
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
