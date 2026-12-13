# Smart Window

ESP32-based IoT project for monitoring two windows and indoor temperature and humidity. Home Assistant handles automation; a custom notification service is planned.

## Project status

- [x] Local Home Assistant and ESPHome containers deployed on Windows.
- [x] FireBeetle ESP32-E USB serial interface detected (CH340K).
- [x] Home Assistant initial setup completed (TofuHome).
- [x] Initial ESPHome configuration validated.
- [ ] Firmware compilation and initial USB installation.
- [ ] Wi-Fi, encrypted native API and OTA verification.
- [ ] Window contacts, SHT31, automation and notification service.

The later Ubuntu Server / TofuBox integration is outside the current project scope.

## Development environment

| Component                        | Verified version |
|----------------------------------|------------------|
| Docker CLI                       | 29.1.3           |
| Docker Compose                   | 2.40.3-desktop.1 |
| WSL                              | 2                |
| Home Assistant                   | 2026.12.2        |
| ESPHome                          | 2026.11.3        |
| ESP-IDF (resolved configuration) | 5.5.6            |

The verified application versions above were obtained from running containers. Version-specific image tags are recommended; a restart using those tags has not yet been confirmed.

## Local setup (Windows PowerShell)

Run the commands from the repository root with Docker Desktop running in Linux-container mode. On a fresh checkout, create the local environment file:

```powershell
Copy-Item .env.example .env
```

Review `.env` before starting the services. The recommended image versions are `HA_VERSION=2026.12.2` and `ESPHOME_VERSION=2026.11.3`, with `TZ=Europe/Zurich`.

```powershell
docker compose config
docker compose pull
docker compose up -d
docker compose ps
```

- Home Assistant: <http://localhost:8123>
- ESPHome Device Builder: <http://localhost:6052>

Both web interfaces are bound to localhost. Runtime data is persisted in `data/` through bind mounts and is excluded from Git.

## ESPHome configuration

The `esphome/` directory contains the source configuration. The container uses `data/esphome/`, mounted at `/config`. Edit the source files first and copy them into the runtime directory before validation or compilation.

On a fresh checkout, create `esphome/secrets.yaml` from `esphome/secrets.example.yaml`. Fill in your own 2.4 GHz Wi-Fi credentials and a randomly generated 32-byte Base64 API encryption key. Never commit the real secrets, generated firmware or runtime data.

Check that local secrets are ignored and not tracked:

```powershell
git check-ignore -v esphome/secrets.yaml data/esphome/secrets.yaml .env
git ls-files -- esphome/secrets.yaml data/esphome/secrets.yaml .env
```

The second command should return no output.

Deploy and validate the configuration:

```powershell
Copy-Item esphome/smart-window.yaml data/esphome/smart-window.yaml
Copy-Item esphome/secrets.yaml data/esphome/secrets.yaml
docker compose exec esphome esphome config /config/smart-window.yaml
```

Expected result: `INFO Configuration is valid!` (confirmed on 2026-12-12).

The initial configuration enables debug logging, Wi-Fi, native API encryption and encrypted OTA configuration. Live connectivity and firmware updates have not yet been verified.

## Documentation

The German-language school project report, hardware photos and test evidence are maintained in the separate IoT documentation repository. This README describes the technical implementation and reproducible setup.
