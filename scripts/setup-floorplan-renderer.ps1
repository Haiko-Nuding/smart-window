$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'data/homeassistant/custom_components/floorplan_3d'
$manifest = Get-Content (Join-Path $source 'manifest.json') -Raw | ConvertFrom-Json
if ($manifest.version -ne '0.13.0') { throw 'Expected Floorplan 3D v0.13.0. Review compatibility before upgrading.' }
$bundle = Join-Path $source 'frontend/floorplan-3d.js'
$hash = (Get-FileHash $bundle -Algorithm SHA256).Hash
if ($hash -ne '7E2B05DBF548172F2731C5B626B4FDC6DFA0FFDCf8018B8B5D262AFCA542F674') { throw 'Renderer differs from the reviewed v0.13.0 bundle.' }
$target = Join-Path $root 'frontend/public/vendor/floorplan-3d'
New-Item -ItemType Directory -Force -Path $target | Out-Null
Copy-Item -LiteralPath $bundle -Destination (Join-Path $target 'floorplan-3d.js') -Force
Write-Host 'Floorplan 3D v0.13.0 renderer copied locally; no private floorplan copied.'
