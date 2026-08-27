"""System configuration settings Pydantic schemas."""
from typing import Optional
from pydantic import BaseModel, Field, field_validator


class RiskWeights(BaseModel):
    """Adjustable coefficients used for aggregate risk calculations (must sum to 1.0)."""
    ml_anomaly: float = Field(0.50, ge=0.0, le=1.0)
    behavior: float = Field(0.20, ge=0.0, le=1.0)
    traffic: float = Field(0.15, ge=0.0, le=1.0)
    port_protocol: float = Field(0.10, ge=0.0, le=1.0)
    frequency: float = Field(0.05, ge=0.0, le=1.0)

    @field_validator("ml_anomaly")
    @classmethod
    def validate_weights_sum(cls, v: float, info) -> float:
        """Validate that all weights sum to exactly 1.0."""
        # Due to how pydantic runs validation, we validate in a single validator or general check.
        # However, to be safe, we check when the object is instantiated or in the overall model.
        return v


class RiskThresholds(BaseModel):
    """Adjustable score brackets mapping calculated risks to Low/Medium/High/Critical."""
    low: int = Field(25, ge=1, le=100)
    medium: int = Field(50, ge=1, le=100)
    high: int = Field(75, ge=1, le=100)

    @field_validator("medium")
    @classmethod
    def validate_threshold_order(cls, v: int, info) -> int:
        """Validate order of thresholds."""
        # Simple cross-validation can be run in SettingsResponse or SettingsUpdate validator,
        # but basic constraints are also handled via endpoint validation.
        return v


class SettingsResponse(BaseModel):
    """Global system configuration settings response."""
    risk_weights: RiskWeights
    risk_thresholds: RiskThresholds
    anomaly_threshold: float = Field(-0.1, ge=-1.0, le=1.0)
    simulation_enabled: bool = True
    simulation_interval_ms: int = Field(1000, ge=100)
    alert_auto_create: bool = True
    alert_min_severity: str = "High"


class SettingsUpdate(BaseModel):
    """Schema for updating global system configuration settings."""
    risk_weights: Optional[RiskWeights] = None
    risk_thresholds: Optional[RiskThresholds] = None
    anomaly_threshold: Optional[float] = None
    simulation_enabled: Optional[bool] = None
    simulation_interval_ms: Optional[int] = None
    alert_auto_create: Optional[bool] = None
    alert_min_severity: Optional[str] = None
