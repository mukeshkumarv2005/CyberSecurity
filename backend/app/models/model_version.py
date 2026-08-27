"""Model Version database model."""
from datetime import datetime
from typing import Any, Dict, Optional
from sqlalchemy import Column, Integer, String, DateTime, Text, Float, JSON

from app.database.session import Base


class ModelVersion(Base):
    """Model version tracking for ML model management."""

    __tablename__ = "model_versions"

    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String(100), nullable=False, default="IsolationForest")
    version = Column(String(50), nullable=False, unique=True, index=True)

    trained_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    dataset = Column(String(200), nullable=True)
    training_samples = Column(Integer, nullable=True)
    feature_count = Column(Integer, nullable=True)

    # Metrics stored as JSON
    metrics = Column(JSON, nullable=True)

    # Model file paths
    model_path = Column(String(500), nullable=True)
    scaler_path = Column(String(500), nullable=True)

    # Configuration used for training
    training_config = Column(JSON, nullable=True)

    # Status
    is_active = Column(Integer, default=0, nullable=False)  # 0 = inactive, 1 = active
    status = Column(String(50), default="trained", nullable=False)  # trained, training, failed

    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    notes = Column(Text, nullable=True)

    def to_dict(self) -> Dict[str, Any]:
        """Convert model to dictionary."""
        return {
            "id": self.id,
            "model_name": self.model_name,
            "version": self.version,
            "trained_at": self.trained_at.isoformat() if self.trained_at else None,
            "dataset": self.dataset,
            "training_samples": self.training_samples,
            "feature_count": self.feature_count,
            "metrics": self.metrics,
            "model_path": self.model_path,
            "scaler_path": self.scaler_path,
            "training_config": self.training_config,
            "is_active": bool(self.is_active),
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "notes": self.notes,
        }