#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
QT Diary / 예배노트 — TinyASR 한국어 오프라인 STT 에셋 자동 다운로더
=======================================================================
실행 방법 (프로젝트 루트에서 1회 실행):
  python scripts/download_tinyasr_ko.py

옵션:
  --out public/models/tinyasr   저장 경로 (기본값)
  --check                       이미 다운로드된 파일 무결성만 점검
  --force                       기존 파일이 있어도 다시 다운로드

다운로드 항목 (Apache-2.0, HuggingFace TelegramMessenger/TinyASR & dkaraush/tinyasr):
  1) 한국어 INT4 ASR 모델 (ko.tzf.gz, ~36 MiB)
  2) Silero VAD 음성구간 감지기 (silero_vad.onnx.gz, ~1.85 MiB)
  3) 문단 자동 분리 모델 (tinypar, ~0.7 MiB, 선택)
  4) 공식 WebAssembly 런타임 (.wasm / .js)
  5) bundle_manifest.json (앱 Web Worker 자동 로드용)

실행 완료 후 npm start / npm run build / vercel 배포 시 앱에 자동 탑재됩니다.
"""

import argparse
import hashlib
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

HF_BASE = "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/"
HF_MODELS_JSON = HF_BASE + "models.json"
WEB_DEMO_BASE = "https://dkaraush.github.io/tinyasr/web/"
GH_RELEASES_API = "https://api.github.com/repos/dkaraush/tinyasr/releases/latest"

USER_AGENT = "QTDiary-TinyASR-Fetcher/1.0 (+https://github.com/dkaraush/tinyasr)"


def fetch_bytes(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read(), resp.headers.get("Content-Type", "")


def download_file(url, dest_path, label="", force=False):
    if os.path.exists(dest_path) and os.path.getsize(dest_path) > 1024 and not force:
        size_mb = os.path.getsize(dest_path) / (1024 * 1024)
        print(f"  [SKIP] 이미 존재: {os.path.basename(dest_path)} ({size_mb:.2f} MiB)")
        return True

    os.makedirs(os.path.dirname(dest_path), exist_ok=True)
    tmp_path = dest_path + ".part"
    print(f"  [DOWN] {label or os.path.basename(dest_path)}")
    print(f"         URL: {url}")

    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            ctype = (resp.headers.get("Content-Type") or "").lower()
            if "text/html" in ctype and not dest_path.endswith(".html"):
                raise RuntimeError(f"HTML 페이지가 반환됨 (404/리다이렉트 의심): {url}")

            total = int(resp.headers.get("Content-Length") or 0)
            downloaded = 0
            chunk_size = 256 * 1024
            with open(tmp_path, "wb") as f:
                while True:
                    chunk = resp.read(chunk_size)
                    if not chunk:
                        break
                    f.write(chunk)
                    downloaded += len(chunk)
                    if total > 0:
                        pct = (downloaded / total) * 100
                        mb = downloaded / (1024 * 1024)
                        tmb = total / (1024 * 1024)
                        sys.stdout.write(f"\r         진행: {pct:5.1f}% ({mb:.2f} / {tmb:.2f} MiB)")
                        sys.stdout.flush()
            if total > 0:
                print()
            else:
                print(f"         완료: {downloaded / (1024 * 1024):.2f} MiB")
        os.replace(tmp_path, dest_path)
        return True
    except Exception as exc:
        if os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass
        print(f"  [WARN] 다운로드 실패 ({url}): {exc}")
        return False


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def resolve_models_from_hf():
    """Hugging Face models.json을 파싱하여 최신 ko 모델 · VAD · tinypar URL을 자동 탐색"""
    resolved = {
        "ko": {
            "filename": "ko.tzf.gz",
            "urls": [
                HF_BASE + "ko.tzf.gz",
                HF_BASE + "models/ko.tzf.gz",
                HF_BASE + "ko/model.tzf.gz",
            ],
        },
        "vad": {
            "filename": "silero_vad.onnx.gz",
            "urls": [
                HF_BASE + "silero_vad.onnx.gz",
                HF_BASE + "vad/silero_vad.onnx.gz",
                HF_BASE + "silero_vad.onnx",
            ],
        },
        "tinypar": {
            "filename": "tinypar.gz",
            "urls": [
                HF_BASE + "tinypar.gz",
                HF_BASE + "tinypar.bin.gz",
                HF_BASE + "tinypar.tzf.gz",
                HF_BASE + "tinypar",
            ],
        },
    }

    try:
        raw, _ = fetch_bytes(HF_MODELS_JSON, timeout=25)
        data = json.loads(raw.decode("utf-8"))
        print("  [INFO] HuggingFace models.json 로드 성공")

        def to_abs_url(rel):
            if not rel:
                return None
            if rel.startswith("http://") or rel.startswith("https://"):
                return rel
            return urllib.parse.urljoin(HF_BASE, rel.lstrip("/"))

        # models.json 구조가 dict or list 모두 대응
        entries = []
        if isinstance(data, dict):
            if isinstance(data.get("models"), list):
                entries = data["models"]
            elif isinstance(data.get("models"), dict):
                for k, v in data["models"].items():
                    if isinstance(v, dict):
                        entries.append({"lang": k, **v})
                    elif isinstance(v, str):
                        entries.append({"lang": k, "url": v})
            else:
                for k, v in data.items():
                    if isinstance(v, dict):
                        entries.append({"lang": k, **v})
                    elif isinstance(v, str):
                        entries.append({"lang": k, "url": v})

            # Top-level vad / tinypar fields
            for key_name, target_key in [("vad", "vad"), ("silero_vad", "vad"), ("tinypar", "tinypar"), ("paragraph", "tinypar")]:
                val = data.get(key_name)
                if isinstance(val, str):
                    u = to_abs_url(val)
                    if u:
                        resolved[target_key]["urls"].insert(0, u)
                        resolved[target_key]["filename"] = os.path.basename(urllib.parse.urlparse(u).path)
                elif isinstance(val, dict):
                    u = to_abs_url(val.get("url") or val.get("file") or val.get("path"))
                    if u:
                        resolved[target_key]["urls"].insert(0, u)
                        resolved[target_key]["filename"] = os.path.basename(urllib.parse.urlparse(u).path)
        elif isinstance(data, list):
            entries = data

        for ent in entries:
            if not isinstance(ent, dict):
                continue
            code = str(ent.get("code") or ent.get("lang") or ent.get("id") or ent.get("language") or "").lower()
            name = str(ent.get("name") or "").lower()
            if code in ("ko", "kor", "ko-kr", "korean") or "korean" in name or "한국어" in name:
                u = to_abs_url(ent.get("url") or ent.get("file") or ent.get("path") or ent.get("model"))
                if u:
                    resolved["ko"]["urls"].insert(0, u)
                    resolved["ko"]["filename"] = os.path.basename(urllib.parse.urlparse(u).path)
                    print(f"  [INFO] 한국어 모델 발견: {resolved['ko']['filename']}")
                break
    except Exception as exc:
        print(f"  [WARN] models.json 파싱 실패 (기본 경로로 시도): {exc}")

    return resolved


def discover_web_wasm_assets():
    """dkaraush.github.io/tinyasr/web/ 에서 공식 WebAssembly(.wasm / .js) 아티팩트 자동 탐색"""
    found_wasm = []
    found_js = []
    try:
        html_bytes, _ = fetch_bytes(WEB_DEMO_BASE, timeout=25)
        html = html_bytes.decode("utf-8", errors="ignore")
        # index.html 내 script / wasm 참조 추출
        refs = re.findall(r"""(?:src|href|fetch\(|import\()\s*[='"`(]*([a-zA-Z0-9_./-]+\.(?:wasm|js|mjs))""", html)
        for r in refs:
            clean = r.strip("\"'`() ")
            if clean.startswith("http"):
                url = clean
            else:
                url = urllib.parse.urljoin(WEB_DEMO_BASE, clean)
            if clean.endswith(".wasm") and url not in found_wasm:
                found_wasm.append(url)
            elif (clean.endswith(".js") or clean.endswith(".mjs")) and "tinyasr" in clean.lower() and url not in found_js:
                found_js.append(url)
            elif (clean.endswith(".js") or clean.endswith(".mjs")) and ("worker" in clean.lower() or "asr" in clean.lower()) and url not in found_js:
                found_js.append(url)

        # 발견된 JS 내부에서 .wasm 경로 추가 탐색
        for js_url in list(found_js)[:3]:
            try:
                js_bytes, _ = fetch_bytes(js_url, timeout=20)
                js_txt = js_bytes.decode("utf-8", errors="ignore")
                wrefs = re.findall(r"""['"`]([a-zA-Z0-9_./-]+\.wasm)['"`]""", js_txt)
                for wr in wrefs:
                    wurl = wr if wr.startswith("http") else urllib.parse.urljoin(js_url, wr)
                    if wurl not in found_wasm:
                        found_wasm.append(wurl)
            except Exception:
                pass
    except Exception as exc:
        print(f"  [WARN] 공식 웹 데모 페이지 탐색 실패 (기본 후보 URL 사용): {exc}")

    # 표준 폴백 후보 추가
    for fallback_js in ["tinyasr.js", "tinyasr_web.js", "pkg/tinyasr.js", "wasm/tinyasr.js"]:
        u = urllib.parse.urljoin(WEB_DEMO_BASE, fallback_js)
        if u not in found_js:
            found_js.append(u)
    for fallback_wasm in ["tinyasr.wasm", "tinyasr_simd.wasm", "tinyasr_bg.wasm", "pkg/tinyasr_bg.wasm", "wasm/tinyasr.wasm"]:
        u = urllib.parse.urljoin(WEB_DEMO_BASE, fallback_wasm)
        if u not in found_wasm:
            found_wasm.append(u)

    return found_js, found_wasm


def try_download_candidates(urls, out_dir, preferred_name, label, force=False):
    seen = set()
    for url in urls:
        if not url or url in seen:
            continue
        seen.add(url)
        fname = preferred_name or os.path.basename(urllib.parse.urlparse(url).path)
        dest = os.path.join(out_dir, fname)
        if download_file(url, dest, label=label, force=force):
            return fname, dest, url
    return None, None, None


def main():
    parser = argparse.ArgumentParser(description="QT Diary 예배노트 — TinyASR 한국어 오프라인 모델 다운로더")
    parser.add_argument("--out", default=os.path.join("public", "models", "tinyasr"), help="저장 폴더 (기본: public/models/tinyasr)")
    parser.add_argument("--check", action="store_true", help="다운로드 없이 로컬 파일 상태만 점검")
    parser.add_argument("--force", action="store_true", help="기존 파일 덮어쓰기 재다운로드")
    args = parser.parse_args()

    out_dir = os.path.abspath(args.out)
    manifest_path = os.path.join(out_dir, "bundle_manifest.json")

    print("=" * 68)
    print("  QT Diary 예배노트 — TinyASR 한국어 오프라인 STT 에셋 설치기")
    print(f"  저장 경로: {out_dir}")
    print("=" * 68)

    if args.check:
        if not os.path.exists(manifest_path):
            print("  [FAIL] bundle_manifest.json 이 없습니다. 먼저 다운로드를 실행해 주세요.")
            sys.exit(1)
        mf = json.load(open(manifest_path, encoding="utf-8"))
        ok = True
        for k in ["koModel", "vadModel", "wasmFile"]:
            fn = mf.get("files", {}).get(k)
            fp = os.path.join(out_dir, fn) if fn else ""
            exists = bool(fn and os.path.exists(fp) and os.path.getsize(fp) > 1024)
            print(f"  [{'OK' if exists else 'MISSING':7s}] {k:10s}: {fn or '(없음)'}")
            if not exists:
                ok = False
        sys.exit(0 if ok else 1)

    os.makedirs(out_dir, exist_ok=True)
    models = resolve_models_from_hf()
    js_urls, wasm_urls = discover_web_wasm_assets()

    print("\n[1/4] 한국어 INT4 ASR 모델 (~36 MiB) 다운로드")
    ko_fn, ko_path, ko_url = try_download_candidates(
        models["ko"]["urls"], out_dir, models["ko"]["filename"], "한국어 INT4 모델 (ko)", force=args.force
    )

    print("\n[2/4] Silero VAD 음성구간 감지 모델 (~1.85 MiB) 다운로드")
    vad_fn, vad_path, vad_url = try_download_candidates(
        models["vad"]["urls"], out_dir, models["vad"]["filename"], "Silero VAD", force=args.force
    )

    print("\n[3/4] TinyPar 문단 분리 모델 (~0.7 MiB, 선택) 다운로드")
    par_fn, par_path, par_url = try_download_candidates(
        models["tinypar"]["urls"], out_dir, models["tinypar"]["filename"], "TinyPar 문단 분리", force=args.force
    )

    print("\n[4/4] 공식 WebAssembly 런타임 (.wasm / .js) 다운로드")
    wasm_fn, wasm_path, wasm_url = try_download_candidates(
        wasm_urls, out_dir, None, "TinyASR WebAssembly (.wasm)", force=args.force
    )
    glue_fn, glue_path, glue_url = try_download_candidates(
        js_urls, out_dir, None, "TinyASR JS 바인딩 (.js)", force=args.force
    )

    files_meta = {}
    sizes_meta = {}
    hashes_meta = {}
    for key, fn, fpath in [
        ("koModel", ko_fn, ko_path),
        ("vadModel", vad_fn, vad_path),
        ("tinyparModel", par_fn, par_path),
        ("wasmFile", wasm_fn, wasm_path),
        ("glueJsFile", glue_fn, glue_path),
    ]:
        if fn and fpath and os.path.exists(fpath):
            files_meta[key] = fn
            sizes_meta[key] = os.path.getsize(fpath)
            hashes_meta[key] = sha256_file(fpath)[:16]

    manifest = {
        "engine": "tinyasr",
        "version": "1.0",
        "language": "ko",
        "license": "Apache-2.0",
        "source": "https://github.com/dkaraush/tinyasr",
        "ready": bool(files_meta.get("koModel") and files_meta.get("wasmFile")),
        "files": files_meta,
        "sizes": sizes_meta,
        "sha256Prefix": hashes_meta,
    }
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print("\n" + "=" * 68)
    if manifest["ready"]:
        total_mb = sum(sizes_meta.values()) / (1024 * 1024)
        print(f"  ✅ 설치 완료! 총 {total_mb:.2f} MiB → public/models/tinyasr/")
        print("  → 이제 npm start 또는 npm run build 시 앱에 자동 내장됩니다.")
    else:
        print("  ⚠️ 일부 핵심 파일(koModel 또는 wasmFile)을 자동으로 받지 못했습니다.")
        print("     네트워크/방화벽을 확인하거나 https://dkaraush.github.io/tinyasr/web/ 에서")
        print("     .wasm/.js 파일을 public/models/tinyasr/ 에 넣고 --check 로 확인하세요.")
    print("=" * 68)


if __name__ == "__main__":
    main()
