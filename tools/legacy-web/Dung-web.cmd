@echo off
setlocal
cd /d "%~dp0..\.."
chcp 65001 >nul
node tools\legacy-web\run.cjs --stop
if errorlevel 1 pause
