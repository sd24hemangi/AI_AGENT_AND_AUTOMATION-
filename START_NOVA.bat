@echo off
title Nova AI — File Server
color 0A
echo.
echo  ╔══════════════════════════════════════╗
echo  ║      NOVA AI — Starting Server       ║
echo  ╚══════════════════════════════════════╝
echo.

:: Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo  [ERROR] Python not found!
    echo.
    echo  Please install Python from:
    echo  https://www.python.org/downloads/
    echo.
    echo  Make sure to check "Add Python to PATH"
    echo  during installation.
    pause
    exit /b
)

echo  [OK] Python found!
echo  [OK] Starting Nova Server on port 9999...
echo.
echo  Open index.html in Chrome or Edge.
echo  Then speak voice commands like:
echo    "Create file hello.txt"
echo    "Delete file hello.txt"
echo    "Rename file old.txt to new.txt"
echo    "List files"
echo.
echo  Press Ctrl+C to stop the server.
echo.

:: Run the server
python nova_server.py

pause
