@echo off
title SyncSphere Real-Time Collaborative Workspace
cd /d "%~dp0"
set "PATH=%~dp0.tools\node;%PATH%"
echo =======================================================
echo   SyncSphere Real-Time Collaborative Workspace
echo   Opening at: http://localhost:4000
echo =======================================================
cd server
node src\server.js
pause
