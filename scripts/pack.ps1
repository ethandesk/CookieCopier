param(
    [string]$Version
)

$ErrorActionPreference = "Stop"

function Test-ExtensionVersion {
    param([string]$Value)

    if ([string]::IsNullOrWhiteSpace($Value)) {
        return $false
    }

    $parts = $Value.Trim() -split '\.'
    if ($parts.Count -lt 1 -or $parts.Count -gt 4) {
        return $false
    }

    foreach ($part in $parts) {
        if ($part -notmatch '^\d+$') {
            return $false
        }
        $number = [int]$part
        if ($number -lt 0 -or $number -gt 65535) {
            return $false
        }
    }

    return $true
}

function Get-ManifestVersion {
    param([string]$ManifestPath)

    $content = Get-Content -Path $ManifestPath -Raw -Encoding UTF8
    if ($content -match '"version"\s*:\s*"([^"]*)"') {
        return $Matches[1]
    }
    Write-Error "version field not found in $ManifestPath"
}

function Set-ManifestVersion {
    param(
        [string]$ManifestPath,
        [string]$NewVersion
    )

    $content = Get-Content -Path $ManifestPath -Raw -Encoding UTF8
    $updated = $content -replace '"version"\s*:\s*"[^"]*"', "`"version`": `"$NewVersion`""
    if ($updated -eq $content) {
        if ($content -match '"version"\s*:\s*"([^"]*)"' -and $Matches[1] -eq $NewVersion) {
            return
        }
        Write-Error "version field not found in $ManifestPath"
    }
    [System.IO.File]::WriteAllText($ManifestPath, $updated, [System.Text.UTF8Encoding]::new($false))
}

$root = Split-Path -Parent $PSScriptRoot
$buildScript = Join-Path $PSScriptRoot "build.ps1"
$staging = Join-Path $root ".staging"
$dist = Join-Path $root "dist"
$srcManifestPath = Join-Path $root "src\manifest.json"
$zipName = "一键提取Cookie.zip"
$zipPath = Join-Path $dist $zipName

if (-not $Version) {
    $currentVersion = Get-ManifestVersion -ManifestPath $srcManifestPath
    Write-Host ""
    Write-Host "当前版本: $currentVersion"
    $Version = Read-Host "请输入新版本号"
}

$Version = $Version.Trim()
if (-not (Test-ExtensionVersion -Value $Version)) {
    Write-Error "版本号格式无效: $Version (需 1-4 段数字，每段 0-65535，如 1.0 或 1.2.3)"
}

& $buildScript -OutputDir $staging

$manifestPath = Join-Path $staging "manifest.json"
if (-not (Test-Path $manifestPath)) {
    Write-Error "manifest.json not found in staging build"
}

Set-ManifestVersion -ManifestPath $manifestPath -NewVersion $Version
Set-ManifestVersion -ManifestPath $srcManifestPath -NewVersion $Version

if (Test-Path $dist) {
    Remove-Item -Recurse -Force $dist
}
New-Item -ItemType Directory -Path $dist | Out-Null

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    Get-ChildItem -Path $staging -Recurse -File | ForEach-Object {
        $relativePath = $_.FullName.Substring($staging.Length + 1) -replace '\\', '/'
        [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $relativePath)
    }
}
finally {
    $zip.Dispose()
}

Remove-Item -Recurse -Force $staging

Write-Host ""
Write-Host "打包完成！版本: $Version"
Write-Host "安装文件: $zipPath"
Write-Host "安装方式: 打开 chrome://extensions -> 开启开发者模式 -> 拖入此 zip"
