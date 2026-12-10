// src/games/jerusalem/data/buildings.js
// AD 30 예루살렘 실측 지형 구역(B안) + 자유배치 2.5D 아이소메트릭 건축 카탈로그

export const JERUSALEM_ZONES = {
  temple_mount: {
    id: 'temple_mount',
    name: '성전산 (모리아산)',
    enName: 'TEMPLE MOUNT',
    elevation: 2,
    groundColor: '#EFE4CE',
    accentColor: '#D97706',
    bonusLabel: '신앙 +35% · 성전/회당/환전소 최적지',
    desc: '해발 743m의 거룩한 석회암 대지. 헤롯 제2성전과 솔로몬 행각, 안토니아 망대가 자리합니다.'
  },
  upper_city: {
    id: 'upper_city',
    name: '상부 도시 (시온산)',
    enName: 'UPPER CITY',
    elevation: 1,
    groundColor: '#E8D9BE',
    accentColor: '#4F46E5',
    bonusLabel: '귀족 세수 +25% · 중정 저택/다락방 최적지',
    desc: '제사장 가문과 귀족들이 거주하던 서쪽 고지대. 2층 중정 저택과 마가의 다락방이 번성합니다.'
  },
  tyropoeon: {
    id: 'tyropoeon',
    name: '티로포에온 시장 계곡',
    enName: 'TYROPOEON VALLEY',
    elevation: 0,
    groundColor: '#DFCCA9',
    accentColor: '#C2410C',
    bonusLabel: '장터·순례 수익 +40% · 상업/환전 중심지',
    desc: '다마스커스 문에서 실로암 못까지 성읍을 남북으로 관통하는 중앙 대로와 활기찬 장터 계곡입니다.'
  },
  city_of_david: {
    id: 'city_of_david',
    name: '다윗성 (하부 도시)',
    enName: 'CITY OF DAVID',
    elevation: 0,
    groundColor: '#D7C19A',
    accentColor: '#0E7490',
    bonusLabel: '수자원 반경 +1.5칸 · 서민 주거/공방 최적지',
    desc: '기혼샘과 실로암 못을 품은 유서 깊은 남쪽 구역. 물 공급이 풍부해 정착과 공방에 유리합니다.'
  },
  kidron_olives: {
    id: 'kidron_olives',
    name: '기드론 골짜기 · 감람산',
    enName: 'MOUNT OF OLIVES',
    elevation: 1,
    groundColor: '#C8BE8C',
    accentColor: '#4D7C0F',
    bonusLabel: '올리브·포도·밀 생산 +40% · 농원/기도처 최적지',
    desc: '성전산 동쪽 계곡 너머 완만한 감람산 기슭. 수백 년 된 올리브 과수원과 겟세마네 동산이 펼쳐집니다.'
  },
  golgotha_hill: {
    id: 'golgotha_hill',
    name: '북서 외곽 · 채석장 언덕',
    enName: 'NORTHWEST QUARRY',
    elevation: 1,
    groundColor: '#CBBCA6',
    accentColor: '#7C2D12',
    bonusLabel: '성지 신앙 +30% · 성문 교역/골고다 구역',
    desc: '성벽 바깥 북서쪽 석회암 채석장 구릉. 욥바·다마스커스 대상로가 합류하고 골고다 언덕이 솟아 있습니다.'
  },
  siloam_water: {
    id: 'siloam_water',
    name: '기혼샘 · 실로암 못',
    enName: 'POOL OF SILOAM',
    elevation: -1,
    groundColor: '#2E8B98',
    accentColor: '#38BDF8',
    bonusLabel: '예루살렘 천연 수원지 (수로 연결 기점)',
    desc: '히스기야 터널을 통해 흘러나온 맑은 생명수가 모이는 예루살렘 유일의 천연 샘과 정결 못입니다.'
  }
};

export const getZoneMeta = (zoneId) => JERUSALEM_ZONES[zoneId] || JERUSALEM_ZONES.city_of_david;

// =====================================================================
// 1. 6대 건축 카테고리
// =====================================================================
export const CATEGORIES = [
  {
    id: 'infra',
    label: '도로/수로',
    icon: '🛤️',
    themeColor: '#78350F',
    desc: '석회암 판석 대로와 기혼샘·실로암 생명수 공급망'
  },
  {
    id: 'housing',
    label: '주거/숙소',
    icon: '🏠',
    themeColor: '#B45309',
    desc: '1세기 유대 평지붕 가옥(5단계 진화)과 순례자 다락방'
  },
  {
    id: 'industry',
    label: '농원/공방',
    icon: '🫒',
    themeColor: '#4D7C0F',
    desc: '나귀 맷돌 밀밭, 석조 올리브 기름틀, 포도즙틀, 대상 하역장'
  },
  {
    id: 'market',
    label: '장터/환전',
    icon: '🍞',
    themeColor: '#C2410C',
    desc: '타분 화덕 빵집, 막달라 염장어전, 성전 제물·은전 환전소'
  },
  {
    id: 'holy',
    label: '성전/성지',
    icon: '🏛️',
    themeColor: '#B45309',
    desc: '헤롯 제2성전, 백색 회당, 겟세마네, 골고다 언덕'
  },
  {
    id: 'defense',
    label: '성벽/망대',
    icon: '🧱',
    themeColor: '#475569',
    desc: '헤롯식 다듬은 돌 성벽, 다마스커스 성문, 안토니아 파수 망대'
  }
];

// =====================================================================
// 2. AD 30 예루살렘 중동·신약 고증 24종 건축물 마스터 카탈로그
//    (기존 ID 100% 호환 + 1세기 실생활/공급망/AI 스프라이트 키 완비)
// =====================================================================
export const BUILDINGS = {
  // ── [1. 도로 / 수자원 인프라] ──
  road: {
    id: 'road',
    spriteKey: 'road',
    category: 'infra',
    name: '헤롯식 석회암 대로',
    emoji: '🛤️',
    cost: 5,
    upkeep: 0,
    w: 1,
    h: 1,
    workers: 0,
    desirability: 1,
    speedMultiplier: 1.5,
    audioTrigger: 'hammer',
    desc: '다듬은 유대 석회암 판석 도로. 순례자와 나귀 대상이 오가는 동선입니다. (드래그 연속 시공)',
    scripture: '마 3:3 "주의 길을 준비하라 그가 오실 길을 곧게 하라"',
    archeology: '티로포에온 계곡에 실제 깔렸던 두께 30cm 이상의 대형 석회암 판석과 배수로 구조입니다.'
  },
  aqueduct: {
    id: 'aqueduct',
    spriteKey: 'aqueduct',
    category: 'infra',
    name: '실로암 아치 수로',
    emoji: '🌉',
    cost: 12,
    upkeep: 1,
    w: 1,
    h: 1,
    workers: 1,
    desirability: 2,
    serviceRadius: 4.5,
    audioTrigger: 'hammer',
    desc: '기혼샘과 솔로몬 못의 물을 도성으로 끌어오는 석조 아치 수로. 주택 2단계 진화 필수 인프라입니다.',
    scripture: '요 9:7 "실로암 못에 가서 씻으라 하시니"',
    archeology: '경사를 활용한 중력식 석회암 아치 도수관으로, 예루살렘 상·하부 도시에 식수를 공급했습니다.'
  },
  well: {
    id: 'well',
    spriteKey: 'well',
    category: 'infra',
    name: '석조 공동 저수조',
    emoji: '💧',
    cost: 25,
    upkeep: 2,
    w: 1,
    h: 1,
    workers: 2,
    desirability: 2,
    serviceRadius: 4.0,
    audioTrigger: 'hammer',
    desc: '빗물과 수로 물을 저장하는 유대식 회반죽 지하 저수조(Cistern). 건기에도 맑은 물을 공급합니다.',
    scripture: '요 4:14 "내가 주는 물을 마시는 자는 영원히 목마르지 아니하리니"',
    archeology: '석회암 암반을 파고 방수 회반죽을 발라 우기 빗물을 저장하던 1세기 예루살렘 필수 식수 시설입니다.'
  },
  fountain: {
    id: 'fountain',
    spriteKey: 'fountain',
    category: 'infra',
    name: '미크베 정결례 수조',
    emoji: '⛲',
    cost: 75,
    upkeep: 5,
    w: 2,
    h: 2,
    workers: 4,
    desirability: 6,
    faithBonus: 12,
    pilgrimCapacity: 18,
    serviceRadius: 5.8,
    audioTrigger: 'coin',
    desc: '2x2 계단식 정결례 수조(Mikveh). 순례객이 성전에 오르기 전 정결예식을 행하며 5단계 저택 진화에 필수입니다.',
    scripture: '히 10:22 "마음에 뿌림을 받아 악한 양심으로부터 벗어나고 몸은 맑은 물로 씻음을 받았으니"',
    archeology: '성전산 남쪽 계단 앞과 상부 도시에서 수십 기가 발굴된 1세기 유대 특유의 분할 계단식 침수 정결 수조입니다.'
  },
  plaza: {
    id: 'plaza',
    spriteKey: 'plaza',
    category: 'infra',
    name: '성전 뜰 석조 광장',
    emoji: '⬜',
    cost: 15,
    upkeep: 1,
    w: 1,
    h: 1,
    workers: 0,
    desirability: 4,
    audioTrigger: 'hammer',
    desc: '백색 석회암으로 포장된 공공 광장. 도로 역할을 겸하며 주변 주거지의 품격과 순례 만족도를 높입니다.',
    scripture: '느 8:1 "모든 백성이 일제히 수문 앞 광장에 모여"',
    archeology: '예루살렘 상부 도시와 성전 남측 광장에 깔렸던 정사각 격자 석회암 포장 양식입니다.'
  },

  // ── [2. 주거 / 순례자 숙소] ──
  house: {
    id: 'house',
    spriteKey: 'house',
    category: 'housing',
    name: '유대 주거 구역',
    emoji: '🏠',
    cost: 15,
    upkeep: 0,
    w: 1,
    h: 1,
    workers: 0,
    desirability: 1,
    audioTrigger: 'hammer',
    desc: '베두인 천막에서 시작해 물·빵·올리브 기름·회당·미크베가 공급되면 5단계 상부 도시 대리석 저택으로 진화합니다.',
    scripture: '마 7:24 "그 집을 반석 위에 지은 지혜로운 사람 같으리니"',
    archeology: '평지붕 난간과 외벽 돌계단, 백색 반구형 돔, 중앙 안뜰(중정)을 갖춘 1세기 유대 산지 건축 양식입니다.'
  },

  // ── [3. 1세기 중동 농원 / 공방 / 물류] ──
  wheat_farm: {
    id: 'wheat_farm',
    spriteKey: 'wheat_farm',
    category: 'industry',
    name: '유대 보리밭 & 나귀 맷돌',
    emoji: '🌾',
    cost: 30,
    upkeep: 3,
    w: 2,
    h: 2,
    workers: 6,
    preferredZones: ['kidron_olives', 'city_of_david'],
    production: { resource: 'food', rate: 15 },
    desirability: -1,
    audioTrigger: 'hammer',
    desc: '2x2 계단식 보리·밀밭과 나귀가 돌리는 석조 맷돌(연자맷돌). 곡물을 빻아 타분 화덕 빵집으로 공급합니다.',
    scripture: '마 18:6 "연자 맷돌이 그 목에 달려서 깊은 바다에 빠뜨려지는 것이 나으니라"',
    archeology: '유럽식 풍차가 아닌, 1세기 팔레스타인에서 실제 사용한 현무암 원뿔형 연자맷돌(Donkey Mill) 구조입니다.'
  },
  fishery: {
    id: 'fishery',
    spriteKey: 'fishery',
    category: 'industry',
    name: '갈릴리 염장어 대상 하역장',
    emoji: '🐟',
    cost: 40,
    upkeep: 4,
    w: 2,
    h: 2,
    workers: 7,
    preferredZones: ['tyropoeon', 'golgotha_hill'],
    production: { resource: 'fish', rate: 13 },
    desirability: 0,
    audioTrigger: 'hammer',
    desc: '2x2 내륙 교역 하역장. 갈릴리 막달라에서 소금에 절여 나귀로 운반해 온 생선(타리케아)을 검수·보관합니다.',
    scripture: '마 4:19 "나를 따라오라 내가 너희를 사람을 낚는 어부가 되게 하리라"',
    archeology: '바다가 없는 해발 750m 예루살렘은 갈릴리 막달라(타리케아)의 염장어 가공품을 육로 대상으로 들여왔습니다.'
  },
  olive_grove: {
    id: 'olive_grove',
    spriteKey: 'olive_grove',
    category: 'industry',
    name: '감람산 올리브원 & 기름틀',
    emoji: '🫒',
    cost: 45,
    upkeep: 4,
    w: 2,
    h: 2,
    workers: 6,
    preferredZones: ['kidron_olives'],
    production: { resource: 'oil', rate: 10 },
    desirability: 2,
    audioTrigger: 'hammer',
    desc: '2x2 올리브 과수원과 겟세마네식 석조 기름틀. 안식일 등불 기름과 성전 등잔대 순수 기름을 생산합니다.',
    scripture: '마 25:4 "슬기 있는 자들은 그릇에 기름을 담아 등불과 함께 가져갔더니"',
    archeology: '감람산 기슭의 고목 올리브와 돌 추를 매단 목재 지렛대 압착기(겟세마네: 기름 짜는 틀)를 고증했습니다.'
  },
  vineyard: {
    id: 'vineyard',
    spriteKey: 'vineyard',
    category: 'industry',
    name: '유대 포도원 & 포도즙틀',
    emoji: '🍇',
    cost: 50,
    upkeep: 5,
    w: 2,
    h: 2,
    workers: 7,
    preferredZones: ['kidron_olives', 'golgotha_hill'],
    production: { resource: 'wine', rate: 8 },
    desirability: 2,
    audioTrigger: 'hammer',
    desc: '2x2 돌담 계단식 포도원과 암반 포도즙틀(Gat). 유월절 만찬과 상부 도시 저택에 최상급 포도주를 공급합니다.',
    scripture: '마 21:33 "한 집 주인이 포도원을 만들어 산울타리로 두르고 거기에 즙 짜는 틀을 만들고 망대를 짓고"',
    archeology: '석회암 암반을 파서 발로 밟아 즙을 내리고 점토 암포라에 발효시키던 고대 유대 포도원입니다.'
  },
  granary: {
    id: 'granary',
    spriteKey: 'granary',
    category: 'industry',
    name: '토기 저장고 & 등잔 공방',
    emoji: '🏺',
    cost: 65,
    upkeep: 4,
    w: 2,
    h: 2,
    workers: 4,
    preferredZones: ['city_of_david'],
    storageBonus: { food: 150, fish: 80 },
    desirability: 0,
    audioTrigger: 'hammer',
    desc: '2x2 점토 돔 저장고 및 헤롯식 등잔 가마. 안식일과 3대 절기 대비 식량·기름 비축 한도를 대폭 늘립니다.',
    scripture: '마 13:30 "곡식은 모아 내 곳간에 넣으라"',
    archeology: '습기를 차단한 원통형 점토 저장고와 1세기 예루살렘 특산품인 헤롯식 토기 등잔(Herodian Lamp) 가마입니다.'
  },
  caravan: {
    id: 'caravan',
    spriteKey: 'caravan',
    category: 'industry',
    name: '대상 숙소 (카라반사라이)',
    emoji: '🐪',
    cost: 85,
    upkeep: 6,
    w: 2,
    h: 2,
    workers: 8,
    preferredZones: ['tyropoeon', 'golgotha_hill'],
    tradeTaxBonus: 34,
    pilgrimCapacity: 24,
    desirability: 0,
    audioTrigger: 'coin',
    desc: '2x2 중동식 아치 중정 대상 숙소. 원거리 순례객과 낙타 무역상을 수용해 절기 수익과 물류를 극대화합니다.',
    scripture: '눅 2:7 "여관에 있을 곳이 없음이러라"',
    archeology: '1층 마구간과 2층 순례자 객실이 중앙 안뜰을 감싸는 고대 근동 카라반사라이(Khan) 건축입니다.'
  },

  // ── [4. 장터 / 타분 화덕 / 성전 환전] ──
  bread_market: {
    id: 'bread_market',
    spriteKey: 'bread_market',
    category: 'market',
    name: '타분 화덕 빵 장터',
    emoji: '🍞',
    cost: 50,
    upkeep: 3,
    w: 2,
    h: 2,
    workers: 4,
    preferredZones: ['tyropoeon', 'city_of_david'],
    serviceRadius: 5.2,
    tradeTaxBonus: 14,
    audioTrigger: 'coin',
    desc: '2x2 중동식 돔 화덕(Tabun) 빵집과 장터. 매일 무교병과 보리떡을 구워 가옥과 순례객에게 배급합니다.',
    scripture: '요 6:35 "나는 생명의 떡이니 내게 오는 자는 결코 주리지 아니할 터이요"',
    archeology: '점토 반구형 화덕 내벽에 납작한 반죽을 붙여 구워내던 1세기 팔레스타인 일상의 중심 공간입니다.'
  },
  fish_market: {
    id: 'fish_market',
    spriteKey: 'fish_market',
    category: 'market',
    name: '티로포에온 어물 · 향신료전',
    emoji: '🐟',
    cost: 65,
    upkeep: 4,
    w: 2,
    h: 2,
    workers: 5,
    preferredZones: ['tyropoeon'],
    serviceRadius: 5.2,
    tradeTaxBonus: 18,
    audioTrigger: 'coin',
    desc: '2x2 아치형 천막 바자르. 갈릴리 염장 생선과 유향·몰약·향신료를 거래해 주택을 4단계로 격상시킵니다.',
    scripture: '눅 24:42 "이에 구운 생선 한 토막을 드리니"',
    archeology: '직조된 천막 차양 아래 석조 아치 상점이 줄지어 섰던 예루살렘 중앙 계곡 시장(수크) 양식입니다.'
  },
  sacrifice_market: {
    id: 'sacrifice_market',
    spriteKey: 'sacrifice_market',
    category: 'market',
    name: '성전 제물 검수 장터',
    emoji: '🕊️',
    cost: 85,
    upkeep: 5,
    w: 2,
    h: 2,
    workers: 6,
    preferredZones: ['temple_mount', 'tyropoeon'],
    serviceRadius: 5.5,
    tradeTaxBonus: 28,
    pilgrimCapacity: 16,
    desirability: 0,
    audioTrigger: 'coin',
    desc: '2x2 제물 검수소. 베들레헴에서 온 흠 없는 어린양과 산비둘기를 절기 순례객에게 공정하게 공급합니다.',
    scripture: '마 21:12 "성전 안에서 매매하는 모든 사람들을 내쫓으시며"',
    archeology: '유월절마다 수십만 순례객이 먼 길에 데려오기 어려운 제물을 성전 인근에서 검수받아 구입했습니다.'
  },
  money_changer: {
    id: 'money_changer',
    spriteKey: 'money_changer',
    category: 'market',
    name: '두로 세겔 환전소',
    emoji: '⚖️',
    cost: 110,
    upkeep: 5,
    w: 1,
    h: 1,
    workers: 3,
    preferredZones: ['temple_mount', 'tyropoeon'],
    tradeTaxBonus: 42,
    desirability: 1,
    audioTrigger: 'coin',
    desc: '로마 데나리온을 성전세 납부용 순은 두로 세겔로 환전합니다. 절기마다 막대한 세수 수익을 올립니다.',
    scripture: '마 17:24 "반 세겔 받는 자들이 베드로에게 나아와 이르되"',
    archeology: '우상 형상이 새겨진 로마 화폐 대신 순도 94% 이상의 두로(Tyre) 은전 세겔만 성전세로 허용되었습니다.'
  },

  // ── [5. 성전 / 신약 성지] ──
  synagogue: {
    id: 'synagogue',
    spriteKey: 'synagogue',
    category: 'holy',
    name: '유대 백색 회당',
    emoji: '🕍',
    cost: 130,
    upkeep: 7,
    w: 2,
    h: 2,
    workers: 6,
    preferredZones: ['upper_city', 'city_of_david'],
    faithBonus: 26,
    serviceRadius: 6.2,
    audioTrigger: 'shofar',
    desc: '2x2 석회암 열주 회당. 안식일에 토라 두루마리를 강론하고 주변 가옥을 4단계 저택으로 진화시킵니다.',
    scripture: '눅 4:16 "안식일에 늘 하시던 대로 회당에 들어가사 성경을 읽으려고 서시매"',
    archeology: '삼면 석조 계단 좌석과 중앙 비마(낭독대), 토라 궤가 배치된 1세기 유대 회당(테오도토스 비문 고증)입니다.'
  },
  beatitudes: {
    id: 'beatitudes',
    spriteKey: 'beatitudes',
    category: 'holy',
    name: '마가의 다락방 (초대교회)',
    emoji: '🕯️',
    cost: 150,
    upkeep: 6,
    w: 2,
    h: 2,
    workers: 4,
    preferredZones: ['upper_city'],
    faithBonus: 32,
    pilgrimCapacity: 26,
    serviceRadius: 6.2,
    desirability: 5,
    audioTrigger: 'shofar',
    desc: '2x2 상부 도시 2층 석조 다락방. 유월절 최후의 만찬과 오순절 성령 강림의 현장으로 순례객 수용과 신앙을 높입니다.',
    scripture: '행 1:13 "들어가 그들이 유하는 다락방으로 올라가니"',
    archeology: '시온산 상부 도시 2층 외부 계단으로 오르는 넓은 연회실(Cenacle) 구조로, 120명이 함께 기도할 수 있었습니다.'
  },
  gethsemane: {
    id: 'gethsemane',
    spriteKey: 'gethsemane',
    category: 'holy',
    name: '겟세마네 기도 동산',
    emoji: '🌳',
    cost: 185,
    upkeep: 6,
    w: 2,
    h: 2,
    workers: 4,
    preferredZones: ['kidron_olives'],
    faithBonus: 36,
    serviceRadius: 6.5,
    desirability: 5,
    audioTrigger: 'shofar',
    desc: '2x2 감람산 고목 올리브 동산과 기도 바위. 성전산이 정면으로 바라다보이는 묵상과 기도의 처소입니다.',
    scripture: '눅 22:44 "힘쓰고 애써 더욱 간절히 기도하시니"',
    archeology: '기드론 골짜기 동쪽 감람산 초입의 석회암 기도 암반과 수령 수백 년 올리브 나무 숲입니다.'
  },
  golgotha: {
    id: 'golgotha',
    spriteKey: 'golgotha',
    category: 'holy',
    name: '골고다 언덕 · 빈 무덤',
    emoji: '✝️',
    cost: 240,
    upkeep: 8,
    w: 2,
    h: 2,
    workers: 5,
    preferredZones: ['golgotha_hill'],
    faithBonus: 52,
    serviceRadius: 7.8,
    desirability: 4,
    audioTrigger: 'shofar',
    desc: '2x2 성벽 밖 채석장 암반과 돌문 무덤. 십자가 대속과 부활의 소망을 선포해 도성 신앙도를 크게 끌어올립니다.',
    scripture: '마 28:6 "그가 여기 계시지 않고 그가 말씀하시던 대로 살아나셨느니라"',
    archeology: '예루살렘 북서 성벽 밖 채석장 절벽(해골 바위)과 둥근 굴림돌 입구를 갖춘 1세기 유대 바위 무덤입니다.'
  },
  temple: {
    id: 'temple',
    spriteKey: 'temple',
    category: 'holy',
    name: '헤롯 제2성전 (대성전)',
    emoji: '👑',
    cost: 480,
    upkeep: 22,
    w: 3,
    h: 3,
    workers: 18,
    preferredZones: ['temple_mount'],
    faithBonus: 85,
    pilgrimCapacity: 60,
    serviceRadius: 11.0,
    desirability: 10,
    audioTrigger: 'shofar',
    desc: '3x3 예루살렘의 심장! 순백 대리석과 황금 문, 솔로몬 행각, 놋번제단을 갖춘 대성전. 성전산 랜드마크 구역 건설 시 축복 극대화.',
    scripture: '시 122:1 "여호와의 집에 올라가자 할 때에 내가 기뻐하였도다"',
    archeology: '요세푸스가 "멀리서 보면 눈 덮인 산과 황금빛이 어우러진 듯하다"고 기록한 AD 30년 헤롯 성전(헤이칼)입니다.'
  },

  // ── [6. 성벽 / 성문 / 치안] ──
  wall: {
    id: 'wall',
    spriteKey: 'wall',
    category: 'defense',
    name: '헤롯식 석회암 성벽',
    emoji: '🧱',
    cost: 18,
    upkeep: 1,
    w: 1,
    h: 1,
    workers: 1,
    desirability: 1,
    audioTrigger: 'hammer',
    desc: '가장자리를 정교하게 다듬은 헤롯식 거석 성벽. 도성을 수호합니다. (드래그 연속 시공)',
    scripture: '시 51:18 "예루살렘 성을 쌓으소서"',
    archeology: '접착제 없이 정밀한 마름돌(Ashlar) 맞물림과 상단 흉벽으로 쌓아 올린 제2성벽 양식입니다.'
  },
  gate: {
    id: 'gate',
    spriteKey: 'gate',
    category: 'defense',
    name: '다마스커스 석조 성문',
    emoji: '🚪',
    cost: 45,
    upkeep: 3,
    w: 2,
    h: 1,
    workers: 4,
    tradeTaxBonus: 20,
    pilgrimCapacity: 15,
    desirability: 2,
    audioTrigger: 'hammer',
    desc: '2x1 이중 아치 석조 성문. 도로와 자동 연결되며 순례자 유입량과 통행 세수를 늘립니다.',
    scripture: '시 100:4 "감사함으로 그의 문에 들어가며"',
    archeology: '북쪽 갈릴리·다마스커스 가도에서 예루살렘으로 진입하는 핵심 아치 관문입니다.'
  },
  tower: {
    id: 'tower',
    spriteKey: 'tower',
    category: 'defense',
    name: '안토니아 파수 망대',
    emoji: '🗼',
    cost: 75,
    upkeep: 5,
    w: 1,
    h: 1,
    workers: 5,
    preferredZones: ['temple_mount', 'upper_city'],
    serviceRadius: 6.5,
    desirability: 2,
    audioTrigger: 'hammer',
    desc: '성전과 도성 치안·화재를 감시하는 석조 사각 망대. 절기 혼잡 시 도성 질서를 유지합니다.',
    scripture: '사 62:6 "예루살렘이여 내가 너의 성벽 위에 파수꾼을 두었나니"',
    archeology: '성전산 북서쪽 모퉁이에서 성전 뜰을 내려다보던 헤롯의 요새 망대(파사엘·안토니아 양식)입니다.'
  }
};

// =====================================================================
// 3. 1세기 중동·유대 5단계 주택 진화 트리 (유럽식 기와 제거 -> 평지붕/백색돔/중정)
// =====================================================================
export const HOUSE_TIERS = [
  {
    level: 1,
    tierId: 'tent',
    name: '유목민 염소털 장막',
    emoji: '⛺',
    title: '절기 순례자의 임시 장막',
    pop: 5,
    tax: 4,
    requirementsDesc: '도로 또는 광장 인접 배치',
    nextRequirementDesc: '실로암 수로 또는 공동 저수조 연결 시 흙벽돌집으로 진화',
    archeology: '광야와 절기 순례객들이 성읍 외곽에 치던 짙은 갈색 염소털 직물 천막입니다.'
  },
  {
    level: 2,
    tierId: 'mudbrick',
    name: '갈릴리 흙벽돌 평지붕집',
    emoji: '🛖',
    title: '장인과 농부의 1층 평지붕 가옥',
    pop: 12,
    tax: 10,
    requirementsDesc: '식수 공급 (수로 또는 저수조 연결)',
    nextRequirementDesc: '타분 화덕 빵 장터 개설 및 식량 비축 시 석회암 가옥으로 진화',
    archeology: '햇볕에 말린 진흙 벽돌, 돌출된 종려나무 서까래, 외벽 나무 사다리가 달린 서민 가옥입니다.'
  },
  {
    level: 3,
    tierId: 'limestone',
    name: '다윗성 석회암 테라스 가옥',
    emoji: '🏠',
    title: '예루살렘 시민의 석조 평지붕 가옥',
    pop: 26,
    tax: 24,
    requirementsDesc: '식수 + 타분 화덕 빵 공급',
    nextRequirementDesc: '어물전(생선) + 올리브 기름 + 유대 회당 연결 시 2층 중정 저택으로 진화',
    archeology: '신명기 율법(신 22:8)에 따라 옥상 난간과 외부 돌계단, 천막 차양을 갖춘 예루살렘 표준 석회암 가옥입니다.'
  },
  {
    level: 4,
    tierId: 'villa',
    name: '시온산 2층 중정 돔 저택',
    emoji: '🏡',
    title: '상인과 서기관의 중정 저택',
    pop: 56,
    tax: 58,
    requirementsDesc: '식수 + 빵 + 생선 + 올리브 기름 + 회당 율법 교육',
    nextRequirementDesc: '미크베 정결 수조 + 포도주 + 신앙 70 이상 시 상부 도시 대리석 저택으로 진화',
    archeology: '중앙 안뜰(중정)을 아치 회랑이 감싸고 옥상에 백색 석회암 반구형 돔이 올라간 중동 귀족 가옥입니다.'
  },
  {
    level: 5,
    tierId: 'palace',
    name: '상부 도시 대제사장 대리석 저택',
    emoji: '🏛️',
    title: '예루살렘 최고위 중정 궁정 (최고 등급)',
    pop: 120,
    tax: 135,
    requirementsDesc: '식수 + 미크베 + 빵 + 생선 + 올리브유 + 포도주 + 회당 + 성전 신앙 70+',
    nextRequirementDesc: '예루살렘 상부 도시의 번영을 상징하는 최고 등급 저택입니다.',
    archeology: '실제 예루살렘 유대인 지구(헤롯 쿼터)에서 발굴된 프레스코 벽화, 원주 중정, 개인 미크베를 갖춘 최고급 석조 저택입니다.'
  }
];

export const getBuildingMeta = (id) => BUILDINGS[id] || null;
export const getHouseTierMeta = (level) => HOUSE_TIERS[Math.max(1, Math.min(5, level || 1)) - 1] || HOUSE_TIERS[0];

export const evaluateHouseEvolution = (env) => {
  const { hasRoad, hasWater, hasMarket, hasHoly, hasFountain, food = 0, fish = 0, oil = 0, wine = 0, faith = 0 } = env;
  if (!hasRoad || !hasWater) return 1;
  if (!hasMarket || food < 8) return 2;
  if (!hasHoly || fish < 5 || oil < 4) return 3;
  if (!hasFountain || wine < 3 || faith < 70) return 4;
  return 5;
};