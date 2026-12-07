<#
.SYNOPSIS
    Safe AntiGravity RU installer for Windows with SHA256SUMS.txt verification from GitHub Releases.

.EXAMPLE
    irm https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.ps1 | iex

.EXAMPLE
    .\install.ps1 -Tag v1.2.2 -InstallDir "$env:USERPROFILE\.antigravity-ru"
#>

[CmdletBinding()]
param(
    [string]$Tag = "latest",
    [string]$InstallDir = (Join-Path $env:USERPROFILE ".antigravity-ru"),
    [switch]$NoShortcut,
    [switch]$NoRestart,
    [switch]$BuildOnly
)

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Repo = "Lasckuer/antigravity-ru"
$Headers = @{ "User-Agent" = "antigravity-ru-installer" }

function Write-Info([string]$Msg) { Write-Host "[antigravity-ru] $Msg" -ForegroundColor Cyan }
function Write-Ok([string]$Msg)   { Write-Host "[antigravity-ru] $Msg" -ForegroundColor Green }
function Write-Warn([string]$Msg) { Write-Host "[antigravity-ru] $Msg" -ForegroundColor Yellow }

# 1. Verify Node.js >= 18 and npm
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
$npmCmd  = Get-Command npm  -ErrorAction SilentlyContinue
if (-not $nodeCmd -or -not $npmCmd) {
    throw "Node.js 18+ and npm are required. Install from https://nodejs.org/ and retry."
}
$nodeVerRaw = (& node -v).Trim()
if ($nodeVerRaw -match '^v(\d+)\.') {
    if ([int]$Matches[1] -lt 18) {
        throw "Found Node.js $nodeVerRaw, but Node.js 18 or newer is required."
    }
}

# 2. Resolve exact immutable Release tag (never pulls mutable main branch)
if ($Tag -eq "latest" -or [string]::IsNullOrWhiteSpace($Tag)) {
    Write-Info "Resolving latest release for $Repo..."
    $releaseMeta = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases/latest" -Headers $Headers
    $ReleaseTag = [string]$releaseMeta.tag_name
} else {
    $ReleaseTag = $Tag.Trim()
}

if ($ReleaseTag -notmatch '^v\d+\.\d+\.\d+([.-][0-9A-Za-z.-]+)?$') {
    throw "Invalid release tag format: '$ReleaseTag'"
}
Write-Info "Selected release: $ReleaseTag"

$StageDir = Join-Path $env:TEMP ("antigravity-ru-install-" + $PID + "-" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds())
New-Item -ItemType Directory -Path $StageDir -Force | Out-Null

try {
    $ReleaseBase = "https://github.com/$Repo/releases/download/$ReleaseTag"
    $SumsPath    = Join-Path $StageDir "SHA256SUMS.txt"
    $BundlePath  = Join-Path $StageDir "ru-localization.js"
    $ArchivePath = Join-Path $StageDir "source.zip"
    $ExtractDir  = Join-Path $StageDir "extracted"

    Write-Info "Downloading SHA256SUMS.txt and release artifacts for $ReleaseTag..."
    Invoke-WebRequest -Uri "$ReleaseBase/SHA256SUMS.txt" -OutFile $SumsPath -Headers $Headers -UseBasicParsing
    Invoke-WebRequest -Uri "$ReleaseBase/ru-localization.js" -OutFile $BundlePath -Headers $Headers -UseBasicParsing
    Invoke-WebRequest -Uri "https://github.com/$Repo/archive/refs/tags/$ReleaseTag.zip" -OutFile $ArchivePath -Headers $Headers -UseBasicParsing

    # Parse SHA256SUMS.txt
    $ExpectedHashes = @{}
    foreach ($line in (Get-Content -Path $SumsPath -Encoding UTF8)) {
        $trimmed = $line.Trim()
        if (-not $trimmed) { continue }
        if ($trimmed -match '^([a-fA-F0-9]{64})\s+\*?(.+)$') {
            $ExpectedHashes[$Matches[2].Trim()] = $Matches[1].ToLowerInvariant()
        }
    }
    if ($ExpectedHashes.Count -eq 0) {
        throw "SHA256SUMS.txt is empty or malformed - installation aborted."
    }

    # Extract tagged source archive
    Expand-Archive -Path $ArchivePath -DestinationPath $ExtractDir -Force
    $SourceRoot = (Get-ChildItem -Path $ExtractDir -Directory | Select-Object -First 1).FullName
    if (-not $SourceRoot) {
        throw "Could not locate extracted release directory."
    }

    $DistDir = Join-Path $SourceRoot "dist"
    New-Item -ItemType Directory -Path $DistDir -Force | Out-Null
    Copy-Item -Path $BundlePath -Destination (Join-Path $DistDir "ru-localization.js") -Force

    # 3. Verify SHA-256 checksums BEFORE installing or running any script
    $FilesToVerify = @(
        @{ Key = "ru-localization.js"; Path = (Join-Path $DistDir "ru-localization.js") },
        @{ Key = "patcher.cjs";        Path = (Join-Path $SourceRoot "patcher.cjs") },
        @{ Key = "build.cjs";          Path = (Join-Path $SourceRoot "build.cjs") },
        @{ Key = "launch.cjs";         Path = (Join-Path $SourceRoot "launch.cjs") }
    )
    if ($ExpectedHashes.ContainsKey("update.cjs") -and (Test-Path -LiteralPath (Join-Path $SourceRoot "update.cjs"))) {
        $FilesToVerify += @{ Key = "update.cjs"; Path = (Join-Path $SourceRoot "update.cjs") }
    }

    Write-Info "Verifying SHA-256 checksums against SHA256SUMS.txt..."
    foreach ($item in $FilesToVerify) {
        $key = $item.Key
        $fp  = $item.Path
        if (-not $ExpectedHashes.ContainsKey($key)) {
            throw "Missing checksum for '$key' in SHA256SUMS.txt - installation aborted."
        }
        if (-not (Test-Path -LiteralPath $fp)) {
            throw "Missing file '$key' in release archive."
        }
        $actual = (Get-FileHash -LiteralPath $fp -Algorithm SHA256).Hash.ToLowerInvariant()
        $expected = $ExpectedHashes[$key]
        if ($actual -ne $expected) {
            throw "SHA-256 MISMATCH for '$key'! Expected: $expected, actual: $actual"
        }
        Write-Ok "  SHA-256 OK: $key"
    }

    # 4. Copy verified release files into $InstallDir (preserving user src/custom-dict.json)
    Write-Info "Installing files into $InstallDir..."
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
    $customDictBackup = $null
    $customDictFile = Join-Path $InstallDir "src\custom-dict.json"
    if (Test-Path -LiteralPath $customDictFile) {
        $customDictBackup = [System.IO.File]::ReadAllBytes($customDictFile)
    }
    Get-ChildItem -Path $SourceRoot -Force | ForEach-Object {
        $dest = Join-Path $InstallDir $_.Name
        if ($_.PSIsContainer) {
            if (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest -Recurse -Force }
            Copy-Item -LiteralPath $_.FullName -Destination $dest -Recurse -Force
        } else {
            Copy-Item -LiteralPath $_.FullName -Destination $dest -Force
        }
    }
    if ($null -ne $customDictBackup) {
        [System.IO.File]::WriteAllBytes($customDictFile, $customDictBackup)
    }

    # 5. Install pinned dependencies cleanly (zero postinstall scripts)
    Write-Info "Installing @electron/asar (npm ci --omit=dev --ignore-scripts)..."
    $patchPendingRestart = $false
    Push-Location $InstallDir
    try {
        & npm ci --omit=dev --ignore-scripts --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) {
            throw "npm ci failed with exit code $LASTEXITCODE"
        }

        # 6. Apply patch (automatically closes & relaunches AntiGravity unless -NoRestart or -BuildOnly)
        $patchArgs = @("patcher.cjs")
        if ($BuildOnly) {
            $patchArgs += "--build-only"
        } elseif (-not $NoRestart) {
            $patchArgs += "--restart"
        }
        Write-Info "Applying Russian localization patch..."
        & node @patchArgs
        if ($LASTEXITCODE -eq 2) {
            $patchPendingRestart = $true
        } elseif ($LASTEXITCODE -ne 0) {
            throw "patcher.cjs failed with exit code $LASTEXITCODE"
        }
    } finally {
        Pop-Location
    }

    # 7. Create Desktop shortcut to silent launch.vbs
    if (-not $NoShortcut) {
        try {
            $DesktopDir = [Environment]::GetFolderPath("Desktop")
            $LnkPath    = Join-Path $DesktopDir "AntiGravity (RU).lnk"
            $VbsPath    = Join-Path $InstallDir "launch.vbs"
            $AgExe      = Join-Path $env:LOCALAPPDATA "Programs\Antigravity\Antigravity.exe"

            $wsh = New-Object -ComObject WScript.Shell
            $sc  = $wsh.CreateShortcut($LnkPath)
            $sc.TargetPath       = "wscript.exe"
            $sc.Arguments        = "`"$VbsPath`""
            $sc.WorkingDirectory = $InstallDir
            $sc.Description      = "Launch Google AntiGravity with automatic AntiGravity RU patch check"
            if (Test-Path -LiteralPath $AgExe) {
                $sc.IconLocation = "$AgExe,0"
            }
            $sc.Save()
            Write-Ok "Created Desktop shortcut: $LnkPath"
        } catch {
            Write-Warn "Failed to create Desktop shortcut: $($_.Exception.Message)"
        }
    }

    if ($patchPendingRestart) {
        Write-Warn "Files for AntiGravity RU $ReleaseTag were installed, but app.asar was NOT patched because AntiGravity is still running (check the system tray)."
        Write-Host "  Close AntiGravity completely, then launch via 'AntiGravity (RU)' shortcut or run: cd `"$InstallDir`"; npm run patch"
    } else {
        Write-Ok "AntiGravity RU $ReleaseTag installed and applied successfully!"
    }
    Write-Host "  Install directory: $InstallDir"
    Write-Host "  Smart launch:      npm run launch (auto-checks updates + Desktop shortcut 'AntiGravity (RU)')"
    Write-Host "  Manual update:     cd `"$InstallDir`"; npm run update"
    Write-Host "  Restore original:  cd `"$InstallDir`"; npm run unpatch"
} finally {
    if (Test-Path -LiteralPath $StageDir) {
        Remove-Item -LiteralPath $StageDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
