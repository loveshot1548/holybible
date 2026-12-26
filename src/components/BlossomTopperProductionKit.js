// src/components/BlossomTopperProductionKit.js
// Blossom Paper Topper Master Engineering Engine
// - 5 Cake/Purpose CoG & Cantilever Specs · 5-Layer Architecture · Structural/Bridge/CoG/Overlap QC
// - Cameo 4/5 Paper Cut Settings · 10-Sec Pre-Cut Checklist · Sandwiched Backplate Master SVG · TP_Master_Builder.jsx
import { getTopperPartBounds } from './BlossomTopperPaperEngine';

export const TOPPER_CAKE_SPECS = [
  {
    id: 'mini_dosirak',
    label: '도시락·미니 (10~12cm)',
    short: '미니',
    recW: [85, 105],
    recH: [60, 80],
    defaultW: 100,
    defaultH: 75,
    sticks: 1,
    stickInsertMm: 28,
    minOverlapMm: 25,
    note: '초경량 1~2레이어 권장 (두꺼운 2단 폼테이프 지양)'
  },
  {
    id: 'cake_1',
    label: '1호 케이크 (15cm)',
    short: '1호',
    recW: [120, 140],
    recH: [90, 110],
    defaultW: 130,
    defaultH: 100,
    sticks: 1,
    stickInsertMm: 38,
    minOverlapMm: 28,
    note: '가장 범용적 · 가로 135mm 초과 시 막대 2개(양발) 권장'
  },
  {
    id: 'cake_2_3',
    label: '2~3호 케이크 (18~21cm)',
    short: '2~3호',
    recW: [150, 180],
    recH: [110, 140],
    defaultW: 165,
    defaultH: 125,
    sticks: 2,
    stickInsertMm: 45,
    minOverlapMm: 30,
    note: '막대 2개 필수 (좌우 60~80mm 간격 · 회전/앞쏠림 방지)'
  },
  {
    id: 'travel_photo',
    label: '여행·야외 포토 (손잡이)',
    short: '여행',
    recW: [140, 170],
    recH: [110, 150],
    defaultW: 155,
    defaultH: 130,
    sticks: 1,
    stickInsertMm: 85,
    minOverlapMm: 32,
    note: '풍압 저항: 얇은 글씨 단독 컷 금지 · +3~5mm 통판 배경 필수'
  },
  {
    id: 'money_roll',
    label: '용돈·반전 토퍼 (비닐롤)',
    short: '용돈',
    recW: [150, 180],
    recH: [120, 150],
    defaultW: 165,
    defaultH: 135,
    sticks: 2,
    stickInsertMm: 45,
    minOverlapMm: 35,
    note: '지폐 롤 하중(30~50g) 지지: 350g+ 흑지 + 뒷면 보강대 필수'
  }
];

export const TOPPER_5_LAYERS = [
  { id: 'guide', code: '05_Assembly_Guide', label: '스틱 부착선 · 폼테이프 · 50mm', desc: '커팅 시 비활성화 (출력·조립 참고용)' },
  { id: 'accent', code: '04_Top_Accent', label: '포인트 파츠 (홀로그램·글리터)', desc: '03 위에 얹히는 최상단 컷팅층 (Z3)' },
  { id: 'main', code: '03_Main_Typo', label: '메인 문구 · 주 오브젝트', desc: '단일 연결 패스(Unite) 유지 (Z2)' },
  { id: 'mid', code: '02_Mid_Offset', label: '1차 배경 (+2.0 ~ +2.5mm)', desc: '가독성 확보 + 구조 강도 1차 보강 (Z1)' },
  { id: 'base', code: '01_Base_Silhouette', label: '통판 베이스 (+4.5 ~ +5.5mm)', desc: '미세 구멍 제거 · 스틱 은폐(샌드위치 마감)' }
];

export const CAMEO_PAPER_SETTINGS = [
  { id: 'mermaid', name: '머메이드지 / 탄트지', gsm: '220~300g', blade: '6~7', force: '25~28', speed: '4', pass: '2', flip: false, overcut: false, tip: '표면 엠보싱 · 가장 무난한 메인 지류' },
  { id: 'black350', name: '고평량 흑지 / 매직터치', gsm: '300~350g', blade: '7~8', force: '28~30', speed: '3', pass: '2', flip: false, overcut: true, tip: '섬유질 질김 · 반드시 2패스 + 오버컷 0.1mm' },
  { id: 'glitter', name: '글리터지 (반짝이지)', gsm: '250~300g', blade: '7~8', force: '30', speed: '3', pass: '2', flip: true, overcut: true, tip: '뒷면(하얀 면) 위로 좌우 반전 컷팅 · 전용 칼날 권장' },
  { id: 'hologram', name: '홀로그램 / 거울지', gsm: '250~300g', blade: '7', force: '28~30', speed: '3', pass: '2', flip: false, overcut: true, tip: 'PET 코팅층 들뜸 방지 · 오버컷 0.1mm ON' },
  { id: 'photo', name: '포토 인화지 (인물 토퍼)', gsm: '230~260g', blade: '5~6', force: '22~25', speed: '4', pass: '1~2', flip: false, overcut: false, tip: '잉크젯 출력 후 Print & Cut (등록 마크 필수)' }
];

export const TOPPER_WORKFLOW_6_STAGES = [
  { step: 1, title: '용도·케이크 호수 규격 & 무게중심(CoG)', hint: '스틱 1~2개 · 겹침 ≥25mm' },
  { step: 2, title: '타이포 윤곽선 & 한글 받침 연결(Unite)', hint: '최소 2.5mm 겹침' },
  { step: 3, title: '브릿지 강도 보강 (단일 ≥3mm / 다단 ≥1.8mm)', hint: '미세 구멍(<3mm) 삭제' },
  { step: 4, title: '다단 오프셋 (+2.2mm / +5.0mm Round)', hint: '둥근 모퉁이 필수' },
  { step: 5, title: '지류별 컷팅 세팅 & 글리터 좌우반전', hint: '오버컷 0.1mm · 2패스' },
  { step: 6, title: '뒷면 샌드위치 마감판 & 50mm 1:1 출력', hint: 'SVG 반응형 해제' }
];

// =====================================================================
// 1. 실시간 무게중심(CoG) · 스틱 겹침 · 브릿지 강도 · 10초 최종 검수 엔진
// =====================================================================
export function analyzeTopperEngineeringQC(doc, cakeSpecId = 'cake_1', opts = {}) {
  const { midOffsetMm = 2.5, baseOffsetMm = 5.0, hasBackplate = true, glitterFlipOn = false } = opts;
  const spec = TOPPER_CAKE_SPECS.find((s) => s.id === cakeSpecId) || TOPPER_CAKE_SPECS[1];
  const parts = (doc?.parts || []).filter((p) => !p.hidden);

  if (parts.length === 0) {
    return {
      spec,
      artBounds: { minX: 0, minY: 0, maxX: 0, maxY: 0, w: 0, h: 0 },
      cog: { x: (doc?.boardW || 210) / 2, y: (doc?.boardH || 297) / 2, shiftX: 0 },
      recommendedSticks: spec.sticks,
      stickOverlapMm: 0,
      hasGlitterPart: false,
      thinParts: [],
      checklist: [],
      score: 100
    };
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let sumWeight = 0, sumWX = 0, sumWY = 0;
  let hasGlitterPart = false;
  const thinParts = [];

  parts.forEach((p) => {
    const bb = getTopperPartBounds(p);
    if (bb.minX < minX) minX = bb.minX;
    if (bb.minY < minY) minY = bb.minY;
    if (bb.maxX > maxX) maxX = bb.maxX;
    if (bb.maxY > maxY) maxY = bb.maxY;

    const area = Math.max(10, bb.w * bb.h);
    const layerWeight = (p.layerIdx || 2) >= 3 ? 1.35 : 1.0;
    const w = area * layerWeight;
    const cx = (bb.minX + bb.maxX) / 2;
    const cy = (bb.minY + bb.maxY) / 2;
    sumWeight += w;
    sumWX += cx * w;
    sumWY += cy * w;

    if (/glitter|글리터|반짝/i.test(String(p.paperId || p.name || ''))) {
      hasGlitterPart = true;
    }

    const minDim = Math.min(bb.w, bb.h);
    const minReq = baseOffsetMm > 0 ? 1.8 : 3.0;
    if (p.kind === 'stroke' && (p.strokeWidth || 2) < minReq) {
      thinParts.push({ id: p.id, name: p.name || '선', widthMm: Number((p.strokeWidth || 2).toFixed(1)) });
    } else if (minDim > 0 && minDim < minReq) {
      thinParts.push({ id: p.id, name: p.name || '파츠', widthMm: Number(minDim.toFixed(1)) });
    }
  });

  const artW = Number(Math.max(0, maxX - minX).toFixed(1));
  const artH = Number(Math.max(0, maxY - minY).toFixed(1));
  const geoCx = (minX + maxX) / 2;
  const cogX = sumWeight > 0 ? sumWX / sumWeight : geoCx;
  const cogY = sumWeight > 0 ? sumWY / sumWeight : (minY + maxY) / 2;
  const shiftX = Number((cogX - geoCx).toFixed(1));

  const recommendedSticks = (artW > 135 || spec.sticks >= 2) ? 2 : 1;
  const stickOverlapMm = Number(Math.min(artH * 0.45, Math.max(25, spec.minOverlapMm)).toFixed(0));

  const checklist = [
    {
      id: 'bridge',
      label: baseOffsetMm > 0 ? '브릿지·획 최소 폭 (다단 ≥1.8mm)' : '브릿지·획 최소 폭 (단일 ≥3.0mm)',
      pass: thinParts.length === 0,
      detail: thinParts.length === 0 ? '통과' : `${thinParts.length}개 파츠 보강 필요`
    },
    {
      id: 'stick',
      label: `스틱 접합 길이 (≥${spec.minOverlapMm}mm · ${recommendedSticks}개 권장)`,
      pass: artH >= 40,
      detail: recommendedSticks === 2 ? '양발 60~80mm 간격' : `CoG ${shiftX >= 0 ? `+${shiftX}` : shiftX}mm 보정`
    },
    {
      id: 'glitter',
      label: '글리터지 뒷면 컷팅 좌우 반전(O)',
      pass: !hasGlitterPart || glitterFlipOn,
      detail: !hasGlitterPart ? '해당 없음' : glitterFlipOn ? '반전 ON' : '반전 체크 필요!'
    },
    {
      id: 'offset',
      label: '다단 오프셋 둥근 모퉁이 & 미세구멍 제거',
      pass: midOffsetMm >= 2.0 && baseOffsetMm >= 4.0,
      detail: `+${midOffsetMm}mm / +${baseOffsetMm}mm (Round)`
    },
    {
      id: 'backplate',
      label: '스틱 은폐용 뒷면 샌드위치 마감판',
      pass: Boolean(hasBackplate),
      detail: hasBackplate ? '샌드위치 압착 준비됨' : '단면 노출'
    }
  ];

  const passCount = checklist.filter((c) => c.pass).length;
  const score = Math.round((passCount / checklist.length) * 100);

  return {
    spec,
    artBounds: { minX, minY, maxX, maxY, w: artW, h: artH },
    cog: { x: Number(cogX.toFixed(1)), y: Number(cogY.toFixed(1)), shiftX },
    recommendedSticks,
    stickOverlapMm,
    hasGlitterPart,
    thinParts,
    checklist,
    score
  };
}

// =====================================================================
// 2. 토퍼 4-레이어(메인 / 1차배경 / 통판베이스 / 뒷면 반전 마감판) 1:1 마스터 SVG
// =====================================================================
export function buildTopper4LayerMasterSvg(doc, opts = {}) {
  const { midOffsetMm = 2.5, baseOffsetMm = 5.0, includeBackplate = true, glitterFlipMain = false } = opts;
  const w = Math.max(120, Number(doc.boardW) || 210);
  const h = Math.max(120, Number(doc.boardH) || 297);
  const parts = (doc.parts || []).filter((p) => !p.hidden);

  const renderPartSvg = (p, extraStroke = 0, fillOverride = null, strokeOverride = null) => {
    if (p.kind === 'poly' && p.points?.length >= 3) {
      const pts = p.points.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(' ');
      return `<polygon points="${pts}" fill="${fillOverride ?? p.color}" stroke="${strokeOverride ?? (extraStroke > 0 ? fillOverride : 'none')}" stroke-width="${(extraStroke * 2).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round" />`;
    }
    if (p.kind === 'stroke' && p.points?.length >= 2) {
      const pts = p.points.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(' ');
      return `<polyline points="${pts}" fill="none" stroke="${strokeOverride ?? p.color}" stroke-width="${((p.strokeWidth || 2.5) + extraStroke * 2).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round" />`;
    }
    if (p.kind === 'text') {
      const fs = Number(p.fontSize || p.fontSizeMm) || 18;
      return `<text x="${(p.x || 0).toFixed(2)}" y="${(p.y || 0).toFixed(2)}" font-size="${fs}" font-weight="900" text-anchor="middle" dominant-baseline="central" fill="${fillOverride ?? p.color}" stroke="${strokeOverride ?? (extraStroke > 0 ? fillOverride : 'none')}" stroke-width="${(extraStroke * 2).toFixed(2)}" stroke-linejoin="round" paint-order="stroke">${String(p.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
    }
    if (p.kind === 'image' && p.dataUrl) {
      const iw = Number(p.w) || 80;
      const ih = Number(p.h) || 80;
      const ix = (Number(p.x) || 105) - iw / 2;
      const iy = (Number(p.y) || 110) - ih / 2;
      if (extraStroke > 0) {
        return `<rect x="${(ix - extraStroke).toFixed(2)}" y="${(iy - extraStroke).toFixed(2)}" width="${(iw + extraStroke * 2).toFixed(2)}" height="${(ih + extraStroke * 2).toFixed(2)}" rx="4" fill="${fillOverride ?? '#FDE68A'}" stroke="${strokeOverride ?? fillOverride ?? '#FDE68A'}" stroke-width="0.4" />`;
      }
      return `<image href="${p.dataUrl}" x="${ix.toFixed(2)}" y="${iy.toFixed(2)}" width="${iw.toFixed(2)}" height="${ih.toFixed(2)}" preserveAspectRatio="xMidYMid meet" />`;
    }
    return '';
  };

  const mainGroup = parts.map((p) => renderPartSvg(p, 0)).join('\n    ');
  const midGroup = midOffsetMm > 0 ? parts.map((p) => renderPartSvg(p, midOffsetMm, '#FFFFFF', '#FFFFFF')).join('\n    ') : '';
  const baseGroup = baseOffsetMm > 0 ? parts.map((p) => renderPartSvg(p, baseOffsetMm, '#FDE68A', '#FDE68A')).join('\n    ') : '';

  const gap = 20;
  const cols = includeBackplate ? 4 : 3;
  const totalW = w * cols + gap * (cols - 1);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${h}mm" viewBox="0 0 ${totalW} ${h}">
  <g id="03_Main_Typo" transform="${glitterFlipMain ? `translate(${w},0) scale(-1,1)` : ''}">
    <rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="#CBD5E1" stroke-width="0.3" />
    <text x="10" y="12" font-size="4.2" font-weight="bold" fill="#0F172A">Layer 1: 메인 타이포 (0mm)${glitterFlipMain ? ' [글리터 반전]' : ''}</text>
    ${mainGroup}
  </g>
  <g id="02_Mid_Offset" transform="translate(${w + gap},0)">
    <rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="#CBD5E1" stroke-width="0.3" />
    <text x="10" y="12" font-size="4.2" font-weight="bold" fill="#0F172A">Layer 2: 1차 배경 (+${midOffsetMm}mm Round)</text>
    ${midGroup}
  </g>
  <g id="01_Base_Silhouette" transform="translate(${(w + gap) * 2},0)">
    <rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="#CBD5E1" stroke-width="0.3" />
    <text x="10" y="12" font-size="4.2" font-weight="bold" fill="#0F172A">Layer 3: 통판 베이스 (+${baseOffsetMm}mm Round)</text>
    ${baseGroup}
  </g>
  ${includeBackplate ? `<g id="01B_Backplate_Mirrored" transform="translate(${(w + gap) * 3},0)">
    <rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="#CBD5E1" stroke-width="0.3" />
    <text x="10" y="12" font-size="4.2" font-weight="bold" fill="#0F172A">Layer 4: 뒷면 스틱 마감판 (좌우 반전 · 샌드위치용)</text>
    <g transform="translate(${w},0) scale(-1,1)">
      ${baseGroup}
    </g>
  </g>` : ''}
  <g id="05_Assembly_Guide">
    <polyline points="12,${h - 62} 12,${h - 12} 62,${h - 12}" fill="none" stroke="#0F172A" stroke-width="0.6" />
    <text x="16" y="${h - 16}" font-size="3.4" font-family="sans-serif" fill="#334155">50mm × 50mm 실측 검수 바 (실제 크기 100% · SVG 반응형 해제)</text>
  </g>
</svg>`;
}

// =====================================================================
// 3. Adobe Illustrator 원클릭 토퍼 생산 스크립트 (TP_Master_Builder.jsx)
// =====================================================================
export function buildTopperMasterBuilderJsx(opts = {}) {
  const { midOffsetMm = 2.5, baseOffsetMm = 5.0, includeBackplate = true, glitterFlipMain = false } = opts;
  return `#target illustrator

// TP_Master_Builder.jsx — Blossom Paper Topper Multi-Offset + Sandwiched Backplate + Cut Sheet Builder
(function () {
    if (app.documents.length === 0 || app.activeDocument.selection.length === 0) {
        alert("메인 토퍼 도안(합치기 완료된 패스)을 먼저 선택해 주세요.");
        return;
    }

    var dlg = new Window("dialog", "페이퍼 토퍼 다단 오프셋 & 커팅 분리 생성기");
    dlg.orientation = "column";
    dlg.alignChildren = ["fill", "top"];

    var p1 = dlg.add("panel", undefined, "1. 다단 오프셋 수치 (mm, 둥근 모퉁이 자동 적용)");
    p1.orientation = "column";
    p1.alignChildren = ["left", "center"];

    var r1 = p1.add("group");
    r1.add("statictext", undefined, "1차 배경 오프셋 (Mid):");
    var inpOff1 = r1.add("edittext", undefined, "${midOffsetMm}");
    inpOff1.characters = 5;
    r1.add("statictext", undefined, "mm");

    var r2 = p1.add("group");
    r2.add("statictext", undefined, "2차 통판 베이스 (Base):");
    var inpOff2 = r2.add("edittext", undefined, "${baseOffsetMm}");
    inpOff2.characters = 5;
    r2.add("statictext", undefined, "mm  (0 입력 시 2단 토퍼)");

    var p2 = dlg.add("panel", undefined, "2. 커팅기 시트 분리 옵션");
    p2.orientation = "column";
    p2.alignChildren = ["left", "center"];
    var chkBackPlate = p2.add("checkbox", undefined, "스틱 은폐용 뒷면 마감판(좌우 반전) 1장 추가 생성");
    chkBackPlate.value = ${includeBackplate ? 'true' : 'false'};
    var chkGlitterFlip = p2.add("checkbox", undefined, "최상단 메인 레이어 좌우 반전 (글리터지 뒷면 컷팅용)");
    chkGlitterFlip.value = ${glitterFlipMain ? 'true' : 'false'};

    var btns = dlg.add("group");
    btns.alignment = "right";
    btns.add("button", undefined, "취소", { name: "cancel" });
    btns.add("button", undefined, "원큐 생성", { name: "ok" });

    if (dlg.show() !== 1) return;

    var doc = app.activeDocument;
    var MM = 72.0 / 25.4;
    var off1 = parseFloat(inpOff1.text) || 0;
    var off2 = parseFloat(inpOff2.text) || 0;

    var origSel = doc.selection;
    var srcGroup = doc.activeLayer.groupItems.add();
    for (var i = origSel.length - 1; i >= 0; i--) {
        origSel[i].move(srcGroup, ElementPlacement.PLACEATBEGINNING);
    }

    var cutLayer;
    try { cutLayer = doc.layers.getByName("TP_Cut_Sheets"); cutLayer.locked = false; cutLayer.visible = true; }
    catch (e) { cutLayer = doc.layers.add(); cutLayer.name = "TP_Cut_Sheets"; }

    var abRect = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var cursorX = abRect[2] + (30 * MM);
    var cursorY = abRect[1];
    var GAP = 15 * MM;
    var mirrorMat = app.getScaleMatrix(-100, 100);

    function createCutLayerItem(labelText, offsetMM, doMirror) {
        var lbl = cutLayer.textFrames.add();
        lbl.contents = labelText;
        lbl.textRange.characterAttributes.size = 9;
        lbl.position = [cursorX, cursorY];

        var dup = srcGroup.duplicate(cutLayer, ElementPlacement.PLACEATEND);
        if (doMirror) dup.transform(mirrorMat, true, false, false, false, 0, Transformation.CENTER);

        var b = dup.geometricBounds;
        dup.translate(cursorX - b[0], (cursorY - (7 * MM)) - b[1]);

        if (offsetMM > 0) {
            var offPt = offsetMM * MM;
            var xml = '<LiveEffect name="Adobe Offset Path"><Dict data="I jntp 2 R mlim 4 R ofst ' + offPt.toFixed(4) + ' "/></LiveEffect>';
            dup.applyEffect(xml);
            doc.selection = null;
            dup.selected = true;
            app.executeMenuCommand("expandStyle");
            app.executeMenuCommand("Live Pathfinder Add");
            app.executeMenuCommand("expandStyle");
            doc.selection = null;
        }

        var finalB = cutLayer.pageItems[cutLayer.pageItems.length - 1].geometricBounds;
        var h = finalB[1] - finalB[3];
        cursorY -= (h + GAP + (10 * MM));
    }

    createCutLayerItem("[Layer 1] 메인 타이포 (0mm)" + (chkGlitterFlip.value ? " - 글리터지 반전됨" : ""), 0, chkGlitterFlip.value);
    if (off1 > 0) createCutLayerItem("[Layer 2] 1차 배경 (+" + off1 + "mm)", off1, false);
    var baseOffset = (off2 > 0) ? off2 : off1;
    if (off2 > 0) createCutLayerItem("[Layer 3] 최하단 통판 베이스 (+" + off2 + "mm)", off2, false);
    if (chkBackPlate.value && baseOffset > 0) createCutLayerItem("[Layer 4] 뒷면 스틱 마감판 (+" + baseOffset + "mm / 좌우 반전)", baseOffset, true);

    alert("토퍼 다단 커팅 시트 생성 완료!\\n'TP_Cut_Sheets' 레이어를 확인 후 SVG(반응형 해제) 또는 DXF로 내보내세요.");
})();
`;
}
