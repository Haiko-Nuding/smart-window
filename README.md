# Smart Window

ESP32-based IoT project for monitoring two windows and indoor temperature and humidity. Home Assistant provides the central entity registry, history and visualization. A custom Python application and interactive notification workflow are planned.

## Status — 16 December 2026

- Two independent FireBeetle ESP32-E nodes are integrated into Home Assistant: Kitchen (01) and Living Room (02).
- Both reed contacts passed individual functional tests. GPIO25 is used on both nodes; changing node 02 from GPIO26 resolved the observed issue, without establishing the underlying physical cause.
- SHT31 firmware is installed on both nodes; Home Assistant exposes six entities. Physical SHT31 wiring, I²C detection and actual climate readings are still pending.
- Floorplan 3D v0.13.0 is installed in the main Home Assistant instance. The private floorplan v0.5 was imported and all six sensor assignments were shown in the planner.
- The Living Room reed contact was reported to close the corresponding digital window in the 3D view. A video was recorded; its link and independent review are pending. The Kitchen 3D live test remains open.
- Custom Python logic, notifications, dashboard completion, final mounting and combined acceptance tests remain planned.

The later Ubuntu Server / TofuBox deployment is outside the current project scope.

## Development environment

| Component                                 | Version          |
|-------------------------------------------|------------------|
| Docker CLI                                | 29.1.3           |
| Docker Compose                            | 2.40.3-desktop.1 |
| WSL                                       | 2                |
| Home Assistant                            | 2026.12.2        |
| ESPHome                                   | 2026.11.3        |
| ESP-IDF (previous resolved configuration) | 5.5.6            |
| Floorplan 3D                              | 0.13.0           |

## Local setup (Windows PowerShell)

From the repository root, with Docker Desktop running Linux containers, create the local environment file on a fresh checkout:

```powershell
Copy-Item .env.example .env
```

Review `.env` before starting services. Use `HA_VERSION=2026.12.2`, `ESPHOME_VERSION=2026.11.3` and `TZ=Europe/Zurich`.

```powershell
docker compose up -d
docker compose ps
```

- Home Assistant: <http://localhost:8123>
- ESPHome Device Builder: <http://localhost:6052>

Both web interfaces are bound to localhost. Runtime data is persisted in `data/` and must remain outside Git.

## Firmware configuration

| Setting                      | Smart Window 01                | Smart Window 02                |
|------------------------------|--------------------------------|--------------------------------|
| Source file                  | `esphome/smart-window-01.yaml` | `esphome/smart-window-02.yaml` |
| Hostname                     | `smart-window-01.local`        | `smart-window-02.local`        |
| Home Assistant area          | Kitchen                        | Living Room                    |
| API key reference            | `api_encryption_key_01`        | `api_encryption_key_02`        |
| Window contact               | GPIO25 / D2                    | GPIO25 / D2                    |
| I²C SDA / SCL                | GPIO21 / GPIO22                | GPIO21 / GPIO22                |
| I²C frequency                | 50 kHz                         | 50 kHz                         |
| SHT31 configured address     | `0x44`                         | `0x44`                         |
| Climate measurement interval | 30 s                           | 30 s                           |

Each reed contact uses an external 10 kΩ pull-up to 3.3 V and switches the signal to GND. Internal pull-ups are disabled; `inverted: false` and `delayed_on_off: 50ms` are retained. A closed reed switch produces LOW / OFF / Closed. Disconnect power before rewiring.

On a fresh checkout, create `esphome/secrets.yaml` from `esphome/secrets.example.yaml`. Supply your Wi-Fi credentials and two independently generated 32-byte Base64 API encryption keys. The two key names above must be present in the example file as placeholders, not real keys. Copy the private secrets file to the runtime directory when creating or changing secrets:

```powershell
Copy-Item esphome/secrets.yaml data/esphome/secrets.yaml -Force
```

## Firmware update workflow

Edit the source YAML first, then copy it into the ESPHome runtime directory. For node 02:

```powershell
Copy-Item esphome/smart-window-02.yaml data/esphome/smart-window-02.yaml -Force
docker compose exec esphome esphome compile /config/smart-window-02.yaml
docker compose exec esphome esphome upload /config/smart-window-02.yaml --device smart-window-02.local
```

Run the upload only after a successful compile. Use `01` in both file names and the hostname for node 01. If mDNS fails, use the device's current IP address. Keep power connected during OTA.

To check runtime logs:

```powershell
docker compose exec esphome esphome logs /config/smart-window-02.yaml --device smart-window-02.local
```

For first installation over USB, use ESPHome Web (<https://web.esphome.io/>) and the appropriate `firmware.factory.bin` under `data/esphome/.esphome/build/<node>/build/`. The factory firmware includes credentials; never publish build artifacts. The 2.4 GHz Wi-Fi connection, native API encryption and encrypted OTA were demonstrated during implementation.

## SHT31 wiring (planned physical completion)

| Sensor lead | Adapter lead | Connection          |
|-------------|--------------|---------------------|
| Red         | Violet       | 3V3 / positive rail |
| Black       | Grey         | GND / negative rail |
| Green       | Green        | GPIO21 / SDA        |
| Yellow      | Blue         | GPIO22 / SCL        |

Verify the lead assignment on both actual sensors before connecting. Solder and insulate each joint separately with power disconnected. The I²C scan and measured values must be checked after assembly. Both sensors use separate buses; the configured address still requires a hardware check. A second independent connection setup is required for simultaneous operation.

## Digital twin

The apartment model was derived from a one-off Dreame L40 Ultra CE LiDAR export and refined into a Floorplan 3D JSON plan. The separate TestHome environment was used for modeling before importing the confirmed geometry into the main instance. Dreame cloud access is not required at runtime.

To reproduce the integration manually, obtain the trusted Floorplan 3D v0.13.0 source from <https://github.com/Rafail-Mathiou/ha-floorplan-3d>, then copy only `custom_components/floorplan_3d` to `data/homeassistant/custom_components/`, restart the `homeassistant` service, and add the integration from Settings > Devices & services. Import a local plan in the planner and bind the six entities to the relevant rooms and windows. The actual plan and live entity assignments are private runtime data; export a private JSON backup after saving. The geometry is approximate, not an architectural survey.

## Security and version control

Do not commit `.env`, real secrets, firmware binaries, `data/`, HA backups, private floorplan exports, raw Dreame output or tokens. Review staged files before committing. Keep the Dreame exporter and its cloud credentials outside this repository.

## Documentation

The German-language RST school report and evidence are maintained in the separate IoT documentation repository. The current documentation checkpoint is v0.7.9; hardware completion, software design and acceptance testing are not yet finished.
