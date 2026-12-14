@echo off
setlocal
cd /d "%~dp0"
set "app=.runtime\native\ExamDesk.exe"
if not exist "%app%" goto build
powershell.exe -NoProfile -NonInteractive -Command "$dir='apps/desktop-native';$exe=Get-Item -LiteralPath '.runtime/native/ExamDesk.exe';if (Get-ChildItem -LiteralPath $dir -File -Recurse | Where-Object { $_.Extension -in '.cs','.manifest','.config','.cmd','.png','.ico' -and $_.LastWriteTimeUtc -gt $exe.LastWriteTimeUtc }) {if (Get-Process -Name ExamDesk -ErrorAction SilentlyContinue | Where-Object Path -eq $exe.FullName) {exit 2};exit 1}"
if "%errorlevel%"=="2" (
    echo Da co ban cap nhat. Hay luu du lieu, dong ExamDesk roi chay lai Khoi-dong.cmd.
    start "" "%app%"
    pause
    exit /b 0
)
if not errorlevel 1 goto launch
:build
call apps\desktop-native\build.cmd
if errorlevel 1 (
    pause
    exit /b 1
)
:launch
start "" "%app%"
