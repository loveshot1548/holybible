// src/pages/JerusalemTycoon.js
// AD 30 예루살렘 2.5D 디오라마 타이쿤 마스터 페이지 (실측 6대 구역 · 안식일 · 순례객 · 신약 딜레마 통합 UI)
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useTycoonStore, MAP_SIZE, getZoneIdAt, playSound } from '../games/jerusalem/core/store';
import GameEngine from '../games/jerusalem/components/GameEngine';
import { BUILDINGS, CATEGORIES, HOUSE_TIERS, getZoneMeta } from '../games/jerusalem/data/buildings';
import { MATTHEW_CAMPAIGN } from '../games/jerusalem/data/quests';

const TRADE_ROUTES = [
  { id: 'magdala', city: '갈릴리 막달라 (타리케아)', resource: 'fish', name: '염장 생선', icon: '🐟', buyPrice: 18, sellPrice: 12, batch: 10, desc: '갈릴리에서 육로 대상으로 운반되는 염장 생선' },
  { id: 'bethlehem', city: '베들레헴 곡창지대', resource: 'food', name: '보리·밀', icon: '🍞', buyPrice: 15, sellPrice: 10, batch: 10, desc: '유대 남부 들녘의 보리와 밀 곡물 교역' },
  { id: 'gethsemane', city: '감람산 기름틀 조합', resource: 'oil', name: '감람유', icon: '🫒', buyPrice: 28, sellPrice: 20, batch: 10, desc: '안식일 등불과 성전 등잔대용 순수 올리브유' },
  { id: 'hebron', city: '헤브론 포도원 상단', resource: 'wine', name: '포도주', icon: '🍇', buyPrice: 35, sellPrice: 25, batch: 10, desc: '유월절 만찬과 상부 도시용 최상급 포도주' }
];

const SACRED_MIRACLES = [
  {
    id: 'five_loaves',
    title: '오병이어의 나눔 (마 14:19)',
    costShekels: 80,
    desc: '보리떡 +80, 염장 생선 +60이 창고에 즉시 채워지고 신앙 +10이 상승합니다.',
    effect: (state) => ({
      shekels: state.shekels - 80,
      food: Math.min(state.maxFoodStorage || 300, (state.food || 0) + 80),
      fish: Math.min(state.maxFoodStorage || 300, (state.fish || 0) + 60),
      faith: Math.min(100, (state.faith || 50) + 10)
    })
  },
  {
    id: 'cana_wedding',
    title: '가나의 혼인잔치 축복 (요 2:9)',
    costShekels: 120,
    desc: '최상급 포도주 +70, 감람유 +50이 공급되고 신앙 +15가 상승합니다.',
    effect: (state) => ({
      shekels: state.shekels - 120,
      wine: (state.wine || 0) + 70,
      oil: (state.oil || 0) + 50,
      faith: Math.min(100, (state.faith || 50) + 15)
    })
  },
  {
    id: 'pentecost_revival',
    title: '절기 대부흥과 성전 봉헌 (마 21:9)',
    costShekels: 200,
    desc: '도시의 모든 유대 가옥을 즉시 1단계씩 격상시키고 신앙을 100%로 채웁니다.',
    isHouseUpgrade: true
  }
];

export default function JerusalemTycoon({ setActiveScreen }) {
  const store = useTycoonStore();
  const {
    grid, walkers, shekels, food, fish, oil, wine, faith, population,
    year, seasonIdx, dayOfWeek, isSabbath, sabbathBlessing, pilgrims, pilgrimCapacity,
    simSpeed, setSimSpeed, selectedTool, setSelectedTool,
    activeCategory, setActiveCategory, tickSimulation,
    currentQuestIdx, showQuestModal, setShowQuestModal,
    inspectedTile, setInspectedTile, notification, setNotification, resetGame
  } = store;

  const [isBuildMenuOpen, setIsBuildMenuOpen] = useState(true);
  const [overlayMode, setOverlayMode] = useState('normal');
  const [timeOfDay, setTimeOfDay] = useState('day');
  const [advisorModalTab, setAdvisorModalTab] = useState(null);
  const [selectedWalker, setSelectedWalker] = useState(null);
  const [floatingEvents, setFloatingEvents] = useState([]);
  const [harvestBubbles, setHarvestBubbles] = useState([]);

  const minimapCanvasRef = useRef(null);

  const SEASONS = ['유월절 (봄)', '오순절 (여름)', '초막절 (가을)', '수전절 (겨울)'];
  const activeQuest = MATTHEW_CAMPAIGN[currentQuestIdx] || MATTHEW_CAMPAIGN[0];
  const selectedMeta = BUILDINGS[selectedTool] || BUILDINGS.road;

  const spawnFloatingText = useCallback((r, c, text, color = '#FBBF24') => {
    const id = Date.now() + Math.random();
    setFloatingEvents((prev) => [...prev.slice(-18), { id, r, c, text, color, createdAt: Date.now() }]);
  }, []);

  // 수확 버블 단일 터치 수확
  const handleHarvestBubbleClick = useCallback(
    (bubble) => {
      playSound('coin');
      setHarvestBubbles((prev) => prev.filter((b) => b.id !== bubble.id));

      const cur = useTycoonStore.getState();
      const rewardShekels = bubble.bonusShekels || 12;
      const resKey = bubble.resource;
      const resAmt = bubble.amount || 10;

      const nextState = { shekels: cur.shekels + rewardShekels };
      if (resKey && cur[resKey] !== undefined) {
        const cap = resKey === 'faith' ? 100 : cur.maxFoodStorage || 400;
        nextState[resKey] = Math.min(cap, (cur[resKey] || 0) + resAmt);
      }
      useTycoonStore.setState(nextState);
      spawnFloatingText(bubble.r, bubble.c, `+${resAmt} ${bubble.icon} (+${rewardShekels})`, '#34D399');
    },
    [spawnFloatingText]
  );

  // 원터치 전체 수확
  const handleHarvestAllBubbles = useCallback(() => {
    if (harvestBubbles.length === 0) return;
    playSound('evolve');
    const cur = useTycoonStore.getState();
    let addShekels = 0;
    const addRes = { food: 0, fish: 0, oil: 0, wine: 0, faith: 0 };

    harvestBubbles.forEach((b) => {
      addShekels += b.bonusShekels || 12;
      if (b.resource && addRes[b.resource] !== undefined) {
        addRes[b.resource] += b.amount || 10;
      }
      spawnFloatingText(b.r, b.c, `+${b.amount || 10} ${b.icon}`, '#FDE047');
    });

    const cap = cur.maxFoodStorage || 400;
    useTycoonStore.setState({
      shekels: cur.shekels + addShekels,
      food: Math.min(cap, cur.food + addRes.food),
      fish: Math.min(cap, cur.fish + addRes.fish),
      oil: cur.oil + addRes.oil,
      wine: cur.wine + addRes.wine,
      faith: Math.min(100, cur.faith + addRes.faith)
    });
    setHarvestBubbles([]);
    setNotification(`도시 전체 생산물 일괄 수확 완료 (+${addShekels} 세겔)`);
  }, [harvestBubbles, spawnFloatingText, setNotification]);

  // AD 30 실측 지형 기준 '완성형 예루살렘 성읍' 조경 샘플 생성기
  const handleBuildRoyalShowcaseCity = () => {
    const newGrid = Array.from({ length: MAP_SIZE }, () => Array(MAP_SIZE).fill(null));
    const placeOnGrid = (r, c, type, w = 1, h = 1, level = 1) => {
      for (let dr = 0; dr < h; dr++) {
        for (let dc = 0; dc < w; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= MAP_SIZE || nc >= MAP_SIZE || getZoneIdAt(nr, nc) === 'siloam_water') return;
        }
      }
      for (let dr = 0; dr < h; dr++) {
        for (let dc = 0; dc < w; dc++) {
          newGrid[r + dr][c + dc] =
            dr === 0 && dc === 0
              ? { type, w, h, level, isRoot: true, r, c }
              : { isOccupied: true, rootR: r, rootC: c, r: r + dr, c: c + dc };
        }
      }
    };

    // 1) 북동 성전산(모리아산): 헤롯 제2성전(3x3) + 안토니아 망대 + 환전소
    placeOnGrid(2, 10, 'temple', 3, 3, 1);
    placeOnGrid(1, 9, 'tower', 1, 1, 1);
    placeOnGrid(5, 10, 'money_changer', 1, 1, 1);

    // 2) 남북(티로포에온) & 동서 주간선 석회암 대로
    for (let r = 1; r <= 12; r++) {
      if (!newGrid[r][7]) placeOnGrid(r, 7, 'road', 1, 1);
    }
    for (let c = 1; c <= 12; c++) {
      if (!newGrid[7][c]) placeOnGrid(7, c, 'road', 1, 1);
    }
    placeOnGrid(7, 7, 'plaza', 1, 1);
    placeOnGrid(6, 7, 'plaza', 1, 1);
    placeOnGrid(1, 6, 'gate', 2, 1);

    // 3) 북서 외곽: 골고다 언덕·빈 무덤
    placeOnGrid(1, 1, 'golgotha', 2, 2);

    // 4) 서쪽 상부 도시(시온산): 마가의 다락방 + 유대 백색 회당 + 귀족 저택(4~5단계)
    placeOnGrid(4, 2, 'beatitudes', 2, 2);
    placeOnGrid(8, 2, 'synagogue', 2, 2);
    [
      [4, 4, 5], [5, 4, 4], [6, 4, 5], [6, 5, 4], [8, 4, 4], [9, 4, 5]
    ].forEach(([hr, hc, hlvl]) => {
      if (!newGrid[hr]?.[hc]) placeOnGrid(hr, hc, 'house', 1, 1, hlvl);
    });

    // 5) 중앙 티로포에온 계곡: 타분 빵 장터 + 어물전 + 카라반사라이 + 미크베 수조
    placeOnGrid(4, 6, 'caravan', 2, 2);
    placeOnGrid(8, 8, 'bread_market', 2, 2);
    placeOnGrid(8, 10, 'fish_market', 2, 2);
    placeOnGrid(5, 8, 'fountain', 2, 2);

    // 6) 남쪽 다윗성 & 실로암 수로 연결
    placeOnGrid(12, 11, 'aqueduct', 1, 1);
    placeOnGrid(11, 11, 'aqueduct', 1, 1);
    placeOnGrid(10, 11, 'well', 1, 1);
    placeOnGrid(11, 4, 'wheat_farm', 2, 2);
    placeOnGrid(11, 8, 'granary', 2, 2);
    [
      [9, 6, 3], [10, 6, 3], [11, 6, 2], [12, 6, 3]
    ].forEach(([hr, hc, hlvl]) => {
      if (!newGrid[hr]?.[hc]) placeOnGrid(hr, hc, 'house', 1, 1, hlvl);
    });

    // 7) 동쪽 기드론·감람산: 겟세마네 동산 + 올리브 기름틀 + 포도원
    placeOnGrid(4, 14, 'gethsemane', 2, 2);
    placeOnGrid(7, 14, 'olive_grove', 2, 2);
    placeOnGrid(10, 14, 'vineyard', 2, 2);

    useTycoonStore.setState({
      grid: newGrid,
      population: 168,
      shekels: Math.max(shekels, 720),
      food: Math.max(food, 130),
      fish: Math.max(fish, 95),
      oil: Math.max(oil, 85),
      wine: Math.max(wine, 75),
      faith: 96
    });

    playSound('shofar');
    setNotification('AD 30 실측 지형 예루살렘 성읍이 조경되었습니다.');
  };

  // 도시 통계 분석
  const cityMetrics = useMemo(() => {
    let totalHouses = 0;
    let totalWorkersNeeded = 0;
    let totalUpkeep = 0;
    let totalTaxBase = 0;
    let waterBldgs = 0;
    let foodBldgs = 0;
    let faithBldgs = 0;
    let maxTierHouse = 0;

    for (let r = 0; r < MAP_SIZE; r++) {
      for (let c = 0; c < MAP_SIZE; c++) {
        const cell = grid?.[r]?.[c];
        if (!cell || !cell.isRoot) continue;
        if (cell.type === 'house') {
          totalHouses++;
          const lvl = cell.level || 1;
          if (lvl > maxTierHouse) maxTierHouse = lvl;
          const tierInfo = HOUSE_TIERS[lvl - 1] || HOUSE_TIERS[0];
          totalTaxBase += tierInfo.tax || 2;
        } else if (cell.type !== 'road') {
          const bMeta = BUILDINGS[cell.type];
          if (bMeta) {
            totalWorkersNeeded += bMeta.workers || 0;
            totalUpkeep += bMeta.upkeep || 0;
          }
          if (['well', 'aqueduct', 'fountain'].includes(cell.type)) waterBldgs++;
          if (['wheat_farm', 'bread_market', 'fishery', 'fish_market', 'granary'].includes(cell.type)) foodBldgs++;
          if (['synagogue', 'temple', 'golgotha', 'beatitudes', 'gethsemane'].includes(cell.type)) faithBldgs++;
        }
      }
    }

    const employmentRate =
      totalWorkersNeeded === 0 ? 100 : Math.min(100, Math.round(((population || 10) / totalWorkersNeeded) * 100));

    const prosperityScore = Math.min(
      100,
      Math.round(population * 0.4 + faith * 0.3 + maxTierHouse * 8 + waterBldgs * 3 + foodBldgs * 3)
    );

    let cityTitle = '유대 산지 정착지';
    if (prosperityScore >= 85) cityTitle = '거룩한 도성 예루살렘';
    else if (prosperityScore >= 65) cityTitle = '시온산 번영 성읍';
    else if (prosperityScore >= 40) cityTitle = '다윗성 요새 도성';
    else if (prosperityScore >= 20) cityTitle = '유대 순례 마을';

    return {
      totalHouses,
      totalWorkersNeeded,
      totalUpkeep,
      totalTaxBase,
      waterBldgs,
      foodBldgs,
      faithBldgs,
      employmentRate,
      prosperityScore,
      cityTitle
    };
  }, [grid, population, faith]);

  // 시뮬레이션 루프 및 터치 수확 버블 스폰
  useEffect(() => {
    if (simSpeed === 0) return;
    const intervalTime = 3000 / simSpeed;
    const timer = setInterval(() => {
      tickSimulation();

      const st = useTycoonStore.getState();
      if (st.isSabbath || st.activeDilemma) return;
      const curGrid = st.grid;
      const newBubbles = [];

      for (let r = 0; r < MAP_SIZE; r++) {
        for (let c = 0; c < MAP_SIZE; c++) {
          const cell = curGrid?.[r]?.[c];
          if (!cell || !cell.isRoot) continue;
          const bId = `${r}-${c}`;

          if (cell.type === 'wheat_farm' && Math.random() < 0.5) {
            newBubbles.push({ id: bId, r, c, icon: '🍞', resource: 'food', amount: 15, bonusShekels: 10 });
          } else if (cell.type === 'fishery' && Math.random() < 0.5) {
            newBubbles.push({ id: bId, r, c, icon: '🐟', resource: 'fish', amount: 12, bonusShekels: 12 });
          } else if (cell.type === 'olive_grove' && Math.random() < 0.45) {
            newBubbles.push({ id: bId, r, c, icon: '🫒', resource: 'oil', amount: 10, bonusShekels: 15 });
          } else if (cell.type === 'vineyard' && Math.random() < 0.45) {
            newBubbles.push({ id: bId, r, c, icon: '🍇', resource: 'wine', amount: 10, bonusShekels: 18 });
          } else if (cell.type === 'temple' && Math.random() < 0.6) {
            newBubbles.push({ id: bId, r, c, icon: '🕊️', resource: 'faith', amount: 10, bonusShekels: 25 });
          } else if (cell.type === 'house' && (cell.level || 1) >= 2 && Math.random() < 0.3) {
            newBubbles.push({ id: bId, r, c, icon: '🪙', resource: null, amount: 0, bonusShekels: (cell.level || 1) * 8 });
          }
        }
      }

      if (newBubbles.length > 0) {
        setHarvestBubbles((prev) => {
          const map = new Map(prev.map((item) => [item.id, item]));
          newBubbles.forEach((nb) => {
            if (map.size < 12) map.set(nb.id, nb);
          });
          return Array.from(map.values());
        });
      }
    }, intervalTime);
    return () => clearInterval(timer);
  }, [simSpeed, tickSimulation]);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 2800);
    return () => clearTimeout(timer);
  }, [notification, setNotification]);

  // AD 30 실측 6대 구역 미니맵 렌더러
  useEffect(() => {
    const canvas = minimapCanvasRef.current;
    if (!canvas || !grid) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w / 2, 4);
    ctx.lineTo(w - 4, h / 2);
    ctx.lineTo(w / 2, h - 4);
    ctx.lineTo(4, h / 2);
    ctx.closePath();
    ctx.fillStyle = '#241A11';
    ctx.fill();
    ctx.strokeStyle = '#C6A26B';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const tileW = (w - 16) / MAP_SIZE;
    const tileH = (h - 16) / MAP_SIZE;

    for (let r = 0; r < MAP_SIZE; r++) {
      for (let c = 0; c < MAP_SIZE; c++) {
        const px = w / 2 + (c - r) * (tileW / 2);
        const py = 8 + (c + r) * (tileH / 2);
        const cell = grid[r]?.[c];
        const zoneId = getZoneIdAt(r, c);

        let color = getZoneMeta(zoneId).groundColor;
        if (zoneId === 'siloam_water') {
          color = '#0EA5E9';
        } else if (cell) {
          if (cell.type === 'road' || cell.type === 'plaza') color = '#78716C';
          else if (cell.type === 'house') color = '#EA580C';
          else if (['temple', 'synagogue', 'golgotha', 'beatitudes', 'gethsemane'].includes(cell.type)) color = '#FACC15';
          else if (['well', 'aqueduct', 'fountain'].includes(cell.type)) color = '#38BDF8';
          else color = '#65A30D';
        }

        ctx.fillStyle = color;
        ctx.fillRect(px - 2, py - 1.5, 4, 3);
      }
    }
    ctx.restore();
  }, [grid, walkers]);

  const handleMinimapClick = (e) => {
    const canvas = minimapCanvasRef.current;
    if (!canvas || !window.tycoonViewport) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const normX = (clickX - canvas.width / 2) / (canvas.width / 2);
    const normY = (clickY - canvas.height / 2) / (canvas.height / 2);

    const worldX = normX * (MAP_SIZE * 42);
    const worldY = normY * (MAP_SIZE * 21) + 260;
    window.tycoonViewport.moveCenter(worldX, worldY);
    playSound('coin');
  };

  const handleZoom = (delta) => {
    if (window.tycoonViewport) {
      const curScale = window.tycoonViewport.scale.x;
      const nextScale = Math.min(2.1, Math.max(0.45, curScale + delta));
      window.tycoonViewport.scale.set(nextScale);
    }
  };

  const handleExecuteTrade = (route, mode) => {
    const curState = useTycoonStore.getState();
    const currentAmount = curState[route.resource] || 0;

    if (mode === 'Import') {
      if (curState.shekels < route.buyPrice) {
        setNotification(`세겔이 부족합니다 (필요: ${route.buyPrice} 세겔)`);
        return;
      }
      useTycoonStore.setState({
        shekels: curState.shekels - route.buyPrice,
        [route.resource]: currentAmount + route.batch
      });
      playSound('coin');
      setNotification(`[${route.city}] ${route.name} +${route.batch} 수입 완료`);
    } else {
      if (currentAmount < route.batch) {
        setNotification(`수출할 ${route.name} 재고가 부족합니다 (최소 ${route.batch})`);
        return;
      }
      useTycoonStore.setState({
        shekels: curState.shekels + route.sellPrice,
        [route.resource]: currentAmount - route.batch
      });
      playSound('coin');
      setNotification(`[${route.city}] ${route.name} ${route.batch}개 수출 (+${route.sellPrice} 세겔)`);
    }
  };

  const handleInvokeMiracle = (miracle) => {
    const curState = useTycoonStore.getState();
    if (curState.shekels < miracle.costShekels) {
      setNotification(`봉헌 예물이 부족합니다 (${miracle.costShekels} 세겔 필요)`);
      return;
    }

    if (miracle.isHouseUpgrade) {
      const nextGrid = curState.grid.map((row) =>
        row.map((cell) => {
          if (cell && cell.type === 'house' && (cell.level || 1) < 5) {
            return { ...cell, level: (cell.level || 1) + 1 };
          }
          return cell;
        })
      );
      useTycoonStore.setState({
        shekels: curState.shekels - miracle.costShekels,
        grid: nextGrid,
        faith: 100,
        population: curState.population + 35
      });
    } else if (miracle.effect) {
      useTycoonStore.setState(miracle.effect(curState));
    }

    playSound('shofar');
    setNotification(`[${miracle.title}] 축복이 온 예루살렘에 임했습니다.`);
    setAdvisorModalTab(null);
  };

  const handleDirectUpgradeHouse = () => {
    if (!inspectedTile || inspectedTile.type !== 'house') return;
    const curLvl = inspectedTile.level || 1;
    if (curLvl >= 5) return;
    const upgradeCost = curLvl * 25;

    if (shekels < upgradeCost) {
      setNotification(`증축 비용이 부족합니다 (${upgradeCost} 세겔 필요)`);
      return;
    }

    const nextGrid = grid.map((row) =>
      row.map((cell) => {
        if (cell && cell.r === inspectedTile.r && cell.c === inspectedTile.c) {
          return { ...cell, level: curLvl + 1 };
        }
        return cell;
      })
    );

    const nextTier = HOUSE_TIERS[curLvl] || HOUSE_TIERS[HOUSE_TIERS.length - 1];
    useTycoonStore.setState({
      shekels: shekels - upgradeCost,
      grid: nextGrid,
      population: population + 8
    });
    setInspectedTile({ ...inspectedTile, level: curLvl + 1 });
    spawnFloatingText(inspectedTile.r, inspectedTile.c, `${nextTier.name} 승급`, '#34D399');
    playSound('evolve');
  };

  const inspectedZone = inspectedTile ? getZoneMeta(getZoneIdAt(inspectedTile.r, inspectedTile.c)) : null;

  return (
    <div className="flex-1 flex flex-col w-full max-w-full h-full overflow-hidden select-none font-sans bg-[#1A130D] text-stone-900 relative">

      {/* 1. 상단 석회암·청동 HUD 바 */}
      <header className="w-full max-w-full px-2.5 sm:px-4 py-1.5 bg-gradient-to-b from-[#2F2015] to-[#1E140D] border-b border-[#C6A26B]/60 text-[#FAF0DC] flex items-center justify-between gap-1.5 z-30 shrink-0 shadow-lg">
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveScreen('home')}
            className="px-2.5 py-1 rounded-lg text-xs font-black bg-[#6B3E1E] hover:bg-[#824B24] text-[#FAF0DC] border border-[#C6A26B]/50 cursor-pointer active:scale-95 whitespace-nowrap"
          >
            ◀ 홈
          </button>
          <div className="hidden md:block">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-xs font-black text-amber-300 tracking-tight">{cityMetrics.cityTitle}</span>
              <span className="text-[10px] font-mono bg-amber-500/20 text-amber-200 px-1.5 rounded border border-amber-400/30 tabular-nums">
                번영 {cityMetrics.prosperityScore}%
              </span>
            </div>
            <span className="text-[10px] font-bold text-amber-200/75 block whitespace-nowrap">
              A.D. {year}년 · {SEASONS[seasonIdx]} · {isSabbath ? '안식일' : `${dayOfWeek}일차`}
            </span>
          </div>
        </div>

        {/* 7대 자원 HUD */}
        <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto hide-scrollbar py-0.5">
          <button
            onClick={() => setAdvisorModalTab('trade')}
            className="text-[11px] font-black text-amber-200 bg-black/45 hover:bg-black/65 px-2.5 py-1 rounded-full border border-amber-400/45 shrink-0 cursor-pointer flex items-center gap-1 tabular-nums"
          >
            <span>💰</span> <span>{shekels}</span>
          </button>

          <button
            onClick={() => setAdvisorModalTab('labor')}
            className="text-[11px] font-black text-sky-200 bg-black/45 hover:bg-black/65 px-2.5 py-1 rounded-full border border-sky-400/35 shrink-0 cursor-pointer flex items-center gap-1 tabular-nums"
          >
            <span>👥</span> <span>{population}명</span>
          </button>

          <span className="text-[11px] font-black text-emerald-200 bg-black/45 px-2 py-1 rounded-full border border-emerald-500/30 shrink-0 tabular-nums">
            🍞 {food}
          </span>
          <span className="text-[11px] font-black text-cyan-200 bg-black/45 px-2 py-1 rounded-full border border-cyan-500/30 shrink-0 tabular-nums">
            🐟 {fish}
          </span>
          <span className="text-[11px] font-black text-lime-200 bg-black/45 px-2 py-1 rounded-full border border-lime-500/30 shrink-0 tabular-nums hidden xs:inline-block">
            🫒 {oil}
          </span>
          <span className="text-[11px] font-black text-purple-200 bg-black/45 px-2 py-1 rounded-full border border-purple-500/30 shrink-0 tabular-nums hidden sm:inline-block">
            🍇 {wine}
          </span>
          <button
            onClick={() => setAdvisorModalTab('temple')}
            className="text-[11px] font-black text-amber-200 bg-black/45 hover:bg-black/65 px-2.5 py-1 rounded-full border border-amber-400/40 shrink-0 cursor-pointer tabular-nums"
          >
            🕊️ {faith}%
          </button>
        </div>

        {/* 시간대 & 배속 */}
        <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
          <button
            onClick={() => {
              playSound('coin');
              setTimeOfDay((prev) => (prev === 'day' ? 'sunset' : prev === 'sunset' ? 'night' : 'day'));
            }}
            className="px-2 py-1 rounded-lg text-[11px] font-bold bg-black/45 border border-[#C6A26B]/35 hover:bg-black/65 cursor-pointer"
            title="낮 / 노을 / 밤 조명 전환"
          >
            {timeOfDay === 'day' ? '☀️' : timeOfDay === 'sunset' ? '🌅' : '🌙'}
          </button>

          <div className="flex items-center bg-black/45 p-0.5 rounded-lg border border-[#C6A26B]/35">
            <button
              onClick={() => { playSound('coin'); setSimSpeed(simSpeed === 0 ? 1 : 0); }}
              className={`px-1.5 py-0.5 text-[10px] font-bold rounded cursor-pointer ${simSpeed === 0 ? 'bg-rose-600 text-white' : 'text-amber-200'}`}
            >
              {simSpeed === 0 ? '▶' : '❚❚'}
            </button>
            <button
              onClick={() => { playSound('coin'); setSimSpeed(simSpeed === 1 ? 2 : simSpeed === 2 ? 4 : 1); }}
              className="px-1.5 py-0.5 text-[10px] font-black text-amber-300 cursor-pointer tabular-nums"
            >
              {simSpeed || 1}x
            </button>
          </div>
        </div>
      </header>

      {/* 2. 신약 캠페인 & 원터치 액션 바 */}
      <div className="bg-[#EFE5D2] border-b border-[#C4AE88] px-2.5 sm:px-4 py-1 flex items-center justify-between gap-2 text-xs z-20 shrink-0">
        <div
          onClick={() => setShowQuestModal(true)}
          className="flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer hover:opacity-80"
        >
          <span className="text-sm shrink-0">📜</span>
          <div className="truncate">
            <span className="font-black text-[#6B3E1E] mr-1.5">[{activeQuest?.title}]</span>
            <span className="text-stone-700 font-bold text-[11px]">{activeQuest?.targetDesc}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
          {harvestBubbles.length > 0 && (
            <button
              onClick={handleHarvestAllBubbles}
              className="px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer shadow-sm"
            >
              전체 수확 ({harvestBubbles.length})
            </button>
          )}
          <button
            onClick={handleBuildRoyalShowcaseCity}
            className="px-2.5 py-0.5 rounded-md text-[10.5px] font-black bg-[#9A3412] text-white hover:bg-[#B45309] cursor-pointer"
          >
            AD 30 완성 샘플
          </button>
          <button
            onClick={() => { playSound('coin'); setAdvisorModalTab('labor'); }}
            className="px-2 py-0.5 rounded-md text-[10.5px] font-black bg-[#5C3A1E] text-amber-100 hover:bg-[#784B26] cursor-pointer"
          >
            내각
          </button>
          <button
            onClick={() => { playSound('coin'); setAdvisorModalTab('trade'); }}
            className="px-2 py-0.5 rounded-md text-[10.5px] font-black bg-[#B45309] text-white hover:bg-[#92400E] cursor-pointer"
          >
            교역
          </button>
          <button
            onClick={() => { playSound('coin'); setAdvisorModalTab('temple'); }}
            className="px-2 py-0.5 rounded-md text-[10.5px] font-black bg-[#3730A3] text-white hover:bg-[#4338CA] cursor-pointer hidden sm:inline-block"
          >
            축복
          </button>
        </div>
      </div>

      {/* 3. 메인 2.5D 아이소메트릭 디오라마 뷰포트 */}
      <div className="flex-1 relative overflow-hidden flex">

        {/* 좌측: 오버레이 & 줌 컨트롤 (상단 AD 30 상태 스트립과 겹치지 않도록 top-14 배치) */}
        <div className="absolute top-14 left-2.5 z-30 flex flex-col gap-1 bg-[#1E160E]/88 backdrop-blur-md p-1.5 rounded-xl border border-[#C6A26B]/45 shadow-lg">
          {[
            { id: 'normal', icon: '🌍', label: '일반' },
            { id: 'water', icon: '💧', label: '수자원' },
            { id: 'food', icon: '🍞', label: '식량망' },
            { id: 'faith', icon: '🕊️', label: '신앙망' }
          ].map((ov) => (
            <button
              key={ov.id}
              onClick={() => { playSound('coin'); setOverlayMode(ov.id); }}
              className={`px-2 py-1 rounded-lg text-[10.5px] font-black flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                overlayMode === ov.id
                  ? 'bg-amber-500 text-stone-950 shadow-xs'
                  : 'text-amber-100/80 hover:bg-white/10'
              }`}
            >
              <span>{ov.icon}</span>
              <span className="hidden sm:inline">{ov.label}</span>
            </button>
          ))}

          <div className="h-[1px] bg-[#C6A26B]/25 my-0.5" />
          <button onClick={() => handleZoom(0.22)} className="py-1 rounded-md bg-black/40 text-amber-200 hover:bg-black/60 text-xs font-black cursor-pointer">＋</button>
          <button onClick={() => handleZoom(-0.22)} className="py-1 rounded-md bg-black/40 text-amber-200 hover:bg-black/60 text-xs font-black cursor-pointer">－</button>
        </div>

        {/* 우측: AD 30 6대 구역 다이아몬드 미니맵 (top-14 배치로 겹침 0%) */}
        <div className="absolute top-14 right-2.5 z-30 hidden sm:flex flex-col items-center bg-[#1E160E]/88 backdrop-blur-md p-2 rounded-xl border border-[#C6A26B]/45 shadow-lg">
          <canvas
            ref={minimapCanvasRef}
            width={108}
            height={62}
            onClick={handleMinimapClick}
            className="cursor-pointer rounded-md"
          />
          <div className="flex items-center justify-between w-full px-1 mt-1 text-[9px] font-bold text-amber-200/80 whitespace-nowrap">
            <span>지형 지도</span>
            <button
              onClick={() => window.tycoonViewport && window.tycoonViewport.moveCenter(0, 260)}
              className="text-amber-400 hover:underline cursor-pointer"
            >
              중앙
            </button>
          </div>
        </div>

        {/* 보행자 말풍선 */}
        {selectedWalker && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-[#FAF3E6] border-2 border-[#8C6239] px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 max-w-xs w-[88vw]">
            <span className="text-xl shrink-0">
              {selectedWalker.type === 'jesus' ? '👑' : selectedWalker.type === 'disciple' ? '📜' : selectedWalker.type === 'pilgrim' ? '🕊️' : '🐪'}
            </span>
            <div className="flex-1 min-w-0 text-left">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#9A3412] block">
                {selectedWalker.name || '예루살렘 순례자'}
              </span>
              <p className="text-xs font-bold text-stone-800 break-keep">"{selectedWalker.thought}"</p>
            </div>
            <button onClick={() => setSelectedWalker(null)} className="text-xs text-stone-400 hover:text-stone-800 p-1 cursor-pointer">✕</button>
          </div>
        )}

        {/* 토스트 알림 */}
        {notification && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-40 bg-[#1E140D]/95 text-amber-200 text-xs font-bold px-4 py-2 rounded-full shadow-2xl border border-[#C6A26B]/60 whitespace-nowrap max-w-[90vw] truncate">
            {notification}
          </div>
        )}

        <GameEngine
          overlayMode={overlayMode}
          timeOfDay={timeOfDay}
          floatingEvents={floatingEvents}
          harvestBubbles={harvestBubbles}
          onHarvestBubbleClick={handleHarvestBubbleClick}
          onWalkerClick={(wInfo) => {
            playSound('coin');
            setSelectedWalker(wInfo);
          }}
        />
      </div>

      {/* 4. 하단 슬라이드 카드형 건설 독 */}
      <div className="w-full max-w-full z-30 shrink-0 bg-gradient-to-t from-[#19110B] via-[#261910] to-[#2B1D13] border-t border-[#C6A26B]/70 px-2.5 sm:px-4 py-2 shadow-2xl">
        <div className="max-w-5xl mx-auto w-full space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar py-0.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    playSound('hammer');
                    setIsBuildMenuOpen(true);
                    setActiveCategory(cat.id);
                    const first = Object.values(BUILDINGS).find((b) => b.category === cat.id);
                    if (first) setSelectedTool(first.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black shrink-0 transition-all cursor-pointer whitespace-nowrap ${
                    activeCategory === cat.id && selectedTool !== 'inspect' && selectedTool !== 'demolish'
                      ? 'bg-[#D97706] text-white shadow-xs'
                      : 'bg-black/45 text-amber-100/85 hover:bg-white/10'
                  }`}
                >
                  {cat.icon} {cat.label}
                </button>
              ))}
              <button
                onClick={() => { playSound('coin'); setSelectedTool('inspect'); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black shrink-0 cursor-pointer whitespace-nowrap ${
                  selectedTool === 'inspect' ? 'bg-sky-500 text-slate-950' : 'bg-sky-950/75 text-sky-200 border border-sky-500/30'
                }`}
              >
                🔍 조사
              </button>
              <button
                onClick={() => { playSound('hammer'); setSelectedTool('demolish'); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black shrink-0 cursor-pointer whitespace-nowrap ${
                  selectedTool === 'demolish' ? 'bg-rose-600 text-white' : 'bg-rose-950/75 text-rose-200 border border-rose-500/30'
                }`}
              >
                철거
              </button>
            </div>

            <button
              onClick={() => setIsBuildMenuOpen((prev) => !prev)}
              className="px-2.5 py-1 rounded-lg bg-black/50 text-amber-300 text-[11px] font-black border border-[#C6A26B]/35 shrink-0 cursor-pointer whitespace-nowrap"
            >
              {isBuildMenuOpen ? '▼ 접기' : '▲ 건축 열기'}
            </button>
          </div>

          {isBuildMenuOpen && (
            <>
              <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar py-0.5">
                {Object.values(BUILDINGS)
                  .filter((b) => b.category === activeCategory)
                  .map((b) => {
                    const isSelected = selectedTool === b.id;
                    return (
                      <button
                        key={b.id}
                        onClick={() => {
                          playSound('hammer');
                          setSelectedTool(b.id);
                        }}
                        className={`w-28 sm:w-32 shrink-0 p-2 rounded-xl border flex flex-col items-center justify-between text-center cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-stone-950 border-white shadow-md font-black'
                            : 'bg-black/45 text-[#FAF0DC] border-[#C6A26B]/35 hover:border-amber-400/70'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full px-0.5">
                          <span className="text-lg">{b.emoji || '🏛️'}</span>
                          <span className={`text-[9.5px] px-1.5 rounded font-mono font-bold ${isSelected ? 'bg-black/20 text-stone-950' : 'bg-white/10 text-amber-300'}`}>
                            {b.w}×{b.h}
                          </span>
                        </div>
                        <span className="text-[11px] font-black truncate w-full mt-1">{b.name}</span>
                        <span className={`text-[10px] font-mono font-bold mt-0.5 ${isSelected ? 'text-stone-900' : 'text-amber-300'}`}>
                          {b.cost} 세겔
                        </span>
                      </button>
                    );
                  })}
              </div>

              {selectedMeta && (
                <div className="text-[11px] font-bold text-amber-200/90 flex justify-between items-center gap-2 px-0.5">
                  <span className="truncate">
                    <b className="text-amber-300">{selectedMeta.name}:</b> {selectedMeta.desc}
                  </span>
                  <span className="font-mono text-stone-950 font-black shrink-0 bg-amber-400 px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap">
                    일손 {selectedMeta.workers || 0} · 유지 {selectedMeta.upkeep || 0}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 5. 예루살렘 내각 · 교역 · 축복 모달 */}
      {advisorModalTab && (
        <div className="fixed inset-0 z-[1250] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 select-none">
          <div className="w-full max-w-lg rounded-2xl bg-[#241810] border-2 border-[#C6A26B] p-5 shadow-2xl text-[#FAF0DC] space-y-4 max-h-[88vh] overflow-y-auto hide-scrollbar text-left">
            <div className="flex items-center justify-between border-b border-[#C6A26B]/30 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 block">JERUSALEM AD 30 COUNCIL</span>
                <h3 className="text-base font-black text-white">예루살렘 성읍 내각 · 교역소</h3>
              </div>
              <button onClick={() => setAdvisorModalTab(null)} className="text-sm text-amber-300 hover:text-white p-1 cursor-pointer">✕</button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'labor', label: '인구·안식일' },
                { id: 'trade', label: '대상 교역' },
                { id: 'temple', label: '성전 축복' }
              ].map((tItem) => (
                <button
                  key={tItem.id}
                  onClick={() => { playSound('coin'); setAdvisorModalTab(tItem.id); }}
                  className={`py-2 px-2 rounded-xl text-[11px] font-black border transition-all cursor-pointer truncate ${
                    advisorModalTab === tItem.id
                      ? 'bg-amber-500 text-stone-950 border-amber-300'
                      : 'bg-black/40 border-[#C6A26B]/25 text-amber-200/80'
                  }`}
                >
                  {tItem.label}
                </button>
              ))}
            </div>

            {advisorModalTab === 'labor' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-3 rounded-xl bg-black/40 border border-[#C6A26B]/25">
                    <span className="text-[10px] text-amber-300/70 block">상주 시민</span>
                    <span className="text-base font-black text-white">{population}명</span>
                  </div>
                  <div className="p-3 rounded-xl bg-black/40 border border-[#C6A26B]/25">
                    <span className="text-[10px] text-amber-300/70 block">절기 순례객</span>
                    <span className="text-base font-black text-sky-300">{pilgrims}/{pilgrimCapacity}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-black/40 border border-[#C6A26B]/25">
                    <span className="text-[10px] text-amber-300/70 block">도시 고용률</span>
                    <span className="text-base font-black text-emerald-400">{cityMetrics.employmentRate}%</span>
                  </div>
                  <div className="p-3 rounded-xl bg-black/40 border border-[#C6A26B]/25">
                    <span className="text-[10px] text-amber-300/70 block">안식일 상태</span>
                    <span className="text-sm font-black text-amber-300">
                      {isSabbath ? '안식일 진행 중' : sabbathBlessing ? '축복 (+20%)' : `${dayOfWeek}/7일차`}
                    </span>
                  </div>
                </div>
                <div className="flex justify-end pt-2 border-t border-[#C6A26B]/20">
                  <button
                    onClick={() => {
                      if (window.confirm('성읍을 초기 상태로 되돌리시겠습니까?')) {
                        resetGame();
                        setAdvisorModalTab(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-800 border border-rose-500/40 text-rose-200 text-[11px] font-bold cursor-pointer"
                  >
                    성읍 초기화
                  </button>
                </div>
              </div>
            )}

            {advisorModalTab === 'trade' && (
              <div className="space-y-2.5 text-xs">
                <span className="font-black text-amber-300 block">인접 성읍 대상(카라반) 교역로</span>
                {TRADE_ROUTES.map((route) => (
                  <div key={route.id} className="p-3 rounded-xl bg-black/40 border border-[#C6A26B]/25 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-black text-white flex items-center gap-1.5">
                        <span>{route.icon}</span>
                        <span className="truncate">{route.city}</span>
                        <span className="text-[10px] font-mono text-amber-300 shrink-0">(보유 {store[route.resource] || 0})</span>
                      </div>
                      <span className="text-[10.5px] text-amber-200/70 block truncate">{route.desc}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleExecuteTrade(route, 'Import')}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white font-bold text-[10.5px] cursor-pointer"
                      >
                        수입 (-{route.buyPrice})
                      </button>
                      <button
                        onClick={() => handleExecuteTrade(route, 'Export')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[10.5px] cursor-pointer"
                      >
                        수출 (+{route.sellPrice})
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {advisorModalTab === 'temple' && (
              <div className="space-y-2.5 text-xs">
                {SACRED_MIRACLES.map((m) => (
                  <div key={m.id} className="p-3.5 rounded-xl bg-black/40 border border-[#C6A26B]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <span className="font-black text-sm text-amber-300 block">{m.title}</span>
                      <p className="text-[11px] text-amber-100/85 leading-relaxed">{m.desc}</p>
                    </div>
                    <button
                      onClick={() => handleInvokeMiracle(m)}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs shrink-0 cursor-pointer"
                    >
                      봉헌 ({m.costShekels})
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. 신약 캠페인 퀘스트 모달 */}
      {showQuestModal && activeQuest && (
        <div className="fixed inset-0 z-[1200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 select-none">
          <div className="w-full max-w-sm rounded-2xl bg-[#FAF3E6] border-2 border-[#B45309] p-5 shadow-2xl text-left space-y-3">
            <div className="flex items-center gap-2 border-b border-[#D8C3A0] pb-2">
              <span className="text-2xl">📜</span>
              <div>
                <h3 className="text-sm sm:text-base font-black text-[#6B3E1E]">{activeQuest.title}</h3>
                <span className="text-[10.5px] text-amber-800 font-mono font-bold">{activeQuest.verse}</span>
              </div>
            </div>

            <p className="text-xs sm:text-sm font-bold leading-relaxed text-stone-800 break-keep">
              "{activeQuest.summary}"
            </p>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <span className="text-[11px] font-black text-amber-900 block">도시 건설 목표</span>
              <p className="text-xs font-bold text-stone-700">{activeQuest.targetDesc}</p>
            </div>

            <button
              onClick={() => { playSound('coin'); setShowQuestModal(false); }}
              className="w-full py-2.5 rounded-xl bg-[#9A3412] hover:bg-[#78350F] text-white font-black text-xs cursor-pointer"
            >
              확인하고 계속 건설하기
            </button>
          </div>
        </div>
      )}

      {/* 7. 건물 상세 인스펙터 모달 (지형 구역 시너지 + 말씀 + 고고학 노트 포함) */}
      {inspectedTile && (
        <div className="fixed inset-0 z-[1150] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 select-none">
          <div className="w-full max-w-xs rounded-2xl bg-[#FAF3E6] border-2 border-[#8C6239] p-4 shadow-2xl text-left space-y-3">
            <div className="flex justify-between items-center border-b border-[#D8C3A0] pb-1.5">
              <span className="font-black text-xs text-[#6B3E1E]">건축물 감독 보고서</span>
              <button onClick={() => setInspectedTile(null)} className="text-xs font-bold text-stone-400 hover:text-stone-700 p-1 cursor-pointer">✕</button>
            </div>

            {inspectedZone && (
              <div className="px-2.5 py-1.5 rounded-lg bg-[#EFE2CB] border border-[#D4B98C] text-[10.5px] font-bold text-[#5C3A1E]">
                위치: {inspectedZone.name} ({inspectedZone.bonusLabel})
              </div>
            )}

            {inspectedTile.type === 'house' ? (
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="text-3xl font-bold">{HOUSE_TIERS[(inspectedTile.level || 1) - 1]?.emoji || '🏠'}</span>
                  <div>
                    <span className="font-black text-stone-900 text-sm block">{HOUSE_TIERS[(inspectedTile.level || 1) - 1]?.name}</span>
                    <span className="text-[10.5px] text-amber-800 font-mono font-bold">주택 등급 Tier {inspectedTile.level || 1} / 5</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white border border-[#D8C3A0] space-y-1.5 text-[11px] font-bold text-stone-700">
                  <p>거주 시민: {HOUSE_TIERS[(inspectedTile.level || 1) - 1]?.pop}명</p>
                  <p>납부 세금: 매 턴 {HOUSE_TIERS[(inspectedTile.level || 1) - 1]?.tax} 세겔</p>
                  <p className="text-[#9A3412] pt-1.5 border-t border-amber-100 text-[10.5px] leading-snug">
                    {HOUSE_TIERS[(inspectedTile.level || 1) - 1]?.nextRequirementDesc}
                  </p>
                </div>

                {(inspectedTile.level || 1) < 5 && (
                  <button
                    onClick={handleDirectUpgradeHouse}
                    className="w-full py-2.5 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-black text-xs shadow-sm cursor-pointer"
                  >
                    즉시 증축 지원 ({(inspectedTile.level || 1) * 25} 세겔)
                  </button>
                )}
              </div>
            ) : (
              <div className="text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black text-sm text-stone-900 block">{BUILDINGS[inspectedTile.type]?.name}</span>
                  <span className="font-mono text-[10px] bg-stone-200 px-2 py-0.5 rounded font-bold">
                    {BUILDINGS[inspectedTile.type]?.w}×{BUILDINGS[inspectedTile.type]?.h}
                  </span>
                </div>
                <p className="text-stone-700 text-[11.5px] font-medium leading-relaxed">{BUILDINGS[inspectedTile.type]?.desc}</p>

                {BUILDINGS[inspectedTile.type]?.scripture && (
                  <p className="text-[#6B3E1E] text-[10.5px] bg-white p-2 rounded-lg border border-[#D8C3A0] font-bold">
                    {BUILDINGS[inspectedTile.type].scripture}
                  </p>
                )}

                {BUILDINGS[inspectedTile.type]?.archeology && (
                  <p className="text-stone-700 text-[10.5px] bg-amber-50 p-2.5 rounded-lg border border-amber-200 leading-relaxed">
                    <b>고고학 노트:</b> {BUILDINGS[inspectedTile.type].archeology}
                  </p>
                )}
              </div>
            )}

            <button
              onClick={() => { playSound('coin'); setInspectedTile(null); }}
              className="w-full py-2 rounded-xl bg-[#5C3A1E] hover:bg-[#452A14] text-white text-xs font-bold cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}