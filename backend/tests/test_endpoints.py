"""Integration tests for FastAPI endpoints."""
import pytest
from app.models.alert import Alert, AlertStatus
from app.models.security_event import SecurityEvent, EventSeverity, EventClassification


def test_get_health(client):
    """Verify healthcheck endpoint response."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "database" in data
    assert "ml_model" in data


def test_settings_workflow(client):
    """Verify loading and updating settings parameters."""
    # 1. Fetch default settings
    response = client.get("/api/settings")
    assert response.status_code == 200
    data = response.json()
    assert "risk_weights" in data
    assert "risk_thresholds" in data
    
    # 2. Modify a setting (anomaly_threshold)
    payload = {"anomaly_threshold": -0.15}
    patch_response = client.patch("/api/settings", json=payload)
    assert patch_response.status_code == 200
    updated_data = patch_response.json()
    assert updated_data["anomaly_threshold"] == -0.15


def test_simulation_endpoints(client):
    """Verify simulation status controls."""
    response = client.get("/api/simulation/status")
    assert response.status_code == 200
    data = response.json()
    assert "is_running" in data
    assert not data["is_running"]

    # Start simulation (using normal profile)
    start_payload = {"profile": "Normal", "interval_ms": 500, "max_events": 50}
    start_response = client.post("/api/simulation/start", json=start_payload)
    assert start_response.status_code == 200

    # Stop simulation
    stop_response = client.post("/api/simulation/stop")
    assert stop_response.status_code == 200


def test_analyze_event_endpoint(client):
    """Verify single event analysis route."""
    event_payload = {
        "event": {
            "source_ip": "192.168.1.150",
            "destination_ip": "10.0.0.22",
            "source_port": 51234,
            "destination_port": 443,
            "protocol": "TCP",
            "features": {
                "flow_duration": 150.0,
                "total_forward_packets": 2.0,
                "total_backward_packets": 2.0,
                "forward_packet_length": 60.0,
                "backward_packet_length": 60.0,
            }
        },
        "explain": True
    }
    
    response = client.post("/api/events/analyze", json=event_payload)
    assert response.status_code == 200
    data = response.json()
    assert "event" in data
    assert "risk_breakdown" in data
    assert "is_anomalous" in data
    assert "confidence" in data
