@echo off
chcp 65001 >nul
title 블라썸 공방 Pro 독립형 오프라인 앱 1클릭 자동 구축
cd /d "%~dp0"
echo ====================================================================
echo   기존 앱은 전혀 건드리지 않고 상위 폴더(..\BlossomAtelierOffline)에
echo   블라썸 공방 + 해성 영상·자막 송출 + 모든 폰트를 완전 복사하여
echo   독립형 오프라인 데스크톱 프로그램을 100% 자동 생성합니다.
echo ====================================================================
python build_blossom_offline_app.py --source . --target ..\BlossomAtelierOffline
echo.
pause
