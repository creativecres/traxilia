@echo off
setlocal
title Instalar TRAXELIA
set "DEST=%LOCALAPPDATA%\Programs\TRAXELIA"

echo.
echo   Instalando TRAXELIA en %DEST% ...
echo.

if not exist "%DEST%" mkdir "%DEST%"
copy /y "%~dp0TRAXELIA.exe" "%DEST%\TRAXELIA.exe" >nul
copy /y "%~dp0traxelia-cli.exe" "%DEST%\traxelia-cli.exe" >nul

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut([IO.Path]::Combine($env:USERPROFILE,'Desktop','TRAXELIA.lnk')); $s.TargetPath = '%DEST%\TRAXELIA.exe'; $s.WorkingDirectory = '%DEST%'; $s.IconLocation = '%DEST%\TRAXELIA.exe,0'; $s.Description = 'TRAXELIA vector editor'; $s.Save(); $sm = [IO.Path]::Combine($env:APPDATA,'Microsoft\Windows\Start Menu\Programs','TRAXELIA.lnk'); $s2 = $ws.CreateShortcut($sm); $s2.TargetPath = '%DEST%\TRAXELIA.exe'; $s2.WorkingDirectory = '%DEST%'; $s2.IconLocation = '%DEST%\TRAXELIA.exe,0'; $s2.Description = 'TRAXELIA vector editor'; $s2.Save()"

reg add "HKCU\Software\Classes\.tdraw" /ve /d "TRAXELIA.Document" /f >nul
reg add "HKCU\Software\Classes\TRAXELIA.Document\DefaultIcon" /ve /d "\"%DEST%\TRAXELIA.exe\",0" /f >nul
reg add "HKCU\Software\Classes\TRAXELIA.Document\shell\open\command" /ve /d "\"%DEST%\TRAXELIA.exe\" \"%%1\"" /f >nul

echo   TRAXELIA instalado.
echo   - Acceso directo en el Escritorio
echo   - Entrada en el menu Inicio
echo   - Los archivos .tdraw se abren con TRAXELIA
echo.
pause
