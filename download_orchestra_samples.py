# download_orchestra_samples.py
# 무료 오픈소스 오케스트라 · 밴드 HD 멀티샘플(MusyngKite SoundFont MP3) 자동 다운로더
# 실행 방법: python download_orchestra_samples.py
# 저장된 'haesung_orchestra_samples' 폴더를 앱의 [PC샘플] 버튼으로 선택하면 오프라인에서도 HD 음질로 바로 인식됩니다.

import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

# 저장할 폴더 경로 (현재 위치 아래 haesung_orchestra_samples)
OUT_DIR = Path("haesung_orchestra_samples")

# 듀얼 CDN (1순위 실패 시 2순위 자동 폴백)
CDN_BASES = [
    "https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/MusyngKite",
    "https://gleitz.github.io/midi-js-soundfonts/MusyngKite",
]

SF_NOTE_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]

# HaesungOrchestraArrangerStudio.js의 [PC샘플] 파일명 규칙과 100% 일치
INSTRUMENT_SPECS = {
    "piano":   ("acoustic_grand_piano-mp3",  [48, 52, 55, 60, 64, 67, 72, 76, 79, 84]),
    "bass":    ("electric_bass_finger-mp3",  [36, 38, 41, 43, 45, 48, 50]),
    "guitar":  ("acoustic_guitar_nylon-mp3", [48, 52, 55, 60, 64, 67, 72]),
    "violin":  ("violin-mp3",                [64, 67, 69, 72, 76, 79, 84]),
    "string":  ("string_ensemble_1-mp3",     [55, 60, 64, 67, 72, 76, 79]),
    "viola":   ("viola-mp3",                 [48, 52, 55, 60, 64, 67]),
    "cello":   ("cello-mp3",                 [36, 40, 43, 48, 52, 55, 60]),
    "flute":   ("flute-mp3",                 [67, 72, 76, 79, 84, 88]),
    "horn":    ("french_horn-mp3",           [48, 53, 57, 60, 65, 69, 72]),
    "harp":    ("orchestral_harp-mp3",       [55, 60, 64, 67, 72, 76, 79, 84]),
    "timpani": ("timpani-mp3",               [36, 41, 43, 48]),
}


def midi_to_note_name(midi: int) -> str:
    oct_num = (midi // 12) - 1
    note = SF_NOTE_NAMES[midi % 12]
    return f"{note}{oct_num}"


def download_one(inst_key: str, sf_folder: str, midi: int) -> tuple[bool, str]:
    note_name = midi_to_note_name(midi)
    out_file = OUT_DIR / f"{inst_key}_{note_name}.mp3"
    if out_file.exists() and out_file.stat().st_size > 1000:
        return True, f"[건너뜀] {out_file.name}"

    headers = {"User-Agent": "Mozilla/5.0"}
    last_err = ""
    for base in CDN_BASES:
        url = f"{base}/{sf_folder}/{note_name}.mp3"
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = resp.read()
                if len(data) > 500:
                    out_file.write_bytes(data)
                    return True, f"[완료] {out_file.name} ({len(data) // 1024}KB)"
        except Exception as e:
            last_err = str(e)
    return False, f"[실패] {out_file.name} ({last_err})"


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    tasks = []
    for inst_key, (sf_folder, midis) in INSTRUMENT_SPECS.items():
        for m in midis:
            tasks.append((inst_key, sf_folder, m))

    print(f"=== 무료 오케스트라·악기 HD 샘플 다운로드 시작 (총 {len(tasks)}개) ===")
    print(f"저장 폴더: {OUT_DIR.resolve()}\n")

    ok_cnt = 0
    fail_cnt = 0
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(download_one, k, f, m) for k, f, m in tasks]
        for idx, fut in enumerate(as_completed(futures), 1):
            ok, msg = fut.result()
            if ok:
                ok_cnt += 1
            else:
                fail_cnt += 1
            print(f"({idx:2d}/{len(tasks)}) {msg}")

    print("\n" + "=" * 56)
    print(f"다운로드 완료! 성공: {ok_cnt}개 / 실패: {fail_cnt}개")
    print(f"저장 경로: {OUT_DIR.resolve()}")
    print("앱의 [오케스트라 · 악보편곡] → [PC샘플] 버튼으로 위 폴더를 선택하세요.")
    print("=" * 56)


if __name__ == "__main__":
    main()
