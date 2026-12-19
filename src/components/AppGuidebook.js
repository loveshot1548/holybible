// src/components/AppGuidebook.js
// 해성교회 · 좋은나무교회 상용 SaaS급 통합 가이드북 & 초기 세팅 센터 (22대 챕터 · 예배 자막·송출 Pro v10.5 · 뮤직·VJ 스튜디오 Pro v5 · 로컬 폴더/PPTX/4K 초기 세팅 · 실시간 통합 검색 · 이모지 0개)
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  Check,
  ChevronRight,
  Compass,
  FileText,
  Film,
  FolderUp,
  Globe,
  GraduationCap,
  Heart,
  Home,
  Layers,
  LayoutGrid,
  Lightbulb,
  ListChecks,
  Menu,
  MessageSquare,
  Mic,
  Monitor,
  Network,
  NotebookPen,
  Printer,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Target,
  Users,
  Volume2,
  VolumeX,
  Wand2,
  X,
  KeyRound,
  Database,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Loader2,
  Eye,
  EyeOff,
  ClipboardList,
  Cake,
  Cpu,
  Music,
  Copy,
  HardDrive,
  Scissors,
  Headphones,
  Terminal
} from 'lucide-react';

// =====================================================================
// 1. 가이드북 대메뉴(카테고리) & 16대 챕터 마스터 데이터 (이모지 0개 · 기존 15대 챕터 100% 보존 + 주보 스튜디오 신규)
// =====================================================================
const GUIDE_GROUPS = [
  {
    id: 'haesung',
    title: '해성교회 · 송출 · 뮤직 · 포탈',
    subtitle: '송출 초기세팅 · 뮤직 · 포탈 · 알림장 · 주보',
    tabIds: [
      'worshipLiveGuide',
      'musicStudioGuide',
      'haesungPortalGuide',
      'parentReportGuide',
      'christmasInviteGuide',
      'haesungLoungeGuide',
      'juboStudioGuide',
      'haesungEcosystemGuide'
    ]
  },
  {
    id: 'featured',
    title: '핵심 스튜디오 · 기록',
    subtitle: '다이어리 · 예배 · 소통',
    tabIds: ['thanksDiaryGuide', 'sermonNotePro', 'gtcGramGuide']
  },
  {
    id: 'study',
    title: '말씀 · 성경 연구',
    subtitle: '은하계 · 원어 · 큐티 · 묵상',
    tabIds: ['galaxyGuide', 'interlinearSuite', 'oneStream', 'qtCommunity', 'pilgrimage']
  },
  {
    id: 'community',
    title: '공동체 · 목양 운영',
    subtitle: '목장 · 상담실 · ERP · 릴스 · 팁',
    tabIds: ['cellManual', 'roadmap', 'context', 'controlHub', 'erpSuite', 'reelsStudioGuide', 'tips']
  }
];

const GUIDE_TABS = [
  {
    id: 'haesungPortalGuide',
    groupId: 'haesung',
    shortLabel: '해성유치부 포탈',
    label: '해성유치부 통합 운영 포탈 — 6대 통합 메뉴 · 실시간 관제 · 행사 칸반 완벽 매뉴얼',
    badge: 'PORTAL · 6-IN-1',
    icon: Cpu,
    isFeatured: true,
    targetScreen: 'haesungPlatform',
    targetBtnLabel: '해성유치부 포탈 열기',
    keywords: ['포탈', '해성유치부 포탈', '통합 관제', '하나바이블 공과', '교사STT', '알림장', 'QR 허브', '시각자료', '작화', '교사', '직분', '달란트', '연간 행사', '칸반', 'Ctrl+K', '백업'],
    easySummary: '흩어져 있던 공과·교사STT·학부모 알림장·QR 허브·시각자료 작화·교사/달란트·연간 행사 관리를 단 하나의 통합 화면에 모은 부서 운영 컨트롤타워입니다. 각 탭의 역할과 처음 맡은 선생님도 바로 따라 할 수 있는 실전 조작 순서를 안내합니다.',
    ttsScript: '해성유치부 통합 운영 포탈 가이드입니다. 통합 관제 화면에서 출석률과 달란트, 헌금 추이를 한눈에 보고, 하나바이블 공과와 시각자료 작화를 주보와 송출창으로 바로 보낼 수 있습니다. 교사 음성 요약과 학부모 알림장 카드, 연간 행사 칸반 보드까지 포탈 한 곳에서 모두 처리하세요.',
    missions: [
      { id: 'm_pt_1', text: '해성유치부 포탈 [통합 관제]에서 월별 출결·헌금 그래프를 터치해 전월 대비 증가분 확인하기', screen: 'haesungPlatform' },
      { id: 'm_pt_2', text: '[교사STT·알림장·QR] 탭에서 [빠른 작성] 칩을 눌러 주일예배 교사 브리핑 자동 생성해 보기', screen: 'haesungPlatform' },
      { id: 'm_pt_3', text: '[연간 행사] 칸반 보드에서 행사 카드를 옮기고 담당 선생님 알림 버튼 눌러보기', screen: 'haesungPlatform' }
    ]
  },
  {
    id: 'parentReportGuide',
    groupId: 'haesung',
    shortLabel: '학부모 알림장 카드',
    label: '학부모 알림장 카드 스튜디오 Pro — 1클릭 자동 채움 · 포토 콜라주 · 카톡/문자 발송',
    badge: 'KIDS NOTE PRO',
    icon: Heart,
    isFeatured: true,
    targetScreen: 'haesungPlatform',
    targetBtnLabel: '포탈에서 알림장 열기',
    keywords: ['부모알림장', '학부모 알림장', '키즈노트', '알림장 카드', '콜라주', '챈트', '찬양 영상', '단체 일괄', '개별 사진', '칭찬 칩', '자동 파기', '카톡 복사', '문자 발송'],
    easySummary: '주일예배 후 학부모님께 우리 아이의 예배 사진, 선생님 칭찬 한마디, 이달의 챈트·찬양 영상을 모바일 카드 형태로 보내주는 전용 스튜디오입니다. [주보·공과·출석부 자동 채움] 버튼 1번으로 공통 내용을 채우고, 아이별 칭찬 칩만 눌러 카톡·문자로 즉시 발송할 수 있습니다.',
    ttsScript: '학부모 알림장 카드 스튜디오 가이드입니다. 상단 자동 채움 버튼을 누르면 이번 주 말씀과 찬양 영상, 출결 상태가 자동으로 들어옵니다. 단체 사진만 일괄로 보내거나 아이별 개별 사진과 칭찬 문구를 더해 카카오톡과 문자로 바로 발송할 수 있으며, 개인정보 보호를 위해 다음 주일 오전 7시에 자동 정리됩니다.',
    missions: [
      { id: 'm_pr_1', text: '포탈 [교사STT·알림장·QR] → [학부모 알림장 카드]에서 [주보·공과·출석부 자동 채움] 누르기', screen: 'haesungPlatform' },
      { id: 'm_pr_2', text: '1단계에서 카드 테마(햇살 크림 등)와 사진 콜라주 스타일 6종 중 원하는 디자인 고르기', screen: 'haesungPlatform' },
      { id: 'm_pr_3', text: '2단계에서 원아를 선택해 칭찬 칩을 추가하고 [카톡 문구+링크] 또는 [새 창에서 열기] 확인하기', screen: 'haesungPlatform' }
    ]
  },
  {
    id: 'worshipLiveGuide',
    groupId: 'haesung',
    shortLabel: '예배 자막·송출 (초기세팅)',
    label: '예배 자막·송출 스튜디오 Pro v10.5 — PC 로컬 폴더 초기 세팅 · PPTX/PDF/악보 · 4K 모션 · 4화면 송출',
    badge: 'LIVE v10.5 · 4K',
    icon: Monitor,
    isFeatured: true,
    targetScreen: 'haesungWorshipLive',
    targetBtnLabel: '예배 자막·송출 열기',
    keywords: ['예배 송출', '자막', '로컬 폴더', 'PC폴더', '폴더 생성', '초기 세팅', 'PPTX', 'PPT', 'PDF', '악보', '악보 분할', '4K 배경', '은혜의 파도', '경량프리뷰', 'OBS', '크로마키', '장면구성', '회중 송출창', '무대 모니터', '폰 리모컨', '큰버튼', '간편모드', '긴급자막', '목요일 자동정리', '단축키'],
    easySummary: '방송실 PC 초기 세팅(로컬 미디어 폴더 0B 연결 · 4K 실사 배경 16종 오프라인 설치)부터 PPTX/PDF/악보 넣는 법, 콘솔 버벅임 0% 경량프리뷰(송출 4K 60fps 유지), 본당=악보/OBS=하단자막 장면구성, 무선 폰 리모컨과 새벽예배 간편모드까지 방송실 처음 맡은 분도 그대로 따라 할 수 있는 완벽 세팅 매뉴얼입니다.',
    ttsScript: '예배 자막 송출 스튜디오 프로 버전 10.5 초기 세팅 및 운영 가이드입니다. 먼저 방송실 피씨에 해성예배미디어 폴더를 만들고 하단 피씨폴더 버튼으로 연결하면 브라우저 용량 부담 없이 4K 영상과 악보, 피피티엑스 파일을 바로 송출할 수 있습니다. 편집 화면은 경량프리뷰로 부드럽게 유지하면서도 실제 회중 송출창은 4K 60프레임 실사 파도와 십자가 빛으로 선명하게 송출됩니다.',
    missions: [
      { id: 'm_wl_1', text: '아래 PowerShell 명령어로 PC 로컬 폴더(악보·영상·사진·음악)를 만들고 하단 서랍 [PC폴더 연결] 완료하기', screen: 'haesungWorshipLive' },
      { id: 'm_wl_2', text: '좌측 [+ PDF·PPTX]로 PPTX/PDF를 올리거나 [악보 폴더]에서 A4 악보 16:9 자동 분할 테스트하기', screen: 'haesungWorshipLive' },
      { id: 'm_wl_3', text: '우측 PROGRAM 상단 [경량프리뷰(송출4K)] 확인 후 F4 회중 송출창·폰 리모컨 동기화 점검하기', screen: 'haesungWorshipLive' }
    ]
  },
  {
    id: 'musicStudioGuide',
    groupId: 'haesung',
    shortLabel: '뮤직·VJ 스튜디오 (신설)',
    label: '해성교회 뮤직 & VJ 스튜디오 Pro v5 — 초기 HD 음원 세팅 · 7채널 콘솔 · 드론 패드 · 패턴 랩 · 콘티/악보',
    badge: 'MUSIC PRO v5 · WAV',
    icon: Music,
    isFeatured: true,
    targetScreen: 'haesungMusicStudio',
    targetBtnLabel: '뮤직·VJ 스튜디오 열기',
    keywords: ['뮤직 스튜디오', '음악', '반주', 'WAV', '로컬 샘플', 'HD 음원', '초기 세팅', '7채널', '믹서', 'MASTER BUS', 'LUFS', '드론 패드', 'Tonic Drone', '워십', '기타 지판', 'MIDI', '패턴 랩', '커스텀 패턴', '화음 퀀타이즈', '콘티', '송폼', 'MR', '보컬 감쇄', '악보 단 분리', 'VJ 스테이지'],
    easySummary: '교회 예배와 찬양팀 연습을 위한 5대 통합 DAW(7채널 MIX 콘솔 · PRO 지판/건반 연주 · 커스텀 패턴 랩 · Moises급 콘티/악보 분리 · 오디오 반응형 VJ 스테이지)입니다. 75개 HD 멀티샘플 초기 로컬 세팅부터 Sunday Keys 스타일 무한 지속 드론 패드, 정통 모던 워십 반주, MR 보컬 감쇄 연습, 44.1kHz WAV 예배 자막 직결 전송까지 완벽하게 안내합니다.',
    ttsScript: '해성교회 뮤직 앤 브이제이 스튜디오 프로 버전 5 가이드입니다. 먼저 파이썬 스크립트 한 줄로 75개 고화질 멀티샘플을 로컬에 설치하면 오프라인에서도 그랜드 피아노와 어쿠스틱 드럼, 기타 소리가 지연 없이 재생됩니다. 7채널 믹서와 무한 지속 워십 드론 패드, 커스텀 패턴 랩, 엠알 보컬 감쇄와 악보 오선 단 분리 기능으로 주일 예배 반주와 연습을 한 번에 준비해 보세요.',
    missions: [
      { id: 'm_ms_1', text: '초기 세팅 스크립트로 75개 HD 멀티샘플을 받고 상단 [LOCAL HD (75)] 초록 배지 점등 확인하기', screen: 'haesungMusicStudio' },
      { id: 'm_ms_2', text: 'MIX 콘솔에서 [주일 찬양 · 모던 워십 발라드] 재생 및 [TONIC DRONE PAD ON] 키 크로스페이드 들어보기', screen: 'haesungMusicStudio' },
      { id: 'm_ms_3', text: '[콘티 · 악보] 탭에서 찬양 MP3 MR 보컬 감쇄·루프 연습 또는 A4 악보 단 분리 후 예배 자막 전송해 보기', screen: 'haesungMusicStudio' }
    ]
  },
  {
    id: 'haesungLoungeGuide',
    groupId: 'haesung',
    shortLabel: '청년 대화장 · 라운지',
    label: '학생·청년 라운지 (청년 대화장) — 소그룹 소통 · 기도 나눔 · 모임 공지 가이드',
    badge: 'YOUTH LOUNGE',
    icon: MessageSquare,
    isFeatured: true,
    targetScreen: 'haesungLounge',
    targetBtnLabel: '학생·청년 라운지 열기',
    keywords: ['청년 대화장', '학생 청년 라운지', '청년부', '학생부', '라운지', '대화장', '소그룹', '기도 나눔', '수련회', '공지', '댓글', '질문'],
    easySummary: '해성교회 학생부와 청년부 지체들이 주중에도 말씀 묵상, 일상 고민, 중보기도 제목, 수련회·소모임 일정을 자유롭고 따뜻하게 나누는 전용 대화 광장입니다. 임원단 공지 고정부터 소그룹별 대화 스레드, 기도 응답 체크까지 한눈에 익혀보세요.',
    ttsScript: '학생 청년 라운지, 청년 대화장 가이드입니다. 주일 예배 후 흩어지는 청년들과 학생들이 주중에도 서로의 기도제목과 은혜를 나누고, 수련회와 소모임 공지를 놓치지 않도록 돕는 전용 소통 공간입니다. 대화방 글쓰기와 공지 확인, 중보기도 참여 방법을 안내합니다.',
    missions: [
      { id: 'm_lg_1', text: '학생·청년 라운지에 입장해 상단 고정 공지와 최신 청년 대화 스레드 읽어보기', screen: 'haesungLounge' },
      { id: 'm_lg_2', text: '지체의 나눔이나 기도제목 글에 격려 댓글과 공감 반응 남기기', screen: 'haesungLounge' },
      { id: 'm_lg_3', text: '이번 주 내 삶에서 감사한 일이나 함께 기도할 제목 1건 대화장에 올려보기', screen: 'haesungLounge' }
    ]
  },
  {
    id: 'haesungEcosystemGuide',
    groupId: 'haesung',
    shortLabel: '해성교회 전체 ',
    label: '해성교회 9대 전용 페이지 전체 서 — 주간 운영 루틴 & 데이터 연동 지도',
    badge: 'HANDOVER · 9 PAGES',
    icon: Cpu,
    isFeatured: true,
    targetScreen: 'haesungPlatform',
    targetBtnLabel: '해성유치부 포탈 열기',
    keywords: ['해성교회', '', '유치부', '포탈', '출석부', '모바일 현장뷰', '하나바이블', '공과', 'STT', 'QR', '시각자료', '작화', '달란트', '행사', '칸반', '알림', '협업', '초청장', '회의록', '결재', '보고선', 'API', 'Supabase', '로직', '구조'],
    easySummary: '처음 해성교회 부서 운영을 맡으신 선생님도 당장 이번 주일부터 막힘없이 진행하실 수 있도록 9대 전용 페이지(유치부 포탈 · 주보 스튜디오 · 모바일 초청장 · 출석부 · 하나바이블 공과 · 교사 음성/QR · 시각자료 작화 · 교사/달란트/행사 · 회의/보고 허브)의 역할, 요일별 루틴, 실시간 데이터 연동 구조를 서 형식으로 정리했습니다.',
    ttsScript: '해성교회 9대 전용 페이지 전체  가이드입니다. 출석부에 입력한 원아 생일과 교사 결석이 주보 스튜디오로 자동 전달되고, 하나바이블 공과와 시각자료 작화가 주보 표지와 큐알코드로 직결됩니다. 모바일 초청장과 회의 보고 허브까지 한 곳에서 이어지므로 요일별 루틴만 따라오시면 누구나 쉽게 운영하실 수 있습니다.',
    missions: [
      { id: 'm_hs_1', text: '아래 무료 API 통합 센터에서 무료 Gemini API 키를 1회 등록하고 연결 테스트 통과하기', screen: 'guidebook' },
      { id: 'm_hs_2', text: '유치부 출석부에서 이번 주 주일 출결·생일을 확인하고 주보 스튜디오 자동 연동 점검하기', screen: 'kindergartenAttendance' },
      { id: 'm_hs_3', text: '교사·달란트·행사 칸반 보드 및 회의·보고 허브(haesungAdminHub) 둘러보기', screen: 'haesungAdminHub' }
    ]
  },
  {
    id: 'juboStudioGuide',
    groupId: 'haesung',
    shortLabel: '주보 완전 자동화 · API',
    label: '해성 유치부 주보 완전 자동화 파이프라인 — 4계층 시청각 가이드 & 무료 API 연동',
    badge: 'AUTO · 300DPI',
    icon: Printer,
    isFeatured: true,
    targetScreen: 'juboStudio',
    targetBtnLabel: '주보 스튜디오 열기',
    keywords: ['주보', '자동화', '유치부', '해성', '52주', 'CSV', 'STT', '음성', '오버라이드', 'Supabase', 'Gemini', 'API', '무료', '하나바이블', '6과정', 'HWP', '인쇄', 'PDF', '양면', '캘리그라피', '생일', '엽서', '활동지', '학습지', 'QR', '테트리스'],
    easySummary: '매주 칸을 직접 채우지 않고 주일 날짜 선택 1클릭과 30초 음성(STT) 지시만으로 주보를 완성하는 4계층 Zero-Touch 자동화 스튜디오입니다. 52주 연간 마스터 CSV, 출석부 생일·교사 결석 경보, 30초 음성 오버라이드, 인원수 적응형 수채화 생일 엽서, 6종 스킨 및 무료 API 자동 매핑까지 시청각 시뮬레이터로 완벽히 익힐 수 있습니다.',
    ttsScript: '주보 완전 자동화 가이드입니다. 첫째, 52주 연간 마스터 엑셀을 연 1회 적재합니다. 둘째, 유치부 출석부의 생일자와 교사 결석 정보가 실시간 동기화됩니다. 셋째, 갑작스러운 공지나 대타 변경은 30초 음성 녹음으로 말하면 원본을 훼손하지 않고 해당 주차만 자동 반영됩니다. 넷째, 확정 발행과 동시에 학부모 카톡 안내문과 300디피아이 양면 인쇄까지 완료됩니다.',
    missions: [
      { id: 'm_jubo_1', text: '주보 스튜디오 [모듈] -> [완전자동화 · STT] 탭에서 52주 양식 받기 및 이번 주 [자동 조립] 눌러보기', screen: 'juboStudio' },
      { id: 'm_jubo_2', text: '30초 음성(STT) 창에 변경 지시를 말하거나 입력해 [변경사항 추출] -> [주보에 즉시 반영] 체험하기', screen: 'juboStudio' },
      { id: 'm_jubo_3', text: '이 가이드 하단의 무료 API 센터에 Gemini 키를 저장해 모든 AI 기능 자동 매핑 확인하기', screen: 'guidebook' }
    ]
  },
  {
    id: 'christmasInviteGuide',
    groupId: 'haesung',
    shortLabel: '모바일 초청장 OS v7',
    label: '해성교회 전 부서 모바일 초청장 OS v7 — 원클릭 6종 · 원-비디오 · 포토 6종 ',
    badge: 'INVITE OS v7',
    icon: Sparkles,
    isFeatured: true,
    targetScreen: 'christmasInvite',
    targetBtnLabel: '모바일 초청장 열기',
    keywords: ['초청장', '모바일 초청장', '성탄', '발표회', '전도', '친구초청', '원비디오', '릴스형', '포토 6종', '포스트잇', '필름스트립', '카드스택', '매거진 콜라주', '켄번즈', '폴라로이드', 'PNG 프레임', 'QR', '카톡 공유'],
    easySummary: '성탄절 발표회, 친구 초청 주일, 부활절·여름성경학교 등 해성교회 모든 부서 행사를 카카오톡으로 보낼 움직이는 모바일 초청장으로 3분 만에 제작하는 스튜디오입니다. 원클릭 추천 모드 6종, 영상 1개로 끝내는 원-비디오, 캔바·캡컷급 포토 6종, 커스텀 투명 PNG 프레임, 한글·영문 11종 폰트와 주보 QR 연계까지  순서대로 안내합니다.',
    ttsScript: '해성교회 모바일 초청장  가이드입니다. 성탄절이나 친구 초청 주일에 학부모님과 이웃에게 보낼 움직이는 모바일 초청장을 쉽게 만들 수 있습니다. 추천 모드 6종이나 영상 1개로 끝내는 원비디오를 고르고, 행사 일시와 사진만 넣은 뒤 링크를 복사해 카톡방에 공유하거나 주보 큐알코드에 연결해 보세요.',
    missions: [
      { id: 'm_inv_1', text: '모바일 초청장 OS v7에서 원클릭 추천 모드 6종 또는 원-비디오 모드 눌러 미리보기 확인하기', screen: 'christmasInvite' },
      { id: 'm_inv_2', text: '행사 제목·일시·장소를 입력하고 포토 6종(필름스트립·폴라로이드 등) 중 1개 적용해 보기', screen: 'christmasInvite' },
      { id: 'm_inv_3', text: '완성된 초청장 링크를 복사해 카톡 공유 또는 주보 스튜디오 QR에 연결해 보기', screen: 'christmasInvite' }
    ]
  },
  {
    id: 'thanksDiaryGuide',
    groupId: 'featured',
    shortLabel: '감사 다이어리 Pro',
    label: '감사 다이어리 Pro — 5년 기록 · 스티커북 다꾸 · 그림일기',
    badge: 'DIARY',
    icon: NotebookPen,
    isFeatured: true,
    targetScreen: 'diary',
    targetBtnLabel: '감사 다이어리 펼치기',
    keywords: ['다이어리', '감사', '호보니치', '5년 기록', '다꾸', '스티커북', '그림일기', '분류', '루틴', '달성률', '브러시', '종이', '인덱스', 'IndexedDB', '간증'],
    easySummary: '일본 프리미엄 종이 다이어리(호보니치) 감성을 그대로 옮겨온 모바일 최적화 감사 다이어리입니다. 내 마음대로 분류를 추가·수정하고, 5년 전 오늘의 기록을 보며, 8종 종이 위에 그림일기와 사진 다꾸까지 영구 저장할 수 있습니다.',
    ttsScript: '감사 다이어리 프로 안내입니다. 모바일 첫 화면에서 바로 오늘의 감사를 적을 수 있도록 초압축 설계되었으며, 분류 추가와 수정, 매일 실천 루틴 달성률 체크, 5년 기록 회고, 3D 책장 넘김 그림일기까지 모두 지원합니다.',
    missions: [
      { id: 'm_dia_1', text: '감사 다이어리 [데일리]에서 오늘의 날씨·기분을 고르고 감사 2줄 적어보기', screen: 'diary' },
      { id: 'm_dia_2', text: '오늘의 감사 옆 [분류 관리]에서 나만의 분류(예: 자녀·재정) 추가해 보기', screen: 'diary' },
      { id: 'm_dia_3', text: '[먼슬리 다꾸] 또는 [그림일기]에서 미니 브러시로 오늘의 장면 그려보기', screen: 'diary' }
    ]
  },
  {
    id: 'sermonNotePro',
    groupId: 'featured',
    shortLabel: '예배노트 · 마인드맵',
    label: '예배노트 Pro · 마인드맵 & 원클릭 캡쳐',
    badge: 'UPGRADE',
    icon: Network,
    isFeatured: true,
    targetScreen: 'sermon',
    targetBtnLabel: '예배노트 바로 열기',
    keywords: ['예배노트', '설교', '마인드맵', '캡쳐', 'PNG', '음성', '필기', '적용', '대지'],
    easySummary: '주일 설교를 텍스트·음성으로 필기하면 한눈에 들어오는 [설교 마인드맵]으로 자동 구조화되고, [원클릭 캡쳐] 버튼 하나로 깔끔한 이미지 카드로 저장해 카카오톡·GTC GRAM에 바로 나눌 수 있습니다.',
    ttsScript: '예배노트 고도화 안내입니다. 설교를 들으며 핵심 대지와 적용을 기록하면 시각적인 마인드맵으로 한눈에 정리됩니다. 완성된 예배노트와 마인드맵은 캡쳐 버튼 하나로 깔끔한 이미지로 저장되어 목장이나 지티씨그램에 즉시 공유할 수 있습니다.',
    missions: [
      { id: 'm_ser_1', text: '예배노트에서 설교 제목과 핵심 대지 2~3가지를 적고 [마인드맵 보기] 눌러보기', screen: 'sermon' },
      { id: 'm_ser_2', text: '마인드맵 또는 예배노트 우측 상단 [캡쳐 저장] 버튼으로 이미지 저장해 보기', screen: 'sermon' },
      { id: 'm_ser_3', text: '저장한 설교 요약 이미지를 목장 단톡방이나 GTC GRAM에 공유해 보기', screen: 'gtcGram' }
    ]
  },
  {
    id: 'gtcGramGuide',
    groupId: 'featured',
    shortLabel: 'GTC GRAM (은혜피드)',
    label: 'GTC GRAM — 우리 교회 은혜 피드 & 소통 광장',
    badge: 'COMMUNITY SNS',
    icon: Camera,
    isFeatured: true,
    targetScreen: 'gtcGram',
    targetBtnLabel: 'GTC GRAM 바로 입장',
    keywords: ['GTC GRAM', '지티씨그램', '은혜피드', 'SNS', '사진', '아멘', '해시태그', '댓글', '공유'],
    easySummary: '인스타그램처럼 쉽고 예쁘게 우리 교회 성도님들의 일상 감사, 예배노트 캡쳐, 그림일기, 릴스 영상을 사진과 짧은 글로 나누고 아멘·하트·댓글로 축복하는 좋은나무교회 전용 은혜 SNS입니다.',
    ttsScript: '지티씨그램 안내입니다. 좋은나무교회 성도님들만 안전하게 소통하는 은혜 피드입니다. 오늘의 감사 사진, 예배노트 마인드맵 캡쳐, 다이어리 그림일기를 올려 서로 아멘과 댓글로 격려해 보세요.',
    missions: [
      { id: 'm_gram_1', text: 'GTC GRAM에 들어가 성도님들이 올린 최신 은혜 피드 둘러보기', screen: 'gtcGram' },
      { id: 'm_gram_2', text: '마음에 와닿는 게시물에 [아멘/하트] 누르고 따뜻한 한 줄 댓글 남기기', screen: 'gtcGram' },
      { id: 'm_gram_3', text: '오늘의 감사 사진이나 예배노트 캡쳐본 1장 직접 업로드해 보기', screen: 'gtcGram' }
    ]
  },
  {
    id: 'galaxyGuide',
    groupId: 'study',
    shortLabel: '지식 은하계 & 아크',
    label: '지식 은하계 & 구속사 아크 바이블',
    badge: '4-MODE',
    icon: Globe,
    targetScreen: 'galaxy',
    targetBtnLabel: '지식 은하계 바로 열기',
    keywords: ['지식 은하계', '아크', '구속사', '교차참조', '66권', '1189장', '2D', '3D', '별자리', '팝업'],
    easySummary: '성경 66권(1,189장)이 예수님 안에서 어떻게 하나로 연결되는지 무지개 다리(아크)와 우주 별자리(2D·3D)로 눈으로 보고, 터치 한 번에 그 성경 구절로 이동하는 입체 성경 지도입니다.',
    ttsScript: '지식 은하계와 구속사 아크 안내입니다. 성경 66권이 예수님 안에서 어떻게 연결되는지 무지개 선으로 보여줍니다. 선이나 하단 구절 카드를 누르면 해당 성경 본문으로 즉시 이동하며, 내가 쓴 큐티와 설교 노트도 별자리처럼 실시간으로 떠오릅니다.',
    missions: [
      { id: 'm_gal_1', text: '지식 은하계에서 [아크] 모드의 황금색 무지개 선 하나를 손가락으로 터치해 보기', screen: 'galaxy' },
      { id: 'm_gal_2', text: '하단 양피지 카드에서 [열기] 또는 [팝업] 버튼을 눌러 성경 말씀 직접 읽어보기', screen: 'galaxy' },
      { id: 'm_gal_3', text: '상단 [2D] 또는 [3D]를 눌러 내 QT와 설교 별자리 돌려보기', screen: 'galaxy' }
    ]
  },
  {
    id: 'interlinearSuite',
    groupId: 'study',
    shortLabel: '원어성경 10-Core',
    label: '원어성경 연구 10-Core 바이블',
    badge: 'BHS · NA28',
    icon: GraduationCap,
    targetScreen: 'interlinear',
    targetBtnLabel: '원어 연구실 바로 열기',
    keywords: ['원어성경', '히브리어', '헬라어', 'BHS', 'NA28', 'Strongs', '스트롱', '70인역', 'LXX', 'TSK', '매튜 헨리', '형태론', 'WEB'],
    easySummary: '성경이 처음 기록된 히브리어와 헬라어 단어 뜻을 하나씩 쉽게 풀어주고, 버튼 하나로 내 큐티 노트에 쏙 넣어주는 성경 돋보기입니다.',
    ttsScript: '원어 성경 연구실 안내입니다. 성경통독이나 맥체인을 읽다가 구절 끝의 원어 버튼을 누르면, 히브리어와 헬라어 단어 뜻과 발음을 쉽게 알려줍니다. 하단의 큐티 삽입 버튼을 누르면 내 노트에 자동으로 기록됩니다.',
    missions: [
      { id: 'm_int_1', text: '성경통독이나 원어 연구실에서 궁금한 단어 카드를 한 번 터치해 뜻과 발음 확인하기', screen: 'interlinear' },
      { id: 'm_int_2', text: '상단 [모음부호 / 발음독음] 버튼을 눌러 원어 발음 들어보기', screen: 'interlinear' },
      { id: 'm_int_3', text: '단어 상세창 하단의 [QT 묵상에 삽입] 버튼 눌러보기', screen: 'interlinear' }
    ]
  },
  {
    id: 'oneStream',
    groupId: 'study',
    shortLabel: '원스트림 연동',
    label: '원스트림(One-Stream) 연동',
    badge: '0-CLICK',
    icon: Layers,
    targetScreen: 'qt',
    targetBtnLabel: '매일 QT에서 체험하기',
    keywords: ['원스트림', 'One-Stream', '트래커', '기도함', '상담', '사이드시트', 'QMT', '출석'],
    easySummary: '큐티를 쓰면서 다른 화면으로 이동하지 않고도 그 자리에서 바로 실천 약속, 기도 제목, 목사님 상담 요청까지 한 번에 끝내는 지름길 기능입니다.',
    ttsScript: '원스트림 연동 안내입니다. 매일 큐티를 적고 나서 화면을 이동할 필요 없이, 바로 아래에 있는 버튼 하나로 실천 트래커와 기도 보관함에 저장하고 일대일 상담도 신청할 수 있습니다.',
    missions: [
      { id: 'm_one_1', text: '매일 QT 하단의 [트래커에 실천 심기] 버튼 눌러보기', screen: 'qt' },
      { id: 'm_one_2', text: '매일 QT 상단 우측의 [기도함] 서랍 버튼을 열어 내 기도제목 확인하기', screen: 'qt' },
      { id: 'm_one_3', text: '오늘의 QT 완료 체크하고 영적 5종 세트 불 켜기', screen: 'qt' }
    ]
  },
  {
    id: 'qtCommunity',
    groupId: 'study',
    shortLabel: '공동체 QT 광장',
    label: '공동체 QT & 목사님 나눔',
    badge: 'COMMUNITY',
    icon: BookOpen,
    targetScreen: 'qt',
    targetBtnLabel: '공동체 QT 나눔터 열기',
    keywords: ['공동체 QT', 'QT 나눔터', '목사님 해설', '대댓글', '질문', '공감'],
    easySummary: '오늘 같은 말씀을 읽은 우리 교회 성도님들의 은혜 나눔을 읽어보고, 어려운 구절을 질문하면 목사님의 해설과 권면을 만날 수 있는 사랑방입니다.',
    ttsScript: '공동체 큐티 나눔터 안내입니다. 혼자 묵상하다가 어려운 구절이 있으면 질문을 남기고, 목사님의 말씀 해설과 성도님들의 따뜻한 댓글로 함께 은혜를 나눌 수 있습니다.',
    missions: [
      { id: 'm_qtc_1', text: '매일 QT 상단의 [공동체 QT 나눔터] 탭 눌러서 성도님들 글 읽어보기', screen: 'qt' },
      { id: 'm_qtc_2', text: '지체의 묵상 글에 따뜻한 [은혜와 공감] 또는 댓글 달아주기', screen: 'qt' },
      { id: 'm_qtc_3', text: '[나의 묵상 올리기]를 눌러 오늘 깨달은 한 줄 은혜 나누기', screen: 'qt' }
    ]
  },
  {
    id: 'pilgrimage',
    groupId: 'study',
    shortLabel: '오늘의 묵상 여정',
    label: '오늘의 묵상 여정 (5단계 리터지)',
    badge: 'LITURGY',
    icon: Compass,
    targetScreen: 'meditationPilgrimage',
    targetBtnLabel: '묵상 여정 시작하기',
    keywords: ['묵상 여정', '5단계', '리터지', '침묵', '피아노', '골방 기도', '중보기도'],
    easySummary: '마음이 복잡하고 기도가 잘 나오지 않을 때, 잔잔한 피아노 반주를 들으며 1분 침묵부터 말씀·골방기도·중보기도까지 차근차근 따라가는 마음의 예배당입니다.',
    ttsScript: '오늘의 묵상 여정 안내입니다. 잔잔한 피아노 찬양을 들으며 60초 동안 마음을 가라앉히고, 오늘 나에게 주시는 말씀과 골방 기도를 따라가며 평안을 회복하는 5단계 여정입니다.',
    missions: [
      { id: 'm_pil_1', text: '[오늘의 묵상 여정]에 들어가 피아노 선율 속에서 60초 침묵 호흡하기', screen: 'meditationPilgrimage' },
      { id: 'm_pil_2', text: '오늘 나에게 주시는 랜덤 성경 말씀을 소리 내어 3번 읽기', screen: 'meditationPilgrimage' },
      { id: 'm_pil_3', text: '골방 기도를 적고 [기도를 주님 손에 올려드립니다] 버튼 누르기', screen: 'meditationPilgrimage' }
    ]
  },
  {
    id: 'cellManual',
    groupId: 'community',
    shortLabel: '목장 & 7일 자동요약',
    label: '목장 모임 & 7일 오토풀링',
    badge: 'AUTO-PULL',
    icon: Users,
    targetScreen: 'cell',
    targetBtnLabel: '내 목장 모임지 열기',
    keywords: ['목장', '오토풀링', '7일 자동요약', '나눔지', '주간 보고서', '목자'],
    easySummary: '목장 모임 날 무엇을 나눌지 고민하지 않도록, 지난 일주일 동안 내가 쓴 큐티·감사·기도제목을 버튼 하나로 모임지에 자동 채워주는 효자 기능입니다.',
    ttsScript: '스마트 목장 모임 안내입니다. 목장 모임 때 일주일 동안 적었던 큐티와 감사일기를 일일이 다시 찾을 필요 없이, 자동 완성 버튼 하나만 누르면 나눔지가 멋지게 완성됩니다.',
    missions: [
      { id: 'm_cell_1', text: '목장 나눔 화면에서 [7일 은혜로 나눔지 자동 완성] 버튼 눌러보기', screen: 'cell' },
      { id: 'm_cell_2', text: '목장 식구들의 기도제목을 읽고 함께 중보기도 하기', screen: 'cell' },
      { id: 'm_cell_3', text: '작성한 나눔지를 [제출하기] 눌러 목자님께 전달하기', screen: 'cell' }
    ]
  },
  {
    id: 'roadmap',
    groupId: 'community',
    shortLabel: '영적 성장 파이프라인',
    label: '영적 성장 3단계 파이프라인',
    badge: '3-PHASE',
    icon: Target,
    targetScreen: 'fiveSetMenu',
    targetBtnLabel: '영적 5종 세트 현황 보기',
    keywords: ['파이프라인', '영적 성장', '5종 세트', 'PHASE', '구속사', '간증'],
    easySummary: '아침에 읽은 말씀(1단계)이 낮 동안 내 삶을 변화시키고(2단계), 저녁에는 가정과 목장 식구들을 살리는 간증(3단계)으로 이어지는 신앙 성장 지도입니다.',
    ttsScript: '영적 성장 파이프라인 안내입니다. 매일의 말씀 기록이 내 삶을 변화시키는 실천이 되고, 목장 식구들과 나누는 간증으로 이어지는 3단계 성장 과정을 보여줍니다.',
    missions: [
      { id: 'm_road_1', text: 'PHASE 1: 오늘의 QT 또는 성경 1장 읽고 기록 남기기', screen: 'qt' },
      { id: 'm_road_2', text: 'PHASE 2: 적용 질문 트래커에서 오늘 실천할 순종 1가지 체크하기', screen: 'applyTracker' },
      { id: 'm_road_3', text: 'PHASE 3: GTC GRAM 또는 공동체 게시판에 감사 1가지 올리기', screen: 'gtcGram' }
    ]
  },
  {
    id: 'context',
    groupId: 'community',
    shortLabel: '상황별 맞춤 처방',
    label: '상황별 성도 맞춤 처방 솔루션',
    badge: 'SOLUTION',
    icon: Sparkles,
    targetScreen: 'prayer',
    targetBtnLabel: '나의 기도 보관함 열기',
    keywords: ['상황별', '맞춤 처방', '슬럼프', '고난', '기도', '주보 제작', '설교 정리'],
    easySummary: '말씀이 어려울 때, 마음이 답답할 때, 신앙이 슬럼프에 빠졌을 때 지금 내 마음 상태에 딱 맞는 기능을 골라주는 신앙 응급상자입니다.',
    ttsScript: '상황별 맞춤 처방 안내입니다. 말씀이 어렵거나 마음이 답답할 때, 현재 내 상황에 맞는 카드를 누르면 가장 알맞은 기도와 말씀 화면으로 바로 안내해 드립니다.',
    missions: [
      { id: 'm_ctx_1', text: '아래 상황 카드 중 지금 내 마음과 가장 가까운 카드 1개 고르기', screen: 'meditationPilgrimage' },
      { id: 'm_ctx_2', text: '카드 안의 [권장 순종 액션 3단계]를 천천히 읽고 따라해 보기', screen: 'qt' },
      { id: 'm_ctx_3', text: '카드 하단의 [바로가기] 버튼을 눌러 실제로 실천해 보기', screen: 'prayer' }
    ]
  },
  {
    id: 'controlHub',
    groupId: 'community',
    shortLabel: '컨트롤허브 & 상담실',
    label: '컨트롤허브 & 신앙상담실(Jira·OCR)',
    badge: 'PASTORAL CARE',
    icon: Shield,
    targetScreen: 'adminConsole',
    targetBtnLabel: '컨트롤허브 & 상담실 열기',
    keywords: ['컨트롤허브', '신앙상담실', 'Jira', 'OCR', '칸반', '표준 상담카드', 'AES-256', '출석패드', '공지'],
    easySummary: '목사님·전도사님·목자님들이 목원들의 출석과 5단계 신앙 위험도를 돌보고, 종이 상담카드를 사진 찍어(OCR) 자동 입력하며, 목사님의 권면 오더와 피드백을 주고받는 목양 종합 상황실입니다.',
    ttsScript: '컨트롤허브 및 신앙 상담실 사용법입니다. 목자님은 각 목원의 상담을 5단계 위험도로 기록하여 목자방과 목사님 모음함에 보고할 수 있습니다. 특히 표준 상담카드를 인쇄해 손글씨로 적은 뒤 휴대폰 카메라로 찍으면 글자가 자동으로 인식되어 입력되며, 목사님은 후속 심방 오더와 권면을 내릴 수 있습니다.',
    missions: [
      { id: 'm_adm_1', text: '컨트롤허브 [신앙 상담실]에서 5단 드래그앤드롭 칸반보드와 목장별 분리뷰 확인하기', screen: 'adminConsole' },
      { id: 'm_adm_2', text: '[표준카드 양식/인쇄]를 눌러 A4 고정 상담양식 확인 후 [OCR 스캔] 체험하기', screen: 'adminConsole' },
      { id: 'm_adm_3', text: '상담카드를 [사역자 모음함]에 제출하고 [목사님 권면·오더] 피드백 남겨보기', screen: 'adminConsole' }
    ]
  },
  {
    id: 'erpSuite',
    groupId: 'community',
    shortLabel: '목회 4종 ERP',
    label: '목회 4종 ERP 상세 매뉴얼',
    badge: 'GOVERNANCE',
    icon: Sliders,
    targetScreen: 'adminConsole',
    targetBtnLabel: '관리자 ERP 열기',
    keywords: ['ERP', '재무', '예산', '복식부기', '역분개', '간트', 'WBS', '회의록', '전자 직인', 'CRM'],
    easySummary: '교회 재정 장부, 연간 사역 일정표, 당회·위원회 회의록, 성도님들의 기도 제목을 투명하고 정확하게 관리하는 교회 살림 센터입니다.',
    ttsScript: '교회 행정 및 재정 4종 이알피 매뉴얼입니다. 차변과 대변이 정확히 일치하는 복식부기 재무원장, 마우스로 일정을 조절하는 사역 타임라인, 전자 직인이 찍히는 회의록과 목회 기도 아카이브를 제공합니다.',
    missions: [
      { id: 'm_erp_1', text: '관리자 콘솔 [재무 및 예산 원장]에서 재무상태표와 수지운영표 확인하기', screen: 'adminConsole' },
      { id: 'm_erp_2', text: '[사역 타임라인]에서 교회 주요 행사 공정 확인하기', screen: 'adminConsole' },
      { id: 'm_erp_3', text: '[회의록 아카이브]에서 전자 직인 및 실행 보드 살펴보기', screen: 'adminConsole' }
    ]
  },
  {
    id: 'reelsStudioGuide',
    groupId: 'community',
    shortLabel: '릴스 스튜디오 Pro',
    label: '릴스 스튜디오 Pro 완벽 바이블',
    badge: '9:16 NLE',
    icon: Film,
    targetScreen: 'reelsStudio',
    targetBtnLabel: '릴스 스튜디오 열기',
    keywords: ['릴스', '숏폼', '영상', 'V1', 'T1', 'A1', '더킹', '프롬프터', '비디오월', 'AI 마법봉', '자막'],
    easySummary: '교회 행사 사진이나 말씀 영상을 넣으면 자막, 배경음악, 화면 분할까지 방송국처럼 멋지게 만들어주는 숏폼 영상 제작실입니다.',
    ttsScript: '릴스 스튜디오 안내입니다. 스마트폰 세로 화면에 맞춘 말씀 영상과 교회 소식 영상을 쉽게 만들 수 있습니다. 목소리가 나올 때 배경음악 소리를 자동으로 줄여주는 기능과 대본 프롬프터가 들어 있습니다.',
    missions: [
      { id: 'm_reel_1', text: '릴스 스튜디오에서 사진이나 영상을 타임라인 V1 트랙에 올려보기', screen: 'reelsStudio' },
      { id: 'm_reel_2', text: 'T1 자막 트랙에 오늘 은혜받은 성경 구절 자막 넣어보기', screen: 'reelsStudio' },
      { id: 'm_reel_3', text: '[AI 마법봉] 버튼을 눌러 자동으로 릴스 스타일 완성해 보기', screen: 'reelsStudio' }
    ]
  },
  {
    id: 'tips',
    groupId: 'community',
    shortLabel: '스마트 꿀팁 모음',
    label: '전 세대 스마트 꿀팁 & 홈화면 편집',
    badge: 'PRO TIPS',
    icon: Lightbulb,
    targetScreen: 'home',
    targetBtnLabel: '홈 화면으로 가서 해보기',
    keywords: ['꿀팁', '홈화면', '순서 변경', '레고', '브릭월드', '예루살렘 타이쿤', '자동완성', '간증문', '음성 필기'],
    easySummary: '홈 화면 메뉴를 아이폰처럼 꾹 눌러 내 마음대로 순서를 바꾸는 법, 주보 스튜디오 HWP 원본 추출, 예배노트 마인드맵 캡쳐, 감사 다이어리 5년 기록, 목소리 필기 등 알아두면 정말 편한 알짜배기 비법 모음입니다.',
    ttsScript: '스마트 꿀팁 안내입니다. 홈 화면 하단의 메뉴 카드를 손가락으로 0.5초 동안 꾹 누르면 아이폰처럼 카드가 흔들리며 내가 자주 쓰는 순서대로 위치를 바꿀 수 있습니다. 주보 스튜디오와 예배노트 마인드맵 캡쳐, 감사 다이어리 5년 기록도 함께 활용해 보세요.',
    missions: [
      { id: 'm_tip_1', text: '홈 화면 하단 [성경 연구 & 추가 메뉴] 카드를 0.5초 꾹 눌러 순서 바꿔보기', screen: 'home' },
      { id: 'm_tip_2', text: '자유 말씀 노트나 다이어리에서 [창1:1] 입력 후 스페이스바로 본문 자동완성 해보기', screen: 'diary' },
      { id: 'm_tip_3', text: '예배노트 마인드맵을 캡쳐해 GTC GRAM이나 가족 단톡방에 공유하기', screen: 'sermon' }
    ]
  }
];

// 전체 앱 바로가기 디렉토리 (바로가기 찾기 모달 & 검색 결과 직행용)
const QUICK_LAUNCH_DIRECTORY = [
  { screen: 'haesungPlatform', label: '해성유치부 포탈', cat: '해성교회', desc: '통합 관제 · 공과 · 교사STT · 학부모 알림장 · 작화 · 행사 칸반 통합', icon: Cpu, guideId: 'haesungPortalGuide' },
  { screen: 'haesungWorshipLive', label: '예배 자막·송출', cat: '해성교회', desc: 'PC 로컬 폴더 · PPTX/PDF/악보 분할 · 4K 실사 모션 · 4화면·OBS 송출', icon: Monitor, guideId: 'worshipLiveGuide' },
  { screen: 'haesungMusicStudio', label: '뮤직·VJ 스튜디오', cat: '해성교회', desc: '7채널 콘솔 · Tonic 드론 패드 · 커스텀 패턴 랩 · MR/악보 분리 · WAV 전송', icon: Music, guideId: 'musicStudioGuide' },
  { screen: 'christmasInvite', label: '모바일 초청장 OS', cat: '해성교회', desc: '원클릭 6종 · 원-비디오 · 포토 6종 · 커스텀 PNG 프레임 · 카톡/QR 공유', icon: Sparkles, guideId: 'christmasInviteGuide' },
  { screen: 'haesungLounge', label: '청년 대화장 · 라운지', cat: '해성교회', desc: '학생·청년부 소통 광장 · 기도 나눔 · 소그룹 대화 · 수련회 공지', icon: MessageSquare, guideId: 'haesungLoungeGuide' },
  { screen: 'juboStudio', label: '주보 스튜디오', cat: '해성교회', desc: '4계층 주보 완전 자동화 · 6종 스킨 · 30초 STT · 15종 활동지', icon: Printer, guideId: 'juboStudioGuide' },
  { screen: 'kindergartenAttendance', label: '유치부 출석부', cat: '해성교회', desc: '1-Tap 출결 · 모바일 현장뷰 · 생일 주보/알림장 자동 연동 · 달란트 은행', icon: ClipboardList, guideId: 'haesungPortalGuide' },
  { screen: 'haesungAdminHub', label: '회의·보고·일정 허브', cat: '해성교회', desc: '회의록 STT · 통합 사역 일정표 · 공식 결재 보고선 · 딥리서치 v2', icon: FileText, guideId: 'haesungEcosystemGuide' },
  { screen: 'diary', label: '감사 다이어리 Pro', cat: '주보·다이어리', desc: '5년 기록 · 커스텀 분류 · 스티커북 다꾸 · 3D 그림일기', icon: NotebookPen, guideId: 'thanksDiaryGuide' },
  { screen: 'sermon', label: '예배노트 Pro', cat: '예배·묵상', desc: '설교 필기 · 마인드맵 자동 구조화 · 원클릭 PNG 캡쳐', icon: Network, guideId: 'sermonNotePro' },
  { screen: 'gtcGram', label: 'GTC GRAM', cat: '공동체·소통', desc: '우리 교회 전용 은혜 피드 · 사진·캡쳐·릴스 나눔', icon: Camera, guideId: 'gtcGramGuide' },
  { screen: 'qt', label: '매일 QT & 나눔터', cat: '예배·묵상', desc: '원스트림 실천·기도 연동 & 공동체 QT 나눔터', icon: BookOpen, guideId: 'oneStream' },
  { screen: 'meditationPilgrimage', label: '오늘의 묵상 여정', cat: '예배·묵상', desc: '피아노 반주 60초 침묵 · 5단계 리터지 예배', icon: Compass, guideId: 'pilgrimage' },
  { screen: 'galaxy', label: '성경 지식 은하계', cat: '성경 연구', desc: '66권 구속사 아크 & 2D·3D 별자리 입체 성경 지도', icon: Globe, guideId: 'galaxyGuide' },
  { screen: 'interlinear', label: '원어성경 연구실', cat: '성경 연구', desc: 'BHS·NA28 원어 직역 · 10대 학술 코퍼스 · QT 삽입', icon: GraduationCap, guideId: 'interlinearSuite' },
  { screen: 'mcheyne', label: '맥체인 성경읽기', cat: '성경 연구', desc: '일일 4장 통독 · 본문 끝 원어 인스펙터 직결', icon: BookOpen, guideId: 'interlinearSuite' },
  { screen: 'applyTracker', label: '적용 질문 트래커', cat: '예배·묵상', desc: 'QT·예배노트 순종 결단 항목 실천 체크', icon: Target, guideId: 'oneStream' },
  { screen: 'prayer', label: '기도 보관함', cat: '예배·묵상', desc: '내 기도제목 영구 기록 · 응답 타임라인 관리', icon: Heart, guideId: 'context' },
  { screen: 'cell', label: '목장 나눔 모임지', cat: '공동체·소통', desc: '7일 은혜 오토풀링 자동 완성 & 목자 보고', icon: Users, guideId: 'cellManual' },
  { screen: 'board', label: '공동체 감사/기도', cat: '공동체·소통', desc: '실시간 감사·기도 게시판 공유', icon: MessageSquare, guideId: 'roadmap' },
  { screen: 'reelsStudio', label: '릴스 스튜디오 Pro', cat: '주보·다이어리', desc: '9:16 숏폼 NLE · 비디오월 · 음성 더킹 · AI 마법봉', icon: Film, guideId: 'reelsStudioGuide' },
  { screen: 'fiveSetMenu', label: '영적 5종 세트', cat: '예배·묵상', desc: '오늘의 신앙 루틴 완수 현황 한눈에 확인', icon: ListChecks, guideId: 'roadmap' },
  { screen: 'adminConsole', label: '컨트롤허브 · ERP', cat: '목양·관리', desc: '신앙상담실(칸반·OCR) & 교회 재무·사역·회의록 ERP', icon: Shield, guideId: 'controlHub' },
  { screen: 'home', label: '홈 화면', cat: '공동체·소통', desc: '대시보드 메인 & 메뉴 카드 꾹 눌러 순서 편집', icon: Home, guideId: 'tips' }
];

// 대메뉴 삼각형 토글 SVG (Sidebar와 디자인 언어 통일)
function GroupTriangle({ open, hasActive, isDark }) {
  return (
    <svg
      width="8"
      height="8"
      viewBox="0 0 10 10"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-150 ${open ? 'rotate-90' : 'rotate-0'} ${
        hasActive
          ? isDark
            ? 'text-emerald-400'
            : 'text-[#2F5233]'
          : isDark
          ? 'text-slate-500'
          : 'text-slate-400'
      }`}
    >
      <path d="M2.2 1.4 L8.4 5 L2.2 8.6 Z" fill="currentColor" />
    </svg>
  );
}

// =====================================================================
// 2. 메인 가이드북 컴포넌트
// =====================================================================

// =====================================================================
// 1-A. 원클릭 복사 코드·명령어 박스 (PowerShell 초기 세팅 · 폴더 구조용)
// =====================================================================
function CopyCodeBox({ title, badge = 'PowerShell', code, note = '', isDark }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (_) {}
  };
  return (
    <div className={`rounded-lg border overflow-hidden ${isDark ? 'bg-[#0B0F17] border-white/12' : 'bg-[#0F172A] border-slate-800'} text-slate-100`}>
      <div className="px-3 py-1.5 bg-white/[0.04] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-[11px] font-bold text-slate-200 truncate">{title}</span>
          {badge && (
            <span className="px-1.5 py-[1px] rounded bg-emerald-500/20 text-emerald-300 text-[9.5px] font-mono font-bold shrink-0">
              {badge}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className={`px-2 py-0.5 rounded text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
            copied ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-slate-200'
          }`}
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? '복사됨' : '복사'}</span>
        </button>
      </div>
      <pre className="p-3 text-[11px] sm:text-[11.5px] font-mono leading-relaxed overflow-x-auto text-emerald-200 whitespace-pre select-text">
        {code}
      </pre>
      {note && (
        <div className="px-3 py-1.5 border-t border-white/10 text-[10.5px] text-slate-400">
          {note}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 1-B. 해성교회 무료 API 통합 설정 · 테스트 · 전체 페이지 자동 매핑 허브
//      - Gemini 무료 API 키 -> localStorage('haesung_jubo_gemini_key_v1') 자동 매핑
//      - Supabase 무료 클라우드 -> localStorage('haesung_supabase_config_v1') 자동 매핑
// =====================================================================
const HS_GEMINI_KEY = 'haesung_jubo_gemini_key_v1';
const HS_SUPABASE_KEY = 'haesung_supabase_config_v1';
const HS_SYNC_EVENT = 'haesung:attendance-updated';

function readLiveHaesungStatus() {
  const safeParse = (k, fb) => {
    try {
      const r = localStorage.getItem(k);
      return r ? JSON.parse(r) : fb;
    } catch (_) {
      return fb;
    }
  };
  const att = safeParse('haesung_kindergarten_attendance_v2', null);
  const bdays = safeParse('haesung_shared_birthdays_v1', []);
  const master = safeParse('haesung_jubo_annual_master_v1', {});
  const snaps = safeParse('haesung_jubo_weekly_snapshots_v1', {});
  const sb = safeParse(HS_SUPABASE_KEY, null);
  let gem = '';
  try {
    gem = (localStorage.getItem(HS_GEMINI_KEY) || '').trim();
  } catch (_) {}
  return {
    hasGemini: Boolean(gem),
    hasSupabase: Boolean(sb?.url && sb?.anonKey),
    studentCount: Array.isArray(att?.students) ? att.students.length : 0,
    teacherCount: Array.isArray(att?.teachers) ? att.teachers.length : 0,
    birthdayCount: Array.isArray(bdays) ? bdays.filter((b) => b?.birthday).length : 0,
    annualWeeks: Object.keys(master || {}).length,
    snapshotCount: Object.keys(snaps || {}).length
  };
}

function FreeApiAutoMapHub({ isDark, ui, onStatusRefresh, navigateToScreen }) {
  const [geminiKey, setGeminiKey] = useState(() => {
    try {
      return localStorage.getItem(HS_GEMINI_KEY) || '';
    } catch (_) {
      return '';
    }
  });
  const [showGemKey, setShowGemKey] = useState(false);
  const [gemState, setGemState] = useState({ status: 'idle', msg: '' });

  const [sbUrl, setSbUrl] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem(HS_SUPABASE_KEY) || 'null');
      return s?.url || '';
    } catch (_) {
      return '';
    }
  });
  const [sbAnon, setSbAnon] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem(HS_SUPABASE_KEY) || 'null');
      return s?.anonKey || '';
    } catch (_) {
      return '';
    }
  });
  const [showSbKey, setShowSbKey] = useState(false);
  const [sbState, setSbState] = useState({ status: 'idle', msg: '' });
  const [liveStats, setLiveStats] = useState(readLiveHaesungStatus);

  const broadcastAll = useCallback(() => {
    setLiveStats(readLiveHaesungStatus());
    if (typeof onStatusRefresh === 'function') onStatusRefresh();
    try {
      window.dispatchEvent(new CustomEvent(HS_SYNC_EVENT, { detail: { source: 'guidebook-api' } }));
    } catch (_) {}
  }, [onStatusRefresh]);

  const handleSaveGemini = (clear = false) => {
    const clean = clear ? '' : geminiKey.trim();
    try {
      if (clean) localStorage.setItem(HS_GEMINI_KEY, clean);
      else localStorage.removeItem(HS_GEMINI_KEY);
    } catch (_) {}
    if (clear) setGeminiKey('');
    setGemState({
      status: clean ? 'saved' : 'idle',
      msg: clean ? '저장 완료 — 주보 스튜디오 · 해성포탈 6대 AI 기능에 자동 매핑되었습니다.' : 'API 키가 해제되었습니다. (0원 로컬 모드로 동작)'
    });
    broadcastAll();
  };

  const handleTestGemini = async () => {
    const clean = geminiKey.trim();
    if (!clean) {
      setGemState({ status: 'err', msg: '먼저 Google AI Studio에서 발급한 무료 키(AIza...)를 붙여넣어 주세요.' });
      return;
    }
    handleSaveGemini(false);
    setGemState({ status: 'busy', msg: 'Gemini 무료 API 서버 연결 확인 중...' });
    try {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(clean)}`);
      if (!resp.ok) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson?.error?.message || `HTTP ${resp.status} 키 인증 실패`);
      }
      setGemState({ status: 'ok', msg: '연결 성공! 주보 사진 OCR · 30초 STT · 나노바나나 AI 작화 전체 자동 활성화됨' });
      broadcastAll();
    } catch (err) {
      setGemState({ status: 'err', msg: `연결 오류: ${err.message}` });
    }
  };

  const handleSaveSupabase = (clear = false) => {
    const cleanUrl = clear ? '' : sbUrl.trim().replace(/\/+$/, '');
    const cleanAnon = clear ? '' : sbAnon.trim();
    try {
      if (cleanUrl && cleanAnon) {
        localStorage.setItem(HS_SUPABASE_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanAnon }));
      } else {
        localStorage.removeItem(HS_SUPABASE_KEY);
      }
    } catch (_) {}
    if (clear) {
      setSbUrl('');
      setSbAnon('');
    }
    setSbState({
      status: cleanUrl && cleanAnon ? 'saved' : 'idle',
      msg:
        cleanUrl && cleanAnon
          ? '저장 완료 — 주보 완전자동화 다중 기기 동기화에 자동 매핑되었습니다.'
          : '클라우드 연동 해제됨 (로컬 오프라인 모드로 안전 작동)'
    });
    broadcastAll();
  };

  const handleTestSupabase = async () => {
    const cleanUrl = sbUrl.trim().replace(/\/+$/, '');
    const cleanAnon = sbAnon.trim();
    if (!cleanUrl || !cleanAnon) {
      setSbState({ status: 'err', msg: 'Supabase Project URL과 Anon Public Key를 모두 입력해 주세요.' });
      return;
    }
    handleSaveSupabase(false);
    setSbState({ status: 'busy', msg: 'Supabase 주보 테이블 연결 테스트 중...' });
    try {
      const resp = await fetch(`${cleanUrl}/rest/v1/haesung_weekly_bulletins?select=sunday_date&limit=1`, {
        headers: { apikey: cleanAnon, Authorization: `Bearer ${cleanAnon}` }
      });
      if (!resp.ok) {
        throw new Error(
          resp.status === 404
            ? '테이블 미생성 — Supabase SQL Editor에서 haesung_supabase_schema.sql을 1회 실행하세요.'
            : `HTTP ${resp.status} 인증 오류 (URL 또는 Anon Key 확인)`
        );
      }
      setSbState({ status: 'ok', msg: '클라우드 연결 성공! PC·모바일·인쇄PC 실시간 동기화 준비 완료' });
      broadcastAll();
    } catch (err) {
      setSbState({ status: 'err', msg: err.message });
    }
  };

  const inputCls = isDark
    ? 'w-full px-3 py-2 rounded-lg text-[12px] font-mono bg-[#0C1018] border border-white/15 text-white placeholder:text-slate-500 outline-none focus:border-emerald-400'
    : 'w-full px-3 py-2 rounded-lg text-[12px] font-mono bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#2F5233]';

  return (
    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${ui.pillActive}`}>
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <div className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>ZERO-COST API AUTO-MAPPING CENTER</div>
            <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
              무료 API 1회 등록 → 해성교회 전 페이지 자동 매핑 센터
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLiveStats(readLiveHaesungStatus())}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer ${ui.ghostBtn}`}
        >
          <RefreshCw className="w-3 h-3" /> 상태 새로고침
        </button>
      </div>

      {/* 실시간 로컬 데이터 & API 연동 상태 레이더 */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center">
        {[
          { label: 'Gemini 무료 API', val: liveStats.hasGemini ? '연동됨' : '미설정', ok: liveStats.hasGemini },
          { label: 'Supabase 클라우드', val: liveStats.hasSupabase ? '연동됨' : '로컬모드', ok: liveStats.hasSupabase },
          { label: '52주 연간마스터', val: `${liveStats.annualWeeks}주`, ok: liveStats.annualWeeks > 0 },
          { label: '출석부 원아·교사', val: `${liveStats.studentCount}/${liveStats.teacherCount}`, ok: liveStats.studentCount > 0 },
          { label: '주보 생일 연동', val: `${liveStats.birthdayCount}명`, ok: liveStats.birthdayCount > 0 },
          { label: '발행 주보 기록', val: `${liveStats.snapshotCount}건`, ok: liveStats.snapshotCount > 0 }
        ].map((st) => (
          <div key={st.label} className={`p-2.5 rounded-lg border ${ui.subCard}`}>
            <div className={`text-[10px] font-bold truncate ${ui.textMuted}`}>{st.label}</div>
            <div className={`text-[12.5px] font-mono font-black mt-0.5 ${st.ok ? 'text-[#2F5233] dark:text-emerald-400' : ui.textSub}`}>
              {st.val}
            </div>
          </div>
        ))}
      </div>

      {/* 2단 무료 API 설정 카드: 좌 Gemini / 우 Supabase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* 1. Google Gemini 무료 API 키 */}
        <div className={`p-4 rounded-xl border ${ui.subCard} space-y-3`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#2F5233] dark:text-emerald-400" />
                <span className="text-[13px] font-black">1. Google Gemini 무료 API 키 (추천)</span>
              </div>
              <p className={`text-[11px] mt-0.5 ${ui.textSub}`}>
                저장 키: <code>haesung_jubo_gemini_key_v1</code> · 입력 즉시 전 페이지 공유
              </p>
            </div>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 shrink-0 ${ui.card}`}
            >
              무료 발급 <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <ol className={`text-[11.5px] space-y-1 pl-4 list-decimal ${ui.textSub}`}>
            <li>위 <b>[무료 발급]</b> 클릭 → 구글 계정 로그인 (신용카드 등록 불필요)</li>
            <li><b>[Create API key]</b> 클릭 후 <code>AIza...</code> 로 시작하는 키 복사</li>
            <li>아래 입력창에 붙여넣고 <b>[저장 · 테스트]</b> 클릭 → 끝!</li>
          </ol>

          <div className="relative">
            <input
              type={showGemKey ? 'text' : 'password'}
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy... 무료 Gemini API 키 붙여넣기"
              className={`${inputCls} pr-9`}
            />
            <button
              type="button"
              onClick={() => setShowGemKey((v) => !v)}
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer ${ui.textMuted}`}
              aria-label="키 표시 전환"
            >
              {showGemKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={gemState.status === 'busy'}
              onClick={handleTestGemini}
              className={`flex-1 py-2 px-3 rounded-lg text-[11.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.accentBtn}`}
            >
              {gemState.status === 'busy' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              저장 · 연결 테스트 &amp; 자동 매핑
            </button>
            {geminiKey && (
              <button
                type="button"
                onClick={() => handleSaveGemini(true)}
                className={`py-2 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}
              >
                해제
              </button>
            )}
          </div>

          {gemState.msg && (
            <div
              className={`p-2.5 rounded-lg text-[11.5px] font-bold flex items-start gap-1.5 border ${
                gemState.status === 'ok' || gemState.status === 'saved'
                  ? isDark
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : gemState.status === 'err'
                  ? isDark
                    ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                  : ui.card
              }`}
            >
              {gemState.status === 'err' ? <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
              <span>{gemState.msg}</span>
            </div>
          )}

          {/* 자동 매핑되는 6개 기능 표시 */}
          <div className="flex flex-wrap gap-1 pt-0.5">
            {[
              '주보 공과사진 OCR',
              '주보 30초 STT JSON 파싱',
              '나노바나나 표지·색칠·소품',
              '교사 회의 m4a 음성 STT',
              '유튜브 공과 자동 분석',
              '행사 공지·계획서 AI 파싱'
            ].map((feat) => (
              <span
                key={feat}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                  liveStats.hasGemini ? ui.pillActive : ui.card + ' ' + ui.textMuted
                }`}
              >
                {liveStats.hasGemini ? '✓ ' : '· '}{feat}
              </span>
            ))}
          </div>
        </div>

        {/* 2. Supabase 클라우드 DB (src/lib/supabase.js 기본 연동 완료) */}
        <div className={`p-4 rounded-xl border ${ui.subCard} flex flex-col justify-between gap-3`}>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Database className="w-4 h-4 text-[#2F5233] dark:text-emerald-400" />
                <span className="text-[13px] font-black">2. Supabase 클라우드 동기화</span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-black border ${ui.pillActive}`}>
                기본 자동 연동됨
              </span>
            </div>
            <p className={`text-[12px] leading-relaxed ${ui.textSub}`}>
              앱에 이미 연결된 <code>src/lib/supabase.js</code> 클라이언트를 통해 별도 키 입력 없이 주보 스냅샷·52주 연간 마스터·출석부·목장 나눔이 자동으로 동기화됩니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {['52주 연간 마스터', '주일 스냅샷 아카이브', '원아·생일 동기화', 'STT 오버라이드 로그'].map((item) => (
              <span key={item} className={`px-2 py-0.5 rounded text-[10px] font-bold border ${ui.pillActive}`}>
                ✓ {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 무료 모드 vs 무료 API 연동 비교 띠 */}
      <div className={`p-3 rounded-lg border ${ui.subCard} grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11.5px]`}>
        <div>
          <span className="font-black text-[#2F5233] dark:text-emerald-400">API 키 없이 0원 기본 동작 기능</span>
          <p className={`mt-0.5 ${ui.textSub}`}>
            52주 CSV 적재 · 출석부 생일/결석 실시간 연동 · 브라우저 마이크 실시간 STT + 로컬 NLP 패치 · 15종 활동지 · 정식 ISO QR · A4 300DPI 인쇄 · 로컬 백업
          </p>
        </div>
        <div className="flex flex-col justify-between gap-1.5">
          <div>
            <span className="font-black">무료 API 등록 시 추가 활성화</span>
            <p className={`mt-0.5 ${ui.textSub}`}>
              공과 사진 자동 인식 · 아이폰 m4a 음성파일 STT · 나노바나나 AI 동화/클레이 일러스트 · Supabase 다중 기기 실시간 동기화
            </p>
          </div>
          {typeof navigateToScreen === 'function' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => navigateToScreen('juboStudio')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${ui.card}`}
              >
                주보 스튜디오에서 확인 →
              </button>
              <button
                type="button"
                onClick={() => navigateToScreen('haesungPlatform')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${ui.card}`}
              >
                해성유치부 포탈 열기 →
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// =====================================================================
// 1-C. 시청각 자료 1: 주보 완전 자동화 4계층 파이프라인 인터랙티브 SVG 시뮬레이터
// =====================================================================
const JUBO_AUTO_LAYERS = [
  {
    id: 'l1',
    badge: 'LAYER 1 · 연 1회 적재',
    short: '52주 연간 마스터',
    title: '1계층. 52주 연간 마스터 CSV 적재 (변하지 않는 영구 원본)',
    storageKey: 'haesung_jubo_annual_master_v1 / haesung_annual_rosters',
    desc: '매년 초 [52주 양식 받기]로 받은 엑셀에 1년치 주일 당번(사회·찬양·기도·헌금·청소·2부)과 하나바이블 설교·본문·암송·주제곡을 채워 1회만 올립니다. 이후 주일 날짜만 고르면 해당 주차의 기본 뼈대가 0.1초 만에 채워집니다.',
    exampleTitle: '실제 동작 예시 (주일 날짜 선택 → 자동 조립)',
    exampleBefore: '2026-12-13 행: 사회=정신동 / 기도=이승희 / 헌금=신동이 / 제목="내 생명의 주인은 하나님이에요!"',
    exampleAfter: '주보 1면 설교 배너 + 2면 1부/2부 예배 순서 13개 항목 + 4면 당번표 자동 채움',
    tts: '1계층 52주 연간 마스터입니다. 연 초에 엑셀 양식으로 1년치 당번과 공과 제목을 한 번만 올려두면, 매주 일요일 날짜만 골라도 예배 순서와 설교 제목이 자동으로 완성됩니다.'
  },
  {
    id: 'l2',
    badge: 'LAYER 2 · 실시간 동기화',
    short: '출석부 생일·결석',
    title: '2계층. 유치부 출석부 생일자 & 교사 결석 충돌 실시간 감지',
    storageKey: 'haesung_kindergarten_attendance_v2 · haesung_shared_birthdays_v1',
    desc: '유치부 출석부(또는 모바일 현장뷰)에 원아 생일을 등록하면 해당 월 생일자가 날짜(12.14)까지 주보 생일 축복 엽서에 자동 매핑됩니다. 특히 대표기도·찬양 담당 선생님이 출석부에서 결석 처리되면 빨간 경보와 1클릭 대타 드롭다운을 즉시 띄워 인쇄 실수를 막아줍니다.',
    exampleTitle: '실제 동작 예시 (생일 인원수 적응형 + 결석 경보)',
    exampleBefore: '출석부: 12월 생일 강선우(12.14) · 교사 이승희(12/13 결석 체크)',
    exampleAfter: '4면 생일 엽서 "1명 스포트라이트 캘리그라피형" 자동 배치 + 기도 대타 경보 팝업',
    tts: '2계층 출석부 실시간 연동입니다. 출석부에 입력한 원아 생일이 주보 생일 엽서에 날짜까지 자동 반영되며, 당번 선생님이 결석으로 체크되면 대타 선택 경보를 자동으로 띄워줍니다.'
  },
  {
    id: 'l3',
    badge: 'LAYER 3 · 매주 30초 음성',
    short: '30초 음성(STT) 패치',
    title: '3계층. 30초 음성(STT) 주간 오버라이드 (연간 마스터 무손상)',
    storageKey: 'haesung_stt_logs · Merge Rule: 수동 > 주간 STT > 출석부 > 연간 마스터',
    desc: '금요일이나 토요일에 갑작스러운 공지·대타 변경·부모님 편지가 생기면 칸을 일일이 찾지 말고 마이크 버튼을 눌러 30초만 말하세요. 무료 Web Speech(또는 아이폰 음성파일)로 텍스트화한 뒤 JSON 패치로 분해해 이번 주차에만 덧씌우고, 연간 마스터 원본은 깨끗하게 보존합니다.',
    exampleTitle: '실제 음성 지시 → JSON 패치 자동 분해 예시',
    exampleBefore: '"이번 주 토요일 10시 성탄 리허설 공지 4번에 넣고, 기도 담당 김혜영 선생님으로 바꾸고, 부모님 편지는 감사 주제로 써줘"',
    exampleAfter: 'news[3] 반영 · prayerPerson="김혜영 선생님" 오버라이드 · parentLetter 3문장 자동 작성',
    tts: '3계층 30초 음성 오버라이드입니다. 갑작스러운 공지나 대타 변경을 말로만 하면 인공지능 또는 내장 파서가 항목별로 자동 분해해 이번 주 주보에만 안전하게 덮어씌웁니다.'
  },
  {
    id: 'l4',
    badge: 'LAYER 4 · 1클릭 발행',
    short: '확정 발행·인쇄·카톡',
    title: '4계층. 발행 준비도 레이더 · 스냅샷 확정 · A4 300DPI & 카톡 패키지',
    storageKey: 'haesung_jubo_weekly_snapshots_v1 / haesung_weekly_bulletins',
    desc: '8대 항목 발행 준비도(%)가 100%인지 확인하고 [주보 확정 발행]을 누르면 주일 날짜별 영구 스냅샷이 저장(Supabase 클라우드 동기화 포함)됩니다. 동시에 학부모 카톡 주간 안내문 + 유튜브 QR 링크까지 1클릭 복사되며, A4 가로 양면 300DPI로 인쇄합니다.',
    exampleTitle: '실제 발행 산출물 4종 동시 완성',
    exampleBefore: '발행 준비도 8/8 (100%) 확인 → [주보 확정 발행] 클릭',
    exampleAfter: '① A4 300DPI 양면 PDF ② 학부모 카톡 안내 복사 ③ 주일 스냅샷 아카이브 ④ 클라우드 동기화',
    tts: '4계층 확정 발행입니다. 발행 준비도 체크 후 버튼 한 번으로 주간 스냅샷 저장, 클라우드 동기화, 학부모 카카오톡 안내문 복사, 300디피아이 양면 인쇄까지 한 번에 끝납니다.'
  }
];

function JuboAutomationVisual({ isDark, ui, onSpeak }) {
  const [activeLayer, setActiveLayer] = useState('l1');
  const [bdayPreviewCount, setBdayPreviewCount] = useState(1);
  const cur = JUBO_AUTO_LAYERS.find((l) => l.id === activeLayer) || JUBO_AUTO_LAYERS[0];

  const boxFill = (id) =>
    activeLayer === id
      ? isDark
        ? '#14532D'
        : '#2F5233'
      : isDark
      ? '#1A2232'
      : '#FFFFFF';
  const boxStroke = (id) =>
    activeLayer === id
      ? isDark
        ? '#34D399'
        : '#1E3A18'
      : isDark
      ? '#334155'
      : '#CBD5E1';
  const textFill = (id) =>
    activeLayer === id ? '#FFFFFF' : isDark ? '#E2E8F0' : '#1E293B';
  const subFill = (id) =>
    activeLayer === id ? '#D1FAE5' : isDark ? '#94A3B8' : '#64748B';

  return (
    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
        <div>
          <span className={`text-[10.5px] font-mono font-bold uppercase block ${ui.textMuted}`}>
            AUDIO-VISUAL DIAGRAM · 4-LAYER ZERO-TOUCH PIPELINE
          </span>
          <h3 className={`font-black ${ui.titleSize} ${ui.textMain} mt-0.5`}>
            주보 완전 자동화 시청각 흐름도 (각 단계를 클릭해 확인하세요)
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onSpeak(cur.tts)}
          className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold border inline-flex items-center gap-1.5 cursor-pointer ${ui.pillActive}`}
        >
          <Volume2 className="w-3.5 h-3.5" /> 이 단계 음성 해설 듣기
        </button>
      </div>

      {/* 인터랙티브 SVG 아키텍처 다이어그램 */}
      <div className={`p-3 rounded-xl border overflow-x-auto ${isDark ? 'bg-[#0C1018] border-white/10' : 'bg-[#F8FAFC] border-slate-200'}`}>
        <svg viewBox="0 0 760 230" className="w-full min-w-[580px] h-auto block select-none">
          <defs>
            <marker id="hsArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#34D399' : '#2F5233'} />
            </marker>
            <marker id="hsArrowMuted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#475569' : '#94A3B8'} />
            </marker>
          </defs>

          {/* 연결 화살표: L1/L2/L3 -> 중앙 병합 엔진 -> L4 발행 */}
          <path d="M 215 44 C 255 44, 255 115, 295 115" fill="none" stroke={activeLayer === 'l1' ? (isDark ? '#34D399' : '#2F5233') : (isDark ? '#334155' : '#CBD5E1')} strokeWidth={activeLayer === 'l1' ? 3 : 1.8} markerEnd={activeLayer === 'l1' ? 'url(#hsArrow)' : 'url(#hsArrowMuted)'} />
          <path d="M 215 115 L 295 115" fill="none" stroke={activeLayer === 'l2' ? (isDark ? '#34D399' : '#2F5233') : (isDark ? '#334155' : '#CBD5E1')} strokeWidth={activeLayer === 'l2' ? 3 : 1.8} markerEnd={activeLayer === 'l2' ? 'url(#hsArrow)' : 'url(#hsArrowMuted)'} />
          <path d="M 215 186 C 255 186, 255 115, 295 115" fill="none" stroke={activeLayer === 'l3' ? (isDark ? '#34D399' : '#2F5233') : (isDark ? '#334155' : '#CBD5E1')} strokeWidth={activeLayer === 'l3' ? 3 : 1.8} markerEnd={activeLayer === 'l3' ? 'url(#hsArrow)' : 'url(#hsArrowMuted)'} />
          <path d="M 485 115 L 545 115" fill="none" stroke={activeLayer === 'l4' ? (isDark ? '#34D399' : '#2F5233') : (isDark ? '#475569' : '#64748B')} strokeWidth={activeLayer === 'l4' ? 3.2 : 2} markerEnd="url(#hsArrow)" />

          {/* Layer 1 박스 */}
          <g onClick={() => setActiveLayer('l1')} className="cursor-pointer">
            <rect x="14" y="16" width="200" height="56" rx="12" fill={boxFill('l1')} stroke={boxStroke('l1')} strokeWidth="1.8" />
            <text x="28" y="38" fontSize="11.5" fontWeight="900" fill={textFill('l1')}>1. 52주 연간 마스터 CSV</text>
            <text x="28" y="56" fontSize="9.8" fontWeight="600" fill={subFill('l1')}>당번표 · 공과 · 암송 (연 1회)</text>
          </g>

          {/* Layer 2 박스 */}
          <g onClick={() => setActiveLayer('l2')} className="cursor-pointer">
            <rect x="14" y="87" width="200" height="56" rx="12" fill={boxFill('l2')} stroke={boxStroke('l2')} strokeWidth="1.8" />
            <text x="28" y="109" fontSize="11.5" fontWeight="900" fill={textFill('l2')}>2. 출석부 실시간 Sync</text>
            <text x="28" y="127" fontSize="9.8" fontWeight="600" fill={subFill('l2')}>이달 생일 날짜 · 교사 결석 경보</text>
          </g>

          {/* Layer 3 박스 */}
          <g onClick={() => setActiveLayer('l3')} className="cursor-pointer">
            <rect x="14" y="158" width="200" height="56" rx="12" fill={boxFill('l3')} stroke={boxStroke('l3')} strokeWidth="1.8" />
            <text x="28" y="180" fontSize="11.5" fontWeight="900" fill={textFill('l3')}>3. 30초 음성(STT) 패치</text>
            <text x="28" y="198" fontSize="9.8" fontWeight="600" fill={subFill('l3')}>공지·대타·편지 JSON 오버라이드</text>
          </g>

          {/* 중앙 병합 엔진 */}
          <rect x="298" y="54" width="186" height="122" rx="14" fill={isDark ? '#141B29' : '#EEF5EE'} stroke={isDark ? '#34D399' : '#2F5233'} strokeWidth="2" strokeDasharray="5 3" />
          <text x="391" y="82" textAnchor="middle" fontSize="12" fontWeight="900" fill={isDark ? '#34D399' : '#1E3A18'}>무손상 자동 병합 엔진</text>
          <text x="391" y="103" textAnchor="middle" fontSize="10" fontWeight="700" fill={isDark ? '#E2E8F0' : '#334155'}>병합 우선순위 (충돌 ZERO)</text>
          <rect x="314" y="114" width="154" height="22" rx="6" fill={isDark ? '#1E293B' : '#FFFFFF'} />
          <text x="391" y="129" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={isDark ? '#F8FAFC' : '#0F172A'}>수동수정 &gt; STT &gt; 출석 &gt; 마스터</text>
          <text x="391" y="156" textAnchor="middle" fontSize="9.5" fontWeight="600" fill={isDark ? '#94A3B8' : '#475569'}>연간 원본 미훼손 · 8항목 준비도 체크</text>

          {/* Layer 4 확정 발행 */}
          <g onClick={() => setActiveLayer('l4')} className="cursor-pointer">
            <rect x="548" y="34" width="198" height="162" rx="14" fill={boxFill('l4')} stroke={boxStroke('l4')} strokeWidth="2" />
            <text x="564" y="60" fontSize="12" fontWeight="900" fill={textFill('l4')}>4. 1-Click 확정 발행</text>
            <text x="564" y="86" fontSize="10" fontWeight="700" fill={subFill('l4')}>• A4 가로 300DPI 양면 PDF</text>
            <text x="564" y="108" fontSize="10" fontWeight="700" fill={subFill('l4')}>• 학부모 카톡 안내 + QR 복사</text>
            <text x="564" y="130" fontSize="10" fontWeight="700" fill={subFill('l4')}>• 6종 스킨 + 15종 활동지</text>
            <text x="564" y="152" fontSize="10" fontWeight="700" fill={subFill('l4')}>• 주일 스냅샷 아카이브 복원</text>
            <text x="564" y="174" fontSize="10" fontWeight="700" fill={subFill('l4')}>• Supabase 다중 기기 동기화</text>
          </g>
        </svg>
      </div>

      {/* 단계 전환 버튼 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {JUBO_AUTO_LAYERS.map((ly) => (
          <button
            key={ly.id}
            type="button"
            onClick={() => setActiveLayer(ly.id)}
            className={`px-2.5 py-2 rounded-lg border text-left cursor-pointer transition-all ${
              activeLayer === ly.id ? ui.pillActive : ui.ghostBtn
            }`}
          >
            <div className="text-[9.5px] font-mono font-bold opacity-75">{ly.badge}</div>
            <div className="text-[12px] font-black mt-0.5 truncate">{ly.short}</div>
          </button>
        ))}
      </div>

      {/* 선택된 단계의 상세 해설 + Before/After 실전 예시 */}
      <div className={`p-4 rounded-xl border ${ui.subCard} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[13.5px] font-black">{cur.title}</div>
          <code className={`px-2 py-0.5 rounded text-[10px] border ${ui.card}`}>{cur.storageKey}</code>
        </div>
        <p className={ui.subSize}>{cur.desc}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-[11.5px]">
          <div className={`p-3 rounded-lg border ${ui.card}`}>
            <div className={`text-[10px] font-mono font-bold mb-1 ${ui.textMuted}`}>INPUT · 입력 데이터</div>
            <div className="font-semibold leading-relaxed">{cur.exampleBefore}</div>
          </div>
          <div className={`p-3 rounded-lg border ${ui.card}`}>
            <div className="text-[10px] font-mono font-bold mb-1 text-[#2F5233] dark:text-emerald-400">OUTPUT · 주보 자동 반영 결과</div>
            <div className="font-bold leading-relaxed">{cur.exampleAfter}</div>
          </div>
        </div>
      </div>

      {/* 시청각 부록: 생일 축복 엽서 인원수 적응형 레이아웃 시뮬레이터 */}
      <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-2.5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Cake className="w-4 h-4 text-rose-500" />
            <span className="text-[12.5px] font-black">생일자 칸 인원수 적응형 그림책 엽서 미리보기 (탈-AI · 탈-이모지)</span>
          </div>
          <div className="inline-flex rounded-lg border p-0.5 gap-0.5 bg-white dark:bg-[#0E131D] border-slate-200 dark:border-white/10">
            {[
              { n: 1, label: '1명 (엽서형)' },
              { n: 3, label: '2~3명 (티켓형)' },
              { n: 6, label: '4명+ (2열 명단)' }
            ].map((opt) => (
              <button
                key={opt.n}
                type="button"
                onClick={() => setBdayPreviewCount(opt.n)}
                className={`px-2 py-1 rounded text-[10.5px] font-bold cursor-pointer ${
                  bdayPreviewCount === opt.n ? ui.accentBtn : ui.textSub
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-xl border border-dashed text-center space-y-1.5" style={{ background: isDark ? '#1A1713' : '#FFFBF2', borderColor: '#DFC89B' }}>
          <div className="text-[10px] font-bold tracking-widest opacity-70">12월의 주인공</div>
          <div className="text-[15px] font-black" style={{ color: '#D95D4F', fontFamily: 'Georgia, serif' }}>생일 축하해요!</div>
          {bdayPreviewCount === 1 && (
            <div className="flex items-center justify-center gap-1.5 py-1">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border bg-white text-[#D95D4F] border-[#DFC89B]">12.14</span>
              <span className="text-[18px] font-black" style={{ fontFamily: 'Georgia, serif' }}>강선우</span>
              <span className="text-[11px] font-bold opacity-70">어린이</span>
            </div>
          )}
          {bdayPreviewCount === 3 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 py-1">
              {['12.04 강선우', '12.14 김하은', '12.22 이도윤'].map((t) => (
                <span key={t} className="px-2.5 py-1 rounded-lg bg-white text-slate-900 border border-[#E4D2AF] text-[11.5px] font-black">{t}</span>
              ))}
            </div>
          )}
          {bdayPreviewCount === 6 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-w-[420px] mx-auto py-1 text-[11px] font-bold">
              {['강선우 12.04', '김하은 12.14', '이도윤 12.18', '박서준 12.21', '최지아 12.25', '정시우 12.29'].map((t) => (
                <div key={t} className="px-2 py-0.5 rounded bg-white/80 text-slate-800 border border-[#E8D9BC]">{t}</div>
              ))}
            </div>
          )}
          <div className="text-[10.5px] opacity-70">좌하단 수채화 케이크 · 우하단 풍선/하트 · 상단 종이 가랜드 코너 프레이밍 자동 적용</div>
        </div>
      </div>
    </section>
  );
}

// =====================================================================
// 1-D. 시청각 자료 2: 해성교회 7대 페이지 통합 로직 & 데이터 버스 다이어그램
// =====================================================================
const HAESUNG_MODULES = [
  {
    id: 'portal',
    screen: 'haesungPlatform',
    title: '해성유치부 포탈',
    short: '통합 관제 허브',
    when: '토요일 저녁 최종 점검 · 주일 아침',
    handoverTip: '부서 전체 상황을 한눈에 보는 상황판입니다. 당번 결석이나 누락된 준비 항목을 빨간 경보로 먼저 알려주니 토요일 밤에 딱 한 번만 열어보세요.',
    logic: '출석부·주보·공과·행사·달란트 전체 데이터를 실시간 집계(computeLiveTelemetry)하여 주일 준비 5단계 파이프라인과 능동 리스크 경보를 한눈에 관제합니다.',
    reads: 'att_v2 · jubo_v1 · platform_v4',
    writes: '전역 검색 · 백업 JSON · Sync 브로드캐스트'
  },
  {
    id: 'jubo',
    screen: 'juboStudio',
    title: '주보 스튜디오',
    short: '4계층 자동 주보',
    when: '금~토요일 (매주 5분 완성)',
    handoverTip: '일요일 날짜만 고르면 52주 마스터와 출석부 생일·결석이 자동 조립됩니다. 급한 공지나 대타만 30초 음성(STT)으로 말하고 [양면 인쇄 / PDF]를 누르세요.',
    logic: '52주 연간 마스터 + 출석부 생일/결석 + 30초 STT 오버라이드를 무손상 병합해 6종 스킨(기존+A~E안), 15종 활동지, 정식 ISO QR, A4 300DPI 양면 인쇄까지 생성합니다.',
    reads: 'annual_master · att_v2 · shared_birthdays · gemini_key',
    writes: 'jubo_v1 · modular_v1 · weekly_snapshots · Supabase'
  },
  {
    id: 'invite',
    screen: 'christmasInvite',
    title: '모바일 초청장 OS',
    short: '전 부서 움직이는 초청장',
    when: '성탄 · 절기 · 친구초청 주일 1~2주 전',
    handoverTip: '원클릭 추천 모드 6종이나 영상 1개(원-비디오)로 3분 만에 움직이는 초청장을 만들고, 링크를 카톡에 뿌리거나 주보 QR에 연결하세요.',
    logic: '원클릭 추천 모드 6종, 원-비디오, 상하 스크롤/좌우 릴스형, 실사급 멀티레이어 테두리 6종 + 커스텀 투명 PNG, 캔바·캡컷급 포토 6종, 11종 폰트와 iOS 다크모드를 지원합니다.',
    reads: '행사 일시·장소 · 클라우드/로컬 사진·영상 · 투명 PNG 프레임',
    writes: '모바일 초청장 공유 링크 · 주보 QR 연계 · PNG 캡쳐'
  },
  {
    id: 'attendance',
    screen: 'kindergartenAttendance',
    title: '유치부 출석부',
    short: 'PC + 모바일 현장뷰',
    when: '주일 오전 예배 현장 (3분)',
    handoverTip: 'KST 기준 이번 주 주일이 자동 선택됩니다. 새 친구 생일을 여기에 한 번만 등록해 두시면 주보 생일 엽서에 자동으로 반영됩니다.',
    logic: 'KST 로컬 기준 항상 이번 주 주일(월~일)을 자동 선택하며 1-Tap 출결, 결석사유, 헌금, 달란트 은행을 관리합니다. 원아 생일을 등록하면 주보 스튜디오 생일 엽서에 즉시 동기화됩니다.',
    reads: 'att_v2 · shared_birthdays',
    writes: 'att_v2 · shared_birthdays · Sync 브로드캐스트'
  },
  {
    id: 'curriculum',
    screen: 'haesungCurriculum',
    title: '하나바이블 공과',
    short: '유튜브·공과 자동 매핑',
    when: '수~목요일 설교·공과 준비',
    handoverTip: '이번 주 과를 고르거나 유튜브 찬양 링크만 넣으면 단원·본문·암송·준비물이 정리되고, 버튼 1개로 주보 스튜디오에 바로 전송됩니다.',
    logic: '하나바이블 공식 카탈로그 매핑 및 유튜브 URL 파싱(oEmbed/AI)으로 단원·본문·암송·주제곡·준비물을 자동 정리하고 버튼 1개로 주보 스튜디오 설교·QR에 직결 전송합니다.',
    reads: 'hana6_presets · gemini_key',
    writes: 'jubo_v1 (설교·암송·찬양 QR 자동 주입)'
  },
  {
    id: 'comms',
    screen: 'haesungComms',
    title: '교사 음성·부모·큐알',
    short: '회의 STT · 카톡 · QR',
    when: '주일 오후 교사 회의 직후',
    handoverTip: '교사 회의 녹음(.m4a)을 올리면 카톡 공지·실행 할 일·주보 2줄 광고로 3단 자동 요약해 줍니다. 정식 ISO QR PNG 발급도 여기서 합니다.',
    logic: '교사 회의 실시간 마이크/음성파일(.m4a)을 한국어 교회 용어 교정 후 카톡 공지·실행 태스크·주보 2줄 광고로 3단 요약하고, ISO/IEC 18004 정식 QR 카드를 PNG로 발급합니다.',
    reads: 'att_v2 (실명 교정) · jubo_v1 · gemini_key',
    writes: '주보 소식란 직결 · 행사 Jira 이슈 자동 전송'
  },
  {
    id: 'art',
    screen: 'haesungArt',
    title: '시각자료·작화',
    short: 'AI 동화·클레이·색칠',
    when: '목~금요일 표지·활동지 그림 필요 시',
    handoverTip: '설교 주제만 넣으면 한국 동화 수채화·3D 클레이·색칠 라인아트가 생성되고, 버튼 1개로 주보 표지나 색칠공부 칸에 꽂힙니다.',
    logic: '설교 주제에 맞춰 한국 동화 수채화·3D 클레이·색칠 라인아트를 생성·갤러리 보관(IndexedDB)하고, 버튼 1개로 주보 표지(hero_art) 또는 속면 색칠(coloring_art) 슬롯에 꽂아줍니다.',
    reads: 'jubo_v1 · gemini_key',
    writes: 'IndexedDB(haesung_jubo_modular_art_db_v1)'
  },
  {
    id: 'ops',
    screen: 'haesungOps',
    title: '교사·달란트·행사',
    short: '칸반 드래그 · 협업 알림',
    when: '월간·절기 행사 & 달란트 시장 준비',
    handoverTip: '행사 카드를 드래그해 진행 단계를 옮기고 담당 선생님을 지정하면 인앱 알림과 카톡 공유로 협업이 이어집니다.',
    logic: '연간 행사를 4컬럼 드래그앤드롭 칸반(모바일 스와이프)으로 관리하고, 담당 선생님 배정 시 인앱 알림함·브라우저 푸시·카톡/문자 공유로 즉시 알람을 띄워 댓글로 협업합니다.',
    reads: 'att_v2 (교사/연락처) · platform_v4',
    writes: 'teacher_alerts · 행사 이슈/예산/협업 댓글'
  },
  {
    id: 'adminHub',
    screen: 'haesungAdminHub',
    title: '회의·보고·일정 허브',
    short: '회의록 · 결재 · 딥리서치',
    when: '월례회 · 제직회 보고 · 연간 일정 정리',
    handoverTip: '주보 스튜디오 상단 [회의·보고] 버튼으로도 바로 열립니다. 회의록 STT, 통합 사역 일정표, 공식 결재 보고선, 딥리서치를 한곳에서 관리합니다.',
    logic: '회의록 STT 자동 정리, 출석부·52주 연간마스터·주보와 연동되는 통합 사역 일정표, 공식 결재 보고선 및 딥리서치 스튜디오 v2를 제공합니다.',
    reads: 'att_v2 · annual_master · jubo_v1 · Supabase',
    writes: '공식 회의록 · 통합 일정표 · 결재 보고서 아카이브'
  }
];

function HaesungEcosystemVisual({ isDark, ui, navigateToScreen, onSpeak }) {
  const [selectedModId, setSelectedModId] = useState('jubo');
  const cur = HAESUNG_MODULES.find((m) => m.id === selectedModId) || HAESUNG_MODULES[0];

  return (
    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
        <div>
          <span className={`text-[10.5px] font-mono font-bold uppercase block ${ui.textMuted}`}>
            HAESUNG ECOSYSTEM · SINGLE SOURCE OF TRUTH (SSOT)
          </span>
          <h3 className={`font-black ${ui.titleSize} ${ui.textMain} mt-0.5`}>
            해성교회 9대 페이지  지도 &amp; 실시간 데이터 연동 구조
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onSpeak(`${cur.title} 안내입니다. ${cur.logic}`)}
          className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold border inline-flex items-center gap-1.5 cursor-pointer ${ui.pillActive}`}
        >
          <Volume2 className="w-3.5 h-3.5" /> 선택 모듈 음성 듣기
        </button>
      </div>

      {/* 상단: 9개 모듈 클릭형 노드 맵 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
        {HAESUNG_MODULES.map((m, idx) => {
          const isSel = selectedModId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedModId(m.id)}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                isSel
                  ? isDark
                    ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-xs'
                    : 'bg-[#2F5233] border-[#2F5233] text-white shadow-xs'
                  : ui.subCard + ' hover:border-slate-400 dark:hover:border-white/25'
              }`}
            >
              <div className={`text-[9.5px] font-mono font-bold ${isSel ? 'opacity-80' : ui.textMuted}`}>
                0{idx + 1}
              </div>
              <div className="text-[11.5px] font-black mt-0.5 leading-tight break-keep">{m.title}</div>
              <div className={`text-[10px] mt-0.5 truncate ${isSel ? 'opacity-85' : ui.textSub}`}>{m.short}</div>
            </button>
          );
        })}
      </div>

      {/* 중앙 SSOT 데이터 버스 시각화 바 */}
      <div className={`px-3.5 py-2.5 rounded-xl border border-dashed flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono ${isDark ? 'bg-[#0C1018] border-emerald-500/40 text-emerald-300' : 'bg-[#F2F7F2] border-[#2F5233]/40 text-[#1E3A18]'}`}>
        <span className="font-black">중앙 실시간 동기화 버스 (SSOT)</span>
        <span>localStorage (즉시 동기화) · IndexedDB (고화질 작화) · Supabase (다중 기기) · CustomEvent (실시간 반영)</span>
      </div>

      {/* 선택 모듈 상세 로직 카드 */}
      <div className={`p-4 rounded-xl border ${ui.subCard} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className={`text-[10.5px] font-mono font-bold ${ui.textMuted}`}>{cur.short}</span>
            <h4 className="text-[14.5px] font-black">{cur.title} — 내부 동작 로직</h4>
          </div>
          <button
            type="button"
            onClick={() => navigateToScreen(cur.screen)}
            className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.accentBtn}`}
          >
            <span>{cur.title} 바로 열기</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className={`p-3 rounded-lg border-l-[3px] text-[12px] leading-relaxed ${
          isDark ? 'bg-emerald-950/30 border-l-emerald-400 text-emerald-100' : 'bg-[#F2F7F2] border-l-[#2F5233] text-slate-800'
        }`}>
          <span className="font-black mr-1.5">[ 팁 · {cur.when}]</span>
          <span>{cur.handoverTip}</span>
        </div>
        <p className={ui.bodySize}>{cur.logic}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] font-mono">
          <div className={`p-2.5 rounded-lg border ${ui.card}`}>
            <span className={`block text-[10px] font-sans font-bold mb-0.5 ${ui.textMuted}`}>읽어오는 데이터 (Inbound)</span>
            <span className="font-bold break-all">{cur.reads}</span>
          </div>
          <div className={`p-2.5 rounded-lg border ${ui.card}`}>
            <span className={`block text-[10px] font-sans font-bold mb-0.5 text-[#2F5233] dark:text-emerald-400`}>내보내는 데이터 (Outbound)</span>
            <span className="font-bold break-all">{cur.writes}</span>
          </div>
        </div>
      </div>

      {/* 7대 페이지 전체 연동 요약표 */}
      <div className="overflow-x-auto">
        <table className={`w-full text-left border-collapse text-[12px] border ${ui.border}`}>
          <thead>
            <tr className={isDark ? 'bg-white/5' : 'bg-slate-50'}>
              <th className={`p-2.5 font-bold border-b border-r ${ui.border} whitespace-nowrap`}>페이지</th>
              <th className={`p-2.5 font-bold border-b border-r ${ui.border}`}>핵심 업무 로직</th>
              <th className={`p-2.5 font-bold border-b ${ui.border} whitespace-nowrap`}>자동 연동 대상</th>
            </tr>
          </thead>
          <tbody>
            {HAESUNG_MODULES.map((m) => (
              <tr
                key={m.id}
                onClick={() => setSelectedModId(m.id)}
                className={`border-b last:border-b-0 cursor-pointer ${ui.border} ${selectedModId === m.id ? (isDark ? 'bg-emerald-500/10' : 'bg-[#F2F7F2]') : ''}`}
              >
                <td className={`p-2.5 font-bold border-r whitespace-nowrap ${ui.border}`}>{m.title}</td>
                <td className={`p-2.5 border-r ${ui.border} ${ui.textSub}`}>{m.short} · {m.logic.slice(0, 62)}...</td>
                <td className={`p-2.5 font-mono text-[11px] ${ui.textSub}`}>{m.writes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 처음 맡은 선생님을 위한 요일별 주간 운영  루틴 */}
      <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-2.5`}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-[12.5px] font-black">처음 맡은 선생님을 위한 1주일 운영 루틴 (총 18분 컷)</span>
          <span className={`text-[10.5px] font-mono ${ui.textMuted}`}>WEEKLY HANDOVER TIMETABLE</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11.5px]">
          {[
            { day: '수~목요일 (5분)', pages: '하나바이블 공과 → 시각자료·작화', todo: '이번 주 공과 확인 후 버튼 1개로 주보 전송, 필요 시 표지/색칠 그림 1장 생성' },
            { day: '금~토요일 (5분)', pages: '주보 스튜디오 → 모바일 초청장', todo: '30초 음성(STT)으로 주간 공지·대타 반영 → 확정 발행 → A4 양면 인쇄 · 학부모 카톡 발송' },
            { day: '주일 오전 (3분)', pages: '유치부 출석부 (모바일 현장뷰)', todo: '원아 1-Tap 출결 체크 · 결석 사유 · 헌금 · 새 친구 생일 입력 (주보 자동 연동)' },
            { day: '주일 오후 (5분)', pages: '교사 음성·QR → 행사·회의 허브', todo: '교사 회의 녹음 3단 요약 → 다음 주 주보 소식·행사 칸반·회의록 아카이브 반영' }
          ].map((r) => (
            <div key={r.day} className={`p-3 rounded-lg border ${ui.card} space-y-1`}>
              <div className="font-mono text-[10.5px] font-black text-[#2F5233] dark:text-emerald-400">{r.day}</div>
              <div className="font-bold text-[12px]">{r.pages}</div>
              <p className={`text-[11px] leading-relaxed ${ui.textSub}`}>{r.todo}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function AppGuidebook({ isDarkMode, setActiveScreen }) {
  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark = typeof isDarkMode === 'boolean' ? isDarkMode : systemDark;

  const [activeTab, setActiveTab] = useState('haesungPortalGuide');
  const [demoPortalTab, setDemoPortalTab] = useState('overview');
  const [demoParentStep, setDemoParentStep] = useState('auto');
  const [demoLiveTab, setDemoLiveTab] = useState('setup');
  const [demoMusicTab, setDemoMusicTab] = useState('setup');
  const [demoLoungeTab, setDemoLoungeTab] = useState('chat');
  const [expandedGroups, setExpandedGroups] = useState({ haesung: true, featured: true, study: true, community: true });
  const [apiBadgeTick, setApiBadgeTick] = useState(0);
  const apiStatusSummary = useMemo(() => readLiveHaesungStatus(), [apiBadgeTick, activeTab]);
  const apiHubRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [quickCat, setQuickCat] = useState('전체');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  const [isLargeText, setIsLargeText] = useState(() => {
    try {
      return localStorage.getItem('gt_guide_large_text') === 'true';
    } catch {
      return false;
    }
  });

  const [isSpeaking, setIsSpeaking] = useState(false);

  const [completedMissions, setCompletedMissions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('gt_guide_missions_v3') || '{}');
    } catch {
      return {};
    }
  });

  // 인터랙티브 체험 위젯 상태
  const [demoJuboStep, setDemoJuboStep] = useState('step1');
  const [demoInviteStep, setDemoInviteStep] = useState('mode');
  const [demoDiaryPreviewTab, setDemoDiaryPreviewTab] = useState('daily');
  const [demoMindNode, setDemoMindNode] = useState('core');
  const [demoCaptureToast, setDemoCaptureToast] = useState(false);
  const [demoGramLiked, setDemoGramLiked] = useState(false);
  const [demoGramBookmarked, setDemoGramBookmarked] = useState(false);
  const [demoArcIdx, setDemoArcIdx] = useState(0);

  const searchInputRef = useRef(null);
  const mainScrollRef = useRef(null);

  // 앱 화면 이동 헬퍼 (setActiveScreen 미전달 시 Sidebar 이벤트 브릿지 자동 폴백)
  const navigateToScreen = useCallback(
    (screenId) => {
      if (!screenId) return;
      if (typeof setActiveScreen === 'function') {
        setActiveScreen(screenId);
      } else {
        window.dispatchEvent(new CustomEvent('app:navigate', { detail: { screen: screenId } }));
      }
    },
    [setActiveScreen]
  );

  // Ctrl+K / Cmd+K / '/' 단축키로 즉시 검색 포커스
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setShowQuickModal(false);
        setMobileTocOpen(false);
        if (searchQuery) setSearchQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchQuery]);

  const toggleLargeText = () => {
    const next = !isLargeText;
    setIsLargeText(next);
    try {
      localStorage.setItem('gt_guide_large_text', String(next));
    } catch (_) {}
  };

  const toggleMissionCheck = (missionId) => {
    setCompletedMissions((prev) => {
      const next = { ...prev, [missionId]: !prev[missionId] };
      try {
        localStorage.setItem('gt_guide_missions_v3', JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  };

  const currentTabIdx = useMemo(() => GUIDE_TABS.findIndex((t) => t.id === activeTab), [activeTab]);
  const currentTabMeta = GUIDE_TABS[currentTabIdx] || GUIDE_TABS[0];
  const prevTabMeta = currentTabIdx > 0 ? GUIDE_TABS[currentTabIdx - 1] : null;
  const nextTabMeta = currentTabIdx < GUIDE_TABS.length - 1 ? GUIDE_TABS[currentTabIdx + 1] : null;

  const selectChapter = (tabId) => {
    setActiveTab(tabId);
    setSearchQuery('');
    setMobileTocOpen(false);
    const found = GUIDE_TABS.find((t) => t.id === tabId);
    if (found) {
      setExpandedGroups((prev) => (prev[found.groupId] ? prev : { ...prev, [found.groupId]: true }));
    }
    if (mainScrollRef.current) mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 음성 안내 TTS
  const handleToggleSpeech = useCallback(
    (textToRead) => {
      if (typeof window === 'undefined' || !window.speechSynthesis) {
        alert('이 기기에서는 음성 안내 기능을 지원하지 않습니다.');
        return;
      }
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(textToRead || currentTabMeta.ttsScript);
      utter.lang = 'ko-KR';
      utter.rate = 0.96;
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utter);
    },
    [isSpeaking, currentTabMeta]
  );

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [activeTab]);

  // 전체 미션 달성률 계산
  const missionStats = useMemo(() => {
    const allMissions = GUIDE_TABS.flatMap((t) => t.missions || []);
    const total = allMissions.length || 1;
    const done = allMissions.filter((m) => completedMissions[m.id]).length;
    return { total, done, rate: Math.round((done / total) * 100) };
  }, [completedMissions]);

  // 영적 성장 파이프라인 데이터 (기존 100% 보존 + 주보 스튜디오 연계)
  const roadmapSteps = useMemo(
    () => [
      {
        step: 'PHASE 01',
        title: '일일 영적 데이터 구축 (Daily Input)',
        subtitle: '흩어지는 생각과 감정을 체계적인 신앙 데이터로 축적',
        desc: '매일 아침 QT, 감사 다이어리, 주일 예배노트(마인드맵)를 앱에 기록하여 나만의 평생 영적 아카이브와 지식 은하계 별자리에 영구 저장합니다.',
        icon: BookOpen,
        pipeline: [
          { name: '매일 QT', role: '말씀 묵상 & 구속사적 적용 질문 도출', link: 'qt' },
          { name: '예배노트 Pro', role: '설교 필기 · 마인드맵 구조화 · 원클릭 캡쳐', link: 'sermon' },
          { name: '감사 다이어리', role: '5년 기록 · 커스텀 분류 · 다꾸·그림일기', link: 'diary' },
          { name: '맥체인 & 통독', role: '성경 본문 자동 연결 및 주간 완독 체크', link: 'mcheyne' }
        ]
      },
      {
        step: 'PHASE 02',
        title: '구속사적 삶의 해석 (Analyze & Align)',
        subtitle: '기록된 말씀과 내 삶의 갈등 사건을 1:1로 매핑',
        desc: '내 힘으로 풀리지 않는 일상의 고난과 질문을 아카이브와 지식 은하계로 끌어와 말씀으로 내 죄와 우상을 직면하고 하나님의 섭리로 재해석합니다.',
        icon: Target,
        pipeline: [
          { name: '지식 은하계 & 아크', role: '31,102절 교차참조 아크 및 내 QT·설교 궤도 연결', link: 'galaxy' },
          { name: '설교 심층 아카이브', role: '본문 구절별 설교 요약 및 목회자 큐티노트 색인 조회', link: 'sermonArchiveAdvanced' },
          { name: '적용 질문 트래커', role: '미해결된 질문을 실제 삶의 실천 과제로 전환', link: 'applyTracker' },
          { name: '성경 위키 & 원어', role: '지리, 역사, 원어 어근을 대조하는 입체적 성경 연구', link: 'interlinear' }
        ]
      },
      {
        step: 'PHASE 03',
        title: '공동체 나눔과 은혜의 선순환 (Share & Edify)',
        subtitle: '나의 치유와 회복을 지체들과 나누며 연합',
        desc: '해석된 삶의 간증과 감사, 예배노트 캡쳐본, 주일학교 양면 주보와 기도제목은 GTC GRAM과 목장 모임지, 공동체 QT 나눔터로 흘러가 서로를 살리는 통로가 됩니다.',
        icon: Users,
        pipeline: [
          { name: 'GTC GRAM', role: '사진·예배노트 캡쳐·그림일기 은혜 피드 교제', link: 'gtcGram' },
          { name: '주보 스튜디오', role: '유치부 양면 주보·15종 가정 활동지·찬양 QR 제작', link: 'juboStudio' },
          { name: '공동체 QT 나눔터', role: '그날의 본문 아래 전교인 묵상·질문·대댓글 나눔', link: 'qt' },
          { name: '목장 나눔 모임지', role: '7일 자동요약 및 리더십 자동 보고', link: 'cell' },
          { name: '실시간 감사 피드', role: '오늘의 감사를 목장 식구들에게 즉시 공유', link: 'board' }
        ]
      }
    ],
    []
  );

  // 상황별 처방 데이터 (기존 4개 100% 보존 + 주보 스튜디오 처방 추가)
  const contextCurations = useMemo(
    () => [
      {
        situation: '매주 유치부 양면 주보와 가정 활동지를 빠르게 완성해 인쇄해야 할 때',
        subtitle: '하나바이블 불러오기 -> 주일 캘린더 -> 학습지 15종 -> 양면 PDF',
        prescription: '한글 파일에서 표가 깨질 걱정 없이 [주보 스튜디오]에서 공과 사진을 올리거나 프리셋을 고르세요. 300DPI 벡터 표와 캘리그라피 생일 카드, 15종 활동지가 자동 배치되어 바로 A4 양면 인쇄할 수 있습니다.',
        targetFeature: '주보 스튜디오 (300DPI 양면 제작)',
        id: 'juboStudio',
        tag: '주보 · 활동지',
        steps: [
          '[주간] 탭에서 하나바이블 6과정 선택 또는 공과 사진 업로드',
          '주일 캘린더로 표지 날짜 설정 및 [월간·QR] 주차별 1클릭 반영',
          '[활동지]에서 15종 학습지 선택 후 [양면 인쇄 / PDF] 출력'
        ]
      },
      {
        situation: '주일 설교가 월요일만 되면 기억이 안 나고 정리가 안 될 때',
        subtitle: '예배노트 작성 -> 마인드맵 자동 구조화 -> 1-클릭 이미지 캡쳐',
        prescription: '글로만 길게 적지 마세요. [예배노트 Pro]에서 핵심 대지를 적고 마인드맵으로 펼친 뒤 캡쳐해 배경화면이나 GTC GRAM에 올려두면 일주일 내내 말씀이 살아 움직입니다.',
        targetFeature: '예배노트 Pro (마인드맵 · 캡쳐)',
        id: 'sermon',
        tag: '설교 정리 & 공유',
        steps: [
          '예배노트에 설교 제목·본문·핵심 대지 기록',
          '[마인드맵] 탭으로 전환해 말씀 흐름을 한눈에 확인',
          '[캡쳐 저장]을 눌러 이미지 저장 후 목장·GTC GRAM 공유'
        ]
      },
      {
        situation: '오늘 본문 말씀이 잘 해석되지 않고 궁금한 점이 생길 때',
        subtitle: '공동체 QT 나눔터 -> 성경 자동완성 질문 -> 지체·목사님 피드백',
        prescription: '혼자 끙끙 앓지 마세요. 매일 QT 내 [공동체 QT 나눔터]에 들어가 구절을 쓰고 질문을 남기면 지체들과 목사님의 해석 가이드를 마주할 수 있습니다.',
        targetFeature: '매일 QT 내 공동체 나눔터',
        id: 'qt',
        tag: '본문 질의응답',
        steps: [
          '매일 QT 상단 탭에서 [공동체 QT 나눔터] 선택',
          '우측 상단 [나의 묵상 올리기] 클릭',
          '[이 부분이 어려워요]에 성경 구절 입력 후 질문 등록'
        ]
      },
      {
        situation: '시험이나 고난을 만나 마음이 답답하고 기도가 막힐 때',
        subtitle: '침묵 정돈 -> 랜덤 말씀 직면 -> 골방 기도 봉헌',
        prescription: '상황을 바꾸려 애쓰기 전에 [오늘의 묵상 여정]을 열어보세요. 60초의 침묵, 주시는 말씀, 골방의 기도를 통해 하나님의 시선을 회복할 수 있습니다.',
        targetFeature: '오늘의 묵상 여정 (5단계 리터지)',
        id: 'meditationPilgrimage',
        tag: '회복 & 기도',
        steps: [
          '사이드바에서 [오늘의 묵상 여정] 입장',
          '잔잔한 피아노 찬양 선율 속 60초 침묵',
          '골방 기도 후 [기도를 주님 손에 올려드립니다] 봉헌'
        ]
      },
      {
        situation: '매일의 소소한 감사와 기도 응답을 5년 동안 예쁘게 모으고 싶을 때',
        subtitle: '감사 다이어리 -> 커스텀 분류 & 실천 체크 -> 5년 기록 회고',
        prescription: '바쁜 일상 속에서도 모바일 첫 화면에서 1분 만에 오늘의 감사와 날씨, 실천 루틴을 체크하고, 내년 오늘 과거의 응답을 다시 열어보며 감격할 수 있습니다.',
        targetFeature: '감사 다이어리 Pro',
        id: 'diary',
        tag: '감사 & 기록',
        steps: [
          '감사 다이어리 [데일리]에서 날씨·기분·감사 2줄 기록',
          "[TODAY'S PLAN]에서 매일 실천 루틴 체크로 달성률 확인",
          '상단 [5년 기록] 버튼으로 과거의 오늘 응답 돌아보기'
        ]
      }
    ],
    []
  );

  // 스마트 꿀팁 데이터 (기존 13개 100% 보존 + 주보 스튜디오 꿀팁 2종 추가)
  const smartTips = useMemo(
    () => [
      { title: '예배 자막·송출 PC 로컬 폴더 & 경량프리뷰(송출 4K)', desc: '방송실 PC에 C:\\해성예배미디어\\악보·영상·사진·음악 폴더를 만들어 [PC폴더 연결]로 마운트하면 localStorage 부담 0B로 4K 영상과 PPTX/PDF 악보를 즉시 송출합니다. 편집 콘솔은 [경량프리뷰(송출4K)]로 가볍게 유지됩니다.', icon: HardDrive, link: 'haesungWorshipLive' },
      { title: '뮤직 스튜디오 75개 HD 음원 캐싱 & Tonic 드론 패드', desc: 'scripts/download_studio_samples.py를 1회 실행하면 75개 멀티샘플이 오프라인 로컬로 장착됩니다. 기도·멘트 중 [TONIC DRONE PAD ON]을 켜두면 키를 바꿀 때마다 1.8초 스무스 크로스페이드로 자동 이조됩니다.', icon: Music, link: 'haesungMusicStudio' },
      { title: '주보 스튜디오 HWP/HWPX 원본 자동 추출', desc: '상단 [원본 업로드]에서 교회 한글(.hwp/.hwpx) 파일을 올리면 내장된 고화질 원본 이미지와 텍스트를 자동 추출해 겉면 마스터·공식 로고·마스코트에 1클릭 적용하고 IndexedDB에 영구 보관합니다.', icon: FolderUp, link: 'juboStudio' },
      { title: '월간 섬김 명단 -> 예배 순서 1클릭 동기화', desc: '주보 스튜디오 [월간·QR] 탭에서 각 주차 옆 [예배 순서 반영] 버튼을 누르면 사회·찬양·기도·헌금 어린이 이름이 1부 예배 순서에 자동으로 채워져 매주 재입력할 필요가 없습니다.', icon: Calendar, link: 'juboStudio' },
      { title: '예배노트 마인드맵 & 원클릭 캡쳐', desc: '주일 설교 노트를 [마인드맵] 뷰로 전환하면 중심 주제와 세부 대지가 한눈에 펼쳐지며, [캡쳐] 버튼 한 번으로 고화질 이미지 카드로 저장됩니다.', icon: Network, link: 'sermon' },
      { title: 'GTC GRAM으로 은혜 10초 공유', desc: '예배노트 캡쳐본, 감사 다이어리 그림일기, 일상 감사 사진을 GTC GRAM에 올려 성도님들과 아멘·댓글로 따뜻한 교제를 나눠보세요.', icon: Camera, link: 'gtcGram' },
      { title: '감사 다이어리 커스텀 분류 & 미니 브러시', desc: '감사·기도 분류(가정·교회 등)를 분류 관리 버튼으로 직접 추가·수정할 수 있으며, 모바일 직접 그리기 시 1줄 초슬림 미니 브러시 바로 편하게 다꾸할 수 있습니다.', icon: NotebookPen, link: 'diary' },
      { title: '3D 레고 좋은나무교회 (1F 로비 & 7F 브릭월드)', desc: '1층 레고 로비에서 성도님들과 실시간으로 만나 인사·축도를 나누고, 7층 브릭월드에서는 126종 3D 에셋과 레고 브릭으로 나만의 마을을 꾸며보세요.', icon: Sparkles, link: 'metaverse' },
      { title: '아이폰식 홈화면 메뉴 꾹 눌러 순서 변경', desc: '홈 화면 하단 [성경 연구 & 추가 메뉴] 카드를 손가락으로 0.5초간 꾹 누르면 카드들이 흔들리며 내가 자주 쓰는 메뉴를 맨 앞으로 옮길 수 있습니다.', icon: LayoutGrid, link: 'home' },
      { title: '구속사 아크에서 성경 본문 0.1초 직행', desc: '지식 은하계 하단 양피지 카드에서 [열기]를 누르면 66권 목록을 거치지 않고 곧바로 해당 성경 장·절 본문으로 들어가며, [팝업]으로 장 전체를 읽을 수 있습니다.', icon: Compass, link: 'galaxy' },
      { title: '종이 상담카드 사진 찍어 OCR 자동 입력', desc: '신앙 상담실에서 표준 상담카드를 A4로 인쇄해 수기로 적은 뒤, 휴대폰 카메라로 찍거나 아이폰 [텍스트 스캔]을 쓰면 성도명·위험도·기도제목이 자동 입력됩니다.', icon: Shield, link: 'adminConsole' },
      { title: '2.5D 예루살렘 성읍 건설 타이쿤', desc: '시온산 고지대 대성전과 갈릴리 호수 절벽이 입체 디오라마로 구현된 예루살렘 타이쿤에서 마태복음 퀘스트를 따라 성읍을 건설해 보세요.', icon: Wand2, link: 'jerusalem_tycoon' },
      { title: '원어 묵상 1-클릭 QT & 설교 삽입', desc: "단어 카드 모달 하단의 [QT 묵상에 삽입] 또는 [설교노트에 삽입]을 누르면 원어 표제어, Strongs 번호, 형태론, 구속사 문법 주석이 오늘 일지에 자동 기록됩니다.", icon: GraduationCap, link: 'interlinear' },
      { title: '성경 본문 스페이스바 자동완성', desc: 'QT 질문란, 감사 다이어리, 말씀 노트에서 [요3:16]이나 [신명기 22:13]을 적고 스페이스바를 누르면 개역개정 4판 성경 본문이 그 자리에 자동으로 쏙 들어옵니다.', icon: FileText, link: 'generalNote' },
      { title: '공동체 QT 대댓글 토론', desc: '지체들의 나눔 글 아래 [답글] 버튼을 누르면 해당 성도에게 직접 연결되는 대댓글이 생성되어 깊은 영적 나눔이 가능합니다.', icon: MessageSquare, link: 'qt' },
      { title: '음성으로 설교 필기하기', desc: '예배 노트와 자유 노트에서 마이크 아이콘을 누르면, 스마트폰이 설교 음성을 듣고 자동으로 텍스트 변환해 줍니다.', icon: Mic, link: 'sermon' },
      { title: '자동 간증문 맵핑', desc: '기록한 일상의 예배를 "간증문으로 피워내기" 버튼만 누르면, 8단계 구속사 서식에 맞게 내용이 스스로 정렬됩니다.', icon: BookOpen, link: 'diary' }
    ],
    []
  );

  // 은하계 시청각 시뮬레이터용 샘플 아크 (100% 보존)
  const DEMO_ARCS = useMemo(
    () => [
      {
        badge: '직접 인용 (LXX)',
        title: '나무에 달린 자마다 저주 아래에 있는 자라 — 십자가 대속 성취',
        from: '신명기 21:23',
        fromText: '그 시체를 나무 위에 밤새도록 두지 말고 당일에 장사하여... 나무에 달린 자는 하나님께 저주를 받았음이니라',
        to: '갈라디아서 3:13',
        toText: '그리스도께서 우리를 위하여 저주를 받은 바 되사 율법의 저주에서 우리를 속량하셨으니 기록된 바 나무에 달린 자마다 저주 아래에 있는 자라 하였음이라'
      },
      {
        badge: '예언 · 성취',
        title: '여자의 후손 원시복음 언약과 때가 차매 오신 그리스도',
        from: '창세기 3:15',
        fromText: '내가 너로 여자와 원수가 되게 하고 네 후손도 여자의 후손과 원수가 되게 하리니 여자의 후손은 네 머리를 상하게 할 것이요',
        to: '갈라디아서 4:4',
        toText: '때가 차매 하나님이 그 아들을 보내사 여자에게서 나게 하시고 율법 아래에 나게 하신 것은'
      },
      {
        badge: '모형 · 그림자',
        title: '에덴의 생명나무에서 새 예루살렘 생명나무로의 완성',
        from: '창세기 2:9',
        fromText: '여호와 하나님이 그 땅에서 보기에 아름답고 먹기에 좋은 나무가 나게 하시니 동산 가운데에는 생명나무와 선악을 알게 하는 나무도 있더라',
        to: '요한계시록 22:2',
        toText: '길 가운데로 흐르더라 강 좌우에 생명나무가 있어 열두 가지 열매를 맺되 달마다 그 열매를 맺고 그 나무 잎사귀들은 만국을 치료하기 위하여 있더라'
      }
    ],
    []
  );

  const MINDMAP_DEMO_DETAILS = {
    core: { title: '중심 주제: 광야에서 만나를 먹이시는 하나님 (출 16:4)', desc: '설교 제목과 본문이 마인드맵 정중앙 코어 노드에 자동 배치되어 전체 메시지의 뼈대를 잡아줍니다.' },
    p1: { title: '대지 1. 일용할 양식의 은혜', desc: '매일 아침 새벽에 거두는 만나는 오늘 하루의 순종과 하나님 의지를 훈련시키는 장치입니다.' },
    p2: { title: '대지 2. 욕심을 내려놓는 안식', desc: '내일 분량을 쌓아두지 말라는 명령은 재정과 미래에 대한 불안을 주님께 맡기라는 초대입니다.' },
    apply: { title: '삶의 적용 & 결단', desc: '오늘 아침 감사 다이어리에 일용할 은혜 3가지를 적고, 염려 대신 기도로 하루를 시작하겠습니다.' }
  };

  // 통합 실시간 검색 결과 (16대 챕터 + 꿀팁 + 바로가기 동시 인덱싱)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;

    const matchedChapters = GUIDE_TABS.filter((tab) => {
      const hay = [
        tab.label,
        tab.shortLabel,
        tab.badge,
        tab.easySummary,
        tab.ttsScript,
        ...(tab.keywords || []),
        ...(tab.missions || []).map((m) => m.text)
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    const matchedShortcuts = QUICK_LAUNCH_DIRECTORY.filter((item) => {
      const hay = `${item.label} ${item.cat} ${item.desc} ${item.screen}`.toLowerCase();
      return hay.includes(q);
    });

    const matchedTips = smartTips.filter((tip) => `${tip.title} ${tip.desc}`.toLowerCase().includes(q));

    return { chapters: matchedChapters, shortcuts: matchedShortcuts, tips: matchedTips };
  }, [searchQuery, smartTips]);

  const filteredQuickItems = useMemo(() => {
    if (quickCat === '전체') return QUICK_LAUNCH_DIRECTORY;
    return QUICK_LAUNCH_DIRECTORY.filter((it) => it.cat === quickCat);
  }, [quickCat]);

  // 상용 SaaS급 절제된 컬러 시스템 (라이트/다크/iOS 다크모드 완벽 대응)
  const ui = {
    canvas: isDark ? 'bg-[#0C0F14] text-[#F3F4F6]' : 'bg-[#F7F8FA] text-[#111827]',
    header: isDark ? 'bg-[#10141C]/95 border-white/10' : 'bg-white/95 border-slate-200/80',
    sidebar: isDark ? 'bg-[#0E1219] border-white/10' : 'bg-white border-slate-200/80',
    card: isDark ? 'bg-[#131822] border-white/10 text-[#F3F4F6]' : 'bg-white border-slate-200/80 text-[#111827]',
    subCard: isDark ? 'bg-[#181F2C] border-white/8 text-slate-200' : 'bg-[#F8FAFC] border-slate-200/75 text-slate-800',
    border: isDark ? 'border-white/10' : 'border-slate-200/80',
    textMain: isDark ? 'text-[#F8FAFC]' : 'text-[#111827]',
    textSub: isDark ? 'text-slate-400' : 'text-slate-600',
    textMuted: isDark ? 'text-slate-500' : 'text-slate-400',
    accentBtn: isDark
      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
      : 'bg-[#2F5233] hover:bg-[#234026] text-white',
    ghostBtn: isDark
      ? 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10'
      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200',
    pillActive: isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' : 'bg-[#EEF5EE] text-[#234026] border-[#C5DBC6]',
    titleSize: isLargeText ? 'text-[17px] sm:text-[19px]' : 'text-[15px] sm:text-[16.5px]',
    bodySize: isLargeText ? 'text-[14.5px] sm:text-[15.5px] leading-[1.8]' : 'text-[12.5px] sm:text-[13.5px] leading-[1.68]',
    subSize: isLargeText ? 'text-[13.5px] leading-[1.72]' : 'text-[12px] leading-[1.62]'
  };

  const ActiveIcon = currentTabMeta.icon || BookOpen;

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`app-guidebook-root flex-1 flex flex-col h-[100dvh] w-full pointer-events-auto font-sans relative ${ui.canvas} overflow-hidden select-none`}
    >
      <style>{`
        .app-guidebook-root {
          -webkit-font-smoothing: antialiased;
          -webkit-tap-highlight-color: transparent;
        }
        @supports (padding: max(0px)) {
          .guide-safe-top { padding-top: max(0.5rem, env(safe-area-inset-top)); }
          .guide-safe-bottom { padding-bottom: max(5.5rem, calc(4.5rem + env(safe-area-inset-bottom))); }
        }
      `}</style>

      {/* ===================================================================== */}
      {/* 1. 상단 SaaS 문서 헤더 (뒤로가기 · 실시간 통합 검색 · 바로가기 찾기 · TTS · 큰글씨) */}
      {/* ===================================================================== */}
      <header className={`guide-safe-top shrink-0 w-full px-3 sm:px-5 py-2.5 border-b ${ui.header} backdrop-blur-md z-30`}>
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
          {/* 좌측: 뒤로가기 + 모바일 목차 + 타이틀 */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => navigateToScreen('home')}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${ui.ghostBtn}`}
              title="홈으로 돌아가기"
              aria-label="뒤로가기"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileTocOpen(true)}
              className={`lg:hidden w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${ui.ghostBtn}`}
              title="가이드 전체 목차"
              aria-label="전체 목차 열기"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className={`text-[14px] sm:text-[15.5px] font-black tracking-tight truncate ${ui.textMain}`}>
                  가이드북
                </h1>
                <span className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${ui.pillActive}`}>
                  {GUIDE_TABS.length} Chapters · {missionStats.rate}%
                </span>
              </div>
              <p className={`hidden md:block text-[11px] truncate ${ui.textSub}`}>
                예배 자막·송출 초기 세팅 · 뮤직·VJ 스튜디오 · 해성유치부 포탈 · 주보 · 알림장 통합 매뉴얼
              </p>
            </div>
          </div>

          {/* 중앙: 실시간 통합 검색바 (전체 16챕터 + 바로가기 + 꿀팁) */}
          <div className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 sm:max-w-[380px] relative">
            <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${ui.textMuted}`} />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="기능·단어 검색 (예: 주보, HWP, 다꾸, 5년, 마인드맵)"
              className={`w-full pl-8 pr-14 py-1.5 rounded-lg text-[12px] font-medium border outline-none transition-colors ${
                isDark
                  ? 'bg-[#161B26] border-white/10 focus:border-emerald-500 text-white placeholder:text-slate-500'
                  : 'bg-[#F3F4F6] focus:bg-white border-slate-200 focus:border-[#2F5233] text-slate-900 placeholder:text-slate-400'
              }`}
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer ${ui.textMuted} hover:text-slate-900 dark:hover:text-white`}
                aria-label="검색어 지우기"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className={`hidden md:inline-flex absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[9.5px] font-mono border ${
                isDark ? 'border-white/10 text-slate-500 bg-white/5' : 'border-slate-300/80 text-slate-400 bg-white'
              }`}>
                /
              </span>
            )}
          </div>

          {/* 우측: 무료 API 연동 + 바로가기 찾기 + 음성 듣기 + 큰글씨 */}
          <div className="order-2 sm:order-3 flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (activeTab !== 'juboStudioGuide' && activeTab !== 'haesungEcosystemGuide') {
                  selectChapter('juboStudioGuide');
                }
                setTimeout(() => apiHubRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                apiStatusSummary.hasGemini ? ui.pillActive : ui.ghostBtn
              }`}
              title="무료 Gemini · Supabase API 자동 매핑 센터"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{apiStatusSummary.hasGemini ? 'API 연동됨' : '무료 API'}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${apiStatusSummary.hasGemini ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            </button>

            <button
              type="button"
              onClick={() => setShowQuickModal(true)}
              className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${ui.pillActive}`}
              title="전체 기능 바로가기 찾기"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>바로가기</span>
            </button>

            <button
              type="button"
              onClick={() => handleToggleSpeech(currentTabMeta.ttsScript)}
              className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 border cursor-pointer transition-colors ${
                isSpeaking
                  ? 'bg-rose-600 text-white border-rose-600'
                  : ui.ghostBtn
              }`}
              title="현재 챕터 음성 안내 듣기"
            >
              {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{isSpeaking ? '정지' : '음성'}</span>
            </button>

            <button
              type="button"
              onClick={toggleLargeText}
              className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold border cursor-pointer transition-colors ${
                isLargeText
                  ? isDark
                    ? 'bg-slate-100 text-slate-900 border-slate-100'
                    : 'bg-slate-900 text-white border-slate-900'
                  : ui.ghostBtn
              }`}
              title="어르신을 위한 큰글씨 모드 전환"
            >
              {isLargeText ? '큰글씨 ON' : '가+'}
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 2. 모바일 빠른 챕터 전환 스트립 (lg 미만)                               */}
      {/* ===================================================================== */}
      <div className={`lg:hidden shrink-0 border-b ${ui.border} ${isDark ? 'bg-[#0E1219]' : 'bg-white'} px-3 py-1.5 overflow-x-auto hide-scrollbar flex items-center gap-1.5`}>
        {GUIDE_TABS.map((tab) => {
          const isAct = activeTab === tab.id && !searchResults;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectChapter(tab.id)}
              className={`px-2.5 py-1 rounded-md text-[11.5px] font-bold whitespace-nowrap cursor-pointer shrink-0 border transition-colors ${
                isAct
                  ? isDark
                    ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                    : 'bg-[#2F5233] text-white border-[#2F5233]'
                  : isDark
                  ? 'bg-white/5 text-slate-300 border-white/10'
                  : 'bg-slate-50 text-slate-700 border-slate-200/80'
              }`}
            >
              {tab.shortLabel}
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* 3. 메인 2단 문서 워크스페이스 (좌측 대·중메뉴 트리 + 우측 본문 뷰포트)     */}
      {/* ===================================================================== */}
      <div className="flex-1 flex min-h-0 overflow-hidden max-w-[1440px] w-full mx-auto">
        {/* 좌측 고정 목차 사이드바 (PC/태블릿) */}
        <aside className={`hidden lg:flex w-[272px] shrink-0 border-r ${ui.sidebar} flex-col overflow-hidden`}>
          {/* 실천 달성률 콤팩트 바 */}
          <div className={`p-3.5 border-b ${ui.border} space-y-2`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className={`font-bold ${ui.textSub}`}>가이드 실천 진도</span>
              <span className={`font-mono font-black ${isDark ? 'text-emerald-400' : 'text-[#2F5233]'}`}>
                {missionStats.done} / {missionStats.total} ({missionStats.rate}%)
              </span>
            </div>
            <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
              <div
                className={`h-full transition-all duration-300 ${isDark ? 'bg-emerald-400' : 'bg-[#2F5233]'}`}
                style={{ width: `${missionStats.rate}%` }}
              />
            </div>
          </div>

          {/* 대메뉴 / 중메뉴 트리 목차 */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 hide-scrollbar">
            {GUIDE_GROUPS.map((group) => {
              const isOpen = Boolean(expandedGroups[group.id]);
              const groupTabs = group.tabIds.map((id) => GUIDE_TABS.find((t) => t.id === id)).filter(Boolean);
              const hasActive = groupTabs.some((t) => t.id === activeTab);

              return (
                <div key={group.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setExpandedGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left cursor-pointer transition-colors ${
                      hasActive
                        ? isDark
                          ? 'bg-white/[0.06] border-white/10 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
                        : isDark
                        ? 'border-transparent hover:bg-white/5 text-slate-300'
                        : 'border-transparent hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GroupTriangle open={isOpen} hasActive={hasActive} isDark={isDark} />
                      <span className="text-[11.5px] font-black truncate">{group.title}</span>
                    </div>
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isDark ? 'bg-white/5 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                      {groupTabs.length}
                    </span>
                  </button>

                  {isOpen && (
                    <nav className={`ml-3 pl-2.5 border-l ${ui.border} space-y-0.5 py-0.5`}>
                      {groupTabs.map((tab) => {
                        const Icon = tab.icon || BookOpen;
                        const isAct = activeTab === tab.id && !searchResults;
                        const tMissions = tab.missions || [];
                        const doneCount = tMissions.filter((m) => completedMissions[m.id]).length;

                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => selectChapter(tab.id)}
                            className={`relative w-full px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                              isAct
                                ? isDark
                                  ? 'bg-emerald-500/15 text-emerald-300 font-bold'
                                  : 'bg-[#EEF5EE] text-[#1E3A18] font-bold'
                                : isDark
                                ? 'text-slate-300 hover:bg-white/5 font-medium'
                                : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-medium'
                            }`}
                          >
                            {isAct && (
                              <span className={`absolute -left-[11.5px] top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full ${isDark ? 'bg-emerald-400' : 'bg-[#2F5233]'}`} />
                            )}
                            <div className="flex items-center gap-2 min-w-0">
                              <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                              <span className="text-[12.5px] truncate">{tab.shortLabel}</span>
                            </div>
                            <span
                              className={`text-[10px] font-mono shrink-0 ${
                                doneCount === tMissions.length && tMissions.length > 0
                                  ? isDark
                                    ? 'text-emerald-400 font-bold'
                                    : 'text-[#2F5233] font-bold'
                                  : ui.textMuted
                              }`}
                            >
                              {doneCount}/{tMissions.length}
                            </span>
                          </button>
                        );
                      })}
                    </nav>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* 우측 본문 뷰포트 */}
        <main ref={mainScrollRef} className="guide-safe-bottom flex-1 overflow-y-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 hide-scrollbar">
          <div className="max-w-[920px] mx-auto space-y-5">
            {/* ================================================================= */}
            {/* [검색 결과 뷰] 검색어 입력 시 전체 16챕터·바로가기·꿀팁 실시간 표시 */}
            {/* ================================================================= */}
            {searchResults ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-white/10">
                  <div>
                    <h2 className={`text-[15px] font-black ${ui.textMain}`}>
                      &quot;{searchQuery}&quot; 통합 검색 결과
                    </h2>
                    <p className={`text-[11.5px] ${ui.textSub}`}>
                      가이드 챕터 {searchResults.chapters.length}건 · 바로가기 {searchResults.shortcuts.length}건 · 꿀팁 {searchResults.tips.length}건
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold border cursor-pointer ${ui.ghostBtn}`}
                  >
                    검색 닫기
                  </button>
                </div>

                {/* 바로가기 매칭 */}
                {searchResults.shortcuts.length > 0 && (
                  <div className="space-y-2">
                    <div className={`text-[11px] font-black uppercase tracking-wider ${ui.textSub}`}>기능 바로가기</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {searchResults.shortcuts.map((sc) => {
                        const ScIcon = sc.icon;
                        return (
                          <div key={sc.screen} className={`p-3 rounded-xl border ${ui.card} flex items-center justify-between gap-3`}>
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${ui.subCard}`}>
                                <ScIcon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13px] font-bold truncate">{sc.label}</div>
                                <div className={`text-[11px] truncate ${ui.textSub}`}>{sc.desc}</div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => navigateToScreen(sc.screen)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer ${ui.accentBtn}`}
                            >
                              열기
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 챕터 매칭 */}
                {searchResults.chapters.length > 0 && (
                  <div className="space-y-2">
                    <div className={`text-[11px] font-black uppercase tracking-wider ${ui.textSub}`}>관련 가이드 챕터</div>
                    <div className="space-y-2">
                      {searchResults.chapters.map((ch) => {
                        const ChIcon = ch.icon;
                        return (
                          <div
                            key={ch.id}
                            onClick={() => selectChapter(ch.id)}
                            className={`p-3.5 rounded-xl border ${ui.card} hover:border-[#2F5233] dark:hover:border-emerald-500 cursor-pointer transition-colors space-y-1.5`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <ChIcon className="w-4 h-4 shrink-0 text-[#2F5233] dark:text-emerald-400" />
                                <span className="text-[13.5px] font-bold truncate">{ch.label}</span>
                              </div>
                              <span className="text-[11px] font-bold text-[#2F5233] dark:text-emerald-400 shrink-0 flex items-center gap-0.5">
                                가이드 보기 <ChevronRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                            <p className={`text-[12px] leading-relaxed ${ui.textSub}`}>{ch.easySummary}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 꿀팁 매칭 */}
                {searchResults.tips.length > 0 && (
                  <div className="space-y-2">
                    <div className={`text-[11px] font-black uppercase tracking-wider ${ui.textSub}`}>관련 스마트 꿀팁</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {searchResults.tips.map((tp, idx) => (
                        <div
                          key={idx}
                          onClick={() => tp.link && navigateToScreen(tp.link)}
                          className={`p-3 rounded-xl border ${ui.card} hover:border-[#2F5233] dark:hover:border-emerald-500 cursor-pointer space-y-1`}
                        >
                          <div className="text-[12.5px] font-bold">{tp.title}</div>
                          <p className={`text-[11.5px] leading-relaxed ${ui.textSub}`}>{tp.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.chapters.length === 0 && searchResults.shortcuts.length === 0 && searchResults.tips.length === 0 && (
                  <div className={`p-8 rounded-xl border text-center space-y-2 ${ui.card}`}>
                    <div className="text-[13.5px] font-bold">일치하는 항목을 찾지 못했습니다.</div>
                    <p className={`text-[12px] ${ui.textSub}`}>
                      주보, 다이어리, 5년 기록, 마인드맵, GTC GRAM, 원어, 릴스, 목장, 상담실 등으로 검색해 보세요.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* ================================================================= */}
                {/* [핵심 바로가기 4대 카드] 주보 스튜디오 · 감사 다이어리 · 예배노트 · GTC GRAM */}
                {/* ================================================================= */}
                <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {[
                    { tabId: 'worshipLiveGuide', tag: '초기세팅 · 4K송출', title: '예배 자막·송출', desc: 'PC폴더 · PPTX/악보 · OBS', icon: Monitor },
                    { tabId: 'musicStudioGuide', tag: 'NEW · 7채널 DAW', title: '뮤직·VJ 스튜디오', desc: 'HD음원 · 드론패드 · MR/악보', icon: Music },
                    { tabId: 'haesungPortalGuide', tag: '통합 컨트롤타워', title: '해성유치부 포탈', desc: '관제 · 공과 · 교사STT · 행사', icon: Cpu },
                    { tabId: 'parentReportGuide', tag: '키즈노트 Pro', title: '학부모 알림장', desc: '1클릭 자동채움 · 카톡/문자', icon: Heart },
                    { tabId: 'christmasInviteGuide', tag: '초청장 OS v7', title: '모바일 초청장', desc: '원클릭 6종 · 원-비디오 · QR', icon: Sparkles },
                    { tabId: 'haesungLoungeGuide', tag: '청년·학생 광장', title: '청년 대화장', desc: '기도 나눔 · 소그룹 · 모임공지', icon: MessageSquare }
                  ].map((item) => {
                    const Icon = item.icon;
                    const isSel = activeTab === item.tabId;
                    return (
                      <button
                        key={item.tabId}
                        type="button"
                        onClick={() => selectChapter(item.tabId)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                          isSel
                            ? isDark
                              ? 'bg-emerald-500/12 border-emerald-500/50 text-white'
                              : 'bg-[#F2F7F2] border-[#2F5233] text-slate-900 shadow-2xs'
                            : `${ui.card} hover:border-slate-300 dark:hover:border-white/20`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-[10px] font-bold ${isSel ? (isDark ? 'text-emerald-400' : 'text-[#2F5233]') : ui.textMuted}`}>
                            {item.tag}
                          </span>
                          <Icon className={`w-3.5 h-3.5 ${isSel ? (isDark ? 'text-emerald-400' : 'text-[#2F5233]') : ui.textMuted}`} />
                        </div>
                        <div className="text-[13px] font-black truncate">{item.title}</div>
                        <div className={`text-[11px] truncate ${ui.textSub}`}>{item.desc}</div>
                      </button>
                    );
                  })}
                </section>

                {/* ================================================================= */}
                {/* [공통 챕터 헤더 카드] 쉬운 요약 + 바로가기 버튼 + 3단계 실천 체크리스트 */}
                {/* ================================================================= */}
                <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                  <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b ${ui.border}`}>
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${ui.pillActive}`}>
                        <ActiveIcon className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${ui.subCard}`}>
                            {currentTabMeta.badge}
                          </span>
                          <span className={`text-[11px] font-mono ${ui.textMuted}`}>
                            {String(currentTabIdx + 1).padStart(2, '0')} / {GUIDE_TABS.length}
                          </span>
                        </div>
                        <h2 className={`font-black mt-1 tracking-tight break-keep ${ui.titleSize} ${ui.textMain}`}>
                          {currentTabMeta.label}
                        </h2>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateToScreen(currentTabMeta.targetScreen)}
                      className={`px-3.5 py-2 rounded-lg text-[12px] font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors ${ui.accentBtn}`}
                    >
                      <span>{currentTabMeta.targetBtnLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* 핵심 요약 콜아웃 */}
                  <div className={`p-3.5 rounded-lg border-l-[3px] ${
                    isDark
                      ? 'bg-[#171E2B] border-l-emerald-400 text-slate-100'
                      : 'bg-[#F4F8F4] border-l-[#2F5233] text-slate-800'
                  } ${ui.bodySize} font-medium break-keep`}>
                    {currentTabMeta.easySummary}
                  </div>

                  {/* 따라하기 실천 미션 체크리스트 */}
                  {currentTabMeta.missions && currentTabMeta.missions.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-[11.5px] font-bold flex items-center gap-1.5 ${ui.textMain}`}>
                          <ListChecks className="w-3.5 h-3.5 text-[#2F5233] dark:text-emerald-400" />
                          <span>지금 바로 따라하기 (실천 체크리스트)</span>
                        </span>
                        <span className={`text-[10.5px] font-mono ${ui.textMuted}`}>항목 클릭 시 완료 표시</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        {currentTabMeta.missions.map((m, idx) => {
                          const isDone = !!completedMissions[m.id];
                          return (
                            <div
                              key={m.id}
                              onClick={() => toggleMissionCheck(m.id)}
                              className={`p-3 rounded-lg border cursor-pointer transition-colors flex flex-col justify-between gap-2.5 ${
                                isDone
                                  ? isDark
                                    ? 'bg-emerald-950/35 border-emerald-700/60'
                                    : 'bg-[#F0F7F0] border-[#A7C9A9]'
                                  : `${ui.subCard} hover:border-slate-300 dark:hover:border-white/20`
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <div
                                  className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                                    isDone
                                      ? isDark
                                        ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                                        : 'bg-[#2F5233] border-[#2F5233] text-white'
                                      : isDark
                                      ? 'bg-black/30 border-white/20'
                                      : 'bg-white border-slate-300'
                                  }`}
                                >
                                  {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                                </div>
                                <span className={`${ui.subSize} font-medium break-keep ${isDone ? 'line-through opacity-70' : ''}`}>
                                  <strong className="font-bold mr-1">실천 {idx + 1}.</strong>
                                  {m.text}
                                </span>
                              </div>
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleMissionCheck(m.id);
                                    navigateToScreen(m.screen);
                                  }}
                                  className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer transition-colors ${ui.ghostBtn}`}
                                >
                                  지금 해보기
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>

                {/* ================================================================= */}
                {/* [신규 챕터 A] 해성유치부 통합 운영 포탈 완벽 매뉴얼                 */}
                {/* ================================================================= */}
                {activeTab === 'haesungPortalGuide' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <div className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                            ALL-IN-ONE MINISTRY PORTAL · 6 INTEGRATED TABS
                          </div>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                            해성유치부 포탈 6대 통합 메뉴 — 클릭해서 사용법 확인하기
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {[
                            { id: 'overview', label: '1. 통합 관제' },
                            { id: 'curriculum', label: '2. 하나바이블 공과' },
                            { id: 'comms', label: '3. 교사STT·알림·QR' },
                            { id: 'art', label: '4. 시각자료·작화' },
                            { id: 'people', label: '5. 교사·달란트' },
                            { id: 'events', label: '6. 연간 행사' }
                          ].map((pt) => (
                            <button
                              key={pt.id}
                              type="button"
                              onClick={() => setDemoPortalTab(pt.id)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-colors ${
                                demoPortalTab === pt.id ? ui.pillActive : ui.ghostBtn
                              }`}
                            >
                              {pt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={`p-4 rounded-lg border ${ui.subCard} space-y-2.5`}>
                        {demoPortalTab === 'overview' && (
                          <>
                            <div className="text-[13.5px] font-black">1. 통합 관제 — 주일 준비 5단계 파이프라인 &amp; 인터랙티브 추이 그래프</div>
                            <p className={ui.subSize}>
                              포탈 첫 화면에서는 <b>주간 사역 워크플로우 5단계</b>(공과·영상 → 시각자료·작화 → 주보 스튜디오 → 교사STT·QR → 출결·달란트)의 준비 상태를 신호등 점으로 한눈에 점검하고 클릭 한 번으로 해당 작업 화면으로 이동합니다.
                              하단 <b>월별 출결·헌금 추이 그래프</b>에 마우스를 올리거나 손가락으로 터치하면 해당 월 포인트가 확장되며 <b>전월 대비 증가분(▲/▼)</b>이 즉시 계산됩니다. 우측 <b>반별 출석률·누적 달란트</b> 바를 누르면 해당 반의 달란트 원장으로 바로 필터링됩니다.
                            </p>
                          </>
                        )}
                        {demoPortalTab === 'curriculum' && (
                          <>
                            <div className="text-[13.5px] font-black">2. 하나바이블 공과 — 공식 유튜브 자동 매핑 &amp; 주보 직결 전송</div>
                            <p className={ui.subSize}>
                              이번 주 공과를 선택하거나 유튜브 찬양·스토리 링크를 붙여넣으면 <b>단원·성경 본문·암송 말씀·주제곡·준비물·4단계 지도안</b>이 자동으로 정리됩니다.
                              설정이 끝나면 <b>[주보로 전송]</b> 버튼 한 번으로 주보 스튜디오의 설교 제목·암송 구절·찬양 QR코드까지 한 번에 꽂아 넣을 수 있습니다.
                            </p>
                          </>
                        )}
                        {demoPortalTab === 'comms' && (
                          <>
                            <div className="text-[13.5px] font-black">3. 교사STT · 학부모 알림장 · ISO QR 허브</div>
                            <p className={ui.subSize}>
                              <b>교사공지 (초정밀 STT)</b>: 회의 중 녹음을 누르거나 <b>[빠른 작성]</b> 칩(주일예배 브리핑·긴급 심방 요청·행사 준비 점검·교사 기도회)을 누르면 실시간 출결·심방·생일 데이터가 반영된 교사 공지문과 <b>브리핑 카드</b>가 완성됩니다.
                              <br /><b>학부모 알림장 카드</b>: 고도화된 키즈노트 스튜디오가 내장되어 주일 활동 사진과 칭찬 카드를 학부모님께 바로 보냅니다.
                              <br /><b>QR 허브</b>: 주보에 들어가는 QR코드의 유효성을 자동 검사하고, 확대 스캔 테스트 및 라벨 카드형 PNG 다운로드·A4 시트 인쇄를 지원합니다.
                            </p>
                          </>
                        )}
                        {demoPortalTab === 'art' && (
                          <>
                            <div className="text-[13.5px] font-black">4. 시각자료·작화 스튜디오 — AI 배경 생성 · 색칠 도안 · 주보/송출창 1클릭 전송</div>
                            <p className={ui.subSize}>
                              <b>16:9 예배 PPT 타이틀 · A4 색칠 활동지 · 1:1 카톡 말씀카드 · 4:5 생일·환영 카드</b> 4종 템플릿을 실시간 캔버스로 제작합니다.
                              <b>[AI 배경 생성]</b>으로 동화풍 일러스트를 만들거나 사진을 올려 <b>흑백 색칠 도안(선화)</b>으로 자동 변환한 뒤, 우측 상단의 <b>[주보 전송]</b> 또는 <b>[송출창 전송]</b>을 누르면 주보와 예배 자막·송출 큐시트로 즉시 전송됩니다.
                            </p>
                          </>
                        )}
                        {demoPortalTab === 'people' && (
                          <>
                            <div className="text-[13.5px] font-black">5. 교사·출결·달란트 — 직분/직책 마스터 · 실시간 달란트 은행 · 3주 결석 심방</div>
                            <p className={ui.subSize}>
                              교사의 <b>교회 직분(전도사·집사·권사 등)</b>과 <b>부서 직책(부장·총무·서기·담임교사 등)</b>, 담당반을 수정하면 유치부 출석부에 실시간 반영됩니다.
                              <b>달란트 원장</b>에서는 암송(+T)·보너스(+10T)·달란트 사용(-10T)을 1탭으로 기록하며, <b>심방·생일 탭</b>에서는 3주 연속 결석 어린이 안부 문자와 이달 생일 달란트를 즉시 처리합니다.
                            </p>
                          </>
                        )}
                        {demoPortalTab === 'events' && (
                          <>
                            <div className="text-[13.5px] font-black">6. 연간 행사 — Notion · Confluence · Jira 하이브리드 행사 보드</div>
                            <p className={ui.subSize}>
                              상단 <b>행사 점검 요약</b>에서 일정 임박·담당자 미지정 등 긴급/주의 항목을 한눈에 확인하고, <b>칸반 보드(드래그앤드롭 / 모바일 좌우 스와이프)</b>로 행사 단계를 관리합니다.
                              <b>[공지·계획서 파싱]</b>에 카톡 행사 안내문을 붙여넣으면 일정·장소·예산·준비 태스크가 자동 생성되며, 담당 선생님 배정 시 <b>교사 알림함 &amp; 카톡 공유</b>로 즉시 협업할 수 있습니다.
                            </p>
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11.5px]">
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1">통합 검색 단축키 (Ctrl + K)</b>
                          <p className={ui.textSub}>상단 [통합 검색]을 누르면 원아 이름, 반, 교사 직분, 공과, 행사를 0.1초 만에 찾아 해당 탭으로 점프합니다.</p>
                        </div>
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1">사이드바 핵심 7대 허브 정리</b>
                          <p className={ui.textSub}>중복 메뉴를 포탈 내부로 통합하여 사이드바에서는 포탈·주보·출석부·초청장·송출·회의·청년라운지 7개만 깔끔하게 사용합니다.</p>
                        </div>
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1">JSON 전체 백업 및 복원</b>
                          <p className={ui.textSub}>우측 상단 톱니바퀴(설정)에서 API 키 등록은 물론 포탈 전체 데이터를 JSON 파일로 백업·복원할 수 있습니다.</p>
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [신규 챕터 B] 학부모 알림장 카드 스튜디오 Pro 실무 가이드            */}
                {/* ================================================================= */}
                {activeTab === 'parentReportGuide' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <div className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                            HAESUNG KIDS NOTE STUDIO PRO · 3-STEP WORKFLOW
                          </div>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                            학부모 알림장 카드 — 누구나 3분 만에 보내는 3단계 사용법
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {[
                            { id: 'auto', label: '1단계. 공통 자동채움' },
                            { id: 'kids', label: '2단계. 아이별 커스텀' },
                            { id: 'send', label: '3단계. 발송·자동파기' }
                          ].map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setDemoParentStep(st.id)}
                              className={`px-2.5 py-1 rounded-md text-[11.5px] font-bold border cursor-pointer transition-colors ${
                                demoParentStep === st.id ? ui.pillActive : ui.ghostBtn
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={`p-4 rounded-lg border ${ui.subCard} space-y-2.5`}>
                        {demoParentStep === 'auto' && (
                          <>
                            <div className="text-[13.5px] font-black">1단계. [주보·공과·출석부 자동 채움] &amp; 공통 사진·챈트 영상 세팅</div>
                            <p className={ui.subSize}>
                              우측 상단 <b>[주보·공과·출석부 자동 채움]</b> 버튼을 누르면 이번 주 설교 제목, 성경 본문, 암송 구절, 주간 광고, 원아별 출석/결석 상태가 한 번에 들어옵니다.
                              <br />• <b>카드 테마 6종</b>: 햇살 크림 · 하늘 솜사탕 · 새싹 초원 · 딸기 우유 · 포레스트 · 별빛 다크 중 선택합니다.
                              <br />• <b>사진 콜라주 6종</b>: 스크랩북 · 3분할 화보 · 35mm 필름 · 스와이프 카드 · 폴라로이드 · 매거진 콜라주로 예배 사진을 잡지처럼 예쁘게 배치합니다.
                              <br />• <b>챈트·찬양 영상 수록</b>: 유튜브 링크, 구글 드라이브 영상 링크, 또는 휴대폰의 MP4/MOV 파일을 올리면 학부모 카드 안에서 바로 재생됩니다.
                            </p>
                          </>
                        )}
                        {demoParentStep === 'kids' && (
                          <>
                            <div className="text-[13.5px] font-black">2단계. 사진 구성 모드 선택 &amp; 아이별 개별 사진·칭찬 칩 입력</div>
                            <p className={ui.subSize}>
                              상황에 맞게 사진 구성 방식을 3가지 중 하나로 고르세요:
                              <br />• <b>단체 일괄</b>: 1:1 매핑 없이 반 단체 사진만으로 빠르게 보낼 때 (단톡방용 <b>[단체 카톡 복사]</b>도 지원)
                              <br />• <b>단체+1:1 혼합</b>: 반 전체 활동 사진과 우리 아이 단독 사진을 함께 보여줄 때
                              <br />• <b>1:1 개별 전용</b>: 각 아이의 단독 사진만 프라이빗하게 보낼 때
                              <br />2단계 패널에서 아이 이름을 누르고 <b>출결 배지(출석 완료/결석 안부/생일 축하/새친구 환영)</b>와 아래 <b>칭찬 칩</b>을 클릭하면 따뜻한 선생님 편지가 자동 완성됩니다. 같은 문구를 전체 반에 보내려면 <b>[전체 일괄 적용]</b>을 누르세요.
                            </p>
                          </>
                        )}
                        {demoParentStep === 'send' && (
                          <>
                            <div className="text-[13.5px] font-black">3단계. 카톡·문자 1클릭 발송 &amp; 학부모 답장 · 자동 파기 보호</div>
                            <p className={ui.subSize}>
                              각 아이 카드 하단의 <b>[카톡 문구+링크]</b>를 누르면 학부모님 성함이 들어간 안내 문구와 전용 카드 URL이 복사되어 카카오톡에 바로 붙여넣을 수 있습니다. <b>[문자 바로 열기]</b>를 누르면 등록된 보호자 연락처로 문자 앱이 즉시 열립니다.
                              <br />• <b>학부모 화면 편의 기능</b>: 학부모님은 별도 앱 설치 없이 링크만 눌러 사진 <b>[전체 저장]</b>, 챈트 영상 재생, 하단 <b>[선생님께 한마디 · 기도제목]</b> 답장 전달이 가능합니다.
                              <br />• <b>개인정보 자동 보호</b>: 아이들 사진 보호와 용량 관리를 위해 발행된 카드는 <b>돌아오는 다음 주일 오전 7시(KST)에 자동 파기</b>됩니다.
                            </p>
                          </>
                        )}
                      </div>
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [고도화 챕터 C] 예배 자막·송출 스튜디오 Pro v10.5 초기 세팅 & 운영 매뉴얼 */}
                {/* ================================================================= */}
                {activeTab === 'worshipLiveGuide' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <div className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                            HAESUNG WORSHIP BROADCAST CONSOLE v10.5 · SETUP &amp; OPERATION
                          </div>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                            예배 자막·송출 스튜디오 — 초기 세팅 · 로컬 폴더 · PPTX/악보 · 4K 송출 완벽 가이드
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {[
                            { id: 'setup', label: '1. 초기세팅·로컬폴더' },
                            { id: 'docs', label: '2. PPTX·PDF·악보' },
                            { id: 'motion', label: '3. 4K모션·최적화' },
                            { id: 'screens', label: '4. 4화면·OBS·간편' },
                            { id: 'keys', label: '5. 프로필·단축키' }
                          ].map((lt) => (
                            <button
                              key={lt.id}
                              type="button"
                              onClick={() => setDemoLiveTab(lt.id)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-colors ${
                                demoLiveTab === lt.id ? ui.pillActive : ui.ghostBtn
                              }`}
                            >
                              {lt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* TAB 1: 초기 세팅 & PC 로컬 폴더 생성 (localStorage 0B) */}
                      {demoLiveTab === 'setup' && (
                        <div className="space-y-4">
                          <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-2.5`}>
                            <div className="flex items-center gap-1.5 text-[13px] font-black">
                              <HardDrive className="w-4 h-4 text-[#2F5233] dark:text-emerald-400" />
                              <span>먼저 이해하기 — 왜 방송실 PC 로컬 폴더를 꼭 연결해야 할까요?</span>
                            </div>
                            <div className="overflow-x-auto">
                              <table className={`w-full text-left border-collapse text-[11.5px] border ${ui.border}`}>
                                <thead>
                                  <tr className={isDark ? 'bg-white/5' : 'bg-slate-100'}>
                                    <th className={`p-2 font-bold border-b border-r ${ui.border} whitespace-nowrap`}>저장 계층</th>
                                    <th className={`p-2 font-bold border-b border-r ${ui.border} whitespace-nowrap`}>용량 / 수명</th>
                                    <th className={`p-2 font-bold border-b ${ui.border}`}>저장 항목 및 역할</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr className={`border-b ${ui.border}`}>
                                    <td className={`p-2 font-bold border-r whitespace-nowrap ${ui.border}`}>1. localStorage</td>
                                    <td className={`p-2 font-mono border-r whitespace-nowrap ${ui.border}`}>~5MB (영구)</td>
                                    <td className={`p-2 ${ui.textSub}`}>텍스트 예배 순서, 폰트·색상 테마, 예배 프로필 뼈대, 긴급 멘트 프리셋 저장</td>
                                  </tr>
                                  <tr className={`border-b ${ui.border}`}>
                                    <td className={`p-2 font-bold border-r whitespace-nowrap ${ui.border}`}>2. IndexedDB</td>
                                    <td className={`p-2 font-mono border-r whitespace-nowrap ${ui.border}`}>목요일 23:59 자동정리</td>
                                    <td className={`p-2 ${ui.textSub}`}>좌측 [+ PDF·PPTX]로 직접 올린 주간 악보·슬라이드 이미지 보관 (용량 폭발 원천 차단)</td>
                                  </tr>
                                  <tr>
                                    <td className={`p-2 font-bold border-r whitespace-nowrap text-[#2F5233] dark:text-emerald-400 ${ui.border}`}>3. PC 로컬 폴더 (추천)</td>
                                    <td className={`p-2 font-mono font-bold border-r whitespace-nowrap text-[#2F5233] dark:text-emerald-400 ${ui.border}`}>브라우저 0B (무제한)</td>
                                    <td className={`p-2 ${ui.textSub}`}>PC 하드디스크의 4K MP4 영상·사진·BGM·악보·PPTX·PDF·프로필 JSON을 직접 읽어 송출</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-3`}>
                            <div className="text-[13.5px] font-black">STEP 1. 방송실 PC에 전용 로컬 폴더 5종 만들기 (최초 1회)</div>
                            <p className={ui.subSize}>
                              아래 PowerShell 명령어를 복사해 실행하면 <code>C:\해성예배미디어\</code> 아래에 앱이 자동 인식하는 5개 하위 폴더가 1초 만에 생성됩니다.
                              특히 <b><code>악보</code></b> 폴더(또는 파일명에 <code>악보/찬양/score</code> 포함)에 넣은 파일은 하단 서랍 <b>[악보 폴더]</b> 탭에 자동 분류됩니다.
                            </p>
                            <CopyCodeBox
                              title="1) 방송실 PC 예배 미디어 폴더 구조 1줄 자동 생성"
                              badge="PowerShell"
                              code={'New-Item -ItemType Directory -Force -Path "C:\\해성예배미디어\\악보","C:\\해성예배미디어\\영상","C:\\해성예배미디어\\사진","C:\\해성예배미디어\\음악","C:\\해성예배미디어\\presets"'}
                              note="폴더 경로는 D:\\예배미디어\\ 등 원하는 드라이브로 바꾸셔도 동일하게 작동합니다."
                              isDark={isDark}
                            />
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px]">
                              {[
                                { dir: '악보\\', desc: 'JPG·PNG·PDF·PPTX 악보' },
                                { dir: '영상\\', desc: '4K 배경·율동 MP4/WebM' },
                                { dir: '사진\\', desc: '배경·광고·행사 이미지' },
                                { dir: '음악\\', desc: '기도·헌금·공과 MP3/WAV' },
                                { dir: 'presets\\', desc: '예배 프로필 JSON 자동백업' }
                              ].map((d) => (
                                <div key={d.dir} className={`p-2 rounded-lg border ${ui.card}`}>
                                  <div className="font-mono font-black text-[#2F5233] dark:text-emerald-400">{d.dir}</div>
                                  <div className={`text-[10.5px] mt-0.5 ${ui.textSub}`}>{d.desc}</div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2`}>
                            <div className="text-[13.5px] font-black">STEP 2. 예배 자막·송출 화면에서 PC 폴더 연결하기 (Chrome / Edge 필수)</div>
                            <ol className={`pl-4 list-decimal space-y-1.5 ${ui.subSize}`}>
                              <li>PC <b>Chrome 또는 Edge</b> 브라우저에서 <b>예배 자막·송출</b> 화면을 엽니다.</li>
                              <li>하단 서랍 <b>[미디어 · PC 폴더 · 레이어 칸 서랍]</b> → <b>[PC폴더 연결]</b> → 초록색 <b>[PC 폴더 지정]</b> 버튼을 누릅니다.</li>
                              <li>방금 만든 <code>C:\해성예배미디어</code> 폴더를 선택하고 브라우저 상단의 <b>[파일 보기/편집 권한 허용]</b>을 클릭합니다.</li>
                              <li>연결된 폴더 핸들은 IndexedDB에 기억되므로, 다음 주에는 <b>[기존 PC 폴더 재연결]</b> 1클릭만으로 복원되며, 새 파일을 폴더에 넣었을 때는 <b>[새로고침]</b>을 누르면 즉시 목록에 뜹니다.</li>
                            </ol>
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-3`}>
                            <div className="text-[13.5px] font-black">STEP 3. 4K 실사 예배 배경 16종 + 경량 썸네일 오프라인 캐싱 (최초 1회 · 약 10초)</div>
                            <p className={ui.subSize}>
                              <code>은혜의 파도</code>, <code>십자가 빛</code>, <code>교회 성전 빛</code>, <code>노을빛 갈릴리</code> 등 16종 4K(3840px) 실사 배경과 콘솔 버벅임 방지용 480px 경량 썸네일(<code>thumbs/</code>)을 <code>public/worship_bg/</code> 폴더에 미리 받아두면 <b>인터넷이 끊긴 예배당에서도 0ms 지연으로 4K 모션이 송출</b>됩니다.
                            </p>
                            <CopyCodeBox
                              title="2) 4K 실사 예배 배경 16종 + 480px 경량 썸네일 다운로드 (QT_App 루트)"
                              badge="Python 표준내장"
                              code={'cd "$HOME\\Desktop\\QT_App"\npython scripts/download_worship_backgrounds.py'}
                              note="보너스: Pexels/Pixabay에서 무료 4K 루프 영상(.mp4)을 받아 public\\worship_bg\\grace_wave.mp4 처럼 동일 ID로 넣고 python scripts/download_worship_backgrounds.py --verify 를 실행하면 실제 4K MP4 루프로 자동 승격됩니다."
                              isDark={isDark}
                            />
                            <CopyCodeBox
                              title="PowerShell 스크립트 실행 보안 정책 오류 시 1회 허용 명령어"
                              badge="Windows 보안해제"
                              code={'Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force'}
                              isDark={isDark}
                            />
                          </div>
                        </div>
                      )}

                      {/* TAB 2: PPTX · PDF · 악보 넣는 법 완벽 정리 */}
                      {demoLiveTab === 'docs' && (
                        <div className="space-y-4">
                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-3`}>
                            <div className="flex items-center gap-1.5 text-[13.5px] font-black">
                              <Scissors className="w-4 h-4 text-[#2F5233] dark:text-emerald-400" />
                              <span>파일 종류별 가장 정확한 넣는 법 (PPTX · PDF · A4 악보 · 라이브 PPT)</span>
                            </div>
                            <div className="overflow-x-auto">
                              <table className={`w-full text-left border-collapse text-[11.5px] border ${ui.border}`}>
                                <thead>
                                  <tr className={isDark ? 'bg-white/5' : 'bg-slate-100'}>
                                    <th className={`p-2 font-bold border-b border-r ${ui.border} whitespace-nowrap`}>파일 형식</th>
                                    <th className={`p-2 font-bold border-b border-r ${ui.border} whitespace-nowrap`}>넣는 위치 / 버튼</th>
                                    <th className={`p-2 font-bold border-b ${ui.border}`}>자동 처리 방식 및 추천 용도</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr className={`border-b ${ui.border}`}>
                                    <td className={`p-2 font-black border-r whitespace-nowrap ${ui.border}`}>.pptx (파워포인트)</td>
                                    <td className={`p-2 border-r ${ui.border}`}>좌측 <b>[+ PDF·PPTX]</b> 또는<br />PC폴더 <b>[PPTX·PDF]</b> 탭</td>
                                    <td className={`p-2 ${ui.textSub}`}>브라우저가 직접 분해해 <b>제목·본문·표·임베디드 악보/이미지·배경색·발표자 노트(무대 프롬프터 연동)</b>까지 자동 변환. <i>(구버전 .ppt는 파워포인트에서 .pptx 또는 .pdf로 저장 후 업로드)</i></td>
                                  </tr>
                                  <tr className={`border-b ${ui.border}`}>
                                    <td className={`p-2 font-black border-r whitespace-nowrap text-[#2F5233] dark:text-emerald-400 ${ui.border}`}>.pdf (디자인 최강 추천)</td>
                                    <td className={`p-2 border-r ${ui.border}`}>좌측 <b>[+ PDF·PPTX]</b> 또는<br />PC폴더 <b>[PPTX·PDF]</b> 탭</td>
                                    <td className={`p-2 ${ui.textSub}`}>파워포인트·캔바에서 <code>PDF로 저장</code>한 파일을 한글 깨짐 없이 1600px 고화질 슬라이드로 100% 원형 유지 분할. <b>[악보 가사 자동 OCR]</b> 체크 시 OBS 방송 자막까지 자동 추출.</td>
                                  </tr>
                                  <tr className={`border-b ${ui.border}`}>
                                    <td className={`p-2 font-black border-r whitespace-nowrap ${ui.border}`}>A4 악보 (.jpg/.png)</td>
                                    <td className={`p-2 border-r ${ui.border}`}><code>악보\</code> 폴더 넣고 클릭 또는<br />도구 허브 <b>[악보 자르기]</b></td>
                                    <td className={`p-2 ${ui.textSub}`}><b>스마트 악보 자동 분할기</b>가 오선 여백을 자동 감지해 16:9 TV용 <b>2단씩 자동 절단</b> + 절단선 드래그 보정 + <b>고대비 선명화 / 다크 반전(눈부심 0%)</b> + 한글 가사 OCR.</td>
                                  </tr>
                                  <tr>
                                    <td className={`p-2 font-black border-r whitespace-nowrap ${ui.border}`}>애니메이션·영상 PPT</td>
                                    <td className={`p-2 border-r ${ui.border}`}>좌측 <b>[+ PPT 라이브]</b></td>
                                    <td className={`p-2 ${ui.textSub}`}>PowerPoint 슬라이드쇼 창을 60fps 실시간 캡처해 복잡한 애니메이션과 내장 영상을 100% 그대로 송출. 같은 PC 재생 시 오디오는 <b>[원본음(추천)]</b> 유지(이중 울림 방지).</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12px]">
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="font-black">성경 즉시 자막 &amp; 찬양 스마트 분할</div>
                              <p className={ui.subSize}>
                                • <b>성경</b>: 좌측 입력창에 <code>창 1:27</code>, <code>시 23:1-6</code>, <code>요한복음 3장 16절</code> 입력 후 [생성] → 절별 슬라이드 즉시 생성.<br />
                                • <b>찬양 가사</b>: <b>[+ 찬양 가사]</b>에 통째로 붙여넣고 <code>2줄 자동 분할</code> / <code>4줄 자동 분할</code> 선택. 첫 장에 배경을 드래그하면 뒤 슬라이드까지 자동 상속됩니다.<br />
                                • <b>하나바이블 공과</b>: 도구 허브 <b>[하나바이블 불러오기]</b>로 공과 제목·영상·성경·활동 준비물을 1클릭 세팅.
                              </p>
                            </div>
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="font-black">악보 영구 보관 vs 목요일 자동 정리 규칙</div>
                              <p className={ui.subSize}>
                                • 좌측 <b>[+ PDF·PPTX]</b>로 직접 올린 주간 슬라이드는 브라우저 저장 공간이 꽉 차서 팅기지 않도록 <b>주일 예배 후 돌아오는 목요일 23:59(KST)</b>에 자동 삭제됩니다.<br />
                                • <b>매주 반복해 쓰는 찬양 악보·발표 PPTX·영상</b>은 반드시 방송실 PC의 <code>C:\해성예배미디어\악보\</code>에 보관해 두고 필요할 때 클릭 1번으로 불러오세요.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 3: 4K 실사 모션 & 콘솔 버벅임 0% 최적화 */}
                      {demoLiveTab === 'motion' && (
                        <div className="space-y-3.5">
                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2.5`}>
                            <div className="text-[13.5px] font-black">1. 4K 실사 + 60fps 유체·광학 모션 16종 (단순 도형 전면 교체)</div>
                            <p className={ui.subSize}>
                              하단 서랍 <b>[COMM 모션 (16)]</b>과 <b>[감성·유치부]</b> 탭의 모든 배경은 4K 실사 사진 위에 실시간 60fps 광학·유체 캔버스 엔진이 결합되어 있습니다.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11.5px]">
                              <div className={`p-2.5 rounded-lg border ${ui.card}`}>
                                <b className="block mb-0.5">은혜의 파도 · 노을빛 갈릴리</b>
                                <span className={ui.textSub}>실사 바다 위 72-밴드 실시간 유체 파도 물결 + 햇빛/달빛 코스틱 반짝임</span>
                              </div>
                              <div className={`p-2.5 rounded-lg border ${ui.card}`}>
                                <b className="block mb-0.5">십자가 빛 · 교회 성전 빛</b>
                                <span className={ui.textSub}>4K 성전 광원 + 볼류메트릭 갓레이 + 광학 십자가 헤일로 + 3D 금빛 먼지</span>
                              </div>
                              <div className={`p-2.5 rounded-lg border ${ui.card}`}>
                                <b className="block mb-0.5">숲속 햇살 · 오로라 · 성탄 눈송이</b>
                                <span className={ui.textSub}>시네마틱 Ken Burns 드리프트 + 3단계 원근 입자 + 35mm 미세 필름 그레인</span>
                              </div>
                            </div>
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2`}>
                            <div className="text-[13.5px] font-black text-[#2F5233] dark:text-emerald-400">
                              2. 콘솔 버벅임 0% 이중 화질 최적화 ([경량프리뷰(송출4K)] 토글)
                            </div>
                            <p className={ui.subSize}>
                              편집 콘솔에서 4K 모션을 그대로 돌리면 PC 팬 소음과 버벅임이 생길 수 있습니다. 우측 <code>● PROGRAM</code> 모니터 상단의 초록색 토글 버튼으로 화질을 지능적으로 분리했습니다:
                              <br />• <b>[경량프리뷰(송출4K)] ON (기본 권장)</b>: 편집 콘솔·서랍·슬라이드 그리드는 480px 정적 썸네일만 사용해 <b>CPU/GPU 점유율 ~0%</b>로 쾌적하게 편집하고, <b>실제 회중 송출창(F4)과 전체화면은 항상 4K 60fps 풀옵션</b>으로 송출됩니다.
                              <br />• <b>[모션프리뷰(20fps)] 전환</b>: 콘솔 미리보기에서도 움직임을 확인하고 싶을 때 누르면 640×360 20fps 경량 모션으로 부담 없이 확인합니다.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1`}>
                              <b className="block">슬라이드 포커스 인·아웃 (Spotlight)</b>
                              <p className={ui.subSize}>
                                <b>[포커스 IN]</b>(배경 블러·어둡기 강화 + 자막 줌인), <b>[포커스 OUT]</b>(자막 숨김 + 4K 배경 100% 개방), <b>[시네마]</b>(영화관 레터박스)를 버튼 1번으로 부드럽게 전환합니다.
                              </p>
                            </div>
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1`}>
                              <b className="block">레이어 칸 쪼개기 (6종 방송 구도)</b>
                              <p className={ui.subSize}>
                                단일 · 좌우 · 상하 · <b>L자 방송형(3분할)</b> · 4분할 · PIP 창 구도로 메인 자막 옆에 주보 프리뷰·대형 시계·카운트다운·초청장을 동시 송출합니다.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 4: 4화면 송출 · OBS 크로마키 · 무선 폰 리모컨 · 간편모드 */}
                      {demoLiveTab === 'screens' && (
                        <div className="space-y-3">
                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2`}>
                            <div className="text-[13.5px] font-black">1. 4화면 실시간 동기화 + OBS 유튜브 하단 자막(Lower-Third)</div>
                            <p className={ui.subSize}>
                              • <b>회중 송출창 (단축키 F4)</b>: 듀얼 모니터 연결 시 2번 화면(87인치 TV/프로젝터)에 자동 배치됩니다. 화면 <b>더블클릭으로 전체화면</b>, 예배 시작 전 <b>화면 1회 클릭으로 오디오 잠금 해제</b>를 해주세요.<br />
                              • <b>무대 프롬프터</b>: 강단 태블릿에 현재 자막·다음 자막(NEXT)·실시간 시계·<b>PPTX 발표자 노트</b>·방송실 비공개 호출 메시지가 크게 뜹니다.<br />
                              • <b>유튜브·OBS 하단 자막 창 (장면구성 매트릭스)</b>: 우측 <b>[장면·OBS]</b> 탭에서 <b>[본당=악보 / 방송=하단자막]</b>을 선택하고 창을 열면, 슬라이드 1번 넘김으로 본당 TV엔 악보가, 유튜브/OBS 방송엔 그린·마젠타·투명 크로마키 하단 가사만 동시에 송출됩니다.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="text-[13px] font-black">2. 무선 폰 리모컨 &amp; 어르신 [큰버튼] 모드</div>
                              <p className={ui.subSize}>
                                같은 계정으로 스마트폰 접속 또는 <b>[폰 리모컨]</b> 링크를 열면 좌우 스와이프 넘김, 사도신경/주기도문 1탭 점프, 긴급 속보, 멘트 덕킹, <b>강단에서 말로 성경 구절 즉시 띄우기</b>까지 제어합니다. 어르신·새벽예배 인도자는 상단 <b>[큰버튼]</b>을 켜면 초대형 4버튼 모드로 바뀝니다.
                              </p>
                            </div>
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="text-[13px] font-black">3. 새벽기도회 · 1인 진행 초간편 모드</div>
                              <p className={ui.subSize}>
                                방송 담당자가 없는 새벽기도회나 소그룹 예배에서는 상단 <b>[간편모드]</b>를 켜세요. <b>① 예배 선택 → ② 말로 성경 말씀 입력 → ③ 이 화면 그대로 전체화면 송출</b> 3단계만으로 혼자서도 완벽하게 진행합니다.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 5: 예배 프로필 · 주간 10초 채우기 · 단축키 & 체크리스트 */}
                      {demoLiveTab === 'keys' && (
                        <div className="space-y-3.5">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="text-[13px] font-black">예배 프로필 프리셋 &amp; 주간 10초 채우기</div>
                              <p className={ui.subSize}>
                                배경·폰트·칸 쪼개기·장면구성을 완벽히 맞춘 뒤 <b>[도구 허브 → 예배 프로필 저장]</b>으로 저장해 두면(PC폴더 <code>presets/</code> 동시 백업), 다음 주에는 프로필을 불러온 뒤 <b>[주간 10초 채우기]</b>에서 날짜·설교제목·성경본문·대표기도자·헌금위원·광고만 입력해 모든 슬라이드를 1클릭 치환합니다.
                              </p>
                            </div>
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="text-[13px] font-black">긴급 속보 자막 · 노래방 · 음향 페이드/덕킹</div>
                              <p className={ui.subSize}>
                                • <b>긴급자막</b>: <code>PROGRAM</code> 하단 <b>[긴급자막]</b>으로 차량 이동·보호자 호출을 뉴스 속보 티커로 송출(자주 쓰는 멘트 저장 가능).<br />
                                • <b>음향 제어</b>: <b>[페이드 IN / OUT]</b>(2초 스무스 볼륨 페이드)와 <b>[멘트덕킹]</b>(기도·멘트 시 배경음 자동 16% 감쇄)을 상시 컨트롤 바에서 즉시 조작합니다.
                              </p>
                            </div>
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2.5`}>
                            <div className="text-[13px] font-black">방송실 필수 단축키 &amp; 주일 예배 5분 전 최종 점검표</div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11.5px]">
                              <div className={`p-2 rounded border ${ui.card}`}><b className="font-mono block">→ / ← 방향키</b>다음 / 이전 슬라이드</div>
                              <div className={`p-2 rounded border ${ui.card}`}><b className="font-mono block">Space 바</b>노래방 가사 다음 줄</div>
                              <div className={`p-2 rounded border ${ui.card}`}><b className="font-mono block">F4 / Ctrl+K</b>회중창 열기 / 도구 허브</div>
                              <div className={`p-2 rounded border ${ui.card}`}><b className="font-mono block">B · C · L · W</b>검은 · 숨김 · 로고 · 대기</div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5 pt-1 text-[11px]">
                              {[
                                '1. PC폴더 연결·새로고침',
                                '2. F4 회중창 2번 TV 배치',
                                '3. 회중창 1회 클릭(오디오)',
                                '4. 콘솔 [경량프리뷰] 확인',
                                '5. 폰 리모컨 동기화 확인'
                              ].map((chk) => (
                                <div key={chk} className={`px-2.5 py-1.5 rounded-lg border font-bold ${ui.card}`}>
                                  ✓ {chk}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [신설 챕터 C-2] 해성교회 뮤직 & VJ 스튜디오 Pro v5 완벽 매뉴얼     */}
                {/* ================================================================= */}
                {activeTab === 'musicStudioGuide' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <div className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                            HAESUNG MUSIC &amp; VJ STUDIO PRO v5 · WORSHIP DAW MANUAL
                          </div>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                            해성교회 뮤직 &amp; VJ 스튜디오 — 초기 HD 음원 세팅 · 7채널 콘솔 · 콘티/악보 완벽 가이드
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {[
                            { id: 'setup', label: '1. 초기 HD음원 세팅' },
                            { id: 'mixer', label: '2. 7채널·드론패드' },
                            { id: 'pro', label: '3. PRO연주·패턴랩' },
                            { id: 'conti', label: '4. 콘티·MR·악보분리' },
                            { id: 'vj', label: '5. VJ·WAV 앱연동' }
                          ].map((mt) => (
                            <button
                              key={mt.id}
                              type="button"
                              onClick={() => setDemoMusicTab(mt.id)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-colors ${
                                demoMusicTab === mt.id ? ui.pillActive : ui.ghostBtn
                              }`}
                            >
                              {mt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* TAB 1: 초기 HD 음원 세팅 & 커스텀 로컬 샘플 폴더 */}
                      {demoMusicTab === 'setup' && (
                        <div className="space-y-4">
                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-3`}>
                            <div className="flex items-center gap-1.5 text-[13.5px] font-black">
                              <Headphones className="w-4 h-4 text-[#2F5233] dark:text-emerald-400" />
                              <span>STEP 1. 75개 스튜디오 HD 멀티샘플 오프라인 로컬 설치 (최초 1회 · 약 15초)</span>
                            </div>
                            <p className={ui.subSize}>
                              뮤직 스튜디오는 <b>1순위 로컬 HD(<code>public/samples/</code>) → 2순위 브라우저 IndexedDB 캐시 → 3순위 오픈소스 CDN → 4순위 물리 모델링 DSP</b> 순서로 자동 동작합니다.
                              아래 파이썬 스크립트를 최초 1회 실행해 두면 <b>Salamander C5 그랜드 피아노 · 빈티지 로즈 EP · 재즈/픽 베이스 · 스틸/나일론 통기타 · 클린 일렉 · 어쿠스틱 드럼 킷</b> 총 75개 실제 악기 음원이 PC 로컬에 영구 저장되어 인터넷 없이도 지연 0ms로 연주됩니다.
                            </p>
                            <CopyCodeBox
                              title="75개 스튜디오 HD 실제 악기 멀티샘플 1회 로컬 다운로드 (QT_App 루트)"
                              badge="Python 표준내장"
                              code={'cd "$HOME\\Desktop\\QT_App"\npython scripts/download_studio_samples.py'}
                              note="완료 후 앱을 새로고침하고 상단 헤더에 초록색 [LOCAL HD (75)] 배지가 켜지면 초기 세팅 100% 성공입니다!"
                              isDark={isDark}
                            />
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2.5`}>
                            <div className="text-[13.5px] font-black">STEP 2. 내 PC에 보유한 커스텀 WAV/MP3 샘플 폴더 직접 연결하기 ([폴더] 버튼)</div>
                            <p className={ui.subSize}>
                              별도로 보유한 고음질 피아노·드럼·기타 원샷 샘플이 있다면 뮤직 스튜디오 우측 상단 <b>[폴더]</b> 버튼을 눌러 PC 폴더를 바로 연결할 수 있습니다. 파일명의 음정과 폴더명을 자동 분석해 해당 악기 슬롯에 즉시 장착합니다.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]">
                              <div className={`p-3 rounded-lg border ${ui.card}`}>
                                <b className="block mb-1 font-mono text-[#2F5233] dark:text-emerald-400">음정 악기 폴더·파일명 규칙</b>
                                <p className={ui.textSub}>
                                  폴더명: <code>piano_grand</code>, <code>piano_rhodes</code>, <code>bass_finger</code>, <code>acoustic_steel</code>, <code>electric_clean</code><br />
                                  파일명: <code>C3.wav</code>, <code>Fs4.mp3</code>, <code>Eb5.wav</code> (음이름+옥타브 자동 파싱)
                                </p>
                              </div>
                              <div className={`p-3 rounded-lg border ${ui.card}`}>
                                <b className="block mb-1 font-mono text-[#2F5233] dark:text-emerald-400">드럼 킷 폴더·파일명 규칙</b>
                                <p className={ui.textSub}>
                                  폴더명: <code>drums</code><br />
                                  파일명 키워드: <code>kick/bd</code>, <code>snare/sd</code>, <code>hat/hh</code>, <code>open/hho</code>, <code>clap</code>, <code>tom1</code>, <code>tom3</code>, <code>crash</code>
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 2: 7채널 믹서 콘솔 · Tonic 드론 패드 · 정통 워십 프리셋 */}
                      {demoMusicTab === 'mixer' && (
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className={`p-4 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="text-[13px] font-black">1. 상용 SSL급 7채널 콘솔 (6악기 + 7번 MASTER BUS)</div>
                              <p className={ui.subSize}>
                                • <b>6대 악기 채널</b>: 모델·주법 선택, <code>REV</code>(홀 리버브), <code>DLY</code>(BPM 동기화 점8분 핑퐁 딜레이), <code>PAN</code>(좌우 정위), 세로 페이더 + 12단 피크 미터, <code>M</code>(뮤트)/<code>S</code>(솔로)/<code>EQ</code>(PRO 직행).<br />
                                • <b>7번 MASTER BUS</b>: 스테레오 L/R 2열 LED + 실시간 <b><code>LUFS</code> 음압 미터</b>(예배·유튜브 적정 기준 <code>-14 LUFS</code>) + <b><code>GLUE</code></b>(버스 컴프레서) · <b><code>WARM</code></b>(저음 따뜻함) · <b><code>AIR</code></b>(고음 개방감) + 2단 브릭월 리미터(클리핑 0%).
                              </p>
                            </div>
                            <div className={`p-4 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="text-[13px] font-black text-[#2F5233] dark:text-emerald-400">
                                2. Sunday Keys 스타일 무한 지속 TONIC DRONE PAD
                              </div>
                              <p className={ui.subSize}>
                                기도회·말씀 멘트 배경에 깔아두는 1-5-8 오픈 5도 워십 드론 패드입니다. <b>[TONIC DRONE PAD ON]</b>을 켜두면 메이저·마이너 어떤 코드를 쳐도 100% 어울리며, 상단 <code>KEY</code>를 바꿀 때마다 <b>1.8초 이퀄파워 크로스페이드</b>로 끊김 없이 자연스럽게 이조됩니다. (<code>VOL</code>·<code>TONE</code>·<code>SHIM</code> 쉬머 실시간 조절)
                              </p>
                            </div>
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2.5`}>
                            <div className="text-[13px] font-black">3. 정통 교회 워십 프리셋 6종 (v5 보이스리딩 &amp; 하프타임 그루브)</div>
                            <div className="overflow-x-auto">
                              <table className={`w-full text-left border-collapse text-[11.5px] border ${ui.border}`}>
                                <thead>
                                  <tr className={isDark ? 'bg-white/5' : 'bg-slate-100'}>
                                    <th className={`p-2 font-bold border-b border-r ${ui.border} whitespace-nowrap`}>프리셋</th>
                                    <th className={`p-2 font-bold border-b border-r ${ui.border} whitespace-nowrap`}>BPM / KEY</th>
                                    <th className={`p-2 font-bold border-b ${ui.border}`}>편곡 특징 및 추천 용도</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {[
                                    ['기도회 · 딥 앰비언트', '66 / Key D', '웜 펠트 피아노 + 힐송 쉬머 패드 + 볼륨 스웰 기타 (Bethel 스타일 · 통성/묵상 기도)'],
                                    ['주일 찬양 · 모던 워십 발라드', '72 / Key G', 'Salamander 그랜드 서정 아르페지오 + 공간감 있는 6인조 풀밴드 (마커스·어노인팅 스타일)'],
                                    ['청년 2030 · 모던 워십 앤섬', '116 / Key E', '하프타임 백비트 + 8비트 플로어탐 드라이브 + 힐송 점8분 딜레이 기타 (Elevation·제이어스 스타일)'],
                                    ['하나바이블 · 밝은 어쿠스틱', '98 / Key F', '화사한 그랜드 + 스틸 통기타 스트럼 + 담백한 어쿠스틱 그루브 (유치부·유초등부 찬양)'],
                                    ['초청장 · 따뜻한 어쿠스틱 EP', '76 / Key D', '빈티지 로즈 EP + 나일론 핑거피킹 + 로파이 드럼 (모바일 초청장·대기 배경음)'],
                                    ['새벽예배 · 순수 그랜드 묵상', '62 / Key F', '드럼 없이 Salamander C5 그랜드 서정 반주 + 은은한 홀 패드 (새벽기도회·성찬식)']
                                  ].map(([name, bk, desc]) => (
                                    <tr key={name} className={`border-b last:border-b-0 ${ui.border}`}>
                                      <td className={`p-2 font-bold border-r whitespace-nowrap ${ui.border}`}>{name}</td>
                                      <td className={`p-2 font-mono border-r whitespace-nowrap ${ui.border}`}>{bk}</td>
                                      <td className={`p-2 ${ui.textSub}`}>{desc}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 3: PRO 연주 · 6현 기타 지판 · 커스텀 패턴 랩 v5 */}
                      {demoMusicTab === 'pro' && (
                        <div className="space-y-3.5">
                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2`}>
                            <div className="text-[13.5px] font-black">1. PRO 연주 · 6현 기타 지판 · USB MIDI 건반 &amp; DSP 랙</div>
                            <p className={ui.subSize}>
                              • <b>직접 연주</b>: 피아노·신스 선택 시 2옥타브 건반(PC 키보드 <code>A~K</code> · 드럼 패드 <code>1~8</code> · <b>USB MIDI 건반 자동 인식</b>), 통기타·일렉·베이스 선택 시 <b>6현/4현 인터랙티브 기타 지판</b>(코드 폼 표시 + 다운/업 스트럼 버튼)이 자동으로 열립니다.<br />
                              • <b>4마디 코드 진행 &amp; 16-Step 드럼 시퀀서</b>: 마디별 코드를 자유롭게 바꾸고 드럼 스텝을 찍은 뒤 우측 <b>DSP 랙(ADSR · Cutoff · Tube Drive · Hall Reverb · Dotted-8 Delay · 3-Band EQ)</b>에서 음색을 다듬어 나만의 템플릿으로 저장할 수 있습니다.
                            </p>
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2.5`}>
                            <div className="text-[13.5px] font-black text-[#2F5233] dark:text-emerald-400">
                              2. 알고리즘 패턴 랩 v5.0 — 풀 커스텀 편집 · 그루브 튜닝 · 내 패턴 저장
                            </div>
                            <p className={ui.subSize}>
                              고정 프리셋에 머무르지 않고 직접 뜯어고쳐 나만의 예배 인트로·아르페지오·리듬 패턴을 만드는 제너레이티브 시퀀서입니다. 기본값인 <b>[화음 퀀타이즈 (불협 0%)]</b>로 현재 곡 코드에 100% 어울리는 협화음만 발음합니다.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11.5px]">
                              <div className={`p-3 rounded-lg border ${ui.card}`}>
                                <b className="block mb-1">Star Patterns (7×7)</b>
                                <span className={ui.textSub}>셀 클릭 토글 + 좌측 <code>-/+</code> 행별 반음 튜닝 + <b>좌우/상하 반전 · 90° 회전 · 랜덤 생성</b> 원클릭 변형</span>
                              </div>
                              <div className={`p-3 rounded-lg border ${ui.card}`}>
                                <b className="block mb-1">Number Patterns</b>
                                <span className={ui.textSub}><b>행 수(3~6행)</b> 조절 · 셀 좌클릭 <code>+1</code> / 우클릭 <code>0(쉼표)</code> · <b>Custom Sequence</b>로 <code>1 3 5 3 0 5</code> 숫자열 직접 입력</span>
                              </div>
                              <div className={`p-3 rounded-lg border ${ui.card}`}>
                                <b className="block mb-1">Tree Traversal</b>
                                <span className={ui.textSub}><b>[경로 추가]</b>로 노드(A~G)를 클릭해 나만의 순회 멜로디 생성 + 노드별 반음 튜닝 &amp; 건너뛰기(Mute)</span>
                              </div>
                            </div>
                            <p className={ui.subSize}>
                              • <b>공통 그루브 랙</b>: <code>FLOW</code>(정방향 → / ← 역방향 / ↔ 왕복 / 랜덤) · <code>옥타브(-1~+2)</code> · <code>음 길이 Gate(15~180%)</code> · <code>스윙(0~60%)</code> · <code>강약</code>을 실시간 조절하고 하단 <b>[내 패턴 저장]</b>으로 영구 보관하거나 <b>[드럼 시퀀서 전송]</b>으로 바로 보낼 수 있습니다.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* TAB 4: 콘티 분석 · Moises급 MR 연습 데크 · A4 악보 단 자동 분리 */}
                      {demoMusicTab === 'conti' && (
                        <div className="space-y-3.5">
                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2`}>
                            <div className="text-[13.5px] font-black">1. 찬양 음원(MP3/WAV) DSP 자동 분석 &amp; Moises 스타일 연습 데크</div>
                            <p className={ui.subSize}>
                              <b>[콘티 · 악보]</b> 탭에서 <b>[음원(MP3/WAV) 분석]</b>으로 찬양 음원을 올리면 서버 비용 0원으로 브라우저 DSP가 즉시 분석합니다:
                              <br />• <b>자동 추출 항목</b>: Novelty 에너지 변화 기반 <b>송폼 구간 분할(Intro/V1/V2/C/Inst/B/O) · BPM · 원곡 키 · 구간별 4코드 진행(Chromagram)</b>.
                              <br />• <b>팀 키 자동 이조</b>: <code>원곡 키 → 팀 악보 키</code>를 바꾸면 모든 구간의 코드 칩이 반음 수에 맞춰 즉시 자동 이조됩니다.
                              <br />• <b>실시간 연습 데크</b>: 재생 속도(<code>0.75x / 0.85x / 1.0x / 1.15x</code> 음정 보존) · 구간별 <b>[루프]</b> A-B 무한 반복 · <b>실시간 <code>MR (보컬감쇄)</code> / <code>보컬 집중</code> / <code>리듬·베이스</code> 필터</b> 전환 · 각 구간 <b>[믹서 연동]</b> 1클릭 합주!
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="text-[13px] font-black text-[#2F5233] dark:text-emerald-400">
                                2. A4 악보 오선 단(System) 자동 분리 → 예배 자막 전송
                              </div>
                              <p className={ui.subSize}>
                                <b>[악보 자동 분리]</b>로 찬양 악보 이미지(PNG/JPG)를 올리면 <b>수평 잉크 투영 알고리즘</b>이 오선 단별로 자동 절단합니다. 민감도 슬라이더로 단 경계를 미세 조정하고 각 단에 송폼 배지·세션 메모를 적은 뒤 <b>[예배 자막으로 전송]</b>을 누르면 <b>예배 자막·송출</b> 큐시트에 슬라이드로 바로 들어갑니다.
                              </p>
                            </div>
                            <div className={`p-3.5 rounded-xl border ${ui.subCard} space-y-1.5`}>
                              <div className="text-[13px] font-black">3. 찬양팀 카톡 공유 &amp; 고화질 콘티 카드 PNG</div>
                              <p className={ui.subSize}>
                                편집을 마친 콘티는 상단 <b>[단톡방 복사]</b>(이조된 코드·강약 그래프·세션 메모 포함 텍스트)로 찬양팀 방에 바로 공유하거나, <b>[PNG 카드]</b> 버튼으로 1080px 인쇄·모바일용 콘티 이미지를 내려받을 수 있습니다.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 5: 시네마틱 VJ 스테이지 & 44.1kHz WAV 앱 4대 라우팅 */}
                      {demoMusicTab === 'vj' && (
                        <div className="space-y-3.5">
                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2`}>
                            <div className="text-[13.5px] font-black">1. 오디오 반응형 시네마틱 VJ 스테이지</div>
                            <p className={ui.subSize}>
                              <b>[VJ 스테이지]</b> 탭은 현재 재생 중인 반주·드론 패드의 저음/중음/고음 주파수에 실시간 반응하는 무대 비주얼을 60fps로 렌더링합니다. 하단 바에서 무대 중앙 타이틀과 성경 말씀 오버레이를 수정하고, <code>REACT</code> 반응 민감도·<code>킥펄스</code>·6대 악기 라이브 토글을 조작하며 전체화면으로 띄울 수 있습니다.
                            </p>
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.subCard} space-y-2.5`}>
                            <div className="text-[13.5px] font-black">2. 44.1kHz 마스터 WAV 렌더링 &amp; 해성교회 앱 4대 원클릭 라우팅 ([연동 · WAV])</div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]">
                              {[
                                { t: '① 예배 자막 BGM 전송', d: 'BroadcastChannel로 [예배 자막·송출] 오디오 믹서에 즉시 장착되어 기도·헌금 배경음으로 바로 재생됩니다.' },
                                { t: '② 모바일 초청장 BGM 연결', d: '렌더링한 44.1kHz WAV를 [모바일 초청장 OS]의 전용 배경음악으로 자동 연동 저장합니다.' },
                                { t: '③ 하나바이블 공과 BGM 저장', d: '유치부 공과·율동 전용 보관함에 영구 저장해 주일 공과 활동 시간에 반복 활용합니다.' },
                                { t: '④ 44.1kHz WAV 파일 저장', d: 'PC 로컬로 스테레오 WAV 파일을 내려받아 다빈치 리졸브 영상 편집이나 방송실 PC에 보관합니다.' }
                              ].map((rt) => (
                                <div key={rt.t} className={`p-3 rounded-lg border ${ui.card}`}>
                                  <b className="block mb-0.5">{rt.t}</b>
                                  <span className={ui.textSub}>{rt.d}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [신규 챕터 D] 학생·청년 라운지 (청년 대화장) 소통 가이드            */}
                {/* ================================================================= */}
                {activeTab === 'haesungLoungeGuide' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <div className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                            HAESUNG YOUTH &amp; STUDENT FELLOWSHIP LOUNGE
                          </div>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                            학생·청년 라운지 (청년 대화장) — 주중 은혜·기도·소모임 소통 가이드
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {[
                            { id: 'chat', label: '1. 자유 대화장 · 피드' },
                            { id: 'prayer', label: '2. 기도 나눔 · 말씀 질문' },
                            { id: 'notice', label: '3. 수련회 · 소그룹 공지' }
                          ].map((lt) => (
                            <button
                              key={lt.id}
                              type="button"
                              onClick={() => setDemoLoungeTab(lt.id)}
                              className={`px-2.5 py-1 rounded-md text-[11.5px] font-bold border cursor-pointer transition-colors ${
                                demoLoungeTab === lt.id ? ui.pillActive : ui.ghostBtn
                              }`}
                            >
                              {lt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={`p-4 rounded-lg border ${ui.subCard} space-y-2.5`}>
                        {demoLoungeTab === 'chat' && (
                          <>
                            <div className="text-[13.5px] font-black">1. 주일 이후에도 이어지는 우리만의 따뜻한 청년 대화장</div>
                            <p className={ui.subSize}>
                              주일 예배와 소그룹 모임이 끝난 뒤에도 평일 학교·직장 생활 속 감사한 순간, 함께 나누고 싶은 찬양, 소소한 일상을 편하게 올리고 댓글로 안부를 주고받습니다.
                              외부 SNS와 달리 <b>해성교회 공동체 지체들만 참여하는 안전한 공간</b>이므로 학업·진로·신앙 고민을 진솔하게 나눌 수 있습니다.
                            </p>
                          </>
                        )}
                        {demoLoungeTab === 'prayer' && (
                          <>
                            <div className="text-[13.5px] font-black">2. 중보기도 요청 &amp; 주일 설교·성경 질문 스레드</div>
                            <p className={ui.subSize}>
                              시험·취업·건강·가정 등 함께 기도가 필요한 제목을 올리면 지체들과 담당 교역자·리더들이 댓글과 공감으로 함께 중보합니다.
                              주일 설교나 성경을 읽다 궁금한 점이 생겼을 때도 대화장에 질문을 남기면 서로의 묵상과 목사님의 권면을 함께 나눌 수 있습니다.
                            </p>
                          </>
                        )}
                        {demoLoungeTab === 'notice' && (
                          <>
                            <div className="text-[13.5px] font-black">3. 수련회 · 특송 · 소그룹 번개 모임 공지 &amp; 초청장 연동</div>
                            <p className={ui.subSize}>
                              청년부·학생부 임원단은 수련회 안내, 토요 기도회, 연합 모임 일정을 라운지 상단에 공지해 모든 부원이 놓치지 않게 공유할 수 있습니다.
                              새친구 초청 주일이나 수련회 홍보 시에는 <b>[모바일 초청장 OS]</b>에서 만든 릴스형 초청장 링크를 라운지에 올려 지체들이 각자 친구들에게 바로 전달하도록 연계하세요.
                            </p>
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11.5px]">
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1">1. 대화장 첫 글 작성하기</b>
                          <p className={ui.textSub}>말머리를 고르고 오늘 감사한 일이나 기도제목을 2~3줄로 가볍게 남겨 대화를 시작해 보세요.</p>
                        </div>
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1">2. 아멘 · 공감 댓글 달기</b>
                          <p className={ui.textSub}>먼저 글을 올린 지체들에게 짧은 격려 댓글을 달아주면 공동체 연결감이 빠르게 살아납니다.</p>
                        </div>
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1">3. 개인 QT · 예배노트와 함께 쓰기</b>
                          <p className={ui.textSub}>[예배노트 Pro]에서 캡쳐한 설교 마인드맵이나 [매일 QT] 깨달음을 대화장에 공유해 은혜를 넓혀보세요.</p>
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 0 · 신규] 해성교회 7대 페이지 전체 로직 & 무료 API 연동 센터  */}
                {/* ================================================================= */}
                {activeTab === 'haesungEcosystemGuide' && (
                  <div className="space-y-4">
                    <HaesungEcosystemVisual
                      isDark={isDark}
                      ui={ui}
                      navigateToScreen={navigateToScreen}
                      onSpeak={handleToggleSpeech}
                    />
                    <div ref={apiHubRef} className="scroll-mt-4">
                      <FreeApiAutoMapHub
                        isDark={isDark}
                        ui={ui}
                        onStatusRefresh={() => setApiBadgeTick((n) => n + 1)}
                        navigateToScreen={navigateToScreen}
                      />
                    </div>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 1 · 초고도화] 주보 완전 자동화 시청각 가이드 & 무료 API 허브   */}
                {/* ================================================================= */}
                {activeTab === 'juboStudioGuide' && (
                  <div className="space-y-4">
                    {/* 시청각 4계층 자동화 흐름도 & 생일 엽서 시뮬레이터 */}
                    <JuboAutomationVisual
                      isDark={isDark}
                      ui={ui}
                      onSpeak={handleToggleSpeech}
                    />

                    {/* 무료 Gemini · Supabase API 입력 & 전 페이지 자동 매핑 센터 */}
                    <div ref={apiHubRef} className="scroll-mt-4">
                      <FreeApiAutoMapHub
                        isDark={isDark}
                        ui={ui}
                        onStatusRefresh={() => setApiBadgeTick((n) => n + 1)}
                        navigateToScreen={navigateToScreen}
                      />
                    </div>

                    {/* 4단계 주보 완성 워크플로우 (인터랙티브 탭) */}
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <div className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                            WORKFLOW · 5-MINUTE BULLETIN
                          </div>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                            매주 5분 완성 — 주보 제작 4단계 워크플로우
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {[
                            { id: 'step1', label: '1. 주간·달력' },
                            { id: 'step2', label: '2. 활동지 15종' },
                            { id: 'step3', label: '3. 월간·생일·HWP' },
                            { id: 'step4', label: '4. 양면 인쇄' }
                          ].map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setDemoJuboStep(st.id)}
                              className={`px-2.5 py-1 rounded-md text-[11.5px] font-bold border cursor-pointer transition-colors ${
                                demoJuboStep === st.id ? ui.pillActive : ui.ghostBtn
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={`p-4 rounded-lg border ${ui.subCard} space-y-2.5`}>
                        {demoJuboStep === 'step1' && (
                          <>
                            <div className="text-[13.5px] font-black">1단계. 하나바이블 6과정 불러오기 · 주일 스마트 캘린더 · 예배 순서</div>
                            <p className={ui.subSize}>
                              <b>[주간]</b> 탭 상단에서 저장된 하나바이블 6과정 과목을 고르거나, <b>[공과 사진 올리기]</b>로 교재 사진을 첨부하면 설교 제목·오늘의 말씀·암송 본문·추천 활동지가 자동으로 채워집니다.
                              표지 날짜는 모바일과 PC 모두 깨짐 없는 <b>주일 전용 스마트 캘린더</b>(지난 주 / 이번 주일 / 다음 주 / 직접 입력)로 1초 만에 지정되며, 기준 월이 자동 연동됩니다.
                              설교 제목이 길어도 1부 예배 순서 표의 칸을 절대 넘지 않도록 <b>자동 폰트 축소 및 줄바꿈</b>이 적용되어 있습니다.
                            </p>
                          </>
                        )}
                        {demoJuboStep === 'step2' && (
                          <>
                            <div className="text-[13.5px] font-black">2단계. 출판 학습지 15종 선택 · 랜덤 뽑기 · 교사용 정답 보기</div>
                            <p className={ui.subSize}>
                              <b>[활동지]</b> 탭에서 <b>그림팩 6종</b>(미로 대탐험 4종, 숨은그림찾기 3종, 틀린그림찾기 2세트, 말씀 색칠공부 4종, 가족 보드게임 2종, 신앙 3×3 빙고)과 <b>워크북 7종</b>(말씀 수 세기, 신앙 단어 짝짓기, 그림자 찾기, 패턴 규칙 찾기, 다른 친구 찾기, 숫자 점 잇기, 말씀 글자 찾기), <b>벡터 따라쓰기</b>, <b>직접 이미지 업로드</b>까지 총 15종을 자유롭게 교체할 수 있습니다.
                              <b>[정답 미리보기]</b>를 켜면 교사용 정답을 미리 확인할 수 있으며, 실제 인쇄 시에는 정답 표시가 자동으로 꺼져 학생용으로 깔끔하게 출력됩니다.
                            </p>
                          </>
                        )}
                        {demoJuboStep === 'step3' && (
                          <>
                            <div className="text-[13.5px] font-black">3단계. 월간 섬김 1클릭 동기화 · 캘리그라피 생일 카드 · 원본 HWP 업로드</div>
                            <p className={ui.subSize}>
                              <b>[월간·QR]</b> 탭에서 이달의 사회·찬양·생일자 및 1~4주차 섬김 명단을 입력한 뒤, 해당 주차 우측의 <b>[예배 순서 반영]</b> 버튼을 누르면 1부 예배 순서의 기도·헌금·사회·찬양 담당자가 즉시 채워집니다.
                              겉면 좌측 하단 생일 박스는 <b>생일 축하해요! 붓글씨 캘리그라피</b>와 벡터 케이크·가랜드·풍선 카드로 렌더링되며, 축하 문구는 <b>[고정 정보]</b> 탭에서 언제든 수정할 수 있습니다.
                              상단 <b>[원본 업로드]</b> 모달에서 교회 한글 원본 파일(<code>.hwp</code> / <code>.hwpx</code>)을 올리면 내장된 고화질 그림과 텍스트를 자동 추출해 겉면 마스터·해성교회 공식 로고·새싹 마스코트에 300DPI로 영구 보관(IndexedDB)합니다.
                            </p>
                          </>
                        )}
                        {demoJuboStep === 'step4' && (
                          <>
                            <div className="text-[13.5px] font-black">4단계. 300DPI A4 가로 양면 인쇄 및 PDF 저장 설정</div>
                            <p className={ui.subSize}>
                              우측 상단 <b>[양면 인쇄 / PDF]</b> 버튼을 누르면 인쇄 전용 2페이지(1페이지 겉면 4·1면 / 2페이지 속면 2·3면)가 100% 벡터 해상도로 출력됩니다.
                              브라우저 인쇄 창에서 아래 4가지 옵션만 맞추면 반으로 접었을 때 페이지 순서가 정확히 일치합니다.
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11.5px]">
                              <div className={`p-2 rounded-md border ${ui.card}`}><b className="block">용지 방향</b>가로 (Landscape)</div>
                              <div className={`p-2 rounded-md border ${ui.card}`}><b className="block">양면 인쇄</b>짧은 쪽으로 넘김</div>
                              <div className={`p-2 rounded-md border ${ui.card}`}><b className="block">여백 설정</b>없음 (None)</div>
                              <div className={`p-2 rounded-md border ${ui.card}`}><b className="block">옵션</b>배경 그래픽 켜기</div>
                            </div>
                          </>
                        )}
                      </div>
                    </section>

                    {/* 5탭 구성 요약표 & 모바일 사용 안내 */}
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>5탭 편집 패널 및 모바일 화면 조작 안내</h3>
                      <div className="overflow-x-auto">
                        <table className={`w-full text-left border-collapse text-[12px] border ${ui.border}`}>
                          <thead>
                            <tr className={isDark ? 'bg-white/5' : 'bg-slate-50'}>
                              <th className={`p-2.5 font-bold border-b border-r ${ui.border} w-[120px]`}>탭 / 영역</th>
                              <th className={`p-2.5 font-bold border-b ${ui.border}`}>주요 편집 기능</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[
                              ['주간 탭', '하나바이블 6과정 불러오기·저장, 공과 사진 AI 분석, 주일 전용 스마트 캘린더, 1·2부 예배 순서 전체 편집'],
                              ['활동지 탭', '15종 출판 학습지 선택, 테마 전환, 랜덤 문제 생성, 5×5 단어·보드 미션·따라쓰기 6글자 커스텀, 직접 이미지 업로드'],
                              ['소식 탭', '유치부 소식 5항목 편집 및 인라인 색상 강조 태그([r:빨강] [b:파랑] [o:주황] [p:보라] [g:초록]) 원클릭 삽입'],
                              ['월간·QR 탭', '이달 사회·찬양·생일자, 1~4주차 섬김 표 및 [예배 순서 반영] 동기화, 주제 찬양·암송 말씀 가사 및 유튜브 QR 자동 생성'],
                              ['고정 정보 탭', '교역자·교사 명단, 교회 주소·예배 시간, 생일 카드 캘리그라피 문구, 속면 배너 및 1·2부 예배 항목명 영구 저장'],
                              ['원본 업로드', '.hwp/.hwpx 내장 그림·텍스트 자동 추출, 겉면 마스터·해성교회 공식 로고·새싹 마스코트 300DPI 교체 및 IndexedDB 영구 보관'],
                              ['모바일 조작', '상단 [주보 편집 / A4 미리보기] 전환 바로 좁은 화면에서도 편리하게 편집하며, 좌측 상단 [뒤로가기]·[전체 메뉴]로 즉시 이동']
                            ].map(([col1, col2]) => (
                              <tr key={col1} className={`border-b last:border-b-0 ${ui.border}`}>
                                <td className={`p-2.5 font-bold border-r whitespace-nowrap ${ui.border}`}>{col1}</td>
                                <td className={`p-2.5 ${ui.textSub} leading-relaxed`}>{col2}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>

                    {/* 처음 주보를 맡으신 선생님을 위한  자주 묻는 질문 (Q&A) */}
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>주보  실무 Q&amp;A (실수 방지 체크포인트)</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {[
                          {
                            q: 'Q1. 토요일 밤에 갑자기 대표기도 선생님이 결석하신대요!',
                            a: '출석부에서 결석 처리하거나 주보 [완전자동화 · STT]에서 "이번 주 기도 담당 ○○○ 선생님으로 바꿔줘"라고 10초만 말하세요. 이번 주 주보에만 덮어씌워지고 52주 연간 원본은 그대로 유지됩니다.'
                          },
                          {
                            q: 'Q2. 상단 [초청장]과 [회의·보고] 버튼은 무엇인가요?',
                            a: '주보 스튜디오 우측 상단에서 바로 움직이는 모바일 초청장(christmasInvite)과 회의록·통합 일정·결재 보고선 허브(haesungAdminHub)로 1클릭 이동할 수 있도록 직결해 두었습니다.'
                          },
                          {
                            q: 'Q3. 스킨 6종(기존 + A~E안)을 바꾸면 입력한 내용이 날아가나요?',
                            a: '아니요! 내용(데이터)과 디자인(스킨)이 완전히 분리되어 있어 6종 스킨을 아무리 눌러 바꿔도 설교·순서·소식·생일자 텍스트는 100% 안전하게 유지됩니다.'
                          },
                          {
                            q: 'Q4. Gemini 무료 API 키를 아직 안 넣었는데 주보를 만들 수 있나요?',
                            a: '네, 100% 가능합니다. 52주 CSV 적재, 출석부 생일·결석 연동, 브라우저 마이크 STT, 15종 활동지, 정식 QR, 300DPI 양면 인쇄는 API 키 없이도 0원으로 동작합니다.'
                          }
                        ].map((qa) => (
                          <div key={qa.q} className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                            <div className="text-[12.5px] font-black">{qa.q}</div>
                            <p className={ui.subSize}>{qa.a}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 1-B · 신규] 해성교회 전 부서 모바일 초청장 OS v7      */}
                {/* ================================================================= */}
                {activeTab === 'christmasInviteGuide' && (
                  <div className="space-y-4">
                    {/* 4단계 초청장 제작  워크플로우 */}
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <div className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                            HAESUNG MOBILE INVITE OS v7 · 3-MINUTE HANDOVER
                          </div>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                            움직이는 모바일 초청장 — 4단계  실무 가이드
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {[
                            { id: 'mode', label: '1. 모드·원비디오' },
                            { id: 'photo', label: '2. 포토 6종·프레임' },
                            { id: 'style', label: '3. 폰트·다크모드' },
                            { id: 'share', label: '4. 카톡·주보 QR' }
                          ].map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setDemoInviteStep(st.id)}
                              className={`px-2.5 py-1 rounded-md text-[11.5px] font-bold border cursor-pointer transition-colors ${
                                demoInviteStep === st.id ? ui.pillActive : ui.ghostBtn
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={`p-4 rounded-lg border ${ui.subCard} space-y-2.5`}>
                        {demoInviteStep === 'mode' && (
                          <>
                            <div className="text-[13.5px] font-black">1단계. 원클릭 추천 모드 6종 &amp; 원-비디오(영상 1개로 끝내기)</div>
                            <p className={ui.subSize}>
                              디자인이 막막할 때는 상단의 <b>원클릭 추천 모드 6종</b> 중 행사 분위기에 맞는 프리셋을 고르세요.
                              이미 촬영한 홍보 영상이나 AI 영상이 1개 있다면 <b>[원-비디오]</b> 모드를 켜면 영상 1개만으로 모바일 전체 화면 초청장이 즉시 완성됩니다.
                              열람 방식도 어르신들이 편한 <b>상하 스크롤형</b>과 젊은 부모님·청년부가 좋아하는 <b>좌우 스토리(릴스형)</b>를 1클릭으로 전환할 수 있습니다.
                            </p>
                          </>
                        )}
                        {demoInviteStep === 'photo' && (
                          <>
                            <div className="text-[13.5px] font-black">2단계. 캔바·캡컷급 포토 6종 &amp; 멀티레이어 투명 PNG 프레임</div>
                            <p className={ui.subSize}>
                              단순 사진 나열이 아니라 <b>포토 6종</b>(포스트잇 스크랩북 · 35mm 필름스트립 · 인터랙티브 카드스택 · 매거진 콜라주 · 켄번즈 슬라이드 · 폴라로이드)을 선택해 사진에 생동감을 더합니다.
                              여기에 <b>실사급 멀티레이어 테두리 프레임 6종</b>을 얹거나, 미리 만들어둔 <b>커스텀 투명 PNG 프레임</b>을 업로드해 투명도·맞춤모드를 즉시 검증하며 적용할 수 있습니다.
                            </p>
                          </>
                        )}
                        {demoInviteStep === 'style' && (
                          <>
                            <div className="text-[13.5px] font-black">3단계. 한글·영문 스타일리쉬 폰트 11종 &amp; PC/모바일 실시간 프리뷰</div>
                            <p className={ui.subSize}>
                              성탄·부활절·수련회 무드에 맞는 <b>한글·영문 폰트 11종</b>과 글자 색상·배경 투명도를 슬라이더로 미세 조정합니다.
                              PC와 태블릿에서는 우측 <b>실시간 9:16 캔버스 프리뷰</b>를 보며 바로 수정할 수 있고, 받는 분의 휴대폰이 <b>라이트 모드든 아이폰(iOS) 다크모드든</b> 글자가 깨지거나 안 보이지 않도록 자동 최적화됩니다.
                            </p>
                          </>
                        )}
                        {demoInviteStep === 'share' && (
                          <>
                            <div className="text-[13.5px] font-black">4단계. 학부모 카톡 배포 &amp; 주보 스튜디오 QR 코드 동시 연계</div>
                            <p className={ui.subSize}>
                              초청장을 저장·발행한 뒤 <b>공유 링크를 복사</b>해 학부모 단체 카톡방이나 반별 카톡방에 바로 보내세요.
                              종이 주보에도 함께 실으려면 복사한 초청장 링크를 <b>[교사 음성·부모·큐알]</b> 또는 <b>[주보 스튜디오 → 월간·QR]</b>에 붙여넣어 정식 ISO QR 코드로 인쇄하면 현장 학부모님들이 휴대폰으로 찍어 지인에게 바로 전달할 수 있습니다.
                            </p>
                          </>
                        )}
                      </div>
                    </section>

                    {/* 부서별 초청장 추천 세팅표 */}
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>해성교회 행사별 추천 초청장 조합표</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          {
                            event: '성탄 축하 발표회 (유치부 · 유초등부)',
                            combo: '상하 스크롤 + 폴라로이드 / 35mm 필름스트립 + 멀티레이어 프레임',
                            tip: '아이들 연습 사진 4~6장을 넣고 일시·장소·준비물을 하단 카드로 정리한 뒤 주보 4면 QR에도 함께 실어주세요.'
                          },
                          {
                            event: '친구 초청 주일 · 전도 축제',
                            combo: '좌우 스토리(릴스형) + 원-비디오 + 인터랙티브 카드스택',
                            tip: '15초 짧은 초대 영상을 첫 장에 배치하면 이웃 엄마들이 카톡에서 눌렀을 때 이탈 없이 끝까지 확인합니다.'
                          },
                          {
                            event: '여름 성경학교 · 수련회 안내',
                            combo: '상하 스크롤 + 포스트잇 스크랩북 / 매거진 콜라주',
                            tip: '일정표와 준비물, 장소 안내를 카드별로 깔끔하게 나누고 커스텀 투명 PNG 로고 프레임을 얹어 통일감을 주세요.'
                          },
                          {
                            event: '장년부 · 전교인 절기 특별예배',
                            combo: '상하 스크롤 + 켄번즈 슬라이드 + 명조 세리프 폰트',
                            tip: '어르신도 읽기 편하도록 글자 크기를 넉넉히 키우고 대비가 뚜렷한 컬러 조합으로 설정하세요.'
                          }
                        ].map((row) => (
                          <div key={row.event} className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                            <div className="text-[12.5px] font-black">{row.event}</div>
                            <div className="text-[11px] font-mono font-bold text-[#2F5233] dark:text-emerald-400">{row.combo}</div>
                            <p className={ui.subSize}>{row.tip}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 2 · 강화] 감사 다이어리 Pro & 스티커북 완벽 매뉴얼            */}
                {/* ================================================================= */}
                {activeTab === 'thanksDiaryGuide' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <div className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                            PREMIUM DIGITAL STATIONERY · HOBONICHI INSPIRED
                          </div>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                            감사 다이어리 Pro — 글로벌 1위 다이어리급 7대 혁신 기능
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {[
                            { id: 'daily', label: '초압축 데일리' },
                            { id: 'monthly', label: '먼슬리 다꾸' },
                            { id: 'sketch', label: '3D 그림일기' },
                            { id: 'fiveyear', label: '5년 기록' }
                          ].map((pt) => (
                            <button
                              key={pt.id}
                              type="button"
                              onClick={() => setDemoDiaryPreviewTab(pt.id)}
                              className={`px-2.5 py-1 rounded-md text-[11.5px] font-bold border cursor-pointer transition-colors ${
                                demoDiaryPreviewTab === pt.id ? ui.pillActive : ui.ghostBtn
                              }`}
                            >
                              {pt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={`p-4 rounded-lg border ${ui.subCard} space-y-2`}>
                        {demoDiaryPreviewTab === 'daily' && (
                          <>
                            <div className="font-black text-[13.5px]">모바일 상단 20% 초압축 + 커스텀 분류 &amp; 실천 달성률 바</div>
                            <p className={ui.subSize}>
                              날짜·날씨(맑음/구름/비/눈)·기분·맥체인·5년 기록·사진·복사 버튼을 깔끔한 2줄 헤더로 압축해, <b>모바일 첫 화면에서 바로 오늘의 감사</b>를 적을 수 있습니다. <b>[분류 관리]</b>에서 나만의 감사·기도 분류를 자유롭게 추가·수정·삭제하고, <b>[TODAY&apos;S PLAN]</b>에서 매일 실천 루틴을 불러와 달성률(%)을 확인하세요.
                            </p>
                          </>
                        )}
                        {demoDiaryPreviewTab === 'monthly' && (
                          <>
                            <div className="font-black text-[13.5px]">3열/7열 자유 전환 + 사진 오려붙이기 + 1줄 미니 브러시</div>
                            <p className={ui.subSize}>
                              상단 우측에서 <b>3열(모바일 최적화) / 7열(한 달 한눈에)</b>을 즉시 전환합니다. 달력 위에 직접 그림을 그리거나 폴라로이드·원형 프레임으로 사진을 오려 붙일 수 있으며, 모바일에서는 <b>1줄 초슬림 접이식 미니 브러시 바</b>로 화면 가림 없이 세밀하게 꾸밀 수 있습니다.
                            </p>
                          </>
                        )}
                        {demoDiaryPreviewTab === 'sketch' && (
                          <>
                            <div className="font-black text-[13.5px]">Apple Paper 스타일 3D 책장 넘김 &amp; 8종 종이 질감</div>
                            <p className={ui.subSize}>
                              손가락으로 진짜 종이책처럼 3D 책장을 넘겨보며 지난 그림일기를 감상합니다. 모눈·도트·유선·한지·크라프트 등 <b>8종 종이 재질</b>과 만년필·수채화·파스텔 등 <b>8종 브러시</b>로 그린 작품은 PNG 엽서로 저장해 GTC GRAM에 바로 올릴 수 있습니다.
                            </p>
                          </>
                        )}
                        {demoDiaryPreviewTab === 'fiveyear' && (
                          <>
                            <div className="font-black text-[13.5px]">5년 감사 다이어리 — 과거의 오늘 응답 타임라인</div>
                            <p className={ui.subSize}>
                              상단 <b>[5년 기록]</b> 버튼을 누르면 1~4년 전 바로 오늘 날짜에 적었던 감사, 기도제목, 사진, 그림일기가 타임라인으로 자동 소환됩니다. 과거에 적었던 기도제목이 어떻게 응답되었는지 한눈에 확인하며 큰 감동을 누려보세요.
                            </p>
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <b className="text-[12.5px] block mb-1">우측 8색 JAN~DEC 인덱스 탭</b>
                          <p className={ui.subSize}>캔디·로즈·라떼·말차·오션 등 8가지 컬러 탭을 눌러 원하는 달로 0.1초 만에 점프합니다.</p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <b className="text-[12.5px] block mb-1">IndexedDB 대용량 영구 저장</b>
                          <p className={ui.subSize}>그림일기와 사진 다꾸가 브라우저 용량 제한 없이 안전하게 영구 보관됩니다.</p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <b className="text-[12.5px] block mb-1">오늘의 기록 원클릭 복사</b>
                          <p className={ui.subSize}>작성한 감사와 실천 항목을 복사 버튼 하나로 목장 나눔방이나 가족에게 바로 공유합니다.</p>
                        </div>
                      </div>
                    </section>

                    {/* 다이어리 실전 활용 가이드 (성경 자동완성 · 간증문 · 스티커북) */}
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>다이어리 &amp; 스티커북 실전 활용 포인트</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">1. 데일리 감사 + 성경 구절 자동완성</div>
                          <p className={ui.subSize}>
                            감사 입력창에서 <code>시23:1</code> 또는 <code>창1:1</code> 입력 후 스페이스바를 누르면 개역개정 4판 말씀 본문이 자동 완성됩니다. 맥체인 읽기 기록과도 자연스럽게 이어집니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">2. 커스텀 분류 &amp; 매일 실천 루틴 달성률</div>
                          <p className={ui.subSize}>
                            가정·교회·직장·자녀·건강 등 내 삶에 맞는 감사 분류를 자유롭게 추가하고, <b>TODAY&apos;S PLAN</b> 루틴을 매일 체크해 나만의 신앙 습관 달성률을 관리합니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">3. 사진 다꾸 · 그림일기 · GTC GRAM 공유</div>
                          <p className={ui.subSize}>
                            먼슬리 캘린더와 3D 그림일기에서 사진 프레임 오려붙이기와 8종 브러시 드로잉을 완성한 뒤, PNG 엽서로 저장해 <b>GTC GRAM</b>에 바로 나눌 수 있습니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">4. 간증문 자동 맵핑 &amp; 목장 7일 오토풀링</div>
                          <p className={ui.subSize}>
                            쌓인 감사 기록은 &quot;간증문으로 피워내기&quot; 버튼으로 8단계 구속사 서식에 자동 정렬되며, 목장 모임 날 <b>7일 오토풀링</b>으로 나눔지에 자동 불러올 수 있습니다.
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 3] 예배노트 Pro · 마인드맵 & 원클릭 캡쳐 (100% 보존)         */}
                {/* ================================================================= */}
                {activeTab === 'sermonNotePro' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <div className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                            SERMON MINDMAP &amp; 1-CLICK CAPTURE DEMO
                          </div>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                            설교를 한눈에 보는 마인드맵 &amp; 즉시 카드 캡쳐 체험
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setDemoCaptureToast(true);
                            setTimeout(() => setDemoCaptureToast(false), 2400);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${ui.accentBtn}`}
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>{demoCaptureToast ? 'PNG 이미지 카드 저장됨' : '1-클릭 캡쳐 체험'}</span>
                        </button>
                      </div>

                      <div className={`p-4 rounded-lg border ${ui.subCard}`}>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
                          <button
                            type="button"
                            onClick={() => setDemoMindNode('p1')}
                            className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                              demoMindNode === 'p1' ? ui.pillActive : ui.card
                            }`}
                          >
                            <span className={`text-[10px] font-mono font-bold block ${ui.textMuted}`}>BRANCH 01</span>
                            <span className="text-[12.5px] font-bold">1. 일용할 양식의 은혜</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDemoMindNode('core')}
                            className={`p-3.5 rounded-lg border-2 text-center cursor-pointer transition-colors ${
                              demoMindNode === 'core'
                                ? isDark
                                  ? 'bg-emerald-500/15 border-emerald-400 text-white'
                                  : 'bg-[#EEF5EE] border-[#2F5233] text-slate-900'
                                : ui.card
                            }`}
                          >
                            <span className={`text-[10px] font-mono font-bold block ${ui.textMuted}`}>CORE SERMON</span>
                            <span className="text-[13.5px] font-black block mt-0.5">광야의 만나 (출 16:4)</span>
                          </button>

                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => setDemoMindNode('p2')}
                              className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                                demoMindNode === 'p2' ? ui.pillActive : ui.card
                              }`}
                            >
                              <span className={`text-[10px] font-mono font-bold block ${ui.textMuted}`}>BRANCH 02</span>
                              <span className="text-[12.5px] font-bold">2. 욕심을 내려놓는 안식</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDemoMindNode('apply')}
                              className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                                demoMindNode === 'apply' ? ui.pillActive : ui.card
                              }`}
                            >
                              <span className={`text-[10px] font-mono font-bold block ${ui.textMuted}`}>ACTION</span>
                              <span className="text-[12.5px] font-bold">3. 오늘의 순종 결단</span>
                            </button>
                          </div>
                        </div>

                        <div className={`mt-3 p-3 rounded-lg border ${ui.card} text-[12px]`}>
                          <div className="font-bold mb-0.5">{MINDMAP_DEMO_DETAILS[demoMindNode].title}</div>
                          <p className={`${ui.textSub} leading-relaxed`}>{MINDMAP_DEMO_DETAILS[demoMindNode].desc}</p>
                        </div>
                      </div>
                    </section>

                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                        예배노트 Pro — 왜 모든 성도님이 꼭 써야 할까요?
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">1. 설교 마인드맵 자동 시각화</div>
                          <p className={ui.subSize}>
                            길게 적은 설교 노트를 <b>중심 본문 -&gt; 대지 1·2·3 -&gt; 적용 결단</b> 구조의 마인드맵으로 즉시 변환합니다. 복잡한 설교도 그림처럼 머리에 각인됩니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">2. 원클릭 고화질 카드 캡쳐 &amp; 공유</div>
                          <p className={ui.subSize}>
                            작성한 예배노트와 마인드맵을 <b>[캡쳐 저장]</b> 버튼 하나로 깔끔한 PNG 이미지로 뽑아냅니다. 목장 단톡방, 가족방, <b>GTC GRAM</b>에 1초 만에 올려 은혜를 나누세요.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">3. 음성 받아쓰기 &amp; 성경 구절 자동완성</div>
                          <p className={ui.subSize}>
                            타자가 느리셔도 마이크 버튼으로 설교를 음성 필기할 수 있고, <code>롬8:28</code> + 스페이스바로 성경 본문이 자동 삽입됩니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">4. 적용 트래커 &amp; 지식 은하계 실시간 연동</div>
                          <p className={ui.subSize}>
                            예배노트에서 결단한 한 줄은 <b>[적용 트래커]</b>로 즉시 심어지고, 본문 구절은 <b>[지식 은하계]</b>에 나만의 설교 별자리로 자동 연결됩니다.
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 4] GTC GRAM (100% 보존)                                      */}
                {/* ================================================================= */}
                {activeTab === 'gtcGramGuide' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <div className={`lg:col-span-5 p-4 rounded-xl border ${ui.card} flex flex-col justify-between gap-3`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-[11px] font-black ${ui.pillActive}`}>
                            GT
                          </div>
                          <div>
                            <div className="text-[12.5px] font-bold">좋은나무 성도님</div>
                            <div className={`text-[10.5px] ${ui.textSub}`}>방금 전 · 주일 예배 은혜 나눔</div>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${ui.subCard}`}>GTC GRAM</span>
                      </div>

                      <div className={`rounded-lg p-4 border space-y-2 ${isDark ? 'bg-[#171E2B] border-white/10' : 'bg-[#F4F6F8] border-slate-200'}`}>
                        <span className={`text-[10.5px] font-mono font-bold ${isDark ? 'text-emerald-400' : 'text-[#2F5233]'}`}>
                          #주일예배 #마인드맵캡쳐 #감사다이어리
                        </span>
                        <p className="text-[13px] font-bold leading-snug">
                          &quot;오늘 예배노트 마인드맵 캡쳐해서 올려요! 광야에서도 일용할 양식을 주시는 주님 감사합니다.&quot;
                        </p>
                        <div className="pt-1 flex items-center gap-1.5 text-[10.5px]">
                          <span className={`px-2 py-0.5 rounded border ${ui.card}`}>출애굽기 16:4</span>
                          <span className={`px-2 py-0.5 rounded border ${ui.card}`}>실천 체크 완료</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDemoGramLiked((v) => !v)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 border cursor-pointer transition-colors ${
                              demoGramLiked ? 'bg-rose-600 text-white border-rose-600' : ui.ghostBtn
                            }`}
                          >
                            <Heart className="w-3.5 h-3.5" />
                            <span>아멘 {demoGramLiked ? 25 : 24}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDemoGramBookmarked((v) => !v)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold border cursor-pointer transition-colors ${
                              demoGramBookmarked ? ui.pillActive : ui.ghostBtn
                            }`}
                          >
                            {demoGramBookmarked ? '은혜 저장됨' : '저장'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateToScreen('gtcGram')}
                          className="text-[12px] font-bold text-[#2F5233] dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          피드 열기
                        </button>
                      </div>
                    </div>

                    <div className={`lg:col-span-7 p-4 sm:p-5 rounded-xl border ${ui.card} flex flex-col justify-between gap-4`}>
                      <div className="space-y-1.5">
                        <span className={`text-[10.5px] font-mono font-bold uppercase ${ui.textMuted}`}>
                          GOOD TREE COMMUNITY SNS
                        </span>
                        <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                          GTC GRAM, 우리 교회의 일상이 은혜의 앨범이 됩니다
                        </h3>
                        <p className={ui.bodySize}>
                          세상 SNS의 비교와 피로함 대신, 좋은나무교회 성도님들만 모여 <b>말씀·감사·기도·목장 모임 사진</b>을 안전하게 나누는 거룩한 소통 광장입니다.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="text-[12px] block mb-1">1. 예배노트·다이어리 1초 연동</b>
                          <p className={ui.subSize}>캡쳐한 설교 마인드맵과 감사 다이어리 그림일기를 바로 올려 성도님들과 은혜를 나누세요.</p>
                        </div>
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="text-[12px] block mb-1">2. 목장·부서별 해시태그 소통</b>
                          <p className={ui.subSize}>주일학교, 청년부, 각 목장 모임의 즐거운 사진과 간증을 태그별로 모아볼 수 있습니다.</p>
                        </div>
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="text-[12px] block mb-1">3. 아멘 &amp; 중보 댓글 문화</b>
                          <p className={ui.subSize}>좋아요 대신 따뜻한 아멘과 축복의 댓글로 서로의 신앙을 세워주는 격려의 공간입니다.</p>
                        </div>
                        <div className={`p-3 rounded-lg border ${ui.subCard}`}>
                          <b className="text-[12px] block mb-1">4. 릴스 스튜디오 숏폼 업로드</b>
                          <p className={ui.subSize}>릴스 스튜디오에서 만든 말씀 숏폼 영상을 올려 전 교인과 감동을 나눌 수 있습니다.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 5] 지식 은하계 & 구속사 아크 (100% 보존)                      */}
                {/* ================================================================= */}
                {activeTab === 'galaxyGuide' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-4`}>
                      <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${ui.border}`}>
                        <div>
                          <span className={`text-[10.5px] font-mono font-bold uppercase block ${ui.textMuted}`}>
                            INTERACTIVE VISUAL PREVIEW (미리 눌러보세요)
                          </span>
                          <h3 className={`font-black ${ui.titleSize} ${ui.textMain} mt-0.5`}>
                            성경 66권 구속사 교차참조 아크 &amp; 2D·3D 별자리 체험판
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {DEMO_ARCS.map((da, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setDemoArcIdx(idx)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-colors ${
                                demoArcIdx === idx ? ui.pillActive : ui.ghostBtn
                              }`}
                            >
                              예시 {idx + 1}: {da.badge}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="relative w-full h-36 sm:h-44 bg-[#0B1018] rounded-lg border border-slate-800 flex flex-col justify-end p-4 overflow-hidden">
                        <svg viewBox="0 0 600 180" className="w-full h-full overflow-visible">
                          <path d="M 40 150 A 240 120 0 0 1 520 150" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="1.5" />
                          <path d="M 80 150 A 190 95 0 0 1 460 150" fill="none" stroke="rgba(56,189,248,0.22)" strokeWidth="1.5" />
                          <path d="M 140 150 A 160 80 0 0 1 550 150" fill="none" stroke="rgba(52,211,153,0.22)" strokeWidth="1.5" />
                          <path
                            d={demoArcIdx === 0 ? 'M 110 150 A 185 110 0 0 1 480 150' : demoArcIdx === 1 ? 'M 45 150 A 215 125 0 0 1 475 150' : 'M 35 150 A 265 135 0 0 1 565 150'}
                            fill="none"
                            stroke="#F59E0B"
                            strokeWidth="3"
                          />
                          <line x1="20" y1="150" x2="410" y2="150" stroke="#94A3B8" strokeWidth="2.5" />
                          <line x1="416" y1="150" x2="580" y2="150" stroke="#F59E0B" strokeWidth="2.5" />
                          <text x="215" y="170" fill="#CBD5E1" fontSize="11" fontWeight="bold" textAnchor="middle">구약 (39권 · 929장)</text>
                          <text x="498" y="170" fill="#FBBF24" fontSize="11" fontWeight="bold" textAnchor="middle">신약 (27권 · 260장)</text>
                        </svg>
                      </div>

                      <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-2.5`}>
                        <div className={`flex items-center justify-between border-b pb-2 gap-2 ${ui.border}`}>
                          <span className={`px-2 py-0.5 rounded text-[10.5px] font-bold border shrink-0 ${ui.pillActive}`}>
                            {DEMO_ARCS[demoArcIdx].badge}
                          </span>
                          <span className="text-[12.5px] font-bold truncate flex-1">{DEMO_ARCS[demoArcIdx].title}</span>
                          <button
                            type="button"
                            onClick={() => navigateToScreen('galaxy')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold shrink-0 cursor-pointer ${ui.accentBtn}`}
                          >
                            실제 화면 열기
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
                          <div className={`p-2.5 rounded-lg border ${ui.card}`}>
                            <div className="font-bold mb-1">구약 출발: {DEMO_ARCS[demoArcIdx].from}</div>
                            <p className={`text-[11.5px] leading-relaxed ${ui.textSub}`}>{DEMO_ARCS[demoArcIdx].fromText}</p>
                          </div>
                          <div className={`p-2.5 rounded-lg border ${ui.card}`}>
                            <div className="font-bold mb-1">신약 성취: {DEMO_ARCS[demoArcIdx].to}</div>
                            <p className={`text-[11.5px] leading-relaxed ${ui.textSub}`}>{DEMO_ARCS[demoArcIdx].toText}</p>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <div className={`pb-2.5 border-b ${ui.border}`}>
                        <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                          CHAPTER 01. 상단 4가지 보기 버튼 (아크 · 2D · 3D · 나열) 사용법
                        </h3>
                        <p className={`text-[12px] mt-0.5 ${ui.textSub}`}>
                          어르신과 아이들도 상단 버튼 4개만 누르면 성경 우주를 자유자재로 여행할 수 있습니다
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1.5`}>
                          <div className="text-[12.5px] font-bold">1. [아크] 모드 — 구약과 신약을 잇는 황금 무지개 다리</div>
                          <p className={ui.subSize}>
                            창세기 1장부터 요한계시록 22장까지 총 1,189장이 가로선 위에 놓여 있고, 서로 연결된 구절들이 무지개 다리처럼 이어집니다. <b>무지개 선이나 아래 구약/신약 막대바를 손가락으로 문지르면(스크러빙)</b> 연결된 두 말씀이 즉시 하단 카드에 나타납니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1.5`}>
                          <div className="text-[12.5px] font-bold">2. [2D] &amp; [3D] 모드 — 예수님 중심 성경 별자리</div>
                          <p className={ui.subSize}>
                            정중앙의 <b>‘예수 그리스도 코어’</b>를 중심으로 성경 66권, 목사님 설교, 내가 쓴 QT, 히브리어·헬라어 원어가 5중 궤도로 공전합니다. 손가락 두 개로 확대/축소하거나 3D 행성을 지구본처럼 돌려볼 수 있으며, 화면이 벗어났을 땐 <b>[맞춤]</b> 버튼을 누르면 중앙으로 딱 맞춰집니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1.5`}>
                          <div className="text-[12.5px] font-bold">3. 2열 분리 탭 바 — 원하는 보물만 골라 보기</div>
                          <p className={ui.subSize}>
                            2D·3D·나열 모드에서는 상단 2열에 <b>[전체 | 성경 66권 | 설교 아카이브 | 나의 QT·예배노트 | 히브리·헬라 원어]</b> 분리 탭이 나타납니다. 보고 싶은 탭만 누르면 해당 별자리만 환하게 켜집니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1.5`}>
                          <div className="text-[12.5px] font-bold">4. [열기] 본문 직행 &amp; [팝업] 그 자리에서 장 전체 읽기</div>
                          <p className={ui.subSize}>
                            하단 양피지 카드에서 <b>[열기]</b>를 누르면 성경 66권 목록을 거치지 않고 <b>곧바로 해당 성경 장·절 본문으로 직행</b>합니다. 은하계를 떠나지 않고 읽고 싶을 땐 <b>[팝업]</b> 버튼을 누르면 그 자리에서 장 전체가 열리고 해당 절이 노란색으로 하이라이트됩니다.
                          </p>
                        </div>
                      </div>
                    </section>

                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <div className={`pb-2.5 border-b ${ui.border}`}>
                        <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                          CHAPTER 02. 내 QT·설교 실시간 반영 &amp; 나만의 황금 아크 추가하기
                        </h3>
                        <p className={`text-[12px] mt-0.5 ${ui.textSub}`}>
                          내가 오늘 적은 큐티와 예배 노트가 은하계의 새로운 별과 아크로 즉시 탄생합니다
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1 text-[12.5px]">1. 자동 실시간 연동</b>
                          <p className={ui.subSize}>
                            매일 QT, 주일 예배 노트, 성경 묵상 노트를 작성하면 별도 작업 없이도 <b>[나의 QT·설교 연결]</b> 아크와 2D·3D 궤도 별자리에 실시간으로 반영됩니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1 text-[12.5px]">2. [+] 나만의 아크 연결</b>
                          <p className={ui.subSize}>
                            상단 추가 버튼을 누르면 내가 성경을 읽다 발견한 짝꿍 구절(출발 성경 -&gt; 도착 성경)을 나만의 황금 아크로 영구 등록할 수 있습니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1 text-[12.5px]">3. [목록/필터] 66권 핀셋 검색</b>
                          <p className={ui.subSize}>
                            우측 인스펙터(모바일은 상단 <b>[목록]</b> 버튼)에서 출발 성경(예: 창세기)과 도착 성경(예: 요한계시록)을 고르면 두 성경 사이의 연결선만 핀셋처럼 골라 보여줍니다.
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 6] 원어 성경 연구 10-Core 바이블 (100% 보존)                  */}
                {/* ================================================================= */}
                {activeTab === 'interlinearSuite' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3.5`}>
                      <div className={`pb-2.5 border-b ${ui.border}`}>
                        <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                          CHAPTER 01. 원어 인터페이스 6대 핵심 조작 마스터
                        </h3>
                        <p className={`text-[12px] mt-0.5 ${ui.textSub}`}>
                          원어 어순 직역, 4단 조판 모드, 1:1 형태론 뱃지, WEB 영한사전 활용법
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className={`p-3.5 rounded-lg border flex flex-col gap-2 ${ui.subCard}`}>
                          <div className="flex justify-between items-center gap-1 flex-wrap">
                            <span className="text-[12.5px] font-bold">1. 원어 어순 1:1 직역 (Literal Interlinear)</span>
                            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${ui.card}`}>정통 인터리니어</span>
                          </div>
                          <p className={ui.subSize}>
                            한국어 성경의 의역된 어순이 아닌, <b>히브리어/헬라어 원문 어순 그대로 1:1 직독직해</b>를 제공합니다.
                          </p>
                          <div className={`p-2.5 rounded-md border text-[11px] font-mono leading-relaxed ${ui.card}`}>
                            <code>in beginning created God the heavens and the earth</code>
                            <div className={`text-[10.5px] font-sans mt-1 ${ui.textSub}`}>
                              성경 기자가 성령의 감동으로 단어를 배치한 강조의 우선순위가 그대로 드러납니다.
                            </div>
                          </div>
                        </div>

                        <div className={`p-3.5 rounded-lg border flex flex-col gap-2 ${ui.subCard}`}>
                          <div className="flex justify-between items-center gap-1 flex-wrap">
                            <span className="text-[12.5px] font-bold">2. 마소라 4단 조판 스위처 (Typography)</span>
                            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${ui.card}`}>BHS RTL</span>
                          </div>
                          <p className={ui.subSize}>원문 상단 토글 캡슐을 통해 본문 표기 방식을 자유자재로 변경합니다:</p>
                          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                            <div className={`p-2 rounded border ${ui.card}`}><b className="block">[모음부호]</b> 마소라 Niqqud 표준 모음</div>
                            <div className={`p-2 rounded border ${ui.card}`}><b className="block">[자음만]</b> 고대 사본 순수 자음 텍스트</div>
                            <div className={`p-2 rounded border ${ui.card}`}><b className="block">[악센트]</b> 낭송 및 구문론 대휴지 보존</div>
                            <div className={`p-2 rounded border ${ui.card}`}><b className="block">[발음독음]</b> 원어민 한글 음역 낭독 스트림</div>
                          </div>
                        </div>

                        <div className={`p-3.5 rounded-lg border flex flex-col gap-1.5 ${ui.subCard}`}>
                          <div className="flex justify-between items-center gap-1 flex-wrap">
                            <span className="text-[12.5px] font-bold">3. 단어별 1:1 분해 &amp; 형태론 뱃지 (Morphology)</span>
                            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${ui.card}`}>Strongs 1:1</span>
                          </div>
                          <p className={ui.subSize}>
                            어절 카드를 누르면 <b>원문 어형(Inflected)</b>과 <b>사전 원형(Lemma)</b>, <b>Strong&apos;s 번호</b>, <b>문맥 번역어</b>, 그리고 성·수·격 뱃지가 나타납니다. 뱃지를 클릭하면 문법 대백과 사전이 열립니다.
                          </p>
                        </div>

                        <div className={`p-3.5 rounded-lg border flex flex-col gap-1.5 ${ui.subCard}`}>
                          <div className="flex justify-between items-center gap-1 flex-wrap">
                            <span className="text-[12.5px] font-bold">4. 히브리어 7대 어간(Binyan) &amp; 헬라어 시제 신학</span>
                            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${ui.card}`}>Theology</span>
                          </div>
                          <ul className={`text-[11.5px] space-y-1 ${ui.textSub}`}>
                            <li>• <b>Qal(단순능동)</b> vs <b>Piel(강조능동)</b> vs <b>Hiphil(사역능동)</b></li>
                            <li>• <b>Niphal(신적 수동태)</b>: 하나님이 직접 이루시는 불가항력적 구원</li>
                            <li>• <b>Aorist(부정과거)</b>: 십자가 대속과 같이 영단번에 완성된 단회적 사건</li>
                            <li>• <b>Perfect(완료)</b>: 영구히 유효한 은혜의 법적 상태 선언</li>
                          </ul>
                        </div>

                        <div className={`p-3.5 rounded-lg border flex flex-col gap-1.5 ${ui.subCard}`}>
                          <div className="flex justify-between items-center gap-1 flex-wrap">
                            <span className="text-[12.5px] font-bold">5. WEB 인터랙티브 영단어 터치 사전</span>
                            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${ui.card}`}>Lexicon + Audio</span>
                          </div>
                          <p className={ui.subSize}>
                            WEB 성경에서 밑줄 점선이 그어진 영단어를 터치하면 하단 시트가 호출되어 <b>한글 품사, 성경적 구속사 정의, 미국식 원어민 음성(en-US)</b>을 실시간 제공합니다.
                          </p>
                        </div>

                        <div className={`p-3.5 rounded-lg border flex flex-col gap-1.5 ${ui.subCard}`}>
                          <div className="flex justify-between items-center gap-1 flex-wrap">
                            <span className="text-[12.5px] font-bold">6. 1-클릭 QT &amp; 설교노트 원어 주석 주입</span>
                            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${ui.card}`}>0-Click Export</span>
                          </div>
                          <p className={ui.subSize}>
                            단어 상세 카드 하단의 <code>[QT 묵상에 삽입]</code> 또는 <code>[설교노트에 삽입]</code>을 클릭하면 표제어, Strongs, 원형, 문법 주석, 연구자 메모가 당일 일지로 자동 전송됩니다.
                          </p>
                        </div>
                      </div>
                    </section>

                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <div className={`pb-2.5 border-b ${ui.border}`}>
                        <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                          CHAPTER 02. 성경통독 365 ⇄ 맥체인 ⇄ 원어 연구실 직결 파이프라인
                        </h3>
                        <p className={`text-[12px] mt-0.5 ${ui.textSub}`}>본문 끝 [원어] 클릭으로 0.1초 만에 연구실 텔레포트</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <span className="text-[10px] font-mono font-bold text-[#2F5233] dark:text-emerald-400">STEP 01. 말씀 읽기</span>
                          <div className="font-bold text-[13px]">성경통독 365 &amp; 맥체인</div>
                          <p className={ui.subSize}>성경을 읽다가 깊이 알고 싶은 구절 끝의 <b>[원어]</b> 버튼을 터치합니다.</p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <span className="text-[10px] font-mono font-bold text-[#2F5233] dark:text-emerald-400">STEP 02. 인라인 대조</span>
                          <div className="font-bold text-[13px]">3대 역본 &amp; 1:1 원어 인스펙터</div>
                          <p className={ui.subSize}>개역개정·쉬운성경·WEB 영문성경 3단 대조와 단어별 원어 뜻을 즉시 확인하고 <b>[원어연구실]</b>을 누릅니다.</p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <span className="text-[10px] font-mono font-bold text-[#2F5233] dark:text-emerald-400">STEP 03. 심층 주석 &amp; 노트 삽입</span>
                          <div className="font-bold text-[13px]">10대 학술 코퍼스 &amp; QT 전송</div>
                          <p className={ui.subSize}>TSK, 70인역, 매튜 헨리 주석을 열람한 뒤 <b>[QT 묵상에 삽입]</b>으로 내 노트에 쏙 담습니다.</p>
                        </div>
                      </div>
                    </section>

                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <div className={`pb-2.5 border-b ${ui.border}`}>
                        <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                          CHAPTER 03. 10대 글로벌 정밀 학술 코퍼스 활용 매뉴얼
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          { title: '1. TSK 상호교차참조', badge: '34만 구절', desc: "종교개혁자들의 '성경으로 성경을 푸는' 원칙에 따라, 구절 배지를 누르면 해당 성경으로 즉시 이동합니다." },
                          { title: '2. BHS 히브리어 구문론 끊어읽기', badge: 'Atnach 대휴지', desc: '마소라 악센트의 핵심인 Atnach(대휴지) 기호를 기준으로 문장을 전반부와 후반부로 양분하여 구문적 역할을 명확히 해석합니다.' },
                          { title: '3. 70인역(LXX) 3단 원전 대조', badge: 'GNT · LXX · MT', desc: '신약 저자들이 구약을 인용할 때 사용한 70인역 헬라어 본문과 히브리어 마소라 본문의 차이 및 신학적 의도를 비교합니다.' },
                          { title: '4. 고대 아람어 타르굼 & 시리아 페시타', badge: 'Semitic Texts', desc: '초대 셈족 언어권 원전과 한국어 번역을 나란히 제공하여 1세기 회당 낭독 전통과 초대교회 이본 전승을 고찰합니다.' },
                          { title: '5. 요세푸스 1세기 유대 고대사/전쟁사', badge: '1st Century', desc: '헤롯 대왕의 가계도, 로마 총독들의 통치, 성전 파괴 사건 등 복음서와 사도행전의 역사적 현장을 생생히 증언합니다.' },
                          { title: '6. 역사 지리학 & OpenBible GPS', badge: 'Google Satellite', desc: '유적지의 정밀 GPS 좌표를 기반으로 [지도 위성 보기]를 지원하여 지형적·군사적 맥락을 입체 파악합니다.' },
                          { title: '7. 반즈 & JFB 역사문법 강해 주석', badge: '단락별 번역', desc: '원어 문맥 주해와 교리적 의미를 단락 단위로 분할하여 [한국어 번역] 토글로 매끄럽게 열람합니다.' },
                          { title: '8. 매튜 헨리 구속사적 묵상 강해', badge: '청교도 표준', desc: '청교도 대가 매튜 헨리의 영적 통찰과 삶의 실천 권면을 단락 분할로 출력하여 깊은 은혜를 누립니다.' },
                          { title: '9. NET Bible 본문비평 사본학 각주', badge: 'Textual Notes', desc: '최고의 복음주의 학자들이 기록한 번역상 난제, 문법적 이견, 사본학적 차이를 투명하게 밝혀줍니다.' },
                          { title: "10. 이스톤 성경 백과사전 (Easton's)", badge: 'Encyclopedia', desc: '본문에 등장하는 고대 인물, 지명, 제도, 동식물, 고고학적 유물의 의미를 체계적으로 정리합니다.' }
                        ].map((item, i) => (
                          <div key={i} className={`p-3 rounded-lg border ${ui.subCard} flex flex-col gap-1`}>
                            <div className="flex justify-between items-center gap-2 flex-wrap">
                              <span className="font-bold text-[12.5px]">{item.title}</span>
                              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${ui.card}`}>{item.badge}</span>
                            </div>
                            <p className={ui.subSize}>{item.desc}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 7] 원스트림 연동 (100% 보존)                                 */}
                {/* ================================================================= */}
                {activeTab === 'oneStream' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                      <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                        1. 인라인 액션 허브 (QT·설교 작성창 하단 3대 직통 버튼)
                      </h3>
                      <p className={ui.bodySize}>
                        매일 QT와 주일 예배노트 작성창 바로 아래에는 화면을 이동하지 않고도 다른 메뉴로 은혜를 즉시 심어주는 3개의 직통 버튼이 있습니다:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1 text-[12.5px]">트래커에 실천 심기</b>
                          <p className={ui.subSize}>오늘 결단한 행동 목표가 [적용 트래커]에 즉시 심겨 체크할 수 있습니다.</p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1 text-[12.5px]">나의 기도함에 저장</b>
                          <p className={ui.subSize}>묵상 중 떠오른 기도가 [기도 보관함]으로 즉시 전송되어 평생 보관됩니다.</p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <b className="block mb-1 text-[12.5px]">1:1 심층상담 요청</b>
                          <p className={ui.subSize}>어려운 구절이나 신앙 고민이 담당 사역자 상담실로 비공개 접수됩니다.</p>
                        </div>
                      </div>
                    </section>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-1.5`}>
                        <h4 className="font-bold text-[13.5px]">2. 글로벌 사이드시트 서랍장 (화면 이탈 ZERO)</h4>
                        <p className={ui.subSize}>
                          매일 QT와 예배노트 우측 상단의 <code>트래커</code>, <code>기도함</code> 버튼을 누르면, 읽던 성경을 닫지 않고도 우측에서 서랍처럼 열려 바로 확인하고 돌아올 수 있습니다.
                        </p>
                      </section>
                      <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-1.5`}>
                        <h4 className="font-bold text-[13.5px]">3. Q·M·T 3대 루틴 자동 출석 점등</h4>
                        <p className={ui.subSize}>
                          성도가 <b>QT(Q)</b>, <b>맥체인(M)</b>, <b>감사(T)</b>를 기록하면 목장 주간 체크표와 관리자 관제판에 자동으로 출석 불빛이 켜집니다.
                        </p>
                      </section>
                    </div>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 8] 공동체 QT & 목사님 나눔 (100% 보존)                       */}
                {/* ================================================================= */}
                {activeTab === 'qtCommunity' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <div className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-2`}>
                      <span className={`inline-block px-2 py-0.5 rounded text-[10.5px] font-mono font-bold border ${ui.pillActive}`}>STEP 1</span>
                      <h4 className="font-bold text-[14px]">나의 묵상 &amp; 질문 올리기</h4>
                      <p className={ui.subSize}>
                        그날의 본문을 읽으며 깨달은 은혜는 <b>[나의 묵상 나눔]</b>에, 해석이 어려운 구절은 <b>[이 부분이 어려워요]</b>에 적어 올립니다.
                      </p>
                    </div>
                    <div className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-2`}>
                      <span className={`inline-block px-2 py-0.5 rounded text-[10.5px] font-mono font-bold border ${ui.pillActive}`}>STEP 2</span>
                      <h4 className="font-bold text-[14px]">목사님 상단 고정 해설</h4>
                      <p className={ui.subSize}>
                        목사님께서 직접 작성하시는 <b>[오늘의 QT 해석과 권면]</b>이 나눔터 최상단에 고정되어 성도님들의 바른 말씀 이해를 돕습니다.
                      </p>
                    </div>
                    <div className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-2`}>
                      <span className={`inline-block px-2 py-0.5 rounded text-[10.5px] font-mono font-bold border ${ui.pillActive}`}>STEP 3</span>
                      <h4 className="font-bold text-[14px]">공감 하트 &amp; 대댓글 교제</h4>
                      <p className={ui.subSize}>
                        성도님들의 글에 <b>[은혜와 공감]</b>을 누르고 <b>[답글]</b>로 서로를 위로하며 온라인에서도 따뜻한 영적 가족을 경험합니다.
                      </p>
                    </div>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 9] 오늘의 묵상 여정 (100% 보존)                              */}
                {/* ================================================================= */}
                {activeTab === 'pilgrimage' && (
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-center">
                    {[
                      { num: '01', title: '침묵과 정돈', desc: '60초 호흡 침묵' },
                      { num: '02', title: '말씀 직면', desc: '랜덤 성경 말씀' },
                      { num: '03', title: '골방 기도', desc: '연약함 토설과 결단' },
                      { num: '04', title: '중보의 연대', desc: '공동체 중보 릴레이' },
                      { num: '05', title: '안식과 파송', desc: '삶의 자리로 전진' }
                    ].map((st, i) => (
                      <div key={i} className={`p-4 rounded-xl border flex flex-col gap-1 ${ui.card}`}>
                        <span className="text-[11px] font-mono font-bold text-[#2F5233] dark:text-emerald-400">{st.num}</span>
                        <span className="text-[13.5px] font-bold">{st.title}</span>
                        <span className={`text-[11.5px] ${ui.textSub}`}>{st.desc}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 10] 목장 모임 & 7일 오토풀링 (100% 보존)                     */}
                {/* ================================================================= */}
                {activeTab === 'cellManual' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-2`}>
                      <span className={`text-[11px] font-mono font-bold ${isDark ? 'text-emerald-400' : 'text-[#2F5233]'}`}>
                        Today - 7일 오토풀링(Auto-Pulling)
                      </span>
                      <h4 className="font-bold text-[14.5px]">일주일치 내 큐티·감사·기도가 1초 만에 채워집니다</h4>
                      <p className={ui.subSize}>
                        목장 탭에서 <b>[이 내용으로 나눔지 자동 완성하기]</b> 버튼만 누르면 지난 7일 동안 내가 앱에 기록한 말씀 묵상, 감사 일기, 기도 제목이 나눔지 양식에 자동으로 들어옵니다.
                      </p>
                    </div>
                    <div className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-2`}>
                      <span className={`text-[11px] font-mono font-bold ${isDark ? 'text-emerald-400' : 'text-[#2F5233]'}`}>
                        목원 제출 -&gt; 목자 주간 보고서 직결
                      </span>
                      <h4 className="font-bold text-[14.5px]">목원 나눔이 목자 보고서로 자동 취합됩니다</h4>
                      <p className={ui.subSize}>
                        목원들이 <b>[나눔지 제출]</b>을 누르면 목자님의 화면에 식구들의 나눔이 하나로 모이며, 목자님이 <b>[주간 목장 보고서 제출]</b>을 누르면 암호화되어 교역자 관제실로 전달됩니다.
                      </p>
                    </div>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 11] 영적 성장 3단계 파이프라인 (100% 보존)                   */}
                {/* ================================================================= */}
                {activeTab === 'roadmap' && (
                  <div className="space-y-3.5">
                    {roadmapSteps.map((step, idx) => (
                      <section key={idx} className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3`}>
                        <div className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b ${ui.border}`}>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold border ${ui.pillActive}`}>{step.step}</span>
                            <h3 className={`font-black ${ui.titleSize}`}>{step.title}</h3>
                          </div>
                          <span className={`text-[11.5px] font-medium ${ui.textSub}`}>{step.subtitle}</span>
                        </div>
                        <p className={ui.bodySize}>{step.desc}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          {step.pipeline.map((p, pIdx) => (
                            <button
                              key={pIdx}
                              type="button"
                              onClick={() => navigateToScreen(p.link)}
                              className={`p-3 rounded-lg border text-left ${ui.subCard} hover:border-[#2F5233] dark:hover:border-emerald-400 cursor-pointer transition-colors`}
                            >
                              <div className="font-bold text-[12.5px] mb-1 flex items-center justify-between">
                                <span>{p.name}</span>
                                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                              </div>
                              <p className={`text-[11.5px] leading-snug ${ui.textSub}`}>{p.role}</p>
                            </button>
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 12] 상황별 성도 맞춤 처방 솔루션 (100% 보존)                 */}
                {/* ================================================================= */}
                {activeTab === 'context' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {contextCurations.map((item, idx) => (
                      <div key={idx} className={`p-4 sm:p-5 rounded-xl border flex flex-col justify-between gap-3.5 ${ui.card}`}>
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded text-[10.5px] font-bold border ${ui.pillActive}`}>{item.tag}</span>
                            <span className={`text-[11px] font-medium ${ui.textSub}`}>{item.subtitle}</span>
                          </div>
                          <h4 className={`font-black ${ui.titleSize} leading-snug`}>&quot;{item.situation}&quot;</h4>
                          <p className={ui.subSize}>{item.prescription}</p>
                          <div className={`p-3 rounded-lg border ${ui.subCard} space-y-1.5`}>
                            {item.steps.map((st, sIdx) => (
                              <div key={sIdx} className="text-[12px] font-medium flex items-center gap-2">
                                <span className={`w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                                  isDark ? 'bg-emerald-500 text-slate-950' : 'bg-[#2F5233] text-white'
                                }`}>
                                  {sIdx + 1}
                                </span>
                                <span>{st}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateToScreen(item.id)}
                          className={`w-full py-2 rounded-lg text-[12px] font-bold cursor-pointer flex items-center justify-center gap-1.5 ${ui.accentBtn}`}
                        >
                          <span>{item.targetFeature} 바로가기</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 13] 컨트롤허브 & 신앙상담실(Jira·OCR) (100% 보존)            */}
                {/* ================================================================= */}
                {activeTab === 'controlHub' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3.5`}>
                      <div className={`flex items-center justify-between flex-wrap gap-2 pb-2.5 border-b ${ui.border}`}>
                        <div>
                          <span className={`text-[10.5px] font-mono font-bold uppercase block ${ui.textMuted}`}>
                            NEW PASTORAL COUNSELING SUITE (JIRA + CONFLUENCE + OCR)
                          </span>
                          <h3 className={`font-black ${ui.titleSize}`}>
                            신앙 상담실: 목장 상담 -&gt; 사역자 모음함 -&gt; 목사님 권면 오더 -&gt; OCR 스캔
                          </h3>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold border ${ui.pillActive}`}>
                          AES-256 기본 암호화
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">1. 5단계 신앙 위험도 &amp; 카테고리</div>
                          <p className={ui.subSize}>
                            상담 시 <b>Lv.1 평안 ~ Lv.5 위기·긴급심방</b> 5단계 위험도와 6대 주제(기본신앙, 영적시험, 건강, 가정, 직장, 새가족)로 정밀 분류합니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">2. 목자방 공유 &amp; 사역자 보고 모음함</div>
                          <p className={ui.subSize}>
                            목자는 자기 목장 식구를 상담한 뒤 <b>[목자방 공유]</b>로 동역 목자들과 중보를 요청하거나, <b>[사역자 보고]</b>로 전도사·목사님 모음함에 제출합니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">3. 5단 드래그앤드롭 칸반 &amp; 목장 분리뷰</div>
                          <p className={ui.subSize}>
                            PC/태블릿에서는 <b>[상담예정 -&gt; 대기·진행 -&gt; 집중중보 -&gt; 권면·오더 -&gt; 상담완료]</b> 5단 칸반보드로 카드를 끌어다 놓으며, 목장별 스윔레인 분리뷰도 지원합니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">4. 목사님 권면·조언 및 후속 오더</div>
                          <p className={ui.subSize}>
                            목사님이 상담 내역을 보고 <b>[대면심방 / 전도사권면 / 중보기도단 상정 / 목자 2차케어]</b> 오더를 내리면 목자에게 알림이 뜨고, 목자가 조치 후 피드백을 기록합니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">5. A4 고정형 표준 상담카드 인쇄</div>
                          <p className={ui.subSize}>
                            <b>[표준카드 양식/인쇄]</b>를 누르면 모든 사역자와 목자가 동일한 규격으로 쓰는 A4 표준 상담기록카드(빈 양식 또는 작성본)를 즉시 인쇄할 수 있습니다.
                          </p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard} space-y-1`}>
                          <div className="text-[12.5px] font-bold">6. 카메라 OCR &amp; 아이폰 텍스트 스캔</div>
                          <p className={ui.subSize}>
                            종이 상담카드에 손글씨로 상담한 뒤 <b>[OCR 스캔]</b>으로 사진을 찍거나 아이폰 라이브 텍스트로 스캔하면 정규식이 항목별로 자동 분류해 칸을 채워줍니다.
                          </p>
                        </div>
                      </div>
                    </section>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className={`p-4 rounded-xl border ${ui.card} space-y-1`}>
                        <h5 className="font-bold text-[13px]">목장 총괄 관제실 &amp; Q/M/T</h5>
                        <p className={ui.subSize}>전체 목장의 주간 보고서 열람 및 목원별 7일간 큐티(Q)·맥체인(M)·감사(T) 달성표를 실시간 점검합니다.</p>
                      </div>
                      <div className={`p-4 rounded-xl border ${ui.card} space-y-1`}>
                        <h5 className="font-bold text-[13px]">리더십 타겟 공지 배포</h5>
                        <p className={ui.subSize}>전체 성도, 핵심 리더십(목자), 특정 목장, 개별 성도를 지정하여 맞춤형 앱 푸시 공지를 즉시 발송합니다.</p>
                      </div>
                      <div className={`p-4 rounded-xl border ${ui.card} space-y-1`}>
                        <h5 className="font-bold text-[13px]">모바일 목자 전용 출석패드</h5>
                        <p className={ui.subSize}>스마트폰으로 접속한 목자님에게는 주일·수요·금요·목장 출석을 1초 만에 체크하는 모바일 전용 출석부가 열립니다.</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 14] 목회 4종 ERP 상세 매뉴얼 (100% 보존)                     */}
                {/* ================================================================= */}
                {activeTab === 'erpSuite' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-2`}>
                      <h4 className="font-bold text-[14px]">1. 재무·예산 원장 (복식부기 코어)</h4>
                      <p className={ui.subSize}>
                        • <b>대차평균의 원리</b>: 차변 합계와 대변 합계가 1원 단위까지 일치해야 전표가 발행됩니다.
                        <br />• <b>역분개(Audit Trail)</b>: 임의 삭제 대신 마이너스 역분개 전표를 발행해 투명한 회계 감사를 보장합니다.
                      </p>
                    </div>
                    <div className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-2`}>
                      <h4 className="font-bold text-[14px]">2. 전사 사역 공정 관제 (Gantt &amp; Kanban)</h4>
                      <p className={ui.subSize}>
                        • <b>인터랙티브 간트</b>: 막대를 드래그해 일정을 이동·연장하면 후행 일정이 도미노처럼 자동 조정됩니다.
                        <br />• <b>WBS 체크리스트</b>: 세부 과제를 체크할 때마다 전체 사역 달성률(%)이 자동 상승합니다.
                      </p>
                    </div>
                    <div className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-2`}>
                      <h4 className="font-bold text-[14px]">3. 회의록 아카이브 &amp; 전자 직인</h4>
                      <p className={ui.subSize}>
                        • 위원회별 찬성/반대/기권 가결률을 자동 집계하며, <b>[공식 전자 직인 날인]</b>으로 결재 무결성을 확증합니다.
                      </p>
                    </div>
                    <div className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-2`}>
                      <h4 className="font-bold text-[14px]">4. 목회 기도·감사 (Pastoral CRM)</h4>
                      <p className={ui.subSize}>
                        • 전교인의 기도 보관함 데이터와 감사 일기를 통합 타임라인으로 모아 심방 전 사전 진단을 돕습니다.
                      </p>
                    </div>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 15] 릴스 스튜디오 Pro 완벽 바이블 (100% 보존)                */}
                {/* ================================================================= */}
                {activeTab === 'reelsStudioGuide' && (
                  <div className="space-y-4">
                    <section className={`p-4 sm:p-5 rounded-xl border ${ui.card} space-y-3.5`}>
                      <div className={`pb-2.5 border-b ${ui.border}`}>
                        <h3 className={`font-black ${ui.titleSize} ${ui.textMain}`}>
                          CHAPTER 01. V / T / A 엄격 분리 트랙 매트릭스 &amp; 자석 스냅
                        </h3>
                        <p className={`text-[12px] mt-0.5 ${ui.textSub}`}>
                          영상(V1~V4) · 자막(T1~T2) · 오디오(A1~A3) 전용 트랙 분리로 꼬임 없는 편집
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] border ${ui.card}`}>V1 ~ V4</span>
                          <h5 className="font-bold text-[13px] mt-2 mb-1">비디오·사진 트랙</h5>
                          <p className={ui.subSize}>영상, 사진 레이어 적층 및 2분할·4분할 비디오월 멀티 매트릭스 전용 트랙입니다.</p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] border ${ui.card}`}>T1 ~ T2</span>
                          <h5 className="font-bold text-[13px] mt-2 mb-1">성경구절·키네틱 자막 트랙</h5>
                          <p className={ui.subSize}>성경 구절 자동 완성, 타이프라이터·바운스 팝인 모션 자막 전용 트랙입니다.</p>
                        </div>
                        <div className={`p-3.5 rounded-lg border ${ui.subCard}`}>
                          <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] border ${ui.card}`}>A1 ~ A3</span>
                          <h5 className="font-bold text-[13px] mt-2 mb-1">스마트 오디오 더킹 트랙</h5>
                          <p className={ui.subSize}>목소리(A1)가 나올 때 배경음악(A2) 볼륨을 자동으로 -18dB 줄여주는 Fairlight DSP 트랙입니다.</p>
                        </div>
                      </div>
                    </section>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className={`p-4 rounded-xl border ${ui.card} space-y-1.5`}>
                        <span className="text-[12.5px] font-bold">1-클릭 비디오월</span>
                        <p className={ui.subSize}>상하 2분할 릴스, 3단 시네마틱, 2x2 쿼드 비디오월, PIP 화면속화면을 버튼 하나로 자동 배치합니다.</p>
                      </div>
                      <div className={`p-4 rounded-xl border ${ui.card} space-y-1.5`}>
                        <span className="text-[12.5px] font-bold">음성인식 텔레프롬프터</span>
                        <p className={ui.subSize}>촬영 중 대본을 읽어주며 내 목소리를 인식해 타임라인 자막으로 자동 배치합니다.</p>
                      </div>
                      <div className={`p-4 rounded-xl border ${ui.card} space-y-1.5`}>
                        <span className="text-[12.5px] font-bold">AI 마법봉 디렉터</span>
                        <p className={ui.subSize}>9:16 리프레이밍, 3초 후크 줌인, 필름 LUT 색보정을 원클릭으로 자동 완성합니다.</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ================================================================= */}
                {/* [챕터 16] 스마트 꿀팁 모음 (기존 13종 + 주보 2종 = 15종 전체 보존) */}
                {/* ================================================================= */}
                {activeTab === 'tips' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {smartTips.map((tip, i) => {
                      const TipIcon = tip.icon || Lightbulb;
                      return (
                        <div
                          key={i}
                          onClick={() => tip.link && navigateToScreen(tip.link)}
                          className={`p-4 rounded-xl border ${ui.card} hover:border-[#2F5233] dark:hover:border-emerald-400 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className={`w-7 h-7 rounded-lg border flex items-center justify-center ${ui.subCard}`}>
                                <TipIcon className="w-3.5 h-3.5" />
                              </div>
                              <span className="text-[11px] font-bold text-[#2F5233] dark:text-emerald-400 flex items-center gap-0.5">
                                바로 체험 <ChevronRight className="w-3 h-3" />
                              </span>
                            </div>
                            <h3 className="text-[13px] font-bold leading-snug">{tip.title}</h3>
                            <p className={`${ui.subSize} ${ui.textSub} break-keep`}>{tip.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 하단 이전 / 다음 가이드 문서 네비게이터 */}
                <footer className={`pt-4 mt-2 border-t ${ui.border} grid grid-cols-2 gap-3`}>
                  {prevTabMeta ? (
                    <button
                      type="button"
                      onClick={() => selectChapter(prevTabMeta.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${ui.card} hover:border-slate-300 dark:hover:border-white/25`}
                    >
                      <span className={`text-[10.5px] font-mono block ${ui.textMuted}`}>이전 가이드</span>
                      <span className="text-[12.5px] font-bold truncate block mt-0.5">{prevTabMeta.shortLabel}</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  {nextTabMeta ? (
                    <button
                      type="button"
                      onClick={() => selectChapter(nextTabMeta.id)}
                      className={`p-3 rounded-xl border text-right cursor-pointer transition-colors ${ui.card} hover:border-slate-300 dark:hover:border-white/25`}
                    >
                      <span className={`text-[10.5px] font-mono block ${ui.textMuted}`}>다음 가이드</span>
                      <span className="text-[12.5px] font-bold truncate block mt-0.5">{nextTabMeta.shortLabel}</span>
                    </button>
                  ) : (
                    <div />
                  )}
                </footer>
              </>
            )}
          </div>
        </main>
      </div>

      {/* ===================================================================== */}
      {/* 4. 모바일 전용 전체 목차 드로어 (대메뉴·중메뉴 트리 그대로 제공)           */}
      {/* ===================================================================== */}
      {mobileTocOpen && (
        <div onClick={() => setMobileTocOpen(false)} className="fixed inset-0 z-[260] bg-slate-900/50 backdrop-blur-xs lg:hidden flex">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-[280px] max-w-[84vw] h-full border-r flex flex-col overflow-hidden ${ui.sidebar}`}
          >
            <div className={`px-4 py-3 border-b ${ui.border} flex items-center justify-between`}>
              <span className="text-[13.5px] font-black">가이드북 전체 목차 ({GUIDE_TABS.length})</span>
              <button type="button" onClick={() => setMobileTocOpen(false)} className={`p-1 rounded-lg ${ui.textSub}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {GUIDE_GROUPS.map((group) => {
                const groupTabs = group.tabIds.map((id) => GUIDE_TABS.find((t) => t.id === id)).filter(Boolean);
                return (
                  <div key={group.id} className="space-y-1">
                    <div className={`text-[10.5px] font-black uppercase tracking-wider px-2 ${ui.textMuted}`}>{group.title}</div>
                    <div className="space-y-0.5">
                      {groupTabs.map((tab) => {
                        const Icon = tab.icon;
                        const isAct = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => selectChapter(tab.id)}
                            className={`w-full px-2.5 py-2 rounded-lg text-left text-[12.5px] flex items-center gap-2 cursor-pointer ${
                              isAct ? ui.pillActive + ' font-bold border' : `${ui.textSub} hover:bg-slate-100 dark:hover:bg-white/5 font-medium`
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{tab.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 5. 전체 기능 바로가기 찾기 모달 (카테고리 필터 + 가이드/화면 즉시 이동)   */}
      {/* ===================================================================== */}
      {showQuickModal && (
        <div onClick={() => setShowQuickModal(false)} className="fixed inset-0 z-[280] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[680px] max-h-[86vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${ui.card}`}
          >
            <div className={`px-4 py-3 border-b ${ui.border} flex items-center justify-between gap-2`}>
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-[#2F5233] dark:text-emerald-400" />
                <h3 className="text-[14px] font-black">전체 기능 바로가기 찾기</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickModal(false)}
                className={`p-1 rounded-lg cursor-pointer ${ui.textSub} hover:bg-slate-100 dark:hover:bg-white/10`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`px-4 py-2.5 border-b ${ui.border} flex items-center gap-1.5 overflow-x-auto hide-scrollbar`}>
              {['전체', '해성교회', '주보·다이어리', '예배·묵상', '성경 연구', '공동체·소통', '목양·관리'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setQuickCat(cat)}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-bold whitespace-nowrap border cursor-pointer transition-colors ${
                    quickCat === cat ? ui.pillActive : ui.ghostBtn
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredQuickItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.screen} className={`p-3 rounded-xl border ${ui.subCard} flex flex-col justify-between gap-2.5`}>
                    <div className="flex items-start gap-2.5">
                      <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${ui.card}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold truncate">{item.label}</div>
                        <p className={`text-[11px] leading-snug mt-0.5 ${ui.textSub}`}>{item.desc}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShowQuickModal(false);
                          selectChapter(item.guideId);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${ui.ghostBtn}`}
                      >
                        설명 보기
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowQuickModal(false);
                          navigateToScreen(item.screen);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${ui.accentBtn}`}
                      >
                        바로 이동
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}