// src/components/BlossomColorStudio.js
// 블라썸토퍼 아틀리에 Pro v5.0 — 자유 2D 스펙트럼 · 무지개 Hue · 컬러 하모니 · 그라데이션 · 나만의 팔레트
import React, { useMemo, useRef, useState } from 'react';
import { Plus, Sparkles, X } from 'lucide-react';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function hexToHsv(hex) {
  let s = String(hex || '#D9A679').replace('#', '').trim();
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  if (s.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(s)) s = 'D9A679';
  const r = parseInt(s.slice(0, 2), 16) / 255;
  const g = parseInt(s.slice(2, 4), 16) / 255;
  const b = parseInt(s.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const sat = max === 0 ? 0 : (d / max) * 100;
  const val = max * 100;
  return { h: Math.round(h) % 360, s: Math.round(sat), v: Math.round(val) };
}

export function hsvToHex(h, s, v) {
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s, 0, 100) / 100;
  const vv = clamp(v, 0, 100) / 100;
  const c = vv * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = vv - c;
  let r = 0, g = 0, b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return (
    '#' +
    [r + m, g + m, b + m]
      .map((n) => clamp(Math.round(n * 255), 0, 255).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

const SWATCH_STORAGE_KEY = 'blossom_my_color_swatches_v5';

export default function BlossomColorStudio({
  color = '#D9A679',
  onChange,
  gradientEnabled = false,
  gradientColor2 = '#F4E6D4',
  gradientAngle = 135,
  onGradientChange,
  presetSwatches = [],
  isDark = false,
  compact = false
}) {
  const hsv = useMemo(() => hexToHsv(color), [color]);
  const [hexDraft, setHexDraft] = useState(color.toUpperCase());
  const [mySwatches, setMySwatches] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SWATCH_STORAGE_KEY) || 'null');
      return Array.isArray(saved) ? saved : ['#E29578', '#83C5BE', '#F4D35E', '#A890FE', '#2B2D42', '#F8EDEB'];
    } catch (_) {
      return ['#E29578', '#83C5BE', '#F4D35E', '#A890FE', '#2B2D42', '#F8EDEB'];
    }
  });
  const svBoxRef = useRef(null);
  const draggingRef = useRef(false);

  const commitColor = (nextHex) => {
    const clean = String(nextHex || '#D9A679').toUpperCase();
    setHexDraft(clean);
    onChange?.(clean);
  };

  const updateSvFromClient = (clientX, clientY) => {
    const el = svBoxRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const s = clamp(((clientX - r.left) / Math.max(1, r.width)) * 100, 0, 100);
    const v = clamp((1 - (clientY - r.top) / Math.max(1, r.height)) * 100, 0, 100);
    commitColor(hsvToHex(hsv.h, s, v));
  };

  // 현재 색상 기반 자동 배색 하모니 5색
  const harmonies = useMemo(
    () => [
      { label: '파스텔', hex: hsvToHex(hsv.h, Math.max(12, hsv.s * 0.42), Math.min(98, Math.max(88, hsv.v + 18))) },
      { label: '유사1', hex: hsvToHex(hsv.h - 28, hsv.s, hsv.v) },
      { label: '유사2', hex: hsvToHex(hsv.h + 28, hsv.s, hsv.v) },
      { label: '보색', hex: hsvToHex(hsv.h + 180, Math.min(82, hsv.s), hsv.v) },
      { label: '딥톤', hex: hsvToHex(hsv.h, Math.min(95, hsv.s + 12), Math.max(22, hsv.v * 0.52)) }
    ],
    [hsv.h, hsv.s, hsv.v]
  );

  const saveCurrentSwatch = () => {
    const hex = color.toUpperCase();
    if (mySwatches.includes(hex)) return;
    const next = [hex, ...mySwatches.slice(0, 15)];
    setMySwatches(next);
    try { localStorage.setItem(SWATCH_STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
  };

  const removeSwatch = (hex) => {
    const next = mySwatches.filter((c) => c !== hex);
    setMySwatches(next);
    try { localStorage.setItem(SWATCH_STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
  };

  const huePureHex = hsvToHex(hsv.h, 100, 100);
  const borderCls = isDark ? 'border-white/[0.12]' : 'border-[#1C1917]/[0.13]';
  const mutedCls = isDark ? 'text-[#8E8E93]' : 'text-[#78716C]';
  const inputCls = isDark
    ? 'bg-[#1C1C1E] border-white/[0.12] text-[#F5F5F7]'
    : 'bg-white border-[#1C1917]/[0.14] text-[#1C1917]';

  return (
    <div className="space-y-2.5 select-none">
      {/* 1. 자유 2D 채도 × 명도 스펙트럼 피커 */}
      <div
        ref={svBoxRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          draggingRef.current = true;
          updateSvFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateSvFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={() => { draggingRef.current = false; }}
        style={{
          height: compact ? '96px' : '116px',
          backgroundColor: huePureHex,
          backgroundImage: 'linear-gradient(to top, #000000, rgba(0,0,0,0)), linear-gradient(to right, #FFFFFF, rgba(255,255,255,0))',
          touchAction: 'none'
        }}
        className={`w-full rounded-lg border relative cursor-crosshair overflow-hidden ${borderCls}`}
      >
        <div
          style={{
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            backgroundColor: color
          }}
          className="w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.55)] absolute pointer-events-none"
        />
      </div>

      {/* 2. 무지개 색상(Hue) 슬라이더 */}
      <div className="flex items-center gap-2">
        <div
          className={`w-7 h-7 rounded-md border shrink-0 shadow-inner ${borderCls}`}
          style={{
            background: gradientEnabled
              ? `linear-gradient(${gradientAngle}deg, ${color}, ${gradientColor2})`
              : color
          }}
        />
        <input
          type="range"
          min={0}
          max={359}
          value={hsv.h}
          onChange={(e) => commitColor(hsvToHex(Number(e.target.value), hsv.s, hsv.v))}
          style={{
            background: 'linear-gradient(to right, #FF0000, #FFFF00, #00FF00, #00FFFF, #0000FF, #FF00FF, #FF0000)'
          }}
          className="flex-1 h-3 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#1C1917] [&::-webkit-slider-thumb]:shadow"
        />
      </div>

      {/* 3. HEX 직접 입력 & 나만의 색 저장 */}
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={hexDraft}
          onChange={(e) => {
            const val = e.target.value.toUpperCase();
            setHexDraft(val);
            if (/^#[0-9A-F]{6}$/.test(val)) onChange?.(val);
          }}
          onBlur={() => setHexDraft(color.toUpperCase())}
          placeholder="#D9A679"
          className={`flex-1 min-w-0 h-7 px-2 rounded border text-[11px] font-mono font-semibold outline-none ${inputCls}`}
        />
        <button
          type="button"
          onClick={saveCurrentSwatch}
          title="현재 색상을 내 팔레트에 저장"
          className={`h-7 px-2 rounded border text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 ${inputCls} hover:opacity-80`}
        >
          <Plus className="w-3 h-3" /> 저장
        </button>
      </div>

      {/* 4. 그라데이션 채우기 옵션 (선택적) */}
      {typeof onGradientChange === 'function' && (
        <div className={`p-2 rounded-lg border space-y-1.5 ${isDark ? 'bg-white/[0.03] border-white/[0.08]' : 'bg-[#FAF9F6] border-[#1C1917]/[0.08]'}`}>
          <label className="flex items-center justify-between text-[10.5px] font-semibold cursor-pointer">
            <span>2색 그라데이션 채우기</span>
            <input
              type="checkbox"
              checked={gradientEnabled}
              onChange={(e) => onGradientChange({ enabled: e.target.checked, color2: gradientColor2, angle: gradientAngle })}
              className="accent-[#9A7B56]"
            />
          </label>
          {gradientEnabled && (
            <div className="flex items-center gap-2 pt-0.5">
              <label className="inline-flex items-center gap-1 text-[10px] cursor-pointer">
                <span className={mutedCls}>끝 색</span>
                <input
                  type="color"
                  value={gradientColor2}
                  onChange={(e) => onGradientChange({ enabled: true, color2: e.target.value, angle: gradientAngle })}
                  className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                />
              </label>
              <label className="flex-1 flex items-center gap-1.5 text-[9.5px] font-mono">
                <span className={mutedCls}>{gradientAngle}°</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={gradientAngle}
                  onChange={(e) => onGradientChange({ enabled: true, color2: gradientColor2, angle: Number(e.target.value) })}
                  className="w-full accent-[#9A7B56]"
                />
              </label>
            </div>
          )}
        </div>
      )}

      {/* 5. 자동 배색 하모니 추천 */}
      <div className="space-y-1">
        <div className={`text-[9.5px] font-semibold flex items-center gap-1 ${mutedCls}`}>
          <Sparkles className="w-2.5 h-2.5 text-[#9A7B56]" /> 어울리는 배색 추천
        </div>
        <div className="grid grid-cols-5 gap-1">
          {harmonies.map((hm) => (
            <button
              key={hm.label}
              type="button"
              onClick={() => commitColor(hm.hex)}
              title={`${hm.label} (${hm.hex})`}
              className="group flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span
                style={{ backgroundColor: hm.hex }}
                className="w-full h-5 rounded border border-black/15 group-hover:scale-105 transition-transform block"
              />
              <span className={`text-[8.5px] ${mutedCls}`}>{hm.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 6. 소재 추천 스와치 + 나만의 저장 색상 */}
      {presetSwatches.length > 0 && (
        <div className="space-y-1">
          <div className={`text-[9.5px] font-medium ${mutedCls}`}>소재 추천 색상</div>
          <div className="flex flex-wrap gap-1.5">
            {presetSwatches.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => commitColor(hex)}
                style={{ backgroundColor: hex }}
                className={`w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                  color.toLowerCase() === hex.toLowerCase() ? 'ring-2 ring-[#9A7B56] ring-offset-1' : 'border-black/15'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {mySwatches.length > 0 && (
        <div className="space-y-1">
          <div className={`text-[9.5px] font-medium ${mutedCls}`}>내 팔레트</div>
          <div className="flex flex-wrap gap-1.5">
            {mySwatches.map((hex) => (
              <div key={hex} className="relative group">
                <button
                  type="button"
                  onClick={() => commitColor(hex)}
                  style={{ backgroundColor: hex }}
                  className={`w-5 h-5 rounded-md border cursor-pointer ${
                    color.toLowerCase() === hex.toLowerCase() ? 'ring-2 ring-[#9A7B56]' : 'border-black/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => removeSwatch(hex)}
                  className="absolute -top-1 -right-1 hidden group-hover:flex w-3 h-3 rounded-full bg-[#1C1917] text-white items-center justify-center cursor-pointer"
                >
                  <X className="w-2 h-2" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
