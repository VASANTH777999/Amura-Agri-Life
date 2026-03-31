@echo off
title Amura Agri-Life Farms - Server
color 0A

echo.
echo  ==========================================
echo    AMURA AGRI-LIFE FARMS
echo    Own Your Farm. Access a Living Ecosystem.
echo  ==========================================
echo.

:: Check if Node.js is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  [ERROR] Node.js is not installed or not in PATH.
    echo  Please download and install Node.js from https://nodejs.org
    echo.
    pause
    exit /b 1
)

echo  [OK] Node.js found:
node --version
echo.

:: Navigate to the amura folder
cd /d "%~dp0"

:: Install dependencies if node_modules doesn't exist
if not exist "node_modules\" (
    echo  [INFO] Installing dependencies...
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo  [ERROR] npm install failed. Check your internet connection.
        pause
        exit /b 1
    )
    echo.
    echo  [OK] Dependencies installed successfully.
    echo.
)

:: Kill any process already using port 3000
echo  [INFO] Checking if port 3000 is in use...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1
echo.

:: Start the server
echo  [START] Starting Amura server...
echo.
echo  ==========================================
echo    Website:  http://localhost:3000
echo    Press Ctrl+C to stop the server
echo  ==========================================
echo.

:: Open browser after a short delay (server will print actual port if 3000 is taken)
start "" /b cmd /c "timeout /t 3 >nul && start http://localhost:3000"

:: Start Node server (auto-finds next free port if 3000 is busy)
node server.js

pause
