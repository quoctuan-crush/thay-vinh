@echo off
setlocal
cd /d "%~dp0"
set "app=.runtime\native\ExamDesk.exe"
if not exist "%app%" goto build
powershell.exe -NoProfile -NonInteractive -Command "$dir='apps/desktop-native';$built=(Get-Item -LiteralPath '.runtime/native/ExamDesk.exe').LastWriteTimeUtc;if (Get-ChildItem -LiteralPath $dir -File -Recurse | Where-Object { $_.Extension -in '.cs','.manifest','.config','.cmd','.png','.ico' -and $_.LastWriteTimeUtc -gt $built }) {exit 1}"
if not errorlevel 1 goto launch
:build
call apps\desktop-native\build.cmd
if errorlevel 1 (
    pause
    exit /b 1
)
:launch
start "" "%app%"
