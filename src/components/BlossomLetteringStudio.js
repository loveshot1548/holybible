// src/components/BlossomLetteringStudio.js
// 블라썸토퍼 글자도안 & 그래픽 이펙트 스튜디오 (46종 폰트 · 3단 토퍼 오프셋 · 금박/로즈골드/3D/네온 · 아치 곡선 · SVG/PNG 즉시 추출)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  Sparkles,
  Search,
  Check,
  Globe,
  RotateCcw,
  Type
} from 'lucide-react';
import {
  BLOSSOM_FONT_CATALOG,
  BLOSSOM_FONT_CATEGORIES,
  ensureBlossomFontsLoaded,
} from '../utils/BlossomFontRegistry';

const GRAPHIC_EFFECTS = [
  { id: 'topper_3layer', label: '3단 페이퍼 토퍼', desc: '본체 + 1차 흰색 오프셋 + 2차 포인트 배경 (실루엣 컷팅용)' },
  { id: 'gold_foil', label: '골드 포일 메탈릭', desc: '샴페인 골드 그라데이션 + 딥 그림자' },
  { id: 'rosegold_foil', label: '로즈골드 쉬머', desc: '여성 취향 로즈골드 메탈릭' },
  { id: 'extrude_3d', label: '3D 입체 압출', desc: '겹겹이 쌓인 레트로 팝 3D 입체 글자' },
  { id: 'double_outline', label: '더블 아웃라인', desc: '이중 스트로크 그래픽 스티커 스타일' },
  { id: 'neon_glow', label: '네온 글로우', desc: '은은하게 발광하는 네온 사인 효과' },
  { id: 'pastel_sticker', label: '파스텔 스티커', desc: '두꺼운 화이트 칼선 + 소프트 쉐도우' },
  { id: 'clean_cut', label: '순수 컷팅 원본', desc: '이펙트 없는 1단 단색 벡터 (커팅·각인용)' }
];

const QUICK_PHRASES = [
  '생일 축하해',
  'Happy Birthday',
  '사랑하는 엄마\n건강하세요',
  '우리 아기 백일',
  '블라썸토퍼',
  '꽃길만 걸어요',
  'Thank You',
  '환갑 축하드려요'
];

export default function BlossomLetteringStudio({ onInsertSvgToCanvas, isDark = false }) {
  useEffect(() => { ensureBlossomFontsLoaded(); }, []);

  const [text, setText] = useState('생일 축하해\nHappy Birthday');
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedFont, setSelectedFont] = useState('East Sea Dokdo');
  const [effectId, setEffectId] = useState('topper_3layer');
  const [fontSize, setFontSize] = useState(86);
  const [letterSpacing, setLetterSpacing] = useState(2);
  const [lineHeight, setLineHeight] = useState(1.18);
  const [offsetWidth, setOffsetWidth] = useState(14);
  const [archBend, setArchBend] = useState(0); // -40..40
  const [primaryColor, setPrimaryColor] = useState('#1C1917');
  const [accentColor, setAccentColor] = useState('#D66886');
  const [toast, setToast] = useState('');

  const svgRef = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const filteredFonts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BLOSSOM_FONT_CATALOG.filter((f) => {
      if (catFilter !== 'all' && f.cat !== catFilter) return false;
      if (!q) return true;
      return f.family.toLowerCase().includes(q) || f.ko.toLowerCase().includes(q);
    });
  }, [catFilter, search]);

  const lines = useMemo(() => {
    const arr = String(text || '').split('\n');
    return arr.length ? arr : ['블라썸토퍼'];
  }, [text]);

  const W = 960;
  const H = 520;
  const startY = H / 2 - ((lines.length - 1) * fontSize * lineHeight) / 2 + fontSize * 0.32;

  const getFillAttr = () => {
    if (effectId === 'gold_foil') return 'url(#blossomGoldGrad)';
    if (effectId === 'rosegold_foil') return 'url(#blossomRoseGoldGrad)';
    if (effectId === 'neon_glow') return '#FFFFFF';
    return primaryColor;
  };

  // 아치형 곡선 경로 생성
  const buildArcPathD = (yCenter, bend) => {
    const ctrlY = yCenter - bend * 3.8;
    return `M 70 ${yCenter} Q ${W / 2} ${ctrlY} ${W - 70} ${yCenter}`;
  };

  const renderStyledTextLayer = (keyPrefix, props = {}) =>
    lines.map((line, idx) => {
      const y = startY + idx * fontSize * lineHeight;
      if (Math.abs(archBend) >= 3) {
        return (
          <text
            key={`${keyPrefix}_${idx}`}
            fontFamily={`'${selectedFont}', sans-serif`}
            style={{ fontFamily: `'${selectedFont}', sans-serif` }}
            fontSize={fontSize}
            letterSpacing={letterSpacing}
            textAnchor="middle"
            {...props}
          >
            <textPath href={`#blossomArc_${idx}`} startOffset="50%">
              {line}
            </textPath>
          </text>
        );
      }
      return (
        <text
          key={`${keyPrefix}_${idx}`}
          x={W / 2}
          y={y}
          fontFamily={`'${selectedFont}', sans-serif`}
            style={{ fontFamily: `'${selectedFont}', sans-serif` }}
          fontSize={fontSize}
          letterSpacing={letterSpacing}
          textAnchor="middle"
          {...props}
        >
          {line}
        </text>
      );
    });

  // 1) SVG 파일 즉시 다운로드 (실루엣 스튜디오 / 일러스트레이터 바로 열기)
  const handleDownloadSvg = () => {
    const el = svgRef.current;
    if (!el) return;
    const raw = new XMLSerializer().serializeToString(el);
    const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${raw}`], { type: 'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `blossom_lettering_${selectedFont.replace(/\s+/g, '_')}.svg`;
    a.click();
    notify('SVG 벡터 글자도안이 저장되었습니다!');
  };

  // 2) 고해상도 투명 PNG (2400px) 즉시 다운로드
  const handleDownloadPng = () => {
    const el = svgRef.current;
    if (!el) return;
    const raw = new XMLSerializer().serializeToString(el);
    const svgBlob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = W * 2.5;
      canvas.height = H * 2.5;
      const ctx = canvas.getContext('2d');
      ctx.scale(2.5, 2.5);
      ctx.drawImage(img, 0, 0, W, H);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `blossom_lettering_${selectedFont.replace(/\s+/g, '_')}.png`;
      a.click();
      notify('고해상도 투명 PNG(2400px)가 저장되었습니다!');
    };
    img.src = url;
  };

  const panelCls = isDark
    ? 'bg-[#14171F] border-white/10 text-slate-100'
    : 'bg-white/85 border-stone-200 text-stone-900';
  const subCls = isDark ? 'bg-white/[0.05] border-white/10' : 'bg-stone-50 border-stone-200';

  return (
    <div className="w-full h-full flex flex-col gap-3 p-3 sm:p-4 overflow-y-auto select-none">
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-stone-900 text-white text-[12px] font-bold shadow-xl flex items-center gap-1.5">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}

      {/* 상단 헤더 */}
      <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-2.5 ${panelCls}`}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-stone-900 text-white flex items-center justify-center">
            <Type className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold tracking-tight">블라썸 글자도안 · 46종 폰트 이펙트 스튜디오</h2>
            <p className="text-[11px] opacity-65">상업용 무료 한글/영문 캘리 · 3단 토퍼 오프셋 · 금박/3D/네온 · SVG/PNG 추출</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">

          <button
            type="button"
            onClick={handleDownloadSvg}
            className="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" /> SVG 컷팅저장
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="h-8 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> 투명 PNG
          </button>
        </div>
      </div>

      {/* 메인 2단 작업 영역 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* 좌측 7칸: 실시간 글자도안 SVG 캔버스 + 이펙트/슬라이더 */}
        <div className={`xl:col-span-7 rounded-2xl border p-4 flex flex-col gap-3 ${panelCls}`}>
          {/* 문구 입력 & 빠른 프리셋 */}
          <div className="space-y-2">
            <textarea
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="토퍼/글자도안 문구를 입력하세요 (줄바꿈 가능)"
              className={`w-full p-2.5 rounded-xl border text-[13.5px] font-bold outline-none resize-none ${subCls}`}
            />
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {QUICK_PHRASES.map((ph) => (
                <button
                  key={ph}
                  type="button"
                  onClick={() => setText(ph)}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap cursor-pointer ${subCls}`}
                >
                  {ph.replace('\n', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* 투명 체커보드 실시간 SVG 글자도안 프리뷰 */}
          <div
            className="w-full aspect-[16/9] rounded-2xl border border-stone-300/60 overflow-hidden flex items-center justify-center relative"
            style={{
              backgroundColor: effectId === 'neon_glow' ? '#0D1017' : '#F6F4F0',
              backgroundImage:
                effectId === 'neon_glow'
                  ? 'radial-gradient(circle at center, #1B1628 0%, #090A0F 100%)'
                  : 'linear-gradient(45deg, rgba(0,0,0,0.035) 25%, transparent 25%, transparent 75%, rgba(0,0,0,0.035) 75%), linear-gradient(45deg, rgba(0,0,0,0.035) 25%, transparent 25%, transparent 75%, rgba(0,0,0,0.035) 75%)',
              backgroundSize: '24px 24px',
              backgroundPosition: '0 0, 12px 12px'
            }}
          >
            <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full h-full">
              <defs>
                <linearGradient id="blossomGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFF3C4" />
                  <stop offset="35%" stopColor="#E6B95C" />
                  <stop offset="68%" stopColor="#A87420" />
                  <stop offset="100%" stopColor="#F4D37C" />
                </linearGradient>
                <linearGradient id="blossomRoseGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FCE7F3" />
                  <stop offset="38%" stopColor="#E6A4B4" />
                  <stop offset="72%" stopColor="#B06B7D" />
                  <stop offset="100%" stopColor="#F5C6D4" />
                </linearGradient>
                <filter id="blossomNeonBlur" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="8" result="blur1" />
                  <feGaussianBlur stdDeviation="18" result="blur2" />
                  <feMerge>
                    <feMergeNode in="blur2" />
                    <feMergeNode in="blur1" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="blossomSoftShadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="rgba(0,0,0,0.22)" />
                </filter>
                {lines.map((_, idx) => (
                  <path key={idx} id={`blossomArc_${idx}`} d={buildArcPathD(startY + idx * fontSize * lineHeight, archBend)} />
                ))}
              </defs>

              {/* 레이어 1: 3단 토퍼 최하단 포인트 배경 오프셋 */}
              {effectId === 'topper_3layer' &&
                renderStyledTextLayer('l_outer', {
                  fill: accentColor,
                  stroke: accentColor,
                  strokeWidth: offsetWidth * 2.1,
                  strokeLinejoin: 'round',
                  strokeLinecap: 'round',
                  filter: 'url(#blossomSoftShadow)'
                })}

              {/* 레이어 2: 3단 토퍼 / 파스텔 스티커 중간 화이트 칼선 */}
              {(effectId === 'topper_3layer' || effectId === 'pastel_sticker') &&
                renderStyledTextLayer('l_mid', {
                  fill: '#FFFFFF',
                  stroke: '#FFFFFF',
                  strokeWidth: offsetWidth * 1.1,
                  strokeLinejoin: 'round',
                  strokeLinecap: 'round',
                  filter: effectId === 'pastel_sticker' ? 'url(#blossomSoftShadow)' : undefined
                })}

              {/* 레이어 2-B: 3D 입체 압출 스택 */}
              {effectId === 'extrude_3d' &&
                [8, 6, 4, 2].map((d) => (
                  <g key={d} transform={`translate(${d}, ${d})`}>
                    {renderStyledTextLayer(`l_3d_${d}`, {
                      fill: accentColor,
                      stroke: accentColor,
                      strokeWidth: 4,
                      strokeLinejoin: 'round'
                    })}
                  </g>
                ))}

              {/* 레이어 2-C: 더블 아웃라인 */}
              {effectId === 'double_outline' && (
                <>
                  {renderStyledTextLayer('l_dbl1', {
                    fill: 'none',
                    stroke: accentColor,
                    strokeWidth: offsetWidth * 1.4,
                    strokeLinejoin: 'round'
                  })}
                  {renderStyledTextLayer('l_dbl2', {
                    fill: 'none',
                    stroke: '#FFFFFF',
                    strokeWidth: offsetWidth * 0.65,
                    strokeLinejoin: 'round'
                  })}
                </>
              )}

              {/* 레이어 2-D: 네온 글로우 */}
              {effectId === 'neon_glow' &&
                renderStyledTextLayer('l_neon', {
                  fill: accentColor,
                  stroke: accentColor,
                  strokeWidth: 8,
                  strokeLinejoin: 'round',
                  filter: 'url(#blossomNeonBlur)'
                })}

              {/* 최상단 메인 본체 레이어 */}
              {renderStyledTextLayer('l_main', {
                fill: getFillAttr(),
                filter: effectId === 'gold_foil' || effectId === 'rosegold_foil' ? 'url(#blossomSoftShadow)' : undefined
              })}
            </svg>
          </div>

          {/* 8종 그래픽 이펙트 선택 칩 */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold opacity-70 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> 그래픽 이펙트 프리셋</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {GRAPHIC_EFFECTS.map((ef) => (
                <button
                  key={ef.id}
                  type="button"
                  onClick={() => setEffectId(ef.id)}
                  className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold truncate cursor-pointer transition-all ${
                    effectId === ef.id ? 'bg-stone-900 text-white border-stone-900' : subCls
                  }`}
                >
                  {ef.label}
                </button>
              ))}
            </div>
          </div>

          {/* 정밀 슬라이더 (크기 · 자간 · 오프셋 두께 · 아치 곡선 · 컬러) */}
          <div className={`p-3 rounded-xl border grid grid-cols-2 sm:grid-cols-3 gap-3 text-[11px] ${subCls}`}>
            <label className="space-y-1">
              <div className="flex justify-between font-semibold"><span>글자 크기</span><span className="font-mono">{fontSize}px</span></div>
              <input type="range" min={36} max={150} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-stone-900" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between font-semibold"><span>자간</span><span className="font-mono">{letterSpacing}px</span></div>
              <input type="range" min={-6} max={24} value={letterSpacing} onChange={(e) => setLetterSpacing(Number(e.target.value))} className="w-full accent-stone-900" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between font-semibold"><span>오프셋 두께</span><span className="font-mono">{offsetWidth}px</span></div>
              <input type="range" min={4} max={28} value={offsetWidth} onChange={(e) => setOffsetWidth(Number(e.target.value))} className="w-full accent-stone-900" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between font-semibold"><span>아치 곡선</span><span className="font-mono">{archBend}</span></div>
              <input type="range" min={-35} max={35} value={archBend} onChange={(e) => setArchBend(Number(e.target.value))} className="w-full accent-stone-900" />
            </label>
            <label className="flex items-center justify-between gap-2 font-semibold">
              <span>본체 색</span>
              <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-9 h-6 rounded cursor-pointer" />
            </label>
            <label className="flex items-center justify-between gap-2 font-semibold">
              <span>배경/포인트 색</span>
              <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-9 h-6 rounded cursor-pointer" />
            </label>
          </div>

          {typeof onInsertSvgToCanvas === 'function' && (
            <button
              type="button"
              onClick={() => {
                if (!svgRef.current) return;
                onInsertSvgToCanvas(new XMLSerializer().serializeToString(svgRef.current));
                notify('현재 캔버스에 글자도안이 삽입되었습니다!');
              }}
              className="w-full h-10 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-[12.5px] font-bold cursor-pointer"
            >
              현재 도안 캔버스에 바로 삽입하기 →
            </button>
          )}
        </div>

        {/* 우측 5칸: 46종 한글·영문 캘리/볼드/그래픽 폰트 피커 */}
        <div className={`xl:col-span-5 rounded-2xl border p-3.5 flex flex-col gap-2.5 min-h-[420px] ${panelCls}`}>
          <div className="flex items-center gap-2">
            <div className={`flex-1 h-9 px-2.5 rounded-xl border flex items-center gap-2 ${subCls}`}>
              <Search className="w-3.5 h-3.5 opacity-55" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="폰트 검색 (예: 캘리, 볼드, 3D, Great...)"
                className="flex-1 bg-transparent text-[12px] outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 shrink-0">
            {BLOSSOM_FONT_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                  catFilter === c.id ? 'bg-stone-900 text-white' : `${subCls} border`
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 max-h-[540px]">
            {filteredFonts.map((f) => {
              const isAct = selectedFont === f.family;
              return (
                <button
                  key={f.family}
                  type="button"
                  onClick={() => setSelectedFont(f.family)}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isAct ? 'border-stone-900 bg-stone-900/5 ring-1 ring-stone-900/30 dark:border-white dark:bg-white/10' : `${subCls} hover:border-stone-400`
                  }`}
                >
                  <div className="flex items-center justify-between text-[10.5px] opacity-70 mb-1">
                    <span className="font-bold">{f.ko}</span>
                    <span className="font-mono">컷팅적합 {'★'.repeat(f.topper)}</span>
                  </div>
                  <div
                    style={{ fontFamily: `'${f.family}', sans-serif` }}
                    className="text-[24px] leading-snug truncate"
                  >
                    {f.sample}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
