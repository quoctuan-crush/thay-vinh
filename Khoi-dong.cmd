@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node apps\desktop\build.cjs
if errorlevel 1 pause
