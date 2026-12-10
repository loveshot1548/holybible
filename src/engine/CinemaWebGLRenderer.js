// src/engine/CinemaWebGLRenderer.js
// 상용급 WebGL2 60fps 실시간 컬러 그레이딩 · 필름 할레이션 · 광학 렌즈 · 트랜지션 GPU 셰이더 컴포지터
// EffectsInspector.js (colorGrade, filmic, optics, dynamics) & ColorWheels.js (color, colorBypass) 100% 통합 구동

const VERT_SHADER_SRC = `#version 300 es
precision highp float;
in vec2 a_pos;
in vec2 a_uv;
out vec2 v_uv;
void main() {
  v_uv = a_uv;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SHADER_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_tex;
uniform vec2 u_resolution;
uniform float u_time;

// 1. Primary Color Grading (DaVinci Lift/Gamma/Gain + WB)
uniform float u_bypass;
uniform float u_exposure;     // -3.0 ~ +3.0 EV
uniform float u_contrast;     // 0.5 ~ 2.0
uniform float u_saturation;   // 0.0 ~ 2.0
uniform float u_vibrance;     // -1.0 ~ +1.0
uniform float u_temp;         // -1.0 ~ +1.0
uniform float u_tint;         // -1.0 ~ +1.0
uniform float u_shadows;      // -1.0 ~ +1.0
uniform float u_highlights;   // -1.0 ~ +1.0
uniform vec3  u_lift;         // RGB lift offset
uniform vec3  u_gamma;        // RGB gamma
uniform vec3  u_gain;         // RGB gain

// 2. Filmic Look & Halation & Grain
uniform int   u_filmStock;    // 0:none, 1:vision3, 2:portra, 3:eterna, 4:arri, 5:bleach, 6:noir
uniform float u_lutMix;       // 0.0 ~ 1.0
uniform float u_halation;     // 0.0 ~ 1.0
uniform float u_grainAmount;  // 0.0 ~ 1.0
uniform float u_grainSize;    // 0.5 ~ 2.5

// 3. Optics (Distortion, Chromatic Aberration, Vignette, Anamorphic Flare)
uniform float u_distortion;   // -0.5 ~ +0.5
uniform float u_chromatic;    // 0.0 ~ 0.025
uniform float u_vignette;     // 0.0 ~ 1.0
uniform float u_vigFeather;   // 0.1 ~ 1.0
uniform float u_flare;        // 0.0 ~ 1.0
uniform vec3  u_flareColor;

// 4. Transition FX
uniform int   u_transType;    // 0:none, 1:dissolve, 2:whip_pan, 3:zoom_punch, 4:film_burn, 5:rgb_glitch, 6:flash
uniform float u_transProg;    // 0.0 (start) ~ 1.0 (done)

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 applyLensDistortion(vec2 uv, float k) {
  if (abs(k) < 0.001) return uv;
  vec2 centered = uv - 0.5;
  float r2 = dot(centered, centered);
  vec2 distorted = centered * (1.0 + k * r2 * 2.2);
  return distorted + 0.5;
}

vec3 applyFilmStock(vec3 c, int stock) {
  if (stock == 1) {
    // Kodak Vision3 500T: 딥 틸 섀도우 + 따뜻한 골드 하이라이트
    vec3 shadowTint = vec3(0.92, 0.99, 1.06);
    vec3 highTint   = vec3(1.07, 1.01, 0.92);
    float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c *= mix(shadowTint, highTint, smoothstep(0.15, 0.85, luma));
    c = pow(max(c, 0.0), vec3(1.06));
  } else if (stock == 2) {
    // Kodak Portra 400: 따뜻한 스킨톤 + 부드러운 롤오프
    c.r = pow(max(c.r, 0.0), 0.95) * 1.05;
    c.g = pow(max(c.g, 0.0), 0.98) * 1.01;
    c.b = pow(max(c.b, 0.0), 1.04) * 0.96;
  } else if (stock == 3) {
    // Fujifilm Eterna 250D: 소프트 파스텔 + 차분한 그린
    c = mix(vec3(0.04, 0.05, 0.05), c * vec3(0.96, 1.03, 1.01), 0.92);
  } else if (stock == 4) {
    // ARRI Alexa 709: 상업 표준 S-커브
    c = c * c * (3.0 - 2.0 * c);
    c = mix(c, pow(max(c, 0.0), vec3(0.95)), 0.35);
  } else if (stock == 5) {
    // Bleach Bypass: 저채도 고대비 은염 잔류
    float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(luma), c, 0.42);
    c = (c - 0.5) * 1.38 + 0.5;
  } else if (stock == 6) {
    // Cinema Noir B&W
    float luma = dot(c, vec3(0.299, 0.587, 0.114));
    luma = smoothstep(0.06, 0.94, luma);
    c = vec3(luma);
  }
  return clamp(c, 0.0, 1.0);
}

void main() {
  vec2 uv = v_uv;

  // 트랜지션 UV 왜곡 (Whip Pan / Zoom Punch / RGB Glitch)
  float tInv = 1.0 - u_transProg;
  if (u_transType == 2 && u_transProg < 1.0) {
    uv.x = fract(uv.x + tInv * tInv * 0.65);
  } else if (u_transType == 3 && u_transProg < 1.0) {
    float z = 1.0 + tInv * tInv * 0.45;
    uv = (uv - 0.5) / z + 0.5;
  } else if (u_transType == 5 && u_transProg < 1.0) {
    float slice = floor(uv.y * 24.0);
    float rnd = hash12(vec2(slice, floor(u_time * 30.0))) - 0.5;
    uv.x += rnd * tInv * 0.14;
  }

  // 렌즈 곡률 왜곡
  uv = applyLensDistortion(uv, u_distortion);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    outColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  // 방사형 RGB 색수차 (Chromatic Aberration)
  float caAmount = u_chromatic + (u_transType == 5 && u_transProg < 1.0 ? tInv * 0.025 : 0.0);
  vec2 dir = uv - 0.5;
  vec3 col;
  if (caAmount > 0.0002) {
    col.r = texture(u_tex, clamp(uv + dir * caAmount, 0.0, 1.0)).r;
    col.g = texture(u_tex, uv).g;
    col.b = texture(u_tex, clamp(uv - dir * caAmount, 0.0, 1.0)).b;
  } else {
    col = texture(u_tex, uv).rgb;
  }

  if (u_bypass < 0.5) {
    // 1) Exposure (EV)
    col *= pow(2.0, u_exposure);

    // 2) White Balance (Temp / Tint)
    col.r += u_temp * 0.14;
    col.b -= u_temp * 0.14;
    col.g -= u_tint * 0.10;
    col.r += u_tint * 0.05;
    col.b += u_tint * 0.05;

    // 3) DaVinci Lift / Gamma / Gain
    col = col * u_gain + u_lift;
    col = pow(max(col, 0.0001), 1.0 / max(u_gamma, vec3(0.2)));

    // 4) Shadows & Highlights Recovery
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float shadowMask = 1.0 - smoothstep(0.0, 0.5, luma);
    float highMask   = smoothstep(0.5, 1.0, luma);
    col += u_shadows * 0.25 * shadowMask;
    col += u_highlights * 0.25 * highMask;

    // 5) Contrast (Pivot 0.435)
    col = (col - 0.435) * u_contrast + 0.435;

    // 6) Saturation & Vibrance (Skin-safe boost)
    float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float maxC = max(col.r, max(col.g, col.b));
    float minC = min(col.r, min(col.g, col.b));
    float satWeight = 1.0 - (maxC - minC);
    float finalSat = max(0.0, u_saturation + u_vibrance * satWeight * 0.8);
    col = mix(vec3(l2), col, finalSat);

    // 7) 3D Film Stock Emulation
    if (u_filmStock > 0 && u_lutMix > 0.01) {
      vec3 filmCol = applyFilmStock(clamp(col, 0.0, 1.0), u_filmStock);
      col = mix(col, filmCol, u_lutMix);
    }
  }

  // 8) Filmic Halation (고광도 경계 붉은 유제 번짐)
  if (u_halation > 0.01) {
    vec2 px = (1.0 / max(u_resolution, vec2(1.0))) * 6.0;
    vec3 blur = (
      texture(u_tex, clamp(uv + vec2(px.x, 0.0), 0.0, 1.0)).rgb +
      texture(u_tex, clamp(uv - vec2(px.x, 0.0), 0.0, 1.0)).rgb +
      texture(u_tex, clamp(uv + vec2(0.0, px.y), 0.0, 1.0)).rgb +
      texture(u_tex, clamp(uv - vec2(0.0, px.y), 0.0, 1.0)).rgb
    ) * 0.25;
    float hi = smoothstep(0.68, 0.98, dot(blur, vec3(0.2126, 0.7152, 0.0722)));
    col += vec3(1.0, 0.24, 0.08) * hi * u_halation * 0.55;
  }

  // 9) Anamorphic Horizontal Streak Flare
  if (u_flare > 0.01) {
    float streak = 0.0;
    for (int i = -3; i <= 3; i++) {
      vec2 suv = clamp(uv + vec2(float(i) * 0.035, 0.0), 0.0, 1.0);
      float sl = dot(texture(u_tex, suv).rgb, vec3(0.2126, 0.7152, 0.0722));
      streak += smoothstep(0.78, 1.0, sl);
    }
    col += u_flareColor * (streak / 7.0) * u_flare * 0.75;
  }

  // 10) Film Grain (ISO Noise)
  if (u_grainAmount > 0.01) {
    vec2 gUv = floor(uv * u_resolution / max(u_grainSize, 0.5));
    float noise = (hash12(gUv + fract(u_time * 13.7)) - 0.5) * u_grainAmount * 0.22;
    col += vec3(noise);
  }

  // 11) Cinematic Vignette
  if (u_vignette > 0.01) {
    float dist = length((uv - 0.5) * vec2(1.15, 1.0));
    float vig = smoothstep(0.85, 0.85 - max(0.15, u_vigFeather * 0.65), dist);
    col *= mix(1.0, vig, u_vignette * 0.85);
  }

  // 12) Light / Dissolve Transitions
  float alpha = 1.0;
  if (u_transType == 1 && u_transProg < 1.0) {
    alpha = u_transProg;
  } else if (u_transType == 4 && u_transProg < 1.0) {
    // Film Burn Light Leak
    float burn = sin(u_transProg * 3.14159);
    col += vec3(1.0, 0.42, 0.08) * burn * 0.85;
  } else if (u_transType == 6 && u_transProg < 1.0) {
    // Anamorphic White Flash
    float flash = sin(u_transProg * 3.14159);
    col = mix(col, vec3(1.0), flash * 0.9);
  }

  outColor = vec4(clamp(col, 0.0, 1.0), alpha);
}
`;

const FILM_STOCK_ID = {
  none: 0,
  kodak_vision3: 1,
  kodak_2383: 1,
  kodak_portra: 2,
  fuji_eterna: 3,
  fuji_3513: 3,
  arri_alexa: 4,
  arri_709: 4,
  bleach_bypass: 5,
  teal_orange: 1,
  cinema_noir: 6,
  vintage_monochrome: 6
};

const TRANSITION_ID = {
  none: 0,
  cross_dissolve: 1,
  whip_pan_left: 2,
  zoom_punch: 3,
  film_burn: 4,
  rgb_glitch: 5,
  anamorphic_flash: 6
};

function hexToRgb01(hex = '#38BDF8') {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16) || 0x38bdf8;
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

/**
 * EffectsInspector.js(clip.colorGrade)와 ColorWheels.js(clip.color)의 파라미터를
 * 충돌 없이 단일 GPU 유니폼 스키마로 정규화합니다.
 */
export function normalizeClipGradeUniforms(clip = {}) {
  const cg = clip.colorGrade || {};
  const cw = clip.color || {};
  const fl = clip.filmic || {};
  const op = clip.optics || {};

  const tempNorm = cw.temperature !== undefined
    ? (cw.temperature - 6500) / 3500
    : (cg.temperature || 0) / 100;
  const tintNorm = ((cw.tint ?? cg.tint ?? 0) / 100);
  const exposure = cw.exposure ?? cg.exposure ?? 0;
  const contrast = cw.contrast ?? cg.contrast ?? 1.0;
  const saturation = (cw.saturation ?? cg.saturation ?? 100) / 100;
  const vibrance = (cw.colorBoost ?? cg.vibrance ?? 0) / 100;
  const shadows = (cw.shadows ?? cg.shadows ?? 0) / 100;
  const highlights = (cw.highlights ?? cg.highlights ?? 0) / 100;

  const liftMaster = (cw.lift || 0) / 250;
  const liftTint = cw.liftTint || { x: 0, y: 0 };
  const lift = [liftMaster + liftTint.x * 0.12, liftMaster - liftTint.y * 0.08, liftMaster - liftTint.x * 0.12];

  const gammaMaster = (cw.gamma ?? 100) / 100;
  const gammaTint = cw.gammaTint || { x: 0, y: 0 };
  const gamma = [
    Math.max(0.25, gammaMaster + gammaTint.x * 0.2),
    Math.max(0.25, gammaMaster - gammaTint.y * 0.15),
    Math.max(0.25, gammaMaster - gammaTint.x * 0.2)
  ];

  const gainMaster = ((cw.gain ?? 100) / 100) * ((cw.offset ?? 100) / 100);
  const gainTint = cw.gainTint || { x: 0, y: 0 };
  const gain = [gainMaster + gainTint.x * 0.22, gainMaster - gainTint.y * 0.15, gainMaster - gainTint.x * 0.22];

  const stockKey = (fl.stock && fl.stock !== 'none') ? fl.stock : (cw.lut || 'none');

  return {
    bypass: clip.colorBypass ? 1.0 : 0.0,
    exposure,
    contrast,
    saturation,
    vibrance,
    temp: tempNorm,
    tint: tintNorm,
    shadows,
    highlights,
    lift,
    gamma,
    gain,
    filmStock: FILM_STOCK_ID[stockKey] || 0,
    lutMix: ((fl.lutMix ?? cw.lutMix ?? 100) / 100),
    halation: (fl.halationStrength || 0) / 100,
    grainAmount: (fl.grainAmount || 0) / 100,
    grainSize: fl.grainSize || 1.0,
    distortion: (op.distortion || 0) / 100,
    chromatic: (op.chromatic || 0) / 1000,
    vignette: (op.vignetteAmount || 0) / 100,
    vigFeather: (op.vignetteFeather ?? 60) / 100,
    flare: (op.anamorphicStreak || 0) / 100,
    flareColor: hexToRgb01(op.streakColor || '#38BDF8')
  };
}

export class CinemaWebGLRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    this.ready = false;
    if (!this.gl) return;
    this._initPipeline();
  }

  _compile(type, src) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('[CinemaWebGLRenderer] Shader compile error:', gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  }

  _initPipeline() {
    const gl = this.gl;
    const vs = this._compile(gl.VERTEX_SHADER, VERT_SHADER_SRC);
    const fs = this._compile(gl.FRAGMENT_SHADER, FRAG_SHADER_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('[CinemaWebGLRenderer] Program link error:', gl.getProgramInfoLog(prog));
      return;
    }

    this.program = prog;
    gl.useProgram(prog);

    // Fullscreen quad (x, y, u, v)
    const quad = new Float32Array([
      -1, -1, 0, 1,
       1, -1, 1, 1,
      -1,  1, 0, 0,
       1,  1, 1, 0
    ]);
    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'a_pos');
    const aUv = gl.getAttribLocation(prog, 'a_uv');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);

    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.u = {};
    [
      'u_resolution', 'u_time', 'u_bypass', 'u_exposure', 'u_contrast', 'u_saturation',
      'u_vibrance', 'u_temp', 'u_tint', 'u_shadows', 'u_highlights', 'u_lift', 'u_gamma',
      'u_gain', 'u_filmStock', 'u_lutMix', 'u_halation', 'u_grainAmount', 'u_grainSize',
      'u_distortion', 'u_chromatic', 'u_vignette', 'u_vigFeather', 'u_flare', 'u_flareColor',
      'u_transType', 'u_transProg'
    ].forEach((name) => {
      this.u[name] = gl.getUniformLocation(prog, name);
    });

    this.ready = true;
  }

  /**
   * 비디오/이미지/캔버스 프레임을 GPU 셰이더로 60fps 실시간 렌더링
   */
  renderFrame(mediaSource, clip, playheadSec = 0) {
    if (!this.ready || !mediaSource) return false;
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);

    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mediaSource);

    const g = normalizeClipGradeUniforms(clip);
    const clipLocalTime = Math.max(0, playheadSec - (clip?.start || 0));
    const transDur = Math.max(0.1, clip?.transitionDuration ?? 0.45);
    const transProg = Math.min(1.0, clipLocalTime / transDur);
    const transId = TRANSITION_ID[clip?.transition || 'none'] || 0;

    gl.uniform2f(this.u.u_resolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.u_time, playheadSec);
    gl.uniform1f(this.u.u_bypass, g.bypass);
    gl.uniform1f(this.u.u_exposure, g.exposure);
    gl.uniform1f(this.u.u_contrast, g.contrast);
    gl.uniform1f(this.u.u_saturation, g.saturation);
    gl.uniform1f(this.u.u_vibrance, g.vibrance);
    gl.uniform1f(this.u.u_temp, g.temp);
    gl.uniform1f(this.u.u_tint, g.tint);
    gl.uniform1f(this.u.u_shadows, g.shadows);
    gl.uniform1f(this.u.u_highlights, g.highlights);
    gl.uniform3fv(this.u.u_lift, g.lift);
    gl.uniform3fv(this.u.u_gamma, g.gamma);
    gl.uniform3fv(this.u.u_gain, g.gain);
    gl.uniform1i(this.u.u_filmStock, g.filmStock);
    gl.uniform1f(this.u.u_lutMix, g.lutMix);
    gl.uniform1f(this.u.u_halation, g.halation);
    gl.uniform1f(this.u.u_grainAmount, g.grainAmount);
    gl.uniform1f(this.u.u_grainSize, g.grainSize);
    gl.uniform1f(this.u.u_distortion, g.distortion);
    gl.uniform1f(this.u.u_chromatic, g.chromatic);
    gl.uniform1f(this.u.u_vignette, g.vignette);
    gl.uniform1f(this.u.u_vigFeather, g.vigFeather);
    gl.uniform1f(this.u.u_flare, g.flare);
    gl.uniform3fv(this.u.u_flareColor, g.flareColor);
    gl.uniform1i(this.u.u_transType, transId);
    gl.uniform1f(this.u.u_transProg, transProg);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }

  dispose() {
    if (!this.gl) return;
    if (this.texture) this.gl.deleteTexture(this.texture);
    if (this.vbo) this.gl.deleteBuffer(this.vbo);
    if (this.program) this.gl.deleteProgram(this.program);
    this.ready = false;
  }
}