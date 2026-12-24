# yt-frame-api/main.py
# 초경량 단발 유튜브 정지 프레임 추출 API (모바일/아이패드 예배노트 영상 바로 스캔용)
# - 실시간 스트리밍/WebSocket 없음: [영상 바로 스캔] 클릭 순간에만 HTTP GET 1회 처리
# - 같은 영상 스트림 URL 5분 메모리 캐시 -> 2번째 스캔부터 약 0.5초 응답
import re
import subprocess
import time
from typing import Dict, Tuple
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

app = FastAPI(title="GTC YouTube Frame OCR API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["*"],
)

VIDEO_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{11}$")
STREAM_CACHE: Dict[str, Tuple[str, bool, float]] = {}


def resolve_stream_url(video_id: str) -> Tuple[str, bool]:
    now = time.time()
    cached = STREAM_CACHE.get(video_id)
    if cached and cached[2] > now:
        return cached[0], cached[1]

    yt_url = f"https://www.youtube.com/watch?v={video_id}"
    cmd = [
        "yt-dlp",
        "--no-warnings",
        "--no-playlist",
        "-f",
        "bestvideo[height<=1080][ext=mp4]/best[height<=1080]/best",
        "--print",
        "%(is_live)s",
        "--get-url",
        yt_url,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=20)
    if proc.returncode != 0:
        raise HTTPException(status_code=502, detail=f"yt-dlp failed: {proc.stderr.strip()[:180]}")

    lines = [ln.strip() for ln in proc.stdout.splitlines() if ln.strip()]
    if len(lines) < 2:
        raise HTTPException(status_code=502, detail="Could not resolve YouTube stream URL")

    is_live = lines[0].lower() == "true"
    stream_url = lines[1]
    STREAM_CACHE[video_id] = (stream_url, is_live, now + (45 if is_live else 300))
    return stream_url, is_live


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/api/youtube-frame")
def get_youtube_frame(
    v: str = Query(..., description="11-char YouTube video ID"),
    sec: int = Query(0, ge=0, le=43200, description="Timestamp in seconds"),
):
    video_id = v.strip()
    if not VIDEO_ID_RE.match(video_id):
        raise HTTPException(status_code=400, detail="Invalid YouTube video ID")

    stream_url, is_live = resolve_stream_url(video_id)

    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error"]
    if not is_live and sec > 0:
        cmd += ["-ss", str(sec)]
    cmd += [
        "-i",
        stream_url,
        "-frames:v",
        "1",
        "-vf",
        "scale='min(1280,iw)':-2",
        "-q:v",
        "3",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "pipe:1",
    ]

    proc = subprocess.run(cmd, capture_output=True, timeout=20)
    if proc.returncode != 0 or not proc.stdout:
        STREAM_CACHE.pop(video_id, None)
        raise HTTPException(status_code=502, detail="Frame extraction failed")

    return Response(
        content=proc.stdout,
        media_type="image/jpeg",
        headers={"Cache-Control": "no-store"},
    )
