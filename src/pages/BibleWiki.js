// src/pages/BibleWiki.js (PART 1 — 인물 관계망 1촌 하이라이트 · 연대기 2단 분할 · 예언 KPI · 절기 요일 스위처 · 지도 자동 투어)
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Tooltip, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import ForceGraph2D from 'react-force-graph-2d';
import L from 'leaflet';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  ExternalLink,
  Flame,
  GitBranch,
  Heart,
  Languages,
  Layers,
  Map as MapIcon,
  MapPin,
  Menu,
  Network,
  NotebookPen,
  Pause,
  Play,
  Search,
  Share2,
  Sparkles,
  Sun,
  Target,
  User,
  Volume2,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  SCHOLARLY_SOURCE_REGISTRY,
  normalizeOriginalScript,
  getOriginalTextStyle,
  fetchUnifiedInterlinearVerse
} from '../lib/biblicalExegesisEngine';
import {
  BibleGalaxyArcModal,
  BIBLE_66_CANON,
  extractBibleRefInfo
} from './BibleKnowledgeGalaxy';
import {
  ensureKrv4TxtLoaded,
  getKrv4ChapterVerses,
  splitPericopeAndVerse
} from './Bible';
import bibleData from '../ko_ko.json';
import {
  BIBLE_ABBREV_MAP,
  bookAnalysisData,
  deepChronoData,
  prophecyReportData,
  wikiData,
  holyWeekData,
  masterCharacterDictionary
} from '../data/bibleWikiData';

// =====================================================================
// 1. 고고학 OpenBible GPS 정밀 6대 구속사 여정 데이터셋
// =====================================================================
const COMPREHENSIVE_BIBLE_ROUTES = [
  {
    id: 'route_abraham',
    name: '아브라함의 믿음의 순례 여정',
    color: '#2563EB',
    dashArray: '6, 6',
    places: [
      { id: 'ab_1', name: '갈대아 우르', nameEn: 'Ur of the Chaldees', nameOrig: 'אוּר כַּשְׂדִּים', coords: [30.962, 46.103], region: '메소포타미아 남부', verse: '창세기 11:31', event: '주권적 소명', desc: '우상 숭배의 땅 메소포타미아에서 하나님의 일방적인 은혜로 부름을 받은 구속사의 출발점.' },
      { id: 'ab_2', name: '하란', nameEn: 'Haran', nameOrig: 'חָרָן', coords: [36.864, 39.027], region: '메소포타미아 북부', verse: '창세기 12:4', event: '데라의 죽음과 재출발', desc: '아버지 데라가 죽은 후 본토 친척 아비 집을 완전히 떠나 약속의 땅으로 발걸음을 옮긴 순종의 자리.' },
      { id: 'ab_3', name: '세겜 (모레 상수리)', nameEn: 'Shechem', nameOrig: 'שְׁכֶם', coords: [32.213, 35.281], region: '가나안 중부', verse: '창세기 12:6-7', event: '가나안 첫 단', desc: '약속의 땅에 도착하여 여호와의 나타나심을 경험하고 최초로 여호와의 이름을 부르며 단을 쌓은 성소.' },
      { id: 'ab_4', name: '벧엘과 아이 사이', nameEn: 'Bethel', nameOrig: 'בֵּית־אֵל', coords: [31.930, 35.239], region: '베냐민 산지', verse: '창세기 13:3-4', event: '언약 백성의 정체성', desc: '애굽의 실패를 딛고 돌아와 처음 단을 쌓았던 자리에서 다시금 여호와의 이름을 부르며 신앙을 회복한 곳.' },
      { id: 'ab_5', name: '헤브론 (마므레)', nameEn: 'Hebron', nameOrig: 'חֶבְרוֹן', coords: [31.532, 35.099], region: '유다 산지', verse: '창세기 13:18', event: '언약의 영구 정착지', desc: '조카 롯과 결별한 후 마므레 상수리 수풀에 거하며 막벨라 굴을 매장지로 사서 언약적 소망을 묻은 땅.' },
      { id: 'ab_6', name: '모리아 산', nameEn: 'Mt. Moriah', nameOrig: 'הַר הַמּוֹרִיָּה', coords: [31.778, 35.235], region: '예루살렘 성전산', verse: '창세기 22:2', event: '이삭 번제와 여호와 이레', desc: '독자 이삭을 번제로 바치며 부활의 신앙을 증명한 곳. 하나님이 친히 어린양(예수 그리스도)을 예비하신 십자가의 모형.' },
      { id: 'ab_7', name: '브엘세바', nameEn: 'Beersheba', nameOrig: 'בְּאֵר שֶׁבַע', coords: [31.245, 34.841], region: '네게브 광야', verse: '창세기 21:33', event: '영생하시는 하나님 경배', desc: '에셀 나무를 심고 영원하신 여호와의 이름을 부르며 평화의 언약을 체결한 신앙의 안식처.' }
    ]
  },
  {
    id: 'route_exodus',
    name: '모세의 출애굽과 광야 40년 여정',
    color: '#D97706',
    dashArray: '6, 6',
    places: [
      { id: 'ex_1', name: '라암셋', nameEn: 'Rameses', nameOrig: 'רַעְמְסֵס', coords: [30.800, 31.833], region: '애굽 고센 땅', verse: '출애굽기 12:37', event: '유월절과 출애굽', desc: '어린양의 피로 죽음의 재앙을 넘어가고 430년 노예 생활의 사슬을 끊고 행진을 시작한 구원의 출발점.' },
      { id: 'ex_2', name: '숙곳', nameEn: 'Succoth', nameOrig: 'סֻכֹּות', coords: [30.633, 32.083], region: '동부 국경지대', verse: '출애굽기 13:20', event: '첫 장막', desc: '애굽 국경을 벗어나 광야 길로 접어들며 장막을 치고 하나님의 구름기둥과 불기둥의 인도를 받기 시작한 곳.' },
      { id: 'ex_3', name: '홍해 (마라)', nameEn: 'Marah', nameOrig: 'מָרָה', coords: [29.916, 32.550], region: '수르 광야', verse: '출애굽기 15:23', event: '쓴 물의 치유', desc: '홍해 도하의 감격 직후 마주한 쓴 물 앞에서 한 나무를 던져 물을 달게 하신 치료자 여호와 라파의 계시.' },
      { id: 'ex_4', name: '엘림', nameEn: 'Elim', nameOrig: 'אֵילִם', coords: [29.317, 33.150], region: '시나이 반도', verse: '출애굽기 15:27', event: '오아시스의 쉼', desc: '물샘 열둘과 종려나무 일흔 그루가 예비된 하나님의 풍성한 위로와 안식의 오아시스.' },
      { id: 'ex_5', name: '시내산 (호렙산)', nameEn: 'Mt. Sinai', nameOrig: 'הַר סִינַי', coords: [28.539, 33.975], region: '시나이 반도 남부', verse: '출애굽기 19:2', event: '율법과 성막 수여', desc: '우레와 번개 속에 임재하신 하나님과 시내산 언약을 체결하고 십계명과 성막의 식양을 계시받은 거룩한 산.' },
      { id: 'ex_6', name: '가데스 바네아', nameEn: 'Kadesh Barnea', nameOrig: 'קָדֵשׁ בַּרְנֵעַ', coords: [30.648, 34.420], region: '바란 광야', verse: '민수기 13:26', event: '12정탐꾼과 38년 방랑', desc: '10명의 불신앙 보고로 인해 가나안 입성이 좌절되고 1세대가 광야에서 엎드러지도록 판결받은 영적 분기점.' },
      { id: 'ex_7', name: '모압 평지 (느보산)', nameEn: 'Mt. Nebo', nameOrig: 'הַר נְבוֹ', coords: [31.767, 35.725], region: '요단 동편', verse: '신명기 34:1', event: '모세의 고별과 임종', desc: '신명기 고별 설교를 마치고 약속의 땅을 바라보며 모세가 하나님의 품에 안긴 약속의 문턱.' }
    ]
  },
  {
    id: 'route_joshua',
    name: '여호수아 가나안 정복 전쟁',
    color: '#0D9488',
    dashArray: '5, 5',
    places: [
      { id: 'jos_1', name: '길갈', nameEn: 'Gilgal', nameOrig: 'גִּלְגָּל', coords: [31.880, 35.480], region: '요단 계곡', verse: '여호수아 5:9', event: '수치의 굴러감 & 할례', desc: '요단강을 마른 땅으로 건넌 후 12돌 기념비를 세우고 광야 세대에게 할례를 행하여 애굽의 수치를 굴려버린 진영.' },
      { id: 'jos_2', name: '여리고', nameEn: 'Jericho', nameOrig: 'יְרִיחוֹ', coords: [31.871, 35.444], region: '요단 계곡 서안', verse: '여호수아 6:20', event: '믿음의 함성과 난공불락 함락', desc: '칼과 창이 아니라 7일간 궤를 메고 행진하여 외친 믿음의 함성으로 성벽이 무너져 내린 첫 열매의 승리.' },
      { id: 'jos_3', name: '아이성', nameEn: 'Ai', nameOrig: 'הָעַי', coords: [31.917, 35.258], region: '중부 산지', verse: '여호수아 8:18', event: '아간의 죄와 회복의 승리', desc: '아간의 탐욕으로 패배했으나 죄를 도려낸 후 하나님의 복병 전략으로 온전히 정복한 거룩함의 교훈.' },
      { id: 'jos_4', name: '기브온 (아얄론)', nameEn: 'Gibeon', nameOrig: 'גִּבְעוֹן', coords: [31.848, 35.185], region: '베냐민 지파', verse: '여호수아 10:12', event: '태양이 머문 이적', desc: '아모리 5대 왕 연합군과의 전쟁에서 여호수아의 기도에 응답하사 해와 달이 하늘에 멈추어 선 기적의 전장.' },
      { id: 'jos_5', name: '하솔', nameEn: 'Hazor', nameOrig: 'חָצוֹר', coords: [33.018, 35.568], region: '갈릴리 북부', verse: '여호수아 11:10', event: '북부 동맹군 격파', desc: '북부 가나안 연합군 총사령부인 하솔을 불사르고 가나안 땅의 주요 거점을 완전히 평정한 대승의 자리.' }
    ]
  },
  {
    id: 'route_david',
    name: '다윗의 광야 도피와 왕권 확립',
    color: '#7C3AED',
    dashArray: '4, 4',
    places: [
      { id: 'dav_1', name: '기브아', nameEn: 'Gibeah', nameOrig: 'גִּבְעָה', coords: [31.823, 35.231], region: '사울의 수도', verse: '사무엘상 19:11', event: '사울의 암살 시도 (시 59편)', desc: '사울이 다윗의 집을 지키고 죽이려 할 때 미갈의 도움으로 창문에서 탈출한 도피의 시작.' },
      { id: 'dav_2', name: '가드', nameEn: 'Gath', nameOrig: 'גַּת', coords: [31.699, 34.848], region: '블레셋 평야', verse: '사무엘상 21:13', event: '미친 체함 (시 34, 56편)', desc: '아기스 왕 앞에서 침을 수염에 흘리며 미친 체하여 죽음의 위기를 벗어난 절대 굴욕과 신뢰의 자리.' },
      { id: 'dav_3', name: '아둘람 굴', nameEn: 'Adullam Cave', nameOrig: 'מְעָרַת עֲדֻלָּם', coords: [31.650, 34.996], region: '유다 저지대 셰펠라', verse: '사무엘상 22:1', event: '환난당한 자들의 피난처', desc: '환난당하고 빚진 자 400명이 모여 다윗 왕국의 영적 핵심 정병으로 빚어진 은혜의 도가니.' },
      { id: 'dav_4', name: '엔게디 요새', nameEn: 'Ein Gedi', nameOrig: 'עֵין גֶּדִי', coords: [31.458, 35.388], region: '사해 서안 절벽', verse: '사무엘상 24:4', event: '사울 옷자락과 원수 사랑', desc: '굴속에 들어온 사울을 손수 죽이지 않고 하나님의 공의로운 심판에 온전히 맡긴 언약적 순종.' },
      { id: 'dav_5', name: '시글락', nameEn: 'Ziklag', nameOrig: 'צִקְלַג', coords: [31.385, 34.622], region: '네게브 남단', verse: '사무엘상 30:6', event: '아말렉 침공과 영적 회복', desc: '가족이 포로로 잡혀 백성들이 돌로 치려 할 때 하나님을 힘입고 용기를 얻어 전리품을 탈환한 반전의 땅.' },
      { id: 'dav_6', name: '헤브론', nameEn: 'Hebron', nameOrig: 'חֶבְרוֹן', coords: [31.532, 35.099], region: '유다 산지', verse: '사무엘하 2:4', event: '유다 지파의 왕 대관', desc: '사울 사후 유다 족속의 기름 부음을 받고 7년 6개월간 통치하며 통일 이스라엘의 왕도를 예비한 곳.' },
      { id: 'dav_7', name: '예루살렘 (시온산)', nameEn: 'Jerusalem', nameOrig: 'יְרוּשָׁלַיִם', coords: [31.778, 35.235], region: '유다 산지', verse: '사무엘하 5:7', event: '시온 산성 정복과 다윗 언약', desc: '여부스 족속의 요새를 함락하여 다윗 성으로 삼고 법궤를 안치하며 영원한 메시아 언약을 받은 수도.' }
    ]
  },
  {
    id: 'route_jesus',
    name: '예수님의 공생애 & 십자가 구속 여정',
    color: '#E11D48',
    dashArray: 'none',
    places: [
      { id: 'jes_1', name: '베들레헴', nameEn: 'Bethlehem', nameOrig: 'Βηθλεέμ', coords: [31.705, 35.207], region: '유대 산지', verse: '미가 5:2, 마태복음 2:1', event: '성육신 탄생', desc: '떡집이라는 이름처럼 생명의 떡으로 오사 낮고 천한 말구유에 누이신 만왕의 왕의 탄생지.' },
      { id: 'jes_2', name: '나사렛', nameEn: 'Nazareth', nameOrig: 'Ναζαρέτ', coords: [32.702, 35.298], region: '갈릴리 남부', verse: '누가복음 4:16', event: '순종의 성장과 희년 선포', desc: '가난한 목수로 순종하며 자라나사 가난한 자에게 복음을 전하는 은혜의 해를 선포하신 고향.' },
      { id: 'jes_3', name: '요단강 세례터 (베다니)', nameEn: 'Bethabara / Jordan', nameOrig: 'Βηθαβαρά', coords: [31.838, 35.546], region: '요단강 하류', verse: '마태복음 3:16', event: '세례와 삼위일체 임재', desc: '모든 의를 이루기 위해 세례를 받으실 때 하늘이 열리고 성령이 비둘기처럼 임하신 공생애의 시작.' },
      { id: 'jes_4', name: '가나', nameEn: 'Cana', nameOrig: 'Κανᾶ', coords: [32.747, 35.339], region: '갈릴리 중부', verse: '요한복음 2:11', event: '물로 포도주를 만드신 첫 표적', desc: '혼인 잔치에서 물을 포도주로 바꾸어 장차 어린양의 혼인 잔치에서 완성될 구원의 기쁨을 계시하신 곳.' },
      { id: 'jes_5', name: '가버나움', nameEn: 'Capernaum', nameOrig: 'Καπερναούμ', coords: [32.880, 35.575], region: '갈릴리 호수 북안', verse: '마태복음 4:13', event: '공생애 사역의 본부', desc: '수많은 병자를 고치시고 천국 복음을 전파하사 흑암에 앉은 백성에게 큰 빛으로 비취신 갈릴리 사역의 중심지.' },
      { id: 'jes_6', name: '수가성 (야곱의 우물)', nameEn: 'Sychar', nameOrig: 'Συχάρ', coords: [32.210, 35.284], region: '사마리아', verse: '요한복음 4:14', event: '사마리아 여인과 생수', desc: '버림받은 사마리아 여인에게 영원히 목마르지 않는 영생의 생수를 주사 참된 영과 진리의 예배자로 회복시키신 곳.' },
      { id: 'jes_7', name: '겟세마네 동산', nameEn: 'Gethsemane', nameOrig: 'Γεθσημανῆ', coords: [31.779, 35.240], region: '감람산 기슭', verse: '마태복음 26:39', event: '피땀 어린 순종의 기도', desc: '기름 짜는 틀이라는 뜻처럼 땀방울이 핏방울이 되도록 "내 뜻대로 마옵시고 아버지의 원대로 하옵소서" 기도하신 곳.' },
      { id: 'jes_8', name: '골고다 (갈보리 언덕)', nameEn: 'Golgotha', nameOrig: 'Γολγοθᾶ', coords: [31.778, 35.229], region: '예루살렘 성벽 밖', verse: '요한복음 19:30', event: '십자가 대속과 "다 이루었다"', desc: '인류의 모든 죄악을 짊어지시고 피 흘려 죽으심으로 구속 언약을 단번에 영원히 완성하신 구원의 심장.' }
    ]
  },
  {
    id: 'route_paul',
    name: '사도 바울의 복음 전도 & 로마 압송 항해',
    color: '#0284C7',
    dashArray: '4, 4',
    places: [
      { id: 'pl_1', name: '다메섹', nameEn: 'Damascus', nameOrig: 'Δαμασκός', coords: [33.513, 36.292], region: '수리아', verse: '사도행전 9:3', event: '부활의 주님과의 직면', desc: '그리스도인들을 체포하러 가던 중 하늘의 강렬한 빛 속에 부활하신 예수님을 만나 이방인의 사도로 회심한 곳.' },
      { id: 'pl_2', name: '수리아 안디옥', nameEn: 'Antioch', nameOrig: 'Ἀντιόχεια', coords: [36.202, 36.160], region: '수리아 북부', verse: '사도행전 11:26', event: '이방 선교의 전초기지', desc: '성도들이 비로소 그리스도인이라 일컬음을 받고 바울과 바나바를 세계 최초의 선교사로 파송한 모교회.' },
      { id: 'pl_3', name: '에베소', nameEn: 'Ephesus', nameOrig: 'Ἔφεσος', coords: [37.940, 27.341], region: '소아시아 서안', verse: '사도행전 19:10', event: '두란노 서원과 아시아의 부흥', desc: '2년 동안 날마다 두란노 서원에서 말씀을 강론하여 온 아시아에 주의 말씀이 흥왕하게 만든 전도 거점.' },
      { id: 'pl_4', name: '빌립보', nameEn: 'Philippi', nameOrig: 'Φίλιπποι', coords: [41.013, 24.286], region: '마게도냐', verse: '사도행전 16:14', event: '유럽 선교의 첫 성문', desc: '루디아의 회심과 감옥 터진 이적 속에서 "주 예수를 믿으라 그리하면 너와 네 집이 구원을 받으리라" 선포된 유럽의 관문.' },
      { id: 'pl_5', name: '아테네 (아레오바고)', nameEn: 'Athens', nameOrig: 'Ἀθῆναι', coords: [37.974, 23.725], region: '아가야', verse: '사도행전 17:22', event: '알지 못하는 신과 부활 변증', desc: '철학의 중심지에서 우상 숭배를 파하고 천지만물의 주재이신 하나님과 예수 그리스도의 부활을 논증한 현장.' },
      { id: 'pl_6', name: '로마', nameEn: 'Rome', nameOrig: 'Ῥώμη', coords: [41.902, 12.496], region: '이탈리아 제국 수도', verse: '사도행전 28:31', event: '셋집에서의 담대한 하나님 나라 전파', desc: '쇠사슬에 매인 몸이었으나 거침없이 담대하게 하나님 나라를 전파하며 복음이 땅끝까지 행진하도록 마감한 성도의 무대.' }
    ]
  }
];

// =====================================================================
// 2. 개역개정 4판 정밀 구절 파서 · 원어 사전 로더 · 발음 TTS
// =====================================================================
const EXTRA_ABBR = {
  창: '창세기', 출: '출애굽기', 레: '레위기', 민: '민수기', 신: '신명기',
  수: '여호수아', 삿: '사사기', 룻: '룻기', 삼상: '사무엘상', 삼하: '사무엘하',
  왕상: '열왕기상', 왕하: '열왕기하', 대상: '역대상', 대하: '역대하',
  스: '에스라', 느: '느헤미야', 에: '에스더', 욥: '욥기', 시: '시편',
  잠: '잠언', 전: '전도서', 아: '아가', 사: '이사야', 렘: '예레미야',
  애: '예레미야애가', 겔: '에스겔', 단: '다니엘', 호: '호세아', 욜: '요엘',
  암: '아모스', 옵: '오바댜', 욘: '요나', 미: '미가', 나: '나훔',
  합: '하박국', 습: '스바냐', 학: '학개', 슥: '스가랴', 말: '말라기',
  마: '마태복음', 마태: '마태복음', 막: '마가복음', 마가: '마가복음',
  눅: '누가복음', 누가: '누가복음', 요: '요한복음', 요한: '요한복음',
  행: '사도행전', 롬: '로마서', 고전: '고린도전서', 고후: '고린도후서',
  갈: '갈라디아서', 엡: '에베소서', 빌: '빌립보서', 골: '골로새서',
  살전: '데살로니가전서', 살후: '데살로니가후서', 딤전: '디모데전서',
  딤후: '디모데후서', 딛: '디도서', 몬: '빌레몬서', 히: '히브리서',
  약: '야고보서', 벧전: '베드로전서', 벧후: '베드로후서',
  요일: '요한일서', 요이: '요한이서', 요삼: '요한삼서', 유: '유다서', 계: '요한계시록'
};

const OT_BOOK_SET = new Set(BIBLE_66_CANON.slice(0, 39).map((b) => b.ko));

// 축소 상태에서 우선 노출할 핵심 성경 인물 (겹침 방지)
const CORE_HERO_NODES = new Set([
  '예수 그리스도', '하나님', '성령님', '아브라함', '모세', '다윗', '바울', '베드로',
  '아담', '노아', '이삭', '야곱', '요셉', '여호수아', '사무엘', '솔로몬', '엘리야', '이사야', '다니엘', '마리아', '요한'
]);

let cachedStrongsMaster = null;
async function ensureStrongsMasterLoaded() {
  if (cachedStrongsMaster) return cachedStrongsMaster;
  try {
    const res = await fetch('/data/strongs_korean_master.json');
    if (res.ok) {
      cachedStrongsMaster = await res.json();
      return cachedStrongsMaster;
    }
  } catch (_) {}
  cachedStrongsMaster = {};
  return cachedStrongsMaster;
}

const decodeEntities = (str) => {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&#x27;|&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .trim();
};

const speakOriginalText = (text, isOT = true) => {
  try {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const clean = String(text).replace(/[\u0591-\u05AF]/g, '');
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = isOT ? 'he-IL' : 'el-GR';
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  } catch (_) {}
};

const getTodayYmd = () => {
  const o = new Date().getTimezoneOffset() * 60000;
  return new Date(Date.now() - o).toISOString().split('T')[0];
};

function resolveCanonBook(rawToken) {
  if (!rawToken) return null;
  const cleaned = rawToken.replace(/\s+/g, '');
  const mappedKo = EXTRA_ABBR[cleaned] || BIBLE_ABBREV_MAP?.[cleaned] || cleaned;
  return (
    BIBLE_66_CANON.find(
      (b) =>
        b.ko === mappedKo ||
        b.en.toLowerCase() === mappedKo.toLowerCase() ||
        b.ko.startsWith(cleaned)
    ) || null
  );
}

function parseAndFetchVerses(query, biblesProp = [], krv4Db = null) {
  if (!query || typeof query !== 'string') return [];
  const cleanQuery = query.replace(/\([^)]+\)/g, '').trim();
  const parts = cleanQuery.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  const results = [];
  let currentCanon = null;
  let currentChap = 0;

  const activeKrv4 = krv4Db || (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null);

  parts.forEach((part) => {
    const match = part.match(/^([가-힣a-zA-Z1-3\s]+?)?\s*(?:(\d+)\s*(?:장|편|:))?\s*(\d+)?(?:\s*[-~]\s*(\d+))?\s*절?$/);
    if (!match) {
      const fb = extractBibleRefInfo(part);
      if (fb) {
        const canon = resolveCanonBook(fb.bookKo);
        if (canon) {
          currentCanon = canon;
          currentChap = fb.chapter || 1;
          pushVerses(canon, currentChap, fb.verse || 1, fb.verse || 1);
        }
      }
      return;
    }

    const [, rawBook, chapStr, vStartStr, vEndStr] = match;
    if (rawBook && rawBook.trim()) {
      const canon = resolveCanonBook(rawBook.trim());
      if (canon) currentCanon = canon;
    }

    let c = currentChap;
    let vStart = 1;
    let vEnd = 1;

    if (chapStr && vStartStr) {
      c = parseInt(chapStr, 10);
      currentChap = c;
      vStart = parseInt(vStartStr, 10);
      vEnd = vEndStr ? parseInt(vEndStr, 10) : vStart;
    } else if (!chapStr && vStartStr && currentChap) {
      c = currentChap;
      vStart = parseInt(vStartStr, 10);
      vEnd = vEndStr ? parseInt(vEndStr, 10) : vStart;
    } else if (chapStr && !vStartStr) {
      c = parseInt(chapStr, 10);
      currentChap = c;
      vStart = 1;
      vEnd = 5;
    }

    if (currentCanon && c >= 1) {
      pushVerses(currentCanon, c, vStart, Math.min(vStart + 25, vEnd));
    }
  });

  function pushVerses(canon, chapter, startV, endV) {
    const chIdx = Math.max(0, chapter - 1);
    let chapArr =
      activeKrv4?.[canon.en]?.[chIdx] ||
      activeKrv4?.[canon.ko]?.[chIdx] ||
      getKrv4ChapterVerses(canon.en, chapter);

    if (!Array.isArray(chapArr) || chapArr.length === 0) {
      const bProp = (Array.isArray(biblesProp) ? biblesProp : []).find(
        (b) => b.name === canon.en || b.name === canon.ko
      );
      chapArr = bProp?.chapters?.[chIdx] || [];
    }
    if (!Array.isArray(chapArr) || chapArr.length === 0) {
      const localBook = (Array.isArray(bibleData) ? bibleData : []).find(
        (b) => b.name === canon.en || b.name === canon.ko
      );
      chapArr = localBook?.chapters?.[chIdx] || [];
    }

    for (let v = startV; v <= endV; v++) {
      const rawItem = chapArr[v - 1];
      if (!rawItem) continue;
      const rawTxt = typeof rawItem === 'object' ? (rawItem.text || rawItem.content || '') : String(rawItem);
      const { pericope, pureText } = splitPericopeAndVerse(decodeEntities(rawTxt));
      results.push({
        bookKo: canon.ko,
        bookEn: canon.en,
        chapter,
        verse: v,
        isOT: OT_BOOK_SET.has(canon.ko),
        ref: `${canon.ko} ${chapter}:${v}`,
        pericope,
        text: pureText
      });
    }
  }

  return results;
}

const createPinIcon = (isActive, indexStr) =>
  L.divIcon({
    className: 'custom-pin-icon',
    html: `<div style="
      background: ${isActive ? '#E11D48' : '#2563EB'};
      color: #FFFFFF;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 4px 12px rgba(0,0,0,0.32);
      border-radius: 50%;
      width: ${isActive ? '34px' : '26px'};
      height: ${isActive ? '34px' : '26px'};
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: ${isActive ? '12.5px' : '10px'};
      font-weight: 800;
      transform: translate(-50%, -50%);
    ">${indexStr || '1'}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0]
  });

function MapController({ selectedLoc, positions }) {
  const map = useMap();
  useEffect(() => {
    if (selectedLoc) {
      map.flyTo(selectedLoc.coords, 9, { duration: 1.0 });
    } else if (positions && positions.length > 0) {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 7, animate: true, duration: 0.9 });
    }
    const timer = setTimeout(() => map.invalidateSize(), 260);
    return () => clearTimeout(timer);
  }, [map, selectedLoc, positions]);
  return null;
}

const TYPE_COLORS = {
  인물: '#2563EB',
  사건: '#D97706',
  신: '#E11D48',
  사물: '#0D9488'
};

// =====================================================================
// 3. 메인 컴포넌트: BibleWiki
// =====================================================================
export default function BibleWiki({
  wikiSearchTerm,
  setWikiSearchTerm,
  bibles = [],
  setActiveScreen,
  isDarkMode,
  t,
  isSidebarOpen,
  setIsSidebarOpen
}) {
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark =
    typeof isDarkMode === 'boolean'
      ? isDarkMode
      : Boolean(t?.appBg?.includes('dark') || t?.appBg?.includes('121212') || systemDark);

  const [krv4Db, setKrv4Db] = useState(() => (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null));
  useEffect(() => {
    ensureKrv4TxtLoaded().then((db) => db && setKrv4Db(db));
  }, []);

  const [internalSearch, setInternalSearch] = useState('');
  const searchVal = typeof setWikiSearchTerm === 'function' ? (wikiSearchTerm || '') : internalSearch;
  const handleSearchChange = (v) => {
    if (typeof setWikiSearchTerm === 'function') setWikiSearchTerm(v);
    else setInternalSearch(v);
  };

  const [activeTab, setActiveTab] = useState('analysis');
  const [expandedChrono, setExpandedChrono] = useState(() => deepChronoData?.[0]?.id || 'era_1');
  const [expandedProphecySec, setExpandedProphecySec] = useState(0);
  const [showProphecyTheory, setShowProphecyTheory] = useState(false);
  const [selectedHolyDayIdx, setSelectedHolyDayIdx] = useState(0);
  const [selectedAnalysisBook, setSelectedAnalysisBook] = useState(() => Object.keys(bookAnalysisData || {})[0] || 'Pentateuch');

  // 팝업 & 크로스 앱 연동 모달 상태
  const [popupVerseData, setPopupVerseData] = useState(null);
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  const [galaxyModal, setGalaxyModal] = useState({ isOpen: false, mode: 'arc', ref: '' });
  const [interlinearModal, setInterlinearModal] = useState(null);
  const [interlinearWords, setInterlinearWords] = useState([]);
  const [interlinearPhrases, setInterlinearPhrases] = useState([]);
  const [isLoadingInterlinear, setIsLoadingInterlinear] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // ★ 인물 관계망 고도화 상태 (그룹 필터 · 1촌 하이라이트 · 검색)
  const graphRef = useRef();
  const graphContainerRef = useRef(null);
  const [graphSize, setGraphSize] = useState({ width: 800, height: 520 });
  const [netGroupFilter, setNetGroupFilter] = useState('ALL');
  const [netSearch, setNetSearch] = useState('');
  const [focusedNetNodeId, setFocusedNetNodeId] = useState(null);

  // ★ 성경 지도 고도화 상태 (자동 투어 재생)
  const [mapTileType, setMapTileType] = useState('satellite');
  const [activeRouteId, setActiveRouteId] = useState('route_abraham');
  const [mapSearch, setMapSearch] = useState('');
  const [selectedLoc, setSelectedLoc] = useState(null);
  const [isMapTourPlaying, setIsMapTourPlaying] = useState(false);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2300);
  }, []);

  useEffect(() => {
    if (activeTab !== 'network' || !graphContainerRef.current) return;
    const updateSize = () => {
      if (!graphContainerRef.current) return;
      setGraphSize({
        width: Math.max(300, graphContainerRef.current.clientWidth),
        height: Math.max(420, graphContainerRef.current.clientHeight)
      });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(graphContainerRef.current);
    return () => ro.disconnect();
  }, [activeTab]);

  // ★ 인물 관계망 물리 반발력 대폭 강화 (겹침 원천 해결)
  useEffect(() => {
    if (activeTab !== 'network' || !graphRef.current) return;
    const fg = graphRef.current;
    try {
      fg.d3Force('charge')?.strength(-360);
      fg.d3Force('link')?.distance(115);
      fg.d3ReheatSimulation?.();
    } catch (_) {}
  }, [activeTab, netGroupFilter]);

  // =====================================================================
  // 4. 전 앱 톱니바퀴 연동 핸들러
  // =====================================================================
  const openVerseModal = useCallback(
    (queryStr) => {
      const verses = parseAndFetchVerses(queryStr, bibles, krv4Db);
      setPopupVerseData({ query: queryStr, verses });
    },
    [bibles, krv4Db]
  );

  const openInterlinearQuickView = useCallback(
    async (verseObj) => {
      if (!verseObj) return;
      setInterlinearModal(verseObj);
      setInterlinearWords([]);
      setInterlinearPhrases([]);
      setIsLoadingInterlinear(true);
      try {
        const result = await fetchUnifiedInterlinearVerse(verseObj.bookKo, Number(verseObj.chapter), Number(verseObj.verse));
        const enriched = (result.words || []).map((w) => ({
          id: w.id,
          inflected: w.inflected,
          lemma: w.lemma,
          strongs: w.strongs,
          pron: w.pron,
          kor: w.korContextual,
          eng: w.eng,
          grammar: w.grammarDecoded,
          sourceCitation: w.sourceCitation,
          isOT: w.isOT,
          ref: verseObj.ref
        }));
        setInterlinearWords(enriched);
        setInterlinearPhrases(result.phrases || []);
      } catch (_) {
        showToast('원어 데이터를 불러오는 중 오류가 발생했습니다.');
      } finally {
        setIsLoadingInterlinear(false);
      }
    },
    [showToast]
  );

  const jumpToInterlinearStudio = (bookKo, chapter, verse) => {
    try {
      localStorage.setItem('interlinear_jump', JSON.stringify({ book: bookKo, chapter: Number(chapter), verse: Number(verse) }));
    } catch (_) {}
    setInterlinearModal(null);
    setPopupVerseData(null);
    if (setActiveScreen) setActiveScreen('interlinear');
  };

  const saveInsightToDiary = useCallback(
    (title, content, refLabel = '') => {
      try {
        const today = getTodayYmd();
        const key = `thanks_book_page_${today}`;
        const prev = JSON.parse(localStorage.getItem(key) || 'null') || {
          thanksItems: [{ id: 't1', text: '', purpose: 'spirit' }],
          top3: [{ id: 'p1', text: '', done: false }],
          graceQuote: '',
          freeMemo: '',
          mood: '감사',
          weather: 'sunny',
          mcheyneDone: [false, false, false, false]
        };
        const block = `[성경위키 · ${title}${refLabel ? ` (${refLabel})` : ''}]\n${content}`;
        const nextMemo = prev.freeMemo ? `${prev.freeMemo}\n\n${block}` : block;
        const nextQuote = !prev.graceQuote && refLabel ? `[${refLabel}] ${content.slice(0, 80)}` : prev.graceQuote;
        localStorage.setItem(key, JSON.stringify({ ...prev, graceQuote: nextQuote, freeMemo: nextMemo }));
        showToast('오늘의 감사 다이어리에 저장되었습니다.');
      } catch (_) {
        showToast('다이어리 저장 중 오류가 발생했습니다.');
      }
    },
    [showToast]
  );

  const saveWordCardToDiary = useCallback(
    (wordObj) => {
      try {
        const today = getTodayYmd();
        const key = `thanks_book_word_cards_${today}`;
        const prev = JSON.parse(localStorage.getItem(key) || '[]');
        const card = {
          id: `wc_${Date.now()}`,
          inflected: wordObj.inflected || wordObj.heb || '',
          lemma: wordObj.lemma || wordObj.heb || '',
          strongs: wordObj.strongs || wordObj.pron || 'WIKI',
          kor: wordObj.kor || wordObj.kr || '',
          eng: wordObj.eng || wordObj.pron || '',
          grammar: wordObj.grammar || '',
          ref: wordObj.ref || '성경위키',
          isOT: wordObj.isOT !== undefined ? wordObj.isOT : true
        };
        localStorage.setItem(key, JSON.stringify([card, ...(Array.isArray(prev) ? prev : [])]));
        showToast(`[${card.inflected}] 다이어리 원어 단어카드에 담았습니다.`);
      } catch (_) {
        showToast('단어카드 저장 중 오류가 발생했습니다.');
      }
    },
    [showToast]
  );

  const saveInsightToQt = useCallback(
    (title, content) => {
      try {
        const today = getTodayYmd();
        const allDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
        const cur = allDaily[today] || {};
        const snippet = `[성경위키 · ${title}] ${content}`;
        allDaily[today] = {
          ...cur,
          qtMeditation: cur.qtMeditation ? `${cur.qtMeditation}\n\n${snippet}` : snippet
        };
        localStorage.setItem('qt_daily', JSON.stringify(allDaily));
        showToast('오늘의 매일 QT 묵상 노트에 삽입되었습니다.');
      } catch (_) {
        showToast('QT 삽입 중 오류가 발생했습니다.');
      }
    },
    [showToast]
  );

  const shareWikiToGtcGram = useCallback(
    (title, content, refLabel = '') => {
      try {
        const caption = `[성경 위키 연구 나눔]\n${title}${refLabel ? ` (${refLabel})` : ''}\n\n${content.slice(0, 260)}\n\n#성경위키 #구속사 #좋은나무교회`;
        localStorage.setItem(
          'gtc_gram_draft',
          JSON.stringify({
            source: 'wiki',
            date: getTodayYmd(),
            title,
            reference: refLabel || title,
            caption,
            imageDataUrl: null,
            createdAt: Date.now()
          })
        );
        showToast('GTC GRAM 공유 초안이 준비되었습니다.');
        if (setActiveScreen) setTimeout(() => setActiveScreen('gtcGram'), 320);
      } catch (_) {}
    },
    [setActiveScreen, showToast]
  );

  // =====================================================================
  // 5. 통합 검색 · 인물 관계망 1촌 맵 · 지도 자동 투어
  // =====================================================================
  const cleanTerm = (searchVal || '').replace(/\s+/g, '').toLowerCase();

  const allRoutesList = useMemo(() => {
    const base = COMPREHENSIVE_BIBLE_ROUTES;
    const additional = wikiData?.mapRoutes || [];
    const merged = [...base];
    additional.forEach((ar) => {
      if (!merged.some((m) => m.id === ar.id)) merged.push(ar);
    });
    return merged;
  }, []);

  const globalSearchHits = useMemo(() => {
    if (!cleanTerm || cleanTerm.length < 2) return [];
    const hits = [];

    Object.entries(bookAnalysisData || {}).forEach(([k, v]) => {
      const hay = `${v?.meta?.name || ''} ${v?.meta?.intro || ''} ${(v?.meta?.keywords || []).join(' ')}`.toLowerCase();
      if (hay.replace(/\s+/g, '').includes(cleanTerm)) {
        hits.push({ tab: 'analysis', key: k, badge: '성경분석', title: v.meta.name, sub: v.meta.author });
      }
    });

    (deepChronoData || []).forEach((era) => {
      const hay = `${era.title} ${era.summary} ${(era.figures || []).join(' ')}`.toLowerCase();
      if (hay.replace(/\s+/g, '').includes(cleanTerm)) {
        hits.push({ tab: 'chrono', key: era.id, badge: '연대기', title: era.title, sub: era.scope });
      }
    });

    (prophecyReportData?.categories || []).forEach((cat, idx) => {
      (cat.items || []).forEach((it) => {
        const hay = `${it.topic} ${it.old} ${it.new} ${it.text}`.toLowerCase();
        if (hay.replace(/\s+/g, '').includes(cleanTerm)) {
          hits.push({ tab: 'prophecy', key: idx, badge: '예언성취', title: it.topic, sub: `${it.old} → ${it.new}` });
        }
      });
    });

    Object.entries(masterCharacterDictionary || {}).forEach(([name, data]) => {
      const text = typeof data === 'string' ? data : JSON.stringify(data);
      if (`${name} ${text}`.replace(/\s+/g, '').toLowerCase().includes(cleanTerm)) {
        hits.push({ tab: 'network', key: name, badge: '인물사전', title: name, sub: '인물 관계망 · 상세 해설' });
      }
    });

    allRoutesList.forEach((rt) => {
      (rt.places || []).forEach((pl) => {
        if (`${pl.name} ${pl.region || ''} ${pl.event || ''} ${pl.verse || ''}`.replace(/\s+/g, '').toLowerCase().includes(cleanTerm)) {
          hits.push({ tab: 'map', key: { routeId: rt.id, loc: pl }, badge: '성경지도', title: pl.name, sub: `${pl.verse} · ${pl.event}` });
        }
      });
    });

    return hits.slice(0, 14);
  }, [cleanTerm, allRoutesList]);

  const handleJumpSearchHit = (hit) => {
    setActiveTab(hit.tab);
    if (hit.tab === 'analysis') setSelectedAnalysisBook(hit.key);
    else if (hit.tab === 'chrono') setExpandedChrono(hit.key);
    else if (hit.tab === 'prophecy') setExpandedProphecySec(hit.key);
    else if (hit.tab === 'network') {
      setFocusedNetNodeId(hit.key);
      const charData = masterCharacterDictionary?.[hit.key];
      setSelectedCharacter({ name: hit.key, group: '인물 사전', data: charData || '등록된 상세 해설이 없습니다.' });
    } else if (hit.tab === 'map') {
      setIsMapTourPlaying(false);
      setActiveRouteId(hit.key.routeId);
      setSelectedLoc(hit.key.loc);
    }
    handleSearchChange('');
  };

  const filteredChronoData = useMemo(() => {
    if (!cleanTerm) return deepChronoData || [];
    return (deepChronoData || []).filter((era) =>
      `${era.title} ${era.scope} ${era.summary} ${(era.figures || []).join(' ')} ${(era.events || []).map((e) => `${e.name} ${e.refs}`).join(' ')}`
        .replace(/\s+/g, '')
        .toLowerCase()
        .includes(cleanTerm)
    );
  }, [cleanTerm]);

  const activeChronoEra = useMemo(
    () => filteredChronoData.find((e) => e.id === expandedChrono) || filteredChronoData[0] || null,
    [filteredChronoData, expandedChrono]
  );

  const activeRoute = useMemo(() => allRoutesList.find((r) => r.id === activeRouteId) || allRoutesList[0], [allRoutesList, activeRouteId]);

  const filteredRoutePlaces = useMemo(() => {
    const places = activeRoute?.places || [];
    const term = mapSearch.replace(/\s+/g, '').toLowerCase();
    if (!term) return places;
    return places.filter((p) =>
      `${p.name} ${p.nameEn || ''} ${p.region || ''} ${p.event || ''} ${p.verse || ''}`
        .replace(/\s+/g, '')
        .toLowerCase()
        .includes(term)
    );
  }, [activeRoute, mapSearch]);

  const mapPositions = useMemo(() => (activeRoute?.places || []).map((p) => p.coords), [activeRoute]);

  // ★ 지도 자동 투어 재생 타이머 (3.2초 간격 순차 비행)
  useEffect(() => {
    if (!isMapTourPlaying || activeTab !== 'map') return;
    const places = activeRoute?.places || [];
    if (places.length === 0) return;

    const currentIdx = selectedLoc ? places.findIndex((p) => p.id === selectedLoc.id) : -1;
    if (currentIdx === -1) setSelectedLoc(places[0]);

    const timer = setInterval(() => {
      setSelectedLoc((prev) => {
        const idx = prev ? places.findIndex((p) => p.id === prev.id) : -1;
        const nextIdx = (idx + 1) % places.length;
        return places[nextIdx];
      });
    }, 3200);

    return () => clearInterval(timer);
  }, [isMapTourPlaying, activeTab, activeRoute]);

  const stepMapLocation = (delta) => {
    const places = activeRoute?.places || [];
    if (places.length === 0) return;
    setIsMapTourPlaying(false);
    const idx = selectedLoc ? places.findIndex((p) => p.id === selectedLoc.id) : 0;
    const nextIdx = (idx + delta + places.length) % places.length;
    setSelectedLoc(places[nextIdx]);
  };

  // ★ 인물 관계망 그래프 + 1촌 이웃 맵
  const { displayGraph, neighborMap } = useMemo(() => {
    const rawNodes = wikiData?.network?.nodes || [];
    const filteredNodes = rawNodes
      .filter((n) => netGroupFilter === 'ALL' || n.group === netGroupFilter || n.id === '예수 그리스도')
      .map((n) => (n.id === '예수 그리스도' ? { ...n, fx: 0, fy: 0, val: 22 } : { ...n, val: 6 }));

    const nodeIds = new Set(filteredNodes.map((n) => n.id));
    const links = (wikiData?.network?.links || [])
      .filter((l) => {
        const srcId = typeof l.source === 'object' ? l.source.id : l.source;
        const tgtId = typeof l.target === 'object' ? l.target.id : l.target;
        return nodeIds.has(srcId) && nodeIds.has(tgtId);
      })
      .map((l) => ({ ...l }));

    const nMap = new Map();
    links.forEach((l) => {
      const s = typeof l.source === 'object' ? l.source.id : l.source;
      const tId = typeof l.target === 'object' ? l.target.id : l.target;
      if (!nMap.has(s)) nMap.set(s, new Set());
      if (!nMap.has(tId)) nMap.set(tId, new Set());
      nMap.get(s).add(tId);
      nMap.get(tId).add(s);
    });

    return { displayGraph: { nodes: filteredNodes, links }, neighborMap: nMap };
  }, [netGroupFilter]);

  const handleNodeClick = useCallback((node) => {
    setFocusedNetNodeId(node.id);
    if (graphRef.current) {
      graphRef.current.centerAt(node.x, node.y, 700);
      graphRef.current.zoom(2.6, 700);
    }
    const charData = masterCharacterDictionary?.[node.id];
    setSelectedCharacter({
      name: node.id,
      group: node.group || '인물 정보',
      data: charData || '상세 해설이 아직 등록되지 않은 항목입니다.'
    });
  }, []);

  const handleNetSearchFocus = () => {
    const q = netSearch.trim().toLowerCase();
    if (!q) return;
    const hit = displayGraph.nodes.find((n) => n.id.toLowerCase().includes(q));
    if (!hit) return showToast('일치하는 인물을 찾지 못했습니다.');
    setFocusedNetNodeId(hit.id);
    if (graphRef.current && hit.x !== undefined) {
      graphRef.current.centerAt(hit.x, hit.y, 700);
      graphRef.current.zoom(2.8, 700);
    }
  };

  const activeBookData = bookAnalysisData?.[selectedAnalysisBook];

  // 클린 고대비 테마 토큰
  const bgPage = isDark ? 'bg-[#0B0E14] text-[#F8FAFC]' : 'bg-[#F5F7FA] text-[#111827]';
  const bgCard = isDark ? 'bg-[#131823] border-[#232A38]' : 'bg-white border-[#E5E7EB]';
  const bgSub = isDark ? 'bg-[#1B2230] border-[#262F40]' : 'bg-[#F8FAFC] border-[#E5E7EB]';
  const borderCol = isDark ? 'border-[#232A38]' : 'border-[#E5E7EB]';
  const txtMain = isDark ? 'text-[#F8FAFC]' : 'text-[#111827]';
  const txtSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';
  const accentPill = isDark ? 'bg-[#2563EB]/15 text-[#93C5FD]' : 'bg-[#2563EB]/10 text-[#1D4ED8]';
  const sagePill = isDark ? 'bg-[#0D9488]/15 text-[#5EEAD4]' : 'bg-[#0D9488]/10 text-[#0F766E]';
  const amberPill = isDark ? 'bg-[#D97706]/15 text-[#FCD34D]' : 'bg-[#D97706]/10 text-[#B45309]';
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

  const PALM_ICONS = [Crown, Sparkles, Heart];
  const EASTER_ICONS = [Sun, Flame, Sparkles];

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`bible-wiki-root flex-1 flex flex-col h-[100dvh] w-full relative overflow-hidden font-sans select-none ${bgPage}`}
    >
      <style>{`
        .bible-wiki-root input,
        .bible-wiki-root select,
        .bible-wiki-root textarea {
          color: ${isDark ? '#F8FAFC' : '#111827'} !important;
          -webkit-text-fill-color: ${isDark ? '#F8FAFC' : '#111827'} !important;
        }
        .custom-tooltip {
          background: ${isDark ? 'rgba(19, 24, 35, 0.96)' : 'rgba(255, 255, 255, 0.96)'} !important;
          border: 1px solid ${isDark ? '#232A38' : '#E5E7EB'} !important;
          border-radius: 10px !important;
          box-shadow: 0 6px 18px rgba(0,0,0,0.22) !important;
          padding: 6px 10px !important;
          color: ${isDark ? '#F8FAFC' : '#111827'} !important;
          font-family: inherit !important;
        }
        .custom-tooltip::before { display: none !important; }
      `}</style>

      {toastMsg && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[1200] px-4 py-2 rounded-full bg-[#111827] text-white text-[12px] font-bold border border-white/15 shadow-xl flex items-center gap-1.5 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. 상단 글로벌 헤더 */}
      <header className={`pt-[env(safe-area-inset-top)] px-3 sm:px-6 h-14 border-b shrink-0 flex items-center justify-between gap-2 z-30 ${bgCard}`}>
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIsSidebarOpen && setIsSidebarOpen(!isSidebarOpen)}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${bgSub}`}
            title="메뉴"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen && setActiveScreen('home')}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${bgSub}`}
            title="홈으로"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[15px] sm:text-[16px] font-black tracking-tight leading-none truncate">성경 위키</h1>
            <span className={`text-[10px] font-mono font-semibold block mt-0.5 truncate ${txtSub}`}>
              BIBLE WIKI · 원어 · 은하계 · 다이어리 연동
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setGalaxyModal({ isOpen: true, mode: 'arc', ref: activeBookData?.meta?.keyVerses?.[0]?.ref || '창세기 1:1' })}
            className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${amberPill}`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">신구약 아크</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveScreen && setActiveScreen('interlinear')}
            className={`h-8 px-2.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${accentPill}`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">원어 연구실</span>
          </button>
        </div>
      </header>

      {/* 2. 통합 검색 바 + 실시간 점프 드롭다운 */}
      <div className={`px-3 sm:px-6 py-2.5 border-b ${borderCol} ${bgCard} relative z-30`}>
        <div className={`flex items-center gap-2 px-3 h-9 rounded-xl border ${bgSub}`}>
          <Search className={`w-4 h-4 shrink-0 ${txtSub}`} />
          <input
            type="text"
            value={searchVal}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="성경 권명, 인물, 예언, 지명 통합 검색..."
            className="flex-1 min-w-0 bg-transparent text-[13px] font-medium outline-none select-text"
          />
          {searchVal && (
            <button type="button" onClick={() => handleSearchChange('')} className={`p-0.5 cursor-pointer ${txtSub}`}>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {globalSearchHits.length > 0 && (
          <div className={`absolute left-3 right-3 sm:left-6 sm:right-6 top-[52px] rounded-2xl border shadow-2xl max-h-72 overflow-y-auto divide-y ${borderCol} ${bgCard} z-50`}>
            {globalSearchHits.map((hit, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleJumpSearchHit(hit)}
                className="w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${accentPill}`}>{hit.badge}</span>
                    <span className="text-[13px] font-bold truncate">{hit.title}</span>
                  </div>
                  <span className={`text-[11px] block truncate mt-0.5 ${txtSub}`}>{hit.sub}</span>
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 ${txtSub}`} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. 6대 메인 탭 바 */}
      <nav className={`flex overflow-x-auto hide-scrollbar px-3 sm:px-6 py-2 border-b ${borderCol} ${bgCard} gap-1.5 shrink-0 z-20`}>
        {[
          { id: 'analysis', label: '성경 분석', icon: BookOpen },
          { id: 'chrono', label: '심층 연대기', icon: GitBranch },
          { id: 'prophecy', label: '예언 성취', icon: Sparkles },
          { id: 'holyweek', label: '절기 인포', icon: Calendar },
          { id: 'network', label: '인물 관계망', icon: Network },
          { id: 'map', label: '성경 지도', icon: MapIcon }
        ].map((tab) => {
          const IconC = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-[12px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]'
                  : `${bgSub} ${txtSub} border`
              }`}
            >
              <IconC className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 4. 메인 스크롤 콘텐츠 뷰포트 */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 pb-[calc(3rem+env(safe-area-inset-bottom))] hide-scrollbar max-w-[1320px] w-full mx-auto">
        {/* ================================================================= */}
        {/* TAB 1: 성경 심층 분석                                              */}
        {/* ================================================================= */}
        {activeTab === 'analysis' && (
          <div className="space-y-4">
            <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-1">
              {Object.keys(bookAnalysisData || {}).map((bookKey) => (
                <button
                  key={bookKey}
                  type="button"
                  onClick={() => setSelectedAnalysisBook(bookKey)}
                  className={`px-3 py-1.5 rounded-xl text-[12px] font-bold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                    selectedAnalysisBook === bookKey
                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                      : `${bgCard} ${txtMain}`
                  }`}
                >
                  {bookAnalysisData[bookKey].meta.name}
                </button>
              ))}
            </div>

            {activeBookData && (
              <div className="space-y-4">
                <section className={`p-5 sm:p-7 rounded-2xl border ${bgCard} space-y-3`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className={`text-[10.5px] font-mono font-bold uppercase tracking-wider block ${txtSub}`}>
                        REDEMPTIVE-HISTORICAL STUDY
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-0.5">
                        {activeBookData.meta.name}{' '}
                        <span className={`text-base sm:text-lg font-medium ${txtSub}`}>({activeBookData.meta.enName})</span>
                      </h2>
                      <span className="text-[14px] font-serif font-bold text-[#D97706] block mt-0.5">
                        {activeBookData.meta.hebName}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          saveInsightToDiary(
                            activeBookData.meta.name,
                            activeBookData.meta.intro,
                            activeBookData.meta.keyVerses?.[0]?.ref || ''
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${sagePill}`}
                      >
                        <NotebookPen className="w-3.5 h-3.5" /> 다이어리 저장
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          shareWikiToGtcGram(
                            activeBookData.meta.name,
                            activeBookData.meta.intro,
                            activeBookData.meta.keyVerses?.[0]?.ref || ''
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#E11D48] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" /> GRAM 공유
                      </button>
                    </div>
                  </div>

                  <div className={`inline-flex flex-wrap gap-3 px-3.5 py-2 rounded-xl border text-[12px] font-bold ${bgSub}`}>
                    <span><b className={txtSub}>저자:</b> {activeBookData.meta.author}</span>
                    <span><b className={txtSub}>기록 연대:</b> {activeBookData.meta.date}</span>
                  </div>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <section className={`p-5 rounded-2xl border ${bgCard} space-y-3`}>
                    <h3 className="text-[14.5px] font-bold flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#2563EB]" /> 핵심 키워드 &amp; 개관
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(activeBookData.meta.keywords || []).map((kw, i) => (
                        <span key={i} className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold ${accentPill}`}>
                          #{kw}
                        </span>
                      ))}
                    </div>
                    <p className={`text-[13px] leading-relaxed ${txtSub}`}>{activeBookData.meta.intro}</p>
                  </section>

                  <section className={`p-5 rounded-2xl border ${bgCard} space-y-3`}>
                    <h3 className="text-[14.5px] font-bold flex items-center gap-1.5">
                      <BookMarked className="w-4 h-4 text-[#0D9488]" /> 대표 요절 (개역개정 4판 · 원어 · 아크)
                    </h3>
                    <div className="space-y-2">
                      {(activeBookData.meta.keyVerses || []).map((v, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => openVerseModal(v.ref)}
                          className={`w-full p-3 rounded-xl border text-left cursor-pointer hover:border-[#2563EB] transition-colors ${bgSub}`}
                        >
                          <div className="flex items-center justify-between text-[11.5px] font-bold text-[#2563EB] mb-1">
                            <span>{v.ref}</span>
                            <span className="text-[10.5px]">본문·원어 →</span>
                          </div>
                          <p className="text-[13px] font-medium leading-relaxed">"{v.text}"</p>
                        </button>
                      ))}
                    </div>
                  </section>
                </div>

                {activeBookData.context && (
                  <section className={`p-5 sm:p-6 rounded-2xl border ${bgCard} space-y-4`}>
                    <div>
                      <h3 className="text-[15.5px] font-bold">{activeBookData.context.title}</h3>
                      <p className={`text-[12.5px] mt-1 ${txtSub}`}>{activeBookData.context.desc}</p>
                    </div>
                    <div className="space-y-4">
                      {(activeBookData.context.items || []).map((item, i) => (
                        <div key={i} className="space-y-1">
                          <h4 className="text-[13.5px] font-bold text-[#2563EB]">{item.subtitle}</h4>
                          <p className={`text-[13px] leading-[1.75] whitespace-pre-wrap ${txtSub}`}>{item.content}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {activeBookData.structure && (
                  <section className={`p-5 sm:p-6 rounded-2xl border ${bgCard} space-y-4`}>
                    <div>
                      <h3 className="text-[15.5px] font-bold">{activeBookData.structure.title}</h3>
                      <p className={`text-[12.5px] mt-1 ${txtSub}`}>{activeBookData.structure.desc}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {(activeBookData.structure.parts || []).map((p, i) => (
                        <div key={i} className={`p-4 rounded-xl border ${bgSub} space-y-1`}>
                          <h4 className="font-bold text-[13px]">{p.name}</h4>
                          <p className={`text-[12px] leading-relaxed break-keep ${txtSub}`}>{p.summary}</p>
                        </div>
                      ))}
                    </div>

                    {activeBookData.characters && (
                      <div className={`pt-4 border-t ${borderCol} space-y-3`}>
                        <h3 className="text-[15px] font-bold">{activeBookData.characters.title}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {(activeBookData.characters.items || []).map((char, i) => (
                            <div key={i} className={`p-4 rounded-xl border ${bgSub} space-y-2`}>
                              <h4 className="text-[14px] font-bold flex items-center gap-1.5">
                                <User className="w-4 h-4 text-[#0D9488]" /> {char.name}
                              </h4>
                              {char.desc && <p className={`text-[12.5px] leading-relaxed ${txtSub}`}>{char.desc}</p>}
                              {char.details && (
                                <div className="space-y-1.5">
                                  {char.details.map((dt, idx) => (
                                    <div key={idx} className="text-[12.5px]">
                                      <span className="font-bold text-[#2563EB] mr-1.5">{dt.label}:</span>
                                      <span className={txtSub}>{dt.text}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {activeBookData.theology && (
                  <section className={`p-5 sm:p-6 rounded-2xl border ${bgCard} space-y-4`}>
                    <div>
                      <h3 className="text-[15.5px] font-bold">{activeBookData.theology.title}</h3>
                      <p className={`text-[12.5px] mt-1 ${txtSub}`}>{activeBookData.theology.desc}</p>
                    </div>
                    <div className="space-y-3">
                      {(activeBookData.theology.items || []).map((item, i) => (
                        <div key={i} className={`p-4 rounded-xl border ${bgSub} space-y-2`}>
                          <h4 className="font-bold text-[13.5px] text-[#0D9488]">{item.sub || item.subtitle}</h4>
                          <p className={`text-[13px] leading-[1.75] whitespace-pre-wrap ${txtSub}`}>{item.text || item.content}</p>
                          {item.table && (
                            <div className={`mt-2 overflow-x-auto rounded-xl border ${borderCol}`}>
                              <table className="w-full text-left border-collapse min-w-[480px] text-[12px]">
                                <thead>
                                  <tr className={bgCard}>
                                    {item.table.headers.map((h, hi) => (
                                      <th key={hi} className={`p-2.5 font-bold border-b ${borderCol}`}>{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {item.table.rows.map((row, ri) => (
                                    <tr key={ri} className={`border-b last:border-b-0 ${borderCol}`}>
                                      {row.map((cell, ci) => (
                                        <td key={ci} className={`p-2.5 ${txtSub}`}>{cell}</td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {activeBookData.glossary && (
                  <section className={`p-5 sm:p-6 rounded-2xl border ${bgCard} space-y-4`}>
                    <h3 className="text-[15.5px] font-bold flex items-center gap-1.5">
                      <Languages className="w-4 h-4 text-[#D97706]" /> {activeBookData.glossary.title}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(activeBookData.glossary.items || []).map((word, i) => (
                        <div key={i} className={`p-4 rounded-xl border ${bgSub} flex flex-col justify-between gap-2.5`}>
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                              <div className="flex items-baseline gap-2">
                                <span className="text-xl font-bold text-[#D97706]" dir="rtl">{word.heb}</span>
                                <span className={`text-[11px] font-mono ${txtSub}`}>[{word.pron}]</span>
                              </div>
                              <span className="text-[13px] font-bold">{word.kr}</span>
                            </div>
                            <p className={`text-[12.5px] leading-relaxed ${txtSub}`}>{word.desc}</p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/5">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => speakOriginalText(word.heb, true)}
                                className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${accentPill}`}
                              >
                                <Volume2 className="w-3 h-3" /> 발음
                              </button>
                              <button
                                type="button"
                                onClick={() => saveWordCardToDiary(word)}
                                className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${sagePill}`}
                              >
                                <NotebookPen className="w-3 h-3" /> 다이어리 카드
                              </button>
                            </div>
                            {word.ref && (
                              <button
                                type="button"
                                onClick={() => openVerseModal(word.ref)}
                                className="text-[11px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                              >
                                {word.ref} →
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: 심층 연대기 (PC/태블릿 2단 마스터-디테일 · 모바일 컴팩트)    */}
        {/* ================================================================= */}
        {activeTab === 'chrono' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* 좌측: 12시대 세로 타임라인 리스트 */}
            <div className="lg:col-span-5 space-y-2">
              {filteredChronoData.map((era) => {
                const isSelected = activeChronoEra?.id === era.id;
                return (
                  <div key={era.id} className={`rounded-2xl border overflow-hidden transition-colors ${isSelected ? 'border-[#2563EB] ring-1 ring-[#2563EB]/30' : ''} ${bgCard}`}>
                    <button
                      type="button"
                      onClick={() => setExpandedChrono(era.id)}
                      className="w-full p-3.5 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${accentPill}`}>{era.scope}</span>
                          <span className={`text-[10px] font-mono ${txtSub}`}>사건 {(era.events || []).length}건</span>
                        </div>
                        <h3 className="text-[14px] font-bold truncate">{era.title}</h3>
                        <div className="flex items-center gap-1 flex-wrap">
                          {(era.figures || []).slice(0, 3).map((f, fi) => (
                            <span key={fi} className={`text-[10.5px] px-1.5 py-0.5 rounded ${bgSub} ${txtSub}`}>{f}</span>
                          ))}
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#2563EB]' : txtSub}`} />
                    </button>

                    {/* 모바일 전용 인라인 펼침 (lg 이상에서는 우측 패널에 표시) */}
                    {isSelected && (
                      <div className={`lg:hidden px-3.5 pb-4 pt-3 border-t ${borderCol} space-y-3`}>
                        <p className={`p-3 rounded-xl border text-[12.5px] leading-relaxed ${bgSub} ${txtSub}`}>"{era.summary}"</p>
                        <div className="space-y-1.5">
                          {(era.events || []).map((evt, idx) => (
                            <div key={idx} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${bgSub}`}>
                              <span className="text-[12.5px] font-bold">{evt.name}</span>
                              <button type="button" onClick={() => openVerseModal(evt.refs)} className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold shrink-0 cursor-pointer ${accentPill}`}>
                                {evt.refs}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 우측(PC/태블릿): 선택 시대 상세 디테일 패널 */}
            {activeChronoEra && (
              <div className={`hidden lg:block lg:col-span-7 sticky top-2 rounded-2xl border p-6 space-y-5 ${bgCard}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md inline-block mb-1.5 ${accentPill}`}>
                      {activeChronoEra.scope}
                    </span>
                    <h2 className="text-xl font-black">{activeChronoEra.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveInsightToDiary(activeChronoEra.title, activeChronoEra.summary, activeChronoEra.scope)}
                    className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0 ${sagePill}`}
                  >
                    <NotebookPen className="w-3.5 h-3.5" /> 다이어리 저장
                  </button>
                </div>

                <p className={`p-4 rounded-xl border text-[13.5px] leading-relaxed ${bgSub} ${txtSub}`}>
                  "{activeChronoEra.summary}"
                </p>

                <div>
                  <span className="text-[12px] font-bold block mb-2">핵심 인물 계보 (클릭 시 인물 사전)</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(activeChronoEra.figures || []).map((fig, idx) => (
                      <React.Fragment key={idx}>
                        <button
                          type="button"
                          onClick={() => {
                            const charData = masterCharacterDictionary?.[fig];
                            setSelectedCharacter({ name: fig, group: '연대기 인물', data: charData || '등록된 상세 해설이 없습니다.' });
                          }}
                          className={`px-3 py-1 rounded-lg border text-[12px] font-bold cursor-pointer hover:border-[#2563EB] ${bgSub}`}
                        >
                          {fig}
                        </button>
                        {idx < activeChronoEra.figures.length - 1 && <ArrowRight className={`w-3.5 h-3.5 ${txtSub}`} />}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[12px] font-bold block">주요 사건 &amp; 성경 본문 매핑</span>
                  {(activeChronoEra.events || []).map((evt, idx) => (
                    <div key={idx} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${bgSub}`}>
                      <span className="text-[13px] font-bold">{evt.name}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => openVerseModal(evt.refs)} className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${accentPill}`}>
                          {evt.refs}
                        </button>
                        <button type="button" onClick={() => setGalaxyModal({ isOpen: true, mode: 'arc', ref: evt.refs })} className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${amberPill}`}>
                          아크
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: 예언 성취 (KPI 대시보드 + 접이식 배경 + 즉시 대조 카드)      */}
        {/* ================================================================= */}
        {activeTab === 'prophecy' && prophecyReportData && (
          <div className="space-y-4">
            {/* 상단 KPI 스트립 */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className={`p-3.5 sm:p-4 rounded-2xl border ${bgCard}`}>
                <span className={`text-[10.5px] font-mono font-bold block ${txtSub}`}>TOTAL PROPHECIES</span>
                <span className="text-xl sm:text-2xl font-black text-[#2563EB] font-mono">400+</span>
                <span className={`text-[11px] block mt-0.5 ${txtSub}`}>구약 메시아 예언</span>
              </div>
              <div className={`p-3.5 sm:p-4 rounded-2xl border ${bgCard}`}>
                <span className={`text-[10.5px] font-mono font-bold block ${txtSub}`}>PROBABILITY</span>
                <span className="text-xl sm:text-2xl font-black text-[#D97706] font-mono">1 / 10¹⁷</span>
                <span className={`text-[11px] block mt-0.5 ${txtSub}`}>8개 동시 성취 확률</span>
              </div>
              <div className={`p-3.5 sm:p-4 rounded-2xl border ${bgCard}`}>
                <span className={`text-[10.5px] font-mono font-bold block ${txtSub}`}>CATEGORIES</span>
                <span className="text-xl sm:text-2xl font-black text-[#0D9488] font-mono">{(prophecyReportData.categories || []).length}개</span>
                <span className={`text-[11px] block mt-0.5 ${txtSub}`}>구속사 성취 영역</span>
              </div>
            </div>

            {/* 긴 서론/해석학 글은 아코디언으로 깔끔하게 접기 */}
            <div className={`rounded-2xl border overflow-hidden ${bgCard}`}>
              <button
                type="button"
                onClick={() => setShowProphecyTheory((v) => !v)}
                className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="text-[13px] font-bold">신학적·해석학적 배경 및 통계 변증 보기</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${txtSub} ${showProphecyTheory ? 'rotate-180' : ''}`} />
              </button>
              {showProphecyTheory && (
                <div className={`px-4 pb-4 pt-2 border-t ${borderCol} space-y-3 text-[12.5px] leading-relaxed ${txtSub}`}>
                  {(prophecyReportData.intro?.content || []).map((p, i) => <p key={i}>{p}</p>)}
                  {(prophecyReportData.statistics?.content || []).map((p, i) => <p key={`s_${i}`}>{p}</p>)}
                </div>
              )}
            </div>

            {/* 구약 ↔ 신약 대조 카드 */}
            <div className="space-y-3">
              {(prophecyReportData.categories || []).map((category, idx) => {
                const isOpen = expandedProphecySec === idx;
                return (
                  <div key={idx} className={`rounded-2xl border overflow-hidden ${bgCard}`}>
                    <button
                      type="button"
                      onClick={() => setExpandedProphecySec(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <h3 className="text-[14.5px] font-bold">{category.title}</h3>
                        <p className={`text-[12px] mt-0.5 ${txtSub}`}>{category.desc}</p>
                      </div>
                      <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${txtSub} ${isOpen ? 'rotate-90' : ''}`} />
                    </button>

                    {isOpen && (
                      <div className={`px-4 sm:px-5 pb-5 pt-3 border-t ${borderCol} space-y-3`}>
                        {(category.items || []).map((item, iIdx) => (
                          <div key={iIdx} className={`p-4 rounded-xl border ${bgSub} space-y-3`}>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="font-bold text-[13.5px]">{item.topic}</h4>
                                <p className={`text-[12.5px] leading-relaxed mt-1 ${txtSub}`}>{item.text}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => saveInsightToDiary(item.topic, `${item.old} → ${item.new}\n${item.text}`, item.new)}
                                className={`px-2 py-1 rounded-lg text-[10.5px] font-bold shrink-0 cursor-pointer ${sagePill}`}
                              >
                                다이어리
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center">
                              <button
                                type="button"
                                onClick={() => openVerseModal(item.old)}
                                className={`sm:col-span-5 p-3 rounded-xl border text-left cursor-pointer hover:border-[#D97706] ${bgCard}`}
                              >
                                <span className="text-[10px] font-bold text-[#D97706] block">구약 예언</span>
                                <span className="text-[13px] font-bold">{item.old}</span>
                              </button>
                              <div className="sm:col-span-1 flex justify-center">
                                <ArrowDown className={`w-4 h-4 sm:-rotate-90 ${txtSub}`} />
                              </div>
                              <button
                                type="button"
                                onClick={() => openVerseModal(item.new)}
                                className={`sm:col-span-5 p-3 rounded-xl border text-left cursor-pointer hover:border-[#2563EB] ${bgCard}`}
                              >
                                <span className="text-[10px] font-bold text-[#2563EB] block">신약 성취</span>
                                <span className="text-[13px] font-bold">{item.new}</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: 절기 인포 (상징별 개별 아이콘 + 고난주간 요일 스위처)         */}
        {/* ================================================================= */}
        {activeTab === 'holyweek' && holyWeekData && (
          <div className="space-y-5">
            {/* 종려주일 */}
            <section className={`rounded-2xl border overflow-hidden ${bgCard}`}>
              <div className={`p-5 border-b ${borderCol} flex flex-col sm:flex-row sm:items-center justify-between gap-2`}>
                <div>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md inline-block mb-1 ${sagePill}`}>PALM SUNDAY</span>
                  <h2 className="text-lg font-black">{holyWeekData.palmSunday.title}</h2>
                  <p className={`text-[12px] ${txtSub}`}>{holyWeekData.palmSunday.subtitle}</p>
                </div>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(holyWeekData.palmSunday.symbols || []).map((sym, i) => {
                  const IconC = PALM_ICONS[i % PALM_ICONS.length];
                  return (
                    <div key={i} className={`p-4 rounded-xl border ${bgSub} flex flex-col justify-between gap-2.5`}>
                      <div className="space-y-1.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${sagePill}`}>
                          <IconC className="w-4 h-4" />
                        </div>
                        <h3 className="text-[14px] font-bold">{sym.title}</h3>
                        {sym.situation && <p className={`text-[11.5px] leading-relaxed ${txtSub}`}>{sym.situation}</p>}
                        <p className="text-[12.5px] leading-relaxed">{sym.meaning}</p>
                      </div>
                      {sym.verse && (
                        <button type="button" onClick={() => openVerseModal(sym.verse)} className="text-[11.5px] font-bold text-[#0D9488] hover:underline text-left cursor-pointer">
                          {sym.verse} →
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 고난주간 (요일 스위처로 컴팩트 집중 묵상) */}
            <section className={`rounded-2xl border overflow-hidden ${bgCard}`}>
              <div className={`p-5 border-b ${borderCol} space-y-3`}>
                <div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md inline-block mb-1 bg-rose-500/12 text-rose-500">HOLY WEEK</span>
                  <h2 className="text-lg font-black">{holyWeekData.holyWeek.title}</h2>
                </div>
                <div className="flex gap-1.5 overflow-x-auto hide-scrollbar">
                  {(holyWeekData.holyWeek.timeline || []).map((d, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedHolyDayIdx(i)}
                      className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedHolyDayIdx === i ? 'bg-[#E11D48] text-white' : `${bgSub} ${txtSub} border`
                      }`}
                    >
                      {d.day}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const day = (holyWeekData.holyWeek.timeline || [])[selectedHolyDayIdx] || holyWeekData.holyWeek.timeline?.[0];
                if (!day) return null;
                return (
                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[15.5px] font-black">
                        {day.day} <span className={`text-[13px] font-semibold ml-1 ${txtSub}`}>{day.title}</span>
                      </h3>
                      <button type="button" onClick={() => openVerseModal(day.verse)} className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer ${accentPill}`}>
                        {day.verse}
                      </button>
                    </div>
                    <p className={`text-[13px] leading-relaxed ${txtSub}`}>{day.detail}</p>
                    <div className={`p-3.5 rounded-xl border text-[12.5px] leading-relaxed ${bgSub}`}>
                      <span className="font-bold text-[#E11D48] block mb-1">구속사적 의미</span>
                      <span className={txtSub} dangerouslySetInnerHTML={{ __html: day.theology.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>') }} />
                    </div>
                  </div>
                );
              })()}
            </section>

            {/* 부활절 */}
            <section className={`rounded-2xl border overflow-hidden ${bgCard}`}>
              <div className={`p-5 border-b ${borderCol}`}>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md inline-block mb-1 ${amberPill}`}>EASTER</span>
                <h2 className="text-lg font-black">{holyWeekData.easter.title}</h2>
                <p className={`text-[12px] ${txtSub}`}>{holyWeekData.easter.subtitle}</p>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(holyWeekData.easter.symbols || []).map((sym, i) => {
                  const IconC = EASTER_ICONS[i % EASTER_ICONS.length];
                  return (
                    <div key={i} className={`p-4 rounded-xl border ${bgSub} flex flex-col justify-between gap-2.5`}>
                      <div className="space-y-1.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${amberPill}`}>
                          <IconC className="w-4 h-4" />
                        </div>
                        <h3 className="text-[14px] font-bold">{sym.title}</h3>
                        <p className={`text-[12.5px] leading-relaxed ${txtSub}`}>{sym.text}</p>
                      </div>
                      {sym.verse && (
                        <button type="button" onClick={() => openVerseModal(sym.verse)} className="text-[11.5px] font-bold text-[#D97706] hover:underline text-left cursor-pointer">
                          {sym.verse} →
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 5: 인물 관계망 (그룹 필터 · 인물 검색 · 1촌 하이라이트 · 겹침 0%) */}
        {/* ================================================================= */}
        {activeTab === 'network' && (
          <div className="space-y-3">
            <div className={`p-3 rounded-2xl border ${bgCard} flex flex-wrap items-center justify-between gap-2`}>
              <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                {[
                  { id: 'ALL', label: '전체' },
                  { id: '인물', label: '인물' },
                  { id: '사건', label: '사건' },
                  { id: '신', label: '신' },
                  { id: '사물', label: '사물' }
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setNetGroupFilter(g.id);
                      setFocusedNetNodeId(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer whitespace-nowrap ${
                      netGroupFilter === g.id ? 'bg-[#2563EB] text-white' : `${bgSub} ${txtSub}`
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
                {focusedNetNodeId && (
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedNetNodeId(null);
                      graphRef.current?.zoomToFit(450, 48);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    포커스 해제 ({focusedNetNodeId})
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={netSearch}
                  onChange={(e) => setNetSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleNetSearchFocus()}
                  placeholder="인물 이름 찾기..."
                  className={`w-36 sm:w-44 h-8 px-2.5 rounded-lg border text-[12px] outline-none select-text ${bgSub}`}
                />
                <button type="button" onClick={handleNetSearchFocus} className="h-8 px-2.5 rounded-lg bg-[#2563EB] text-white text-[11.5px] font-bold cursor-pointer">
                  이동
                </button>
              </div>
            </div>

            <div
              ref={graphContainerRef}
              className={`w-full h-[64dvh] min-h-[440px] rounded-2xl border overflow-hidden relative ${bgCard}`}
            >
              {graphSize.width > 0 && (
                <ForceGraph2D
                  ref={graphRef}
                  graphData={displayGraph}
                  width={graphSize.width}
                  height={graphSize.height}
                  cooldownTicks={120}
                  onNodeClick={handleNodeClick}
                  onEngineStop={() => graphRef.current?.zoomToFit(500, 56)}
                  nodeCanvasObject={(node, ctx, globalScale) => {
                    const label = node.id;
                    const isCenter = label === '예수 그리스도';
                    const isFocused = focusedNetNodeId === label;
                    const isNeighbor = focusedNetNodeId ? neighborMap.get(focusedNetNodeId)?.has(label) : false;
                    const dimmed = Boolean(focusedNetNodeId && !isFocused && !isNeighbor);

                    const radius = isCenter ? 8 / globalScale : isFocused ? 7 / globalScale : 4.5 / globalScale;

                    ctx.save();
                    ctx.globalAlpha = dimmed ? 0.16 : 1;
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI, false);
                    ctx.fillStyle = isCenter ? '#E11D48' : TYPE_COLORS[node.group] || '#2563EB';
                    ctx.fill();

                    // 축소 상태에서는 핵심 인물·포커스·1촌 이웃만 라벨 표시하여 겹침 원천 차단
                    const shouldShowLabel = globalScale >= 1.35 || isCenter || isFocused || isNeighbor || CORE_HERO_NODES.has(label);
                    if (shouldShowLabel) {
                      const fontSize = Math.max(9, 12) / globalScale;
                      ctx.font = `${isCenter || isFocused ? 'bold ' : ''}${fontSize}px sans-serif`;
                      ctx.textAlign = 'center';
                      ctx.textBaseline = 'top';
                      ctx.fillStyle = isCenter ? '#E11D48' : isDark ? '#F8FAFC' : '#111827';
                      ctx.fillText(label, node.x, node.y + radius + 3 / globalScale);
                    }
                    ctx.restore();
                  }}
                  linkColor={(link) => {
                    const s = typeof link.source === 'object' ? link.source.id : link.source;
                    const tId = typeof link.target === 'object' ? link.target.id : link.target;
                    if (focusedNetNodeId) {
                      return s === focusedNetNodeId || tId === focusedNetNodeId
                        ? '#2563EB'
                        : isDark
                        ? 'rgba(255,255,255,0.04)'
                        : 'rgba(15,23,42,0.04)';
                    }
                    return isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)';
                  }}
                  linkWidth={(link) => {
                    const s = typeof link.source === 'object' ? link.source.id : link.source;
                    const tId = typeof link.target === 'object' ? link.target.id : link.target;
                    return focusedNetNodeId && (s === focusedNetNodeId || tId === focusedNetNodeId) ? 2.4 : 1.2;
                  }}
                />
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 6: 고고학 성경 지도 (자동 투어 재생 + 이전/다음 유적지 이동)    */}
        {/* ================================================================= */}
        {activeTab === 'map' && (
          <div className={`flex flex-col md:flex-row w-full h-[74dvh] min-h-[500px] rounded-2xl border overflow-hidden ${bgCard}`}>
            <div className={`flex flex-col w-full h-[42%] md:h-full md:w-[320px] shrink-0 border-b md:border-b-0 md:border-r ${borderCol}`}>
              <div className={`p-3 border-b ${borderCol} space-y-2`}>
                <div className="flex gap-1.5">
                  <select
                    value={activeRouteId}
                    onChange={(e) => {
                      setIsMapTourPlaying(false);
                      setActiveRouteId(e.target.value);
                      setSelectedLoc(null);
                    }}
                    className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl text-[12px] font-bold border outline-none cursor-pointer ${bgSub}`}
                  >
                    {allRoutesList.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setIsMapTourPlaying((v) => !v)}
                    className={`px-2.5 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                      isMapTourPlaying ? 'bg-[#E11D48] text-white' : 'bg-[#2563EB] text-white'
                    }`}
                    title="여정 순서대로 자동 투어"
                  >
                    {isMapTourPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>투어</span>
                  </button>
                </div>

                <div className={`flex items-center gap-1.5 px-2.5 h-8 rounded-xl border ${bgSub}`}>
                  <Search className={`w-3.5 h-3.5 ${txtSub}`} />
                  <input
                    type="text"
                    value={mapSearch}
                    onChange={(e) => setMapSearch(e.target.value)}
                    placeholder="지명·사건 검색..."
                    className="flex-1 min-w-0 bg-transparent text-[12px] outline-none select-text"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto hide-scrollbar divide-y divide-black/5 dark:divide-white/5">
                {filteredRoutePlaces.map((loc, idx) => {
                  const isSel = selectedLoc?.id === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        setIsMapTourPlaying(false);
                        setSelectedLoc(loc);
                      }}
                      className={`w-full p-3 text-left flex items-start gap-2.5 cursor-pointer transition-colors ${
                        isSel ? accentPill : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${isSel ? 'bg-[#E11D48] text-white' : bgSub}`}>
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12.5px] font-bold truncate">{loc.name}</span>
                          <span className={`text-[10px] font-mono shrink-0 ${txtSub}`}>{loc.verse.split(' ')[0]}</span>
                        </div>
                        <span className={`text-[11px] block truncate mt-0.5 ${txtSub}`}>{loc.event}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="w-full h-[58%] md:h-full md:flex-1 relative z-0">
              <div className="absolute top-3 right-3 z-[1000] flex p-1 rounded-xl bg-black/75 backdrop-blur-md border border-white/15 gap-1">
                {[
                  { id: 'satellite', label: '위성' },
                  { id: 'topo', label: '지형도' },
                  { id: 'osm', label: '표준' }
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMapTileType(m.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      mapTileType === m.id ? 'bg-[#2563EB] text-white' : 'text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <MapContainer center={[31.7, 35.2]} zoom={6} scrollWheelZoom={true} style={{ height: '100%', width: '100%', zIndex: 0 }}>
                <MapController selectedLoc={selectedLoc} positions={mapPositions} />
                {mapTileType === 'satellite' && (
                  <>
                    <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" maxZoom={18} />
                    <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" maxZoom={18} />
                  </>
                )}
                {mapTileType === 'topo' && (
                  <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}" maxZoom={18} />
                )}
                {mapTileType === 'osm' && (
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
                )}

                {activeRoute?.places && (
                  <Polyline positions={activeRoute.places.map((p) => p.coords)} color={activeRoute.color || '#2563EB'} weight={3.5} opacity={0.85} dashArray={activeRoute.dashArray || '6, 6'} />
                )}

                {(activeRoute?.places || []).map((loc, idx) => (
                  <Marker
                    key={`${activeRoute.id}-${loc.id}`}
                    position={loc.coords}
                    icon={createPinIcon(selectedLoc?.id === loc.id, String(idx + 1))}
                    eventHandlers={{
                      click: () => {
                        setIsMapTourPlaying(false);
                        setSelectedLoc(loc);
                      }
                    }}
                  >
                    <Tooltip direction="top" offset={[0, -20]} opacity={0.95} className="custom-tooltip">
                      <span className="font-bold text-[12px]">{loc.name}</span>
                    </Tooltip>
                  </Marker>
                ))}
              </MapContainer>

              {selectedLoc && (
                <div className={`absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md p-4 rounded-2xl border shadow-2xl backdrop-blur-xl z-[1000] space-y-2.5 ${bgCard}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[15px] font-black">{selectedLoc.name}</h3>
                        {selectedLoc.nameOrig && (
                          <span className="text-[13px] font-serif font-bold text-[#D97706]" dir="rtl">{selectedLoc.nameOrig}</span>
                        )}
                      </div>
                      <span className={`text-[11px] ${txtSub}`}>{selectedLoc.region} · {selectedLoc.event}</span>
                    </div>
                    <button type="button" onClick={() => { setIsMapTourPlaying(false); setSelectedLoc(null); }} className={`p-1 cursor-pointer ${txtSub}`}>
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className={`text-[12px] leading-relaxed ${txtSub}`}>{selectedLoc.desc}</p>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => stepMapLocation(-1)} className={`p-1.5 rounded-lg border cursor-pointer ${bgSub}`} title="이전 유적지">
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => stepMapLocation(1)} className={`p-1.5 rounded-lg border cursor-pointer ${bgSub}`} title="다음 유적지">
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${selectedLoc.coords[0]},${selectedLoc.coords[1]}`}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-1 text-[11px] font-bold text-[#2563EB] flex items-center gap-0.5 hover:underline"
                      >
                        <MapPin className="w-3 h-3" /> 위성 <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => saveInsightToDiary(selectedLoc.name, selectedLoc.desc, selectedLoc.verse)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${sagePill}`}
                      >
                        다이어리
                      </button>
                      <button
                        type="button"
                        onClick={() => openVerseModal(selectedLoc.verse)}
                        className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-[11px] font-bold cursor-pointer"
                      >
                        {selectedLoc.verse}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* 모달 1: 개역개정 4판 성경 본문 + 원어 · 아크 · 다이어리 · QT · GRAM 연동 */}
      {popupVerseData && (
        <div onClick={() => setPopupVerseData(null)} className="fixed inset-0 bg-black/65 backdrop-blur-xs z-[1100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border shadow-2xl max-h-[85dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] ${bgCard}`}>
            <div className={`px-5 py-3.5 border-b flex items-center justify-between gap-2 ${borderCol}`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold shrink-0 ${amberPill}`}>개역개정 4판</span>
                <h3 className="font-bold text-[14.5px] truncate">{popupVerseData.query}</h3>
              </div>
              <button type="button" onClick={() => setPopupVerseData(null)} className={`p-1 cursor-pointer ${txtSub}`}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 flex-1 hide-scrollbar">
              {popupVerseData.verses.length === 0 ? (
                <p className={`text-[13px] text-center py-6 ${txtSub}`}>해당 구절을 찾지 못했습니다.</p>
              ) : (
                popupVerseData.verses.map((v, i) => (
                  <div key={i} className={`p-3 rounded-xl border ${bgSub} space-y-2`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-[#2563EB]">{v.ref}</span>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => openInterlinearQuickView(v)} className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${sagePill}`}>
                          원어분해
                        </button>
                        <button type="button" onClick={() => setGalaxyModal({ isOpen: true, mode: 'arc', ref: v.ref })} className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${amberPill}`}>
                          아크
                        </button>
                      </div>
                    </div>
                    {v.pericope && <span className={`text-[11px] font-bold block ${txtSub}`}>[{v.pericope}]</span>}
                    <p className="text-[13.5px] leading-[1.75]">{v.text}</p>
                  </div>
                ))
              )}
            </div>

            {popupVerseData.verses.length > 0 && (
              <div className={`px-4 py-3 border-t ${borderCol} grid grid-cols-3 gap-2`}>
                <button
                  type="button"
                  onClick={() => {
                    const combined = popupVerseData.verses.map((v) => `${v.ref} ${v.text}`).join('\n');
                    saveInsightToDiary(popupVerseData.query, combined, popupVerseData.query);
                  }}
                  className={`py-2 rounded-xl text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer ${sagePill}`}
                >
                  <NotebookPen className="w-3.5 h-3.5" /> 다이어리
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const combined = popupVerseData.verses.map((v) => `${v.ref} ${v.text}`).join('\n');
                    saveInsightToQt(popupVerseData.query, combined);
                  }}
                  className={`py-2 rounded-xl text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer ${accentPill}`}
                >
                  <Target className="w-3.5 h-3.5" /> 매일 QT
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const combined = popupVerseData.verses.map((v) => `${v.ref} ${v.text}`).join('\n');
                    shareWikiToGtcGram(popupVerseData.query, combined, popupVerseData.query);
                  }}
                  className="py-2 rounded-xl bg-[#E11D48] text-white text-[11.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" /> GRAM
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 모달 2: 인라인 원어 형태소 분해 + 다이어리 단어카드 직통 저장 */}
      {interlinearModal && (
        <div onClick={() => setInterlinearModal(null)} className="fixed inset-0 bg-black/70 backdrop-blur-xs z-[1150] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl border shadow-2xl max-h-[85dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] ${bgCard}`}>
            <div className={`px-5 py-3.5 border-b flex items-center justify-between gap-2 ${borderCol}`}>
              <span className="font-bold text-[14.5px] text-[#0D9488]">{interlinearModal.ref} 원어 형태소</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => jumpToInterlinearStudio(interlinearModal.bookKo, interlinearModal.chapter, interlinearModal.verse)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${accentPill}`}
                >
                  원어 연구실 이동 →
                </button>
                <button type="button" onClick={() => setInterlinearModal(null)} className={`p-1 cursor-pointer ${txtSub}`}>
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 flex-1 hide-scrollbar">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className={`font-mono font-bold ${txtSub}`}>
                  출처: {interlinearModal.isOT ? SCHOLARLY_SOURCE_REGISTRY.primary_ot.workTitle : SCHOLARLY_SOURCE_REGISTRY.primary_nt.workTitle}
                </span>
              </div>
              <p className={`p-3 rounded-xl border text-[13px] leading-relaxed ${bgSub}`}>{interlinearModal.text}</p>

              {isLoadingInterlinear ? (
                <div className={`py-8 text-center text-[12.5px] ${txtSub}`}>원어 형태소 불러오는 중...</div>
              ) : interlinearWords.length === 0 ? (
                <div className={`py-8 text-center text-[12.5px] ${txtSub}`}>등록된 원어 분해 데이터가 없습니다.</div>
              ) : (
                <div className="space-y-3">
                  {interlinearPhrases.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11.5px] font-bold text-[#2563EB] block">문구별 원어 파싱 ({interlinearPhrases.length}문구)</span>
                      {interlinearPhrases.map((ph) => (
                        <div key={ph.id} className={`p-2.5 rounded-xl border ${bgSub} space-y-1`}>
                          <div className="flex items-center justify-between text-[10.5px]">
                            <span className="font-bold text-[#0D9488]">{ph.index}. {ph.roleLabel}</span>
                            {ph.pronPhrase && <span className={`font-mono ${txtSub}`}>[{ph.pronPhrase}]</span>}
                          </div>
                          <div style={getOriginalTextStyle(interlinearModal.isOT)} dir={interlinearModal.isOT ? 'rtl' : 'ltr'} className={`text-[17px] font-bold ${interlinearModal.isOT ? 'text-right' : 'text-left'}`}>
                            {normalizeOriginalScript(ph.originalPhrase, interlinearModal.isOT, 'vowels')}
                          </div>
                          <div className="text-[12px] font-semibold">{ph.korLiteral}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" dir={interlinearModal.isOT ? 'rtl' : 'ltr'}>
                    {interlinearWords.map((w) => (
                      <div key={w.id} className={`p-3 rounded-xl border ${bgSub} flex flex-col justify-between gap-1.5`}>
                        <div className="flex items-center justify-between gap-1">
                          <span style={getOriginalTextStyle(w.isOT)} className="text-[18px] font-bold text-[#D97706]">{w.inflected}</span>
                          <button type="button" onClick={() => speakOriginalText(w.inflected, w.isOT)} className="p-1 cursor-pointer">
                            <Volume2 className="w-3.5 h-3.5 text-[#2563EB]" />
                          </button>
                        </div>
                        <div dir="ltr" className="text-left space-y-0.5">
                          <div className="text-[12px] font-bold truncate">{w.kor}</div>
                          <div className={`text-[10px] font-mono ${txtSub} truncate`}>{w.strongs} {w.pron}</div>
                          {w.grammar && <div className={`text-[10px] ${txtSub} truncate`}>{w.grammar}</div>}
                        </div>
                        <button type="button" dir="ltr" onClick={() => saveWordCardToDiary(w)} className={`w-full py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${sagePill}`}>
                          + 다이어리 카드
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 모달 3: 인물 상세 모달 */}
      {selectedCharacter && (
        <div onClick={() => setSelectedCharacter(null)} className="fixed inset-0 bg-black/65 backdrop-blur-xs z-[1100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border shadow-2xl max-h-[85dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] ${bgCard}`}>
            <div className={`px-5 py-3.5 border-b flex items-center justify-between ${borderCol}`}>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold ${accentPill}`}>{selectedCharacter.group}</span>
                <h3 className="font-bold text-[15.5px]">{selectedCharacter.name}</h3>
              </div>
              <button type="button" onClick={() => setSelectedCharacter(null)} className={`p-1 cursor-pointer ${txtSub}`}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 flex-1 hide-scrollbar">
              {typeof selectedCharacter.data === 'string' ? (
                <p className="text-[13.5px] leading-[1.75] whitespace-pre-wrap">{selectedCharacter.data}</p>
              ) : (
                Object.entries(selectedCharacter.data).map(([k, val]) => (
                  <div key={k} className="space-y-1">
                    <h4 className="text-[12px] font-bold text-[#2563EB] uppercase">{k}</h4>
                    <p className={`text-[13px] leading-[1.7] whitespace-pre-wrap ${txtSub}`}>{val}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 모달 4: 신구약 구속사 아크 & 지식 은하계 팝업 */}
      {galaxyModal.isOpen && BibleGalaxyArcModal && (
        <div className="fixed inset-0 z-[1180]">
          <BibleGalaxyArcModal
            isOpen={galaxyModal.isOpen}
            onClose={() => setGalaxyModal((p) => ({ ...p, isOpen: false }))}
            initialViewMode={galaxyModal.mode}
            focusReference={galaxyModal.ref}
          />
        </div>
      )}
    </div>
  );
}