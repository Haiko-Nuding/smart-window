import asyncio
import math
from datetime import datetime, timezone

import httpx

from app.config import (
    HA_BASE_URL,
    HA_TOKEN,
    HA_TIMEOUT,
    ROOMS,
)
from app.models import RoomStatus, SystemStatus


class HomeAssistantError(Exception):
    pass


def parse_number(value: str | None) -> float | None:
    try:
        number = float(value)

        if not math.isfinite(number):
            return None

        return round(number, 2)

    except (TypeError, ValueError):
        return None


def parse_window(value: str | None) -> str:
    if value == "on":
        return "open"

    if value == "off":
        return "closed"

    return "unknown"


async def get_entity_state(
    client: httpx.AsyncClient,
    entity_id: str,
) -> str | None:

    response = await client.get(
        f"/api/states/{entity_id}"
    )

    if response.status_code == 404:
        return None

    response.raise_for_status()

    data = response.json()

    return data.get("state")


async def get_room_status(
    client: httpx.AsyncClient,
    room_id: str,
    config: dict[str, str],
) -> RoomStatus:

    window_raw, temperature_raw, humidity_raw = (
        await asyncio.gather(
            get_entity_state(client, config["window"]),
            get_entity_state(client, config["temperature"]),
            get_entity_state(client, config["humidity"]),
        )
    )

    window = parse_window(window_raw)
    temperature = parse_number(temperature_raw)
    humidity = parse_number(humidity_raw)

    available_count = sum([
        window != "unknown",
        temperature is not None,
        humidity is not None,
    ])

    if available_count == 3:
        data_status = "complete"
    elif available_count > 0:
        data_status = "partial"
    else:
        data_status = "unavailable"

    return RoomStatus(
        id=room_id,
        name=config["name"],
        device=config["device"],
        window=window,
        temperature_c=temperature,
        humidity_percent=humidity,
        data_status=data_status,
    )


async def get_system_status() -> SystemStatus:

    if not HA_TOKEN:
        raise HomeAssistantError(
            "Home Assistant token is not configured."
        )

    headers = {
        "Authorization": f"Bearer {HA_TOKEN}",
        "Accept": "application/json",
    }

    try:
        async with httpx.AsyncClient(
            base_url=HA_BASE_URL,
            headers=headers,
            timeout=HA_TIMEOUT,
        ) as client:

            rooms = await asyncio.gather(*[
                get_room_status(client, room_id, config)
                for room_id, config in ROOMS.items()
            ])

    except httpx.HTTPStatusError as exc:

        if exc.response.status_code in (401, 403):
            raise HomeAssistantError(
                "Home Assistant authentication failed."
            ) from exc

        raise HomeAssistantError(
            "Home Assistant returned an HTTP error."
        ) from exc

    except httpx.RequestError as exc:
        raise HomeAssistantError(
            "Home Assistant is not reachable."
        ) from exc

    return SystemStatus(
        home_assistant="online",
        fetched_at=datetime.now(timezone.utc),
        rooms=list(rooms),
    )