#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
블라썸토퍼 무료 상업용 폰트 46종 자동 다운로더 (한글/영문 캘리그라피 · 볼드 토퍼 · 그래픽 이펙트)
- 별도 라이브러리(pip) 설치 불필요 (Python 3 표준 라이브러리만 사용)
- SIL OFL / Apache 2.0 100% 상업적 이용 무료 폰트만 엄선
- 실행 결과:
  1) public/fonts/ttf/*.ttf        -> React 웹 + Windows 10(일러스트/실루엣 스튜디오) 설치 겸용!
  2) public/fonts/blossom-fonts.css -> 앱 전역 자동 로드용 CSS
  3) public/fonts/manifest.json     -> 앱 폰트 카탈로그 JSON
  4) public/fonts/preview.html      -> 브라우저에서 46종 글자도안 한눈에 미리보기
"""

import os
import re
import json
import urllib.request
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed

OUT_DIR = os.path.join("public", "fonts")
TTF_DIR = os.path.join(OUT_DIR, "ttf")

FONT_CATALOG = [
    # 1. 한글 캘리그라피 · 손글씨 (12종)
    {"family": "East Sea Dokdo", "ko": "동해독도 (힘있는 붓캘리)", "cat": "ko_calli", "topper": 5, "sample": "생일 축하해"},
    {"family": "Yeon Sung", "ko": "연성체 (부드러운 붓펜)", "cat": "ko_calli", "topper": 5, "sample": "사랑하는 엄마"},
    {"family": "Nanum Brush Script", "ko": "나눔손글씨 붓", "cat": "ko_calli", "topper": 4, "sample": "꽃길만 걸어요"},
    {"family": "Nanum Pen Script", "ko": "나눔손글씨 펜", "cat": "ko_calli", "topper": 3, "sample": "오늘도 빛나는 너"},
    {"family": "Dokdo", "ko": "독도체 (거친 붓터치)", "cat": "ko_calli", "topper": 4, "sample": "블라썸토퍼"},
    {"family": "Hi Melody", "ko": "하이멜로디 (둥근 손글씨)", "cat": "ko_calli", "topper": 4, "sample": "우리 아기 백일"},
    {"family": "Gamja Flower", "ko": "감자꽃 (아기자기 손글씨)", "cat": "ko_calli", "topper": 4, "sample": "행복한 하루"},
    {"family": "Poor Story", "ko": "서툰이야기 (동화 감성)", "cat": "ko_calli", "topper": 4, "sample": "첫 돌 축하해"},
    {"family": "Single Day", "ko": "싱글데이 (깔끔한 캘리)", "cat": "ko_calli", "topper": 4, "sample": "함께해서 행복해"},
    {"family": "Gaegu", "ko": "개구 (발랄한 키즈 토퍼)", "cat": "ko_calli", "topper": 4, "sample": "신나는 여행"},
    {"family": "Cute Font", "ko": "큐트폰트 (케이크 토퍼)", "cat": "ko_calli", "topper": 4, "sample": "해피 버스데이"},
    {"family": "Dongle", "ko": "동글 (몽글몽글 굵은체)", "cat": "ko_calli", "topper": 5, "sample": "사랑해요 아빠"},

    # 2. 한글 볼드 · 토퍼 컷팅 추천 · 감성 명조 (10종)
    {"family": "Black Han Sans", "ko": "검은고딕 (볼드 토퍼 1티어)", "cat": "ko_bold", "topper": 5, "sample": "환갑 축하드려요"},
    {"family": "Jua", "ko": "주아체 (안 끊기는 컷팅체)", "cat": "ko_bold", "topper": 5, "sample": "용돈 여기있어요"},
    {"family": "Do Hyeon", "ko": "도현체 (레트로 볼드)", "cat": "ko_bold", "topper": 5, "sample": "퇴사 축하해"},
    {"family": "Gasoek One", "ko": "가석원 (초극굵기 그래픽)", "cat": "ko_bold", "topper": 5, "sample": "대박 기원"},
    {"family": "Bagel Fat One", "ko": "베이글팻원 (통통 버블팝)", "cat": "ko_bold", "topper": 5, "sample": "파티 타임"},
    {"family": "Moirai One", "ko": "모이라이원 (아트 그래픽)", "cat": "ko_bold", "topper": 4, "sample": "블라썸 아틀리에"},
    {"family": "Diphylleia", "ko": "디필레이아 (우아한 감성)", "cat": "ko_bold", "topper": 4, "sample": "감사와 축복"},
    {"family": "Hahmlet", "ko": "함렛 (에디토리얼 세리프)", "cat": "ko_bold", "topper": 4, "sample": "결혼 기념일"},
    {"family": "Gowun Batang", "ko": "고운바탕 (고급 청첩장)", "cat": "ko_bold", "topper": 4, "sample": "소중한 당신께"},
    {"family": "Gowun Dodum", "ko": "고운돋움 (모던 깔끔체)", "cat": "ko_bold", "topper": 4, "sample": "블라썸토퍼 공방"},

    # 3. 영문 캘리그라피 · 럭셔리 필기체 (12종)
    {"family": "Great Vibes", "ko": "Great Vibes (웨딩·생일 1위)", "cat": "en_calli", "topper": 5, "sample": "Happy Birthday"},
    {"family": "Dancing Script", "ko": "Dancing Script (경쾌한 캘리)", "cat": "en_calli", "topper": 5, "sample": "Love You Forever"},
    {"family": "Pacifico", "ko": "Pacifico (두꺼운 컷팅 필기체)", "cat": "en_calli", "topper": 5, "sample": "Sweet Memories"},
    {"family": "Sacramento", "ko": "Sacramento (모던 캘리)", "cat": "en_calli", "topper": 4, "sample": "Blossom Atelier"},
    {"family": "Alex Brush", "ko": "Alex Brush (우아한 붓캘리)", "cat": "en_calli", "topper": 5, "sample": "Happy Anniversary"},
    {"family": "Allura", "ko": "Allura (고급 기념일)", "cat": "en_calli", "topper": 4, "sample": "Thank You"},
    {"family": "Parisienne", "ko": "Parisienne (프렌치 감성)", "cat": "en_calli", "topper": 4, "sample": "Bonjour Paris"},
    {"family": "Satisfy", "ko": "Satisfy (빈티지 브러시)", "cat": "en_calli", "topper": 5, "sample": "Best Day Ever"},
    {"family": "Caveat", "ko": "Caveat (내추럴 손글씨)", "cat": "en_calli", "topper": 4, "sample": "Handmade With Love"},
    {"family": "Kaushan Script", "ko": "Kaushan (힘있는 브러시)", "cat": "en_calli", "topper": 5, "sample": "Congratulations"},
    {"family": "Yellowtail", "ko": "Yellowtail (레트로 네온)", "cat": "en_calli", "topper": 5, "sample": "Good Vibes Only"},
    {"family": "Lobster", "ko": "Lobster (볼드 레트로 1티어)", "cat": "en_calli", "topper": 5, "sample": "Happy New Year"},

    # 4. 영문 그래픽 · 3D · 아웃라인 이펙트 · 럭셔리 세리프 (12종)
    {"family": "Bungee Shade", "ko": "Bungee Shade (3D 그림자 내장)", "cat": "en_fx", "topper": 5, "sample": "PARTY TIME"},
    {"family": "Bungee Inline", "ko": "Bungee Inline (이중선 그래픽)", "cat": "en_fx", "topper": 5, "sample": "HAPPY DAY"},
    {"family": "Monoton", "ko": "Monoton (다중선 네온 레트로)", "cat": "en_fx", "topper": 4, "sample": "BLOSSOM"},
    {"family": "Rubik Moonrocks", "ko": "Rubik Moonrocks (아트 텍스처)", "cat": "en_fx", "topper": 4, "sample": "SPARKLE"},
    {"family": "Rubik Vinyl", "ko": "Rubik Vinyl (아웃라인 그래픽)", "cat": "en_fx", "topper": 5, "sample": "CELEBRATE"},
    {"family": "Rampart One", "ko": "Rampart One (3D 블록 외곽선)", "cat": "en_fx", "topper": 5, "sample": "CONGRATS"},
    {"family": "Abril Fatface", "ko": "Abril Fatface (매거진 볼드)", "cat": "en_fx", "topper": 5, "sample": "Atelier"},
    {"family": "Playfair Display", "ko": "Playfair Display (명품 세리프)", "cat": "en_fx", "topper": 5, "sample": "Luxury Craft"},
    {"family": "Cinzel Decorative", "ko": "Cinzel Decorative (왕실 장식)", "cat": "en_fx", "topper": 4, "sample": "ROYAL DAY"},
    {"family": "Fredoka", "ko": "Fredoka (통통 둥근 볼드)", "cat": "en_fx", "topper": 5, "sample": "Happy 100 Days"},
    {"family": "Shrikhand", "ko": "Shrikhand (빈티지 이탤릭 볼드)", "cat": "en_fx", "topper": 5, "sample": "Cheers!"},
    {"family": "Nabla", "ko": "Nabla (3D 아이소메트릭)", "cat": "en_fx", "topper": 4, "sample": "SUPER STAR"},
]


def safe_slug(name: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "_", name).strip("_").lower()


def download_single_font(item: dict) -> dict:
    family = item["family"]
    slug = safe_slug(family)
    out_path = os.path.join(TTF_DIR, f"{slug}.ttf")

    # 이미 다운로드된 파일이 있으면 스킵 (재실행 초고속!)
    if os.path.exists(out_path) and os.path.getsize(out_path) > 4096:
        return {**item, "slug": slug, "file": f"/fonts/ttf/{slug}.ttf", "status": "cached"}

    q = urllib.parse.quote_plus(family)
    css_url = f"https://fonts.googleapis.com/css2?family={q}&display=swap"
    # TTF 원본 파일을 받기 위해 레거시 User-Agent 사용 (웹 + Windows PC 설치 겸용!)
    req = urllib.request.Request(
        css_url,
        headers={"User-Agent": "Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.1; Trident/6.0)"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            css_text = resp.read().decode("utf-8", errors="ignore")
        urls = re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+\.(?:ttf|otf))\)", css_text)
        if not urls:
            # 혹시 woff2만 내려올 경우 폴백
            urls = re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", css_text)
        if not urls:
            return {**item, "slug": slug, "file": "", "status": "no_url"}

        font_url = urls[-1]
        ext = ".woff2" if font_url.endswith(".woff2") else ".ttf"
        out_path = os.path.join(TTF_DIR, f"{slug}{ext}")

        f_req = urllib.request.Request(font_url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(f_req, timeout=30) as f_resp:
            data = f_resp.read()

        with open(out_path, "wb") as fp:
            fp.write(data)

        return {
            **item,
            "slug": slug,
            "file": f"/fonts/ttf/{slug}{ext}",
            "ext": ext.lstrip("."),
            "bytes": len(data),
            "status": "ok",
        }
    except Exception as exc:
        return {**item, "slug": slug, "file": "", "status": f"err:{exc}"}


def build_outputs(results: list):
    ok_list = [r for r in results if r.get("file")]

    # 1) public/fonts/blossom-fonts.css 생성
    css_lines = [
        "/* 자동 생성됨: 블라썸토퍼 로컬 상업용 무료 폰트 팩 (46종) */",
        ":root { --blossom-app-font: 'Gowun Dodum', 'Pretendard', -apple-system, sans-serif; }",
        "body { font-family: var(--blossom-app-font); }",
        "",
    ]
    for r in ok_list:
        fmt = "woff2" if r["file"].endswith(".woff2") else "truetype"
        css_lines.append(
            f"@font-face {{\n"
            f"  font-family: '{r['family']}';\n"
            f"  src: url('{r['file']}') format('{fmt}');\n"
            f"  font-weight: 100 900;\n"
            f"  font-display: swap;\n"
            f"}}\n"
        )
    css_path = os.path.join(OUT_DIR, "blossom-fonts.css")
    with open(css_path, "w", encoding="utf-8") as fp:
        fp.write("\n".join(css_lines))

    # 2) public/fonts/manifest.json 생성
    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as fp:
        json.dump(ok_list, fp, ensure_ascii=False, indent=2)

    # 3) public/fonts/preview.html 생성 (더블클릭으로 모든 폰트 한눈에 확인)
    cards_html = []
    for r in ok_list:
        cards_html.append(
            f"""<div class="card">
              <div class="meta"><span>{r['ko']}</span><span class="tag">{r['cat']}</span></div>
              <div class="sample" style="font-family:'{r['family']}',sans-serif">{r['sample']}</div>
              <div class="en" style="font-family:'{r['family']}',sans-serif">Blossom Topper 2026</div>
            </div>"""
        )
    html = f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><title>블라썸토퍼 폰트 갤러리 ({len(ok_list)}종)</title>
<link rel="stylesheet" href="./blossom-fonts.css">
<style>
  body {{ margin:0; padding:24px; background:#f5f3ef; color:#1c1917; font-family:sans-serif; }}
  h1 {{ margin:0 0 16px; font-size:22px; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:14px; }}
  .card {{ background:#fff; border:1px solid #e5e0d8; border-radius:16px; padding:16px; }}
  .meta {{ display:flex; justify-content:space-between; font-size:12px; color:#78716c; margin-bottom:10px; }}
  .tag {{ background:#f5f3ef; padding:2px 8px; border-radius:99px; font-weight:700; }}
  .sample {{ font-size:32px; line-height:1.25; margin-bottom:6px; }}
  .en {{ font-size:20px; color:#57534e; }}
</style></head>
<body><h1>블라썸토퍼 상업용 무료 폰트 팩 ({len(ok_list)}종)</h1><div class="grid">{''.join(cards_html)}</div></body></html>"""
    with open(os.path.join(OUT_DIR, "preview.html"), "w", encoding="utf-8") as fp:
        fp.write(html)


def main():
    os.makedirs(TTF_DIR, exist_ok=True)
    print(f"=== 블라썸토퍼 무료 상업용 폰트 {len(FONT_CATALOG)}종 다운로드 시작 ===")
    results = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futs = {pool.submit(download_single_font, item): item for item in FONT_CATALOG}
        for fut in as_completed(futs):
            res = fut.result()
            results.append(res)
            mark = "OK" if res["status"] in ("ok", "cached") else "FAIL"
            print(f"  [{mark:4s}] {res['family']:20s} -> {res['status']}")

    # 원래 카탈로그 순서 유지
    order = {item["family"]: i for i, item in enumerate(FONT_CATALOG)}
    results.sort(key=lambda r: order.get(r["family"], 999))
    build_outputs(results)

    ok_cnt = sum(1 for r in results if r.get("file"))
    print(f"\n완료! 총 {ok_cnt}/{len(FONT_CATALOG)}종 다운로드 성공")
    print(f" - 로컬 폰트 폴더: {os.path.abspath(TTF_DIR)}")
    print(f" - 웹 CSS 파일:    {os.path.abspath(os.path.join(OUT_DIR, 'blossom-fonts.css'))}")
    print("Tip: public/fonts/ttf/ 안의 .ttf 파일들을 전체 선택 -> 우클릭 -> [설치]하면 일러스트레이터 & 실루엣 스튜디오에서도 바로 쓸 수 있습니다!")


if __name__ == "__main__":
    main()
