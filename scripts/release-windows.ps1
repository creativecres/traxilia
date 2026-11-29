#Requires -Version 5.1
<#
.SYNOPSIS
    TRAXELIA release generator for Windows (x86_64).

.DESCRIPTION
    Builds the native editor from tracedraw-main, stages a portable
    package and zips it under dist/. Optionally compiles the Inno Setup
    installer when ISCC is available.

    Outputs:
      dist/traxelia-<ver>-windows-x86_64-portable/     staged folder
      dist/traxelia-<ver>-windows-x86_64-portable.zip  portable archive
      dist/traxelia-<ver>-windows-x86_64-setup.exe     installer (only with -Installer and ISCC)

.PARAMETER Version
    Release version. Defaults to the workspace version in tracedraw-main/Cargo.toml.

.PARAMETER SkipBuild
    Reuse the binaries already in tracedraw-main/target/release (no cargo build).

.PARAMETER Installer
    Also build the Inno Setup installer (requires ISCC.exe on PATH or the
    standard Inno Setup 6 install location).

.EXAMPLE
    .\release-windows.ps1
    .\release-windows.ps1 -Installer
    .\release-windows.ps1 -Version 0.40.0 -SkipBuild
#>
param(
    [string]$Version,
    [switch]$SkipBuild,
    [switch]$Installer
)

$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $PSScriptRoot
$TdDir = Join-Path $Root 'tracedraw-main'
$Dist = Join-Path $Root 'dist'
$RelDir = Join-Path $TdDir 'target\release'

# --- version ---------------------------------------------------------------
if (-not $Version) {
    $toml = Get-Content (Join-Path $TdDir 'Cargo.toml') -Raw
    if ($toml -match '(?m)^version\s*=\s*"([0-9]+\.[0-9]+\.[0-9]+[^"]*)"') {
        $Version = $Matches[1]
    }
    else {
        throw 'Could not read workspace version from tracedraw-main/Cargo.toml'
    }
}
Write-Host "==> TRAXELIA $Version (windows-x86_64)" -ForegroundColor Cyan

# --- build -----------------------------------------------------------------
if (-not $SkipBuild) {
    Write-Host '==> cargo build -p tracedraw -p tracedraw-cli --release'
    Push-Location $TdDir
    try {
        cargo build -p tracedraw -p tracedraw-cli --release
        if ($LASTEXITCODE -ne 0) { throw "cargo build failed ($LASTEXITCODE)" }
    }
    finally { Pop-Location }
}

$exe = Join-Path $RelDir 'tracedraw.exe'
if (-not (Test-Path $exe)) { throw "Missing $exe (run without -SkipBuild)" }
$cli = Join-Path $RelDir 'tracedraw-cli.exe'

# --- stage portable ---------------------------------------------------------
$stageName = "traxelia-$Version-windows-x86_64-portable"
$stageDir = Join-Path $Dist $stageName
if (Test-Path $stageDir) { Remove-Item $stageDir -Recurse -Force }
New-Item -ItemType Directory -Path $stageDir | Out-Null
New-Item -ItemType Directory -Path (Join-Path $stageDir 'tracedraw-settings') | Out-Null

Copy-Item $exe (Join-Path $stageDir 'TRAXELIA.exe')
if (Test-Path $cli) { Copy-Item $cli (Join-Path $stageDir 'tracedraw-cli.exe') }
foreach ($f in 'LICENSE-MIT', 'LICENSE-APACHE', 'ATTRIBUTION.md', 'README.md') {
    $src = Join-Path $TdDir $f
    if (Test-Path $src) { Copy-Item $src $stageDir }
}

# --- zip --------------------------------------------------------------------
$zipPath = Join-Path $Dist "$stageName.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path (Join-Path $stageDir '*') -DestinationPath $zipPath -CompressionLevel Optimal

# --- installer (optional) ---------------------------------------------------
$setupPath = $null
if ($Installer) {
    $iscc = Get-Command ISCC.exe -ErrorAction SilentlyContinue
    if (-not $iscc) {
        $cand = "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe"
        if (Test-Path $cand) { $iscc = $cand }
    }
    if (-not $iscc) {
        Write-Warning 'ISCC.exe not found; skipping installer. Install Inno Setup 6 and re-run with -Installer.'
    }
    else {
        $iss = Join-Path $TdDir 'packaging\windows\tracedraw.iss'
        Write-Host '==> ISCC tracedraw.iss'
        & $iscc "/DVersion=$Version" "/DSrcDir=$RelDir" $iss
        if ($LASTEXITCODE -ne 0) { throw "ISCC failed ($LASTEXITCODE)" }
        # Inno outputs to tracedraw-main/dist; move it next to the zip.
        $built = Join-Path $TdDir "dist\traxelia-$Version-windows-x86_64-setup.exe"
        if (Test-Path $built) {
            $setupPath = Join-Path $Dist (Split-Path $built -Leaf)
            Move-Item $built $setupPath -Force
        }
    }
}

# --- summary ----------------------------------------------------------------
Write-Host ''
Write-Host '==> Release artifacts' -ForegroundColor Cyan
@($zipPath, $setupPath) | Where-Object { $_ -and (Test-Path $_) } | ForEach-Object {
    $_ = Get-Item $_
    $hash = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.Substring(0, 16)
    '{0}  {1,8:N1} MB  sha256:{2}...' -f $_.Name, ($_.Length / 1MB), $hash
}
Write-Host "Staged: $stageDir"
