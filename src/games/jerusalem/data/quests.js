// src/games/jerusalem/data/quests.js
// AD 30 신약 복음서 7대 챕터 캠페인 + 경영 딜레마 선택지 이벤트 카드

export const MATTHEW_CAMPAIGN = [
  {
    chapter: 1,
    title: '제1장 · 실로암 생명수와 다윗성의 정착',
    verse: '요 9:7 · 마 3:3',
    summary: '기혼샘에서 흘러나온 맑은 물을 실로암 수로와 석조 저수조로 연결해 순례자들이 정착할 터전을 마련하세요.',
    targetDesc: '실로암 아치 수로 2개와 석조 공동 저수조 1개를 건설하세요.',
    checkTarget: (grid) => {
      let aqua = 0;
      let wells = 0;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c]?.type === 'aqueduct' && grid[r][c]?.isRoot) aqua++;
          if (grid[r][c]?.type === 'well' && grid[r][c]?.isRoot) wells++;
        }
      }
      return aqua >= 2 && wells >= 1;
    },
    rewardShekels: 160,
    rewardFaith: 20
  },
  {
    chapter: 2,
    title: '제2장 · 갈릴리 대상로와 일용할 양식',
    verse: '마 4:19 · 마 6:11',
    summary: '갈릴리 막달라의 염장 생선과 유대 보리떡이 예루살렘 장터에 넉넉히 공급되어 백성들이 안식일을 준비합니다.',
    targetDesc: '갈릴리 염장어 하역장 1개와 유대 주거 구역 4채 이상을 건설하세요.',
    checkTarget: (grid) => {
      let fishDepot = 0;
      let houses = 0;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c]?.type === 'fishery' && grid[r][c]?.isRoot) fishDepot++;
          if (grid[r][c]?.type === 'house' && grid[r][c]?.isRoot) houses++;
        }
      }
      return fishDepot >= 1 && houses >= 4;
    },
    rewardShekels: 220,
    rewardFaith: 25
  },
  {
    chapter: 3,
    title: '제3장 · 안식일 회당과 감람산 등불 기름',
    verse: '눅 4:16 · 마 25:4',
    summary: '안식일이 되면 모든 집에 등불이 켜지고 백성들이 백색 회당에 모여 토라의 말씀을 듣습니다.',
    targetDesc: '감람산 올리브원 1개와 유대 백색 회당 1개를 세우세요.',
    checkTarget: (grid) => {
      let olive = 0;
      let syn = 0;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c]?.type === 'olive_grove' && grid[r][c]?.isRoot) olive++;
          if (grid[r][c]?.type === 'synagogue' && grid[r][c]?.isRoot) syn++;
        }
      }
      return olive >= 1 && syn >= 1;
    },
    rewardShekels: 280,
    rewardFaith: 30
  },
  {
    chapter: 4,
    title: '제4장 · 티로포에온 장터와 순례객 맞이',
    verse: '마 9:13 · 눅 2:7',
    summary: '유월절과 오순절을 앞두고 각지에서 순례객이 몰려옵니다. 대상 숙소와 타분 화덕 빵 장터, 미크베 정결 수조를 갖추세요.',
    targetDesc: '대상 숙소(카라반) 1개와 미크베 정결례 수조 1개를 건설하세요.',
    checkTarget: (grid) => {
      let caravan = 0;
      let mikveh = 0;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c]?.type === 'caravan' && grid[r][c]?.isRoot) caravan++;
          if (grid[r][c]?.type === 'fountain' && grid[r][c]?.isRoot) mikveh++;
        }
      }
      return caravan >= 1 && mikveh >= 1;
    },
    rewardShekels: 360,
    rewardFaith: 35
  },
  {
    chapter: 5,
    title: '제5장 · 오병이어의 나눔과 상부 도시 번영',
    verse: '마 14:19~20',
    summary: '보리떡과 물고기가 차고 넘치며, 마가의 다락방에 모인 성도들이 기쁨으로 떡을 뗍니다.',
    targetDesc: '마가의 다락방 1개를 세우고 도시 인구 80명, 식량 60 이상을 달성하세요.',
    checkTarget: (grid, res) => {
      let upper = false;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c]?.type === 'beatitudes' && grid[r][c]?.isRoot) upper = true;
        }
      }
      return upper && res.population >= 80 && res.food >= 60;
    },
    rewardShekels: 480,
    rewardFaith: 45
  },
  {
    chapter: 6,
    title: '제6장 · 호산나 입성과 성전산의 영광',
    verse: '마 21:9 · 시 122:1',
    summary: '북동쪽 성전산(모리아산) 위에 순백 대리석과 황금 문으로 빛나는 헤롯 제2성전을 봉헌하여 만민이 기도하는 집으로 세우세요.',
    targetDesc: '헤롯 제2성전(3x3)을 완공하고 도시 신앙도 80% 이상을 달성하세요.',
    checkTarget: (grid, res) => {
      let temple = false;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c]?.type === 'temple' && grid[r][c]?.isRoot) temple = true;
        }
      }
      return temple && res.faith >= 80;
    },
    rewardShekels: 750,
    rewardFaith: 55
  },
  {
    chapter: 7,
    title: '제7장 · 겟세마네와 골고다, 부활의 새 아침',
    verse: '마 28:19~20',
    summary: '감람산 겟세마네의 기도와 성벽 밖 골고다·빈 무덤의 부활 소망이 예루살렘에서 땅끝까지 퍼져 나갑니다.',
    targetDesc: '겟세마네 동산과 골고다·빈 무덤을 세우고 인구 150명 이상을 달성하세요.',
    checkTarget: (grid, res) => {
      let geth = false;
      let gol = false;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c]?.type === 'gethsemane' && grid[r][c]?.isRoot) geth = true;
          if (grid[r][c]?.type === 'golgotha' && grid[r][c]?.isRoot) gol = true;
        }
      }
      return geth && gol && res.population >= 150;
    },
    rewardShekels: 1200,
    rewardFaith: 100
  }
];

// =====================================================================
// 신약 시대 딜레마 경영 이벤트 카드 (타이쿤 의사결정 루프)
// =====================================================================
export const NEW_TESTAMENT_DILEMMAS = [
  {
    id: 'temple_cleansing',
    badge: '성전 뜰 사건',
    verse: '마 21:12~13',
    title: '성전 환전상들의 수수료 폭리',
    desc: '유월절을 앞두고 환전소와 제물 상인들이 순례객들에게 높은 수수료를 요구해 원성이 자자합니다. 어떻게 결정하시겠습니까?',
    choices: [
      {
        label: '공정 환율로 정화하고 폭리를 금지한다',
        effectDesc: '세겔 -60 / 신앙 +18 / 순례객 만족 상승',
        delta: { shekels: -60, faith: 18 }
      },
      {
        label: '절기 특별세를 묵인해 국고를 채운다',
        effectDesc: '세겔 +180 / 신앙 -14',
        delta: { shekels: 180, faith: -14 }
      }
    ]
  },
  {
    id: 'five_loaves',
    badge: '오병이어 나눔',
    verse: '마 14:16~20',
    title: '굶주린 갈릴리 순례 무리의 도착',
    desc: '먼 길을 걸어온 가난한 순례객들이 성문 밖에 모여 있습니다. 비축해 둔 보리떡과 염장 생선을 내어줄까요?',
    choices: [
      {
        label: '곳간을 열어 떡과 생선을 넉넉히 나눈다',
        effectDesc: '식량 -25, 생선 -15 / 신앙 +22, 축복 세겔 +120',
        delta: { food: -25, fish: -15, faith: 22, shekels: 120 }
      },
      {
        label: '안식일 비축분을 우선 보존한다',
        effectDesc: '식량 +15 / 신앙 -6',
        delta: { food: 15, faith: -6 }
      }
    ]
  },
  {
    id: 'roman_tax',
    badge: '로마 총독부 포고',
    verse: '마 22:17~21',
    title: '가이사에게 바치는 인두세 징수',
    desc: '안토니아 요새에서 로마 세리가 도착해 도로 정비와 치안 유지 명목의 공물을 요청했습니다.',
    choices: [
      {
        label: '가이사의 것은 가이사에게 납부하고 평화를 지킨다',
        effectDesc: '세겔 -90 / 신앙 +8 / 교역 안정',
        delta: { shekels: -90, faith: 8 }
      },
      {
        label: '구제 기금과 상인 조합 지원으로 대체 협상한다',
        effectDesc: '올리브유 -10, 포도주 -8 / 세겔 +70, 신앙 +5',
        delta: { oil: -10, wine: -8, shekels: 70, faith: 5 }
      }
    ]
  },
  {
    id: 'good_samaritan',
    badge: '여리고 길 구호',
    verse: '눅 10:33~35',
    title: '여리고 길에서 강도 만난 순례자',
    desc: '동쪽 기드론·여리고 가도에서 부상당한 여행객이 들어왔습니다. 대상 숙소 치료비와 올리브 기름·포도주가 필요합니다.',
    choices: [
      {
        label: '기름과 포도주로 싸매고 숙소 비용을 전액 지원한다',
        effectDesc: '세겔 -45, 기름 -6, 포도주 -5 / 신앙 +20',
        delta: { shekels: -45, oil: -6, wine: -5, faith: 20 }
      },
      {
        label: '최소한의 응급 식수만 제공하고 지나친다',
        effectDesc: '세겔 +20 / 신앙 -8',
        delta: { shekels: 20, faith: -8 }
      }
    ]
  },
  {
    id: 'widow_mite',
    badge: '성전 헌금 궤',
    verse: '막 12:41~44',
    title: '과부의 두 렙돈과 도성 구제 창고',
    desc: '가난한 과부들이 정성을 다해 헌금하는 모습에 백성들이 감동했습니다. 이 기금을 어디에 우선 배정할까요?',
    choices: [
      {
        label: '다윗성 빈민과 고아를 위한 식량 배급에 사용한다',
        effectDesc: '식량 +35 / 신앙 +15',
        delta: { food: 35, faith: 15 }
      },
      {
        label: '성전 대리석 보수와 등잔대 기름 구입에 쓴다',
        effectDesc: '세겔 +95, 기름 +12 / 신앙 +6',
        delta: { shekels: 95, oil: 12, faith: 6 }
      }
    ]
  },
  {
    id: 'pentecost_guests',
    badge: '오순절 대순례',
    verse: '행 2:5~11',
    title: '천하 각국에서 모인 경건한 순례자들',
    desc: '바대·메대·애굽·로마에서 온 순례객이 다마스커스 문 앞에 가득 찼습니다. 대규모 영접 잔치를 열까요?',
    choices: [
      {
        label: '성문을 활짝 열고 환대 축제를 연다',
        effectDesc: '식량 -20, 포도주 -10 / 세겔 +220, 신앙 +16',
        delta: { food: -20, wine: -10, shekels: 220, faith: 16 }
      },
      {
        label: '성전세만 징수하고 출입 인원을 제한한다',
        effectDesc: '세겔 +90 / 신앙 -5',
        delta: { shekels: 90, faith: -5 }
      }
    ]
  }
];