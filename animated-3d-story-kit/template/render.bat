@echo off
REM Render video penuh di Windows: video tanpa suara, lalu digabung dengan voice-over -> out\final.mp4
cd /d "%~dp0"
if not exist node_modules call npm install
call npm run render || goto :err
call npm run mux || goto :err
echo SELESAI: out\final.mp4
pause
exit /b 0
:err
echo Render gagal, lihat pesan di atas.
pause
