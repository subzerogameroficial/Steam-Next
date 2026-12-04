[CmdletBinding()]
param([string]$SteamPath,[switch]$Ativar)
. (Join-Path $PSScriptRoot 'scripts\Package.ps1')
$steam=Resolve-Steam $SteamPath
$framework=Safe-Child $steam 'millennium'
$themes=Safe-Child $framework 'themes'
$destination=Safe-Child $themes $themeId
$source=Join-Path $PSScriptRoot 'theme'
Assert-Package $source
$lock=Lock-Package $framework
try {
  $tempName='.steam-next-stage-'+[guid]::NewGuid().ToString('N')
  $backupName='.steam-next-backup-'+[guid]::NewGuid().ToString('N')
  $stage=Safe-Child $framework $tempName
  $backup=Safe-Child $framework $backupName
  if (Test-Path -LiteralPath $destination) {Assert-Package $destination}
  [void][IO.Directory]::CreateDirectory($stage)
  try {
    foreach ($f in $files) { [IO.File]::Copy((Safe-Child $source $f),(Safe-Child $stage $f)) }
    Assert-Package $stage
    if ([IO.Directory]::Exists($destination)) {[IO.Directory]::Move($destination,$backup)}
    try {[IO.Directory]::Move($stage,$destination)} catch {
      if ([IO.Directory]::Exists($backup) -and -not [IO.Directory]::Exists($destination)) {[IO.Directory]::Move($backup,$destination)}
      throw
    }
    if ([IO.Directory]::Exists($backup)) {Remove-PackageFiles $framework $backupName}
  } finally {if ([IO.Directory]::Exists($stage)) {Remove-PackageFiles $framework $tempName}}
  if ($Ativar) {
    $previous=Current-Theme $steam
    if ($previous -ne $themeId) {
      $config=Safe-Child $framework 'config'
      $state=Safe-Child $config 'steam-next.previous-theme.json'
      [IO.File]::WriteAllText($state,(@{previous=$previous}|ConvertTo-Json))
    }
    Theme-Command $steam $themeId
  }
  Write-Output "Steam Next instalado em $destination"
} finally {$lock.Dispose()}
