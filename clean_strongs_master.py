# clean_strongs_master.py
# Strong's Master JSON 전수 정제 · 파싱 복구 · 신학/개역개정 표준 교정 · 잔여 영문 일괄 번역 · 헬라어/히브리어 한글발음 자동 생성
import json
import os
import re
import shutil
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

# =====================================================================
# 0. 경로 설정 (프로젝트 루트에서 실행 기준)
# =====================================================================
DATA_DIR = Path("public/data")
MASTER_PATH = DATA_DIR / "strongs_korean_master.json"
SOURCE_PATH = DATA_DIR / "strongs_korean.json"
CHECKPOINT_PATH = DATA_DIR / "_strongs_translate_cache.json"

# =====================================================================
# 1. 개역개정 · 신학 표준 최우선 사전 (오역/직역/고빈도 핵심어/주요 인명·지명)
#    형식: "ID": (korean, pron, eng_clean)  ※ pron이 ""이면 자동 음역기 사용
# =====================================================================
CURATED_OVERRIDES = {
    # --- 헬라어 고빈도 핵심어 & 문법어 ---
    "G1": ("알파 (첫째)", "[알파]", "Alpha"),
    "G2": ("아론", "[아아론]", "Aaron"),
    "G10": ("아비훗", "[아비우드]", "Abihud"),
    "G11": ("아브라함", "[아브라암]", "Abraham"),
    "G18": ("선한, 좋은", "[아가토스]", "good"),
    "G25": ("사랑하다", "[아가파오]", "love"),
    "G26": ("사랑 (아가페)", "[아가페]", "love"),
    "G32": ("천사, 사자", "[앙겔로스]", "angel, messenger"),
    "G40": ("거룩한, 성도", "[하기오스]", "holy, saint"),
    "G80": ("형제", "[아델포스]", "brother"),
    "G106": ("무교병, 누룩 없는", "[아쥐모스]", "unleavened"),
    "G116": ("아덴 (아테네)", "[아테나이]", "Athens"),
    "G125": ("애굽 (이집트)", "[아이귑토스]", "Egypt"),
    "G129": ("피", "[하이마]", "blood"),
    "G165": ("영원, 시대, 세상", "[아이온]", "age, eternity"),
    "G166": ("영원한", "[아이오니오스]", "eternal"),
    "G190": ("따르다", "[아콜루테오]", "follow"),
    "G191": ("듣다", "[아쿠오]", "hear"),
    "G225": ("진리", "[알레테이아]", "truth"),
    "G235": ("그러나, 오직", "[알라]", "but, rather"),
    "G243": ("다른", "[알로스]", "other"),
    "G266": ("죄", "[하마르티아]", "sin"),
    "G281": ("아멘, 진실로", "[아멘]", "amen, truly"),
    "G302": ("(가정·불확정 불변화사)", "[안]", "if, -ever"),
    "G435": ("남자, 남편, 사람", "[아네르]", "man, husband"),
    "G444": ("사람, 인류", "[안트로포스]", "man, human"),
    "G450": ("일어나다, 부활하다", "[아니스테미]", "rise, raise up"),
    "G575": ("~로부터, ~에서", "[아포]", "from, away from"),
    "G611": ("대답하다", "[아포크리노마이]", "answer"),
    "G649": ("보내다, 파송하다", "[아포스텔로]", "send"),
    "G652": ("사도", "[아포스톨로스]", "apostle"),
    "G746": ("태초, 시작, 통치자", "[아르케]", "beginning, origin"),
    "G756": ("시작하다", "[아르코마이]", "begin"),
    "G758": ("관원, 통치자", "[아르콘]", "ruler"),
    "G846": ("그, 자신, 같은", "[아우토스]", "he, she, it, self"),
    "G906": ("던지다, 넣다", "[발로]", "throw, cast"),
    "G907": ("세례를 주다", "[밮티조]", "baptize"),
    "G932": ("나라, 왕국", "[바실레이아]", "kingdom"),
    "G935": ("왕", "[바실류스]", "king"),
    "G976": ("책, 두루마리", "[비블로스]", "book, scroll"),
    "G991": ("보다, 주의하다", "[블레포]", "see, look"),
    "G1003": ("보아스", "[보오즈]", "Boaz"),
    "G1030": ("이를 갊", "[브뤼그모스]", "gnashing"),
    "G1036": ("가라앉다, 빠지다", "[뷔티조]", "sink, drown"),
    "G1041": ("제단", "[보모스]", "altar"),
    "G1042": ("가바다 (박석)", "[갑바타]", "Gabbatha"),
    "G1043": ("가브리엘", "[가브리엘]", "Gabriel"),
    "G1045": ("갓", "[가드]", "Gad"),
    "G1050": ("가이오", "[가이오스]", "Gaius"),
    "G1053": ("갈라디아", "[갈라티아]", "Galatia"),
    "G1056": ("갈릴리", "[갈릴라이아]", "Galilee"),
    "G1059": ("가말리엘", "[가말리엘]", "Gamaliel"),
    "G1060": ("결혼하다, 장가들다", "[가메오]", "marry"),
    "G1063": ("왜냐하면, 이는", "[가르]", "for, because"),
    "G1066": ("기드온", "[게데온]", "Gideon"),
    "G1067": ("게헨나, 지옥", "[게엔나]", "Gehenna, hell"),
    "G1068": ("겟세마네", "[게트세마네]", "Gethsemane"),
    "G1074": ("세대, 족속", "[게네아]", "generation"),
    "G1078": ("계보, 탄생, 기원", "[게네시스]", "genealogy, birth"),
    "G1080": ("낳다", "[겐나오]", "beget, be born"),
    "G1090": ("경작하다", "[게오르게오]", "cultivate, farm"),
    "G1093": ("땅, 세상", "[게]", "earth, land"),
    "G1096": ("되다, 일어나다, 생기다", "[기노마이]", "become, happen"),
    "G1097": ("알다, 깨닫다", "[기노스코]", "know"),
    "G1100": ("혀, 방언, 언어", "[글로싸]", "tongue, language"),
    "G1108": ("지식", "[그노시스]", "knowledge"),
    "G1115": ("골고다", "[골고타]", "Golgotha"),
    "G1116": ("고모라", "[고모라]", "Gomorrah"),
    "G1122": ("서기관", "[그람마튜스]", "scribe"),
    "G1124": ("성경, 기록", "[그라페]", "Scripture"),
    "G1125": ("기록하다, 쓰다", "[그라포]", "write"),
    "G1135": ("여자, 아내", "[귀네]", "woman, wife"),
    "G1138": ("다윗", "[다비드]", "David"),
    "G1140": ("귀신", "[다이모니온]", "demon"),
    "G1154": ("다메섹", "[다마스코스]", "Damascus"),
    "G1158": ("다니엘", "[다니엘]", "Daniel"),
    "G1161": ("그러나, 그리고, 이제", "[데]", "but, and, now"),
    "G1163": ("반드시 ~해야 하다", "[데이]", "must, ought"),
    "G1166": ("보이다, 나타내다", "[데이크뉘오]", "show"),
    "G1223": ("~을 통하여, ~때문에", "[디아]", "through, because of"),
    "G1224": ("건너가다, 지나가다", "[디아바이노]", "cross over"),
    "G1228": ("마귀, 참소하는 자", "[디아볼로스]", "devil, slanderer"),
    "G1242": ("언약, 유언", "[디아테케]", "covenant, testament"),
    "G1247": ("섬기다, 봉사하다", "[디아코네오]", "serve, minister"),
    "G1248": ("섬김, 사역, 직분", "[디아코니아]", "ministry, service"),
    "G1249": ("일꾼, 집사, 종", "[디아코노스]", "servant, deacon"),
    "G1295": ("구원하다, 안전히 건지다", "[디아소조]", "save thoroughly, heal"),
    "G1320": ("선생, 랍비", "[디다스칼로스]", "teacher"),
    "G1321": ("가르치다", "[디다스코]", "teach"),
    "G1325": ("주다, 허락하다", "[디도미]", "give"),
    "G1342": ("의로운, 옳은", "[디카이오스]", "righteous, just"),
    "G1343": ("의, 의로움", "[디카이오쉬네]", "righteousness"),
    "G1344": ("의롭다 하다", "[디카이오오]", "justify"),
    "G1367": ("이천 (2,000)", "[디스킬리오이]", "two thousand"),
    "G1377": ("박해하다, 쫓아가다", "[디오코]", "persecute, pursue"),
    "G1380": ("생각하다, 여기다, 보이다", "[도케오]", "think, seem"),
    "G1391": ("영광", "[독사]", "glory"),
    "G1392": ("영광을 돌리다", "[독사조]", "glorify"),
    "G1401": ("종, 노예", "[둘로스]", "servant, slave"),
    "G1404": ("용", "[드라콘]", "dragon"),
    "G1410": ("할 수 있다", "[뒤나마이]", "be able, can"),
    "G1411": ("능력, 권능, 기적", "[뒤나미스]", "power, miracle"),
    "G1417": ("둘 (2)", "[뒤오]", "two"),
    "G1437": ("만일 ~하면", "[에안]", "if"),
    "G1438": ("자기 자신", "[헤아우투]", "himself, oneself"),
    "G1453": ("일으키다, 깨우다, 부활하다", "[에게이로]", "raise, wake"),
    "G1473": ("나, 내가", "[에고]", "I"),
    "G1478": ("히스기야", "[헤제키아스]", "Hezekiah"),
    "G1484": ("민족, 이방인, 열방", "[에트노스]", "nation, Gentile"),
    "G1487": ("만일 ~라면", "[에이]", "if"),
    "G1492": ("알다, 보다", "[에이도]", "know, see"),
    "G1510": ("이다, 있다, 계시다", "[에이미]", "be, exist"),
    "G1515": ("평강, 화평", "[에이레네]", "peace"),
    "G1516": ("화평한, 평화로운", "[에이레니코스]", "peaceable"),
    "G1519": ("~안으로, ~을 향하여, ~에", "[에이스]", "into, to, toward"),
    "G1520": ("하나, 한 사람", "[헤이스]", "one"),
    "G1525": ("들어가다", "[에이세르코마이]", "enter"),
    "G1537": ("~로부터, ~에서, ~가운데", "[에크]", "out of, from"),
    "G1565": ("저, 그, 그것", "[에케이노스]", "that"),
    "G1577": ("교회, 회중", "[에클레시아]", "church, assembly"),
    "G1645": ("가벼운", "[엘라프로스]", "light (weight)"),
    "G1656": ("긍휼, 자비", "[엘레오스]", "mercy"),
    "G1680": ("소망, 희망", "[엘피스]", "hope"),
    "G1682": ("엘로이 (나의 하나님)", "[엘로이]", "Eloi (my God)"),
    "G1694": ("임마누엘", "[엠마누엘]", "Immanuel"),
    "G1722": ("~안에, ~에서, ~로", "[엔]", "in, on, by"),
    "G1746": ("옷 입다", "[엔뒤오]", "clothe, put on"),
    "G1785": ("계명", "[엔톨레]", "commandment"),
    "G1831": ("나가다, 나오다", "[엑세르코마이]", "go out, come out"),
    "G1849": ("권세, 권위", "[엑수시아]", "authority, power"),
    "G1909": ("~위에, ~에, ~에 대하여", "[에피]", "on, upon, over"),
    "G2041": ("일, 행위, 사역", "[에르곤]", "work, deed"),
    "G2064": ("오다, 가다", "[에르코마이]", "come, go"),
    "G2068": ("먹다", "[에스티오]", "eat"),
    "G2097": ("복음을 전하다", "[유앙겔리조]", "preach the gospel"),
    "G2098": ("복음", "[유앙겔리온]", "gospel"),
    "G2147": ("찾다, 발견하다", "[휴리스코]", "find"),
    "G2181": ("에베소", "[에페소스]", "Ephesus"),
    "G2192": ("가지다, 소유하다", "[에코]", "have, hold"),
    "G2193": ("~까지, ~하는 동안", "[헤오스]", "until, as far as"),
    "G2198": ("살다", "[자오]", "live"),
    "G2199": ("세베대", "[제베다이오스]", "Zebedee"),
    "G2212": ("찾다, 구하다", "[제테오]", "seek"),
    "G2222": ("생명", "[조에]", "life"),
    "G2228": ("또는, ~보다", "[에]", "or, than"),
    "G2241": ("엘리 (나의 하나님)", "[엘리]", "Eli (my God)"),
    "G2243": ("엘리야", "[엘리아스]", "Elijah"),
    "G2249": ("우리", "[헤메이스]", "we"),
    "G2250": ("날, 낮", "[헤메라]", "day"),
    "G2257": ("우리의", "[헤몬]", "our, of us"),
    "G2258": ("~이었다, 계셨다", "[엔]", "was, were"),
    "G2264": ("헤롯", "[헤로데스]", "Herod"),
    "G2268": ("이사야", "[헤사이아스]", "Isaiah"),
    "G2281": ("바다", "[탈라싸]", "sea"),
    "G2288": ("죽음, 사망", "[타나토스]", "death"),
    "G2307": ("뜻, 의지", "[텔레마]", "will"),
    "G2309": ("원하다, 뜻하다", "[텔로]", "will, wish, desire"),
    "G2316": ("하나님", "[테오스]", "God"),
    "G2323": ("고치다, 치유하다", "[테라퓨오]", "heal, cure"),
    "G2362": ("보좌", "[트로노스]", "throne"),
    "G2384": ("야곱", "[야코브]", "Jacob"),
    "G2385": ("야고보", "[야코보스]", "James"),
    "G2400": ("보라", "[이두]", "behold, look"),
    "G2419": ("예루살렘", "[예루살렘]", "Jerusalem"),
    "G2424": ("예수", "[이에수스]", "Jesus"),
    "G2443": ("~하기 위하여", "[히나]", "in order that"),
    "G2453": ("유대인, 유대의", "[유다이오스]", "Jew, Jewish"),
    "G2474": ("이스라엘", "[이스라엘]", "Israel"),
    "G2491": ("요한", "[요안네스]", "John"),
    "G2531": ("~와 같이, ~대로", "[카토스]", "just as"),
    "G2532": ("그리고, 또한, ~도", "[카이]", "and, also, even"),
    "G2564": ("부르다, 칭하다", "[칼레오]", "call"),
    "G2588": ("마음", "[카르디아]", "heart"),
    "G2596": ("~에 따라, ~을 대적하여", "[카타]", "according to, against"),
    "G2882": ("고린도", "[코린토스]", "Corinth"),
    "G2889": ("세상, 우주", "[코스모스]", "world"),
    "G2919": ("심판하다, 판단하다", "[크리노]", "judge"),
    "G2962": ("주, 주님", "[퀴리오스]", "Lord"),
    "G2980": ("말하다", "[랄레오]", "speak"),
    "G2983": ("받다, 취하다", "[람바노]", "take, receive"),
    "G2992": ("백성", "[라오스]", "people"),
    "G3004": ("말하다, 이르다", "[레고]", "say, speak"),
    "G3056": ("말씀, 로고스", "[로고스]", "Word, Logos"),
    "G3101": ("제자", "[마테테스]", "disciple"),
    "G3173": ("큰, 위대한", "[메가스]", "great, large"),
    "G3303": ("한편으로는, 참으로", "[멘]", "indeed, on the one hand"),
    "G3306": ("거하다, 머물다", "[메노]", "remain, abide"),
    "G3326": ("~와 함께, ~후에", "[메타]", "with, after"),
    "G3361": ("아니다, ~하지 말라", "[메]", "not"),
    "G3475": ("모세", "[모세스]", "Moses"),
    "G3551": ("율법", "[노모스]", "law"),
    "G3568": ("지금, 이제", "[뉜]", "now"),
    "G3588": ("그 (정관사)", "[호/헤/토]", "the"),
    "G3686": ("이름", "[오노마]", "name"),
    "G3708": ("보다", "[호라오]", "see"),
    "G3739": ("~하는 자, 그것 (관계대명사)", "[호스]", "who, which, that"),
    "G3754": ("~라는 것, 왜냐하면", "[호티]", "that, because"),
    "G3756": ("아니다, ~않다", "[우]", "no, not"),
    "G3767": ("그러므로, 이에", "[운]", "therefore, then"),
    "G3772": ("하늘, 천국", "[우라노스]", "heaven, sky"),
    "G3778": ("이, 이것, 이 사람", "[후토스]", "this"),
    "G3793": ("무리", "[오클로스]", "crowd, multitude"),
    "G3844": ("~곁에, ~로부터", "[파라]", "beside, from"),
    "G3956": ("모든, 온", "[파스]", "all, every"),
    "G3962": ("아버지, 조상", "[파테르]", "father"),
    "G3972": ("바울", "[파울로스]", "Paul"),
    "G4012": ("~에 대하여, ~주위에", "[페리]", "about, concerning"),
    "G4074": ("베드로", "[페트로스]", "Peter"),
    "G4100": ("믿다", "[피스튜오]", "believe"),
    "G4102": ("믿음", "[피스티스]", "faith"),
    "G4151": ("성령, 영, 바람", "[프뉴마]", "Spirit, spirit"),
    "G4160": ("행하다, 만들다", "[포이에오]", "do, make"),
    "G4172": ("성, 도시", "[폴리스]", "city"),
    "G4183": ("많은", "[폴뤼스]", "much, many"),
    "G4198": ("가다, 행하다", "[포류오마이]", "go, travel"),
    "G4314": ("~와 함께, ~에게로, ~을 향하여", "[프로스]", "to, toward, with"),
    "G4396": ("선지자", "[프로페테스]", "prophet"),
    "G4413": ("첫째, 처음", "[프로토스]", "first"),
    "G4561": ("육체, 살", "[사르크스]", "flesh"),
    "G4716": ("십자가", "[스타우로스]", "cross"),
    "G4771": ("너, 당신", "[쉬]", "you"),
    "G4862": ("~와 함께", "[쉰]", "with, together with"),
    "G4982": ("구원하다, 건지다", "[소조]", "save"),
    "G4983": ("몸", "[소마]", "body"),
    "G4991": ("구원", "[소테리아]", "salvation"),
    "G5043": ("자녀, 아이", "[테크논]", "child"),
    "G5087": ("두다, 놓다, 세우다", "[티테미]", "put, place"),
    "G5100": ("어떤 사람, 어떤 것", "[티스]", "someone, certain"),
    "G5101": ("누구, 무엇, 왜", "[티스]", "who?, what?, why?"),
    "G5207": ("아들, 자손", "[휘오스]", "son"),
    "G5228": ("~을 위하여, ~위에", "[휘페르]", "for, on behalf of"),
    "G5259": ("~에 의하여, ~아래에", "[휘포]", "by, under"),
    "G5330": ("바리새인", "[파리사이오스]", "Pharisee"),
    "G5457": ("빛", "[포스]", "light"),
    "G5485": ("은혜", "[카리스]", "grace"),
    "G5495": ("손", "[케이르]", "hand"),
    "G5547": ("그리스도, 메시아", "[크리스토스]", "Christ"),
    "G5590": ("영혼, 목숨", "[프쉬케]", "soul, life"),
    "G5613": ("~처럼, ~같이, ~할 때", "[호스]", "as, like, when"),

    # --- 히브리어 고빈도 핵심어 & 주요 인명·지명 ---
    "H1": ("아버지, 조상", "[아브]", "father"),
    "H85": ("아브라함", "[아브라함]", "Abraham"),
    "H120": ("사람, 아담", "[아담]", "man, Adam"),
    "H136": ("주, 주님 (아도나이)", "[아도나이]", "Lord"),
    "H251": ("형제", "[아흐]", "brother"),
    "H376": ("사람, 남자, 남편", "[이쉬]", "man"),
    "H410": ("하나님, 전능자 (엘)", "[엘]", "God"),
    "H413": ("~에게, ~로, ~을 향하여", "[엘]", "to, toward"),
    "H428": ("이것들, 이 사람들", "[엘레]", "these"),
    "H430": ("하나님 (엘로힘)", "[엘로힘]", "God"),
    "H518": ("만일 ~하면", "[임]", "if"),
    "H559": ("말하다, 이르다", "[아마르]", "say"),
    "H776": ("땅, 세상", "[에레츠]", "earth, land"),
    "H802": ("여자, 아내", "[이샤]", "woman, wife"),
    "H834": ("~하는, ~바 (관계사)", "[아셰르]", "who, which, that"),
    "H853": ("~을/를 (목적격 표지)", "[에트]", "(direct object marker)"),
    "H854": ("~와 함께", "[에트]", "with"),
    "H935": ("오다, 들어가다", "[보]", "come, enter"),
    "H1004": ("집, 성전, 가문", "[바이트]", "house"),
    "H1121": ("아들, 자손", "[벤]", "son"),
    "H1254": ("창조하다", "[바라]", "create"),
    "H1285": ("언약", "[베리트]", "covenant"),
    "H1288": ("축복하다, 송축하다", "[바라크]", "bless"),
    "H1471": ("나라, 민족, 이방", "[고이]", "nation"),
    "H1696": ("말씀하다, 말하다", "[다바르]", "speak"),
    "H1697": ("말씀, 일, 사건", "[다바르]", "word, matter"),
    "H1732": ("다윗", "[다비드]", "David"),
    "H1870": ("길, 행위", "[데레크]", "way, road"),
    "H1931": ("그, 그것", "[후]", "he, it"),
    "H1961": ("되다, 있다, 임하다", "[하야]", "be, become"),
    "H1980": ("걷다, 가다, 행하다", "[할라크]", "walk, go"),
    "H2009": ("보라", "[힌네]", "behold"),
    "H2088": ("이, 이것", "[제]", "this"),
    "H2416": ("생명, 살아있는", "[하이]", "living, life"),
    "H2617": ("인자하심, 은혜 (헤세드)", "[헤세드]", "steadfast love, mercy"),
    "H2896": ("선한, 좋은", "[토브]", "good"),
    "H3027": ("손, 권능", "[야드]", "hand"),
    "H3045": ("알다", "[야다]", "know"),
    "H3063": ("유다", "[예후다]", "Judah"),
    "H3068": ("여호와 (주)", "[야훼]", "LORD (YHWH)"),
    "H3100": ("요엘", "[요엘]", "Joel"),
    "H3117": ("날, 낮", "[욤]", "day"),
    "H3290": ("야곱", "[야아코브]", "Jacob"),
    "H3318": ("나가다, 나오다", "[야차]", "go out"),
    "H3389": ("예루살렘", "[예루샬라임]", "Jerusalem"),
    "H3427": ("거주하다, 앉다", "[야샤브]", "dwell, sit"),
    "H3478": ("이스라엘", "[이스라엘]", "Israel"),
    "H3541": ("이같이, 여기에", "[코]", "thus, here"),
    "H3588": ("왜냐하면, 참으로, ~때에", "[키]", "for, because, that"),
    "H3605": ("모든, 온, 전부", "[콜]", "all, every"),
    "H3808": ("아니다, ~않다", "[로]", "not"),
    "H3820": ("마음", "[레브]", "heart"),
    "H3947": ("취하다, 받다", "[라카흐]", "take"),
    "H4325": ("물", "[마임]", "water"),
    "H4428": ("왕", "[멜레크]", "king"),
    "H4480": ("~로부터, ~에서", "[민]", "from"),
    "H4714": ("애굽 (이집트)", "[미츠라임]", "Egypt"),
    "H4872": ("모세", "[모셰]", "Moses"),
    "H5315": ("영혼, 생명 (네페쉬)", "[네페쉬]", "soul, life"),
    "H5414": ("주다, 두다", "[나탄]", "give"),
    "H5650": ("종", "[에베드]", "servant"),
    "H5869": ("눈, 샘", "[아인]", "eye, spring"),
    "H5921": ("~위에, ~에 대하여", "[알]", "upon, over, against"),
    "H5971": ("백성", "[암]", "people"),
    "H6213": ("행하다, 만들다", "[아사]", "do, make"),
    "H6440": ("얼굴, 앞", "[파님]", "face, before"),
    "H6602": ("브두엘", "[페투엘]", "Pethuel"),
    "H6944": ("거룩, 성소", "[코데쉬]", "holiness"),
    "H6965": ("일어나다, 서다", "[쿰]", "arise, stand"),
    "H7121": ("부르다, 외치다", "[카라]", "call, proclaim"),
    "H7200": ("보다", "[라아]", "see"),
    "H7225": ("태초, 처음", "[레쉬트]", "beginning"),
    "H7307": ("영, 성령, 바람 (루아흐)", "[루아흐]", "Spirit, wind"),
    "H7725": ("돌아오다, 회개하다", "[슈브]", "return, turn back"),
    "H7965": ("평강, 샬롬", "[샬롬]", "peace"),
    "H7971": ("보내다", "[샬라흐]", "send"),
    "H8034": ("이름", "[솀]", "name"),
    "H8064": ("하늘", "[샤마임]", "heaven, sky"),
    "H8085": ("듣다, 순종하다", "[샤마]", "hear, obey"),
    "H8104": ("지키다, 보호하다", "[샤마르]", "keep, guard"),
    "H8451": ("율법, 토라", "[토라]", "law, Torah"),
}

# =====================================================================
# 2. 파싱 오류(쓰레기 영어) & 기계 직역 오역 패턴 감지기
# =====================================================================
BAD_ENG_PATTERNS = [
    r"^\s*(properly|figuratively|literally|adverbially|impersonally|actively|objectively|subjectively|by analogy|in general|especially|specially)\s*$",
    r"^\s*(from|compare|akin to|equivalent to|causative of|alternate for|same as|variation of|corresponding to|probably|apparently|used only|middle voice|feminine of|neuter of|plural of|of uncertain|of chaldean|of hebrew|a primary|particle of|conditional particle|preposition of)\b",
    r"\b[gh]\d{2,5}\b",
    r"^\s*or\s+into\s*$",
    r"^\s*원어 단어\s*$",
]
BAD_ENG_RE = [re.compile(p, re.I) for p in BAD_ENG_PATTERNS]

BAD_KOR_SUBSTRINGS = [
    "제대로", "싱크대", "수요일", "변환기", "키덜트", "맙소사", "입자", "베이스",
    "의류에 투자", "둥근 기둥", "바인더", "멋진 종류의 뱀", "태평양", "입력하다",
    "1547년과", "오일프레스", "뭔가 말했다", "비유해서", "사역 동사", "점찍",
    "점을 찍다", "봄이 되다", "과장된 감정", "원어 어휘", "불확실한 친화력",
    "불확실한 파생", "객관적으로", "적극적으로", "부사적으로", "자신에게 투자",
    "독주회", "노예 운전사", "아이이집투스", "그들은", "어쩌면", "아니면",
]
BAD_KOR_RE = re.compile(r"[gh]\d{2,5}|[\"\)\(\n]|or\s|^\.\.\.까지$", re.I)


def has_korean(s: str) -> bool:
    return bool(s and re.search(r"[가-힣]", s))


def is_bad_eng(s: str) -> bool:
    if not s or not s.strip():
        return True
    s_clean = s.strip()
    if len(s_clean) <= 1 or s_clean.startswith('"') or s_clean.endswith(")"):
        return True
    return any(r.search(s_clean) for r in BAD_ENG_RE)


def is_bad_korean(s: str) -> bool:
    if not has_korean(s):
        return True
    if BAD_KOR_RE.search(s):
        return True
    if any(bad in s for bad in BAD_KOR_SUBSTRINGS):
        return True
    # 한글 안에 영어 단어가 3글자 이상 섞여 있으면 재번역 대상
    if re.search(r"[A-Za-z]{3,}", s):
        return True
    return False


def extract_clean_eng(entry: dict, src_entry: dict | None) -> str:
    """잘린 eng 대신 strongs_korean.json의 [주요 번역](usage) / [원어 의미]에서 진짜 핵심 영어 뜻을 복구"""
    usage = (entry.get("usage") or "").strip()
    desc = (src_entry or {}).get("desc") or ""

    if not usage and "[주요 번역]" in desc:
        usage = desc.split("[주요 번역]", 1)[1].strip()

    # usage 정제: KJV 특수 기호(+, X, --, 괄호, Strong's 코드) 제거
    def clean_usage(u: str) -> str:
        u = re.sub(r"\([^)]*\)", "", u)
        u = re.sub(r"\b[GH]\d{1,5}\b", "", u, flags=re.I)
        u = re.sub(r"[+\-\*\"']", " ", u)
        u = re.sub(r"\bX\b", "", u)
        u = re.sub(r"\s+", " ", u).strip(" ,;.:")
        parts = [p.strip() for p in u.split(",") if p.strip() and len(p.strip()) > 1]
        return ", ".join(parts[:3])

    eng = (entry.get("eng") or (src_entry or {}).get("rawEng") or "").strip()
    eng = re.sub(r'["\'()]', "", eng).replace("\n", " ").strip()

    if is_bad_eng(eng):
        # 1순위: usage에서 추출
        cleaned_u = clean_usage(usage)
        if cleaned_u and not is_bad_eng(cleaned_u):
            return cleaned_u
        # 2순위: desc의 [원어 의미]에서 i.e. 뒤 핵심어 추출
        if "[원어 의미]" in desc:
            m_part = desc.split("[원어 의미]", 1)[1].split("[주요 번역]", 1)[0]
            ie_m = re.search(r"i\.e\.[^,;]*?([a-zA-Z][a-zA-Z\s\-]{2,30})", m_part)
            if ie_m:
                cand = ie_m.group(1).strip()
                if not is_bad_eng(cand):
                    return cand
    else:
        # eng가 너무 생소한 고어(traducer, nuptials, senility 등)면 usage 첫 단어와 병기
        cleaned_u = clean_usage(usage)
        if cleaned_u and eng.lower() not in cleaned_u.lower() and len(eng.split()) == 1:
            first_u = cleaned_u.split(",")[0].strip()
            if first_u and len(first_u) >= 2 and not is_bad_eng(first_u):
                return first_u
    return eng


# =====================================================================
# 3. 헬라어 / 히브리어 원어 → 한글 발음 자동 생성기 (음절 조합)
# =====================================================================
CHO_LIST = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"]
JUNG_LIST = ["ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ", "ㅙ", "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ"]
JONG_LIST = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"]


def compose_hangul(cho: str, jung: str, jong: str = "") -> str:
    try:
        return chr(0xAC00 + (CHO_LIST.index(cho) * 21 + JUNG_LIST.index(jung)) * 28 + JONG_LIST.index(jong))
    except ValueError:
        return ""


def greek_to_korean_pron(word: str) -> str:
    if not word:
        return ""
    # 첫 단어만 (구문이면 공백별 처리)
    parts = [p for p in re.split(r"[\s\-]+", word.strip()) if p]
    out_words = []

    diphthongs = {
        "αι": "ㅔ", "ει": "ㅔㅣ", "οι": "ㅗㅣ", "υι": "ㅟ",
        "αυ": "ㅏㅜ", "ευ": "ㅔㅜ", "ηυ": "ㅔㅜ", "ου": "ㅜ"
    }
    vowels = {"α": "ㅏ", "ε": "ㅔ", "η": "ㅔ", "ι": "ㅣ", "ο": "ㅗ", "υ": "ㅟ", "ω": "ㅗ"}
    cons = {
        "β": "ㅂ", "γ": "ㄱ", "δ": "ㄷ", "ζ": "ㅈ", "θ": "ㅌ", "κ": "ㅋ",
        "λ": "ㄹ", "μ": "ㅁ", "ν": "ㄴ", "π": "ㅍ", "ρ": "ㄹ", "σ": "ㅅ",
        "ς": "ㅅ", "τ": "ㅌ", "φ": "ㅍ", "χ": "ㅋ"
    }

    for part in parts:
        # NFD 분해로 기식음(rough breathing \u0314) 감지 후 악센트 제거
        nfd = unicodedata.normalize("NFD", part.lower())
        has_rough = False
        base_chars = []
        for idx, ch in enumerate(nfd):
            if ch == "\u0314" and len(base_chars) <= 2:
                has_rough = True
            elif unicodedata.category(ch) != "Mn" and ("α" <= ch <= "ω" or ch == "ς"):
                base_chars.append(ch)
        s = "".join(base_chars)
        if not s:
            continue

        # 토큰화: (초성/자음, 모음) 스트림
        tokens = []
        if has_rough and s[0] in vowels:
            tokens.append(("C", "ㅎ"))

        i = 0
        while i < len(s):
            two = s[i:i+2]
            if two in ("γγ", "γκ", "γχ"):
                tokens.append(("C", "ㅇ_JONG"))
                tokens.append(("C", "ㄱ" if two[1] == "γ" else "ㅋ"))
                i += 2
            elif two == "γξ":
                tokens.append(("C", "ㅇ_JONG"))
                tokens.append(("C", "ㅋ"))
                tokens.append(("C", "ㅅ"))
                i += 2
            elif two in diphthongs:
                for v in diphthongs[two]:
                    tokens.append(("V", v))
                i += 2
            elif s[i] == "ξ":
                tokens.append(("C", "ㅋ"))
                tokens.append(("C", "ㅅ"))
                i += 1
            elif s[i] == "ψ":
                tokens.append(("C", "ㅍ"))
                tokens.append(("C", "ㅅ"))
                i += 1
            elif s[i] in vowels:
                tokens.append(("V", vowels[s[i]]))
                i += 1
            elif s[i] in cons:
                tokens.append(("C", cons[s[i]]))
                i += 1
            else:
                i += 1

        # 한글 음절 조립
        syllables = []
        t_idx = 0
        while t_idx < len(tokens):
            kind, val = tokens[t_idx]
            if kind == "C" and val == "ㅇ_JONG":
                if syllables and (ord(syllables[-1]) - 0xAC00) % 28 == 0:
                    syllables[-1] = chr(ord(syllables[-1]) + JONG_LIST.index("ㅇ"))
                t_idx += 1
                continue

            if kind == "C":
                # 다음 토큰이 모음이면 결합
                if t_idx + 1 < len(tokens) and tokens[t_idx + 1][0] == "V":
                    cho = val
                    jung = tokens[t_idx + 1][1]
                    t_idx += 2
                    # 받침 처리 (ㄴ, ㅁ, ㄹ이 자음 앞이나 어말에 올 때)
                    jong = ""
                    if (
                        t_idx < len(tokens)
                        and tokens[t_idx][0] == "C"
                        and tokens[t_idx][1] in ("ㄴ", "ㅁ", "ㄹ")
                        and (t_idx + 1 == len(tokens) or tokens[t_idx + 1][0] == "C")
                    ):
                        jong = tokens[t_idx][1]
                        t_idx += 1
                    syllables.append(compose_hangul(cho, jung, jong))
                else:
                    # 단독 자음: ㄴ/ㅁ/ㄹ이고 앞 음절에 받침 없으면 받침으로, 아니면 'ㅡ' 붙임
                    if val in ("ㄴ", "ㅁ", "ㄹ") and syllables and (ord(syllables[-1]) - 0xAC00) % 28 == 0:
                        syllables[-1] = chr(ord(syllables[-1]) + JONG_LIST.index(val))
                    else:
                        syllables.append(compose_hangul(val, "ㅡ"))
                    t_idx += 1
            else:
                # 모음 단독 시작
                jung = val
                t_idx += 1
                jong = ""
                if (
                    t_idx < len(tokens)
                    and tokens[t_idx][0] == "C"
                    and tokens[t_idx][1] in ("ㄴ", "ㅁ", "ㄹ")
                    and (t_idx + 1 == len(tokens) or tokens[t_idx + 1][0] == "C")
                ):
                    jong = tokens[t_idx][1]
                    t_idx += 1
                syllables.append(compose_hangul("ㅇ", jung, jong))

        if syllables:
            out_words.append("".join(syllables))

    return f"[{' '.join(out_words)}]" if out_words else ""


def hebrew_to_korean_pron(word: str) -> str:
    if not word:
        return ""
    # 칸틸레이션(악센트) 제거
    clean = re.sub(r"[\u0591-\u05AF\u05BD\u05BF\u05C0\u05C3]", "", word.strip())
    parts = [p for p in re.split(r"[\s\u05BE\-]+", clean) if p]

    heb_cons = {
        "א": "ㅇ", "ב": "ㅂ", "ג": "ㄱ", "ד": "ㄷ", "ה": "ㅎ", "ו": "ㅂ",
        "ז": "ㅈ", "ח": "ㅎ", "ט": "ㅌ", "י": "ㅇ", "כ": "ㅋ", "ך": "ㅋ",
        "ל": "ㄹ", "מ": "ㅁ", "ם": "ㅁ", "נ": "ㄴ", "ן": "ㄴ", "ס": "ㅅ",
        "ע": "ㅇ", "פ": "ㅍ", "ף": "ㅍ", "צ": "ㅊ", "ץ": "ㅊ", "ק": "ㅋ",
        "ר": "ㄹ", "ש": "ㅅ", "ת": "ㅌ"
    }
    heb_vowels = {
        "\u05B8": "ㅏ", "\u05B7": "ㅏ", "\u05B2": "ㅏ",  # Qamats, Patah, Hataf-Patah
        "\u05B5": "ㅔ", "\u05B6": "ㅔ", "\u05B1": "ㅔ",  # Tsere, Segol, Hataf-Segol
        "\u05B4": "ㅣ",                                  # Hiriq
        "\u05B9": "ㅗ", "\u05BA": "ㅗ", "\u05B3": "ㅗ",  # Holam, Hataf-Qamats
        "\u05BB": "ㅜ",                                  # Qubuts
    }

    out_words = []
    for part in parts:
        # 문자별 (자음, 모음, 다게쉬/쉐바 여부) 파싱
        units = []
        for ch in part:
            if ch in heb_cons:
                units.append({"c": ch, "v": None, "dagesh": False, "sheva": False})
            elif ch == "\u05BC" and units:
                units[-1]["dagesh"] = True
            elif ch == "\u05B0" and units:
                units[-1]["sheva"] = True
            elif ch in heb_vowels and units:
                units[-1]["v"] = heb_vowels[ch]

        syllables = []
        u_idx = 0
        while u_idx < len(units):
            u = units[u_idx]
            c_char = u["c"]
            v = u["v"]

            # 바브 모음자(וּ=우, וֹ=오)
            if c_char == "ו" and u["dagesh"] and v is None:
                v = "ㅜ"
                cho = "ㅇ"
            elif c_char == "ו" and v == "ㅗ":
                cho = "ㅇ"
            elif c_char == "י" and v is None and u_idx > 0 and units[u_idx - 1]["v"] in ("ㅣ", "ㅔ"):
                # 모음 장음화 요드 스킵
                u_idx += 1
                continue
            elif c_char == "ה" and v is None and u_idx == len(units) - 1:
                # 어말 묵음 헤 스킵
                u_idx += 1
                continue
            elif c_char == "א" and v is None and u_idx == len(units) - 1:
                u_idx += 1
                continue
            else:
                cho = heb_cons[c_char]

            # 요드(י) + 모음 -> 야/예/요/유
            if c_char == "י" and v in ("ㅏ", "ㅔ", "ㅗ", "ㅜ"):
                v = {"ㅏ": "ㅑ", "ㅔ": "ㅖ", "ㅗ": "ㅛ", "ㅜ": "ㅠ"}[v]

            if v:
                syllables.append(compose_hangul(cho, v))
            elif u["sheva"] and u_idx == 0:
                syllables.append(compose_hangul(cho, "ㅔ"))
            else:
                # 모음 없는 자음 -> 앞 음절 받침으로 합치거나 'ㅡ' 붙임
                jong_map = {"ㄴ": "ㄴ", "ㅁ": "ㅁ", "ㄹ": "ㄹ", "ㅂ": "ㅂ", "ㄱ": "ㄱ", "ㄷ": "ㄷ", "ㅋ": "ㄱ", "ㅌ": "ㄷ"}
                if syllables and cho in jong_map and (ord(syllables[-1]) - 0xAC00) % 28 == 0:
                    syllables[-1] = chr(ord(syllables[-1]) + JONG_LIST.index(jong_map[cho]))
                elif cho != "ㅇ":
                    syllables.append(compose_hangul(cho, "ㅡ"))
            u_idx += 1

        if syllables:
            out_words.append("".join(syllables))

    return f"[{' '.join(out_words)}]" if out_words else ""


def auto_pronunciation(strongs_id: str, original: str) -> str:
    if not original:
        return ""
    if strongs_id.startswith("H"):
        return hebrew_to_korean_pron(original)
    return greek_to_korean_pron(original)


# =====================================================================
# 4. 어원(etym) 영문 정형구 한글화
# =====================================================================
ETYM_REPLACEMENTS = [
    (r"of Hebrew origin", "히브리어 유래"),
    (r"of Chaldee origin|of Chaldean origin", "아람어(갈대아어) 유래"),
    (r"of Latin origin", "라틴어 유래"),
    (r"of Egyptian origin", "애굽어 유래"),
    (r"of foreign origin|of foreign derivation", "외래어 유래"),
    (r"of uncertain derivation|of uncertain origin|of uncertain affinity|of obscure affinity", "어원 미상"),
    (r"a primary verb", "기본 동사"),
    (r"a primary root", "기본 어근"),
    (r"a primary noun", "기본 명사"),
    (r"a primary word", "기본 어휘"),
    (r"a primary preposition", "기본 전치사"),
    (r"a primary particle", "기본 불변화사"),
    (r"a primary numeral|a primary number", "기본 수사"),
    (r"middle voice of", "중간태 ·"),
    (r"middle voice", "중간태"),
    (r"from the same as", "동일 어근 유래:"),
    (r"from the base of", "어근 유래:"),
    (r"from a compound of", "합성어:"),
    (r"from a derivative of", "파생어:"),
    (r"neuter plural of", "중성 복수형 ·"),
    (r"neuter of", "중성형 ·"),
    (r"feminine of", "여성형 ·"),
    (r"adverb from", "부사형 ·"),
    (r"comparative of", "비교급 ·"),
    (r"superlative of", "최상급 ·"),
    (r"\(as a negative particle\)", "(부정 접두사)"),
    (r"\band\b", "및"),
]


def clean_etym(etym: str) -> str:
    if not etym:
        return ""
    res = etym.strip()
    for pat, repl in ETYM_REPLACEMENTS:
        res = re.sub(pat, repl, res, flags=re.I)
    return re.sub(r"\s+", " ", res).strip(" ;")


# =====================================================================
# 5. Google Translate 무료 안정 배치 번역기 (재시도 + 지수 백오프 + 체크포인트)
# =====================================================================
def translate_batch_google(texts: list[str], max_retries: int = 4) -> list[str]:
    """줄바꿈 구분 배치 번역 (1회 요청에 최대 25개, 실패 시 단건 폴백)"""
    if not texts:
        return []
    joined = "\n".join(t.replace("\n", " ").strip() for t in texts)
    url = (
        "https://translate.googleapis.com/translate_a/single"
        f"?client=gtx&sl=en&tl=ko&dt=t&q={urllib.parse.quote(joined)}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})

    for attempt in range(max_retries):
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            full_ko = "".join(chunk[0] for chunk in data[0] if chunk and chunk[0])
            lines = [ln.strip() for ln in full_ko.split("\n")]
            if len(lines) == len(texts):
                return lines
            # 줄 수가 어긋나면 안전하게 단건 재시도
            break
        except Exception:
            time.sleep(1.2 * (2 ** attempt))

    # 단건 안전 폴백
    out = []
    for t in texts:
        u_one = (
            "https://translate.googleapis.com/translate_a/single"
            f"?client=gtx&sl=en&tl=ko&dt=t&q={urllib.parse.quote(t)}"
        )
        ko_one = ""
        for attempt in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(u_one, headers={"User-Agent": "Mozilla/5.0"}), timeout=10) as r:
                    d = json.loads(r.read().decode("utf-8"))
                ko_one = "".join(c[0] for c in d[0] if c and c[0]).strip()
                break
            except Exception:
                time.sleep(0.8 * (attempt + 1))
        out.append(ko_one or t)
        time.sleep(0.15)
    return out


# =====================================================================
# 6. 메인 실행 파이프라인
# =====================================================================
def main():
    if not MASTER_PATH.exists():
        print(f"[오류] 파일을 찾을 수 없습니다: {MASTER_PATH}")
        return

    print("1) 원본 파일 로드 및 백업 생성 중...")
    shutil.copy2(MASTER_PATH, MASTER_PATH.with_suffix(".json.bak"))
    master = json.loads(MASTER_PATH.read_text(encoding="utf-8"))
    source = json.loads(SOURCE_PATH.read_text(encoding="utf-8")) if SOURCE_PATH.exists() else {}

    cache = {}
    if CHECKPOINT_PATH.exists():
        try:
            cache = json.loads(CHECKPOINT_PATH.read_text(encoding="utf-8"))
        except Exception:
            cache = {}

    to_translate = []  # (key, clean_eng)
    fixed_curated = 0
    fixed_pron = 0

    print(f"2) 전체 {len(master):,}개 항목 정밀 진단 중...")
    for key, entry in master.items():
        s_id = key.strip().upper()
        src_entry = source.get(key) or source.get(s_id)
        orig = (entry.get("original") or "").strip()

        # 어원 한글화
        if entry.get("etym"):
            entry["etym"] = clean_etym(entry["etym"])

        # 최우선 신학·개역개정 표준 사전 적용
        if s_id in CURATED_OVERRIDES:
            kor_ov, pron_ov, eng_ov = CURATED_OVERRIDES[s_id]
            entry["korean"] = kor_ov
            entry["eng"] = eng_ov
            entry["pron"] = pron_ov or auto_pronunciation(s_id, orig)
            fixed_curated += 1
            continue

        # 발음 보강 (비어 있거나 영문이면 한글 발음 자동 생성)
        cur_pron = (entry.get("pron") or "").strip()
        if not cur_pron or not has_korean(cur_pron):
            gen_pron = auto_pronunciation(s_id, orig)
            if gen_pron:
                entry["pron"] = gen_pron
                fixed_pron += 1

        # 영문 뜻 복구 & 한글 번역 필요 여부 판단
        clean_eng = extract_clean_eng(entry, src_entry)
        entry["eng"] = clean_eng
        cur_kor = (entry.get("korean") or "").strip()

        if is_bad_korean(cur_kor):
            if clean_eng in cache and has_korean(cache[clean_eng]):
                entry["korean"] = cache[clean_eng]
            elif clean_eng:
                to_translate.append((key, clean_eng))

    print(f"   - 핵심 신학/개역개정 사전 적용: {fixed_curated:,}개")
    print(f"   - 한글 발음 자동 생성: {fixed_pron:,}개")
    print(f"   - 영문 누락/오역 재번역 대상: {len(to_translate):,}개")

    # 3) 배치 재번역 실행 (20개씩, 100개마다 체크포인트 저장)
    BATCH_SIZE = 20
    for idx in range(0, len(to_translate), BATCH_SIZE):
        batch = to_translate[idx : idx + BATCH_SIZE]
        eng_list = [eng for _, eng in batch]
        ko_list = translate_batch_google(eng_list)

        for (k, eng), ko in zip(batch, ko_list):
            ko_clean = re.sub(r'^[\"\'\s]+|[\"\'\s]+$', "", ko).strip()
            if has_korean(ko_clean):
                master[k]["korean"] = ko_clean
                cache[eng] = ko_clean

        done = min(idx + BATCH_SIZE, len(to_translate))
        if done % 100 == 0 or done == len(to_translate):
            CHECKPOINT_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")
            print(f"   [진행] {done:,} / {len(to_translate):,} ({done / max(1, len(to_translate)) * 100:.1f}%)")
        time.sleep(0.35)

    # 4) 최종 검증 및 양쪽 JSON 저장
    still_no_kor = [k for k, v in master.items() if not has_korean(v.get("korean", ""))]
    pron_filled = sum(1 for v in master.values() if has_korean(v.get("pron", "")))

    MASTER_PATH.write_text(json.dumps(master, ensure_ascii=False, indent=2), encoding="utf-8")

    # strongs_korean.json도 동기화 (원어 성경 화면에서 폴백으로 읽을 경우 대비)
    if source:
        shutil.copy2(SOURCE_PATH, SOURCE_PATH.with_suffix(".json.bak"))
        for k, v in master.items():
            if k in source:
                source[k]["korean"] = v["korean"]
                source[k]["pron"] = v["pron"]
                source[k]["rawEng"] = v["eng"]
        SOURCE_PATH.write_text(json.dumps(source, ensure_ascii=False, indent=2), encoding="utf-8")

    print("\n================ 정제 완료 리포트 ================")
    print(f"총 어휘 수          : {len(master):,}개")
    print(f"한글 발음 탑재율    : {pron_filled:,} / {len(master):,} ({pron_filled / len(master) * 100:.1f}%)")
    print(f"미번역 잔여 항목    : {len(still_no_kor):,}개")
    if still_no_kor[:10]:
        print(f"잔여 샘플           : {still_no_kor[:10]}")
    print("백업 파일(.json.bak)이 안전하게 생성되었습니다.")


if __name__ == "__main__":
    main()