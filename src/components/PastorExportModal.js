// src/components/PastorExportModal.js
// 목회자 개인 설교 서재 v4.5 — A4 PDF 인쇄(강단전문/대지아웃라인/목장나눔지) · Word(.doc) · Markdown · 방송실 일괄 연동
import React, { useState } from 'react';
import {
  Copy,
  Download,
  FileText,
  Monitor,
  Printer,
  Send,
  X
} from 'lucide-react';
import {
  HIGHLIGHT_PALETTE,
  sermonToMarkdown,
  sermonToSmallGroupSheet,
  stripHighlightMarkup,
  parseHighlightSegments
} from './PastorSermonPresets';

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHighlightedHtml(text, palette = HIGHLIGHT_PALETTE) {
  const segs = parseHighlightSegments(text);
  const list = Array.isArray(palette) && palette.length ? palette : HIGHLIGHT_PALETTE;
  return segs
    .map((seg) => {
      const safe = escapeHtml(seg.text).replace(/\n/g, '<br/>');
      if (!seg.color) return safe;
      const found = list.find((p) => p.id === seg.color);
      const bg = found?.printBg || '#FEF08A';
      return `<mark style="background:${bg};padding:1px 3px;border-radius:3px;font-weight:700;">${safe}</mark>`;
    })
    .join('');
}

function buildPrintableHtml(sermon, ownerName, layoutMode = 'full', fontSizePt = 13, highlightPalette = HIGHLIGHT_PALETTE) {
  const blocks = Array.isArray(sermon?.blocks) ? sermon.blocks : [];
  const filtered =
    layoutMode === 'outline'
      ? blocks.filter((b) => ['point', 'scripture', 'proclamation', 'application', 'prayer', 'broadcast'].includes(b.type))
      : blocks;

  const qs = (sermon?.ministry?.smallGroupQuestions || []).filter((q) => String(q || '').trim());

  let bodyHtml = '';
  if (layoutMode === 'smallgroup') {
    const scriptures = blocks.filter((b) => b.type === 'scripture');
    const points = blocks.filter((b) => b.type === 'point');
    const apps = blocks.filter((b) => b.type === 'application');
    bodyHtml = `
      ${scriptures.map((b) => `<div class="box sky"><div class="lbl">${escapeHtml(b.title || '성경 본문')}</div><div>${renderHighlightedHtml(b.content, highlightPalette)}</div></div>`).join('')}
      ${points.length ? `<h2 class="sec">핵심 말씀 요약</h2><ol class="list">${points.map((p) => `<li><strong>${escapeHtml(p.title || '')}</strong> — ${escapeHtml(stripHighlightMarkup(p.content || ''))}</li>`).join('')}</ol>` : ''}
      ${apps.length ? `<h2 class="sec">적용질문</h2>${apps.map((a) => `<div class="box em">${renderHighlightedHtml(a.content, highlightPalette)}</div>`).join('')}` : ''}
      <h2 class="sec">목장 · 소그룹 나눔 질문</h2>
      <ol class="qlist">${(qs.length ? qs : ['오늘 말씀을 통해 가장 마음에 와닿은 구절은 무엇입니까?', '이번 주 삶에서 순종하고 싶은 한 가지는 무엇입니까?']).map((q) => `<li>${escapeHtml(q)}<div class="memo-line"></div><div class="memo-line"></div></li>`).join('')}</ol>
    `;
  } else {
    bodyHtml = filtered
      .map((b) => {
        if (b.type === 'cue') {
          return `<div class="cue">${escapeHtml(stripHighlightMarkup(b.content || ''))}</div>`;
        }
        if (b.type === 'point') {
          return `<div class="point"><div class="lbl gold">${escapeHtml(b.title || '대지')}</div><div class="pt-txt">${renderHighlightedHtml(b.content, highlightPalette)}</div></div>`;
        }
        if (b.type === 'scripture') {
          return `<div class="box sky"><div class="lbl">${escapeHtml(b.title || '성경 본문')}</div><div>${renderHighlightedHtml(b.content, highlightPalette)}</div></div>`;
        }
        if (b.type === 'broadcast') {
          return `<div class="box amber"><div class="lbl">[예배 자막 송출 전용] ${escapeHtml(b.title || '')}</div><div>${renderHighlightedHtml(b.content, highlightPalette)}</div></div>`;
        }
        if (b.type === 'proclamation') {
          return `<div class="box indigo"><div class="lbl">${escapeHtml(b.title || '선포 말씀')}</div><div style="font-weight:700;">${renderHighlightedHtml(b.content, highlightPalette)}</div></div>`;
        }
        return `<div class="blk">${b.title ? `<div class="lbl">${escapeHtml(b.title)}</div>` : ''}<div>${renderHighlightedHtml(b.content, highlightPalette)}</div></div>`;
      })
      .join('');
  }

  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${escapeHtml(sermon?.title || '설교 원고')}</title>
<style>
  @page { size: A4; margin: 18mm 18mm 20mm 18mm; }
  body { font-family: 'Malgun Gothic', 'Pretendard', sans-serif; color: #111827; font-size: ${fontSizePt}pt; line-height: 1.75; margin: 0; }
  .head { border-bottom: 2px solid #111827; padding-bottom: 12px; margin-bottom: 18px; }
  .meta { font-size: 9.5pt; color: #4B5563; margin-bottom: 6px; }
  h1 { font-size: 20pt; margin: 0 0 6px 0; line-height: 1.3; }
  .passage { font-size: 12pt; font-weight: 700; color: #9A6B1E; margin-bottom: 8px; }
  .bigidea { border-left: 4px solid #9A6B1E; padding: 6px 12px; background: #FAF7F0; font-weight: 700; margin-top: 8px; }
  .blk { margin-bottom: 14px; page-break-inside: avoid; }
  .point { margin: 20px 0 12px 0; page-break-inside: avoid; }
  .pt-txt { font-size: ${fontSizePt + 3}pt; font-weight: 800; line-height: 1.4; }
  .lbl { font-size: 9pt; font-weight: 700; color: #6B7280; text-transform: uppercase; margin-bottom: 3px; }
  .lbl.gold { color: #9A6B1E; }
  .box { padding: 10px 14px; border-radius: 6px; margin-bottom: 14px; page-break-inside: avoid; }
  .box.sky { border-left: 4px solid #0284C7; background: #F0F9FF; }
  .box.amber { border-left: 4px solid #D97706; background: #FFFBEB; }
  .box.indigo { border-left: 4px solid #4F46E5; background: #EEF2FF; }
  .box.em { border-left: 4px solid #059669; background: #ECFDF5; }
  .cue { font-size: 10pt; font-weight: 700; color: #BE123C; margin: 10px 0; }
  h2.sec { font-size: 13pt; margin: 18px 0 8px 0; border-bottom: 1px solid #D1D5DB; padding-bottom: 4px; }
  ol.qlist li { margin-bottom: 16px; font-weight: 600; }
  .memo-line { border-bottom: 1px dotted #9CA3AF; height: 22px; margin-top: 4px; }
</style></head><body>
  <div class="head">
    <div class="meta">${escapeHtml([sermon?.serviceType, sermon?.preachDate, sermon?.series, ownerName ? `${ownerName} 목사` : ''].filter(Boolean).join('  ·  '))}</div>
    <h1>${escapeHtml(sermon?.title || '제목 없는 설교')}</h1>
    ${sermon?.passage ? `<div class="passage">본문: ${escapeHtml(sermon.passage)}</div>` : ''}
    ${sermon?.bigIdea ? `<div class="bigidea">핵심 말씀: ${escapeHtml(sermon.bigIdea)}</div>` : ''}
  </div>
  ${bodyHtml}
</body></html>`;
}

export default function PastorExportModal({
  sermon,
  ownerName = '',
  highlightPalette = HIGHLIGHT_PALETTE,
  ui,
  onClose,
  onSyncBroadcastDeck,
  notify
}) {
  const [printMode, setPrintMode] = useState('full'); // 'full' | 'outline' | 'smallgroup'
  const [printFontPt, setPrintFontPt] = useState(13);

  if (!sermon) return null;

  const handlePrintA4 = () => {
    const html = buildPrintableHtml(sermon, ownerName, printMode, printFontPt, highlightPalette);
    const w = window.open('', '_blank', 'width=900,height=1080');
    if (!w) return notify?.('팝업 차단을 해제해 주세요.');
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(() => {
      try { w.focus(); w.print(); } catch (_) {}
    }, 300);
    notify?.('A4 인쇄 / PDF 저장 창을 열었습니다.');
  };

  const handleDownloadWord = () => {
    const html = buildPrintableHtml(sermon, ownerName, printMode, printFontPt, highlightPalette);
    const blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const suffix = printMode === 'outline' ? '_대지아웃라인' : printMode === 'smallgroup' ? '_목장나눔지' : '_강단원고';
    a.download = `${(sermon.title || '설교원고').replace(/[^\w가-힣\s-]/g, '')}${suffix}.doc`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    notify?.('MS Word (.doc) 파일 저장 완료');
  };

  const handleDownloadMarkdown = () => {
    const md = sermonToMarkdown(sermon);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(sermon.title || '설교원고').replace(/[^\w가-힣\s-]/g, '')}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    notify?.('Markdown (.md) 파일 저장 완료');
  };

  const handleCopySmallGroup = async () => {
    try {
      await navigator.clipboard.writeText(sermonToSmallGroupSheet(sermon));
      notify?.('목장 · 소그룹 나눔 질문지를 클립보드에 복사했습니다.');
    } catch (_) {
      notify?.('클립보드 복사에 실패했습니다.');
    }
  };

  const broadcastOnCount = (sermon.blocks || []).filter((b) => {
    const defOn = ['broadcast', 'scripture', 'point', 'proclamation', 'application', 'prayer'].includes(b.type);
    return typeof b.broadcastEnabled === 'boolean' ? b.broadcastEnabled : defOn;
  }).length;

  return (
    <div onClick={onClose} className="fixed inset-0 z-[970] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[540px] rounded-2xl border shadow-2xl overflow-hidden ${ui.chrome} ${ui.borderStrong}`}>
        <div className={`px-4 py-3 border-b flex items-center justify-between ${ui.panel} ${ui.border}`}>
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-[#D4A853]" />
            <span className="text-[13px] font-black">설교 원고 출력 · 문서 저장 · 방송실 전송</span>
          </div>
          <button type="button" onClick={onClose} className={`w-7 h-7 rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-[12px]">
          {/* 출력 서식 선택 */}
          <div className="space-y-2">
            <span className={`text-[10.5px] font-mono font-bold uppercase block ${ui.textMuted}`}>PRINT / DOCUMENT FORMAT</span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'full', label: '강단 전문 원고', desc: '전체 본문·형광펜' },
                { id: 'outline', label: '핵심 대지 요약', desc: '대지·본문·적용만' },
                { id: 'smallgroup', label: '목장 · 소그룹 나눔지', desc: '질문·메모줄 포함' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPrintMode(opt.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${printMode === opt.id ? ui.accentBtn : ui.btn}`}
                >
                  <div className="text-[11.5px] font-black">{opt.label}</div>
                  <div className="text-[10px] opacity-80 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
            <label className="flex items-center justify-between gap-2 pt-1">
              <span className={`text-[11px] font-bold ${ui.textMuted}`}>강단 인쇄 글자 크기</span>
              <div className="flex items-center gap-2">
                {[11, 13, 15, 17].map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setPrintFontPt(pt)}
                    className={`h-7 px-2.5 rounded-md border font-mono text-[11px] font-bold cursor-pointer ${printFontPt === pt ? ui.btnActive : ui.btn}`}
                  >
                    {pt}pt
                  </button>
                ))}
              </div>
            </label>
          </div>

          {/* 출력 · 파일 저장 버튼 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button type="button" onClick={handlePrintA4} className={`h-11 px-3 rounded-xl border font-black inline-flex items-center justify-center gap-2 cursor-pointer ${ui.accentBtn}`}>
              <Printer className="w-4 h-4" /> A4 인쇄 / PDF 저장
            </button>
            <button type="button" onClick={handleDownloadWord} className={`h-11 px-3 rounded-xl border font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${ui.btn}`}>
              <Download className="w-4 h-4 text-sky-400" /> Word (.doc) 저장
            </button>
            <button type="button" onClick={handleDownloadMarkdown} className={`h-10 px-3 rounded-xl border font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${ui.btn}`}>
              <FileText className="w-4 h-4" /> Markdown (.md) 저장
            </button>
            <button type="button" onClick={handleCopySmallGroup} className={`h-10 px-3 rounded-xl border font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${ui.btn}`}>
              <Copy className="w-4 h-4" /> 목장 나눔지 복사
            </button>
          </div>

          {/* 예배 자막 방송실 전송 */}
          <div className={`pt-3 border-t space-y-2 ${ui.border}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold inline-flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-[#D4A853]" /> 예배 자막 방송실 (HaesungWorshipLive) 연동
              </span>
              <span className={`font-mono ${ui.textMuted}`}>송출 ON 블록 {broadcastOnCount}개</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onSyncBroadcastDeck?.();
                onClose();
              }}
              className={`w-full h-10 rounded-xl border font-black inline-flex items-center justify-center gap-2 cursor-pointer ${ui.btnActive}`}
            >
              <Send className="w-4 h-4" /> 송출 ON 블록만 예배 자막 순서표로 전송
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
