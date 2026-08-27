"""Event-related Pydantic schemas."""
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


class EventBase(BaseModel):
    """Base event schema with common fields."""
    source_ip: str = Field(..., description="Source IP address")
    destination_ip: str = Field(..., description="Destination IP address")
    source_port: Optional[int] = Field(None, ge=0, le=65535, description="Source port")
    destination_port: Optional[int] = Field(None, ge=0, le=65535, description="Destination port")
    protocol: Optional[str] = Field(None, description="Protocol (TCP, UDP, ICMP, etc.)")
    features: Optional[Dict[str, Any]] = Field(None, description="Extracted features")
    timestamp: Optional[datetime] = Field(None, description="Event timestamp")


class EventCreate(EventBase):
    """Schema for creating a new event."""
    pass


class EventResponse(EventBase):
    """Schema for event response."""
    id: int
    anomaly_score: Optional[float] = None
    prediction: Optional[int] = None
    risk_score: Optional[float] = None
    severity: Optional[str] = None
    classification: Optional[str] = None
    explanation: Optional[str] = None
    status: str
    created_at: datetime
    processed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class EventAnalyzeRequest(BaseModel):
    """Request schema for event analysis."""
    event: EventCreate
    explain: bool = Field(True, description="Generate explanation for the analysis")


class RiskBreakdown(BaseModel):
    """Risk score breakdown by component."""
    ml_anomaly: float = Field(..., description="ML anomaly contribution (0-50)")
    behavior: float = Field(..., description="Behavioral indicators contribution (0-20)")
    traffic: float = Field(..., description="Traffic indicators contribution (0-15)")
    port_protocol: float = Field(..., description="Port/Protocol indicators contribution (0-10)")
    frequency: float = Field(..., description="Frequency indicators contribution (0-5)")
    total: float = Field(..., description="Total risk score (0-100)")


class FeatureDeviation(BaseModel):
    """Feature deviation from baseline."""
    feature: str
    value: float
    baseline_mean: Optional[float] = None
    baseline_std: Optional[float] = None
    deviation_score: float
    description: str


class EventAnalyzeResponse(BaseModel):
    """Response schema for event analysis."""
    event: EventResponse
    risk_breakdown: RiskBreakdown
    feature_deviations: List[FeatureDeviation] = []
    is_anomalous: bool
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence in the prediction")


class BulkAnalyzeRequest(BaseModel):
    """Request schema for bulk event analysis."""
    events: List[EventCreate] = Field(..., min_length=1, max_length=1000)
    explain: bool = Field(True, description="Generate explanations for analyses")


class BulkAnalyzeResponse(BaseModel):
    """Response schema for bulk event analysis."""
    results: List[EventAnalyzeResponse]
    total: int
    anomalous_count: int
    processing_time_ms: float


class EventFilter(BaseModel):
    """Filter parameters for event queries."""
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    source_ip: Optional[str] = None
    destination_ip: Optional[str] = None
    destination_port: Optional[int] = None
    protocol: Optional[str] = None
    severity: Optional[str] = None
    classification: Optional[str] = None
    status: Optional[str] = None
    min_risk_score: Optional[float] = None
    max_risk_score: Optional[float] = None
    page: int = Field(1, ge=1)
    page_size: int = Field(50, ge=1, le=500)
    sort_by: str = Field("timestamp", pattern="^(timestamp|risk_score|severity|created_at)$")
    sort_order: str = Field("desc", pattern="^(asc|desc)$")


class EventStats(BaseModel):
    """Event statistics."""
    total_events: int
    normal_events: int
    suspicious_events: int
    high_risk_events: int
    critical_events: int
    avg_risk_score: float
    anomaly_rate: float