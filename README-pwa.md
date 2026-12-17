# AP08.8.1 – PWA foundation (local test)

Extract into the repository root. Existing backend, dashboard, alerts, digital twin and database are unchanged. No new npm packages. Icons are derived from the existing project logo; retain its existing usage rights. Root deployment only (same origin and hash router).

The manifest is available during development, but the service worker is registered only in production builds on secure origins. To test using the existing Docker frontend, use the extra `compose.pwa.yaml` override with the actual base compose filename (example: `compose.yaml`):

```powershell
docker compose -f compose.yaml -f compose.pwa.yaml up -d --build --no-deps frontend
docker compose logs frontend --tail 50
docker compose exec frontend node --test tests/pwa.test.mjs
```

Open http://localhost:18080/#/. Inspect DevTools Application > Manifest, Service Workers, Cache Storage. Reload once after activation. Install using browser menu where supported. Toggle offline in DevTools, reload and verify the explicit offline page. Return online and retry. The worker caches only the offline HTML; API requests and all other assets are not intercepted. No offline settings or alert actions. No push yet. Vite preview is a local test server, not the intended Internet-facing production server.

To return to dev: in browser DevTools unregister the Smart Window service worker and delete its `smart-window-offline-*` cache; close installed app tabs, then run `docker compose up -d --force-recreate --no-deps frontend`. Reload. The worker deliberately does not force activation over existing tabs.

Keep all ports loopback-only. Phone installation requires secure HTTPS on a reachable host; do not expose the unauthenticated API. Authentication and deployment are next, followed by end-to-end push. No private floorplan, API responses, secrets or database included in this patch.
