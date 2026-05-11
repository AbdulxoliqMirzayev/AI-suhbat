@echo off
setlocal

cd /d "%~dp0"

if "%APP_HOST%"=="" set APP_HOST=127.0.0.1
if "%APP_PORT%"=="" set APP_PORT=7860

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo .env yaratildi. OPENAI_API_KEY ni .env ichida almashtiring.
)

netstat -ano | findstr ":%APP_PORT%" | findstr "LISTENING" >nul
if %errorlevel%==0 (
  echo Server allaqachon ishlab turibdi: http://127.0.0.1:%APP_PORT%
  echo Brauzerda shu URL ni oching.
  exit /b 0
)

where uv >nul 2>nul
if errorlevel 1 (
  echo uv topilmadi. Avval uv o'rnating:
  echo powershell -ExecutionPolicy Bypass -c "irm https://astral.sh/uv/install.ps1 ^| iex"
  exit /b 1
)

echo Interview Assistant ishga tushmoqda...
echo URL: http://127.0.0.1:%APP_PORT%
uv run --python 3.11 --with-requirements requirements.txt uvicorn main:app --host %APP_HOST% --port %APP_PORT%
