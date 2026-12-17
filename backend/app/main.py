from fastapi import FastAPI
from app.api.status import router as status_router
from app.api.floorplan import router as floorplan_router

app = FastAPI(
    title='Smart Window API',
    description='API for the Smart Window IoT application',
    version='0.3.0',
)
app.include_router(status_router)
app.include_router(floorplan_router)

@app.get('/api/v1/health', tags=['System'])
def health_check():
    return {'service': 'smart-window-backend', 'status': 'ok', 'version': app.version}
