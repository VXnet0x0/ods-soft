@echo off
REM
REM ODS Chat - Build Script
REM Stworzone przez Karol Kopec 6 es sp11 Bialystok
REM
REM Ten skrypt buduje aplikacje Windows (32-bit i 64-bit)
REM

echo ============================================
echo ODS Chat - Build Script
echo Karol Kopec 6 es sp11 Bialystok
echo ============================================
echo.

REM Check if Node.js is installed
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Blad: Node.js nie jest zainstalowany!
    echo Zainstaluj Node.js z https://nodejs.org
    pause
    exit /b 1
)

echo Instalowanie zaleznosci...
cd .. 
npm install

echo.
echo Instalowanie zaleznosci Electron...
cd electron
npm install

echo.
echo Budowanie aplikacji Windows 64-bit...
npm run build:win64

echo.
echo Budowanie aplikacji Windows 32-bit...
npm run build:win32

echo.
echo ============================================
echo Budowanie zakonczone!
echo Pliki .exe znajduja sie w folderze electron/dist
echo ============================================
pause
