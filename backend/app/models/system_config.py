"""System Configuration database model."""
from datetime import datetime
from typing import Any, Dict
from sqlalchemy import Column, Integer, String, DateTime, Text, JSON, UniqueConstraint

from app.database.session import Base


class SystemConfig(Base):
    """System configuration settings stored in database."""

    __tablename__ = "system_config"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), nullable=False, unique=True, index=True)
    value = Column(JSON, nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(50), nullable=True, index=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (UniqueConstraint("key", name="uq_system_config_key"),)

    def to_dict(self) -> Dict[str, Any]:
        """Convert model to dictionary."""
        return {
            "id": self.id,
            "key": self.key,
            "value": self.value,
            "description": self.description,
            "category": self.category,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


# Default configuration values
DEFAULT_CONFIGS = [
    {
        "key": "risk_weights",
        "value": {
            "ml_anomaly": 0.50,
            "behavior": 0.20,
            "traffic": 0.15,
            "port_protocol": 0.10,
            "frequency": 0.05,
        },
        "description": "Risk scoring engine weight configuration",
        "category": "risk_engine",
    },
    {
        "key": "risk_thresholds",
        "value": {
            "low": 25,
            "medium": 50,
            "high": 75,
        },
        "description": "Risk score thresholds for severity classification",
        "category": "risk_engine",
    },
    {
        "key": "anomaly_threshold",
        "value": -0.1,
        "description": "Isolation Forest anomaly score threshold for anomaly detection",
        "category": "ml_model",
    },
    {
        "key": "simulation_enabled",
        "value": True,
        "description": "Whether simulation mode is enabled",
        "category": "simulation",
    },
    {
        "key": "simulation_interval_ms",
        "value": 1000,
        "description": "Simulation event generation interval in milliseconds",
        "category": "simulation",
    },
    {
        "key": "alert_auto_create",
        "value": True,
        "description": "Automatically create alerts for high-severity events",
        "category": "alerts",
    },
    {
        "key": "alert_min_severity",
        "value": "High",
        "description": "Minimum severity to auto-create alerts",
        "category": "alerts",
    },
]