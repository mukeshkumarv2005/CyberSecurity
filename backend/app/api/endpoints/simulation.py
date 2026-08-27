"""Simulation control API endpoint."""
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import simulation_service
from app.schemas.simulation import SimulationConfig, SimulationStatus

router = APIRouter()


@router.get("/status", response_model=SimulationStatus)
def get_simulation_status():
    """Retrieve current background network traffic simulator status."""
    status_data = simulation_service.get_status()
    return SimulationStatus(**status_data)


@router.post("/start")
def start_simulation(config: SimulationConfig):
    """Start background simulator generation of synthetic events."""
    success = simulation_service.start_simulation(
        profile=config.profile,
        interval_ms=config.interval_ms,
    )
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Simulation is already running or could not be initialized.",
        )
    return {"message": "Simulation started successfully.", "profile": config.profile}


@router.post("/stop")
def stop_simulation():
    """Stop the background simulator thread."""
    success = simulation_service.stop_simulation()
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Simulation is not running.",
        )
    return {"message": "Simulation stopped successfully."}
