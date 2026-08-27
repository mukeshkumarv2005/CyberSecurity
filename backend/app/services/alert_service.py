"""Alert Service to manage security notifications, auto-escalations, and user acknowledgment workflows."""
from datetime import datetime
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.logging import Loggers
from app.models.alert import Alert, AlertStatus
from app.models.security_event import SecurityEvent, EventSeverity
from app.models.system_config import SystemConfig

logger = Loggers.alert
settings = get_settings()


class AlertService:
    """Manages the creation, filtering, and state modification of security alerts."""

    def __init__(self, ws_manager=None):
        self.ws_manager = ws_manager

    def set_ws_manager(self, ws_manager):
        """Set WebSocket connection manager for broadcasting events and alerts."""
        self.ws_manager = ws_manager

    def check_and_create_alert(self, event: SecurityEvent, db: Session) -> Optional[Alert]:
        """Verify event severity against auto-alert configuration and log alert if needed."""
        try:
            # Check if alert auto-creation is enabled in SystemConfig
            auto_create = True
            min_severity = EventSeverity.HIGH

            db_auto_create = db.query(SystemConfig).filter(SystemConfig.key == "alert_auto_create").first()
            if db_auto_create and db_auto_create.value is not None:
                auto_create = bool(db_auto_create.value)

            db_min_severity = db.query(SystemConfig).filter(SystemConfig.key == "alert_min_severity").first()
            if db_min_severity and db_min_severity.value is not None:
                min_severity = str(db_min_severity.value)

            if not auto_create:
                return None

            # Determine if event severity meets threshold
            severity_order = {
                EventSeverity.LOW: 0,
                EventSeverity.MEDIUM: 1,
                EventSeverity.HIGH: 2,
                EventSeverity.CRITICAL: 3,
            }

            event_level = severity_order.get(event.severity, 0)
            threshold_level = severity_order.get(min_severity, 2)  # Default High = 2

            if event_level >= threshold_level:
                # Create alert
                title = f"Alert: {event.classification} Detected"
                message = (
                    f"A potential network threat has been detected from source IP {event.source_ip} "
                    f"targeting port {event.destination_port} ({event.protocol}). Risk Score: {event.risk_score:.0f}/100."
                )

                alert = Alert(
                    event_id=event.id,
                    severity=event.severity,
                    title=title,
                    message=message,
                    status=AlertStatus.ACTIVE,
                )
                db.add(alert)
                db.commit()
                db.refresh(alert)

                logger.info("Auto-escalated event to active security alert", alert_id=alert.id, event_id=event.id)

                # Broadcast to connected clients over WebSocket
                if self.ws_manager:
                    # We broadcast the alert dictionary
                    self.ws_manager.broadcast({
                        "type": "NEW_ALERT",
                        "data": alert.to_dict()
                    })

                return alert

        except Exception as e:
            logger.error("Failed to check or create alert", event_id=event.id, error=str(e))
            db.rollback()

        return None

    def get_alerts(
        self,
        db: Session,
        status: Optional[AlertStatus] = None,
        severity: Optional[EventSeverity] = None,
        limit: int = 100,
        offset: int = 0,
    ) -> List[Alert]:
        """Fetch list of alerts filtered by severity and status ordered by creation timestamp."""
        query = db.query(Alert)
        if status:
            query = query.filter(Alert.status == status)
        if severity:
            query = query.filter(Alert.severity == severity)
        return query.order_by(Alert.created_at.desc()).limit(limit).offset(offset).all()

    def acknowledge_alert(self, alert_id: int, user_name: str, db: Session) -> Optional[Alert]:
        """Acknowledge an active security alert by updating its state and logging timestamps."""
        alert = db.query(Alert).filter(Alert.id == alert_id).first()
        if not alert:
            return None

        try:
            alert.status = AlertStatus.ACKNOWLEDGED
            alert.acknowledged_at = datetime.utcnow()
            alert.acknowledged_by = user_name
            db.commit()
            db.refresh(alert)

            # Update corresponding SecurityEvent status
            if alert.event:
                alert.event.status = "acknowledged"
                db.commit()

            logger.info("Security alert acknowledged", alert_id=alert_id, user=user_name)

            if self.ws_manager:
                self.ws_manager.broadcast({
                    "type": "ALERT_UPDATED",
                    "data": alert.to_dict()
                })

            return alert
        except Exception as e:
            logger.error("Failed to acknowledge alert", alert_id=alert_id, error=str(e))
            db.rollback()
            return None
