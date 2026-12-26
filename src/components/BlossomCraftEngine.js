// src/components/BlossomCraftEngine.js
// 블라썸토퍼 아틀리에 Pro v5.0 — 클린 백지 시작 · 프로 스케치(연필/만년필/마카/수채화 + 손떨림 보정) · 올가미 · 실시간 미러 대칭 · 채우기 · 지우개 · 20종 순수 수학 도형 · Illustrator/Silhouette/Photoshop 호환
import React, { useMemo, useRef, useState } from 'react';
import { LINE_ROLE_META } from './BlossomPrintStudio';
import { BLOSSOM_FONT_CATALOG, ensureBlossomFontsLoaded } from '../utils/BlossomFontRegistry';

export const BLOSSOM_ALLOWED_USERS = ['오영화', '정신동', '모하나'];

export const CRAFT_CATEGORIES = [
  { id: 'glass_art', label: '글라스아트', code: 'GLASS ART', workflow: 'glass', defaultMaterial: 'glass_marble', defaultBoard: { w: 180, h: 180 }, subtitle: '종이 위 덧대기 · 반투명 유리 빛 반짝임 실사 프리뷰 · 납선 길이 자동 산출' },
  { id: 'topper', label: '토퍼', code: 'TOPPER', workflow: 'topper', defaultMaterial: 'paper_mermaid_350', defaultBoard: { w: 200, h: 150 }, subtitle: '층층이 페이퍼크래프트 · 일반/특수지 18종 · 실루엣 오프셋 · 폼테이프 단차' },
  { id: 'birthday_topper', label: '생일토퍼', code: 'BIRTHDAY', workflow: 'topper', defaultMaterial: 'paper_foil_champagne', defaultBoard: { w: 200, h: 150 }, subtitle: '생일 맞춤 페이퍼크래프트 · 호일/글리터 지류 · 파트 번호 조립도' },
  { id: 'anniversary_topper', label: '기념일토퍼', code: 'ANNIVERSARY', workflow: 'topper', defaultMaterial: 'paper_stardream', defaultBoard: { w: 200, h: 150 }, subtitle: '웨딩·백일·기념일 다층 토퍼 · 벨럼 트레이싱 & 펄지 페이퍼크래프트' },
  { id: 'shrinkles', label: '슈링클스', code: 'SHRINKLES', workflow: 'shrinkles', defaultMaterial: 'shrink_semi_white', defaultBoard: { w: 148, h: 210 }, subtitle: '종이 위 덧대기 · 42% 수축 전/후 시뮬레이션 · 타공 지름 검증 · UV레진 도밍' },
  { id: 'jesmonite', label: '제스모나이트', code: 'JESMONITE', workflow: 'object', defaultMaterial: 'jesmonite_terrazzo', defaultBoard: { w: 200, h: 150 }, subtitle: '실리콘 몰드 평면·단면 · 테라조/마블 배색 · AC100 2.5:1 배합 계산' },
  { id: 'foaming_ceramic', label: '발포세라믹', code: 'CERAMIC', workflow: 'object', defaultMaterial: 'ceramic_porous', defaultBoard: { w: 180, h: 180 }, subtitle: '유기적 오브제 성형 · 무광/유광 유약 · 발포 텍스처 & 단면 규격' }
];

export function getCraftCategoryMeta(categoryId) {
  return CRAFT_CATEGORIES.find((c) => c.id === categoryId) || CRAFT_CATEGORIES[0];
}

export const BOARD_SIZE_PRESETS = [
  { id: 'a4_p', label: 'A4 세로 (210 × 297 mm)', w: 210, h: 297 },
  { id: 'a4_l', label: 'A4 가로 (297 × 210 mm)', w: 297, h: 210 },
  { id: 'a5_p', label: 'A5 세로 (148 × 210 mm)', w: 148, h: 210 },
  { id: 'a5_l', label: 'A5 가로 (210 × 148 mm)', w: 210, h: 148 },
  { id: 'a3_l', label: 'A3 가로 (420 × 297 mm)', w: 420, h: 297 },
  { id: 'sq180', label: '정사각 (180 × 180 mm)', w: 180, h: 180 },
  { id: 'std200', label: '토퍼 표준 (200 × 150 mm)', w: 200, h: 150 },
  { id: 'photo59', label: '미니/포토카드 (59 × 89 mm)', w: 59, h: 89 }
];

export const SKETCH_BRUSHES = [
  { id: 'calligraphy', label: '정밀 벡터선', desc: '균일하고 매끈한 일러스트·커팅 외곽 패스', defaultWidth: 1.4, opacity: 1.0 },
  { id: 'marker', label: '납선 · 테두리', desc: '글라스아트 납선 및 굵은 도안 외곽선', defaultWidth: 2.6, opacity: 0.96 },
  { id: 'pencil', label: '밑그림 보조선', desc: '가벼운 도안 스케치·배치 가이드 라인', defaultWidth: 0.9, opacity: 0.78 },
  { id: 'watercolor', label: '리본 · 하이라이트', desc: '반투명 포인트 채색 및 두께 강조선', defaultWidth: 4.5, opacity: 0.48 }
];

export const MIRROR_MODES = [
  { id: 'none', label: '대칭 OFF' },
  { id: 'vertical', label: '좌우 대칭' },
  { id: 'horizontal', label: '상하 대칭' },
  { id: 'quad', label: '4방 대칭' }
];

export const WORKFLOW_MATERIALS = {
  glass: [
    { id: 'glass_marble', group: '유리 필름', label: '마블 글라스 시트지', gsm: '0.15mm', finish: '반투명 마블', defaultOpacity: 0.76, thicknessMm: 1.4 },
    { id: 'glass_cathedral', group: '유리 필름', label: '캐시드럴 투명 셀로판', gsm: '0.12mm', finish: '고투광 프리즘', defaultOpacity: 0.64, thicknessMm: 1.2 },
    { id: 'glass_water', group: '유리 필름', label: '워터글라스 (물결 요철)', gsm: '0.18mm', finish: '물결 굴절', defaultOpacity: 0.72, thicknessMm: 1.6 },
    { id: 'glass_opal', group: '유리 필름', label: '프로스트 · 오팔 유리', gsm: '0.16mm', finish: '밀키 확산광', defaultOpacity: 0.85, thicknessMm: 1.5 },
    { id: 'leadline', group: '금속 납선', label: '납선 (리드라인 2~4.5mm)', gsm: '금속', finish: '입체 메탈릭', defaultOpacity: 0.99, thicknessMm: 2.2 }
  ],
  topper: [
    { id: 'paper_mermaid_350', group: '일반지', label: '머메이드지 350g (베이스)', gsm: '350g', finish: '잔물결 매트', defaultOpacity: 1.0, thicknessMm: 2.4 },
    { id: 'paper_mermaid_210', group: '일반지', label: '머메이드지 210g (일반)', gsm: '210g', finish: '잔물결 매트', defaultOpacity: 1.0, thicknessMm: 1.6 },
    { id: 'paper_rendezvous', group: '일반지', label: '랑데뷰 울트라화이트 240g', gsm: '240g', finish: '코튼 소프트', defaultOpacity: 1.0, thicknessMm: 1.8 },
    { id: 'paper_tant', group: '일반지', label: '탄트지 엠보 200g', gsm: '200g', finish: '패브릭 엠보', defaultOpacity: 1.0, thicknessMm: 1.6 },
    { id: 'paper_kraft', group: '일반지', label: '내추럴 크라프트지 300g', gsm: '300g', finish: '빈티지 섬유', defaultOpacity: 1.0, thicknessMm: 2.2 },
    { id: 'paper_snow', group: '일반지', label: '스노우화이트 300g', gsm: '300g', finish: '무광 플랫', defaultOpacity: 1.0, thicknessMm: 2.0 },
    { id: 'paper_stardream', group: '펄·메탈릭', label: '스타드림 펄지 285g', gsm: '285g', finish: '진주 쉬머', defaultOpacity: 1.0, thicknessMm: 2.0 },
    { id: 'paper_majestic', group: '펄·메탈릭', label: '마제스틱 펄지 250g', gsm: '250g', finish: '실크 메탈릭', defaultOpacity: 1.0, thicknessMm: 1.8 },
    { id: 'paper_curious', group: '펄·메탈릭', label: '큐리어스 메탈릭 300g', gsm: '300g', finish: '미세 펄 광택', defaultOpacity: 1.0, thicknessMm: 2.1 },
    { id: 'paper_foil_champagne', group: '펄·메탈릭', label: '미러 샴페인 골드 호일', gsm: '280g', finish: '미러 반사', defaultOpacity: 1.0, thicknessMm: 1.9 },
    { id: 'paper_foil_rose', group: '펄·메탈릭', label: '미러 로즈골드 호일', gsm: '280g', finish: '미러 반사', defaultOpacity: 1.0, thicknessMm: 1.9 },
    { id: 'paper_foil_silver', group: '펄·메탈릭', label: '미러 실버 호일', gsm: '280g', finish: '미러 반사', defaultOpacity: 1.0, thicknessMm: 1.9 },
    { id: 'paper_glitter', group: '특수지', label: '논셰드 미세 글리터지', gsm: '300g', finish: '스파클 펄', defaultOpacity: 1.0, thicknessMm: 2.2 },
    { id: 'paper_hologram', group: '특수지', label: '홀로그램 오로라지', gsm: '260g', finish: '무지개 프리즘', defaultOpacity: 1.0, thicknessMm: 1.8 },
    { id: 'paper_vellum', group: '특수지', label: '벨럼 트레이싱지 180g', gsm: '180g', finish: '반투명 안개', defaultOpacity: 0.62, thicknessMm: 1.1 },
    { id: 'paper_velvet', group: '특수지', label: '스웨이드 · 벨벳지', gsm: '270g', finish: '극세사 매트', defaultOpacity: 1.0, thicknessMm: 2.2 },
    { id: 'paper_hanji', group: '특수지', label: '한지 · 운용지 텍스처', gsm: '150g', finish: '천연 닥섬유', defaultOpacity: 0.94, thicknessMm: 1.4 },
    { id: 'paper_ohp', group: '특수지', label: '투명 아크릴 · OHP 필름', gsm: '0.2mm', finish: '고광택 투명', defaultOpacity: 0.34, thicknessMm: 1.2 }
  ],
  shrinkles: [
    { id: 'shrink_semi_white', group: '슈링클스 시트', label: '반투명 화이트 (프로스트)', gsm: '0.3mm', finish: '색연필 채색 최적', defaultOpacity: 0.86, thicknessMm: 1.4 },
    { id: 'shrink_clear', group: '슈링클스 시트', label: '고투명 크리스탈 시트', gsm: '0.3mm', finish: '아크릴마카·유성펜', defaultOpacity: 0.56, thicknessMm: 1.4 },
    { id: 'shrink_pastel', group: '슈링클스 시트', label: '파스텔 컬러 불투명 시트', gsm: '0.3mm', finish: '솔리드 발색', defaultOpacity: 0.96, thicknessMm: 1.5 },
    { id: 'shrink_pencil', group: '채색·마감', label: '색연필 · 파스텔 그라데이션', gsm: '채색층', finish: '수축 시 1.45배 발색', defaultOpacity: 0.82, thicknessMm: 0.6 },
    { id: 'shrink_resin', group: '채색·마감', label: 'UV 레진 도밍 코팅', gsm: '코팅층', finish: '유리알 볼륨 광택', defaultOpacity: 0.36, thicknessMm: 1.8 }
  ],
  object: [
    { id: 'jesmonite_terrazzo', group: '제스모나이트', label: '제스모나이트 테라조', gsm: 'AC100', finish: '매트 스톤 + 칩', defaultOpacity: 1.0, thicknessMm: 6.0 },
    { id: 'jesmonite_marble', group: '제스모나이트', label: '제스모나이트 마블 스월', gsm: 'AC100', finish: '안료 마블링', defaultOpacity: 1.0, thicknessMm: 5.5 },
    { id: 'jesmonite_stone', group: '제스모나이트', label: '트래버틴 매트 스톤', gsm: 'AC100', finish: '자연석 기공', defaultOpacity: 1.0, thicknessMm: 6.0 },
    { id: 'ceramic_porous', group: '발포세라믹', label: '발포 기공 세라믹 (스톤)', gsm: '100:38', finish: '자연석 기공 질감', defaultOpacity: 1.0, thicknessMm: 6.5 },
    { id: 'ceramic_matte', group: '발포세라믹', label: '발포세라믹 무광 유약', gsm: '세라믹', finish: '도자기 무광', defaultOpacity: 0.99, thicknessMm: 5.5 },
    { id: 'ceramic_gloss', group: '발포세라믹', label: '세라믹 글로스 바니시', gsm: '코팅', finish: '유광 도자기', defaultOpacity: 0.96, thicknessMm: 2.0 },
    { id: 'ceramic_terracotta', group: '발포세라믹', label: '킬른 테라코타 클레이', gsm: '세라믹', finish: '토기 웜 매트', defaultOpacity: 1.0, thicknessMm: 6.0 }
  ]
};

export const ALL_MATERIALS = [
  ...WORKFLOW_MATERIALS.glass,
  ...WORKFLOW_MATERIALS.topper,
  ...WORKFLOW_MATERIALS.shrinkles,
  ...WORKFLOW_MATERIALS.object,
  { id: 'solid', group: '기본', label: '플랫 벡터', gsm: '-', finish: '단색', defaultOpacity: 1.0, thicknessMm: 1.5 }
];

export const MATERIAL_PALETTES = {
  glass_marble: ['#D9A679', '#8DA79D', '#C98F8E', '#89A3B8', '#E2C68F', '#EAE4DA', '#678271', '#968092'],
  glass_cathedral: ['#E09F67', '#7EA8A0', '#D47F84', '#6E93B5', '#E8C56E', '#8A7AA3', '#608F72', '#D1BFA7'],
  glass_water: ['#B7D0DC', '#D8C7B2', '#C5D4C9', '#E0C5BF', '#E6DCBD', '#C7C3D4', '#A8B7C2', '#EDEAE4'],
  glass_opal: ['#F3EFE8', '#E9DFD3', '#DCE4DF', '#EBDAD6', '#E8E2D0', '#D8DFE8', '#D3CCC3', '#FFFFFF'],
  leadline: ['#22201E', '#3D3935', '#9A7B56', '#BFA176', '#7A7671', '#5C4734', '#A8A39D', '#171615'],
  paper_mermaid_350: ['#1F1D1B', '#F5F1EA', '#E6DDD0', '#D2C5B4', '#9CA99D', '#C99B92', '#8D9CA9', '#4A433D'],
  paper_mermaid_210: ['#F5F1EA', '#E8DFD3', '#D4DFD7', '#EAD8D5', '#DCE3EB', '#E9E1CE', '#8D867E', '#2B2826'],
  paper_rendezvous: ['#FAF8F4', '#F2EDE4', '#E8E2D9', '#E2E7E4', '#EFE5E3', '#E4E8EE', '#D5CFC6', '#262422'],
  paper_tant: ['#E4DACB', '#C9B8A3', '#9EAFA2', '#C89E96', '#94A5B5', '#D6C49A', '#5E5852', '#262422'],
  paper_kraft: ['#B8956E', '#A8845D', '#C9AA86', '#8E6D49', '#D6BE9F', '#6B5238', '#4A3828', '#E3D3BE'],
  paper_snow: ['#FFFFFF', '#F7F5F0', '#ECEAE4', '#1F1D1B', '#4A4642', '#7D7872', '#C9B9A6', '#9CA99D'],
  paper_stardream: ['#F7F3EC', '#EAE0D2', '#DEC9B4', '#D7C4C0', '#C6D2CC', '#C8D0DC', '#B8AFA4', '#38332E'],
  paper_majestic: ['#EFE8DC', '#DECBB4', '#D9C2BE', '#C2D1CA', '#C3CDD9', '#CFC6D9', '#9E9488', '#2F2B28'],
  paper_curious: ['#D8C8B4', '#C4B39D', '#9FAEA6', '#C9A29C', '#9AA9B8', '#B8AFBF', '#524B44', '#262422'],
  paper_foil_champagne: ['#C9AC7E', '#D8BE94', '#B39362', '#E5D5B5', '#9C7E51', '#EFE4CE', '#7E6540', '#C5B69B'],
  paper_foil_rose: ['#D5B2A1', '#C89B8B', '#E3C6B8', '#B58474', '#EBD6CC', '#9E6E5F', '#D9B6B0', '#C4A39B'],
  paper_foil_silver: ['#C7CCD1', '#DCE0E5', '#AEB4BB', '#EAECEF', '#8E959E', '#D0D6DC', '#6E757E', '#F4F6F8'],
  paper_glitter: ['#D1B382', '#C89896', '#98A89E', '#A8B0BC', '#433E39', '#E6D9C2', '#B58970', '#8C8196'],
  paper_hologram: ['#D8E2EB', '#E8D8E6', '#D8EAE2', '#EFE4D0', '#D4D9EC', '#EAD9D4', '#E2E8EE', '#C8D6E0'],
  paper_vellum: ['#F8F6F1', '#EFEAE1', '#E4E9E5', '#F0E4E2', '#E5E8EE', '#EAE3D3', '#DDD8D0', '#FFFFFF'],
  paper_velvet: ['#3A3532', '#6E5B52', '#5B6B62', '#7E5C5E', '#4F5D6B', '#8E7B68', '#C4B5A5', '#1F1D1B'],
  paper_hanji: ['#F5EFE4', '#EADFC8', '#DFD3BC', '#D4DFD5', '#E8D4CE', '#D6DCE3', '#C9B99F', '#B3A189'],
  paper_ohp: ['#FFFFFF', '#EBF3F7', '#F7F3EB', '#EEF5F0', '#F5EEF2', '#E4E9EE', '#F0ECE4', '#DCE4E8'],
  shrink_semi_white: ['#F4F1EA', '#EBDCD6', '#DCE6DF', '#DDE5EE', '#EFE5CE', '#E5DFEC', '#D6CEC4', '#FFFFFF'],
  shrink_clear: ['#FFFFFF', '#E6EFF5', '#F5ECE4', '#E5F0E8', '#F2E5EC', '#EFEAD8', '#DCE3EA', '#F8F6F1'],
  shrink_pastel: ['#E3C5BA', '#C6D6CC', '#C7D4E3', '#E8D8B5', '#D6C8DE', '#EAE4DA', '#3A3633', '#C9A894'],
  shrink_pencil: ['#C98A7A', '#8CA698', '#89A1B8', '#D8B478', '#A68FA8', '#B89778', '#5E5650', '#2E2B28'],
  shrink_resin: ['#FFFFFF', '#F7F5F0', '#EEF4F8', '#FAF3EC', '#F4EEF6', '#EFF6F2', '#FFFDF8', '#E8EEF2'],
  jesmonite_terrazzo: ['#EFE9E0', '#E4D9CA', '#F6F4EF', '#D5CEC3', '#D9C5B8', '#CBD4CE', '#383532', '#C7BEB2'],
  jesmonite_marble: ['#EDE5DC', '#D8C2B8', '#C9D6CE', '#CDD6E0', '#E5D5B8', '#D9CFDC', '#F4F1EB', '#B8ADA1'],
  jesmonite_stone: ['#F2EDE4', '#E3DACB', '#D4C9B9', '#C3B7A6', '#9C9286', '#69625A', '#34312E', '#FAF8F3'],
  ceramic_porous: ['#EAE2D6', '#DDD3C4', '#F4EFE6', '#C8BEB0', '#A89B8B', '#7B7267', '#C5CEBF', '#4A443E'],
  ceramic_matte: ['#F6F3ED', '#E8E0D4', '#D2DDD6', '#E5D3CC', '#D6D1DC', '#C9BFA9', '#8A7E72', '#2E2B28'],
  ceramic_gloss: ['#FAF8F4', '#EFE6DA', '#D8E3DF', '#ECDAD5', '#E5DEC9', '#D6DEE8', '#C2B7A8', '#4A4540'],
  ceramic_terracotta: ['#B87758', '#965D42', '#CFA084', '#7C4B34', '#DFC4AE', '#6B5A4E', '#E8DDD2', '#3B2D25'],
  solid: ['#1C1917', '#F6F4F0', '#9A7B56', '#6F8578', '#B87E6B', '#6F8496', '#A68E71', '#44403C']
};

export const STEP_ANIMATIONS = [
  { id: 'draw_line', label: '선 드로잉' },
  { id: 'stack_drop', label: '레이어 적층' },
  { id: 'film_sweep', label: '시트 밀착' },
  { id: 'fade_settle', label: '페이드 안착' }
];

// 20종 순수 자체 수학 생성 공방 도형 (저작권 100% 안전)
export const CRAFT_SHAPES = [
  { id: 'arch', label: '아치', groups: ['glass', 'topper', 'shrinkles', 'object'] },
  { id: 'frame_arch', label: '이중 아치틀', groups: ['glass', 'topper', 'object'] },
  { id: 'scallop_card', label: '스캘럽 카드', groups: ['topper', 'shrinkles', 'glass'] },
  { id: 'wavy_tray', label: '웨이비 트레이', groups: ['object', 'topper', 'shrinkles'] },
  { id: 'pebble', label: '유기적 페블', groups: ['object', 'glass', 'shrinkles'] },
  { id: 'circle', label: '원', groups: ['glass', 'topper', 'shrinkles', 'object'] },
  { id: 'ellipse', label: '타원 (오벌)', groups: ['glass', 'topper', 'shrinkles', 'object'] },
  { id: 'rect', label: '라운드 사각', groups: ['glass', 'topper', 'shrinkles', 'object'] },
  { id: 'octagon', label: '팔각 프레임', groups: ['glass', 'object'] },
  { id: 'heart', label: '하트', groups: ['glass', 'topper', 'shrinkles', 'object'] },
  { id: 'star5', label: '별', groups: ['glass', 'topper', 'shrinkles', 'object'] },
  { id: 'flower5', label: '5잎 꽃', groups: ['glass', 'topper', 'shrinkles', 'object'] },
  { id: 'cloud', label: '구름', groups: ['glass', 'topper', 'shrinkles', 'object'] },
  { id: 'butterfly', label: '나비', groups: ['glass', 'topper', 'shrinkles'] },
  { id: 'crown', label: '왕관', groups: ['topper', 'shrinkles', 'glass'] },
  { id: 'leaf', label: '보태니컬 잎', groups: ['glass', 'topper', 'shrinkles', 'object'] },
  { id: 'ribbon_bow', label: '리본', groups: ['glass', 'topper', 'shrinkles'] },
  { id: 'diamond', label: '다이아몬드', groups: ['glass', 'topper', 'shrinkles'] },
  { id: 'crescent', label: '초승달', groups: ['glass', 'topper', 'shrinkles'] },
  { id: 'punch_hole', label: '키링 타공', groups: ['shrinkles', 'glass', 'topper'] }
];

export const BLOSSOM_FONT_LIST = [
  { id: 'display_serif', label: 'Playfair 세리프 (고급)', family: "'Playfair Display', 'MaruBuri', Georgia, serif" },
  { id: 'serif_editorial', label: '마루부리 명조 (감성)', family: "'MaruBuri', 'Gowun Batang', Georgia, serif" },
  { id: 'modern_sans', label: '프리텐다드 (깔끔)', family: "'Pretendard', -apple-system, sans-serif" },
  { id: 'natural_dodum', label: '고운돋움 (손글씨풍)', family: "'Gowun Dodum', 'Pretendard', sans-serif" },
  { id: 'soft_round', label: '주아체 (굵은 토퍼)', family: "'Jua', 'Pretendard', sans-serif" },
  ...BLOSSOM_FONT_CATALOG.map((f) => ({
    id: `bf_${f.family.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    label: f.ko,
    family: `'${f.family}', 'Pretendard', sans-serif`
  }))
];
if (typeof window !== 'undefined') ensureBlossomFontsLoaded();

export function parseYoutubeEmbedUrl(rawUrl) {
  const m = String(rawUrl || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&playsinline=1` : '';
}

export function mkBlossomId(prefix = 'ba') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

// =====================================================================
// 블라썸토퍼 미니멀 아틀리에 워드마크
// =====================================================================
export function BlossomDefaultLogo({ dark = false, size = 'md', brandName = 'BLOSSOM TOPPER' }) {
  const hCls = size === 'lg' ? 'h-8' : size === 'sm' ? 'h-5' : 'h-6';
  const ink = dark ? '#F5F5F7' : '#1C1917';
  const accent = dark ? '#E0A494' : '#C47B6A';
  return (
    <div className="inline-flex items-center gap-2 select-none shrink-0">
      <svg viewBox="0 0 36 36" className={`${hCls} w-auto shrink-0`}>
        <rect x="2.5" y="2.5" width="31" height="31" rx="7" fill="none" stroke={accent} strokeWidth="1.2" />
        <path d="M11 26 V16 A7 7 0 0 1 25 16 V26" fill="none" stroke={ink} strokeWidth="1.35" />
        <line x1="18" y1="12" x2="18" y2="26" stroke={accent} strokeWidth="1.05" />
        <path d="M18 19 Q13 17 13 13 Q17 14 18 19 Z" fill={accent} opacity="0.88" />
        <path d="M18 17 Q23 15 23 11 Q19 12 18 17 Z" fill={accent} opacity="0.62" />
      </svg>
      <div className="flex flex-col leading-none">
        <span className={`font-semibold tracking-[0.12em] ${size === 'lg' ? 'text-[14px]' : 'text-[11px]'} ${dark ? 'text-[#F5F5F7]' : 'text-[#1C1917]'}`}>{brandName}</span>
        <span className={`text-[7.5px] font-mono tracking-[0.22em] uppercase mt-0.5 ${dark ? 'text-[#98989D]' : 'text-[#78716C]'}`}>CRAFT ATELIER</span>
      </div>
    </div>
  );
}

// =====================================================================
// 최초 도안 100% 빈 백지 시작 (사장님 요청: 기본 도안 전부 제거!)
// =====================================================================
export function createBlossomStarterProjects() {
  const now = new Date().toISOString();
  return CRAFT_CATEGORIES.map((cat) => {
    const defaultMeta =
      cat.workflow === 'glass'
        ? { leadlineMm: 3, lightAngle: 32, lightIntensity: 82, glassEnv: 'window' }
        : cat.workflow === 'shrinkles'
        ? { shrinkPct: 42, uvResin: true, punchMm: 6 }
        : cat.workflow === 'object'
        ? { totalWeightG: 200, chipRatioPct: 20, pigmentPct: 1.5, wallMm: 9, heightMm: 18 }
        : { bladeDepth: 6, foamTapeMm: 1.5, stickLengthMm: 120 };
    return {
      id: `proj_blank_${cat.id}`,
      category: cat.id,
      title: `새 ${cat.label} 도안`,
      subtitle: cat.subtitle,
      boardW: cat.defaultBoard.w,
      boardH: cat.defaultBoard.h,
      boardBg: '#FFFFFF',
      boardGrid: true,
      craftMeta: defaultMeta,
      underlayImage: '',
      underlayOpacity: 0.35,
      updatedAt: now,
      steps: [
        {
          id: `st_blank_${cat.id}_1`,
          title: '01 · 기본 레이어',
          duration: '15분',
          thicknessMm: cat.workflow === 'object' ? 5.0 : 2.0,
          materials: '',
          animation: 'draw_line',
          description: '',
          connectionNote: '',
          tip: '',
          videoUrl: '',
          videoBlobKey: '',
          videoName: '',
          elements: []
        }
      ]
    };
  });
}

// =====================================================================
// 벡터 수학 · 올가미(Point-in-Polygon) · 대칭 미러 복제 · 리사이징 · 오프셋 · SVG 파서
// =====================================================================
export function simplifyPoints(points, epsilon = 0.9) {
  if (!Array.isArray(points) || points.length <= 2) return points || [];
  const sqDist = (p, a, b) => {
    let x = a.x, y = a.y, dx = b.x - x, dy = b.y - y;
    if (dx !== 0 || dy !== 0) {
      const t = Math.max(0, Math.min(1, ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy)));
      x += dx * t; y += dy * t;
    }
    return (p.x - x) ** 2 + (p.y - y) ** 2;
  };
  let maxDist = 0, index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = sqDist(points[i], points[0], points[points.length - 1]);
    if (d > maxDist) { index = i; maxDist = d; }
  }
  if (maxDist > epsilon * epsilon) {
    return [...simplifyPoints(points.slice(0, index + 1), epsilon).slice(0, -1), ...simplifyPoints(points.slice(index), epsilon)];
  }
  return [points[0], points[points.length - 1]];
}

export function nodesToSvgPath(nodes, closed = false) {
  if (!Array.isArray(nodes) || !nodes.length) return '';
  if (nodes.length === 1) return `M ${nodes[0].x.toFixed(2)} ${nodes[0].y.toFixed(2)}`;
  let d = `M ${nodes[0].x.toFixed(2)} ${nodes[0].y.toFixed(2)}`;
  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1], cur = nodes[i];
    if (prev.hx2 !== undefined || cur.hx1 !== undefined) {
      d += ` C ${(prev.hx2 ?? prev.x).toFixed(2)} ${(prev.hy2 ?? prev.y).toFixed(2)}, ${(cur.hx1 ?? cur.x).toFixed(2)} ${(cur.hy1 ?? cur.y).toFixed(2)}, ${cur.x.toFixed(2)} ${cur.y.toFixed(2)}`;
    } else d += ` L ${cur.x.toFixed(2)} ${cur.y.toFixed(2)}`;
  }
  if (closed) {
    const last = nodes[nodes.length - 1], first = nodes[0];
    if (last.hx2 !== undefined || first.hx1 !== undefined) {
      d += ` C ${(last.hx2 ?? last.x).toFixed(2)} ${(last.hy2 ?? last.y).toFixed(2)}, ${(first.hx1 ?? first.x).toFixed(2)} ${(first.hy1 ?? first.y).toFixed(2)}, ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
    }
    d += ' Z';
  }
  return d;
}

export function pointsToSmoothSvgPath(points, closed = false) {
  if (!Array.isArray(points) || !points.length) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  if (points.length === 2) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} L ${points[1].x.toFixed(2)} ${points[1].y.toFixed(2)}${closed ? ' Z' : ''}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i].x + points[i + 1].x) / 2, my = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}${closed ? ' Z' : ''}`;
  return d;
}

function isPointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
    const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// 실시간 미러 대칭 요소 생성기 (좌우 / 상하 / 4방 만다라)
export function buildMirroredElements(el, mirrorMode, boardW, boardH) {
  if (!el || !mirrorMode || mirrorMode === 'none') return [el];
  const mirrorOne = (src, flipH, flipV) => {
    const mx = (v) => (flipH ? Number((boardW - v).toFixed(2)) : v);
    const my = (v) => (flipV ? Number((boardH - v).toFixed(2)) : v);
    const copy = { ...src, id: mkBlossomId(src.type), partNo: '' };
    if (src.type === 'line') {
      copy.x1 = mx(src.x1); copy.y1 = my(src.y1); copy.x2 = mx(src.x2); copy.y2 = my(src.y2);
    } else if (src.type === 'curve') {
      copy.x1 = mx(src.x1); copy.y1 = my(src.y1); copy.cx = mx(src.cx); copy.cy = my(src.cy); copy.x2 = mx(src.x2); copy.y2 = my(src.y2);
    } else if (src.type === 'freehand') {
      copy.points = (src.points || []).map((p) => ({ x: mx(p.x), y: my(p.y) }));
    } else if (src.type === 'path') {
      copy.nodes = (src.nodes || []).map((n) => ({
        ...n, x: mx(n.x), y: my(n.y),
        ...(n.hx1 !== undefined ? { hx1: mx(n.hx1), hy1: my(n.hy1) } : {}),
        ...(n.hx2 !== undefined ? { hx2: mx(n.hx2), hy2: my(n.hy2) } : {})
      }));
    } else {
      if (flipH) { copy.x = Number((boardW - (src.x + (src.w || 20))).toFixed(2)); copy.flipX = !src.flipX; }
      if (flipV) { copy.y = Number((boardH - (src.y + (src.h || 20))).toFixed(2)); }
      if (flipH && !flipV && src.rotate) copy.rotate = -src.rotate;
    }
    return copy;
  };
  const out = [el];
  if (mirrorMode === 'vertical' || mirrorMode === 'quad') out.push(mirrorOne(el, true, false));
  if (mirrorMode === 'horizontal' || mirrorMode === 'quad') out.push(mirrorOne(el, false, true));
  if (mirrorMode === 'quad') out.push(mirrorOne(el, true, true));
  return out;
}

export function resizeProjectArtwork(project, scaleX, scaleY = scaleX, newBoardW = null, newBoardH = null) {
  if (!project) return project;
  const sx = Math.max(0.2, Math.min(4, Number(scaleX) || 1));
  const sy = Math.max(0.2, Math.min(4, Number(scaleY) || sx));
  const oldBw = project.boardW || 200, oldBh = project.boardH || 150;
  const bw = newBoardW || oldBw, bh = newBoardH || oldBh;
  const mapX = (x) => Number((bw / 2 + (x - oldBw / 2) * sx).toFixed(2));
  const mapY = (y) => Number((bh / 2 + (y - oldBh / 2) * sy).toFixed(2));
  const avgS = (sx + sy) / 2;

  return {
    ...project,
    boardW: bw,
    boardH: bh,
    steps: (project.steps || []).map((st) => ({
      ...st,
      elements: (st.elements || []).map((el) => {
        if (el.type === 'line') return { ...el, x1: mapX(el.x1), y1: mapY(el.y1), x2: mapX(el.x2), y2: mapY(el.y2) };
        if (el.type === 'curve') return { ...el, x1: mapX(el.x1), y1: mapY(el.y1), cx: mapX(el.cx), cy: mapY(el.cy), x2: mapX(el.x2), y2: mapY(el.y2) };
        if (el.type === 'path') {
          return {
            ...el,
            nodes: (el.nodes || []).map((n) => ({
              ...n, x: mapX(n.x), y: mapY(n.y),
              ...(n.hx1 !== undefined ? { hx1: mapX(n.hx1), hy1: mapY(n.hy1) } : {}),
              ...(n.hx2 !== undefined ? { hx2: mapX(n.hx2), hy2: mapY(n.hy2) } : {})
            }))
          };
        }
        if (el.type === 'freehand') return { ...el, points: (el.points || []).map((p) => ({ x: mapX(p.x), y: mapY(p.y) })) };
        const out = { ...el, x: mapX(el.x || 0), y: mapY(el.y || 0), w: Number(Math.max(2, (el.w || 20) * sx).toFixed(2)), h: Number(Math.max(2, (el.h || 20) * sy).toFixed(2)) };
        if (el.type === 'text' && el.fontSize) out.fontSize = Number(Math.max(3, el.fontSize * avgS).toFixed(2));
        return out;
      })
    }))
  };
}

export function createSilhouetteOffsetElement(el, offsetMm = 3.0) {
  if (!el) return null;
  const dist = Number(offsetMm) || 0;
  if (Math.abs(dist) < 0.2) return null;
  const baseId = mkBlossomId('off');
  const label = `${el.name || el.shapeId || el.type} (${dist > 0 ? `+${dist}` : dist}mm)`;
  if (el.type === 'shape') {
    return {
      ...el, id: baseId, name: label, lineRole: 'cut',
      partNo: el.partNo ? `${el.partNo}B` : '', partSpec: `오프셋 ${dist > 0 ? `+${dist}` : dist}mm 베이스`,
      x: Number(((el.x || 0) - dist).toFixed(2)), y: Number(((el.y || 0) - dist).toFixed(2)),
      w: Number(Math.max(4, (el.w || 30) + dist * 2).toFixed(2)), h: Number(Math.max(4, (el.h || 30) + dist * 2).toFixed(2)),
      fill: dist > 0 ? '#1F1D1B' : 'none', stroke: dist > 0 ? '#1F1D1B' : (el.stroke || '#9A7B56'),
      strokeWidth: dist > 0 ? 0.6 : Math.max(0.5, (el.strokeWidth || 1) * 0.75), fillOpacity: dist > 0 ? 1 : 0
    };
  }
  if (el.type === 'text') {
    return { ...el, id: baseId, name: label, lineRole: 'cut', partNo: el.partNo ? `${el.partNo}B` : '', partSpec: `글자 백킹 오프셋 ${dist}mm`, color: '#1F1D1B', stroke: '#1F1D1B', strokeWidth: Math.max(1.4, Math.abs(dist) * 1.9), material: 'paper_mermaid_350', opacity: 1 };
  }
  if (el.type === 'path' || el.type === 'freehand') {
    const pts = el.type === 'path' ? (el.nodes || []) : (el.points || []);
    if (pts.length < 2) return null;
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    const offsetPts = pts.map((p) => {
      const vx = p.x - cx, vy = p.y - cy, len = Math.hypot(vx, vy) || 1;
      const dx = (vx / len) * dist, dy = (vy / len) * dist;
      const out = { ...p, x: Number((p.x + dx).toFixed(2)), y: Number((p.y + dy).toFixed(2)) };
      if (p.hx1 !== undefined) { out.hx1 = Number((p.hx1 + dx).toFixed(2)); out.hy1 = Number((p.hy1 + dy).toFixed(2)); }
      if (p.hx2 !== undefined) { out.hx2 = Number((p.hx2 + dx).toFixed(2)); out.hy2 = Number((p.hy2 + dy).toFixed(2)); }
      return out;
    });
    return { ...el, id: baseId, name: label, lineRole: 'cut', partNo: el.partNo ? `${el.partNo}B` : '', ...(el.type === 'path' ? { nodes: offsetPts } : { points: offsetPts }), fill: dist > 0 && el.closed ? '#E6DDD0' : 'none', stroke: '#9A7B56', strokeWidth: Math.max(0.6, (el.strokeWidth || 1) * 0.85) };
  }
  return null;
}

export function parseIllustratorSvgToElements(svgText, boardW = 200, boardH = 150, defaultMaterial = 'solid', startPartNo = 1) {
  try {
    const svgRoot = new DOMParser().parseFromString(svgText, 'image/svg+xml').querySelector('svg');
    if (!svgRoot) return [];
    let vbX = 0, vbY = 0, vbW = 100, vbH = 100;
    const vbAttr = svgRoot.getAttribute('viewBox');
    if (vbAttr) {
      const nums = vbAttr.trim().split(/[\s,]+/).map(Number);
      if (nums.length === 4 && nums[2] > 0 && nums[3] > 0) [vbX, vbY, vbW, vbH] = nums;
    } else {
      const wa = parseFloat(svgRoot.getAttribute('width') || '200'), ha = parseFloat(svgRoot.getAttribute('height') || '150');
      if (wa > 0 && ha > 0) { vbW = wa; vbH = ha; }
    }
    const fitScale = Math.min((boardW * 0.82) / vbW, (boardH * 0.82) / vbH);
    const offX = (boardW - vbW * fitScale) / 2 - vbX * fitScale, offY = (boardH - vbH * fitScale) / 2 - vbY * fitScale;
    const tx = (v) => Number((v * fitScale + offX).toFixed(2)), ty = (v) => Number((v * fitScale + offY).toFixed(2)), ts = (v) => Number((v * fitScale).toFixed(2));
    const results = [];
    let partSeq = startPartNo;
    svgRoot.querySelectorAll('path, circle, ellipse, rect, line, polygon, polyline, text').forEach((node, idx) => {
      if (node.closest('defs, clipPath, mask, pattern')) return;
      const tag = node.tagName.toLowerCase();
      const fillAttr = node.getAttribute('fill') || node.style?.fill || (tag === 'line' || tag === 'polyline' ? 'none' : '#D9A679');
      const strokeAttr = node.getAttribute('stroke') || node.style?.stroke || '#22201E';
      const swAttr = parseFloat(node.getAttribute('stroke-width') || node.style?.strokeWidth || '1.2');
      const opAttr = parseFloat(node.getAttribute('opacity') || node.style?.opacity || '1');
      const common = { id: mkBlossomId('ai'), name: node.getAttribute('id') || `벡터 ${idx + 1}`, lineRole: 'cut', partNo: String(partSeq++), partSpec: 'SVG 벡터', material: defaultMaterial, fillMaterial: defaultMaterial, opacity: Number.isFinite(opAttr) ? opAttr : 1, rotate: 0 };
      if (tag === 'rect') {
        const w = parseFloat(node.getAttribute('width') || '0'), h = parseFloat(node.getAttribute('height') || '0');
        if (w <= 0 || h <= 0 || (w >= vbW * 0.98 && h >= vbH * 0.98)) return;
        results.push({ ...common, type: 'shape', shapeId: 'rect', x: tx(parseFloat(node.getAttribute('x') || '0')), y: ty(parseFloat(node.getAttribute('y') || '0')), w: Math.max(1, ts(w)), h: Math.max(1, ts(h)), fill: fillAttr, stroke: strokeAttr, strokeWidth: Math.max(0.4, Math.min(4, ts(swAttr) || 1)), fillOpacity: fillAttr === 'none' ? 0 : 0.85 });
      } else if (tag === 'circle') {
        const r = parseFloat(node.getAttribute('r') || '0'); if (r <= 0) return;
        const cx = parseFloat(node.getAttribute('cx') || '0'), cy = parseFloat(node.getAttribute('cy') || '0');
        results.push({ ...common, type: 'shape', shapeId: 'circle', x: tx(cx - r), y: ty(cy - r), w: ts(r * 2), h: ts(r * 2), fill: fillAttr, stroke: strokeAttr, strokeWidth: Math.max(0.4, Math.min(4, ts(swAttr) || 1)), fillOpacity: fillAttr === 'none' ? 0 : 0.85 });
      } else if (tag === 'ellipse') {
        const rx = parseFloat(node.getAttribute('rx') || '0'), ry = parseFloat(node.getAttribute('ry') || '0'); if (rx <= 0 || ry <= 0) return;
        const cx = parseFloat(node.getAttribute('cx') || '0'), cy = parseFloat(node.getAttribute('cy') || '0');
        results.push({ ...common, type: 'shape', shapeId: 'ellipse', x: tx(cx - rx), y: ty(cy - ry), w: ts(rx * 2), h: ts(ry * 2), fill: fillAttr, stroke: strokeAttr, strokeWidth: Math.max(0.4, Math.min(4, ts(swAttr) || 1)), fillOpacity: fillAttr === 'none' ? 0 : 0.85 });
      } else if (tag === 'line') {
        results.push({ ...common, type: 'line', x1: tx(parseFloat(node.getAttribute('x1') || '0')), y1: ty(parseFloat(node.getAttribute('y1') || '0')), x2: tx(parseFloat(node.getAttribute('x2') || '0')), y2: ty(parseFloat(node.getAttribute('y2') || '0')), stroke: strokeAttr === 'none' ? '#22201E' : strokeAttr, strokeWidth: Math.max(0.4, Math.min(4, ts(swAttr) || 1)) });
      } else if (tag === 'polygon' || tag === 'polyline') {
        const rawPts = String(node.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
        const pts = [];
        for (let i = 0; i + 1 < rawPts.length; i += 2) pts.push({ x: tx(rawPts[i]), y: ty(rawPts[i + 1]) });
        if (pts.length >= 2) results.push({ ...common, type: 'path', closed: tag === 'polygon', nodes: pts, fill: tag === 'polygon' ? fillAttr : 'none', stroke: strokeAttr, strokeWidth: Math.max(0.4, Math.min(4, ts(swAttr) || 1)), fillOpacity: fillAttr === 'none' ? 0 : 0.82 });
      } else if (tag === 'path' && node.getAttribute('d')) {
        results.push({ ...common, type: 'raw_path', d: node.getAttribute('d'), srcVb: { x: vbX, y: vbY, w: vbW, h: vbH }, x: Number((offX + vbX * fitScale).toFixed(2)), y: Number((offY + vbY * fitScale).toFixed(2)), w: Number((vbW * fitScale).toFixed(2)), h: Number((vbH * fitScale).toFixed(2)), fill: fillAttr, stroke: strokeAttr, strokeWidth: Math.max(0.4, Math.min(4, swAttr || 1.2)), fillOpacity: fillAttr === 'none' ? 0 : 0.84 });
      } else if (tag === 'text' && (node.textContent || '').trim()) {
        const fz = parseFloat(node.getAttribute('font-size') || '18');
        results.push({ ...common, type: 'text', lineRole: 'print', text: node.textContent.trim(), x: tx(parseFloat(node.getAttribute('x') || String(vbW / 2))) - 25, y: ty(parseFloat(node.getAttribute('y') || String(vbH / 2))) - 6, w: 50, h: Math.max(8, ts(fz * 1.2)), fontSize: Math.max(4, Math.min(28, ts(fz) || 9)), fontId: 'display_serif', color: fillAttr === 'none' ? '#1C1917' : fillAttr, letterSpacing: 0.4 });
      }
    });
    return results;
  } catch (_) { return []; }
}

export function separateSampleImageIntoLayers(fileOrDataUrl, layerCount = 4, boardW = 200, boardH = 150) {
  return new Promise((resolve, reject) => {
    const runWithSrc = (src) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onerror = () => reject(new Error('이미지 디코딩 실패'));
      img.onload = () => {
        try {
          const maxDim = 440, scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const cw = Math.max(16, Math.round(img.width * scale)), ch = Math.max(16, Math.round(img.height * scale));
          const c = document.createElement('canvas'); c.width = cw; c.height = ch;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, cw, ch);
          const data = ctx.getImageData(0, 0, cw, ch).data;
          const corners = [0, (cw - 1) * 4, (ch - 1) * cw * 4, ((ch - 1) * cw + (cw - 1)) * 4];
          let bgR = 0, bgG = 0, bgB = 0, bgCnt = 0;
          corners.forEach((idx) => { if (data[idx + 3] > 200) { bgR += data[idx]; bgG += data[idx + 1]; bgB += data[idx + 2]; bgCnt += 1; } });
          const hasBg = bgCnt >= 3; if (hasBg) { bgR /= bgCnt; bgG /= bgCnt; bgB /= bgCnt; }
          const samples = []; const stride = Math.max(1, Math.floor((cw * ch) / 3600));
          for (let p = 0; p < cw * ch; p += stride) {
            const idx = p * 4; if (data[idx + 3] < 40) continue;
            const r = data[idx], g = data[idx + 1], b = data[idx + 2];
            if (hasBg && Math.hypot(r - bgR, g - bgG, b - bgB) < 34) continue;
            samples.push([r, g, b]);
          }
          const K = Math.max(2, Math.min(5, Number(layerCount) || 4));
          const elH = Math.min(boardH * 0.78, (boardW * 0.78) / (cw / ch)), elW = elH * (cw / ch);
          const ox = Number(((boardW - elW) / 2).toFixed(1)), oy = Number(((boardH - elH) / 2).toFixed(1));
          if (samples.length < K * 4) return resolve([{ label: '원본 샘플', colorHex: '#22201E', src, x: ox, y: oy, w: Number(elW.toFixed(1)), h: Number(elH.toFixed(1)) }]);
          const centroids = [samples[0]];
          while (centroids.length < K) {
            let bestPt = samples[0], bestDist = -1;
            for (let i = 0; i < samples.length; i += 3) {
              const pt = samples[i]; let minD = Infinity;
              for (const cen of centroids) minD = Math.min(minD, (pt[0] - cen[0]) ** 2 + (pt[1] - cen[1]) ** 2 + (pt[2] - cen[2]) ** 2);
              if (minD > bestDist) { bestDist = minD; bestPt = pt; }
            }
            centroids.push([...bestPt]);
          }
          for (let iter = 0; iter < 6; iter++) {
            const sums = Array.from({ length: K }, () => [0, 0, 0, 0]);
            for (const pt of samples) {
              let bestK = 0, minD = Infinity;
              for (let k = 0; k < K; k++) { const d = (pt[0] - centroids[k][0]) ** 2 + (pt[1] - centroids[k][1]) ** 2 + (pt[2] - centroids[k][2]) ** 2; if (d < minD) { minD = d; bestK = k; } }
              sums[bestK][0] += pt[0]; sums[bestK][1] += pt[1]; sums[bestK][2] += pt[2]; sums[bestK][3] += 1;
            }
            for (let k = 0; k < K; k++) if (sums[k][3] > 0) centroids[k] = [sums[k][0] / sums[k][3], sums[k][1] / sums[k][3], sums[k][2] / sums[k][3]];
          }
          const bufs = Array.from({ length: K }, () => new Uint8ClampedArray(cw * ch * 4)), counts = new Array(K).fill(0);
          for (let p = 0; p < cw * ch; p++) {
            const idx = p * 4, a = data[idx + 3]; if (a < 36) continue;
            const r = data[idx], g = data[idx + 1], b = data[idx + 2];
            if (hasBg && Math.hypot(r - bgR, g - bgG, b - bgB) < 34) continue;
            let bestK = 0, minD = Infinity;
            for (let k = 0; k < K; k++) { const d = (r - centroids[k][0]) ** 2 + (g - centroids[k][1]) ** 2 + (b - centroids[k][2]) ** 2; if (d < minD) { minD = d; bestK = k; } }
            bufs[bestK][idx] = r; bufs[bestK][idx + 1] = g; bufs[bestK][idx + 2] = b; bufs[bestK][idx + 3] = a; counts[bestK] += 1;
          }
          const order = Array.from({ length: K }, (_, k) => k).filter((k) => counts[k] > 25).sort((a, b) => counts[b] - counts[a]);
          const toHex = (arr) => '#' + arr.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
          const names = ['베이스 레이어', '미드 톤 레이어', '포인트 컬러 레이어', '디테일 · 라인 레이어', '하이라이트 레이어'];
          resolve(order.map((k, idx) => {
            const lc = document.createElement('canvas'); lc.width = cw; lc.height = ch;
            lc.getContext('2d').putImageData(new ImageData(bufs[k], cw, ch), 0, 0);
            return { label: names[idx] || `레이어 ${idx + 1}`, colorHex: toHex(centroids[k]), src: lc.toDataURL('image/png'), x: ox, y: oy, w: Number(elW.toFixed(1)), h: Number(elH.toFixed(1)) };
          }));
        } catch (err) { reject(err); }
      };
      img.src = src;
    };
    if (typeof fileOrDataUrl === 'string') runWithSrc(fileOrDataUrl);
    else { const r = new FileReader(); r.onerror = () => reject(new Error('파일 읽기 오류')); r.onload = () => runWithSrc(String(r.result || '')); r.readAsDataURL(fileOrDataUrl); }
  });
}

// =====================================================================
// 20종 순수 수학 공방 도형 Path 생성기 (렌더러 & SVG 익스포트 공용)
// =====================================================================
export function getCraftShapePathD(shapeId, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2;
  switch (shapeId) {
    case 'arch':
    case 'frame_arch': {
      const rx = w / 2, ry = Math.min(rx, h * 0.52);
      return `M ${x} ${y + h} V ${y + ry} A ${rx} ${ry} 0 0 1 ${x + w} ${y + ry} V ${y + h} Z`;
    }
    case 'scallop_card':
      return `M ${x + w * 0.12} ${y + h * 0.08} Q ${x + w * 0.25} ${y - h * 0.02} ${x + w * 0.37} ${y + h * 0.06} Q ${x + w * 0.50} ${y - h * 0.02} ${x + w * 0.63} ${y + h * 0.06} Q ${x + w * 0.75} ${y - h * 0.02} ${x + w * 0.88} ${y + h * 0.08} Q ${x + w * 1.02} ${y + h * 0.24} ${x + w * 0.95} ${y + h * 0.50} Q ${x + w * 1.02} ${y + h * 0.76} ${x + w * 0.88} ${y + h * 0.92} Q ${x + w * 0.75} ${y + h * 1.02} ${x + w * 0.63} ${y + h * 0.94} Q ${x + w * 0.50} ${y + h * 1.02} ${x + w * 0.37} ${y + h * 0.94} Q ${x + w * 0.25} ${y + h * 1.02} ${x + w * 0.12} ${y + h * 0.92} Q ${x - w * 0.02} ${y + h * 0.76} ${x + w * 0.05} ${y + h * 0.50} Q ${x - w * 0.02} ${y + h * 0.24} ${x + w * 0.12} ${y + h * 0.08} Z`;
    case 'wavy_tray':
      return `M ${x + w * 0.16} ${y + h * 0.08} Q ${x + w * 0.34} ${y - h * 0.03} ${x + w * 0.50} ${y + h * 0.06} Q ${x + w * 0.66} ${y - h * 0.03} ${x + w * 0.84} ${y + h * 0.08} Q ${x + w * 1.03} ${y + h * 0.18} ${x + w * 0.94} ${y + h * 0.38} Q ${x + w * 1.04} ${y + h * 0.56} ${x + w * 0.94} ${y + h * 0.72} Q ${x + w * 1.02} ${y + h * 0.92} ${x + w * 0.82} ${y + h * 0.94} Q ${x + w * 0.66} ${y + h * 1.03} ${x + w * 0.50} ${y + h * 0.94} Q ${x + w * 0.34} ${y + h * 1.03} ${x + w * 0.18} ${y + h * 0.94} Q ${x - w * 0.02} ${y + h * 0.92} ${x + w * 0.06} ${y + h * 0.72} Q ${x - w * 0.04} ${y + h * 0.56} ${x + w * 0.06} ${y + h * 0.38} Q ${x - w * 0.03} ${y + h * 0.18} ${x + w * 0.16} ${y + h * 0.08} Z`;
    case 'pebble':
      return `M ${x + w * 0.24} ${y + h * 0.12} C ${x + w * 0.48} ${y - h * 0.04}, ${x + w * 0.86} ${y + h * 0.04}, ${x + w * 0.94} ${y + h * 0.34} C ${x + w * 1.04} ${y + h * 0.66}, ${x + w * 0.88} ${y + h * 0.96}, ${x + w * 0.54} ${y + h * 0.98} C ${x + w * 0.22} ${y + h * 1.0}, ${x - w * 0.02} ${y + h * 0.82}, ${x + w * 0.04} ${y + h * 0.48} C ${x + w * 0.08} ${y + h * 0.26}, ${x + w * 0.12} ${y + h * 0.2}, ${x + w * 0.24} ${y + h * 0.12} Z`;
    case 'heart':
      return `M ${cx} ${y + h * 0.92} C ${x + w * 0.04} ${y + h * 0.58}, ${x} ${y + h * 0.16}, ${x + w * 0.28} ${y + h * 0.08} C ${x + w * 0.42} ${y + h * 0.04}, ${cx} ${y + h * 0.18}, ${cx} ${y + h * 0.28} C ${cx} ${y + h * 0.18}, ${x + w * 0.58} ${y + h * 0.04}, ${x + w * 0.72} ${y + h * 0.08} C ${x + w} ${y + h * 0.16}, ${x + w * 0.96} ${y + h * 0.58}, ${cx} ${y + h * 0.92} Z`;
    case 'star5': {
      const ro = Math.min(w, h) / 2, ri = ro * 0.43;
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? ro : ri, a = -Math.PI / 2 + (i * Math.PI) / 5;
        pts.push(`${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`);
      }
      return `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`;
    }
    case 'flower5': {
      const r = Math.min(w, h) * 0.48;
      let d = '';
      for (let i = 0; i < 5; i++) {
        const a1 = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const a2 = a1 + (Math.PI * 2) / 5;
        const mid = (a1 + a2) / 2;
        const sx = cx + Math.cos(a1) * r * 0.34, sy = cy + Math.sin(a1) * r * 0.34;
        const c1x = cx + Math.cos(a1 + 0.12) * r * 1.15, c1y = cy + Math.sin(a1 + 0.12) * r * 1.15;
        const c2x = cx + Math.cos(a2 - 0.12) * r * 1.15, c2y = cy + Math.sin(a2 - 0.12) * r * 1.15;
        const ex = cx + Math.cos(a2) * r * 0.34, ey = cy + Math.sin(a2) * r * 0.34;
        if (i === 0) d += `M ${sx.toFixed(2)} ${sy.toFixed(2)}`;
        d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${ex.toFixed(2)} ${ey.toFixed(2)}`;
        void mid;
      }
      return `${d} Z`;
    }
    case 'cloud':
      return `M ${x + w * 0.24} ${y + h * 0.84} C ${x + w * 0.04} ${y + h * 0.84}, ${x + w * 0.02} ${y + h * 0.50}, ${x + w * 0.18} ${y + h * 0.44} C ${x + w * 0.16} ${y + h * 0.18}, ${x + w * 0.44} ${y + h * 0.06}, ${x + w * 0.56} ${y + h * 0.24} C ${x + w * 0.70} ${y + h * 0.12}, ${x + w * 0.90} ${y + h * 0.26}, ${x + w * 0.86} ${y + h * 0.46} C ${x + w * 1.0} ${y + h * 0.52}, ${x + w * 0.98} ${y + h * 0.84}, ${x + w * 0.78} ${y + h * 0.84} Z`;
    case 'butterfly':
      return `M ${cx} ${y + h * 0.35} C ${x + w * 0.36} ${y - h * 0.04}, ${x} ${y + h * 0.06}, ${x + w * 0.06} ${y + h * 0.44} C ${x + w * 0.08} ${y + h * 0.58}, ${x + w * 0.24} ${y + h * 0.58}, ${cx - w * 0.04} ${y + h * 0.56} C ${x + w * 0.14} ${y + h * 0.68}, ${x + w * 0.14} ${y + h * 0.96}, ${x + w * 0.36} ${y + h * 0.92} C ${x + w * 0.44} ${y + h * 0.88}, ${cx} ${y + h * 0.76}, ${cx} ${y + h * 0.68} C ${cx} ${y + h * 0.76}, ${x + w * 0.56} ${y + h * 0.88}, ${x + w * 0.64} ${y + h * 0.92} C ${x + w * 0.86} ${y + h * 0.96}, ${x + w * 0.86} ${y + h * 0.68}, ${cx + w * 0.04} ${y + h * 0.56} C ${x + w * 0.76} ${y + h * 0.58}, ${x + w * 0.92} ${y + h * 0.58}, ${x + w * 0.94} ${y + h * 0.44} C ${x + w} ${y + h * 0.06}, ${x + w * 0.64} ${y - h * 0.04}, ${cx} ${y + h * 0.35} Z`;
    case 'crown':
      return `M ${x + w * 0.12} ${y + h * 0.86} L ${x + w * 0.05} ${y + h * 0.26} L ${x + w * 0.30} ${y + h * 0.50} L ${cx} ${y + h * 0.12} L ${x + w * 0.70} ${y + h * 0.50} L ${x + w * 0.95} ${y + h * 0.26} L ${x + w * 0.88} ${y + h * 0.86} Z`;
    case 'leaf':
      return `M ${x} ${cy} Q ${cx} ${y - h * 0.12} ${x + w} ${cy} Q ${cx} ${y + h * 1.12} ${x} ${cy} Z`;
    case 'ribbon_bow':
      return `M ${cx} ${cy} C ${x + w * 0.24} ${y - h * 0.12}, ${x} ${y + h * 0.06}, ${x + w * 0.05} ${cy} C ${x} ${y + h * 0.94}, ${x + w * 0.24} ${y + h * 1.12}, ${cx} ${cy} C ${x + w * 0.76} ${y - h * 0.12}, ${x + w} ${y + h * 0.06}, ${x + w * 0.95} ${cy} C ${x + w} ${y + h * 0.94}, ${x + w * 0.76} ${y + h * 1.12}, ${cx} ${cy} Z`;
    case 'crescent': {
      const r = Math.min(w, h) / 2;
      return `M ${cx + r * 0.25} ${cy - r * 0.92} A ${r} ${r} 0 1 0 ${cx + r * 0.25} ${cy + r * 0.92} A ${r * 0.76} ${r * 0.76} 0 1 1 ${cx + r * 0.25} ${cy - r * 0.92} Z`;
    }
    case 'octagon': {
      const k = 0.29;
      return `M ${x + w * k} ${y} L ${x + w * (1 - k)} ${y} L ${x + w} ${y + h * k} L ${x + w} ${y + h * (1 - k)} L ${x + w * (1 - k)} ${y + h} L ${x + w * k} ${y + h} L ${x} ${y + h * (1 - k)} L ${x} ${y + h * k} Z`;
    }
    case 'diamond':
      return `M ${cx} ${y} L ${x + w} ${cy} L ${cx} ${y + h} L ${x} ${cy} Z`;
    default:
      return '';
  }
}

function renderCraftShape(el, fillPaint, strokePaint, commonFilter, forceCutLine = false, dashOverride = '') {
  const { shapeId, x, y, w, h, strokeWidth = 1.2, fillOpacity = 0.85 } = el;
  const cx = x + w / 2, cy = y + h / 2;
  const props = {
    fill: forceCutLine ? 'none' : fillPaint,
    fillOpacity: forceCutLine || el.fill === 'none' ? 0 : fillOpacity,
    stroke: strokePaint,
    strokeWidth: strokePaint === 'none' ? 0 : strokeWidth,
    strokeDasharray: dashOverride || undefined,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    filter: forceCutLine ? undefined : commonFilter
  };

  if (shapeId === 'circle') return <circle cx={cx} cy={cy} r={Math.min(w, h) / 2} {...props} />;
  if (shapeId === 'ellipse') return <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} {...props} />;
  if (shapeId === 'rect') return <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) * 0.06} {...props} />;
  if (shapeId === 'punch_hole') {
    const r = Math.min(w, h) / 2;
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill={forceCutLine ? 'none' : '#FFFFFF'} stroke={forceCutLine ? '#C84B31' : (strokePaint || '#C84B31')} strokeWidth={forceCutLine ? 0.35 : 0.7} strokeDasharray={dashOverride || undefined} />
        <line x1={cx - r * 0.45} y1={cy} x2={cx + r * 0.45} y2={cy} stroke="#C84B31" strokeWidth="0.25" opacity="0.7" />
        <line x1={cx} y1={cy - r * 0.45} x2={cx} y2={cy + r * 0.45} stroke="#C84B31" strokeWidth="0.25" opacity="0.7" />
      </g>
    );
  }
  const d = getCraftShapePathD(shapeId, x, y, w, h);
  if (shapeId === 'frame_arch') {
    const inset = Math.min(w, h) * 0.065;
    const innerD = getCraftShapePathD('arch', x + inset, y + inset, Math.max(4, w - inset * 2), Math.max(4, h - inset * 2));
    return (
      <g>
        <path d={d} {...props} />
        <path d={innerD} fill="none" stroke={props.stroke} strokeWidth={forceCutLine ? 0.3 : Math.max(0.4, strokeWidth * 0.48)} strokeDasharray={dashOverride || undefined} opacity={forceCutLine ? 1 : 0.72} />
      </g>
    );
  }
  if (shapeId === 'leaf') {
    return (
      <g>
        <path d={d} {...props} />
        {!forceCutLine && <line x1={x + w * 0.12} y1={cy} x2={x + w * 0.88} y2={cy} stroke={strokePaint === 'none' ? '#22201E' : strokePaint} strokeWidth={Math.max(0.35, strokeWidth * 0.42)} opacity="0.45" />}
      </g>
    );
  }
  if (shapeId === 'ribbon_bow') {
    return (
      <g>
        <path d={d} {...props} />
        <circle cx={cx} cy={cy} r={Math.min(w, h) * 0.18} {...props} />
      </g>
    );
  }
  return d ? <path d={d} {...props} /> : <rect x={x} y={y} width={w} height={h} rx="2" {...props} />;
}


// =====================================================================
// v8.0 일러스트레이터급 프로 벡터 편집 엔진
// (도형/선/곡선 -> 편집가능 베지어 패스 변환 · de Casteljau 정밀 점 추가 · 점 삭제 · 각/곡선 전환 · 패스파인더)
// =====================================================================
export function convertElementToBezierPath(el) {
  if (!el) return null;
  if (el.type === 'path') return el;
  const base = {
    id: el.id || mkBlossomId('path'),
    type: 'path',
    lineRole: el.lineRole || 'print',
    name: `${el.name || el.shapeId || '도형'} (벡터)`,
    partNo: el.partNo || '',
    partSpec: el.partSpec || '',
    material: el.material || 'solid',
    fillMaterial: el.fillMaterial || el.material || 'solid',
    fill: el.fill || 'none',
    fillGradient: el.fillGradient || null,
    fillOpacity: el.fillOpacity ?? (el.fill && el.fill !== 'none' ? 0.85 : 0),
    stroke: el.stroke || '#1C1917',
    strokeWidth: el.strokeWidth || 1.2,
    strokeDash: el.strokeDash || 'solid',
    opacity: el.opacity ?? 1,
    rotate: el.rotate || 0,
    flipX: Boolean(el.flipX),
    locked: Boolean(el.locked),
    hidden: Boolean(el.hidden)
  };

  if (el.type === 'line') {
    return {
      ...base,
      closed: false,
      fill: 'none',
      fillOpacity: 0,
      nodes: [
        { x: Number(el.x1.toFixed(2)), y: Number(el.y1.toFixed(2)) },
        { x: Number(el.x2.toFixed(2)), y: Number(el.y2.toFixed(2)) }
      ]
    };
  }
  if (el.type === 'curve') {
    // 2차 베지어(Q) -> 3차 베지어(C) 정확 변환: C1 = P0 + 2/3*(Q - P0), C2 = P2 + 2/3*(Q - P2)
    const c1x = el.x1 + (2 / 3) * (el.cx - el.x1);
    const c1y = el.y1 + (2 / 3) * (el.cy - el.y1);
    const c2x = el.x2 + (2 / 3) * (el.cx - el.x2);
    const c2y = el.y2 + (2 / 3) * (el.cy - el.y2);
    return {
      ...base,
      closed: false,
      fill: 'none',
      fillOpacity: 0,
      nodes: [
        { x: Number(el.x1.toFixed(2)), y: Number(el.y1.toFixed(2)), hx2: Number(c1x.toFixed(2)), hy2: Number(c1y.toFixed(2)) },
        { x: Number(el.x2.toFixed(2)), y: Number(el.y2.toFixed(2)), hx1: Number(c2x.toFixed(2)), hy1: Number(c2y.toFixed(2)) }
      ]
    };
  }
  if (el.type === 'freehand') {
    const pts = simplifyPoints(el.points || [], 1.1);
    const n = pts.length;
    const nodes = pts.map((p, i) => {
      if (i === 0 || i === n - 1) return { x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)) };
      const prev = pts[i - 1], next = pts[i + 1];
      const dx = (next.x - prev.x) * 0.2, dy = (next.y - prev.y) * 0.2;
      return {
        x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)),
        hx1: Number((p.x - dx).toFixed(2)), hy1: Number((p.y - dy).toFixed(2)),
        hx2: Number((p.x + dx).toFixed(2)), hy2: Number((p.y + dy).toFixed(2))
      };
    });
    return { ...base, closed: Boolean(el.closed), nodes };
  }
  if (el.type === 'shape') {
    const x = el.x || 0, y = el.y || 0, w = el.w || 40, h = el.h || 40;
    const cx = x + w / 2, cy = y + h / 2;
    const k = 0.5522847498;
    let nodes = [];
    if (el.shapeId === 'circle' || el.shapeId === 'ellipse' || el.shapeId === 'punch_hole') {
      const rx = el.shapeId === 'ellipse' ? w / 2 : Math.min(w, h) / 2;
      const ry = el.shapeId === 'ellipse' ? h / 2 : Math.min(w, h) / 2;
      nodes = [
        { x: cx, y: cy - ry, hx1: cx - rx * k, hy1: cy - ry, hx2: cx + rx * k, hy2: cy - ry },
        { x: cx + rx, y: cy, hx1: cx + rx, hy1: cy - ry * k, hx2: cx + rx, hy2: cy + ry * k },
        { x: cx, y: cy + ry, hx1: cx + rx * k, hy1: cy + ry, hx2: cx - rx * k, hy2: cy + ry },
        { x: cx - rx, y: cy, hx1: cx - rx, hy1: cy + ry * k, hx2: cx - rx, hy2: cy - ry * k }
      ];
    } else if (el.shapeId === 'arch' || el.shapeId === 'frame_arch') {
      const rx = w / 2, ry = Math.min(rx, h * 0.52);
      nodes = [
        { x, y: y + h },
        { x, y: y + ry, hx2: x, hy2: y + ry - ry * k },
        { x: cx, y, hx1: cx - rx * k, hy1: y, hx2: cx + rx * k, hy2: y },
        { x: x + w, y: y + ry, hx1: x + w, hy1: y + ry - ry * k },
        { x: x + w, y: y + h }
      ];
    } else if (el.shapeId === 'diamond') {
      nodes = [{ x: cx, y }, { x: x + w, y: cy }, { x: cx, y: y + h }, { x, y: cy }];
    } else if (el.shapeId === 'star5') {
      const ro = Math.min(w, h) / 2, ri = ro * 0.43;
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? ro : ri, a = -Math.PI / 2 + (i * Math.PI) / 5;
        nodes.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
    } else if (el.shapeId === 'heart') {
      nodes = [
        { x: cx, y: y + h * 0.92, hx1: x + w * 0.88, hy1: y + h * 0.62, hx2: x + w * 0.12, hy2: y + h * 0.62 },
        { x: x + w * 0.24, y: y + h * 0.10, hx1: x - w * 0.02, hy1: y + h * 0.24, hx2: x + w * 0.42, hy2: y + h * 0.02 },
        { x: cx, y: y + h * 0.28 },
        { x: x + w * 0.76, y: y + h * 0.10, hx1: x + w * 0.58, hy1: y + h * 0.02, hx2: x + w * 1.02, hy2: y + h * 0.24 }
      ];
    } else {
      // 사각형 및 기타 도형 -> 4~8점 편집 패스
      nodes = [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h }
      ];
    }
    const cleanNodes = nodes.map((nd) => {
      const o = { x: Number(nd.x.toFixed(2)), y: Number(nd.y.toFixed(2)) };
      if (nd.hx1 !== undefined) { o.hx1 = Number(nd.hx1.toFixed(2)); o.hy1 = Number(nd.hy1.toFixed(2)); }
      if (nd.hx2 !== undefined) { o.hx2 = Number(nd.hx2.toFixed(2)); o.hy2 = Number(nd.hy2.toFixed(2)); }
      return o;
    });
    return { ...base, closed: true, nodes: cleanNodes };
  }
  return null;
}

// de Casteljau 3차 베지어 정밀 분할 (곡선 모양 0.00mm 변형 없이 원하는 위치에 앵커 점 추가!)
export function insertBezierNodeAtSegment(nodes, segIdx, closed = false, t = 0.5) {
  if (!Array.isArray(nodes) || nodes.length < 2) return nodes;
  const n = nodes.length;
  const i0 = segIdx;
  const i1 = closed ? (segIdx + 1) % n : segIdx + 1;
  if (i1 >= n) return nodes;
  const a = nodes[i0], b = nodes[i1];
  const isCurved = a.hx2 !== undefined || b.hx1 !== undefined;
  const u = Math.max(0.08, Math.min(0.92, t));
  const lerp = (p, q) => ({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u });

  const nextNodes = nodes.map((nd) => ({ ...nd }));
  if (!isCurved) {
    const mid = lerp(a, b);
    const newNode = { x: Number(mid.x.toFixed(2)), y: Number(mid.y.toFixed(2)) };
    nextNodes.splice(i0 + 1, 0, newNode);
    return nextNodes;
  }

  const P0 = { x: a.x, y: a.y };
  const P1 = { x: a.hx2 ?? a.x, y: a.hy2 ?? a.y };
  const P2 = { x: b.hx1 ?? b.x, y: b.hy1 ?? b.y };
  const P3 = { x: b.x, y: b.y };
  const Q0 = lerp(P0, P1), Q1 = lerp(P1, P2), Q2 = lerp(P2, P3);
  const R0 = lerp(Q0, Q1), R1 = lerp(Q1, Q2);
  const S = lerp(R0, R1);

  nextNodes[i0] = { ...nextNodes[i0], hx2: Number(Q0.x.toFixed(2)), hy2: Number(Q0.y.toFixed(2)) };
  nextNodes[i1] = { ...nextNodes[i1], hx1: Number(Q2.x.toFixed(2)), hy1: Number(Q2.y.toFixed(2)) };
  const midNode = {
    x: Number(S.x.toFixed(2)), y: Number(S.y.toFixed(2)),
    hx1: Number(R0.x.toFixed(2)), hy1: Number(R0.y.toFixed(2)),
    hx2: Number(R1.x.toFixed(2)), hy2: Number(R1.y.toFixed(2))
  };
  nextNodes.splice(i0 + 1, 0, midNode);
  return nextNodes;
}

export function deleteBezierNodeAt(nodes, idx, closed = false) {
  if (!Array.isArray(nodes)) return nodes;
  const minKeep = closed ? 3 : 2;
  if (nodes.length <= minKeep) return nodes;
  return nodes.filter((_, i) => i !== idx);
}

export function toggleBezierNodeSmooth(nodes, idx, closed = false) {
  if (!Array.isArray(nodes) || idx < 0 || idx >= nodes.length) return nodes;
  const n = nodes.length;
  const cur = nodes[idx];
  const hasHandles = cur.hx1 !== undefined || cur.hx2 !== undefined;
  return nodes.map((nd, i) => {
    if (i !== idx) return nd;
    if (hasHandles) {
      // 뾰족한 각(Corner)으로 전환
      return { x: nd.x, y: nd.y };
    }
    // 부드러운 곡선(Smooth)으로 전환
    const prev = nodes[(i - 1 + n) % n];
    const next = nodes[(i + 1) % n];
    if (!closed && (i === 0 || i === n - 1)) {
      const ref = i === 0 ? next : prev;
      const dx = (ref.x - nd.x) * 0.25, dy = (ref.y - nd.y) * 0.25;
      return i === 0
        ? { ...nd, hx2: Number((nd.x + dx).toFixed(2)), hy2: Number((nd.y + dy).toFixed(2)) }
        : { ...nd, hx1: Number((nd.x + dx).toFixed(2)), hy1: Number((nd.y + dy).toFixed(2)) };
    }
    const dx = (next.x - prev.x) * 0.22, dy = (next.y - prev.y) * 0.22;
    return {
      ...nd,
      hx1: Number((nd.x - dx).toFixed(2)), hy1: Number((nd.y - dy).toFixed(2)),
      hx2: Number((nd.x + dx).toFixed(2)), hy2: Number((nd.y + dy).toFixed(2))
    };
  });
}

// Illustrator 패스파인더 (합치기 / 구멍 뚫기 Subtract) -> evenodd 복합 벡터 패스 생성
export function combineElementsToCompoundPath(elements, opMode = 'subtract') {
  if (!Array.isArray(elements) || elements.length < 2) return null;
  const subDs = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  elements.forEach((el) => {
    const b = getElementBounds(el);
    minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    if (el.type === 'compound_path' && el.d) {
      subDs.push(el.d);
    } else {
      const asPath = convertElementToBezierPath(el);
      if (asPath?.nodes?.length >= 2) {
        subDs.push(nodesToSvgPath(asPath.nodes, Boolean(asPath.closed)));
      }
    }
  });

  if (subDs.length < 2 || !Number.isFinite(minX)) return null;
  const base = elements[0];
  const bx = Number(minX.toFixed(2)), by = Number(minY.toFixed(2));
  const bw = Number(Math.max(4, maxX - minX).toFixed(2)), bh = Number(Math.max(4, maxY - minY).toFixed(2));
  return {
    id: mkBlossomId('cmp'),
    type: 'compound_path',
    lineRole: base.lineRole || 'cut',
    name: opMode === 'subtract' ? `${base.name || '도형'} (구멍 뚫기)` : `${base.name || '도형'} (복합 합치기)`,
    partNo: base.partNo || '',
    partSpec: base.partSpec || '복합 벡터 패스',
    d: subDs.join(' '),
    x: bx, y: by, w: bw, h: bh,
    origBounds: { x: bx, y: by, w: bw, h: bh },
    fill: base.fill && base.fill !== 'none' ? base.fill : '#48635B',
    fillOpacity: base.fillOpacity ?? 0.9,
    stroke: base.stroke || '#1C1917',
    strokeWidth: base.strokeWidth || 0.8,
    material: base.material || 'solid',
    fillMaterial: base.fillMaterial || base.material || 'solid',
    opacity: base.opacity ?? 1,
    rotate: 0
  };
}

export function getElementBounds(el) {
  if (!el) return { x: 0, y: 0, w: 0, h: 0 };
  if (el.type === 'line') {
    const minX = Math.min(el.x1, el.x2), minY = Math.min(el.y1, el.y2);
    return { x: minX - 2, y: minY - 2, w: Math.max(4, Math.abs(el.x2 - el.x1) + 4), h: Math.max(4, Math.abs(el.y2 - el.y1) + 4) };
  }
  if (el.type === 'curve') {
    const minX = Math.min(el.x1, el.x2, el.cx), maxX = Math.max(el.x1, el.x2, el.cx);
    const minY = Math.min(el.y1, el.y2, el.cy), maxY = Math.max(el.y1, el.y2, el.cy);
    return { x: minX - 2, y: minY - 2, w: Math.max(6, maxX - minX + 4), h: Math.max(6, maxY - minY + 4) };
  }
  if (el.type === 'path' || el.type === 'freehand') {
    const pts = el.type === 'path' ? (el.nodes || []) : (el.points || []);
    if (!pts.length) return { x: 0, y: 0, w: 0, h: 0 };
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const minX = Math.min(...xs), minY = Math.min(...ys);
    return { x: minX - 2, y: minY - 2, w: Math.max(5, Math.max(...xs) - minX + 4), h: Math.max(5, Math.max(...ys) - minY + 4) };
  }
  return { x: el.x || 0, y: el.y || 0, w: el.w || 30, h: el.h || 20 };
}


// =====================================================================
// 일러스트레이터(CAD) 전문 유틸리티: 8방향 정렬·균등분배 · 앵커 최적화 · 다중 오프셋 · 토퍼 막대 브릿지 · 대량 타일링
// =====================================================================
export function chaikinSmoothPoints(pts, passes = 1) {
  let cur = pts || [];
  for (let p = 0; p < passes; p++) {
    if (cur.length < 3) break;
    const next = [cur[0]];
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i], b = cur[i + 1];
      next.push({
        x: Number((a.x * 0.75 + b.x * 0.25).toFixed(2)),
        y: Number((a.y * 0.75 + b.y * 0.25).toFixed(2))
      });
      next.push({
        x: Number((a.x * 0.25 + b.x * 0.75).toFixed(2)),
        y: Number((a.y * 0.25 + b.y * 0.75).toFixed(2))
      });
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  return cur;
}

export function optimizePathNodes(el, toleranceMm = 1.4) {
  if (!el) return null;
  if (el.type === 'freehand' && (el.points || []).length >= 3) {
    const simp = simplifyPoints(el.points, Math.max(0.4, toleranceMm));
    return { ...el, points: simp };
  }
  if (el.type === 'path' && (el.nodes || []).length >= 4) {
    const rawPts = el.nodes.map((n) => ({ x: n.x, y: n.y }));
    const simp = simplifyPoints(rawPts, Math.max(0.4, toleranceMm));
    if (simp.length < 2) return el;
    const smoothNodes = simp.map((p, i) => {
      const prev = simp[i === 0 ? (el.closed ? simp.length - 1 : 0) : i - 1];
      const next = simp[i === simp.length - 1 ? (el.closed ? 0 : simp.length - 1) : i + 1];
      if (!el.closed && (i === 0 || i === simp.length - 1)) return { x: p.x, y: p.y };
      const dx = (next.x - prev.x) * 0.18;
      const dy = (next.y - prev.y) * 0.18;
      return {
        x: Number(p.x.toFixed(2)),
        y: Number(p.y.toFixed(2)),
        hx1: Number((p.x - dx).toFixed(2)),
        hy1: Number((p.y - dy).toFixed(2)),
        hx2: Number((p.x + dx).toFixed(2)),
        hy2: Number((p.y + dy).toFixed(2))
      };
    });
    return { ...el, nodes: smoothNodes };
  }
  return el;
}

export function buildAlignPatchesForElements(elements, mode, boardW = 200, boardH = 150) {
  if (!elements || elements.length === 0) return {};
  const list = elements.map((el) => ({ el, b: getElementBounds(el) }));
  const patches = {};

  const shiftEl = (el, dx, dy) => {
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return null;
    if (el.type === 'line') {
      return { x1: Number((el.x1 + dx).toFixed(2)), y1: Number((el.y1 + dy).toFixed(2)), x2: Number((el.x2 + dx).toFixed(2)), y2: Number((el.y2 + dy).toFixed(2)) };
    }
    if (el.type === 'curve') {
      return { x1: Number((el.x1 + dx).toFixed(2)), y1: Number((el.y1 + dy).toFixed(2)), cx: Number((el.cx + dx).toFixed(2)), cy: Number((el.cy + dy).toFixed(2)), x2: Number((el.x2 + dx).toFixed(2)), y2: Number((el.y2 + dy).toFixed(2)) };
    }
    if (el.type === 'freehand') {
      return { points: (el.points || []).map((p) => ({ x: Number((p.x + dx).toFixed(2)), y: Number((p.y + dy).toFixed(2)) })) };
    }
    if (el.type === 'path') {
      return {
        nodes: (el.nodes || []).map((n) => ({
          ...n,
          x: Number((n.x + dx).toFixed(2)),
          y: Number((n.y + dy).toFixed(2)),
          ...(n.hx1 !== undefined ? { hx1: Number((n.hx1 + dx).toFixed(2)), hy1: Number((n.hy1 + dy).toFixed(2)) } : {}),
          ...(n.hx2 !== undefined ? { hx2: Number((n.hx2 + dx).toFixed(2)), hy2: Number((n.hy2 + dy).toFixed(2)) } : {})
        }))
      };
    }
    return { x: Number(((el.x || 0) + dx).toFixed(2)), y: Number(((el.y || 0) + dy).toFixed(2)) };
  };

  if (mode === 'distH' && list.length >= 3) {
    const sorted = [...list].sort((a, b) => (a.b.x + a.b.w / 2) - (b.b.x + b.b.w / 2));
    const minC = sorted[0].b.x + sorted[0].b.w / 2;
    const maxC = sorted[sorted.length - 1].b.x + sorted[sorted.length - 1].b.w / 2;
    const step = (maxC - minC) / (sorted.length - 1);
    sorted.forEach((it, idx) => {
      const targetC = minC + step * idx;
      const dx = targetC - (it.b.x + it.b.w / 2);
      const p = shiftEl(it.el, dx, 0);
      if (p) patches[it.el.id] = p;
    });
    return patches;
  }

  if (mode === 'distV' && list.length >= 3) {
    const sorted = [...list].sort((a, b) => (a.b.y + a.b.h / 2) - (b.b.y + b.b.h / 2));
    const minC = sorted[0].b.y + sorted[0].b.h / 2;
    const maxC = sorted[sorted.length - 1].b.y + sorted[sorted.length - 1].b.h / 2;
    const step = (maxC - minC) / (sorted.length - 1);
    sorted.forEach((it, idx) => {
      const targetC = minC + step * idx;
      const dy = targetC - (it.b.y + it.b.h / 2);
      const p = shiftEl(it.el, 0, dy);
      if (p) patches[it.el.id] = p;
    });
    return patches;
  }

  const refMinX = list.length === 1 ? 0 : Math.min(...list.map((i) => i.b.x));
  const refMaxX = list.length === 1 ? boardW : Math.max(...list.map((i) => i.b.x + i.b.w));
  const refMinY = list.length === 1 ? 0 : Math.min(...list.map((i) => i.b.y));
  const refMaxY = list.length === 1 ? boardH : Math.max(...list.map((i) => i.b.y + i.b.h));
  const refMidX = (refMinX + refMaxX) / 2;
  const refMidY = (refMinY + refMaxY) / 2;

  list.forEach(({ el, b }) => {
    let dx = 0, dy = 0;
    if (mode === 'left') dx = refMinX - b.x;
    else if (mode === 'centerH') dx = refMidX - (b.x + b.w / 2);
    else if (mode === 'right') dx = refMaxX - (b.x + b.w);
    else if (mode === 'top') dy = refMinY - b.y;
    else if (mode === 'centerV') dy = refMidY - (b.y + b.h / 2);
    else if (mode === 'bottom') dy = refMaxY - (b.y + b.h);
    const p = shiftEl(el, dx, dy);
    if (p) patches[el.id] = p;
  });
  return patches;
}

export function createTopperStickBridgeElement(targetEl, stickW = 4.5, stickH = 65) {
  const b = targetEl ? getElementBounds(targetEl) : { x: 80, y: 40, w: 40, h: 40 };
  const x = Number((b.x + b.w / 2 - stickW / 2).toFixed(1));
  const y = Number((b.y + b.h - 6).toFixed(1));
  return {
    id: mkBlossomId('stick'),
    type: 'shape',
    shapeId: 'rounded',
    lineRole: 'cut',
    name: `토퍼 막대 브릿지 (${stickW}×${stickH}mm)`,
    partNo: '',
    partSpec: '아크릴/종이 지지 막대',
    x, y,
    w: stickW,
    h: stickH,
    fill: '#E8DFD5',
    fillOpacity: 0.85,
    stroke: '#C84B31',
    strokeWidth: 0.7,
    material: 'paper_mermaid_350',
    fillMaterial: 'paper_mermaid_350',
    opacity: 0.95,
    rotate: 0
  };
}

export function createStepAndRepeatElements(sourceEl, cols = 2, rows = 2, gapMm = 6, boardW = 200, boardH = 150) {
  if (!sourceEl) return [];
  const b = getElementBounds(sourceEl);
  const stepX = b.w + Math.max(1, Number(gapMm) || 6);
  const stepY = b.h + Math.max(1, Number(gapMm) || 6);
  const created = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 0 && c === 0) continue;
      const dx = c * stepX;
      const dy = r * stepY;
      if (b.x + dx > boardW + 40 || b.y + dy > boardH + 40) continue;
      const clone = JSON.parse(JSON.stringify(sourceEl));
      clone.id = mkBlossomId('tile');
      clone.name = `${sourceEl.name || '복제'} (${r + 1}-${c + 1})`;
      if (clone.type === 'line') { clone.x1 += dx; clone.x2 += dx; clone.y1 += dy; clone.y2 += dy; }
      else if (clone.type === 'curve') { clone.x1 += dx; clone.x2 += dx; clone.cx += dx; clone.y1 += dy; clone.y2 += dy; clone.cy += dy; }
      else if (clone.type === 'freehand') { clone.points = (clone.points || []).map((p) => ({ x: Number((p.x + dx).toFixed(2)), y: Number((p.y + dy).toFixed(2)) })); }
      else if (clone.type === 'path') {
        clone.nodes = (clone.nodes || []).map((n) => ({
          ...n, x: Number((n.x + dx).toFixed(2)), y: Number((n.y + dy).toFixed(2)),
          ...(n.hx1 !== undefined ? { hx1: Number((n.hx1 + dx).toFixed(2)), hy1: Number((n.hy1 + dy).toFixed(2)) } : {}),
          ...(n.hx2 !== undefined ? { hx2: Number((n.hx2 + dx).toFixed(2)), hy2: Number((n.hy2 + dy).toFixed(2)) } : {})
        }));
      } else {
        clone.x = Number(((clone.x || 0) + dx).toFixed(2));
        clone.y = Number(((clone.y || 0) + dy).toFixed(2));
      }
      created.push(clone);
    }
  }
  return created;
}

export function buildIllustratorSvgString(project, upToStepIdx = -1, showPartNumbers = false, options = {}) {
  if (!project) return '';
  const { blueprintOnly = false, visibleLineRoles = { cut: true, print: true, score: true, guide: true } } = options;
  const bw = project.boardW || 200, bh = project.boardH || 150;
  const steps = project.steps || [];
  const limit = upToStepIdx >= 0 ? Math.min(steps.length, upToStepIdx + 1) : steps.length;
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  let body = '';
  for (let i = 0; i < limit; i++) {
    const st = steps[i];
    const layerId = `Layer_${String(i + 1).padStart(2, '0')}_${String(st.title || '').replace(/[^a-zA-Z0-9가-힣_-]/g, '_').slice(0, 24)}`;
    body += `  <g id="${esc(layerId)}">\n`;
    (st.elements || []).forEach((el) => {
      if (el.hidden) return;
      const role = el.lineRole || 'print';
      if (visibleLineRoles[role] === false) return;
      const roleMeta = LINE_ROLE_META[role] || LINE_ROLE_META.print;
      const dashAttr = roleMeta.dash ? ` stroke-dasharray="${roleMeta.dash}"` : '';
      const b = getElementBounds(el);
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const tf = el.rotate ? ` transform="rotate(${el.rotate} ${cx.toFixed(2)} ${cy.toFixed(2)})"` : '';
      const op = ` opacity="${blueprintOnly ? 1 : (el.opacity ?? 1)}"`;
      const strokeVal = blueprintOnly ? roleMeta.stroke : (el.stroke || roleMeta.stroke);
      const swVal = blueprintOnly ? (role === 'cut' ? 0.4 : 0.65) : (el.strokeWidth || 1.2);
      const fillVal = blueprintOnly || el.shapeId === 'punch_hole' ? 'none' : (el.fill || 'none');

      if (el.type === 'line') body += `    <line id="${esc(el.name || el.id)}" x1="${el.x1}" y1="${el.y1}" x2="${el.x2}" y2="${el.y2}" stroke="${strokeVal}" stroke-width="${swVal}"${dashAttr} stroke-linecap="round"${op}${tf} />\n`;
      else if (el.type === 'curve') body += `    <path id="${esc(el.name || el.id)}" d="M ${el.x1} ${el.y1} Q ${el.cx} ${el.cy} ${el.x2} ${el.y2}" fill="none" stroke="${strokeVal}" stroke-width="${swVal}"${dashAttr} stroke-linecap="round"${op}${tf} />\n`;
      else if (el.type === 'path') body += `    <path id="${esc(el.name || el.id)}" d="${nodesToSvgPath(el.nodes || [], Boolean(el.closed))}" fill="${el.closed ? fillVal : 'none'}" stroke="${strokeVal}" stroke-width="${swVal}"${dashAttr} stroke-linecap="round" stroke-linejoin="round"${op}${tf} />\n`;
      else if (el.type === 'freehand') body += `    <path id="${esc(el.name || el.id)}" d="${pointsToSmoothSvgPath(el.points || [], Boolean(el.closed))}" fill="none" stroke="${strokeVal}" stroke-width="${swVal}"${dashAttr} stroke-linecap="round"${op}${tf} />\n`;
      else if (el.type === 'shape') {
        const d = getCraftShapePathD(el.shapeId, el.x, el.y, el.w, el.h);
        if (el.shapeId === 'circle' || el.shapeId === 'punch_hole') body += `    <circle id="${esc(el.name || el.id)}" cx="${cx}" cy="${cy}" r="${Math.min(el.w, el.h) / 2}" fill="${fillVal}" fill-opacity="${blueprintOnly ? 0 : (el.fillOpacity ?? 0.85)}" stroke="${strokeVal}" stroke-width="${swVal}"${dashAttr}${op}${tf} />\n`;
        else if (el.shapeId === 'ellipse') body += `    <ellipse id="${esc(el.name || el.id)}" cx="${cx}" cy="${cy}" rx="${el.w / 2}" ry="${el.h / 2}" fill="${fillVal}" fill-opacity="${blueprintOnly ? 0 : (el.fillOpacity ?? 0.85)}" stroke="${strokeVal}" stroke-width="${swVal}"${dashAttr}${op}${tf} />\n`;
        else if (d) body += `    <path id="${esc(el.name || el.id)}" d="${d}" fill="${fillVal}" fill-opacity="${blueprintOnly ? 0 : (el.fillOpacity ?? 0.85)}" stroke="${strokeVal}" stroke-width="${swVal}"${dashAttr}${op}${tf} />\n`;
        else body += `    <rect id="${esc(el.name || el.id)}" x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}" rx="${(Math.min(el.w, el.h) * 0.06).toFixed(2)}" fill="${fillVal}" fill-opacity="${blueprintOnly ? 0 : (el.fillOpacity ?? 0.85)}" stroke="${strokeVal}" stroke-width="${swVal}"${dashAttr}${op}${tf} />\n`;
      } else if (el.type === 'compound_path' && el.d) {
        const ob = el.origBounds || { x: el.x || 0, y: el.y || 0, w: el.w || 50, h: el.h || 50 };
        const sx = (el.w || ob.w) / Math.max(0.5, ob.w);
        const sy = (el.h || ob.h) / Math.max(0.5, ob.h);
        body += `    <g id="${esc(el.name || el.id)}" transform="translate(${((el.x || 0) - ob.x * sx).toFixed(2)} ${((el.y || 0) - ob.y * sy).toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})"${op}><path d="${el.d}" fill="${blueprintOnly ? 'none' : (el.fill || '#1C1917')}" fill-rule="evenodd" stroke="${blueprintOnly ? roleMeta.stroke : 'none'}" stroke-width="${blueprintOnly ? 0.35 : 0}" /></g>\n`;
      } else if (el.type === 'text') body += `    <text id="${esc(el.name || el.id)}" x="${(el.x + (el.w || 60) / 2).toFixed(2)}" y="${(el.y + (el.h || 12) * 0.75).toFixed(2)}" text-anchor="middle" fill="${blueprintOnly ? 'none' : (el.color || '#1C1917')}" stroke="${blueprintOnly ? roleMeta.stroke : 'none'}" stroke-width="${blueprintOnly ? 0.35 : 0}" font-size="${el.fontSize || 9}" font-weight="700" letter-spacing="${el.letterSpacing || 0.4}"${op}${tf}>${esc(el.text)}</text>\n`;
      else if (el.type === 'png' && el.src) body += `    <image id="${esc(el.name || el.id)}" href="${el.src}" x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}" preserveAspectRatio="xMidYMid meet"${op}${tf} />\n`;

      if (showPartNumbers && el.partNo) {
        const px = cx + (Number(el.calloutDx) || 0), py = cy + (Number(el.calloutDy) || 0);
        body += `    <g id="PartNo_${esc(el.partNo)}"><circle cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" r="3.3" fill="#FFFFFF" stroke="#1C1917" stroke-width="0.42" /><text x="${px.toFixed(2)}" y="${(py + 1.2).toFixed(2)}" text-anchor="middle" font-size="3.2" font-weight="700" fill="#1C1917">${esc(el.partNo)}</text></g>\n`;
      }
    });
    body += `  </g>\n`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${bw}mm" height="${bh}mm" viewBox="0 0 ${bw} ${bh}">\n${body}</svg>`;
}

const ATELIER_KEYFRAMES = `
@keyframes baDrawStroke { from { stroke-dashoffset: 102; } to { stroke-dashoffset: 0; } }
@keyframes baStackDrop { 0% { opacity: 0; transform: translate3d(0, -12px, 0); } 100% { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes baFilmSweep { 0% { opacity: 0; clip-path: inset(0 100% 0 0); } 100% { opacity: 1; clip-path: inset(0 0 0 0); } }
@keyframes baFadeSettle { 0% { opacity: 0; } 100% { opacity: 1; } }
@keyframes baPrismTwinkle { 0%, 100% { opacity: 0.35; transform: scale(0.82); } 50% { opacity: 0.95; transform: scale(1.18); } }
`;

// =====================================================================
// 메인 프로 인터랙티브 캔버스 v5.0 (올가미 · 프로 스케치 · 미러 대칭 · 채우기 · 지우개 · 회전 핸들 · 백지 온보딩)
// =====================================================================
export function BlossomBlueprintCanvas({
  steps = [],
  activeStepIdx = 0,
  workflow = 'glass',
  viewMode = '2d',
  renderStyle = 'design',
  showPartNumbers = true,
  showDimensions = true,
  visibleLineRoles = { cut: true, print: true, score: true, guide: true },
  customTextures = [],
  explodePct = 0,
  focusCurrentOnly = false,
  boardW = 200,
  boardH = 150,
  boardBg = '#FFFFFF',
  boardGrid = true,
  snapMm = 1,
  zoom = 1,
  pan = { x: 0, y: 0 },
  onZoomChange,
  onPanChange,
  underlayImage = '',
  underlayOpacity = 0.35,
  activeTool = 'select', // select | lasso | node_edit | pen | sketch | eraser | bucket | line | curve | shape | text | eyedropper | hand
  nodeEditAction = 'move', // move | add | delete | smooth
  activeStrokeDash = 'solid', // solid | dashed | dotted
  onConvertToPath,
  activeShapeId = 'arch',
  activeBrush = 'calligraphy', // pencil | calligraphy | marker | watercolor
  brushStabilizer = 55, // 0~100
  autoVectorPath = true,
  quickShapeEnabled = true,
  penOnlyDraw = false,
  mirrorMode = 'none', // none | vertical | horizontal | quad
  activeMaterial = 'glass_marble',
  activeLineRole = 'print',
  activeColor = '#D9A679',
  activeGradient = { enabled: false, color2: '#F4E6D4', angle: 135 },
  activeStrokeColor = '#22201E',
  activeStrokeWidth = 1.4,
  activeOpacity = 0.85,
  selectedElIds = [],
  onSelectElements,
  onAddElements,
  onUpdateElement,
  onUpdateElementsBulk,
  onDeleteElement,
  onEyedropElement,
  onQuickStartAction, // 'sketch' | 'shape' | 'trace'
  animTriggerKey = 0,
  readOnly = false,
  svgExportRef = null,
  logoDataUrl = '',
  orbitTilt = 52,
  orbitYaw = -30,
  onOrbitChange,
  isDark = false,
  craftMeta = {},
  studioProfile = null
}) {
  const craftAccent = studioProfile?.accent || '#C47B6A';
  const activeBrushList = Array.isArray(studioProfile?.brushes) && studioProfile.brushes.length > 0 ? studioProfile.brushes : SKETCH_BRUSHES;
  const internalSvgRef = useRef(null);
  const svgRef = svgExportRef || internalSvgRef;
  const [draftEl, setDraftEl] = useState(null);
  const [penNodes, setPenNodes] = useState([]);
  const [penCursor, setPenCursor] = useState(null);
  const [penDraggingIdx, setPenDraggingIdx] = useState(-1);
  const [lassoPts, setLassoPts] = useState([]);
  const [marqueeBox, setMarqueeBox] = useState(null);
  const [snapGuide, setSnapGuide] = useState({ v: null, h: null });
  const [stabTether, setStabTether] = useState(null); // { penX, penY, rawX, rawY, r }
  const [quickShapeBadge, setQuickShapeBadge] = useState('');

  const interactRef = useRef(null);
  const panDragRef = useRef(null);
  const orbitDragRef = useRef(null);
  const erasingRef = useRef(false);
  const smoothPtRef = useRef(null);
  const holdTimerRef = useRef(null);
  const draftPointsRef = useRef([]);
  const activePointersRef = useRef(new Map());
  const pinchStateRef = useRef(null);

  const clearHoldTimer = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  // Procreate-style QuickShape 분석기 (그린 후 0.45초 멈추면 완벽한 직선 / 원·타원으로 자동 스냅!)
  const trySnapQuickShape = () => {
    const pts = draftPointsRef.current;
    if (!quickShapeEnabled || !pts || pts.length < 5) return;
    const first = pts[0], last = pts[pts.length - 1];
    let pathLen = 0, minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (i > 0) pathLen += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
    }
    if (pathLen < 12) return;
    const chord = Math.hypot(last.x - first.x, last.y - first.y);
    const diag = Math.hypot(maxX - minX, maxY - minY);

    // 1) 직선 판별: 현 길이 / 경로 길이 >= 0.89
    if (chord / Math.max(1, pathLen) >= 0.89) {
      setDraftEl((prev) => {
        if (!prev || prev.type !== 'freehand') return prev;
        return {
          id: mkBlossomId('ln'),
          type: 'line',
          lineRole: prev.lineRole,
          name: 'QuickShape 직선',
          partNo: '',
          partSpec: prev.partSpec,
          x1: first.x, y1: first.y, x2: last.x, y2: last.y,
          stroke: prev.stroke, strokeWidth: prev.strokeWidth, strokeDash: 'solid',
          material: prev.material, opacity: prev.opacity
        };
      });
      setQuickShapeBadge('직선 자동 보정됨');
      setTimeout(() => setQuickShapeBadge(''), 1400);
      return;
    }

    // 2) 닫힌 원 / 타원 판별
    if (diag > 14 && chord < diag * 0.34 && pathLen > diag * 2.1) {
      const w = Math.max(6, Number((maxX - minX).toFixed(1)));
      const h = Math.max(6, Number((maxY - minY).toFixed(1)));
      const isCircle = Math.abs(w - h) / Math.max(w, h) < 0.22;
      const s = Number(((w + h) / 2).toFixed(1));
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      setDraftEl((prev) => {
        if (!prev || prev.type !== 'freehand') return prev;
        return {
          id: mkBlossomId('sh'),
          type: 'shape',
          shapeId: isCircle ? 'circle' : 'ellipse',
          lineRole: prev.lineRole,
          name: isCircle ? 'QuickShape 정원' : 'QuickShape 타원',
          partNo: nextPartNumberStr,
          partSpec: prev.partSpec,
          x: Number((cx - (isCircle ? s : w) / 2).toFixed(1)),
          y: Number((cy - (isCircle ? s : h) / 2).toFixed(1)),
          w: isCircle ? s : w,
          h: isCircle ? s : h,
          fill: 'none',
          stroke: prev.stroke, strokeWidth: prev.strokeWidth, strokeDash: 'solid',
          material: prev.material, fillMaterial: prev.material,
          opacity: prev.opacity, fillOpacity: 0, rotate: 0
        };
      });
      setQuickShapeBadge(isCircle ? '정원 자동 보정됨' : '타원 자동 보정됨');
      setTimeout(() => setQuickShapeBadge(''), 1400);
    }
  };

  const primarySelId = selectedElIds[0] || '';
  const safeZoom = Math.max(0.25, Math.min(4, Number(zoom) || 1));
  const vbW = boardW / safeZoom, vbH = boardH / safeZoom;
  const vbX = (boardW - vbW) / 2 - (pan?.x || 0), vbY = (boardH - vbH) / 2 - (pan?.y || 0);

  const snapVal = (v) => {
    const s = Number(snapMm) || 0;
    return s > 0 ? Number((Math.round(v / s) * s).toFixed(2)) : Number(v.toFixed(2));
  };

  const toBoardMm = (clientX, clientY, disableSnap = false) => {
    const svg = svgRef.current;
    if (!svg) return { x: boardW / 2, y: boardH / 2 };
    const r = svg.getBoundingClientRect();
    const rx = vbX + ((clientX - r.left) / Math.max(1, r.width)) * vbW;
    const ry = vbY + ((clientY - r.top) / Math.max(1, r.height)) * vbH;
    return disableSnap ? { x: Number(rx.toFixed(2)), y: Number(ry.toFixed(2)) } : { x: snapVal(rx), y: snapVal(ry) };
  };

  const nextPartNumberStr = useMemo(() => {
    let maxN = 0;
    steps.forEach((st) => (st.elements || []).forEach((el) => {
      const n = parseInt(String(el.partNo || ''), 10);
      if (Number.isFinite(n) && n > maxN) maxN = n;
    }));
    return String(maxN + 1);
  }, [steps]);

  const materialLabelById = (mId) => {
    const cTex = customTextures.find((t) => `custom_${t.id}` === mId);
    if (cTex) return `커스텀 재질: ${cTex.name}`;
    return ALL_MATERIALS.find((m) => m.id === mId)?.label || '';
  };

  const emitWithMirror = (el) => {
    const items = buildMirroredElements(el, mirrorMode, boardW, boardH);
    onAddElements?.(items);
  };

  const commitPenPath = (closed = false) => {
    if (penNodes.length >= 2) {
      emitWithMirror({
        id: mkBlossomId('path'), type: 'path', lineRole: activeLineRole,
        name: closed ? '펜 벡터 도형' : '펜 베지어 선',
        partNo: closed ? nextPartNumberStr : '', partSpec: materialLabelById(activeMaterial),
        closed, nodes: penNodes,
        fill: closed ? activeColor : 'none',
        fillGradient: closed && activeGradient?.enabled ? { ...activeGradient, color1: activeColor } : null,
        stroke: activeMaterial === 'leadline' ? activeStrokeColor : (closed ? activeStrokeColor : activeColor),
        strokeWidth: activeStrokeWidth, strokeDash: activeStrokeDash, material: activeMaterial, fillMaterial: activeMaterial,
        opacity: activeOpacity, fillOpacity: closed ? activeOpacity : 0, rotate: 0
      });
    }
    setPenNodes([]); setPenCursor(null); setPenDraggingIdx(-1);
  };

  const handleWheel = (e) => {
    if (viewMode !== '2d' || !onZoomChange) return;
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      onZoomChange(Number(Math.max(0.35, Math.min(4, safeZoom * (e.deltaY < 0 ? 1.12 : 0.89))).toFixed(2)));
    }
  };

  const handleBoardPointerDown = (e) => {
    if (readOnly || viewMode !== '2d') return;
    // 멀티터치 포인터 추적 (두 손가락 핀치 줌 & 2-Finger 팬 제스처)
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    if (activePointersRef.current.size === 2) {
      clearHoldTimer();
      setDraftEl(null);
      setStabTether(null);
      setLassoPts([]);
      setMarqueeBox(null);
      interactRef.current = null;
      panDragRef.current = null;
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      pinchStateRef.current = { initDist: Math.max(10, dist), initZoom: safeZoom, midX, midY, initPan: { ...(pan || { x: 0, y: 0 }) } };
      return;
    }

    // 애플펜슬 전용 모드 ON: 손가락 터치는 자연스럽게 화면 이동(팬)으로 동작
    if (penOnlyDraw && e.pointerType === 'touch' && ['sketch', 'pen', 'line', 'curve', 'shape'].includes(activeTool)) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      panDragRef.current = { sx: e.clientX, sy: e.clientY, initPan: { ...(pan || { x: 0, y: 0 }) } };
      return;
    }

    if (activeTool === 'hand' || e.button === 1 || e.altKey) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      panDragRef.current = { sx: e.clientX, sy: e.clientY, initPan: { ...(pan || { x: 0, y: 0 }) } };
      return;
    }
    const rawPt = toBoardMm(e.clientX, e.clientY, activeTool === 'sketch' || activeTool === 'lasso');
    const pt = toBoardMm(e.clientX, e.clientY);

    if (activeTool === 'eraser') {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      erasingRef.current = true;
      return;
    }

    if (activeTool === 'lasso') {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setLassoPts([rawPt]);
      return;
    }

    if (activeTool === 'pen') {
      e.stopPropagation();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      if (penNodes.length >= 3 && Math.hypot(pt.x - penNodes[0].x, pt.y - penNodes[0].y) < 3.5 / safeZoom) {
        commitPenPath(true);
        return;
      }
      const nextIdx = penNodes.length;
      setPenNodes((prev) => [...prev, { x: pt.x, y: pt.y }]);
      setPenDraggingIdx(nextIdx);
      return;
    }

    if (activeTool === 'select') {
      if (e.target === e.currentTarget || e.target.dataset?.boardBg === '1') {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onSelectElements?.([]);
        setMarqueeBox({ x1: rawPt.x, y1: rawPt.y, x2: rawPt.x, y2: rawPt.y });
      }
      return;
    }

    if (['node_edit', 'eyedropper', 'bucket'].includes(activeTool)) {
      if (e.target === e.currentTarget || e.target.dataset?.boardBg === '1') onSelectElements?.([]);
      return;
    }

    e.currentTarget.setPointerCapture?.(e.pointerId);

    if (activeTool === 'text') {
      emitWithMirror({
        id: mkBlossomId('txt'), type: 'text', lineRole: activeLineRole,
        name: '레터링', partNo: nextPartNumberStr, partSpec: materialLabelById(activeMaterial),
        x: Math.max(4, pt.x - 32), y: Math.max(4, pt.y - 6), w: 64, h: 14,
        text: 'BLOSSOM', fontSize: 10.5, letterSpacing: 0.6, fontId: 'display_serif',
        color: activeColor, material: activeMaterial, opacity: activeOpacity, rotate: 0
      });
      return;
    }

    if (activeTool === 'sketch') {
      smoothPtRef.current = rawPt;
      draftPointsRef.current = [rawPt];
      clearHoldTimer();
      const bMeta = activeBrushList.find((b) => b.id === activeBrush) || activeBrushList[0];
      const pressureBoost = e.pointerType === 'pen' && e.pressure > 0 ? (0.55 + e.pressure * 0.9) : 1;
      setDraftEl({
        id: mkBlossomId('sk'), type: 'freehand', lineRole: activeLineRole,
        name: `${bMeta.label}`, brushType: activeBrush, partNo: '',
        partSpec: `${bMeta.label} 스케치`,
        points: [rawPt],
        stroke: activeMaterial === 'leadline' ? activeStrokeColor : activeColor,
        strokeWidth: Number((activeStrokeWidth * pressureBoost).toFixed(2)),
        material: activeMaterial,
        opacity: activeBrush === 'watercolor' ? Math.min(0.48, activeOpacity) : activeBrush === 'pencil' ? Math.min(0.86, activeOpacity) : activeOpacity
      });
    } else if (activeTool === 'line') {
      setDraftEl({ id: mkBlossomId('ln'), type: 'line', lineRole: activeLineRole, name: '직선', partNo: '', partSpec: materialLabelById(activeMaterial), x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y, stroke: activeMaterial === 'leadline' ? activeStrokeColor : activeColor, strokeWidth: activeStrokeWidth, strokeDash: activeStrokeDash, material: activeMaterial, opacity: activeOpacity });
    } else if (activeTool === 'curve') {
      setDraftEl({ id: mkBlossomId('cv'), type: 'curve', lineRole: activeLineRole, name: '아치 곡선', partNo: '', partSpec: materialLabelById(activeMaterial), x1: pt.x, y1: pt.y, cx: pt.x, cy: pt.y - 12, x2: pt.x, y2: pt.y, stroke: activeMaterial === 'leadline' ? activeStrokeColor : activeColor, strokeWidth: activeStrokeWidth, strokeDash: activeStrokeDash, material: activeMaterial, opacity: activeOpacity });
    } else if (activeTool === 'shape') {
      const isPunch = activeShapeId === 'punch_hole';
      setDraftEl({
        id: mkBlossomId('sh'), type: 'shape', lineRole: isPunch ? 'cut' : activeLineRole,
        name: CRAFT_SHAPES.find((s) => s.id === activeShapeId)?.label || '도형',
        partNo: nextPartNumberStr, partSpec: isPunch ? '펀치 타공' : materialLabelById(activeMaterial),
        shapeId: activeShapeId, originX: pt.x, originY: pt.y,
        x: pt.x, y: pt.y, w: isPunch ? (craftMeta.punchMm || 6) : 2, h: isPunch ? (craftMeta.punchMm || 6) : 2,
        fill: activeShapeId === 'frame_arch' ? 'none' : activeColor,
        fillGradient: !isPunch && activeShapeId !== 'frame_arch' && activeGradient?.enabled ? { ...activeGradient, color1: activeColor } : null,
        stroke: isPunch ? '#C84B31' : activeStrokeColor,
        strokeWidth: activeStrokeWidth, strokeDash: activeStrokeDash, material: activeMaterial, fillMaterial: activeMaterial,
        opacity: activeOpacity, fillOpacity: activeMaterial.startsWith('glass_') ? Math.min(0.8, activeOpacity) : activeOpacity, rotate: 0
      });
    }
  };

  const handleBoardPointerMove = (e) => {
    if (readOnly || viewMode !== '2d') return;
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    }
    // 두 손가락 핀치 줌 & 2-Finger 팬 실시간 처리
    if (activePointersRef.current.size === 2 && pinchStateRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const ps = pinchStateRef.current;
      const nextZoom = Number(Math.max(0.35, Math.min(4.0, ps.initZoom * (dist / ps.initDist))).toFixed(2));
      onZoomChange?.(nextZoom);
      const r = svgRef.current?.getBoundingClientRect();
      if (r && r.width > 0 && onPanChange) {
        const curVbW = boardW / nextZoom;
        const curVbH = boardH / nextZoom;
        onPanChange({
          x: Number((ps.initPan.x + ((midX - ps.midX) / r.width) * curVbW).toFixed(2)),
          y: Number((ps.initPan.y + ((midY - ps.midY) / r.height) * curVbH).toFixed(2))
        });
      }
      return;
    }

    if (panDragRef.current && onPanChange) {
      const r = svgRef.current?.getBoundingClientRect();
      if (r && r.width > 0) {
        onPanChange({
          x: Number((panDragRef.current.initPan.x + ((e.clientX - panDragRef.current.sx) / r.width) * vbW).toFixed(2)),
          y: Number((panDragRef.current.initPan.y + ((e.clientY - panDragRef.current.sy) / r.height) * vbH).toFixed(2))
        });
      }
      return;
    }

    const rawPt = toBoardMm(e.clientX, e.clientY, true);
    const pt = toBoardMm(e.clientX, e.clientY);

    if (activeTool === 'lasso' && lassoPts.length > 0) {
      const last = lassoPts[lassoPts.length - 1];
      if (Math.hypot(rawPt.x - last.x, rawPt.y - last.y) > 1.2) setLassoPts((p) => [...p, rawPt]);
      return;
    }

    if (marqueeBox) {
      setMarqueeBox((m) => ({ ...m, x2: rawPt.x, y2: rawPt.y }));
      return;
    }

    if (activeTool === 'pen') {
      if (penDraggingIdx >= 0) {
        setPenNodes((prev) => prev.map((nd, idx) => {
          if (idx !== penDraggingIdx) return nd;
          const dx = pt.x - nd.x, dy = pt.y - nd.y;
          if (Math.hypot(dx, dy) < 1.0) return nd;
          return { ...nd, hx2: Number((nd.x + dx).toFixed(2)), hy2: Number((nd.y + dy).toFixed(2)), hx1: Number((nd.x - dx).toFixed(2)), hy1: Number((nd.y - dy).toFixed(2)) };
        }));
      } else if (penNodes.length > 0) setPenCursor(pt);
      return;
    }

    if (interactRef.current) {
      const it = interactRef.current, dx = pt.x - it.startPt.x, dy = pt.y - it.startPt.y, orig = it.origEl;
      if (it.mode === 'move_multi' && it.origMap) {
        const patches = {};
        Object.entries(it.origMap).forEach(([id, el]) => {
          if (el.type === 'line') patches[id] = { x1: snapVal(el.x1 + dx), y1: snapVal(el.y1 + dy), x2: snapVal(el.x2 + dx), y2: snapVal(el.y2 + dy) };
          else if (el.type === 'curve') patches[id] = { x1: snapVal(el.x1 + dx), y1: snapVal(el.y1 + dy), cx: snapVal(el.cx + dx), cy: snapVal(el.cy + dy), x2: snapVal(el.x2 + dx), y2: snapVal(el.y2 + dy) };
          else if (el.type === 'freehand') patches[id] = { points: (el.points || []).map((p) => ({ x: snapVal(p.x + dx), y: snapVal(p.y + dy) })) };
          else if (el.type === 'path') {
            patches[id] = {
              nodes: (el.nodes || []).map((n) => ({
                ...n, x: snapVal(n.x + dx), y: snapVal(n.y + dy),
                ...(n.hx1 !== undefined ? { hx1: snapVal(n.hx1 + dx), hy1: snapVal(n.hy1 + dy) } : {}),
                ...(n.hx2 !== undefined ? { hx2: snapVal(n.hx2 + dx), hy2: snapVal(n.hy2 + dy) } : {})
              }))
            };
          } else {
            let nx = (el.x || 0) + dx, ny = (el.y || 0) + dy;
            if (Object.keys(it.origMap).length === 1) {
              let gv = null, gh = null;
              const elW = el.w || 0, elH = el.h || 0;
              const cx = nx + elW / 2, cy = ny + elH / 2;
              if (Math.abs(cx - boardW / 2) < 2.0) { nx = boardW / 2 - elW / 2; gv = boardW / 2; }
              if (Math.abs(cy - boardH / 2) < 2.0) { ny = boardH / 2 - elH / 2; gh = boardH / 2; }
              // 형제 오브젝트 중앙/가장자리 일러스트 스마트 가이드 스냅
              const siblings = (steps[activeStepIdx]?.elements || []).filter((s) => s.id !== id && !s.hidden);
              for (const sib of siblings) {
                const sb = getElementBounds(sib);
                const scx = sb.x + sb.w / 2, scy = sb.y + sb.h / 2;
                if (gv === null && Math.abs(cx - scx) < 1.8) { nx = scx - elW / 2; gv = scx; }
                else if (gv === null && Math.abs(nx - sb.x) < 1.5) { nx = sb.x; gv = sb.x; }
                if (gh === null && Math.abs(cy - scy) < 1.8) { ny = scy - elH / 2; gh = scy; }
                else if (gh === null && Math.abs(ny - sb.y) < 1.5) { ny = sb.y; gh = sb.y; }
              }
              setSnapGuide({ v: gv, h: gh });
            }
            patches[id] = { x: snapVal(nx), y: snapVal(ny) };
          }
        });
        onUpdateElementsBulk?.(patches, false);
      } else if (it.mode === 'resize') {
        let nw = Math.max(3, snapVal((orig.w || 20) + dx)), nh = Math.max(3, snapVal((orig.h || 20) + dy));
        if (e.shiftKey && orig.w && orig.h) nh = Number((nw * (orig.h / orig.w)).toFixed(2));
        onUpdateElement?.(orig.id, { w: nw, h: nh }, false);
      } else if (it.mode === 'rotate') {
        const b = getElementBounds(orig);
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        const deg = Math.round((Math.atan2(rawPt.y - cy, rawPt.x - cx) * 180) / Math.PI + 90);
        const snapped = e.shiftKey ? Math.round(deg / 15) * 15 : deg;
        onUpdateElement?.(orig.id, { rotate: snapped }, false);
      } else if (it.mode === 'curve_cp') onUpdateElement?.(orig.id, { cx: pt.x, cy: pt.y }, false);
      else if (it.mode === 'curve_p1') onUpdateElement?.(orig.id, { x1: pt.x, y1: pt.y }, false);
      else if (it.mode === 'curve_p2') onUpdateElement?.(orig.id, { x2: pt.x, y2: pt.y }, false);
      else if (it.mode === 'path_node') {
        onUpdateElement?.(orig.id, {
          nodes: (orig.nodes || []).map((n, i) => {
            if (i !== it.nodeIdx) return n;
            const ddx = pt.x - n.x, ddy = pt.y - n.y;
            return { ...n, x: pt.x, y: pt.y, ...(n.hx1 !== undefined ? { hx1: Number((n.hx1 + ddx).toFixed(2)), hy1: Number((n.hy1 + ddy).toFixed(2)) } : {}), ...(n.hx2 !== undefined ? { hx2: Number((n.hx2 + ddx).toFixed(2)), hy2: Number((n.hy2 + ddy).toFixed(2)) } : {}) };
          })
        }, false);
      } else if (it.mode === 'path_h1' || it.mode === 'path_h2') {
        onUpdateElement?.(orig.id, {
          nodes: (orig.nodes || []).map((n, i) => {
            if (i !== it.nodeIdx) return n;
            const oppX = Number((n.x * 2 - pt.x).toFixed(2));
            const oppY = Number((n.y * 2 - pt.y).toFixed(2));
            if (it.mode === 'path_h1') {
              return e.altKey ? { ...n, hx1: pt.x, hy1: pt.y } : { ...n, hx1: pt.x, hy1: pt.y, hx2: oppX, hy2: oppY };
            }
            return e.altKey ? { ...n, hx2: pt.x, hy2: pt.y } : { ...n, hx2: pt.x, hy2: pt.y, hx1: oppX, hy1: oppY };
          })
        }, false);
      } else if (it.mode === 'fh_node') {
        onUpdateElement?.(orig.id, { points: (orig.points || []).map((p, i) => (i === it.nodeIdx ? { x: pt.x, y: pt.y } : p)) }, false);
      }
      return;
    }

    if (!draftEl) return;
    if (draftEl.type === 'freehand') {
      // 프로급 풀드-스트링(Lazy Brush) + 속도 적응형 하이브리드 손떨림 방지 엔진
      const stab = Math.max(0, Math.min(100, Number(brushStabilizer) || 0));
      const prev = smoothPtRef.current || rawPt;
      const dx = rawPt.x - prev.x;
      const dy = rawPt.y - prev.y;
      const dist = Math.hypot(dx, dy);

      // 풀드-스트링 반경(mm): 강도 0% -> 0mm, 강도 100% -> 7.5mm (줌 비례 보정)
      const stringR = stab <= 5 ? 0 : ((stab / 100) * 7.2) / safeZoom;
      let sp = prev;

      if (stab === 0) {
        sp = rawPt;
        setStabTether(null);
      } else if (dist > stringR) {
        // 끈이 팽팽해지면 끄트머리를 부드럽게 당겨 미세 손떨림 완벽 차단
        const pullX = rawPt.x - (dx / dist) * stringR;
        const pullY = rawPt.y - (dy / dist) * stringR;
        const alpha = Math.max(0.18, 1 - stab * 0.0072);
        sp = {
          x: Number((prev.x + (pullX - prev.x) * alpha).toFixed(2)),
          y: Number((prev.y + (pullY - prev.y) * alpha).toFixed(2))
        };
        setStabTether({ penX: sp.x, penY: sp.y, rawX: rawPt.x, rawY: rawPt.y, r: stringR });
      } else {
        // 스트링 반경 안의 미세 떨림은 무시하고 커서 가이드만 표시
        setStabTether({ penX: prev.x, penY: prev.y, rawX: rawPt.x, rawY: rawPt.y, r: stringR });
      }

      smoothPtRef.current = sp;
      const minGap = 0.38 + (stab / 100) * 1.1;
      const last = draftEl.points[draftEl.points.length - 1];
      if (!last || Math.hypot(sp.x - last.x, sp.y - last.y) > minGap) {
        draftPointsRef.current = [...draftPointsRef.current, sp];
        setDraftEl((d) => (d && d.type === 'freehand' ? { ...d, points: [...d.points, sp] } : d));
        // 움직이는 동안 QuickShape 홀드 타이머 리셋
        clearHoldTimer();
        if (quickShapeEnabled) {
          holdTimerRef.current = setTimeout(trySnapQuickShape, 440);
        }
      }
    } else if (draftEl.type === 'line') {
      let tx = pt.x, ty = pt.y;
      if (e.shiftKey) {
        const ang = Math.round(Math.atan2(ty - draftEl.y1, tx - draftEl.x1) / (Math.PI / 12)) * (Math.PI / 12);
        const len = Math.hypot(tx - draftEl.x1, ty - draftEl.y1);
        tx = snapVal(draftEl.x1 + Math.cos(ang) * len); ty = snapVal(draftEl.y1 + Math.sin(ang) * len);
      }
      setDraftEl((prev) => ({ ...prev, x2: tx, y2: ty }));
    } else if (draftEl.type === 'curve') {
      const dist = Math.hypot(pt.x - draftEl.x1, pt.y - draftEl.y1);
      setDraftEl((prev) => ({ ...prev, x2: pt.x, y2: pt.y, cx: snapVal((draftEl.x1 + pt.x) / 2), cy: snapVal((draftEl.y1 + pt.y) / 2 - Math.min(28, dist * 0.3)) }));
    } else if (draftEl.type === 'shape' && draftEl.shapeId !== 'punch_hole') {
      let x = Math.min(draftEl.originX, pt.x), y = Math.min(draftEl.originY, pt.y);
      let w = Math.max(3, Math.abs(pt.x - draftEl.originX)), h = Math.max(3, Math.abs(pt.y - draftEl.originY));
      if (e.shiftKey) { const s = Math.max(w, h); w = s; h = s; }
      setDraftEl((prev) => ({ ...prev, x: snapVal(x), y: snapVal(y), w: snapVal(w), h: snapVal(h) }));
    }
  };

  const handleBoardPointerUp = (e) => {
    if (e?.pointerId !== undefined) activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) pinchStateRef.current = null;
    clearHoldTimer();
    setStabTether(null);
    erasingRef.current = false;
    smoothPtRef.current = null;
    if (panDragRef.current) { panDragRef.current = null; return; }
    if (penDraggingIdx >= 0) { setPenDraggingIdx(-1); return; }
    if (interactRef.current) { interactRef.current = null; setSnapGuide({ v: null, h: null }); return; }

    // 올가미 선택 확정
    if (lassoPts.length >= 3) {
      const curEls = (steps[activeStepIdx]?.elements || []).filter((el) => !el.hidden && !el.locked);
      const picked = curEls.filter((el) => {
        const b = getElementBounds(el);
        return isPointInPolygon({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, lassoPts);
      }).map((el) => el.id);
      onSelectElements?.(picked);
      setLassoPts([]);
      return;
    }
    setLassoPts([]);

    // 드래그 박스(Marquee) 다중 선택 확정
    if (marqueeBox) {
      const minX = Math.min(marqueeBox.x1, marqueeBox.x2), maxX = Math.max(marqueeBox.x1, marqueeBox.x2);
      const minY = Math.min(marqueeBox.y1, marqueeBox.y2), maxY = Math.max(marqueeBox.y1, marqueeBox.y2);
      if (maxX - minX > 2 || maxY - minY > 2) {
        const curEls = (steps[activeStepIdx]?.elements || []).filter((el) => !el.hidden && !el.locked);
        const picked = curEls.filter((el) => {
          const b = getElementBounds(el);
          const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
          return cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
        }).map((el) => el.id);
        onSelectElements?.(picked);
      }
      setMarqueeBox(null);
      return;
    }

    if (!draftEl) return;
    const finalized = { ...draftEl };
    delete finalized.originX; delete finalized.originY;
    setDraftEl(null);
    if (finalized.type === 'freehand') {
      const stab = Math.max(0, Math.min(100, Number(brushStabilizer) || 0));
      const chaikinPasses = stab >= 70 ? 2 : stab >= 25 ? 1 : 0;
      const eps = 0.25 + (stab / 100) * 1.35;
      const smoothed = chaikinPasses > 0 ? chaikinSmoothPoints(finalized.points, chaikinPasses) : finalized.points;
      const simplified = simplifyPoints(smoothed, eps);
      if (simplified.length >= 2) {
        const cleanFreehand = { ...finalized, points: simplified };
        const outputEl = autoVectorPath ? convertElementToBezierPath(cleanFreehand) : cleanFreehand;
        emitWithMirror(outputEl);
      }
      return;
    }
    const valid = finalized.type === 'line' || finalized.type === 'curve'
      ? Math.hypot(finalized.x2 - finalized.x1, finalized.y2 - finalized.y1) > 2
      : finalized.w >= 3 && finalized.h >= 3;
    if (valid) emitWithMirror(finalized);
  };

  const startElementInteraction = (e, el, mode, extra = {}) => {
    if (readOnly || viewMode !== '2d') return;
    if (activeTool === 'eraser') {
      e.stopPropagation();
      if (!el.locked) onDeleteElement?.(el.id);
      return;
    }
    if (activeTool === 'eyedropper') { e.stopPropagation(); onEyedropElement?.(el); return; }
    if (activeTool === 'bucket') {
      e.stopPropagation();
      if (el.locked) return;
      if (['shape', 'path', 'raw_path', 'compound_path'].includes(el.type)) {
        onUpdateElement?.(el.id, {
          fill: activeColor,
          fillGradient: activeGradient?.enabled ? { ...activeGradient, color1: activeColor } : null,
          fillMaterial: activeMaterial,
          material: activeMaterial,
          fillOpacity: Math.max(0.55, activeOpacity)
        }, true);
      } else if (el.type === 'text') {
        onUpdateElement?.(el.id, { color: activeColor, material: activeMaterial }, true);
      } else {
        onUpdateElement?.(el.id, { stroke: activeColor, material: activeMaterial }, true);
      }
      return;
    }
    if (el.locked || (activeTool !== 'select' && activeTool !== 'node_edit')) return;
    e.stopPropagation();

    if (mode === 'move') {
      let nextSel = selectedElIds;
      if (e.shiftKey) {
        nextSel = selectedElIds.includes(el.id) ? selectedElIds.filter((x) => x !== el.id) : [...selectedElIds, el.id];
      } else if (!selectedElIds.includes(el.id)) {
        nextSel = [el.id];
      }
      onSelectElements?.(nextSel);
      const stepEls = steps[activeStepIdx]?.elements || [];
      const origMap = {};
      nextSel.forEach((sid) => {
        const found = stepEls.find((x) => x.id === sid);
        if (found && !found.locked) origMap[sid] = found;
      });
      interactRef.current = { mode: 'move_multi', origEl: el, origMap, startPt: toBoardMm(e.clientX, e.clientY) };
      return;
    }

    onSelectElements?.([el.id]);
    interactRef.current = { mode, origEl: el, startPt: toBoardMm(e.clientX, e.clientY), ...extra };
  };

  // 빛 각도 기반 글라스아트 실사 그라데이션 벡터
  const lightAngleDeg = Number(craftMeta.lightAngle ?? 32);
  const lightIntensityPct = Math.max(20, Math.min(100, Number(craftMeta.lightIntensity ?? 82))) / 100;
  const lightRad = (lightAngleDeg * Math.PI) / 180;
  const ldx = Math.cos(lightRad), ldy = Math.sin(lightRad);
  const glassEnv = craftMeta.glassEnv || 'window';

  const visibleSteps = useMemo(() => {
    const safeIdx = Math.max(0, Math.min(activeStepIdx, Math.max(0, steps.length - 1)));
    return steps.slice(0, safeIdx + 1);
  }, [steps, activeStepIdx]);

  const totalElementCount = useMemo(
    () => steps.reduce((acc, st) => acc + (st.elements || []).length, 0),
    [steps]
  );

  // 모든 그라데이션 요소 수집
  const gradientDefsList = useMemo(() => {
    const list = [];
    visibleSteps.forEach((st) => (st.elements || []).forEach((el) => {
      if (el.fillGradient?.enabled) list.push(el);
    }));
    if (draftEl?.fillGradient?.enabled) list.push(draftEl);
    return list;
  }, [visibleSteps, draftEl]);

  const renderSharedDefs = (prefix = 'ba') => (
    <defs>
      <linearGradient id={`${prefix}_envWindow`} x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#FFFDF7" /><stop offset="45%" stopColor="#F1E8DA" /><stop offset="100%" stopColor="#DBD2C5" /></linearGradient>
      <linearGradient id={`${prefix}_envWood`} x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#DDD0BE" /><stop offset="50%" stopColor="#C8B69F" /><stop offset="100%" stopColor="#B59F85" /></linearGradient>
      <radialGradient id={`${prefix}_envGallery`} cx="50%" cy="45%" r="65%"><stop offset="0%" stopColor="#2A2724" /><stop offset="65%" stopColor="#161514" /><stop offset="100%" stopColor="#09090A" /></radialGradient>
      <linearGradient id={`${prefix}_sunRay`} x1={`${50 - ldx * 50}%`} y1={`${50 - ldy * 50}%`} x2={`${50 + ldx * 50}%`} y2={`${50 + ldy * 50}%`}><stop offset="0%" stopColor="#FFF9E6" stopOpacity={0.72 * lightIntensityPct} /><stop offset="32%" stopColor="#FFFFFF" stopOpacity={0.22 * lightIntensityPct} /><stop offset="62%" stopColor="#FFE8BE" stopOpacity={0.34 * lightIntensityPct} /><stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" /></linearGradient>
      <linearGradient id={`${prefix}_glassSheen`} x1={`${50 - ldx * 50}%`} y1={`${50 - ldy * 50}%`} x2={`${50 + ldx * 50}%`} y2={`${50 + ldy * 50}%`}><stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.58 * lightIntensityPct} /><stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.06" /><stop offset="46%" stopColor="#FFFDF5" stopOpacity={0.36 * lightIntensityPct} /><stop offset="72%" stopColor="#FFFFFF" stopOpacity="0.03" /><stop offset="100%" stopColor="#1C1917" stopOpacity="0.08" /></linearGradient>

      {/* 연필 흑연 / 수채화 브러시 셰이더 */}
      <filter id={`${prefix}_pencilTex`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.65" />
      </filter>
      <filter id={`${prefix}_watercolorSoft`} x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="0.55" />
      </filter>

      <filter id={`${prefix}_causticBlur`} x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="3.2" /></filter>
      <filter id={`${prefix}_glassMarble`} x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.055 0.025" numOctaves="4" seed="7" result="turb" /><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.98  0 0 0 0 0.94  0 0 0 0.30 0" in="turb" result="vein" /><feComposite in="vein" in2="SourceGraphic" operator="atop" /></filter>
      <filter id={`${prefix}_glassWater`} x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="turbulence" baseFrequency="0.08 0.14" numOctaves="2" seed="3" result="ripple" /><feSpecularLighting in="ripple" surfaceScale="2.6" specularConstant="0.65" specularExponent="20" lightingColor="#FFFDF7" result="spec"><feDistantLight azimuth={lightAngleDeg} elevation="52" /></feSpecularLighting><feComposite in="spec" in2="SourceGraphic" operator="in" result="clippedSpec" /><feBlend in="SourceGraphic" in2="clippedSpec" mode="screen" /></filter>
      <filter id={`${prefix}_leadSolder`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="0.45" result="blur" /><feSpecularLighting in="blur" surfaceScale="1.7" specularConstant="0.52" specularExponent="22" lightingColor="#F7F2EA" result="specOut"><feDistantLight azimuth={lightAngleDeg + 180} elevation="54" /></feSpecularLighting><feComposite in="specOut" in2="SourceAlpha" operator="in" result="specIn" /><feDropShadow dx="0.4" dy="0.7" stdDeviation="0.6" floodColor="#1C1917" floodOpacity="0.34" result="shadow" /><feMerge><feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" /><feMergeNode in="specIn" /></feMerge></filter>

      <linearGradient id={`${prefix}_foilSheen`} x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.48" /><stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.02" /><stop offset="65%" stopColor="#FEF3C7" stopOpacity="0.36" /><stop offset="100%" stopColor="#1C1917" stopOpacity="0.16" /></linearGradient>
      <linearGradient id={`${prefix}_holoSheen`} x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#E6F4F1" stopOpacity="0.42" /><stop offset="33%" stopColor="#F5E4F0" stopOpacity="0.34" /><stop offset="66%" stopColor="#FFF5D6" stopOpacity="0.36" /><stop offset="100%" stopColor="#DCE8F8" stopOpacity="0.40" /></linearGradient>
      <pattern id={`${prefix}_paperGrain`} width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="2" r="0.22" fill="#1C1917" opacity="0.06" /><circle cx="5.5" cy="1.5" r="0.25" fill="#FFFFFF" opacity="0.16" /><circle cx="3.8" cy="5.8" r="0.22" fill="#1C1917" opacity="0.05" /><circle cx="7.1" cy="6.2" r="0.24" fill="#FFFFFF" opacity="0.14" /></pattern>
      <pattern id={`${prefix}_hanjiFiber`} width="16" height="16" patternUnits="userSpaceOnUse"><path d="M1 4 Q5 2 9 5 M6 11 Q11 9 15 13 M2 13 Q6 10 8 14" fill="none" stroke="#FFFFFF" strokeWidth="0.35" opacity="0.38" /><path d="M10 2 Q13 5 15 3" fill="none" stroke="#8C7A6B" strokeWidth="0.25" opacity="0.22" /></pattern>
      <pattern id={`${prefix}_glitterFine`} width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.8" r="0.38" fill="#FFFFFF" opacity="0.72" /><circle cx="4.8" cy="1.2" r="0.30" fill="#FEF3C7" opacity="0.65" /><circle cx="3.1" cy="4.9" r="0.42" fill="#FFFFFF" opacity="0.60" /><circle cx="5.9" cy="5.6" r="0.32" fill="#FFFBEB" opacity="0.74" /></pattern>
      <linearGradient id={`${prefix}_resinDome`} x1="15%" y1="5%" x2="85%" y2="95%"><stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" /><stop offset="28%" stopColor="#FFFFFF" stopOpacity="0.10" /><stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.02" /><stop offset="100%" stopColor="#1C1917" stopOpacity="0.10" /></linearGradient>

      {[0, 1, 2, 3, 4].map((lv) => (
        <filter key={lv} id={`${prefix}_paperElev_${lv}`} x="-12%" y="-12%" width="128%" height="128%">
          <feDropShadow dx={(0.5 + lv * 0.45).toFixed(2)} dy={(0.9 + lv * 0.65).toFixed(2)} stdDeviation={(0.7 + lv * 0.45).toFixed(2)} floodColor="#1C1917" floodOpacity={Math.min(0.32, 0.16 + lv * 0.035)} />
        </filter>
      ))}
      <pattern id={`${prefix}_terrazzo`} width="14" height="14" patternUnits="userSpaceOnUse"><polygon points="1.8,2.8 4.6,2.0 3.9,5.0" fill="#B5745D" opacity="0.48" /><polygon points="8.4,3.2 11.2,4.5 9.5,6.9" fill="#57534E" opacity="0.36" /><polygon points="3.3,9.2 6.2,8.4 5.2,11.4" fill="#6F8578" opacity="0.40" /><polygon points="9.5,9.6 12.0,9.1 11.0,12.0" fill="#C4A47C" opacity="0.52" /></pattern>
      <filter id={`${prefix}_stoneDepth`} x="-8%" y="-8%" width="118%" height="118%"><feDropShadow dx="0.8" dy="1.8" stdDeviation="1.8" floodColor="#3A3530" floodOpacity="0.22" /></filter>

      {/* 커스텀 사진 재질 */}
      {(customTextures || []).map((ct) => (
        <pattern key={ct.id} id={`${prefix}_ctex_${ct.id}`} width="48" height="48" patternUnits="userSpaceOnUse">
          <image href={ct.src} x="0" y="0" width="48" height="48" preserveAspectRatio="xMidYMid slice" />
        </pattern>
      ))}

      {/* 2색 그라데이션 요소 자동 등록 */}
      {gradientDefsList.map((el) => {
        const ang = ((Number(el.fillGradient.angle) || 135) * Math.PI) / 180;
        const gx = Math.cos(ang), gy = Math.sin(ang);
        return (
          <linearGradient key={el.id} id={`${prefix}_grad_${el.id}`} x1={`${50 - gx * 50}%`} y1={`${50 - gy * 50}%`} x2={`${50 + gx * 50}%`} y2={`${50 + gy * 50}%`}>
            <stop offset="0%" stopColor={el.fillGradient.color1 || el.fill || '#D9A679'} />
            <stop offset="100%" stopColor={el.fillGradient.color2 || '#F4E6D4'} />
          </linearGradient>
        );
      })}

      <pattern id={`${prefix}_gridSmall`} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M 5 0 L 0 0 0 5" fill="none" stroke="rgba(120,113,108,0.10)" strokeWidth="0.16" /></pattern>
      <pattern id={`${prefix}_gridMajor`} width="25" height="25" patternUnits="userSpaceOnUse"><rect width="25" height="25" fill={`url(#${prefix}_gridSmall)`} /><path d="M 25 0 L 0 0 0 25" fill="none" stroke="rgba(120,113,108,0.22)" strokeWidth="0.26" /></pattern>
    </defs>
  );

  const renderSingleElement = (el, stepAnim, isAnimatingStep, defPrefix = 'ba', layerIdx = 0) => {
    if (!el || el.hidden) return null;
    const role = el.lineRole || 'print';
    if (visibleLineRoles[role] === false) return null;

    const isCutSheet = renderStyle === 'blueprint';
    const isTracing = renderStyle === 'tracing';
    const isRealistic = renderStyle === 'realistic';
    const roleMeta = LINE_ROLE_META[role] || LINE_ROLE_META.print;
    const mat = el.fillMaterial || el.material || 'solid';
    const isCustomTex = String(mat).startsWith('custom_');
    const customTexId = isCustomTex ? String(mat).slice(7) : '';

    const isDrawAnim = isAnimatingStep && stepAnim === 'draw_line';
    const drawStyle = isDrawAnim ? { strokeDasharray: 102, strokeDashoffset: 102, animation: 'baDrawStroke 1.05s cubic-bezier(0.22,1,0.36,1) forwards' } : undefined;

    let filterAttr = undefined;
    if (!isCutSheet && !isTracing) {
      if (el.brushType === 'pencil') filterAttr = `url(#${defPrefix}_pencilTex)`;
      else if (el.brushType === 'watercolor') filterAttr = `url(#${defPrefix}_watercolorSoft)`;
      else if (mat === 'leadline') filterAttr = `url(#${defPrefix}_leadSolder)`;
      else if (mat === 'glass_marble') filterAttr = `url(#${defPrefix}_glassMarble)`;
      else if (mat === 'glass_water') filterAttr = `url(#${defPrefix}_glassWater)`;
      else if (workflow === 'topper' && (isRealistic || renderStyle === 'design')) filterAttr = `url(#${defPrefix}_paperElev_${Math.min(4, layerIdx)})`;
      else if (workflow === 'object' && (mat.startsWith('jesmonite') || mat.startsWith('ceramic'))) filterAttr = `url(#${defPrefix}_stoneDepth)`;
    }

    const bounds = getElementBounds(el);
    const cx = bounds.x + bounds.w / 2, cy = bounds.y + bounds.h / 2;
    const transformStr = [el.rotate ? `rotate(${el.rotate} ${cx} ${cy})` : '', el.flipX ? `translate(${cx * 2} 0) scale(-1 1)` : ''].filter(Boolean).join(' ') || undefined;

    const interactiveProps = !readOnly && viewMode === '2d' && ['select', 'node_edit', 'eyedropper', 'bucket', 'eraser'].includes(activeTool)
      ? {
          onPointerDown: (e) => startElementInteraction(e, el, 'move'),
          onPointerEnter: () => { if (activeTool === 'eraser' && erasingRef.current && !el.locked) onDeleteElement?.(el.id); },
          style: { cursor: activeTool === 'eyedropper' || activeTool === 'bucket' || activeTool === 'eraser' ? 'crosshair' : el.locked ? 'default' : 'move' }
        }
      : {};

    const dashRule = (isCutSheet || role === 'score' || role === 'guide') ? roleMeta.dash : el.strokeDash === 'dashed' ? '4 2.4' : el.strokeDash === 'dotted' ? '0.9 2.2' : '';
    const strokePaint = isCutSheet ? roleMeta.stroke : (role === 'guide' ? roleMeta.stroke : (el.stroke || 'none'));
    const strokeW = isCutSheet ? (role === 'cut' ? 0.38 : 0.6) : (el.strokeWidth || 1.2);
    const fillPaint = isCutSheet
      ? 'none'
      : isCustomTex && el.fill !== 'none'
      ? `url(#${defPrefix}_ctex_${customTexId})`
      : el.fillGradient?.enabled && el.fill !== 'none'
      ? `url(#${defPrefix}_grad_${el.id})`
      : (el.fill || '#EAE4DA');
    const opMult = isTracing ? 0.65 : 1;

    if (el.type === 'line') return <g key={el.id} opacity={(isCutSheet ? 1 : (el.opacity ?? 1)) * opMult} transform={transformStr} {...interactiveProps}><line x1={el.x1} y1={el.y1} x2={el.x2} y2={el.y2} stroke={strokePaint === 'none' ? roleMeta.stroke : strokePaint} strokeWidth={strokeW} strokeDasharray={dashRule || undefined} strokeLinecap="round" filter={filterAttr} pathLength={isDrawAnim ? 100 : undefined} style={drawStyle} /></g>;
    if (el.type === 'curve') return <g key={el.id} opacity={(isCutSheet ? 1 : (el.opacity ?? 1)) * opMult} transform={transformStr} {...interactiveProps}><path d={`M ${el.x1} ${el.y1} Q ${el.cx} ${el.cy} ${el.x2} ${el.y2}`} fill="none" stroke={strokePaint === 'none' ? roleMeta.stroke : strokePaint} strokeWidth={strokeW} strokeDasharray={dashRule || undefined} strokeLinecap="round" filter={filterAttr} pathLength={isDrawAnim ? 100 : undefined} style={drawStyle} /></g>;
    if (el.type === 'path') return <g key={el.id} opacity={(isCutSheet ? 1 : (el.opacity ?? 1)) * opMult} transform={transformStr} {...interactiveProps}><path d={nodesToSvgPath(el.nodes || [], Boolean(el.closed))} fill={el.closed ? fillPaint : 'none'} fillOpacity={isCutSheet ? 0 : (el.closed ? (el.fillOpacity ?? 0.78) : 0)} stroke={strokePaint} strokeWidth={strokePaint === 'none' ? 0 : strokeW} strokeDasharray={dashRule || undefined} strokeLinecap="round" strokeLinejoin="round" filter={filterAttr} pathLength={isDrawAnim ? 100 : undefined} style={drawStyle} /></g>;
    if (el.type === 'compound_path' && el.d) {
      const ob = el.origBounds || { x: el.x || 0, y: el.y || 0, w: el.w || 50, h: el.h || 50 };
      const sx = (el.w || ob.w) / Math.max(0.5, ob.w);
      const sy = (el.h || ob.h) / Math.max(0.5, ob.h);
      const cFill = isCutSheet ? 'none' : (el.fill || '#1C1917');
      const cStroke = isCutSheet ? roleMeta.stroke : (el.stroke && el.stroke !== 'none' ? el.stroke : 'none');
      return (
        <g key={el.id} opacity={(isCutSheet ? 1 : (el.opacity ?? 1)) * opMult} transform={transformStr} {...interactiveProps}>
          <g transform={`translate(${(el.x || 0) - ob.x * sx} ${(el.y || 0) - ob.y * sy}) scale(${sx} ${sy})`}>
            <path
              d={el.d}
              fill={cFill}
              fillRule="evenodd"
              fillOpacity={isCutSheet ? 0 : (el.fillOpacity ?? 1)}
              stroke={cStroke}
              strokeWidth={isCutSheet ? (0.42 / Math.max(0.1, sx)) : (el.strokeWidth || 0)}
              vectorEffect="non-scaling-stroke"
              filter={filterAttr}
            />
          </g>
        </g>
      );
    }
    if (el.type === 'raw_path' && el.d) {
      const svb = el.srcVb || { x: 0, y: 0, w: 100, h: 100 };
      const sx = (el.w || 50) / Math.max(1, svb.w), sy = (el.h || 50) / Math.max(1, svb.h);
      return <g key={el.id} opacity={(isCutSheet ? 1 : (el.opacity ?? 1)) * opMult} transform={transformStr} {...interactiveProps}><g transform={`translate(${el.x - svb.x * sx} ${el.y - svb.y * sy}) scale(${sx} ${sy})`}><path d={el.d} fill={fillPaint} fillOpacity={isCutSheet ? 0 : (el.fillOpacity ?? 0.85)} stroke={strokePaint} strokeWidth={isCutSheet ? (strokeW / Math.max(0.05, sx)) : strokeW} vectorEffect="non-scaling-stroke" filter={filterAttr} /></g></g>;
    }
    if (el.type === 'freehand') return <g key={el.id} opacity={(isCutSheet ? 1 : (el.opacity ?? 1)) * opMult} transform={transformStr} {...interactiveProps}><path d={pointsToSmoothSvgPath(el.points || [], Boolean(el.closed))} fill="none" stroke={strokePaint === 'none' ? roleMeta.stroke : strokePaint} strokeWidth={strokeW} strokeDasharray={dashRule || undefined} strokeLinecap="round" strokeLinejoin="round" filter={filterAttr} pathLength={isDrawAnim ? 100 : undefined} style={drawStyle} /></g>;
    if (el.type === 'shape') {
      const clipId = `${defPrefix}_cl_${el.id}`;
      let overlayFill = '';
      if (!isCutSheet && !isCustomTex && el.fill !== 'none') {
        if (mat.startsWith('glass_')) overlayFill = `url(#${defPrefix}_glassSheen)`;
        else if (['paper_foil_champagne', 'paper_foil_rose', 'paper_foil_silver', 'paper_stardream', 'paper_majestic', 'paper_curious', 'ceramic_gloss'].includes(mat)) overlayFill = `url(#${defPrefix}_foilSheen)`;
        else if (mat === 'paper_hologram') overlayFill = `url(#${defPrefix}_holoSheen)`;
        else if (mat === 'paper_glitter') overlayFill = `url(#${defPrefix}_glitterFine)`;
        else if (mat === 'paper_hanji') overlayFill = `url(#${defPrefix}_hanjiFiber)`;
        else if (mat.startsWith('paper_')) overlayFill = `url(#${defPrefix}_paperGrain)`;
        else if (mat === 'shrink_resin') overlayFill = `url(#${defPrefix}_resinDome)`;
        else if (mat === 'jesmonite_terrazzo') overlayFill = `url(#${defPrefix}_terrazzo)`;
      }
      return (
        <g key={el.id} opacity={(isCutSheet ? 1 : (el.opacity ?? 1)) * opMult} transform={transformStr} {...interactiveProps}>
          {renderCraftShape(el, fillPaint, strokePaint, filterAttr, isCutSheet, dashRule)}
          {overlayFill && (<><clipPath id={clipId}>{renderCraftShape(el, '#FFFFFF', 'none', undefined, false)}</clipPath><rect x={el.x} y={el.y} width={el.w} height={el.h} clipPath={`url(#${clipId})`} fill={overlayFill} pointerEvents="none" /></>)}
        </g>
      );
    }
    if (el.type === 'text') {
      const fontObj = BLOSSOM_FONT_LIST.find((f) => f.id === el.fontId) || BLOSSOM_FONT_LIST[0];
      const textFill = isCutSheet ? 'none' : isCustomTex ? `url(#${defPrefix}_ctex_${customTexId})` : (el.color || '#1C1917');
      return <g key={el.id} opacity={(isCutSheet ? 1 : (el.opacity ?? 1)) * opMult} transform={transformStr} {...interactiveProps}><text x={el.x + (el.w || 60) / 2} y={el.y + (el.h || 12) * 0.75} textAnchor="middle" fill={textFill} stroke={isCutSheet ? roleMeta.stroke : (el.stroke && el.stroke !== 'none' ? el.stroke : 'none')} strokeWidth={isCutSheet ? 0.32 : (el.stroke && el.stroke !== 'none' ? (el.strokeWidth || 0.8) : 0)} paintOrder="stroke fill" strokeLinejoin="round" fontSize={el.fontSize || 9} fontWeight="700" letterSpacing={el.letterSpacing || 0.4} fontFamily={fontObj.family} filter={filterAttr}>{el.text || ''}</text></g>;
    }
    if (el.type === 'png' && el.src) {
      return <g key={el.id} opacity={(el.opacity ?? 1) * opMult} transform={transformStr} {...interactiveProps}><image href={el.src} x={el.x} y={el.y} width={el.w} height={el.h} preserveAspectRatio="xMidYMid meet" style={isCutSheet ? { filter: 'grayscale(100%) contrast(150%) opacity(0.55)' } : el.tintHue || el.tintSat !== 100 || el.tintBright !== 100 ? { filter: `hue-rotate(${el.tintHue || 0}deg) saturate(${el.tintSat ?? 100}%) brightness(${el.tintBright ?? 100}%)` } : undefined} /></g>;
    }
    return null;
  };

  const renderPartCallouts = (stepList) => {
    if (!showPartNumbers && renderStyle !== 'blueprint') return null;
    const pins = [];
    stepList.forEach((st) => (st.elements || []).forEach((el) => {
      if (el.hidden || !el.partNo || visibleLineRoles[el.lineRole || 'print'] === false) return;
      const b = getElementBounds(el);
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const px = cx + (Number(el.calloutDx) || 0), py = cy + (Number(el.calloutDy) || 0);
      const isSel = selectedElIds.includes(el.id);
      pins.push(
        <g key={`pin_${el.id}`} pointerEvents="none">
          {Math.hypot(px - cx, py - cy) > 4 && (<><line x1={cx} y1={cy} x2={px} y2={py} stroke="#1C1917" strokeWidth="0.32" opacity="0.6" /><circle cx={cx} cy={cy} r="0.85" fill="#1C1917" opacity="0.65" /></>)}
          <circle cx={px} cy={py} r="3.2" fill={isSel ? '#1C1917' : 'rgba(255,255,255,0.95)'} stroke={isSel ? '#9A7B56' : '#1C1917'} strokeWidth="0.42" />
          <text x={px} y={py + 1.15} textAnchor="middle" fontSize="3.1" fontFamily="ui-monospace, monospace" fontWeight="700" fill={isSel ? '#FFFFFF' : '#1C1917'}>{el.partNo}</text>
        </g>
      );
    }));
    return <g>{pins}</g>;
  };

  const artworkBounds = useMemo(() => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    visibleSteps.forEach((st) => (st.elements || []).forEach((el) => {
      if (el.hidden || el.lineRole === 'guide') return;
      const b = getElementBounds(el);
      minX = Math.min(minX, b.x); minY = Math.min(minY, b.y); maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    }));
    if (!Number.isFinite(minX)) return null;
    return { x: minX, y: minY, w: Number((maxX - minX).toFixed(1)), h: Number((maxY - minY).toFixed(1)) };
  }, [visibleSteps]);

  // 2.5D / 3D 뷰
  if (viewMode === '2.5d' || viewMode === '3d') {
    const is25D = viewMode === '2.5d';
    const tilt = is25D ? 48 : orbitTilt, yaw = is25D ? -30 : orbitYaw;
    const sepFactor = Math.max(0, Math.min(100, Number(explodePct) || 0)) / 100;
    const isAssembled = sepFactor < 0.04;
    let zAcc = 0;
    const zPositions = visibleSteps.map((st) => { const pos = zAcc; zAcc += Math.max(2, (Number(st.thicknessMm) || 2) * 1.1) + sepFactor * 48; return pos; });

    return (
      <div
        onPointerDown={(e) => { if (!is25D && onOrbitChange) orbitDragRef.current = { sx: e.clientX, sy: e.clientY, initTilt: tilt, initYaw: yaw }; }}
        onPointerMove={(e) => { if (orbitDragRef.current && onOrbitChange) onOrbitChange(Math.max(12, Math.min(76, Math.round(orbitDragRef.current.initTilt - (e.clientY - orbitDragRef.current.sy) * 0.35))), Math.max(-180, Math.min(180, Math.round(orbitDragRef.current.initYaw + (e.clientX - orbitDragRef.current.sx) * 0.45)))); }}
        onPointerUp={() => { orbitDragRef.current = null; }}
        onPointerLeave={() => { orbitDragRef.current = null; }}
        className={`w-full h-full flex items-center justify-center overflow-hidden relative select-none ${isDark ? 'bg-[#09090B]' : 'bg-[#ECEFF4]'}`}
        style={{ cursor: is25D ? 'default' : 'grab' }}
      >
        <style>{ATELIER_KEYFRAMES}</style>
        <div style={{ perspective: '1450px', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: '70%', maxWidth: '490px', aspectRatio: `${boardW} / ${boardH}`, position: 'relative', transformStyle: 'preserve-3d', transform: `rotateX(${tilt}deg) rotateZ(${yaw}deg) translateZ(${-zAcc * 0.32}px)`, transition: orbitDragRef.current ? 'none' : 'transform 0.38s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <div style={{ position: 'absolute', inset: '6%', transform: 'translateZ(-12px)', borderRadius: '18px', background: isDark ? 'rgba(0,0,0,0.65)' : 'rgba(28,25,23,0.16)', filter: 'blur(22px)' }} />
            {visibleSteps.map((st, sIdx) => {
              const isTop = sIdx === visibleSteps.length - 1;
              const thickPx = Math.max(2, Math.min(18, (Number(st.thicknessMm) || 2) * 1.9));
              const sliceCount = workflow === 'object' ? 6 : 4;
              return (
                <div key={`${st.id}_${isTop ? animTriggerKey : 'base'}`} style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(${zPositions[sIdx]}px)`, backgroundColor: isAssembled ? 'transparent' : sIdx === 0 ? (isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.42)') : 'transparent', border: isAssembled ? 'none' : isTop ? '1px dashed rgba(37,99,235,0.75)' : '1px dashed rgba(120,113,108,0.28)', borderRadius: '4px', transition: 'transform 0.42s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  {/* 물리적 Z-두께 다층 압출(Extrusion Side Walls) -> 실제 종이/폼테이프/제스모나이트/슈링클스 입체 두께 구현! */}
                  {Array.from({ length: sliceCount }, (_, slIdx) => {
                    const dz = -((slIdx + 1) / sliceCount) * thickPx;
                    return (
                      <svg key={`ext_${slIdx}`} viewBox={`0 0 ${boardW} ${boardH}`} className="w-full h-full overflow-visible absolute inset-0 pointer-events-none" style={{ transform: `translateZ(${dz.toFixed(2)}px)`, filter: 'brightness(0.72) saturate(0.88)', opacity: 0.78 - slIdx * 0.1 }}>
                        {(st.elements || []).map((el) => renderSingleElement(el, 'none', false, `iso_${sIdx}`, sIdx))}
                      </svg>
                    );
                  })}
                  {!isAssembled && <div style={{ position: 'absolute', left: '-86px', top: '4px', whiteSpace: 'nowrap' }} className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${isTop ? 'bg-[#3A322E] text-white' : isDark ? 'bg-black/40 text-stone-300' : 'bg-white/85 text-stone-700 border border-[#DDD8CE]'}`}>L{String(sIdx + 1).padStart(2, '0')} · {st.thicknessMm || 2}mm</div>}
                  <svg viewBox={`0 0 ${boardW} ${boardH}`} className="w-full h-full overflow-visible relative">
                    {renderSharedDefs(`iso_${sIdx}`)}
                    {(st.elements || []).map((el) => renderSingleElement(el, st.animation, isTop && animTriggerKey > 0, `iso_${sIdx}`, sIdx))}
                    {isAssembled && isTop && renderPartCallouts(visibleSteps)}
                    {!isAssembled && renderPartCallouts([st])}
                  </svg>
                </div>
              );
            })}
          </div>
        </div>

        {/* 우측 CAD Z-적층 단면 스펙 카드 */}
        <div className={`absolute top-3 right-3 rounded-xl border px-3 py-2 text-[10px] font-mono space-y-1 backdrop-blur-md ${isDark ? 'bg-[#181A1E]/88 border-white/10 text-slate-200' : 'bg-white/90 border-[#E2DDD4] text-[#1F2321]'}`}>
          <div className="font-bold text-[#C47B6A] dark:text-[#E0A494]">Z-STACK CAD ({visibleSteps.reduce((s, st) => s + (Number(st.thicknessMm) || 2), 0).toFixed(1)}mm)</div>
          {visibleSteps.map((st, idx) => (
            <div key={st.id} className="flex items-center justify-between gap-3">
              <span className="truncate max-w-[100px]">L{String(idx + 1).padStart(2, '0')} {st.title?.replace(/^\d+\s*·?\s*/, '')}</span>
              <span className="font-bold">{st.thicknessMm || 2}mm</span>
            </div>
          ))}
        </div>

        {/* 하단 CAD 카메라 프리셋 & 상태바 */}
        <div className={`absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono px-2.5 py-1 ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
          <div className="flex items-center gap-1">
            {!is25D && onOrbitChange && [
              { l: '등각 ISO', t: 52, y: -30 },
              { l: '정면 입면', t: 72, y: 0 },
              { l: '측면 단면', t: 74, y: -86 },
              { l: '평면 조감', t: 16, y: 0 }
            ].map((cam) => (
              <button key={cam.l} type="button" onClick={(e) => { e.stopPropagation(); onOrbitChange(cam.t, cam.y); }} className={`px-2 py-1 rounded-lg border text-[10px] font-sans font-bold cursor-pointer ${isDark ? 'bg-[#181A1E]/90 border-white/15 hover:bg-white/10' : 'bg-white/90 border-[#DDD8CE] hover:bg-[#F4F2EC]'}`}>{cam.l}</button>
            ))}
          </div>
          <span className="pointer-events-none">{is25D ? '2.5D EXTRUDED CAD ASSEMBLY' : `3D SOLID CAD (${tilt}° / ${yaw}°)`} · {isAssembled ? '완전 결합' : `분리 ${Math.round(explodePct)}%`}</span>
        </div>
      </div>
    );
  }

  // 2D 정밀 아트보드
  const activeStep = steps[activeStepIdx] || null;
  const selectedEl = (activeStep?.elements || []).find((el) => el.id === primarySelId) || null;
  const selBounds = selectedEl ? getElementBounds(selectedEl) : null;
  const isRealisticGlass = renderStyle === 'realistic' && workflow === 'glass';
  const isShrinklesBaked = renderStyle === 'realistic' && workflow === 'shrinkles';
  const isTracingMode = renderStyle === 'tracing';
  const isBlueprintSheet = renderStyle === 'blueprint';
  const shrinkRatio = Math.max(0.3, Math.min(0.65, (Number(craftMeta.shrinkPct) || 42) / 100));

  let artboardFill = boardBg;
  if (isBlueprintSheet || isTracingMode) artboardFill = '#FFFFFF';
  else if (isRealisticGlass) artboardFill = glassEnv === 'wood' ? 'url(#main_envWood)' : glassEnv === 'gallery' ? 'url(#main_envGallery)' : 'url(#main_envWindow)';

  const xTicks = []; for (let x = 0; x <= boardW; x += 20) xTicks.push(x);
  const yTicks = []; for (let y = 0; y <= boardH; y += 20) yTicks.push(y);

  const sparklePoints = artworkBounds ? [
    { x: artworkBounds.x + artworkBounds.w * 0.28, y: artworkBounds.y + artworkBounds.h * 0.24, r: 4.5, d: '0s' },
    { x: artworkBounds.x + artworkBounds.w * 0.72, y: artworkBounds.y + artworkBounds.h * 0.36, r: 3.4, d: '0.8s' },
    { x: artworkBounds.x + artworkBounds.w * 0.48, y: artworkBounds.y + artworkBounds.h * 0.62, r: 4.0, d: '1.5s' },
    { x: artworkBounds.x + artworkBounds.w * 0.65, y: artworkBounds.y + artworkBounds.h * 0.76, r: 2.8, d: '2.1s' }
  ] : [];

  // 드래그 중인 도형/스케치 실시간 미러 프리뷰
  const draftPreviewItems = draftEl ? buildMirroredElements(draftEl, mirrorMode, boardW, boardH) : [];

  return (
    <div onWheel={handleWheel} style={{ backgroundColor: isDark ? (studioProfile?.canvasMatDark || '#0C0D10') : (studioProfile?.canvasMatLight || '#ECEFF4') }} className="w-full h-full flex items-center justify-center overflow-hidden relative transition-colors duration-200">
      <style>{ATELIER_KEYFRAMES}</style>
      <svg
        ref={svgRef}
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        onPointerDown={handleBoardPointerDown}
        onPointerMove={handleBoardPointerMove}
        onPointerUp={handleBoardPointerUp}
        onPointerCancel={handleBoardPointerUp}
        onDoubleClick={() => { if (activeTool === 'pen' && penNodes.length >= 2) commitPenPath(false); }}
        style={{
          touchAction: 'none',
          cursor: readOnly ? 'default' : activeTool === 'hand' ? 'grab' : ['select', 'node_edit'].includes(activeTool) ? 'default' : 'crosshair'
        }}
        className="w-full h-full select-none"
      >
        {renderSharedDefs('main')}

        <rect data-board-bg="1" x="0" y="0" width={boardW} height={boardH} fill={artboardFill} style={{ filter: 'drop-shadow(0 8px 26px rgba(0,0,0,0.13))' }} />

        {/* 실시간 미러 대칭 중심 가이드선 */}
        {mirrorMode !== 'none' && !readOnly && (
          <g pointerEvents="none" opacity="0.55">
            {(mirrorMode === 'vertical' || mirrorMode === 'quad') && (
              <line x1={boardW / 2} y1="0" x2={boardW / 2} y2={boardH} stroke="#9A7B56" strokeWidth={0.55 / safeZoom} strokeDasharray="3 2" />
            )}
            {(mirrorMode === 'horizontal' || mirrorMode === 'quad') && (
              <line x1="0" y1={boardH / 2} x2={boardW} y2={boardH / 2} stroke="#9A7B56" strokeWidth={0.55 / safeZoom} strokeDasharray="3 2" />
            )}
          </g>
        )}

        {isRealisticGlass && (
          <g pointerEvents="none">
            <rect x="0" y="0" width={boardW} height={boardH} fill="url(#main_sunRay)" />
            {glassEnv === 'window' && (<><line x1={boardW * 0.5} y1="0" x2={boardW * 0.5} y2={boardH} stroke="rgba(255,255,255,0.55)" strokeWidth="2.8" /><line x1="0" y1={boardH * 0.52} x2={boardW} y2={boardH * 0.52} stroke="rgba(255,255,255,0.48)" strokeWidth="2.4" /></>)}
          </g>
        )}

        {isTracingMode && (
          <g pointerEvents="none">
            <g opacity="0.55">
              {visibleSteps.map((st, sIdx) => (
                <g key={`tr_base_${st.id}`}>
                  {(st.elements || []).map((el) => renderSingleElement({ ...el, fill: 'none', stroke: '#1C1917', strokeWidth: 0.45 }, 'none', false, 'main', sIdx))}
                </g>
              ))}
            </g>
            <rect x={boardW * 0.06} y={boardH * 0.06} width={boardW * 0.88} height={boardH * 0.88} rx="2" fill="rgba(244,248,252,0.42)" stroke="rgba(120,140,160,0.45)" strokeWidth="0.4" />
            <rect x={boardW * 0.03} y={boardH * 0.04} width="14" height="5" fill="#E6DEC8" opacity="0.88" transform={`rotate(-32 ${boardW * 0.06} ${boardH * 0.06})`} />
            <rect x={boardW * 0.86} y={boardH * 0.04} width="14" height="5" fill="#E6DEC8" opacity="0.88" transform={`rotate(32 ${boardW * 0.92} ${boardH * 0.06})`} />
          </g>
        )}

        {boardGrid && renderStyle === 'design' && <rect data-board-bg="1" x="0" y="0" width={boardW} height={boardH} fill="url(#main_gridMajor)" />}
        {underlayImage && renderStyle === 'design' && <image data-board-bg="1" href={underlayImage} x={boardW * 0.08} y={boardH * 0.08} width={boardW * 0.84} height={boardH * 0.84} preserveAspectRatio="xMidYMid meet" opacity={underlayOpacity ?? 0.35} style={{ pointerEvents: 'none' }} />}
        {boardGrid && renderStyle === 'design' && !readOnly && (
          <g pointerEvents="none" opacity="0.55">
            <line x1="0" y1="4.4" x2={boardW} y2="4.4" stroke="rgba(120,113,108,0.22)" strokeWidth="0.2" />
            <line x1="5.2" y1="0" x2="5.2" y2={boardH} stroke="rgba(120,113,108,0.22)" strokeWidth="0.2" />
            {xTicks.map((tx) => <g key={tx}><line x1={tx} y1="3.0" x2={tx} y2="4.4" stroke="#78716C" strokeWidth="0.22" />{tx > 0 && tx < boardW && <text x={tx + 0.7} y="3.0" fontSize="2.1" fontFamily="monospace" fill="#78716C">{tx}</text>}</g>)}
            {yTicks.map((ty) => <g key={ty}><line x1="3.8" y1={ty} x2="5.2" y2={ty} stroke="#78716C" strokeWidth="0.22" />{ty > 0 && ty < boardH && <text x="0.6" y={ty + 2.2} fontSize="2.1" fontFamily="monospace" fill="#78716C">{ty}</text>}</g>)}
          </g>
        )}

        {isRealisticGlass && (
          <g transform={`translate(${(ldx * 11).toFixed(1)} ${(ldy * 11).toFixed(1)})`} opacity={0.44 * lightIntensityPct} filter="url(#main_causticBlur)" pointerEvents="none">
            {visibleSteps.map((st) => <g key={`cau_${st.id}`}>{(st.elements || []).map((el) => el.type === 'shape' && el.fill && el.fill !== 'none' ? renderCraftShape({ ...el, stroke: 'none' }, el.fill, 'none', undefined, false) : null)}</g>)}
          </g>
        )}

        {isShrinklesBaked ? (
          <g>
            {artworkBounds && <rect x={artworkBounds.x} y={artworkBounds.y} width={artworkBounds.w} height={artworkBounds.h} fill="none" stroke="#9A7B56" strokeWidth="0.4" strokeDasharray="2 1.5" opacity="0.55" pointerEvents="none" />}
            <g transform={`translate(${boardW / 2} ${boardH / 2}) scale(${shrinkRatio}) translate(${-boardW / 2} ${-boardH / 2})`} style={{ filter: 'saturate(145%) contrast(108%) drop-shadow(0 3px 6px rgba(28,25,23,0.22))' }}>
              {visibleSteps.map((st, sIdx) => <g key={`shr_${st.id}`}>{(st.elements || []).map((el) => renderSingleElement(el, 'none', false, 'main', sIdx))}</g>)}
              {craftMeta.uvResin && artworkBounds && <rect x={artworkBounds.x} y={artworkBounds.y} width={artworkBounds.w} height={artworkBounds.h} rx="8" fill="url(#main_resinDome)" opacity="0.55" pointerEvents="none" />}
            </g>
            {artworkBounds && <text x={boardW / 2} y={boardH - 12} textAnchor="middle" fontSize="3.4" fontFamily="monospace" fontWeight="700" fill="#1C1917">구운 후 완성 실측: {(artworkBounds.w * shrinkRatio).toFixed(1)} × {(artworkBounds.h * shrinkRatio).toFixed(1)} mm ({craftMeta.shrinkPct || 42}% 수축)</text>}
          </g>
        ) : (
          visibleSteps.map((st, sIdx) => {
            const isCurrent = sIdx === visibleSteps.length - 1;
            const stepOp = focusCurrentOnly && !isCurrent ? 0.18 : 1;
            const animType = st.animation || 'stack_drop';
            const groupAnimStyle = isCurrent && animTriggerKey > 0 && animType !== 'draw_line' ? { animation: animType === 'stack_drop' ? 'baStackDrop 0.5s cubic-bezier(0.16, 1, 0.3, 1) both' : animType === 'film_sweep' ? 'baFilmSweep 0.6s cubic-bezier(0.16, 1, 0.3, 1) both' : 'baFadeSettle 0.45s ease-out both' } : undefined;
            return <g key={`${st.id}_${isCurrent ? animTriggerKey : 'base'}`} opacity={stepOp} style={groupAnimStyle}>{(st.elements || []).map((el) => renderSingleElement(el, animType, isCurrent && animTriggerKey > 0, 'main', sIdx))}</g>;
          })
        )}

        {isRealisticGlass && (
          <g pointerEvents="none">
            <polygon points={`0,0 ${boardW * 0.68},0 ${boardW * 0.24},${boardH} 0,${boardH}`} fill="url(#main_sunRay)" opacity={0.42 * lightIntensityPct} />
            {sparklePoints.map((sp, i) => (
              <g key={i} transform={`translate(${sp.x.toFixed(1)} ${sp.y.toFixed(1)})`} style={{ animation: `baPrismTwinkle 2.8s ease-in-out ${sp.d} infinite` }}>
                <path d={`M 0 ${-sp.r} Q 0 0 ${sp.r} 0 Q 0 0 0 ${sp.r} Q 0 0 ${-sp.r} 0 Q 0 0 0 ${-sp.r} Z`} fill="#FFFDF5" opacity={0.9 * lightIntensityPct} />
                <circle cx="0" cy="0" r={sp.r * 0.22} fill="#FFFFFF" />
              </g>
            ))}
          </g>
        )}

        {showDimensions && artworkBounds && !isShrinklesBaked && (
          <g pointerEvents="none" opacity="0.72">
            <line x1={artworkBounds.x} y1={Math.max(7.5, artworkBounds.y - 4.5)} x2={artworkBounds.x + artworkBounds.w} y2={Math.max(7.5, artworkBounds.y - 4.5)} stroke="#78716C" strokeWidth="0.28" />
            <text x={artworkBounds.x + artworkBounds.w / 2} y={Math.max(6.8, artworkBounds.y - 5.4)} textAnchor="middle" fontSize="2.8" fontFamily="ui-monospace, monospace" fontWeight="600" fill={isRealisticGlass && glassEnv === 'gallery' ? '#D6D3CD' : '#57534E'}>{artworkBounds.w} mm</text>
            <line x1={Math.max(8, artworkBounds.x - 4.5)} y1={artworkBounds.y} x2={Math.max(8, artworkBounds.x - 4.5)} y2={artworkBounds.y + artworkBounds.h} stroke="#78716C" strokeWidth="0.28" />
            <text x={Math.max(6.8, artworkBounds.x - 5.8)} y={artworkBounds.y + artworkBounds.h / 2} textAnchor="middle" fontSize="2.8" fontFamily="ui-monospace, monospace" fontWeight="600" fill={isRealisticGlass && glassEnv === 'gallery' ? '#D6D3CD' : '#57534E'} transform={`rotate(-90 ${Math.max(6.8, artworkBounds.x - 5.8)} ${artworkBounds.y + artworkBounds.h / 2})`}>{artworkBounds.h} mm</text>
          </g>
        )}

        {logoDataUrl ? <image href={logoDataUrl} x={boardW - 34} y={boardH - 13} width="29" height="9" preserveAspectRatio="xMaxYMid meet" opacity="0.78" pointerEvents="none" /> : <text x={boardW - 5} y={boardH - 4.5} textAnchor="end" fontSize="3.0" fontWeight="600" fill={isRealisticGlass && glassEnv === 'gallery' ? 'rgba(255,255,255,0.45)' : 'rgba(28,25,23,0.42)'} letterSpacing="0.8" pointerEvents="none">blossom</text>}

        {!isShrinklesBaked && renderPartCallouts(visibleSteps)}
        {draftPreviewItems.map((dItem, i) => <g key={`draft_${i}`} opacity={i === 0 ? 1 : 0.72}>{renderSingleElement(dItem, 'none', false, 'main', activeStepIdx)}</g>)}
        {/* 실시간 CAD 길이·각도·치수 텔레메트리 HUD */}
        {draftEl && (() => {
          let label = '', hx = 0, hy = 0;
          if (draftEl.type === 'line' || draftEl.type === 'curve') {
            const len = Math.hypot(draftEl.x2 - draftEl.x1, draftEl.y2 - draftEl.y1);
            const ang = (Math.atan2(draftEl.y2 - draftEl.y1, draftEl.x2 - draftEl.x1) * 180) / Math.PI;
            label = `L ${len.toFixed(1)}mm · ${ang.toFixed(1)}°`;
            hx = draftEl.x2 + 4 / safeZoom; hy = draftEl.y2 - 4 / safeZoom;
          } else if (draftEl.type === 'shape') {
            label = `${(draftEl.w || 0).toFixed(1)} × ${(draftEl.h || 0).toFixed(1)} mm`;
            hx = (draftEl.x || 0) + (draftEl.w || 0) + 3 / safeZoom; hy = (draftEl.y || 0) - 3 / safeZoom;
          }
          if (!label) return null;
          return (
            <g pointerEvents="none" transform={`translate(${hx} ${hy})`}>
              <rect x="0" y={-5.2 / safeZoom} width={(label.length * 2.1 + 4) / safeZoom} height={6.2 / safeZoom} rx={1.4 / safeZoom} fill="#1F2321" opacity="0.92" />
              <text x={2 / safeZoom} y={-1.1 / safeZoom} fontSize={2.7 / safeZoom} fontFamily="ui-monospace, monospace" fontWeight="700" fill="#F7F6F2">{label}</text>
            </g>
          );
        })()}

        {/* ISO/KS 설계 도면 프레임 & 타이틀 블록 (선도안/커팅선/몰드 단면 모드 시 자동 표시!) */}
        {isBlueprintSheet && (
          <g pointerEvents="none">
            <rect x="2.2" y="2.2" width={boardW - 4.4} height={boardH - 4.4} fill="none" stroke="#2F3A36" strokeWidth="0.35" />
            <rect x="3.4" y="3.4" width={boardW - 6.8} height={boardH - 6.8} fill="none" stroke="#2F3A36" strokeWidth="0.16" />
            <g transform={`translate(${Math.max(4, boardW - 68)} ${Math.max(4, boardH - 14.5)})`}>
              <rect x="0" y="0" width="64.5" height="11" fill="#FFFFFF" stroke="#2F3A36" strokeWidth="0.28" />
              <line x1="0" y1="5.2" x2="64.5" y2="5.2" stroke="#2F3A36" strokeWidth="0.18" />
              <line x1="36" y1="0" x2="36" y2="11" stroke="#2F3A36" strokeWidth="0.18" />
              <text x="2" y="3.7" fontSize="2.3" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#1F2321">BLOSSOM CAD · 1:1</text>
              <text x="38" y="3.7" fontSize="2.2" fontFamily="ui-monospace, monospace" fill="#C47B6A">{boardW}×{boardH} mm</text>
              <text x="2" y="9.0" fontSize="2.0" fontFamily="ui-monospace, monospace" fill="#57534E">LAYERS: {steps.length} · Z: {steps.reduce((s, st) => s + (Number(st.thicknessMm) || 2), 0).toFixed(1)}mm</text>
              <text x="38" y="9.0" fontSize="2.0" fontFamily="ui-monospace, monospace" fill="#57534E">{artworkBounds ? `ART ${artworkBounds.w}×${artworkBounds.h}` : 'READY'}</text>
            </g>
          </g>
        )}

        {/* 풀드-스트링 손떨림 보정 라이브 테더(실타래) 시각화 */}
        {stabTether && (
          <g pointerEvents="none">
            <circle cx={stabTether.penX} cy={stabTether.penY} r={Math.max(1.2 / safeZoom, stabTether.r)} fill="none" stroke={craftAccent} strokeWidth={0.35 / safeZoom} strokeDasharray={`${1.2 / safeZoom} ${1.0 / safeZoom}`} opacity="0.55" />
            <line x1={stabTether.penX} y1={stabTether.penY} x2={stabTether.rawX} y2={stabTether.rawY} stroke={craftAccent} strokeWidth={0.45 / safeZoom} opacity="0.75" />
            <circle cx={stabTether.penX} cy={stabTether.penY} r={1.15 / safeZoom} fill="#C47B6A" />
          </g>
        )}

        {/* 올가미(Lasso) 선택 경로 라이브 표시 */}
        {lassoPts.length > 1 && (
          <path d={pointsToSmoothSvgPath(lassoPts, true)} fill="rgba(37,99,235,0.10)" stroke="#C47B6A" strokeWidth={0.55 / safeZoom} strokeDasharray="2 1.2" pointerEvents="none" />
        )}

        {/* 드래그 영역 선택(Marquee) 박스 */}
        {marqueeBox && (
          <rect x={Math.min(marqueeBox.x1, marqueeBox.x2)} y={Math.min(marqueeBox.y1, marqueeBox.y2)} width={Math.abs(marqueeBox.x2 - marqueeBox.x1)} height={Math.abs(marqueeBox.y2 - marqueeBox.y1)} fill="rgba(37,99,235,0.08)" stroke={craftAccent} strokeWidth={0.45 / safeZoom} strokeDasharray="1.8 1.2" pointerEvents="none" />
        )}

        {/* 펜 툴 미리보기 */}
        {activeTool === 'pen' && penNodes.length > 0 && (
          <g>
            <path d={nodesToSvgPath(penCursor && penDraggingIdx < 0 ? [...penNodes, penCursor] : penNodes, false)} fill="none" stroke="#9A7B56" strokeWidth={0.6 / safeZoom} strokeDasharray="1.6 1.0" />
            {penNodes.map((n, i) => (
              <g key={i}>
                {n.hx1 !== undefined && (<><line x1={n.hx1} y1={n.hy1} x2={n.hx2} y2={n.hy2} stroke={craftAccent} strokeWidth={0.35 / safeZoom} /><circle cx={n.hx1} cy={n.hy1} r={1.0 / safeZoom} fill="#C47B6A" /><circle cx={n.hx2} cy={n.hy2} r={1.0 / safeZoom} fill="#C47B6A" /></>)}
                <rect x={n.x - 1.1 / safeZoom} y={n.y - 1.1 / safeZoom} width={2.2 / safeZoom} height={2.2 / safeZoom} fill={i === 0 ? '#9A7B56' : '#FFFFFF'} stroke="#1C1917" strokeWidth={0.4 / safeZoom} />
              </g>
            ))}
          </g>
        )}

        {snapGuide.v !== null && <line x1={snapGuide.v} y1="0" x2={snapGuide.v} y2={boardH} stroke="#9A7B56" strokeWidth={0.35 / safeZoom} strokeDasharray="1.8 1.2" pointerEvents="none" />}
        {snapGuide.h !== null && <line x1="0" y1={snapGuide.h} x2={boardW} y2={snapGuide.h} stroke="#9A7B56" strokeWidth={0.35 / safeZoom} strokeDasharray="1.8 1.2" pointerEvents="none" />}

        {/* 다중 선택 하이라이트 박스 */}
        {!readOnly && !isShrinklesBaked && selectedElIds.length > 1 && (activeStep?.elements || []).filter((e) => selectedElIds.includes(e.id)).map((el) => {
          const b = getElementBounds(el);
          return <rect key={`ms_${el.id}`} x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke={craftAccent} strokeWidth={0.45 / safeZoom} strokeDasharray="1.8 1.0" pointerEvents="none" />;
        })}

        {/* 단일 선택 바운딩 박스 + 회전 핸들 + 크기 조절 핸들 + 베지어 핸들 */}
        {!readOnly && !isShrinklesBaked && selectedEl && selBounds && selectedElIds.length === 1 && (activeTool === 'select' || activeTool === 'node_edit') && (
          <g>
            <rect x={selBounds.x} y={selBounds.y} width={selBounds.w} height={selBounds.h} fill="none" stroke={craftAccent} strokeWidth={0.4 / safeZoom} strokeDasharray="1.6 1.0" pointerEvents="none" />
            <text x={selBounds.x + selBounds.w / 2} y={selBounds.y + selBounds.h + 3.4 / safeZoom} textAnchor="middle" fontSize={2.6 / safeZoom} fontFamily="ui-monospace, monospace" fontWeight="700" fill={craftAccent} pointerEvents="none">
              {selBounds.w.toFixed(1)} × {selBounds.h.toFixed(1)} mm{selectedEl.rotate ? ` · ${selectedEl.rotate}°` : ''}
            </text>

            {/* 상단 직관 회전 핸들 */}
            {!selectedEl.locked && ['shape', 'png', 'text', 'raw_path', 'compound_path'].includes(selectedEl.type) && (
              <>
                <line x1={selBounds.x + selBounds.w / 2} y1={selBounds.y} x2={selBounds.x + selBounds.w / 2} y2={selBounds.y - 6 / safeZoom} stroke={craftAccent} strokeWidth={0.35 / safeZoom} />
                <circle cx={selBounds.x + selBounds.w / 2} cy={selBounds.y - 6.8 / safeZoom} r={1.6 / safeZoom} fill="#FFFFFF" stroke={craftAccent} strokeWidth={0.5 / safeZoom} style={{ cursor: 'grab' }} onPointerDown={(e) => startElementInteraction(e, selectedEl, 'rotate')} />
                <rect x={selBounds.x + selBounds.w - 1.5 / safeZoom} y={selBounds.y + selBounds.h - 1.5 / safeZoom} width={3.0 / safeZoom} height={3.0 / safeZoom} fill="#FFFFFF" stroke={craftAccent} strokeWidth={0.5 / safeZoom} style={{ cursor: 'nwse-resize' }} onPointerDown={(e) => startElementInteraction(e, selectedEl, 'resize')} />
              </>
            )}

            {selectedEl.type === 'curve' && !selectedEl.locked && (
              <>
                <line x1={selectedEl.x1} y1={selectedEl.y1} x2={selectedEl.cx} y2={selectedEl.cy} stroke={craftAccent} strokeWidth={0.35 / safeZoom} />
                <line x1={selectedEl.x2} y1={selectedEl.y2} x2={selectedEl.cx} y2={selectedEl.cy} stroke={craftAccent} strokeWidth={0.35 / safeZoom} />
                <rect x={selectedEl.x1 - 1.2 / safeZoom} y={selectedEl.y1 - 1.2 / safeZoom} width={2.4 / safeZoom} height={2.4 / safeZoom} fill="#FFFFFF" stroke={craftAccent} strokeWidth={0.5 / safeZoom} style={{ cursor: 'grab' }} onPointerDown={(e) => startElementInteraction(e, selectedEl, 'curve_p1')} />
                <rect x={selectedEl.x2 - 1.2 / safeZoom} y={selectedEl.y2 - 1.2 / safeZoom} width={2.4 / safeZoom} height={2.4 / safeZoom} fill="#FFFFFF" stroke={craftAccent} strokeWidth={0.5 / safeZoom} style={{ cursor: 'grab' }} onPointerDown={(e) => startElementInteraction(e, selectedEl, 'curve_p2')} />
                <circle cx={selectedEl.cx} cy={selectedEl.cy} r={1.6 / safeZoom} fill={craftAccent} stroke="#FFFFFF" strokeWidth={0.45 / safeZoom} style={{ cursor: 'grab' }} onPointerDown={(e) => startElementInteraction(e, selectedEl, 'curve_cp')} />
              </>
            )}

            {/* 세그먼트 위 클릭 -> de Casteljau 정밀 앵커 점 추가(+) */}
            {selectedEl.type === 'path' && activeTool === 'node_edit' && !selectedEl.locked && (selectedEl.nodes || []).map((nd, ni, arr) => {
              const nextIdx = selectedEl.closed ? (ni + 1) % arr.length : ni + 1;
              if (nextIdx >= arr.length) return null;
              const nxt = arr[nextIdx];
              const segD = (nd.hx2 !== undefined || nxt.hx1 !== undefined)
                ? `M ${nd.x} ${nd.y} C ${nd.hx2 ?? nd.x} ${nd.hy2 ?? nd.y}, ${nxt.hx1 ?? nxt.x} ${nxt.hy1 ?? nxt.y}, ${nxt.x} ${nxt.y}`
                : `M ${nd.x} ${nd.y} L ${nxt.x} ${nxt.y}`;
              return (
                <path
                  key={`seg_${ni}`}
                  d={segD}
                  fill="none"
                  stroke={nodeEditAction === 'add' ? 'rgba(37,99,235,0.45)' : 'transparent'}
                  strokeWidth={(nodeEditAction === 'add' ? 3.2 : 2.4) / safeZoom}
                  style={{ cursor: nodeEditAction === 'add' ? 'copy' : 'default' }}
                  onPointerDown={(e) => {
                    if (nodeEditAction !== 'add') return;
                    e.stopPropagation();
                    const clickPt = toBoardMm(e.clientX, e.clientY, true);
                    // 클릭 위치에 가장 가까운 베지어 파라미터 t 탐색
                    let bestT = 0.5, bestD = Infinity;
                    const p0 = nd, p1 = { x: nd.hx2 ?? nd.x, y: nd.hy2 ?? nd.y }, p2 = { x: nxt.hx1 ?? nxt.x, y: nxt.hy1 ?? nxt.y }, p3 = nxt;
                    for (let k = 1; k <= 19; k++) {
                      const t = k / 20, mt = 1 - t;
                      const sx = mt ** 3 * p0.x + 3 * mt ** 2 * t * p1.x + 3 * mt * t ** 2 * p2.x + t ** 3 * p3.x;
                      const sy = mt ** 3 * p0.y + 3 * mt ** 2 * t * p1.y + 3 * mt * t ** 2 * p2.y + t ** 3 * p3.y;
                      const d2 = (sx - clickPt.x) ** 2 + (sy - clickPt.y) ** 2;
                      if (d2 < bestD) { bestD = d2; bestT = t; }
                    }
                    const nextNodes = insertBezierNodeAtSegment(selectedEl.nodes, ni, Boolean(selectedEl.closed), bestT);
                    onUpdateElement?.(selectedEl.id, { nodes: nextNodes }, true);
                  }}
                />
              );
            })}

            {selectedEl.type === 'path' && !selectedEl.locked && (selectedEl.nodes || []).map((nd, ni) => (
              <g key={ni}>
                {activeTool === 'node_edit' && nd.hx1 !== undefined && (<><line x1={nd.x} y1={nd.y} x2={nd.hx1} y2={nd.hy1} stroke="#C47B6A" strokeWidth={0.34 / safeZoom} /><circle cx={nd.hx1} cy={nd.hy1} r={1.35 / safeZoom} fill="#A67C5B" stroke="#FFFFFF" strokeWidth={0.35 / safeZoom} style={{ cursor: 'grab' }} onPointerDown={(e) => startElementInteraction(e, selectedEl, 'path_h1', { nodeIdx: ni })} /></>)}
                {activeTool === 'node_edit' && nd.hx2 !== undefined && (<><line x1={nd.x} y1={nd.y} x2={nd.hx2} y2={nd.hy2} stroke="#C47B6A" strokeWidth={0.34 / safeZoom} /><circle cx={nd.hx2} cy={nd.hy2} r={1.35 / safeZoom} fill="#A67C5B" stroke="#FFFFFF" strokeWidth={0.35 / safeZoom} style={{ cursor: 'grab' }} onPointerDown={(e) => startElementInteraction(e, selectedEl, 'path_h2', { nodeIdx: ni })} /></>)}
                <rect
                  x={nd.x - (activeTool === 'node_edit' ? 1.55 : 1.0) / safeZoom}
                  y={nd.y - (activeTool === 'node_edit' ? 1.55 : 1.0) / safeZoom}
                  width={(activeTool === 'node_edit' ? 3.1 : 2.0) / safeZoom}
                  height={(activeTool === 'node_edit' ? 3.1 : 2.0) / safeZoom}
                  rx={(nd.hx1 !== undefined || nd.hx2 !== undefined) ? (1.5 / safeZoom) : 0}
                  fill={activeTool === 'node_edit' ? (nodeEditAction === 'delete' ? '#A85D57' : nodeEditAction === 'smooth' ? '#A67C5B' : '#48635B') : '#FFFFFF'}
                  stroke="#FFFFFF"
                  strokeWidth={0.45 / safeZoom}
                  style={{ cursor: nodeEditAction === 'delete' ? 'not-allowed' : nodeEditAction === 'smooth' ? 'pointer' : 'grab' }}
                  onDoubleClick={(e) => {
                    if (activeTool !== 'node_edit') return;
                    e.stopPropagation();
                    onUpdateElement?.(selectedEl.id, { nodes: toggleBezierNodeSmooth(selectedEl.nodes, ni, Boolean(selectedEl.closed)) }, true);
                  }}
                  onPointerDown={(e) => {
                    if (activeTool === 'node_edit' && (nodeEditAction === 'delete' || e.altKey)) {
                      e.stopPropagation();
                      const pruned = deleteBezierNodeAt(selectedEl.nodes, ni, Boolean(selectedEl.closed));
                      onUpdateElement?.(selectedEl.id, { nodes: pruned }, true);
                      return;
                    }
                    if (activeTool === 'node_edit' && nodeEditAction === 'smooth') {
                      e.stopPropagation();
                      onUpdateElement?.(selectedEl.id, { nodes: toggleBezierNodeSmooth(selectedEl.nodes, ni, Boolean(selectedEl.closed)) }, true);
                      return;
                    }
                    startElementInteraction(e, selectedEl, 'path_node', { nodeIdx: ni });
                  }}
                />
              </g>
            ))}

            {selectedEl.type === 'freehand' && activeTool === 'node_edit' && !selectedEl.locked && (selectedEl.points || []).map((pt, pi) => (
              <circle key={pi} cx={pt.x} cy={pt.y} r={1.3 / safeZoom} fill={craftAccent} stroke="#FFFFFF" strokeWidth={0.4 / safeZoom} style={{ cursor: 'grab' }} onPointerDown={(e) => startElementInteraction(e, selectedEl, 'fh_node', { nodeIdx: pi })} />
            ))}
          </g>
        )}
      </svg>

      {/* 품목별 독립 스튜디오 첫걸음 스타터 카드 (그리기 시작하면 즉시 사라짐) */}
      {!readOnly && viewMode === '2d' && totalElementCount === 0 && !draftEl && penNodes.length === 0 && !underlayImage && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
          <div className={`pointer-events-auto max-w-lg w-full rounded-2xl border px-6 py-5 text-center shadow-xl backdrop-blur-md space-y-3.5 ${isDark ? 'bg-[#1D1B1A]/94 border-white/12 text-[#F5F5F7]' : 'bg-white/95 border-[#1C1917]/12 text-[#1C1917]'}`}>
            <div className="flex items-center justify-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: craftAccent }} />
              <span className="text-[10.5px] font-mono font-extrabold tracking-widest uppercase" style={{ color: craftAccent }}>
                {studioProfile?.studioCode || 'CRAFT ATELIER'}
              </span>
            </div>
            <div className="space-y-1">
              <div className="text-[16px] font-extrabold tracking-tight">{studioProfile?.emptyTitle || '깨끗한 새 도안 캔버스입니다'}</div>
              <p className={`text-[12px] leading-relaxed break-keep ${isDark ? 'text-[#A8A29E]' : 'text-[#57534E]'}`}>
                {studioProfile?.emptyDesc || '아래 스타터 도안으로 바로 시작하거나 스케치·PDF를 올려 자동으로 일러스트 도안을 생성해 보세요.'}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              {(studioProfile?.starters || [
                { id: 'sketch', label: '손으로 스케치', sub: '자유 드로잉' },
                { id: 'shape', label: '도형 · 글자 놓기', sub: '20종 순수 도형' },
                { id: 'trace', label: '스케치·PDF 인식', sub: '자동 벡터화' }
              ]).map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onQuickStartAction?.(st.id)}
                  style={idx === 0 ? { backgroundColor: craftAccent, color: '#FFFFFF' } : undefined}
                  className={`px-2.5 py-2.5 rounded-xl border text-center cursor-pointer transition-all hover:opacity-92 ${
                    idx === 0
                      ? 'border-transparent shadow-sm'
                      : idx === 2
                      ? 'bg-[#2C2623] text-white border-transparent dark:bg-white/90 dark:text-[#1C1917]'
                      : isDark
                      ? 'bg-white/5 border-white/14 hover:bg-white/10'
                      : 'bg-[#F7F5F2] border-[#1C1917]/12 hover:bg-[#EFECE6]'
                  }`}
                >
                  <div className="text-[11.5px] font-extrabold leading-tight">{st.label}</div>
                  {st.sub && <div className="text-[9.5px] opacity-75 mt-0.5 truncate">{st.sub}</div>}
                </button>
              ))}
            </div>
            <div className="pt-0.5 flex items-center justify-center gap-3 text-[11px]">
              <button type="button" onClick={() => onQuickStartAction?.('sketch')} className={`underline underline-offset-2 cursor-pointer font-semibold ${isDark ? 'text-[#A8A29E] hover:text-white' : 'text-[#78716C] hover:text-[#1C1917]'}`}>
                빈 종이에 직접 스케치하기
              </button>
              <span className="opacity-30">·</span>
              <button type="button" onClick={() => onQuickStartAction?.('shape')} className={`underline underline-offset-2 cursor-pointer font-semibold ${isDark ? 'text-[#A8A29E] hover:text-white' : 'text-[#78716C] hover:text-[#1C1917]'}`}>
                도형·글자 직접 배치
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QuickShape 자동 직선/원 보정 배지 */}
      {quickShapeBadge && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-[#3A322E]/92 text-[#FFFDF9] text-[12px] font-bold shadow-lg backdrop-blur-sm">
          {quickShapeBadge}
        </div>
      )}

      {/* 펜 툴 작업 확정 바 */}
      {activeTool === 'pen' && penNodes.length > 0 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-[#1C1917]/95 text-[#F5F5F7] text-[11px] font-medium flex items-center gap-2 shadow-xl backdrop-blur-md">
          <span className="font-mono text-[10px] opacity-75">점 {penNodes.length}개</span>
          <button type="button" onClick={() => commitPenPath(false)} className="px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer">열린 선 완성</button>
          {penNodes.length >= 3 && <button type="button" onClick={() => commitPenPath(true)} className="px-2.5 py-0.5 rounded-full bg-[#C47B6A] text-white text-[#141311] font-semibold cursor-pointer">도형 닫기</button>}
          <button type="button" onClick={() => { setPenNodes([]); setPenCursor(null); }} className="px-1.5 text-stone-400 hover:text-white cursor-pointer">취소</button>
        </div>
      )}
    </div>
  );
}
