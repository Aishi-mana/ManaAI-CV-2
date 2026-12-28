@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
  "data\music-tools\Scripts\python.exe" -B -u "scripts\japanese_cover_preview.py" --full
) else (
  "data\music-tools\Scripts\python.exe" -B -u "scripts\japanese_cover_preview.py" --full "%~1"
)
pause
