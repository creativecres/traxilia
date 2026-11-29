; Inno Setup script for TRAXELIA. Built by CI on windows-latest.
; Variables: /DVersion=x.y.z /DSrcDir=<dir with tracedraw.exe and tracedraw-cli.exe>

#ifndef Version
  #define Version "0.0.0"
#endif
#ifndef SrcDir
  #define SrcDir "..\..\target\release"
#endif

[Setup]
AppId={{7E6E3B5C-4C1E-4F7B-9D7A-2B9D5C1A0E11}
AppName=TRAXELIA
AppVersion={#Version}
AppPublisher=CreativeCR
AppCopyright=Copyright (c) 2026 TRAXELIA members and contributors (TRAXELIA is a CreativeCR product)
AppPublisherURL=https://creativecr.es
DefaultDirName={autopf}\TRAXELIA
DefaultGroupName=TRAXELIA
UninstallDisplayIcon={app}\tracedraw.exe
OutputDir=..\..\dist
OutputBaseFilename=traxelia-{#Version}-windows-x86_64-setup
SetupIconFile=..\..\assets\icon\tracedraw.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequiredOverridesAllowed=dialog
ChangesAssociations=yes
ChangesEnvironment=yes
; The wizard runs in the system's language when Inno Setup has it, else
; in English. TRAXELIA's own language is asked on the "TRAXELIA's
; language" page below (System language first), not by Inno Setup's
; language dialog, which cannot offer System language.
ShowLanguageDialog=no

[Languages]
; The wizard's own language. These are the translations that ship with
; Inno Setup 6; the editor itself has more interface languages than this,
; all offered on the "TRAXELIA's language" page. The six the editor has
; but Inno Setup does not ship (Arabic, Bengali, Hindi, Indonesian,
; Simplified and Traditional Chinese) run the wizard in English and need
; their .isl committed here; that is a follow-up.
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
Name: "czech"; MessagesFile: "compiler:Languages\Czech.isl"
Name: "dutch"; MessagesFile: "compiler:Languages\Dutch.isl"
Name: "french"; MessagesFile: "compiler:Languages\French.isl"
Name: "german"; MessagesFile: "compiler:Languages\German.isl"
Name: "italian"; MessagesFile: "compiler:Languages\Italian.isl"
Name: "japanese"; MessagesFile: "compiler:Languages\Japanese.isl"
Name: "polish"; MessagesFile: "compiler:Languages\Polish.isl"
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "turkish"; MessagesFile: "compiler:Languages\Turkish.isl"

[CustomMessages]
english.AddToPath=Add tracedraw-cli to PATH
english.CommandLine=Command line:
brazilianportuguese.AddToPath=Adicionar tracedraw-cli ao PATH
brazilianportuguese.CommandLine=Linha de comando:
czech.AddToPath=Přidat tracedraw-cli do proměnné PATH
czech.CommandLine=Příkazový řádek:
dutch.AddToPath=tracedraw-cli aan PATH toevoegen
dutch.CommandLine=Opdrachtregel:
french.AddToPath=Ajouter tracedraw-cli au PATH
french.CommandLine=Ligne de commande :
german.AddToPath=tracedraw-cli zum PATH hinzufügen
german.CommandLine=Befehlszeile:
italian.AddToPath=Aggiungi tracedraw-cli al PATH
italian.CommandLine=Riga di comando:
japanese.AddToPath=tracedraw-cli を PATH に追加する
japanese.CommandLine=コマンドライン:
polish.AddToPath=Dodaj tracedraw-cli do zmiennej PATH
polish.CommandLine=Wiersz poleceń:
russian.AddToPath=Добавить tracedraw-cli в PATH
russian.CommandLine=Командная строка:
spanish.AddToPath=Añadir tracedraw-cli al PATH
spanish.CommandLine=Línea de comandos:
turkish.AddToPath=tracedraw-cli'yi PATH'e ekle
turkish.CommandLine=Komut satırı:
english.AppLanguageTitle=TRAXELIA's language
english.AppLanguageDescription=Choose the language TRAXELIA starts in. System language follows the language of Windows. You can change it later in Tools > Options > Global > General.
english.AppLanguageSystem=System language
brazilianportuguese.AppLanguageTitle=Idioma do TRAXELIA
brazilianportuguese.AppLanguageDescription=Escolha o idioma em que o TRAXELIA inicia. Idioma do sistema segue o idioma do Windows. Você pode mudá-lo depois em Ferramentas > Opções > Global > Geral.
brazilianportuguese.AppLanguageSystem=Idioma do sistema
czech.AppLanguageTitle=Jazyk aplikace TRAXELIA
czech.AppLanguageDescription=Vyberte jazyk, ve kterém se TRAXELIA spustí. Jazyk systému se řídí jazykem Windows. Později jej můžete změnit v Nástroje > Možnosti > Globální > Obecné.
czech.AppLanguageSystem=Jazyk systému
dutch.AppLanguageTitle=Taal van TRAXELIA
dutch.AppLanguageDescription=Kies de taal waarin TRAXELIA start. Systeemtaal volgt de taal van Windows. U kunt dit later wijzigen via Extra > Opties > Algemeen > Algemeen.
dutch.AppLanguageSystem=Systeemtaal
french.AppLanguageTitle=Langue de TRAXELIA
french.AppLanguageDescription=Choisissez la langue dans laquelle TRAXELIA démarre. Langue du système suit la langue de Windows. Vous pourrez la changer plus tard dans Outils > Options > Global > Général.
french.AppLanguageSystem=Langue du système
german.AppLanguageTitle=Sprache von TRAXELIA
german.AppLanguageDescription=Wählen Sie die Sprache, in der TRAXELIA startet. Systemsprache folgt der Sprache von Windows. Sie können sie später unter Extras > Optionen > Global > Allgemein ändern.
german.AppLanguageSystem=Systemsprache
italian.AppLanguageTitle=Lingua di TRAXELIA
italian.AppLanguageDescription=Scegli la lingua in cui si avvia TRAXELIA. Lingua del sistema segue la lingua di Windows. Potrai cambiarla in seguito in Strumenti > Opzioni > Globale > Generale.
italian.AppLanguageSystem=Lingua del sistema
japanese.AppLanguageTitle=TRAXELIA の言語
japanese.AppLanguageDescription=TRAXELIA を起動する言語を選んでください。「システムの言語」は Windows の言語に従います。あとから [ツール] > [オプション] > [グローバル] > [全般] で変更できます。
japanese.AppLanguageSystem=システムの言語
polish.AppLanguageTitle=Język programu TRAXELIA
polish.AppLanguageDescription=Wybierz język, w którym uruchomi się TRAXELIA. Język systemu podąża za językiem Windows. Możesz go później zmienić w Narzędzia > Opcje > Globalne > Ogólne.
polish.AppLanguageSystem=Język systemu
russian.AppLanguageTitle=Язык TRAXELIA
russian.AppLanguageDescription=Выберите язык, на котором запускается TRAXELIA. «Язык системы» следует языку Windows. Его можно изменить позже: Сервис > Параметры > Общие > Основные.
russian.AppLanguageSystem=Язык системы
spanish.AppLanguageTitle=Idioma de TRAXELIA
spanish.AppLanguageDescription=Elija el idioma en que se inicia TRAXELIA. Idioma del sistema sigue el idioma de Windows. Puede cambiarlo más tarde en Herramientas > Opciones > Global > General.
spanish.AppLanguageSystem=Idioma del sistema
turkish.AppLanguageTitle=TRAXELIA dili
turkish.AppLanguageDescription=TRAXELIA'ın hangi dilde başlayacağını seçin. Sistem dili, Windows'un dilini izler. Daha sonra Araçlar > Seçenekler > Genel > Genel bölümünden değiştirebilirsiniz.
turkish.AppLanguageSystem=Sistem dili

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
Name: "addtopath"; Description: "{cm:AddToPath}"; GroupDescription: "{cm:CommandLine}"

[Files]
Source: "{#SrcDir}\tracedraw.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#SrcDir}\tracedraw-cli.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\LICENSE-MIT"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\LICENSE-APACHE"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\TRAXELIA"; Filename: "{app}\tracedraw.exe"
Name: "{group}\{cm:UninstallProgram,TRAXELIA}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\TRAXELIA"; Filename: "{app}\tracedraw.exe"; Tasks: desktopicon

[Registry]
; .tdraw file association
Root: HKA; Subkey: "Software\Classes\.tdraw"; ValueType: string; ValueName: ""; ValueData: "TRAXELIA.Document"; Flags: uninsdeletevalue
Root: HKA; Subkey: "Software\Classes\TRAXELIA.Document"; ValueType: string; ValueName: ""; ValueData: "TRAXELIA Document"; Flags: uninsdeletekey
Root: HKA; Subkey: "Software\Classes\TRAXELIA.Document\DefaultIcon"; ValueType: string; ValueName: ""; ValueData: "{app}\tracedraw.exe,0"
Root: HKA; Subkey: "Software\Classes\TRAXELIA.Document\shell\open\command"; ValueType: string; ValueName: ""; ValueData: """{app}\tracedraw.exe"" ""%1"""
; "Open with TRAXELIA" for .cdr, without stealing the default
Root: HKA; Subkey: "Software\Classes\.cdr\OpenWithProgids"; ValueType: string; ValueName: "TRAXELIA.Document"; ValueData: ""; Flags: uninsdeletevalue
; TRAXELIA's language as chosen on the "TRAXELIA's language" page:
; "system" (System language) or one of the app's codes (en, pt-BR,
; zh-TW...). The app reads it at start while no language was picked in
; its Options (docs/behavior/language.md); HKA is HKCU for an install for
; the user alone, HKLM for one for all users.
Root: HKA; Subkey: "Software\TRAXELIA"; ValueType: string; ValueName: "InstallerLanguage"; ValueData: "{code:ChosenAppLanguage}"; Flags: uninsdeletevalue uninsdeletekeyifempty
; PATH
Root: HKA; Subkey: "{code:PathRegKey}"; ValueType: expandsz; ValueName: "Path"; ValueData: "{olddata};{app}"; Tasks: addtopath; Check: NeedsAddPath('{app}')

[Run]
Filename: "{app}\tracedraw.exe"; Description: "{cm:LaunchProgram,TRAXELIA}"; Flags: nowait postinstall skipifsilent shellexec runasoriginaluser

[Code]
var
  LanguagePage: TWizardPage;
  LanguageCombo: TNewComboBox;
  LanguageCodes: TStringList;

// TRAXELIA's language for a Windows language id (GetUILanguage): the
// same table as language_for_langid in apps/tracedraw/src/i18n.rs (a
// test there reads this one). '' for a language TRAXELIA does not have.
function AppLanguageForLangId(Id: Integer): String;
begin
  case Id of
    $0404: Result := 'zh-TW';
    $0C04: Result := 'zh-TW';
    $1404: Result := 'zh-TW';
    $7C04: Result := 'zh-TW';
  else
    case Id and $3FF of
      $09: Result := 'en';
      $04: Result := 'zh-CN';
      $39: Result := 'hi';
      $0A: Result := 'es';
      $0C: Result := 'fr';
      $01: Result := 'ar';
      $45: Result := 'bn';
      $19: Result := 'ru';
      $16: Result := 'pt-BR';
      $21: Result := 'id';
      $07: Result := 'de';
      $11: Result := 'ja';
      $10: Result := 'it';
      $13: Result := 'nl';
      $15: Result := 'pl';
      $1F: Result := 'tr';
      $05: Result := 'cs';
    else
      Result := '';
    end;
  end;
end;

procedure AddAppLanguage(Code, Name: String);
begin
  LanguageCodes.Add(Code);
  LanguageCombo.Items.Add(Name);
end;

// The "TRAXELIA's language" page: System language (with the language it
// gives here) first and selected, then every interface language. A
// reinstall selects what the last install recorded; /APPLANGUAGE=<code>
// or /APPLANGUAGE=system on the command line selects that (for silent
// installs).
procedure InitializeWizard;
var
  SystemCode, Wanted: String;
  Index: Integer;
begin
  LanguagePage := CreateCustomPage(wpSelectTasks,
    CustomMessage('AppLanguageTitle'), CustomMessage('AppLanguageDescription'));
  LanguageCombo := TNewComboBox.Create(LanguagePage);
  LanguageCombo.Parent := LanguagePage.Surface;
  LanguageCombo.Style := csDropDownList;
  LanguageCombo.Width := LanguagePage.SurfaceWidth;
  LanguageCodes := TStringList.Create;
  LanguageCodes.Add('system');
  LanguageCombo.Items.Add(CustomMessage('AppLanguageSystem'));
  // The same languages and order as LANGUAGES in i18n.rs.
  AddAppLanguage('en', 'English');
  AddAppLanguage('zh-CN', '中文（简体）');
  AddAppLanguage('hi', 'हिन्दी');
  AddAppLanguage('es', 'Español');
  AddAppLanguage('fr', 'Français');
  AddAppLanguage('ar', 'العربية');
  AddAppLanguage('bn', 'বাংলা');
  AddAppLanguage('ru', 'Русский');
  AddAppLanguage('pt-BR', 'Português (Brasil)');
  AddAppLanguage('id', 'Bahasa Indonesia');
  AddAppLanguage('de', 'Deutsch');
  AddAppLanguage('ja', '日本語');
  AddAppLanguage('zh-TW', '中文（繁體）');
  AddAppLanguage('it', 'Italiano');
  AddAppLanguage('nl', 'Nederlands');
  AddAppLanguage('pl', 'Polski');
  AddAppLanguage('tr', 'Türkçe');
  AddAppLanguage('cs', 'Čeština');
  SystemCode := AppLanguageForLangId(GetUILanguage);
  if SystemCode = '' then
    SystemCode := 'en';
  Index := LanguageCodes.IndexOf(SystemCode);
  if Index > 0 then
    LanguageCombo.Items[0] := CustomMessage('AppLanguageSystem') + ' (' + LanguageCombo.Items[Index] + ')';
  Wanted := ExpandConstant('{param:APPLANGUAGE|}');
  if Wanted = '' then
    if not RegQueryStringValue(HKA, 'Software\TRAXELIA', 'InstallerLanguage', Wanted) then
      Wanted := '';
  Index := LanguageCodes.IndexOf(Trim(Wanted));
  if Index < 0 then
    Index := 0;
  LanguageCombo.ItemIndex := Index;
end;

// What the [Registry] entry records: 'system' or a language code.
function ChosenAppLanguage(Param: String): String;
begin
  Result := 'system';
  if (LanguageCombo <> nil) and (LanguageCombo.ItemIndex >= 0) and
     (LanguageCombo.ItemIndex < LanguageCodes.Count) then
    Result := LanguageCodes[LanguageCombo.ItemIndex];
end;

function PathRegKey(Param: string): string;
begin
  if IsAdminInstallMode then
    Result := 'SYSTEM\CurrentControlSet\Control\Session Manager\Environment'
  else
    Result := 'Environment';
end;

function NeedsAddPath(Param: string): boolean;
var
  OrigPath: string;
  Root: Integer;
begin
  if IsAdminInstallMode then Root := HKLM else Root := HKCU;
  if not RegQueryStringValue(Root, PathRegKey(''), 'Path', OrigPath) then
  begin
    Result := True;
    exit;
  end;
  Result := Pos(';' + Uppercase(ExpandConstant(Param)) + ';', ';' + Uppercase(OrigPath) + ';') = 0;
end;
