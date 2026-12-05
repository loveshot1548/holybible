// src/components/SermonMindMapPro.js (PART 1 — IndexedDB 저장 · 경량 사이드바 감지 · 고해상도 PNG 줄바꿈/이미지/원어 렌더 · 노트삽입 & GTC GRAM 공유)
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Copy,
  Edit3,
  Check,
  LayoutGrid,
  Compass,
  RotateCcw,
  Unlink,
  ArrowRight,
  Spline,
  Minus,
  Maximize2,
  Minimize2,
  Scan,
  Video,
  VideoOff,
  Languages,
  Image as ImageIcon,
  X,
  GitBranch,
  Network,
  ChevronRight,
  ChevronDown,
  Search,
  Download,
  Map as MapIcon,
  Sparkles,
  FilePlus2,
  Share2
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BIBLE_66_CANON, extractBibleRefInfo } from '../pages/BibleKnowledgeGalaxy';
import {
  ensureKrv4TxtLoaded,
  getKrv4ChapterVerses,
  splitPericopeAndVerse
} from '../pages/Bible';
import bibleData from '../ko_ko.json';

// =====================================================================
// 0. IndexedDB 대용량 안전 저장소 (5MB localStorage 초과 크래시 원천 차단)
// =====================================================================
const MM_IDB_NAME = 'GtcSermonMindMapDB';
const MM_IDB_STORE = 'graphs';

function openMindMapIdb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) return reject(new Error('No IDB'));
    const req = window.indexedDB.open(MM_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MM_IDB_STORE)) db.createObjectStore(MM_IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetGraph(key) {
  try {
    const db = await openMindMapIdb();
    return await new Promise((resolve) => {
      const tx = db.transaction(MM_IDB_STORE, 'readonly');
      const req = tx.objectStore(MM_IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbSetGraph(key, val) {
  try {
    const db = await openMindMapIdb();
    await new Promise((resolve) => {
      const tx = db.transaction(MM_IDB_STORE, 'readwrite');
      tx.objectStore(MM_IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (_) {}
}

// =====================================================================
// 1. 크래시 제로 전용 ErrorBoundary
// =====================================================================
class MindMapErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err) {
    console.error('[SermonMindMapPro] recovered error:', err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 rounded-2xl border border-rose-500/30 bg-rose-500/5 text-center space-y-3">
          <p className="text-sm font-bold text-rose-500">마인드맵 렌더링 중 일시적인 오류가 발생했습니다.</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
          >
            마인드맵 즉시 복구하기
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// =====================================================================
// 2. 초경량 사이드바 폭 감지 Hook (CPU 과부하 완전 제거)
// =====================================================================
function useActiveSidebarOffset(enabled) {
  const [leftOffset, setLeftOffset] = useState(0);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setLeftOffset(0);
      return;
    }

    const findSidebar = () => {
      if (window.innerWidth < 768) return null;
      const byId = document.getElementById('app-sidebar');
      if (byId) return byId;
      const asides = document.querySelectorAll('aside');
      for (let i = 0; i < asides.length; i++) {
        const el = asides[i];
        if (el.closest('.mindmap-pro-root')) continue;
        const r = el.getBoundingClientRect();
        if (r.left <= 40 && r.width >= 44 && r.width <= 360 && r.height >= window.innerHeight * 0.55) {
          return el;
        }
      }
      return null;
    };

    let ro = null;
    const measure = () => {
      if (window.innerWidth < 768) {
        setLeftOffset(0);
        return;
      }
      const el = findSidebar();
      if (!el) {
        setLeftOffset(0);
        return;
      }
      const r = el.getBoundingClientRect();
      setLeftOffset(r.width >= 44 && r.width <= 360 ? Math.ceil(r.right) : 0);
      if (!ro && typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => {
          if (window.innerWidth < 768) return setLeftOffset(0);
          const nr = el.getBoundingClientRect();
          setLeftOffset(nr.width >= 44 && nr.width <= 360 ? Math.ceil(nr.right) : 0);
        });
        ro.observe(el);
      }
    };

    measure();
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, [enabled]);

  return leftOffset;
}

// =====================================================================
// 3. 성경 약어 · 개역개정 4판 자동 호출 & 원어 사전 로더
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

const OT_BOOK_SET = new Set([
  '창세기', '출애굽기', '레위기', '민수기', '신명기', '여호수아', '사사기', '룻기',
  '사무엘상', '사무엘하', '열왕기상', '열왕기하', '역대상', '역대하', '에스라', '느헤미야',
  '에스더', '욥기', '시편', '잠언', '전도서', '아가', '이사야', '예레미야', '예레미야애가',
  '에스겔', '다니엘', '호세아', '요엘', '아모스', '오바댜', '요나', '미가', '나훔',
  '하박국', '스바냐', '학개', '스가랴', '말라기'
]);

let cachedStrongsMaster = null;
async function ensureStrongsMasterLoaded() {
  if (cachedStrongsMaster) return cachedStrongsMaster;
  try {
    const res = await fetch('/data/strongs_korean_master.json');
    if (res.ok) {
      cachedStrongsMaster = await res.json();
      return cachedStrongsMaster;
    }
  } catch (_) {}
  cachedStrongsMaster = {};
  return cachedStrongsMaster;
}

function parseRefForLookup(refInput) {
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
    if (!info) return null;
    rawBook = info.bookKo;
    chapter = info.chapter || 1;
    startV = info.verse || 1;
    endV = startV;
  }

  const bookKo = MM_BIBLE_ABBR[rawBook] || rawBook;
  const canon = BIBLE_66_CANON.find(
    (b) => b.ko === bookKo || b.en.toLowerCase() === rawBook.toLowerCase() || b.ko.startsWith(rawBook)
  );
  if (!canon) return null;

  return {
    bookKo: canon.ko,
    bookEn: canon.en,
    chapter,
    startV,
    endV,
    isOT: OT_BOOK_SET.has(canon.ko)
  };
}

function lookupMindMapScripture(refInput, krv4Db = null) {
  const parsed = parseRefForLookup(refInput);
  if (!parsed) return null;

  const chIdx = Math.max(0, parsed.chapter - 1);
  const activeKrv4 = krv4Db || (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null);
  let chapArr =
    activeKrv4?.[parsed.bookEn]?.[chIdx] ||
    activeKrv4?.[parsed.bookKo]?.[chIdx] ||
    getKrv4ChapterVerses(parsed.bookEn, parsed.chapter);

  if (!Array.isArray(chapArr) || chapArr.length === 0) {
    const rawBookObj = (Array.isArray(bibleData) ? bibleData : []).find(
      (b) => b.name === parsed.bookEn || b.name === parsed.bookKo
    );
    chapArr = rawBookObj?.chapters?.[chIdx] || [];
  }

  const verses = [];
  for (let v = parsed.startV; v <= parsed.endV; v++) {
    if (!chapArr[v - 1]) continue;
    const rawStr = String(chapArr[v - 1]).replace(/&#x27;/g, "'").replace(/&quot;/g, '"').trim();
    const { pureText } = splitPericopeAndVerse(rawStr);
    verses.push(verses.length > 0 || parsed.endV > parsed.startV ? `(${v}) ${pureText}` : pureText);
  }
  if (verses.length === 0) return null;

  const label = `${parsed.bookKo} ${parsed.chapter}:${parsed.startV}${parsed.endV > parsed.startV ? `-${parsed.endV}` : ''}`;
  return { label, text: verses.join(' '), formatted: `[${label}] ${verses.join(' ')}` };
}

function resolveMindMapSpacebarAutoComplete(textBeforeCursor, krv4Db = null) {
  if (!textBeforeCursor) return null;
  const match = textBeforeCursor.match(/(?:^|[\s\n(>])([가-힣]{1,6})\s*(\d+):(\d+)(?:[-~](\d+))?$/);
  if (!match) return null;
  const token = match[0].replace(/^[\s\n(>]/, '');
  const found = lookupMindMapScripture(token, krv4Db);
  if (!found) return null;
  return { matchedToken: token, ...found };
}

function extractYoutubeIdSafe(urlOrId) {
  if (!urlOrId || typeof urlOrId !== 'string') return '';
  const clean = urlOrId.trim();
  const m = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|live\/|shorts\/|watch\?(?:.*&)?v=))([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : clean.length === 11 ? clean : '';
}

const compressThumb = (file, maxW = 420) =>
  new Promise((resolve, reject) => {
    const u = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (w > maxW) {
        h = Math.round((h * maxW) / w);
        w = maxW;
      }
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(u);
      resolve(c.toDataURL('image/jpeg', 0.76));
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(u);
      reject(err);
    };
    img.src = u;
  });

// =====================================================================
// 4. 그래프 무결성 보정 · 방향 인식 앵커 · 4종 프로 자동 레이아웃
// =====================================================================
const MINDMAP_PALETTE = [
  { name: '차콜', hex: '#1E293B' },
  { name: '로즈', hex: '#E11D48' },
  { name: '오렌지', hex: '#EA580C' },
  { name: '앰버', hex: '#D97706' },
  { name: '에메랄드', hex: '#059669' },
  { name: '틸', hex: '#0D9488' },
  { name: '스카이', hex: '#0284C7' },
  { name: '인디고', hex: '#4F46E5' },
  { name: '바이올렛', hex: '#7C3AED' },
  { name: '핑크', hex: '#DB2777' }
];

const CANVAS_BG_STYLES = [
  { id: 'dot', label: '도트' },
  { id: 'grid', label: '모눈' },
  { id: 'clean', label: '클린' }
];

const safeNum = (v, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

function sanitizeGraph(raw) {
  if (!raw || !Array.isArray(raw.nodes) || raw.nodes.length === 0) return null;
  const nodeMap = new Map();
  const cleanNodes = [];
  raw.nodes.forEach((n, idx) => {
    if (!n || !n.id || nodeMap.has(n.id)) return;
    const cn = {
      id: String(n.id),
      kind: n.kind || 'custom',
      badge: typeof n.badge === 'string' ? n.badge : '가지',
      text: typeof n.text === 'string' ? n.text : '',
      x: Math.round(safeNum(n.x, 700 + idx * 40)),
      y: Math.round(safeNum(n.y, 440 + idx * 30)),
      color: typeof n.color === 'string' && n.color ? n.color : '#2563EB',
      shape: n.shape || (n.id === 'root' ? 'solid' : 'card'),
      collapsed: Boolean(n.collapsed),
      interlinear: n.interlinear || null,
      image: typeof n.image === 'string' ? n.image : ''
    };
    nodeMap.set(cn.id, cn);
    cleanNodes.push(cn);
  });

  if (cleanNodes.length === 0) return null;

  const seenEdge = new Set();
  const cleanEdges = (Array.isArray(raw.edges) ? raw.edges : []).filter((e) => {
    if (!e || !e.from || !e.to || e.from === e.to) return false;
    if (!nodeMap.has(e.from) || !nodeMap.has(e.to)) return false;
    const pair = `${e.from}->${e.to}`;
    if (seenEdge.has(pair)) return false;
    seenEdge.add(pair);
    return true;
  }).map((e, idx) => ({
    id: e.id || `edge_${e.from}_${e.to}_${idx}`,
    from: e.from,
    to: e.to,
    color: e.color || nodeMap.get(e.to)?.color || '#2563EB',
    style: e.style || 'bezier',
    arrow: Boolean(e.arrow),
    width: safeNum(e.width, 2.5),
    cxOffset: safeNum(e.cxOffset, 0),
    cyOffset: safeNum(e.cyOffset, 0)
  }));

  return { nodes: cleanNodes, edges: cleanEdges };
}

function buildChildrenMap(edges) {
  const map = {};
  edges.forEach((e) => {
    if (!map[e.from]) map[e.from] = [];
    map[e.from].push(e.to);
  });
  return map;
}

function buildParentMap(edges) {
  const map = {};
  edges.forEach((e) => {
    if (!map[e.to]) map[e.to] = e.from;
  });
  return map;
}

function wouldCreateCycle(edges, fromId, toId) {
  if (fromId === toId) return true;
  const childrenMap = buildChildrenMap(edges);
  const visited = new Set();
  const stack = [toId];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (cur === fromId) return true;
    if (visited.has(cur)) continue;
    visited.add(cur);
    (childrenMap[cur] || []).forEach((k) => stack.push(k));
  }
  return false;
}

function getHiddenNodeIds(nodes, edges) {
  const childrenMap = buildChildrenMap(edges);
  const hidden = new Set();
  const markDesc = (id, depth = 0) => {
    if (depth > 30) return;
    (childrenMap[id] || []).forEach((cid) => {
      if (!hidden.has(cid)) {
        hidden.add(cid);
        markDesc(cid, depth + 1);
      }
    });
  };
  nodes.forEach((n) => {
    if (n.collapsed) markDesc(n.id, 0);
  });
  return hidden;
}

function getSmartBranchAnchors(fromN, toN, sz1, sz2, layoutMode) {
  const cx1 = fromN.x + sz1.w / 2;
  const cy1 = fromN.y + sz1.h / 2;
  const cx2 = toN.x + sz2.w / 2;
  const cy2 = toN.y + sz2.h / 2;
  const dx = cx2 - cx1;
  const dy = cy2 - cy1;

  if (layoutMode === 'org' || (layoutMode === 'radial' && Math.abs(dy) > Math.abs(dx) * 1.35)) {
    const goDown = dy >= 0;
    return {
      sx: cx1,
      sy: goDown ? fromN.y + sz1.h : fromN.y,
      tx: cx2,
      ty: goDown ? toN.y : toN.y + sz2.h,
      nx1: 0,
      ny1: goDown ? 1 : -1,
      nx2: 0,
      ny2: goDown ? -1 : 1
    };
  }

  const goRight = dx >= 0;
  return {
    sx: goRight ? fromN.x + sz1.w : fromN.x,
    sy: cy1,
    tx: goRight ? toN.x : toN.x + sz2.w,
    ty: cy2,
    nx1: goRight ? 1 : -1,
    ny1: 0,
    nx2: goRight ? -1 : 1,
    ny2: 0
  };
}

function computeProAutoLayout(nodes, edges, mode = 'balanced', nodeSizes = {}) {
  const root = nodes.find((n) => n.id === 'root') || nodes[0];
  if (!root) return nodes;

  const childrenMap = buildChildrenMap(edges);
  const hidden = getHiddenNodeIds(nodes, edges);
  const getSize = (id) => {
    const s = nodeSizes[id];
    if (s && s.w > 40 && s.h > 30) return s;
    return { w: id === 'root' ? 220 : 210, h: 76 };
  };

  const posMap = {};
  const subtreeHCache = {};

  const calcSubtreeH = (id, stack = new Set()) => {
    if (subtreeHCache[id] !== undefined) return subtreeHCache[id];
    if (stack.has(id)) return 92;
    const nextStack = new Set(stack);
    nextStack.add(id);

    const kids = (childrenMap[id] || []).filter((k) => !hidden.has(k));
    const h = getSize(id).h;
    const res =
      kids.length === 0
        ? Math.max(h, 70) + 28
        : Math.max(h + 28, kids.reduce((acc, k) => acc + calcSubtreeH(k, nextStack), 0));
    subtreeHCache[id] = res;
    return res;
  };

  const layoutHorizontal = (nodeId, x, yStart, ySpan, dir, visited = new Set()) => {
    if (visited.has(nodeId)) return;
    visited.add(nodeId);
    const sz = getSize(nodeId);
    const cy = yStart + ySpan / 2;
    posMap[nodeId] = { x: Math.round(x), y: Math.round(cy - sz.h / 2) };

    const kids = (childrenMap[nodeId] || []).filter((k) => !hidden.has(k));
    if (kids.length === 0) return;

    const totalH = kids.reduce((acc, k) => acc + calcSubtreeH(k), 0);
    let cursorY = cy - totalH / 2;
    const gapX = 96;

    kids.forEach((kId) => {
      const kSpan = calcSubtreeH(kId);
      const kSz = getSize(kId);
      const nextX = dir === 1 ? x + sz.w + gapX : x - kSz.w - gapX;
      layoutHorizontal(kId, nextX, cursorY, kSpan, dir, visited);
      cursorY += kSpan;
    });
  };

  if (mode === 'balanced') {
    const rSz = getSize(root.id);
    const rootX = 760;
    const rootY = 480;
    posMap[root.id] = { x: rootX, y: rootY };

    const lvl1 = (childrenMap[root.id] || []).filter((k) => !hidden.has(k));
    const rightKids = [];
    const leftKids = [];
    lvl1.forEach((id, idx) => (idx % 2 === 0 ? rightKids.push(id) : leftKids.push(id)));

    const rightTotal = rightKids.reduce((acc, k) => acc + calcSubtreeH(k), 0);
    let ry = rootY + rSz.h / 2 - rightTotal / 2;
    rightKids.forEach((kId) => {
      const span = calcSubtreeH(kId);
      layoutHorizontal(kId, rootX + rSz.w + 108, ry, span, 1);
      ry += span;
    });

    const leftTotal = leftKids.reduce((acc, k) => acc + calcSubtreeH(k), 0);
    let ly = rootY + rSz.h / 2 - leftTotal / 2;
    leftKids.forEach((kId) => {
      const span = calcSubtreeH(kId);
      const kSz = getSize(kId);
      layoutHorizontal(kId, rootX - kSz.w - 108, ly, span, -1);
      ly += span;
    });
  } else if (mode === 'logic') {
    const totalH = calcSubtreeH(root.id);
    layoutHorizontal(root.id, 140, Math.max(120, 480 - totalH / 2), totalH, 1);
  } else if (mode === 'org') {
    const wCache = {};
    const calcSubtreeW = (id, stack = new Set()) => {
      if (wCache[id] !== undefined) return wCache[id];
      if (stack.has(id)) return 240;
      const nextStack = new Set(stack);
      nextStack.add(id);
      const kids = (childrenMap[id] || []).filter((k) => !hidden.has(k));
      const w = getSize(id).w;
      const res =
        kids.length === 0
          ? w + 36
          : Math.max(w + 36, kids.reduce((acc, k) => acc + calcSubtreeW(k, nextStack), 0));
      wCache[id] = res;
      return res;
    };
    const layoutOrg = (id, xStart, xSpan, y, visited = new Set()) => {
      if (visited.has(id)) return;
      visited.add(id);
      const sz = getSize(id);
      const cx = xStart + xSpan / 2;
      posMap[id] = { x: Math.round(cx - sz.w / 2), y: Math.round(y) };
      const kids = (childrenMap[id] || []).filter((k) => !hidden.has(k));
      const totalW = kids.reduce((acc, k) => acc + calcSubtreeW(k), 0);
      let cursorX = cx - totalW / 2;
      kids.forEach((kId) => {
        const kSpan = calcSubtreeW(kId);
        layoutOrg(kId, cursorX, kSpan, y + sz.h + 84, visited);
        cursorX += kSpan;
      });
    };
    const rootW = calcSubtreeW(root.id);
    layoutOrg(root.id, Math.max(100, 780 - rootW / 2), rootW, 120);
  } else {
    const cx = 760;
    const cy = 480;
    posMap[root.id] = { x: cx, y: cy };
    const lvl1 = (childrenMap[root.id] || []).filter((k) => !hidden.has(k));
    lvl1.forEach((id1, i1) => {
      const ang = (i1 / Math.max(1, lvl1.length)) * Math.PI * 2 - Math.PI / 2;
      const x1 = Math.round(cx + Math.cos(ang) * 320);
      const y1 = Math.round(cy + Math.sin(ang) * 230);
      posMap[id1] = { x: x1, y: y1 };
      const lvl2 = (childrenMap[id1] || []).filter((k) => !hidden.has(k));
      lvl2.forEach((id2, i2) => {
        const subAng = ang + (i2 - (lvl2.length - 1) / 2) * 0.44;
        posMap[id2] = {
          x: Math.round(x1 + Math.cos(subAng) * 260),
          y: Math.round(y1 + Math.sin(subAng) * 155)
        };
      });
    });
  }

  return nodes.map((n) => (posMap[n.id] ? { ...n, x: posMap[n.id].x, y: posMap[n.id].y } : n));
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
      x: 760,
      y: 460,
      color: '#1E293B',
      shape: 'solid',
      collapsed: false,
      interlinear: null,
      image: ''
    },
    { id: 'point1', kind: 'point1', badge: '제1대지', text: safeDay.sermonPoint1 || '제1대지 핵심 내용', x: 1080, y: 360, color: '#E11D48', shape: 'card', collapsed: false },
    { id: 'point2', kind: 'point2', badge: '제2대지', text: safeDay.sermonPoint2 || '제2대지 핵심 내용', x: 430, y: 360, color: '#D97706', shape: 'card', collapsed: false },
    { id: 'point3', kind: 'point3', badge: '제3대지', text: safeDay.sermonPoint3 || '제3대지 핵심 내용', x: 1080, y: 540, color: '#0D9488', shape: 'card', collapsed: false },
    { id: 'apply', kind: 'apply', badge: '적용질문', text: applyList[0] || '오늘 삶에 적용할 질문', x: 430, y: 540, color: '#7C3AED', shape: 'card', collapsed: false }
  ];

  const edges = [
    { id: 'e_root_p1', from: 'root', to: 'point1', color: '#E11D48', style: 'bezier', arrow: false, width: 2.8, cxOffset: 0, cyOffset: 0 },
    { id: 'e_root_p2', from: 'root', to: 'point2', color: '#D97706', style: 'bezier', arrow: false, width: 2.8, cxOffset: 0, cyOffset: 0 },
    { id: 'e_root_p3', from: 'root', to: 'point3', color: '#0D9488', style: 'bezier', arrow: false, width: 2.8, cxOffset: 0, cyOffset: 0 },
    { id: 'e_root_app', from: 'root', to: 'apply', color: '#7C3AED', style: 'bezier', arrow: false, width: 2.8, cxOffset: 0, cyOffset: 0 }
  ];

  if (exampleRefs.length > 0) {
    nodes.push({
      id: 'example',
      kind: 'example',
      badge: '예시구절',
      text: exampleRefs.join(', '),
      x: 1080,
      y: 660,
      color: '#0284C7',
      shape: 'card',
      collapsed: false
    });
    edges.push({ id: 'e_root_ex', from: 'root', to: 'example', color: '#0284C7', style: 'bezier', arrow: false, width: 2.4, cxOffset: 0, cyOffset: 0 });
  }

  return { nodes: computeProAutoLayout(nodes, edges, 'balanced'), edges };
}

// 캔버스 한글 자동 줄바꿈 헬퍼
function wrapCanvasText(ctx, text, maxWidth, maxLines = 4) {
  const result = [];
  const paragraphs = String(text || '').split('\n');
  for (const para of paragraphs) {
    let line = '';
    for (let i = 0; i < para.length; i++) {
      const testLine = line + para[i];
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        result.push(line);
        line = para[i];
        if (result.length >= maxLines) return result;
      } else {
        line = testLine;
      }
    }
    if (line) result.push(line);
    if (result.length >= maxLines) return result.slice(0, maxLines);
  }
  return result.slice(0, maxLines);
}

// =====================================================================
// 5. 메인 마인드맵 내부 컴포넌트
// =====================================================================
function SermonMindMapProInner({
  isDark,
  safeDay = {},
  date,
  updateDay,
  onQuickAddNode,
  onInsertMindMapToNote,
  onShareToGtcGram,
  videoId
}) {
  const storageKey = `sermon_mindmap_xpro_v3_${date || 'active'}`;

  const [krv4Db, setKrv4Db] = useState(() => (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null));
  useEffect(() => {
    ensureKrv4TxtLoaded().then((db) => {
      if (db) setKrv4Db(db);
    });
  }, []);

  const [graph, setGraph] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      const clean = sanitizeGraph(saved);
      if (clean) return clean;
    } catch (_) {}
    return buildInitialMindMapGraph(safeDay);
  });

  // IndexedDB에서 대용량 이미지 포함 그래프 우선 복원
  useEffect(() => {
    let mounted = true;
    idbGetGraph(storageKey).then((saved) => {
      if (!mounted || !saved) return;
      const clean = sanitizeGraph(saved);
      if (clean) setGraph(clean);
    });
    return () => { mounted = false; };
  }, [storageKey]);

  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 0.85 });
  const [layoutMode, setLayoutMode] = useState('balanced');
  const [canvasBgStyle, setCanvasBgStyle] = useState('dot');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPipVideo, setShowPipVideo] = useState(false);
  const [showMinimap, setShowMinimap] = useState(true);

  const sidebarOffset = useActiveSidebarOffset(isFullscreen);

  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState('root');
  const [selectedEdgeId, setSelectedEdgeId] = useState(null);
  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editDraft, setEditDraft] = useState({ badge: '', text: '', scriptureQuery: '', image: '' });
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [nodeSearchQuery, setNodeSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const [showInterlinearDrawer, setShowInterlinearDrawer] = useState(false);
  const [interlinearQuery, setInterlinearQuery] = useState(safeDay.sermonReference || '창세기 1:1');
  const [interlinearWords, setInterlinearWords] = useState([]);
  const [isLoadingInterlinear, setIsLoadingInterlinear] = useState(false);

  const [nodeSizes, setNodeSizes] = useState({});
  const nodeDomRefs = useRef({});
  const viewportElRef = useRef(null);
  const nodeImgInputRef = useRef(null);
  const prevSafeDaySigRef = useRef('');
  const saveTimerRef = useRef(null);

  const [draggingNode, setDraggingNode] = useState(null);
  const [draggingHandle, setDraggingHandle] = useState(null);
  const [linkingFrom, setLinkingFrom] = useState(null);
  const panDragRef = useRef(null);
  const activeTouchesRef = useRef(new Map());
  const pinchStartRef = useRef(null);

  const activeYoutubeId = useMemo(
    () => videoId || extractYoutubeIdSafe(safeDay.sermonVideoId || safeDay.sermonVideoUrl || ''),
    [videoId, safeDay.sermonVideoId, safeDay.sermonVideoUrl]
  );

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2200);
  }, []);

  // IndexedDB 우선 저장 + localStorage에는 가벼운 텍스트 버전만 백업
  const schedulePersist = useCallback(
    (nextGraph) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        idbSetGraph(storageKey, nextGraph);
        try {
          const lightGraph = {
            ...nextGraph,
            nodes: nextGraph.nodes.map((n) => (n.image && n.image.length > 8000 ? { ...n, image: '' } : n))
          };
          localStorage.setItem(storageKey, JSON.stringify(lightGraph));
        } catch (_) {}
      }, 250);
    },
    [storageKey]
  );

  useEffect(() => () => saveTimerRef.current && clearTimeout(saveTimerRef.current), []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setNodeSizes((prev) => {
        let changed = false;
        const next = { ...prev };
        graph.nodes.forEach((n) => {
          const el = nodeDomRefs.current[n.id];
          if (el) {
            const w = Math.round(el.offsetWidth);
            const h = Math.round(el.offsetHeight);
            if (w > 20 && h > 20 && (!prev[n.id] || Math.abs(prev[n.id].w - w) > 2 || Math.abs(prev[n.id].h - h) > 2)) {
              next[n.id] = { w, h };
              changed = true;
            }
          }
        });
        return changed ? next : prev;
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [graph.nodes, editingNodeId, isFullscreen]);

  const fitToScreen = useCallback(
    (targetNodes = null) => {
      const box = viewportElRef.current;
      const list = targetNodes || graph.nodes;
      if (!box || list.length === 0) return;

      const hidden = getHiddenNodeIds(list, graph.edges);
      const visible = list.filter((n) => !hidden.has(n.id));
      if (visible.length === 0) return;

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      visible.forEach((n) => {
        const sz = nodeSizes[n.id] || { w: 215, h: 76 };
        minX = Math.min(minX, safeNum(n.x, 700));
        minY = Math.min(minY, safeNum(n.y, 440));
        maxX = Math.max(maxX, safeNum(n.x, 700) + sz.w);
        maxY = Math.max(maxY, safeNum(n.y, 440) + sz.h);
      });

      const contentW = Math.max(220, maxX - minX);
      const contentH = Math.max(150, maxY - minY);
      const pad = box.clientWidth < 640 ? 28 : 64;
      const availW = Math.max(140, box.clientWidth - pad * 2);
      const availH = Math.max(140, box.clientHeight - pad * 2);

      const scale = Math.max(0.35, Math.min(1.15, Math.min(availW / contentW, availH / contentH)));
      const x = (box.clientWidth - contentW * scale) / 2 - minX * scale;
      const y = (box.clientHeight - contentH * scale) / 2 - minY * scale;

      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(scale)) {
        setViewport({ x, y, scale: Number(scale.toFixed(3)) });
      }
    },
    [graph.nodes, graph.edges, nodeSizes]
  );

  const focusNodeInView = useCallback(
    (nodeId) => {
      const box = viewportElRef.current;
      const node = graph.nodes.find((n) => n.id === nodeId);
      if (!box || !node) return;
      const sz = nodeSizes[node.id] || { w: 215, h: 76 };
      setViewport((prev) => ({
        ...prev,
        x: box.clientWidth / 2 - (node.x + sz.w / 2) * prev.scale,
        y: box.clientHeight / 2 - (node.y + sz.h / 2) * prev.scale
      }));
      setSelectedNodeId(node.id);
    },
    [graph.nodes, nodeSizes]
  );

  useEffect(() => {
    const t = setTimeout(() => fitToScreen(), 110);
    return () => clearTimeout(t);
  }, [isFullscreen, sidebarOffset]);

  const commitGraph = useCallback(
    (updater, recordHistory = true) => {
      setGraph((prev) => {
        const rawNext = typeof updater === 'function' ? updater(prev) : updater;
        const next = sanitizeGraph(rawNext) || prev;
        if (recordHistory) {
          setUndoStack((u) => [...u.slice(-24), prev]);
          setRedoStack([]);
        }
        schedulePersist(next);
        return next;
      });
    },
    [schedulePersist]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const prev = u[u.length - 1];
      setRedoStack((r) => [...r.slice(-24), graph]);
      setGraph(prev);
      schedulePersist(prev);
      return u.slice(0, -1);
    });
  }, [graph, schedulePersist]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setUndoStack((u) => [...u.slice(-24), graph]);
      setGraph(next);
      schedulePersist(next);
      return r.slice(0, -1);
    });
  }, [graph, schedulePersist]);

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
        if (n.id === 'root') return { ...n, badge: safeDay.sermonReference || n.badge, text: safeDay.sermonTitle || n.text };
        if (n.id === 'point1' && safeDay.sermonPoint1) return { ...n, text: safeDay.sermonPoint1 };
        if (n.id === 'point2' && safeDay.sermonPoint2) return { ...n, text: safeDay.sermonPoint2 };
        if (n.id === 'point3' && safeDay.sermonPoint3) return { ...n, text: safeDay.sermonPoint3 };
        if (n.id === 'apply' && Array.isArray(safeDay.applyQuestions) && safeDay.applyQuestions[0]) {
          return { ...n, text: safeDay.applyQuestions[0] };
        }
        return n;
      });
      const updated = { ...prev, nodes: nextNodes };
      schedulePersist(updated);
      return updated;
    });
  }, [safeDay, schedulePersist]);

  const handleApplyLayout = useCallback(
    (mode) => {
      setLayoutMode(mode);
      const laidOutNodes = computeProAutoLayout(graph.nodes, graph.edges, mode, nodeSizes);
      commitGraph((prev) => ({
        nodes: laidOutNodes,
        edges: prev.edges.map((e) => ({ ...e, cxOffset: 0, cyOffset: 0 }))
      }));
      setTimeout(() => fitToScreen(laidOutNodes), 70);
    },
    [graph.nodes, graph.edges, nodeSizes, commitGraph, fitToScreen]
  );

  const handleToggleCollapse = (nodeId) => {
    commitGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, collapsed: !n.collapsed } : n))
    }));
  };

  // ★ 수정: 생성 시점에는 더미 텍스트("새 가지 내용")를 safeDay에 오염시키지 않음
  const handleAddChildBranch = useCallback(
    (parentId, customPayload = null) => {
      const parent = graph.nodes.find((n) => n.id === parentId) || graph.nodes[0];
      if (!parent) return;

      const siblingCount = graph.edges.filter((e) => e.from === parent.id).length;
      const newId = `node_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const branchColor =
        customPayload?.color ||
        (parent.id === 'root' ? MINDMAP_PALETTE[(siblingCount + 1) % MINDMAP_PALETTE.length].hex : parent.color);

      const newNode = {
        id: newId,
        kind: customPayload?.kind || 'custom',
        badge: customPayload?.badge || (parent.id === 'root' ? `가지 ${siblingCount + 1}` : '세부 가지'),
        text: customPayload?.text || '',
        x: Math.round(parent.x + 280),
        y: Math.round(parent.y + (siblingCount - 0.5) * 90),
        color: branchColor,
        shape: customPayload?.shape || 'card',
        collapsed: false,
        interlinear: customPayload?.interlinear || null,
        image: customPayload?.image || ''
      };

      const newEdge = {
        id: `edge_${parent.id}_${newId}`,
        from: parent.id,
        to: newId,
        color: branchColor,
        style: 'bezier',
        arrow: false,
        width: parent.id === 'root' ? 2.8 : 2.2,
        cxOffset: 0,
        cyOffset: 0
      };

      const nextNodesRaw = graph.nodes.map((n) => (n.id === parent.id ? { ...n, collapsed: false } : n)).concat(newNode);
      const nextEdges = [...graph.edges, newEdge];
      const nextNodes = computeProAutoLayout(nextNodesRaw, nextEdges, layoutMode, nodeSizes);

      commitGraph({ nodes: nextNodes, edges: nextEdges });
      setSelectedNodeId(newId);
      setSelectedEdgeId(null);

      if (!customPayload) {
        setEditingNodeId(newId);
        setEditDraft({ badge: newNode.badge, text: '', scriptureQuery: '', image: '' });
      }
    },
    [graph, layoutMode, nodeSizes, commitGraph]
  );

  const handleAddSiblingBranch = useCallback(
    (nodeId) => {
      if (!nodeId || nodeId === 'root') {
        handleAddChildBranch('root');
        return;
      }
      const pMap = buildParentMap(graph.edges);
      const parentId = pMap[nodeId] || 'root';
      handleAddChildBranch(parentId);
    },
    [graph.edges, handleAddChildBranch]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (editingNodeId) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowSearchBar((v) => !v);
      } else if (e.key === 'Tab' && selectedNodeId) {
        e.preventDefault();
        handleAddChildBranch(selectedNodeId);
      } else if (e.key === 'Enter' && selectedNodeId) {
        e.preventDefault();
        handleAddSiblingBranch(selectedNodeId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedNodeId && selectedNodeId !== 'root') {
        e.preventDefault();
        commitGraph((prev) => ({
          nodes: prev.nodes.filter((n) => n.id !== selectedNodeId),
          edges: prev.edges.filter((ed) => ed.from !== selectedNodeId && ed.to !== selectedNodeId)
        }));
        setSelectedNodeId('root');
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingNodeId, selectedNodeId, isFullscreen, handleUndo, handleRedo, handleAddChildBranch, handleAddSiblingBranch, commitGraph]);

  const fetchInterlinearWords = useCallback(async (refStr) => {
    const parsed = parseRefForLookup(refStr);
    if (!parsed) {
      showToast('구절 형식을 확인하세요. (예: 요 3:16, 창 1:1)');
      return;
    }
    setIsLoadingInterlinear(true);
    setInterlinearWords([]);
    try {
      const masterDict = await ensureStrongsMasterLoaded();
      if (!supabase) return;
      const { data } = await supabase
        .from('interlinear_bible')
        .select('*')
        .eq('book', parsed.bookKo)
        .eq('chapter', parsed.chapter)
        .eq('verse', parsed.startV)
        .order('word_order', { ascending: true });

      const enriched = (data || []).map((w) => {
        const sId = (w.strongs_id || '').trim();
        const m = masterDict?.[sId] || {};
        return {
          id: w.id || w.word_order,
          original: (w.original_word || '').replace(/[\u0591-\u05AF]/g, '').trim(),
          strongs: sId || (parsed.isOT ? 'H0000' : 'G0000'),
          pron: m.pron || (w.pronunciation ? `[${w.pronunciation.replace(/[[\]]/g, '')}]` : ''),
          korean: m.korean || w.korean_trans || '원어',
          grammar: w.grammar || '',
          isOT: parsed.isOT,
          refLabel: `${parsed.bookKo} ${parsed.chapter}:${parsed.startV}`
        };
      });
      setInterlinearWords(enriched);
    } catch (_) {
      showToast('원어 데이터를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsLoadingInterlinear(false);
    }
  }, [showToast]);

  const handleAttachInterlinearWord = (word, mode = 'child') => {
    const targetId = selectedNodeId || 'root';
    if (mode === 'child') {
      handleAddChildBranch(targetId, {
        kind: 'interlinear',
        badge: `${word.strongs} · ${word.refLabel}`,
        text: `${word.korean} ${word.pron}`,
        color: '#0D9488',
        shape: 'card',
        interlinear: word
      });
      showToast(`[${word.original}] 원어 가지가 추가되었습니다.`);
    } else {
      commitGraph((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === targetId ? { ...n, interlinear: word } : n))
      }));
      showToast(`[${word.original}] 원어가 선택 노드에 매핑되었습니다.`);
    }
  };

  // ★ 수정 완료 시점에만 설교 노트 양방향 동기화
  const commitNodeEdit = () => {
    if (!editingNodeId) return;
    const targetId = editingNodeId;
    const cleanText = editDraft.text.trim() || '내용 입력';
    const cleanBadge = editDraft.badge.trim() || '가지';

    commitGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === targetId ? { ...n, badge: cleanBadge, text: cleanText, image: editDraft.image || '' } : n
      )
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
      } else if (onQuickAddNode && cleanText !== '내용 입력') {
        const pMap = buildParentMap(graph.edges);
        const parentId = pMap[targetId];
        if (['point1', 'point2', 'point3', 'apply'].includes(parentId)) {
          onQuickAddNode(parentId, cleanText);
        }
      }
    }
    setEditingNodeId(null);
  };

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
        showToast(`[${resolved.label}] 본문이 자동 호출되었습니다.`);
        return;
      }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commitNodeEdit();
    }
  };

  const adjustZoom = useCallback((deltaOrFactor, isMultiplier = false) => {
    const box = viewportElRef.current;
    setViewport((prev) => {
      const baseScale = safeNum(prev.scale, 0.85) || 0.85;
      const nextScale = Math.max(
        0.32,
        Math.min(2.2, Number((isMultiplier ? baseScale * deltaOrFactor : baseScale + deltaOrFactor).toFixed(3)))
      );
      if (!box) return { ...prev, scale: nextScale };
      const cx = box.clientWidth / 2;
      const cy = box.clientHeight / 2;
      const ratio = nextScale / baseScale;
      return {
        scale: nextScale,
        x: cx - (cx - safeNum(prev.x, 0)) * ratio,
        y: cy - (cy - safeNum(prev.y, 0)) * ratio
      };
    });
  }, []);

  useEffect(() => {
    const el = viewportElRef.current;
    if (!el) return;
    const onNativeWheel = (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        adjustZoom(e.deltaY < 0 ? 1.1 : 0.91, true);
      } else {
        setViewport((prev) => ({
          ...prev,
          x: safeNum(prev.x, 0) - safeNum(e.deltaX, 0),
          y: safeNum(prev.y, 0) - safeNum(e.deltaY, 0)
        }));
      }
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [adjustZoom]);

  const handleViewportPointerDown = (e) => {
    activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activeTouchesRef.current.size === 2) {
      const pts = Array.from(activeTouchesRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist: Math.max(10, dist), startScale: viewport.scale };
      panDragRef.current = null;
      return;
    }

    setSelectedEdgeId(null);
    panDragRef.current = { startX: e.clientX, startY: e.clientY, origX: viewport.x, origY: viewport.y };
  };

  const handleViewportPointerMove = (e) => {
    if (activeTouchesRef.current.has(e.pointerId)) {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activeTouchesRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activeTouchesRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nextScale = Math.max(0.32, Math.min(2.2, pinchStartRef.current.startScale * (dist / pinchStartRef.current.dist)));
      setViewport((prev) => ({ ...prev, scale: Number(nextScale.toFixed(3)) }));
      return;
    }

    const scale = Math.max(0.2, safeNum(viewport.scale, 0.85));

    if (draggingNode) {
      const dx = (e.clientX - draggingNode.startX) / scale;
      const dy = (e.clientY - draggingNode.startY) / scale;
      setGraph((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) =>
          n.id === draggingNode.id ? { ...n, x: Math.round(draggingNode.origX + dx), y: Math.round(draggingNode.origY + dy) } : n
        )
      }));
      return;
    }

    if (draggingHandle) {
      const dx = ((e.clientX - draggingHandle.startX) / scale) * 2;
      const dy = ((e.clientY - draggingHandle.startY) / scale) * 2;
      setGraph((prev) => ({
        ...prev,
        edges: prev.edges.map((ed) =>
          ed.id === draggingHandle.id
            ? { ...ed, cxOffset: Math.round(draggingHandle.origCx + dx), cyOffset: Math.round(draggingHandle.origCy + dy) }
            : ed
        )
      }));
      return;
    }

    if (linkingFrom && viewportElRef.current) {
      const rect = viewportElRef.current.getBoundingClientRect();
      setLinkingFrom((prev) =>
        prev
          ? {
              ...prev,
              curX: (e.clientX - rect.left - viewport.x) / scale,
              curY: (e.clientY - rect.top - viewport.y) / scale
            }
          : null
      );
      return;
    }

    if (panDragRef.current) {
      setViewport((prev) => ({
        ...prev,
        x: panDragRef.current.origX + (e.clientX - panDragRef.current.startX),
        y: panDragRef.current.origY + (e.clientY - panDragRef.current.startY)
      }));
    }
  };

  const handleViewportPointerUp = (e) => {
    activeTouchesRef.current.delete(e.pointerId);
    if (activeTouchesRef.current.size < 2) pinchStartRef.current = null;

    if (draggingNode) {
      commitGraph((prev) => prev, true);
      setDraggingNode(null);
    }
    if (draggingHandle) {
      commitGraph((prev) => prev, true);
      setDraggingHandle(null);
    }
    if (linkingFrom) setLinkingFrom(null);
    panDragRef.current = null;
  };
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

  const startPortLinking = (e, node, dir) => {
    e.stopPropagation();
    const sz = nodeSizes[node.id] || { w: 215, h: 76 };
    let px = node.x + sz.w / 2;
    let py = node.y + sz.h / 2;
    if (dir === 'right') px = node.x + sz.w;
    else if (dir === 'left') px = node.x;
    else if (dir === 'top') py = node.y;
    else if (dir === 'bottom') py = node.y + sz.h;
    setLinkingFrom({ nodeId: node.id, x: px, y: py, curX: px, curY: py });
  };

  const handleInsertScriptureIntoDraft = () => {
    const q = editDraft.scriptureQuery.trim() || editDraft.badge.trim();
    const found = lookupMindMapScripture(q, krv4Db);
    if (!found) {
      showToast('성경 장·절을 찾을 수 없습니다. (예: 요 3:16, 창 1:1-3)');
      return;
    }
    setEditDraft((prev) => ({
      ...prev,
      badge: prev.badge === '본문 말씀' || prev.badge === '가지' ? found.label : prev.badge,
      text: prev.text && prev.text !== '새 가지 내용' ? `${prev.text}\n${found.formatted}` : found.formatted,
      scriptureQuery: ''
    }));
    showToast(`[${found.label}] 본문이 노드에 삽입되었습니다.`);
  };

  const handleNodeImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const thumb = await compressThumb(file);
      setEditDraft((prev) => ({ ...prev, image: thumb }));
    } catch (_) {
      showToast('이미지를 불러올 수 없습니다.');
    }
    e.target.value = '';
  };

  // 마크다운 계층형 아웃라인 복사
  const handleCopyMarkdownOutline = () => {
    const root = graph.nodes.find((n) => n.id === 'root') || graph.nodes[0];
    if (!root) return;
    const cMap = buildChildrenMap(graph.edges);
    const lines = [`# ${root.text} (${root.badge})`];
    const visited = new Set([root.id]);

    const walk = (id, depth) => {
      if (depth > 12) return;
      (cMap[id] || []).forEach((cid) => {
        if (visited.has(cid)) return;
        visited.add(cid);
        const nd = graph.nodes.find((x) => x.id === cid);
        if (!nd) return;
        const indent = '  '.repeat(Math.max(0, depth - 1));
        const interStr = nd.interlinear ? ` \`${nd.interlinear.original} ${nd.interlinear.strongs}\`` : '';
        lines.push(`${indent}- **[${nd.badge}]** ${nd.text.replace(/\n/g, ' ')}${interStr}`);
        walk(cid, depth + 1);
      });
    };
    walk(root.id, 1);
    navigator.clipboard?.writeText?.(lines.join('\n'));
    showToast('마크다운 계층 구조가 클립보드에 복사되었습니다.');
  };

  // ★ 고도화 2x PNG 렌더러 (자동 줄바꿈 · 원어 배지 · 첨부 사진까지 완벽 출력)
  const renderMindMapToPngDataUrl = useCallback(async () => {
    const hidden = getHiddenNodeIds(graph.nodes, graph.edges);
    const vNodes = graph.nodes.filter((n) => !hidden.has(n.id));
    const vEdges = graph.edges.filter((e) => !hidden.has(e.from) && !hidden.has(e.to));
    if (vNodes.length === 0) return null;

    // 첨부 이미지 사전 로드
    const loadedImgs = {};
    await Promise.all(
      vNodes
        .filter((n) => n.image)
        .map(
          (n) =>
            new Promise((resolve) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => {
                loadedImgs[n.id] = img;
                resolve();
              };
              img.onerror = () => resolve();
              img.src = n.image;
            })
        )
    );

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    vNodes.forEach((n) => {
      const sz = nodeSizes[n.id] || { w: 215, h: 76 };
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + sz.w);
      maxY = Math.max(maxY, n.y + sz.h);
    });

    const pad = 64;
    const dpr = 2;
    const cw = Math.max(480, maxX - minX + pad * 2);
    const ch = Math.max(320, maxY - minY + pad * 2);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    ctx.fillStyle = isDark ? '#0E1117' : '#F8FAFC';
    ctx.fillRect(0, 0, cw, ch);

    const ox = pad - minX;
    const oy = pad - minY;

    // 1) 연결선 렌더
    vEdges.forEach((ed) => {
      const fromN = vNodes.find((n) => n.id === ed.from);
      const toN = vNodes.find((n) => n.id === ed.to);
      if (!fromN || !toN) return;
      const sz1 = nodeSizes[fromN.id] || { w: 215, h: 76 };
      const sz2 = nodeSizes[toN.id] || { w: 215, h: 76 };
      const anc = getSmartBranchAnchors(fromN, toN, sz1, sz2, layoutMode);
      const sx = anc.sx + ox;
      const sy = anc.sy + oy;
      const tx = anc.tx + ox;
      const ty = anc.ty + oy;
      const dist = Math.hypot(tx - sx, ty - sy);
      const bend = Math.min(110, Math.max(36, dist * 0.4));

      ctx.save();
      ctx.strokeStyle = ed.color || '#2563EB';
      ctx.lineWidth = ed.width || 2.6;
      ctx.lineCap = 'round';
      if (ed.style === 'dashed') ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      if (ed.style === 'straight') {
        ctx.lineTo(tx, ty);
      } else if (ed.style === 'elbow') {
        const midX = (sx + tx) / 2 + (ed.cxOffset || 0);
        ctx.lineTo(midX, sy);
        ctx.lineTo(midX, ty);
        ctx.lineTo(tx, ty);
      } else {
        ctx.bezierCurveTo(
          sx + anc.nx1 * bend + (ed.cxOffset || 0),
          sy + anc.ny1 * bend + (ed.cyOffset || 0),
          tx + anc.nx2 * bend + (ed.cxOffset || 0),
          ty + anc.ny2 * bend + (ed.cyOffset || 0),
          tx,
          ty
        );
      }
      ctx.stroke();
      ctx.restore();
    });

    // 2) 노드 카드 + 첨부 사진 + 원어 배지 + 자동 줄바꿈 텍스트 렌더
    vNodes.forEach((n) => {
      const sz = nodeSizes[n.id] || { w: 215, h: 76 };
      const x = n.x + ox;
      const y = n.y + oy;
      const isSolid = (n.shape || (n.id === 'root' ? 'solid' : 'card')) === 'solid';

      ctx.save();
      ctx.fillStyle = isSolid ? n.color : isDark ? '#14171F' : '#FFFFFF';
      ctx.strokeStyle = isSolid ? n.color : isDark ? '#2E3440' : '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, sz.w, sz.h, n.shape === 'pill' ? Math.min(28, sz.h / 2) : 14);
      ctx.fill();
      ctx.stroke();

      let curY = y + 10;

      // 첨부 사진 렌더
      if (loadedImgs[n.id]) {
        const imgH = Math.min(72, sz.h * 0.42);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x + 10, curY, sz.w - 20, imgH, 8);
        ctx.clip();
        ctx.drawImage(loadedImgs[n.id], x + 10, curY, sz.w - 20, imgH);
        ctx.restore();
        curY += imgH + 8;
      }

      // 배지
      ctx.fillStyle = isSolid ? 'rgba(255,255,255,0.85)' : n.color;
      ctx.font = 'bold 10.5px sans-serif';
      ctx.fillText(String(n.badge || '').slice(0, 28), x + 12, curY + 10);
      curY += 16;

      // 원어 배지
      if (n.interlinear) {
        ctx.fillStyle = isSolid ? '#FDE68A' : '#0D9488';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`${n.interlinear.original || ''} (${n.interlinear.strongs || ''})`, x + 12, curY + 11);
        curY += 18;
      }

      // 자동 줄바꿈 본문
      ctx.fillStyle = isSolid ? '#FFFFFF' : isDark ? '#F8FAFC' : '#0F172A';
      ctx.font = 'bold 12.5px sans-serif';
      const lines = wrapCanvasText(ctx, n.text || '', sz.w - 24, 5);
      lines.forEach((ln, li) => {
        ctx.fillText(ln, x + 12, curY + 13 + li * 16);
      });
      ctx.restore();
    });

    return canvas.toDataURL('image/png');
  }, [graph.nodes, graph.edges, nodeSizes, isDark, layoutMode]);

  const handleExportPng = async () => {
    try {
      const dataUrl = await renderMindMapToPngDataUrl();
      if (!dataUrl) return;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `예배노트_마인드맵_${date || 'export'}.png`;
      a.click();
      showToast('고해상도 마인드맵 이미지(.png)가 저장되었습니다.');
    } catch (_) {
      showToast('이미지 저장 중 오류가 발생했습니다.');
    }
  };

  const handleInsertToNote = async () => {
    try {
      const dataUrl = await renderMindMapToPngDataUrl();
      if (!dataUrl) return;
      if (onInsertMindMapToNote) {
        onInsertMindMapToNote(dataUrl);
      } else {
        showToast('노트 삽입 핸들러가 연결되지 않았습니다.');
      }
    } catch (_) {
      showToast('노트 삽입 중 오류가 발생했습니다.');
    }
  };

  const handleShareGram = async () => {
    try {
      const dataUrl = await renderMindMapToPngDataUrl();
      if (!dataUrl) return;
      const root = graph.nodes.find((n) => n.id === 'root');
      if (onShareToGtcGram) {
        onShareToGtcGram(dataUrl, root?.text || safeDay.sermonTitle || '주일 예배 마인드맵');
      } else {
        showToast('GTC GRAM 공유 기능이 준비되었습니다.');
      }
    } catch (_) {
      showToast('GTC GRAM 공유 중 오류가 발생했습니다.');
    }
  };

  const hiddenNodeIds = useMemo(() => getHiddenNodeIds(graph.nodes, graph.edges), [graph.nodes, graph.edges]);
  const childrenMap = useMemo(() => buildChildrenMap(graph.edges), [graph.edges]);
  const visibleNodes = useMemo(() => graph.nodes.filter((n) => !hiddenNodeIds.has(n.id)), [graph.nodes, hiddenNodeIds]);
  const visibleEdges = useMemo(
    () => graph.edges.filter((e) => !hiddenNodeIds.has(e.from) && !hiddenNodeIds.has(e.to)),
    [graph.edges, hiddenNodeIds]
  );

  const matchedSearchNodes = useMemo(() => {
    const q = nodeSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return visibleNodes.filter(
      (n) =>
        (n.text || '').toLowerCase().includes(q) ||
        (n.badge || '').toLowerCase().includes(q) ||
        (n.interlinear?.original || '').toLowerCase().includes(q)
    );
  }, [visibleNodes, nodeSearchQuery]);

  const matchedSearchIdSet = useMemo(() => new Set(matchedSearchNodes.map((n) => n.id)), [matchedSearchNodes]);

  const minimapData = useMemo(() => {
    if (visibleNodes.length === 0) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    visibleNodes.forEach((n) => {
      const sz = nodeSizes[n.id] || { w: 215, h: 76 };
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + sz.w);
      maxY = Math.max(maxY, n.y + sz.h);
    });
    const pad = 80;
    const spanW = Math.max(400, maxX - minX + pad * 2);
    const spanH = Math.max(260, maxY - minY + pad * 2);
    return { minX: minX - pad, minY: minY - pad, spanW, spanH };
  }, [visibleNodes, nodeSizes]);

  const selectedNode = graph.nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedEdge = graph.edges.find((e) => e.id === selectedEdgeId) || null;

  const borderCol = isDark ? 'border-[#262B36]' : 'border-[#E2E8F0]';
  const subBg = isDark ? 'bg-[#1D212B]' : 'bg-[#F1F5F9]';
  const surfaceBg = isDark ? 'bg-[#14171F]' : 'bg-white';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';

  const canvasBgInline = useMemo(() => {
    if (canvasBgStyle === 'clean') return {};
    const step = Math.max(12, 22 * viewport.scale);
    if (canvasBgStyle === 'grid') {
      const col = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(148,163,184,0.22)';
      return {
        backgroundImage: `linear-gradient(to right, ${col} 1px, transparent 1px), linear-gradient(to bottom, ${col} 1px, transparent 1px)`,
        backgroundSize: `${step}px ${step}px`,
        backgroundPosition: `${viewport.x}px ${viewport.y}px`
      };
    }
    return {
      backgroundImage: isDark
        ? 'radial-gradient(#2A303E 1.25px, transparent 1.25px)'
        : 'radial-gradient(#CBD5E1 1.25px, transparent 1.25px)',
      backgroundSize: `${step}px ${step}px`,
      backgroundPosition: `${viewport.x}px ${viewport.y}px`
    };
  }, [canvasBgStyle, isDark, viewport.scale, viewport.x, viewport.y]);

  return (
    <div
      style={isFullscreen ? { left: `${sidebarOffset}px`, right: 0 } : undefined}
      className={`mindmap-pro-root ${
        isFullscreen
          ? `fixed top-0 bottom-0 z-[130] h-[100dvh] flex flex-col ${surfaceBg} ${textMain} transition-[left] duration-150`
          : `relative flex flex-col rounded-2xl border ${borderCol} ${surfaceBg} ${textMain} overflow-hidden`
      } select-none`}
    >
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[160] bg-[#18181B] text-white text-[12px] font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 whitespace-nowrap pointer-events-none">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. 상단 XMind 프로 툴바 */}
      <div className={`px-2.5 py-2 border-b ${borderCol} ${surfaceBg} flex items-center justify-between gap-2 shrink-0 overflow-x-auto hide-scrollbar`}>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleAddChildBranch(selectedNodeId || 'root')}
            className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="하위 가지 추가 (Tab)"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>하위 가지</span>
          </button>

          <button
            type="button"
            onClick={() => handleAddSiblingBranch(selectedNodeId || 'root')}
            className={`px-2 py-1.5 rounded-lg border ${borderCol} ${subBg} ${textMain} text-[11.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap`}
            title="형제 가지 추가 (Enter)"
          >
            <Sparkles className="w-3 h-3 text-[#2563EB]" />
            <span className="hidden md:inline">형제</span>
          </button>

          <div className={`flex items-center p-0.5 rounded-lg border ${borderCol} ${subBg}`}>
            {[
              { id: 'balanced', label: '밸런스', icon: Network },
              { id: 'logic', label: '트리', icon: GitBranch },
              { id: 'org', label: '조직도', icon: LayoutGrid },
              { id: 'radial', label: '방사형', icon: Compass }
            ].map((lt) => {
              const IconC = lt.icon;
              return (
                <button
                  key={lt.id}
                  type="button"
                  onClick={() => handleApplyLayout(lt.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    layoutMode === lt.id ? `${surfaceBg} text-[#2563EB] shadow-2xs` : textSub
                  }`}
                >
                  <IconC className="w-3 h-3" />
                  <span className="hidden sm:inline">{lt.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !showInterlinearDrawer;
              setShowInterlinearDrawer(next);
              if (next && interlinearWords.length === 0) {
                fetchInterlinearWords(interlinearQuery || safeDay.sermonReference || '창세기 1:1');
              }
            }}
            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              showInterlinearDrawer ? 'bg-[#0D9488] text-white' : `border ${borderCol} ${subBg} ${textMain}`
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>원어 매핑</span>
          </button>

          {activeYoutubeId && (
            <button
              type="button"
              onClick={() => setShowPipVideo((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                showPipVideo ? 'bg-[#E11D48] text-white' : `border ${borderCol} ${subBg} ${textMain}`
              }`}
            >
              {showPipVideo ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">영상</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onInsertMindMapToNote && (
            <button
              type="button"
              onClick={handleInsertToNote}
              className="px-2 py-1.5 rounded-lg bg-[#0D9488] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="마인드맵 이미지를 설교 노트에 바로 삽입"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">노트삽입</span>
            </button>
          )}
          {onShareToGtcGram && (
            <button
              type="button"
              onClick={handleShareGram}
              className="px-2 py-1.5 rounded-lg bg-[#E11D48] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="GTC GRAM에 마인드맵 바로 공유"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">GRAM공유</span>
            </button>
          )}

          <div className={`hidden xl:flex items-center p-0.5 rounded-lg border ${borderCol} ${subBg}`}>
            {CANVAS_BG_STYLES.map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => setCanvasBgStyle(bg.id)}
                className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${
                  canvasBgStyle === bg.id ? `${surfaceBg} text-[#2563EB] shadow-2xs` : textSub
                }`}
              >
                {bg.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowSearchBar((v) => !v)}
            className={`p-1.5 rounded-lg border cursor-pointer ${showSearchBar ? 'bg-[#2563EB] border-[#2563EB] text-white' : `${borderCol} ${subBg}`}`}
            title="노드 검색 (Ctrl+F)"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={handleUndo} disabled={undoStack.length === 0} className={`p-1.5 rounded-lg border ${borderCol} ${subBg} disabled:opacity-35 cursor-pointer`} title="실행 취소 (Ctrl+Z)">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={handleRedo} disabled={redoStack.length === 0} className={`p-1.5 rounded-lg border ${borderCol} ${subBg} disabled:opacity-35 cursor-pointer`} title="다시 실행 (Ctrl+Y)">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={handleCopyMarkdownOutline} className={`p-1.5 rounded-lg border ${borderCol} ${subBg} cursor-pointer`} title="마크다운 복사">
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={handleExportPng} className={`p-1.5 rounded-lg border ${borderCol} ${subBg} cursor-pointer`} title="고해상도 PNG 저장">
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowMinimap((v) => !v)}
            className={`hidden sm:flex p-1.5 rounded-lg border cursor-pointer ${showMinimap ? 'border-[#2563EB] text-[#2563EB]' : `${borderCol} ${subBg}`}`}
            title="미니맵 켜기/끄기"
          >
            <MapIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="px-2.5 py-1.5 rounded-lg bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] text-[11.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? '축소' : '전체화면'}</span>
          </button>
        </div>
      </div>

      {/* 2. 선택 노드/연결선 속성 편집 바 */}
      {(selectedNode || selectedEdge) && (
        <div className={`px-2.5 py-1.5 border-b ${borderCol} ${subBg} flex items-center justify-between gap-2 overflow-x-auto hide-scrollbar shrink-0`}>
          <div className="flex items-center gap-1.5 shrink-0">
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
                  className={`w-4 h-4 rounded-full cursor-pointer border-2 transition-transform ${
                    activeHex === c.hex ? 'border-white scale-120 ring-2 ring-slate-400' : 'border-transparent opacity-85'
                  }`}
                />
              );
            })}
          </div>

          {selectedEdge ? (
            <div className="flex items-center gap-1 shrink-0">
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
                    className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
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
              >
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  commitGraph((prev) => ({
                    ...prev,
                    edges: prev.edges.map((ed) => (ed.id === selectedEdge.id ? { ...ed, cxOffset: 0, cyOffset: 0 } : ed))
                  }))
                }
                className={`p-1 rounded ${surfaceBg} ${textSub} cursor-pointer`}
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
                className="p-1 rounded bg-rose-500/15 text-rose-500 cursor-pointer"
                title="연결선 삭제"
              >
                <Unlink className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 shrink-0">
              {[
                { id: 'card', label: '카드' },
                { id: 'solid', label: '채움' },
                { id: 'pill', label: '알약' }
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
                  setEditDraft({
                    badge: selectedNode.badge,
                    text: selectedNode.text,
                    scriptureQuery: '',
                    image: selectedNode.image || ''
                  });
                }}
                className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer ${surfaceBg} ${textMain} border ${borderCol}`}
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
                  className="p-1 rounded bg-rose-500/15 text-rose-500 cursor-pointer"
                  title="노드 삭제 (Del)"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. 무한 캔버스 + 원어성경 드로어 + 예배 영상 PiP + 미니맵 */}
      <div className={`relative flex-1 flex overflow-hidden ${isFullscreen ? 'min-h-0' : 'h-[480px] sm:h-[540px]'}`}>
        {showSearchBar && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute top-3 left-3 z-40 w-[260px] sm:w-[300px] p-2 rounded-xl border ${borderCol} ${surfaceBg} shadow-xl space-y-1.5`}
          >
            <div className="flex items-center gap-1.5">
              <Search className={`w-3.5 h-3.5 ${textSub} shrink-0`} />
              <input
                type="text"
                autoFocus
                value={nodeSearchQuery}
                onChange={(e) => setNodeSearchQuery(e.target.value)}
                placeholder="노드·말씀·원어 검색..."
                className={`flex-1 min-w-0 bg-transparent text-[12px] font-bold outline-none ${textMain} select-text`}
              />
              {nodeSearchQuery && (
                <span className="text-[10.5px] font-mono text-[#2563EB] font-bold shrink-0">{matchedSearchNodes.length}건</span>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowSearchBar(false);
                  setNodeSearchQuery('');
                }}
                className={`p-0.5 rounded ${subBg} cursor-pointer`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {matchedSearchNodes.length > 0 && (
              <div className="max-h-36 overflow-y-auto space-y-1 hide-scrollbar pt-1 border-t border-inherit">
                {matchedSearchNodes.map((mn) => (
                  <button
                    key={mn.id}
                    type="button"
                    onClick={() => focusNodeInView(mn.id)}
                    className={`w-full px-2 py-1 rounded-lg ${subBg} hover:bg-[#2563EB]/15 text-left text-[11px] font-bold truncate cursor-pointer flex items-center gap-1.5`}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: mn.color }} />
                    <span className="truncate">[{mn.badge}] {mn.text}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div
          ref={viewportElRef}
          onPointerDown={handleViewportPointerDown}
          onPointerMove={handleViewportPointerMove}
          onPointerUp={handleViewportPointerUp}
          onPointerCancel={handleViewportPointerUp}
          style={canvasBgInline}
          className={`flex-1 relative overflow-hidden touch-none cursor-grab active:cursor-grabbing ${
            isDark ? 'bg-[#0E1117]' : 'bg-[#F8FAFC]'
          }`}
        >
          <div
            style={{
              transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.scale})`,
              transformOrigin: '0 0'
            }}
            className="absolute top-0 left-0 will-change-transform"
          >
            <svg width={2400} height={1600} className="absolute top-0 left-0 overflow-visible pointer-events-none">
              <defs>
                {MINDMAP_PALETTE.map((c) => (
                  <marker
                    key={c.hex}
                    id={`xpro_arrow_${c.hex.replace('#', '')}`}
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

              {visibleEdges.map((ed) => {
                const fromN = graph.nodes.find((n) => n.id === ed.from);
                const toN = graph.nodes.find((n) => n.id === ed.to);
                if (!fromN || !toN) return null;

                const sz1 = nodeSizes[fromN.id] || { w: 215, h: 76 };
                const sz2 = nodeSizes[toN.id] || { w: 215, h: 76 };
                const anc = getSmartBranchAnchors(fromN, toN, sz1, sz2, layoutMode);
                const { sx, sy, tx, ty, nx1, ny1, nx2, ny2 } = anc;

                const midX = (sx + tx) / 2;
                const midY = (sy + ty) / 2;
                const dist = Math.hypot(tx - sx, ty - sy);
                const bend = Math.min(115, Math.max(38, dist * 0.42));

                let pathD = '';
                let handleX = midX + (ed.cxOffset || 0);
                let handleY = midY + (ed.cyOffset || 0);

                if (ed.style === 'straight') {
                  pathD = `M ${sx} ${sy} L ${tx} ${ty}`;
                } else if (ed.style === 'elbow') {
                  const elbowX = midX + (ed.cxOffset || 0);
                  pathD = `M ${sx} ${sy} L ${elbowX} ${sy} L ${elbowX} ${ty} L ${tx} ${ty}`;
                  handleX = elbowX;
                  handleY = midY;
                } else {
                  const cp1x = sx + nx1 * bend + (ed.cxOffset || 0);
                  const cp1y = sy + ny1 * bend + (ed.cyOffset || 0);
                  const cp2x = tx + nx2 * bend + (ed.cxOffset || 0);
                  const cp2y = ty + ny2 * bend + (ed.cyOffset || 0);
                  pathD = `M ${sx} ${sy} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${tx} ${ty}`;
                  handleX = 0.125 * sx + 0.375 * cp1x + 0.375 * cp2x + 0.125 * tx;
                  handleY = 0.125 * sy + 0.375 * cp1y + 0.375 * cp2y + 0.125 * ty;
                }

                const isEdgeSel = selectedEdgeId === ed.id;
                const edgeColor = ed.color || '#2563EB';

                return (
                  <g key={ed.id} className="pointer-events-auto">
                    <path
                      d={pathD}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={18}
                      className="cursor-pointer"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedEdgeId(ed.id);
                        setSelectedNodeId(null);
                      }}
                    />
                    <path
                      d={pathD}
                      fill="none"
                      stroke={edgeColor}
                      strokeWidth={isEdgeSel ? (ed.width || 2.6) + 1.6 : ed.width || 2.6}
                      strokeDasharray={ed.style === 'dashed' ? '7 5' : undefined}
                      strokeLinecap="round"
                      markerEnd={ed.arrow ? `url(#xpro_arrow_${edgeColor.replace('#', '')})` : undefined}
                      className="pointer-events-none"
                    />
                    <circle cx={sx} cy={sy} r={3.2} fill={edgeColor} className="pointer-events-none" />
                    <circle cx={tx} cy={ty} r={3.2} fill={edgeColor} className="pointer-events-none" />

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

            {visibleNodes.map((node) => {
              const isSel = selectedNodeId === node.id;
              const isEditing = editingNodeId === node.id;
              const isSearchHit = matchedSearchIdSet.has(node.id);
              const shape = node.shape || (node.id === 'root' ? 'solid' : 'card');
              const isSolid = shape === 'solid';
              const isPill = shape === 'pill';
              const childCount = (childrenMap[node.id] || []).length;

              return (
                <div
                  key={node.id}
                  ref={(el) => { nodeDomRefs.current[node.id] = el; }}
                  style={{
                    left: node.x,
                    top: node.y,
                    borderColor: isSearchHit ? '#F59E0B' : isSel ? node.color : isSolid ? node.color : undefined,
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
                      if (wouldCreateCycle(graph.edges, linkingFrom.nodeId, node.id)) {
                        showToast('순환 연결(자기 자신으로 되돌아오는 구조)은 생성할 수 없습니다.');
                      } else if (!exists) {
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
                    setEditDraft({
                      badge: node.badge,
                      text: node.text,
                      scriptureQuery: '',
                      image: node.image || ''
                    });
                  }}
                  className={`group absolute w-[212px] p-2.5 border-2 transition-shadow touch-none ${
                    isPill ? 'rounded-full px-4' : 'rounded-2xl'
                  } ${
                    isSolid
                      ? 'text-white shadow-lg'
                      : `${surfaceBg} ${textMain} shadow-sm ${isSel ? 'ring-2 ring-offset-1 ring-blue-400/50' : borderCol}`
                  } ${isSearchHit ? 'ring-4 ring-amber-400/60' : ''} ${
                    isEditing ? 'z-40 cursor-default w-[270px] rounded-2xl' : 'z-10 cursor-grab active:cursor-grabbing'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-1.5" onPointerDown={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editDraft.badge}
                        onChange={(e) => setEditDraft((p) => ({ ...p, badge: e.target.value }))}
                        className="w-full px-2 py-1 rounded text-[11px] font-bold bg-white text-slate-900 border border-slate-300 outline-none select-text"
                        placeholder="분류 라벨"
                      />
                      <textarea
                        rows={3}
                        autoFocus
                        value={editDraft.text}
                        onChange={(e) => setEditDraft((p) => ({ ...p, text: e.target.value }))}
                        onKeyDown={handleEditTextareaKeyDown}
                        placeholder="내용 입력 ('요3:16' + 스페이스바 자동 호출)"
                        className="w-full p-2 rounded text-[12px] font-bold bg-white text-slate-900 border border-slate-300 outline-none resize-none select-text"
                      />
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
                          className="flex-1 min-w-0 px-2 py-1 rounded text-[11px] bg-amber-50 text-slate-900 border border-amber-300 outline-none select-text"
                        />
                        <button type="button" onClick={handleInsertScriptureIntoDraft} className="px-2 py-1 rounded bg-[#D97706] text-white text-[10.5px] font-bold shrink-0 cursor-pointer">
                          호출
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <input ref={nodeImgInputRef} type="file" accept="image/*" onChange={handleNodeImageSelect} className="hidden" />
                        <button
                          type="button"
                          onClick={() => nodeImgInputRef.current?.click()}
                          className="px-2 py-1 rounded bg-slate-100 text-slate-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <ImageIcon className="w-3 h-3" /> {editDraft.image ? '사진 변경' : '사진 첨부'}
                        </button>
                        {editDraft.image && (
                          <button type="button" onClick={() => setEditDraft((p) => ({ ...p, image: '' }))} className="text-[10.5px] font-bold text-rose-500 cursor-pointer">
                            사진 제거
                          </button>
                        )}
                      </div>
                      <button type="button" onClick={commitNodeEdit} className="w-full py-1.5 rounded bg-[#0D9488] text-white text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer">
                        <Check className="w-3.5 h-3.5" /> 완료
                      </button>
                    </div>
                  ) : (
                    <>
                      {node.image && (
                        <img src={node.image} alt="" className="w-full max-h-24 object-cover rounded-lg mb-1.5 border border-black/10" />
                      )}
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span
                          style={
                            isSolid
                              ? { backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }
                              : { backgroundColor: `${node.color}18`, color: node.color }
                          }
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold truncate"
                        >
                          {node.badge}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {childCount > 0 && (
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleCollapse(node.id);
                              }}
                              className={`px-1 py-0.5 rounded text-[9.5px] font-bold flex items-center cursor-pointer ${
                                isSolid ? 'bg-white/20 text-white' : `${subBg} ${textSub}`
                              }`}
                              title={node.collapsed ? '하위 가지 펼치기' : '하위 가지 접기'}
                            >
                              {node.collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              <span>{childCount}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddChildBranch(node.id);
                            }}
                            className={`p-0.5 rounded cursor-pointer ${
                              isSolid ? 'bg-white/15 text-white' : `${subBg} ${textSub} hover:text-[#2563EB]`
                            }`}
                            title="하위 가지 추가 (Tab)"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {node.interlinear && (
                        <div
                          className={`my-1 px-2 py-1 rounded-lg text-[11px] flex items-center justify-between gap-1.5 ${
                            isSolid ? 'bg-black/25 text-amber-200' : 'bg-[#0D9488]/10 text-[#0D9488]'
                          }`}
                        >
                          <span className="font-bold text-[14px]" dir={node.interlinear.isOT ? 'rtl' : 'ltr'}>
                            {node.interlinear.original}
                          </span>
                          <span className="text-[10px] font-mono opacity-85">{node.interlinear.strongs}</span>
                        </div>
                      )}

                      <p className="text-[12.5px] font-bold leading-snug break-keep whitespace-pre-wrap">{node.text || '내용 입력'}</p>
                    </>
                  )}

                  {!isEditing && (
                    <>
                      {['top', 'bottom', 'left', 'right'].map((dir) => (
                        <div
                          key={dir}
                          onPointerDown={(e) => startPortLinking(e, node, dir)}
                          style={{ borderColor: node.color }}
                          className={`absolute w-3 h-3 rounded-full bg-white border-2 cursor-crosshair transition-opacity ${
                            dir === 'top'
                              ? '-top-1.5 left-1/2 -translate-x-1/2'
                              : dir === 'bottom'
                              ? '-bottom-1.5 left-1/2 -translate-x-1/2'
                              : dir === 'left'
                              ? '-left-1.5 top-1/2 -translate-y-1/2'
                              : '-right-1.5 top-1/2 -translate-y-1/2'
                          } ${isSel ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                        />
                      ))}
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {showMinimap && minimapData && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className={`hidden sm:block absolute bottom-14 right-3 z-30 w-[164px] h-[106px] rounded-xl border ${borderCol} ${surfaceBg}/95 backdrop-blur-md shadow-lg p-1.5 overflow-hidden`}
            >
              <svg viewBox={`0 0 ${minimapData.spanW} ${minimapData.spanH}`} className="w-full h-full">
                {visibleEdges.map((ed) => {
                  const f = visibleNodes.find((n) => n.id === ed.from);
                  const t = visibleNodes.find((n) => n.id === ed.to);
                  if (!f || !t) return null;
                  return (
                    <line
                      key={ed.id}
                      x1={f.x - minimapData.minX + 100}
                      y1={f.y - minimapData.minY + 36}
                      x2={t.x - minimapData.minX + 100}
                      y2={t.y - minimapData.minY + 36}
                      stroke={ed.color || '#94A3B8'}
                      strokeWidth={14}
                      opacity={0.7}
                    />
                  );
                })}
                {visibleNodes.map((n) => (
                  <rect
                    key={n.id}
                    x={n.x - minimapData.minX}
                    y={n.y - minimapData.minY}
                    width={210}
                    height={72}
                    rx={18}
                    fill={n.id === selectedNodeId ? '#2563EB' : n.color}
                    opacity={n.id === selectedNodeId ? 1 : 0.85}
                    className="cursor-pointer"
                    onClick={() => focusNodeInView(n.id)}
                  />
                ))}
              </svg>
            </div>
          )}

          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute bottom-3 right-3 z-30 flex items-center gap-1 px-2 py-1 rounded-full border ${borderCol} ${surfaceBg} shadow-md`}
          >
            <button type="button" onClick={() => adjustZoom(-0.15)} className={`p-1 rounded-full ${textMain} cursor-pointer`} title="축소">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className={`text-[11px] font-mono font-bold px-1 ${textSub}`}>{Math.round(viewport.scale * 100)}%</span>
            <button type="button" onClick={() => adjustZoom(0.15)} className={`p-1 rounded-full ${textMain} cursor-pointer`} title="확대">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fitToScreen()}
              className="ml-0.5 px-2 py-0.5 rounded-full bg-[#2563EB] text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
              title="전체 화면 맞춤"
            >
              <Scan className="w-3 h-3" />
              <span>맞춤</span>
            </button>
          </div>

          <div className={`hidden lg:flex absolute bottom-3 left-3 z-20 items-center gap-2 px-2.5 py-1 rounded-full border ${borderCol} ${surfaceBg}/90 text-[10.5px] ${textSub} pointer-events-none`}>
            <span><b>Tab</b> 하위</span>
            <span>·</span>
            <span><b>Enter</b> 형제</span>
            <span>·</span>
            <span><b>더블클릭</b> 수정</span>
            <span>·</span>
            <span><b>Ctrl+휠</b> 줌</span>
          </div>

          {showPipVideo && activeYoutubeId && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute bottom-12 left-3 z-30 w-[220px] sm:w-[300px] rounded-2xl overflow-hidden bg-black border-2 border-white/20 shadow-2xl"
            >
              <div className="px-2.5 py-1 bg-black/80 text-white flex items-center justify-between text-[11px] font-bold">
                <span className="truncate">예배 영상 동시 시청</span>
                <button type="button" onClick={() => setShowPipVideo(false)} className="p-0.5 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="aspect-video w-full">
                <iframe
                  width="100%"
                  height="100%"
                  src={`https://www.youtube.com/embed/${activeYoutubeId}?rel=0&playsinline=1`}
                  title="MindMap PiP Video"
                  frameBorder="0"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}
        </div>

        {showInterlinearDrawer && (
          <aside
            onPointerDown={(e) => e.stopPropagation()}
            className={`w-[260px] sm:w-[290px] border-l ${borderCol} ${surfaceBg} flex flex-col shrink-0 z-30`}
          >
            <div className={`px-3 py-2.5 border-b ${borderCol} flex items-center justify-between`}>
              <span className="text-[12.5px] font-bold text-[#0D9488] flex items-center gap-1.5">
                <Languages className="w-4 h-4" />
                <span>원어성경 마인드맵 매핑</span>
              </span>
              <button type="button" onClick={() => setShowInterlinearDrawer(false)} className={`p-1 rounded ${subBg} cursor-pointer`}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-2.5 space-y-2 border-b border-inherit">
              <div className="flex gap-1">
                <input
                  type="text"
                  value={interlinearQuery}
                  onChange={(e) => setInterlinearQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchInterlinearWords(interlinearQuery)}
                  placeholder="예: 요 3:16, 창 1:1"
                  className={`flex-1 min-w-0 h-8 px-2.5 rounded-lg text-[12px] font-bold outline-none border ${borderCol} ${subBg} ${textMain} select-text`}
                />
                <button
                  type="button"
                  onClick={() => fetchInterlinearWords(interlinearQuery)}
                  className="px-2.5 h-8 rounded-lg bg-[#0D9488] text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Search className="w-3 h-3" /> 조회
                </button>
              </div>
              <p className={`text-[10.5px] ${textSub}`}>
                선택된 노드(<b>{selectedNode?.badge || '루트'}</b>)에 원어 가지를 추가하거나 부착합니다.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-2 hide-scrollbar">
              {isLoadingInterlinear ? (
                <div className={`py-8 text-center text-[12px] ${textSub}`}>원어 형태소 불러오는 중...</div>
              ) : interlinearWords.length === 0 ? (
                <div className={`py-8 text-center text-[12px] ${textSub}`}>구절을 입력하고 조회를 눌러주세요.</div>
              ) : (
                interlinearWords.map((w) => (
                  <div key={w.id} className={`p-2.5 rounded-xl border ${borderCol} ${subBg} space-y-1.5`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[17px] font-bold text-[#D97706]" dir={w.isOT ? 'rtl' : 'ltr'}>
                        {w.original}
                      </span>
                      <span className={`text-[10.5px] font-mono ${textSub}`}>{w.strongs}</span>
                    </div>
                    <div className="text-[12px] font-bold">
                      {w.korean} <span className={`font-normal ${textSub}`}>{w.pron}</span>
                    </div>
                    <div className="flex gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleAttachInterlinearWord(w, 'child')}
                        className="flex-1 py-1 rounded-lg bg-[#0D9488] text-white text-[11px] font-bold cursor-pointer"
                      >
                        + 원어 가지 추가
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAttachInterlinearWord(w, 'attach')}
                        className={`px-2 py-1 rounded-lg border ${borderCol} ${surfaceBg} ${textMain} text-[11px] font-bold cursor-pointer`}
                      >
                        노드 부착
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

export default function SermonMindMapPro(props) {
  return (
    <MindMapErrorBoundary>
      <SermonMindMapProInner {...props} />
    </MindMapErrorBoundary>
  );
}