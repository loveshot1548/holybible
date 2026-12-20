#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
blossom_a4_pdf_exporter.py
블라썸토퍼 공방 전용 A4 1:1 실측 도안 + 조립설명서 자동 PDF 생성기 (Windows 10 / Python 3.11)

설치 (최초 1회):
    pip install reportlab

사용 예시:
    1) 단일 도안 변환 (한 장 패키지: 1:1 실측 도안 + 파트 치수표 + 조립설명서)
       python blossom_a4_pdf_exporter.py "C:\BlossomAtelier\01_도안_Blueprints\glass_art_썬캐처.blossom.json"

    2) 슈링클스·미니토퍼 A4 4면 다면배열(Nesting) 도안만 출력
       python blossom_a4_pdf_exporter.py sample.blossom.json --mode blueprint --copies 4

    3) 폴더 내 모든 .blossom.json 일괄 PDF 변환
       python blossom_a4_pdf_exporter.py "C:\BlossomAtelier\01_도안_Blueprints"
"""

import argparse
import json
import math
import os
import sys
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas


def register_korean_font():
    """Windows 10 기본 맑은 고딕 또는 나눔고딕 폰트 자동 등록"""
    candidates = [
        ("Malgun", r"C:\Windows\Fonts\malgun.ttf", r"C:\Windows\Fonts\malgunbd.ttf"),
        ("NanumGothic", r"C:\Windows\Fonts\NanumGothic.ttf", r"C:\Windows\Fonts\NanumGothicBold.ttf"),
        ("DejaVu", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    ]
    for name, reg_path, bold_path in candidates:
        if os.path.exists(reg_path):
            try:
                pdfmetrics.registerFont(TTFont(name, reg_path))
                if os.path.exists(bold_path):
                    pdfmetrics.registerFont(TTFont(f"{name}-Bold", bold_path))
                    return name, f"{name}-Bold"
                return name, name
            except Exception:
                continue
    return "Helvetica", "Helvetica-Bold"


def hex_to_color(hex_str, fallback="#1C1917"):
    s = str(hex_str or "").strip()
    if not s or s.lower() == "none":
        return None
    if not s.startswith("#"):
        s = fallback
    try:
        return colors.HexColor(s[:7])
    except Exception:
        return colors.HexColor(fallback)


def apply_line_role_style(c, role, stroke_hex, sw_mm, blueprint_only=False):
    role = role or "print"
    if role == "guide":
        c.setStrokeColor(colors.HexColor("#4E8296"))
        c.setDash([1.2 * mm, 1.6 * mm])
        c.setLineWidth(0.35 * mm)
    elif role == "score":
        c.setStrokeColor(colors.HexColor("#7C5A3C"))
        c.setDash([2.5 * mm, 1.8 * mm])
        c.setLineWidth(0.4 * mm)
    elif role == "cut":
        c.setStrokeColor(colors.HexColor("#C84B31") if blueprint_only else (hex_to_color(stroke_hex) or colors.HexColor("#1C1917")))
        c.setDash([])
        c.setLineWidth((0.35 if blueprint_only else max(0.35, sw_mm)) * mm)
    else:
        c.setStrokeColor(colors.HexColor("#1C1917") if blueprint_only else (hex_to_color(stroke_hex) or colors.HexColor("#1C1917")))
        c.setDash([])
        c.setLineWidth((0.55 if blueprint_only else max(0.35, sw_mm)) * mm)


def draw_element_mm(c, el, ox_mm, oy_mm, bh_mm, scale, blueprint_only=False, font_reg="Helvetica", font_bold="Helvetica-Bold"):
    """도안 좌표(원점 좌상단 mm) -> ReportLab PDF 좌표(원점 좌하단 pt)로 1:1 정밀 변환 렌더링"""
    if el.get("hidden"):
        return

    def px(x):
        return (ox_mm + x * scale) * mm

    def py(y):
        return (oy_mm + (bh_mm - y) * scale) * mm

    c.saveState()
    role = el.get("lineRole", "print")
    el_type = el.get("type", "shape")
    fill_col = None if blueprint_only else hex_to_color(el.get("fill"))
    stroke_col = el.get("stroke", "#1C1917")
    sw = float(el.get("strokeWidth") or 1.0) * scale

    apply_line_role_style(c, role, stroke_col, sw, blueprint_only=blueprint_only)
    if fill_col:
        c.setFillColor(fill_col)

    do_fill = 1 if (fill_col is not None and not blueprint_only) else 0
    do_stroke = 1 if (stroke_col and stroke_col != "none") or blueprint_only else 0

    if el_type == "line":
        c.line(px(el["x1"]), py(el["y1"]), px(el["x2"]), py(el["y2"]))

    elif el_type == "curve":
        p = c.beginPath()
        x1, y1 = px(el["x1"]), py(el["y1"])
        cx, cy = px(el["cx"]), py(el["cy"])
        x2, y2 = px(el["x2"]), py(el["y2"])
        # Quadratic -> Cubic Bezier exact conversion
        c1x, c1y = x1 + (2 / 3) * (cx - x1), y1 + (2 / 3) * (cy - y1)
        c2x, c2y = x2 + (2 / 3) * (cx - x2), y2 + (2 / 3) * (cy - y2)
        p.moveTo(x1, y1)
        p.curveTo(c1x, c1y, c2x, c2y, x2, y2)
        c.drawPath(p, stroke=1, fill=0)

    elif el_type in ("path", "freehand"):
        pts = el.get("nodes") if el_type == "path" else el.get("points")
        if pts and len(pts) >= 2:
            p = c.beginPath()
            p.moveTo(px(pts[0]["x"]), py(pts[0]["y"]))
            for i in range(1, len(pts)):
                prev, cur = pts[i - 1], pts[i]
                if "hx2" in prev or "hx1" in cur:
                    c1x = px(prev.get("hx2", prev["x"]))
                    c1y = py(prev.get("hy2", prev["y"]))
                    c2x = px(cur.get("hx1", cur["x"]))
                    c2y = py(cur.get("hy1", cur["y"]))
                    p.curveTo(c1x, c1y, c2x, c2y, px(cur["x"]), py(cur["y"]))
                else:
                    p.lineTo(px(cur["x"]), py(cur["y"]))
            if el.get("closed"):
                p.close()
            c.drawPath(p, stroke=do_stroke, fill=do_fill if el.get("closed") else 0)

    elif el_type == "shape":
        sid = el.get("shapeId", "rect")
        x, y, w, h = float(el.get("x", 0)), float(el.get("y", 0)), float(el.get("w", 20)), float(el.get("h", 20))
        rot = float(el.get("rotate") or 0)
        if rot:
            cx_pt, cy_pt = px(x + w / 2), py(y + h / 2)
            c.translate(cx_pt, cy_pt)
            c.rotate(-rot)
            c.translate(-cx_pt, -cy_pt)

        if sid in ("circle", "punch_hole"):
            r = min(w, h) * scale / 2.0 * mm
            c.circle(px(x + w / 2), py(y + h / 2), r, stroke=do_stroke, fill=0 if sid == "punch_hole" else do_fill)
        elif sid == "ellipse":
            c.ellipse(px(x), py(y + h), px(x + w), py(y), stroke=do_stroke, fill=do_fill)
        elif sid in ("arch", "frame_arch"):
            rx = w / 2.0
            ry = min(rx, h * 0.52)
            p = c.beginPath()
            p.moveTo(px(x), py(y + h))
            p.lineTo(px(x), py(y + ry))
            # Approximate semicircular top arch with 2 cubic beziers
            k = 0.55228475
            p.curveTo(px(x), py(y + ry - ry * k), px(x + rx - rx * k), py(y), px(x + rx), py(y))
            p.curveTo(px(x + rx + rx * k), py(y), px(x + w), py(y + ry - ry * k), px(x + w), py(y + ry))
            p.lineTo(px(x + w), py(y + h))
            p.close()
            c.drawPath(p, stroke=do_stroke, fill=do_fill)
        elif sid == "diamond":
            p = c.beginPath()
            p.moveTo(px(x + w / 2), py(y))
            p.lineTo(px(x + w), py(y + h / 2))
            p.lineTo(px(x + w / 2), py(y + h))
            p.lineTo(px(x), py(y + h / 2))
            p.close()
            c.drawPath(p, stroke=do_stroke, fill=do_fill)
        elif sid == "leaf":
            p = c.beginPath()
            p.moveTo(px(x), py(y + h / 2))
            p.curveTo(px(x + w * 0.35), py(y - h * 0.1), px(x + w * 0.65), py(y - h * 0.1), px(x + w), py(y + h / 2))
            p.curveTo(px(x + w * 0.65), py(y + h * 1.1), px(x + w * 0.35), py(y + h * 1.1), px(x), py(y + h / 2))
            p.close()
            c.drawPath(p, stroke=do_stroke, fill=do_fill)
        else:
            c.roundRect(px(x), py(y + h), w * scale * mm, h * scale * mm, min(w, h) * 0.06 * scale * mm, stroke=do_stroke, fill=do_fill)

    elif el_type == "text":
        txt = str(el.get("text") or "")
        x, y, w, h = float(el.get("x", 0)), float(el.get("y", 0)), float(el.get("w", 50)), float(el.get("h", 12))
        fz = max(6, float(el.get("fontSize") or 9) * scale * 2.55)
        c.setFont(font_bold, fz)
        c.setFillColor(colors.HexColor("#1C1917") if blueprint_only else (hex_to_color(el.get("color")) or colors.HexColor("#1C1917")))
        c.drawCentredString(px(x + w / 2), py(y + h * 0.72), txt)

    c.restoreState()


def draw_part_badge(c, el, ox_mm, oy_mm, bh_mm, scale, font_bold="Helvetica-Bold"):
    pno = str(el.get("partNo") or "").strip()
    if not pno or el.get("hidden"):
        return
    if el.get("type") in ("shape", "text", "png"):
        cx = float(el.get("x", 0)) + float(el.get("w", 20)) / 2 + float(el.get("calloutDx") or 0)
        cy = float(el.get("y", 0)) + float(el.get("h", 20)) / 2 + float(el.get("calloutDy") or 0)
    else:
        return
    px_pt = (ox_mm + cx * scale) * mm
    py_pt = (oy_mm + (bh_mm - cy) * scale) * mm
    c.saveState()
    c.setFillColor(colors.white)
    c.setStrokeColor(colors.HexColor("#1C1917"))
    c.setLineWidth(0.45 * mm)
    c.circle(px_pt, py_pt, 3.1 * mm, stroke=1, fill=1)
    c.setFillColor(colors.HexColor("#1C1917"))
    c.setFont(font_bold, 7.5)
    c.drawCentredString(px_pt, py_pt - 2.6, pno)
    c.restoreState()


def export_blossom_a4_pdf(json_path, out_pdf=None, mode="combined", copies=1, orient="portrait", show_numbers=True):
    with open(json_path, "r", encoding="utf-8") as f:
        proj = json.load(f)

    font_reg, font_bold = register_korean_font()
    page_size = landscape(A4) if orient == "landscape" else A4
    pw_mm = page_size[0] / mm
    ph_mm = page_size[1] / mm

    if not out_pdf:
        base = os.path.splitext(json_path)[0].replace(".blossom", "")
        out_pdf = f"{base}_A4_{mode}.pdf"

    c = canvas.Canvas(out_pdf, pagesize=page_size)
    c.setTitle(f"{proj.get('title', 'Blossom Blueprint')} - Blossom Topper")

    bw = float(proj.get("boardW") or 200)
    bh = float(proj.get("boardH") or 150)
    steps = proj.get("steps") or []

    # 1) 헤더
    c.setStrokeColor(colors.HexColor("#1C1917"))
    c.setLineWidth(0.45 * mm)
    c.line(11 * mm, (ph_mm - 20) * mm, (pw_mm - 11) * mm, (ph_mm - 20) * mm)
    c.setFont(font_bold, 13)
    c.setFillColor(colors.HexColor("#1C1917"))
    c.drawString(11 * mm, (ph_mm - 14.5) * mm, str(proj.get("title") or "블라썸토퍼 도안"))
    c.setFont(font_reg, 7.5)
    c.setFillColor(colors.HexColor("#57534E"))
    c.drawString(11 * mm, (ph_mm - 18.5) * mm, f"CATEGORY: {proj.get('category', '')}  |  BOARD: {int(bw)}x{int(bh)}mm  |  LAYERS: {len(steps)}")
    c.setFont(font_bold, 9.5)
    c.setFillColor(colors.HexColor("#9A7B56"))
    c.drawRightString((pw_mm - 11) * mm, (ph_mm - 15) * mm, "BLOSSOM TOPPER ATELIER")

    # 2) 1:1 실측 도안 영역
    if mode in ("combined", "blueprint"):
        area_top = ph_mm - 24
        area_h = 138 if mode == "combined" else (ph_mm - 42)
        area_w = pw_mm - 22
        cols = 2 if (mode == "blueprint" and copies > 1) else 1
        rows = math.ceil(copies / cols) if (mode == "blueprint" and copies > 1) else 1
        cell_w = (area_w - (cols - 1) * 4) / cols
        cell_h = (area_h - (rows - 1) * 4) / rows
        scale = min(1.0, cell_w / bw, cell_h / bh)
        rw, rh = bw * scale, bh * scale

        for idx in range(copies if mode == "blueprint" else 1):
            r_idx = idx // cols
            c_idx = idx % cols
            ox = 11 + (area_w - (cols * rw + (cols - 1) * 4)) / 2 + c_idx * (rw + 4)
            oy = area_top - (r_idx + 1) * rh - r_idx * 4

            c.setStrokeColor(colors.HexColor("#D6D3CD"))
            c.setDash([1.5 * mm, 1.5 * mm])
            c.setLineWidth(0.25 * mm)
            c.rect(ox * mm, oy * mm, rw * mm, rh * mm, stroke=1, fill=0)
            c.setDash([])

            for st in steps:
                for el in st.get("elements") or []:
                    draw_element_mm(c, el, ox, oy, bh, scale, blueprint_only=(mode == "blueprint"), font_reg=font_reg, font_bold=font_bold)
            if show_numbers:
                for st in steps:
                    for el in st.get("elements") or []:
                        draw_part_badge(c, el, ox, oy, bh, scale, font_bold=font_bold)

    # 3) 하단 조립설명서 + 파트 치수표 (combined 모드)
    if mode == "combined":
        sec_y = ph_mm - 168
        # 좌측: 제작 순서
        c.setFont(font_bold, 8.5)
        c.setFillColor(colors.HexColor("#1C1917"))
        c.drawString(11 * mm, sec_y * mm, "ASSEMBLY GUIDE · 단계별 조립 순서")
        cur_y = sec_y - 5.5
        for i, st in enumerate(steps[:6]):
            c.setFont(font_bold, 7.8)
            c.setFillColor(colors.HexColor("#9A7B56"))
            c.drawString(11 * mm, cur_y * mm, f"STEP {i+1:02d}")
            c.setFillColor(colors.HexColor("#1C1917"))
            c.drawString(24 * mm, cur_y * mm, str(st.get("title") or "")[:36])
            cur_y -= 4.0
            c.setFont(font_reg, 7.0)
            c.setFillColor(colors.HexColor("#57534E"))
            desc = str(st.get("description") or st.get("materials") or "")[:64]
            c.drawString(13 * mm, cur_y * mm, desc)
            cur_y -= 5.5

        # 우측: 파트 번호 & 재료 치수표
        rx = 112
        c.setFont(font_bold, 8.5)
        c.setFillColor(colors.HexColor("#1C1917"))
        c.drawString(rx * mm, sec_y * mm, "PARTS & DIMENSIONS · 파트 번호/치수표")
        ty = sec_y - 5.5
        c.setFont(font_bold, 7.2)
        c.drawString(rx * mm, ty * mm, "No.")
        c.drawString((rx + 10) * mm, ty * mm, "파트명 / 소재")
        c.drawRightString((pw_mm - 11) * mm, ty * mm, "치수(mm)")
        ty -= 3.5
        for st in steps:
            for el in st.get("elements") or []:
                if not el.get("partNo") or el.get("hidden"):
                    continue
                if ty < 22:
                    break
                c.setFont(font_bold, 7.2)
                c.setFillColor(colors.HexColor("#1C1917"))
                c.drawString(rx * mm, ty * mm, f"#{el.get('partNo')}")
                c.setFont(font_reg, 7.0)
                label = f"{el.get('name', '')} ({el.get('partSpec', '')})"[:30]
                c.drawString((rx + 10) * mm, ty * mm, label)
                w_v = round(float(el.get("w") or 0), 1)
                h_v = round(float(el.get("h") or 0), 1)
                c.drawRightString((pw_mm - 11) * mm, ty * mm, f"{w_v}x{h_v}")
                ty -= 4.3

    # 4) 하단 50mm 프린터 실측 교정자 (100% 실제 크기 확인용)
    c.setStrokeColor(colors.HexColor("#1C1917"))
    c.setLineWidth(0.35 * mm)
    c.line(11 * mm, 12 * mm, 61 * mm, 12 * mm)
    for tick in range(0, 51, 10):
        tx = (11 + tick) * mm
        c.line(tx, 12 * mm, tx, (14.5 if tick % 50 == 0 else 13.6) * mm)
        c.setFont(font_reg, 6)
        c.drawCentredString(tx, 9.2 * mm, f"{tick}" + ("mm" if tick == 50 else ""))
    c.setFont(font_reg, 6.5)
    c.setFillColor(colors.HexColor("#57534E"))
    c.drawString(65 * mm, 11.5 * mm, "50mm 실측 교정자 (인쇄 배율 100% 검증)")
    c.drawRightString((pw_mm - 11) * mm, 11.5 * mm, f"BLOSSOM TOPPER  |  {datetime.now().strftime('%Y-%m-%d')}")

    c.showPage()
    c.save()
    return out_pdf


def main():
    parser = argparse.ArgumentParser(description="블라썸토퍼 A4 1:1 실측 도안 + 조립설명서 PDF 변환기")
    parser.add_argument("target", help=".blossom.json 파일 경로 또는 폴더 경로")
    parser.add_argument("--mode", choices=["combined", "blueprint"], default="combined", help="combined=도안+설명서 한장, blueprint=도안 전용")
    parser.add_argument("--copies", type=int, choices=[1, 4, 6, 8], default=1, help="blueprint 모드 시 A4 다면 배열 수")
    parser.add_argument("--orient", choices=["portrait", "landscape"], default="portrait", help="A4 용지 방향")
    parser.add_argument("--no-numbers", action="store_true", help="파트 번호 숨기기")
    args = parser.parse_args()

    targets = []
    if os.path.isdir(args.target):
        for fn in sorted(os.listdir(args.target)):
            if fn.endswith(".json"):
                targets.append(os.path.join(args.target, fn))
    elif os.path.isfile(args.target):
        targets.append(args.target)
    else:
        print(f"[오류] 경로를 찾을 수 없습니다: {args.target}")
        sys.exit(1)

    for jp in targets:
        pdf_out = export_blossom_a4_pdf(jp, mode=args.mode, copies=args.copies, orient=args.orient, show_numbers=not args.no_numbers)
        print(f"[PDF 생성 완료] {pdf_out}")


if __name__ == "__main__":
    main()
