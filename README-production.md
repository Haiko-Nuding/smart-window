# AP08.8.3 — Nginx

Local test (no login, loopback only):

```powershell
.\scripts\setup-floorplan-renderer.ps1
 docker compose -f compose.yaml -f compose.production.yaml -f compose.production-local.yaml config --quiet
 docker compose -f compose.yaml -f compose.production.yaml -f compose.production-local.yaml up -d --build --no-deps backend frontend
 .\frontend\tests\nginx-smoke.ps1
```

Do not combine with compose.pwa.yaml, compose.auth-dev.yaml or compose.mobile-test.yaml.
The backend has no published host port in this mode. API calls use localhost:18080/api/.
Production overlay alone requires the real Cloudflare issuer/audience and publishes no backend or frontend ports. Do not start a public tunnel until Access is configured and tested. Home Assistant and ESPHome retain their existing bindings. No database migration.

Return to development:

```powershell
docker compose -f compose.yaml -f compose.auth-dev.yaml up -d --build --no-deps backend frontend
```

The production image deliberately fails to build without the original locally installed renderer. The upstream renderer license must be respected. No private model or secret is included here. Image tags follow stable releases; pin tested digests before final deployment.
