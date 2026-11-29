#!/usr/bin/env python3
"""Packages the compiled Tauri release TRAXELIA.exe into a clean Windows portable/installer ZIP."""
import zipfile
from pathlib import Path

ROOT = Path(r"D:\WEB CREATIVECR\respaldo\traxilia")
EXE_SRC = ROOT / "src-tauri" / "target" / "release" / "traxelia.exe"
OUT_ZIP = ROOT / "public" / "downloads" / "traxelia-0.39.0-windows-x86_64-portable.zip"
NOTICES = ROOT / "THIRD_PARTY_NOTICES.md"

assert EXE_SRC.exists(), f"Missing compiled executable: {EXE_SRC}"
OUT_ZIP.parent.mkdir(parents=True, exist_ok=True)

INSTALL_BAT = """@echo off
chcp 65001 >nul
setlocal
title Instalar TRAXELIA Desktop (CreativeCR)
set "SRC=%~dp0TRAXELIA.exe"
set "DEST=%LOCALAPPDATA%\\Programs\\TRAXELIA"

echo.
echo   ======================================================
echo     TRAXELIA Desktop — Instalador Windows (CreativeCR)
echo   ======================================================
echo.

if not exist "%SRC%" (
  echo   [ERROR] No se encontro TRAXELIA.exe en esta carpeta.
  echo   Por favor, descomprime primero el archivo ZIP ("Extraer todo...")
  echo   y luego ejecuta "Instalar TRAXELIA.bat" desde la carpeta extraida.
  echo.
  pause
  exit /b 1
)

echo   Instalando en: %DEST%
if not exist "%DEST%" mkdir "%DEST%"
taskkill /f /im TRAXELIA.exe >nul 2>&1
copy /y "%SRC%" "%DEST%\\TRAXELIA.exe" >nul
if errorlevel 1 (
  echo   [ERROR] No se pudo copiar TRAXELIA.exe. Cierra TRAXELIA e intenta de nuevo.
  pause
  exit /b 1
)
if exist "%~dp0Desinstalar TRAXELIA.bat" copy /y "%~dp0Desinstalar TRAXELIA.bat" "%DEST%\\Desinstalar TRAXELIA.bat" >nul

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$dest = Join-Path $env:LOCALAPPDATA 'Programs\TRAXELIA';" ^
  "$exe = Join-Path $dest 'TRAXELIA.exe';" ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$s1 = $ws.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'TRAXELIA.lnk'));" ^
  "$s1.TargetPath = $exe; $s1.WorkingDirectory = $dest; $s1.IconLocation = ($exe + ',0'); $s1.Description = 'TRAXELIA — Professional Vector Editor by CreativeCR'; $s1.Save();" ^
  "$s2 = $ws.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Programs')) 'TRAXELIA.lnk'));" ^
  "$s2.TargetPath = $exe; $s2.WorkingDirectory = $dest; $s2.IconLocation = ($exe + ',0'); $s2.Description = 'TRAXELIA — Professional Vector Editor by CreativeCR'; $s2.Save();"

reg add "HKCU\\Software\\Classes\\.trx" /ve /d "TRAXELIA.Document" /f >nul
reg add "HKCU\\Software\\Classes\\.tdraw" /ve /d "TRAXELIA.Document" /f >nul
reg add "HKCU\\Software\\Classes\\TRAXELIA.Document" /ve /d "Documento de TRAXELIA" /f >nul
reg add "HKCU\\Software\\Classes\\TRAXELIA.Document\\DefaultIcon" /ve /d "\\"%DEST%\\TRAXELIA.exe\\",0" /f >nul
reg add "HKCU\\Software\\Classes\\TRAXELIA.Document\\shell\\open\\command" /ve /d "\\"%DEST%\\TRAXELIA.exe\\" \\"%%1\\"" /f >nul

ie4uinit.exe -show >nul 2>&1

echo.
echo   [OK] TRAXELIA Desktop instalado correctamente.
echo   - Acceso directo creado en el Escritorio (con icono oficial)
echo   - Entrada creada en el Menu Inicio
echo   - Archivos .trx y .tdraw asociados a TRAXELIA
echo.
echo   Abriendo TRAXELIA Desktop...
start "" "%DEST%\\TRAXELIA.exe"
timeout /t 2 >nul
"""

UNINSTALL_BAT = """@echo off
setlocal
title Desinstalar TRAXELIA Desktop
set "DEST=%LOCALAPPDATA%\\Programs\\TRAXELIA"

echo.
echo   Desinstalando TRAXELIA Desktop...
del /f /q "%USERPROFILE%\\Desktop\\TRAXELIA.lnk" >nul 2>&1
del /f /q "%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\TRAXELIA.lnk" >nul 2>&1
reg delete "HKCU\\Software\\Classes\\.trx" /f >nul 2>&1
reg delete "HKCU\\Software\\Classes\\.tdraw" /f >nul 2>&1
reg delete "HKCU\\Software\\Classes\\TRAXELIA.Document" /f >nul 2>&1
rmdir /s /q "%DEST%" >nul 2>&1
ie4uinit.exe -show >nul 2>&1
echo   TRAXELIA Desktop desinstalado.
echo.
pause
"""

LEEME_TXT = """TRAXELIA Desktop — Professional Vector Editor by CreativeCR
Web oficial: https://traxelia.creativecr.es

COMO USAR:
1. Modo portable: haz doble clic directamente en TRAXELIA.exe.
2. Instalacion en Windows: ejecuta "Instalar TRAXELIA.bat" para crear
   el acceso directo en el Escritorio, el Menu Inicio y asociar archivos .trx.
3. Desinstalacion: ejecuta "Desinstalar TRAXELIA.bat".

REQUISITOS:
- Windows 10 / 11 (64-bit) con WebView2 (incluido de fabrica en Windows 11).

CreativeCR · https://creativecr.es
"""

with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    zf.write(EXE_SRC, "TRAXELIA.exe")
    zf.writestr("Instalar TRAXELIA.bat", INSTALL_BAT.replace("\n", "\r\n"))
    zf.writestr("Desinstalar TRAXELIA.bat", UNINSTALL_BAT.replace("\n", "\r\n"))
    zf.writestr("LEEME.txt", LEEME_TXT.replace("\n", "\r\n"))
    if NOTICES.exists():
        zf.write(NOTICES, "THIRD_PARTY_NOTICES.md")

exe_mb = EXE_SRC.stat().st_size / (1024 * 1024)
zip_mb = OUT_ZIP.stat().st_size / (1024 * 1024)
print(f"PACKAGED OK: TRAXELIA.exe = {exe_mb:.2f} MB | ZIP = {zip_mb:.2f} MB -> {OUT_ZIP}")
