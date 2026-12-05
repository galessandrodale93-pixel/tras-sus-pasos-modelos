@echo off
chcp 65001 >nul
cd /d "%~dp0"
py -3 edicion.py --estado
echo.
set /p N=Escribí (o pegá) el nombre de la carpeta de la clase a reintentar: 
py -3 edicion.py --reintentar "%N%"
pause
