@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Iniciar-RoadSignal.ps1" %*
set "resultado=%ERRORLEVEL%"
pause
exit /b %resultado%
