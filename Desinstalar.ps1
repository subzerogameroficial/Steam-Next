[CmdletBinding(SupportsShouldProcess=$true)]
param([string]$SteamPath)
. (Join-Path $PSScriptRoot 'scripts\Package.ps1')
$steam=Resolve-Steam $SteamPath
$framework=Safe-Child $steam 'millennium'
$themes=Safe-Child $framework 'themes'
$destination=Safe-Child $themes $themeId
if (-not (Test-Path -LiteralPath $destination)) {Write-Output 'Steam Next ja esta removido.';return}
if (-not $PSCmdlet.ShouldProcess($destination,'Remover o tema Steam Next')) {return}
$lock=Lock-Package $framework
try {
  Assert-Package $destination
  $config=Safe-Child $framework 'config'
  $state=Safe-Child $config 'steam-next.previous-theme.json'
  $restore='default'
  if (Test-Path -LiteralPath $state) {
    $previous=(Get-Content -Raw -Encoding UTF8 -LiteralPath $state | ConvertFrom-Json).previous
    if ($previous -and $previous -ne $themeId -and $previous -ne 'default' -and $previous -notmatch '[/\\:]' -and $previous -notin @('.','..') -and (Test-Path -LiteralPath (Join-Path (Join-Path $themes $previous) 'skin.json'))) {$restore=$previous}
  }
  if ((Current-Theme $steam) -eq $themeId) {Theme-Command $steam $restore}
  $tempName='.steam-next-remove-'+[guid]::NewGuid().ToString('N')
  $temp=Safe-Child $framework $tempName
  [IO.Directory]::Move($destination,$temp)
  Remove-PackageFiles $framework $tempName
  if (Test-Path -LiteralPath $state) { [IO.File]::Delete($state) }
  Write-Output 'Steam Next removido.'
} finally {$lock.Dispose()}
