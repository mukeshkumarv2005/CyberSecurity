"""Pydantic schemas package."""
from app.schemas.event import (
    EventCreate,
    EventResponse,
    EventAnalyzeRequest,
    EventAnalyzeResponse,
    BulkAnalyzeRequest,
    BulkAnalyzeResponse,
    EventFilter,
)
from app.schemas.alert import (
    AlertResponse,
    AlertAcknowledge,
    AlertFilter,
)
from app.schemas.ml import (
    TrainRequest,
    TrainResponse,
    ModelStatusResponse,
    ModelMetricsResponse,
)
from app.schemas.dashboard import (
    DashboardSummary,
    AnalyticsResponse,
    TrafficAnalytics,
    RiskAnalytics,
    SeverityAnalytics,
)
from app.schemas.simulation import (
    SimulationConfig,
    SimulationStatus,
    SimulationProfile,
)
from app.schemas.settings import (
    SettingsResponse,
    SettingsUpdate,
    RiskWeights,
    RiskThresholds,
)

__all__ = [
    # Events
    "EventCreate",
    "EventResponse",
    "EventAnalyzeRequest",
    "EventAnalyzeResponse",
    "BulkAnalyzeRequest",
    "BulkAnalyzeResponse",
    "EventFilter",
    # Alerts
    "AlertResponse",
    "AlertAcknowledge",
    "AlertFilter",
    # ML
    "TrainRequest",
    "TrainResponse",
    "ModelStatusResponse",
    "ModelMetricsResponse",
    # Dashboard
    "DashboardSummary",
    "AnalyticsResponse",
    "TrafficAnalytics",
    "RiskAnalytics",
    "SeverityAnalytics",
    # Simulation
    "SimulationConfig",
    "SimulationStatus",
    "SimulationProfile",
    # Settings
    "SettingsResponse",
    "SettingsUpdate",
    "RiskWeights",
    "RiskThresholds",
]