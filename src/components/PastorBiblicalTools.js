// src/components/PastorBiblicalTools.js
// 목회자 개인 설교 서재 v3.0 — 원어성경 사전 · 쉬운성경/영어성경 대조 · 성경 지식 은하계 · 예배 자막 실시간 브리지
import { lookupBiblePassage, searchBibleKeyword, stripHighlightMarkup } from './PastorSermonPresets';

export const WORSHIP_LIVE_BC = 'haesung_worship_live_bc_v4';
export const WORSHIP_LIVE_CUES_KEY = 'haesung_worship_live_cues_v4';
const EN_BIBLE_CACHE_KEY = 'haesung_pastor_en_bible_cache_v1';

// =====================================================================
// 1. 핵심 구약 히브리어(H) · 신약 헬라어(G) 설교 원어 사전 (48어휘)
// =====================================================================
export const ORIGINAL_LEXICON = [
  // 구약 히브리어 (Hebrew)
  {
    code: 'H7462', lang: 'hebrew', original: 'רָעָה (רֹעִי)', pron: '라아 / 로이', translit: 'raah / roi',
    pos: '동사 · 분사', meaning: '목자, 양을 치다, 친밀히 돌보다',
    keywords: ['목자', '양', '풀밭', '치시', '기르'],
    insight: '단순한 직업적 관리자가 아니라, 양 떼와 생명을 나누며 먹을 것과 쉴 곳, 위험으로부터의 보호를 책임지는 언약적 목자를 뜻합니다.',
    refs: ['시편 23:1', '에스겔 34:11-12', '이사야 40:11']
  },
  {
    code: 'H7725', lang: 'hebrew', original: 'שׁוּב', pron: '슈브', translit: 'shuv',
    pos: '동사', meaning: '소생시키다, 돌이키다, 회개하다, 회복하다',
    keywords: ['소생', '돌이키', '회복', '돌아오', '회개'],
    insight: '길을 잃거나 탈진한 영혼을 본래의 생명의 자리로 다시 데려와 일으키시는 하나님의 적극적 회복 행동을 담고 있습니다.',
    refs: ['시편 23:3', '호세아 6:1', '예레미야 3:22']
  },
  {
    code: 'H2617', lang: 'hebrew', original: 'חֶסֶד', pron: '헤세드', translit: 'chesed',
    pos: '명사', meaning: '인자하심, 변함없는 언약적 사랑, 긍휼',
    keywords: ['인자', '선하심', '긍휼', '사랑', '자비'],
    insight: '감정에 따라 변하는 호의가 아니라, 상대가 자격을 잃었을 때조차 끝까지 신실하게 붙드시는 하나님의 언약적 충성과 사랑입니다.',
    refs: ['시편 23:6', '시편 136:1', '예레미야애가 3:22']
  },
  {
    code: 'H7965', lang: 'hebrew', original: 'שָׁלוֹם', pron: '샬롬', translit: 'shalom',
    pos: '명사', meaning: '평강, 온전함, 조화, 번영',
    keywords: ['평강', '평안', '화평', '평화', '안녕'],
    insight: '단순히 전쟁이나 갈등이 없는 상태가 아니라, 하나님과의 바른 관계 안에서 영혼·육체·공동체가 온전하게 회복된 충만함을 의미합니다.',
    refs: ['민수기 6:26', '이사야 26:3', '시편 29:11']
  },
  {
    code: 'H1254', lang: 'hebrew', original: 'בָּרָא', pron: '바라', translit: 'bara',
    pos: '동사', meaning: '무에서 유를 창조하다 (오직 하나님만 주어)',
    keywords: ['창조', '지으시', '새롭게', '태초'],
    insight: '구약 전체에서 오직 하나님만을 주어로 취하는 동사로, 인간의 가공이 아닌 전능하신 말씀으로 새 질서를 여시는 창조와 재창조를 뜻합니다.',
    refs: ['창세기 1:1', '시편 51:10', '이사야 43:1']
  },
  {
    code: 'H7307', lang: 'hebrew', original: 'רוּחַ', pron: '루아흐', translit: 'ruach',
    pos: '명사', meaning: '영, 숨결, 바람, 하나님의 성령',
    keywords: ['영', '성령', '바람', '생기', '호흡'],
    insight: '보이지 않으나 생명을 불어넣고 마른 뼈를 살리며 역사를 움직이시는 하나님의 살아 있는 숨결이자 능력입니다.',
    refs: ['창세기 1:2', '에스겔 37:9', '시편 51:11']
  },
  {
    code: 'H3519', lang: 'hebrew', original: 'כָּבוֹד', pron: '카보드', translit: 'kavod',
    pos: '명사', meaning: '영광, 무게, 존귀, 임재의 광채',
    keywords: ['영광', '존귀', '위엄', '임재'],
    insight: '원래 "무겁다"는 어근에서 유래하여, 가벼운 우상과 대조되는 하나님의 압도적 실재감과 거룩한 임재의 무게를 나타냅니다.',
    refs: ['출애굽기 40:34', '이사야 6:3', '시편 19:1']
  },
  {
    code: 'H1285', lang: 'hebrew', original: 'בְּרִית', pron: '베리트', translit: 'berit',
    pos: '명사', meaning: '언약, 피로 맺은 약속, 계약',
    keywords: ['언약', '약속', '맹세', '계명'],
    insight: '동등한 거래가 아니라 하나님께서 먼저 은혜로 손을 내밀어 자기 이름을 걸고 지키시는 구속사적 언약입니다.',
    refs: ['창세기 15:18', '출애굽기 19:5', '예레미야 31:31']
  },
  {
    code: 'H1350', lang: 'hebrew', original: 'גָּאַל', pron: '고엘 / 가알', translit: 'gaal / goel',
    pos: '동사 · 명사', meaning: '기업 무를 자, 값을 치르고 구속하다',
    keywords: ['구속', '속량', '구원', '기업', '건지'],
    insight: '빚으로 노예가 된 친족의 값을 대신 지불하고 자유를 회복시켜 주는 가장 가까운 친족 구속자(고엘)로서의 하나님을 드러냅니다.',
    refs: ['룻기 4:14', '이사야 43:1', '욥기 19:25']
  },
  {
    code: 'H530', lang: 'hebrew', original: 'אֱמוּנָה', pron: '에무나', translit: 'emunah',
    pos: '명사', meaning: '신실함, 견고한 믿음, 흔들리지 않는 신뢰',
    keywords: ['믿음', '신실', '성실', '진실', '충성'],
    insight: '단순한 머리의 동의가 아니라, 모세의 팔이 해가 지도록 내려오지 않은 것처럼 끝까지 변함없이 서 있는 신실함과 신뢰를 뜻합니다.',
    refs: ['하박국 2:4', '시편 89:1', '출애굽기 17:12']
  },
  {
    code: 'H3045', lang: 'hebrew', original: 'יָדַע', pron: '야다', translit: 'yada',
    pos: '동사', meaning: '깊이 알다, 인격적으로 체험하다',
    keywords: ['알다', '아시', '지식', '깨닫', '인정'],
    insight: '객관적 정보 습득을 넘어, 부부 관계처럼 친밀하고 인격적인 교제와 삶의 체험을 통해 깊이 알아가는 앎을 뜻합니다.',
    refs: ['호세아 6:3', '시편 139:1', '예레미야 9:24']
  },
  {
    code: 'H2388', lang: 'hebrew', original: 'חָזַק', pron: '하자크', translit: 'chazaq',
    pos: '동사', meaning: '강하게 하다, 굳게 붙잡다, 담대하다',
    keywords: ['강하고', '담대', '굳세', '붙들', '힘'],
    insight: '스스로의 의지를 쥐어짜는 것이 아니라, 하나님의 약속을 두 손으로 단단히 움켜잡음으로써 얻는 영적 견고함입니다.',
    refs: ['여호수아 1:9', '이사야 41:10', '시편 27:14']
  },
  {
    code: 'H6960', lang: 'hebrew', original: 'קָוָה', pron: '카와', translit: 'qavah',
    pos: '동사', meaning: '앙망하다, 밧줄처럼 꼬아 소망하며 기다리다',
    keywords: ['앙망', '바라', '기다리', '소망'],
    insight: '여러 가닥의 실을 단단히 꼬아 밧줄을 만드는 어원에서 나와, 내 약한 삶을 하나님의 약속에 단단히 묶고 기대하는 적극적 기다림입니다.',
    refs: ['이사야 40:31', '시편 27:14', '예레미야애가 3:25']
  },
  {
    code: 'H6918', lang: 'hebrew', original: 'קָדוֹשׁ', pron: '카도쉬', translit: 'qadosh',
    pos: '형용사', meaning: '거룩한, 구별된, 온전히 다른',
    keywords: ['거룩', '성별', '구별', '성전'],
    insight: '도덕적 결벽을 넘어, 세상의 방식과 완전히 구별되어 하나님께 속한 존재론적 아름다움과 순결함을 뜻합니다.',
    refs: ['이사야 6:3', '레위기 19:2', '시편 99:9']
  },
  {
    code: 'H3820', lang: 'hebrew', original: 'לֵב', pron: '레브', translit: 'lev',
    pos: '명사', meaning: '마음, 중심, 지성·감정·의지의 좌소',
    keywords: ['마음', '중심', '뜻', '생각'],
    insight: '히브리 사고에서 마음은 감정의 영역만이 아니라 생각하고 결단하며 하나님을 경외하는 전인격의 조종실입니다.',
    refs: ['잠언 4:23', '신명기 6:5', '사무엘상 16:7']
  },
  {
    code: 'H4057', lang: 'hebrew', original: 'מִדְבָּר', pron: '미드바르', translit: 'midbar',
    pos: '명사', meaning: '광야, 말씀(다바르)이 들리는 곳',
    keywords: ['광야', '사막', '황무지', '들'],
    insight: '말씀을 뜻하는 "다바르(davar)"와 같은 어근을 공유하여, 세상의 소음이 잦아들고 오직 하나님의 말씀이 또렷하게 들리는 영적 훈련의 장소를 의미합니다.',
    refs: ['신명기 8:2', '호세아 2:14', '이사야 43:19']
  },
  {
    code: 'H1697', lang: 'hebrew', original: 'דָּבָר', pron: '다바르', translit: 'davar',
    pos: '명사', meaning: '말씀, 사건, 실재하는 행위',
    keywords: ['말씀', '언어', '소리', '명령'],
    insight: '공중에 흩어지는 빈 소리가 아니라, 선포되는 순간 실제 역사와 사건을 일으키는 능력 있는 말씀을 뜻합니다.',
    refs: ['시편 119:105', '이사야 55:11', '창세기 15:1']
  },
  {
    code: 'H6664', lang: 'hebrew', original: 'צֶדֶק', pron: '체데크', translit: 'tsedeq',
    pos: '명사', meaning: '의, 바른 길, 언약적 정직함',
    keywords: ['의', '의의', '공의', '정의', '바른'],
    insight: '차갑고 기계적인 법적 판결이 아니라, 깨어진 관계를 하나님의 기준대로 바르게 세우고 살리는 회복적 의로움입니다.',
    refs: ['시편 23:3', '이사야 41:10', '아모스 5:24']
  },
  {
    code: 'H3444', lang: 'hebrew', original: 'יְשׁוּעָה', pron: '예슈아', translit: 'yeshuah',
    pos: '명사', meaning: '구원, 승리, 좁은 곳에서 넓은 곳으로의 해방',
    keywords: ['구원', '건지', '승리', '도움'],
    insight: '예수님의 이름과 직접 연결되는 단어로, 숨 막히는 환난과 속박에서 넉넉하고 자유로운 자리로 이끌어 내시는 구원을 뜻합니다.',
    refs: ['출애굽기 14:13', '시편 62:1', '이사야 12:2']
  },
  {
    code: 'H543', lang: 'hebrew', original: 'אָמֵן', pron: '아멘', translit: 'amen',
    pos: '부사', meaning: '진실로, 확실히, 그대로 이루어지소서',
    keywords: ['아멘', '진실로', '확실'],
    insight: '기둥이 단단히 버티듯 하나님의 약속이 흔들림 없이 참됨을 온 삶으로 동의하고 화답하는 신앙 고백입니다.',
    refs: ['신명기 27:26', '시편 41:13', '고린도후서 1:20']
  },
  {
    code: 'H7812', lang: 'hebrew', original: 'שָׁחָה', pron: '샤하', translit: 'shachah',
    pos: '동사', meaning: '예배하다, 엎드려 경배하다',
    keywords: ['예배', '경배', '절하', '엎드리'],
    insight: '왕 앞에 머리를 숙여 내 주권을 온전히 내려놓고 하나님의 왕 되심을 인정하는 전인격적 경배의 자세입니다.',
    refs: ['시편 95:6', '출애굽기 34:8', '시편 29:2']
  },
  {
    code: 'H1288', lang: 'hebrew', original: 'בָּרַךְ', pron: '바라크', translit: 'barak',
    pos: '동사', meaning: '축복하다, 무릎 꿇어 송축하다',
    keywords: ['복', '축복', '송축', '찬송'],
    insight: '"무릎 꿇다"는 어근에서 유래해, 하나님이 내려주시는 생명의 풍성함과 성도가 겸손히 올려드리는 감사의 송축을 함께 담습니다.',
    refs: ['민수기 6:24', '창세기 12:2', '시편 103:1']
  },
  {
    code: 'H5315', lang: 'hebrew', original: 'נֶפֶשׁ', pron: '네페쉬', translit: 'nephesh',
    pos: '명사', meaning: '영혼, 생명, 숨 쉬는 존재 전체',
    keywords: ['영혼', '생명', '목숨', '갈급'],
    insight: '육체와 분리된 추상적 영혼이 아니라, 목마르고 배고프고 간절히 하나님을 사모하는 살아 있는 전인적 존재 자체입니다.',
    refs: ['시편 23:3', '시편 42:1', '창세기 2:7']
  },
  {
    code: 'H7495', lang: 'hebrew', original: 'רָפָא', pron: '라파', translit: 'rapha',
    pos: '동사', meaning: '치료하다, 꿰매어 온전하게 고치다',
    keywords: ['치료', '고치', '낫', '치유'],
    insight: '찢어진 옷이나 상처를 정성껏 꿰매어 본래보다 더 단단하게 회복시키시는 여호와 라파의 치유 사역입니다.',
    refs: ['출애굽기 15:26', '시편 147:3', '이사야 53:5']
  },

  // 신약 헬라어 (Greek)
  {
    code: 'G26', lang: 'greek', original: 'ἀγάπη', pron: '아가페', translit: 'agape',
    pos: '명사', meaning: '조건 없는 희생적 사랑, 하나님의 사랑',
    keywords: ['사랑', '사랑하'],
    insight: '상대의 매력이나 보답 때문이 아니라, 사랑하기로 의지적으로 결단하고 자기 목숨까지 내어주는 십자가의 사랑입니다.',
    refs: ['요한복음 3:16', '고린도전서 13:4-7', '로마서 5:8']
  },
  {
    code: 'G5485', lang: 'greek', original: 'χάρις', pron: '카리스', translit: 'charis',
    pos: '명사', meaning: '은혜, 자격 없는 자에게 거저 주시는 선물',
    keywords: ['은혜', '은총', '선물', '감사'],
    insight: '공로나 대가로 얻는 삯이 아니라, 기쁨(카라)으로 값없이 베푸시는 하나님의 호의와 우리를 변화시키는 능력입니다.',
    refs: ['에베소서 2:8-9', '고린도후서 12:9', '로마서 3:24']
  },
  {
    code: 'G4102', lang: 'greek', original: 'πίστις', pron: '피스티스', translit: 'pistis',
    pos: '명사', meaning: '믿음, 신뢰, 충성, 의탁함',
    keywords: ['믿음', '믿는', '신앙', '충성'],
    insight: '막연한 낙관이 아니라, 예수 그리스도의 십자가와 부활의 신실하심에 내 전 생애의 무게를 온전히 실어 맡기는 신뢰입니다.',
    refs: ['히브리서 11:1', '로마서 1:17', '갈라디아서 2:20']
  },
  {
    code: 'G3056', lang: 'greek', original: 'λόγος', pron: '로고스', translit: 'logos',
    pos: '명사', meaning: '말씀, 우주의 이성·질서, 성육신하신 그리스도',
    keywords: ['말씀', '복음', '진리'],
    insight: '태초부터 하나님과 함께 계셨으며, 만물을 지으시고 육신을 입고 우리 가운데 거하신 살아 계신 말씀 예수 그리스도를 가리킵니다.',
    refs: ['요한복음 1:1', '요한복음 1:14', '히브리서 4:12']
  },
  {
    code: 'G2098', lang: 'greek', original: 'εὐαγγέλιον', pron: '유앙겔리온', translit: 'euangelion',
    pos: '명사', meaning: '복음, 승전보, 기쁜 소식',
    keywords: ['복음', '기쁜 소식', '전도'],
    insight: '고대 로마에서 전쟁의 승리나 새 왕의 즉위를 알리던 공적 선언으로, 죄와 사망을 이기신 왕 예수 그리스도의 승리 선언입니다.',
    refs: ['마가복음 1:1', '로마서 1:16', '고린도전서 15:1-4']
  },
  {
    code: 'G3341', lang: 'greek', original: 'μετάνοια', pron: '메타노이아', translit: 'metanoia',
    pos: '명사', meaning: '회개, 생각과 삶의 방향을 완전히 돌이킴',
    keywords: ['회개', '돌이키', '뉘우치'],
    insight: '단순한 후회나 눈물에 머물지 않고, 사고방식(누스)과 삶의 중심축을 나 자신에서 하나님 나라로 180도 전환하는 결단입니다.',
    refs: ['마가복음 1:15', '사도행전 3:19', '로마서 2:4']
  },
  {
    code: 'G1577', lang: 'greek', original: 'ἐκκλησία', pron: '에클레시아', translit: 'ekklesia',
    pos: '명사', meaning: '교회, 세상으로부터 부름 받은 공동체',
    keywords: ['교회', '성도', '회중', '모임'],
    insight: '건물이 아니라, 어둠에서 불러내어 그리스도의 몸으로 연합시키고 다시 세상으로 파송받은 하나님의 백성 모임입니다.',
    refs: ['마태복음 16:18', '에베소서 1:22-23', '사도행전 2:47']
  },
  {
    code: 'G2842', lang: 'greek', original: 'κοινωνία', pron: '코이노니아', translit: 'koinonia',
    pos: '명사', meaning: '교제, 깊은 연합, 함께 참여하고 나눔',
    keywords: ['교제', '나눔', '연합', '동참', '교통'],
    insight: '가벼운 친목을 넘어, 그리스도 안에서 같은 생명을 공유하고 서로의 짐과 기쁨을 실제로 함께 짊어지는 언약적 공동체성입니다.',
    refs: ['사도행전 2:42', '고린도후서 13:13', '요한일서 1:3']
  },
  {
    code: 'G1515', lang: 'greek', original: 'εἰρήνη', pron: '에이레네', translit: 'eirene',
    pos: '명사', meaning: '평강, 화평, 그리스도 안의 안식',
    keywords: ['평강', '평안', '화평', '평화'],
    insight: '세상의 조건이 주는 일시적 평온과 달리, 십자가로 하나님과 화목된 자의 마음과 생각을 지키시는 초월적 평강입니다.',
    refs: ['요한복음 14:27', '빌립보서 4:7', '로마서 5:1']
  },
  {
    code: 'G3875', lang: 'greek', original: 'παράκλητος', pron: '파라클레토스', translit: 'parakletos',
    pos: '명사', meaning: '보혜사, 곁으로 부름 받은 돕는 자·위로자·변호자',
    keywords: ['보혜사', '성령', '위로', '도우시'],
    insight: '우리 곁(파라)에 서서 연약함을 도우시고, 진리를 깨닫게 하시며, 고아처럼 버려두지 않으시는 성령님의 친밀한 동행입니다.',
    refs: ['요한복음 14:16', '요한복음 14:26', '요한일서 2:1']
  },
  {
    code: 'G5055', lang: 'greek', original: 'τετέλεσται', pron: '테텔레스타이', translit: 'tetelestai',
    pos: '동사 완료수동', meaning: '다 이루었다 (빚이 완납되었다)',
    keywords: ['이루었', '완성', '십자가', '마치'],
    insight: '고대 영수증에 "전액 완납됨"을 찍던 도장 용어이자 완료시제로, 우리의 모든 죄값이 단번에 영원히 청산되었음을 선포합니다.',
    refs: ['요한복음 19:30', '히브리서 10:14']
  },
  {
    code: 'G4697', lang: 'greek', original: 'σπλαγχνίζομαι', pron: '스플랑크니조마이', translit: 'splagchnizomai',
    pos: '동사', meaning: '창자가 끊어지듯 깊이 불쌍히 여기다',
    keywords: ['불쌍히', '긍휼', '민망히', '연민'],
    insight: '예수님께서 무리와 병든 자를 보실 때 사용된 표현으로, 깊은 내장이 움직일 만큼 고통을 함께 아파하시며 즉각 행동하시는 긍휼입니다.',
    refs: ['마태복음 9:36', '누가복음 15:20', '마가복음 1:41']
  },
  {
    code: 'G3107', lang: 'greek', original: 'μακάριος', pron: '마카리오스', translit: 'makarios',
    pos: '형용사', meaning: '복이 있나니, 하나님 나라의 참된 행복',
    keywords: ['복이', '복된', '행복', '팔복'],
    insight: '외적 형편의 운 좋음이 아니라, 가난과 애통 속에서도 하나님이 함께 계시기에 흔들리지 않는 하늘의 복된 상태입니다.',
    refs: ['마태복음 5:3-12', '시편 1:1', '요한계시록 1:3']
  },
  {
    code: 'G4166', lang: 'greek', original: 'ποιμήν', pron: '포이멘', translit: 'poimen',
    pos: '명사', meaning: '목자, 선한 목자, 영혼의 감독자',
    keywords: ['목자', '선한 목자', '양', '목사'],
    insight: '삯꾼과 달리 양들의 이름을 하나하나 아시고 양들을 위해 자기 목숨을 버리시는 선한 목자 예수 그리스도의 직분입니다.',
    refs: ['요한복음 10:11', '히브리서 13:20', '베드로전서 5:4']
  },
  {
    code: 'G2222', lang: 'greek', original: 'ζωή', pron: '조에', translit: 'zoe',
    pos: '명사', meaning: '영생, 하나님으로부터 오는 참된 생명',
    keywords: ['생명', '영생', '살리', '살아'],
    insight: '생물학적 목숨(비오스)을 넘어, 예수 그리스도 안에서 지금부터 영원까지 누리는 풍성하고 질적으로 다른 하늘의 생명입니다.',
    refs: ['요한복음 10:10', '요한복음 14:6', '요한일서 5:12']
  },
  {
    code: 'G1343', lang: 'greek', original: 'δικαιοσύνη', pron: '디카이오쉬네', translit: 'dikaiosyne',
    pos: '명사', meaning: '하나님의 의, 의롭다 하심',
    keywords: ['의', '의롭', '칭의', '의인'],
    insight: '인간의 도덕적 점수가 아니라, 믿음으로 그리스도와 연합한 자에게 전가되는 하나님과의 바른 관계와 신분입니다.',
    refs: ['로마서 1:17', '로마서 3:21-22', '마태복음 6:33']
  },
  {
    code: 'G4716', lang: 'greek', original: 'σταυρός', pron: '스타우로스', translit: 'stauros',
    pos: '명사', meaning: '십자가, 수치의 형틀에서 구원의 능력으로',
    keywords: ['십자가', '못 박', '고난'],
    insight: '세상에게는 미련하고 수치스러운 사형 틀이었으나, 하나님의 지혜와 사랑이 가장 선명하게 계시된 구원의 중심입니다.',
    refs: ['고린도전서 1:18', '갈라디아서 6:14', '누가복음 9:23']
  },
  {
    code: 'G386', lang: 'greek', original: 'ἀνάστασις', pron: '아나스타시스', translit: 'anastasis',
    pos: '명사', meaning: '부활, 다시 일어섬',
    keywords: ['부활', '다시 살', '일어나'],
    insight: '단순한 소생이 아니라 사망의 권세를 깨뜨리고 새 창조의 첫 열매로 영원히 일어나신 그리스도의 승리와 우리의 소망입니다.',
    refs: ['요한복음 11:25', '고린도전서 15:20', '로마서 6:5']
  },
  {
    code: 'G4991', lang: 'greek', original: 'σωτηρία', pron: '소테리아', translit: 'soteria',
    pos: '명사', meaning: '구원, 건짐, 온전한 회복과 보전',
    keywords: ['구원', '구하', '건지'],
    insight: '죄의 형벌에서 건짐(과거), 죄의 권세에서 자람(현재), 죄의 임재에서 영원히 해방됨(미래)을 모두 포함하는 전인적 구원입니다.',
    refs: ['로마서 1:16', '에베소서 2:8', '빌립보서 2:12']
  },
  {
    code: 'G1680', lang: 'greek', original: 'ἐλπίς', pron: '엘피스', translit: 'elpis',
    pos: '명사', meaning: '소망, 하나님의 약속에 근거한 확실한 기대',
    keywords: ['소망', '희망', '바라'],
    insight: '막연히 잘되기를 바라는 희망사항이 아니라, 부활하신 주님의 신실한 약속에 닻을 내린 흔들리지 않는 확신입니다.',
    refs: ['로마서 15:13', '히브리서 6:19', '베드로전서 1:3']
  },
  {
    code: 'G5479', lang: 'greek', original: 'χαρά', pron: '카라', translit: 'chara',
    pos: '명사', meaning: '기쁨, 은혜(카리스)에서 솟아나는 환희',
    keywords: ['기쁨', '기뻐', '즐거', '희락'],
    insight: '은혜(카리스)와 같은 어근으로, 환경이 좋아서 생기는 쾌락이 아니라 주님 안에 거할 때 고난 속에서도 솟아나는 깊은 기쁨입니다.',
    refs: ['빌립보서 4:4', '요한복음 15:11', '데살로니가전서 5:16']
  },
  {
    code: 'G5281', lang: 'greek', original: 'ὑπομονή', pron: '휘포모네', translit: 'hypomone',
    pos: '명사', meaning: '인내, 무거운 짐 아래서 끝까지 견디며 머무름',
    keywords: ['인내', '참', '견디', '참고'],
    insight: '수동적으로 체념하는 것이 아니라, 소망을 바라보며 시련의 무게 아래에서도 믿음의 자리를 끝까지 지켜내는 능동적 끈기입니다.',
    refs: ['로마서 5:3-4', '야고보서 1:3-4', '히브리서 12:1']
  },
  {
    code: 'G5012', lang: 'greek', original: 'ταπεινοφροσύνη', pron: '타페이노프로쉬네', translit: 'tapeinophrosyne',
    pos: '명사', meaning: '겸손, 낮은 마음으로 남을 낫게 여김',
    keywords: ['겸손', '낮아', '온유', '섬기'],
    insight: '자기를 비하하는 열등감이 아니라, 그리스도의 마음을 품어 하나님 앞에서 자신의 자리를 바르게 알고 타인을 높이는 성품입니다.',
    refs: ['빌립보서 2:3', '베드로전서 5:5', '에베소서 4:2']
  },
  {
    code: 'G2962', lang: 'greek', original: 'κύριος', pron: '퀴리오스', translit: 'kyrios',
    pos: '명사', meaning: '주님, 만유의 주권자, 여호와(구약 칠십인역)',
    keywords: ['주님', '주여', '주께서', '주가', '주께'],
    insight: '로마 황제가 아닌 오직 예수 그리스도만이 내 삶의 유일한 주인이시며 온 역사의 통치자이심을 고백하는 초대교회 첫 신앙고백입니다.',
    refs: ['로마서 10:9', '빌립보서 2:11', '고린도전서 12:3']
  }
];

export function findOriginalWordsForText(text) {
  const s = String(text || '');
  if (!s.trim()) return ORIGINAL_LEXICON.slice(0, 6);
  const scored = ORIGINAL_LEXICON.map((item) => {
    let score = 0;
    (item.keywords || []).forEach((kw) => {
      if (s.includes(kw)) score += kw.length >= 2 ? 3 : 1;
    });
    return { item, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.map((x) => x.item).slice(0, 10);
}

export function searchOriginalLexicon(query, langFilter = 'all') {
  const q = String(query || '').trim().toLowerCase();
  return ORIGINAL_LEXICON.filter((w) => {
    if (langFilter !== 'all' && w.lang !== langFilter) return false;
    if (!q) return true;
    return (
      w.code.toLowerCase().includes(q) ||
      w.pron.toLowerCase().includes(q) ||
      w.translit.toLowerCase().includes(q) ||
      w.meaning.toLowerCase().includes(q) ||
      w.original.toLowerCase().includes(q) ||
      (w.keywords || []).some((k) => k.toLowerCase().includes(q))
    );
  });
}

// =====================================================================
// 2. 쉬운성경 스타일(현대어 쉬운 풀이) 즉시 변환기 + 핵심 구절 정밀 대조
// =====================================================================
const EASY_KO_CURATED = {
  '시편 23:1': '여호와는 나의 목자시니, 내게 부족한 것이 전혀 없습니다.',
  '시편 23:2': '그분은 나를 푸른 풀밭에 누이시며, 쉴 만한 잔잔한 물가로 인도하십니다.',
  '시편 23:3': '내 지친 영혼에 새 힘을 주시고, 주의 이름을 위하여 바른 길로 이끌어 주십니다.',
  '시편 23:4': '내가 죽음처럼 어두운 골짜기를 걸어갈지라도 해를 두려워하지 않는 것은, 주께서 나와 함께 계시기 때문입니다. 주의 지팡이와 막대기가 나를 안전하게 지켜 주십니다.',
  '시편 23:5': '주께서는 원수들이 지켜보는 앞에서도 내게 풍성한 잔칫상을 차려 주시고, 내 머리에 귀한 기름을 부어 주시니 내 잔이 넘쳐납니다.',
  '시편 23:6': '나의 평생에 주의 선하심과 변함없는 사랑이 반드시 나를 따라다닐 것이니, 내가 여호와의 집에서 영원히 살겠습니다.',
  '요한복음 3:16': '하나님은 세상을 이처럼 깊이 사랑하셔서 독생자를 주셨습니다. 이는 누구든지 그분을 믿으면 멸망하지 않고 영원한 생명을 얻게 하려는 것입니다.',
  '요한복음 10:11': '나는 선한 목자입니다. 선한 목자는 양들을 위해 자기 목숨까지 기꺼이 내어 줍니다.',
  '로마서 8:28': '하나님을 사랑하는 사람들, 곧 하나님의 뜻대로 부르심을 받은 사람들에게는 모든 일이 서로 협력하여 결국 선을 이룬다는 것을 우리는 압니다.',
  '빌립보서 4:6': '아무것도 염려하지 마십시오. 오직 모든 일에 기도와 간구로, 여러분이 구할 것을 감사하는 마음으로 하나님께 아뢰십시오.',
  '빌립보서 4:7': '그러면 모든 생각을 뛰어넘는 하나님의 평강이 그리스도 예수 안에서 여러분의 마음과 생각을 굳게 지켜 주실 것입니다.',
  '빌립보서 4:13': '내게 능력을 주시는 분 안에서 나는 모든 것을 할 수 있습니다.',
  '이사야 41:10': '두려워하지 말아라, 내가 너와 함께 있다. 놀라지 말아라, 나는 너의 하나님이다. 내가 너를 강하게 하고, 참으로 너를 도우며, 나의 의로운 오른손으로 너를 굳게 붙들어 주겠다.',
  '창세기 1:1': '태초에 하나님께서 하늘과 땅을 창조하셨습니다.',
  '마태복음 5:3': '마음이 가난한 사람들은 복이 있습니다. 하늘나라가 그들의 것이기 때문입니다.'
};

export function toEasyKoreanVerse(refLabel, rawText) {
  const exact = EASY_KO_CURATED[String(refLabel || '').trim()];
  if (exact) return exact;
  let s = String(rawText || '').trim();
  if (!s) return '';
  const rules = [
    [/가라사대/g, '말씀하시기를'],
    [/이르시되/g, '말씀하셨습니다.'],
    [/대답하여 이르시되/g, '대답하셨습니다.'],
    [/무릇 /g, '모든 '],
    [/진실로 진실로 너희에게 이르노니/g, '내가 분명히 너희에게 말한다,'],
    [/진실로 너희에게 이르노니/g, '내가 분명히 너희에게 말한다,'],
    [/하리로다/g, '할 것입니다'],
    [/으리로다/g, '을 것입니다'],
    [/리로다/g, '것입니다'],
    [/이로다/g, '입니다'],
    [/도다/g, '습니다'],
    [/하시니라/g, '하십니다'],
    [/하였느니라/g, '했습니다'],
    [/하느니라/g, '합니다'],
    [/느니라/g, '습니다'],
    [/이니라/g, '입니다'],
    [/니라$/g, '습니다.'],
    [/하였더라/g, '했습니다'],
    [/하더라/g, '했습니다'],
    [/더라$/g, '습니다.'],
    [/하소서/g, '해 주세요'],
    [/옵소서/g, '해 주십시오'],
    [/소서$/g, '어 주세요.'],
    [/할지어다/g, '하십시오'],
    [/지어다/g, '십시오'],
    [/하시매/g, '하시자'],
    [/하매/g, '하자'],
    [/저희가/g, '그들이'],
    [/저희를/g, '그들을'],
    [/저희에게/g, '그들에게'],
    [/너희가/g, '여러분이'],
    [/너희를/g, '여러분을'],
    [/너희에게/g, '여러분에게'],
    [/내게 /g, '나에게 '],
    [/네게 /g, '너에게 '],
    [/곧 /g, '바로 ']
  ];
  rules.forEach(([rg, rep]) => {
    s = s.replace(rg, rep);
  });
  return s;
}

// =====================================================================
// 3. 영어성경 (WEB / KJV / BBE) 조회 + 로컬 캐시 + 핵심 본문 오프라인 폴백
// - 공개 성경 구절 조회만 선택적 호출 (개인 설교 원고 전송 0%)
// =====================================================================
const KO_BOOK_TO_EN_API = {
  창세기: 'Genesis', 출애굽기: 'Exodus', 레위기: 'Leviticus', 민수기: 'Numbers', 신명기: 'Deuteronomy',
  여호수아: 'Joshua', 사사기: 'Judges', 룻기: 'Ruth', 사무엘상: '1 Samuel', 사무엘하: '2 Samuel',
  열왕기상: '1 Kings', 열왕기하: '2 Kings', 역대상: '1 Chronicles', 역대하: '2 Chronicles', 에스라: 'Ezra',
  느헤미야: 'Nehemiah', 에스더: 'Esther', 욥기: 'Job', 시편: 'Psalms', 잠언: 'Proverbs',
  전도서: 'Ecclesiastes', 아가: 'Song of Solomon', 이사야: 'Isaiah', 예레미야: 'Jeremiah', 예레미야애가: 'Lamentations',
  에스겔: 'Ezekiel', 다니엘: 'Daniel', 호세아: 'Hosea', 요엘: 'Joel', 아모스: 'Amos',
  오바댜: 'Obadiah', 요나: 'Jonah', 미가: 'Micah', 나훔: 'Nahum', 하박국: 'Habakkuk',
  스바냐: 'Zephaniah', 학개: 'Haggai', 스가랴: 'Zechariah', 말라기: 'Malachi', 마태복음: 'Matthew',
  마가복음: 'Mark', 누가복음: 'Luke', 요한복음: 'John', 사도행전: 'Acts', 로마서: 'Romans',
  고린도전서: '1 Corinthians', 고린도후서: '2 Corinthians', 갈라디아서: 'Galatians', 에베소서: 'Ephesians',
  빌립보서: 'Philippians', 골로새서: 'Colossians', 데살로니가전서: '1 Thessalonians', 데살로니가후서: '2 Thessalonians',
  디모데전서: '1 Timothy', 디모데후서: '2 Timothy', 디도서: 'Titus', 빌레몬서: 'Philemon', 히브리서: 'Hebrews',
  야고보서: 'James', 베드로전서: '1 Peter', 베드로후서: '2 Peter', 요한일서: '1 John', 요한이서: '2 John',
  요한삼서: '3 John', 유다서: 'Jude', 요한계시록: 'Revelation'
};

const OFFLINE_EN_FALLBACK = {
  'Psalms 23:1': 'Yahweh is my shepherd; I shall lack nothing.',
  'Psalms 23:2': 'He makes me lie down in green pastures. He leads me beside still waters.',
  'Psalms 23:3': 'He restores my soul. He guides me in the paths of righteousness for his name\'s sake.',
  'Psalms 23:4': 'Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me. Your rod and your staff, they comfort me.',
  'Psalms 23:5': 'You prepare a table before me in the presence of my enemies. You anoint my head with oil. My cup runs over.',
  'Psalms 23:6': 'Surely goodness and loving kindness shall follow me all the days of my life, and I will dwell in Yahweh\'s house forever.',
  'John 3:16': 'For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.',
  'John 10:11': 'I am the good shepherd. The good shepherd lays down his life for the sheep.',
  'Romans 8:28': 'We know that all things work together for good for those who love God, for those who are called according to his purpose.',
  'Philippians 4:6': 'In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God.',
  'Philippians 4:7': 'And the peace of God, which surpasses all understanding, will guard your hearts and your thoughts in Christ Jesus.',
  'Philippians 4:13': 'I can do all things through Christ, who strengthens me.',
  'Isaiah 41:10': 'Don\'t you be afraid, for I am with you. Don\'t be dismayed, for I am your God. I will strengthen you. Yes, I will help you. Yes, I will uphold you with the right hand of my righteousness.',
  'Genesis 1:1': 'In the beginning, God created the heavens and the earth.'
};

function readEnCache() {
  try {
    return JSON.parse(localStorage.getItem(EN_BIBLE_CACHE_KEY) || '{}');
  } catch (_) {
    return {};
  }
}

function writeEnCache(map) {
  try {
    const keys = Object.keys(map);
    if (keys.length > 60) {
      keys.slice(0, keys.length - 60).forEach((k) => delete map[k]);
    }
    localStorage.setItem(EN_BIBLE_CACHE_KEY, JSON.stringify(map));
  } catch (_) {}
}

export async function fetchEnglishPassage(passageObj, translation = 'web') {
  if (!passageObj || passageObj.mode !== 'passage' || !passageObj.verses?.length) return null;
  const enBook = KO_BOOK_TO_EN_API[passageObj.koBook];
  if (!enBook) return null;

  const ch = passageObj.chapter;
  const vStart = passageObj.verses[0].num;
  const vEnd = passageObj.verses[passageObj.verses.length - 1].num;
  const refStr = `${enBook} ${ch}:${vStart}${vEnd > vStart ? `-${vEnd}` : ''}`;
  const cacheKey = `${translation}::${refStr}`;

  const cache = readEnCache();
  if (cache[cacheKey]) return cache[cacheKey];

  // 오프라인 폴백 우선 확인 (WEB)
  const fallbackMap = {};
  let fallbackHits = 0;
  passageObj.verses.forEach((v) => {
    const k = `${enBook} ${ch}:${v.num}`;
    if (OFFLINE_EN_FALLBACK[k]) {
      fallbackMap[v.num] = OFFLINE_EN_FALLBACK[k];
      fallbackHits += 1;
    }
  });
  if (translation === 'web' && fallbackHits === passageObj.verses.length) {
    return { refLabel: refStr, translation: 'WEB', versesByNum: fallbackMap, offline: true };
  }

  try {
    const url = `https://bible-api.com/${encodeURIComponent(refStr)}?translation=${encodeURIComponent(translation)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('network');
    const json = await res.json();
    const versesByNum = {};
    (json.verses || []).forEach((v) => {
      versesByNum[Number(v.verse)] = String(v.text || '').replace(/\s+/g, ' ').trim();
    });
    const out = {
      refLabel: json.reference || refStr,
      translation: String(translation || 'web').toUpperCase(),
      versesByNum,
      offline: false
    };
    cache[cacheKey] = out;
    writeEnCache(cache);
    return out;
  } catch (_) {
    if (fallbackHits > 0) {
      return { refLabel: refStr, translation: 'WEB(오프라인)', versesByNum: fallbackMap, offline: true };
    }
    return { refLabel: refStr, translation: translation.toUpperCase(), versesByNum: {}, error: '오프라인 상태이거나 영어 성경 서버에 연결할 수 없습니다.' };
  }
}

// =====================================================================
// 4. 성경 지식 은하계 (구속사 12대 성좌 + 66권 오프라인 동적 대조 본문 연결)
// =====================================================================
const GALAXY_CLUSTERS = [
  {
    id: 'shepherd',
    title: '선한 목자와 동행',
    triggers: ['시편 23', '목자', '푸른 풀밭', '양', '지팡이', '요한복음 10'],
    nodes: [
      { ref: '요한복음 10:11-14', relation: '신약 성취', label: '선한 목자 예수', group: 'nt' },
      { ref: '에스겔 34:11-12', relation: '구약 예표', label: '친히 찾으시는 목자', group: 'ot' },
      { ref: '이사야 40:11', relation: '구약 평행', label: '어린 양을 품으심', group: 'ot' },
      { ref: '베드로전서 5:4', relation: '종말 소망', label: '목자장의 면류관', group: 'nt' },
      { ref: '요한계시록 7:17', relation: '새 하늘과 새 땅', label: '생명수 샘 인도', group: 'nt' }
    ]
  },
  {
    id: 'wilderness',
    title: '광야와 인도하심',
    triggers: ['광야', '출애굽', '만나', '구름기둥', '신명기 8', '이사야 43'],
    nodes: [
      { ref: '신명기 8:2-3', relation: '구약 핵심', label: '광야의 낮추심과 말씀', group: 'ot' },
      { ref: '이사야 43:19', relation: '구약 약속', label: '광야에 길을 내심', group: 'ot' },
      { ref: '호세아 2:14', relation: '구약 회복', label: '거친 들에서 위로하심', group: 'ot' },
      { ref: '마태복음 4:1-4', relation: '신약 성취', label: '광야에서 이기신 주님', group: 'nt' },
      { ref: '고린도전서 10:1-4', relation: '구속사 해석', label: '신령한 반석 그리스도', group: 'nt' }
    ]
  },
  {
    id: 'grace_faith',
    title: '은혜와 믿음의 복음',
    triggers: ['은혜', '믿음', '로마서', '에베소서 2', '갈라디아서', '의롭'],
    nodes: [
      { ref: '에베소서 2:8-9', relation: '핵심 교리', label: '은혜로 받은 구원', group: 'nt' },
      { ref: '로마서 3:23-24', relation: '칭의 복음', label: '값없이 의롭다 하심', group: 'nt' },
      { ref: '하박국 2:4', relation: '구약 뿌리', label: '의인은 믿음으로 살리라', group: 'ot' },
      { ref: '고린도후서 12:9', relation: '실제 능력', label: '약한 데서 온전한 은혜', group: 'nt' },
      { ref: '히브리서 11:1-2', relation: '믿음 정의', label: '바라는 것들의 실상', group: 'nt' }
    ]
  },
  {
    id: 'cross_love',
    title: '십자가와 하나님의 사랑',
    triggers: ['십자가', '사랑', '요한복음 3', '고난', '피', '속죄', '이사야 53'],
    nodes: [
      { ref: '요한복음 3:16', relation: '복음 요약', label: '독생자를 주신 사랑', group: 'nt' },
      { ref: '이사야 53:5-6', relation: '구약 예언', label: '찔림과 상함의 대속', group: 'ot' },
      { ref: '로마서 5:8', relation: '사랑의 확증', label: '죄인 되었을 때의 죽으심', group: 'nt' },
      { ref: '갈라디아서 2:20', relation: '제자 연합', label: '그리스도와 함께 못 박힘', group: 'nt' },
      { ref: '요한일서 4:9-10', relation: '사랑의 근원', label: '먼저 사랑하신 하나님', group: 'nt' }
    ]
  },
  {
    id: 'prayer_peace',
    title: '기도와 하늘의 평강',
    triggers: ['기도', '염려', '평강', '평안', '빌립보서 4', '두려워', '이사야 41'],
    nodes: [
      { ref: '빌립보서 4:6-7', relation: '신약 처방', label: '감사 기도와 평강', group: 'nt' },
      { ref: '이사야 41:10', relation: '구약 위로', label: '두려워 말라 내가 함께', group: 'ot' },
      { ref: '요한복음 14:27', relation: '주님의 약속', label: '세상과 다른 평안', group: 'nt' },
      { ref: '예레미야 33:3', relation: '기도 초청', label: '크고 은밀한 일을 보임', group: 'ot' },
      { ref: '시편 46:1-3', relation: '피난처 고백', label: '환난 중의 큰 도움', group: 'ot' }
    ]
  },
  {
    id: 'resurrection_hope',
    title: '부활과 새 창조 소망',
    triggers: ['부활', '생명', '소망', '고린도전서 15', '요한복음 11', '창조', '창세기 1'],
    nodes: [
      { ref: '요한복음 11:25-26', relation: '주님 선언', label: '부활이요 생명이니', group: 'nt' },
      { ref: '고린도전서 15:20-22', relation: '구속사 절정', label: '잠자는 자들의 첫 열매', group: 'nt' },
      { ref: '로마서 8:11', relation: '성령 능력', label: '죽을 몸도 살리시는 영', group: 'nt' },
      { ref: '에스겔 37:4-6', relation: '구약 환상', label: '마른 뼈에 생기를', group: 'ot' },
      { ref: '요한계시록 21:4-5', relation: '새 창조', label: '만물을 새롭게 하심', group: 'nt' }
    ]
  }
];

export function buildBibleGalaxyForPassage(passageStr, titleStr = '', bigIdeaStr = '') {
  const combined = `${passageStr || ''} ${titleStr || ''} ${bigIdeaStr || ''}`;
  let matchedCluster = GALAXY_CLUSTERS.find((cl) => cl.triggers.some((tr) => combined.includes(tr)));

  // 기본 클러스터가 없으면 본문/제목에서 2글자 핵심 키워드를 뽑아 66권 오프라인 동적 은하계 생성!
  if (!matchedCluster) {
    const words = combined
      .replace(/[^\uAC00-\uD7A3\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !['설교', '본문', '시리즈', '주일', '대예배', '함께', '우리', '오늘'].includes(w));
    const seedWord = words[0] || '은혜';
    const kwRes = searchBibleKeyword(seedWord, 12);
    const seenBooks = new Set();
    const dynamicNodes = [];
    (kwRes.matches || []).forEach((m) => {
      const bk = m.refLabel.split(' ')[0];
      if (!seenBooks.has(bk) && dynamicNodes.length < 5) {
        seenBooks.add(bk);
        dynamicNodes.push({
          ref: m.refLabel,
          relation: `"${seedWord}" 대조`,
          label: m.text.slice(0, 18) + (m.text.length > 18 ? '…' : ''),
          group: dynamicNodes.length % 2 === 0 ? 'ot' : 'nt'
        });
      }
    });
    matchedCluster = dynamicNodes.length >= 3
      ? { id: 'dynamic', title: `"${seedWord}" 성경 관주 은하계`, nodes: dynamicNodes }
      : GALAXY_CLUSTERS[0];
  }

  return {
    centerTitle: passageStr || titleStr || matchedCluster.title,
    clusterTitle: matchedCluster.title,
    allClusters: GALAXY_CLUSTERS.map((c) => ({ id: c.id, title: c.title })),
    activeClusterId: matchedCluster.id,
    nodes: matchedCluster.nodes.map((nd, idx) => {
      const angle = (idx / matchedCluster.nodes.length) * Math.PI * 2 - Math.PI / 2;
      const rx = 36;
      const ry = 35;
      return {
        ...nd,
        id: `gn_${idx}`,
        x: 50 + Math.cos(angle) * rx,
        y: 50 + Math.sin(angle) * ry,
        passageObj: lookupBiblePassage(nd.ref)
      };
    })
  };
}

export function getGalaxyClusterById(clusterId, centerLabel = '') {
  const cl = GALAXY_CLUSTERS.find((c) => c.id === clusterId) || GALAXY_CLUSTERS[0];
  return {
    centerTitle: centerLabel || cl.title,
    clusterTitle: cl.title,
    allClusters: GALAXY_CLUSTERS.map((c) => ({ id: c.id, title: c.title })),
    activeClusterId: cl.id,
    nodes: cl.nodes.map((nd, idx) => {
      const angle = (idx / cl.nodes.length) * Math.PI * 2 - Math.PI / 2;
      return {
        ...nd,
        id: `gn_${idx}`,
        x: 50 + Math.cos(angle) * 36,
        y: 50 + Math.sin(angle) * 35,
        passageObj: lookupBiblePassage(nd.ref)
      };
    })
  };
}

// =====================================================================
// 5. 예배 자막·송출(HaesungWorshipLive) 유기적 실시간 연동 브리지
// - 로컬 BroadcastChannel + localStorage(cues) 전용 (클라우드 업로드 0%)
// =====================================================================
function splitTextIntoSlideChunks(text, maxLines = 3) {
  const rawLines = String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (!rawLines.length) return [];
  const chunks = [];
  for (let i = 0; i < rawLines.length; i += maxLines) {
    chunks.push(rawLines.slice(i, i + maxLines).join('\n'));
  }
  return chunks;
}

export function buildSermonWorshipCue(sermon, ownerName = '') {
  if (!sermon) return null;
  const cueId = `cue_pastor_${sermon.id}`;
  const slides = [];
  let sIdx = 1;

  // 1) 설교 타이틀 슬라이드
  slides.push({
    id: `${cueId}_s_${sIdx++}`,
    header: `${sermon.serviceType || '주일 대예배'} · 말씀 선포`,
    text: sermon.title || '제목 없는 설교',
    sub: [sermon.passage, sermon.series, ownerName ? `${ownerName} 목사` : ''].filter(Boolean).join('  |  ')
  });

  // 2) Big Idea 핵심 말씀 슬라이드
  if (String(sermon.bigIdea || '').trim()) {
    slides.push({
      id: `${cueId}_s_${sIdx++}`,
      header: '오늘의 핵심 말씀',
      text: sermon.bigIdea.trim(),
      sub: sermon.passage || sermon.title
    });
  }

  // 3) 블록별 송출 ON/OFF 설정 반영 + 송출 전용 자막(broadcast) 포함 자동 슬라이드화
  const defaultBroadcastTypes = new Set(['broadcast', 'scripture', 'point', 'proclamation', 'application', 'prayer']);
  (sermon.blocks || []).forEach((blk) => {
    const content = stripHighlightMarkup(blk.content || '').trim();
    if (!content) return;
    const isEnabled =
      typeof blk.broadcastEnabled === 'boolean'
        ? blk.broadcastEnabled
        : defaultBroadcastTypes.has(blk.type);
    if (!isEnabled) return;
    if (blk.type === 'broadcast') {
      const chunks = splitTextIntoSlideChunks(content, 3);
      chunks.forEach((ch, ci) => {
        slides.push({
          id: `${cueId}_s_${sIdx++}`,
          header: `${blk.title || sermon.title || '예배 자막'}${chunks.length > 1 ? ` (${ci + 1}/${chunks.length})` : ''}`,
          text: ch,
          sub: sermon.passage || ''
        });
      });
    } else if (blk.type === 'scripture') {
      const chunks = splitTextIntoSlideChunks(content, 3);
      chunks.forEach((ch, ci) => {
        slides.push({
          id: `${cueId}_s_${sIdx++}`,
          header: `${blk.title || sermon.passage || '성경 본문'}${chunks.length > 1 ? ` (${ci + 1}/${chunks.length})` : ''}`,
          text: ch,
          sub: sermon.title || '성경 봉독'
        });
      });
    } else if (blk.type === 'point') {
      slides.push({
        id: `${cueId}_s_${sIdx++}`,
        header: blk.title || '말씀 대지',
        text: content,
        sub: `${sermon.title || ''}  ·  ${sermon.passage || ''}`.trim()
      });
    } else if (blk.type === 'proclamation') {
      slides.push({
        id: `${cueId}_s_${sIdx++}`,
        header: blk.title || '선포 말씀 · 회중 합독',
        text: content,
        sub: '다 함께 믿음으로 선포합시다'
      });
    } else if (blk.type === 'application') {
      slides.push({
        id: `${cueId}_s_${sIdx++}`,
        header: blk.title || '이번 주 삶의 적용',
        text: content,
        sub: sermon.title || ''
      });
    } else if (blk.type === 'prayer') {
      slides.push({
        id: `${cueId}_s_${sIdx++}`,
        header: blk.title || '결단 기도',
        text: content,
        sub: '아멘'
      });
    } else if (blk.broadcastEnabled === true && blk.type !== 'cue') {
      const chunks = splitTextIntoSlideChunks(content, 3);
      chunks.forEach((ch, ci) => {
        slides.push({
          id: `${cueId}_s_${sIdx++}`,
          header: `${blk.title || sermon.title || '설교 말씀'}${chunks.length > 1 ? ` (${ci + 1}/${chunks.length})` : ''}`,
          text: ch,
          sub: sermon.passage || ''
        });
      });
    }
  });

  return {
    id: cueId,
    type: 'sermon',
    title: `설교 · ${sermon.title || '말씀 선포'}`,
    slides
  };
}

export function blockToWorshipSlide(blk, sermon) {
  if (!blk) return null;
  const content = stripHighlightMarkup(blk.content || '').trim();
  if (!content) return null;
  const headerMap = {
    point: blk.title || '말씀 대지',
    scripture: blk.title || sermon?.passage || '성경 본문',
    proclamation: blk.title || '선포 말씀 · 회중 합독',
    application: blk.title || '삶의 적용',
    prayer: blk.title || '결단 기도',
    illustration: blk.title || '말씀 인용',
    body: blk.title || sermon?.title || '설교 말씀',
    broadcast: blk.title || sermon?.title || '예배 송출 자막'
  };
  return {
    id: `ps_${blk.id}_${Date.now()}`,
    header: headerMap[blk.type] || blk.title || '말씀 선포',
    text: content,
    sub: blk.type === 'proclamation' ? '다 함께 믿음으로 선포합시다' : `${sermon?.title || ''}${sermon?.passage ? ` · ${sermon.passage}` : ''}`
  };
}

export function syncSermonDeckToWorshipLive(sermon, ownerName = '') {
  const cue = buildSermonWorshipCue(sermon, ownerName);
  if (!cue || !cue.slides.length) return { ok: false, count: 0 };

  // 1) localStorage의 예배 자막 순서표에 안전하게 Upsert (자막 콘솔을 나중에 열어도 즉시 반영!)
  try {
    const raw = localStorage.getItem(WORSHIP_LIVE_CUES_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    const idx = list.findIndex((c) => c.id === cue.id);
    if (idx >= 0) list[idx] = cue;
    else list.push(cue);
    localStorage.setItem(WORSHIP_LIVE_CUES_KEY, JSON.stringify(list));
  } catch (_) {}

  // 2) 열려있는 예배 자막 콘솔로 실시간 BroadcastChannel 전송
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
      bc.postMessage({ type: 'UPSERT_SERMON_DECK', cue });
      setTimeout(() => bc.close(), 250);
    } catch (_) {}
  }
  return { ok: true, count: cue.slides.length, cue };
}

export function pushLiveSlideToWorship(slide, nextSlide = null, cueTitle = '목회자 강단 직결 송출') {
  if (!slide) return false;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
      bc.postMessage({
        type: 'PASTOR_LIVE_SLIDE',
        payload: { slide, nextSlide, cueTitle }
      });
      setTimeout(() => bc.close(), 250);
      return true;
    } catch (_) {}
  }
  return false;
}

export function sendStageCueToWorship(cueText, modeOverride = '') {
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
      bc.postMessage({
        type: 'PASTOR_STAGE_CUE',
        text: String(cueText || ''),
        modeOverride: modeOverride || ''
      });
      setTimeout(() => bc.close(), 250);
      return true;
    } catch (_) {}
  }
  return false;
}
