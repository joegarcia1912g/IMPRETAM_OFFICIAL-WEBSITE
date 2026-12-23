@echo off
setlocal
cd /d "%~dp0"
title IMPRETAM - Administracion privada
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Instala Node.js 24 para abrir el panel.
  pause
  exit /b 1
)
if not exist "node_modules\jose" goto install
if exist "web\node_modules\fflate" goto ready
:install
call npm.cmd ci
if errorlevel 1 (
  pause
  exit /b 1
)
:ready
node scripts/manage.mjs
if errorlevel 1 pause
