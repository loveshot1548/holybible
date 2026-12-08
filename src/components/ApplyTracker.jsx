// src/components/ApplyTracker.jsx
// 삶의 적용과 성화 트래커 — 리빙 보태니컬 영적나무(Canvas 60fps 바람/잎 애니메이션) · 설교 적용질문 & 포스터 연동 · AES-256 · 영적 5종세트 동기화
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ChevronLeft,
  Check,
  X,
  Edit3,
  Compass,
  Clock,
  Target,
  Send,
  BookOpen,
  Share2,
  Flame,
  Plus,
  Trash2,
  Search,
  Sparkles,
  Layers,
  Calendar,
  Heart,
  Users,
  Wind,
  SlidersHorizontal,
  CheckCircle2,
  ChevronRight,
  Menu,
  FileText
} from 'lucide-react';
import CryptoJS from 'crypto-js';

// =====================================================================
// 1. 보안 표준화: AES-256 종단간 암호화 (Cell / PrayerBox / Sermon 통일 + v1 호환)
// =====================================================================
const CHAT_SECRET_KEY = process.env.REACT_APP_CHAT_SECRET || 'tree-secret-key-2026';
const ENC_PREFIX_V2 = 'ENC_GTC_v2::';
const ENC_PREFIX_V1 = 'ENC_GTC_v1::';

const encryptField = (plainText) => {
  if (!plainText || typeof plainText !== 'string') return plainText;
  if (plainText.startsWith(ENC_PREFIX_V2) || plainText.startsWith(ENC_PREFIX_V1)) return plainText;
  try {
    const cipher = CryptoJS.AES.encrypt(plainText, CHAT_SECRET_KEY).toString();
    return `${ENC_PREFIX_V2}${cipher}`;
  } catch (_) {
    return plainText;
  }
};

const decryptField = (cipherText) => {
  if (!cipherText || typeof cipherText !== 'string') return cipherText || '';
  if (cipherText.startsWith(ENC_PREFIX_V2)) {
    try {
      const bytes = CryptoJS.AES.decrypt(cipherText.replace(ENC_PREFIX_V2, ''), CHAT_SECRET_KEY);
      return bytes.toString(CryptoJS.enc.Utf8) || cipherText;
    } catch (_) {
      return cipherText;
    }
  }
  if (cipherText.startsWith(ENC_PREFIX_V1)) {
    try {
      return decodeURIComponent(atob(cipherText.replace(ENC_PREFIX_V1, '')));
    } catch (_) {
      return cipherText;
    }
  }
  return cipherText;
};

// 한국 로컬 날짜(YYYY-MM-DD) — UTC 새벽 밀림 방지
const getLocalYmd = (offsetDays = 0) => {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getLocalJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw || raw === 'null' || raw === 'undefined') return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const setLocalJson = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {}
};

// =====================================================================
// 2. 신학적 테마 분석기 & 기본 삶의 영역
// =====================================================================
const THEOLOGICAL_THEMES = [
  { id: '고난론', keywords: ['고난', '아픔', '상처', '왜', '눈물', '억울', '인내', '답답', '광야'], title: '고난의 신비와 연단', desc: '십자가의 자리에서 하나님의 선하신 섭리를 배우는 시기입니다.' },
  { id: '인간론', keywords: ['죄', '회개', '욕심', '교만', '반복', '탐심', '자아', '혈기', '연약'], title: '정직한 직면과 참된 회개', desc: '자아의 한계를 인정하고 은혜 앞으로 나아가는 정화의 시기입니다.' },
  { id: '구원론', keywords: ['구원', '십자가', '은혜', '보혈', '믿음', '감사', '용서', '복음'], title: '은혜와 감사의 회복', desc: '값없이 주신 구원의 감격이 일상의 감사로 흘러가는 시기입니다.' },
  { id: '제자도', keywords: ['순종', '결단', '포기', '내려놓음', '희생', '실천', '섬김', '사랑'], title: '제자도와 삶의 순종', desc: '들은 말씀을 구체적인 순종과 섬김으로 살아내는 시기입니다.' },
  { id: '신론', keywords: ['응답', '기도', '침묵', '기다림', '주권', '섭리', '뜻', '인도'], title: '하나님의 주권과 기다림', desc: '내 계획을 내려놓고 하나님의 때를 신뢰하며 기다리는 시기입니다.' },
  { id: '청지기론', keywords: ['직장', '일터', '재정', '시간', '소명', '사역', '일', '책임'], title: '일터 신학과 청지기 사명', desc: '맡겨진 일터와 일상을 예배의 자리로 세워가는 시기입니다.' },
  { id: '언약가정', keywords: ['가정', '부부', '자녀', '부모', '배우자', '가족', '관계'], title: '언약 가정과 관계 회복', desc: '가장 가까운 가족과 공동체 안에서 그리스도의 사랑을 실천하는 시기입니다.' }
];

function analyzeSpiritualSeason(struggles, practices) {
  const allText = [
    ...struggles.map((s) => `${s.question || ''} ${s.answer || ''}`),
    ...practices.map((p) => p.text || '')
  ].join(' ');

  let best = {
    title: '말씀의 조명을 기다리는 고요한 묵상의 계절',
    desc: '오늘의 질문과 작은 순종을 차곡차곡 기록하면 신앙의 흐름이 선명해집니다.'
  };
  let maxMatch = 0;

  THEOLOGICAL_THEMES.forEach((theme) => {
    let count = 0;
    theme.keywords.forEach((kw) => {
      const matches = allText.match(new RegExp(kw, 'gi'));
      if (matches) count += matches.length;
    });
    if (count > maxMatch) {
      maxMatch = count;
      best = { title: theme.title, desc: theme.desc };
    }
  });
  return best;
}

const DEFAULT_CATEGORIES = [
  '개인 영성',
  '가정과 관계',
  '일터와 소명',
  '교회와 목장',
  '재정과 일상'
];

const TREE_STAGES = {
  1: {
    stage: 1,
    name: '말씀의 씨앗',
    range: '0~4회 실천',
    desc: '마음 밭에 작은 순종의 씨앗이 심겨져 첫 뿌리를 내리는 단계입니다.'
  },
  2: {
    stage: 2,
    name: '은혜의 어린 묘목',
    range: '5~9회 실천',
    desc: '굳은 땅을 뚫고 올라온 새순이 아침 햇살을 받아 줄기를 세우는 단계입니다.'
  },
  3: {
    stage: 3,
    name: '단단한 순종의 나무',
    range: '10~14회 실천',
    desc: '바람을 견디며 잔가지가 뻗어 나가고 푸른 잎이 풍성해지는 단계입니다.'
  },
  4: {
    stage: 4,
    name: '그늘을 내어주는 숲나무',
    range: '15~19회 실천',
    desc: '깊은 뿌리와 넓은 수관으로 가정과 목장에 쉼을 전하는 단계입니다.'
  },
  5: {
    stage: 5,
    name: '열매 맺는 생명나무',
    range: '20회 이상 실천',
    desc: '시냇가에 심긴 나무처럼 시절을 따라 성령의 열매를 풍성히 맺는 단계입니다.'
  }
};

// =====================================================================
// 3. 실사 감성 리빙 보태니컬 영적나무 (Canvas 2D 60fps 바람·가지 흔들림·잎 살랑임·햇살)
// =====================================================================
function createSeededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function LivingBotanicalTreeCanvas({ stage = 1, isDark = false, completedCount = 0 }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const gustRef = useRef(0);

  // 단계별 고정된 자연 나무 골격 및 잎 군집 생성 (매 프레임 재계산 없이 부드럽게 흔들림)
  const treeModel = useMemo(() => {
    const rand = createSeededRandom(stage * 7919 + 42);
    const branches = [];
    const leafClusters = [];
    const blossoms = [];
    const floatingLeaves = [];

    const maxDepth = stage === 1 ? 2 : stage === 2 ? 4 : stage === 3 ? 6 : stage === 4 ? 7 : 8;
    const baseLen = stage === 1 ? 26 : stage === 2 ? 52 : stage === 3 ? 74 : stage === 4 ? 88 : 96;
    const baseWidth = stage === 1 ? 5 : stage === 2 ? 10 : stage === 3 ? 16 : stage === 4 ? 21 : 25;

    // 재귀 가지 생성 (부모-자식 인덱스 연결로 계층적 바람 흔들림 구현)
    const grow = (parentIdx, relAngle, length, width, depth, phaseOffset) => {
      const idx = branches.length;
      branches.push({
        parentIdx,
        relAngle,
        length,
        width,
        depth,
        phaseOffset,
        swayWeight: Math.pow((maxDepth - depth + 1) / maxDepth, 1.35) * 0.045,
        curve: (rand() - 0.5) * 0.24
      });

      // 잎 군집 배치 (끝가지와 중간 가지)
      const isLeafZone = stage === 1 ? depth <= 1 : depth <= Math.min(4, maxDepth - 1);
      if (isLeafZone) {
        const clusterCount = stage === 1 ? 2 : stage === 2 ? 3 : stage === 3 ? 5 : stage === 4 ? 7 : 9;
        for (let c = 0; c < clusterCount; c++) {
          const rDist = (rand() * 0.7 + 0.3) * (stage >= 4 ? 34 : 22);
          const rAng = rand() * Math.PI * 2;
          const leafSize = (stage === 1 ? 6 : stage >= 4 ? 11 : 9) + rand() * 7;
          const hueShift = rand();
          leafClusters.push({
            branchIdx: idx,
            ox: Math.cos(rAng) * rDist,
            oy: Math.sin(rAng) * rDist * 0.72,
            rx: leafSize * (0.9 + rand() * 0.45),
            ry: leafSize * (0.55 + rand() * 0.35),
            rot: rand() * Math.PI,
            shade: hueShift, // 0=deep shadow, 1=sunlit highlight
            flutterPhase: rand() * Math.PI * 2,
            flutterSpeed: 1.4 + rand() * 1.4
          });
        }

        // 4~5단계: 따뜻한 햇살 꽃잎 및 황금 열매
        if (stage >= 4 && depth <= 2 && rand() > (stage === 5 ? 0.35 : 0.72)) {
          blossoms.push({
            branchIdx: idx,
            ox: (rand() - 0.5) * 30,
            oy: (rand() - 0.5) * 20,
            r: stage === 5 ? 3.4 + rand() * 2.4 : 2.6 + rand() * 1.6,
            isFruit: stage === 5 && rand() > 0.45,
            phase: rand() * Math.PI * 2
          });
        }
      }

      if (depth <= 1) return;

      const spread = stage <= 2 ? 0.48 : 0.56;
      const numChildren = depth === maxDepth ? 2 : rand() > 0.72 && stage >= 3 ? 3 : 2;

      for (let i = 0; i < numChildren; i++) {
        const t = numChildren === 1 ? 0 : i / (numChildren - 1) - 0.5;
        const nextAngle = t * spread * 1.65 + (rand() - 0.5) * 0.24;
        const nextLen = length * (0.69 + rand() * 0.13);
        const nextWidth = Math.max(1.2, width * (0.66 + rand() * 0.08));
        grow(idx, nextAngle, nextLen, nextWidth, depth - 1, phaseOffset + rand() * 0.8);
      }
    };

    grow(-1, -Math.PI / 2, baseLen, baseWidth, maxDepth, 0);

    // 공기 중 떠다니는 잎사귀 & 빛 입자
    const moteCount = stage >= 4 ? 18 : 10;
    for (let i = 0; i < moteCount; i++) {
      floatingLeaves.push({
        x: rand(),
        y: rand() * 0.85,
        speedX: 0.00025 + rand() * 0.00045,
        speedY: 0.00018 + rand() * 0.00032,
        size: 2.2 + rand() * 3.8,
        phase: rand() * Math.PI * 2,
        isLeaf: i % 2 === 0 && stage >= 3
      });
    }

    return { branches, leafClusters, blossoms, floatingLeaves };
  }, [stage]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let rafId = 0;
    let width = 600;
    let height = 280;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(280, rect.width);
      height = Math.max(220, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(container);
    window.addEventListener('resize', resize);

    const ctx = canvas.getContext('2d');
    const startTime = performance.now();

    const drawFrame = (now) => {
      const t = (now - startTime) * 0.001;
      gustRef.current *= 0.965;
      const windBase = Math.sin(t * 0.9) * 0.65 + Math.sin(t * 2.1) * 0.25 + gustRef.current;

      // 1) 하늘 & 자연광 대기 배경
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (isDark) {
        skyGrad.addColorStop(0, '#0E1726');
        skyGrad.addColorStop(0.58, '#132234');
        skyGrad.addColorStop(1, '#152320');
      } else {
        skyGrad.addColorStop(0, '#DCEEF8');
        skyGrad.addColorStop(0.55, '#F3F7F1');
        skyGrad.addColorStop(1, '#E5EFE1');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2) 우측 상단 따뜻한 햇살 / 달빛 글로우 & 부드러운 빛줄기
      const sunX = width * 0.82;
      const sunY = height * 0.18;
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, width * 0.52);
      if (isDark) {
        sunGrad.addColorStop(0, 'rgba(253, 230, 138, 0.24)');
        sunGrad.addColorStop(0.4, 'rgba(56, 189, 248, 0.08)');
        sunGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      } else {
        sunGrad.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
        sunGrad.addColorStop(0.35, 'rgba(254, 243, 199, 0.42)');
        sunGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, width, height);

      // 사선 햇살(Crepuscular Rays)
      ctx.save();
      ctx.globalCompositeOperation = isDark ? 'screen' : 'soft-light';
      for (let r = 0; r < 3; r++) {
        const rayShift = Math.sin(t * 0.35 + r * 1.4) * 18;
        const rayGrad = ctx.createLinearGradient(sunX, sunY, width * (0.25 + r * 0.2), height);
        rayGrad.addColorStop(0, isDark ? 'rgba(253, 230, 138, 0.09)' : 'rgba(255, 251, 235, 0.55)');
        rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(sunX - 15 + rayShift, 0);
        ctx.lineTo(sunX + 45 + rayShift, 0);
        ctx.lineTo(width * (0.15 + r * 0.24) + rayShift, height);
        ctx.lineTo(width * (0.02 + r * 0.22) + rayShift, height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3) 원경 언덕 & 초원 지면
      const groundY = height * 0.84;
      const hillGrad = ctx.createLinearGradient(0, groundY - 26, 0, height);
      if (isDark) {
        hillGrad.addColorStop(0, '#1B3429');
        hillGrad.addColorStop(1, '#102019');
      } else {
        hillGrad.addColorStop(0, '#9EC593');
        hillGrad.addColorStop(0.5, '#78A672');
        hillGrad.addColorStop(1, '#588656');
      }
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 6);
      ctx.quadraticCurveTo(width * 0.28, groundY - 24, width * 0.52, groundY - 6);
      ctx.quadraticCurveTo(width * 0.78, groundY + 12, width, groundY - 14);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // 나무 아래 부드러운 지면 그림자
      const rootX = width * 0.5;
      const rootY = groundY + 4;
      const shadowW = stage === 1 ? 36 : stage === 2 ? 68 : stage === 3 ? 110 : stage === 4 ? 145 : 175;
      const shGrad = ctx.createRadialGradient(rootX, rootY + 2, 4, rootX, rootY + 2, shadowW);
      shGrad.addColorStop(0, isDark ? 'rgba(0,0,0,0.48)' : 'rgba(28, 56, 34, 0.34)');
      shGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(rootX, rootY + 2, shadowW, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // 4) 계층적 바람 물리 좌표 계산 (부모 가지가 흔들리면 자식 가지와 잎도 자연스럽게 연동)
      const scaleFactor = Math.min(1.05, Math.min(width / 520, height / 290));
      const coords = new Array(treeModel.branches.length);

      for (let i = 0; i < treeModel.branches.length; i++) {
        const b = treeModel.branches[i];
        const sway = windBase * b.swayWeight * (1 + Math.sin(t * 1.45 + b.phaseOffset) * 0.35);
        let x0, y0, angle;
        if (b.parentIdx === -1) {
          x0 = rootX;
          y0 = rootY;
          angle = b.relAngle + sway * 0.32;
        } else {
          const p = coords[b.parentIdx];
          x0 = p.x1;
          y0 = p.y1;
          angle = p.angle + b.relAngle + sway;
        }
        const len = b.length * scaleFactor;
        const x1 = x0 + Math.cos(angle) * len;
        const y1 = y0 + Math.sin(angle) * len;
        const mx = (x0 + x1) * 0.5 + Math.cos(angle + Math.PI / 2) * len * b.curve;
        const my = (y0 + y1) * 0.5 + Math.sin(angle + Math.PI / 2) * len * b.curve;
        coords[i] = { x0, y0, mx, my, x1, y1, angle, width: b.width * scaleFactor };
      }

      // 5) 뒤쪽 그림자 잎 군집 먼저 렌더링 (입체감 깊이 형성)
      const drawLeafBatch = (isFrontLayer) => {
        for (let i = 0; i < treeModel.leafClusters.length; i++) {
          const lf = treeModel.leafClusters[i];
          if ((isFrontLayer && lf.shade < 0.42) || (!isFrontLayer && lf.shade >= 0.42)) continue;
          const c = coords[lf.branchIdx];
          const flutter = Math.sin(t * lf.flutterSpeed + lf.flutterPhase) * (1.8 + Math.abs(windBase) * 2.4);
          const lx = c.x1 + lf.ox * scaleFactor + flutter;
          const ly = c.y1 + lf.oy * scaleFactor + Math.cos(t * lf.flutterSpeed + lf.flutterPhase) * 1.1;

          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(lf.rot + flutter * 0.04);

          if (isDark) {
            ctx.fillStyle =
              lf.shade > 0.74
                ? 'rgba(110, 200, 145, 0.78)'
                : lf.shade > 0.42
                ? 'rgba(52, 138, 92, 0.82)'
                : 'rgba(24, 78, 54, 0.86)';
          } else {
            ctx.fillStyle =
              lf.shade > 0.76
                ? 'rgba(148, 208, 108, 0.88)'
                : lf.shade > 0.42
                ? 'rgba(76, 152, 82, 0.88)'
                : 'rgba(42, 104, 58, 0.86)';
          }

          ctx.beginPath();
          ctx.ellipse(0, 0, lf.rx * scaleFactor, lf.ry * scaleFactor, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      };

      drawLeafBatch(false);

      // 6) 유기적 나무 줄기 및 가지 렌더링 (햇살 측면 하이라이트 + 어두운 수피 음영)
      for (let i = 0; i < treeModel.branches.length; i++) {
        const c = coords[i];
        ctx.save();
        ctx.lineCap = 'round';

        // 기본 수피
        ctx.strokeStyle = isDark ? '#3F3026' : '#5B4231';
        ctx.lineWidth = Math.max(1.2, c.width);
        ctx.beginPath();
        ctx.moveTo(c.x0, c.y0);
        ctx.quadraticCurveTo(c.mx, c.my, c.x1, c.y1);
        ctx.stroke();

        // 우측 햇살 하이라이트 라인
        if (c.width > 3) {
          ctx.strokeStyle = isDark ? 'rgba(180, 145, 110, 0.25)' : 'rgba(168, 132, 98, 0.42)';
          ctx.lineWidth = Math.max(1, c.width * 0.28);
          ctx.beginPath();
          ctx.moveTo(c.x0 + c.width * 0.22, c.y0);
          ctx.quadraticCurveTo(c.mx + c.width * 0.18, c.my, c.x1 + c.width * 0.12, c.y1);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 7) 앞쪽 햇살 잎 군집 렌더링
      drawLeafBatch(true);

      // 8) 4~5단계 꽃봉오리 & 황금 열매
      if (treeModel.blossoms.length > 0) {
        for (let i = 0; i < treeModel.blossoms.length; i++) {
          const bl = treeModel.blossoms[i];
          const c = coords[bl.branchIdx];
          const pulse = 0.85 + Math.sin(t * 2.2 + bl.phase) * 0.15;
          const bx = c.x1 + bl.ox * scaleFactor;
          const by = c.y1 + bl.oy * scaleFactor;
          ctx.save();
          ctx.fillStyle = bl.isFruit
            ? `rgba(245, 158, 11, ${0.9 * pulse})`
            : `rgba(255, 241, 242, ${0.88 * pulse})`;
          ctx.shadowColor = bl.isFruit ? 'rgba(251, 191, 36, 0.65)' : 'rgba(255, 255, 255, 0.5)';
          ctx.shadowBlur = bl.isFruit ? 8 : 4;
          ctx.beginPath();
          ctx.arc(bx, by, bl.r * scaleFactor, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 9) 바람에 날리는 낙엽 & 햇살 꽃가루 입자
      for (let i = 0; i < treeModel.floatingLeaves.length; i++) {
        const fl = treeModel.floatingLeaves[i];
        fl.x = (fl.x + fl.speedX * (1 + Math.abs(windBase) * 0.8)) % 1.05;
        fl.y = (fl.y + fl.speedY) % 0.9;
        const px = fl.x * width;
        const py = fl.y * height + Math.sin(t * 2 + fl.phase) * 6;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 1.2 + fl.phase);
        if (fl.isLeaf) {
          ctx.fillStyle = isDark ? 'rgba(134, 239, 172, 0.55)' : 'rgba(116, 184, 92, 0.72)';
          ctx.beginPath();
          ctx.ellipse(0, 0, fl.size * 1.15, fl.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = isDark ? 'rgba(253, 224, 71, 0.45)' : 'rgba(255, 250, 210, 0.78)';
          ctx.beginPath();
          ctx.arc(0, 0, fl.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 10) 잔디 앞경 디테일
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(52, 128, 86, 0.5)' : 'rgba(72, 128, 68, 0.55)';
      ctx.lineWidth = 1.4;
      for (let g = 0; g < 18; g++) {
        const gx = rootX - shadowW * 0.85 + (shadowW * 1.7 * g) / 17;
        const gy = rootY + 2 + Math.sin(g * 2.1) * 3;
        const swayG = windBase * 4.5 + Math.sin(t * 2 + g) * 2;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + swayG * 0.5, gy - 7, gx + swayG, gy - 12 - (g % 3) * 3);
        ctx.stroke();
      }
      ctx.restore();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [treeModel, isDark, stage]);

  return (
    <div
      ref={containerRef}
      onClick={() => {
        gustRef.current = (Math.random() > 0.5 ? 1 : -1) * 1.85;
      }}
      className="relative w-full h-[230px] sm:h-[270px] rounded-2xl overflow-hidden cursor-pointer select-none"
      title="나무를 터치하면 산들바람이 불어옵니다"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/35 backdrop-blur-md text-white text-[11px] font-bold">
        <span>Stage {stage} / 5</span>
        <span className="opacity-60">·</span>
        <span>누적 순종 {completedCount}회</span>
      </div>
      <div className="absolute bottom-2.5 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/30 backdrop-blur-md text-white/90 text-[10.5px] font-medium pointer-events-none">
        <Wind className="w-3 h-3" />
        <span>터치하면 바람이 붑니다</span>
      </div>
    </div>
  );
}

// =====================================================================
// 4. 메인 컴포넌트: ApplyTracker
// =====================================================================
export default function ApplyTracker({
  t,
  isDarkMode,
  setActiveScreen,
  isSidebarOpen,
  setIsSidebarOpen,
  dailyData = {},
  updateDay,
  authUser
}) {
  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark = typeof isDarkMode === 'boolean' ? isDarkMode : systemDark;

  // 글로벌 SaaS 3색 조화 토큰 (PrayerBox / Cell / Sermon 통일)
  const pageBg = isDark ? 'bg-[#0F1115]' : 'bg-[#F5F6F8]';
  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F3F6]';
  const borderClass = isDark ? 'border-[#262B36]' : 'border-[#E5E8EC]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#191F28]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';
  const inputClass = isDark
    ? 'bg-[#20242E] border-[#262B36] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#2563EB]'
    : 'bg-[#F8F9FA] border-[#E5E8EC] text-[#191F28] placeholder:text-[#94A3B8] focus:border-[#2563EB]';

  // 메인 탭: 'tracker'(성화 나무 & 실천) | 'sermonQ'(설교 적용질문) | 'journal'(고뇌와 응답) | 'matrix'(누적 분석) | 'pipeline'(보관함 전송)
  const [activeTab, setActiveTab] = useState('tracker');
  const [matrixDimension, setMatrixDimension] = useState('category');
  const [practiceFilter, setPracticeFilter] = useState('all'); // 'all' | 'active' | 'done'
  const [searchQuery, setSearchQuery] = useState('');
  const [previewStage, setPreviewStage] = useState(null);
  const [syncTick, setSyncTick] = useState(0);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2300);
  }, []);

  useEffect(() => {
    const onSync = () => setSyncTick((n) => n + 1);
    window.addEventListener('storage', onSync);
    return () => window.removeEventListener('storage', onSync);
  }, []);

  // 커스텀 삶의 영역 관리
  const [categories, setCategories] = useState(() => {
    const saved = getLocalJson('apply_tracker_categories_v2', null);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_CATEGORIES;
  });
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');

  const persistCategories = (next) => {
    setCategories(next);
    setLocalJson('apply_tracker_categories_v2', next);
  };

  // =====================================================================
  // A. 영적 고뇌와 응답 (Aporia Journaling)
  // =====================================================================
  const [struggles, setStruggles] = useState(() => getLocalJson('goodtree_spiritual_struggles', []));
  const [newQuestion, setNewQuestion] = useState('');
  const [questionCategory, setQuestionCategory] = useState(categories[0] || DEFAULT_CATEGORIES[0]);
  const [answeringId, setAnsweringId] = useState(null);
  const [newAnswer, setNewAnswer] = useState('');

  const saveStruggles = (list) => {
    setStruggles(list);
    setLocalJson('goodtree_spiritual_struggles', list);
  };

  const handleAddQuestion = () => {
    const clean = newQuestion.trim();
    if (!clean) return showToast('질문 내용을 입력해주세요.');
    const next = [
      { id: Date.now(), date: getLocalYmd(), category: questionCategory, question: clean, answer: null, resolvedDate: null },
      ...struggles
    ];
    saveStruggles(next);
    setNewQuestion('');
    showToast('영적 질문이 기록되었습니다.');
  };

  const handleSaveAnswer = (id) => {
    const clean = newAnswer.trim();
    if (!clean) return showToast('응답 내용을 입력해주세요.');
    const next = struggles.map((s) => (s.id === id ? { ...s, answer: clean, resolvedDate: getLocalYmd() } : s));
    saveStruggles(next);
    setAnsweringId(null);
    setNewAnswer('');
    showToast('말씀의 응답이 저장되었습니다.');
  };

  const handleDeleteStruggle = (id) => {
    if (!window.confirm('이 질문 기록을 삭제하시겠습니까?')) return;
    saveStruggles(struggles.filter((s) => s.id !== id));
    showToast('삭제되었습니다.');
  };

  // =====================================================================
  // B. 실천 및 순종 트래커 (직접 결단 + QT/설교/기도함/양육 통합 동기화)
  // =====================================================================
  const [practices, setPractices] = useState(() => getLocalJson('goodtree_spiritual_practices', []));
  const [newPractice, setNewPractice] = useState('');
  const [practiceCategory, setPracticeCategory] = useState(categories[0] || DEFAULT_CATEGORIES[0]);
  const [editingPracticeId, setEditingPracticeId] = useState(null);
  const [editingPracticeText, setEditingPracticeText] = useState('');

  const savePractices = (list) => {
    setPractices(list);
    setLocalJson('goodtree_spiritual_practices', list);
  };

  // 외부 연동 항목 통합 (중복 제거 + 체크 상태 양방향 동기화)
  const externalPractices = useMemo(() => {
    const list = [];
    const seen = new Set();

    const directItems = getLocalJson('apply_tracker_items', []);
    (Array.isArray(directItems) ? directItems : []).forEach((item) => {
      if (!item || !item.text) return;
      const key = `${item.date || ''}_${item.text.trim()}`;
      if (seen.has(key)) return;
      seen.add(key);
      const srcLabel =
        item.source === 'qt'
          ? '매일 QT'
          : item.source === 'prayer'
          ? '기도 보관함'
          : item.source === 'tc'
          ? '양육 과정'
          : item.source === 'sermon'
          ? '예배 노트'
          : '연동 실천';
      list.push({
        id: item.id || `direct_${key}`,
        date: item.date || getLocalYmd(),
        text: item.text.trim(),
        category: item.category || '개인 영성',
        source: srcLabel,
        originType: 'apply_tracker_items',
        done: Boolean(item.completed)
      });
    });

    // qt_daily + dailyData 병합 조회
    const localDaily = getLocalJson('qt_daily', {});
    const mergedDaily = { ...localDaily, ...(dailyData || {}) };
    const localDoneMap = getLocalJson('apply_tracker_ext_done_v2', {});

    Object.entries(mergedDaily).forEach(([dKey, dVal]) => {
      if (!dVal || typeof dVal !== 'object') return;
      if (dVal.qtActionItem && dVal.qtActionItem.trim()) {
        const key = `${dKey}_${dVal.qtActionItem.trim()}`;
        if (!seen.has(key)) {
          seen.add(key);
          const id = `qt_${dKey}`;
          list.push({
            id,
            date: dKey,
            text: dVal.qtActionItem.trim(),
            category: '개인 영성',
            source: '매일 QT',
            originType: 'qtAction',
            done: Boolean(dVal.qtActionCompleted || localDoneMap[id])
          });
        }
      }
      if (dVal.sermonActionItem && dVal.sermonActionItem.trim()) {
        const key = `${dKey}_${dVal.sermonActionItem.trim()}`;
        if (!seen.has(key)) {
          seen.add(key);
          const id = `sermon_${dKey}`;
          list.push({
            id,
            date: dKey,
            text: dVal.sermonActionItem.trim(),
            category: '교회와 목장',
            source: '예배 노트',
            originType: 'sermonAction',
            done: Boolean(dVal.sermonActionCompleted || localDoneMap[id])
          });
        }
      }
    });

    return list.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [dailyData, syncTick]);

  const allPractices = useMemo(() => {
    const direct = (Array.isArray(practices) ? practices : []).map((p) => ({
      ...p,
      originType: 'local'
    }));
    return [...direct, ...externalPractices].sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [practices, externalPractices]);

  const filteredPractices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPractices.filter((p) => {
      const matchFilter =
        practiceFilter === 'all' || (practiceFilter === 'done' ? p.done : !p.done);
      const matchQuery =
        !q ||
        (p.text || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.source || '').toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [allPractices, practiceFilter, searchQuery]);

  const completedPracticesCount = useMemo(() => allPractices.filter((p) => p.done).length, [allPractices]);
  const totalPracticesCount = allPractices.length;
  const completionRate = totalPracticesCount > 0 ? Math.round((completedPracticesCount / totalPracticesCount) * 100) : 0;

  // 실제 성장 단계 (5회마다 1단계 성장, 최대 5단계)
  const actualStage = Math.min(Math.floor(completedPracticesCount / 5) + 1, 5);
  const displayStage = previewStage || actualStage;
  const stageMeta = TREE_STAGES[displayStage];
  const nextStageRemain = actualStage >= 5 ? 0 : 5 - (completedPracticesCount % 5);

  const handleAddPractice = (overrideText = null, overrideCategory = null, overrideSource = '직접 결단') => {
    const clean = (overrideText !== null ? overrideText : newPractice).trim();
    if (!clean) return showToast('실천할 결단 내용을 입력해주세요.');
    const next = [
      {
        id: Date.now(),
        date: getLocalYmd(),
        category: overrideCategory || practiceCategory,
        text: clean,
        source: overrideSource,
        done: false
      },
      ...practices
    ];
    savePractices(next);
    if (overrideText === null) setNewPractice('');
    showToast('순종의 결단이 등록되었습니다.');
  };

  const handleTogglePractice = (item) => {
    const nextDone = !item.done;

    if (item.originType === 'local') {
      savePractices(practices.map((p) => (p.id === item.id ? { ...p, done: nextDone } : p)));
    } else if (item.originType === 'apply_tracker_items') {
      const saved = getLocalJson('apply_tracker_items', []);
      const updated = (Array.isArray(saved) ? saved : []).map((x) =>
        x.id === item.id || (x.date === item.date && x.text === item.text) ? { ...x, completed: nextDone } : x
      );
      setLocalJson('apply_tracker_items', updated);
    } else {
      const extMap = getLocalJson('apply_tracker_ext_done_v2', {});
      extMap[item.id] = nextDone;
      setLocalJson('apply_tracker_ext_done_v2', extMap);

      const qtDaily = getLocalJson('qt_daily', {});
      if (qtDaily[item.date]) {
        if (item.originType === 'qtAction') qtDaily[item.date].qtActionCompleted = nextDone;
        if (item.originType === 'sermonAction') qtDaily[item.date].sermonActionCompleted = nextDone;
        setLocalJson('qt_daily', qtDaily);
      }
      if (typeof updateDay === 'function' && item.date === getLocalYmd()) {
        if (item.originType === 'qtAction') updateDay({ qtActionCompleted: nextDone });
        if (item.originType === 'sermonAction') updateDay({ sermonActionCompleted: nextDone });
      }
    }

    window.dispatchEvent(new Event('storage'));
    setSyncTick((n) => n + 1);
    showToast(nextDone ? '순종을 완료했습니다. 영적 나무가 자라납니다.' : '진행 중 상태로 변경했습니다.');
  };

  const handleSaveEditPractice = (id) => {
    const clean = editingPracticeText.trim();
    if (!clean) return;
    savePractices(practices.map((p) => (p.id === id ? { ...p, text: clean } : p)));
    setEditingPracticeId(null);
    setEditingPracticeText('');
    showToast('결단 내용이 수정되었습니다.');
  };

  const handleDeletePractice = (item) => {
    if (!window.confirm('이 실천 항목을 삭제하시겠습니까?')) return;
    if (item.originType === 'local') {
      savePractices(practices.filter((p) => p.id !== item.id));
    } else if (item.originType === 'apply_tracker_items') {
      const saved = getLocalJson('apply_tracker_items', []);
      setLocalJson(
        'apply_tracker_items',
        (Array.isArray(saved) ? saved : []).filter((x) => x.id !== item.id)
      );
      setSyncTick((n) => n + 1);
    }
    showToast('삭제되었습니다.');
  };

  // =====================================================================
  // C. 예배노트 설교 적용질문 & 답변 자동 연동 아카이브 (빠졌던 핵심 기능 보완)
  // =====================================================================
  const sermonQuestionsList = useMemo(() => {
    const localDaily = getLocalJson('qt_daily', {});
    const mergedDaily = { ...localDaily, ...(dailyData || {}) };
    const groups = [];

    Object.entries(mergedDaily).forEach(([dKey, dVal]) => {
      if (!dVal || typeof dVal !== 'object') return;
      const qs = Array.isArray(dVal.applyQuestions)
        ? dVal.applyQuestions.map((q) => String(q || '').trim()).filter(Boolean)
        : [];
      if (qs.length === 0) return;

      groups.push({
        date: dKey,
        title: dVal.sermonTitle || '주일 예배 설교',
        reference: dVal.sermonReference || '',
        questions: qs.map((qText, idx) => ({
          idx,
          question: qText,
          answer: (dVal.applyAnswers && dVal.applyAnswers[idx]) || ''
        }))
      });
    });

    return groups.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [dailyData, syncTick]);

  const handleUpdateSermonAnswer = (targetDate, qIdx, val) => {
    const qtDaily = getLocalJson('qt_daily', {});
    const cur = qtDaily[targetDate] || {};
    const nextAnswers = { ...(cur.applyAnswers || {}), [qIdx]: val };
    qtDaily[targetDate] = { ...cur, applyAnswers: nextAnswers };
    setLocalJson('qt_daily', qtDaily);

    if (typeof updateDay === 'function' && targetDate === getLocalYmd()) {
      updateDay({ applyAnswers: nextAnswers });
    }
    setSyncTick((n) => n + 1);
  };

  // =====================================================================
  // D. 다차원 누적 분석 & 통합 타임라인
  // =====================================================================
  const matrixStats = useMemo(() => {
    const byCategory = {};
    categories.forEach((c) => {
      byCategory[c] = { total: 0, done: 0 };
    });
    const byDate = {};
    const byTheme = {};
    THEOLOGICAL_THEMES.forEach((th) => {
      byTheme[th.id] = 0;
    });

    allPractices.forEach((p) => {
      const cat = p.category || categories[0] || '개인 영성';
      if (!byCategory[cat]) byCategory[cat] = { total: 0, done: 0 };
      byCategory[cat].total += 1;
      if (p.done) byCategory[cat].done += 1;
      if (p.date) byDate[p.date] = (byDate[p.date] || 0) + 1;
    });

    struggles.forEach((s) => {
      const txt = `${s.question || ''} ${s.answer || ''}`;
      THEOLOGICAL_THEMES.forEach((th) => {
        if (th.keywords.some((kw) => txt.includes(kw))) byTheme[th.id] += 1;
      });
    });

    return { byCategory, byDate, byTheme };
  }, [allPractices, struggles, categories]);

  const timelineData = useMemo(() => {
    const events = [];
    struggles.forEach((s) => {
      events.push({ type: 'question', date: s.date, text: s.question, id: `q_${s.id}` });
      if (s.answer) events.push({ type: 'answer', date: s.resolvedDate || s.date, text: s.answer, id: `a_${s.id}` });
    });
    allPractices.forEach((p) => {
      events.push({
        type: p.done ? 'practice_done' : 'practice_added',
        date: p.date,
        text: p.text,
        source: p.source,
        id: `p_${p.id}`
      });
    });
    return events.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [struggles, allPractices]);

  const spiritualSeason = useMemo(() => analyzeSpiritualSeason(struggles, allPractices), [struggles, allPractices]);

  // =====================================================================
  // E. 실시간 보존 영적 파생 전송함 (감사 · 기도 · 중보 + 홈 5종세트 동기화)
  // =====================================================================
  const [inlineData, setInlineData] = useState(() =>
    getLocalJson('pb_inline_drafts', { thanks: '', prayer: '', intercession: '' })
  );

  useEffect(() => {
    setLocalJson('pb_inline_drafts', inlineData);
  }, [inlineData]);

  const handleInlineSubmit = (type) => {
    const text = (inlineData[type] || '').trim();
    if (!text) return showToast('내용을 입력해주세요.');
    const today = getLocalYmd();

    if (type === 'thanks') {
      const qtDaily = getLocalJson('qt_daily', {});
      const curDay = qtDaily[today] || dailyData[today] || {};
      const nextThanks = curDay.thanksText ? `${curDay.thanksText}\n${text}` : text;
      const nextChecks = { ...(curDay.checks || {}), 감사: true };
      qtDaily[today] = { ...curDay, thanksText: nextThanks, checks: nextChecks };
      setLocalJson('qt_daily', qtDaily);
      if (typeof updateDay === 'function') updateDay({ thanksText: nextThanks, checks: nextChecks });
      showToast('오늘의 감사함으로 전송되고 영적 5종세트에 체크되었습니다.');
    } else if (type === 'prayer') {
      const newItem = { id: Date.now(), text: encryptField(text), status: 'praying', date: today };
      const cur = getLocalJson('goodtree_global_prayers', getLocalJson('globalPrayers', []));
      const next = [newItem, ...(Array.isArray(cur) ? cur : [])];
      setLocalJson('goodtree_global_prayers', next);
      setLocalJson('globalPrayers', next);

      // 홈 영적 5종세트('기도하기') 동시 체크
      const qtDaily = getLocalJson('qt_daily', {});
      const curDay = qtDaily[today] || dailyData[today] || {};
      const nextChecks = { ...(curDay.checks || {}), 기도하기: true, 기도: true };
      qtDaily[today] = { ...curDay, prayerReq: text, checks: nextChecks };
      setLocalJson('qt_daily', qtDaily);
      if (typeof updateDay === 'function') updateDay({ prayerReq: text, checks: nextChecks });
      showToast('나의 기도함으로 전송되고 영적 5종세트(기도)에 체크되었습니다.');
    } else if (type === 'intercession') {
      const newItem = { id: Date.now(), text: encryptField(text), status: 'praying', date: today };
      const cur = getLocalJson('globalIntercessions', getLocalJson('goodtree_global_intercessions', []));
      const next = [newItem, ...(Array.isArray(cur) ? cur : [])];
      setLocalJson('globalIntercessions', next);
      setLocalJson('goodtree_global_intercessions', next);
      showToast('이웃 중보 기도함으로 전송되었습니다.');
    }

    window.dispatchEvent(new Event('storage'));
    setInlineData((prev) => ({ ...prev, [type]: '' }));
  };

  // =====================================================================
  // F. 간증문 / 목장 나눔 내보내기 모달 (AES-256 표준 적용)
  // =====================================================================
  const [exportModal, setExportModal] = useState({ isOpen: false, type: '', previewText: '' });

  const openExportModal = (item, type) => {
    const template =
      type === 'testimony'
        ? `[구속사 간증 나눔]\n\n1. 직면한 상황과 질문\n${item.question || item.text || ''}\n\n2. 말씀을 통해 깨달은 은혜\n${item.answer || ''}\n\n3. 구체적인 순종과 결단\n${item.text || ''}\n\n4. 감사와 고백\n오직 주님이 하셨습니다.`
        : `[목장 나눔 실천 보고]\n일자: ${item.date || getLocalYmd()}\n영역: ${item.category || '개인 영성'}\n내용: ${item.question || item.text || ''}${item.answer ? `\n응답: ${item.answer}` : ''}`;
    setExportModal({ isOpen: true, type, previewText: template });
  };

  const executeExport = () => {
    const clean = exportModal.previewText.trim();
    if (!clean) return;

    if (exportModal.type === 'testimony') {
      const diaries = getLocalJson('goodtree_diary_entries', []);
      diaries.push({ id: Date.now(), date: getLocalYmd(), content: encryptField(clean) });
      setLocalJson('goodtree_diary_entries', diaries);
      window.dispatchEvent(new Event('storage'));
      showToast('감사 일기장에 저장되었습니다.');
      if (setActiveScreen) setActiveScreen('diary');
    } else {
      const cellShared = getLocalJson('cell_shared_thanks', []);
      cellShared.push({
        id: Date.now(),
        date: getLocalYmd(),
        writer: authUser?.name || '성도',
        source: 'apply_tracker',
        text: encryptField(clean)
      });
      setLocalJson('cell_shared_thanks', cellShared);
      navigator.clipboard?.writeText?.(clean).catch(() => {});
      window.dispatchEvent(new Event('storage'));
      showToast('목장 모임으로 전송되었습니다.');
      if (setActiveScreen) setActiveScreen('cell');
    }
    setExportModal({ isOpen: false, type: '', previewText: '' });
  };

  const tabs = [
    { id: 'tracker', label: '영적나무 · 실천', count: totalPracticesCount },
    { id: 'sermonQ', label: '설교 적용질문', count: sermonQuestionsList.reduce((acc, g) => acc + g.questions.length, 0) },
    { id: 'journal', label: '질문과 응답', count: struggles.length },
    { id: 'matrix', label: '누적 분석', count: null },
    { id: 'pipeline', label: '보관함 전송', count: null }
  ];

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`apply-tracker-root flex-1 flex flex-col h-[100dvh] w-full font-sans relative overflow-hidden select-none text-left ${pageBg} ${textMain}`}
    >
      <style>{`
        .apply-tracker-root input,
        .apply-tracker-root textarea,
        .apply-tracker-root select {
          color: ${isDark ? '#F8FAFC' : '#191F28'} !important;
          -webkit-text-fill-color: ${isDark ? '#F8FAFC' : '#191F28'} !important;
          caret-color: #2563EB;
        }
        .apply-tracker-root input::placeholder,
        .apply-tracker-root textarea::placeholder {
          color: ${isDark ? '#94A3B8' : '#64748B'} !important;
          -webkit-text-fill-color: ${isDark ? '#94A3B8' : '#64748B'} !important;
        }
      `}</style>

      {/* 하단 컴팩트 토스트 */}
      {toastMsg && (
        <div className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[9999] bg-[#191F28]/95 text-white text-[12px] font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 max-w-[92vw] pointer-events-none">
          <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
          <span className="truncate">{toastMsg}</span>
        </div>
      )}

      {/* 1. 슬림 상단 고정 헤더 (PrayerBox / Cell 통일 디자인) */}
      <header className={`shrink-0 px-3 sm:px-5 pt-2 pb-0 border-b ${borderClass} ${surfaceBg} z-20`}>
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveScreen && setActiveScreen('home')}
              className={`p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0 ${textMain}`}
              aria-label="뒤로"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[15.5px] font-bold tracking-tight truncate">삶의 적용과 실천</h1>
            <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/12 text-[#0D9488] text-[11px] font-mono font-bold shrink-0">
              {completionRate}%
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {[
              { id: 'qt', label: 'QT' },
              { id: 'sermon', label: '예배노트' },
              { id: 'diary', label: '감사일기' },
              { id: 'cell', label: '목장' }
            ].map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveScreen && setActiveScreen(nav.id)}
                className={`hidden sm:inline-flex px-2.5 py-1 rounded-lg text-[11.5px] font-bold border ${borderClass} ${subBg} ${textSub} hover:text-[#2563EB] cursor-pointer`}
              >
                {nav.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsSidebarOpen && setIsSidebarOpen(!isSidebarOpen)}
              className={`p-1.5 rounded-lg md:hidden cursor-pointer ${textMain}`}
              aria-label="메뉴"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 가로 언더라인 탭 바 */}
        <div className="max-w-[1200px] mx-auto flex overflow-x-auto hide-scrollbar gap-4 sm:gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 text-[12.5px] sm:text-[13px] font-bold border-b-2 whitespace-nowrap cursor-pointer transition-colors flex items-center gap-1.5 ${
                activeTab === tab.id ? 'border-[#2563EB] text-[#2563EB]' : `border-transparent ${textSub}`
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span className={`text-[10.5px] font-mono px-1.5 py-0.2 rounded-full ${activeTab === tab.id ? 'bg-[#2563EB]/12 text-[#2563EB]' : subBg}`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* 2. 메인 스크롤 뷰포트 */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-5 pt-3.5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] hide-scrollbar">
        <div className="max-w-[1200px] mx-auto space-y-4">
          {/* ========================================================= */}
          {/* TAB 1: 실사 감성 영적나무 & 순종 실천 트래커               */}
          {/* ========================================================= */}
          {activeTab === 'tracker' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* 좌측 5컬럼: 리빙 보태니컬 영적나무 카드 */}
              <div className="lg:col-span-5 space-y-3 min-w-0">
                <section className={`p-3.5 sm:p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <LivingBotanicalTreeCanvas stage={displayStage} isDark={isDark} completedCount={completedPracticesCount} />

                  <div className="space-y-1.5 px-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#0D9488] block">
                          {previewStage && previewStage !== actualStage ? `단계 미리보기 · ${stageMeta.range}` : `현재 나의 영적 성장 · ${stageMeta.range}`}
                        </span>
                        <h2 className="text-[16.5px] font-bold tracking-tight mt-0.5">{stageMeta.name}</h2>
                      </div>
                      {actualStage < 5 && (
                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${subBg} ${textSub} shrink-0`}>
                          다음 단계까지 {nextStageRemain}회
                        </span>
                      )}
                    </div>
                    <p className={`text-[12.5px] leading-relaxed ${textSub} break-keep`}>{stageMeta.desc}</p>
                  </div>

                  {/* 5단계 성장 바 (터치해서 다른 단계 미리보기 가능) */}
                  <div className="grid grid-cols-5 gap-1.5 pt-1">
                    {[1, 2, 3, 4, 5].map((st) => {
                      const reached = st <= actualStage;
                      const viewing = st === displayStage;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setPreviewStage(st === actualStage ? null : st)}
                          className={`py-1.5 rounded-xl border text-center transition-all cursor-pointer ${
                            viewing
                              ? 'border-[#0D9488] bg-[#0D9488]/10 text-[#0D9488]'
                              : `${borderClass} ${subBg} ${textSub}`
                          }`}
                        >
                          <div className={`w-full h-1 rounded-full mb-1 mx-auto max-w-[70%] ${reached ? 'bg-[#0D9488]' : 'bg-black/10 dark:bg-white/10'}`} />
                          <span className="text-[10.5px] font-mono font-bold block">{st}단계</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 핵심 지표 3종 */}
                <div className="grid grid-cols-3 gap-2">
                  <div className={`p-3 rounded-xl border ${borderClass} ${surfaceBg}`}>
                    <span className={`text-[11px] font-bold ${textSub} block`}>전체 결단</span>
                    <span className="text-[20px] font-mono font-bold text-[#2563EB] mt-0.5 block">{totalPracticesCount}</span>
                  </div>
                  <div className={`p-3 rounded-xl border ${borderClass} ${surfaceBg}`}>
                    <span className={`text-[11px] font-bold ${textSub} block`}>순종 완료</span>
                    <span className="text-[20px] font-mono font-bold text-[#0D9488] mt-0.5 block">{completedPracticesCount}</span>
                  </div>
                  <div className={`p-3 rounded-xl border ${borderClass} ${surfaceBg}`}>
                    <span className={`text-[11px] font-bold ${textSub} block`}>적용 질문</span>
                    <span className="text-[20px] font-mono font-bold text-[#D97706] mt-0.5 block">{sermonQuestionsList.reduce((a, g) => a + g.questions.length, 0)}</span>
                  </div>
                </div>
              </div>

              {/* 우측 7컬럼: 새 결단 추가 + 필터 + 실천 리스트 */}
              <div className="lg:col-span-7 space-y-3 min-w-0">
                <section className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-bold flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-[#2563EB]" /> 오늘의 순종 결단 추가
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowCatModal(true)}
                      className={`text-[11.5px] font-bold ${textSub} hover:text-[#2563EB] flex items-center gap-1 cursor-pointer`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" /> 영역 관리
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={practiceCategory}
                      onChange={(e) => setPracticeCategory(e.target.value)}
                      className={`h-10 px-3 rounded-xl border text-[12.5px] font-bold outline-none cursor-pointer sm:w-40 ${inputClass}`}
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <div className="flex gap-1.5 flex-1">
                      <input
                        type="text"
                        value={newPractice}
                        onChange={(e) => setNewPractice(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddPractice()}
                        placeholder="오늘 삶에서 구체적으로 실천할 한 가지를 적어보세요..."
                        className={`flex-1 min-w-0 h-10 px-3 rounded-xl border text-[13.5px] outline-none select-text ${inputClass}`}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddPractice()}
                        className="h-10 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="w-4 h-4" /> 추가
                      </button>
                    </div>
                  </div>
                </section>

                {/* 필터 & 검색 바 */}
                <div className={`p-2.5 rounded-xl border ${borderClass} ${surfaceBg} flex flex-wrap items-center justify-between gap-2`}>
                  <div className="flex items-center gap-1">
                    {[
                      { id: 'all', label: `전체 (${allPractices.length})` },
                      { id: 'active', label: `진행 중 (${allPractices.length - completedPracticesCount})` },
                      { id: 'done', label: `완료 (${completedPracticesCount})` }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPracticeFilter(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer ${
                          practiceFilter === f.id ? 'bg-[#2563EB] text-white' : `${subBg} ${textSub}`
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className={`flex items-center gap-1.5 px-2.5 h-8 rounded-lg border ${inputClass}`}>
                    <Search className={`w-3.5 h-3.5 ${textSub} shrink-0`} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="실천 검색..."
                      className="bg-transparent outline-none text-[12px] w-28 sm:w-36 select-text"
                    />
                  </div>
                </div>

                {/* 실천 항목 리스트 */}
                <div className="space-y-2">
                  {filteredPractices.length === 0 ? (
                    <div className={`p-10 rounded-2xl border border-dashed ${borderClass} ${surfaceBg} text-center space-y-1`}>
                      <p className="text-[14px] font-bold">표시할 실천 항목이 없습니다.</p>
                      <p className={`text-[12.5px] ${textSub}`}>위에서 직접 추가하거나 매일 QT·예배노트에서 결단을 기록하면 자동 연동됩니다.</p>
                    </div>
                  ) : (
                    filteredPractices.map((item) => {
                      const isEditing = editingPracticeId === item.id;
                      return (
                        <article
                          key={item.id}
                          className={`p-3.5 rounded-xl border ${borderClass} ${surfaceBg} flex items-start justify-between gap-3 transition-opacity ${
                            item.done ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="flex items-start gap-2.5 flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleTogglePractice(item)}
                              className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                item.done ? 'bg-[#0D9488] border-[#0D9488] text-white' : borderClass
                              }`}
                              aria-label="완료 체크"
                            >
                              {item.done && <Check className="w-3.5 h-3.5" />}
                            </button>

                            <div className="flex-1 min-w-0 space-y-1">
                              {isEditing ? (
                                <div className="flex gap-1.5">
                                  <input
                                    type="text"
                                    value={editingPracticeText}
                                    onChange={(e) => setEditingPracticeText(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSaveEditPractice(item.id)}
                                    autoFocus
                                    className={`flex-1 h-8 px-2.5 rounded-lg border text-[13px] outline-none select-text ${inputClass}`}
                                  />
                                  <button type="button" onClick={() => handleSaveEditPractice(item.id)} className="px-2.5 h-8 rounded-lg bg-[#2563EB] text-white text-[11.5px] font-bold cursor-pointer">저장</button>
                                  <button type="button" onClick={() => setEditingPracticeId(null)} className={`px-2 h-8 rounded-lg ${subBg} text-[11.5px] font-bold cursor-pointer`}>취소</button>
                                </div>
                              ) : (
                                <p
                                  onClick={() => handleTogglePractice(item)}
                                  className={`text-[13.5px] font-semibold leading-snug break-keep cursor-pointer ${
                                    item.done ? `${textSub} line-through` : textMain
                                  }`}
                                >
                                  {item.text}
                                </p>
                              )}

                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className="px-1.5 py-0.2 rounded bg-[#2563EB]/10 text-[#2563EB] font-bold">{item.source}</span>
                                <span className={`px-1.5 py-0.2 rounded ${subBg} ${textSub} font-medium`}>{item.category}</span>
                                <span className={`font-mono ${textSub}`}>{item.date}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openExportModal(item, 'cell')}
                              className={`p-1.5 rounded-lg ${subBg} ${textSub} hover:text-[#2563EB] cursor-pointer`}
                              title="목장 나눔으로 내보내기"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                            {item.originType === 'local' && !isEditing && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPracticeId(item.id);
                                  setEditingPracticeText(item.text);
                                }}
                                className={`p-1.5 rounded-lg ${subBg} ${textSub} hover:text-[#0D9488] cursor-pointer`}
                                title="수정"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {(item.originType === 'local' || item.originType === 'apply_tracker_items') && (
                              <button
                                type="button"
                                onClick={() => handleDeletePractice(item)}
                                className={`p-1.5 rounded-lg ${subBg} ${textSub} hover:text-rose-500 cursor-pointer`}
                                title="삭제"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: 예배노트 설교 적용질문 트래커 (신규 핵심 연동)      */}
          {/* ========================================================= */}
          {activeTab === 'sermonQ' && (
            <div className="space-y-3.5">
              <div className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} flex flex-wrap items-center justify-between gap-2`}>
                <div>
                  <h2 className="text-[15px] font-bold flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#0D9488]" /> 주일설교 적용질문 아카이브
                  </h2>
                  <p className={`text-[12.5px] ${textSub} mt-0.5`}>
                    예배노트에 등록한 적용질문이 자동으로 모입니다. 답변을 적거나 [실천 결단으로 등록]해 영적나무를 키워보세요.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveScreen && setActiveScreen('sermon')}
                  className="px-3 py-1.5 rounded-xl bg-[#2563EB] text-white text-[12px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>예배노트 열기</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {sermonQuestionsList.length === 0 ? (
                <div className={`p-12 rounded-2xl border border-dashed ${borderClass} ${surfaceBg} text-center space-y-2`}>
                  <p className="text-[14px] font-bold">등록된 설교 적용질문이 아직 없습니다.</p>
                  <p className={`text-[12.5px] ${textSub}`}>예배노트에서 주일설교 적용질문을 등록하면 이곳에서 한눈에 추적하고 실천할 수 있습니다.</p>
                </div>
              ) : (
                sermonQuestionsList.map((group) => (
                  <section key={group.date} className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                    <div className={`pb-2.5 border-b ${borderClass} flex flex-wrap items-center justify-between gap-2`}>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#2563EB]/10 text-[#2563EB] text-[11px] font-mono font-bold">{group.date}</span>
                          {group.reference && <span className={`text-[12px] font-bold ${textSub}`}>{group.reference}</span>}
                        </div>
                        <h3 className="text-[15px] font-bold mt-1">{group.title}</h3>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {group.questions.map((qItem) => (
                        <div key={qItem.idx} className={`p-3.5 rounded-xl border ${borderClass} ${subBg} space-y-2`}>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[13.5px] font-bold leading-snug break-keep">
                              <span className="text-[#0D9488] mr-1.5">Q{qItem.idx + 1}.</span>
                              {qItem.question}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                handleAddPractice(
                                  qItem.answer.trim() ? `[적용] ${qItem.answer.trim()}` : `[설교적용] ${qItem.question}`,
                                  '교회와 목장',
                                  '설교 적용질문'
                                );
                                setActiveTab('tracker');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#0D9488]/15 text-[#0D9488] text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 hover:bg-[#0D9488] hover:text-white transition-colors"
                            >
                              + 실천 결단 등록
                            </button>
                          </div>

                          <textarea
                            rows={2}
                            value={qItem.answer}
                            onChange={(e) => handleUpdateSermonAnswer(group.date, qItem.idx, e.target.value)}
                            placeholder="이 적용질문에 대한 나의 묵상과 실천 답변을 기록하세요 (예배노트와 자동 동기화)"
                            className={`w-full p-2.5 rounded-xl border text-[13px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                ))
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: 영적 질문과 말씀 응답                              */}
          {/* ========================================================= */}
          {activeTab === 'journal' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-5 space-y-3">
                <section className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <div>
                    <h2 className="text-[15px] font-bold flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-[#2563EB]" /> 삶의 질문 기록하기
                    </h2>
                    <p className={`text-[12.5px] ${textSub} mt-1 leading-relaxed break-keep`}>
                      이해되지 않는 상황과 고난 앞에서의 솔직한 질문을 기록해 두세요. 묵상과 예배를 통해 주시는 응답으로 채워가게 됩니다.
                    </p>
                  </div>

                  <select
                    value={questionCategory}
                    onChange={(e) => setQuestionCategory(e.target.value)}
                    className={`w-full h-10 px-3 rounded-xl border text-[12.5px] font-bold outline-none cursor-pointer ${inputClass}`}
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>

                  <textarea
                    rows={4}
                    value={newQuestion}
                    onChange={(e) => setNewQuestion(e.target.value)}
                    placeholder="하나님 앞에 정직하게 여쭙고 싶은 오늘의 질문을 적어보세요..."
                    className={`w-full p-3 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                  />

                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-bold cursor-pointer"
                  >
                    질문 기록하기
                  </button>
                </section>
              </div>

              <div className="lg:col-span-7 space-y-2.5">
                {struggles.length === 0 ? (
                  <div className={`p-12 rounded-2xl border border-dashed ${borderClass} ${surfaceBg} text-center text-[13px] ${textSub}`}>
                    기록된 질문이 없습니다. 좌측에서 오늘의 질문을 남겨보세요.
                  </div>
                ) : (
                  struggles.map((s) => (
                    <article key={s.id} className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span
                              className={`px-2 py-0.5 rounded-md font-bold ${
                                s.answer ? 'bg-[#0D9488]/15 text-[#0D9488]' : 'bg-[#D97706]/15 text-[#D97706]'
                              }`}
                            >
                              {s.answer ? '응답 기록됨' : '묵상 중'}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded ${subBg} ${textSub} font-medium`}>{s.category}</span>
                            <span className={`font-mono ${textSub}`}>{s.date}</span>
                          </div>
                          <h3 className="text-[14px] font-bold leading-snug break-keep">Q. {s.question}</h3>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openExportModal(s, 'testimony')}
                            className={`p-1.5 rounded-lg ${subBg} ${textSub} hover:text-[#2563EB] cursor-pointer`}
                            title="간증문으로 내보내기"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStruggle(s.id)}
                            className={`p-1.5 rounded-lg ${subBg} ${textSub} hover:text-rose-500 cursor-pointer`}
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {s.answer && answeringId !== s.id ? (
                        <div className={`p-3.5 rounded-xl border-l-4 border-[#0D9488] ${subBg} space-y-1`}>
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#0D9488]">
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> 말씀의 응답 ({s.resolvedDate})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setAnsweringId(s.id);
                                setNewAnswer(s.answer);
                              }}
                              className="hover:underline cursor-pointer"
                            >
                              수정
                            </button>
                          </div>
                          <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-keep">{s.answer}</p>
                        </div>
                      ) : answeringId === s.id ? (
                        <div className="space-y-2">
                          <textarea
                            rows={3}
                            value={newAnswer}
                            onChange={(e) => setNewAnswer(e.target.value)}
                            placeholder="묵상과 예배 중에 주신 응답을 기록하세요..."
                            className={`w-full p-2.5 rounded-xl border text-[13px] outline-none resize-none select-text ${inputClass}`}
                          />
                          <div className="flex justify-end gap-1.5">
                            <button type="button" onClick={() => setAnsweringId(null)} className={`px-3 py-1.5 rounded-lg text-[12px] font-bold ${subBg} cursor-pointer`}>취소</button>
                            <button type="button" onClick={() => handleSaveAnswer(s.id)} className="px-3 py-1.5 rounded-lg text-[12px] font-bold bg-[#0D9488] text-white cursor-pointer">응답 저장</button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setAnsweringId(s.id);
                            setNewAnswer('');
                          }}
                          className="text-[12px] font-bold text-[#2563EB] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> 깨달은 말씀의 응답 기록하기
                        </button>
                      )}
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: 누적 분석 & 영적 타임라인                          */}
          {/* ========================================================= */}
          {activeTab === 'matrix' && (
            <div className="space-y-4">
              {/* 현재 영적 계절 요약 */}
              <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-[#0D9488] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> 현재 지나고 있는 신앙의 계절
                  </span>
                  <h2 className="text-[16px] font-bold">{spiritualSeason.title}</h2>
                  <p className={`text-[12.5px] ${textSub} break-keep`}>{spiritualSeason.desc}</p>
                </div>
                <div className={`flex p-1 rounded-xl border ${borderClass} ${subBg} shrink-0 self-start`}>
                  {[
                    { id: 'category', label: '영역별' },
                    { id: 'streak', label: '14일 추이' },
                    { id: 'theology', label: '신학 테마' },
                    { id: 'timeline', label: '타임라인' }
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setMatrixDimension(d.id)}
                      className={`px-3 py-1.5 rounded-lg text-[12px] font-bold cursor-pointer whitespace-nowrap ${
                        matrixDimension === d.id ? 'bg-[#2563EB] text-white' : textSub
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </section>

              {matrixDimension === 'category' && (
                <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#2563EB]" /> 삶의 영역별 실천 완수율
                    </h3>
                    <span className={`text-[12px] font-mono font-bold ${textSub}`}>총 {totalPracticesCount}건</span>
                  </div>
                  <div className="space-y-3">
                    {categories.map((cat) => {
                      const st = matrixStats.byCategory[cat] || { total: 0, done: 0 };
                      const rate = st.total > 0 ? Math.round((st.done / st.total) * 100) : 0;
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-[12.5px] font-bold">
                            <span>{cat}</span>
                            <span className={`font-mono ${textSub}`}>{st.done} / {st.total} ({rate}%)</span>
                          </div>
                          <div className={`w-full h-2 rounded-full ${subBg} overflow-hidden`}>
                            <div className="h-full bg-[#0D9488] transition-all duration-500" style={{ width: `${rate}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {matrixDimension === 'streak' && (
                <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#0D9488]" /> 최근 14일 실천 기록
                  </h3>
                  <div className="grid grid-cols-7 gap-1.5">
                    {Array.from({ length: 14 }, (_, i) => {
                      const dStr = getLocalYmd(-(13 - i));
                      const count = matrixStats.byDate[dStr] || 0;
                      return (
                        <div
                          key={dStr}
                          className={`p-2 rounded-xl border text-center ${
                            count > 0 ? 'bg-[#0D9488]/12 border-[#0D9488]/40 text-[#0D9488]' : `${borderClass} ${subBg} ${textSub}`
                          }`}
                        >
                          <span className="text-[10px] font-mono block">{dStr.slice(5)}</span>
                          <span className="text-[12.5px] font-mono font-bold block mt-0.5">{count > 0 ? `${count}건` : '-'}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {matrixDimension === 'theology' && (
                <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-[#D97706]" /> 신학 주제별 묵상 분포
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {THEOLOGICAL_THEMES.map((th) => (
                      <div key={th.id} className={`p-3 rounded-xl border ${borderClass} ${subBg} flex items-center justify-between gap-2`}>
                        <div className="min-w-0">
                          <span className="text-[13px] font-bold block truncate">{th.title}</span>
                          <span className={`text-[11px] ${textSub} block truncate`}>{th.desc}</span>
                        </div>
                        <span className="text-[13px] font-mono font-bold text-[#2563EB] shrink-0">{matrixStats.byTheme[th.id] || 0}회</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {matrixDimension === 'timeline' && (
                <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#2563EB]" /> 통합 영적 타임라인 ({timelineData.length}건)
                  </h3>
                  {timelineData.length === 0 ? (
                    <p className={`py-8 text-center text-[13px] ${textSub}`}>기록된 타임라인이 없습니다.</p>
                  ) : (
                    <div className={`relative border-l-2 ${borderClass} ml-2.5 space-y-4 py-1`}>
                      {timelineData.slice(0, 30).map((ev) => (
                        <div key={ev.id} className="relative pl-5 space-y-0.5">
                          <span
                            className={`absolute -left-[6px] top-1.5 w-2.5 h-2.5 rounded-full ${
                              ev.type === 'practice_done'
                                ? 'bg-[#0D9488]'
                                : ev.type === 'answer'
                                ? 'bg-[#2563EB]'
                                : ev.type === 'question'
                                ? 'bg-[#D97706]'
                                : 'bg-slate-400'
                            }`}
                          />
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className={`font-mono ${textSub}`}>{ev.date}</span>
                            <span className="font-bold text-[#2563EB]">
                              {ev.type === 'practice_done'
                                ? '순종 완료'
                                : ev.type === 'answer'
                                ? '말씀 응답'
                                : ev.type === 'question'
                                ? '영적 질문'
                                : '결단 등록'}
                            </span>
                          </div>
                          <p className={`text-[13px] font-medium leading-snug break-keep ${ev.type === 'practice_done' ? `${textSub} line-through` : textMain}`}>
                            {ev.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 5: 보관함 직통 전송함 (자동 임시저장 + 5종세트 동기화) */}
          {/* ========================================================= */}
          {activeTab === 'pipeline' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {[
                { key: 'thanks', title: '오늘의 감사함으로', desc: '전송 시 감사일기 & 홈 5종세트 자동 체크', ph: '오늘 삶에서 발견한 감사 제목...', btn: '감사함 전송', color: 'text-[#D97706]', btnCls: 'bg-[#D97706] hover:bg-[#B45309]', icon: Heart },
                { key: 'prayer', title: '나의 기도함으로', desc: '전송 시 기도보관함 & 홈 5종세트 자동 체크', ph: '주님께 아뢸 개인 기도 제목...', btn: '기도함 전송', color: 'text-[#2563EB]', btnCls: 'bg-[#2563EB] hover:bg-[#1D4ED8]', icon: Send },
                { key: 'intercession', title: '이웃 중보함으로', desc: '목장 식구와 지체를 위한 중보기도 등록', ph: '함께 품고 기도할 중보 제목...', btn: '중보함 전송', color: 'text-[#0D9488]', btnCls: 'bg-[#0D9488] hover:bg-[#0F766E]', icon: Users }
              ].map((box) => {
                const IconC = box.icon;
                return (
                  <section key={box.key} className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} flex flex-col justify-between gap-3`}>
                    <div className="space-y-2">
                      <div>
                        <h3 className={`text-[14px] font-bold flex items-center gap-1.5 ${box.color}`}>
                          <IconC className="w-4 h-4" /> {box.title}
                        </h3>
                        <p className={`text-[11.5px] ${textSub} mt-0.5`}>{box.desc}</p>
                      </div>
                      <textarea
                        rows={4}
                        value={inlineData[box.key] || ''}
                        onChange={(e) => setInlineData((prev) => ({ ...prev, [box.key]: e.target.value }))}
                        placeholder={box.ph}
                        className={`w-full p-3 rounded-xl border text-[13px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInlineSubmit(box.key)}
                      className={`w-full py-2.5 rounded-xl text-white text-[12.5px] font-bold cursor-pointer transition-colors ${box.btnCls}`}
                    >
                      {box.btn}
                    </button>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* 삶의 영역 관리 모달 */}
      {showCatModal && (
        <div onClick={() => setShowCatModal(false)} className="fixed inset-0 z-[200] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3 shadow-2xl`}>
            <div className={`flex items-center justify-between pb-2 border-b ${borderClass}`}>
              <span className="text-[14.5px] font-bold">삶의 영역 관리</span>
              <button type="button" onClick={() => setShowCatModal(false)} className={`p-1 rounded-lg ${subBg} cursor-pointer`}><X className="w-4 h-4" /></button>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newCatInput}
                onChange={(e) => setNewCatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newCatInput.trim()) {
                    if (!categories.includes(newCatInput.trim())) persistCategories([...categories, newCatInput.trim()]);
                    setNewCatInput('');
                  }
                }}
                placeholder="새 영역 이름 (예: 사역, 건강, 학업)..."
                className={`flex-1 h-9 px-3 rounded-xl border text-[13px] outline-none select-text ${inputClass}`}
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCatInput.trim()) return;
                  if (!categories.includes(newCatInput.trim())) persistCategories([...categories, newCatInput.trim()]);
                  setNewCatInput('');
                }}
                className="px-3.5 h-9 rounded-xl bg-[#2563EB] text-white text-[12px] font-bold cursor-pointer"
              >
                추가
              </button>
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto hide-scrollbar">
              {categories.map((cat) => (
                <div key={cat} className={`px-3 py-2 rounded-xl border ${borderClass} ${subBg} flex items-center justify-between text-[13px] font-semibold`}>
                  <span>{cat}</span>
                  {categories.length > 1 && (
                    <button type="button" onClick={() => persistCategories(categories.filter((c) => c !== cat))} className="text-rose-500 p-1 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 간증문 / 목장 나눔 내보내기 모달 */}
      {exportModal.isOpen && (
        <div onClick={() => setExportModal({ isOpen: false, type: '', previewText: '' })} className="fixed inset-0 z-[200] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex flex-col max-h-[85dvh] space-y-3 shadow-2xl`}>
            <div className={`flex items-center justify-between pb-2.5 border-b ${borderClass}`}>
              <h3 className="text-[15px] font-bold">
                {exportModal.type === 'testimony' ? '감사·간증 일기장 내보내기' : '목장 나눔으로 내보내기'}
              </h3>
              <button type="button" onClick={() => setExportModal({ isOpen: false, type: '', previewText: '' })} className={`p-1 rounded-lg ${subBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={10}
              value={exportModal.previewText}
              onChange={(e) => setExportModal((prev) => ({ ...prev, previewText: e.target.value }))}
              className={`w-full p-3 rounded-xl border text-[13px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
            />
            <button
              type="button"
              onClick={executeExport}
              className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-bold cursor-pointer"
            >
              {exportModal.type === 'testimony' ? '감사 일기장에 저장하고 이동' : '목장 모임으로 전송하고 이동'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}