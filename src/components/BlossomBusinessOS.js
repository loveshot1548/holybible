// src/components/BlossomBusinessOS.js
// 블라썸토퍼 올인원 경영 · 초정밀 매출/손익/수수료 정산 · 재료 재고 · 원데이/출강 일정 · CRM OS v3.0
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Check,
  Download,
  Edit3,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X
} from 'lucide-react';

const BOS_STORAGE_KEY = 'blossom_business_os_v3';

const SALES_CHANNELS = [
  { id: 'offline', label: '오프라인 · 원데이', feeRate: 0, color: '#0F766E' },
  { id: 'smartstore', label: '네이버 스마트스토어', feeRate: 5.5, color: '#03C75A' },
  { id: 'idus', label: '아이디어스', feeRate: 22.0, color: '#EA580C' },
  { id: 'coupang', label: '쿠팡', feeRate: 11.0, color: '#2563EB' },
  { id: 'lecture', label: '외부 출강 · B2B', feeRate: 0, color: '#7C3AED' },
  { id: 'instagram', label: '인스타 DM · 카톡', feeRate: 0, color: '#C47B6A' }
];

const CRAFT_LINES = ['글라스아트', '페이퍼 토퍼', '제스모나이트', '발포세라믹', '슈링클스', '재료·운영비'];

const PAYMENT_METHODS = ['카드', '계좌이체', '네이버페이', '현금', '기관정산'];

const SETTLE_STATUSES = [
  { id: 'paid', label: '입금완료', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  { id: 'pending', label: '정산대기', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' },
  { id: 'unpaid', label: '미수금', cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30' }
];

function getMonthStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getDateStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function computeNetAmount(row) {
  const gross = Math.max(0, Number(row.amount) || 0);
  if (row.type === 'expense') return -gross;
  const feeAmt = Math.round(gross * ((Number(row.feeRate) || 0) / 100));
  const vatAmt = row.includeVat ? Math.round(gross / 11) : 0;
  return Math.max(0, gross - feeAmt - vatAmt);
}

function loadDefaultStore() {
  const ym = getMonthStr();
  const today = getDateStr();
  return {
    monthlyGoal: 5000000,
    ledger: [
      { id: 'lg_1', date: `${ym}-03`, type: 'income', channel: 'offline', craft: '글라스아트', title: '선캐처 원데이 클래스 (2인)', qty: 2, amount: 90000, feeRate: 0, includeVat: false, payMethod: '카드', status: 'paid', customer: '김서연 외 1인', memo: '골드 납선 선택' },
      { id: 'lg_2', date: `${ym}-05`, type: 'income', channel: 'smartstore', craft: '페이퍼 토퍼', title: '환갑/생일 맞춤 글리터 토퍼 3건', qty: 3, amount: 54000, feeRate: 5.5, includeVat: false, payMethod: '네이버페이', status: 'paid', customer: '스마트스토어 주문', memo: '당일 발송 완료' },
      { id: 'lg_3', date: `${ym}-08`, type: 'income', channel: 'lecture', craft: '제스모나이트', title: '김포 기관 테라조 트레이 출강 (12명)', qty: 12, amount: 480000, feeRate: 0, includeVat: true, payMethod: '기관정산', status: 'pending', customer: '김포문화센터', memo: '세금계산서 발행 완료' },
      { id: 'lg_4', date: `${ym}-10`, type: 'expense', channel: 'offline', craft: '재료·운영비', title: 'AC100 제스모나이트 5kg + 3mm 납선 2롤', qty: 1, amount: 142000, feeRate: 0, includeVat: false, payMethod: '카드', status: 'paid', customer: '공방 재료상', memo: '정기 발주' }
    ],
    events: [
      { id: 'ev_1', date: today, time: '14:00', kind: '원데이', craft: '글라스아트', title: '아치형 선캐처 1:1 클래스', count: 2, customer: '이지은님', status: '확정' }
    ],
    inventory: [
      { id: 'inv_1', name: '3mm 골드 납선 테이프 (50m)', craft: '글라스아트', stock: 1, minStock: 2, unit: '롤', unitPrice: 80000 },
      { id: 'inv_2', name: '흑지 350g A4 (100매)', craft: '페이퍼 토퍼', stock: 3, minStock: 2, unit: '팩', unitPrice: 18000 },
      { id: 'inv_3', name: '글리터 논셰드 골드/핑크 A4', craft: '페이퍼 토퍼', stock: 1, minStock: 3, unit: '팩', unitPrice: 14000 },
      { id: 'inv_4', name: '제스모나이트 AC100 베이스 5kg', craft: '제스모나이트', stock: 2, minStock: 1, unit: '통', unitPrice: 68000 },
      { id: 'inv_5', name: '슈링클스 반투명 A4 + 6mm 부자재', craft: '슈링클스', stock: 4, minStock: 2, unit: '세트', unitPrice: 15000 }
    ],
    customers: [
      { id: 'cu_1', name: '김서연', phone: '010-****-1234', craft: '글라스아트', visits: 3, totalSpent: 155000, tier: 'VIP', memo: '파스텔 톤 선호 · 친구 추천 1회' },
      { id: 'cu_2', name: '김포문화센터 담당자', phone: '031-***-5678', craft: '제스모나이트', visits: 2, totalSpent: 920000, tier: 'B2B', memo: '분기별 단체 출강 협의' }
    ]
  };
}

function readBosStore() {
  try {
    const raw = localStorage.getItem(BOS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.ledger)) return parsed;
    }
  } catch (_) {}
  return loadDefaultStore();
}

// ★ 일정 D-Day 계산 유틸 (BlossomLaunchpad 등 공용 export)
export function calcDDayInfo(dateStr) {
  if (!dateStr) return { diff: 0, days: 0, text: '일정미정', label: '일정미정', isPast: false, isToday: false, isSoon: false };
  const clean = String(dateStr).slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return { diff: 0, days: 0, text: clean, label: clean, isPast: false, isToday: false, isSoon: false };
  }
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  const text = diff === 0 ? 'D-DAY' : diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
  return {
    diff,
    days: diff,
    text,
    label: text,
    isPast: diff < 0,
    isToday: diff === 0,
    isSoon: diff >= 0 && diff <= 3
  };
}

// ★ 홈 런치패드 & BlossomWorkshop 연동용 실시간 경영 스냅샷
export function getBusinessOsSnapshot() {
  const st = readBosStore();
  const ym = getMonthStr();
  const today = getDateStr();
  let monthIncome = 0;
  let monthExpense = 0;
  let monthNet = 0;
  (st.ledger || []).forEach((row) => {
    if (!String(row.date || '').startsWith(ym)) return;
    if (row.type === 'expense') {
      monthExpense += Number(row.amount) || 0;
      monthNet -= Number(row.amount) || 0;
    } else {
      monthIncome += Number(row.amount) || 0;
      monthNet += computeNetAmount(row);
    }
  });
  const upcoming = (st.events || []).filter((e) => String(e.date || '') >= today).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const lowStockCount = (st.inventory || []).filter((it) => Number(it.stock) <= Number(it.minStock)).length;
  return {
    monthIncome,
    monthExpense,
    monthNet,
    monthClassCount: (st.events || []).filter((e) => String(e.date || '').startsWith(ym)).length,
    lowStockCount,
    upcomingCount: upcoming.length,
    upcomingTop: upcoming.slice(0, 3),
    majorDDays: [],
    nextSeason: { label: '기념일·원데이 시즌', dDay: 14 }
  };
}

export default function BlossomBusinessOS({
  initialTab = 'dashboard',
  isDark = false,
  onNotify = null,
  onDataChanged = null
}) {
  const normalizeTab = (t) => (['dashboard', 'ledger', 'calendar', 'inventory', 'crm'].includes(t) ? t : t === 'cost' ? 'ledger' : t === 'quote' ? 'calendar' : 'dashboard');
  const [tab, setTab] = useState(() => normalizeTab(initialTab));
  const [store, setStore] = useState(() => readBosStore());
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthStr());

  // 장부 필터 & 폼 상태
  const [searchQ, setSearchQ] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'income' | 'expense'
  const [filterChannel, setFilterChannel] = useState('all');
  const [filterCraft, setFilterCraft] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [editingRowId, setEditingRowId] = useState('');

  const [form, setForm] = useState({
    date: getDateStr(),
    type: 'income',
    channel: 'offline',
    craft: '글라스아트',
    title: '',
    qty: 1,
    amount: 45000,
    feeRate: 0,
    includeVat: false,
    payMethod: '카드',
    status: 'paid',
    customer: '',
    memo: ''
  });

  // 일정/재고/CRM 빠른 추가 폼
  const [newEvent, setNewEvent] = useState({ date: getDateStr(), time: '14:00', kind: '원데이', craft: '글라스아트', title: '', count: 2, customer: '', status: '확정' });
  const [newInv, setNewInv] = useState({ name: '', craft: '글라스아트', stock: 1, minStock: 2, unit: '개', unitPrice: 15000 });
  const [newCust, setNewCust] = useState({ name: '', phone: '', craft: '글라스아트', visits: 1, totalSpent: 45000, tier: '일반', memo: '' });

  const notify = useCallback((m) => { if (typeof onNotify === 'function') onNotify(m); }, [onNotify]);

  useEffect(() => {
    setTab(normalizeTab(initialTab));
  }, [initialTab]);

  const updateStore = useCallback((updater) => {
    setStore((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try { localStorage.setItem(BOS_STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
      if (typeof onDataChanged === 'function') onDataChanged();
      return next;
    });
  }, [onDataChanged]);

  // 선택 월 기준 손익 · 채널별 · 품목별 정밀 집계
  const monthRows = useMemo(
    () => (store.ledger || []).filter((r) => String(r.date || '').startsWith(selectedMonth)),
    [store.ledger, selectedMonth]
  );

  const metrics = useMemo(() => {
    let grossIncome = 0, totalFee = 0, totalVat = 0, netIncome = 0, totalExpense = 0, pendingAmt = 0;
    const byChannel = {};
    const byCraft = {};

    monthRows.forEach((r) => {
      const amt = Math.max(0, Number(r.amount) || 0);
      if (r.type === 'expense') {
        totalExpense += amt;
      } else {
        const fee = Math.round(amt * ((Number(r.feeRate) || 0) / 100));
        const vat = r.includeVat ? Math.round(amt / 11) : 0;
        const net = Math.max(0, amt - fee - vat);
        grossIncome += amt;
        totalFee += fee;
        totalVat += vat;
        netIncome += net;
        if (r.status !== 'paid') pendingAmt += net;
        byChannel[r.channel] = (byChannel[r.channel] || 0) + amt;
        byCraft[r.craft] = (byCraft[r.craft] || 0) + amt;
      }
    });
    const operatingProfit = netIncome - totalExpense;
    const profitMargin = grossIncome > 0 ? Math.round((operatingProfit / grossIncome) * 100) : 0;
    const goalPct = Math.min(100, Math.round((grossIncome / Math.max(1, store.monthlyGoal || 5000000)) * 100));
    return { grossIncome, totalFee, totalVat, netIncome, totalExpense, operatingProfit, profitMargin, pendingAmt, goalPct, byChannel, byCraft };
  }, [monthRows, store.monthlyGoal]);

  // 최근 6개월 매출/순이익 추이
  const trend6m = useMemo(() => {
    const [yy, mm] = selectedMonth.split('-').map(Number);
    const out = [];
    for (let k = 5; k >= 0; k--) {
      const d = new Date(yy, (mm || 1) - 1 - k, 1);
      const key = getMonthStr(d);
      let inc = 0, exp = 0;
      (store.ledger || []).forEach((r) => {
        if (!String(r.date || '').startsWith(key)) return;
        if (r.type === 'expense') exp += Number(r.amount) || 0;
        else inc += Number(r.amount) || 0;
      });
      out.push({ key, label: `${d.getMonth() + 1}월`, inc, exp, net: inc - exp });
    }
    return out;
  }, [store.ledger, selectedMonth]);

  // 다중 필터링된 장부 행
  const filteredLedger = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return monthRows
      .filter((r) => {
        if (filterType !== 'all' && r.type !== filterType) return false;
        if (filterChannel !== 'all' && r.channel !== filterChannel) return false;
        if (filterCraft !== 'all' && r.craft !== filterCraft) return false;
        if (filterStatus !== 'all' && r.status !== filterStatus) return false;
        if (q && !`${r.title} ${r.customer} ${r.memo} ${r.craft}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [monthRows, filterType, filterChannel, filterCraft, filterStatus, searchQ]);

  const handleSaveLedgerRow = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return notify('내역 제목을 입력해 주세요.');
    const payload = {
      ...form,
      id: editingRowId || `lg_${Date.now().toString(36)}`,
      qty: Math.max(1, Number(form.qty) || 1),
      amount: Math.max(0, Number(form.amount) || 0),
      feeRate: form.type === 'expense' ? 0 : Math.max(0, Number(form.feeRate) || 0)
    };
    updateStore((prev) => ({
      ...prev,
      ledger: editingRowId
        ? prev.ledger.map((x) => (x.id === editingRowId ? payload : x))
        : [payload, ...prev.ledger]
    }));
    setEditingRowId('');
    setForm((p) => ({ ...p, title: '', customer: '', memo: '' }));
    notify(editingRowId ? '매출/지출 내역이 수정되었습니다.' : '새 매출/지출 내역이 장부에 등록되었습니다!');
  };

  // ★ 엑셀 한글 깨짐 0% UTF-8 BOM CSV 내보내기
  const handleExportCsv = () => {
    const headers = ['날짜', '구분', '채널', '품목', '내역', '수량', '총액(원)', '수수료(%)', '부가세공제', '실정산액(원)', '결제수단', '정산상태', '고객/거래처', '메모'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredLedger.map((r) => {
      const ch = SALES_CHANNELS.find((c) => c.id === r.channel)?.label || r.channel;
      const st = SETTLE_STATUSES.find((s) => s.id === r.status)?.label || r.status;
      return [r.date, r.type === 'expense' ? '지출' : '매출', ch, r.craft, r.title, r.qty, r.amount, r.feeRate, r.includeVat ? 'Y' : 'N', computeNetAmount(r), r.payMethod, st, r.customer, r.memo].map(esc).join(',');
    });
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `블라썸토퍼_매출장부_${selectedMonth}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    notify(`📊 ${selectedMonth} 매출·지출 엑셀 CSV 저장 완료!`);
  };

  // ★ A4 월간 정산 리포트 PDF 출력
  const handlePrintSettlementPdf = () => {
    const rowsHtml = filteredLedger.map((r) => {
      const ch = SALES_CHANNELS.find((c) => c.id === r.channel)?.label || r.channel;
      const net = computeNetAmount(r);
      return `<tr><td>${r.date}</td><td>${r.type === 'expense' ? '지출' : '매출'}</td><td>${ch}</td><td>${r.craft}</td><td>${r.title}</td><td style="text-align:right;font-family:monospace;">${Number(r.amount).toLocaleString()}</td><td style="text-align:right;font-family:monospace;font-weight:800;color:${net >= 0 ? '#0f766e' : '#e11d48'};">${net.toLocaleString()}</td></tr>`;
    }).join('');
    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>블라썸토퍼 ${selectedMonth} 월간 정산서</title>
      <style>
        @page { size: A4 portrait; margin: 12mm; }
        body { font-family:'Pretendard','Malgun Gothic',sans-serif; color:#0f172a; margin:0; }
        .hd { display:flex; justify-content:space-between; border-bottom:2px solid #0f766e; padding-bottom:8px; margin-bottom:14px; }
        .kpi { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:16px; }
        .card { border:1px solid #e2e8f0; border-radius:10px; padding:10px; background:#f8fafc; }
        .card small { font-size:10px; color:#64748b; display:block; }
        .card b { font-size:16px; font-family:monospace; }
        table { width:100%; border-collapse:collapse; font-size:11px; }
        th, td { border:1px solid #e2e8f0; padding:6px 8px; }
        th { background:#0f172a; color:#fff; text-align:left; }
        @media print { .no-print { display:none; } }
      </style></head><body>
      <div class="no-print" style="padding:10px;background:#0f172a;color:#fff;display:flex;justify-content:space-between;margin-bottom:14px;">
        <span>블라썸토퍼 월간 정산 보고서 (${selectedMonth})</span>
        <button onclick="window.print()" style="padding:6px 14px;background:#14b8a6;border:0;border-radius:6px;font-weight:900;cursor:pointer;">PDF 저장 / 인쇄</button>
      </div>
      <div class="hd"><div><b>블라썸토퍼 아틀리에 월간 매출·손익 정산서</b></div><div style="font-family:monospace;">기준월: ${selectedMonth}</div></div>
      <div class="kpi">
        <div class="card"><small>총 매출</small><b>${metrics.grossIncome.toLocaleString()}원</b></div>
        <div class="card"><small>수수료·부가세 공제</small><b style="color:#d97706;">-${(metrics.totalFee + metrics.totalVat).toLocaleString()}원</b></div>
        <div class="card"><small>총 지출(재료·운영)</small><b style="color:#e11d48;">-${metrics.totalExpense.toLocaleString()}원</b></div>
        <div class="card"><small>최종 순수익 (${metrics.profitMargin}%)</small><b style="color:#0f766e;">${metrics.operatingProfit.toLocaleString()}원</b></div>
      </div>
      <table><thead><tr><th>날짜</th><th>구분</th><th>채널</th><th>품목</th><th>내역</th><th style="text-align:right;">총액</th><th style="text-align:right;">실정산액</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      </body></html>`);
    win.document.close();
  };

  const ui = {
    bg: isDark ? 'bg-[#101318] text-[#F2EFEA]' : 'bg-[#F4F1EB] text-[#1C1917]',
    card: isDark ? 'bg-[#181C23] border-white/10' : 'bg-white border-[#E4DFD6]',
    sub: isDark ? 'bg-[#12161C] border-white/10' : 'bg-[#FAF8F4] border-[#E6E1D8]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F2EFEA]' : 'bg-white hover:bg-[#F3EFE8] border-[#DFD9CE] text-[#1C1917]',
    muted: isDark ? 'text-slate-400' : 'text-stone-500'
  };

  const lowStockItems = (store.inventory || []).filter((it) => Number(it.stock) <= Number(it.minStock));

  return (
    <div className={`h-full w-full flex flex-col overflow-hidden ${ui.bg}`}>
      {/* 상단 내비게이션 & 기준월 선택 */}
      <div className={`shrink-0 px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2 ${ui.card}`}>
        <div className="flex items-center gap-1 flex-wrap">
          {[
            { id: 'dashboard', l: '경영 대시보드', ic: BarChart3 },
            { id: 'ledger', l: '매출·지출 정밀장부', ic: Wallet },
            { id: 'calendar', l: '원데이·출강 일정', ic: Calendar },
            { id: 'inventory', l: `재료 재고${lowStockItems.length ? ` (${lowStockItems.length})` : ''}`, ic: AlertTriangle },
            { id: 'crm', l: '고객 CRM', ic: Users }
          ].map((t) => {
            const IC = t.ic;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-8 px-3 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${tab === t.id ? 'bg-[#0F766E] text-white border-[#0F766E]' : ui.btn}`}
              >
                <IC className="w-3.5 h-3.5" /> {t.l}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className={`h-8 px-2.5 rounded-xl border font-mono text-[11.5px] font-bold outline-none ${ui.sub}`} />
          <button type="button" onClick={handleExportCsv} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
            <Download className="w-3.5 h-3.5 text-[#0F766E]" /> 엑셀 CSV
          </button>
          <button type="button" onClick={handlePrintSettlementPdf} className="h-8 px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> 월간 정산 PDF
          </button>
        </div>
      </div>

      {/* 본문 스크롤 영역 */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-4 max-w-7xl mx-auto w-full">
        {/* KPI 5대 핵심 지표 (대시보드 & 장부 공통 노출) */}
        {(tab === 'dashboard' || tab === 'ledger') && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className={`p-3.5 rounded-2xl border ${ui.card}`}>
              <div className={`text-[10.5px] font-bold ${ui.muted}`}>{selectedMonth} 총 매출</div>
              <div className="text-[20px] sm:text-[22px] font-mono font-black mt-1">{metrics.grossIncome.toLocaleString()}원</div>
              <div className="text-[10px] font-mono text-[#0F766E] font-bold mt-0.5">목표 달성률 {metrics.goalPct}%</div>
            </div>
            <div className={`p-3.5 rounded-2xl border ${ui.card}`}>
              <div className={`text-[10.5px] font-bold ${ui.muted}`}>수수료 · 부가세 공제</div>
              <div className="text-[20px] sm:text-[22px] font-mono font-black text-amber-600 mt-1">-{(metrics.totalFee + metrics.totalVat).toLocaleString()}원</div>
              <div className={`text-[10px] font-mono mt-0.5 ${ui.muted}`}>수수료 {metrics.totalFee.toLocaleString()} · VAT {metrics.totalVat.toLocaleString()}</div>
            </div>
            <div className={`p-3.5 rounded-2xl border ${ui.card}`}>
              <div className={`text-[10.5px] font-bold ${ui.muted}`}>총 지출 (재료·운영)</div>
              <div className="text-[20px] sm:text-[22px] font-mono font-black text-rose-500 mt-1">-{metrics.totalExpense.toLocaleString()}원</div>
              <div className={`text-[10px] font-mono mt-0.5 ${ui.muted}`}>정산 대기 {metrics.pendingAmt.toLocaleString()}원</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#0F766E] text-white shadow-md">
              <div className="text-[10.5px] font-bold opacity-85">실질 순수익 (Net Profit)</div>
              <div className="text-[20px] sm:text-[22px] font-mono font-black mt-1">{metrics.operatingProfit.toLocaleString()}원</div>
              <div className="text-[10px] font-mono opacity-90 mt-0.5">순이익률 {metrics.profitMargin}%</div>
            </div>
            <div className={`p-3.5 rounded-2xl border col-span-2 lg:col-span-1 space-y-1.5 ${ui.card}`}>
              <div className="flex items-center justify-between text-[10.5px] font-bold">
                <span className={ui.muted}>월 목표 매출 설정</span>
                <span className="font-mono text-[#0F766E]">{metrics.goalPct}%</span>
              </div>
              <input
                type="number"
                step={500000}
                min={500000}
                value={store.monthlyGoal || 5000000}
                onChange={(e) => updateStore((p) => ({ ...p, monthlyGoal: Math.max(100000, Number(e.target.value) || 5000000) }))}
                className={`w-full h-7 px-2 rounded-lg border font-mono text-[11.5px] font-bold outline-none ${ui.sub}`}
              />
              <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div className="h-full bg-[#0F766E] rounded-full transition-all" style={{ width: `${metrics.goalPct}%` }} />
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: 경영 대시보드 (6개월 추이 + 채널별/품목별 분해) */}
        {tab === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* 6개월 매출·지출 추이 바 차트 */}
            <div className={`lg:col-span-7 p-4 rounded-2xl border space-y-3 ${ui.card}`}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-black">최근 6개월 매출 · 순이익 추이</span>
                <span className={`text-[10.5px] font-mono ${ui.muted}`}>단위: 만원</span>
              </div>
              <div className="h-[210px] flex items-end gap-3 pt-4">
                {(() => {
                  const maxV = Math.max(500000, ...trend6m.map((m) => Math.max(m.inc, m.exp)));
                  return trend6m.map((m) => (
                    <div key={m.key} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                      <div className="text-[10px] font-mono font-bold text-[#0F766E]">{Math.round(m.inc / 10000)}만</div>
                      <div className="w-full flex items-end justify-center gap-1 flex-1">
                        <div className="w-5 sm:w-7 rounded-t-lg bg-[#0F766E] transition-all" style={{ height: `${Math.max(6, (m.inc / maxV) * 100)}%` }} title={`매출 ${m.inc.toLocaleString()}원`} />
                        <div className="w-3 sm:w-4 rounded-t-lg bg-rose-400/80 transition-all" style={{ height: `${Math.max(4, (m.exp / maxV) * 100)}%` }} title={`지출 ${m.exp.toLocaleString()}원`} />
                      </div>
                      <span className={`text-[11px] font-bold ${m.key === selectedMonth ? 'text-[#0F766E]' : ui.muted}`}>{m.label}</span>
                    </div>
                  ));
                })()}
              </div>
            </div>

            {/* 판매 채널별 & 품목별 매출 비중 */}
            <div className={`lg:col-span-5 p-4 rounded-2xl border space-y-4 ${ui.card}`}>
              <div className="space-y-2">
                <div className="text-[13px] font-black">판매 채널별 매출 (수수료율 표시)</div>
                {SALES_CHANNELS.map((ch) => {
                  const val = metrics.byChannel[ch.id] || 0;
                  const pct = metrics.grossIncome > 0 ? Math.round((val / metrics.grossIncome) * 100) : 0;
                  return (
                    <div key={ch.id} className="space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span className="font-bold">{ch.label} <span className={`font-mono text-[9.5px] ${ui.muted}`}>({ch.feeRate}%)</span></span>
                        <span className="font-mono font-black">{val.toLocaleString()}원 ({pct}%)</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: ch.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-black/10 dark:border-white/10 space-y-1.5">
                <div className="text-[12.5px] font-black">품목별 매출 TOP</div>
                <div className="flex flex-wrap gap-1.5">
                  {CRAFT_LINES.filter((c) => c !== '재료·운영비').map((cr) => (
                    <div key={cr} className={`px-2.5 py-1.5 rounded-xl border text-[11px] ${ui.sub}`}>
                      <span className="font-bold mr-1.5">{cr}</span>
                      <b className="font-mono text-[#0F766E]">{(metrics.byCraft[cr] || 0).toLocaleString()}원</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: 초정밀 매출·지출 상세 장부 */}
        {tab === 'ledger' && (
          <div className="space-y-4">
            {/* 빠른 입력 / 수정 폼 */}
            <form onSubmit={handleSaveLedgerRow} className={`p-4 rounded-2xl border space-y-3 ${ui.card}`}>
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-black text-[#0F766E] inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> {editingRowId ? '선택 내역 수정 중' : '매출 · 지출 정밀 등록 (채널 수수료 자동 적용)'}
                </span>
                {editingRowId && (
                  <button type="button" onClick={() => setEditingRowId('')} className="text-[11px] text-rose-500 font-bold inline-flex items-center gap-0.5 cursor-pointer"><X className="w-3.5 h-3.5" /> 수정 취소</button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-[11.5px]">
                <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className={`h-9 px-2 rounded-xl border font-mono ${ui.sub}`} />
                <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value, feeRate: e.target.value === 'expense' ? 0 : p.feeRate }))} className={`h-9 px-2 rounded-xl border font-bold ${ui.sub}`}>
                  <option value="income">매출 (+)</option>
                  <option value="expense">지출 (-)</option>
                </select>
                <select
                  value={form.channel}
                  onChange={(e) => {
                    const ch = SALES_CHANNELS.find((c) => c.id === e.target.value);
                    setForm((p) => ({ ...p, channel: e.target.value, feeRate: p.type === 'expense' ? 0 : (ch?.feeRate ?? 0) }));
                  }}
                  className={`h-9 px-2 rounded-xl border font-bold ${ui.sub}`}
                >
                  {SALES_CHANNELS.map((c) => <option key={c.id} value={c.id}>{c.label} ({c.feeRate}%)</option>)}
                </select>
                <select value={form.craft} onChange={(e) => setForm((p) => ({ ...p, craft: e.target.value }))} className={`h-9 px-2 rounded-xl border font-bold ${ui.sub}`}>
                  {CRAFT_LINES.map((cr) => <option key={cr} value={cr}>{cr}</option>)}
                </select>
                <select value={form.payMethod} onChange={(e) => setForm((p) => ({ ...p, payMethod: e.target.value }))} className={`h-9 px-2 rounded-xl border font-bold ${ui.sub}`}>
                  {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                </select>
                <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className={`h-9 px-2 rounded-xl border font-bold ${ui.sub}`}>
                  {SETTLE_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-[11.5px] items-center">
                <input type="text" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="상세 내역 (예: 선캐처 원데이 2인 / 환갑 토퍼 주문제작)" className={`sm:col-span-4 h-9 px-3 rounded-xl border font-bold outline-none ${ui.sub}`} />
                <input type="number" min={0} step={1000} value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: Number(e.target.value) }))} placeholder="금액(원)" className={`sm:col-span-2 h-9 px-2.5 rounded-xl border font-mono font-bold outline-none ${ui.sub}`} />
                <label className={`sm:col-span-2 h-9 px-2.5 rounded-xl border flex items-center justify-between font-mono ${ui.sub}`}>
                  <span className="font-sans text-[10.5px]">수수료%</span>
                  <input type="number" min={0} max={40} step={0.5} value={form.feeRate} onChange={(e) => setForm((p) => ({ ...p, feeRate: Number(e.target.value) }))} className="w-12 bg-transparent text-right font-bold outline-none" />
                </label>
                <input type="text" value={form.customer} onChange={(e) => setForm((p) => ({ ...p, customer: e.target.value }))} placeholder="고객명/거래처" className={`sm:col-span-2 h-9 px-2.5 rounded-xl border outline-none ${ui.sub}`} />
                <button type="submit" className="sm:col-span-2 h-9 rounded-xl bg-[#0F766E] hover:brightness-110 text-white font-black inline-flex items-center justify-center gap-1 cursor-pointer">
                  {editingRowId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />} {editingRowId ? '수정 저장' : '장부 등록'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                  <input type="checkbox" checked={form.includeVat} onChange={(e) => setForm((p) => ({ ...p, includeVat: e.target.checked }))} className="accent-[#0F766E]" />
                  부가세(VAT 10%) 별도 공제 반영
                </label>
                <span className="font-mono font-black text-[#0F766E]">
                  예상 실수령액: {computeNetAmount(form).toLocaleString()}원
                </span>
              </div>
            </form>

            {/* 다중 검색 · 필터 바 */}
            <div className={`p-2.5 rounded-2xl border flex flex-wrap items-center gap-2 text-[11px] ${ui.card}`}>
              <div className={`flex-1 min-w-[180px] h-8 px-2.5 rounded-xl border flex items-center gap-1.5 ${ui.sub}`}>
                <Search className="w-3.5 h-3.5 text-stone-400" />
                <input type="text" value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="내역·고객·메모 검색..." className="flex-1 bg-transparent outline-none" />
              </div>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={`h-8 px-2 rounded-xl border font-bold ${ui.sub}`}>
                <option value="all">구분: 전체</option><option value="income">매출만</option><option value="expense">지출만</option>
              </select>
              <select value={filterChannel} onChange={(e) => setFilterChannel(e.target.value)} className={`h-8 px-2 rounded-xl border font-bold ${ui.sub}`}>
                <option value="all">채널: 전체</option>
                {SALES_CHANNELS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <select value={filterCraft} onChange={(e) => setFilterCraft(e.target.value)} className={`h-8 px-2 rounded-xl border font-bold ${ui.sub}`}>
                <option value="all">품목: 전체</option>
                {CRAFT_LINES.map((cr) => <option key={cr} value={cr}>{cr}</option>)}
              </select>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={`h-8 px-2 rounded-xl border font-bold ${ui.sub}`}>
                <option value="all">정산: 전체</option>
                {SETTLE_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>

            {/* 상세 매출 테이블 */}
            <div className={`rounded-2xl border overflow-hidden ${ui.card}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className={`border-b text-[10.5px] font-mono uppercase ${ui.sub} ${ui.muted}`}>
                      <th className="p-2.5">날짜</th>
                      <th className="p-2.5">채널 · 품목</th>
                      <th className="p-2.5">내역 · 고객</th>
                      <th className="p-2.5 text-right">총액</th>
                      <th className="p-2.5 text-right">수수료/VAT 후 실정산</th>
                      <th className="p-2.5 text-center">정산상태</th>
                      <th className="p-2.5 text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLedger.length === 0 ? (
                      <tr><td colSpan={7} className={`p-8 text-center ${ui.muted}`}>해당 조건의 매출·지출 내역이 없습니다.</td></tr>
                    ) : (
                      filteredLedger.map((r) => {
                        const ch = SALES_CHANNELS.find((c) => c.id === r.channel);
                        const st = SETTLE_STATUSES.find((s) => s.id === r.status) || SETTLE_STATUSES[0];
                        const net = computeNetAmount(r);
                        return (
                          <tr key={r.id} className="border-b border-black/5 dark:border-white/5 hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                            <td className="p-2.5 font-mono text-[11px] whitespace-nowrap">{r.date}</td>
                            <td className="p-2.5 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-black text-white mr-1" style={{ backgroundColor: r.type === 'expense' ? '#E11D48' : (ch?.color || '#0F766E') }}>
                                {r.type === 'expense' ? '지출' : (ch?.label.split(' ')[0] || '매출')}
                              </span>
                              <span className="font-bold text-[11px]">{r.craft}</span>
                            </td>
                            <td className="p-2.5 min-w-[200px]">
                              <div className="font-extrabold">{r.title}</div>
                              <div className={`text-[10.5px] ${ui.muted}`}>{r.customer || '-'} · {r.payMethod} {r.memo ? `· ${r.memo}` : ''}</div>
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold whitespace-nowrap">{Number(r.amount).toLocaleString()}원</td>
                            <td className={`p-2.5 text-right font-mono font-black whitespace-nowrap ${net >= 0 ? 'text-[#0F766E]' : 'text-rose-500'}`}>
                              {net >= 0 ? '+' : ''}{net.toLocaleString()}원
                              {r.feeRate > 0 && <span className="block text-[9.5px] font-normal text-amber-600">수수료 {r.feeRate}%</span>}
                            </td>
                            <td className="p-2.5 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  const order = ['paid', 'pending', 'unpaid'];
                                  const nxt = order[(order.indexOf(r.status) + 1) % order.length];
                                  updateStore((p) => ({ ...p, ledger: p.ledger.map((x) => (x.id === r.id ? { ...x, status: nxt } : x)) }));
                                }}
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-black cursor-pointer ${st.cls}`}
                              >
                                {st.label}
                              </button>
                            </td>
                            <td className="p-2.5 text-right whitespace-nowrap">
                              <button type="button" onClick={() => { setEditingRowId(r.id); setForm({ ...r }); }} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                              <button type="button" onClick={() => updateStore((p) => ({ ...p, ledger: p.ledger.filter((x) => x.id !== r.id) }))} className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: 원데이 · 출강 일정 */}
        {tab === 'calendar' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newEvent.title.trim()) return;
                updateStore((p) => ({ ...p, events: [{ ...newEvent, id: `ev_${Date.now()}` }, ...(p.events || [])] }));
                setNewEvent((p) => ({ ...p, title: '', customer: '' }));
                notify('새 원데이·출강 일정이 등록되었습니다.');
              }}
              className={`p-3.5 rounded-2xl border grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11.5px] ${ui.card}`}
            >
              <input type="date" value={newEvent.date} onChange={(e) => setNewEvent((p) => ({ ...p, date: e.target.value }))} className={`h-9 px-2 rounded-xl border font-mono ${ui.sub}`} />
              <input type="time" value={newEvent.time} onChange={(e) => setNewEvent((p) => ({ ...p, time: e.target.value }))} className={`h-9 px-2 rounded-xl border font-mono ${ui.sub}`} />
              <select value={newEvent.craft} onChange={(e) => setNewEvent((p) => ({ ...p, craft: e.target.value }))} className={`h-9 px-2 rounded-xl border font-bold ${ui.sub}`}>
                {CRAFT_LINES.filter((c) => c !== '재료·운영비').map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="text" value={newEvent.title} onChange={(e) => setNewEvent((p) => ({ ...p, title: e.target.value }))} placeholder="클래스 / 출강명" className={`col-span-2 h-9 px-2.5 rounded-xl border font-bold outline-none ${ui.sub}`} />
              <button type="submit" className="h-9 rounded-xl bg-[#0F766E] text-white font-black cursor-pointer">+ 일정 추가</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {(store.events || []).map((ev) => (
                <div key={ev.id} className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${ui.card}`}>
                  <div>
                    <div className="text-[10.5px] font-mono font-black text-[#0F766E]">{ev.date} {ev.time} · {ev.kind} · {ev.craft}</div>
                    <div className="text-[13.5px] font-extrabold mt-0.5">{ev.title}</div>
                    <div className={`text-[11px] ${ui.muted}`}>{ev.customer || '예약자'} · {ev.count}명</div>
                  </div>
                  <button type="button" onClick={() => updateStore((p) => ({ ...p, events: p.events.filter((x) => x.id !== ev.id) }))} className="p-2 text-rose-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: 재료 재고 & 안전재고 알림 */}
        {tab === 'inventory' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newInv.name.trim()) return;
                updateStore((p) => ({ ...p, inventory: [{ ...newInv, id: `inv_${Date.now()}` }, ...(p.inventory || [])] }));
                setNewInv((p) => ({ ...p, name: '' }));
                notify('재료 품목이 재고에 추가되었습니다.');
              }}
              className={`p-3.5 rounded-2xl border grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11.5px] ${ui.card}`}
            >
              <input type="text" value={newInv.name} onChange={(e) => setNewInv((p) => ({ ...p, name: e.target.value }))} placeholder="재료명 (예: 3mm 골드 납선)" className={`col-span-2 h-9 px-2.5 rounded-xl border font-bold outline-none ${ui.sub}`} />
              <select value={newInv.craft} onChange={(e) => setNewInv((p) => ({ ...p, craft: e.target.value }))} className={`h-9 px-2 rounded-xl border font-bold ${ui.sub}`}>
                {CRAFT_LINES.filter((c) => c !== '재료·운영비').map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="number" min={0} value={newInv.stock} onChange={(e) => setNewInv((p) => ({ ...p, stock: Number(e.target.value) }))} placeholder="현재재고" className={`h-9 px-2 rounded-xl border font-mono ${ui.sub}`} />
              <input type="number" min={1} value={newInv.minStock} onChange={(e) => setNewInv((p) => ({ ...p, minStock: Number(e.target.value) }))} placeholder="안전재고" className={`h-9 px-2 rounded-xl border font-mono ${ui.sub}`} />
              <button type="submit" className="h-9 rounded-xl bg-[#0F766E] text-white font-black cursor-pointer">+ 재고 추가</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {(store.inventory || []).map((it) => {
                const isLow = Number(it.stock) <= Number(it.minStock);
                return (
                  <div key={it.id} className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${isLow ? 'border-rose-400 bg-rose-500/5' : ui.card}`}>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white">{it.craft}</span>
                        {isLow && <span className="text-[10px] font-black text-rose-500">⚠ 발주 필요</span>}
                      </div>
                      <div className="text-[13px] font-extrabold mt-1">{it.name}</div>
                      <div className={`text-[11px] font-mono ${ui.muted}`}>안전재고 {it.minStock}{it.unit} · 단가 {Number(it.unitPrice || 0).toLocaleString()}원</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => updateStore((p) => ({ ...p, inventory: p.inventory.map((x) => (x.id === it.id ? { ...x, stock: Math.max(0, Number(x.stock) - 1) } : x)) }))} className={`w-7 h-7 rounded-lg border font-black cursor-pointer ${ui.sub}`}>-</button>
                      <span className={`font-mono text-[14px] font-black w-12 text-center ${isLow ? 'text-rose-500' : 'text-[#0F766E]'}`}>{it.stock}{it.unit}</span>
                      <button type="button" onClick={() => updateStore((p) => ({ ...p, inventory: p.inventory.map((x) => (x.id === it.id ? { ...x, stock: Number(x.stock) + 1 } : x)) }))} className={`w-7 h-7 rounded-lg border font-black cursor-pointer ${ui.sub}`}>+</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 5: 고객 CRM */}
        {tab === 'crm' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCust.name.trim()) return;
                updateStore((p) => ({ ...p, customers: [{ ...newCust, id: `cu_${Date.now()}` }, ...(p.customers || [])] }));
                setNewCust((p) => ({ ...p, name: '', phone: '', memo: '' }));
                notify('고객 카드가 CRM에 등록되었습니다.');
              }}
              className={`p-3.5 rounded-2xl border grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11.5px] ${ui.card}`}
            >
              <input type="text" value={newCust.name} onChange={(e) => setNewCust((p) => ({ ...p, name: e.target.value }))} placeholder="고객 / 기관명" className={`h-9 px-2.5 rounded-xl border font-bold outline-none ${ui.sub}`} />
              <input type="text" value={newCust.phone} onChange={(e) => setNewCust((p) => ({ ...p, phone: e.target.value }))} placeholder="연락처" className={`h-9 px-2.5 rounded-xl border font-mono outline-none ${ui.sub}`} />
              <select value={newCust.tier} onChange={(e) => setNewCust((p) => ({ ...p, tier: e.target.value }))} className={`h-9 px-2 rounded-xl border font-bold ${ui.sub}`}>
                <option value="일반">일반</option><option value="단골">단골</option><option value="VIP">VIP</option><option value="B2B">B2B 출강</option>
              </select>
              <input type="text" value={newCust.memo} onChange={(e) => setNewCust((p) => ({ ...p, memo: e.target.value }))} placeholder="취향 · 수강 이력 메모" className={`col-span-2 h-9 px-2.5 rounded-xl border outline-none ${ui.sub}`} />
              <button type="submit" className="h-9 rounded-xl bg-[#0F766E] text-white font-black cursor-pointer">+ 고객 등록</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {(store.customers || []).map((cu) => (
                <div key={cu.id} className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${ui.card}`}>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#C47B6A] text-white text-[9.5px] font-black">{cu.tier}</span>
                      <b className="text-[13.5px]">{cu.name}</b>
                      <span className={`text-[11px] font-mono ${ui.muted}`}>{cu.phone}</span>
                    </div>
                    <div className={`text-[11px] mt-1 ${ui.muted}`}>{cu.craft} · 방문 {cu.visits}회 · 누적 {Number(cu.totalSpent || 0).toLocaleString()}원</div>
                    {cu.memo && <div className="text-[11px] font-semibold mt-0.5">{cu.memo}</div>}
                  </div>
                  <button type="button" onClick={() => updateStore((p) => ({ ...p, customers: p.customers.filter((x) => x.id !== cu.id) }))} className="p-2 text-rose-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
