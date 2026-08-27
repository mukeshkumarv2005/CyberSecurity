"""ML-related Pydantic schemas."""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class TrainRequest(BaseModel):
    """Request schema for model training."""
    dataset_path: Optional[str] = Field(None, description="Path to training dataset CSV")
    contamination: float = Field(0.1, ge=0.01, le=0.5, description="Expected proportion of outliers")
    n_estimators: int = Field(200, ge=10, le=1000, description="Number of estimators")
    max_samples: str = Field("auto", description="Max samples per tree")
    feature_columns: Optional[List[str]] = Field(None, description="Specific features to use")
    test_size: float = Field(0.2, ge=0.1, le=0.5, description="Test split ratio")
    version: Optional[str] = Field(None, description="Model version identifier")


class TrainResponse(BaseModel):
    """Response schema for model training."""
    success: bool
    version: str
    message: str
    training_time_seconds: float
    metrics: Optional[Dict[str, Any]] = None
    training_samples: int
    feature_count: int


class ModelMetrics(BaseModel):
    """Model evaluation metrics."""
    # Unsupervised metrics
    n_samples: int
    n_features: int
    anomaly_rate: float
    threshold: float

    # Supervised metrics (if labels available)
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1_score: Optional[float] = None
    roc_auc: Optional[float] = None
    pr_auc: Optional[float] = None

    # Confusion matrix
    true_positive: Optional[int] = None
    true_negative: Optional[int] = None
    false_positive: Optional[int] = None
    false_negative: Optional[int] = None


class ModelStatusResponse(BaseModel):
    """Response schema for model status."""
    is_trained: bool
    model_name: str
    version: Optional[str] = None
    trained_at: Optional[str] = None
    dataset: Optional[str] = None
    training_samples: Optional[int] = None
    feature_count: Optional[int] = None
    model_path: Optional[str] = None
    status: str
    metrics: Optional[ModelMetrics] = None


class ModelMetricsResponse(BaseModel):
    """Response schema for model metrics."""
    metrics: ModelMetrics
    feature_importance: Optional[Dict[str, float]] = None


class ModelListResponse(BaseModel):
    """Response schema for model list."""
    models: List[ModelStatusResponse]
    active_version: Optional[str] = None