@echo off
chcp 65001 >nul
cd /d "%~dp0.."
python scripts\fix_tinyasr_universal_v2.py
pause
