@echo off
setlocal
cd /d "%~dp0.."
if exist "dist\backend\app\launcher.js" node dist\backend\app\launcher.js --stop
