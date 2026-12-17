from fastapi import APIRouter, HTTPException

from app.models import SystemStatus
from app.integrations.homeassistant import (
    HomeAssistantError,
    get_system_status,
)

router = APIRouter(
    prefix="/api/v1",
    tags=["Monitoring"],
)


@router.get(
    "/status",
    response_model=SystemStatus,
)
async def status():

    try:
        return await get_system_status()

    except HomeAssistantError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc