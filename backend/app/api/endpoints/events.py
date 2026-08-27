"""Security events analysis and query API endpoint."""
import time
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.api.deps import get_database, ml_service, risk_engine, alert_service, ws_manager
from app.schemas.event import (
    EventResponse,
    EventCreate,
    EventAnalyzeRequest,
    EventAnalyzeResponse,
    BulkAnalyzeRequest,
    BulkAnalyzeResponse,
    RiskBreakdown,
    FeatureDeviation,
)
from app.models.security_event import SecurityEvent, EventStatus, EventSeverity, EventClassification

router = APIRouter()


@router.get("", response_model=List[EventResponse])
def get_events(
    start_time: Optional[datetime] = Query(None),
    end_time: Optional[datetime] = Query(None),
    source_ip: Optional[str] = Query(None),
    destination_ip: Optional[str] = Query(None),
    destination_port: Optional[int] = Query(None),
    protocol: Optional[str] = Query(None),
    severity: Optional[EventSeverity] = Query(None),
    classification: Optional[EventClassification] = Query(None),
    status: Optional[EventStatus] = Query(None),
    min_risk_score: Optional[float] = Query(None),
    max_risk_score: Optional[float] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_database),
):
    """Retrieve security events history based on pagination and query filters."""
    query = db.query(SecurityEvent)

    # Apply filters
    if start_time:
        query = query.filter(SecurityEvent.timestamp >= start_time)
    if end_time:
        query = query.filter(SecurityEvent.timestamp <= end_time)
    if source_ip:
        query = query.filter(SecurityEvent.source_ip == source_ip)
    if destination_ip:
        query = query.filter(SecurityEvent.destination_ip == destination_ip)
    if destination_port is not None:
        query = query.filter(SecurityEvent.destination_port == destination_port)
    if protocol:
        query = query.filter(SecurityEvent.protocol == protocol)
    if severity:
        query = query.filter(SecurityEvent.severity == severity)
    if classification:
        query = query.filter(SecurityEvent.classification == classification)
    if status:
        query = query.filter(SecurityEvent.status == status)
    if min_risk_score is not None:
        query = query.filter(SecurityEvent.risk_score >= min_risk_score)
    if max_risk_score is not None:
        query = query.filter(SecurityEvent.risk_score <= max_risk_score)

    offset = (page - 1) * page_size
    events = query.order_by(SecurityEvent.timestamp.desc()).limit(page_size).offset(offset).all()
    
    return [e.to_dict() for e in events]


@router.get("/{event_id}", response_model=EventAnalyzeResponse)
def get_event_detail(event_id: int, db: Session = Depends(get_database)):
    """Retrieve deep-investigation detailed metrics for a single event."""
    event = db.query(SecurityEvent).filter(SecurityEvent.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Security event with ID {event_id} not found.",
        )

    # Re-extract deviations for deep analysis UI rendering
    _, _, deviations = ml_service.analyze_event({
        "source_ip": event.source_ip,
        "destination_ip": event.destination_ip,
        "destination_port": event.destination_port,
        "protocol": event.protocol,
        "features": event.features,
    })

    # Re-calculate weights/thresholds for risk breakdown structure
    weights, _ = risk_engine.get_config(db)
    w_ml = weights.get("ml_anomaly", 0.50)
    w_beh = weights.get("behavior", 0.20)
    w_trf = weights.get("traffic", 0.15)
    w_prt = weights.get("port_protocol", 0.10)
    w_frq = weights.get("frequency", 0.05)

    # Calculate actual sub-scores
    ml_sub = (event.anomaly_score or 0.0) * 100.0 * w_ml
    beh_sub = risk_engine._calculate_behavior_score(event.to_dict()) * w_beh
    trf_sub = risk_engine._calculate_traffic_score(event.to_dict()) * w_trf
    prt_sub = risk_engine._calculate_port_protocol_score(event.to_dict()) * w_prt
    frq_sub = risk_engine._calculate_frequency_score(event.to_dict()) * w_frq

    breakdown = RiskBreakdown(
        ml_anomaly=ml_sub,
        behavior=beh_sub,
        traffic=trf_sub,
        port_protocol=prt_sub,
        frequency=frq_sub,
        total=event.risk_score or 0.0,
    )

    feature_deviations = [FeatureDeviation(**d) for d in deviations]
    
    # Isolation Forest maps prediction to -1 for anomaly, 1 for normal
    is_anomalous = event.prediction == -1
    
    # Confidence represents proximity to decision boundary
    confidence = 1.0 - abs(event.anomaly_score or 0.0 - 0.5) * 2.0
    confidence = max(0.0, min(1.0, confidence))

    return EventAnalyzeResponse(
        event=event.to_dict(),
        risk_breakdown=breakdown,
        feature_deviations=feature_deviations,
        is_anomalous=is_anomalous,
        confidence=confidence,
    )


@router.post("/analyze", response_model=EventAnalyzeResponse)
def analyze_single_event(payload: EventAnalyzeRequest, db: Session = Depends(get_database)):
    """Analyze a single network event, save result, trigger alerts and return investigation metrics."""
    event_in = payload.event
    event_dict = event_in.model_dump()
    
    # 1. Run ML Anomaly Detection
    ml_pred, ml_score, deviations = ml_service.analyze_event(event_dict)
    
    # 2. Run Risk Engine Heuristics
    risk_score, severity, classification, risk_breakdown = risk_engine.calculate_risk(
        event_dict, ml_score, db
    )
    
    # 3. Generate Natural Language Explanation
    explanation = None
    if payload.explain:
        from app.services.explanation_service import ExplanationService
        expl_service = ExplanationService()
        explanation = expl_service.generate_explanation(
            event_dict, ml_pred, ml_score, risk_score, severity, classification, deviations, risk_breakdown
        )

    # 4. Save Event Record to DB
    event = SecurityEvent(
        timestamp=event_in.timestamp or datetime.utcnow(),
        source_ip=event_in.source_ip,
        destination_ip=event_in.destination_ip,
        source_port=event_in.source_port,
        destination_port=event_in.destination_port,
        protocol=event_in.protocol,
        features=event_in.features,
        anomaly_score=ml_score,
        prediction=ml_pred,
        risk_score=risk_score,
        severity=severity,
        classification=classification,
        explanation=explanation,
        status=EventStatus.NEW,
        processed_at=datetime.utcnow(),
    )
    
    try:
        db.add(event)
        db.commit()
        db.refresh(event)
        
        # 5. Check and escalate to Alerts table if necessary
        alert_service.check_and_create_alert(event, db)
        
        # 6. Broadcast new event notification via WebSockets
        ws_manager.broadcast({
            "type": "NEW_EVENT",
            "data": event.to_dict()
        })
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process and store security event: {str(e)}",
        )

    # Build response structure
    is_anomalous = ml_pred == -1
    confidence = 1.0 - abs(ml_score - 0.5) * 2.0
    confidence = max(0.0, min(1.0, confidence))
    
    breakdown = RiskBreakdown(
        ml_anomaly=risk_breakdown["ml_anomaly"],
        behavior=risk_breakdown["behavior"],
        traffic=risk_breakdown["traffic"],
        port_protocol=risk_breakdown["port_protocol"],
        frequency=risk_breakdown["frequency"],
        total=risk_score,
    )
    
    feature_deviations = [FeatureDeviation(**d) for d in deviations]

    return EventAnalyzeResponse(
        event=event.to_dict(),
        risk_breakdown=breakdown,
        feature_deviations=feature_deviations,
        is_anomalous=is_anomalous,
        confidence=confidence,
    )


@router.post("/bulk-analyze", response_model=BulkAnalyzeResponse)
def analyze_bulk_events(payload: BulkAnalyzeRequest, db: Session = Depends(get_database)):
    """Process a batch of network traffic events in bulk."""
    start_time = time.time()
    results = []
    anomalous_count = 0
    
    # Process events sequentially (using internal analysis helpers to save)
    for event_create in payload.events:
        single_req = EventAnalyzeRequest(event=event_create, explain=payload.explain)
        try:
            res = analyze_single_event(single_req, db)
            results.append(res)
            if res.is_anomalous:
                anomalous_count += 1
        except Exception as e:
            # Continue bulk processing, log failure
            from app.core.logging import Loggers
            Loggers.app.error("Bulk processing failed on single event", error=str(e))

    processing_time = (time.time() - start_time) * 1000.0

    return BulkAnalyzeResponse(
        results=results,
        total=len(results),
        anomalous_count=anomalous_count,
        processing_time_ms=processing_time,
    )
