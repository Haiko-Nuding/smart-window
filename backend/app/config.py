import os

HA_BASE_URL = os.getenv(
    "HA_BASE_URL",
    "http://homeassistant:8123"
).rstrip("/")

HA_TOKEN = os.getenv("HA_TOKEN", "")

HA_TIMEOUT = 5.0

ROOMS = {
    "kitchen": {
        "name": "Kitchen",
        "device": "smart-window-01",
        "window": (
            "binary_sensor."
            "kitchen_smart_window_window_contact_1"
        ),
        "temperature": (
            "sensor.kitchen_smart_window_01_temperature"
        ),
        "humidity": (
            "sensor.kitchen_smart_window_01_humidity"
        ),
    },
    "living_room": {
        "name": "Living Room",
        "device": "smart-window-02",
        "window": (
            "binary_sensor."
            "living_room_smart_window_02_window_contact_2"
        ),
        "temperature": (
            "sensor.living_room_smart_window_02_temperature"
        ),
        "humidity": (
            "sensor.living_room_smart_window_02_humidity"
        ),
    },
}