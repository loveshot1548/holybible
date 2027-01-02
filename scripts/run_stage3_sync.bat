@echo off
setlocal
chcp 65001 > nul
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8
cd /d "%~dp0.."
where python > nul 2>&1
if %errorlevel%==0 (
  python "%~dp0stage3_stepbible_sync.py" --menu
) else (
  py -3 "%~dp0stage3_stepbible_sync.py" --menu
)
echo.
pause
endlocal
