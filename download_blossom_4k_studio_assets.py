#!/usr/bin/env python3
"""
블라썸토퍼 4K 실사 스튜디오 배경 에셋 자동 다운로더
실행: python download_blossom_4k_studio_assets.py
결과: public/assets/blossom-studio/ 폴더에 4K급 실사 배경 6종 + manifest.json 생성
- Unsplash 상업용 무료 고해상도 실사 사진(대리석, 린넨, 라임워시, 원목, 햇살 벽면, 다크 갤러리)을 다운로드합니다.
- 앱의 [인스타·릴스 홍보물] 화면을 열면 자동으로 4K 실사 배경 프리셋에 등록됩니다.
"""
import os
import json
import urllib.request

OUT_DIR = os.path.join("public", "assets", "blossom-studio")

REAL_4K_BACKDROPS = [
    {
        "id": "real_travertine",
        "name": "4K 트래버틴 대리석",
        "filename": "bg_travertine_4k.jpg",
        "url": "https://images.unsplash.com/photo-1618221118493-9cfa1a1c00da?auto=format&fit=crop&w=2400&q=92",
        "accent": "#8C6D53",
        "dark": False
    },
    {
        "id": "real_linen",
        "name": "4K 내추럴 린넨",
        "filename": "bg_linen_4k.jpg",
        "url": "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=2400&q=92",
        "accent": "#C47B6A",
        "dark": False
    },
    {
        "id": "real_plaster",
        "name": "4K 성수 라임워시",
        "filename": "bg_plaster_4k.jpg",
        "url": "https://images.unsplash.com/photo-1557683311-eac922347aa1?auto=format&fit=crop&w=2400&q=92",
        "accent": "#0F766E",
        "dark": False
    },
    {
        "id": "real_oak",
        "name": "4K 화이트 오크 테이블",
        "filename": "bg_oak_4k.jpg",
        "url": "https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=2400&q=92",
        "accent": "#9A6B4C",
        "dark": False
    },
    {
        "id": "real_sunlight",
        "name": "4K 창가 자연광 벽면",
        "filename": "bg_sunlight_4k.jpg",
        "url": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=2400&q=92",
        "accent": "#C47B6A",
        "dark": False
    },
    {
        "id": "real_slate",
        "name": "4K 다크 갤러리 석재",
        "filename": "bg_slate_4k.jpg",
        "url": "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=2400&q=92",
        "accent": "#D4AF37",
        "dark": True
    }
]

def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    manifest = {"backdrops": []}
    headers = {"User-Agent": "Mozilla/5.0 (BlossomAtelier4KDownloader/1.0)"}

    print(f"[블라썸 아틀리에] 4K 실사 스튜디오 배경 다운로드 시작 -> {OUT_DIR}")
    for item in REAL_4K_BACKDROPS:
        dst = os.path.join(OUT_DIR, item["filename"])
        try:
            req = urllib.request.Request(item["url"], headers=headers)
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = resp.read()
            with open(dst, "wb") as f:
                f.write(data)
            manifest["backdrops"].append({
                "id": item["id"],
                "name": item["name"],
                "url": f"/assets/blossom-studio/{item['filename']}",
                "accent": item["accent"],
                "dark": item["dark"]
            })
            print(f"  [OK] {item['filename']:22s} ({len(data):>9,} bytes)")
        except Exception as e:
            print(f"  [SKIP] {item['filename']} 다운로드 실패: {e}")

    man_path = os.path.join(OUT_DIR, "manifest.json")
    with open(man_path, "w", encoding="utf-8") as mf:
        json.dump(manifest, mf, indent=2, ensure_ascii=False)
    print(f"\n완료! {len(manifest['backdrops'])}종 4K 실사 배경 등록됨 ({man_path})")

if __name__ == "__main__":
    main()
