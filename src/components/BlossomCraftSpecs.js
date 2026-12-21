// src/components/BlossomCraftSpecs.js
// 블라썸토퍼 아틀리에 Pro v8.0 — 딥리서치 기반 5대 공방 실전 설계·제조 엔지니어링 스펙 엔진
// - 글라스아트: 납선 규격(2~9mm) · 중첩 여유율(+15%) · 필름 A4 소요 장수 · 최소 곡률 체크
// - 토퍼: 실루엣 카메오 지류별 커팅 세팅(날깊이/강도/속도/패스) · 폼테이프 Z-단차 · 막대 삽입/무게중심
// - 슈링클스: 42% 선형 수축 · 0.3mm→2.1mm 7배 두께 팽창 · 타공 지름 오링 호환 검증 · UV레진 도밍량(g)
// - 제스모나이트: AC100 공식 2.5:1 · 습식밀도 1.845g/cm³ 도면 실측 부피 역산 · 피그먼트 2% 상한 · 사포 공정
// - 발포세라믹: 친환경 파우더:물(100:38) · 발포 팽창(+18%) 몰드 충전 한계(80%) · 최소 벽두께 6mm 검증

export const GLASS_LEADLINE_SPECS = [
  { mm: 2.0, label: '2.0mm (초미세 디테일)', minRadiusMm: 5, usage: '인물 눈·꽃잎·미니 썬캐처' },
  { mm: 3.0, label: '3.0mm (공방 표준)', minRadiusMm: 8, usage: '아치 프레임·원데이 클래스 기본' },
  { mm: 4.5, label: '4.5mm (외곽·중형)', minRadiusMm: 12, usage: '외곽 프레임·창문 행잉' },
  { mm: 6.0, label: '6.0mm (대형 보강)', minRadiusMm: 18, usage: '거울 테두리·대형 패널' },
  { mm: 9.0, label: '9.0mm (헤비 프레임)', minRadiusMm: 26, usage: '스탠드 외곽 테두리' }
];

export const SILHOUETTE_CUT_PRESETS = [
  { id: 'paper_mermaid_350', name: '머메이드지 350g (베이스)', blade: 7, force: 33, speed: 2, passes: 2, overcut: true },
  { id: 'paper_mermaid_210', name: '머메이드/탄트 210g', blade: 4, force: 28, speed: 4, passes: 1, overcut: true },
  { id: 'paper_foil_champagne', name: '미러 호일지 280g', blade: 5, force: 30, speed: 3, passes: 2, overcut: true },
  { id: 'paper_glitter', name: '논셰드 글리터지 300g', blade: 7, force: 33, speed: 2, passes: 2, overcut: true },
  { id: 'paper_stardream', name: '스타드림/마제스틱 285g', blade: 5, force: 30, speed: 3, passes: 2, overcut: true },
  { id: 'paper_vellum', name: '벨럼 트레이싱 180g', blade: 3, force: 22, speed: 4, passes: 1, overcut: false },
  { id: 'paper_kraft', name: '크라프트지 300g', blade: 6, force: 31, speed: 3, passes: 2, overcut: true }
];

export function computeCraftEngineeringReport(project, categoryId, materialSummary) {
  if (!project || !materialSummary) return null;
  const cm = project.craftMeta || {};
  const steps = project.steps || [];
  const artW = Number(materialSummary.artW) || 0;
  const artH = Number(materialSummary.artH) || 0;
  const areaCm2 = Number(materialSummary.totalAreaCm2) || 0;
  const totalZmm = Number(steps.reduce((s, st) => s + (Number(st.thicknessMm) || 1.8), 0).toFixed(1));

  // 1. 글라스아트 엔지니어링 리포트
  if (categoryId === 'glass_art') {
    const leadMm = Number(cm.leadlineMm) || 3.0;
    const leadSpec = GLASS_LEADLINE_SPECS.find((l) => l.mm === leadMm) || GLASS_LEADLINE_SPECS[1];
    const baseCm = Number(materialSummary.leadlineCm) || 0;
    const withOverlapCm = Number((baseCm * 1.15).toFixed(1)); // 접합·꺾임 여유율 15%
    const a4Sheets = Math.max(1, Math.ceil((areaCm2 * 1.2) / 623));
    return {
      title: '글라스아트 정밀 설계 스펙',
      badge: `납선 ${leadMm}mm · Z두께 ${totalZmm}mm`,
      metrics: [
        { label: '납선 실측 (+15% 여유)', value: `${withOverlapCm} cm (순수 ${baseCm}cm)` },
        { label: '최소 꺾임 반경', value: `R ${leadSpec.minRadiusMm} mm 이상 권장` },
        { label: 'A4 글라스 필름 소요', value: `약 ${a4Sheets}장 (${areaCm2} cm²)` },
        { label: '적용 용도', value: leadSpec.usage }
      ],
      warnings: baseCm > 0 && artW > 0 && artW < leadSpec.minRadiusMm * 2.5
        ? [`도안 폭(${artW}mm) 대비 ${leadMm}mm 납선이 굵을 수 있습니다. 2.0mm 납선을 권장합니다.`]
        : [],
      checklist: [
        '유리판 알코올 탈지 → 도안 종이 하단 고정(마스킹 테이프)',
        '필름은 납선 중심선까지 1~2mm 여유 재단 후 헤라로 기포 제거',
        `${leadMm}mm 납선 교차점은 45° 사선 커팅 후 본폴더(압착기)로 밀착 마감`
      ]
    };
  }

  // 2. 토퍼 / 생일토퍼 / 기념일토퍼 품목별 차별화 엔지니어링 리포트
  if (['topper', 'birthday_topper', 'anniversary_topper'].includes(categoryId)) {
    const foamMm = Number(cm.foamTapeMm) || 1.5;
    const stickMm = Number(cm.stickLengthMm) || (categoryId === 'topper' ? 120 : 150);
    const layerCount = steps.length;
    const totalHeightMm = Number((layerCount * 0.45 + Math.max(0, layerCount - 1) * foamMm).toFixed(1));
    const stickOverlapMm = Math.round(Math.min(45, Math.max(18, artH * 0.32)));
    const warnings = [];
    if (categoryId === 'birthday_topper') {
      const cakeFit = artW <= 110 ? '도시락 케이크(10cm)' : artW <= 155 ? '1호 케이크(15cm)' : artW <= 185 ? '2호 케이크(18cm)' : '3호 이상 대형';
      if (artW > 185) warnings.push(`가로 폭 ${artW}mm: 일반 1~2호 케이크보다 넓습니다. 케이크 호수를 확인하세요.`);
      if (layerCount >= 4 && foamMm >= 2.0) warnings.push(`총 두께 ${totalHeightMm}mm: 아크릴 막대 2개 지지 권장`);
      return {
        title: '생일토퍼 · 호일·글리터 커팅 스펙',
        badge: `${cakeFit} 맞춤 · ${layerCount}단 (${totalHeightMm}mm)`,
        metrics: [
          { label: '권장 케이크 호수', value: `${cakeFit} (폭 ${artW || 140}mm)` },
          { label: '적층 두께 / 케이크 픽', value: `${totalHeightMm}mm · 픽 ${stickMm}mm (삽입 ${stickOverlapMm}mm)` },
          { label: '미러 호일 280g 세팅', value: '날 5 · 강도 30 · 속도 3 · 2패스' },
          { label: '글리터지 300g 세팅', value: '날 7 · 강도 33 · 속도 2 · 2패스(뒷면컷)' }
        ],
        warnings,
        checklist: [
          '글리터/미러 호일은 뒷면 커팅(좌우 반전) 시 칼날 마모와 표면 스크래치를 줄일 수 있습니다.',
          '왕관·숫자 등 상단 무게가 실리는 디자인은 350g 베이스 받침층(+5mm)으로 보강하세요.',
          `식품 접촉용 투명 아크릴 막대(${stickMm}mm)를 하단 ${stickOverlapMm}mm 깊이에 고정합니다.`
        ]
      };
    }
    if (categoryId === 'anniversary_topper') {
      if (artW > 185) warnings.push(`가로 폭 ${artW}mm: 2단 웨딩 케이크나 포토테이블 용도로 확인하세요.`);
      return {
        title: '기념일·웨딩 · 펄지·벨럼 정밀 스펙',
        badge: `펄·벨럼 ${layerCount}단 · 총 ${totalHeightMm}mm`,
        metrics: [
          { label: '적층 총 두께 (단차)', value: `${totalHeightMm} mm (폼테이프 ${foamMm}mm)` },
          { label: '벨럼 180g 추천 세팅', value: '날 3 · 강도 22 · 속도 4 · 1패스' },
          { label: '스타드림 285g 추천 세팅', value: '날 5 · 강도 30 · 속도 3 · 2패스' },
          { label: '막대 삽입 권장 깊이', value: `${stickOverlapMm} mm (투명 아크릴 ${stickMm}mm)` }
        ],
        warnings,
        checklist: [
          '반투명 벨럼지(180g)는 접착제가 비치므로 펄지 프레임 겹침 부위에만 점 접착하세요.',
          '가는 세리프 영문 필기체는 최소 선폭 1.8mm 이상 확보해야 뜯김이 없습니다.',
          '오버컷(Overcut) ON + 저속(속도 2~3) 설정으로 보태니컬 잎 곡선을 깔끔하게 컷팅합니다.'
        ]
      };
    }
    if (artW > 185) warnings.push(`가로 폭 ${artW}mm: 일반 1호 케이크(150mm)보다 넓습니다. 2~3호 케이크용으로 확인하세요.`);
    if (layerCount >= 4 && foamMm >= 2.0) warnings.push(`총 두께 ${totalHeightMm}mm: 아크릴 막대 2개 지지 또는 350g 백킹 보강 권장`);
    return {
      title: '페이퍼 토퍼 · 실루엣 커팅 설계 스펙',
      badge: `${layerCount}단 적층 · 총 ${totalHeightMm}mm`,
      metrics: [
        { label: '적층 총 두께 (폼테이프 포함)', value: `${totalHeightMm} mm (단차 ${foamMm}mm)` },
        { label: '막대 삽입 권장 깊이', value: `${stickOverlapMm} mm (막대 ${stickMm}mm)` },
        { label: '350g 베이스 커팅 추천', value: '날 7 · 강도 33 · 속도 2 · 2패스' },
        { label: '210g 일반지 추천', value: '날 4 · 강도 28 · 속도 4 · 1패스' }
      ],
      warnings,
      checklist: [
        '독립된 한글 자모(ㅇ, ㅎ 점 등)는 오프셋(+3mm) 받침층으로 연결(Weld) 확인',
        '실루엣 커팅 시 선분 오버컷(Overcut) ON 설정으로 예각 뜯김 방지',
        `아크릴/대나무 막대는 무게중심(하단 ${stickOverlapMm}mm)에 글루건/양면테이프 고정`
      ]
    };
  }

  // 3. 슈링클스 엔지니어링 리포트
  if (categoryId === 'shrinkles') {
    const shrinkPct = Number(cm.shrinkPct) || 42;
    const ratio = shrinkPct / 100;
    const postW = Number((artW * ratio).toFixed(1));
    const postH = Number((artH * ratio).toFixed(1));
    const postAreaCm2 = Number((areaCm2 * ratio * ratio).toFixed(2));
    const postThickMm = Number((0.3 / (ratio * ratio)).toFixed(2)); // 부피 보존 근사 (~1.7~2.1mm)
    const punchPreMm = Number(cm.punchMm) || 6;
    const punchPostMm = Number((punchPreMm * ratio).toFixed(2));
    const uvResinG = Number(Math.max(0.2, postAreaCm2 * 0.14).toFixed(2));
    const warnings = [...(materialSummary.punchWarnings || [])];
    if (punchPostMm < 1.8) {
      warnings.push(`펀치 ${punchPreMm}mm → 구운 후 ${punchPostMm}mm로 좁아 O링(0.8~1mm) 통과가 어렵습니다. 6mm 펀치 권장!`);
    }
    return {
      title: '슈링클스 열수축 · 타공 · UV레진 설계 스펙',
      badge: `수축 ${shrinkPct}% · 구운후 두께 약 ${postThickMm}mm`,
      metrics: [
        { label: '구운 후 완성 실측', value: `${postW} × ${postH} mm (두께 ~${postThickMm}mm)` },
        { label: '타공 구멍 수축 검증', value: `Ø${punchPreMm}mm → 구운 후 Ø${punchPostMm}mm` },
        { label: 'UV 레진 도밍 소요량', value: cm.uvResin !== false ? `약 ${uvResinG} g (단면 기준)` : '미적용' },
        { label: '발색 보정 팁', value: '수축 후 채도 ~1.45배 진해짐 (연하게 채색)' }
      ],
      warnings,
      checklist: [
        `열풍기/오븐(150~160°C) 굽기 전 반드시 Ø${Math.max(5, punchPreMm)}mm 타공 완료`,
        '수축 직후 뜨거울 때 투명 아크릴 판으로 5초간 평탄 압착',
        '색연필 번짐 방지용 픽사티브/바니시 건조 후 UV 레진 2~3분 경화'
      ]
    };
  }

  // 4. 제스모나이트 AC100 엔지니어링 리포트 (공식 습식 밀도 1.845 g/cm³ 기반 도면 면적 역산!)
  if (categoryId === 'jesmonite') {
    const wallMm = Math.max(4, Number(cm.wallMm) || 9);
    const heightMm = Math.max(6, Number(cm.heightMm) || 18);
    // 실제 그린 도면 면적(cm²) 기반 부피 추정 (바닥 7mm + 테두리 벽)
    const baseVolCm3 = areaCm2 * (Math.min(heightMm, 8) / 10);
    const rimPerimeterCm = Math.sqrt(Math.max(1, areaCm2)) * 4;
    const rimVolCm3 = rimPerimeterCm * (wallMm / 10) * (Math.max(0, heightMm - 8) / 10);
    const autoCalcG = areaCm2 > 1 ? Math.round((baseVolCm3 + rimVolCm3) * 1.845 * 1.08) : 0; // +8% 컵 잔량 여유
    const totalG = Math.max(20, Number(cm.totalWeightG) || autoCalcG || 210);
    const basePowderG = Math.round((totalG * 2.5) / 3.5);
    const liquidG = totalG - basePowderG;
    const pigmentPct = Math.min(2.0, Math.max(0, Number(cm.pigmentPct) || 1.5));
    const pigmentG = Number(((totalG * pigmentPct) / 100).toFixed(1));
    const chipG = Math.round((totalG * (Number(cm.chipRatioPct) || 20)) / 100);
    const warnings = [];
    if (wallMm < 6) warnings.push(`벽 두께 ${wallMm}mm는 탈형 시 파손 위험이 있습니다. 최소 7~9mm 이상 설계하세요.`);
    if ((Number(cm.pigmentPct) || 0) > 2.0) warnings.push('AC100 공식 피그먼트 상한(2.0%) 초과! 경화 불량 위험이 있습니다.');
    return {
      title: '제스모나이트 AC100 몰드·배합 설계 스펙',
      badge: `2.5:1 공식배합 · 습식밀도 1.845 g/cm³`,
      autoCalcG,
      metrics: [
        { label: '도면 실측 추정 중량 (+8% 여유)', value: autoCalcG > 0 ? `약 ${autoCalcG} g` : '도면을 그리면 자동 계산' },
        { label: 'AC100 베이스 / 리퀴드', value: `파우더 ${basePowderG}g : 리퀴드 ${liquidG}g` },
        { label: '피그먼트 (최대 2%) / 테라조칩', value: `안료 ${pigmentG}g · 칩 ${chipG}g` },
        { label: '초기 경화 / 탈형 (18°C)', value: '15~20분 초기경화 · 30분 탈형' }
      ],
      warnings,
      checklist: [
        '리퀴드에 피그먼트 선배합 → 파우더 2~3회 나눠 기포 최소화 교반',
        '몰드 주입 후 바닥 톡톡 두드려 표면 기포 제거 (실리콘 벽두께 5mm↑)',
        '완전 건조 후 습식 샌딩(180 → 400 → 800 → 1200방) → 전용 실러 2회 코팅'
      ]
    };
  }

  // 5. 발포세라믹 엔지니어링 리포트 (친환경 파우더:물 100:38 + 발포 팽창 자동 역산)
  const wallMm = Math.max(4, Number(cm.wallMm) || 10);
  const heightMm = Math.max(8, Number(cm.heightMm) || 24);
  const foamExpandPct = Number(cm.foamExpandPct) || 18;
  const fillLimitPct = Math.round(100 / (1 + foamExpandPct / 100));
  const autoCalcG = areaCm2 > 1 ? Math.round(Math.max(40, (areaCm2 * (heightMm / 10) * 0.92) / (1 + foamExpandPct / 100))) : 0;
  const powderG = Math.max(30, Number(cm.totalWeightG) || autoCalcG || 190);
  const waterG = Math.round(powderG * 0.38); // 천연 발포세라믹 표준 100:38
  const warnings = [];
  if (wallMm < 8) warnings.push(`발포세라믹 기공 특성상 벽 두께 ${wallMm}mm는 깨질 수 있습니다. 최소 8~10mm 이상 권장!`);
  return {
    title: '발포세라믹 성형 · 발포팽창 설계 스펙',
    badge: `100:38 배합 · 발포 +${foamExpandPct}% (충전 ${fillLimitPct}%)`,
    autoCalcG,
    metrics: [
      { label: '도면 실측 추천 파우더', value: autoCalcG > 0 ? `약 ${autoCalcG} g` : '도면을 그리면 자동 역산' },
      { label: '파우더 : 물 (100:38 표준)', value: `파우더 ${powderG}g : 물 ${waterG}g` },
      { label: '발포 팽창 반영 충전 한계', value: `몰드 높이의 ${fillLimitPct}% 이하 주입` },
      { label: '구조 안전 벽 두께', value: `${wallMm} mm (최소 8mm / 권장 10mm)` }
    ],
    warnings,
    checklist: [
      '기공 텍스처를 고르게 유지하려면 고속 거품기 대신 주걱으로 부드러운 8자 교반',
      `발포 시 약 +${foamExpandPct}% 부풀어 오르므로 몰드 상단 ${100 - fillLimitPct}% 여유 확보`,
      '완전 건조 후 모서리만 400방 가볍게 정리 → 무광/유광 친환경 바니시 2회 도포'
    ]
  };
}
