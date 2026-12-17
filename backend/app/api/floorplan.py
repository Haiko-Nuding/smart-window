from fastapi import APIRouter, HTTPException, Response
from app.integrations.floorplan import get_floorplan
from app.integrations.homeassistant import HomeAssistantError

router = APIRouter(prefix='/api/v1', tags=['Digital Twin'])

@router.get('/floorplan')
async def floorplan(response: Response):
    response.headers['Cache-Control'] = 'no-store'
    try:
        return await get_floorplan()
    except HomeAssistantError as exc:
        raise HTTPException(status_code=503, detail=str(exc),
                            headers={'Cache-Control': 'no-store'}) from exc
