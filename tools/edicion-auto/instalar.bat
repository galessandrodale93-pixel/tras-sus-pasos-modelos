@echo off
chcp 65001 >nul
title Habitat - Instalar la edicion automatica de clases
cd /d "%~dp0"
echo.
echo  Instalando la edicion automatica de clases de Habitat...
echo  (tarda unos minutos; no cierres esta ventana)
echo.
where py >nul 2>nul || winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements --silent
where ffmpeg >nul 2>nul || winget install -e --id Gyan.FFmpeg --accept-package-agreements --accept-source-agreements --silent
set "PY="
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "PY=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
if not defined PY for /f "delims=" %%i in ('py -3 -c "import sys;print(sys.executable)" 2^>nul') do set "PY=%%i"
if not defined PY (
  echo  No pude encontrar Python. Cerrá esta ventana, abrila de nuevo y volvé a ejecutar instalar.bat.
  pause & exit /b 1
)
echo  Python: %PY%
"%PY%" -m pip install --no-cache-dir --upgrade pip >nul
"%PY%" -m pip install --no-cache-dir faster-whisper opencv-python-headless numpy scipy requests pymupdf pywin32
if errorlevel 1 ( echo  Fallo la instalacion de paquetes. & pause & exit /b 1 )
set "PYW=%PY:python.exe=pythonw.exe%"
if not exist "%PYW%" set "PYW=%PY%"
if not exist "Trabajo" mkdir "Trabajo"
for /f "usebackq delims=" %%e in (`"%PY%" -c "import json;print(json.load(open('config.json',encoding='utf-8'))['entrada'])"`) do if not exist "%%e" mkdir "%%e"
echo  Descargando el modelo de transcripcion (una sola vez)...
"%PY%" -c "from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8')"
schtasks /create /tn "Habitat - Edicion automatica de clases" /tr "\"%PYW%\" \"%~dp0edicion.py\"" /sc minute /mo 30 /f >nul
if errorlevel 1 ( echo  No pude crear la tarea programada de Windows. & pause & exit /b 1 )
echo.
echo  Listo! Cada 30 minutos la compu revisa si hay clases nuevas para editar.
echo  Dejá cada clase en su carpeta dentro de:
for /f "usebackq delims=" %%e in (`"%PY%" -c "import json;print(json.load(open('config.json',encoding='utf-8'))['entrada'])"`) do echo    %%e
echo.
pause
