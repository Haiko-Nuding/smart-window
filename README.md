# Smart Window

ESP32-based IoT project for monitoring two windows and indoor temperature and humidity. Home Assistant handles automation; a custom notification service is planned.

## Project status

- [x] Local Home Assistant and ESPHome containers deployed on Windows.
- [x] FireBeetle ESP32-E USB serial interface detected (CH340K).
- [x] Home Assistant initial setup completed (TofuHome).
- [x] Initial ESPHome configuration validated.
- [x] Firmware compilation and initial USB installation.
- [x] Wi-Fi, encrypted native API and Home Assistant integration.
- [x] Four encrypted OTA uploads verified, including both sensor firmware extensions.
- [x] Independent USB power test reported successful; exact adapter and long-term operation remain unverified.
- [x] Two independent reed contacts wired and functionally tested in ESPHome and Home Assistant.
- [ ] SHT31, automation and notification service.
- [ ] Full acceptance testing and long-term stability at the final installation site.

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

The verified application versions above were obtained from running containers. Version-specific image tags were successfully deployed on 2026-12-13. The local `.env` must match the pinned versions in `.env.example`.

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

The initial configuration enables debug logging, Wi-Fi, native API encryption and encrypted OTA configuration. Live connectivity, API encryption and encrypted OTA updates were verified on 2026-12-13.

## Build, first installation and OTA updates

Compile the deployed configuration in the ESPHome container:

```powershell
docker compose exec esphome esphome compile /config/smart-window.yaml
```

The first successful build reported 24.3% DRAM and 39.9% application partition usage. Build artifacts are available under `data/esphome/.esphome/build/smart-window/build/`. They may contain credentials; do not commit or distribute them.

For the initial USB installation, open [ESPHome Web](https://web.esphome.io/) in Chrome or Edge, connect to the Windows serial port, and install `firmware.factory.bin` using the custom installation option. Do not select the generic first-use firmware. The factory image includes the bootloader and partition table.

Use the serial logs to verify Wi-Fi connectivity. The FireBeetle ESP32-E requires a 2.4 GHz network; a 5 GHz-only SSID caused the initial connection failure. After changing local secrets, copy them to the runtime directory, rebuild and flash the corrected firmware.

Once the device is online, use the wireless logs in ESPHome Device Builder to confirm the device IP address and native API encryption. In Home Assistant, add the ESPHome integration using the device IP, port 6053 and the existing API encryption key. The test device is named Smart Window and assigned to Kitchen. The current firmware exposes `Window Contact 1` and `Window Contact 2`.

For later updates, copy any changed configuration to the runtime directory and compile first. Set the current device IP locally (example placeholder below):

```powershell
$deviceIp = "YOUR_ESP32_IP"
docker compose exec esphome esphome upload /config/smart-window.yaml --device $deviceIp
```

Four encrypted OTA uploads on port 3232 succeeded (3.73 s, 4.77 s, 4.74 s and 4.87 s tool-reported total update times). Keep the device powered during updates and check network and Home Assistant availability after reboot. The separate power test was reported successful; Home Assistant reconnected after the latest sensor firmware update; targeted outage recovery and long-term stability tests remain open.

## Window contacts

| Signal           | GPIO        | Breadboard node | Jumper |
|------------------|-------------|-----------------|--------|
| Window Contact 1 | GPIO25 / D2 | a10–e10         | Yellow |
| Window Contact 2 | GPIO26 / D3 | a20–e20         | Orange |

Both circuits use a separate 10 kΩ external pull-up to 3.3 V and a reed switch to common GND. Internal pull-ups are disabled; both sensors use `mode: INPUT`, `inverted: false`, `device_class: window` and `delayed_on_off: 50ms`. A magnet next to the switch is expected to produce LOW / OFF / Closed; removing it produces HIGH / ON / Open. Disconnect USB power before rewiring.

After deploying the YAML source, validate, compile, upload and monitor wireless logs:

```powershell
docker compose exec esphome esphome logs /config/smart-window.yaml --device $deviceIp
```

On 2026-12-13 both sensors reported repeated independent ON/OFF transitions in ESPHome and were visible in Home Assistant with different states. The latest build reported 44,124 bytes RAM (24.4%) and 744,519 bytes application flash (40.6%); its OTA upload completed in 4.87 seconds. Full four-state acceptance testing in Home Assistant, final cable length, response time and long-term stability remain open. No electrical measurements were performed.

## Documentation

The German-language school project report, hardware photos and test evidence are maintained in the separate IoT documentation repository. This README describes the technical implementation and reproducible setup.
