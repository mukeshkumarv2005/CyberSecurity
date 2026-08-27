"""Dashboard and analytics Pydantic schemas."""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DashboardSummary(BaseModel):
    """Overall dashboard statistics and KPIs."""
    total_events: int = Field(..., description="Total events analyzed")
    suspicious_events: int = Field(..., description="Total suspicious events detected")
    critical_alerts: int = Field(..., description="Active critical alerts count")
    avg_risk_score: float = Field(..., description="Average risk score (0-100)")
    model_status: str = Field(..., description="Status of the ML model")
    active_alerts_count: int = Field(..., description="Total active alerts count")


class TrafficPoint(BaseModel):
    """Single traffic data point for time-series analysis."""
    time: str = Field(..., description="ISO timestamp or formatted time string")
    total_count: int = Field(..., description="Total event count in this interval")
    anomalous_count: int = Field(..., description="Anomalous event count in this interval")


class TrafficAnalytics(BaseModel):
    """Traffic metrics history."""
    points: List[TrafficPoint]


class RiskPoint(BaseModel):
    """Single data point for risk distribution."""
    bucket: str = Field(..., description="Risk score bucket (e.g. '0-10')")
    count: int = Field(..., description="Number of events in this bucket")


class RiskAnalytics(BaseModel):
    """Risk distribution metrics."""
    distribution: List[RiskPoint]


class SeverityPoint(BaseModel):
    """Single data point for severity distribution."""
    severity: str = Field(..., description="Event severity (Low, Medium, High, Critical)")
    count: int = Field(..., description="Number of events with this severity")


class SeverityAnalytics(BaseModel):
    """Severity distribution metrics."""
    distribution: List[SeverityPoint]


class ProtocolPoint(BaseModel):
    """Single data point for protocol distribution."""
    protocol: str = Field(..., description="Protocol name (e.g., TCP, UDP)")
    count: int = Field(..., description="Number of events")


class ClassificationPoint(BaseModel):
    """Single data point for event classification."""
    classification: str = Field(..., description="Classification category")
    count: int = Field(..., description="Number of events")


class TopIPPoint(BaseModel):
    """Top source/destination IP address metrics."""
    ip: str = Field(..., description="IP Address")
    count: int = Field(..., description="Event count")


class TopPortPoint(BaseModel):
    """Top destination port metrics."""
    port: int = Field(..., description="Destination port number")
    count: int = Field(..., description="Event count")


class AnalyticsResponse(BaseModel):
    """Unified analytics dashboard metrics response."""
    traffic: List[TrafficPoint]
    risk_distribution: List[RiskPoint]
    severity_distribution: List[SeverityPoint]
    protocol_distribution: List[ProtocolPoint]
    classification_distribution: List[ClassificationPoint]
    top_sources: List[TopIPPoint]
    top_destinations: List[TopPortPoint]
    detection_rate: float = Field(..., description="Percentage of events flagged as suspicious or anomalous")
