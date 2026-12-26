@echo off
cd /d %~dp0
call npm install
call npm run package-win
echo.
echo Done: dist\CallCopilot-win32-x64\CallCopilot.exe
pause
