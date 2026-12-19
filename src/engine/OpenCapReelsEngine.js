// src/engine/OpenCapReelsEngine.js (v2.0 — Auto Silence Jump-Cut + 9:16 Safe-Zone Minimal Reels Captions)
import { useNLEStore } from '../store/useNLEStore';

export const VIRAL_CAPTION_STYLES = {
  MINIMAL_CLEAN: {
    id: 'MINIMAL_CLEAN',
    name: '인스타 클린 1줄 (기본 추천)',
    fontFamily: 'Pretendard, "Apple SD Gothic Neo", sans-serif',
    activeColor: '#FFFFFF',
    inactiveColor: 'rgba(255,255,255,0.82)',
    strokeColor: 'transparent',
    strokeWidth: 0,
    activeScale: 1.0,
    boxBg: 'transparent',
    hasGlow: false
  },
  FROSTED_PILL: {
    id: 'FROSTED_PILL',
    name: '글래스 캡션 바 (브이로그·행사)',
    fontFamily: 'Pretendard, sans-serif',
    activeColor: '#FFFFFF',
    inactiveColor: 'rgba(255,255,255,0.75)',
    strokeColor: 'transparent',
    strokeWidth: 0,
    activeScale: 1.02,
    boxBg: 'rgba(10, 12, 18, 0.58)',
    hasGlow: false
  },
  CINEMA_SERIF: {
    id: 'CINEMA_SERIF',
    name: '영화 자막 세리프 (감성 릴스)',
    fontFamily: 'MaruBuri, Georgia, serif',
    activeColor: '#FFFDF8',
    inactiveColor: 'rgba(255,253,248,0.8)',
    strokeColor: 'transparent',
    strokeWidth: 0,
    activeScale: 1.0,
    boxBg: 'transparent',
    hasGlow: false
  },
  KINETIC_ACCENT: {
    id: 'KINETIC_ACCENT',
    name: '미니멀 워드 포인트 (깔끔한 강조)',
    fontFamily: 'Pretendard, sans-serif',
    activeColor: '#00E5FF',
    inactiveColor: '#FFFFFF',
    strokeColor: 'transparent',
    strokeWidth: 0,
    activeScale: 1.08,
    boxBg: 'transparent',
    hasGlow: false
  },
  // 하위 호환 별칭 (기존 프로젝트 깨짐 방지 — 촌스러운 두꺼운 검정 테두리 제거!)
  HORMOZI_NEON: {
    id: 'HORMOZI_NEON',
    name: '포인트 옐로우 (클린 섀도우)',
    fontFamily: 'Pretendard, sans-serif',
    activeColor: '#FDE047',
    inactiveColor: '#FFFFFF',
    strokeColor: 'transparent',
    strokeWidth: 0,
    activeScale: 1.08,
    boxBg: 'transparent',
    hasGlow: false
  },
  CYBERPUNK_CYAN: {
    id: 'CYBERPUNK_CYAN',
    name: '시안 포인트 캡션',
    fontFamily: 'Pretendard, sans-serif',
    activeColor: '#00E5FF',
    inactiveColor: '#F1F5F9',
    strokeColor: 'transparent',
    strokeWidth: 0,
    activeScale: 1.06,
    boxBg: 'rgba(10, 14, 22, 0.56)',
    hasGlow: false
  },
  MINIMAL_BOX: {
    id: 'MINIMAL_BOX',
    name: '클린 화이트 필',
    fontFamily: 'Pretendard, sans-serif',
    activeColor: '#0F172A',
    inactiveColor: 'rgba(15,23,42,0.65)',
    strokeColor: 'transparent',
    strokeWidth: 0,
    activeScale: 1.02,
    boxBg: 'rgba(255,255,255,0.92)',
    hasGlow: false
  },
  SERMON_HOLY_GOLD: {
    id: 'SERMON_HOLY_GOLD',
    name: '에디토리얼 골드 세리프',
    fontFamily: 'MaruBuri, serif',
    activeColor: '#FDE68A',
    inactiveColor: '#FFFFFF',
    strokeColor: 'transparent',
    strokeWidth: 0,
    activeScale: 1.04,
    boxBg: 'rgba(12, 16, 26, 0.62)',
    hasGlow: false
  }
};

export class OpenCapReelsEngine {
  /**
   * 1. 단어 단위(Word-by-Word) 토큰 자동 생성 (이모지 강제 삽입 제거 -> 깔끔한 릴스 유지)
   */
  static generateWordTokensFromSentence(sentence, startSec, durationSec) {
    if (!sentence || typeof sentence !== 'string') return [];
    const rawWords = sentence.trim().split(/\s+/).filter(Boolean);
    if (rawWords.length === 0) return [];

    const wordDuration = Math.max(0.12, durationSec / rawWords.length);
    return rawWords.map((wordText, idx) => ({
      id: `token_${idx}`,
      word: wordText,
      start: Number((startSec + idx * wordDuration).toFixed(2)),
      end: Number((startSec + (idx + 1) * wordDuration).toFixed(2)),
      emoji: null,
      emphasis: wordText.length >= 4
    }));
  }

  /**
   * 2. 무음 구간 자동 탐지 + 타임라인 실제 분할 & 리플 삭제(Ripple Delete)
   */
  static async autoCutSilenceFromClip(clipId, options = {}) {
    const {
      threshold = 0.032,
      minSilenceSec = 0.28,
      padSec = 0.06
    } = options;

    const state = useNLEStore.getState();
    const clip = state.entities?.clips?.[clipId];
    if (!clip || !clip.url) return { silencesRemoved: 0, newClipCount: 0, savedSeconds: 0 };

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const response = await fetch(clip.url);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

      const rawData = audioBuffer.getChannelData(0);
      const sampleRate = audioBuffer.sampleRate;
      const minSilenceSamples = Math.floor(sampleRate * minSilenceSec);

      const clipIn = clip.inPoint || clip.mediaOffset || 0;
      const clipDur = clip.duration || audioBuffer.duration;
      const startSample = Math.max(0, Math.floor(clipIn * sampleRate));
      const endSample = Math.min(rawData.length, Math.floor((clipIn + clipDur) * sampleRate));

      const silences = [];
      let silenceStart = null;

      for (let i = startSample; i < endSample; i += 256) {
        let rms = 0;
        const limit = Math.min(i + 256, endSample);
        for (let j = i; j < limit; j++) rms += rawData[j] * rawData[j];
        rms = Math.sqrt(rms / Math.max(1, limit - i));

        if (rms < threshold) {
          if (silenceStart === null) silenceStart = i;
        } else {
          if (silenceStart !== null && i - silenceStart >= minSilenceSamples) {
            const sStart = (silenceStart - startSample) / sampleRate + padSec;
            const sEnd = (i - startSample) / sampleRate - padSec;
            if (sEnd - sStart > 0.08) silences.push({ start: sStart, end: sEnd });
          }
          silenceStart = null;
        }
      }

      await audioCtx.close();

      if (silences.length === 0) return { silencesRemoved: 0, newClipCount: 1, savedSeconds: 0 };

      const activeSegments = [];
      let cursor = 0;
      silences.forEach((s) => {
        if (s.start > cursor + 0.15) activeSegments.push({ offset: cursor, duration: s.start - cursor });
        cursor = Math.max(cursor, s.end);
      });
      if (clipDur - cursor > 0.15) activeSegments.push({ offset: cursor, duration: clipDur - cursor });
      if (activeSegments.length === 0) return { silencesRemoved: 0, newClipCount: 1, savedSeconds: 0 };

      if (typeof state.recordHistory === 'function') state.recordHistory();

      const nextTracks = JSON.parse(JSON.stringify(state.entities.tracks));
      const nextClips = JSON.parse(JSON.stringify(state.entities.clips));
      const trackId = clip.trackId || 'V1';
      const track = nextTracks[trackId];

      if (track && Array.isArray(track.clipIds)) {
        const origStart = clip.start || 0;
        const newIds = [];
        let timelineCursor = origStart;

        activeSegments.forEach((seg, idx) => {
          const segId = `clip_jump_${Date.now()}_${idx}`;
          const segDur = Number(seg.duration.toFixed(2));
          const segIn = Number((clipIn + seg.offset).toFixed(2));

          nextClips[segId] = {
            ...clip,
            id: segId,
            start: Number(timelineCursor.toFixed(2)),
            duration: segDur,
            inPoint: segIn,
            mediaOffset: segIn
          };
          newIds.push(segId);
          timelineCursor += segDur;
        });

        const savedSeconds = Number(Math.max(0, clipDur - (timelineCursor - origStart)).toFixed(2));

        delete nextClips[clipId];
        const idxInTrack = track.clipIds.indexOf(clipId);
        if (idxInTrack !== -1) track.clipIds.splice(idxInTrack, 1, ...newIds);
        else track.clipIds.push(...newIds);

        track.clipIds.forEach((cId) => {
          if (newIds.includes(cId)) return;
          const other = nextClips[cId];
          if (other && (other.start || 0) >= origStart + clipDur - 0.05) {
            other.start = Math.max(0, Number(((other.start || 0) - savedSeconds).toFixed(2)));
          }
        });

        let maxEnd = 6;
        Object.values(nextClips).forEach((c) => {
          const end = (c.start || 0) + (c.duration || 0);
          if (end > maxEnd) maxEnd = end;
        });

        useNLEStore.setState({
          entities: { ...state.entities, tracks: nextTracks, clips: nextClips },
          projectDuration: Math.max(6, Math.ceil(maxEnd)),
          selectedClipId: newIds[0] || null
        });

        return { silencesRemoved: silences.length, newClipCount: newIds.length, savedSeconds };
      }

      return { silencesRemoved: 0, newClipCount: 1, savedSeconds: 0 };
    } catch (e) {
      console.warn('[OpenCapReelsEngine] 무음 컷팅 실패:', e);
      return { silencesRemoved: 0, newClipCount: 1, savedSeconds: 0 };
    }
  }

  /**
   * 3. 3.6초 주기 다이내믹 펀치 줌 계산기
   */
  static calculateDynamicPunchZoom(currentTime) {
    const cycleSec = 3.6;
    const cycleIndex = Math.floor(currentTime / cycleSec);
    if (cycleIndex % 2 === 0) return { scale: 1.0, offsetX: 0, offsetY: 0 };
    return { scale: 1.12, offsetX: 0, offsetY: -18 };
  }

  /**
   * 4. 텍스트 모션 실시간 계산기 (부드러운 이징 · 팝스프링 · 타이프라이터 · 라이즈인)
   */
  static computeTextMotionState(clip, playhead) {
    const anim = clip.animation || 'fade';
    const animOut = clip.animationOut || 'fade';
    const start = clip.start || 0;
    const dur = Math.max(0.2, clip.duration || 3.0);
    const inDur = Math.max(0.15, Math.min(dur * 0.75, clip.animationDuration ?? 0.38));
    const localT = Math.max(0, playhead - start);
    const timeLeft = Math.max(0, start + dur - playhead);
    const p = Math.min(1, localT / inDur);
    const easeOut = 1 - Math.pow(1 - p, 3);

    let opacity = (clip.opacity ?? 100) / 100;
    let scaleMult = 1;
    let offsetY = 0;
    let clipRightRatio = 0;
    let clipBottomRatio = 0;
    let blurPx = 0;

    if (anim === 'typewriter') {
      const typeDur = Math.max(0.35, Math.min(dur * 0.65, clip.animationDuration ?? 0.75));
      clipRightRatio = Math.max(0, 1 - Math.min(1, localT / typeDur));
    } else if (anim === 'popSpring' || anim === 'popIn') {
      if (p < 0.7) {
        const sp = p / 0.7;
        scaleMult = 0.88 + (1 - Math.pow(1 - sp, 3)) * 0.16;
      } else {
        const sp = (p - 0.7) / 0.3;
        scaleMult = 1.04 - 0.04 * sp;
      }
      opacity *= Math.min(1, p * 3.2);
    } else if (anim === 'neonFlicker') {
      const flickerDur = Math.max(0.35, Math.min(dur * 0.5, clip.animationDuration ?? 0.45));
      if (localT < flickerDur) {
        const fp = localT / flickerDur;
        if (fp < 0.2) opacity *= 0.15;
        else if (fp < 0.4) opacity *= 0.95;
        else if (fp < 0.6) opacity *= 0.35;
      }
    } else if (anim === 'softRise') {
      const riseDur = Math.max(0.35, Math.min(dur * 0.6, clip.animationDuration ?? 0.65));
      const rp = Math.min(1, localT / riseDur);
      const re = 1 - Math.pow(1 - rp, 3);
      clipBottomRatio = Math.max(0, 1 - re);
      offsetY += (1 - re) * 14;
      opacity *= Math.min(1, re * 1.25);
    } else if (anim === 'blurReveal') {
      opacity *= easeOut;
      blurPx = (1 - easeOut) * 8;
    } else if (anim === 'slideUp') {
      opacity *= easeOut;
      offsetY += (1 - easeOut) * 16;
    } else if (anim === 'fade') {
      opacity *= easeOut;
    }

    const outDur = 0.24;
    if (animOut !== 'none' && timeLeft < outDur && dur > outDur * 2) {
      const op = Math.max(0, timeLeft / outDur);
      opacity *= op;
      if (animOut === 'slideDown') offsetY += (1 - op) * 12;
    }

    return { opacity: Math.max(0, Math.min(1, opacity)), scaleMult, offsetY, clipRightRatio, clipBottomRatio, blurPx };
  }

  /**
   * 한글 문자 단위 + 공백 안전 줄바꿈 (긴 한국어 단어 넘침/잘림 원천 차단)
   */
  static wrapCanvasLines(ctx, text, maxWidth) {
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    paragraphs.forEach((para) => {
      const clean = para.trim();
      if (!clean) return;
      let cur = '';
      for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        const test = cur + ch;
        if (ctx.measureText(test).width > maxWidth && cur.length > 0) {
          lines.push(cur.trim());
          cur = ch === ' ' ? '' : ch;
        } else {
          cur = test;
        }
      }
      if (cur.trim()) lines.push(cur.trim());
    });
    return lines.length > 0 ? lines : [''];
  }

  /**
   * 5. 9:16 인스타 세이프존 클램핑 + 클린 에디토리얼 릴스 자막 렌더러
   *    - 상단 16% / 하단 20% / 좌우 10% 세이프존 강제 보호 (화면 밖 잘림·화면 덮임 0%!)
   */
  static renderKineticReelsCaptions(ctx, canvasWidth, canvasHeight, currentPlayhead, captionClips) {
    if (!captionClips || captionClips.length === 0) return;

    const activeClips = captionClips
      .filter((c) => c && c.content && currentPlayhead >= (c.start || 0) - 0.001 && currentPlayhead < (c.start || 0) + (c.duration || 3.5))
      .sort((a, b) => (parseInt((a.trackId || 'T1').slice(1), 10) || 1) - (parseInt((b.trackId || 'T1').slice(1), 10) || 1));

    if (activeClips.length === 0) return;

    const uiScale = canvasWidth / 360;
    const safeMaxW = canvasWidth * 0.80;
    const safeTopY = canvasHeight * 0.16;
    const safeBottomY = canvasHeight * 0.80;

    for (const activeClip of activeClips) {
      const style = activeClip.style || {};
      const tf = activeClip.transform || {};
      const rawX = (tf.x ?? style.positionX ?? 0) * uiScale;
      const rawY = (tf.y ?? style.positionY ?? 130) * uiScale;
      const scalePct = Math.max(0.6, Math.min(1.4, (tf.scale ?? style.scale ?? 100) / 100));
      const rotateDeg = tf.rotate ?? style.rotation ?? 0;

      const motion = this.computeTextMotionState(activeClip, currentPlayhead);
      if (motion.opacity <= 0.005) continue;

      const preset = style.preset || 'minimal-clean';
      const fontFamily = style.fontFamily || 'Pretendard, "Apple SD Gothic Neo", sans-serif';
      const color = style.color || '#FFFFFF';

      // 세이프존 자동 클램핑 (상단·하단·좌우 잘림 원천 차단)
      const cx = Math.max(canvasWidth * 0.14, Math.min(canvasWidth * 0.86, canvasWidth / 2 + rawX));
      const cy = Math.max(safeTopY, Math.min(safeBottomY, canvasHeight / 2 + rawY + motion.offsetY * uiScale));

      ctx.save();
      ctx.globalAlpha = motion.opacity;
      if (motion.blurPx > 0.2) {
        ctx.filter = `blur(${(motion.blurPx * uiScale * 0.45).toFixed(1)}px)`;
      }

      ctx.translate(cx, cy);
      ctx.rotate((rotateDeg * Math.PI) / 180);
      ctx.scale(scalePct * motion.scaleMult, scalePct * motion.scaleMult);

      if (motion.clipRightRatio > 0.001 || motion.clipBottomRatio > 0.001) {
        const boxW = safeMaxW * 1.08;
        const boxH = canvasHeight * 0.32;
        ctx.beginPath();
        ctx.rect(-boxW / 2, -boxH / 2, boxW * (1 - motion.clipRightRatio), boxH * (1 - motion.clipBottomRatio));
        ctx.clip();
      }

      // (A) 에디토리얼 스플릿 Write-On 타이틀 (절제된 크기 + 세이프존 보호)
      if (preset === 'editorial-split') {
        const clipProg = Math.max(0, Math.min(1, (currentPlayhead - (activeClip.start || 0)) / Math.max(0.35, (activeClip.duration || 2.0) * 0.6)));
        const fullText = String(activeClip.content || '');
        const visibleText = fullText.slice(0, Math.max(1, Math.ceil(fullText.length * clipProg)));
        const titlePx = Math.min(22, Math.max(15, style.fontSize || 20)) * uiScale;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (style.badgeText) {
          ctx.font = `700 ${8.5 * uiScale}px monospace`;
          ctx.fillStyle = 'rgba(255,255,255,0.78)';
          ctx.shadowColor = 'rgba(0,0,0,0.75)';
          ctx.shadowBlur = 6 * uiScale;
          ctx.fillText(String(style.badgeText).toUpperCase(), 0, -titlePx * 1.15);
        }

        ctx.font = `800 ${titlePx}px ${fontFamily}`;
        ctx.fillStyle = color || '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 12 * uiScale;
        ctx.shadowOffsetY = 2 * uiScale;
        const lines = this.wrapCanvasLines(ctx, visibleText, safeMaxW).slice(0, 2);
        const lh = titlePx * 1.24;
        const startY = -((lines.length - 1) * lh) / 2;
        lines.forEach((ln, idx) => ctx.fillText(ln, 0, startY + idx * lh));
        ctx.restore();
        continue;
      }

      // (B) 매거진 세리프 타이틀 (초절제 에디토리얼 카드)
      if (preset === 'magazine-serif') {
        const titlePx = Math.min(21, Math.max(15, style.fontSize || 19)) * uiScale;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.72)';
        ctx.shadowBlur = 10 * uiScale;

        if (style.badgeText) {
          ctx.font = `600 ${8.5 * uiScale}px monospace`;
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.fillText(String(style.badgeText).toUpperCase(), 0, -titlePx * 1.25);
        }

        ctx.font = `700 ${titlePx}px ${fontFamily}`;
        ctx.fillStyle = color || '#FFFDF8';
        const lines = this.wrapCanvasLines(ctx, activeClip.content, safeMaxW).slice(0, 2);
        const lh = titlePx * 1.26;
        const startY = -((lines.length - 1) * lh) / 2;
        lines.forEach((ln, idx) => ctx.fillText(ln, 0, startY + idx * lh));

        const ruleY = ((lines.length - 1) * lh) / 2 + titlePx * 0.85;
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(-16 * uiScale, ruleY, 32 * uiScale, Math.max(1, uiScale * 0.8));

        if (style.bottomCaption) {
          ctx.font = `500 ${10 * uiScale}px ${fontFamily}`;
          ctx.fillStyle = 'rgba(255,255,255,0.78)';
          ctx.fillText(String(style.bottomCaption), 0, ruleY + 14 * uiScale);
        }

        ctx.restore();
        continue;
      }

      // (C) 미니멀 워드 포인트 (hormozi / kinetic-word — 촌스러운 두꺼운 검정 테두리 완전 제거!)
      if (preset === 'kinetic-word' || preset === 'hormozi') {
        const tokens =
          activeClip._wordTokens ||
          this.generateWordTokensFromSentence(activeClip.content, activeClip.start || 0, activeClip.duration || 3.5);
        const WINDOW_SIZE = 5;
        const activeIdx = Math.max(0, tokens.findIndex((tok) => currentPlayhead >= tok.start && currentPlayhead < tok.end));
        const pageIdx = Math.floor(activeIdx / WINDOW_SIZE);
        const visibleTokens = tokens.length > WINDOW_SIZE
          ? tokens.slice(pageIdx * WINDOW_SIZE, (pageIdx + 1) * WINDOW_SIZE)
          : tokens;

        const fSize = Math.min(18, Math.max(13, style.fontSize || 16)) * uiScale;
        const lh = fSize * 1.38;
        ctx.font = `700 ${fSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const spaceW = ctx.measureText(' ').width;

        const wordLines = [];
        let curLine = [];
        let curW = 0;
        visibleTokens.forEach((tok) => {
          const w = ctx.measureText(tok.word).width;
          if (curLine.length > 0 && curW + spaceW + w > safeMaxW) {
            wordLines.push({ items: curLine, totalW: curW });
            curLine = [{ tok, w }];
            curW = w;
          } else {
            curLine.push({ tok, w });
            curW += (curLine.length > 1 ? spaceW : 0) + w;
          }
        });
        if (curLine.length > 0) wordLines.push({ items: curLine, totalW: curW });

        const maxLineW = Math.max(...wordLines.map((l) => l.totalW), 20 * uiScale);
        const totalH = wordLines.length * lh;

        // 은은한 반투명 백플레이트로 가독성 확보 (두꺼운 외곽선 대신)
        ctx.fillStyle = 'rgba(8, 10, 14, 0.44)';
        ctx.beginPath();
        ctx.roundRect(-maxLineW / 2 - 12 * uiScale, -totalH / 2 - 6 * uiScale, maxLineW + 24 * uiScale, totalH + 12 * uiScale, 10 * uiScale);
        ctx.fill();

        const accentCol = preset === 'hormozi' ? '#FDE047' : (style.color && style.color !== '#FFFFFF' ? style.color : '#00E5FF');
        let lineY = -((wordLines.length - 1) * lh) / 2;
        wordLines.slice(0, 2).forEach(({ items, totalW }) => {
          let xCur = -totalW / 2;
          items.forEach(({ tok, w }) => {
            const isCur = currentPlayhead >= tok.start && currentPlayhead < tok.end;
            const wordCx = xCur + w / 2;
            ctx.save();
            ctx.translate(wordCx, lineY);
            if (isCur) ctx.scale(1.06, 1.06);
            ctx.font = `${isCur ? 800 : 600} ${fSize}px ${fontFamily}`;
            ctx.shadowColor = 'rgba(0,0,0,0.68)';
            ctx.shadowBlur = 6 * uiScale;
            ctx.fillStyle = isCur ? accentCol : 'rgba(255,255,255,0.92)';
            ctx.fillText(tok.word, 0, 0);
            ctx.restore();
            xCur += w + spaceW;
          });
          lineY += lh;
        });

        ctx.restore();
        continue;
      }

      // (D) 글래스 캡션 바 / 미니멀 클린 / 시네마 세리프 / 기본 자막 (최대 2줄 자동 축소)
      const isFrosted = preset === 'frosted-pill' || preset === 'sermon-badge';
      let fSize = Math.min(18, Math.max(12.5, style.fontSize || (isFrosted ? 14.5 : 15.5))) * uiScale;
      const weight = preset === 'cinema-subtitle' ? '600' : '700';

      ctx.font = `${weight} ${fSize}px ${fontFamily}`;
      let lines = this.wrapCanvasLines(ctx, activeClip.content, safeMaxW);
      if (lines.length > 2) {
        fSize *= 0.86;
        ctx.font = `${weight} ${fSize}px ${fontFamily}`;
        lines = this.wrapCanvasLines(ctx, activeClip.content, safeMaxW).slice(0, 3);
      }

      const lh = fSize * (style.lineHeight || 1.38);
      const maxLineW = Math.max(...lines.map((ln) => ctx.measureText(ln).width), 24 * uiScale);
      const totalH = lines.length * lh;

      ctx.textAlign = style.align || 'center';
      ctx.textBaseline = 'middle';

      const bgCol =
        isFrosted
          ? 'rgba(10, 12, 18, 0.58)'
          : style.backgroundColor && style.backgroundColor !== 'transparent'
          ? style.backgroundColor
          : 'transparent';

      if (bgCol !== 'transparent') {
        const px = 12 * uiScale;
        const py = 6 * uiScale;
        ctx.fillStyle = bgCol;
        ctx.beginPath();
        ctx.roundRect(-maxLineW / 2 - px, -totalH / 2 - py, maxLineW + px * 2, totalH + py * 2, 10 * uiScale);
        ctx.fill();
        if (isFrosted) {
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = Math.max(0.8, uiScale * 0.7);
          ctx.stroke();
        }
      }

      const startY = -((lines.length - 1) * lh) / 2;
      lines.forEach((ln, idx) => {
        const y = startY + idx * lh;
        ctx.shadowColor = 'rgba(0,0,0,0.78)';
        ctx.shadowBlur = 8 * uiScale;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 1.5 * uiScale;
        ctx.fillStyle = color;
        ctx.fillText(ln, 0, y);
      });

      ctx.restore();
    }
  }
}
