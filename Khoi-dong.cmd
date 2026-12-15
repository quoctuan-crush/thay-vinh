@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul

set "PY=python"
if exist ".venv\Scripts\python.exe" set "PY=.venv\Scripts\python.exe"

set "PYTHONDONTWRITEBYTECODE=1"
"%PY%" -c "import sys; sys.exit(sys.version_info < (3,11))" >nul 2>&1
if errorlevel 1 (
    echo Can cai Python 3.11 tro len va them python vao PATH.
    pause
    exit /b 1
)

"%PY%" -c "import pymongo, numpy, pydantic; from pydantic import StringConstraints; assert (2,10) <= tuple(map(int,pydantic.__version__.split('.')[:2])) < (3,0) and (4,8) <= pymongo.version_tuple < (5,0) and (1,26) <= tuple(map(int,numpy.__version__.split('.')[:2])) < (3,0)" >nul 2>&1
if errorlevel 1 (
    echo Dang cai dat thu vien Python can thiet cho ExamDesk...
    "%PY%" -m pip install -r apps\desktop-app\requirements.txt
    if errorlevel 1 (
        echo Khong the cai thu vien Python. Hay kiem tra Python 3.11+ va thu lai.
        pause
        exit /b 1
    )
)

set "MODE="
if /I "%~1"=="--no-browser" set "MODE=--no-browser"
"%PY%" -X utf8 -B apps\desktop-app\launcher.py %MODE%
if errorlevel 1 (
    pause
    exit /b 1
)
exit /b 0
