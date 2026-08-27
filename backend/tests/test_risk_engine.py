"""Unit tests for the Risk Scoring Engine."""
from app.services.risk_engine import RiskEngine
from app.models.security_event import EventSeverity, EventClassification


def test_calculate_risk_normal(db_session):
    """Verify that typical normal traffic yields Low severity and Normal classification."""
    engine = RiskEngine()
    
    # Event data with typical normal features
    event_data = {
        "source_ip": "192.168.1.15",
        "destination_ip": "10.0.0.2",
        "destination_port": 443,
        "protocol": "TCP",
        "features": {
            "flow_duration": 1000.0,
            "total_forward_packets": 5.0,
            "total_backward_packets": 5.0,
            "flow_bytes_s": 5000.0,
            "flow_packets_s": 10.0,
            "connection_frequency": 2.0,
        }
    }
    
    # Normal ML score
    ml_score = 0.1
    
    risk_score, severity, classification, breakdown = engine.calculate_risk(
        event_data, ml_score, db_session
    )
    
    # Risk score should be relatively low
    assert risk_score < 25.0
    assert severity == EventSeverity.LOW
    assert classification == EventClassification.NORMAL
    assert "ml_anomaly" in breakdown
    assert "total" in breakdown


def test_calculate_risk_suspicious(db_session):
    """Verify that port-scan attempts flag as suspicious or known attacks."""
    engine = RiskEngine()
    
    # Event data imitating port sweep
    event_data = {
        "source_ip": "198.51.100.42",  # External simulated range
        "destination_ip": "10.0.0.5",
        "destination_port": 23,  # Telnet
        "protocol": "TCP",
        "features": {
            "flow_duration": 20.0,
            "total_forward_packets": 1.0,
            "total_backward_packets": 0.0,
            "flow_bytes_s": 2000.0,
            "flow_packets_s": 50.0,
            "connection_frequency": 65.0,  # High frequency
        }
    }
    
    ml_score = 0.3
    
    risk_score, severity, classification, breakdown = engine.calculate_risk(
        event_data, ml_score, db_session
    )
    
    assert risk_score >= 25.0
    assert severity in [EventSeverity.MEDIUM, EventSeverity.HIGH, EventSeverity.CRITICAL]
    assert classification in [EventClassification.SUSPICIOUS, EventClassification.KNOWN_ATTACK_PATTERN]


def test_calculate_risk_unknown_attack(db_session):
    """Verify that zero-day markers trigger the Potential Unknown Attack classification."""
    engine = RiskEngine()
    
    # Event data with highly anomalous values
    event_data = {
        "source_ip": "203.0.113.88",
        "destination_ip": "10.0.0.5",
        "destination_port": 50000,
        "protocol": "TCP",
        "features": {
            "flow_duration": 500000.0,
            "total_forward_packets": 6000.0,
            "total_backward_packets": 100.0,
            "flow_bytes_s": 15000000.0,
            "flow_packets_s": 20000.0,
            "connection_frequency": 95.0,
        }
    }
    
    # Highly anomalous ML score
    ml_score = 0.95
    
    risk_score, severity, classification, breakdown = engine.calculate_risk(
        event_data, ml_score, db_session
    )
    
    assert risk_score >= 50.0
    assert severity in [EventSeverity.HIGH, EventSeverity.CRITICAL]
    assert classification == EventClassification.POTENTIAL_UNKNOWN_ATTACK
