@echo off
setlocal
cd /d "%~dp0.."
if exist "dist\src\backend\src\desktop\launcher.js" node dist\src\backend\src\desktop\launcher.js --stop
