// src/engine/BlockbusterDirector.js (v2.0 — Real Reels Auto-Director: Sequential Grid · Transitions · Film FX · Optional Minimal Titles)
import { useNLEStore } from '../store/useNLEStore';
import { checkAndFetchScripture } from './AutoScripture';
import { audioDSP } from './AudioDSP';
import { CURVE_PRESETS } from './KeyframeCurveEngine';
import { OpenCapReelsEngine } from './OpenCapReelsEngine';

const ENCRYPT_PREFIX = 'ENC_GTC_v1::';
const decryptField = (cipherText) => {
  if (!cipherText || typeof cipherText !== 'string') return cipherText || '';
  if (!cipherText.startsWith(ENCRYPT_PREFIX)) return cipherText;
  try {
    return decodeURIComponent(atob(cipherText.replace(ENCRYPT_PREFIX, '')));
  } catch (_) {
    return cipherText;
  }
};

// =====================================================================
// 1. 선택형 데이터 소스 추출기 (사용자가 직접 선택할 때만 동작 — 기본은 'none' 무자막!)
// =====================================================================
export class MinistryContextExtractor {
  static getTodayKey() {
    return new Date().toISOString().split('T')[0];
  }

  static scanSpiritualAssets(targetDate, mode = 'none') {
    if (!mode || mode === 'none') {
      return { source: 'NONE', badgeText: '', hookTitle: '', subSlug: '', scriptureQuery: '', narrativeBody: '', actionProclamation: '' };
    }

    const date = targetDate || this.getTodayKey();
    let qtData = {};
    try {
      const allQt = JSON.parse(localStorage.getItem('qt_daily') || '{}');
      qtData = allQt[date] || {};
    } catch (_) {}

    let sermonData = {};
    try {
      const daysData = JSON.parse(localStorage.getItem('days_data') || '{}');
      sermonData = daysData[date] || {};
      if (!sermonData.sermonTitle) {
        const sermonDaily = JSON.parse(localStorage.getItem('sermon_daily') || '{}');
        sermonData = { ...sermonData, ...(sermonDaily[date] || {}) };
      }
    } catch (_) {}

    let cellData = {};
    try {
      const draftKeys = Object.keys(localStorage).filter((k) => k.startsWith('cell_draft_') && k.endsWith(date));
      if (draftKeys.length > 0) cellData = JSON.parse(localStorage.getItem(draftKeys[0]) || '{}');
      const cellShared = JSON.parse(localStorage.getItem('cell_shared_thanks') || '[]');
      if (cellShared.length > 0) cellData.sharedThanks = cellShared[cellShared.length - 1]?.text || '';
    } catch (_) {}

    if (mode === 'qt' && (qtData.qtTitle || qtData.qtGoldenVerse || qtData.qtGraceLine)) {
      return {
        source: 'QT',
        badgeText: qtData.qtReference || '오늘의 묵상',
        hookTitle: qtData.qtTitle || '',
        subSlug: qtData.qtReference || '',
        scriptureQuery: qtData.qtGoldenVerse || qtData.qtReference || '',
        narrativeBody: qtData.qtGraceLine || '',
        actionProclamation: qtData.qtActionItem || ''
      };
    }

    if (mode === 'sermon' && (sermonData.sermonTitle || sermonData.sermonConviction)) {
      return {
        source: 'SERMON',
        badgeText: sermonData.sermonReference || '주일 말씀',
        hookTitle: sermonData.sermonTitle || sermonData.sermonConviction || '',
        subSlug: sermonData.sermonReference || '',
        scriptureQuery: sermonData.sermonReference || '',
        narrativeBody: sermonData.sermonConviction || sermonData.sermonGraceLine || '',
        actionProclamation: sermonData.sermonActionItem || ''
      };
    }

    if (mode === 'cell' && (cellData.thanksShare || cellData.sharedThanks || cellData.wordShare)) {
      const rawThanks = cellData.thanksShare || cellData.sharedThanks || cellData.wordShare || '';
      return {
        source: 'CELL',
        badgeText: '목장 나눔',
        hookTitle: '',
        subSlug: '',
        scriptureQuery: '',
        narrativeBody: decryptField(rawThanks),
        actionProclamation: ''
      };
    }

    return { source: 'NONE', badgeText: '', hookTitle: '', subSlug: '', scriptureQuery: '', narrativeBody: '', actionProclamation: '' };
  }
}

// =====================================================================
// 2. 프로 릴스 6대 연출 프리셋 (순차 그리드 · 스플릿 · 패스트 비트 · 35mm 필름 · 3막 시네마)
// =====================================================================
export const BLOCKBUSTER_STYLES = {
  SEQ_GRID_3X3: {
    id: 'SEQ_GRID_3X3',
    name: '3×3 순차 팝인 그리드 릴스 (DaVinci Recap)',
    lutMode: 2,
    filmGrain: 10,
    vignette: 22,
    gridOpener: { rows: 3, cols: 3, pattern: 'wave', stagger: 0.14, entranceFx: 'punch_in', globalPushIn: true },
    cutPaceSec: 1.8,
    transitions: ['zoomBlur', 'dissolveCross', 'filmBurn'],
    bgmDuckingDb: -18,
    baseColor: { lift: -2, gamma: 104, gain: 108, saturation: 114, temperature: 6100, tint: 2 }
  },
  SEQ_GRID_2X2: {
    id: 'SEQ_GRID_2X2',
    name: '2×2 쿼드 순차 빌드업 + 펀치 줌',
    lutMode: 1,
    filmGrain: 8,
    vignette: 20,
    gridOpener: { rows: 2, cols: 2, pattern: 'ltr', stagger: 0.2, entranceFx: 'punch_in', globalPushIn: true },
    cutPaceSec: 1.6,
    transitions: ['zoomBlur', 'filmBurn', 'dissolveCross'],
    bgmDuckingDb: -18,
    baseColor: { lift: -3, gamma: 106, gain: 112, saturation: 118, temperature: 6200, tint: 1 }
  },
  SPLIT_EDITORIAL_4: {
    id: 'SPLIT_EDITORIAL_4',
    name: '스플릿 스크린 에디토리얼 (2분할·4분할)',
    lutMode: 1,
    filmGrain: 9,
    vignette: 24,
    splitOpener: true,
    cutPaceSec: 1.7,
    transitions: ['dissolveCross', 'zoomBlur', 'filmBurn'],
    bgmDuckingDb: -18,
    baseColor: { lift: -4, gamma: 105, gain: 112, saturation: 116, temperature: 6100, tint: 2 }
  },
  DYNAMIC_BEAT_CUT: {
    id: 'DYNAMIC_BEAT_CUT',
    name: '비트 싱크 패스트 컷 · 펀치 줌 FX',
    lutMode: 1,
    filmGrain: 6,
    vignette: 26,
    fastBeat: true,
    cutPaceSec: 1.25,
    transitions: ['zoomBlur', 'filmBurn', 'zoomBlur'],
    bgmDuckingDb: -18,
    baseColor: { lift: -4, gamma: 106, gain: 116, saturation: 124, temperature: 6200, tint: 2 }
  },
  FILM_VLOG_35MM: {
    id: 'FILM_VLOG_35MM',
    name: '35mm 필름 감성 브이로그 (Kodak Portra)',
    lutMode: 2,
    filmGrain: 16,
    vignette: 30,
    filmicVlog: true,
    cutPaceSec: 2.6,
    transitions: ['dissolveCross', 'dissolveCross'],
    bgmDuckingDb: -16,
    baseColor: { lift: 3, gamma: 107, gain: 103, saturation: 106, temperature: 5500, tint: 4 }
  },
  THREE_ACT_MINISTRY_FILM: {
    id: 'THREE_ACT_MINISTRY_FILM',
    name: '3막 시네마틱 완급 연출 (그리드→필름→엔딩)',
    lutMode: 2,
    filmGrain: 12,
    vignette: 30,
    threeActFilm: true,
    gridOpener: { rows: 2, cols: 2, pattern: 'wave', stagger: 0.16, entranceFx: 'punch_in', globalPushIn: true },
    cutPaceSec: 2.2,
    transitions: ['filmBurn', 'dissolveCross', 'zoomBlur'],
    bgmDuckingDb: -20,
    baseColor: { lift: 1, gamma: 105, gain: 105, saturation: 108, temperature: 5800, tint: 2 }
  },
  // 하위 호환 프리셋 키 유지
  HOLY_CINEMATIC: {
    id: 'HOLY_CINEMATIC',
    name: '시네마틱 와이드 룩 (Teal & Orange)',
    lutMode: 1,
    filmGrain: 12,
    vignette: 34,
    cutPaceSec: 2.2,
    transitions: ['filmBurn', 'dissolveCross', 'zoomBlur'],
    bgmDuckingDb: -20,
    baseColor: { lift: -5, gamma: 108, gain: 114, saturation: 118, temperature: 6000, tint: 2 }
  },
  DARK_KNIGHT_TRAILER: {
    id: 'DARK_KNIGHT_TRAILER',
    name: '하이 콘트라스트 다이내믹 컷',
    lutMode: 4,
    filmGrain: 18,
    vignette: 44,
    fastBeat: true,
    cutPaceSec: 1.4,
    transitions: ['zoomBlur', 'filmBurn'],
    bgmDuckingDb: -22,
    baseColor: { lift: -10, gamma: 98, gain: 122, saturation: 92, temperature: 6600, tint: -2 }
  },
  VIRAL_REELS_PRO: {
    id: 'VIRAL_REELS_PRO',
    name: '원클릭 순차 그리드 & 비트 컷 릴스',
    lutMode: 1,
    filmGrain: 8,
    vignette: 22,
    gridOpener: { rows: 2, cols: 2, pattern: 'wave', stagger: 0.16, entranceFx: 'punch_in', globalPushIn: true },
    cutPaceSec: 1.5,
    transitions: ['zoomBlur', 'filmBurn', 'dissolveCross'],
    bgmDuckingDb: -18,
    baseColor: { lift: -2, gamma: 105, gain: 112, saturation: 120, temperature: 6200, tint: 2 }
  },
  A24_SANCTUARY_DOCU: {
    id: 'A24_SANCTUARY_DOCU',
    name: '35mm 필름 다큐멘터리',
    lutMode: 2,
    filmGrain: 16,
    vignette: 30,
    filmicVlog: true,
    cutPaceSec: 2.6,
    transitions: ['dissolveCross'],
    bgmDuckingDb: -16,
    baseColor: { lift: 3, gamma: 107, gain: 103, saturation: 106, temperature: 5500, tint: 4 }
  }
};

// =====================================================================
// 3. 깔끔한 전환 사운드 FX 합성기 (Whoosh · Soft Sub Impact · Riser)
// =====================================================================
class ReelsSfxSynthesizer {
  static getCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    return new AC({ sampleRate: 48000 });
  }

  static createCinematicWhoosh() {
    try {
      const ctx = this.getCtx();
      const dur = 0.5;
      const buffer = ctx.createBuffer(2, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const L = buffer.getChannelData(0);
      const R = buffer.getChannelData(1);
      let lp = 0;
      for (let i = 0; i < buffer.length; i++) {
        const t = i / ctx.sampleRate;
        const env = Math.pow(Math.sin((t / dur) * Math.PI), 2.2);
        const w = Math.random() * 2 - 1;
        lp = lp * 0.72 + w * 0.28;
        const pan = t / dur;
        L[i] = lp * env * (1 - pan) * 0.7;
        R[i] = lp * env * pan * 0.7;
      }
      return this.toBlobUrl(buffer);
    } catch (_) { return ''; }
  }

  static createSoftSubImpact() {
    try {
      const ctx = this.getCtx();
      const dur = 1.1;
      const buffer = ctx.createBuffer(2, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const L = buffer.getChannelData(0);
      const R = buffer.getChannelData(1);
      for (let i = 0; i < buffer.length; i++) {
        const t = i / ctx.sampleRate;
        const freq = 62 * Math.exp(-t * 3.2) + 24;
        const env = Math.exp(-t * 2.4) * (1 - Math.exp(-t * 80));
        const s = Math.tanh(Math.sin(2 * Math.PI * freq * t) * 1.6) * env * 0.8;
        L[i] = s;
        R[i] = s;
      }
      return this.toBlobUrl(buffer);
    } catch (_) { return ''; }
  }

  static toBlobUrl(abuffer) {
    const chs = abuffer.numberOfChannels;
    const len = abuffer.length * chs * 2 + 44;
    const out = new DataView(new ArrayBuffer(len));
    let offset = 0, pos = 0;
    const s16 = (v) => { out.setUint16(pos, v, true); pos += 2; };
    const s32 = (v) => { out.setUint32(pos, v, true); pos += 4; };
    s32(0x46464952); s32(len - 8); s32(0x45564157); s32(0x20746d66);
    s16(16); s16(1); s16(chs); s32(abuffer.sampleRate);
    s32(abuffer.sampleRate * 2 * chs); s16(chs * 2); s16(16);
    s32(0x61746164); s32(len - pos - 4);
    const arrs = Array.from({ length: chs }, (_, i) => abuffer.getChannelData(i));
    while (offset < abuffer.length) {
      for (let i = 0; i < chs; i++) {
        const v = Math.max(-1, Math.min(1, arrs[i][offset]));
        out.setInt16(pos, v < 0 ? v * 32768 : v * 32767, true);
        pos += 2;
      }
      offset++;
    }
    return URL.createObjectURL(new Blob([out.buffer], { type: 'audio/wav' }));
  }
}

// =====================================================================
// 4. 프로 카메라 모션 키프레임 생성기 (펀치 줌 · 켄번즈 · 브리딩 · 휩 슬라이드)
// =====================================================================
class CameraMotionChoreographer {
  static generateMotionKeyframes(motionType, duration) {
    if (motionType === 'punchIn') {
      return {
        scale: [
          { time: 0, value: 118, curve: CURVE_PRESETS.SPEED_RAMP_FAST_OUT },
          { time: Math.min(0.32, duration * 0.3), value: 105, curve: CURVE_PRESETS.DAVINCI_DYNAMIC },
          { time: duration, value: 100, curve: CURVE_PRESETS.EASE_IN_OUT }
        ],
        positionY: [
          { time: 0, value: -10, curve: CURVE_PRESETS.EASE_IN_OUT },
          { time: duration, value: 0, curve: CURVE_PRESETS.LINEAR }
        ]
      };
    }
    if (motionType === 'pushSlow') {
      return {
        scale: [
          { time: 0, value: 100, curve: CURVE_PRESETS.DAVINCI_DYNAMIC },
          { time: duration, value: 110, curve: CURVE_PRESETS.DAVINCI_DYNAMIC }
        ],
        positionY: [
          { time: 0, value: 0, curve: CURVE_PRESETS.LINEAR },
          { time: duration, value: -8, curve: CURVE_PRESETS.LINEAR }
        ]
      };
    }
    if (motionType === 'pullOut') {
      return {
        scale: [
          { time: 0, value: 112, curve: CURVE_PRESETS.EASE_IN_OUT },
          { time: duration, value: 100, curve: CURVE_PRESETS.EASE_IN_OUT }
        ]
      };
    }
    if (motionType === 'panDrift') {
      return {
        scale: [
          { time: 0, value: 106, curve: CURVE_PRESETS.EASE_IN_OUT },
          { time: duration, value: 110, curve: CURVE_PRESETS.EASE_IN_OUT }
        ],
        positionX: [
          { time: 0, value: -12, curve: CURVE_PRESETS.EASE_IN_OUT },
          { time: duration, value: 12, curve: CURVE_PRESETS.EASE_IN_OUT }
        ]
      };
    }
    // subtle breathing
    return {
      scale: [
        { time: 0, value: 102, curve: CURVE_PRESETS.EASE_IN_OUT },
        { time: duration, value: 106, curve: CURVE_PRESETS.EASE_IN_OUT }
      ]
    };
  }
}

// =====================================================================
// 5. 메인 릴스 오토-디렉터 엔진 (무자막 순수 영상 기본 · 사용자 BGM 보존 · 순차 그리드)
// =====================================================================
export class BlockbusterDirectorEngine {
  static async directBlockbusterReels(options = {}) {
    const {
      stylePreset = 'SEQ_GRID_3X3',
      sourceMode = 'none', // 'none' (기본·자막 없음!) | 'custom' | 'qt' | 'sermon' | 'cell'
      targetDate = '',
      scriptureQuery = '',
      customHookTitle = '',
      includeSfx = true,
      onProgress = () => {}
    } = options;

    const store = useNLEStore.getState();
    const allClips = Object.values(store.entities?.clips || {});
    const mediaPool = store.mediaPool || [];

    const visualClips = allClips.filter((c) => c.type === 'video' || c.type === 'image');
    const visualPool = visualClips.length > 0 ? visualClips : mediaPool.filter((m) => m.type === 'video' || m.type === 'image');
    if (visualPool.length === 0) {
      throw new Error('편집할 영상이나 사진을 미디어 풀에 최소 1개 이상 등록해 주세요.');
    }

    onProgress(15, '1/4. 미디어 클립 분석 및 리듬 컷 구성...');

    const style = BLOCKBUSTER_STYLES[stylePreset] || BLOCKBUSTER_STYLES.SEQ_GRID_3X3;
    const context = MinistryContextExtractor.scanSpiritualAssets(targetDate, sourceMode);

    // 기존 사용자가 올린 오디오(A1/A2 BGM·보이스)는 삭제하지 않고 100% 보존!
    const preservedAudioClips = allClips.filter(
      (c) => c.type === 'audio' && c.trackId !== 'A3' && !String(c.id || '').startsWith('sfx_')
    );

    const nextTracks = { ...(store.entities?.tracks || {}) };
    const nextClips = {};
    ['V1', 'V2', 'T1', 'T2', 'A1', 'A2', 'A3'].forEach((tId) => {
      nextTracks[tId] = {
        id: tId,
        name: tId,
        type: tId.startsWith('V') ? 'video' : tId.startsWith('T') ? 'text' : 'audio',
        clipIds: []
      };
    });

    preservedAudioClips.forEach((ac) => {
      const tId = ac.trackId === 'A1' ? 'A1' : 'A2';
      nextClips[ac.id] = { ...ac, trackId: tId };
      nextTracks[tId].clipIds.push(ac.id);
    });

    // 클립 시퀀스 편성 (1개 영상이면 4구간 하이라이트 컷, 여러 장이면 리듬 순차 컷)
    const sorted = [...visualPool].sort((a, b) => (a.start || 0) - (b.start || 0));
    const basePace = style.cutPaceSec || 1.8;
    const ts = Date.now();
    let orchestrated = [];

    if (sorted.length === 1 && sorted[0].type === 'video') {
      const src = sorted[0];
      const totalV = Math.max(8, src.duration || 8);
      const step = totalV / 4;
      orchestrated = [0, 1, 2, 3].map((idx) => ({
        ...src,
        id: `reel_seg_${ts}_${idx}`,
        inPoint: Number((idx * step * 0.85).toFixed(2)),
        mediaOffset: Number((idx * step * 0.85).toFixed(2)),
        duration: Number((idx === 0 ? Math.max(2.0, basePace) : basePace).toFixed(2)),
        role: idx === 0 ? 'opener' : idx === 3 ? 'outro' : 'body'
      }));
    } else {
      // 순차 그리드 오프너가 있는 스타일이면, 1번에 그리드 오프너를 배치하고 뒤이어 개별 컷 풀스크린 전개!
      const hasGridOpener = Boolean(style.gridOpener || style.splitOpener);
      if (hasGridOpener && sorted.length >= 2) {
        const gRows = style.gridOpener
          ? (sorted.length >= 6 && style.gridOpener.rows === 3 ? 3 : 2)
          : 1;
        const gCols = style.gridOpener
          ? (sorted.length >= 6 && style.gridOpener.cols === 3 ? 3 : 2)
          : Math.min(4, Math.max(2, sorted.length));
        const cellsCount = gRows * gCols;
        const stagger = style.gridOpener?.stagger || 0.16;
        const openerDur = Number(Math.max(2.2, Math.min(3.6, cellsCount * stagger + 1.0)).toFixed(2));

        orchestrated.push({
          ...sorted[0],
          id: `reel_grid_opener_${ts}`,
          name: `${gRows}×${gCols} 순차 그리드 오프너`,
          duration: openerDur,
          role: 'gridOpener',
          gridSpec: { rows: gRows, cols: gCols, stagger }
        });
      }

      sorted.forEach((c, idx) => {
        const dur = style.fastBeat
          ? Number((idx % 2 === 0 ? 1.15 : 1.45).toFixed(2))
          : Number(Math.min(c.type === 'video' ? Math.max(1.6, c.duration || basePace) : basePace, basePace + 0.6).toFixed(2));
        orchestrated.push({
          ...c,
          id: `reel_cut_${ts}_${idx}`,
          duration: dur,
          role: idx === sorted.length - 1 ? 'outro' : 'body'
        });
      });
    }

    onProgress(45, '2/4. 순차 그리드 · 모션 키프레임 · 35mm 필름 컬러 적용...');

    const motionCycle = style.filmicVlog
      ? ['pushSlow', 'panDrift', 'pullOut', 'pushSlow']
      : ['punchIn', 'pushSlow', 'panDrift', 'pullOut'];

    let timeCursor = 0;
    orchestrated.forEach((clip, idx) => {
      const dur = clip.duration || basePace;
      const transList = style.transitions || ['dissolveCross'];
      const transType = idx === 0 ? 'fade' : transList[idx % transList.length];
      const motionType = clip.role === 'gridOpener' ? 'breathing' : clip.role === 'outro' ? 'pullOut' : motionCycle[idx % motionCycle.length];

      let gridConfig = { mode: 'single', rows: 1, cols: 1, gap: 0 };
      if (clip.role === 'gridOpener' && clip.gridSpec) {
        const { rows, cols, stagger } = clip.gridSpec;
        const totalCells = rows * cols;
        const cellMedia = {};
        for (let ci = 0; ci < totalCells; ci++) {
          cellMedia[ci] = sorted[ci % sorted.length].url;
        }
        gridConfig = {
          mode: 'matrix',
          rows,
          cols,
          topologyPreset: rows === 3 && cols === 3 ? '3x3_hollywood' : rows === 2 && cols === 2 ? '2x2_quad' : 'split_editorial',
          gap: 4,
          outerMargin: 6,
          cellRadius: 8,
          borderWidth: 0,
          borderColor: '#FFFFFF',
          canvasBgColor: '#050608',
          sequentialPlay: Boolean(style.gridOpener),
          sequencePattern: style.gridOpener?.pattern || 'wave',
          staggerDelay: stagger,
          motionDuration: 0.38,
          entranceFx: style.gridOpener?.entranceFx || 'punch_in',
          dimInactiveSlots: false,
          globalPushIn: Boolean(style.gridOpener?.globalPushIn ?? true),
          globalPushSpeed: 6,
          cellMedia
        };
      }

      nextClips[clip.id] = {
        ...clip,
        start: Number(timeCursor.toFixed(2)),
        duration: dur,
        trackId: 'V1',
        scaling: 'fill',
        scale: 100,
        positionX: 0,
        positionY: 0,
        opacity: 100,
        gridConfig,
        filterPreset: style.filmicVlog ? 'warmGrace' : 'tealAndOrange',
        lutMode: style.lutMode,
        filmGrain: style.filmGrain,
        vignette: style.vignette,
        filmic: {
          stock: style.filmicVlog || style.threeActFilm ? 'kodak_portra' : 'arri_alexa',
          lutMix: 72,
          halationStrength: style.filmicVlog ? 22 : 12,
          grainAmount: style.filmGrain,
          grainSize: 1.0
        },
        optics: {
          vignetteAmount: style.vignette,
          vignetteFeather: 68
        },
        color: { ...style.baseColor },
        keyframes: CameraMotionChoreographer.generateMotionKeyframes(motionType, dur),
        transform: { x: 0, y: 0, scale: 100, rotate: 0, borderRadius: 0 },
        transition: transType,
        transitionDuration: style.fastBeat ? 0.24 : 0.35
      };

      nextTracks['V1'].clipIds.push(clip.id);
      timeCursor += dur;
    });

    onProgress(72, '3/4. 선택형 미니멀 타이틀 & 전환 사운드 FX 동기화...');

    // ★ 자막은 사용자가 명시적으로 선택한 경우(sourceMode !== 'none' 또는 customHookTitle 입력)에만 초절제 스타일로 생성!
    const wantedCustomTitle = String(customHookTitle || '').trim();
    const shouldAddText = sourceMode !== 'none' || Boolean(wantedCustomTitle);

    if (shouldAddText) {
      const heroText = wantedCustomTitle || context.hookTitle;
      if (heroText) {
        const hookId = `reel_title_${ts}`;
        const hookDur = Number(Math.min(2.4, Math.max(1.5, (orchestrated[0]?.duration || 2.2) - 0.1)).toFixed(2));
        nextClips[hookId] = {
          id: hookId,
          type: 'text',
          content: heroText,
          start: 0.15,
          duration: hookDur,
          trackId: 'T2',
          style: {
            fontSize: 18,
            preset: 'magazine-serif',
            badgeText: context.subSlug || '',
            bottomCaption: context.badgeText || '',
            fontFamily: 'MaruBuri, serif',
            color: '#FFFDF8',
            strokeWidth: 0,
            align: 'center',
            lineHeight: 1.25
          },
          transform: { x: 0, y: 0, scale: 100, rotate: 0 },
          opacity: 100,
          animation: 'softRise',
          animationOut: 'fade'
        };
        nextTracks['T2'].clipIds.push(hookId);
      }

      if (sourceMode !== 'none' && sourceMode !== 'custom') {
        let captionBody = context.narrativeBody || '';
        const qTarget = scriptureQuery?.trim() || context.scriptureQuery;
        if (!captionBody && qTarget) {
          try {
            const fetched = await checkAndFetchScripture(qTarget, { formatReels: false });
            if (fetched) captionBody = fetched;
          } catch (_) {}
        }

        const cleanedBody = String(captionBody || '')
          .replace(/\[[^\]]+\]/g, ' ')
          .replace(/\d+절\.?/g, ' ')
          .replace(/["“”\n]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        if (cleanedBody) {
          // 1줄 최대 18자 미니멀 청킹 (절대 화면을 덮지 않음!)
          const words = cleanedBody.split(' ').filter(Boolean);
          const chunks = [];
          let cur = '';
          for (const w of words) {
            if ((cur + ' ' + w).trim().length <= 18) cur = (cur + ' ' + w).trim();
            else {
              if (cur) chunks.push(cur);
              cur = w;
            }
          }
          if (cur) chunks.push(cur);

          const startOffset = heroText ? 2.4 : 0.4;
          const avail = Math.max(1.5, timeCursor - startOffset - 0.2);
          const capped = chunks.slice(0, Math.max(1, Math.min(4, Math.floor(avail / 1.8))));
          const segDur = Number((avail / Math.max(1, capped.length)).toFixed(2));
          let subCur = startOffset;

          capped.forEach((chunkText, cIdx) => {
            const cId = `reel_sub_${ts}_${cIdx}`;
            const dur = Number(Math.max(1.0, segDur).toFixed(2));
            nextClips[cId] = {
              id: cId,
              type: 'text',
              content: chunkText,
              start: Number(subCur.toFixed(2)),
              duration: dur,
              trackId: 'T1',
              _wordTokens: OpenCapReelsEngine.generateWordTokensFromSentence(chunkText, subCur, dur),
              style: {
                fontSize: 14.5,
                preset: 'frosted-pill',
                fontFamily: 'Pretendard, sans-serif',
                color: '#FFFFFF',
                strokeWidth: 0,
                align: 'center',
                lineHeight: 1.35
              },
              transform: { x: 0, y: 155, scale: 100, rotate: 0 },
              opacity: 100,
              animation: 'fade',
              animationOut: 'fade'
            };
            nextTracks['T1'].clipIds.push(cId);
            subCur += dur;
          });
        }
      }
    }

    // 4. 절제된 전환 SFX (옵션 ON 시)
    if (includeSfx && orchestrated.length >= 2) {
      const whooshUrl = ReelsSfxSynthesizer.createCinematicWhoosh();
      const impactUrl = ReelsSfxSynthesizer.createSoftSubImpact();
      const firstCutTime = nextClips[orchestrated[1].id]?.start || 2.0;

      if (whooshUrl && firstCutTime >= 0.4) {
        const wId = `sfx_whoosh_${ts}`;
        nextClips[wId] = {
          id: wId,
          type: 'audio',
          name: 'Transition Whoosh',
          url: whooshUrl,
          start: Number(Math.max(0, firstCutTime - 0.28).toFixed(2)),
          duration: 0.5,
          volume: 65,
          trackId: 'A3'
        };
        nextTracks['A3'].clipIds.push(wId);
      }

      if (impactUrl && orchestrated.length >= 3) {
        const midIdx = Math.floor(orchestrated.length / 2);
        const midStart = nextClips[orchestrated[midIdx].id]?.start || firstCutTime;
        const iId = `sfx_impact_${ts}`;
        nextClips[iId] = {
          id: iId,
          type: 'audio',
          name: 'Soft Sub Impact',
          url: impactUrl,
          start: Number(midStart.toFixed(2)),
          duration: 1.1,
          volume: 72,
          trackId: 'A3'
        };
        nextTracks['A3'].clipIds.push(iId);
      }
    }

    onProgress(95, '4/4. 타임라인 커밋 및 0초 프리뷰 재생...');

    if (typeof audioDSP?.setDucking === 'function') {
      audioDSP.setDucking(true, 'A2', style.bgmDuckingDb);
    }

    useNLEStore.setState({
      entities: {
        ...store.entities,
        tracks: nextTracks,
        clips: nextClips
      },
      projectDuration: Math.max(3.5, Number(timeCursor.toFixed(1))),
      playhead: 0,
      isPlaying: true
    });

    onProgress(100, `[${style.name}] 릴스 시퀀스 완성!`);
    return {
      totalDuration: timeCursor,
      clipsCount: orchestrated.length,
      style: style.name,
      badge: style.name,
      hook: wantedCustomTitle || ''
    };
  }
}
