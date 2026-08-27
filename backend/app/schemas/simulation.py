"""Simulation-related Pydantic schemas."""
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class SimulationProfile(str, Enum):
    """Traffic profile simulation categories."""
    NORMAL = "Normal"
    SUSPICIOUS = "Suspicious"
    UNKNOWN_ATTACK = "Potential Zero-Day / Unknown Attack"


class SimulationConfig(BaseModel):
    """Simulation run configurations."""
    profile: SimulationProfile = Field(SimulationProfile.NORMAL, description="Traffic profile to generate")
    interval_ms: int = Field(1000, ge=100, le=10000, description="Interval between generated events in ms")
    max_events: int = Field(1000, ge=10, le=10000, description="Maximum number of events to generate before stopping")


class SimulationStatus(BaseModel):
    """Current state of the network traffic generator."""
    is_running: bool = Field(..., description="Is the simulator running")
    active_profile: Optional[SimulationProfile] = Field(None, description="Active generated traffic profile")
    events_generated: int = Field(..., description="Number of events generated during current/last run")
    avg_risk_score: float = Field(0.0, description="Average risk of simulated events")
    interval_ms: int = Field(..., description="Event generation interval in ms")
