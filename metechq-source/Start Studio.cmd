@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 20+ LTS, then run this file again.
  pause
  exit /b 1
)
if not exist node_modules\sharp (
  call npm.cmd ci --omit=dev --no-fund --no-audit
  if errorlevel 1 (
    echo Dependency installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)
echo Open http://127.0.0.1:4174 for the website.
echo Open http://127.0.0.1:4174/admin.html for your private workspace.
echo Keep this window open while using the studio. Press Ctrl+C to stop.
node server/index.mjs
pause
