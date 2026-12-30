@echo off
cd /d "%~dp0"
if not exist .temp mkdir .temp
set "TEMP=%CD%\.temp"
set "TMP=%TEMP%"
docker compose up -d || exit /b 1
corepack.cmd pnpm -r --parallel run dev
