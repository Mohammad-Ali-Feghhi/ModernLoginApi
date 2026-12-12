# Start the application locally with credentials from .env (Windows PowerShell)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

if (-not (Test-Path '.env')) {
    Write-Host 'No .env file found. Copy .env.example to .env and fill in DB_PASSWORD.'
    exit 1
}

Get-Content '.env' | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith('#') -and $line.Contains('=')) {
        $name, $value = $line.Split('=', 2)
        [Environment]::SetEnvironmentVariable($name.Trim(), $value.Trim(), 'Process')
    }
}

if (-not $env:DB_PASSWORD) {
    Write-Host 'DB_PASSWORD is empty. Set it in .env.'
    exit 1
}

$repo = Join-Path (Get-Location) '.m2repo'
Write-Host "Building with local Maven repository: $repo"
& .\mvnw.cmd -q "-Dmaven.repo.local=$repo" -DskipTests package

$port = if ($env:SERVER_PORT) { $env:SERVER_PORT } else { '8080' }
Write-Host "Starting on http://localhost:$port"
java -jar target/login-test-1.0.0.jar
