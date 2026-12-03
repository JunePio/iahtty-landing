@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [iAhtti] 3D 인터랙티브 북 로컬 미리보기 서버를 시작합니다...
echo 브라우저가 자동으로 열립니다. 종료하려면 이 창에서 Ctrl+C를 누르세요.
npm run preview -- --open
pause
