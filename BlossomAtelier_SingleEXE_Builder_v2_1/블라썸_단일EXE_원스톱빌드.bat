@echo off
chcp 65001 >nul
title 블라썸 공방 Pro — 단일 실행 파일(.exe) 원스톱 빌드 v2.1
cd /d "%~dp0"
echo ====================================================================
echo   [1회 빌드] 원본 소스 + src 폰트 + 해성 자막/송출 전체를 복사해
echo   바탕화면\BlossomAtelierPro.exe 단일 실행 파일 1개로 구워냅니다.
echo ====================================================================
python build_blossom_single_exe.py --source . --target "%TEMP%\BlossomAtelier_BuildWork"
echo.
pause
