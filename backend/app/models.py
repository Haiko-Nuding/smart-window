from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class RoomStatus(BaseModel):
    id: str
    name: str
    device: str

    window: Literal["open", "closed", "unknown"]

    temperature_c: float | None
    humidity_percent: float | None

    data_status: Literal[
        "complete",
        "partial",
        "unavailable"
    ]


class SystemStatus(BaseModel):
    home_assistant: Literal["online"]
    fetched_at: datetime
    rooms: list[RoomStatus]