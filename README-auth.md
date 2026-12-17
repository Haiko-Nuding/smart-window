# AP08.8.2 – Auth Provider / API protection (backend 0.7.0)

Apply this patch to the project after AP08.7.6 and AP08.8.1. No frontend or database files are changed. PyJWT[crypto] adds standard RSA/JWT verification; do not implement cryptography yourself.

## Local development (Windows or Ubuntu)

From the project root (use actual main Compose filename if different):

```powershell
docker compose -f compose.yaml -f compose.pwa.yaml -f compose.auth-dev.yaml config --quiet
docker compose -f compose.yaml -f compose.pwa.yaml -f compose.auth-dev.yaml up -d --build --no-deps backend frontend
docker compose logs backend --tail 30
Invoke-RestMethod http://127.0.0.1:18000/api/v1/auth/me
```

For Vite development instead, omit `-f compose.pwa.yaml`. Always include `compose.auth-dev.yaml` for local starts/rebuilds. This override explicitly enables an unauthenticated development identity and binds both frontend and API to loopback. Do not combine it with `compose.mobile-test.yaml`, a tunnel, public proxy, or any LAN exposure. Remove the prior mobile-test firewall rule if still present. A development mode cannot be made secure by origin checking alone. Other containers on the Docker network are trusted in this mode.

The browser frontend uses same-origin requests; unsafe methods require an exact allowlisted Origin. PowerShell mutation tests must provide e.g. `-Headers @{Origin='http://127.0.0.1:18000'}`. GET is unchanged. Swagger is available locally. No custom token is sent from Vue or stored in localStorage.

## Production configuration (not yet deployed)

Default mode is cloudflare. Missing or invalid configuration prevents startup. The following are environment variables for the future backend service, not values to set now:

```
SMART_WINDOW_AUTH_MODE=cloudflare
SMART_WINDOW_ALLOWED_ORIGINS=https://smartwindow.tofubox.ch
CF_ACCESS_ISSUER=https://YOUR-TEAM.cloudflareaccess.com
CF_ACCESS_AUDIENCE=YOUR-APPLICATION-AUD-TAG
```

Use the actual team domain (no trailing slash) and exact Access application AUD. Access must protect the entire hostname, including API and static resources. Configure an explicit allow policy for approved users; all approved human users currently have equal application permissions. No service-token auth or viewer roles are implemented. Later Nginx/cloudflared must preserve the verified Access assertion header; remove direct backend host-port publishing and expose only the intended reverse proxy through the tunnel. Do not use the development override. JWT verification uses RS256 only, fixed issuer JWKS HTTPS URL, exact issuer/audience, expiration and issued-at, human subject/email and app type. Optional nbf is validated if present. JWKS cached for 300 seconds, unknown key refresh limited to one attempt per 15 seconds. No expired key cache accepted if retrieval fails. Access policy revocation may not invalidate a previously issued JWT immediately at the origin; use short application session durations and rely on Access as the primary gate. No personal passwords or tokens stored in SQLite. Never log assertions. GET /api/v1/health intentionally public at backend, minimal version/status only; Access should still protect it externally. Other HTTP endpoints default protected, docs disabled in production. Future WebSocket endpoints would need their own protection.

Strict Origin checking is the CSRF defense for this same-origin browser API; no CORS or cross-origin client support. Do not add state-changing GET routes. Production frontend session expiry UX and live Cloudflare / Nginx integration remain upcoming milestones.

## Tests

```powershell
docker compose cp backend/tests backend:/app/tests
docker compose exec backend python -m unittest discover -s tests -v
```

14 auth tests + 45 existing backend tests. RSA keys are generated in memory; no real token, network access or Cloudflare account is required. Local tests exercised PyJWT 2.13.0. Browser, Docker and actual Cloudflare integration require separate validation. PWA tests unchanged.

References: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ and https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/
