#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
QT-Diary Stage 3 ETL Pipeline
- STEPBible TAHOT (OT Hebrew) & TAGNT (NT Greek) 공식 오픈 데이터(CC BY 4.0) 자동 다운로드
- 정제된 public/data/strongs_korean_master.json + 개역개정4판 + WEB 영어성경 기반 1:1 전역 최적 정렬
- 외부 pip 패키지 없이 Python 3.11 표준 라이브러리만으로 동작 (CSV 추출 및 Supabase REST 자동 업서트 지원)

사용 예시:
  1) 창세기 1장 빠른 1:1 정렬 테스트 (DB 변경 없음):
     python scripts/stage3_stepbible_sync.py --dry-run --book 창세기 --chapter 1

  2) 전체 66권 CSV 추출 (scripts/out/interlinear_stage3_full.csv):
     python scripts/stage3_stepbible_sync.py --export-csv

  3) 전체 66권 Supabase 자동 업서트 (.env / .env.local 자동 인식):
     python scripts/stage3_stepbible_sync.py --upload-supabase

  4) 특정 성경권만 테스트 업서트 (예: 요한복음):
     python scripts/stage3_stepbible_sync.py --upload-supabase --book 요한복음
"""

import argparse
import csv
import json
import os
import re
import sys
import base64
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = Path(__file__).resolve().parent / "stepbible_raw"
OUT_DIR = Path(__file__).resolve().parent / "out"

# =====================================================================
# 1. STEPBible 공식 GitHub 파일 목록 (CC BY 4.0) + GitHub API 폴백 탐색
# =====================================================================
GITHUB_API_DIR = "https://api.github.com/repos/STEPBible/STEPBible-Data/contents/Translators%20Amalgamated%20OT%2BNT"

DEFAULT_STEPBIBLE_FILES = [
    ("TAHOT_Gen-Deu.txt", "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Gen-Deu%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt", True),
    ("TAHOT_Jos-Est.txt", "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Jos-Est%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt", True),
    ("TAHOT_Job-Sng.txt", "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Job-Sng%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt", True),
    ("TAHOT_Isa-Mal.txt", "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Isa-Mal%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt", True),
    ("TAGNT_Mat-Jhn.txt", "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAGNT%20Mat-Jhn%20-%20Translators%20Amalgamated%20Greek%20NT%20-%20STEPBible.org%20CC-BY.txt", False),
    ("TAGNT_Act-Rev.txt", "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Translators%20Amalgamated%20OT%2BNT/TAGNT%20Act-Rev%20-%20Translators%20Amalgamated%20Greek%20NT%20-%20STEPBible.org%20CC-BY.txt", False),
]

# =====================================================================
# 2. 66권 정경 매핑 (STEPBible 약어 <-> 한글 권명 <-> 영문 권명 <-> 개역4판 약어)
# =====================================================================
CANON_66 = [
    ("Gen", "창세기", "Genesis", "창", True),
    ("Exo", "출애굽기", "Exodus", "출", True),
    ("Lev", "레위기", "Leviticus", "레", True),
    ("Num", "민수기", "Numbers", "민", True),
    ("Deu", "신명기", "Deuteronomy", "신", True),
    ("Jos", "여호수아", "Joshua", "수", True),
    ("Jdg", "사사기", "Judges", "삿", True),
    ("Rut", "룻기", "Ruth", "룻", True),
    ("1Sa", "사무엘상", "1 Samuel", "삼상", True),
    ("2Sa", "사무엘하", "2 Samuel", "삼하", True),
    ("1Ki", "열왕기상", "1 Kings", "왕상", True),
    ("2Ki", "열왕기하", "2 Kings", "왕하", True),
    ("1Ch", "역대상", "1 Chronicles", "대상", True),
    ("2Ch", "역대하", "2 Chronicles", "대하", True),
    ("Ezr", "에스라", "Ezra", "스", True),
    ("Neh", "느헤미야", "Nehemiah", "느", True),
    ("Est", "에스더", "Esther", "에", True),
    ("Job", "욥기", "Job", "욥", True),
    ("Psa", "시편", "Psalms", "시", True),
    ("Pro", "잠언", "Proverbs", "잠", True),
    ("Ecc", "전도서", "Ecclesiastes", "전", True),
    ("Sng", "아가", "Song of Solomon", "아", True),
    ("Isa", "이사야", "Isaiah", "사", True),
    ("Jer", "예레미야", "Jeremiah", "렘", True),
    ("Lam", "예레미야애가", "Lamentations", "애", True),
    ("Ezk", "에스겔", "Ezekiel", "겔", True),
    ("Dan", "다니엘", "Daniel", "단", True),
    ("Hos", "호세아", "Hosea", "호", True),
    ("Jol", "요엘", "Joel", "욜", True),
    ("Amo", "아모스", "Amos", "암", True),
    ("Oba", "오바댜", "Obadiah", "옵", True),
    ("Jon", "요나", "Jonah", "욘", True),
    ("Mic", "미가", "Micah", "미", True),
    ("Nam", "나훔", "Nahum", "나", True),
    ("Hab", "하박국", "Habakkuk", "합", True),
    ("Zep", "스바냐", "Zephaniah", "습", True),
    ("Hag", "학개", "Haggai", "학", True),
    ("Zec", "스가랴", "Zechariah", "슥", True),
    ("Mal", "말라기", "Malachi", "말", True),
    ("Mat", "마태복음", "Matthew", "마", False),
    ("Mrk", "마가복음", "Mark", "막", False),
    ("Luk", "누가복음", "Luke", "눅", False),
    ("Jhn", "요한복음", "John", "요", False),
    ("Act", "사도행전", "Acts", "행", False),
    ("Rom", "로마서", "Romans", "롬", False),
    ("1Co", "고린도전서", "1 Corinthians", "고전", False),
    ("2Co", "고린도후서", "2 Corinthians", "고후", False),
    ("Gal", "갈라디아서", "Galatians", "갈", False),
    ("Eph", "에베소서", "Ephesians", "엡", False),
    ("Php", "빌립보서", "Philippians", "빌", False),
    ("Col", "골로새서", "Colossians", "골", False),
    ("1Th", "데살로니가전서", "1 Thessalonians", "살전", False),
    ("2Th", "데살로니가후서", "2 Thessalonians", "살후", False),
    ("1Ti", "디모데전서", "1 Timothy", "딤전", False),
    ("2Ti", "디모데후서", "2 Timothy", "딤후", False),
    ("Tit", "디도서", "Titus", "딛", False),
    ("Phm", "빌레몬서", "Philemon", "몬", False),
    ("Heb", "히브리서", "Hebrews", "히", False),
    ("Jas", "야고보서", "James", "약", False),
    ("1Pe", "베드로전서", "1 Peter", "벧전", False),
    ("2Pe", "베드로후서", "2 Peter", "벧후", False),
    ("1Jn", "요한일서", "1 John", "요일", False),
    ("2Jn", "요한이서", "2 John", "요이", False),
    ("3Jn", "요한삼서", "3 John", "요삼", False),
    ("Jud", "유다서", "Jude", "유", False),
    ("Rev", "요한계시록", "Revelation", "계", False),
]

STEP_BOOK_ALIASES = {}
KRV_ABBR_TO_KO = {}
EN_TO_KO = {}
for step_code, ko, en, abbr, is_ot in CANON_66:
    meta = {"step": step_code, "ko": ko, "en": en, "abbr": abbr, "is_ot": is_ot}
    for alias in [step_code, step_code.lower(), ko, en, en.lower(), en.replace(" ", "").lower(), abbr]:
        STEP_BOOK_ALIASES[alias] = meta
    KRV_ABBR_TO_KO[abbr] = ko
    KRV_ABBR_TO_KO[ko] = ko
    EN_TO_KO[en] = ko
    EN_TO_KO[en.lower()] = ko
    EN_TO_KO[en.replace(" ", "").lower()] = ko

# STEPBible 변형 약어 추가 매핑
for extra_code, target_step in [
    ("Exod", "Exo"), ("Deut", "Deu"), ("Josh", "Jos"), ("Judg", "Jdg"), ("Ruth", "Rut"),
    ("1Sam", "1Sa"), ("2Sam", "2Sa"), ("1Sm", "1Sa"), ("2Sm", "2Sa"),
    ("1Kgs", "1Ki"), ("2Kgs", "2Ki"), ("1Kg", "1Ki"), ("2Kg", "2Ki"),
    ("1Chr", "1Ch"), ("2Chr", "2Ch"), ("1Cr", "1Ch"), ("2Cr", "2Ch"),
    ("Ezra", "Ezr"), ("Esth", "Est"), ("Ps", "Psa"), ("Psm", "Psa"), ("Pss", "Psa"),
    ("Prov", "Pro"), ("Prv", "Pro"), ("Eccl", "Ecc"), ("Qoh", "Ecc"),
    ("Song", "Sng"), ("Sol", "Sng"), ("Sos", "Sng"), ("Cant", "Sng"),
    ("Ezek", "Ezk"), ("Eze", "Ezk"), ("Joel", "Jol"), ("Joe", "Jol"),
    ("Amos", "Amo"), ("Obad", "Oba"), ("Obd", "Oba"), ("Jonah", "Jon"), ("Jnh", "Jon"),
    ("Nah", "Nam"), ("Zeph", "Zep"), ("Zph", "Zep"), ("Zech", "Zec"), ("Zch", "Zec"),
    ("Matt", "Mat"), ("Mark", "Mrk"), ("Mar", "Mrk"), ("Luke", "Luk"),
    ("John", "Jhn"), ("Joh", "Jhn"), ("Acts", "Act"),
    ("1Cor", "1Co"), ("2Cor", "2Co"), ("Phil", "Php"), ("Phi", "Php"),
    ("1Thess", "1Th"), ("2Thess", "2Th"), ("1Ths", "1Th"), ("2Ths", "2Th"),
    ("1Tim", "1Ti"), ("2Tim", "2Ti"), ("Titus", "Tit"), ("Phlm", "Phm"), ("Phl", "Phm"),
    ("Jam", "Jas"), ("1Pet", "1Pe"), ("2Pet", "2Pe"),
    ("1John", "1Jn"), ("2John", "2Jn"), ("3John", "3Jn"),
    ("1Jo", "1Jn"), ("2Jo", "2Jn"), ("3Jo", "3Jn"), ("Jude", "Jud"), ("Apoc", "Rev"),
]:
    STEP_BOOK_ALIASES[extra_code] = STEP_BOOK_ALIASES[target_step]
    STEP_BOOK_ALIASES[extra_code.lower()] = STEP_BOOK_ALIASES[target_step]
KRV_ABBR_TO_KO["애가"] = "예레미야애가"

# 한글 1글자 핵심 성경어 ↔ Strong's 직결 사전 (프론트엔드와 100% 동일)
KOR_1CHAR_STRONGS = {
    "빛": {"H216", "H215", "H3974", "G5457", "G5460"},
    "땅": {"H776", "H127", "G1093"},
    "물": {"H4325", "G5204"},
    "죄": {"H2403", "H2398", "H5771", "H6588", "G266", "G264"},
    "피": {"H1818", "G129"},
    "복": {"H1293", "H1288", "H835", "G2129", "G3107"},
    "영": {"H7307", "G4151"},
    "길": {"H1870", "H734", "G3598"},
    "집": {"H1004", "G3614", "G3624"},
    "왕": {"H4428", "H4430", "G935"},
    "주": {"H3068", "H136", "H113", "G2962"},
    "신": {"H430", "H410", "G2316"},
    "힘": {"H3581", "H2428", "H5797", "G1411", "G2479"},
    "눈": {"H5869", "G3788"},
    "손": {"H3027", "H3709", "G5495"},
    "입": {"H6310", "G4750"},
    "발": {"H7272", "G4228"},
    "낮": {"H3117", "G2250"},
    "밤": {"H3915", "G3571"},
    "해": {"H8121", "H8141", "G2246"},
    "달": {"H3394", "H2320", "G4582"},
    "별": {"H3556", "G792"},
    "산": {"H2022", "G3735"},
    "강": {"H5104", "H2975", "G4215"},
    "불": {"H784", "H785", "G4442"},
    "돌": {"H68", "H69", "G3037"},
    "양": {"H6629", "H3532", "H7716", "G4263", "G721"},
    "소": {"H1241", "H7794", "G1016"},
    "새": {"H5775", "H6833", "G4071", "G3732"},
    "씨": {"H2233", "G4690"},
    "문": {"H6607", "H8179", "H1817", "G2374", "G4439"},
    "성": {"H5892", "G4172"},
    "법": {"H8451", "H2706", "H4941", "G3551"},
    "말": {"H1697", "H559", "H5483", "G3056", "G4487", "G2462"},
    "뜻": {"H2656", "H7522", "G2307"},
    "옷": {"H899", "H8071", "G2440", "G5509"},
    "떡": {"H3899", "G740"},
    "술": {"H3196", "H7941", "G3631"},
    "잔": {"H3563", "G4221"},
    "칼": {"H2719", "G3162"},
    "활": {"H7198", "G5115"},
    "창": {"H2595", "G3057"},
    "종": {"H5650", "G1401"},
    "딸": {"H1323", "G2364"},
    "형": {"H251", "G80"},
    "적": {"H341", "H6862", "G2190"},
    "끝": {"H7093", "H7097", "G5056"},
    "날": {"H3117", "G2250"},
    "때": {"H6256", "H4150", "G2540", "G5550"},
    "선": {"H2896", "G18"},
    "악": {"H7451", "G2556", "G4190"},
    "의": {"H6664", "H6666", "G1343"},
    "꿈": {"H2472", "G1798"},
    "짐": {"H4853", "G5413", "G922"},
    "숨": {"H5397", "H7307", "G4157"},
    "살": {"H1320", "G4561"},
    "뼈": {"H6106", "G3747"},
    "귀": {"H241", "G3775"},
    "목": {"H6677", "G5137"},
    "밭": {"H7704", "G68"},
    "들": {"H7704", "G68"},
    "비": {"H4306", "H1653", "G5205"},
    "샘": {"H4599", "H5869", "G4077"},
    "배": {"H591", "H990", "G4143", "G2836"},
    "섬": {"H339", "G3520"},
    "못": {"H4548", "H3489", "G2247"},
}

ENG_STOP = {"the", "and", "of", "to", "in", "a", "an", "is", "that", "for", "it", "with", "as", "was", "on", "be", "at", "by", "from", "or"}
KOR_SUFFIX_RE = re.compile(r"(하시다|하셨다|하시니|하시며|하리라|하였더라|하였으며|하다|되다|이다|으로|에게|에서|부터|까지|처럼|같이|보다|하고|이며|을|를|이|가|은|는|의|도|만|에|로|와|과)$")
KOR_VERB_END_RE = re.compile(r"(다|니라|더라|시니|시며|시고|하여|하니|하고|하매|이라|로다|지어다|리라|느니라|었더라|였더라)$")


# =====================================================================
# 3. 환경 변수 & 로컬 성경/사전 로더
# =====================================================================
def load_dotenv():
    env = dict(os.environ)
    for fname in [".env.local", ".env"]:
        p = ROOT_DIR / fname
        if not p.exists():
            continue
        for line in p.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            env.setdefault(k, v)
    return env


def load_strongs_master():
    candidates = [
        ROOT_DIR / "public" / "data" / "strongs_korean_master.json",
        ROOT_DIR / "strongs_korean_master.json",
    ]
    for p in candidates:
        if p.exists():
            raw = json.loads(p.read_text(encoding="utf-8"))
            print(f"[INFO] Loaded Strong's Master: {p} ({len(raw):,} entries)")
            return raw
    print("[WARN] strongs_korean_master.json not found — alignment accuracy will be lower.")
    return {}


def lookup_strongs(master, sid):
    if not master or not sid:
        return {}
    s = sid.strip().upper()
    if s in master:
        return master[s]
    m = re.match(r"^([HG])0*(\d+)", s)
    if m:
        p, n = m.group(1), m.group(2)
        for cand in (f"{p}{n}", f"{p}{n.zfill(4)}", f"{p}{n.zfill(5)}"):
            if cand in master:
                return master[cand]
    return {}


def strip_pericope(raw_verse):
    if not raw_verse:
        return ""
    s = str(raw_verse).strip()
    m = re.match(r"^\s*<[^>]+>\s*(.*)$", s)
    return m.group(1).strip() if m else s


def load_krv4_bible():
    """개역개정4판 txt 우선 로드, 없으면 src/ko_ko.json 폴백. 반환: {(book_ko, chap, verse): text}"""
    verses = {}
    txt_candidates = [
        ROOT_DIR / "public" / "개역개정4판(구약+신약).txt",
        ROOT_DIR / "public" / "data" / "개역개정4판(구약+신약).txt",
        ROOT_DIR / "public" / "krv4.txt",
        ROOT_DIR / "public" / "data" / "krv4.txt",
    ]
    for p in txt_candidates:
        if not p.exists():
            continue
        raw_bytes = p.read_bytes()
        text = raw_bytes.decode("utf-8", errors="replace")
        if text[:4000].count("\ufffd") > 5:
            text = raw_bytes.decode("cp949", errors="replace")
        abbr_alt = "|".join(sorted(KRV_ABBR_TO_KO.keys(), key=len, reverse=True))
        text = text.lstrip("\ufeff")
        text = re.sub(rf"([^\n\r])((?:{abbr_alt})\s*\d+:\d+\s)", r"\1\n\2", text)
        line_re = re.compile(r"^\ufeff?([가-힣]+)\s*(\d+)\s*:\s*(\d+)\s+(.*)$")
        for line in text.splitlines():
            m = line_re.match(line.strip())
            if not m:
                continue
            bk_tok, ch_s, v_s, body = m.groups()
            ko = KRV_ABBR_TO_KO.get(bk_tok)
            if ko:
                verses[(ko, int(ch_s), int(v_s))] = strip_pericope(body)
        if len(verses) > 10000:
            print(f"[INFO] Loaded KRV4 Bible: {p} ({len(verses):,} verses)")
            return verses

    ko_json = ROOT_DIR / "src" / "ko_ko.json"
    if ko_json.exists():
        arr = json.loads(ko_json.read_text(encoding="utf-8"))
        for b in arr:
            ko = EN_TO_KO.get(str(b.get("name", "")).strip().lower())
            if not ko:
                continue
            for c_idx, chap in enumerate(b.get("chapters", []), 1):
                for v_idx, v_txt in enumerate(chap, 1):
                    verses[(ko, c_idx, v_idx)] = strip_pericope(v_txt)
        print(f"[INFO] Loaded fallback ko_ko.json ({len(verses):,} verses)")
    return verses


def load_web_bible():
    """public/data/web_bible.json 로드 (선택). 반환: {(book_ko, chap, verse): text}"""
    p = ROOT_DIR / "public" / "data" / "web_bible.json"
    verses = {}
    if not p.exists():
        return verses
    try:
        raw = json.loads(p.read_text(encoding="utf-8"))
        for k, val in raw.items():
            if not isinstance(val, str):
                continue
            parts = k.split("-")
            if len(parts) == 3 and parts[1].isdigit() and parts[2].isdigit():
                meta = STEP_BOOK_ALIASES.get(parts[0]) or STEP_BOOK_ALIASES.get(parts[0].lower())
                if meta:
                    verses[(meta["ko"], int(parts[1]), int(parts[2]))] = val.strip()
        print(f"[INFO] Loaded WEB Bible: {p} ({len(verses):,} verses)")
    except Exception as e:
        print(f"[WARN] Failed to load web_bible.json: {e}")
    return verses


# =====================================================================
# 4. STEPBible TAHOT / TAGNT 자동 다운로드 (로컬 캐시 + GitHub API 폴백)
# =====================================================================
def download_stepbible_files(only_ot=False, only_nt=False, force=False):
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    targets = []
    for fname, url, is_ot in DEFAULT_STEPBIBLE_FILES:
        if only_ot and not is_ot:
            continue
        if only_nt and is_ot:
            continue
        targets.append((fname, url, is_ot))

    downloaded = []
    api_urls_cache = None

    for fname, url, is_ot in targets:
        local_path = RAW_DIR / fname
        if local_path.exists() and local_path.stat().st_size > 100_000 and not force:
            print(f"[CACHE] {local_path.name} ({local_path.stat().st_size:,}B)")
            downloaded.append((local_path, is_ot))
            continue

        print(f"[DOWNLOAD] {fname} ...")
        ok = False
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "QT-Diary-Stage3-ETL/1.0"})
            with urllib.request.urlopen(req, timeout=60) as resp:
                local_path.write_bytes(resp.read())
                ok = True
        except Exception as e:
            print(f"  [WARN] Direct URL failed ({e}), trying GitHub API discovery...")
            if api_urls_cache is None:
                try:
                    req = urllib.request.Request(GITHUB_API_DIR, headers={"User-Agent": "QT-Diary-Stage3-ETL/1.0"})
                    with urllib.request.urlopen(req, timeout=30) as resp:
                        api_urls_cache = json.loads(resp.read().decode("utf-8"))
                except Exception as e2:
                    print(f"  [ERR] GitHub API failed: {e2}")
                    api_urls_cache = []
            prefix = fname.replace("_", " ").replace(".txt", "")
            for entry in api_urls_cache or []:
                nm = entry.get("name", "")
                dl = entry.get("download_url", "")
                if dl and nm.startswith(prefix):
                    try:
                        parsed_dl = urllib.parse.urlsplit(dl)
                        safe_path = urllib.parse.quote(urllib.parse.unquote(parsed_dl.path), safe="/:+(),-._~")
                        safe_dl = urllib.parse.urlunsplit((parsed_dl.scheme, parsed_dl.netloc, safe_path, parsed_dl.query, parsed_dl.fragment))
                        req = urllib.request.Request(safe_dl, headers={"User-Agent": "QT-Diary-Stage3-ETL/1.0"})
                        with urllib.request.urlopen(req, timeout=60) as resp:
                            local_path.write_bytes(resp.read())
                            ok = True
                            break
                    except Exception as e3:
                        print(f"  [ERR] Fallback download failed: {e3}")

        if ok and local_path.exists():
            print(f"  [OK] {local_path.name} ({local_path.stat().st_size:,}B)")
            downloaded.append((local_path, is_ot))
        else:
            print(f"  [FAIL] Could not download {fname}. Check internet connection.")
    return downloaded


# =====================================================================
# 5. STEPBible TAHOT / TAGNT 정밀 파서
# =====================================================================
REF_RE = re.compile(r"^([1-3]?[A-Za-z]{2,6})\.(\d+)\.(\d+)[#.](\d+)(?:=([^\s\t]+))?$")
STRONG_PRIMARY_RE = re.compile(r"([HG])0*(\d+)([a-zA-Z]?)")


def extract_primary_strongs(raw_dstrongs, is_ot):
    """복합 dStrongs(예: {H9003}/H7225G 또는 G1722=PREP)에서 핵심 실사 Strong's ID 추출"""
    if not raw_dstrongs:
        return ("", "")
    # 중괄호 내부 핵심 어근 우선 탐색 (예: H9003/{H7225G})
    brace_m = re.search(r"\{([HG]0*\d+[a-zA-Z]?)\}", raw_dstrongs)
    if brace_m:
        ext = brace_m.group(1)
        m = STRONG_PRIMARY_RE.match(ext)
        if m:
            return (f"{m.group(1)}{int(m.group(2))}", f"{m.group(1)}{int(m.group(2))}{m.group(3)}")

    # 슬래시/플러스 분할 시 마지막 비-접두사 Strong's 선택
    parts = [p.strip("{} ") for p in re.split(r"[/+]", raw_dstrongs) if p.strip()]
    found = []
    for p in parts:
        m = STRONG_PRIMARY_RE.search(p)
        if m:
            base = f"{m.group(1)}{int(m.group(2))}"
            ext = f"{base}{m.group(3)}"
            found.append((base, ext))
    if not found:
        return ("", "")
    # 구약 접두사(H9000~H9009) 외 실사 우선
    non_prefix = [x for x in found if not (is_ot and x[0].startswith("H900"))]
    return non_prefix[-1] if non_prefix else found[0]


def clean_step_word(raw_word, is_ot):
    if not raw_word:
        return ""
    # TAGNT: "ἐν (en)" 형태에서 괄호 음역 제거
    s = re.sub(r"\s*\([^)]*\)\s*", " ", raw_word).strip()
    # TAHOT: 접두사 구분 슬래시('/') 제거 후 온전한 히브리어 어절 복원
    if is_ot:
        s = s.replace("/", "").replace("\\", "").strip()
    else:
        s = s.split()[0].strip() if s else ""
    return unicodedata.normalize("NFC", s)


def clean_step_gloss(raw_gloss):
    if not raw_gloss:
        return ""
    s = str(raw_gloss).strip()
    # TAHOT: "in/ beginning" -> "in beginning", "<obj.>" -> "[obj]"
    s = s.replace("/", " ").replace("_", " ")
    s = re.sub(r"\[[^\]]*\]", "", s)
    s = re.sub(r"\s+", " ", s).strip(" ,;:")
    return s


def parse_stepbible_file(filepath, is_ot, book_filter=None, chapter_filter=None):
    """
    TAHOT / TAGNT 파일을 파싱해 절 단위 딕셔너리 반환:
    verses[(book_ko, chapter, verse)] = [word_dict, ...]
    """
    verses = {}
    clause_counters = {}
    unknown_books = set()

    with open(filepath, "r", encoding="utf-8", errors="replace") as f:
        for line in f:
            if not line or line.startswith("#") or "\t" not in line:
                continue
            cols = line.rstrip("\r\n").split("\t")
            if len(cols) < 5:
                continue
            ref_tok = cols[0].strip()
            m = REF_RE.match(ref_tok)
            if not m:
                continue
            bk_code, ch_s, v_s, w_ord_s, ref_type = m.groups()
            if is_ot and bk_code.lower() == "jud":
                meta = STEP_BOOK_ALIASES["Jdg"]
            else:
                meta = STEP_BOOK_ALIASES.get(bk_code) or STEP_BOOK_ALIASES.get(bk_code.lower())
            if not meta:
                unknown_books.add(bk_code)
                continue
            book_ko = meta["ko"]
            chap = int(ch_s)
            verse = int(v_s)

            if book_filter and book_ko != book_filter and meta["en"].lower() != book_filter.lower():
                continue
            if chapter_filter and chap != chapter_filter:
                continue

            # TAHOT 컬럼: [0]Ref [1]Hebrew [2]Translit [3]Translation [4]dStrongs [5]Grammar ...
            # TAGNT 컬럼: [0]Ref [1]Greek(translit) [2]English [3]dStrongs=Grammar [4]Dictionary=Gloss ...
            if is_ot:
                orig = clean_step_word(cols[1] if len(cols) > 1 else "", True)
                translit = cols[2].strip() if len(cols) > 2 else ""
                gloss = clean_step_gloss(cols[3] if len(cols) > 3 else "")
                dstrongs_raw = cols[4].strip() if len(cols) > 4 else ""
                morph = cols[5].strip() if len(cols) > 5 else ""
                # 마소라 구분자(아스나흐/소프파수크) 기반 절 경계 부여
                vkey = (book_ko, chap, verse)
                c_idx = clause_counters.get(vkey, 1)
                clause_id = f"C{c_idx}"
                if "\u0591" in cols[1] or "\u05C3" in cols[1] or (len(cols) > 6 and "End" in cols[6]):
                    clause_counters[vkey] = c_idx + 1
            else:
                orig = clean_step_word(cols[1] if len(cols) > 1 else "", False)
                m_tr = re.search(r"\(([^)]+)\)", cols[1] if len(cols) > 1 else "")
                translit = m_tr.group(1).strip() if m_tr else ""
                gloss = clean_step_gloss(cols[2] if len(cols) > 2 else "")
                sg_col = cols[3].strip() if len(cols) > 3 else ""
                if "=" in sg_col:
                    dstrongs_raw, morph = sg_col.split("=", 1)
                else:
                    dstrongs_raw, morph = sg_col, ""
                vkey = (book_ko, chap, verse)
                c_idx = clause_counters.get(vkey, 1)
                clause_id = f"C{c_idx}"
                if re.search(r"[,;·.:]$", orig):
                    clause_counters[vkey] = c_idx + 1

            if not orig:
                continue

            base_strongs, ext_strongs = extract_primary_strongs(dstrongs_raw, is_ot)
            vkey = (book_ko, chap, verse)
            verses.setdefault(vkey, []).append({
                "book": book_ko,
                "chapter": chap,
                "verse": verse,
                "word_order": int(w_ord_s),
                "original_word": orig,
                "pronunciation": translit,
                "strongs_id": base_strongs,
                "step_strongs_ext": ext_strongs,
                "step_gloss": gloss,
                "step_morph": morph.strip(),
                "step_clause_id": clause_id,
                "is_ot": is_ot,
            })

    # 각 절 내 word_order 순차 재정렬 (1..N)
    for vkey, wlist in verses.items():
        wlist.sort(key=lambda x: x["word_order"])
        for idx, item in enumerate(wlist, 1):
            item["word_order"] = idx
    if unknown_books:
        print(f"  [WARN] Unmapped book codes in {Path(filepath).name}: {sorted(unknown_books)}")
    return verses


# =====================================================================
# 6. 개역개정 4판 & WEB 1:1 전역 최적 정렬 알고리즘 (Bipartite Best-First)
# =====================================================================
def is_functional_only_word(w):
    """단독 관사(G3588, H9009)나 직접목적어 표지(H853)는 한글 독립 어절과 1:1 억지 매칭 방지"""
    sid = w.get("strongs_id", "")
    morph = w.get("step_morph", "").upper()
    if sid in ("H853", "H9009", "G3588"):
        return True
    if morph in ("HTD", "HTO", "T-NSM", "T-GSM", "T-DSM", "T-ASM", "T-NSF", "T-GSF", "T-DSF", "T-ASF", "T-NSN", "T-ASN", "T-NPM", "T-GPM", "T-APM"):
        return True
    return False


# 개역개정 4판 특유의 한자어 축약(천지/주야/선악/부모 등) & 고어 동사 활용 매핑
KRV_COMPOUND_STRONGS = [
    ("천지", {"H8064", "H776", "G3772", "G1093"}),
    ("주야", {"H3117", "H3915", "G2250", "G3571"}),
    ("선악", {"H2896", "H7451", "G18", "G2556"}),
    ("생사", {"H2416", "H4194", "G2222", "G2288"}),
    ("부모", {"H1", "H517", "G3962", "G3384"}),
    ("남녀", {"H2145", "H5347", "H376", "H802", "G730", "G2338"}),
    ("자녀", {"H1121", "H1323", "G5043", "G5207"}),
    ("형제", {"H251", "G80"}),
    ("이르", {"H559", "H1696", "G3004", "G2036"}),
    ("계시", {"H1961", "G1510", "G2258"}),
    ("계셨", {"H1961", "G1510", "G2258"}),
    ("있으", {"H1961", "G1510", "G2258"}),
    ("이었", {"H1961", "G1510", "G2258"}),
    ("시니라", {"H1961", "G1510", "G2258"}),
    ("만물", {"H3605", "G3956"}),
    ("영생", {"H2416", "H5769", "G2222", "G166"}),
]

VERB_STEM_STRIP_RE = re.compile(r"(하시다|하다|되다|이다|다)$")


def make_korean_roots(kor_str):
    if not kor_str:
        return []
    roots = []
    for tok in re.split(r"[,/()\s~\[\]]+", kor_str):
        t = re.sub(r"[^가-힣]", "", tok)
        if not t:
            continue
        t_stem = VERB_STEM_STRIP_RE.sub("", t).strip()
        t_clean = KOR_SUFFIX_RE.sub("", t_stem).strip()
        if len(t_clean) >= 2:
            roots.append(t_clean)
        elif len(t_stem) >= 2:
            roots.append(t_stem)
    return list(dict.fromkeys(roots))


def align_verse_tokens(wlist, krv_text, web_text, strongs_master):
    """한 절의 원어 어절 리스트에 krv_token_idx / krv_matched_token / web_token_idx / alignment_score 확정 부여"""
    n_words = len(wlist)

    # 1) 개역개정 4판 1:1 정렬 (프론트엔드 `text.split(/(\s+)/)`와 100% 동일한 공백 기준 non-space 인덱스!)
    krv_tokens = [t for t in re.split(r"\s+", (krv_text or "").strip()) if t]
    n_krv = len(krv_tokens)

    # 사전 정보 사전 조회 + korean_trans 보강
    word_meta = []
    for idx, w in enumerate(wlist):
        m_entry = lookup_strongs(strongs_master, w["strongs_id"])
        kor_full = str(m_entry.get("korean", "")).strip()
        kor_primary = kor_full.split(",")[0].strip() if kor_full else ""
        w["korean_trans"] = kor_primary or w.get("step_gloss") or "원어"
        if not w.get("pronunciation") and m_entry.get("pron"):
            w["pronunciation"] = str(m_entry["pron"]).strip("[]")
        w["gloss"] = w.get("step_gloss") or str(m_entry.get("eng", "")).strip()
        w["grammar"] = w.get("step_morph") or ""
        w["krv_token_idx"] = -1
        w["krv_matched_token"] = ""
        w["web_token_idx"] = -1
        w["alignment_score"] = 0.0
        w["data_source"] = "STEPBible TAHOT CC BY 4.0" if w["is_ot"] else "STEPBible TAGNT CC BY 4.0"

        is_verb = bool(re.search(r"(^HV|/V|^V-)", w.get("step_morph", ""), re.I))
        is_prop = bool(re.search(r"(^HNp|/Np)", w.get("step_morph", "")))
        word_meta.append({
            "idx": idx,
            "sid": w["strongs_id"],
            "primary_roots": make_korean_roots(kor_primary),
            "all_roots": make_korean_roots(kor_full),
            "is_func": is_functional_only_word(w),
            "is_verb": is_verb,
            "is_prop": is_prop,
            "ratio": (idx + 0.5) / max(1, n_words),
        })

    if n_krv > 0:
        pairs = []
        for t_idx, raw_tok in enumerate(krv_tokens):
            clean_tok = re.sub(r"[^가-힣]", "", raw_tok)
            if not clean_tok:
                continue
            stripped = KOR_SUFFIX_RE.sub("", clean_tok)
            tok_ratio = (t_idx + 0.5) / max(1, n_krv)
            tok_is_verb = bool(KOR_VERB_END_RE.search(clean_tok))
            one_char = stripped if len(stripped) == 1 else (clean_tok if len(clean_tok) == 1 else "")

            for wm in word_meta:
                if wm["is_func"]:
                    continue
                score = 0.0
                # (a) 1글자 핵심어 Strong's 직결 (최우선 1.00)
                if one_char and one_char in KOR_1CHAR_STRONGS and wm["sid"] in KOR_1CHAR_STRONGS[one_char]:
                    score = 0.96
                # (b) 대표 한글 어근 정확 포함
                elif any((rt in clean_tok) or (len(stripped) >= 2 and stripped in rt) for rt in wm["primary_roots"]):
                    score = 0.88
                # (c) 확장 한글 어근 포함
                elif any((rt in clean_tok) or (len(stripped) >= 2 and stripped in rt) for rt in wm["all_roots"]):
                    score = 0.76
                # (d) 개역개정 한자어 축약/고어 동사 매핑 (예: 천지를 -> 하늘/땅, 계시니라/계셨으니 -> G1510)
                else:
                    for comp_kw, comp_sids in KRV_COMPOUND_STRONGS:
                        if comp_kw in clean_tok and wm["sid"] in comp_sids:
                            score = 0.82
                            break

                if score > 0:
                    if wm["is_verb"] and tok_is_verb:
                        score += 0.05
                    if wm["is_prop"] and len(stripped) >= 2 and any(rt == stripped for rt in wm["primary_roots"]):
                        score += 0.06
                    pos_penalty = abs(wm["ratio"] - tok_ratio) * 0.14
                    final_score = round(min(1.0, max(0.1, score - pos_penalty)), 2)
                    pairs.append((final_score, wm["idx"], t_idx, raw_tok))

        # 전역 최고 점수 쌍부터 1:1 확정 매칭 (충돌 0%)
        pairs.sort(key=lambda x: x[0], reverse=True)
        used_words = set()
        used_tokens = set()
        compound_allow_2 = {"천지", "주야", "선악", "생사", "부모", "남녀", "자녀", "영생"}
        token_use_count = {}
        for sc, w_idx, t_idx, raw_tok in pairs:
            if w_idx in used_words:
                continue
            max_uses = 2 if any(ck in raw_tok for ck in compound_allow_2) else 1
            if token_use_count.get(t_idx, 0) >= max_uses:
                continue
            used_words.add(w_idx)
            token_use_count[t_idx] = token_use_count.get(t_idx, 0) + 1
            wlist[w_idx]["krv_token_idx"] = t_idx
            wlist[w_idx]["krv_matched_token"] = raw_tok
            wlist[w_idx]["alignment_score"] = sc

    # 2) WEB 영어성경 1:1 정렬 (영어 단어 인덱스: 알파벳 토큰 기준 0..M-1)
    web_words = re.findall(r"[A-Za-z'-]+", web_text or "")
    n_web = len(web_words)
    if n_web > 0:
        wpairs = []
        for wt_idx, wtok in enumerate(web_words):
            clean_w = re.sub(r"[^a-z]", "", wtok.lower())
            if len(clean_w) < 2 or clean_w in ENG_STOP:
                continue
            wt_ratio = (wt_idx + 0.5) / max(1, n_web)
            for idx, w in enumerate(wlist):
                if word_meta[idx]["is_func"]:
                    continue
                g_toks = [t for t in re.split(r"[^a-z]+", (w.get("step_gloss") or w.get("gloss") or "").lower()) if len(t) >= 2 and t not in ENG_STOP]
                if not g_toks:
                    continue
                sc = 0.0
                if clean_w in g_toks:
                    sc = 0.95
                elif len(clean_w) >= 4 and any(gt.startswith(clean_w[:4]) or clean_w.startswith(gt[:4]) for gt in g_toks):
                    sc = 0.78
                if sc > 0:
                    sc = round(max(0.1, sc - abs(word_meta[idx]["ratio"] - wt_ratio) * 0.15), 2)
                    wpairs.append((sc, idx, wt_idx))

        wpairs.sort(key=lambda x: x[0], reverse=True)
        used_w = set()
        used_wt = set()
        for sc, w_idx, wt_idx in wpairs:
            if w_idx in used_w or wt_idx in used_wt:
                continue
            used_w.add(w_idx)
            used_wt.add(wt_idx)
            wlist[w_idx]["web_token_idx"] = wt_idx

    return wlist


# =====================================================================
# 7. Supabase REST 배치 업서트 (표준 라이브러리 urllib만 사용)
# =====================================================================
DB_COLUMNS = [
    "book", "chapter", "verse", "word_order",
    "original_word", "pronunciation", "korean_trans", "gloss",
    "strongs_id", "grammar",
    "step_gloss", "step_morph", "step_strongs_ext", "step_clause_id",
    "krv_token_idx", "krv_matched_token", "web_token_idx", "alignment_score", "data_source",
]


def upload_batch_to_supabase(base_url, service_key, rows, batch_size=400):
    endpoint = f"{base_url.rstrip('/')}/rest/v1/interlinear_bible?on_conflict=book,chapter,verse,word_order"
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=minimal",
    }
    total = len(rows)
    uploaded = 0
    for start in range(0, total, batch_size):
        chunk = [{c: r.get(c) for c in DB_COLUMNS} for r in rows[start:start + batch_size]]
        payload = json.dumps(chunk, ensure_ascii=False).encode("utf-8")
        for attempt in range(4):
            try:
                req = urllib.request.Request(endpoint, data=payload, headers=headers, method="POST")
                with urllib.request.urlopen(req, timeout=60) as resp:
                    if resp.status in (200, 201, 204):
                        uploaded += len(chunk)
                        break
            except urllib.error.HTTPError as he:
                body = he.read().decode("utf-8", errors="ignore")
                if attempt == 3:
                    raise RuntimeError(f"Supabase HTTP {he.code}: {body[:300]}")
                time.sleep(1.5 * (attempt + 1))
            except Exception as e:
                if attempt == 3:
                    raise RuntimeError(f"Supabase upload failed: {e}")
                time.sleep(1.5 * (attempt + 1))
        if uploaded % 4000 == 0 or uploaded == total:
            print(f"  [SUPABASE] {uploaded:,} / {total:,} rows upserted ({round(uploaded / max(1, total) * 100, 1)}%)")
    return uploaded


def run_interactive_menu(args):
    print("=" * 72)
    print("  QT-Diary Stage 3: STEPBible TAHOT/TAGNT + 개역개정4판 1:1 확정 정렬")
    print("=" * 72)
    print("  1) 창세기 1장 빠른 1:1 정렬 테스트 (DB 변경 없음 · 미리보기)")
    print("  2) 전체 66권 CSV 추출 (scripts/out/interlinear_stage3_full.csv)")
    print("  3) 전체 66권 Supabase 자동 업서트 (.env / .env.local 키 사용)")
    print("  4) 특정 성경권만 Supabase 업서트 (예: 창세기, 요한복음, 로마서)")
    print("  5) 종료")
    print("=" * 72)
    choice = input("실행할 번호를 입력하세요 (1-5): ").strip()

    if choice == "1":
        args.dry_run = True
        args.book = "창세기"
        args.chapter = 1
        return True
    if choice == "2":
        args.export_csv = True
        return True
    if choice == "3":
        print("[확인] Supabase SQL Editor에서 20270102_interlinear_stage3_alignment.sql을 먼저 1회 실행하셨나요?")
        ok = input("계속 진행하려면 Enter (취소: n): ").strip().lower()
        if ok == "n":
            return False
        args.upload_supabase = True
        return True
    if choice == "4":
        bk = input("성경 권명을 입력하세요 (예: 창세기, 시편, 요한복음, 로마서): ").strip()
        if not bk:
            print("권명이 비어 있어 취소했습니다.")
            return False
        args.upload_supabase = True
        args.book = bk
        return True
    return False


def main():
    try:
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        if hasattr(sys.stdin, "reconfigure"):
            sys.stdin.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    parser = argparse.ArgumentParser(description="QT-Diary Stage 3 STEPBible & KRV4 1:1 Alignment ETL")
    parser.add_argument("--menu", action="store_true", help="대화형 한글 메뉴 실행")
    parser.add_argument("--dry-run", action="store_true", help="DB 업로드 없이 정렬 결과 미리보기만 출력")
    parser.add_argument("--export-csv", action="store_true", help="scripts/out/interlinear_stage3_full.csv 생성")
    parser.add_argument("--upload-supabase", action="store_true", help="Supabase interlinear_bible 테이블 자동 업서트")
    parser.add_argument("--book", type=str, default=None, help="특정 성경권만 처리 (예: 창세기, 요한복음)")
    parser.add_argument("--chapter", type=int, default=None, help="특정 장만 처리 (예: 1)")
    parser.add_argument("--only-ot", action="store_true", help="구약(TAHOT)만 처리")
    parser.add_argument("--only-nt", action="store_true", help="신약(TAGNT)만 처리")
    parser.add_argument("--force-download", action="store_true", help="캐시 무시하고 STEPBible 원천 재다운로드")
    args = parser.parse_args()

    if args.menu:
        if not run_interactive_menu(args):
            print("작업을 종료합니다.")
            return
    elif not (args.dry_run or args.export_csv or args.upload_supabase):
        args.dry_run = True
        if not args.book:
            args.book = "창세기"
            args.chapter = 1

    env = load_dotenv()
    strongs_master = load_strongs_master()
    krv4_verses = load_krv4_bible()
    web_verses = load_web_bible()

    files = download_stepbible_files(only_ot=args.only_ot, only_nt=args.only_nt, force=args.force_download)
    if not files:
        print("[ERROR] STEPBible 원천 파일이 없습니다. 인터넷 연결을 확인해 주세요.")
        sys.exit(1)

    all_rows = []
    aligned_count = 0
    verse_count = 0

    for fpath, is_ot in files:
        parsed_verses = parse_stepbible_file(fpath, is_ot, book_filter=args.book, chapter_filter=args.chapter)
        for vkey, wlist in parsed_verses.items():
            verse_count += 1
            krv_txt = krv4_verses.get(vkey, "")
            web_txt = web_verses.get(vkey, "")
            aligned = align_verse_tokens(wlist, krv_txt, web_txt, strongs_master)
            for row in aligned:
                if row["krv_token_idx"] >= 0:
                    aligned_count += 1
                all_rows.append(row)

    total_words = len(all_rows)
    ratio = round((aligned_count / max(1, total_words)) * 100, 1)
    print(f"\n[SUMMARY] Verses: {verse_count:,} | Words: {total_words:,} | KRV 1:1 Aligned: {aligned_count:,} ({ratio}%)")

    if args.dry_run:
        print("\n=== DRY-RUN SAMPLE (First 25 aligned words) ===")
        for r in all_rows[:25]:
            print(
                f"  {r['book']} {r['chapter']}:{r['verse']} #{r['word_order']:2d} | "
                f"{r['original_word']:14s} ({r['strongs_id']:6s}) [{r['step_clause_id']}] | "
                f"KRV[{r['krv_token_idx']:2d}]={r['krv_matched_token'] or '-':12s} (score={r['alignment_score']:.2f}) | "
                f"gloss={r['step_gloss']}"
            )

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    report = {
        "verses": verse_count,
        "total_words": total_words,
        "krv_aligned_words": aligned_count,
        "krv_alignment_pct": ratio,
        "book_filter": args.book,
        "chapter_filter": args.chapter,
        "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    }
    (OUT_DIR / "stage3_audit_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.export_csv:
        csv_name = f"interlinear_stage3_{args.book or 'full'}.csv"
        csv_path = OUT_DIR / csv_name
        with open(csv_path, "w", encoding="utf-8-sig", newline="") as cf:
            writer = csv.DictWriter(cf, fieldnames=DB_COLUMNS)
            writer.writeheader()
            for r in all_rows:
                writer.writerow({c: r.get(c, "") for c in DB_COLUMNS})
        print(f"[CSV READY] {csv_path} ({csv_path.stat().st_size:,}B, {total_words:,} rows)")

    if args.upload_supabase:
        sb_url = env.get("SUPABASE_URL") or env.get("REACT_APP_SUPABASE_URL")
        sb_key = env.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()

        def detect_jwt_role(token):
            try:
                parts = token.split(".")
                if len(parts) >= 2:
                    pad = "=" * ((4 - len(parts[1]) % 4) % 4)
                    payload = json.loads(base64.urlsafe_b64decode(parts[1] + pad).decode("utf-8", errors="ignore"))
                    return str(payload.get("role", ""))
            except Exception:
                pass
            return ""

        if not sb_url:
            print("[ERROR] .env 또는 .env.local에 REACT_APP_SUPABASE_URL을 설정해 주세요.")
            sys.exit(1)

        role = detect_jwt_role(sb_key) if sb_key else "missing"
        if not sb_key or role == "anon":
            print("\n" + "=" * 72)
            print("  [안내] SUPABASE_SERVICE_ROLE_KEY가 필요합니다! (현재: " + ("미설정" if not sb_key else "anon 읽기 전용 키") + ")")
            print("  Supabase 대시보드 -> Project Settings -> API -> service_role (secret) 복사")
            print("=" * 72)
            pasted = input("  service_role 키를 여기에 붙여넣고 Enter (취소: 빈 엔터): ").strip()
            if not pasted:
                print("[CANCEL] 업로드가 취소되었습니다. .env.local에 SUPABASE_SERVICE_ROLE_KEY=... 추가 후 재실행하세요.")
                sys.exit(1)
            sb_key = pasted
            save_ans = input("  다음부터 자동 인식되도록 .env.local에 저장할까요? (Y/n): ").strip().lower()
            if save_ans != "n":
                env_local = ROOT_DIR / ".env.local"
                existing = env_local.read_text(encoding="utf-8", errors="ignore") if env_local.exists() else ""
                if "SUPABASE_SERVICE_ROLE_KEY=" in existing:
                    existing = re.sub(r"^SUPABASE_SERVICE_ROLE_KEY=.*$", f"SUPABASE_SERVICE_ROLE_KEY={sb_key}", existing, flags=re.M)
                else:
                    existing = (existing.rstrip() + "\n" if existing.strip() else "") + f"SUPABASE_SERVICE_ROLE_KEY={sb_key}\n"
                env_local.write_text(existing, encoding="utf-8")
                print(f"  [SAVED] {env_local} 에 SUPABASE_SERVICE_ROLE_KEY 저장 완료!")

        print(f"[UPLOAD] Target Supabase: {sb_url} (role={detect_jwt_role(sb_key) or 'secret'})")
        upload_batch_to_supabase(sb_url, sb_key, all_rows)
        print("[DONE] Supabase interlinear_bible Stage 3 업서트가 완료되었습니다!")


if __name__ == "__main__":
    main()
