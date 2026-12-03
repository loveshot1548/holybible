// src/metaverse/voxel/VoxelEngine.js
// Standardized LEGO ABS Brick & Physics Engine (4 Biomes incl. City · 46 Props · 18 Animals · 18 Minifigs · Unified Rotated AABB Contact)
import * as THREE from 'three';

// =====================================================================
// 1. 정품 LEGO 브릭 규격 & 공식 ABS 컬러 팔레트
// =====================================================================
export const STUD_UNIT = 0.5;

export const LEGO_PART_SHAPES = [
  { id: 'brick_1x1', label: '1×1 브릭', sx: 1, sz: 1, h: 0.6, studs: true },
  { id: 'brick_1x2', label: '1×2 브릭', sx: 2, sz: 1, h: 0.6, studs: true },
  { id: 'brick_1x4', label: '1×4 브릭', sx: 4, sz: 1, h: 0.6, studs: true },
  { id: 'brick_2x2', label: '2×2 브릭', sx: 2, sz: 2, h: 0.6, studs: true },
  { id: 'brick_2x4', label: '2×4 브릭', sx: 4, sz: 2, h: 0.6, studs: true },
  { id: 'plate_2x2', label: '2×2 플레이트', sx: 2, sz: 2, h: 0.24, studs: true },
  { id: 'plate_2x4', label: '2×4 플레이트', sx: 4, sz: 2, h: 0.24, studs: true },
  { id: 'tile_2x2', label: '2×2 유광타일', sx: 2, sz: 2, h: 0.20, studs: false },
  { id: 'slope_2x2', label: '경사 지붕', sx: 2, sz: 2, h: 0.6, studs: true },
  { id: 'arch_1x4', label: '아치 문틀', sx: 4, sz: 1, h: 0.9, studs: true },
  { id: 'window_1x2', label: '유리 창문', sx: 2, sz: 1, h: 0.9, studs: true },
  { id: 'round_1x1', label: '원통 기둥', sx: 1, sz: 1, h: 0.6, studs: true }
];

export const LEGO_SHAPE_MAP = LEGO_PART_SHAPES.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {});

export const LEGO_COLOR_PALETTE = [
  { id: 'red', label: '레드', hex: '#D01012' },
  { id: 'blue', label: '블루', hex: '#0055BF' },
  { id: 'yellow', label: '옐로우', hex: '#F2CD37' },
  { id: 'white', label: '화이트', hex: '#F4F6F8' },
  { id: 'black', label: '블랙', hex: '#1B1E23' },
  { id: 'green', label: '그린', hex: '#237841' },
  { id: 'bright_green', label: '라임', hex: '#2ECC71' },
  { id: 'orange', label: '오렌지', hex: '#FE8A18' },
  { id: 'pink', label: '핑크', hex: '#F472B6' },
  { id: 'sky', label: '스카이', hex: '#38BDF8' },
  { id: 'tan', label: '베이지', hex: '#E4CD9E' },
  { id: 'nougat', label: '우드', hex: '#C67B42' },
  { id: 'brown', label: '브라운', hex: '#6F3E21' },
  { id: 'l_grey', label: '그레이', hex: '#A0A5A9' }
];

// =====================================================================
// 2. 블록 카탈로그 (지형 · 도시도로 · 광석 · 벽체 · 바닥 · 특수)
// =====================================================================
export const BLOCK_CATALOG = [
  // 지형 & 도시 도로
  { id: 'grass', cat: '지형', label: '레고잔디', icon: '🟩', color: '#237841', accent: '#185A2F', hi: '#329B56', drop: 'dirt', hp: 1, roughness: 0.18 },
  { id: 'dirt', cat: '지형', label: '브라운흙', icon: '🟫', color: '#7C4728', accent: '#5B321A', hi: '#965934', drop: 'dirt', hp: 1, roughness: 0.20 },
  { id: 'farm_soil', cat: '지형', label: '마른텃밭', icon: '🌱', color: '#6B3E23', accent: '#4C2A16', hi: '#824E2E', drop: 'dirt', hp: 1, roughness: 0.22 },
  { id: 'wet_soil', cat: '지형', label: '젖은텃밭', icon: '💧', color: '#452512', accent: '#2D1609', hi: '#59321A', drop: 'dirt', hp: 1, roughness: 0.14 },
  { id: 'sand', cat: '지형', label: '탄브릭길', icon: '🟨', color: '#E4CD9E', accent: '#CBB07A', hi: '#F2E0BA', drop: 'sand', hp: 1, roughness: 0.18 },
  { id: 'asphalt', cat: '지형', label: '아스팔트', icon: '🛣️', color: '#333942', accent: '#22262C', hi: '#4A525E', drop: 'stone', hp: 2, roughness: 0.22 },
  { id: 'crosswalk', cat: '지형', label: '횡단보도', icon: '🦓', color: '#333942', accent: '#F8FAFC', hi: '#FFFFFF', drop: 'stone', hp: 2, roughness: 0.20 },
  { id: 'sidewalk', cat: '지형', label: '도시인도', icon: '⬜', color: '#CBD5E1', accent: '#94A3B8', hi: '#E2E8F0', drop: 'stone', hp: 2, roughness: 0.16 },
  { id: 'water', cat: '지형', label: '투명물브릭', icon: '🌊', color: '#38BDF8', accent: '#0284C7', hi: '#BAE6FD', transparent: true, opacity: 0.72, hp: 1, roughness: 0.06 },
  { id: 'leaf', cat: '지형', label: '나뭇잎브릭', icon: '🌿', color: '#1E824C', accent: '#145E35', hi: '#2ECC71', drop: 'wood', hp: 1, roughness: 0.16 },
  { id: 'blossom', cat: '지형', label: '핑크벚꽃', icon: '🌸', color: '#F48FB1', accent: '#E05A8A', hi: '#F9B8CE', drop: 'wood', hp: 1, roughness: 0.16 },
  { id: 'cobble', cat: '지형', label: '라이트그레이', icon: '🪨', color: '#A0A5A9', accent: '#7D8287', hi: '#BDC2C6', drop: 'stone', hp: 2, roughness: 0.18 },
  { id: 'hay_block', cat: '지형', label: '골드건초', icon: '🌾', color: '#F2B830', accent: '#D09518', hi: '#FBD25E', drop: 'straw', hp: 1, roughness: 0.20 },

  // 광석 & 지하
  { id: 'ore_coal', cat: '광석', label: '석탄광석', icon: '⬛', color: '#5A6066', accent: '#1B1E22', hi: '#787F87', drop: 'coal', hp: 2, roughness: 0.20 },
  { id: 'ore_iron', cat: '광석', label: '철광석', icon: '🔩', color: '#646A70', accent: '#D4A57B', hi: '#8A9199', drop: 'iron', hp: 3, roughness: 0.18 },
  { id: 'ore_gold', cat: '광석', label: '황금광석', icon: '✨', color: '#646A70', accent: '#F2CD37', hi: '#FFE566', drop: 'gold', hp: 3, roughness: 0.14 },
  { id: 'ore_crystal', cat: '광석', label: '자수정원석', icon: '💎', color: '#5B4B7A', accent: '#A855F7', hi: '#D8B4FE', drop: 'crystal', hp: 3, emissive: '#9333EA', emissiveIntensity: 0.55, roughness: 0.12 },
  { id: 'bedrock', cat: '광석', label: '블랙암반', icon: '🌑', color: '#1F2329', accent: '#111418', hi: '#323842', unbreakable: true, hp: 99, roughness: 0.24 },

  // 벽체 (도시 타운하우스 컬러 포함)
  { id: 'ivory_wall', cat: '벽체', label: '화이트브릭', icon: '⬜', color: '#F4F6F8', accent: '#D6DCE2', hi: '#FFFFFF', drop: 'stone', hp: 2, roughness: 0.14 },
  { id: 'stucco', cat: '벽체', label: '크림브릭', icon: '🏛️', color: '#EFE2C6', accent: '#D5C39E', hi: '#FAF1DD', drop: 'stone', hp: 2, roughness: 0.16 },
  { id: 'temba_wood', cat: '벽체', label: '누가우드', icon: '🪵', color: '#C67B42', accent: '#9A592A', hi: '#DC9258', drop: 'wood', hp: 2, roughness: 0.16 },
  { id: 'stone', cat: '벽체', label: '다크그레이', icon: '🧱', color: '#6C7278', accent: '#50555B', hi: '#868D94', drop: 'stone', hp: 2, roughness: 0.18 },
  { id: 'mossy_stone', cat: '벽체', label: '샌드그린벽', icon: '🪴', color: '#789A82', accent: '#5A7B64', hi: '#94B69E', drop: 'stone', hp: 2, roughness: 0.18 },
  { id: 'brick', cat: '벽체', label: '다크레드벽', icon: '🧱', color: '#9B2323', accent: '#751616', hi: '#BA3636', drop: 'stone', hp: 2, roughness: 0.16 },
  { id: 'city_blue', cat: '벽체', label: '샌드블루벽', icon: '🏢', color: '#607D9B', accent: '#47617C', hi: '#7E9BB8', drop: 'stone', hp: 2, roughness: 0.16 },
  { id: 'city_ochre', cat: '벽체', label: '머스타드벽', icon: '🏬', color: '#D99B26', accent: '#B07914', hi: '#F0B642', drop: 'stone', hp: 2, roughness: 0.16 },
  { id: 'granite', cat: '벽체', label: '슬레이트벽', icon: '🪨', color: '#4B5563', accent: '#333B46', hi: '#647080', drop: 'stone', hp: 3, roughness: 0.18 },

  // 바닥/타일
  { id: 'marble', cat: '바닥', label: '화이트타일', icon: '◻️', color: '#F1F5F9', accent: '#CBD5E1', hi: '#FFFFFF', drop: 'stone', hp: 2, roughness: 0.12 },
  { id: 'porcelain', cat: '바닥', label: '그레이타일', icon: '🔳', color: '#94A3B8', accent: '#64748B', hi: '#B4C1D0', drop: 'stone', hp: 2, roughness: 0.14 },
  { id: 'plank', cat: '바닥', label: '우드타일', icon: '🟧', color: '#C47B3B', accent: '#965824', hi: '#DA9150', drop: 'wood', hp: 1, roughness: 0.15 },
  { id: 'checker', cat: '바닥', label: '체크타일', icon: '🏁', color: '#F1F5F9', accent: '#1E293B', hi: '#FFFFFF', drop: 'stone', hp: 2, roughness: 0.12 },
  { id: 'carpet_red', cat: '바닥', label: '레드타일', icon: '🟥', color: '#C91A09', accent: '#961206', hi: '#E02E1D', drop: 'cloth', hp: 1, roughness: 0.16 },
  { id: 'carpet_navy', cat: '바닥', label: '블루타일', icon: '🟦', color: '#0055BF', accent: '#003D8A', hi: '#1B70DC', drop: 'cloth', hp: 1, roughness: 0.16 },

  // 지붕/특수
  { id: 'roof_red', cat: '특수', label: '레고레드지붕', icon: '🔺', color: '#D01012', accent: '#9E0A0C', hi: '#EB282A', drop: 'wood', hp: 2, roughness: 0.14 },
  { id: 'roof_blue', cat: '특수', label: '레고블루지붕', icon: '🔷', color: '#0055BF', accent: '#003C8A', hi: '#1E74E0', drop: 'wood', hp: 2, roughness: 0.14 },
  { id: 'wood', cat: '특수', label: '레고통나무', icon: '🌲', color: '#6F3E21', accent: '#4E2A14', hi: '#8A512E', drop: 'wood', hp: 2, roughness: 0.18 },
  { id: 'glass', cat: '특수', label: '투명유리브릭', icon: '🧊', color: '#8AD8F5', accent: '#E0F7FF', hi: '#FFFFFF', transparent: true, opacity: 0.44, drop: 'glass', hp: 1, roughness: 0.06 },
  { id: 'lantern', cat: '특수', label: '트랜스옐로우', icon: '🏮', color: '#FFE047', accent: '#D97706', hi: '#FFF6B3', emissive: '#F59E0B', emissiveIntensity: 1.4, drop: 'gold', hp: 1, roughness: 0.10 },
  { id: 'crystal_lamp', cat: '특수', label: '트랜스퍼플', icon: '🔮', color: '#D8B4FE', accent: '#7E22CE', hi: '#F3E8FF', emissive: '#A855F7', emissiveIntensity: 1.45, drop: 'crystal', hp: 1, roughness: 0.10 }
];

// =====================================================================
// 3. 규격화 46종 LEGO 아이템 카탈로그 (정확한 AABB 치수 w/d/h · 상판 착지 walkableTop)
// =====================================================================
export const PROP_CATEGORIES = ['전체', '도시', '마을', '교회', '가구', '자연'];

export const PROP_CATALOG = [
  // --- 도시 (13종) ---
  { id: 'lego_car_red', cat: '도시', label: '레고 스포츠카', icon: '🚗', solid: true, walkableTop: true, w: 1.05, d: 1.75, h: 0.72, recipe: { iron: 2, glass: 1 } },
  { id: 'lego_car_taxi', cat: '도시', label: '옐로우 택시', icon: '🚕', solid: true, walkableTop: true, w: 1.05, d: 1.75, h: 0.78, recipe: { iron: 2, gold: 1 } },
  { id: 'lego_bus', cat: '도시', label: '교회 셔틀버스', icon: '🚌', solid: true, walkableTop: true, w: 1.28, d: 2.55, h: 1.32, recipe: { iron: 4, glass: 2 } },
  { id: 'lego_firetruck', cat: '도시', label: '레고 소방차', icon: '🚒', solid: true, walkableTop: true, w: 1.18, d: 2.25, h: 1.15, recipe: { iron: 4, gold: 1 } },
  { id: 'traffic_light', cat: '도시', label: '신호등', icon: '🚦', solid: true, w: 0.34, d: 0.34, h: 2.25, isLight: true, recipe: { iron: 2, coal: 1 } },
  { id: 'street_lamp', cat: '도시', label: '클래식 가로등', icon: '💡', solid: true, w: 0.34, d: 0.34, h: 2.35, isLight: true, recipe: { iron: 1, gold: 1 } },
  { id: 'fountain', cat: '도시', label: '광장 분수대', icon: '⛲', solid: true, walkableTop: true, w: 1.90, d: 1.90, h: 0.52, isWaterSource: true, recipe: { stone: 6, crystal: 1 } },
  { id: 'park_bench', cat: '도시', label: '공원 벤치', icon: '🛋️', solid: true, walkableTop: true, w: 1.32, d: 0.56, h: 0.44, recipe: { wood: 2, iron: 1 } },
  { id: 'hydrant', cat: '도시', label: '빨간 소화전', icon: '🧯', solid: true, w: 0.34, d: 0.34, h: 0.65, recipe: { iron: 1 } },
  { id: 'mailbox', cat: '도시', label: '빨간 우체통', icon: '📮', solid: true, w: 0.38, d: 0.38, h: 1.02, recipe: { iron: 1 } },
  { id: 'bus_stop', cat: '도시', label: '버스 정류장', icon: '🚏', solid: true, w: 1.65, d: 0.65, h: 1.95, recipe: { iron: 2, glass: 2 } },
  { id: 'cafe_stall', cat: '도시', label: '노천 카페가판', icon: '☕', solid: true, w: 1.55, d: 0.85, h: 1.75, recipe: { wood: 3, cloth: 2 } },
  { id: 'phone_booth', cat: '도시', label: '공중전화부스', icon: '☎️', solid: true, w: 0.78, d: 0.78, h: 1.85, recipe: { iron: 2, glass: 2 } },

  // --- 마을 & 농장 (12종) ---
  { id: 'windmill', cat: '마을', label: '레고 풍차', icon: '🎡', solid: true, w: 1.35, d: 1.35, h: 3.1, recipe: { wood: 5, stone: 4, cloth: 2 } },
  { id: 'playground', cat: '마을', label: '놀이터 미끄럼틀', icon: '🛝', solid: true, walkableTop: true, w: 1.35, d: 1.65, h: 1.15, recipe: { wood: 3, iron: 2 } },
  { id: 'well', cat: '마을', label: '돌벽 기와우물', icon: '🪣', solid: true, w: 1.02, d: 1.02, h: 1.75, isWaterSource: true, recipe: { stone: 4, wood: 2 } },
  { id: 'campfire', cat: '마을', label: '장작 모닥불', icon: '🔥', solid: false, w: 0.85, d: 0.85, h: 0.45, isLight: true, recipe: { wood: 3, coal: 1 } },
  { id: 'hay_bale', cat: '마을', label: '볏짚더미', icon: '🌾', solid: true, walkableTop: true, w: 0.82, d: 0.62, h: 0.58, recipe: { straw: 2 } },
  { id: 'fruit_basket', cat: '마을', label: '과일바구니', icon: '🧺', solid: false, w: 0.62, d: 0.54, h: 0.40, recipe: { wood: 1, crop: 2 } },
  { id: 'cart', cat: '마을', label: '나무수레', icon: '🛒', solid: true, walkableTop: true, w: 0.92, d: 1.15, h: 0.62, recipe: { wood: 4, iron: 1 } },
  { id: 'bucket', cat: '마을', label: '물양동이', icon: '🪣', solid: false, w: 0.36, d: 0.36, h: 0.36, recipe: { wood: 1, iron: 1 } },
  { id: 'fence_wood', cat: '마을', label: '나무울타리', icon: '🪵', solid: true, isFence: true, w: 0.94, d: 0.28, h: 0.82, recipe: { wood: 1 } },
  { id: 'fence_log', cat: '마을', label: '통나무울타리', icon: '🌲', solid: true, isFence: true, w: 0.94, d: 0.28, h: 0.82, recipe: { wood: 2 } },
  { id: 'fence_stone', cat: '마을', label: '돌울타리', icon: '🪨', solid: true, isFence: true, w: 0.94, d: 0.30, h: 0.64, recipe: { stone: 2 } },
  { id: 'door', cat: '마을', label: '여닫이문', icon: '🚪', solid: true, isDoor: true, w: 0.24, d: 0.92, h: 1.94, recipe: { wood: 2 } },

  // --- 교회 & 찬양 (11종) ---
  { id: 'cross', cat: '교회', label: '황금십자가', icon: '✝️', solid: true, w: 0.96, d: 0.24, h: 1.75, recipe: { wood: 1, gold: 2 } },
  { id: 'pulpit', cat: '교회', label: '원목강대상', icon: '📖', solid: true, w: 0.92, d: 0.58, h: 0.96, recipe: { wood: 3, gold: 1 } },
  { id: 'offering', cat: '교회', label: '헌금함', icon: '📦', solid: true, w: 0.50, d: 0.46, h: 0.88, recipe: { wood: 2, gold: 1 } },
  { id: 'pew', cat: '교회', label: '성도장의자', icon: '🪑', solid: true, walkableTop: true, w: 1.85, d: 0.54, h: 0.46, recipe: { wood: 3, cloth: 1 } },
  { id: 'piano', cat: '교회', label: '그랜드피아노', icon: '🎹', solid: true, w: 1.18, d: 1.32, h: 0.92, recipe: { wood: 4, stone: 2 } },
  { id: 'drum', cat: '교회', label: '드럼세트', icon: '🥁', solid: true, w: 0.95, d: 0.85, h: 0.95, recipe: { wood: 2, gold: 2 } },
  { id: 'guitar_ac', cat: '교회', label: '통기타', icon: '🎸', solid: false, w: 0.34, d: 0.20, h: 0.66, recipe: { wood: 2 } },
  { id: 'guitar_el', cat: '교회', label: '일렉기타', icon: '⚡', solid: false, w: 0.34, d: 0.20, h: 0.66, recipe: { wood: 2, gold: 1 } },
  { id: 'cello', cat: '교회', label: '첼로', icon: '🎻', solid: false, w: 0.36, d: 0.24, h: 0.78, recipe: { wood: 3 } },
  { id: 'synth', cat: '교회', label: '신디사이저', icon: '🎛️', solid: true, w: 1.15, d: 0.42, h: 0.78, recipe: { stone: 2, gold: 1 } },
  { id: 'speaker', cat: '교회', label: '스피커', icon: '🔊', solid: true, walkableTop: true, w: 0.50, d: 0.44, h: 0.84, recipe: { wood: 2, stone: 1 } },
  { id: 'mic', cat: '교회', label: '스탠드마이크', icon: '🎤', solid: false, w: 0.25, d: 0.25, h: 1.12, recipe: { stone: 1, gold: 1 } },

  // --- 가구 (5종) ---
  { id: 'table', cat: '가구', label: '식탁테이블', icon: '🍽️', solid: true, walkableTop: true, w: 0.94, d: 0.94, h: 0.76, recipe: { wood: 2 } },
  { id: 'chair', cat: '가구', label: '원목의자', icon: '🪑', solid: false, walkableTop: true, w: 0.48, d: 0.48, h: 0.42, recipe: { wood: 1 } },
  { id: 'bed', cat: '가구', label: '침대', icon: '🛏️', solid: true, walkableTop: true, w: 0.94, d: 1.56, h: 0.38, recipe: { wood: 2, cloth: 2 } },
  { id: 'window', cat: '가구', label: '아치형창문', icon: '🪟', solid: true, w: 0.92, d: 0.18, h: 0.96, recipe: { wood: 1, glass: 2 } },
  { id: 'mirror', cat: '가구', label: '전신거울', icon: '🪞', solid: true, w: 0.64, d: 0.14, h: 1.48, recipe: { wood: 1, glass: 2 } },

  // --- 자연/조명 (6종) ---
  { id: 'torch', cat: '자연', label: '랜턴기둥', icon: '🏮', solid: true, w: 0.32, d: 0.32, h: 1.32, isLight: true, recipe: { wood: 1, coal: 1 } },
  { id: 'flower', cat: '자연', label: '들꽃화분', icon: '🪴', solid: false, w: 0.44, d: 0.44, h: 0.56, recipe: { dirt: 1 } },
  { id: 'flower_tulip', cat: '자연', label: '빨간튤립', icon: '🌷', solid: false, w: 0.45, d: 0.45, h: 0.40, recipe: { dirt: 1 } },
  { id: 'flower_lavender', cat: '자연', label: '라벤더', icon: '🪻', solid: false, w: 0.45, d: 0.45, h: 0.40, recipe: { dirt: 1 } },
  { id: 'flower_daisy', cat: '자연', label: '흰데이지', icon: '🌼', solid: false, w: 0.45, d: 0.45, h: 0.40, recipe: { dirt: 1 } },
  { id: 'flower_rose', cat: '자연', label: '장미덤불', icon: '🌹', solid: false, w: 0.45, d: 0.45, h: 0.42, recipe: { dirt: 1 } }
];

// =====================================================================
// 4. 작물 6종 · 레고 동물 18종 · 물고기 5종 · 레고 피규어 18종(직업+동물코스튬)
// =====================================================================
export const CROP_CATALOG = [
  { id: 'rice', label: '황금벼', icon: '🌾', color: '#F2CD37', stem: '#237841', growSec: 12, heartReward: 10, harvestMat: 'straw', bonusProp: 'hay_bale' },
  { id: 'wheat', label: '밀', icon: '🌿', color: '#F8BB3D', stem: '#2E8B44', growSec: 11, heartReward: 8, harvestMat: 'straw', bonusProp: 'hay_bale' },
  { id: 'corn', label: '옥수수', icon: '🌽', color: '#F2CD37', stem: '#237841', growSec: 14, heartReward: 12, harvestMat: 'crop', bonusProp: 'fruit_basket' },
  { id: 'strawberry', label: '딸기', icon: '🍓', color: '#D01012', stem: '#237841', growSec: 13, heartReward: 10, harvestMat: 'crop', bonusProp: 'fruit_basket' },
  { id: 'pumpkin', label: '호박', icon: '🎃', color: '#FE8A18', stem: '#1E6B32', growSec: 16, heartReward: 14, harvestMat: 'crop', bonusProp: 'fruit_basket' },
  { id: 'sunflower', label: '해바라기', icon: '🌻', color: '#F2CD37', stem: '#237841', growSec: 10, heartReward: 12, harvestMat: 'gold', bonusProp: null }
];

export const ANIMAL_CATALOG = [
  // 농장/반려 (7종)
  { id: 'sheep', label: '어린양', icon: '🐑', bodyColor: '#F8FAFC', headColor: '#1E293B', accent: '#E2E8F0', scale: 0.92, sound: '메에~ 🐑', heartReward: 6, msg: '복슬복슬한 레고 어린양이 반갑게 비빕니다!' },
  { id: 'dog', label: '강아지', icon: '🐶', bodyColor: '#C67B42', headColor: '#9A592A', accent: '#6F3E21', scale: 0.85, sound: '멍멍! 🐶', heartReward: 6, msg: '꼬리를 힘차게 흔들며 반겨줍니다!' },
  { id: 'cat', label: '치즈고양이', icon: '🐱', bodyColor: '#FE8A18', headColor: '#FE8A18', accent: '#F8FAFC', scale: 0.72, sound: '야옹~ 🐱', heartReward: 6, msg: '따뜻한 햇살 아래 그르릉거립니다!' },
  { id: 'rabbit', label: '하얀토끼', icon: '🐰', bodyColor: '#FFFFFF', headColor: '#FFFFFF', accent: '#F48FB1', scale: 0.65, sound: '깡총! 🐰', heartReward: 5, msg: '귀를 쫑긋거리며 깡총 뛰어오릅니다!' },
  { id: 'chick', label: '병아리', icon: '🐥', bodyColor: '#F2CD37', headColor: '#F2CD37', accent: '#FE8A18', scale: 0.56, sound: '삐약! 🐥', heartReward: 4, msg: '노란 레고 병아리가 아장아장 따라옵니다!' },
  { id: 'cow', label: '얼룩젖소', icon: '🐄', bodyColor: '#F8FAFC', headColor: '#1E293B', accent: '#F48FB1', scale: 1.12, sound: '음메~ 🐄', heartReward: 8, msg: '순한 젖소가 신선한 우유를 선물합니다!' },
  { id: 'pig', label: '아기돼지', icon: '🐷', bodyColor: '#F48FB1', headColor: '#F48FB1', accent: '#EC407A', scale: 0.82, sound: '꿀꿀! 🐷', heartReward: 6, msg: '분홍 아기돼지가 신나게 코를 킁킁거립니다!' },
  // 야생/사파리/동물원 (11종 — 참조 이미지 기반 대폭 확장!)
  { id: 'elephant', label: '코끼리', icon: '🐘', bodyColor: '#94A3B8', headColor: '#94A3B8', accent: '#F8FAFC', scale: 1.25, sound: '뿌우~! 🐘', heartReward: 10, msg: '긴 코를 흔들며 힘차게 인사하는 레고 코끼리!' },
  { id: 'giraffe', label: '기린', icon: '🦒', bodyColor: '#F2CD37', headColor: '#F2CD37', accent: '#7C4728', scale: 1.05, sound: '음~ 🦒', heartReward: 10, msg: '긴 목으로 높은 나뭇잎을 쳐다보는 레고 기린!' },
  { id: 'panda', label: '판다', icon: '🐼', bodyColor: '#F8FAFC', headColor: '#FFFFFF', accent: '#18181B', scale: 0.96, sound: '우웅~ 🐼', heartReward: 9, msg: '대나무를 좋아하는 귀여운 레고 판다!' },
  { id: 'lion', label: '사자', icon: '🦁', bodyColor: '#EAB308', headColor: '#F59E0B', accent: '#9A3412', scale: 1.05, sound: '어흥! 🦁', heartReward: 10, msg: '풍성한 갈기를 뽐내는 용감한 유다의 사자!' },
  { id: 'tiger', label: '호랑이', icon: '🐯', bodyColor: '#F97316', headColor: '#FB923C', accent: '#18181B', scale: 1.02, sound: '어흥~! 🐯', heartReward: 10, msg: '줄무늬가 선명한 씩씩한 레고 호랑이!' },
  { id: 'horse', label: '갈색말', icon: '🐴', bodyColor: '#9A592A', headColor: '#7C4728', accent: '#451A03', scale: 1.08, sound: '히이잉~ 🐴', heartReward: 8, msg: '초원을 달리는 멋진 레고 조랑말!' },
  { id: 'crocodile', label: '악어', icon: '🐊', bodyColor: '#15803D', headColor: '#166534', accent: '#86EFAC', scale: 0.98, sound: '크르르 🐊', heartReward: 9, msg: '강가에서 일광욕을 즐기는 레고 악어!' },
  { id: 'dino', label: '티렉스공룡', icon: '🦖', bodyColor: '#22C55E', headColor: '#16A34A', accent: '#FACC15', scale: 1.18, sound: '크아앙! 🦖', heartReward: 12, msg: '아이들이 가장 좋아하는 초록 레고 티렉스!' },
  { id: 'fox', label: '사막여우', icon: '🦊', bodyColor: '#FE8A18', headColor: '#F59E0B', accent: '#FFFFFF', scale: 0.78, sound: '캉캉! 🦊', heartReward: 7, msg: '큰 귀를 팔랑이며 호기심 가득 쳐다봅니다!' },
  { id: 'penguin', label: '펭귄', icon: '🐧', bodyColor: '#1E293B', headColor: '#1E293B', accent: '#FFFFFF', scale: 0.82, sound: '꽥꽥! 🐧', heartReward: 8, msg: '설원의 펭귄이 뒤뚱뒤뚱 걸어옵니다!' },
  { id: 'polar_bear', label: '북극곰', icon: '🐻‍❄️', bodyColor: '#F8FAFC', headColor: '#F8FAFC', accent: '#1E293B', scale: 1.24, sound: '어흥~ 🐻‍❄️', heartReward: 10, msg: '듬직한 북극곰이 앞발을 들어 인사합니다!' }
];

export const FISH_CATALOG = [
  { id: 'koi', label: '비단잉어', body: '#FE8A18', stripe: '#FFFFFF', tail: '#F2CD37', size: 1.05 },
  { id: 'goldfish', label: '금붕어', body: '#D01012', stripe: '#F2CD37', tail: '#FE8A18', size: 0.78 },
  { id: 'bluetang', label: '블루탱', body: '#0055BF', stripe: '#18181B', tail: '#F2CD37', size: 0.88 },
  { id: 'clownfish', label: '흰동가리', body: '#FE8A18', stripe: '#FFFFFF', tail: '#FDBA74', size: 0.75 },
  { id: 'salmon', label: '은연어', body: '#A0A5A9', stripe: '#F8FAFC', tail: '#F48FB1', size: 1.15 }
];

// 18종 레고 미니피규어 (교회 8종 + 시티 직업 6종 + 동물 코스튬 4종!)
export const NPC_CATALOG = [
  // 교회 & 마을 (8종)
  { id: 'pastor', label: '담임목사님', icon: '✝️', role: '좋은나무교회 담임목사', gender: 'male', hairStyle: 'm_classic', shirt: '#1E293B', pants: '#0F172A', hair: '#18181B', msg: '할렐루야! 성도님들이 레고 브릭으로 가꾼 도시와 마을에 주님의 평강이 가득하길 축복합니다!' },
  { id: 'praise', label: '찬양인도자', icon: '🎤', role: '좋은나무 찬양악단', gender: 'male', hairStyle: 'm_natural', shirt: '#0055BF', pants: '#1E293B', hair: '#27272A', isBand: true, msg: '상단의 [🎵 합주] 버튼을 눌러 함께 찬양 연주를 시작해 보세요!' },
  { id: 'pianist', label: '피아노반주자', icon: '🎹', role: '찬양악단 · 건반', gender: 'female', hairStyle: 'f_long', isSkirt: true, shirt: '#7C3AED', pants: '#E0E7FF', hair: '#3F2305', isBand: true, msg: '그랜드 피아노의 따뜻한 선율로 예배를 섬기고 있습니다 🎹' },
  { id: 'guitarist', label: '기타리스트', icon: '🎸', role: '찬양악단 · 기타', gender: 'male', hairStyle: 'm_crop', shirt: '#237841', pants: '#1E293B', hair: '#18181B', isBand: true, msg: '통기타와 일렉기타가 어우러지면 마을 전체가 살아납니다 🎸' },
  { id: 'drummer', label: '드러머', icon: '🥁', role: '찬양악단 · 드럼', gender: 'male', hairStyle: 'm_slick', shirt: '#D01012', pants: '#18181B', hair: '#27272A', isBand: true, msg: '경쾌한 드럼 리듬에 맞춰 다 함께 기쁘게 찬양해요 🥁' },
  { id: 'barista', label: '카페바리스타', icon: '☕', role: '좋은나무 북카페', gender: 'female', hairStyle: 'f_ponytail', isSkirt: true, shirt: '#7C4728', pants: '#FEF3C7', hair: '#451A03', msg: '수확한 벼와 딸기로 정성껏 다과를 준비해 두었습니다 ☕' },
  { id: 'elder', label: '장로님', icon: '🙏', role: '예배위원회 장로', gender: 'male', hairStyle: 'm_slick', shirt: '#334155', pants: '#0F172A', hair: '#CBD5E1', msg: '서쪽 절벽 아래 비밀 동굴 터널과 레고 시티 광장을 꼭 둘러보세요!' },
  { id: 'kid', label: '어린이성도', icon: '🎈', role: '주일학교 어린이', gender: 'female', hairStyle: 'f_bob', isSkirt: true, shirt: '#FE8A18', pants: '#FDE68A', hair: '#27272A', isKid: true, msg: '동물원 친구들이랑 놀이터 미끄럼틀 타는 게 제일 신나요!' },

  // 레고 시티 직업 피규어 (6종 — 참조 이미지 기반!)
  { id: 'police', label: '레고 경찰관', icon: '👮', role: 'LEGO 시티 안전경찰', hatType: 'police', gender: 'male', hairStyle: 'm_crop', shirt: '#1D4ED8', pants: '#0F172A', hair: '#18181B', msg: '충성! 레고 시티 횡단보도와 마을의 안전을 든든하게 지키고 있습니다 👮' },
  { id: 'firefighter', label: '레고 소방관', icon: '🧑‍🚒', role: 'LEGO 시티 구조대', hatType: 'fire', gender: 'male', hairStyle: 'm_crop', shirt: '#DC2626', pants: '#1E293B', hair: '#18181B', msg: '언제든 출동 준비 완료! 소화전과 모닥불 안전을 점검 중입니다 🚒' },
  { id: 'chef', label: '레고 요리사', icon: '👨‍🍳', role: '베이커리 · 애찬 셰프', hatType: 'chef', gender: 'male', hairStyle: 'm_classic', shirt: '#F8FAFC', pants: '#334155', hair: '#451A03', msg: '갓 구운 바게트와 맛있는 주일 애찬 요리를 준비했습니다 👨‍🍳' },
  { id: 'doctor', label: '레고 의사', icon: '👩‍⚕️', role: '마을 보건 의료선교', gender: 'female', hairStyle: 'f_bun', isSkirt: true, shirt: '#FFFFFF', pants: '#38BDF8', hair: '#27272A', msg: '성도님들과 동물 친구들의 건강을 돌보는 레고 의사입니다 🩺' },
  { id: 'astronaut', label: '우주비행사', icon: '🧑‍🚀', role: 'LEGO 스페이스 탐험대', hatType: 'astro', gender: 'male', hairStyle: 'm_crop', shirt: '#F8FAFC', pants: '#E2E8F0', hair: '#18181B', msg: '하나님이 창조하신 광활한 우주와 별을 탐사하는 레고 우주인입니다 🚀' },
  { id: 'explorer', label: '정글탐험가', icon: '🤠', role: '사파리 · 유적 탐험가', hatType: 'explorer', gender: 'male', hairStyle: 'm_natural', shirt: '#D97706', pants: '#78350F', hair: '#451A03', msg: '코끼리, 기린, 티렉스가 사는 사파리와 비밀 동굴을 탐험해 보세요 🧭' },

  // 레고 CMF 동물 코스튬 피규어 (4종 — 참조 이미지 기반!)
  { id: 'costume_shark', label: '상어코스튬', icon: '🦈', role: 'CMF 상어탈 피규어', hatType: 'costume_shark', gender: 'male', hairStyle: 'm_crop', shirt: '#38BDF8', pants: '#0284C7', hair: '#38BDF8', msg: '아기상어 뚜루루뚜루~ 강가에서 같이 수영할까요? 🦈' },
  { id: 'costume_bunny', label: '토끼코스튬', icon: '🐰', role: 'CMF 토끼탈 피규어', hatType: 'costume_bunny', gender: 'female', hairStyle: 'f_bob', isSkirt: true, shirt: '#FBCFE8', pants: '#F472B6', hair: '#FFFFFF', msg: '깡총깡총! 당근과 딸기 밭을 지키는 토끼 코스튬 피규어예요 🐰' },
  { id: 'costume_bear', label: '무지개곰', icon: '🧸', role: 'CMF 무지개곰 피규어', hatType: 'costume_bear', gender: 'female', hairStyle: 'f_bob', isSkirt: false, shirt: '#F472B6', pants: '#38BDF8', hair: '#F472B6', msg: '따뜻한 포옹과 무지개 축복을 전하는 레고 무지개곰이에요 🌈' },
  { id: 'costume_lion', label: '사자코스튬', icon: '🦁', role: 'CMF 사자탈 피규어', hatType: 'costume_lion', gender: 'male', hairStyle: 'm_crop', shirt: '#D97706', pants: '#92400E', hair: '#92400E', msg: '어흥~ 멋진 갈기 모자를 쓴 레고 사자 코스튬 피규어입니다 🦁' }
];

export const VILLAGE_QUESTS = [
  { id: 'q_water', title: '작물에 양동이로 물주기', desc: '🪣 물주기 모드에서 작물이나 텃밭을 클릭해 물을 주세요.', reward: 15 },
  { id: 'q_harvest', title: '다 자란 작물 수확하기', desc: '황금벼·딸기를 수확해 볏짚 더미나 과일 바구니를 얻으세요.', reward: 20 },
  { id: 'q_mine', title: '동굴·지하 광석 채굴하기', desc: '⛏️ 분해 모드에서 서쪽 동굴 터널이나 지하 광석을 캐보세요.', reward: 25 },
  { id: 'q_pet', title: '동물 키우고 쓰다듬기', desc: '레고 동물 친구(코끼리·판다·양 등)를 클릭해 친밀도를 올려보세요.', reward: 15 },
  { id: 'q_band', title: '찬양 악단 합주하기', desc: '상단의 🎵 합주 버튼을 눌러 연주를 감상하세요.', reward: 20 }
];

export const MATERIAL_META = {
  wood: { label: '목재', icon: '🪵' },
  stone: { label: '석재', icon: '🧱' },
  dirt: { label: '흙', icon: '🌿' },
  coal: { label: '석탄', icon: '⬛' },
  iron: { label: '철괴', icon: '🔩' },
  gold: { label: '황금', icon: '✨' },
  crystal: { label: '자수정', icon: '💎' },
  glass: { label: '유리', icon: '🧊' },
  cloth: { label: '천', icon: '🧶' },
  straw: { label: '볏짚', icon: '🌾' },
  crop: { label: '과일/작물', icon: '🍓' }
};

export const BLOCK_MAP_META = BLOCK_CATALOG.reduce((acc, b) => { acc[b.id] = b; return acc; }, {});
export const PROP_MAP_META = PROP_CATALOG.reduce((acc, p) => { acc[p.id] = p; return acc; }, {});
export const CROP_MAP_META = CROP_CATALOG.reduce((acc, c) => { acc[c.id] = c; return acc; }, {});
export const ANIMAL_MAP_META = ANIMAL_CATALOG.reduce((acc, a) => { acc[a.id] = a; return acc; }, {});

export const blockKey = (x, y, z) => `${x},${y},${z}`;
export function parseBlockKey(key) {
  const [x, y, z] = key.split(',').map(Number);
  return { x, y, z };
}

// =====================================================================
// 5. 정품 LEGO ABS 512px 브릭 텍스처 엔진 (아스팔트·횡단보도·인도 포함)
// =====================================================================
export function createBlockTextures() {
  const textures = {};

  BLOCK_CATALOG.forEach((b) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = b.color;
    ctx.fillRect(0, 0, 512, 512);

    if (b.id === 'asphalt') {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 120; i++) {
        ctx.fillRect((i * 73) % 500, (i * 137) % 500, 6, 6);
      }
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(248, 36, 16, 176);
      ctx.fillRect(248, 296, 16, 176);
    } else if (b.id === 'crosswalk') {
      ctx.fillStyle = '#F8FAFC';
      for (let x = 24; x < 490; x += 92) {
        ctx.fillRect(x, 36, 52, 440);
      }
    } else if (b.id === 'sidewalk') {
      ctx.strokeStyle = b.accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 244, 244);
      ctx.strokeRect(262, 6, 244, 244);
      ctx.strokeRect(6, 262, 244, 244);
      ctx.strokeRect(262, 262, 244, 244);
    } else if (b.id === 'water') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 248, 248);
      ctx.strokeRect(260, 4, 248, 248);
      ctx.strokeRect(4, 260, 248, 248);
      ctx.strokeRect(260, 260, 248, 248);
      [[128, 128], [384, 128], [128, 384], [384, 384]].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 46, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 5;
        ctx.stroke();
      });
    } else if (b.id === 'farm_soil' || b.id === 'wet_soil') {
      for (let y = 0; y < 512; y += 128) {
        ctx.fillStyle = b.hi;
        ctx.fillRect(0, y + 12, 512, 52);
        ctx.fillStyle = b.accent;
        ctx.fillRect(0, y + 108, 512, 20);
      }
    } else if (b.id.startsWith('ore_')) {
      const spots = [[84, 92, 88, 64], [296, 76, 96, 72], [152, 284, 104, 68], [336, 312, 84, 76]];
      spots.forEach(([sx, sy, sw, sh], i) => {
        ctx.fillStyle = i % 2 === 0 ? b.hi : b.accent;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 5;
        ctx.strokeRect(sx + 4, sy + 4, sw - 8, sh - 8);
      });
    } else if (b.id === 'roof_red' || b.id === 'roof_blue') {
      for (let y = 0; y < 512; y += 128) {
        ctx.fillStyle = b.hi;
        ctx.fillRect(0, y, 512, 10);
        ctx.fillStyle = b.accent;
        ctx.fillRect(0, y + 116, 512, 12);
      }
    } else if (['stone', 'brick', 'ivory_wall', 'stucco', 'mossy_stone', 'city_blue', 'city_ochre'].includes(b.id)) {
      ctx.strokeStyle = b.accent;
      ctx.lineWidth = 5;
      for (let r = 0; r < 4; r++) {
        const y = r * 128;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
        const off = (r % 2) * 128;
        for (let x = off; x < 512; x += 256) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 128); ctx.stroke();
        }
      }
    } else if (b.id === 'temba_wood' || b.id === 'plank' || b.id === 'wood') {
      ctx.strokeStyle = b.accent;
      ctx.lineWidth = 6;
      for (let x = 128; x < 512; x += 128) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
      }
    } else if (b.id === 'checker') {
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#F8FAFC' : '#1E293B';
        ctx.fillRect(c * 256, r * 256, 256, 256);
      }
    } else if (b.id === 'glass') {
      ctx.fillStyle = 'rgba(138, 216, 245, 0.38)';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, 494, 494);
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(0, 0, 512, 8);
    ctx.fillRect(0, 0, 8, 512);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(0, 504, 512, 8);
    ctx.fillRect(504, 0, 8, 512);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    textures[b.id] = tex;
  });

  return textures;
}

// =====================================================================
// 6. Face Culling 복셀 메시 빌더
// =====================================================================
const FACE_DEFS = [
  { dir: [1, 0, 0], corners: [[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]] },
  { dir: [-1, 0, 0], corners: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] },
  { dir: [0, 1, 0], corners: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]] },
  { dir: [0, -1, 0], corners: [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]] },
  { dir: [0, 0, 1], corners: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
  { dir: [0, 0, -1], corners: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]] }
];

export function buildCulledGeometries(blockMap) {
  const buckets = {};
  for (const [key, type] of Object.entries(blockMap)) {
    const meta = BLOCK_MAP_META[type];
    if (!meta) continue;
    const { x, y, z } = parseBlockKey(key);
    const isTransparent = Boolean(meta.transparent);
    if (!buckets[type]) buckets[type] = { positions: [], normals: [], uvs: [], indices: [] };
    const b = buckets[type];

    for (const face of FACE_DEFS) {
      const neighborType = blockMap[blockKey(x + face.dir[0], y + face.dir[1], z + face.dir[2])];
      if (neighborType) {
        const neighborTransparent = Boolean(BLOCK_MAP_META[neighborType]?.transparent);
        if (!neighborTransparent) continue;
        if (isTransparent && neighborType === type) continue;
      }
      const ndx = b.positions.length / 3;
      for (const c of face.corners) {
        b.positions.push(x + c[0], y + c[1], z + c[2]);
        b.normals.push(face.dir[0], face.dir[1], face.dir[2]);
      }
      b.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      b.indices.push(ndx, ndx + 1, ndx + 2, ndx, ndx + 2, ndx + 3);
    }
  }

  const geometries = {};
  for (const [type, data] of Object.entries(buckets)) {
    if (data.positions.length === 0) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
    geo.setIndex(data.indices);
    geo.computeBoundingSphere();
    geometries[type] = geo;
  }
  return geometries;
}

// =====================================================================
// 7. 규격화 물리 & 사물 접점 엔진 (Bridge · Props · LegoPieces · Trees)
// =====================================================================
export const MEADOW_BRIDGE_SPEC = {
  minX: -3.35,
  maxX: 3.35,
  minZ: 0.42,
  maxZ: 2.58,
  centerZ: 1.5,
  baseY: 0.56,
  archHeight: 0.24
};

export function getBridgeSurfaceY(x, z, biome = 'meadow') {
  if (biome !== 'meadow') return null;
  const br = MEADOW_BRIDGE_SPEC;
  if (x >= br.minX && x <= br.maxX && z >= br.minZ && z <= br.maxZ) {
    const t = Math.max(-1, Math.min(1, x / br.maxX));
    return br.baseY + Math.cos(t * (Math.PI / 2)) * br.archHeight;
  }
  return null;
}

export function getLegoPieceBounds(piece) {
  const spec = LEGO_SHAPE_MAP[piece.shape] || LEGO_PART_SHAPES[0];
  const rotSteps = Math.round(((piece.rot || 0) % (Math.PI * 2)) / (Math.PI / 2)) & 3;
  const isRotated90 = rotSteps === 1 || rotSteps === 3;
  const w = (isRotated90 ? spec.sz : spec.sx) * STUD_UNIT;
  const d = (isRotated90 ? spec.sx : spec.sz) * STUD_UNIT;
  const h = spec.h;
  return {
    minX: piece.x - w / 2,
    maxX: piece.x + w / 2,
    minY: piece.y,
    maxY: piece.y + h,
    minZ: piece.z - d / 2,
    maxZ: piece.z + d / 2,
    w,
    d,
    h,
    isArch: piece.shape === 'arch_1x4',
    isRotated90
  };
}

// 규격화 소품 3D 회전 AABB 계산 (모든 소품 바닥 접점 = prop.y - 0.5)
export function getPropBounds(prop) {
  const meta = PROP_MAP_META[prop.type] || { w: 0.7, d: 0.7, h: 0.8, solid: false };
  const rotSteps = Math.round((((prop.rot || 0) % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 2)) & 3;
  const isRot90 = rotSteps === 1 || rotSteps === 3;
  const w = isRot90 ? (meta.d || 0.7) : (meta.w || 0.7);
  const d = isRot90 ? (meta.w || 0.7) : (meta.d || 0.7);
  const h = meta.h || 0.8;
  const baseY = prop.y - 0.5;
  return {
    minX: prop.x - w / 2,
    maxX: prop.x + w / 2,
    minY: baseY,
    maxY: baseY + h,
    minZ: prop.z - d / 2,
    maxZ: prop.z + d / 2,
    w,
    d,
    h,
    solid: Boolean(meta.solid) && !(meta.isDoor && prop.open),
    walkableTop: Boolean(meta.walkableTop)
  };
}

export function getSurfaceBelow(blockMap, x, y, z, legoPieces = [], biome = 'meadow', propsList = []) {
  const rx = Math.round(x);
  const rz = Math.round(z);
  const startY = Math.min(18, Math.floor(y + 0.48));
  let bestY = -10;
  let isWater = false;

  for (let gy = startY; gy >= -5; gy--) {
    const t = blockMap[blockKey(rx, gy, rz)];
    if (t) {
      if (t === 'water') {
        bestY = gy + 0.12;
        isWater = true;
      } else {
        bestY = gy + 0.5;
        isWater = false;
      }
      break;
    }
  }

  // 1) 아치형 나무 다리 상판
  const bridgeY = getBridgeSurfaceY(x, z, biome);
  if (bridgeY !== null && bridgeY <= y + 0.45 && bridgeY > bestY) {
    bestY = bridgeY;
    isWater = false;
  }

  // 2) 조립된 레고 브릭 상판
  const footMargin = 0.14;
  for (let i = 0; i < legoPieces.length; i++) {
    const b = getLegoPieceBounds(legoPieces[i]);
    if (
      x >= b.minX - footMargin &&
      x <= b.maxX + footMargin &&
      z >= b.minZ - footMargin &&
      z <= b.maxZ + footMargin
    ) {
      if (b.maxY <= y + 0.42 && b.maxY > bestY) {
        bestY = b.maxY;
        isWater = false;
      }
    }
  }

  // 3) 올라설 수 있는 규격화 레고 소품 상판 (벤치·자동차·버스·분수대·볏짚·식탁·침대 등)
  for (let i = 0; i < propsList.length; i++) {
    const pb = getPropBounds(propsList[i]);
    if (!pb.walkableTop) continue;
    if (
      x >= pb.minX - 0.10 &&
      x <= pb.maxX + 0.10 &&
      z >= pb.minZ - 0.10 &&
      z <= pb.maxZ + 0.10
    ) {
      if (pb.maxY <= y + 0.48 && pb.maxY > bestY) {
        bestY = pb.maxY;
        isWater = false;
      }
    }
  }

  return bestY > -10 ? { y: bestY, isWater } : { y: 0.5, isWater: false };
}

export function getSurfaceInfo(blockMap, x, z, legoPieces = [], biome = 'meadow', propsList = []) {
  return getSurfaceBelow(blockMap, x, 18, z, legoPieces, biome, propsList);
}

export function findSafeLandSpot(blockMap, x, z) {
  if (!getSurfaceInfo(blockMap, x, z).isWater) return { x, z };
  for (let r = 1; r <= 6; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (!getSurfaceInfo(blockMap, x + dx, z + dz).isWater) return { x: x + dx, z: z + dz };
      }
    }
  }
  return { x, z };
}

export function canPlayerMoveTo(
  blockMap,
  propsList,
  playerY,
  nx,
  nz,
  worldRadius = 18,
  legoPieces = [],
  trees = [],
  biome = 'meadow'
) {
  const limit = worldRadius - 0.6;
  if (nx < -limit || nx > limit || nz < -limit || nz > limit) return false;
  const footY = Math.round(playerY + 0.15);
  const headY = Math.round(playerY + 1.05);
  const offsets = [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]];

  for (const [ox, oz] of offsets) {
    const gx = Math.round(nx + ox);
    const gz = Math.round(nz + oz);
    const footBlock = blockMap[blockKey(gx, footY, gz)];
    if (footBlock && footBlock !== 'water' && (footY + 0.5) - playerY > 0.38) return false;
    const headBlock = blockMap[blockKey(gx, headY, gz)];
    if (headBlock && headBlock !== 'water') return false;
  }

  const bodyMinY = playerY + 0.38;
  const bodyMaxY = playerY + 1.15;
  const r = 0.23;

  // 규격화 소품 정밀 AABB 충돌 (자동차·버스·분수대·풍차·벤치 등 크기별 정확 판정)
  for (let i = 0; i < propsList.length; i++) {
    const pb = getPropBounds(propsList[i]);
    if (!pb.solid) continue;
    if (pb.maxY <= bodyMinY || pb.minY >= bodyMaxY) continue;
    const cx = Math.max(pb.minX, Math.min(nx, pb.maxX));
    const cz = Math.max(pb.minZ, Math.min(nz, pb.maxZ));
    const dx = nx - cx;
    const dz = nz - cz;
    if (dx * dx + dz * dz < r * r) return false;
  }

  // 사선형 레고 나무 줄기 충돌
  for (let i = 0; i < trees.length; i++) {
    const tr = trees[i];
    if (Math.hypot(nx - tr.x, nz - tr.z) < 0.42 && playerY < (tr.baseY ?? 0.5) + 2.2) return false;
  }

  // 조립된 레고 브릭 3D AABB 충돌
  for (let i = 0; i < legoPieces.length; i++) {
    const piece = legoPieces[i];
    const b = getLegoPieceBounds(piece);
    if (b.maxY <= bodyMinY || b.minY >= bodyMaxY) continue;
    if (b.isArch) {
      if (!b.isRotated90 && Math.abs(nx - piece.x) < 0.42) continue;
      if (b.isRotated90 && Math.abs(nz - piece.z) < 0.42) continue;
    }
    const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    if (dx * dx + dz * dz < r * r) return false;
  }

  return true;
}

export function isCellOccupied(blockMap, propsList, x, y, z, playerPos = null) {
  if (blockMap[blockKey(x, y, z)]) return true;
  if (propsList.some((p) => p.x === x && p.y === y && p.z === z)) return true;
  if (playerPos) {
    const px = Math.round(playerPos[0]), py = Math.round(playerPos[1]), pz = Math.round(playerPos[2]);
    if (px === x && pz === z && (py === y || py + 1 === y)) return true;
  }
  return false;
}

export function getFenceConnections(prop, propsList) {
  const hasFenceAt = (dx, dz) =>
    propsList.some((p) => PROP_MAP_META[p.type]?.isFence && p.x === prop.x + dx && p.y === prop.y && p.z === prop.z + dz);
  return { n: hasFenceAt(0, -1), s: hasFenceAt(0, 1), e: hasFenceAt(1, 0), w: hasFenceAt(-1, 0) };
}

export function detectRoomAt(blockMap, propsList, x, y, z) {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let wallCount = 0;
  for (const [dx, dz] of dirs) {
    for (let dist = 1; dist <= 5; dist++) {
      if (blockMap[blockKey(x + dx * dist, y, z + dz * dist)] || blockMap[blockKey(x + dx * dist, y + 1, z + dz * dist)]) {
        wallCount++; break;
      }
    }
  }
  if (wallCount < 3) return null;
  const types = new Set(propsList.filter((p) => Math.hypot(p.x - x, p.z - z) <= 5 && Math.abs(p.y - y) <= 1).map((p) => p.type));
  if (types.has('pulpit') || types.has('cross') || types.has('pew')) return '✨ [레고 작은 예배당] 방 인식 완료!';
  if (types.has('piano') || types.has('drum') || types.has('guitar_ac')) return '✨ [레고 찬양 악단실] 방 인식 완료!';
  if (types.has('bed')) return '✨ [레고 안식의 방] 방 인식 완료!';
  if (types.has('table') && types.has('chair')) return '✨ [레고 친교 카페] 방 인식 완료!';
  return null;
}

export function expandWorldTerrain(world, nextRadius) {
  const prevR = world.radius || 18;
  if (nextRadius <= prevR) return world;
  const blocks = { ...world.blocks };
  const topBlock =
    world.biome === 'desert' ? 'sand' : world.biome === 'snow' ? 'marble' : world.biome === 'city' ? 'sidewalk' : 'grass';

  for (let x = -nextRadius; x <= nextRadius; x++) {
    for (let z = -nextRadius; z <= nextRadius; z++) {
      if (Math.abs(x) <= prevR && Math.abs(z) <= prevR) continue;
      blocks[blockKey(x, -5, z)] = 'bedrock';
      for (let y = -4; y <= -1; y++) {
        const hash = Math.abs((x * 73 + z * 37 + y * 19) % 100);
        blocks[blockKey(x, y, z)] = hash < 5 ? 'ore_gold' : hash < 14 ? 'ore_iron' : hash < 24 ? 'ore_coal' : 'stone';
      }
      blocks[blockKey(x, 0, z)] = topBlock;
    }
  }
  return { ...world, radius: nextRadius, blocks };
}

// =====================================================================
// 8. 4대 바이옴 월드 생성기 (레고 시티 전경 · 초원 마을 전경 · 사막 · 설원)
// =====================================================================
export function generateBiomeWorld(biome = 'meadow', radius = 18) {
  const blocks = {};
  const setB = (x, y, z, t) => { blocks[blockKey(x, y, z)] = t; };
  const delB = (x, y, z) => { delete blocks[blockKey(x, y, z)]; };
  const now = Date.now();

  // 공통 지하층(광석 + 암반)
  for (let x = -radius; x <= radius; x++) {
    for (let z = -radius; z <= radius; z++) {
      setB(x, -5, z, 'bedrock');
      for (let y = -4; y <= -1; y++) {
        const hash = Math.abs((x * 73 + z * 37 + y * 19) % 100);
        if (y <= -3 && hash < 4) setB(x, y, z, 'ore_crystal');
        else if (y <= -2 && hash < 9) setB(x, y, z, 'ore_gold');
        else if (hash < 18) setB(x, y, z, 'ore_iron');
        else if (hash < 28) setB(x, y, z, 'ore_coal');
        else setB(x, y, z, y === -1 ? 'dirt' : 'stone');
      }
    }
  }

  // ==================== 1) 신규 바이옴: LEGO 메트로 시티 & 중앙공원 전경 ====================
  if (biome === 'city') {
    for (let x = -radius; x <= radius; x++) {
      for (let z = -radius; z <= radius; z++) {
        const onRoadX = Math.abs(x) <= 2;
        const onRoadZ = Math.abs(z) <= 2;
        const isCrosswalk =
          (onRoadX && (Math.abs(z) === 3)) ||
          (onRoadZ && (Math.abs(x) === 3));
        const isSidewalk =
          Math.abs(x) === 3 || Math.abs(x) === 4 || Math.abs(z) === 3 || Math.abs(z) === 4;
        const isPark = x <= -5 && z >= 5;
        const isParkPond = x <= -11 && x >= -15 && z >= 10 && z <= 14;

        if (isCrosswalk) setB(x, 0, z, 'crosswalk');
        else if (onRoadX || onRoadZ) setB(x, 0, z, 'asphalt');
        else if (isParkPond) setB(x, 0, z, 'water');
        else if (isPark) setB(x, 0, z, 'grass');
        else if (isSidewalk) setB(x, 0, z, 'sidewalk');
        else setB(x, 0, z, 'porcelain');
      }
    }

    // (A) 북동쪽: 레고 모듈러 타운하우스 2채 (머스타드 베이커리 + 샌드블루 북카페)
    for (let x = 6; x <= 11; x++) {
      for (let z = -12; z <= -6; z++) {
        setB(x, 1, z, 'checker');
        const isWall = x === 6 || x === 11 || z === -12 || z === -6;
        const isDoor = z === -6 && x === 8;
        const isWin = (z === -6 && (x === 7 || x === 10)) || (x === 6 && z === -9);
        if (isWall && !isDoor) {
          setB(x, 2, z, isWin ? 'glass' : 'city_ochre');
          setB(x, 3, z, isWin ? 'glass' : 'city_ochre');
          setB(x, 4, z, isWin ? 'glass' : 'stucco');
        }
      }
    }
    for (let x = 5; x <= 12; x++) for (let z = -13; z <= -5; z++) setB(x, 5, z, 'roof_red');

    for (let x = 12; x <= 16; x++) {
      for (let z = -12; z <= -6; z++) {
        setB(x, 1, z, 'plank');
        const isWall = x === 12 || x === 16 || z === -12 || z === -6;
        const isDoor = z === -6 && x === 14;
        const isWin = z === -6 && (x === 13 || x === 15);
        if (isWall && !isDoor) {
          setB(x, 2, z, isWin ? 'glass' : 'city_blue');
          setB(x, 3, z, isWin ? 'glass' : 'city_blue');
          setB(x, 4, z, isWin ? 'glass' : 'ivory_wall');
          setB(x, 5, z, isWin ? 'glass' : 'city_blue');
        }
      }
    }
    for (let x = 11; x <= 17; x++) for (let z = -13; z <= -5; z++) setB(x, 6, z, 'roof_blue');

    // (B) 북서쪽: 레고 소방서 & 경찰 본부
    for (let x = -13; x <= -6; x++) {
      for (let z = -12; z <= -6; z++) {
        setB(x, 1, z, 'marble');
        const isWall = x === -13 || x === -6 || z === -12 || z === -6;
        const isDoor = z === -6 && (x === -10 || x === -9);
        const isWin = (z === -6 && (x === -12 || x === -7)) || (x === -6 && z === -9);
        if (isWall && !isDoor) {
          setB(x, 2, z, isWin ? 'glass' : 'brick');
          setB(x, 3, z, isWin ? 'glass' : 'brick');
          setB(x, 4, z, isWin ? 'glass' : 'ivory_wall');
        }
      }
    }
    for (let x = -14; x <= -5; x++) for (let z = -13; z <= -5; z++) setB(x, 5, z, 'stone');

    // (C) 남동쪽: 도심 선교 채플 & 광장
    for (let x = 6; x <= 12; x++) {
      for (let z = 6; z <= 12; z++) {
        setB(x, 1, z, x === 9 ? 'carpet_red' : 'marble');
        const isWall = x === 6 || x === 12 || z === 6 || z === 12;
        const isDoor = x === 6 && (z === 8 || z === 9);
        const isWin = (z === 6 || z === 12) && (x === 8 || x === 10);
        if (isWall && !isDoor) {
          setB(x, 2, z, isWin ? 'glass' : 'ivory_wall');
          setB(x, 3, z, isWin ? 'glass' : 'ivory_wall');
        }
      }
    }
    for (let x = 5; x <= 13; x++) for (let z = 5; z <= 13; z++) setB(x, 4, z, 'roof_red');
    for (let x = 7; x <= 11; x++) for (let z = 7; z <= 11; z++) setB(x, 5, z, 'roof_red');

    const cityTrees = [
      { id: 'ctr_1', x: -6, z: 14, variant: 'sakura', scale: 1.05 },
      { id: 'ctr_2', x: -15, z: 7, variant: 'oak', scale: 1.1 },
      { id: 'ctr_3', x: -8, z: 7, variant: 'sakura', scale: 0.95 },
      { id: 'ctr_4', x: 14, z: 14, variant: 'oak', scale: 1.05 },
      { id: 'ctr_5', x: 15, z: -3, variant: 'pine', scale: 0.95 },
      { id: 'ctr_6', x: -15, z: -4, variant: 'oak', scale: 1.0 }
    ].map((tr) => ({ ...tr, baseY: getSurfaceInfo(blocks, tr.x, tr.z).y }));

    return {
      biome: 'city', radius, blocks, legoPieces: [], trees: cityTrees,
      props: [
        // 도로 & 차량
        { id: 'cp_car1', type: 'lego_car_red', x: 1, y: 1, z: 6, rot: 0 },
        { id: 'cp_taxi', type: 'lego_car_taxi', x: -1, y: 1, z: -7, rot: Math.PI },
        { id: 'cp_bus', type: 'lego_bus', x: 8, y: 1, z: 1, rot: Math.PI / 2 },
        { id: 'cp_fire', type: 'lego_firetruck', x: -9, y: 1, z: -4, rot: Math.PI / 2 },
        // 교차로 신호등 & 가로등 & 도시 소품
        { id: 'cp_tl1', type: 'traffic_light', x: 3, y: 1, z: 3, rot: 0 },
        { id: 'cp_tl2', type: 'traffic_light', x: -3, y: 1, z: -3, rot: Math.PI },
        { id: 'cp_sl1', type: 'street_lamp', x: 4, y: 1, z: -4, rot: 0 },
        { id: 'cp_sl2', type: 'street_lamp', x: -4, y: 1, z: 4, rot: 0 },
        { id: 'cp_sl3', type: 'street_lamp', x: 4, y: 1, z: 10, rot: 0 },
        { id: 'cp_hyd1', type: 'hydrant', x: -4, y: 1, z: -5, rot: 0 },
        { id: 'cp_mail1', type: 'mailbox', x: 5, y: 1, z: -5, rot: 0 },
        { id: 'cp_stop1', type: 'bus_stop', x: 8, y: 1, z: 3, rot: 0 },
        { id: 'cp_phone', type: 'phone_booth', x: 5, y: 1, z: 5, rot: 0 },
        { id: 'cp_cafe', type: 'cafe_stall', x: 13, y: 1, z: -4, rot: 0 },
        // 중앙공원 분수대 · 벤치 · 놀이터
        { id: 'cp_fount', type: 'fountain', x: -8, y: 1, z: 11, rot: 0 },
        { id: 'cp_bn1', type: 'park_bench', x: -6, y: 1, z: 9, rot: 0 },
        { id: 'cp_bn2', type: 'park_bench', x: -11, y: 1, z: 8, rot: Math.PI / 2 },
        { id: 'cp_play', type: 'playground', x: -13, y: 1, z: 6, rot: 0 },
        // 도심 채플 십자가·강대상·피아노
        { id: 'cp_cross', type: 'cross', x: 9, y: 6, z: 9, rot: 0 },
        { id: 'cp_pulpit', type: 'pulpit', x: 11, y: 2, z: 9, rot: -Math.PI / 2 },
        { id: 'cp_piano', type: 'piano', x: 11, y: 2, z: 7, rot: -Math.PI / 2 },
        { id: 'cp_pew', type: 'pew', x: 8, y: 2, z: 9, rot: Math.PI / 2 },
        { id: 'cp_door', type: 'door', x: 6, y: 2, z: 8, rot: 0, open: false }
      ],
      crops: [],
      animals: [
        { id: 'ca_1', type: 'dog', x: -7, z: 10, level: 1 },
        { id: 'ca_2', type: 'cat', x: 11, z: -4, level: 1 },
        { id: 'ca_3', type: 'panda', x: -10, z: 14, level: 1 },
        { id: 'ca_4', type: 'elephant', x: -14, z: 9, level: 1 },
        { id: 'ca_5', type: 'giraffe', x: -16, z: 12, level: 1 }
      ].map((a) => ({ ...a, ...findSafeLandSpot(blocks, a.x, a.z) })),
      fish: [
        { id: 'cf_1', type: 'koi', x: -13, z: 12, rangeZ: [11, 13.5] },
        { id: 'cf_2', type: 'goldfish', x: -12, z: 11.5, rangeZ: [10.8, 13.2] }
      ],
      npcs: [
        { id: 'cn_1', type: 'police', x: 3.5, y: 0.5, z: -3.5, rot: 0, roam: true },
        { id: 'cn_2', type: 'firefighter', x: -7, y: 0.5, z: -4.5, rot: 0, roam: true },
        { id: 'cn_3', type: 'chef', x: 9, y: 0.5, z: -4.5, rot: 0, roam: false },
        { id: 'cn_4', type: 'doctor', x: -4.5, y: 0.5, z: 7, rot: Math.PI / 2, roam: true },
        { id: 'cn_5', type: 'costume_shark', x: -10, y: 0.5, z: 12, rot: 0, roam: true },
        { id: 'cn_6', type: 'costume_bear', x: -6, y: 0.5, z: 11, rot: 0.5, roam: true },
        { id: 'cn_7', type: 'pastor', x: 10, y: 1.5, z: 9, rot: -Math.PI / 2, roam: false }
      ],
      chests: [
        { id: 'ch_city1', x: -16, y: 1, z: -15, label: '시티 비밀 금고 상자', reward: { gold: 6, crystal: 3 }, hearts: 35 }
      ]
    };
  }

  // ==================== 2) 초원 마을 전경 (풍차·놀이터·사파리 동물 추가 고도화) ====================
  if (biome === 'meadow') {
    for (let x = -radius; x <= radius; x++) {
      for (let z = -radius; z <= radius; z++) {
        const riverCenter = Math.round(Math.sin(z * 0.22) * 2.2);
        const isRiver = Math.abs(x - riverCenter) <= 1 && z > -15 && z < 15;
        const isCliff = x <= -10 && z >= -11 && z <= 7;
        const isWaterfall = x === -10 && (z === -2 || z === -1);

        if (isWaterfall) {
          for (let y = 0; y <= 5; y++) setB(x, y, z, 'water');
          setB(x - 1, 5, z, 'water');
        } else if (isCliff) {
          const h = x <= -12 ? 5 : 3;
          for (let y = 0; y < h; y++) setB(x, y, z, (x + y + z) % 5 === 0 ? 'cobble' : 'stone');
          setB(x, h, z, 'grass');
        } else if (isRiver) {
          setB(x, 0, z, 'water');
        } else {
          const hill = (x > 9 && z < -6) ? 2 : (x > 7 && z < -4) ? 1 : 0;
          for (let y = 0; y < hill; y++) setB(x, y, z, 'dirt');
          setB(x, hill, z, 'grass');
        }
      }
    }

    for (let z = 1; z <= 9; z++) setB(4, 0, z, 'sand');
    for (let x = 2; x <= 4; x++) { setB(x, 0, 1, 'sand'); setB(x, 0, 2, 'sand'); }
    for (let x = -9; x <= -3; x++) setB(x, 0, 2, 'sand');

    for (let x = -10; x >= -15; x--) {
      for (let z = 2; z <= 4; z++) {
        delB(x, 1, z); delB(x, 2, z); setB(x, 0, z, 'cobble');
      }
    }
    setB(-16, 1, 3, 'ore_crystal'); setB(-16, 2, 2, 'ore_gold'); setB(-15, 2, 4, 'crystal_lamp');

    for (let x = -7; x <= -4; x++) for (let z = 3; z <= 6; z++) setB(x, 0, z, z <= 4 ? 'wet_soil' : 'farm_soil');

    for (let x = 5; x <= 11; x++) {
      for (let z = 2; z <= 9; z++) {
        setB(x, 1, z, x === 8 ? 'carpet_red' : 'marble');
        const isWall = x === 5 || x === 11 || z === 2 || z === 9;
        const isDoor = x === 5 && (z === 5 || z === 6);
        const isWin = (z === 2 || z === 9) && (x === 7 || x === 9);
        if (isWall && !isDoor) {
          setB(x, 2, z, isWin ? 'glass' : x === 11 ? 'temba_wood' : 'ivory_wall');
          setB(x, 3, z, isWin ? 'glass' : 'ivory_wall');
        }
      }
    }
    for (let x = 4; x <= 12; x++) for (let z = 1; z <= 10; z++) setB(x, 4, z, 'roof_red');
    for (let x = 5; x <= 11; x++) for (let z = 2; z <= 9; z++) setB(x, 5, z, 'roof_red');
    for (let x = 6; x <= 10; x++) for (let z = 3; z <= 8; z++) setB(x, 6, z, 'roof_red');

    const trees = [
      { id: 'tr_1', x: -6, z: -8, variant: 'sakura', scale: 1.05 },
      { id: 'tr_2', x: -8, z: 9, variant: 'oak', scale: 1.1 },
      { id: 'tr_3', x: 12, z: -9, variant: 'sakura', scale: 1.0 },
      { id: 'tr_4', x: 13, z: 11, variant: 'oak', scale: 1.15 },
      { id: 'tr_5', x: -5, z: 12, variant: 'pine', scale: 1.05 },
      { id: 'tr_6', x: 4, z: -11, variant: 'pine', scale: 1.1 },
      { id: 'tr_7', x: -12, z: -7, variant: 'pine', scale: 0.95 },
      { id: 'tr_8', x: 13, z: -1, variant: 'oak', scale: 1.0 }
    ].map((tr) => ({ ...tr, baseY: getSurfaceInfo(blocks, tr.x, tr.z).y }));

    const rawAnimals = [
      { id: 'a_1', type: 'sheep', x: -5.5, z: -2.5, level: 1 },
      { id: 'a_2', type: 'cow', x: -6.8, z: -4.2, level: 1 },
      { id: 'a_3', type: 'dog', x: 5.5, z: 11.2, level: 1 },
      { id: 'a_4', type: 'cat', x: 4.5, z: 12.0, level: 1 },
      { id: 'a_5', type: 'rabbit', x: -3.8, z: 8.5, level: 1 },
      { id: 'a_6', type: 'pig', x: -6.2, z: 8.2, level: 1 },
      { id: 'a_7', type: 'chick', x: -4.2, z: 4.5, level: 1 },
      { id: 'a_8', type: 'horse', x: 8.5, z: -4.5, level: 1 },
      { id: 'a_9', type: 'panda', x: -7.5, z: 12.2, level: 1 },
      { id: 'a_10', type: 'elephant', x: 12.5, z: 4.5, level: 1 },
      { id: 'a_11', type: 'giraffe', x: 13.5, z: 7.5, level: 1 },
      { id: 'a_12', type: 'lion', x: 10.5, z: -10.5, level: 1 },
      { id: 'a_13', type: 'dino', x: -11.5, z: 11.5, level: 1 }
    ].map((a) => ({ ...a, ...findSafeLandSpot(blocks, a.x, a.z) }));

    return {
      biome: 'meadow', radius, blocks, legoPieces: [], trees,
      props: [
        { id: 'p_cross_roof', type: 'cross', x: 8, y: 7, z: 5, rot: 0 },
        { id: 'p_pulpit', type: 'pulpit', x: 10, y: 2, z: 5, rot: -Math.PI / 2 },
        { id: 'p_piano', type: 'piano', x: 10, y: 2, z: 3, rot: -Math.PI / 2 },
        { id: 'p_drum', type: 'drum', x: 10, y: 2, z: 8, rot: -Math.PI / 2 },
        { id: 'p_gac', type: 'guitar_ac', x: 9, y: 2, z: 3, rot: -Math.PI / 2 },
        { id: 'p_cello', type: 'cello', x: 9, y: 2, z: 8, rot: -Math.PI / 2 },
        { id: 'p_spk1', type: 'speaker', x: 10, y: 2, z: 4, rot: -Math.PI / 2 },
        { id: 'p_mic1', type: 'mic', x: 9, y: 2, z: 6, rot: -Math.PI / 2 },
        { id: 'p_pew1', type: 'pew', x: 7, y: 2, z: 4, rot: Math.PI / 2 },
        { id: 'p_pew2', type: 'pew', x: 7, y: 2, z: 7, rot: Math.PI / 2 },
        { id: 'p_offer', type: 'offering', x: 6, y: 2, z: 3, rot: 0 },
        { id: 'p_door', type: 'door', x: 5, y: 2, z: 5, rot: 0, open: false },
        { id: 'p_tor1', type: 'torch', x: 4, y: 1, z: 4, rot: 0 },
        { id: 'p_tor2', type: 'torch', x: 4, y: 1, z: 7, rot: 0 },
        { id: 'p_tor3', type: 'torch', x: -3, y: 1, z: 0, rot: 0 },
        { id: 'p_well', type: 'well', x: -3, y: 1, z: 4, rot: 0 },
        { id: 'p_wind', type: 'windmill', x: -8, y: 1, z: -5, rot: 0 },
        { id: 'p_play', type: 'playground', x: 7, y: 1, z: 12, rot: 0 },
        { id: 'p_bench', type: 'park_bench', x: 4, y: 1, z: 10, rot: 0 },
        { id: 'p_cafe', type: 'cafe_stall', x: 6, y: 1, z: -5, rot: 0 },
        { id: 'p_car', type: 'lego_car_red', x: 3, y: 1, z: 13, rot: Math.PI / 2 },
        { id: 'p_hay1', type: 'hay_bale', x: -8, y: 1, z: 2, rot: 0 },
        { id: 'p_bsk1', type: 'fruit_basket', x: -3, y: 1, z: 6, rot: 0 },
        { id: 'p_fire', type: 'campfire', x: 6, y: 1, z: -2, rot: 0 },
        { id: 'p_cart', type: 'cart', x: -6, y: 1, z: 1, rot: Math.PI / 2 },
        { id: 'p_ft1', type: 'flower_tulip', x: 4, y: 1, z: 3, rot: 0 },
        { id: 'p_fl1', type: 'flower_lavender', x: 4, y: 1, z: 8, rot: 0 },
        { id: 'p_fd1', type: 'flower_daisy', x: -3, y: 1, z: 2, rot: 0 },
        { id: 'p_fr1', type: 'flower_rose', x: 6, y: 1, z: 10, rot: 0 },
        { id: 'p_fen1', type: 'fence_wood', x: -8, y: 1, z: 3, rot: 0 },
        { id: 'p_fen2', type: 'fence_wood', x: -8, y: 1, z: 4, rot: 0 },
        { id: 'p_fen3', type: 'fence_wood', x: -8, y: 1, z: 5, rot: 0 },
        { id: 'p_fen4', type: 'fence_wood', x: -8, y: 1, z: 6, rot: 0 },
        { id: 'p_fen5', type: 'fence_wood', x: -7, y: 1, z: 7, rot: 0 },
        { id: 'p_fen6', type: 'fence_wood', x: -6, y: 1, z: 7, rot: 0 }
      ],
      crops: [
        { id: 'c_1', type: 'rice', x: -7, y: 1, z: 3, plantedAt: now - 20000, watered: true },
        { id: 'c_2', type: 'rice', x: -6, y: 1, z: 3, plantedAt: now - 20000, watered: true },
        { id: 'c_3', type: 'wheat', x: -5, y: 1, z: 3, plantedAt: now - 20000, watered: true },
        { id: 'c_4', type: 'corn', x: -5, y: 1, z: 4, plantedAt: now - 16000, watered: true },
        { id: 'c_5', type: 'strawberry', x: -6, y: 1, z: 5, plantedAt: now - 5000, watered: false },
        { id: 'c_6', type: 'pumpkin', x: -5, y: 1, z: 6, plantedAt: now - 5000, watered: false },
        { id: 'c_7', type: 'sunflower', x: -4, y: 1, z: 6, plantedAt: now - 15000, watered: true }
      ],
      animals: rawAnimals,
      fish: [
        { id: 'f_1', type: 'koi', x: 0, z: -6, rangeZ: [-10, -2] },
        { id: 'f_2', type: 'koi', x: 0.6, z: -3, rangeZ: [-8, 0] },
        { id: 'f_3', type: 'goldfish', x: -0.5, z: 4, rangeZ: [3, 10] },
        { id: 'f_4', type: 'bluetang', x: 0.8, z: 6, rangeZ: [3, 11] },
        { id: 'f_5', type: 'clownfish', x: -0.2, z: 8, rangeZ: [4, 11] },
        { id: 'f_6', type: 'salmon', x: -1.0, z: -8, rangeZ: [-11, -3] }
      ],
      npcs: [
        { id: 'n_1', type: 'pastor', x: 9.2, y: 1.5, z: 5.2, rot: -Math.PI / 2, roam: false },
        { id: 'n_2', type: 'praise', x: 8.6, y: 1.5, z: 6.2, rot: -Math.PI / 2, roam: false },
        { id: 'n_3', type: 'pianist', x: 9.2, y: 1.5, z: 3.4, rot: -Math.PI / 2, roam: false },
        { id: 'n_4', type: 'drummer', x: 9.2, y: 1.5, z: 7.8, rot: -Math.PI / 2, roam: false },
        { id: 'n_5', type: 'barista', x: 3.5, y: 0.5, z: 5.5, rot: -Math.PI / 2, roam: true },
        { id: 'n_6', type: 'elder', x: -8.5, y: 0.5, z: 1.0, rot: 0.4, roam: true },
        { id: 'n_7', type: 'costume_bunny', x: -4.5, y: 0.5, z: 7.5, rot: 0, roam: true },
        { id: 'n_8', type: 'explorer', x: 10.5, y: 0.5, z: 11.5, rot: -0.6, roam: true }
      ],
      chests: [
        { id: 'ch_m1', x: -11, y: 4, z: -2, label: '폭포 위 비밀 보물상자', reward: { gold: 5, wood: 5 }, hearts: 30 },
        { id: 'ch_cave', x: -14, y: 1, z: 3, label: '비밀 동굴 자수정 상자', reward: { crystal: 4, iron: 5, gold: 4 }, hearts: 40 }
      ]
    };
  }

  // ==================== 3) 사막 오아시스 & 4) 설원 얼음호수 ====================
  const isDesert = biome === 'desert';
  for (let x = -radius; x <= radius; x++) {
    for (let z = -radius; z <= radius; z++) {
      const isOasis = Math.hypot(x + 2, z - 1) <= 4.5;
      const isDune = x < -9 || z < -10;
      if (isOasis) setB(x, 0, z, 'water');
      else if (isDune) {
        const h = (x < -12 || z < -12) ? 3 : 2;
        for (let y = 0; y < h; y++) setB(x, y, z, isDesert ? 'sand' : 'stone');
        setB(x, h, z, isDesert ? 'sand' : 'marble');
      } else setB(x, 0, z, isDesert ? 'sand' : 'marble');
    }
  }

  for (let x = 4; x <= 6; x++) for (let z = 4; z <= 6; z++) setB(x, 0, z, 'wet_soil');
  for (let x = 6; x <= 11; x++) {
    for (let z = -4; z <= 2; z++) {
      setB(x, 1, z, isDesert ? 'stucco' : 'plank');
      const isWall = x === 6 || x === 11 || z === -4 || z === 2;
      const isDoor = x === 6 && z === -1;
      if (isWall && !isDoor) { setB(x, 2, z, isDesert ? 'ivory_wall' : 'wood'); setB(x, 3, z, isDesert ? 'stucco' : 'glass'); }
    }
  }
  for (let x = 5; x <= 12; x++) for (let z = -5; z <= 3; z++) setB(x, 4, z, isDesert ? 'roof_red' : 'roof_blue');

  const bioTrees = [
    { id: 'bt_1', x: -7, z: -5, variant: isDesert ? 'palm' : 'snow_pine', scale: 1.05 },
    { id: 'bt_2', x: 3, z: -8, variant: isDesert ? 'palm' : 'snow_pine', scale: 1.1 },
    { id: 'bt_3', x: -8, z: 6, variant: isDesert ? 'palm' : 'snow_pine', scale: 1.0 },
    { id: 'bt_4', x: 10, z: 7, variant: isDesert ? 'palm' : 'snow_pine', scale: 1.15 }
  ].map((tr) => ({ ...tr, baseY: getSurfaceInfo(blocks, tr.x, tr.z).y }));

  const bioAnimals = (isDesert
    ? [
        { id: 'da_1', type: 'fox', x: -3, z: 8, level: 1 },
        { id: 'da_2', type: 'lion', x: 1, z: 8.5, level: 1 },
        { id: 'da_3', type: 'giraffe', x: 5, z: 8, level: 1 },
        { id: 'da_4', type: 'crocodile', x: 3, z: 1.5, level: 1 },
        { id: 'da_5', type: 'tiger', x: -6, z: -2, level: 1 }
      ]
    : [
        { id: 'sa_1', type: 'penguin', x: -3.5, z: 7.2, level: 1 },
        { id: 'sa_2', type: 'penguin', x: -2.0, z: 8.2, level: 1 },
        { id: 'sa_3', type: 'polar_bear', x: -6.5, z: 3.5, level: 1 },
        { id: 'sa_4', type: 'polar_bear', x: 2.5, z: -6.5, level: 1 },
        { id: 'sa_5', type: 'rabbit', x: 4.5, z: 7.5, level: 1 }
      ]
  ).map((a) => ({ ...a, ...findSafeLandSpot(blocks, a.x, a.z) }));

  return {
    biome, radius, blocks, legoPieces: [], trees: bioTrees,
    props: [
      { id: 'bp_1', type: 'cross', x: 9, y: 5, z: -1, rot: 0 },
      { id: 'bp_2', type: 'pulpit', x: 10, y: 2, z: -1, rot: -Math.PI / 2 },
      { id: 'bp_3', type: 'pew', x: 8, y: 2, z: -1, rot: Math.PI / 2 },
      { id: 'bp_4', type: 'door', x: 6, y: 2, z: -1, rot: 0, open: false },
      { id: 'bp_5', type: 'campfire', x: 3, y: 1, z: -2, rot: 0 },
      { id: 'bp_6', type: 'well', x: 3, y: 1, z: 5, rot: 0 }
    ],
    crops: [
      { id: 'bc_1', type: isDesert ? 'sunflower' : 'rice', x: 4, y: 1, z: 4, plantedAt: now - 18000, watered: true },
      { id: 'bc_2', type: 'strawberry', x: 5, y: 1, z: 5, plantedAt: now - 18000, watered: true }
    ],
    animals: bioAnimals,
    fish: [
      { id: 'bf_1', type: isDesert ? 'clownfish' : 'salmon', x: -2, z: 1, rangeZ: [-1.5, 3.5] },
      { id: 'bf_2', type: 'bluetang', x: -1, z: 0, rangeZ: [-2, 3] }
    ],
    npcs: [
      { id: 'bn_1', type: 'pastor', x: 9.2, y: 1.5, z: -1, rot: -Math.PI / 2, roam: false },
      { id: 'bn_2', type: isDesert ? 'explorer' : 'astronaut', x: 4.2, y: 0.5, z: 1.8, rot: 0, roam: true },
      { id: 'bn_3', type: isDesert ? 'costume_lion' : 'costume_shark', x: 2.2, y: 0.5, z: 6.8, rot: 0, roam: true }
    ],
    chests: [{ id: `ch_${biome}_1`, x: -12, y: 4, z: -12, label: isDesert ? '사막 유적 보물상자' : '설원 정상 보물상자', reward: { gold: 6, crystal: 3 }, hearts: 35 }]
  };
}