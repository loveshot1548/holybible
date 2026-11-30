// src/components/SermonProTools.js
// 고도화 OCR 전처리(Otsu 이진화) · 획 벡터 한글 필기 변환 · 상용 SaaS급 360도 설교 마인드맵
import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import {
  PenTool,
  Eraser,
  ScanText,
  Trash2,
  Plus,
  Sparkles,
  Undo2,
  Redo2,
  Wand2,
  ZoomIn,
  ZoomOut,
  Copy,
  Edit3,
  Check,
  LayoutGrid,
  Compass,
  RotateCcw,
  Unlink,
  BookOpen,
  ArrowRight,
  Spline,
  Minus
} from 'lucide-react';
import { BIBLE_66_CANON, extractBibleRefInfo } from '../pages/BibleKnowledgeGalaxy';
import {
  ensureKrv4TxtLoaded,
  getKrv4ChapterVerses,
  splitPericopeAndVerse
} from '../pages/Bible';
import bibleData from '../ko_ko.json';

// =====================================================================
// 0. 마인드맵 내장 성경 장·절 자동 호출 엔진 (개역개정 4판)
// =====================================================================
const MM_BIBLE_ABBR = {
  창: '창세기', 출: '출애굽기', 레: '레위기', 민: '민수기', 신: '신명기',
  수: '여호수아', 삿: '사사기', 룻: '룻기', 삼상: '사무엘상', 삼하: '사무엘하',
  왕상: '열왕기상', 왕하: '열왕기하', 대상: '역대상', 대하: '역대하',
  스: '에스라', 느: '느헤미야', 에: '에스더', 욥: '욥기', 시: '시편',
  잠: '잠언', 전: '전도서', 아: '아가', 사: '이사야', 렘: '예레미야',
  애: '예레미야애가', 겔: '에스겔', 단: '다니엘', 호: '호세아', 욜: '요엘',
  암: '아모스', 옵: '오바댜', 욘: '요나', 미: '미가', 나: '나훔',
  합: '하박국', 습: '스바냐', 학: '학개', 슥: '스가랴', 말: '말라기',
  마: '마태복음', 막: '마가복음', 눅: '누가복음', 요: '요한복음', 행: '사도행전',
  롬: '로마서', 고전: '고린도전서', 고후: '고린도후서', 갈: '갈라디아서',
  엡: '에베소서', 빌: '빌립보서', 골: '골로새서', 살전: '데살로니가전서',
  살후: '데살로니가후서', 딤전: '디모데전서', 딤후: '디모데후서', 딛: '디도서',
  몬: '빌레몬서', 히: '히브리서', 약: '야고보서', 벧전: '베드로전서',
  벧후: '베드로후서', 요일: '요한일서', 요이: '요한이서', 요삼: '요한삼서',
  유: '유다서', 계: '요한계시록'
};

function lookupMindMapScripture(refInput, krv4Db = null) {
  if (!refInput || typeof refInput !== 'string') return null;
  const trimmed = refInput.trim();
  const match = trimmed.match(/^([가-힣a-zA-Z0-9\s]+?)\s*(\d+)\s*(?:장|:)\s*(\d+)\s*(?:[-~]\s*(\d+))?\s*절?$/);

  let rawBook = '';
  let chapter = 1;
  let startV = 1;
  let endV = 1;

  if (match) {
    rawBook = match[1].trim().replace(/\s+/g, '');
    chapter = parseInt(match[2], 10) || 1;
    startV = parseInt(match[3], 10) || 1;
    endV = match[4] ? parseInt(match[4], 10) : startV;
  } else {
    const info = extractBibleRefInfo(trimmed);
    if (!info || !info.verse) return null;
    rawBook = info.bookKo;
    chapter = info.chapter || 1;
    startV = info.verse;
    endV = info.verse;
  }

  const bookKo = MM_BIBLE_ABBR[rawBook] || rawBook;
  const canon = BIBLE_66_CANON.find(
    (b) => b.ko === bookKo || b.en.toLowerCase() === rawBook.toLowerCase() || b.ko.startsWith(rawBook)
  );
  if (!canon) return null;

  const chIdx = Math.max(0, chapter - 1);
  const activeKrv4 = krv4Db || (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null);
  let chapArr =
    activeKrv4?.[canon.en]?.[chIdx] ||
    activeKrv4?.[canon.ko]?.[chIdx] ||
    getKrv4ChapterVerses(canon.en, chapter);

  if (!Array.isArray(chapArr) || chapArr.length === 0) {
    const rawBookObj = (Array.isArray(bibleData) ? bibleData : []).find(
      (b) => b.name === canon.en || b.name === canon.ko
    );
    chapArr = rawBookObj?.chapters?.[chIdx] || [];
  }

  const verses = [];
  for (let v = startV; v <= endV; v++) {
    if (!chapArr[v - 1]) continue;
    const rawStr = String(chapArr[v - 1]).replace(/&#x27;/g, "'").replace(/&quot;/g, '"').trim();
    const { pureText } = splitPericopeAndVerse(rawStr);
    verses.push(verses.length > 0 || endV > startV ? `(${v}) ${pureText}` : pureText);
  }

  if (verses.length === 0) return null;

  const label = `${canon.ko} ${chapter}:${startV}${endV > startV ? `-${endV}` : ''}`;
  return {
    label,
    text: verses.join(' '),
    formatted: `[${label}] ${verses.join(' ')}`
  };
}

function resolveMindMapSpacebarAutoComplete(textBeforeCursor, krv4Db = null) {
  if (!textBeforeCursor) return null;
  const match = textBeforeCursor.match(/(?:^|[\s\n(>])([가-힣]{1,6})\s*(\d+):(\d+)(?:[-~](\d+))?$/);
  if (!match) return null;
  const token = match[0].replace(/^[\s\n(>]/, '');
  const found = lookupMindMapScripture(token, krv4Db);
  if (!found) return null;
  return {
    matchedToken: token,
    ...found
  };
}

// =====================================================================
// 1. 극한 가독성 OCR 전처리 엔진 (유튜브 자막·인쇄 텍스트용)
// =====================================================================
export function createUltraOcrCanvas(sourceCanvas, cropRect = null) {
  const sw = sourceCanvas.width;
  const sh = sourceCanvas.height;

  const cx = cropRect ? Math.max(0, Math.floor(sw * cropRect.x)) : 0;
  const cy = cropRect ? Math.max(0, Math.floor(sh * cropRect.y)) : 0;
  const cw = cropRect ? Math.min(sw - cx, Math.max(40, Math.floor(sw * cropRect.w))) : sw;
  const ch = cropRect ? Math.min(sh - cy, Math.max(24, Math.floor(sh * cropRect.h))) : sh;

  const scale = Math.min(2.8, Math.max(1.8, 1800 / Math.max(1, cw)));
  const pad = 32;
  const innerW = Math.max(400, Math.floor(cw * scale));
  const innerH = Math.max(120, Math.floor(ch * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = innerW + pad * 2;
  outCanvas.height = innerH + pad * 2;
  const ctx = outCanvas.getContext('2d', { willReadFrequently: true });

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvas, cx, cy, cw, ch, pad, pad, innerW, innerH);

  const imgData = ctx.getImageData(pad, pad, innerW, innerH);
  const data = imgData.data;
  const totalPixels = innerW * innerH;
  const gray = new Uint8ClampedArray(totalPixels);
  const hist = new Int32Array(256);

  let lumSum = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    gray[p] = lum;
    hist[lum]++;
    lumSum += lum;
  }

  const sharp = new Uint8ClampedArray(totalPixels);
  for (let y = 1; y < innerH - 1; y++) {
    for (let x = 1; x < innerW - 1; x++) {
      const idx = y * innerW + x;
      const val =
        gray[idx] * 5 -
        gray[idx - 1] -
        gray[idx + 1] -
        gray[idx - innerW] -
        gray[idx + innerW];
      sharp[idx] = val < 0 ? 0 : val > 255 ? 255 : val;
    }
  }

  let sumB = 0;
  let wB = 0;
  let maxVar = 0;
  let threshold = 135;

  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = totalPixels - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (lumSum - sumB) / wF;
    const betweenVar = wB * wF * (mB - mF) * (mB - mF);
    if (betweenVar > maxVar) {
      maxVar = betweenVar;
      threshold = t;
    }
  }

  const avgLum = lumSum / totalPixels;
  const isDarkBg = avgLum < 128;

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const v = sharp[p] || gray[p];
    const isInk = isDarkBg ? v > threshold : v < threshold;
    const finalVal = isInk ? 0 : 255;
    data[i] = finalVal;
    data[i + 1] = finalVal;
    data[i + 2] = finalVal;
    data[i + 3] = 255;
  }

  ctx.putImageData(imgData, pad, pad);

  const prevCanvas = document.createElement('canvas');
  prevCanvas.width = cw;
  prevCanvas.height = ch;
  prevCanvas.getContext('2d').drawImage(sourceCanvas, cx, cy, cw, ch, 0, 0, cw, ch);

  return {
    preprocessedDataUrl: outCanvas.toDataURL('image/png'),
    croppedPreviewUrl: prevCanvas.toDataURL('image/jpeg', 0.92)
  };
}

// =====================================================================
// 2. 획 벡터 기반 한글 필기 인식 API
// =====================================================================
async function recognizeKoreanStrokes(strokes, width, height) {
  if (!strokes || strokes.length === 0) return [];
  const ink = strokes.map((s) => [s.xs, s.ys, s.ts]);
  const payload = {
    options: 'enable_pre_space',
    requests: [
      {
        writing_guide: {
          writing_area_width: Math.round(width),
          writing_area_height: Math.round(height)
        },
        ink,
        language: 'ko'
      }
    ]
  };

  const res = await fetch(
    'https://www.google.com/inputtools/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }
  );

  if (!res.ok) throw new Error('Handwriting API failed');
  const data = await res.json();
  if (data?.[0] === 'SUCCESS' && Array.isArray(data?.[1]?.[0]?.[1])) {
    return data[1][0][1];
  }
  return [];
}

// =====================================================================
// 3. 펜 필기 -> 드래그 / 전체 텍스트 변환 패드
// =====================================================================
export function HandwritingToTextPad({ isDark, ensureTesseractLoaded, onInsertText }) {
  const canvasRef = useRef(null);
  const [padMode, setPadMode] = useState('pen');
  const [penColor, setPenColor] = useState('#0F172A');
  const [penWidth] = useState(4.2);
  const [isDrawing, setIsDrawing] = useState(false);

  const [strokes, setStrokes] = useState([]);
  const currentStrokeRef = useRef(null);
  const strokeStartTimeRef = useRef(0);

  const [selectBox, setSelectBox] = useState(null);
  const selectStartRef = useRef(null);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [candidates, setCandidates] = useState([]);

  const borderCol = isDark ? 'border-[#262B36]' : 'border-[#E2E8F0]';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F5F9]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]';

  const redrawCanvas = (strokeList) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    strokeList.forEach((st) => {
      if (!st.xs || st.xs.length === 0) return;
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.width;
      ctx.moveTo(st.xs[0], st.ys[0]);
      for (let i = 1; i < st.xs.length; i++) {
        ctx.lineTo(st.xs[i], st.ys[i]);
      }
      ctx.stroke();
    });
  };

  useEffect(() => {
    redrawCanvas(strokes);
  }, [strokes]);

  const resetPaper = () => {
    setStrokes([]);
    setSelectBox(null);
    setRecognizedText('');
    setCandidates([]);
  };

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    };
  };

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const { x, y, nx, ny } = getCoords(e);

    if (padMode === 'select') {
      selectStartRef.current = { nx, ny };
      setSelectBox({ x: nx, y: ny, w: 0.01, h: 0.01 });
      return;
    }

    if (padMode === 'eraser') {
      setStrokes((prev) =>
        prev.filter((st) => {
          for (let i = 0; i < st.xs.length; i++) {
            if (Math.hypot(st.xs[i] - x, st.ys[i] - y) < 24) return false;
          }
          return true;
        })
      );
      setIsDrawing(true);
      return;
    }

    strokeStartTimeRef.current = Date.now();
    currentStrokeRef.current = {
      color: penColor,
      width: penWidth,
      xs: [Math.round(x)],
      ys: [Math.round(y)],
      ts: [0]
    };

    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
    setIsDrawing(true);
  };

  const handlePointerMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x, y, nx, ny } = getCoords(e);

    if (padMode === 'select' && selectStartRef.current) {
      const sx = selectStartRef.current.nx;
      const sy = selectStartRef.current.ny;
      setSelectBox({
        x: Math.min(sx, nx),
        y: Math.min(sy, ny),
        w: Math.abs(nx - sx),
        h: Math.abs(ny - sy)
      });
      return;
    }

    if (!isDrawing) return;

    if (padMode === 'eraser') {
      setStrokes((prev) =>
        prev.filter((st) => {
          for (let i = 0; i < st.xs.length; i++) {
            if (Math.hypot(st.xs[i] - x, st.ys[i] - y) < 24) return false;
          }
          return true;
        })
      );
      return;
    }

    if (currentStrokeRef.current) {
      currentStrokeRef.current.xs.push(Math.round(x));
      currentStrokeRef.current.ys.push(Math.round(y));
      currentStrokeRef.current.ts.push(Date.now() - strokeStartTimeRef.current);

      const ctx = canvas.getContext('2d');
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const runHandwritingRecognition = async (box = null) => {
    const canvas = canvasRef.current;
    if (!canvas || strokes.length === 0) {
      setRecognizedText('먼저 펜으로 글씨를 써 주세요.');
      return;
    }

    let targetStrokes = strokes;
    let areaW = canvas.width;
    let areaH = canvas.height;

    if (box && box.w > 0.03 && box.h > 0.03) {
      const minX = box.x * canvas.width;
      const maxX = (box.x + box.w) * canvas.width;
      const minY = box.y * canvas.height;
      const maxY = (box.y + box.h) * canvas.height;

      targetStrokes = strokes
        .filter((st) => {
          let insideCount = 0;
          for (let i = 0; i < st.xs.length; i++) {
            if (st.xs[i] >= minX && st.xs[i] <= maxX && st.ys[i] >= minY && st.ys[i] <= maxY) {
              insideCount++;
            }
          }
          return insideCount >= Math.max(1, st.xs.length * 0.35);
        })
        .map((st) => ({
          ...st,
          xs: st.xs.map((vx) => Math.max(0, Math.round(vx - minX))),
          ys: st.ys.map((vy) => Math.max(0, Math.round(vy - minY)))
        }));

      areaW = Math.max(80, maxX - minX);
      areaH = Math.max(60, maxY - minY);
    }

    if (targetStrokes.length === 0) {
      setRecognizedText('드래그한 영역 안에 필기가 없습니다.');
      setCandidates([]);
      return;
    }

    setIsRecognizing(true);
    setCandidates([]);
    try {
      const cands = await recognizeKoreanStrokes(targetStrokes, areaW, areaH);
      if (cands && cands.length > 0) {
        setRecognizedText(cands[0]);
        setCandidates(cands.slice(0, 5));
        return;
      }
      throw new Error('Empty candidates');
    } catch (_) {
      try {
        const Tesseract = await ensureTesseractLoaded();
        const { preprocessedDataUrl } = createUltraOcrCanvas(canvas, box);
        const res = await Tesseract.recognize(preprocessedDataUrl, 'kor+eng');
        const cleaned = (res?.data?.text || '').replace(/\s+/g, ' ').trim();
        setRecognizedText(cleaned || '인식된 글자가 없습니다.');
      } catch {
        setRecognizedText('필기 인식 중 오류가 발생했습니다.');
      }
    } finally {
      setIsRecognizing(false);
    }
  };

  const handlePointerUp = (e) => {
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (padMode === 'select' && selectStartRef.current) {
      const finalBox = selectBox;
      selectStartRef.current = null;
      if (finalBox && finalBox.w > 0.04 && finalBox.h > 0.03) {
        runHandwritingRecognition(finalBox);
      }
      return;
    }
    if (isDrawing && currentStrokeRef.current) {
      const finished = currentStrokeRef.current;
      currentStrokeRef.current = null;
      setStrokes((prev) => [...prev, finished]);
    }
    setIsDrawing(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => { setPadMode('pen'); setSelectBox(null); }}
            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${
              padMode === 'pen' ? 'bg-[#2563EB] text-white' : `${subBg} ${textMain}`
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>펜 필기</span>
          </button>
          <button
            type="button"
            onClick={() => setPadMode('select')}
            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${
              padMode === 'select' ? 'bg-[#0D9488] text-white' : `${subBg} ${textMain}`
            }`}
          >
            <ScanText className="w-3.5 h-3.5" />
            <span>드래그 변환</span>
          </button>
          <button
            type="button"
            onClick={() => runHandwritingRecognition(null)}
            className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer bg-[#D97706] text-white"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>전체 바로 변환</span>
          </button>
          <button
            type="button"
            onClick={() => { setPadMode('eraser'); setSelectBox(null); }}
            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${
              padMode === 'eraser' ? 'bg-rose-600 text-white' : `${subBg} ${textMain}`
            }`}
            title="획 지우개"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {['#0F172A', '#2563EB', '#DC2626'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => { setPenColor(c); setPadMode('pen'); }}
              style={{ backgroundColor: c }}
              className={`w-5 h-5 rounded-full cursor-pointer border-2 ${penColor === c && padMode === 'pen' ? 'border-amber-400 scale-110' : 'border-white/50'}`}
            />
          ))}
          <button type="button" onClick={() => setStrokes((p) => p.slice(0, -1))} className={`p-1.5 rounded-lg ${subBg} ${textMain} cursor-pointer`} title="실행 취소">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={resetPaper} className={`p-1.5 rounded-lg ${subBg} text-rose-500 cursor-pointer`} title="전체 지우기">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className={`relative w-full h-[230px] rounded-xl overflow-hidden border-2 ${padMode === 'select' ? 'border-[#0D9488]' : borderCol} bg-white touch-none select-none`}>
        <canvas
          ref={canvasRef}
          width={900}
          height={420}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`w-full h-full ${padMode === 'select' ? 'cursor-crosshair' : 'cursor-cell'}`}
        />
        {selectBox && (
          <div
            style={{
              left: `${selectBox.x * 100}%`,
              top: `${selectBox.y * 100}%`,
              width: `${selectBox.w * 100}%`,
              height: `${selectBox.h * 100}%`
            }}
            className="absolute border-2 border-[#0D9488] bg-[#0D9488]/20 pointer-events-none rounded"
          />
        )}
        <div className="absolute bottom-2 right-2.5 text-[10.5px] font-bold text-slate-400 pointer-events-none">
          {padMode === 'select' ? '변환할 글씨를 드래그하세요' : '필기 후 [전체 바로 변환] 또는 [드래그 변환]을 누르세요'}
        </div>
      </div>

      {(isRecognizing || recognizedText) && (
        <div className={`p-3 rounded-xl border ${borderCol} ${subBg} space-y-2`}>
          <div className="flex items-center justify-between text-[11.5px] font-bold">
            <span className="text-[#0D9488] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              {isRecognizing ? '한글 필기 획 분석 중...' : '변환된 텍스트 (후보 클릭 또는 수정 후 삽입)'}
            </span>
          </div>

          {candidates.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {candidates.map((cand, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setRecognizedText(cand)}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-bold cursor-pointer border ${
                    recognizedText === cand
                      ? 'bg-[#0D9488] text-white border-[#0D9488]'
                      : `${isDark ? 'bg-[#171A21] text-white border-[#262B36]' : 'bg-white text-slate-800 border-slate-200'}`
                  }`}
                >
                  {cand}
                </button>
              ))}
            </div>
          )}

          <textarea
            rows={2}
            value={recognizedText}
            onChange={(e) => setRecognizedText(e.target.value)}
            className={`w-full p-2.5 rounded-lg border ${borderCol} ${isDark ? 'bg-[#171A21] text-white' : 'bg-white text-slate-900'} text-[13.5px] outline-none resize-none`}
          />

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'notes', label: '설교노트 본문' },
              { id: 'point1', label: '제1대지' },
              { id: 'point2', label: '제2대지' },
              { id: 'point3', label: '제3대지' },
              { id: 'apply', label: '적용질문' }
            ].map((dest) => (
              <button
                key={dest.id}
                type="button"
                onClick={() => onInsertText(dest.id, recognizedText)}
                className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-[11.5px] font-bold cursor-pointer"
              >
                + {dest.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 4. 상용 SaaS급 360도 인터랙티브 설교 마인드맵
//    - 360도 사각형 테두리 외곽선 정밀 교차점(Ray-AABB Intersection)
//    - 굴곡형(S자 곡선) & 직선 & 직각선 & 점선 + 곡률 핸들 드래그 + 화살표
//    - 성경 장·절 자동 호출 (스페이스바 자동완성 & 미니 검색기 내장)
// =====================================================================
const MINDMAP_PALETTE = [
  { name: '슬레이트', hex: '#334155' },
  { name: '로즈', hex: '#E11D48' },
  { name: '오렌지', hex: '#EA580C' },
  { name: '앰버', hex: '#D97706' },
  { name: '그린', hex: '#16A34A' },
  { name: '틸', hex: '#0D9488' },
  { name: '스카이', hex: '#0284C7' },
  { name: '블루', hex: '#2563EB' },
  { name: '바이올렛', hex: '#7C3AED' },
  { name: '핑크', hex: '#DB2777' }
];

// 360도 어느 각도에서도 사각형 박스 테두리 외곽선에 1px 오차 없이 정확히 맞닿는 교차점 계산
function getRectPerimeterPoint(cx, cy, w, h, targetX, targetY) {
  const dx = targetX - cx;
  const dy = targetY - cy;
  const hw = w / 2;
  const hh = h / 2;

  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
    return { x: cx + hw, y: cy, nx: 1, ny: 0 };
  }

  const scaleX = Math.abs(dx) > 0.0001 ? hw / Math.abs(dx) : Infinity;
  const scaleY = Math.abs(dy) > 0.0001 ? hh / Math.abs(dy) : Infinity;
  const t = Math.min(scaleX, scaleY);

  const px = cx + dx * t;
  const py = cy + dy * t;

  let nx = 0;
  let ny = 0;
  if (scaleX < scaleY) {
    nx = dx > 0 ? 1 : -1;
  } else {
    ny = dy > 0 ? 1 : -1;
  }

  return { x: px, y: py, nx, ny };
}

function buildInitialMindMapGraph(safeDay) {
  const applyList = (Array.isArray(safeDay.applyQuestions) ? safeDay.applyQuestions : []).filter(Boolean);
  const exampleRefs = (Array.isArray(safeDay.exampleRefs) ? safeDay.exampleRefs : []).filter(Boolean);

  const nodes = [
    {
      id: 'root',
      kind: 'root',
      badge: safeDay.sermonReference || '본문 말씀',
      text: safeDay.sermonTitle || '설교 제목 (더블클릭 수정)',
      x: 60,
      y: 230,
      color: '#334155',
      shape: 'solid'
    },
    {
      id: 'point1',
      kind: 'point1',
      badge: '제1대지',
      text: safeDay.sermonPoint1 || '제1대지 내용을 입력하세요',
      x: 360,
      y: 55,
      color: '#E11D48',
      shape: 'card'
    },
    {
      id: 'point2',
      kind: 'point2',
      badge: '제2대지',
      text: safeDay.sermonPoint2 || '제2대지 내용을 입력하세요',
      x: 360,
      y: 175,
      color: '#D97706',
      shape: 'card'
    },
    {
      id: 'point3',
      kind: 'point3',
      badge: '제3대지',
      text: safeDay.sermonPoint3 || '제3대지 내용을 입력하세요',
      x: 360,
      y: 295,
      color: '#0D9488',
      shape: 'card'
    },
    {
      id: 'apply',
      kind: 'apply',
      badge: '적용질문',
      text: applyList[0] || '오늘 삶에 적용할 질문',
      x: 360,
      y: 415,
      color: '#7C3AED',
      shape: 'card'
    }
  ];

  const edges = [
    { id: 'e_root_p1', from: 'root', to: 'point1', color: '#E11D48', style: 'bezier', arrow: false, width: 2.5, cxOffset: 0, cyOffset: 0 },
    { id: 'e_root_p2', from: 'root', to: 'point2', color: '#D97706', style: 'bezier', arrow: false, width: 2.5, cxOffset: 0, cyOffset: 0 },
    { id: 'e_root_p3', from: 'root', to: 'point3', color: '#0D9488', style: 'bezier', arrow: false, width: 2.5, cxOffset: 0, cyOffset: 0 },
    { id: 'e_root_app', from: 'root', to: 'apply', color: '#7C3AED', style: 'bezier', arrow: false, width: 2.5, cxOffset: 0, cyOffset: 0 }
  ];

  applyList.slice(1).forEach((q, idx) => {
    const cid = `apply_sub_${idx + 1}`;
    nodes.push({
      id: cid,
      kind: 'apply_sub',
      badge: `Q${idx + 2}`,
      text: q,
      x: 645,
      y: 400 + idx * 92,
      color: '#7C3AED',
      shape: 'card'
    });
    edges.push({
      id: `e_app_${cid}`,
      from: 'apply',
      to: cid,
      color: '#7C3AED',
      style: 'bezier',
      arrow: false,
      width: 2.2,
      cxOffset: 0,
      cyOffset: 0
    });
  });

  if (exampleRefs.length > 0) {
    nodes.push({
      id: 'example',
      kind: 'example',
      badge: '예시구절',
      text: exampleRefs.join(', '),
      x: 360,
      y: 535,
      color: '#0284C7',
      shape: 'card'
    });
    edges.push({
      id: `e_root_ex`,
      from: 'root',
      to: 'example',
      color: '#0284C7',
      style: 'bezier',
      arrow: false,
      width: 2.5,
      cxOffset: 0,
      cyOffset: 0
    });
  }

  return { nodes, edges };
}

export function SermonMindMapView({ isDark, safeDay, date, updateDay, onQuickAddNode }) {
  const storageKey = `sermon_mindmap_saas_v2_${date || 'active'}`;

  const [krv4Db, setKrv4Db] = useState(() => (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null));
  useEffect(() => {
    ensureKrv4TxtLoaded().then((db) => {
      if (db) setKrv4Db(db);
    });
  }, []);

  const [graph, setGraph] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved && Array.isArray(saved.nodes) && saved.nodes.length > 0) return saved;
    } catch (_) {}
    return buildInitialMindMapGraph(safeDay);
  });

  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [zoomScale, setZoomScale] = useState(1);
  const [selectedNodeId, setSelectedNodeId] = useState('root');
  const [selectedEdgeId, setSelectedEdgeId] = useState(null);
  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editDraft, setEditDraft] = useState({ badge: '', text: '', scriptureQuery: '' });
  const [bibleToast, setBibleToast] = useState('');
  const [copiedMap, setCopiedMap] = useState(false);

  // 노드 실제 치수 측정 맵 (박스 테두리 360도 정밀 부착용)
  const [nodeSizes, setNodeSizes] = useState({});
  const nodeDomRefs = useRef({});
  const canvasBoardRef = useRef(null);
  const prevSafeDaySigRef = useRef('');

  // 드래그 상태
  const [draggingNode, setDraggingNode] = useState(null);
  const [draggingHandle, setDraggingHandle] = useState(null);
  const [linkingFrom, setLinkingFrom] = useState(null);

  const borderCol = isDark ? 'border-[#262B36]' : 'border-[#E2E8F0]';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F5F9]';
  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';

  const triggerBibleToast = (msg) => {
    setBibleToast(msg);
    setTimeout(() => setBibleToast(''), 2200);
  };

  // DOM 렌더 후 노드 크기 측정하여 선 끝점을 박스 테두리에 100% 밀착
  useLayoutEffect(() => {
    const nextSizes = {};
    let changed = false;
    graph.nodes.forEach((n) => {
      const el = nodeDomRefs.current[n.id];
      if (el) {
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        nextSizes[n.id] = { w, h };
        if (!nodeSizes[n.id] || nodeSizes[n.id].w !== w || nodeSizes[n.id].h !== h) {
          changed = true;
        }
      }
    });
    if (changed) setNodeSizes(nextSizes);
  });

  const commitGraph = useCallback(
    (updater, recordHistory = true) => {
      setGraph((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (recordHistory) {
          setUndoStack((u) => [...u.slice(-24), prev]);
          setRedoStack([]);
        }
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch (_) {}
        return next;
      });
    },
    [storageKey]
  );

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, graph]);
    setGraph(previous);
    try {
      localStorage.setItem(storageKey, JSON.stringify(previous));
    } catch (_) {}
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, graph]);
    setGraph(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch (_) {}
  };

  // 외부 safeDay 변경 시 기존 노드 텍스트 동기화
  useEffect(() => {
    const sig = JSON.stringify([
      safeDay.sermonTitle,
      safeDay.sermonReference,
      safeDay.sermonPoint1,
      safeDay.sermonPoint2,
      safeDay.sermonPoint3,
      safeDay.applyQuestions
    ]);
    if (prevSafeDaySigRef.current === sig) return;
    prevSafeDaySigRef.current = sig;

    setGraph((prev) => {
      const nextNodes = prev.nodes.map((n) => {
        if (n.id === 'root') {
          return {
            ...n,
            badge: safeDay.sermonReference || n.badge,
            text: safeDay.sermonTitle || n.text
          };
        }
        if (n.id === 'point1' && safeDay.sermonPoint1) return { ...n, text: safeDay.sermonPoint1 };
        if (n.id === 'point2' && safeDay.sermonPoint2) return { ...n, text: safeDay.sermonPoint2 };
        if (n.id === 'point3' && safeDay.sermonPoint3) return { ...n, text: safeDay.sermonPoint3 };
        if (n.id === 'apply' && Array.isArray(safeDay.applyQuestions) && safeDay.applyQuestions[0]) {
          return { ...n, text: safeDay.applyQuestions[0] };
        }
        return n;
      });
      const updated = { ...prev, nodes: nextNodes };
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch (_) {}
      return updated;
    });
  }, [safeDay, storageKey]);

  // 인라인 텍스트 수정 중 스페이스바로 성경 장·절 자동 호출
  const handleEditTextareaKeyDown = (e) => {
    if (e.key === ' ' || e.code === 'Space') {
      const cursor = e.target.selectionStart ?? editDraft.text.length;
      const before = editDraft.text.slice(0, cursor);
      const after = editDraft.text.slice(cursor);
      const resolved = resolveMindMapSpacebarAutoComplete(before, krv4Db);
      if (resolved) {
        e.preventDefault();
        const replaced = before.slice(0, before.length - resolved.matchedToken.length) + `${resolved.formatted} `;
        setEditDraft((prev) => ({ ...prev, text: replaced + after }));
        triggerBibleToast(`[${resolved.label}] 개역개정 4판 말씀이 자동 호출되었습니다.`);
        return;
      }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commitNodeEdit();
    }
  };

  // 편집창 내 성경 장·절 즉시 검색 삽입 버튼
  const handleInsertScriptureIntoDraft = () => {
    const query = editDraft.scriptureQuery.trim() || editDraft.badge.trim();
    const found = lookupMindMapScripture(query, krv4Db);
    if (!found) {
      triggerBibleToast('성경 장·절을 찾을 수 없습니다. (예: 요 3:16, 창 1:1-3)');
      return;
    }
    setEditDraft((prev) => ({
      ...prev,
      badge: prev.badge === '본문 말씀' || prev.badge === '가지' ? found.label : prev.badge,
      text: prev.text && prev.text !== '새 가지 내용' ? `${prev.text}\n${found.formatted}` : found.formatted,
      scriptureQuery: ''
    }));
    triggerBibleToast(`[${found.label}] 본문이 노드에 삽입되었습니다.`);
  };

  const commitNodeEdit = () => {
    if (!editingNodeId) return;
    const targetId = editingNodeId;
    const cleanText = editDraft.text.trim() || '내용 입력';
    const cleanBadge = editDraft.badge.trim() || '가지';

    commitGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === targetId ? { ...n, badge: cleanBadge, text: cleanText } : n))
    }));

    if (updateDay) {
      if (targetId === 'root') updateDay({ sermonTitle: cleanText, sermonReference: cleanBadge });
      else if (targetId === 'point1') updateDay({ sermonPoint1: cleanText });
      else if (targetId === 'point2') updateDay({ sermonPoint2: cleanText });
      else if (targetId === 'point3') updateDay({ sermonPoint3: cleanText });
      else if (targetId === 'apply') {
        const cur = Array.isArray(safeDay.applyQuestions) ? [...safeDay.applyQuestions] : [''];
        cur[0] = cleanText;
        updateDay({ applyQuestions: cur });
      }
    }

    setEditingNodeId(null);
  };

  const handleAddChildBranch = (parentId) => {
    const parent = graph.nodes.find((n) => n.id === parentId) || graph.nodes[0];
    if (!parent) return;

    const siblingCount = graph.edges.filter((e) => e.from === parent.id).length;
    const newId = `node_${Date.now()}`;
    const branchColor =
      parent.id === 'root' ? MINDMAP_PALETTE[(siblingCount + 1) % MINDMAP_PALETTE.length].hex : parent.color;

    const newNode = {
      id: newId,
      kind: 'custom',
      badge: parent.id === 'root' ? `가지 ${siblingCount + 1}` : '세부 가지',
      text: '새 가지 내용',
      x: Math.round(parent.x + 270),
      y: Math.round(parent.y + (siblingCount - 0.5) * 105),
      color: branchColor,
      shape: 'card'
    };

    const newEdge = {
      id: `edge_${parent.id}_${newId}`,
      from: parent.id,
      to: newId,
      color: branchColor,
      style: 'bezier',
      arrow: false,
      width: 2.4,
      cxOffset: 0,
      cyOffset: 0
    };

    commitGraph((prev) => ({
      nodes: [...prev.nodes, newNode],
      edges: [...prev.edges, newEdge]
    }));

    setSelectedNodeId(newId);
    setSelectedEdgeId(null);
    setEditingNodeId(newId);
    setEditDraft({ badge: newNode.badge, text: newNode.text, scriptureQuery: '' });

    if (onQuickAddNode && ['point1', 'point2', 'point3', 'apply'].includes(parent.id)) {
      onQuickAddNode(parent.id, newNode.text);
    }
  };

  const applyAutoLayout = (mode = 'tree') => {
    commitGraph((prev) => {
      const root = prev.nodes.find((n) => n.id === 'root') || prev.nodes[0];
      if (!root) return prev;

      const childrenMap = {};
      prev.edges.forEach((e) => {
        if (!childrenMap[e.from]) childrenMap[e.from] = [];
        childrenMap[e.from].push(e.to);
      });

      const posMap = {};
      if (mode === 'tree') {
        posMap[root.id] = { x: 50, y: 240 };
        const lvl1 = childrenMap[root.id] || [];
        lvl1.forEach((id1, i1) => {
          const y1 = 45 + i1 * 122;
          posMap[id1] = { x: 350, y: y1 };
          const lvl2 = childrenMap[id1] || [];
          lvl2.forEach((id2, i2) => {
            posMap[id2] = { x: 640, y: y1 + i2 * 92 };
          });
        });
      } else {
        // 360도 방사형(Radial) 균등 배치
        const cx = 440;
        const cy = 280;
        posMap[root.id] = { x: cx, y: cy };
        const lvl1 = childrenMap[root.id] || [];
        lvl1.forEach((id1, i1) => {
          const ang = (i1 / Math.max(1, lvl1.length)) * Math.PI * 2 - Math.PI / 2;
          const x1 = Math.max(20, Math.round(cx + Math.cos(ang) * 290));
          const y1 = Math.max(20, Math.round(cy + Math.sin(ang) * 210));
          posMap[id1] = { x: x1, y: y1 };
          const lvl2 = childrenMap[id1] || [];
          lvl2.forEach((id2, i2) => {
            const subAng = ang + (i2 - (lvl2.length - 1) / 2) * 0.38;
            posMap[id2] = {
              x: Math.max(20, Math.round(x1 + Math.cos(subAng) * 220)),
              y: Math.max(20, Math.round(y1 + Math.sin(subAng) * 140))
            };
          });
        });
      }

      return {
        nodes: prev.nodes.map((n) => (posMap[n.id] ? { ...n, x: posMap[n.id].x, y: posMap[n.id].y } : n)),
        edges: prev.edges.map((e) => ({ ...e, cxOffset: 0, cyOffset: 0 }))
      };
    });
  };

  // 4방향 포트에서 드래그 연결 시작
  const startPortLinking = (e, node, dir) => {
    e.stopPropagation();
    const sz = nodeSizes[node.id] || { w: 220, h: 78 };
    let px = node.x + sz.w / 2;
    let py = node.y + sz.h / 2;
    if (dir === 'right') px = node.x + sz.w;
    else if (dir === 'left') px = node.x;
    else if (dir === 'top') py = node.y;
    else if (dir === 'bottom') py = node.y + sz.h;

    setLinkingFrom({ nodeId: node.id, x: px, y: py, curX: px, curY: py });
  };

  const handleBoardPointerMove = (e) => {
    if (draggingNode) {
      const dx = (e.clientX - draggingNode.startX) / zoomScale;
      const dy = (e.clientY - draggingNode.startY) / zoomScale;
      const nx = Math.max(10, Math.round(draggingNode.origX + dx));
      const ny = Math.max(10, Math.round(draggingNode.origY + dy));
      setGraph((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === draggingNode.id ? { ...n, x: nx, y: ny } : n))
      }));
    } else if (draggingHandle) {
      const dx = ((e.clientX - draggingHandle.startX) / zoomScale) * 2;
      const dy = ((e.clientY - draggingHandle.startY) / zoomScale) * 2;
      setGraph((prev) => ({
        ...prev,
        edges: prev.edges.map((ed) =>
          ed.id === draggingHandle.id
            ? {
                ...ed,
                cxOffset: Math.round(draggingHandle.origCx + dx),
                cyOffset: Math.round(draggingHandle.origCy + dy)
              }
            : ed
        )
      }));
    } else if (linkingFrom && canvasBoardRef.current) {
      const rect = canvasBoardRef.current.getBoundingClientRect();
      setLinkingFrom((prev) =>
        prev
          ? {
              ...prev,
              curX: (e.clientX - rect.left + canvasBoardRef.current.scrollLeft) / zoomScale,
              curY: (e.clientY - rect.top + canvasBoardRef.current.scrollTop) / zoomScale
            }
          : null
      );
    }
  };

  const handleBoardPointerUp = () => {
    if (draggingNode) {
      commitGraph((prev) => prev, true);
      setDraggingNode(null);
    }
    if (draggingHandle) {
      commitGraph((prev) => prev, true);
      setDraggingHandle(null);
    }
    if (linkingFrom) {
      setLinkingFrom(null);
    }
  };

  const selectedNode = graph.nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedEdge = graph.edges.find((e) => e.id === selectedEdgeId) || null;

  const handleCopyTree = () => {
    const root = graph.nodes.find((n) => n.id === 'root');
    let out = `[설교 마인드맵] ${root?.text || ''} (${root?.badge || ''})\n`;
    graph.edges.forEach((ed) => {
      const fromN = graph.nodes.find((n) => n.id === ed.from);
      const toN = graph.nodes.find((n) => n.id === ed.to);
      if (fromN && toN) out += `• ${fromN.badge} → [${toN.badge}] ${toN.text}\n`;
    });
    navigator.clipboard?.writeText?.(out);
    setCopiedMap(true);
    setTimeout(() => setCopiedMap(false), 1800);
  };

  return (
    <div className="space-y-2.5">
      {bibleToast && (
        <div className="px-3 py-1.5 rounded-xl bg-[#0D9488] text-white text-[12px] font-bold flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>{bibleToast}</span>
        </div>
      )}

      {/* 1. 상용 마인드맵 상단 툴바 */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => handleAddChildBranch(selectedNodeId || 'root')}
            className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>하위 가지</span>
          </button>
          <button
            type="button"
            onClick={() => applyAutoLayout('tree')}
            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer border ${borderCol} ${subBg} ${textMain}`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#0D9488]" />
            <span>트리 정렬</span>
          </button>
          <button
            type="button"
            onClick={() => applyAutoLayout('radial')}
            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer border ${borderCol} ${subBg} ${textMain}`}
          >
            <Compass className="w-3.5 h-3.5 text-[#7C3AED]" />
            <span>360° 방사형</span>
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className={`p-1.5 rounded-lg border ${borderCol} ${subBg} ${textMain} disabled:opacity-35 cursor-pointer`}
            title="실행 취소"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className={`p-1.5 rounded-lg border ${borderCol} ${subBg} ${textMain} disabled:opacity-35 cursor-pointer`}
            title="다시 실행"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className={`flex items-center gap-1 p-1 rounded-lg border ${borderCol} ${subBg}`}>
          <button type="button" onClick={() => setZoomScale((z) => Math.max(0.7, +(z - 0.1).toFixed(2)))} className={`p-1 rounded ${textMain} cursor-pointer`}>
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className={`text-[11px] font-mono font-bold px-1 ${textSub}`}>{Math.round(zoomScale * 100)}%</span>
          <button type="button" onClick={() => setZoomScale((z) => Math.min(1.3, +(z + 0.1).toFixed(2)))} className={`p-1 rounded ${textMain} cursor-pointer`}>
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={handleCopyTree} className="px-2 py-0.5 rounded bg-[#0D9488] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer ml-1">
            <Copy className="w-3 h-3" />
            <span>{copiedMap ? '복사됨' : '복사'}</span>
          </button>
        </div>
      </div>

      {/* 2. 선택된 노드 또는 연결선 속성 편집 인스펙터 바 */}
      {(selectedNode || selectedEdge) && (
        <div className={`p-2.5 rounded-xl border ${borderCol} ${subBg} flex flex-wrap items-center justify-between gap-2`}>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[11px] font-bold ${textSub}`}>
              {selectedEdge ? '연결선 색상:' : '노드 색상:'}
            </span>
            {MINDMAP_PALETTE.map((c) => {
              const activeHex = selectedEdge ? selectedEdge.color : selectedNode?.color;
              return (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => {
                    if (selectedEdge) {
                      commitGraph((prev) => ({
                        ...prev,
                        edges: prev.edges.map((ed) => (ed.id === selectedEdge.id ? { ...ed, color: c.hex } : ed))
                      }));
                    } else if (selectedNode) {
                      commitGraph((prev) => ({
                        ...prev,
                        nodes: prev.nodes.map((nd) => (nd.id === selectedNode.id ? { ...nd, color: c.hex } : nd)),
                        edges: prev.edges.map((ed) => (ed.to === selectedNode.id ? { ...ed, color: c.hex } : ed))
                      }));
                    }
                  }}
                  style={{ backgroundColor: c.hex }}
                  className={`w-5 h-5 rounded-full cursor-pointer border-2 transition-transform ${
                    activeHex === c.hex ? 'border-white scale-115 ring-2 ring-slate-400' : 'border-transparent opacity-85'
                  }`}
                />
              );
            })}
          </div>

          {/* 연결선 선택 시: 굴곡형 · 직선 · 직각선 · 점선 · 화살표 */}
          {selectedEdge && (
            <div className="flex items-center gap-1 flex-wrap">
              {[
                { id: 'bezier', label: '굴곡형', icon: Spline },
                { id: 'straight', label: '직선', icon: Minus },
                { id: 'elbow', label: '직각선', icon: null },
                { id: 'dashed', label: '점선', icon: null }
              ].map((st) => {
                const IconC = st.icon;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() =>
                      commitGraph((prev) => ({
                        ...prev,
                        edges: prev.edges.map((ed) => (ed.id === selectedEdge.id ? { ...ed, style: st.id } : ed))
                      }))
                    }
                    className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                      selectedEdge.style === st.id ? 'bg-[#2563EB] text-white' : `${surfaceBg} ${textMain}`
                    }`}
                  >
                    {IconC && <IconC className="w-3 h-3" />}
                    <span>{st.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  commitGraph((prev) => ({
                    ...prev,
                    edges: prev.edges.map((ed) => (ed.id === selectedEdge.id ? { ...ed, arrow: !ed.arrow } : ed))
                  }))
                }
                className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                  selectedEdge.arrow ? 'bg-[#0D9488] text-white' : `${surfaceBg} ${textMain}`
                }`}
                title="화살표 방향 표시"
              >
                <ArrowRight className="w-3 h-3" />
                <span>화살표</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  commitGraph((prev) => ({
                    ...prev,
                    edges: prev.edges.map((ed) => (ed.id === selectedEdge.id ? { ...ed, cxOffset: 0, cyOffset: 0 } : ed))
                  }))
                }
                className={`p-1.5 rounded ${surfaceBg} ${textSub} hover:text-[#2563EB] cursor-pointer`}
                title="굴곡 초기화"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  commitGraph((prev) => ({ ...prev, edges: prev.edges.filter((ed) => ed.id !== selectedEdge.id) }));
                  setSelectedEdgeId(null);
                }}
                className="p-1.5 rounded bg-rose-500/15 text-rose-500 cursor-pointer"
                title="연결선 삭제"
              >
                <Unlink className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 노드 선택 시: 스타일(카드/채움/알약) · 텍스트 수정 · 삭제 */}
          {selectedNode && !selectedEdge && (
            <div className="flex items-center gap-1 flex-wrap">
              {[
                { id: 'card', label: '카드' },
                { id: 'solid', label: '채움' },
                { id: 'pill', label: '알약형' }
              ].map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() =>
                    commitGraph((prev) => ({
                      ...prev,
                      nodes: prev.nodes.map((nd) => (nd.id === selectedNode.id ? { ...nd, shape: sh.id } : nd))
                    }))
                  }
                  className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    (selectedNode.shape || (selectedNode.id === 'root' ? 'solid' : 'card')) === sh.id
                      ? 'bg-[#2563EB] text-white'
                      : `${surfaceBg} ${textMain}`
                  }`}
                >
                  {sh.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setEditingNodeId(selectedNode.id);
                  setEditDraft({ badge: selectedNode.badge, text: selectedNode.text, scriptureQuery: '' });
                }}
                className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${surfaceBg} ${textMain} border ${borderCol}`}
              >
                <Edit3 className="w-3 h-3 text-[#2563EB]" />
                <span>수정</span>
              </button>
              {selectedNode.id !== 'root' && (
                <button
                  type="button"
                  onClick={() => {
                    commitGraph((prev) => ({
                      nodes: prev.nodes.filter((n) => n.id !== selectedNode.id),
                      edges: prev.edges.filter((ed) => ed.from !== selectedNode.id && ed.to !== selectedNode.id)
                    }));
                    setSelectedNodeId('root');
                  }}
                  className="p-1.5 rounded-lg bg-rose-500/15 text-rose-500 cursor-pointer"
                  title="노드 삭제"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. 자유 이동 · 360도 박스 테두리 연결 · 성경 호출 마인드맵 캔버스 */}
      <div className="relative">
        <div
          ref={canvasBoardRef}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={handleBoardPointerUp}
          onClick={() => setSelectedEdgeId(null)}
          style={{
            backgroundImage: isDark
              ? 'radial-gradient(#2E3545 1.2px, transparent 1.2px)'
              : 'radial-gradient(#CBD5E1 1.2px, transparent 1.2px)',
            backgroundSize: '18px 18px'
          }}
          className={`w-full h-[480px] overflow-auto rounded-2xl border ${borderCol} ${
            isDark ? 'bg-[#12151C]' : 'bg-[#F8FAFC]'
          } relative select-none`}
        >
          <div
            style={{
              width: 1200,
              height: 820,
              transform: `scale(${zoomScale})`,
              transformOrigin: 'top left'
            }}
            className="relative"
          >
            {/* SVG 360도 박스 테두리 연결선 레이어 */}
            <svg width={1200} height={820} className="absolute inset-0 overflow-visible">
              <defs>
                {MINDMAP_PALETTE.map((c) => (
                  <marker
                    key={c.hex}
                    id={`arrow_${c.hex.replace('#', '')}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={c.hex} />
                  </marker>
                ))}
              </defs>

              {graph.edges.map((ed) => {
                const fromN = graph.nodes.find((n) => n.id === ed.from);
                const toN = graph.nodes.find((n) => n.id === ed.to);
                if (!fromN || !toN) return null;

                const sz1 = nodeSizes[fromN.id] || {
                  w: nodeDomRefs.current[fromN.id]?.offsetWidth || 220,
                  h: nodeDomRefs.current[fromN.id]?.offsetHeight || 78
                };
                const sz2 = nodeSizes[toN.id] || {
                  w: nodeDomRefs.current[toN.id]?.offsetWidth || 220,
                  h: nodeDomRefs.current[toN.id]?.offsetHeight || 78
                };

                const cx1 = fromN.x + sz1.w / 2;
                const cy1 = fromN.y + sz1.h / 2;
                const cx2 = toN.x + sz2.w / 2;
                const cy2 = toN.y + sz2.h / 2;

                // ★ 360도 사각형 박스 테두리 외곽선 교차점 계산
                const pStart = getRectPerimeterPoint(cx1, cy1, sz1.w, sz1.h, cx2, cy2);
                const pEnd = getRectPerimeterPoint(cx2, cy2, sz2.w, sz2.h, cx1, cy1);

                const sx = pStart.x;
                const sy = pStart.y;
                const tx = pEnd.x;
                const ty = pEnd.y;

                const midX = (sx + tx) / 2;
                const midY = (sy + ty) / 2;
                const dist = Math.hypot(tx - sx, ty - sy);
                const bend = Math.min(90, Math.max(32, dist * 0.35));

                let pathD = '';
                let handleX = midX + (ed.cxOffset || 0);
                let handleY = midY + (ed.cyOffset || 0);

                if (ed.style === 'straight') {
                  // 1) 직선 (360도 테두리 최단 직선)
                  pathD = `M ${sx} ${sy} L ${tx} ${ty}`;
                  handleX = midX;
                  handleY = midY;
                } else if (ed.style === 'elbow') {
                  // 2) 직각선
                  const elbowX = midX + (ed.cxOffset || 0);
                  pathD = `M ${sx} ${sy} L ${elbowX} ${sy} L ${elbowX} ${ty} L ${tx} ${ty}`;
                  handleX = elbowX;
                  handleY = midY;
                } else {
                  // 3) 굴곡형 (S자 큐빅 베지어 + 테두리 수직 진출입 + 핸들 오프셋)
                  const cp1x = sx + pStart.nx * bend + (ed.cxOffset || 0);
                  const cp1y = sy + pStart.ny * bend + (ed.cyOffset || 0);
                  const cp2x = tx + pEnd.nx * bend + (ed.cxOffset || 0);
                  const cp2y = ty + pEnd.ny * bend + (ed.cyOffset || 0);
                  pathD = `M ${sx} ${sy} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${tx} ${ty}`;
                  handleX = 0.125 * sx + 0.375 * cp1x + 0.375 * cp2x + 0.125 * tx;
                  handleY = 0.125 * sy + 0.375 * cp1y + 0.375 * cp2y + 0.125 * ty;
                }

                const isEdgeSel = selectedEdgeId === ed.id;
                const edgeColor = ed.color || '#2563EB';
                const markerId = `url(#arrow_${edgeColor.replace('#', '')})`;

                return (
                  <g key={ed.id}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={18}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEdgeId(ed.id);
                        setSelectedNodeId(null);
                      }}
                    />
                    <path
                      d={pathD}
                      fill="none"
                      stroke={edgeColor}
                      strokeWidth={isEdgeSel ? (ed.width || 2.5) + 1.5 : ed.width || 2.5}
                      strokeDasharray={ed.style === 'dashed' ? '7 5' : undefined}
                      strokeLinecap="round"
                      markerEnd={ed.arrow ? markerId : undefined}
                      className="pointer-events-none"
                    />
                    {/* 테두리 접점 도트 (박스 테두리에 딱 붙은 연결 표시) */}
                    <circle cx={sx} cy={sy} r={3} fill={edgeColor} className="pointer-events-none" />
                    <circle cx={tx} cy={ty} r={3} fill={edgeColor} className="pointer-events-none" />

                    {/* 굴곡형 / 직각선 선택 시 곡률 조절 핸들 */}
                    {isEdgeSel && ed.style !== 'straight' && (
                      <g
                        transform={`translate(${handleX}, ${handleY})`}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                          setDraggingHandle({
                            id: ed.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origCx: ed.cxOffset || 0,
                            origCy: ed.cyOffset || 0
                          });
                        }}
                        className="cursor-grab active:cursor-grabbing"
                      >
                        <circle r={9} fill="#10B981" stroke="#FFFFFF" strokeWidth={2.5} />
                      </g>
                    )}
                  </g>
                );
              })}

              {linkingFrom && (
                <line
                  x1={linkingFrom.x}
                  y1={linkingFrom.y}
                  x2={linkingFrom.curX}
                  y2={linkingFrom.curY}
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  strokeDasharray="5 5"
                />
              )}
            </svg>

            {/* 자유 배치 가능 마인드맵 노드 박스들 */}
            {graph.nodes.map((node) => {
              const isSel = selectedNodeId === node.id;
              const isEditing = editingNodeId === node.id;
              const shape = node.shape || (node.id === 'root' ? 'solid' : 'card');
              const isSolid = shape === 'solid';
              const isPill = shape === 'pill';

              return (
                <div
                  key={node.id}
                  ref={(el) => { nodeDomRefs.current[node.id] = el; }}
                  style={{
                    left: node.x,
                    top: node.y,
                    borderColor: isSel ? node.color : isSolid ? node.color : undefined,
                    backgroundColor: isSolid ? node.color : undefined
                  }}
                  onPointerDown={(e) => {
                    if (isEditing) return;
                    e.stopPropagation();
                    setSelectedNodeId(node.id);
                    setSelectedEdgeId(null);
                    setDraggingNode({
                      id: node.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: node.x,
                      origY: node.y
                    });
                  }}
                  onPointerUp={(e) => {
                    if (linkingFrom && linkingFrom.nodeId !== node.id) {
                      e.stopPropagation();
                      const exists = graph.edges.some(
                        (ed) =>
                          (ed.from === linkingFrom.nodeId && ed.to === node.id) ||
                          (ed.from === node.id && ed.to === linkingFrom.nodeId)
                      );
                      if (!exists) {
                        commitGraph((prev) => ({
                          ...prev,
                          edges: [
                            ...prev.edges,
                            {
                              id: `edge_${linkingFrom.nodeId}_${node.id}_${Date.now()}`,
                              from: linkingFrom.nodeId,
                              to: node.id,
                              color: node.color,
                              style: 'bezier',
                              arrow: false,
                              width: 2.4,
                              cxOffset: 0,
                              cyOffset: 0
                            }
                          ]
                        }));
                      }
                      setLinkingFrom(null);
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingNodeId(node.id);
                    setEditDraft({ badge: node.badge, text: node.text, scriptureQuery: '' });
                  }}
                  className={`group absolute w-[225px] p-3 border-2 transition-shadow touch-none ${
                    isPill ? 'rounded-full px-4' : 'rounded-2xl'
                  } ${
                    isSolid
                      ? 'text-white shadow-md'
                      : `${surfaceBg} ${textMain} shadow-sm ${isSel ? 'ring-2 ring-offset-1' : borderCol}`
                  } ${isEditing ? 'z-30 cursor-default w-[265px] rounded-2xl' : 'z-10 cursor-grab active:cursor-grabbing'}`}
                >
                  {isEditing ? (
                    <div className="space-y-1.5" onPointerDown={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editDraft.badge}
                        onChange={(e) => setEditDraft((p) => ({ ...p, badge: e.target.value }))}
                        className="w-full px-2 py-1 rounded text-[11px] font-bold bg-white text-slate-900 border border-slate-300 outline-none"
                        placeholder="분류 라벨 (예: 제1대지, 요 3:16)"
                      />
                      <textarea
                        rows={3}
                        autoFocus
                        value={editDraft.text}
                        onChange={(e) => setEditDraft((p) => ({ ...p, text: e.target.value }))}
                        onKeyDown={handleEditTextareaKeyDown}
                        placeholder="내용 입력 ('요3:16' 입력 후 스페이스바를 누르면 개역개정 4판 본문이 자동 호출됩니다)"
                        className="w-full p-2 rounded text-[12.5px] font-bold bg-white text-slate-900 border border-slate-300 outline-none resize-none"
                      />

                      {/* 인라인 성경 장·절 즉시 호출 미니 바 */}
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={editDraft.scriptureQuery}
                          onChange={(e) => setEditDraft((p) => ({ ...p, scriptureQuery: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleInsertScriptureIntoDraft();
                            }
                          }}
                          placeholder="성경 호출 (예: 창 1:1)"
                          className="flex-1 min-w-0 px-2 py-1 rounded text-[11px] bg-amber-50 text-slate-900 border border-amber-300 outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleInsertScriptureIntoDraft}
                          className="px-2 py-1 rounded bg-[#D97706] text-white text-[10.5px] font-bold shrink-0 cursor-pointer"
                        >
                          말씀 호출
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={commitNodeEdit}
                        className="w-full py-1.5 rounded bg-[#0D9488] text-white text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> 수정 완료
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          style={
                            isSolid
                              ? { backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }
                              : { backgroundColor: `${node.color}18`, color: node.color }
                          }
                          className="px-2 py-0.5 rounded text-[10.5px] font-bold truncate"
                        >
                          {node.badge}
                        </span>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddChildBranch(node.id);
                          }}
                          className={`p-1 rounded text-[10px] font-bold cursor-pointer ${
                            isSolid ? 'bg-white/15 text-white hover:bg-white/25' : `${subBg} ${textSub} hover:text-[#2563EB]`
                          }`}
                          title="하위 가지 추가"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-[12.5px] font-bold leading-snug break-keep whitespace-pre-wrap">{node.text}</p>
                    </>
                  )}

                  {/* ★ 상·하·좌·우 4방향 연결 포트 (360도 어느 방향으로든 드래그 연결 가능) */}
                  {!isEditing && (
                    <>
                      <div
                        onPointerDown={(e) => startPortLinking(e, node, 'top')}
                        style={{ borderColor: node.color }}
                        title="위쪽 테두리에서 드래그하여 연결"
                        className={`absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 cursor-crosshair transition-opacity ${
                          isSel ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />
                      <div
                        onPointerDown={(e) => startPortLinking(e, node, 'bottom')}
                        style={{ borderColor: node.color }}
                        title="아래쪽 테두리에서 드래그하여 연결"
                        className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 cursor-crosshair transition-opacity ${
                          isSel ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />
                      <div
                        onPointerDown={(e) => startPortLinking(e, node, 'left')}
                        style={{ borderColor: node.color }}
                        title="왼쪽 테두리에서 드래그하여 연결"
                        className={`absolute -left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 cursor-crosshair transition-opacity ${
                          isSel ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />
                      <div
                        onPointerDown={(e) => startPortLinking(e, node, 'right')}
                        style={{ borderColor: node.color }}
                        title="오른쪽 테두리에서 드래그하여 연결"
                        className={`absolute -right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 cursor-crosshair transition-opacity ${
                          isSel ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 우측 하단 실시간 미니맵 (Minimap) */}
        <div className={`hidden sm:block absolute bottom-3 right-3 w-[132px] h-[88px] rounded-xl border ${borderCol} ${surfaceBg} opacity-90 shadow-md pointer-events-none overflow-hidden p-1`}>
          <svg viewBox="0 0 1200 820" className="w-full h-full">
            {graph.edges.map((ed) => {
              const f = graph.nodes.find((n) => n.id === ed.from);
              const t = graph.nodes.find((n) => n.id === ed.to);
              if (!f || !t) return null;
              return (
                <line
                  key={ed.id}
                  x1={f.x + 110}
                  y1={f.y + 38}
                  x2={t.x + 110}
                  y2={t.y + 38}
                  stroke={ed.color || '#2563EB'}
                  strokeWidth={12}
                />
              );
            })}
            {graph.nodes.map((n) => (
              <rect
                key={n.id}
                x={n.x}
                y={n.y}
                width={220}
                height={76}
                rx={24}
                fill={n.color || '#334155'}
              />
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}