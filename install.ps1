<#
.SYNOPSIS
    Безопасный установщик AntiGravity RU для Windows с проверкой SHA256SUMS.txt из GitHub Releases.

.EXAMPLE
    irm https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.ps1 | iex

.EXAMPLE
    .\install.ps1 -Tag v1.2.0 -InstallDir "$env:USERPROFILE\.antigravity-ru"
#>

[CmdletBinding()]
param(
    [string]$Tag = "latest",
    [string]$InstallDir = (Join-Path $env:USERPROFILE ".antigravity-ru"),
    [switch]$NoShortcut,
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
    throw "Требуется Node.js 18+ и npm. Установите с https://nodejs.org/ и повторите попытку."
}
$nodeVerRaw = (& node -v).Trim()
if ($nodeVerRaw -match '^v(\d+)\.') {
    if ([int]$Matches[1] -lt 18) {
        throw "Найден Node.js $nodeVerRaw, но требуется Node.js 18 или выше."
    }
}

# 2. Resolve exact immutable Release tag (never pulls mutable main branch)
if ($Tag -eq "latest" -or [string]::IsNullOrWhiteSpace($Tag)) {
    Write-Info "Определяю последний релиз $Repo..."
    $releaseMeta = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases/latest" -Headers $Headers
    $ReleaseTag = [string]$releaseMeta.tag_name
} else {
    $ReleaseTag = $Tag.Trim()
}

if ($ReleaseTag -notmatch '^v\d+\.\d+\.\d+([.-][0-9A-Za-z.-]+)?$') {
    throw "Некорректный формат тега релиза: '$ReleaseTag'"
}
Write-Info "Выбран релиз: $ReleaseTag"

$StageDir = Join-Path $env:TEMP ("antigravity-ru-install-" + $PID + "-" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds())
New-Item -ItemType Directory -Path $StageDir -Force | Out-Null

try {
    $ReleaseBase = "https://github.com/$Repo/releases/download/$ReleaseTag"
    $SumsPath    = Join-Path $StageDir "SHA256SUMS.txt"
    $BundlePath  = Join-Path $StageDir "ru-localization.js"
    $ArchivePath = Join-Path $StageDir "source.zip"
    $ExtractDir  = Join-Path $StageDir "extracted"

    Write-Info "Скачиваю SHA256SUMS.txt и артефакты релиза $ReleaseTag..."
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
        throw "SHA256SUMS.txt пуст или повреждён — установка прервана."
    }

    # Extract tagged source archive
    Expand-Archive -Path $ArchivePath -DestinationPath $ExtractDir -Force
    $SourceRoot = (Get-ChildItem -Path $ExtractDir -Directory | Select-Object -First 1).FullName
    if (-not $SourceRoot) {
        throw "Не удалось найти распакованную папку релиза."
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

    Write-Info "Проверяю контрольные суммы SHA-256 по SHA256SUMS.txt..."
    foreach ($item in $FilesToVerify) {
        $key = $item.Key
        $fp  = $item.Path
        if (-not $ExpectedHashes.ContainsKey($key)) {
            throw "В SHA256SUMS.txt отсутствует контрольная сумма для '$key' — установка прервана."
        }
        if (-not (Test-Path -LiteralPath $fp)) {
            throw "Отсутствует файл '$key' в архиве релиза."
        }
        $actual = (Get-FileHash -LiteralPath $fp -Algorithm SHA256).Hash.ToLowerInvariant()
        $expected = $ExpectedHashes[$key]
        if ($actual -ne $expected) {
            throw "ОШИБКА ЦЕЛОСТНОСТИ SHA-256 для '$key'! Ожидалось: $expected, получено: $actual"
        }
        Write-Ok "  SHA-256 OK: $key"
    }

    # 4. Copy verified release files into $InstallDir (preserve existing node_modules if lockfile matches)
    Write-Info "Устанавливаю файлы в $InstallDir..."
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
    Get-ChildItem -Path $SourceRoot -Force | ForEach-Object {
        $dest = Join-Path $InstallDir $_.Name
        if ($_.PSIsContainer) {
            if (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest -Recurse -Force }
            Copy-Item -LiteralPath $_.FullName -Destination $dest -Recurse -Force
        } else {
            Copy-Item -LiteralPath $_.FullName -Destination $dest -Force
        }
    }

    # 5. Install pinned dependencies cleanly (zero postinstall scripts)
    Write-Info "Устанавливаю зависимость @electron/asar (npm ci --omit=dev --ignore-scripts)..."
    Push-Location $InstallDir
    try {
        & npm ci --omit=dev --ignore-scripts --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) {
            throw "npm ci завершился с кодом $LASTEXITCODE"
        }

        # 6. Apply patch
        $patchArgs = @("patcher.cjs")
        if ($BuildOnly) { $patchArgs += "--build-only" }
        Write-Info "Применяю русификацию..."
        & node @patchArgs
        if ($LASTEXITCODE -ne 0) {
            throw "patcher.cjs завершился с кодом $LASTEXITCODE"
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
            $sc.Description      = "Запуск Google AntiGravity с автопроверкой русификатора AntiGravity RU"
            if (Test-Path -LiteralPath $AgExe) {
                $sc.IconLocation = "$AgExe,0"
            }
            $sc.Save()
            Write-Ok "Создан ярлык на рабочем столе: $LnkPath"
        } catch {
            Write-Warn "Не удалось создать ярлык на рабочем столе: $($_.Exception.Message)"
        }
    }

    Write-Ok "Установка AntiGravity RU $ReleaseTag завершена!"
    Write-Host "  Папка установки: $InstallDir"
    Write-Host "  Запуск с автообновлением патча: npm run launch (или ярлык 'AntiGravity (RU)' на рабочем столе)"
    Write-Host "  Откат к оригиналу: cd `"$InstallDir`" && npm run unpatch"
} finally {
    if (Test-Path -LiteralPath $StageDir) {
        Remove-Item -LiteralPath $StageDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
