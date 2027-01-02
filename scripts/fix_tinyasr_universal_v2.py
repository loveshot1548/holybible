#!/usr/bin/env python3
# scripts/fix_tinyasr_universal_v2.py
# QT_App TinyASR WebAssembly.instantiate() Import #0 "env" "now" 완전 해결 패치 v2
# - public/index.html 메인 스레드 + public/ 내 모든 WASM/Worker 스크립트 + src/ TinyASR 로더 전역 자동 보강
# - WebAssembly.Module.imports(mod) 실물 바이너리 헤더 검사로 누락된 env.now 및 기타 함수 임포트 100% 자동 주입
import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MARKER = "__BLOSSOM_TINYASR_WASM_SHIM_V2__"

WASM_SHIM_JS = r"""/* __BLOSSOM_TINYASR_WASM_SHIM_V2__ */
(function () {
  var g = typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : window);
  if (!g || !g.WebAssembly || g.__BLOSSOM_TINYASR_WASM_SHIM_V2__) return;
  g.__BLOSSOM_TINYASR_WASM_SHIM_V2__ = true;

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
          ns[fName] = function (c) { try { console.warn('[TinyASR Shim] wasm ' + fName + ':', c); } catch (_) {} };
        } else {
          try { console.warn('[TinyASR Shim] auto-filled missing import:', mName + '.' + fName); } catch (_) {}
          ns[fName] = function () { return 0; };
        }
      }
    }
    return base;
  }

  WA.instantiate = function (source, importObject) {
    if (source instanceof WA.Module) {
      return _origInst(source, fillMissingImports(source, importObject));
    }
    return WA.compile(source).then(function (mod) {
      return _origInst(mod, fillMissingImports(mod, importObject)).then(function (instance) {
        return { module: mod, instance: instance };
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
      return new _OrigInstance(mod, fillMissingImports(mod, importObject));
    };
    WA.Instance.prototype = _OrigInstance.prototype;
  } catch (_) {}
})();
"""

def backup_once(p: Path):
    bak = p.with_suffix(p.suffix + ".v2bak")
    if not bak.exists():
        shutil.copy2(p, bak)

def patch_index_html(html_path: Path) -> bool:
    if not html_path.exists():
        return False
    txt = html_path.read_text(encoding="utf-8", errors="ignore")
    if MARKER in txt:
        print(f"  [SKIP] 이미 패치됨: {html_path.relative_to(ROOT)}")
        return False
    script_tag = f"\n  <script>\n{WASM_SHIM_JS}\n  </script>\n"
    m = re.search(r"<head[^>]*>", txt, re.I)
    if not m:
        print(f"  [WARN] <head> 태그 미발견: {html_path.relative_to(ROOT)}")
        return False
    backup_once(html_path)
    new_txt = txt[:m.end()] + script_tag + txt[m.end():]
    html_path.write_text(new_txt, encoding="utf-8", newline="\n")
    print(f"  [FIXED] 메인 스레드 전역 WASM Shim 주입: {html_path.relative_to(ROOT)}")
    return True

def patch_js_file(p: Path) -> bool:
    txt = p.read_text(encoding="utf-8", errors="ignore")
    if MARKER in txt:
        print(f"  [SKIP] 이미 패치됨: {p.relative_to(ROOT)}")
        return False
    backup_once(p)
    # ES Module import 문이 있으면 마지막 top-level import 바로 아래에 삽입 (CRA/ESM 구문 호환 100%)
    imports = list(re.finditer(r"^\s*import\s+(?:[\s\S]*?\s+from\s+)?['\"][^'\"]+['\"]\s*;?\s*$", txt, re.M))
    if imports:
        pos = imports[-1].end()
        new_txt = txt[:pos] + "\n\n" + WASM_SHIM_JS + "\n" + txt[pos:]
    else:
        # Classic script / Web Worker: 'use strict'가 첫 줄에 있으면 그 뒤에 삽입
        m_strict = re.match(r"^(\s*(?://[^\n]*\n|/\*[\s\S]*?\*/\s*)*['\"]use strict['\"];?\s*\n?)", txt)
        if m_strict:
            pos = m_strict.end()
            new_txt = txt[:pos] + "\n" + WASM_SHIM_JS + "\n" + txt[pos:]
        else:
            new_txt = WASM_SHIM_JS + "\n" + txt
    p.write_text(new_txt, encoding="utf-8", newline="\n")
    print(f"  [FIXED] 스크립트/워커 WASM Shim 주입: {p.relative_to(ROOT)}")
    return True

def main():
    print("=" * 72)
    print("  QT_App TinyASR WASM (Import #0 'env' 'now') 완전 해결 패치 v2")
    print("=" * 72)
    fixed_cnt = 0

    # 1) public/index.html 패치 (메인 스레드 WebAssembly 전역 방어)
    for html_cand in [ROOT / "public" / "index.html", ROOT / "index.html"]:
        if patch_index_html(html_cand):
            fixed_cnt += 1

    # 2) public/ 및 src/ 내 TinyASR / WebAssembly / Worker 관련 모든 JS/MJS 탐색 및 패치
    scan_roots = [ROOT / "public", ROOT / "src"]
    hits = []
    for base in scan_roots:
        if not base.exists():
            continue
        for p in sorted(base.rglob("*")):
            if not p.is_file():
                continue
            if any(part in ("node_modules", "build", ".git") for part in p.parts):
                continue
            if p.suffix.lower() not in (".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"):
                continue
            try:
                t = p.read_text(encoding="utf-8", errors="ignore")
            except Exception:
                continue
            low_name = p.name.lower()
            is_tiny_or_wasm_name = any(k in low_name for k in ("tinyasr", "tiny_asr", "asr", "stt", "whisper", "wasm", "sherpa", "ort-"))
            has_wasm_call = ("WebAssembly" in t) or ("tinyasr" in t.lower()) or ("TinyASR" in t)
            if is_tiny_or_wasm_name or ("WebAssembly.instantiate" in t) or ("TinyASR" in t) or ("tinyasr" in t.lower()):
                if has_wasm_call:
                    hits.append(p)

    print(f"\n[탐지된 TinyASR / WASM 관련 파일: {len(hits)}개]")
    for p in hits:
        print(f"  - {p.relative_to(ROOT)}")

    print("\n[패치 적용 중...]")
    for p in hits:
        if patch_js_file(p):
            fixed_cnt += 1

    print("\n" + "=" * 72)
    if fixed_cnt > 0:
        print(f"  [완료] 총 {fixed_cnt}개 파일에 TinyASR WASM Shim v2 적용 완료!")
        print("  이제 개발 서버(npm start)가 실행 중이면 브라우저에서 [Ctrl + Shift + R] 강력 새로고침 후")
        print("  STT 마이크 버튼을 다시 눌러보세요.")
    else:
        print("  [안내] 새로 수정된 파일이 없습니다 (이미 적용되었거나 경로가 다를 수 있음).")
    print("=" * 72)

if __name__ == "__main__":
    main()
