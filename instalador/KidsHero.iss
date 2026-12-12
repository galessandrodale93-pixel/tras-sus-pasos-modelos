; Instalador de Kids & Hero para Windows (chico): baja el juego desde la web de Habitat, lo instala,
; deja el acceso directo en el escritorio y en el menú Inicio, y lo abre. Si la descarga se corta, sigue desde donde quedó.
#define Url "https://tsp-assets.galessandrodale-93.workers.dev/descargas/KidsHero_TrasSusPasos.zip"

[Setup]
AppId={{B6E3C0C2-5A0E-4B7B-9E55-2F7C4A1D9A11}
AppName=Kids & Hero
AppVersion=1.0
AppPublisher=Habitat CFM
AppPublisherURL=https://www.habitat-cfm.org/kids-hero.html
DefaultDirName={localappdata}\Programs\Kids and Hero
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=salida
OutputBaseFilename=Kids-and-Hero-Instalador
SetupIconFile=icono.ico
WizardImageFile=lateral.bmp
WizardSmallImageFile=chica.bmp
WizardStyle=modern
UninstallDisplayIcon={app}\KidsHero\Kids & Hero.exe
UninstallDisplayName=Kids & Hero
Compression=lzma2
SolidCompression=yes

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"

[Files]
Source: "icono.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "banner.bmp"; Flags: dontcopy

[Icons]
Name: "{autodesktop}\Kids & Hero"; Filename: "{app}\KidsHero\Kids & Hero.exe"; WorkingDir: "{app}\KidsHero"; IconFilename: "{app}\icono.ico"
Name: "{autoprograms}\Kids & Hero"; Filename: "{app}\KidsHero\Kids & Hero.exe"; WorkingDir: "{app}\KidsHero"; IconFilename: "{app}\icono.ico"

[Run]
Filename: "{app}\KidsHero\Kids & Hero.exe"; Description: "Abrir Kids & Hero"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}\KidsHero"
Type: files; Name: "{app}\descarga.zip"

[Code]
var
  Pagina: TOutputProgressWizardPage;
  Cartel: TBitmapImage;

function TamMB(const Archivo: String): Integer;
var
  T: Int64;
begin
  Result := 0;
  if FileSize64(Archivo, T) then
    Result := T div 1048576;
end;

{ Corre un programa escondido y espera mostrando el avance; devuelve True si terminó con código 0 }
function CorrerConAvance(const Orden, Zip: String; TotalMB: Integer; const Texto: String): Boolean;
var
  Marca, Linea: String;
  Datos: AnsiString;
  RC, MB: Integer;
begin
  Marca := ExpandConstant('{tmp}\fin.txt');
  DeleteFile(Marca);
  Linea := '/c "' + Orden + ' && (echo 0 > "' + Marca + '") || (echo 1 > "' + Marca + '")"';
  Exec(ExpandConstant('{cmd}'), Linea, '', SW_HIDE, ewNoWait, RC);
  while not FileExists(Marca) do
  begin
    Sleep(700);
    if TotalMB > 0 then
    begin
      MB := TamMB(Zip);
      if MB > TotalMB then MB := TotalMB;
      Pagina.SetProgress(MB, TotalMB);
      Pagina.SetText(Texto, IntToStr(MB) + ' de ' + IntToStr(TotalMB) + ' MB');
    end;
  end;
  Sleep(300);
  Result := LoadStringFromFile(Marca, Datos) and (Trim(String(Datos)) = '0');
end;

procedure BajarEInstalar;
var
  Zip, Destino, Curl, Tar: String;
  Total: Int64;
  TotalMB, Intento: Integer;
  Listo: Boolean;
begin
  Destino := ExpandConstant('{app}');
  ForceDirectories(Destino);
  Zip := Destino + '\descarga.zip';
  Curl := ExpandConstant('{sys}\curl.exe');
  Tar := ExpandConstant('{sys}\tar.exe');
  Total := DownloadTemporaryFileSize('{#Url}');
  TotalMB := Total div 1048576;
  Pagina := CreateOutputProgressPage('Descargando Kids & Hero', 'Se baja una sola vez. Si se corta internet, sigue desde donde quedó.');
  { el cartel de Kids & Hero (cielo y bronce) debajo de la barra, mientras baja e instala }
  ExtractTemporaryFile('banner.bmp');
  Cartel := TBitmapImage.Create(Pagina);
  Cartel.Parent := Pagina.Surface;
  Cartel.Bitmap.LoadFromFile(ExpandConstant('{tmp}\banner.bmp'));
  Cartel.Stretch := True;
  Cartel.Left := 0;
  Cartel.Width := Pagina.SurfaceWidth;
  Cartel.Height := Pagina.SurfaceWidth div 3;
  Cartel.Top := Pagina.SurfaceHeight - Cartel.Height;
  Pagina.Show;
  try
    Listo := False;
    for Intento := 1 to 40 do
    begin
      CorrerConAvance('"' + Curl + '" -L -s -C - --retry 20 --retry-delay 5 -o "' + Zip + '" "{#Url}"', Zip, TotalMB, 'Descargando el juego...');
      if (TotalMB > 0) and (TamMB(Zip) >= TotalMB) then
      begin
        Listo := True;
        break;
      end;
      Sleep(4000);
    end;
    if not Listo then
      RaiseException('No se pudo terminar la descarga. Revisá la conexión y volvé a abrir el instalador: sigue desde donde quedó.');
    Pagina.SetProgress(TotalMB, TotalMB);
    Pagina.SetText('Instalando el juego...', 'Unos minutos más');
    if DirExists(Destino + '\KidsHero') then
      DelTree(Destino + '\KidsHero', True, True, True);
    if not CorrerConAvance('"' + Tar + '" -xf "' + Zip + '" -C "' + Destino + '"', Zip, 0, '') then
      RaiseException('No se pudo instalar el juego (falta espacio en el disco o el archivo quedó incompleto).');
    DeleteFile(Zip);
  finally
    Pagina.Hide;
  end;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var
  Libre, TotalDisco: Int64;
  Unidad: String;
begin
  Result := True;
  if CurPageID = wpSelectDir then
  begin
    Unidad := ExtractFileDrive(WizardDirValue) + '\';
    if GetSpaceOnDisk64(Unidad, Libre, TotalDisco) and (Libre < 50000000000) then
    begin
      MsgBox('Hacen falta unos 50 GB libres en el disco para bajar e instalar el juego. Elegí otro disco o liberá espacio.', mbError, MB_OK);
      Result := False;
    end;
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssInstall then
    BajarEInstalar;
end;
