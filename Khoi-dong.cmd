@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(+(a<22||(a===22&&b<12)))" >nul 2>&1
if errorlevel 1 (
 echo ExamDesk can Node.js 22.12 tro len va npm.
 goto :fail
)
set "MODE="
if /I "%~1"=="--no-browser" set "MODE=--no-browser"
node --disable-warning=ExperimentalWarning --experimental-strip-types app.mts %MODE%
if errorlevel 1 goto :fail
exit /b 0
:fail
if /I not "%~1"=="--no-browser" pause
exit /b 1
