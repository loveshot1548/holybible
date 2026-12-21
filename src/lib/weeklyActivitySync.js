// src/lib/weeklyActivitySync.js
// 해성유치부 주간 활동내역 사진 앨범 · 클라우드 동기화 · PC 고정 폴더 영구 매핑 백업 엔진
// - Supabase Storage (haesung_media) + 전용 테이블(haesung_weekly_activity_photos)
//   (전용 테이블 미생성 환경에서도 즉시 100% 동작하도록 haesung_mobile_invites 자동 폴백 + Realtime 지원)
// - PC 고정 폴더 영구 매핑: File System Access API + IndexedDB DirectoryHandle 저장
// - 학부모 알림장(HaesungParentReport) 주차·반별 자동 연동 브로드캐스트
import { supabase } from './supabase';

export const WEEKLY_ALBUM_LOCAL_KEY = 'haesung_weekly_activity_photos_v1';
export const WEEKLY_ALBUM_EVENT = 'haesung:weekly-activity-updated';
export const PC_SYNCED_IDS_KEY = 'haesung_weekly_pc_synced_ids_v1';
export const PC_FOLDER_PREFS_KEY = 'haesung_weekly_pc_folder_prefs_v1';
const FALLBACK_CLOUD_SLUG = 'haesung_weekly_activity_album_v1';
const TABLE_NAME = 'haesung_weekly_activity_photos';
const STORAGE_BUCKET = 'haesung_media';

const PC_IDB_NAME = 'haesung_weekly_pc_sync_db_v1';
const PC_IDB_STORE = 'handles';
const PC_HANDLE_KEY = 'pc_sync_root_dir';

// ---------------------------------------------------------------------
// 1. 주일(주차) 계산 및 안전한 파일명 유틸
// ---------------------------------------------------------------------
export function getLocalIsoDate(dt = new Date()) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// 입력 날짜가 속한 주의 주일(일요일) ISO 날짜 반환 (월~토 → 직전 주일 / 일 → 해당 일요일)
export function getSundayOfWeek(dateInput) {
  let dt;
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateInput)) {
    const [y, m, d] = dateInput.slice(0, 10).split('-').map(Number);
    dt = new Date(y, m - 1, d);
  } else if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
    dt = new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
  } else {
    const now = new Date();
    dt = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  const day = dt.getDay(); // 0=일
  dt.setDate(dt.getDate() - day);
  return getLocalIsoDate(dt);
}

// 직전 주일 ~ 다음 주일 선택용 최근 주일 목록 생성
export function getRecentSundays(count = 12) {
  const baseStr = getSundayOfWeek(new Date());
  const [y, m, d] = baseStr.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const out = [];
  // 다음 주일 1개 + 이번 주일 + 과거 주일들
  for (let i = -1; i < count - 1; i++) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i * 7);
    const iso = getLocalIsoDate(dt);
    const label = `${dt.getFullYear()}.${String(dt.getMonth() + 1).padStart(2, '0')}.${String(dt.getDate()).padStart(2, '0')} (주일)`;
    out.push({ iso, label, isCurrent: i === 0 });
  }
  return out;
}

export function sanitizeFsName(name, fallback = 'item') {
  const clean = String(name || '')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .trim();
  return clean || fallback;
}

export function formatWeekLabel(weekIso) {
  if (!weekIso || !/^\d{4}-\d{2}-\d{2}/.test(weekIso)) return String(weekIso || '미지정');
  const [y, m, d] = weekIso.slice(0, 10).split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 주일`;
}

// ---------------------------------------------------------------------
// 2. 로컬 캐시 & 크로스 화면 실시간 이벤트 브로드캐스트
// ---------------------------------------------------------------------
export function readLocalWeeklyPhotos() {
  try {
    const raw = localStorage.getItem(WEEKLY_ALBUM_LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

export function writeLocalWeeklyPhotos(list, options = {}) {
  const { emitEvent = true, source = 'local' } = options || {};
  const arr = Array.isArray(list) ? list : [];
  const nextJson = JSON.stringify(arr);
  let changed = true;
  try {
    const prevJson = localStorage.getItem(WEEKLY_ALBUM_LOCAL_KEY);
    changed = prevJson !== nextJson;
    if (changed) {
      localStorage.setItem(WEEKLY_ALBUM_LOCAL_KEY, nextJson);
    }
  } catch (_) {
    // base64 폴백 항목이 많아 용량 초과 시 클라우드 URL 항목 우선 유지
    try {
      const trimmed = arr.filter((p) => !String(p.image_url || '').startsWith('data:')).concat(
        arr.filter((p) => String(p.image_url || '').startsWith('data:')).slice(0, 12)
      );
      const trimmedJson = JSON.stringify(trimmed);
      changed = localStorage.getItem(WEEKLY_ALBUM_LOCAL_KEY) !== trimmedJson;
      if (changed) {
        localStorage.setItem(WEEKLY_ALBUM_LOCAL_KEY, trimmedJson);
      }
    } catch (__) {}
  }
  if (emitEvent && changed) {
    try {
      window.dispatchEvent(new CustomEvent(WEEKLY_ALBUM_EVENT, { detail: { count: arr.length, source, ts: Date.now() } }));
    } catch (_) {}
  }
}

export function normalizeWeeklyPhoto(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const weekDate = getSundayOfWeek(raw.week_date || raw.weekDate || raw.created_at || new Date());
  return {
    id: String(raw.id || `wap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
    week_date: weekDate,
    class_name: String(raw.class_name || raw.className || '유치부 전체').trim() || '유치부 전체',
    uploader_name: String(raw.uploader_name || raw.uploaderName || '교사').trim() || '교사',
    uploader_role: String(raw.uploader_role || raw.uploaderRole || '').trim(),
    caption: String(raw.caption || '').trim(),
    image_url: String(raw.image_url || raw.url || '').trim(),
    storage_path: String(raw.storage_path || raw.storagePath || '').trim(),
    file_name: String(raw.file_name || raw.fileName || '').trim(),
    include_in_parent_notice: raw.include_in_parent_notice !== false && raw.includeInParentNotice !== false,
    created_at: raw.created_at || raw.createdAt || new Date().toISOString()
  };
}

function mergePhotoLists(primary = [], secondary = []) {
  const map = new Map();
  [...primary, ...secondary].forEach((item) => {
    const norm = normalizeWeeklyPhoto(item);
    if (!norm || !norm.image_url) return;
    if (!map.has(norm.id)) map.set(norm.id, norm);
  });
  return Array.from(map.values()).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

// ---------------------------------------------------------------------
// 3. 이미지 리사이즈/EXIF 회전 보정 (모바일 촬영 사진 고화질 최적화)
// ---------------------------------------------------------------------
export function processPhotoForUpload(file, maxSide = 1600, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('사진 파일을 읽을 수 없습니다.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('이미지 디코딩에 실패했습니다.'));
      img.onload = () => {
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, dataUrl, width: w, height: h });
            } else {
              // toBlob 실패 시 dataUrl → Blob 변환
              fetch(dataUrl)
                .then((r) => r.blob())
                .then((b) => resolve({ blob: b, dataUrl, width: w, height: h }))
                .catch(() => resolve({ blob: file, dataUrl, width: w, height: h }));
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

// ---------------------------------------------------------------------
// 4. Supabase 클라우드 동기화 (전용 테이블 우선 + 기존 invites 테이블 무중단 폴백)
// ---------------------------------------------------------------------
let tableMissingCache = false;

function isTableMissingError(err) {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '').toLowerCase();
  return code === '42P01' || code === 'PGRST205' || msg.includes('does not exist') || msg.includes('could not find the table');
}

async function loadFallbackCloudPhotos() {
  if (!supabase) return [];
  try {
    const { data } = await supabase
      .from('haesung_mobile_invites')
      .select('config_json')
      .eq('slug', FALLBACK_CLOUD_SLUG)
      .maybeSingle();
    const arr = data?.config_json?.photos;
    return Array.isArray(arr) ? arr.map(normalizeWeeklyPhoto).filter(Boolean) : [];
  } catch (_) {
    return [];
  }
}

async function saveFallbackCloudPhotos(photos) {
  if (!supabase) return false;
  try {
    // base64가 과도하게 크지 않도록 최신 150장 유지
    const payloadPhotos = photos.slice(0, 150);
    const { error } = await supabase.from('haesung_mobile_invites').upsert(
      {
        slug: FALLBACK_CLOUD_SLUG,
        title: '해성유치부 주간 활동내역 클라우드 앨범',
        config_json: { version: 1, updatedAt: new Date().toISOString(), photos: payloadPhotos },
        published: true,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'slug' }
    );
    return !error;
  } catch (_) {
    return false;
  }
}

// 중복 호출·무한루프 원천 차단용 In-Flight 공유 + 10초 쿨다운 캐시
let inFlightWeeklyFetch = null;
let lastWeeklyFetchAt = 0;
let lastWeeklyFetchResult = null;
const WEEKLY_FETCH_COOLDOWN_MS = 10000;

export async function fetchWeeklyActivityPhotos(options = {}) {
  const force = Boolean(options?.force);
  const local = readLocalWeeklyPhotos().map(normalizeWeeklyPhoto).filter(Boolean);
  if (!supabase) return { photos: local, source: 'local' };

  const now = Date.now();
  if (!force && lastWeeklyFetchResult && now - lastWeeklyFetchAt < WEEKLY_FETCH_COOLDOWN_MS) {
    return { photos: local.length > 0 ? local : lastWeeklyFetchResult.photos, source: lastWeeklyFetchResult.source };
  }
  if (inFlightWeeklyFetch) return inFlightWeeklyFetch;

  inFlightWeeklyFetch = (async () => {
    try {
      if (!tableMissingCache) {
        try {
          const { data, error } = await supabase
            .from(TABLE_NAME)
            .select('id, week_date, class_name, uploader_name, uploader_role, caption, image_url, storage_path, file_name, include_in_parent_notice, created_at')
            .order('created_at', { ascending: false })
            .limit(120);
          if (!error && Array.isArray(data)) {
            const cloud = data.map(normalizeWeeklyPhoto).filter(Boolean);
            const merged = mergePhotoLists(cloud, []);
            writeLocalWeeklyPhotos(merged, { emitEvent: true, source: 'cloud_fetch' });
            lastWeeklyFetchAt = Date.now();
            lastWeeklyFetchResult = { photos: merged, source: 'supabase_table' };
            return lastWeeklyFetchResult;
          }
          if (isTableMissingError(error)) {
            tableMissingCache = true;
          }
        } catch (_) {
          tableMissingCache = true;
        }
      }

      // 자동 폴백: 기존 Supabase 테이블(haesung_mobile_invites) 동기화
      const fbCloud = await loadFallbackCloudPhotos();
      if (fbCloud.length > 0) {
        writeLocalWeeklyPhotos(fbCloud, { emitEvent: true, source: 'cloud_fetch' });
        lastWeeklyFetchAt = Date.now();
        lastWeeklyFetchResult = { photos: fbCloud, source: 'supabase_fallback' };
        return lastWeeklyFetchResult;
      }
      lastWeeklyFetchAt = Date.now();
      lastWeeklyFetchResult = { photos: local, source: 'local' };
      return lastWeeklyFetchResult;
    } finally {
      inFlightWeeklyFetch = null;
    }
  })();

  return inFlightWeeklyFetch;
}

export async function uploadWeeklyActivityPhotos({
  files,
  weekDate,
  className,
  uploaderName,
  uploaderRole = '',
  caption = '',
  includeInParentNotice = true,
  onProgress = null
}) {
  const fileArr = Array.from(files || []).filter((f) => f && f.type && f.type.startsWith('image/'));
  if (!fileArr.length) return { uploaded: [], cloudSynced: false };

  const targetWeek = getSundayOfWeek(weekDate || new Date());
  const safeClass = String(className || '유치부 전체').trim() || '유치부 전체';
  const safeUploader = String(uploaderName || '교사').trim() || '교사';
  const uploaded = [];
  let cloudSynced = false;

  for (let i = 0; i < fileArr.length; i++) {
    const file = fileArr[i];
    if (typeof onProgress === 'function') {
      onProgress({ current: i + 1, total: fileArr.length, fileName: file.name });
    }

    const processed = await processPhotoForUpload(file, 1600, 0.84);
    const id = `wap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const seq = String(i + 1).padStart(2, '0');
    const cleanFileName = `${targetWeek}_${sanitizeFsName(safeClass, 'class')}_${sanitizeFsName(safeUploader, 'teacher')}_${id.slice(-5)}_${seq}.jpg`;
    let imageUrl = processed.dataUrl;
    let storagePath = '';

    // 1) Supabase Storage 업로드 시도
    if (supabase?.storage) {
      try {
        const path = `weekly_activity/${targetWeek}/${id}_${seq}.jpg`;
        const { error: upErr } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(path, processed.blob, { contentType: 'image/jpeg', upsert: true });
        if (!upErr) {
          const { data: pub } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
          if (pub?.publicUrl) {
            imageUrl = pub.publicUrl;
            storagePath = path;
          }
        }
      } catch (_) {}
    }

    // Storage 실패 시 DB Egress 폭증 방지를 위해 dataUrl 경량 압축 (약 80~120KB 이하)
    if (imageUrl.startsWith('data:') && imageUrl.length > 140000) {
      try {
        const small = await processPhotoForUpload(file, 800, 0.64);
        imageUrl = small.dataUrl;
      } catch (_) {}
    }

    const record = normalizeWeeklyPhoto({
      id,
      week_date: targetWeek,
      class_name: safeClass,
      uploader_name: safeUploader,
      uploader_role: uploaderRole,
      caption: caption.trim(),
      image_url: imageUrl,
      storage_path: storagePath,
      file_name: cleanFileName,
      include_in_parent_notice: includeInParentNotice,
      created_at: new Date().toISOString()
    });
    uploaded.push(record);
  }

  // 2) Supabase DB 기록 (전용 테이블 우선 → 미생성 시 폴백)
  if (supabase && uploaded.length > 0) {
    if (!tableMissingCache) {
      try {
        const { error } = await supabase.from(TABLE_NAME).insert(uploaded);
        if (!error) {
          cloudSynced = true;
        } else if (isTableMissingError(error)) {
          tableMissingCache = true;
        }
      } catch (_) {
        tableMissingCache = true;
      }
    }

    if (!cloudSynced) {
      const existingCloud = await loadFallbackCloudPhotos();
      const mergedCloud = mergePhotoLists(uploaded, existingCloud);
      cloudSynced = await saveFallbackCloudPhotos(mergedCloud);
    }
  }

  const localNow = readLocalWeeklyPhotos();
  const nextAll = mergePhotoLists(uploaded, localNow);
  lastWeeklyFetchResult = null;
  writeLocalWeeklyPhotos(nextAll, { emitEvent: true, source: 'upload' });

  return { uploaded, allPhotos: nextAll, cloudSynced };
}

export async function updateWeeklyActivityPhoto(photoId, patch) {
  const localNow = readLocalWeeklyPhotos();
  const nextAll = localNow.map((p) => (p.id === photoId ? normalizeWeeklyPhoto({ ...p, ...patch }) : p));
  lastWeeklyFetchResult = null;
  writeLocalWeeklyPhotos(nextAll, { emitEvent: true, source: 'update' });

  if (supabase) {
    let updatedCloud = false;
    if (!tableMissingCache) {
      try {
        const { error } = await supabase.from(TABLE_NAME).update(patch).eq('id', photoId);
        if (!error) updatedCloud = true;
        else if (isTableMissingError(error)) tableMissingCache = true;
      } catch (_) {
        tableMissingCache = true;
      }
    }
    if (!updatedCloud) {
      const fb = await loadFallbackCloudPhotos();
      const nextFb = fb.map((p) => (p.id === photoId ? normalizeWeeklyPhoto({ ...p, ...patch }) : p));
      await saveFallbackCloudPhotos(nextFb.length ? nextFb : nextAll);
    }
  }
  return nextAll;
}

export async function deleteWeeklyActivityPhoto(photo) {
  if (!photo?.id) return readLocalWeeklyPhotos();
  const localNow = readLocalWeeklyPhotos();
  const nextAll = localNow.filter((p) => p.id !== photo.id);
  lastWeeklyFetchResult = null;
  writeLocalWeeklyPhotos(nextAll, { emitEvent: true, source: 'delete' });

  if (supabase) {
    if (photo.storage_path && supabase.storage) {
      try {
        await supabase.storage.from(STORAGE_BUCKET).remove([photo.storage_path]);
      } catch (_) {}
    }
    let deletedCloud = false;
    if (!tableMissingCache) {
      try {
        const { error } = await supabase.from(TABLE_NAME).delete().eq('id', photo.id);
        if (!error) deletedCloud = true;
        else if (isTableMissingError(error)) tableMissingCache = true;
      } catch (_) {
        tableMissingCache = true;
      }
    }
    if (!deletedCloud) {
      const fb = await loadFallbackCloudPhotos();
      await saveFallbackCloudPhotos(fb.filter((p) => p.id !== photo.id));
    }
  }
  return nextAll;
}

// 학부모 알림장용: 특정 날짜(같은 주일) & 반 필터에 맞는 자동 첨부 사진 목록 조회
export function filterWeeklyPhotosForParentReport(allPhotos, reportDate, classFilter = '전체') {
  const targetWeek = getSundayOfWeek(reportDate || new Date());
  return (allPhotos || [])
    .map(normalizeWeeklyPhoto)
    .filter(Boolean)
    .filter((p) => {
      if (!p.include_in_parent_notice) return false;
      if (p.week_date !== targetWeek) return false;
      if (!classFilter || classFilter === '전체') return true;
      return p.class_name === classFilter || p.class_name === '유치부 전체';
    })
    .map((p) => ({
      id: `album_${p.id}`,
      sourcePhotoId: p.id,
      url: p.image_url,
      caption: p.caption || `${p.class_name} 활동 (${p.uploader_name})`,
      className: p.class_name,
      uploaderName: p.uploader_name,
      weekDate: p.week_date,
      fromWeeklyAlbum: true
    }));
}

// ---------------------------------------------------------------------
// 5. PC 고정 폴더 영구 매핑 (File System Access API + IndexedDB)
// ---------------------------------------------------------------------
export function isPcFolderSyncSupported() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

function openPcHandleDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB 미지원'));
    const req = indexedDB.open(PC_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(PC_IDB_STORE)) {
        req.result.createObjectStore(PC_IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePcSyncFolderHandle(dirHandle) {
  const db = await openPcHandleDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(PC_IDB_STORE, 'readwrite');
    tx.objectStore(PC_IDB_STORE).put(dirHandle, PC_HANDLE_KEY);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  try {
    const prev = JSON.parse(localStorage.getItem(PC_FOLDER_PREFS_KEY) || '{}');
    localStorage.setItem(
      PC_FOLDER_PREFS_KEY,
      JSON.stringify({ ...prev, folderName: dirHandle?.name || '지정 폴더', mappedAt: new Date().toISOString() })
    );
  } catch (_) {}
}

export async function loadPcSyncFolderHandle() {
  try {
    const db = await openPcHandleDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(PC_IDB_STORE, 'readonly');
      const req = tx.objectStore(PC_IDB_STORE).get(PC_HANDLE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (_) {
    return null;
  }
}

export async function clearPcSyncFolderHandle() {
  try {
    const db = await openPcHandleDb();
    await new Promise((resolve) => {
      const tx = db.transaction(PC_IDB_STORE, 'readwrite');
      tx.objectStore(PC_IDB_STORE).delete(PC_HANDLE_KEY);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch (_) {}
  try {
    const prev = JSON.parse(localStorage.getItem(PC_FOLDER_PREFS_KEY) || '{}');
    delete prev.folderName;
    delete prev.mappedAt;
    localStorage.setItem(PC_FOLDER_PREFS_KEY, JSON.stringify(prev));
  } catch (_) {}
}

export function getPcFolderPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PC_FOLDER_PREFS_KEY) || '{}');
  } catch (_) {
    return {};
  }
}

export function savePcFolderPrefs(patch) {
  try {
    const next = { ...getPcFolderPrefs(), ...patch };
    localStorage.setItem(PC_FOLDER_PREFS_KEY, JSON.stringify(next));
    return next;
  } catch (_) {
    return patch;
  }
}

export function getPcSyncedPhotoIdSet() {
  try {
    const arr = JSON.parse(localStorage.getItem(PC_SYNCED_IDS_KEY) || '[]');
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (_) {
    return new Set();
  }
}

export function markPcSyncedPhotoIds(ids) {
  const set = getPcSyncedPhotoIdSet();
  (ids || []).forEach((id) => set.add(id));
  try {
    localStorage.setItem(PC_SYNCED_IDS_KEY, JSON.stringify(Array.from(set)));
  } catch (_) {}
  return set;
}

export function resetPcSyncedPhotoIds() {
  try {
    localStorage.removeItem(PC_SYNCED_IDS_KEY);
  } catch (_) {}
}

// PC 사용자가 직접 원하는 로컬 폴더 지정 (영구 매핑)
export async function pickAndBindPcSyncFolder() {
  if (!isPcFolderSyncSupported()) {
    throw new Error('이 브라우저는 직접 폴더 매핑을 지원하지 않습니다. PC용 Chrome 또는 Edge 브라우저에서 이용해 주세요.');
  }
  const handle = await window.showDirectoryPicker({
    id: 'haesung_kinder_weekly_photos',
    mode: 'readwrite',
    startIn: 'pictures'
  });
  await savePcSyncFolderHandle(handle);
  return handle;
}

export async function ensureFolderWritePermission(dirHandle) {
  if (!dirHandle) return false;
  try {
    const opts = { mode: 'readwrite' };
    if (typeof dirHandle.queryPermission === 'function') {
      const st = await dirHandle.queryPermission(opts);
      if (st === 'granted') return true;
    }
    if (typeof dirHandle.requestPermission === 'function') {
      const req = await dirHandle.requestPermission(opts);
      return req === 'granted';
    }
    return true;
  } catch (_) {
    return false;
  }
}

async function resolveImageBlob(imageUrl) {
  const resp = await fetch(imageUrl);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return await resp.blob();
}

// 지정된 PC 폴더로 미동기화 사진 자동 백업 (하위폴더 자동 생성 + 중복 스킵)
export async function syncPhotosToBoundPcFolder({
  photos,
  dirHandle,
  subfolderMode = 'week_class', // 'week_class' | 'week_only' | 'flat'
  forceRedownload = false,
  onProgress = null
}) {
  if (!dirHandle) throw new Error('지정된 PC 폴더가 없습니다. 먼저 [폴더 지정하기]를 눌러 폴더를 선택해 주세요.');
  const granted = await ensureFolderWritePermission(dirHandle);
  if (!granted) throw new Error('지정 폴더의 쓰기 권한이 허용되지 않았습니다. 권한을 허용한 뒤 다시 시도해 주세요.');

  const syncedSet = forceRedownload ? new Set() : getPcSyncedPhotoIdSet();
  const targets = (photos || []).filter((p) => p?.image_url && (forceRedownload || !syncedSet.has(p.id)));
  const skippedCount = (photos || []).length - targets.length;

  let savedCount = 0;
  let failedCount = 0;
  const newlySyncedIds = [];

  for (let i = 0; i < targets.length; i++) {
    const photo = targets[i];
    const weekFolderName = `${sanitizeFsName(photo.week_date, 'week')}_주일`;
    const classFolderName = sanitizeFsName(photo.class_name, '유치부');
    const fileName = sanitizeFsName(
      photo.file_name || `${photo.week_date}_${photo.class_name}_${photo.uploader_name}_${photo.id.slice(-5)}.jpg`,
      `photo_${i + 1}.jpg`
    );
    const finalFileName = /\.(jpg|jpeg|png|webp)$/i.test(fileName) ? fileName : `${fileName}.jpg`;

    if (typeof onProgress === 'function') {
      onProgress({ current: i + 1, total: targets.length, fileName: finalFileName });
    }

    try {
      let targetDir = dirHandle;
      if (subfolderMode === 'week_class') {
        const wDir = await dirHandle.getDirectoryHandle(weekFolderName, { create: true });
        targetDir = await wDir.getDirectoryHandle(classFolderName, { create: true });
      } else if (subfolderMode === 'week_only') {
        targetDir = await dirHandle.getDirectoryHandle(weekFolderName, { create: true });
      }

      // 파일 존재 여부 확인 (forceRedownload=false일 때 이미 PC에 있으면 스킵)
      let alreadyExists = false;
      if (!forceRedownload) {
        try {
          await targetDir.getFileHandle(finalFileName, { create: false });
          alreadyExists = true;
        } catch (_) {}
      }

      if (!alreadyExists) {
        const blob = await resolveImageBlob(photo.image_url);
        const fileHandle = await targetDir.getFileHandle(finalFileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
        savedCount++;
      }
      newlySyncedIds.push(photo.id);
    } catch (_) {
      failedCount++;
    }
  }

  if (newlySyncedIds.length > 0) {
    markPcSyncedPhotoIds(newlySyncedIds);
  }
  savePcFolderPrefs({ lastSyncedAt: new Date().toLocaleString('ko-KR') });

  return {
    savedCount,
    skippedCount: skippedCount + (newlySyncedIds.length - savedCount),
    failedCount,
    totalChecked: (photos || []).length
  };
}

// 비지원 브라우저(Safari/모바일)용 개별 다운로드 폴백
export function downloadPhotoDirectly(photo) {
  if (!photo?.image_url) return;
  const fileName = photo.file_name || `해성유치부_${photo.week_date}_${photo.class_name}.jpg`;
  const a = document.createElement('a');
  a.href = photo.image_url;
  a.download = fileName;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
