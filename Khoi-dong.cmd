@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(+(a<22||(a===22&&b<12)))" >nul 2>&1
if errorlevel 1 (
 echo ExamDesk can Node.js 22.12 tro len va npm.
 goto :fail
)
set "PY=python"
if exist ".venv\Scripts\python.exe" set "PY=.venv\Scripts\python.exe"
set "PYTHONDONTWRITEBYTECODE=1"
"%PY%" -B -c "import sys; sys.exit(sys.version_info < (3,11))" >nul 2>&1
if errorlevel 1 (
 echo Can cai Python 3.11 tro len.
 goto :fail
)
"%PY%" -B -c "import yaml, numpy, pydantic; from pydantic import StringConstraints; assert (2,10) <= tuple(map(int,pydantic.__version__.split('.')[:2])) < (3,0) and (1,26) <= tuple(map(int,numpy.__version__.split('.')[:2])) < (3,0)" >nul 2>&1
if errorlevel 1 (
 "%PY%" -m pip install -r requirements.txt
 if errorlevel 1 goto :fail
)
set "MODE="
if /I "%~1"=="--no-browser" set "MODE=--no-browser"
node --disable-warning=ExperimentalWarning --experimental-strip-types app.mts %MODE%
if errorlevel 1 goto :fail
exit /b 0
:fail
if /I not "%~1"=="--no-browser" pause
exit /b 1
