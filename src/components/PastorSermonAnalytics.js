// src/components/PastorSermonAnalytics.js
// 목회자 개인 설교 서재 — 설교 심층 분석 대시보드 (100% 로컬 암호화 금고 내부 연산)
import React, { useMemo } from 'react';
import { BarChart3, BookOpen, Clock, Highlighter, Layers, Sparkles, Tag, Target } from 'lucide-react';
import {
  HIGHLIGHT_PALETTE,
  analyzeSermonDraft,
  extractHighlightsFromSermon
} from './PastorSermonPresets';

const OT_BOOKS = new Set([
  '창세기', '출애굽기', '레위기', '민수기', '신명기', '여호수아', '사사기', '룻기',
  '사무엘상', '사무엘하', '열왕기상', '열왕기하', '역대상', '역대하', '에스라', '느헤미야',
  '에스더', '욥기', '시편', '잠언', '전도서', '아가', '이사야', '예레미야', '예레미야애가',
  '에스겔', '다니엘', '호세아', '요엘', '아모스', '오바댜', '요나', '미가', '나훔',
  '하박국', '스바냐', '학개', '스가랴', '말라기'
]);

const CANON_DIVISIONS = [
  { id: 'pentateuch', label: '모세오경', books: ['창세기', '출애굽기', '레위기', '민수기', '신명기'] },
  { id: 'history', label: '역사서', books: ['여호수아', '사사기', '룻기', '사무엘상', '사무엘하', '열왕기상', '열왕기하', '역대상', '역대하', '에스라', '느헤미야', '에스더'] },
  { id: 'wisdom', label: '시가·지혜서', books: ['욥기', '시편', '잠언', '전도서', '아가'] },
  { id: 'prophets', label: '선지서', books: ['이사야', '예레미야', '예레미야애가', '에스겔', '다니엘', '호세아', '요엘', '아모스', '오바댜', '요나', '미가', '나훔', '하박국', '스바냐', '학개', '스가랴', '말라기'] },
  { id: 'gospels', label: '사복음서', books: ['마태복음', '마가복음', '누가복음', '요한복음'] },
  { id: 'acts', label: '사도행전', books: ['사도행전'] },
  { id: 'epistles', label: '서신서', books: ['로마서', '고린도전서', '고린도후서', '갈라디아서', '에베소서', '빌립보서', '골로새서', '데살로니가전서', '데살로니가후서', '디모데전서', '디모데후서', '디도서', '빌레몬서', '히브리서', '야고보서', '베드로전서', '베드로후서', '요한일서', '요한이서', '요한삼서', '유다서'] },
  { id: 'revelation', label: '요한계시록', books: ['요한계시록'] }
];

const SHORT_TO_FULL = {
  창: '창세기', 출: '출애굽기', 레: '레위기', 민: '민수기', 신: '신명기', 수: '여호수아', 삿: '사사기', 룻: '룻기',
  삼상: '사무엘상', 삼하: '사무엘하', 왕상: '열왕기상', 왕하: '열왕기하', 대상: '역대상', 대하: '역대하',
  스: '에스라', 느: '느헤미야', 에: '에스더', 욥: '욥기', 시: '시편', 잠: '잠언', 전: '전도서', 아: '아가',
  사: '이사야', 렘: '예레미야', 애: '예레미야애가', 겔: '에스겔', 단: '다니엘', 호: '호세아', 욜: '요엘',
  암: '아모스', 옵: '오바댜', 욘: '요나', 미: '미가', 나: '나훔', 합: '하박국', 습: '스바냐', 학: '학개',
  슥: '스가랴', 말: '말라기', 마: '마태복음', 막: '마가복음', 눅: '누가복음', 요: '요한복음', 행: '사도행전',
  롬: '로마서', 고전: '고린도전서', 고후: '고린도후서', 갈: '갈라디아서', 엡: '에베소서', 빌: '빌립보서',
  골: '골로새서', 살전: '데살로니가전서', 살후: '데살로니가후서', 딤전: '디모데전서', 딤후: '디모데후서',
  딛: '디도서', 몬: '빌레몬서', 히: '히브리서', 약: '야고보서', 벧전: '베드로전서', 벧후: '베드로후서',
  요일: '요한일서', 요이: '요한이서', 요삼: '요한삼서', 유: '유다서', 계: '요한계시록'
};

function extractBookName(passage) {
  const s = String(passage || '').trim();
  if (!s) return '';
  const m = s.match(/^([가-힣]+)/);
  if (!m) return '';
  const raw = m[1];
  return SHORT_TO_FULL[raw] || raw;
}

export default function PastorSermonAnalytics({ sermons = [], readingCpm = 320, highlightPalette = HIGHLIGHT_PALETTE, isDark = true, ui, onOpenSermon }) {
  const activePalette = Array.isArray(highlightPalette) && highlightPalette.length ? highlightPalette : HIGHLIGHT_PALETTE;
  const stats = useMemo(() => {
    const list = Array.isArray(sermons) ? sermons : [];
    const total = list.length;
    let totalSec = 0;
    let totalScore = 0;
    let sumExegesis = 0;
    let sumStory = 0;
    let sumApply = 0;
    let otCount = 0;
    let ntCount = 0;

    const bookCounts = {};
    const divCounts = {};
    const serviceCounts = {};
    const monthCounts = {};
    const tagCounts = {};
    const statusCounts = {};
    const allHighlights = [];

    list.forEach((s) => {
      const a = analyzeSermonDraft(s, readingCpm);
      totalSec += a.estSeconds;
      totalScore += a.score;
      sumExegesis += a.ratios.exegesis;
      sumStory += a.ratios.story;
      sumApply += a.ratios.apply;

      const bk = extractBookName(s.passage);
      if (bk) {
        bookCounts[bk] = (bookCounts[bk] || 0) + 1;
        if (OT_BOOKS.has(bk)) otCount += 1;
        else ntCount += 1;
        const div = CANON_DIVISIONS.find((d) => d.books.includes(bk));
        if (div) divCounts[div.id] = (divCounts[div.id] || 0) + 1;
      }

      const svc = s.serviceType || '기타 예배';
      serviceCounts[svc] = (serviceCounts[svc] || 0) + 1;

      const st = s.status || 'drafting';
      statusCounts[st] = (statusCounts[st] || 0) + 1;

      const ym = String(s.preachDate || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) {
        monthCounts[ym] = (monthCounts[ym] || 0) + 1;
      }

      (s.tags || []).forEach((tg) => {
        const clean = String(tg || '').trim();
        if (clean) tagCounts[clean] = (tagCounts[clean] || 0) + 1;
      });

      allHighlights.push(...extractHighlightsFromSermon(s));
    });

    const safeN = Math.max(1, total);
    const avgEx = Math.round(sumExegesis / safeN);
    const avgSt = Math.round(sumStory / safeN);
    const avgAp = Math.max(0, 100 - avgEx - avgSt);

    const topBooks = Object.entries(bookCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const topTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 16);
    const serviceEntries = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1]);

    // 최근 6개월 타임라인
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({ ym, label: `${d.getMonth() + 1}월`, count: monthCounts[ym] || 0 });
    }
    const maxMonth = Math.max(1, ...months.map((m) => m.count));

    const otTotal = otCount + ntCount;
    const otPct = otTotal > 0 ? Math.round((otCount / otTotal) * 100) : 50;
    const ntPct = otTotal > 0 ? 100 - otPct : 50;

    return {
      total,
      totalMinutes: Math.round(totalSec / 60),
      avgMinutes: Math.round(totalSec / 60 / safeN),
      avgScore: Math.round(totalScore / safeN),
      ratios: { exegesis: avgEx, story: avgSt, apply: avgAp },
      otCount,
      ntCount,
      otPct,
      ntPct,
      topBooks,
      divCounts,
      serviceEntries,
      months,
      maxMonth,
      topTags,
      statusCounts,
      allHighlights
    };
  }, [sermons, readingCpm]);

  return (
    <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-7">
      <div className="max-w-[1060px] mx-auto space-y-6 pb-20">
        {/* 헤더 */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#D4A853]">
              LOCAL HOMILETIC ANALYTICS
            </span>
            <h2 className="text-[22px] font-black tracking-tight mt-0.5">설교 사역 심층 분석</h2>
          </div>
          <span className={`text-[11px] font-mono ${ui.textMuted}`}>
            전체 설교 {stats.total}편 기준 · 100% 암호화 금고 내부 분석
          </span>
        </div>

        {/* 1. 핵심 KPI 4-Grid */}
        <div className={`grid grid-cols-2 lg:grid-cols-4 rounded-xl border divide-x divide-y lg:divide-y-0 overflow-hidden ${ui.panel} ${ui.border} ${isDark ? 'divide-white/[0.08]' : 'divide-slate-900/[0.08]'}`}>
          <div className="p-4 space-y-1">
            <div className={`text-[10.5px] font-mono uppercase inline-flex items-center gap-1 ${ui.textMuted}`}>
              <Layers className="w-3.5 h-3.5 text-[#D4A853]" /> 총 설교 원고
            </div>
            <div className="text-[26px] font-mono font-black tabular-nums">{stats.total}<span className="text-[13px] font-sans font-bold ml-1">편</span></div>
            <div className={`text-[10.5px] ${ui.textFaint}`}>
              선포완료 {stats.statusCounts.preached || 0} · 강단준비 {stats.statusCounts.ready || 0}
            </div>
          </div>

          <div className="p-4 space-y-1">
            <div className={`text-[10.5px] font-mono uppercase inline-flex items-center gap-1 ${ui.textMuted}`}>
              <Clock className="w-3.5 h-3.5 text-sky-400" /> 누적 강단 시간
            </div>
            <div className="text-[26px] font-mono font-black tabular-nums">{stats.totalMinutes}<span className="text-[13px] font-sans font-bold ml-1">분</span></div>
            <div className={`text-[10.5px] ${ui.textFaint}`}>편당 평균 {stats.avgMinutes}분 분량</div>
          </div>

          <div className="p-4 space-y-1">
            <div className={`text-[10.5px] font-mono uppercase inline-flex items-center gap-1 ${ui.textMuted}`}>
              <Target className="w-3.5 h-3.5 text-emerald-500" /> 설교학 완성도 평균
            </div>
            <div className="text-[26px] font-mono font-black tabular-nums text-emerald-500">{stats.avgScore}<span className="text-[13px] ml-0.5">%</span></div>
            <div className={`text-[10.5px] ${ui.textFaint}`}>Big Idea · 구속사 · 적용 기준</div>
          </div>

          <div className="p-4 space-y-1">
            <div className={`text-[10.5px] font-mono uppercase inline-flex items-center gap-1 ${ui.textMuted}`}>
              <Highlighter className="w-3.5 h-3.5 text-amber-400" /> 형광펜 핵심 요점
            </div>
            <div className="text-[26px] font-mono font-black tabular-nums text-[#D4A853]">{stats.allHighlights.length}<span className="text-[13px] font-sans font-bold ml-1">개</span></div>
            <div className={`text-[10.5px] ${ui.textFaint}`}>하단에서 요점 모아보기</div>
          </div>
        </div>

        {/* 2. 구약 vs 신약 균형 + 설교학 3요소 밸런스 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`p-5 rounded-xl border space-y-4 ${ui.chrome} ${ui.border}`}>
            <div className="flex items-center justify-between">
              <div className="text-[13px] font-black inline-flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#D4A853]" /> 구약 · 신약 및 성경 권별 균형
              </div>
              <span className={`text-[10.5px] font-mono ${ui.textMuted}`}>
                구약 {stats.otCount}편 ({stats.otPct}%) · 신약 {stats.ntCount}편 ({stats.ntPct}%)
              </span>
            </div>

            <div className="h-3 rounded-full overflow-hidden flex bg-current/10">
              <div style={{ width: `${stats.otPct}%` }} className="bg-amber-500 h-full transition-all" />
              <div style={{ width: `${stats.ntPct}%` }} className="bg-sky-500 h-full transition-all" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {CANON_DIVISIONS.map((div) => {
                const cnt = stats.divCounts[div.id] || 0;
                return (
                  <div key={div.id} className={`p-2.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                    <div className={`text-[10px] font-bold ${ui.textMuted}`}>{div.label}</div>
                    <div className={`text-[16px] font-mono font-black mt-0.5 ${cnt > 0 ? 'text-[#D4A853]' : ui.textFaint}`}>
                      {cnt}
                    </div>
                  </div>
                );
              })}
            </div>

            {stats.topBooks.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-current/[0.08]">
                <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>다빈도 강해 성경</span>
                <div className="flex flex-wrap gap-1.5">
                  {stats.topBooks.map(([bk, cnt]) => (
                    <span key={bk} className={`px-2.5 py-1 rounded-md border text-[11px] font-bold ${ui.panel} ${ui.border}`}>
                      {bk} <span className="font-mono text-[#D4A853] ml-1">{cnt}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 설교학 구성 밸런스 + 최근 6개월 추이 */}
          <div className={`p-5 rounded-xl border space-y-5 ${ui.chrome} ${ui.border}`}>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-[13px] font-black inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-sky-400" /> 설교 구성 균형 (평균 비율)
                </div>
                <span className={`text-[10px] font-mono ${ui.textMuted}`}>권장: 주해 55 · 예화 20 · 적용 25</span>
              </div>
              <div className="h-3 rounded-full overflow-hidden flex bg-current/10">
                <div style={{ width: `${stats.ratios.exegesis}%` }} className="bg-sky-500 h-full" />
                <div style={{ width: `${stats.ratios.story}%` }} className="bg-violet-500 h-full" />
                <div style={{ width: `${stats.ratios.apply}%` }} className="bg-emerald-500 h-full" />
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
                <div className={`p-2 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <span className="text-sky-400 block text-[10px]">본문·주해·선포</span>
                  <span className="text-[16px] font-black">{stats.ratios.exegesis}%</span>
                </div>
                <div className={`p-2 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <span className="text-violet-400 block text-[10px]">예화·인용</span>
                  <span className="text-[16px] font-black">{stats.ratios.story}%</span>
                </div>
                <div className={`p-2 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <span className="text-emerald-500 block text-[10px]">적용·기도</span>
                  <span className="text-[16px] font-black">{stats.ratios.apply}%</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-current/[0.08]">
              <div className="text-[12px] font-bold inline-flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-[#D4A853]" /> 최근 6개월 설교 집필·선포 추이
              </div>
              <div className="grid grid-cols-6 gap-2 items-end h-24 pt-2">
                {stats.months.map((m) => (
                  <div key={m.ym} className="flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[10px] font-mono font-bold text-[#D4A853]">{m.count || ''}</span>
                    <div className="w-full max-w-[34px] rounded-t-md bg-current/10 flex items-end overflow-hidden h-14">
                      <div
                        style={{ height: `${Math.max(m.count > 0 ? 18 : 4, Math.round((m.count / stats.maxMonth) * 100))}%` }}
                        className={`w-full rounded-t-md ${m.count > 0 ? 'bg-[#D4A853]' : 'bg-current/15'}`}
                      />
                    </div>
                    <span className={`text-[10px] font-mono ${ui.textMuted}`}>{m.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3. 예배 유형 & 주제 태그 클라우드 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`p-5 rounded-xl border space-y-3 ${ui.chrome} ${ui.border}`}>
            <div className="text-[13px] font-black">예배 유형별 분포</div>
            <div className="space-y-2">
              {stats.serviceEntries.map(([svc, cnt]) => {
                const pct = Math.round((cnt / Math.max(1, stats.total)) * 100);
                return (
                  <div key={svc} className="space-y-1">
                    <div className="flex justify-between text-[11.5px]">
                      <span className="font-bold">{svc}</span>
                      <span className={`font-mono ${ui.textMuted}`}>{cnt}편 ({pct}%)</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-current/10 overflow-hidden">
                      <div style={{ width: `${pct}%` }} className="h-full bg-[#D4A853] rounded-full" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`p-5 rounded-xl border space-y-3 ${ui.chrome} ${ui.border}`}>
            <div className="text-[13px] font-black inline-flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-[#D4A853]" /> 주요 선포 주제 태그
            </div>
            {stats.topTags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {stats.topTags.map(([tg, cnt]) => (
                  <span key={tg} className={`px-2.5 py-1 rounded-lg border text-[11.5px] font-bold ${ui.panel} ${ui.border}`}>
                    #{tg} <span className="font-mono text-[#D4A853] ml-1">{cnt}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className={`text-[12px] ${ui.textMuted}`}>설교 상단에서 주제 태그(#은혜, #위로 등)를 추가하면 사역 주제가 자동 집계됩니다.</p>
            )}
          </div>
        </div>

        {/* 4. 전체 설교 형광펜 핵심 요점 아카이브 */}
        <div className={`p-5 rounded-xl border space-y-3 ${ui.chrome} ${ui.border}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="text-[13px] font-black inline-flex items-center gap-1.5">
              <Highlighter className="w-4 h-4 text-[#D4A853]" /> 형광펜으로 강조한 핵심 요점 모아보기 ({stats.allHighlights.length})
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[10px]">
              {activePalette.map((hp) => (
                <span key={hp.id} className="inline-flex items-center gap-1">
                  <span style={{ backgroundColor: hp.dot }} className="w-2.5 h-2.5 rounded-full inline-block" />
                  <span className={ui.textMuted}>{hp.label}</span>
                </span>
              ))}
            </div>
          </div>

          {stats.allHighlights.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {stats.allHighlights.map((hl, idx) => {
                const pal = activePalette.find((p) => p.id === hl.color) || activePalette[0];
                return (
                  <button
                    key={`${hl.blockId}_${idx}`}
                    type="button"
                    onClick={() => onOpenSermon?.(hl.sermonId)}
                    className={`p-3 rounded-xl border text-left space-y-1.5 cursor-pointer transition-colors ${ui.panel} ${ui.border} ${ui.rowHover}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <span style={{ backgroundColor: pal.dot }} className="w-2 h-2 rounded-full" />
                        <span>{pal.label}</span>
                      </span>
                      <span className={`truncate ${ui.textMuted}`}>{hl.sermonTitle}</span>
                    </div>
                    <p className="text-[12.5px] font-semibold leading-relaxed break-keep">
                      “{hl.text}”
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className={`text-[12px] ${ui.textMuted}`}>
              원고 집필 시 핵심 문장을 드래그해 형광펜으로 하이라이트하면 이곳에 사역 핵심 어록이 자동으로 모입니다.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
