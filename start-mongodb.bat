@echo off
echo Starting MongoDB...
echo.
echo Checking if MongoDB is already running...
tasklist /FI "IMAGENAME eq mongod.exe" 2>NUL | find /I /N "mongod.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo MongoDB is already running!
    pause
    exit
)

echo Starting MongoDB server...
start "MongoDB" mongod --dbpath "C:\data\db"

echo Waiting for MongoDB to start...
timeout /t 3 /nobreak >nul

echo.
echo MongoDB should now be running on default port 27017
echo You can connect to it using MongoDB Compass or any MongoDB client
echo.
echo Press any key to continue...
pause >nul
