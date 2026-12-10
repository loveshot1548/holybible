// src/engine/KeyframeEngine.js
// CapCut / DaVinci Resolve급 키프레임 보간 · Cubic-Bezier 이징 · 카메라 셰이크 엔진
// 반환 단위 표준: scale (100 = 100%), opacity (100 = 100%), rotate (deg), x/y (px)

export const EASING_CURVES = {
  linear: (t) => t,
  easeIn: (t) => t * t * t,
  easeOut: (t) => 1 - Math.pow(1 - t, 3),
  easeInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  spring: (t) => {
    const c4 = (2 * Math.PI) / 3;
    return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  }
};

export function evaluateKeyframes(keyframes, localTime, fallbackValue = 0) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) return fallbackValue;
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);

  if (localTime <= sorted[0].time) return sorted[0].value;
  if (localTime >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const k1 = sorted[i];
    const k2 = sorted[i + 1];
    if (localTime >= k1.time && localTime <= k2.time) {
      const span = Math.max(0.0001, k2.time - k1.time);
      const rawT = (localTime - k1.time) / span;
      const easeFn = EASING_CURVES[k2.easing || k1.easing || 'easeInOut'] || EASING_CURVES.easeInOut;
      return k1.value + (k2.value - k1.value) * easeFn(rawT);
    }
  }
  return fallbackValue;
}

export function evaluateCameraShake(dynamics = {}, timeSec = 0) {
  const type = dynamics?.shakeType || 'none';
  const intensity = (dynamics?.shakeIntensity || 0) / 100;
  const speed = dynamics?.shakeSpeed || 1.0;

  if (type === 'none' || intensity <= 0.001) {
    return { x: 0, y: 0, rotate: 0, scaleMult: 1 };
  }

  const t = timeSec * speed;
  if (type === 'handheld') {
    return {
      x: (Math.sin(t * 2.4) * 7 + Math.cos(t * 3.8) * 3.5) * intensity,
      y: (Math.cos(t * 2.9) * 6 + Math.sin(t * 4.1) * 3) * intensity,
      rotate: Math.sin(t * 1.6) * 1.4 * intensity,
      scaleMult: 1 + intensity * 0.03
    };
  }
  if (type === 'chase') {
    return {
      x: (Math.sin(t * 10.5) * 16 + Math.cos(t * 15.2) * 8) * intensity,
      y: (Math.cos(t * 12.1) * 14 + Math.sin(t * 17.5) * 6) * intensity,
      rotate: Math.sin(t * 8.5) * 3.0 * intensity,
      scaleMult: 1 + intensity * 0.06
    };
  }
  if (type === 'heartbeat') {
    const beat = Math.pow(Math.max(0, Math.sin(t * 4.5)), 6);
    return { x: 0, y: 0, rotate: 0, scaleMult: 1 + beat * 0.14 * intensity };
  }
  if (type === 'earthquake') {
    return {
      x: Math.sin(t * 30.0) * 22 * intensity,
      y: Math.cos(t * 33.0) * 18 * intensity,
      rotate: Math.sin(t * 24.0) * 4.2 * intensity,
      scaleMult: 1 + intensity * 0.08
    };
  }
  return { x: 0, y: 0, rotate: 0, scaleMult: 1 };
}

export function evaluateClipTransform(clip, playheadSec) {
  const localTime = Math.max(0, playheadSec - (clip?.start || 0));
  const base = clip?.transform || {};
  const kf = clip?.keyframes || {};

  const baseX = base.x ?? clip?.positionX ?? 0;
  const baseY = base.y ?? clip?.positionY ?? 0;
  const baseScale = base.scale ?? clip?.scale ?? 100;
  const baseRotate = base.rotate ?? clip?.rotation ?? 0;
  const baseOpacity = clip?.opacity ?? 100;

  const x = evaluateKeyframes(kf.x, localTime, baseX);
  const y = evaluateKeyframes(kf.y, localTime, baseY);
  const scale = evaluateKeyframes(kf.scale, localTime, baseScale);
  const rotate = evaluateKeyframes(kf.rotate, localTime, baseRotate);
  const opacity = evaluateKeyframes(kf.opacity, localTime, baseOpacity);

  const shake = evaluateCameraShake(clip?.dynamics, playheadSec);

  return {
    x: x + shake.x,
    y: y + shake.y,
    scale: Math.max(5, scale * shake.scaleMult),
    rotate: rotate + shake.rotate,
    opacity: Math.max(0, Math.min(100, opacity)),
    flipH: Boolean(base.flipH || clip?.flipH),
    flipV: Boolean(base.flipV || clip?.flipV),
    blendMode: base.blendMode || clip?.dynamics?.blendMode || 'normal'
  };
}