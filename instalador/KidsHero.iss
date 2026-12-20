; Instalador de Kids & Hero para Windows (chico): baja el juego desde la web de Habitat, lo instala,
; deja el acceso directo en el escritorio y en el menú Inicio, y lo abre. Si la descarga se corta, sigue desde donde quedó.
; v3 (G296): el juego se instala directo mientras baja (motor/bajar.cpp): la mitad de disco, cada parte verificada, varias a la
; vez, y sigue desde donde quedó. Si el motor no pudiera correr en esa compu, queda el camino de antes (curl y tar).
; v2: ventana con el marco de Kids & Hero (bordes con transparencia real), video del juego y dos barras
; (una de descarga y otra de instalación). En silencio (/VERYSILENT) se comporta como la v1.
#define Base "https://tsp-assets.galessandrodale-93.workers.dev/descargas/"
#define Url "https://tsp-assets.galessandrodale-93.workers.dev/descargas/KidsHero_TrasSusPasos.zip"

[Setup]
AppId={{B6E3C0C2-5A0E-4B7B-9E55-2F7C4A1D9A11}
AppName=Kids & Hero
AppVersion=1.5
AppPublisher=Habitat CFM
AppPublisherURL=https://www.habitat-cfm.org/kids-hero.html
DefaultDirName={localappdata}\Programs\Kids and Hero
DisableProgramGroupPage=yes
DisableWelcomePage=yes
DisableDirPage=yes
DisableReadyPage=no
PrivilegesRequired=lowest
OutputDir=salida
OutputBaseFilename=Kids-and-Hero-Instalador
SetupIconFile=icono.ico
WizardImageFile=lateral.bmp
WizardSmallImageFile=chica.bmp
WizardStyle=modern
WizardResizable=no
UninstallDisplayIcon={app}\KidsHero\Kids & Hero.exe
UninstallDisplayName=Kids & Hero
Compression=lzma2
SolidCompression=yes

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"

[Files]
Source: "icono.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "banner.bmp"; Flags: dontcopy
Source: "ui\*"; Flags: dontcopy
Source: "motor\KidsHero-Bajar.exe"; Flags: dontcopy

[Icons]
Name: "{autodesktop}\Kids & Hero"; Filename: "{app}\KidsHero\Kids & Hero.exe"; WorkingDir: "{app}\KidsHero"; IconFilename: "{app}\icono.ico"
Name: "{autoprograms}\Kids & Hero"; Filename: "{app}\KidsHero\Kids & Hero.exe"; WorkingDir: "{app}\KidsHero"; IconFilename: "{app}\icono.ico"

[Run]
Filename: "{app}\KidsHero\Kids & Hero.exe"; Description: "Abrir Kids & Hero"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}\KidsHero"
Type: files; Name: "{app}\descarga.zip"
Type: dirifempty; Name: "{app}"

[Code]
type
  TKHPunto = record
    X, Y: Longint;
  end;
  TKHBlend = record
    BlendOp, BlendFlags, SourceConstantAlpha, AlphaFormat: Byte;
  end;
  TKHRect = record
    Left, Top, Right, Bottom: Longint;
  end;

function KHCreateWindowEx(ExStyle: DWORD; ClassName, WindowName: String; Style: DWORD; X, Y, W, H: Integer; Parent: HWND; Menu, Inst, Param: Longint): HWND; external 'CreateWindowExW@user32.dll stdcall';
function KHShowWindow(Wnd: HWND; Cmd: Integer): Integer; external 'ShowWindow@user32.dll stdcall';
function KHSetWindowPos(Wnd, After: HWND; X, Y, CX, CY: Integer; Flags: UINT): Integer; external 'SetWindowPos@user32.dll stdcall';
function KHGetWindowRect(Wnd: HWND; var R: TKHRect): Integer; external 'GetWindowRect@user32.dll stdcall';
function KHDwmSet(Wnd: HWND; Atributo: DWORD; var Valor: Integer; Largo: DWORD): Integer; external 'DwmSetWindowAttribute@dwmapi.dll stdcall';
function KHGetDC(Wnd: HWND): Longint; external 'GetDC@user32.dll stdcall';
function KHReleaseDC(Wnd: HWND; DC: Longint): Integer; external 'ReleaseDC@user32.dll stdcall';
function KHCreateCompatibleDC(DC: Longint): Longint; external 'CreateCompatibleDC@gdi32.dll stdcall';
function KHSelectObject(DC, Obj: Longint): Longint; external 'SelectObject@gdi32.dll stdcall';
function KHDeleteDC(DC: Longint): Integer; external 'DeleteDC@gdi32.dll stdcall';
function KHLoadImage(Inst: Longint; Name: String; Tipo: UINT; CX, CY: Integer; Flags: UINT): Longint; external 'LoadImageW@user32.dll stdcall';
function KHUpdateLayeredWindow(Wnd: HWND; DCDst: Longint; var PDst: TKHPunto; var Tam: TKHPunto; DCSrc: Longint; var PSrc: TKHPunto; Key: DWORD; var Blend: TKHBlend; Flags: DWORD): Integer; external 'UpdateLayeredWindow@user32.dll stdcall';
function KHMci(Cmd: String; Ret: Longint; Len: UINT; Wnd: HWND): DWORD; external 'mciSendStringW@winmm.dll stdcall';
function KHSetTimer(Wnd: HWND; Id: UINT_PTR; Ms: UINT; Proc: Longword): UINT_PTR; external 'SetTimer@user32.dll stdcall';
function KHKillTimer(Wnd: HWND; Id: UINT_PTR): Integer; external 'KillTimer@user32.dll stdcall';
function KHGetAsyncKeyState(Key: Integer): Smallint; external 'GetAsyncKeyState@user32.dll stdcall';
function KHGetCursorPos(var P: TKHPunto): Integer; external 'GetCursorPos@user32.dll stdcall';
function KHGetForegroundWindow: HWND; external 'GetForegroundWindow@user32.dll stdcall';
function KHSetForegroundWindow(Wnd: HWND): Integer; external 'SetForegroundWindow@user32.dll stdcall';
function KHGetCurrentProcessId: DWORD; external 'GetCurrentProcessId@kernel32.dll stdcall';
function KHGetTickCount: DWORD; external 'GetTickCount@kernel32.dll stdcall';
function KHIsIconic(Wnd: HWND): Integer; external 'IsIconic@user32.dll stdcall';
function KHGetSystemMetrics(Index: Integer): Integer; external 'GetSystemMetrics@user32.dll stdcall';
function KHIsWindowVisible(Wnd: HWND): Integer; external 'IsWindowVisible@user32.dll stdcall';

const
  { el tablero del marco (el mismo de la entrada del juego) y la tarjeta del instalador adentro }
  TW = 2218; TH = 1520;
  CX0 = 220; CY0 = 262; CW0 = 1810; CH0 = 1038;   { v4 (Gui: «lo metería todo adentro del marco»): la ventana es todo el interior }
  DX = 489; DY = 264;   { dónde van los controles: los textos y botones se siguen midiendo desde la tarjeta de antes }
  ALTOVIDEO = 740;
  FLAT = $270D16;   { el color parejo de la tarjeta, en BGR }

var
  Pagina: TOutputProgressWizardPage;
  Cartel: TBitmapImage;
  { --- v2 }
  Esc: Integer;              { escala del arte, en por ciento: 45, 50, 60, 70 u 85 }
  Base, VideoCaja: TPanel;
  ImgCard, ImgPanel, ImgBoton, ImgFill1, ImgFill2, ImgMin, ImgCerrar: TBitmapImage;
  LEstado, LDer, LDesc, LInst, LPie, LCarpeta, LCambiar: TLabel;
  Marco: HWND;
  Estado: Integer;           { 0 inicio, 1 bajando, 2 instalando, 3 terminando, 4 listo, 9 error }
  Prueba, VideoOk, Permitir, Terminado, Arrastrando, BotonAntes, Tapada: Boolean;
  Reloj: UINT_PTR;
  Tics, Intentos: Integer;
  TotalBytes, LibreAntes, BytesAntes: Int64;
  T0, TVel: DWORD;
  ArrX, ArrY, UltX, UltY: Integer;
  ZipArchivo, DestinoApp, MarcaFin: String;
  PruebaLog, UrlJuego: String;
  Auto: Boolean;
  { --- v3: el motor que instala mientras baja }
  Motor, MotorVivo: Boolean;
  BaseWeb, AvanceArchivo: String;
  MFase, MCodigo: Integer;
  MBajado, MTotal, MVer, MVerTotal: Int64;
  TMotor: DWORD;
  VelMedia: Int64;

function TamMB(const Archivo: String): Integer;
var
  T: Int64;
begin
  Result := 0;
  if FileSize64(Archivo, T) then
    Result := T div 1048576;
end;

{ G211: avisa al servidor que terminó una instalación (solo se suma uno a la cuenta de esa versión; no manda datos de nadie).
  La versión sale del version.txt que trae el juego. Corre escondido y no espera: si no hay internet, no pasa nada }
procedure ContarInstalacion(const Destino: String);
var
  Datos: AnsiString;
  V: String;
  RC: Integer;
begin
  V := '0';
  if LoadStringFromFile(Destino + '\KidsHero\version.txt', Datos) then
    V := Trim(String(Datos));
  if (V = '') or (StrToIntDef(V, -1) < 0) then
    V := '0';
  Exec(ExpandConstant('{sys}\curl.exe'), '-s -m 20 -o NUL "https://tsp-assets.galessandrodale-93.workers.dev/descargas/kh-instalado-' + V + '.txt"', '', SW_HIDE, ewNoWait, RC);
end;

{ ---------------------------------------------------------------- v3: el motor }

{ Larga el motor; deja el avance en AvanceArchivo. Devuelve False si no se pudo abrir }
function LanzarMotor(const Destino: String): Boolean;
var
  RC: Integer;
begin
  Result := False;
  MFase := 0; MCodigo := 0; MBajado := 0; MTotal := 0; MVer := 0; MVerTotal := 0;
  MotorVivo := False;
  try
    if not FileExists(ExpandConstant('{tmp}\KidsHero-Bajar.exe')) then
      ExtractTemporaryFile('KidsHero-Bajar.exe');
  except
    exit;
  end;
  AvanceArchivo := ExpandConstant('{tmp}\avance.txt');
  DeleteFile(AvanceArchivo);
  TMotor := KHGetTickCount;
  Result := Exec(ExpandConstant('{tmp}\KidsHero-Bajar.exe'), '--destino "' + Destino + '\KidsHero" --avance "' + AvanceArchivo + '" --base "' + BaseWeb + '" --padre ' + IntToStr(KHGetCurrentProcessId), '', SW_HIDE, ewNoWait, RC);
end;

function Campo(var S: String): Int64;
var
  P: Integer;
begin
  P := Pos(';', S);
  if P = 0 then P := Length(S) + 1;
  Result := StrToInt64Def(Trim(Copy(S, 1, P - 1)), 0);
  S := Copy(S, P + 1, Length(S));
end;

{ Lee el avance. False si todavía no hay o justo se está escribiendo }
function LeerAvance: Boolean;
var
  Datos: AnsiString;
  S: String;
begin
  Result := False;
  if not LoadStringFromFile(AvanceArchivo, Datos) then exit;
  S := String(Datos);
  if Pos(';', S) = 0 then exit;
  MFase := Campo(S); MBajado := Campo(S); MTotal := Campo(S); MVer := Campo(S); MVerTotal := Campo(S); MCodigo := Campo(S);
  MotorVivo := True;
  Result := True;
end;

function TextoFallo: String;
begin
  case MCodigo of
    1: Result := 'No hay conexión con la web de Habitat. Revisá internet y tocá Reintentar: sigue desde donde quedó.';
    2: Result := 'Falta espacio en el disco: el juego ocupa unos ' + IntToStr(MTotal div 1073741824 + 2) + ' GB. Liberá espacio y tocá Reintentar.';
    3: Result := 'No se puede escribir en la carpeta. Si el juego está abierto, cerralo y tocá Reintentar.';
  else
    Result := 'Algunas partes llegaron mal. Tocá Reintentar: baja solo esas partes.';
  end;
end;

{ ---------------------------------------------------------------- v1 (en silencio) }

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
  { v3: con el motor; si no arranca, sigue el camino de antes }
  if LanzarMotor(Destino) then
  begin
    Pagina := CreateOutputProgressPage('Instalando Kids & Hero', 'Se baja una sola vez. Si se corta internet, sigue desde donde quedó.');
    Pagina.Show;
    try
      while True do
      begin
        Sleep(500);
        if LeerAvance then
        begin
          if MFase = 1 then begin Pagina.SetProgress(MBajado div 1048576, MTotal div 1048576 + 1); Pagina.SetText('Descargando el juego...', IntToStr(MBajado div 1048576) + ' de ' + IntToStr(MTotal div 1048576) + ' MB'); end;
          if MFase = 2 then begin Pagina.SetProgress(MVer div 1048576, MVerTotal div 1048576 + 1); Pagina.SetText('Verificando el juego...', ''); end;
          if MFase >= 3 then break;
        end
        else if (not MotorVivo) and (KHGetTickCount - TMotor > 30000) then
          break;
      end;
    finally
      Pagina.Hide;
    end;
    if MFase = 3 then
    begin
      ContarInstalacion(Destino);
      exit;
    end;
    if MotorVivo then
      RaiseException(TextoFallo);
  end;
  Zip := Destino + '\descarga.zip';
  Curl := ExpandConstant('{sys}\curl.exe');
  Tar := ExpandConstant('{sys}\tar.exe');
  Total := DownloadTemporaryFileSize('{#Url}');
  TotalMB := Total div 1048576;
  Pagina := CreateOutputProgressPage('Descargando Kids & Hero', 'Se baja una sola vez. Si se corta internet, sigue desde donde quedó.');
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
    ContarInstalacion(Destino);
  finally
    Pagina.Hide;
  end;
end;

{ ---------------------------------------------------------------- v2 (con ventana) }

function R(V: Integer): Integer;
begin
  Result := (V * Esc + 50) div 100;
end;

{ posición en la ventana de algo que en el tablero está en (X, Y) de la tarjeta }
function TX(V: Integer): Integer;
begin
  Result := R(CX0 + DX + V) - R(CX0);
end;

function TY(V: Integer): Integer;
begin
  Result := R(CY0 + DY + V) - R(CY0);
end;

function Arch(const Nombre: String): String;
begin
  Result := ExpandConstant('{tmp}\') + Nombre + '_' + IntToStr(Esc) + '.bmp';
end;

procedure Anotar(const S: String);
begin
  if PruebaLog <> '' then
    SaveStringToFile(PruebaLog, S + #13#10, True);
end;

function Miles(V: Int64): String;
var
  S: String;
  I: Integer;
begin
  S := IntToStr(V);
  Result := '';
  for I := 1 to Length(S) do
  begin
    Result := Result + S[I];
    if ((Length(S) - I) mod 3 = 0) and (I < Length(S)) then
      Result := Result + '.';
  end;
end;

function Imagen(const Nombre: String; X, Y: Integer): TBitmapImage;
begin
  ExtractTemporaryFile(Nombre + '_' + IntToStr(Esc) + '.bmp');
  Result := TBitmapImage.Create(Base);
  Result.Parent := Base;
  Result.AutoSize := True;
  Result.Bitmap.LoadFromFile(Arch(Nombre));
  Result.Left := X;
  Result.Top := Y;
end;

function Rotulo(X, Y, W, H, Px: Integer; Color: Integer; Negrita: Boolean; Alin: TAlignment): TLabel;
begin
  Result := TLabel.Create(Base);
  Result.Parent := Base;
  Result.AutoSize := False;
  Result.SetBounds(TX(X), TY(Y), TX(X + W) - TX(X), TY(Y + H) - TY(Y));
  Result.Alignment := Alin;
  Result.Font.Name := 'Segoe UI';
  Result.Font.Height := -R(Px);
  if Negrita then
    Result.Font.Style := [fsBold];
  Result.Font.Color := Color;
  Result.Color := FLAT;
  Result.Caption := '';
end;

{ v3.1 (Gui: «a veces abría otra ventana cuadrada»): la tarjeta y el marco se arman sin que se vean y aparecen juntos }
procedure Tapar(Wnd: HWND; Si: Boolean);
var
  V: Integer;
begin
  if Si then V := 1 else V := 0;
  try
    KHDwmSet(Wnd, 13, V, 4);   { DWMWA_CLOAK }
  except
  end;
end;

procedure PonerMarco;
var
  DCPant, DCMem, Bmp, Viejo: Longint;
  PDst, Tam, PSrc: TKHPunto;
  Blend: TKHBlend;
  WR: TKHRect;
begin
  ExtractTemporaryFile('ov_' + IntToStr(Esc) + '.bmp');
  KHGetWindowRect(WizardForm.Handle, WR);
  { WS_POPUP; WS_EX_LAYERED or WS_EX_TOOLWINDOW }
  Marco := KHCreateWindowEx($00080080, 'Static', '', $80000000, WR.Left - R(CX0), WR.Top - R(CY0), R(TW), R(TH), WizardForm.Handle, 0, 0, 0);
  Bmp := KHLoadImage(0, Arch('ov'), 0, 0, 0, $2010);   { LR_LOADFROMFILE or LR_CREATEDIBSECTION }
  DCPant := KHGetDC(0);
  DCMem := KHCreateCompatibleDC(DCPant);
  Viejo := KHSelectObject(DCMem, Bmp);
  PDst.X := WR.Left - R(CX0); PDst.Y := WR.Top - R(CY0);
  Tam.X := R(TW); Tam.Y := R(TH);
  PSrc.X := 0; PSrc.Y := 0;
  Blend.BlendOp := 0; Blend.BlendFlags := 0; Blend.SourceConstantAlpha := 255; Blend.AlphaFormat := 1;
  if KHUpdateLayeredWindow(Marco, DCPant, PDst, Tam, DCMem, PSrc, 0, Blend, 2) <> 0 then
    Anotar('marco: ventana ' + IntToStr(Marco) + ', imagen ' + IntToStr(Bmp) + ', capa puesta')
  else
    Anotar('marco: ventana ' + IntToStr(Marco) + ', imagen ' + IntToStr(Bmp) + ', LA CAPA NO SE PUDO PONER');
  KHSelectObject(DCMem, Viejo);
  KHDeleteDC(DCMem);
  KHReleaseDC(0, DCPant);
  Tapar(Marco, True);
  KHShowWindow(Marco, 8);   { SW_SHOWNA }
  UltX := WR.Left; UltY := WR.Top;
end;

procedure SeguirMarco;
var
  WR: TKHRect;
begin
  if Marco = 0 then exit;
  KHGetWindowRect(WizardForm.Handle, WR);
  if (WR.Left <> UltX) or (WR.Top <> UltY) then
  begin
    UltX := WR.Left; UltY := WR.Top;
    { SWP_NOSIZE or SWP_NOZORDER or SWP_NOACTIVATE }
    KHSetWindowPos(Marco, 0, WR.Left - R(CX0), WR.Top - R(CY0), 0, 0, $0015);
  end;
end;

procedure PonerVideo;
var
  A, B, C: DWORD;
begin
  ExtractTemporaryFile('kh.wmv');
  A := KHMci('open "' + ExpandConstant('{tmp}\kh.wmv') + '" type mpegvideo alias khv parent ' + IntToStr(VideoCaja.Handle) + ' style child', 0, 0, 0);
  B := KHMci('put khv destination at 0 0 ' + IntToStr(VideoCaja.Width) + ' ' + IntToStr(VideoCaja.Height), 0, 0, 0);
  C := KHMci('play khv repeat', 0, 0, 0);
  VideoOk := (A = 0) and (C = 0);
  Anotar('video: abrir ' + IntToStr(A) + ', ubicar ' + IntToStr(B) + ', reproducir ' + IntToStr(C));
  VideoCaja.Visible := VideoOk;
end;

procedure Panel(const Nombre: String);
begin
  ExtractTemporaryFile(Nombre + '_' + IntToStr(Esc) + '.bmp');
  ImgPanel.Bitmap.LoadFromFile(Arch(Nombre));
end;

procedure Boton(const Nombre: String; X, Y: Integer);
begin
  if Nombre = '' then
  begin
    ImgBoton.Visible := False;
    exit;
  end;
  ExtractTemporaryFile(Nombre + '_' + IntToStr(Esc) + '.bmp');
  ImgBoton.Bitmap.LoadFromFile(Arch(Nombre));
  ImgBoton.Left := TX(10 + X);
  ImgBoton.Top := TY(504 + Y);
  ImgBoton.Visible := True;
end;

procedure Barra(Img: TBitmapImage; Parte, Total: Int64);
var
  Ancho: Integer;
begin
  Ancho := TX(200 + 330) - TX(200);
  if Total <= 0 then
    Img.Width := 0
  else if Parte >= Total then
    Img.Width := Ancho
  else
    Img.Width := (Parte * Ancho) div Total;
  Img.Visible := Img.Width > 0;
end;

procedure Vista(E: Integer);
begin
  Estado := E;
  Anotar('estado ' + IntToStr(E));
  LEstado.Visible := (E = 1) or (E = 2) or (E = 3) or (E = 9);
  LDer.Visible := (E = 1) or (E = 2);
  LDesc.Visible := (E = 1) or (E = 2) or (E = 3);
  LInst.Visible := LDesc.Visible;
  LPie.Visible := (E = 1) or (E = 2) or (E = 3);
  LCarpeta.Visible := E = 0;
  LCambiar.Visible := E = 0;
  ImgFill1.Visible := False;
  ImgFill2.Visible := False;
  if E = 0 then
  begin
    Panel('pa'); Boton('bi', 250, 104);
  end
  else if (E = 1) or (E = 2) or (E = 3) then
  begin
    Panel('pb'); Boton('', 0, 0);
  end
  else if E = 4 then
  begin
    Panel('pc'); Boton('bj', 250, 96);
  end
  else
  begin
    Panel('pe'); Boton('br', 250, 108);
  end;
end;

procedure Fallo(const Texto: String);
begin
  Vista(9);
  LEstado.Alignment := taCenter;
  LEstado.WordWrap := True;
  LEstado.SetBounds(TX(26), TY(510), TX(794) - TX(26), TY(604) - TY(510));
  LEstado.Font.Height := -R(23);
  LEstado.Caption := Texto;
  Anotar('fallo: ' + Texto);
end;

procedure Lanzar(const Orden: String);
var
  RC: Integer;
begin
  DeleteFile(MarcaFin);
  Exec(ExpandConstant('{cmd}'), '/c "' + Orden + ' && (echo 0 > "' + MarcaFin + '") || (echo 1 > "' + MarcaFin + '")"', '', SW_HIDE, ewNoWait, RC);
end;

function MarcaOk: Boolean;
var
  Datos: AnsiString;
begin
  Result := LoadStringFromFile(MarcaFin, Datos) and (Trim(String(Datos)) = '0');
end;

{ v2: el zip entero con curl y después tar (hacen falta 50 GB) }
procedure CaminoDeAntes;
begin
  if TotalBytes <= 0 then
    TotalBytes := DownloadTemporaryFileSize(UrlJuego);
  Lanzar('"' + ExpandConstant('{sys}\curl.exe') + '" -L -s -C - --retry 20 --retry-delay 5 -o "' + ZipArchivo + '" "' + UrlJuego + '"');
end;

procedure EmpezarDescarga;
begin
  Vista(1);
  LEstado.WordWrap := False;
  LEstado.SetBounds(TX(26), TY(512), TX(396) - TX(26), TY(550) - TY(512));
  LEstado.Font.Height := -R(29);
  LEstado.Alignment := taLeftJustify;
  LEstado.Caption := 'Descargando el juego…';
  LPie.Caption := 'Si se corta internet, sigue desde donde quedó. Podés minimizar esta ventana.';
  LInst.Caption := 'En espera';
  T0 := KHGetTickCount; TVel := T0; BytesAntes := -1;
  if Prueba then exit;
  ForceDirectories(DestinoApp);
  if Motor then
  begin
    LDesc.Caption := ''; LDer.Caption := 'Preparando…';
    if LanzarMotor(DestinoApp) then exit;
    Anotar('el motor no abre: sigue el camino de antes');
    Motor := False;
  end;
  CaminoDeAntes;
end;

procedure EmpezarInstalacion;
var
  Total: Int64;
begin
  Vista(2);
  Barra(ImgFill1, 1, 1);
  LDesc.Caption := 'Completa';
  LEstado.Caption := 'Instalando el juego…';
  LPie.Caption := 'Falta poco. El juego se abre solo al terminar.';
  T0 := KHGetTickCount;
  if Prueba then exit;
  if DirExists(DestinoApp + '\KidsHero') then
    DelTree(DestinoApp + '\KidsHero', True, True, True);
  if not GetSpaceOnDisk64(ExtractFileDrive(DestinoApp) + '\', LibreAntes, Total) then
    LibreAntes := 0;
  Lanzar('"' + ExpandConstant('{sys}\tar.exe') + '" -xf "' + ZipArchivo + '" -C "' + DestinoApp + '"');
end;

procedure Terminar;
var
  Guarda: Integer;
begin
  Vista(3);
  Barra(ImgFill1, 1, 1); Barra(ImgFill2, 1, 1);
  LDesc.Caption := 'Completa'; LInst.Caption := 'Completa';
  LEstado.Caption := 'Últimos detalles…';
  if Prueba then
  begin
    Vista(4);
    exit;
  end;
  DeleteFile(ZipArchivo);
  ContarInstalacion(DestinoApp);
  { el instalador registra el juego, el desinstalador y los accesos directos (un segundo) }
  Permitir := True;
  Guarda := 0;
  while (not Terminado) and (Guarda < 8) do
  begin
    WizardForm.NextButton.OnClick(WizardForm.NextButton);
    Guarda := Guarda + 1;
  end;
  Vista(4);
end;

{ velocidad y tiempo que falta, cada 3 segundos }
procedure Ritmo(Hecho, Todo: Int64; Ahora: DWORD);
var
  Seg: DWORD;
  Vel, Falta: Int64;
  S: String;
begin
  if (BytesAntes < 0) or (Hecho < BytesAntes) then
  begin
    BytesAntes := Hecho; TVel := Ahora;
    exit;
  end;
  if Ahora - TVel < 3000 then exit;
  Seg := (Ahora - TVel) div 1000;
  Vel := (Hecho - BytesAntes) div Seg;
  { promedio con lo anterior, para que el tiempo no salte }
  if VelMedia > 0 then VelMedia := (VelMedia * 3 + Vel) div 4 else VelMedia := Vel;
  if Todo > 0 then S := IntToStr((Hecho * 100) div Todo) + ' %' else S := '';
  if VelMedia > 65536 then
  begin
    if VelMedia >= 10485760 then
      S := S + ' · ' + IntToStr(VelMedia div 1048576) + ' MB/s'
    else
      S := S + ' · ' + IntToStr(VelMedia div 1048576) + ',' + IntToStr(((VelMedia mod 1048576) * 10) div 1048576) + ' MB/s';
    Falta := (Todo - Hecho) div VelMedia;
    if Falta >= 3600 then
      S := S + ' · faltan ' + IntToStr(Falta div 3600) + ' h ' + IntToStr((Falta mod 3600) div 60) + ' min'
    else if Falta >= 60 then
      S := S + ' · faltan ' + IntToStr(Falta div 60 + 1) + ' min'
    else
      S := S + ' · falta menos de 1 min';
  end;
  LDer.Caption := S;
  BytesAntes := Hecho; TVel := Ahora;
end;

procedure AvanceMotor(Ahora: DWORD);
begin
  if not LeerAvance then
  begin
    { 30 segundos sin señales de vida desde que se lanzó: el camino de antes }
    if (not MotorVivo) and (Ahora - TMotor > 30000) then
    begin
      Anotar('el motor no dio señales: sigue el camino de antes');
      Motor := False;
      CaminoDeAntes;
    end;
    exit;
  end;
  if (MFase = 0) and (MCodigo = 1) then
    LDer.Caption := 'Buscando conexión…';
  if MFase = 1 then
  begin
    if Estado = 2 then Vista(1);
    Barra(ImgFill1, MBajado, MTotal);
    Barra(ImgFill2, MVer, MVerTotal);
    LDesc.Caption := Miles(MBajado div 1048576) + ' de ' + Miles(MTotal div 1048576) + ' MB';
    if MCodigo = 1 then
    begin
      LEstado.Caption := 'Sin internet…';
      LPie.Caption := 'Sigue sola apenas vuelva la conexión. Lo que ya bajó queda guardado.';
      BytesAntes := -1; VelMedia := 0; LDer.Caption := '';
    end
    else
    begin
      LEstado.Caption := 'Descargando el juego…';
      LPie.Caption := 'Si se corta internet, sigue desde donde quedó. Podés minimizar esta ventana.';
      Ritmo(MBajado, MTotal, Ahora);
    end;
  end
  else if MFase = 2 then
  begin
    if Estado <> 2 then
    begin
      Vista(2);
      LEstado.Caption := 'Instalando el juego…';
      LDesc.Caption := 'Completa';
      LDer.Caption := '';
      LPie.Caption := 'Falta poco: se revisa que cada parte haya quedado perfecta.';
    end;
    Barra(ImgFill1, 1, 1);
    Barra(ImgFill2, MVer, MVerTotal);
    if MVerTotal > 0 then LInst.Caption := IntToStr((MVer * 100) div MVerTotal) + ' %';
  end
  else if MFase = 3 then
    Terminar
  else if MFase = 4 then
    Fallo(TextoFallo);
end;

procedure Avance;
var
  Hecho, Libre, Total, Usado: Int64;
  Ahora, Seg: DWORD;
  Vel, Falta: Int64;
  S: String;
begin
  Ahora := KHGetTickCount;
  if Motor and (not Prueba) then
  begin
    if (Estado = 1) or (Estado = 2) then AvanceMotor(Ahora);
    exit;
  end;
  if Estado = 1 then
  begin
    if Prueba then
    begin
      Hecho := (TotalBytes div 100) * ((Ahora - T0) div 100);
      if Hecho > TotalBytes then Hecho := TotalBytes;
    end
    else if not FileSize64(ZipArchivo, Hecho) then
      Hecho := 0;
    if Hecho > TotalBytes then Hecho := TotalBytes;
    Barra(ImgFill1, Hecho, TotalBytes);
    LDesc.Caption := Miles(Hecho div 1048576) + ' de ' + Miles(TotalBytes div 1048576) + ' MB';
    { velocidad y tiempo que falta, cada 3 segundos }
    if BytesAntes < 0 then
    begin
      BytesAntes := Hecho; TVel := Ahora;
    end
    else if Ahora - TVel >= 3000 then
    begin
      Seg := (Ahora - TVel) div 1000;
      Vel := (Hecho - BytesAntes) div Seg;
      S := IntToStr((Hecho * 100) div TotalBytes) + ' %';
      if Vel > 0 then
      begin
        S := S + ' · ' + Miles(Vel div 1048576) + ' MB/s';
        Falta := (TotalBytes - Hecho) div Vel;
        if Falta >= 3600 then
          S := S + ' · faltan ' + IntToStr(Falta div 3600) + ' h ' + IntToStr((Falta mod 3600) div 60) + ' min'
        else if Falta >= 60 then
          S := S + ' · faltan ' + IntToStr(Falta div 60) + ' min'
        else
          S := S + ' · falta menos de 1 min';
      end;
      LDer.Caption := S;
      BytesAntes := Hecho; TVel := Ahora;
    end;
    if Prueba then
    begin
      if Hecho >= TotalBytes then EmpezarInstalacion;
    end
    else if FileExists(MarcaFin) then
    begin
      if Hecho >= TotalBytes then
        EmpezarInstalacion
      else
      begin
        { se cortó: sigue desde donde quedó }
        Intentos := Intentos + 1;
        if Intentos > 40 then
          Fallo('No se pudo terminar la descarga. Revisá la conexión y tocá Reintentar: sigue desde donde quedó.')
        else
          Lanzar('"' + ExpandConstant('{sys}\curl.exe') + '" -L -s -C - --retry 20 --retry-delay 5 -o "' + ZipArchivo + '" "' + UrlJuego + '"');
      end;
    end;
  end
  else if Estado = 2 then
  begin
    if Prueba then
      Usado := (TotalBytes div 80) * ((Ahora - T0) div 100)
    else
    begin
      Usado := 0;
      if GetSpaceOnDisk64(ExtractFileDrive(DestinoApp) + '\', Libre, Total) and (LibreAntes > 0) then
        Usado := LibreAntes - Libre;
    end;
    if Usado < 0 then Usado := 0;
    if Usado > TotalBytes then Usado := TotalBytes;
    Barra(ImgFill2, Usado, TotalBytes);
    LInst.Caption := IntToStr((Usado * 100) div TotalBytes) + ' %';
    LDer.Caption := '';
    if Prueba then
    begin
      if Usado >= TotalBytes then Terminar;
    end
    else if FileExists(MarcaFin) then
    begin
      if MarcaOk then
        Terminar
      else
        Fallo('No se pudo instalar el juego: falta espacio en el disco o el archivo quedó incompleto.');
    end;
  end;
end;

procedure TocarBoton(Sender: TObject); forward;
procedure TocarMin(Sender: TObject); forward;
procedure TocarCerrar(Sender: TObject); forward;

{ ¿está ese punto (en píxeles, desde la esquina del marco) adentro de este rectángulo del tablero? }
function EnZona(X, Y, X0, Y0, X1, Y1: Integer): Boolean;
begin
  Result := (X >= R(X0)) and (X < R(X1)) and (Y >= R(Y0)) and (Y < R(Y1));
end;

procedure TicDentro;
var
  P: TKHPunto;
  WR: TKHRect;
  Abajo, Nuestro: Boolean;
  Frente: HWND;
begin
  { cuando la ventana ya está a la vista: el marco (justo encima) y el video }
  if Marco = 0 then
  begin
    if KHIsWindowVisible(WizardForm.Handle) = 0 then exit;
    PonerMarco;
    KHSetWindowPos(WizardForm.Handle, Marco, 0, 0, 0, 0, $0013);
    Tics := 0;
    Tapada := True;
  end;
  Tics := Tics + 1;
  if Tapada and (Tics >= 3) then
  begin
    Tapada := False;
    Tapar(Marco, False);
    Tapar(WizardForm.Handle, False);
    KHSetForegroundWindow(WizardForm.Handle);
    Anotar('a la vista, todo junto');
  end;
  { el video se prepara con la ventana ya a la vista (en una compu lenta tarda un momento) }
  if (Tics = 10) and (ExpandConstant('{param:SINVIDEO|0}') <> '1') then
  begin
    PonerVideo;
    Tics := 11;
  end;
  if Tics = 20 then
    KHSetWindowPos(WizardForm.Handle, Marco, 0, 0, 0, 0, $0013);
  if (Tics = 60) and (PruebaLog <> '') then
  begin
    KHGetWindowRect(WizardForm.Handle, WR);
    Anotar('ventana: visible ' + IntToStr(KHIsWindowVisible(WizardForm.Handle)) + ', en ' + IntToStr(WR.Left) + ',' + IntToStr(WR.Top) + ' a ' + IntToStr(WR.Right) + ',' + IntToStr(WR.Bottom) + '; pantalla ' + IntToStr(KHGetSystemMetrics(0)) + 'x' + IntToStr(KHGetSystemMetrics(1)) + '; escala ' + IntToStr(Esc));
  end;
  { arrastrar la ventana tomándola del marco }
  Abajo := KHGetAsyncKeyState(1) < 0;
  if (Marco <> 0) and (KHIsIconic(WizardForm.Handle) = 0) then
  begin
    KHGetCursorPos(P);
    KHGetWindowRect(WizardForm.Handle, WR);
    if Arrastrando then
    begin
      if Abajo then
        KHSetWindowPos(WizardForm.Handle, 0, P.X - ArrX, P.Y - ArrY, 0, 0, $0015)
      else
      begin
        Arrastrando := False;
        KHSetForegroundWindow(WizardForm.Handle);
      end;
    end
    else if Abajo and (not BotonAntes) then
    begin
      Frente := KHGetForegroundWindow;
      Nuestro := (Frente = Marco) or (Frente = WizardForm.Handle);
      { sobre el marco (dentro de su caja) y fuera de la tarjeta }
      if Nuestro and EnZona(P.X - (WR.Left - R(CX0)), P.Y - (WR.Top - R(CY0)), 1728, 1228, 1866, 1280) then
        TocarMin(nil)
      else if Nuestro and EnZona(P.X - (WR.Left - R(CX0)), P.Y - (WR.Top - R(CY0)), 1876, 1228, 1962, 1280) then
        TocarCerrar(nil)
      else if Nuestro and (P.X > WR.Left - R(CX0) + R(60)) and (P.X < WR.Left - R(CX0) + R(TW - 50)) and (P.Y > WR.Top - R(CY0) + R(60)) and (P.Y < WR.Top - R(CY0) + R(TH - 50))
        and not EnZona(P.X - (WR.Left - R(CX0)), P.Y - (WR.Top - R(CY0)), 705, 1012, 1535, 1226) then
      begin
        Arrastrando := True;
        ArrX := P.X - WR.Left; ArrY := P.Y - WR.Top;
      end;
    end;
    SeguirMarco;
  end;
  BotonAntes := Abajo;
  { el avance, dos veces por segundo }
  if Tics mod 30 = 0 then
  begin
    if Prueba and (Estado = 0) and (Tics >= 300) then
      EmpezarDescarga
    else if Auto and (Estado = 0) and (Tics >= 180) then
      TocarBoton(nil)
    else
      Avance;
  end;
end;

procedure Tic(Wnd: HWND; Msg: UINT; Id: UINT_PTR; Tiempo: DWORD);
begin
  try
    TicDentro;
  except
    if Tics < 400 then
      Anotar('tic ' + IntToStr(Tics) + ': ' + GetExceptionMessage);
  end;
end;

procedure TocarBoton(Sender: TObject);
var
  Libre, Total: Int64;
begin
  if (Estado = 0) or (Estado = 9) then
  begin
    if (not Prueba) and (not Auto) and GetSpaceOnDisk64(ExtractFileDrive(DestinoApp) + '\', Libre, Total) and (Libre < 27000000000) and (not DirExists(DestinoApp + '\KidsHero')) then
    begin
      Fallo('Hacen falta 27 GB libres en el disco y hay ' + IntToStr(Libre div 1073741824) + ' GB. Liberá espacio y tocá Reintentar, o elegí otra carpeta.');
      LCambiar.Visible := True;
      exit;
    end;
    Motor := (not Prueba) and (UrlJuego = '{#Url}') and (ExpandConstant('{param:SINMOTOR|0}') <> '1');
    VelMedia := 0;
    if (not Motor) and (TotalBytes <= 0) then
      TotalBytes := DownloadTemporaryFileSize(UrlJuego);
    if (not Motor) and (TotalBytes <= 0) then
    begin
      Fallo('No hay conexión con la web de Habitat. Revisá internet y tocá Reintentar.');
      exit;
    end;
    Intentos := 0;
    EmpezarDescarga;
  end
  else if Estado = 4 then
  begin
    if not Prueba then
    begin
      if WizardForm.RunList.Items.Count > 0 then
        WizardForm.RunList.Checked[0] := True;
      WizardForm.NextButton.OnClick(WizardForm.NextButton);
    end;
  end;
end;

procedure TocarCambiar(Sender: TObject);
var
  Dir: String;
begin
  Dir := ExtractFileDir(DestinoApp);
  if BrowseForFolder('Elegí dónde instalar Kids & Hero (se crea la carpeta «Kids and Hero» adentro):', Dir, True) then
  begin
    DestinoApp := AddBackslash(Dir) + 'Kids and Hero';
    WizardForm.DirEdit.Text := DestinoApp;
    ZipArchivo := DestinoApp + '\descarga.zip';
    LCarpeta.Caption := 'Se instala en ' + DestinoApp;
  end;
end;

procedure TocarMin(Sender: TObject);
begin
  KHShowWindow(WizardForm.Handle, 6);   { SW_MINIMIZE }
end;

procedure TocarCerrar(Sender: TObject);
begin
  if Estado = 4 then
  begin
    if WizardForm.RunList.Items.Count > 0 then
      WizardForm.RunList.Checked[0] := False;
    WizardForm.NextButton.OnClick(WizardForm.NextButton);
  end
  else
    WizardForm.Close;
end;

{ el marco (su parte opaca) entra en la pantalla, sin la barra de tareas }
function Entra: Boolean;
begin
  Result := (R(2120) <= KHGetSystemMetrics(0)) and (R(1425) <= KHGetSystemMetrics(1) - 50);
end;

procedure ArmarVentana;
var
  SW, SH, Ancho, Alto: Integer;
begin
  { la escala más grande que entra cómoda en la pantalla }
  SW := KHGetSystemMetrics(0); SH := KHGetSystemMetrics(1);
  Esc := 85;
  if not Entra then Esc := 70;
  if not Entra then Esc := 60;
  if not Entra then Esc := 50;
  if not Entra then Esc := 45;
  Ancho := R(CX0 + CW0) - R(CX0);
  Alto := R(CY0 + CH0) - R(CY0);
  WizardForm.BorderStyle := bsNone;
  WizardForm.ClientWidth := Ancho;
  WizardForm.ClientHeight := Alto;
  WizardForm.Left := (SW - R(TW)) div 2 + R(CX0);
  WizardForm.Top := (SH - 48 - R(TH)) div 2 + R(CY0);

  Base := TPanel.Create(WizardForm);
  Base.Parent := WizardForm;
  Base.BevelOuter := bvNone;
  Base.Caption := '';
  Base.SetBounds(0, 0, Ancho, Alto);
  Base.BringToFront;

  Base.Color := FLAT;
  WizardForm.Color := FLAT;
  ImgCard := Imagen('po', 0, 0);   { el primer cuadro del video, hasta que el video arranca }
  ImgPanel := Imagen('pa', TX(10), TY(504));
  ImgFill1 := Imagen('fill', TX(200), TY(570));
  ImgFill2 := Imagen('fill', TX(200), TY(614));
  ImgFill1.AutoSize := False; ImgFill2.AutoSize := False;
  ImgBoton := Imagen('bi', 0, 0);
  ImgBoton.Cursor := crHand;
  ImgBoton.OnClick := @TocarBoton;
  LEstado := Rotulo(26, 512, 370, 38, 29, $A4DDF4, True, taLeftJustify);
  LDer := Rotulo(400, 516, 394, 32, 22, $E4C6D3, False, taRightJustify);
  LDesc := Rotulo(542, 566, 252, 30, 22, $E4C6D3, False, taRightJustify);
  LInst := Rotulo(542, 610, 252, 30, 22, $E4C6D3, False, taRightJustify);
  LPie := Rotulo(26, 654, 768, 34, 20, $CBAEB9, False, taCenter);
  LCarpeta := Rotulo(26, 556, 768, 32, 21, $CBAEB9, False, taCenter);
  LCambiar := Rotulo(580, 624, 214, 32, 21, $A4DDF4, False, taRightJustify);
  LCambiar.Caption := 'Cambiar carpeta';
  LCambiar.Font.Style := [fsUnderline];
  LCambiar.Cursor := crHand;
  LCambiar.OnClick := @TocarCambiar;

  VideoCaja := TPanel.Create(WizardForm);
  VideoCaja.Parent := Base;
  VideoCaja.BevelOuter := bvNone;
  VideoCaja.Caption := '';
  VideoCaja.Color := $1A0E14;
  VideoCaja.SetBounds(0, 0, Ancho, R(CY0 + ALTOVIDEO) - R(CY0));

  DestinoApp := WizardDirValue;
  ZipArchivo := DestinoApp + '\descarga.zip';
  MarcaFin := ExpandConstant('{tmp}\fin2.txt');
  LCarpeta.Caption := 'Se instala en ' + DestinoApp;
  Vista(0);
  Tapar(WizardForm.Handle, True);
end;

procedure InitializeWizard;
begin
  Marco := 0; Estado := -1;
  Prueba := ExpandConstant('{param:PRUEBA|0}') = '1';
  PruebaLog := ExpandConstant('{param:ANOTAR|}');
  { para probar el camino completo con un archivo chico: /URL=... /AUTO=1 }
  UrlJuego := ExpandConstant('{param:URL|}');
  if UrlJuego = '' then
    UrlJuego := '{#Url}';
  Auto := ExpandConstant('{param:AUTO|0}') = '1';
  BaseWeb := ExpandConstant('{param:BASE|{#Base}}');
  if WizardSilent then exit;
  ArmarVentana;
  if Prueba then
    TotalBytes := 41234567890;
end;

procedure CurPageChanged(CurPageID: Integer);
begin
  Anotar('pagina ' + IntToStr(CurPageID));
  if WizardSilent then exit;
  if CurPageID = wpFinished then
    Terminado := True;
  if Base <> nil then
    Base.BringToFront;
  if (Reloj = 0) and (Estado >= 0) then
  begin
    Reloj := KHSetTimer(0, 0, 16, CreateCallback(@Tic));
    Anotar('reloj ' + IntToStr(Reloj));
  end;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  { con la ventana nueva, la instalación del final solo arranca cuando el juego ya está bajado y descomprimido.
    (Al abrir, el instalador pasa solo las páginas que no se muestran: esas tienen que poder avanzar.) }
  Result := WizardSilent or Permitir or (CurPageID <> wpReady);
  Anotar('siguiente en ' + IntToStr(CurPageID));
end;

procedure MatarHijos;
var
  RC: Integer;
begin
  Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), '-NoProfile -WindowStyle Hidden -Command "Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq ''curl.exe'' -or $_.Name -eq ''tar.exe'') -and $_.CommandLine -like ''*descarga.zip*'' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"', '', SW_HIDE, ewWaitUntilTerminated, RC);
end;

procedure DeinitializeSetup;
begin
  if Reloj <> 0 then
    KHKillTimer(0, Reloj);
  if VideoOk then
    KHMci('close khv', 0, 0, 0);
  if (Estado = 1) or (Estado = 2) then
    MatarHijos;
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if (CurStep = ssInstall) and WizardSilent then
    BajarEInstalar;
end;
