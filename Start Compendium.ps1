$ErrorActionPreference = 'Stop'
$compendiumRoot = $PSScriptRoot
$nodeCommand = (Get-Command node -ErrorAction Stop).Source
$previewUrl = 'http://127.0.0.1:47930'
try { $response = Invoke-WebRequest -Uri $previewUrl -TimeoutSec 2 -UseBasicParsing; $ready = $response.Content -like '*The Compendium*' } catch { $ready = $false }
if (-not $ready) {
  $env:TEMP = Join-Path $compendiumRoot 'checks'
  $env:TMP = $env:TEMP
  New-Item -ItemType Directory -Path $env:TEMP -Force | Out-Null
  Start-Process -FilePath $nodeCommand -ArgumentList 'scripts/serve.mjs' -WorkingDirectory $compendiumRoot -WindowStyle Hidden
  for ($attempt=0; $attempt -lt 25; $attempt++) { try { $response=Invoke-WebRequest -Uri $previewUrl -TimeoutSec 1 -UseBasicParsing; if ($response.Content -like '*The Compendium*') { $ready=$true;break } } catch {}; Start-Sleep -Milliseconds 200 }
}
if (-not $ready) { throw 'The preview could not start on port 47930. Check whether another app is using that port.' }
Start-Process $previewUrl
