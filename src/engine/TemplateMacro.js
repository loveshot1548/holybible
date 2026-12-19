// src/engine/TemplateMacro.js (v2.0 — Real Reels Sequence Templates · Zero Forced Clutter)
import { BlockbusterDirectorEngine } from './BlockbusterDirector';

export const REELS_TEMPLATES = [
  { id: 'seq_grid_3x3', label: '3×3 순차 그리드', stylePreset: 'SEQ_GRID_3X3' },
  { id: 'seq_grid_2x2', label: '2×2 쿼드 팝인', stylePreset: 'SEQ_GRID_2X2' },
  { id: 'split_cinema', label: '스플릿 에디토리얼', stylePreset: 'SPLIT_EDITORIAL_4' },
  { id: 'beat_fast_cut', label: '비트 패스트 컷', stylePreset: 'DYNAMIC_BEAT_CUT' },
  { id: 'film_35mm', label: '35mm 필름 브이로그', stylePreset: 'FILM_VLOG_35MM' }
];

const LEGACY_TO_STYLE = {
  seq_grid_3x3: 'SEQ_GRID_3X3',
  seq_grid_2x2: 'SEQ_GRID_2X2',
  split_cinema: 'SPLIT_EDITORIAL_4',
  beat_fast_cut: 'DYNAMIC_BEAT_CUT',
  film_35mm: 'FILM_VLOG_35MM',
  grace_worship: 'FILM_VLOG_35MM',
  reels_dynamic: 'SEQ_GRID_3X3',
  bible_quote: 'THREE_ACT_MINISTRY_FILM'
};

/**
 * 1-클릭 프로 릴스 템플릿 매크로 (기존 미디어 풀 전체 활용 · 강제 자막 0%)
 */
export const applyGraceTemplate = async (mediaOrTemplate, optionalTemplateKey = 'seq_grid_3x3') => {
  const key = typeof mediaOrTemplate === 'string' ? mediaOrTemplate : (optionalTemplateKey || 'seq_grid_3x3');
  const stylePreset = LEGACY_TO_STYLE[key] || 'SEQ_GRID_3X3';

  try {
    await BlockbusterDirectorEngine.directBlockbusterReels({
      stylePreset,
      sourceMode: 'none',
      includeSfx: true
    });
  } catch (err) {
    console.warn('[TemplateMacro] 템플릿 적용 안내:', err?.message || err);
  }
};
