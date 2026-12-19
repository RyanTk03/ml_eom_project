[CmdletBinding()]
param([switch]$VerifyOnly)

$ErrorActionPreference = 'Stop'
function Invoke-Checked {
    param([string]$Program, [string[]]$Arguments)
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Program failed (exit $LASTEXITCODE)." }
}

Push-Location $PSScriptRoot
try {
    if (-not $VerifyOnly) {
        Invoke-Checked 'docker' @('info', '--format', '{{.ServerVersion}}')
        $a = Test-Path -LiteralPath '.\projects\demo-a' -PathType Container
        $b = Test-Path -LiteralPath '.\projects\demo-b' -PathType Container
        if ($a -xor $b) { throw 'Incomplete existing export. Use a fresh extracted P12 folder; nothing was overwritten.' }
        if (-not $a) { Invoke-Checked 'python' @('-B', 'export_projects.py') }
        Invoke-Checked 'docker' @('compose', 'config', '--quiet')
        Invoke-Checked 'docker' @('compose', 'up', '-d', '--build')
        $ready = $false
        for ($i = 0; $i -lt 45; $i++) {
            try {
                $r = Invoke-WebRequest 'http://127.0.0.1:15000/health' -UseBasicParsing -TimeoutSec 2
                if ($r.StatusCode -eq 200) { $ready = $true; break }
            } catch { Start-Sleep -Seconds 2 }
        }
        if (-not $ready) { throw 'MLflow did not become ready. Check docker compose logs mlflow.' }
        Invoke-Checked 'docker' @('compose', 'run', '--rm', '--build', 'track-a')
        Invoke-Checked 'docker' @('compose', 'run', '--rm', '--build', 'track-b')
    }
    Invoke-Checked 'python' @('-B', 'monitoring/smoke.py')
    Write-Output 'Grafana: http://localhost:13001/d/p12-two-projects'
    Write-Output 'MLflow:  http://localhost:15000'
} finally {
    Pop-Location
}
