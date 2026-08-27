"""Analytics and reports API endpoint."""
from typing import List, Dict, Any
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, case

from app.api.deps import get_database
from app.schemas.dashboard import (
    AnalyticsResponse,
    TrafficPoint,
    RiskPoint,
    SeverityPoint,
    ProtocolPoint,
    ClassificationPoint,
    TopIPPoint,
    TopPortPoint,
)
from app.models.security_event import SecurityEvent, EventSeverity, EventClassification

router = APIRouter()


@router.get("/traffic", response_model=List[TrafficPoint])
def get_traffic_analytics(
    days: int = Query(7, description="Number of past days to aggregate"),
    db: Session = Depends(get_database),
):
    """Aggregate traffic events and anomalies over time (by day)."""
    end_time = datetime.utcnow()
    start_time = end_time - timedelta(days=days)
    
    # We query events grouped by date
    # In SQLite, we format date using strftime('%Y-%m-%d', timestamp)
    date_func = func.strftime("%Y-%m-%d", SecurityEvent.timestamp)
    
    results = (
        db.query(
            date_func.label("day"),
            func.count(SecurityEvent.id).label("total"),
            func.sum(
                case((SecurityEvent.prediction == -1, 1), else_=0)
            ).label("anomalies"),
        )
        .filter(SecurityEvent.timestamp >= start_time)
        .group_by(date_func)
        .order_by(date_func.asc())
        .all()
    )

    points = []
    # Fill in empty days if no records exist, to render a continuous chart
    for i in range(days + 1):
        d = (start_time + timedelta(days=i)).strftime("%Y-%m-%d")
        points.append(TrafficPoint(time=d, total_count=0, anomalous_count=0))

    points_dict = {p.time: p for p in points}
    for row in results:
        day_str = row[0]
        if day_str in points_dict:
            points_dict[day_str].total_count = row[1]
            points_dict[day_str].anomalous_count = int(row[2] or 0)

    return list(points_dict.values())


@router.get("/risk", response_model=List[RiskPoint])
def get_risk_analytics(db: Session = Depends(get_database)):
    """Group events into risk-score distribution buckets."""
    buckets = [
        ("0-24", 0, 24),
        ("25-49", 25, 49),
        ("50-74", 50, 74),
        ("75-100", 75, 100),
    ]
    
    points = []
    for label, min_val, max_val in buckets:
        count = (
            db.query(SecurityEvent)
            .filter(SecurityEvent.risk_score >= min_val, SecurityEvent.risk_score <= max_val)
            .count()
        )
        points.append(RiskPoint(bucket=label, count=count))
        
    return points


@router.get("/severity", response_model=List[SeverityPoint])
def get_severity_analytics(db: Session = Depends(get_database)):
    """Aggregate total counts grouped by event severity (Low, Medium, High, Critical)."""
    results = (
        db.query(SecurityEvent.severity, func.count(SecurityEvent.id))
        .group_by(SecurityEvent.severity)
        .all()
    )
    
    # Initialize counts for all severities
    counts = {
        EventSeverity.LOW: 0,
        EventSeverity.MEDIUM: 0,
        EventSeverity.HIGH: 0,
        EventSeverity.CRITICAL: 0,
    }
    
    for sev, count in results:
        if sev in counts:
            counts[sev] = count
            
    return [
        SeverityPoint(severity="Low", count=counts[EventSeverity.LOW]),
        SeverityPoint(severity="Medium", count=counts[EventSeverity.MEDIUM]),
        SeverityPoint(severity="High", count=counts[EventSeverity.HIGH]),
        SeverityPoint(severity="Critical", count=counts[EventSeverity.CRITICAL]),
    ]


@router.get("/summary", response_model=AnalyticsResponse)
def get_analytics_summary(db: Session = Depends(get_database)):
    """Retrieve full analytics bundle for single-call loading of charts."""
    # 1. Traffic (past 7 days)
    traffic = get_traffic_analytics(days=7, db=db)
    
    # 2. Risk
    risk_distribution = get_risk_analytics(db=db)
    
    # 3. Severity
    severity_distribution = get_severity_analytics(db=db)
    
    # 4. Protocol distribution
    proto_results = (
        db.query(SecurityEvent.protocol, func.count(SecurityEvent.id))
        .group_by(SecurityEvent.protocol)
        .all()
    )
    protocol_distribution = [
        ProtocolPoint(protocol=str(row[0] or "Unknown"), count=row[1]) for row in proto_results
    ]
    
    # 5. Classification distribution
    class_results = (
        db.query(SecurityEvent.classification, func.count(SecurityEvent.id))
        .group_by(SecurityEvent.classification)
        .all()
    )
    classification_distribution = [
        ClassificationPoint(classification=str(row[0]), count=row[1]) for row in class_results
    ]
    
    # 6. Top IPs (Sources)
    ip_results = (
        db.query(SecurityEvent.source_ip, func.count(SecurityEvent.id))
        .group_by(SecurityEvent.source_ip)
        .order_by(func.count(SecurityEvent.id).desc())
        .limit(5)
        .all()
    )
    top_sources = [TopIPPoint(ip=str(row[0]), count=row[1]) for row in ip_results]
    
    # 7. Top Ports (Destinations)
    port_results = (
        db.query(SecurityEvent.destination_port, func.count(SecurityEvent.id))
        .filter(SecurityEvent.destination_port != None)
        .group_by(SecurityEvent.destination_port)
        .order_by(func.count(SecurityEvent.id).desc())
        .limit(5)
        .all()
    )
    top_destinations = [TopPortPoint(port=int(row[0]), count=row[1]) for row in port_results]
    
    # 8. Detection Rate
    total_events = db.query(SecurityEvent).count()
    suspicious_events = db.query(SecurityEvent).filter(
        SecurityEvent.classification != EventClassification.NORMAL
    ).count()
    
    detection_rate = 0.0
    if total_events > 0:
        detection_rate = float(suspicious_events / total_events)

    return AnalyticsResponse(
        traffic=traffic,
        risk_distribution=risk_distribution,
        severity_distribution=severity_distribution,
        protocol_distribution=protocol_distribution,
        classification_distribution=classification_distribution,
        top_sources=top_sources,
        top_destinations=top_destinations,
        detection_rate=detection_rate,
    )
