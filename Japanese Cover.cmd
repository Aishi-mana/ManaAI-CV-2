@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
  "data\music-tools\Scripts\python.exe" -B -u "scripts\japanese_cover_preview.py"
) else (
  "data\music-tools\Scripts\python.exe" -B -u "scripts\japanese_cover_preview.py" "%~1"
)
pause
