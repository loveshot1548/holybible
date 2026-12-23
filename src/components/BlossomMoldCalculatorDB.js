// src/components/BlossomMoldCalculatorDB.js
// 블라썸토퍼 아틀리에 Pro v16.0 — 제스모나이트 · 발포세라믹 공용 실측 몰드·생활용기 부피 역산 & 커스텀 분말 브랜드 DB
// - 생활 용기(종이컵 원뿔대·크라프트볼·도시락·오벌·원통·연탄 링) 실측 mm 치수 + 내부 코어(유리컵/화분구멍) 부피 자동 차감
// - 물무게 실측(g) 보정 모드 병행 지원 + 제스모나이트/발포세라믹 공용 내 몰드 보관함
// - 공방 사용 발포세라믹 브랜드별 물 비율(100:X) · 발포 팽창률(+%) · 슬러리 밀도 · 탈형시간 · kg단가 커스텀 저장
import { safeStorage } from './BlossomStudioShell';

export const SHARED_MOLD_VAULT_KEY = 'blossom_shared_mold_vault_v16';
export const CUSTOM_FOAM_BRANDS_KEY = 'blossom_foam_powder_brands_v16';

export const DEFAULT_FOAM_POWDER_BRANDS = [
  {
    id: 'foam_std_basalt',
    name: '표준 현무암 발포세라믹 (100:38)',
    waterRatio: 38,
    expandPct: 18,
    slurryDensity: 1.15,
    demoldMin: 30,
    costPerKg: 14000,
    note: '가장 범용적인 화산석 다공성 질감 · 미지근한 물(35°C) 권장'
  },
  {
    id: 'foam_white_kca',
    name: '화이트 발포세라믹 (100:40)',
    waterRatio: 40,
    expandPct: 15,
    slurryDensity: 1.18,
    demoldMin: 35,
    costPerKg: 16500,
    note: '밝은 백색·파스텔 조색 가능 · 고운 기공 마감'
  },
  {
    id: 'foam_high_volcano',
    name: '고발포 화산석 타입 (100:42)',
    waterRatio: 42,
    expandPct: 26,
    slurryDensity: 1.08,
    demoldMin: 25,
    costPerKg: 15500,
    note: '큰 기공과 가벼운 무게 · 몰드 75% 이하 주입 필수'
  },
  {
    id: 'foam_dense_pot',
    name: '저발포 치밀 화분용 (100:35)',
    waterRatio: 35,
    expandPct: 12,
    slurryDensity: 1.24,
    demoldMin: 35,
    costPerKg: 15000,
    note: '강도가 높아 얇은 화분 벽면·연탄 캔들 홀더에 적합'
  }
];

export const HOUSEHOLD_MOLD_PRESETS = [
  {
    id: 'hh_oval_garden',
    name: '타원 미니정원 트레이 (크라프트/실리콘)',
    short: '미니정원',
    shape: 'oval',
    w: 170,
    h: 105,
    depthMm: 28,
    topDiaMm: 170,
    botDiaMm: 155,
    wallMm: 10,
    coreType: 'glass_cup',
    coreDiaMm: 48,
    coreDepthMm: 22,
    defaultBody: 'basalt',
    desc: '크리스마스 정원 · 틸란드시아/유리컵 매립 베스트셀러'
  },
  {
    id: 'hh_cup_65oz',
    name: '종이컵 6.5oz 화분 (195ml)',
    short: '종이컵 6.5oz',
    shape: 'frustum',
    w: 72,
    h: 72,
    depthMm: 74,
    topDiaMm: 72,
    botDiaMm: 52,
    wallMm: 11,
    coreType: 'pot_hole',
    coreDiaMm: 46,
    coreDepthMm: 52,
    defaultBody: 'basalt',
    desc: '단체 출강 최강 가성비 · 굳힌 뒤 종이컵 찢어 탈형'
  },
  {
    id: 'hh_cup_10oz',
    name: '종이컵 10oz 중형 화분 (300ml)',
    short: '종이컵 10oz',
    shape: 'frustum',
    w: 80,
    h: 80,
    depthMm: 92,
    topDiaMm: 80,
    botDiaMm: 56,
    wallMm: 12,
    coreType: 'pot_hole',
    coreDiaMm: 54,
    coreDepthMm: 64,
    defaultBody: 'white',
    desc: '화이트 발포세라믹 다육이·이오난사 화분'
  },
  {
    id: 'hh_kraft_bowl',
    name: '크라프트 샐러드볼 정원 (출강용)',
    short: '크라프트볼',
    shape: 'frustum',
    w: 145,
    h: 145,
    depthMm: 42,
    topDiaMm: 145,
    botDiaMm: 122,
    wallMm: 12,
    coreType: 'glass_cup',
    coreDiaMm: 50,
    coreDepthMm: 28,
    defaultBody: 'sandstone',
    desc: '40~60인 단체 체험 인기 크라프트 용기 · 젤 계곡/정원'
  },
  {
    id: 'hh_lunchbox',
    name: '에코 도시락 정원 (사각 펄프용기)',
    short: '도시락정원',
    shape: 'rect',
    w: 155,
    h: 115,
    depthMm: 34,
    topDiaMm: 155,
    botDiaMm: 142,
    wallMm: 10,
    coreType: 'none',
    coreDiaMm: 0,
    coreDepthMm: 0,
    defaultBody: 'basalt',
    desc: '뚜껑 닫아 그대로 선물 포장하는 도시락 정원 클래스'
  },
  {
    id: 'hh_briquette',
    name: '감성 연탄 캔들 홀더 (원통)',
    short: '연탄 캔들',
    shape: 'cylinder',
    w: 96,
    h: 96,
    depthMm: 56,
    topDiaMm: 96,
    botDiaMm: 96,
    wallMm: 14,
    coreType: 'briquette',
    coreDiaMm: 44,
    coreDepthMm: 36,
    defaultBody: 'briquette',
    desc: '탄 연탄 버전 · 중앙 LED 티라이트 + 원형 구멍 점등'
  },
  {
    id: 'hh_alum_can',
    name: '알루미늄 음료 캔 (355ml 재활용)',
    short: '음료 캔',
    shape: 'cylinder',
    w: 66,
    h: 66,
    depthMm: 115,
    topDiaMm: 66,
    botDiaMm: 66,
    wallMm: 10,
    coreType: 'pot_hole',
    coreDiaMm: 44,
    coreDepthMm: 86,
    defaultBody: 'basalt',
    desc: '상단 절단 음료 캔을 몰드로 활용하는 업사이클링 롱 화병·펜꽂이'
  },
  {
    id: 'hh_coaster_tray',
    name: '원형 컵 받침대 · 트레이 (생활 뚜껑)',
    short: '받침대/뚜껑',
    shape: 'cylinder',
    w: 105,
    h: 105,
    depthMm: 18,
    topDiaMm: 105,
    botDiaMm: 102,
    wallMm: 10,
    coreType: 'none',
    coreDiaMm: 0,
    coreDepthMm: 0,
    defaultBody: 'white',
    desc: '테이크아웃 컵 뚜껑·원형 접시를 몰드로 쓰는 미니 화산석 코스터'
  },
  {
    id: 'hh_gel_valley',
    name: '젤(Gel) 작은 계곡 디오라마',
    short: '젤 계곡',
    shape: 'cylinder',
    w: 135,
    h: 135,
    depthMm: 40,
    topDiaMm: 135,
    botDiaMm: 128,
    wallMm: 12,
    coreType: 'gel_channel',
    coreDiaMm: 62,
    coreDepthMm: 22,
    defaultBody: 'basalt',
    desc: '현무암 사이 투명 에메랄드 젤 물길 + 미니 피규어'
  }
];

/**
 * 실측 mm 치수 기반 용기 부피(cm³) 및 내부 코어(유리컵/화분구멍/연탄구멍) 차감 순부피 정밀 계산
 */
export function computeContainerVolumeCm3(spec = {}) {
  const shape = spec.shape || 'oval';
  const w = Math.max(20, Number(spec.w) || 120);
  const h = Math.max(20, Number(spec.h) || 100);
  const d = Math.max(8, Number(spec.depthMm) || 30);
  const topDia = Math.max(20, Number(spec.topDiaMm) || w);
  const botDia = Math.max(15, Number(spec.botDiaMm) || topDia * 0.85);

  let grossMm3 = 0;
  if (shape === 'frustum') {
    const r1 = topDia / 2;
    const r2 = botDia / 2;
    grossMm3 = (Math.PI * d / 3) * (r1 * r1 + r1 * r2 + r2 * r2);
  } else if (shape === 'cylinder') {
    const r = topDia / 2;
    grossMm3 = Math.PI * r * r * d;
  } else if (shape === 'rect' || shape === 'split_rect') {
    grossMm3 = w * h * d * 0.94;
  } else if (shape === 'ring') {
    const rOut = topDia / 2;
    const rIn = Math.max(6, rOut - (Number(spec.wallMm) || 12));
    grossMm3 = Math.PI * (rOut * rOut - rIn * rIn) * d;
  } else {
    // oval / organic tray (타원 기둥)
    grossMm3 = Math.PI * (w / 2) * (h / 2) * d;
  }

  let coreMm3 = 0;
  const cType = spec.coreType || 'none';
  const cDia = Math.max(0, Number(spec.coreDiaMm) || 0);
  const cDepth = Math.min(d - 4, Math.max(0, Number(spec.coreDepthMm) || 0));
  if (cType !== 'none' && cDia > 0 && cDepth > 0) {
    if (cType === 'gel_channel') {
      coreMm3 = (cDia * 0.72) * (h * 0.82) * cDepth;
    } else if (cType === 'briquette') {
      // 중앙 티라이트 홀 + 주변 6개 작은 연탄 구멍
      coreMm3 = Math.PI * Math.pow(cDia / 2, 2) * cDepth + 6 * Math.PI * 16 * d;
    } else {
      coreMm3 = Math.PI * Math.pow(cDia / 2, 2) * cDepth;
    }
  }

  const grossCm3 = Number((grossMm3 / 1000).toFixed(1));
  const coreCm3 = Number((coreMm3 / 1000).toFixed(1));
  const netCm3 = Number(Math.max(15, grossCm3 - coreCm3).toFixed(1));
  return { grossCm3, coreCm3, netCm3 };
}

/**
 * 발포세라믹 커스텀 브랜드 분말 정밀 배합 역산
 */
export function computeFoamingRecipe(netVolCm3, brand = DEFAULT_FOAM_POWDER_BRANDS[0], waterOverrideG = 0, depthMm = 30) {
  const effectiveVolCm3 = Number(waterOverrideG) > 0 ? Number(waterOverrideG) : Math.max(15, Number(netVolCm3) || 120);
  const waterRatio = Math.max(20, Math.min(80, Number(brand?.waterRatio) || 38));
  const expandPct = Math.max(5, Math.min(45, Number(brand?.expandPct) || 18));
  const slurryDensity = Math.max(0.8, Math.min(1.6, Number(brand?.slurryDensity) || 1.15));
  const costPerKg = Number(brand?.costPerKg) || 14000;

  // 발포 팽창 전 안전 주입 부피 = 최종 순부피 / (1 + 팽창률)
  const fillRatio = 1 / (1 + expandPct / 100);
  const safeFillPct = Math.round(fillRatio * 100);
  const safeFillHeightMm = Number((Math.max(10, Number(depthMm) || 30) * fillRatio).toFixed(1));
  const preExpandVolCm3 = effectiveVolCm3 * fillRatio;
  const totalSlurryG = Math.max(25, Math.round(preExpandVolCm3 * slurryDensity));
  const powderG = Math.round(totalSlurryG / (1 + waterRatio / 100));
  const waterG = Math.max(10, totalSlurryG - powderG);
  const powderCost = Math.round((powderG / 1000) * costPerKg);

  return {
    effectiveVolCm3: Number(effectiveVolCm3.toFixed(1)),
    totalSlurryG,
    powderG,
    waterG,
    waterRatio,
    expandPct,
    safeFillPct,
    safeFillHeightMm,
    powderCost
  };
}

/**
 * 제스모나이트 AC100 정밀 배합 역산 (실측 치수 부피 or 물무게 × 1.845)
 */
export function computeJesmoniteFromVolume(netVolCm3, waterOverrideG = 0, pigmentPct = 1.5, chipPct = 20) {
  const effectiveVol = Number(waterOverrideG) > 0 ? Number(waterOverrideG) : Math.max(15, Number(netVolCm3) || 110);
  const totalAcG = Math.max(30, Math.round(effectiveVol * 1.845));
  const powderG = Math.round((totalAcG * 2.5) / 3.5);
  const liquidG = totalAcG - powderG;
  const pigmentG = Number(((totalAcG * pigmentPct) / 100).toFixed(1));
  const chipG = Math.round((totalAcG * chipPct) / 100);
  return { effectiveVol: Number(effectiveVol.toFixed(1)), totalAcG, powderG, liquidG, pigmentG, chipG };
}

export function loadSharedMoldVault() {
  return safeStorage.load(SHARED_MOLD_VAULT_KEY, []);
}

export function saveSharedMoldVault(list) {
  safeStorage.save(SHARED_MOLD_VAULT_KEY, Array.isArray(list) ? list.slice(0, 30) : []);
}

export function loadCustomPowderBrands() {
  const saved = safeStorage.load(CUSTOM_FOAM_BRANDS_KEY, []);
  return Array.isArray(saved) ? saved : [];
}

export function saveCustomPowderBrands(list) {
  safeStorage.save(CUSTOM_FOAM_BRANDS_KEY, Array.isArray(list) ? list.slice(0, 20) : []);
}
