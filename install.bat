@echo off
echo ================================
echo   FreeWave Node Installer
echo   Giving the world free internet
echo ================================

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo Node.js not found. Please install from https://nodejs.org/
    pause
    exit /b
)

where git >nul 2>nul
if %errorlevel% neq 0 (
    echo Git not found. Please install from https://git-scm.com/
    pause
    exit /b
)

npm install
if not exist .env (
    copy .env.example .env
    echo Created .env file. Please edit it to set your HUB_URL.
)

echo Setup complete. Start your node with: npm run node
pause
