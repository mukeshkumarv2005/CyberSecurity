"""Dashboard summary statistics API endpoint."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.api.deps import get_database, ml_service
from app.schemas.dashboard import DashboardSummary
from app.models.security_event import SecurityEvent, EventSeverity, EventClassification
from app.models.alert import Alert, AlertStatus
from app.models.model_version import ModelVersion

router = APIRouter()


@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(db: Session = Depends(get_database)):
    """Retrieve aggregate counts and performance KPIs for top cards."""
    total_events = db.query(SecurityEvent).count()
    
    # Suspicious events represent anything classified other than "Normal"
    suspicious_events = db.query(SecurityEvent).filter(
        SecurityEvent.classification != EventClassification.NORMAL
    ).count()
    
    # Active critical alerts count
    critical_alerts = db.query(Alert).filter(
        Alert.status == AlertStatus.ACTIVE,
        Alert.severity == EventSeverity.CRITICAL
    ).count()

    # Active alerts count (any severity)
    active_alerts_count = db.query(Alert).filter(
        Alert.status == AlertStatus.ACTIVE
    ).count()

    # Calculate average risk score of all events
    avg_risk_score = 0.0
    if total_events > 0:
        val = db.query(func.avg(SecurityEvent.risk_score)).scalar()
        if val is not None:
            avg_risk_score = float(val)

    # Resolve active model status
    db_active = db.query(ModelVersion).filter(ModelVersion.is_active == 1).first()
    model_status = "Not Trained"
    if db_active:
        model_status = db_active.status.title()
    elif ml_service.model is not None:
        model_status = "Loaded"

    return DashboardSummary(
        total_events=total_events,
        suspicious_events=suspicious_events,
        critical_alerts=critical_alerts,
        avg_risk_score=avg_risk_score,
        model_status=model_status,
        active_alerts_count=active_alerts_count,
    )
