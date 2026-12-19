@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PY=%LOCALAPPDATA%\Programs\Python\Python312\pythonw.exe"
if not exist "%PY%" set "PY=pythonw"
start "" "%PY%" "%~dp0edicion.py"
echo  Listo: la edicion automatica arranco ahora (sigue sola en segundo plano).
timeout /t 5 >nul
