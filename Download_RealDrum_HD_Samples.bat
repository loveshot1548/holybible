@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo [해성교회 VJ · 뮤직 스튜디오] 14피스 실사 어쿠스틱 드럼 HD 샘플 자동 설치를 시작합니다...
echo.
node scripts\download-drum-samples.js
echo.
pause
