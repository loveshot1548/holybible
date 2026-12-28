// src/components/sys/PartnerSecretConsole.js
// 모하나 전용 시크릿제어센터 v2
// - 외관 위장: 시스템 유지보수 패널 (복호화 불가 PBKDF2-SHA256 21만회 단방향 PIN 잠금)
// - SM 플레이 단독 시작/종료 (시작 즉시 모하나 주인님 커맨드 창 자동 오픈 + 양방향 동기화)
// - 모하나 → 정신동 전용 역전 미션 12종 + 커스텀 지령 + 즉석 명령 + 인증샷 실시간 검수(승인/반려)
// - 모하나 → 정신동 전용 5단계 이벤트 5종 프리셋 + Step 1~5 개별 편집/저장/발동/회수
// - 암호화 편지 역발송 · 1클릭 시퀀스 호출 · 양방향 공유 사진첩
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { encVault, decVault, encBroadcast, fetchEncryptedPreset } from '../../lib/privateVault';
import SecretEncryptedAlbum from './SecretEncryptedAlbum';

// 단방향 PBKDF2-SHA256 (210,000회 키 스트레칭) — 원문 PIN은 코드 어디에도 존재하지 않으며 복호화 절대 불가
const DEFAULT_PARTNER_PIN_SALT_HEX = 'd2d1cc0d2eb430c9da488aac92453651ad6611398de5c91049226b8f9ca8e5f1';
const DEFAULT_PARTNER_PIN_HASH_HEX = 'cec3f0984b9f3cfae9aa22f84f6e11f9d3e2cff7bad1a26e0ac421bb60eeb199';
const PBKDF2_ITERATIONS = 210000;

const CLOUD_PARTNER_PIN_KEY = 'gtc_partner_pin_pbkdf2_v1';
const LOCAL_PARTNER_PIN_GUARD_KEY = 'gtc_partner_pin_guard_v1';
const CLOUD_PARTNER_EVENT_LIVE_KEY = 'gtc_partner_event_live_v1';
const CLOUD_PARTNER_DIALOGS_KEY = 'gtc_partner_event_dialogs_v1';
const CLOUD_REVERSE_MISSION_KEY = 'gtc_reverse_mission_v1';
const CLOUD_REVERSE_MISSION_PHOTO_KEY = 'gtc_reverse_mission_photo_v1';
const CLOUD_SM_PROGRESS_KEY = 'gtc_sm_progress_cloud_v1';

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

function bytesToHex(buf) {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function derivePartnerPinHash(pinText, saltHex) {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(String(pinText || '')),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await window.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    256
  );
  return bytesToHex(bits);
}

function readPinGuard() {
  try {
    const raw = localStorage.getItem(LOCAL_PARTNER_PIN_GUARD_KEY);
    if (!raw) return { fails: 0, lockedUntil: 0 };
    const parsed = JSON.parse(decVault(raw));
    return parsed && typeof parsed === 'object' ? parsed : { fails: 0, lockedUntil: 0 };
  } catch (_) {
    return { fails: 0, lockedUntil: 0 };
  }
}

function writePinGuard(obj) {
  try {
    localStorage.setItem(LOCAL_PARTNER_PIN_GUARD_KEY, encVault(JSON.stringify(obj)));
  } catch (_) {}
}

function safeUnwrapImg(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let cur = raw.trim();
  for (let i = 0; i < 4; i++) {
    if (/^(https?:\/\/|\/|blob:|data:image\/)/i.test(cur)) return cur;
    try {
      const dec = decVault(cur);
      if (!dec || dec === cur) break;
      cur = dec.trim();
    } catch (_) {
      break;
    }
  }
  return /^(https?:\/\/|\/|blob:|data:image\/)/i.test(cur) ? cur : '';
}

// 모하나(주인) → 정신동(수행자) 전용 역전 미션 12종
function buildPartnerToOwnerMissions(ownerName, partnerName) {
  return [
    {
      id: 701,
      title: '바닥 무릎 꿇고 복종 선언 인증',
      space: '침실 바닥',
      points: 55,
      time_limit_sec: 160,
      leader_guide: `${partnerName} 주인님 명령: ${ownerName}은 지금 즉시 바닥에 무릎을 꿇고 두 손을 등 뒤로 모은 채 올려다보며, 오늘 밤 내 말에 절대 복종하겠다고 선언하라.`,
      partner_mission: `${partnerName} 주인님 앞에 무릎 꿇고 두 손을 등 뒤로 모은 자세를 취한다. 자세 인증샷과 함께 "주인님, 오늘 밤 시키는 대로 다 하겠습니다" 선언.`,
      steps: [
        { id: 1, step_order: 1, instruction: `${ownerName}은 지금 즉시 바닥에 무릎 꿇고 두 손을 등 뒤로 모은 자세를 취한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `무릎 꿇은 복종 자세를 촬영해 ${partnerName} 주인님께 인증샷을 전송한다.`, requires_photo_auth: true }
      ],
      penalty: { title: '복종 시간 30분 연장', description: '지연 또는 거부 시 오늘 밤 30분간 추가 봉사 및 소원권 1장 즉시 몰수.' }
    },
    {
      id: 702,
      title: '상의 완전 탈의 & 거울 앞 신체 검사',
      space: '침실 전신거울 앞',
      points: 60,
      time_limit_sec: 150,
      leader_guide: `${partnerName} 주인님 명령: ${ownerName}은 상의를 완전히 벗고 거울 앞에 정면으로 서서 양손을 머리 뒤에 올린 채 내 검사를 받아라.`,
      partner_mission: `상의를 완전히 벗고 거울 앞에 정면으로 선다. 양손을 머리 뒤로 올린 무방비 자세로 촬영해 즉시 인증샷을 보낸다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `상의를 완전히 탈의하고 거울 앞에 정면으로 서서 양손을 머리 뒤로 올린다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `거울 속 정면 상반신 인증샷을 찍어 ${partnerName} 주인님께 즉시 제출한다.`, requires_photo_auth: true }
      ],
      penalty: { title: '하의까지 추가 검사', description: '시간 초과 시 하의까지 벗고 전신 추가 인증 제출.' }
    },
    {
      id: 703,
      title: '침대 위 양손 머리 위 고정 · 무저항 대기',
      space: '침대 중앙',
      points: 65,
      time_limit_sec: 180,
      leader_guide: `${partnerName} 주인님 명령: ${ownerName}은 침대 위에 반듯하게 누워 양손을 머리 위로 고정하고, 내가 허락할 때까지 절대 먼저 만지지 말고 2분간 대기하라.`,
      partner_mission: `침대 중앙에 반듯하게 누워 양손을 머리 위 베개나 난간에 고정한다. 2분간 먼저 움직이지 않고 대기하며 인증샷을 전송한다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `침대에 누워 양손을 머리 위로 올리고 "먼저 손대지 않겠습니다" 자세를 고정한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `양손을 올린 무저항 대기 자세를 촬영해 ${partnerName} 주인님께 전송한다.`, requires_photo_auth: true }
      ],
      penalty: { title: '터치 금지 20분 연장', description: '먼저 움직이거나 손대면 20분간 받기만 하기 확정.' }
    },
    {
      id: 704,
      title: '3분간 끝말마다 "네, 주인님" 직설 심문',
      space: '1:1 다이렉트 채널',
      points: 55,
      time_limit_sec: 200,
      leader_guide: `${partnerName} 주인님 명령: 지금부터 3분간 내가 시크릿채팅에서 묻는 모든 은밀한 질문에 변명·회피 없이 끝말마다 "네, 주인님"을 붙여 100% 솔직하게 답하라.`,
      partner_mission: `시크릿채팅에 즉시 "심문 준비됐습니다, ${partnerName} 주인님"을 보내고, 이어지는 5가지 질문에 숨김없이 답변한다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `시크릿채팅에 들어가 "${partnerName} 주인님, 심문 준비됐습니다"를 전송한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `주인님의 질문에 모두 솔직하게 답변한 뒤 완료 버튼을 누른다.`, requires_photo_auth: false }
      ],
      penalty: { title: '비밀 판타지 음성 고백', description: '얼버무리면 가장 은밀한 판타지 1가지를 30초 음성으로 추가 제출.' }
    },
    {
      id: 705,
      title: '오늘 밤 원하는 것 45초 적나라한 음성 고백',
      space: '조용한 방 / 시크릿채팅',
      points: 65,
      time_limit_sec: 180,
      leader_guide: `${partnerName} 주인님 명령: ${ownerName}은 오늘 밤 나에게 어떻게 안기고 싶고 무엇을 하고 싶은지 돌려 말하지 말고 45초 이상 생생하게 음성 녹음해 보내라.`,
      partner_mission: `시크릿채팅 음성 녹음으로 45초 이상 멈추지 않고 오늘 밤 ${partnerName}에게 원하는 모든 것을 솔직하게 고백해 전송한다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `조용한 공간에서 오늘 밤 ${partnerName} 주인님께 바라는 것을 정리한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `시크릿채팅으로 45초 음성 고백을 전송한 뒤 완료를 누른다.`, requires_photo_auth: false }
      ],
      penalty: { title: '1분 풀버전 재녹음', description: '짧거나 쑥스러워 끊으면 1분 10초 풀버전으로 재녹음.' }
    },
    {
      id: 706,
      title: '전신 오일 마사지 & 1순위 체위 헌납 세팅',
      space: '침실',
      points: 70,
      time_limit_sec: 200,
      leader_guide: `${partnerName} 주인님 명령: 오늘 밤 나를 왕처럼 모실 준비를 하라. 마사지 오일·무드등·음악을 세팅하고 25분 전신 마사지 풀코스를 예약 확정하라.`,
      partner_mission: `침대 옆에 마사지 오일(또는 로션)과 은은한 조명을 세팅하고 인증샷을 보내 ${partnerName} 주인님 모실 준비를 보고한다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `마사지 오일/로션과 무드등을 침대 옆에 깔끔하게 세팅한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `세팅 완료 인증샷을 촬영해 ${partnerName} 주인님께 제출한다.`, requires_photo_auth: true }
      ],
      penalty: { title: '주말 풀코스 1회 추가', description: '세팅 미흡 시 이번 주말에도 동일 전신 마사지 1회 추가.' }
    },
    {
      id: 707,
      title: '하의 탈의 & 근접 상태 보고 (10초 확인)',
      space: '침실 / 드레스룸',
      points: 75,
      time_limit_sec: 150,
      leader_guide: `${partnerName} 주인님 명령: ${ownerName}은 지금 즉시 하의를 내리고 현재 상태를 솔직하게 근접 촬영해 나에게 보고하라.`,
      partner_mission: `하의를 탈의하고 현재 상태를 숨김없이 근접 촬영해 ${partnerName} 주인님께 암호화 인증샷으로 전송한다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `드레스룸 또는 침실에서 하의를 탈의하고 준비한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `현재 상태 근접 인증샷을 찍어 ${partnerName} 주인님께 전송한다.`, requires_photo_auth: true }
      ],
      penalty: { title: '30분간 만지기 금지', description: '지연 시 지금부터 30분간 스스로 만지기 전면 금지.' }
    },
    {
      id: 708,
      title: '안대 착용 · 3분간 혼자 남겨져 기다리기',
      space: '침대 위',
      points: 65,
      time_limit_sec: 210,
      leader_guide: `${partnerName} 주인님 명령: ${ownerName}은 눈을 완전히 가리고 침대에 누워 3분간 아무것도 보지 못한 채 내가 오기만을 애타게 기다려라.`,
      partner_mission: `안대나 스카프로 눈을 가리고 침대에 반듯하게 누워 3분간 기다린 뒤, 얼마나 애탔는지 시크릿채팅으로 보고한다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `안대나 천으로 눈을 완전히 가리고 침대에 누워 대기한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `안대 착용 인증 후 3분 대기 완료 및 소감을 보고한다.`, requires_photo_auth: true }
      ],
      penalty: { title: '5분 연장 + 양손 고정', description: '중도 포기 시 5분으로 연장하고 양손까지 머리 위 고정.' }
    },
    {
      id: 709,
      title: '사정 타이밍 · 스킨십 100% 주인님 통제 서약',
      space: '침실',
      points: 75,
      time_limit_sec: 150,
      leader_guide: `${partnerName} 주인님 명령: 오늘 밤 시작부터 끝까지 모든 스킨십 속도와 마무리는 오직 ${partnerName}의 허락 하에만 가능하다. 서약 문구를 적어 인증하라.`,
      partner_mission: `종이나 손등에 "오늘 밤 모든 주도권과 마무리는 ${partnerName} 주인님 뜻대로"라고 적어 인증샷을 보낸다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `메모지나 손등에 복종 서약 문구를 직접 작성한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `작성한 서약 문구가 선명히 보이게 촬영해 전송한다.`, requires_photo_auth: true }
      ],
      penalty: { title: '허락 전 금지 2회 연장', description: '규칙 위반 시 다음 만남에서도 동일 통제 코스 적용.' }
    },
    {
      id: 710,
      title: '허벅지 · 가슴에 "모하나 전용" 바디 마킹',
      space: '화장대 / 침실',
      points: 70,
      time_limit_sec: 180,
      leader_guide: `${partnerName} 주인님 명령: 펜이나 아이라이너로 ${ownerName}의 가슴 위나 허벅지 안쪽에 "${partnerName} 전용 ♡"이라고 직접 적고 만날 때까지 지우지 마라.`,
      partner_mission: `펜으로 맨살에 "${partnerName} 전용 ♡"을 또박또박 직접 적고 근접 인증샷을 전송한다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `펜을 준비해 가슴 위 또는 허벅지 안쪽 맨살에 "${partnerName} 전용 ♡"을 적는다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `글씨가 선명하게 보이도록 근접 인증샷을 전송한다.`, requires_photo_auth: true }
      ],
      penalty: { title: '양쪽 이중 낙인', description: '시간 초과 시 쇄골 아래와 허벅지 양쪽에 모두 기입.' }
    },
    {
      id: 711,
      title: '지금 당장 거울 앞 심장 뛰는 10초 영상 인증',
      space: '거울 앞',
      points: 60,
      time_limit_sec: 180,
      leader_guide: `${partnerName} 주인님 명령: ${ownerName}은 지금 있는 곳에서 나를 부르는 10초짜리 시크릿 영상이나 인증샷을 찍어 공유 사진첩과 미션함에 올려라.`,
      partner_mission: `거울 앞에서 "${partnerName} 주인님, 지금 보고 싶습니다"를 말하며 인증샷(또는 사진첩 영상)을 제출한다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `거울 앞에 서서 ${partnerName} 주인님을 바라보듯 자세를 잡는다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `인증샷을 제출하고 공유 사진첩에도 보관한다.`, requires_photo_auth: true }
      ],
      penalty: { title: '추가 클로즈업 1장', description: '미제출 시 추가 근접 사진 1장 제출.' }
    },
    {
      id: 712,
      title: '오늘 밤 소원권 100% 이행 긴급 호출',
      space: '원하는 장소',
      points: 80,
      time_limit_sec: 180,
      leader_guide: `${partnerName} 주인님 명령: 오늘 밤 내가 원하는 데이트·무드·스킨십·선물 중 1가지를 거절 없이 즉시 이행할 준비를 완료하라.`,
      partner_mission: `${partnerName} 주인님의 소원 호출을 수락하고, 현재 위치·도착 가능 시간과 함께 즉시 수락 응답을 보낸다.`,
      steps: [
        { id: 1, step_order: 1, instruction: `현재 일정과 준비 상태를 점검하고 주인님 호출을 수락한다.`, requires_photo_auth: false },
        { id: 2, step_order: 2, instruction: `시크릿채팅으로 수락 메시지와 준비 완료 인증을 보낸다.`, requires_photo_auth: false }
      ],
      penalty: { title: '소원권 2장으로 증액', description: '지연 시 소원권 1장 추가 적립.' }
    }
  ];
}

// 모하나(주인) → 정신동(수행자) 전용 5단계 카드 이벤트 프리셋 5종
function buildPartnerEventPresets(ownerName, partnerName) {
  return {
    marital: {
      label: '프리셋 A · 다정 유혹',
      dialogs: [
        `${ownerName} 오빠, 잠깐 하던 거 멈추고 내 말만 들어봐.`,
        `오늘 하루 종일 오빠 생각나서 내가 먼저 불렀어.`,
        `지금 이 순간만큼은 아무 생각 말고 나한테만 집중해 줘.`,
        `오늘 밤엔 내가 먼저 다가가고 싶은 기분이야.`,
        `지금 바로 시크릿채팅으로 들어와. 내가 기다리고 있을게.`
      ]
    },
    romantic: {
      label: '프리셋 1 · 은밀 호출',
      dialogs: [
        `여보, 지금 혼자 있지? 아무도 못 보게 화면 살짝 돌려.`,
        `지금 내 심장 소리 들릴 만큼 오빠가 너무 보고 싶어.`,
        `오늘 밤은 평소보다 훨씬 더 깊고 뜨겁게 안기고 싶어.`,
        `내가 준비해 둔 시크릿 미션이랑 편지가 기다리고 있어.`,
        `지금 바로 들어와서 나한테 대답해 줘, ${ownerName}.`
      ]
    },
    dominant: {
      label: '프리셋 2 · 여왕 주도',
      dialogs: [
        `${ownerName}, 오늘은 내가 먼저 주도권 잡을 거야.`,
        `토 달지 말고 지금부터 내가 하는 말 하나도 놓치지 마.`,
        `내 눈 똑바로 보고, 오늘 밤엔 무조건 내 리드에만 따라와.`,
        `내가 시키는 자세랑 명령, 거절은 없는 거 알지?`,
        `준비됐으면 지금 당장 들어와서 "네, ${partnerName} 주인님"이라고 해.`
      ]
    },
    extreme: {
      label: '프리셋 3 · 절대 복종',
      dialogs: [
        `똑바로 들어, ${ownerName}. 지금부터 너는 내 명령만 수행해.`,
        `오늘 밤 네 몸도, 네 시선도, 네 호흡도 전부 내 통제 아래야.`,
        `내가 허락하기 전엔 먼저 움직이지도, 끝내지도 못해.`,
        `조금이라도 늦거나 망설이면 바로 페널티 들어갈 거야.`,
        `지금 즉시 시크릿채팅으로 입장해서 복종 보고해.`
      ]
    },
    raw: {
      label: '프리셋 5 · 직설 고수위',
      dialogs: [
        `${ownerName}, 지금 당장 옷 정리하고 내 명령 받을 준비해.`,
        `오늘 밤은 내가 위에서 끝까지 네 반응 하나하나 다 확인할 거야.`,
        `숨소리도 참지 마. 지금 얼마나 원하는지 전부 내 앞에서 고백해.`,
        `내가 원하는 각도, 내가 원하는 속도 그대로 다 맞춰야 해.`,
        `지금 바로 들어와. 기다리게 하지 마.`
      ]
    }
  };
}

function buildPartnerInstantCommands(ownerName) {
  return [
    `${ownerName}, 지금 당장 상의 벗고 15초 인증해`,
    '오늘 밤 주도권 100% 내 거야, "네 주인님" 해봐',
    '지금 나한테 제일 하고 싶은 거 솔직하게 말해봐',
    '3분간 변명 금지! 지금 시크릿채팅으로 들어와',
    '오늘 밤 전신 마사지 풀코스 지금 예약 확정해',
    '지금 무릎 꿇고 대기 자세 인증샷 바로 보내',
    '목소리 낮추지 말고 20초 고백 음성 지금 녹음해',
    '오늘 밤 끝나는 타이밍은 내가 정해, 알겠지?'
  ];
}

export default function PartnerSecretConsole({
  open = false,
  onClose,
  onQuickHide,
  onOpenDirectChannel,
  myName = 'OWNER',
  partnerName = 'PARTNER',
  smSession = null,
  onUpdateSmSession,
  liveBusChannelRef = null,
  tbl = {},
  lk = {},
  sk = {}
}) {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinChecking, setPinChecking] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinRecord, setPinRecord] = useState({
    salt: DEFAULT_PARTNER_PIN_SALT_HEX,
    hash: DEFAULT_PARTNER_PIN_HASH_HEX
  });
  const [activeTab, setActiveTab] = useState('sm');
  const [showPinChange, setShowPinChange] = useState(false);
  const [newPin1, setNewPin1] = useState('');
  const [newPin2, setNewPin2] = useState('');

  // 모하나 → 정신동 전용 역전 미션 목록 (기본 12종 + DB secondary 역전팩 자동 병합)
  const defaultReverseMissions = useMemo(
    () => buildPartnerToOwnerMissions(myName, partnerName),
    [myName, partnerName]
  );
  const [dbReverseMissions, setDbReverseMissions] = useState([]);
  const reverseMissions = useMemo(() => {
    const map = new Map();
    defaultReverseMissions.forEach((m) => map.set(m.id, m));
    dbReverseMissions.forEach((m) => {
      if (m && m.id && !map.has(m.id)) map.set(m.id, m);
    });
    return Array.from(map.values());
  }, [defaultReverseMissions, dbReverseMissions]);

  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [customPose, setCustomPose] = useState('');
  const [customCmd, setCustomCmd] = useState('');
  const [customInstantText, setCustomInstantText] = useState('');

  // 모하나가 보낸 역전 미션의 실시간 수행 현황 & 인증샷 검수
  const [liveRevMission, setLiveRevMission] = useState(null);
  const [liveRevPhoto, setLiveRevPhoto] = useState('');
  const [inspectPhoto, setInspectPhoto] = useState(false);

  // 모하나 → 정신동 전용 5단계 이벤트 (5종 프리셋 + Step 1~5 전체 편집)
  const partnerEventPresets = useMemo(
    () => buildPartnerEventPresets(myName, partnerName),
    [myName, partnerName]
  );
  const [eventTheme, setEventTheme] = useState('dominant');
  const [eventDialogs, setEventDialogs] = useState(() => buildPartnerEventPresets(myName, partnerName).dominant.dialogs);
  const [isReverseEventOpen, setIsReverseEventOpen] = useState(false);

  // 편지 상태
  const [letterTitle, setLetterTitle] = useState('');
  const [letterBody, setLetterBody] = useState('');
  const [toast, setToast] = useState('');
  const [savedSmProgress, setSavedSmProgress] = useState({ stage: 1, completedMissions: [], pausedAt: 0 });

  const instantCmds = useMemo(() => buildPartnerInstantCommands(myName), [myName]);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  // PIN 로드 + DB secondary 역전 미션 + 저장된 모하나 5단계 문구 로드
  useEffect(() => {
    if (!open || !supabase) return;
    supabase
      .from('private_sync_store')
      .select('payload')
      .eq('key', CLOUD_PARTNER_PIN_KEY)
      .maybeSingle()
      .then(({ data }) => {
        if (!data?.payload) return;
        try {
          const parsed = JSON.parse(decVault(data.payload));
          if (parsed?.salt && parsed?.hash) setPinRecord({ salt: parsed.salt, hash: parsed.hash });
        } catch (_) {}
      })
      .catch(() => {});

    supabase
      .from('private_sync_store')
      .select('payload')
      .eq('key', CLOUD_SM_PROGRESS_KEY)
      .maybeSingle()
      .then(({ data }) => {
        if (!data?.payload) return;
        try {
          const parsed = JSON.parse(decVault(data.payload));
          if (parsed && typeof parsed === 'object') {
            setSavedSmProgress({
              stage: Math.max(1, Number(parsed.stage) || 1),
              completedMissions: Array.isArray(parsed.completedMissions)
                ? parsed.completedMissions
                : Array.isArray(parsed.completed)
                ? parsed.completed
                : [],
              pausedAt: Number(parsed.pausedAt) || Number(parsed.updatedAt) || 0
            });
          }
        } catch (_) {}
      })
      .catch(() => {});

    supabase
      .from('private_sync_store')
      .select('payload')
      .eq('key', CLOUD_PARTNER_DIALOGS_KEY)
      .maybeSingle()
      .then(({ data }) => {
        if (!data?.payload) return;
        try {
          const parsed = JSON.parse(decVault(data.payload));
          if (Array.isArray(parsed) && parsed.length > 0) setEventDialogs(parsed);
        } catch (_) {}
      })
      .catch(() => {});

    if (sk?.positionPresets) {
      fetchEncryptedPreset(sk.positionPresets, null)
        .then((presets) => {
          const secKey = lk?.secondary || 'secondary';
          const list = Array.isArray(presets?.templates)
            ? presets.templates.filter((t) => t && t.leader_type === secKey)
            : [];
          if (list.length > 0) setDbReverseMissions(list);
        })
        .catch(() => {});
    }
  }, [open, sk?.positionPresets, lk?.secondary]);

  // 모하나가 보낸 역전 미션 실시간 상태 + 암호화 인증샷 동기화
  const fetchLiveReverseMission = useCallback(async () => {
    if (!supabase) return;
    try {
      const [{ data: mRow }, { data: pRow }, { data: evRow }] = await Promise.all([
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_REVERSE_MISSION_KEY).maybeSingle(),
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_REVERSE_MISSION_PHOTO_KEY).maybeSingle(),
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_PARTNER_EVENT_LIVE_KEY).maybeSingle()
      ]);
      if (mRow?.payload) {
        const parsed = JSON.parse(decVault(mRow.payload));
        setLiveRevMission(parsed?.is_active ? parsed : null);
        if (parsed?.is_active && parsed?.step_status === 'pending_approval') {
          const inlineImg = safeUnwrapImg(parsed.auth_photo_url || '');
          const storeImg = pRow?.payload ? safeUnwrapImg(pRow.payload) : '';
          setLiveRevPhoto(storeImg || inlineImg || '');
        } else {
          setLiveRevPhoto('');
        }
      } else {
        setLiveRevMission(null);
        setLiveRevPhoto('');
      }
      if (evRow?.payload) {
        try {
          const evObj = JSON.parse(decVault(evRow.payload));
          setIsReverseEventOpen(Boolean(evObj?.is_open));
        } catch (_) {}
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!open || !unlocked || !supabase) return undefined;
    fetchLiveReverseMission();
    const ch = supabase
      .channel('gtc_partner_rev_mission_rt_v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_REVERSE_MISSION_KEY}` }, () => {
        fetchLiveReverseMission();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_REVERSE_MISSION_PHOTO_KEY}` }, () => {
        fetchLiveReverseMission();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_PARTNER_EVENT_LIVE_KEY}` }, () => {
        fetchLiveReverseMission();
      })
      .subscribe();
    const iv = setInterval(() => {
      if (!document.hidden) fetchLiveReverseMission();
    }, 6000);
    return () => {
      clearInterval(iv);
      supabase.removeChannel(ch);
    };
  }, [open, unlocked, fetchLiveReverseMission]);

  useEffect(() => {
    if (!open) {
      setUnlocked(false);
      setPinInput('');
      setPinError('');
      setShowPinChange(false);
    }
  }, [open]);

  const handleVerifyPin = useCallback(async (e) => {
    if (e) e.preventDefault();
    if (pinChecking) return;
    const guard = readPinGuard();
    const now = Date.now();
    if (guard.lockedUntil > now) {
      const remSec = Math.ceil((guard.lockedUntil - now) / 1000);
      setPinError(`접근이 일시 제한되었습니다. (${remSec}초 후 재시도)`);
      return;
    }
    if (!pinInput.trim()) return;
    setPinChecking(true);
    setPinError('');
    try {
      const derived = await derivePartnerPinHash(pinInput.trim(), pinRecord.salt);
      if (constantTimeEqualHex(derived, pinRecord.hash)) {
        writePinGuard({ fails: 0, lockedUntil: 0 });
        setUnlocked(true);
        setPinInput('');
        if (navigator.vibrate) try { navigator.vibrate([45, 35, 80]); } catch (_) {}
      } else {
        const nextFails = (guard.fails || 0) + 1;
        const lockedUntil = nextFails >= 5 ? now + 5 * 60 * 1000 : 0;
        writePinGuard({ fails: nextFails, lockedUntil });
        setPinInput('');
        setPinError(
          lockedUntil
            ? '반복 오류로 5분간 접근이 제한되었습니다.'
            : `인증 코드가 올바르지 않습니다. (${nextFails}/5)`
        );
      }
    } catch (_) {
      setPinError('인증 처리 중 오류가 발생했습니다.');
    } finally {
      setPinChecking(false);
    }
  }, [pinChecking, pinInput, pinRecord]);

  const handleSaveNewPin = async () => {
    if (!/^\d{4,8}$/.test(newPin1.trim())) return alert('4~8자리 숫자로 입력해 주세요.');
    if (newPin1.trim() !== newPin2.trim()) return alert('새 비밀번호가 서로 일치하지 않습니다.');
    try {
      const newSaltBytes = new Uint8Array(32);
      window.crypto.getRandomValues(newSaltBytes);
      const newSaltHex = bytesToHex(newSaltBytes);
      const newHashHex = await derivePartnerPinHash(newPin1.trim(), newSaltHex);
      const nextRec = { salt: newSaltHex, hash: newHashHex, updatedAt: Date.now() };
      setPinRecord({ salt: newSaltHex, hash: newHashHex });
      if (supabase) {
        await supabase.from('private_sync_store').upsert([{
          key: CLOUD_PARTNER_PIN_KEY,
          payload: encVault(JSON.stringify(nextRec))
        }], { onConflict: 'key' });
      }
      setNewPin1('');
      setNewPin2('');
      setShowPinChange(false);
      flash('🔐 새 비밀번호가 단방향 PBKDF2-SHA256으로 안전하게 변경되었습니다.');
    } catch (err) {
      alert('비밀번호 변경 오류: ' + (err?.message || String(err)));
    }
  };

  // =========================================================================
  // 1) SM 플레이 시작 / 커맨드 창 열기 / 종료 (모하나 단독 권한!)
  //    - 핵심 수정: targetUser/domUser=partnerName, subUser=myName, phase='active'
  //    - 시작 즉시 제어센터를 닫고 SecretSMPlay 주인님 커맨드 창을 바로 열어 진행 가능하게 함!
  // =========================================================================
  const handleStartSmByPartner = async (forceRestartFromStage1 = false) => {
    const startNow = Date.now();
    let resumeStage = forceRestartFromStage1
      ? 1
      : (smSession?.isActive && smSession?.stage ? smSession.stage : (savedSmProgress?.stage || 1));
    let resumeCompleted = forceRestartFromStage1
      ? []
      : (smSession?.isActive && Array.isArray(smSession?.completedMissions)
        ? smSession.completedMissions
        : (Array.isArray(savedSmProgress?.completedMissions) ? savedSmProgress.completedMissions : []));

    // 최신 클라우드 체크포인트 재확인 (방금 종료 후 다시 들어온 경우 완벽 이어하기!)
    if (!forceRestartFromStage1 && !smSession?.isActive && supabase) {
      try {
        const { data } = await supabase
          .from('private_sync_store')
          .select('payload')
          .eq('key', CLOUD_SM_PROGRESS_KEY)
          .maybeSingle();
        if (data?.payload) {
          const parsed = JSON.parse(decVault(data.payload));
          if (parsed && typeof parsed === 'object') {
            resumeStage = Math.max(1, Number(parsed.stage) || resumeStage);
            const cList = Array.isArray(parsed.completedMissions)
              ? parsed.completedMissions
              : Array.isArray(parsed.completed)
              ? parsed.completed
              : resumeCompleted;
            resumeCompleted = cList;
          }
        }
      } catch (_) {}
    }

    if (forceRestartFromStage1 && supabase) {
      const resetProg = { stage: 1, completed: [], completedMissions: [], pausedAt: 0, updatedAt: startNow };
      setSavedSmProgress({ stage: 1, completedMissions: [], pausedAt: 0 });
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_SM_PROGRESS_KEY,
        payload: encVault(JSON.stringify(resetProg))
      }], { onConflict: 'key' }).catch(() => {});
    }

    await onUpdateSmSession?.({
      isActive: true,
      phase: 'active',
      domDecision: 'continue',
      stage: resumeStage,
      completedMissions: resumeCompleted,
      activeCommand: smSession?.isActive ? (smSession.activeCommand || null) : null,
      subEvidence: smSession?.isActive ? (smSession.subEvidence || {}) : {},
      domUser: partnerName,
      subUser: myName,
      targetUser: partnerName,
      initiatedBy: partnerName,
      startedAt: smSession?.isActive && smSession?.startedAt ? smSession.startedAt : startNow,
      updatedAt: startNow
    });
    if (navigator.vibrate) try { navigator.vibrate([70, 50, 140]); } catch (_) {}
    onClose?.();
    setTimeout(() => {
      window.dispatchEvent(new Event('gtc_sm_open_dom_window'));
    }, 80);
  };

  const handleOpenActiveSmWindow = () => {
    onClose?.();
    setTimeout(() => {
      window.dispatchEvent(new Event('gtc_sm_open_dom_window'));
    }, 60);
  };

  const handleStopSmByPartner = async () => {
    const curStage = Math.max(1, Number(smSession?.stage) || savedSmProgress?.stage || 1);
    const curCompleted = Array.isArray(smSession?.completedMissions)
      ? smSession.completedMissions
      : (savedSmProgress?.completedMissions || []);
    if (!window.confirm(`현재 진행(${curStage}단계 · 완료 ${curCompleted.length}건)을 저장하고 SM 플레이를 종료하시겠습니까?

양쪽 기기의 모든 창이 닫히며, 다음에 다시 시작하면 멈춘 부분부터 이어집니다.`)) return;
    const stopNow = Date.now();
    const progObj = { stage: curStage, completed: curCompleted, completedMissions: curCompleted, pausedAt: stopNow, updatedAt: stopNow };
    setSavedSmProgress({ stage: curStage, completedMissions: curCompleted, pausedAt: stopNow });
    if (supabase) {
      await supabase.from('private_sync_store').upsert([{
        key: CLOUD_SM_PROGRESS_KEY,
        payload: encVault(JSON.stringify(progObj))
      }], { onConflict: 'key' }).catch(() => {});
    }
    await onUpdateSmSession?.({
      isActive: false,
      phase: 'idle',
      stage: curStage,
      completedMissions: curCompleted,
      activeCommand: null,
      subEvidence: {},
      domUser: partnerName,
      subUser: myName,
      targetUser: partnerName,
      pausedAt: stopNow,
      revokedAt: stopNow,
      updatedAt: stopNow
    });
    flash(`⏹️ ${curStage}단계 진행 저장 후 SM 플레이를 깔끔하게 종료했습니다.`);
  };

  // =========================================================================
  // 2) 모하나 → 정신동 전용 역전 미션 발송 + 실시간 검수(승인/반려/회수)
  // =========================================================================
  const handleReverseDispatchPreset = async (preset) => {
    if (!preset) return;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const numericId = Number(preset.id) || (700 + Math.max(0, selectedPresetIdx));
    const validUuid = `00000000-0000-4000-b000-${numericId.toString(16).padStart(12, '0')}`;
    const poseTxt = customPose.trim() || preset.space || preset.pose || '지정 장소';
    const guideTxt = preset.leader_guide || `${partnerName} 주인님의 역전 지령입니다.`;
    const cmdTxt = customCmd.trim() || preset.partner_mission || preset.command || `${partnerName} 주인님의 지시에 따라 즉시 수행하세요.`;
    const fullTitle = preset.title?.startsWith('👑') ? preset.title : `👑 [${partnerName} 지령] ${preset.title || '역전 미션'}`;

    const steps = Array.isArray(preset.steps) && preset.steps.length > 0 && !customCmd.trim()
      ? preset.steps
      : [
          { id: 1, step_order: 1, instruction: `${partnerName} 주인님 지령 [${poseTxt}]: 자세를 잡고 준비하세요.`, requires_photo_auth: false },
          { id: 2, step_order: 2, instruction: `${cmdTxt} (수행 모습을 촬영해 인증샷을 제출하세요)`, requires_photo_auth: true }
        ];

    const snap = {
      id: numericId,
      uuid: validUuid,
      is_active: true,
      current_mission_id: validUuid,
      step_status: 'reading',
      current_step_order: 1,
      auth_photo_url: null,
      auth_photo_store_key: null,
      last_quick_reply: '',
      expires_at: new Date(now + 3 * 60 * 60 * 1000).toISOString(),
      updated_at: nowIso,
      dispatchedAt: now,
      sender: partnerName,
      targetUser: myName,
      fromPartnerConsole: true,
      mission: {
        id: numericId,
        leader_type: lk?.secondary || 'secondary',
        title: fullTitle,
        space: poseTxt,
        leader_guide: guideTxt,
        partner_mission: cmdTxt,
        time_limit_sec: Number(preset.time_limit_sec) || 160,
        points: Number(preset.points) || 55,
        steps,
        penalty: preset.penalty || { title: '지연 페널티', description: `${partnerName} 주인님 소원권 1장 즉시 추가.` }
      }
    };

    try {
      if (supabase) {
        await supabase.from('private_sync_store').upsert([
          { key: CLOUD_REVERSE_MISSION_KEY, payload: encVault(JSON.stringify(snap)) },
          { key: CLOUD_REVERSE_MISSION_PHOTO_KEY, payload: '' }
        ], { onConflict: 'key' });
      }
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_mission_live',
          payload: encBroadcast(snap)
        });
      }
      setLiveRevMission(snap);
      setLiveRevPhoto('');
      setCustomPose('');
      setCustomCmd('');
      flash(`⚡ [${preset.title}] 역전 미션을 ${myName}님 화면으로 즉시 발송했습니다!`);
    } catch (e) {
      alert('미션 발송 오류: ' + (e?.message || String(e)));
    }
  };

  const handleApproveReverseMission = async (approved) => {
    if (!liveRevMission || !supabase) return;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const totalSteps = liveRevMission.mission?.steps?.length || 2;
    const nextOrder = (liveRevMission.current_step_order || 1) + 1;
    const isLast = nextOrder > totalSteps;

    const nextSnap = {
      ...liveRevMission,
      step_status: approved ? (isLast ? 'completed' : 'acting') : 'failed',
      current_step_order: approved && !isLast ? nextOrder : (liveRevMission.current_step_order || 1),
      auth_photo_url: approved ? null : liveRevMission.auth_photo_url,
      auth_photo_store_key: approved ? null : liveRevMission.auth_photo_store_key,
      updated_at: nowIso,
      dispatchedAt: now
    };
    await supabase.from('private_sync_store').upsert([
      { key: CLOUD_REVERSE_MISSION_KEY, payload: encVault(JSON.stringify(nextSnap)) },
      ...(approved ? [{ key: CLOUD_REVERSE_MISSION_PHOTO_KEY, payload: '' }] : [])
    ], { onConflict: 'key' });
    if (liveBusChannelRef?.current) {
      await liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'vault_mission_live',
        payload: encBroadcast(nextSnap)
      }).catch(() => {});
    }
    setLiveRevMission(nextSnap);
    if (approved) setLiveRevPhoto('');
    flash(approved ? (isLast ? `✓ ${myName}님의 미션 수행을 최종 승인했습니다!` : `✓ Step 승인! 다음 단계로 넘어갔습니다.`) : `✕ 반려(페널티) 처리했습니다.`);
  };

  const handleRevokeReverseMission = async () => {
    if (!supabase) return;
    const now = Date.now();
    const offSnap = {
      is_active: false,
      step_status: 'idle',
      fromPartnerConsole: true,
      sender: partnerName,
      targetUser: myName,
      revokedAt: now,
      updated_at: new Date(now).toISOString()
    };
    await supabase.from('private_sync_store').upsert([
      { key: CLOUD_REVERSE_MISSION_KEY, payload: encVault(JSON.stringify(offSnap)) },
      { key: CLOUD_REVERSE_MISSION_PHOTO_KEY, payload: '' }
    ], { onConflict: 'key' });
    if (liveBusChannelRef?.current) {
      await liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'vault_mission_live',
        payload: encBroadcast(offSnap)
      }).catch(() => {});
    }
    setLiveRevMission(null);
    setLiveRevPhoto('');
    flash('⏹️ 진행 중이던 역전 미션을 회수했습니다.');
  };

  // 모하나 → 정신동 즉석 명령 발송
  const handleSendPartnerInstantCmd = async (cmdText) => {
    const clean = String(cmdText || '').trim();
    if (!clean) return;
    if (supabase && sk?.pulse) {
      await supabase.from('private_sync_store').upsert([{
        key: sk.pulse,
        payload: encVault(JSON.stringify({
          sender: partnerName,
          targetUser: myName,
          message: `👑 [${partnerName} 즉석 명령] ${clean}`,
          temp: 40.2,
          timestamp: Date.now()
        }))
      }], { onConflict: 'key' }).catch(() => {});
    }
    if (liveBusChannelRef?.current) {
      await liveBusChannelRef.current.send({
        type: 'broadcast',
        event: 'vault_deck_ack',
        payload: encBroadcast({ sender: partnerName, status: 'partner_cmd', label: `👑 즉석 명령: ${clean}`, ts: Date.now() })
      }).catch(() => {});
    }
    setCustomInstantText('');
    flash(`⚡ ${myName}님 화면에 즉석 명령을 보냈습니다!`);
  };

  // =========================================================================
  // 3) 모하나 → 정신동 전용 5단계 이벤트 발송 / 문구 저장 / 회수
  // =========================================================================
  const handleSelectPartnerEventTheme = (themeKey) => {
    setEventTheme(themeKey);
    const preset = partnerEventPresets[themeKey];
    if (preset?.dialogs) setEventDialogs([...preset.dialogs]);
  };

  const handleSavePartnerDialogs = async () => {
    if (!supabase) return;
    await supabase.from('private_sync_store').upsert([{
      key: CLOUD_PARTNER_DIALOGS_KEY,
      payload: encVault(JSON.stringify(eventDialogs))
    }], { onConflict: 'key' });
    flash('💾 5단계 이벤트 문구가 암호화 저장되었습니다.');
  };

  const handleReverseSendEvent = async (turnOn = true) => {
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const cleanDialogs = eventDialogs.map((d) => String(d || '').trim()).filter(Boolean);
    const finalDialogs = cleanDialogs.length > 0 ? cleanDialogs : partnerEventPresets.dominant.dialogs;
    const evSnap = {
      is_open: Boolean(turnOn),
      updated_at: nowIso,
      triggeredAt: now,
      sender: partnerName,
      targetUser: myName,
      dialogs: finalDialogs,
      fromPartnerConsole: true
    };
    try {
      if (supabase) {
        await supabase.from('private_sync_store').upsert([
          { key: CLOUD_PARTNER_EVENT_LIVE_KEY, payload: encVault(JSON.stringify(evSnap)) },
          { key: CLOUD_PARTNER_DIALOGS_KEY, payload: encVault(JSON.stringify(finalDialogs)) }
        ], { onConflict: 'key' });
      }
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_event_live',
          payload: encBroadcast(evSnap)
        });
      }
      setIsReverseEventOpen(Boolean(turnOn));
      flash(turnOn ? `💍 모하나 전용 5단계 이벤트를 ${myName}님 화면에 발동했습니다!` : `⏹️ ${myName}님 화면의 5단계 이벤트를 회수했습니다.`);
    } catch (e) {
      alert('이벤트 발송 오류: ' + (e?.message || String(e)));
    }
  };

  // 4) 시크릿 편지 역발송 (모하나 -> 정신동)
  const handleReverseSendLetter = async () => {
    if (!letterBody.trim()) return alert('편지 내용을 입력해 주세요.');
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const tStr = letterTitle.trim() || `${partnerName}님이 보낸 시크릿 편지`;
    const bStr = letterBody.trim();
    try {
      let insertedId = null;
      if (supabase && tbl?.letters) {
        const { data: ins } = await supabase.from(tbl.letters).insert([{
          sender: partnerName,
          recipient: myName,
          title: encVault(tStr),
          content: encVault(bStr),
          is_read: false,
          created_at: nowIso
        }]).select('id').maybeSingle();
        insertedId = ins?.id || null;
      }
      if (liveBusChannelRef?.current) {
        await liveBusChannelRef.current.send({
          type: 'broadcast',
          event: 'vault_letter_live',
          payload: encBroadcast({
            id: insertedId,
            title: tStr,
            content: bStr,
            sender: partnerName,
            targetUser: myName,
            ts: now,
            fromPartnerConsole: true
          })
        });
      }
      setLetterTitle('');
      setLetterBody('');
      flash(`💌 암호화 시크릿 편지를 ${myName}님에게 보냈습니다!`);
    } catch (e) {
      alert('편지 발송 오류: ' + (e?.message || String(e)));
    }
  };

  const handleReverseSignal = async (label) => {
    if (!liveBusChannelRef?.current) return;
    await liveBusChannelRef.current.send({
      type: 'broadcast',
      event: 'vault_deck_ack',
      payload: encBroadcast({ sender: partnerName, status: 'partner_seq', label, ts: Date.now() })
    }).catch(() => {});
    flash(`✨ [${label}] 시그널을 ${myName}님에게 보냈습니다!`);
  };

  if (!open) return null;

  // STEP 1: 단방향 PBKDF2-SHA256 인증 게이트 (외관: 시스템 유지보수 패널)
  if (!unlocked) {
    return (
      <div className="fixed inset-0 z-[100040] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
        <form
          onSubmit={handleVerifyPin}
          className="w-full max-w-[336px] rounded-2xl bg-[#1C1C1E]/95 border border-white/10 p-6 shadow-2xl space-y-4 text-center"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              <h3 className="text-[15px] font-bold text-slate-100">시스템 유지보수 패널</h3>
            </div>
            <p className="text-[11.5px] text-slate-400 leading-relaxed">
              앱 진단 및 캐시 관리용 영역입니다.<br />관리자 인증 코드를 입력해주세요.
            </p>
          </div>

          <input
            type="password"
            inputMode="numeric"
            autoFocus
            maxLength={8}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="인증 코드"
            className="w-full py-3 rounded-xl bg-black/35 border border-white/10 text-center text-[18px] tracking-[0.45em] font-mono font-semibold text-slate-100 placeholder:text-[12px] placeholder:tracking-normal placeholder:text-slate-500 outline-none focus:border-slate-400"
          />

          {pinError && (
            <div className="text-[11px] font-medium text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg py-2 px-3">
              {pinError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold text-[12.5px] cursor-pointer"
            >
              닫기
            </button>
            <button
              type="submit"
              disabled={pinChecking || pinInput.length < 4}
              className="py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 border border-white/10 text-white font-semibold text-[12.5px] cursor-pointer disabled:opacity-40"
            >
              {pinChecking ? '확인 중...' : '확인'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // STEP 2: 모하나 전용 시크릿제어센터 (100% 모하나 → 정신동 기준!)
  const activePreset = reverseMissions[selectedPresetIdx] || reverseMissions[0] || null;

  return (
    <div className="fixed inset-0 z-[100040] bg-[#0B0E16] text-white flex flex-col overflow-hidden">
      <header className="shrink-0 px-3.5 py-3 border-b border-white/10 bg-[#121622] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
          <div className="min-w-0">
            <div className="text-[13.5px] font-black truncate">{partnerName} 전용 시크릿제어센터</div>
            <div className="text-[10px] text-rose-300/80 font-mono">지령 대상: {myName} · E2EE 암호화 활성</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button type="button" onClick={() => setShowPinChange((v) => !v)} className="px-2.5 py-1.5 rounded-xl bg-white/10 text-slate-200 text-[11px] font-bold cursor-pointer">
            🔑 PIN
          </button>
          <button type="button" onClick={() => { onClose?.(); onQuickHide?.(); }} className="px-2.5 py-1.5 rounded-xl bg-slate-800 border border-white/15 text-amber-200 text-[11px] font-black cursor-pointer">
            🛡️ 화면 전환
          </button>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl bg-white/10 text-white font-black cursor-pointer">
            ✕
          </button>
        </div>
      </header>

      {showPinChange && (
        <div className="shrink-0 px-4 py-3 bg-rose-950/40 border-b border-rose-500/30 flex flex-wrap items-center gap-2 text-[11.5px]">
          <input type="password" inputMode="numeric" value={newPin1} onChange={(e) => setNewPin1(e.target.value)} placeholder="새 PIN (4~8자리)" className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white outline-none w-36" />
          <input type="password" inputMode="numeric" value={newPin2} onChange={(e) => setNewPin2(e.target.value)} placeholder="새 PIN 확인" className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white outline-none w-36" />
          <button type="button" onClick={handleSaveNewPin} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-black cursor-pointer">암호화 저장</button>
        </div>
      )}

      {toast && (
        <div className="shrink-0 px-4 py-2 bg-emerald-600/25 border-b border-emerald-400/40 text-emerald-200 text-[11.5px] font-black text-center">
          {toast}
        </div>
      )}

      <nav className="shrink-0 px-3 py-2 border-b border-white/10 bg-black/30 flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
        {[
          { id: 'sm', label: `⛓️ SM · ${myName} 지령${smSession?.isActive ? ' ●' : ''}` },
          { id: 'dispatch', label: '🔥 5단계 이벤트 · 편지' },
          { id: 'album', label: '📸 시크릿 사진첩' },
          { id: 'chat', label: '💬 시크릿채팅' }
        ].map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => {
              if (tb.id === 'chat') {
                onClose?.();
                onOpenDirectChannel?.();
              } else {
                setActiveTab(tb.id);
              }
            }}
            className={`px-3.5 py-2 rounded-xl text-[12px] font-black border shrink-0 cursor-pointer transition-all ${activeTab === tb.id ? 'bg-rose-600/30 border-rose-400 text-white' : 'bg-white/5 border-transparent text-slate-400 hover:text-white'}`}
          >
            {tb.label}
          </button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-4xl w-full mx-auto space-y-5 pb-16">
        {activeTab === 'sm' && (
          <div className="space-y-5">
            {/* 1. SM 플레이 제어 (모하나 단독 권한 — 시작 시 커맨드 창 즉시 오픈!) */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-950/60 via-[#150812] to-black border border-rose-500/40 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[15px] font-black text-rose-300">⛓️ SM 플레이 전용 제어 ({partnerName} 단독 권한)</div>
                  <div className="text-[11px] text-slate-300 mt-0.5 break-keep">
                    [시작]을 누르면 즉시 {partnerName} 주인님 커맨드 창이 열리고 {myName}님 화면이 명령 수신 모드로 전환됩니다.
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border shrink-0 ${smSession?.isActive ? 'bg-rose-600/30 border-rose-400 text-rose-200 animate-pulse' : 'bg-white/10 border-white/15 text-slate-300'}`}>
                  {smSession?.isActive ? `● 진행 중 (${smSession.stage || 1}단계)` : '대기 중'}
                </span>
              </div>

              {smSession?.isActive ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleOpenActiveSmWindow}
                    className="py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-rose-600 to-fuchsia-600 hover:brightness-110 text-white font-black text-[13.5px] cursor-pointer active:scale-95 shadow-lg"
                  >
                    👑 SM 커맨드 창 바로 열기 (명령 내리기)
                  </button>
                  <button
                    type="button"
                    onClick={handleStopSmByPartner}
                    className="py-3.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/15 text-slate-200 font-black text-[13px] cursor-pointer active:scale-95"
                  >
                    ⏹️ SM 플레이 종료
                  </button>
                </div>
              ) : (() => {
                const hasSavedPoint = (savedSmProgress?.stage || 1) > 1 || (savedSmProgress?.completedMissions?.length || 0) > 0 || (savedSmProgress?.pausedAt || 0) > 0;
                return (
                  <div className="space-y-2.5">
                    {hasSavedPoint && (
                      <div className="px-3.5 py-2 rounded-xl bg-amber-950/45 border border-amber-500/40 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-amber-200 font-bold">
                          💾 저장된 진행: <b>{savedSmProgress.stage}단계</b> · 완료 {savedSmProgress.completedMissions.length}건
                        </span>
                        <span className="text-[10px] font-mono text-amber-300/80">이어하기 준비됨</span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleStartSmByPartner(false)}
                        className="py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:brightness-110 text-white font-black text-[13px] cursor-pointer active:scale-95 shadow-md"
                      >
                        {hasSavedPoint
                          ? `🔥 멈춘 곳(${savedSmProgress.stage}단계)부터 이어서 시작`
                          : '🔥 SM 플레이 시작'}
                      </button>
                      {hasSavedPoint ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('저장된 진행 기록을 초기화하고 1단계부터 새로 시작하시겠습니까?')) {
                              handleStartSmByPartner(true);
                            }
                          }}
                          className="py-3.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/15 text-slate-200 font-bold text-[12.5px] cursor-pointer active:scale-95"
                        >
                          ↺ 1단계부터 새로 시작
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="py-3.5 rounded-xl bg-zinc-900 border border-white/10 text-slate-500 font-black text-[13px] opacity-50"
                        >
                          ⏹️ SM 플레이 종료
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* 2. 진행 중인 역전 미션 실시간 현황 + 정신동 인증샷 검수 패널 */}
            {liveRevMission?.is_active && (
              <div className="p-4 rounded-2xl bg-rose-950/30 border-2 border-rose-500/60 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono font-black text-rose-300 uppercase">
                      {myName} LIVE STATUS · STEP {liveRevMission.current_step_order || 1}
                    </div>
                    <div className="text-[13.5px] font-black text-white mt-0.5">{liveRevMission.mission?.title}</div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black shrink-0 ${
                    liveRevMission.step_status === 'pending_approval'
                      ? 'bg-amber-500 text-slate-950 animate-bounce'
                      : liveRevMission.step_status === 'completed'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white/10 text-slate-200'
                  }`}>
                    {liveRevMission.step_status === 'pending_approval'
                      ? '📸 인증샷 도착!'
                      : liveRevMission.step_status === 'completed'
                      ? '✓ 완료됨'
                      : liveRevMission.step_status === 'failed'
                      ? '반려/시간초과'
                      : '수행 중'}
                  </span>
                </div>

                {liveRevMission.last_quick_reply && (
                  <div className="px-3 py-2 rounded-xl bg-black/55 border border-rose-500/35 text-[12px] font-bold text-rose-100">
                    💬 {myName} 응답: {liveRevMission.last_quick_reply}
                  </div>
                )}

                {liveRevMission.step_status === 'pending_approval' && (
                  <div className="space-y-2">
                    {liveRevPhoto ? (
                      <img
                        src={liveRevPhoto}
                        alt="인증샷"
                        onClick={() => setInspectPhoto(true)}
                        className="w-full max-h-60 object-cover rounded-xl border border-white/20 cursor-pointer"
                      />
                    ) : (
                      <div className="py-6 rounded-xl bg-black/50 border border-white/10 text-center text-[11px] text-slate-400 animate-pulse">
                        암호화 인증샷 복호화 중...
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleApproveReverseMission(true)}
                        className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[12px] cursor-pointer"
                      >
                        ✓ 승인 (다음/완료)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproveReverseMission(false)}
                        className="py-2.5 rounded-xl bg-red-800 hover:bg-red-700 text-white font-black text-[12px] cursor-pointer"
                      >
                        ✕ 반려 (페널티)
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <button type="button" onClick={handleRevokeReverseMission} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-rose-700 text-[11px] font-bold text-slate-200 cursor-pointer">
                    미션 회수 ⏹
                  </button>
                </div>
              </div>
            )}

            {/* 3. 모하나 → 정신동 즉석 명령 바 */}
            <div className="p-4 rounded-2xl bg-black/45 border border-fuchsia-500/30 space-y-2.5">
              <div className="text-[12px] font-black text-fuchsia-300">⚡ {partnerName} → {myName} 1클릭 즉석 명령</div>
              <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-1">
                {instantCmds.map((cmd, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSendPartnerInstantCmd(cmd)}
                    className="px-3 py-1.5 rounded-xl bg-fuchsia-950/60 hover:bg-fuchsia-600 border border-fuchsia-500/40 text-fuchsia-100 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    "{cmd}"
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customInstantText}
                  onChange={(e) => setCustomInstantText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendPartnerInstantCmd(customInstantText); }}
                  placeholder={`${myName}님 화면 상단에 보낼 즉석 명령 직접 입력...`}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white text-[12px] outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSendPartnerInstantCmd(customInstantText)}
                  className="px-3.5 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-black text-[12px] shrink-0 cursor-pointer"
                >
                  발송 ⚡
                </button>
              </div>
            </div>

            {/* 4. 모하나 → 정신동 전용 역전 미션 프리셋 목록 */}
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[14px] font-black text-white">
                  👑 {partnerName} → {myName} 전용 역전 미션 ({reverseMissions.length}종)
                </div>
                <span className="text-[10px] font-mono text-rose-300">수행자: {myName}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[260px] overflow-y-auto pr-1">
                {reverseMissions.map((p, idx) => (
                  <button
                    key={p.id || idx}
                    type="button"
                    onClick={() => setSelectedPresetIdx(idx)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${selectedPresetIdx === idx ? 'bg-rose-600/20 border-rose-400 text-white' : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25'}`}
                  >
                    <div className="text-[12px] font-black truncate">{p.title}</div>
                    <div className="text-[10.5px] text-slate-400 truncate mt-0.5">📍 {p.space || '침실'} · +{p.points || 55}P</div>
                  </button>
                ))}
              </div>

              {activePreset && (
                <div className="p-4 rounded-xl bg-black/55 border border-rose-500/35 space-y-2.5">
                  <div className="text-[12.5px] font-black text-rose-300">선택 지령: {activePreset.title}</div>
                  <p className="text-[11.5px] text-slate-200 leading-relaxed break-keep">
                    {activePreset.partner_mission || activePreset.leader_guide}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={customPose}
                      onChange={(e) => setCustomPose(e.target.value)}
                      placeholder={`장소 수정 (기본: ${activePreset.space || '침실'})`}
                      className="px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white text-[12px] outline-none"
                    />
                    <input
                      type="text"
                      value={customCmd}
                      onChange={(e) => setCustomCmd(e.target.value)}
                      placeholder={`${myName}님에게 보낼 추가 지령 (선택)...`}
                      className="px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white text-[12px] outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleReverseDispatchPreset(activePreset)}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-fuchsia-600 to-rose-600 hover:brightness-110 text-white font-black text-[13px] cursor-pointer active:scale-95"
                  >
                    ⚡ {myName}님에게 이 역전 미션 즉시 발송
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'dispatch' && (
          <div className="space-y-5">
            {/* 모하나 → 정신동 전용 5단계 이벤트 (5종 역전 프리셋 + Step 1~5 편집!) */}
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-[14px] font-black text-rose-300">💍 5단계 시크릿 이벤트 ({partnerName} → {myName} 전용)</div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${isReverseEventOpen ? 'bg-rose-600/30 border-rose-400 text-rose-200' : 'bg-white/5 border-white/10 text-slate-400'}`}>
                  {isReverseEventOpen ? '● 발동 중' : '대기 OFF'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {Object.entries(partnerEventPresets).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPartnerEventTheme(key)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${eventTheme === key ? 'bg-rose-600/30 border-rose-400 text-white' : 'bg-black/40 border-white/10 text-slate-400 hover:text-white'}`}
                  >
                    {meta.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 bg-black/35 p-3 rounded-xl border border-white/10">
                {eventDialogs.map((line, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-[10.5px] font-mono font-black text-rose-400 w-11 shrink-0">Step {idx + 1}</span>
                    <input
                      type="text"
                      value={line}
                      onChange={(e) => {
                        const next = [...eventDialogs];
                        next[idx] = e.target.value;
                        setEventDialogs(next);
                      }}
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-black/60 border border-white/10 text-white text-[12px] font-bold outline-none focus:border-rose-400"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleSavePartnerDialogs}
                  className="py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-[12px] cursor-pointer"
                >
                  💾 문구만 저장
                </button>
                <button
                  type="button"
                  onClick={() => handleReverseSendEvent(true)}
                  className="py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:brightness-110 text-white font-black text-[12.5px] cursor-pointer active:scale-95"
                >
                  🚀 {myName}님에게 발동 ON
                </button>
                <button
                  type="button"
                  onClick={() => handleReverseSendEvent(false)}
                  className="py-2.5 rounded-xl bg-amber-700/80 hover:bg-amber-600 text-white font-black text-[12px] cursor-pointer"
                >
                  ⏹️ 이벤트 OFF (회수)
                </button>
              </div>
            </div>

            {/* 암호화 편지 역발송 */}
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="text-[14px] font-black text-amber-300">💌 암호화 시크릿 편지 보내기 ({partnerName} → {myName})</div>
              <input
                type="text"
                value={letterTitle}
                onChange={(e) => setLetterTitle(e.target.value)}
                placeholder="편지 제목..."
                className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-[12px] font-bold outline-none"
              />
              <textarea
                rows={4}
                value={letterBody}
                onChange={(e) => setLetterBody(e.target.value)}
                placeholder={`${myName}님에게 보낼 비밀 편지 내용 (AES-256 암호화 전송)...`}
                className="w-full p-3 rounded-xl bg-black/50 border border-white/15 text-white text-[12px] outline-none resize-none"
              />
              <button
                type="button"
                onClick={handleReverseSendLetter}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 text-slate-950 font-black text-[13px] cursor-pointer active:scale-95"
              >
                💌 암호화 편지 즉시 발송
              </button>
            </div>

            {/* 1클릭 시퀀스 호출 시그널 */}
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
              <div className="text-[14px] font-black text-fuchsia-300">✨ 1클릭 호출 시그널 ({partnerName} → {myName})</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  '💓 지금 바로 보고 싶어',
                  '💬 시크릿채팅 들어와',
                  '🔥 오늘 밤 내가 주도할게',
                  '📸 사진첩 확인해줘!'
                ].map((sig) => (
                  <button
                    key={sig}
                    type="button"
                    onClick={() => handleReverseSignal(sig)}
                    className="py-2.5 px-2 rounded-xl bg-fuchsia-950/50 border border-fuchsia-500/35 hover:bg-fuchsia-900/60 text-fuchsia-100 text-[11px] font-bold cursor-pointer active:scale-95"
                  >
                    {sig}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'album' && (
          <SecretEncryptedAlbum
            myName={myName}
            partnerName={partnerName}
            currentUserName={partnerName}
            liveBusChannelRef={liveBusChannelRef}
          />
        )}
      </div>

      {inspectPhoto && liveRevPhoto && (
        <div
          onClick={() => setInspectPhoto(false)}
          className="fixed inset-0 z-[100055] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
        >
          <img src={liveRevPhoto} alt="인증샷 원본" className="max-h-[85dvh] max-w-full rounded-2xl border border-white/20 object-contain" />
        </div>
      )}
    </div>
  );
}
