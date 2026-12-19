#!/usr/bin/env python3
"""
해성교회 예배 자막·송출 스튜디오 Pro v10 — 4K 실사 예배 배경 로컬 캐싱 다운로더
- 별도 라이브러리 설치(pip install) 불필요 — Python 3 표준 라이브러리만 사용
- 16종 4K(3840x2160 UHD) 실사 배경 이미지를 public/worship_bg/ 폴더에 병렬 다운로드하고 manifest.json을 생성합니다.
- 다운로드 후에는 인터넷이 끊긴 예배당 PC에서도 0ms 4K 화질로 즉시 송출됩니다.
- [보너스] Pexels/Pixabay 등에서 무료 4K 루프 영상(.mp4)을 받아 public/worship_bg/grace_wave.mp4 처럼
  동일한 ID 이름으로 넣고 --verify를 실행하면 자동으로 4K MP4 루프 영상으로 승격 재생됩니다!

사용법 (QT_App 루트 PowerShell):
  python scripts/download_worship_backgrounds.py
  python scripts/download_worship_backgrounds.py --width 3840
  python scripts/download_worship_backgrounds.py --verify
"""

import argparse
import concurrent.futures
import json
import ssl
import sys
import time
import urllib.request
from pathlib import Path

BACKGROUNDS = [
    ("grace_wave", "은혜의 파도 (실사 바다 파도)", "1518837695005-2083093ee35b"),
    ("cross_glow", "십자가 빛 (예배당 광원)", "1438232992991-995b7058bbb3"),
    ("church_sanctuary", "교회 성전 빛 (예배당 건축)", "1548625149-fc4a29cf7092"),
    ("sunset_ocean", "노을빛 갈릴리 (황금빛 바다 파도)", "1505144808419-1957a94ca61e"),
    ("purple_rays", "보라 빛줄기 (우주/찬양 무드)", "1534447677768-be436bb09401"),
    ("forest_sun", "숲속 햇살 (안개 숲 햇빛)", "1448375240586-882707db888b"),
    ("night_aurora", "밤하늘 오로라 (별빛 하늘)", "1444703686981-a3abbc4d4fe3"),
    ("golden_embers", "금빛 먼지 (따뜻한 성경/기도)", "1504052434569-70ad5836ab65"),
    ("warm_candle", "따뜻한 촛불 (기도회 등불)", "1567696911980-2eed69a46042"),
    ("dawn_sky", "새벽 여명 (새벽 일출)", "1470252649378-9c29740c9fa8"),
    ("mountain_glory", "시내산 영광 (구름 위 설산)", "1464822759023-fed622ff2c3b"),
    ("olive_garden", "겟세마네 숲 (고요한 침엽수림)", "1511497584788-876760111969"),
    ("stained_glass", "스테인드글라스 (대성당 창)", "1586759657359-df2f2a0259be"),
    ("christmas_snow", "성탄 눈송이 (눈 내린 겨울 나무)", "1705034598432-1694e203cdf3"),
    ("spring_petals", "봄빛 꽃잎 (파스텔 봄꽃)", "1499002238440-d264edd596ec"),
    ("kids_clouds", "유치부 구름 (화사한 하늘)", "1507525428034-b723cf961d3e"),
]


def download_bg(bg_id: str, label: str, photo_id: str, out_dir: Path, width: int, force: bool) -> tuple:
    dest = out_dir / f"{bg_id}.jpg"
    if not force and dest.exists() and dest.stat().st_size > 10000:
        return (bg_id, label, "skip", dest.stat().st_size, "")

    url = f"https://images.unsplash.com/photo-{photo_id}?auto=format&fit=crop&w={width}&q=88"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) HaesungWorshipLive/10.0",
            "Accept": "image/jpeg,image/webp,*/*",
        },
    )
    ssl_ctx = ssl.create_default_context()
    last_err = ""
    for attempt in range(1, 4):
        try:
            with urllib.request.urlopen(req, timeout=25, context=ssl_ctx) as resp:
                data = resp.read()
                if len(data) < 5000:
                    raise ValueError(f"이미지 크기 비정상 ({len(data)} bytes)")
                dest.write_bytes(data)
                return (bg_id, label, "ok", len(data), "")
        except Exception as exc:
            last_err = str(exc)
            time.sleep(0.5 * attempt)
    return (bg_id, label, "fail", 0, last_err)


def write_manifest(out_dir: Path) -> Path:
    items = {}
    total_bytes = 0
    for bg_id, label, _ in BACKGROUNDS:
        img_name = ""
        vid_name = ""
        for ext in (".jpg", ".jpeg", ".png", ".webp"):
            p = out_dir / f"{bg_id}{ext}"
            if p.exists() and p.stat().st_size > 5000:
                img_name = p.name
                total_bytes += p.stat().st_size
                break
        for ext in (".mp4", ".webm"):
            p = out_dir / f"{bg_id}{ext}"
            if p.exists() and p.stat().st_size > 10000:
                vid_name = p.name
                total_bytes += p.stat().st_size
                break
        if img_name or vid_name:
            items[bg_id] = {"label": label, "image": img_name, "video": vid_name}

    manifest = {
        "version": "haesung_worship_bg_4k_v10",
        "generatedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
        "count": len(items),
        "totalBytes": total_bytes,
        "items": items,
    }
    m_path = out_dir / "manifest.json"
    m_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    return m_path


def main() -> int:
    parser = argparse.ArgumentParser(description="해성교회 예배 자막 스튜디오 4K 실사 배경 다운로더")
    parser.add_argument("--out", default="public/worship_bg", help="저장 폴더 (기본값: public/worship_bg)")
    parser.add_argument("--width", type=int, default=3840, help="다운로드 가로 해상도 (기본값: 3840 = 4K UHD)")
    parser.add_argument("--workers", type=int, default=6, help="병렬 스레드 수")
    parser.add_argument("--force", action="store_true", help="기존 파일 강제 덮어쓰기")
    parser.add_argument("--verify", action="store_true", help="다운로드 없이 로컬 JPG/MP4 점검 및 manifest.json 재생성")
    args = parser.parse_args()

    out_dir = Path(args.out).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.verify:
        m_path = write_manifest(out_dir)
        data = json.loads(m_path.read_text(encoding="utf-8"))
        print(f"[검증 완료] 등록된 4K 배경: {data['count']}개 | 총 용량: {data['totalBytes'] / (1024*1024):.2f} MB")
        print(f"매니페스트: {m_path}")
        return 0

    print(f"=== 해성교회 예배 자막 스튜디오 4K({args.width}px) 실사 배경 다운로드 시작 ===")
    print(f"저장 경로: {out_dir}\n")

    done = ok_cnt = skip_cnt = fail_cnt = total_bytes = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, min(10, args.workers))) as ex:
        futs = [
            ex.submit(download_bg, bg_id, label, pid, out_dir, args.width, args.force)
            for bg_id, label, pid in BACKGROUNDS
        ]
        for fut in concurrent.futures.as_completed(futs):
            bg_id, label, status, sz, err = fut.result()
            done += 1
            total_bytes += sz
            if status == "ok":
                ok_cnt += 1
            elif status == "skip":
                skip_cnt += 1
            else:
                fail_cnt += 1
                print(f"\n  [실패] {bg_id} ({label}) -> {err}")
            pct = int((done / len(BACKGROUNDS)) * 100)
            bar = "#" * (pct // 5) + "-" * (20 - pct // 5)
            sys.stdout.write(f"\r진행률 [{bar}] {pct:3d}% ({done}/{len(BACKGROUNDS)}) | 신규 {ok_cnt} · 기존 {skip_cnt} · 실패 {fail_cnt}")
            sys.stdout.flush()

    print("\n")
    m_path = write_manifest(out_dir)
    print(f"=== 완료 === 총 {total_bytes / (1024*1024):.2f} MB | {m_path}")
    print("앱을 새로고침하면 오프라인에서도 4K 실사 + 60fps 실시간 모션 배경이 즉시 송출됩니다!")
    return 0 if fail_cnt == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
