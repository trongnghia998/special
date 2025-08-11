@echo off
echo =====================================
echo   COSMIC SOCIAL NETWORK SERVER
echo =====================================
echo.

echo Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo Node.js version:
node --version

echo.
echo Checking MongoDB connection...
echo If MongoDB is not running, please start it first.
echo.

echo Starting Cosmic Social Network server...
echo Server will be available at: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

npm run dev
