# Windows PowerShell 5.1. Keep this file ASCII so it runs with any Windows ANSI code page.
# Run from the project root. The desktop smoke program must be compiled as a console EXE.
param([ValidateRange(30, 900)][int] $TimeoutSeconds = 180, [switch] $AllowExistingHttp)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2.0

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$build = Join-Path $root 'apps\desktop-native\build.cmd'
$binary = Join-Path $root '.runtime\native\NativeSmoke.exe'
$evidence = Join-Path $root ('.runtime\native-tests\' + [guid]::NewGuid().ToString('N'))
$stdout = Join-Path $evidence 'stdout.log'
$stderr = Join-Path $evidence 'stderr.log'
$report = Join-Path $evidence 'verification.log'
$httpPorts = @(3000, 8000, 13070, 18070)
$network = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties()
$violations = New-Object 'System.Collections.Generic.HashSet[string]'
$descendants = @{}
$mongoPids = @{}
$existingPorts = @()
$samples = 0
$sawMongo = $false

function Write-Verification([string]$Message) {
    Write-Host $Message
    Add-Content -LiteralPath $report -Encoding UTF8 -Value ("{0:o} {1}" -f [DateTime]::UtcNow, $Message)
}

function Get-TestPort {
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    try {
        $listener.Start()
        $portNumber = $listener.LocalEndpoint.Port
        if ($httpPorts -contains $portNumber -or $portNumber -eq 27183) {
            throw 'Unexpected port selected for the test database. Run the check again.'
        }
        return $portNumber
    } finally {
        $listener.Stop()
    }
}

# Some Windows network providers omit loopback-only listeners from IPGlobalProperties.
# Probe the configured ports too, without sending an HTTP request or binding any service.
function Test-LoopbackPort([int]$Port) {
    $client = [Net.Sockets.TcpClient]::new()
    try {
        $attempt = $client.BeginConnect([Net.IPAddress]::Loopback, $Port, $null, $null)
        if (!$attempt.AsyncWaitHandle.WaitOne(35)) {return $false}
        try { $client.EndConnect($attempt); return $client.Connected }
        catch [Net.Sockets.SocketException] {return $false}
    } finally { $client.Dispose() }
}
function Test-Listeners {
    $ports = @($network.GetActiveTcpListeners() | ForEach-Object { $_.Port })
    foreach ($port in $httpPorts) {
        if ($existingPorts -contains $port) {continue}
        if (($ports -contains $port -or (Test-LoopbackPort $port)) -and $violations.Add("Listener on port $port")) {
            Write-Verification "FAIL port $port has a TCP listener."
        }
    }
    if ($ports -contains $mongoPort -or (Test-LoopbackPort $mongoPort)) {
        if (!$script:sawMongo) {Write-Verification "Private MongoDB port $mongoPort is reachable."}
        $script:sawMongo = $true
        return $true
    }
    return $false
}

function Read-ProcessTree {
    # Windows reuses PIDs. An unrelated process can still name a dead parent
    # whose PID has just been given to a worker. Match lifetimes as well.
    $snapshot = @(Get-CimInstance -ClassName Win32_Process -Property Name, ProcessId, ParentProcessId, CreationDate)
    foreach ($row in $snapshot) {
        $key = [int]$row.ProcessId
        if ($descendants.ContainsKey($key) -and $row.CreationDate -and
            $row.CreationDate -ne $descendants[$key]) {
            $descendants.Remove($key)
        }
    }
    do {
        $found = $false
        foreach ($row in $snapshot) {
            $childId = [int]$row.ProcessId
            $parentId = [int]$row.ParentProcessId
            if ($descendants.ContainsKey($childId) -or !$descendants.ContainsKey($parentId)) { continue }
            if (!$row.CreationDate -or $row.CreationDate -lt $descendants[$parentId]) { continue }
            $found = $true
            $descendants[$childId] = $row.CreationDate
            Write-Verification "Observed $($row.Name) PID $childId, parent $parentId."
            if ($row.Name -eq 'mongod.exe') { $mongoPids[$childId] = $true }
            if ($row.Name -match '^(chrome|chromium|msedge|msedgewebview2|webview2|node|uvicorn|firefox)\.exe$') {
                [void]$violations.Add("Unexpected child process $($row.Name) PID $childId")
            }
            if ($row.Name -match '^py(thon[\d.w-]*)?\.exe$') {
                $worker = Get-CimInstance -ClassName Win32_Process -Filter "ProcessId = $childId" -Property CommandLine, CreationDate
                if ($worker -and $worker.CreationDate -eq $row.CreationDate -and
                    $worker.CommandLine -match '(?i)\buvicorn\b|scheduler-ai[\\/]run\.py') {
                    [void]$violations.Add("Unexpected Python HTTP server PID $childId")
                }
            }
        }
    } while ($found)
    $script:samples++
}

function Show-SmokeLogs {
    foreach ($log in @($stdout, $stderr)) {
        if (Test-Path -LiteralPath $log -PathType Leaf) {
            Get-Content -LiteralPath $log -Encoding UTF8 | ForEach-Object { Write-Host $_ }
        }
    }
}

$saved = @{}
foreach ($name in @('MONGODB_URI', 'EXAM_DATA', 'EXAM_SMOKE_DIR', 'MONGO_PORT')) {
    $saved[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
Push-Location -LiteralPath $root
try {
    [void][IO.Directory]::CreateDirectory($evidence)
    Write-Verification "Evidence: $evidence"
    $mongoPort = Get-TestPort
    $env:MONGODB_URI = $null
    $env:EXAM_DATA = $evidence
    $env:EXAM_SMOKE_DIR = $evidence
    $env:MONGO_PORT = [string]$mongoPort
    Write-Verification "Private MongoDB port $mongoPort. Checking HTTP ports $($httpPorts -join ', ')."
    if ($AllowExistingHttp) {
        $existingPorts = @($httpPorts | Where-Object { Test-LoopbackPort $_ })
        Write-Verification "External listeners present before test (excluded from port assertions): $($existingPorts -join ', ')."
    }
    [void](Test-Listeners)
    if ($violations.Count) { throw 'Stop the HTTP services before running this smoke test.' }
    # Fail before launch if Windows will not let this user inspect process ancestry.
    $self = Get-CimInstance -ClassName Win32_Process -Filter "ProcessId = $PID" -Property ProcessId
    if (!$self) { throw 'Cannot monitor process ancestry with Win32_Process.' }
    & $build test
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $binary -PathType Leaf)) {
        throw "NativeSmoke build failed (code $LASTEXITCODE)."
    }
    if ((Test-Listeners) -or $violations.Count) { throw 'A required port became busy during compilation.' }
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $smoke = Start-Process -FilePath $binary -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    # Windows PowerShell 5 needs a retained handle to query ExitCode after the process exits.
    [void]$smoke.Handle
    $rootProcess = Get-CimInstance -ClassName Win32_Process -Filter "ProcessId = $($smoke.Id)" -Property CreationDate
    if (!$rootProcess -or !$rootProcess.CreationDate) { throw 'Cannot identify the native smoke process' }
    $descendants[[int]$smoke.Id] = $rootProcess.CreationDate
    Write-Verification "Started NativeSmoke.exe PID $($smoke.Id)."
    do {
        [void](Test-Listeners)
        Read-ProcessTree
        [void](Test-Listeners)
        if ($timer.Elapsed.TotalSeconds -gt $TimeoutSeconds -and !$smoke.HasExited) {
            throw "Timeout. NativeSmoke.exe PID $($smoke.Id) was left running. See $evidence"
        }
    } while (!$smoke.WaitForExit(70))
    $smoke.WaitForExit()
    $exitCode = $smoke.ExitCode
    Show-SmokeLogs
    if ($null -eq $exitCode -or $exitCode -ne 0) {
        [void]$violations.Add("NativeSmoke exit code '$exitCode' (expected 0)")
    }
    if (!$sawMongo -or !$mongoPids.Count) {
        [void]$violations.Add('No private mongod child and listener observed during test')
    }
    # Allow MongoDB to finish flushing after it closes the listener. Never terminate processes.
    $grace = [Diagnostics.Stopwatch]::StartNew()
    do {
        $mongoOpen = Test-Listeners
        $live = @(Get-Process -Name mongod -ErrorAction SilentlyContinue | Where-Object { $mongoPids.ContainsKey($_.Id) })
        if (!$mongoOpen -and !$live.Count) { break }
        Start-Sleep -Milliseconds 150
    } while ($grace.Elapsed.TotalSeconds -lt 12)
    if ($mongoOpen -or $live.Count) { [void]$violations.Add('Test MongoDB did not stop cleanly') }
    Read-ProcessTree
    [void](Test-Listeners)
    Write-Verification ("NativeSmoke exit '{0}', {1} process snapshots in {2:N1}s. TCP listeners sampled before, during and after run." -f $exitCode, $samples, $timer.Elapsed.TotalSeconds)
    if ($violations.Count) { throw ($violations -join ' / ') }
    if ($env:EXAM_SMOKE_INPUT) {
        $python = if ($env:PYTHON) { $env:PYTHON }
                  elseif (Test-Path -LiteralPath '.venv\Scripts\python.exe') { '.\.venv\Scripts\python.exe' }
                  else { 'python.exe' }
        & $python -X utf8 -B tests/desktop-native/check_exports.py $evidence | ForEach-Object { Write-Verification $_ }
        if ($LASTEXITCODE -ne 0) { throw 'Export reconciliation failed' }
    }
    Write-Verification 'PASS native flow, no new HTTP ports or browser/server children observed, private MongoDB stopped.'
} catch {
    Write-Verification ("FAIL " + $_.Exception.Message)
    throw
} finally {
    foreach ($name in $saved.Keys) {
        [Environment]::SetEnvironmentVariable($name, $saved[$name], 'Process')
    }
    Pop-Location
    Write-Host "Evidence: $evidence"
}
