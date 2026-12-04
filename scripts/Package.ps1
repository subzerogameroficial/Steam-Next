$ErrorActionPreference = 'Stop'
$themeId = 'steam-next-library'
$files = @('skin.json','library.css','library.js','friends.css','friends.js','manifest.json')
function Resolve-Steam([string]$Path) {
  if (-not $Path) {
    $candidates = @((Get-ItemProperty 'HKCU:\Software\Valve\Steam' -ErrorAction SilentlyContinue).SteamPath,
      (Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam' -ErrorAction SilentlyContinue).InstallPath,
      "${env:ProgramFiles(x86)}\Steam")
    $Path = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath (Join-Path $_ 'steam.exe')) } | Select-Object -First 1
  }
  if (-not $Path) { throw 'Informe -SteamPath com o caminho da Steam.' }
  $pathInfo = (Resolve-Path -LiteralPath $Path).Path
  foreach ($required in @('steam.exe','millennium\lib\millennium.dll','millennium\themes')) {
    if (-not (Test-Path -LiteralPath (Join-Path $pathInfo $required))) { throw "Steam ou Millennium ausente: $required" }
  }
  return $pathInfo
}
function Safe-Child([string]$Parent,[string]$Leaf) {
  if ($Leaf -notmatch '^[a-zA-Z0-9_.-]+$' -or $Leaf -in @('.','..')) { throw 'Nome de pasta inesperado.' }
  $p=[IO.Path]::GetFullPath($Parent).TrimEnd('\')
  $child=[IO.Path]::GetFullPath((Join-Path $p $Leaf))
  if ([IO.Path]::GetDirectoryName($child) -ne $p) { throw 'Destino fora da pasta esperada.' }
  $item=Get-Item -LiteralPath $child -Force -ErrorAction SilentlyContinue
  if ($item -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Link recusado: $child" }
  return $child
}
function Assert-Package([string]$Dir) {
  $m=Get-Content -Raw -Encoding UTF8 -LiteralPath (Safe-Child $Dir 'manifest.json') | ConvertFrom-Json
  if ($m.id -ne $themeId) {throw 'Esta pasta pertence a outro pacote.'}
  foreach ($f in $files) {
    $path=Safe-Child $Dir $f
    if ($f -ne 'manifest.json' -and (Get-FileHash -Algorithm SHA256 -LiteralPath $path).Hash -ne $m.sha256.$f) {throw "Arquivo modificado ou incompleto: $f"}
  }
  $extra=@(Get-ChildItem -Force -LiteralPath $Dir | Where-Object {$_.Name -notin $files})
  if ($extra.Count) {throw 'Ha arquivos adicionais na pasta do tema. Mova-os para outro local antes de atualizar ou remover.'}
}
function Remove-PackageFiles([string]$Parent,[string]$Leaf) {
  $dir=Safe-Child $Parent $Leaf
  foreach ($f in $files) {
    $p=Safe-Child $dir $f
    if ([IO.File]::Exists($p)) { [IO.File]::Delete($p) }
  }
  [IO.Directory]::Delete($dir,$false)
}
function Current-Theme([string]$Steam) {
  $json=Join-Path $Steam 'millennium\config\config.json'
  if (Test-Path -LiteralPath $json) {return (Get-Content -Raw -Encoding UTF8 -LiteralPath $json | ConvertFrom-Json).themes.activeTheme}
  return 'default'
}
function Theme-Command([string]$Steam,[string]$Name) {
  $url='steam://millennium/settings/themes/disable'
  if ($Name -and $Name -ne 'default') {$url='steam://millennium/settings/themes/enable/'+[uri]::EscapeDataString($Name)}
  Start-Process -FilePath (Join-Path $Steam 'steam.exe') -ArgumentList $url
}
function Lock-Package([string]$Framework) {
  $path=Safe-Child $Framework '.steam-next-install.lock'
  return [IO.FileStream]::new($path,[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None,1,[IO.FileOptions]::DeleteOnClose)
}
