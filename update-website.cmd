@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
set "PY=python"
if exist "D:\software\anaconda\python.exe" set "PY=D:\software\anaconda\python.exe"
"%PY%" -X utf8 -c "import bs4, tomlkit" >nul 2>&1
if errorlevel 1 (
    echo Python 3.10+ is required. Install dependencies with:
    echo "%PY%" -m pip install beautifulsoup4 tomlkit
    popd
    pause
    exit /b 1
)
"%PY%" -X utf8 scripts\sync-scholar.py --menu
set "RESULT=%ERRORLEVEL%"
popd
pause
exit /b %RESULT%
