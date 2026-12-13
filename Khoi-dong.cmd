@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node run.cjs
if errorlevel 1 pause
