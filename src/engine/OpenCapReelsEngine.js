// src/engine/OpenCapReelsEngine.js (Auto Silence Jump-Cut & Ripple Delete + Kinetic Captions)
import { useNLEStore } from '../store/useNLEStore';

const EMOJI_KEYWORD_MAP = {
  '하나님': '✝️', '예수': '👑', '은혜': '🕊️', '말씀': '📖', '기도': '🙏', '성령': '🔥',
  '축복': '✨', '사랑': '❤️', '믿음': '🛡️', '빛': '💡', '회개': '💧', '승리': '🏆',
  '돈': '💰', '성공': '🚀', '시간': '⏳', '위험': '⚠️', '비밀': '🤫', '폭발': '💥',
  '심장': '💓', '최고': '🥇', '생각': '🧠', '시작': '🎬', '멈춰': '🛑', '불': '🔥'
};

export const VIRAL_CAPTION_STYLES = {
  HORMOZI_NEON: {
    id: 'HORMOZI_NEON',
    name: '호르모지 네온 옐로우 (100만뷰 바이럴)',
    fontFamily: 'Montserrat, sans-serif',
    activeColor: '#FFE600',
    inactiveColor: '#FFFFFF',
    strokeColor: '#000000',
    strokeWidth: 6,
    activeScale: 1.25,
    boxBg: 'transparent',
    hasGlow: true,
    glowColor: 'rgba(255, 230, 0, 0.6)'
  },
  CYBERPUNK_CYAN: {
    id: 'CYBERPUNK_CYAN',
    name: '사이버펑크 네온 시안',
    fontFamily: 'sans-serif',
    activeColor: '#00E5FF',
    inactiveColor: '#E2E8F0',
    strokeColor: '#000000',
    strokeWidth: 5,
    activeScale: 1.2,
    boxBg: 'rgba(0,0,0,0.7)',
    hasGlow: true,
    glowColor: 'rgba(0, 229, 255, 0.7)'
  },
  MINIMAL_BOX: {
    id: 'MINIMAL_BOX',
    name: '알리 압달 클린 뱃지 (미니멀 다큐)',
    fontFamily: 'sans-serif',
    activeColor: '#000000',
    inactiveColor: 'rgba(0,0,0,0.5)',
    strokeColor: 'transparent',
    strokeWidth: 0,
    activeScale: 1.05,
    boxBg: '#FFFFFF',
    hasGlow: false
  },
  SERMON_HOLY_GOLD: {
    id: 'SERMON_HOLY_GOLD',
    name: '성경·설교 홀리 골드 뱃지',
    fontFamily: 'MaruBuri, serif',
    activeColor: '#FFD700',
    inactiveColor: '#FFFFFF',
    strokeColor: '#000000',
    strokeWidth: 4,
    activeScale: 1.18,
    boxBg: 'rgba(15, 23, 42, 0.85)',
    hasGlow: true,
    glowColor: 'rgba(255, 215, 0, 0.5)'
  }
};

export class OpenCapReelsEngine {
  /**
   * 1. 단어 단위(Word-by-Word) 토큰 자동 생성
   */
  static generateWordTokensFromSentence(sentence, startSec, durationSec) {
    if (!sentence || typeof sentence !== 'string') return [];
    const rawWords = sentence.trim().split(/\s+/).filter(Boolean);
    if (rawWords.length === 0) return [];

    const wordDuration = durationSec / rawWords.length;

    return rawWords.map((wordText, idx) => {
      let matchedEmoji = null;
      for (const [key, emoji] of Object.entries(EMOJI_KEYWORD_MAP)) {
        if (wordText.includes(key)) {
          matchedEmoji = emoji;
          break;
        }
      }

      return {
        id: `token_${idx}`,
        word: wordText,
        start: Number((startSec + idx * wordDuration).toFixed(2)),
        end: Number((startSec + (idx + 1) * wordDuration).toFixed(2)),
        emoji: matchedEmoji,
        emphasis: wordText.length >= 4 || matchedEmoji !== null
      };
    });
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
            if (sEnd - sStart > 0.08) {
              silences.push({ start: sStart, end: sEnd });
            }
          }
          silenceStart = null;
        }
      }

      await audioCtx.close();

      if (silences.length === 0) {
        return { silencesRemoved: 0, newClipCount: 1, savedSeconds: 0 };
      }

      // 유음 구간(Active Segments) 계산
      const activeSegments = [];
      let cursor = 0;
      silences.forEach((s) => {
        if (s.start > cursor + 0.15) {
          activeSegments.push({ offset: cursor, duration: s.start - cursor });
        }
        cursor = Math.max(cursor, s.end);
      });
      if (clipDur - cursor > 0.15) {
        activeSegments.push({ offset: cursor, duration: clipDur - cursor });
      }

      if (activeSegments.length === 0) {
        return { silencesRemoved: 0, newClipCount: 1, savedSeconds: 0 };
      }

      // 스토어 히스토리 기록 후 타임라인 분할 + 리플 삭제 커밋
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

        // 기존 클립 제거 & 분할 클립 삽입
        delete nextClips[clipId];
        const idxInTrack = track.clipIds.indexOf(clipId);
        if (idxInTrack !== -1) {
          track.clipIds.splice(idxInTrack, 1, ...newIds);
        } else {
          track.clipIds.push(...newIds);
        }

        // 같은 트랙의 뒤쪽 클립들 리플 당기기
        track.clipIds.forEach((cId) => {
          if (newIds.includes(cId)) return;
          const other = nextClips[cId];
          if (other && (other.start || 0) >= origStart + clipDur - 0.05) {
            other.start = Math.max(0, Number(((other.start || 0) - savedSeconds).toFixed(2)));
          }
        });

        let maxEnd = 10;
        Object.values(nextClips).forEach((c) => {
          const end = (c.start || 0) + (c.duration || 0);
          if (end > maxEnd) maxEnd = end;
        });

        useNLEStore.setState({
          entities: { ...state.entities, tracks: nextTracks, clips: nextClips },
          projectDuration: Math.max(10, Math.ceil(maxEnd)),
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
    return { scale: 1.18, offsetX: 0, offsetY: -35 };
  }

  /**
   * 4. 다빈치 부록 3 텍스트 모션 실시간 계산기 (CinemaCanvas 1:1 동기화)
   */
  static computeTextMotionState(clip, playhead) {
    const anim = clip.animation || 'none';
    const animOut = clip.animationOut || 'none';
    const start = clip.start || 0;
    const dur = Math.max(0.2, clip.duration || 3.0);
    const inDur = Math.max(0.15, Math.min(dur * 0.85, clip.animationDuration ?? 0.45));
    const localT = Math.max(0, playhead - start);
    const timeLeft = Math.max(0, start + dur - playhead);
    const p = Math.min(1, localT / inDur);
    const easeOut = 1 - Math.pow(1 - p, 3);

    let opacity = (clip.opacity ?? 100) / 100;
    let scaleMult = 1;
    let offsetY = 0;
    let clipRightRatio = 0;  // 0~1 (typewriter)
    let clipBottomRatio = 0; // 0~1 (softRise)
    let blurPx = 0;

    if (anim === 'typewriter') {
      const typeDur = Math.max(0.35, Math.min(dur * 0.7, clip.animationDuration ?? 0.9));
      clipRightRatio = Math.max(0, 1 - Math.min(1, localT / typeDur));
    } else if (anim === 'popSpring' || anim === 'popIn') {
      if (p < 0.68) {
        const sp = p / 0.68;
        scaleMult = (1 - Math.pow(1 - sp, 3)) * 1.18;
      } else if (p < 1) {
        const sp = (p - 0.68) / 0.32;
        scaleMult = 1.18 - 0.18 * sp;
      }
      opacity *= Math.min(1, p * 4);
    } else if (anim === 'neonFlicker') {
      const flickerDur = Math.max(0.4, Math.min(dur * 0.6, clip.animationDuration ?? 0.55));
      if (localT < flickerDur) {
        const fp = localT / flickerDur;
        if (fp < 0.14) opacity *= 0.05;
        else if (fp < 0.28) opacity *= 1;
        else if (fp < 0.40) opacity *= 0.18;
        else if (fp < 0.56) opacity *= 1;
        else if (fp < 0.66) opacity *= 0.0;
        else if (fp < 0.80) opacity *= 0.85;
      }
    } else if (anim === 'softRise') {
      const riseDur = Math.max(0.4, Math.min(dur * 0.65, clip.animationDuration ?? 0.75));
      const rp = Math.min(1, localT / riseDur);
      const re = 1 - Math.pow(1 - rp, 3);
      clipBottomRatio = Math.max(0, 1 - re);
      offsetY += (1 - re) * 18;
      opacity *= Math.min(1, re * 1.25);
    } else if (anim === 'blurReveal') {
      opacity *= easeOut;
      blurPx = (1 - easeOut) * 10;
    } else if (anim === 'slideUp') {
      opacity *= easeOut;
      offsetY += (1 - easeOut) * 28;
    } else if (anim === 'fade') {
      opacity *= easeOut;
    }

    const outDur = 0.28;
    if (animOut !== 'none' && timeLeft < outDur && dur > outDur * 2) {
      const op = Math.max(0, timeLeft / outDur);
      opacity *= op;
      if (animOut === 'slideDown') offsetY += (1 - op) * 20;
    }

    return { opacity: Math.max(0, Math.min(1, opacity)), scaleMult, offsetY, clipRightRatio, clipBottomRatio, blurPx };
  }

  /**
   * 텍스트 자동 줄바꿈 헬퍼 (캔버스 폭 초과 방지)
   */
  static wrapCanvasLines(ctx, text, maxWidth) {
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    paragraphs.forEach((para) => {
      const words = para.split(' ');
      let cur = '';
      words.forEach((w) => {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width <= maxWidth) {
          cur = test;
        } else {
          if (cur) lines.push(cur);
          cur = w;
        }
      });
      if (cur) lines.push(cur);
    });
    return lines.length > 0 ? lines : [''];
  }

  /**
   * 5. 캔버스 마스터 자막/타이틀 렌더러 (CinemaCanvas 1:1 동기화 · 다중 트랙 · 7단어 윈도우 · 다빈치 4종 모션)
   */
  static renderKineticReelsCaptions(ctx, canvasWidth, canvasHeight, currentPlayhead, captionClips, fallbackStyle = VIRAL_CAPTION_STYLES.HORMOZI_NEON) {
    if (!captionClips || captionClips.length === 0) return;

    const activeClips = captionClips
      .filter((c) => c && c.content && currentPlayhead >= (c.start || 0) - 0.001 && currentPlayhead < (c.start || 0) + (c.duration || 3.5))
      .sort((a, b) => (parseInt((a.trackId || 'T1').slice(1), 10) || 1) - (parseInt((b.trackId || 'T1').slice(1), 10) || 1));

    if (activeClips.length === 0) return;

    const uiScale = canvasWidth / 360;

    for (const activeClip of activeClips) {
      const style = activeClip.style || {};
      const tf = activeClip.transform || {};
      const posX = (tf.x ?? style.positionX ?? 0) * uiScale;
      const posY = (tf.y ?? style.positionY ?? 0) * uiScale;
      const scalePct = (tf.scale ?? style.scale ?? 100) / 100;
      const rotateDeg = tf.rotate ?? style.rotation ?? 0;

      const motion = this.computeTextMotionState(activeClip, currentPlayhead);
      if (motion.opacity <= 0.005) continue;

      const preset = style.preset || 'standard';
      const fontFamily = style.fontFamily || 'MaruBuri, sans-serif';
      const baseFontPx = (style.fontSize || 22) * uiScale;
      const color = style.color || '#FFFFFF';

      ctx.save();
      ctx.globalAlpha = motion.opacity;
      if (motion.blurPx > 0.2) {
        ctx.filter = `blur(${(motion.blurPx * uiScale * 0.5).toFixed(1)}px)`;
      }

      const cx = canvasWidth / 2 + posX;
      const cy = canvasHeight / 2 + posY + motion.offsetY * uiScale;

      ctx.translate(cx, cy);
      ctx.rotate((rotateDeg * Math.PI) / 180);
      ctx.scale(scalePct * motion.scaleMult, scalePct * motion.scaleMult);

      // Crop Right (typewriter) / Crop Bottom (softRise) 클리핑 영역
      if (motion.clipRightRatio > 0.001 || motion.clipBottomRatio > 0.001) {
        const boxW = canvasWidth * 0.94;
        const boxH = canvasHeight * 0.45;
        ctx.beginPath();
        ctx.rect(
          -boxW / 2,
          -boxH / 2,
          boxW * (1 - motion.clipRightRatio),
          boxH * (1 - motion.clipBottomRatio)
        );
        ctx.clip();
      }

      // -----------------------------------------------------------
      // (A) DaVinci Editorial Split Write-On 대형 타이틀
      // -----------------------------------------------------------
      if (preset === 'editorial-split') {
        const clipProg = Math.max(0, Math.min(1, (currentPlayhead - (activeClip.start || 0)) / Math.max(0.4, (activeClip.duration || 2.0) * 0.65)));
        const fullText = String(activeClip.content || '').toUpperCase();
        const visibleText = fullText.slice(0, Math.max(1, Math.ceil(fullText.length * clipProg)));
        const titlePx = Math.min(34, Math.max(24, style.fontSize || 30)) * uiScale;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (style.badgeText) {
          ctx.font = `700 ${9.5 * uiScale}px monospace`;
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.shadowColor = 'rgba(0,0,0,0.9)';
          ctx.shadowBlur = 8 * uiScale;
          ctx.fillText(String(style.badgeText).toUpperCase(), 0, -titlePx * 0.95);
        }

        ctx.font = `900 ${titlePx}px ${fontFamily}`;
        ctx.fillStyle = color || '#FACC15';
        ctx.shadowColor = 'rgba(0,0,0,0.92)';
        ctx.shadowBlur = 16 * uiScale;
        ctx.shadowOffsetY = 4 * uiScale;
        const lines = this.wrapCanvasLines(ctx, visibleText, canvasWidth * 0.88);
        const lh = titlePx * 1.12;
        const startY = -((lines.length - 1) * lh) / 2;
        lines.forEach((ln, idx) => ctx.fillText(ln, 0, startY + idx * lh));
        ctx.restore();
        continue;
      }

      // -----------------------------------------------------------
      // (B) DaVinci 부록 2: 매거진 세리프 타이틀 카드
      // -----------------------------------------------------------
      if (preset === 'magazine-serif') {
        const cardW = canvasWidth * 0.88;
        const titlePx = Math.min(34, Math.max(24, style.fontSize || 28)) * uiScale;

        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 12 * uiScale;

        // 상단 좌/우 코너 라벨
        ctx.font = `700 ${8.5 * uiScale}px monospace`;
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.textAlign = 'left';
        ctx.fillText(String(style.topLeftLabel || 'GIMPO · KOREA').toUpperCase(), -cardW / 2, -titlePx * 1.65);
        ctx.textAlign = 'right';
        ctx.fillText(String(style.topRightLabel || 'HAESUNG').toUpperCase(), cardW / 2, -titlePx * 1.65);

        // 상단 골드 라인
        ctx.strokeStyle = 'rgba(252, 211, 77, 0.8)';
        ctx.lineWidth = Math.max(1, uiScale);
        ctx.beginPath();
        ctx.moveTo(-24 * uiScale, -titlePx * 1.0);
        ctx.lineTo(24 * uiScale, -titlePx * 1.0);
        ctx.stroke();

        // 중앙 대형 세리프 타이틀
        ctx.textAlign = 'center';
        ctx.font = `800 ${titlePx}px ${fontFamily}`;
        ctx.fillStyle = color || '#FFFDF8';
        const lines = this.wrapCanvasLines(ctx, activeClip.content, cardW);
        const lh = titlePx * 1.18;
        const startY = -((lines.length - 1) * lh) / 2;
        lines.forEach((ln, idx) => ctx.fillText(ln, 0, startY + idx * lh));

        const bottomBaseY = ((lines.length - 1) * lh) / 2 + titlePx * 0.95;
        if (style.badgeText) {
          ctx.font = `700 ${9.5 * uiScale}px monospace`;
          ctx.fillStyle = 'rgba(253, 230, 138, 0.95)';
          ctx.fillText(String(style.badgeText).toUpperCase(), 0, bottomBaseY);
        }

        // 하단 골드 라인
        ctx.beginPath();
        ctx.moveTo(-24 * uiScale, bottomBaseY + 14 * uiScale);
        ctx.lineTo(24 * uiScale, bottomBaseY + 14 * uiScale);
        ctx.stroke();

        if (style.bottomCaption) {
          ctx.font = `italic 600 ${11 * uiScale}px ${fontFamily}`;
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.fillText(String(style.bottomCaption), 0, bottomBaseY + 32 * uiScale);
        }

        ctx.restore();
        continue;
      }

      // -----------------------------------------------------------
      // (C) 7단어 자동 윈도우 페이지네이션 (sermon-badge / hormozi)
      // -----------------------------------------------------------
      const tokens =
        activeClip._wordTokens ||
        this.generateWordTokensFromSentence(activeClip.content, activeClip.start || 0, activeClip.duration || 3.5);
      const WINDOW_SIZE = 7;
      const activeIdx = Math.max(0, tokens.findIndex((tok) => currentPlayhead >= tok.start && currentPlayhead < tok.end));
      const pageIdx = Math.floor(activeIdx / WINDOW_SIZE);
      const visibleTokens = tokens.length > WINDOW_SIZE
        ? tokens.slice(pageIdx * WINDOW_SIZE, (pageIdx + 1) * WINDOW_SIZE)
        : tokens;

      if (preset === 'sermon-badge') {
        const cardW = canvasWidth * 0.86;
        const padX = 16 * uiScale;
        const padY = 12 * uiScale;
        const fSize = Math.min(18, style.fontSize || 18) * uiScale;
        const lh = fSize * 1.42;

        ctx.font = `700 ${fSize}px ${fontFamily}`;
        // 단어별 줄 배치 계산
        const wordLines = [];
        let curLine = [];
        let curW = 0;
        const spaceW = ctx.measureText(' ').width;
        visibleTokens.forEach((tok) => {
          const w = ctx.measureText(tok.word).width;
          if (curLine.length > 0 && curW + spaceW + w > cardW - padX * 2) {
            wordLines.push(curLine);
            curLine = [{ tok, w }];
            curW = w;
          } else {
            curLine.push({ tok, w });
            curW += (curLine.length > 1 ? spaceW : 0) + w;
          }
        });
        if (curLine.length > 0) wordLines.push(curLine);

        const badgeH = 18 * uiScale;
        const cardH = padY * 2 + badgeH + 6 * uiScale + wordLines.length * lh;

        // 반투명 다크 글래스 카드
        ctx.fillStyle = 'rgba(6, 10, 16, 0.84)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = Math.max(1, uiScale);
        ctx.beginPath();
        ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 16 * uiScale);
        ctx.fill();
        ctx.stroke();

        // 상단 시안 뱃지 필
        const badgeLabel = String(style.badgeText || '말씀');
        ctx.font = `900 ${9 * uiScale}px monospace`;
        const bTextW = ctx.measureText(badgeLabel).width;
        const bW = bTextW + 18 * uiScale;
        const bX = -cardW / 2 + padX;
        const bY = -cardH / 2 + padY;
        ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
        ctx.beginPath();
        ctx.roundRect(bX, bY, bW, badgeH, 9 * uiScale);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#00E5FF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeLabel, bX + 9 * uiScale, bY + badgeH / 2);

        // 본문 단어 하이라이트 렌더링
        let lineY = bY + badgeH + 6 * uiScale + lh / 2;
        wordLines.forEach((lineItems) => {
          let xCur = -cardW / 2 + padX;
          lineItems.forEach(({ tok, w }) => {
            const isCur = currentPlayhead >= tok.start && currentPlayhead < tok.end;
            ctx.font = `${isCur ? 900 : 700} ${fSize}px ${fontFamily}`;
            ctx.fillStyle = isCur ? '#00E5FF' : 'rgba(255,255,255,0.88)';
            ctx.shadowColor = isCur ? 'rgba(0,229,255,0.8)' : 'transparent';
            ctx.shadowBlur = isCur ? 10 * uiScale : 0;
            ctx.fillText(tok.word, xCur, lineY);
            xCur += w + spaceW;
          });
          lineY += lh;
        });

        ctx.restore();
        continue;
      }

      if (preset === 'hormozi') {
        const fSize = Math.min(26, style.fontSize || 24) * uiScale;
        const maxW = canvasWidth * 0.88;
        const lh = fSize * 1.28;
        ctx.font = `900 ${fSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const spaceW = ctx.measureText(' ').width;

        const wordLines = [];
        let curLine = [];
        let curW = 0;
        visibleTokens.forEach((tok) => {
          const w = ctx.measureText(tok.word).width;
          if (curLine.length > 0 && curW + spaceW + w > maxW) {
            wordLines.push({ items: curLine, totalW: curW });
            curLine = [{ tok, w }];
            curW = w;
          } else {
            curLine.push({ tok, w });
            curW += (curLine.length > 1 ? spaceW : 0) + w;
          }
        });
        if (curLine.length > 0) wordLines.push({ items: curLine, totalW: curW });

        let lineY = -((wordLines.length - 1) * lh) / 2;
        wordLines.forEach(({ items, totalW }) => {
          let xCur = -totalW / 2;
          items.forEach(({ tok, w }) => {
            const isCur = currentPlayhead >= tok.start && currentPlayhead < tok.end;
            const wordCx = xCur + w / 2;
            ctx.save();
            ctx.translate(wordCx, lineY);
            if (isCur) ctx.scale(1.16, 1.16);
            ctx.font = `900 ${fSize}px ${fontFamily}`;
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = Math.max(2, 4 * uiScale);
            ctx.lineJoin = 'round';
            ctx.shadowColor = isCur ? 'rgba(255,230,0,0.85)' : 'rgba(0,0,0,0.85)';
            ctx.shadowBlur = isCur ? 18 * uiScale : 6 * uiScale;
            ctx.strokeText(tok.word, 0, 0);
            ctx.fillStyle = isCur ? '#FFE600' : '#FFFFFF';
            ctx.fillText(tok.word, 0, 0);
            ctx.restore();
            xCur += w + spaceW;
          });
          lineY += lh;
        });

        ctx.restore();
        continue;
      }

      // -----------------------------------------------------------
      // (D) T2 히어로 타이틀 / 일반 Standard 텍스트
      // -----------------------------------------------------------
      const maxW = canvasWidth * 0.88;
      const weight = style.fontWeight || '800';
      const lh = baseFontPx * (style.lineHeight || 1.35);
      ctx.font = `${weight} ${baseFontPx}px ${fontFamily}`;
      ctx.textAlign = style.align || 'center';
      ctx.textBaseline = 'middle';

      const lines = this.wrapCanvasLines(ctx, activeClip.content, maxW);
      const maxLineW = Math.max(...lines.map((ln) => ctx.measureText(ln).width), 20 * uiScale);
      const totalH = lines.length * lh;

      if (style.backgroundColor && style.backgroundColor !== 'transparent') {
        const px = (style.boxPaddingX || 12) * uiScale;
        const py = (style.boxPaddingY || 6) * uiScale;
        ctx.fillStyle = style.backgroundColor;
        ctx.beginPath();
        ctx.roundRect(-maxLineW / 2 - px, -totalH / 2 - py, maxLineW + px * 2, totalH + py * 2, (style.boxRadius || 8) * uiScale);
        ctx.fill();
      }

      const startY = -((lines.length - 1) * lh) / 2;
      lines.forEach((ln, idx) => {
        const y = startY + idx * lh;
        ctx.shadowColor = style.shadowColor || 'rgba(0,0,0,0.88)';
        ctx.shadowBlur = (style.shadowBlur ?? 8) * uiScale;
        ctx.shadowOffsetX = (style.shadowOffsetX || 0) * uiScale;
        ctx.shadowOffsetY = (style.shadowOffsetY || 2) * uiScale;
        if (style.strokeWidth > 0) {
          ctx.strokeStyle = style.strokeColor || '#000000';
          ctx.lineWidth = style.strokeWidth * uiScale * 1.6;
          ctx.lineJoin = 'round';
          ctx.strokeText(ln, 0, y);
        }
        ctx.fillStyle = color;
        ctx.fillText(ln, 0, y);
      });

      ctx.restore();
    }
  }
}