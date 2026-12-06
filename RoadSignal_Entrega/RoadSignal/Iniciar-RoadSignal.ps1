param(
    [switch]$ConfigurarSolamente,
    [switch]$Detener,
    [switch]$NoAbrir
)

$ErrorActionPreference = 'Stop'
$configuration = Join-Path $PSScriptRoot '.env'

function Nueva-Clave {
    $bytes = New-Object byte[] 24
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $generator.GetBytes($bytes)
        return [Convert]::ToBase64String($bytes).Replace('+', '-').Replace('/', '_')
    } finally {
        $generator.Dispose()
    }
}

if ($ConfigurarSolamente -and $Detener) {
    throw 'Usá una sola opción: configurar o detener.'
}

Push-Location -LiteralPath $PSScriptRoot
try {
    if (!$ConfigurarSolamente) {
        if (!(Get-Command docker -CommandType Application -ErrorAction SilentlyContinue)) {
            if (!$Detener -and (Test-Path -LiteralPath $configuration -PathType Leaf)) {
                $previewLine = Get-Content -LiteralPath $configuration |
                    Where-Object { $_ -match '^ROADSIGNAL_LOCAL_PREVIEW=http://127\.0\.0\.1:\d+/login$' } |
                    Select-Object -First 1
                if ($previewLine) {
                    $preview = $previewLine.Split('=',2)[1]
                    $response = Invoke-WebRequest -Uri $preview -UseBasicParsing -TimeoutSec 4
                    if ($response.StatusCode -eq 200 -and $response.Content.Contains('RoadSignal')) {
                        Write-Host "RoadSignal  $preview"
                        if (!$NoAbrir) { Start-Process $preview }
                        return
                    }
                }
            }
            throw 'Para abrir RoadSignal, instalá o iniciá Docker Desktop con Docker Compose.'
        }
        & docker compose version
        if ($LASTEXITCODE) { throw 'Docker Compose no está disponible.' }
    }

    if ($Detener) {
        if (!(Test-Path -LiteralPath $configuration -PathType Leaf)) { return }
        & docker compose down
        if ($LASTEXITCODE) { throw 'No se pudo detener RoadSignal.' }
        return
    }

    if (!(Test-Path -LiteralPath $configuration -PathType Leaf)) {
        $defaults = @(
            ("DB_PASSWORD=" + (Nueva-Clave))
            'ADMIN_EMAIL=municipal@roadsignal.test'
            ("ADMIN_PASSWORD=" + (Nueva-Clave))
        )
        [System.IO.File]::WriteAllLines($configuration,$defaults)
    }

    $settings = @{}
    foreach ($line in Get-Content -LiteralPath $configuration) {
        if ($line -match '^(DB_PASSWORD|ADMIN_EMAIL|ADMIN_PASSWORD)=(.*)$') {
            $settings[$Matches[1]] = $Matches[2].Trim()
        }
    }
    foreach ($name in @('DB_PASSWORD','ADMIN_EMAIL','ADMIN_PASSWORD')) {
        if (!$settings[$name]) { throw "Completá $name en .env." }
    }
    if ($ConfigurarSolamente) { return }

    & docker compose up --build -d
    if ($LASTEXITCODE) { throw 'No se pudo construir o iniciar RoadSignal. Revisá la salida de Docker Compose.' }

    $address = 'http://127.0.0.1:8080/login'
    $ready = $false
    for ($attempt = 0; $attempt -lt 25; $attempt++) {
        try {
            $response = Invoke-WebRequest -Uri $address -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -eq 200) {
                $ready = $true
                break
            }
        } catch { Start-Sleep -Seconds 2 }
    }
    if (!$ready) {
        throw 'RoadSignal aún no responde. Consultá docker compose logs app en esta carpeta.'
    }

    Write-Host "RoadSignal  $address"
    Write-Host 'Mailpit     http://127.0.0.1:8025'
    Write-Host "Correo municipal     $($settings.ADMIN_EMAIL)"
    Write-Host "Contraseña municipal $($settings.ADMIN_PASSWORD)"
    if (!$NoAbrir) { Start-Process $address }
} finally {
    Pop-Location
}
