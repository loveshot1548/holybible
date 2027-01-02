/* __BLOSSOM_TINYASR_WASM_SHIM_V3__ */
(function () {
  var g = typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : window);
  if (!g || !g.WebAssembly || g.__BLOSSOM_TINYASR_WASM_SHIM_V3__) return;
  g.__BLOSSOM_TINYASR_WASM_SHIM_V3__ = true;

  var WA = g.WebAssembly;
  var _origInst = WA.instantiate.bind(WA);
  var _OrigInstance = WA.Instance;

  function makeNowFn() {
    return (typeof g.performance !== 'undefined' && typeof g.performance.now === 'function')
      ? g.performance.now()
      : Date.now();
  }

  function fillMissingImports(mod, rawImports) {
    var base = (rawImports && typeof rawImports === 'object') ? Object.assign({}, rawImports) : {};
    if (typeof WA.Module !== 'function' || typeof WA.Module.imports !== 'function') {
      var env0 = (base.env && typeof base.env === 'object') ? Object.assign({}, base.env) : {};
      if (typeof env0.now !== 'function') env0.now = makeNowFn;
      base.env = env0;
      return base;
    }
    var reqs = [];
    try { reqs = WA.Module.imports(mod) || []; } catch (_) { reqs = []; }
    for (var i = 0; i < reqs.length; i++) {
      var it = reqs[i];
      var mName = it.module;
      var fName = it.name;
      var kind = it.kind;
      if (!base[mName] || typeof base[mName] !== 'object') {
        base[mName] = {};
      } else if (rawImports && base[mName] === rawImports[mName]) {
        base[mName] = Object.assign({}, rawImports[mName]);
      }
      var ns = base[mName];
      if (kind === 'function' && typeof ns[fName] !== 'function') {
        var low = String(fName || '').toLowerCase();
        if (low === 'now' || low.indexOf('now') !== -1 || low.indexOf('clock') !== -1 || low.indexOf('time') !== -1) {
          ns[fName] = makeNowFn;
        } else if (low === 'random' || low.indexOf('rand') !== -1) {
          ns[fName] = function () { return Math.random(); };
        } else if (low === 'abort' || low === 'exit' || low === 'proc_exit') {
          ns[fName] = function (c) { try { console.warn('[TinyASR Shim v3] wasm ' + fName + ':', c); } catch (_) {} };
        } else {
          ns[fName] = function () { return 0; };
        }
      } else if (kind === 'memory' && !(ns[fName] instanceof WA.Memory)) {
        ns[fName] = new WA.Memory({ initial: 256, maximum: 4096 });
      }
    }
    return base;
  }

  function createArenaAllocator(mem) {
    // memory.grow()로 별도 페이지를 확보해 WASM 내부 힙과 절대 충돌하지 않는 16바이트 정렬 아레나 할당기
    var cursor = 0;
    var limit = 0;
    var freeList = [];

    function growArena(minBytes) {
      var pages = Math.max(16, Math.ceil((minBytes + 65536) / 65536)); // 최소 1MB 단위
      var prevPages = mem.grow(pages);
      cursor = prevPages * 65536;
      limit = (prevPages + pages) * 65536;
    }

    function arenaMalloc(size) {
      var n = Math.max(16, ((Number(size) || 16) + 15) & ~15);
      // 재사용 가능한 free 블록 검색 (best-fit)
      var bestIdx = -1;
      for (var i = 0; i < freeList.length; i++) {
        if (freeList[i].size >= n && (bestIdx === -1 || freeList[i].size < freeList[bestIdx].size)) {
          bestIdx = i;
        }
      }
      if (bestIdx !== -1) {
        var blk = freeList.splice(bestIdx, 1)[0];
        return blk.ptr;
      }
      if (cursor + n + 16 > limit) {
        growArena(n + 16);
      }
      var ptr = cursor + 16;
      try {
        new DataView(mem.buffer).setUint32(cursor, n, true);
      } catch (_) {}
      cursor += n + 16;
      return ptr;
    }

    function arenaFree(ptr) {
      var p = Number(ptr) || 0;
      if (p < 16) return;
      try {
        var sz = new DataView(mem.buffer).getUint32(p - 16, true);
        if (sz >= 16 && sz < 256 * 1024 * 1024) {
          freeList.push({ ptr: p, size: sz });
          if (freeList.length > 256) freeList.shift();
        }
      } catch (_) {}
    }

    return { malloc: arenaMalloc, free: arenaFree };
  }

  function wrapInstanceWithExports(instance, usedImports) {
    if (!instance || !instance.exports) return instance;
    var rawExp = instance.exports;
    var keys = Object.keys(rawExp);
    try {
      console.log('[TinyASR Shim v3] WASM exports (' + keys.length + '):', keys.join(', '));
    } catch (_) {}

    var hasMalloc = typeof rawExp.malloc === 'function' || typeof rawExp._malloc === 'function';
    if (hasMalloc && typeof rawExp.malloc === 'function' && typeof rawExp._malloc === 'function') {
      return instance;
    }

    var patched = Object.create(null);
    for (var i = 0; i < keys.length; i++) {
      patched[keys[i]] = rawExp[keys[i]];
    }

    // 1) 별칭 할당자 탐색
    var mallocAliases = [
      'malloc', '_malloc', 'alloc', '_alloc', 'allocate', '_allocate',
      'wasm_malloc', '__wbindgen_malloc', 'tinyasr_malloc', 'tinyasr_alloc',
      'asr_malloc', 'asr_alloc', 'create_buffer', 'stackAlloc', '_stackAlloc'
    ];
    var freeAliases = [
      'free', '_free', 'dealloc', '_dealloc', 'deallocate', '_deallocate',
      'wasm_free', '__wbindgen_free', 'tinyasr_free', 'asr_free', 'destroy_buffer'
    ];

    var foundMalloc = null;
    for (var a = 0; a < mallocAliases.length; a++) {
      if (typeof rawExp[mallocAliases[a]] === 'function') {
        foundMalloc = rawExp[mallocAliases[a]];
        break;
      }
    }
    if (!foundMalloc && typeof rawExp.calloc === 'function') {
      foundMalloc = function (n) { return rawExp.calloc(1, n); };
    }
    if (!foundMalloc && typeof rawExp._calloc === 'function') {
      foundMalloc = function (n) { return rawExp._calloc(1, n); };
    }
    if (!foundMalloc && typeof rawExp.realloc === 'function') {
      foundMalloc = function (n) { return rawExp.realloc(0, n); };
    }
    if (!foundMalloc && typeof rawExp.cabi_realloc === 'function') {
      foundMalloc = function (n) { return rawExp.cabi_realloc(0, 0, 16, n); };
    }

    var foundFree = null;
    for (var f = 0; f < freeAliases.length; f++) {
      if (typeof rawExp[freeAliases[f]] === 'function') {
        foundFree = rawExp[freeAliases[f]];
        break;
      }
    }

    // 2) WASM 내부에 노출된 할당자가 전혀 없으면 memory.grow() 기반 안전 격리 아레나 제공
    var mem = rawExp.memory || (usedImports && usedImports.env && usedImports.env.memory) || null;
    if (!mem) {
      for (var k = 0; k < keys.length; k++) {
        if (rawExp[keys[k]] instanceof WA.Memory) { mem = rawExp[keys[k]]; break; }
      }
    }
    if (!foundMalloc && mem instanceof WA.Memory) {
      var arena = createArenaAllocator(mem);
      foundMalloc = arena.malloc;
      if (!foundFree) foundFree = arena.free;
      try { console.warn('[TinyASR Shim v3] malloc 미노출 -> memory.grow() 안전 아레나 자동 연결'); } catch (_) {}
    }

    if (foundMalloc) {
      if (typeof patched.malloc !== 'function') patched.malloc = foundMalloc;
      if (typeof patched._malloc !== 'function') patched._malloc = foundMalloc;
    }
    if (foundFree) {
      if (typeof patched.free !== 'function') patched.free = foundFree;
      if (typeof patched._free !== 'function') patched._free = foundFree;
    } else {
      if (typeof patched.free !== 'function') patched.free = function () {};
      if (typeof patched._free !== 'function') patched._free = function () {};
    }
    if (mem && !patched.memory) patched.memory = mem;

    return new Proxy(instance, {
      get: function (target, prop, receiver) {
        if (prop === 'exports') return patched;
        var val = Reflect.get(target, prop, target);
        return typeof val === 'function' ? val.bind(target) : val;
      }
    });
  }

  WA.instantiate = function (source, importObject) {
    if (source instanceof WA.Module) {
      var imp1 = fillMissingImports(source, importObject);
      return _origInst(source, imp1).then(function (inst) {
        return wrapInstanceWithExports(inst, imp1);
      });
    }
    return WA.compile(source).then(function (mod) {
      var imp2 = fillMissingImports(mod, importObject);
      return _origInst(mod, imp2).then(function (inst) {
        return { module: mod, instance: wrapInstanceWithExports(inst, imp2) };
      });
    });
  };

  if (typeof WA.instantiateStreaming === 'function') {
    WA.instantiateStreaming = function (sourcePromise, importObject) {
      return Promise.resolve(sourcePromise)
        .then(function (resp) { return resp.arrayBuffer(); })
        .then(function (buf) { return WA.instantiate(buf, importObject); });
    };
  }

  try {
    WA.Instance = function PatchedWasmInstance(mod, importObject) {
      var imp = fillMissingImports(mod, importObject);
      var inst = new _OrigInstance(mod, imp);
      return wrapInstanceWithExports(inst, imp);
    };
    WA.Instance.prototype = _OrigInstance.prototype;
  } catch (_) {}
})();

// src/lib/bibleSttPostProcessor.js
// 예배노트 · 목회자 설교 서재 전용 한국어 성경 STT 후처리 및 구절 정규화 엔진
// - 36MB 경량 INT4 STT(TinyASR) 및 브라우저 STT에서 자주 발생하는 성경 66권·인명·지명·신학 용어 오인식 자동 보정
// - 구어체 한글 숫자 성경 구절 ("요한복음 삼장 십육절" -> "요한복음 3:16", "시편 이십삼편 일절에서 육절" -> "시편 23:1-6") 자동 변환

export const BIBLE_STT_CORRECTIONS = [
  // 1) 성경 66권 권명 오인식 보정
  [/창쇄기|창세길/g, '창세기'],
  [/출애굽게|출애국기|출애굽끼/g, '출애굽기'],
  [/레위게|래위기|레이기/g, '레위기'],
  [/민수게|민숙이/g, '민수기'],
  [/신명게|신면기/g, '신명기'],
  [/여호수야|여오수아|여호수아기/g, '여호수아'],
  [/사사게|사사기서/g, '사사기'],
  [/룻게|뤁기|루끼/g, '룻기'],
  [/사무엘\s?상서|사물엘상/g, '사무엘상'],
  [/사무엘\s?하서|사물엘하/g, '사무엘하'],
  [/열왕기\s?상서|열왕계상/g, '열왕기상'],
  [/열왕기\s?하서|열왕계하/g, '열왕기하'],
  [/역대\s?상서|역대상기/g, '역대상'],
  [/역대\s?하서|역대하기/g, '역대하'],
  [/에스라서|애스라/g, '에스라'],
  [/느헤미아|느혜미야|느헤미야서/g, '느헤미야'],
  [/에스더서|애스더/g, '에스더'],
  [/욥게|요비기/g, '욥기'],
  [/시편서/g, '시편'],
  [/잠언서/g, '잠언'],
  [/전도셔/g, '전도서'],
  [/이사야서|이샤야/g, '이사야'],
  [/예레미아|예래미야|애레미야/g, '예레미야'],
  [/예레미아\s?애가|예레미야애가서/g, '예레미야애가'],
  [/에스갤|애스겔|에스겔서/g, '에스겔'],
  [/다니앨|다니엘서/g, '다니엘'],
  [/호세야|호새아/g, '호세아'],
  [/요앨|요엘서/g, '요엘'],
  [/아모스서/g, '아모스'],
  [/오바다|오바댜서/g, '오바댜'],
  [/요나서/g, '요나'],
  [/미가서/g, '미가'],
  [/나홈|나훔서/g, '나훔'],
  [/하바국|하박꾹|하박국서/g, '하박국'],
  [/스바나|스바냐서/g, '스바냐'],
  [/학게|학개서/g, '학개'],
  [/스가야|스가랴서|스갸랴/g, '스가랴'],
  [/말라게|말라기서/g, '말라기'],
  [/마태복음서|마테복음/g, '마태복음'],
  [/마가복음서/g, '마가복음'],
  [/누가복음서/g, '누가복음'],
  [/요한복음서|요안복음/g, '요한복음'],
  [/사도행젼|사도행전서/g, '사도행전'],
  [/로마셔/g, '로마서'],
  [/고린도\s?전셔|고린도전서서|고린도\s?일서/g, '고린도전서'],
  [/고린도\s?후셔|고린도\s?이서/g, '고린도후서'],
  [/갈라디아셔|갈라디야서|갈라디아\s?서/g, '갈라디아서'],
  [/에베소셔|애베소서|에배소서/g, '에베소서'],
  [/빌립보셔|빌리보서|빌립보\s?서/g, '빌립보서'],
  [/골로세서|골로새셔|골로세셔/g, '골로새서'],
  [/데살로니가\s?전셔|대살로니가전서/g, '데살로니가전서'],
  [/데살로니가\s?후셔|대살로니가후서/g, '데살로니가후서'],
  [/디모대\s?전서|디모데\s?전셔/g, '디모데전서'],
  [/디모대\s?후서|디모데\s?후셔/g, '디모데후서'],
  [/디도셔/g, '디도서'],
  [/빌레몬셔|빌래몬서/g, '빌레몬서'],
  [/히브리셔|히부리서/g, '히브리서'],
  [/야고보셔|야고버서/g, '야고보서'],
  [/베드로\s?전셔|배드로전서/g, '베드로전서'],
  [/베드로\s?후셔|배드로후서/g, '베드로후서'],
  [/요한\s?일셔|요한1서/g, '요한일서'],
  [/요한\s?이셔|요한2서/g, '요한이서'],
  [/요한\s?삼셔|요한3서/g, '요한삼서'],
  [/유다셔/g, '유다서'],
  [/요한\s?계시록|계시록서/g, '요한계시록'],

  // 2) 성경 주요 인명 · 지명 오인식 보정
  [/멜기새댁|멸기세덱|멜기세댁/g, '멜기세덱'],
  [/느브갓네살|느부갓내살|느부갓네쌀/g, '느부갓네살'],
  [/아부라함|아브라암/g, '아브라함'],
  [/이삭이\s?아니라/g, '이삭이 아니라'],
  [/이스라앨|이스라옐/g, '이스라엘'],
  [/예루살램|예루살랜/g, '예루살렘'],
  [/베들래헴|베들레햄/g, '베들레헴'],
  [/갈릴래|갈릴니/g, '갈릴리'],
  [/겟새마네|겟세마내|갯세마네/g, '겟세마네'],
  [/골고타/g, '골고다'],
  [/가버나움|가버나옴/g, '가버나움'],
  [/나사랫|나사렛/g, '나사렛'],
  [/바리세인|바리새임/g, '바리새인'],
  [/사두게인|사두개임/g, '사두개인'],
  [/블레셋|블래셋/g, '블레셋'],
  [/아말렉|아말랙/g, '아말렉'],
  [/바벨론|바밸론/g, '바벨론'],
  [/앗수르|앗수로/g, '앗수르'],
  [/니느웨|니느왜/g, '니느웨'],
  [/애굽|에굽/g, '애굽'],
  [/가나안|가나암/g, '가나안'],
  [/요단강|요단감/g, '요단강'],
  [/시내산|시네산/g, '시내산'],
  [/갈멜산|갈맬산/g, '갈멜산'],
  [/감람산|감남산/g, '감람산'],
  [/다윗왕|다윝/g, '다윗'],
  [/솔로몬왕/g, '솔로몬 왕'],
  [/엘리야|앨리야/g, '엘리야'],
  [/엘리사|앨리사/g, '엘리사'],
  [/세례\s?요한|새례요한/g, '세례 요한'],
  [/사도\s?바울/g, '사도 바울'],
  [/바나바|바나빠/g, '바나바'],
  [/빌라도|빌라또/g, '빌라도'],
  [/가룟\s?유다|가룓유다/g, '가룟 유다'],
  [/막달라\s?마리아/g, '막달라 마리아'],
  [/삭개오|삭게오/g, '삭개오'],
  [/니고데모|니고대모/g, '니고데모'],
  [/고넬료|고낼료/g, '고넬료'],
  [/브리스길라/g, '브리스길라'],
  [/아굴라/g, '아굴라'],

  // 3) 예배 · 신학 핵심 용어 보정
  [/할렐루야|할랠루야|할래루야/g, '할렐루야'],
  [/여호와|여오와/g, '여호와'],
  [/임마누엘|임마누앨/g, '임마누엘'],
  [/에벤에셀|에벤애셀|애벤에셀/g, '에벤에셀'],
  [/여호와\s?이레|여호와이래/g, '여호와 이레'],
  [/여호와\s?라파/g, '여호와 라파'],
  [/여호와\s?닛시/g, '여호와 닛시'],
  [/여호와\s?샬롬/g, '여호와 샬롬'],
  [/성령님|성녕님/g, '성령님'],
  [/삼위일체|삼위일채/g, '삼위일체'],
  [/십자가|십자까/g, '십자가'],
  [/보혈|보열/g, '보혈'],
  [/언약궤|언약계/g, '언약궤'],
  [/지성소|지성쏘/g, '지성소'],
  [/번제단|번재단/g, '번제단'],
  [/유월절|유월쩔/g, '유월절'],
  [/오순절|오순쩔/g, '오순절'],
  [/초막절|초막쩔/g, '초막절'],
  [/구속사적|구속싸적/g, '구속사적'],
  [/경건의\s?시간/g, '경건의 시간'],
  [/말씀묵상/g, '말씀 묵상']
];

const BIBLE_BOOK_NAMES = [
  '창세기', '출애굽기', '레위기', '민수기', '신명기', '여호수아', '사사기', '룻기',
  '사무엘상', '사무엘하', '열왕기상', '열왕기하', '역대상', '역대하', '에스라', '느헤미야', '에스더',
  '욥기', '시편', '잠언', '전도서', '아가', '이사야', '예레미야애가', '예레미야', '에스겔', '다니엘',
  '호세아', '요엘', '아모스', '오바댜', '요나', '미가', '나훔', '하박국', '스바냐', '학개', '스가랴', '말라기',
  '마태복음', '마가복음', '누가복음', '요한복음', '사도행전', '로마서',
  '고린도전서', '고린도후서', '갈라디아서', '에베소서', '빌립보서', '골로새서',
  '데살로니가전서', '데살로니가후서', '디모데전서', '디모데후서', '디도서', '빌레몬서',
  '히브리서', '야고보서', '베드로전서', '베드로후서', '요한일서', '요한이서', '요한삼서', '유다서', '요한계시록'
];

const SINO_DIGITS = { 영: 0, 공: 0, 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 륙: 6, 칠: 7, 팔: 8, 구: 9 };

function parseKoreanNumberToken(token) {
  if (!token) return null;
  const trimmed = String(token).trim();
  if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);

  // 백/십/일 한자어 수사 파싱 (예: 백십구 -> 119, 이십삼 -> 23, 십육 -> 16)
  if (!/^[영공일이삼사오육륙칠팔구십백]+$/.test(trimmed)) return null;
  let total = 0;
  let current = 0;
  for (const ch of trimmed) {
    if (ch === '백') {
      total += (current || 1) * 100;
      current = 0;
    } else if (ch === '십') {
      total += (current || 1) * 10;
      current = 0;
    } else if (SINO_DIGITS[ch] !== undefined) {
      current = SINO_DIGITS[ch];
    }
  }
  total += current;
  return total > 0 && total <= 176 ? total : null;
}

const BOOK_PATTERN_STR = BIBLE_BOOK_NAMES.join('|');
const SPOKEN_REF_REGEX = new RegExp(
  `(${BOOK_PATTERN_STR})\\s*([\\d영공일이삼사오육륙칠팔구십백]{1,6})\\s*(?:장|편)\\s*(?:([\\d영공일이삼사오육륙칠팔구십백]{1,6})\\s*절(?:\\s*(?:에서|부터|~|-)\\s*([\\d영공일이삼사오육륙칠팔구십백]{1,6})\\s*절?)?)?`,
  'g'
);

const NUMERIC_REF_REGEX = new RegExp(
  `(${BOOK_PATTERN_STR})\\s*(\\d{1,3}):(\\d{1,3})(?:-(\\d{1,3}))?`,
  'g'
);

/**
 * 설교 STT 문장을 보정하고 감지된 성경 구절 목록을 함께 반환
 * @param {string} rawText
 * @param {{ normalizeRefs?: boolean }} options
 * @returns {{ text: string, detectedRefs: string[] }}
 */
export function postProcessSermonStt(rawText, options = {}) {
  const { normalizeRefs = true } = options;
  if (!rawText || typeof rawText !== 'string') {
    return { text: '', detectedRefs: [] };
  }

  let text = rawText.replace(/\s+/g, ' ').trim();

  // 1) 성경 66권 · 고유명사 · 신학 용어 보정
  for (const [pattern, replacement] of BIBLE_STT_CORRECTIONS) {
    text = text.replace(pattern, replacement);
  }

  // 2) 구어체 성경 구절 정규화 ("요한복음 삼장 십육절" -> "요한복음 3:16")
  const detectedSet = new Set();
  if (normalizeRefs) {
    text = text.replace(SPOKEN_REF_REGEX, (full, book, chTok, vStartTok, vEndTok) => {
      const ch = parseKoreanNumberToken(chTok);
      if (!ch) return full;
      const v1 = vStartTok ? parseKoreanNumberToken(vStartTok) : null;
      const v2 = vEndTok ? parseKoreanNumberToken(vEndTok) : null;
      if (v1) {
        const ref = v2 && v2 > v1 ? `${book} ${ch}:${v1}-${v2}` : `${book} ${ch}:${v1}`;
        detectedSet.add(ref);
        return ref;
      }
      const chLabel = book === '시편' ? `${book} ${ch}편` : `${book} ${ch}장`;
      detectedSet.add(chLabel);
      return chLabel;
    });
  }

  // 이미 숫자 형태인 성경 구절도 감지
  let m;
  NUMERIC_REF_REGEX.lastIndex = 0;
  while ((m = NUMERIC_REF_REGEX.exec(text)) !== null) {
    detectedSet.add(m[0].replace(/\s+/g, ' ').trim());
  }

  return {
    text,
    detectedRefs: Array.from(detectedSet)
  };
}
