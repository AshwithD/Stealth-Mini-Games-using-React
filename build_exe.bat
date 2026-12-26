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

if not exist "node_modules\.bin\vite.cmd" (
    echo [1/5] Installing web app dependencies...
    call npm install --no-audit --no-fund
    if errorlevel 1 goto :fail
) else (
    echo [1/5] Web app dependencies already installed.
)

echo [2/5] Building web bundle ^(dist/^)...
call npm run build
if errorlevel 1 goto :fail

echo [3/5] Staging desktop bundle and icon assets...
if exist "desktop\dist" rmdir /s /q "desktop\dist"
if exist "desktop\electron" rmdir /s /q "desktop\electron"
if exist "desktop\assets" rmdir /s /q "desktop\assets"
xcopy "dist" "desktop\dist\" /E /I /Y /Q >nul
if errorlevel 1 goto :fail
xcopy "electron" "desktop\electron\" /E /I /Y /Q >nul
if errorlevel 1 goto :fail
xcopy "assets" "desktop\assets\" /E /I /Y /Q >nul
if errorlevel 1 goto :fail

pushd desktop
if not exist "node_modules\electron" (
    echo [4/5] Installing Electron, Builder, and Icon tools ^(first run only^)...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        popd
        goto :fail
    )
) else if not exist "node_modules\rcedit" (
    echo [4/5] Installing icon tool ^(rcedit^)...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        popd
        goto :fail
    )
) else if not exist "node_modules\.bin\electron-builder.cmd" (
    echo [4/5] Installing Electron Builder...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        popd
        goto :fail
    )
) else (
    echo [4/5] Desktop build tools already installed.
)

set CSC_IDENTITY_AUTO_DISCOVERY=false
echo [5/5] Embedding custom icon and packaging StealthMiniGames.exe...
if exist "..\release\win-unpacked" rmdir /s /q "..\release\win-unpacked"
call npx electron-builder --win dir
if errorlevel 1 (
    popd
    goto :fail
)

call node apply-icon.cjs
if errorlevel 1 (
    popd
    goto :fail
)

call npx electron-builder --win portable --prepackaged "..\release\win-unpacked"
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
