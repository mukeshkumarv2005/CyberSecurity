"""Alerts management API endpoint."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.api.deps import get_database, alert_service
from app.schemas.alert import AlertResponse, AlertAcknowledge
from app.models.alert import Alert, AlertStatus
from app.models.security_event import EventSeverity

router = APIRouter()


@router.get("", response_model=List[AlertResponse])
def get_alerts(
    status: Optional[AlertStatus] = Query(None, description="Filter by status (active, acknowledged, resolved)"),
    severity: Optional[EventSeverity] = Query(None, description="Filter by severity (Low, Medium, High, Critical)"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(50, ge=1, le=500, description="Items per page"),
    db: Session = Depends(get_database),
):
    """Retrieve security alerts list based on severity and status filters."""
    offset = (page - 1) * page_size
    alerts = alert_service.get_alerts(
        db=db,
        status=status,
        severity=severity,
        limit=page_size,
        offset=offset,
    )
    return [alert.to_dict() for alert in alerts]


@router.patch("/{alert_id}/acknowledge", response_model=AlertResponse)
def acknowledge_alert(
    alert_id: int,
    payload: AlertAcknowledge,
    db: Session = Depends(get_database),
):
    """Acknowledge an active security alert by ID."""
    alert = alert_service.acknowledge_alert(
        alert_id=alert_id,
        user_name=payload.acknowledged_by,
        db=db,
    )
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Alert with ID {alert_id} not found.",
        )
    return alert.to_dict()


@router.get("/summary")
def get_alert_summary(db: Session = Depends(get_database)):
    """Retrieve active and total counts categorized by severity."""
    active_count = db.query(Alert).filter(Alert.status == AlertStatus.ACTIVE).count()
    total_count = db.query(Alert).count()
    
    severity_counts = {
        "Critical": db.query(Alert).filter(Alert.severity == EventSeverity.CRITICAL).count(),
        "High": db.query(Alert).filter(Alert.severity == EventSeverity.HIGH).count(),
        "Medium": db.query(Alert).filter(Alert.severity == EventSeverity.MEDIUM).count(),
        "Low": db.query(Alert).filter(Alert.severity == EventSeverity.LOW).count(),
    }
    
    return {
        "total": total_count,
        "active": active_count,
        "severity": severity_counts,
    }
