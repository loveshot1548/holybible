/* eslint-disable no-restricted-globals */
// public/tinyasr-worker.js
// QT Diary / 예배노트 — TinyASR (Apache-2.0, dkaraush/tinyasr) 오프라인 WebAssembly STT Worker
// - CRA(Webpack 5) 번들 충돌 없이 public/models/tinyasr/ 로컬 파일 자동 로드
// - IndexedDB 영구 캐시 + 네이티브 DecompressionStream('gzip') 압축 해제
// - 실시간 스트리밍(beam=1 안정화) + 녹음 파일 고속 받아쓰기(앞 1.0초 무음 자동 패딩)

const MODEL_BASE_DEFAULT = '/models/tinyasr/';
const IDB_NAME = 'GtcTinyAsrCacheDB';
const IDB_STORE = 'buffers';
const SAMPLE_RATE = 16000;

let state = {
  ready: false,
  loading: false,
  baseUrl: MODEL_BASE_DEFAULT,
  manifest: null,
  backendKind: null, // 'c_abi' | 'bindgen'
  wasmMod: null,
  wasmMemory: null,
  asrHandle: 0,
  vadHandle: 0,
  parHandle: 0,
  sessionHandle: 0,
  sessionActive: false,
  lastPartial: '',
  audioChunksBuffer: []
};

function post(type, payload = {}) {
  self.postMessage({ type, ...payload });
}

// =====================================================================
// IndexedDB 캐시 (압축 해제된 모델 버퍼 보관 -> 2회차부터 1초 이내 즉시 로드)
// =====================================================================
function openCacheDb() {
  return new Promise((resolve, reject) => {
    if (!self.indexedDB) return reject(new Error('No IndexedDB'));
    const req = self.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  try {
    const db = await openCacheDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (_) {
    return null;
  }
}

async function idbSet(key, val) {
  try {
    const db = await openCacheDb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (_) {}
}

// =====================================================================
// Fetch + 진행률 + Gzip 자동 해제 (DecompressionStream)
// =====================================================================
async function fetchWithProgress(url, label, pctStart, pctEnd) {
  const res = await fetch(url, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
  const ctype = (res.headers.get('content-type') || '').toLowerCase();
  if (ctype.includes('text/html')) {
    throw new Error(`모델 파일이 존재하지 않습니다 (HTML 응답): ${url}`);
  }

  const total = Number(res.headers.get('content-length') || 0);
  if (!res.body || !total) {
    const buf = new Uint8Array(await res.arrayBuffer());
    post('PROGRESS', { stage: label, pct: pctEnd });
    return buf;
  }

  const reader = res.body.getReader();
  const chunks = [];
  let loaded = 0;
  let lastReport = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    const now = Date.now();
    if (now - lastReport > 120) {
      lastReport = now;
      const ratio = Math.min(1, loaded / total);
      post('PROGRESS', {
        stage: label,
        pct: Math.round(pctStart + (pctEnd - pctStart) * ratio),
        loadedMb: Number((loaded / (1024 * 1024)).toFixed(1)),
        totalMb: Number((total / (1024 * 1024)).toFixed(1))
      });
    }
  }
  const merged = new Uint8Array(loaded);
  let offset = 0;
  for (const ch of chunks) {
    merged.set(ch, offset);
    offset += ch.byteLength;
  }
  post('PROGRESS', { stage: label, pct: pctEnd });
  return merged;
}

async function gunzipIfNeeded(u8, filename) {
  const isGzipMagic = u8.byteLength >= 2 && u8[0] === 0x1f && u8[1] === 0x8b;
  if (!isGzipMagic && !String(filename || '').endsWith('.gz')) {
    return u8;
  }
  if (typeof DecompressionStream !== 'function') {
    throw new Error('이 브라우저는 Gzip 압축 해제(DecompressionStream)를 지원하지 않습니다. 최신 Chrome/Safari/Edge를 사용해 주세요.');
  }
  const ds = new DecompressionStream('gzip');
  const stream = new Blob([u8]).stream().pipeThrough(ds);
  const ab = await new Response(stream).arrayBuffer();
  return new Uint8Array(ab);
}

async function loadCachedBinary(baseUrl, filename, shaPrefix, label, pctStart, pctEnd) {
  if (!filename) return null;
  const cacheKey = `tinyasr_v1::${filename}::${shaPrefix || 'local'}`;
  const cached = await idbGet(cacheKey);
  if (cached && cached.byteLength > 1024) {
    post('PROGRESS', { stage: `${label} (캐시 로드)`, pct: pctEnd });
    return new Uint8Array(cached);
  }
  const raw = await fetchWithProgress(`${baseUrl}${filename}`, label, pctStart, pctEnd - 4);
  post('PROGRESS', { stage: `${label} 압축 해제 중...`, pct: pctEnd - 2 });
  const unpacked = await gunzipIfNeeded(raw, filename);
  await idbSet(cacheKey, unpacked.buffer);
  post('PROGRESS', { stage: `${label} 준비 완료`, pct: pctEnd });
  return unpacked;
}

// =====================================================================
// WASM 메모리 헬퍼 (C-ABI / Emscripten 호환)
// =====================================================================
function getExports() {
  const m = state.wasmMod;
  if (!m) return null;
  return m.exports || m;
}

function getMemU8() {
  const exp = getExports();
  if (state.wasmMemory) return new Uint8Array(state.wasmMemory.buffer);
  if (exp?.memory) return new Uint8Array(exp.memory.buffer);
  if (state.wasmMod?.HEAPU8) return state.wasmMod.HEAPU8;
  return null;
}

function getMemF32() {
  const exp = getExports();
  if (state.wasmMemory) return new Float32Array(state.wasmMemory.buffer);
  if (exp?.memory) return new Float32Array(exp.memory.buffer);
  if (state.wasmMod?.HEAPF32) return state.wasmMod.HEAPF32;
  return null;
}

function wasmAlloc(byteLen) {
  const exp = getExports();
  const fn = exp?.tinyasr_malloc || exp?.malloc || exp?._malloc || exp?.alloc;
  if (typeof fn !== 'function') throw new Error('WASM 메모리 할당 함수(malloc)를 찾을 수 없습니다.');
  return fn(byteLen);
}

function wasmFree(ptr) {
  if (!ptr) return;
  const exp = getExports();
  const fn = exp?.tinyasr_free_buf || exp?.free || exp?._free || exp?.dealloc;
  if (typeof fn === 'function') {
    try { fn(ptr); } catch (_) {}
  }
}

function readCString(ptr) {
  if (!ptr) return '';
  const mem = getMemU8();
  if (!mem) return '';
  let end = ptr;
  while (end < mem.length && mem[end] !== 0) end += 1;
  return new TextDecoder('utf-8').decode(mem.subarray(ptr, end));
}

function copyBytesToWasm(u8) {
  const ptr = wasmAlloc(u8.byteLength);
  const mem = getMemU8();
  mem.set(u8, ptr);
  return ptr;
}

function copyFloat32ToWasm(f32) {
  const ptr = wasmAlloc(f32.byteLength);
  const mem = getMemF32();
  mem.set(f32, ptr >> 2);
  return ptr;
}

// =====================================================================
// TinyASR 런타임 초기화 (JS 글루 우선 -> 순수 C-ABI WASM 폴백)
// =====================================================================
async function instantiateTinyAsr(baseUrl, manifest) {
  const files = manifest?.files || {};
  const wasmUrl = files.wasmFile ? `${baseUrl}${files.wasmFile}` : null;
  const glueUrl = files.glueJsFile ? `${baseUrl}${files.glueJsFile}` : null;

  if (!wasmUrl) {
    throw new Error('bundle_manifest.json에 wasmFile 항목이 없습니다.');
  }

  // 1) 공식 JS 글루(Emscripten 또는 wasm-bindgen)가 있는 경우 로드 시도
  if (glueUrl) {
    try {
      const jsRes = await fetch(glueUrl, { cache: 'force-cache' });
      const jsText = await jsRes.text();
      const isEsm = /\bexport\s+(?:default|function|class|const|async)\b/.test(jsText);

      if (isEsm) {
        const mod = await import(/* webpackIgnore: true */ glueUrl);
        if (typeof mod.default === 'function') {
          const instance = await mod.default(wasmUrl);
          state.wasmMod = { ...mod, ...(instance || {}) };
          state.wasmMemory = instance?.memory || mod.memory || null;
          state.backendKind = typeof mod.TinyAsr === 'function' || typeof mod.Recognizer === 'function' ? 'bindgen' : 'c_abi';
          return;
        }
      } else {
        self.importScripts(glueUrl);
        const factory = self.createTinyAsrModule || self.TinyASRModule || self.TinyAsrModule || self.Module;
        if (typeof factory === 'function') {
          const mod = await factory({ locateFile: (p) => `${baseUrl}${p}` });
          state.wasmMod = mod;
          state.wasmMemory = mod.wasmMemory || mod.memory || null;
          state.backendKind = 'c_abi';
          return;
        }
      }
    } catch (glueErr) {
      // 글루 로드 실패 시 순수 WebAssembly 직접 인스턴스화로 폴백
      console.warn('[tinyasr-worker] JS 글루 로드 폴백:', glueErr?.message || glueErr);
    }
  }

  // 2) 순수 WebAssembly 스트리밍 인스턴스화 (WASI 최소 shim 포함)
  const wasmBytes = await fetchWithProgress(wasmUrl, 'TinyASR WebAssembly 로드', 5, 22);
  const wasiShim = {
    env: {
      emscripten_notify_memory_growth: () => {},
      abort: () => { throw new Error('TinyASR WASM abort'); },
      console_log: (ptr) => console.log('[tinyasr]', readCString(ptr))
    },
    wasi_snapshot_preview1: {
      fd_write: () => 0,
      fd_close: () => 0,
      fd_seek: () => 0,
      proc_exit: () => {},
      clock_time_get: () => 0,
      random_get: (ptr, len) => {
        const mem = getMemU8();
        if (mem && self.crypto) self.crypto.getRandomValues(mem.subarray(ptr, ptr + len));
        return 0;
      }
    }
  };
  const { instance } = await WebAssembly.instantiate(wasmBytes, wasiShim);
  state.wasmMod = instance;
  state.wasmMemory = instance.exports?.memory || null;
  state.backendKind = 'c_abi';
}

async function initEngine(baseUrl = MODEL_BASE_DEFAULT) {
  if (state.ready) {
    post('READY', { manifest: state.manifest, backendKind: state.backendKind });
    return;
  }
  if (state.loading) return;
  state.loading = true;
  state.baseUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

  try {
    post('PROGRESS', { stage: '로컬 TinyASR 매니페스트 확인 중...', pct: 3 });
    const mfRes = await fetch(`${state.baseUrl}bundle_manifest.json`, { cache: 'no-store' });
    const mfType = (mfRes.headers.get('content-type') || '').toLowerCase();
    if (!mfRes.ok || mfType.includes('text/html')) {
      state.loading = false;
      post('MODEL_MISSING', {
        message: 'public/models/tinyasr/ 에 한국어 모델 파일이 아직 설치되지 않았습니다. scripts/download_tinyasr_ko.bat (또는 python scripts/download_tinyasr_ko.py)을 1회 실행해 주세요.'
      });
      return;
    }

    const manifest = await mfRes.json();
    if (!manifest?.ready || !manifest?.files?.koModel || !manifest?.files?.wasmFile) {
      state.loading = false;
      post('MODEL_MISSING', {
        message: 'TinyASR 한국어 모델 또는 WASM 파일이 누락되었습니다. python scripts/download_tinyasr_ko.py --force 를 실행해 주세요.'
      });
      return;
    }
    state.manifest = manifest;

    await instantiateTinyAsr(state.baseUrl, manifest);

    const hashes = manifest.sha256Prefix || {};
    const koBuf = await loadCachedBinary(state.baseUrl, manifest.files.koModel, hashes.koModel, '한국어 INT4 모델 (36MB)', 22, 80);
    const vadBuf = manifest.files.vadModel
      ? await loadCachedBinary(state.baseUrl, manifest.files.vadModel, hashes.vadModel, 'Silero VAD 감지기', 80, 92)
      : null;
    const parBuf = manifest.files.tinyparModel
      ? await loadCachedBinary(state.baseUrl, manifest.files.tinyparModel, hashes.tinyparModel, 'TinyPar 문단 분리', 92, 97)
      : null;

    post('PROGRESS', { stage: 'TinyASR 모델 메모리 마운트 중...', pct: 98 });

    const exp = getExports();
    if (state.backendKind === 'bindgen' && typeof exp.TinyAsr === 'function') {
      state.asrHandle = new exp.TinyAsr(koBuf, vadBuf || undefined, parBuf || undefined);
    } else if (typeof exp?.tinyasr_load === 'function') {
      const koPtr = copyBytesToWasm(koBuf);
      state.asrHandle = exp.tinyasr_load(koPtr, koBuf.byteLength);
      wasmFree(koPtr);
      if (!state.asrHandle) throw new Error('tinyasr_load() 모델 초기화에 실패했습니다.');

      if (vadBuf && typeof exp.tinyasr_vad_load === 'function') {
        const vadPtr = copyBytesToWasm(vadBuf);
        state.vadHandle = exp.tinyasr_vad_load(vadPtr, vadBuf.byteLength);
        wasmFree(vadPtr);
      }
      if (parBuf && typeof exp.tinyasr_par_load === 'function') {
        const parPtr = copyBytesToWasm(parBuf);
        state.parHandle = exp.tinyasr_par_load(parPtr, parBuf.byteLength);
        wasmFree(parPtr);
      }
    } else {
      throw new Error('WASM 모듈에서 지원되는 TinyASR 내보내기 함수를 찾지 못했습니다.');
    }

    state.ready = true;
    state.loading = false;
    post('PROGRESS', { stage: 'TinyASR 한국어 오프라인 엔진 준비 완료', pct: 100 });
    post('READY', { manifest, backendKind: state.backendKind });
  } catch (err) {
    state.loading = false;
    post('ERROR', { message: err?.message || 'TinyASR 오프라인 엔진 초기화 실패' });
  }
}

// =====================================================================
// 실시간 스트리밍 세션 (beam=1 안정화 · commit / partial / replace 지원)
// =====================================================================
function startSession() {
  if (!state.ready) return post('ERROR', { message: 'TinyASR 엔진이 아직 초기화되지 않았습니다.' });
  endSession(true);

  const exp = getExports();
  state.lastPartial = '';
  state.audioChunksBuffer = [];

  try {
    if (state.backendKind === 'bindgen' && state.asrHandle && typeof state.asrHandle.startSession === 'function') {
      state.sessionHandle = state.asrHandle.startSession({ beamSize: 1 });
      state.sessionActive = true;
      post('SESSION_STARTED');
      return;
    }

    if (typeof exp?.tinyasr_session_new === 'function') {
      // beam=1 권장 (장시간 연속 설교에서 beam=4 드롭 방지)
      state.sessionHandle = exp.tinyasr_session_new(state.asrHandle, state.vadHandle || 0, 1);
      state.sessionActive = Boolean(state.sessionHandle);
      post('SESSION_STARTED');
      return;
    }

    // 세션 API가 없고 단발 transcribe만 있는 빌드 -> 2.8초 슬라이딩 버퍼 모드
    state.sessionActive = true;
    post('SESSION_STARTED');
  } catch (err) {
    post('ERROR', { message: `스트리밍 세션 시작 오류: ${err?.message || err}` });
  }
}

function pushAudioChunk(float32Pcm) {
  if (!state.ready || !state.sessionActive || !float32Pcm || !float32Pcm.length) return;
  const exp = getExports();

  try {
    if (state.backendKind === 'bindgen' && state.sessionHandle && typeof state.sessionHandle.pushAudio === 'function') {
      const ev = state.sessionHandle.pushAudio(float32Pcm);
      if (ev) {
        if (ev.commit) post('COMMIT', { text: String(ev.commit).trim() });
        if (ev.replace) post('REPLACE', { text: String(ev.replace).trim() });
        if (typeof ev.partial === 'string' && ev.partial !== state.lastPartial) {
          state.lastPartial = ev.partial;
          post('PARTIAL', { text: ev.partial.trim() });
        }
      }
      return;
    }

    if (state.sessionHandle && typeof exp?.tinyasr_session_push === 'function') {
      const ptr = copyFloat32ToWasm(float32Pcm);
      const resPtr = exp.tinyasr_session_push(state.sessionHandle, ptr, float32Pcm.length);
      wasmFree(ptr);
      if (resPtr) {
        const raw = readCString(resPtr);
        if (typeof exp.tinyasr_string_free === 'function') exp.tinyasr_string_free(resPtr);
        else wasmFree(resPtr);
        emitParsedEvent(raw);
      }
      return;
    }

    // 단발 파일/버퍼 추론 폴백: 2.8초(44,800 샘플) 누적 시 자동 커밋
    state.audioChunksBuffer.push(float32Pcm);
    const totalLen = state.audioChunksBuffer.reduce((s, a) => s + a.length, 0);
    if (totalLen >= SAMPLE_RATE * 2.8) {
      const merged = mergeFloat32(state.audioChunksBuffer, totalLen);
      state.audioChunksBuffer = [];
      const txt = runSingleInference(merged, true);
      if (txt) post('COMMIT', { text: txt });
    }
  } catch (err) {
    post('ERROR', { message: `오디오 추론 오류: ${err?.message || err}` });
  }
}

function endSession(silent = false) {
  if (!state.sessionActive) return;
  const exp = getExports();
  try {
    if (state.backendKind === 'bindgen' && state.sessionHandle) {
      const tail = typeof state.sessionHandle.finish === 'function' ? state.sessionHandle.finish() : null;
      if (!silent && tail) {
        const txt = typeof tail === 'string' ? tail : (tail.commit || tail.text || '');
        if (txt && txt.trim()) post('COMMIT', { text: txt.trim() });
      }
      if (typeof state.sessionHandle.free === 'function') state.sessionHandle.free();
      state.sessionHandle = 0;
    } else if (state.sessionHandle && typeof exp?.tinyasr_session_finish === 'function') {
      const resPtr = exp.tinyasr_session_finish(state.sessionHandle);
      if (!silent && resPtr) {
        const raw = readCString(resPtr);
        if (typeof exp.tinyasr_string_free === 'function') exp.tinyasr_string_free(resPtr);
        else wasmFree(resPtr);
        emitParsedEvent(raw, true);
      }
      if (typeof exp.tinyasr_session_free === 'function') exp.tinyasr_session_free(state.sessionHandle);
      state.sessionHandle = 0;
    } else if (!silent && state.audioChunksBuffer.length > 0) {
      const totalLen = state.audioChunksBuffer.reduce((s, a) => s + a.length, 0);
      if (totalLen > SAMPLE_RATE * 0.35) {
        const merged = mergeFloat32(state.audioChunksBuffer, totalLen);
        const txt = runSingleInference(merged, true);
        if (txt) post('COMMIT', { text: txt });
      }
      state.audioChunksBuffer = [];
    }
  } catch (_) {}
  state.sessionActive = false;
  state.lastPartial = '';
  if (!silent) post('SESSION_ENDED');
}

// =====================================================================
// 설교 녹음 파일(MP3/M4A/WAV) 고속 일괄 받아쓰기 (앞 1.0초 무음 자동 패딩!)
// =====================================================================
function transcribeAudioBuffer(float32Pcm, fileName = '') {
  if (!state.ready) return post('ERROR', { message: 'TinyASR 엔진이 준비되지 않았습니다.' });
  try {
    // 앞부분 무음 1.0초 패딩 (TinyASR 첫 단어 잘림 방지)
    const padSamples = SAMPLE_RATE;
    const padded = new Float32Array(padSamples + float32Pcm.length);
    padded.set(float32Pcm, padSamples);

    const exp = getExports();
    // 1) 네이티브 파일 API가 있으면 한 번에 처리
    if (state.backendKind === 'bindgen' && state.asrHandle && typeof state.asrHandle.transcribeFile === 'function') {
      post('FILE_PROGRESS', { pct: 30, fileName });
      const text = state.asrHandle.transcribeFile(padded);
      post('FILE_PROGRESS', { pct: 100, fileName });
      post('FILE_DONE', { text: String(text || '').trim(), fileName });
      return;
    }
    if (typeof exp?.tinyasr_file_transcribe === 'function') {
      post('FILE_PROGRESS', { pct: 25, fileName });
      const ptr = copyFloat32ToWasm(padded);
      const resPtr = exp.tinyasr_file_transcribe(state.asrHandle, state.vadHandle || 0, ptr, padded.length);
      wasmFree(ptr);
      let out = '';
      if (resPtr) {
        out = readCString(resPtr);
        if (typeof exp.tinyasr_string_free === 'function') exp.tinyasr_string_free(resPtr);
        else wasmFree(resPtr);
      }
      post('FILE_PROGRESS', { pct: 100, fileName });
      post('FILE_DONE', { text: out.trim(), fileName });
      return;
    }

    // 2) 청크 분할(25초 단위) 고속 처리 + 실시간 진행률 보고
    const chunkSamples = SAMPLE_RATE * 25;
    const parts = [];
    const totalChunks = Math.max(1, Math.ceil(padded.length / chunkSamples));
    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSamples;
      const slice = padded.subarray(start, Math.min(padded.length, start + chunkSamples));
      const txt = runSingleInference(slice, false);
      if (txt) parts.push(txt);
      post('FILE_PROGRESS', { pct: Math.round(((i + 1) / totalChunks) * 100), fileName });
    }
    post('FILE_DONE', { text: parts.join('\n\n').trim(), fileName });
  } catch (err) {
    post('ERROR', { message: `오디오 파일 변환 오류: ${err?.message || err}` });
  }
}

function runSingleInference(float32Pcm, addPad = false) {
  const exp = getExports();
  let buf = float32Pcm;
  if (addPad) {
    const pad = new Float32Array(Math.floor(SAMPLE_RATE * 0.4) + float32Pcm.length);
    pad.set(float32Pcm, Math.floor(SAMPLE_RATE * 0.4));
    buf = pad;
  }
  if (state.backendKind === 'bindgen' && state.asrHandle && typeof state.asrHandle.transcribe === 'function') {
    return String(state.asrHandle.transcribe(buf) || '').trim();
  }
  const fn = exp?.tinyasr_transcribe || exp?.tinyasr_recognize;
  if (typeof fn === 'function') {
    const ptr = copyFloat32ToWasm(buf);
    const resPtr = fn(state.asrHandle, ptr, buf.length);
    wasmFree(ptr);
    if (!resPtr) return '';
    const txt = readCString(resPtr);
    if (typeof exp.tinyasr_string_free === 'function') exp.tinyasr_string_free(resPtr);
    else wasmFree(resPtr);
    return txt.trim();
  }
  return '';
}

function emitParsedEvent(raw, forceCommit = false) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return;
  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed);
      if (obj.commit) post('COMMIT', { text: String(obj.commit).trim() });
      if (obj.replace) post('REPLACE', { text: String(obj.replace).trim() });
      if (typeof obj.partial === 'string') {
        state.lastPartial = obj.partial;
        post('PARTIAL', { text: obj.partial.trim() });
      }
      if (forceCommit && obj.text) post('COMMIT', { text: String(obj.text).trim() });
      return;
    } catch (_) {}
  }
  if (forceCommit) post('COMMIT', { text: trimmed });
  else post('PARTIAL', { text: trimmed });
}

function mergeFloat32(chunks, totalLen) {
  const out = new Float32Array(totalLen);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

self.onmessage = async (e) => {
  const msg = e.data || {};
  switch (msg.type) {
    case 'INIT':
      await initEngine(msg.baseUrl || MODEL_BASE_DEFAULT);
      break;
    case 'START_SESSION':
      startSession();
      break;
    case 'PUSH_AUDIO':
      if (msg.pcm) pushAudioChunk(msg.pcm instanceof Float32Array ? msg.pcm : new Float32Array(msg.pcm));
      break;
    case 'END_SESSION':
      endSession(false);
      break;
    case 'TRANSCRIBE_FILE':
      if (msg.pcm) {
        transcribeAudioBuffer(
          msg.pcm instanceof Float32Array ? msg.pcm : new Float32Array(msg.pcm),
          msg.fileName || ''
        );
      }
      break;
    default:
      break;
  }
};
