[CmdletBinding()]
param([string]$Scratch = [IO.Path]::GetTempPath())
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$scratchRoot=(Resolve-Path -LiteralPath $Scratch).Path
$fixture=Join-Path $scratchRoot ('steam-next-package-test-'+[guid]::NewGuid().ToString('N'))
$null=[IO.Directory]::CreateDirectory($fixture)
$mill=Join-Path $fixture 'millennium'
$lib=Join-Path $mill 'lib'
$themes=Join-Path $mill 'themes'
$cfg=Join-Path $mill 'config'
foreach($d in @($lib,$themes,$cfg)){[void][IO.Directory]::CreateDirectory($d)}
$exe=Join-Path $fixture 'steam.exe'
$dll=Join-Path $lib 'millennium.dll'
[IO.File]::WriteAllBytes($exe,[byte[]]@());[IO.File]::WriteAllBytes($dll,[byte[]]@())
$destination=Join-Path $themes 'steam-next-library'
$ownerFile=Join-Path $destination 'teste-do-usuario.txt'
$install=Join-Path $root 'Instalar.ps1'
$remove=Join-Path $root 'Desinstalar.ps1'
try{
  & $install -SteamPath $fixture
  & $install -SteamPath $fixture
  [IO.File]::WriteAllText($ownerFile,'teste')
  $blocked=$false
  try{& $install -SteamPath $fixture}catch{$blocked=$true}
  if(-not $blocked -or -not [IO.File]::Exists($ownerFile)){throw 'Arquivo adicional perdido'}
  [IO.File]::Delete($ownerFile)
  & $remove -SteamPath $fixture -WhatIf
  if(-not [IO.Directory]::Exists($destination)){throw 'WhatIf modificou a pasta'}
  & $remove -SteamPath $fixture
  & $remove -SteamPath $fixture
  if([IO.Directory]::Exists($destination)){throw 'Pacote continuou instalado'}
  Write-Output 'OK: instalacao, atualizacao, protecao de arquivos, WhatIf e remocao idempotente.'
}finally{
  if([IO.File]::Exists($ownerFile)){[IO.File]::Delete($ownerFile)}
  if([IO.Directory]::Exists($destination)){& $remove -SteamPath $fixture}
  foreach($f in @($exe,$dll)){[IO.File]::Delete($f)}
  foreach($d in @($lib,$themes,$cfg,$mill,$fixture)){[IO.Directory]::Delete($d,$false)}
}
