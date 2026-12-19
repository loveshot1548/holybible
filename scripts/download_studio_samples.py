#!/usr/bin/env python3
"""
해성교회 뮤직 스튜디오 Grand Worship v6.0 — 무료 오픈소스 멀티샘플 자동 다운로더
- 별도 라이브러리 설치(pip install) 불필요 — Python 3.9+ 표준 라이브러리만 사용
- 출처(모두 무료 오픈소스 / 비상업·예배 사용 가능):
  1) Salamander Grand Piano (Yamaha C5 실제 녹음, CC-BY 3.0)
  2) MusyngKite SoundFont Multi-Samples (로즈 EP · 스틸/나일론 통기타 · 클린/드라이브 일렉기타 · 핑거/픽 베이스 · 웜 워십 패드, MIT/PD)
  3) Tone.js Acoustic Drum Kit (실제 어쿠스틱 킥·스네어·하이햇·탐, MIT)

사용법 (Windows PowerShell / 프로젝트 루트 폴더에서 실행):
  python scripts/download_studio_samples.py
  python scripts/download_studio_samples.py --out public/samples --workers 8
  python scripts/download_studio_samples.py --instruments piano_grand,drums,acoustic_steel
  python scripts/download_studio_samples.py --verify
"""

import argparse
import concurrent.futures
import json
import ssl
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]

MUSYNG_CDN = "https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/MusyngKite"
SALAMANDER_CDN = "https://tonejs.github.io/audio/salamander"
TONE_DRUMS_CDN = "https://tonejs.github.io/audio/drum-samples/acoustic-kit"


def midi_to_flat_name(midi: int) -> str:
    octave = (midi // 12) - 1
    return f"{FLAT_NAMES[midi % 12]}{octave}"


def build_sample_manifest_spec() -> dict:
    """WorshipAudioEngine.js의 SAMPLE_BANK_SPECS와 100% 동일한 14대 대예배 스튜디오 악기 뱅크 정의"""
    return {
        "piano_grand": {
            "label": "Salamander C5 Grand Piano",
            "files": [
                ("C2.mp3", f"{SALAMANDER_CDN}/C2.mp3"),
                ("Fs2.mp3", f"{SALAMANDER_CDN}/Fs2.mp3"),
                ("C3.mp3", f"{SALAMANDER_CDN}/C3.mp3"),
                ("Fs3.mp3", f"{SALAMANDER_CDN}/Fs3.mp3"),
                ("C4.mp3", f"{SALAMANDER_CDN}/C4.mp3"),
                ("Fs4.mp3", f"{SALAMANDER_CDN}/Fs4.mp3"),
                ("C5.mp3", f"{SALAMANDER_CDN}/C5.mp3"),
                ("Fs5.mp3", f"{SALAMANDER_CDN}/Fs5.mp3"),
                ("C6.mp3", f"{SALAMANDER_CDN}/C6.mp3"),
            ],
        },
        "piano_rhodes": {
            "label": "MusyngKite Vintage Rhodes EP",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/electric_piano_1-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [48, 52, 55, 60, 64, 67, 72, 76, 79]
            ],
        },
        "bass_finger": {
            "label": "MusyngKite Electric Bass (Finger)",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/electric_bass_finger-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [28, 31, 36, 40, 43, 48, 52]
            ],
        },
        "bass_pick": {
            "label": "MusyngKite Electric Bass (Pick)",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/electric_bass_pick-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [28, 31, 36, 40, 43, 48, 52]
            ],
        },
        "acoustic_steel": {
            "label": "MusyngKite Acoustic Guitar (Steel)",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/acoustic_guitar_steel-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [40, 45, 50, 55, 60, 64, 69, 74]
            ],
        },
        "acoustic_nylon": {
            "label": "MusyngKite Acoustic Guitar (Nylon)",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/acoustic_guitar_nylon-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [40, 45, 50, 55, 60, 64, 69, 74]
            ],
        },
        "electric_clean": {
            "label": "MusyngKite Electric Guitar (Clean)",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/electric_guitar_clean-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [45, 50, 55, 60, 64, 69, 74, 79]
            ],
        },
        "electric_crunch": {
            "label": "MusyngKite Electric Guitar (Overdrive)",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/overdriven_guitar-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [45, 50, 55, 60, 64, 69, 74, 79]
            ],
        },
        "synth_warm": {
            "label": "MusyngKite Warm Worship Pad",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/pad_2_warm-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [48, 55, 60, 67, 72, 79]
            ],
        },
        "strings_ensemble": {
            "label": "MusyngKite Orchestra String Ensemble",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/string_ensemble_1-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [48, 52, 55, 60, 64, 67, 72, 76, 79]
            ],
        },
        "choir_aahs": {
            "label": "MusyngKite Sanctuary Choir Aahs",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/choir_aahs-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [48, 52, 55, 60, 64, 67, 72, 76]
            ],
        },
        "organ_pipe": {
            "label": "MusyngKite Grand Sanctuary Pipe Organ",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/church_organ-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [36, 43, 48, 55, 60, 67, 72, 79]
            ],
        },
        "organ_hammond": {
            "label": "MusyngKite Gospel Hammond B3 Organ",
            "files": [
                (f"{midi_to_flat_name(m)}.mp3", f"{MUSYNG_CDN}/drawbar_organ-mp3/{midi_to_flat_name(m)}.mp3")
                for m in [48, 52, 55, 60, 64, 67, 72, 76]
            ],
        },
        "drums": {
            "label": "Tone.js Acoustic Studio Drum Kit",
            "files": [
                ("kick.mp3", f"{TONE_DRUMS_CDN}/kick.mp3"),
                ("snare.mp3", f"{TONE_DRUMS_CDN}/snare.mp3"),
                ("hihat.mp3", f"{TONE_DRUMS_CDN}/hihat.mp3"),
                ("tom1.mp3", f"{TONE_DRUMS_CDN}/tom1.mp3"),
                ("tom3.mp3", f"{TONE_DRUMS_CDN}/tom3.mp3"),
            ],
        },
    }


def download_one(bank_key: str, filename: str, url: str, out_dir: Path, force: bool, timeout: int = 20) -> tuple:
    dest = out_dir / bank_key / filename
    dest.parent.mkdir(parents=True, exist_ok=True)

    if not force and dest.exists() and dest.stat().st_size > 512:
        return (bank_key, filename, "skip", dest.stat().st_size, "")

    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) HaesungMusicStudio/2.0",
            "Accept": "*/*",
        },
    )
    ssl_ctx = ssl.create_default_context()
    last_err = ""

    for attempt in range(1, 4):
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=ssl_ctx) as resp:
                data = resp.read()
                if len(data) < 512:
                    raise ValueError(f"응답 크기 비정상 ({len(data)} bytes)")
                dest.write_bytes(data)
                return (bank_key, filename, "ok", len(data), "")
        except Exception as exc:
            last_err = str(exc)
            time.sleep(0.5 * attempt)

    return (bank_key, filename, "fail", 0, last_err)


def write_manifest(out_dir: Path, spec: dict) -> Path:
    banks = {}
    total_files = 0
    total_bytes = 0
    for bank_key in spec.keys():
        bdir = out_dir / bank_key
        if not bdir.exists():
            continue
        files = sorted(
            f.name
            for f in bdir.iterdir()
            if f.is_file() and f.suffix.lower() in {".mp3", ".wav", ".ogg"} and f.stat().st_size > 512
        )
        if files:
            banks[bank_key] = files
            total_files += len(files)
            total_bytes += sum((bdir / fn).stat().st_size for fn in files)

    manifest = {
        "version": "haesung_samples_v3",
        "generatedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
        "totalFiles": total_files,
        "totalBytes": total_bytes,
        "banks": banks,
    }
    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    return manifest_path


def main() -> int:
    parser = argparse.ArgumentParser(description="해성교회 뮤직 스튜디오 무료 멀티샘플 다운로더")
    parser.add_argument("--out", default="public/samples", help="저장 폴더 경로 (기본값: public/samples)")
    parser.add_argument("--instruments", default="all", help="다운로드할 뱅크 목록 (쉼표 구분, 기본값: all)")
    parser.add_argument("--workers", type=int, default=8, help="병렬 다운로드 스레드 수 (기본값: 8)")
    parser.add_argument("--force", action="store_true", help="기존 파일이 있어도 강제 재다운로드")
    parser.add_argument("--verify", action="store_true", help="다운로드 없이 로컬 샘플 무결성만 점검")
    args = parser.parse_args()

    spec = build_sample_manifest_spec()
    out_dir = Path(args.out).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.instruments.strip().lower() == "all":
        selected_keys = list(spec.keys())
    else:
        selected_keys = [k.strip() for k in args.instruments.split(",") if k.strip() in spec]
        if not selected_keys:
            print(f"[오류] 유효한 악기 키가 없습니다. 사용 가능: {', '.join(spec.keys())}")
            return 1

    if args.verify:
        missing = 0
        ok = 0
        for bk in selected_keys:
            for fn, _ in spec[bk]["files"]:
                p = out_dir / bk / fn
                if p.exists() and p.stat().st_size > 512:
                    ok += 1
                else:
                    missing += 1
                    print(f"  [누락] {bk}/{fn}")
        m_path = write_manifest(out_dir, spec)
        print(f"\n[검증 완료] 정상: {ok}개 | 누락: {missing}개 | manifest: {m_path}")
        return 0 if missing == 0 else 2

    jobs = []
    for bk in selected_keys:
        for fn, url in spec[bk]["files"]:
            jobs.append((bk, fn, url))

    print(f"=== 해성교회 뮤직 스튜디오 무료 멀티샘플 다운로드 시작 ===")
    print(f"저장 경로 : {out_dir}")
    print(f"대상 뱅크 : {len(selected_keys)}개 ({len(jobs)}개 오디오 파일)\n")

    done = 0
    ok_cnt = 0
    skip_cnt = 0
    fail_cnt = 0
    total_bytes = 0

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, min(16, args.workers))) as ex:
        futs = [ex.submit(download_one, bk, fn, url, out_dir, args.force) for bk, fn, url in jobs]
        for fut in concurrent.futures.as_completed(futs):
            bk, fn, status, sz, err = fut.result()
            done += 1
            total_bytes += sz
            if status == "ok":
                ok_cnt += 1
            elif status == "skip":
                skip_cnt += 1
            else:
                fail_cnt += 1
                print(f"  [실패] {bk}/{fn} -> {err}")

            pct = int((done / len(jobs)) * 100)
            bar = "#" * (pct // 5) + "-" * (20 - pct // 5)
            sys.stdout.write(f"\r진행률 [{bar}] {pct:3d}% ({done}/{len(jobs)}) | 신규 {ok_cnt} · 기존 {skip_cnt} · 실패 {fail_cnt}")
            sys.stdout.flush()

    print("\n")
    m_path = write_manifest(out_dir, spec)
    print(f"=== 다운로드 완료 ===")
    print(f"총 용량  : {total_bytes / (1024 * 1024):.2f} MB")
    print(f"매니페스트: {m_path}")
    print("이제 React 앱을 실행하면 자동으로 [LOCAL HD] 모드로 실제 악기 원음이 재생됩니다!")
    return 0 if fail_cnt == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
