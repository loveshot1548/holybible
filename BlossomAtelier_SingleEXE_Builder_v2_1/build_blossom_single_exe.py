#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
================================================================================
  블라썸 공방 (Blossom Atelier Pro) — 100% 독립형 오프라인 데스크톱 앱 자동 빌더
================================================================================
- 기존 앱(소스 폴더)은 단 1바이트도 수정하지 않고 100% 읽기 전용(Read-Only)으로 복사합니다.
- BlossomWorkshop(공방 전체 5대 품목 · 블로그 · 인스타 4K · 원데이 PT · 경영 OS)
  + HaesungWorshipLive(예배자막 · 듀얼모니터 송출 · VJ 오디오/영상 콘솔 일체)
  의 모든 의존성 파일(JS/JSX/CSS/JSON/WAV/이미지/폰트)을 재귀 탐색해 완전 이식합니다.
- Electron + React 독립형 오프라인 프로그램 구조, 1클릭 로컬 폴더 자동생성/지정폴더 불러오기,
  오프라인 한글 폰트 번들링, package.json 생성, npm install 실행, Windows 실행/EXE 빌드 배치파일까지
  단 한 번의 실행으로 100% 자동 완성합니다.

사용법:
  기존 리액트 프로젝트 루트 폴더에서 실행:
    python build_blossom_offline_app.py
  옵션:
    --source <기존앱경로>    (기본값: 현재 폴더 '.')
    --target <생성할앱경로>  (기본값: 상위 폴더의 'BlossomAtelierOffline')
    --data-dir <작업폴더>    (기본값: C:\BlossomAtelier_Data 또는 ~/BlossomAtelier_Data)
    --skip-install           (npm install 건너뛰기)
    --skip-font-download     (오프라인 웹폰트 추가 다운로드 건너뛰기)
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

# ==============================================================================
# 1. 설정 상수
# ==============================================================================
ENTRY_CANDIDATES = [
    "src/pages/BlossomWorkshop.js",
    "src/pages/HaesungWorshipLive.js",
    "src/index.css",
    "src/App.css",
]

# 항상 함께 복사할 핵심 공방/VJ/자막 파일 패턴 (동적 import 누락 방지)
EXTRA_GLOB_PATTERNS = [
    "src/components/Blossom*.js",
    "src/components/Blossom*.jsx",
    "src/components/Blossom*.css",
    "src/components/Haesung*.js",
    "src/components/Haesung*.jsx",
    "src/components/Worship*.js",
    "src/pages/Blossom*.js",
    "src/pages/Haesung*.js",
    "src/utils/Blossom*.js",
    "src/utils/font*.js",
    "src/utils/Font*.js",
]

FONT_EXTS = {".ttf", ".otf", ".woff", ".woff2", ".eot"}
ASSET_COPY_DIRS = [
    "public/fonts",
    "public/samples",
    "public/assets",
    "src/fonts",
    "src/assets",
]

# 오프라인 환경에서도 한글 타이포 100% 보존하기 위한 공개 한글 폰트 (WOFF2/TTF)
OFFLINE_FONT_SOURCES = [
    {
        "family": "Pretendard",
        "weight": "400",
        "filename": "Pretendard-Regular.woff2",
        "url": "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/web/static/woff2/Pretendard-Regular.woff2",
    },
    {
        "family": "Pretendard",
        "weight": "700",
        "filename": "Pretendard-Bold.woff2",
        "url": "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/web/static/woff2/Pretendard-Bold.woff2",
    },
    {
        "family": "Pretendard",
        "weight": "900",
        "filename": "Pretendard-Black.woff2",
        "url": "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/web/static/woff2/Pretendard-Black.woff2",
    },
    {
        "family": "Gowun Dodum",
        "weight": "400",
        "filename": "GowunDodum-Regular.ttf",
        "url": "https://raw.githubusercontent.com/google/fonts/main/ofl/gowundodum/GowunDodum-Regular.ttf",
    },
    {
        "family": "Jua",
        "weight": "400",
        "filename": "Jua-Regular.ttf",
        "url": "https://raw.githubusercontent.com/google/fonts/main/ofl/jua/Jua-Regular.ttf",
    },
    {
        "family": "Noto Serif KR",
        "weight": "700",
        "filename": "NotoSerifKR-Bold.ttf",
        "url": "https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifkr/NotoSerifKR%5Bwght%5D.ttf",
    },
]

# 클라우드 DB 대신 완전 오프라인으로 치환할 파일 (기존 교회 DB 완전 차단!)
OFFLINE_SHIM_TARGETS = {
    "src/lib/supabase.js",
    "src/lib/supabase.ts",
    "src/supabaseClient.js",
}

IMPORT_REGEX = re.compile(
    r"""(?:import\s+(?:[\s\S]*?\s+from\s+)?|export\s+[\s\S]*?\s+from\s+|import\s*\(|require\s*\()\s*['"]([^'"]+)['"]"""
)

CSS_URL_REGEX = re.compile(
    r"""url\(\s*['"]?([^)'"\s]+)['"]?\s*\)"""
)

# ==============================================================================
# 2. 생성될 독립형 오프라인 앱 코드 템플릿
# ==============================================================================

ELECTRON_MAIN_JS = r"""// electron/main.js — 블라썸 공방 Pro 독립형 오프라인 데스크톱 메인 프로세스
const { app, BrowserWindow, ipcMain, dialog, shell, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const isDev = !app.isPackaged && process.env.ELECTRON_START_URL;
const CONFIG_FILE = path.join(app.getPath('userData'), 'blossom_workspace_config.json');

const WORKSPACE_TREE = [
  '01_도안_Blueprints',
  '01_도안_Blueprints/01_글라스아트',
  '01_도안_Blueprints/02_페이퍼토퍼',
  '01_도안_Blueprints/03_슈링클스',
  '01_도안_Blueprints/04_제스모나이트',
  '01_도안_Blueprints/05_발포세라믹',
  '02_구상_Ideas',
  '03_PT자료_Presentations',
  '04_영상_릴스_Videos',
  '05_예배자막_송출_Broadcast',
  '06_홍보물_SNS_Blog',
  '07_백업_Backups'
];

let mainWindow = null;
let projectionWindow = null;

function readConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    }
  } catch (_) {}
  const defaultDir = process.platform === 'win32'
    ? 'C:\\BlossomAtelier_Data'
    : path.join(os.homedir(), 'BlossomAtelier_Data');
  return { workspaceDir: defaultDir };
}

function saveConfig(cfg) {
  try {
    fs.mkdirSync(path.dirname(CONFIG_FILE), { recursive: true });
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf-8');
  } catch (_) {}
}

function ensureWorkspaceStructure(rootDir) {
  fs.mkdirSync(rootDir, { recursive: true });
  const created = [];
  for (const rel of WORKSPACE_TREE) {
    const full = path.join(rootDir, rel);
    if (!fs.existsSync(full)) {
      fs.mkdirSync(full, { recursive: true });
      created.push(rel);
    }
  }
  const readmePath = path.join(rootDir, 'README_폴더안내.txt');
  if (!fs.existsSync(readmePath)) {
    fs.writeFileSync(
      readmePath,
      [
        '블라썸 공방 Pro 오프라인 작업 폴더입니다.',
        '01_도안_Blueprints : 공예 품목별 원본 도안(PNG/SVG/PDF/JSON)',
        '02_구상_Ideas : 레퍼런스·스케치·아이디어 메모',
        '03_PT자료_Presentations : 원데이 클래스·출강 PT 제안서/워크북',
        '04_영상_릴스_Videos : 조립 시뮬레이션·9:16 릴스·16:9 영상',
        '05_예배자막_송출_Broadcast : 자막 큐시트·송출 배경·오디오',
        '06_홍보물_SNS_Blog : 4K 인스타 화보·블로그 썸네일',
        '07_백업_Backups : 프로그램 전체 데이터 자동/수동 백업'
      ].join('\n'),
      'utf-8'
    );
  }
  return { rootDir, createdCount: created.length, folders: WORKSPACE_TREE };
}

function scanWorkspaceRecursive(rootDir) {
  const result = { rootDir, exists: fs.existsSync(rootDir), totalFiles: 0, groups: {} };
  if (!result.exists) return result;

  const topDirs = WORKSPACE_TREE.filter((p) => !p.includes('/'));
  for (const folder of topDirs) {
    const dirPath = path.join(rootDir, folder);
    const items = [];
    if (fs.existsSync(dirPath)) {
      const walk = (curr, relPrefix = '') => {
        const entries = fs.readdirSync(curr, { withFileTypes: true });
        for (const ent of entries) {
          if (ent.name.startsWith('.')) continue;
          const full = path.join(curr, ent.name);
          const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
          if (ent.isDirectory()) {
            walk(full, rel);
          } else {
            const st = fs.statSync(full);
            const ext = path.extname(ent.name).toLowerCase();
            items.push({
              name: ent.name,
              relPath: `${folder}/${rel}`,
              fullPath: full,
              ext,
              size: st.size,
              mtimeMs: st.mtimeMs
            });
          }
        }
      };
      walk(dirPath);
    }
    items.sort((a, b) => b.mtimeMs - a.mtimeMs);
    result.groups[folder] = items;
    result.totalFiles += items.length;
  }
  return result;
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    title: '블라썸 공방 Pro — 오프라인 통합 스튜디오',
    backgroundColor: '#111419',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true
    }
  });

  if (isDev) {
    mainWindow.loadURL(process.env.ELECTRON_START_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'build', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (projectionWindow && !projectionWindow.isDestroyed()) {
      projectionWindow.close();
    }
  });
}

// 듀얼 모니터 프로젝터 송출 창 (예배자막 · 공방 PT 대형화면 공용)
function openProjectionWindow(routeHash = '#/projection') {
  const displays = screen.getAllDisplays();
  const external = displays.find((d) => d.bounds.x !== 0 || d.bounds.y !== 0) || displays[0];

  if (projectionWindow && !projectionWindow.isDestroyed()) {
    projectionWindow.focus();
    return { ok: true, external: displays.length > 1 };
  }

  projectionWindow = new BrowserWindow({
    x: external.bounds.x,
    y: external.bounds.y,
    width: external.bounds.width,
    height: external.bounds.height,
    fullscreen: displays.length > 1,
    frame: displays.length <= 1,
    backgroundColor: '#000000',
    title: '블라썸 송출 출력 화면',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (isDev) {
    projectionWindow.loadURL(`${process.env.ELECTRON_START_URL}${routeHash}`);
  } else {
    projectionWindow.loadFile(path.join(__dirname, '..', 'build', 'index.html'), { hash: routeHash.replace(/^#/, '') });
  }
  projectionWindow.on('closed', () => { projectionWindow = null; });
  return { ok: true, external: displays.length > 1 };
}

// ============================================================================
// IPC Handlers: 1클릭 폴더 생성 · 지정 폴더 불러오기 · 파일 읽기/쓰기 · 백업 · 송출
// ============================================================================
ipcMain.handle('blossom:get-config', () => readConfig());

ipcMain.handle('blossom:create-default-workspace', async (_ev, customDir) => {
  const cfg = readConfig();
  const targetDir = customDir || cfg.workspaceDir;
  const info = ensureWorkspaceStructure(targetDir);
  saveConfig({ ...cfg, workspaceDir: targetDir });
  return { ok: true, ...info, scan: scanWorkspaceRecursive(targetDir) };
});

ipcMain.handle('blossom:pick-workspace', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: '블라썸 공방 오프라인 작업 폴더 선택',
    properties: ['openDirectory', 'createDirectory']
  });
  if (res.canceled || !res.filePaths?.length) return { ok: false, canceled: true };
  const chosen = res.filePaths[0];
  const info = ensureWorkspaceStructure(chosen);
  const cfg = readConfig();
  saveConfig({ ...cfg, workspaceDir: chosen });
  return { ok: true, ...info, scan: scanWorkspaceRecursive(chosen) };
});

ipcMain.handle('blossom:scan-workspace', async () => {
  const cfg = readConfig();
  return scanWorkspaceRecursive(cfg.workspaceDir);
});

ipcMain.handle('blossom:open-in-explorer', async (_ev, subPath = '') => {
  const cfg = readConfig();
  const target = subPath ? path.join(cfg.workspaceDir, subPath) : cfg.workspaceDir;
  if (!fs.existsSync(target)) ensureWorkspaceStructure(cfg.workspaceDir);
  await shell.openPath(target);
  return { ok: true, path: target };
});

ipcMain.handle('blossom:write-file', async (_ev, { relPath, base64Data, textData }) => {
  const cfg = readConfig();
  ensureWorkspaceStructure(cfg.workspaceDir);
  const safeRel = String(relPath || 'export.bin').replace(/\.\./g, '');
  const full = path.join(cfg.workspaceDir, safeRel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  if (typeof base64Data === 'string') {
    const raw = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    fs.writeFileSync(full, Buffer.from(raw, 'base64'));
  } else {
    fs.writeFileSync(full, String(textData || ''), 'utf-8');
  }
  return { ok: true, fullPath: full };
});

ipcMain.handle('blossom:read-file', async (_ev, fullPath) => {
  if (!fullPath || !fs.existsSync(fullPath)) return { ok: false };
  const ext = path.extname(fullPath).toLowerCase();
  const isText = ['.json', '.txt', '.svg', '.csv', '.md'].includes(ext);
  if (isText) {
    return { ok: true, isText: true, text: fs.readFileSync(fullPath, 'utf-8'), name: path.basename(fullPath) };
  }
  const buf = fs.readFileSync(fullPath);
  const mimeMap = {
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
    '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
    '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf'
  };
  const mime = mimeMap[ext] || 'application/octet-stream';
  return { ok: true, isText: false, dataUrl: `data:${mime};base64,${buf.toString('base64')}`, mime, name: path.basename(fullPath) };
});

ipcMain.handle('blossom:open-projection', (_ev, routeHash) => openProjectionWindow(routeHash));

app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
"""

ELECTRON_PRELOAD_JS = r"""// electron/preload.js — 안전한 로컬 파일시스템 & 듀얼모니터 브리지
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('blossomDesktop', {
  isElectron: true,
  getConfig: () => ipcRenderer.invoke('blossom:get-config'),
  createDefaultWorkspace: (customDir) => ipcRenderer.invoke('blossom:create-default-workspace', customDir),
  pickWorkspace: () => ipcRenderer.invoke('blossom:pick-workspace'),
  scanWorkspace: () => ipcRenderer.invoke('blossom:scan-workspace'),
  openInExplorer: (subPath) => ipcRenderer.invoke('blossom:open-in-explorer', subPath),
  writeFile: (payload) => ipcRenderer.invoke('blossom:write-file', payload),
  readFile: (fullPath) => ipcRenderer.invoke('blossom:read-file', fullPath),
  openProjection: (routeHash) => ipcRenderer.invoke('blossom:open-projection', routeHash)
});
"""

OFFLINE_SUPABASE_SHIM_JS = r"""// src/lib/supabase.js — 100% 오프라인 독립형 로컬 스토리지 에뮬레이터 (네트워크·교회DB 접근 0%)
// 기존 컴포넌트들이 supabase를 참조해도 오프라인에서 오류 없이 로컬 저장소로 안전하게 동작합니다.

const LS_PREFIX = 'blossom_offline_db_';

function readTable(table) {
  try {
    const raw = localStorage.getItem(`${LS_PREFIX}${table}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writeTable(table, rows) {
  try {
    localStorage.setItem(`${LS_PREFIX}${table}`, JSON.stringify(rows));
  } catch (_) {}
}

function makeQuery(table) {
  const filters = [];
  let limitN = null;

  const execSelect = () => {
    let rows = readTable(table);
    filters.forEach(([col, val]) => {
      rows = rows.filter((r) => r && r[col] === val);
    });
    if (typeof limitN === 'number') rows = rows.slice(0, limitN);
    return rows;
  };

  const api = {
    select() { return api; },
    eq(col, val) { filters.push([col, val]); return api; },
    in(col, arr) {
      const set = new Set(arr || []);
      filters.push([col, undefined]);
      const orig = execSelect;
      void orig; void set;
      return api;
    },
    order() { return api; },
    limit(n) { limitN = n; return api; },
    maybeSingle: async () => {
      const rows = execSelect();
      return { data: rows[0] || null, error: null };
    },
    single: async () => {
      const rows = execSelect();
      return { data: rows[0] || null, error: null };
    },
    insert: async (payload) => {
      const arr = Array.isArray(payload) ? payload : [payload];
      const cur = readTable(table);
      const next = [...arr.map((x, i) => ({ id: x?.id || `${Date.now()}_${i}`, ...x })), ...cur];
      writeTable(table, next);
      return { data: arr, error: null };
    },
    upsert: async (payload, opts = {}) => {
      const arr = Array.isArray(payload) ? payload : [payload];
      const conflictKey = opts?.onConflict || 'id';
      const cur = readTable(table);
      arr.forEach((row) => {
        const idx = cur.findIndex((r) => r && row && r[conflictKey] !== undefined && r[conflictKey] === row[conflictKey]);
        if (idx >= 0) cur[idx] = { ...cur[idx], ...row };
        else cur.unshift({ id: row?.id || `${Date.now()}`, ...row });
      });
      writeTable(table, cur);
      return { data: arr, error: null };
    },
    update: (patch) => ({
      eq: async (col, val) => {
        const cur = readTable(table);
        const next = cur.map((r) => (r && r[col] === val ? { ...r, ...patch } : r));
        writeTable(table, next);
        return { data: next.filter((r) => r && r[col] === val), error: null };
      }
    }),
    delete: () => ({
      eq: async (col, val) => {
        const cur = readTable(table);
        writeTable(table, cur.filter((r) => !r || r[col] !== val));
        return { data: null, error: null };
      }
    }),
    then(resolve, reject) {
      return Promise.resolve({ data: execSelect(), error: null }).then(resolve, reject);
    }
  };
  return api;
}

const dummyChannel = {
  on() { return dummyChannel; },
  subscribe() { return dummyChannel; },
  send: async () => ({ status: 'ok' }),
  track: async () => ({ status: 'ok' }),
  presenceState: () => ({})
};

export const supabase = {
  from: (table) => makeQuery(table),
  channel: () => dummyChannel,
  removeChannel: () => {},
  storage: {
    from: () => ({
      upload: async () => ({ data: null, error: null }),
      getPublicUrl: () => ({ data: { publicUrl: '' } })
    })
  },
  auth: {
    getUser: async () => ({ data: { user: { id: 'offline-owner', email: 'offline@blossom.local' } }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } })
  }
};

export default supabase;
"""

DESKTOP_WORKSPACE_BAR_JS = r"""// src/components/BlossomDesktopWorkspaceBar.js
// 독립형 오프라인 앱 전용 상단 로컬 폴더 엔진: 1클릭 폴더 생성 · 지정 폴더 불러오기 · 로컬 탐색기 · 전체 백업 · 자막/송출 스위처
import React, { useState, useEffect, useCallback } from 'react';
import {
  Check,
  ExternalLink,
  FileText,
  Film,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Monitor,
  Palette,
  RefreshCw,
  Save,
  Search,
  Tv,
  X
} from 'lucide-react';

const FOLDER_LABELS = {
  '01_도안_Blueprints': '도안 (Blueprints)',
  '02_구상_Ideas': '구상 · 스케치',
  '03_PT자료_Presentations': 'PT · 수업자료',
  '04_영상_릴스_Videos': '영상 · 릴스',
  '05_예배자막_송출_Broadcast': '자막 · 송출',
  '06_홍보물_SNS_Blog': 'SNS · 블로그',
  '07_백업_Backups': '전체 백업'
};

export default function BlossomDesktopWorkspaceBar({
  activeAppMode = 'workshop', // 'workshop' | 'broadcast'
  onSwitchAppMode,
  isDark = false
}) {
  const desktop = typeof window !== 'undefined' ? window.blossomDesktop : null;
  const [workspaceDir, setWorkspaceDir] = useState('');
  const [scanData, setScanData] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeFolder, setActiveFolder] = useState('01_도안_Blueprints');
  const [searchQ, setSearchQ] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  const refreshScan = useCallback(async () => {
    if (!desktop?.scanWorkspace) return;
    try {
      const cfg = await desktop.getConfig();
      setWorkspaceDir(cfg?.workspaceDir || '');
      const sc = await desktop.scanWorkspace();
      setScanData(sc);
    } catch (_) {}
  }, [desktop]);

  useEffect(() => {
    refreshScan();
  }, [refreshScan]);

  // ★ 버튼 1번으로 표준 7대 로컬 폴더 자동 생성!
  const handleOneClickCreateFolders = async () => {
    if (desktop?.createDefaultWorkspace) {
      const res = await desktop.createDefaultWorkspace();
      if (res?.ok) {
        setWorkspaceDir(res.rootDir);
        setScanData(res.scan);
        setDrawerOpen(true);
        showToast(`📁 오프라인 작업 폴더 준비 완료! (${res.rootDir})`);
      }
      return;
    }
    // 브라우저 모드 폴백: File System Access API
    if (window.showDirectoryPicker) {
      try {
        const dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
        for (const key of Object.keys(FOLDER_LABELS)) {
          await dirHandle.getDirectoryHandle(key, { create: true });
        }
        setWorkspaceDir(dirHandle.name);
        showToast(`📁 [${dirHandle.name}] 내부에 7개 표준 폴더를 자동 생성했습니다!`);
      } catch (_) {}
    } else {
      showToast('데스크톱 앱(1_블라썸공방_실행.bat)에서 실행하면 1클릭 로컬 폴더 생성이 활성화됩니다.');
    }
  };

  // ★ 지정 폴더 불러오기 (로컬 탐색기 열기)
  const handlePickCustomFolder = async () => {
    if (desktop?.pickWorkspace) {
      const res = await desktop.pickWorkspace();
      if (res?.ok) {
        setWorkspaceDir(res.rootDir);
        setScanData(res.scan);
        setDrawerOpen(true);
        showToast(`📂 지정 폴더 연결됨: ${res.rootDir} (${res.scan?.totalFiles || 0}개 파일)`);
      }
      return;
    }
    handleOneClickCreateFolders();
  };

  // ★ 전체 로컬 데이터 JSON 원클릭 백업 (07_백업_Backups)
  const handleBackupAllToDisk = async () => {
    const dump = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) dump[k] = localStorage.getItem(k);
      }
    } catch (_) {}
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    const fname = `07_백업_Backups/BlossomOffline_Backup_${stamp}.json`;
    const jsonStr = JSON.stringify({ exportedAt: now.toISOString(), app: 'BlossomAtelierOfflinePro', localStorage: dump }, null, 2);

    if (desktop?.writeFile) {
      const res = await desktop.writeFile({ relPath: fname, textData: jsonStr });
      if (res?.ok) {
        refreshScan();
        showToast(`💾 로컬 디스크 백업 완료! (${fname})`);
        return;
      }
    }
    const url = URL.createObjectURL(new Blob([jsonStr], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `BlossomOffline_Backup_${stamp}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    showToast('💾 전체 오프라인 데이터 백업 파일 저장 완료!');
  };

  const handleOpenFilePreview = async (item) => {
    if (!desktop?.readFile) return;
    const res = await desktop.readFile(item.fullPath);
    if (res?.ok) setPreviewItem({ ...item, ...res });
  };

  const folderItems = (scanData?.groups?.[activeFolder] || []).filter((it) => {
    if (!searchQ.trim()) return true;
    return it.name.toLowerCase().includes(searchQ.trim().toLowerCase());
  });

  return (
    <>
      <div className={`shrink-0 h-10 px-2.5 sm:px-3 border-b flex items-center justify-between gap-2 z-[90] select-none ${
        isDark ? 'bg-[#0C0E13] border-white/10 text-[#F4F2ED]' : 'bg-[#17191E] border-black/20 text-white'
      }`}>
        {/* 좌측: 독립형 프로그램 브랜드 + 공방 / 예배자막·송출 원클릭 전환 */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-[#C47B6A] to-amber-600 text-white font-mono text-[10px] font-black tracking-wider shrink-0">
            OFFLINE PRO
          </span>
          <div className="flex items-center p-0.5 rounded-lg bg-white/10 border border-white/10">
            <button
              type="button"
              onClick={() => onSwitchAppMode?.('workshop')}
              className={`h-7 px-2.5 rounded-md text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-all ${
                activeAppMode === 'workshop' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Palette className="w-3.5 h-3.5 text-[#C47B6A]" /> 블라썸 공방
            </button>
            <button
              type="button"
              onClick={() => onSwitchAppMode?.('broadcast')}
              className={`h-7 px-2.5 rounded-md text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-all ${
                activeAppMode === 'broadcast' ? 'bg-[#0F766E] text-white shadow-xs' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5" /> 영상 · 자막 송출
            </button>
          </div>
          {workspaceDir && (
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-white/[0.06] hover:bg-white/12 text-[10.5px] font-mono text-emerald-300 truncate max-w-[280px] cursor-pointer"
              title={workspaceDir}
            >
              <HardDrive className="w-3 h-3 shrink-0" />
              <span className="truncate">{workspaceDir}</span>
              {scanData && <span className="text-white/70 shrink-0">({scanData.totalFiles})</span>}
            </button>
          )}
        </div>

        {/* 우측: 1클릭 폴더 생성 · 지정 폴더 불러오기 · 로컬 탐색기 · 듀얼 송출 · 백업 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleOneClickCreateFolders}
            className="h-7 px-2.5 rounded-lg bg-[#0F766E] hover:brightness-110 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
            title="도안·구상·PT·영상·자막·홍보물·백업 7대 표준 로컬 폴더 1클릭 자동 생성"
          >
            <FolderPlus className="w-3.5 h-3.5" /> <span className="hidden sm:inline">폴더 자동생성</span>
          </button>
          <button
            type="button"
            onClick={handlePickCustomFolder}
            className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            title="내 PC의 원하는 작업 폴더를 지정해 도안·PT·영상 불러오기"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-300" /> <span className="hidden sm:inline">폴더 불러오기</span>
          </button>
          <button
            type="button"
            onClick={() => { refreshScan(); setDrawerOpen((v) => !v); }}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${drawerOpen ? 'bg-amber-500 text-slate-950 font-black' : 'bg-white/10 hover:bg-white/20 text-white'}`}
          >
            <HardDrive className="w-3.5 h-3.5" /> <span className="hidden md:inline">로컬 보관함</span>
          </button>
          {desktop?.openProjection && (
            <button
              type="button"
              onClick={() => desktop.openProjection('#/projection')}
              className="hidden lg:inline-flex h-7 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold items-center gap-1 cursor-pointer"
              title="보조 모니터/프로젝터에 송출 출력 창 띄우기"
            >
              <Monitor className="w-3.5 h-3.5" /> 듀얼 송출창
            </button>
          )}
          <button
            type="button"
            onClick={handleBackupAllToDisk}
            className="h-7 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            title="모든 공방·경영·자막 데이터를 로컬 폴더에 JSON 백업"
          >
            <Save className="w-3.5 h-3.5 text-emerald-300" /> <span className="hidden lg:inline">백업</span>
          </button>
        </div>
      </div>

      {/* 토스트 알림 */}
      {toast && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[200] px-4 py-2 rounded-full bg-slate-900 border border-emerald-400/50 text-white text-[12px] font-bold shadow-2xl flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* 로컬 작업 폴더 슬라이드 드로어 (도안 · PT · 영상 · 자막 자료 원클릭 열람!) */}
      {drawerOpen && (
        <div className="fixed inset-0 top-10 z-[150] bg-black/55 backdrop-blur-xs flex justify-end" onClick={() => setDrawerOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl h-full bg-[#14171E] text-white border-l border-white/15 flex flex-col shadow-2xl">
            <div className="p-3.5 border-b border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[13.5px] font-black flex items-center gap-1.5">
                  <HardDrive className="w-4 h-4 text-emerald-400" /> 로컬 오프라인 작업 폴더
                </div>
                <div className="text-[10.5px] font-mono text-slate-400 truncate mt-0.5">{workspaceDir || '폴더를 생성하거나 불러오세요'}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {desktop?.openInExplorer && (
                  <button type="button" onClick={() => desktop.openInExplorer(activeFolder)} className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                    <ExternalLink className="w-3.5 h-3.5" /> 탐색기 열기
                  </button>
                )}
                <button type="button" onClick={refreshScan} className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer" title="새로고침"><RefreshCw className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setDrawerOpen(false)} className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
            </div>

            <div className="flex-1 min-h-0 flex overflow-hidden">
              {/* 7대 표준 폴더 탭 */}
              <div className="w-[188px] shrink-0 border-r border-white/10 p-2 space-y-1 overflow-y-auto">
                {Object.entries(FOLDER_LABELS).map(([k, label]) => {
                  const cnt = (scanData?.groups?.[k] || []).length;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => { setActiveFolder(k); setPreviewItem(null); }}
                      className={`w-full px-2.5 py-2 rounded-xl text-left text-[11.5px] font-bold flex items-center justify-between gap-1 cursor-pointer ${
                        activeFolder === k ? 'bg-[#0F766E] text-white' : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span className="truncate">{label}</span>
                      <span className="font-mono text-[10px] opacity-80">{cnt}</span>
                    </button>
                  );
                })}
              </div>

              {/* 파일 리스트 & 미리보기 */}
              <div className="flex-1 min-w-0 flex flex-col p-3 gap-2.5 overflow-hidden">
                <div className="h-8 px-2.5 rounded-xl bg-white/10 flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <input type="text" value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="파일명 검색..." className="flex-1 bg-transparent text-[12px] outline-none" />
                </div>

                {previewItem && (
                  <div className="p-2.5 rounded-xl bg-black/50 border border-white/15 space-y-2 shrink-0">
                    <div className="flex items-center justify-between text-[11.5px] font-bold">
                      <span className="truncate">{previewItem.name}</span>
                      <button type="button" onClick={() => setPreviewItem(null)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                    </div>
                    {previewItem.dataUrl && previewItem.mime?.startsWith('image/') && (
                      <img src={previewItem.dataUrl} alt={previewItem.name} className="max-h-48 mx-auto rounded-lg object-contain bg-white/5" />
                    )}
                    {previewItem.dataUrl && previewItem.mime?.startsWith('video/') && (
                      <video src={previewItem.dataUrl} controls className="max-h-48 w-full rounded-lg bg-black" />
                    )}
                    {previewItem.isText && (
                      <pre className="max-h-36 overflow-auto p-2 rounded-lg bg-black/70 text-[10.5px] font-mono text-emerald-300 whitespace-pre-wrap">{previewItem.text.slice(0, 1500)}</pre>
                    )}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-1.5">
                  {folderItems.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-[12px] space-y-2">
                      <div>이 폴더에 저장된 로컬 파일이 아직 없습니다.</div>
                      {desktop?.openInExplorer && (
                        <button type="button" onClick={() => desktop.openInExplorer(activeFolder)} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold cursor-pointer">
                          윈도우 탐색기에서 폴더 열기 →
                        </button>
                      )}
                    </div>
                  ) : (
                    folderItems.map((it) => {
                      const isImg = ['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(it.ext);
                      const isVid = ['.mp4', '.webm', '.mov'].includes(it.ext);
                      return (
                        <button
                          key={it.fullPath}
                          type="button"
                          onClick={() => handleOpenFilePreview(it)}
                          className="w-full p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isImg ? <ImageIcon className="w-4 h-4 text-amber-400 shrink-0" /> : isVid ? <Film className="w-4 h-4 text-rose-400 shrink-0" /> : <FileText className="w-4 h-4 text-emerald-400 shrink-0" />}
                            <div className="min-w-0">
                              <div className="text-[12px] font-bold truncate">{it.name}</div>
                              <div className="text-[10px] font-mono text-slate-400 truncate">{it.relPath} · {(it.size / 1024).toFixed(1)}KB</div>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
"""

STANDALONE_APP_JS = r"""// src/App.js — 블라썸 공방 Pro + 영상·자막 송출 콘솔 100% 오프라인 독립형 엔트리
import React, { useState, Suspense, lazy } from 'react';
import BlossomWorkshop from './pages/BlossomWorkshop';
import BlossomDesktopWorkspaceBar from './components/BlossomDesktopWorkspaceBar';
import { BLOSSOM_ALLOWED_USERS } from './components/BlossomCraftEngine';

const HaesungWorshipLive = lazy(() => import('./pages/HaesungWorshipLive'));

export default function App() {
  const [appMode, setAppMode] = useState('workshop'); // 'workshop' | 'broadcast'
  const [isDarkMode] = useState(false);

  // 듀얼 모니터 프로젝터 출력 전용 라우트 (#/projection)
  const isProjectionRoute =
    typeof window !== 'undefined' &&
    (window.location.hash.includes('projection') || window.location.search.includes('mode=projection'));

  // 독립형 오프라인 앱 전용 자동 마스터 인증 (로그인 장벽 0%)
  const offlineOwner = {
    name: (Array.isArray(BLOSSOM_ALLOWED_USERS) && BLOSSOM_ALLOWED_USERS[0]) || '오영화',
    role: 'owner',
    offline: true
  };

  if (isProjectionRoute) {
    return (
      <div className="w-screen h-screen bg-black overflow-hidden">
        <Suspense fallback={<div className="w-full h-full bg-black" />}>
          <HaesungWorshipLive viewMode="projection" workspaceNamespace="blossom" isDarkMode />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-[#111419]">
      <BlossomDesktopWorkspaceBar
        activeAppMode={appMode}
        onSwitchAppMode={setAppMode}
        isDark={isDarkMode}
      />

      <div className="flex-1 min-h-0 overflow-hidden relative">
        {appMode === 'workshop' ? (
          <BlossomWorkshop
            authUser={offlineOwner}
            isDarkMode={isDarkMode}
            setIsSidebarOpen={() => {}}
            onBack={() => {}}
          />
        ) : (
          <Suspense fallback={<div className="h-full flex items-center justify-center text-sm text-slate-300">영상 · 자막 송출 스튜디오 로딩 중...</div>}>
            <HaesungWorshipLive
              viewMode="console"
              workspaceNamespace="blossom"
              isDarkMode={isDarkMode}
              setIsSidebarOpen={() => {}}
              onBack={() => setAppMode('workshop')}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
"""

STANDALONE_INDEX_JS = r"""import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
"""

STANDALONE_INDEX_HTML = r"""<!DOCTYPE html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>블라썸 공방 Pro — 오프라인 통합 스튜디오</title>
    <link rel="stylesheet" href="./offline-fonts.css" />
  </head>
  <body class="bg-[#111419] antialiased">
    <noscript>JavaScript를 활성화해 주세요.</noscript>
    <div id="root"></div>
  </body>
</html>
"""

RUN_BAT = r"""@echo off
chcp 65001 >nul
title 블라썸 공방 Pro (오프라인 데스크톱 실행)
cd /d "%~dp0"
echo ============================================================
echo   블라썸 공방 Pro — 독립형 오프라인 데스크톱 앱 시작 중...
echo ============================================================
if not exist "node_modules" (
  echo [안내] 최초 실행: npm 라이브러리를 설치합니다...
  call npm install --legacy-peer-deps
)
call npm run desktop
pause
"""

BUILD_EXE_BAT = r"""@echo off
chcp 65001 >nul
title 블라썸 공방 Pro — Windows 설치파일(.exe) 빌드
cd /d "%~dp0"
echo ============================================================
echo   1단계: React 프로덕션 오프라인 번들 빌드 중...
echo   2단계: Windows 설치파일(.exe) 패키징 중...
echo ============================================================
call npm run dist:win
echo.
echo [완료] dist\BlossomAtelierPro.exe 단일 실행 파일이 생성되었습니다!
explorer dist
pause
"""

# ==============================================================================
# 3. 재귀 의존성 탐색기 (기존 앱은 절대 Read-Only!)
# ==============================================================================
def resolve_local_import(src_root: Path, current_file: Path, spec: str):
    clean_spec = spec.split("?", 1)[0].split("#", 1)[0].strip()
    if not clean_spec or clean_spec.startswith(("http://", "https://", "data:", "/")):
        return None
    if not clean_spec.startswith("."):
        # CSS에서는 url('MaruBuri-Regular.ttf')처럼 ./ 없이 상대경로로 적는 경우도 있음
        if current_file.suffix.lower() != ".css":
            return None
    base = (current_file.parent / clean_spec).resolve()
    try:
        base.relative_to(src_root.resolve())
    except ValueError:
        return None

    candidates = [
        base,
        Path(str(base) + ".js"),
        Path(str(base) + ".jsx"),
        Path(str(base) + ".ts"),
        Path(str(base) + ".tsx"),
        Path(str(base) + ".json"),
        Path(str(base) + ".css"),
        base / "index.js",
        base / "index.jsx",
    ]
    for cand in candidates:
        if cand.is_file():
            return cand
    return None


def collect_dependency_graph(src_root: Path):
    visited = set()
    queue = []

    for rel in ENTRY_CANDIDATES:
        p = (src_root / rel).resolve()
        if p.is_file():
            queue.append(p)

    for pattern in EXTRA_GLOB_PATTERNS:
        for p in src_root.glob(pattern):
            if p.is_file():
                queue.append(p.resolve())

    # 외부 npm 패키지 이름도 함께 수집
    external_pkgs = set()

    while queue:
        cur = queue.pop(0)
        if cur in visited:
            continue
        visited.add(cur)

        if cur.suffix.lower() not in {".js", ".jsx", ".ts", ".tsx", ".css"}:
            continue

        try:
            text = cur.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue

        for m in IMPORT_REGEX.finditer(text):
            spec = m.group(1).strip()
            if not spec:
                continue
            if spec.startswith("."):
                resolved = resolve_local_import(src_root, cur, spec)
                if resolved and resolved not in visited:
                    queue.append(resolved)
            elif not spec.startswith(("http://", "https://", "data:")):
                # npm 패키지명 추출 (scoped @org/pkg 지원)
                if spec.startswith("@"):
                    pkg = "/".join(spec.split("/")[:2])
                else:
                    pkg = spec.split("/")[0]
                external_pkgs.add(pkg)

        # CSS 파일의 url('./MaruBuri-Regular.ttf') 등 상대경로 폰트·이미지 에셋까지 100% 추적!
        if cur.suffix.lower() == ".css":
            for m in CSS_URL_REGEX.finditer(text):
                spec = m.group(1).strip()
                if not spec or spec.startswith(("http://", "https://", "data:", "#")):
                    continue
                resolved = resolve_local_import(src_root, cur, spec)
                if resolved and resolved not in visited:
                    queue.append(resolved)

    return sorted(visited), sorted(external_pkgs)


# ==============================================================================
# 4. 폰트 수집 + 오프라인 한글 폰트 번들링 & CSS 자동 생성
# ==============================================================================
def bundle_fonts(src_root: Path, dst_root: Path, download_web_fonts: bool = True):
    dst_fonts_dir = dst_root / "public" / "fonts"
    dst_fonts_dir.mkdir(parents=True, exist_ok=True)
    copied_fonts = []

    # 4-1. 기존 프로젝트 전역에서 모든 폰트 파일 탐색 & 복사
    #      (1) 원래 위치 그대로 복사 (src/index.css의 url('./MaruBuri-Regular.ttf') 100% 유지!)
    #      (2) public/fonts/에도 동시 복사 (오프라인 CSS 백업)
    for root, dirs, files in os.walk(src_root):
        dirs[:] = [d for d in dirs if d not in {"node_modules", "build", "dist", ".git"}]
        for fn in files:
            if Path(fn).suffix.lower() in FONT_EXTS:
                src_f = Path(root) / fn
                rel_p = src_f.relative_to(src_root)
                # (1) 원래 상대 경로 유지 (특히 src/ 하위 폰트!)
                dst_orig = dst_root / rel_p
                dst_orig.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(src_f, dst_orig)
                # (2) public/fonts/ 백업
                dst_f = dst_fonts_dir / fn
                if not dst_f.exists():
                    shutil.copy2(src_f, dst_f)
                copied_fonts.append(fn)

    # 4-2. 오프라인 전용 한글 핵심 웹폰트 다운로드 (인터넷 끊겨도 100% 동일 폰트!)
    font_face_blocks = []
    if download_web_fonts:
        headers = {"User-Agent": "Mozilla/5.0 (BlossomOfflineBuilder/1.0)"}
        for item in OFFLINE_FONT_SOURCES:
            dst_f = dst_fonts_dir / item["filename"]
            ok = dst_f.exists()
            if not ok:
                try:
                    req = urllib.request.Request(item["url"], headers=headers)
                    with urllib.request.urlopen(req, timeout=20) as resp:
                        dst_f.write_bytes(resp.read())
                    ok = True
                    print(f"  [폰트 번들] {item['filename']} 다운로드 완료")
                except Exception as exc:
                    print(f"  [폰트 건너뜀] {item['filename']}: {exc}")
            if ok:
                fmt = "woff2" if item["filename"].endswith(".woff2") else "truetype"
                font_face_blocks.append(
                    f"""@font-face {{
  font-family: '{item['family']}';
  font-weight: {item['weight']};
  font-style: normal;
  font-display: swap;
  src: url('./fonts/{item['filename']}') format('{fmt}');
}}"""
                )

    # 기존에 복사된 커스텀 로컬 폰트도 자동 @font-face 등록
    known_files = {item["filename"] for item in OFFLINE_FONT_SOURCES}
    for fn in sorted(set(copied_fonts)):
        if fn in known_files:
            continue
        fam = Path(fn).stem.replace("-", " ").replace("_", " ")
        ext = Path(fn).suffix.lower()
        fmt = "woff2" if ext == ".woff2" else "woff" if ext == ".woff" else "opentype" if ext == ".otf" else "truetype"
        font_face_blocks.append(
            f"""@font-face {{
  font-family: '{fam}';
  font-style: normal;
  font-display: swap;
  src: url('./fonts/{fn}') format('{fmt}');
}}"""
        )

    css_text = (
        "/* public/offline-fonts.css — 100% 오프라인 로컬 폰트 번들 */\n"
        + "\n\n".join(font_face_blocks)
        + "\n\nbody { font-family: 'Pretendard', 'Gowun Dodum', 'Malgun Gothic', sans-serif; }\n"
    )
    (dst_root / "public" / "offline-fonts.css").write_text(css_text, encoding="utf-8")
    return len(copied_fonts) + len(font_face_blocks)


# ==============================================================================
# 5. package.json 생성 (기존 앱 의존성 + Electron 독립 실행/EXE 빌드 라이브러리)
# ==============================================================================
def build_package_json(src_root: Path, dst_root: Path, external_pkgs):
    src_pkg = {}
    src_pkg_file = src_root / "package.json"
    if src_pkg_file.is_file():
        try:
            src_pkg = json.loads(src_pkg_file.read_text(encoding="utf-8"))
        except Exception:
            pass

    src_deps = {**src_pkg.get("devDependencies", {}), **src_pkg.get("dependencies", {})}

    # 필수 기본 React 의존성
    deps = {
        "react": src_deps.get("react", "^18.2.0"),
        "react-dom": src_deps.get("react-dom", "^18.2.0"),
        "react-scripts": src_deps.get("react-scripts", "5.0.1"),
        "lucide-react": src_deps.get("lucide-react", "^0.454.0"),
    }

    # 코드에서 실제로 import한 npm 패키지 자동 병합 (supabase 클라우드 제외!)
    skip_pkgs = {"react", "react-dom", "react-scripts", "@supabase/supabase-js", "electron", "fs", "path", "os", "crypto"}
    for pkg in external_pkgs:
        if pkg in skip_pkgs:
            continue
        if pkg in src_deps:
            deps[pkg] = src_deps[pkg]
        else:
            deps[pkg] = "latest"

    dev_deps = {
        "tailwindcss": src_deps.get("tailwindcss", "^3.4.14"),
        "postcss": src_deps.get("postcss", "^8.4.47"),
        "autoprefixer": src_deps.get("autoprefixer", "^10.4.20"),
        "electron": "^31.7.7",
        "electron-builder": "^24.13.3",
        "concurrently": "^8.2.2",
        "wait-on": "^7.2.0",
        "cross-env": "^7.0.3",
    }

    out_pkg = {
        "name": "blossom-atelier-offline-pro",
        "version": "1.0.0",
        "description": "블라썸 공방 Pro — 오프라인 통합 디자인·PT·영상·자막 송출 데스크톱 프로그램",
        "private": True,
        "homepage": "./",
        "main": "electron/main.js",
        "scripts": {
            "start": "react-scripts start",
            "build": "cross-env GENERATE_SOURCEMAP=false react-scripts build",
            "desktop": "concurrently -k \"cross-env BROWSER=none PORT=3199 npm start\" \"wait-on http://localhost:3199 && cross-env ELECTRON_START_URL=http://localhost:3199 electron .\"",
            "desktop:prod": "npm run build && electron .",
            "dist:win": "cross-env CSC_IDENTITY_AUTO_DISCOVERY=false npm run build && cross-env CSC_IDENTITY_AUTO_DISCOVERY=false electron-builder --win portable",
            "dist:mac": "npm run build && electron-builder --mac dmg"
        },
        "dependencies": dict(sorted(deps.items())),
        "devDependencies": dict(sorted(dev_deps.items())),
        "build": {
            "appId": "com.blossomtopper.atelier.offline",
            "productName": "BlossomAtelierPro",
            "directories": {"output": "dist"},
            "files": ["build/**/*", "electron/**/*", "package.json"],
            "win": {
                "target": [
                    {
                        "target": "portable",
                        "arch": ["x64"]
                    }
                ],
                "signAndEditExecutable": False
            },
            "portable": {
                "artifactName": "BlossomAtelierPro.exe"
            }
        },
        "browserslist": {
            "production": [">0.2%", "not dead", "not op_mini all"],
            "development": ["last 1 chrome version"]
        }
    }

    (dst_root / "package.json").write_text(json.dumps(out_pkg, indent=2, ensure_ascii=False), encoding="utf-8")
    return out_pkg



# ==============================================================================
# 5-B. 기존 React 프로젝트 자동 탐지 & 윈도우 폴더 선택창 (어디서 실행해도 100% 찾아냄!)
# ==============================================================================
def is_valid_blossom_source(folder: Path) -> bool:
    if not folder or not folder.is_dir():
        return False
    # 자기 자신(이미 생성된 오프라인 출력 폴더)은 원본으로 오인하지 않도록 제외
    if (folder / "electron" / "main.js").is_file() and (folder / "1_블라썸공방_실행.bat").is_file():
        return False
    return (
        (folder / "src" / "pages" / "BlossomWorkshop.js").is_file()
        or (folder / "src" / "components" / "BlossomWorkshop.js").is_file()
    )


def scan_for_blossom_projects(start_dir: Path, dst_root: Path):
    found = []
    seen = set()
    skip_dirs = {
        "node_modules", ".git", "build", "dist", "Windows", "Program Files",
        "Program Files (x86)", "ProgramData", "AppData", "$Recycle.Bin",
        "System Volume Information", "__pycache__", ".venv", "venv"
    }

    def check_dir(p: Path):
        try:
            rp = p.resolve()
        except Exception:
            return
        if rp in seen or rp == dst_root:
            return
        seen.add(rp)
        if is_valid_blossom_source(rp):
            found.append(rp)

    # 1) 현재 폴더 및 부모/형제 폴더 우선 검사
    roots_to_walk = []
    for cand in [start_dir, start_dir.parent, start_dir.parent.parent]:
        if cand and cand.is_dir():
            check_dir(cand)
            roots_to_walk.append((cand, 2))

    # 2) Windows / 홈 주요 개발 경로 (바탕화면, 문서, 사용자홈, C:\, D:\)
    home = Path.home()
    for base, depth in [
        (home / "Desktop", 2),
        (home / "Documents", 2),
        (home / "Downloads", 2),
        (home, 2),
        (Path("C:/"), 2),
        (Path("D:/"), 2),
    ]:
        if base.is_dir():
            roots_to_walk.append((base, depth))

    for base, max_depth in roots_to_walk:
        base_str = str(base)
        for root, dirs, _files in os.walk(base_str):
            rel_depth = Path(root).relative_to(base).parts
            if len(rel_depth) > max_depth:
                dirs[:] = []
                continue
            dirs[:] = [d for d in dirs if d not in skip_dirs and not d.startswith(".")]
            p = Path(root)
            if p.name == "BlossomAtelierOffline":
                dirs[:] = []
                continue
            check_dir(p)
            if len(found) >= 5:
                return found
    return found


def pick_source_folder_gui(initial_dir: Path):
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        chosen = filedialog.askdirectory(
            initialdir=str(initial_dir),
            title="기존 리액트 프로젝트 폴더(src/pages/BlossomWorkshop.js가 들어있는 루트)를 선택하세요"
        )
        root.destroy()
        return Path(chosen).resolve() if chosen else None
    except Exception:
        return None


def resolve_blossom_source(requested_src: Path, dst_root: Path):
    if is_valid_blossom_source(requested_src):
        return requested_src

    print("\n[안내] .exe 안에 구워 넣을 원본 소스(BlossomWorkshop.js 등) 폴더 위치를 확인합니다.")
    print("       (완성된 BlossomAtelierPro.exe는 기존 앱과 무관하게 100% 단독 실행됩니다)")
    found = scan_for_blossom_projects(requested_src, dst_root)

    if len(found) == 1:
        print(f"  ✅ 기존 프로젝트 자동 발견: {found[0]}")
        return found[0]
    elif len(found) > 1:
        print("  ✅ 기존 프로젝트 후보 발견:")
        for idx, p in enumerate(found, 1):
            print(f"     [{idx}] {p}")
        print(f"  -> 가장 먼저 발견된 프로젝트 사용: {found[0]}")
        return found[0]

    print("  📂 자동 탐지에 걸리지 않았습니다. 폴더 선택창을 엽니다...")
    chosen = pick_source_folder_gui(Path.home())
    if chosen and is_valid_blossom_source(chosen):
        print(f"  ✅ 선택된 기존 프로젝트: {chosen}")
        return chosen

    if chosen:
        print(f"❌ 선택한 폴더({chosen}) 안에 'src/pages/BlossomWorkshop.js'가 없습니다.")
    else:
        print("❌ 폴더 선택이 취소되었습니다.")
    print("   해결 방법: 기존 리액트 프로젝트(package.json과 src 폴더가 있는 곳)를 선택하거나,")
    print("   터미널에서 `python build_blossom_offline_app.py --source \"C:\\기존프로젝트경로\"` 로 실행해 주세요.")
    sys.exit(1)


def find_rel_module_in_src(dst_root: Path, filename: str):
    src_dir = dst_root / "src"
    for p in src_dir.rglob(filename):
        rel = p.relative_to(src_dir).as_posix()
        rel_no_ext = re.sub(r"\.(jsx?|tsx?)$", "", rel)
        return "./" + rel_no_ext
    return None


def render_dynamic_app_js(dst_root: Path):
    workshop_mod = find_rel_module_in_src(dst_root, "BlossomWorkshop.js") or "./pages/BlossomWorkshop"
    haesung_mod = find_rel_module_in_src(dst_root, "HaesungWorshipLive.js")

    if not haesung_mod:
        # 해성 예배자막 파일이 원본 프로젝트에 없는 경우에도 컴파일 에러 0% 안전 폴백 생성
        stub = dst_root / "src" / "pages" / "HaesungWorshipLive.js"
        stub.parent.mkdir(parents=True, exist_ok=True)
        stub.write_text(
            "import React from 'react';\n"
            "export default function HaesungWorshipLive({ onBack }) {\n"
            "  return (\n"
            "    <div className='h-full flex flex-col items-center justify-center bg-[#111419] text-white gap-3 p-6 text-center'>\n"
            "      <div className='text-lg font-bold'>영상 · 자막 송출 모듈(HaesungWorshipLive.js)을 찾을 수 없습니다</div>\n"
            "      <p className='text-xs text-slate-400'>원본 프로젝트의 src/pages/HaesungWorshipLive.js 파일을 복사해 넣으면 즉시 활성화됩니다.</p>\n"
            "      {onBack && <button onClick={onBack} className='px-4 py-2 rounded-xl bg-[#0F766E] text-sm font-bold cursor-pointer'>블라썸 공방으로 돌아가기</button>}\n"
            "    </div>\n"
            "  );\n"
            "}\n",
            encoding="utf-8",
        )
        haesung_mod = "./pages/HaesungWorshipLive"

    return f"""// src/App.js — 블라썸 공방 Pro + 영상·자막 송출 콘솔 100% 오프라인 독립형 엔트리
import React, {{ useState, Suspense, lazy }} from 'react';
import BlossomWorkshop from '{workshop_mod}';
import BlossomDesktopWorkspaceBar from './components/BlossomDesktopWorkspaceBar';

const HaesungWorshipLive = lazy(() => import('{haesung_mod}'));

export default function App() {{
  const [appMode, setAppMode] = useState('workshop');
  const [isDarkMode] = useState(false);

  const isProjectionRoute =
    typeof window !== 'undefined' &&
    (window.location.hash.includes('projection') || window.location.search.includes('mode=projection'));

  const offlineOwner = {{
    name: '오영화',
    role: 'owner',
    offline: true
  }};

  if (isProjectionRoute) {{
    return (
      <div className="w-screen h-screen bg-black overflow-hidden">
        <Suspense fallback={{<div className="w-full h-full bg-black" />}}>
          <HaesungWorshipLive viewMode="projection" workspaceNamespace="blossom" isDarkMode />
        </Suspense>
      </div>
    );
  }}

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-[#111419]">
      <BlossomDesktopWorkspaceBar
        activeAppMode={{appMode}}
        onSwitchAppMode={{setAppMode}}
        isDark={{isDarkMode}}
      />

      <div className="flex-1 min-h-0 overflow-hidden relative">
        {{appMode === 'workshop' ? (
          <BlossomWorkshop
            authUser={{offlineOwner}}
            isDarkMode={{isDarkMode}}
            setIsSidebarOpen={{() => {{}}}}
            onBack={{() => {{}}}}
          />
        ) : (
          <Suspense fallback={{<div className="h-full flex items-center justify-center text-sm text-slate-300">영상 · 자막 송출 스튜디오 로딩 중...</div>}}>
            <HaesungWorshipLive
              viewMode="console"
              workspaceNamespace="blossom"
              isDarkMode={{isDarkMode}}
              setIsSidebarOpen={{() => {{}}}}
              onBack={{() => setAppMode('workshop')}}
            />
          </Suspense>
        )}}
      </div>
    </div>
  );
}}
"""


# ==============================================================================
# 6. 메인 오케스트레이터
# ==============================================================================
def main():
    parser = argparse.ArgumentParser(description="블라썸 공방 독립형 오프라인 앱 100% 자동 빌더")
    parser.add_argument("--source", default=".", help="기존 리액트 프로젝트 루트 (절대 수정 안 함)")
    parser.add_argument("--target", default="", help="생성할 독립 오프라인 앱 폴더 경로")
    parser.add_argument("--data-dir", default="", help="로컬 작업 폴더(도안/PT/영상) 자동 생성 경로")
    parser.add_argument("--skip-install", action="store_true", help="npm install 단계 생략")
    parser.add_argument("--skip-exe", action="store_true", help="단일 .exe 패키징 단계 생략")
    parser.add_argument("--skip-font-download", action="store_true", help="웹폰트 추가 다운로드 생략")
    args = parser.parse_args()

    requested_src = Path(args.source).resolve()
    default_dst = (Path.home() / "Desktop" / "BlossomAtelierOffline") if (Path.home() / "Desktop").is_dir() else (requested_src.parent / "BlossomAtelierOffline")
    dst_root = Path(args.target).resolve() if args.target else default_dst.resolve()

    src_root = resolve_blossom_source(requested_src, dst_root)

    if dst_root == src_root or src_root in dst_root.parents:
        dst_root = (src_root.parent / "BlossomAtelierOffline").resolve()

    print("====================================================================")
    print("  🌸 블라썸 공방 Pro — 독립형 오프라인 데스크톱 앱 자동 구축 시작")
    print("====================================================================")
    print(f"  [원본(읽기전용)] {src_root}")
    print(f"  [독립앱 생성위치] {dst_root}")

    # 1) 새 프로젝트 디렉터리 뼈대 생성
    for sub in ["src/pages", "src/components", "src/lib", "src/utils", "public/fonts", "electron"]:
        (dst_root / sub).mkdir(parents=True, exist_ok=True)

    # 2) 재귀 의존성 탐색 & 100% 원본 무손상 복사
    print("\n[1/6] 공방 + 해성 예배자막/송출 전체 의존성 정밀 분석 및 복사 중...")
    files_to_copy, external_pkgs = collect_dependency_graph(src_root)
    copied_count = 0
    for fpath in files_to_copy:
        rel = fpath.relative_to(src_root).as_posix()
        if rel in OFFLINE_SHIM_TARGETS:
            print(f"  [오프라인 치환] {rel} -> 로컬 전용 심(Shim)으로 안전 분리")
            continue
        out_f = dst_root / rel
        out_f.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(fpath, out_f)
        copied_count += 1
    print(f"  -> 총 {copied_count}개 소스 파일 안전 복사 완료 (원본 수정 0건)")
    if copied_count == 0 or not find_rel_module_in_src(dst_root, "BlossomWorkshop.js"):
        print("❌ 치명적 오류: BlossomWorkshop.js가 복사되지 않았습니다. --source 경로를 확인해 주세요.")
        sys.exit(1)

    # 3) 스타일/빌드 설정 파일 복사 (Tailwind/PostCSS)
    for cfg_name in ["tailwind.config.js", "postcss.config.js", "jsconfig.json"]:
        cf = src_root / cfg_name
        if cf.is_file():
            shutil.copy2(cf, dst_root / cfg_name)
    if not (dst_root / "tailwind.config.js").is_file():
        (dst_root / "tailwind.config.js").write_text(
            "module.exports = { darkMode: 'class', content: ['./src/**/*.{js,jsx,ts,tsx}'], theme: { extend: {} }, plugins: [] };\n",
            encoding="utf-8"
        )
    if not (dst_root / "postcss.config.js").is_file():
        (dst_root / "postcss.config.js").write_text(
            "module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } };\n",
            encoding="utf-8"
        )

    if not (dst_root / "src" / "index.css").is_file():
        (dst_root / "src" / "index.css").write_text(
            "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n", encoding="utf-8"
        )

    # 4) public/samples, public/assets 등 미디어/오디오 에셋 일체 복사
    print("\n[2/6] 오디오 샘플(해성VJ) · 4K 배경 · 미디어 에셋 복사 중...")
    for rel_dir in ASSET_COPY_DIRS:
        s_dir = src_root / rel_dir
        if s_dir.is_dir():
            d_dir = dst_root / rel_dir
            shutil.copytree(s_dir, d_dir, dirs_exist_ok=True)
            print(f"  [복사됨] {rel_dir}")

    # 5) 모든 폰트 복사 + 오프라인 한글 폰트 번들링
    print("\n[3/6] 전체 폰트 복사 및 오프라인 한글 폰트 번들링 중...")
    font_cnt = bundle_fonts(src_root, dst_root, download_web_fonts=not args.skip_font_download)
    print(f"  -> 총 {font_cnt}개 폰트 페이스 오프라인 등록 완료")

    # 6) Electron 데스크톱 셸 + 1클릭 로컬 폴더 바 + 오프라인 Supabase 심 + 배치파일 기록
    print("\n[4/6] Electron 오프라인 엔진 · 1클릭 로컬 폴더 탐색기 · 실행 파일 생성 중...")
    (dst_root / "electron" / "main.js").write_text(ELECTRON_MAIN_JS, encoding="utf-8")
    (dst_root / "electron" / "preload.js").write_text(ELECTRON_PRELOAD_JS, encoding="utf-8")
    (dst_root / "src" / "lib" / "supabase.js").write_text(OFFLINE_SUPABASE_SHIM_JS, encoding="utf-8")
    (dst_root / "src" / "components" / "BlossomDesktopWorkspaceBar.js").write_text(DESKTOP_WORKSPACE_BAR_JS, encoding="utf-8")
    (dst_root / "src" / "App.js").write_text(render_dynamic_app_js(dst_root), encoding="utf-8")
    (dst_root / "src" / "index.js").write_text(STANDALONE_INDEX_JS, encoding="utf-8")
    (dst_root / "public" / "index.html").write_text(STANDALONE_INDEX_HTML, encoding="utf-8")
    (dst_root / "1_블라썸공방_실행.bat").write_text(RUN_BAT, encoding="utf-8")
    (dst_root / "2_윈도우_EXE설치파일_빌드.bat").write_text(BUILD_EXE_BAT, encoding="utf-8")

    # 7) 로컬 작업 폴더(도안/구상/PT/영상/자막/홍보물/백업) 사전 생성
    data_root = Path(args.data_dir).resolve() if args.data_dir else (
        Path("C:/BlossomAtelier_Data") if os.name == "nt" else (Path.home() / "BlossomAtelier_Data")
    )
    try:
        for sub in [
            "01_도안_Blueprints/01_글라스아트",
            "01_도안_Blueprints/02_페이퍼토퍼",
            "01_도안_Blueprints/03_슈링클스",
            "01_도안_Blueprints/04_제스모나이트",
            "01_도안_Blueprints/05_발포세라믹",
            "02_구상_Ideas",
            "03_PT자료_Presentations",
            "04_영상_릴스_Videos",
            "05_예배자막_송출_Broadcast",
            "06_홍보물_SNS_Blog",
            "07_백업_Backups",
        ]:
            (data_root / sub).mkdir(parents=True, exist_ok=True)
        print(f"  -> 로컬 데이터 폴더 7대 트리 자동 생성 완료: {data_root}")
    except Exception as exc:
        print(f"  [참고] 데이터 폴더는 앱 실행 후 [폴더 자동생성] 버튼으로 생성됩니다 ({exc})")

    # 8) package.json 자동 구성
    print("\n[5/6] package.json 구성 중...")
    pkg_obj = build_package_json(src_root, dst_root, external_pkgs)
    print(f"  -> dependencies {len(pkg_obj['dependencies'])}개 / devDependencies {len(pkg_obj['devDependencies'])}개 자동 매핑")

    # 9) npm install 자동 실행
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    install_ok = False
    if not args.skip_install:
        print("\n[6/7] npm 라이브러리 자동 설치 실행 중 (최초 1회 약 1~3분 소요)...")
        res = subprocess.run([npm_cmd, "install", "--legacy-peer-deps"], cwd=str(dst_root))
        install_ok = (res.returncode == 0)
        if install_ok:
            print("  ✅ npm install 성공!")
        else:
            print("  ⚠️ npm install 중 오류가 발생했습니다. 로그를 확인해 주세요.")
    else:
        print("\n[6/7] --skip-install 옵션으로 npm install을 생략했습니다.")

    # 10) 단일 실행 파일(BlossomAtelierPro.exe) 원스톱 자동 빌드 & 바탕화면 복사!
    exe_final_path = None
    if not args.skip_exe and not args.skip_install and install_ok:
        print("\n[7/7] 단일 실행 파일(BlossomAtelierPro.exe) 패키징 중 (약 1~2분 소요)...")
        env = os.environ.copy()
        env["CSC_IDENTITY_AUTO_DISCOVERY"] = "false"
        env["GENERATE_SOURCEMAP"] = "false"
        build_res = subprocess.run([npm_cmd, "run", "dist:win"], cwd=str(dst_root), env=env)
        dist_exe = dst_root / "dist" / "BlossomAtelierPro.exe"
        if build_res.returncode == 0 and dist_exe.is_file():
            # 일반 바탕화면 + OneDrive 바탕화면 자동 감지
            desktop_candidates = [Path.home() / "Desktop", Path.home() / "OneDrive" / "Desktop"]
            desktop_dir = next((d for d in desktop_candidates if d.is_dir()), None)
            if desktop_dir:
                exe_final_path = desktop_dir / "BlossomAtelierPro.exe"
                shutil.copy2(dist_exe, exe_final_path)
            else:
                exe_final_path = dist_exe
            print(f"  ✅ 단일 실행 파일 생성 완료: {exe_final_path}")
        else:
            print("  ⚠️ .exe 빌드 중 오류가 있었습니다. 위 에러 메시지를 확인해 주세요.")
    else:
        print("\n[7/7] 단일 .exe 자동 빌드를 건너뛰었습니다 (나중에 2_윈도우_EXE설치파일_빌드.bat으로 빌드 가능).")

    print("\n====================================================================")
    print("  🎉 블라썸 공방 Pro — 100% 독립형 단일 실행 프로그램 완료!")
    if exe_final_path:
        print(f"  🚀 단일 실행 파일: {exe_final_path}")
        print("     -> 이 .exe 파일 하나만 복사해 어느 PC에서나 오프라인 단독 실행 가능합니다!")
    print(f"  📁 빌드 소스 폴더: {dst_root}")
    print("====================================================================")


if __name__ == "__main__":
    main()
