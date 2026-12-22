@echo off
setlocal
cd /d "%~dp0"
title IMPRETAM - Taller local
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Para el taller local instala Node.js 24. Puedes usar la pagina publica mientras tanto.
  start "" "https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/"
  pause
  exit /b 1
)
node scripts/check-local.mjs
if not errorlevel 1 (
  start "" "http://127.0.0.1:5173/#inicio"
  exit /b 0
)
if not exist "web\node_modules\vite\bin\vite.js" goto install
if not exist "node_modules\jose" goto install
goto serve
:install
echo Preparando las dependencias de IMPRETAM...
call npm.cmd ci
if errorlevel 1 goto failed
:serve
echo Deja abierta esta ventana mientras usas el taller local.
call npm.cmd --prefix web run dev -- --host 127.0.0.1 --port 5173 --strictPort --open "/#inicio"
if not errorlevel 1 exit /b 0
:failed
echo No se pudo iniciar el taller. Revisa el error de arriba o abre la pagina publica.
echo https://joegarcia1912g.github.io/IMPRETAM_OFFICIAL-WEBSITE/
pause
exit /b 1
