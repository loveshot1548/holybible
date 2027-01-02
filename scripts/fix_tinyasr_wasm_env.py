#!/usr/bin/env python3
# scripts/fix_tinyasr_wasm_env.py
# QT_App TinyASR WebAssembly.instantiate() Import #0 "env" "now" 자동 패치기
import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEARCH_DIRS = [ROOT / "src", ROOT / "public"]

PATCH_HELPER = """
// [AutoFix] TinyASR WASM env.now & missing env import safe wrapper
function __safeWrapWasmImports(imp) {
  const base = (imp && typeof imp === 'object') ? imp : {};
  const rawEnv = (base.env && typeof base.env === 'object') ? base.env : {};
  const nowFn = typeof rawEnv.now === 'function'
    ? rawEnv.now
    : () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const safeEnv = new Proxy({ ...rawEnv, now: nowFn }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof prop === 'string') {
        if (prop.toLowerCase().includes('now') || prop.toLowerCase().includes('time')) return nowFn;
        if (prop === 'memory') return target.memory;
        console.warn('[TinyASR AutoFix] stubbed missing env import:', prop);
        return () => 0;
      }
      return undefined;
    }
  });
  return { ...base, env: safeEnv };
}
"""

def patch_file(p: Path) -> bool:
    txt = p.read_text(encoding="utf-8", errors="ignore")
    if "TinyASR" not in txt and "tinyasr" not in txt.lower() and "tiny_asr" not in txt.lower():
        return False
    if "WebAssembly.instantiate" not in txt:
        return False
    if "__safeWrapWasmImports" in txt:
        print(f"  [SKIP] 이미 패치됨: {p.relative_to(ROOT)}")
        return False

    orig = txt
    # 1) WebAssembly.instantiate(buf, imports) -> WebAssembly.instantiate(buf, __safeWrapWasmImports(imports))
    # 2) WebAssembly.instantiate(buf) -> WebAssembly.instantiate(buf, __safeWrapWasmImports({}))
    def repl_call(m):
        fn = m.group(1)
        args = m.group(2).strip()
        # Split top-level comma
        depth = 0
        split_idx = -1
        for i, ch in enumerate(args):
            if ch in "([{": depth += 1
            elif ch in ")]}": depth -= 1
            elif ch == "," and depth == 0:
                split_idx = i
                break
        if split_idx == -1:
            return f"{fn}({args}, __safeWrapWasmImports({{}}))"
        first = args[:split_idx].strip()
        second = args[split_idx + 1:].strip()
        return f"{fn}({first}, __safeWrapWasmImports({second}))"

    txt_new = re.sub(
        r"(WebAssembly\.instantiate(?:Streaming)?)\s*\(([^;{}]+?)\)",
        repl_call,
        txt
    )
    if txt_new == orig:
        print(f"  [WARN] 자동 치환 패턴 미일치 — 수동 확인 필요: {p.relative_to(ROOT)}")
        return False

    # Insert helper at top (after imports or line 1)
    m_imp = list(re.finditer(r"^import\s+[^\n]+;\s*$", txt_new, re.M))
    if m_imp:
        pos = m_imp[-1].end()
        txt_new = txt_new[:pos] + "\n" + PATCH_HELPER + txt_new[pos:]
    else:
        txt_new = PATCH_HELPER + "\n" + txt_new

    bak = p.with_suffix(p.suffix + ".bak")
    shutil.copy2(p, bak)
    p.write_text(txt_new, encoding="utf-8", newline="\n")
    print(f"  [FIXED] {p.relative_to(ROOT)} (백업: {bak.name})")
    return True

def main():
    print("=" * 64)
    print("  QT_App TinyASR WASM (Import #0 env.now) 자동 패치 실행")
    print("=" * 64)
    found = 0
    fixed = 0
    for d in SEARCH_DIRS:
        if not d.exists():
            continue
        for p in d.rglob("*"):
            if p.suffix.lower() in (".js", ".jsx", ".mjs", ".ts", ".tsx") and "node_modules" not in p.parts:
                try:
                    t = p.read_text(encoding="utf-8", errors="ignore")
                except Exception:
                    continue
                if ("TinyASR" in t or "tinyasr" in t.lower()) and "WebAssembly.instantiate" in t:
                    found += 1
                    if patch_file(p):
                        fixed += 1
    if found == 0:
        print("[안내] src/ 또는 public/ 에서 TinyASR WebAssembly 로더 파일을 찾지 못했습니다.")
    else:
        print(f"\n[완료] 탐지 {found}개 / 패치 {fixed}개 완료! 개발 서버를 새로고침해 STT를 테스트하세요.")

if __name__ == "__main__":
    main()
