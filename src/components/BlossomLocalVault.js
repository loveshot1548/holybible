// src/components/BlossomLocalVault.js
// 블라썸토퍼 아틀리에 로컬 PC 폴더 연동 (File System Access API) + C:\BlossomAtelier 원클릭 셋업 + IndexedDB 모바일 폴백

const HANDLE_DB_NAME = 'blossom_atelier_fs_v3';
const HANDLE_STORE = 'handles';
const MEDIA_STORE = 'media';
const DIR_KEY = 'root_directory_handle';

export const WORKSPACE_SUBFOLDERS = {
  blueprints: '01_도안_Blueprints',
  videos: '02_영상_Videos',
  assets: '03_디자인_Assets',
  exports: '04_내보내기_Exports'
};

function openVaultDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(HANDLE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE)) db.createObjectStore(HANDLE_STORE);
      if (!db.objectStoreNames.contains(MEDIA_STORE)) db.createObjectStore(MEDIA_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function isLocalFolderApiSupported() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

export async function saveMediaBlobIdb(key, blobOrFile) {
  try {
    const db = await openVaultDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).put(blobOrFile, key);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch (_) {
    return false;
  }
}

export async function loadMediaBlobIdb(key) {
  try {
    const db = await openVaultDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const req = tx.objectStore(MEDIA_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (_) {
    return null;
  }
}

export async function deleteMediaBlobIdb(key) {
  try {
    const db = await openVaultDb();
    await new Promise((resolve) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).delete(key);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch (_) {}
}

export async function saveDirectoryHandle(handle) {
  try {
    const db = await openVaultDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, 'readwrite');
      tx.objectStore(HANDLE_STORE).put(handle, DIR_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch (_) {
    return false;
  }
}

export async function loadSavedDirectoryHandle() {
  try {
    const db = await openVaultDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(HANDLE_STORE, 'readonly');
      const req = tx.objectStore(HANDLE_STORE).get(DIR_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (_) {
    return null;
  }
}

export async function clearSavedDirectoryHandle() {
  try {
    const db = await openVaultDb();
    await new Promise((resolve) => {
      const tx = db.transaction(HANDLE_STORE, 'readwrite');
      tx.objectStore(HANDLE_STORE).delete(DIR_KEY);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch (_) {}
}

export async function verifyDirPermission(handle, requestIfNeeded = true) {
  if (!handle) return false;
  try {
    const opts = { mode: 'readwrite' };
    if ((await handle.queryPermission(opts)) === 'granted') return true;
    if (!requestIfNeeded) return false;
    return (await handle.requestPermission(opts)) === 'granted';
  } catch (_) {
    return false;
  }
}

export async function ensureSubfolders(rootHandle) {
  if (!rootHandle) return null;
  const sub = {};
  for (const [k, folderName] of Object.entries(WORKSPACE_SUBFOLDERS)) {
    sub[k] = await rootHandle.getDirectoryHandle(folderName, { create: true });
  }
  return sub;
}

export async function pickAndInitLocalWorkspace() {
  if (!isLocalFolderApiSupported()) {
    throw new Error('이 브라우저는 로컬 폴더 직접 연결을 지원하지 않습니다. PC Chrome/Edge를 사용해 주세요.');
  }
  const rootHandle = await window.showDirectoryPicker({
    id: 'blossom_atelier_root',
    mode: 'readwrite',
    startIn: 'documents'
  });
  await ensureSubfolders(rootHandle);
  await saveDirectoryHandle(rootHandle);
  return rootHandle;
}

function sanitizeFileName(name) {
  return String(name || 'untitled')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'untitled';
}

export async function writeFileToSubfolder(rootHandle, subfolderKey, fileName, content) {
  const subs = await ensureSubfolders(rootHandle);
  const dir = subs?.[subfolderKey];
  if (!dir) throw new Error('하위 폴더 접근 실패');
  const fileHandle = await dir.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
  return fileName;
}

export async function saveBlueprintToLocalFolder(rootHandle, project, svgContent = '') {
  const baseName = `${project.category}_${sanitizeFileName(project.title)}`;
  const jsonName = `${baseName}.blossom.json`;
  const payload = JSON.stringify({ ...project, schemaVersion: 3 }, null, 2);
  await writeFileToSubfolder(rootHandle, 'blueprints', jsonName, payload);
  if (svgContent) {
    await writeFileToSubfolder(rootHandle, 'exports', `${baseName}.svg`, svgContent);
  }
  return jsonName;
}

export async function saveVideoToLocalFolder(rootHandle, file, prefix = '') {
  const safe = `${prefix ? `${sanitizeFileName(prefix)}_` : ''}${sanitizeFileName(file.name)}`;
  await writeFileToSubfolder(rootHandle, 'videos', safe, file);
  return safe;
}

export async function saveAssetToLocalFolder(rootHandle, file) {
  const safe = sanitizeFileName(file.name);
  await writeFileToSubfolder(rootHandle, 'assets', safe, file);
  return safe;
}

export async function scanLocalWorkspaceFiles(rootHandle) {
  const out = { blueprints: [], videos: [], assets: [], exports: [] };
  if (!rootHandle) return out;
  try {
    const subs = await ensureSubfolders(rootHandle);
    for (const key of Object.keys(out)) {
      const dir = subs[key];
      if (!dir) continue;
      const list = [];
      for await (const [name, entry] of dir.entries()) {
        if (entry.kind !== 'file') continue;
        try {
          const f = await entry.getFile();
          list.push({ name, size: f.size, lastModified: f.lastModified, handle: entry });
        } catch (_) {}
      }
      list.sort((a, b) => b.lastModified - a.lastModified);
      out[key] = list;
    }
  } catch (_) {}
  return out;
}

export async function readBlueprintFromFileHandle(fileHandle) {
  const file = await fileHandle.getFile();
  const text = await file.text();
  return JSON.parse(text);
}

// Windows 10 PC용 C:\BlossomAtelier 원클릭 폴더 생성 배치 파일 다운로드
export function downloadWindowsCDriveSetupBat() {
  const batLines = [
    '@echo off',
    'chcp 65001 >nul',
    'set ROOT=C:\\BlossomAtelier',
    'mkdir "%ROOT%" 2>nul',
    'mkdir "%ROOT%\\01_도안_Blueprints" 2>nul',
    'mkdir "%ROOT%\\02_영상_Videos" 2>nul',
    'mkdir "%ROOT%\\03_디자인_Assets" 2>nul',
    'mkdir "%ROOT%\\04_내보내기_Exports" 2>nul',
    'echo.',
    'echo [완료] C:\\BlossomAtelier 공방 작업 폴더가 생성되었습니다.',
    'echo 이제 블라썸 공방 웹 스튜디오에서 [PC 폴더 연결] 버튼을 눌러 C:\\BlossomAtelier 를 선택해 주세요.',
    'start "" "%ROOT%"',
    'pause'
  ].join('\r\n');

  const blob = new Blob([batLines], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'BlossomAtelier_C폴더_원클릭생성.bat';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 단일 도안 JSON 파일 직접 내보내기 (모바일/PC 공용 영구 백업)
export function downloadBlueprintJson(project) {
  const name = `${project.category}_${sanitizeFileName(project.title)}.blossom.json`;
  const blob = new Blob([JSON.stringify({ ...project, schemaVersion: 3 }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
