@echo off
chcp 65001 >nul
echo ============================================================
echo   QT Diary 예배노트 — TinyASR 한국어 오프라인 STT 에셋 설치
echo ============================================================
echo.
python scripts\download_tinyasr_ko.py %*
echo.
pause
