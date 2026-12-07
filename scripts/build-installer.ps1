[CmdletBinding()]
param(
  [ValidatePattern('^[A-Za-z0-9_.-]+/Steam-Next$')]
  [string]$Repository = 'subzerogameroficial/Steam-Next',
  [string]$SourceRef,
  [switch]$CaptureUi,
  [string]$OutputDirectory = 'dist',
  [switch]$VersionedInstaller
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$dist = Join-Path $root $OutputDirectory
$obj = Join-Path $dist 'obj'
$theme = Join-Path $root 'theme'
foreach ($dir in $dist, $obj) { $null = New-Item -Path $dir -ItemType Directory -Force }
$sourcesDir = Join-Path $root 'installer'
$package = Get-Content -Raw -LiteralPath (Join-Path $theme 'manifest.json') | ConvertFrom-Json
$version = $package.version
$setupVersion = '2.0.1'
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Build the theme first.' }
if ($package.id -ne 'steam-next-library') { throw 'Unexpected theme package ID.' }
if ($SourceRef -and $SourceRef -ne "v$version") { throw "Expected release tag v$version." }
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) { throw 'The Windows .NET Framework compiler is missing.' }

function Archive([string]$Destination, [System.Collections.IDictionary]$Entries) {
  Add-Type -AssemblyName System.IO.Compression
  $stream = [IO.File]::Open($Destination, 'Create')
  try {
    $zip = [IO.Compression.ZipArchive]::new($stream, 'Create', $true)
    try {
      foreach ($name in $Entries.Keys) {
        $entry = $zip.CreateEntry($name, 'Optimal')
        $content = [IO.File]::OpenRead($Entries[$name])
        $target = $entry.Open()
        try { $content.CopyTo($target) }
        finally { $target.Dispose(); $content.Dispose() }
      }
    }
    finally { $zip.Dispose() }
  }
  finally { $stream.Dispose() }
}

$entries = [ordered]@{}
foreach ($name in 'skin.json','library.css','library.js','friends.css','friends.js','manifest.json') {
  $file = Join-Path $theme $name
  if ($name -ne 'manifest.json' -and
      (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $package.sha256.$name) {
    throw "The theme hash does not match for $name."
  }
  $entries["theme/$name"] = $file
}
$embedded = Join-Path $obj 'theme.zip'
Archive $embedded $entries
$metadata = Join-Path $obj 'BuildInfo.cs'
@"
using System.Reflection;
[assembly: AssemblyTitle("Steam Next Setup $setupVersion")]
[assembly: AssemblyCompany("Steam Next contributors")]
[assembly: AssemblyProduct("Steam Next Setup")]
[assembly: AssemblyCopyright("Copyright (c) 2026 Steam Next contributors")]
[assembly: AssemblyVersion("$setupVersion.0")]
[assembly: AssemblyFileVersion("$setupVersion.0")]
namespace SteamNext.Setup {
    internal static class BuildInfo {
        internal const string Version = "$version";
        internal const string SetupVersion = "$setupVersion";
        internal const string Repository = "$Repository";
    }
}
"@ | Set-Content -LiteralPath $metadata -Encoding utf8

$references = @('/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.IO.Compression.dll','/r:System.Web.Extensions.dll')
$sources = @(Get-ChildItem -LiteralPath $sourcesDir -Filter '*.cs' -File | ForEach-Object FullName)
$installer = Join-Path $dist $(if ($VersionedInstaller) { "SteamNext-Setup-$setupVersion.exe" } else { 'SteamNext-Setup.exe' })
$manifest = Join-Path $sourcesDir 'app.manifest'
$icon = Join-Path $sourcesDir 'SteamNext.ico'
$license = Join-Path $root 'LICENSE'
$common = @('/nologo','/codepage:65001','/optimize+','/warnaserror+',"/resource:$embedded,SteamNext.Theme",
  "/resource:$license,SteamNext.License","/win32manifest:$manifest","/win32icon:$icon")
& $compiler @common @references /target:winexe "/out:$installer" $metadata @sources
if ($LASTEXITCODE -ne 0) { throw 'The Windows installer did not compile.' }

$testExe = Join-Path $obj 'InstallerTests.exe'
$testSource = Join-Path $root 'tests\InstallerTests.cs'
foreach ($fixture in @{ TestMillennium = '3.6.3.0'; TestMillenniumUnsupported = '3.5.0.0' }.GetEnumerator()) {
  $fixtureSource = Join-Path $obj ($fixture.Key + '.cs')
  "[assembly: System.Reflection.AssemblyFileVersion(`"$($fixture.Value)`")]" | Set-Content -LiteralPath $fixtureSource -Encoding utf8
  $fixtureDll = Join-Path $obj ($fixture.Key + '.dll')
  & $compiler /nologo /target:library "/out:$fixtureDll" $fixtureSource
  if ($LASTEXITCODE -ne 0) { throw 'A test fixture did not compile.' }
}
& $compiler @common @references /target:exe /main:SteamNext.Setup.Tests "/out:$testExe" $metadata @sources $testSource
if ($LASTEXITCODE -ne 0) { throw 'The installer tests did not compile.' }
$entries['SteamNext-Setup.exe'] = $installer
$entries['INSTALL.txt'] = Join-Path $sourcesDir 'INSTALL.txt'
$entries['LICENSE'] = $license
$releaseZip = Join-Path $dist 'SteamNext.zip'
Archive $releaseZip $entries
& $testExe $releaseZip
if ($LASTEXITCODE -ne 0) { throw 'The installer tests failed.' }

if ($CaptureUi) {
  $captureExe = Join-Path $obj 'SetupCaptures.exe'
  $captureSource = Join-Path $root 'tests\SetupCaptures.cs'
  & $compiler @common @references /target:exe /main:SteamNext.Setup.Captures "/out:$captureExe" $metadata @sources $captureSource
  if ($LASTEXITCODE -ne 0) { throw 'The UI capture harness did not compile.' }
  & $captureExe (Join-Path $dist 'capturas')
  if ($LASTEXITCODE -ne 0) { throw 'The UI capture harness failed.' }
}

$assets = @($installer, $releaseZip)
if ($SourceRef) {
  $sourceFile = Join-Path $dist 'SteamNext-Source.zip'
  git -C $root archive --format=zip --prefix=Steam-Next/ --output=$sourceFile $SourceRef
  if ($LASTEXITCODE -ne 0) { throw 'The Git source archive failed.' }
  $assets += $sourceFile
}
@($assets | ForEach-Object {
  '{0}  {1}' -f (Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash.ToLowerInvariant(), [IO.Path]::GetFileName($_)
}) | Set-Content -LiteralPath (Join-Path $dist 'SHA256SUMS.txt') -Encoding Ascii
Write-Output "Built and validated Steam Next $version."
