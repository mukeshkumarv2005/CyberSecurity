"""Machine Learning model management API endpoint."""
import asyncio
import os
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session

from app.api.deps import get_database, ml_service
from app.schemas.ml import TrainRequest, TrainResponse, ModelStatusResponse, ModelMetricsResponse, ModelListResponse
from app.models.model_version import ModelVersion

router = APIRouter()


@router.get("/status", response_model=ModelStatusResponse)
def get_model_status(db: Session = Depends(get_database)):
    """Retrieve details on the active ML anomaly detection model."""
    is_trained = ml_service.model is not None
    
    # Retrieve active model record from DB to align status
    db_active = db.query(ModelVersion).filter(ModelVersion.is_active == 1).first()
    
    status_str = "not_trained"
    if db_active:
        status_str = db_active.status
    elif is_trained:
        status_str = "trained"

    metrics_val = None
    if ml_service.metadata and "metrics" in ml_service.metadata:
        metrics_val = ml_service.metadata["metrics"]

    return ModelStatusResponse(
        is_trained=is_trained,
        model_name="IsolationForest",
        version=ml_service.active_version,
        trained_at=ml_service.metadata.get("trained_at"),
        dataset=ml_service.metadata.get("dataset"),
        training_samples=ml_service.metadata.get("training_samples"),
        feature_count=ml_service.metadata.get("feature_count"),
        model_path=ml_service.metadata.get("model_path"),
        status=status_str,
        metrics=metrics_val,
    )


@router.post("/train", response_model=TrainResponse)
async def train_model(payload: TrainRequest, db: Session = Depends(get_database)):
    """Train a new Isolation Forest model using selected dataset path."""
    dataset_path = payload.dataset_path or "./data/sample/sample_dataset.csv"
    
    if not os.path.exists(dataset_path):
        # Trigger creation of sample data if default is missing
        from app.core.logging import Loggers
        logger = Loggers.ml
        logger.info("Sample dataset missing. Creating default sample data before training...")
        
        # We can import and run dataset generator
        from scripts.generate_sample_data import generate_dataset
        os.makedirs(os.path.dirname(dataset_path), exist_ok=True)
        generate_dataset(dataset_path, num_samples=2000)

    try:
        # Run CPU-bound training logic in threadpool to prevent event loop blocking
        loop = asyncio.get_running_loop()
        train_task = loop.run_in_executor(
            None,
            ml_service.train_model,
            dataset_path,
            payload.contamination,
            payload.n_estimators,
            payload.max_samples,
            payload.feature_columns,
            payload.test_size,
            payload.version,
        )
        result = await train_task
        return TrainResponse(**result)

    except Exception as e:
        # Update database state if it was logged as training
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Model training pipeline failed: {str(e)}",
        )


@router.get("/metrics", response_model=ModelMetricsResponse)
def get_model_metrics():
    """Retrieve detailed model evaluation and z-score feature importance list."""
    if ml_service.model is None or not ml_service.metadata:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active model is loaded. Train a model first.",
        )

    metrics = ml_service.metadata.get("metrics", {})
    
    # Isolation Forest does not have traditional feature importances, 
    # but we can rank features by mean z-score deviations or return standard defaults.
    # We will output a uniform dict of baseline statistics
    baselines = ml_service.metadata.get("baselines", {})
    feature_importance = {}
    for feat, stats in baselines.items():
        # Standardize representation
        feature_importance[feat] = float(stats.get("std", 1.0))

    return ModelMetricsResponse(
        metrics=metrics,
        feature_importance=feature_importance,
    )


@router.get("/list", response_model=ModelListResponse)
def list_models(db: Session = Depends(get_database)):
    """List all trained model versions from database history."""
    db_versions = db.query(ModelVersion).order_by(ModelVersion.trained_at.desc()).all()
    
    models = []
    active_ver = None
    for item in db_versions:
        metrics_val = item.metrics
        if item.is_active == 1:
            active_ver = item.version
            
        models.append(ModelStatusResponse(
            is_trained=True,
            model_name=item.model_name,
            version=item.version,
            trained_at=item.trained_at.isoformat(),
            dataset=item.dataset,
            training_samples=item.training_samples,
            feature_count=item.feature_count,
            model_path=item.model_path,
            status=item.status,
            metrics=metrics_val,
        ))

    return ModelListResponse(models=models, active_version=active_ver)
