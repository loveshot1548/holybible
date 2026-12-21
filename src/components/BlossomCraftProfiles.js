// src/components/BlossomCraftProfiles.js
// 블라썸토퍼 아틀리에 Pro v13.0 — 7대 공방 완전 독립 상용 스튜디오 프로필 · 실전 1클릭 스타터 도안 · 공방별 전용 벡터 생성기 · 인스타/네이버 블로그 제작·촬영 가이드
import { mkBlossomId, createSilhouetteOffsetElement, getElementBounds } from './BlossomCraftEngine';

export const CRAFT_STUDIO_PROFILES = {
  glass_art: {
    id: 'glass_art',
    studioCode: 'STAINED GLASS',
    studioName: '글라스아트 · 스테인드 스튜디오',
    tagline: '납선 2~6mm · 컬러 필름 재단 · 창가 자연광 프리즘 시뮬레이션',
    accent: '#1E6B60',
    accentHover: '#15544B',
    accentSoftLight: '#E8F4F2',
    accentSoftDark: 'rgba(30, 107, 96, 0.24)',
    canvasMatLight: '#E7EFEF',
    canvasMatDark: '#0D1312',
    strokeLabel: '납선 폭',
    strokeColorLabel: '납선 색상',
    layerUnitLabel: '유리·납선층',
    addLayerLabel: '유리층 추가',
    materialTabLabel: '필름·납선',
    bomTabLabel: '납선·견적',
    defaultLineRole: 'cut',
    defaultStrokeColor: '#22201E',
    defaultStrokeWidth: 3.0,
    allowedMaterials: ['glass_marble', 'glass_cathedral', 'glass_water', 'glass_opal', 'leadline'],
    priorityTools: ['sketch', 'pen', 'bucket', 'shape', 'select', 'node_edit', 'curve', 'line', 'eraser', 'lasso', 'eyedropper', 'text', 'hand'],
    brushes: [
      { id: 'marker', label: '납선 3mm', desc: '표준 스테인드글라스 입체 리드라인', defaultWidth: 3.0, opacity: 0.99 },
      { id: 'calligraphy', label: '세밀 납선 2mm', desc: '꽃잎·곡선·미니 선캐처용 얇은 납선', defaultWidth: 2.0, opacity: 0.98 },
      { id: 'watercolor', label: '유리 필름 채색', desc: '반투명 마블·캐시드럴 시트지 채색', defaultWidth: 5.5, opacity: 0.64 },
      { id: 'pencil', label: '밑그림 보조선', desc: '유리판 하단 고정용 도안 가이드선', defaultWidth: 0.9, opacity: 0.72 }
    ],
    lineRoles: [
      { id: 'cut', label: '납선 패스', short: 'LEAD', stroke: '#22201E', dash: '' },
      { id: 'print', label: '필름 재단선', short: 'FILM', stroke: '#1E6B60', dash: '' },
      { id: 'score', label: '유리 외곽', short: 'GLASS', stroke: '#3B6E8C', dash: '2.5 1.8' },
      { id: 'guide', label: '밑그림선', short: 'GUIDE', stroke: '#7A8C89', dash: '1.2 1.6' }
    ],
    inspectorActions: ['glass_lead_border', 'optimize_nodes', 'step_repeat'],
    emptyTitle: '글라스아트 · 스테인드 스튜디오',
    emptyDesc: '유리판 아래 도안을 대고 필름을 재단한 뒤 2~4.5mm 납선으로 마감하는 실제 공방 공정을 그대로 설계합니다.',
    starters: [
      { id: 'glass_arch', label: '아치 창문 도안', sub: '3mm 납선 + 마블필름' },
      { id: 'glass_suncatcher', label: '보태니컬 선캐처', sub: '2mm 납선 + 타공' },
      { id: 'trace', label: '스케치·PDF 인식', sub: '도안 자동 벡터화' }
    ],
    snsGuide: {
      channelTip: '창가 역광 45° 각도에서 손으로 들고 찍거나, 오후 햇살 그림자가 벽에 비치는 컷을 1번 썸네일로 배치하면 인스타 저장률이 높습니다.',
      reelsHook: '필름 기포 헤라 밀착 → 45° 납선 사선 커팅 → 본폴더 압착 → 창가 역광 공개 3초 전환 릴스',
      hashtags: '#글라스아트 #스테인드글라스 #선캐처만들기 #원데이클래스 #김포공방 #블라썸토퍼 #유리공예 #감성소품',
      processSteps: [
        '1. 유리판/아크릴판을 알코올 스왑으로 탈지한 뒤 도안 종이를 뒷면에 마스킹 테이프로 고정합니다.',
        '2. 컬러 필름지는 납선 중심선까지 1~2mm 여유를 두고 재단해 헤라로 기포 없이 밀착합니다.',
        '3. 직선·큰 곡선부터 3mm 납선 테이프를 붙이고, 교차점은 45° 사선 커팅 후 본폴더로 단단히 압착 마감합니다.'
      ]
    }
  },

  topper: {
    id: 'topper',
    studioCode: 'PAPERCRAFT',
    studioName: '페이퍼크래프트 토퍼 스튜디오',
    tagline: '머메이드·특수지 18종 · 실루엣 1·2·3차 오프셋 · 폼테이프 Z단차',
    accent: '#C47B6A',
    accentHover: '#AB6352',
    accentSoftLight: '#FAF1EE',
    accentSoftDark: 'rgba(196, 123, 106, 0.24)',
    canvasMatLight: '#EFEAE4',
    canvasMatDark: '#120F0E',
    strokeLabel: '커팅선 굵기',
    strokeColorLabel: '커팅선 색상',
    layerUnitLabel: '종이 레이어',
    addLayerLabel: '종이층 추가',
    materialTabLabel: '지류·커팅선',
    bomTabLabel: '치수·원가',
    defaultLineRole: 'cut',
    defaultStrokeColor: '#C84B31',
    defaultStrokeWidth: 1.3,
    allowedMaterials: [
      'paper_mermaid_350', 'paper_mermaid_210', 'paper_rendezvous', 'paper_tant', 'paper_kraft', 'paper_snow',
      'paper_stardream', 'paper_majestic', 'paper_curious', 'paper_foil_champagne', 'paper_foil_rose',
      'paper_foil_silver', 'paper_glitter', 'paper_hologram', 'paper_vellum', 'paper_velvet', 'paper_hanji', 'paper_ohp'
    ],
    priorityTools: ['text', 'shape', 'select', 'pen', 'node_edit', 'sketch', 'bucket', 'lasso', 'line', 'curve', 'eraser', 'eyedropper', 'hand'],
    brushes: [
      { id: 'calligraphy', label: '정밀 커팅 패스', desc: '실루엣 카메오 컷팅용 깔끔한 외곽선', defaultWidth: 1.3, opacity: 1.0 },
      { id: 'marker', label: '손글씨 레터링펜', desc: '두툼한 한글/영문 캘리 토퍼 문구', defaultWidth: 2.8, opacity: 0.98 },
      { id: 'pencil', label: '레이아웃 밑그림', desc: '자간·받침지 구도 스케치 보조선', defaultWidth: 0.9, opacity: 0.74 },
      { id: 'watercolor', label: '리본·장식 포인트', desc: '오브제 포인트 컬러·레이어 강조', defaultWidth: 4.2, opacity: 0.56 }
    ],
    lineRoles: [
      { id: 'cut', label: '커팅선', short: 'CUT', stroke: '#C84B31', dash: '' },
      { id: 'print', label: '인쇄선', short: 'PRINT', stroke: '#1C1917', dash: '' },
      { id: 'score', label: '접는선', short: 'SCORE', stroke: '#7C5A3C', dash: '2.5 1.8' },
      { id: 'guide', label: '배치선', short: 'GUIDE', stroke: '#4E8296', dash: '1.2 1.6' }
    ],
    inspectorActions: ['triple_offset', 'attach_stick', 'optimize_nodes', 'step_repeat'],
    emptyTitle: '페이퍼크래프트 토퍼 스튜디오',
    emptyDesc: '실루엣 스튜디오 방식으로 글자·도형에 +2.5/+5.0/+7.5mm 다중 받침지를 쌓고 폼테이프 단차와 아크릴 막대를 설계합니다.',
    starters: [
      { id: 'topper_basic', label: '3단 레이어드 토퍼', sub: '350g 베이스 + 폼단차' },
      { id: 'shape', label: '도형 · 글자 놓기', sub: '자유 커스텀 배치' },
      { id: 'trace', label: '스케치·PDF 인식', sub: '손글씨 커팅선 추출' }
    ],
    snsGuide: {
      channelTip: '블로그 포스팅엔 실루엣 컷팅 전/후 종이 두께(350g vs 210g) 비교 클로즈업과 폼테이프 입체 단차 측면 샷을 넣으면 주문 전환율이 올라갑니다.',
      reelsHook: '실루엣 카메오 매트 떼어내기(ASMR) → 1·2·3단 폼테이프 적층 → 아크릴 막대 부착 완성 샷',
      hashtags: '#케이크토퍼 #토퍼제작 #여행토퍼 #용돈토퍼 #실루엣카메오 #페이퍼크래프트 #블라썸토퍼 #김포토퍼',
      processSteps: [
        '1. 독립된 한글 자모(ㅇ, ㅎ 점, 띄어쓰기)가 떨어지지 않도록 +2.5~3mm 오프셋 받침층으로 하나로 연결(Weld)합니다.',
        '2. 머메이드지 350g은 날깊이 7·강도 33·속도 2·2패스(오버컷 ON)로 설정해 예각 뜯김을 방지합니다.',
        '3. 층 사이는 1.5mm 양면 폼테이프로 입체 단차를 주고, 아크릴 막대는 무게중심 하단 30% 깊이에 글루건 고정합니다.'
      ]
    }
  },

  birthday_topper: {
    id: 'birthday_topper',
    studioCode: 'BIRTHDAY TOPPER',
    studioName: '생일토퍼 · 파티 스튜디오',
    tagline: '샴페인골드 호일 · 논셰드 글리터 · 케이크 1~3호 폭 맞춤 설계',
    accent: '#C9783E',
    accentHover: '#AE632D',
    accentSoftLight: '#FDF2E9',
    accentSoftDark: 'rgba(201, 120, 62, 0.24)',
    canvasMatLight: '#F3ECE4',
    canvasMatDark: '#14100C',
    strokeLabel: '호일 커팅선',
    strokeColorLabel: '테두리 색상',
    layerUnitLabel: '파티 토퍼층',
    addLayerLabel: '받침층 추가',
    materialTabLabel: '호일·글리터',
    bomTabLabel: '케이크·원가',
    defaultLineRole: 'cut',
    defaultStrokeColor: '#B86228',
    defaultStrokeWidth: 1.3,
    allowedMaterials: [
      'paper_foil_champagne', 'paper_foil_rose', 'paper_foil_silver', 'paper_glitter', 'paper_hologram',
      'paper_mermaid_350', 'paper_mermaid_210', 'paper_stardream', 'paper_snow', 'paper_ohp'
    ],
    priorityTools: ['text', 'shape', 'select', 'sketch', 'bucket', 'pen', 'node_edit', 'lasso', 'line', 'curve', 'eraser', 'eyedropper', 'hand'],
    brushes: [
      { id: 'marker', label: '파티 레터링펜', desc: '생일 문구·숫자용 굵고 탄력 있는 브러시', defaultWidth: 3.0, opacity: 1.0 },
      { id: 'calligraphy', label: '호일 커팅선', desc: '미러 골드·로즈골드지 정밀 외곽선', defaultWidth: 1.3, opacity: 1.0 },
      { id: 'watercolor', label: '글리터 포인트', desc: '왕관·별·폭죽 스파클 강조 효과', defaultWidth: 4.5, opacity: 0.62 },
      { id: 'pencil', label: '케이크 폭 가이드', desc: '1호(15cm)·2호(18cm) 케이크 기준선', defaultWidth: 0.9, opacity: 0.72 }
    ],
    lineRoles: [
      { id: 'cut', label: '호일 커팅선', short: 'CUT', stroke: '#C9783E', dash: '' },
      { id: 'print', label: '문구 인쇄선', short: 'PRINT', stroke: '#2C221A', dash: '' },
      { id: 'score', label: '접는선', short: 'SCORE', stroke: '#9A6B3F', dash: '2.5 1.8' },
      { id: 'guide', label: '케이크 기준선', short: 'CAKE', stroke: '#6B8299', dash: '1.2 1.6' }
    ],
    inspectorActions: ['triple_offset', 'attach_stick', 'add_crown_accent', 'step_repeat'],
    emptyTitle: '생일토퍼 · 파티 스튜디오',
    emptyDesc: '도시락·1호(15cm)·2호(18cm) 케이크 비율에 맞춘 호일·글리터 다층 생일토퍼를 1클릭으로 바로 설계하세요.',
    starters: [
      { id: 'bday_hbd', label: 'HBD 왕관 토퍼', sub: '샴페인골드 + 3단 받침' },
      { id: 'bday_heart', label: '하트 숫자 토퍼', sub: '로즈골드 + 글리터' },
      { id: 'trace', label: '손글씨·캐릭터 인식', sub: '사진/도안 커팅선화' }
    ],
    snsGuide: {
      channelTip: '생일토퍼는 케이크 호수별(도시락 10cm / 1호 15cm / 2호 18cm) 실제 꽂은 비율 가이드 이미지를 함께 올리면 문의 응대 시간이 절반으로 줄어듭니다.',
      reelsHook: '글리터·샴페인골드 호일 빛 반짝임 슬로우 컷 + 생일 케이크 위 꽂는 순간 릴스',
      hashtags: '#생일토퍼 #생일케이크토퍼 #첫돌토퍼 #환갑토퍼 #케이크픽 #주문제작토퍼 #블라썸토퍼 #파티소품',
      processSteps: [
        '1. 도시락 케이크는 가로 90~110mm, 1호 케이크는 130~150mm, 2호는 160~180mm 폭으로 설계합니다.',
        '2. 논셰드 글리터지(300g)와 미러 호일지(280g)는 2패스 컷팅 + 칼날 보호용 뒷면 컷팅(미러 반전)을 확인합니다.',
        '3. 식품 접촉용 투명 아크릴 막대(120~150mm)를 하단 중앙에 고정하고 뒷면 마감지로 깔끔하게 덮습니다.'
      ]
    }
  },

  anniversary_topper: {
    id: 'anniversary_topper',
    studioCode: 'ANNIVERSARY',
    studioName: '기념일 · 웨딩 토퍼 아틀리에',
    tagline: '스타드림 펄지 · 반투명 벨럼 180g · 웨딩/백일/어버이날 세리프 캘리',
    accent: '#875B6C',
    accentHover: '#6E4656',
    accentSoftLight: '#F7EFF2',
    accentSoftDark: 'rgba(135, 91, 108, 0.24)',
    canvasMatLight: '#F0EBEE',
    canvasMatDark: '#130F11',
    strokeLabel: '정밀 커팅선',
    strokeColorLabel: '외곽선 색상',
    layerUnitLabel: '펄·벨럼층',
    addLayerLabel: '벨럼층 추가',
    materialTabLabel: '펄지·벨럼',
    bomTabLabel: '지류·원가',
    defaultLineRole: 'cut',
    defaultStrokeColor: '#7A4F60',
    defaultStrokeWidth: 1.2,
    allowedMaterials: [
      'paper_stardream', 'paper_majestic', 'paper_curious', 'paper_vellum', 'paper_velvet', 'paper_hanji',
      'paper_foil_champagne', 'paper_foil_rose', 'paper_rendezvous', 'paper_mermaid_350', 'paper_ohp'
    ],
    priorityTools: ['text', 'shape', 'pen', 'select', 'node_edit', 'sketch', 'bucket', 'curve', 'line', 'lasso', 'eraser', 'eyedropper', 'hand'],
    brushes: [
      { id: 'calligraphy', label: '캘리 딥펜', desc: '우아한 웨딩·기념일 세리프 필기선', defaultWidth: 1.4, opacity: 1.0 },
      { id: 'marker', label: '보태니컬 커팅선', desc: '월계수 잎·화환 아치 정밀 커팅선', defaultWidth: 1.2, opacity: 0.98 },
      { id: 'watercolor', label: '벨럼 안개층', desc: '반투명 트레이싱지(180g) 레이어 표현', defaultWidth: 5.0, opacity: 0.45 },
      { id: 'pencil', label: '대칭 여백선', desc: '황금비율 세리프 정렬 보조선', defaultWidth: 0.8, opacity: 0.72 }
    ],
    lineRoles: [
      { id: 'cut', label: '정밀 커팅선', short: 'CUT', stroke: '#875B6C', dash: '' },
      { id: 'print', label: '캘리 인쇄선', short: 'CALLI', stroke: '#2B2226', dash: '' },
      { id: 'score', label: '벨럼층', short: 'VELLUM', stroke: '#9B8290', dash: '2.5 1.8' },
      { id: 'guide', label: '여백 가이드', short: 'GUIDE', stroke: '#6E7F91', dash: '1.2 1.6' }
    ],
    inspectorActions: ['triple_offset', 'attach_stick', 'add_leaf_accent', 'optimize_nodes'],
    emptyTitle: '기념일 · 웨딩 토퍼 아틀리에',
    emptyDesc: '스타드림 진주 펄지, 반투명 벨럼지(180g), 보태니컬 화환으로 백일·웨딩·결혼기념일 프리미엄 토퍼를 완성하세요.',
    starters: [
      { id: 'anni_arch', label: '웨딩 아치 벨럼', sub: '펄지 + 반투명 벨럼' },
      { id: 'anni_100', label: '백일·기념일 화환', sub: '세리프 + 보태니컬 잎' },
      { id: 'trace', label: '캘리그라피 인식', sub: '손글씨 정밀 벡터화' }
    ],
    snsGuide: {
      channelTip: '린넨 천·드라이플라워 배경 위에서 벨럼 트레이싱지의 은은한 비침을 보여주는 플랫레이 사진이 웨딩/백일 고객층에 가장 반응이 좋습니다.',
      reelsHook: '벨럼지(180g) 위에 샴페인골드 영문 캘리를 얹는 순간의 은은한 레이어링 무드 릴스',
      hashtags: '#기념일토퍼 #웨딩토퍼 #백일토퍼 #결혼기념일토퍼 #어버이날토퍼 #벨럼토퍼 #블라썸토퍼 #감성토퍼',
      processSteps: [
        '1. 반투명 벨럼지(180g)는 접착제가 비치므로 글자 뒷면이나 화환 프레임 겹침 부위에만 점 접착합니다.',
        '2. 세리프 영문 필기체는 얇은 획이 찢어지지 않도록 최소 선폭 1.8mm 이상 확보하거나 펄지 받침층과 결합합니다.',
        '3. 벨럼지는 날깊이 3·강도 22·1패스로 약하게 커팅하고, 스타드림 285g은 날깊이 5·2패스로 깔끔하게 재단합니다.'
      ]
    }
  },

  shrinkles: {
    id: 'shrinkles',
    studioCode: 'SHRINKLES LAB',
    studioName: '슈링클스 열수축 키링·굿즈 랩',
    tagline: '42% 열수축 실시간 비교 · Ø6mm 타공→Ø2.5mm 오링 검증 · UV레진 도밍',
    accent: '#4E62AC',
    accentHover: '#3C4E94',
    accentSoftLight: '#EEF1FA',
    accentSoftDark: 'rgba(78, 98, 172, 0.24)',
    canvasMatLight: '#EAEFF8',
    canvasMatDark: '#0D1018',
    strokeLabel: '아웃라인 굵기',
    strokeColorLabel: '펜 색상',
    layerUnitLabel: '시트·레진층',
    addLayerLabel: '시트층 추가',
    materialTabLabel: '시트·레진',
    bomTabLabel: '수축·타공',
    defaultLineRole: 'print',
    defaultStrokeColor: '#1F2433',
    defaultStrokeWidth: 1.1,
    allowedMaterials: ['shrink_semi_white', 'shrink_clear', 'shrink_pastel', 'shrink_pencil', 'shrink_resin'],
    priorityTools: ['sketch', 'bucket', 'shape', 'select', 'eraser', 'pen', 'node_edit', 'text', 'lasso', 'line', 'curve', 'eyedropper', 'hand'],
    brushes: [
      { id: 'calligraphy', label: '유성 아웃라인', desc: '수축 후에도 번지지 않는 검정/컬러 선화', defaultWidth: 1.1, opacity: 1.0 },
      { id: 'pencil', label: '색연필 채색', desc: '반투명 프로스트 시트용 부드러운 색연필', defaultWidth: 2.4, opacity: 0.78 },
      { id: 'watercolor', label: '파스텔 그라데이션', desc: '수축 시 1.45배 발색되는 연한 파스텔 톤', defaultWidth: 5.5, opacity: 0.44 },
      { id: 'marker', label: '아크릴 마카', desc: '포스카/아크릴 불투명 포인트 채색', defaultWidth: 2.2, opacity: 0.96 }
    ],
    lineRoles: [
      { id: 'cut', label: '외곽 가위선', short: 'CUT', stroke: '#D64550', dash: '' },
      { id: 'print', label: '채색 선화', short: 'DRAW', stroke: '#232B45', dash: '' },
      { id: 'score', label: '타공 위치', short: 'PUNCH', stroke: '#4E62AC', dash: '2.0 1.5' },
      { id: 'guide', label: '덧대기선', short: 'TRACE', stroke: '#6E7EA8', dash: '1.2 1.6' }
    ],
    inspectorActions: ['add_punch_hole', 'step_repeat', 'optimize_nodes'],
    emptyTitle: '슈링클스 열수축 굿즈 랩',
    emptyDesc: '원판(100%)으로 넉넉하게 그린 뒤 상단 [구운후 42%] 모드로 완성 크기와 Ø6mm 타공의 O링 통과 여부를 바로 검증하세요.',
    starters: [
      { id: 'shrink_keyring', label: 'Ø6mm 키링 네임태그', sub: '원판 105mm → 완성 44mm' },
      { id: 'shrink_jibbitz', label: '지비츠 참 원판', sub: '구운후 25mm 맞춤' },
      { id: 'trace', label: '캐릭터·도안 덧대기', sub: '선화 + 채색 자동분리' }
    ],
    snsGuide: {
      channelTip: '구우기 전(100% 큰 원판)과 구운 후(42% 미니 완성품)를 나란히 둔 Before/After 비교 컷이 원데이 클래스·어린이 체험 모집에 가장 효과적입니다.',
      reelsHook: '열풍기(150°C)로 돌돌 말렸다 평평하게 쪼그라드는 5초 타임랩스 + UV레진 볼록 광택 도밍 릴스',
      hashtags: '#슈링클스 #슈링클스키링 #어린이체험 #지비츠만들기 #UV레진 #키링공방 #블라썸토퍼 #단체출강',
      processSteps: [
        '1. 수축 후 색감이 약 1.45배 진해지므로 반투명 프로스트 시트 거친 면에 색연필/파스텔을 평소보다 연하게 채색합니다.',
        '2. 굽기 전 반드시 Ø6mm 펀치로 타공(구운 후 약 Ø2.5mm → O링 통과 최적)하고, 모서리는 둥글게 가위질합니다.',
        '3. 150~160°C 열풍기/오븐으로 수축 직후 아크릴판으로 5초 평탄 압착 → 픽사티브 건조 후 UV레진 도밍 2~3분 경화합니다.'
      ]
    }
  },

  jesmonite: {
    id: 'jesmonite',
    studioCode: 'JESMONITE AC100',
    studioName: '제스모나이트 AC100 오브제 스튜디오',
    tagline: 'AC100 2.5:1 공식 배합 · 습식밀도 1.845g/cm³ 도면 역산 · 테라조/마블 패턴',
    accent: '#556B57',
    accentHover: '#415543',
    accentSoftLight: '#EEF3EE',
    accentSoftDark: 'rgba(85, 107, 87, 0.24)',
    canvasMatLight: '#ECEFE9',
    canvasMatDark: '#0E120F',
    strokeLabel: '몰드 윤곽선',
    strokeColorLabel: '선 색상',
    layerUnitLabel: '몰드·칩 층',
    addLayerLabel: '단면층 추가',
    materialTabLabel: 'AC100·칩',
    bomTabLabel: 'AC100 배합',
    defaultLineRole: 'cut',
    defaultStrokeColor: '#3D4F3E',
    defaultStrokeWidth: 1.6,
    allowedMaterials: ['jesmonite_terrazzo', 'jesmonite_marble', 'jesmonite_stone'],
    priorityTools: ['shape', 'select', 'curve', 'node_edit', 'bucket', 'sketch', 'pen', 'line', 'eraser', 'lasso', 'eyedropper', 'text', 'hand'],
    brushes: [
      { id: 'calligraphy', label: '몰드 외곽선', desc: '오벌·웨이비 트레이 실리콘 몰드 평면선', defaultWidth: 1.6, opacity: 1.0 },
      { id: 'marker', label: '테라조 칩 패턴', desc: '테라조 칩 크기·배색 배치 스케치', defaultWidth: 3.4, opacity: 0.94 },
      { id: 'watercolor', label: '마블 스월선', desc: '피그먼트 안료 마블링 흐름 가이드', defaultWidth: 5.2, opacity: 0.52 },
      { id: 'pencil', label: '내벽·단면선', desc: '최소 벽두께(8~10mm) 및 높이 단면선', defaultWidth: 0.9, opacity: 0.78 }
    ],
    lineRoles: [
      { id: 'cut', label: '몰드 외곽', short: 'MOLD', stroke: '#3D4F3E', dash: '' },
      { id: 'score', label: '내벽 오프셋', short: 'WALL', stroke: '#7A6855', dash: '2.5 1.8' },
      { id: 'print', label: '테라조·마블', short: 'CHIP', stroke: '#556B57', dash: '' },
      { id: 'guide', label: '단면 기준선', short: 'SECT', stroke: '#6B7E8A', dash: '1.2 1.6' }
    ],
    inspectorActions: ['inner_wall_9', 'terrazzo_scatter', 'optimize_nodes'],
    emptyTitle: '제스모나이트 AC100 오브제 스튜디오',
    emptyDesc: '실리콘 몰드 평면과 내벽(9mm)을 설계하면 도면 면적에서 AC100 베이스:리퀴드(2.5:1)와 피그먼트·테라조 칩 중량을 자동 계산합니다.',
    starters: [
      { id: 'jesmo_oval', label: '테라조 오벌 트레이', sub: '180×95mm · 내벽 9mm' },
      { id: 'jesmo_wavy', label: '마블 웨이비 코스터', sub: '120×115mm · 스월 패턴' },
      { id: 'trace', label: '실리콘 몰드 도안 인식', sub: '실측 외곽 자동 추출' }
    ],
    snsGuide: {
      channelTip: '테라조 칩이 드러나는 습식 사포질(220→400→800방) 전후 비교 사진과 AC100 친환경 무독성 소재 설명을 블로그에 넣으면 커플 데이트·기업 출강 문의가 높습니다.',
      reelsHook: '실리콘 몰드 탈형 순간 + 물 사포질로 테라조 칩이 선명하게 드러나는 ASMR 릴스',
      hashtags: '#제스모나이트 #제스모나이트원데이클래스 #테라조트레이 #마블트레이 #인테리어오브제 #김포공방 #블라썸토퍼 #커플데이트',
      processSteps: [
        '1. AC100 공식 비율 파우더 2.5 : 리퀴드 1로 계량하고, 리퀴드에 피그먼트(총중량 2% 이하)를 먼저 완전히 풀어줍니다.',
        '2. 파우더를 2~3회 나눠 저속 교반한 뒤 테라조 칩(15~25%)을 섞고, 실리콘 몰드에 주입 후 바닥을 톡톡 두드려 기포를 뺍니다.',
        '3. 18°C 기준 30분 후 탈형해 220→400→800→1200방 순으로 습식 샌딩하고, 완전 건조 후 전용 아크릴 실러/왁스를 2회 도포합니다.'
      ]
    }
  },

  foaming_ceramic: {
    id: 'foaming_ceramic',
    studioCode: 'FOAMING CERAMIC',
    studioName: '발포세라믹 오브제 스튜디오',
    tagline: '친환경 파우더:물 100:38 · 발포 팽창(+18%) 몰드 한계 · 최소 벽두께 8mm 검증',
    accent: '#965D42',
    accentHover: '#7B4A33',
    accentSoftLight: '#F8EFEA',
    accentSoftDark: 'rgba(150, 93, 66, 0.24)',
    canvasMatLight: '#F3EDE7',
    canvasMatDark: '#140F0D',
    strokeLabel: '성형선 굵기',
    strokeColorLabel: '선 색상',
    layerUnitLabel: '성형·유약층',
    addLayerLabel: '부조층 추가',
    materialTabLabel: '세라믹·유약',
    bomTabLabel: '배합·팽창',
    defaultLineRole: 'cut',
    defaultStrokeColor: '#6B422E',
    defaultStrokeWidth: 1.8,
    allowedMaterials: ['ceramic_porous', 'ceramic_matte', 'ceramic_gloss', 'ceramic_terracotta'],
    priorityTools: ['shape', 'curve', 'sketch', 'node_edit', 'select', 'bucket', 'pen', 'line', 'eraser', 'lasso', 'eyedropper', 'text', 'hand'],
    brushes: [
      { id: 'calligraphy', label: '유기적 성형선', desc: '페블·클라우드·화분 부드러운 외곽 성형', defaultWidth: 1.8, opacity: 1.0 },
      { id: 'marker', label: '부조 음각선', desc: '도자기 표면 카빙·양각 리브 질감선', defaultWidth: 2.6, opacity: 0.94 },
      { id: 'watercolor', label: '유약 채색 브러시', desc: '무광/유광 도자기 유약 톤 시뮬레이션', defaultWidth: 6.0, opacity: 0.56 },
      { id: 'pencil', label: '벽두께 가이드', desc: '기공 파손 방지 최소 8~10mm 보조선', defaultWidth: 0.9, opacity: 0.78 }
    ],
    lineRoles: [
      { id: 'cut', label: '성형 외곽', short: 'FORM', stroke: '#7A4832', dash: '' },
      { id: 'score', label: '음각·부조', short: 'CARVE', stroke: '#A36B4F', dash: '2.5 1.8' },
      { id: 'print', label: '유약 영역', short: 'GLAZE', stroke: '#4A6B66', dash: '' },
      { id: 'guide', label: '벽두께선', short: 'WALL', stroke: '#7D746D', dash: '1.2 1.6' }
    ],
    inspectorActions: ['inner_wall_8', 'ceramic_carve_dots', 'optimize_nodes'],
    emptyTitle: '발포세라믹 오브제 스튜디오',
    emptyDesc: '돌처럼 자연스러운 기공 질감과 +18% 발포 팽창률을 실시간 계산하며 화분·트레이·유기적 오브제를 설계합니다.',
    starters: [
      { id: 'ceramic_pebble', label: '페블 화분·트레이 SET', sub: '벽두께 10mm · 100:38' },
      { id: 'ceramic_vase', label: '아치 부조 오브제', sub: '유기적 리브 + 무광 유약' },
      { id: 'trace', label: '오브제 실루엣 인식', sub: '손스케치 단면 벡터화' }
    ],
    snsGuide: {
      channelTip: '발포세라믹의 거친 자연석 기공 질감 위에 스칸디아모스 이끼나 미니 다육이·인센스를 매치한 자연광 우드 테이블 컷이 인스타 감성 피드에서 가장 돋보입니다.',
      reelsHook: '파우더:물 8자 교반 → 몰드 안에서 폭신하게 발포 팽창하는 타임랩스 → 탈형 후 이끼/화분 스타일링 릴스',
      hashtags: '#발포세라믹 #발포세라믹원데이클래스 #도자기오브제 #미니화분 #세라믹트레이 #김포공방 #블라썸토퍼 #친환경공예',
      processSteps: [
        '1. 친환경 발포세라믹 파우더:물을 100:38 비율로 계량하고, 기공 텍스처가 고르게 생기도록 고속 거품기 대신 주걱으로 부드럽게 8자 교반합니다.',
        '2. 발포 시 약 15~20% 부풀어 오르므로 몰드 높이의 80% 이하까지만 주입하고, 벽 두께는 최소 8~10mm 이상 유지합니다.',
        '3. 완전 건조·경화 후 날카로운 하단 모서리만 400방으로 가볍게 정리하고, 화분/트레이 용도에 맞춰 친환경 무광/유광 바니시를 2회 마감합니다.'
      ]
    }
  }
};

export function getCraftStudioProfile(categoryId) {
  return CRAFT_STUDIO_PROFILES[categoryId] || CRAFT_STUDIO_PROFILES.glass_art;
}

// =====================================================================
// 공방별 전용 인스펙터 퀵 액션 벡터 생성기 (순수 수학 · 저작권 100% 안전)
// =====================================================================
export function createInnerWallOffsetElement(el, wallMm = 9, label = '몰드 내벽', material = 'jesmonite_stone') {
  if (!el) return null;
  const inner = createSilhouetteOffsetElement(el, -Math.abs(wallMm));
  if (!inner) return null;
  return {
    ...inner,
    id: mkBlossomId('wall'),
    name: `${label} (-${Math.abs(wallMm)}mm)`,
    lineRole: 'score',
    partNo: '',
    partSpec: `내벽 두께 ${Math.abs(wallMm)}mm`,
    fill: 'none',
    stroke: '#7A6855',
    strokeWidth: 0.9,
    strokeDash: 'dashed',
    material,
    fillMaterial: material
  };
}

export function createTerrazzoChipsElements(el, count = 16) {
  if (!el) return [];
  const b = getElementBounds(el);
  if (!b || b.w < 15 || b.h < 15) return [];
  const chipColors = ['#C47B6A', '#556B57', '#D6B98C', '#3A3633', '#96A6B2', '#D8C2B8'];
  const shapes = ['pebble', 'diamond', 'circle', 'leaf'];
  const out = [];
  for (let i = 0; i < count; i++) {
    const phi = (i * 137.508 * Math.PI) / 180;
    const rad = Math.sqrt((i + 0.6) / count) * 0.38;
    const cx = b.x + b.w * (0.5 + Math.cos(phi) * rad);
    const cy = b.y + b.h * (0.5 + Math.sin(phi) * rad);
    const sz = Number((3.4 + (i % 4) * 1.4).toFixed(1));
    out.push({
      id: mkBlossomId('chip'),
      type: 'shape',
      lineRole: 'print',
      name: `테라조 칩 ${i + 1}`,
      partNo: '',
      partSpec: 'AC100 테라조 칩',
      shapeId: shapes[i % shapes.length],
      x: Number((cx - sz / 2).toFixed(1)),
      y: Number((cy - sz / 2).toFixed(1)),
      w: sz,
      h: Number((sz * (0.75 + (i % 3) * 0.18)).toFixed(1)),
      fill: chipColors[i % chipColors.length],
      stroke: 'none',
      strokeWidth: 0,
      material: 'jesmonite_terrazzo',
      fillMaterial: 'jesmonite_terrazzo',
      opacity: 0.92,
      fillOpacity: 0.92,
      rotate: (i * 37) % 180
    });
  }
  return out;
}

export function createPunchHoleElement(el, boardW = 148, boardH = 210, punchMm = 6) {
  const b = el ? getElementBounds(el) : { x: boardW * 0.3, y: boardH * 0.25, w: boardW * 0.4, h: boardH * 0.4 };
  const d = Math.max(3, Math.min(10, Number(punchMm) || 6));
  return {
    id: mkBlossomId('punch'),
    type: 'shape',
    lineRole: 'score',
    name: `키링 타공 Ø${d}mm`,
    partNo: 'P',
    partSpec: `Ø${d}mm 펀치 (수축 후 O링 통과)`,
    shapeId: 'punch_hole',
    x: Number((b.x + b.w / 2 - d / 2).toFixed(1)),
    y: Number((b.y + Math.max(4, d * 0.65)).toFixed(1)),
    w: d,
    h: d,
    fill: '#FFFFFF',
    stroke: '#D64550',
    strokeWidth: 0.7,
    material: 'shrink_semi_white',
    fillMaterial: 'shrink_semi_white',
    opacity: 1,
    fillOpacity: 1,
    rotate: 0
  };
}

export function createGlassLeadBorderElement(el, leadMm = 3) {
  if (!el) return null;
  const off = createSilhouetteOffsetElement(el, Number((leadMm * 0.6).toFixed(1)));
  if (!off) return null;
  return {
    ...off,
    id: mkBlossomId('lead'),
    name: `외곽 납선 (${leadMm}mm)`,
    lineRole: 'cut',
    partNo: 'L',
    partSpec: `리드라인 ${leadMm}mm`,
    fill: 'none',
    stroke: '#22201E',
    strokeWidth: leadMm,
    material: 'leadline',
    fillMaterial: 'leadline',
    opacity: 0.99
  };
}

export function createAccentDecorElement(kind, el, boardW = 200, boardH = 150) {
  const b = el ? getElementBounds(el) : { x: boardW * 0.3, y: boardH * 0.3, w: boardW * 0.4, h: boardH * 0.35 };
  if (kind === 'crown') {
    const w = Math.max(24, Math.min(48, b.w * 0.32));
    const h = Number((w * 0.62).toFixed(1));
    return {
      id: mkBlossomId('crown'),
      type: 'shape',
      lineRole: 'cut',
      name: '생일 왕관 장식',
      partNo: 'C',
      partSpec: '미러 샴페인 골드 호일',
      shapeId: 'crown',
      x: Number((b.x + b.w / 2 - w / 2).toFixed(1)),
      y: Number(Math.max(6, b.y - h * 0.82).toFixed(1)),
      w: Number(w.toFixed(1)),
      h,
      fill: '#D8BE94',
      stroke: '#9C7E51',
      strokeWidth: 0.8,
      material: 'paper_foil_champagne',
      fillMaterial: 'paper_foil_champagne',
      opacity: 1,
      fillOpacity: 1,
      rotate: -6
    };
  }
  if (kind === 'leaf') {
    const w = 22;
    const h = 34;
    return {
      id: mkBlossomId('leaf'),
      type: 'shape',
      lineRole: 'cut',
      name: '보태니컬 잎 장식',
      partNo: 'F',
      partSpec: '스타드림 펄지 285g',
      shapeId: 'leaf',
      x: Number(Math.max(6, b.x - 10).toFixed(1)),
      y: Number((b.y + b.h * 0.25).toFixed(1)),
      w,
      h,
      fill: '#C6D2CC',
      stroke: '#6D8078',
      strokeWidth: 0.8,
      material: 'paper_stardream',
      fillMaterial: 'paper_stardream',
      opacity: 0.96,
      fillOpacity: 0.96,
      rotate: -24
    };
  }
  // ceramic_carve_dots: 발포세라믹 부조 홈 리브 3줄
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return {
    id: mkBlossomId('carve'),
    type: 'curve',
    lineRole: 'score',
    name: '세라믹 음각 리브선',
    partNo: '',
    partSpec: '발포세라믹 부조 음각선',
    x1: Number((cx - b.w * 0.28).toFixed(1)),
    y1: Number((cy + b.h * 0.14).toFixed(1)),
    cx: Number(cx.toFixed(1)),
    cy: Number((cy - b.h * 0.12).toFixed(1)),
    x2: Number((cx + b.w * 0.28).toFixed(1)),
    y2: Number((cy + b.h * 0.14).toFixed(1)),
    stroke: '#7A4832',
    strokeWidth: 2.2,
    strokeDash: 'dashed',
    material: 'ceramic_porous',
    opacity: 0.88
  };
}

// =====================================================================
// 7대 공방별 실전 1클릭 멀티레이어 스타터 도안 빌더
// =====================================================================
export function buildStarterStepsForPreset(presetId, boardW = 200, boardH = 150) {
  const cx = boardW / 2;
  const cy = boardH / 2;

  if (presetId === 'glass_arch') {
    const w = Math.min(118, boardW * 0.66);
    const h = Math.min(138, boardH * 0.76);
    const x = Number((cx - w / 2).toFixed(1));
    const y = Number((cy - h / 2).toFixed(1));
    return {
      title: '스테인드 아치 창문 도안',
      craftMeta: { leadlineMm: 3, lightAngle: 32, lightIntensity: 84, glassEnv: 'window' },
      steps: [
        {
          id: mkBlossomId('st'),
          title: '01 · 컬러 유리 필름 재단층',
          duration: '20분',
          thicknessMm: 1.4,
          materials: '마블 글라스 · 워터글라스 · 캐시드럴 필름',
          animation: 'film_sweep',
          description: '유리판 알코올 탈지 후 아치 배경(워터글라스)과 태양/보태니컬 파트를 납선 중심선보다 1~2mm 여유 있게 재단해 헤라로 밀착합니다.',
          connectionNote: '필름 겹침이 생기지 않게 칼로 정리 후 다음 층 납선으로 경계를 덮습니다.',
          tip: '기포는 바늘로 미세하게 찔러 헤라로 밀어냅니다.',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: [
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'print', name: '아치 하늘 필름', partNo: '1', partSpec: '워터글라스 스카이', shapeId: 'arch', x, y, w, h, fill: '#89A3B8', stroke: '#22201E', strokeWidth: 1.0, material: 'glass_water', fillMaterial: 'glass_water', opacity: 0.76, fillOpacity: 0.74, rotate: 0 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'print', name: '노을 태양 필름', partNo: '2', partSpec: '캐시드럴 앰버', shapeId: 'circle', x: Number((cx - 20).toFixed(1)), y: Number((y + 20).toFixed(1)), w: 40, h: 40, fill: '#E2A96B', stroke: '#22201E', strokeWidth: 1.0, material: 'glass_cathedral', fillMaterial: 'glass_cathedral', opacity: 0.74, fillOpacity: 0.72, rotate: 0 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'print', name: '보태니컬 잎 좌', partNo: '3', partSpec: '마블 세이지 그린', shapeId: 'leaf', x: Number((cx - 34).toFixed(1)), y: Number((y + h * 0.44).toFixed(1)), w: 28, h: 48, fill: '#6E9A84', stroke: '#22201E', strokeWidth: 1.0, material: 'glass_marble', fillMaterial: 'glass_marble', opacity: 0.78, fillOpacity: 0.76, rotate: -18 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'print', name: '보태니컬 잎 우', partNo: '4', partSpec: '마블 로즈 핑크', shapeId: 'leaf', x: Number((cx + 6).toFixed(1)), y: Number((y + h * 0.46).toFixed(1)), w: 28, h: 46, fill: '#C98F8E', stroke: '#22201E', strokeWidth: 1.0, material: 'glass_marble', fillMaterial: 'glass_marble', opacity: 0.78, fillOpacity: 0.76, rotate: 18 }
          ]
        },
        {
          id: mkBlossomId('st'),
          title: '02 · 3mm 납선 테두리 · 분할 마감',
          duration: '25분',
          thicknessMm: 2.2,
          materials: '납선(리드라인) 3.0mm 블랙/앤틱브라스',
          animation: 'draw_line',
          description: '안쪽 곡선 분할선부터 3mm 납선을 붙이고 마지막에 아치 외곽 테두리를 감싸 45° 사선 커팅 후 본폴더로 압착합니다.',
          connectionNote: '교차점은 겹치지 않게 정확히 45° 커팅해 단차를 없앱니다.',
          tip: '납선은 손가락 열기로 살짝 펴주며 곡선을 따라가면 우글거림이 줄어듭니다.',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: [
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: '아치 외곽 납선', partNo: 'L1', partSpec: '리드라인 3.0mm', shapeId: 'frame_arch', x, y, w, h, fill: 'none', stroke: '#22201E', strokeWidth: 3.0, material: 'leadline', fillMaterial: 'leadline', opacity: 0.99, fillOpacity: 0, rotate: 0 },
            { id: mkBlossomId('ln'), type: 'line', lineRole: 'cut', name: '수평 분할 납선', partNo: 'L2', partSpec: '리드라인 3.0mm', x1: x, y1: Number((y + h * 0.64).toFixed(1)), x2: Number((x + w).toFixed(1)), y2: Number((y + h * 0.64).toFixed(1)), stroke: '#22201E', strokeWidth: 3.0, material: 'leadline', opacity: 0.99 },
            { id: mkBlossomId('cv'), type: 'curve', lineRole: 'cut', name: '물결 언덕 납선', partNo: 'L3', partSpec: '리드라인 3.0mm', x1: x, y1: Number((y + h * 0.82).toFixed(1)), cx: Number(cx.toFixed(1)), cy: Number((y + h * 0.70).toFixed(1)), x2: Number((x + w).toFixed(1)), y2: Number((y + h * 0.82).toFixed(1)), stroke: '#22201E', strokeWidth: 3.0, material: 'leadline', opacity: 0.99 }
          ]
        }
      ]
    };
  }

  if (presetId === 'glass_suncatcher') {
    const r = Math.min(106, boardW * 0.58);
    const x = Number((cx - r / 2).toFixed(1));
    const y = Number((cy - r / 2).toFixed(1));
    return {
      title: '보태니컬 초승달 선캐처',
      craftMeta: { leadlineMm: 2, lightAngle: 42, lightIntensity: 90, glassEnv: 'window' },
      steps: [
        {
          id: mkBlossomId('st'),
          title: '01 · 선캐처 프리즘 필름층',
          duration: '20분',
          thicknessMm: 1.4,
          materials: '캐시드럴 필름 · 오팔 화이트 · 2mm 납선',
          animation: 'film_sweep',
          description: '원형 유리판에 초승달과 다이아몬드 프리즘 필름을 부착한 뒤 상단 걸이 타공 위치를 확보합니다.',
          connectionNote: '상단 타공(Ø4mm) 주변은 납선으로 한 바퀴 감아 보강합니다.',
          tip: '',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: [
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'print', name: '원형 유리 바탕', partNo: '1', partSpec: '오팔 화이트 유리', shapeId: 'circle', x, y, w: r, h: r, fill: '#E8EFEF', stroke: '#22201E', strokeWidth: 2.0, material: 'glass_opal', fillMaterial: 'glass_opal', opacity: 0.8, fillOpacity: 0.72, rotate: 0 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'print', name: '골드 초승달', partNo: '2', partSpec: '캐시드럴 골드', shapeId: 'crescent', x: Number((cx - 28).toFixed(1)), y: Number((cy - 28).toFixed(1)), w: 56, h: 56, fill: '#E8C56E', stroke: '#22201E', strokeWidth: 2.0, material: 'glass_cathedral', fillMaterial: 'glass_cathedral', opacity: 0.78, fillOpacity: 0.76, rotate: -12 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'print', name: '프리즘 다이아', partNo: '3', partSpec: '워터글라스 블루', shapeId: 'diamond', x: Number((cx + 8).toFixed(1)), y: Number((cy - 10).toFixed(1)), w: 22, h: 30, fill: '#7EA8C2', stroke: '#22201E', strokeWidth: 2.0, material: 'glass_water', fillMaterial: 'glass_water', opacity: 0.76, fillOpacity: 0.74, rotate: 0 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: '상단 걸이 타공', partNo: 'P', partSpec: '선캐처 체인 걸이', shapeId: 'punch_hole', x: Number((cx - 3).toFixed(1)), y: Number((y + 6).toFixed(1)), w: 6, h: 6, fill: '#FFFFFF', stroke: '#22201E', strokeWidth: 1.5, material: 'leadline', fillMaterial: 'leadline', opacity: 1, fillOpacity: 1, rotate: 0 }
          ]
        }
      ]
    };
  }

  if (presetId === 'topper_basic' || presetId === 'bday_hbd' || presetId === 'bday_heart') {
    const isHbd = presetId === 'bday_hbd';
    const isHeart = presetId === 'bday_heart';
    const w = 136;
    const h = 74;
    const x = Number((cx - w / 2).toFixed(1));
    const y = Number((cy - h / 2 - 8).toFixed(1));
    return {
      title: isHbd ? 'HBD 샴페인골드 왕관 토퍼' : isHeart ? '하트 숫자 생일 토퍼' : '3단 레이어드 기본 토퍼',
      craftMeta: { bladeDepth: 7, foamTapeMm: 1.5, stickLengthMm: 150 },
      steps: [
        {
          id: mkBlossomId('st'),
          title: '01 · 350g 베이스 받침층 (1·2차 오프셋)',
          duration: '10분',
          thicknessMm: 2.4,
          materials: isHbd ? '머메이드지 350g 크림 + 논셰드 글리터지' : '머메이드지 350g 화이트',
          animation: 'stack_drop',
          description: '가장 뒤쪽 지지대 역할을 하는 350g 베이스층입니다. 실루엣 날깊이 7·강도 33·2패스로 깔끔하게 컷팅합니다.',
          connectionNote: '하단 중앙에 투명 아크릴 막대(150mm)를 35mm 깊이로 고정합니다.',
          tip: '오버컷(Overcut)을 켜면 뾰족한 모서리가 뜯어지지 않습니다.',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: [
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: '베이스 외곽 받침 (+5mm)', partNo: '1', partSpec: '머메이드지 350g', shapeId: isHeart ? 'heart' : 'scallop_card', x: Number((x - 6).toFixed(1)), y: Number((y - 6).toFixed(1)), w: w + 12, h: h + 12, fill: isHeart ? '#EBD6CC' : '#F5F1EA', stroke: '#C84B31', strokeWidth: 0.9, material: 'paper_mermaid_350', fillMaterial: 'paper_mermaid_350', opacity: 1, fillOpacity: 1, rotate: 0 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: '토퍼 아크릴 막대', partNo: 'S', partSpec: '아크릴 픽 150mm', shapeId: 'rect', x: Number((cx - 2.2).toFixed(1)), y: Number((y + h - 4).toFixed(1)), w: 4.4, h: 48, fill: '#EAECEF', stroke: '#94A3B8', strokeWidth: 0.5, material: 'paper_ohp', fillMaterial: 'paper_ohp', opacity: 0.65, fillOpacity: 0.65, rotate: 0 }
          ]
        },
        {
          id: mkBlossomId('st'),
          title: '02 · 메인 호일/레터링 · 폼테이프 단차',
          duration: '15분',
          thicknessMm: 1.9,
          materials: isHbd ? '미러 샴페인 골드 호일 280g + 1.5mm 폼테이프' : '미러 로즈골드 호일 280g',
          animation: 'stack_drop',
          description: '1.5mm 폼테이프로 입체 단차를 살려 메인 문구와 장식(왕관/별)을 올립니다.',
          connectionNote: '문구 뒷면에 5×5mm 크기로 자른 폼테이프를 균등 부착합니다.',
          tip: '',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: [
            { id: mkBlossomId('txt'), type: 'text', lineRole: 'cut', name: '메인 레터링 문구', partNo: '2', partSpec: isHbd ? '미러 샴페인 골드 호일' : '미러 로즈골드 호일', x: Number((cx - 56).toFixed(1)), y: Number((cy - 16).toFixed(1)), w: 112, h: 20, text: isHbd ? 'Happy Birthday' : isHeart ? 'Happy 30th' : 'BLOSSOM DAY', fontSize: 13.5, letterSpacing: 0.5, fontId: isHbd ? 'display_serif' : 'soft_round', color: isHbd ? '#C9AC7E' : '#C89B8B', material: isHbd ? 'paper_foil_champagne' : 'paper_foil_rose', opacity: 1, rotate: 0 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: isHeart ? '글리터 별 포인트' : '골드 왕관 포인트', partNo: '3', partSpec: '논셰드 글리터지 300g', shapeId: isHeart ? 'star5' : 'crown', x: Number((cx - 17).toFixed(1)), y: Number((y - 16).toFixed(1)), w: 34, h: 22, fill: '#D8BE94', stroke: '#9C7E51', strokeWidth: 0.8, material: 'paper_glitter', fillMaterial: 'paper_glitter', opacity: 1, fillOpacity: 1, rotate: -6 }
          ]
        }
      ]
    };
  }

  if (presetId === 'anni_arch' || presetId === 'anni_100') {
    const is100 = presetId === 'anni_100';
    const w = 114;
    const h = 118;
    const x = Number((cx - w / 2).toFixed(1));
    const y = Number((cy - h / 2 - 4).toFixed(1));
    return {
      title: is100 ? '백일·첫돌 원형 화환 토퍼' : '웨딩 아치 벨럼 토퍼',
      craftMeta: { bladeDepth: 5, foamTapeMm: 1.5, stickLengthMm: 150 },
      steps: [
        {
          id: mkBlossomId('st'),
          title: '01 · 스타드림 펄지 프레임 + 벨럼 180g',
          duration: '15분',
          thicknessMm: 1.8,
          materials: '스타드림 펄지 285g · 벨럼 트레이싱지 180g',
          animation: 'stack_drop',
          description: '펄지 프레임 뒤로 반투명 벨럼 트레이싱지를 겹쳐 우아한 웨딩·기념일 무드를 연출합니다.',
          connectionNote: '접착제가 비치지 않게 프레임 테두리에만 투명 양면테이프를 얇게 붙입니다.',
          tip: '벨럼지는 날깊이 3·강도 22·1패스로 컷팅합니다.',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: [
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'score', name: '반투명 벨럼 바탕', partNo: '1', partSpec: '벨럼 트레이싱지 180g', shapeId: is100 ? 'circle' : 'arch', x, y, w, h, fill: '#F8F6F1', stroke: '#B8AFA4', strokeWidth: 0.7, material: 'paper_vellum', fillMaterial: 'paper_vellum', opacity: 0.62, fillOpacity: 0.62, rotate: 0 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: '펄지 외곽 프레임', partNo: '2', partSpec: '스타드림 펄지 285g', shapeId: is100 ? 'circle' : 'frame_arch', x: Number((x - 4).toFixed(1)), y: Number((y - 4).toFixed(1)), w: w + 8, h: h + 8, fill: 'none', stroke: '#875B6C', strokeWidth: 2.2, material: 'paper_stardream', fillMaterial: 'paper_stardream', opacity: 1, fillOpacity: 0, rotate: 0 }
          ]
        },
        {
          id: mkBlossomId('st'),
          title: '02 · 세리프 캘리 & 보태니컬 잎',
          duration: '15분',
          thicknessMm: 1.9,
          materials: '미러 샴페인 골드 호일 · 스타드림 세이지',
          animation: 'stack_drop',
          description: '세리프 영문 캘리와 보태니컬 잎 장식을 올려 마무리합니다.',
          connectionNote: '',
          tip: '',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: [
            { id: mkBlossomId('txt'), type: 'text', lineRole: 'cut', name: '기념일 세리프 문구', partNo: '3', partSpec: '미러 샴페인 골드 호일', x: Number((cx - 46).toFixed(1)), y: Number((cy - 10).toFixed(1)), w: 92, h: 18, text: is100 ? '100 Days' : 'Our Wedding', fontSize: 12.5, letterSpacing: 0.8, fontId: 'display_serif', color: '#875B6C', material: 'paper_foil_champagne', opacity: 1, rotate: 0 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: '보태니컬 잎 좌', partNo: '4', partSpec: '스타드림 세이지', shapeId: 'leaf', x: Number((x - 6).toFixed(1)), y: Number((cy - 4).toFixed(1)), w: 20, h: 34, fill: '#C6D2CC', stroke: '#6E8077', strokeWidth: 0.7, material: 'paper_stardream', fillMaterial: 'paper_stardream', opacity: 0.95, fillOpacity: 0.95, rotate: -28 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: '보태니컬 잎 우', partNo: '5', partSpec: '스타드림 로즈', shapeId: 'leaf', x: Number((x + w - 14).toFixed(1)), y: Number((cy - 4).toFixed(1)), w: 20, h: 34, fill: '#D7C4C0', stroke: '#875B6C', strokeWidth: 0.7, material: 'paper_stardream', fillMaterial: 'paper_stardream', opacity: 0.95, fillOpacity: 0.95, rotate: 28 }
          ]
        }
      ]
    };
  }

  if (presetId === 'shrink_keyring' || presetId === 'shrink_jibbitz') {
    const isJib = presetId === 'shrink_jibbitz';
    const w = isJib ? 62 : 96;
    const h = isJib ? 62 : 112;
    const x = Number((cx - w / 2).toFixed(1));
    const y = Number((cy - h / 2).toFixed(1));
    return {
      title: isJib ? '슈링클스 지비츠 참 원판 (구운후 26mm)' : '슈링클스 Ø6mm 키링 네임태그',
      craftMeta: { shrinkPct: 42, uvResin: true, punchMm: 6 },
      steps: [
        {
          id: mkBlossomId('st'),
          title: '01 · 원판 100% 선화 · 색연필 채색 · Ø6mm 타공',
          duration: '20분',
          thicknessMm: 1.4,
          materials: '반투명 프로스트 시트 0.3mm · 색연필 · Ø6mm 펀치',
          animation: 'draw_line',
          description: '원판 100% 도안 위에 슈링클스 시트를 대고 유성펜으로 선화를 그린 뒤 색연필을 연하게 채색합니다. 굽기 전 반드시 Ø6mm 타공을 뚫으세요.',
          connectionNote: '구운 후 42%로 수축하며 두께가 약 2.0mm로 7배 두꺼워집니다.',
          tip: '상단 [구운후 42%] 버튼을 눌러 실제 완성 크기를 즉시 비교해 보세요.',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: [
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: isJib ? '지비츠 원판 외곽' : '키링 태그 외곽', partNo: '1', partSpec: '반투명 화이트 0.3mm', shapeId: isJib ? 'flower5' : 'scallop_card', x, y, w, h, fill: '#F4F1EA', stroke: '#D64550', strokeWidth: 1.0, material: 'shrink_semi_white', fillMaterial: 'shrink_semi_white', opacity: 0.9, fillOpacity: 0.88, rotate: 0 },
            { id: mkBlossomId('sh'), type: 'shape', lineRole: 'print', name: '중앙 하트 채색', partNo: '2', partSpec: '색연필 연하게 채색', shapeId: 'heart', x: Number((cx - w * 0.24).toFixed(1)), y: Number((cy - h * 0.14).toFixed(1)), w: Number((w * 0.48).toFixed(1)), h: Number((h * 0.42).toFixed(1)), fill: '#E3B4A8', stroke: '#232B45', strokeWidth: 1.1, material: 'shrink_pencil', fillMaterial: 'shrink_pencil', opacity: 0.82, fillOpacity: 0.8, rotate: 0 },
            ...(!isJib ? [
              { id: mkBlossomId('sh'), type: 'shape', lineRole: 'score', name: '키링 타공 Ø6mm', partNo: 'P', partSpec: 'Ø6mm → 구운후 Ø2.5mm', shapeId: 'punch_hole', x: Number((cx - 3).toFixed(1)), y: Number((y + 9).toFixed(1)), w: 6, h: 6, fill: '#FFFFFF', stroke: '#4E62AC', strokeWidth: 0.8, material: 'shrink_semi_white', fillMaterial: 'shrink_semi_white', opacity: 1, fillOpacity: 1, rotate: 0 },
              { id: mkBlossomId('txt'), type: 'text', lineRole: 'print', name: '네임 레터링', partNo: '3', partSpec: '유성 아웃라인펜', x: Number((cx - 32).toFixed(1)), y: Number((y + h - 28).toFixed(1)), w: 64, h: 14, text: 'BLOSSOM', fontSize: 10, letterSpacing: 0.6, fontId: 'soft_round', color: '#232B45', material: 'shrink_pencil', opacity: 1, rotate: 0 }
            ] : [])
          ]
        },
        {
          id: mkBlossomId('st'),
          title: '02 · 열풍 수축 & UV 레진 도밍 코팅',
          duration: '15분',
          thicknessMm: 1.8,
          materials: 'UV 레진 고점도 · 36W UV 램프 · 키링 O링',
          animation: 'film_sweep',
          description: '150°C 열풍기 수축 후 아크릴판으로 평탄화하고, 색연필 번짐 방지 바니시 건조 뒤 UV레진을 볼록하게 도밍합니다.',
          connectionNote: '타공 구멍이 레진으로 막히지 않게 이쑤시개로 가장자리를 정리합니다.',
          tip: '',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: []
        }
      ]
    };
  }

  if (presetId === 'jesmo_oval' || presetId === 'jesmo_wavy') {
    const isWavy = presetId === 'jesmo_wavy';
    const w = isWavy ? 116 : 168;
    const h = isWavy ? 112 : 94;
    const x = Number((cx - w / 2).toFixed(1));
    const y = Number((cy - h / 2).toFixed(1));
    const wall = 9;
    const outerEl = {
      id: mkBlossomId('sh'),
      type: 'shape',
      lineRole: 'cut',
      name: isWavy ? '웨이비 코스터 몰드 외곽' : '오벌 트레이 몰드 외곽',
      partNo: '1',
      partSpec: isWavy ? 'AC100 마블 스월' : 'AC100 테라조 베이스',
      shapeId: isWavy ? 'wavy_tray' : 'ellipse',
      x, y, w, h,
      fill: isWavy ? '#EDE5DC' : '#EFE9E0',
      stroke: '#3D4F3E',
      strokeWidth: 1.6,
      material: isWavy ? 'jesmonite_marble' : 'jesmonite_terrazzo',
      fillMaterial: isWavy ? 'jesmonite_marble' : 'jesmonite_terrazzo',
      opacity: 1,
      fillOpacity: 1,
      rotate: 0
    };
    const innerEl = {
      id: mkBlossomId('wall'),
      type: 'shape',
      lineRole: 'score',
      name: `내벽 오프셋 (-${wall}mm)`,
      partNo: 'W',
      partSpec: `벽두께 ${wall}mm · 깊이 18mm`,
      shapeId: isWavy ? 'wavy_tray' : 'ellipse',
      x: Number((x + wall).toFixed(1)),
      y: Number((y + wall).toFixed(1)),
      w: w - wall * 2,
      h: h - wall * 2,
      fill: 'none',
      stroke: '#7A6855',
      strokeWidth: 1.0,
      strokeDash: 'dashed',
      material: 'jesmonite_stone',
      fillMaterial: 'jesmonite_stone',
      opacity: 0.9,
      fillOpacity: 0,
      rotate: 0
    };
    const chips = isWavy ? [] : createTerrazzoChipsElements(innerEl, 14);
    return {
      title: isWavy ? 'AC100 마블 웨이비 코스터' : 'AC100 테라조 오벌 트레이',
      craftMeta: { totalWeightG: isWavy ? 140 : 220, chipRatioPct: isWavy ? 0 : 20, pigmentPct: 1.5, wallMm: wall, heightMm: 18 },
      steps: [
        {
          id: mkBlossomId('st'),
          title: '01 · 실리콘 몰드 평면 · 내벽 9mm 설계',
          duration: '15분',
          thicknessMm: 6.0,
          materials: '제스모나이트 AC100 (파우더 2.5 : 리퀴드 1)',
          animation: 'stack_drop',
          description: '오브제 외곽과 탈형 파손 방지 내벽(9mm)을 설계하고, 도면 면적에서 AC100 베이스·리퀴드·피그먼트(최대 2%) 중량을 계량합니다.',
          connectionNote: '몰드 주입 후 바닥을 톡톡 두드려 표면 기포를 제거합니다.',
          tip: '30분 경화 후 탈형 → 220→400→800→1200방 습식 샌딩으로 테라조 칩을 선명하게 드러냅니다.',
          videoUrl: '', videoBlobKey: '', videoName: '',
          elements: [outerEl, innerEl, ...chips]
        }
      ]
    };
  }

  // ceramic_pebble | ceramic_vase
  const isVase = presetId === 'ceramic_vase';
  const w = isVase ? 104 : 136;
  const h = isVase ? 132 : 112;
  const x = Number((cx - w / 2).toFixed(1));
  const y = Number((cy - h / 2).toFixed(1));
  const wall = 10;
  return {
    title: isVase ? '발포세라믹 아치 부조 오브제' : '발포세라믹 페블 화분·트레이 SET',
    craftMeta: { totalWeightG: isVase ? 240 : 190, wallMm: wall, heightMm: isVase ? 32 : 24, foamExpandPct: 18 },
    steps: [
      {
        id: mkBlossomId('st'),
        title: '01 · 유기적 성형 · 최소 벽두께 10mm 설계',
        duration: '20분',
        thicknessMm: 6.0,
        materials: '친환경 발포세라믹 파우더:물 (100:38)',
        animation: 'stack_drop',
        description: '기공 특성에 맞춰 벽 두께 10mm 이상을 확보하고, 발포 팽창(+18%)을 고려해 몰드 높이의 80% 이하로 주입합니다.',
        connectionNote: '고속 교반 대신 부드러운 8자 교반으로 자연스러운 돌 기공 텍스처를 만듭니다.',
        tip: '건조 완료 후 날카로운 모서리만 400방 정리 → 무광/유광 친환경 바니시 2회 마감.',
        videoUrl: '', videoBlobKey: '', videoName: '',
        elements: [
          { id: mkBlossomId('sh'), type: 'shape', lineRole: 'cut', name: isVase ? '아치 오브제 외곽' : '유기적 페블 외곽', partNo: '1', partSpec: '발포세라믹 기공 텍스처', shapeId: isVase ? 'arch' : 'pebble', x, y, w, h, fill: '#EAE2D6', stroke: '#6B422E', strokeWidth: 1.8, material: 'ceramic_porous', fillMaterial: 'ceramic_porous', opacity: 1, fillOpacity: 1, rotate: 0 },
          { id: mkBlossomId('wall'), type: 'shape', lineRole: 'guide', name: `안전 내벽 (-${wall}mm)`, partNo: 'W', partSpec: `최소 벽두께 ${wall}mm 검증`, shapeId: isVase ? 'arch' : 'pebble', x: Number((x + wall).toFixed(1)), y: Number((y + wall).toFixed(1)), w: w - wall * 2, h: h - wall * 2, fill: 'none', stroke: '#965D42', strokeWidth: 1.0, strokeDash: 'dashed', material: 'ceramic_matte', fillMaterial: 'ceramic_matte', opacity: 0.85, fillOpacity: 0, rotate: 0 },
          { id: mkBlossomId('cv'), type: 'curve', lineRole: 'score', name: '부조 음각 리브 1', partNo: '', partSpec: '표면 카빙 질감선', x1: Number((x + 22).toFixed(1)), y1: Number((cy + 10).toFixed(1)), cx: Number(cx.toFixed(1)), cy: Number((cy - 10).toFixed(1)), x2: Number((x + w - 22).toFixed(1)), y2: Number((cy + 10).toFixed(1)), stroke: '#965D42', strokeWidth: 2.0, strokeDash: 'dashed', material: 'ceramic_terracotta', opacity: 0.78 }
        ]
      }
    ]
  };
}
