@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Call Copilot local server: http://localhost:8765
start "" http://localhost:8765
py -m http.server 8765 2>nul || python -m http.server 8765 2>nul || npx --yes serve -l 8765 .
pause
