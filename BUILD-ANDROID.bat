@echo off
title Elder'sVeil Music - Android Build
echo.
echo ==========================================
echo   ELDER'SVEIL MUSIC - ANDROID BUILD
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is not installed.
  echo Install Node.js LTS, then run this file again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm is not installed.
  pause
  exit /b 1
)

echo [1/4] Installing project packages...
call npm install
if errorlevel 1 goto :error

if not exist android (
  echo [2/4] Creating Android project...
  call npx cap add android
  if errorlevel 1 goto :error
) else (
  echo [2/4] Android project already exists.
)

echo [3/4] Syncing Elder'sVeil Music into Android...
call npx cap sync android
if errorlevel 1 goto :error

echo [4/4] Opening Android Studio...
call npx cap open android
if errorlevel 1 goto :error

echo.
echo Done. In Android Studio, wait for Gradle sync and press Run.
pause
exit /b 0

:error
echo.
echo BUILD SETUP FAILED.
echo Read the error above and fix the missing prerequisite.
pause
exit /b 1
