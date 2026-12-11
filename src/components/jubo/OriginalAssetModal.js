// src/components/jubo/OriginalAssetModal.js
// 원본 HWP(OLE2) / HWPX(ZIP) 내장 이미지·텍스트 자동 추출 + IndexedDB 300DPI 영구 저장소
import React, { useState, useEffect, useRef } from 'react';
import { X, FileUp, FolderUp, Check, RotateCcw, Loader2, Layers, Image as ImageIcon } from 'lucide-react';

const IDB_NAME = 'haesung_jubo_assets_v1';
const IDB_STORE = 'assets';

function openAssetDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAllSavedAssets() {
  try {
    const db = await openAssetDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const out = {};
      const req = tx.objectStore(IDB_STORE).openCursor();
      req.onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          out[cursor.key] = cursor.value;
          cursor.continue();
        } else {
          resolve(out);
        }
      };
      req.onerror = () => resolve({});
    });
  } catch (_) {
    return {};
  }
}

export async function savePersistedAsset(key, dataUrl) {
  try {
    const db = await openAssetDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {}
}

export async function removePersistedAsset(key) {
  try {
    const db = await openAssetDb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (_) {}
}

async function inflateRawBytes(bytes) {
  if (typeof DecompressionStream === 'undefined') return bytes;
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
}

function detectImageMime(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif';
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) return 'image/bmp';
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45) return 'image/webp';
  return null;
}

function bytesToDataUrl(bytes, mime) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(new Blob([bytes], { type: mime }));
  });
}

function measureImageSize(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

// HWPX (ZIP 기반) 파서
async function parseHwpxBuffer(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8');

  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error('올바른 HWPX(ZIP) 구조가 아닙니다.');

  const cdEntries = view.getUint16(eocdOffset + 10, true);
  let pos = view.getUint32(eocdOffset + 16, true);
  const images = [];
  const texts = [];

  for (let i = 0; i < cdEntries; i++) {
    if (pos + 46 > bytes.length || view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    const lower = name.toLowerCase();
    const isBinImg = lower.startsWith('bindata/') || /\.(png|jpe?g|gif|bmp|webp)$/.test(lower);
    const isSectionXml = lower.startsWith('contents/section') && lower.endsWith('.xml');
    if (!isBinImg && !isSectionXml) continue;

    if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) continue;
    const lNameLen = view.getUint16(localOffset + 26, true);
    const lExtraLen = view.getUint16(localOffset + 28, true);
    const rawSlice = bytes.subarray(localOffset + 30 + lNameLen + lExtraLen, localOffset + 30 + lNameLen + lExtraLen + compSize);

    let fileBytes = rawSlice;
    if (method === 8) {
      try { fileBytes = await inflateRawBytes(rawSlice); } catch (_) { continue; }
    }

    if (isBinImg) {
      const mime = detectImageMime(fileBytes);
      if (mime) {
        const dataUrl = await bytesToDataUrl(fileBytes, mime);
        const dim = await measureImageSize(dataUrl);
        if (dim.width > 0) {
          images.push({ name: name.split('/').pop(), dataUrl, width: dim.width, height: dim.height, sizeKB: Math.max(1, Math.round(fileBytes.length / 1024)) });
        }
      }
    } else if (isSectionXml) {
      const cleaned = decoder
        .decode(fileBytes)
        .replace(/<\/hp:p>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
        .replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      if (cleaned) texts.push(cleaned);
    }
  }

  return { fileType: 'HWPX', images, extractedText: texts.join('\n\n') };
}

// HWP v5 (OLE2 Compound Binary File) 파서
async function parseHwpOle2Buffer(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const sectorSize = 1 << view.getUint16(30, true);
  const miniSectorSize = 1 << view.getUint16(32, true);
  const firstDirSector = view.getInt32(48, true);
  const miniCutoff = view.getUint32(56, true);
  const firstMiniFatSector = view.getInt32(60, true);
  const firstDifatSector = view.getInt32(68, true);

  const sectorOffset = (sec) => (sec + 1) * sectorSize;
  const fatSectors = [];
  for (let i = 0; i < 109; i++) {
    const s = view.getInt32(76 + i * 4, true);
    if (s >= 0) fatSectors.push(s);
  }
  let difatSec = firstDifatSector;
  for (let g = 0; difatSec >= 0 && g < 128; g++) {
    const off = sectorOffset(difatSec);
    if (off + sectorSize > bytes.length) break;
    const cnt = sectorSize / 4 - 1;
    for (let i = 0; i < cnt; i++) {
      const s = view.getInt32(off + i * 4, true);
      if (s >= 0) fatSectors.push(s);
    }
    difatSec = view.getInt32(off + cnt * 4, true);
  }

  const fat = [];
  fatSectors.forEach((sec) => {
    const off = sectorOffset(sec);
    if (off + sectorSize <= bytes.length) {
      for (let i = 0; i < sectorSize / 4; i++) fat.push(view.getInt32(off + i * 4, true));
    }
  });

  const readChain = (startSec, sizeLimit) => {
    const chunks = [];
    let cur = startSec, total = 0;
    for (let g = 0; cur >= 0 && cur < fat.length && g < 100000; g++) {
      const off = sectorOffset(cur);
      if (off + sectorSize > bytes.length) break;
      chunks.push(bytes.subarray(off, off + sectorSize));
      total += sectorSize;
      if (sizeLimit && total >= sizeLimit) break;
      cur = fat[cur];
    }
    const out = new Uint8Array(sizeLimit ? Math.min(total, sizeLimit) : total);
    let p = 0;
    for (let i = 0; i < chunks.length; i++) {
      const len = Math.min(chunks[i].length, out.length - p);
      if (len <= 0) break;
      out.set(chunks[i].subarray(0, len), p);
      p += len;
    }
    return out;
  };

  const dirBytes = readChain(firstDirSector);
  const dirView = new DataView(dirBytes.buffer, dirBytes.byteOffset, dirBytes.byteLength);
  const utf16 = new TextDecoder('utf-16le');
  const entries = [];
  for (let off = 0; off + 128 <= dirBytes.length; off += 128) {
    const nameByteLen = dirView.getUint16(off + 64, true);
    const type = dirBytes[off + 66];
    if (type === 0 || nameByteLen < 2 || nameByteLen > 64) continue;
    entries.push({
      name: utf16.decode(dirBytes.subarray(off, off + nameByteLen - 2)),
      type,
      startSec: dirView.getInt32(off + 116, true),
      size: dirView.getUint32(off + 120, true)
    });
  }

  const rootEntry = entries.find((e) => e.type === 5);
  const miniStream = rootEntry && rootEntry.startSec >= 0 ? readChain(rootEntry.startSec, rootEntry.size) : new Uint8Array(0);
  const miniFatBytes = firstMiniFatSector >= 0 ? readChain(firstMiniFatSector) : new Uint8Array(0);
  const miniFatView = new DataView(miniFatBytes.buffer, miniFatBytes.byteOffset, miniFatBytes.byteLength);
  const miniFat = [];
  for (let i = 0; i + 4 <= miniFatBytes.length; i += 4) miniFat.push(miniFatView.getInt32(i, true));

  const readEntryStream = (entry) => {
    if (entry.size === 0 || entry.startSec < 0) return new Uint8Array(0);
    if (entry.size < miniCutoff && miniStream.length > 0) {
      const out = new Uint8Array(entry.size);
      let cur = entry.startSec, p = 0;
      for (let g = 0; cur >= 0 && cur < miniFat.length && p < entry.size && g < 100000; g++) {
        const off = cur * miniSectorSize;
        const len = Math.min(miniSectorSize, entry.size - p, miniStream.length - off);
        if (len <= 0) break;
        out.set(miniStream.subarray(off, off + len), p);
        p += len;
        cur = miniFat[cur];
      }
      return out;
    }
    return readChain(entry.startSec, entry.size);
  };

  let extractedText = '';
  const images = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.type !== 2) continue;
    const lower = e.name.toLowerCase();
    if (lower === 'prvtext') {
      extractedText = utf16.decode(readEntryStream(e)).replace(/\u0000/g, '').trim();
      continue;
    }
    if (/\.(png|jpe?g|gif|bmp|webp)$/.test(lower) || lower.startsWith('bin')) {
      const raw = readEntryStream(e);
      let candidate = raw;
      let mime = detectImageMime(candidate);
      if (!mime) {
        try {
          const inflated = await inflateRawBytes(raw);
          const m2 = detectImageMime(inflated);
          if (m2) { candidate = inflated; mime = m2; }
        } catch (_) {}
      }
      if (mime) {
        const dataUrl = await bytesToDataUrl(candidate, mime);
        const dim = await measureImageSize(dataUrl);
        if (dim.width > 0) {
          images.push({ name: e.name, dataUrl, width: dim.width, height: dim.height, sizeKB: Math.max(1, Math.round(candidate.length / 1024)) });
        }
      }
    }
  }
  return { fileType: 'HWP', images, extractedText };
}

async function parseOriginalHwpOrHwpx(file) {
  const buffer = await file.arrayBuffer();
  const sig = new Uint8Array(buffer, 0, Math.min(8, buffer.byteLength));
  if (sig[0] === 0x50 && sig[1] === 0x4b && sig[2] === 0x03 && sig[3] === 0x04) return parseHwpxBuffer(buffer);
  if (sig[0] === 0xd0 && sig[1] === 0xcf && sig[2] === 0x11 && sig[3] === 0xe0) return parseHwpOle2Buffer(buffer);
  throw new Error('지원하지 않는 파일 형식입니다. .hwp 또는 .hwpx 파일을 선택해 주세요.');
}

export default function OriginalAssetModal({
  open,
  onClose,
  outerBg,
  logoSrc,
  mascotSrc,
  onApplySlot,
  onResetSlot,
  onBatchUploadActivities,
  onToast
}) {
  const [parsing, setParsing] = useState(false);
  const [parseResult, setParseResult] = useState(null);
  const [parseError, setParseError] = useState('');
  const [resInfo, setResInfo] = useState({ outer: null, logo: null, mascot: null });

  const hwpInputRef = useRef(null);
  const outerInputRef = useRef(null);
  const logoInputRef = useRef(null);
  const mascotInputRef = useRef(null);
  const batchInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    Promise.all([measureImageSize(outerBg), measureImageSize(logoSrc), measureImageSize(mascotSrc)]).then(([outer, logo, mascot]) => {
      if (alive) setResInfo({ outer, logo, mascot });
    });
    return () => { alive = false; };
  }, [open, outerBg, logoSrc, mascotSrc]);

  if (!open) return null;

  const handleHwpFile = async (file) => {
    if (!file) return;
    setParsing(true);
    setParseError('');
    setParseResult(null);
    try {
      const result = await parseOriginalHwpOrHwpx(file);
      setParseResult({ ...result, fileName: file.name });
      onToast(
        result.images.length > 0
          ? `${result.fileType} 원본에서 이미지 ${result.images.length}장을 추출했습니다!`
          : `${result.fileType} 분석 완료 (내장 비트맵 이미지 없음)`
      );
    } catch (err) {
      setParseError(err.message || 'HWP 분석 중 오류가 발생했습니다.');
    } finally {
      setParsing(false);
    }
  };

  const handleSingleImageUpload = (file, slotKey, slotLabel) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      await onApplySlot(slotKey, ev.target.result);
      onToast(`${slotLabel} 고화질 원본이 영구 저장되었습니다.`);
    };
    reader.readAsDataURL(file);
  };

  const qualityBadge = (dim, hdThreshold) => {
    if (!dim || !dim.width) return { label: '확인 중', cls: 'bg-slate-100 text-slate-500' };
    return dim.width >= hdThreshold
      ? { label: `${dim.width}×${dim.height} · 300DPI급`, cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' }
      : { label: `${dim.width}×${dim.height} · 표준`, cls: 'bg-amber-50 text-amber-700 border border-amber-200' };
  };

  const slots = [
    { key: 'jubo_outer_master', label: '겉면 원본 마스터 (4·1면)', desc: '표지·어린이 일러스트 배경 (2048×1448 이상 권장)', preview: outerBg, dim: resInfo.outer, hdMin: 1800, ref: outerInputRef },
    { key: 'haesung_official_logo', label: '해성교회 공식 CI 로고', desc: '원본 PNG 또는 SVG (절대 변형 없음)', preview: logoSrc, dim: resInfo.logo, hdMin: 500, ref: logoInputRef },
    { key: 'mascot_sprout', label: '따라쓰기 원본 마스코트', desc: '하나바이블 새싹 캐릭터 원본 PNG/SVG', preview: mascotSrc, dim: resInfo.mascot, hdMin: 260, ref: mascotInputRef }
  ];

  return (
    <div onClick={onClose} className="fixed inset-0 z-[320] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[680px] max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        <div className="shrink-0 px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#EAF4E1] border border-[#C2D7AE] text-[#3F6B22] flex items-center justify-center shrink-0">
              <FolderUp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[13.5px] font-black text-slate-900 truncate">원본 HWP · 고화질 마스터 업로드 센터</h2>
              <p className="text-[10.5px] text-slate-500 truncate">한글(.hwp/.hwpx) 내장 그림 자동 추출 · IndexedDB 300DPI 영구 보관</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-200/70 text-slate-500 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* 1. HWP / HWPX 원본 업로드 */}
          <div className="p-3.5 rounded-xl bg-[#F4F8F0] border border-[#C2D7AE] space-y-2.5">
            <input ref={hwpInputRef} type="file" accept=".hwp,.hwpx" onChange={(e) => { handleHwpFile(e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[12px] font-black text-[#2D5016]">1. 한글 원본 파일 (.hwp / .hwpx) 바로 올리기</div>
                <div className="text-[10.5px] text-slate-600 mt-0.5">원본 문서 안에 내장된 고화질 PNG/JPG 그림과 텍스트를 자동으로 꺼냅니다.</div>
              </div>
              <button type="button" onClick={() => hwpInputRef.current?.click()} disabled={parsing} className="px-3 py-2 rounded-lg bg-[#3F6B22] hover:bg-[#32571A] text-white text-[11.5px] font-black flex items-center gap-1.5 cursor-pointer shrink-0">
                {parsing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileUp className="w-3.5 h-3.5" />}
                {parsing ? '원본 분석 중...' : 'HWP / HWPX 선택'}
              </button>
            </div>

            {parseError && <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold">{parseError}</div>}

            {parseResult && (
              <div className="p-3 rounded-xl bg-white border border-[#C2D7AE] space-y-3">
                <div className="text-[11px] font-black text-slate-700">
                  추출 완료: {parseResult.fileName} ({parseResult.fileType}) — 원본 이미지 {parseResult.images.length}장
                </div>
                {parseResult.images.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[240px] overflow-y-auto pr-1">
                    {parseResult.images.map((img, idx) => (
                      <div key={idx} className="p-2 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                        <div className="flex items-center gap-2">
                          <img src={img.dataUrl} alt={img.name} className="w-14 h-14 rounded-lg object-contain bg-white border border-slate-200 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-black text-slate-800 truncate">{img.name}</div>
                            <div className="text-[10px] font-mono text-emerald-700 font-bold">{img.width}×{img.height}px ({img.sizeKB}KB)</div>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {[
                            { k: 'jubo_outer_master', t: '겉면 적용' },
                            { k: 'haesung_official_logo', t: '로고 적용' },
                            { k: 'mascot_sprout', t: '마스코트' }
                          ].map((btn) => (
                            <button
                              key={btn.k}
                              type="button"
                              onClick={async () => { await onApplySlot(btn.k, img.dataUrl); onToast(`[${img.name}] → ${btn.t} 완료!`); }}
                              className="py-1 px-1.5 rounded-md bg-white hover:bg-[#3F6B22] hover:text-white border border-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer transition-colors"
                            >
                              {btn.t}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-600 bg-amber-50 border border-amber-200 rounded-lg p-2.5 leading-relaxed">
                    그림이 한글 전용 벡터(WMF/EMF) 또는 암호화 형식입니다. 한글에서 <b>[다른 이름으로 저장 → HWPX]</b> 또는 <b>[그림으로 저장(PNG 300DPI)]</b> 후 아래 슬롯에 올려주세요.
                  </div>
                )}

                {parseResult.extractedText && (
                  <textarea readOnly rows={3} value={parseResult.extractedText} className="w-full p-2 rounded-lg text-[10.5px] bg-slate-50 border border-slate-200 text-slate-700 resize-none" />
                )}
              </div>
            )}
          </div>

          {/* 2. 3개 핵심 고화질 슬롯 */}
          <div className="space-y-2">
            <div className="text-[12px] font-black text-slate-800 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#3F6B22]" />
              <span>2. 핵심 원본 이미지 고화질 교체 (300DPI 인쇄용)</span>
            </div>
            {slots.map((s) => {
              const badge = qualityBadge(s.dim, s.hdMin);
              return (
                <div key={s.key} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <input ref={s.ref} type="file" accept="image/*,.svg" onChange={(e) => { handleSingleImageUpload(e.target.files?.[0], s.key, s.label); e.target.value = ''; }} className="hidden" />
                  <div className="w-16 h-12 rounded-lg bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {s.preview ? <img src={s.preview} alt={s.label} className="w-full h-full object-contain" /> : <ImageIcon className="w-4 h-4 text-slate-300" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11.5px] font-black text-slate-800">{s.label}</span>
                      <span className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-bold ${badge.cls}`}>{badge.label}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 truncate">{s.desc}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => s.ref.current?.click()} className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#3F6B22] hover:text-white border border-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer">교체</button>
                    <button type="button" onClick={() => onResetSlot(s.key, s.label)} className="p-1.5 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 text-slate-500 hover:text-rose-600 cursor-pointer" title="기본 원본으로 복원">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3. 활동지 그림팩 일괄 업로드 */}
          <div className="p-3 rounded-xl bg-white border border-dashed border-slate-300 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11.5px] font-black text-slate-800">3. 활동지 고화질 그림팩 일괄 불러오기</div>
              <div className="text-[10px] text-slate-500">미로·숨은그림·틀린그림·색칠·보드·빙고 PNG를 한꺼번에 선택하세요.</div>
            </div>
            <input ref={batchInputRef} type="file" accept="image/*" multiple onChange={(e) => { onBatchUploadActivities(e.target.files); e.target.value = ''; }} className="hidden" />
            <button type="button" onClick={() => batchInputRef.current?.click()} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0">
              <Check className="w-3.5 h-3.5" /> 여러 장 선택
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}