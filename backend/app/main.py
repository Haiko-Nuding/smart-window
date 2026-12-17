import asyncio
from contextlib import suppress
from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.api.status import router as status_router
from app.api.floorplan import router as floorplan_router
from app.api.settings import router as settings_router
from app.storage.database import initialize_database
from app.services.monitoring import run_monitoring
from app.api.monitoring import router as monitoring_router
from app.api.alert_actions import router as alert_actions_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    task = asyncio.create_task(run_monitoring())
    try:
        yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task


app = FastAPI(
    title='Smart Window API',
    description='API for the Smart Window IoT application',
    version='0.6.1',
    lifespan=lifespan,
)
app.include_router(status_router)
app.include_router(floorplan_router)
app.include_router(settings_router)
app.include_router(monitoring_router)
app.include_router(alert_actions_router)


@app.get('/api/v1/health', tags=['System'])
def health_check():
    return {'service': 'smart-window-backend', 'status': 'ok', 'version': app.version}
