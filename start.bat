@echo off
setlocal
cd /d "%~dp0"

if not exist ".env" (
  echo Missing .env file.
  echo Please copy .env.example to .env and fill your Discord bot data first.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo node_modules not found. Running npm install first...
  call npm install
  if errorlevel 1 (
    echo.
    echo Install failed. Please check the error above.
    pause
    exit /b 1
  )
)

echo Registering slash command /get-code...
call npm run deploy
if errorlevel 1 (
  echo.
  echo Command registration failed. Please check your .env values.
  pause
  exit /b 1
)

echo.
echo Starting ZZQW Discord Code Bot...
call npm start

echo.
echo Bot process stopped.
pause
