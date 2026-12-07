@echo off
chcp 936 >nul
title 美团生活 - 后台服务（卜宁 24001010202）
cd /d %~dp0backend
echo.
echo  ============================================
echo   美团生活 前端  http://localhost:8330/index.html
echo   后台管理      http://localhost:8330/admin/index.html
echo   关掉这个窗口就停止服务
echo  ============================================
echo.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8330/index.html"
node server.js
pause
