// src/components/JuboActivityGames.js
// 해성 유치부 주보 속면 우측 활동지(477x424) 전용 랜덤 벡터 SVG 게임 엔진
import React, { useMemo } from 'react';

export const ACTIVITY_MODES = [
  { id: 'trace', label: '따라쓰기 6칸' },
  { id: 'maze', label: '미로찾기' },
  { id: 'hidden', label: '숨은그림찾기' },
  { id: 'boardgame', label: '가정 보드게임' },
  { id: 'matching', label: '말씀 선 잇기' },
  { id: 'dottodot', label: '점 잇기·색칠' },
  { id: 'image', label: '이미지 업로드' }
];

const RANDOM_GAME_IDS = ['maze', 'hidden', 'boardgame', 'matching', 'dottodot'];

export function pickRandomActivityConfig(prevMode = '') {
  const pool = RANDOM_GAME_IDS.filter((id) => id !== prevMode);
  const nextMode = pool[Math.floor(Math.random() * pool.length)] || 'maze';
  const nextSeed = Math.floor(100000 + Math.random() * 899999);
  return { activityMode: nextMode, activitySeed: nextSeed };
}

// 결정적 난수 생성기 (미리보기와 인쇄 포털이 항상 100% 동일한 게임 판을 렌더링)
function createRng(seed) {
  let a = (Number(seed) || 101) >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// =====================================================================
// 공용 미니 벡터 아이콘 (흑백/컬러 인쇄 모두 선명하게 출력)
// =====================================================================
function MiniIcon({ type, size = 34 }) {
  switch (type) {
    case 'heart':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <path
            d="M18 30.5C18 30.5 5 22.4 5 12.8C5 8.5 8.3 5.5 12.2 5.5C14.8 5.5 16.9 6.9 18 8.9C19.1 6.9 21.2 5.5 23.8 5.5C27.7 5.5 31 8.5 31 12.8C31 22.4 18 30.5 18 30.5Z"
            fill="#F87171"
            stroke="#991B1B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'star':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <polygon
            points="18,4 22.1,12.6 31.5,13.9 24.7,20.4 26.3,29.8 18,25.3 9.7,29.8 11.3,20.4 4.5,13.9 13.9,12.6"
            fill="#FACC15"
            stroke="#A16207"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'cross':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <path
            d="M14.5 5H21.5V13.5H29V20.5H21.5V31H14.5V20.5H7V13.5H14.5V5Z"
            fill="#93C5FD"
            stroke="#1E40AF"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'sprout':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <path d="M18 30V15" stroke="#15803D" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M18 16C18 10 12 7 7 9C7 15 11.5 18.5 18 16Z"
            fill="#86EFAC"
            stroke="#15803D"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M18 15C18 9.5 24 6.5 29 8.5C29 14.5 24.5 18 18 15Z"
            fill="#4ADE80"
            stroke="#15803D"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'bible':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <rect x="7" y="6" width="22" height="24" rx="3" fill="#C4B5FD" stroke="#5B21B6" strokeWidth="2.2" />
          <line x1="12" y1="6" x2="12" y2="30" stroke="#5B21B6" strokeWidth="2" />
          <path d="M20.5 12V22M17 15.5H24" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'apple':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <path
            d="M18 11C13 8.5 7.5 12.5 8 19.5C8.5 26 13.5 30 18 28.5C22.5 30 27.5 26 28 19.5C28.5 12.5 23 8.5 18 11Z"
            fill="#FB7185"
            stroke="#9F1239"
            strokeWidth="2.1"
          />
          <path d="M18 11C18 8 19.8 6 22 5.5" stroke="#713F12" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M18.5 9.5C21 7 24.5 7.5 25.5 9.5C23 11 20.5 11 18.5 9.5Z" fill="#4ADE80" stroke="#15803D" strokeWidth="1.5" />
        </svg>
      );
    case 'church':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <path d="M18 5V11M15.5 7.5H20.5" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="18,11 6,20 30,20" fill="#FDBA74" stroke="#9A3412" strokeWidth="2.1" strokeLinejoin="round" />
          <rect x="9" y="20" width="18" height="11" fill="#FEF3C7" stroke="#9A3412" strokeWidth="2.1" />
          <path d="M15 31V25C15 23.3 16.3 22 18 22C19.7 22 21 23.3 21 25V31" fill="#F59E0B" stroke="#9A3412" strokeWidth="1.8" />
        </svg>
      );
    case 'music':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <path d="M14 25V10L27 7.5V22" fill="none" stroke="#0369A1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="11.5" cy="25.5" rx="4" ry="3" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
          <ellipse cx="24.5" cy="22.5" rx="4" ry="3" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
        </svg>
      );
    case 'crown':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <polygon
            points="6,27 8,12 14,18 18,9 22,18 28,12 30,27"
            fill="#FDE047"
            stroke="#A16207"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="6" y="26" width="24" height="3.5" rx="1.5" fill="#F59E0B" stroke="#A16207" strokeWidth="1.6" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 36 36">
          <path
            d="M11 26H26C29.3 26 31.5 23.8 31.5 21C31.5 18.4 29.5 16.3 26.8 16C26 11.8 22.3 9 18 9C13.6 9 10 12.2 9.5 16.4C6.8 17 5 19.1 5 21.5C5 24.1 7.4 26 11 26Z"
            fill="#E0F2FE"
            stroke="#0284C7"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

// =====================================================================
// 게임 1: 랜덤 미로찾기 (Iterative DFS -> 100% 해답 경로 보장)
// =====================================================================
function MazeGame({ seed, difficulty, sermonTitle, verseRef }) {
  const cols = difficulty === 'normal' ? 9 : 7;
  const rows = difficulty === 'normal' ? 6 : 5;

  const cells = useMemo(() => {
    const rng = createRng(seed);
    const grid = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => ({
        r,
        c,
        visited: false,
        top: true,
        right: true,
        bottom: true,
        left: true
      }))
    );

    const stack = [grid[0][0]];
    grid[0][0].visited = true;

    while (stack.length > 0) {
      const curr = stack[stack.length - 1];
      const neighbors = [];
      if (curr.r > 0 && !grid[curr.r - 1][curr.c].visited) neighbors.push(['top', grid[curr.r - 1][curr.c]]);
      if (curr.c < cols - 1 && !grid[curr.r][curr.c + 1].visited) neighbors.push(['right', grid[curr.r][curr.c + 1]]);
      if (curr.r < rows - 1 && !grid[curr.r + 1][curr.c].visited) neighbors.push(['bottom', grid[curr.r + 1][curr.c]]);
      if (curr.c > 0 && !grid[curr.r][curr.c - 1].visited) neighbors.push(['left', grid[curr.r][curr.c - 1]]);

      if (neighbors.length === 0) {
        stack.pop();
      } else {
        const [dir, next] = neighbors[Math.floor(rng() * neighbors.length)];
        if (dir === 'top') {
          curr.top = false;
          next.bottom = false;
        } else if (dir === 'right') {
          curr.right = false;
          next.left = false;
        } else if (dir === 'bottom') {
          curr.bottom = false;
          next.top = false;
        } else {
          curr.left = false;
          next.right = false;
        }
        next.visited = true;
        stack.push(next);
      }
    }

    grid[0][0].left = false;
    grid[rows - 1][cols - 1].right = false;
    return grid;
  }, [seed, cols, rows]);

  const padX = 48;
  const padY = 16;
  const boardW = 344;
  const boardH = 266;
  const cellW = boardW / cols;
  const cellH = boardH / rows;

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '10px 10px 8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <span style={{ background: '#EAF4E1', border: '1.5px solid #96C068', color: '#2F5A16', fontSize: 12, fontWeight: 900, padding: '3px 10px', borderRadius: 999 }}>
          말씀 미로찾기
        </span>
        <span style={{ fontSize: 11, fontWeight: 800, color: '#3F3F46', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          출발해서 교회까지 안전하게 길을 찾아가요!
        </span>
      </div>

      <svg width="440" height="298" viewBox="0 0 440 298" style={{ display: 'block', margin: '0 auto' }}>
        <rect x={padX} y={padY} width={boardW} height={boardH} rx="6" fill="#FCFDFA" />

        {/* 출발 표시 */}
        <g transform={`translate(4, ${padY + cellH / 2 - 20})`}>
          <rect x="0" y="0" width="38" height="22" rx="6" fill="#4F7A28" />
          <text x="19" y="15" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900">출발</text>
          <path d="M19 26 L36 26 M31 22 L36 26 L31 30" stroke="#4F7A28" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>

        {/* 도착 표시 */}
        <g transform={`translate(${padX + boardW + 6}, ${padY + boardH - cellH / 2 - 22})`}>
          <MiniIcon type="church" size={34} />
          <text x="17" y="44" textAnchor="middle" fill="#9A3412" fontSize="10.5" fontWeight="900">도착</text>
        </g>

        {/* 미로 벽 렌더링 */}
        {cells.map((row) =>
          row.map((cell) => {
            const x1 = padX + cell.c * cellW;
            const y1 = padY + cell.r * cellH;
            const x2 = x1 + cellW;
            const y2 = y1 + cellH;
            const lines = [];
            if (cell.top) lines.push(<line key="t" x1={x1} y1={y1} x2={x2} y2={y1} />);
            if (cell.right) lines.push(<line key="r" x1={x2} y1={y1} x2={x2} y2={y2} />);
            if (cell.bottom) lines.push(<line key="b" x1={x1} y1={y2} x2={x2} y2={y2} />);
            if (cell.left) lines.push(<line key="l" x1={x1} y1={y1} x2={x1} y2={y2} />);
            return (
              <g key={`${cell.r}_${cell.c}`} stroke="#3F6B22" strokeWidth="4.2" strokeLinecap="round">
                {lines}
              </g>
            );
          })
        )}
      </svg>

      <div style={{ background: '#F6FAF2', border: '1px solid #D4E6C5', borderRadius: 8, padding: '6px 10px', textAlign: 'center', fontSize: 10.8, fontWeight: 800, color: '#27272A' }}>
        미로를 통과하며 부모님과 함께 외쳐요: &quot;{sermonTitle || verseRef || '예수님 사랑해요!'}&quot;
      </div>
    </div>
  );
}

// =====================================================================
// 게임 2: 랜덤 숨은그림 찾기 (24칸 비겹침 배치 + 하단 체크 동그라미)
// =====================================================================
const ICON_POOL = [
  { id: 'heart', label: '하트' },
  { id: 'star', label: '별' },
  { id: 'cross', label: '십자가' },
  { id: 'sprout', label: '새싹' },
  { id: 'bible', label: '성경책' },
  { id: 'apple', label: '사과' },
  { id: 'church', label: '교회' },
  { id: 'music', label: '음표' },
  { id: 'crown', label: '왕관' },
  { id: 'cloud', label: '구름' }
];

function HiddenPictureGame({ seed, difficulty }) {
  const targetCount = difficulty === 'normal' ? 6 : 5;

  const { targetMeta, items } = useMemo(() => {
    const rng = createRng(seed);
    const shuffledTypes = shuffleWithRng(ICON_POOL, rng);
    const chosen = shuffledTypes[0];
    const distractors = shuffledTypes.slice(1);

    const totalSlots = 24; // 6 x 4
    const slotTypes = [];
    for (let i = 0; i < targetCount; i++) slotTypes.push(chosen.id);
    for (let i = targetCount; i < totalSlots; i++) {
      slotTypes.push(distractors[Math.floor(rng() * distractors.length)].id);
    }

    const mixed = shuffleWithRng(slotTypes, rng);
    const placed = mixed.map((iconType, idx) => {
      const col = idx % 6;
      const row = Math.floor(idx / 6);
      const jitterX = (rng() - 0.5) * 16;
      const jitterY = (rng() - 0.5) * 12;
      const rot = Math.round((rng() - 0.5) * 44);
      const size = Math.round(32 + rng() * 8);
      return {
        key: `${idx}_${iconType}`,
        type: iconType,
        x: 18 + col * 70 + jitterX,
        y: 12 + row * 64 + jitterY,
        rot,
        size
      };
    });

    return { targetMeta: chosen, items: placed };
  }, [seed, targetCount]);

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '10px 10px 8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#FFF7ED', border: '1.5px solid #FDBA74', borderRadius: 10, padding: '5px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ background: '#EA580C', color: '#FFFFFF', fontSize: 11, fontWeight: 900, padding: '2px 8px', borderRadius: 999 }}>
            숨은그림찾기
          </span>
          <span style={{ fontSize: 12, fontWeight: 900, color: '#431407' }}>
            숨어있는 [{targetMeta.label}] {targetCount}개를 찾아 동그라미 쳐요!
          </span>
        </div>
        <div style={{ width: 28, height: 28, background: '#FFFFFF', borderRadius: 6, border: '1px solid #FED7AA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <MiniIcon type={targetMeta.id} size={22} />
        </div>
      </div>

      <div style={{ position: 'relative', width: 446, height: 274, margin: '0 auto', background: '#FDFDFB', border: '1.5px dashed #CBD5E1', borderRadius: 12, overflow: 'hidden' }}>
        {items.map((it) => (
          <div
            key={it.key}
            style={{
              position: 'absolute',
              left: it.x,
              top: it.y,
              transform: `rotate(${it.rot}deg)`
            }}
          >
            <MiniIcon type={it.type} size={it.size} />
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '6px 10px' }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: '#475569' }}>찾은 개수 체크:</span>
        {Array.from({ length: targetCount }).map((_, idx) => (
          <span
            key={idx}
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              border: '1.8px solid #EA580C',
              background: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10.5,
              fontWeight: 900,
              color: '#C2410C'
            }}
          >
            {idx + 1}
          </span>
        ))}
      </div>
    </div>
  );
}

// =====================================================================
// 게임 3: 가족과 함께하는 주사위/가위바위보 보드게임 (12칸 S자 경로)
// =====================================================================
const FAMILY_MISSION_POOL = [
  '엄마·아빠 꼭 안아주기',
  '암송 말씀 함께 외우기',
  '주제 찬양 한 소절 부르기',
  '오늘 감사한 일 1가지 말하기',
  '예수님 사랑해요! 큰 소리로 외치기',
  '한 칸 앞으로 점프!',
  '가족 손잡고 10초 축복 기도',
  '손하트 만들어 서로 보여주기',
  '예쁜 미소 짓고 하이파이브!',
  '아빠·엄마 어깨 5번 주무르기',
  '오늘 들은 말씀 제목 말하기',
  '성경책에 뽀뽀하고 아멘!',
  '한 번 더 주사위 굴리기!',
  '가족 이름 부르며 축복해요!'
];

function FamilyBoardGame({ seed, month, verseRef }) {
  const tiles = useMemo(() => {
    const rng = createRng(seed);
    const picked = shuffleWithRng(FAMILY_MISSION_POOL, rng).slice(0, 10);
    // 10개 미션 중 1개는 이번 달 암송 말씀으로 자동 강조
    if (verseRef) {
      picked[2] = `${month}월 암송(${verseRef}) 외우기`;
    }
    const list = [
      { num: '출발', text: '가족 모두 모여 시작!', bg: '#DCFCE7', border: '#4ADE80', accent: '#166534' },
      ...picked.map((txt, i) => ({
        num: `${i + 1}`,
        text: txt,
        bg: i % 3 === 0 ? '#FEF9C3' : i % 3 === 1 ? '#EFF6FF' : '#FDF2F8',
        border: i % 3 === 0 ? '#FACC15' : i % 3 === 1 ? '#93C5FD' : '#F9A8D4',
        accent: i % 3 === 0 ? '#854D0E' : i % 3 === 1 ? '#1E40AF' : '#9D174D'
      })),
      { num: '도착', text: '예수님과 하이파이브! 성공!', bg: '#FFEDD5', border: '#FB923C', accent: '#9A3412' }
    ];
    return list;
  }, [seed, month, verseRef]);

  // S자 배치 순서: 1행(0,1,2,3) -> 2행(7,6,5,4) -> 3행(8,9,10,11)
  const displayOrder = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11];

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '10px 10px 8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <span style={{ background: '#F3E8FF', border: '1.5px solid #C084FC', color: '#6B21A8', fontSize: 12, fontWeight: 900, padding: '3px 10px', borderRadius: 999 }}>
          가정 신앙 보드게임
        </span>
        <span style={{ fontSize: 10.8, fontWeight: 800, color: '#52525B' }}>
          주사위 또는 가위바위보로 이긴 만큼 이동해요!
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gridTemplateRows: 'repeat(3, 1fr)',
          gap: 7,
          flex: 1,
          margin: '8px 0'
        }}
      >
        {displayOrder.map((tileIdx) => {
          const tile = tiles[tileIdx];
          return (
            <div
              key={tileIdx}
              style={{
                background: tile.bg,
                border: `1.8px solid ${tile.border}`,
                borderRadius: 10,
                padding: '5px 6px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    background: tile.accent,
                    padding: '1px 6px',
                    borderRadius: 999
                  }}
                >
                  {tile.num}
                </span>
                {tileIdx < 11 && (
                  <span style={{ fontSize: 10, fontWeight: 900, color: tile.accent }}>
                    {tileIdx === 3 || tileIdx === 7 ? '↓' : tileIdx >= 4 && tileIdx <= 6 ? '←' : '→'}
                  </span>
                )}
              </div>
              <div
                style={{
                  fontSize: 10.4,
                  fontWeight: 800,
                  lineHeight: 1.28,
                  color: '#18181B',
                  textAlign: 'center',
                  wordBreak: 'keep-all',
                  marginTop: 2
                }}
              >
                {tile.text}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '5px 10px', textAlign: 'center', fontSize: 10.5, fontWeight: 800, color: '#475569' }}>
        준비물: 단추·지우개(말) · 주사위가 없으면 가위바위보(이기면 2칸, 비기면 1칸)로 해요!
      </div>
    </div>
  );
}

// =====================================================================
// 게임 4: 말씀 짝짓기 (선 잇기)
// =====================================================================
const MATCHING_BANK = [
  { icon: 'bible', label: '하나님 말씀' },
  { icon: 'church', label: '예배드리는 교회' },
  { icon: 'music', label: '기쁨의 찬양' },
  { icon: 'heart', label: '예수님 사랑' },
  { icon: 'sprout', label: '자라나는 믿음' },
  { icon: 'cross', label: '구원의 십자가' },
  { icon: 'crown', label: '생명의 면류관' },
  { icon: 'star', label: '빛나는 어린이' }
];

function MatchingGame({ seed }) {
  const { leftItems, rightItems } = useMemo(() => {
    const rng = createRng(seed);
    const selected = shuffleWithRng(MATCHING_BANK, rng).slice(0, 4);
    let shuffledRight = shuffleWithRng(selected, rng);
    // 4개가 모두 일직선으로 매칭되는 경우 방지
    if (shuffledRight.every((r, idx) => r.icon === selected[idx].icon)) {
      shuffledRight = [shuffledRight[1], shuffledRight[2], shuffledRight[3], shuffledRight[0]];
    }
    return { leftItems: selected, rightItems: shuffledRight };
  }, [seed]);

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '10px 12px 8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <span style={{ background: '#E0F2FE', border: '1.5px solid #38BDF8', color: '#075985', fontSize: 12, fontWeight: 900, padding: '3px 10px', borderRadius: 999 }}>
          말씀 짝짓기
        </span>
        <span style={{ fontSize: 11, fontWeight: 800, color: '#3F3F46' }}>
          그림과 알맞은 말을 찾아 연필로 선을 이어보세요!
        </span>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', margin: '8px 0' }}>
        {leftItems.map((left, idx) => {
          const right = rightItems[idx];
          return (
            <div key={left.icon} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 64, height: 56, borderRadius: 12, background: '#F8FAFC', border: '1.8px solid #CBD5E1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MiniIcon type={left.icon} size={38} />
                </div>
                <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#38BDF8', border: '2px solid #0369A1', display: 'inline-block' }} />
              </div>

              <div style={{ flex: 1 }} />

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#FBBF24', border: '2px solid #B45309', display: 'inline-block' }} />
                <div style={{ width: 148, height: 52, borderRadius: 12, background: '#FFFBEB', border: '1.8px solid #FCD34D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13.5, fontWeight: 900, color: '#18181B' }}>
                  {right.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ background: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: 8, padding: '6px 10px', textAlign: 'center', fontSize: 10.8, fontWeight: 800, color: '#0C4A6E' }}>
        선을 다 이은 뒤 부모님과 함께 각 단어를 큰 소리로 읽어보아요!
      </div>
    </div>
  );
}

// =====================================================================
// 게임 5: 숫자 점 잇기 & 색칠하기
// =====================================================================
const DOT_SHAPES = [
  {
    name: '사랑의 하트',
    caption: '1번부터 12번까지 선을 잇고 예쁘게 색칠해요!',
    points: [
      [220, 96], [268, 52], [332, 68], [352, 126], [322, 186], [272, 232],
      [220, 272], [168, 232], [118, 186], [88, 126], [108, 68], [172, 52]
    ]
  },
  {
    name: '반짝이는 별',
    caption: '1번부터 10번까지 선을 이어 빛나는 별을 완성해요!',
    points: [
      [220, 34], [254, 114], [342, 122], [274, 178], [296, 264],
      [220, 218], [144, 264], [166, 178], [98, 122], [186, 114]
    ]
  },
  {
    name: '우리 교회',
    caption: '1번부터 9번까지 선을 이어 예쁜 교회를 완성해요!',
    points: [
      [220, 48], [336, 134], [308, 134], [308, 262], [248, 262],
      [248, 198], [192, 198], [192, 262], [132, 262], [132, 134], [104, 134]
    ]
  },
  {
    name: '생명의 면류관',
    caption: '1번부터 9번까지 선을 이어 반짝이는 면류관을 색칠해요!',
    points: [
      [96, 238], [108, 102], [168, 166], [220, 74], [272, 166],
      [332, 102], [344, 238], [260, 252], [180, 252]
    ]
  }
];

function DotToDotGame({ seed }) {
  const shape = useMemo(() => {
    const rng = createRng(seed);
    return DOT_SHAPES[Math.floor(rng() * DOT_SHAPES.length)];
  }, [seed]);

  const pts = shape.points;

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '10px 10px 8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <span style={{ background: '#FCE7F3', border: '1.5px solid #F472B6', color: '#9D174D', fontSize: 12, fontWeight: 900, padding: '3px 10px', borderRadius: 999 }}>
          점 잇기 &amp; 색칠
        </span>
        <span style={{ fontSize: 11, fontWeight: 800, color: '#3F3F46' }}>{shape.caption}</span>
      </div>

      <svg width="440" height="296" viewBox="0 0 440 296" style={{ display: 'block', margin: '0 auto', background: '#FFFEFA', border: '1.5px dashed #E2E8F0', borderRadius: 12 }}>
        {/* 연한 점선 가이드 (유치부 아이들이 방향을 잃지 않도록) */}
        <polygon
          points={pts.map(([x, y]) => `${x},${y}`).join(' ')}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="2"
          strokeDasharray="5 6"
        />
        {/* 1 -> 2 시작 화살표 힌트 */}
        <line x1={pts[0][0]} y1={pts[0][1]} x2={pts[1][0]} y2={pts[1][1]} stroke="#F472B6" strokeWidth="2.5" strokeDasharray="4 4" />

        {pts.map(([x, y], idx) => (
          <g key={idx}>
            <circle
              cx={x}
              cy={y}
              r={idx === 0 ? 11 : 9.5}
              fill={idx === 0 ? '#EC4899' : '#FFFFFF'}
              stroke={idx === 0 ? '#9D174D' : '#334155'}
              strokeWidth="2.2"
            />
            <text
              x={x}
              y={y + 4}
              textAnchor="middle"
              fontSize="11"
              fontWeight="900"
              fill={idx === 0 ? '#FFFFFF' : '#0F172A'}
            >
              {idx + 1}
            </text>
          </g>
        ))}
      </svg>

      <div style={{ background: '#FDF2F8', border: '1px solid #FBCFE8', borderRadius: 8, padding: '6px 10px', textAlign: 'center', fontSize: 10.8, fontWeight: 800, color: '#831843' }}>
        완성된 그림: [ {shape.name} ] — 좋아하는 색연필로 예쁘게 색칠해 보세요!
      </div>
    </div>
  );
}

// =====================================================================
// 통합 Activity Renderer
// =====================================================================
export default function JuboActivityGames({ mode, seed, difficulty = 'easy', data }) {
  if (mode === 'maze') {
    return (
      <MazeGame
        seed={seed}
        difficulty={difficulty}
        sermonTitle={data?.sermonTitle}
        verseRef={data?.verseRef}
      />
    );
  }
  if (mode === 'hidden') {
    return <HiddenPictureGame seed={seed} difficulty={difficulty} />;
  }
  if (mode === 'boardgame') {
    return <FamilyBoardGame seed={seed} month={data?.month || '12'} verseRef={data?.verseRef} />;
  }
  if (mode === 'matching') {
    return <MatchingGame seed={seed} />;
  }
  if (mode === 'dottodot') {
    return <DotToDotGame seed={seed} />;
  }
  return null;
}