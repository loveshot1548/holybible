// src/games/jerusalem/core/store.js
// AD 30 예루살렘 하이브리드 타이쿤 스토어 (실측 6대 구역 + 자유배치 + 안식일 7일 리듬 + 3대 절기 + 신약 딜레마)
import { create } from 'zustand';
import { BUILDINGS, HOUSE_TIERS, getZoneMeta } from '../data/buildings';
import { MATTHEW_CAMPAIGN, NEW_TESTAMENT_DILEMMAS } from '../data/quests';

export const MAP_SIZE = 16;
const SAVE_KEY = 'jerusalem_ad30_diorama_v15';

// =====================================================================
// 1. 실측 1세기 예루살렘 6대 구역 판별기 (B안 지형 + 자유배치 하이브리드)
// =====================================================================
export const getZoneIdAt = (r, c) => {
  // 기혼샘 & 실로암 못 (남동 천연 수원지 - 건축 불가 랜드마크)
  if ((r === 13 || r === 14) && (c === 11 || c === 12)) {
    return 'siloam_water';
  }
  // 북동쪽 성전산(모리아산) 고지대 (+2 고도)
  if (r >= 1 && r <= 5 && c >= 9 && c <= 13) {
    return 'temple_mount';
  }
  // 동쪽 기드론 골짜기 & 감람산 테라스 (농원·겟세마네 특화)
  if (c >= 14 || (r >= 6 && r <= 12 && c >= 13)) {
    return 'kidron_olives';
  }
  // 북서쪽 성벽 밖 채석장 · 골고다 언덕
  if (r <= 3 && c <= 4) {
    return 'golgotha_hill';
  }
  // 서쪽 시온산 상부 도시 (+1 고도 - 귀족 저택·다락방·회당)
  if (r >= 4 && r <= 10 && c >= 1 && c <= 5) {
    return 'upper_city';
  }
  // 중앙 티로포에온 시장 계곡 (장터·환전·대상 숙소 특화)
  if (r >= 4 && r <= 11 && c >= 6 && c <= 10) {
    return 'tyropoeon';
  }
  // 남쪽 다윗성 하부 도시 (수자원 인접 서민 주거·공방)
  return 'city_of_david';
};

// =====================================================================
// 2. Web Audio API 싱글톤 사운드 신시사이저
// =====================================================================
let cachedAudioCtx = null;
const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  if (!cachedAudioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) cachedAudioCtx = new AudioCtx();
  }
  if (cachedAudioCtx && cachedAudioCtx.state === 'suspended') {
    cachedAudioCtx.resume().catch(() => {});
  }
  return cachedAudioCtx;
};

export const playSound = (type) => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'hammer') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(105, now + 0.08);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'evolve') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        gain.gain.setValueAtTime(0.18, now + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.05 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.22);
      });
    } else if (type === 'coin') {
      [987.77, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.18, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.06 + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.16);
      });
    } else if (type === 'shofar') {
      [220, 293.66, 392.0, 440, 587.33].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        gain.gain.setValueAtTime(0.2, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.14 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.45);
      });
    } else if (type === 'demolish') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch (_) {}
};

// =====================================================================
// 3. BFS 도로 · 광장 · 성문 경로 탐색기
// =====================================================================
const WALKABLE_TILE_TYPES = new Set(['road', 'plaza', 'gate']);

const isWalkableTile = (grid, r, c) => {
  const cell = grid[r]?.[c];
  if (!cell) return false;
  if (WALKABLE_TILE_TYPES.has(cell.type)) return true;
  if (cell.isOccupied && cell.rootR !== undefined && cell.rootC !== undefined) {
    const rootCell = grid[cell.rootR]?.[cell.rootC];
    return rootCell && WALKABLE_TILE_TYPES.has(rootCell.type);
  }
  return false;
};

const findRoadPath = (grid, start, end) => {
  const queue = [[start]];
  const visited = new Set([`${start.r},${start.c}`]);
  while (queue.length > 0) {
    const path = queue.shift();
    const curr = path[path.length - 1];
    if (curr.r === end.r && curr.c === end.c) return path;

    const dirs = [
      { r: curr.r - 1, c: curr.c },
      { r: curr.r + 1, c: curr.c },
      { r: curr.r, c: curr.c - 1 },
      { r: curr.r, c: curr.c + 1 }
    ];
    for (const d of dirs) {
      if (
        d.r >= 0 && d.r < MAP_SIZE &&
        d.c >= 0 && d.c < MAP_SIZE &&
        isWalkableTile(grid, d.r, d.c) &&
        !visited.has(`${d.r},${d.c}`)
      ) {
        visited.add(`${d.r},${d.c}`);
        queue.push([...path, d]);
      }
    }
  }
  return null;
};

// =====================================================================
// 4. AD 30 예루살렘 초기 지형·정착지 배치 팩토리
// =====================================================================
const normalizeSavedGrid = (rawGrid) =>
  rawGrid.map((row, r) =>
    row.map((cell, c) => {
      if (!cell) return null;
      return { ...cell, r, c };
    })
  );

const createInitialGrid = () => {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length === MAP_SIZE && parsed[0]?.length === MAP_SIZE) {
        return normalizeSavedGrid(parsed);
      }
    }
  } catch (_) {}

  const init = Array(MAP_SIZE).fill(null).map(() => Array(MAP_SIZE).fill(null));
  const place = (r, c, type, w = 1, h = 1, level = 1) => {
    for (let dr = 0; dr < h; dr++) {
      for (let dc = 0; dc < w; dc++) {
        init[r + dr][c + dc] =
          dr === 0 && dc === 0
            ? { type, level, isRoot: true, w, h, r, c }
            : { isOccupied: true, rootR: r, rootC: c, r: r + dr, c: c + dc };
      }
    }
  };

  // 북쪽 다마스커스 가도 -> 티로포에온 계곡 -> 남쪽 실로암으로 이어지는 남북 주간선 대로
  for (let r = 1; r <= 12; r++) {
    place(r, 7, 'road', 1, 1);
  }
  // 서쪽 욥바 문 -> 상부 도시 -> 티로포에온 -> 성전산 남측 계단으로 이어지는 동서 대로
  for (let c = 1; c <= 11; c++) {
    place(7, c, 'road', 1, 1);
  }
  // 중앙 시장 광장 & 북쪽 다마스커스 문
  place(7, 7, 'plaza', 1, 1);
  place(1, 6, 'gate', 2, 1);

  // 다윗성 & 상부 도시 초기 주거 가옥
  place(6, 6, 'house', 1, 1, 3);
  place(8, 6, 'house', 1, 1, 2);
  place(9, 6, 'house', 1, 1, 2);
  place(8, 5, 'house', 1, 1, 2);

  // 기혼샘·실로암 못에서 끌어온 초기 수로 & 저수조
  place(12, 10, 'aqueduct', 1, 1);
  place(11, 10, 'aqueduct', 1, 1);
  place(8, 8, 'well', 1, 1);

  // 티로포에온 타분 화덕 빵집, 유대 보리밭 & 나귀 맷돌, 감람산 올리브원
  place(8, 9, 'bread_market', 2, 2);
  place(10, 8, 'wheat_farm', 2, 2);
  place(7, 14, 'olive_grove', 2, 2);

  return init;
};

// =====================================================================
// 5. Zustand 예루살렘 AD 30 타이쿤 마스터 스토어
// =====================================================================
export const useTycoonStore = create((set, get) => ({
  // ── 7대 핵심 자원 & 경제 지표 (기존 UI 100% 호환) ──
  shekels: 720,
  food: 110,
  fish: 55,
  oil: 48,
  wine: 32,
  faith: 58,
  population: 62,
  availableWorkers: 34,
  requiredWorkers: 18,
  workEfficiency: 1.0,
  maxFoodStorage: 240,

  // ── 시간 · 7일 안식일 리듬 · 4대 절기 · 순례객 ──
  year: 30,
  seasonIdx: 0, // 0: 유월절, 1: 오순절, 2: 초막절, 3: 수전절
  dayOfWeek: 1, // 1~6: 평일 생산/교역, 7: 안식일(Shabbat)
  isSabbath: false,
  sabbathBlessing: false,
  tickCount: 0,
  pilgrims: 18,
  pilgrimCapacity: 35,
  simSpeed: 1,

  // ── 16x16 월드 그리드 ──
  grid: createInitialGrid(),

  // ── 살아 움직이는 보행자 AI (예수님, 제자, 대상, 순례객) ──
  walkers: [
    { id: 'jesus', type: 'jesus', r: 7, c: 7, path: [] },
    { id: 'peter', type: 'disciple', r: 6, c: 7, path: [] },
    { id: 'john', type: 'disciple', r: 8, c: 7, path: [] },
    { id: 'merchant_1', type: 'merchant', r: 7, c: 9, path: [] },
    { id: 'pilgrim_1', type: 'pilgrim', r: 3, c: 7, path: [] }
  ],

  // ── 퀘스트 · 신약 딜레마 · UI 상태 ──
  currentQuestIdx: 0,
  showQuestModal: false,
  activeDilemma: null,
  usedDilemmaIds: [],
  selectedTool: 'road',
  activeCategory: 'infra',
  inspectedTile: null,
  notification: null,

  // ── UI 액션 ──
  setSelectedTool: (tool) => set({ selectedTool: tool }),
  setActiveCategory: (cat) => set({ activeCategory: cat }),
  setSimSpeed: (speed) => set({ simSpeed: speed }),
  setInspectedTile: (tile) => set({ inspectedTile: tile }),
  setShowQuestModal: (show) => set({ showQuestModal: show }),
  setNotification: (msg) => set({ notification: msg }),

  // ── 신약 딜레마 선택 처리 ──
  resolveDilemma: (choiceIdx) => {
    const state = get();
    const dilemma = state.activeDilemma;
    if (!dilemma || !dilemma.choices?.[choiceIdx]) {
      set({ activeDilemma: null });
      return;
    }
    const chosen = dilemma.choices[choiceIdx];
    const d = chosen.delta || {};
    playSound((d.faith || 0) >= 10 ? 'shofar' : 'coin');

    set({
      shekels: Math.max(0, state.shekels + (d.shekels || 0)),
      food: Math.min(state.maxFoodStorage, Math.max(0, state.food + (d.food || 0))),
      fish: Math.min(state.maxFoodStorage, Math.max(0, state.fish + (d.fish || 0))),
      oil: Math.max(0, state.oil + (d.oil || 0)),
      wine: Math.max(0, state.wine + (d.wine || 0)),
      faith: Math.min(100, Math.max(10, state.faith + (d.faith || 0))),
      activeDilemma: null,
      notification: `[${dilemma.badge}] ${chosen.effectDesc}`
    });
  },

  // ── 멀티타일 자유 건설 엔진 (구역 시너지 안내 & 실로암 못 보호 포함) ──
  buildAt: (r, c, buildingMeta) => {
    const { grid, shekels } = get();
    if (!buildingMeta) return false;
    const { id, w = 1, h = 1, cost, category, preferredZones = [] } = buildingMeta;

    if (r + h > MAP_SIZE || c + w > MAP_SIZE || r < 0 || c < 0) return false;

    for (let dr = 0; dr < h; dr++) {
      for (let dc = 0; dc < w; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (getZoneIdAt(nr, nc) === 'siloam_water') {
          get().setNotification('기혼샘·실로암 못 위에는 건축할 수 없습니다. 주변에 수로를 연결하세요!');
          return false;
        }
        if (!grid[nr] || grid[nr][nc] !== null) return false;
      }
    }

    if (shekels < cost) {
      get().setNotification('세겔이 부족합니다!');
      return false;
    }

    playSound(category === 'holy' ? 'shofar' : 'hammer');

    const nextGrid = grid.map((row) => [...row]);
    for (let dr = 0; dr < h; dr++) {
      for (let dc = 0; dc < w; dc++) {
        if (dr === 0 && dc === 0) {
          nextGrid[r][c] = { type: id, level: 1, isRoot: true, w, h, r, c };
        } else {
          nextGrid[r + dr][c + dc] = { isOccupied: true, rootR: r, rootC: c, r: r + dr, c: c + dc };
        }
      }
    }

    const zoneId = getZoneIdAt(r, c);
    const zoneMeta = getZoneMeta(zoneId);
    const hasSynergy = preferredZones.includes(zoneId);

    set({
      grid: nextGrid,
      shekels: shekels - cost,
      notification: hasSynergy
        ? `${zoneMeta.name} 지형 시너지 발동! (${zoneMeta.bonusLabel})`
        : null
    });

    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(nextGrid));
    } catch (_) {}

    return true;
  },

  // ── 멀티타일 완전 철거 엔진 ──
  demolishAt: (r, c) => {
    const { grid } = get();
    const cell = grid?.[r]?.[c];
    if (!cell) return;

    playSound('demolish');

    const rootR = cell.isRoot ? r : cell.rootR;
    const rootC = cell.isRoot ? c : cell.rootC;
    const rootB = grid?.[rootR]?.[rootC];
    const w = rootB?.w || 1;
    const h = rootB?.h || 1;

    const nextGrid = grid.map((row, ri) =>
      row.map((tile, ci) => {
        if (ri >= rootR && ri < rootR + h && ci >= rootC && ci < rootC + w) return null;
        return tile;
      })
    );

    set({ grid: nextGrid, inspectedTile: null });
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(nextGrid));
    } catch (_) {}
  },

  // =====================================================================
  // 6. AD 30 예루살렘 핵심 시뮬레이션 틱
  //    (지형 구역 시너지 + 안식일 7일 리듬 + 3대 순례 절기 + 신약 딜레마)
  // =====================================================================
  tickSimulation: () => {
    const state = get();
    if (state.simSpeed === 0 || state.activeDilemma) return;

    const { grid, shekels, food, fish, oil, wine, faith, seasonIdx, currentQuestIdx } = state;
    const nextTick = (state.tickCount || 0) + 1;
    const nextDayOfWeek = (state.dayOfWeek % 7) + 1;
    const isNowSabbath = nextDayOfWeek === 7;
    const blessingMult = state.sabbathBlessing ? 1.2 : 1.0;

    // 4대 절기 배율 (0: 유월절 순례·조세↑, 1: 오순절 곡물↑, 2: 초막절 올리브·포도↑, 3: 수전절 신앙↑)
    const isMajorPilgrimage = seasonIdx === 0 || seasonIdx === 1 || seasonIdx === 2;
    const taxSeasonMult = seasonIdx === 0 ? 1.32 : 1.0;
    const grainSeasonMult = seasonIdx === 1 ? 1.32 : 1.0;
    const harvestSeasonMult = seasonIdx === 2 ? 1.38 : 1.0;
    const faithSeasonMult = seasonIdx === 3 ? 1.3 : 1.0;

    let totalPop = 0;
    let totalTax = 0;
    let totalUpkeep = 0;
    let totalRequiredWorkers = 0;
    let foodStorageCap = 240;
    let totalPilgrimCap = 20;

    let rawFoodProd = 0;
    let rawFishProd = 0;
    let rawOilProd = 0;
    let rawWineProd = 0;
    let faithGain = 24;
    let tradeBonus = 0;

    const walkableCoords = [];
    // 기혼샘·실로암 못은 천연 수원지로 항상 작동
    const waterSources = [{ r: 13.5, c: 11.5, type: 'siloam', radius: 4.8 }];
    const marketSources = [];
    const holySources = [];

    for (let r = 0; r < MAP_SIZE; r++) {
      for (let c = 0; c < MAP_SIZE; c++) {
        if (isWalkableTile(grid, r, c)) {
          walkableCoords.push([r, c]);
        }

        const cell = grid[r]?.[c];
        if (!cell || !cell.isRoot) continue;

        const bMeta = BUILDINGS[cell.type];
        const zoneId = getZoneIdAt(r, c);
        const centerR = r + ((cell.h || 1) - 1) / 2;
        const centerC = c + ((cell.w || 1) - 1) / 2;

        // 구역 시너지 배율 계산
        const isAgriSynergy = zoneId === 'kidron_olives';
        const isMarketSynergy = zoneId === 'tyropoeon';
        const isTempleSynergy = zoneId === 'temple_mount';
        const isWaterSynergy = zoneId === 'city_of_david';

        if (bMeta) {
          totalUpkeep += bMeta.upkeep || 0;
          totalRequiredWorkers += bMeta.workers || 0;
          if (bMeta.pilgrimCapacity) totalPilgrimCap += bMeta.pilgrimCapacity;
          if (bMeta.storageBonus?.food) foodStorageCap += bMeta.storageBonus.food;

          if (bMeta.tradeTaxBonus) {
            const mMult = isMarketSynergy ? 1.4 : isTempleSynergy ? 1.25 : 1.0;
            tradeBonus += Math.round(bMeta.tradeTaxBonus * mMult);
          }
          if (bMeta.faithBonus) {
            const fMult =
              (cell.type === 'temple' && isTempleSynergy) ||
              (cell.type === 'gethsemane' && isAgriSynergy) ||
              (cell.type === 'golgotha' && zoneId === 'golgotha_hill') ||
              (cell.type === 'beatitudes' && zoneId === 'upper_city')
                ? 1.35
                : 1.0;
            faithGain += Math.round(bMeta.faithBonus * fMult);
          }
        }

        if (['aqueduct', 'well', 'fountain'].includes(cell.type)) {
          const baseRad = bMeta?.serviceRadius || 4.0;
          waterSources.push({
            r: centerR,
            c: centerC,
            type: cell.type,
            radius: baseRad + (isWaterSynergy ? 1.5 : 0)
          });
        }
        if (['bread_market', 'fish_market', 'sacrifice_market'].includes(cell.type)) {
          marketSources.push({ r: centerR, c: centerC, type: cell.type, radius: bMeta?.serviceRadius || 5.2 });
        }
        if (['synagogue', 'beatitudes', 'temple', 'golgotha', 'gethsemane'].includes(cell.type)) {
          holySources.push({ r: centerR, c: centerC, type: cell.type, radius: bMeta?.serviceRadius || 6.5 });
        }

        // 안식일(7일차)에는 생산 정지, 평일(1~6일차)에는 구역 시너지 반영 생산
        if (!isNowSabbath) {
          const agriMult = isAgriSynergy ? 1.4 : 1.0;
          if (cell.type === 'wheat_farm') rawFoodProd += 15 * grainSeasonMult * agriMult;
          if (cell.type === 'fishery') rawFishProd += 13 * grainSeasonMult * (isMarketSynergy ? 1.25 : 1.0);
          if (cell.type === 'olive_grove') rawOilProd += 10 * harvestSeasonMult * agriMult;
          if (cell.type === 'vineyard') rawWineProd += 8 * harvestSeasonMult * agriMult;
        }
      }
    }

    // 5단계 유대 가옥 진화 판정
    let evolvedAny = false;
    const nextGrid = grid.map((row, r) =>
      row.map((cell, c) => {
        if (!cell || !cell.isRoot || cell.type !== 'house') return cell;

        const hasRoad = walkableCoords.some(([rr, rc]) => Math.abs(rr - r) + Math.abs(rc - c) <= 1.5);
        const hasWater = waterSources.some((ws) => Math.hypot(ws.r - r, ws.c - c) <= ws.radius);
        const hasMarket = marketSources.some((ms) => Math.hypot(ms.r - r, ms.c - c) <= ms.radius);
        const hasHoly = holySources.some((hs) => Math.hypot(hs.r - r, hs.c - c) <= hs.radius);
        const hasMikveh = waterSources.some((ws) => ws.type === 'fountain' && Math.hypot(ws.r - r, ws.c - c) <= ws.radius);

        let targetLvl = 1;
        if (hasRoad && hasWater) targetLvl = 2;
        if (hasRoad && hasWater && hasMarket && food >= 8) targetLvl = 3;
        if (hasRoad && hasWater && hasMarket && hasHoly && fish >= 5 && oil >= 4) targetLvl = 4;
        if (hasRoad && hasWater && hasMarket && hasHoly && hasMikveh && wine >= 3 && faith >= 70) targetLvl = 5;

        const curLvl = cell.level || 1;
        let nextLvl = curLvl;
        if (curLvl < targetLvl) {
          nextLvl = curLvl + 1;
          evolvedAny = true;
        } else if (curLvl > targetLvl && !isNowSabbath) {
          nextLvl = curLvl - 1;
        }

        const tierMeta = HOUSE_TIERS[nextLvl - 1] || HOUSE_TIERS[0];
        const zoneTaxMult = getZoneIdAt(r, c) === 'upper_city' ? 1.25 : 1.0;
        totalPop += tierMeta.pop;
        totalTax += Math.round(tierMeta.tax * zoneTaxMult);

        return { ...cell, level: nextLvl, r, c };
      })
    );

    if (evolvedAny) playSound('evolve');

    // 노동 효율 & 순례객 웨이브 계산
    const availableWorkers = Math.max(4, Math.floor(totalPop * 0.55));
    const workEfficiency =
      totalRequiredWorkers > 0 ? Math.min(1.0, availableWorkers / totalRequiredWorkers) : 1.0;

    const actualFoodProd = Math.floor(rawFoodProd * workEfficiency * blessingMult);
    const actualFishProd = Math.floor(rawFishProd * workEfficiency * blessingMult);
    const actualOilProd = Math.floor(rawOilProd * workEfficiency * blessingMult);
    const actualWineProd = Math.floor(rawWineProd * workEfficiency * blessingMult);

    // 3대 절기 순례객 유입 & 헌금/소비 보너스
    const targetPilgrims = Math.min(
      totalPilgrimCap,
      Math.round((isMajorPilgrimage ? 2.4 : 0.7) * Math.max(10, totalPop * 0.25))
    );
    const pilgrimIncome = isNowSabbath ? 0 : Math.round(targetPilgrims * (isMajorPilgrimage ? 1.6 : 0.7));

    // 안식일(7일차) 정산: 촛불(올리브유)과 예비된 떡(식량) 소비 -> 만족 시 축복 버프
    let nextSabbathBlessing = state.sabbathBlessing;
    let sabbathNotif = null;
    const foodNeed = Math.floor(totalPop * (isNowSabbath ? 0.2 : 0.24));
    const fishNeed = Math.floor(totalPop * (isNowSabbath ? 0.1 : 0.16));
    const oilNeed = Math.floor(totalPop * (isNowSabbath ? 0.18 : 0.1)) + (isNowSabbath ? 4 : 0);
    const wineNeed = Math.floor(totalPop * 0.07);

    if (isNowSabbath) {
      if (food >= foodNeed && oil >= oilNeed) {
        nextSabbathBlessing = true;
        faithGain += 12;
        sabbathNotif = '안식일 등불이 온 성읍에 켜졌습니다! 다음 한 주간 생산 효율 +20% 축복';
      } else {
        nextSabbathBlessing = false;
        faithGain -= 6;
        sabbathNotif = '안식일 예비 식량 또는 등불 기름(올리브유)이 부족합니다!';
      }
    }

    const seasonalTaxIncome = isNowSabbath
      ? 0
      : Math.round((totalTax + tradeBonus + pilgrimIncome) * taxSeasonMult * blessingMult);

    const nextShekels = Math.max(0, shekels + seasonalTaxIncome - (isNowSabbath ? Math.floor(totalUpkeep * 0.4) : totalUpkeep));
    const nextFood = Math.min(foodStorageCap, Math.max(0, food + actualFoodProd - foodNeed));
    const nextFish = Math.min(foodStorageCap, Math.max(0, fish + actualFishProd - fishNeed));
    const nextOil = Math.max(0, oil + actualOilProd - oilNeed);
    const nextWine = Math.max(0, wine + actualWineProd - wineNeed);
    const nextFaith = Math.min(100, Math.max(15, Math.round(faithGain * faithSeasonMult)));

    // 7일(1주) 완료 시 절기 전환
    const nextSeasonIdx = nextDayOfWeek === 1 ? (seasonIdx + 1) % 4 : seasonIdx;
    const nextYear = nextDayOfWeek === 1 && nextSeasonIdx === 0 ? state.year + 1 : state.year;

    // 캠페인 퀘스트 검증
    const curQuest = MATTHEW_CAMPAIGN[currentQuestIdx];
    let nextQuestIdx = currentQuestIdx;
    let shouldShowModal = state.showQuestModal;
    if (
      curQuest &&
      curQuest.checkTarget(nextGrid, { population: totalPop, food: nextFood, faith: nextFaith, shekels: nextShekels })
    ) {
      playSound('shofar');
      shouldShowModal = true;
      if (currentQuestIdx < MATTHEW_CAMPAIGN.length - 1) {
        nextQuestIdx = currentQuestIdx + 1;
      }
    }

    // 9틱마다 신약 딜레마 이벤트 카드 등장
    let nextDilemma = state.activeDilemma;
    let nextUsedDilemmas = state.usedDilemmaIds || [];
    if (!nextDilemma && !shouldShowModal && nextTick > 0 && nextTick % 9 === 0) {
      const candidates = NEW_TESTAMENT_DILEMMAS.filter((ev) => !nextUsedDilemmas.includes(ev.id));
      const pool = candidates.length > 0 ? candidates : NEW_TESTAMENT_DILEMMAS;
      nextDilemma = pool[Math.floor(Math.random() * pool.length)];
      nextUsedDilemmas = candidates.length > 0 ? [...nextUsedDilemmas, nextDilemma.id] : [nextDilemma.id];
    }

    // 보행자(Walker) 동적 충원 (절기에는 순례객 행렬 추가)
    let activeWalkers = [...state.walkers];
    const desiredWalkers = Math.min(14, 4 + Math.floor(totalPop / 18) + (isMajorPilgrimage ? 2 : 0));
    while (activeWalkers.length < desiredWalkers && walkableCoords.length > 0) {
      const spawnCoord = walkableCoords[activeWalkers.length % walkableCoords.length];
      const newIdx = activeWalkers.length + 1;
      const wType = newIdx % 3 === 0 ? 'pilgrim' : newIdx % 2 === 0 ? 'disciple' : 'merchant';
      activeWalkers.push({
        id: `citizen_${newIdx}`,
        type: wType,
        r: spawnCoord[0],
        c: spawnCoord[1],
        path: []
      });
    }

    const nextWalkers = activeWalkers.map((w) => {
      if (walkableCoords.length < 2) return w;
      let curPath = w.path || [];
      if (curPath.length === 0) {
        const randomTarget = walkableCoords[Math.floor(Math.random() * walkableCoords.length)];
        const generated = findRoadPath(
          nextGrid,
          { r: Math.round(w.r), c: Math.round(w.c) },
          { r: randomTarget[0], c: randomTarget[1] }
        );
        if (generated && generated.length > 1) curPath = generated.slice(1);
      }
      if (curPath.length > 0) {
        const nextStep = curPath[0];
        return { ...w, r: nextStep.r, c: nextStep.c, path: curPath.slice(1) };
      }
      return w;
    });

    set({
      grid: nextGrid,
      shekels: nextShekels,
      food: nextFood,
      fish: nextFish,
      oil: nextOil,
      wine: nextWine,
      faith: nextFaith,
      population: totalPop,
      availableWorkers,
      requiredWorkers: totalRequiredWorkers,
      workEfficiency: Math.round(workEfficiency * 100) / 100,
      maxFoodStorage: foodStorageCap,
      dayOfWeek: nextDayOfWeek,
      isSabbath: isNowSabbath,
      sabbathBlessing: nextSabbathBlessing,
      tickCount: nextTick,
      pilgrims: targetPilgrims,
      pilgrimCapacity: totalPilgrimCap,
      seasonIdx: nextSeasonIdx,
      year: nextYear,
      walkers: nextWalkers,
      currentQuestIdx: nextQuestIdx,
      showQuestModal: shouldShowModal,
      activeDilemma: nextDilemma,
      usedDilemmaIds: nextUsedDilemmas,
      ...(sabbathNotif ? { notification: sabbathNotif } : {})
    });

    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(nextGrid));
    } catch (_) {}
  },

  // ── 새 게임 초기화 ──
  resetGame: () => {
    localStorage.removeItem(SAVE_KEY);
    const freshGrid = createInitialGrid();
    set({
      shekels: 720,
      food: 110,
      fish: 55,
      oil: 48,
      wine: 32,
      faith: 58,
      population: 62,
      availableWorkers: 34,
      requiredWorkers: 18,
      workEfficiency: 1.0,
      year: 30,
      seasonIdx: 0,
      dayOfWeek: 1,
      isSabbath: false,
      sabbathBlessing: false,
      tickCount: 0,
      pilgrims: 18,
      pilgrimCapacity: 35,
      grid: freshGrid,
      currentQuestIdx: 0,
      showQuestModal: false,
      activeDilemma: null,
      usedDilemmaIds: [],
      inspectedTile: null,
      notification: 'AD 30 예루살렘 성읍이 새롭게 시작되었습니다!'
    });
  }
}));