param([Parameter(Mandatory=$true)][string]$ExecutablePath)
$ErrorActionPreference = 'Stop'

# Only release this project's binary when an old launch has no window or parent.
# A visible or still-starting app must be closed normally to preserve its work.
$expected = [IO.Path]::GetFullPath($ExecutablePath)
try {
    $candidates = @(Get-CimInstance Win32_Process -Filter "Name='mana.exe'")
    foreach ($candidate in $candidates) {
        if (-not $candidate.ExecutablePath -or $candidate.ExecutablePath -ine $expected) { continue }
        $process = Get-Process -Id $candidate.ProcessId -ErrorAction SilentlyContinue
        if (-not $process) { continue }
        $parent = Get-CimInstance Win32_Process -Filter "ProcessId=$($candidate.ParentProcessId)"
        if ($process.MainWindowHandle -ne 0 -or $parent) {
            Write-Host 'Mana is already running. Close its window and the old launcher before starting again.'
            exit 1
        }
        # Recheck the executable immediately before stopping this exact process.
        if ($process.Path -ine $expected) { throw 'The old Mana process could not be verified.' }
        Write-Host 'Closing a leftover Mana process from an earlier launch...'
        Stop-Process -InputObject $process -Force
        if (-not $process.WaitForExit(5000)) { throw 'The old Mana process has not exited yet.' }
    }
    exit 0
} catch {
    Write-Host "Could not check the old Mana launch: $($_.Exception.Message)"
    Write-Host 'Close any old Mana processes in Task Manager, then try again.'
    exit 1
}
