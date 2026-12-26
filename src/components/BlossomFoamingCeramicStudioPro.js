// src/components/BlossomFoamingCeramicStudioPro.js
// 블라썸토퍼 아틀리에 Pro v16.0 — 글로벌 상용급 발포세라믹 디오라마·커스텀 파츠 누끼·실측 용기 계량 스튜디오
// - 생활 용기 무제한 몰드(종이컵 6.5/10oz · 크라프트볼 · 에코 도시락 · 오벌 정원 · 연탄 캔들 · 젤 계곡) + 내부 코어(유리컵/화분구멍) 부피 차감
// - 공방 사용 특정 브랜드 분말 물비율(100:X) · 발포 팽창률(+%) · 밀도 · 탈형시간 · kg단가 커스텀 저장
// - Canva급 사진 자동 배경제거(4코너 색차 누끼 + 허용치/경계 보정 + 수동 지우개 브러시) → 내 커스텀 파츠함 저장 & 무한 자유 배치
// - 5대 화산석 바디 질감(현무암·화이트·사암·테라코타·연탄) + 스칸디아모스 이끼 톡톡 브러시 + 투명 젤 물길 + LED/연탄 야간 점등
// - 단면 안전주입선 CAD("망했어요" 넘침·코어 부력 방지) + 예산 맞춤형 단체 출강 견적기 + 파츠 메뉴판 PNG + A4 8-up 케어카드 PDF
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Eraser,
  Flame,
  FlipHorizontal2,
  ImagePlus,
  Pause,
  Play,
  Printer,
  RotateCcw,
  RotateCw,
  Scissors,
  ShieldCheck,
  Trash2,
  Users,
  X
} from 'lucide-react';
import { useThreeViewport } from './BlossomThreeCore';
import {
  buildFoamingCeramic3DScene,
  renderFoamingPrecision2DCad,
  renderRealPhotoBaseCompositor,
  animateFlickerLights
} from './BlossomCraft3DBuilders';
import { smartRemoveBackground } from './BlossomProCreativeEngine';
import { useCommercial, applyCommercialWatermarkToCanvas, buildPrintWatermarkHtml } from './BlossomCommercialCore';
import {
  AdaptiveStudioFrame,
  ZoomableCanvasViewport,
  safeStorage,
  useAdaptiveStudioLayout
} from './BlossomStudioShell';
import { sendStudioToBusinessOS } from './BlossomAtelierBridge';
import {
  DEFAULT_FOAM_POWDER_BRANDS,
  HOUSEHOLD_MOLD_PRESETS,
  computeContainerVolumeCm3,
  computeFoamingRecipe,
  loadCustomPowderBrands,
  loadSharedMoldVault,
  saveCustomPowderBrands,
  saveSharedMoldVault
} from './BlossomMoldCalculatorDB';
import { PAPER_SIZE_PRESETS } from './BlossomCraftSpecs';
import { getPhotorealFoamPartDataUrl, FOAM_DIORAMA_PRESETS } from './BlossomPhotorealAssets';

const CUSTOM_FOAM_PARTS_KEY = 'blossom_foam_custom_parts_v16';

function uid(prefix = 'fm') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const CERAMIC_BODIES = [
  { id: 'cocoa_volcano', name: '코코아 브라운 화산석 (시그니처)', base: '#7B5F58', mid: '#987B72', dark: '#4A3631', rim: '#B49A92', pore: '#2B1D19', desc: '실제 공방 베스트셀러 다육이·모스 코코아 화산석 화분' },
  { id: 'basalt', name: '제주 현무암 (다크그레이)', base: '#3F4144', mid: '#56595E', dark: '#1E2022', rim: '#6D7075', pore: '#141517', desc: '가장 인기 있는 제주 현무암 화산석 질감' },
  { id: 'white', name: '화이트 발포세라믹', base: '#ECEAE4', mid: '#F7F5F0', dark: '#C4C0B8', rim: '#FFFFFF', pore: '#9E9A92', desc: '밝고 화사한 인테리어 화분·미니정원용' },
  { id: 'sandstone', name: '베이지 사암 (샌드스톤)', base: '#C7B59B', mid: '#DACAB2', dark: '#8F7D63', rim: '#E8DBC7', pore: '#6E5E49', desc: '크리스마스 정원·따뜻한 원예 오브제 인기' },
  { id: 'terracotta', name: '테라코타 브라운', base: '#8B5E47', mid: '#A4745B', dark: '#5A3A29', rim: '#B8886F', pore: '#3D2418', desc: '빈티지 토분 감성·자연물/솔방울과 조화' },
  { id: 'briquette', name: '탄 연탄 블랙', base: '#212226', mid: '#32343A', dark: '#0B0C0E', rim: '#484B52', pore: '#050506', desc: '연탄 캔들 홀더 · LED 불빛 극대화 다크 톤' }
];

const MOSS_COLORS = [
  { id: 'lime', name: '라임 모스', hex: '#7CB342', hi: '#AED581' },
  { id: 'forest', name: '포레스트 모스', hex: '#388E3C', hi: '#66BB6A' },
  { id: 'snow', name: '화이트 눈꽃', hex: '#F1F5F9', hi: '#FFFFFF' },
  { id: 'sakura', name: '핑크 블라썸', hex: '#F48FB1', hi: '#F8BBD0' }
];

// 아틀리에 에디토리얼 발포세라믹 공방 파츠 12종 (조잡한 이모지·캐릭터 얼굴 0% · 보태니컬/오브제 정밀 벡터)
const BUILTIN_FOAM_PARTS = [
  {
    id: 'fp_mini_house', cat: '오브제', name: '유럽풍 세라믹 하우스', w: 48, h: 48, cost: 1800, isLight: true,
    svg: '<rect x="8" y="14" width="20" height="20" fill="#F5F0E6"/><polygon points="6,15 18,4 30,15" fill="#B56547"/>'
  },
  {
    id: 'fp_led_fairy', cat: '유리·조명', name: 'LED 와이어 요정등', w: 46, h: 46, cost: 1400, isLight: true,
    svg: '<circle cx="12" cy="18" r="3" fill="#FDE047"/><circle cx="24" cy="14" r="3" fill="#FDE047"/>'
  },
  {
    id: 'fp_dry_hydrangea', cat: '보태니컬', name: '프리저브드 수국 다발', w: 46, h: 46, cost: 1600,
    svg: '<circle cx="18" cy="16" r="11" fill="#C5D8EA"/>'
  },
  {
    id: 'fp_stone_bridge', cat: '자연물', name: '미니어처 스톤 아치교', w: 54, h: 40, cost: 1300,
    svg: '<path d="M4,28 Q18,8 32,28 Z" fill="#A8A29E"/>'
  },
  {
    id: 'fp_succulent', cat: '보태니컬', name: '에케베리아 다육이', w: 52, h: 52, cost: 2200,
    svg: '<g stroke="#3E613E" stroke-width="0.7"><ellipse cx="18" cy="24" rx="14" ry="8" fill="#77A36B"/><path d="M18 22 C8 14 3 22 9 29 C13 26 16 25 18 22 Z" fill="#89B47C"/><path d="M18 22 C28 14 33 22 27 29 C23 26 20 25 18 22 Z" fill="#81AD74"/><path d="M18 20 C11 8 25 8 18 20 Z" fill="#9BC48E"/><path d="M18 21 C8 11 5 17 12 22 Z" fill="#A6CE99"/><path d="M18 21 C28 11 31 17 24 22 Z" fill="#9EC791"/><circle cx="18" cy="19" r="3.6" fill="#B9DDA9"/></g>'
  },
  {
    id: 'fp_mini_bench', cat: '오브제', name: '화이트 미니 우드벤치', w: 46, h: 34, cost: 1100,
    svg: '<g stroke="#B8B2A8" stroke-width="0.8"><rect x="5" y="10" width="26" height="3.2" rx="1" fill="#F8F7F4"/><rect x="5" y="15" width="26" height="3.2" rx="1" fill="#F4F2EE"/><rect x="4" y="21" width="28" height="4" rx="1.2" fill="#FFFFFF"/><rect x="7" y="9" width="2.6" height="23" rx="0.8" fill="#EAE6DF"/><rect x="26.4" y="9" width="2.6" height="23" rx="0.8" fill="#EAE6DF"/></g>'
  },
  {
    id: 'fp_moss_bush', cat: '보태니컬', name: '마젠타·라임 모스 부쉬', w: 46, h: 40, cost: 1300,
    svg: '<g><circle cx="13" cy="25" r="7" fill="#5D9A2F"/><circle cx="23" cy="25" r="7" fill="#4E8A26"/><circle cx="18" cy="19" r="8.5" fill="#D82A7B"/><circle cx="12" cy="17" r="6" fill="#E6448F"/><circle cx="24" cy="17" r="6" fill="#C41E6B"/><circle cx="18" cy="13" r="5.5" fill="#EC63A3"/></g>'
  },
  {
    id: 'fp_ceramic_buddy', cat: '오브제', name: '미니 세라믹 피규어', w: 28, h: 34, cost: 1200,
    svg: '<g><path d="M12 11 L14 4 L16 11 Z M20 11 L22 4 L24 11 Z" fill="#8B8D92"/><ellipse cx="18" cy="22" rx="9.5" ry="11.5" fill="#92959B" stroke="#686B70" stroke-width="0.9"/><ellipse cx="18" cy="25" rx="6.5" ry="6.8" fill="#E8E4DC"/><circle cx="14.8" cy="16.5" r="1.4" fill="#FFFFFF"/><circle cx="21.2" cy="16.5" r="1.4" fill="#FFFFFF"/><circle cx="14.8" cy="16.5" r="0.7" fill="#1F2024"/><circle cx="21.2" cy="16.5" r="0.7" fill="#1F2024"/><ellipse cx="18" cy="18.2" rx="1.2" ry="0.7" fill="#3B3D42"/></g>'
  },
  {
    id: 'fp_glass_candle', cat: '유리·조명', name: '유리 티라이트 홀더', w: 46, h: 38, cost: 1200, isLight: true,
    svg: '<defs><linearGradient id="gc1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#E6F4FA" stop-opacity="0.72"/><stop offset="100%" stop-color="#B6D3E3" stop-opacity="0.38"/></linearGradient></defs><path d="M7 10 L29 10 L27 32 Q18 35 9 32 Z" fill="url(#gc1)" stroke="#7B93A3" stroke-width="1.1"/><ellipse cx="18" cy="10" rx="11" ry="2.2" fill="#F8FCFF" stroke="#8CA3B2" stroke-width="0.9"/><path d="M9.5 21 L26.5 21 L25.4 30.5 Q18 33 10.6 30.5 Z" fill="#F5E9CE"/><line x1="18" y1="15" x2="18" y2="21" stroke="#4A3B31" stroke-width="0.9"/><path d="M18 9 C20.4 13 20.2 16.5 18 17.5 C15.8 16.5 15.6 13 18 9 Z" fill="#E89A34"/>'
  },
  {
    id: 'fp_tillandsia', cat: '보태니컬', name: '틸란드시아 이오난사', w: 48, h: 44, cost: 1800,
    svg: '<g stroke-linejoin="round"><path d="M18 34 C12 24 5 18 3 9 C9 14 13 19 16 26 C13 15 11 6 15 2 C17 10 17.5 17 18 25 C19.5 15 22 6 26 3 C24 12 21 19 19.5 26 C24 18 28 13 33 10 C29 19 24 26 19 34 Z" fill="#6F8C58" stroke="#425835" stroke-width="0.8"/><path d="M18 34 C14 26 11 19 9 12 C13 17 16 22 18 29 C20 22 23 16 27 12 C24 20 21 27 18 34 Z" fill="#9BB382" opacity="0.85"/><path d="M16 11 C17 7 19 7 20 11 C19 16 17 16 16 11 Z" fill="#C9878E" opacity="0.65"/></g>'
  },
  {
    id: 'fp_eucalyptus', cat: '보태니컬', name: '드라이 유칼립투스', w: 34, h: 48, cost: 900,
    svg: '<path d="M18 37 Q17 22 19 5" fill="none" stroke="#5E6E58" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="12" cy="28" rx="5.5" ry="3.8" transform="rotate(-24 12 28)" fill="#899E86" stroke="#566954" stroke-width="0.7"/><ellipse cx="24" cy="24" rx="5.5" ry="3.8" transform="rotate(24 24 24)" fill="#98AC94" stroke="#566954" stroke-width="0.7"/><ellipse cx="12.5" cy="18" rx="5" ry="3.4" transform="rotate(-20 12.5 18)" fill="#A1B49D" stroke="#566954" stroke-width="0.7"/><ellipse cx="23.5" cy="14" rx="4.6" ry="3.2" transform="rotate(22 23.5 14)" fill="#8FA48C" stroke="#566954" stroke-width="0.7"/><ellipse cx="18" cy="7.5" rx="3.5" ry="4.4" fill="#AEBEA9" stroke="#566954" stroke-width="0.7"/>'
  },
  {
    id: 'fp_cotton', cat: '보태니컬', name: '천연 목화송이', w: 34, h: 38, cost: 950,
    svg: '<path d="M18 36 L18 24" stroke="#6B523F" stroke-width="2" stroke-linecap="round"/><path d="M10 26 Q18 20 26 26 L22 29 L14 29 Z" fill="#6E523D"/><circle cx="13" cy="17" r="6.5" fill="#F8F5F0" stroke="#D8D0C5" stroke-width="0.8"/><circle cx="23" cy="17" r="6.5" fill="#F4EFE7" stroke="#D8D0C5" stroke-width="0.8"/><circle cx="18" cy="12" r="6.8" fill="#FFFDF9" stroke="#D8D0C5" stroke-width="0.8"/><circle cx="18" cy="20" r="6" fill="#F7F3EC" stroke="#D8D0C5" stroke-width="0.8"/>'
  },
  {
    id: 'fp_lagurus', cat: '보태니컬', name: '드라이 라그라스', w: 30, h: 46, cost: 700,
    svg: '<path d="M14 37 Q13 24 11 14 M19 37 Q19 24 19 10 M24 37 Q24 26 26 17" fill="none" stroke="#9B8E7A" stroke-width="1.2"/><ellipse cx="11" cy="13" rx="3.4" ry="6.2" transform="rotate(-12 11 13)" fill="#E9E1D3" stroke="#C4B8A5" stroke-width="0.7"/><ellipse cx="19" cy="10" rx="3.8" ry="7" fill="#F1EAE0" stroke="#C4B8A5" stroke-width="0.7"/><ellipse cx="26" cy="16" rx="3.2" ry="5.8" transform="rotate(12 26 16)" fill="#E3D9C8" stroke="#C4B8A5" stroke-width="0.7"/>'
  },
  {
    id: 'fp_cinnamon', cat: '자연물', name: '시나몬 스틱 번들', w: 30, h: 38, cost: 500,
    svg: '<g><rect x="8" y="6" width="6.5" height="28" rx="3" transform="rotate(-10 11 20)" fill="#8B5434" stroke="#5A331C" stroke-width="0.9"/><rect x="15" y="5" width="6.8" height="29" rx="3" fill="#9E623F" stroke="#5A331C" stroke-width="0.9"/><rect x="21.5" y="7" width="6.2" height="27" rx="3" transform="rotate(9 24 20)" fill="#7A482B" stroke="#5A331C" stroke-width="0.9"/><rect x="8.5" y="19" width="19" height="3.2" rx="1.4" fill="#C9B293" stroke="#8F785B" stroke-width="0.6"/></g>'
  },
  {
    id: 'fp_basalt_stone', cat: '자연물', name: '제주 현무암 자연석', w: 32, h: 24, cost: 400,
    svg: '<path d="M5 26 C4 18 9 11 17 10 C25 9 32 15 31 23 C30 29 24 31 16 31 C9 31 6 29 5 26 Z" fill="#4C4F54" stroke="#2D2F33" stroke-width="1"/><circle cx="13" cy="18" r="1.4" fill="#2A2C30"/><circle cx="21" cy="16" r="1.8" fill="#2A2C30"/><circle cx="25" cy="23" r="1.2" fill="#2A2C30"/><circle cx="15" cy="24" r="1.5" fill="#2A2C30"/>'
  },
  {
    id: 'fp_white_pebble', cat: '자연물', name: '화이트 조약돌 세트', w: 34, h: 24, cost: 350,
    svg: '<ellipse cx="14" cy="24" rx="9" ry="6" fill="#EFECE6" stroke="#C8C0B4" stroke-width="0.9"/><ellipse cx="25" cy="25" rx="7" ry="4.8" fill="#E4DFD6" stroke="#BEB6A9" stroke-width="0.9"/><ellipse cx="19" cy="17" rx="6.2" ry="4.2" fill="#FAF8F4" stroke="#CFC7BC" stroke-width="0.9"/>'
  },
  {
    id: 'fp_brass_arch', cat: '오브제', name: '브라스 아치 홀더', w: 32, h: 42, cost: 1100,
    svg: '<path d="M8 35 L8 17 A 10 10 0 0 1 28 17 L28 35" fill="none" stroke="#B68F48" stroke-width="2.6" stroke-linecap="round"/><path d="M8 35 L8 17 A 10 10 0 0 1 28 17 L28 35" fill="none" stroke="#E8CE8E" stroke-width="0.9" stroke-linecap="round"/><rect x="5" y="34" width="26" height="3" rx="1.5" fill="#9A7638"/>'
  },
  {
    id: 'fp_terracotta_pot', cat: '오브제', name: '미니 테라코타 화분', w: 32, h: 32, cost: 850,
    svg: '<path d="M8 14 L28 14 L25 34 L11 34 Z" fill="#B56E52" stroke="#7D4632" stroke-width="1"/><rect x="6.5" y="10" width="23" height="5" rx="1.5" fill="#C77F62" stroke="#7D4632" stroke-width="1"/><ellipse cx="18" cy="10" rx="10" ry="1.8" fill="#4B382C"/>'
  },
  {
    id: 'fp_wood_coaster', cat: '오브제', name: '월넛 우드 코스터', w: 46, h: 24, cost: 750,
    svg: '<ellipse cx="18" cy="24" rx="14.5" ry="7.5" fill="#7A5236" stroke="#4D321F" stroke-width="1"/><ellipse cx="18" cy="21.5" rx="14" ry="7" fill="#9C6F4C" stroke="#5C3C26" stroke-width="0.9"/><ellipse cx="18" cy="21.5" rx="10.5" ry="5" fill="none" stroke="#7B5335" stroke-width="0.7" opacity="0.6"/>'
  },
  {
    id: 'fp_name_plate', cat: '오브제', name: '아크릴 네임 플레이트', w: 40, h: 26, cost: 650,
    svg: '<rect x="4" y="11" width="28" height="17" rx="3" fill="#F8FAFC" fill-opacity="0.88" stroke="#94A3B8" stroke-width="1"/><line x1="9" y1="18" x2="27" y2="18" stroke="#475569" stroke-width="1.3" stroke-linecap="round"/><line x1="12" y1="22.5" x2="24" y2="22.5" stroke="#94A3B8" stroke-width="1" stroke-linecap="round"/><rect x="10" y="28" width="16" height="4" rx="1.5" fill="#8C6245"/>'
  }
];

export default function BlossomFoamingCeramicStudioPro({ isDark = false, onNotify }) {
  const { containerRef, mode } = useAdaptiveStudioLayout();
  const commercial = useCommercial();

  // 프로젝트 · 몰드 · 커스텀 분말 브랜드 상태
  const [title, setTitle] = useState('새 발포세라믹 도안');
  const [paperSpec, setPaperSpec] = useState(() => ({ ...PAPER_SIZE_PRESETS[0] }));
  const [hasSelectedBase, setHasSelectedBase] = useState(false);
  const [moldSpec, setMoldSpec] = useState(() => ({ ...HOUSEHOLD_MOLD_PRESETS[0] }));
  const [waterOverrideG, setWaterOverrideG] = useState(0); // 0이면 실측 치수 부피 사용
  const [bodyId, setBodyId] = useState('cocoa_volcano');
  const [poreDensity, setPoreDensity] = useState(72);

  // 커스텀 브랜드 분말 저장소 (물비율 · 팽창률 · 밀도 · 탈형시간 · kg단가)
  const [customBrands, setCustomBrands] = useState(() => loadCustomPowderBrands());
  const allBrands = useMemo(() => [...DEFAULT_FOAM_POWDER_BRANDS, ...customBrands], [customBrands]);
  const [selectedBrandId, setSelectedBrandId] = useState(DEFAULT_FOAM_POWDER_BRANDS[0].id);
  const activeBrand = useMemo(
    () => allBrands.find((b) => b.id === selectedBrandId) || DEFAULT_FOAM_POWDER_BRANDS[0],
    [allBrands, selectedBrandId]
  );

  // 커스텀 분말 편집 폼
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandWaterRatio, setNewBrandWaterRatio] = useState(38);
  const [newBrandExpand, setNewBrandExpand] = useState(18);
  const [newBrandDensity] = useState(1.15);
  const [newBrandDemold, setNewBrandDemold] = useState(30);
  const [newBrandCostKg, setNewBrandCostKg] = useState(14500);

  // 공유 몰드함 (제스모나이트 Pro와 동기화!)
  const [sharedMolds, setSharedMolds] = useState(() => loadSharedMoldVault());
  const [saveMoldName, setSaveMoldName] = useState('');

  // 뷰 & 레이아웃 상태
  const [viewMode, setViewMode] = useState('cad'); // 첫 화면: 2D 정밀 배치 스튜디오 (드래그&드롭) | 'diorama' (3D) | 'photo_studio' | 'section_cad' | 'budget'
  const [realBaseImg, setRealBaseImg] = useState(null);
  const [realBaseScalePct, setRealBaseScalePct] = useState(100);
  const [realBaseOffset, setRealBaseOffset] = useState({ x: 0, y: 0 });
  const [moveBaseMode, setMoveBaseMode] = useState(false);
  const [cutoutTargetMode, setCutoutTargetMode] = useState('part'); // 'part' | 'base_form'
  const basePhotoUploadRef = useRef(null);
  const [autoRotate3D, setAutoRotate3D] = useState(false);
  const threeHostRef = useRef(null);
  const [leftTab, setLeftTab] = useState('parts'); // 'parts' | 'body' | 'powder'
  const [rightTab, setRightTab] = useState('placed'); // 'placed' | 'mix' | 'export'
  const [partCatFilter, setPartCatFilter] = useState('전체');

  // 복합 소재 (이끼 브러시 · 젤 물길 · LED 야간 점등 · 도시락 포장)
  const [mossBrushOn, setMossBrushOn] = useState(false);
  const [activeMossColor, setActiveMossColor] = useState(MOSS_COLORS[0].id);
  const [mossClusters, setMossClusters] = useState([]);
  const [gelStreamOn, setGelStreamOn] = useState(false);
  const [gelColor, setGelColor] = useState('#38BDF8');
  const [nightGlowOn, setNightGlowOn] = useState(false);
  const [lunchboxWrapOn, setLunchboxWrapOn] = useState(false);

  // 배치된 파츠 + Undo/Redo
  const [placedParts, setPlacedParts] = useState([]);
  const [selectedPlacedId, setSelectedPlacedId] = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  // 커스텀 누끼 파츠함 + Canva식 배경제거 모달
  const [customParts, setCustomParts] = useState(() => safeStorage.load(CUSTOM_FOAM_PARTS_KEY, []));
  const [cutoutOpen, setCutoutOpen] = useState(false);
  const [cutoutRawImg, setCutoutRawImg] = useState(null);
  const [cutoutResultUrl, setCutoutResultUrl] = useState('');
  const [cutoutTolerance, setCutoutTolerance] = useState(38);
  const [cutoutFeather] = useState(2);
  const [cutoutName, setCutoutName] = useState('');
  const [cutoutCat] = useState('내 커스텀');
  const [cutoutWidthMm, setCutoutWidthMm] = useState(32);
  const [cutoutCost, setCutoutCost] = useState(800);
  const [cutoutEraserOn, setCutoutEraserOn] = useState(false);
  const cutoutCanvasRef = useRef(null);
  const cutoutErasingRef = useRef(false);

  // 예산 맞춤형 단체 출강 견적기 & 현장 타이머
  const [studentCount, setStudentCount] = useState(25);
  const [targetBudgetPerPerson, setTargetBudgetPerPerson] = useState(18000);
  const [subMaterialCost, setSubMaterialCost] = useState(1600); // 이끼+도시락포장+코팅제
  const [timerSec, setTimerSec] = useState(1800);
  const [timerRunning, setTimerRunning] = useState(false);

  const stageCanvasRef = useRef(null);
  const imgCacheRef = useRef({});
  const [imgCacheTick, setImgCacheTick] = useState(0);
  const partUploadRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = setInterval(() => {
      setTimerSec((s) => (s <= 1 ? (setTimerRunning(false), 0) : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  // Canva식 자동 누끼 재계산
  useEffect(() => {
    if (!cutoutOpen || !cutoutRawImg) return;
    const res = smartRemoveBackground(cutoutRawImg, { tolerance: cutoutTolerance, feather: cutoutFeather, maxSide: 520, tightenCrop: true });
    setCutoutResultUrl(res.dataUrl);
  }, [cutoutOpen, cutoutRawImg, cutoutTolerance, cutoutFeather]);

  // 수동 지우개 보정용 캔버스 동기화
  useEffect(() => {
    if (!cutoutOpen || !cutoutResultUrl || !cutoutCanvasRef.current) return;
    const img = new Image();
    img.onload = () => {
      const c = cutoutCanvasRef.current;
      if (!c) return;
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = cutoutResultUrl;
  }, [cutoutOpen, cutoutResultUrl]);

  const notify = useCallback((msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  }, [onNotify]);

  const commitParts = useCallback((updater, recordUndo = true) => {
    setPlacedParts((prev) => {
      if (recordUndo) {
        setUndoStack((u) => [prev, ...u.slice(0, 24)]);
        setRedoStack([]);
      }
      return typeof updater === 'function' ? updater(prev) : updater;
    });
  }, []);

  const handleUndo = () => {
    if (!undoStack.length) return;
    const [prev, ...rest] = undoStack;
    setRedoStack((r) => [placedParts, ...r.slice(0, 24)]);
    setUndoStack(rest);
    setPlacedParts(prev);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const [next, ...rest] = redoStack;
    setUndoStack((u) => [placedParts, ...u.slice(0, 24)]);
    setRedoStack(rest);
    setPlacedParts(next);
  };

  const bodyMeta = useMemo(() => CERAMIC_BODIES.find((b) => b.id === bodyId) || CERAMIC_BODIES[0], [bodyId]);
  const selectedPlaced = useMemo(() => placedParts.find((p) => p.id === selectedPlacedId) || placedParts[placedParts.length - 1] || null, [placedParts, selectedPlacedId]);

  // 실측 몰드 부피 & 커스텀 브랜드 분말 정밀 계량
  const volInfo = useMemo(() => computeContainerVolumeCm3(moldSpec), [moldSpec]);
  const recipe = useMemo(
    () => computeFoamingRecipe(volInfo.netCm3, activeBrand, waterOverrideG, moldSpec.depthMm),
    [volInfo.netCm3, activeBrand, waterOverrideG, moldSpec.depthMm]
  );

  // 예산 맞춤형 출강 원가·마진 자동 계산
  const budgetCalc = useMemo(() => {
    const n = Math.max(1, Number(studentCount) || 1);
    const partsUnitCost = placedParts.reduce((s, p) => s + (Number(p.cost) || 0), 0);
    const unitTotalCost = recipe.powderCost + partsUnitCost + Number(subMaterialCost || 0);
    const totalPowderKg = Number(((recipe.powderG * n) / 1000).toFixed(2));
    const totalMaterialCost = unitTotalCost * n;
    const marginPerPerson = Number(targetBudgetPerPerson) - unitTotalCost;
    const marginRate = targetBudgetPerPerson > 0 ? Math.round((marginPerPerson / targetBudgetPerPerson) * 100) : 0;
    return { n, partsUnitCost, unitTotalCost, totalPowderKg, totalMaterialCost, marginPerPerson, marginRate };
  }, [studentCount, placedParts, recipe.powderCost, recipe.powderG, subMaterialCost, targetBudgetPerPerson]);

  // 안전 경고 ("망했어요" 방지 시스템)
  const safetyWarnings = useMemo(() => {
    const list = [];
    if (moldSpec.coreType && moldSpec.coreType !== 'none' && moldSpec.coreDiaMm > 0) {
      list.push({ level: 'warn', text: `[코어 부력 주의] 발포 팽창 시 가운데 ${moldSpec.coreType === 'glass_cup' ? '유리컵' : '내부 코어'}가 위로 떠오를 수 있음 — 코어 안에 자갈/물 무게추를 꼭 넣으세요!` });
    }
    if (recipe.expandPct >= 22) {
      list.push({ level: 'warn', text: `[넘침 방지] 고발포(+${recipe.expandPct}%) 분말입니다 — 용기 바닥에서 ${recipe.safeFillHeightMm}mm (${recipe.safeFillPct}%)까지만 주입하세요.` });
    }
    if ((Number(moldSpec.wallMm) || 10) < 8) {
      list.push({ level: 'error', text: `[취성 파손 경고] 측벽 ${moldSpec.wallMm}mm: 발포 기공이 생기면 얇은 벽이 부서집니다 (최소 9mm 이상 권장).` });
    }
    return list;
  }, [moldSpec, recipe]);

  const handleSelectHouseholdMold = (mId) => {
    if (mId === 'blank') {
      setHasSelectedBase(false);
      setRealBaseImg(null);
      setMoveBaseMode(false);
      notify('순수 백지 캔버스로 초기화되었습니다.');
      return;
    }
    const found = HOUSEHOLD_MOLD_PRESETS.find((x) => x.id === mId);
    if (!found) return;
    setHasSelectedBase(true);
    setRealBaseImg(null);
    setMoveBaseMode(false);
    setMoldSpec({ ...found });
    setWaterOverrideG(0);
    setBodyId(found.defaultBody || 'basalt');
    setGelStreamOn(found.id === 'hh_gel_valley');
    setNightGlowOn(found.id === 'hh_briquette');
    setLunchboxWrapOn(found.id === 'hh_lunchbox');
    notify(`[${found.name}] 실측 부피 & 주입선이 자동 계산되었습니다.`);
  };

  // 커스텀 브랜드 분말 저장
  const handleSaveCustomBrand = () => {
    if (!newBrandName.trim()) return notify('분말 브랜드명을 입력해 주세요.');
    const item = {
      id: uid('brand'),
      name: `${newBrandName.trim()} (100:${newBrandWaterRatio})`,
      waterRatio: Number(newBrandWaterRatio) || 38,
      expandPct: Number(newBrandExpand) || 18,
      slurryDensity: Number(newBrandDensity) || 1.15,
      demoldMin: Number(newBrandDemold) || 30,
      costPerKg: Number(newBrandCostKg) || 14500,
      custom: true
    };
    const next = [item, ...customBrands].slice(0, 20);
    setCustomBrands(next);
    saveCustomPowderBrands(next);
    setSelectedBrandId(item.id);
    setNewBrandName('');
    notify(`커스텀 분말 [${item.name}] 저장 및 적용 완료!`);
  };

  // 공유 몰드함에 현재 실측 용기/몰드 저장 (제스모나이트 Pro에서도 바로 불러오기 가능!)
  const handleSaveToSharedMoldVault = () => {
    const item = {
      id: uid('shmold'),
      name: saveMoldName.trim() || `${moldSpec.short} (${moldSpec.w}×${moldSpec.h}mm)`,
      shape: moldSpec.shape,
      w: moldSpec.w,
      h: moldSpec.h,
      depthMm: moldSpec.depthMm,
      topDiaMm: moldSpec.topDiaMm || moldSpec.w,
      botDiaMm: moldSpec.botDiaMm || moldSpec.w,
      wallMm: moldSpec.wallMm || 10,
      coreType: moldSpec.coreType || 'none',
      coreDiaMm: moldSpec.coreDiaMm || 0,
      coreDepthMm: moldSpec.coreDepthMm || 0,
      waterWeightG: waterOverrideG > 0 ? waterOverrideG : Math.round(volInfo.netCm3)
    };
    const next = [item, ...sharedMolds].slice(0, 30);
    setSharedMolds(next);
    saveSharedMoldVault(next);
    setSaveMoldName('');
    notify(`공용 몰드함에 [${item.name}] 저장 완료 (제스모나이트 Pro와 자동 공유됨)`);
  };

  // 파츠 업로드 -> 자동 누끼 모달 열기
  const handleBaseFormFileSelect = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setCutoutTargetMode('base_form');
        setCutoutRawImg(img);
        setCutoutName(file.name.replace(/\.[^.]+$/, '').slice(0, 14) || '실사 세라믹 폼');
        setCutoutTolerance(38);
        setCutoutEraserOn(false);
        setCutoutOpen(true);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handlePartFileSelect = (file) => {
    setCutoutTargetMode('part');
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setCutoutRawImg(img);
        setCutoutName(file.name.replace(/\.[^.]+$/, '').slice(0, 14));
        setCutoutTolerance(38);
        setCutoutEraserOn(false);
        setCutoutOpen(true);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // 누끼 미리보기 캔버스 수동 지우개 터치 보정
  const handleCutoutCanvasErase = (e) => {
    if (!cutoutEraserOn || !cutoutCanvasRef.current) return;
    const c = cutoutCanvasRef.current;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(8, c.width * 0.045), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const handleSaveCutoutPart = () => {
    const finalUrl = cutoutCanvasRef.current ? cutoutCanvasRef.current.toDataURL('image/png') : cutoutResultUrl;
    if (!finalUrl) return;
    if (cutoutTargetMode === 'base_form') {
      const im = new Image();
      im.onload = () => {
        setRealBaseImg(im);
        setRealBaseOffset({ x: 0, y: 0 });
        setHasSelectedBase(true);
        setCutoutOpen(false);
        notify('실생활 몰드(실사 틀) 배경 스마트 제거 완료! 이제 파츠를 올리고 자유롭게 이동하세요.');
      };
      im.src = finalUrl;
      return;
    }
    const baseW = Math.max(12, Number(cutoutWidthMm) || 32);
    const natW = Math.max(1, cutoutCanvasRef.current?.width || 1);
    const natH = Math.max(1, cutoutCanvasRef.current?.height || 1);
    const baseH = Math.max(12, Math.round(baseW * (natH / natW)));
    const partItem = {
      id: uid('cpart'),
      kind: 'custom_img',
      cat: cutoutCat,
      name: cutoutName.trim() || '내 커스텀 파츠',
      w: baseW,
      h: baseH,
      cost: Math.max(0, Number(cutoutCost) || 0),
      imageUrl: finalUrl
    };
    const next = [partItem, ...customParts].slice(0, 32);
    setCustomParts(next);
    safeStorage.save(CUSTOM_FOAM_PARTS_KEY, next);
    // 저장 즉시 캔버스 중앙에 배치!
    const placed = {
      id: uid('pl'),
      sourceId: partItem.id,
      kind: 'custom_img',
      name: partItem.name,
      imageUrl: partItem.imageUrl,
      x: 132,
      y: 86,
      w: partItem.w,
      h: partItem.h,
      rot: 0,
      flipX: false,
      embedPct: 10,
      cost: partItem.cost
    };
    commitParts((prev) => [...prev, placed], true);
    setSelectedPlacedId(placed.id);
    setCutoutOpen(false);
    notify(`배경 제거 파츠 [${partItem.name}]가 파츠함에 저장되고 배치되었습니다!`);
  };

  const handleDropPartToStage = (item) => {
    const placed = {
      id: uid('pl'),
      sourceId: item.id,
      kind: item.imageUrl ? 'custom_img' : 'builtin',
      name: item.name,
      imageUrl: item.imageUrl || '',
      svg: item.svg || '',
      isLight: Boolean(item.isLight),
      x: 115 + Math.round((Math.random() - 0.5) * 40),
      y: 82 + Math.round((Math.random() - 0.5) * 20),
      w: item.w || 30,
      h: item.h || 30,
      rot: 0,
      flipX: false,
      embedPct: 10,
      cost: item.cost || 0
    };
    commitParts((prev) => [...prev, placed], true);
    setSelectedPlacedId(placed.id);
    setMossBrushOn(false);
    notify(`[${item.name}] 배치됨 — 드래그해 자유롭게 옮기세요`);
  };

  const updateSelectedPlaced = (patch) => {
    if (!selectedPlaced) return;
    setPlacedParts((prev) => prev.map((p) => (p.id === selectedPlaced.id ? { ...p, ...patch } : p)));
  };

  const handleShiftPlacedZ = (delta) => {
    if (!selectedPlaced) return;
    commitParts((prev) => {
      const idx = prev.findIndex((p) => p.id === selectedPlaced.id);
      const nextIdx = idx + delta;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [m] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, m);
      return copy;
    }, true);
  };

  useEffect(() => {
    placedParts.forEach((p) => {
      if (p.kind !== 'custom_img' && p.sourceId && !imgCacheRef.current[`pr_${p.sourceId}`]) {
        const prUrl = getPhotorealFoamPartDataUrl(p.sourceId);
        if (prUrl) {
          const im = new Image();
          im.onload = () => { imgCacheRef.current[`pr_${p.sourceId}`] = im; setImgCacheTick((t) => t + 1); };
          im.src = prUrl;
        }
      }
      if (p.kind !== 'custom_img' && p.svg && !imgCacheRef.current[`svg_${p.sourceId}`]) {
        const im = new Image();
        im.onload = () => { imgCacheRef.current[`svg_${p.sourceId}`] = im; setImgCacheTick((t) => t + 1); };
        im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 40">${p.svg}</svg>`)}`;
      }
    });
  }, [placedParts]);

  useEffect(() => {
    placedParts.forEach((p) => {
      if (p.kind === 'custom_img' && p.imageUrl && !imgCacheRef.current[p.imageUrl]) {
        const im = new Image();
        im.onload = () => {
          imgCacheRef.current[p.imageUrl] = im;
          setImgCacheTick((t) => t + 1);
        };
        im.src = p.imageUrl;
      }
    });
  }, [placedParts]);

  const { status: threeStatus } = useThreeViewport({
    containerRef: threeHostRef,
    active: viewMode === 'diorama',
    isDark: nightGlowOn ? true : isDark,
    bgHex: nightGlowOn ? '#0D1017' : (isDark ? '#151311' : '#F3EDE6'),
    autoRotate: autoRotate3D,
    initialYaw: 0.42,
    initialPitch: 0.52,
    initialDist: 5.2,
    onSceneBuild: (THREE, root, bundle) => {
      buildFoamingCeramic3DScene(THREE, root, bundle, moldSpec, bodyMeta, {
        poreDensity,
        mossClusters,
        placedParts,
        gelStreamOn,
        gelColor,
        nightGlowOn,
        lunchboxWrapOn,
        hasSelectedBase,
        imgCache: imgCacheRef.current
      });
    },
    onAnimate: animateFlickerLights,
    onPartDrag: (phase, partId, wx, wz) => {
      if (phase === 'start') {
        setSelectedPlacedId(partId);
        return;
      }
      if (phase === 'end') {
        setPlacedParts((prev) =>
          prev.map((p) => {
            if (p.id !== partId) return p;
            const nx = Math.round(150 + (wx / 1.32) * 115 - p.w / 2);
            const ny = Math.round(110 + (wz / 0.80) * 72 - p.h / 2);
            return { ...p, x: Math.max(12, Math.min(265, nx)), y: Math.max(12, Math.min(185, ny)) };
          })
        );
      }
    },
    deps: [moldSpec, bodyMeta, poreDensity, mossClusters, placedParts, gelStreamOn, gelColor, nightGlowOn, lunchboxWrapOn, hasSelectedBase, imgCacheTick]
  });

  useEffect(() => {
    if (viewMode !== 'photo_studio' || !stageCanvasRef.current || !realBaseImg) return;
    renderRealPhotoBaseCompositor(stageCanvasRef.current, realBaseImg, {
      nightGlowOn,
      isDark,
      baseScalePct: realBaseScalePct,
      baseOffsetX: realBaseOffset.x,
      baseOffsetY: realBaseOffset.y,
      mossClusters,
      placedParts,
      selectedPlacedId: selectedPlaced?.id || null,
      imgCache: imgCacheRef.current
    });
  }, [viewMode, realBaseImg, nightGlowOn, isDark, realBaseScalePct, realBaseOffset, mossClusters, placedParts, selectedPlaced, imgCacheTick]);

  useEffect(() => {
    if (viewMode !== 'cad' || !stageCanvasRef.current) return;
    renderFoamingPrecision2DCad(stageCanvasRef.current, moldSpec, bodyMeta, {
      mossClusters,
      placedParts,
      selectedPlacedId: selectedPlaced?.id || null,
      poreDensity,
      gelStreamOn,
      gelColor,
      nightGlowOn,
      isDark,
      hasSelectedBase,
      realBaseImg,
      realBaseScalePct,
      realBaseOffsetX: realBaseOffset.x,
      realBaseOffsetY: realBaseOffset.y,
      paperW: paperSpec.w,
      paperH: paperSpec.h,
      imgCache: imgCacheRef.current
    });
  }, [viewMode, moldSpec, bodyMeta, mossClusters, placedParts, selectedPlaced, poreDensity, gelStreamOn, gelColor, nightGlowOn, isDark, hasSelectedBase, realBaseImg, realBaseScalePct, realBaseOffset, paperSpec, imgCacheTick]);

  // 정밀 캔버스 좌표 변환 (2D CAD 룰러/오프셋 100% 일치!)
  const getLogicalStageCoords = (clientX, clientY) => {
    const c = stageCanvasRef.current;
    if (!c) return { x: 150, y: 110 };
    const rect = c.getBoundingClientRect();
    const cx = ((clientX - rect.left) / Math.max(1, rect.width)) * 720;
    const cy = ((clientY - rect.top) / Math.max(1, rect.height)) * 560;
    if (viewMode === 'photo_studio') {
      return { x: (cx / 720) * 300, y: (cy / 560) * 220 };
    }
    const bw = !hasSelectedBase && paperSpec?.w ? paperSpec.w : Math.max(90, (moldSpec.w || 170) + 34);
    const bh = !hasSelectedBase && paperSpec?.h ? paperSpec.h : Math.max(90, (moldSpec.h || 105) + 34);
    const padL = 42, padT = 36, padR = 24, padB = 34;
    const scale = Math.min((720 - padL - padR) / bw, (560 - padT - padB) / bh);
    const offX = padL + (720 - padL - padR - bw * scale) / 2;
    const offY = padT + (560 - padT - padB - bh * scale) / 2;
    const bx = (cx - offX) / Math.max(0.01, scale);
    const by = (cy - offY) / Math.max(0.01, scale);
    return {
      x: Math.max(0, Math.min(300, (bx / bw) * 300)),
      y: Math.max(0, Math.min(220, (by / bh) * 220))
    };
  };

  // 좌측 파츠함 -> 캔버스 직접 HTML5 드래그 앤 드롭!
  const handleStageDropPart = (e) => {
    e.preventDefault();
    const partId = e.dataTransfer?.getData('text/blossom-part-id');
    if (!partId) return;
    const item = allPartsList.find((it) => it.id === partId);
    if (!item) return;
    const pt = getLogicalStageCoords(e.clientX, e.clientY);
    const pw = item.w || 32;
    const ph = item.h || 32;
    const placed = {
      id: uid('pl'),
      sourceId: item.id,
      kind: item.imageUrl ? 'custom_img' : 'builtin',
      name: item.name,
      imageUrl: item.imageUrl || '',
      svg: item.svg || '',
      isLight: Boolean(item.isLight),
      x: Math.round(pt.x - pw / 2),
      y: Math.round(pt.y - ph / 2),
      w: pw,
      h: ph,
      rot: 0,
      flipX: false,
      embedPct: 8,
      cost: item.cost || 0
    };
    commitParts((prev) => [...prev, placed], true);
    setSelectedPlacedId(placed.id);
    setMossBrushOn(false);
    notify(`[${item.name}] 드롭 배치 완료!`);
  };

  // 캔버스 포인터 이벤트 (리사이즈 핸들 + 이동 드래그 + 스칸디아모스 이끼 톡톡 브러시)
  const handleStagePointerDown = (e) => {
    if (!stageCanvasRef.current) return;
    const pt = getLogicalStageCoords(e.clientX, e.clientY);
    if (mossBrushOn) {
      setMossClusters((prev) => [...prev.slice(-45), { id: uid('ms'), x: Math.round(pt.x), y: Math.round(pt.y), r: 10 + Math.round(Math.random() * 6), colorId: activeMossColor }]);
      return;
    }
    if (moveBaseMode && realBaseImg) {
      dragRef.current = { mode: 'move_base', sx: e.clientX, sy: e.clientY, ox: realBaseOffset.x, oy: realBaseOffset.y };
      return;
    }
    // 1. 선택된 파츠 우하단 리사이즈 핸들 체크
    if (selectedPlaced) {
      const hx = selectedPlaced.x + selectedPlaced.w;
      const hy = selectedPlaced.y + selectedPlaced.h;
      if (Math.hypot(pt.x - hx, pt.y - hy) <= 12) {
        setUndoStack((u) => [placedParts, ...u.slice(0, 24)]);
        dragRef.current = {
          mode: 'resize',
          id: selectedPlaced.id,
          sx: pt.x,
          sy: pt.y,
          ow: selectedPlaced.w,
          oh: selectedPlaced.h
        };
        return;
      }
    }
    // 2. 파츠 이동 히트테스트
    for (let i = placedParts.length - 1; i >= 0; i--) {
      const p = placedParts[i];
      if (pt.x >= p.x - 6 && pt.x <= p.x + p.w + 6 && pt.y >= p.y - 6 && pt.y <= p.y + p.h + 6) {
        setSelectedPlacedId(p.id);
        setUndoStack((u) => [placedParts, ...u.slice(0, 24)]);
        dragRef.current = { mode: 'move', id: p.id, sx: pt.x, sy: pt.y, ox: p.x, oy: p.y };
        return;
      }
    }
    setSelectedPlacedId(null);
  };

  const handleStagePointerMove = (e) => {
    if (!dragRef.current || !stageCanvasRef.current) return;
    const pt = getLogicalStageCoords(e.clientX, e.clientY);
    const d = dragRef.current;
    if (d.mode === 'move_base') {
      const rect = stageCanvasRef.current.getBoundingClientRect();
      const dx = ((e.clientX - d.sx) / Math.max(1, rect.width)) * 720;
      const dy = ((e.clientY - d.sy) / Math.max(1, rect.height)) * 560;
      setRealBaseOffset({ x: Math.round(d.ox + dx), y: Math.round(d.oy + dy) });
      return;
    }
    if (d.mode === 'resize') {
      const delta = Math.max(pt.x - d.sx, pt.y - d.sy);
      const nw = Math.max(12, Math.min(130, Math.round(d.ow + delta)));
      const ratio = d.oh / Math.max(1, d.ow);
      setPlacedParts((prev) => prev.map((p) => (p.id === d.id ? { ...p, w: nw, h: Math.max(12, Math.round(nw * ratio)) } : p)));
      return;
    }
    const dx = pt.x - d.sx;
    const dy = pt.y - d.sy;
    setPlacedParts((prev) => prev.map((p) => (p.id === d.id ? { ...p, x: Math.round(d.ox + dx), y: Math.round(d.oy + dy) } : p)));
  };

  const handleStagePointerUp = () => {
    dragRef.current = null;
  };

  // 고객 시안 확인서 PNG 저장
  const handleExportClientProofPng = () => {
    const srcC = viewMode === 'diorama' ? threeHostRef.current?.querySelector('canvas') : stageCanvasRef.current;
    if (!srcC) return notify('디오라마 시뮬 화면에서 저장해 주세요.');
    {
      const c = document.createElement('canvas');
      c.width = 1080; c.height = 1080;
      const ctx = c.getContext('2d');
      ctx.fillStyle = nightGlowOn ? '#0F141D' : '#FAF7F2';
      ctx.fillRect(0, 0, 1080, 1080);
      ctx.drawImage(srcC, 60, 60, 960, 746);
      ctx.fillStyle = nightGlowOn ? '#F8FAFC' : '#2C2623';
      ctx.font = '800 32px Pretendard, sans-serif';
      ctx.fillText(`BLOSSOM 발포세라믹 커스텀 시안 — ${title}`, 70, 860);
      ctx.font = '600 22px Pretendard, sans-serif';
      ctx.fillStyle = nightGlowOn ? '#94A3B8' : '#64748B';
      ctx.fillText(`몰드: ${moldSpec.short} (${moldSpec.w}×${moldSpec.h}×H${moldSpec.depthMm}mm) | 바디: ${bodyMeta.name}`, 70, 906);
      ctx.fillText(`선택 파츠 (${placedParts.length}종): ${placedParts.map((p) => p.name).join(', ').slice(0, 48)}`, 70, 948);
      ctx.fillText(`@blossom_topper_ · 세상 단 하나뿐인 커스텀 발포세라믹 오브제`, 70, 1004);
      applyCommercialWatermarkToCanvas(ctx, 1080, 1080, commercial);
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = `${title.replace(/\s+/g, '_')}_발포세라믹시안.png`;
      a.click();
      notify('발포세라믹 커스텀 고객 시안 PNG가 저장되었습니다.');
    }
  };

  // 공방 선택 가능 파츠 메뉴판 PNG (원데이/출강 고객 안내용!)
  const handleExportPartsMenuPng = () => {
    const items = [...customParts, ...BUILTIN_FOAM_PARTS].slice(0, 16);
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1280;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF7F2';
    ctx.fillRect(0, 0, 1080, 1280);
    ctx.fillStyle = '#2C2623';
    ctx.font = '900 38px Pretendard, sans-serif';
    ctx.fillText('BLOSSOM 발포세라믹 커스텀 파츠 메뉴판', 64, 92);
    ctx.font = '600 22px Pretendard, sans-serif';
    ctx.fillStyle = '#786C65';
    ctx.fillText('원하는 파츠와 이끼·유리컵을 골라 나만의 오브제를 조합해 보세요 (@blossom_topper_)', 64, 134);

    const drawNext = (idx) => {
      if (idx >= items.length) {
        applyCommercialWatermarkToCanvas(ctx, 1080, 1280, commercial);
        const a = document.createElement('a');
        a.href = c.toDataURL('image/png');
        a.download = `Blossom_발포세라믹_파츠메뉴판.png`;
        a.click();
        notify('고객 안내용 커스텀 파츠 메뉴판 PNG가 저장되었습니다.');
        return;
      }
      const it = items[idx];
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const bx = 64 + col * 244;
      const by = 175 + row * 260;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(bx, by, 224, 240);
      ctx.strokeStyle = '#E6DDD3';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, 224, 240);
      ctx.fillStyle = '#2C2623';
      ctx.font = '800 18px Pretendard, sans-serif';
      ctx.fillText(`${idx + 1}. ${it.name.slice(0, 10)}`, bx + 14, by + 204);
      ctx.fillStyle = '#8C5B44';
      ctx.font = '700 15px Pretendard, sans-serif';
      ctx.fillText(`${it.cat} · ${it.w}mm`, bx + 14, by + 228);

      const im = new Image();
      im.onload = () => {
        ctx.drawImage(im, bx + 42, by + 24, 140, 140);
        drawNext(idx + 1);
      };
      im.onerror = () => drawNext(idx + 1);
      im.src = it.imageUrl || getPhotorealFoamPartDataUrl(it.id) || `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 40">${it.svg}</svg>`)}`;
    };
    drawNext(0);
  };

  // A4 8-up 6×9cm 발포세라믹·틸란드시아·모스 원예 관리 카드(Care Card) PDF 인쇄
  const handlePrintCareCardsPdf = () => {
    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    const cardHtml = `
      <div class="care-card">
        <div class="brand">BLOSSOM TOPPER · CARE CARD</div>
        <div class="title">친환경 발포세라믹 &amp; 원예 관리법</div>
        <ul>
          <li><b>발포세라믹 본체:</b> 다공성 친환경 소재로 물세척은 피하고 부드러운 붓으로 먼지만 털어주세요.</li>
          <li><b>틸란드시아(이오난사):</b> 주 1~2회 미지근한 물에 20분 담근 뒤 거꾸로 말려 통풍 좋은 곳에 두세요.</li>
          <li><b>스칸디아모스(이끼):</b> 절대 물을 주지 마세요! 실내 습도를 머금어 천연 제습 역할을 합니다.</li>
        </ul>
        <div class="foot">@blossom_topper_ · 김포 블라썸 공방</div>
      </div>`;
    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>블라썸 발포세라믹 케어카드 A4 8-up</title>
      <style>
        @page{size:A4;margin:8mm;} body{font-family:'Pretendard','Malgun Gothic',sans-serif;margin:0;color:#2C2623;}
        .grid{display:grid;grid-template-columns:repeat(2, 90mm);gap:6mm;justify-content:center;padding:6mm;}
        .care-card{width:90mm;height:60mm;box-sizing:border-box;border:1px dashed #B8A99A;border-radius:6px;padding:5mm;display:flex;flex-direction:column;justify-content:space-between;background:#FAF7F2;}
        .brand{font-size:8px;font-weight:800;letter-spacing:0.12em;color:#8C5B44;}
        .title{font-size:12px;font-weight:900;margin:2px 0 4px;}
        ul{margin:0;padding-left:14px;font-size:8.6px;line-height:1.45;color:#444;}
        li{margin-bottom:2px;}
        .foot{font-size:8px;font-weight:700;color:#786C65;text-align:right;border-top:1px solid #E6DDD3;padding-top:3px;}
        @media print{.no-print{display:none;}}
      </style></head><body>
      <div class="no-print" style="padding:10px 16px;background:#f4efe9;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;font-weight:800;">A4 8-up 미니 케어카드 (9×6cm × 8장) — 점선 따라 재단해 포장 동봉</span>
        <button onclick="window.print()" style="padding:7px 14px;font-weight:800;cursor:pointer;">A4 PDF 저장 / 인쇄</button>
      </div>
      ${buildPrintWatermarkHtml(commercial)}<div class="grid">${Array.from({ length: 8 }).map(() => cardHtml).join('')}</div></body></html>`);
    win.document.close();
  };

  const ui = {
    bg: isDark ? 'bg-[#151311] text-[#F4EFEA]' : 'bg-[#F8F5F0] text-[#2C2623]',
    panel: isDark ? 'bg-[#1E1B18]' : 'bg-white',
    subPanel: isDark ? 'bg-[#26221E] border-white/10' : 'bg-[#FAF7F2] border-[#E8DFD5]',
    border: isDark ? 'border-white/10' : 'border-[#E6DDD3]',
    muted: isDark ? 'text-[#A69C94]' : 'text-[#766B63]',
    btn: isDark ? 'bg-[#2A2521] hover:bg-[#352F29] border-white/10 text-[#F4EFEA]' : 'bg-white hover:bg-[#F3ECE4] border-[#DFD5CA] text-[#2C2623]',
    btnActive: 'bg-[#8C5B44] text-white border-[#8C5B44]',
    input: isDark ? 'bg-[#151311] border-white/15 text-white' : 'bg-white border-[#D9CFC4] text-[#2C2623]'
  };

  const allPartsList = useMemo(() => [...customParts, ...BUILTIN_FOAM_PARTS], [customParts]);
  const partCats = ['전체', '내 커스텀', '보태니컬', '유리·조명', '자연물', '오브제'];
  const timerStr = `${String(Math.floor(timerSec / 60)).padStart(2, '0')}:${String(timerSec % 60).padStart(2, '0')}`;

  const headerContent = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2.5 w-full">
      <div className="flex items-center justify-between gap-1.5 flex-nowrap min-w-0">
        <div className="flex items-center gap-1.5 flex-nowrap min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-[#8C5B44] text-white font-mono text-[10px] font-black tracking-wider shrink-0">FOAM PRO</span>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={`h-[30px] px-2 rounded-lg border text-[12px] font-extrabold outline-none w-24 xl:w-36 min-w-0 ${ui.input}`} />
          <button type="button" disabled={!undoStack.length} onClick={handleUndo} className={`w-[30px] h-[30px] rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0 ${ui.btn}`}><RotateCcw className="w-3.5 h-3.5" /></button>
          <button type="button" disabled={!redoStack.length} onClick={handleRedo} className={`w-[30px] h-[30px] rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0 ${ui.btn}`}><RotateCw className="w-3.5 h-3.5" /></button>
        </div>
        <div className="flex sm:hidden items-center gap-1 flex-nowrap shrink-0">
          <button type="button" onClick={() => setNightGlowOn((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${nightGlowOn ? 'bg-amber-500 text-slate-950 border-amber-400' : ui.btn}`}>
            <Flame className="w-3.5 h-3.5" /> {nightGlowOn ? 'ON' : '점등'}
          </button>
          <button type="button" onClick={handleExportClientProofPng} className={`h-[28px] px-2 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
            <ShieldCheck className="w-3.5 h-3.5" /> 시안PNG
          </button>
        </div>
      </div>

      <div className={`flex items-center p-0.5 rounded-xl border overflow-x-auto no-sb ${ui.subPanel}`}>
        {[
          { id: 'cad', label: '1. 2D배치' },
          { id: 'diorama', label: '2. 3D실물' },
          { id: 'photo_studio', label: '실사폼' },
          { id: 'section_cad', label: '단면·주입선' },
          { id: 'budget', label: `출강견적(${studentCount}명)` }
        ].map((vm) => (
          <button key={vm.id} type="button" onClick={() => setViewMode(vm.id)} className={`h-[28px] sm:h-[26px] px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${viewMode === vm.id ? ui.btnActive : ui.muted}`}>
            {vm.label}
          </button>
        ))}
      </div>

      <div className="hidden sm:flex items-center gap-1.5 flex-nowrap shrink-0">
        <button type="button" onClick={() => setNightGlowOn((v) => !v)} className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${nightGlowOn ? 'bg-amber-500 text-slate-950 border-amber-400' : ui.btn}`}>
          <Flame className="w-3.5 h-3.5" /> {nightGlowOn ? '캔들 ON' : '야간점등'}
        </button>
        <button type="button" onClick={handleExportClientProofPng} className={`h-[30px] px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
          <ShieldCheck className="w-3.5 h-3.5" /> 시안PNG
        </button>
      </div>
    </div>
  );

  const subBarContent = (
    <div className={`px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-sb ${ui.subPanel}`}>
      <select
        value={paperSpec.id}
        onChange={(e) => {
          const ps = PAPER_SIZE_PRESETS.find((x) => x.id === e.target.value);
          if (ps) { setPaperSpec({ ...ps }); notify(`도면 용지 → ${ps.label} (${ps.w}×${ps.h}mm)`); }
        }}
        className={`h-7 px-2 rounded-lg border text-[10.5px] font-mono font-bold outline-none cursor-pointer shrink-0 ${ui.input}`}
      >
        {PAPER_SIZE_PRESETS.map((ps) => <option key={ps.id} value={ps.id}>{ps.label} ({ps.w}×{ps.h})</option>)}
      </select>
      <span className={`text-[10px] font-mono font-black uppercase shrink-0 mx-1 ${ui.muted}`}>용기</span>
      <button type="button" onClick={() => handleSelectHouseholdMold('blank')} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer ${!hasSelectedBase && !realBaseImg ? ui.btnActive : ui.btn}`}>
        백지
      </button>
      <button type="button" onClick={() => basePhotoUploadRef.current?.click()} className={`h-7 px-2.5 rounded-lg border text-[11px] font-extrabold shrink-0 cursor-pointer inline-flex items-center gap-1 ${realBaseImg ? ui.btnActive : ui.btn}`}>
        <ImagePlus className="w-3 h-3" /> 내 실사 틀
      </button>
      {HOUSEHOLD_MOLD_PRESETS.map((hm) => (
        <button key={hm.id} type="button" onClick={() => handleSelectHouseholdMold(hm.id)} title={hm.desc} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer ${hasSelectedBase && moldSpec.id === hm.id ? ui.btnActive : ui.btn}`}>
          {hm.short}
        </button>
      ))}
    </div>
  );

  const leftPanel = (
    <>
      <div className={`shrink-0 p-2 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'parts', label: `파츠(${allPartsList.length})` },
          { id: 'body', label: '바디·이끼' },
          { id: 'powder', label: '분말·몰드' }
        ].map((tb) => (
          <button key={tb.id} type="button" onClick={() => setLeftTab(tb.id)} className={`h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${leftTab === tb.id ? ui.btnActive : ui.btn}`}>
            {tb.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 no-sb text-[11.5px]">
        {leftTab === 'parts' && (
          <>
            {/* Canva식 사진 업로드 자동 배경제거 버튼 */}
            <div className={`p-2.5 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#8C5B44] dark:text-[#E2A88B] flex items-center gap-1">
                <Scissors className="w-3.5 h-3.5" /> 커스텀 파츠 배경 제거 업로드
              </div>
              <p className={`text-[10px] leading-snug ${ui.muted}`}>
                PNG/JPG 사진을 올리면 배경을 자동 제거해 순수 파츠만 내 보관함에 등록합니다.
              </p>
              <button type="button" onClick={() => partUploadRef.current?.click()} className={`w-full h-8 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                <ImagePlus className="w-3.5 h-3.5" /> + 사진 누끼 파츠 추가
              </button>
            </div>

            {/* 원클릭 실사 디오라마 추천 구도 3종 */}
            <div className={`p-2 rounded-xl border space-y-1.5 ${ui.subPanel}`}>
              <div className="text-[10px] font-mono font-bold uppercase text-[#8C5B44] dark:text-[#E2A88B]">원클릭 실사 디오라마 구도</div>
              <div className="grid grid-cols-3 gap-1">
                {FOAM_DIORAMA_PRESETS.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    title={pr.desc}
                    onClick={() => {
                      setHasSelectedBase(true);
                      const loaded = pr.parts.map((pt, idx) => {
                        const meta = BUILTIN_FOAM_PARTS.find((b) => b.id === pt.sourceId) || {};
                        return {
                          id: uid(`pr${idx}`),
                          sourceId: pt.sourceId,
                          kind: 'builtin',
                          name: pt.name,
                          imageUrl: '',
                          svg: meta.svg || '',
                          isLight: Boolean(pt.isLight || meta.isLight),
                          x: pt.x,
                          y: pt.y,
                          w: pt.w,
                          h: pt.h,
                          rot: pt.rot || 0,
                          flipX: false,
                          embedPct: 8,
                          cost: pt.cost || meta.cost || 0
                        };
                      });
                      commitParts(loaded, true);
                      setSelectedPlacedId(loaded[0]?.id || null);
                      if (viewMode === 'section_cad' || viewMode === 'budget') setViewMode('cad');
                      notify(`[${pr.label}] 실사 디오라마 구도(${loaded.length}개 소품) 배치 완료!`);
                    }}
                    className={`h-7 px-1.5 rounded-lg border text-[10px] font-extrabold truncate cursor-pointer ${ui.btn}`}
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {partCats.map((c) => (
                <button key={c} type="button" onClick={() => setPartCatFilter(c)} className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${partCatFilter === c ? ui.btnActive : ui.btn}`}>
                  {c}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {allPartsList.filter((it) => partCatFilter === '전체' || it.cat === partCatFilter).map((it) => (
                <div
                  key={it.id}
                  draggable
                  onDragStart={(e) => { e.dataTransfer.setData('text/blossom-part-id', it.id); if (viewMode === 'section_cad' || viewMode === 'budget') setViewMode('cad'); }}
                  title="클릭하거나 캔버스로 드래그해 배치하세요"
                  className={`relative group rounded-xl border p-2 flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing hover:border-[#8C5B44] transition-colors ${ui.subPanel}`}
                >
                  <button type="button" onClick={() => { if (viewMode === 'section_cad' || viewMode === 'budget') setViewMode('cad'); handleDropPartToStage(it); }} className="w-full flex flex-col items-center gap-1 cursor-pointer">
                    {it.imageUrl ? (
                      <img src={it.imageUrl} alt={it.name} className="w-12 h-12 object-contain drop-shadow-sm" />
                    ) : (
                      <img src={getPhotorealFoamPartDataUrl(it.id)} alt={it.name} className="w-12 h-12 object-contain drop-shadow-sm" />
                    )}
                    <span className="text-[10.5px] font-bold truncate w-full text-center">{it.name}</span>
                    <span className={`text-[9px] font-mono ${ui.muted}`}>{it.w}mm · {Number(it.cost || 0).toLocaleString()}원</span>
                  </button>
                  {it.imageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = customParts.filter((x) => x.id !== it.id);
                        setCustomParts(next);
                        safeStorage.save(CUSTOM_FOAM_PARTS_KEY, next);
                      }}
                      title="커스텀 파츠 삭제"
                      className="absolute top-1 right-1 opacity-70 hover:opacity-100 text-rose-500 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {leftTab === 'body' && (
          <>
            <div className="space-y-1.5">
              <span className={`text-[10px] font-mono font-bold uppercase ${ui.muted}`}>5대 발포세라믹 바디 질감</span>
              {CERAMIC_BODIES.map((b) => (
                <button key={b.id} type="button" onClick={() => setBodyId(b.id)} className={`w-full p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${bodyId === b.id ? 'border-[#8C5B44] ring-1 ring-[#8C5B44]' : ''} ${ui.subPanel}`}>
                  <span className="w-8 h-8 rounded-lg border border-black/20 shrink-0" style={{ background: `radial-gradient(circle at 30% 30%, ${b.mid}, ${b.base}, ${b.dark})` }} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-extrabold truncate">{b.name}</div>
                    <div className={`text-[9.5px] truncate ${ui.muted}`}>{b.desc}</div>
                  </div>
                </button>
              ))}
            </div>

            <div className={`p-2.5 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <label className="block space-y-0.5 text-[10.5px]">
                <div className="flex justify-between"><span>화산석 기공(Pore) 밀도</span><b className="font-mono">{poreDensity}%</b></div>
                <input type="range" min={20} max={100} value={poreDensity} onChange={(e) => setPoreDensity(Number(e.target.value))} className="w-full" />
              </label>
            </div>

            {/* 스칸디아모스 이끼 브러시 & 젤 물길 & 포장 */}
            <div className={`p-3 rounded-xl border space-y-2.5 ${ui.subPanel}`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-emerald-700 dark:text-emerald-400">스칸디아모스 이끼 브러시</span>
                <button type="button" onClick={() => { setMossBrushOn((v) => { const nx = !v; if (nx && viewMode === 'diorama') setViewMode('cad'); return nx; }); }} className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${mossBrushOn ? 'bg-emerald-600 text-white' : ui.btn}`}>
                  {mossBrushOn ? '찍기 ON' : 'OFF'}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {MOSS_COLORS.map((mc) => (
                  <button key={mc.id} type="button" onClick={() => { setActiveMossColor(mc.id); setMossBrushOn(true); }} className={`p-1 rounded-lg border flex flex-col items-center gap-0.5 cursor-pointer ${activeMossColor === mc.id ? 'border-emerald-600 ring-1 ring-emerald-500' : ui.border}`}>
                    <span className="w-5 h-5 rounded-full" style={{ backgroundColor: mc.hex }} />
                    <span className="text-[9px] font-bold">{mc.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
              {mossClusters.length > 0 && (
                <button type="button" onClick={() => setMossClusters([])} className="text-[10px] text-rose-500 font-bold underline cursor-pointer">배치된 이끼 모두 지우기 ({mossClusters.length}개)</button>
              )}

              <div className={`pt-2 border-t space-y-1.5 ${ui.border}`}>
                <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer">
                  <span>투명 젤(Gel) 계곡·물길 레이어</span>
                  <input type="checkbox" checked={gelStreamOn} onChange={(e) => setGelStreamOn(e.target.checked)} />
                </label>
                {gelStreamOn && (
                  <div className="flex items-center gap-1.5">
                    {['#38BDF8', '#2DD4BF', '#60A5FA', '#A5F3FC'].map((gc) => (
                      <button key={gc} type="button" onClick={() => setGelColor(gc)} className={`w-6 h-6 rounded-full border cursor-pointer ${gelColor === gc ? 'ring-2 ring-[#8C5B44]' : 'border-black/20'}`} style={{ backgroundColor: gc }} />
                    ))}
                  </div>
                )}
                <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer">
                  <span>에코 도시락 박스 포장 뷰</span>
                  <input type="checkbox" checked={lunchboxWrapOn} onChange={(e) => setLunchboxWrapOn(e.target.checked)} />
                </label>
              </div>
            </div>
          </>
        )}

        {leftTab === 'powder' && (
          <>
            {/* 커스텀 분말 브랜드 선택 + 신규 저장 */}
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <span className="font-extrabold text-[#8C5B44] dark:text-[#E2A88B] block">내 브랜드 분말 배합비 · 팽창률</span>
              <select value={selectedBrandId} onChange={(e) => setSelectedBrandId(e.target.value)} className={`w-full h-8 px-2 rounded-lg border text-[11px] font-bold ${ui.input}`}>
                {allBrands.map((b) => <option key={b.id} value={b.id}>{b.name} (+{b.expandPct}%)</option>)}
              </select>
              {activeBrand.custom && (
                <button
                  type="button"
                  onClick={() => {
                    const next = customBrands.filter((x) => x.id !== activeBrand.id);
                    setCustomBrands(next);
                    saveCustomPowderBrands(next);
                    setSelectedBrandId(DEFAULT_FOAM_POWDER_BRANDS[0].id);
                  }}
                  className="text-[10px] text-rose-500 font-bold underline cursor-pointer"
                >
                  현재 커스텀 브랜드 삭제
                </button>
              )}

              <div className={`pt-2 border-t space-y-1.5 ${ui.border}`}>
                <span className={`text-[10px] font-bold ${ui.muted}`}>+ 우리 공방 브랜드 기본값 커스텀 저장</span>
                <input type="text" value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)} placeholder="브랜드명 (예: A사 화이트분말)" className={`w-full h-[30px] px-2 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <label className="space-y-0.5"><span className={ui.muted}>물 비율 (분말100당 g)</span><input type="number" value={newBrandWaterRatio} onChange={(e) => setNewBrandWaterRatio(Number(e.target.value))} className={`w-full h-7 px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                  <label className="space-y-0.5"><span className={ui.muted}>발포 팽창률 (+%)</span><input type="number" value={newBrandExpand} onChange={(e) => setNewBrandExpand(Number(e.target.value))} className={`w-full h-7 px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                  <label className="space-y-0.5"><span className={ui.muted}>탈형 시간 (분)</span><input type="number" value={newBrandDemold} onChange={(e) => setNewBrandDemold(Number(e.target.value))} className={`w-full h-7 px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                  <label className="space-y-0.5"><span className={ui.muted}>1kg 단가 (원)</span><input type="number" step={500} value={newBrandCostKg} onChange={(e) => setNewBrandCostKg(Number(e.target.value))} className={`w-full h-7 px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                </div>
                <button type="button" onClick={handleSaveCustomBrand} className={`w-full h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnActive}`}>
                  브랜드 배합값 커스텀 저장
                </button>
              </div>
            </div>

            {/* 실측 몰드·용기 치수 입력 + 공용 몰드함 저장 */}
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <span className="font-extrabold block">실측 용기·몰드 치수 (mm) → g 자동 역산</span>
              <select value={moldSpec.shape} onChange={(e) => setMoldSpec((p) => ({ ...p, shape: e.target.value }))} className={`w-full h-[30px] px-2 rounded-lg border text-[10.5px] font-bold ${ui.input}`}>
                <option value="oval">오벌 트레이형</option>
                <option value="frustum">종이컵·크라프트볼 (상/하 지름)</option>
                <option value="cylinder">원통형 화분·연탄</option>
                <option value="rect">사각·에코 도시락 용기</option>
                <option value="ring">도넛 링형</option>
              </select>
              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                <label className="space-y-0.5"><span className={ui.muted}>{moldSpec.shape === 'frustum' ? '상단지름' : '가로/Ø'}</span><input type="number" value={moldSpec.shape === 'frustum' ? moldSpec.topDiaMm : moldSpec.w} onChange={(e) => setMoldSpec((p) => ({ ...p, w: Number(e.target.value), topDiaMm: Number(e.target.value) }))} className={`w-full h-7 px-1.5 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>{moldSpec.shape === 'frustum' ? '하단지름' : '세로'}</span><input type="number" value={moldSpec.shape === 'frustum' ? moldSpec.botDiaMm : moldSpec.h} onChange={(e) => setMoldSpec((p) => ({ ...p, h: Number(e.target.value), botDiaMm: Number(e.target.value) }))} className={`w-full h-7 px-1.5 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>높이(mm)</span><input type="number" value={moldSpec.depthMm} onChange={(e) => setMoldSpec((p) => ({ ...p, depthMm: Number(e.target.value) }))} className={`w-full h-7 px-1.5 rounded-lg border font-mono ${ui.input}`} /></label>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <label className="space-y-0.5"><span className={ui.muted}>코어(유리컵/구멍) Ø</span><input type="number" value={moldSpec.coreDiaMm || 0} onChange={(e) => setMoldSpec((p) => ({ ...p, coreDiaMm: Number(e.target.value), coreType: Number(e.target.value) > 0 ? (p.coreType === 'none' ? 'glass_cup' : p.coreType) : 'none' }))} className={`w-full h-7 px-1.5 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>코어 매립 깊이(mm)</span><input type="number" value={moldSpec.coreDepthMm || 0} onChange={(e) => setMoldSpec((p) => ({ ...p, coreDepthMm: Number(e.target.value) }))} className={`w-full h-7 px-1.5 rounded-lg border font-mono ${ui.input}`} /></label>
              </div>
              <label className="block space-y-0.5 text-[10px]">
                <span className={ui.muted}>또는 실측 물무게 직접 입력 (g, 0이면 치수 자동계산)</span>
                <input type="number" min={0} value={waterOverrideG} onChange={(e) => setWaterOverrideG(Number(e.target.value))} className={`w-full h-7 px-2 rounded-lg border font-mono ${ui.input}`} />
              </label>

              <div className="flex gap-1.5 pt-1">
                <input type="text" value={saveMoldName} onChange={(e) => setSaveMoldName(e.target.value)} placeholder="공용 몰드함 저장명..." className={`flex-1 h-7 px-2 rounded-lg border text-[10.5px] outline-none ${ui.input}`} />
                <button type="button" onClick={handleSaveToSharedMoldVault} className={`px-2.5 h-7 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${ui.btnActive}`}>저장</button>
              </div>

              {sharedMolds.length > 0 && (
                <div className={`pt-2 border-t space-y-1 ${ui.border}`}>
                  <span className={`text-[9.5px] font-mono ${ui.muted}`}>공용 몰드함 (제스모나이트·발포 공유 {sharedMolds.length}개)</span>
                  {sharedMolds.slice(0, 6).map((sm) => (
                    <button key={sm.id} type="button" onClick={() => { setHasSelectedBase(true); setMoldSpec((p) => ({ ...p, ...sm })); setWaterOverrideG(sm.waterWeightG || 0); notify(`[${sm.name}] 몰드 불러옴`); }} className={`w-full px-2 py-1.5 rounded-lg border text-left text-[10.5px] font-bold flex justify-between cursor-pointer ${ui.btn}`}>
                      <span className="truncate">{sm.name}</span>
                      <span className="font-mono opacity-70 shrink-0">{sm.waterWeightG}g</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );

  const rightPanel = (
    <>
      <div className={`shrink-0 p-2 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'placed', label: `배치(${placedParts.length})` },
          { id: 'mix', label: '배합·안전' },
          { id: 'export', label: '카드·출력' }
        ].map((tb) => (
          <button key={tb.id} type="button" onClick={() => setRightTab(tb.id)} className={`h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${rightTab === tb.id ? ui.btnActive : ui.btn}`}>
            {tb.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 no-sb text-[11.5px]">
        {rightTab === 'placed' && (
          <>
            {selectedPlaced ? (
              <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-extrabold text-[#8C5B44] dark:text-[#E2A88B] truncate">{selectedPlaced.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => handleShiftPlacedZ(1)} title="앞으로" className={`w-[26px] h-[26px] rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`}><ArrowUp className="w-3 h-3" /></button>
                    <button type="button" onClick={() => handleShiftPlacedZ(-1)} title="뒤로" className={`w-[26px] h-[26px] rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`}><ArrowDown className="w-3 h-3" /></button>
                    <button type="button" onClick={() => updateSelectedPlaced({ flipX: !selectedPlaced.flipX })} title="좌우 반전" className={`w-[26px] h-[26px] rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`}><FlipHorizontal2 className="w-3 h-3" /></button>
                    <button type="button" onClick={() => { commitParts((prev) => prev.filter((p) => p.id !== selectedPlaced.id), true); setSelectedPlacedId(null); }} className="w-[26px] h-[26px] rounded-md border border-rose-500/30 text-rose-500 flex items-center justify-center cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <label className="space-y-0.5"><span className={ui.muted}>크기 (mm)</span><input type="number" min={10} max={120} value={selectedPlaced.w} onChange={(e) => { const v = Number(e.target.value); updateSelectedPlaced({ w: v, h: Math.round(v * (selectedPlaced.h / Math.max(1, selectedPlaced.w))) }); }} className={`w-full h-7 px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                  <label className="space-y-0.5"><span className={ui.muted}>매입 단가 (원)</span><input type="number" step={100} value={selectedPlaced.cost || 0} onChange={(e) => updateSelectedPlaced({ cost: Number(e.target.value) })} className={`w-full h-7 px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                </div>
                <label className="block space-y-0.5 text-[10px]">
                  <div className="flex justify-between"><span>회전 각도</span><b className="font-mono">{selectedPlaced.rot || 0}°</b></div>
                  <input type="range" min={-45} max={45} value={selectedPlaced.rot || 0} onChange={(e) => updateSelectedPlaced({ rot: Number(e.target.value) })} className="w-full" />
                </label>
                <label className="block space-y-0.5 text-[10px]">
                  <div className="flex justify-between"><span>반죽 매립 깊이 (자연스러운 묻힘)</span><b className="font-mono">{selectedPlaced.embedPct || 0}%</b></div>
                  <input type="range" min={0} max={35} value={selectedPlaced.embedPct || 0} onChange={(e) => updateSelectedPlaced({ embedPct: Number(e.target.value) })} className="w-full" />
                </label>
              </div>
            ) : (
              <div className={`p-3 rounded-xl border text-center text-[11px] ${ui.subPanel} ${ui.muted}`}>캔버스 위 파츠를 탭하거나 좌측 파츠함에서 추가하세요.</div>
            )}

            <div className="space-y-1">
              <span className={`text-[10px] font-mono font-bold uppercase ${ui.muted}`}>배치된 파츠 리스트 ({placedParts.length}개 · {budgetCalc.partsUnitCost.toLocaleString()}원)</span>
              {placedParts.map((p) => (
                <button key={p.id} type="button" onClick={() => setSelectedPlacedId(p.id)} className={`w-full px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-bold flex items-center justify-between cursor-pointer ${selectedPlaced?.id === p.id ? ui.btnActive : ui.btn}`}>
                  <span className="truncate">{p.name}</span>
                  <span className="font-mono text-[10px] opacity-80 shrink-0">{Number(p.cost || 0).toLocaleString()}원</span>
                </button>
              ))}
            </div>
          </>
        )}

        {rightTab === 'mix' && (
          <>
            <div className={`p-3 rounded-xl border space-y-1.5 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#8C5B44] dark:text-[#E2A88B]">{activeBrand.name}</div>
              <div className="flex justify-between font-mono text-[10.5px]"><span>순수 부피 (코어 차감)</span><b>{recipe.effectiveVolCm3} cm³</b></div>
              <div className="flex justify-between font-mono text-[11.5px] text-[#8C5B44] dark:text-[#E2A88B]"><span>발포 파우더 (100)</span><b>{recipe.powderG} g</b></div>
              <div className="flex justify-between font-mono text-[11.5px]"><span>정제수 / 물 ({recipe.waterRatio})</span><b>{recipe.waterG} g</b></div>
              <div className={`pt-1.5 border-t flex justify-between font-mono text-[10.5px] ${ui.border}`}>
                <span>안전 주입선 (+{recipe.expandPct}% 대비)</span>
                <b className="text-rose-600 dark:text-rose-400">바닥 {recipe.safeFillHeightMm}mm ({recipe.safeFillPct}%)</b>
              </div>
              <div className="flex justify-between font-mono text-[10.5px] text-amber-700 dark:text-amber-300">
                <span>권장 배합 수온</span>
                <b>35~40°C 미온수 (찬물 시 발포 저하)</b>
              </div>
            </div>

            {safetyWarnings.map((w, i) => (
              <div key={i} className={`p-2.5 rounded-xl border text-[10.5px] font-bold leading-snug ${w.level === 'error' ? 'bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-300' : 'bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-300'}`}>
                {w.text}
              </div>
            ))}

            {/* 현장 교반 / 탈형 카운트다운 타이머 */}
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#8C5B44]" /> 발포 · 탈형 타이머</div>
              <div className="text-center font-mono text-[24px] font-black">{timerStr}</div>
              <div className="grid grid-cols-3 gap-1">
                {[{ s: 60, l: '교반 1분' }, { s: 300, l: '발포 5분' }, { s: (activeBrand.demoldMin || 30) * 60, l: `탈형 ${activeBrand.demoldMin || 30}분` }].map((t) => (
                  <button key={t.l} type="button" onClick={() => { setTimerRunning(false); setTimerSec(t.s); }} className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${ui.btn}`}>{t.l}</button>
                ))}
              </div>
              <button type="button" onClick={() => setTimerRunning((v) => !v)} className={`w-full h-8 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnActive}`}>
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {timerRunning ? '일시정지' : '타이머 시작'}
              </button>
            </div>
          </>
        )}

        {rightTab === 'export' && (
          <div className="space-y-2.5">
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#8C5B44] dark:text-[#E2A88B]">공방 실전 마케팅 · 출강 출력</div>
              <button type="button" onClick={handleExportClientProofPng} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold cursor-pointer ${ui.btnActive}`}>
                커스텀 시안 확인서 PNG 저장
              </button>
              <button type="button" onClick={handleExportPartsMenuPng} className={`w-full h-[34px] rounded-xl border text-[11px] font-extrabold cursor-pointer ${ui.btn}`}>
                선택 가능 파츠 메뉴판 PNG 저장
              </button>
              <button type="button" onClick={handlePrintCareCardsPdf} className={`w-full h-[34px] rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <Printer className="w-3.5 h-3.5 text-[#8C5B44]" /> 원예·발포 케어카드 A4 8-up PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  sendStudioToBusinessOS({
                    craftKey: 'foaming_ceramic',
                    craftLabel: '발포세라믹',
                    title,
                    widthMm: moldSpec.w,
                    heightMm: moldSpec.h,
                    materialCost: budgetCalc.unitTotalCost,
                    sellPrice: targetBudgetPerPerson,
                    bomSummary: `파우더 ${recipe.powderG}g : 물 ${recipe.waterG}g · 안전주입 ${recipe.safeFillHeightMm}mm · 파츠 ${placedParts.length}개`
                  });
                  notify('경영OS(원가·견적·CRM·인스타/블로그)로 발포세라믹 스펙을 전송했습니다!');
                }}
                className="w-full h-[34px] rounded-xl bg-[#0F766E] text-white text-[11px] font-black cursor-pointer"
              >
                경영OS · 인스타/블로그/견적 연동
              </button>
            </div>
            <div className={`p-3 rounded-xl border text-[10.5px] leading-relaxed space-y-1 ${ui.subPanel}`}>
              <div className="font-extrabold">얼룩 없는 발포세라믹 마감 팁</div>
              <p className={ui.muted}>• 24시간 완전 건조 후 무광 수성 코팅제를 붓으로 얇게 도포하면 가루날림과 얼룩을 완벽히 방지합니다.</p>
              <p className={ui.muted}>• 파츠 부착은 실리콘 글루건 또는 다용도 투명 접착제(E6000) 사용 시 다공성 표면에도 강하게 고정됩니다.</p>
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <>
      <input ref={basePhotoUploadRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleBaseFormFileSelect(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={partUploadRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handlePartFileSelect(e.target.files?.[0]); e.target.value = ''; }} />

      <AdaptiveStudioFrame
        containerRef={containerRef}
        mode={mode}
        isDark={isDark}
        accentColor="#8C5B44"
        bgClass={ui.bg}
        panelClass={ui.panel}
        borderClass={ui.border}
        btnClass={ui.btn}
        btnActiveClass={ui.btnActive}
        headerContent={headerContent}
        subBarContent={subBarContent}
        leftTitle="파츠 · 바디 · 분말"
        rightTitle="배치 · 배합 · 카드"
        leftPanel={leftPanel}
        rightPanel={rightPanel}
        mobileSheetActions={[
          { id: 'cutout', label: '누끼추가', icon: Scissors, onClick: () => partUploadRef.current?.click() },
          { id: 'care', label: '케어카드', icon: Printer, onClick: handlePrintCareCardsPdf }
        ]}
      >
        {/* 뷰포트 보조 바 */}
        <div className={`shrink-0 px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.panel} ${ui.border}`}>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono font-bold text-[#8C5B44] dark:text-[#E2A88B]">파우더 {recipe.powderG}g : 물 {recipe.waterG}g</span>
            <span className={`font-mono text-[10.5px] ${ui.muted}`}>안전주입 {recipe.safeFillHeightMm}mm ({recipe.safeFillPct}%)</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => { setMossBrushOn((v) => { const nx = !v; if (nx && viewMode === 'diorama') setViewMode('cad'); return nx; }); }} className={`h-[26px] px-2.5 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${mossBrushOn ? 'bg-emerald-600 text-white border-emerald-600' : ui.btn}`}>
              {mossBrushOn ? '이끼 톡톡 모드 ON' : '+ 이끼 찍기'}
            </button>
            <button type="button" onClick={() => basePhotoUploadRef.current?.click()} className={`h-[26px] px-2.5 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
              <ImagePlus className="w-3 h-3" /> 내 틀(종이컵·캔) 업로드
            </button>
            {realBaseImg && (
              <>
                <button type="button" onClick={() => { setMoveBaseMode((v) => !v); setMossBrushOn(false); }} className={`h-[26px] px-2 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${moveBaseMode ? 'bg-amber-500 text-slate-950 border-amber-500' : ui.btn}`}>
                  {moveBaseMode ? '틀 이동 ON' : '틀 이동'}
                </button>
                <input type="range" min={50} max={150} value={realBaseScalePct} onChange={(e) => setRealBaseScalePct(Number(e.target.value))} className="w-16" title="실사 틀 크기 조절" />
              </>
            )}
            <button type="button" onClick={() => partUploadRef.current?.click()} className={`h-[26px] px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
              <Scissors className="w-3 h-3" /> 누끼 파츠
            </button>
          </div>
        </div>

        {/* 중앙 메인 뷰포트 */}
        <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-center justify-center">
          {viewMode === 'diorama' && (
            <div className="w-full h-full relative rounded-2xl border overflow-hidden shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E6DDD3' }}>
              <div ref={threeHostRef} onDragOver={(e) => e.preventDefault()} onDrop={handleStageDropPart} className="w-full h-full cursor-grab active:cursor-grabbing" />
              {threeStatus === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/35 text-white text-[12px] font-bold">
                  WebGL 3D 발포세라믹 디오라마 로딩 중...
                </div>
              )}
              <div className="absolute top-2.5 left-2.5 pointer-events-none">
                <span className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold backdrop-blur-sm ${ui.panel} ${ui.border}`}>
                  WebGL 3D · 파츠 클릭 드래그 이동 / 빈 곳 드래그 360° 회전
                </span>
              </div>
              <button type="button" onClick={() => setAutoRotate3D((v) => !v)} className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full border text-[10px] font-extrabold cursor-pointer ${autoRotate3D ? ui.btnActive : ui.panel}`}>
                360°
              </button>
            </div>
          )}

          {viewMode === 'photo_studio' && (
            realBaseImg ? (
              <div className="w-full h-full flex flex-col items-center justify-center relative">
                <ZoomableCanvasViewport isDark={isDark} accentColor="#8C5B44">
                  <canvas
                    ref={stageCanvasRef}
                    onPointerDown={handleStagePointerDown}
                    onPointerMove={handleStagePointerMove}
                    onPointerUp={handleStagePointerUp}
                    onPointerCancel={handleStagePointerUp}
                    onPointerLeave={handleStagePointerUp}
                    className={`w-full max-w-[1240px] max-h-full aspect-[720/560] rounded-2xl border shadow-sm touch-none ${mossBrushOn ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
                    style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E6DDD3' }}
                  />
                </ZoomableCanvasViewport>
                <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold backdrop-blur-sm ${ui.panel} ${ui.border}`}>
                    실사 세라믹 기본 폼 · 파츠 자유 튜닝 (드래그/크기/매립/이끼)
                  </span>
                </div>
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <input type="range" min={60} max={135} value={realBaseScalePct} onChange={(e) => setRealBaseScalePct(Number(e.target.value))} className="w-20" title="기본 폼 사진 크기" />
                  <button type="button" onClick={() => basePhotoUploadRef.current?.click()} className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${ui.panel}`}>폼 교체</button>
                </div>
              </div>
            ) : (
              <div className={`max-w-md w-full p-6 rounded-3xl border text-center space-y-3 ${ui.panel} ${ui.border}`}>
                <div className="text-[15px] font-extrabold text-[#8C5B44] dark:text-[#E2A88B]">실사 발포세라믹 기본 폼 사진 업로드</div>
                <p className={`text-[11.5px] leading-relaxed ${ui.muted}`}>
                  공방에서 실제로 만든 세라믹 화분·트레이 사진을 올리면 배경을 스마트 삭제하고, 그 위에서 임의의 파츠·이끼·캔들을 실사 그대로 튜닝할 수 있습니다.
                </p>
                <button type="button" onClick={() => basePhotoUploadRef.current?.click()} className={`h-10 px-5 rounded-xl text-[12px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                  <ImagePlus className="w-4 h-4" /> 실사 세라믹 폼 사진 선택 (스마트 배경 삭제)
                </button>
              </div>
            )
          )}

          {viewMode === 'cad' && (
            <div className="w-full h-full flex flex-col items-center justify-center relative">
              <ZoomableCanvasViewport isDark={isDark} accentColor="#8C5B44">
                <canvas
                  ref={stageCanvasRef}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleStageDropPart}
                  onPointerDown={handleStagePointerDown}
                  onPointerMove={handleStagePointerMove}
                  onPointerUp={handleStagePointerUp}
                  onPointerCancel={handleStagePointerUp}
                  onPointerLeave={handleStagePointerUp}
                  className={`w-full max-w-[1240px] max-h-full aspect-[720/560] rounded-2xl border shadow-sm touch-none ${mossBrushOn ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
                  style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E6DDD3' }}
                />
              </ZoomableCanvasViewport>
              {mossBrushOn && (
                <div className="absolute top-2.5 left-2.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-[10.5px] font-extrabold shadow pointer-events-none">
                  발포세라믹 위를 탭/클릭해 스칸디아모스 이끼를 심어보세요 (3D 즉시 반영)
                </div>
              )}
            </div>
          )}

          {viewMode === 'section_cad' && (
            /* 단면 안전주입선 CAD ("망했어요" 넘침·코어 부력 방지) */
            <div className="w-full max-w-[680px] space-y-3">
              <div className={`p-4 rounded-2xl border space-y-3 ${ui.panel} ${ui.border}`}>
                <div className="font-extrabold text-[14px]">발포세라믹 용기 단면 &amp; 안전 주입선 CAD</div>
                <svg viewBox="0 0 360 175" className="w-full rounded-xl border bg-[#FAF8F5]">
                  {/* 외곽 생활 용기 */}
                  <polygon points="64,26 296,26 276,144 84,144" fill="none" stroke="#475569" strokeWidth="2.2" />
                  {/* 발포 후 예상 도달 높이 (100%) */}
                  <polygon points="67,38 293,38 276,144 84,144" fill="rgba(140, 91, 68, 0.16)" stroke="#8C5B44" strokeWidth="1" strokeDasharray="4 2" />
                  {/* 실제 반죽 안전 주입선 */}
                  <polygon points={`71,${144 - recipe.safeFillPct * 1.04} 289,${144 - recipe.safeFillPct * 1.04} 276,144 84,144`} fill="rgba(140, 91, 68, 0.42)" />
                  <line x1="46" y1={144 - recipe.safeFillPct * 1.04} x2="314" y2={144 - recipe.safeFillPct * 1.04} stroke="#DC2626" strokeWidth="1.6" strokeDasharray="4 2" />
                  <text x="180" y={138 - recipe.safeFillPct * 1.04} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#DC2626">
                    안전 주입선: 바닥에서 {recipe.safeFillHeightMm}mm ({recipe.safeFillPct}%)까지만 부으세요!
                  </text>
                  {/* 내부 압착 코어 (유리컵/화분구멍) */}
                  {moldSpec.coreType !== 'none' && moldSpec.coreDiaMm > 0 && (
                    <g>
                      <rect x="142" y="34" width="76" height="62" rx="4" fill="rgba(186,230,253,0.65)" stroke="#0284C7" strokeWidth="1.5" />
                      <text x="180" y="64" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#0369A1">코어 Ø{moldSpec.coreDiaMm}mm</text>
                      <text x="180" y="76" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#0369A1">(내부 무게추 필수)</text>
                    </g>
                  )}
                  <text x="180" y="162" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#334155">
                    총 부피 {volInfo.grossCm3}cm³ - 코어 {volInfo.coreCm3}cm³ = 순부피 {volInfo.netCm3}cm³ → 파우더 {recipe.powderG}g : 물 {recipe.waterG}g
                  </text>
                </svg>
              </div>
            </div>
          )}

          {viewMode === 'budget' && (
            /* 예산 맞춤형 단체 출강 견적기 */
            <div className="w-full max-w-[680px] space-y-3">
              <div className={`p-4 rounded-2xl border space-y-3 ${ui.panel} ${ui.border}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[14px] font-extrabold flex items-center gap-1.5"><Users className="w-4 h-4 text-[#8C5B44]" /> 예산 맞춤형 발포세라믹 출강 견적기</div>
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${budgetCalc.marginPerPerson >= 8000 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'}`}>
                    마진율 {budgetCalc.marginRate}% (1인 +{budgetCalc.marginPerPerson.toLocaleString()}원)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                  <label className="space-y-1">
                    <span className={`font-bold ${ui.muted}`}>수강 인원 ({studentCount}명)</span>
                    <input type="range" min={1} max={60} value={studentCount} onChange={(e) => setStudentCount(Number(e.target.value))} className="w-full" />
                  </label>
                  <label className="space-y-1">
                    <span className={`font-bold ${ui.muted}`}>1인 목표 수강료 (원)</span>
                    <input type="number" step={1000} value={targetBudgetPerPerson} onChange={(e) => setTargetBudgetPerPerson(Number(e.target.value))} className={`w-full h-8 px-2.5 rounded-lg border font-mono ${ui.input}`} />
                  </label>
                  <label className="space-y-1">
                    <span className={`font-bold ${ui.muted}`}>이끼·포장·코팅제 (1인)</span>
                    <input type="number" step={100} value={subMaterialCost} onChange={(e) => setSubMaterialCost(Number(e.target.value))} className={`w-full h-8 px-2.5 rounded-lg border font-mono ${ui.input}`} />
                  </label>
                </div>

                <div className={`p-3 rounded-xl border grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono ${ui.subPanel}`}>
                  <div><div className={`text-[10px] font-sans ${ui.muted}`}>총 분말 소요</div><b className="text-[14px]">{budgetCalc.totalPowderKg} kg</b></div>
                  <div><div className={`text-[10px] font-sans ${ui.muted}`}>1인 파츠 원가</div><b className="text-[14px]">{budgetCalc.partsUnitCost.toLocaleString()}원</b></div>
                  <div><div className={`text-[10px] font-sans ${ui.muted}`}>1인 총 재료비</div><b className="text-[14px]">{budgetCalc.unitTotalCost.toLocaleString()}원</b></div>
                  <div><div className={`text-[10px] font-sans ${ui.muted}`}>예상 총 매출</div><b className="text-[14px] text-[#8C5B44] dark:text-[#E2A88B]">{(targetBudgetPerPerson * budgetCalc.n).toLocaleString()}원</b></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </AdaptiveStudioFrame>

      {/* =====================================================================
          Canva식 사진 자동 배경제거(누끼) & 수동 지우개 보정 모달
      ===================================================================== */}
      {cutoutOpen && (
        <div className="fixed inset-0 z-[540] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4" onClick={() => setCutoutOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-xl rounded-3xl border p-4 sm:p-5 space-y-3.5 shadow-2xl max-h-[92dvh] overflow-y-auto ${ui.panel} ${ui.border}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-extrabold flex items-center gap-1.5 text-[#8C5B44] dark:text-[#E2A88B]">
                  <Scissors className="w-4 h-4" /> {cutoutTargetMode === 'base_form' ? '실사 세라믹 기본 폼 스마트 배경 삭제' : '커스텀 파츠 스마트 배경 삭제 (누끼 스튜디오)'}
                </h3>
                <p className={`text-[11px] ${ui.muted}`}>배경을 자동 제거한 뒤 남은 부분만 지우개로 톡톡 다듬어 파츠함에 저장하세요.</p>
              </div>
              <button type="button" onClick={() => setCutoutOpen(false)} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="flex flex-col items-center justify-center p-3 rounded-2xl border overflow-hidden" style={{ background: 'repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%) 50% / 14px 14px' }}>
              <canvas
                ref={cutoutCanvasRef}
                onPointerDown={(e) => { cutoutErasingRef.current = true; handleCutoutCanvasErase(e); }}
                onPointerMove={(e) => { if (cutoutErasingRef.current) handleCutoutCanvasErase(e); }}
                onPointerUp={() => { cutoutErasingRef.current = false; }}
                onPointerCancel={() => { cutoutErasingRef.current = false; }}
                className={`max-h-[240px] max-w-full touch-none ${cutoutEraserOn ? 'cursor-crosshair' : ''}`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
              <label className="space-y-1">
                <div className="flex justify-between font-bold"><span>배경 제거 강도 (허용치)</span><b className="font-mono">{cutoutTolerance}</b></div>
                <input type="range" min={8} max={90} value={cutoutTolerance} onChange={(e) => setCutoutTolerance(Number(e.target.value))} className="w-full" />
              </label>
              <div className="flex items-end gap-2">
                <button type="button" onClick={() => setCutoutEraserOn((v) => !v)} className={`flex-1 h-8 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${cutoutEraserOn ? 'bg-rose-600 text-white border-rose-600' : ui.btn}`}>
                  <Eraser className="w-3.5 h-3.5" /> {cutoutEraserOn ? '수동 지우개 ON (문지르기)' : '수동 지우개 보정'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <label className="col-span-2 space-y-0.5"><span className={ui.muted}>파츠 이름</span><input type="text" value={cutoutName} onChange={(e) => setCutoutName(e.target.value)} className={`w-full h-8 px-2.5 rounded-lg border font-bold outline-none ${ui.input}`} /></label>
              <label className="space-y-0.5"><span className={ui.muted}>실측 가로(mm)</span><input type="number" min={10} max={120} value={cutoutWidthMm} onChange={(e) => setCutoutWidthMm(Number(e.target.value))} className={`w-full h-8 px-2 rounded-lg border font-mono ${ui.input}`} /></label>
              <label className="space-y-0.5"><span className={ui.muted}>원가 (원)</span><input type="number" step={100} value={cutoutCost} onChange={(e) => setCutoutCost(Number(e.target.value))} className={`w-full h-8 px-2 rounded-lg border font-mono ${ui.input}`} /></label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setCutoutOpen(false)} className={`h-9 px-4 rounded-xl border text-[11.5px] font-bold cursor-pointer ${ui.btn}`}>취소</button>
              <button type="button" onClick={handleSaveCutoutPart} className={`h-9 px-5 rounded-xl text-[11.5px] font-extrabold cursor-pointer ${ui.btnActive}`}>
                {cutoutTargetMode === 'base_form' ? '실사 기본 폼으로 적용 & 파츠 튜닝 시작' : '커스텀 파츠함 저장 & 바로 배치'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
