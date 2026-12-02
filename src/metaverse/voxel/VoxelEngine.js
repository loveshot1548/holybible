// src/metaverse/voxel/VoxelEngine.js
// True LEGO ABS Brick Engine · 3D Rotated AABB Collision & Stacking · Glossy Injection-Molded Textures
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

export const BLOCK_CATALOG = [
  // 지형 (10종)
  { id: 'grass', cat: '지형', label: '레고잔디', icon: '🟩', color: '#237841', accent: '#185A2F', hi: '#329B56', drop: 'dirt', hp: 1, roughness: 0.18 },
  { id: 'dirt', cat: '지형', label: '브라운흙', icon: '🟫', color: '#7C4728', accent: '#5B321A', hi: '#965934', drop: 'dirt', hp: 1, roughness: 0.20 },
  { id: 'farm_soil', cat: '지형', label: '마른텃밭', icon: '🌱', color: '#6B3E23', accent: '#4C2A16', hi: '#824E2E', drop: 'dirt', hp: 1, roughness: 0.22 },
  { id: 'wet_soil', cat: '지형', label: '젖은텃밭', icon: '💧', color: '#452512', accent: '#2D1609', hi: '#59321A', drop: 'dirt', hp: 1, roughness: 0.14 },
  { id: 'sand', cat: '지형', label: '탄브릭길', icon: '🟨', color: '#E4CD9E', accent: '#CBB07A', hi: '#F2E0BA', drop: 'sand', hp: 1, roughness: 0.18 },
  { id: 'water', cat: '지형', label: '투명물브릭', icon: '🌊', color: '#38BDF8', accent: '#0284C7', hi: '#BAE6FD', transparent: true, opacity: 0.72, hp: 1, roughness: 0.06 },
  { id: 'leaf', cat: '지형', label: '나뭇잎브릭', icon: '🌿', color: '#1E824C', accent: '#145E35', hi: '#2ECC71', drop: 'wood', hp: 1, roughness: 0.16 },
  { id: 'blossom', cat: '지형', label: '핑크벚꽃', icon: '🌸', color: '#F48FB1', accent: '#E05A8A', hi: '#F9B8CE', drop: 'wood', hp: 1, roughness: 0.16 },
  { id: 'cobble', cat: '지형', label: '라이트그레이', icon: '🪨', color: '#A0A5A9', accent: '#7D8287', hi: '#BDC2C6', drop: 'stone', hp: 2, roughness: 0.18 },
  { id: 'hay_block', cat: '지형', label: '골드건초', icon: '🌾', color: '#F2B830', accent: '#D09518', hi: '#FBD25E', drop: 'straw', hp: 1, roughness: 0.20 },

  // 광석 & 지하 (5종)
  { id: 'ore_coal', cat: '광석', label: '석탄광석', icon: '⬛', color: '#5A6066', accent: '#1B1E22', hi: '#787F87', drop: 'coal', hp: 2, roughness: 0.20 },
  { id: 'ore_iron', cat: '광석', label: '철광석', icon: '🔩', color: '#646A70', accent: '#D4A57B', hi: '#8A9199', drop: 'iron', hp: 3, roughness: 0.18 },
  { id: 'ore_gold', cat: '광석', label: '황금광석', icon: '✨', color: '#646A70', accent: '#F2CD37', hi: '#FFE566', drop: 'gold', hp: 3, roughness: 0.14 },
  { id: 'ore_crystal', cat: '광석', label: '자수정원석', icon: '💎', color: '#5B4B7A', accent: '#A855F7', hi: '#D8B4FE', drop: 'crystal', hp: 3, emissive: '#9333EA', emissiveIntensity: 0.55, roughness: 0.12 },
  { id: 'bedrock', cat: '광석', label: '블랙암반', icon: '🌑', color: '#1F2329', accent: '#111418', hi: '#323842', unbreakable: true, hp: 99, roughness: 0.24 },

  // 벽체 (7종)
  { id: 'ivory_wall', cat: '벽체', label: '화이트브릭', icon: '⬜', color: '#F4F6F8', accent: '#D6DCE2', hi: '#FFFFFF', drop: 'stone', hp: 2, roughness: 0.14 },
  { id: 'stucco', cat: '벽체', label: '크림브릭', icon: '🏛️', color: '#EFE2C6', accent: '#D5C39E', hi: '#FAF1DD', drop: 'stone', hp: 2, roughness: 0.16 },
  { id: 'temba_wood', cat: '벽체', label: '누가우드', icon: '🪵', color: '#C67B42', accent: '#9A592A', hi: '#DC9258', drop: 'wood', hp: 2, roughness: 0.16 },
  { id: 'stone', cat: '벽체', label: '다크그레이', icon: '🧱', color: '#6C7278', accent: '#50555B', hi: '#868D94', drop: 'stone', hp: 2, roughness: 0.18 },
  { id: 'mossy_stone', cat: '벽체', label: '샌드그린벽', icon: '🪴', color: '#789A82', accent: '#5A7B64', hi: '#94B69E', drop: 'stone', hp: 2, roughness: 0.18 },
  { id: 'brick', cat: '벽체', label: '다크레드벽', icon: '🧱', color: '#9B2323', accent: '#751616', hi: '#BA3636', drop: 'stone', hp: 2, roughness: 0.16 },
  { id: 'granite', cat: '벽체', label: '슬레이트벽', icon: '🪨', color: '#4B5563', accent: '#333B46', hi: '#647080', drop: 'stone', hp: 3, roughness: 0.18 },

  // 바닥/타일 (6종)
  { id: 'marble', cat: '바닥', label: '화이트타일', icon: '◻️', color: '#F1F5F9', accent: '#CBD5E1', hi: '#FFFFFF', drop: 'stone', hp: 2, roughness: 0.12 },
  { id: 'porcelain', cat: '바닥', label: '그레이타일', icon: '🔳', color: '#94A3B8', accent: '#64748B', hi: '#B4C1D0', drop: 'stone', hp: 2, roughness: 0.14 },
  { id: 'plank', cat: '바닥', label: '우드타일', icon: '🟧', color: '#C47B3B', accent: '#965824', hi: '#DA9150', drop: 'wood', hp: 1, roughness: 0.15 },
  { id: 'checker', cat: '바닥', label: '체크타일', icon: '🏁', color: '#F1F5F9', accent: '#1E293B', hi: '#FFFFFF', drop: 'stone', hp: 2, roughness: 0.12 },
  { id: 'carpet_red', cat: '바닥', label: '레드타일', icon: '🟥', color: '#C91A09', accent: '#961206', hi: '#E02E1D', drop: 'cloth', hp: 1, roughness: 0.16 },
  { id: 'carpet_navy', cat: '바닥', label: '블루타일', icon: '🟦', color: '#0055BF', accent: '#003D8A', hi: '#1B70DC', drop: 'cloth', hp: 1, roughness: 0.16 },

  // 지붕/특수 (6종)
  { id: 'roof_red', cat: '특수', label: '레고레드지붕', icon: '🔺', color: '#D01012', accent: '#9E0A0C', hi: '#EB282A', drop: 'wood', hp: 2, roughness: 0.14 },
  { id: 'roof_blue', cat: '특수', label: '레고블루지붕', icon: '🔷', color: '#0055BF', accent: '#003C8A', hi: '#1E74E0', drop: 'wood', hp: 2, roughness: 0.14 },
  { id: 'wood', cat: '특수', label: '레고통나무', icon: '🌲', color: '#6F3E21', accent: '#4E2A14', hi: '#8A512E', drop: 'wood', hp: 2, roughness: 0.18 },
  { id: 'glass', cat: '특수', label: '투명유리브릭', icon: '🧊', color: '#8AD8F5', accent: '#E0F7FF', hi: '#FFFFFF', transparent: true, opacity: 0.44, drop: 'glass', hp: 1, roughness: 0.06 },
  { id: 'lantern', cat: '특수', label: '트랜스옐로우', icon: '🏮', color: '#FFE047', accent: '#D97706', hi: '#FFF6B3', emissive: '#F59E0B', emissiveIntensity: 1.4, drop: 'gold', hp: 1, roughness: 0.10 },
  { id: 'crystal_lamp', cat: '특수', label: '트랜스퍼플', icon: '🔮', color: '#D8B4FE', accent: '#7E22CE', hi: '#F3E8FF', emissive: '#A855F7', emissiveIntensity: 1.45, drop: 'crystal', hp: 1, roughness: 0.10 }
];

// =====================================================================
// 2. 33종 아이템 카탈로그
// =====================================================================
export const PROP_CATALOG = [
  { id: 'hay_bale', label: '볏짚더미', icon: '🌾', solid: true, recipe: { straw: 2 } },
  { id: 'fruit_basket', label: '과일바구니', icon: '🧺', solid: false, recipe: { wood: 1, crop: 2 } },
  { id: 'well', label: '돌우물', icon: '🪣', solid: true, isWaterSource: true, recipe: { stone: 4, wood: 2 } },
  { id: 'campfire', label: '모닥불', icon: '🔥', solid: false, isLight: true, recipe: { wood: 3, coal: 1 } },
  { id: 'cart', label: '나무수레', icon: '🛒', solid: true, recipe: { wood: 4, iron: 1 } },
  { id: 'bucket', label: '물양동이', icon: '🪣', solid: false, recipe: { wood: 1, iron: 1 } },
  { id: 'flower_tulip', label: '빨간튤립', icon: '🌷', solid: false, recipe: { dirt: 1 } },
  { id: 'flower_lavender', label: '라벤더', icon: '🪻', solid: false, recipe: { dirt: 1 } },
  { id: 'flower_daisy', label: '흰데이지', icon: '🌼', solid: false, recipe: { dirt: 1 } },
  { id: 'flower_rose', label: '장미덤불', icon: '🌹', solid: false, recipe: { dirt: 1 } },
  { id: 'fence_wood', label: '나무울타리', icon: '🪵', solid: true, isFence: true, recipe: { wood: 1 } },
  { id: 'fence_log', label: '통나무울타리', icon: '🌲', solid: true, isFence: true, recipe: { wood: 2 } },
  { id: 'fence_stone', label: '돌울타리', icon: '🪨', solid: true, isFence: true, recipe: { stone: 2 } },
  { id: 'door', label: '여닫이문', icon: '🚪', solid: true, isDoor: true, recipe: { wood: 2 } },
  { id: 'window', label: '아치형창문', icon: '🪟', solid: true, recipe: { wood: 1, glass: 2 } },
  { id: 'cross', label: '황금십자가', icon: '✝️', solid: true, recipe: { wood: 1, gold: 2 } },
  { id: 'pulpit', label: '원목강대상', icon: '📖', solid: true, recipe: { wood: 3, gold: 1 } },
  { id: 'offering', label: '헌금함', icon: '📦', solid: true, recipe: { wood: 2, gold: 1 } },
  { id: 'pew', label: '성도장의자', icon: '🪑', solid: true, recipe: { wood: 3, cloth: 1 } },
  { id: 'piano', label: '그랜드피아노', icon: '🎹', solid: true, recipe: { wood: 4, stone: 2 } },
  { id: 'drum', label: '드럼세트', icon: '🥁', solid: true, recipe: { wood: 2, gold: 2 } },
  { id: 'guitar_ac', label: '통기타', icon: '🎸', solid: false, recipe: { wood: 2 } },
  { id: 'guitar_el', label: '일렉기타', icon: '⚡', solid: false, recipe: { wood: 2, gold: 1 } },
  { id: 'cello', label: '첼로', icon: '🎻', solid: false, recipe: { wood: 3 } },
  { id: 'synth', label: '신디사이저', icon: '🎛️', solid: true, recipe: { stone: 2, gold: 1 } },
  { id: 'speaker', label: '스피커', icon: '🔊', solid: true, recipe: { wood: 2, stone: 1 } },
  { id: 'mic', label: '스탠드마이크', icon: '🎤', solid: false, recipe: { stone: 1, gold: 1 } },
  { id: 'torch', label: '가로등불', icon: '🏮', solid: true, isLight: true, recipe: { wood: 1, coal: 1 } },
  { id: 'flower', label: '들꽃화분', icon: '🪴', solid: false, recipe: { dirt: 1 } },
  { id: 'table', label: '식탁테이블', icon: '🍽️', solid: true, recipe: { wood: 2 } },
  { id: 'chair', label: '원목의자', icon: '🪑', solid: false, recipe: { wood: 1 } },
  { id: 'bed', label: '침대', icon: '🛏️', solid: true, recipe: { wood: 2, cloth: 2 } },
  { id: 'mirror', label: '전신거울', icon: '🪞', solid: true, recipe: { wood: 1, glass: 2 } }
];

// =====================================================================
// 3. 작물 · 동물 · 물고기 · NPC · 퀘스트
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
  { id: 'sheep', label: '어린양', icon: '🐑', bodyColor: '#F8FAFC', headColor: '#1E293B', accent: '#E2E8F0', scale: 0.92, sound: '메에~ 🐑', heartReward: 6, msg: '복슬복슬한 레고 어린양이 반갑게 비빕니다!' },
  { id: 'dog', label: '강아지', icon: '🐶', bodyColor: '#C67B42', headColor: '#9A592A', accent: '#6F3E21', scale: 0.85, sound: '멍멍! 🐶', heartReward: 6, msg: '꼬리를 힘차게 흔들며 반겨줍니다!' },
  { id: 'cat', label: '치즈고양이', icon: '🐱', bodyColor: '#FE8A18', headColor: '#FE8A18', accent: '#F8FAFC', scale: 0.72, sound: '야옹~ 🐱', heartReward: 6, msg: '따뜻한 햇살 아래 그르릉거립니다!' },
  { id: 'rabbit', label: '하얀토끼', icon: '🐰', bodyColor: '#FFFFFF', headColor: '#FFFFFF', accent: '#F48FB1', scale: 0.65, sound: '깡총! 🐰', heartReward: 5, msg: '귀를 쫑긋거리며 깡총 뛰어오릅니다!' },
  { id: 'chick', label: '병아리', icon: '🐥', bodyColor: '#F2CD37', headColor: '#F2CD37', accent: '#FE8A18', scale: 0.56, sound: '삐약! 🐥', heartReward: 4, msg: '노란 레고 병아리가 아장아장 따라옵니다!' },
  { id: 'cow', label: '얼룩젖소', icon: '🐄', bodyColor: '#F8FAFC', headColor: '#1E293B', accent: '#F48FB1', scale: 1.15, sound: '음메~ 🐄', heartReward: 8, msg: '순한 젖소가 신선한 우유를 선물합니다!' },
  { id: 'pig', label: '아기돼지', icon: '🐷', bodyColor: '#F48FB1', headColor: '#F48FB1', accent: '#EC407A', scale: 0.82, sound: '꿀꿀! 🐷', heartReward: 6, msg: '분홍 아기돼지가 신나게 코를 킁킁거립니다!' },
  { id: 'fox', label: '사막여우', icon: '🦊', bodyColor: '#FE8A18', headColor: '#F59E0B', accent: '#FFFFFF', scale: 0.78, sound: '캉캉! 🦊', heartReward: 7, msg: '큰 귀를 팔랑이며 호기심 가득 쳐다봅니다!' },
  { id: 'penguin', label: '펭귄', icon: '🐧', bodyColor: '#1E293B', headColor: '#1E293B', accent: '#FFFFFF', scale: 0.82, sound: '꽥꽥! 🐧', heartReward: 8, msg: '설원의 펭귄이 뒤뚱뒤뚱 걸어옵니다!' },
  { id: 'polar_bear', label: '북극곰', icon: '🐻‍❄️', bodyColor: '#F8FAFC', headColor: '#F8FAFC', accent: '#1E293B', scale: 1.28, sound: '어흥~ 🐻‍❄️', heartReward: 10, msg: '듬직한 북극곰이 앞발을 들어 인사합니다!' }
];

export const FISH_CATALOG = [
  { id: 'koi', label: '비단잉어', body: '#FE8A18', stripe: '#FFFFFF', tail: '#F2CD37', size: 1.05 },
  { id: 'goldfish', label: '금붕어', body: '#D01012', stripe: '#F2CD37', tail: '#FE8A18', size: 0.78 },
  { id: 'bluetang', label: '블루탱', body: '#0055BF', stripe: '#18181B', tail: '#F2CD37', size: 0.88 },
  { id: 'clownfish', label: '흰동가리', body: '#FE8A18', stripe: '#FFFFFF', tail: '#FDBA74', size: 0.75 },
  { id: 'salmon', label: '은연어', body: '#A0A5A9', stripe: '#F8FAFC', tail: '#F48FB1', size: 1.15 }
];

export const NPC_CATALOG = [
  { id: 'pastor', label: '담임목사님', icon: '✝️', role: '좋은나무교회 담임목사', shirt: '#1E293B', pants: '#0F172A', hair: '#18181B', msg: '할렐루야! 성도님들이 레고 브릭으로 가꾼 마을과 예배당에 주님의 평강이 가득하길 축복합니다!' },
  { id: 'praise', label: '찬양인도자', icon: '🎤', role: '좋은나무 찬양악단', shirt: '#0055BF', pants: '#1E293B', hair: '#27272A', isBand: true, msg: '상단의 [🎵 합주] 버튼을 눌러 함께 찬양 연주를 시작해 보세요!' },
  { id: 'pianist', label: '피아노반주자', icon: '🎹', role: '찬양악단 · 건반', shirt: '#7C3AED', pants: '#1E1B4B', hair: '#3F2305', isBand: true, msg: '그랜드 피아노의 따뜻한 선율로 예배를 섬기고 있습니다 🎹' },
  { id: 'guitarist', label: '기타리스트', icon: '🎸', role: '찬양악단 · 기타', shirt: '#237841', pants: '#1E293B', hair: '#18181B', isBand: true, msg: '통기타와 일렉기타가 어우러지면 마을 전체가 살아납니다 🎸' },
  { id: 'drummer', label: '드러머', icon: '🥁', role: '찬양악단 · 드럼', shirt: '#D01012', pants: '#18181B', hair: '#27272A', isBand: true, msg: '경쾌한 드럼 리듬에 맞춰 다 함께 기쁘게 찬양해요 🥁' },
  { id: 'barista', label: '카페바리스타', icon: '☕', role: '좋은나무 북카페', shirt: '#7C4728', pants: '#27272A', hair: '#451A03', msg: '수확한 벼와 딸기로 정성껏 다과를 준비해 두었습니다 ☕' },
  { id: 'elder', label: '장로님', icon: '🙏', role: '예배위원회 장로', shirt: '#334155', pants: '#0F172A', hair: '#CBD5E1', msg: '서쪽 절벽 아래 비밀 동굴 터널에 자수정 광석과 보물상자가 숨겨져 있답니다!' },
  { id: 'kid', label: '어린이성도', icon: '🎈', role: '주일학교 어린이', shirt: '#FE8A18', pants: '#0055BF', hair: '#27272A', isKid: true, msg: '물뿌리개로 텃밭에 물을 주면 작물이 쑥쑥 자라고 볏짚이랑 과일바구니가 생겨요!' }
];

export const VILLAGE_QUESTS = [
  { id: 'q_water', title: '작물에 양동이로 물주기', desc: '🪣 물주기 모드에서 작물이나 텃밭을 클릭해 물을 주세요.', reward: 15 },
  { id: 'q_harvest', title: '다 자란 작물 수확하기', desc: '황금벼·딸기를 수확해 볏짚 더미나 과일 바구니를 얻으세요.', reward: 20 },
  { id: 'q_mine', title: '동굴·지하 광석 채굴하기', desc: '⛏️ 분해 모드에서 서쪽 동굴 터널이나 지하 광석을 캐보세요.', reward: 25 },
  { id: 'q_pet', title: '동물 키우고 쓰다듬기', desc: '레고 동물 친구를 클릭해 쓰다듬고 친밀도를 올려보세요.', reward: 15 },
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
// 4. 정품 LEGO ABS 사출 성형 브릭 텍스처 엔진 (고선명 512px 베벨 & 스터드 타일)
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

    if (b.id === 'water') {
      // IMG_4274 스타일: 4분할 투명 블루 레고 타일 그리드 + 물결 하이라이트
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 248, 248);
      ctx.strokeRect(260, 4, 248, 248);
      ctx.strokeRect(4, 260, 248, 248);
      ctx.strokeRect(260, 260, 248, 248);

      [
        [128, 128], [384, 128], [128, 384], [384, 384]
      ].forEach(([cx, cy]) => {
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
    } else if (b.id === 'stone' || b.id === 'brick' || b.id === 'ivory_wall' || b.id === 'stucco' || b.id === 'mossy_stone') {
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

    // 사출 성형 미세 베벨
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(0, 0, 512, 9);
    ctx.fillRect(0, 0, 9, 512);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(0, 503, 512, 9);
    ctx.fillRect(503, 0, 9, 512);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    textures[b.id] = tex;
  });

  return textures;
}

// =====================================================================
// 5. Face Culling 복셀 메시 빌더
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
// 6. 3D 레고 브릭 회전 AABB 계산기 & 완전 물리 충돌·적층 엔진
// =====================================================================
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

export function getSurfaceBelow(blockMap, x, y, z, legoPieces = []) {
  const rx = Math.round(x);
  const rz = Math.round(z);
  const startY = Math.min(18, Math.floor(y + 0.45));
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

  // 조립된 레고 브릭(legoPieces) 상판 위 착지 판정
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

  return bestY > -10 ? { y: bestY, isWater } : { y: 0.5, isWater: false };
}

export function getSurfaceInfo(blockMap, x, z, legoPieces = []) {
  return getSurfaceBelow(blockMap, x, 18, z, legoPieces);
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

export function canPlayerMoveTo(blockMap, propsList, playerY, nx, nz, worldRadius = 18, legoPieces = []) {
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

    for (const p of propsList) {
      const meta = PROP_MAP_META[p.type];
      if (!meta || !meta.solid || (meta.isDoor && p.open)) continue;
      if (Math.abs(p.y - (playerY + 0.5)) < 1.15 && Math.abs(nx - p.x) < 0.56 && Math.abs(nz - p.z) < 0.56) return false;
    }
  }

  // 조립된 레고 브릭(legoPieces) 3D AABB 충돌 판정 (절대 뚫고 지나가지 못함!)
  const bodyMinY = playerY + 0.36; // 0.36 이하는 계단처럼 자연스럽게 밟고 올라감
  const bodyMaxY = playerY + 1.15;
  const r = 0.23;

  for (let i = 0; i < legoPieces.length; i++) {
    const piece = legoPieces[i];
    const b = getLegoPieceBounds(piece);
    if (b.maxY <= bodyMinY || b.minY >= bodyMaxY) continue;

    // 아치 문틀(arch_1x4)은 가운데 통로로 통과 허용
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
  const topBlock = world.biome === 'desert' ? 'sand' : world.biome === 'snow' ? 'marble' : 'grass';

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

export function generateBiomeWorld(biome = 'meadow', radius = 18) {
  const blocks = {};
  const setB = (x, y, z, t) => { blocks[blockKey(x, y, z)] = t; };
  const delB = (x, y, z) => { delete blocks[blockKey(x, y, z)]; };
  const now = Date.now();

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

    [
      { x: -6, z: -8, leaf: 'blossom' }, { x: -8, z: 9, leaf: 'leaf' },
      { x: 12, z: -9, leaf: 'blossom' }, { x: 13, z: 11, leaf: 'leaf' },
      { x: -5, z: 12, leaf: 'leaf' }, { x: 4, z: -11, leaf: 'leaf' }
    ].forEach(({ x, z, leaf }) => {
      const baseY = blocks[blockKey(x, 2, z)] ? 3 : blocks[blockKey(x, 1, z)] ? 2 : 1;
      setB(x, baseY, z, 'wood'); setB(x, baseY + 1, z, 'wood'); setB(x, baseY + 2, z, 'wood');
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        setB(x + dx, baseY + 3, z + dz, leaf);
        if (Math.abs(dx) + Math.abs(dz) <= 1) setB(x + dx, baseY + 4, z + dz, leaf);
      }
    });

    const rawAnimals = [
      { id: 'a_1', type: 'sheep', x: -5.5, z: -2.5, level: 1 },
      { id: 'a_2', type: 'cow', x: -6.8, z: -4.2, level: 1 },
      { id: 'a_3', type: 'dog', x: 5.5, z: 11.2, level: 1 },
      { id: 'a_4', type: 'cat', x: 4.5, z: 12.0, level: 1 },
      { id: 'a_5', type: 'rabbit', x: -3.8, z: 8.5, level: 1 },
      { id: 'a_6', type: 'pig', x: -6.2, z: 8.2, level: 1 },
      { id: 'a_7', type: 'chick', x: -4.2, z: 4.5, level: 1 }
    ].map((a) => ({ ...a, ...findSafeLandSpot(blocks, a.x, a.z) }));

    return {
      biome: 'meadow', radius, blocks, legoPieces: [],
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
        { id: 'n_6', type: 'elder', x: -8.5, y: 0.5, z: 1.0, rot: 0.4, roam: true }
      ],
      chests: [
        { id: 'ch_m1', x: -11, y: 4, z: -2, label: '폭포 위 비밀 보물상자', reward: { gold: 5, wood: 5 }, hearts: 30 },
        { id: 'ch_cave', x: -14, y: 1, z: 3, label: '비밀 동굴 자수정 상자', reward: { crystal: 4, iron: 5, gold: 4 }, hearts: 40 }
      ]
    };
  }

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

  const bioAnimals = (isDesert
    ? [{ id: 'da_1', type: 'fox', x: -3, z: 8, level: 1 }, { id: 'da_2', type: 'fox', x: 1, z: 8.5, level: 1 }, { id: 'da_3', type: 'sheep', x: 5, z: 8, level: 1 }, { id: 'da_4', type: 'dog', x: 4, z: 2, level: 1 }]
    : [{ id: 'sa_1', type: 'penguin', x: -3.5, z: 7.2, level: 1 }, { id: 'sa_2', type: 'penguin', x: -2.0, z: 8.2, level: 1 }, { id: 'sa_3', type: 'polar_bear', x: -6.5, z: 3.5, level: 1 }, { id: 'sa_4', type: 'polar_bear', x: 2.5, z: -6.5, level: 1 }, { id: 'sa_5', type: 'rabbit', x: 4.5, z: 7.5, level: 1 }]
  ).map((a) => ({ ...a, ...findSafeLandSpot(blocks, a.x, a.z) }));

  return {
    biome, radius, blocks, legoPieces: [],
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
      { id: 'bn_2', type: 'guitarist', x: 4.2, y: 0.5, z: 1.8, rot: 0, roam: true }
    ],
    chests: [{ id: `ch_${biome}_1`, x: -12, y: 4, z: -12, label: isDesert ? '사막 유적 보물상자' : '설원 정상 보물상자', reward: { gold: 6, crystal: 3 }, hearts: 35 }]
  };
}