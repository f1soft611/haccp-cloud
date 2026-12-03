# Deploy the haccp-cloud WAR through the Tomcat Manager text API.
# Only the haccp-cloud context is reloaded; Tomcat itself and the other apps keep running.
# Spec: docs/superpowers/specs/2026-11-30-backend-deploy-script.md
#
# - Refuses a WAR that was not built with -Pprod (spring.profiles.active must be prod).
# - Copies the current version to <BackupRoot>\<app>_yyyyMMdd_HHmmss\<app>.war before deploying.
# - Redeploys that backup when the Manager answers FAIL or the app does not answer within -TimeoutSec.
#
# Manager account (role manager-script): env TOMCAT_DEPLOY_USER / TOMCAT_DEPLOY_PASSWORD, otherwise asked.
#
# Usage (on the Tomcat server):
#   .\deploy-backend.ps1 -WarPath C:\haccp-cloud\upload\haccp-cloud.war
#
# Manual rollback to an older version: pass a WAR from a backup folder as -WarPath.
param(
    [Parameter(Mandatory = $true)][string]$WarPath,
    [string]$TomcatHome = "C:\Program Files\Apache Software Foundation\Tomcat 9.0",
    [string]$AppPath = "/haccp-cloud",
    # 127.0.0.1, not localhost: localhost goes over IPv6 and the Manager's RemoteAddrValve answers 403
    [string]$ManagerUrl = "http://127.0.0.1/manager/text",
    [string]$HealthUrl = "http://127.0.0.1/haccp-cloud/",
    [string]$BackupRoot = "C:\haccp-cloud\deploy-backup",
    [int]$TimeoutSec = 60,
    [int]$KeepBackups = 5
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # PS 5.1 Invoke-WebRequest progress bar is very slow
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$startedAt = Get-Date

$appName   = $AppPath.TrimStart('/')
$webapps   = Join-Path $TomcatHome 'webapps'
$appDir    = Join-Path $webapps $appName
$appWar    = Join-Path $webapps "$appName.war"
$logsDir   = Join-Path $TomcatHome 'logs'
$backupDir = Join-Path $BackupRoot ("{0}_{1}" -f $appName, (Get-Date -Format 'yyyyMMdd_HHmmss'))
$backupWar = Join-Path $backupDir "$appName.war"
$hasBackup = $false

# Prints a numbered step line
function Write-Step([int]$No, [string]$Message) {
    Write-Host ("[{0}/5] {1}" -f $No, $Message)
}

# Prints an error and stops with exit code 1
function Stop-Deploy([string]$Message) {
    Write-Host $Message -ForegroundColor Red
    exit 1
}

# Reads spring.profiles.active from WEB-INF/classes/application.properties inside the WAR ($null if missing)
function Get-WarProfile([string]$Path) {
    $zip = [System.IO.Compression.ZipFile]::OpenRead($Path)
    try {
        $entry = $zip.GetEntry('WEB-INF/classes/application.properties')
        if ($null -eq $entry) { return $null }
        $reader = New-Object System.IO.StreamReader($entry.Open())
        try { $text = $reader.ReadToEnd() } finally { $reader.Dispose() }
    } finally {
        $zip.Dispose()
    }
    $m = [regex]::Match($text, '(?m)^\s*spring\.profiles\.active\s*=\s*(\S+)')
    if ($m.Success) { return $m.Groups[1].Value }
    return $null
}

# Builds the Basic auth header for the Manager (env vars first, otherwise asks)
function Get-ManagerAuthHeader {
    if ($env:TOMCAT_DEPLOY_USER -and $env:TOMCAT_DEPLOY_PASSWORD) {
        $user = $env:TOMCAT_DEPLOY_USER
        $pass = $env:TOMCAT_DEPLOY_PASSWORD
    } else {
        $cred = Get-Credential -UserName 'deployer' -Message 'Tomcat manager-script account'
        if ($null -eq $cred) { Stop-Deploy 'No Manager credential given.' }
        $user = $cred.UserName
        $pass = $cred.GetNetworkCredential().Password
    }
    $token = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("${user}:${pass}"))
    return @{ Authorization = "Basic $token" }
}

# Calls a Manager text command with GET and returns the response text (throws on 401/403 and network errors)
function Invoke-Manager([string]$Command) {
    $r = Invoke-WebRequest -Uri "$ManagerUrl/$Command" -Headers $auth -UseBasicParsing -TimeoutSec 30
    return "$($r.Content)".Trim()
}

# Uploads a WAR to AppPath through the Manager (update=true undeploys the running version first).
# Returns the response text; it starts with OK or FAIL, an exception becomes "ERROR ...".
function Invoke-ManagerDeploy([string]$War) {
    try {
        # Auth header is sent up front so the WAR is not uploaded twice (once for the 401 challenge)
        $r = Invoke-WebRequest -Uri "$ManagerUrl/deploy?path=$AppPath&update=true" -Method Put -InFile $War `
            -ContentType 'application/octet-stream' -Headers $auth -UseBasicParsing -TimeoutSec 600
        return "$($r.Content)".Trim()
    } catch {
        return "ERROR $($_.Exception.Message)"
    }
}

# Packs an exploded app folder into a WAR with '/' entry names (Tomcat cannot read '\' names)
function New-WarFromFolder([string]$Folder, [string]$Target) {
    $base = (Resolve-Path -LiteralPath $Folder).Path.TrimEnd('\') + '\'
    $zip = [System.IO.Compression.ZipFile]::Open($Target, 'Create')
    try {
        Get-ChildItem -LiteralPath $Folder -Recurse -File | ForEach-Object {
            $name = $_.FullName.Substring($base.Length).Replace('\', '/')
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $name) | Out-Null
        }
    } finally {
        $zip.Dispose()
    }
}

# True when the app answers with a status that is not 404 and below 500 (401/403 mean the app is up behind JWT)
function Test-AppUp {
    try {
        $code = [int](Invoke-WebRequest -Uri $HealthUrl -UseBasicParsing -TimeoutSec 10).StatusCode
    } catch {
        $resp = $_.Exception.Response
        if ($null -eq $resp) { return $false }   # connection refused, timeout
        $code = [int]$resp.StatusCode
    }
    return ($code -ne 404 -and $code -lt 500)
}

# Redeploys the backup taken in this run, then stops with exit code 1
function Stop-WithRollback([string]$Reason) {
    Write-Host $Reason -ForegroundColor Red
    if ($hasBackup) {
        Write-Host "Rolling back to $backupWar" -ForegroundColor Yellow
        Write-Host "  -> $(Invoke-ManagerDeploy $backupWar)"
    } else {
        Write-Host 'No backup (first deploy), nothing to roll back.' -ForegroundColor Yellow
    }
    Stop-Deploy "Deploy FAILED. Logs: $logsDir"
}

# ---- [1/5] Preflight: nothing is touched until every check passes ----
Write-Step 1 'Preflight checks'

if (-not (Test-Path -LiteralPath $WarPath -PathType Leaf)) {
    Stop-Deploy "WAR not found: $WarPath"
}
$war = (Resolve-Path -LiteralPath $WarPath).Path   # .NET needs a full path

$warProfile = Get-WarProfile $war
if ($warProfile -ne 'prod') {
    Stop-Deploy "WAR profile is '$warProfile', not 'prod'. Rebuild with: mvn clean package -Pprod"
}

$auth = Get-ManagerAuthHeader
try {
    $list = Invoke-Manager 'list'
} catch {
    $resp = $_.Exception.Response
    $code = if ($resp) { [int]$resp.StatusCode } else { 0 }
    if ($code -eq 401) { Stop-Deploy 'Manager login failed (401): check user and password.' }
    if ($code -eq 403) { Stop-Deploy "Manager access denied (403): the user needs role manager-script, and the URL must use 127.0.0.1 ($ManagerUrl)." }
    Stop-Deploy "Cannot reach the Manager at $ManagerUrl : $($_.Exception.Message)"
}
if (-not $list.StartsWith('OK')) {
    Stop-Deploy "Manager list failed: $list"
}

# ---- [2/5] Backup current version (copy only, the app keeps running) ----
Write-Step 2 'Backing up current version'
if (Test-Path -LiteralPath $appWar) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    Copy-Item -LiteralPath $appWar -Destination $backupWar
    $hasBackup = $true
} elseif (Test-Path -LiteralPath $appDir) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    New-WarFromFolder $appDir $backupWar
    $hasBackup = $true
}
if ($hasBackup) {
    Write-Host "  -> $backupWar"
} else {
    Write-Host '  -> nothing deployed yet, skipped'
}

# ---- [3/5] Deploy through the Manager (only this context is reloaded) ----
Write-Step 3 "Deploying to $AppPath"
$result = Invoke-ManagerDeploy $war
Write-Host "  -> $result"
if (-not $result.StartsWith('OK')) {
    Stop-WithRollback 'Manager did not deploy the new WAR.'
}

# ---- [4/5] Wait for the app ----
Write-Step 4 "Waiting for $HealthUrl (max $TimeoutSec s)"
$deadline = (Get-Date).AddSeconds($TimeoutSec)
$up = $false
while ((Get-Date) -lt $deadline) {
    if (Test-AppUp) { $up = $true; break }
    Start-Sleep -Seconds 5
}
if (-not $up) {
    Stop-WithRollback "App did not answer within $TimeoutSec s."
}

# ---- [5/5] Keep only the newest backups ----
Write-Step 5 "Keeping newest $KeepBackups backups"
if (Test-Path -LiteralPath $BackupRoot) {
    Get-ChildItem -LiteralPath $BackupRoot -Directory -Filter "$($appName)_*" |
        Sort-Object Name -Descending |
        Select-Object -Skip $KeepBackups |
        Remove-Item -Recurse -Force
}

$sizeMb = [math]::Round((Get-Item -LiteralPath $war).Length / 1MB, 1)
$elapsed = [int]((Get-Date) - $startedAt).TotalSeconds
Write-Host "Deploy OK: $sizeMb MB WAR, $elapsed s" -ForegroundColor Green