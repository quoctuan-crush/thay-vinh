@echo off
setlocal
cd /d "%~dp0.."
if exist ".runtime\native\ExamDesk.exe" start "" ".runtime\native\ExamDesk.exe" --close
