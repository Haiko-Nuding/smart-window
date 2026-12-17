from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.api.status import router as status_router
from app.api.floorplan import router as floorplan_router
from app.api.settings import router as settings_router
from app.storage.database import initialize_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    yield


app = FastAPI(
    title='Smart Window API',
    description='API for the Smart Window IoT application',
    version='0.4.0',
    lifespan=lifespan,
)
app.include_router(status_router)
app.include_router(floorplan_router)
app.include_router(settings_router)


@app.get('/api/v1/health', tags=['System'])
def health_check():
    return {'service': 'smart-window-backend', 'status': 'ok', 'version': app.version}
