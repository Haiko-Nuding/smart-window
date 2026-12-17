from fastapi import APIRouter
from app.settings_models import MonitoringSettings
from app.storage.database import read_settings, save_settings

router = APIRouter(prefix='/api/v1', tags=['Settings'])


@router.get('/settings', response_model=MonitoringSettings)
def get_settings():
    return read_settings()


@router.put('/settings', response_model=MonitoringSettings)
def put_settings(settings: MonitoringSettings):
    return save_settings(settings)
