"""Security Event database model."""
import json
from datetime import datetime
from typing import Any, Dict, Optional
from enum import Enum
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    Text,
    Index,
    Enum as SQLEnum,
)
from sqlalchemy.dialects.sqlite import JSON

from app.database.session import Base


class EventClassification(str, Enum):
    """Event classification types."""
    NORMAL = "Normal"
    SUSPICIOUS = "Suspicious"
    KNOWN_ATTACK_PATTERN = "Known Attack Pattern"
    POTENTIAL_UNKNOWN_ATTACK = "Potential Zero-Day / Unknown Attack"


class EventSeverity(str, Enum):
    """Event severity levels."""
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class EventStatus(str, Enum):
    """Event status."""
    NEW = "new"
    INVESTIGATING = "investigating"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"
    FALSE_POSITIVE = "false_positive"


class SecurityEvent(Base):
    """Security event model for storing analyzed network/system events."""

    __tablename__ = "security_events"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    source_ip = Column(String(45), nullable=False, index=True)
    destination_ip = Column(String(45), nullable=False, index=True)
    source_port = Column(Integer, nullable=True)
    destination_port = Column(Integer, nullable=True, index=True)
    protocol = Column(String(20), nullable=True, index=True)

    # Raw features stored as JSON
    features = Column(JSON, nullable=True)

    # ML Results
    anomaly_score = Column(Float, nullable=True, index=True)
    prediction = Column(Integer, nullable=True)  # -1 for anomaly, 1 for normal

    # Risk Engine Results
    risk_score = Column(Float, nullable=True, index=True)
    severity = Column(
        SQLEnum(EventSeverity, name="event_severity"),
        nullable=True,
        index=True,
    )
    classification = Column(
        SQLEnum(EventClassification, name="event_classification"),
        nullable=True,
        index=True,
    )

    # Explanation
    explanation = Column(Text, nullable=True)

    # Status
    status = Column(
        SQLEnum(EventStatus, name="event_status"),
        default=EventStatus.NEW,
        nullable=False,
        index=True,
    )

    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    processed_at = Column(DateTime, nullable=True)

    # Composite indexes for common queries
    __table_args__ = (
        Index("ix_events_timestamp_severity", "timestamp", "severity"),
        Index("ix_events_source_dest", "source_ip", "destination_ip"),
        Index("ix_events_classification_severity", "classification", "severity"),
    )

    def to_dict(self) -> Dict[str, Any]:
        """Convert model to dictionary."""
        return {
            "id": self.id,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "source_ip": self.source_ip,
            "destination_ip": self.destination_ip,
            "source_port": self.source_port,
            "destination_port": self.destination_port,
            "protocol": self.protocol,
            "features": self.features,
            "anomaly_score": self.anomaly_score,
            "prediction": self.prediction,
            "risk_score": self.risk_score,
            "severity": self.severity,
            "classification": self.classification,
            "explanation": self.explanation,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "processed_at": self.processed_at.isoformat() if self.processed_at else None,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "SecurityEvent":
        """Create model from dictionary."""
        return cls(
            timestamp=data.get("timestamp") or datetime.utcnow(),
            source_ip=data["source_ip"],
            destination_ip=data["destination_ip"],
            source_port=data.get("source_port"),
            destination_port=data.get("destination_port"),
            protocol=data.get("protocol"),
            features=data.get("features"),
            anomaly_score=data.get("anomaly_score"),
            prediction=data.get("prediction"),
            risk_score=data.get("risk_score"),
            severity=data.get("severity"),
            classification=data.get("classification"),
            explanation=data.get("explanation"),
            status=data.get("status", EventStatus.NEW),
            processed_at=data.get("processed_at"),
        )