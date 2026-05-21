@echo off
setlocal
cd /d "%~dp0"

echo Installing ZZQW Discord Code Bot dependencies...
call npm install

if errorlevel 1 (
  echo.
  echo Install failed. Please check the error above.
  pause
  exit /b 1
)

echo.
echo Install complete.
pause
