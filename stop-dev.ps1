# Stops every process of this project (json-server, Nest, ng serve)
# and frees ports 3000/3001/4200.
# Usage: npm run dev:stop

$ErrorActionPreference = 'SilentlyContinue'
$root = (Resolve-Path (Split-Path -Parent $MyInvocation.MyCommand.Path)).Path

# Never kill this script or its own parents.
$protected = @()
$current = $PID
while ($current -and $current -ne 0) {
    $protected += $current
    $current = (Get-CimInstance Win32_Process -Filter "ProcessId=$current").ParentProcessId
}

$targets = Get-CimInstance Win32_Process | Where-Object {
    $_.CommandLine -and
    $_.CommandLine.Contains($root) -and
    $_.Name -in @('node.exe', 'esbuild.exe', 'cmd.exe') -and
    $protected -notcontains $_.ProcessId
}

# Also stop whatever listens on project ports, even without the path in cmdline.
$portOwners = foreach ($port in 3000, 3001, 4200) {
    Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
}

foreach ($owner in $portOwners) {
    $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$($owner.OwningProcess)"
    if ($proc -and $protected -notcontains $proc.ProcessId) {
        $targets += $proc
    }
}

$targets = $targets | Sort-Object ProcessId -Unique

if (-not $targets) {
    Write-Output 'Nothing to stop: project processes are not running.'
} else {
    foreach ($target in $targets) {
        taskkill /PID $target.ProcessId /T /F 2>$null | Out-Null
        Write-Output "Stopped $($target.Name) pid=$($target.ProcessId)"
    }
}

Start-Sleep -Seconds 1

foreach ($port in 3000, 3001, 4200) {
    $busy = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($busy) {
        Write-Output "Port $port is still busy."
    } else {
        Write-Output "Port $port is free."
    }
}
