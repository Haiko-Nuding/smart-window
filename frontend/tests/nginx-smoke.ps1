param([string]$Base = 'http://localhost:18080')
$ErrorActionPreference = 'Stop'
function Check($path, $expectedType) {
    $r = Invoke-WebRequest -UseBasicParsing -Uri "$Base$path"
    if ($r.StatusCode -ne 200 -or $r.Headers['Content-Type'] -notmatch $expectedType) { throw "Unexpected response: $path" }
    if ($r.Headers['Cache-Control'] -notmatch 'no-store') { throw "Missing no-store: $path" }
    Write-Host "OK $path"
}
Check '/' 'text/html'
Check '/manifest.webmanifest' 'json|manifest'
Check '/sw.js' 'javascript'
Check '/vendor/floorplan-3d/floorplan-3d.js' 'javascript'
Check '/pwa/offline.html' 'text/html'
Check '/api/v1/health' 'json'
Check '/api/v1/auth/me' 'json'
Check '/api/v1/status' 'json'
Check '/api/v1/floorplan' 'json'
Check '/api/v1/monitoring?include_alerts=true' 'json'
foreach ($path in @('/docs','/missing.js','/api/not-a-real-route')) {
    try { $null = Invoke-WebRequest -UseBasicParsing -Uri "$Base$path"; throw "Expected 404: $path" }
    catch { if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 404) { Write-Host "OK 404 $path" } else { throw } }
}
