// src/components/BlossomPhotorealAssets.js
// Blossom Atelier v29 Photoreal Master — 통합 실사 프로시저럴 PBR 에셋 & 건축 도면 엔진
// 1. 발포세라믹 16종 고해상도(256×256) 실사 소품 스프라이트 렌더러 (보태니컬/유리/자연석/오브제)
// 2. 토퍼 20종 멀티레이어(다층 색지·호일·글리터·홀로그램) 파츠 + 10장르/4스타일 상업용 완제품 구도 프리셋
// 3. 글라스아트 5단계 3D 등각투상 스테인드글라스 프리뷰 + CAD 정밀 치수 도면 + 전체 연결 전개도 SVG 엔진
// 4. 슈링클스 10종 부티크 핸드메이드 일러스트 스탬프 (256×256 투명 PNG)
// 5. 제스모나이트 실시간 프로시저럴 석재(테라조·마블·차콜·골드리프·컬러블록) 표면 & 몰드 썸네일 렌더러

// 결정론적 난수 생성기 (깜박임 없는 정교한 수공예 텍스처)
export function mulberry32(seed = 1) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgbTuple(hex = '#888888') {
  const clean = String(hex || '#888888').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '8');
  return [
    parseInt(full.slice(0, 2), 16) || 136,
    parseInt(full.slice(2, 4), 16) || 136,
    parseInt(full.slice(4, 6), 16) || 136
  ];
}

function rgbaStr(hex, a = 1) {
  const [r, g, b] = hexToRgbTuple(hex);
  return `rgba(${r},${g},${b},${a})`;
}

function mixHex(h1, h2, t = 0.5) {
  const [r1, g1, b1] = hexToRgbTuple(h1);
  const [r2, g2, b2] = hexToRgbTuple(h2);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(r1 + (r2 - r1) * k)},${Math.round(g1 + (g2 - g1) * k)},${Math.round(b1 + (b2 - b1) * k)})`;
}

// 공용 카드스톡/종이 미세 텍스처 캐시
const FOAM_SPRITE_CACHE = {};
const FOAM_IMG_CACHE = {};
const TOPPER_THUMB_CACHE = {};
const SHRINK_STAMP_CACHE = {};
const JESMO_PREVIEW_CACHE = {};

// =====================================================================
// [1] 발포세라믹 16종 고해상도(256×256) 실사 소품 프로시저럴 렌더러
// =====================================================================
function paintGroundContactShadow(ctx, cx, cy, rx, ry, alpha = 0.24) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.1, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, `rgba(24,18,12,${alpha})`);
  g.addColorStop(0.58, `rgba(24,18,12,${alpha * 0.45})`);
  g.addColorStop(1, 'rgba(24,18,12,0)');
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintSucculent(ctx, S) {
  const rng = mulberry32(101);
  const cx = S * 0.5, cy = S * 0.54;
  paintGroundContactShadow(ctx, cx, cy + 54, 88, 28, 0.28);

  // 피보나치 황금각 로제트 44장 다육이 잎 (바깥 어두운 잎 -> 안쪽 분홍 팁·백분 새순)
  const total = 44;
  for (let i = 0; i < total; i++) {
    const t = i / (total - 1); // 0 = outer, 1 = inner bud
    const angle = i * 2.39996 + (rng() - 0.5) * 0.08;
    const dist = (1 - Math.pow(t, 0.88)) * 62 + 2;
    const leafLen = (1 - t * 0.62) * 58 + 14;
    const leafW = (1 - t * 0.54) * 30 + 8;
    const lx = cx + Math.cos(angle) * dist * 0.48;
    const ly = cy + Math.sin(angle) * dist * 0.36 - t * 20;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle + Math.PI / 2);

    // 잎 뒤쪽 그림자
    ctx.fillStyle = 'rgba(22,38,24,0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-leafW * 0.85, -leafLen * 0.3, -leafW * 0.72, -leafLen * 0.85, 0, -leafLen - 2);
    ctx.bezierCurveTo(leafW * 0.72, -leafLen * 0.85, leafW * 0.85, -leafLen * 0.3, 0, 6);
    ctx.fill();

    // 통통한 잎 바디 (세이지 -> 파우더 블루그린 -> 블러시 코랄 팁)
    const g = ctx.createLinearGradient(0, 4, 0, -leafLen);
    g.addColorStop(0, mixHex('#405F45', '#688F6B', t));
    g.addColorStop(0.55, mixHex('#6C946B', '#A3C49E', t));
    g.addColorStop(0.86, mixHex('#93B88E', '#CBE0C1', t));
    g.addColorStop(1, mixHex('#B87D7B', '#DF9B9E', t));

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-leafW * 0.82, -leafLen * 0.25, -leafW * 0.78, -leafLen * 0.82, 0, -leafLen);
    ctx.bezierCurveTo(leafW * 0.78, -leafLen * 0.82, leafW * 0.82, -leafLen * 0.25, 0, 4);
    ctx.fill();

    // 잎 중앙 백분(Farina) 하이라이트 & 잎끝 미세 점
    ctx.strokeStyle = `rgba(248,252,244,${0.18 + t * 0.22})`;
    ctx.lineWidth = Math.max(0.8, leafW * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, -leafLen * 0.14);
    ctx.quadraticCurveTo(-leafW * 0.18, -leafLen * 0.56, 0, -leafLen * 0.88);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(42,66,44,0.34)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-leafW * 0.82, -leafLen * 0.25, -leafW * 0.78, -leafLen * 0.82, 0, -leafLen);
    ctx.bezierCurveTo(leafW * 0.78, -leafLen * 0.82, leafW * 0.82, -leafLen * 0.25, 0, 4);
    ctx.stroke();

    // 잎끝 코랄 레드 팁
    ctx.fillStyle = `rgba(182,78,84,${0.55 + t * 0.35})`;
    ctx.beginPath();
    ctx.arc(0, -leafLen + 1.5, Math.max(1.2, 2.2 - t * 0.8), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function paintMiniBench(ctx, S) {
  const rng = mulberry32(102);
  paintGroundContactShadow(ctx, S * 0.5, S * 0.82, 92, 20, 0.26);

  // 3/4 원근감 있는 빈티지 화이트 미니 우드벤치 (나뭇결 + 베벨 모서리 + 나사못 디테일)
  const drawWoodPlank = (x1, y1, x2, y2, x3, y3, x4, y4, topCol, sideCol, depth = 7) => {
    // 옆면/아랫면 두께
    ctx.fillStyle = sideCol;
    ctx.beginPath();
    ctx.moveTo(x4, y4);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x3, y3 + depth);
    ctx.lineTo(x4, y4 + depth);
    ctx.closePath();
    ctx.fill();

    // 상판 면
    const g = ctx.createLinearGradient(x1, y1, x3, y3);
    g.addColorStop(0, topCol);
    g.addColorStop(0.5, '#FAF8F3');
    g.addColorStop(1, mixHex(topCol, '#CFC7B8', 0.45));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    ctx.fill();

    // 미세 나뭇결 선
    ctx.strokeStyle = 'rgba(138,122,102,0.16)';
    ctx.lineWidth = 0.8;
    for (let k = 1; k <= 2; k++) {
      const f = k / 3;
      ctx.beginPath();
      ctx.moveTo(x1 + (x4 - x1) * f, y1 + (y4 - y1) * f);
      ctx.lineTo(x2 + (x3 - x2) * f, y2 + (y3 - y2) * f);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(110,98,84,0.38)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath();
    ctx.stroke();
  };

  // 뒷다리
  ctx.fillStyle = '#D5CEC2';
  ctx.strokeStyle = '#8F8578';
  ctx.lineWidth = 1;
  ctx.fillRect(54, 62, 13, 130); ctx.strokeRect(54, 62, 13, 130);
  ctx.fillRect(190, 56, 13, 130); ctx.strokeRect(190, 56, 13, 130);

  // 등받이 가로 슬랫 2장 (원근 경사)
  drawWoodPlank(50, 72, 206, 64, 206, 90, 50, 98, '#F5F2EB', '#CFC8BA', 5);
  drawWoodPlank(50, 108, 206, 100, 206, 126, 50, 134, '#EFECE4', '#C8C0B2', 5);

  // 하부 X 크로스 보강재
  ctx.strokeStyle = '#C9C1B3';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(60, 168); ctx.lineTo(192, 194);
  ctx.moveTo(192, 162); ctx.lineTo(60, 198);
  ctx.stroke();
  ctx.strokeStyle = '#9D9385';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(60, 164.5); ctx.lineTo(192, 190.5);
  ctx.stroke();

  // 좌판 슬랫 2장 (3/4 입체감)
  drawWoodPlank(44, 146, 208, 138, 218, 152, 54, 160, '#F7F4EE', '#D1C9BC', 8);
  drawWoodPlank(34, 158, 198, 150, 212, 166, 46, 174, '#FFFFFF', '#CCC3B5', 10);

  // 앞다리 + 측면 팔걸이
  ctx.fillStyle = '#EFECE5';
  ctx.fillRect(42, 168, 14, 42); ctx.strokeRect(42, 168, 14, 42);
  ctx.fillRect(198, 158, 14, 44); ctx.strokeRect(198, 158, 14, 44);

  // 빈티지 황동/다크 나사못 점 찍기
  [[59, 82], [196, 75], [59, 118], [196, 111], [49, 167], [205, 159]].forEach(([sx, sy]) => {
    ctx.fillStyle = '#7E7466';
    ctx.beginPath(); ctx.arc(sx + (rng() - 0.5) * 0.4, sy, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(sx - 0.6, sy - 0.6, 0.8, 0, Math.PI * 2); ctx.fill();
  });
}

function paintMossBush(ctx, S) {
  const rng = mulberry32(103);
  const cx = S * 0.5, cy = S * 0.56;
  paintGroundContactShadow(ctx, cx, cy + 54, 88, 26, 0.28);

  // 스칸디아모스 460개 미세 프론드(산호형 이끼 덤불) — 하단 라임그린 AO + 상단 마젠타/로즈 클러스터
  const drawFrond = (x, y, r, baseHex, darkHex, hiHex) => {
    ctx.fillStyle = darkHex;
    ctx.beginPath();
    ctx.arc(x + 1.2, y + 2.2, r * 1.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = baseHex;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // 산호형 미세 싹 3개
    for (let k = 0; k < 3; k++) {
      const a = rng() * Math.PI * 2;
      ctx.fillStyle = k === 0 ? hiHex : baseHex;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.45, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // 하부 베이스 볼륨 (라임 그린)
  for (let i = 0; i < 230; i++) {
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const x = cx + Math.cos(a) * rad * 82;
    const y = cy + 16 + Math.sin(a) * rad * 44 - (1 - rad) * 24;
    const depth = Math.max(0, Math.min(1, (cy + 58 - y) / 95));
    const r = 4.2 + rng() * 6.4;
    drawFrond(
      x, y, r,
      mixHex('#3B6D1B', '#7EB83B', depth),
      mixHex('#1E3B0C', '#345E16', depth),
      mixHex('#699E2C', '#C4EB71', depth)
    );
  }
  // 상부 포인트 군집 (마젠타/버건디로즈 스칸디아모스)
  for (let i = 0; i < 230; i++) {
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const x = cx + Math.cos(a) * rad * 72 + Math.sin(a * 3) * 6;
    const y = cy - 18 + Math.sin(a) * rad * 48 - (1 - rad) * 22;
    const depth = Math.max(0, Math.min(1, (cy + 28 - y) / 98));
    const r = 4.0 + rng() * 6.0;
    drawFrond(
      x, y, r,
      mixHex('#8E1851', '#DC3E87', depth),
      mixHex('#4A0928', '#751142', depth),
      mixHex('#BA2E6F', '#F9A2CB', depth)
    );
  }
}

function paintCeramicBuddy(ctx, S) {
  const rng = mulberry32(104);
  const cx = S * 0.5;
  paintGroundContactShadow(ctx, cx, S * 0.85, 62, 16, 0.28);

  // 물레 성형 반무광 스톤웨어 미니 달토끼 오브제 (얼룩말/만화 얼굴 0%, 북유럽 철분 반점 도자기 질감!)
  const bodyGrad = ctx.createRadialGradient(cx - 24, 108, 10, cx, 146, 86);
  bodyGrad.addColorStop(0, '#FDFBF6');
  bodyGrad.addColorStop(0.55, '#E9E2D7');
  bodyGrad.addColorStop(1, '#BFB4A5');

  // 귀 (비대칭 조각 느낌)
  [[-22, -8, -0.14], [18, -10, 0.16]].forEach(([ox, oy, rot]) => {
    ctx.save();
    ctx.translate(cx + ox, 98 + oy);
    ctx.rotate(rot);
    const eg = ctx.createLinearGradient(-14, 0, 14, 0);
    eg.addColorStop(0, '#CFC5B8');
    eg.addColorStop(0.42, '#F7F3EC');
    eg.addColorStop(1, '#B8AC9D');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.ellipse(0, -28, 13, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    // 귀 안쪽 음영
    ctx.fillStyle = 'rgba(148,131,115,0.28)';
    ctx.beginPath();
    ctx.ellipse(1, -26, 6.2, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 굽(유약 안 바른 바닥 테라코타 링)
  ctx.fillStyle = '#B7A793';
  ctx.beginPath();
  ctx.ellipse(cx, 214, 42, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 도자기 몸통
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 42, 212);
  ctx.bezierCurveTo(cx - 60, 178, cx - 58, 128, cx - 34, 104);
  ctx.bezierCurveTo(cx - 24, 84, cx + 24, 84, cx + 34, 104);
  ctx.bezierCurveTo(cx + 58, 128, cx + 60, 178, cx + 42, 212);
  ctx.quadraticCurveTo(cx, 224, cx - 42, 212);
  ctx.closePath();
  ctx.fill();

  // 머리 조각 볼륨 (목라인 음영)
  const headGrad = ctx.createRadialGradient(cx - 12, 78, 6, cx, 92, 42);
  headGrad.addColorStop(0, '#FFFFFF');
  headGrad.addColorStop(0.65, '#ECE5DA');
  headGrad.addColorStop(1, '#C5B9AA');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(cx, 92, 36, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  // 물레 가로 선 + 스톤웨어 철분 반점(Iron Speckles)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, 152, 54, 68, 0, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 160; i++) {
    const sx = cx + (rng() - 0.5) * 108;
    const sy = 50 + rng() * 168;
    ctx.fillStyle = `rgba(92,76,62,${0.18 + rng() * 0.42})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.7 + rng() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 미니멀 조형 하이라이트 & 점 눈매(과하지 않은 도예 오브제 마감)
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.beginPath();
  ctx.ellipse(cx - 22, 138, 9, 26, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3B342E';
  ctx.beginPath(); ctx.arc(cx - 11, 92, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 11, 92, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8F7A6E';
  ctx.beginPath(); ctx.ellipse(cx, 98.5, 3.2, 2.0, 0, 0, Math.PI * 2); ctx.fill();
}

function paintGlassCandle(ctx, S) {
  const cx = S * 0.5;
  paintGroundContactShadow(ctx, cx, S * 0.85, 68, 17, 0.28);

  // 따뜻한 내부 글로우 아우라
  const aura = ctx.createRadialGradient(cx, 88, 6, cx, 98, 92);
  aura.addColorStop(0, 'rgba(255,232,148,0.48)');
  aura.addColorStop(0.5, 'rgba(245,158,11,0.16)');
  aura.addColorStop(1, 'rgba(245,158,11,0)');
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(cx, 96, 92, 0, Math.PI * 2); ctx.fill();

  // 두꺼운 플루티드 유리 텀블러 몸통
  const gGlass = ctx.createLinearGradient(58, 70, 198, 210);
  gGlass.addColorStop(0, 'rgba(210,232,242,0.75)');
  gGlass.addColorStop(0.2, 'rgba(255,255,255,0.45)');
  gGlass.addColorStop(0.55, 'rgba(195,218,232,0.28)');
  gGlass.addColorStop(0.85, 'rgba(255,255,255,0.52)');
  gGlass.addColorStop(1, 'rgba(130,162,182,0.62)');

  ctx.fillStyle = gGlass;
  ctx.beginPath();
  ctx.moveTo(58, 86);
  ctx.lineTo(198, 86);
  ctx.lineTo(186, 208);
  ctx.quadraticCurveTo(cx, 224, 70, 208);
  ctx.closePath();
  ctx.fill();

  // 내부 천연 비즈왁스 캔들 (따뜻한 아이보리 + 상단 촛농 풀)
  const gWax = ctx.createLinearGradient(70, 134, 186, 204);
  gWax.addColorStop(0, '#FCF2DC');
  gWax.addColorStop(0.45, '#F0DFBA');
  gWax.addColorStop(1, '#CEB588');
  ctx.fillStyle = gWax;
  ctx.beginPath();
  ctx.moveTo(68, 134);
  ctx.lineTo(188, 134);
  ctx.lineTo(180, 198);
  ctx.quadraticCurveTo(cx, 212, 76, 198);
  ctx.closePath();
  ctx.fill();

  // 녹은 왁스 표면 반사광
  ctx.fillStyle = 'rgba(255,248,224,0.92)';
  ctx.beginPath();
  ctx.ellipse(cx, 134, 60, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,204,102,0.38)';
  ctx.beginPath();
  ctx.ellipse(cx, 134, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 플루티드(세로 골) 유리 굴절 하이라이트
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const xTop = 68 + t * 120;
    const xBot = 78 + t * 100;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.52)' : 'rgba(110,142,162,0.22)';
    ctx.lineWidth = i % 2 === 0 ? 3.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(xTop, 92);
    ctx.lineTo(xBot, 204);
    ctx.stroke();
  }

  // 두꺼운 유리 바닥 굴절 링
  ctx.fillStyle = 'rgba(220,236,246,0.55)';
  ctx.beginPath();
  ctx.ellipse(cx, 204, 58, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // 윗면 유리 림 (메니스커스)
  ctx.strokeStyle = 'rgba(112,138,156,0.68)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.ellipse(cx, 86, 70, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(cx, 85, 68, 11.5, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // 탄 심지 & 3중 실사 불꽃
  ctx.strokeStyle = '#382B22';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, 134);
  ctx.quadraticCurveTo(cx - 2, 120, cx + 1.5, 108);
  ctx.stroke();

  const fOuter = ctx.createRadialGradient(cx, 88, 2, cx, 88, 28);
  fOuter.addColorStop(0, '#FFFDF0');
  fOuter.addColorStop(0.35, '#FDE047');
  fOuter.addColorStop(0.7, '#F59E0B');
  fOuter.addColorStop(1, 'rgba(234,88,12,0)');
  ctx.fillStyle = fOuter;
  ctx.beginPath();
  ctx.moveTo(cx, 54);
  ctx.bezierCurveTo(cx + 22, 86, cx + 20, 114, cx, 116);
  ctx.bezierCurveTo(cx - 20, 114, cx - 22, 86, cx, 54);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(cx, 78);
  ctx.bezierCurveTo(cx + 7, 94, cx + 6, 108, cx, 110);
  ctx.bezierCurveTo(cx - 6, 108, cx - 7, 94, cx, 78);
  ctx.fill();
}

function paintTillandsia(ctx, S) {
  const rng = mulberry32(106);
  const cx = S * 0.5, cy = S * 0.78;
  paintGroundContactShadow(ctx, cx, cy + 16, 68, 18, 0.25);

  // 34개 실버리 세이지 + 붉은 블러시 팁 아치형 이오난사 잎
  for (let i = 0; i < 34; i++) {
    const t = i / 33; // 0 = back/outer, 1 = inner upright blush
    const side = (i % 2 === 0 ? -1 : 1) * (1 - t * 0.72);
    const spread = (rng() - 0.5) * 18 + side * (78 - t * 38);
    const height = 108 + (1 - Math.abs(spread) / 110) * 62 + rng() * 14;
    const width = 10 + (1 - t) * 11;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - width * 0.65, cy);
    ctx.quadraticCurveTo(cx + spread * 0.42 - width * 0.35, cy - height * 0.56, cx + spread, cy - height);
    ctx.quadraticCurveTo(cx + spread * 0.42 + width * 0.45, cy - height * 0.52, cx + width * 0.65, cy);
    ctx.closePath();

    const g = ctx.createLinearGradient(cx, cy, cx + spread, cy - height);
    g.addColorStop(0, '#44583D');
    g.addColorStop(0.45, t > 0.55 ? '#8FA27E' : '#6C8461');
    g.addColorStop(0.78, t > 0.5 ? '#C48A8E' : '#A9BBA0');
    g.addColorStop(1, t > 0.45 ? '#D46E78' : '#CCD8C4');
    ctx.fillStyle = g;
    ctx.fill();

    // 은빛 트리콤(미세 솜털 입자)
    ctx.strokeStyle = 'rgba(244,248,240,0.32)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.quadraticCurveTo(cx + spread * 0.42, cy - height * 0.54, cx + spread * 0.96, cy - height * 0.96);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(38,54,36,0.32)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }
}

function paintEucalyptus(ctx, S) {
  const rng = mulberry32(107);
  paintGroundContactShadow(ctx, S * 0.52, S * 0.88, 42, 10, 0.16);

  // 우아한 곡선형 우디 줄기
  ctx.strokeStyle = '#5B6251';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(126, 232);
  ctx.bezierCurveTo(116, 178, 142, 108, 128, 28);
  ctx.stroke();

  const leaves = [
    [122, 198, -32, 34, 24, -0.55],
    [128, 182, 30, 34, 24, 0.5],
    [122, 158, -36, 36, 25, -0.45],
    [134, 142, 34, 35, 24, 0.42],
    [126, 118, -34, 33, 22, -0.42],
    [136, 102, 32, 32, 22, 0.38],
    [128, 82, -28, 28, 19, -0.38],
    [134, 68, 26, 27, 18, 0.36],
    [128, 48, -20, 22, 16, -0.35],
    [132, 42, 18, 20, 15, 0.3],
    [128, 24, 0, 19, 22, -0.05]
  ];

  leaves.forEach(([sx, sy, dx, rx, ry, rot], i) => {
    const lx = sx + dx;
    const ly = sy - 4;
    // 잎자루
    ctx.strokeStyle = '#6A745F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot + (rng() - 0.5) * 0.08);
    const g = ctx.createRadialGradient(-rx * 0.25, -ry * 0.25, 2, 0, 0, Math.max(rx, ry));
    const base = i % 2 === 0 ? '#78917A' : '#8FA690';
    g.addColorStop(0, mixHex(base, '#DCE6DA', 0.42));
    g.addColorStop(0.65, base);
    g.addColorStop(1, mixHex(base, '#3D5040', 0.42));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // 잎 중앙 맥 & 측맥
    ctx.strokeStyle = 'rgba(232,240,226,0.52)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-rx * 0.72, 0); ctx.lineTo(rx * 0.72, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,240,226,0.28)';
    ctx.lineWidth = 0.8;
    [-0.3, 0, 0.3].forEach((f) => {
      ctx.beginPath(); ctx.moveTo(rx * f, 0); ctx.lineTo(rx * (f + 0.25), -ry * 0.48); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx * f, 0); ctx.lineTo(rx * (f + 0.25), ry * 0.48); ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(54,70,56,0.36)';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  });
}

function paintCotton(ctx, S) {
  const rng = mulberry32(108);
  const cx = S * 0.5, cy = S * 0.48;
  paintGroundContactShadow(ctx, cx, S * 0.86, 48, 12, 0.2);

  // 우디 줄기 + 마른 꽃받침(Calyx bracts)
  ctx.strokeStyle = '#5D4532';
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 4, 226);
  ctx.quadraticCurveTo(cx - 2, 188, cx, 152);
  ctx.stroke();

  const bracts = [
    [-58, 148, -22, 118, cx - 10, 162],
    [58, 146, 22, 116, cx + 10, 162],
    [-26, 174, -8, 128, cx, 170],
    [28, 172, 10, 128, cx, 170]
  ];
  bracts.forEach(([x1, y1, cx1, cy1, x2, y2]) => {
    ctx.fillStyle = '#5B402D';
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.quadraticCurveTo(cx1, cy1 + 12, x1, y1);
    ctx.quadraticCurveTo(cx1 + 10, cy1 + 26, x2, y2 - 12);
    ctx.closePath();
    ctx.fill();
  });

  // 4개 로브 + 160개 솜결 구름 레이어
  const lobes = [
    [cx - 38, cy + 8, 42],
    [cx + 38, cy + 8, 42],
    [cx, cy - 32, 46],
    [cx, cy + 28, 38]
  ];
  lobes.forEach(([lx, ly, r]) => {
    const g = ctx.createRadialGradient(lx - r * 0.22, ly - r * 0.25, 4, lx, ly, r * 1.15);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.68, '#F6F1E8');
    g.addColorStop(1, '#CFC4B5');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.fill();
  });

  for (let i = 0; i < 160; i++) {
    const lb = lobes[i % lobes.length];
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * lb[2] * 0.92;
    const wx = lb[0] + Math.cos(a) * rad;
    const wy = lb[1] + Math.sin(a) * rad;
    const wr = 5 + rng() * 11;
    const shade = rng();
    ctx.fillStyle = shade > 0.35 ? `rgba(255,253,249,${0.26 + rng() * 0.35})` : `rgba(182,169,152,${0.12 + rng() * 0.14})`;
    ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.fill();
  }
  // 미세 섬유질 가닥
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 28; i++) {
    const a = rng() * Math.PI * 2;
    const r0 = 42 + rng() * 24;
    const x0 = cx + Math.cos(a) * r0;
    const y0 = cy + Math.sin(a) * r0 * 0.85;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + Math.cos(a + 0.4) * 8, y0 + Math.sin(a + 0.4) * 8, x0 + Math.cos(a) * 14, y0 + Math.sin(a) * 14);
    ctx.stroke();
  }
}

function paintLagurus(ctx, S) {
  const rng = mulberry32(109);
  paintGroundContactShadow(ctx, S * 0.5, S * 0.88, 52, 11, 0.18);

  const heads = [
    [76, 98, -0.32, 18, 38],
    [104, 68, -0.14, 21, 46],
    [134, 58, 0.06, 22, 48],
    [164, 78, 0.24, 19, 42],
    [184, 112, 0.38, 17, 36]
  ];
  heads.forEach(([hx, hy, ang, rx, ry]) => {
    // 줄기
    ctx.strokeStyle = '#9D8E78';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(128, 228);
    ctx.quadraticCurveTo(128 + (hx - 128) * 0.35, 160, hx, hy + ry * 0.6);
    ctx.stroke();

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang);
    // 중심 이삭 볼륨
    const g = ctx.createRadialGradient(-rx * 0.2, -ry * 0.25, 3, 0, 0, ry * 1.1);
    g.addColorStop(0, '#FFFDF7');
    g.addColorStop(0.65, '#ECE3D3');
    g.addColorStop(1, '#CBBDA7');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.72, ry * 0.82, 0, 0, Math.PI * 2); ctx.fill();

    // 솜털 미세 가닥 60개씩
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const ex = Math.cos(a) * rx * 0.68;
      const ey = Math.sin(a) * ry * 0.78;
      const out = 6 + rng() * 9;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,253,248,0.85)' : 'rgba(196,181,158,0.65)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(ex * 0.55, ey * 0.55);
      ctx.lineTo(ex + Math.cos(a) * out, ey + Math.sin(a) * out - 3);
      ctx.stroke();
    }
    ctx.restore();
  });
}

function paintCinnamon(ctx, S) {
  const rng = mulberry32(110);
  paintGroundContactShadow(ctx, S * 0.5, S * 0.84, 78, 18, 0.26);

  const sticks = [
    { x: 84, y: 126, w: 32, h: 172, rot: -0.22, c1: '#7D4728', c2: '#A5633B' },
    { x: 170, y: 130, w: 30, h: 168, rot: 0.2, c1: '#6D3D22', c2: '#915532' },
    { x: 118, y: 124, w: 34, h: 184, rot: -0.06, c1: '#8D5230', c2: '#B9744A' },
    { x: 146, y: 128, w: 31, h: 176, rot: 0.08, c1: '#784426', c2: '#9E5E37' }
  ];

  sticks.forEach((st) => {
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(st.rot);
    const g = ctx.createLinearGradient(-st.w / 2, 0, st.w / 2, 0);
    g.addColorStop(0, '#462411');
    g.addColorStop(0.28, st.c2);
    g.addColorStop(0.55, st.c1);
    g.addColorStop(0.82, st.c2);
    g.addColorStop(1, '#3B1E0D');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-st.w / 2, -st.h / 2, st.w, st.h, 8);
    ctx.fill();

    // 세로 나무껍질 결
    for (let k = 0; k < 12; k++) {
      const lx = -st.w / 2 + 3 + rng() * (st.w - 6);
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(54,26,11,0.45)' : 'rgba(222,175,134,0.22)';
      ctx.lineWidth = 0.8 + rng() * 1.1;
      ctx.beginPath();
      ctx.moveTo(lx, -st.h / 2 + 8);
      ctx.bezierCurveTo(lx + (rng() - 0.5) * 4, -20, lx + (rng() - 0.5) * 4, 20, lx, st.h / 2 - 8);
      ctx.stroke();
    }

    // 위쪽 이중 말림 속껍질 단면
    ctx.fillStyle = '#361A0C';
    ctx.beginPath(); ctx.ellipse(0, -st.h / 2 + 5, st.w * 0.48, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#C48A5A';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.ellipse(-3, -st.h / 2 + 5, st.w * 0.28, 5, 0, 0, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(4, -st.h / 2 + 5, st.w * 0.16, 3.2, 0, 0, Math.PI * 1.8); ctx.stroke();
    ctx.restore();
  });

  // 마끈(Jute twine) 3바퀴 감기 + 리본 매듭
  [124, 134, 144].forEach((yy) => {
    ctx.strokeStyle = '#C8B08C';
    ctx.lineWidth = 6.0;
    ctx.beginPath();
    ctx.moveTo(64, yy - 3);
    ctx.quadraticCurveTo(128, yy + 10, 192, yy - 2);
    ctx.stroke();
    ctx.strokeStyle = '#856B49';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  });
  // 매듭 보우
  ctx.strokeStyle = '#C2A780';
  ctx.lineWidth = 5.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 136); ctx.bezierCurveTo(96, 118, 92, 148, 128, 138);
  ctx.moveTo(128, 136); ctx.bezierCurveTo(160, 118, 164, 148, 128, 138);
  ctx.moveTo(128, 138); ctx.quadraticCurveTo(116, 158, 108, 174);
  ctx.moveTo(128, 138); ctx.quadraticCurveTo(140, 158, 150, 172);
  ctx.stroke();
  ctx.fillStyle = '#B89B72';
  ctx.beginPath(); ctx.arc(128, 136, 7, 0, Math.PI * 2); ctx.fill();
}

function paintBasaltStone(ctx, S) {
  const rng = mulberry32(111);
  paintGroundContactShadow(ctx, S * 0.5, S * 0.78, 92, 24, 0.34);

  const traceRock = () => {
    ctx.beginPath();
    ctx.moveTo(34, 158);
    ctx.bezierCurveTo(22, 124, 48, 72, 98, 56);
    ctx.bezierCurveTo(142, 42, 192, 62, 214, 106);
    ctx.bezierCurveTo(232, 142, 216, 186, 168, 196);
    ctx.bezierCurveTo(118, 206, 52, 198, 34, 158);
    ctx.closePath();
  };

  ctx.save();
  const g = ctx.createRadialGradient(92, 86, 18, 130, 138, 115);
  g.addColorStop(0, '#696D72');
  g.addColorStop(0.55, '#43464A');
  g.addColorStop(1, '#232528');
  ctx.fillStyle = g;
  traceRock();
  ctx.fill();
  ctx.clip();

  // 암석 각면 음영
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath(); ctx.moveTo(42, 96); ctx.lineTo(148, 52); ctx.lineTo(126, 118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.moveTo(126, 118); ctx.lineTo(224, 146); ctx.lineTo(160, 208); ctx.closePath(); ctx.fill();

  // 제주 현무암 다공성 기공 95개 (하단 밝은 림 + 내부 깊숙한 암부)
  for (let i = 0; i < 95; i++) {
    const px = 28 + rng() * 200;
    const py = 54 + rng() * 144;
    const rx = 2 + Math.pow(rng(), 2) * 8.5;
    const ry = rx * (0.62 + rng() * 0.42);
    ctx.fillStyle = 'rgba(130,136,144,0.34)';
    ctx.beginPath(); ctx.ellipse(px + 1, py + 1.2, rx * 1.08, ry * 1.08, rng() * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(18,19,22,${0.58 + rng() * 0.36})`;
    ctx.beginPath(); ctx.ellipse(px, py, rx * 0.88, ry * 0.88, rng() * 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(28,30,34,0.52)';
  ctx.lineWidth = 1.4;
  traceRock();
  ctx.stroke();
}

function paintWhitePebble(ctx, S) {
  const rng = mulberry32(112);
  paintGroundContactShadow(ctx, S * 0.5, S * 0.78, 96, 22, 0.24);

  const stones = [
    { cx: 88, cy: 158, rx: 56, ry: 34, rot: -0.1, c0: '#FFFFFF', c1: '#DFD9CE', c2: '#B5ACA0' },
    { cx: 168, cy: 166, rx: 48, ry: 28, rot: 0.14, c0: '#F8F5EF', c1: '#CFC8BC', c2: '#A39B8F' },
    { cx: 126, cy: 120, rx: 42, ry: 26, rot: -0.18, c0: '#FFFFFF', c1: '#EAE4DA', c2: '#C2B9AC' },
    { cx: 64, cy: 126, rx: 28, ry: 18, rot: 0.22, c0: '#FAF8F4', c1: '#DBD5CA', c2: '#B5AEA2' },
    { cx: 178, cy: 128, rx: 32, ry: 20, rot: -0.12, c0: '#FFFFFF', c1: '#E5DFD5', c2: '#BCB4A8' }
  ];
  stones.forEach((st) => {
    ctx.save();
    ctx.translate(st.cx, st.cy);
    ctx.rotate(st.rot);
    paintGroundContactShadow(ctx, 0, st.ry * 0.65, st.rx * 0.92, st.ry * 0.42, 0.22);
    const g = ctx.createRadialGradient(-st.rx * 0.3, -st.ry * 0.35, 3, 0, 0, st.rx * 1.15);
    g.addColorStop(0, st.c0);
    g.addColorStop(0.65, st.c1);
    g.addColorStop(1, st.c2);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2); ctx.fill();
    // 천연 석영 미세 맥 & 점
    ctx.strokeStyle = 'rgba(165,158,148,0.28)';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(-st.rx * 0.6, st.ry * 0.1); ctx.quadraticCurveTo(0, -st.ry * 0.3, st.rx * 0.55, st.ry * 0.15); ctx.stroke();
    for (let k = 0; k < 14; k++) {
      ctx.fillStyle = 'rgba(120,114,106,0.16)';
      ctx.beginPath(); ctx.arc((rng() - 0.5) * st.rx * 1.4, (rng() - 0.5) * st.ry * 1.3, 0.8 + rng(), 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(130,122,110,0.25)';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  });
}

function paintBrassArch(ctx, S) {
  const cx = S * 0.5;
  paintGroundContactShadow(ctx, cx, S * 0.85, 72, 16, 0.28);

  // 브러시드 앤틱 브라스 아치 와이어
  const metalG = ctx.createLinearGradient(60, 42, 196, 186);
  metalG.addColorStop(0, '#725521');
  metalG.addColorStop(0.28, '#EAD086');
  metalG.addColorStop(0.5, '#9F7A33');
  metalG.addColorStop(0.75, '#FFF2C0');
  metalG.addColorStop(1, '#684B1C');

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(42,30,10,0.3)';
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(64, 194); ctx.lineTo(64, 102);
  ctx.arc(cx, 102, 64, Math.PI, 0, false);
  ctx.lineTo(192, 194);
  ctx.stroke();

  ctx.strokeStyle = metalG;
  ctx.lineWidth = 13;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,250,224,0.68)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(61, 188); ctx.lineTo(61, 102);
  ctx.arc(cx, 102, 61, Math.PI, 0, false);
  ctx.stroke();
  ctx.restore();

  // 월넛 우드 & 브라스 인레이 슬롯 베이스 블록
  const baseG = ctx.createLinearGradient(42, 186, 214, 216);
  baseG.addColorStop(0, '#5D3C24');
  baseG.addColorStop(0.45, '#8A6040');
  baseG.addColorStop(1, '#432A18');
  ctx.fillStyle = baseG;
  ctx.beginPath(); ctx.roundRect(42, 184, 172, 26, 7); ctx.fill();
  ctx.strokeStyle = '#D4B475'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(52, 197); ctx.lineTo(204, 197); ctx.stroke();
  // 좌우 고정 브라스 칼라
  [64, 192].forEach((bx) => {
    ctx.fillStyle = metalG;
    ctx.beginPath(); ctx.roundRect(bx - 10, 178, 20, 12, 4); ctx.fill();
  });
}

function paintTerracottaPot(ctx, S) {
  const rng = mulberry32(114);
  const cx = S * 0.5;
  paintGroundContactShadow(ctx, cx, S * 0.86, 62, 15, 0.28);

  // 테라코타 토분 바디
  const bodyG = ctx.createLinearGradient(64, 96, 192, 216);
  bodyG.addColorStop(0, '#8A4832');
  bodyG.addColorStop(0.32, '#CD7E60');
  bodyG.addColorStop(0.65, '#B26346');
  bodyG.addColorStop(1, '#6E3624');
  ctx.fillStyle = bodyG;
  ctx.beginPath();
  ctx.moveTo(64, 102); ctx.lineTo(192, 102); ctx.lineTo(172, 212);
  ctx.quadraticCurveTo(cx, 224, 84, 212);
  ctx.closePath(); ctx.fill();

  // 하단 백화(미네랄 솔트) 얼룩 효과
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = `rgba(242,232,220,${0.04 + rng() * 0.08})`;
    ctx.beginPath();
    ctx.arc(76 + rng() * 104, 155 + rng() * 58, 8 + rng() * 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 두꺼운 립 칼라
  ctx.fillStyle = bodyG;
  ctx.beginPath(); ctx.roundRect(52, 74, 152, 34, 6); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(62, 106, 132, 7);

  // 안쪽 배양토 + 펄라이트 알갱이
  ctx.fillStyle = '#3B2B20';
  ctx.beginPath(); ctx.ellipse(cx, 78, 66, 14, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 38; i++) {
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    ctx.fillStyle = i % 5 === 0 ? '#EAE5DC' : '#574133';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rad * 56, 78 + Math.sin(a) * rad * 10, 1.2 + rng() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#E0977B'; ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.ellipse(cx, 76, 68, 15, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
}

function paintWoodCoaster(ctx, S) {
  const rng = mulberry32(115);
  const cx = S * 0.5, cy = S * 0.55;
  paintGroundContactShadow(ctx, cx, cy + 44, 100, 32, 0.3);

  // 라이브 엣지 거친 수피 테두리 두께
  const barkG = ctx.createLinearGradient(cx - 102, cy, cx + 102, cy);
  barkG.addColorStop(0, '#2B1B11'); barkG.addColorStop(0.5, '#593A25'); barkG.addColorStop(1, '#24150C');
  ctx.fillStyle = barkG;
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 102, 46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(cx - 102, cy, 204, 20);

  // 월넛 절단면
  const faceG = ctx.createRadialGradient(cx - 22, cy - 10, 8, cx, cy, 100);
  faceG.addColorStop(0, '#C79B70');
  faceG.addColorStop(0.55, '#9A6C45');
  faceG.addColorStop(0.92, '#754E2E');
  faceG.addColorStop(1, '#4A2F1C');
  ctx.fillStyle = faceG;
  ctx.beginPath(); ctx.ellipse(cx, cy, 98, 44, 0, 0, Math.PI * 2); ctx.fill();

  // 동심원 나이테 + 미세 방사균열
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, 92, 41, 0, 0, Math.PI * 2); ctx.clip();
  for (let r = 8; r < 96; r += 6) {
    ctx.strokeStyle = r % 12 === 0 ? 'rgba(62,38,20,0.34)' : 'rgba(232,196,154,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(cx + (rng() - 0.5) * 4, cy + (rng() - 0.5) * 2, r, r * 0.44, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(42,24,10,0.48)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 46, cy + 24); ctx.stroke();
  ctx.restore();
}

function paintNamePlate(ctx, S) {
  const cx = S * 0.5;
  paintGroundContactShadow(ctx, cx, S * 0.84, 82, 16, 0.24);

  // 투명·반투명 프로스트 아크릴 베벨 아치 플레이트
  const acG = ctx.createLinearGradient(54, 48, 202, 192);
  acG.addColorStop(0, 'rgba(236,248,255,0.88)');
  acG.addColorStop(0.35, 'rgba(255,255,255,0.68)');
  acG.addColorStop(0.68, 'rgba(220,235,245,0.52)');
  acG.addColorStop(1, 'rgba(255,255,255,0.82)');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(56, 188);
  ctx.lineTo(56, 118);
  ctx.arc(cx, 118, 72, Math.PI, 0, false);
  ctx.lineTo(200, 188);
  ctx.closePath();
  ctx.fillStyle = acG;
  ctx.fill();

  // 아크릴 두꺼운 빙하색 엣지 반사
  ctx.strokeStyle = 'rgba(130,164,186,0.68)';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 대각선 유리 광택 스트릭
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.beginPath();
  ctx.moveTo(40, 150); ctx.lineTo(135, 36); ctx.lineTo(162, 36); ctx.lineTo(68, 150); ctx.closePath(); ctx.fill();
  ctx.restore();

  // 레이저 각인 세리프 타이포
  ctx.fillStyle = 'rgba(46,56,64,0.82)';
  ctx.font = 'italic 700 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Blossom', cx, 118);
  ctx.font = '600 10px ui-monospace, monospace';
  ctx.fillStyle = 'rgba(92,106,118,0.72)';
  ctx.fillText('ATELIER STUDIO', cx, 138);
  ctx.strokeStyle = 'rgba(110,124,136,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(92, 148); ctx.lineTo(164, 148); ctx.stroke();
  ctx.restore();

  // 오크 원목 홈 거치대
  const oakG = ctx.createLinearGradient(74, 184, 182, 210);
  oakG.addColorStop(0, '#B99268'); oakG.addColorStop(0.5, '#D4B089'); oakG.addColorStop(1, '#8C6842');
  ctx.fillStyle = oakG;
  ctx.beginPath(); ctx.roundRect(70, 184, 116, 22, 5); ctx.fill();
  ctx.strokeStyle = '#6E5032'; ctx.lineWidth = 1.0; ctx.stroke();
}


function paintMiniHouse(ctx, S) {
  paintGroundContactShadow(ctx, S * 0.5, S * 0.84, 72, 18, 0.30);
  // 본체 아이보리 세라믹 벽면 (좌측 밝은면 + 우측 음영면)
  const gLeft = ctx.createLinearGradient(54, 108, 138, 210);
  gLeft.addColorStop(0, '#FDFBF7');
  gLeft.addColorStop(1, '#E7DFD3');
  ctx.fillStyle = gLeft;
  ctx.beginPath();
  ctx.moveTo(58, 114); ctx.lineTo(138, 114); ctx.lineTo(138, 210); ctx.lineTo(58, 210); ctx.closePath();
  ctx.fill();

  const gRight = ctx.createLinearGradient(138, 114, 200, 210);
  gRight.addColorStop(0, '#DFD6C7');
  gRight.addColorStop(1, '#C4B7A4');
  ctx.fillStyle = gRight;
  ctx.beginPath();
  ctx.moveTo(138, 114); ctx.lineTo(196, 106); ctx.lineTo(196, 202); ctx.lineTo(138, 210); ctx.closePath();
  ctx.fill();

  // 테라코타 박공 지붕 + 기와 질감
  const gRoof = ctx.createLinearGradient(44, 52, 204, 122);
  gRoof.addColorStop(0, '#C77B5B');
  gRoof.addColorStop(0.55, '#A65B3E');
  gRoof.addColorStop(1, '#7A3E28');
  ctx.fillStyle = gRoof;
  ctx.beginPath();
  ctx.moveTo(46, 118); ctx.lineTo(98, 56); ctx.lineTo(150, 118); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8F4C33';
  ctx.beginPath();
  ctx.moveTo(98, 56); ctx.lineTo(164, 52); ctx.lineTo(206, 108); ctx.lineTo(150, 118); ctx.closePath();
  ctx.fill();

  // 굴뚝
  ctx.fillStyle = '#E5DDD0';
  ctx.fillRect(156, 48, 18, 28);
  ctx.fillStyle = '#8A4A32';
  ctx.fillRect(154, 44, 22, 6);

  // 따뜻한 웜라이트 아치 창문 & 문
  const drawGlowArch = (x, y, w, h) => {
    const gr = ctx.createRadialGradient(x + w / 2, y + h * 0.45, 2, x + w / 2, y + h * 0.5, w * 0.9);
    gr.addColorStop(0, '#FFF7CC');
    gr.addColorStop(0.65, '#F5B841');
    gr.addColorStop(1, '#C47920');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
    ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7C583B';
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  drawGlowArch(82, 152, 28, 58);
  drawGlowArch(86, 106, 20, 24);
  drawGlowArch(154, 134, 24, 34);
}

function paintLedFairy(ctx, S) {
  paintGroundContactShadow(ctx, S * 0.5, S * 0.85, 62, 14, 0.22);
  // 얇은 구리 와이어 곡선
  ctx.strokeStyle = '#B87333';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(46, 186);
  ctx.bezierCurveTo(64, 96, 118, 62, 148, 122);
  ctx.bezierCurveTo(176, 174, 208, 104, 214, 68);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(64, 168);
  ctx.bezierCurveTo(112, 198, 174, 186, 208, 148);
  ctx.stroke();

  const bulbs = [
    [66, 136], [96, 92], [134, 104], [164, 146], [198, 106], [212, 72], [108, 178], [162, 178], [196, 152]
  ];
  bulbs.forEach(([bx, by], i) => {
    const rad = i % 2 === 0 ? 28 : 22;
    const gl = ctx.createRadialGradient(bx, by, 1.5, bx, by, rad);
    gl.addColorStop(0, 'rgba(255,252,224,0.96)');
    gl.addColorStop(0.28, 'rgba(254,224,120,0.58)');
    gl.addColorStop(0.65, 'rgba(245,158,11,0.16)');
    gl.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(bx, by, rad, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath(); ctx.arc(bx, by, 3.6, 0, Math.PI * 2); ctx.fill();
  });
}

function paintDryHydrangea(ctx, S) {
  paintGroundContactShadow(ctx, S * 0.5, S * 0.86, 68, 18, 0.24);
  const rng = mulberry32(3091);
  // 가지
  ctx.strokeStyle = '#6B5A48';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(128, 224); ctx.lineTo(128, 142); ctx.stroke();

  const pal = ['#DCE8F2', '#C5D8EA', '#E8E3F2', '#B7CCE0', '#F2EFF8', '#9FB9D2'];
  for (let i = 0; i < 42; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * 72;
    const fx = 128 + Math.cos(ang) * dist;
    const fy = 114 + Math.sin(ang) * dist * 0.86;
    const baseCol = pal[Math.floor(rng() * pal.length)];
    const r = 10 + rng() * 6;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rng() * Math.PI);
    for (let p = 0; p < 4; p++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.ellipse(r * 0.65, 0, r * 0.72, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(85,105,130,0.22)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.fillStyle = '#F3E5AB';
    ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function paintStoneBridge(ctx, S) {
  paintGroundContactShadow(ctx, S * 0.5, S * 0.84, 88, 20, 0.30);
  // 아치형 석교 본체
  const gStone = ctx.createLinearGradient(34, 96, 222, 198);
  gStone.addColorStop(0, '#D4CFC7');
  gStone.addColorStop(0.5, '#ADA69C');
  gStone.addColorStop(1, '#7D766D');
  ctx.fillStyle = gStone;
  ctx.beginPath();
  ctx.moveTo(32, 186);
  ctx.quadraticCurveTo(128, 76, 224, 186);
  ctx.lineTo(224, 202);
  ctx.lineTo(186, 202);
  ctx.quadraticCurveTo(128, 124, 70, 202);
  ctx.lineTo(32, 202);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,55,48,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 석재 블록 절개선 & 이끼 포인트
  for (let i = 0; i < 9; i++) {
    const t = 0.1 + (i / 8) * 0.8;
    const x = 36 + t * 184;
    const y = 182 - Math.sin(t * Math.PI) * 52;
    ctx.strokeStyle = 'rgba(55,50,45,0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 18); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(101,163,13,0.45)';
  [[58, 174, 8], [192, 176, 7], [116, 134, 6]].forEach(([mx, my, mr]) => {
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  });
}

const FOAM_PAINTERS = {
  fp_mini_house: paintMiniHouse,
  fp_led_fairy: paintLedFairy,
  fp_dry_hydrangea: paintDryHydrangea,
  fp_stone_bridge: paintStoneBridge,
  fp_succulent: paintSucculent,
  fp_mini_bench: paintMiniBench,
  fp_moss_bush: paintMossBush,
  fp_ceramic_buddy: paintCeramicBuddy,
  fp_glass_candle: paintGlassCandle,
  fp_tillandsia: paintTillandsia,
  fp_eucalyptus: paintEucalyptus,
  fp_cotton: paintCotton,
  fp_lagurus: paintLagurus,
  fp_cinnamon: paintCinnamon,
  fp_basalt_stone: paintBasaltStone,
  fp_white_pebble: paintWhitePebble,
  fp_brass_arch: paintBrassArch,
  fp_terracotta_pot: paintTerracottaPot,
  fp_wood_coaster: paintWoodCoaster,
  fp_name_plate: paintNamePlate
};

export function getPhotorealFoamPartDataUrl(partId) {
  if (typeof document === 'undefined') return '';
  if (FOAM_SPRITE_CACHE[partId]) return FOAM_SPRITE_CACHE[partId];
  const painter = FOAM_PAINTERS[partId];
  if (!painter) return '';
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(2, 2);
  painter(ctx, 256);
  const url = c.toDataURL('image/png');
  FOAM_SPRITE_CACHE[partId] = url;
  return url;
}

export function getPhotorealFoamPartImg(partId, onReady) {
  if (typeof Image === 'undefined') return null;
  if (FOAM_IMG_CACHE[partId]) return FOAM_IMG_CACHE[partId];
  const url = getPhotorealFoamPartDataUrl(partId);
  if (!url) return null;
  const im = new Image();
  im.onload = () => {
    FOAM_IMG_CACHE[partId] = im;
    if (typeof onReady === 'function') onReady(im);
  };
  im.src = url;
  return null;
}

// 발포세라믹 원클릭 추천 실사 디오라마 구도 3종
export const FOAM_DIORAMA_PRESETS = [
  {
    id: 'preset_mini_garden',
    label: '미니 가든',
    desc: '다육이 + 틸란드시아 + 현무암 + 우드벤치 조화',
    parts: [
      { sourceId: 'fp_basalt_stone', name: '제주 현무암 자연석', x: 76, y: 112, w: 48, h: 36, rot: -6, cost: 400 },
      { sourceId: 'fp_succulent', name: '에케베리아 다육이', x: 108, y: 74, w: 62, h: 56, rot: 4, cost: 2200 },
      { sourceId: 'fp_moss_bush', name: '마젠타·라임 모스 부쉬', x: 162, y: 92, w: 54, h: 48, rot: 12, cost: 1300 },
      { sourceId: 'fp_tillandsia', name: '틸란드시아 이오난사', x: 138, y: 52, w: 48, h: 46, rot: -10, cost: 1800 },
      { sourceId: 'fp_mini_bench', name: '화이트 미니 우드벤치', x: 118, y: 124, w: 54, h: 40, rot: -3, cost: 1100 },
      { sourceId: 'fp_ceramic_buddy', name: '미니 세라믹 오브제', x: 124, y: 104, w: 32, h: 38, rot: 0, cost: 1200 },
      { sourceId: 'fp_white_pebble', name: '화이트 조약돌 세트', x: 168, y: 134, w: 38, h: 28, rot: 8, cost: 350 }
    ]
  },
  {
    id: 'preset_candle_mood',
    label: '캔들 무드',
    desc: '유리 티라이트 + 시나몬 + 목화 + 라그라스 오브제',
    parts: [
      { sourceId: 'fp_wood_coaster', name: '월넛 우드 코스터', x: 102, y: 108, w: 86, h: 44, rot: 0, cost: 750 },
      { sourceId: 'fp_glass_candle', name: '유리 티라이트 홀더', x: 120, y: 74, w: 54, h: 48, rot: 0, cost: 1200, isLight: true },
      { sourceId: 'fp_eucalyptus', name: '드라이 유칼립투스', x: 84, y: 56, w: 46, h: 64, rot: -18, cost: 900 },
      { sourceId: 'fp_lagurus', name: '드라이 라그라스', x: 170, y: 58, w: 42, h: 58, rot: 16, cost: 700 },
      { sourceId: 'fp_cotton', name: '천연 목화송이', x: 164, y: 112, w: 42, h: 44, rot: 10, cost: 950 },
      { sourceId: 'fp_cinnamon', name: '시나몬 스틱 번들', x: 86, y: 124, w: 42, h: 48, rot: -22, cost: 500 }
    ]
  },
  {
    id: 'preset_atelier_sign',
    label: '아틀리에 사인',
    desc: '아크릴 명판 + 브라스 아치 + 테라코타 화분',
    parts: [
      { sourceId: 'fp_name_plate', name: '아크릴 네임 플레이트', x: 112, y: 84, w: 68, h: 48, rot: -2, cost: 650 },
      { sourceId: 'fp_brass_arch', name: '브라스 아치 홀더', x: 166, y: 74, w: 42, h: 52, rot: 6, cost: 1100 },
      { sourceId: 'fp_terracotta_pot', name: '미니 테라코타 화분', x: 82, y: 98, w: 38, h: 40, rot: 0, cost: 850 },
      { sourceId: 'fp_succulent', name: '에케베리아 다육이', x: 76, y: 74, w: 50, h: 42, rot: 0, cost: 2200 },
      { sourceId: 'fp_white_pebble', name: '화이트 조약돌 세트', x: 128, y: 132, w: 46, h: 30, rot: 4, cost: 350 },
      { sourceId: 'fp_moss_bush', name: '마젠타·라임 모스 부쉬', x: 162, y: 122, w: 42, h: 38, rot: -8, cost: 1300 }
    ]
  }
];


// =====================================================================
// [4] 슈링클스 10종 부티크 핸드메이드 일러스트 스탬프 (256×256 투명 PNG · POSCA/수채화 톤)
// =====================================================================
export const SHRINK_BOUTIQUE_STAMPS = [
  { id: 'sh_daisy', name: '데이지 부케', cat: '보태니컬' },
  { id: 'sh_tulip', name: '수채 튤립', cat: '보태니컬' },
  { id: 'sh_bichon', name: '몽글 비숑', cat: '캐릭터' },
  { id: 'sh_cat', name: '치즈 고양이', cat: '캐릭터' },
  { id: 'sh_camellia', name: '동백 브로치', cat: '보태니컬' },
  { id: 'sh_ribbon', name: '발레코어 리본', cat: '데코' },
  { id: 'sh_moon', name: '초승달·별자리', cat: '감성' },
  { id: 'sh_rainbow', name: '파스텔 구름무지개', cat: '감성' },
  { id: 'sh_coffee', name: '라떼·크루아상', cat: '카페' },
  { id: 'sh_olive', name: '올리브 원형리스', cat: '보태니컬' }
];

function paintShrinkDaisy(ctx) {
  // 손그림 감성 3송이 데이지 + 올리브 잎 + 아크릴마카 선화
  ctx.strokeStyle = '#3B5E42'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 224); ctx.quadraticCurveTo(118, 166, 86, 118);
  ctx.moveTo(128, 224); ctx.quadraticCurveTo(128, 160, 134, 86);
  ctx.moveTo(128, 224); ctx.quadraticCurveTo(142, 168, 174, 126);
  ctx.stroke();

  [[104, 186, -0.7], [150, 182, 0.7]].forEach(([lx, ly, rot]) => {
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
    ctx.fillStyle = '#6E9E72'; ctx.strokeStyle = '#2F4D34'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  });

  const drawDaisy = (cx, cy, r) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      ctx.fillStyle = '#FFFDF9'; ctx.strokeStyle = '#2B2825'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, -r * 0.62, r * 0.24, r * 0.56, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    const g = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, r * 0.38);
    g.addColorStop(0, '#FEF08A'); g.addColorStop(0.65, '#F59E0B'); g.addColorStop(1, '#B45309');
    ctx.fillStyle = g; ctx.strokeStyle = '#2B2825'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  drawDaisy(84, 116, 36);
  drawDaisy(176, 124, 34);
  drawDaisy(132, 82, 44);
  // 미니 리본 묶음
  ctx.fillStyle = '#F29CB0'; ctx.strokeStyle = '#2B2825'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(108, 194, 40, 13, 6); ctx.fill(); ctx.stroke();
}

function paintShrinkTulip(ctx) {
  ctx.strokeStyle = '#3B6E4C'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(126, 228); ctx.quadraticCurveTo(110, 160, 88, 108);
  ctx.moveTo(128, 228); ctx.quadraticCurveTo(132, 152, 132, 82);
  ctx.moveTo(130, 228); ctx.quadraticCurveTo(152, 164, 174, 114);
  ctx.stroke();

  const drawHead = (x, y, s, rot, c1, c2) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    const g = ctx.createLinearGradient(0, -s, 0, s * 0.6);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.strokeStyle = '#2C2623'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.65, -s * 0.72);
    ctx.quadraticCurveTo(-s * 0.88, s * 0.65, 0, s * 0.78);
    ctx.quadraticCurveTo(s * 0.88, s * 0.65, s * 0.65, -s * 0.72);
    ctx.quadraticCurveTo(s * 0.25, -s * 0.2, 0, -s * 0.92);
    ctx.quadraticCurveTo(-s * 0.25, -s * 0.2, -s * 0.65, -s * 0.72);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  drawHead(86, 98, 36, -0.22, '#FBCFE8', '#E11D48');
  drawHead(174, 106, 34, 0.24, '#FDE68A', '#F97316');
  drawHead(132, 74, 42, 0, '#FDA4AF', '#BE123C');
}

function paintShrinkBichon(ctx) {
  const cx = 128, cy = 126;
  // 몽글몽글 구름형 솜털 윤곽 (POSCA 화이트 + 베이지 그림자)
  ctx.save();
  ctx.fillStyle = '#FFFDF9'; ctx.strokeStyle = '#2E2622'; ctx.lineWidth = 3.2;
  const puffs = [
    [cx, cy - 58, 42], [cx - 46, cy - 42, 38], [cx + 46, cy - 42, 38],
    [cx - 66, cy, 38], [cx + 66, cy, 38], [cx - 52, cy + 44, 36],
    [cx + 52, cy + 44, 36], [cx, cy + 56, 42], [cx, cy, 62]
  ];
  // 외곽 스트로크 먼저
  puffs.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); });
  // 내부 크림 화이트 채움
  puffs.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r - 1.4, 0, Math.PI * 2); ctx.fill(); });

  // 아래쪽 따뜻한 크림 음영
  const sh = ctx.createRadialGradient(cx, cy + 12, 14, cx, cy + 28, 72);
  sh.addColorStop(0, 'rgba(255,253,249,0)');
  sh.addColorStop(1, 'rgba(222,205,186,0.34)');
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.arc(cx, cy + 12, 68, 0, Math.PI * 2); ctx.fill();

  // 볼터치 + 까만 눈 + 코 + 미소
  ctx.fillStyle = 'rgba(244,114,182,0.38)';
  ctx.beginPath(); ctx.ellipse(cx - 34, cy + 14, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 34, cy + 14, 15, 10, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#1F1B18';
  ctx.beginPath(); ctx.arc(cx - 24, cy - 4, 7.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 24, cy - 4, 7.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(cx - 26.2, cy - 6.5, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 21.8, cy - 6.5, 2.4, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#2B211C';
  ctx.beginPath(); ctx.ellipse(cx, cy + 9, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2B211C'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 14); ctx.quadraticCurveTo(cx - 8, cy + 25, cx - 16, cy + 20);
  ctx.moveTo(cx, cy + 14); ctx.quadraticCurveTo(cx + 8, cy + 25, cx + 16, cy + 20);
  ctx.stroke();

  // 붉은 체리 리본 목걸이
  ctx.fillStyle = '#E11D48'; ctx.strokeStyle = '#2B211C'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(cx - 14, cy + 68, 15, 9, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx + 14, cy + 68, 15, 9, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy + 68, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function paintShrinkCat(ctx) {
  const cx = 128, cy = 136;
  ctx.fillStyle = '#F7C98B'; ctx.strokeStyle = '#3B281A'; ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cx - 64, cy - 22); ctx.lineTo(cx - 56, cy - 84); ctx.lineTo(cx - 16, cy - 52);
  ctx.quadraticCurveTo(cx, cy - 58, cx + 16, cy - 52);
  ctx.lineTo(cx + 56, cy - 84); ctx.lineTo(cx + 64, cy - 22);
  ctx.bezierCurveTo(cx + 84, cy + 26, cx + 62, cy + 74, cx, cy + 74);
  ctx.bezierCurveTo(cx - 62, cy + 74, cx - 84, cy + 26, cx - 64, cy - 22);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // 치즈 태비 이마 줄무늬 + 귀 안쪽
  ctx.fillStyle = '#F9A8D4';
  ctx.beginPath(); ctx.moveTo(cx - 52, cy - 34); ctx.lineTo(cx - 48, cy - 68); ctx.lineTo(cx - 26, cy - 48); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + 52, cy - 34); ctx.lineTo(cx + 48, cy - 68); ctx.lineTo(cx + 26, cy - 48); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = '#C97B38'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 50); ctx.lineTo(cx, cy - 32);
  ctx.moveTo(cx - 16, cy - 48); ctx.lineTo(cx - 12, cy - 32);
  ctx.moveTo(cx + 16, cy - 48); ctx.lineTo(cx + 12, cy - 32);
  ctx.stroke();

  // 눈, 코, 수염
  ctx.fillStyle = '#2B1F17';
  ctx.beginPath(); ctx.arc(cx - 26, cy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 26, cy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(cx - 28, cy - 2.5, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 24, cy - 2.5, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F472B6';
  ctx.beginPath(); ctx.moveTo(cx - 6, cy + 12); ctx.lineTo(cx + 6, cy + 12); ctx.lineTo(cx, cy + 18); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3B281A'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 48, cy + 12); ctx.lineTo(cx - 76, cy + 6);
  ctx.moveTo(cx - 48, cy + 20); ctx.lineTo(cx - 76, cy + 22);
  ctx.moveTo(cx + 48, cy + 12); ctx.lineTo(cx + 76, cy + 6);
  ctx.moveTo(cx + 48, cy + 20); ctx.lineTo(cx + 76, cy + 22);
  ctx.stroke();
}

function paintShrinkCamellia(ctx) {
  const cx = 128, cy = 128;
  // 딥그린 잎 3장
  [[-56, 40, -0.7], [58, 36, 0.7], [0, -64, 0]].forEach(([dx, dy, rot]) => {
    ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.rotate(rot);
    ctx.fillStyle = '#27593F'; ctx.strokeStyle = '#183827'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,245,228,0.45)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.stroke();
    ctx.restore();
  });
  // 동백 겹꽃잎 2단
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    const g = ctx.createRadialGradient(0, -30, 4, 0, -28, 42);
    g.addColorStop(0, '#F43F5E'); g.addColorStop(1, '#9F1239');
    ctx.fillStyle = g; ctx.strokeStyle = '#4C0519'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, -34, 24, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.fillStyle = '#FB7185'; ctx.strokeStyle = '#881337'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -18, 16, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // 황금 꽃술
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    ctx.fillStyle = '#FACC15'; ctx.strokeStyle = '#854D0E'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#FEF08A'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
}

function paintShrinkRibbon(ctx) {
  const cx = 128, cy = 96;
  ctx.strokeStyle = '#3B232C'; ctx.lineWidth = 3;
  // 리본 꼬리 2가닥
  ctx.fillStyle = '#F472B6';
  ctx.beginPath(); ctx.moveTo(cx - 10, cy + 12); ctx.quadraticCurveTo(cx - 46, cy + 68, cx - 56, cy + 128); ctx.lineTo(cx - 32, cy + 114); ctx.lineTo(cx - 16, cy + 132); ctx.quadraticCurveTo(cx - 12, cy + 68, cx + 2, cy + 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 10, cy + 12); ctx.quadraticCurveTo(cx + 46, cy + 68, cx + 56, cy + 128); ctx.lineTo(cx + 32, cy + 114); ctx.lineTo(cx + 16, cy + 132); ctx.quadraticCurveTo(cx + 12, cy + 68, cx - 2, cy + 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 좌우 루프
  const g = ctx.createLinearGradient(44, 54, 212, 130);
  g.addColorStop(0, '#FBCFE8'); g.addColorStop(0.5, '#F472B6'); g.addColorStop(1, '#DB2777');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.bezierCurveTo(cx - 72, cy - 58, cx - 96, cy + 46, cx - 10, cy + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.bezierCurveTo(cx + 72, cy - 58, cx + 96, cy + 46, cx + 10, cy + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 중앙 매듭 + 진주 하이라이트
  ctx.fillStyle = '#FCE7F3';
  ctx.beginPath(); ctx.roundRect(cx - 16, cy - 12, 32, 32, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, cy + 4, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

function paintShrinkMoon(ctx) {
  const g = ctx.createLinearGradient(46, 36, 198, 214);
  g.addColorStop(0, '#FEF9C3'); g.addColorStop(0.55, '#FACC15'); g.addColorStop(1, '#D97706');
  ctx.fillStyle = g; ctx.strokeStyle = '#3F2E18'; ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(124, 128, 78, 0.35 * Math.PI, 1.65 * Math.PI, false);
  ctx.arc(154, 114, 62, 1.48 * Math.PI, 0.52 * Math.PI, true);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // 매달린 별 3개
  ctx.strokeStyle = '#B45309'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(166, 62); ctx.lineTo(166, 112); ctx.moveTo(192, 92); ctx.lineTo(192, 146); ctx.stroke();
  [[166, 122, 18], [192, 156, 13], [142, 166, 11]].forEach(([sx, sy, sr]) => {
    ctx.fillStyle = '#FEF08A'; ctx.strokeStyle = '#3F2E18'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? sr : sr * 0.45;
      if (i === 0) ctx.moveTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
      else ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  });
}

function paintShrinkRainbow(ctx) {
  const cx = 128, cy = 166;
  const bands = [['#FCA5A5', 86], ['#FDE68A', 70], ['#A7F3D0', 54], ['#93C5FD', 38]];
  bands.forEach(([col, r]) => {
    ctx.strokeStyle = '#2B2825'; ctx.lineWidth = 19; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0, false); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0, false); ctx.stroke();
  });
  // 좌우 뭉게구름
  [[62, 174], [194, 174]].forEach(([qx, qy]) => {
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#2B2825'; ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(qx - 18, qy, 18, 0, Math.PI * 2);
    ctx.arc(qx, qy - 10, 22, 0, Math.PI * 2);
    ctx.arc(qx + 18, qy, 18, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(qx, qy - 2, 22, 0, Math.PI * 2); ctx.fill();
  });
}

function paintShrinkCoffee(ctx) {
  // 빈티지 카페 라떼컵 + 하트 라떼아트 + 미니 크루아상
  ctx.fillStyle = '#FAF5EC'; ctx.strokeStyle = '#3B2B22'; ctx.lineWidth = 3;
  // 손잡이
  ctx.beginPath(); ctx.arc(174, 134, 24, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(62, 86, 114, 102, [10, 10, 44, 44]); ctx.fill(); ctx.stroke();
  // 라떼 표면
  ctx.fillStyle = '#B8845A';
  ctx.beginPath(); ctx.ellipse(119, 92, 52, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // 하트 라떼아트
  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath(); ctx.arc(112, 90, 7, 0, Math.PI * 2); ctx.arc(126, 90, 7, 0, Math.PI * 2);
  ctx.moveTo(105, 92); ctx.lineTo(119, 104); ctx.lineTo(133, 92); ctx.fill();
  // 컵 슬리브
  ctx.fillStyle = '#E5C6A8';
  ctx.beginPath(); ctx.roundRect(68, 126, 102, 34, 6); ctx.fill(); ctx.stroke();
  // 따뜻한 김
  ctx.strokeStyle = '#C4A88E'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  [98, 120, 142].forEach((sx) => {
    ctx.beginPath(); ctx.moveTo(sx, 66); ctx.quadraticCurveTo(sx - 6, 52, sx + 4, 38); ctx.stroke();
  });
}

function paintShrinkOlive(ctx) {
  const cx = 128, cy = 128, R = 76;
  ctx.strokeStyle = '#5B6B4F'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x = cx + Math.cos(a) * R;
    const y = cy + Math.sin(a) * R;
    [-0.55, 0.55].forEach((off) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2 + off);
      ctx.fillStyle = i % 2 === 0 ? '#7D9B6E' : '#9EB68F';
      ctx.strokeStyle = '#3B4D32'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(0, -14, 7.5, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    if (i % 3 === 0) {
      ctx.fillStyle = '#4A5D3F'; ctx.strokeStyle = '#2A3622'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
}

const SHRINK_PAINTERS = {
  sh_daisy: paintShrinkDaisy,
  sh_tulip: paintShrinkTulip,
  sh_bichon: paintShrinkBichon,
  sh_cat: paintShrinkCat,
  sh_camellia: paintShrinkCamellia,
  sh_ribbon: paintShrinkRibbon,
  sh_moon: paintShrinkMoon,
  sh_rainbow: paintShrinkRainbow,
  sh_coffee: paintShrinkCoffee,
  sh_olive: paintShrinkOlive
};

export function getShrinkBoutiqueStampDataUrl(stampId) {
  if (typeof document === 'undefined') return '';
  if (SHRINK_STAMP_CACHE[stampId]) return SHRINK_STAMP_CACHE[stampId];
  const painter = SHRINK_PAINTERS[stampId];
  if (!painter) return '';
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  painter(ctx, 256);
  const url = c.toDataURL('image/png');
  SHRINK_STAMP_CACHE[stampId] = url;
  return url;
}

// =====================================================================
// [5] 제스모나이트 Pro v29 — 2D CAD 실시간 실사 스톤·테라조·마블·골드리프·오목 캐비티 PBR 렌더러
// =====================================================================
export function renderJesmonite2DPhotorealSurface(ctx, outerD, innerD, opts = {}) {
  const {
    technique = 'terrazzo',
    cupColors = ['#F5EFE6', '#F8C8D4', '#C6E4D9', '#FCE8A6'],
    cupCount = 3,
    swirlPct = 48,
    chipColors = ['#E57A93', '#2B3A67', '#D4B475', '#6BA38E', '#1F1D1B'],
    chipDensity = 22,
    chipScale = 1.0,
    sandingGrit = 400,
    sealerFinish = 'matte',
    splitAngle = 15,
    decalImg = null,
    bubbleText = '',
    bubbleColors = ['#FDE68A', '#C4B5FD', '#93C5FD', '#A7F3D0', '#FDBA74', '#F9A8D4'],
    partsType = 'none'
  } = opts;

  const op = new Path2D(outerD);
  const ip = new Path2D(innerD);
  const rng = mulberry32(777);

  // 1. 스튜디오 바닥 소프트 드롭 섀도우 (실물 도자기 트레이 착지감)
  ctx.save();
  ctx.shadowColor = 'rgba(26,20,14,0.24)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = technique === 'charcoal_swirl' ? '#24262B' : (cupColors[0] || '#F5EFE6');
  ctx.fill(op);
  ctx.restore();

  // 2. 트레이 표면 내부 클립 + 기법별 실사 스톤 텍스처
  ctx.save();
  ctx.clip(op);

  // 바탕
  ctx.fillStyle = technique === 'charcoal_swirl' ? '#202227' : (cupColors[0] || '#F5EFE6');
  ctx.fillRect(0, 0, 200, 180);

  if (technique === 'pastel_marble' || technique === 'layered_dip') {
    const activeCols = cupColors.slice(0, Math.max(2, cupCount));
    const waves = Math.round(14 + swirlPct * 0.2);
    for (let i = 0; i < waves; i++) {
      ctx.strokeStyle = rgbaStr(activeCols[i % activeCols.length], 0.56);
      ctx.lineWidth = 9 + rng() * 14;
      ctx.lineCap = 'round';
      const sy = -10 + (i / waves) * 200;
      const amp = 14 + (swirlPct / 100) * 32;
      ctx.beginPath();
      ctx.moveTo(-20, sy);
      ctx.bezierCurveTo(66, sy + Math.sin(i * 1.3) * amp, 134, sy - Math.cos(i * 1.1) * amp, 220, sy + Math.sin(i * 0.7) * amp * 0.5);
      ctx.stroke();
    }
  } else if (technique === 'charcoal_swirl') {
    for (let i = 0; i < 28; i++) {
      const isVein = i % 3 === 0;
      ctx.strokeStyle = isVein ? rgbaStr('#ECE8E1', 0.22 + rng() * 0.45) : rgbaStr('#353942', 0.55);
      ctx.lineWidth = isVein ? 0.8 + rng() * 2.0 : 8 + rng() * 12;
      const y0 = rng() * 180;
      ctx.beginPath();
      ctx.moveTo(-16, y0);
      ctx.bezierCurveTo(64, y0 + 28 * Math.sin(i * 1.4), 136, y0 - 28 * Math.cos(i * 1.2), 216, y0 + 18 * Math.sin(i));
      ctx.stroke();
    }
  } else if (technique === 'gold_vein') {
    for (let v = 0; v < 3; v++) {
      const yOff = 44 + v * 38;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(26, yOff);
      ctx.bezierCurveTo(78, yOff - 24 + v * 12, 124, yOff + 28 - v * 8, 178, yOff - 6);
      ctx.strokeStyle = '#8F6A1E'; ctx.lineWidth = 5.4 - v * 0.6; ctx.stroke();
      ctx.strokeStyle = '#E8C55A'; ctx.lineWidth = 3.2 - v * 0.4; ctx.stroke();
      ctx.strokeStyle = '#FFF7CE'; ctx.lineWidth = 1.0; ctx.stroke();
    }
  } else if (technique === 'color_block') {
    ctx.save();
    ctx.translate(100, 90);
    ctx.rotate((splitAngle * Math.PI) / 180);
    ctx.fillStyle = cupColors[1] || '#F8C8D4';
    ctx.fillRect(0, -160, 200, 320);
    ctx.restore();
  }

  // 천연 쇄석 테라조 칩 (습식 샌딩 #0 ~ #400 반응!)
  if (technique === 'terrazzo') {
    const cnt = Math.round(chipDensity * 7.5);
    const sandRev = sandingGrit === 0 ? 0.25 : sandingGrit === 120 ? 0.68 : sandingGrit === 240 ? 0.88 : 1.0;
    for (let i = 0; i < cnt; i++) {
      const cx = rng() * 200;
      const cy = rng() * 180;
      const rBase = (1.6 + Math.pow(rng(), 2) * 5.6) * chipScale * (0.65 + sandRev * 0.35);
      const sides = 4 + Math.floor(rng() * 4);
      const col = chipColors[i % chipColors.length];
      ctx.beginPath();
      for (let v = 0; v < sides; v++) {
        const ang = (v / sides) * Math.PI * 2 + rng() * 0.6;
        const rad = rBase * (0.55 + rng() * 0.65);
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (v === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = rgbaStr(col, 0.28 + sandRev * 0.68);
      ctx.fill();
    }
    if (sandingGrit < 240) {
      ctx.fillStyle = rgbaStr(cupColors[0] || '#F5EFE6', sandingGrit === 0 ? 0.48 : 0.14);
      ctx.fillRect(0, 0, 200, 180);
    }
  }

  // 천연 석고 미세 입자(Micro Plaster Grain)
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(rng() * 200, rng() * 180, 0.9, 0.9);
  }

  // 3. 오목한 내부 캐비티 음영(Inner Cavity Shadow) + 볼록 림 하이라이트 (평면 도형 느낌 0%!)
  if (partsType !== 'card_parts') {
    ctx.save();
    ctx.clip(ip);
    const cavG = ctx.createRadialGradient(84, 72, 10, 100, 90, 88);
    cavG.addColorStop(0, 'rgba(0,0,0,0.01)');
    cavG.addColorStop(0.76, 'rgba(0,0,0,0.08)');
    cavG.addColorStop(1, 'rgba(22,18,14,0.24)');
    ctx.fillStyle = cavG;
    ctx.fillRect(0, 0, 200, 180);
    ctx.restore();

    // 내벽 엣지 광택 + 음영
    ctx.strokeStyle = 'rgba(20,16,12,0.22)';
    ctx.lineWidth = 2.0;
    ctx.stroke(ip);
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = 0.85;
    ctx.setLineDash([4, 3]);
    ctx.stroke(ip);
    ctx.setLineDash([]);
  }

  // 미니 거울 반사면
  if (partsType === 'mirror_keyring') {
    const mg = ctx.createLinearGradient(54, 46, 146, 134);
    mg.addColorStop(0, '#CBD5E1'); mg.addColorStop(0.45, '#FFFFFF'); mg.addColorStop(1, '#94A3B8');
    ctx.fillStyle = mg;
    ctx.fill(ip);
  }

  // 워터데칼
  if (decalImg) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.drawImage(decalImg, 62, 54, 76, 72);
    ctx.restore();
  }

  // 버블레터 2D 입체 블록 미리보기
  if (partsType === 'bubble_letters' && bubbleText) {
    const chars = String(bubbleText).replace(/\s+/g, '').slice(0, 8).split('');
    const step = Math.min(20, 128 / Math.max(1, chars.length));
    const startX = 100 - ((chars.length - 1) * step) / 2;
    chars.forEach((ch, idx) => {
      const bx = startX + idx * step;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.roundRect(bx - 7.5, 84, 15, 16, 4); ctx.fill();
      ctx.fillStyle = bubbleColors[idx % bubbleColors.length];
      ctx.beginPath(); ctx.roundRect(bx - 7.5, 81, 15, 15, 4); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ch, bx, 89);
    });
  }

  // 아크릴 실러 / 밀랍 왁스 광택
  if (sealerFinish === 'satin' || sealerFinish === 'wax') {
    const sh = ctx.createLinearGradient(20, 20, 180, 160);
    sh.addColorStop(0, `rgba(255,255,255,${sealerFinish === 'satin' ? 0.34 : 0.20})`);
    sh.addColorStop(0.42, 'rgba(255,255,255,0)');
    sh.addColorStop(1, 'rgba(255,255,255,0.08)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, 200, 180);
  }

  ctx.restore();

  // 외곽 베벨 림 마무리
  ctx.strokeStyle = 'rgba(44,38,35,0.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke(op);
}


// =====================================================================
// [2] 토퍼 Pro v29 — 20종 다층 색지·호일·글리터·홀로그램 파츠 & 상업용 완제품 구도 프리셋
// - 모든 파츠는 Silhouette 1:1 커팅용 외곽 `path`(60×60 기준) + 다층 장식 `subLayers`를 동시 보유
// - 단색 1줄 클립아트 0% · 실제 350g 흑지 웰드 + 메탈릭 호일 + 논셰드 글리터 + 펄지 광택 구현
// =====================================================================
export const PHOTOREAL_TOPPER_PARTS = [
  {
    id: 'part_party_bear', cat: '캐릭터', name: '생일 곰돌이 몸통', w: 54, h: 62,
    defaultPaper: 'paper_snow_white', defaultColor: '#FFF5E4',
    path: 'M 20 8 C 25 6 28 11 32 11 C 36 11 39 6 44 8 C 50 11 52 18 48 24 C 52 32 52 46 44 54 C 36 58 22 58 14 52 C 8 44 10 30 14 24 C 10 18 14 11 20 8 Z',
    subLayers: [
      { kind: 'circle', cx: 18, cy: 14, r: 7, fill: '#FFF5E4', stroke: '#231F20', sw: 2.2, finish: 'matte' },
      { kind: 'circle', cx: 42, cy: 14, r: 7, fill: '#FFF5E4', stroke: '#231F20', sw: 2.2, finish: 'matte' },
      { kind: 'path', d: 'M 14 26 C 14 13 46 13 46 26 C 48 34 49 46 42 54 C 36 58 22 58 16 54 C 10 46 11 34 14 26 Z', fill: '#FFF5E4', stroke: '#231F20', sw: 2.4, finish: 'matte' },
      { kind: 'circle', cx: 24, cy: 26, r: 2.1, fill: '#231F20', finish: 'matte' },
      { kind: 'circle', cx: 35, cy: 24, r: 2.1, fill: '#231F20', finish: 'matte' },
      { kind: 'circle', cx: 30, cy: 29, r: 2.6, fill: '#231F20', finish: 'matte' },
      { kind: 'circle', cx: 19, cy: 30, r: 3.5, fill: '#F9A8B8', finish: 'matte' },
      { kind: 'circle', cx: 40, cy: 29, r: 3.5, fill: '#F9A8B8', finish: 'matte' },
      { kind: 'path', d: 'M 36 39 C 46 37 48 45 38 47', fill: '#FFF5E4', stroke: '#231F20', sw: 2.2, finish: 'matte' }
    ]
  },
  {
    id: 'part_party_hat', cat: '캐릭터', name: '줄무늬 고깔모자', w: 30, h: 32,
    defaultPaper: 'paper_mermaid_210', defaultColor: '#8E7CC3',
    path: 'M 30 6 L 52 50 Q 30 56 8 50 Z',
    subLayers: [
      { kind: 'path', d: 'M 30 10 L 50 50 Q 30 55 10 50 Z', fill: '#8E7CC3', stroke: '#231F20', sw: 2.4, finish: 'matte' },
      { kind: 'path', d: 'M 23 24 L 39 29 M 17 36 L 44 41 M 12 46 L 48 49', fill: 'none', stroke: '#EDE7F6', sw: 3.2 },
      { kind: 'circle', cx: 30, cy: 8, r: 5.2, fill: '#F9C5D1', stroke: '#231F20', sw: 2.0, finish: 'pearl' }
    ]
  },
  {
    id: 'part_birthday_candle', cat: '캐릭터', name: '생일 촛불 파츠', w: 28, h: 48,
    defaultPaper: 'paper_foil_champagne', defaultColor: '#FDE047',
    path: 'M 30 4 C 38 14 38 22 30 24 C 22 22 22 14 30 4 Z M 18 26 L 42 26 L 42 56 L 18 56 Z',
    subLayers: [
      { kind: 'path', d: 'M 30 4 C 39 14 38 23 30 24 C 22 23 21 14 30 4 Z', fill: '#FDE047', stroke: '#231F20', sw: 2.2, finish: 'foil' },
      { kind: 'path', d: 'M 19 27 L 41 27 L 41 55 L 19 55 Z', fill: '#FDE68A', stroke: '#231F20', sw: 2.4, finish: 'matte' },
      { kind: 'path', d: 'M 19 36 L 41 31 M 19 46 L 41 41 M 19 54 L 41 49', fill: 'none', stroke: '#EA8C55', sw: 3.6 },
      { kind: 'path', d: 'M 19 27 Q 25 33 30 28 Q 35 34 41 27 L 41 32 L 19 32 Z', fill: '#FFFFFF', stroke: '#231F20', sw: 1.4, finish: 'matte' }
    ]
  },
  {
    id: 'part_rose_cluster', cat: '보태니컬', name: '다층 장미 부케', w: 58, h: 48,
    defaultPaper: 'paper_mermaid_210', defaultColor: '#E15B78',
    path: 'M 30 6 C 42 4 54 12 56 26 C 58 40 46 54 30 56 C 14 54 2 40 4 26 C 6 12 18 4 30 6 Z',
    subLayers: [
      { kind: 'path', d: 'M 14 38 C 4 32 2 22 10 18 C 16 24 20 30 22 38 Z', fill: '#3B7A57', finish: 'matte' },
      { kind: 'path', d: 'M 46 38 C 56 32 58 22 50 18 C 44 24 40 30 38 38 Z', fill: '#4A8E66', finish: 'matte' },
      { kind: 'path', d: 'M 20 46 C 14 54 24 58 30 50 C 36 58 46 54 40 46 Z', fill: '#2F6849', finish: 'matte' },
      { kind: 'circle', cx: 20, cy: 26, r: 12, fill: '#D94B6A', finish: 'pearl' },
      { kind: 'circle', cx: 40, cy: 26, r: 12, fill: '#E86E89', finish: 'pearl' },
      { kind: 'circle', cx: 30, cy: 22, r: 14, fill: '#F08CA2', finish: 'pearl' },
      { kind: 'path', d: 'M 22 22 C 22 15 38 15 38 22 C 38 29 24 30 25 23 C 26 18 34 19 33 23', fill: 'none', stroke: '#FCE7EC', sw: 1.8 },
      { kind: 'circle', cx: 30, cy: 22, r: 3.4, fill: '#F7D070', finish: 'glitter' }
    ]
  },
  {
    id: 'part_tulip_bouquet', cat: '보태니컬', name: '튤립 꽃다발', w: 54, h: 58,
    defaultPaper: 'paper_mermaid_210', defaultColor: '#E11D48',
    path: 'M 30 4 C 44 6 54 20 50 38 L 36 56 L 24 56 L 10 38 C 6 20 16 6 30 4 Z',
    subLayers: [
      { kind: 'path', d: 'M 24 54 L 18 28 M 30 56 L 30 22 M 36 54 L 42 28', fill: 'none', stroke: '#2F6F4E', sw: 2.8 },
      { kind: 'path', d: 'M 26 48 C 14 42 10 32 14 26 C 18 34 22 40 28 46 Z', fill: '#3E8660', finish: 'matte' },
      { kind: 'path', d: 'M 34 48 C 46 42 50 32 46 26 C 42 34 38 40 32 46 Z', fill: '#4E9970', finish: 'matte' },
      { kind: 'path', d: 'M 10 22 C 10 10 24 10 24 22 C 24 30 10 30 10 22 Z', fill: '#E11D48', finish: 'pearl' },
      { kind: 'path', d: 'M 36 22 C 36 10 50 10 50 22 C 50 30 36 30 36 22 Z', fill: '#F43F5E', finish: 'pearl' },
      { kind: 'path', d: 'M 21 18 C 21 4 39 4 39 18 C 39 28 21 28 21 18 Z', fill: '#FB7185', finish: 'pearl' },
      { kind: 'path', d: 'M 24 12 L 30 4 L 36 12', fill: '#FFE4E6', finish: 'foil' },
      { kind: 'path', d: 'M 22 45 Q 30 42 38 45 L 36 49 Q 30 47 24 49 Z', fill: '#E5A99B', finish: 'foil' }
    ]
  },
  {
    id: 'part_camellia', cat: '보태니컬', name: '동백 · 백일꽃', w: 50, h: 50,
    defaultPaper: 'paper_glitter_red', defaultColor: '#C81E3A',
    path: 'M 30 6 C 46 6 56 18 54 34 C 52 48 40 56 26 54 C 12 52 4 40 6 24 C 8 12 18 6 30 6 Z',
    subLayers: [
      { kind: 'path', d: 'M 8 36 C 2 24 10 12 20 14 L 24 28 Z', fill: '#1E5238', finish: 'matte' },
      { kind: 'path', d: 'M 52 36 C 58 24 50 12 40 14 L 36 28 Z', fill: '#286646', finish: 'matte' },
      { kind: 'circle', cx: 30, cy: 17, r: 10, fill: '#B91C32', finish: 'pearl' },
      { kind: 'circle', cx: 42, cy: 26, r: 10, fill: '#CC233B', finish: 'pearl' },
      { kind: 'circle', cx: 38, cy: 40, r: 10, fill: '#B91C32', finish: 'pearl' },
      { kind: 'circle', cx: 22, cy: 40, r: 10, fill: '#D92B44', finish: 'pearl' },
      { kind: 'circle', cx: 18, cy: 26, r: 10, fill: '#E03750', finish: 'pearl' },
      { kind: 'circle', cx: 30, cy: 30, r: 9, fill: '#F04E66', finish: 'pearl' },
      { kind: 'circle', cx: 30, cy: 30, r: 4.5, fill: '#F7C948', finish: 'glitter' }
    ]
  },
  {
    id: 'part_laurel', cat: '보태니컬', name: '골드 월계수 리스', w: 62, h: 54,
    defaultPaper: 'paper_foil_champagne', defaultColor: '#D4AF37',
    path: 'M 30 56 C 10 48 2 28 10 8 C 18 14 22 24 20 34 C 14 28 10 24 8 28 C 12 40 20 48 30 56 Z M 30 56 C 50 48 58 28 50 8 C 42 14 38 24 40 34 C 46 28 50 24 52 28 C 48 40 40 48 30 56 Z',
    subLayers: [
      { kind: 'path', d: 'M 28 52 C 12 44 6 26 12 8', fill: 'none', stroke: '#9E7B2C', sw: 2.2 },
      { kind: 'path', d: 'M 32 52 C 48 44 54 26 48 8', fill: 'none', stroke: '#9E7B2C', sw: 2.2 },
      { kind: 'ellipse', cx: 12, cy: 16, rx: 4, ry: 7.5, rot: -25, fill: '#E5C76B', finish: 'foil' },
      { kind: 'ellipse', cx: 10, cy: 28, rx: 4.2, ry: 7.5, rot: -40, fill: '#D4AF37', finish: 'foil' },
      { kind: 'ellipse', cx: 15, cy: 40, rx: 4.2, ry: 7.5, rot: -58, fill: '#E5C76B', finish: 'foil' },
      { kind: 'ellipse', cx: 48, cy: 16, rx: 4, ry: 7.5, rot: 25, fill: '#E5C76B', finish: 'foil' },
      { kind: 'ellipse', cx: 50, cy: 28, rx: 4.2, ry: 7.5, rot: 40, fill: '#D4AF37', finish: 'foil' },
      { kind: 'ellipse', cx: 45, cy: 40, rx: 4.2, ry: 7.5, rot: 58, fill: '#E5C76B', finish: 'foil' },
      { kind: 'circle', cx: 30, cy: 52, r: 3.5, fill: '#FFF2B2', finish: 'glitter' }
    ]
  },
  {
    id: 'part_palm_tree', cat: '여행', name: '휴양지 야자수', w: 54, h: 60,
    defaultPaper: 'paper_mermaid_210', defaultColor: '#2E8B57',
    path: 'M 30 6 C 44 6 56 16 56 26 L 38 28 L 36 56 L 22 56 L 26 28 L 4 26 C 4 16 16 6 30 6 Z',
    subLayers: [
      { kind: 'path', d: 'M 24 56 Q 27 40 31 24 L 35 24 Q 32 40 32 56 Z', fill: '#8B5A3C', finish: 'matte' },
      { kind: 'path', d: 'M 32 22 C 20 12 8 14 4 24 C 14 21 22 21 30 24 Z', fill: '#2B7A4B', finish: 'matte' },
      { kind: 'path', d: 'M 32 22 C 20 6 12 6 8 12 C 18 12 24 16 30 22 Z', fill: '#3E9C62', finish: 'pearl' },
      { kind: 'path', d: 'M 32 22 C 44 12 56 14 58 24 C 48 21 40 21 34 24 Z', fill: '#2B7A4B', finish: 'matte' },
      { kind: 'path', d: 'M 32 22 C 44 6 52 6 54 12 C 44 12 38 16 34 22 Z', fill: '#4FB072', finish: 'pearl' },
      { kind: 'circle', cx: 29, cy: 25, r: 2.8, fill: '#6D4329' },
      { kind: 'circle', cx: 34, cy: 25, r: 2.8, fill: '#5C3720' }
    ]
  },
  {
    id: 'part_airplane', cat: '여행', name: '제트기 & 궤적', w: 62, h: 52,
    defaultPaper: 'paper_hologram', defaultColor: '#38BDF8',
    path: 'M 56 8 L 38 24 L 10 20 L 4 26 L 26 34 L 18 46 L 10 44 L 6 48 L 18 52 L 24 58 L 28 54 L 26 46 L 38 38 L 46 56 L 52 50 L 48 28 Z',
    subLayers: [
      { kind: 'path', d: 'M 4 54 Q 20 48 28 36', fill: 'none', stroke: '#93C5FD', sw: 2.2, dash: [3, 2] },
      { kind: 'path', d: 'M 56 8 C 52 14 44 22 36 28 L 10 22 L 6 26 L 28 34 L 20 44 L 12 43 L 10 46 L 20 49 L 25 56 L 28 53 L 27 45 L 38 37 L 45 54 L 50 50 L 46 28 C 52 20 58 12 56 8 Z', fill: '#38BDF8', finish: 'hologram' },
      { kind: 'path', d: 'M 54 10 C 48 16 40 24 32 30', fill: 'none', stroke: '#FFFFFF', sw: 2.0 }
    ]
  },
  {
    id: 'part_royal_crown', cat: '아이콘', name: '글리터 로얄 왕관', w: 58, h: 40,
    defaultPaper: 'paper_glitter_gold', defaultColor: '#E0B24C',
    path: 'M 6 44 L 4 16 L 18 28 L 30 8 L 42 28 L 56 16 L 54 44 Z',
    subLayers: [
      { kind: 'path', d: 'M 8 42 L 5 18 L 19 29 L 30 10 L 41 29 L 55 18 L 52 42 Z', fill: '#D9A73E', finish: 'glitter' },
      { kind: 'path', d: 'M 8 42 L 52 42 L 53 48 L 7 48 Z', fill: '#B68524', finish: 'foil' },
      { kind: 'circle', cx: 5, cy: 16, r: 3.4, fill: '#FFF3B8', finish: 'foil' },
      { kind: 'circle', cx: 30, cy: 8, r: 4.2, fill: '#FFF3B8', finish: 'foil' },
      { kind: 'circle', cx: 55, cy: 16, r: 3.4, fill: '#FFF3B8', finish: 'foil' },
      { kind: 'circle', cx: 30, cy: 33, r: 3.6, fill: '#F43F5E', finish: 'glitter' },
      { kind: 'circle', cx: 18, cy: 35, r: 2.4, fill: '#FDE68A', finish: 'foil' },
      { kind: 'circle', cx: 42, cy: 35, r: 2.4, fill: '#FDE68A', finish: 'foil' }
    ]
  },
  {
    id: 'part_shooting_stars', cat: '데코', name: '글리터 슈팅스타 3연발', w: 56, h: 48,
    defaultPaper: 'paper_glitter_gold', defaultColor: '#FACC15',
    path: 'M 6 44 Q 26 26 54 8 L 56 26 L 40 42 L 10 52 Z',
    subLayers: [
      { kind: 'path', d: 'M 6 48 Q 22 36 44 16', fill: 'none', stroke: '#1B1A19', sw: 4.5 },
      { kind: 'path', d: 'M 14 54 Q 30 42 50 28', fill: 'none', stroke: '#1B1A19', sw: 3.5 },
      { kind: 'path', d: 'M 6 48 Q 22 36 44 16', fill: 'none', stroke: '#FDE047', sw: 2.2 },
      { kind: 'path', d: 'M 14 54 Q 30 42 50 28', fill: 'none', stroke: '#FBBF24', sw: 1.8 },
      { kind: 'path', d: 'M 44 4 L 47 12 L 56 13 L 49 18 L 51 26 L 44 21 L 37 26 L 39 18 L 32 13 L 41 12 Z', fill: '#FACC15', finish: 'glitter' },
      { kind: 'path', d: 'M 26 12 L 28.5 18 L 35 18.5 L 30 22.5 L 31.5 29 L 26 25.5 L 20.5 29 L 22 22.5 L 17 18.5 L 23.5 18 Z', fill: '#FDE047', finish: 'foil' },
      { kind: 'path', d: 'M 48 26 L 50 31 L 55 31.5 L 51 34.5 L 52 39.5 L 48 37 L 44 39.5 L 45 34.5 L 41 31.5 L 46 31 Z', fill: '#F59E0B', finish: 'glitter' }
    ]
  },
  {
    id: 'part_grad_cap', cat: '아이콘', name: '졸업 학사모·금술', w: 66, h: 42,
    defaultPaper: 'paper_mermaid_350', defaultColor: '#1E293B',
    path: 'M 30 6 L 58 20 L 30 34 L 2 20 Z M 14 28 L 14 44 C 24 50 36 50 46 44 L 46 28 L 30 36 Z',
    subLayers: [
      { kind: 'path', d: 'M 14 27 L 14 44 C 22 50 38 50 46 44 L 46 27 L 30 35 Z', fill: '#1E293B', finish: 'matte' },
      { kind: 'path', d: 'M 30 6 L 58 20 L 30 34 L 2 20 Z', fill: '#334155', finish: 'pearl' },
      { kind: 'path', d: 'M 30 20 Q 44 24 50 34 L 50 46', fill: 'none', stroke: '#E5B94E', sw: 2.2 },
      { kind: 'path', d: 'M 47 45 L 53 45 L 55 54 L 45 54 Z', fill: '#D4AF37', finish: 'foil' },
      { kind: 'circle', cx: 30, cy: 20, r: 2.6, fill: '#FDE68A', finish: 'foil' }
    ]
  },
  {
    id: 'part_silk_ribbon', cat: '리본', name: '볼륨 실크 리본', w: 68, h: 42,
    defaultPaper: 'paper_foil_rose', defaultColor: '#E57A93',
    path: 'M 30 24 C 18 8 4 10 6 24 C 8 34 18 34 26 30 L 14 54 L 24 48 L 30 34 L 36 48 L 46 54 L 34 30 C 42 34 52 34 54 24 C 56 10 42 8 30 24 Z',
    subLayers: [
      { kind: 'path', d: 'M 26 30 L 13 54 L 21 50 L 25 56 L 30 34 Z', fill: '#C85D78', finish: 'pearl' },
      { kind: 'path', d: 'M 34 30 L 47 54 L 39 50 L 35 56 L 30 34 Z', fill: '#C85D78', finish: 'pearl' },
      { kind: 'path', d: 'M 28 24 C 16 8 4 10 6 24 C 8 35 20 34 28 28 Z', fill: '#E87E98', finish: 'foil' },
      { kind: 'path', d: 'M 32 24 C 44 8 56 10 54 24 C 52 35 40 34 32 28 Z', fill: '#EE8FA6', finish: 'foil' },
      { kind: 'ellipse', cx: 30, cy: 26, rx: 6, ry: 5, fill: '#F7B7C7', finish: 'foil' }
    ]
  },
  {
    id: 'part_ribbon_banner', cat: '리본', name: '3D 입체 배너 리본', w: 112, h: 32,
    defaultPaper: 'paper_foil_rose', defaultColor: '#F29CB0',
    path: 'M 10 12 Q 30 6 50 12 L 58 10 L 53 28 L 58 46 L 48 40 Q 30 34 12 40 L 2 46 L 7 28 L 2 10 Z',
    subLayers: [
      { kind: 'path', d: 'M 2 14 L 14 14 L 14 44 L 2 48 L 7 31 Z', fill: '#B85B72', finish: 'matte' },
      { kind: 'path', d: 'M 58 14 L 46 14 L 46 44 L 58 48 L 53 31 Z', fill: '#B85B72', finish: 'matte' },
      { kind: 'path', d: 'M 10 10 Q 30 4 50 10 L 50 40 Q 30 34 10 40 Z', fill: '#F4A9BB', finish: 'pearl' },
      { kind: 'path', d: 'M 12 14 Q 30 9 48 14', fill: 'none', stroke: '#FFF0F3', sw: 1.1 }
    ]
  },
  {
    id: 'part_floral_wreath', cat: '프레임', name: '보태니컬 꽃 리스', w: 92, h: 92,
    defaultPaper: 'paper_mermaid_210', defaultColor: '#4A8B63',
    path: 'M 30 4 A 26 26 0 1 0 30.1 4 Z M 30 12 A 18 18 0 1 1 29.9 12 Z',
    subLayers: [
      { kind: 'circle', cx: 30, cy: 30, r: 23, fill: 'none', stroke: '#3D7A56', sw: 4.2 },
      { kind: 'circle', cx: 30, cy: 30, r: 21, fill: 'none', stroke: '#72B089', sw: 1.6, dash: [4, 3] },
      { kind: 'circle', cx: 14, cy: 14, r: 5.5, fill: '#F472B6', finish: 'pearl' },
      { kind: 'circle', cx: 21, cy: 9, r: 4.5, fill: '#FDE68A', finish: 'glitter' },
      { kind: 'circle', cx: 46, cy: 14, r: 5.5, fill: '#FB7185', finish: 'pearl' },
      { kind: 'circle', cx: 48, cy: 44, r: 5.2, fill: '#F9A8D4', finish: 'pearl' },
      { kind: 'circle', cx: 12, cy: 44, r: 5.0, fill: '#FDE047', finish: 'glitter' },
      { kind: 'circle', cx: 14, cy: 14, r: 1.8, fill: '#FEF08A' },
      { kind: 'circle', cx: 46, cy: 14, r: 1.8, fill: '#FEF08A' }
    ]
  },
  {
    id: 'part_heart_floral', cat: '프레임', name: '꽃밭 하트 프레임', w: 78, h: 72,
    defaultPaper: 'paper_mermaid_210', defaultColor: '#F472B6',
    path: 'M 30 56 C 10 42 2 28 2 18 C 2 8 10 2 19 2 C 25 2 28 6 30 11 C 32 6 35 2 41 2 C 50 2 58 8 58 18 C 58 28 50 42 30 56 Z',
    subLayers: [
      { kind: 'path', d: 'M 30 54 C 12 41 4 28 4 18 C 4 9 11 4 19 4 C 24 4 28 8 30 13 C 32 8 36 4 41 4 C 49 4 56 9 56 18 C 56 28 48 41 30 54 Z', fill: 'none', stroke: '#3B7A57', sw: 4.5 },
      { kind: 'circle', cx: 12, cy: 12, r: 5.0, fill: '#F472B6', finish: 'pearl' },
      { kind: 'circle', cx: 48, cy: 12, r: 5.0, fill: '#FB7185', finish: 'pearl' },
      { kind: 'circle', cx: 8, cy: 26, r: 4.5, fill: '#FDE68A', finish: 'glitter' },
      { kind: 'circle', cx: 52, cy: 26, r: 4.5, fill: '#FDE68A', finish: 'glitter' },
      { kind: 'circle', cx: 18, cy: 40, r: 4.4, fill: '#A78BFA', finish: 'pearl' },
      { kind: 'circle', cx: 42, cy: 40, r: 4.4, fill: '#F9A8D4', finish: 'pearl' }
    ]
  },
  {
    id: 'part_holo_heart', cat: '데코', name: '홀로그램 볼륨 하트', w: 40, h: 36,
    defaultPaper: 'paper_hologram', defaultColor: '#F472B6',
    path: 'M 30 54 C 12 41 4 28 4 18 C 4 9 11 4 19 4 C 24 4 28 8 30 13 C 32 8 36 4 41 4 C 49 4 56 9 56 18 C 56 28 48 41 30 54 Z',
    subLayers: [
      { kind: 'path', d: 'M 30 54 C 12 41 4 28 4 18 C 4 9 11 4 19 4 C 24 4 28 8 30 13 C 32 8 36 4 41 4 C 49 4 56 9 56 18 C 56 28 48 41 30 54 Z', fill: '#F472B6', finish: 'hologram' },
      { kind: 'path', d: 'M 14 14 Q 16 10 21 11', fill: 'none', stroke: '#FFFFFF', sw: 2.8 }
    ]
  },
  {
    id: 'part_full_moon', cat: '아이콘', name: '한가위 보름달·토끼', w: 58, h: 58,
    defaultPaper: 'paper_glitter_gold', defaultColor: '#FDE047',
    path: 'M 30 4 A 26 26 0 1 0 30.1 4 Z',
    subLayers: [
      { kind: 'circle', cx: 30, cy: 30, r: 25, fill: '#FDE047', finish: 'glitter' },
      { kind: 'path', d: 'M 10 38 Q 24 30 42 36', fill: 'none', stroke: '#B45309', sw: 1.6 },
      { kind: 'ellipse', cx: 24, cy: 38, rx: 6, ry: 7, fill: '#FFFFFF', finish: 'pearl' },
      { kind: 'ellipse', cx: 22, cy: 27, rx: 2.2, ry: 6, rot: -12, fill: '#FFFFFF' },
      { kind: 'ellipse', cx: 27, cy: 27, rx: 2.2, ry: 6, rot: 14, fill: '#FFFFFF' },
      { kind: 'circle', cx: 40, cy: 20, r: 3.2, fill: '#FB7185' },
      { kind: 'circle', cx: 46, cy: 26, r: 2.5, fill: '#F472B6' }
    ]
  },
  {
    id: 'part_tree', cat: '아이콘', name: '오너먼트 크리스마스 트리', w: 52, h: 60,
    defaultPaper: 'paper_mermaid_210', defaultColor: '#2F855A',
    path: 'M 30 2 L 46 22 L 38 22 L 50 40 L 40 40 L 54 56 L 6 56 L 20 40 L 10 40 L 22 22 L 14 22 Z',
    subLayers: [
      { kind: 'path', d: 'M 26 52 L 34 52 L 34 59 L 26 59 Z', fill: '#7C4D30' },
      { kind: 'path', d: 'M 30 6 L 45 24 L 37 24 L 49 40 L 39 40 L 53 54 L 7 54 L 21 40 L 11 40 L 23 24 L 15 24 Z', fill: '#276E4A', finish: 'pearl' },
      { kind: 'path', d: 'M 18 32 Q 30 37 42 30 M 14 46 Q 30 51 46 44', fill: 'none', stroke: '#FDE68A', sw: 1.6 },
      { kind: 'circle', cx: 26, cy: 26, r: 2.5, fill: '#EF4444', finish: 'glitter' },
      { kind: 'circle', cx: 36, cy: 36, r: 2.6, fill: '#FACC15', finish: 'glitter' },
      { kind: 'circle', cx: 24, cy: 46, r: 2.6, fill: '#F472B6', finish: 'glitter' },
      { kind: 'path', d: 'M 30 1 L 32 6 L 37 6.5 L 33 9.5 L 34.5 14 L 30 11.5 L 25.5 14 L 27 9.5 L 23 6.5 L 28 6 Z', fill: '#FDE047', finish: 'foil' }
    ]
  },
  {
    id: 'part_champagne_glass', cat: '아이콘', name: '축하 샴페인 잔', w: 46, h: 56,
    defaultPaper: 'paper_foil_champagne', defaultColor: '#E8C56E',
    path: 'M 18 6 L 42 6 L 38 34 L 32 38 L 32 52 L 42 56 L 18 56 L 28 52 L 28 38 L 22 34 Z',
    subLayers: [
      { kind: 'path', d: 'M 20 8 L 40 8 L 37 32 C 36 37 24 37 23 32 Z', fill: '#F8FAFC', finish: 'pearl' },
      { kind: 'path', d: 'M 22 18 L 38 18 L 36 31 C 35 35 25 35 24 31 Z', fill: '#F3C969', finish: 'foil' },
      { kind: 'path', d: 'M 30 36 L 30 53 M 20 55 L 40 55', fill: 'none', stroke: '#D4AF37', sw: 2.6 },
      { kind: 'circle', cx: 28, cy: 13, r: 1.8, fill: '#FFF3B8' },
      { kind: 'circle', cx: 34, cy: 10, r: 1.4, fill: '#FFF3B8' }
    ]
  },
  {
    id: 'part_arch_frame', cat: '프레임', name: '펄 웨딩 아치 프레임', w: 94, h: 110,
    defaultPaper: 'paper_stardream', defaultColor: '#F3E9DC',
    path: 'M 6 58 L 6 28 A 24 24 0 0 1 54 28 L 54 58 Z',
    subLayers: [
      { kind: 'path', d: 'M 6 58 L 6 28 A 24 24 0 0 1 54 28 L 54 58 Z', fill: '#F3E9DC', finish: 'pearl' },
      { kind: 'path', d: 'M 11 54 L 11 28 A 19 19 0 0 1 49 28 L 49 54 Z', fill: 'none', stroke: '#C8A35F', sw: 1.8 }
    ]
  },
  {
    id: 'part_sparkle_set', cat: '데코', name: '4각 다이아 스파클', w: 28, h: 28,
    defaultPaper: 'paper_foil_champagne', defaultColor: '#FBBF24',
    path: 'M 30 2 Q 33 27 58 30 Q 33 33 30 58 Q 27 33 2 30 Q 27 27 30 2 Z',
    subLayers: [
      { kind: 'path', d: 'M 30 4 Q 33 27 56 30 Q 33 33 30 56 Q 27 33 4 30 Q 27 27 30 4 Z', fill: '#FDE047', finish: 'foil' },
      { kind: 'path', d: 'M 14 10 Q 15 15 20 16 Q 15 17 14 22 Q 13 17 8 16 Q 13 15 14 10 Z', fill: '#FFF7CC', finish: 'glitter' }
    ]
  },
  {
    id: 'part_cloud', cat: '데코', name: '파스텔 뭉게 구름', w: 62, h: 38,
    defaultPaper: 'paper_snow_white', defaultColor: '#FFFFFF',
    path: 'M 14 48 L 48 48 C 56 48 58 40 56 34 C 54 28 48 26 44 26 C 42 14 32 10 24 14 C 18 16 14 22 14 28 C 6 28 2 34 4 42 C 5 46 9 48 14 48 Z',
    subLayers: [
      { kind: 'path', d: 'M 14 48 L 48 48 C 56 48 58 40 56 34 C 54 28 48 26 44 26 C 42 14 32 10 24 14 C 18 16 14 22 14 28 C 6 28 2 34 4 42 C 5 46 9 48 14 48 Z', fill: '#FFFFFF', finish: 'pearl' },
      { kind: 'path', d: 'M 14 45 L 46 45', fill: 'none', stroke: '#E0F2FE', sw: 2.6 }
    ]
  }
];

export function drawRichTopperSubLayers(ctx, p, w, h, papersMap = {}, shimmerAngle = 35) {
  if (!p?.subLayers || p.subLayers.length === 0) return false;
  const sx = w / 60;
  const sy = h / 60;
  const rad = (shimmerAngle * Math.PI) / 180;
  const rng = mulberry32(String(p.id || p.name || 'tp').split('').reduce((a, c) => a + c.charCodeAt(0), 17));

  const makeFinishPaint = (col, finish) => {
    if (!col || col === 'none') return null;
    if (finish === 'hologram') {
      const g = ctx.createLinearGradient(0, 0, 60, 60);
      g.addColorStop(0, '#A5F3FC');
      g.addColorStop(0.28, '#F5D0FE');
      g.addColorStop(0.54, '#FEF08A');
      g.addColorStop(0.78, '#86EFAC');
      g.addColorStop(1, '#C7D2FE');
      return g;
    }
    if (finish === 'foil' || finish === 'glitter') {
      const g = ctx.createLinearGradient(
        30 - Math.cos(rad) * 32, 30 - Math.sin(rad) * 32,
        30 + Math.cos(rad) * 32, 30 + Math.sin(rad) * 32
      );
      g.addColorStop(0, mixHex(col, '#2B2118', 0.28));
      g.addColorStop(0.36, col);
      g.addColorStop(0.50, '#FFFDF5');
      g.addColorStop(0.64, col);
      g.addColorStop(1, mixHex(col, '#2B2118', 0.22));
      return g;
    }
    if (finish === 'pearl') {
      const g = ctx.createLinearGradient(0, 0, 60, 60);
      g.addColorStop(0, mixHex(col, '#FFFFFF', 0.25));
      g.addColorStop(0.55, col);
      g.addColorStop(1, mixHex(col, '#221C1A', 0.14));
      return g;
    }
    return col;
  };

  ctx.save();
  ctx.scale(sx, sy);
  p.subLayers.forEach((ly) => {
    ctx.save();
    ctx.shadowColor = 'rgba(20,14,10,0.18)';
    ctx.shadowBlur = 1.6;
    ctx.shadowOffsetY = 0.8;

    const fillPaint = makeFinishPaint(ly.fill, ly.finish);
    if (ly.kind === 'path' && ly.d) {
      const p2d = new Path2D(ly.d);
      if (fillPaint) {
        ctx.fillStyle = fillPaint;
        ctx.fill(p2d);
        if (ly.finish === 'glitter') {
          ctx.save();
          ctx.clip(p2d);
          for (let g = 0; g < 26; g++) {
            ctx.fillStyle = g % 2 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(255,244,180,0.55)';
            ctx.fillRect(rng() * 60, rng() * 60, 1.1, 1.1);
          }
          ctx.restore();
        }
      }
      if (ly.stroke) {
        ctx.strokeStyle = ly.stroke;
        ctx.lineWidth = ly.sw || 1.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (ly.dash) ctx.setLineDash(ly.dash);
        ctx.stroke(p2d);
        ctx.setLineDash([]);
      }
    } else if (ly.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(ly.cx, ly.cy, ly.r, 0, Math.PI * 2);
      if (fillPaint) { ctx.fillStyle = fillPaint; ctx.fill(); }
      if (ly.stroke) {
        ctx.strokeStyle = ly.stroke;
        ctx.lineWidth = ly.sw || 1.2;
        if (ly.dash) ctx.setLineDash(ly.dash);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (ly.kind === 'ellipse') {
      ctx.translate(ly.cx, ly.cy);
      if (ly.rot) ctx.rotate((ly.rot * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, 0, ly.rx, ly.ry, 0, 0, Math.PI * 2);
      if (fillPaint) { ctx.fillStyle = fillPaint; ctx.fill(); }
      if (ly.stroke) { ctx.strokeStyle = ly.stroke; ctx.lineWidth = ly.sw || 1.2; ctx.stroke(); }
    }
    ctx.restore();
  });
  ctx.restore();
  void papersMap;
  return true;
}

export function getTopperPartThumbDataUrl(part) {
  if (typeof document === 'undefined' || !part) return '';
  if (TOPPER_THUMB_CACHE[part.id]) return TOPPER_THUMB_CACHE[part.id];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.translate(14, 14);
  if (part.path) {
    ctx.save();
    ctx.scale(100 / 60, 100 / 60);
    const p2d = new Path2D(part.path);
    ctx.strokeStyle = 'rgba(27,26,25,0.85)';
    ctx.lineWidth = 4.2;
    ctx.lineJoin = 'round';
    ctx.stroke(p2d);
    ctx.restore();
  }
  drawRichTopperSubLayers(ctx, part, 100, 100, {}, 38);
  ctx.restore();
  const url = c.toDataURL('image/png');
  TOPPER_THUMB_CACHE[part.id] = url;
  return url;
}

function makePartInstance(presetId, x, y, w, h, overrides = {}) {
  const bp = PHOTOREAL_TOPPER_PARTS.find((p) => p.id === presetId) || PHOTOREAL_TOPPER_PARTS[0];
  return {
    id: `pr_${presetId}_${Math.round(x)}_${Math.round(y)}`,
    kind: 'shape',
    presetId: bp.id,
    name: bp.name,
    x, y, w, h,
    rot: 0,
    layerIdx: 2,
    paperId: bp.defaultPaper || 'paper_mermaid_210',
    color: bp.defaultColor || '#F472B6',
    path: bp.path,
    subLayers: bp.subLayers,
    applyMode: w <= 24 ? 'tweezer' : 'manual',
    ...overrides
  };
}

export const TOPPER_COMMERCIAL_PRESETS = [
  {
    id: 'tp_bear_birthday_layered',
    genre: 'cake',
    label: '곰돌이 생일 다층 (평면도 추천)',
    desc: '8레이어 완전 분리 · 베이스 + 검정아웃라인 + 고깔곰돌이 + 촛불 + 4단 문구',
    buildDoc: () => ({
      title: '여보 생일 축하해 곰돌이 토퍼',
      genre: 'cake',
      method: 'layered',
      boardW: 170,
      boardH: 136,
      baseColor: '#1B1A19',
      basePaperId: 'paper_black_350',
      baseOffsetMm: 5.5,
      foamMm: 1.5,
      stickType: 'acrylic_single',
      stickLenMm: 150,
      includeBackCover: true,
      cakeSize: 'size1',
      parts: [
        makePartInstance('part_party_hat', 20, 12, 26, 28, { rot: -22, layerIdx: 3 }),
        makePartInstance('part_party_bear', 14, 30, 52, 62, { rot: -4, layerIdx: 3 }),
        makePartInstance('part_birthday_candle', 56, 46, 26, 46, { rot: 4, layerIdx: 3 }),
        { id: 't_b_1', kind: 'text', name: '1단 강조', text: '여보생일', x: 118, y: 34, fontSize: 19, fontWeight: 900, rot: 0, curveDeg: 0, letterSpacing: 0, layerIdx: 3, paperId: 'paper_mermaid_210', color: '#FBCFE8', applyMode: 'transfer' },
        { id: 't_b_2', kind: 'text', name: '2단 메인', text: '축하해', x: 118, y: 58, fontSize: 18, fontWeight: 900, rot: 0, curveDeg: 0, letterSpacing: 0.2, layerIdx: 3, paperId: 'paper_snow_white', color: '#FFFFFF', applyMode: 'transfer' },
        { id: 't_b_3', kind: 'text', name: '3단 서브', text: '평생함께', x: 118, y: 80, fontSize: 17, fontWeight: 900, rot: 0, curveDeg: 0, letterSpacing: 0, layerIdx: 3, paperId: 'paper_mermaid_210', color: '#FBCFE8', applyMode: 'transfer' },
        { id: 't_b_4', kind: 'text', name: '4단 하단', text: '행복하자', x: 118, y: 102, fontSize: 18, fontWeight: 900, rot: 0, curveDeg: 0, letterSpacing: 0.2, layerIdx: 3, paperId: 'paper_snow_white', color: '#FFFFFF', applyMode: 'transfer' }
      ]
    })
  },
  {
    id: 'tp_retire_flower',
    genre: 'cake',
    label: '감사 · 꽃길 퇴임',
    desc: '장미 부케 + 3단 아치 타이포 + 리본 배너 (흑지 350g 웰드)',
    buildDoc: () => ({
      title: '감사 꽃길 기념 토퍼',
      genre: 'cake',
      method: 'layered',
      boardW: 175,
      boardH: 138,
      baseColor: '#1B1A19',
      basePaperId: 'paper_black_350',
      baseOffsetMm: 6.2,
      foamMm: 1.5,
      stickType: 'acrylic_single',
      stickLenMm: 150,
      includeBackCover: true,
      cakeSize: 'size1',
      parts: [
        makePartInstance('part_rose_cluster', 38, 10, 40, 32, { rot: -10, layerIdx: 3 }),
        makePartInstance('part_rose_cluster', 97, 10, 40, 32, { rot: 10, layerIdx: 3 }),
        { id: 't_r1', kind: 'text', name: '상단 강조', text: '그동안 고생 많으셨습니다', x: 87.5, y: 48, fontSize: 12.5, fontWeight: 900, rot: 0, curveDeg: 12, letterSpacing: -0.2, layerIdx: 2, paperId: 'paper_foil_champagne', color: '#F3D283', applyMode: 'transfer' },
        { id: 't_r2', kind: 'text', name: '메인 문구', text: '꽃길만 걸으세요', x: 87.5, y: 74, fontSize: 21, fontWeight: 900, rot: 0, curveDeg: 0, letterSpacing: -0.3, layerIdx: 3, paperId: 'paper_mermaid_210', color: '#FBCFE8', applyMode: 'transfer' },
        makePartInstance('part_ribbon_banner', 32, 88, 111, 26, { layerIdx: 2 }),
        { id: 't_r3', kind: 'text', name: '리본 문구', text: '존경하고 사랑합니다', x: 87.5, y: 103, fontSize: 11, fontWeight: 900, rot: 0, layerIdx: 3, paperId: 'paper_snow_white', color: '#FFFFFF', applyMode: 'transfer' },
        makePartInstance('part_sparkle_set', 20, 62, 16, 16, { layerIdx: 3 }),
        makePartInstance('part_sparkle_set', 139, 62, 16, 16, { layerIdx: 3 })
      ]
    })
  },
  {
    id: 'tp_holo_headband',
    genre: 'hairpin',
    label: '홀로그램 생일 머리띠',
    desc: '역동적 사선 오로라 홀로그램 + 슈팅스타 3연발',
    buildDoc: () => ({
      title: '홀로그램 주인공 머리띠 토퍼',
      genre: 'hairpin',
      method: 'layered',
      boardW: 180,
      boardH: 118,
      baseColor: '#161618',
      basePaperId: 'paper_black_350',
      baseOffsetMm: 6.0,
      foamMm: 1.5,
      stickType: 'none',
      includeBackCover: true,
      parts: [
        makePartInstance('part_shooting_stars', 22, 16, 36, 30, { rot: -10, layerIdx: 3 }),
        makePartInstance('part_royal_crown', 106, 8, 36, 26, { rot: 10, layerIdx: 3 }),
        { id: 't_h1', kind: 'text', name: '서브 문구', text: '오늘의 주인공', x: 90, y: 46, fontSize: 15.5, fontWeight: 900, rot: -4, curveDeg: 8, letterSpacing: 0.2, layerIdx: 2, paperId: 'paper_snow_white', color: '#FFFFFF', applyMode: 'transfer' },
        { id: 't_h2', kind: 'text', name: '메인 홀로그램', text: 'HAPPY DAY!', x: 84, y: 78, fontSize: 19.5, fontWeight: 900, rot: -4, curveDeg: 0, letterSpacing: 0.3, layerIdx: 3, paperId: 'paper_hologram', color: '#C7E0F4', applyMode: 'transfer' },
        makePartInstance('part_holo_heart', 142, 62, 20, 18, { rot: 12, layerIdx: 3 })
      ]
    })
  },
  {
    id: 'tp_travel_vacation',
    genre: 'travel',
    label: '여행 · 휴양지 포토프롭',
    desc: '야자수 + 제트기 궤적 + 날짜 리본바 (역광 실루엣)',
    buildDoc: () => ({
      title: '행복한 우리 가족 여행 토퍼',
      genre: 'travel',
      method: 'layered',
      boardW: 188,
      boardH: 122,
      baseColor: '#1B1A19',
      basePaperId: 'paper_black_350',
      baseOffsetMm: 4.8,
      foamMm: 1.5,
      stickType: 'hand_grip',
      includeBackCover: true,
      parts: [
        makePartInstance('part_palm_tree', 12, 28, 44, 52, { rot: -8, layerIdx: 3 }),
        makePartInstance('part_airplane', 126, 8, 46, 38, { rot: -6, layerIdx: 3 }),
        makePartInstance('part_cloud', 14, 14, 38, 24, { layerIdx: 2 }),
        { id: 't_tr1', kind: 'text', name: '상단 문구', text: '행복한 우리가족', x: 96, y: 44, fontSize: 16, fontWeight: 900, rot: 0, curveDeg: 12, layerIdx: 2, paperId: 'paper_snow_white', color: '#FFFFFF', applyMode: 'transfer' },
        { id: 't_tr2', kind: 'text', name: '여행지', text: 'JEJU TRIP', x: 96, y: 72, fontSize: 23, fontWeight: 900, rot: 0, layerIdx: 3, paperId: 'paper_hologram', color: '#7DD3FC', applyMode: 'transfer' },
        { id: 't_tr3', kind: 'text', name: '날짜 바', text: '2026.05.01 ~ 05.05', x: 96, y: 98, fontSize: 11.5, fontWeight: 900, rot: 0, layerIdx: 2, paperId: 'paper_foil_champagne', color: '#FDE68A', applyMode: 'transfer' }
      ]
    })
  },
  {
    id: 'tp_bouquet_tulip',
    genre: 'bouquet',
    label: '꽃다발 · 스승/감사',
    desc: '다층 튤립 꽃다발 + 하트 프레임 + 장막대 보강',
    buildDoc: () => ({
      title: '튤립 감사 꽃다발 토퍼',
      genre: 'bouquet',
      method: 'layered',
      boardW: 155,
      boardH: 138,
      baseColor: '#1B1A19',
      basePaperId: 'paper_black_350',
      baseOffsetMm: 4.6,
      foamMm: 1.5,
      stickType: 'acrylic_single',
      stickLenMm: 250,
      includeBackCover: true,
      parts: [
        makePartInstance('part_tulip_bouquet', 52, 6, 52, 54, { layerIdx: 3 }),
        { id: 't_b1', kind: 'text', name: '대상', text: '소중한 당신께', x: 78, y: 72, fontSize: 16, fontWeight: 900, rot: 0, layerIdx: 2, paperId: 'paper_foil_rose', color: '#FBCFE8', applyMode: 'transfer' },
        { id: 't_b2', kind: 'text', name: '메시지', text: '늘 감사합니다', x: 78, y: 96, fontSize: 19, fontWeight: 900, rot: 0, layerIdx: 3, paperId: 'paper_snow_white', color: '#FFFFFF', applyMode: 'transfer' },
        makePartInstance('part_silk_ribbon', 46, 104, 62, 30, { layerIdx: 3 })
      ]
    })
  },
  {
    id: 'tp_money_arch',
    genre: 'money',
    label: '5구 용돈 아치 토퍼',
    desc: '5만원권 말기 Ø16mm 5홀 + 골드 월계수 + 2개 아크릴 막대',
    buildDoc: () => ({
      title: '부모님 생신 용돈 토퍼',
      genre: 'money',
      method: 'layered',
      boardW: 185,
      boardH: 145,
      baseColor: '#1B1A19',
      basePaperId: 'paper_black_350',
      baseOffsetMm: 5.0,
      foamMm: 1.5,
      stickType: 'acrylic_double',
      moneyHoleCount: 5,
      moneyHoleDiaMm: 16,
      moneySlotMode: 'arch_holes',
      includeBackCover: true,
      parts: [
        makePartInstance('part_royal_crown', 68, 6, 48, 30, { layerIdx: 3 }),
        makePartInstance('part_laurel', 18, 22, 42, 40, { rot: -10, layerIdx: 2 }),
        makePartInstance('part_laurel', 126, 22, 42, 40, { rot: 10, layerIdx: 2 }),
        { id: 't_m1', kind: 'text', name: '상단 문구', text: '사랑하는 엄마 생신', x: 92, y: 56, fontSize: 15.5, fontWeight: 900, rot: 0, curveDeg: 10, layerIdx: 2, paperId: 'paper_snow_white', color: '#FFFFFF', applyMode: 'transfer' },
        { id: 't_m2', kind: 'text', name: '메인 문구', text: '건강하고 행복하세요', x: 92, y: 82, fontSize: 19, fontWeight: 900, rot: 0, layerIdx: 3, paperId: 'paper_foil_champagne', color: '#F5D076', applyMode: 'transfer' }
      ]
    })
  },
  {
    id: 'tp_baekil_camellia',
    genre: 'cake',
    label: '백일 · 첫돌 프리미엄',
    desc: '동백꽃 + 보태니컬 리스 + 골드 펄 캘리 조합',
    buildDoc: () => ({
      title: '아기 백일 축하 토퍼',
      genre: 'cake',
      method: 'layered',
      boardW: 155,
      boardH: 140,
      baseColor: '#2B2420',
      basePaperId: 'paper_black_350',
      baseOffsetMm: 4.5,
      foamMm: 1.5,
      stickType: 'acrylic_single',
      includeBackCover: true,
      cakeSize: 'size1',
      parts: [
        makePartInstance('part_floral_wreath', 32, 16, 92, 92, { layerIdx: 2 }),
        makePartInstance('part_camellia', 98, 12, 40, 40, { rot: 10, layerIdx: 3 }),
        { id: 't_bk1', kind: 'text', name: '백일 한자', text: '百 日', x: 78, y: 54, fontSize: 22, fontWeight: 900, rot: 0, layerIdx: 3, paperId: 'paper_foil_champagne', color: '#E8C56E', applyMode: 'transfer' },
        { id: 't_bk2', kind: 'text', name: '아기 문구', text: '우리 아기 백일 축하해', x: 78, y: 82, fontSize: 12.5, fontWeight: 900, rot: 0, layerIdx: 2, paperId: 'paper_snow_white', color: '#FFFFFF', applyMode: 'transfer' },
        makePartInstance('part_silk_ribbon', 48, 96, 60, 32, { layerIdx: 3 })
      ]
    })
  }
];

// =====================================================================
// [3] 글라스아트 5단계 입체 파라메트릭 도면: 3D 등각투상(Isometric) + CAD 정밀 치수선 + 전체 다면 전개도 SVG
// =====================================================================
function projectIso3D(x, y, z, cx, cy, scale, yaw = 0.62, pitch = 0.42) {
  const rx = x * Math.cos(yaw) - z * Math.sin(yaw);
  const rz = x * Math.sin(yaw) + z * Math.cos(yaw);
  const py = y * Math.cos(pitch) - rz * Math.sin(pitch);
  const pz = y * Math.sin(pitch) + rz * Math.cos(pitch);
  return { x: cx + rx * scale, y: cy - py * scale, depth: pz };
}

export function renderGlass3DParametricPreview(canvas, blueprint, opts = {}) {
  if (!canvas || !blueprint) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 740, H = 310;
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const {
    isDark = false,
    lightOn = true,
    leadHex = '#2C2A27',
    palette = ['#F5C469', '#E88B76', '#67B8A8', '#7EA8D8', '#D9A7C7', '#A5C882']
  } = opts;

  const modelId = blueprint.meta?.id || 'pyramid_lamp';
  const faces = Math.max(3, Math.min(12, Number(blueprint.faces) || 6));
  const bw = Number(blueprint.W) || 120;
  const bh = Number(blueprint.H) || 145;
  const topW = Number(blueprint.topW) || 48;
  const slantH = Number(blueprint.slantH) || bh;

  const splitX = Math.round(W * 0.50);

  const bgL = ctx.createRadialGradient(splitX * 0.5, H * 0.44, 16, splitX * 0.5, H * 0.5, splitX * 0.8);
  if (lightOn) {
    bgL.addColorStop(0, isDark ? '#2B2418' : '#FFF7E6');
    bgL.addColorStop(0.55, isDark ? '#15191C' : '#F2EFE9');
    bgL.addColorStop(1, isDark ? '#0D1012' : '#E5E0D6');
  } else {
    bgL.addColorStop(0, isDark ? '#1D2224' : '#FAF8F4');
    bgL.addColorStop(1, isDark ? '#111415' : '#EAE6DE');
  }
  ctx.fillStyle = bgL;
  ctx.fillRect(0, 0, splitX, H);

  ctx.fillStyle = isDark ? '#14181A' : '#FFFFFF';
  ctx.fillRect(splitX, 0, W - splitX, H);
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,118,110,0.06)';
  ctx.lineWidth = 0.7;
  for (let gx = splitX + 16; gx < W; gx += 16) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
  }
  for (let gy = 16; gy < H; gy += 16) {
    ctx.beginPath(); ctx.moveTo(splitX, gy); ctx.lineTo(W, gy); ctx.stroke();
  }
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : '#DDD7CD';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(splitX, 0); ctx.lineTo(splitX, H); ctx.stroke();

  const isoCx = splitX * 0.5;
  const isoCy = H * 0.56;
  const maxDim = Math.max(bw, bh, 110);
  const isoScale = 148 / maxDim;

  if (lightOn) {
    const cg = ctx.createRadialGradient(isoCx, isoCy + (bh * isoScale) * 0.44, 6, isoCx, isoCy + (bh * isoScale) * 0.44, bw * isoScale * 0.92);
    cg.addColorStop(0, 'rgba(254,230,138,0.58)');
    cg.addColorStop(0.5, 'rgba(103,184,168,0.22)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(isoCx, isoCy + (bh * isoScale) * 0.44, bw * isoScale * 0.88, bw * isoScale * 0.30, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (modelId === 'house_clock') {
    const hw = bw * 0.5, hh = bh * 0.5, roofY = hh - bh * 0.36;
    const outline = [
      [0, hh], [hw, roofY], [hw - 6, roofY], [hw - 6, -hh],
      [-hw + 6, -hh], [-hw + 6, roofY], [-hw, roofY]
    ];
    const projFront = outline.map(([x, y]) => projectIso3D(x, y, 6, isoCx, isoCy, isoScale, 0.32, 0.16));
    const projBack = outline.map(([x, y]) => projectIso3D(x, y, -6, isoCx, isoCy, isoScale, 0.32, 0.16));

    ctx.fillStyle = 'rgba(186,214,226,0.55)';
    for (let i = 0; i < outline.length; i++) {
      const ni = (i + 1) % outline.length;
      ctx.beginPath();
      ctx.moveTo(projFront[i].x, projFront[i].y);
      ctx.lineTo(projFront[ni].x, projFront[ni].y);
      ctx.lineTo(projBack[ni].x, projBack[ni].y);
      ctx.lineTo(projBack[i].x, projBack[i].y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = rgbaStr('#E07A5F', 0.84);
    ctx.beginPath();
    ctx.moveTo(projFront[0].x, projFront[0].y);
    ctx.lineTo(projFront[1].x, projFront[1].y);
    ctx.lineTo(projFront[6].x, projFront[6].y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgbaStr('#F4EFE6', 0.90);
    ctx.beginPath();
    ctx.moveTo(projFront[2].x, projFront[2].y);
    ctx.lineTo(projFront[3].x, projFront[3].y);
    ctx.lineTo(projFront[4].x, projFront[4].y);
    ctx.lineTo(projFront[5].x, projFront[5].y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = leadHex;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    projFront.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
    const clk = projectIso3D(0, hh - bh * 0.56, 7, isoCx, isoCy, isoScale, 0.32, 0.16);
    ctx.strokeStyle = '#C69D4B';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(clk.x, clk.y); ctx.lineTo(clk.x - 16, clk.y - 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(clk.x, clk.y); ctx.lineTo(clk.x + 28, clk.y - 8); ctx.stroke();
    ctx.fillStyle = '#B68524';
    ctx.beginPath(); ctx.arc(clk.x, clk.y, 4.5, 0, Math.PI * 2); ctx.fill();
  } else {
    const nSides = modelId === 'tissue_cube' || modelId === 'tall_column_lamp' ? 4 : faces;
    const rBot = bw * 0.52;
    const rTop = (modelId === 'tall_column_lamp' || modelId === 'tissue_cube') ? rBot : topW * 0.52;
    const halfH = bh * 0.5;
    const yaw = 0.52;
    const pitch = modelId === 'faceted_tray' ? 0.62 : 0.36;

    const botRing = [];
    const topRing = [];
    for (let i = 0; i < nSides; i++) {
      const a = (i / nSides) * Math.PI * 2 + Math.PI / nSides;
      botRing.push(projectIso3D(Math.cos(a) * rBot, -halfH, Math.sin(a) * rBot, isoCx, isoCy, isoScale, yaw, pitch));
      topRing.push(projectIso3D(Math.cos(a) * rTop, halfH, Math.sin(a) * rTop, isoCx, isoCy, isoScale, yaw, pitch));
    }

    if (modelId === 'pyramid_lamp') {
      const topCenter = projectIso3D(0, halfH, 0, isoCx, isoCy, isoScale, yaw, pitch);
      ctx.strokeStyle = '#2B2B30';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(topCenter.x, 12); ctx.lineTo(topCenter.x, topCenter.y); ctx.stroke();
      ctx.fillStyle = '#C8A152';
      ctx.beginPath(); ctx.ellipse(topCenter.x, topCenter.y, Math.max(10, rTop * isoScale * 0.6), Math.max(5, rTop * isoScale * 0.28), 0, 0, Math.PI * 2); ctx.fill();
    }

    const quads = [];
    for (let i = 0; i < nSides; i++) {
      const ni = (i + 1) % nSides;
      const avgD = (botRing[i].depth + botRing[ni].depth + topRing[i].depth + topRing[ni].depth) / 4;
      quads.push({ i, ni, avgD });
    }
    quads.sort((a, b) => a.avgD - b.avgD);

    quads.forEach(({ i, ni }, drawIdx) => {
      const p0 = topRing[i], p1 = topRing[ni], p2 = botRing[ni], p3 = botRing[i];
      const isFront = drawIdx >= Math.floor(nSides / 2);
      const col = palette[i % palette.length];
      const col2 = palette[(i + 2) % palette.length];

      const mTop = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
      const mBot = { x: (p2.x + p3.x) / 2, y: (p2.y + p3.y) / 2 };
      const mL = { x: (p0.x + p3.x) / 2, y: (p0.y + p3.y) / 2 };
      const mR = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };

      const gFace = ctx.createLinearGradient(mTop.x, mTop.y, mBot.x, mBot.y);
      gFace.addColorStop(0, rgbaStr(lightOn ? '#FFF8D6' : col, isFront ? 0.78 : 0.42));
      gFace.addColorStop(0.45, rgbaStr(col, isFront ? 0.76 : 0.40));
      gFace.addColorStop(1, rgbaStr(col2, isFront ? 0.84 : 0.46));

      ctx.fillStyle = gFace;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = rgbaStr(col2, isFront ? 0.42 : 0.22);
      ctx.beginPath();
      ctx.moveTo(mTop.x, mTop.y); ctx.lineTo(mR.x, mR.y); ctx.lineTo(mBot.x, mBot.y); ctx.lineTo(mL.x, mL.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = isFront ? leadHex : rgbaStr(leadHex, 0.48);
      ctx.lineWidth = isFront ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.stroke();

      ctx.lineWidth = isFront ? 1.1 : 0.7;
      ctx.beginPath();
      ctx.moveTo(mTop.x, mTop.y); ctx.lineTo(mR.x, mR.y); ctx.lineTo(mBot.x, mBot.y); ctx.lineTo(mL.x, mL.y);
      ctx.closePath();
      ctx.stroke();
    });

    if (modelId === 'tissue_cube') {
      const tc = projectIso3D(0, halfH, 0, isoCx, isoCy, isoScale, yaw, pitch);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.strokeStyle = leadHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      topRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.ellipse(tc.x, tc.y, 26, 9, -0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  ctx.fillStyle = isDark ? 'rgba(15,23,42,0.75)' : 'rgba(255,255,255,0.88)';
  ctx.beginPath(); ctx.roundRect(12, 12, 168, 22, 11); ctx.fill();
  ctx.fillStyle = '#0F766E';
  ctx.font = '800 10px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`3D ISOMETRIC · ${blueprint.faces} FACES`, 22, 26.5);

  const cadCx = splitX + (W - splitX) * 0.5;
  const cadCy = H * 0.52;
  const sideBot = faces >= 3 && ['pyramid_lamp', 'faceted_tray', 'octa_jewel_box'].includes(modelId)
    ? Number((bw * Math.sin(Math.PI / faces)).toFixed(1))
    : bw;
  const sideTop = faces >= 3 && ['pyramid_lamp', 'faceted_tray', 'octa_jewel_box'].includes(modelId)
    ? Number((topW * Math.sin(Math.PI / faces)).toFixed(1))
    : (modelId === 'house_clock' ? bw : topW);

  const cadScale = Math.min(200 / Math.max(40, sideBot), 185 / Math.max(40, slantH));
  const pwBot = sideBot * cadScale;
  const pwTop = sideTop * cadScale;
  const ph = slantH * cadScale;
  const yTop = cadCy - ph / 2;
  const yBot = cadCy + ph / 2;

  ctx.save();
  if (modelId === 'house_clock') {
    const roofPx = ph * 0.36;
    ctx.beginPath();
    ctx.moveTo(cadCx, yTop);
    ctx.lineTo(cadCx + pwBot / 2, yTop + roofPx);
    ctx.lineTo(cadCx + pwBot / 2 - 8, yTop + roofPx);
    ctx.lineTo(cadCx + pwBot / 2 - 8, yBot);
    ctx.lineTo(cadCx - pwBot / 2 + 8, yBot);
    ctx.lineTo(cadCx - pwBot / 2 + 8, yTop + roofPx);
    ctx.lineTo(cadCx - pwBot / 2, yTop + roofPx);
    ctx.closePath();
  } else {
    ctx.beginPath();
    ctx.moveTo(cadCx - pwTop / 2, yTop);
    ctx.lineTo(cadCx + pwTop / 2, yTop);
    ctx.lineTo(cadCx + pwBot / 2, yBot);
    ctx.lineTo(cadCx - pwBot / 2, yBot);
    ctx.closePath();
  }
  ctx.fillStyle = isDark ? 'rgba(45,212,191,0.14)' : 'rgba(15,118,110,0.10)';
  ctx.fill();
  ctx.strokeStyle = '#0F766E';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.strokeStyle = isDark ? 'rgba(94,234,212,0.45)' : 'rgba(15,118,110,0.42)';
  ctx.lineWidth = 1.0;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(cadCx, yTop); ctx.lineTo(cadCx + (pwTop + pwBot) / 4, cadCy);
  ctx.lineTo(cadCx, yBot); ctx.lineTo(cadCx - (pwTop + pwBot) / 4, cadCy);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  if (blueprint.meta?.hasClockHole) {
    const holeY = yTop + ph * 0.56;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cadCx, holeY, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2563EB';
    ctx.font = '800 9.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Ø8.5mm', cadCx, holeY - 9);
  }

  const drawDimLine = (x1, y1, x2, y2, label, textOffset = -6) => {
    ctx.save();
    ctx.strokeStyle = isDark ? '#94A3B8' : '#475569';
    ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1);
    [[x1, y1, ang], [x2, y2, ang + Math.PI]].forEach(([ax, ay, a]) => {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + Math.cos(a + 0.4) * 5, ay + Math.sin(a + 0.4) * 5);
      ctx.lineTo(ax + Math.cos(a - 0.4) * 5, ay + Math.sin(a - 0.4) * 5);
      ctx.closePath();
      ctx.fill();
    });
    ctx.font = '800 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, (x1 + x2) / 2, (y1 + y2) / 2 + textOffset);
    ctx.restore();
  };

  if (modelId !== 'house_clock') {
    drawDimLine(cadCx - pwTop / 2, yTop - 16, cadCx + pwTop / 2, yTop - 16, `윗변 ${sideTop}mm`, -6);
  }
  drawDimLine(cadCx - pwBot / 2, yBot + 20, cadCx + pwBot / 2, yBot + 20, `밑변 ${sideBot}mm`, 13);
  const rxDim = cadCx + Math.max(pwBot, pwTop) / 2 + 24;
  drawDimLine(rxDim, yTop, rxDim, yBot, '', 0);
  ctx.save();
  ctx.translate(rxDim + 13, cadCy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#0F766E';
  ctx.font = '800 10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`경사높이 ${slantH}mm`, 0, 0);
  ctx.restore();

  ctx.fillStyle = '#0F766E';
  ctx.font = '800 10px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`1:1 PANEL BLUEPRINT · BEVEL ${blueprint.bevelDeg}°`, splitX + 14, 24);
  ctx.restore();
  ctx.restore();
}

export function buildGlassSolidPanelList(blueprint, palette = ['#F5C469', '#E88B76', '#67B8A8', '#7EA8D8', '#D9A7C7', '#A5C882']) {
  if (!blueprint) return [];
  const modelId = blueprint.meta?.id || 'pyramid_lamp';
  const faces = Math.max(1, Math.min(12, Number(blueprint.faces) || 6));
  const W = Number(blueprint.W) || 120;
  const H = Number(blueprint.H) || 145;
  const topW = Number(blueprint.topW) || 48;
  const slantH = Number(blueprint.slantH) || H;

  const isTaper = ['pyramid_lamp', 'faceted_tray', 'octa_jewel_box'].includes(modelId);
  const sideBot = isTaper && faces >= 3 ? Number((W * Math.sin(Math.PI / faces)).toFixed(1)) : W;
  const sideTop = isTaper && faces >= 3 ? Number((topW * Math.sin(Math.PI / faces)).toFixed(1)) : topW;
  const panels = [];

  const sideCount = modelId === 'tissue_cube' ? 4 : faces;
  for (let i = 0; i < sideCount; i++) {
    const c1 = palette[i % palette.length];
    const c2 = palette[(i + 2) % palette.length];
    const vw = Math.max(sideBot, sideTop) + 24;
    const vh = slantH + 24;
    const ox = 12, oy = 12;
    const dx = (sideBot - sideTop) / 2;
    let mainPath = '';
    let innerPath = '';
    if (modelId === 'house_clock') {
      const ry = Number((H * 0.36).toFixed(1));
      mainPath = `M ${(ox + W / 2).toFixed(1)} ${oy} L ${(ox + W).toFixed(1)} ${(oy + ry).toFixed(1)} L ${(ox + W - 8).toFixed(1)} ${(oy + ry).toFixed(1)} L ${(ox + W - 8).toFixed(1)} ${(oy + H).toFixed(1)} L ${(ox + 8).toFixed(1)} ${(oy + H).toFixed(1)} L ${(ox + 8).toFixed(1)} ${(oy + ry).toFixed(1)} L ${ox} ${(oy + ry).toFixed(1)} Z`;
      innerPath = `<line x1="${ox + 8}" y1="${oy + ry}" x2="${ox + W - 8}" y2="${oy + ry}" stroke="#0F766E" stroke-width="1.4"/><circle cx="${(ox + W / 2).toFixed(1)}" cy="${(oy + H * 0.56).toFixed(1)}" r="4.25" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.3"/>`;
    } else {
      const x1 = ox + Math.max(0, dx), x2 = x1 + sideTop;
      const x3 = ox + sideBot, x4 = ox;
      const mx = (x4 + x3) / 2, my = oy + slantH / 2;
      mainPath = `M ${x1.toFixed(1)} ${oy} L ${x2.toFixed(1)} ${oy} L ${x3.toFixed(1)} ${(oy + slantH).toFixed(1)} L ${x4.toFixed(1)} ${(oy + slantH).toFixed(1)} Z`;
      innerPath = `<polygon points="${mx.toFixed(1)},${oy} ${((x2 + x3) / 2).toFixed(1)},${my.toFixed(1)} ${mx.toFixed(1)},${(oy + slantH).toFixed(1)} ${((x1 + x4) / 2).toFixed(1)},${my.toFixed(1)}" fill="${c2}" fill-opacity="0.35" stroke="#0F766E" stroke-width="1.1"/>`;
    }

    const svgHtml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw.toFixed(1)} ${vh.toFixed(1)}" style="width:100%;height:100%;"><path d="${mainPath}" fill="${c1}" fill-opacity="0.34" stroke="#0F766E" stroke-width="1.8" stroke-linejoin="round"/>${innerPath}</svg>`;
    panels.push({
      code: `PANEL #${i + 1}`,
      role: modelId === 'house_clock' ? '전면 하우스 본체' : `측면 ${i + 1}/${sideCount}`,
      dimLabel: isTaper ? `${sideBot}×${sideTop}×H${slantH}mm` : `${W}×${H}mm`,
      svgHtml
    });
  }

  if (modelId === 'pyramid_lamp') {
    const rOut = Math.max(26, topW / 2);
    const vw = rOut * 2 + 24;
    const cx = vw / 2;
    const pts = Array.from({ length: faces }, (_, k) => {
      const a = (k / faces) * Math.PI * 2 - Math.PI / 2;
      return `${(cx + Math.cos(a) * rOut).toFixed(1)},${(cx + Math.sin(a) * rOut).toFixed(1)}`;
    }).join(' ');
    panels.push({
      code: 'TOP RING',
      role: 'E26 소켓 링 (Ø42mm)',
      dimLabel: `외경 ${topW}mm · 홀 Ø42mm`,
      svgHtml: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vw}" style="width:100%;height:100%;"><polygon points="${pts}" fill="rgba(200,161,82,0.22)" stroke="#B68524" stroke-width="1.8"/><circle cx="${cx}" cy="${cx}" r="${Math.min(rOut - 4, 21).toFixed(1)}" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.4" stroke-dasharray="3 2"/></svg>`
    });
  } else if (modelId === 'octa_jewel_box' || modelId === 'faceted_tray') {
    const rOut = W / 2;
    const vw = W + 24;
    const cx = vw / 2;
    const pts = Array.from({ length: faces }, (_, k) => {
      const a = (k / faces) * Math.PI * 2 - Math.PI / 2;
      return `${(cx + Math.cos(a) * rOut).toFixed(1)},${(cx + Math.sin(a) * rOut).toFixed(1)}`;
    }).join(' ');
    panels.push({
      code: 'BASE PLATE',
      role: `${faces}각 바닥판`,
      dimLabel: `지름 ${W}mm (${faces}각)`,
      svgHtml: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vw}" style="width:100%;height:100%;"><polygon points="${pts}" fill="rgba(15,118,110,0.16)" stroke="#0F766E" stroke-width="1.8"/></svg>`
    });
  } else if (modelId === 'tissue_cube') {
    const vw = W + 24;
    const cx = vw / 2;
    panels.push({
      code: 'TOP LID',
      role: '상단 티슈 인출구',
      dimLabel: `${W}×${W}mm · 슬롯 90×30mm`,
      svgHtml: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vw}" style="width:100%;height:100%;"><rect x="12" y="12" width="${W}" height="${W}" rx="4" fill="rgba(15,118,110,0.14)" stroke="#0F766E" stroke-width="1.8"/><rect x="${(cx - 45).toFixed(1)}" y="${(cx - 15).toFixed(1)}" width="90" height="30" rx="15" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.5"/></svg>`
    });
  }
  return panels;
}

export function buildGlassSolidFullNetSvg(blueprint) {
  const panels = buildGlassSolidPanelList(blueprint);
  const cols = Math.min(3, panels.length);
  const rows = Math.ceil(panels.length / cols);
  const cellW = Math.max(blueprint.W, 100) + 28;
  const cellH = Math.max(blueprint.slantH, blueprint.H, 100) + 34;
  const totalW = Math.round(cols * cellW + 20);
  const totalH = Math.round(rows * cellH + 34);

  const itemsXml = panels.map((pn, idx) => {
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    const tx = 10 + c * cellW;
    const ty = 22 + r * cellH;
    const inner = pn.svgHtml
      .replace(/<svg[^>]*>/, '')
      .replace(/<\/svg>/, '')
      .replace(/stroke="#0F766E"/g, 'stroke="#FF0000"')
      .replace(/stroke-width="1\.8"/g, 'stroke-width="0.25"');
    return `  <g id="panel_${idx + 1}" transform="translate(${tx} ${ty})">
    ${inner}
    <text x="${(cellW / 2 - 12).toFixed(1)}" y="${(cellH - 14).toFixed(1)}" text-anchor="middle" font-size="6.5" font-weight="800" fill="#0F172A">${pn.code} · ${pn.dimLabel}</text>
  </g>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${totalH}mm" viewBox="0 0 ${totalW} ${totalH}">
  <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#FFFFFF" />
  <text x="12" y="14" font-size="8" font-weight="800" fill="#0F766E">BLOSSOM GLASS ART 1:1 NET — ${blueprint.meta?.name || ''} (${blueprint.faces}면 · 베벨 ${blueprint.bevelDeg}°)</text>
${itemsXml}
</svg>`;
}
