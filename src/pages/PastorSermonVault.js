// src/pages/PastorSermonVault.js
// 목회자 개인 설교 서재 (Private Sermon Vault · Pro v4.0)
// - IndexedDB 대용량 저장소 (iPhone Safari localStorage 5MB QuotaExceededError 원천 해결)
// - 동일 계정 PC · 모바일 · 태블릿 종단간 AES-256-GCM 암호화(E2EE) 자동 동기화
// - PC 로컬 폴더 자동 백업 권고 및 1클릭 연결 (File System Access API)
// - 풀스크린 원고 집중 모드 · 4색 형광펜 하이라이트 · 설교 심층 분석 대시보드
// - 원어성경 팝업 카드 · 쉬운/영어성경 병렬 대조 · 성경 지식 은하계 · 예배 자막 실시간 연동
import React, { useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderCheck,
  FolderSync,
  Globe,
  GripVertical,
  Highlighter,
  KeyRound,
  Layers,
  Lock,
  Maximize2,
  Menu,
  Mic,
  Minimize2,
  Monitor,
  Moon,
  Pause,
  Pin,
  Play,
  Plus,
  Printer,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  Sliders,
  Sun,
  Trash2,
  Upload,
  Volume2,
  X
} from 'lucide-react';
import {
  checkVaultAvailability,
  clearBackupFolderHandle,
  decryptVaultEnvelope,
  deleteEncryptedVaultEverywhere,
  exportEncryptedVaultEnvelopeAsync,
  getAccountKey,
  isPcLocalFolderBackupSupported,
  loadBackupFolderHandle,
  openEncryptedVault,
  pickPcBackupDirectory,
  saveEncryptedVault,
  verifyDirWritePermission,
  writeEncryptedBackupToPcFolder
} from '../lib/pastorVaultCrypto';
import {
  BLOCK_TYPES,
  HIGHLIGHT_COLOR_SWATCHES,
  HIGHLIGHT_PALETTE,
  PULPIT_CUE_SNIPPETS,
  SERMON_STATUS_OPTIONS,
  SERMON_TEMPLATES,
  SERVICE_TYPE_OPTIONS,
  analyzeSermonDraft,
  buildVerseByVerseBlocks,
  createDefaultExegesis,
  createDefaultMinistryNotes,
  createInitialVaultData,
  estimateBlockSeconds,
  extractHighlightsFromSermon,
  formatShortDuration,
  lookupBiblePassage,
  normalizeHighlightPalette,
  mkBlockId,
  parseHighlightSegments,
  searchBibleKeyword,
  sermonToMarkdown,
  sermonToSmallGroupSheet,
  stripHighlightMarkup
} from '../components/PastorSermonPresets';
import {
  blockToWorshipSlide,
  buildBibleGalaxyForPassage,
  fetchEnglishPassage,
  findOriginalWordsForText,
  getGalaxyClusterById,
  pushLiveSlideToWorship,
  searchOriginalLexicon,
  sendStageCueToWorship,
  syncSermonDeckToWorshipLive,
  toEasyKoreanVerse
} from '../components/PastorBiblicalTools';
import PastorSermonAnalytics from '../components/PastorSermonAnalytics';
import PastorExportModal from '../components/PastorExportModal';
import { useSermonStt } from '../lib/sermonSttEngine';



/* __BLOSSOM_TINYASR_WASM_SHIM_V3__ */
(function () {
  var g = typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : window);
  if (!g || !g.WebAssembly || g.__BLOSSOM_TINYASR_WASM_SHIM_V3__) return;
  g.__BLOSSOM_TINYASR_WASM_SHIM_V3__ = true;

  var WA = g.WebAssembly;
  var _origInst = WA.instantiate.bind(WA);
  var _OrigInstance = WA.Instance;

  function makeNowFn() {
    return (typeof g.performance !== 'undefined' && typeof g.performance.now === 'function')
      ? g.performance.now()
      : Date.now();
  }

  function fillMissingImports(mod, rawImports) {
    var base = (rawImports && typeof rawImports === 'object') ? Object.assign({}, rawImports) : {};
    if (typeof WA.Module !== 'function' || typeof WA.Module.imports !== 'function') {
      var env0 = (base.env && typeof base.env === 'object') ? Object.assign({}, base.env) : {};
      if (typeof env0.now !== 'function') env0.now = makeNowFn;
      base.env = env0;
      return base;
    }
    var reqs = [];
    try { reqs = WA.Module.imports(mod) || []; } catch (_) { reqs = []; }
    for (var i = 0; i < reqs.length; i++) {
      var it = reqs[i];
      var mName = it.module;
      var fName = it.name;
      var kind = it.kind;
      if (!base[mName] || typeof base[mName] !== 'object') {
        base[mName] = {};
      } else if (rawImports && base[mName] === rawImports[mName]) {
        base[mName] = Object.assign({}, rawImports[mName]);
      }
      var ns = base[mName];
      if (kind === 'function' && typeof ns[fName] !== 'function') {
        var low = String(fName || '').toLowerCase();
        if (low === 'now' || low.indexOf('now') !== -1 || low.indexOf('clock') !== -1 || low.indexOf('time') !== -1) {
          ns[fName] = makeNowFn;
        } else if (low === 'random' || low.indexOf('rand') !== -1) {
          ns[fName] = function () { return Math.random(); };
        } else if (low === 'abort' || low === 'exit' || low === 'proc_exit') {
          ns[fName] = function (c) { try { console.warn('[TinyASR Shim v3] wasm ' + fName + ':', c); } catch (_) {} };
        } else {
          ns[fName] = function () { return 0; };
        }
      } else if (kind === 'memory' && !(ns[fName] instanceof WA.Memory)) {
        ns[fName] = new WA.Memory({ initial: 256, maximum: 4096 });
      }
    }
    return base;
  }

  function createArenaAllocator(mem) {
    // memory.grow()로 별도 페이지를 확보해 WASM 내부 힙과 절대 충돌하지 않는 16바이트 정렬 아레나 할당기
    var cursor = 0;
    var limit = 0;
    var freeList = [];

    function growArena(minBytes) {
      var pages = Math.max(16, Math.ceil((minBytes + 65536) / 65536)); // 최소 1MB 단위
      var prevPages = mem.grow(pages);
      cursor = prevPages * 65536;
      limit = (prevPages + pages) * 65536;
    }

    function arenaMalloc(size) {
      var n = Math.max(16, ((Number(size) || 16) + 15) & ~15);
      // 재사용 가능한 free 블록 검색 (best-fit)
      var bestIdx = -1;
      for (var i = 0; i < freeList.length; i++) {
        if (freeList[i].size >= n && (bestIdx === -1 || freeList[i].size < freeList[bestIdx].size)) {
          bestIdx = i;
        }
      }
      if (bestIdx !== -1) {
        var blk = freeList.splice(bestIdx, 1)[0];
        return blk.ptr;
      }
      if (cursor + n + 16 > limit) {
        growArena(n + 16);
      }
      var ptr = cursor + 16;
      try {
        new DataView(mem.buffer).setUint32(cursor, n, true);
      } catch (_) {}
      cursor += n + 16;
      return ptr;
    }

    function arenaFree(ptr) {
      var p = Number(ptr) || 0;
      if (p < 16) return;
      try {
        var sz = new DataView(mem.buffer).getUint32(p - 16, true);
        if (sz >= 16 && sz < 256 * 1024 * 1024) {
          freeList.push({ ptr: p, size: sz });
          if (freeList.length > 256) freeList.shift();
        }
      } catch (_) {}
    }

    return { malloc: arenaMalloc, free: arenaFree };
  }

  function wrapInstanceWithExports(instance, usedImports) {
    if (!instance || !instance.exports) return instance;
    var rawExp = instance.exports;
    var keys = Object.keys(rawExp);
    try {
      console.log('[TinyASR Shim v3] WASM exports (' + keys.length + '):', keys.join(', '));
    } catch (_) {}

    var hasMalloc = typeof rawExp.malloc === 'function' || typeof rawExp._malloc === 'function';
    if (hasMalloc && typeof rawExp.malloc === 'function' && typeof rawExp._malloc === 'function') {
      return instance;
    }

    var patched = Object.create(null);
    for (var i = 0; i < keys.length; i++) {
      patched[keys[i]] = rawExp[keys[i]];
    }

    // 1) 별칭 할당자 탐색
    var mallocAliases = [
      'malloc', '_malloc', 'alloc', '_alloc', 'allocate', '_allocate',
      'wasm_malloc', '__wbindgen_malloc', 'tinyasr_malloc', 'tinyasr_alloc',
      'asr_malloc', 'asr_alloc', 'create_buffer', 'stackAlloc', '_stackAlloc'
    ];
    var freeAliases = [
      'free', '_free', 'dealloc', '_dealloc', 'deallocate', '_deallocate',
      'wasm_free', '__wbindgen_free', 'tinyasr_free', 'asr_free', 'destroy_buffer'
    ];

    var foundMalloc = null;
    for (var a = 0; a < mallocAliases.length; a++) {
      if (typeof rawExp[mallocAliases[a]] === 'function') {
        foundMalloc = rawExp[mallocAliases[a]];
        break;
      }
    }
    if (!foundMalloc && typeof rawExp.calloc === 'function') {
      foundMalloc = function (n) { return rawExp.calloc(1, n); };
    }
    if (!foundMalloc && typeof rawExp._calloc === 'function') {
      foundMalloc = function (n) { return rawExp._calloc(1, n); };
    }
    if (!foundMalloc && typeof rawExp.realloc === 'function') {
      foundMalloc = function (n) { return rawExp.realloc(0, n); };
    }
    if (!foundMalloc && typeof rawExp.cabi_realloc === 'function') {
      foundMalloc = function (n) { return rawExp.cabi_realloc(0, 0, 16, n); };
    }

    var foundFree = null;
    for (var f = 0; f < freeAliases.length; f++) {
      if (typeof rawExp[freeAliases[f]] === 'function') {
        foundFree = rawExp[freeAliases[f]];
        break;
      }
    }

    // 2) WASM 내부에 노출된 할당자가 전혀 없으면 memory.grow() 기반 안전 격리 아레나 제공
    var mem = rawExp.memory || (usedImports && usedImports.env && usedImports.env.memory) || null;
    if (!mem) {
      for (var k = 0; k < keys.length; k++) {
        if (rawExp[keys[k]] instanceof WA.Memory) { mem = rawExp[keys[k]]; break; }
      }
    }
    if (!foundMalloc && mem instanceof WA.Memory) {
      var arena = createArenaAllocator(mem);
      foundMalloc = arena.malloc;
      if (!foundFree) foundFree = arena.free;
      try { console.warn('[TinyASR Shim v3] malloc 미노출 -> memory.grow() 안전 아레나 자동 연결'); } catch (_) {}
    }

    if (foundMalloc) {
      if (typeof patched.malloc !== 'function') patched.malloc = foundMalloc;
      if (typeof patched._malloc !== 'function') patched._malloc = foundMalloc;
    }
    if (foundFree) {
      if (typeof patched.free !== 'function') patched.free = foundFree;
      if (typeof patched._free !== 'function') patched._free = foundFree;
    } else {
      if (typeof patched.free !== 'function') patched.free = function () {};
      if (typeof patched._free !== 'function') patched._free = function () {};
    }
    if (mem && !patched.memory) patched.memory = mem;

    return new Proxy(instance, {
      get: function (target, prop, receiver) {
        if (prop === 'exports') return patched;
        var val = Reflect.get(target, prop, target);
        return typeof val === 'function' ? val.bind(target) : val;
      }
    });
  }

  WA.instantiate = function (source, importObject) {
    if (source instanceof WA.Module) {
      var imp1 = fillMissingImports(source, importObject);
      return _origInst(source, imp1).then(function (inst) {
        return wrapInstanceWithExports(inst, imp1);
      });
    }
    return WA.compile(source).then(function (mod) {
      var imp2 = fillMissingImports(mod, importObject);
      return _origInst(mod, imp2).then(function (inst) {
        return { module: mod, instance: wrapInstanceWithExports(inst, imp2) };
      });
    });
  };

  if (typeof WA.instantiateStreaming === 'function') {
    WA.instantiateStreaming = function (sourcePromise, importObject) {
      return Promise.resolve(sourcePromise)
        .then(function (resp) { return resp.arrayBuffer(); })
        .then(function (buf) { return WA.instantiate(buf, importObject); });
    };
  }

  try {
    WA.Instance = function PatchedWasmInstance(mod, importObject) {
      var imp = fillMissingImports(mod, importObject);
      var inst = new _OrigInstance(mod, imp);
      return wrapInstanceWithExports(inst, imp);
    };
    WA.Instance.prototype = _OrigInstance.prototype;
  } catch (_) {}
})();


const THEME_PREF_KEY = 'haesung_pastor_vault_theme_v1';

function mkId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}


const MOCK_SERMON_TITLES = [
  '목자 되신 주님과 함께 걷는 광야',
  '샘플 설교',
  '예시 설교'
];

function isMockSermonItem(s) {
  if (!s) return false;
  const id = String(s.id || '').toLowerCase();
  const title = String(s.title || '').trim();
  const bigIdea = String(s.bigIdea || '').trim();
  if (id.includes('sample') || id.includes('mock') || id.includes('demo') || id.includes('seed') || id === 'sermon_init_1') return true;
  if (MOCK_SERMON_TITLES.some((mt) => title.includes(mt))) return true;
  if (bigIdea.includes('환경의 넉넉함이 아니라 목자 되신 주님과의 동행이 내 영혼을 소생시킨다')) return true;
  return false;
}

function isMockIllustrationItem(it) {
  if (!it) return false;
  const id = String(it.id || '').toLowerCase();
  return id.includes('sample') || id.includes('mock') || id.includes('demo') || id.includes('seed') || id === 'ill_init_1' || id === 'ill_1';
}

function sanitizeVaultPayload(payload) {
  if (!payload || typeof payload !== 'object') return { cleaned: payload, removedCount: 0 };
  const origSermons = Array.isArray(payload.sermons) ? payload.sermons : [];
  const origIlls = Array.isArray(payload.illustrations) ? payload.illustrations : [];
  const cleanSermons = origSermons.filter((s) => !isMockSermonItem(s));
  const cleanIlls = origIlls.filter((it) => !isMockIllustrationItem(it));
  return {
    cleaned: {
      ...payload,
      sermons: cleanSermons,
      illustrations: cleanIlls,
      mockPurgedV1: true
    },
    removedCount: (origSermons.length - cleanSermons.length) + (origIlls.length - cleanIlls.length)
  };
}

function formatTimerClock(secSigned) {
  const neg = secSigned < 0;
  const abs = Math.abs(Math.floor(secSigned));
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `${neg ? '+' : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function HighlightedTextRenderer({ text, isDark = true, themeOverride = '', palette = HIGHLIGHT_PALETTE }) {
  const segments = useMemo(() => parseHighlightSegments(text), [text]);
  const list = Array.isArray(palette) && palette.length ? palette : HIGHLIGHT_PALETTE;
  const useLightStyle = themeOverride === 'light' || themeOverride === 'sepia' ? true : themeOverride === 'dark' ? false : !isDark;

  return (
    <>
      {segments.map((seg, i) => {
        if (!seg.color) return <React.Fragment key={i}>{seg.text}</React.Fragment>;
        const pal = list.find((p) => p.id === seg.color) || list[0];
        const cls = useLightStyle ? pal.lightBg : pal.darkBg;
        return (
          <mark key={i} className={`px-1 py-[1px] rounded-[4px] font-bold ${cls}`}>
            {seg.text}
          </mark>
        );
      })}
    </>
  );
}

function AutoGrowTextarea({ value, onChange, placeholder, className = '', minHeight = 32, onKeyDown, onFocus, onBlur, inputRef }) {
  const localRef = useRef(null);
  const elRef = inputRef || localRef;

  const syncHeight = useCallback(() => {
    const el = elRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`;
  }, [minHeight, elRef]);

  useLayoutEffect(() => {
    syncHeight();
  }, [value, syncHeight]);

  useEffect(() => {
    window.addEventListener('resize', syncHeight);
    return () => window.removeEventListener('resize', syncHeight);
  }, [syncHeight]);

  return (
    <textarea
      ref={elRef}
      rows={1}
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder={placeholder}
      style={{ minHeight: `${minHeight}px` }}
      className={`w-full bg-transparent outline-none resize-none overflow-hidden ${className}`}
    />
  );
}

export default function PastorSermonVault({ authUser, isDarkMode = true, onBack, setIsSidebarOpen }) {
  // 1. 시스템(iPhone 다크모드 자동 추종) / 다크 / 라이트 3-Way 테마
  const [themePref, setThemePref] = useState(() => {
    try { return localStorage.getItem(THEME_PREF_KEY) || 'system'; } catch (_) { return 'system'; }
  });
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : Boolean(isDarkMode)
  );
  useEffect(() => {
    try { localStorage.setItem(THEME_PREF_KEY, themePref); } catch (_) {}
  }, [themePref]);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onC = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onC);
    return () => mq.removeEventListener?.('change', onC);
  }, []);
  const isDark = themePref === 'dark' ? true : themePref === 'light' ? false : systemDark;

  // 2. 보안 잠금 게이트 & 동일 계정 E2EE 상태
  const defaultName = typeof authUser === 'object' ? (authUser?.name || authUser?.user_name || '') : String(authUser || '');
  const accountKey = useMemo(() => getAccountKey(authUser, defaultName), [authUser, defaultName]);

  const [unlocked, setUnlocked] = useState(false);

  const vaultRootRef = useRef(null);
  const [vw, setVw] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1280));
  useEffect(() => {
    const el = vaultRootRef.current;
    const syncW = () => {
      const w = el ? Math.round(el.getBoundingClientRect().width) : window.innerWidth;
      if (w > 0) setVw(w);
    };
    syncW();
    let ro = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncW);
      ro.observe(el);
    }
    window.addEventListener('resize', syncW);
    return () => {
      window.removeEventListener('resize', syncW);
      if (ro) ro.disconnect();
    };
  }, [unlocked]);
  const isDesktop = vw >= 880;
  const [loginName, setLoginName] = useState(defaultName);
  const [passphrase, setPassphrase] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [cryptoAlgLabel, setCryptoAlgLabel] = useState('AES-256-GCM');
  const [vaultAvail, setVaultAvail] = useState({ checking: false, hasLocal: false, hasCloud: false, exists: false });

  const sessionCredRef = useRef({ name: '', pass: '' });
  const [vaultData, setVaultData] = useState(null);
  const [saveState, setSaveState] = useState('saved');
  const [cloudSynced, setCloudSynced] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState('');
  const saveTimerRef = useRef(null);
  const lastActivityRef = useRef(Date.now());

  // PC 로컬 폴더 자동 백업 상태
  const pcFolderSupported = useMemo(() => isPcLocalFolderBackupSupported(), []);
  const [pcBackupDir, setPcBackupDir] = useState(null);
  const [pcBackupDirName, setPcBackupDirName] = useState('');
  const [pcBackupActive, setPcBackupActive] = useState(false);
  const [lastPcBackupTime, setLastPcBackupTime] = useState('');
  const [dismissPcNotice, setDismissPcNotice] = useState(false);
  const pcBackupDirRef = useRef(null);
  useEffect(() => { pcBackupDirRef.current = pcBackupDir; }, [pcBackupDir]);

  // 3. 워크스페이스 상태
  const [activeView, setActiveView] = useState('editor'); // 'editor' | 'pulpit' | 'analytics' | 'series' | 'vault'
  const [mobileSubTab, setMobileSubTab] = useState('editor'); // 'list' | 'editor' | 'assist'
  const [selectedSermonId, setSelectedSermonId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [seriesFilter, setSeriesFilter] = useState('ALL');
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [leftListOpen, setLeftListOpen] = useState(true);
  const [rightAssistOpen, setRightAssistOpen] = useState(true);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [mobileHlCollapsed, setMobileHlCollapsed] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryModalTab, setCategoryModalTab] = useState('highlights'); // 'highlights' | 'services'
  const [newHlLabel, setNewHlLabel] = useState('');
  const [newHlSwatchId, setNewHlSwatchId] = useState('violet');
  const [newServiceDraft, setNewServiceDraft] = useState('');
  const [dragBlockIdx, setDragBlockIdx] = useState(-1);
  const [dropInsertIdx, setDropInsertIdx] = useState(null);
  const [assistTab, setAssistTab] = useState('bible'); // 'bible' | 'lexicon' | 'galaxy' | 'exegesis' | 'illustrations'
  const [tagDraft, setTagDraft] = useState('');
  const [ministryOpen, setMinistryOpen] = useState(false);

  // 풀스크린 원고 집중 모드 & 4색 형광펜 상태
  const [focusMode, setFocusMode] = useState(false);
  const [focusWidth, setFocusWidth] = useState('standard'); // 'narrow' | 'standard' | 'wide'
  const [focusFont, setFocusFont] = useState('sans'); // 'sans' | 'serif'
  const [focusFontSize, setFocusFontSize] = useState(16);
  const [osFullscreen, setOsFullscreen] = useState(false);
  const [highlightPreviewAll, setHighlightPreviewAll] = useState(false);
  const [focusedBlockId, setFocusedBlockId] = useState('');
  const blockTextareaRefs = useRef({});
  const focusWrapRef = useRef(null);

  // 다역본 성경 대조 상태
  const [bibleInput, setBibleInput] = useState('시편 23:1-6');
  const [bibleResult, setBibleResult] = useState(() => lookupBiblePassage('시편 23:1-6'));
  const [bibleErr, setBibleErr] = useState('');
  const [showEasyKo, setShowEasyKo] = useState(true);
  const [showEnglish, setShowEnglish] = useState(false);
  const [enTranslation, setEnTranslation] = useState('web');
  const [enPassageData, setEnPassageData] = useState(null);
  const [enLoading, setEnLoading] = useState(false);

  // 원어성경 & 은하계
  const [lexiconQuery, setLexiconQuery] = useState('');
  const [lexiconLang, setLexiconLang] = useState('all');
  const [activeLexiconCard, setActiveLexiconCard] = useState(null);
  const [galaxyClusterOverride, setGalaxyClusterOverride] = useState('');
  const [selectedGalaxyNodeIdx, setSelectedGalaxyNodeIdx] = useState(0);

  // 개인 예화 서랍
  const [illSearch, setIllSearch] = useState('');
  const [illCatFilter, setIllCatFilter] = useState('전체');
  const [newIllOpen, setNewIllOpen] = useState(false);
  const [newIllTitle, setNewIllTitle] = useState('');
  const [newIllCategory, setNewIllCategory] = useState('예화');
  const [newIllContent, setNewIllContent] = useState('');

  // 강단 선포 상태
  const [pulpitRunning, setPulpitRunning] = useState(false);
  const [pulpitElapsedSec, setPulpitElapsedSec] = useState(0);
  const [pulpitFocusIdx, setPulpitFocusIdx] = useState(0);
  const [pulpitDisplayMode, setPulpitDisplayMode] = useState('manuscript');
  const [pulpitAutoLiveSync, setPulpitAutoLiveSync] = useState(false);
  const [pulpitFullscreen, setPulpitFullscreen] = useState(false);
  const [lastLiveSentLabel, setLastLiveSentLabel] = useState('');
  const [clockNow, setClockNow] = useState(() => new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }));
  const pulpitWrapRef = useRef(null);

  // 보안 설정
  const [curPassChange, setCurPassChange] = useState('');
  const [newPassChange, setNewPassChange] = useState('');
  const [confirmPassChange, setConfirmPassChange] = useState('');
  const [toast, setToast] = useState('');
  const importBackupRef = useRef(null);
  const vaultAudioFileRef = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2600);
  }, []);

  // 잠금 화면: 로컬 IndexedDB + 동일 계정 E2EE 클라우드 금고 존재 여부 비동기 감지
  useEffect(() => {
    if (unlocked) return undefined;
    const clean = loginName.trim();
    if (!clean) {
      setVaultAvail({ checking: false, hasLocal: false, hasCloud: false, exists: false });
      return undefined;
    }
    let alive = true;
    setVaultAvail((prev) => ({ ...prev, checking: true }));
    const timer = setTimeout(() => {
      checkVaultAvailability(accountKey || clean, clean).then((res) => {
        if (!alive) return;
        setVaultAvail({ checking: false, ...res });
      });
    }, 220);
    return () => { alive = false; clearTimeout(timer); };
  }, [loginName, accountKey, unlocked]);

  // PC 로컬 폴더 백업 핸들 복원 (잠금 해제 후)
  useEffect(() => {
    if (!unlocked || !pcFolderSupported) return undefined;
    const owner = sessionCredRef.current.name;
    if (!owner) return undefined;
    let alive = true;
    loadBackupFolderHandle(owner).then(async (handle) => {
      if (!alive || !handle) return;
      setPcBackupDir(handle);
      setPcBackupDirName(handle.name || '백업 폴더');
      const granted = await verifyDirWritePermission(handle, false);
      if (alive) setPcBackupActive(granted);
    });
    return () => { alive = false; };
  }, [unlocked, pcFolderSupported]);

  const lockVaultImmediately = useCallback((reasonMsg = '개인 설교 서재가 잠겼습니다.') => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    sessionCredRef.current = { name: '', pass: '' };
    setVaultData(null);
    setPassphrase('');
    setConfirmPass('');
    setUnlocked(false);
    setPulpitRunning(false);
    setFocusMode(false);
    setActiveLexiconCard(null);
    setActiveView('editor');
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    if (reasonMsg) notify(reasonMsg);
  }, [notify]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      sessionCredRef.current = { name: '', pass: '' };
    };
  }, []);

  useEffect(() => {
    if (!unlocked) return undefined;
    const bump = () => { lastActivityRef.current = Date.now(); };
    window.addEventListener('pointerdown', bump);
    window.addEventListener('keydown', bump);
    const iv = setInterval(() => {
      const mins = Number(vaultData?.settings?.autoLockMinutes ?? 15);
      if (mins > 0 && Date.now() - lastActivityRef.current > mins * 60 * 1000) {
        lockVaultImmediately(`${mins}분간 미사용으로 설교 금고가 자동 잠금되었습니다.`);
      }
    }, 15000);
    return () => {
      window.removeEventListener('pointerdown', bump);
      window.removeEventListener('keydown', bump);
      clearInterval(iv);
    };
  }, [unlocked, vaultData?.settings?.autoLockMinutes, lockVaultImmediately]);

  useEffect(() => {
    const iv = setInterval(() => {
      setClockNow(new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }));
    }, 10000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!pulpitRunning) return undefined;
    const iv = setInterval(() => setPulpitElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [pulpitRunning]);

  useEffect(() => {
    const onFs = () => {
      const active = Boolean(document.fullscreenElement);
      setPulpitFullscreen(active);
      setOsFullscreen(active);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    if (!showEnglish || !bibleResult || bibleResult.mode !== 'passage') {
      setEnPassageData(null);
      return undefined;
    }
    let alive = true;
    setEnLoading(true);
    fetchEnglishPassage(bibleResult, enTranslation).then((res) => {
      if (!alive) return;
      setEnPassageData(res);
      setEnLoading(false);
    });
    return () => { alive = false; };
  }, [showEnglish, bibleResult, enTranslation]);

  const sermons = vaultData?.sermons || [];
  const illustrations = vaultData?.illustrations || [];
  const settings = vaultData?.settings || {
    autoLockMinutes: 15,
    readingCpm: 320,
    pulpitFontSize: 24,
    pulpitLineHeight: 1.85,
    pulpitFont: 'serif',
    pulpitTheme: 'dark'
  };

  const activeSermon = useMemo(
    () => sermons.find((s) => s.id === selectedSermonId) || sermons[0] || null,
    [sermons, selectedSermonId]
  );

  const highlightPalette = useMemo(
    () => normalizeHighlightPalette(settings.customHighlights),
    [settings.customHighlights]
  );

  const serviceTypeOptions = useMemo(() => {
    const raw = Array.isArray(settings.customServiceTypes) && settings.customServiceTypes.length > 0
      ? settings.customServiceTypes
      : SERVICE_TYPE_OPTIONS;
    const base = raw.map((s) => String(s || '').trim()).filter(Boolean);
    const cur = String(activeSermon?.serviceType || '').trim();
    return cur && !base.includes(cur) ? [cur, ...base] : base;
  }, [settings.customServiceTypes, activeSermon?.serviceType]);

  const activeSermonRef = useRef(activeSermon);
  useEffect(() => { activeSermonRef.current = activeSermon; }, [activeSermon]);

  // 암호화 저장 + 동일 계정 E2EE 동기화 + PC 로컬 폴더 자동 백업
  const commitVaultUpdate = useCallback((updater) => {
    setVaultData((prev) => {
      if (!prev) return prev;
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setSaveState('saving');
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        const { name, pass } = sessionCredRef.current;
        if (!name || !pass) return;
        try {
          const env = await saveEncryptedVault(accountKey || name, name, pass, next, { syncCloud: true });
          setCryptoAlgLabel(env.alg || 'AES-256-GCM');
          setCloudSynced(Boolean(env.cloudSynced));
          setSaveState('saved');
          const tStr = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
          setLastSavedTime(tStr);

          // PC 로컬 폴더 연결 시 자동 암호화 백업 실행
          if (pcBackupDirRef.current) {
            const curS = activeSermonRef.current;
            const wrote = await writeEncryptedBackupToPcFolder(
              pcBackupDirRef.current,
              name,
              env,
              curS ? sermonToMarkdown(curS) : '',
              curS?.title || ''
            );
            if (wrote) {
              setPcBackupActive(true);
              setLastPcBackupTime(tStr);
            }
          }
        } catch (_) {
          setSaveState('error');
        }
      }, 500);
      return next;
    });
  }, [accountKey]);

  // 로그인 / 금고 개설 (IndexedDB + E2EE 클라우드 자동 감지 — 모바일 용량 초과 오류 0%)
  const handleUnlockOrCreate = async (e) => {
    e.preventDefault();
    setAuthError('');
    const cleanName = loginName.trim();
    const cleanPass = passphrase;

    if (!cleanName) return setAuthError('로그인 이름을 입력해 주세요.');
    if (!cleanPass || cleanPass.length < 4) return setAuthError('개인 암호는 최소 4자 이상 입력해 주세요.');

    setAuthLoading(true);
    try {
      const avail = await checkVaultAvailability(accountKey || cleanName, cleanName);
      if (avail.exists) {
        const opened = await openEncryptedVault(accountKey || cleanName, cleanName, cleanPass);
        const { cleaned: sanitizedPayload, removedCount } = sanitizeVaultPayload(opened.payload);
        sessionCredRef.current = { name: cleanName, pass: cleanPass };
        setVaultData(sanitizedPayload);
        if (removedCount > 0) {
          saveEncryptedVault(accountKey || cleanName, cleanName, cleanPass, sanitizedPayload, { syncCloud: true }).catch(() => {});
        }
        setCryptoAlgLabel(opened.alg || 'AES-256-GCM');
        setCloudSynced(Boolean(opened.cloudSynced));
        setSelectedSermonId(sanitizedPayload?.sermons?.[0]?.id || '');
        setUnlocked(true);
        lastActivityRef.current = Date.now();
        setLastSavedTime(new Date(opened.savedAt || Date.now()).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }));
        notify(
          removedCount > 0
            ? `${cleanName} 님의 설교 서재 열림 (목업 샘플 ${removedCount}건 자동 정리 완료)`
            : opened.source === 'cloud'
            ? `${cleanName} 님의 설교 금고를 동일 계정 클라우드에서 불러왔습니다.`
            : `${cleanName} 님의 개인 설교 금고가 열렸습니다.`
        );
      } else {
        if (cleanPass !== confirmPass) {
          setAuthLoading(false);
          return setAuthError('암호 확인이 일치하지 않습니다.');
        }
        const baseInitial = createInitialVaultData(cleanName);
        const initial = { ...baseInitial, sermons: [], illustrations: [], mockPurgedV1: true };
        const env = await saveEncryptedVault(accountKey || cleanName, cleanName, cleanPass, initial, { syncCloud: true });
        sessionCredRef.current = { name: cleanName, pass: cleanPass };
        setVaultData(initial);
        setCryptoAlgLabel(env.alg || 'AES-256-GCM');
        setCloudSynced(Boolean(env.cloudSynced));
        setSelectedSermonId('');
        setUnlocked(true);
        lastActivityRef.current = Date.now();
        notify(`${cleanName} 님 전용 암호화 금고가 생성되었습니다.${env.cloudSynced ? ' (동일 계정 멀티기기 동기화 ON)' : ''}`);
      }
    } catch (err) {
      setAuthError(err?.message || '인증에 실패했습니다. 이름과 암호를 다시 확인해 주세요.');
    } finally {
      setAuthLoading(false);
    }
  };

  // 수동 클라우드 동기화 (PC ↔ 모바일 ↔ 태블릿 최신 반영)
  const handleManualCloudSync = async () => {
    const { name, pass } = sessionCredRef.current;
    if (!name || !pass || !vaultData) return;
    setSyncingNow(true);
    try {
      const opened = await openEncryptedVault(accountKey || name, name, pass);
      if (opened.source === 'cloud' && opened.payload) {
        const { cleaned } = sanitizeVaultPayload(opened.payload);
        setVaultData(cleaned);
        if (!cleaned.sermons?.some((s) => s.id === selectedSermonId)) {
          setSelectedSermonId(cleaned.sermons?.[0]?.id || '');
        }
        setCloudSynced(true);
        notify('다른 기기(PC/모바일)의 최신 암호화 원고를 불러왔습니다.');
      } else {
        const env = await saveEncryptedVault(accountKey || name, name, pass, vaultData, { syncCloud: true });
        setCloudSynced(Boolean(env.cloudSynced));
        notify(env.cloudSynced ? '동일 계정(PC·모바일·태블릿) 암호화 동기화 완료!' : '오프라인 상태입니다. 로컬 IndexedDB에 안전 저장되었습니다.');
      }
      setLastSavedTime(new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    } catch (_) {
      notify('동기화 중 네트워크 상태를 확인해 주세요.');
    } finally {
      setSyncingNow(false);
    }
  };

  // PC 로컬 폴더 자동 백업 연결 / 즉시 실행
  const handleConnectPcBackupFolder = async () => {
    const { name, pass } = sessionCredRef.current;
    if (!name || !pass) return;
    try {
      let handle = pcBackupDir;
      if (handle) {
        const ok = await verifyDirWritePermission(handle, true);
        if (!ok) handle = await pickPcBackupDirectory(name);
      } else {
        handle = await pickPcBackupDirectory(name);
      }
      if (!handle) return;
      setPcBackupDir(handle);
      setPcBackupDirName(handle.name || '백업 폴더');
      setPcBackupActive(true);

      const env = await saveEncryptedVault(accountKey || name, name, pass, vaultData, { syncCloud: true });
      const wrote = await writeEncryptedBackupToPcFolder(
        handle,
        name,
        env,
        activeSermon ? sermonToMarkdown(activeSermon) : '',
        activeSermon?.title || ''
      );
      if (wrote) {
        const tStr = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
        setLastPcBackupTime(tStr);
        notify(`PC 폴더 [${handle.name}] 자동 백업 연결 및 즉시 백업 완료!`);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        notify(err?.message || 'PC Chrome/Edge에서 로컬 폴더 백업을 사용할 수 있습니다.');
      }
    }
  };

  const handleDisconnectPcBackupFolder = async () => {
    const { name } = sessionCredRef.current;
    await clearBackupFolderHandle(name);
    setPcBackupDir(null);
    setPcBackupDirName('');
    setPcBackupActive(false);
    notify('PC 로컬 폴더 자동 백업 연결을 해제했습니다.');
  };

  const activeExegesis = useMemo(
    () => ({ ...createDefaultExegesis(), ...(activeSermon?.exegesis || {}) }),
    [activeSermon?.exegesis]
  );

  const activeMinistry = useMemo(
    () => ({
      ...createDefaultMinistryNotes(),
      ...(activeSermon?.ministry || {}),
      smallGroupQuestions: Array.isArray(activeSermon?.ministry?.smallGroupQuestions) && activeSermon.ministry.smallGroupQuestions.length > 0
        ? activeSermon.ministry.smallGroupQuestions
        : ['', '', '']
    }),
    [activeSermon?.ministry]
  );

  const activeSermonHighlights = useMemo(
    () => extractHighlightsFromSermon(activeSermon),
    [activeSermon]
  );

  const matchedPassageLexicon = useMemo(() => {
    const sampleTxt =
      bibleResult?.mode === 'passage'
        ? `${bibleResult.refLabel} ${bibleResult.verses.map((v) => v.text).join(' ')}`
        : `${activeSermon?.passage || ''} ${activeSermon?.title || ''} ${activeSermon?.bigIdea || ''}`;
    return findOriginalWordsForText(sampleTxt);
  }, [bibleResult, activeSermon?.passage, activeSermon?.title, activeSermon?.bigIdea]);

  const galaxyData = useMemo(() => {
    if (galaxyClusterOverride) {
      return getGalaxyClusterById(galaxyClusterOverride, activeSermon?.passage || '');
    }
    return buildBibleGalaxyForPassage(activeSermon?.passage, activeSermon?.title, activeSermon?.bigIdea);
  }, [galaxyClusterOverride, activeSermon?.passage, activeSermon?.title, activeSermon?.bigIdea]);

  const activeGalaxyNode = galaxyData.nodes[selectedGalaxyNodeIdx] || galaxyData.nodes[0] || null;

  const seriesList = useMemo(() => {
    const set = new Set();
    sermons.forEach((s) => { if (s.series && s.series.trim()) set.add(s.series.trim()); });
    return Array.from(set);
  }, [sermons]);

  const filteredSermons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sermons.filter((s) => {
      if (seriesFilter !== 'ALL' && (s.series || '') !== seriesFilter) return false;
      if (!q) return true;
      return (
        String(s.title || '').toLowerCase().includes(q) ||
        String(s.passage || '').toLowerCase().includes(q) ||
        String(s.series || '').toLowerCase().includes(q) ||
        String(s.bigIdea || '').toLowerCase().includes(q) ||
        (Array.isArray(s.tags) && s.tags.some((tg) => tg.toLowerCase().includes(q)))
      );
    });
  }, [sermons, searchQuery, seriesFilter]);

  const draftAnalysis = useMemo(
    () => analyzeSermonDraft(activeSermon, settings.readingCpm),
    [activeSermon, settings.readingCpm]
  );

  const duplicatePassageMap = useMemo(() => {
    const map = {};
    sermons.forEach((s) => {
      const key = String(s.passage || '').replace(/\s+/g, '');
      if (!key) return;
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [sermons]);

  const updateActiveSermon = useCallback(
    (patch) => {
      if (!activeSermon) return;
      commitVaultUpdate((prev) => ({
        ...prev,
        sermons: (prev.sermons || []).map((s) =>
          s.id === activeSermon.id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
        )
      }));
    },
    [activeSermon, commitVaultUpdate]
  );

  const updateSettings = useCallback(
    (patch) => {
      commitVaultUpdate((prev) => ({
        ...prev,
        settings: { ...(prev.settings || {}), ...patch }
      }));
    },
    [commitVaultUpdate]
  );

  // 형광펜 카테고리 수정 · 추가 · 삭제 · 기본값 복원
  const handleUpdateHighlightCat = (id, patch) => {
    const next = highlightPalette.map((hp) => {
      if (hp.id !== id) return hp;
      if (patch.swatchId) {
        const sw = HIGHLIGHT_COLOR_SWATCHES.find((s) => s.id === patch.swatchId) || HIGHLIGHT_COLOR_SWATCHES[0];
        return { ...hp, ...patch, swatchId: sw.id, dot: sw.dot, printBg: sw.printBg, lightBg: sw.lightBg, darkBg: sw.darkBg };
      }
      return { ...hp, ...patch };
    });
    updateSettings({ customHighlights: next });
  };

  const handleAddHighlightCat = (e) => {
    e?.preventDefault?.();
    const label = newHlLabel.trim().slice(0, 16);
    if (!label) return notify('추가할 형광펜 카테고리 이름을 입력해 주세요.');
    const sw = HIGHLIGHT_COLOR_SWATCHES.find((s) => s.id === newHlSwatchId) || HIGHLIGHT_COLOR_SWATCHES[4];
    const newId = `c_${Date.now().toString(36).slice(-5)}`;
    const next = [
      ...highlightPalette,
      { id: newId, label, swatchId: sw.id, dot: sw.dot, printBg: sw.printBg, lightBg: sw.lightBg, darkBg: sw.darkBg }
    ];
    updateSettings({ customHighlights: next });
    setNewHlLabel('');
    notify(`[${label}] 형광펜 카테고리가 추가되었습니다.`);
  };

  const handleDeleteHighlightCat = (id) => {
    if (highlightPalette.length <= 1) return notify('최소 1개 이상의 형광펜 카테고리는 유지해야 합니다.');
    const target = highlightPalette.find((h) => h.id === id);
    updateSettings({ customHighlights: highlightPalette.filter((h) => h.id !== id) });
    notify(`[${target?.label || ''}] 형광펜 카테고리를 삭제했습니다.`);
  };

  // 예배·설교 분류 카테고리 수정 · 추가 · 삭제
  const handleAddServiceCategory = (e) => {
    e?.preventDefault?.();
    const label = newServiceDraft.trim().slice(0, 20);
    if (!label) return notify('추가할 예배·설교 분류명을 입력해 주세요.');
    if (serviceTypeOptions.includes(label)) return notify('이미 등록된 분류입니다.');
    updateSettings({ customServiceTypes: [...serviceTypeOptions, label] });
    setNewServiceDraft('');
    notify(`[${label}] 예배 분류가 등록되었습니다.`);
  };

  const handleRenameServiceCategory = (idx, nextName) => {
    const clean = String(nextName || '').trim().slice(0, 20);
    if (!clean) return;
    const oldName = serviceTypeOptions[idx];
    const nextList = serviceTypeOptions.map((item, i) => (i === idx ? clean : item));
    updateSettings({ customServiceTypes: nextList });
    if (activeSermon?.serviceType === oldName) {
      updateActiveSermon({ serviceType: clean });
    }
  };

  const handleDeleteServiceCategory = (idx) => {
    if (serviceTypeOptions.length <= 1) return notify('최소 1개 이상의 분류는 유지해야 합니다.');
    const removed = serviceTypeOptions[idx];
    const nextList = serviceTypeOptions.filter((_, i) => i !== idx);
    updateSettings({ customServiceTypes: nextList });
    if (activeSermon?.serviceType === removed) {
      updateActiveSermon({ serviceType: nextList[0] });
    }
    notify(`[${removed}] 분류를 삭제했습니다.`);
  };

  const handleCreateSermonFromTemplate = (tpl) => {
    const today = new Date().toISOString().slice(0, 10);
    const newItem = {
      id: mkId('sermon'),
      title: `새 설교 (${tpl.label})`,
      series: seriesFilter !== 'ALL' ? seriesFilter : '',
      passage: '',
      serviceType: tpl.id === 'dawn_15min' ? '새벽 기도회' : '주일 대예배',
      preachDate: today,
      status: 'idea',
      targetMinutes: tpl.targetMinutes || 30,
      bigIdea: '',
      tags: [],
      exegesis: createDefaultExegesis(),
      ministry: createDefaultMinistryNotes(),
      blocks: tpl.buildBlocks(),
      updatedAt: new Date().toISOString()
    };
    commitVaultUpdate((prev) => ({ ...prev, sermons: [newItem, ...(prev.sermons || [])] }));
    setSelectedSermonId(newItem.id);
    setShowNewMenu(false);
    setActiveView('editor');
    if (!isDesktop) setMobileSubTab('editor');
    notify(`[${tpl.label}] 새 설교 초안을 생성했습니다.`);
  };

  const handleDeleteSermon = (sId) => {
    if (!window.confirm('이 설교 원고를 금고에서 영구 삭제할까요?')) return;
    const remaining = sermons.filter((s) => s.id !== sId);
    commitVaultUpdate((prev) => ({ ...prev, sermons: remaining }));
    if (selectedSermonId === sId) setSelectedSermonId(remaining[0]?.id || '');
    notify('설교 원고를 삭제했습니다.');
  };

  const updateBlock = useCallback(
    (blkId, patch) => {
      if (!activeSermon) return;
      updateActiveSermon({
        blocks: (activeSermon.blocks || []).map((b) => (b.id === blkId ? { ...b, ...patch } : b))
      });
    },
    [activeSermon, updateActiveSermon]
  );

  const isBlockBroadcastOn = useCallback((blk) => {
    if (!blk) return false;
    if (typeof blk.broadcastEnabled === 'boolean') return blk.broadcastEnabled;
    return ['broadcast', 'scripture', 'point', 'proclamation', 'application', 'prayer'].includes(blk.type);
  }, []);

  const addBlock = (typeId, customTitle = '', customContent = '', insertAfterIdx = null) => {
    if (!activeSermon) return;
    const meta = BLOCK_TYPES.find((b) => b.id === typeId) || BLOCK_TYPES[2];
    const defBroadcast = ['broadcast', 'scripture', 'point', 'proclamation', 'application', 'prayer'].includes(meta.id);
    const blk = {
      id: mkBlockId(),
      type: meta.id,
      title: customTitle || meta.label,
      content: customContent,
      broadcastEnabled: defBroadcast
    };
    const arr = [...(activeSermon.blocks || [])];
    let targetAfter = insertAfterIdx;
    // 명시적 위치가 없으면 현재 포인터(포커스된 블록) 바로 아래에 스마트 삽입!
    if (targetAfter === null || targetAfter === undefined) {
      const focIdx = focusedBlockId ? arr.findIndex((b) => b.id === focusedBlockId) : -1;
      targetAfter = focIdx >= 0 ? focIdx : arr.length - 1;
    }
    if (targetAfter === -1) {
      arr.unshift(blk);
    } else if (targetAfter >= 0 && targetAfter < arr.length) {
      arr.splice(targetAfter + 1, 0, blk);
    } else {
      arr.push(blk);
    }
    updateActiveSermon({ blocks: arr });
    setFocusedBlockId(blk.id);
    setTimeout(() => {
      document.getElementById(`edit_blk_${blk.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
  };

  // 현재 커서 위치에 텍스트 바로 삽입 (성경절 · 원어 · 예화 인라인 붙여넣기)
  const insertTextAtCursor = useCallback(
    (snippet, fallbackType = 'scripture', fallbackTitle = '') => {
      if (!activeSermon || !snippet) return;
      const blkId = focusedBlockId;
      const el = blkId ? blockTextareaRefs.current[blkId] : null;
      const blk = (activeSermon.blocks || []).find((b) => b.id === blkId);
      if (!el || !blk) {
        addBlock(fallbackType, fallbackTitle, snippet);
        notify('선택된 커서가 없어 현재 포인터 아래 새 블록으로 삽입했습니다.');
        return;
      }
      const start = el.selectionStart ?? String(blk.content || '').length;
      const end = el.selectionEnd ?? start;
      const raw = String(blk.content || '');
      const prefix = start > 0 && !raw.slice(0, start).endsWith('\n') ? '\n' : '';
      const inserted = `${prefix}${snippet}\n`;
      const nextContent = raw.slice(0, start) + inserted + raw.slice(end);
      updateBlock(blk.id, { content: nextContent });
      notify('현재 커서 위치에 바로 삽입했습니다.');
      requestAnimationFrame(() => {
        try {
          el.focus();
          const pos = start + inserted.length;
          el.setSelectionRange(pos, pos);
        } catch (_) {}
      });
    },
    [activeSermon, focusedBlockId, notify, updateBlock]
  );

  // ★ TinyASR 36MB 오프라인 AI · 브라우저 하이브리드 음성 집필 훅 (커서 위치 즉시 삽입 + 성경 66권 보정)
  const handleVaultSttCommit = useCallback(
    (cleanText) => {
      if (!cleanText || !activeSermon) return;
      insertTextAtCursor(cleanText.trim(), 'body', '음성 집필 원고');
    },
    [activeSermon, insertTextAtCursor]
  );

  const vaultStt = useSermonStt({
    onCommit: handleVaultSttCommit,
    onNotify: notify
  });

  const handleInsertDetectedVaultRef = useCallback(
    (refLabel) => {
      const p = lookupBiblePassage(refLabel);
      if (!p) return notify(`[${refLabel}] 본문을 찾지 못했습니다.`);
      addBlock('scripture', p.refLabel, p.formattedText);
      notify(`[${p.refLabel}] 본문 블록을 원고에 삽입했습니다.`);
    },
    [notify, addBlock]
  );

  // 중간 드래그 앤 드롭 처리 (기존 블록 순서 이동 + 우측 성경/관주/예화/은하계 카드 바로 드롭)
  const handleDropAtGap = (e, insertAtIndex) => {
    e.preventDefault();
    setDropInsertIdx(null);
    if (!activeSermon) return;
    const rawPayload = e.dataTransfer?.getData('application/x-sermon-insert');
    if (rawPayload) {
      try {
        const item = JSON.parse(rawPayload);
        addBlock(item.type || 'scripture', item.title || '', item.content || '', insertAtIndex - 1);
        notify(`[${item.title || '자료'}] ${insertAtIndex + 1}번째 위치에 드롭 삽입 완료!`);
      } catch (_) {}
      setDragBlockIdx(-1);
      return;
    }
    if (dragBlockIdx >= 0) {
      const arr = [...(activeSermon.blocks || [])];
      if (dragBlockIdx < arr.length) {
        const [moved] = arr.splice(dragBlockIdx, 1);
        const dest = dragBlockIdx < insertAtIndex ? Math.max(0, insertAtIndex - 1) : Math.min(arr.length, insertAtIndex);
        arr.splice(dest, 0, moved);
        updateActiveSermon({ blocks: arr });
        notify('블록 위치를 이동했습니다.');
      }
    }
    setDragBlockIdx(-1);
  };

  const duplicateBlock = (idx) => {
    if (!activeSermon) return;
    const arr = [...(activeSermon.blocks || [])];
    const orig = arr[idx];
    if (!orig) return;
    arr.splice(idx + 1, 0, { ...orig, id: mkBlockId() });
    updateActiveSermon({ blocks: arr });
  };


  const moveBlock = (idx, delta) => {
    if (!activeSermon) return;
    const arr = [...(activeSermon.blocks || [])];
    const target = idx + delta;
    if (target < 0 || target >= arr.length) return;
    const [moved] = arr.splice(idx, 1);
    arr.splice(target, 0, moved);
    updateActiveSermon({ blocks: arr });
  };

  const deleteBlock = (blkId) => {
    if (!activeSermon) return;
    const next = (activeSermon.blocks || []).filter((b) => b.id !== blkId);
    updateActiveSermon({ blocks: next.length ? next : [{ id: mkBlockId(), type: 'body', title: '원고', content: '' }] });
  };

  // 4색 형광펜 적용 / 지우기 (선택 영역 드래그 후 클릭 OR 블록 전체 강조)
  const applyHighlighterPen = (colorId) => {
    if (!activeSermon) return;
    const blkId = focusedBlockId;
    const el = blkId ? blockTextareaRefs.current[blkId] : null;
    const blk = (activeSermon.blocks || []).find((b) => b.id === blkId);

    if (!el || !blk) {
      return notify('먼저 원고 블록 안에서 강조할 문장을 드래그해 선택해 주세요.');
    }

    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const raw = String(blk.content || '');

    if (end <= start) {
      // 텍스트를 선택하지 않은 상태면 블록 전체 요점 핀 토글
      if (colorId === 'clear') {
        updateBlock(blk.id, { content: stripHighlightMarkup(raw), pinnedHighlight: '' });
        notify('이 블록의 형광펜 표시를 모두 지웠습니다.');
      } else {
        const nextPin = blk.pinnedHighlight === colorId ? '' : colorId;
        updateBlock(blk.id, { pinnedHighlight: nextPin });
        const pal = highlightPalette.find((p) => p.id === colorId);
        notify(nextPin ? `블록 전체에 [${pal?.label}] 형광펜 강조를 적용했습니다.` : '블록 강조를 해제했습니다.');
      }
      return;
    }

    const selected = raw.slice(start, end);
    const cleanedSel = stripHighlightMarkup(selected);
    const replacement = colorId === 'clear' ? cleanedSel : `[[${colorId}|${cleanedSel}]]`;
    const nextContent = raw.slice(0, start) + replacement + raw.slice(end);
    updateBlock(blk.id, { content: nextContent });

    const pal = highlightPalette.find((p) => p.id === colorId);
    notify(colorId === 'clear' ? '선택 영역의 형광펜을 지웠습니다.' : `[${pal?.label}] 형광펜으로 하이라이트했습니다.`);

    requestAnimationFrame(() => {
      try {
        el.focus();
        el.setSelectionRange(start, start + replacement.length);
      } catch (_) {}
    });
  };

  const handleLookupBible = (e) => {
    e?.preventDefault?.();
    const q = bibleInput.trim();
    if (!q) return;
    const passageRes = lookupBiblePassage(q);
    if (passageRes) {
      setBibleErr('');
      setBibleResult(passageRes);
      return;
    }
    const kwRes = searchBibleKeyword(q, 40);
    if (kwRes.totalHits > 0) {
      setBibleErr('');
      setBibleResult(kwRes);
    } else {
      setBibleErr(`"${q}"에 해당하는 본문이나 관주 구절을 찾지 못했습니다.`);
    }
  };

  const formatParallelVersesText = (pObj, singleVerse = null) => {
    if (!pObj || pObj.mode !== 'passage') return '';
    const list = singleVerse ? [singleVerse] : pObj.verses;
    const lines = [singleVerse ? singleVerse.refLabel : pObj.refLabel];
    list.forEach((v) => {
      lines.push(`${v.num} ${v.text}`);
      if (showEasyKo) lines.push(`  [쉬운성경] ${toEasyKoreanVerse(v.refLabel, v.text)}`);
      if (showEnglish && enPassageData?.versesByNum?.[v.num]) lines.push(`  [${enPassageData.translation}] ${enPassageData.versesByNum[v.num]}`);
    });
    return lines.join('\n');
  };

  const handleInsertBibleBlock = (singleVerse = null) => {
    if (!bibleResult || bibleResult.mode !== 'passage' || !activeSermon) return;
    const title = singleVerse ? singleVerse.refLabel : bibleResult.refLabel;
    const content = formatParallelVersesText(bibleResult, singleVerse);
    addBlock('scripture', title, content);
    if (!activeSermon.passage) updateActiveSermon({ passage: bibleResult.refLabel });
    notify(`[${title}] 본문을 원고에 삽입했습니다.`);
  };

  const handleInsertVerseByVerse = () => {
    if (!bibleResult || bibleResult.mode !== 'passage' || !activeSermon) return;
    const generated = buildVerseByVerseBlocks(bibleResult);
    if (!generated.length) return;
    const arr = [...(activeSermon.blocks || [])];
    const focIdx = focusedBlockId ? arr.findIndex((b) => b.id === focusedBlockId) : -1;
    if (focIdx >= 0) arr.splice(focIdx + 1, 0, ...generated);
    else arr.push(...generated);
    updateActiveSermon({
      passage: activeSermon.passage || bibleResult.refLabel,
      blocks: arr
    });
    notify(`[${bibleResult.refLabel}] 절별 강해 블록 ${generated.length / 2}개 구절을 현재 위치 아래에 분해 삽입했습니다.`);
  };

  const speakOriginalWord = (w) => {
    if (!w || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(w.translit || w.pron);
      u.lang = 'en-US';
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  };

  const handleSyncFullDeckToWorshipLive = () => {
    if (!activeSermon) return;
    const res = syncSermonDeckToWorshipLive(activeSermon, vaultData?.ownerName || '');
    if (res.ok) {
      setLastLiveSentLabel(`자막 ${res.count}장 연동됨`);
      notify(`[예배 자막 연동] "${activeSermon.title}" (${res.count}슬라이드) 동기화 완료`);
    } else {
      notify('송출할 본문·대지·선포 말씀 블록을 먼저 작성해 주세요.');
    }
  };

  const handleBroadcastBlock = useCallback(
    (blk, nextBlk = null) => {
      if (!blk || !activeSermon) return;
      if (blk.type === 'cue') {
        const cueTxt = stripHighlightMarkup(blk.content || '').trim();
        sendStageCueToWorship(cueTxt);
        setLastLiveSentLabel(`큐: ${cueTxt.slice(0, 14)}`);
        notify(`[방송실 큐 전송] ${cueTxt}`);
        return;
      }
      const slide = blockToWorshipSlide(blk, activeSermon);
      const nextSlide = nextBlk && nextBlk.type !== 'cue' ? blockToWorshipSlide(nextBlk, activeSermon) : null;
      if (slide) {
        pushLiveSlideToWorship(slide, nextSlide, `설교 · ${activeSermon.title}`);
        setLastLiveSentLabel(`송출: ${slide.header}`);
        notify(`[예배 자막 송출] ${slide.header}`);
      }
    },
    [activeSermon, notify]
  );

  const handleSendQuickCue = (cueLabel, modeOverride = '') => {
    sendStageCueToWorship(cueLabel, modeOverride);
    setLastLiveSentLabel(cueLabel ? `큐: ${cueLabel}` : '호출 해제');
    notify(cueLabel ? `[방송실 큐 사인] ${cueLabel}` : '방송실 호출 배너를 해제했습니다.');
  };

  const handleSaveNewIllustration = (e) => {
    e.preventDefault();
    if (!newIllTitle.trim() || !newIllContent.trim()) return notify('예화 제목과 내용을 입력해 주세요.');
    const item = {
      id: mkId('ill'),
      title: newIllTitle.trim(),
      category: newIllCategory,
      tags: [],
      content: newIllContent.trim(),
      createdAt: new Date().toISOString()
    };
    commitVaultUpdate((prev) => ({ ...prev, illustrations: [item, ...(prev.illustrations || [])] }));
    setNewIllTitle('');
    setNewIllContent('');
    setNewIllOpen(false);
    notify('개인 예화 서랍에 암호화 저장되었습니다.');
  };

  const handleChangePassphrase = async (e) => {
    e.preventDefault();
    const { name, pass } = sessionCredRef.current;
    if (curPassChange !== pass) return notify('현재 암호가 일치하지 않습니다.');
    if (!newPassChange || newPassChange.length < 4) return notify('새 암호는 4자 이상 입력해 주세요.');
    if (newPassChange !== confirmPassChange) return notify('새 암호 확인이 일치하지 않습니다.');
    try {
      await saveEncryptedVault(accountKey || name, name, newPassChange, vaultData, { syncCloud: true });
      sessionCredRef.current = { name, pass: newPassChange };
      setCurPassChange('');
      setNewPassChange('');
      setConfirmPassChange('');
      notify('개인 암호가 변경되고 로컬+클라우드 전체 금고가 새 키로 재암호화되었습니다.');
    } catch (_) {
      notify('암호 변경 중 오류가 발생했습니다.');
    }
  };

  const handleDownloadEncryptedBackup = async () => {
    const { name } = sessionCredRef.current;
    const env = await exportEncryptedVaultEnvelopeAsync(name);
    if (!env) return notify('백업할 암호화 데이터가 없습니다.');
    const blob = new Blob([JSON.stringify(env, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `개인설교금고_암호화백업_${new Date().toISOString().slice(0, 10)}.hspvault`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    notify('AES-256 암호화 백업 파일(.hspvault) 다운로드 완료');
  };

  const handleImportEncryptedBackup = async (file) => {
    if (!file) return;
    try {
      const txt = await file.text();
      const env = JSON.parse(txt);
      const { name, pass } = sessionCredRef.current;
      const opened = await decryptVaultEnvelope(name, pass, env);
      await saveEncryptedVault(accountKey || name, name, pass, opened.payload, { syncCloud: true });
      setVaultData(opened.payload);
      setSelectedSermonId(opened.payload?.sermons?.[0]?.id || '');
      notify('암호화 백업 파일 복원 및 동기화 완료');
    } catch (err) {
      notify(err?.message || '현재 로그인한 이름·암호와 일치하는 백업 파일이 아닙니다.');
    }
  };

  const handleExportMarkdown = () => {
    if (!activeSermon) return;
    const md = sermonToMarkdown(activeSermon);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeSermon.title || '설교원고').replace(/[^\w가-힣\s-]/g, '')}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    notify('설교 원고(.md) 로컬 저장 완료');
  };

  const handleCopySmallGroupSheet = async () => {
    if (!activeSermon) return;
    try {
      await navigator.clipboard.writeText(sermonToSmallGroupSheet(activeSermon));
      notify('주일 말씀·소그룹 나눔 질문지를 클립보드에 복사했습니다.');
    } catch (_) {
      notify('클립보드 복사에 실패했습니다.');
    }
  };

  const pulpitBlocksMemo = useMemo(() => {
    return (activeSermon?.blocks || []).filter((b) =>
      pulpitDisplayMode === 'outline'
        ? ['point', 'scripture', 'proclamation', 'application', 'cue', 'prayer'].includes(b.type)
        : true
    );
  }, [activeSermon?.blocks, pulpitDisplayMode]);

  const selectPulpitBlock = useCallback(
    (idx) => {
      setPulpitFocusIdx(idx);
      if (pulpitAutoLiveSync) {
        const cur = pulpitBlocksMemo[idx];
        const nxt = pulpitBlocksMemo[idx + 1] || null;
        if (cur && ['point', 'scripture', 'proclamation', 'application', 'prayer', 'cue'].includes(cur.type)) {
          handleBroadcastBlock(cur, nxt);
        }
      }
    },
    [pulpitAutoLiveSync, pulpitBlocksMemo, handleBroadcastBlock]
  );

  useEffect(() => {
    if (!unlocked || activeView !== 'pulpit') return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        const nextIdx = Math.min(Math.max(0, pulpitBlocksMemo.length - 1), pulpitFocusIdx + 1);
        selectPulpitBlock(nextIdx);
        document.getElementById(`pulpit_blk_${nextIdx}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx = Math.max(0, pulpitFocusIdx - 1);
        selectPulpitBlock(prevIdx);
        document.getElementById(`pulpit_blk_${prevIdx}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [unlocked, activeView, pulpitBlocksMemo.length, pulpitFocusIdx, selectPulpitBlock]);

  const ui = isDark
    ? {
        root: 'bg-[#0A0B0E] text-[#ECEEF2]',
        chrome: 'bg-[#0F1116]',
        panel: 'bg-[#12141A]',
        canvas: 'bg-[#0C0D11]',
        border: 'border-white/[0.08]',
        borderStrong: 'border-white/[0.15]',
        textMuted: 'text-[#8B92A2]',
        textFaint: 'text-[#5C6373]',
        btn: 'bg-white/[0.05] hover:bg-white/[0.10] border-white/[0.10] text-[#E6E9F0]',
        btnActive: 'bg-[#F2F4F8] text-[#0A0B0E] border-[#F2F4F8]',
        accentBtn: 'bg-[#D4A853] hover:bg-[#E0B764] text-[#110E08] border-[#D4A853]',
        dangerBtn: 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/35 text-rose-300',
        input: 'bg-[#0A0C10] border-white/[0.12] text-white placeholder:text-white/30 focus:border-[#D4A853]',
        rowHover: 'hover:bg-white/[0.035]',
        rowActive: 'bg-white/[0.07] text-white'
      }
    : {
        root: 'bg-[#F6F5F1] text-[#15161A]',
        chrome: 'bg-[#FFFFFF]',
        panel: 'bg-[#FAF9F6]',
        canvas: 'bg-[#FFFFFF]',
        border: 'border-slate-900/[0.09]',
        borderStrong: 'border-slate-900/[0.18]',
        textMuted: 'text-[#616773]',
        textFaint: 'text-[#8F96A3]',
        btn: 'bg-slate-900/[0.04] hover:bg-slate-900/[0.09] border-slate-900/[0.11] text-[#181A20]',
        btnActive: 'bg-[#15161A] text-white border-[#15161A]',
        accentBtn: 'bg-[#9A6B1E] hover:bg-[#825816] text-white border-[#9A6B1E]',
        dangerBtn: 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30 text-rose-700',
        input: 'bg-white border-slate-900/[0.14] text-[#15161A] placeholder:text-slate-400 focus:border-[#9A6B1E]',
        rowHover: 'hover:bg-slate-900/[0.035]',
        rowActive: 'bg-slate-900/[0.06] text-[#15161A]'
      };

  const blockBarColor = (type) => {
    if (type === 'point') return 'bg-[#D4A853]';
    if (type === 'scripture') return 'bg-sky-500';
    if (type === 'proclamation') return 'bg-indigo-500';
    if (type === 'illustration') return 'bg-violet-500';
    if (type === 'application') return 'bg-emerald-500';
    if (type === 'cue') return 'bg-rose-500';
    if (type === 'prayer') return 'bg-amber-500';
    if (type === 'broadcast') return 'bg-amber-400';
    return isDark ? 'bg-white/15' : 'bg-slate-300';
  };

  // =====================================================================
  // A. 최초 진입 보안 잠금 게이트 (모바일 iOS Safari 완벽 대응 · 클라우드 금고 자동 감지)
  // =====================================================================
  if (!unlocked) {
    const statusBadge = vaultAvail.checking
      ? { label: '금고 확인중...', cls: 'border-white/20 text-zinc-400' }
      : vaultAvail.hasCloud && vaultAvail.hasLocal
      ? { label: 'LOCAL + CLOUD', cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500' }
      : vaultAvail.hasCloud
      ? { label: 'CLOUD SYNC', cls: 'border-sky-500/40 bg-sky-500/10 text-sky-400' }
      : vaultAvail.hasLocal
      ? { label: 'EXISTING VAULT', cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500' }
      : { label: 'NEW VAULT', cls: 'border-amber-500/40 bg-amber-500/10 text-amber-500' };

    return (
      <div ref={vaultRootRef} className={`h-[100dvh] w-full flex flex-col overflow-hidden font-sans antialiased ${ui.root}`}>
        <style>{`
          @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');
          @import url('https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css');
          @media (max-width: 767px) { input, textarea, select { font-size: 16px; } }
        `}</style>

        <header className={`shrink-0 min-h-[48px] pt-[env(safe-area-inset-top)] px-3 sm:px-4 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
          <div className="flex items-center gap-2 min-w-0">
            {typeof setIsSidebarOpen === 'function' && (
              <button type="button" onClick={() => setIsSidebarOpen(true)} className={`md:hidden w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.btn}`}>
                <Menu className="w-4 h-4" />
              </button>
            )}
            {onBack && (
              <button type="button" onClick={onBack} className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap ${ui.btn}`}>
                <ArrowLeft className="w-3.5 h-3.5" /> 돌아가기
              </button>
            )}
            <span className={`text-[11px] font-mono font-bold tracking-widest uppercase truncate whitespace-nowrap ${ui.textMuted}`}>
              SERMON VAULT
            </span>
          </div>

          <button
            type="button"
            onClick={() => setThemePref((p) => (p === 'system' ? 'dark' : p === 'dark' ? 'light' : 'system'))}
            className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-mono font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap ${ui.btn}`}
          >
            {isDark ? <Moon className="w-3.5 h-3.5 text-[#D4A853]" /> : <Sun className="w-3.5 h-3.5 text-amber-600" />}
            <span>{themePref === 'system' ? 'AUTO' : themePref === 'dark' ? 'DARK' : 'LIGHT'}</span>
          </button>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-[420px] space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold tracking-widest uppercase text-[#D4A853]">
                <Shield className="w-3.5 h-3.5" />
                <span>E2EE AES-256 · PC · MOBILE · TABLET SYNC</span>
              </div>
              <h1 className="text-[24px] font-black tracking-tight leading-tight">
                목회자 개인 설교 서재
              </h1>
              <p className={`text-[12.5px] leading-relaxed break-keep ${ui.textMuted}`}>
                기기에서 AES-256으로 암호화된 원고만 동일 계정의 PC·모바일·태블릿 간 동기화됩니다. 안전한 영구 보관을 위해 PC 로컬 폴더 백업 사용을 권장합니다.
              </p>
            </div>

            <form onSubmit={handleUnlockOrCreate} className={`p-5 sm:p-6 rounded-xl border space-y-4 ${ui.chrome} ${ui.borderStrong}`}>
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-dashed border-current/10">
                <span className="text-[12px] font-bold truncate">
                  {vaultAvail.exists ? '등록된 개인 금고 잠금 해제' : '새 개인 설교 금고 개설'}
                </span>
                <span className={`text-[9.5px] font-mono font-bold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${statusBadge.cls}`}>
                  {statusBadge.label}
                </span>
              </div>

              {vaultAvail.hasCloud && !vaultAvail.hasLocal && (
                <div className="px-3 py-2 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-400 text-[11.5px] leading-relaxed">
                  다른 기기(PC 등)에서 생성된 동일 계정 금고가 감지되었습니다. 기존 개인 암호를 입력하시면 그대로 이어서 열립니다.
                </div>
              )}

              <label className="block space-y-1.5">
                <span className={`text-[11px] font-bold block ${ui.textMuted}`}>로그인 이름 (소유자 식별)</span>
                <input
                  type="text"
                  value={loginName}
                  onChange={(e) => { setLoginName(e.target.value); setAuthError(''); }}
                  placeholder="이름을 입력하세요"
                  autoComplete="username"
                  className={`w-full h-10 px-3 rounded-lg border text-[16px] md:text-[13.5px] font-semibold outline-none ${ui.input}`}
                />
              </label>

              <label className="block space-y-1.5">
                <span className={`text-[11px] font-bold block ${ui.textMuted}`}>개인 암호 (종단간 복호화 키)</span>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={passphrase}
                    onChange={(e) => { setPassphrase(e.target.value); setAuthError(''); }}
                    placeholder="4자 이상 개인 암호 입력"
                    autoComplete="current-password"
                    className={`w-full h-10 pl-3 pr-10 rounded-lg border text-[16px] md:text-[13.5px] font-semibold outline-none ${ui.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1 cursor-pointer ${ui.textMuted}`}
                    aria-label="암호 표시 전환"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              {!vaultAvail.exists && !vaultAvail.checking && loginName.trim().length > 0 && (
                <label className="block space-y-1.5">
                  <span className={`text-[11px] font-bold block ${ui.textMuted}`}>개인 암호 확인</span>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={confirmPass}
                    onChange={(e) => { setConfirmPass(e.target.value); setAuthError(''); }}
                    placeholder="암호를 한 번 더 입력하세요"
                    autoComplete="new-password"
                    className={`w-full h-10 px-3 rounded-lg border text-[16px] md:text-[13.5px] font-semibold outline-none ${ui.input}`}
                  />
                </label>
              )}

              {authError && (
                <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-400 text-[12px] font-semibold">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className={`w-full h-10 rounded-lg border text-[13px] font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${ui.accentBtn}`}
              >
                <Lock className="w-4 h-4" />
                <span>
                  {authLoading
                    ? '암호화 금고 검증 중...'
                    : vaultAvail.exists
                    ? '암호 인증 후 설교 서재 열기'
                    : '개인 암호화 금고 생성 및 시작'}
                </span>
              </button>

              <p className={`text-[11px] leading-relaxed ${ui.textFaint}`}>
                서버에는 암호화된 데이터만 동기화되며 암호 평문은 절대 저장되지 않습니다. PC에서 [로컬 폴더 자동 백업]을 연결해 두시면 더욱 안전합니다.
              </p>
            </form>
          </div>
        </main>
      </div>
    );
  }

  // =====================================================================
  // B. 강단 선포 전용 화면 (PULPIT MODE v4.0 — 형광펜 하이라이트 + 자막 자동 연동)
  // =====================================================================
  if (activeView === 'pulpit' && activeSermon) {
    const targetSec = Math.max(5, Number(activeSermon.targetMinutes) || 30) * 60;
    const remainSec = targetSec - pulpitElapsedSec;
    const isOvertime = remainSec < 0;
    const timePct = Math.min(100, Math.round((pulpitElapsedSec / targetSec) * 100));

    const readPct = pulpitBlocksMemo.length > 0 ? Math.round(((Math.min(pulpitFocusIdx, pulpitBlocksMemo.length - 1) + 1) / pulpitBlocksMemo.length) * 100) : 0;
    const paceLabel =
      !pulpitRunning && pulpitElapsedSec === 0
        ? '대기중'
        : isOvertime
        ? '시간 초과'
        : readPct - timePct >= 10
        ? '여유 있음'
        : timePct - readPct >= 14
        ? '속도 높이기'
        : '적정 페이싱';

    const pulpitPalette =
      settings.pulpitTheme === 'sepia'
        ? { bg: 'bg-[#F4ECD8] text-[#2B2118]', chrome: 'bg-[#EAE0C8] border-[#D6C7A9]', muted: 'text-[#6E5C49]', focusBg: 'bg-[#E6D9BE]/75 border-[#B48232]' }
        : settings.pulpitTheme === 'light'
        ? { bg: 'bg-[#FFFFFF] text-[#111216]', chrome: 'bg-[#F7F7F5] border-slate-200', muted: 'text-slate-500', focusBg: 'bg-amber-50 border-amber-500' }
        : { bg: 'bg-[#08090C] text-[#F2F3F5]', chrome: 'bg-[#0E1015] border-white/10', muted: 'text-zinc-400', focusBg: 'bg-white/[0.05] border-[#D4A853]' };

    const fontFamilyCss =
      settings.pulpitFont === 'serif'
        ? "'MaruBuri', 'Noto Serif KR', Georgia, serif"
        : "'Pretendard', -apple-system, sans-serif";

    const pointBlocks = pulpitBlocksMemo
      .map((b, idx) => ({ ...b, idx }))
      .filter((b) => ['point', 'scripture', 'proclamation'].includes(b.type));

    return (
      <div ref={pulpitWrapRef} className={`h-[100dvh] w-full flex flex-col overflow-hidden antialiased ${pulpitPalette.bg}`}>
        <style>{`
          @media print {
            .no-print { display: none !important; }
            body, html { background: #fff !important; color: #000 !important; height: auto !important; overflow: visible !important; }
            .pulpit-block { break-inside: avoid; border: none !important; opacity: 1 !important; }
          }
        `}</style>

        <header className={`no-print shrink-0 border-b px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 ${pulpitPalette.chrome}`}>
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => { setPulpitRunning(false); setActiveView('editor'); }}
              className="h-8 px-2.5 rounded-lg border border-current/15 text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> 편집으로
            </button>
            <div className="inline-flex rounded-lg border border-current/15 overflow-hidden text-[10.5px] font-bold">
              <button type="button" onClick={() => { setPulpitDisplayMode('manuscript'); setPulpitFocusIdx(0); }} className={`h-7 px-2.5 cursor-pointer whitespace-nowrap ${pulpitDisplayMode === 'manuscript' ? 'bg-[#D4A853] text-black font-black' : ''}`}>전체 원고</button>
              <button type="button" onClick={() => { setPulpitDisplayMode('outline'); setPulpitFocusIdx(0); }} className={`h-7 px-2.5 cursor-pointer whitespace-nowrap ${pulpitDisplayMode === 'outline' ? 'bg-[#D4A853] text-black font-black' : ''}`}>핵심 대지</button>
            </div>
            <button
              type="button"
              onClick={() => {
                setPulpitAutoLiveSync((v) => !v);
                notify(!pulpitAutoLiveSync ? '강단 자막 자동 연동 ON' : '강단 자막 자동 연동 OFF');
              }}
              className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                pulpitAutoLiveSync ? 'bg-emerald-500 border-emerald-400 text-black' : 'border-current/20'
              }`}
            >
              <Radio className="w-3 h-3" />
              <span>자막 연동 {pulpitAutoLiveSync ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className={`px-3 py-1 rounded-lg border font-mono text-[18px] sm:text-[22px] font-black tabular-nums leading-none ${
              isOvertime ? 'bg-rose-600 border-rose-500 text-white animate-pulse' : remainSec <= 180 ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'border-current/15'
            }`}>
              {formatTimerClock(remainSec)}
              {isOvertime && <span className="text-[10px] ml-1.5">OVER</span>}
            </div>
            <button type="button" onClick={() => setPulpitRunning((v) => !v)} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${pulpitRunning ? 'bg-amber-500 text-black' : 'bg-emerald-500 text-black'}`}>
              {pulpitRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{pulpitRunning ? '일시정지' : '시작'}</span>
            </button>
            <button type="button" onClick={() => { setPulpitRunning(false); setPulpitElapsedSec(0); }} className="h-8 w-8 rounded-lg border border-current/15 flex items-center justify-center cursor-pointer" title="초기화">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`hidden xl:inline-block text-[10.5px] font-mono mr-1 ${pulpitPalette.muted}`}>{clockNow} · {paceLabel}</span>
            <button type="button" onClick={() => updateSettings({ pulpitFontSize: Math.max(18, settings.pulpitFontSize - 2) })} className="h-7 px-2 rounded border border-current/15 text-[11px] font-mono font-bold cursor-pointer">A-</button>
            <span className="text-[10.5px] font-mono font-bold w-6 text-center">{settings.pulpitFontSize}</span>
            <button type="button" onClick={() => updateSettings({ pulpitFontSize: Math.min(36, settings.pulpitFontSize + 2) })} className="h-7 px-2 rounded border border-current/15 text-[11px] font-mono font-bold cursor-pointer">A+</button>
            <button type="button" onClick={() => updateSettings({ pulpitFont: settings.pulpitFont === 'serif' ? 'sans' : 'serif' })} className="h-7 px-2 rounded border border-current/15 text-[10.5px] font-bold cursor-pointer whitespace-nowrap">
              {settings.pulpitFont === 'serif' ? '명조체' : '고딕체'}
            </button>
            <div className="inline-flex rounded border border-current/15 overflow-hidden text-[10px] font-bold">
              {[{ id: 'dark', l: '다크' }, { id: 'sepia', l: '세피아' }, { id: 'light', l: '화이트' }].map((pt) => (
                <button key={pt.id} type="button" onClick={() => updateSettings({ pulpitTheme: pt.id })} className={`h-7 px-2 cursor-pointer ${settings.pulpitTheme === pt.id ? 'bg-[#D4A853] text-black font-black' : ''}`}>{pt.l}</button>
              ))}
            </div>
            <button type="button" onClick={() => window.print()} className="h-7 px-2 rounded border border-current/15 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap">
              <Printer className="w-3.5 h-3.5" /> 인쇄
            </button>
            <button
              type="button"
              onClick={() => {
                if (!document.fullscreenElement) pulpitWrapRef.current?.requestFullscreen?.().catch(() => {});
                else document.exitFullscreen?.().catch(() => {});
              }}
              className="h-7 px-2 rounded border border-current/15 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              {pulpitFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        <div className={`no-print shrink-0 border-b px-3 sm:px-5 py-1.5 flex items-center gap-1.5 overflow-x-auto no-sb text-[10.5px] ${pulpitPalette.chrome}`}>
          <span className={`font-mono font-bold uppercase tracking-wider shrink-0 mr-1 ${pulpitPalette.muted}`}>BOOTH CUE:</span>
          {[
            { label: '반주 진입', text: '강단 큐: 잔잔한 건반 반주 진입해 주세요', mode: '' },
            { label: '조명 다운', text: '강단 큐: 기도 분위기 조명 다운 부탁드립니다', mode: '' },
            { label: '본문 자막', text: `강단 큐: 본문(${activeSermon.passage || ''}) 자막 띄워주세요`, mode: '' },
            { label: '화면 암전', text: '강단 큐: 화면 암전(블랙)', mode: 'black' },
            { label: '화면 복귀', text: '', mode: 'live' },
            { label: '결단 찬양', text: `강단 큐: 결단 찬양(${activeMinistry.responseSong || '찬양팀'}) 준비`, mode: '' },
            { label: '호출 해제', text: '', mode: '' }
          ].map((qc) => (
            <button key={qc.label} type="button" onClick={() => handleSendQuickCue(qc.text, qc.mode)} className="h-6 px-2.5 rounded border border-current/15 hover:bg-[#D4A853]/20 font-bold whitespace-nowrap shrink-0 cursor-pointer">
              {qc.label}
            </button>
          ))}
        </div>

        <div className="no-print h-[3px] w-full bg-current/10 shrink-0">
          <div style={{ width: `${timePct}%` }} className={`h-full transition-all duration-300 ${isOvertime ? 'bg-rose-500' : 'bg-[#D4A853]'}`} />
        </div>

        <div className="flex-1 min-h-0 flex overflow-hidden">
          {isDesktop && pointBlocks.length > 0 && (
            <aside className="no-print w-56 shrink-0 border-r border-current/10 p-4 overflow-y-auto space-y-2">
              <div className={`text-[10px] font-mono font-bold uppercase tracking-widest ${pulpitPalette.muted}`}>OUTLINE JUMP</div>
              {pointBlocks.map((pb) => (
                <button
                  key={pb.id}
                  type="button"
                  onClick={() => {
                    selectPulpitBlock(pb.idx);
                    document.getElementById(`pulpit_blk_${pb.idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                    pulpitFocusIdx === pb.idx ? 'bg-[#D4A853]/20 text-[#D4A853] font-bold' : `${pulpitPalette.muted} hover:opacity-100`
                  }`}
                >
                  <div className="truncate">{stripHighlightMarkup(pb.title || pb.content)}</div>
                </button>
              ))}
              {activeMinistry.responseSong && (
                <div className="pt-4 mt-4 border-t border-current/10 space-y-1">
                  <div className={`text-[9.5px] font-mono uppercase ${pulpitPalette.muted}`}>결단 찬양</div>
                  <div className="text-[11.5px] font-bold">{activeMinistry.responseSong}</div>
                </div>
              )}
            </aside>
          )}

          <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-10 py-8 sm:py-12">
            <article style={{ fontFamily: fontFamilyCss }} className="max-w-[780px] mx-auto space-y-6 pb-28">
              <div className="space-y-2 pb-6 border-b border-current/15">
                {activeSermon.series && (
                  <div className={`text-[13px] font-mono font-bold tracking-wider uppercase ${pulpitPalette.muted}`}>
                    {activeSermon.series} · {activeSermon.preachDate} · {activeSermon.serviceType}
                  </div>
                )}
                <h1 className="text-[30px] sm:text-[38px] font-black leading-tight break-keep">{activeSermon.title}</h1>
                {activeSermon.passage && <div className="text-[18px] font-bold text-[#D4A853]">{activeSermon.passage}</div>}
                {activeSermon.bigIdea && (
                  <div className="mt-3 pl-4 border-l-[3px] border-[#D4A853] text-[17px] font-semibold opacity-90 break-keep">
                    {activeSermon.bigIdea}
                  </div>
                )}
              </div>

              {pulpitBlocksMemo.map((blk, idx) => {
                const isFocused = pulpitFocusIdx === idx;
                const canPush = ['point', 'scripture', 'proclamation', 'application', 'prayer', 'cue'].includes(blk.type);
                const pinPal = blk.pinnedHighlight ? highlightPalette.find((p) => p.id === blk.pinnedHighlight) : null;
                return (
                  <div
                    id={`pulpit_blk_${idx}`}
                    key={blk.id}
                    onClick={() => selectPulpitBlock(idx)}
                    style={pinPal ? { boxShadow: `inset 4px 0 0 ${pinPal.dot}` } : undefined}
                    className={`pulpit-block relative rounded-xl px-5 py-4 transition-all cursor-pointer border ${
                      isFocused ? pulpitPalette.focusBg : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    {canPush && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleBroadcastBlock(blk, pulpitBlocksMemo[idx + 1] || null); }}
                        className="no-print absolute top-3 right-3 h-6 px-2 rounded border border-current/20 hover:bg-[#D4A853] hover:text-black text-[10px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-2.5 h-2.5" />
                        <span>{blk.type === 'cue' ? '큐 전송' : '자막 송출'}</span>
                      </button>
                    )}

                    {blk.type === 'cue' ? (
                      <div className="text-[15px] font-mono font-black text-rose-500 tracking-wide pr-20">
                        {stripHighlightMarkup(blk.content)}
                      </div>
                    ) : blk.type === 'point' ? (
                      <div className="space-y-1 pr-20">
                        <div className="text-[11px] font-mono font-bold tracking-widest uppercase text-[#D4A853]">{blk.title}</div>
                        <div style={{ fontSize: `${settings.pulpitFontSize + 4}px`, lineHeight: 1.35 }} className="font-black break-keep">
                          <HighlightedTextRenderer text={blk.content} themeOverride={settings.pulpitTheme} palette={highlightPalette} />
                        </div>
                      </div>
                    ) : blk.type === 'proclamation' ? (
                      <div className="pl-4 border-l-[3px] border-indigo-500 space-y-1.5 pr-20">
                        <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-indigo-400">{blk.title || '선포 말씀 · 회중 합독'}</div>
                        <p style={{ fontSize: `${settings.pulpitFontSize + 2}px`, lineHeight: 1.5 }} className="font-black whitespace-pre-line break-keep">
                          <HighlightedTextRenderer text={blk.content} themeOverride={settings.pulpitTheme} palette={highlightPalette} />
                        </p>
                      </div>
                    ) : blk.type === 'scripture' ? (
                      <div className="pl-4 border-l-[3px] border-sky-500 space-y-1.5 pr-20">
                        <div className="text-[12px] font-mono font-bold uppercase text-sky-400">{blk.title || 'SCRIPTURE'}</div>
                        <p style={{ fontSize: `${settings.pulpitFontSize - 1}px`, lineHeight: settings.pulpitLineHeight }} className="whitespace-pre-line break-keep font-semibold">
                          <HighlightedTextRenderer text={blk.content} themeOverride={settings.pulpitTheme} palette={highlightPalette} />
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {blk.title && (
                          <div className={`text-[12px] font-mono font-bold uppercase tracking-wider ${
                            blk.type === 'application' ? 'text-emerald-500' : blk.type === 'illustration' ? 'text-violet-400' : pulpitPalette.muted
                          }`}>
                            {blk.title}
                          </div>
                        )}
                        <p style={{ fontSize: `${settings.pulpitFontSize}px`, lineHeight: settings.pulpitLineHeight }} className="whitespace-pre-line break-keep">
                          <HighlightedTextRenderer text={blk.content} themeOverride={settings.pulpitTheme} palette={highlightPalette} />
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}

              {activeMinistry.benedictionNote && (
                <div className="pt-4 border-t border-current/15 text-[14px] font-mono opacity-75">
                  [파송 · 축도 메모] {activeMinistry.benedictionNote}
                </div>
              )}
            </article>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================================
  // C. 원고 본문 에디터 렌더러 (일반 모드 & 풀스크린 원고 집중 모드 공용)
  // =====================================================================
  const renderManuscriptEditorBody = (isFocusOverlay = false) => {
    if (!activeSermon) {
      return (
        <div className="max-w-[680px] mx-auto py-8 sm:py-14 space-y-5">
          <div className={`p-5 sm:p-7 rounded-2xl border space-y-4 ${ui.panel} ${ui.borderStrong}`}>
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-widest text-[#D4A853]">
                <BookOpen className="w-3.5 h-3.5" /> PRIVATE SERMON VAULT · READY
              </div>
              <h2 className="text-[20px] sm:text-[22px] font-black tracking-tight break-keep">
                깨끗한 설교 서재가 준비되었습니다
              </h2>
              <p className={`text-[12.5px] leading-relaxed break-keep ${ui.textMuted}`}>
                목업 데이터 없이 바로 첫 설교를 집필할 수 있습니다. 아래 설교학 템플릿을 선택해 새 설교를 시작하세요.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SERMON_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleCreateSermonFromTemplate(tpl)}
                  className={`p-3.5 rounded-xl border text-left transition-all active:scale-[0.99] cursor-pointer space-y-1 ${ui.chrome} ${ui.border} hover:border-[#D4A853]`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-black">{tpl.label}</span>
                    <Plus className="w-4 h-4 text-[#D4A853] shrink-0" />
                  </div>
                  <p className={`text-[11px] leading-snug break-keep ${ui.textMuted}`}>{tpl.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }
    const widthCls = isFocusOverlay
      ? focusWidth === 'narrow'
        ? 'max-w-[640px]'
        : focusWidth === 'wide'
        ? 'max-w-[920px]'
        : 'max-w-[760px]'
      : 'max-w-[740px]';
    const editorFontCss =
      isFocusOverlay && focusFont === 'serif'
        ? "'MaruBuri', 'Noto Serif KR', Georgia, serif"
        : "'Pretendard', -apple-system, sans-serif";

    return (
      <div style={{ fontFamily: editorFontCss }} className={`${widthCls} mx-auto space-y-5 pb-28`}>
        {/* PC 사용 권고 / PC 로컬 폴더 자동 백업 권고 컴팩트 배너 */}
        {!isFocusOverlay && !dismissPcNotice && (
          !isDesktop ? (
            <div className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-[11.5px] ${ui.panel} ${ui.border}`}>
              <div className="min-w-0 leading-snug">
                <span className="font-bold text-[#D4A853]">PC 사용 권장 · </span>
                <span className={ui.textMuted}>
                  동일 계정 간 자동 암호화 동기화 중입니다. 장문 집필 및 안전한 영구 로컬 폴더 백업은 PC에서 진행해 주세요.
                </span>
              </div>
              <button type="button" onClick={() => setDismissPcNotice(true)} className="p-1 opacity-55 hover:opacity-100 shrink-0 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : pcFolderSupported && !pcBackupActive ? (
            <div className={`px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-[11.5px] ${ui.panel} ${ui.border}`}>
              <div className="flex items-center gap-2 min-w-0">
                <FolderSync className="w-4 h-4 text-[#D4A853] shrink-0" />
                <span className="truncate">
                  <strong className="font-bold">PC 로컬 폴더 자동 백업 권장:</strong>{' '}
                  <span className={ui.textMuted}>
                    {pcBackupDirName ? `[${pcBackupDirName}] 폴더 권한을 다시 연결하면` : 'PC 백업 폴더를 연결하면'} 저장할 때마다 암호화 백업(.hspvault)이 자동 저장됩니다.
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" onClick={handleConnectPcBackupFolder} className={`h-7 px-2.5 rounded-md border text-[11px] font-black whitespace-nowrap cursor-pointer ${ui.accentBtn}`}>
                  {pcBackupDirName ? '폴더 재연결' : 'PC 폴더 연결'}
                </button>
                <button type="button" onClick={() => setDismissPcNotice(true)} className="p-1 opacity-55 hover:opacity-100 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : null
        )}

        {/* 설교 헤더 메타 */}
        <div className={`space-y-3.5 pb-5 border-b ${ui.border}`}>
          {!isFocusOverlay && (
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 text-[11px]">
              <div className="flex items-center gap-1 min-w-0">
                <select
                  value={activeSermon.serviceType || serviceTypeOptions[0] || '주일 대예배'}
                  onChange={(e) => updateActiveSermon({ serviceType: e.target.value })}
                  className={`flex-1 min-w-0 h-8 sm:h-7 px-2 rounded-md border font-bold outline-none truncate ${ui.input}`}
                >
                  {serviceTypeOptions.map((sv) => <option key={sv} value={sv}>{sv}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => { setCategoryModalTab('services'); setCategoryModalOpen(true); }}
                  title="예배 · 설교 분류 카테고리 추가·수정"
                  className={`h-8 sm:h-7 w-8 sm:w-7 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${ui.btn}`}
                >
                  <Plus className="w-3.5 h-3.5 text-[#D4A853]" />
                </button>
              </div>
              <input
                type="date"
                value={activeSermon.preachDate || ''}
                onChange={(e) => updateActiveSermon({ preachDate: e.target.value })}
                className={`h-8 sm:h-7 px-2 rounded-md border font-mono outline-none min-w-0 ${ui.input}`}
              />
              <select
                value={activeSermon.status || 'drafting'}
                onChange={(e) => updateActiveSermon({ status: e.target.value })}
                className={`h-8 sm:h-7 px-2 rounded-md border font-bold outline-none ${ui.input}`}
              >
                {SERMON_STATUS_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>

              <div className="inline-flex items-center justify-end sm:justify-start gap-1 sm:ml-auto font-mono text-[11px]">
                <Clock className="w-3.5 h-3.5 text-[#D4A853] shrink-0" />
                <span className="font-bold whitespace-nowrap">{draftAnalysis.estLabel}</span>
                <span className={ui.textFaint}>/</span>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={activeSermon.targetMinutes || 30}
                  onChange={(e) => updateActiveSermon({ targetMinutes: Number(e.target.value) })}
                  className={`w-11 h-7 sm:h-6 px-1 rounded border text-center font-mono outline-none ${ui.input}`}
                />
                <span className={ui.textFaint}>분</span>
              </div>
            </div>
          )}

          <input
            type="text"
            value={activeSermon.title || ''}
            onChange={(e) => updateActiveSermon({ title: e.target.value })}
            placeholder="설교 제목을 입력하세요"
            className="w-full bg-transparent text-[26px] sm:text-[32px] font-black tracking-tight outline-none placeholder:opacity-35"
          />

          {!isFocusOverlay && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={activeSermon.passage || ''}
                    onChange={(e) => updateActiveSermon({ passage: e.target.value })}
                    placeholder="성경 본문 (예: 시편 23:1-6)"
                    className={`flex-1 min-w-0 h-8 px-2.5 rounded-md border text-[16px] md:text-[12px] font-semibold outline-none ${ui.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const res = lookupBiblePassage(activeSermon.passage);
                      if (!res) return notify('본문 형식을 확인해 주세요. (예: 시편 23:1-6)');
                      setBibleInput(activeSermon.passage);
                      setBibleResult(res);
                      addBlock('scripture', res.refLabel, res.formattedText);
                      notify(`[${res.refLabel}] 본문 블록 추가 완료`);
                    }}
                    className={`h-8 px-2.5 rounded-md border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
                  >
                    본문 불러오기
                  </button>
                </div>
                <input
                  type="text"
                  value={activeSermon.series || ''}
                  onChange={(e) => updateActiveSermon({ series: e.target.value })}
                  placeholder="시리즈명 (예: 시편 강해)"
                  className={`h-8 px-2.5 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`}
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(activeSermon.tags || []).map((tg) => (
                  <span key={tg} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${ui.panel} ${ui.border}`}>
                    <span>#{tg}</span>
                    <button type="button" onClick={() => updateActiveSermon({ tags: (activeSermon.tags || []).filter((x) => x !== tg) })} className="opacity-50 hover:opacity-100 cursor-pointer">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && tagDraft.trim()) {
                      e.preventDefault();
                      const clean = tagDraft.trim().replace(/^#/, '');
                      if (clean && !(activeSermon.tags || []).includes(clean)) {
                        updateActiveSermon({ tags: [...(activeSermon.tags || []), clean] });
                      }
                      setTagDraft('');
                    }
                  }}
                  placeholder="+ 주제 태그 (Enter)"
                  className={`h-6 w-28 px-2 rounded border border-dashed text-[11px] bg-transparent outline-none ${ui.border} ${ui.textMuted}`}
                />
              </div>
            </>
          )}

          <div className="space-y-1 pt-0.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#D4A853]">
                BIG IDEA · 이 설교의 핵심 한 문장
              </span>
              {!isFocusOverlay && String(activeSermon.bigIdea || '').trim() && (
                <button
                  type="button"
                  onClick={() => {
                    pushLiveSlideToWorship({
                      id: `bi_${Date.now()}`,
                      header: '오늘의 핵심 말씀',
                      text: activeSermon.bigIdea.trim(),
                      sub: `${activeSermon.title || ''}${activeSermon.passage ? ` · ${activeSermon.passage}` : ''}`
                    }, null, activeSermon.title);
                    notify('핵심 한 문장을 예배 자막으로 송출했습니다.');
                  }}
                  className="text-[10px] font-mono font-bold text-[#D4A853] hover:underline cursor-pointer"
                >
                  자막 송출 →
                </button>
              )}
            </div>
            <input
              type="text"
              value={activeSermon.bigIdea || ''}
              onChange={(e) => updateActiveSermon({ bigIdea: e.target.value })}
              placeholder="회중이 예배당 문을 나서며 반드시 기억해야 할 단 한 문장..."
              className={`w-full h-9 px-3 rounded-md border text-[16px] md:text-[13px] font-semibold outline-none ${ui.input}`}
            />
          </div>
        </div>

        {/* Sticky 형광펜(Highlighter Pen) & 읽기 뷰 툴바 — 모바일 초슬림 1줄+접기 / PC·태블릿 풀바 */}
        <div className="sticky top-0 z-20 -mx-1 sm:-mx-2">
          {/* 모바일 전용: 접힘 상태일 때 우측 미니 플로팅 칩 (원고 가림 0%) */}
          {mobileHlCollapsed ? (
            <div className="md:hidden flex items-center justify-end gap-1.5 py-0.5">
              <button
                type="button"
                onClick={() => setMobileHlCollapsed(false)}
                className={`h-7 px-2.5 rounded-full border shadow-sm text-[11px] font-bold inline-flex items-center gap-1.5 backdrop-blur-md cursor-pointer ${ui.panel} ${ui.borderStrong}`}
              >
                <Highlighter className="w-3.5 h-3.5 text-[#D4A853]" />
                <span>형광펜 열기</span>
              </button>
              <button
                type="button"
                onClick={() => { setHighlightPreviewAll((v) => !v); setFocusedBlockId(''); }}
                className={`h-7 px-2.5 rounded-full border shadow-sm text-[11px] font-bold cursor-pointer ${highlightPreviewAll ? ui.accentBtn : ui.panel} ${ui.borderStrong}`}
              >
                {highlightPreviewAll ? '편집' : '읽기뷰'}
              </button>
            </div>
          ) : (
            /* 모바일 전용: 초슬림 1줄 가로 스와이프 형광펜 바 (높이 38px) */
            <div className={`md:hidden px-2 py-1.5 rounded-xl border flex items-center gap-1.5 backdrop-blur-md shadow-sm ${ui.panel} ${ui.borderStrong}`}>
              <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto no-sb">
                {highlightPalette.map((hp) => (
                  <button
                    key={hp.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyHighlighterPen(hp.id)}
                    className={`h-7 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer ${ui.btn}`}
                  >
                    <span style={{ backgroundColor: hp.dot }} className="w-2.5 h-2.5 rounded-full shrink-0" />
                    <span>{hp.label}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyHighlighterPen('clear')}
                  title="형광펜 지우기"
                  className={`h-7 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer ${ui.btn}`}
                >
                  <Eraser className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => { addBlock('broadcast', '송출 전용 자막', ''); notify('현재 포인터 아래에 [송출 전용 자막] 블록을 추가했습니다.'); }}
                  className={`h-7 px-2 rounded-lg border text-[10.5px] font-black inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer ${ui.accentBtn}`}
                >
                  <Monitor className="w-3 h-3" /> +자막
                </button>
                <button
                  type="button"
                  onClick={vaultStt.toggleRecording}
                  className={`h-7 px-2 rounded-lg border text-[10.5px] font-black inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer ${
                    vaultStt.isRecording ? 'bg-rose-600 border-rose-500 text-white animate-pulse' : 'bg-emerald-600 border-emerald-500 text-white'
                  }`}
                >
                  <Mic className="w-3 h-3" /> {vaultStt.isRecording ? '음성중지' : '음성집필'}
                </button>
              </div>
              <div className={`flex items-center gap-1 shrink-0 pl-1 border-l ${ui.border}`}>
                <button
                  type="button"
                  onClick={() => { setHighlightPreviewAll((v) => !v); setFocusedBlockId(''); }}
                  className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${highlightPreviewAll ? ui.accentBtn : ui.btn}`}
                >
                  {highlightPreviewAll ? '편집' : '읽기'}
                </button>
                <button
                  type="button"
                  onClick={() => { setCategoryModalTab('highlights'); setCategoryModalOpen(true); }}
                  title="형광펜·예배 카테고리 수정·추가"
                  className={`h-7 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`}
                >
                  <Sliders className="w-3.5 h-3.5 text-[#D4A853]" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileHlCollapsed(true)}
                  title="형광펜 바 접기"
                  className={`h-7 w-6 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`}
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* PC · 태블릿 전용: 기존 풀 형광펜 툴바 + 카테고리 관리 버튼 */}
          <div className={`hidden md:flex px-3 py-2 rounded-xl border flex-wrap items-center justify-between gap-2 backdrop-blur-md ${ui.panel} ${ui.borderStrong}`}>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`text-[10.5px] font-bold inline-flex items-center gap-1 mr-0.5 ${ui.textMuted}`}>
                <Highlighter className="w-3.5 h-3.5 text-[#D4A853]" /> 형광펜
              </span>
              {highlightPalette.map((hp) => (
                <button
                  key={hp.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyHighlighterPen(hp.id)}
                  className={`h-6.5 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${ui.btn}`}
                  title={`문장 드래그 후 클릭하여 [${hp.label}] 형광펜 칠하기 (미선택 시 블록 전체 강조)`}
                >
                  <span style={{ backgroundColor: hp.dot }} className="w-2.5 h-2.5 rounded-full shrink-0" />
                  <span>{hp.label}</span>
                </button>
              ))}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHighlighterPen('clear')}
                className={`h-6.5 px-2 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${ui.btn}`}
                title="선택 영역 또는 블록 형광펜 지우기"
              >
                <Eraser className="w-3 h-3" /> 지우기
              </button>
              <button
                type="button"
                onClick={() => { setCategoryModalTab('highlights'); setCategoryModalOpen(true); }}
                className={`h-6.5 px-2 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${ui.btn}`}
                title="형광펜 및 예배 분류 카테고리 추가·수정·삭제"
              >
                <Sliders className="w-3 h-3 text-[#D4A853]" /> 카테고리 관리
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <div className={`inline-flex rounded-md border overflow-hidden text-[9.5px] font-bold ${ui.border}`}>
                <button
                  type="button"
                  disabled={vaultStt.isRecording}
                  onClick={() => vaultStt.setEngineMode('tinyasr')}
                  className={`h-6.5 px-1.5 cursor-pointer disabled:opacity-50 ${vaultStt.engineMode === 'tinyasr' ? 'bg-emerald-600 text-white' : ui.textMuted}`}
                  title="TinyASR 36MB 오프라인 AI 음성 집필"
                >
                  AI
                </button>
                <button
                  type="button"
                  disabled={vaultStt.isRecording}
                  onClick={() => vaultStt.setEngineMode('browser')}
                  className={`h-6.5 px-1.5 cursor-pointer disabled:opacity-50 ${vaultStt.engineMode === 'browser' ? 'bg-sky-600 text-white' : ui.textMuted}`}
                  title="브라우저 기본 음성 인식"
                >
                  기본
                </button>
              </div>
              <button
                type="button"
                onClick={vaultStt.toggleRecording}
                className={`h-6.5 px-2.5 rounded-md border text-[10.5px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  vaultStt.isRecording ? 'bg-rose-600 border-rose-500 text-white animate-pulse' : 'bg-emerald-600 border-emerald-500 text-white'
                }`}
                title="현재 커서 위치에 실시간 음성 집필 (TinyASR 오프라인 AI)"
              >
                <Mic className="w-3 h-3" />
                <span>{vaultStt.isRecording ? '음성 중지' : '음성 집필'}</span>
              </button>
              <button
                type="button"
                disabled={vaultStt.fileBusy}
                onClick={() => vaultAudioFileRef.current?.click()}
                className={`h-6.5 px-2 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50 ${ui.btn}`}
                title="설교 구상 녹음 파일(MP3/M4A/WAV)을 암호화 원고로 변환"
              >
                <Upload className="w-3 h-3 text-[#D4A853]" />
                <span>{vaultStt.fileBusy ? `${vaultStt.filePct}%` : '녹음→원고'}</span>
              </button>
              <button
                type="button"
                onClick={() => { addBlock('broadcast', '송출 전용 자막', ''); notify('현재 포인터 아래에 [송출 전용 자막] 블록을 추가했습니다.'); }}
                className={`h-6.5 px-2.5 rounded-md border text-[10.5px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.accentBtn}`}
                title="예배당 화면(프로젝터/LED)으로만 보낼 송출 전용 자막 블록 추가"
              >
                <Monitor className="w-3 h-3" /> + 송출자막
              </button>
              <button
                type="button"
                onClick={() => { setHighlightPreviewAll((v) => !v); setFocusedBlockId(''); }}
                className={`h-6.5 px-2.5 rounded-md border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${
                  highlightPreviewAll ? ui.accentBtn : ui.btn
                }`}
              >
                {highlightPreviewAll ? '편집 모드' : '형광펜 읽기 뷰'}
              </button>
            </div>
          </div>
        </div>

        <input
          ref={vaultAudioFileRef}
          type="file"
          accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) vaultStt.transcribeAudioFile(f);
          }}
          className="hidden"
        />

        {(vaultStt.modelStatus === 'loading' || vaultStt.fileBusy || vaultStt.isRecording || vaultStt.detectedRefs.length > 0) && (
          <div className={`px-3 py-2 rounded-xl border space-y-1.5 text-[11px] ${ui.panel} ${ui.borderStrong}`}>
            {(vaultStt.modelStatus === 'loading' || vaultStt.fileBusy) && (
              <div className="space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-emerald-500">
                    {vaultStt.fileBusy ? '설교 녹음 파일 오프라인 AI 변환 중...' : (vaultStt.loadStage || 'TinyASR 한국어 모델 로딩 중...')}
                  </span>
                  <span className="font-mono">{vaultStt.fileBusy ? vaultStt.filePct : vaultStt.loadPct}%</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden bg-current/10">
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${vaultStt.fileBusy ? vaultStt.filePct : vaultStt.loadPct}%` }} />
                </div>
              </div>
            )}
            {vaultStt.isRecording && (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-black text-emerald-500 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  {vaultStt.engineMode === 'tinyasr' && vaultStt.modelStatus === 'ready' ? 'TinyASR AI 음성 집필 중' : '브라우저 STT 음성 집필 중'}
                </span>
                <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-current/10">
                  <div className="h-full bg-[#D4A853] transition-all duration-75" style={{ width: `${Math.max(4, vaultStt.audioLevel)}%` }} />
                </div>
                <button type="button" onClick={vaultStt.stopRecording} className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold text-[10px] cursor-pointer shrink-0">중지</button>
              </div>
            )}
            {vaultStt.isRecording && vaultStt.interimText && (
              <div className="text-[12px] font-medium opacity-90">
                <span className="text-[#D4A853] font-bold mr-1">인식 중:</span>
                {vaultStt.interimText}
              </div>
            )}
            {vaultStt.detectedRefs.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className={`text-[10px] font-bold ${ui.textMuted}`}>음성 감지 본문:</span>
                {vaultStt.detectedRefs.map((rf) => (
                  <button
                    key={rf}
                    type="button"
                    onClick={() => handleInsertDetectedVaultRef(rf)}
                    className={`h-5.5 px-2 rounded border text-[10px] font-bold cursor-pointer ${ui.accentBtn}`}
                  >
                    + {rf}
                  </button>
                ))}
                <button type="button" onClick={vaultStt.clearDetectedRefs} className={`ml-auto text-[10px] underline cursor-pointer ${ui.textFaint}`}>지우기</button>
              </div>
            )}
          </div>
        )}

        {/* 대지 목차 빠른 점프 + 현재 스마트 삽입 포인터 안내 */}
        {!isFocusOverlay && (() => {
          const blocksList = activeSermon.blocks || [];
          const focIdx = focusedBlockId ? blocksList.findIndex((b) => b.id === focusedBlockId) : -1;
          const jumpNodes = blocksList
            .map((b, i) => ({ ...b, idx: i }))
            .filter((b) => b.type === 'point' || b.type === 'scripture' || b.type === 'broadcast');
          return (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
              <div className="flex items-center gap-1 overflow-x-auto no-sb max-w-full">
                {jumpNodes.length > 0 && (
                  <>
                    <span className={`font-mono font-bold uppercase shrink-0 mr-0.5 ${ui.textFaint}`}>목차:</span>
                    {jumpNodes.map((jn) => (
                      <button
                        key={jn.id}
                        type="button"
                        onClick={() => {
                          setFocusedBlockId(jn.id);
                          document.getElementById(`edit_blk_${jn.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className={`h-6 px-2 rounded border font-semibold max-w-[160px] truncate shrink-0 cursor-pointer ${
                          focusedBlockId === jn.id ? ui.btnActive : ui.btn
                        }`}
                      >
                        {jn.type === 'broadcast' ? '[자막] ' : ''}{stripHighlightMarkup(jn.title || jn.content || `#${jn.idx + 1}`)}
                      </button>
                    ))}
                  </>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0 font-mono">
                <span className={`px-2 py-0.5 rounded border ${ui.panel} ${ui.border} ${ui.textMuted}`}>
                  삽입 위치: {focIdx >= 0 ? `#${focIdx + 1} 블록 아래` : '맨 끝'}
                </span>
                {focIdx >= 0 && (
                  <button type="button" onClick={() => setFocusedBlockId('')} className={`underline cursor-pointer ${ui.textFaint}`}>
                    맨 끝으로
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* 현재 설교에서 형광펜으로 칠한 핵심 요점 칩 요약 */}
        {activeSermonHighlights.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[10px] font-mono font-bold uppercase ${ui.textFaint}`}>KEY POINTS:</span>
            {activeSermonHighlights.slice(0, 8).map((hl, idx) => {
              const pal = highlightPalette.find((p) => p.id === hl.color) || highlightPalette[0];
              return (
                <button
                  key={`${hl.blockId}_${idx}`}
                  type="button"
                  onClick={() => {
                    setHighlightPreviewAll(false);
                    setFocusedBlockId(hl.blockId);
                    setTimeout(() => blockTextareaRefs.current[hl.blockId]?.focus(), 30);
                  }}
                  className={`max-w-[240px] truncate px-2 py-0.5 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${ui.panel} ${ui.border}`}
                >
                  <span style={{ backgroundColor: pal.dot }} className="w-2 h-2 rounded-full shrink-0" />
                  <span className="truncate">{hl.text}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* 구조화 블록 에디터 (중간 드래그 앤 드롭 · 호버 +삽입 · 송출 ON/OFF · 성경구절 자동감지) */}
        <div className="space-y-1.5">
          {/* 최상단 드롭 존 (index 0) */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDropInsertIdx(0); }}
            onDragLeave={() => setDropInsertIdx((cur) => (cur === 0 ? null : cur))}
            onDrop={(e) => handleDropAtGap(e, 0)}
            className={`transition-all rounded-full ${dropInsertIdx === 0 ? 'h-3 bg-[#D4A853]/70 my-1' : 'h-1.5'}`}
          />
          {(activeSermon.blocks || []).map((blk, idx) => {
            const blkSec = estimateBlockSeconds(blk, settings.readingCpm);
            const btMeta = BLOCK_TYPES.find((bt) => bt.id === blk.type) || BLOCK_TYPES[2];
            const broadcastOn = isBlockBroadcastOn(blk);
            const canLiveSend = broadcastOn || blk.type === 'cue' || blk.type === 'broadcast';
            const detectedRefMatch =
              blk.type !== 'scripture' && focusedBlockId === blk.id
                ? String(blk.content || '').match(/([가-힣]{1,6}\s*\d+\s*(?:장|편|:)\s*\d+(?:\s*[-~]\s*\d+)?)/)
                : null;
            const detectedPassageObj = detectedRefMatch ? lookupBiblePassage(detectedRefMatch[1]) : null;
            const hasInlineHl = /\[\[([a-z0-9_-]{1,24})\|/.test(String(blk.content || ''));
            const isEditingThis = focusedBlockId === blk.id && !highlightPreviewAll;
            const showHighlightedRender = (highlightPreviewAll || (hasInlineHl && !isEditingThis)) && String(blk.content || '').trim().length > 0;
            const pinPal = blk.pinnedHighlight ? highlightPalette.find((p) => p.id === blk.pinnedHighlight) : null;

            const bodyTypographyCls =
              blk.type === 'point'
                ? 'text-[18px] font-black tracking-tight'
                : blk.type === 'proclamation'
                ? 'text-[16.5px] font-extrabold text-indigo-400'
                : blk.type === 'cue'
                ? 'text-[13px] font-mono font-bold text-rose-500'
                : blk.type === 'scripture'
                ? 'text-[14.5px] font-semibold'
                : '';

            return (
              <React.Fragment key={blk.id}>
              <div
                id={`edit_blk_${blk.id}`}
                draggable={!isFocusOverlay}
                onDragStart={(e) => {
                  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) { e.preventDefault(); return; }
                  setDragBlockIdx(idx);
                }}
                onDragEnd={() => { setDragBlockIdx(-1); setDropInsertIdx(null); }}
                style={pinPal ? { backgroundColor: isDark ? `${pinPal.dot}14` : `${pinPal.dot}24` } : undefined}
                className={`group relative pl-4 pr-2 py-2.5 border-b rounded-r-lg space-y-1.5 transition-colors ${
                  dragBlockIdx === idx ? 'opacity-45' : ''
                } ${
                  blk.type === 'broadcast' ? (isDark ? 'bg-amber-500/[0.06]' : 'bg-amber-50/75') : ''
                } ${focusedBlockId === blk.id ? (isDark ? 'ring-1 ring-[#D4A853]/30' : 'ring-1 ring-[#9A6B1E]/25') : ''} ${ui.border}`}
              >
                <span
                  style={pinPal ? { backgroundColor: pinPal.dot } : undefined}
                  className={`absolute left-0 top-2.5 bottom-3 w-[3px] rounded-full ${pinPal ? '' : blockBarColor(blk.type)}`}
                />

                {/* 반응형 블록 헤더 — 모바일 2단 분리(겹침 0%) · 데스크톱 깔끔한 1행 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
                      {!isFocusOverlay && (
                        <span className={`hidden sm:inline-flex cursor-grab opacity-40 group-hover:opacity-90 shrink-0 ${ui.textMuted}`} title="드래그하여 원하는 위치로 이동">
                          <GripVertical className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <span className={`text-[10px] font-mono font-bold shrink-0 ${ui.textFaint}`}>#{idx + 1}</span>
                      <select
                        value={blk.type}
                        onChange={(e) => updateBlock(blk.id, { type: e.target.value })}
                        className={`h-6.5 max-w-[144px] sm:max-w-[175px] px-1.5 rounded-md border text-[11px] sm:text-[10px] font-mono font-bold outline-none shrink-0 truncate cursor-pointer ${ui.panel} ${ui.border} ${ui.textMuted}`}
                      >
                        {BLOCK_TYPES.map((bt) => <option key={bt.id} value={bt.id}>{bt.short} · {bt.label}</option>)}
                      </select>
                      {/* 데스크톱에서는 소제목 입력을 1행에 바로 배치 */}
                      <input
                        type="text"
                        value={blk.title || ''}
                        onChange={(e) => updateBlock(blk.id, { title: e.target.value })}
                        placeholder="소제목"
                        className={`hidden md:block flex-1 min-w-[64px] bg-transparent text-[12px] font-bold outline-none truncate ${ui.textMuted}`}
                      />
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {/* 데스크톱 전용 송출 컨트롤 (모바일은 아래 2행에 깔끔하게 분리) */}
                      <div className="hidden md:flex items-center gap-1 shrink-0">
                        {blkSec > 0 && (
                          <span className={`text-[10px] font-mono mr-0.5 whitespace-nowrap ${ui.textFaint}`}>~{formatShortDuration(blkSec)}</span>
                        )}
                        {!isFocusOverlay && blk.type !== 'cue' && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextVal = !broadcastOn;
                              updateBlock(blk.id, { broadcastEnabled: nextVal });
                              notify(nextVal ? `#${idx + 1} 블록을 예배 자막 송출 대상에 포함했습니다.` : `#${idx + 1} 블록을 송출에서 제외했습니다.`);
                            }}
                            className={`h-5.5 px-1.5 rounded border text-[9.5px] font-mono font-bold cursor-pointer whitespace-nowrap ${
                              broadcastOn ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500' : `${ui.panel} ${ui.border} ${ui.textFaint}`
                            }`}
                            title="예배 자막 일괄 연동 시 이 블록 포함 여부"
                          >
                            {broadcastOn ? '송출 ON' : '송출 OFF'}
                          </button>
                        )}
                        {!isFocusOverlay && canLiveSend && (
                          <button
                            type="button"
                            onClick={() => handleBroadcastBlock(blk, activeSermon.blocks[idx + 1] || null)}
                            className={`h-5.5 px-2 rounded border text-[9.5px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                              blk.type === 'cue' ? ui.dangerBtn : ui.btn
                            }`}
                          >
                            <Send className="w-2.5 h-2.5" />
                            <span>{blk.type === 'cue' ? '큐' : '즉시송출'}</span>
                          </button>
                        )}
                      </div>

                      {/* 블록 유틸리티 아이콘 (항상 겹침 없이 우측 정렬) */}
                      <div className="flex items-center gap-0.5 md:opacity-55 md:group-hover:opacity-100 transition-opacity shrink-0">
                        <button
                          type="button"
                          onClick={() => updateBlock(blk.id, { pinnedHighlight: blk.pinnedHighlight ? '' : (highlightPalette[0]?.id || 'y') })}
                          className={`p-1 cursor-pointer ${blk.pinnedHighlight ? 'text-[#D4A853]' : 'hover:text-[#D4A853]'}`}
                          title="블록 전체 핵심 요점 강조"
                        >
                          <Pin className="w-3.5 h-3.5 md:w-3 md:h-3" />
                        </button>
                        <button type="button" onClick={() => addBlock('body', '', '', idx)} className="p-1 hover:text-[#D4A853] cursor-pointer" title="아래에 블록 삽입"><Plus className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => duplicateBlock(idx)} className="hidden sm:inline-flex p-1 hover:text-[#D4A853] cursor-pointer" title="복제"><Copy className="w-3 h-3" /></button>
                        <button type="button" disabled={idx === 0} onClick={() => moveBlock(idx, -1)} className="p-1 disabled:opacity-20 cursor-pointer" title="위로"><ChevronUp className="w-3.5 h-3.5" /></button>
                        <button type="button" disabled={idx === activeSermon.blocks.length - 1} onClick={() => moveBlock(idx, 1)} className="p-1 disabled:opacity-20 cursor-pointer" title="아래로"><ChevronDown className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => deleteBlock(blk.id)} className="p-1 hover:text-rose-400 cursor-pointer" title="삭제"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>

                  {/* 모바일 전용 2행: 소제목 + 예상시간 + 송출 ON/OFF + 즉시송출 (여유 공간 100% 확보) */}
                  <div className="flex md:hidden items-center justify-between gap-2 min-w-0">
                    <input
                      type="text"
                      value={blk.title || ''}
                      onChange={(e) => updateBlock(blk.id, { title: e.target.value })}
                      placeholder="소제목 입력..."
                      className={`flex-1 min-w-0 h-7 px-2 rounded-md border border-transparent focus:border-current/15 bg-black/[0.025] dark:bg-white/[0.03] text-[12px] font-bold outline-none ${ui.textMuted}`}
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      {blkSec > 0 && (
                        <span className={`text-[10px] font-mono whitespace-nowrap ${ui.textFaint}`}>~{formatShortDuration(blkSec)}</span>
                      )}
                      {!isFocusOverlay && blk.type !== 'cue' && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextVal = !broadcastOn;
                            updateBlock(blk.id, { broadcastEnabled: nextVal });
                            notify(nextVal ? `#${idx + 1} 블록을 예배 자막 송출 대상에 포함했습니다.` : `#${idx + 1} 블록을 송출에서 제외했습니다.`);
                          }}
                          className={`h-6 px-2 rounded-md border text-[10px] font-mono font-bold cursor-pointer whitespace-nowrap ${
                            broadcastOn ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400' : `${ui.panel} ${ui.border} ${ui.textFaint}`
                          }`}
                        >
                          {broadcastOn ? '송출 ON' : '송출 OFF'}
                        </button>
                      )}
                      {!isFocusOverlay && canLiveSend && (
                        <button
                          type="button"
                          onClick={() => handleBroadcastBlock(blk, activeSermon.blocks[idx + 1] || null)}
                          className={`h-6 px-2 rounded-md border text-[10px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                            blk.type === 'cue' ? ui.dangerBtn : ui.btn
                          }`}
                        >
                          <Send className="w-2.5 h-2.5" />
                          <span>{blk.type === 'cue' ? '큐' : '즉시송출'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {showHighlightedRender ? (
                  <div
                    onClick={() => {
                      setHighlightPreviewAll(false);
                      setFocusedBlockId(blk.id);
                      setTimeout(() => blockTextareaRefs.current[blk.id]?.focus(), 25);
                    }}
                    style={blk.type === 'body' && isFocusOverlay ? { fontSize: `${focusFontSize}px` } : undefined}
                    className={`w-full min-h-[36px] py-0.5 whitespace-pre-line leading-[1.8] break-keep cursor-text ${bodyTypographyCls || 'text-[15px]'}`}
                    title="클릭하여 편집"
                  >
                    <HighlightedTextRenderer text={blk.content} isDark={isDark} palette={highlightPalette} />
                  </div>
                ) : (
                  <AutoGrowTextarea
                    inputRef={{
                      get current() { return blockTextareaRefs.current[blk.id]; },
                      set current(el) { blockTextareaRefs.current[blk.id] = el; }
                    }}
                    value={blk.content || ''}
                    onChange={(e) => updateBlock(blk.id, { content: e.target.value })}
                    onFocus={() => setFocusedBlockId(blk.id)}
                    placeholder={btMeta.placeholder}
                    minHeight={blk.type === 'point' || blk.type === 'cue' ? 30 : 48}
                    className={`leading-[1.8] break-keep ${bodyTypographyCls || (isFocusOverlay ? '' : 'text-[15px]')}`}
                  />
                )}

                {blk.type === 'cue' && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {PULPIT_CUE_SNIPPETS.map((sn) => (
                      <button key={sn} type="button" onClick={() => updateBlock(blk.id, { content: sn })} className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer ${ui.btn}`}>
                        {sn}
                      </button>
                    ))}
                  </div>
                )}

                {detectedPassageObj && (
                  <div className={`mt-1 px-2.5 py-1.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-[11px] ${ui.panel} ${ui.borderStrong}`}>
                    <span className="font-bold text-sky-400">
                      본문 구절 감지: {detectedPassageObj.refLabel} ({detectedPassageObj.verses.length}절)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        addBlock('scripture', detectedPassageObj.refLabel, detectedPassageObj.formattedText, idx);
                        notify(`[${detectedPassageObj.refLabel}] 본문 블록을 바로 아래에 삽입했습니다.`);
                      }}
                      className={`h-6 px-2.5 rounded border text-[10.5px] font-black cursor-pointer ${ui.accentBtn}`}
                    >
                      + 본문 블록 바로 아래 삽입
                    </button>
                  </div>
                )}
              </div>

              {/* 블록 사이 중간 드롭존 & 호버 "+ 여기에 삽입" 바 */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDropInsertIdx(idx + 1); }}
                onDragLeave={() => setDropInsertIdx((cur) => (cur === idx + 1 ? null : cur))}
                onDrop={(e) => handleDropAtGap(e, idx + 1)}
                className={`group/gap relative flex items-center justify-center transition-all ${
                  dropInsertIdx === idx + 1 ? 'py-2' : 'py-0.5'
                }`}
              >
                <div className={`w-full transition-all rounded-full ${
                  dropInsertIdx === idx + 1
                    ? 'h-1.5 bg-[#D4A853] shadow-[0_0_10px_#D4A853]'
                    : 'h-[1px] bg-transparent group-hover/gap:bg-[#D4A853]/40'
                }`} />
                {!isFocusOverlay && dropInsertIdx !== idx + 1 && (
                  <div className={`absolute z-10 opacity-0 group-hover/gap:opacity-100 transition-opacity flex items-center gap-1 px-2 py-0.5 rounded-full border shadow-sm text-[9.5px] font-bold ${ui.chrome} ${ui.borderStrong}`}>
                    <button type="button" onClick={() => addBlock('body', '', '', idx)} className="hover:text-[#D4A853] cursor-pointer">+본문</button>
                    <span className="opacity-30">·</span>
                    <button type="button" onClick={() => addBlock('point', '', '', idx)} className="hover:text-[#D4A853] cursor-pointer">+대지</button>
                    <span className="opacity-30">·</span>
                    <button type="button" onClick={() => addBlock('scripture', '', '', idx)} className="hover:text-sky-400 cursor-pointer">+성경</button>
                    <span className="opacity-30">·</span>
                    <button type="button" onClick={() => addBlock('broadcast', '송출 전용 자막', '', idx)} className="hover:text-amber-400 cursor-pointer">+송출자막</button>
                    <span className="opacity-30">·</span>
                    <button type="button" onClick={() => addBlock('illustration', '', '', idx)} className="hover:text-violet-400 cursor-pointer">+예화</button>
                  </div>
                )}
              </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* + 블록 추가 스트립 */}
        <div className="pt-1 space-y-2">
          <span className={`text-[10px] font-mono font-bold uppercase tracking-widest block ${ui.textFaint}`}>+ ADD SERMON BLOCK</span>
          <div className="flex flex-wrap gap-1.5">
            {BLOCK_TYPES.map((bt) => (
              <button key={bt.id} type="button" onClick={() => addBlock(bt.id)} className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.btn}`}>
                <Plus className="w-3 h-3 text-[#D4A853]" />
                <span>{bt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 예배 연계 · 찬양 추천 · 목장 나눔 질문지 부속 카드 */}
        {!isFocusOverlay && (
          <div className={`rounded-xl border overflow-hidden ${ui.panel} ${ui.border}`}>
            <button type="button" onClick={() => setMinistryOpen((v) => !v)} className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer">
              <div>
                <div className="text-[12px] font-bold">예배 연계 · 찬양 추천 · 목장 나눔 질문지</div>
                <div className={`text-[10.5px] mt-0.5 ${ui.textMuted}`}>결단 찬양, 축도 메모, 소그룹 나눔 질문 3문항을 함께 보관합니다.</div>
              </div>
              {ministryOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
            </button>

            {ministryOpen && (
              <div className={`px-4 pb-4 pt-3 border-t space-y-3 ${ui.border}`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>설교 전 찬양 / 찬송</span>
                    <input type="text" value={activeMinistry.openingHymn || ''} onChange={(e) => updateActiveSermon({ ministry: { ...activeMinistry, openingHymn: e.target.value } })} placeholder="예: 찬송가 569장" className={`w-full h-8 px-2.5 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                  </label>
                  <label className="space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>설교 후 결단 찬양</span>
                    <input type="text" value={activeMinistry.responseSong || ''} onChange={(e) => updateActiveSermon({ ministry: { ...activeMinistry, responseSong: e.target.value } })} placeholder="예: 주의 은혜라" className={`w-full h-8 px-2.5 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>강단 축도 · 파송 안내 메모</span>
                  <input type="text" value={activeMinistry.benedictionNote || ''} onChange={(e) => updateActiveSermon({ ministry: { ...activeMinistry, benedictionNote: e.target.value } })} placeholder="예: 축도 전 성도들과 오늘의 암송 구절 합독" className={`w-full h-8 px-2.5 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                </label>
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>소그룹 · 목장 나눔 질문 (3문항)</span>
                    <button type="button" onClick={handleCopySmallGroupSheet} className={`h-6 px-2 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                      <Copy className="w-3 h-3" /> 나눔지 복사
                    </button>
                  </div>
                  {activeMinistry.smallGroupQuestions.map((q, qIdx) => (
                    <input
                      key={qIdx}
                      type="text"
                      value={q}
                      onChange={(e) => {
                        const nextQs = [...activeMinistry.smallGroupQuestions];
                        nextQs[qIdx] = e.target.value;
                        updateActiveSermon({ ministry: { ...activeMinistry, smallGroupQuestions: nextQs } });
                      }}
                      placeholder={`나눔 질문 ${qIdx + 1}`}
                      className={`w-full h-8 px-2.5 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // =====================================================================
  // D. 풀스크린 원고 집중 모드 (Full-Screen Distraction-Free Focus Overlay)
  // =====================================================================
  if (focusMode && activeSermon) {
    return (
      <div ref={focusWrapRef} className={`fixed inset-0 z-[320] flex flex-col overflow-hidden antialiased ${ui.canvas} ${isDark ? 'text-[#ECEEF2]' : 'text-[#15161A]'}`}>
        <header className={`shrink-0 h-11 px-3 sm:px-5 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setFocusMode(false);
                if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
              }}
              className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap ${ui.btn}`}
            >
              <Minimize2 className="w-3.5 h-3.5" /> 집중 모드 종료
            </button>
            <span className={`hidden sm:inline text-[11px] font-mono truncate ${ui.textMuted}`}>
              {activeSermon.passage || '원고 집중 집필'} · 예상 {draftAnalysis.estLabel} · {draftAnalysis.totalChars.toLocaleString()}자
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className={`hidden md:inline-flex rounded-md border overflow-hidden text-[10px] font-bold ${ui.border}`}>
              {[{ id: 'narrow', l: '좁게' }, { id: 'standard', l: '표준' }, { id: 'wide', l: '넓게' }].map((w) => (
                <button key={w.id} type="button" onClick={() => setFocusWidth(w.id)} className={`h-7 px-2 cursor-pointer ${focusWidth === w.id ? ui.btnActive : ui.textMuted}`}>{w.l}</button>
              ))}
            </div>

            <button
              type="button"
              onClick={vaultStt.toggleRecording}
              className={`h-7 px-2.5 rounded-md border text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                vaultStt.isRecording ? 'bg-rose-600 border-rose-500 text-white animate-pulse' : 'bg-emerald-600 border-emerald-500 text-white'
              }`}
            >
              <Mic className="w-3 h-3" />
              <span>{vaultStt.isRecording ? '음성 중지' : '음성 집필'}</span>
            </button>
            <button type="button" onClick={() => setFocusFont((f) => (f === 'serif' ? 'sans' : 'serif'))} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
              {focusFont === 'serif' ? '명조체' : '고딕체'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!document.fullscreenElement) focusWrapRef.current?.requestFullscreen?.().catch(() => {});
                else document.exitFullscreen?.().catch(() => {});
              }}
              className={`h-7 px-2.5 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${osFullscreen ? ui.accentBtn : ui.btn}`}
            >
              <Maximize2 className="w-3 h-3" />
              <span className="hidden sm:inline">{osFullscreen ? '전체화면 해제' : 'OS 전체화면'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-10 py-8 sm:py-10">
          {renderManuscriptEditorBody(true)}
        </main>

        {toast && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[999] px-4 py-2 rounded-lg bg-[#14161D] border border-white/15 text-white text-[11.5px] font-bold shadow-2xl whitespace-nowrap max-w-[92vw] truncate">
            {toast}
          </div>
        )}
      </div>
    );
  }

  // =====================================================================
  // E. 메인 워크스페이스 (EDITOR | ANALYTICS | SERIES | VAULT)
  // =====================================================================
  const renderSermonListRail = () => (
    <div className="h-full flex flex-col overflow-hidden">
      <div className={`p-3 border-b space-y-2 shrink-0 ${ui.border}`}>
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[10px] font-mono font-bold tracking-widest uppercase ${ui.textMuted}`}>
            SERMONS ({filteredSermons.length})
          </span>
          <div className="relative">
            <button type="button" onClick={() => setShowNewMenu((v) => !v)} className={`h-7 px-2.5 rounded-md border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${ui.accentBtn}`}>
              <Plus className="w-3.5 h-3.5" /> 새 설교
            </button>
            {showNewMenu && (
              <div className={`absolute right-0 top-9 z-[120] w-64 rounded-xl border shadow-2xl p-1.5 space-y-0.5 ${ui.chrome} ${ui.borderStrong}`}>
                <div className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>설교학 템플릿 선택</div>
                {SERMON_TEMPLATES.map((tpl) => (
                  <button key={tpl.id} type="button" onClick={() => handleCreateSermonFromTemplate(tpl)} className={`w-full px-2.5 py-2 rounded-lg text-left cursor-pointer ${ui.rowHover}`}>
                    <div className="text-[12px] font-bold">{tpl.label}</div>
                    <div className={`text-[10px] mt-0.5 leading-snug ${ui.textMuted}`}>{tpl.desc}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="relative">
          <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${ui.textFaint}`} />
          <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="제목 · 본문 · 태그 검색" className={`w-full h-8 pl-8 pr-2.5 rounded-md border text-[16px] md:text-[11.5px] outline-none ${ui.input}`} />
        </div>

        {seriesList.length > 0 && (
          <select value={seriesFilter} onChange={(e) => setSeriesFilter(e.target.value)} className={`w-full h-7 px-2 rounded-md border text-[11px] font-semibold outline-none ${ui.input}`}>
            <option value="ALL">전체 시리즈 보기</option>
            {seriesList.map((sr) => <option key={sr} value={sr}>{sr}</option>)}
          </select>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pb-20 md:pb-4 divide-y divide-current/[0.06]">
        {filteredSermons.length === 0 && (
          <div className="p-6 text-center space-y-2.5">
            <div className={`text-[12.5px] font-bold ${ui.textMuted}`}>
              {searchQuery.trim() ? '검색된 설교가 없습니다.' : '등록된 설교가 아직 없습니다.'}
            </div>
            <button
              type="button"
              onClick={() => handleCreateSermonFromTemplate(SERMON_TEMPLATES[0])}
              className={`h-9 px-3.5 rounded-lg border text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${ui.accentBtn}`}
            >
              <Plus className="w-3.5 h-3.5" /> 첫 설교 바로 작성하기
            </button>
          </div>
        )}
        {filteredSermons.map((s) => {
          const sel = activeSermon?.id === s.id;
          const stMeta = SERMON_STATUS_OPTIONS.find((o) => o.id === s.status) || SERMON_STATUS_OPTIONS[0];
          const brief = analyzeSermonDraft(s, settings.readingCpm);
          return (
            <div
              key={s.id}
              onClick={() => { setSelectedSermonId(s.id); if (!isDesktop) setMobileSubTab('editor'); }}
              className={`px-3 py-2.5 cursor-pointer transition-colors space-y-1 ${sel ? ui.rowActive : ui.rowHover}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[12.5px] font-bold truncate">{s.title || '제목 없는 설교'}</span>
                <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteSermon(s.id); }} className="p-1 opacity-35 hover:opacity-100 hover:text-rose-400 cursor-pointer shrink-0" title="삭제">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <div className={`text-[11px] truncate ${ui.textMuted}`}>{s.passage || '본문 미지정'} {s.series ? `· ${s.series}` : ''}</div>
              <div className="flex items-center justify-between text-[10px] font-mono pt-0.5">
                <span className={ui.textFaint}>{s.preachDate} · {brief.estLabel}</span>
                <span className={`px-1.5 py-[1px] rounded border font-bold ${
                  s.status === 'ready' ? 'border-emerald-500/40 text-emerald-500' : s.status === 'preached' ? 'border-sky-500/40 text-sky-400' : `${ui.border} ${ui.textMuted}`
                }`}>
                  {stMeta.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderAssistRail = () => (
    <div className="h-full flex flex-col overflow-hidden">
      <div className={`shrink-0 h-10 px-1.5 border-b grid grid-cols-5 gap-1 items-center ${ui.border}`}>
        {[
          { id: 'bible', label: '성경·대조' },
          { id: 'lexicon', label: '원어' },
          { id: 'galaxy', label: '은하계' },
          { id: 'exegesis', label: '주해·코치' },
          { id: 'illustrations', label: '예화' }
        ].map((tb) => (
          <button key={tb.id} type="button" onClick={() => setAssistTab(tb.id)} className={`h-7 rounded text-[10px] font-bold whitespace-nowrap cursor-pointer ${assistTab === tb.id ? ui.btnActive : ui.textMuted}`}>
            {tb.label}
          </button>
        ))}
      </div>

      <div style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 pb-24 md:pb-6 space-y-3">
        {assistTab === 'bible' && (
          <div className="space-y-3">
            <form onSubmit={handleLookupBible} className="space-y-2">
              <div className="flex gap-1.5">
                <input type="text" value={bibleInput} onChange={(e) => setBibleInput(e.target.value)} placeholder="구절(시편 23:1-6) 또는 단어(목자)" className={`flex-1 min-w-0 h-8 px-2.5 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                <button type="submit" className={`h-8 px-3 rounded-md border text-[11px] font-black whitespace-nowrap shrink-0 cursor-pointer ${ui.accentBtn}`}>검색</button>
              </div>
              <div className="flex items-center justify-between gap-1 flex-wrap text-[10px]">
                <div className="flex items-center gap-1">
                  <span className={`px-2 py-0.5 rounded border font-bold ${ui.panel} ${ui.border}`}>개역개정</span>
                  <button type="button" onClick={() => setShowEasyKo((v) => !v)} className={`px-2 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap ${showEasyKo ? ui.btnActive : ui.btn}`}>쉬운성경</button>
                  <button type="button" onClick={() => setShowEnglish((v) => !v)} className={`px-2 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap ${showEnglish ? ui.btnActive : ui.btn}`}>영어성경</button>
                </div>
                {showEnglish && (
                  <select value={enTranslation} onChange={(e) => setEnTranslation(e.target.value)} className={`h-5 px-1.5 rounded border text-[9.5px] font-mono font-bold outline-none ${ui.input}`}>
                    <option value="web">WEB</option>
                    <option value="kjv">KJV</option>
                    <option value="bbe">BBE(쉬운영어)</option>
                  </select>
                )}
              </div>
            </form>

            {matchedPassageLexicon.length > 0 && (
              <div className="space-y-1">
                <span className={`text-[9.5px] font-mono font-bold uppercase block ${ui.textMuted}`}>본문 관련 원어 (클릭 시 팝업 카드)</span>
                <div className="flex items-center gap-1 flex-wrap">
                  {matchedPassageLexicon.slice(0, 6).map((w) => (
                    <button key={w.code} type="button" onClick={() => setActiveLexiconCard(w)} className={`px-2 py-0.5 rounded border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                      <span className="text-[#D4A853] font-mono text-[9.5px]">{w.code}</span>
                      <span>{w.pron.split('/')[0].trim()}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {bibleErr && <div className="text-[11px] text-rose-400 font-semibold">{bibleErr}</div>}

            {bibleResult?.mode === 'passage' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className="text-[12px] font-black text-[#D4A853]">{bibleResult.refLabel}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => handleInsertBibleBlock(null)} className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap cursor-pointer ${ui.btn}`}>+ 대조 삽입</button>
                    <button type="button" onClick={handleInsertVerseByVerse} className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap cursor-pointer ${ui.accentBtn}`}>+ 절별 분해</button>
                    <button
                      type="button"
                      onClick={() => {
                        pushLiveSlideToWorship({ id: `bib_${Date.now()}`, header: bibleResult.refLabel, text: formatParallelVersesText(bibleResult, bibleResult.verses[0]), sub: activeSermon?.title || '성경 본문' }, null, `성경 본문 · ${bibleResult.refLabel}`);
                        notify(`[${bibleResult.refLabel}] 예배 자막 송출 완료`);
                      }}
                      className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap cursor-pointer ${ui.btn}`}
                    >
                      송출
                    </button>
                  </div>
                </div>
                {showEnglish && enLoading && <div className={`text-[10.5px] font-mono ${ui.textMuted}`}>영어 성경 불러오는 중...</div>}
                {showEnglish && enPassageData?.error && <div className="text-[10.5px] text-amber-400">{enPassageData.error}</div>}
                <div className={`p-3 rounded-lg border space-y-2.5 text-[12.5px] leading-relaxed ${ui.panel} ${ui.border}`}>
                  {bibleResult.verses.map((v) => {
                    const verseTxt = formatParallelVersesText(bibleResult, v);
                    return (
                      <div
                        key={v.num}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('application/x-sermon-insert', JSON.stringify({ type: 'scripture', title: v.refLabel, content: verseTxt }));
                        }}
                        onClick={() => handleInsertBibleBlock(v)}
                        title="클릭: 현재 포인터 아래 블록 삽입 · 드래그: 원고 원하는 중간 위치에 드롭"
                        className={`group/vs p-2 -mx-1.5 rounded-md cursor-grab active:cursor-grabbing transition-colors space-y-1 break-keep ${ui.rowHover}`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <div><span className="font-mono text-[10.5px] font-bold text-[#D4A853] mr-1.5">{v.num}</span><span className="font-medium">{v.text}</span></div>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); insertTextAtCursor(verseTxt, 'scripture', v.refLabel); }}
                            className="opacity-0 group-hover/vs:opacity-100 shrink-0 px-1.5 py-0.5 rounded border border-current/20 text-[9.5px] font-bold text-sky-400 cursor-pointer"
                            title="현재 편집 중인 커서 위치에 텍스트 바로 삽입"
                          >
                            커서
                          </button>
                        </div>
                        {showEasyKo && <div className={`pl-3 border-l-2 border-emerald-500/50 text-[11.5px] ${ui.textMuted}`}><span className="text-[9.5px] font-mono font-bold text-emerald-500 mr-1">쉬운</span>{toEasyKoreanVerse(v.refLabel, v.text)}</div>}
                        {showEnglish && enPassageData?.versesByNum?.[v.num] && <div className={`pl-3 border-l-2 border-sky-500/50 text-[11.5px] font-serif italic ${ui.textMuted}`}><span className="text-[9.5px] font-mono not-italic font-bold text-sky-400 mr-1">{enPassageData.translation}</span>{enPassageData.versesByNum[v.num]}</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {bibleResult?.mode === 'keyword' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#D4A853]">관주 검색: "{bibleResult.query}"</span>
                  <span className={`font-mono ${ui.textMuted}`}>총 {bibleResult.totalHits}절</span>
                </div>
                <div className="space-y-1.5">
                  {bibleResult.matches.map((mt, idx) => (
                    <div
                      key={`${mt.refLabel}_${idx}`}
                      draggable
                      onDragStart={(e) => {
                        const txt = showEasyKo ? `${mt.refLabel}\n${mt.text}\n[쉬운성경] ${toEasyKoreanVerse(mt.refLabel, mt.text)}` : `${mt.refLabel}\n${mt.text}`;
                        e.dataTransfer.setData('application/x-sermon-insert', JSON.stringify({ type: 'scripture', title: mt.refLabel, content: txt }));
                      }}
                      title="드래그하여 원고 원하는 중간 위치에 드롭할 수 있습니다"
                      className={`p-2.5 rounded-lg border space-y-1 cursor-grab ${ui.panel} ${ui.border}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold text-[#D4A853]">{mt.refLabel}</span>
                        <button type="button" onClick={() => { addBlock('scripture', mt.refLabel, showEasyKo ? `${mt.refLabel}\n${mt.text}\n[쉬운성경] ${toEasyKoreanVerse(mt.refLabel, mt.text)}` : `${mt.refLabel}\n${mt.text}`); notify(`[${mt.refLabel}] 관주 본문을 삽입했습니다.`); }} className="text-[10.5px] font-bold hover:underline cursor-pointer text-sky-400">+ 삽입</button>
                      </div>
                      <p className={`text-[12px] leading-relaxed break-keep ${ui.textMuted}`}>{mt.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {assistTab === 'lexicon' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="relative">
                <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${ui.textFaint}`} />
                <input type="text" value={lexiconQuery} onChange={(e) => setLexiconQuery(e.target.value)} placeholder="원어 검색 (헤세드, 아가페, H7462)" className={`w-full h-8 pl-8 pr-2.5 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
              </div>
              <div className="grid grid-cols-3 gap-1 text-[10px]">
                {[{ id: 'all', l: '전체 원어' }, { id: 'hebrew', l: '히브리어 (구약)' }, { id: 'greek', l: '헬라어 (신약)' }].map((lg) => (
                  <button key={lg.id} type="button" onClick={() => setLexiconLang(lg.id)} className={`h-6 rounded border font-bold cursor-pointer whitespace-nowrap ${lexiconLang === lg.id ? ui.btnActive : ui.btn}`}>{lg.l}</button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              {searchOriginalLexicon(lexiconQuery, lexiconLang).map((w) => (
                <div key={w.code} onClick={() => setActiveLexiconCard(w)} className={`p-2.5 rounded-lg border space-y-1 cursor-pointer transition-colors ${ui.panel} ${ui.border} ${ui.rowHover}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-black tracking-wide" dir={w.lang === 'hebrew' ? 'rtl' : 'ltr'}>{w.original}</span>
                    <span className="text-[9.5px] font-mono font-bold px-1.5 py-[1px] rounded border border-[#D4A853]/40 text-[#D4A853]">{w.code}</span>
                  </div>
                  <div className="text-[11.5px] font-bold">{w.pron} <span className={`font-mono text-[10px] font-normal ${ui.textMuted}`}>({w.translit})</span></div>
                  <p className={`text-[11px] leading-snug line-clamp-2 ${ui.textMuted}`}>{w.meaning}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {assistTab === 'galaxy' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-mono font-black text-[#D4A853] inline-flex items-center gap-1"><Globe className="w-3.5 h-3.5" /> {galaxyData.clusterTitle}</span>
              {galaxyClusterOverride && <button type="button" onClick={() => { setGalaxyClusterOverride(''); setSelectedGalaxyNodeIdx(0); }} className={`text-[10px] font-bold underline cursor-pointer ${ui.textMuted}`}>본문 자동매칭</button>}
            </div>
            <div className="flex items-center gap-1 overflow-x-auto no-sb text-[10px]">
              {galaxyData.allClusters.map((cl) => (
                <button key={cl.id} type="button" onClick={() => { setGalaxyClusterOverride(cl.id); setSelectedGalaxyNodeIdx(0); }} className={`h-6 px-2 rounded border font-bold whitespace-nowrap shrink-0 cursor-pointer ${galaxyData.activeClusterId === cl.id ? ui.btnActive : ui.btn}`}>{cl.title.split(' ')[0]}</button>
              ))}
            </div>
            <div className="relative rounded-xl border border-white/10 bg-[#070910] overflow-hidden p-2">
              <svg viewBox="0 0 100 100" className="w-full h-[210px] select-none">
                <circle cx="50" cy="50" r="36" fill="none" stroke="rgba(212,168,83,0.16)" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
                <circle cx="50" cy="50" r="21" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="0.3" />
                {galaxyData.nodes.map((nd, idx) => {
                  const sel = selectedGalaxyNodeIdx === idx;
                  const nodeCol = nd.group === 'ot' ? '#F59E0B' : '#38BDF8';
                  return (
                    <g key={nd.id} onClick={() => setSelectedGalaxyNodeIdx(idx)} className="cursor-pointer">
                      <line x1="50" y1="50" x2={nd.x} y2={nd.y} stroke={sel ? nodeCol : 'rgba(255,255,255,0.18)'} strokeWidth={sel ? '0.9' : '0.45'} />
                      <circle cx={nd.x} cy={nd.y} r={sel ? '5.2' : '3.8'} fill={nodeCol} fillOpacity={sel ? '0.95' : '0.65'} />
                      <text x={nd.x} y={nd.y + (nd.y < 50 ? -6.5 : 8.5)} textAnchor="middle" fill={sel ? '#FFFFFF' : '#CBD5E1'} fontSize="3.8" fontWeight={sel ? '700' : '500'}>{nd.ref}</text>
                    </g>
                  );
                })}
                <circle cx="50" cy="50" r="9.5" fill="#D4A853" fillOpacity="0.22" />
                <circle cx="50" cy="50" r="6.2" fill="#D4A853" />
                <text x="50" y="51.2" textAnchor="middle" fill="#0A0B0E" fontSize="3.4" fontWeight="800">{String(galaxyData.centerTitle || '본문').slice(0, 8)}</text>
              </svg>
              <div className="flex items-center justify-between px-1.5 pt-1 text-[9.5px] font-mono text-zinc-400">
                <span><span className="inline-block w-2 h-2 rounded-full bg-amber-400 mr-1" />구약 예표·평행</span>
                <span><span className="inline-block w-2 h-2 rounded-full bg-sky-400 mr-1" />신약 성취·확장</span>
              </div>
            </div>
            {activeGalaxyNode && (
              <div className={`p-3 rounded-lg border space-y-2 ${ui.panel} ${ui.borderStrong}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-[#D4A853] block">{activeGalaxyNode.relation} · {activeGalaxyNode.label}</span>
                    <span className="text-[12.5px] font-black">{activeGalaxyNode.ref}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => { const p = activeGalaxyNode.passageObj; addBlock('scripture', `대조 본문 · ${activeGalaxyNode.ref}`, p ? `${p.refLabel} (${activeGalaxyNode.relation}: ${activeGalaxyNode.label})\n${p.verses.map((v) => `${v.num} ${v.text}`).join('\n')}` : `${activeGalaxyNode.ref} (${activeGalaxyNode.label})`); notify(`[${activeGalaxyNode.ref}] 대조 본문을 원고에 삽입했습니다.`); }} className={`h-6 px-2 rounded border text-[10px] font-bold cursor-pointer ${ui.accentBtn}`}>+ 삽입</button>
                    <button type="button" onClick={() => { const p = activeGalaxyNode.passageObj; pushLiveSlideToWorship({ id: `gal_${Date.now()}`, header: `${activeGalaxyNode.relation} · ${activeGalaxyNode.ref}`, text: p ? p.verses.slice(0, 3).map((v) => `${v.num} ${v.text}`).join('\n') : activeGalaxyNode.label, sub: activeGalaxyNode.label }, null, `은하계 대조 · ${activeGalaxyNode.ref}`); notify(`[${activeGalaxyNode.ref}] 자막 송출 완료`); }} className={`h-6 px-2 rounded border text-[10px] font-bold cursor-pointer ${ui.btn}`}>송출</button>
                  </div>
                </div>
                {activeGalaxyNode.passageObj?.verses?.length > 0 && (
                  <div className={`text-[12px] leading-relaxed space-y-1.5 ${ui.textMuted}`}>
                    {activeGalaxyNode.passageObj.verses.slice(0, 4).map((v) => (
                      <p key={v.num} className="break-keep"><span className="font-mono text-[10px] font-bold text-[#D4A853] mr-1">{v.num}</span>{v.text}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {assistTab === 'exegesis' && (
          <div className="space-y-4">
            <div className={`p-3 rounded-lg border space-y-2 ${ui.panel} ${ui.border}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>LOCAL SERMON COACH</span>
                <span className="text-[11px] font-mono font-black text-[#D4A853]">점검 {draftAnalysis.score}%</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[22px] font-mono font-black tabular-nums">{draftAnalysis.estLabel}</span>
                <span className={`text-[10.5px] font-mono ${ui.textMuted}`}>목표 {activeSermon?.targetMinutes || 30}분 · {draftAnalysis.totalChars.toLocaleString()}자</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden flex bg-current/10">
                <div style={{ width: `${draftAnalysis.ratios.exegesis}%` }} className="bg-sky-500 h-full" />
                <div style={{ width: `${draftAnalysis.ratios.story}%` }} className="bg-violet-500 h-full" />
                <div style={{ width: `${draftAnalysis.ratios.apply}%` }} className="bg-emerald-500 h-full" />
              </div>
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-sky-400">주해 {draftAnalysis.ratios.exegesis}%</span>
                <span className="text-violet-400">예화 {draftAnalysis.ratios.story}%</span>
                <span className="text-emerald-500">적용 {draftAnalysis.ratios.apply}%</span>
              </div>
              <label className="block pt-1">
                <span className={`text-[9.5px] font-mono flex justify-between ${ui.textMuted}`}><span>낭독 속도 보정</span><span>{settings.readingCpm}자/분</span></span>
                <input type="range" min={220} max={440} step={10} value={settings.readingCpm} onChange={(e) => updateSettings({ readingCpm: Number(e.target.value) })} className="w-full accent-[#D4A853]" />
              </label>
            </div>

            <div className="space-y-2.5">
              <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>4-PILLAR EXEGESIS NOTES</span>
              {[
                { key: 'context', label: '1. 역사적 · 문학적 배경', ph: '저자, 1차 수신자, 문맥 배경...', targetType: 'body' },
                { key: 'keywords', label: '2. 핵심 반복어 · 원어 뉘앙스', ph: '원어 팝업 카드에서 기록하거나 직접 정리...', targetType: 'body' },
                { key: 'christLink', label: '3. 그리스도 중심 구속사 연결', ph: '예수 그리스도의 복음과 어떻게 이어지는가...', targetType: 'point' },
                { key: 'pastoralNeed', label: '4. 회중 상황 · 목회적 돌봄', ph: '성도들에게 필요한 구체적 위로와 적용...', targetType: 'application' }
              ].map((fld) => (
                <div key={fld.key} className={`p-2.5 rounded-lg border space-y-1 ${ui.panel} ${ui.border}`}>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold">{fld.label}</span>
                    {String(activeExegesis[fld.key] || '').trim() && (
                      <button type="button" onClick={() => { addBlock(fld.targetType, fld.label.replace(/^\d+\.\s*/, ''), activeExegesis[fld.key]); notify('주해 메모를 원고 블록으로 옮겼습니다.'); }} className="text-[10px] font-bold text-[#D4A853] hover:underline cursor-pointer whitespace-nowrap">원고로 →</button>
                    )}
                  </div>
                  <AutoGrowTextarea value={activeExegesis[fld.key] || ''} onChange={(e) => updateActiveSermon({ exegesis: { ...activeExegesis, [fld.key]: e.target.value } })} placeholder={fld.ph} minHeight={44} className="text-[11.5px] leading-relaxed" />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>HOMILETIC CHECKLIST</span>
              {draftAnalysis.checks.map((ck) => (
                <div key={ck.id} className={`px-2.5 py-2 rounded-lg border flex items-start gap-2 ${ui.panel} ${ui.border}`}>
                  <span className={`w-4 h-4 mt-0.5 rounded-full flex items-center justify-center shrink-0 ${ck.ok ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'}`}>
                    {ck.ok ? <Check className="w-3 h-3" /> : <Sliders className="w-2.5 h-2.5" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold">{ck.label}</div>
                    <p className={`text-[10px] leading-snug ${ui.textMuted}`}>{ck.tip}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {assistTab === 'illustrations' && (
          <div className="space-y-3">
            <div className="flex gap-1.5">
              <input type="text" value={illSearch} onChange={(e) => setIllSearch(e.target.value)} placeholder="예화 · 인용구 검색" className={`flex-1 min-w-0 h-8 px-2.5 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
              <button type="button" onClick={() => setNewIllOpen((v) => !v)} className={`h-8 px-2.5 rounded-md border text-[11px] font-bold whitespace-nowrap cursor-pointer ${ui.accentBtn}`}>+ 저장</button>
            </div>
            <div className="flex items-center gap-1 overflow-x-auto no-sb text-[10px]">
              {['전체', '예화', '인용구', '배경지식', '목회일화'].map((cat) => (
                <button key={cat} type="button" onClick={() => setIllCatFilter(cat)} className={`h-6 px-2 rounded border font-bold whitespace-nowrap shrink-0 cursor-pointer ${illCatFilter === cat ? ui.btnActive : ui.btn}`}>{cat}</button>
              ))}
            </div>
            {newIllOpen && (
              <form onSubmit={handleSaveNewIllustration} className={`p-2.5 rounded-lg border space-y-2 ${ui.panel} ${ui.borderStrong}`}>
                <input type="text" value={newIllTitle} onChange={(e) => setNewIllTitle(e.target.value)} placeholder="예화 제목" className={`w-full h-8 px-2.5 rounded border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                <select value={newIllCategory} onChange={(e) => setNewIllCategory(e.target.value)} className={`w-full h-8 px-2 rounded border text-[11.5px] font-bold outline-none ${ui.input}`}>
                  <option value="예화">예화</option><option value="인용구">인용구</option><option value="배경지식">배경지식</option><option value="목회일화">목회일화</option>
                </select>
                <textarea rows={3} value={newIllContent} onChange={(e) => setNewIllContent(e.target.value)} placeholder="개인 예화 내용을 입력하세요..." className={`w-full p-2 rounded border text-[16px] md:text-[12px] outline-none resize-none ${ui.input}`} />
                <button type="submit" className={`w-full h-8 rounded border text-[11.5px] font-black cursor-pointer ${ui.accentBtn}`}>암호화 서랍에 추가</button>
              </form>
            )}
            <div className="space-y-2">
              {illustrations
                .filter((it) => (illCatFilter === '전체' || it.category === illCatFilter) && (!illSearch.trim() || it.title.toLowerCase().includes(illSearch.trim().toLowerCase()) || it.content.toLowerCase().includes(illSearch.trim().toLowerCase())))
                .map((it) => (
                  <div
                    key={it.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/x-sermon-insert', JSON.stringify({ type: 'illustration', title: it.title, content: it.content }));
                    }}
                    title="드래그하여 원고 원하는 중간 위치에 드롭할 수 있습니다"
                    className={`p-2.5 rounded-lg border space-y-1.5 cursor-grab ${ui.panel} ${ui.border}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold truncate">{it.title}</span>
                      <span className={`text-[9.5px] font-mono px-1.5 py-[1px] rounded border shrink-0 ${ui.border} ${ui.textMuted}`}>{it.category}</span>
                    </div>
                    <p className={`text-[11.5px] leading-relaxed line-clamp-3 break-keep ${ui.textMuted}`}>{it.content}</p>
                    <div className="flex items-center justify-between pt-1">
                      <button type="button" onClick={() => { addBlock('illustration', it.title, it.content); notify(`[${it.title}] 예화를 삽입했습니다.`); }} className="text-[11px] font-bold text-[#D4A853] hover:underline cursor-pointer">+ 현재 설교에 삽입</button>
                      <button type="button" onClick={() => commitVaultUpdate((prev) => ({ ...prev, illustrations: prev.illustrations.filter((x) => x.id !== it.id) }))} className="text-[10.5px] opacity-45 hover:opacity-100 hover:text-rose-400 cursor-pointer">삭제</button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div ref={vaultRootRef} className={`h-[100dvh] w-full flex flex-col overflow-hidden font-sans antialiased ${ui.root}`}>
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');
        @import url('https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css');
        .no-sb::-webkit-scrollbar{display:none;}
        .no-sb{-ms-overflow-style:none;scrollbar-width:none;}
        @media (max-width: 767px) { input, textarea, select { font-size: 16px; } }
      `}</style>

      {/* 1. 정돈된 상단 커맨드 바 (앱 사이드바 접기 핸들과 겹침 방지 md:pl-5) */}
      <header className={`shrink-0 min-h-[44px] pt-[env(safe-area-inset-top)] px-2.5 sm:px-4 md:pl-5 border-b flex items-center justify-between gap-1.5 ${ui.chrome} ${ui.border}`}>
        <div className="flex items-center gap-1.5 min-w-0">
          {typeof setIsSidebarOpen === 'function' && (
            <button type="button" onClick={() => setIsSidebarOpen(true)} className={`md:hidden w-7 h-7 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${ui.btn}`}>
              <Menu className="w-3.5 h-3.5" />
            </button>
          )}
          {onBack && (
            <button type="button" onClick={onBack} className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${ui.btn}`} title="나가기">
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="flex items-center gap-1.5 min-w-0">
            <Lock className="w-3.5 h-3.5 text-[#D4A853] shrink-0" />
            <span className="text-[12px] font-black truncate">{vaultData?.ownerName} 서재</span>
          </div>

          {isDesktop && (
            <div className={`ml-2 inline-flex p-0.5 rounded-lg border text-[11px] font-bold ${ui.panel} ${ui.border}`}>
              {[
                { id: 'editor', label: '집필' },
                { id: 'pulpit', label: '강단' },
                { id: 'analytics', label: '설교 분석' },
                { id: 'series', label: '일정' },
                { id: 'vault', label: '금고·백업' }
              ].map((v) => (
                <button key={v.id} type="button" onClick={() => setActiveView(v.id)} className={`h-6 px-2.5 rounded-md whitespace-nowrap cursor-pointer ${activeView === v.id ? ui.btnActive : ui.textMuted}`}>
                  {v.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* E2EE 멀티기기 동기화 버튼 */}
          <button
            type="button"
            onClick={handleManualCloudSync}
            disabled={syncingNow}
            className={`h-7 px-2 rounded-md border text-[10px] font-mono font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.btn} ${
              saveState === 'saving' ? 'text-amber-400' : cloudSynced ? 'text-emerald-500' : ''
            }`}
            title="동일 계정(PC·모바일·태블릿) 간 AES-256 암호화 동기화"
          >
            {syncingNow ? <RefreshCw className="w-3 h-3 animate-spin" /> : cloudSynced ? <Cloud className="w-3 h-3" /> : <CloudOff className="w-3 h-3" />}
            <span className="hidden xl:inline">
              {saveState === 'saving' ? '저장중...' : lastLiveSentLabel || (cloudSynced ? `E2EE 동기화 · ${lastSavedTime || 'ON'}` : '로컬 저장')}
            </span>
          </button>

          {activeView === 'editor' && (
            <button
              type="button"
              onClick={() => setFocusMode(true)}
              className={`h-7 w-7 sm:w-auto sm:px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${ui.btn}`}
              title="양쪽 패널을 닫고 풀스크린 원고 집중 모드로 전환"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#D4A853]" />
              <span className="hidden sm:inline">집중 모드</span>
            </button>
          )}

          {isDesktop && activeView === 'editor' && (
            <>
              <button type="button" onClick={() => setLeftListOpen((v) => !v)} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${leftListOpen ? ui.btnActive : ui.btn}`}>
                목록
              </button>
              <button type="button" onClick={() => setRightAssistOpen((v) => !v)} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${rightAssistOpen ? ui.btnActive : ui.btn}`}>
                성경·도구
              </button>
            </>
          )}

          <button type="button" onClick={() => setExportModalOpen(true)} className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.btn}`} title="A4 PDF 인쇄 · Word · 목장 나눔지 · 방송실 전송">
            <Printer className="w-3.5 h-3.5 text-[#D4A853]" />
            <span className="hidden sm:inline">출력·전송</span>
          </button>

          <button type="button" onClick={handleSyncFullDeckToWorshipLive} className={`h-7 px-2.5 rounded-md border text-[11px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.accentBtn}`} title="송출 ON 블록만 예배 자막 순서표로 동기화">
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">자막 연동</span>
          </button>

          {isDesktop && (
            <button type="button" onClick={() => window.open(`${window.location.origin}${window.location.pathname}?worship_live=audience`, '_blank', 'noopener,noreferrer')} className={`h-7 w-7 rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`} title="회중 예배 자막 송출창 열기">
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          {!isDesktop && (
            <button type="button" onClick={() => setActiveView((v) => (v === 'vault' ? 'editor' : 'vault'))} className={`h-7 w-7 rounded-md border flex items-center justify-center cursor-pointer ${activeView === 'vault' ? ui.btnActive : ui.btn}`} title="금고·보안">
              <Shield className="w-3.5 h-3.5" />
            </button>
          )}

          <button type="button" onClick={() => setThemePref((p) => (p === 'system' ? 'dark' : p === 'dark' ? 'light' : 'system'))} className={`h-7 w-7 sm:w-auto sm:px-2 rounded-md border text-[10px] font-mono font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
            {isDark ? <Moon className="w-3 h-3 text-[#D4A853]" /> : <Sun className="w-3 h-3 text-amber-600" />}
            <span className="hidden md:inline">{themePref === 'system' ? 'AUTO' : themePref === 'dark' ? 'DARK' : 'LIGHT'}</span>
          </button>

          <button type="button" onClick={() => lockVaultImmediately('개인 설교 금고를 즉시 잠갔습니다.')} className={`h-7 px-2 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.dangerBtn}`}>
            <Lock className="w-3 h-3" />
            <span className="hidden sm:inline">잠금</span>
          </button>
        </div>
      </header>

      {/* 2. 메인 컨텐츠 영역 */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {activeView === 'editor' && (
          <>
            {((isDesktop && leftListOpen) || (!isDesktop && mobileSubTab === 'list')) && (
              <aside className={`${isDesktop ? (vw >= 1220 ? 'w-[248px]' : 'w-[216px]') + ' border-r' : 'w-full'} shrink-0 overflow-hidden ${ui.panel} ${ui.border}`}>
                {renderSermonListRail()}
              </aside>
            )}

            {(isDesktop || mobileSubTab === 'editor') && (
              <main style={{ WebkitOverflowScrolling: 'touch' }} className={`flex-1 min-w-0 overflow-y-auto overscroll-y-contain px-3.5 sm:px-8 pt-4 sm:pt-7 pb-24 md:pb-12 ${ui.canvas}`}>
                {renderManuscriptEditorBody(false)}
              </main>
            )}

            {((isDesktop && rightAssistOpen) || (!isDesktop && mobileSubTab === 'assist')) && (
              <aside className={`${isDesktop ? (vw >= 1260 ? 'w-[344px]' : 'w-[300px]') + ' border-l' : 'w-full'} shrink-0 overflow-hidden ${ui.chrome} ${ui.border}`}>
                {renderAssistRail()}
              </aside>
            )}
          </>
        )}

        {/* 설교 심층 분석 대시보드 */}
        {activeView === 'analytics' && (
          <PastorSermonAnalytics
            sermons={sermons}
            readingCpm={settings.readingCpm}
            highlightPalette={highlightPalette}
            isDark={isDark}
            ui={ui}
            onOpenSermon={(sId) => {
              setSelectedSermonId(sId);
              setActiveView('editor');
              if (!isDesktop) setMobileSubTab('editor');
            }}
          />
        )}

        {/* 시리즈 · 연간 설교 일정 */}
        {activeView === 'series' && (
          <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-7">
            <div className="max-w-[1040px] mx-auto space-y-5 pb-24 md:pb-16">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#D4A853]">SERMON CALENDAR & SERIES PLANNER</span>
                  <h2 className="text-[20px] font-black mt-0.5">설교 시리즈 · 강단 일정 아카이브</h2>
                </div>
                <button type="button" onClick={() => handleCreateSermonFromTemplate(SERMON_TEMPLATES[0])} className={`h-8 px-3 rounded-md border text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.accentBtn}`}>
                  <Plus className="w-3.5 h-3.5" /> 새 강해 설교 추가
                </button>
              </div>

              <div className={`grid grid-cols-2 sm:grid-cols-4 border rounded-xl divide-x divide-y sm:divide-y-0 overflow-hidden ${ui.panel} ${ui.border} ${isDark ? 'divide-white/[0.08]' : 'divide-slate-900/[0.08]'}`}>
                {SERMON_STATUS_OPTIONS.map((st) => (
                  <div key={st.id} className="p-4">
                    <div className={`text-[10.5px] font-mono uppercase ${ui.textMuted}`}>{st.label}</div>
                    <div className="text-[24px] font-mono font-black mt-1">{sermons.filter((s) => s.status === st.id).length}</div>
                  </div>
                ))}
              </div>

              <div className={`rounded-xl border overflow-hidden ${ui.chrome} ${ui.border}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12px] border-collapse">
                    <thead>
                      <tr className={`border-b text-[10px] font-mono uppercase ${ui.panel} ${ui.border} ${ui.textMuted}`}>
                        <th className="py-2.5 px-3">예배일</th><th className="py-2.5 px-3">설교 제목</th><th className="py-2.5 px-3">본문</th><th className="py-2.5 px-3">시리즈</th><th className="py-2.5 px-3">상태</th><th className="py-2.5 px-3 text-right">열기</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-900/[0.06]'}`}>
                      {sermons.map((s) => {
                        const pKey = String(s.passage || '').replace(/\s+/g, '');
                        const dupCount = pKey ? duplicatePassageMap[pKey] || 0 : 0;
                        const stMeta = SERMON_STATUS_OPTIONS.find((o) => o.id === s.status) || SERMON_STATUS_OPTIONS[0];
                        return (
                          <tr key={s.id} className={ui.rowHover}>
                            <td className="py-2.5 px-3 font-mono whitespace-nowrap">{s.preachDate || '-'}</td>
                            <td className="py-2.5 px-3 font-bold">{s.title}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span>{s.passage || '-'}</span>
                              {dupCount > 1 && <span className="ml-1.5 text-[9.5px] font-mono px-1.5 py-[1px] rounded bg-amber-500/15 text-amber-500">중복 {dupCount}회</span>}
                            </td>
                            <td className={`py-2.5 px-3 ${ui.textMuted}`}>{s.series || '-'}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px]">{stMeta.label}</td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <button type="button" onClick={() => { setSelectedSermonId(s.id); setActiveView('editor'); }} className={`h-6 px-2.5 rounded border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>편집</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </main>
        )}

        {/* 금고 · E2EE 멀티기기 동기화 · PC 로컬 폴더 자동 백업 관리 */}
        {activeView === 'vault' && (
          <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-7">
            <div className="max-w-[780px] mx-auto space-y-5 pb-24 md:pb-20">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#D4A853]">E2EE MULTI-DEVICE SYNC & PC LOCAL BACKUP</span>
                <h2 className="text-[20px] font-black mt-0.5">개인 설교 금고 · PC 백업 · 보안 관리</h2>
              </div>

              <div className={`p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-3 ${ui.panel} ${ui.border}`}>
                <div>
                  <div className={`text-[10px] font-mono uppercase ${ui.textMuted}`}>ENCRYPTION ENGINE</div>
                  <div className="text-[14px] font-mono font-black text-emerald-500 mt-1">{cryptoAlgLabel}</div>
                </div>
                <div>
                  <div className={`text-[10px] font-mono uppercase ${ui.textMuted}`}>SAME-ACCOUNT SYNC</div>
                  <div className="text-[14px] font-mono font-black mt-1">{cloudSynced ? 'PC·모바일·태블릿 연결됨' : '로컬 IndexedDB 전용'}</div>
                </div>
                <div>
                  <div className={`text-[10px] font-mono uppercase ${ui.textMuted}`}>VAULT OWNER</div>
                  <div className="text-[14px] font-bold mt-1">{vaultData?.ownerName} (동일 계정 전용)</div>
                </div>
              </div>

              {/* PC 로컬 폴더 자동 백업 권고 및 연결 카드 */}
              <div className={`p-5 rounded-xl border space-y-3 ${ui.chrome} ${ui.borderStrong}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[13.5px] font-black inline-flex items-center gap-1.5">
                      {pcBackupActive ? <FolderCheck className="w-4 h-4 text-emerald-500" /> : <FolderSync className="w-4 h-4 text-[#D4A853]" />}
                      <span>PC 로컬 폴더 자동 백업 (영구 보관 권장)</span>
                    </div>
                    <p className={`text-[11.5px] leading-relaxed break-keep ${ui.textMuted}`}>
                      모바일·태블릿은 빠른 확인과 수정용으로 사용하시고, 중요한 설교 원고의 영구 보관을 위해 PC에서 로컬 백업 폴더를 지정해 두시길 권장합니다. 저장 시마다 암호화 백업(.hspvault)과 일별 스냅샷·원고(.md)가 내 PC 폴더에 자동 저장됩니다.
                    </p>
                  </div>
                  {pcBackupActive && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 text-[10px] font-mono font-bold whitespace-nowrap shrink-0">
                      연결됨 · {pcBackupDirName}
                    </span>
                  )}
                </div>

                {pcFolderSupported ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button type="button" onClick={handleConnectPcBackupFolder} className={`h-9 px-3.5 rounded-lg border text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${ui.accentBtn}`}>
                      <FolderSync className="w-4 h-4" />
                      <span>{pcBackupActive ? `[${pcBackupDirName}] 지금 즉시 폴더 백업` : 'PC 로컬 백업 폴더 선택 및 자동 백업 켜기'}</span>
                    </button>
                    {pcBackupDir && (
                      <button type="button" onClick={handleDisconnectPcBackupFolder} className={`h-9 px-3 rounded-lg border text-[11.5px] font-bold cursor-pointer ${ui.btn}`}>
                        폴더 연결 해제
                      </button>
                    )}
                    {lastPcBackupTime && <span className={`text-[10.5px] font-mono ${ui.textMuted}`}>최근 PC 폴더 백업: {lastPcBackupTime}</span>}
                  </div>
                ) : (
                  <div className={`px-3 py-2 rounded-lg border text-[11.5px] ${ui.panel} ${ui.border} ${ui.textMuted}`}>
                    현재 기기는 모바일/태블릿 또는 미지원 브라우저입니다. PC(Chrome/Edge)에서 접속하시면 로컬 폴더 자동 백업을 연결할 수 있습니다.
                  </div>
                )}
              </div>

              {/* 수동 파일 백업 / 복원 */}
              <div className={`p-4 rounded-xl border space-y-3 ${ui.chrome} ${ui.border}`}>
                <div className="text-[13px] font-bold">수동 백업 파일(.hspvault) 저장 · 복원 · 문서 내보내기</div>
                <input ref={importBackupRef} type="file" accept=".hspvault,application/json" className="hidden" onChange={(e) => { handleImportEncryptedBackup(e.target.files?.[0]); e.target.value = ''; }} />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button type="button" onClick={handleDownloadEncryptedBackup} className={`h-9 px-3 rounded-lg border text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                    <Download className="w-3.5 h-3.5" /> 암호화 백업 다운로드
                  </button>
                  <button type="button" onClick={() => importBackupRef.current?.click()} className={`h-9 px-3 rounded-lg border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                    <Upload className="w-3.5 h-3.5" /> 백업 파일 복원
                  </button>
                  <button type="button" onClick={handleExportMarkdown} className={`h-9 px-3 rounded-lg border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                    <FileText className="w-3.5 h-3.5" /> 현재 설교 .MD 저장
                  </button>
                </div>
              </div>

              <div className={`p-4 rounded-xl border space-y-3 ${ui.chrome} ${ui.border}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold">미사용 시 자동 잠금 타이머</span>
                  <span className="text-[11px] font-mono text-[#D4A853]">{settings.autoLockMinutes > 0 ? `${settings.autoLockMinutes}분 후 잠금` : '수동 잠금만 사용'}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[{ m: 5, l: '5분' }, { m: 15, l: '15분 (권장)' }, { m: 30, l: '30분' }, { m: 0, l: '끄기' }].map((opt) => (
                    <button key={opt.m} type="button" onClick={() => updateSettings({ autoLockMinutes: opt.m })} className={`h-8 rounded-md border text-[11.5px] font-bold cursor-pointer ${settings.autoLockMinutes === opt.m ? ui.btnActive : ui.btn}`}>{opt.l}</button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleChangePassphrase} className={`p-4 rounded-xl border space-y-3 ${ui.chrome} ${ui.border}`}>
                <div className="flex items-center gap-1.5 text-[13px] font-bold"><KeyRound className="w-4 h-4 text-[#D4A853]" /><span>개인 암호 변경 (로컬+클라우드 재암호화)</span></div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input type="password" value={curPassChange} onChange={(e) => setCurPassChange(e.target.value)} placeholder="현재 암호" className={`h-9 px-3 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                  <input type="password" value={newPassChange} onChange={(e) => setNewPassChange(e.target.value)} placeholder="새 암호 (4자 이상)" className={`h-9 px-3 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                  <input type="password" value={confirmPassChange} onChange={(e) => setConfirmPassChange(e.target.value)} placeholder="새 암호 확인" className={`h-9 px-3 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                </div>
                <button type="submit" className={`h-8 px-4 rounded-md border text-[11.5px] font-bold cursor-pointer ${ui.btnActive}`}>새 암호로 재암호화 저장</button>
              </form>

              <div className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${ui.chrome} ${ui.border}`}>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold">샘플 · 목업 데이터 일괄 정리</div>
                  <div className={`text-[11px] mt-0.5 ${ui.textMuted}`}>기존 금고에 남아있는 목업 설교·샘플 예화만 깔끔하게 일괄 삭제합니다.</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const { cleaned, removedCount } = sanitizeVaultPayload(vaultData);
                    commitVaultUpdate(cleaned);
                    if (!cleaned.sermons.some((s) => s.id === selectedSermonId)) {
                      setSelectedSermonId(cleaned.sermons[0]?.id || '');
                    }
                    notify(removedCount > 0 ? `목업 데이터 ${removedCount}건을 일괄 삭제했습니다.` : '남아있는 목업 데이터가 없습니다.');
                  }}
                  className={`h-8 px-3 rounded-md border text-[11px] font-bold cursor-pointer shrink-0 ${ui.btn}`}
                >
                  목업 정리 실행
                </button>
              </div>

              <div className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 border-rose-500/30 bg-rose-500/[0.04]">
                <div>
                  <div className="text-[12.5px] font-bold text-rose-400">이 기기 및 동기화 금고 영구 삭제</div>
                  <div className={`text-[11px] mt-0.5 ${ui.textMuted}`}>삭제 전 반드시 PC 로컬 백업(.hspvault)을 저장해 두세요.</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('정말 개인 설교 금고를 영구 삭제하시겠습니까?')) return;
                    const includeCloud = window.confirm('동일 계정 클라우드 동기화 데이터도 함께 삭제할까요?');
                    await deleteEncryptedVaultEverywhere(accountKey || sessionCredRef.current.name, sessionCredRef.current.name, includeCloud);
                    lockVaultImmediately('개인 설교 금고가 삭제되었습니다.');
                  }}
                  className={`h-8 px-3 rounded-md border text-[11px] font-bold cursor-pointer ${ui.dangerBtn}`}
                >
                  금고 영구 삭제
                </button>
              </div>
            </div>
          </main>
        )}
      </div>

      {/* 3. 원어성경 상세 팝업 카드 */}
      {activeLexiconCard && (
        <div onClick={() => setActiveLexiconCard(null)} className="fixed inset-0 z-[960] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[460px] rounded-2xl border shadow-2xl overflow-hidden ${ui.chrome} ${ui.borderStrong}`}>
            <div className={`px-4 py-3 border-b flex items-center justify-between ${ui.panel} ${ui.border}`}>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#D4A853]/20 text-[#D4A853] font-mono text-[10.5px] font-black">{activeLexiconCard.code}</span>
                <span className={`text-[11px] font-bold ${ui.textMuted}`}>{activeLexiconCard.lang === 'hebrew' ? '구약 히브리어 원어 카드' : '신약 헬라어 원어 카드'}</span>
              </div>
              <button type="button" onClick={() => setActiveLexiconCard(null)} className={`w-7 h-7 rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`}><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[32px] font-black leading-tight" dir={activeLexiconCard.lang === 'hebrew' ? 'rtl' : 'ltr'}>{activeLexiconCard.original}</div>
                  <div className="text-[14px] font-bold text-[#D4A853] mt-1">{activeLexiconCard.pron} <span className={`font-mono text-[12px] font-normal ${ui.textMuted}`}>({activeLexiconCard.translit} · {activeLexiconCard.pos})</span></div>
                </div>
                <button type="button" onClick={() => speakOriginalWord(activeLexiconCard)} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${ui.btn}`}><Volume2 className="w-3.5 h-3.5" /> 발음</button>
              </div>
              <div className={`p-3 rounded-xl border space-y-1.5 ${ui.panel} ${ui.border}`}>
                <div className="text-[12.5px] font-black">{activeLexiconCard.meaning}</div>
                <p className={`text-[12px] leading-relaxed break-keep ${ui.textMuted}`}>{activeLexiconCard.insight}</p>
              </div>
              {activeLexiconCard.refs?.length > 0 && (
                <div className="space-y-1.5">
                  <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>관련 성경 구절</span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeLexiconCard.refs.map((rf) => (
                      <button key={rf} type="button" onClick={() => { const p = lookupBiblePassage(rf); if (p) { setBibleInput(rf); setBibleResult(p); setAssistTab('bible'); setActiveLexiconCard(null); notify(`[${rf}] 본문을 대조 패널에 열었습니다.`); } }} className={`h-6 px-2.5 rounded border text-[11px] font-bold cursor-pointer ${ui.btn}`}>{rf}</button>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button type="button" onClick={() => { addBlock('body', `원어 주해 · ${activeLexiconCard.pron} (${activeLexiconCard.code})`, `[원어 인용 · ${activeLexiconCard.code}] [[b|${activeLexiconCard.original} (${activeLexiconCard.pron})]]\n뜻: ${activeLexiconCard.meaning}\n해설: ${activeLexiconCard.insight}`); setActiveLexiconCard(null); notify(`[${activeLexiconCard.pron}] 원어 카드를 인용 삽입했습니다.`); }} className={`h-9 px-2 rounded-lg border text-[11px] font-black cursor-pointer ${ui.accentBtn}`}>원고 인용</button>
                <button type="button" onClick={() => { const line = `${activeLexiconCard.pron}(${activeLexiconCard.original}, ${activeLexiconCard.code}): ${activeLexiconCard.meaning}`; updateActiveSermon({ exegesis: { ...activeExegesis, keywords: activeExegesis.keywords ? `${activeExegesis.keywords}\n${line}` : line } }); setActiveLexiconCard(null); notify('주해 연구 노트에 추가했습니다.'); }} className={`h-9 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>주해 기록</button>
                <button type="button" onClick={() => { pushLiveSlideToWorship({ id: `lex_${activeLexiconCard.code}_${Date.now()}`, header: `${activeLexiconCard.lang === 'hebrew' ? '히브리어 원어' : '헬라어 원어'} · ${activeLexiconCard.code}`, text: `${activeLexiconCard.original}\n${activeLexiconCard.pron} — ${activeLexiconCard.meaning}`, sub: activeLexiconCard.insight }, null, `원어 해설 · ${activeLexiconCard.pron}`); setActiveLexiconCard(null); notify(`[${activeLexiconCard.pron}] 원어 카드를 자막 송출했습니다.`); }} className={`h-9 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>자막 송출</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. 모바일 / 태블릿 하단 5탭 바 */}
      {!isDesktop && (
        <nav className={`shrink-0 border-t px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 ${ui.chrome} ${ui.border}`}>
          {[
            { id: 'list', label: '목록', icon: Layers, action: () => { setActiveView('editor'); setMobileSubTab('list'); } },
            { id: 'editor', label: '집필', icon: FileText, action: () => { setActiveView('editor'); setMobileSubTab('editor'); } },
            { id: 'assist', label: '성경·원어', icon: BookOpen, action: () => { setActiveView('editor'); setMobileSubTab('assist'); } },
            { id: 'analytics', label: '분석', icon: BarChart3, action: () => setActiveView('analytics') },
            { id: 'pulpit', label: '강단', icon: Play, action: () => { if (!activeSermon) return notify('먼저 새 설교를 작성해 주세요.'); setActiveView('pulpit'); } }
          ].map((tb) => {
            const IC = tb.icon;
            const isAct = (tb.id === 'analytics' && activeView === 'analytics') || (activeView === 'editor' && mobileSubTab === tb.id);
            return (
              <button key={tb.id} type="button" onClick={tb.action} className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold whitespace-nowrap cursor-pointer ${isAct ? ui.btnActive : ui.textMuted}`}>
                <IC className="w-4 h-4" />
                <span>{tb.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* 4. 형광펜 & 예배·설교 카테고리 관리 모달 (수정 · 추가 · 등록 · 삭제 · E2EE 동기화) */}
      {categoryModalOpen && (
        <div onClick={() => setCategoryModalOpen(false)} className="fixed inset-0 z-[970] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[500px] max-h-[86dvh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${ui.chrome} ${ui.borderStrong}`}>
            <div className={`shrink-0 px-4 py-3 border-b flex items-center justify-between gap-2 ${ui.panel} ${ui.border}`}>
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#D4A853]" />
                <span className="text-[13.5px] font-black">카테고리 수정 · 추가 · 등록</span>
              </div>
              <button type="button" onClick={() => setCategoryModalOpen(false)} className={`w-7 h-7 rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`shrink-0 px-4 pt-3 pb-2 border-b flex items-center gap-1.5 ${ui.border}`}>
              <button
                type="button"
                onClick={() => setCategoryModalTab('highlights')}
                className={`flex-1 h-8 rounded-lg border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${categoryModalTab === 'highlights' ? ui.btnActive : ui.btn}`}
              >
                <Highlighter className="w-3.5 h-3.5" /> 형광펜 카테고리 ({highlightPalette.length})
              </button>
              <button
                type="button"
                onClick={() => setCategoryModalTab('services')}
                className={`flex-1 h-8 rounded-lg border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${categoryModalTab === 'services' ? ui.btnActive : ui.btn}`}
              >
                <Layers className="w-3.5 h-3.5" /> 예배 · 설교 분류 ({serviceTypeOptions.length})
              </button>
            </div>

            <div style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
              {categoryModalTab === 'highlights' ? (
                <>
                  <div className="space-y-2">
                    {highlightPalette.map((hp) => (
                      <div key={hp.id} className={`p-2.5 rounded-xl border space-y-2 ${ui.panel} ${ui.border}`}>
                        <div className="flex items-center gap-2">
                          <span style={{ backgroundColor: hp.dot }} className="w-4 h-4 rounded-full shrink-0 ring-2 ring-black/10 dark:ring-white/15" />
                          <input
                            type="text"
                            value={hp.label}
                            maxLength={16}
                            onChange={(e) => handleUpdateHighlightCat(hp.id, { label: e.target.value })}
                            placeholder="카테고리 이름"
                            className={`flex-1 min-w-0 h-8 px-2.5 rounded-md border text-[13px] font-bold outline-none ${ui.input}`}
                          />
                          <button
                            type="button"
                            disabled={highlightPalette.length <= 1}
                            onClick={() => handleDeleteHighlightCat(hp.id)}
                            title="카테고리 삭제"
                            className={`h-8 w-8 rounded-md border flex items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer ${ui.btn} hover:text-rose-400`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 pl-6 flex-wrap">
                          {HIGHLIGHT_COLOR_SWATCHES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              title={sw.name}
                              onClick={() => handleUpdateHighlightCat(hp.id, { swatchId: sw.id })}
                              style={{ backgroundColor: sw.dot }}
                              className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                                hp.swatchId === sw.id || hp.dot.toLowerCase() === sw.dot.toLowerCase()
                                  ? 'ring-2 ring-offset-2 ring-[#D4A853] scale-110'
                                  : 'opacity-70 hover:opacity-100'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddHighlightCat} className={`p-3 rounded-xl border space-y-2.5 ${ui.panel} ${ui.borderStrong}`}>
                    <div className="text-[11.5px] font-black text-[#D4A853]">+ 새 형광펜 카테고리 추가</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newHlLabel}
                        maxLength={16}
                        onChange={(e) => setNewHlLabel(e.target.value)}
                        placeholder="예: 기도제목, 찬양연계, 핵심예화..."
                        className={`flex-1 min-w-0 h-9 px-2.5 rounded-md border text-[13px] font-semibold outline-none ${ui.input}`}
                      />
                      <button type="submit" className={`h-9 px-3.5 rounded-md border text-[12px] font-black whitespace-nowrap cursor-pointer ${ui.accentBtn}`}>
                        등록
                      </button>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10.5px] font-bold ${ui.textMuted}`}>색상:</span>
                      {HIGHLIGHT_COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw.id}
                          type="button"
                          title={sw.name}
                          onClick={() => setNewHlSwatchId(sw.id)}
                          style={{ backgroundColor: sw.dot }}
                          className={`w-5.5 h-5.5 rounded-full cursor-pointer transition-transform ${
                            newHlSwatchId === sw.id ? 'ring-2 ring-offset-2 ring-[#D4A853] scale-110' : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                  </form>

                  <div className="flex justify-between items-center pt-1">
                    <button
                      type="button"
                      onClick={() => { updateSettings({ customHighlights: HIGHLIGHT_PALETTE }); notify('형광펜 카테고리를 기본값(핵심 요점·성경·원어·적용질문·강단 강조)으로 복원했습니다.'); }}
                      className={`h-8 px-3 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}
                    >
                      <RotateCcw className="w-3 h-3" /> 기본값 복원
                    </button>
                    <button type="button" onClick={() => setCategoryModalOpen(false)} className={`h-8 px-4 rounded-md border text-[11.5px] font-black cursor-pointer ${ui.btnActive}`}>
                      완료
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    {serviceTypeOptions.map((sv, idx) => (
                      <div key={`${sv}_${idx}`} className={`p-2 rounded-xl border flex items-center gap-2 ${ui.panel} ${ui.border}`}>
                        <input
                          type="text"
                          defaultValue={sv}
                          maxLength={20}
                          onBlur={(e) => {
                            if (e.target.value.trim() && e.target.value.trim() !== sv) {
                              handleRenameServiceCategory(idx, e.target.value);
                            }
                          }}
                          className={`flex-1 min-w-0 h-8 px-2.5 rounded-md border text-[13px] font-bold outline-none ${ui.input}`}
                        />
                        <button
                          type="button"
                          disabled={serviceTypeOptions.length <= 1}
                          onClick={() => handleDeleteServiceCategory(idx)}
                          className={`h-8 w-8 rounded-md border flex items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer ${ui.btn} hover:text-rose-400`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddServiceCategory} className={`p-3 rounded-xl border space-y-2 ${ui.panel} ${ui.borderStrong}`}>
                    <div className="text-[11.5px] font-black text-[#D4A853]">+ 새 예배 · 설교 분류 추가</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newServiceDraft}
                        maxLength={20}
                        onChange={(e) => setNewServiceDraft(e.target.value)}
                        placeholder="예: 청년부 예배, 구역장 모임, 부흥성회..."
                        className={`flex-1 min-w-0 h-9 px-2.5 rounded-md border text-[13px] font-semibold outline-none ${ui.input}`}
                      />
                      <button type="submit" className={`h-9 px-3.5 rounded-md border text-[12px] font-black whitespace-nowrap cursor-pointer ${ui.accentBtn}`}>
                        등록
                      </button>
                    </div>
                  </form>

                  <div className="flex justify-between items-center pt-1">
                    <button
                      type="button"
                      onClick={() => { updateSettings({ customServiceTypes: SERVICE_TYPE_OPTIONS }); notify('예배 분류 카테고리를 기본값으로 복원했습니다.'); }}
                      className={`h-8 px-3 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}
                    >
                      <RotateCcw className="w-3 h-3" /> 기본값 복원
                    </button>
                    <button type="button" onClick={() => setCategoryModalOpen(false)} className={`h-8 px-4 rounded-md border text-[11.5px] font-black cursor-pointer ${ui.btnActive}`}>
                      완료
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {exportModalOpen && activeSermon && (
        <PastorExportModal
          sermon={activeSermon}
          ownerName={vaultData?.ownerName || ''}
          highlightPalette={highlightPalette}
          ui={ui}
          onClose={() => setExportModalOpen(false)}
          onSyncBroadcastDeck={handleSyncFullDeckToWorshipLive}
          notify={notify}
        />
      )}

      {toast && (
        <div className="fixed bottom-16 lg:bottom-4 left-1/2 -translate-x-1/2 z-[999] px-4 py-2 rounded-lg bg-[#14161D] border border-white/15 text-white text-[11.5px] font-bold shadow-2xl whitespace-nowrap max-w-[92vw] truncate">
          {toast}
        </div>
      )}
    </div>
  );
}
