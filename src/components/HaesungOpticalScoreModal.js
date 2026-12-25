// src/components/HaesungOpticalScoreModal.js
// High-Density Optical Ink-Density & Whitespace Valley Sheet Music Slicer
// Scans actual staves, chord symbols, and lyrics so cuts ONLY land in true inter-system whitespace!
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Download, ExternalLink, RotateCcw, ScanLine, Scissors, Upload, X } from 'lucide-react';

export function scanOpticalSheetCuts(imgEl, { sensitivity = 0.58, minSystemPct = 0.085, maxScanW = 1400 } = {}) {
  const natW = imgEl.naturalWidth || imgEl.width || 800;
  const natH = imgEl.naturalHeight || imgEl.height || 1100;
  const sc = Math.min(1, maxScanW / Math.max(1, natW));
  const w = Math.max(160, Math.round(natW * sc));
  const h = Math.max(200, Math.round(natH * sc));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(imgEl, 0, 0, w, h);

  const data = ctx.getImageData(0, 0, w, h).data;
  const x0 = Math.floor(w * 0.04);
  const x1 = Math.ceil(w * 0.96);
  const spanW = Math.max(1, x1 - x0);

  const density = new Float32Array(h);
  const lumThresh = 192 + Math.round((sensitivity - 0.5) * 48);
  for (let y = 0; y < h; y++) {
    let dark = 0;
    const rowOff = y * w * 4;
    for (let x = x0; x < x1; x++) {
      const o = rowOff + x * 4;
      const lum = data[o] * 0.299 + data[o + 1] * 0.587 + data[o + 2] * 0.114;
      if (lum < lumThresh) dark++;
    }
    density[y] = dark / spanW;
  }

  const smooth = new Float32Array(h);
  for (let y = 0; y < h; y++) {
    let acc = 0;
    let cnt = 0;
    for (let k = -2; k <= 2; k++) {
      const yy = y + k;
      if (yy >= 0 && yy < h) { acc += density[yy]; cnt++; }
    }
    smooth[y] = acc / cnt;
  }

  const valleyThresh = 0.0075 + (1 - sensitivity) * 0.011;
  let topY = 0;
  while (topY < h - 1 && smooth[topY] <= valleyThresh) topY++;
  let botY = h - 1;
  while (botY > topY && smooth[botY] <= valleyThresh) botY--;

  const minValleyPx = Math.max(9, Math.round(h * (0.012 + (1 - sensitivity) * 0.013)));
  const valleys = [];
  let inV = false;
  let vStart = 0;
  for (let y = topY; y <= botY; y++) {
    if (smooth[y] <= valleyThresh) {
      if (!inV) { inV = true; vStart = y; }
    } else if (inV) {
      const vLen = y - vStart;
      if (vLen >= minValleyPx) {
        valleys.push({ start: vStart, end: y - 1, mid: Math.round((vStart + y - 1) / 2), height: vLen });
      }
      inV = false;
    }
  }

  const minSysPx = Math.max(46, Math.round(h * minSystemPct));
  const cutsPx = [];
  let prevCut = Math.max(0, topY - 8);
  valleys.forEach((v) => {
    if (v.mid - prevCut >= minSysPx && botY - v.mid >= minSysPx * 0.72) {
      cutsPx.push(v.mid);
      prevCut = v.mid;
    }
  });

  const profile = [];
  for (let b = 0; b < 120; b++) {
    const sy = Math.floor((b / 120) * h);
    const ey = Math.max(sy + 1, Math.floor(((b + 1) / 120) * h));
    let mx = 0;
    for (let y = sy; y < ey; y++) if (smooth[y] > mx) mx = smooth[y];
    profile.push(Math.min(1, mx * 3.5));
  }

  return {
    topRatio: Math.max(0, (topY - 8) / h),
    botRatio: Math.min(1, (botY + 10) / h),
    cutRatios: cutsPx.map((px) => Number((px / h).toFixed(4))),
    profile
  };
}

export function renderOpticalScoreSlices(imgEl, topRatio = 0, botRatio = 1, cutRatios = []) {
  const natW = imgEl.naturalWidth || imgEl.width || 800;
  const natH = imgEl.naturalHeight || imgEl.height || 1100;
  const bounds = [
    topRatio,
    ...cutRatios.filter((r) => r > topRatio + 0.02 && r < botRatio - 0.02).sort((a, b) => a - b),
    botRatio
  ];

  const outSlices = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const sy = Math.max(0, Math.floor(bounds[i] * natH));
    const ey = Math.min(natH, Math.ceil(bounds[i + 1] * natH));
    const sh = Math.max(20, ey - sy);
    const sc = Math.min(1, 1600 / Math.max(1, natW));
    const c = document.createElement('canvas');
    c.width = Math.round(natW * sc);
    c.height = Math.round(sh * sc);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(imgEl, 0, sy, natW, sh, 0, 0, c.width, c.height);
    const fullUrl = c.toDataURL('image/png');

    const tc = document.createElement('canvas');
    tc.width = 320;
    tc.height = Math.max(90, Math.round((c.height / Math.max(1, c.width)) * 320));
    tc.getContext('2d').drawImage(c, 0, 0, tc.width, tc.height);
    const thumbUrl = tc.toDataURL('image/jpeg', 0.68);
    c.width = 0; tc.width = 0;

    outSlices.push({
      id: `opt_${Date.now()}_${i + 1}`,
      index: i + 1,
      image: fullUrl,
      thumb: thumbUrl,
      header: '',
      text: '',
      sub: ''
    });
  }
  return outSlices;
}

export default function HaesungOpticalScoreModal({
  isOpen = false,
  onClose,
  initialUrl = '',
  initialTitle = '',
  onConfirmSlices,
  confirmLabel = '예배자막 슬라이드로 전송'
}) {
  const [imgUrl, setImgUrl] = useState(initialUrl);
  const [imgEl, setImgEl] = useState(null);
  const [title, setTitle] = useState(initialTitle || '');
  const [sensitivity, setSensitivity] = useState(0.58);
  const [minSysPct, setMinSysPct] = useState(0.085);
  const [topRatio, setTopRatio] = useState(0.02);
  const [botRatio, setBotRatio] = useState(0.98);
  const [cutRatios, setCutRatios] = useState([]);
  const [profile, setProfile] = useState([]);
  const [slices, setSlices] = useState([]);
  const fileRef = useRef(null);

  const runScan = useCallback((el, sens, minPct) => {
    if (!el) return;
    const res = scanOpticalSheetCuts(el, { sensitivity: sens, minSystemPct: minPct });
    setTopRatio(res.topRatio);
    setBotRatio(res.botRatio);
    setCutRatios(res.cutRatios);
    setProfile(res.profile);
    setSlices(renderOpticalScoreSlices(el, res.topRatio, res.botRatio, res.cutRatios));
  }, []);

  useEffect(() => {
    if (!isOpen || !initialUrl) return;
    setImgUrl(initialUrl);
    if (initialTitle) setTitle(initialTitle);
    const im = new Image();
    im.onload = () => {
      setImgEl(im);
      runScan(im, sensitivity, minSysPct);
    };
    im.src = initialUrl;
  }, [isOpen, initialUrl, initialTitle]);

  if (!isOpen) return null;

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const nm = f.name.replace(/\.[^.]+$/, '');
    setTitle(nm);
    const r = new FileReader();
    r.onload = () => {
      const url = String(r.result || '');
      const im = new Image();
      im.onload = () => {
        setImgUrl(url);
        setImgEl(im);
        runScan(im, sensitivity, minSysPct);
      };
      im.src = url;
    };
    r.readAsDataURL(f);
    e.target.value = '';
  };

  const handleImageClick = (e) => {
    if (!imgEl) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickR = Number(((e.clientY - rect.top) / Math.max(1, rect.height)).toFixed(4));
    if (clickR <= topRatio + 0.02 || clickR >= botRatio - 0.02) return;
    const near = cutRatios.findIndex((r) => Math.abs(r - clickR) < 0.022);
    const next = near >= 0 ? cutRatios.filter((_, i) => i !== near) : [...cutRatios, clickR].sort((a, b) => a - b);
    setCutRatios(next);
    setSlices(renderOpticalScoreSlices(imgEl, topRatio, botRatio, next));
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[960] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 select-none">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-5xl h-[88dvh] rounded-2xl bg-[#10131C] border border-white/15 text-white shadow-2xl flex flex-col overflow-hidden">
        <div className="shrink-0 px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#141824]">
          <div className="flex items-center gap-2 min-w-0">
            <ScanLine className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-[13.5px] font-black truncate">고밀도 광학 오선/여백 스캔 악보 분리기</span>
            {slices.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10.5px] font-black shrink-0">
                {slices.length}개 악보 단 감지됨
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => fileRef.current?.click()} className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> 악보 업로드
            </button>
            {slices.length > 0 && typeof onConfirmSlices === 'function' && (
              <button
                type="button"
                onClick={() => {
                  onConfirmSlices(title.trim() || '광학분리 악보', slices);
                  onClose?.();
                }}
                className="h-8 px-3 rounded-lg bg-sky-400 hover:bg-sky-300 text-black text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" /> {confirmLabel} ({slices.length})
              </button>
            )}
            <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4">
          {!imgUrl ? (
            <div className="h-full min-h-[300px] flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center">
                <Scissors className="w-7 h-7 text-amber-400" />
              </div>
              <div className="text-[15px] font-black">A4 악보 이미지를 올리면 잉크 밀도를 고밀도 스캔해 자동 분리합니다</div>
              <p className="text-[12px] text-slate-400 max-w-md leading-relaxed">
                페이지 길이를 단순 등분하지 않고, 오선·코드·가사 사이의 진짜 여백 계곡(Valley)만 정밀 감지해 깔끔하게 자릅니다.
              </p>
              <button type="button" onClick={() => fileRef.current?.click()} className="h-10 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-[12.5px] inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-4 h-4" /> 악보 파일 선택하기
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 space-y-2.5">
                <div className="p-2.5 rounded-xl bg-black/45 border border-white/10 flex flex-wrap items-center gap-3 text-[11px]">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="악보 곡 제목"
                    className="h-7 px-2.5 rounded-lg bg-[#0B0D14] border border-white/15 font-bold text-white outline-none w-36"
                  />
                  <label className="inline-flex items-center gap-1.5 font-bold text-slate-300">
                    <span>여백 감도</span>
                    <input
                      type="range" min={20} max={92} value={Math.round(sensitivity * 100)}
                      onChange={(e) => { const v = Number(e.target.value) / 100; setSensitivity(v); if (imgEl) runScan(imgEl, v, minSysPct); }}
                      className="w-20 accent-amber-400"
                    />
                    <span className="font-mono text-amber-300 w-7">{Math.round(sensitivity * 100)}%</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-bold text-slate-300">
                    <span>최소 단높이</span>
                    <input
                      type="range" min={5} max={20} step={0.5} value={Number((minSysPct * 100).toFixed(1))}
                      onChange={(e) => { const v = Number(e.target.value) / 100; setMinSysPct(v); if (imgEl) runScan(imgEl, sensitivity, v); }}
                      className="w-20 accent-sky-400"
                    />
                    <span className="font-mono text-sky-300 w-8">{Math.round(minSysPct * 100)}%</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => imgEl && runScan(imgEl, sensitivity, minSysPct)}
                    className="ml-auto h-7 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> 재스캔
                  </button>
                </div>

                <div className="flex gap-1.5 items-stretch">
                  <div className="w-6 shrink-0 rounded-lg bg-black/60 border border-white/10 flex flex-col justify-between py-0.5 overflow-hidden" title="행별 광학 잉크 밀도">
                    {profile.map((v, idx) => (
                      <div key={idx} className="w-full flex justify-end" style={{ height: `${100 / Math.max(1, profile.length)}%` }}>
                        <span style={{ width: `${Math.round(v * 100)}%` }} className={`block h-full ${v < 0.06 ? 'bg-emerald-400' : 'bg-amber-400/80'}`} />
                      </div>
                    ))}
                  </div>

                  <div onClick={handleImageClick} className="flex-1 relative rounded-xl overflow-hidden border border-white/15 bg-white cursor-crosshair">
                    <img src={imgUrl} alt="악보 스캔" className="w-full h-auto block select-none pointer-events-none" />
                    <div style={{ top: `${topRatio * 100}%` }} className="absolute inset-x-0 border-t-2 border-dashed border-emerald-500 pointer-events-none" />
                    <div style={{ top: `${botRatio * 100}%` }} className="absolute inset-x-0 border-t-2 border-dashed border-emerald-500 pointer-events-none" />
                    {cutRatios.map((r, i) => (
                      <div key={i} style={{ top: `${r * 100}%` }} className="absolute inset-x-0 border-t-2 border-rose-500 shadow-[0_0_8px_#F43F5E] pointer-events-none">
                        <span className="absolute right-1 -top-4 px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono text-[9px] font-black">
                          CUT #{i + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <div className="text-[11.5px] font-black text-amber-300">분리된 악보 슬라이드 ({slices.length}컷 · 원본 클릭 시 컷선 추가/삭제)</div>
                <div className="space-y-2.5 max-h-[68dvh] overflow-y-auto pr-1">
                  {slices.map((sl) => (
                    <div key={sl.id} className="rounded-xl overflow-hidden border border-white/15 bg-black/50">
                      <div className="px-3 py-1.5 flex items-center justify-between bg-white/5 text-[10.5px] font-mono">
                        <span className="font-black text-amber-300">SYSTEM #{sl.index}</span>
                        <a href={sl.image} download={`${title || 'score'}_${sl.index}.png`} className="text-sky-300 hover:underline inline-flex items-center gap-1">
                          <Download className="w-3 h-3" /> PNG
                        </a>
                      </div>
                      <img src={sl.image} alt={`단 ${sl.index}`} className="w-full h-auto block bg-white" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
