# restore_haesung.py
# 프로젝트 루트 폴더(package.json / src 폴더가 있는 곳)에서 실행:
#   python restore_haesung.py
#
# 커밋하지 않고 덮어써진 HaesungMusicStudio.js / HaesungWorshipLive.js (및 기타 Haesung*.js)의
# 진짜 원본을 PC 내부의 5가지 실제 흔적에서 자동 탐색해 안전하게 원복합니다:
#   1) VS Code / Cursor / Windsurf 로컬 히스토리 (%APPDATA%\Code\User\History)
#   2) Git HEAD (이전에 한 번이라도 커밋된 경우)
#   3) React 개발 서버 캐시 (node_modules/.cache/babel-loader/*.json.gz 소스맵)
#   4) 프로덕션 빌드 소스맵 (build/static/js/*.map)
#   5) Downloads / Desktop 폴더의 이전 .js / .zip 백업
# ※ 복구 전 현재 파일은 _recovery_backup/ 폴더에 자동 보관되며 절대 함부로 삭제하지 않습니다.

import os
import sys
import json
import gzip
import glob
import shutil
import zipfile
import urllib.parse
import subprocess
from datetime import datetime

TARGETS = [
    "src/pages/HaesungMusicStudio.js",
    "src/pages/HaesungWorshipLive.js",
    "src/components/HaesungAudioEngine.js",
    "src/components/HaesungVjCanvas.js",
    "src/components/HaesungGuitarHero.js",
]

OVERWRITE_SIGNATURES = [
    "Haesung Pro Audio DSP Engine",
    "Shared Ultra-HD 60fps Audio-Reactive Neon",
    "Interactive Guitar Rhythm Highway + Scrolling 6-String TAB",
    "Haesung Pro Music & Neon Worship VJ Studio",
    "Haesung & Blossom Pro Worship Subtitle",
]


def is_overwritten_pack(text: str) -> bool:
    head = text[:900]
    return any(sig in head for sig in OVERWRITE_SIGNATURES)


def fmt_time(ts_sec: float) -> str:
    try:
        if not ts_sec:
            return "시간미상"
        return datetime.fromtimestamp(ts_sec).strftime("%Y-%m-%d %H:%M:%S")
    except Exception:
        return "시간미상"


def search_vscode_history(target_rel: str):
    """1) VS Code / Cursor / Windsurf 로컬 히스토리 전수 검색"""
    found = []
    basename = os.path.basename(target_rel).lower()
    appdata = os.environ.get("APPDATA", "")
    home = os.path.expanduser("~")
    history_roots = [
        os.path.join(appdata, "Code", "User", "History"),
        os.path.join(appdata, "Cursor", "User", "History"),
        os.path.join(appdata, "Windsurf", "User", "History"),
        os.path.join(appdata, "Code - Insiders", "User", "History"),
        os.path.join(home, ".config", "Code", "User", "History"),
        os.path.join(home, "Library", "Application Support", "Code", "User", "History"),
    ]

    for root in history_roots:
        if not os.path.isdir(root):
            continue
        editor_name = os.path.basename(os.path.dirname(os.path.dirname(root)))
        for dirpath, _, filenames in os.walk(root):
            if "entries.json" not in filenames:
                continue
            entries_path = os.path.join(dirpath, "entries.json")
            try:
                with open(entries_path, "r", encoding="utf-8", errors="ignore") as f:
                    meta = json.load(f)
            except Exception:
                continue

            res_uri = urllib.parse.unquote(str(meta.get("resource", "")))
            if not res_uri.lower().endswith(basename):
                continue

            for ent in meta.get("entries", []):
                eid = ent.get("id")
                ts_ms = ent.get("timestamp", 0)
                if not eid:
                    continue
                snap_path = os.path.join(dirpath, eid)
                if not os.path.isfile(snap_path):
                    continue
                try:
                    content = open(snap_path, "r", encoding="utf-8", errors="ignore").read()
                except Exception:
                    continue
                if len(content.strip()) < 50 or is_overwritten_pack(content):
                    continue
                found.append({
                    "source": f"{editor_name} 로컬 히스토리",
                    "timestamp": ts_ms / 1000.0 if ts_ms else os.path.getmtime(snap_path),
                    "size": len(content.encode("utf-8")),
                    "lines": len(content.splitlines()),
                    "content": content,
                    "detail": res_uri,
                })
    return found


def search_git_history(target_rel: str):
    """2) Git HEAD 직전 커밋 검색"""
    found = []
    try:
        r = subprocess.run(
            ["git", "show", f"HEAD:{target_rel}"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="ignore",
            timeout=5,
        )
        if r.returncode == 0 and len(r.stdout.strip()) > 50 and not is_overwritten_pack(r.stdout):
            ts_r = subprocess.run(
                ["git", "log", "-1", "--format=%ct", "HEAD", "--", target_rel],
                capture_output=True,
                text=True,
                timeout=5,
            )
            ts = float(ts_r.stdout.strip()) if ts_r.returncode == 0 and ts_r.stdout.strip().isdigit() else 0.0
            found.append({
                "source": "Git HEAD (직전 커밋)",
                "timestamp": ts,
                "size": len(r.stdout.encode("utf-8")),
                "lines": len(r.stdout.splitlines()),
                "content": r.stdout,
                "detail": f"HEAD:{target_rel}",
            })
    except Exception:
        pass
    return found


def search_babel_cache(target_rel: str):
    """3) CRA 개발서버 node_modules/.cache/babel-loader/*.json.gz 캐시에서 원본 소스 추출"""
    found = []
    cache_dir = os.path.join("node_modules", ".cache", "babel-loader")
    if not os.path.isdir(cache_dir):
        return found
    basename = os.path.basename(target_rel).lower()
    for p in glob.glob(os.path.join(cache_dir, "*.json.gz")):
        try:
            with gzip.open(p, "rt", encoding="utf-8", errors="ignore") as f:
                obj = json.load(f)
            smap = obj.get("map") if isinstance(obj, dict) else None
            if not isinstance(smap, dict):
                continue
            sources = smap.get("sources") or []
            contents = smap.get("sourcesContent") or []
            for idx, src_name in enumerate(sources):
                if str(src_name).lower().replace("\\", "/").endswith(basename) and idx < len(contents):
                    text = contents[idx]
                    if isinstance(text, str) and len(text.strip()) > 50 and not is_overwritten_pack(text):
                        found.append({
                            "source": "Babel 개발 캐시 (.cache/babel-loader)",
                            "timestamp": os.path.getmtime(p),
                            "size": len(text.encode("utf-8")),
                            "lines": len(text.splitlines()),
                            "content": text,
                            "detail": p,
                        })
        except Exception:
            continue
    return found


def search_build_sourcemaps(target_rel: str):
    """4) build/static/js/*.map 소스맵에서 원본 추출"""
    found = []
    basename = os.path.basename(target_rel).lower()
    for mp in glob.glob(os.path.join("build", "static", "js", "*.map")):
        try:
            with open(mp, "r", encoding="utf-8", errors="ignore") as f:
                smap = json.load(f)
            sources = smap.get("sources") or []
            contents = smap.get("sourcesContent") or []
            for idx, src_name in enumerate(sources):
                if str(src_name).lower().replace("\\", "/").endswith(basename) and idx < len(contents):
                    text = contents[idx]
                    if isinstance(text, str) and len(text.strip()) > 50 and not is_overwritten_pack(text):
                        found.append({
                            "source": "build 소스맵 (.js.map)",
                            "timestamp": os.path.getmtime(mp),
                            "size": len(text.encode("utf-8")),
                            "lines": len(text.splitlines()),
                            "content": text,
                            "detail": mp,
                        })
        except Exception:
            continue
    return found


def search_downloads_and_zips(target_rel: str):
    """5) Downloads / Desktop / 현재 폴더의 이전 .js 및 .zip 백업 검색"""
    found = []
    basename = os.path.basename(target_rel).lower()
    stem = os.path.splitext(basename)[0]
    home = os.path.expanduser("~")
    scan_dirs = [
        os.path.join(home, "Downloads"),
        os.path.join(home, "Desktop"),
        os.getcwd(),
    ]
    seen_paths = set()
    for d in scan_dirs:
        if not os.path.isdir(d):
            continue
        for p in glob.glob(os.path.join(d, f"*{stem}*.js")):
            ap = os.path.abspath(p)
            if ap in seen_paths or ap == os.path.abspath(target_rel):
                continue
            seen_paths.add(ap)
            try:
                text = open(p, "r", encoding="utf-8", errors="ignore").read()
                if len(text.strip()) > 50 and not is_overwritten_pack(text):
                    found.append({
                        "source": "로컬 백업 파일",
                        "timestamp": os.path.getmtime(p),
                        "size": len(text.encode("utf-8")),
                        "lines": len(text.splitlines()),
                        "content": text,
                        "detail": p,
                    })
            except Exception:
                continue
        for zp in glob.glob(os.path.join(d, "*.zip")):
            if "Haesung_MusicVJ_WorshipLive_Pro_Pack" in os.path.basename(zp):
                continue
            ap = os.path.abspath(zp)
            if ap in seen_paths:
                continue
            seen_paths.add(ap)
            try:
                with zipfile.ZipFile(zp, "r") as zf:
                    for name in zf.namelist():
                        if name.lower().replace("\\", "/").endswith(basename):
                            text = zf.read(name).decode("utf-8", errors="ignore")
                            if len(text.strip()) > 50 and not is_overwritten_pack(text):
                                found.append({
                                    "source": f"ZIP 백업 ({os.path.basename(zp)})",
                                    "timestamp": os.path.getmtime(zp),
                                    "size": len(text.encode("utf-8")),
                                    "lines": len(text.splitlines()),
                                    "content": text,
                                    "detail": f"{zp}::{name}",
                                })
            except Exception:
                continue
    return found


def backup_current(target_rel: str, backup_root: str):
    if os.path.isfile(target_rel):
        dst = os.path.join(backup_root, target_rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(target_rel, dst)


def main():
    print("=" * 70)
    print("  해성교회 원본 파일 5중 자동 복구기 (VS Code / Git / Babel / Build / ZIP)")
    print("=" * 70)
    print(f"작업 폴더: {os.getcwd()}\n")

    if not os.path.isdir("src"):
        print("[주의] 현재 폴더에 'src' 폴더가 없습니다.")
        print("프로젝트 루트 폴더(package.json과 src 폴더가 있는 곳)에서 실행해 주세요.")
        sys.exit(1)

    backup_root = os.path.join("_recovery_backup", datetime.now().strftime("%Y%m%d_%H%M%S"))
    restored_count = 0

    for target_rel in TARGETS:
        print(f"\n▶ 탐색 중: {target_rel}")
        candidates = []
        candidates.extend(search_vscode_history(target_rel))
        candidates.extend(search_git_history(target_rel))
        candidates.extend(search_babel_cache(target_rel))
        candidates.extend(search_build_sourcemaps(target_rel))
        candidates.extend(search_downloads_and_zips(target_rel))

        dedup = {}
        for c in candidates:
            sig = (c["size"], c["content"][:200], c["content"][-200:])
            if sig not in dedup or c["timestamp"] > dedup[sig]["timestamp"]:
                dedup[sig] = c
        ranked = sorted(dedup.values(), key=lambda x: x["timestamp"], reverse=True)

        if not ranked:
            print("  - 복구 가능한 이전 원본 이력이 없습니다.")
            continue

        print(f"  ✓ 진짜 원본 후보 {len(ranked)}건 발견:")
        for idx, c in enumerate(ranked[:8], 1):
            print(f"    [{idx}] {fmt_time(c['timestamp'])} | {c['lines']:5d}줄 ({c['size']:,}B) | {c['source']}")

        ans = input("  → [1]번(최신 원본)으로 복구할까요? (Enter=1번 복구 / 번호 입력 / s=건너뛰기): ").strip().lower()
        if ans == "s":
            print("  - 건너뜀")
            continue

        pick = ranked[0]
        if ans.isdigit():
            n = int(ans)
            if 1 <= n <= min(8, len(ranked)):
                pick = ranked[n - 1]

        backup_current(target_rel, backup_root)
        os.makedirs(os.path.dirname(target_rel), exist_ok=True)
        with open(target_rel, "w", encoding="utf-8") as f:
            f.write(pick["content"])
        restored_count += 1
        print(f"  ✅ 원복 완료: {target_rel} ({pick['lines']}줄, 출처: {pick['source']})")

    print("\n" + "=" * 70)
    print(f"총 {restored_count}개 파일 원복 완료! (직전 파일은 {backup_root} 에 안전 보관됨)")
    print("=" * 70)


if __name__ == "__main__":
    main()