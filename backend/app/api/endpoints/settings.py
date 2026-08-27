"""System settings configuration API endpoint."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_database
from app.models.system_config import SystemConfig
from app.schemas.settings import SettingsResponse, SettingsUpdate, RiskWeights, RiskThresholds

router = APIRouter()


@router.get("", response_model=SettingsResponse)
def get_settings(db: Session = Depends(get_database)):
    """Retrieve global system configuration settings."""
    settings_dict = {}

    configs = db.query(SystemConfig).all()
    for conf in configs:
        settings_dict[conf.key] = conf.value

    # Parse and construct response, fallback to default config values if missing in DB
    try:
        return SettingsResponse(
            risk_weights=RiskWeights(**settings_dict.get("risk_weights", {
                "ml_anomaly": 0.50,
                "behavior": 0.20,
                "traffic": 0.15,
                "port_protocol": 0.10,
                "frequency": 0.05,
            })),
            risk_thresholds=RiskThresholds(**settings_dict.get("risk_thresholds", {
                "low": 25,
                "medium": 50,
                "high": 75,
            })),
            anomaly_threshold=float(settings_dict.get("anomaly_threshold", -0.1)),
            simulation_enabled=bool(settings_dict.get("simulation_enabled", True)),
            simulation_interval_ms=int(settings_dict.get("simulation_interval_ms", 1000)),
            alert_auto_create=bool(settings_dict.get("alert_auto_create", True)),
            alert_min_severity=str(settings_dict.get("alert_min_severity", "High")),
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to parse database configuration: {str(e)}",
        )


@router.patch("", response_model=SettingsResponse)
def update_settings(payload: SettingsUpdate, db: Session = Depends(get_database)):
    """Update global system configurations."""
    update_data = payload.model_dump(exclude_unset=True)

    try:
        # Loop through request parameters and update/create keys in SystemConfig table
        for key, value in update_data.items():
            if value is None:
                continue

            # Standardize complex sub-models (like RiskWeights) to dictionaries
            db_val = value
            if isinstance(value, (RiskWeights, RiskThresholds)):
                db_val = value.model_dump()

            config_item = db.query(SystemConfig).filter(SystemConfig.key == key).first()
            if config_item:
                config_item.value = db_val
            else:
                config_item = SystemConfig(key=key, value=db_val)
                db.add(config_item)

        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to save configuration settings: {str(e)}",
        )

    # Return the updated settings response
    return get_settings(db)
