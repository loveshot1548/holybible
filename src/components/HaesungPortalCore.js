// src/components/HaesungPortalCore.js
// 해성유치부 포탈 핵심 엔진 v4
// - 총회교육개발원 하나바이블 6과정 2학기 검증된 유튜브 카탈로그 + URL 자동 파싱(oEmbed) + 공과 자동 매핑
// - 교사 직분(전도사/목사/장로/권사/집사 등) · 부서직책(부장/부감/총무/회계/서기 등) 마스터 & 출석부 양방향 동기화
// - ISO/IEC 18004 QR 유효성/플레이스홀더 진단 · 라벨 카드형 PNG 익스포터
// - 초정밀 한국어 교사 STT 도메인 교정 · 실명 매칭 · 멀티포맷(카톡/회의록액션/주보2줄) 요약
// - Notion/Confluence/Jira 하이브리드 연간행사 파싱 & 능동 리스크 감지 엔진
import React, { useState } from 'react';

// =====================================================================
// 1. 공용 스토리지 키 (출석부 · 주보 스튜디오 · 포탈 단일 진실 원천)
// =====================================================================
export const ATT_KEY = 'haesung_kindergarten_attendance_v2';
export const ATT_LEGACY_KEY = 'haesung_kindergarten_attendance_v1';
export const JUBO_KEY = 'haesung_jubo_studio_v1';
export const JUBO_MODULAR_KEY = 'haesung_jubo_modular_v1';
export const SHARED_BIRTHDAYS_KEY = 'haesung_shared_birthdays_v1';
export const HANA_PRESETS_KEY = 'haesung_hana6_presets_v1';
export const GEMINI_KEY_STORAGE = 'haesung_jubo_gemini_key_v1';
export const PLATFORM_KEY = 'haesung_ai_platform_v4';
export const PLATFORM_LEGACY_V3 = 'haesung_ai_platform_v3';
export const PLATFORM_LEGACY_V2 = 'haesung_ai_platform_v2';
export const SYNC_EVENT = 'haesung:attendance-updated';

export const ENV_GEMINI_KEY =
  (typeof process !== 'undefined' && process.env && (process.env.REACT_APP_GEMINI_API_KEY || process.env.REACT_APP_GOOGLE_API_KEY)) ||
  '';

const DEFAULT_TALENT_RULES = {
  present: 10,
  vbs: 15,
  recite: 5,
  offering: 5,
  newFriend: 20,
  birthday: 15
};

export const DEFAULT_CHURCH_TITLES = [
  '전도사',
  '목사',
  '강도사',
  '장로',
  '안수집사',
  '권사',
  '집사',
  '청년',
  '성도'
];

export const DEFAULT_DEPT_POSITIONS = [
  '교역자',
  '부장',
  '부감',
  '총무',
  '회계',
  '서기',
  '찬양',
  '율동',
  '반주',
  '미디어',
  '담임교사',
  '보조교사'
];

export const DEFAULT_CLASSES = [
  '임원/교역자',
  '믿음반',
  '소망반',
  '사랑반',
  '기쁨반',
  '화평반',
  '온유반',
  '새친구'
];

export function loadJsonSafe(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

export function saveJsonSafe(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (_) {
    return false;
  }
}

export function broadcastHaesungSync(source = 'portal') {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { source } }));
    }
  } catch (_) {}
}

// =====================================================================
// 2. IndexedDB 영구 저장소 (학습자료 파일 + 작화 갤러리 + 주보 브릿지)
// =====================================================================
const PORTAL_DB_NAME = 'haesung_portal_assets_db_v2';
const STORE_FILES = 'lesson_files';
const STORE_GALLERY = 'ai_gallery';
const JUBO_ART_DB = 'haesung_jubo_modular_art_db_v1';
const JUBO_ART_STORE = 'artworks';

function openDb(name, storeNames) {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB를 사용할 수 없습니다.'));
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      storeNames.forEach((s) => {
        if (!req.result.objectStoreNames.contains(s)) {
          req.result.createObjectStore(s);
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePortalBlob(store, id, dataUrl) {
  try {
    const db = await openDb(PORTAL_DB_NAME, [STORE_FILES, STORE_GALLERY]);
    await new Promise((res, rej) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(dataUrl, id);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    return true;
  } catch (_) {
    return false;
  }
}

export async function loadPortalBlob(store, id) {
  try {
    const db = await openDb(PORTAL_DB_NAME, [STORE_FILES, STORE_GALLERY]);
    return await new Promise((res) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(id);
      req.onsuccess = () => res(req.result || '');
      req.onerror = () => res('');
    });
  } catch (_) {
    return '';
  }
}

export async function deletePortalBlob(store, id) {
  try {
    const db = await openDb(PORTAL_DB_NAME, [STORE_FILES, STORE_GALLERY]);
    await new Promise((res) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(id);
      tx.oncomplete = res;
      tx.onerror = res;
    });
  } catch (_) {}
}

export async function pushArtToJuboStudio(slotKey, dataUrl) {
  const db = await openDb(JUBO_ART_DB, [JUBO_ART_STORE]);
  await new Promise((res, rej) => {
    const tx = db.transaction(JUBO_ART_STORE, 'readwrite');
    tx.objectStore(JUBO_ART_STORE).put(dataUrl, slotKey);
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error);
  });
  const mod = loadJsonSafe(JUBO_MODULAR_KEY, {}) || {};
  saveJsonSafe(JUBO_MODULAR_KEY, {
    ...mod,
    ...(slotKey === 'coloring_art' ? { modularActivityMode: 'kidsColoring' } : {}),
    artRevision: (Number(mod.artRevision) || 0) + 1
  });
  broadcastHaesungSync('portal-art');
}

export const DB_STORES = { FILES: STORE_FILES, GALLERY: STORE_GALLERY };

// =====================================================================
// 3. 총회교육개발원 하나바이블 6과정 2학기 검증된 공식 유튜브 카탈로그 + URL 자동 파서
// =====================================================================
export const OFFICIAL_HANA_CATALOG = [
  {
    id: 'hana_6_40',
    course: '6과정 2학기',
    unit: '11단원',
    lesson: '40과',
    date: '2026-11-15',
    title: '하나님이 사람을 남자와 여자로 만드셨어요',
    bigIdea: '하나님은 창조 질서에 따라 남자와 여자를 다르게 만드시고 서로 존중하며 가정을 이루게 하셨어요.',
    verse: '창세기 1장 27절',
    chant: '하나님이 자기 형상 곧 하나님의 형상대로 사람을 창조하시되 (창세기 1:27)',
    song: '하나님 닮아갈래요',
    materials: '40과 놀이북, 40과 스티커, 색연필',
    status: '완료',
    keywords: ['40과', '남자', '여자', '창조', '가정', '11단원'],
    keyPoints: [
      '하나님이 창조 질서에 따라 남자와 여자를 각각 특별하게 만드셨음을 배운다.',
      '남자와 여자 그림을 서로 다르게 색칠하고 접어 만남 카드를 완성한다.',
      '서로 다른 모습을 소중히 여기며 존중하고 사랑하는 마음을 다짐한다.'
    ],
    steps: {
      intro: '말씀안경 착! 생각 쑥쑥 — 하나님이 만드신 남자와 여자의 특별한 모습을 살펴보아요.',
      activity: '40과 도안을 떼어 남자와 여자를 색칠하고 접는 선을 따라 바깥쪽으로 접어 만남 카드를 만들어요. 면사포 스티커를 붙여요.',
      apply: '우리 반 친구들과 가족을 서로 아끼고 존중하는 약속을 나눠요.',
      prayer: '하나님 아버지, 우리를 남자와 여자로 특별하게 만들어 주셔서 감사해요. 하나님의 질서를 따라 서로 사랑하고 존중하며 살게 도와주세요. 아멘.'
    },
    videos: [
      { id: 'v_40_demo', category: '공과시연', title: '11단원 40과 유치부 공과시연영상', url: 'https://www.youtube.com/watch?v=MHbKkrpXRyY' },
      { id: 'v_40_story', category: '성경스토리', title: '11단원 40과 영유아유치부 성경스토리', url: 'https://www.youtube.com/watch?v=OkfoNO3hXhU' }
    ],
    attachments: [],
    externalLinks: [{ id: 'ext_40', label: '총회교육.com 공과 자료실', url: 'http://총회교육.com' }]
  },
  {
    id: 'hana_6_41',
    course: '6과정 2학기',
    unit: '11단원',
    lesson: '41과',
    date: '2026-11-22',
    title: '나쁜 습관을 멈춰야 해요',
    bigIdea: '하나님은 우리 마음이 나쁜 습관에 묶이지 않고 멈출 수 있는 자유로운 마음을 갖기 원하세요.',
    verse: '고린도전서 6장 12절',
    chant: '모든 것이 내게 가하나 내가 무엇에든지 얽매이지 아니하리라 (고린도전서 6:12)',
    song: '하나님 닮아갈래요',
    materials: '41과 놀이북, 41과 스티커, 풍선 막대(또는 빨대 2개), 풀(양면테이프), 투명 테이프',
    status: '완료',
    keywords: ['41과', '습관', '멈춰', '깃발', '절제', '11단원'],
    keyPoints: [
      '영상·간식·장난감 등 멈추지 못해 마음이 묶이는 모습과 자유로운 모습을 비교한다.',
      '초록 깃발(얽매이지 않은 마음)과 파란 깃발(묶인 마음)을 만들어 깃발 올리기 놀이를 한다.',
      '멈추기 어려울 때 하나님께 기도손 스티커를 붙이며 도우심을 구한다.'
    ],
    steps: {
      intro: '말씀안경 착! 생각 쑥쑥 — 밧줄에 묶인 마음과 자유롭게 웃는 마음을 비교해 보아요.',
      activity: '두 개의 깃발 도안을 떼어 풍선 막대(빨대)를 투명 테이프로 붙여 깃발을 완성하고 카드 그림에 맞춰 깃발 놀이를 해요.',
      apply: '내 마음이 묶이기 쉬운 그림 카드에 기도손 스티커를, 잘 멈추는 카드에 칭찬 스티커를 붙여요.',
      prayer: '하나님 아버지, 우리 마음이 어떤 것에도 묶이지 않도록 지켜주시고 멈춰야 할 때 멈출 수 있게 도와주세요. 아멘.'
    },
    videos: [
      { id: 'v_41_demo', category: '공과시연', title: '11단원 41과 유치부 공과시연영상', url: 'https://www.youtube.com/watch?v=0Ubv85tufuE' },
      { id: 'v_41_story', category: '성경스토리', title: '11단원 41과 영유아유치부 성경스토리', url: 'https://www.youtube.com/watch?v=IYTLODmK2nw' }
    ],
    attachments: [],
    externalLinks: [{ id: 'ext_41', label: '총회교육.com 공과 자료실', url: 'http://총회교육.com' }]
  },
  {
    id: 'hana_6_42',
    course: '6과정 2학기',
    unit: '12단원',
    lesson: '42과',
    date: '2026-11-29',
    title: '내가 힘들 때도 하나님이 함께하세요',
    bigIdea: '큰 어려움 가운데서도 욥을 회복시키신 하나님은 우리가 힘들 때도 함께하시며 다시 웃게 하세요.',
    verse: '욥기 42장 10절 · 호세아 6장 1절',
    chant: '오라 우리가 여호와께로 돌아가자 (호세아 6장 1절)',
    song: '샬롬을 보여줄래요',
    materials: '42과 놀이북, 필기 도구, 일반 스티커',
    status: '완료',
    keywords: ['42과', '욥', '힘들', '함께', '생명', '주인', '49과', '예레미야'],
    keyPoints: [
      '큰 어려움을 만난 욥이 끝까지 하나님을 예배하고 의지했던 믿음을 배운다.',
      '눈 카드 5장과 입 카드 5장으로 짝과 함께 다시 웃는 욥의 표정 카드 놀이를 한다.',
      '아프고 속상할 때도 회복을 약속하신 하나님께 기도하며 의지한다.'
    ],
    steps: {
      intro: '말씀안경 착! 생각 쑥쑥 — 큰 어려움을 겪고도 하나님을 예배한 욥의 이야기를 나눠요.',
      activity: '42과 놀이북에서 눈·입 카드를 떼고 빈 카드 2장에 직접 표정을 그린 뒤, 짝꿍과 하나 둘 셋에 맞춰 웃는 얼굴을 만들어요.',
      apply: '웃는 얼굴을 완성하면 짝꿍에게 스티커를 붙여주며 서로 위로하고 축복해요.',
      prayer: '하나님 아버지, 우리가 힘들고 어려울 때 함께해 주셔서 감사해요. 회복을 약속하신 하나님을 믿고 따르는 어린이가 되게 해주세요. 아멘.'
    },
    videos: [
      { id: 'v_42_demo', category: '공과시연', title: '12단원 42과 유치부 공과시연영상', url: 'https://www.youtube.com/watch?v=T2FfAdP6TrQ' },
      { id: 'v_42_story', category: '성경스토리', title: '12단원 42과 영유아유치부 성경스토리', url: 'https://www.youtube.com/watch?v=eeCVgd0lFhM' },
      { id: 'v_12_song_42', category: '단원송(찬양)', title: '12단원송 - 샬롬을 보여줄래요', url: 'https://www.youtube.com/watch?v=GY3Lw_y24i4' },
      { id: 'v_12_chant_42', category: '단원 챈트', title: '12단원 챈트 [호세아 6장 1절]', url: 'https://www.youtube.com/watch?v=kvt_IYQ8oXE' }
    ],
    attachments: [],
    externalLinks: [{ id: 'ext_42', label: '총회교육.com 공과 자료실', url: 'http://총회교육.com' }]
  },
  {
    id: 'hana_6_43',
    course: '6과정 2학기',
    unit: '12단원',
    lesson: '43과',
    date: '2026-12-06',
    title: '모두가 행복한 세상을 만들어요',
    bigIdea: '하나님은 도움이 필요한 이웃을 사랑으로 돌보시며, 우리도 사랑을 행동으로 보여주길 원하세요.',
    verse: '호세아 6장 1절',
    chant: '오라 우리가 여호와께로 돌아가자 (호세아 6장 1절)',
    song: '샬롬을 보여줄래요',
    materials: '43과 놀이북, 43과 교사용 도움자료, 풀(양면테이프), 까슬이·보슬이(찍찍이)',
    status: '완료',
    keywords: ['43과', '행복한 세상', '이웃', '사랑손', '바구니', '도움'],
    keyPoints: [
      '그림 속 외롭고 아프고 약한 이웃을 찾으며 하나님의 돌보심을 이해한다.',
      '도움 카드(사랑해, 응원해, 같이 놀자, 기도할게, 함께 나눌게)를 사랑손 바구니에 담는다.',
      '이웃을 돕는 작은 실천이 하나님을 사랑하는 일임을 고백하고 기도한다.'
    ],
    steps: {
      intro: '말씀안경 착! 생각 쑥쑥 — 도움이 필요한 이웃을 살펴보고 하나님의 돌보심을 나눠요.',
      activity: '사랑손 바구니 도안을 선 따라 접고 손잡이를 풀칠해 붙인 뒤, 까슬이·보슬이를 붙여 도움 카드를 넣어요.',
      apply: '바구니에서 도움 카드를 뽑아 외로운 친구·아픈 이웃을 도울 방법을 이야기해요.',
      prayer: '하나님 아버지, 주변에 도움이 필요한 사람이 누구인지 잘 살피고 하나님처럼 사랑으로 돌보는 우리가 되게 도와주세요. 아멘.'
    },
    videos: [
      { id: 'v_43_demo', category: '공과시연', title: '12단원 43과 유치부 공과시연영상', url: 'https://www.youtube.com/watch?v=TdAD-SOzrkA' },
      { id: 'v_43_story', category: '성경스토리', title: '12단원 43과 영유아유치부 성경스토리', url: 'https://www.youtube.com/watch?v=WaY_E8yCxAY' },
      { id: 'v_12_song_43', category: '단원송(찬양)', title: '12단원송 - 샬롬을 보여줄래요', url: 'https://www.youtube.com/watch?v=GY3Lw_y24i4' },
      { id: 'v_12_chant_43', category: '단원 챈트', title: '12단원 챈트 [호세아 6장 1절]', url: 'https://www.youtube.com/watch?v=kvt_IYQ8oXE' }
    ],
    attachments: [],
    externalLinks: [{ id: 'ext_43', label: '총회교육.com 공과 자료실', url: 'http://총회교육.com' }]
  },
  {
    id: 'hana_6_44',
    course: '6과정 2학기',
    unit: '12단원',
    lesson: '44과',
    date: '2026-12-13',
    title: '하나님 나라의 온전한 회복을 기대하며 살아요',
    bigIdea: '예수님이 다시 오셔서 왕이 되실 때 마음과 관계와 온 세상을 아름답고 새롭게 회복하세요.',
    verse: '요한계시록 21장 5절 · 호세아 6장 1절',
    chant: '오라 우리가 여호와께로 돌아가자 (호세아 6장 1절)',
    song: '샬롬을 보여줄래요',
    materials: '44과 놀이북, 44과 스티커, 풀(양면테이프), 보석 스티커',
    status: '진행중',
    keywords: ['44과', '회복', '새롭게', '하나님 나라', '감사', '52과', '한 해'],
    keyPoints: [
      '깨어지고 아픈 세상을 하나님만이 완전히 새롭게 회복하실 수 있음을 배운다.',
      '큰 원 도안 세모에 왕 되신 예수님과 웃는 사람들·동물 스티커·보석·왕관 스티커를 붙인다.',
      '예수님을 왕으로 모시고 겸손히 옳은 일을 행하며 감사하는 삶을 결단한다.'
    ],
    steps: {
      intro: '말씀안경 착! 생각 쑥쑥 — 다툼과 슬픔이 사라지고 밝아진 회복된 세상 그림을 비교해요.',
      activity: '도안의 세모를 세워 예수님과 사람들을 풀로 붙이고, 웃는 동물·보석·왕관·하트 스티커로 회복된 나라를 꾸며요.',
      apply: '하나님이 새롭게 하실 나라를 기대하며 이번 주 감사할 일과 옳은 행동을 나눠요.',
      prayer: '하나님 아버지, 하나님만이 모든 것을 새롭게 하시는 분임을 믿어요. 온전한 회복을 기다리며 겸손히 옳은 일을 행하고 감사하며 살게 도와주세요. 아멘.'
    },
    videos: [
      { id: 'v_44_demo', category: '공과시연', title: '12단원 44과 유치부 공과시연영상', url: 'https://www.youtube.com/watch?v=jCqizmfs-RM' },
      { id: 'v_44_story', category: '성경스토리', title: '12단원 44과 영유아유치부 성경스토리', url: 'https://www.youtube.com/watch?v=BxhN-MB-3tI' },
      { id: 'v_12_song_44', category: '단원송(찬양)', title: '12단원송 - 샬롬을 보여줄래요', url: 'https://www.youtube.com/watch?v=GY3Lw_y24i4' },
      { id: 'v_12_chant_44', category: '단원 챈트', title: '12단원 챈트 [호세아 6장 1절]', url: 'https://www.youtube.com/watch?v=kvt_IYQ8oXE' }
    ],
    attachments: [],
    externalLinks: [{ id: 'ext_44', label: '총회교육.com 공과 자료실', url: 'http://총회교육.com' }]
  },
  {
    id: 'hana_6_xmas',
    course: '6과정 2학기',
    unit: '절기2',
    lesson: '성탄주일',
    date: '2026-12-20',
    title: '예수님이 세상에 오심을 기뻐해요',
    bigIdea: '별을 따라 왕이신 아기 예수님께 경배한 동방박사처럼, 우리도 소중한 마음을 모아 예수님께 드려요.',
    verse: '마태복음 2장 11절 · 누가복음 2장 11절',
    chant: '보배합을 열어 황금과 유향과 몰약을 예물로 드리니라 (마태복음 2:11)',
    song: '샬롬을 보여줄래요',
    materials: '성탄주일 놀이북, 풀(양면테이프), 색칠 도구(색연필/크레파스)',
    status: '예정',
    keywords: ['성탄', '아기 예수', '동방박사', '경배', '50과', '51과', '황금', '유향', '몰약', '누가복음 2', '마태복음 2'],
    keyPoints: [
      '반짝이는 별을 따라 아기 예수님께 황금(왕)·유향(하나님)·몰약(십자가)을 드린 동방박사 이야기를 배운다.',
      '동방박사와 함께 경배하는 내 모습을 색칠하고 뒷면 선물 상자에 예수님께 드릴 마음 선물을 그린다.',
      '지그재그로 도안을 접어 세우며 성탄은 우리에게도 일어난 오늘의 기쁜 소식임을 고백한다.'
    ],
    steps: {
      intro: '말씀안경 착! 생각 쑥쑥 — 밤하늘의 특별한 별을 따라 먼 길을 떠난 동방박사 이야기를 나눠요.',
      activity: '동방박사와 내 모습 도안을 떼어 색칠하고, 뒷면 열린 선물 상자에 예수님께 드릴 마음을 그린 뒤 지그재그로 접어 완성해요.',
      apply: '예수님을 사랑하는 마음, 말씀 잘 듣는 마음, 예배하는 시간 중 내가 드릴 선물을 발표해요.',
      prayer: '하나님 아버지, 우리에게 예수님을 보내주셔서 감사해요. 왕이신 예수님을 사랑하고 기쁨으로 경배하게 해주세요. 아멘.'
    },
    videos: [
      { id: 'v_xmas_demo', category: '공과시연', title: '[절기2] 성탄주일 유치부 공과시연영상', url: 'https://www.youtube.com/watch?v=DRf1vn-ncp8' },
      { id: 'v_xmas_story', category: '성경스토리', title: '[절기2] 성탄주일 영유아유치부 성경스토리', url: 'https://www.youtube.com/watch?v=q_JYO4xdvV4' },
      { id: 'v_xmas_family', category: '교사 참고', title: '[절기2] 성탄주일 영유아유치부 가정예배영상', url: 'https://www.youtube.com/watch?v=xqP5UGKvsio' },
      { id: 'v_12_song_xm', category: '단원송(찬양)', title: '12단원송 - 샬롬을 보여줄래요', url: 'https://www.youtube.com/watch?v=GY3Lw_y24i4' }
    ],
    attachments: [],
    externalLinks: [{ id: 'ext_xmas', label: '총회교육.com 성탄 자료실', url: 'http://총회교육.com' }]
  }
];

// 기존 공과(49~52과 또는 커스텀 공과)에 공식 하나바이블 유튜브·준비물·주제 자동 매칭
export function findBestCatalogMatch(lesson) {
  const hay = `${lesson.unit || ''} ${lesson.lesson || ''} ${lesson.title || ''} ${lesson.verse || ''} ${lesson.song || ''}`.toLowerCase();
  let best = null;
  let bestScore = 0;

  OFFICIAL_HANA_CATALOG.forEach((cat) => {
    let score = 0;
    if (lesson.lesson && cat.lesson === lesson.lesson) score += 10;
    (cat.keywords || []).forEach((kw) => {
      if (hay.includes(kw.toLowerCase())) score += 3;
    });
    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  });

  if (!best && hay.includes('12단원')) {
    best = OFFICIAL_HANA_CATALOG.find((c) => c.id === 'hana_6_44');
  }
  return best;
}

export function autoMapLessonWithCatalog(lesson) {
  const match = findBestCatalogMatch(lesson);
  if (!match) return { updated: lesson, matched: false };

  const existingUrls = new Set((lesson.videos || []).map((v) => extractYoutubeId(v.url)));
  const mergedVideos = [...(lesson.videos || [])];
  match.videos.forEach((v) => {
    const vid = extractYoutubeId(v.url);
    if (vid && !existingUrls.has(vid)) {
      mergedVideos.push({ ...v, id: `${v.id}_${Date.now().toString(36).slice(-3)}` });
      existingUrls.add(vid);
    }
  });

  const updated = {
    ...lesson,
    bigIdea: lesson.bigIdea?.trim() ? lesson.bigIdea : match.bigIdea,
    materials: lesson.materials?.trim() ? lesson.materials : match.materials,
    song: lesson.song?.trim() ? lesson.song : match.song,
    chant: lesson.chant?.trim() ? lesson.chant : match.chant,
    keyPoints: lesson.keyPoints?.length ? lesson.keyPoints : [...match.keyPoints],
    steps: {
      intro: lesson.steps?.intro?.trim() ? lesson.steps.intro : match.steps.intro,
      activity: lesson.steps?.activity?.trim() ? lesson.steps.activity : match.steps.activity,
      apply: lesson.steps?.apply?.trim() ? lesson.steps.apply : match.steps.apply,
      prayer: lesson.steps?.prayer?.trim() ? lesson.steps.prayer : match.steps.prayer
    },
    videos: mergedVideos,
    externalLinks: lesson.externalLinks?.length ? lesson.externalLinks : [...match.externalLinks]
  };
  return { updated, matched: true, matchedTitle: `${match.unit} ${match.lesson} (${match.title})` };
}

// 유튜브 URL 실시간 메타데이터 파싱 (CORS 지원 noembed + 공식 카탈로그 교차 매칭)
export async function parseYoutubeLessonUrl(rawUrl, apiKey = '') {
  const ytId = extractYoutubeId(rawUrl);
  if (!ytId) throw new Error('유효한 유튜브 링크(URL) 또는 11자리 영상 ID를 입력해 주세요.');
  const canonicalUrl = `https://www.youtube.com/watch?v=${ytId}`;

  // 1) 공식 카탈로그에 이미 있는 영상인지 즉시 확인
  const catalogMatch = OFFICIAL_HANA_CATALOG.find((cat) =>
    cat.videos.some((v) => extractYoutubeId(v.url) === ytId)
  );
  if (catalogMatch) {
    const matchedVid = catalogMatch.videos.find((v) => extractYoutubeId(v.url) === ytId);
    return {
      ytId,
      url: canonicalUrl,
      videoTitle: matchedVid?.title || catalogMatch.title,
      category: matchedVid?.category || '공과시연',
      course: catalogMatch.course,
      unit: catalogMatch.unit,
      lesson: catalogMatch.lesson,
      title: catalogMatch.title,
      bigIdea: catalogMatch.bigIdea,
      verse: catalogMatch.verse,
      chant: catalogMatch.chant,
      song: catalogMatch.song,
      materials: catalogMatch.materials,
      keyPoints: catalogMatch.keyPoints,
      steps: catalogMatch.steps,
      source: '공식 카탈로그 정밀 매칭'
    };
  }

  // 2) noembed.com CORS-free oEmbed로 실제 유튜브 제목·채널명 파싱
  let videoTitle = '';
  let author = '';
  try {
    const r = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(canonicalUrl)}`);
    if (r.ok) {
      const data = await r.json();
      videoTitle = String(data.title || '').trim();
      author = String(data.author_name || '').trim();
    }
  } catch (_) {}

  // 3) 제목에서 과정/단원/과/카테고리 자동 정규식 추출
  const courseM = videoTitle.match(/(\d+과정(?:\s*\d학기)?)/);
  const unitM = videoTitle.match(/(\d+단원|절기\d*)/);
  const lessonM = videoTitle.match(/(\d+과|성탄주일|부활주일|추수감사주일|어린이주일)/);
  const verseM = videoTitle.match(/\[([^\]]+\d+장[^\]]*)\]/);

  let category = '공과시연';
  if (/스토리|성경동화|설교/.test(videoTitle)) category = '성경스토리';
  else if (/단원송|찬양|율동|송/.test(videoTitle)) category = '단원송(찬양)';
  else if (/챈트|암송/.test(videoTitle)) category = '단원 챈트';
  else if (/가정예배|참고|강의/.test(videoTitle)) category = '교사 참고';

  const result = {
    ytId,
    url: canonicalUrl,
    videoTitle: videoTitle || `유튜브 영상 (${ytId})`,
    author,
    category,
    course: courseM ? courseM[1] : '6과정 2학기',
    unit: unitM ? unitM[1] : '',
    lesson: lessonM ? lessonM[1] : '',
    title: videoTitle || '',
    bigIdea: '',
    verse: verseM ? verseM[1] : '',
    chant: '',
    song: '',
    materials: lessonM ? `${lessonM[1]} 교회용 놀이북, 교사용 도움자료, 풀(양면테이프), 색연필` : '',
    keyPoints: [],
    steps: { intro: '', activity: '', apply: '', prayer: '' },
    source: videoTitle ? '유튜브 oEmbed 실시간 파싱' : '유튜브 링크 연결'
  };

  // 4) Gemini API 키가 있고 제목을 가져왔다면 핵심 주제·준비물·4단계 초안 자동 보강
  if (apiKey && videoTitle) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `유튜브 영상 제목 "${videoTitle}" (채널: ${author})을 바탕으로 한국 교회 유치부 하나바이블 공과 구성을 JSON으로 작성하세요(마크다운·이모지 금지):
{"bigIdea":"한 문장 핵심 메시지","materials":"유치부 공과 준비물","keyPoints":["포인트1","포인트2","포인트3"],"steps":{"intro":"도입 질문","activity":"놀이북 활동","apply":"생활 적용","prayer":"마무리 기도"}}`
                  }
                ]
              }
            ],
            generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
          })
        }
      );
      if (resp.ok) {
        const j = await resp.json();
        const parsed = JSON.parse(String(j?.candidates?.[0]?.content?.parts?.[0]?.text || '{}').replace(/```json|```/g, '').trim());
        if (parsed.bigIdea) result.bigIdea = parsed.bigIdea;
        if (parsed.materials) result.materials = parsed.materials;
        if (Array.isArray(parsed.keyPoints) && parsed.keyPoints.length) result.keyPoints = parsed.keyPoints;
        if (parsed.steps) result.steps = { ...result.steps, ...parsed.steps };
        result.source = '유튜브 파싱 + AI 자동 구성';
      }
    } catch (_) {}
  }

  return result;
}

// =====================================================================
// 4. 교사 직분·직책·담당반 파싱 및 포맷터 (출석부 100% 호환)
// =====================================================================
export function parseTeacherRoleMeta(teacher) {
  if (teacher.churchTitle || teacher.deptPosition || teacher.assignedClass) {
    return {
      churchTitle: teacher.churchTitle || '',
      deptPosition: teacher.deptPosition || '',
      assignedClass: teacher.assignedClass || ''
    };
  }
  const raw = String(teacher.role || '').trim();
  let churchTitle = '';
  let deptPosition = '';
  let assignedClass = '';

  const parenMatch = raw.match(/^([^(]+)\(([^)]+)\)$/);
  const main = parenMatch ? parenMatch[1].trim() : raw;
  const sub = parenMatch ? parenMatch[2].trim() : '';

  if (/전도사/.test(main)) {
    churchTitle = '전도사';
    deptPosition = '교역자';
    assignedClass = '임원/교역자';
  } else if (/목사/.test(main)) {
    churchTitle = '목사';
    deptPosition = '교역자';
    assignedClass = '임원/교역자';
  } else if (/부장|부감|총무|회계|서기|찬양|미디어|율동|반주/.test(main)) {
    deptPosition = main;
    assignedClass = sub || '임원/교역자';
  } else if (/반|새친구/.test(main)) {
    deptPosition = '담임교사';
    assignedClass = main;
  } else {
    deptPosition = main;
  }

  return { churchTitle, deptPosition, assignedClass };
}

export function formatTeacherDisplayRole(churchTitle, deptPosition, assignedClass) {
  const ct = String(churchTitle || '').trim();
  const dp = String(deptPosition || '').trim();
  const ac = String(assignedClass || '').trim();

  if (dp === '교역자' && ct) return `${ct}님`;
  if (dp === '담임교사' && ac && ac !== '임원/교역자') return ct ? `${ct} · ${ac}` : ac;
  const parts = [];
  if (ct) parts.push(ct);
  if (dp && dp !== '담임교사') parts.push(dp);
  if (ac && ac !== '임원/교역자') {
    if (parts.length) return `${parts.join(' ')}(${ac})`;
    return ac;
  }
  return parts.join(' ') || '교사';
}

// =====================================================================
// 5. 날짜 · 포맷 · 유튜브 ID · QR 유효성 검증 및 카드 PNG 익스포터
// =====================================================================
export function parseBirthdayMD(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  let m = s.match(/^\d{4}[.\-/](\d{1,2})[.\-/](\d{1,2})$/);
  if (!m) m = s.match(/^(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?$/);
  if (!m) m = s.match(/^(\d{2})(\d{2})$/);
  if (!m) return null;
  const month = Number(m[1]);
  const day = Number(m[2]);
  return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? { month, day } : null;
}

export function formatKRW(num) {
  return `${(Number(num) || 0).toLocaleString('ko-KR')}원`;
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n}B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)}KB`;
  return `${(n / (1024 * 1024)).toFixed(1)}MB`;
}

export function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function calcDDay(isoDate) {
  if (!isoDate) return '';
  const target = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return '';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((target - today) / 86400000);
  if (diff === 0) return 'D-DAY';
  return diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
}

export function calcDDayNum(isoDate) {
  if (!isoDate) return 9999;
  const target = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 9999;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86400000);
}

export function getNextSundayInfo() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const delta = (7 - today.getDay()) % 7;
  const sun = new Date(today);
  sun.setDate(today.getDate() + delta);
  const iso = `${sun.getFullYear()}-${String(sun.getMonth() + 1).padStart(2, '0')}-${String(sun.getDate()).padStart(2, '0')}`;
  return {
    iso,
    label: `${sun.getMonth() + 1}월 ${sun.getDate()}일 (주일)`,
    daysLeft: delta
  };
}

export function extractYoutubeId(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^[\w-]{11}$/.test(s)) return s;
  const patterns = [
    /(?:youtube\.com\/watch\?[^#]*v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
    /(?:youtube\.com\/live\/)([\w-]{11})/
  ];
  for (let i = 0; i < patterns.length; i++) {
    const m = s.match(patterns[i]);
    if (m && m[1]) return m[1];
  }
  return '';
}

// QR URL 정밀 진단기 (플레이스홀더/깨진 유튜브 ID/비정상 프로토콜 즉시 탐지)
export function validateQrUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return { status: 'error', message: '주소 비어있음' };
  let parsed = null;
  try {
    parsed = new URL(url);
  } catch (_) {
    return { status: 'error', message: '잘못된 URL 형식' };
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { status: 'error', message: 'http/https 필요' };
  }
  const lower = url.toLowerCase();
  if (/haesung-kids-|example\.com|placeholder|sample|test-url/.test(lower)) {
    return { status: 'warn', message: '임시 링크 · 교체 필요' };
  }
  if (/(youtube\.com|youtu\.be)/.test(parsed.hostname)) {
    const ytId = extractYoutubeId(url);
    if (!ytId && !parsed.pathname.startsWith('/@') && !parsed.pathname.startsWith('/c/') && !parsed.pathname.startsWith('/playlist')) {
      return { status: 'warn', message: '유튜브 ID 확인 필요' };
    }
  }
  if (new TextEncoder().encode(url).length > 205) {
    return { status: 'warn', message: 'URL 길이 초과 (단축 권장)' };
  }
  return { status: 'ok', message: '스캔 정상' };
}

export function downloadSvgElementAsPng(svgEl, filename, pixelSize = 1024, labelText = '') {
  if (!svgEl) return;
  const svgStr = new XMLSerializer().serializeToString(svgEl);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const hasLabel = Boolean(labelText && labelText.trim());
    const W = pixelSize;
    const H = hasLabel ? Math.round(pixelSize * 1.18) : pixelSize;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, W, W);
    if (hasLabel) {
      ctx.imageSmoothingEnabled = true;
      ctx.fillStyle = '#111827';
      ctx.font = `800 ${Math.round(pixelSize * 0.048)}px Pretendard, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(labelText.trim(), W / 2, W + Math.round(pixelSize * 0.095));
      ctx.fillStyle = '#6B7280';
      ctx.font = `600 ${Math.round(pixelSize * 0.028)}px Pretendard, sans-serif`;
      ctx.fillText('해성교회 유치부 · 스마트폰 카메라로 스캔하세요', W / 2, W + Math.round(pixelSize * 0.142));
    }
    URL.revokeObjectURL(url);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = filename;
    a.click();
  };
  img.src = url;
}

// =====================================================================
// 6. 100% 실제 데이터 기반 통합 텔레메트리 엔진
// =====================================================================
export function computeLiveTelemetry(attData, juboData, sharedBirthdays, platformEvents) {
  const connectedAtt = Boolean(attData && Array.isArray(attData.students) && Array.isArray(attData.teachers));
  const connectedJubo = Boolean(juboData && typeof juboData === 'object');

  const students = connectedAtt ? attData.students : [];
  const teachers = connectedAtt ? attData.teachers : [];
  const studentAtt = attData?.studentAtt || {};
  const teacherAtt = attData?.teacherAtt || {};
  const weeklyRecords = attData?.weeklyRecords || {};
  const absenceReasons = attData?.absenceReasons || {};
  const vbsAtt = attData?.vbsAtt || {};
  const talentLogs = Array.isArray(attData?.talentLogs) ? attData.talentLogs : [];
  const rules = { ...DEFAULT_TALENT_RULES, ...(attData?.talentRules || {}) };

  const bdayMap = new Map();
  (Array.isArray(sharedBirthdays) ? sharedBirthdays : []).forEach((b) => {
    if (b?.id && b.birthday) bdayMap.set(b.id, b.birthday);
    if (b?.name && b.birthday) bdayMap.set(String(b.name).trim(), b.birthday);
  });

  const dateSet = new Set();
  Object.values(studentAtt).forEach((m) => Object.keys(m || {}).forEach((d) => dateSet.add(d)));
  Object.values(teacherAtt).forEach((m) => Object.keys(m || {}).forEach((d) => dateSet.add(d)));
  Object.keys(weeklyRecords).forEach((d) => dateSet.add(d));
  const allDates = Array.from(dateSet).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();

  const targetYear = allDates.length ? Number(allDates[allDates.length - 1].slice(0, 4)) : new Date().getFullYear();
  const yearDates = allDates.filter((d) => d.startsWith(`${targetYear}-`));

  const weekSummaries = yearDates.map((iso) => {
    let sP = 0;
    let sA = 0;
    let tP = 0;
    let tA = 0;
    students.forEach((s) => {
      const mk = studentAtt[s.id]?.[iso];
      if (mk === 'P') sP++;
      else if (mk === 'A') sA++;
    });
    teachers.forEach((t) => {
      const mk = teacherAtt[t.id]?.[iso];
      if (mk === 'P') tP++;
      else if (mk === 'A') tA++;
    });
    const rec = weeklyRecords[iso] || {};
    const offering = Number(rec.offering) || 0;
    const special = (rec.specialOfferings || []).reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
    const hasAtt = sP + sA + tP + tA > 0;
    return {
      iso,
      month: Number(iso.slice(5, 7)),
      sP,
      sA,
      tP,
      tA,
      sRate: sP + sA > 0 ? Math.round((sP / (sP + sA)) * 100) : 0,
      tRate: tP + tA > 0 ? Math.round((tP / (tP + tA)) * 100) : 0,
      offering,
      special,
      totalOffering: offering + special,
      hasAtt
    };
  });

  const recordedWeeks = weekSummaries.filter((w) => w.hasAtt);
  const latestWeek = recordedWeeks[recordedWeeks.length - 1] || null;
  const recent3Isos = recordedWeeks.slice(-3).map((w) => w.iso);

  const monthlyStats = Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1;
    const mw = weekSummaries.filter((w) => w.month === month);
    const recW = mw.filter((w) => w.hasAtt);
    const sumSP = recW.reduce((a, b) => a + b.sP, 0);
    const sumSA = recW.reduce((a, b) => a + b.sA, 0);
    const sumTP = recW.reduce((a, b) => a + b.tP, 0);
    const totalOffering = mw.reduce((a, b) => a + b.totalOffering, 0);
    return {
      month,
      recordedCount: recW.length,
      avgStudent: recW.length ? sumSP / recW.length : 0,
      avgTeacher: recW.length ? sumTP / recW.length : 0,
      studentRate: sumSP + sumSA > 0 ? Math.round((sumSP / (sumSP + sumSA)) * 100) : 0,
      totalOffering
    };
  });

  const studentRows = students.map((s) => {
    let p = 0;
    let a = 0;
    yearDates.forEach((iso) => {
      const mk = studentAtt[s.id]?.[iso];
      if (mk === 'P') p++;
      else if (mk === 'A') a++;
    });
    const vbsP = Object.values(vbsAtt[s.id] || {}).filter((v) => v === 'P').length;
    const myLogs = talentLogs.filter((l) => l.studentId === s.id);
    const manualBonus = myLogs.filter((l) => Number(l.amount) > 0).reduce((acc, x) => acc + Number(x.amount), 0);
    const manualSpent = myLogs.filter((l) => Number(l.amount) < 0).reduce((acc, x) => acc + Math.abs(Number(x.amount)), 0);
    const autoTalent = p * (Number(rules.present) || 0) + vbsP * (Number(rules.vbs) || 0);
    const totalTalent = autoTalent + manualBonus - manualSpent;
    const consecutiveAbsent =
      !s.isGuest && recent3Isos.length >= 3 && recent3Isos.every((iso) => studentAtt[s.id]?.[iso] === 'A');
    const latestMark = latestWeek ? studentAtt[s.id]?.[latestWeek.iso] || null : null;
    const birthday = String(s.birthday || bdayMap.get(s.id) || bdayMap.get(String(s.name || '').trim()) || '').trim();
    return {
      ...s,
      birthday,
      present: p,
      absent: a,
      rate: p + a > 0 ? Math.round((p / (p + a)) * 100) : 0,
      autoTalent,
      manualBonus,
      manualSpent,
      totalTalent,
      consecutiveAbsent,
      latestMark
    };
  });

  const teacherRows = teachers.map((t) => {
    let p = 0;
    let a = 0;
    yearDates.forEach((iso) => {
      const mk = teacherAtt[t.id]?.[iso];
      if (mk === 'P') p++;
      else if (mk === 'A') a++;
    });
    const meta = parseTeacherRoleMeta(t);
    return {
      ...t,
      ...meta,
      present: p,
      absent: a,
      rate: p + a > 0 ? Math.round((p / (p + a)) * 100) : 0,
      latestMark: latestWeek ? teacherAtt[t.id]?.[latestWeek.iso] || null : null
    };
  });

  const classNames =
    Array.isArray(attData?.classes) && attData.classes.length
      ? attData.classes
      : Array.from(new Set(studentRows.map((s) => s.className).filter(Boolean)));

  const classStats = classNames
    .map((cls) => {
      const members = studentRows.filter((s) => s.className === cls);
      const sumP = members.reduce((a, b) => a + b.present, 0);
      const sumA = members.reduce((a, b) => a + b.absent, 0);
      const sumTalent = members.reduce((a, b) => a + b.totalTalent, 0);
      return {
        className: cls,
        count: members.length,
        teacher: members.find((m) => m.teacher)?.teacher || '',
        rate: sumP + sumA > 0 ? Math.round((sumP / (sumP + sumA)) * 100) : 0,
        sumTalent
      };
    })
    .filter((c) => c.count > 0);

  const reasonMap = {};
  let totalReasons = 0;
  Object.entries(absenceReasons).forEach(([iso, dayObj]) => {
    if (!iso.startsWith(`${targetYear}-`)) return;
    Object.values(dayObj || {}).forEach((r) => {
      const cat = r?.category || '기타';
      reasonMap[cat] = (reasonMap[cat] || 0) + 1;
      totalReasons++;
    });
  });
  const reasonStats = Object.entries(reasonMap)
    .map(([category, count]) => ({
      category,
      count,
      pct: totalReasons ? Math.round((count / totalReasons) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count);

  const curMonth = Number(juboData?.month) || new Date().getMonth() + 1;
  const monthBirthdays = studentRows
    .map((s) => {
      const parsed = parseBirthdayMD(s.birthday);
      return parsed && parsed.month === curMonth ? { ...s, ...parsed } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.day - b.day);

  const regularStudents = studentRows.filter((s) => !s.isGuest);
  const totalSP = recordedWeeks.reduce((a, b) => a + b.sP, 0);
  const totalSA = recordedWeeks.reduce((a, b) => a + b.sA, 0);
  const totalTP = recordedWeeks.reduce((a, b) => a + b.tP, 0);
  const totalTA = recordedWeeks.reduce((a, b) => a + b.tA, 0);
  const totalOfferingYear = weekSummaries.reduce((a, b) => a + b.totalOffering, 0);
  const offeringWeeksCount = weekSummaries.filter((w) => w.totalOffering > 0).length;
  const totalTalentPool = regularStudents.reduce((a, b) => a + b.totalTalent, 0);

  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingEvent =
    [...(platformEvents || [])]
      .filter((e) => e.date >= todayIso && e.stage !== 'done')
      .sort((a, b) => a.date.localeCompare(b.date))[0] || null;

  return {
    connectedAtt,
    connectedJubo,
    targetYear,
    curMonth,
    recordedWeeksCount: recordedWeeks.length,
    latestWeek,
    regularCount: regularStudents.length,
    studentCount: studentRows.length,
    teacherCount: teacherRows.length,
    avgStudentPresent: recordedWeeks.length ? Number((totalSP / recordedWeeks.length).toFixed(1)) : 0,
    overallStudentRate: totalSP + totalSA > 0 ? Math.round((totalSP / (totalSP + totalSA)) * 100) : 0,
    overallTeacherRate: totalTP + totalTA > 0 ? Math.round((totalTP / (totalTP + totalTA)) * 100) : 0,
    totalOfferingYear,
    avgWeeklyOffering: offeringWeeksCount ? Math.round(totalOfferingYear / offeringWeeksCount) : 0,
    totalTalentPool,
    talentRules: rules,
    talentLogs,
    monthlyStats,
    classStats,
    reasonStats,
    totalReasons,
    studentRows,
    teacherRows,
    topTalentStudents: [...regularStudents].sort((a, b) => b.totalTalent - a.totalTalent).slice(0, 8),
    careStudents: studentRows.filter((s) => s.consecutiveAbsent),
    monthBirthdays,
    upcomingEvent,
    jubo: {
      dateStr: juboData?.dateStr || '',
      sermonTitle: juboData?.sermonTitle || '',
      sermonVerse: juboData?.sermonVerse || '',
      chantVerse: juboData?.verseRef || juboData?.chantVerse || '',
      worshipPresider: juboData?.worshipPresider || '',
      praiseLeader: juboData?.praiseLeader || '',
      prayerPerson: juboData?.prayerPerson || '',
      offeringKid: juboData?.offeringKid || '',
      birthdays: juboData?.birthdays || '',
      rosterRows: Array.isArray(juboData?.rosterRows) ? juboData.rosterRows : []
    }
  };
}

export function appendTalentToAttendance(studentId, amount, reason, dateIso) {
  const cur = loadJsonSafe(ATT_KEY, null);
  if (!cur || !Array.isArray(cur.students)) return false;
  const amt = Number(amount) || 0;
  if (!amt) return false;
  const log = {
    id: `tl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    studentId,
    date: dateIso || new Date().toISOString().slice(0, 10),
    amount: amt,
    reason: String(reason || '').trim() || (amt > 0 ? '포탈 지급' : '달란트 사용')
  };
  cur.talentLogs = [log, ...(Array.isArray(cur.talentLogs) ? cur.talentLogs : [])];
  saveJsonSafe(ATT_KEY, cur);
  broadcastHaesungSync('portal-talent');
  return true;
}

export function appendNewsToJuboStudio(newsText) {
  const clean = String(newsText || '').trim();
  if (!clean) return false;
  const cur = loadJsonSafe(JUBO_KEY, null);
  if (!cur || typeof cur !== 'object') return false;
  cur.news = [...(Array.isArray(cur.news) ? cur.news : []), clean];
  saveJsonSafe(JUBO_KEY, cur);
  broadcastHaesungSync('portal-jubo-news');
  return true;
}

// =====================================================================
// 7. 초정밀 교사 STT 도메인 교정 + 멀티포맷(카톡/액션테이블/주보2줄) 구조화 엔진
// =====================================================================
const CHURCH_STT_REPLACEMENTS = [
  [/하나\s*바이블/g, '하나바이블'],
  [/달란\s*트/g, '달란트'],
  [/유치\s*부/g, '유치부'],
  [/공\s*과\s*책/g, '공과책'],
  [/놀이\s*부|놀이\s*북/g, '놀이북'],
  [/가스리\s*보스리|까스리\s*보스리/g, '까슬이·보슬이'],
  [/심\s*방/g, '심방'],
  [/주\s*보/g, '주보'],
  [/찬\s*양\s*율동/g, '찬양·율동'],
  [/대표\s*기도/g, '대표기도'],
  [/교사\s*기도회/g, '교사 기도회'],
  [/월례\s*회/g, '월례회'],
  [/성탄\s*절/g, '성탄절'],
  [/동방\s*박사/g, '동방박사'],
  [/헌금\s*위원/g, '헌금위원'],
  [/전도\s*사님/g, '전도사님']
];

export function refineKoreanChurchTranscript(rawText) {
  let text = String(rawText || '').trim();
  if (!text) return '';
  CHURCH_STT_REPLACEMENTS.forEach(([re, rep]) => {
    text = text.replace(re, rep);
  });
  return text.replace(/[ \t]{2,}/g, ' ').trim();
}

export function analyzeTeacherSttLocally(rawTranscript, contextDate, teacherNames = [], studentNames = []) {
  const cleaned = refineKoreanChurchTranscript(rawTranscript);
  if (!cleaned) {
    return {
      cleanedTranscript: '',
      kakaoNotice: '',
      juboDigest: '',
      actionItems: [],
      mentionedTeachers: [],
      mentionedStudents: [],
      schedule: [],
      care: []
    };
  }

  const mentionedTeachers = teacherNames.filter((n) => n && cleaned.includes(n));
  const mentionedStudents = studentNames.filter((n) => n && cleaned.includes(n));

  const sentences = cleaned
    .split(/(?<=[.?!요다])\s+|\n+|(?=\[[^\]]+\])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  const schedule = [];
  const tasks = [];
  const care = [];
  const core = [];
  const actionItems = [];

  sentences.forEach((line, idx) => {
    const cleanLine = line.replace(/^\[[^\]]+\]\s*/, '').trim();
    const isTaggedCare = line.startsWith('[심방]');
    const isTaggedTask = line.startsWith('[준비물]');
    const isTaggedSched = line.startsWith('[일정]');

    const owner = teacherNames.find((n) => n && cleanLine.includes(n)) || '미지정';
    const dueM = cleanLine.match(/(\d{1,2}월\s*\d{1,2}일|이번\s*주일|다음\s*주일|토요일|금요일|오늘|내일|\d{1,2}시(?:\s*\d{1,2}분)?)/);
    const due = dueM ? dueM[1] : '금주 주일';
    const isUrgent = /긴급|꼭|반드시|오늘|내일|마감|필수|정시/.test(cleanLine);

    if (isTaggedCare || /결석|심방|새친구|생일|아프|감기|기도제목|안부|연락|축하/.test(cleanLine)) {
      care.push(cleanLine);
      actionItems.push({
        id: `act_${idx}`,
        title: cleanLine,
        assignee: owner,
        due,
        priority: isUrgent ? '긴급' : '높음',
        category: '심방/생일'
      });
    } else if (isTaggedTask || /준비|챙겨|가져|당번|기도|찬양|사회|헌금|청소|간식|자료|놀이북|영상|출력|인쇄|확인|담당|발주|구매/.test(cleanLine)) {
      tasks.push(cleanLine);
      actionItems.push({
        id: `act_${idx}`,
        title: cleanLine,
        assignee: owner,
        due,
        priority: isUrgent ? '긴급' : '보통',
        category: '준비/당번'
      });
    } else if (isTaggedSched || /\d{1,2}시|\d{1,2}분|오전|오후|주일|토요일|월례회|기도회|리허설|모임|일정|\d{1,2}월\s*\d{1,2}일/.test(cleanLine)) {
      schedule.push(cleanLine);
    } else {
      core.push(cleanLine);
    }
  });

  const blocks = [`[해성유치부 교사 공지]`, `기준일: ${contextDate || new Date().toISOString().slice(0, 10)}`];
  if (core.length) blocks.push('', '1. 핵심 전달사항', ...core.map((x) => `- ${x}`));
  if (schedule.length) blocks.push('', '2. 일정 · 시간', ...schedule.map((x) => `- ${x}`));
  if (tasks.length) blocks.push('', '3. 준비물 · 실행 체크', ...tasks.map((x) => `- ${x}`));
  if (care.length) blocks.push('', '4. 심방 · 생일 · 기도제목', ...care.map((x) => `- ${x}`));
  if (!core.length && !schedule.length && !tasks.length && !care.length) {
    blocks.push('', '1. 전달 내용', `- ${cleaned}`);
  }
  blocks.push('', '확인하신 선생님께서는 댓글로 체크 부탁드립니다.');

  const juboDigest = [...schedule.slice(0, 1), ...core.slice(0, 1), ...tasks.slice(0, 1)]
    .filter(Boolean)
    .join(' / ')
    .slice(0, 140);

  return {
    cleanedTranscript: cleaned,
    kakaoNotice: blocks.join('\n'),
    juboDigest: juboDigest || cleaned.slice(0, 120),
    actionItems,
    mentionedTeachers,
    mentionedStudents,
    schedule,
    care
  };
}

export async function analyzeTeacherSttWithGemini(apiKey, rawTranscript, contextDate, sermonTitle, teacherNames = [], studentNames = []) {
  if (!apiKey) throw new Error('Gemini API 키가 등록되어 있지 않습니다.');
  const cleaned = refineKoreanChurchTranscript(rawTranscript);
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `당신은 한국 교회 유치부 수석 운영 디렉터입니다. 아래 교사 회의/공지 녹음 원문을 초정밀 분석해 JSON으로만 출력하세요(마크다운·이모지 절대 금지).
기준일: ${contextDate}, 금주 설교: ${sermonTitle || '미정'}
등록 교사 명단: ${teacherNames.join(', ') || '없음'}
등록 어린이 명단: ${studentNames.join(', ') || '없음'}

규칙:
- 원문의 구어체/오타를 교정하고 등록 교사·어린이 실명을 정확히 매칭하세요.
- kakaoNotice: 카카오톡 교사 단톡방용 완성 공지(번호 구조화, 줄바꿈 명확, 이모지 0개)
- juboDigest: 주보 소식란에 넣을 1~2줄 압축 광고 문구
- actionItems: [{"title":"실행할 일","assignee":"교사 실명 또는 미지정","due":"기한/시간","priority":"긴급|높음|보통","category":"준비/당번|심방/생일|일정"}]

[원문]
${cleaned}`
              }
            ]
          }
        ],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
      })
    }
  );
  if (!resp.ok) throw new Error('AI 정밀 요약 호출 실패');
  const json = await resp.json();
  const parsed = JSON.parse(String(json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}').replace(/```json|```/g, '').trim());
  const local = analyzeTeacherSttLocally(cleaned, contextDate, teacherNames, studentNames);
  return {
    cleanedTranscript: cleaned,
    kakaoNotice: String(parsed.kakaoNotice || local.kakaoNotice).trim(),
    juboDigest: String(parsed.juboDigest || local.juboDigest).trim(),
    actionItems: Array.isArray(parsed.actionItems) && parsed.actionItems.length
      ? parsed.actionItems.map((a, i) => ({
          id: `ai_act_${i}`,
          title: String(a.title || '').trim(),
          assignee: String(a.assignee || '미지정').trim(),
          due: String(a.due || '금주 주일').trim(),
          priority: ['긴급', '높음', '보통'].includes(a.priority) ? a.priority : '보통',
          category: String(a.category || '준비/당번').trim()
        })).filter((a) => a.title)
      : local.actionItems,
    mentionedTeachers: local.mentionedTeachers,
    mentionedStudents: local.mentionedStudents,
    schedule: local.schedule,
    care: local.care
  };
}

export async function transcribeAndAnalyzeAudioWithGemini(apiKey, audioBlob, contextDate, sermonTitle, teacherNames = [], studentNames = []) {
  if (!apiKey) throw new Error('음성파일 자동 STT는 [API 설정]에서 Gemini API 키 등록이 필요합니다.');
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error('오디오 파일 읽기 실패'));
    reader.readAsDataURL(audioBlob);
  });

  const mimeType = audioBlob.type && audioBlob.type.startsWith('audio/') ? audioBlob.type : 'audio/webm';
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { inlineData: { mimeType, data: base64 } },
              {
                text: `이 한국어 음성 녹음을 정확히 받아쓰기(STT)한 뒤 해성유치부 교사 공지용으로 구조화 분석해 JSON으로만 답하세요(마크다운·이모지 금지).
기준일: ${contextDate}, 등록 교사: ${teacherNames.join(', ')}, 등록 어린이: ${studentNames.join(', ')}
스키마:
{"transcript":"전체 받아쓰기 원문","kakaoNotice":"교사 단톡방용 요약 공지","juboDigest":"주보용 1~2줄 요약","actionItems":[{"title":"실행 항목","assignee":"담당 교사 또는 미지정","due":"기한","priority":"긴급|높음|보통","category":"준비/당번|심방/생일"}]}`
              }
            ]
          }
        ],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
      })
    }
  );
  if (!resp.ok) throw new Error('오디오 STT 요청 실패 (15MB 이하 권장)');
  const json = await resp.json();
  const parsed = JSON.parse(String(json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}').replace(/```json|```/g, '').trim());
  const transcript = refineKoreanChurchTranscript(parsed.transcript || '');
  const local = analyzeTeacherSttLocally(transcript, contextDate, teacherNames, studentNames);
  return {
    transcript,
    cleanedTranscript: transcript,
    kakaoNotice: String(parsed.kakaoNotice || local.kakaoNotice).trim(),
    juboDigest: String(parsed.juboDigest || local.juboDigest).trim(),
    actionItems: Array.isArray(parsed.actionItems) && parsed.actionItems.length
      ? parsed.actionItems.map((a, i) => ({
          id: `aud_act_${i}`,
          title: String(a.title || '').trim(),
          assignee: String(a.assignee || '미지정').trim(),
          due: String(a.due || '금주 주일').trim(),
          priority: ['긴급', '높음', '보통'].includes(a.priority) ? a.priority : '보통',
          category: String(a.category || '준비/당번').trim()
        })).filter((a) => a.title)
      : local.actionItems,
    mentionedTeachers: local.mentionedTeachers,
    mentionedStudents: local.mentionedStudents,
    schedule: local.schedule,
    care: local.care
  };
}

export async function polishNoticeTextWithGemini(apiKey, rawText, tone) {
  if (!apiKey) throw new Error('Gemini API 키가 등록되어 있지 않습니다.');
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `한국 교회 유치부 디렉터로서 아래 안내문을 ${tone} 톤으로 간결하고 정중하게 다듬어 주세요. 이모지 및 마크다운(**) 금지, 순수 텍스트만 출력하세요.\n\n${rawText}`
              }
            ]
          }
        ],
        generationConfig: { temperature: 0.35 }
      })
    }
  );
  if (!resp.ok) throw new Error('AI 다듬기 호출 실패');
  const json = await resp.json();
  const out = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!out.trim()) throw new Error('빈 응답');
  return out.trim();
}

// =====================================================================
// 8. Notion · Confluence · Jira 하이브리드 연간행사 파싱 & 능동 리스크 엔진
// =====================================================================
export const EVENT_STAGES = [
  { id: 'backlog', label: '기획 (Backlog)', short: '기획' },
  { id: 'in_progress', label: '준비중 (In Progress)', short: '준비중' },
  { id: 'review', label: '최종점검 (Review)', short: '점검' },
  { id: 'done', label: '완료 (Done)', short: '완료' }
];

export function normalizeEventItem(ev) {
  const stageMap = { 기획중: 'backlog', 준비중: 'in_progress', 최종점검: 'review', 완료: 'done' };
  const stage = ['backlog', 'in_progress', 'review', 'done'].includes(ev.stage)
    ? ev.stage
    : stageMap[ev.status] || 'backlog';

  // 기존 단순 checklist -> Jira 스타일 issues로 무손실 업그레이드
  let issues = Array.isArray(ev.issues) ? ev.issues : [];
  if (!issues.length && Array.isArray(ev.checklist) && ev.checklist.length) {
    issues = ev.checklist.map((ck, idx) => ({
      id: ck.id || `iss_${Date.now()}_${idx}`,
      key: `HS-${idx + 1}`,
      title: ck.text || ck.title || '',
      status: ck.done ? 'done' : 'todo',
      priority: idx === 0 ? '높음' : '보통',
      assignee: '미지정',
      dueDate: ev.date || ''
    }));
  }

  const budgetItems = Array.isArray(ev.budgetItems) ? ev.budgetItems : [];
  const computedBudget = budgetItems.length ? budgetItems.reduce((a, b) => a + (Number(b.planned) || 0), 0) : Number(ev.budget) || 0;
  const computedSpent = budgetItems.length ? budgetItems.reduce((a, b) => a + (Number(b.actual) || 0), 0) : Number(ev.spent) || 0;

  return {
    id: ev.id || `ev_${Date.now()}`,
    title: ev.title || '신규 행사',
    category: ev.category || '정기행사',
    stage,
    date: ev.date || '',
    time: ev.time || '오전 10시 50분',
    location: ev.location || '2층 유치부실',
    owner: ev.owner || '미지정',
    targetGroup: ev.targetGroup || '유치부 어린이 · 학부모',
    description: ev.description || '',
    safetyPlan: ev.safetyPlan || '',
    budget: computedBudget,
    spent: computedSpent,
    budgetItems,
    issues,
    comments: Array.isArray(ev.comments) ? ev.comments : []
  };
}

// 능동 대처 리스크 진단기 (D-Day · 미완료 긴급 이슈 · 담당자 누락 · 예산 초과 자동 계산)
export function evaluateEventHealth(ev) {
  const days = calcDDayNum(ev.date);
  const issues = ev.issues || [];
  const total = issues.length;
  const done = issues.filter((i) => i.status === 'done').length;
  const progress = total > 0 ? Math.round((done / total) * 100) : ev.stage === 'done' ? 100 : 0;
  const openUrgent = issues.filter((i) => i.status !== 'done' && (i.priority === '긴급' || i.priority === '높음'));
  const unassigned = issues.filter((i) => i.status !== 'done' && (!i.assignee || i.assignee === '미지정'));
  const overdueIssues = issues.filter((i) => i.status !== 'done' && i.dueDate && calcDDayNum(i.dueDate) < 0);
  const budgetRatio = ev.budget > 0 ? Math.round((ev.spent / ev.budget) * 100) : 0;

  const alerts = [];
  if (ev.stage !== 'done') {
    if (days >= 0 && days <= 7 && progress < 100) {
      alerts.push({ level: 'critical', text: `행사 D-${days} 임박 · 잔여 태스크 ${total - done}건 즉시 점검 필요` });
    } else if (days >= 0 && days <= 14 && openUrgent.length > 0) {
      alerts.push({ level: 'warn', text: `D-${days} · 긴급/높음 미완료 태스크 ${openUrgent.length}건` });
    }
    if (overdueIssues.length > 0) {
      alerts.push({ level: 'critical', text: `마감 기한 초과 태스크 ${overdueIssues.length}건` });
    }
    if (unassigned.length > 0) {
      alerts.push({ level: 'warn', text: `담당 교사 미지정 태스크 ${unassigned.length}건` });
    }
    if (budgetRatio > 100) {
      alerts.push({ level: 'critical', text: `예산 초과 집행 (${budgetRatio}%)` });
    } else if (budgetRatio >= 90) {
      alerts.push({ level: 'warn', text: `예산 소진율 ${budgetRatio}% 도달` });
    }
  }

  const riskLevel = alerts.some((a) => a.level === 'critical')
    ? '위험'
    : alerts.some((a) => a.level === 'warn')
    ? '주의'
    : '안정';

  return {
    days,
    total,
    done,
    progress,
    openUrgentCount: openUrgent.length,
    unassignedCount: unassigned.length,
    budgetRatio,
    alerts,
    riskLevel
  };
}

// 텍스트/계획서/카톡 공지 -> Notion/Jira 구조화 행사 자동 파서 (로컬 + AI 듀얼)
export function parseEventFromRawTextLocally(rawText, teacherNames = []) {
  const text = String(rawText || '').trim();
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const firstLine = (lines[0] || '신규 행사').replace(/^\[|\]$/g, '').trim();

  // 날짜 파싱 (2026-12-20 / 2026.12.20 / 12월 20일)
  let date = '';
  const isoM = text.match(/(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  const korM = text.match(/(\d{1,2})월\s*(\d{1,2})일/);
  if (isoM) {
    date = `${isoM[1]}-${String(isoM[2]).padStart(2, '0')}-${String(isoM[3]).padStart(2, '0')}`;
  } else if (korM) {
    const yr = new Date().getFullYear();
    date = `${yr}-${String(korM[1]).padStart(2, '0')}-${String(korM[2]).padStart(2, '0')}`;
  } else {
    date = getNextSundayInfo().iso;
  }

  const timeM = text.match(/((?:오전|오후)\s*\d{1,2}시(?:\s*\d{1,2}분)?|\d{1,2}:\d{2})/);
  const locM = text.match(/(?:장소|위치)\s*[:：]\s*([^\n]+)/) || text.match(/(본당[^\n,]*|유치부실[^\n,]*|비전홀[^\n,]*|교육관[^\n,]*)/);
  const budgetM = text.match(/(\d+(?:,\d{3})+)\s*원|(\d+)\s*만\s*원/);
  let budget = 0;
  if (budgetM) {
    if (budgetM[1]) budget = Number(budgetM[1].replace(/,/g, ''));
    else if (budgetM[2]) budget = Number(budgetM[2]) * 10000;
  }

  const owner = teacherNames.find((n) => n && text.includes(n)) || '미지정';
  const category = /성탄|부활|추수|절기/.test(text) ? '절기행사' : /달란트|소풍|캠프|시장/.test(text) ? '특별활동' : '정기행사';

  const issues = [];
  lines.slice(1).forEach((line) => {
    if (/^[-•*·\d.)]/.test(line) || /준비|발주|확인|연습|예약|구매|점검|제작|발송/.test(line)) {
      const clean = line.replace(/^[-•*·\d.)\s]+/, '').trim();
      if (clean.length < 3 || /^(일시|날짜|장소|시간|예산)\s*[:：]/.test(clean)) return;
      const assignee = teacherNames.find((n) => n && clean.includes(n)) || '미지정';
      issues.push({
        id: `iss_${Date.now()}_${issues.length}`,
        key: `HS-${issues.length + 1}`,
        title: clean,
        status: 'todo',
        priority: /긴급|필수|발주|안전|예약/.test(clean) ? '높음' : '보통',
        assignee,
        dueDate: date
      });
    }
  });

  return normalizeEventItem({
    id: `ev_${Date.now()}`,
    title: firstLine.slice(0, 48),
    category,
    stage: 'in_progress',
    date,
    time: timeM ? timeM[1] : '오전 10시 50분',
    location: locM ? locM[1].trim() : '2층 유치부실',
    owner,
    description: lines.slice(0, 3).join(' ').slice(0, 180),
    budget,
    spent: 0,
    issues
  });
}

export async function parseEventFromRawTextWithGemini(apiKey, rawText, teacherNames = []) {
  if (!apiKey) return parseEventFromRawTextLocally(rawText, teacherNames);
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `아래 유치부 행사 계획서/공지 원문을 분석하여 Notion/Jira 형식의 행사 JSON으로만 출력하세요(마크다운·이모지 금지).
등록 교사 명단: ${teacherNames.join(', ') || '없음'}
스키마:
{"title":"행사명","category":"절기행사|정기행사|특별활동","date":"YYYY-MM-DD","time":"시간","location":"장소","owner":"총괄 교사 또는 미지정","description":"2줄 핵심 요약","safetyPlan":"안전/주의사항","budget":숫자,"issues":[{"title":"세부 준비 태스크","priority":"긴급|높음|보통","assignee":"담당 교사 또는 미지정","dueDate":"YYYY-MM-DD"}]}

[원문]
${rawText}`
              }
            ]
          }
        ],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
      })
    }
  );
  if (!resp.ok) return parseEventFromRawTextLocally(rawText, teacherNames);
  const j = await resp.json();
  const parsed = JSON.parse(String(j?.candidates?.[0]?.content?.parts?.[0]?.text || '{}').replace(/```json|```/g, '').trim());
  return normalizeEventItem({
    ...parsed,
    stage: 'in_progress',
    issues: Array.isArray(parsed.issues)
      ? parsed.issues.map((it, idx) => ({
          id: `iss_${Date.now()}_${idx}`,
          key: `HS-${idx + 1}`,
          title: String(it.title || '').trim(),
          status: 'todo',
          priority: ['긴급', '높음', '보통'].includes(it.priority) ? it.priority : '보통',
          assignee: String(it.assignee || '미지정').trim(),
          dueDate: it.dueDate || parsed.date || ''
        })).filter((x) => x.title)
      : []
  });
}

// =====================================================================
// 9. 나노바나나 시각자료 생성기 + 인터랙티브 SVG 차트 2종
// =====================================================================
export const ART_PRESETS = [
  {
    id: 'sermon_slide',
    label: '설교 · 주보 삽화',
    ratio: '16:9',
    juboSlot: 'hero_art',
    stylePrompt:
      "Warm Korean children's storybook watercolor and gouache illustration for a preschool Sunday school worship slide and church bulletin, gentle smiling Jesus and happy young Korean kindergarten children in a warm sunlit scene, editorial picture book brushwork, soft harmonious pastel palette, full-bleed composition, NO text, NO letters, NO watermark."
  },
  {
    id: 'coloring_sheet',
    label: '어린이 색칠 도안',
    ratio: '4:3',
    juboSlot: 'coloring_art',
    stylePrompt:
      "Professional Korean preschool children's coloring book page line art, crisp smooth bold black ink outlines only on a pure solid white background, large simple friendly shapes easy for 5-year-old kids to color with crayons, NO shading, NO grayscale, NO color fill, NO text, NO letters."
  },
  {
    id: 'clay_story',
    label: '3D 클레이 스토리컷',
    ratio: '3:4',
    juboSlot: 'hero_art',
    stylePrompt:
      "High-craft handcrafted 3D clay diorama illustration for a Korean kids church storybook, soft warm cinematic studio lighting, adorable expressive characters, tactile clay texture, harmonious pastel sky and warm cream palette, vertical portrait framing, NO text, NO letters."
  },
  {
    id: 'notice_visual',
    label: '가정통신·행사 비주얼',
    ratio: '16:9',
    juboSlot: 'hero_art',
    stylePrompt:
      "Clean modern Korean editorial pastel illustration for a preschool church family guide, joyful gentle botanical leaves, warm morning sunlight, soft cream paper texture, minimal refined composition with balanced breathing room, NO text, NO letters."
  }
];

export function composeArtPrompt(presetId, topic, verse, extraDetail = '') {
  const preset = ART_PRESETS.find((p) => p.id === presetId) || ART_PRESETS[0];
  const subject = [topic, verse, extraDetail].filter(Boolean).join(' · ');
  return `Subject: "${subject || 'Jesus loving and blessing young Korean kindergarten children'}". Style: ${preset.stylePrompt}`;
}

export async function generateNanoBananaImage(apiKey, prompt, aspectRatio = '16:9') {
  if (!apiKey) throw new Error('우측 상단 [API 설정]에서 Gemini API 키를 등록해 주세요.');
  const models = ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
  for (const model of models) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
          })
        }
      );
      if (!resp.ok) continue;
      const json = await resp.json();
      const part = (json?.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData?.data);
      if (part) return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
    } catch (_) {}
  }
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio } })
      }
    );
    if (resp.ok) {
      const json = await resp.json();
      const b64 = json?.predictions?.[0]?.bytesBase64Encoded;
      if (b64) return `data:image/png;base64,${b64}`;
    }
  } catch (_) {}
  throw new Error('이미지 생성 모델 응답이 없습니다. API 키 권한을 확인하거나 직접 이미지를 업로드해 주세요.');
}

export function AttendanceOfferingSvgChart({ monthlyStats, overallRate, isDark }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const maxStudent = Math.max(18, ...monthlyStats.map((m) => Math.ceil(m.avgStudent + 2)));
  const maxOffering = Math.max(100000, ...monthlyStats.map((m) => m.totalOffering));

  const W = 620;
  const H = 186;
  const padL = 28;
  const padR = 36;
  const padT = 16;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const stepX = plotW / 12;

  const yStudent = (v) => padT + plotH - (v / maxStudent) * plotH;
  const yOffering = (v) => padT + plotH - (v / maxOffering) * plotH;

  const offeringPoints = monthlyStats
    .map((m, i) => (m.totalOffering > 0 ? `${padL + stepX * (i + 0.5)},${yOffering(m.totalOffering)}` : null))
    .filter(Boolean)
    .join(' ');

  const sel = hoverIdx !== null ? monthlyStats[hoverIdx] : null;
  const barColor = isDark ? '#34D399' : '#1F5132';
  const lineColor = isDark ? '#94A3B8' : '#334155';
  const gridColor = isDark ? 'rgba(255,255,255,0.07)' : '#E5E7EB';
  const axisColor = isDark ? '#64748B' : '#94A3B8';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: barColor }} />
            학생 월평균(명)
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-3 h-[2px] rounded-full" style={{ background: lineColor }} />
            월 누적 헌금(원)
          </span>
        </div>
        <div className={`px-2 py-0.5 rounded-md font-mono text-[10.5px] font-bold tabular-nums ${isDark ? 'bg-white/5 text-slate-300' : 'bg-[#F3F4F6] text-[#191F28]'}`}>
          {sel && (sel.recordedCount > 0 || sel.totalOffering > 0)
            ? `${sel.month}월 · 평균 ${sel.avgStudent.toFixed(1)}명 (${sel.studentRate}%) · 헌금 ${formatKRW(sel.totalOffering)}`
            : `연평균 출석률 ${overallRate}% · 월 터치 시 상세`}
        </div>
      </div>

      <div className="w-full overflow-x-auto hp3-no-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[360px] h-[176px] block select-none">
          {[0, 0.5, 1].map((f, idx) => {
            const y = padT + plotH * (1 - f);
            const popVal = Math.round(maxStudent * f);
            const offVal = Math.round((maxOffering * f) / 10000);
            return (
              <g key={idx}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={gridColor} strokeDasharray={idx === 0 ? '' : '3 3'} />
                <text x={padL - 6} y={y + 3.5} textAnchor="end" fontSize="9.5" fill={axisColor} className="font-mono">{popVal}</text>
                <text x={W - padR + 5} y={y + 3.5} fontSize="9.5" fill={axisColor} className="font-mono">{offVal > 0 ? `${offVal}만` : '0'}</text>
              </g>
            );
          })}
          {monthlyStats.map((m, i) => {
            const cx = padL + stepX * (i + 0.5);
            const barW = 16;
            const h = m.recordedCount > 0 ? Math.max(3, plotH - (yStudent(m.avgStudent) - padT)) : 0;
            const isSel = hoverIdx === i;
            return (
              <g key={m.month} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} onClick={() => setHoverIdx(isSel ? null : i)} className="cursor-pointer">
                <rect x={cx - stepX / 2 + 2} y={padT} width={stepX - 4} height={plotH} rx="6" fill={isSel ? (isDark ? 'rgba(255,255,255,0.05)' : 'rgba(17,24,39,0.04)') : 'transparent'} />
                {h > 0 && <rect x={cx - barW / 2} y={yStudent(m.avgStudent)} width={barW} height={h} rx="4" fill={barColor} opacity={isSel ? 1 : 0.85} />}
                <text x={cx} y={H - 7} textAnchor="middle" fontSize="10" fontWeight={isSel ? '800' : '600'} fill={isSel ? (isDark ? '#F8FAFC' : '#111827') : axisColor}>{m.month}월</text>
              </g>
            );
          })}
          {offeringPoints && <polyline points={offeringPoints} fill="none" stroke={lineColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
          {monthlyStats.map((m, i) =>
            m.totalOffering > 0 ? (
              <circle key={`off_${m.month}`} cx={padL + stepX * (i + 0.5)} cy={yOffering(m.totalOffering)} r={hoverIdx === i ? 4.2 : 2.8} fill={isDark ? '#131720' : '#FFFFFF'} stroke={lineColor} strokeWidth="2" />
            ) : null
          )}
        </svg>
      </div>
    </div>
  );
}

export function ClassBreakdownChart({ classStats, isDark, selectedClass, onSelectClass }) {
  const maxTalent = Math.max(100, ...classStats.map((c) => c.sumTalent));
  if (!classStats.length) {
    return <div className={`py-8 text-center text-[12px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>연동된 반별 출석 데이터가 없습니다.</div>;
  }
  return (
    <div className="space-y-2.5">
      {classStats.map((c) => {
        const isSel = selectedClass === c.className;
        return (
          <button
            key={c.className}
            type="button"
            onClick={() => onSelectClass && onSelectClass(isSel ? '전체' : c.className)}
            className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
              isSel
                ? isDark ? 'bg-white/8 border-white/25' : 'bg-[#F3F4F6] border-[#191F28]'
                : isDark ? 'bg-[#1A202D]/70 border-[#283142] hover:border-white/20' : 'bg-[#F8F9FB] border-[#EAEEF3] hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <div className="min-w-0 truncate">
                <span className="font-black">{c.className}</span>
                <span className={`text-[11px] ml-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{c.count}명{c.teacher ? ` · ${c.teacher.split(' ')[0]}` : ''}</span>
              </div>
              <div className="flex items-center gap-2.5 font-mono text-[11px] font-bold tabular-nums shrink-0">
                <span>출석 {c.rate}%</span>
                <span className={isDark ? 'text-emerald-400' : 'text-[#1F5132]'}>{c.sumTalent.toLocaleString()}T</span>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, c.rate)}%`, background: isDark ? '#34D399' : '#1F5132' }} />
              </div>
              <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.round((c.sumTalent / maxTalent) * 100))}%`, background: isDark ? '#94A3B8' : '#334155' }} />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}