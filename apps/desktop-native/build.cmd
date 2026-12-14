@echo off
setlocal
cd /d "%~dp0..\.."
set "compiler=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%compiler%" (
    echo Can Windows x64 va .NET Framework 4.8.
    exit /b 1
)
if not exist ".runtime\native" mkdir ".runtime\native"
set "entry=/target:winexe /main:ExamDesk.Program /out:.runtime\native\ExamDesk.exe"
set "extra="
if /i "%~1"=="test" (
    set "entry=/target:exe /main:ExamDesk.Smoke /out:.runtime\native\NativeSmoke.exe"
    set "extra=tests\desktop-native\Smoke.cs"
)
"%compiler%" /nologo /define:EXAMDESK_STANDALONE /utf8output /codepage:65001 /optimize+ /platform:x64 /nowarn:0649 /win32manifest:apps\desktop-native\app.manifest %entry% /win32icon:apps\desktop-native\Assets\ExamDesk.ico /resource:apps\desktop-native\Assets\campus.png,campus.png /resource:apps\desktop-native\Assets\icons.png,icons.png /resource:apps\desktop-native\Assets\mark.png,mark.png /reference:System.dll,System.Core.dll,System.Windows.Forms.dll,System.Drawing.dll,System.Web.Extensions.dll apps\desktop-native\*.cs %extra%
if errorlevel 1 exit /b 1
copy /y "apps\desktop-native\App.config" ".runtime\native\ExamDesk.exe.config" >nul
if /i "%~1"=="test" copy /y "apps\desktop-native\App.config" ".runtime\native\NativeSmoke.exe.config" >nul
exit /b 0
