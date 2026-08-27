"""Central API router registry."""
from fastapi import APIRouter

from app.api.endpoints import health, dashboard, events, alerts, analytics, ml, simulation, settings

api_router = APIRouter()

api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(events.router, prefix="/events", tags=["events"])
api_router.include_router(alerts.router, prefix="/alerts", tags=["alerts"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
api_router.include_router(ml.router, prefix="/ml", tags=["ml"])
api_router.include_router(simulation.router, prefix="/simulation", tags=["simulation"])
api_router.include_router(settings.router, prefix="/settings", tags=["settings"])
