// src/components/PastorSermonPresets.js
// 목회자 개인 설교 서재 v2.0 — 세계 표준 설교학 6종 템플릿 · 7종 구조 블록 · 66권 오프라인 본문/키워드 관주 검색 · 로컬 설교 코치
import bibleData from '../ko_ko.json';

export const BLOCK_TYPES = [
  { id: 'point', label: '대지 · 소제목', short: 'POINT', placeholder: '예: 1. 흔들리지 않는 은혜의 터 위에 서라' },
  { id: 'scripture', label: '성경 본문', short: 'BIBLE', placeholder: '성경 구절 및 본문 인용...' },
  { id: 'body', label: '본문 원고 · 주해', short: 'BODY', placeholder: '본문의 역사적·신학적 의미와 핵심 전개를 작성하세요...' },
  { id: 'illustration', label: '예화 · 인용', short: 'STORY', placeholder: '청중의 마음을 여는 예화, 시, 역사적 일화, 인용구...' },
  { id: 'proclamation', label: '선포 말씀 · 합독', short: 'CLAIM', placeholder: '회중과 함께 힘있게 선포하거나 자막으로 크게 띄울 핵심 선포 문장...' },
  { id: 'application', label: '적용질문 · 결단', short: 'APPLY', placeholder: '성도들이 삶에서 묵상하고 실천할 적용질문과 결단...' },
  { id: 'cue', label: '방송·강단 큐 사인', short: 'CUE', placeholder: '예: [반주 진입 · 다음 자막 대기 · 3초 침묵]' },
  { id: 'prayer', label: '마무리 기도', short: 'PRAY', placeholder: '말씀을 붙들고 선포하는 결단 기도문...' },
  { id: 'broadcast', label: '송출 전용 자막', short: 'LIVE', placeholder: '예배당 프로젝터·LED 화면에만 송출할 핵심 자막 문장을 입력하세요...' }
];

export const PULPIT_CUE_SNIPPETS = [
  '[반주 진입 신호 · 기도로 전환]',
  '[회중 합독 · 본문 자막 띄우기]',
  '[3초 침묵 · 조명 부드럽게 다운]',
  '[다음 대지 자막 대기]',
  '[화면 암전(블랙) · 집중 묵상]',
  '[결단 찬양 · 찬양팀 준비]'
];

export const SERMON_STATUS_OPTIONS = [
  { id: 'idea', label: '구상' },
  { id: 'drafting', label: '집필중' },
  { id: 'ready', label: '강단준비' },
  { id: 'preached', label: '선포완료' }
];

export const SERVICE_TYPE_OPTIONS = [
  '주일 대예배',
  '주일 오후예배',
  '수요 예배',
  '금요 성령집회',
  '새벽 기도회',
  '절기 · 특별예배',
  '장례 · 예식',
  '성경공부 · 특강'
];

export function mkBlockId() {
  return `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createDefaultExegesis() {
  return {
    context: '',
    keywords: '',
    christLink: '',
    pastoralNeed: ''
  };
}

export function createDefaultMinistryNotes() {
  return {
    openingHymn: '',
    responseSong: '',
    benedictionNote: '',
    smallGroupQuestions: ['', '', '']
  };
}

// 세계 표준 설교학 6종 템플릿 (Logos Sermon Builder · Sermonary · 로우리 플롯 영감)
export const SERMON_TEMPLATES = [
  {
    id: 'expository_3point',
    label: '정통 강해설교 (3대지)',
    desc: '서론 · 본문 주해 3대지 · 예화 · 구체적 적용 · 결단 기도',
    targetMinutes: 30,
    buildBlocks: () => [
      { id: mkBlockId(), type: 'scripture', title: '오늘의 본문', content: '본문 구절을 우측 성경·관주 패널에서 검색해 1클릭으로 삽입하세요.' },
      { id: mkBlockId(), type: 'body', title: '서론 · 문제 제기', content: '오늘날 성도들이 현장에서 마주하는 갈등과 본문이 던지는 핵심 질문으로 말씀을 엽니다.' },
      { id: mkBlockId(), type: 'point', title: '1. 첫 번째 대지', content: '본문에서 드러나는 하나님의 성품과 구속사적 의미' },
      { id: mkBlockId(), type: 'body', title: '1대지 주해', content: '원어적 뉘앙스와 문맥 속에서 이 말씀이 1차 청중에게 어떤 울림이었는지 풀어냅니다.' },
      { id: mkBlockId(), type: 'illustration', title: '핵심 예화', content: '추상적 진리를 오늘의 일상 언어로 선명하게 보여주는 예화 또는 인용구를 배치합니다.' },
      { id: mkBlockId(), type: 'point', title: '2. 두 번째 대지', content: '복음의 관점에서 바라본 전환점' },
      { id: mkBlockId(), type: 'body', title: '2대지 전개', content: '인간의 노력이 아닌 그리스도의 은혜가 어떻게 우리의 삶을 새롭게 하는지 선포합니다.' },
      { id: mkBlockId(), type: 'point', title: '3. 세 번째 대지', content: '일상 속 제자도와 순종의 열매' },
      { id: mkBlockId(), type: 'application', title: '이번 주 적용질문', content: '1) 가정에서 실천할 한 가지\n2) 일터와 공동체에서 지킬 말씀의 결단' },
      { id: mkBlockId(), type: 'cue', title: '강단 호흡 큐', content: '[3초 침묵 · 반주 진입 신호 · 기도로 전환]' },
      { id: mkBlockId(), type: 'prayer', title: '결단 기도', content: '하나님 아버지, 오늘 들려주신 말씀이 우리의 머리에만 머물지 않고 삶으로 살아내게 하옵소서. 아멘.' }
    ]
  },
  {
    id: 'lowry_narrative',
    label: '내러티브 설교 (로우리 플롯)',
    desc: '균형 깨뜨리기 → 불일치 심화 → 복음의 반전 → 새로운 현실',
    targetMinutes: 28,
    buildBlocks: () => [
      { id: mkBlockId(), type: 'scripture', title: '본문 이야기', content: '' },
      { id: mkBlockId(), type: 'point', title: '1단계 · 균형 깨뜨리기 (Oops)', content: '청중의 당연한 일상에 긴장과 질문을 던지는 도입 장면' },
      { id: mkBlockId(), type: 'body', title: '이야기 전개', content: '' },
      { id: mkBlockId(), type: 'point', title: '2단계 · 갈등의 심화 (Ugh)', content: '인간의 힘으로는 해결할 수 없는 죄와 한계의 바닥을 직면함' },
      { id: mkBlockId(), type: 'illustration', title: '공감 스토리', content: '' },
      { id: mkBlockId(), type: 'point', title: '3단계 · 복음의 반전 (Aha!)', content: '하나님께서 개입하시는 결정적 은혜의 순간' },
      { id: mkBlockId(), type: 'cue', title: '강단 강조 큐', content: '[핵심 문장 한 번 더 강조 · 따뜻하고 또렷한 톤]' },
      { id: mkBlockId(), type: 'point', title: '4단계 · 복음의 선포와 반응 (Whee & Yeah)', content: '은혜를 경험한 자가 살아갈 새로운 한 주간의 삶' },
      { id: mkBlockId(), type: 'application', title: '구체적 순종', content: '' }
    ]
  },
  {
    id: 'dawn_15min',
    label: '새벽기도 강해 (15분 집중)',
    desc: '핵심 본문 · 짧은 주해 · 3가지 중보 기도 제목',
    targetMinutes: 15,
    buildBlocks: () => [
      { id: mkBlockId(), type: 'scripture', title: '오늘의 새벽 말씀', content: '' },
      { id: mkBlockId(), type: 'point', title: '오늘 붙들 한 단어', content: '' },
      { id: mkBlockId(), type: 'body', title: '핵심 주해 및 묵상', content: '' },
      { id: mkBlockId(), type: 'application', title: '오늘 하루를 여는 적용', content: '' },
      { id: mkBlockId(), type: 'prayer', title: '새벽 합심 기도 제목', content: '1. 개인과 가정의 영적 깨어남을 위하여\n2. 교회와 다음세대, 환우를 위하여\n3. 오늘의 일터와 만남 가운데 주님의 인도하심을 위하여' }
    ]
  },
  {
    id: 'topical_apologetic',
    label: '주제 · 변증 설교',
    desc: '현대의 질문 · 성경적 세계관 대답 · 다중 구절 연결',
    targetMinutes: 32,
    buildBlocks: () => [
      { id: mkBlockId(), type: 'point', title: '시대가 묻는 질문', content: '' },
      { id: mkBlockId(), type: 'body', title: '세상의 해답과 그 한계', content: '' },
      { id: mkBlockId(), type: 'scripture', title: '성경의 대답 1', content: '' },
      { id: mkBlockId(), type: 'body', title: '성경적 세계관의 통찰', content: '' },
      { id: mkBlockId(), type: 'illustration', title: '인용 및 사례', content: '' },
      { id: mkBlockId(), type: 'application', title: '그리스도인의 응답', content: '' }
    ]
  },
  {
    id: 'communion_special',
    label: '절기 · 성찬 · 특별예배',
    desc: '십자가 묵상 · 예전적 흐름 · 성찬 초청 기도',
    targetMinutes: 22,
    buildBlocks: () => [
      { id: mkBlockId(), type: 'scripture', title: '절기 본문', content: '' },
      { id: mkBlockId(), type: 'body', title: '기억과 감사의 의미', content: '' },
      { id: mkBlockId(), type: 'cue', title: '예전 진행 큐', content: '[성찬 위원 준비 확인 · 잔잔한 피아노 반주 시작]' },
      { id: mkBlockId(), type: 'application', title: '십자가 앞에서의 회개와 감사', content: '' },
      { id: mkBlockId(), type: 'prayer', title: '성찬 · 축복 기도', content: '' }
    ]
  },
  {
    id: 'blank_clean',
    label: '백지 자유 원고',
    desc: '형식에 구애받지 않고 자유롭게 쓰는 순수 원고',
    targetMinutes: 25,
    buildBlocks: () => [
      { id: mkBlockId(), type: 'body', title: '원고', content: '' }
    ]
  }
];

export function createInitialVaultData(ownerName) {
  const today = new Date().toISOString().slice(0, 10);
  const sampleBlocks = SERMON_TEMPLATES[0].buildBlocks();
  sampleBlocks[0].content = '시편 23:1-3\n1 여호와는 나의 목자시니 내게 부족함이 없으리로다\n2 그가 나를 푸른 풀밭에 누이시며 쉴 만한 물 가로 인도하시는도다\n3 내 영혼을 소생시키시고 자기 이름을 위하여 의의 길로 인도하시는도다';
  sampleBlocks[1].content = '분주함과 불안이 일상이 된 시대에, 다윗이 광야의 한복판에서 고백한 [[y|"내게 부족함이 없으리로다"]]라는 선언은 단순한 낙관이 아니라 [[p|목자 되신 주님과의 인격적 신뢰]]에서 흘러나온 고백입니다.';
  sampleBlocks[2].content = '1. 목자의 임재가 곧 참된 만족의 근원입니다';

  return {
    ownerName: String(ownerName || '').trim(),
    createdAt: new Date().toISOString(),
    settings: {
      autoLockMinutes: 15,
      readingCpm: 320,
      pulpitFontSize: 24,
      pulpitLineHeight: 1.85,
      pulpitFont: 'serif',
      pulpitTheme: 'dark'
    },
    sermons: [
      {
        id: `sermon_${Date.now()}`,
        title: '목자 되신 주님과 함께 걷는 광야',
        series: '시편 강해 · 광야의 노래',
        passage: '시편 23:1-3',
        serviceType: '주일 대예배',
        preachDate: today,
        status: 'drafting',
        targetMinutes: 30,
        bigIdea: '환경의 넉넉함이 아니라 목자 되신 주님과의 동행이 내 영혼을 소생시킨다.',
        tags: ['시편', '위로', '신뢰'],
        exegesis: {
          context: '유대 광야의 척박한 지형에서 양은 목자의 시선과 지팡이 없이는 단 하루도 생존할 수 없다.',
          keywords: '로이(목자) · 쇼브(소생시키다/돌이키다) · 차데크(의의 길)',
          christLink: '요한복음 10장 11절 "나는 선한 목자라 선한 목자는 양들을 위하여 목숨을 버리거니와"',
          pastoralNeed: '연말의 분주함과 앞날에 대한 염려로 지친 성도들에게 조건 없는 동행의 위로를 전함'
        },
        ministry: {
          openingHymn: '찬송가 569장 (선한 목자 되신 우리 주)',
          responseSong: '여호와는 나의 목자시니 / 주의 은혜라',
          benedictionNote: '축도 전 성도들과 3절 말씀 합독',
          smallGroupQuestions: [
            '최근 내 삶에서 "부족하다"고 느끼며 불안했던 영역은 무엇입니까?',
            '광야 같은 시간 속에서도 목자 되신 주님이 나를 인도하셨던 기억을 나누어 봅시다.',
            '이번 주, 염려 대신 주님의 음성에 귀 기울이기 위해 내려놓을 한 가지는 무엇입니까?'
          ]
        },
        blocks: sampleBlocks,
        updatedAt: new Date().toISOString()
      }
    ],
    illustrations: [
      {
        id: `ill_${Date.now()}_1`,
        title: '어거스틴의 고백록 서두',
        category: '인용구',
        tags: ['안식', '하나님', '갈망'],
        content: '"주님, 주께서는 우리를 주님을 향하도록 지으셨기에, 우리 마음이 주 안에서 안식하기 전까지는 결코 평안할 수 없나이다." — 성 어거스틴, 고백록 1권 1장',
        createdAt: new Date().toISOString()
      },
      {
        id: `ill_${Date.now()}_2`,
        title: '팔레스타인 목자의 저녁 지팡이 점검',
        category: '배경지식',
        tags: ['목자', '시편23편', '돌봄'],
        content: '고대 근동의 목자는 해 질 녘 양들이 우리로 들어올 때 지팡이 아래로 한 마리씩 지나가게 하며 상처 난 곳은 없는지, 가시에 찔린 곳은 없는지 살피고 기름을 발라주었습니다.',
        createdAt: new Date().toISOString()
      }
    ]
  };
}

export function estimateBlockSeconds(blk, readingCpm = 320) {
  if (!blk || blk.type === 'cue') return 0;
  const cpm = Math.max(180, Math.min(500, Number(readingCpm) || 320));
  const txt = stripHighlightMarkup(`${blk.title || ''} ${blk.content || ''}`).replace(/\s+/g, ' ').trim();
  if (!txt) return 0;
  return Math.max(3, Math.round((txt.length / cpm) * 60));
}

export function formatShortDuration(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}분 ${String(r).padStart(2, '0')}초` : `${r}초`;
}

// =====================================================================
// 로컬 설교 구조 · 균형 · 시간 정밀 분석 코치 (외부 전송 0% · 100% 브라우저 연산)
// =====================================================================
export function analyzeSermonDraft(sermon, readingCpm = 320) {
  const blocks = Array.isArray(sermon?.blocks) ? sermon.blocks : [];
  const cpm = Math.max(180, Math.min(500, Number(readingCpm) || 320));

  let totalChars = 0;
  let exegesisChars = 0;
  let storyChars = 0;
  let applyChars = 0;
  let scriptureCount = 0;
  let pointCount = 0;
  let cueCount = 0;
  const outlineSections = [];
  let currentSection = { title: '도입 · 서론', sec: 0, idx: 0 };

  blocks.forEach((b, idx) => {
    const txt = stripHighlightMarkup(`${b.title || ''} ${b.content || ''}`).replace(/\s+/g, ' ').trim();
    const len = txt.length;
    const bSec = estimateBlockSeconds(b, cpm);

    if (b.type === 'point') {
      if (currentSection.sec > 0 || outlineSections.length > 0) {
        outlineSections.push(currentSection);
      }
      currentSection = { title: (b.content || b.title || `대지 ${pointCount + 1}`).split('\n')[0], sec: bSec, idx };
    } else {
      currentSection.sec += bSec;
    }

    if (b.type === 'cue') {
      cueCount += 1;
      return;
    }
    totalChars += len;
    if (b.type === 'scripture') {
      scriptureCount += 1;
      exegesisChars += len;
    } else if (b.type === 'point') {
      pointCount += 1;
      exegesisChars += len;
    } else if (b.type === 'body') {
      exegesisChars += len;
    } else if (b.type === 'illustration') {
      storyChars += len;
    } else if (b.type === 'proclamation') {
      exegesisChars += len;
    } else if (b.type === 'application' || b.type === 'prayer') {
      applyChars += len;
    }
  });
  if (currentSection.sec > 0 || blocks.length > 0) outlineSections.push(currentSection);

  const estSeconds = Math.round((totalChars / cpm) * 60);
  const estMinutes = Math.floor(estSeconds / 60);
  const estRemSec = estSeconds % 60;
  const targetSec = Math.max(5, Number(sermon?.targetMinutes) || 30) * 60;
  const diffMin = Math.round((estSeconds - targetSec) / 60);

  const safeTotal = Math.max(1, totalChars);
  const ratioExegesis = Math.round((exegesisChars / safeTotal) * 100);
  const ratioStory = Math.round((storyChars / safeTotal) * 100);
  const ratioApply = Math.max(0, 100 - ratioExegesis - ratioStory);

  const hasChristLink = Boolean(String(sermon?.exegesis?.christLink || '').trim().length >= 6);

  const checks = [
    {
      id: 'big_idea',
      ok: Boolean(String(sermon?.bigIdea || '').trim().length >= 8),
      label: '핵심 한 문장 (Big Idea)',
      tip: '설교 전체를 관통하는 한 문장이 선명할수록 회중의 기억에 오래 남습니다.'
    },
    {
      id: 'scripture',
      ok: scriptureCount > 0 && exegesisChars >= 120,
      label: '성경 본문 및 주해 근거',
      tip: '성경 본문 블록과 충분한 본문 주해가 포함되어야 강해의 힘이 삽니다.'
    },
    {
      id: 'christ',
      ok: hasChristLink,
      label: '그리스도 중심 구속사 연결',
      tip: '우측 [주해 연구] 탭에서 본문이 예수 그리스도의 복음과 어떻게 이어지는지 정리해 보세요.'
    },
    {
      id: 'application',
      ok: applyChars >= 80,
      label: '삶의 구체적 적용 · 기도',
      tip: '성도들이 이번 주에 실천할 구체적인 적용 블록을 채워보세요.'
    },
    {
      id: 'story',
      ok: storyChars >= 60,
      label: '예화 · 인용구 균형',
      tip: '적절한 예화나 인용구는 청중의 집중력과 이해를 높여줍니다.'
    },
    {
      id: 'pacing',
      ok: totalChars >= 400 && Math.abs(diffMin) <= 6,
      label: `목표 시간 적정성 (목표 ${sermon?.targetMinutes || 30}분)`,
      tip:
        totalChars < 400
          ? '아직 초안 단계입니다. 대지별 본문 원고를 채워보세요.'
          : diffMin > 6
          ? `예상 시간이 목표보다 약 ${diffMin}분 초과됩니다. 불필요한 반복을 덜어내 보세요.`
          : diffMin < -6
          ? `예상 시간이 목표보다 약 ${Math.abs(diffMin)}분 짧습니다. 주해나 적용을 보강할 수 있습니다.`
          : '목표 설교 시간에 안정적으로 맞는 분량입니다.'
    }
  ];

  return {
    totalChars,
    estSeconds,
    estLabel: `${estMinutes}분 ${String(estRemSec).padStart(2, '0')}초`,
    diffMin,
    pointCount,
    scriptureCount,
    cueCount,
    outlineSections,
    ratios: { exegesis: ratioExegesis, story: ratioStory, apply: ratioApply },
    checks,
    score: Math.round((checks.filter((c) => c.ok).length / checks.length) * 100)
  };
}

// =====================================================================
// 오프라인 66권 성경 본문 조회 + 키워드 관주 검색 + 절별 강해 자동 분해
// =====================================================================
const BOOK_MAP = {
  창: 'Genesis', 창세기: 'Genesis', 출: 'Exodus', 출애굽기: 'Exodus', 레: 'Leviticus', 레위기: 'Leviticus',
  민: 'Numbers', 민수기: 'Numbers', 신: 'Deuteronomy', 신명기: 'Deuteronomy', 수: 'Joshua', 여호수아: 'Joshua',
  삿: 'Judges', 사사기: 'Judges', 룻: 'Ruth', 룻기: 'Ruth', 삼상: '1 Samuel', 사무엘상: '1 Samuel',
  삼하: '2 Samuel', 사무엘하: '2 Samuel', 왕상: '1 Kings', 열왕기상: '1 Kings', 왕하: '2 Kings', 열왕기하: '2 Kings',
  대상: '1 Chronicles', 역대상: '1 Chronicles', 대하: '2 Chronicles', 역대하: '2 Chronicles', 스: 'Ezra', 에스라: 'Ezra',
  느: 'Nehemiah', 느헤미야: 'Nehemiah', 에: 'Esther', 에스더: 'Esther', 욥: 'Job', 욥기: 'Job',
  시: 'Psalms', 시편: 'Psalms', 잠: 'Proverbs', 잠언: 'Proverbs', 전: 'Ecclesiastes', 전도서: 'Ecclesiastes',
  아: 'Song of Solomon', 아가: 'Song of Solomon', 사: 'Isaiah', 이사야: 'Isaiah', 렘: 'Jeremiah', 예레미야: 'Jeremiah',
  애: 'Lamentations', 예레미야애가: 'Lamentations', 겔: 'Ezekiel', 에스겔: 'Ezekiel', 단: 'Daniel', 다니엘: 'Daniel',
  호: 'Hosea', 호세아: 'Hosea', 욜: 'Joel', 요엘: 'Joel', 암: 'Amos', 아모스: 'Amos',
  옵: 'Obadiah', 오바댜: 'Obadiah', 욘: 'Jonah', 요나: 'Jonah', 미: 'Micah', 미가: 'Micah',
  나: 'Nahum', 나훔: 'Nahum', 합: 'Habakkuk', 하박국: 'Habakkuk', 습: 'Zephaniah', 스바냐: 'Zephaniah',
  학: 'Haggai', 학개: 'Haggai', 슥: 'Zechariah', 스가랴: 'Zechariah', 말: 'Malachi', 말라기: 'Malachi',
  마: 'Matthew', 마태복음: 'Matthew', 막: 'Mark', 마가복음: 'Mark', 눅: 'Luke', 누가복음: 'Luke',
  요: 'John', 요한복음: 'John', 행: 'Acts', 사도행전: 'Acts', 롬: 'Romans', 로마서: 'Romans',
  고전: '1 Corinthians', 고린도전서: '1 Corinthians', 고후: '2 Corinthians', 고린도후서: '2 Corinthians',
  갈: 'Galatians', 갈라디아서: 'Galatians', 엡: 'Ephesians', 에베소서: 'Ephesians',
  빌: 'Philippians', 빌립보서: 'Philippians', 골: 'Colossians', 골로새서: 'Colossians',
  살전: '1 Thessalonians', 데살로니가전서: '1 Thessalonians', 살후: '2 Thessalonians', 데살로니가후서: '2 Thessalonians',
  딤전: '1 Timothy', 디모데전서: '1 Timothy', 딤후: '2 Timothy', 디모데후서: '2 Timothy',
  딛: 'Titus', 디도서: 'Titus', 몬: 'Philemon', 빌레몬서: 'Philemon', 히: 'Hebrews', 히브리서: 'Hebrews',
  약: 'James', 야고보서: 'James', 벧전: '1 Peter', 베드로전서: '1 Peter', 벧후: '2 Peter', 베드로후서: '2 Peter',
  요일: '1 John', 요한일서: '1 John', 요이: '2 John', 요한이서: '2 John', 요삼: '3 John', 요한삼서: '3 John',
  유: 'Jude', 유다서: 'Jude', 계: 'Revelation', 요한계시록: 'Revelation'
};

const EN_TO_KO = Object.entries(BOOK_MAP).reduce((acc, [ko, en]) => {
  if (!acc[en] || ko.length > acc[en].length) acc[en] = ko;
  return acc;
}, {});

export function lookupBiblePassage(query) {
  const clean = String(query || '').trim();
  if (!clean) return null;
  const compact = clean.replace(/\s+/g, '');
  let m = compact.match(/^([가-힣0-9]+?)(\d+)(?:장|편|:)(?:(\d+)(?:절)?)?(?:[-~](\d+)(?:절)?)?$/);
  if (!m) {
    m = clean.match(/^([가-힣]+)\s+(\d+)(?:\s+(\d+))?(?:[\s\-~]+(\d+))?$/);
  }
  if (!m) return null;

  const bookKey = BOOK_MAP[m[1]];
  if (!bookKey) return null;
  const chNum = Number(m[2]);
  const bookObj = Array.isArray(bibleData) ? bibleData.find((b) => b.name === bookKey) : null;
  const chapArr = bookObj?.chapters?.[chNum - 1];
  if (!Array.isArray(chapArr)) return null;

  const vStart = m[3] ? Number(m[3]) : 1;
  const vEnd = m[4] ? Number(m[4]) : m[3] ? vStart : Math.min(chapArr.length, 30);
  const koBook = EN_TO_KO[bookKey] || m[1];
  const verses = [];

  for (let v = Math.max(1, vStart); v <= Math.min(chapArr.length, vEnd); v++) {
    const t = String(chapArr[v - 1] || '').replace(/\s+/g, ' ').trim();
    if (t) verses.push({ num: v, text: t, refLabel: `${koBook} ${chNum}:${v}` });
  }
  if (!verses.length) return null;

  const refLabel = `${koBook} ${chNum}:${vStart}${vEnd > vStart ? `-${vEnd}` : ''}`;
  return {
    mode: 'passage',
    refLabel,
    koBook,
    chapter: chNum,
    formattedText: `${refLabel}\n${verses.map((v) => `${v.num} ${v.text}`).join('\n')}`,
    verses
  };
}

// 66권 전체 오프라인 키워드 관주 검색 (예: "목자", "광야 은혜", "십자가")
export function searchBibleKeyword(query, limit = 40) {
  const tokens = String(query || '')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 1);
  if (!tokens.length || !Array.isArray(bibleData)) return { mode: 'keyword', query, totalHits: 0, matches: [] };

  const matches = [];
  let totalHits = 0;
  for (let bi = 0; bi < bibleData.length; bi++) {
    const bk = bibleData[bi];
    const koBook = EN_TO_KO[bk.name] || bk.name;
    const chaps = bk.chapters || [];
    for (let ci = 0; ci < chaps.length; ci++) {
      const vs = chaps[ci] || [];
      for (let vi = 0; vi < vs.length; vi++) {
        const text = String(vs[vi] || '').replace(/\s+/g, ' ').trim();
        if (!text) continue;
        if (tokens.every((tk) => text.includes(tk))) {
          totalHits += 1;
          if (matches.length < limit) {
            matches.push({
              refLabel: `${koBook} ${ci + 1}:${vi + 1}`,
              num: vi + 1,
              text
            });
          }
        }
      }
    }
  }
  return { mode: 'keyword', query: tokens.join(' '), totalHits, matches };
}

// 절별 강해설교 골격 자동 생성기 (최대 10절 분해)
export function buildVerseByVerseBlocks(passageObj) {
  if (!passageObj?.verses?.length) return [];
  const list = passageObj.verses.slice(0, 10);
  const out = [];
  list.forEach((v) => {
    out.push({
      id: mkBlockId(),
      type: 'scripture',
      title: `${passageObj.koBook} ${passageObj.chapter}:${v.num}`,
      content: `${v.num} ${v.text}`
    });
    out.push({
      id: mkBlockId(),
      type: 'body',
      title: `${v.num}절 주해 · 강해`,
      content: ''
    });
  });
  return out;
}

export function sermonToSmallGroupSheet(sermon) {
  const qs = (sermon?.ministry?.smallGroupQuestions || []).filter((q) => String(q || '').trim());
  const lines = [
    `[주일 말씀 나눔지] ${sermon?.title || ''}`,
    `본문: ${sermon?.passage || '-'}  |  날짜: ${sermon?.preachDate || '-'}`,
    sermon?.bigIdea ? `핵심 말씀: ${sermon.bigIdea}` : '',
    '',
    '[목장 · 소그룹 나눔 질문]',
    ...(qs.length ? qs.map((q, i) => `${i + 1}. ${q}`) : ['1. 오늘 말씀을 통해 가장 마음에 와닿은 구절은 무엇입니까?']),
    sermon?.ministry?.responseSong ? `\n[결단 찬양] ${sermon.ministry.responseSong}` : ''
  ].filter((x) => x !== undefined);
  return lines.join('\n').trim();
}

export function sermonToMarkdown(sermon) {
  const lines = [
    `# ${sermon.title || '제목 없는 설교'}`,
    '',
    `- **시리즈**: ${sermon.series || '-'}`,
    `- **본문**: ${sermon.passage || '-'}`,
    `- **예배 / 일시**: ${sermon.serviceType || '-'} (${sermon.preachDate || '-'})`,
    `- **핵심 한 문장 (Big Idea)**: ${sermon.bigIdea || '-'}`,
    ''
  ];
  if (sermon.ministry?.openingHymn || sermon.ministry?.responseSong) {
    lines.push(`- **찬양 / 결단송**: ${[sermon.ministry.openingHymn, sermon.ministry.responseSong].filter(Boolean).join(' / ')}`);
  }
  lines.push('', '---', '');

  (sermon.blocks || []).forEach((b) => {
    if (b.type === 'point') {
      lines.push(`## ${b.title || ''} — ${stripHighlightMarkup(b.content || '')}`.trim());
    } else if (b.type === 'scripture') {
      lines.push(`### ${b.title || '성경 본문'}`);
      lines.push(...stripHighlightMarkup(b.content || '').split('\n').map((l) => `> ${l}`));
    } else if (b.type === 'proclamation') {
      lines.push(`> **${b.title || '선포 말씀'}**: ${highlightMarkupToMarkdown(b.content || '')}`);
    } else if (b.type === 'cue') {
      lines.push(`*${b.content || ''}*`);
    } else {
      if (b.title) lines.push(`### ${b.title}`);
      lines.push(highlightMarkupToMarkdown(b.content || ''));
    }
    lines.push('');
  });

  const qs = (sermon.ministry?.smallGroupQuestions || []).filter((q) => String(q || '').trim());
  if (qs.length > 0) {
    lines.push('---', '', '## 소그룹 · 목장 나눔 질문');
    qs.forEach((q, idx) => lines.push(`${idx + 1}. ${q}`));
    lines.push('');
  }
  return lines.join('\n');
}


// =====================================================================
// 4색 형광펜(Highlighter Pen) 유틸리티 (한글 IME 100% 무충돌 마크업)
// =====================================================================
export const HIGHLIGHT_COLOR_SWATCHES = [
  { id: 'yellow', name: '옐로우', dot: '#FACC15', printBg: '#FEF08A', lightBg: 'bg-yellow-200/85 text-slate-900', darkBg: 'bg-yellow-400/30 text-yellow-100 border-b-2 border-yellow-400/80' },
  { id: 'sky', name: '스카이', dot: '#38BDF8', printBg: '#BAE6FD', lightBg: 'bg-sky-200/85 text-slate-900', darkBg: 'bg-sky-400/25 text-sky-100 border-b-2 border-sky-400/80' },
  { id: 'emerald', name: '에메랄드', dot: '#34D399', printBg: '#A7F3D0', lightBg: 'bg-emerald-200/85 text-slate-900', darkBg: 'bg-emerald-400/25 text-emerald-100 border-b-2 border-emerald-400/80' },
  { id: 'rose', name: '로즈', dot: '#FB7185', printBg: '#FECDD3', lightBg: 'bg-rose-200/85 text-slate-900', darkBg: 'bg-rose-400/30 text-rose-100 border-b-2 border-rose-400/80' },
  { id: 'violet', name: '바이올렛', dot: '#A78BFA', printBg: '#DDD6FE', lightBg: 'bg-violet-200/85 text-slate-900', darkBg: 'bg-violet-400/25 text-violet-100 border-b-2 border-violet-400/80' },
  { id: 'orange', name: '오렌지', dot: '#FB923C', printBg: '#FED7AA', lightBg: 'bg-orange-200/85 text-slate-900', darkBg: 'bg-orange-400/25 text-orange-100 border-b-2 border-orange-400/80' },
  { id: 'teal', name: '틸', dot: '#2DD4BF', printBg: '#99F6E4', lightBg: 'bg-teal-200/85 text-slate-900', darkBg: 'bg-teal-400/25 text-teal-100 border-b-2 border-teal-400/80' },
  { id: 'slate', name: '슬레이트', dot: '#94A3B8', printBg: '#E2E8F0', lightBg: 'bg-slate-200/90 text-slate-900', darkBg: 'bg-slate-400/25 text-slate-100 border-b-2 border-slate-400/80' }
];

export const HIGHLIGHT_PALETTE = [
  { id: 'y', label: '핵심 요점', swatchId: 'yellow', dot: '#FACC15', printBg: '#FEF08A', lightBg: 'bg-yellow-200/85 text-slate-900', darkBg: 'bg-yellow-400/30 text-yellow-100 border-b-2 border-yellow-400/80' },
  { id: 'b', label: '성경·원어', swatchId: 'sky', dot: '#38BDF8', printBg: '#BAE6FD', lightBg: 'bg-sky-200/85 text-slate-900', darkBg: 'bg-sky-400/25 text-sky-100 border-b-2 border-sky-400/80' },
  { id: 'g', label: '적용질문', swatchId: 'emerald', dot: '#34D399', printBg: '#A7F3D0', lightBg: 'bg-emerald-200/85 text-slate-900', darkBg: 'bg-emerald-400/25 text-emerald-100 border-b-2 border-emerald-400/80' },
  { id: 'p', label: '강단 강조', swatchId: 'rose', dot: '#FB7185', printBg: '#FECDD3', lightBg: 'bg-rose-200/85 text-slate-900', darkBg: 'bg-rose-400/30 text-rose-100 border-b-2 border-rose-400/80' }
];

export function normalizeHighlightPalette(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) return HIGHLIGHT_PALETTE;
  return rawList
    .filter((item) => item && item.id && String(item.label || '').trim())
    .map((item) => {
      const sw =
        HIGHLIGHT_COLOR_SWATCHES.find((s) => s.id === item.swatchId) ||
        HIGHLIGHT_COLOR_SWATCHES.find((s) => s.dot.toLowerCase() === String(item.dot || '').toLowerCase()) ||
        HIGHLIGHT_COLOR_SWATCHES[0];
      return {
        id: String(item.id).replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'y',
        label: String(item.label).trim().slice(0, 18),
        swatchId: sw.id,
        dot: item.dot || sw.dot,
        printBg: item.printBg || sw.printBg,
        lightBg: item.lightBg || sw.lightBg,
        darkBg: item.darkBg || sw.darkBg
      };
    });
}

const HL_REGEX = /\[\[([a-z0-9_-]{1,24})\|([\s\S]*?)\]\]/g;

export function stripHighlightMarkup(text) {
  return String(text || '').replace(HL_REGEX, '$2');
}

export function highlightMarkupToMarkdown(text) {
  return String(text || '').replace(HL_REGEX, '**$2**');
}

export function parseHighlightSegments(text) {
  const s = String(text || '');
  const out = [];
  let lastIdx = 0;
  let m;
  HL_REGEX.lastIndex = 0;
  while ((m = HL_REGEX.exec(s)) !== null) {
    if (m.index > lastIdx) {
      out.push({ color: null, text: s.slice(lastIdx, m.index) });
    }
    out.push({ color: m[1], text: m[2] });
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < s.length) {
    out.push({ color: null, text: s.slice(lastIdx) });
  }
  return out;
}

export function extractHighlightsFromSermon(sermon) {
  const items = [];
  if (!sermon) return items;
  (sermon.blocks || []).forEach((blk) => {
    const raw = String(blk.content || '');
    let m;
    HL_REGEX.lastIndex = 0;
    while ((m = HL_REGEX.exec(raw)) !== null) {
      const clean = m[2].trim();
      if (clean) {
        items.push({
          color: m[1],
          text: clean,
          blockId: blk.id,
          blockTitle: blk.title || '',
          sermonId: sermon.id,
          sermonTitle: sermon.title || ''
        });
      }
    }
    if (blk.pinnedHighlight && stripHighlightMarkup(raw).trim()) {
      items.push({
        color: blk.pinnedHighlight,
        text: stripHighlightMarkup(raw).trim().slice(0, 120),
        blockId: blk.id,
        blockTitle: blk.title || '강조 블록',
        sermonId: sermon.id,
        sermonTitle: sermon.title || '',
        isWholeBlock: true
      });
    }
  });
  return items;
}
