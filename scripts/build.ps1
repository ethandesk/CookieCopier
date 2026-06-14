param(
    [string]$OutputDir
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $root "src"
$staging = if ($OutputDir) { $OutputDir } else { Join-Path $root ".staging" }

if (-not (Test-Path $src)) {
    Write-Error "Source directory not found: $src"
}

if (Test-Path $staging) {
    Remove-Item -Recurse -Force $staging
}
New-Item -ItemType Directory -Path $staging | Out-Null

Copy-Item -Path (Join-Path $src "*") -Destination $staging -Recurse -Force

Write-Host "Build complete: $staging"
