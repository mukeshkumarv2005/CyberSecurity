"""Alert-related Pydantic schemas."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from enum import Enum


class AlertSeverity(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class AlertStatus(str, Enum):
    ACTIVE = "active"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"
    DISMISSED = "dismissed"


class AlertResponse(BaseModel):
    """Schema for alert response."""
    id: int
    event_id: int
    severity: AlertSeverity
    title: str
    message: str
    status: AlertStatus
    acknowledged_at: Optional[datetime] = None
    acknowledged_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    event: Optional["EventResponse"] = None

    class Config:
        from_attributes = True


class AlertAcknowledge(BaseModel):
    """Schema for acknowledging an alert."""
    acknowledged_by: str = Field(..., min_length=1, max_length=100)


class AlertFilter(BaseModel):
    """Filter parameters for alert queries."""
    severity: Optional[AlertSeverity] = None
    status: Optional[AlertStatus] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    page: int = Field(1, ge=1)
    page_size: int = Field(50, ge=1, le=500)


# Forward reference resolution
from app.schemas.event import EventResponse
AlertResponse.model_rebuild()