; TRAXELIA Desktop — Official Windows Setup Installer (NSIS Modern UI 2)
; CreativeCR · https://traxelia.creativecr.es

Unicode True
!include "MUI2.nsh"

!define APP_NAME "TRAXELIA"
!define APP_PUBLISHER "CreativeCR"
!define APP_VERSION "1.3.0"
!define APP_URL "https://traxelia.creativecr.es"
!define APP_EXE "TRAXELIA.exe"
!define UNINST_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\TRAXELIA"

Name "${APP_NAME} ${APP_VERSION}"
OutFile "D:\WEB CREATIVECR\respaldo\traxilia\public\downloads\TRAXELIA-1.3.0-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\TRAXELIA"
InstallDirRegKey HKCU "${UNINST_KEY}" "InstallLocation"
RequestExecutionLevel user
SetCompressor /SOLID lzma

; Official TRAXELIA Icons
!define MUI_ICON "D:\WEB CREATIVECR\respaldo\traxilia\src-tauri\icons\icon.ico"
!define MUI_UNICON "D:\WEB CREATIVECR\respaldo\traxilia\src-tauri\icons\icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP_EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir TRAXELIA Desktop al finalizar"

; Installer Pages
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

; Uninstaller Pages
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

; Language
!insertmacro MUI_LANGUAGE "Spanish"

Section "TRAXELIA Desktop" SecMain
  SectionIn RO
  SetOutPath "$INSTDIR"

  ; Close any previous running instance
  nsExec::ExecToStack 'taskkill /f /im "${APP_EXE}"'
  Pop $0
  Pop $1

  ; Install main executable and icon
  File "/oname=${APP_EXE}" "D:\WEB CREATIVECR\respaldo\traxilia\src-tauri\target\release\traxelia.exe"
  File "/oname=traxelia.ico" "D:\WEB CREATIVECR\respaldo\traxilia\src-tauri\icons\icon.ico"

  ; Create Uninstaller
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  ; Create Start Menu & Desktop Shortcuts with official TRAXELIA icon
  CreateDirectory "$SMPROGRAMS\${APP_NAME}"
  CreateShortCut "$SMPROGRAMS\${APP_NAME}\${APP_NAME}.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\traxelia.ico" 0
  CreateShortCut "$SMPROGRAMS\${APP_NAME}\Desinstalar ${APP_NAME}.lnk" "$INSTDIR\Uninstall.exe" "" "$INSTDIR\traxelia.ico" 0
  CreateShortCut "$DESKTOP\${APP_NAME}.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\traxelia.ico" 0

  ; Register in Windows "Apps & Features / Agregar o quitar programas"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayName" "${APP_NAME} — Professional Vector Editor"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "${UNINST_KEY}" "Publisher" "${APP_PUBLISHER}"
  WriteRegStr HKCU "${UNINST_KEY}" "URLInfoAbout" "${APP_URL}"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayIcon" "$INSTDIR\traxelia.ico"
  WriteRegStr HKCU "${UNINST_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoRepair" 1

  ; File associations (.trx and .tdraw)
  WriteRegStr HKCU "Software\Classes\.trx" "" "TRAXELIA.Document"
  WriteRegStr HKCU "Software\Classes\.tdraw" "" "TRAXELIA.Document"
  WriteRegStr HKCU "Software\Classes\TRAXELIA.Document" "" "Documento de TRAXELIA"
  WriteRegStr HKCU "Software\Classes\TRAXELIA.Document\DefaultIcon" "" '"$INSTDIR\traxelia.ico",0'
  WriteRegStr HKCU "Software\Classes\TRAXELIA.Document\shell\open\command" "" '"$INSTDIR\${APP_EXE}" "%1"'

  ; Refresh Windows Shell Icon Cache
  nsExec::ExecToStack 'ie4uinit.exe -show'
  Pop $0
  Pop $1
SectionEnd

Section "Uninstall"
  nsExec::ExecToStack 'taskkill /f /im "${APP_EXE}"'
  Pop $0
  Pop $1

  Delete "$DESKTOP\${APP_NAME}.lnk"
  Delete "$SMPROGRAMS\${APP_NAME}\${APP_NAME}.lnk"
  Delete "$SMPROGRAMS\${APP_NAME}\Desinstalar ${APP_NAME}.lnk"
  RMDir "$SMPROGRAMS\${APP_NAME}"

  Delete "$INSTDIR\${APP_EXE}"
  Delete "$INSTDIR\traxelia.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"

  DeleteRegKey HKCU "${UNINST_KEY}"
  DeleteRegKey HKCU "Software\Classes\.trx"
  DeleteRegKey HKCU "Software\Classes\.tdraw"
  DeleteRegKey HKCU "Software\Classes\TRAXELIA.Document"
SectionEnd
