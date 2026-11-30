@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ============================================
echo   Stealth Mini Games - Windows EXE Builder
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is required to build the .exe.
    echo Download and install Node.js LTS from https://nodejs.org/ and try again.
    pause
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm was not found on PATH.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/4] Installing web app dependencies...
    call npm install --no-audit --no-fund
    if errorlevel 1 goto :fail
) else (
    echo [1/4] Web app dependencies already installed.
)

echo [2/4] Building web bundle ^(dist/^)...
call npm run build
if errorlevel 1 goto :fail

echo [3/4] Staging desktop bundle into desktop\...
if exist "desktop\dist" rmdir /s /q "desktop\dist"
if exist "desktop\electron" rmdir /s /q "desktop\electron"
xcopy "dist" "desktop\dist\" /E /I /Y /Q >nul
if errorlevel 1 goto :fail
xcopy "electron" "desktop\electron\" /E /I /Y /Q >nul
if errorlevel 1 goto :fail

pushd desktop
if not exist "node_modules\electron" (
    echo [4/4] Installing Electron & Packager ^(first run only^)...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        popd
        goto :fail
    )
) else (
    echo [4/4] Packaging standalone StealthMiniGames.exe...
)

set CSC_IDENTITY_AUTO_DISCOVERY=false
call npx electron-builder --win portable
if errorlevel 1 (
    popd
    goto :fail
)
popd

echo.
echo ============================================
echo   BUILD COMPLETE!
echo   EXE: %~dp0release\StealthMiniGames.exe
echo ============================================
echo.
pause
exit /b 0

:fail
echo.
echo [ERROR] Build failed. Check the messages above.
pause
exit /b 1
