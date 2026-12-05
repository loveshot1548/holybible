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
   * 4. 캔버스 실시간 호르모지 키네틱 자막 렌더러
   */
  static renderKineticReelsCaptions(ctx, canvasWidth, canvasHeight, currentPlayhead, captionClips, stylePreset = VIRAL_CAPTION_STYLES.HORMOZI_NEON) {
    if (!captionClips || captionClips.length === 0) return;

    const activeClip = captionClips.find((c) => currentPlayhead >= c.start && currentPlayhead <= c.start + c.duration);
    if (!activeClip || !activeClip.content) return;

    const tokens =
      activeClip._wordTokens ||
      this.generateWordTokensFromSentence(activeClip.content, activeClip.start, activeClip.duration);
    if (!tokens || tokens.length === 0) return;

    ctx.save();
    const centerY = canvasHeight * 0.72;
    const baseFontSize = activeClip.style?.fontSize ? activeClip.style.fontSize * 1.6 : 46;

    ctx.font = `900 ${baseFontSize}px ${stylePreset.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const activeWordIdx = tokens.findIndex((t) => currentPlayhead >= t.start && currentPlayhead < t.end);
    const wordsText = tokens.map((t) => t.word).join(' ');
    const totalTextWidth = ctx.measureText(wordsText).width;

    if (stylePreset.boxBg && stylePreset.boxBg !== 'transparent') {
      const paddingX = 24;
      const paddingY = 16;
      ctx.fillStyle = stylePreset.boxBg;
      ctx.beginPath();
      ctx.roundRect(
        (canvasWidth - totalTextWidth) / 2 - paddingX,
        centerY - baseFontSize / 2 - paddingY,
        totalTextWidth + paddingX * 2,
        baseFontSize + paddingY * 2,
        16
      );
      ctx.fill();
    }

    let cursorX = (canvasWidth - totalTextWidth) / 2;

    tokens.forEach((token, idx) => {
      const isCurrent = idx === activeWordIdx;
      const wordMetrics = ctx.measureText(token.word + ' ');
      const wordCenter = cursorX + wordMetrics.width / 2;

      ctx.save();
      if (isCurrent) {
        ctx.translate(wordCenter, centerY);
        ctx.scale(stylePreset.activeScale, stylePreset.activeScale);
        ctx.translate(-wordCenter, -centerY);
        if (stylePreset.hasGlow) {
          ctx.shadowColor = stylePreset.glowColor;
          ctx.shadowBlur = 24;
        }
        ctx.fillStyle = stylePreset.activeColor;
      } else {
        ctx.fillStyle = stylePreset.inactiveColor;
        ctx.shadowBlur = 0;
      }

      if (stylePreset.strokeWidth > 0) {
        ctx.strokeStyle = stylePreset.strokeColor;
        ctx.lineWidth = stylePreset.strokeWidth;
        ctx.lineJoin = 'round';
        ctx.strokeText(token.word, wordCenter, centerY);
      }
      ctx.fillText(token.word, wordCenter, centerY);

      if (token.emoji && isCurrent) {
        ctx.font = `${baseFontSize * 1.2}px sans-serif`;
        ctx.fillText(token.emoji, wordCenter, centerY - baseFontSize * 0.9);
      }

      ctx.restore();
      cursorX += wordMetrics.width;
    });

    ctx.restore();
  }
}