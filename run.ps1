$ErrorActionPreference = "Stop"

Set-Location $PSScriptRoot

$HostAddress = if ($env:APP_HOST) { $env:APP_HOST } else { "127.0.0.1" }
$Port = if ($env:PORT) { [int]$env:PORT } elseif ($env:APP_PORT) { [int]$env:APP_PORT } else { 7860 }
$DisplayHost = if ($HostAddress -eq "0.0.0.0") { "127.0.0.1" } else { $HostAddress }
$Url = "http://${DisplayHost}:${Port}"

if (-not (Test-Path -LiteralPath ".env")) {
    Copy-Item -LiteralPath ".env.example" -Destination ".env"
    Write-Host ".env yaratildi. OPENAI_API_KEY ni .env ichida almashtiring." -ForegroundColor Yellow
}

$Existing = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($Existing) {
    Write-Host "Server allaqachon ishlab turibdi: $Url" -ForegroundColor Green
    Write-Host "Brauzerda shu URL ni oching."
    exit 0
}

if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
    Write-Host "uv topilmadi. Avval uv o'rnating:" -ForegroundColor Red
    Write-Host 'powershell -ExecutionPolicy Bypass -c "irm https://astral.sh/uv/install.ps1 | iex"'
    exit 1
}

Write-Host "Interview Assistant ishga tushmoqda..." -ForegroundColor Cyan
Write-Host "URL: $Url" -ForegroundColor Green

uv run --python 3.11 --with-requirements requirements.txt uvicorn main:app --host $HostAddress --port $Port
