@echo off
chcp 65001 >nul
cd /d "%~dp0.."
python scripts\fix_tinyasr_wasm_env.py
pause
