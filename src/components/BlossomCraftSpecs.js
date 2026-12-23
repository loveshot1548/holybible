// src/components/BlossomCraftSpecs.js
// 블라썸토퍼 아틀리에 Pro v15.0 — 딥리서치 기반 공방 전 품목 실전 설계·제조 엔지니어링 스펙 엔진
// - 토퍼 Pro: 10대 장르 · 5대 공법 · 실루엣 카메오 17종 지류 세팅 · 폼테이프 Z단차 · 무게중심
// - 글라스아트 Pro v2: RegaLead 5굵기×8색상 납선 · 6대 필름 물성 · 8대 입체 라이프스타일 아이템 · 5대 광원(2700K~6500K/촛불)
// - 제스모나이트 Pro: 10대 아이템 · 6대 캐스팅 기법 · AC100(2.5:1 · 1.845g/cm³) · 자체 실리콘 몰드(Shore A 15~20) 역설계 규격
// - 슈링클스 · 발포세라믹 기존 엔지니어링 스펙 100% 유지


// =====================================================================
// 공용 A4 기본 종이 규격 프리셋 + 형태별 안전 타공 좌표 계산기 (하트·구름 공중부양 원천 차단!)
// =====================================================================
export const PAPER_SIZE_PRESETS = [
  { id: 'a4_p', label: 'A4 세로', w: 210, h: 297, desc: '표준 A4 세로 (210×297mm)' },
  { id: 'a4_l', label: 'A4 가로', w: 297, h: 210, desc: '표준 A4 가로 (297×210mm)' },
  { id: 'a5_p', label: 'A5 세로', w: 148, h: 210, desc: '미니 A5 (148×210mm)' },
  { id: 'b5_p', label: 'B5 세로', w: 176, h: 250, desc: '노트 B5 (176×250mm)' },
  { id: 'sq_150', label: '150×150', w: 150, h: 150, desc: '정사각 소형 (150×150mm)' },
  { id: 'sq_200', label: '200×200', w: 200, h: 200, desc: '정사각 중형 (200×200mm)' }
];

/**
 * 어떤 판 형태(원형·아치·사각·하트·구름·사다리꼴)든 타공이 반드시 도형 '내부' 안전 영역에 위치하도록 계산
 * @param {string} plateShape - 'blank' | 'circle' | 'arch' | 'rect' | 'heart' | 'cloud' | 'trapezoid'
 * @param {number} w - 논리/실측 가로폭
 * @param {number} h - 논리/실측 세로높이
 * @param {number} margin - 외곽선에서 안쪽으로 들어올 안전 여백
 */
export function getSafePunchHolePos(plateShape, w, h, margin = 11) {
  if (!plateShape || plateShape === 'blank') return null;
  const cx = w / 2;
  const m = Math.max(6, margin);
  if (plateShape === 'heart') {
    // 하트 중앙 V골(0.26*h) 바로 아래, 하트 몸통 상단 내부 안전 타공 (외곽 침범 0%)
    return { cx: Number(cx.toFixed(1)), cy: Number((h * 0.28 + m * 1.05).toFixed(1)), r: 2.6, label: '하트 안전 타공 4mm' };
  }
  if (plateShape === 'cloud') {
    // 구름 상단 중앙 봉우리(0.24*h) 내부 안전 타공 (외곽 침범 0%)
    return { cx: Number(cx.toFixed(1)), cy: Number((h * 0.25 + m * 1.05).toFixed(1)), r: 2.6, label: '구름 안전 타공 4mm' };
  }
  if (plateShape === 'circle') {
    const r = Math.min(w, h) / 2 - 8;
    return { cx: Number(cx.toFixed(1)), cy: Number((h / 2 - r + m).toFixed(1)), r: 2.6, label: '원형 상단 타공 4mm' };
  }
  if (plateShape === 'arch') {
    const rx = Math.min((w - 16) / 2, (h - 16) * 0.48);
    const topY = Math.max(8, h * 0.5 - rx * 0.9);
    return { cx: Number(cx.toFixed(1)), cy: Number((Math.min(18, topY + m)).toFixed(1)), r: 2.6, label: '아치 상단 타공 4mm' };
  }
  return { cx: Number(cx.toFixed(1)), cy: Number((8 + m).toFixed(1)), r: 2.6, label: '상단 타공 4mm' };
}


// =====================================================================
// 제스모나이트 AC100 공식 첨가제 스펙 (Jesmonite Korea 공식 기술자료 기반)
// =====================================================================
export const JESMONITE_ADDITIVES_SPEC = {
  mixRatioPowder: 2.5,
  mixRatioLiquid: 1.0,
  densityGcm3: 1.845,
  initialCureMin: '15~20분 (18°C 기준)',
  demoldMin: '30~60분',
  fullCureHours: '24~48시간 (샌딩·실링 전 완전 경화 권장)',
  maxPigmentPct: 2.0,
  retarderMinGPerKg: 2,
  retarderMaxGPerKg: 8,
  thickenerMinGPerKg: 2,
  thickenerMaxGPerKg: 6
};

// =====================================================================
// 자체 실리콘 몰드 자작 — 원형 소재 × 실리콘 경화저해(Cure Inhibition) 진단 DB
// =====================================================================
export const SILICONE_MOLD_MATRIX = [
  {
    id: 'pla_petg',
    masterLabel: 'FDM 3D프린터 (PLA · PETG)',
    platinumRisk: 'safe',
    platinumNote: '안전 통과 — 적층 결만 #400~#800 샌딩 + 서페이서/아크릴 클리어 코팅 후 백금 실리콘(Shore A 15~20) 즉시 작업 가능.',
    tinRisk: 'safe',
    tinNote: '안전 통과 — 단, 축합형(주석)은 수축률(0.3~0.5%)이 있어 정밀 조립 몰드보다 일반 트레이에 적합.'
  },
  {
    id: 'sla_uv_resin',
    masterLabel: 'SLA/DLP UV 광경화 레진 출력물',
    platinumRisk: 'danger',
    platinumNote: '[경화저해 고위험!] UV 레진 잔여 광개시제가 백금(부가형) 실리콘 접촉면을 끈적이게 만듭니다. 반드시 알코올 세척 -> 수중 50분 UV 후경화 -> 1~2주 탈가스 또는 축합형(주석) 실리콘으로 1차 복제 후 에폭시 마스터를 제작하세요.',
    tinRisk: 'safe',
    tinNote: '안전 통과 — 축합형(주석) 실리콘은 UV 레진 경화저해 영향을 받지 않습니다.'
  },
  {
    id: 'sulfur_clay',
    masterLabel: '유토 · 일반 점토 (유황 성분 주의)',
    platinumRisk: 'danger',
    platinumNote: '[경화저해 고위험!] 유황(Sulfur) 포함 유토는 백금 실리콘을 영구 미경화시킵니다. 무유황(Sulfur-Free) 유토 또는 주석(축합형) 실리콘을 사용하세요.',
    tinRisk: 'safe',
    tinNote: '안전 통과 — 유토 원형은 축합형(주석) 실리콘 사용이 안전합니다.'
  },
  {
    id: 'acrylic_gypsum',
    masterLabel: '아크릴 · 석고 · 에폭시 마스터',
    platinumRisk: 'safe',
    platinumNote: '최상 궁합 — 석고 원형은 실러(바니시)로 기공 밀봉 + 이형제 도포 후 백금 실리콘(Shore A 15~20) 주입 권장.',
    tinRisk: 'safe',
    tinNote: '안전 통과 — 석고 원형은 수분 완전 건조 및 기공 밀봉 필수.'
  }
];

export const GLASS_LEADLINE_SPECS = [
  { mm: 2.0, label: '2.0mm (초미세 디테일)', minRadiusMm: 5, dualStrand: true, costPerM: 680, usage: '인물 눈·꽃잎·미니 키링·세밀 선캐처' },
  { mm: 3.0, label: '3.0mm (공방 표준)', minRadiusMm: 8, dualStrand: true, costPerM: 720, usage: '원데이클래스·도어벨·무드등 기본' },
  { mm: 4.5, label: '4.5mm (중형·모서리)', minRadiusMm: 12, dualStrand: false, costPerM: 920, usage: '외곽 프레임·시계·박스 모서리 보강' },
  { mm: 6.0, label: '6.0mm (대형·등갓 코너)', minRadiusMm: 18, dualStrand: false, costPerM: 1250, usage: '거울 테두리·등갓 코너 접합·대형 패널' },
  { mm: 9.0, label: '9.0mm (헤비 프레임)', minRadiusMm: 26, dualStrand: false, costPerM: 1750, usage: '스탠드 외곽·입간판 프레임' }
];

export const GLASS_LEADLINE_COLORS = [
  { id: 'silver', name: '내추럴 실버 (은색)', hex: '#A8B0B8', hi: '#F1F5F9', lo: '#475569', finish: '내추럴 메탈', desc: '가장 대중적인 표준 스테인드글라스 은색 납선' },
  { id: 'bright_gold', name: '브라이트 골드 (금색)', hex: '#D4AF37', hi: '#FEF08A', lo: '#854D0E', finish: '글로스 골드', desc: '화사한 포인트·웨딩·등갓·도어벨 인기' },
  { id: 'satin_brass', name: '새틴 브라스 (황동)', hex: '#B89552', hi: '#FDE68A', lo: '#6B4F1D', finish: '무광 브라스', desc: '차분하고 고급스러운 엔틱 샴페인 골드' },
  { id: 'antique', name: '앤틱 실버 (먹색)', hex: '#525860', hi: '#94A3B8', lo: '#1E293B', finish: '앤틱 산화', desc: '전통 스테인드글라스 느낌의 묵직한 톤' },
  { id: 'ebony_black', name: '에보니 블랙 (검정)', hex: '#232428', hi: '#52525B', lo: '#09090B', finish: '파우더 매트', desc: '일러스트·안내판 선명도를 살리는 검정 납선' },
  { id: 'rose_copper', name: '로즈골드 · 코퍼', hex: '#C68272', hi: '#FECDD3', lo: '#7C2D12', finish: '코퍼 메탈릭', desc: '파스텔·플라워·감성 무드등 포인트' },
  { id: 'platinum', name: '플래티넘 크롬', hex: '#CBD5E1', hi: '#FFFFFF', lo: '#64748B', finish: '고광택 크롬', desc: '유리 거울과 자연스럽게 어우러지는 밝은 크롬' },
  { id: 'snow_white', name: '스노우 화이트', hex: '#F1F5F9', hi: '#FFFFFF', lo: '#94A3B8', finish: '파우더 화이트', desc: '웨딩·구름·파스텔 감성 화이트 라인' }
];

export const GLASS_FILM_TYPES = [
  { id: 'translucent', name: '반투명 오팔 (표준)', opacity: 0.62, lightPass: 60, blur: 0.4, desc: '빛이 은은하게 퍼지는 등갓·무드등 최적 필름' },
  { id: 'transparent', name: '클리어 투명 (선캐처)', opacity: 0.44, lightPass: 86, blur: 0, desc: '햇빛·조명이 맑게 투과해 벽면 컬러 그림자를 만드는 필름' },
  { id: 'marble', name: '스트릭 마블 (천연결)', opacity: 0.66, lightPass: 54, blur: 0.2, desc: '천연 스테인드글라스 특유의 구름/줄무늬 마블 결' },
  { id: 'waterglass', name: '워터글라스 · 리플', opacity: 0.56, lightPass: 74, blur: 0.6, desc: '물결 굴절 무늬로 빛 산란이 아름다운 고급 필름' },
  { id: 'gluechip', name: '글루칩 · 프로스트', opacity: 0.52, lightPass: 68, blur: 1.0, desc: '겨울 서리·크리스탈 난반사 패턴의 반투명 필름' },
  { id: 'opaque', name: '불투명 솔리드', opacity: 0.94, lightPass: 6, blur: 0, desc: '거울·안내판 글자·볼터치·눈동자용 불투명 실루엣 필름' }
];

export const GLASS_DEFAULT_FILMS = [
  { id: 'gf_rose_pink', code: 'GF-101', name: '로즈 핑크', type: 'translucent', color: '#F29CB0', color2: '#F9C6D3' },
  { id: 'gf_butter_yellow', code: 'GF-102', name: '버터 옐로우', type: 'translucent', color: '#F6DC78', color2: '#FEF3C7' },
  { id: 'gf_sky_clear', code: 'GF-103', name: '클리어 스카이', type: 'transparent', color: '#60B6E8', color2: '#BAE6FD' },
  { id: 'gf_cobalt_blue', code: 'GF-104', name: '코발트 딥블루', type: 'transparent', color: '#2855C8', color2: '#60A5FA' },
  { id: 'gf_mint_water', code: 'GF-105', name: '민트 워터글라스', type: 'waterglass', color: '#6DD3C2', color2: '#CCFBF1' },
  { id: 'gf_sage_marble', code: 'GF-106', name: '세이지 그린 마블', type: 'marble', color: '#5FA67A', color2: '#BBF7D0' },
  { id: 'gf_crimson_red', code: 'GF-107', name: '크리스마스 레드', type: 'translucent', color: '#D93848', color2: '#FDA4AF' },
  { id: 'gf_lavender_opal', code: 'GF-108', name: '라벤더 오팔', type: 'translucent', color: '#B09AE8', color2: '#E9D5FF' },
  { id: 'gf_peach_skin', code: 'GF-109', name: '살구 · 살색', type: 'translucent', color: '#F3C5A2', color2: '#FFEDD5' },
  { id: 'gf_milk_white', code: 'GF-110', name: '밀키 화이트', type: 'opaque', color: '#F8F7F4', color2: '#E7E5E4' },
  { id: 'gf_amber_honey', code: 'GF-111', name: '허니 앰버', type: 'waterglass', color: '#E89B3C', color2: '#FDE68A' },
  { id: 'gf_cocoa_brown', code: 'GF-112', name: '코코아 브라운', type: 'marble', color: '#9A6B4F', color2: '#D6B8A2' },
  { id: 'gf_frost_clear', code: 'GF-113', name: '서리 글루칩 투명', type: 'gluechip', color: '#E2EFF7', color2: '#FFFFFF' },
  { id: 'gf_midnight_navy', code: 'GF-114', name: '미드나잇 네이비', type: 'translucent', color: '#2F3D68', color2: '#64748B' },
  { id: 'gf_coral_cheek', code: 'GF-115', name: '코랄 볼터치 (불투명)', type: 'opaque', color: '#F26B7A', color2: '#FDA4AF' },
  { id: 'gf_charcoal_eye', code: 'GF-116', name: '차콜 눈동자 (불투명)', type: 'opaque', color: '#272424', color2: '#52525B' }
];

// 글라스아트 8대 입체·라이프스타일 아이템 규격
export const GLASS_LIFESTYLE_ITEMS = [
  { id: 'flat_suncatcher', name: '선캐처 · 도어벨 · 키링', short: '선캐처/도어벨', panels: 1, panelShape: 'flat', cornerLeadMm: 0, hardware: '체인 / 도어벨 종 / 오링', hardwareCost: 1100, desc: '기본 평면 1면 도안 · 창가 역광·출강 최적화' },
  { id: 'lamp_shade', name: '펜던트 · 스탠드 등갓', short: '등갓 조명', panels: 6, panelShape: 'trapezoid', socketDiaMm: 42, cornerLeadMm: 6.0, hardware: 'E26 소켓 링(Ø42mm) + 패브릭 전선', hardwareCost: 6500, desc: '4/6/8각 사다리꼴 1면 설계 → 다면 자동전개 & 점등 시뮬레이션' },
  { id: 'mood_lantern', name: '큐브 · 원통 무드등', short: '무드등/랜턴', panels: 4, panelShape: 'cube_lamp', slotMm: 3.2, cornerLeadMm: 4.5, hardware: 'LED 우드 베이스(슬롯 3.2mm) + USB 스위치', hardwareCost: 5200, desc: '4면 큐브/랜턴 점등 · 벽면 스테인드글라스 컬러 투사' },
  { id: 'store_sign', name: '매장 안내판 · OPEN 간판', short: '매장 안내판', panels: 1, panelShape: 'sign_board', cornerLeadMm: 6.0, hardware: '상단 대칭 2구 타공 + 황동 체인 + 흡착고리', hardwareCost: 2400, desc: '전면/후면 양면 텍스트 & 야간 LED 백라이트 간판 모드' },
  { id: 'tissue_bin', name: '티슈케이스 · 미니 휴지통', short: '티슈/휴지통', panels: 5, panelShape: 'tissue_box', slotW: 120, slotH: 35, cornerLeadMm: 4.5, hardware: '아크릴 3T 5면 패널 + 상단 120×35mm 인출구', hardwareCost: 4800, desc: '4면 연속 패턴 Wrap-around + 상단 타원 티슈 인출구' },
  { id: 'gift_box', name: '선물통 · 보석함 박스', short: '선물통/보석함', panels: 6, panelShape: 'gift_box', cornerLeadMm: 4.5, hardware: '황동 미니 경첩 2개 + 걸쇠 잠금장치', hardwareCost: 3900, desc: '뚜껑·바닥·측면 6면 전개도 + 코너 4.5mm 납선 마감' },
  { id: 'mirror_frame', name: '스테인드글라스 거울', short: '거울 프레임', panels: 1, panelShape: 'mirror', cornerLeadMm: 4.5, hardware: '아크릴/유리 거울판 + 우드 스탠드/벽걸이', hardwareCost: 4200, desc: '중앙 거울 영역 자동 마스킹 + 테두리 필름·반사광 프리뷰' },
  { id: 'window_panel', name: '대형 창문 패널 (타일)', short: '대형 패널', panels: 4, panelShape: 'tiled_panel', cornerLeadMm: 6.0, hardware: 'A4 2×2 타일 분할 인쇄 + 십자 정렬마크', hardwareCost: 3500, desc: '대형 창문·파티션용 A4 다면 분할 이어붙이기 지원' }
];

// 글라스아트 점등 광원 5종 (켈빈 색온도 + 촛불 플리커)
export const GLASS_LIGHT_SOURCES = [
  { id: 'k2700', name: '2700K 전구색 (감성 무드등)', kelvin: 2700, core: '#FFF3C4', glow: '#F59E0B', tint: 'rgba(255, 198, 92, 0.42)', flicker: false },
  { id: 'k3000', name: '3000K 웜화이트 (거실 스탠드)', kelvin: 3000, core: '#FFF8DC', glow: '#FBBF24', tint: 'rgba(255, 218, 138, 0.36)', flicker: false },
  { id: 'k4000', name: '4000K 주백색 (카페 안내판)', kelvin: 4000, core: '#FFFEF5', glow: '#FEF08A', tint: 'rgba(255, 248, 220, 0.28)', flicker: false },
  { id: 'k6500', name: '6500K 주광색 (클린 화이트)', kelvin: 6500, core: '#F0F9FF', glow: '#BAE6FD', tint: 'rgba(224, 242, 254, 0.26)', flicker: false },
  { id: 'candle', name: '티라이트 촛불 (은은한 흔들림)', kelvin: 2200, core: '#FDE68A', glow: '#EA580C', tint: 'rgba(251, 146, 60, 0.48)', flicker: true }
];

// 제스모나이트 Pro 10대 아이템 프리셋 스펙
export const JESMONITE_ITEMS = [
  { id: 'oval_tray', name: '오벌 웨이비 트레이 (버터 마블)', short: '웨이비 오벌', w: 180, h: 108, depthMm: 16, wallMm: 9, baseThickMm: 7, waterWeightG: 124, partsType: 'decal', shape: 'oval', desc: '버터 마블 + 캘리 워터데칼 공방 시그니처' },
  { id: 'tree_tray', name: '크리스마스 트리 트레이', short: '트리 트레이', w: 138, h: 165, depthMm: 22, wallMm: 9.5, baseThickMm: 7.5, waterWeightG: 138, partsType: 'none', shape: 'tree', desc: '민트 파스텔 테라조 · 골드 리프 베인 시그니처' },
  { id: 'cat_tray', name: '고양이 귀 트레이 (키즈·감성)', short: '고양이 트레이', w: 135, h: 122, depthMm: 16, wallMm: 8.5, baseThickMm: 6.5, waterWeightG: 102, partsType: 'face_paint', shape: 'cat', desc: '미니멀 화이트 고양이 귀 실루엣 + 얼굴 페인팅' },
  { id: 'cloud_tray', name: '구름 트레이 (몽글)', short: '구름 트레이', w: 175, h: 115, depthMm: 18, wallMm: 9, baseThickMm: 7, waterWeightG: 132, partsType: 'none', shape: 'cloud', desc: '블랙 스톤 마블 · 파스텔 멀티컵 인기 몰드' },
  { id: 'flower_tray', name: '6잎 꽃 트레이', short: '꽃 트레이', w: 155, h: 155, depthMm: 18, wallMm: 9, baseThickMm: 7, waterWeightG: 145, partsType: 'none', shape: 'flower', desc: '공방 데이트 3~4색 파스텔 마블 트레이' },
  { id: 'heart_decal', name: '하트 데칼 · 키즈 트레이', short: '하트/키즈', w: 145, h: 135, depthMm: 16, wallMm: 8.5, baseThickMm: 6.5, waterWeightG: 108, partsType: 'decal', shape: 'heart', desc: '워터데칼·캐릭터 전사지 매립 키즈 클래스용' },
  { id: 'split_rect', name: '2분할 사각 트레이', short: '2분할 트레이', w: 165, h: 110, depthMm: 18, wallMm: 8.5, baseThickMm: 7, waterWeightG: 128, partsType: 'split', shape: 'split_rect', desc: '투톤 컬러블록 · 액세서리/화장품 칸막이' },
  { id: 'shell_tray', name: '조개(쉘) 트레이', short: '조개 트레이', w: 135, h: 125, depthMm: 18, wallMm: 8, baseThickMm: 6.5, waterWeightG: 98, partsType: 'none', shape: 'shell', desc: '파스텔 핑크·진주빛 펄 마블 감성 트레이' },
  { id: 'animal_belly', name: '곰·고양이·토끼 캐릭터 트레이', short: '캐릭터 트레이', w: 145, h: 170, depthMm: 22, wallMm: 10, baseThickMm: 8, waterWeightG: 165, partsType: 'face_paint', shape: 'bear', desc: '귀·얼굴·발 부분 채색 + 눈/코/볼터치 페인팅' },
  { id: 'bubble_name', name: '버블레터 네임 트레이', short: '버블레터', w: 185, h: 98, depthMm: 16, wallMm: 9, baseThickMm: 7, waterWeightG: 142, partsType: 'bubble_letters', shape: 'oval', desc: '입체 알파벳/한글 파츠 개별 색상 배정 + 아크릴 이젤' },
  { id: 'card_holder', name: '모듈형 명함 · 엽서 홀더', short: '명함 홀더', w: 115, h: 78, depthMm: 12, wallMm: 10, baseThickMm: 10, waterWeightG: 86, partsType: 'card_parts', shape: 'oval', desc: '구름·곰돌이 입체 파츠 배치 + 1.8mm 명함 끼움 슬롯 검증' },
  { id: 'wavy_mirror', name: '웨이비 미니 거울 · 키링', short: '미니 거울', w: 88, h: 88, depthMm: 12, wallMm: 11, baseThickMm: 6, waterWeightG: 62, partsType: 'mirror_keyring', shape: 'wavy', desc: '거울 매립홈(깊이 2.2mm, +0.6mm 여유) + 비즈 키링 타공' }
];

// 제스모나이트 6대 캐스팅 기법
export const JESMONITE_TECHNIQUES = [
  { id: 'pastel_marble', name: '멀티컵 파스텔 마블', desc: '2~4개 컵 소분 배합 → 몽글한 파스텔 마블링', sanding: false },
  { id: 'terrazzo', name: '테라조 & 습식 샌딩', desc: '컬러 칩 배합 → #120→#240→#400 습식 사포 단면 노출', sanding: true },
  { id: 'color_block', name: '2분할 투톤 컬러블록', desc: '1차 주입(15분 겔화) 후 2차 컬러 주입 경계 분리', sanding: false },
  { id: 'charcoal_swirl', name: '블랙 · 차콜 스톤 마블', desc: '차콜/블랙 피그먼트(2% 이내) + 화이트 드롭 마블', sanding: false },
  { id: 'solid_pastel', name: '솔리드 파스텔 + 페인팅', desc: '단색 바탕 탈형 후 아크릴 물감·데칼 마감', sanding: false },
  { id: 'gold_vein', name: '골드 리프 마블 베인', desc: '파스텔 바탕 위 수작업 골드 리프/메탈릭 라인 포인트', sanding: false },
  { id: 'layered_dip', name: '그라데이션 레이어드', desc: '농도 단계별 순차 주입으로 부드러운 층감 표현', sanding: false }
];

export const SILHOUETTE_CUT_PRESETS = [
  { id: 'paper_black_350', name: '흑지 350g (토퍼 베이스)', group: '기본 베이스', gsm: '350g', color: '#1B1A19', color2: '#2E2B28', finish: 'matte', opacity: 1, thicknessMm: 0.48, blade: 7, force: 33, speed: 2, passes: 2, overcut: true, mirrorCut: false, costPerSheet: 650 },
  { id: 'paper_mermaid_350', name: '머메이드지 350g (베이스)', group: '일반 색지', gsm: '350g', color: '#F5F0E6', color2: '#E5DCCB', finish: 'matte', opacity: 1, thicknessMm: 0.45, blade: 7, force: 33, speed: 2, passes: 2, overcut: true, mirrorCut: false, costPerSheet: 600 },
  { id: 'paper_mermaid_210', name: '머메이드/탄트 210g', group: '일반 색지', gsm: '210g', color: '#F4C2C2', color2: '#FCE1E4', finish: 'matte', opacity: 1, thicknessMm: 0.28, blade: 4, force: 28, speed: 4, passes: 1, overcut: true, mirrorCut: false, costPerSheet: 380 },
  { id: 'paper_kraft', name: '크라프트지 300g', group: '일반 색지', gsm: '300g', color: '#B89167', color2: '#CFAF89', finish: 'kraft', opacity: 1, thicknessMm: 0.38, blade: 6, force: 31, speed: 3, passes: 2, overcut: true, mirrorCut: false, costPerSheet: 450 },
  { id: 'paper_snow_white', name: '스노우 화이트 300g', group: '일반 색지', gsm: '300g', color: '#FFFFFF', color2: '#F1EFEA', finish: 'matte', opacity: 1, thicknessMm: 0.36, blade: 5, force: 30, speed: 3, passes: 1, overcut: true, mirrorCut: false, costPerSheet: 420 },
  { id: 'paper_stardream', name: '스타드림 진주 펄지 285g', group: '펄·메탈릭', gsm: '285g', color: '#EDE1D1', color2: '#FFFBF5', finish: 'pearl', opacity: 1, thicknessMm: 0.34, blade: 5, force: 30, speed: 3, passes: 2, overcut: true, mirrorCut: false, costPerSheet: 950 },
  { id: 'paper_foil_champagne', name: '미러 샴페인골드 호일 280g', group: '호일·반짝이', gsm: '280g', color: '#D4B475', color2: '#F9EBC8', finish: 'foil', opacity: 1, thicknessMm: 0.33, blade: 5, force: 30, speed: 3, passes: 2, overcut: true, mirrorCut: true, costPerSheet: 1200 },
  { id: 'paper_foil_rose', name: '미러 로즈골드 호일 280g', group: '호일·반짝이', gsm: '280g', color: '#D9A197', color2: '#FBE3DE', finish: 'foil', opacity: 1, thicknessMm: 0.33, blade: 5, force: 30, speed: 3, passes: 2, overcut: true, mirrorCut: true, costPerSheet: 1200 },
  { id: 'paper_foil_silver', name: '미러 실버 호일 280g', group: '호일·반짝이', gsm: '280g', color: '#CBD2D9', color2: '#F8FAFC', finish: 'foil', opacity: 1, thicknessMm: 0.33, blade: 5, force: 30, speed: 3, passes: 2, overcut: true, mirrorCut: true, costPerSheet: 1150 },
  { id: 'paper_glitter_gold', name: '논셰드 글리터 골드 300g', group: '호일·반짝이', gsm: '300g', color: '#D9B15F', color2: '#FFF3C4', finish: 'glitter', opacity: 1, thicknessMm: 0.42, blade: 7, force: 33, speed: 2, passes: 2, overcut: true, mirrorCut: true, costPerSheet: 1450 },
  { id: 'paper_glitter_red', name: '논셰드 글리터 레드 300g', group: '호일·반짝이', gsm: '300g', color: '#D6384C', color2: '#FCA5A5', finish: 'glitter', opacity: 1, thicknessMm: 0.42, blade: 7, force: 33, speed: 2, passes: 2, overcut: true, mirrorCut: true, costPerSheet: 1450 },
  { id: 'paper_hologram', name: '홀로그램 오로라지 260g', group: '호일·반짝이', gsm: '260g', color: '#C7E0F4', color2: '#F5D0FE', finish: 'hologram', opacity: 1, thicknessMm: 0.30, blade: 5, force: 29, speed: 3, passes: 2, overcut: true, mirrorCut: true, costPerSheet: 1350 },
  { id: 'vinyl_holo_sheet', name: '홀로그램 시트지 (보조시트 전사)', group: '시트지', gsm: '시트지', color: '#D8ECFA', color2: '#FDE6F5', finish: 'hologram', opacity: 1, thicknessMm: 0.12, blade: 2, force: 12, speed: 5, passes: 1, overcut: false, mirrorCut: false, transferSheet: true, costPerSheet: 1100 },
  { id: 'vinyl_white_sheet', name: '화이트 유광 시트지 (전사)', group: '시트지', gsm: '시트지', color: '#FFFFFF', color2: '#F1F5F9', finish: 'vinyl', opacity: 1, thicknessMm: 0.10, blade: 2, force: 10, speed: 5, passes: 1, overcut: false, mirrorCut: false, transferSheet: true, costPerSheet: 700 },
  { id: 'paper_vellum', name: '벨럼 트레이싱지 180g', group: '특수 소재', gsm: '180g', color: '#F9F7F2', color2: '#EAE5DC', finish: 'vellum', opacity: 0.62, thicknessMm: 0.18, blade: 3, force: 22, speed: 4, passes: 1, overcut: false, mirrorCut: false, costPerSheet: 550 },
  { id: 'paper_ohp', name: '아세테이트 · OHP 필름 (쉐이커창)', group: '특수 소재', gsm: '0.2mm', color: '#E0F2FE', color2: '#FFFFFF', finish: 'ohp', opacity: 0.28, thicknessMm: 0.20, blade: 6, force: 31, speed: 3, passes: 2, overcut: true, mirrorCut: false, costPerSheet: 480 },
  { id: 'foam_eva_2mm', name: 'EVA 폼보드 2mm (쉐이커 벽면)', group: '특수 소재', gsm: '2mm', color: '#FFFDF7', color2: '#E7E5E4', finish: 'matte', opacity: 1, thicknessMm: 2.0, blade: 10, force: 33, speed: 2, passes: 2, overcut: true, mirrorCut: false, costPerSheet: 900 }
];

export const TOPPER_GENRES = [
  { id: 'cake', name: '케이크 · 기념일', short: '케이크', w: 160, h: 130, mount: 'stick_acrylic', desc: '도시락·1~3호 케이크 비율 · 아크릴 막대 무게중심' },
  { id: 'money', name: '용돈 토퍼', short: '용돈', w: 185, h: 145, mount: 'money_holes', desc: '지폐 말기 홀 Ø14/16/18mm 자동배열 · 반전 뽑기 슬롯' },
  { id: 'shaker', name: '쉐이커 토퍼', short: '쉐이커', w: 150, h: 150, mount: 'shaker_5layer', desc: '5단 샌드위치(베이스·폼링·비즈·OHP창·프레임)' },
  { id: 'travel', name: '여행 · 포토프롭', short: '여행', w: 190, h: 120, mount: 'hand_grip', desc: '야외 역광 실루엣 검증 · 하단 한손 그립 브릿지' },
  { id: 'photo', name: '사진 · 얼굴 합성', short: '사진합성', w: 145, h: 155, mount: 'print_cut', desc: 'Print & Cut 3점 등록마크 · 흰테두리 Bleed 자동확장' },
  { id: 'mic', name: '마이크 이름표', short: '마이크', w: 135, h: 95, mount: 'mic_collar', desc: '마이크 바디 Ø32/38/42mm 원통 감싸기 칼라 + 잠금탭' },
  { id: 'hairpin', name: '머리끈 · 핀 · 응원봉', short: '핀/머리끈', w: 72, h: 62, mount: 'pin_back', desc: '초경량 1~2단 · 집게핀(45mm)/머리끈 고리 접착 가이드' },
  { id: 'bouquet', name: '꽃다발 · 화분', short: '꽃다발', w: 155, h: 125, mount: 'stick_long', desc: '25cm 장막대 삽입 보강 · 습기 대비 전면 OHP 보호' },
  { id: 'stand', name: '테이블 · 차량 스탠드', short: '스탠드', w: 160, h: 115, mount: 'cross_stand', desc: '하단 십자(+) 끼움 받침대 · 종이두께 +0.08mm 정밀공차' },
  { id: 'batch', name: '단체 · 이름 대량생산', short: '단체이름', w: 110, h: 85, mount: 'batch_names', desc: '이름 목록 붙여넣기 → 1클릭 30종 자동 생성 & 매트 배치' }
];

export const TOPPER_METHODS = [
  { id: 'layered', name: '양각 적층형', desc: '베이스(흑지/색지) 위 다층 색지 입체 부착' },
  { id: 'vinyl_transfer', name: '시트지 전사형', desc: '보조시트(전사지)로 글자 간격 그대로 일괄 부착' },
  { id: 'stencil_cut', name: '음각 컷아웃형', desc: '프레임 내부 파내기 · 자모 속구멍 브릿지 연결' },
  { id: 'print_cut', name: '프린트 & 컷', desc: '잉크젯 출력 + 실루엣 광학센서 등록마크 컷팅' },
  { id: 'shaker_3d', name: '3D 쉐이커형', desc: 'EVA 폼벽 + OHP 투명창 + 스팽글/비즈 입체 구조' }
];

export function computeCraftEngineeringReport(project, categoryId, materialSummary) {
  if (!project || !materialSummary) return null;
  const cm = project.craftMeta || {};
  const steps = project.steps || [];
  const artW = Number(materialSummary.artW) || 0;
  const artH = Number(materialSummary.artH) || 0;
  const areaCm2 = Number(materialSummary.totalAreaCm2) || 0;
  const totalZmm = Number(steps.reduce((s, st) => s + (Number(st.thicknessMm) || 1.8), 0).toFixed(1));

  if (categoryId === 'glass_art') {
    const leadMm = Number(cm.leadlineMm) || 3.0;
    const leadSpec = GLASS_LEADLINE_SPECS.find((l) => l.mm === leadMm) || GLASS_LEADLINE_SPECS[1];
    const baseCm = Number(materialSummary.leadlineCm) || 0;
    const withOverlapCm = Number((baseCm * 1.15).toFixed(1));
    const filmSheets = Math.max(1, Math.ceil((areaCm2 * 1.25) / 623));
    const warnings = [];
    if (leadMm >= 4.5 && artW > 0 && artW < 95) warnings.push(`${leadMm}mm 납선은 소형(${artW}mm) 도안에서 급커브 주름 위험 — 2.0~3.0mm 권장`);
    if (withOverlapCm > 300) warnings.push(`총 납선 ${withOverlapCm}cm: 교차점 45° 사선 컷팅 여유를 넉넉히 준비하세요`);
    return {
      title: '글라스아트 · 납선·필름 설계 스펙',
      badge: `${leadSpec.label} · 총 ${withOverlapCm}cm`,
      metrics: [
        { label: '납선 실소요량 (+15% 여유)', value: `${withOverlapCm} cm (${(withOverlapCm / 100).toFixed(2)} m)` },
        { label: '최소 안전 곡률 반경', value: `R ${leadSpec.minRadiusMm} mm 이상` },
        { label: '컬러 필름 예상 소요', value: `${areaCm2} cm² (A4 약 ${filmSheets}장)` },
        { label: '권장 아크릴·유리판', value: `${Math.max(120, Math.round(artW + 24))}×${Math.max(120, Math.round(artH + 24))} mm (2~3T)` }
      ],
      warnings,
      checklist: [
        '아크릴 양면 보호필름 제거 후 도안 위에 마스킹테이프로 고정합니다.',
        '필름은 납선 아래로 숨도록 경계선보다 1~1.5mm 여유 있게 재단해 헤라로 기포를 밀어 부착합니다.',
        `${leadMm}mm 납선은 안쪽 짧은선 → 곡선 → 외곽 테두리 순으로 붙이고 교차점은 45° 사선 컷팅 후 본폴더 압착합니다.`
      ]
    };
  }

  if (['topper', 'birthday_topper', 'anniversary_topper'].includes(categoryId)) {
    const foamMm = Number(cm.foamTapeMm) || 1.5;
    const stickMm = Number(cm.stickLengthMm) || (categoryId === 'topper' ? 120 : 150);
    const layerCount = steps.length;
    const totalHeightMm = Number((layerCount * 0.45 + Math.max(0, layerCount - 1) * foamMm).toFixed(1));
    const stickOverlapMm = Math.round(Math.min(45, Math.max(18, artH * 0.32)));
    const warnings = [];
    if (artW > 210) warnings.push(`가로 폭 ${artW}mm: 1~2호 케이크(150~180mm) 대비 폭이 넓습니다.`);
    if (layerCount >= 4 && foamMm >= 2.0) warnings.push(`총 두께 ${totalHeightMm}mm: 아크릴 막대 2개 지지 또는 350g 백킹 보강 권장`);
    return {
      title: '페이퍼 토퍼 · 실루엣 커팅 설계 스펙',
      badge: `${layerCount}단 적층 · 총 ${totalHeightMm}mm`,
      metrics: [
        { label: '예상 총 적층 두께', value: `${totalHeightMm} mm (폼 ${foamMm}mm)` },
        { label: '막대 삽입 권장 깊이', value: `${stickOverlapMm} mm (막대 ${stickMm}mm)` },
        { label: '350g 베이스 커팅 추천', value: '날 7 · 강도 33 · 속도 2 · 2패스' },
        { label: '210g 속지 커팅 추천', value: '날 4 · 강도 28 · 속도 4 · 1패스' }
      ],
      warnings,
      checklist: [
        '독립된 한글 자모(ㅇ, ㅎ 점 등)는 오프셋(+3mm) 받침층으로 연결(Weld) 확인',
        '실루엣 커팅 시 선분 오버컷(Overcut) ON 설정으로 예각 뜯김 방지',
        `아크릴/대나무 막대는 무게중심(하단 ${stickOverlapMm}mm)에 글루건/양면테이프 고정`
      ]
    };
  }

  if (categoryId === 'shrinkles') {
    const shrinkPct = Number(cm.shrinkPct) || 42;
    const ratio = shrinkPct / 100;
    const punchMm = Number(cm.punchMm) || 6;
    const postHoleMm = Number((punchMm * ratio).toFixed(1));
    const postAreaCm2 = Number((areaCm2 * ratio * ratio).toFixed(1));
    const resinG = cm.uvResin !== false ? Number((postAreaCm2 * 0.14).toFixed(1)) : 0;
    const postThicknessMm = Number((0.3 / (ratio * ratio)).toFixed(1));
    const warnings = [];
    if (postHoleMm < 2.2) warnings.push(`타공 Ø${punchMm}mm → 수축 후 Ø${postHoleMm}mm: 5~6mm 오링 통과 불가 (원판 Ø6mm 이상 권장)`);
    return {
      title: '슈링클스 · 열수축·UV레진 설계 스펙',
      badge: `수축 ${shrinkPct}% · 완성 두께 약 ${postThicknessMm}mm`,
      metrics: [
        { label: '수축 전 → 완성 크기', value: `${artW}×${artH} → ${Math.round(artW * ratio)}×${Math.round(artH * ratio)} mm` },
        { label: '타공 Ø 수축 예측', value: `Ø${punchMm}mm → Ø${postHoleMm}mm` },
        { label: '예상 두께 팽창', value: `0.3mm → 약 ${postThicknessMm}mm` },
        { label: 'UV레진 도밍 소요량', value: cm.uvResin !== false ? `약 ${resinG} g` : '미사용' }
      ],
      warnings,
      checklist: [
        '열풍기/오븐(150~165°C) 가열 직후 10초 이내 평평한 아크릴판으로 수직 압착',
        `타공은 반드시 굽기 전에 Ø${Math.max(6, punchMm)}mm 펀치로 테두리에서 최소 5mm 안쪽에 작업`,
        '거친 면 채색 후 매끈한 면에 UV레진 1.2mm 도밍 마감'
      ]
    };
  }

  if (categoryId === 'jesmonite') {
    const wallMm = Number(cm.wallMm) || 9;
    const depthMm = Math.max(8, totalZmm);
    const estVolCm3 = Math.max(25, Math.round(areaCm2 * (depthMm / 10) * 0.72));
    const autoCalcG = Math.round(estVolCm3 * 1.845);
    const totalG = Number(cm.totalWeightG) || autoCalcG;
    const baseG = Math.round((totalG * 2.5) / 3.5);
    const liqG = totalG - baseG;
    const pigmentPct = Number(cm.pigmentPct) || 1.5;
    const pigmentG = Number(((totalG * pigmentPct) / 100).toFixed(1));
    const chipRatio = Number(cm.chipRatioPct) || 20;
    const chipG = Math.round((totalG * chipRatio) / 100);
    const warnings = [];
    if (wallMm < 7) warnings.push(`측벽 ${wallMm}mm: 탈형 시 파손 위험 — 최소 8~10mm 벽두께 권장`);
    if (pigmentPct > 2.0) warnings.push(`안료 ${pigmentPct}%: AC100 공식 최대치(2.0%) 초과 시 강도 저하·경화 지연`);
    return {
      title: '제스모나이트 AC100 · 배합·탈형 스펙',
      badge: `2.5 : 1 공식 · 총 ${totalG}g`,
      autoCalcG,
      metrics: [
        { label: 'AC100 베이스 파우더', value: `${baseG} g (71.4%)` },
        { label: 'AC100 리퀴드', value: `${liqG} g (28.6%)` },
        { label: '피그먼트 안료 (≤2%)', value: `${pigmentG} g (${pigmentPct}%)` },
        { label: '테라조 칩 / 탈형 시간', value: `${chipG} g (${chipRatio}%) · 30~40분` }
      ],
      warnings,
      checklist: [
        '리퀴드를 먼저 계량하고 파우더를 천천히 부어 1~2분간 저속 교반 후 기포 탭핑',
        '테라조 습식 샌딩: #120(칩 노출) → #240(면 정리) → #400~#600(부드러운 촉감)',
        '완전 건조(24시간) 후 아크릴 실러 또는 밀랍 왁스로 발수 코팅 마감'
      ]
    };
  }

  const foamPct = Number(cm.foamExpandPct) || 18;
  const fillLimitPct = Math.round(100 / (1 + foamPct / 100));
  const wallMm = Number(cm.wallMm) || 8;
  const estVolCm3 = Math.max(30, Math.round(areaCm2 * (Math.max(12, totalZmm) / 10) * 0.65));
  const autoCalcG = Math.round(estVolCm3 * 1.15);
  const totalG = Number(cm.totalWeightG) || autoCalcG;
  const powderG = Math.round(totalG / 1.38);
  const waterG = totalG - powderG;
  const warnings = [];
  if (wallMm < 6) warnings.push(`벽두께 ${wallMm}mm: 발포 기공 형성 시 취성 파손 위험 — 8mm 이상 권장`);
  return {
    title: '발포세라믹 · 팽창·배합·건조 스펙',
    badge: `100:38 배합 · 팽창 +${foamPct}%`,
    autoCalcG,
    metrics: [
      { label: '세라믹 파우더 (100)', value: `${powderG} g` },
      { label: '정제수 / 바인더 (38)', value: `${waterG} g` },
      { label: '몰드 안전 충전 한계', value: `최대 ${fillLimitPct}% 이하 주입` },
      { label: '최소 벽두께 / 건조', value: `${wallMm}mm · 1차 탈형 25분 / 완전 24h` }
    ],
    warnings,
    checklist: [
      `발포 팽창(+${foamPct}%)을 고려해 실리콘 몰드 높이의 ${fillLimitPct}%까지만 주입합니다.`,
      '주입 후 30초 내 바닥을 가볍게 두드려 큰 공극만 제거하고 미세 발포 기공은 살립니다.',
      '탈형 후 부드러운 스펀지 사포(#320~#400)로 테두리만 정리 후 아크릴 채색·바니시 마감합니다.'
    ]
  };
}

// 슈링클스 Pro 8대 실전 아이템 물리 규격 (목표 완성 크기 mm + 부자재 공차)
export const SHRINKLES_ITEMS = [
  { id: 'keyring', name: '키링 (D링 · 비즈스트랩)', short: '키링', targetW: 44, targetH: 48, holeMode: 'top', punchMm: 6.0, hardware: '실버 D링 + Ø6mm 오링 + 비즈스트랩', hardwareCost: 850, mountW: 0, mountH: 0, desc: '상단 타공(구운 후 Ø2.5mm 이상) · 가방/에어팟 키링' },
  { id: 'griptok', name: '스마트폰 그립톡 (Ø40mm)', short: '그립톡', targetW: 54, targetH: 52, holeMode: 'none', punchMm: 0, hardware: '에폭시/투명 그립톡 바디(Ø40mm) + 강력 3M 테이프', hardwareCost: 1100, mountW: 40, mountH: 40, desc: '뒷면 Ø40mm 원형 그립톡 바디 완전 덮임 검증 + UV레진 도밍' },
  { id: 'jibbitz', name: '크록스 지비츠 (Ø12mm 단추)', short: '지비츠', targetW: 30, targetH: 30, holeMode: 'none', punchMm: 0, hardware: '지비츠 단추(Ø12mm) + UV레진/순간접착 고정', hardwareCost: 450, mountW: 12, mountH: 12, desc: '완성 크기 24~36mm 최적 · 뒷면 Ø12mm 단추 노출 방지' },
  { id: 'hairpin', name: '집게핀 · 똑딱핀 (45mm)', short: '머리핀', targetW: 48, targetH: 26, holeMode: 'none', punchMm: 0, hardware: '45mm 메탈 집게핀/똑딱핀 + 펠트 보강패드', hardwareCost: 600, mountW: 45, mountH: 8, desc: '가로형 캐릭터/리본 파츠 · 핀대(45×8mm) 접착 가이드' },
  { id: 'bookmark', name: '책갈피 · 포터블 문장 태그', short: '책갈피', targetW: 36, targetH: 96, holeMode: 'top', punchMm: 6.0, hardware: '실크 태슬 / 리본 끈 + 상단 타공', hardwareCost: 550, mountW: 0, mountH: 0, desc: '캘리그래피 필사 문장 + 미니 꽃 일러스트 아치 태그' },
  { id: 'name_tag', name: '말씀 · 이름 바 태그 키링', short: '말씀/이름태그', targetW: 24, targetH: 68, holeMode: 'top', punchMm: 6.0, hardware: '실버 회전 고리(랍스터 클립) + Ø6mm 오링', hardwareCost: 900, mountW: 0, mountH: 0, desc: '세로 라운드 바 형태 · 이름/성경구절 선물용 키링' },
  { id: 'magnet', name: '냉장고 마그넷 (Ø15mm)', short: '자석', targetW: 44, targetH: 44, holeMode: 'none', punchMm: 0, hardware: '네오디뮴 자석(Ø15×2mm) + UV레진 본딩', hardwareCost: 500, mountW: 15, mountH: 15, desc: '뒷면 자석 부착 영역 표시 · 두꺼운 1.8mm 완성감' },
  { id: 'doorbell', name: '미니 도어벨 · 모빌 (상하 2구)', short: '도어벨', targetW: 66, targetH: 76, holeMode: 'dual_tb', punchMm: 6.0, hardware: '황동 종(Ø28mm) + 매듭 끈 + 상하 대칭 2구 타공', hardwareCost: 1900, mountW: 0, mountH: 0, desc: '상단 걸이 + 하단 황동 종 연결 2구 수직 타공' }
];

// 슈링클지 원단 프로파일 (이방성 X/Y 수축률 실측 반영!)
export const SHRINKLES_SHEET_TYPES = [
  { id: 'frosted_white', name: '반투명 사포면 (프로스트 · 표준)', shrinkX: 42, shrinkY: 40, thicknessMm: 0.30, bgHex: '#F7F5F2', opacity: 0.90, bakeTempC: 155, costPerA4: 1100, note: '색연필·아크릴마카 모두 최상 발색 · 사포면 채색 권장' },
  { id: 'clear_crystal', name: '투명 클리어 (유리느낌)', shrinkX: 43, shrinkY: 41, thicknessMm: 0.30, bgHex: '#EEF7FC', opacity: 0.42, bakeTempC: 155, costPerA4: 1000, note: '아크릴마카·유성펜 전용(색연필 불가) · 투명 키링·도어벨 최적' },
  { id: 'opaque_white', name: '화이트 불투명 (선명한 발색)', shrinkX: 41, shrinkY: 39, thicknessMm: 0.30, bgHex: '#FFFFFF', opacity: 0.98, bakeTempC: 160, costPerA4: 1200, note: '아크릴 배지 느낌 · 그립톡/말씀태그/지비츠 인기' },
  { id: 'inkjet_matte', name: '잉크젯 프린터블 슈링클지', shrinkX: 44, shrinkY: 42, thicknessMm: 0.28, bgHex: '#FAF9F6', opacity: 0.94, bakeTempC: 150, costPerA4: 1600, note: '사진·일러스트 직접 인쇄 시 밝기 +35% 보정 필수(구우면 진해짐)' }
];

// 슈링클스 채색 도구별 실제 물리 발색 특성
export const SHRINKLES_MEDIA_TOOLS = [
  { id: 'posca_acrylic', name: '아크릴 마카 (POSCA)', preAlpha: 0.95, postSatBoost: 1.15, postDarken: 0.94, smudgeRisk: '낮음 (완전건조 3분 후 안 묻음)', allowedOnClear: true, lineWidth: 3.2, desc: '불투명·선명한 발색 · 겹쳐 칠하기 가능 · UV레진 호환 최상' },
  { id: 'colored_pencil', name: '유성 색연필 (프리즈마)', preAlpha: 0.56, postSatBoost: 1.85, postDarken: 0.78, smudgeRisk: '중간 (UV레진/바니시 마감 권장)', allowedOnClear: false, lineWidth: 4.5, desc: '사포면 전용 · 굽기 전 연하지만 구우면 2.2배 진하고 부드러워짐' },
  { id: 'oil_pastel', name: '몽환 오일파스텔 · 블렌딩', preAlpha: 0.72, postSatBoost: 1.45, postDarken: 0.85, smudgeRisk: '높음 (반드시 UV레진 도밍 필수)', allowedOnClear: false, lineWidth: 7.5, desc: '따뜻한 몽환 유화 느낌 · 사포면 부드러운 그라데이션 표현' },
  { id: 'perm_marker', name: '유성 네임펜 (라인·캘리)', preAlpha: 0.88, postSatBoost: 1.25, postDarken: 0.88, smudgeRisk: '낮음 (알코올 성분 주의: 레진 얇게 1차 코팅)', allowedOnClear: true, lineWidth: 2.2, desc: '선명한 테두리 선화·필사 캘리그래피 전용' }
];
