// src/components/DiaryStickerBook.js
// 다꾸 스티커북 v2 (체크무늬 자동 투명화 · 윤곽선(CCL) 자동 칼선 추출 · 비정형 시트 완벽 지원)
import React, { useState, useEffect, useRef } from 'react';
import { X, Upload, Grid, Sparkles, Trash2, Loader2 } from 'lucide-react';

export const STICKER_PACKS = [
  { id: 'faith',   label: '신앙·감사',    src: '/stickers/faith_pack.png' },
  { id: 'animal',  label: '동물·감정',    src: '/stickers/animal_pack.png' },
  { id: 'season',  label: '계절·꽃',      src: '/stickers/season_pack.png' },
  { id: 'cafe',    label: '카페·디저트',  src: '/stickers/cafe_pack.png' },
  { id: 'deco',    label: '리본·데코',    src: '/stickers/deco_pack.png' },
  { id: 'deco2',    label: '리본·데코2',    src: '/stickers/deco_pack2.png' },
  { id: 'deco3',    label: '리본·데코3',    src: '/stickers/deco_pack3.png' },
  { id: 'daily',   label: '일상·힐링',    src: '/stickers/daily_pack.png' },
  { id: 'vintage', label: '빈티지·압화',  src: '/stickers/vintage_pack.png' },
  { id: 'kr_text', label: '한글문구',     src: '/stickers/kr_text_pack.png' },
  { id: 'kr_text2', label: '한글문구2',     src: '/stickers/kr_text_pack2.png' },
  { id: 'en_text', label: '영어문구',     src: '/stickers/en_text_pack.png' },
  { id: 'en_text2', label: '영어문구2',     src: '/stickers/en_text_pack2.png' },
  { id: 'tape',    label: '마스킹테이프', src: '/stickers/tape_pack.png' },
  { id: 'fruit',   label: '과일',         src: '/stickers/fruit_pack.png' },
  { id: 'church',  label: '교회',         src: '/stickers/church_pack.png' },
  { id: 'church2',  label: '교회2',         src: '/stickers/church_pack2.png' },
  { id: 'jesus',   label: '예수님',       src: '/stickers/jesus_pack.png' },
  { id: 'jesus2',   label: '예수님2',       src: '/stickers/jesus_pack2.png' }
];

const IDB_NAME = 'GtcDiaryStickerBookDB';
const IDB_STORE = 'custom_stickers';
const extractCache = new Map();

function openStickerDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) {
        req.result.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadCustomStickers() {
  try {
    const db = await openStickerDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function saveCustomStickers(items) {
  try {
    const db = await openStickerDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    items.forEach((it) => store.put(it));
  } catch (_) {}
}

async function deleteCustomSticker(id) {
  try {
    const db = await openStickerDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(id);
  } catch (_) {}
}

// =====================================================================
// 스마트 배경 제거(체크무늬 + 단색 + 종이카드) + 연결요소(CCL) 개별 스티커 자동 추출
// =====================================================================
export function extractStickersFromSheet(src, cacheKey = '') {
  if (cacheKey && extractCache.has(cacheKey)) {
    return Promise.resolve(extractCache.get(cacheKey));
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(64, Math.round(img.naturalWidth * scale));
        const h = Math.max(64, Math.round(img.naturalHeight * scale));

        const workCanvas = document.createElement('canvas');
        workCanvas.width = w;
        workCanvas.height = h;
        const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const total = w * h;

        const isNeutralGrey = (idx, minLum = 40, maxLum = 212, maxSat = 28) => {
          const a = d[idx + 3];
          if (a < 30) return true;
          const r = d[idx], g = d[idx + 1], b = d[idx + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          return maxC - minC <= maxSat && lum >= minLum && lum <= maxLum;
        };

        // 1) 가짜 체크무늬 시트인지 자동 판별 (외곽 2% + 내부 여백 8% 샘플링)
        let greyHits = 0;
        let sampleCount = 0;
        const sampleRings = [0.015, 0.085];
        sampleRings.forEach((inset) => {
          const xL = Math.round(w * inset);
          const xR = Math.round(w * (1 - inset));
          const yT = Math.round(h * inset);
          const yB = Math.round(h * (1 - inset));
          for (let i = 0; i < 20; i++) {
            const t = i / 19;
            const pts = [
              [Math.round(xL + (xR - xL) * t), yT],
              [Math.round(xL + (xR - xL) * t), yB],
              [xL, Math.round(yT + (yB - yT) * t)],
              [xR, Math.round(yT + (yB - yT) * t)]
            ];
            pts.forEach(([sx, sy]) => {
              const idx = (sy * w + sx) * 4;
              sampleCount++;
              if (d[idx + 3] > 30 && isNeutralGrey(idx, 45, 195, 22)) greyHits++;
            });
          }
        });
        const isCheckerboard = greyHits / Math.max(1, sampleCount) >= 0.32;

        // 2) Flood-Fill로 바깥쪽 배경만 투명화 (스티커 안쪽 흰색·회색은 100% 보호)
        const bgMask = new Uint8Array(total);
        const queue = new Int32Array(total);

        const runFloodFill = (seedPoints, predicate) => {
          let head = 0;
          let tail = 0;
          for (let i = 0; i < seedPoints.length; i++) {
            const p = seedPoints[i];
            if (p >= 0 && p < total && !bgMask[p] && predicate(p * 4)) {
              bgMask[p] = 1;
              queue[tail++] = p;
            }
          }
          while (head < tail) {
            const p = queue[head++];
            const x = p % w;
            const y = (p - x) / w;
            if (x > 0 && !bgMask[p - 1] && predicate((p - 1) * 4)) { bgMask[p - 1] = 1; queue[tail++] = p - 1; }
            if (x < w - 1 && !bgMask[p + 1] && predicate((p + 1) * 4)) { bgMask[p + 1] = 1; queue[tail++] = p + 1; }
            if (y > 0 && !bgMask[p - w] && predicate((p - w) * 4)) { bgMask[p - w] = 1; queue[tail++] = p - w; }
            if (y < h - 1 && !bgMask[p + w] && predicate((p + w) * 4)) { bgMask[p + w] = 1; queue[tail++] = p + w; }
          }
        };

        const outerSeeds = [];
        for (let x = 0; x < w; x++) { outerSeeds.push(x, (h - 1) * w + x); }
        for (let y = 0; y < h; y++) { outerSeeds.push(y * w, y * w + (w - 1)); }

        if (isCheckerboard) {
          // 외곽 + 안쪽 테두리(rounded frame 안쪽 체크무늬까지) 모두 시드
          const innerSeeds = [...outerSeeds];
          const xL = Math.round(w * 0.085), xR = Math.round(w * 0.915);
          const yT = Math.round(h * 0.095), yB = Math.round(h * 0.905);
          for (let x = xL; x <= xR; x += 2) { innerSeeds.push(yT * w + x, yB * w + x); }
          for (let y = yT; y <= yB; y += 2) { innerSeeds.push(y * w + xL, y * w + xR); }

          runFloodFill(innerSeeds, (idx) => isNeutralGrey(idx, 38, 214, 30));

          // 체크무늬 경계 1~2px 회색 잔여 테두리(안티앨리어싱) 깔끔하게 정리
          for (let pass = 0; pass < 2; pass++) {
            const toClear = [];
            for (let y = 1; y < h - 1; y++) {
              for (let x = 1; x < w - 1; x++) {
                const p = y * w + x;
                if (bgMask[p]) continue;
                if (bgMask[p - 1] || bgMask[p + 1] || bgMask[p - w] || bgMask[p + w]) {
                  if (isNeutralGrey(p * 4, 35, 224, 28)) toClear.push(p);
                }
              }
            }
            for (let i = 0; i < toClear.length; i++) bgMask[toClear[i]] = 1;
          }
        } else {
          // 단색(화이트/크림) 시트: 외곽 색 + 카드 안쪽 배경색 2중 제거
          const oIdx = (2 * w + 2) * 4;
          const oR = d[oIdx], oG = d[oIdx + 1], oB = d[oIdx + 2];
          runFloodFill(outerSeeds, (idx) => {
            if (d[idx + 3] < 30) return true;
            return Math.abs(d[idx] - oR) + Math.abs(d[idx + 1] - oG) + Math.abs(d[idx + 2] - oB) <= 22;
          });

          // 종이 카드 테두리가 있는 시트(deco_pack 등)를 위해 4.5% 안쪽 배경색도 샘플링 후 제거
          const ixL = Math.round(w * 0.045), ixR = Math.round(w * 0.955);
          const iyT = Math.round(h * 0.045), iyB = Math.round(h * 0.955);
          const innerCand = [
            [ixL, iyT], [ixR, iyT], [ixL, iyB], [ixR, iyB],
            [Math.round(w * 0.5), iyT], [Math.round(w * 0.5), iyB],
            [ixL, Math.round(h * 0.5)], [ixR, Math.round(h * 0.5)]
          ];
          const brights = innerCand
            .map(([sx, sy]) => {
              const idx = (sy * w + sx) * 4;
              return { r: d[idx], g: d[idx + 1], b: d[idx + 2], a: d[idx + 3], lum: (d[idx] + d[idx + 1] + d[idx + 2]) / 3 };
            })
            .filter((c) => c.a > 30 && c.lum > 220 && Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 25)
            .sort((a, b) => b.lum - a.lum);

          if (brights.length > 0) {
            const ref = brights[Math.floor(brights.length / 2)];
            const innerRingSeeds = [];
            for (let x = ixL; x <= ixR; x += 2) { innerRingSeeds.push(iyT * w + x, iyB * w + x); }
            for (let y = iyT; y <= iyB; y += 2) { innerRingSeeds.push(y * w + ixL, y * w + ixR); }

            runFloodFill(innerRingSeeds, (idx) => {
              if (d[idx + 3] < 30) return true;
              return Math.abs(d[idx] - ref.r) + Math.abs(d[idx + 1] - ref.g) + Math.abs(d[idx + 2] - ref.b) <= 22;
            });
          }
        }

        // 배경 픽셀 실제 투명 처리
        for (let p = 0; p < total; p++) {
          if (bgMask[p]) d[p * 4 + 3] = 0;
        }
        ctx.putImageData(imgData, 0, 0);

        // 3) 연결요소 분석(CCL)으로 개별 스티커 덩어리 자동 탐지 (8방향 연결)
        const labels = new Int32Array(total);
        let nextLabel = 1;
        const comps = [];
        const dx8 = [-1, 0, 1, -1, 1, -1, 0, 1];
        const dy8 = [-1, -1, -1, 0, 0, 1, 1, 1];

        for (let p = 0; p < total; p++) {
          if (bgMask[p] || labels[p] !== 0 || d[p * 4 + 3] <= 35) continue;
          const lbl = nextLabel++;
          let head = 0, tail = 0;
          labels[p] = lbl;
          queue[tail++] = p;

          let minX = w, minY = h, maxX = 0, maxY = 0, count = 0;
          while (head < tail) {
            const curr = queue[head++];
            const cx = curr % w;
            const cy = (curr - cx) / w;
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;
            count++;

            for (let k = 0; k < 8; k++) {
              const nx = cx + dx8[k];
              const ny = cy + dy8[k];
              if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
              const np = ny * w + nx;
              if (!bgMask[np] && labels[np] === 0 && d[np * 4 + 3] > 35) {
                labels[np] = lbl;
                queue[tail++] = np;
              }
            }
          }

          comps.push({ id: lbl, minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1, count });
        }

        // 4) 시트 외곽 테두리 선 & 먼지 제거 + 아주 가까운 작은 장식(물방울·작은 하트)은 본체 스티커에 병합
        const minMainArea = Math.round(total * 0.0014);
        const mains = [];
        const smalls = [];

        comps.forEach((c) => {
          // 시트 전체를 감싸는 얇은 외곽선 테두리 제거
          if (c.w > w * 0.72 && c.h > h * 0.72) return;
          if (c.count >= minMainArea && (c.w >= w * 0.045 || c.h >= h * 0.045)) {
            mains.push({ ...c });
          } else if (c.count >= 24) {
            smalls.push(c);
          }
        });

        const parentMap = new Map();
        mains.forEach((m) => parentMap.set(m.id, m.id));

        const mergeThreshold = Math.max(w, h) * 0.015;
        smalls.forEach((s) => {
          let bestMain = null;
          let bestDist = Infinity;
          for (let i = 0; i < mains.length; i++) {
            const m = mains[i];
            const dx = Math.max(0, Math.max(s.minX - m.maxX, m.minX - s.maxX));
            const dy = Math.max(0, Math.max(s.minY - m.maxY, m.minY - s.maxY));
            const dist = Math.hypot(dx, dy);
            if (dist < bestDist) {
              bestDist = dist;
              bestMain = m;
            }
          }
          if (bestMain && bestDist <= mergeThreshold) {
            parentMap.set(s.id, bestMain.id);
            bestMain.minX = Math.min(bestMain.minX, s.minX);
            bestMain.minY = Math.min(bestMain.minY, s.minY);
            bestMain.maxX = Math.max(bestMain.maxX, s.maxX);
            bestMain.maxY = Math.max(bestMain.maxY, s.maxY);
            bestMain.w = bestMain.maxX - bestMain.minX + 1;
            bestMain.h = bestMain.maxY - bestMain.minY + 1;
          }
        });

        // 5) 읽기 순서 정렬 (위→아래 행 클러스터링 후 왼쪽→오른쪽)
        const avgH = mains.reduce((acc, m) => acc + m.h, 0) / Math.max(1, mains.length);
        const rowTol = Math.max(24, avgH * 0.48);
        mains.sort((a, b) => (a.minY + a.maxY) / 2 - (b.minY + b.maxY) / 2);

        const rows = [];
        mains.forEach((m) => {
          const cy = (m.minY + m.maxY) / 2;
          const row = rows.find((r) => Math.abs(r.cy - cy) < rowTol);
          if (row) {
            row.items.push(m);
            row.cy = (row.cy * (row.items.length - 1) + cy) / row.items.length;
          } else {
            rows.push({ cy, items: [m] });
          }
        });
        rows.forEach((r) => r.items.sort((a, b) => (a.minX + a.maxX) / 2 - (b.minX + b.maxX) / 2));
        const ordered = rows.flatMap((r) => r.items);

        // 6) 각 스티커를 자기 픽셀만 마스킹해서 개별 투명 PNG로 추출 (옆 스티커 침범 0%)
        const results = [];
        const pad = 4;
        const maxStickerOut = 260;

        ordered.forEach((m, idx) => {
          const cw = m.w + pad * 2;
          const ch = m.h + pad * 2;
          const rawCanvas = document.createElement('canvas');
          rawCanvas.width = cw;
          rawCanvas.height = ch;
          const rCtx = rawCanvas.getContext('2d');
          const outData = rCtx.createImageData(cw, ch);
          const od = outData.data;

          for (let y = m.minY; y <= m.maxY; y++) {
            for (let x = m.minX; x <= m.maxX; x++) {
              const srcP = y * w + x;
              if (parentMap.get(labels[srcP]) !== m.id) continue;
              const srcI = srcP * 4;
              const dstI = ((y - m.minY + pad) * cw + (x - m.minX + pad)) * 4;
              od[dstI] = d[srcI];
              od[dstI + 1] = d[srcI + 1];
              od[dstI + 2] = d[srcI + 2];
              od[dstI + 3] = d[srcI + 3];
            }
          }
          rCtx.putImageData(outData, 0, 0);

          let finalCanvas = rawCanvas;
          if (Math.max(cw, ch) > maxStickerOut) {
            const s = maxStickerOut / Math.max(cw, ch);
            finalCanvas = document.createElement('canvas');
            finalCanvas.width = Math.max(24, Math.round(cw * s));
            finalCanvas.height = Math.max(24, Math.round(ch * s));
            finalCanvas.getContext('2d').drawImage(rawCanvas, 0, 0, finalCanvas.width, finalCanvas.height);
          }

          results.push({
            id: `${cacheKey || 'stk'}_${idx}`,
            dataUrl: finalCanvas.toDataURL('image/png')
          });
        });

        if (cacheKey) extractCache.set(cacheKey, results);
        resolve(results);
      } catch (_) {
        resolve([]);
      }
    };

    img.onerror = () => resolve([]);
    img.src = src;
  });
}

export default function DiaryStickerBook({ isOpen, onClose, onSelectSticker }) {
  const [activeTab, setActiveTab] = useState('faith');
  const [packStickers, setPackStickers] = useState([]);
  const [customStickers, setCustomStickers] = useState([]);
  const [loading, setLoading] = useState(false);

  const singleInputRef = useRef(null);
  const sheetInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    loadCustomStickers().then(setCustomStickers);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeTab === 'custom') return;
    const pack = STICKER_PACKS.find((p) => p.id === activeTab);
    if (!pack) return;

    let cancelled = false;
    setLoading(true);
    extractStickersFromSheet(pack.src, pack.id).then((items) => {
      if (!cancelled) {
        setPackStickers(items);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [isOpen, activeTab]);

  const handleUploadSingle = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const item = {
          id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dataUrl: ev.target.result,
          createdAt: Date.now()
        };
        await saveCustomStickers([item]);
        setCustomStickers((prev) => [item, ...prev]);
        setActiveTab('custom');
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  // 어떤 스티커 시트든 올리면 자동 윤곽선 칼선 분할
  const handleUploadSheet = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const extracted = await extractStickersFromSheet(ev.target.result);
      const now = Date.now();
      const newItems = extracted.map((s, idx) => ({
        id: `sheet_${now}_${idx}`,
        dataUrl: s.dataUrl,
        createdAt: now + idx
      }));
      await saveCustomStickers(newItems);
      setCustomStickers((prev) => [...newItems, ...prev]);
      setActiveTab('custom');
      setLoading(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveCustom = async (e, id) => {
    e.stopPropagation();
    await deleteCustomSticker(id);
    setCustomStickers((prev) => prev.filter((x) => x.id !== id));
  };

  if (!isOpen) return null;

  const visibleList = activeTab === 'custom' ? customStickers : packStickers;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[280] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[560px] h-[78dvh] sm:h-[660px] bg-[#FDFBF7] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E7E1D5] flex flex-col overflow-hidden"
      >
        {/* 헤더 */}
        <div className="px-5 py-3.5 bg-white border-b border-[#EFEAE0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#B8523A]" />
            <h3 className="text-[15px] font-black text-[#27272A]">다꾸 스티커북 컬렉션</h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#F5EFE6] text-[#8C6239] font-bold">
              {loading ? '...' : `${visibleList.length}종`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[#F4F4F5] flex items-center justify-center text-[#52525B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 카테고리 탭 */}
        <div className="px-4 py-2.5 bg-[#FAF6F0] border-b border-[#EFEAE0] flex items-center gap-1.5 overflow-x-auto hide-scrollbar shrink-0">
          {STICKER_PACKS.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => setActiveTab(pack.id)}
              className={`px-3 py-1.5 rounded-full text-[12px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === pack.id
                  ? 'bg-[#B8523A] text-white shadow-sm'
                  : 'bg-white text-[#52525B] border border-[#E7E1D5] hover:border-[#B8523A]'
              }`}
            >
              {pack.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`px-3 py-1.5 rounded-full text-[12px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
              activeTab === 'custom'
                ? 'bg-[#18181B] text-white shadow-sm'
                : 'bg-white text-[#52525B] border border-[#E7E1D5] hover:border-[#18181B]'
            }`}
          >
            내 스티커 ({customStickers.length})
          </button>
        </div>

        {/* 노코드 스티커 추가 툴바 */}
        <div className="px-4 py-2 bg-white border-b border-[#F2EDE4] flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-[#71717A]">스티커를 터치하면 다이어리에 바로 붙습니다</span>
          <div className="flex items-center gap-1.5">
            <input ref={sheetInputRef} type="file" accept="image/*" onChange={handleUploadSheet} className="hidden" />
            <input ref={singleInputRef} type="file" accept="image/*" multiple onChange={handleUploadSingle} className="hidden" />
            <button
              type="button"
              onClick={() => sheetInputRef.current?.click()}
              className="px-2.5 py-1 rounded-lg bg-[#FDF2EE] hover:bg-[#FCE4DC] text-[#B8523A] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title="스티커 시트 이미지를 올리면 개별 스티커를 자동 칼선 추출합니다"
            >
              <Grid className="w-3.5 h-3.5" /> 시트 자동분할
            </button>
            <button
              type="button"
              onClick={() => singleInputRef.current?.click()}
              className="px-2.5 py-1 rounded-lg bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#3F3F46] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> 낱개 추가
            </button>
          </div>
        </div>

        {/* 스티커 그리드 */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-[#71717A]">
              <Loader2 className="w-6 h-6 animate-spin text-[#B8523A]" />
              <span className="text-[12.5px] font-medium">스티커 칼선 자동 추출 중...</span>
            </div>
          ) : visibleList.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-2 text-[#A1A1AA] px-6">
              <p className="text-[13px] font-bold text-[#52525B]">
                {activeTab === 'custom'
                  ? '아직 직접 추가한 스티커가 없어요.'
                  : 'public/stickers/ 폴더에 해당 시트 이미지를 넣어주세요.'}
              </p>
              <p className="text-[11.5px]">
                {activeTab === 'custom'
                  ? '위 [시트 자동분할] 버튼으로 시트를 올리면 자동으로 하나씩 잘라집니다.'
                  : `경로: ${STICKER_PACKS.find((p) => p.id === activeTab)?.src || ''}`}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3">
              {visibleList.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    onSelectSticker && onSelectSticker(st.dataUrl);
                    onClose && onClose();
                  }}
                  className="group relative aspect-square rounded-2xl bg-[#F7F3EC] hover:bg-white border border-[#EAE2D6] hover:border-[#B8523A] hover:shadow-md p-2 flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                >
                  <img
                    src={st.dataUrl}
                    alt="다꾸 스티커"
                    className="max-w-full max-h-full object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.16)] group-hover:scale-110 transition-transform"
                  />
                  {activeTab === 'custom' && (
                    <span
                      onClick={(e) => handleRemoveCustom(e, st.id)}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white hidden group-hover:flex items-center justify-center"
                      title="삭제"
                    >
                      <Trash2 className="w-3 h-3" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}