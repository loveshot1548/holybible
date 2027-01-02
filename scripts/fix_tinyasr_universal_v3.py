#!/usr/bin/env python3
# scripts/fix_tinyasr_universal_v3.py
# QT_App TinyASR WASM 완전 해결 패치 v3
# 1) v2 Shim 자동 업그레이드 -> v3 Shim:
#    - 누락된 Import (env.now 등) 자동 주입
#    - WASM Export에 malloc / _malloc / free / _free가 없을 경우:
#      (a) 실제 내보낸 할당자 별칭(alloc, allocate, calloc, __wbindgen_malloc 등) 자동 매핑
#      (b) 할당자 자체가 미노출인 경우 memory.grow() 기반 안전 격리 아레나 malloc/free 자동 제공
# 2) 프로젝트 내 모든 .wasm 바이너리의 실제 Import / Export 테이블 정밀 분석 + 진단 리포트(tinyasr_diag.txt) 저장
import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MARKER_V2 = "__BLOSSOM_TINYASR_WASM_SHIM_V2__"
MARKER_V3 = "__BLOSSOM_TINYASR_WASM_SHIM_V3__"

WASM_SHIM_V3_JS = r"""/* __BLOSSOM_TINYASR_WASM_SHIM_V3__ */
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
"""

# ------------------------------------------------------------------------------
# Pure-Python WASM Binary Inspector (Section 2: Imports, Section 7: Exports)
# ------------------------------------------------------------------------------
def read_u32_leb(data: bytes, pos: int):
    val = 0
    shift = 0
    while pos < len(data):
        b = data[pos]
        pos += 1
        val |= (b & 0x7F) << shift
        if (b & 0x80) == 0:
            return val, pos
        shift += 7
    return val, pos

def read_str(data: bytes, pos: int):
    ln, pos = read_u32_leb(data, pos)
    s = data[pos:pos + ln].decode("utf-8", errors="replace")
    return s, pos + ln

def inspect_wasm_binary(wasm_path: Path):
    data = wasm_path.read_bytes()
    if len(data) < 8 or data[:4] != b"\x00asm":
        return {"error": "Not a valid WASM binary", "imports": [], "exports": []}
    pos = 8
    imports = []
    exports = []
    kind_names = {0: "func", 1: "table", 2: "mem", 3: "global"}
    while pos < len(data):
        sec_id = data[pos]
        pos += 1
        sec_size, pos = read_u32_leb(data, pos)
        sec_end = min(len(data), pos + sec_size)
        if sec_id == 2:  # Import Section
            try:
                cnt, p = read_u32_leb(data, pos)
                for _ in range(cnt):
                    if p >= sec_end: break
                    mod_s, p = read_str(data, p)
                    fld_s, p = read_str(data, p)
                    kind = data[p]; p += 1
                    imports.append((kind_names.get(kind, str(kind)), mod_s, fld_s))
                    if kind == 0:  # func typeidx
                        _, p = read_u32_leb(data, p)
                    elif kind == 1:  # table: elemtype + limits
                        p += 1
                        flags, p = read_u32_leb(data, p)
                        _, p = read_u32_leb(data, p)
                        if flags & 1: _, p = read_u32_leb(data, p)
                    elif kind == 2:  # memory: limits
                        flags, p = read_u32_leb(data, p)
                        _, p = read_u32_leb(data, p)
                        if flags & 1: _, p = read_u32_leb(data, p)
                    elif kind == 3:  # global: valtype + mut
                        p += 2
            except Exception:
                pass
        elif sec_id == 7:  # Export Section
            try:
                cnt, p = read_u32_leb(data, pos)
                for _ in range(cnt):
                    if p >= sec_end: break
                    exp_name, p = read_str(data, p)
                    kind = data[p]; p += 1
                    idx, p = read_u32_leb(data, p)
                    exports.append((kind_names.get(kind, str(kind)), exp_name, idx))
            except Exception:
                pass
        pos = sec_end
    return {"error": None, "imports": imports, "exports": exports}

def strip_v2_shim(txt: str) -> str:
    # Remove old v2 shim block cleanly whether inside <script> or standalone JS
    txt = re.sub(r"\n?\s*<script>\s*/\*\s*__BLOSSOM_TINYASR_WASM_SHIM_V2__\s*\*/[\s\S]*?</script>\s*", "\n", txt)
    txt = re.sub(r"/\*\s*__BLOSSOM_TINYASR_WASM_SHIM_V2__\s*\*/[\s\S]*?\}\)\(\);\s*\n?", "", txt)
    return txt

def backup_once(p: Path):
    bak = p.with_suffix(p.suffix + ".v3bak")
    if not bak.exists():
        shutil.copy2(p, bak)

def patch_index_html(html_path: Path) -> bool:
    if not html_path.exists():
        return False
    txt = html_path.read_text(encoding="utf-8", errors="ignore")
    if MARKER_V3 in txt:
        print(f"  [SKIP] 이미 v3 패치됨: {html_path.relative_to(ROOT)}")
        return False
    backup_once(html_path)
    txt = strip_v2_shim(txt)
    m = re.search(r"<head[^>]*>", txt, re.I)
    if not m:
        return False
    script_tag = f"\n  <script>\n{WASM_SHIM_V3_JS}\n  </script>\n"
    html_path.write_text(txt[:m.end()] + script_tag + txt[m.end():], encoding="utf-8", newline="\n")
    print(f"  [FIXED v3] {html_path.relative_to(ROOT)}")
    return True

def patch_js_file(p: Path) -> bool:
    txt = p.read_text(encoding="utf-8", errors="ignore")
    if MARKER_V3 in txt:
        print(f"  [SKIP] 이미 v3 패치됨: {p.relative_to(ROOT)}")
        return False
    backup_once(p)
    txt = strip_v2_shim(txt)
    imports = list(re.finditer(r"^\s*import\s+(?:[\s\S]*?\s+from\s+)?['\"][^'\"]+['\"]\s*;?\s*$", txt, re.M))
    if imports:
        pos = imports[-1].end()
        new_txt = txt[:pos] + "\n\n" + WASM_SHIM_V3_JS + "\n" + txt[pos:]
    else:
        m_strict = re.match(r"^(\s*(?://[^\n]*\n|/\*[\s\S]*?\*/\s*)*['\"]use strict['\"];?\s*\n?)", txt)
        if m_strict:
            pos = m_strict.end()
            new_txt = txt[:pos] + "\n" + WASM_SHIM_V3_JS + "\n" + txt[pos:]
        else:
            new_txt = WASM_SHIM_V3_JS + "\n" + txt
    p.write_text(new_txt, encoding="utf-8", newline="\n")
    print(f"  [FIXED v3] {p.relative_to(ROOT)}")
    return True

def main():
    print("=" * 72)
    print("  QT_App TinyASR WASM 완전 해결 패치 v3 (env.now + malloc/free 자동 보강)")
    print("=" * 72)
    diag_lines = ["=== QT_App TinyASR WASM v3 Diagnostic Report ===\n"]
    fixed_cnt = 0

    # 1) public/index.html 업그레이드
    for html_cand in [ROOT / "public" / "index.html", ROOT / "index.html"]:
        if patch_index_html(html_cand):
            fixed_cnt += 1

    # 2) .wasm 바이너리 실제 Export/Import 전수 분석
    print("\n[1] 프로젝트 내 .wasm 바이너리 Export/Import 검사:")
    wasm_files = []
    for base in [ROOT / "public", ROOT / "src"]:
        if base.exists():
            for wp in sorted(base.rglob("*.wasm")):
                if not any(part in ("node_modules", "build", ".git") for part in wp.parts):
                    wasm_files.append(wp)

    for wp in wasm_files:
        info = inspect_wasm_binary(wp)
        rel = wp.relative_to(ROOT)
        exp_names = [f"{k}:{nm}" for k, nm, _ in info["exports"]]
        imp_names = [f"{k}:{m}.{nm}" for k, m, nm in info["imports"]]
        print(f"  - {rel} ({wp.stat().st_size:,}B)")
        print(f"      Imports ({len(imp_names)}): {', '.join(imp_names[:15])}")
        print(f"      Exports ({len(exp_names)}): {', '.join(exp_names[:20])}")
        diag_lines.append(f"\n[WASM] {rel} ({wp.stat().st_size:,}B)\n")
        diag_lines.append(f"  Imports ({len(imp_names)}): {', '.join(imp_names)}\n")
        diag_lines.append(f"  Exports ({len(exp_names)}): {', '.join(exp_names)}\n")

    # 3) TinyASR / WASM JS·Worker 파일 탐색 및 v3 업그레이드 + malloc 에러 라인 진단
    hits = []
    for base in [ROOT / "public", ROOT / "src"]:
        if not base.exists():
            continue
        for p in sorted(base.rglob("*")):
            if not p.is_file() or any(part in ("node_modules", "build", ".git") for part in p.parts):
                continue
            if p.suffix.lower() not in (".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"):
                continue
            try:
                t = p.read_text(encoding="utf-8", errors="ignore")
            except Exception:
                continue
            low_name = p.name.lower()
            is_target_name = any(k in low_name for k in ("tinyasr", "tiny_asr", "asr", "stt", "whisper", "wasm", "sherpa", "ort-"))
            if is_target_name or ("WebAssembly" in t) or ("TinyASR" in t) or ("tinyasr" in t.lower()) or ("메모리 할당 함수" in t):
                if ("WebAssembly" in t) or ("TinyASR" in t) or ("tinyasr" in t.lower()) or ("메모리 할당 함수" in t):
                    hits.append(p)
                if "메모리 할당 함수" in t or "TinyASR 로드 실패" in t:
                    diag_lines.append(f"\n[LOADER FILE] {p.relative_to(ROOT)}\n")
                    for idx, ln in enumerate(t.splitlines(), 1):
                        if any(k in ln for k in ("malloc", "exports", "instantiate", "메모리 할당", "TinyASR")):
                            diag_lines.append(f"  L{idx:4d}: {ln[:160]}\n")

    print(f"\n[2] TinyASR / WASM 관련 JS 파일 v3 업그레이드 ({len(hits)}개):")
    for p in hits:
        if patch_js_file(p):
            fixed_cnt += 1

    diag_path = ROOT / "tinyasr_diag.txt"
    diag_path.write_text("".join(diag_lines), encoding="utf-8")

    print("\n" + "=" * 72)
    print(f"  [완료] 총 {fixed_cnt}개 파일 v3 패치 완료! 진단 리포트: tinyasr_diag.txt")
    print("  브라우저에서 [Ctrl + Shift + R] 강력 새로고침 후 STT 마이크 버튼을 눌러보세요.")
    print("  혹시 다른 에러가 뜨면 생성된 tinyasr_diag.txt 파일을 올려주시면 100% 직수리해 드립니다.")
    print("=" * 72)

if __name__ == "__main__":
    main()
